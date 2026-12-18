import re, sys, datetime
from playwright.sync_api import sync_playwright
BASE='http://localhost:8080/bible-reader'
OUT='/home/claude/work/store2/raw/'
DEV = sys.argv[1] if len(sys.argv)>1 else 'phone'
VP = {'phone':dict(viewport={'width':390,'height':844},device_scale_factor=3),
      'ipad':dict(viewport={'width':1032,'height':1376},device_scale_factor=2)}[DEV]
def ctx(b, scheme='light'):
    c=b.new_context(**VP,is_mobile=True,has_touch=True,color_scheme=scheme,timezone_id='America/Santo_Domingo')
    return c
def boot(pg, ta=False):
    pg.goto(BASE+'/app/'); pg.wait_for_timeout(4500)
    if ta: pg.get_by_role('radio', name=re.compile('தமிழ்')).click(); pg.wait_for_timeout(1500)
    pg.get_by_role('button', name=re.compile('^(Skip|தவிர்)')).click(); pg.wait_for_timeout(1500)
def go(pg, ref, ta=False):
    ph = 'யோவான் 3:16 அல்லது சொல்' if ta else 'John 3:16 or search words'
    inp=pg.get_by_placeholder(ph); inp.fill(ref); inp.press('Enter'); pg.wait_for_timeout(3500)
def shot(pg,name): pg.screenshot(path=f'{OUT}{DEV}-{name}.png')
W=VP['viewport']['width']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=ctx(b).new_page(); boot(pg); shot(pg,'home-en')
    go(pg,'Psalm 23:1')
    pg.mouse.click(W//2,230); pg.wait_for_timeout(500)
    pg.get_by_role('button', name=re.compile('yellow')).first.click(); pg.wait_for_timeout(700)
    shot(pg,'reader-en')
    pg.close()
    pg=ctx(b).new_page(); boot(pg); go(pg,'John 3:16')
    pg.get_by_role('button',name='Versions').click(); pg.wait_for_timeout(700)
    pg.get_by_role('button',name='Compare IRV').click(); pg.wait_for_timeout(5000)
    shot(pg,'compare')
    pg.close()
    pg=ctx(b).new_page(); boot(pg)
    pg.get_by_role('tab',name='Search').click(); pg.wait_for_timeout(800)
    pg.keyboard.type('shepherd'); pg.keyboard.press('Enter'); pg.wait_for_timeout(2500)
    shot(pg,'search-en')
    pg.close()
    pg=ctx(b,'dark').new_page(); boot(pg, ta=True); shot(pg,'home-ta-dark')
    go(pg,'ஆதியாகமம் 12:1', ta=True)
    pg.mouse.click(W//2,230); pg.wait_for_timeout(500)
    pg.get_by_role('button', name=re.compile('^விவரம்')).first.click(); pg.wait_for_timeout(2500)
    shot(pg,'insights-ta-dark')
    pg.close()
    pg=ctx(b).new_page(); pg.goto(BASE+'/app/'); pg.wait_for_timeout(4500)
    for i in range(3): pg.get_by_role('button', name=re.compile('^Next')).click(); pg.wait_for_timeout(700)
    shot(pg,'tour-daily-en')
    pg.close()
    b.close()
