"""Presentation templates share a single preview and generated article navigation."""

import html
import re

from jinja2 import Environment, FileSystemLoader, StrictUndefined, select_autoescape
from markdown_it import MarkdownIt

from .artifacts import write
from .records import ROOT, dump


def chapters(name):
    md = MarkdownIt("commonmark", {"html": True})
    src = (ROOT / "docs" / (name + ".md")).read_text("utf8").rstrip()
    pieces = re.split(r"^## (.+?) \{#([a-z0-9-]+)\}\n\n", src, flags=re.M)
    if pieces[0] or len(pieces) < 4:
        raise ValueError(f"Expected ## Title {{#anchor}} in {name}")
    result = []
    for i in range(1, len(pieces), 3):
        title, anchor, text = pieces[i : i + 3]
        parts = []
        for block in re.split(r"(\n{2,})", text.rstrip()):
            if block.startswith("\n\n"):
                if len(block) > 2:
                    parts.append("\n")
            elif block.isspace():
                parts.append(block)
            elif block:
                parts.append(md.render(block).rstrip())
        result.append((anchor, title, "".join(parts)))
    if len(set(x[0] for x in result)) != len(result):
        raise ValueError("Duplicate anchor")
    return result


def pages(out, rows, cfg):
    env = Environment(
        loader=FileSystemLoader(ROOT),
        undefined=StrictUndefined,
        autoescape=select_autoescape(["html"]),
        variable_start_string="@{",
        variable_end_string="}@",
        comment_start_string="{##!",
        comment_end_string="!##}",
        keep_trailing_newline=True,
    )
    env.filters["format2"] = lambda x: f"{x:.2f}"
    metal = sum(r["metal"] for r in rows)
    rates = {
        g: max(price, 2.5 if g in ("Topaz", "Ruby") else 2.8)
        for g, price in cfg["npc"].items()
    }
    bp = ["Jade", "Amber", "Sapphire", "Amethyst"]
    label = (
        f"四色 {rates['Jade']}"
        if len({rates[g] for g in bp}) == 1
        else "、".join(f"{g} {rates[g]}" for g in bp)
    )
    env.globals.update(
        example_prices=f"黄 {rates['Topaz']}、红 {rates['Ruby']}、{label}M",
        **cfg,
        total=len(rows),
        metals=metal,
        gems=len(rows) - metal,
        pretty=lambda x: f"{x:,}",
        additions=sum(r["addition"] for r in rows),
    )
    for f in sorted((ROOT / "frontend").glob("*")):
        if f.suffix in (".css", ".js"):
            write(out, f.name, env.get_template("frontend/" + f.name).render())
    for slug in [
        "index",
        "lobby",
        "mithril",
        "algorithm",
        "attributes",
        "construction",
        "math",
    ]:
        name = "math" if slug == "construction" else slug
        data = chapters(name) if name in ("math", "algorithm", "attributes") else []
        write(
            out,
            slug + ".html",
            env.get_template("templates/" + name + ".html").render(
                slug=slug, chapters=data
            ),
        )
    preview = env.get_template("templates/preview.html")
    for r in rows:
        uid = r["uid"]
        m = r["metal"]
        d = r["spec"]
        args = dict(
            amounts=d["amounts"],
            count=d["count"],
            hops=len(r["pads"]),
            uid=r["id"],
            proof=r["proof"],
            zone=r["zone"],
        )
        body = preview.render(
            title=" + ".join(r["names"]) + " · " + str(d["count"]) + " 格",
            uid=uid,
            code=r["code"],
            rid=r["id"],
            home="mithril.html" if m else "index.html",
            compare=("mithril.html#" if m else "lobby.html?route=") + uid,
            compare_title="秘银选线" if m else "同厅对照",
            download="downloads/" + uid + ".zip" if m else "index.html?route=" + uid,
            amounts=" · ".join(k + " " + str(v) for k, v in d["amounts"].items()),
            hint="亮色为本站直接可挖的秘银。"
            if m
            else "亮色为本站可挖矿，暗色为同脉其余部分。",
            fit="" if m else html.escape(dump(args), quote=True),
            first="M001" if m else "M01",
            zone="非 MF" if r["zone"] == "CH" else "MF",
            intact="三图同档完整" if m else "三图整脉完整",
        )
        write(out, "preview/" + uid + ".html", body)
