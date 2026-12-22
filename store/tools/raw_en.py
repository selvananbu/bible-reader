import re, sys, datetime
from playwright.sync_api import sync_playwright
BASE='http://localhost:8080/bible-reader'
APP='/app/'
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw-en') + '/'
DEV = sys.argv[1] if len(sys.argv)>1 else 'phone'
VP = {'phone':dict(viewport={'width':390,'height':844},device_scale_factor=3),
      'ipad':dict(viewport={'width':1032,'height':1376},device_scale_factor=2)}[DEV]
# Tuesday 30 March 2027, 7 a.m. (New York): the verse of the day is Lamentations 3:23 ("new every morning") and the greeting is "Good morning".
CLOCK = '2027-03-30T07:00:00-04:00'
class _Ctx:
    def __init__(self, c): self.c = c
    def new_page(self):
        pg = self.c.new_page(); pg.clock.install(time=CLOCK); pg.clock.resume(); return pg
def ctx(b, scheme='light'):
    c=b.new_context(**VP,is_mobile=True,has_touch=True,color_scheme=scheme,timezone_id='America/New_York')
    return _Ctx(c)
def boot(pg, ta=False):
    pg.goto(BASE+APP); pg.wait_for_timeout(4500)
    if ta: pg.get_by_role('radio', name=re.compile('தமிழ்')).click(); pg.wait_for_timeout(1500)
    pg.get_by_role('button', name=re.compile('^(Skip|தவிர்)')).click(); pg.wait_for_timeout(1500)
def go(pg, ref, ta=False):
    pg.get_by_text('தேடு' if ta else 'Search', exact=True).last.click(); pg.wait_for_timeout(700)
    pg.keyboard.type(ref); pg.keyboard.press('Enter'); pg.wait_for_timeout(3500)
def shot(pg,name): pg.screenshot(path=f'{OUT}{DEV}-{name}.png')
W=VP['viewport']['width']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=ctx(b).new_page(); boot(pg); shot(pg,'home-en')
    go(pg,'Psalm 23:1')
    pg.get_by_text('He maketh me to lie down').first.click(); pg.wait_for_timeout(500)
    pg.get_by_role('button', name=re.compile('yellow')).first.click(); pg.wait_for_timeout(700)
    shot(pg,'reader-en')
    pg.close()
    pg=ctx(b).new_page(); boot(pg); go(pg,'John 3:16')
    pg.get_by_role('button',name='Versions').click(); pg.wait_for_timeout(700)
    pg.get_by_role('button',name='Compare BSB').click(); pg.wait_for_timeout(5000)
    shot(pg,'compare')
    pg.close()
    pg=ctx(b).new_page(); boot(pg)
    go(pg,'"good shepherd"'); pg.wait_for_timeout(500)
    shot(pg,'search-en')
    pg.close()
    pg.close()
    pg=ctx(b).new_page(); pg.goto(BASE+APP); pg.wait_for_timeout(4500)
    for i in range(3): pg.get_by_role('button', name=re.compile('^Next')).click(); pg.wait_for_timeout(700)
    shot(pg,'tour-daily-en')
    pg.close()
    pg=ctx(b).new_page(); boot(pg); go(pg,'Genesis 12:1')
    pg.get_by_text('Now the Lord had said unto Abram').first.click(); pg.wait_for_timeout(500)
    pg.get_by_role('button', name=re.compile('^Insights')).first.click(); pg.wait_for_timeout(2500)
    shot(pg,'insights-en'); pg.close()
    b.close()
