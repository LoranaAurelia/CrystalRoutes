"""Derive public JSON, download tables and collections from the ordered source list."""

import math
import zipfile
from collections import Counter

from .artifacts import archive, write
from .records import GEMS, METAL, csvdata, dump

GEAR = ["base", "s2mall", "blue", "high", "C9015", "C9110"]
COLUMNS = [
    "短码",
    "ID",
    "站位",
    "可挖",
    "跳数",
    "最少新增",
    "整块",
    "板",
    "X",
    "Y",
    "Z",
    "平面",
    "体积",
    "H",
    "最大传送距离",
    "最高脚部Y",
    "共矿线数",
    *GEMS.values(),
    *METAL,
    "8715-II",
    "8715-II-Mall",
    "8715-III",
    "8715-III-Mall",
    "9015-III-Mall",
    "9110-III-Mall",
]


def catalog(rows, out, pairs, stamps):
    meta = []
    metals = []
    speeds = {"9015": {}, "9110": {}}
    passed = Counter()
    for r in rows:
        d = r["spec"]
        uid = r["uid"]
        pads = r["pads"]
        bb = d["bounds"]
        span = d["span"]
        area = span[0] * span[2]
        gains = list(map(sum, d["byStation"]))
        top = max(p[1] for p in pads)
        proof = {}
        for k, v in r["timing"].items():
            if v < 1.5:
                continue
            passed[k] += 1
            if k.startswith("C"):
                speeds[k[1:]][r["id"]] = v
            else:
                proof[k] = v
        r["proof"] = proof
        if r["metal"]:
            shared = {
                a["uid"]: len(r["cells"] & a["cells"])
                for a in rows
                if a["metal"] and a != r
            }
            metals.append(
                dict(
                    id=uid,
                    goal=r["goal"],
                    fast=r["fast"],
                    count=d["count"],
                    hops=len(pads),
                    span=span,
                    vol=math.prod(span),
                    lo=[v[0] for v in bb],
                    hi=[v[1] for v in bb],
                    counts=list(d["amounts"].values()),
                    history=d["history"],
                    outside=d["outside"],
                    length=d["length"],
                    minimum=min(gains),
                    shared=shared,
                    padHeight=top - min(p[1] for p in pads),
                )
            )
        else:
            meta.append(
                [
                    uid,
                    r["family"],
                    d["amounts"],
                    d["full"],
                    span,
                    d["length"],
                    bb,
                    d["mineBounds"],
                    pads,
                    gains,
                    d["whole"],
                    d["H"],
                    d["Hwhole"],
                    round(max(d["H"] or 0, area / 2806), 6),
                    d["contact2"],
                    d["contact3"],
                    round(d["maxWarp"], 5),
                    proof,
                    r["overlap"],
                ]
            )
        r["csv"] = [
            r["code"],
            uid,
            r["zone"],
            d["count"],
            len(pads),
            min(gains),
            d["full"],
            d["panes"],
            *span,
            area,
            math.prod(span),
            d["H"] or "",
            round(d["maxWarp"], 5),
            top + 1,
            r["overlap"],
            *(d["amounts"].get(k, 0) for k in [*GEMS.values(), *METAL]),
            *(r["timing"].get(k, "") for k in GEAR),
        ]
    for filename, var, data in [
        ("routes48.js", "window.CH48Raw", meta),
        ("speed48.js", "window.speedChecks48", speeds),
        ("mithril.js", "const mithril", metals),
    ]:
        write(out, filename, var + "=" + dump(data) + ";")
    stats = dict(
        version="CH48-2400s",
        routes=len(rows),
        points=sum(len(r["pads"]) for r in rows),
        group=dict(
            Counter(
                "mithril"
                if r["metal"]
                else "mixed"
                if len(r["family"]) > 1
                else r["zone"] + "-single"
                for r in rows
            )
        ),
        replayProfiles=sum(len(r["timing"]) for r in rows),
        passed=dict(passed),
        conflictPairs=pairs,
        maxWarp=max(r["spec"]["maxWarp"] for r in rows),
        minYield=min(r["csv"][5] for r in rows),
        totalCells=sum(r["spec"]["count"] for r in rows),
        families=dict(Counter(r["zone"] + "-" + r["family"] for r in rows)),
    )
    write(out, "catalog-info.json", dump(stats))
    write(out, "downloads/routes.csv", csvdata([COLUMNS] + [r["csv"] for r in rows]))

    def bundle(name, group, fmt=None):
        stamp = stamps.get(name.split("/")[-1], [0, 0, 0])

        def files():
            yield (
                "routes.csv",
                csvdata([COLUMNS] + [r["csv"] for r in group]),
                stamp,
                False,
            )
            for r in group:
                uid = r["uid"]
                times = stamps.get(uid, [[0, 0, 0]] * 8)
                with zipfile.ZipFile(out / "downloads" / (uid + ".zip")) as z:
                    for sub, i in [
                        ("Melody", 0),
                        ("SCT", 1),
                        ("Waypointer", 2),
                        ("LMT/import", 6),
                    ]:
                        if fmt and sub.split("/")[0] != fmt:
                            continue
                        f = z.namelist()[i]
                        yield (
                            sub + "/" + (r["code"] + ".json" if i == 6 else f),
                            z.read(f),
                            times[i],
                            True,
                        )

        write(out, name, archive(files()))

    bundle("downloads/CH48-Full.zip", rows)
    for f in ["LMT", "Melody", "SCT", "Waypointer"]:
        bundle("downloads/All-" + f + ".zip", rows, f)
    m = [r for r in rows if r["metal"]]
    bundle("downloads/Mithril-Waypointer.zip", m, "Waypointer")
    bundle("Mithril-all.zip", m)
    bundle("downloads/Mixed.zip", [r for r in rows if len(r["family"]) > 1])
    bundle("downloads/CH48-Additions.zip", [r for r in rows if r["addition"]])
    return stats
