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
            go("index.html?mode=team&ms=8715&strict37=1")
            code = ev("()=>myTeamCode")
            assert code.startswith("P2-")
            old = ev(
                "()=>{const p=decodeTeam(myTeamCode);p.skill.originalBits=3;return encodeTeam(p)}"
            )
            assert old != code
            assert ev(
                """old=>{const allowed=p=>optionsFor(p,p.avoid).filter(a=>a.ok).map(a=>a.r.id).join(',');const p=decodeTeam(old);return encodeTeam(p)===old && allowed(p)===allowed(decodeTeam(myTeamCode))}""",
                old,
            )
            print(
                "strict solo vs peer eligible",
                ev(
                    """()=>[mineProfile(npc),decodeTeam(myTeamCode)].map(p=>optionsFor(p,[]).filter(a=>a.ok).length)"""
                ),
            )
            go("index.html?mode=team&ms=8715&strict37=1" + ("&peer=" + code) * 3)
            stats("team4")
            print(
                ev(
                    "()=>[document.getElementById('teamResult').innerText.slice(0,195),document.querySelectorAll('[data-player]').length]"
                )
            )
            assert ev("()=>document.querySelectorAll('[data-player]').length>=4")
            go("index.html?mode=best&ms=8715&strict37=1&travel=0")
            print(
                "count",
                ev(
                    "()=>[planRows.size,[...planRows.values()].filter(x=>x.proof>=1.5).length]"
                ),
            )
            assert ev(
                "()=>planRows.size>0&&planRows.size===routes.filter(r=>r.proof?.high>=1.5).length"
            )
            baseline = ev("()=>[...planRows.keys()]")
            go("index.html?mode=best&ms=8715&strict37=1&travel=0&library=lower")
            assert (
                tab.locator("#library").count() == 0
                and ev("()=>[...planRows.keys()]") == baseline
            )
            assert ev(
                """()=>{const q=new URLSearchParams(location.search);savePlan(q);return !q.has('library') && !('library' in skillInput())}"""
            )
            assert ev(
                "()=>Math.max(...[...planRows.values()].map(x=>x.r.padBounds[1][1]+1))===64"
            )
            print("Y=64 included, old URL and P2 compatible", len(baseline))
            tab.locator("#cards .mini").first.scroll_into_view_if_needed()
            tab.wait_for_timeout(350)
            stats("thumbnails")
            assert ev(
                '()=>document.querySelectorAll("canvas.mini37[data-rendered]").length>0'
            )
            tab.locator("#cards [data-open]").first.click()
            assert tab.locator("#download").is_visible()
            print(
                "LMT",
                ev(
                    "()=>document.querySelector('#details [data-keycopy*=\"loranamt\"]').dataset.keycopy"
                ),
            )
            tab.locator("#details [data-format=Waypointer]").click()
            tab.wait_for_timeout(150)
            print(
                ev(
                    '()=>document.querySelector("dialog[open]:last-of-type")?.innerText.slice(0,85)'
                )
            )
            go("mithril.html")
            tab.locator("#list .mini").first.scroll_into_view_if_needed()
            tab.wait_for_timeout(310)
            stats("M thumb")
            assert ev(
                '()=>document.querySelectorAll("canvas.mini37[data-rendered]").length>0'
            )
            go("index.html?ms=8715&gem=mix&preset=all")
            code = ev(
                '()=>Duo.ids.get(document.querySelector("#cards .mini").dataset.id).key'
            )
            go("index.html?ms=8715&gem=mix&preset=all&avoid=" + code)
            print(
                "avoid",
                ev(
                    '()=>[Duo.active.ids.length,document.querySelectorAll("#cards article").length,[...document.querySelectorAll("#cards .mini")].every(el=>Duo.allows(el.dataset.id))]'
                ),
            )
            assert ev(
                '()=>Duo.active.ids.length===1&&[...document.querySelectorAll("#cards .mini")].every(el=>Duo.allows(el.dataset.id))'
            )
            go("index.html?ms=8715&gem=mix")
            print(
                "all-groups",
                ev(
                    """()=>[...new Set(mixed.map(r=>r.family))].map(k=>[k,mixed.filter(r=>r.family===k&&r.proof.high>=1.5).length]).filter(([k,n])=>!n)"""
                ),
            )
        finally:
            print(err[:4])
            b.close()
        assert not err


if __name__ == "__main__":
    test()
