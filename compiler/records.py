"""Canonical route source and coordinate-based derived fields."""

import base64
import csv
import gzip
import hashlib
import io
import json
import math
import re
import tomllib
from collections import Counter
from pathlib import Path

import numpy as np

from .spatial import calc, enc, pressure, protections

ROOT = Path(__file__).resolve().parents[1]
GEMS = dict(zip("RTJASV", ["Ruby", "Topaz", "Jade", "Amber", "Sapphire", "Amethyst"]))
METAL = ["Gray", "Green", "Blue"]


def dump(v):
    return json.dumps(v, ensure_ascii=False, separators=(",", ":"))


def unpack(p):
    with gzip.open(p, "rt", encoding="utf8") as f:
        return json.load(f)


def csvdata(rows):
    stream = io.StringIO()
    csv.writer(stream).writerows(rows)
    return stream.getvalue().encode("utf-8-sig")


def sources():
    rows = []
    for path in sorted((ROOT / "routes").glob("*/route.toml")):
        r = tomllib.loads(path.read_text("utf8"))
        code = path.parent.name
        k = r["family"]
        metal = k == "M"
        names = ["Mithril"] if metal else [GEMS[ch] for ch in k]
        if not re.fullmatch("[A-Z0-9]{6}", code) or not re.fullmatch(
            "[A-F0-9]{10}", r["id"]
        ):
            raise ValueError(f"Invalid identity: {path}")
        if r["zone"] not in ("MF", "CH") or len(set(k)) != len(k):
            raise ValueError(code)
        uid = (
            "CH_Mithril_48_"
            if metal
            else "CH48_" + r["zone"] + "_" + "_".join(names) + "_"
        ) + r["id"]
        pads = r["pads"]
        if not 2 <= len(pads) <= 512 or len(set(map(tuple, pads))) != len(pads):
            raise ValueError(f"Duplicate or missing pads {code}")
        if not all(type(i) is int for p in pads for i in p) or not all(
            192 <= x < 832 and 31 <= y < 222 and 192 <= z < 832 for x, y, z in pads
        ):
            raise ValueError(f"Outside CH {code}")
        r.update(code=code, uid=uid, names=names, path=path, metal=metal)
        rows.append(r)
    for key in ["id", "code", "order"]:
        if len({r[key] for r in rows}) != len(rows):
            raise ValueError(f"Duplicate {key}")
    return sorted(rows, key=lambda r: r["order"])


def imports(r, seq):
    pads = r["pads"]
    native = dict(
        schema=1,
        code=r["code"],
        id=r["uid"],
        world="crystal_hollows",
        loop=True,
        oreFilter=r["names"],
        stations=[
            dict(id=q, pad=p, next=t) for q, p, t in zip(seq, pads, seq[1:] + seq[:1])
        ],
    )
    sct = {r["uid"]: {t[1:] + " " + t: dict(zip("xyz", p)) for t, p in zip(seq, pads)}}
    return ["".join("%s:%s:%s%%" % tuple(p) for p in pads), dump(sct), dump(native)]


