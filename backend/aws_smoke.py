"""Estimate one smoke run offline or verify an approved recording through the AWS worker."""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path
import sys

from botocore.exceptions import BotoCoreError, ClientError

from backend.aws_adapter import add_aws_arguments, configured_adapter
from backend.local_api import Jobs, MAX_BYTES
from backend.relook import MAX_CASES, MAX_MODEL_CALLS, MAX_ROUNDS
from evaluation.annotations import source_metadata
from evaluation.arms import capture_no_agent, read_relook
from evaluation.comparison import baseline_output
from evaluation.protocol import BaselineCapture, Prediction, read, verify_pack

MAX_CLIP_SECONDS = 60


def estimate_usage(extraction_calls, model_call_budget):
    """Plan one fresh run with evaluation enabled, excluding retries and reruns."""
    turns = MAX_CASES * MAX_MODEL_CALLS
    inspections = MAX_CASES * MAX_ROUNDS
    total = extraction_calls + 1 + turns + inspections
    return {
        "mode": "offline_estimate",
        "max_extraction_model_calls": extraction_calls,
        "baseline_model_calls": 1,
        "max_relook_turns": turns,
        "max_inspection_model_calls": inspections,
        "max_total_model_calls": total,
        "model_call_budget_exceeded": None if model_call_budget is None else total > model_call_budget,
        "transcription_jobs": 1,
        "max_source_seconds": MAX_CLIP_SECONDS,
        "max_source_bytes": MAX_BYTES,
        "s3_objects": ["source.mp4", "transcribe.json"],
    }


def inspection_outcomes(relook):
    # Keep attempted requests in the usage count even if validation fails.
    # Only the review trace records which observations actually passed validation.
    results = {"successful": 0, "failed": 0, "skipped": 0}
    for review in relook["relook_reviews"]:
        for entry in review["trace"]:
            if entry["tool"] != "inspect_frames":
                continue
            if entry["status"] != "inspected":
                results["failed"] += 1
            elif entry["frame_ids"]:
                results["successful"] += 1
            else:
                results["skipped"] += 1
    attempts = relook.get("inspection_model_calls", 0)
    if not results["successful"] <= attempts <= results["successful"] + results["failed"]:
        raise ValueError("inspection attempts differ from the review trace")
    return results


def verify_run(folder, metadata):
    pack = read(folder / "pack.json")
    protocol, fingerprint = verify_pack(pack)
    if any(protocol[key] != value for key, value in metadata.items()):
        raise ValueError("source metadata differs from the frozen pack")
    transcript = read(folder / "transcript.json")
    events = read(folder / "events.json")
    upstream = (folder / "upstream.json").read_bytes()
    capture = capture_no_agent(pack, upstream)
    if capture != read(folder / "no-agent.json"):
        raise ValueError("no-agent capture differs from upstream")
    baseline_path = folder / "baseline.json"
    if not baseline_path.exists():
        raise ValueError("no baseline response captured")
    baseline = BaselineCapture.model_validate(read(baseline_path))
    if baseline.protocol_sha256 != fingerprint:
        raise ValueError("baseline differs from the frozen pack")
    Prediction.model_validate(baseline_output(baseline.response))
    recipe = Prediction.model_validate(capture["prediction"])
    if not transcript or not events["visual"] or not recipe.steps:
        raise ValueError("smoke clip needs timestamped speech, a visible action and a recipe step")
    relook = read(folder / "relook.json")
    _, usage, outcomes = read_relook(pack, json.loads(upstream), relook, events)
    inspections = relook.get("inspection_model_calls", 0)
    return {"protocol_sha256": fingerprint, "source_sha256": metadata["source_sha256"],
            "duration_ms": metadata["duration_ms"], "transcript_segments": len(transcript),
            "visual_events": len(events["visual"]), "recipe_steps": len(recipe.steps),
            "extraction_model_calls": capture["usage"]["model_calls"], "baseline_model_calls": 1,
            "relook_model_calls": usage.model_calls, "inspection_model_calls": inspections,
            "inspection_outcomes": inspection_outcomes(relook),
            "relook_outcomes": outcomes}


