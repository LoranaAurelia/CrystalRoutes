import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()


def test():
    with sync_playwright() as p:
        b = p.chromium.launch(
            executable_path=__import__("os").getenv("CHROME"),
            headless=True,
            args=[
                "--disable-background-networking",
                "--disable-gpu",
                "--enable-unsafe-swiftshader",
                "--renderer-process-limit=1",
                "--no-first-run",
                "--no-default-browser-check",
                "--disable-breakpad",
            ],
        )
        tab = b.new_page(viewport={"width": 375, "height": 790}, offline=True)
        tab.set_default_timeout(4200)
        err = []
        tab.on("pageerror", lambda r: err.append(str(r) + " " + str(r.stack)[:270]))
        tab.on(
            "requestfailed",
            lambda r: (
                err.append(r.url[-110:] + " " + str(r.failure))
                if r.failure and "ABORTED" not in r.failure
                else None
            ),
        )

        def go(s):
            page, sep, q = s.partition("?")
            tab.goto((root / page).as_uri() + sep + q, wait_until="load")
            tab.wait_for_timeout(120)

        ev = tab.evaluate

        def stats(name):
            print(
                name,
                ev(
                    "()=>[document.body.scrollWidth,innerWidth,document.querySelectorAll('article').length,document.querySelectorAll('.mini37[data-rendered]').length,document.querySelector('#heading')?.innerText,document.querySelector('#result')?.innerText,document.body.innerText.match(/(?:NaN|undefined|Infinity|加载不完整)/g)]"
                ),
                err[-1:] if err else "",
                flush=True,
            )

        try:
            go("index.html?gem=Topaz&ms=8715")
            stats("topaz")
            print(
                ev(
                    "()=>[routes.length,CH48.loaded,Duo.ids.size,document.querySelector('#dataError').hidden,document.querySelector('#results').innerText.slice(0,198)]"
                ),
                flush=True,
            )
            tab.locator("#mixedMode").check(force=True)
            tab.locator("#preset").select_option("all")
            tab.wait_for_timeout(250)
            stats("mix")
            assert tab.locator("#library").count() == 0
            tab.locator("#compact37").check(force=True)
            tab.wait_for_timeout(90)
            stats("compact")
            tab.locator("#compact37").uncheck(force=True)
            tab.locator("#bestMode").click()
            tab.wait_for_timeout(180)
            stats("best")
            print(
                ev("()=>document.getElementById('comparison').innerText.slice(0,142)")
            )
            tab.locator("#teamMode").click()
            tab.wait_for_timeout(90)
            stats("team")
            go(
                "index.html?mode=best&ms=8715&strict37=1&pRuby=2.34&pTopaz=2.7&pSapphire=3.3"
            )
            stats("strict")
            print(
                ev("()=>document.getElementById('comparison').innerText.slice(0,145)")
            )
            go("index.html?gem=mix&mix=Ruby%2CTopaz&ms=7050")
            stats("rt")
            tab.locator("#results .mini a").first.click()
            tab.wait_for_timeout(350)
            stats("view")
            print(
                ev(
                    '()=>[location.pathname.slice(-50),document.querySelector("#info")?.innerText,document.querySelector("#stats")?.innerText]'
                )
            )
            tab.locator("#next").click()
            tab.locator("#mine").click()
            tab.locator("#warp").click()
            tab.locator("header .brand").click()
            tab.wait_for_timeout(250)
            stats("back")
            go("mithril.html?speed=5000&spread=700")
            stats("mithril")
            print(ev('()=>document.querySelector("#list").innerText.slice(0,125)'))
            tab.locator("#list .mini a").first.click()
            tab.wait_for_timeout(320)
            stats("metal 3d")
            print(
                ev(
                    '()=>[document.getElementById("info")?.innerText,document.getElementById("stats")?.innerText]'
                )
            )
            go("lobby.html")
            stats("lobby")
            for a in ["algorithm", "math", "attributes"]:
                go(a + ".html")
                stats(a)
            tab.set_viewport_size({"width": 1440, "height": 900})
            go("index.html?gem=Amber&zone=CH&ms=6500")
            stats("nonMF")
            tab.locator("#all").click()
            stats("bulk")
        finally:
            print("errors", err[:6], flush=True)
            b.close()
        assert not err


if __name__ == "__main__":
    test()
