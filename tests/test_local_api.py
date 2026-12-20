import io
import json
import sqlite3
import tempfile
import threading
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import Mock, patch

from backend.aws_adapter import AWSAdapter
from backend.local_api import Handler, Jobs, UploadConflict


class LocalApiTests(unittest.TestCase):
    def test_restart_requires_the_original_upload_configuration(self):
        def adapter(profile="original", max_calls=2):
            worker = AWSAdapter(Mock(), Mock(), Mock(), "bucket", "private", "fixture", "model",
                                max_calls, profile_name=profile)
            worker.process = Mock()
            return worker

        for before, after, allowed in (
            (None, adapter(), False),
            (adapter(), None, False),
            (adapter(), adapter(profile="different"), False),
            (adapter(), adapter(max_calls=3), False),
            (adapter(), adapter(), True),
        ):
            with self.subTest(before=before, after=after), tempfile.TemporaryDirectory() as directory:
                root = Path(directory)
                store = Jobs(root, before)
                with patch.object(store.pool, "submit"):
                    job = store.create("upload", io.BytesIO(b"clip"), 4, "same-key")
                store.pool.shutdown()
                with patch("backend.local_api.source_metadata", return_value={"duration_ms": 5000}):
                    recovered = Jobs(root, after)
                    recovered.pool.shutdown()
                self.assertEqual(recovered.create("upload", io.BytesIO(b"clip"), 4, "same-key"), job)
                self.assertEqual(recovered.get(job), {
                    "id": job, "mode": "upload", "status": "ready" if allowed else "failed",
                    "error": None if allowed else "aws_config_changed",
                })
                if after is not None:
                    self.assertEqual(after.process.call_count, int(allowed))

    def test_legacy_interrupted_upload_is_not_authorized_by_restart(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            with closing(sqlite3.connect(root / "jobs.sqlite")) as db, db:
                db.execute("CREATE TABLE jobs (id TEXT PRIMARY KEY, mode TEXT, status TEXT, error TEXT)")
                db.execute("INSERT INTO jobs VALUES ('legacy', 'upload', 'processing', NULL)")
                db.execute("INSERT INTO jobs VALUES ('saved', 'upload', 'ready', NULL)")
            adapter = AWSAdapter(Mock(), Mock(), Mock(), "bucket", "private", "fixture", "model", 2)
            with patch.object(adapter, "process") as process:
                store = Jobs(root, adapter)
                store.pool.shutdown()
                process.assert_not_called()
            self.assertEqual(store.get("legacy")["error"], "aws_config_changed")
            self.assertEqual(store.get("saved")["status"], "ready")

    def test_fixture_worker_playback_and_upload_failure(self):
        with tempfile.TemporaryDirectory() as directory:
            with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
                server.jobs = Jobs(Path(directory))
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                try:
                    with closing(HTTPConnection("127.0.0.1", server.server_port, timeout=5)) as client:
                        def request(method, url, body=None, headers=None):
                            client.request(method, url, body, headers or {})
                            response = client.getresponse()
                            return response.status, response.read()

                        def wait(url):
                            for _ in range(100):
                                row = json.loads(request("GET", url)[1])
                                if row["status"] in {"ready", "failed"}:
                                    return row
                                time.sleep(.03)
                            self.fail("job failed to reach a terminal state")

                        status, payload = request("POST", "/api/fixtures", headers={"Origin": "https://example.com"})
                        self.assertEqual(status, 403)
                        status, payload = request("POST", "/api/fixtures")
                        self.assertEqual(status, 202)
                        url = json.loads(payload)["status_url"]
                        self.assertEqual(wait(url)["status"], "ready")
                        status, payload = request("GET", url + "/recipe")
                        self.assertEqual(status, 200)
                        recipe = json.loads(payload)
                        self.assertEqual(recipe["mode"], "fixture")
                        self.assertEqual(recipe["excerpts"][0]["text"], "Thoda doodh daalo")
                        review, = recipe["reviews"]
                        self.assertEqual(review, {
                            "quote": "Add carrots", "speech_ms": 2200, "candidate_ms": [2400, 2600],
                            "frame_count": 2, "outcome": "abstained", "matched_ms": None,
                            "reason": "ambiguous_after_inspection",
                        })
                        self.assertIn({"speech_ms": 100, "action_ms": 600}, recipe["recipe"]["links"])
                        steps = recipe["recipe"]["steps"]
                        cue = next(step for step in steps if step["action_ms"] == 600)
                        self.assertEqual(cue["cue_image_url"], url + "/cues/500.jpg")
                        self.assertIn("Grated carrots", cue["cue_description"])
                        client.request("GET", cue["cue_image_url"])
                        image = client.getresponse()
                        self.assertEqual(image.status, 200)
                        self.assertEqual(image.getheader("Content-Type"), "image/jpeg")
                        self.assertEqual(image.getheader("Cache-Control"), "no-store")
                        self.assertTrue(image.read().startswith(b"\xff\xd8"))
                        sugar = next(step for step in steps if step["action_ms"] == 3800)
                        self.assertIsNone(sugar["cue_image_url"])
                        self.assertEqual(request("GET", url + "/cues/3700.jpg")[0], 404)
                        self.assertEqual(request("GET", "/api/jobs/" + "0" * 32 + "/cues/500.jpg")[0], 404)
                        status, payload = request("GET", recipe["media_url"], headers={"Range": "bytes=0-7"})
                        self.assertEqual((status, len(payload)), (206, 8))
                        status, payload = request("POST", "/api/jobs", b"invalid mp4", {"Content-Type": "video/mp4"})
                        self.assertEqual(status, 202)
                        url = json.loads(payload)["status_url"]
                        self.assertEqual(wait(url)["error"], "invalid_media")
                        self.assertEqual(request("GET", url + "/recipe")[0], 409)
                        headers = {"Content-Type": "video/mp4", "Idempotency-Key": "fixture-attempt"}
                        status, first = request("POST", "/api/jobs", b"same payload", headers)
                        self.assertEqual(status, 202)
                        self.assertEqual(request("POST", "/api/jobs", b"same payload", headers), (202, first))
                        self.assertEqual(request("POST", "/api/jobs", b"different payload", headers)[0], 409)
                finally:
                    server.shutdown()
                    thread.join()
                    server.jobs.pool.shutdown()


    def test_upload_key_survives_concurrency_and_restart(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            jobs = Jobs(root)

            def submit(store, content=b"fixture"):
                return store.create("upload", io.BytesIO(content), len(content), upload_key="retry")

            try:
                with ThreadPoolExecutor(2) as callers:
                    first, second = list(callers.map(submit, [jobs, jobs]))
                self.assertEqual(first, second)
                self.assertEqual(len([path for path in root.iterdir() if path.is_dir()]), 1)
            finally:
                jobs.pool.shutdown()

            restarted = Jobs(root)
            try:
                self.assertEqual(submit(restarted), first)
                with self.assertRaises(UploadConflict):
                    submit(restarted, b"other")
            finally:
                restarted.pool.shutdown()
