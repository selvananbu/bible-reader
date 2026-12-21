"""Overlay taps (app web export, phone size): the tap that closes a sheet must not select a verse.

Opens the Versions sheet in the reader, closes it by tapping the dimmed area over the verses, and checks that
no verse got selected; then checks the next tap does select. Run like reader_landing.py.
"""
import re, sys
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8080/bible-reader'
PHONE = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)


def main():
    fails = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_context(**PHONE).new_page()
        pg.goto(BASE + '/app/'); pg.wait_for_timeout(5000)
        skip = pg.get_by_role('button', name='Skip')  # first-run welcome tour
        if skip.count(): skip.click(); pg.wait_for_timeout(800)
        pg.get_by_text('Search', exact=True).last.click(); pg.wait_for_timeout(700)  # the search opens from the Search tab
        inp = pg.get_by_placeholder('John 3:16 or search words'); inp.fill('John 3:16'); inp.press('Enter'); pg.wait_for_timeout(2500)
        selected = lambda: pg.get_by_text(re.compile(r'^\d+ selected$')).count()
        pg.get_by_role('button', name='Versions').click(); pg.wait_for_timeout(700)
        pg.mouse.click(195, 95)  # the dimmed area above the sheet, over verse 16
        pg.wait_for_timeout(700)
        if selected(): fails.append('closing the sheet also selected a verse')
        pg.mouse.click(195, 95); pg.wait_for_timeout(500)
        if not selected(): fails.append('the next tap did not select the verse')
        b.close()
    print('\n'.join(fails) or 'overlay taps: all checks passed')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
