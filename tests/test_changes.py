"""Small real-route builds. No changes to source records or the shared cache."""

import base64
import json
import tempfile
import tomllib
import unittest
from pathlib import Path
from unittest.mock import patch

from build import fingerprints, validate_mechanics
from compiler.artifacts import compile_routes
from compiler.catalog import catalog
from compiler.pages import chapters, pages
from compiler.records import ROOT, sources, unpack


class Changes(unittest.TestCase):
    def test_rebuild(self):
        cfg = tomllib.loads((ROOT / "mechanics/mining.toml").read_text("utf8"))
        stamps = unpack(ROOT / "fixtures/archive-times.json.gz")
        records = {r["code"]: r for r in sources()}
        selected = ["JSE2PH", "HLSLXU"]
        if not set(selected + ["G36I7H"]) <= records.keys():
            self.skipTest("CH48 reference routes retired")
        (ROOT / ".cache").mkdir(exist_ok=True)
        lab = Path(tempfile.mkdtemp(dir=ROOT / ".cache", prefix="regression-"))
        cache = lab / "cache"

        def generate(name, keys):
            out = lab / name
            rows = [records[k].copy() for k in keys]
            pairs = compile_routes(rows, cfg["geometry"], out, cache, stamps)
            catalog(rows, out, pairs, stamps)
            pages(out, rows, cfg)
            return rows, fingerprints(out)

        rows, before = generate("base", selected)
        keys = selected + ["G36I7H"]
        more, added = generate("added", keys)
        idx = json.loads(
            (lab / "added/duo-data.js").read_text("utf8").split("=", 1)[1][:-1]
        )
        self.assertEqual(len(idx), 3)
        self.assertTrue(int.from_bytes(base64.b64decode(idx[2][3]), "little") & 1)
        self.assertEqual(len(added.keys() - before.keys()), 6)
        _, removed = generate("removed", selected)
        self.assertEqual(before, removed)
        ref = {
            k: v
            for k, v in before.items()
            if k.endswith(".html") or (ROOT / "frontend" / k).is_file()
        }

        def changes(name):
            pages(lab / name, rows, cfg)
            actual = fingerprints(lab / name)
            self.assertEqual(actual.keys(), ref.keys())
            return {k for k in ref if ref[k] != actual[k]}

        for article, expected in [
            ("algorithm", {"algorithm.html"}),
            ("math", {"math.html", "construction.html"}),
        ]:

            def edited(slug):
                return chapters(slug) + (
                    [("probe", "Probe", "hello")] if slug == article else []
                )

            with patch("compiler.pages.chapters", edited):
                self.assertEqual(changes(article), expected)
        cfg["npc"]["Topaz"] = 3.21 if cfg["npc"]["Topaz"] != 3.21 else 3.22
        self.assertEqual(changes("price"), {"index.html", "app.js"})
        cfg["npc"]["Jade"] = True
        with self.assertRaises(ValueError):
            validate_mechanics(cfg)
        # Simulate damaged reads in memory, leaving the on-disk cache intact.
        read = Path.read_bytes

        def corrupt(path):
            return (
                b"bad"
                if cache in path.parents and path.suffix == ".txt"
                else read(path)
            )

        with (
            patch.object(Path, "read_bytes", corrupt),
            self.assertRaisesRegex(ValueError, "Cache mismatch"),
        ):
            generate("broken", selected)
