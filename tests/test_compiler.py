import copy
import gzip
import json
import tempfile
import tomllib
import unittest
from pathlib import Path
from unittest.mock import patch

from build import validate_mechanics
from compiler.pages import chapters
from compiler.records import ROOT, sources, unpack
from tools.import_route import convert


class Regression(unittest.TestCase):
    def test_policy(self):
        cfg = tomllib.loads((ROOT / "mechanics/mining.toml").read_text("utf8"))
        validate_mechanics(cfg)
        cfg["npc"]["Ruby"] += 0.1
        validate_mechanics(cfg)
        for key, setting in [("geometry", "mf_feet"), ("mining", "cooldown")]:
            new = copy.deepcopy(cfg)
            new[key][setting] += 1
            with self.assertRaises(ValueError):
                validate_mechanics(new)

    def test_markdown(self):
        with (
            tempfile.TemporaryDirectory() as tmp,
            patch("compiler.pages.ROOT", Path(tmp)),
        ):
            path = Path(tmp) / "docs/math.md"
            path.parent.mkdir()
            path.write_text("## 校验 {#test}\n\n这段有 **重点**。\n", encoding="utf8")
            doc = chapters("math")
            self.assertIn("<strong>重点</strong>", doc[0][2])
            path.write_text(
                path.read_text("utf8") + "\n## 重复 {#test}\n\n正文", encoding="utf8"
            )
            with self.assertRaises(ValueError):
                chapters("math")

    def test_solver_roundtrip(self):
        out = Path(__import__("os").environ.get("TEST_DIST", "dist"))
        items = sources()
        for r in [
            items[0],
            next(r for r in items if r["metal"]),
            next(r for r in items if r["code"] == "G36I7H"),
        ]:
            name = r["uid"]
            evidence = unpack(r["path"].with_name("survey.json.gz"))
            code, text, blob = convert(
                out / "downloads" / (name + ".zip"),
                out / "assets" / (name + ".js"),
                r["order"],
                evidence["timing"],
                r.get("goal"),
                r.get("fast", False),
                r["addition"],
            )
            self.assertEqual(r["code"], code)
            self.assertEqual(
                tomllib.loads(text), tomllib.loads(r["path"].read_text("utf8"))
            )
            self.assertTrue(json.loads(gzip.decompress(blob)) == evidence)


if __name__ == "__main__":
    unittest.main()
