"""Compile to a new static folder. Never remove a previous deployment."""

import argparse
import json
import sys
import tomllib
import zipfile
from pathlib import Path

from compiler.artifacts import compile_routes, digest, write
from compiler.catalog import catalog
from compiler.pages import pages
from compiler.records import ROOT, sources, unpack


def fingerprints(out):
    return {
        f.relative_to(out).as_posix(): digest(f.read_bytes())
        for f in sorted(out.rglob("*"))
        if f.is_file()
    }


def validate_mechanics(cfg):
    verified = tomllib.loads((ROOT / "mechanics/verified.toml").read_text("utf8"))
    for group in ("geometry", "mining"):
        actual = digest(json.dumps(cfg[group], sort_keys=True).encode())
        if actual != verified[group]:
            raise ValueError(
                f"{group} changed. Refresh solver evidence before publication. Fingerprint: {actual}"
            )
    if set(cfg["npc"]) != {
        "Topaz",
        "Ruby",
        "Jade",
        "Amber",
        "Sapphire",
        "Amethyst",
    } or not all(type(x) in (float, int) and 0 < x < 1e6 for x in cfg["npc"].values()):
        raise ValueError("Expected six positive NPC prices in millions")


def build():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--output", type=Path, default=ROOT / "dist")
    p.add_argument("--baseline", action="store_true")
    p.add_argument("--plan", action="store_true")
    p.add_argument("--zip", type=Path)
    a = p.parse_args()
    out = a.output.resolve()
    if out.exists() or a.zip and a.zip.exists():
        p.error("Choose a new output path")
    cfg = tomllib.loads((ROOT / "mechanics/mining.toml").read_text("utf8"))
    validate_mechanics(cfg)
    rows = sources()
    print(f"{len(rows)} records -> {out} | {a.zip}", flush=True)
    if a.plan:
        return
    out.mkdir(parents=True)
    for f in (ROOT / "public").rglob("*"):
        if f.is_file():
            write(out, f.relative_to(ROOT / "public"), f.read_bytes())
    stamps = unpack(ROOT / "fixtures/archive-times.json.gz")
    pairs = compile_routes(rows, cfg["geometry"], out, ROOT / ".cache", stamps)
    summary = catalog(rows, out, pairs, stamps)
    pages(out, rows, cfg)
    print(summary["group"], pairs, flush=True)
    actual = fingerprints(out)
    if a.baseline:
        expected = unpack(ROOT / "fixtures/ch48.sha256.json.gz")
        bad = [
            n
            for n in sorted(set(expected) | set(actual))
            if expected.get(n) != actual.get(n)
        ]
        print(f"Baseline {len(actual)} files, {len(bad)} differences", bad[:10])
        if bad:
            sys.exit(1)
    if a.zip:
        with zipfile.ZipFile(a.zip, "x", zipfile.ZIP_DEFLATED, compresslevel=5) as z:
            for n in sorted(actual):
                # Avoid embedding the host's file times, permissions and OS.
                entry = zipfile.ZipInfo(n, (2026, 12, 26, 0, 0, 0))
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                z.writestr(
                    entry,
                    (out / n).read_bytes(),
                    compress_type=zipfile.ZIP_DEFLATED,
                    compresslevel=5,
                )
        with zipfile.ZipFile(a.zip) as z:
            if any(digest(z.read(n)) != v for n, v in actual.items()):
                raise ValueError("ZIP mismatch")


if __name__ == "__main__":
    build()
