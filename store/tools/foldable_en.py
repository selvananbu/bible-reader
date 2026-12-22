import re
from playwright.sync_api import sync_playwright
BASE='http://localhost:8080/bible-reader/app/'
OUT='/home/claude/work/fold/'
SIZES={'1x1':(702,702),'4x3':(896,672),'10x16':(420,672)}
def page(b,k):
    w,h=SIZES[k]
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=3,is_mobile=True,has_touch=True,timezone_id='Asia/Kolkata')
    pg=c.new_page(); pg.goto(BASE); pg.wait_for_timeout(4500)
    pg.get_by_role('button', name=re.compile('^Skip')).click(); pg.wait_for_timeout(1800)
    return pg
def go(pg, q):
    pg.get_by_text('Search', exact=True).last.click(); pg.wait_for_timeout(700)
    pg.keyboard.type(q); pg.keyboard.press('Enter'); pg.wait_for_timeout(3500)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    # outer screen: home
    pg=page(b,'10x16'); pg.screenshot(path=OUT+'foldable-3-outer-10x16-home.png'); pg.context.close()
    # 1:1 reader with highlight
    pg=page(b,'1x1'); go(pg,'Psalm 23:1')
    pg.get_by_text('He maketh me to lie down').first.click(); pg.wait_for_timeout(600)
    pg.get_by_role('button', name=re.compile('yellow')).first.click(); pg.wait_for_timeout(900)
    pg.screenshot(path=OUT+'foldable-1-unfolded-1x1-reader.png'); pg.context.close()
    # 4:3 compare
    pg=page(b,'4x3'); go(pg,'John 3:16')
    pg.get_by_role('button',name='Versions').click(); pg.wait_for_timeout(700)
    pg.get_by_role('button',name='Compare BSB').click(); pg.wait_for_timeout(5000)
    pg.screenshot(path=OUT+'foldable-2-unfolded-4x3-compare.png'); pg.context.close()
    # 4:3 insights
    pg=page(b,'4x3'); go(pg,'Genesis 12:1')
    pg.get_by_text('Now the Lord had said unto Abram').first.click(); pg.wait_for_timeout(600)
    pg.get_by_role('button', name=re.compile('^Insights')).first.click(); pg.wait_for_timeout(3000)
    pg.screenshot(path=OUT+'foldable-4-unfolded-4x3-insights.png'); pg.context.close()
    # 1:1 search results
    pg=page(b,'1x1'); go(pg,'shepherd'); pg.wait_for_timeout(1000)
    pg.screenshot(path=OUT+'foldable-5-unfolded-1x1-search.png'); pg.context.close()
    b.close()
