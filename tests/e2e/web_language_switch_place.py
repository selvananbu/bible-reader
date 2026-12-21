"""Website: the language button keeps the reader's place and stays on the page.

1. On About, Privacy, Terms, Credits, Accessibility, 404, Home, My marks and Meditation the switch stays on the
   same page and the heading changes language.
2. On a reading page, switching to Tamil and back four times keeps the same verse at the top (no drift), and the
   first verse is not hidden under the header after switching at the top of a chapter. Phone and desktop.
"""
import re, sys
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8080/bible-reader'
TOP = """()=>{const below=document.querySelector('.head').getBoundingClientRect().bottom;
  const e=[...document.querySelectorAll('.v[id]')].find(el=>{const r=el.getBoundingClientRect();return r.bottom-below>r.height/2});return e&&e.id}"""
H1 = "()=>{const h=[...document.querySelectorAll('h1')].find(h=>h.offsetParent);return h?h.innerText:''}"


def main():
    fails = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w in (390, 1440):
            m = w < 1000
            tap = (lambda l: l.tap()) if m else (lambda l: l.click())

            def switch(pg):
                # Header language button where shown; on phone reading pages it lives in the Aa panel instead.
                chip = pg.locator('button.lang-chip')
                if chip.is_visible():
                    tap(chip)
                else:
                    tap(pg.locator('button.aa-chip')); pg.wait_for_timeout(500)
                    tap(pg.locator('.panel .opt[aria-pressed="false"]', has_text=re.compile('^(English|தமிழ்)$')).first)
                    pg.wait_for_timeout(600)
                    # Only the labels changed (already in a Bible of that language): the panel stays open; close it.
                    if pg.locator('.panel').count():
                        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            for path in ('/about/', '/privacy/', '/terms/', '/credits/', '/accessibility/', '/404.html', '/', '/marks/', '/meditation/'):
                ctx = b.new_context(viewport={'width': w, 'height': 844}, is_mobile=m, has_touch=m)
                pg = ctx.new_page(); pg.goto(BASE + path); pg.wait_for_timeout(1200)
                before = pg.evaluate(H1); switch(pg); pg.wait_for_timeout(800)
                if not pg.url.endswith(path): fails.append(f'{w}px {path}: switching language went to {pg.url}')
                if before and pg.evaluate(H1) == before: fails.append(f'{w}px {path}: heading did not change language')
                ctx.close()
            ctx = b.new_context(viewport={'width': w, 'height': 844}, is_mobile=m, has_touch=m)
            pg = ctx.new_page(); pg.goto(BASE + '/kjv/john/3/'); pg.wait_for_timeout(1200)
            switch(pg); pg.wait_for_timeout(1200)
            if pg.evaluate(TOP) != 'v1': fails.append(f'{w}px: after switching at the top of John 3, verse 1 is hidden (top is {pg.evaluate(TOP)})')
            pg.goto(BASE + '/kjv/john/3/#v16'); pg.wait_for_timeout(1200)
            for i in range(4):
                switch(pg); pg.wait_for_timeout(1200)
                if pg.evaluate(TOP) != 'v16':
                    fails.append(f'{w}px: after {i + 1} language switches the top verse is {pg.evaluate(TOP)}, not v16'); break
            ctx.close()
        b.close()
    print('\n'.join(fails) or 'language switch: all checks passed')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
