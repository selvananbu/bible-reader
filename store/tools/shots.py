"""Store screenshots and feature graphic for one language app, driven by <storeDir>/shots.json.

  1. Serve that app's web build:   (apps/mobile) EXPO_OFFLINE=1 EXPO_PUBLIC_APP_VARIANT=<variant> \
        EXPO_BASE_URL=/bible-reader/app npx expo export --platform web --output-dir <site>/bible-reader/app
     then  cd <site> && python3 -m http.server 8081
  2. python3 store/tools/shots.py store/tamil [capture] [compose] [feature]   (default: all three)

Output: <storeDir>/play/<locale>/phone-1..8.png and feature-graphic.png, one folder per store-listing language.
Captions follow the listing language; the app screens and scripture are the same in every locale.
"""
import json, os, re, sys
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
store_dir = os.path.join(ROOT, sys.argv[1]) if not os.path.isabs(sys.argv[1]) else sys.argv[1]
steps = sys.argv[2:] or ['capture', 'compose', 'feature']
CFG = json.load(open(os.path.join(store_dir, 'shots.json')))
RAW = os.path.join(store_dir, 'raw') + '/'
BASE = os.environ.get('SHOTS_URL', 'http://localhost:8081/bible-reader/app/')
CLOCK = '2027-03-30T07:00:00-04:00'  # Tue 30 March 2027, 7 a.m.: verse of the day Lamentations 3:23, "Good morning"
VP = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=3)


def capture():
    os.makedirs(RAW, exist_ok=True)
    cap = CFG['capture']

    def page(b):
        c = b.new_context(**VP, is_mobile=True, has_touch=True, timezone_id='America/New_York')
        pg = c.new_page(); pg.clock.install(time=CLOCK); pg.clock.resume(); return pg

    def boot(pg):
        pg.goto(BASE); pg.wait_for_timeout(4500)
        pg.get_by_role('button', name=re.compile('^Skip')).click(); pg.wait_for_timeout(1500)

    def go(pg, q):
        pg.get_by_text('Search', exact=True).last.click(); pg.wait_for_timeout(700)
        pg.keyboard.type(q); pg.keyboard.press('Enter'); pg.wait_for_timeout(3500)

    def shot(pg, name): pg.screenshot(path=f'{RAW}phone-{name}.png')

    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = page(b); boot(pg); shot(pg, 'home'); pg.close()
        pg = page(b); boot(pg); go(pg, cap['reader']['ref'])
        pg.get_by_text(re.compile(cap['reader']['tap'])).first.click(); pg.wait_for_timeout(500)
        pg.get_by_role('button', name=re.compile('yellow')).first.click(); pg.wait_for_timeout(700)
        shot(pg, 'reader'); pg.close()
        pg = page(b); boot(pg); go(pg, cap['compare']['ref'])
        pg.get_by_role('button', name=re.compile('^Versions')).click(); pg.wait_for_timeout(700)
        pg.get_by_role('button', name=f"Compare {cap['compare']['with']}").click(); pg.wait_for_timeout(5000)
        shot(pg, 'compare'); pg.close()
        pg = page(b); boot(pg); go(pg, cap['search']['query']); pg.wait_for_timeout(500); shot(pg, 'search'); pg.close()
        pg = page(b); pg.goto(BASE); pg.wait_for_timeout(4500)
        for _ in range(3):
            pg.get_by_role('button', name=re.compile('^Next')).click(); pg.wait_for_timeout(700)
        shot(pg, 'tour-daily'); pg.close()
        pg = page(b); boot(pg); go(pg, cap['insights']['ref'])
        pg.get_by_text(re.compile(cap['insights']['tap'])).first.click(); pg.wait_for_timeout(500)
        pg.get_by_role('button', name=re.compile('^Insights')).first.click(); pg.wait_for_timeout(2500)
        shot(pg, 'insights'); pg.close()
        b.close()


ORDER = [('HERO', None), ('SCRIPTURE', None), ('home', 'stone'), ('reader', 'olive'), ('compare', 'dusk'),
         ('insights', 'clay'), ('tour-daily', 'night'), ('search', 'stone')]


def font_lang(locale):
    return locale.split('-')[0] if not locale.startswith('en') else 'en'


