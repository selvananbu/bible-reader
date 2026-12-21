"""Website, compare view: when the second Bible arrives late, the page must not snap back after the reader scrolled.

Guideline 2 (the reader always wins). Opens John 3:16 and 3:36 with KJV + IRV compare on, with the IRV chapter
delayed 2.5 s, scrolls up at once, and checks the place is kept after the IRV text lands. Phone and desktop.
Run against the site served as ci.yml builds it (http://localhost:8080/bible-reader/).
"""
import sys
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8080/bible-reader'
DELAY = """(()=>{const f=window.fetch;window.fetch=(u,...a)=>String(u).includes('/data/tairv/john/3.json')
  ? new Promise(r=>setTimeout(()=>r(f(u,...a)),2500)) : f(u,...a)})();"""
# The verse at the top of the screen (first one below the header). Compared rather than scrollY, which rightly
# grows when the second Bible's text is added above the reader's place.
TOP = """(()=>{const hb=document.querySelector('.head').getBoundingClientRect().bottom;const e=[...document.querySelectorAll('.v[id]')].find(x=>x.getBoundingClientRect().bottom>hb+1);return e?[e.id,Math.round(e.getBoundingClientRect().top)]:null})()"""
PREFS = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('bible.prefs.v1',JSON.stringify({compareWith:'tairv'}))}"


def main():
    fails = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w in (390, 1440):
            for v in ('v16', 'v36'):
                m = w < 1000
                ctx = b.new_context(viewport={'width': w, 'height': 844}, is_mobile=m, has_touch=m)
                ctx.add_init_script(PREFS); ctx.add_init_script(DELAY)
                pg = ctx.new_page(); pg.goto(f'{BASE}/kjv/john/3/#{v}'); pg.wait_for_timeout(400)
                pg.mouse.move(w / 2, 500)
                for _ in range(4):
                    pg.mouse.wheel(0, -200); pg.wait_for_timeout(30)
                pg.wait_for_timeout(100)
                a = pg.evaluate(TOP); pg.wait_for_timeout(3500)
                # The verse the reader was at must still be where it was on screen.
                z = pg.evaluate(f"Math.round(document.getElementById('{a[0]}').getBoundingClientRect().top)")
                if pg.locator('.alt').count() and abs(z - a[1]) > 40:
                    fails.append(f'{w}px {v}: {a[0]} was at {a[1]}px; after the second Bible loaded it is at {z}px')
                ctx.close()
        b.close()
    print('\n'.join(fails) or 'compare snap-back: all checks passed')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
