"""Reproducible imports, content-addressed cache and shared route indexes."""

import base64
import hashlib
import io
import json
import zipfile
import zlib
from collections import defaultdict
from pathlib import Path

import numpy as np

from .records import derive, dump, enc


def digest(data):
    return hashlib.sha256(data).hexdigest()


def archive(items):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for name, data, stamp, external in items:
            item = zipfile.ZipInfo(name, (2026, 12, 26, *stamp))
            item.create_system = 0
            item.external_attr = 2176188416 if external else 25165824
            z.writestr(item, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=3)
    return buf.getvalue()


def write(root, name, data):
    path = root / name
    if not path.resolve().is_relative_to(root):
        raise ValueError(path)
    path.parent.mkdir(exist_ok=True, parents=True)
    with path.open("xb") as f:
        f.write(data.encode() if isinstance(data, str) else data)


def compile_routes(rows, geo, out, cache, stamps):
    owners = defaultdict(int)
    supports = defaultdict(int)
    padmap = np.zeros((640, 224, 640), "u1")
    for i, r in enumerate(rows):
        for x, y, z in r["pads"]:
            padmap[x - 192, y, z - 192] = 1
            supports[enc(x, y, z)] |= 1 << i
    shared = digest(
        b"".join(
            p.read_bytes()
            for p in [
                Path(__file__),
                Path(__file__).with_name("spatial.py"),
                Path(__file__).with_name("records.py"),
            ]
        )
        + dump([geo, [r["pads"] for r in rows]]).encode()
    )
    lobby = []
    index = []
    hits = [0] * len(rows)
    blocked = [0] * len(rows)
    fresh = 0
    for i, r in enumerate(rows):
        uid, code = r["uid"], r["code"]
        path = r["path"]
        times = stamps.get(uid, [[0, 0, 0]] * 8)
        key = digest(
            dump(
                [
                    code,
                    shared,
                    times,
                    digest(path.read_bytes()),
                    digest(path.with_name("survey.json.gz").read_bytes()),
                ]
            ).encode()
        )
        folder = cache / key[:2] / key
        files = ["assets/" + uid + ".js"] + [
            "downloads/" + uid + s for s in (".txt", ".json", ".wp.txt", ".zip")
        ]
        if (folder / "data").is_file():
            g = json.loads(zlib.decompress((folder / "data").read_bytes()))
            checks = g.pop("checks")
            for name in files:
                data = (folder / name).read_bytes()
                if digest(data) != checks[name]:
                    raise ValueError(f"Cache mismatch: {folder / name}")
                write(out, name, data)
        else:
            fresh += 1
            g, scene, payload = derive(r, padmap, geo)
            g["protect"] = {
                str(k): j
                for k, j in g["protect"].items()
                if supports.get(k, 0) & ~(1 << i)
            }
            payload.append(
                "居中潜行，清完本站后瞄下一垫脚中心，末站回到首站。\nMelody 取 TXT，SCT 取同名 JSON。Waypointer 复制 .wp.txt 的全部内容，在游戏中执行 /wp import。\nLMT 短码在新站部署后生效。在线命令 /loranamt "
                + code
                + "\nhttps://skb-mining-route.xuetao.host/preview/"
                + uid
                + ".html"
            )
            names = [
                uid + ".txt",
                uid + ".json",
                uid + ".wp.txt",
                "路点.csv",
                "逐矿瞄点.csv",
                "规格.json",
                code + ".lmt.json",
                "使用说明.txt",
            ]
            bundle = archive(
                (name, payload[t], times[t], t in (0, 1, 2, 6))
                for t, name in enumerate(names)
            )
            for name, data in zip(
                files,
                ["window.CRData48(" + dump(scene) + ");", *payload[:3], bundle],
                strict=True,
            ):
                write(out, name, data)
            g["checks"] = {}
            for name in files:
                data = (out / name).read_bytes()
                g["checks"][name] = digest(data)
                if not (folder / name).exists():
                    write(folder, name, data)
                elif (folder / name).read_bytes() != data:
                    raise ValueError(f"Incomplete cache: {folder / name}")
            write(folder, "data", zlib.compress(dump(g).encode(), 1))
        spec = g["spec"]
        r.update(spec=spec, timing=g["timing"])
        bit = 1 << i
        for cell in g["flat"]:
            owners[cell // 16] |= bit
        for x in g["protect"]:
            blocked[i] |= supports[int(x)]
        raw = np.asarray(g["flat"], "<u4")
        if r["metal"]:
            r["cells"] = set(g["flat"])
        lobby.append([base64.b64encode(raw.tobytes()).decode(), g["protect"], {}])
        index.append(
            [
                uid,
                code,
                " + ".join(r["names"])
                + " · "
                + str(spec["count"])
                + " 格 · "
                + str(len(r["pads"]))
                + " 跳",
                "",
            ]
        )
        if i % 250 == 0:
            print(i, uid, flush=True)
    for bits in set(owners.values()):
        m = bits
        while m:
            b = m & -m
            m -= b
            hits[b.bit_length() - 1] |= bits
    for i, m in enumerate(blocked):
        while m:
            b = m & -m
            m -= b
            blocked[b.bit_length() - 1] |= 1 << i
    pairs = 0
    for i, r in enumerate(rows):
        mask = (blocked[i] | hits[i]) & ((1 << i) - 1)
        pairs += mask.bit_count()
        r["overlap"] = hits[i].bit_count() - 1
        index[i][3] = base64.b64encode(mask.to_bytes((i + 7) // 8, "little")).decode()
    write(out, "duo-data.js", "window.CRIndex=" + dump(index) + ";")
    write(out, "lobby48.js", "window.Lobby48=" + dump(lobby) + ";")
    print("Recompiled", fresh, "of", len(rows), "routes")
    return pairs