def compose():
    sys.argv = sys.argv[:1]
    import compose2 as c
    c.R = RAW
    sc = CFG['scripture']
    content_lang = 'ta' if CFG['variant'] == 'ta' else 'en'
    c.SCRIPTURE[content_lang] = (sc['title'], '23', c.verses(sc['version'], 'ps', 23, 4))
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        pg = b.new_page(); W, H, dev = c.TARGETS['play-phone']; pg.set_viewport_size({'width': W, 'height': H})
        for locale, loc in CFG['locales'].items():
            fl = font_lang(locale)
            c.LOCK[fl] = tuple(loc['lockup'])
            out = os.path.join(store_dir, 'play', locale); os.makedirs(out, exist_ok=True)
            for i, (key, bg) in enumerate(ORDER, 1):
                if key == 'HERO':
                    html = c.hero(W, H, fl, loc['captions']['HERO'], dev)
                elif key == 'SCRIPTURE':
                    html = c.scripture(W, H, content_lang, dev)
                else:
                    html = c.screen(W, H, fl, key, loc['captions'][key], bg, dev)
                pg.set_content(f'<html><head><style>{c.CSS}</style></head><body>{html}</body></html>'); pg.wait_for_timeout(400)
                pg.screenshot(path=f'{out}/phone-{i}.png', clip={'x': 0, 'y': 0, 'width': W, 'height': H})
        b.close()


def feature():
    sys.argv = sys.argv[:1]
    import compose2 as c
    W, H = 1024, 500
    sx, sy = W * 0.70, H * 0.56
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        pg = b.new_page(viewport={'width': W, 'height': H})
        for locale, loc in CFG['locales'].items():
            name, tag = loc['lockup'][0], loc.get('feature', loc['lockup'][1])
            html = f"""<div class="c" style="width:{W}px;height:{H}px">
<svg class="abs" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>
 <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16213E"/><stop offset="0.25" stop-color="#3B4469"/>
  <stop offset="0.45" stop-color="#8E7790"/><stop offset="0.53" stop-color="#E7A57E"/><stop offset="0.58" stop-color="#F6CF9C"/></linearGradient>
 <radialGradient id="sun" cx="{sx}" cy="{sy}" r="{W * 0.5}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFF4DA"/>
  <stop offset="0.06" stop-color="#FFE2A8" stop-opacity=".95"/><stop offset="0.2" stop-color="#F7B77E" stop-opacity=".45"/><stop offset="1" stop-color="#F7B77E" stop-opacity="0"/></radialGradient>
 <linearGradient id="side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#10142A" stop-opacity=".75"/><stop offset="0.55" stop-color="#10142A" stop-opacity="0"/></linearGradient>
</defs><rect width="{W}" height="{H}" fill="url(#sky)"/><rect width="{W}" height="{H}" fill="url(#sun)"/>
<circle cx="{sx}" cy="{sy}" r="{W * 0.03}" fill="#FFF6E2"/>{c.hills_svg(W, H, seed=4)}<rect width="{W}" height="{H}" fill="url(#side)"/></svg>
{c.grain(0.25, '0.85', 5)}
<div class="abs" style="display:flex;align-items:center;gap:30px;padding-left:70px">
 <img src="{c.b64(c.ICON)}" style="width:150px;height:150px;border-radius:22%;box-shadow:0 12px 34px rgba(0,0,0,.45)">
 <div><div class="serif" style="font-size:76px;line-height:1.1;font-weight:500">{name}</div>
 <div class="sans" style="font-size:25px;font-weight:500;color:rgba(255,255,255,.85);margin-top:12px;max-width:430px;line-height:1.45">{tag}</div></div></div></div>"""
            pg.set_content(f'<html><head><style>{c.CSS}</style></head><body>{html}</body></html>'); pg.wait_for_timeout(400)
            out = os.path.join(store_dir, 'play', locale); os.makedirs(out, exist_ok=True)
            pg.screenshot(path=f'{out}/feature-graphic.png')
        b.close()


if __name__ == '__main__':
    os.chdir(HERE); sys.path.insert(0, HERE)
    for s in steps:
        {'capture': capture, 'compose': compose, 'feature': feature}[s]()
        print('done:', s)
