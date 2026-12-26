"""Import a verified CH48 solver export and its corresponding voxel payload."""

import argparse
import csv
import gzip
import hashlib
import io
import json
import re
import sys
from pathlib import Path
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from compiler.records import GEMS, ROOT, dump, sources, timing


def convert(bundle, scene, order, tests, goal, fast, addition=True):
    with ZipFile(bundle) as z:
        spec = json.loads(z.read("规格.json"))
        uid, code = spec["id"], spec["code"]
        if not re.fullmatch("[A-Z0-9]{6}", code):
            raise ValueError("Invalid code")
        rid = uid.split("_")[-1]
        if not re.fullmatch("[A-F0-9]{10}", rid):
            raise ValueError("Invalid ID")
        k = spec["family"]
        if not re.fullmatch("M|[RTJASV]{1,4}", k) or spec["zone"] not in ("MF", "CH"):
            raise ValueError(k)
        prefix = (
            "CH_Mithril_48_"
            if k == "M"
            else "CH48_" + spec["zone"] + "_" + "_".join(GEMS[c] for c in k) + "_"
        )
        if uid != prefix + rid or not spec["whole"]:
            raise ValueError("Expected intact survey with matching ID")
        t = Path(scene).read_text("utf8")
        data = json.loads(t.removeprefix("window.CRData48(").removesuffix(");"))
        pads = spec["pads"]
        if (
            list(data["pads"].values()) != pads
            or data["waypoint"] != z.read(uid + ".wp.txt").decode()
        ):
            raise ValueError("Scene and download do not match")
        if spec["zone"] == "MF" and not tests:
            raise ValueError("Supply --timing from the solver for MF")
        timing(tests)
        aims = {q: [] for q in data["pads"]}
        for line in csv.DictReader(
            io.StringIO(z.read("逐矿瞄点.csv").decode("utf-8-sig"))
        ):
            aims[line["站号"]].append(
                [
                    *(int(line[c]) for c in "XYZ"),
                    int(line["类型"] == "pane"),
                    *(float(line["aim" + c]) for c in "XYZ"),
                ]
            )
        meta = dict(
            order=order,
            id=rid,
            family=k,
            zone=spec["zone"],
            engine=spec["engine"],
            addition=addition,
        )
        if k == "M":
            if not goal:
                raise ValueError("Supply --goal for mithril")
            meta.update(goal=goal, fast=fast)
        text = "".join(f"{key} = {dump(value)}\n" for key, value in meta.items())
        text += "pads = [\n" + "".join("  " + str(q) + ",\n" for q in pads) + "]\n"
        evidence = dict(
            binding=hashlib.sha256(dump([uid, pads]).encode()).hexdigest(),
            body=data["body"],
            near=data["near"],
            aims=list(aims.values()),
            timing=tests,
            waypoint=data["waypoint"],
            outside=spec["outside"],
        )
        return (
            code,
            text,
            gzip.compress(dump(evidence).encode(), compresslevel=4, mtime=0),
        )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("bundle", type=Path)
    p.add_argument("scene", type=Path)
    p.add_argument("--timing", type=Path)
    p.add_argument("--goal", type=int)
    p.add_argument("--fast", action="store_true")
    p.add_argument("--write", action="store_true")
    args = p.parse_args()
    records = sources()
    data = json.loads(args.timing.read_text("utf8")) if args.timing else {}
    code, text, blob = convert(
        args.bundle,
        args.scene,
        max(r["order"] for r in records) + 1,
        data,
        args.goal,
        args.fast,
    )
    dst = ROOT / "routes" / code
    if dst.exists() or any('id = "' + r["id"] + '"' in text for r in records):
        p.error("Duplicate code or ID")
    print("New route:", dst, "route.toml and survey.json.gz")
    if args.write:
        dst.mkdir()
        with (dst / "survey.json.gz").open("xb") as f:
            f.write(blob)
        with (dst / "route.toml").open("xb") as f:
            f.write(text.encode())
