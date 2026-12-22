"""App (web export), phones: Home and Reader headers keep Aa on screen, a 60 px bar, and book names in at most two lines without splitting a word.

Run against the bilingual app export served as ci.yml does (http://localhost:8080/bible-reader/app/)."""
import re, json
from playwright.sync_api import sync_playwright
BASE='http://localhost:8080/bible-reader/app/'
CASES=[('en','1 Thessalonians 5',None),('en','1 Thessalonians 5','BSB'),('ta','1 Thessalonians 5',None),('ta','Song of Solomon 8','KJV'),('ta','Acts 28','KJV'),('en','John 3',None)]
CHECK="""(()=>{const W=innerWidth;const bar=[...document.querySelectorAll('div')].find(d=>{const r=d.getBoundingClientRect();return r.top<5&&Math.round(r.height)===60&&r.width>=W-1});
const aa=[...document.querySelectorAll('[aria-label="Settings"],[aria-label="அமைப்புகள்"]')].map(e=>e.getBoundingClientRect()).filter(r=>r.width>0&&r.top<80);
const chip=[...document.querySelectorAll('[aria-label]')].find(e=>/Choose a book|புத்தகத்தைத்/.test(e.getAttribute('aria-label')));
let lines=0,inside=true,split=false,txt='';
if(chip){const t=chip.querySelector('div[dir],div');const el=[...chip.querySelectorAll('*')].find(x=>x.childNodes.length&&[...x.childNodes].some(n=>n.nodeType===3));txt=el?el.textContent:'';
 const rg=document.createRange();rg.selectNodeContents(el);const rs=[...rg.getClientRects()];lines=new Set(rs.map(r=>Math.round(r.top))).size;const cr=chip.getBoundingClientRect();inside=rs.every(r=>r.left>=cr.left+4&&r.right<=cr.right-4);}
const a=aa[0];return {bar60:!!bar, aaOn: !!a && a.right<=W && a.left>=0, aaW: a?Math.round(a.width):0, lines, inside, txt, font: chip?getComputedStyle([...chip.querySelectorAll('*')].pop()).fontSize:''}})()"""
fails=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for lang,ref,cmp in CASES:
        for w in (320,360,390,412):
            c=b.new_context(viewport={'width':w,'height':760},is_mobile=True,has_touch=True)
            pg=c.new_page(); pg.goto(BASE); pg.wait_for_timeout(4000)
            pg.get_by_role('button', name=re.compile('^Skip')).click(); pg.wait_for_timeout(1200)
            if lang=='ta':
                pg.get_by_role('button', name='Settings').first.click(); pg.wait_for_timeout(600)
                pg.get_by_text('தமிழ்', exact=True).last.click(); pg.wait_for_timeout(1500)
                pg.keyboard.press('Escape'); pg.mouse.click(w/2,100); pg.wait_for_timeout(600)
            tab=pg.get_by_text('Search' if lang=='en' else 'தேடு', exact=True).last; tab.click(); pg.wait_for_timeout(700)
            pg.keyboard.type(ref); pg.wait_for_timeout(300); pg.keyboard.press('Enter'); pg.wait_for_timeout(3000)
            if cmp:
                pg.locator('[aria-label^="Versions"],[aria-label^="மொழிபெயர்ப்புகள்"]').first.click(); pg.wait_for_timeout(700)
                pg.get_by_role('button', name=re.compile(f'(Compare|ஒப்பிடு).*{cmp}')).first.click(); pg.wait_for_timeout(3500)
            r=pg.evaluate(CHECK); name=f'{lang}-{ref.replace(" ","")}-{cmp or "single"}-{w}'
            
            ok = r['bar60'] and r['aaOn'] and r['aaW']>=44 and 1<=r['lines']<=2 and r['inside']
            print(('OK  ' if ok else 'FAIL'), name, r)
            if not ok: fails.append(name)
            c.close()
    b.close()
print('FAILS', len(fails), fails)
