"""Website, phones: the header stays on one line and the book chip shows the whole name and chapter.

Checks 320 and 390 px, English and Tamil, on long book names (Song of Solomon 8, 1 Thessalonians 5) and on
compare view; also that the 404 page's buttons aren't cut off (guideline 5: Tamil words never split).
"""
import sys
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8080/bible-reader'
LINES = """()=>{const out=[];for(const chip of document.querySelectorAll('nav.bar .chip')){if(!chip.offsetParent)continue;
const cs=getComputedStyle(chip),box=chip.getBoundingClientRect(),pl=parseFloat(cs.paddingLeft),pr=parseFloat(cs.paddingRight);
const rg=document.createRange();rg.selectNodeContents(chip);const rs=[...rg.getClientRects()].filter(r=>r.width>0);
const name=chip.innerText.replace(/\\s+/g,' ').trim();
if(rs.some(r=>r.left<box.left+pl-1||r.right>box.right-pr+1))out.push(name+': text runs into the edge');
const fl=chip.querySelector('.fit-label');if(fl&&fl.firstChild){const r3=document.createRange();r3.selectNodeContents(fl.firstChild);const tops=[...r3.getClientRects()].map(r=>r.top).sort((x,y)=>x-y);let n=0,last=-99;for(const tp of tops){if(tp-last>4){n++;last=tp;}}if(n>2)out.push(name+': more than two lines');}
const t=chip.querySelector('.fit-label');if(t){const r2=document.createRange();const tn=t.firstChild;let prevTop=null;
 for(let i=0;i<tn.length;i++){r2.setStart(tn,i);r2.setEnd(tn,i+1);const rr=r2.getClientRects()[0];if(!rr)continue;const top=Math.round(rr.top);
  if(prevTop!==null&&top!==prevTop&&!/\\s/.test(tn.data[i-1]||'')&&!/\\s/.test(tn.data[i]))out.push(name+': word split across lines');prevTop=top;}}}
return [...new Set(out)];}"""


def main():
    fails = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w in (320, 390):
            for lang, paths in (('en', ['/kjv/song/8/', '/kjv/john/3/?c', '/kjv/1thess/5/?c']), ('ta', ['/tairv/1thess/5/', '/tairv/1thess/5/?c', '/tairv/rev/22/?c', '/tairv/acts/28/?c', '/tairv/john/3/', '/404.html'])):
                for path in paths:
                    ctx = b.new_context(viewport={'width': w, 'height': 844}, is_mobile=True, has_touch=True)
                    cmp = (",compareWith:'kjv'" if lang == 'ta' else ",compareWith:'bsb'") if path.endswith('?c') else ''
                    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('bible.prefs.v1',JSON.stringify({uiLang:'%s'%s}))}" % (lang, cmp))
                    pg = ctx.new_page(); pg.goto(BASE + path.replace('?c', '')); pg.wait_for_timeout(1200)
                    h = pg.evaluate("document.querySelector('nav.bar').getBoundingClientRect().height")
                    if h > 70: fails.append(f'{w}px {lang} {path}: header wraps to two lines ({h:.0f}px)')
                    cut = pg.evaluate("()=>[...document.querySelectorAll('nav.bar .chip, main .chip')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.innerText.trim())")
                    if cut: fails.append(f'{w}px {lang} {path}: cut off: {cut}')
                    # Line boxes, not scrollWidth: text running into a chip's padding, more than two lines, or a
                    # line ending inside a word all count (scrollWidth misses text that only reaches the padding).
                    bad = pg.evaluate(LINES)
                    if bad: fails.append(f'{w}px {lang} {path}: {bad}')
                    ctx.close()
        b.close()
    print('\n'.join(fails) or 'header chips: all checks passed')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
