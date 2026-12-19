import copy
import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

from evaluation.comparison import pool
from evaluation.demo_card import render
from evaluation.protocol import read


class DemoCardTests(unittest.TestCase):
    def setUp(self):
        self.path = Path(__file__).parent.parent / "evaluation/fixtures/clear/expected.json"
        self.report = read(self.path)

    def test_fixture_marking_and_counts(self):
        html = render(self.report)
        self.assertIn("Synthetic rehearsal", html)
        self.assertIn("<td>3/4</td>", html)
        self.assertIn("<td>4/4</td>", html)
        self.assertIn("N/A (zero denominator)", html)
        self.assertIn("Pending / unavailable", html)
        self.assertIn("3 added model calls", html)
        self.assertNotIn(self.report["source_sha256"], html)

    def test_unreviewed_report_escapes_metadata_and_omits_missing_arm(self):
        report = copy.deepcopy(self.report)
        report["origin"] = "recording"
        report["split"] = "<script>alert(1)</script>"
        report["arms"] = {"no_agent": report["arms"]["no_agent"]}
        report.pop("relook_gain")
        report["arms"]["no_agent"].pop("human")
        html = render(report)
        self.assertIn("Recorded-source evaluation", html)
        self.assertIn("&lt;script&gt;", html)
        self.assertNotIn("<script>", html)
        self.assertNotIn("Single prompt", html)
        self.assertIn("Pending / unavailable", html)


    def test_pool_preserves_zero_calls_and_unavailable_time(self):
        html = render(pool(SimpleNamespace(reports=[self.path])))
        self.assertIn("Total model calls</th><td>1</td><td>0</td><td>3</td>", html)
        self.assertIn("Total elapsed time (ms)</th>" + "<td>Pending / unavailable</td>" * 3, html)

    def test_pooled_report_uses_recording_count_and_added_work(self):
        other = copy.deepcopy(self.report)
        other["source_sha256"] = "1" * 64
        for arm in self.report["arms"].values():
            arm["usage"]["elapsed_ms"] = 0
        self.report["arms"]["baseline"]["usage"]["elapsed_ms"] = 8
        other["arms"]["baseline"]["usage"]["elapsed_ms"] = 12
        other["arms"]["relook"]["usage"]["elapsed_ms"] = 0
        other["arms"]["relook"]["usage"]["model_calls"] = None
        with tempfile.TemporaryDirectory() as directory:
            paths = [Path(directory) / name for name in ("first.json", "second.json")]
            for path, data in zip(paths, (self.report, other), strict=True):
                path.write_text(json.dumps(data), encoding="utf-8")
            report = pool(SimpleNamespace(reports=paths))
        html = render(report)
        self.assertIn("Total model calls</th><td>2</td><td>0</td><td>Pending / unavailable</td>", html)
        self.assertIn("Total elapsed time (ms)</th><td>20</td><td>Pending / unavailable</td><td>0</td>", html)
        self.assertIn("Fixture cases: 2", html)
        self.assertIn("6 added model calls", html)
        self.assertIn("94 ms added time", html)
