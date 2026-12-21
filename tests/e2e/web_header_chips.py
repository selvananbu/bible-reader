"""Website, phones: the header stays on one line and the book chip shows the whole name and chapter.

Checks 320 and 390 px, English and Tamil, on long book names (Song of Solomon 8, 1 Thessalonians 5) and on
compare view; also that the 404 page's buttons aren't cut off (guideline 5: Tamil words never split).
"""
import sys
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8080/bible-reader'


def main():
    fails = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w in (320, 390):
            for lang, paths in (('en', ['/kjv/song/8/', '/kjv/john/3/?c']), ('ta', ['/tairv/1thess/5/', '/tairv/john/3/', '/404.html'])):
                for path in paths:
                    ctx = b.new_context(viewport={'width': w, 'height': 844}, is_mobile=True, has_touch=True)
                    cmp = ",compareWith:'tairv'" if path.endswith('?c') else ''
                    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('bible.prefs.v1',JSON.stringify({uiLang:'%s'%s}))}" % (lang, cmp))
                    pg = ctx.new_page(); pg.goto(BASE + path.replace('?c', '')); pg.wait_for_timeout(1200)
                    h = pg.evaluate("document.querySelector('nav.bar').getBoundingClientRect().height")
                    if h > 70: fails.append(f'{w}px {lang} {path}: header wraps to two lines ({h:.0f}px)')
                    cut = pg.evaluate("()=>[...document.querySelectorAll('nav.bar .chip, main .chip')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.innerText.trim())")
                    if cut: fails.append(f'{w}px {lang} {path}: cut off: {cut}')
                    ctx.close()
        b.close()
    print('\n'.join(fails) or 'header chips: all checks passed')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
