"""Check the published route library or package its static files (Python 3.11+)."""
import argparse
import hashlib
import json
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
FOLDERS = {
    "assets": {".png", ".txt", ".js"},
    "downloads": {".zip", ".csv", ".json", ".txt"},
    "preview": {".html"},
    "thumbs": {".webp"},
}
ARCHIVES = {"audit-kit.zip", "construction-kit.zip", "Mithril-all.zip"}


def resources():
    for path in sorted(ROOT.iterdir()):
        if path.name in FOLDERS:
            for child in sorted(path.iterdir()):
                if child.suffix in FOLDERS[path.name]:
                    yield child
        elif path.suffix in {".html", ".css", ".js", ".svg"} or path.name in ARCHIVES:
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
        if not path.is_file() or path.is_symlink() or not path.resolve().is_relative_to(ROOT):
            raise ValueError(f"Unexpected resource: {path}")
    docs = {p: Links(p) for p in paths if p.suffix == ".html"}
    for page, doc in docs.items():
        for link in doc.links:
            if link.scheme or link.netloc:
                continue
            target = (page.parent / unquote(link.path)).resolve() if link.path else page
            if target not in files:
                raise ValueError(f"Missing link from {page.name}: {link.geturl()}")
            if link.fragment and target in docs and unquote(link.fragment) not in docs[target].ids:
                raise ValueError(f"Missing anchor from {page.name}: {link.geturl()}")
    data = (ROOT / "duo-data.js").read_text(encoding="utf-8")
    rows = json.loads(data.split("=", 1)[1].strip().rstrip(";"))
    for col in (0, 1):
        if len({row[col] for row in rows}) != len(rows):
            raise ValueError("Duplicate route ID or code")
    for key, *_ in rows:
        expected = [f"preview/{key}.html"]
        expected.extend(f"downloads/{key}{s}" for s in (".zip", ".txt", ".json", ".wp.txt"))
        expected.extend(f"thumbs/{key}-{v}.webp" for v in ("iso", "top", "side"))
        if key.startswith('CH37_'):
            expected = [n for n in expected if not n.startswith('thumbs/')]
            expected.append(f'assets/{key}.js')
        for name in expected:
            if ROOT / name not in files:
                raise ValueError(f"Missing route resource: {name}")
    if len(rows)!=2915 or len(data.encode())>=8*1024*1024:
        raise ValueError('LMT index missing routes or too large')
    import base64
    for j,(key,code,label,mask) in enumerate(rows):
        if not key.startswith('CH37_'):continue
        if len(base64.b64decode(mask))!=(j+7)//8:raise ValueError('conflict bitset '+key)
        with ZipFile(ROOT/'downloads'/(key+'.zip')) as arc:
            txt=arc.read(key+'.txt')
            pads=[[int(x)for x in p.split(':')]for p in txt.decode().strip('%').split('%')]
            doc=json.loads(arc.read(key+'.json'))
            assert pads==[[p[k]for k in 'xyz']for p in doc[key].values()]
            view=(ROOT/'assets'/(key+'.js')).read_text('utf8')
            scene=json.loads(view.removeprefix('window.CRData37(').removesuffix(');'))
            assert list(scene['pads'].values())==pads
            assert scene['waypoint'].encode()==arc.read(key+'.wp.txt')
            for suffix in ['.txt','.json','.wp.txt']:
                assert (ROOT/'downloads'/(key+suffix)).read_bytes()==arc.read(key+suffix)
    for path in paths:
        if path.suffix == ".zip":
            with ZipFile(path) as z:
                bad = z.testzip()
                if bad:
                    raise ValueError(f"Corrupt archive member: {path.name}/{bad}")
    with ZipFile(ROOT / "audit-kit.zip") as z:
        for line in z.read("versions.txt").decode().splitlines():
            digest, name = line.split()
            if hashlib.sha256((ROOT / name).read_bytes()).hexdigest() != digest:
                raise ValueError(f"Refresh audit-kit.zip for {name}")
        if math:
            subprocess.run(["node", str(ROOT / "tools" / "check-capacity.cjs")], cwd=ROOT, check=True)
    print(f"OK: {len(rows)} routes, {len(paths)} static files")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("check").add_argument("--math", action="store_true")
    commands.add_parser("pack").add_argument("output", type=Path)
    args = parser.parse_args()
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