def main(argv=None, *, adapter_factory=configured_adapter):
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("recording", type=Path, nargs="?")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--estimate-only", action="store_true",
                      help="Estimate usage offline without a recording or AWS access")
    mode.add_argument("--confirm-live-aws", action="store_true",
                      help="Confirm consent, approved region/profile and budget for this run")
    parser.add_argument("--model-call-budget", type=int,
                        help="Compare an offline estimate with a total model call limit")
    parser.add_argument("--require-inspection", action="store_true",
                        help="Fail unless the re-look tool captures a valid inspection response")
    add_aws_arguments(parser)
    parser.set_defaults(aws_evaluate=True, aws_max_calls=2)
    args = parser.parse_args(argv)
    if args.estimate_only:
        if args.recording is not None or args.require_inspection:
            parser.error("a recording and --require-inspection are live-only inputs")
        if args.model_call_budget is not None and args.model_call_budget < 0:
            parser.error("--model-call-budget must be nonnegative")
        estimate = estimate_usage(args.aws_max_calls, args.model_call_budget)
        print(json.dumps(estimate, indent=2))
        return 1 if estimate["model_call_budget_exceeded"] else 0
    if args.model_call_budget is not None:
        parser.error("--model-call-budget is for --estimate-only and cannot enforce live spend")
    if args.recording is None:
        parser.error("a recording is required for --confirm-live-aws")

    job = None
    try:
        size = args.recording.stat().st_size
        if args.recording.suffix.lower() != ".mp4" or not 0 < size <= MAX_BYTES:
            raise ValueError("expected a nonempty MP4 within the upload size limit")
        metadata = source_metadata(args.recording)
        if not 0 < metadata["duration_ms"] <= MAX_CLIP_SECONDS * 1000:
            raise ValueError(f"use a consented excerpt of at most {MAX_CLIP_SECONDS} seconds")
        adapter = adapter_factory(args, required=True)
        output = Path("private/aws-smoke")
        output.mkdir(parents=True, mode=0o700, exist_ok=True)
        jobs = Jobs(Path(tempfile.mkdtemp(prefix="run-", dir=output)), adapter)
        try:
            with args.recording.open("rb") as source:
                job = jobs.create("upload", source, size)
        finally:
            jobs.pool.shutdown()
        folder = jobs.root / job
        status = jobs.get(job)
        result = {"status": "failed", "job_id": job, "artifacts": str(folder)}
        if status["status"] != "ready":
            result["error"] = status["error"]
            aws_error = folder / "aws-error.json"
            if status["error"] == "aws_service_error" and aws_error.is_file():
                result["stage"] = read(aws_error)["stage"]
            print(json.dumps(result), file=sys.stderr)
            return 1
        if not (folder / "baseline.json").is_file() and (folder / "baseline-error.json").is_file():
            result.update(stage="baseline", error="baseline_aws_service_error")
            print(json.dumps(result), file=sys.stderr)
            return 1
        summary = verify_run(folder, metadata)
        result.update(status="passed", **summary)
        inspections = summary["inspection_outcomes"]
        if args.require_inspection and not inspections["successful"]:
            error = "inspection_failed" if inspections["failed"] else "inspection_not_exercised"
            result.update(status="failed", stage="inspection", error=error)
            print(json.dumps(result), file=sys.stderr)
            return 1
        print(json.dumps(result, indent=2))
        return 0
    except (ValueError, OSError, KeyError, TypeError, BotoCoreError, ClientError):
        print(json.dumps({"status": "failed", "job_id": job,
                          "error": "artifact_verification_failed" if job else "invalid_input_or_aws_configuration",
                          **({"artifacts": str(jobs.root / job)} if job else {})}), file=sys.stderr)
        return 1
    except (ArithmeticError, EOFError, subprocess.SubprocessError):
        print(json.dumps({"status": "failed", "job_id": job, "error": "invalid_media_or_artifact"}),
              file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
