import re, sys
sys.argv=[sys.argv[0]]+sys.argv[1:]
from playwright.sync_api import sync_playwright
exec(open('raw.py').read().split('with sync_playwright')[0])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=ctx(b).new_page(); boot(pg, ta=True); shot(pg,'home-ta')
    go(pg,'சங்கீதம் 23:1', ta=True)
    pg.mouse.click(W//2,230); pg.wait_for_timeout(500)
    pg.get_by_role('button', name=re.compile('மஞ்சள்|yellow')).first.click(); pg.wait_for_timeout(700)
    shot(pg,'reader-ta'); pg.close()
    pg=ctx(b).new_page(); boot(pg, ta=True)
    pg.get_by_role('tab',name='தேடு').click(); pg.wait_for_timeout(800)
    pg.keyboard.type('மேய்ப்பன்'); pg.keyboard.press('Enter'); pg.wait_for_timeout(4000)
    shot(pg,'search-ta'); pg.close()
    pg=ctx(b).new_page(); pg.goto(BASE+'/app/'); pg.wait_for_timeout(4500)
    pg.get_by_role('radio', name=re.compile('தமிழ்')).click(); pg.wait_for_timeout(1500)
    for i in range(3): pg.get_by_role('button', name=re.compile('^அடுத்து')).click(); pg.wait_for_timeout(700)
    shot(pg,'tour-daily-ta'); pg.close()
    b.close()
