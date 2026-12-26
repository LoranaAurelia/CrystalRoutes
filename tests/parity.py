"""Compare two static distributions with one offline Chromium, at two viewport sizes."""

import argparse
import io
import json
import os
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

CASES = {
    "home": "index.html",
    "topaz": "index.html?ms=8715&gem=Topaz",
    "mixed": "index.html?ms=8715&gem=mix&preset=all",
    "best": "index.html?mode=best&ms=8715&strict37=1&pTopaz=2.65&pRuby=2.4&pAmber=3&pJade=2.9",
    "team": "index.html?mode=team&ms=8715",
    "lobby": "lobby.html",
    "metal": "mithril.html?speed=5000&spread=700",
    "math": "math.html",
    "guide": "algorithm.html",
    "preview": "preview/CH48_MF_Topaz_Jade_Amethyst_14F70DF9DE.html",
}


def capture(page, root, name, path):
    url, sep, q = path.partition("?")
    page.goto((root / url).as_uri() + sep + q, wait_until="load")
    if name in ("mixed", "topaz", "metal"):
        frame = page.locator(".mini canvas").first
        frame.scroll_into_view_if_needed()
        page.wait_for_function(
            "document.querySelector('.mini canvas')?.dataset.rendered"
        )
    if name == "preview":
        page.wait_for_selector("#view canvas")
        page.locator("#next").click()
        page.locator("#warp").click()
        page.wait_for_function(
            "document.querySelector('#info')?.innerText.includes('M03')"
        )
    if name == "best":
        page.wait_for_function(
            "document.querySelector('#comparison')?.innerText.includes('最高')"
        )
        page.locator("#comparison").scroll_into_view_if_needed()
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(400)
    text = page.locator("body").inner_text()
    assert not any(x in text for x in ["NaN", "undefined", "Infinity", "加载不完整"])
    data = page.screenshot(animations="disabled", caret="hide")
    return text, Image.open(io.BytesIO(data)).convert("RGB")


def economics(page):
    return page.evaluate("""async () => {
      const F=window.RouteFit, rows=[...window.CH48.index.values()], profiles=[];
      if (!window.CH48.loaded || !rows.length) throw Error('empty catalogue');
      for (const [panel, opt] of [
        [4800,{boostOn:false,sky:false,gemzie:false}],
        [6950,{blue:false,sky:false,tank:6,hunt:5}],
        [8715,{blue:false}], [8715,{sky:false}], [8715,{}], [9015,{}], [9110,{}]
      ]) for(const hop of [2,4,8]){
        const s=F.skillFrom({...F.skillDefaults,tank:10,hunt:10,strict37:true,...opt});
        const ms=panel+s.bonus;
        if(!F.validSkill(s,ms)) throw Error('invalid skill');
        const data=rows.map(r=>{
          const a=F.computeCycle(r,ms,hop,s), rate=F.rateFactor(r,ms,hop,s,a.period);
          if (![a.minimum,a.margin,a.period,rate].every(Number.isFinite)) throw Error(r.id);
          return [r.id,a,rate];
        });
        const bytes=new TextEncoder().encode(JSON.stringify(data));
        const digest=await crypto.subtle.digest('SHA-256',bytes);
        profiles.push([panel,hop,data.length,Array.from(new Uint8Array(digest))]);
      }
      return profiles;
    }""")


def run(args):
    stats = []
    results = []
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(
            headless=True,
            executable_path=os.environ.get("CHROME"),
            args=[
                "--disable-background-networking",
                "--enable-unsafe-swiftshader",
                "--renderer-process-limit=1",
                "--disable-gpu",
            ],
        )
        try:
            for width, height in [(375, 812), (1440, 900)]:
                for name, path in CASES.items():
                    pair = []
                    for root in (args.before, args.after):
                        page = b.new_page(
                            viewport={"width": width, "height": height},
                            offline=True,
                            reduced_motion="reduce",
                        )
                        page.set_default_timeout(8500)
                        page.on("pageerror", lambda e: errors.append(str(e)))
                        page.on(
                            "requestfailed",
                            lambda r: (
                                errors.append(r.url)
                                if "ABORTED" not in str(r.failure)
                                else None
                            ),
                        )
                        pair.append(capture(page, root.resolve(), name, path))
                        if name == "home" and width == 375:
                            stats.append(economics(page))
                        page.close()
                    (t, a), (u, c) = pair
                    diff = ImageChops.difference(a, c)
                    pixels = (
                        sum(1 for p in diff.getdata() if any(p))
                        if diff.getbbox()
                        else 0
                    )
                    results.append(
                        dict(
                            case=name,
                            width=width,
                            height=height,
                            text_equal=t == u,
                            pixels=pixels,
                            bounds=diff.getbbox(),
                        )
                    )
                    print(name, width, t == u, pixels, diff.getbbox(), flush=True)
        finally:
            b.close()
    assert stats[0] == stats[1], "cycle or valuation changed"
    print(
        json.dumps(
            {
                "results": results,
                "errors": errors,
                "calculations": sum(x[2] for x in stats[0]),
            }
        )
    )
    assert not errors and all(
        row["text_equal"] and not row["pixels"] for row in results
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("before", type=Path)
    p.add_argument("after", type=Path)
    run(p.parse_args())
