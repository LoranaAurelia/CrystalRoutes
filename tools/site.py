"""Check the published route library or package its static files (Python 3.11+)."""

import argparse
import base64
import csv
import json
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1] / "dist"
FOLDERS = {
    "assets": {".png", ".txt", ".js"},
    "downloads": {".zip", ".csv", ".json", ".txt"},
    "preview": {".html"},
}
ROOT_FILES = {
    ".nojekyll",
    "catalog-info.json",
    "comparison.csv",
    "Mithril-all.zip",
    "math47.pdf",
}


def resources():
    for path in sorted(ROOT.iterdir()):
        if path.name in FOLDERS:
            for child in sorted(path.iterdir()):
                if child.suffix in FOLDERS[path.name]:
                    yield child
        elif path.suffix in {".html", ".css", ".js", ".svg"} or path.name in ROOT_FILES:
            yield path


class Links(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.links = []
        self.ids = set()
        self.feed(file.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        for name in ("src", "href"):
            if attrs.get(name):
                self.links.append(urlsplit(attrs[name]))


def check(paths, math):
    files = set(paths)
    for path in files:
        if (
            not path.is_file()
            or path.is_symlink()
            or not path.resolve().is_relative_to(ROOT)
        ):
            raise ValueError(f"Unexpected resource: {path}")
    metal_ids = {
        item["id"]
        for item in json.loads(
            (ROOT / "mithril.js")
            .read_text(encoding="utf-8")
            .split("=", 1)[1]
            .strip()
            .rstrip(";")
        )
    }
    docs = {p: Links(p) for p in paths if p.suffix == ".html"}
    for page, doc in docs.items():
        for link in doc.links:
            if link.scheme or link.netloc:
                continue
            target = (page.parent / unquote(link.path)).resolve() if link.path else page
            if target not in files:
                raise ValueError(f"Missing link from {page.name}: {link.geturl()}")
            if (
                link.fragment
                and target in docs
                and unquote(link.fragment) not in docs[target].ids
            ):
                if target.name == "mithril.html" and link.fragment in metal_ids:
                    continue
                raise ValueError(f"Missing anchor from {page.name}: {link.geturl()}")
    data = (ROOT / "duo-data.js").read_text(encoding="utf-8")
    rows = json.loads(data.split("=", 1)[1].strip().rstrip(";"))
    for col in (0, 1):
        if len({row[col] for row in rows}) != len(rows):
            raise ValueError("Duplicate route ID or code")
    info = json.loads((ROOT / "catalog-info.json").read_text(encoding="utf-8"))
    if len(rows) != info["routes"] or len(data.encode()) >= 8 * 1024 * 1024:
        raise ValueError("LMT index has missing routes or exceeds the size limit")
    with (ROOT / "downloads/routes.csv").open(
        encoding="utf-8-sig", newline=""
    ) as source:
        table = [(row["ID"], row["短码"]) for row in csv.DictReader(source)]
    if table != [(row[0], row[1]) for row in rows]:
        raise ValueError("Route list does not match the published short codes")
    indexed = {key for key, *_ in rows}
    if {p.stem for p in (ROOT / "preview").glob("*.html")} != indexed:
        raise ValueError("Missing or obsolete route preview")
    points = conflicts = 0
    for j, (key, code, _, mask) in enumerate(rows):
        edges = int.from_bytes(base64.b64decode(mask, validate=True), "little")
        if edges >> j:
            raise ValueError(f"Invalid conflict mask for {key}")
        conflicts += edges.bit_count()
        view = (ROOT / "assets" / f"{key}.js").read_text(encoding="utf-8")
        scene = json.loads(view.removeprefix("window.CRData48(").removesuffix(");"))
        with ZipFile(ROOT / "downloads" / f"{key}.zip") as arc:
            for suffix in [".txt", ".json", ".wp.txt"]:
                name = key + suffix
                if (ROOT / "downloads" / name).read_bytes() != arc.read(name):
                    raise ValueError(f"Route download differs from bundle: {name}")
            pads = [
                [int(x) for x in p.split(":")]
                for p in arc.read(key + ".txt").decode().strip("%").split("%")
            ]
            sct = json.loads(arc.read(key + ".json"))[key]
            native = json.loads(arc.read(code + ".lmt.json"))
            spec = json.loads(arc.read("规格.json"))
            if not (
                pads
                == [[p[k] for k in "xyz"] for p in sct.values()]
                == [s["pad"] for s in native["stations"]]
                == list(scene["pads"].values())
                == spec["pads"]
            ):
                raise ValueError(f"Inconsistent station sequence for {key}")
            if (
                native["id"] != key
                or native["code"] != code
                or scene["waypoint"].encode() != arc.read(key + ".wp.txt")
            ):
                raise ValueError(f"Inconsistent imports for {key}")
            if spec["zone"] == "MF" and any(y + 1 > 64 for _, y, _ in pads):
                raise ValueError(f"Stand above MF in {key}")
            points += len(pads)
    if points != info["points"] or conflicts != info["conflictPairs"]:
        raise ValueError("Station or conflict totals differ from catalog-info.json")
    for path in paths:
        if path.suffix == ".zip":
            with ZipFile(path) as z:
                bad = z.testzip()
                if bad:
                    raise ValueError(f"Corrupt archive member: {path.name}/{bad}")
    if math:
        subprocess.run(
            ["node", str(Path(__file__).with_name("check-capacity.cjs"))],
            cwd=ROOT,
            check=True,
        )
    print(f"OK: {len(rows)} routes, {len(paths)} static files")


def main():
    global ROOT
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("check").add_argument("--math", action="store_true")
    commands.add_parser("pack").add_argument("output", type=Path)
    args = parser.parse_args()
    ROOT = args.root.resolve()
    paths = list(resources())
    check(paths, getattr(args, "math", False))
    if args.command == "pack":
        if args.output.resolve().parent in {ROOT / d for d in FOLDERS}:
            parser.error("Choose an output outside the asset folders")
        with ZipFile(args.output, "x", ZIP_DEFLATED, compresslevel=5) as archive:
            for path in paths:
                archive.write(path, path.relative_to(ROOT))
        print(args.output.resolve())


if __name__ == "__main__":
    main()
