"""Reader landing regression (app web export, phone size).

Checks that jumping to a verse never fights the reader:
  1. Open the verse of the day (John 16:33, the end of a chapter), then scroll up within 0.4 s:
     the list must stay where the reader scrolled (no snapping back while the highlight plays).
  2. Psalm 119:50 from search lands with verse 50 at the top.
  3. Comparing with IRV (slow download) keeps verse 50 at the top.

Run: build the site and app export as ci.yml does, serve apps/web/out at http://localhost:8080/bible-reader/,
then `python3 tests/e2e/reader_landing.py`. Needs Playwright and Chrome.
"""
import re, sys
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8080/bible-reader'
PHONE = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)


def topverse(pg):
    return pg.evaluate("""()=>{const els=[...document.querySelectorAll('[role=button][aria-label]')].filter(e=>/^\\d+\\. /.test(e.getAttribute('aria-label')));
      return els.map(e=>[e.getAttribute('aria-label').split('.')[0], Math.round(e.getBoundingClientRect().top)]).filter(x=>x[1]>40&&x[1]<800).slice(0,2)}""")


def main():
    fails = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(**PHONE)
        ctx.route(re.compile(r'.*/data/tairv/all\.json'), lambda r: (__import__('time').sleep(3), r.continue_()))
        pg = ctx.new_page()
        pg.goto(BASE + '/app/'); pg.wait_for_timeout(5000)
        skip = pg.get_by_role('button', name='Skip')  # first-run welcome tour
        if skip.count(): skip.click(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name=re.compile('^Verse of the day')).click()
        pg.wait_for_timeout(350); pg.mouse.move(195, 500)
        for _ in range(5):
            pg.mouse.wheel(0, -150); pg.wait_for_timeout(40)
        pg.wait_for_timeout(150); a = topverse(pg); pg.wait_for_timeout(2500); z = topverse(pg)
        if a != z: fails.append(f'snapped back after the reader scrolled: {a} -> {z}')
        pg.get_by_role('tab', name='Home').click(); pg.wait_for_timeout(1000)
        pg.get_by_text('Search', exact=True).last.click(); pg.wait_for_timeout(700)  # the search opens from the Search tab
        inp = pg.get_by_placeholder('John 3:16 or search words'); inp.fill('Psalm 119:50'); inp.press('Enter'); pg.wait_for_timeout(2500)
        if topverse(pg)[0][0] != '50': fails.append(f'Psalm 119:50 landed on {topverse(pg)}')
        pg.get_by_role('button', name='Versions').click(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Compare IRV').click(); pg.wait_for_timeout(6000)
        if topverse(pg)[0][0] != '50': fails.append(f'compare moved the place to {topverse(pg)}')
        b.close()
    print('\n'.join(fails) or 'reader landing: all checks passed')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