def xyz(a):
    a = np.asarray(a, "i4")
    return np.column_stack([a // 229376, a // 1024 % 224, a % 1024])


def bounds(a):
    return np.stack([a.min(0), a.max(0)], axis=1).tolist()


def timing(doc):
    out = {}
    for profile, tests in doc.items():
        if set(tests) != {"solo", "pair"} or any(
            len(t["mins"]) != 12 for t in tests.values()
        ):
            raise ValueError(f"Incomplete replay {profile}")
        out[profile] = round(min(min(t["mins"]) for t in tests.values()), 3)
    return out


def derive(r, padmap, geo):
    doc = unpack(r["path"].with_name("survey.json.gz"))
    uid, pads, metal = r["uid"], r["pads"], r["metal"]
    if doc["binding"] != hashlib.sha256(dump([uid, pads]).encode()).hexdigest():
        raise ValueError(
            f"{uid}: station order changed, regenerate survey and Waypointer payload"
        )
    if not doc["waypoint"].startswith("WP:") or len(doc["aims"]) != len(pads):
        raise ValueError(uid)
    mf = r["zone"] == "MF"
    if any((y + 1 <= geo["mf_feet"]) != mf for x, y, z in pads):
        raise ValueError(f"{uid}: invalid region")
    seq = [("M%03d" if metal else "M%02d") % (i + 1) for i in range(len(pads))]
    names = METAL if metal else list(GEMS.values())
    palette = (
        ["#b8afc6", "#53d3ad", "#65aaee"]
        if metal
        else ["#ff4665", "#ffce35", "#55ed92", "#ff842c", "#4dbbff", "#c380ff"]
    )
    scene = dict(
        pads=dict(zip(seq, pads)),
        paths={"M": seq},
        cool={},
        access={},
        breakdown={},
        palette=dict(zip(names, palette)),
        waypoint=doc["waypoint"],
        metal=metal,
        body=doc["body"],
        near=doc["near"],
    )
    vox = np.frombuffer(
        base64.b64decode(doc["body"], validate=True),
        dtype=[("pos", "<u4"), ("meta", "u1")],
    )
    body = dict(zip(vox["pos"].tolist(), vox["meta"].tolist()))
    seen = set()
    flat = []
    by = []
    steps = []
    aims = []
    jumps = []
    table = [
        ["站号", "X", "Y", "Z", "类型", "首次计入", "aimX", "aimY", "aimZ", "矿物"]
    ]
    family = METAL if metal else r["names"]
    for i, (station, p) in enumerate(zip(seq, pads)):
        target = pads[(i + 1) % len(pads)]
        eye = [p[0] + 0.5, p[1] + geo["eye"], p[2] + 0.5]
        far = [
            max(
                abs(round(e * 100) - 100 * v - 80),
                abs(
                    round((e + (geo["extension"] if j == 1 else 0)) * 100)
                    - 100 * v
                    - 20
                ),
            )
            for j, (e, v) in enumerate(zip(eye, target))
        ]
        jumps.append(math.sqrt(sum(a * a for a in far)) / 100)
        counts = Counter()
        added = Counter()
        full = 0
        aims.append([])
        access = []
        for x, y, z, pane, ax, ay, az in doc["aims"][i]:
            cell = enc(x, y, z)
            meta = body[cell]
            color = names[(meta >> 5) - 1]
            if (
                color not in family
                or bool(meta & 31) != bool(pane)
                or math.dist(eye, [ax, ay, az]) > geo["reach"] + 1e-8
            ):
                raise ValueError(f"{uid}: invalid aim at {station}")
            first = cell not in seen
            access.append(cell)
            aims[-1].append([ax, ay, az])
            counts[color] += 1
            if first:
                flat.append(cell * 16 + 2 * (meta >> 5) + pane)
                seen.add(cell)
                added[color] += 1
                full += 1 - pane
            table.append(
                [
                    station,
                    x,
                    y,
                    z,
                    "pane" if pane else "block",
                    int(first),
                    ax,
                    ay,
                    az,
                    color,
                ]
            )
        by.append([added[c] for c in family])
        scene["access"][station] = access
        scene["breakdown"][station] = " · ".join(
            k + " " + str(v) for k, v in counts.items()
        )
        n = sum(by[-1])
        steps.append(
            [
                station,
                *p,
                n,
                full,
                n - full,
                seq[(i + 1) % len(seq)],
                round(jumps[-1], 6),
            ]
        )
    if min(map(sum, by)) < 12 or max(jumps) > geo["warp_reach"]:
        raise ValueError(f"{uid}: gain or warp limit")
    pts = xyz(list(seen))
    whole = xyz(list(body))
    bb = bounds(np.vstack([whole, pads]))
    lo, hi = np.array(bb).T
    span = (hi - lo + 1).tolist()
    touch = calc(pts).tolist() if mf else [0] * 6
    H = round(pressure(touch), 7) if mf else None
    hx = round(pressure(calc(whole).tolist()), 7) if mf else 0
    area = span[0] * span[2]
    c2, c3 = (
        [
            round(math.prod(max(1, n) for n in t) ** (1 / 3), 4)
            for t in [touch[:3], touch[3:]]
        ]
        if mf
        else [area, math.prod(span)]
    )
    length = round(np.linalg.norm(np.roll(pads, 1, 0) - pads, axis=1).sum(), 3)
    total = len(seen)
    full = sum(step[5] for step in steps)
    amounts = dict(zip(family, map(sum, zip(*by))))
    scene["stats"] = {
        "M": dict(
            count=total,
            full=full,
            lo=lo.tolist(),
            hi=hi.tolist(),
            span=span,
            length=length,
            steps=steps,
        )
    }
    spec = dict(
        id=uid,
        code=r["code"],
        version="CH48",
        engine=r["engine"],
        zone=r["zone"],
        family=r["family"],
        amounts=amounts,
        count=total,
        hops=len(pads),
        full=full,
        panes=total - full,
        history=[total] * 3,
        whole=True,
        wholeQ=len(body),
        bounds=bb,
        mineBounds=bounds(pts),
        span=span,
        length=length,
        pads=pads,
        byStation=by,
        H=H,
        Hwhole=hx,
        contact2=c2,
        contact3=c3,
        touch=touch,
        maxWarp=max(jumps),
        outside=doc["outside"],
        eye=[0.5, geo["eye"], 0.5],
        yEyeWarp=[geo["eye"], geo["eye"] + geo["extension"]],
        aimMargin=geo["aim_margin"],
        warpTolerance=geo["warp_tolerance"],
        reach=geo["reach"],
    )
    protection = protections(pads, aims, padmap, geo)
    sta = [["站号", "X", "Y", "Z", "新增", "整块", "板", "下一站", "最远距离"]] + steps
    txt, sct, native = imports(r, seq)
    return (
        dict(spec=spec, flat=flat, protect=protection, timing=timing(doc["timing"])),
        scene,
        [txt, sct, doc["waypoint"], csvdata(sta), csvdata(table), dump(spec), native],
    )
