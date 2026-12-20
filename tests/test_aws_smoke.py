import io
import json
import shutil
import subprocess
import tempfile
import unittest
from contextlib import chdir, redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import Mock, patch

from botocore.exceptions import ClientError

from backend.aws_adapter import AWSAdapter
from backend.aws_smoke import main
from evaluation.protocol import read
from evaluation.run_alignment_fixture import run


class SmokeCommandTests(unittest.TestCase):
    def test_offline_estimate_needs_no_recording_or_aws(self):
        factory = Mock()
        with tempfile.TemporaryDirectory() as directory, chdir(directory), redirect_stdout(io.StringIO()) as output:
            with patch("backend.aws_smoke.source_metadata") as metadata:
                self.assertEqual(main(["--estimate-only"], adapter_factory=factory), 0)
            metadata.assert_not_called()
            factory.assert_not_called()
            self.assertEqual(list(Path.cwd().iterdir()), [])
        self.assertEqual(json.loads(output.getvalue()), {
            "mode": "offline_estimate", "max_extraction_model_calls": 2, "baseline_model_calls": 1,
            "max_relook_turns": 12, "max_inspection_model_calls": 6, "max_total_model_calls": 21,
            "model_call_budget_exceeded": None, "transcription_jobs": 1, "max_source_seconds": 60,
            "max_source_bytes": 150 * 1024 * 1024, "s3_objects": ["source.mp4", "transcribe.json"],
        })

    def test_estimate_compares_total_calls_and_keeps_configuration_private(self):
        factory = Mock()
        for extraction, budget, total, status in ((2, 21, 21, 0), (2, 20, 21, 1), (13, 31, 32, 1)):
            args = ["--estimate-only", "--aws-max-calls", str(extraction), "--model-call-budget", str(budget),
                    "--aws-profile", "private-profile", "--aws-bucket", "private-bucket"]
            with self.subTest(args=args), redirect_stdout(io.StringIO()) as output:
                self.assertEqual(main(args, adapter_factory=factory), status)
                self.assertNotIn("private-", output.getvalue())
                estimate = json.loads(output.getvalue())
                self.assertEqual(estimate["max_total_model_calls"], total)
                self.assertIs(estimate["model_call_budget_exceeded"], status == 1)
        factory.assert_not_called()

    def test_rejects_mixed_modes_and_invalid_limits_before_processing(self):
        factory = Mock()
        for args in (["--estimate-only", "--confirm-live-aws", "clip.mp4"],
                     ["--estimate-only", "clip.mp4"], ["--estimate-only", "--require-inspection"],
                     ["--estimate-only", "--model-call-budget", "-1"], ["--estimate-only", "--aws-max-calls", "14"],
                     ["--confirm", "clip.mp4"], ["--confirm-live-aws"],
                     ["--confirm-live-aws", "clip.mp4", "--model-call-budget", "21"]):
            with self.subTest(args=args), redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as err:
                main(args, adapter_factory=factory)
            self.assertEqual(err.exception.code, 2)
        factory.assert_not_called()

    def test_required_inspection_checks_evidence_even_when_reviewer_abstains(self):
        from evaluation.scripted_relook import ABSTAIN, END, ScriptedModel

        with tempfile.TemporaryDirectory() as directory, chdir(directory):
            fixture = Path("fixture")
            run(fixture)
            baseline = read(fixture / "upstream.json")["prediction"]

            def evaluate_fixture(job, folder, source, key, uri, metadata, started):
                for name in ("transcript.json", "upstream.json", "pack.json", "events.json"):
                    shutil.copyfile(fixture / name, folder / name)
                adapter.evaluate(folder, source, read(folder / "pack.json"), read(folder / "events.json"))

            def response(value):
                return {"stopReason": "end_turn", "output": {"message": {"content": [{"text": json.dumps(value)}]}}}

            failed = ClientError({"Error": {"Code": "InternalServerException"},
                                  "ResponseMetadata": {"RequestId": "inspection-request"}}, "Converse")
            for start, end, reply, outcome, error in (
                (2190, 2210, failed, "failed", "inspection_failed"),
                (2190, 2210, response({"wrong-id": "milk"}), "failed", "inspection_failed"),
                (2190, 2210, response({}), "failed", "inspection_failed"),
                (2190, 2710, response({"dense-1": "carrot"}), "failed", "inspection_failed"),
                (2390, 2410, None, "skipped", "inspection_not_exercised"),  # Already sampled at 2400 ms.
                (2190, 2710, response({"dense-1": "carrot", "dense-2": None}), "successful", None),
            ):
                with self.subTest(outcome=outcome, start=start, end=end, reply=reply):
                    model = Mock()
                    model.meta.region_name = "fixture"
                    model.meta.config.retries = {"total_max_attempts": 1}
                    model.converse.side_effect = [response(baseline), reply]
                    reviewer = ScriptedModel([
                        ("inspect_frames", {"start_ms": start, "end_ms": end, "interval_ms": 500}),
                        ABSTAIN, END,
                    ])
                    adapter = AWSAdapter(Mock(), Mock(), model, "bucket", "private", "fixture", "fixture",
                                         2, relook_model=reviewer, baseline=True)
                    with (patch.object(adapter, "extract", side_effect=evaluate_fixture),
                          redirect_stdout(io.StringIO()) as stdout, redirect_stderr(io.StringIO()) as stderr):
                        status = main(["fixture/fixture.mp4", "--confirm-live-aws", "--require-inspection"],
                                      adapter_factory=Mock(return_value=adapter))
                    self.assertEqual(status, 1 if error else 0)
                    summary = json.loads((stderr if error else stdout).getvalue())
                    self.assertEqual(summary.get("error"), error)
                    self.assertEqual(summary["inspection_model_calls"], 0 if reply is None else 1)
                    self.assertEqual(summary["inspection_outcomes"][outcome], 1)
                    self.assertEqual(sum(summary["inspection_outcomes"].values()), 1)
                    self.assertEqual(summary["relook_outcomes"]["abstained"], 1)
                    if reply is failed:
                        self.assertEqual(summary["stage"], "inspection")
                        self.assertNotIn("inspection-request", stderr.getvalue())
                        self.assertEqual(read(Path(summary["artifacts"]) / "inspection/inspection-1-error.json"), {
                            "stage": "inspection", "error": "aws_service_error",
                            "aws_error_code": "InternalServerException", "aws_request_id": "inspection-request",
                        })

    def test_command_runs_real_worker_with_mocked_aws(self):
        with tempfile.TemporaryDirectory() as directory, chdir(directory):
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=s=48x48:r=10",
                            "-f", "lavfi", "-i", "anullsrc=r=16000:cl=mono", "-t", "1",
                            "-c:v", "mpeg4", "-c:a", "aac", "clip.mp4"], check=True)
            s3, asr, model = Mock(), Mock(), Mock()
            model.meta.region_name = "ap-south-1"
            model.meta.config.retries = {"total_max_attempts": 1}
            raw = {"results": {"items": [{"type": "pronunciation", "start_time": "0", "end_time": "0.1",
                                          "alternatives": [{"content": "milk"}]}]}}
            s3.get_object.side_effect = lambda **_: {"Body": io.BytesIO(json.dumps(raw).encode())}
            state = {"TranscriptionJobStatus": "COMPLETED"}
            asr.start_transcription_job.side_effect = lambda **kw: state.update(Media=kw["Media"])
            asr.get_transcription_job.return_value = {"TranscriptionJob": state}

            def converse(**kwargs):
                blocks = kwargs["messages"][0]["content"]
                if "video" in blocks[0]:
                    result = {"title": "fixture", "steps": [], "ingredients": [], "links": [], "uncertainties": []}
                elif len(blocks) == 2:
                    result = [{"id": "utterance", "segment_id": "s1", "quote": "milk",
                               "interval": {"start_ms": 0, "end_ms": 100}, "action": "add", "ingredient": "milk"}]
                else:
                    result = [{"id": "addition", "frame_id": "frame-001", "description": "Add milk",
                               "interval": {"start_ms": 0, "end_ms": 0}, "action": "add", "ingredient": "milk"}]
                return {"stopReason": "end_turn", "output": {"message": {"content": [{"text": json.dumps(result)}]}}}

            model.converse.side_effect = converse
            relook_model = Mock()  # A uniquely matched clip never invokes Strands.
            factory = Mock(return_value=AWSAdapter(s3, asr, model, "bucket", "private", "ap-south-1", "profile",
                                                   2, baseline=True, relook_model=relook_model))
            with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
                main(["clip.mp4"], adapter_factory=factory)
            factory.assert_not_called()
            with redirect_stdout(io.StringIO()) as output:
                self.assertEqual(main(["clip.mp4", "--confirm-live-aws"], adapter_factory=factory), 0)
            summary = json.loads(output.getvalue())
            self.assertEqual(summary["baseline_model_calls"], 1)
            self.assertEqual(summary["inspection_model_calls"], 0)
            self.assertEqual(summary["inspection_outcomes"], {"successful": 0, "failed": 0, "skipped": 0})
            self.assertEqual(summary["extraction_model_calls"], 2)
            self.assertNotIn("milk", output.getvalue())
            self.assertTrue((Path(summary["artifacts"]) / "relook.json").is_file())
            self.assertEqual(model.converse.call_count, 3)
            with redirect_stderr(io.StringIO()) as error:
                self.assertEqual(main(["clip.mp4", "--confirm-live-aws", "--require-inspection"],
                                      adapter_factory=factory), 1)
            self.assertEqual(json.loads(error.getvalue())["error"], "inspection_not_exercised")

            denied = ClientError({"Error": {"Code": "AccessDeniedException", "Message": "private AWS message"},
                                  "ResponseMetadata": {"RequestId": "private-request-id"}}, "Converse")

            def deny_baseline(**kwargs):
                if "video" in kwargs["messages"][0]["content"][0]:
                    raise denied
                return converse(**kwargs)

            model.converse.side_effect = deny_baseline
            with redirect_stderr(io.StringIO()) as error:
                self.assertEqual(main(["clip.mp4", "--confirm-live-aws"], adapter_factory=factory), 1)
            summary = json.loads(error.getvalue())
            self.assertEqual(summary["stage"], "baseline")
            self.assertEqual(summary["error"], "baseline_aws_service_error")
            self.assertNotIn("private-request-id", error.getvalue())
            self.assertNotIn("AccessDeniedException", error.getvalue())
            folder = Path(summary["artifacts"])
            self.assertEqual(read(folder / "baseline-error.json"), {
                "stage": "baseline", "error": "baseline_aws_service_error",
                "aws_error_code": "AccessDeniedException", "aws_request_id": "private-request-id",
            })
            self.assertTrue((folder / "relook.json").is_file())

            s3.put_object.side_effect = denied
            with redirect_stderr(io.StringIO()) as error:
                self.assertEqual(main(["clip.mp4", "--confirm-live-aws"], adapter_factory=factory), 1)
            summary = json.loads(error.getvalue())
            self.assertEqual(summary["stage"], "s3_upload")
            self.assertEqual(summary["error"], "aws_service_error")
            self.assertNotIn("private-request-id", error.getvalue())
            self.assertEqual(read(Path(summary["artifacts"]) / "aws-error.json"), {
                "stage": "s3_upload", "error": "aws_service_error",
                "aws_error_code": "AccessDeniedException", "aws_request_id": "private-request-id",
            })
