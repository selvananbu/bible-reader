import re, sys, datetime
from playwright.sync_api import sync_playwright
BASE='http://localhost:8080/bible-reader'
APP='/app/'
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw-ta') + '/'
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
def boot(pg, ta=True):
    pg.goto(BASE+APP); pg.wait_for_timeout(4500)
    pg.get_by_role('button', name=re.compile('^(Skip|தவிர்)')).click(); pg.wait_for_timeout(1500)
def go(pg, ref, ta=True):
    pg.get_by_text('தேடு' if ta else 'Search', exact=True).last.click(); pg.wait_for_timeout(700)
    pg.keyboard.type(ref); pg.keyboard.press('Enter'); pg.wait_for_timeout(3500)
def shot(pg,name): pg.screenshot(path=f'{OUT}{DEV}-{name}.png')
W=VP['viewport']['width']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=ctx(b).new_page(); boot(pg); shot(pg,'home-ta')
    go(pg,'சங்கீதம் 23:1')
    pg.get_by_text(re.compile('புல்லுள்ள இடங்களில்')).first.click(); pg.wait_for_timeout(500)
    pg.get_by_role('button', name=re.compile('மஞ்சள்|yellow')).first.click(); pg.wait_for_timeout(700)
    shot(pg,'reader-ta'); pg.close()
    pg=ctx(b).new_page(); boot(pg); go(pg,'யோவான் 3:16')
    pg.get_by_role('button',name=re.compile('^(பதிப்புகள்|Versions)')).click(); pg.wait_for_timeout(700)
    pg.get_by_role('button',name=re.compile('KJV')).filter(has_text=re.compile('ஒப்பி|Compare')).first.click(); pg.wait_for_timeout(5000)
    shot(pg,'compare-ta'); pg.close()
    pg=ctx(b).new_page(); boot(pg); go(pg,'"நல்ல மேய்ப்பன்"'); pg.wait_for_timeout(500)
    shot(pg,'search-ta'); pg.close()
    pg=ctx(b).new_page(); pg.goto(BASE+APP); pg.wait_for_timeout(4500)
    for i in range(3): pg.get_by_role('button', name=re.compile('^(அடுத்து|Next)')).click(); pg.wait_for_timeout(700)
    shot(pg,'tour-daily-ta'); pg.close()
    pg=ctx(b).new_page(); boot(pg); go(pg,'ஆதியாகமம் 12:1')
    pg.locator('text=/ஆபிராமை நோக்கி|ஆபிராமிடம்/').first.click(); pg.wait_for_timeout(500)
    pg.get_by_role('button', name=re.compile('^(விளக்கங்கள்|Insights|நுண்ணறிவு)')).first.click(); pg.wait_for_timeout(2500)
    shot(pg,'insights-ta'); pg.close()
    b.close()
