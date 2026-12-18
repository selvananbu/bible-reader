import re, sys
from playwright.sync_api import sync_playwright
exec(open('raw.py').read().split('with sync_playwright')[0])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=ctx(b).new_page(); boot(pg); go(pg,'Genesis 12:1')
    pg.mouse.click(W//2,230); pg.wait_for_timeout(500)
    pg.get_by_role('button', name=re.compile('^Insights')).first.click(); pg.wait_for_timeout(2500)
    shot(pg,'insights-en'); pg.close(); b.close()
