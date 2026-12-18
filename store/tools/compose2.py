"""Editorial store screenshots: a painted dawn landscape, a scripture page, and app screens
on muted textured backgrounds. Usage: python3 compose2.py [play-phone|iphone-69|ipad-13]"""
import base64, json, math, os, random, sys
from PIL import Image
from playwright.sync_api import sync_playwright

R = '/home/claude/work/store2/raw/'
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')+'/'
DATA = '/home/claude/bible-reader/apps/web/public/data/'
NT = 'file:///home/claude/bible-reader/node_modules/@expo-google-fonts/noto-sans-tamil/'
NST = 'file:///home/claude/work/fonts/package/files/'
ICON = '/home/claude/bible-reader/design/icon-concepts/dawn-bible/icon.png'


def b64(p):
    return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()


def verses(ver, book, ch, n):
    return json.load(open(f'{DATA}{ver}/{book}/{ch}.json'))[:n]


# ---------------------------------------------------------------- content
EN = [
    ('HERO', 'Begin each day<br>with His Word.', None),
    ('SCRIPTURE', None, None),
    ('home-en', "God's Word.<br>Free, with no ads.", 'stone'),
    ('compare', 'English and Tamil,<br>side by side.', 'dusk'),
    ('reader-en', 'Keep the verses<br>that speak to you.', 'olive'),
    ('insights-en', 'Meet the people<br>and places.', 'clay'),
    ('tour-daily-en', 'A verse every morning,<br>at your time.', 'night'),
    ('search-en', 'Find any verse<br>in a moment.', 'stone'),
]
TA = [
    ('HERO', 'ஒவ்வொரு நாளையும்<br>தேவ வார்த்தையோடு<br>தொடங்குங்கள்.', None),
    ('SCRIPTURE', None, None),
    ('home-ta', 'தேவனுடைய வார்த்தை.<br>இலவசம், விளம்பரம் இல்லை.', 'stone'),
    ('compare', 'தமிழும் ஆங்கிலமும்<br>அருகருகே.', 'dusk'),
    ('reader-ta', 'உங்களோடு பேசும்<br>வசனங்களைச் சேமியுங்கள்.', 'olive'),
    ('insights-ta-dark', 'நபர்களையும்<br>இடங்களையும் அறியுங்கள்.', 'clay'),
    ('tour-daily-ta', 'ஒவ்வொரு காலையும்<br>ஒரு வசனம்.', 'night'),
    ('search-ta', 'எந்த வசனத்தையும்<br>உடனே கண்டுபிடியுங்கள்.', 'stone'),
]
SCRIPTURE = {
    'en': ('Psalm', '23', verses('kjv', 'ps', 23, 4)),
    'ta': ('சங்கீதம்', '23', verses('tairv', 'ps', 23, 4)),
}
LOCK = {'en': ('The Bible', 'English and Tamil'), 'ta': ('வேதாகமம்', 'தமிழ் மற்றும் English')}

# muted backgrounds: (top, bottom) colours
BG = {
    'stone': ('#77695F', '#3F3631'),
    'dusk': ('#4E5878', '#262B40'),
    'olive': ('#6C6A4E', '#35341F'),
    'clay': ('#86594A', '#432820'),
    'night': ('#22304F', '#0D1324'),
}

TARGETS = {
    'play-phone': (1080, 1920, 'phone'),
    'iphone-69': (1320, 2868, 'phone'),
    'ipad-13': (2064, 2752, 'ipad'),
}

def _font(path):
    return 'data:font/ttf;base64,' + base64.b64encode(open(path, 'rb').read()).decode()


_NTD = '/home/claude/bible-reader/node_modules/@expo-google-fonts/noto-sans-tamil/'
FONTS = (f"@font-face{{font-family:NT;src:url('{_font(_NTD + '700Bold/NotoSansTamil_700Bold.ttf')}')}}"
         f"@font-face{{font-family:NT6;src:url('{_font(_NTD + '600SemiBold/NotoSansTamil_600SemiBold.ttf')}')}}"
         f"@font-face{{font-family:NST;font-weight:400;src:url('{_font(_NTD + '400Regular/NotoSansTamil_400Regular.ttf')}')}}"
         f"@font-face{{font-family:NST;font-weight:600;src:url('{_font(_NTD + '600SemiBold/NotoSansTamil_600SemiBold.ttf')}')}}")

CSS = FONTS + f"""
*{{margin:0;box-sizing:border-box}}
body{{background:#000}}
.c{{position:relative;overflow:hidden;color:#fff}}
.abs{{position:absolute;inset:0}}
.serif{{font-family:Lora,'Crimson Text',NST,serif}}
.ta .serif{{font-family:NST,Lora,serif}}
.sans{{font-family:'Inter Display',Inter,NT6,sans-serif;font-weight:600;letter-spacing:-.015em}}
.ta .sans{{font-family:NT6,sans-serif;letter-spacing:0}}
"""

GRAIN = """<svg class="abs" width="100%" height="100%" style="mix-blend-mode:overlay;opacity:{op}">
<filter id="g{n}"><feTurbulence type="fractalNoise" baseFrequency="{f}" numOctaves="2" seed="{n}" stitchTiles="stitch"/>
<feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#g{n})"/></svg>"""


def grain(op=0.35, f='0.9', n=3):
    return GRAIN.format(op=op, f=f, n=n)


# ---------------------------------------------------------------- dawn landscape
def hills_svg(W, H, seed=7):
    rnd = random.Random(seed)
    layers = [  # (base y frac, amplitude frac, colour)
        (0.555, 0.030, '#B98C93'),
        (0.600, 0.040, '#86708A'),
        (0.655, 0.050, '#5A4F6E'),
        (0.725, 0.060, '#3A3550'),
        (0.815, 0.070, '#231F33'),
    ]
    out = []
    for i, (by, amp, col) in enumerate(layers):
        ph = [rnd.uniform(0, 6.28) for _ in range(4)]
        fr = [rnd.uniform(0.8, 1.6), rnd.uniform(2.2, 3.4), rnd.uniform(4.5, 6.5), rnd.uniform(9, 13)]
        wt = [1.0, 0.45, 0.18, 0.06]
        pts = []
        for k in range(0, 121):
            x = k / 120
            y = sum(w * math.sin(f * x * 6.283 + p) for f, w, p in zip(fr, wt, ph)) / sum(wt)
            pts.append((x * W, (by - amp * y) * H))
        d = f'M 0 {H} L ' + ' L '.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f' L {W} {H} Z'
        out.append(f'<path d="{d}" fill="{col}"/>')
        if i < len(layers) - 1:  # mist settling in front of each ridge
            out.append(f'<rect x="0" y="{(by - amp * .9) * H:.0f}" width="{W}" height="{H * 0.11:.0f}" fill="url(#mist)"/>')
    return ''.join(out)


def hero(W, H, lang, text, dev):
    u = min(W, H * 0.56) / 100
    sx, sy = W * 0.64, H * 0.565
    ic = u * 15
    name, tag = LOCK[lang]
    ta = lang == 'ta'
    sky = f"""<svg class="abs" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs>
 <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#16213E"/><stop offset="0.28" stop-color="#3B4469"/>
  <stop offset="0.45" stop-color="#8E7790"/><stop offset="0.53" stop-color="#E7A57E"/>
  <stop offset="0.58" stop-color="#F6CF9C"/></linearGradient>
 <radialGradient id="sun" cx="{sx}" cy="{sy}" r="{W * 0.55}" gradientUnits="userSpaceOnUse">
  <stop offset="0" stop-color="#FFF4DA" stop-opacity="1"/><stop offset="0.06" stop-color="#FFE2A8" stop-opacity=".95"/>
  <stop offset="0.2" stop-color="#F7B77E" stop-opacity=".45"/><stop offset="1" stop-color="#F7B77E" stop-opacity="0"/></radialGradient>
 <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#F3C9A8" stop-opacity="0"/><stop offset="0.45" stop-color="#F3C9A8" stop-opacity=".30"/><stop offset="1" stop-color="#F3C9A8" stop-opacity="0"/></linearGradient>
 <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0.55" stop-color="#0B0A14" stop-opacity="0"/><stop offset="1" stop-color="#0B0A14" stop-opacity=".75"/></linearGradient>
</defs>
<rect width="{W}" height="{H}" fill="url(#sky)"/>
<rect width="{W}" height="{H}" fill="url(#sun)"/>
<circle cx="{sx}" cy="{sy}" r="{W * 0.045}" fill="#FFF6E2"/>
{hills_svg(W, H)}
<rect width="{W}" height="{H}" fill="url(#shade)"/>
</svg>"""
    hs = u * (6.6 if ta else 9.6)
    return f"""<div class="c {'ta' if ta else ''}" style="width:{W}px;height:{H}px">{sky}{grain(0.28, '0.85', 5)}
<div class="abs serif" style="top:{H * 0.2}px;bottom:auto;text-align:center;padding:0 7%;font-size:{hs}px;line-height:1.18;
 font-weight:{600 if ta else 500};text-shadow:0 2px 24px rgba(20,16,40,.35)">{text}</div>
<div class="abs" style="top:auto;bottom:{H * 0.065}px;display:flex;align-items:center;justify-content:center;gap:{u * 3.2}px">
 <img src="{b64(ICON)}" style="width:{ic}px;height:{ic}px;border-radius:22%;box-shadow:0 10px 30px rgba(0,0,0,.4)">
 <div><div class="sans" style="font-size:{u * 6.2}px;line-height:1.1">{name}</div>
 <div class="sans" style="font-size:{u * 3.4}px;color:rgba(255,255,255,.75);font-weight:500;margin-top:.2em">{tag}</div></div></div></div>"""


# ---------------------------------------------------------------- scripture page
def scripture(W, H, lang, dev):
    u = min(W, H * 0.56) / 100
    title, num, vs = SCRIPTURE[lang]
    ta = lang == 'ta'
    if dev == 'phone' and (ta or H / W < 2):
        vs = vs[:3]
    body = ''.join(f'<p style="margin:0 0 .55em"><sup style="font-size:.55em;opacity:.7;margin-right:.35em">{i}</sup>{v}</p>'
                   for i, v in enumerate(vs, 1))
    bs = u * (4.7 if ta else 5.4)
    tex = f"""<svg class="abs" width="100%" height="100%" style="mix-blend-mode:soft-light;opacity:.45">
<filter id="wv"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.18" numOctaves="3" seed="11"/>
<feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#wv)"/></svg>"""
    pad = (W - min(W * 0.82, u * 88)) / 2
    return f"""<div class="c {'ta' if ta else ''}" style="width:{W}px;height:{H}px;
 background:radial-gradient(120% 80% at 50% 30%,#5A4334 0%,#33251D 55%,#1B130F 100%)">{tex}{grain(0.25, '0.9', 8)}
<div class="abs" style="background:radial-gradient(70% 55% at 50% 45%,rgba(0,0,0,0),rgba(0,0,0,.45))"></div>
<div class="abs serif" style="padding:{H * 0.1}px {pad}px 0;color:#F1E7D8">
 <div style="text-align:center;font-size:{u * 5}px;opacity:.9">{title}</div>
 <div style="text-align:center;font-size:{u * 17}px;line-height:1.05;font-weight:400;font-family:Lora,serif">{num}</div>
 <div style="display:flex;align-items:center;justify-content:center;gap:{u * 1.2}px;margin:{u * 2.6}px 0 {u * 6}px;opacity:.75">
  <span style="width:{u * 6}px;height:1.5px;background:#F1E7D8"></span><span style="width:{u}px;height:{u}px;border-radius:50%;background:#F1E7D8"></span>
  <span style="width:{u * 6}px;height:1.5px;background:#F1E7D8"></span></div>
 <div style="font-size:{bs}px;line-height:{1.75 if ta else 1.55}">{body}</div>
</div></div>"""


# ---------------------------------------------------------------- app screen panels
STATUS_ICONS = """<svg viewBox="0 0 78 14" height="{h}"><g fill="{c}">
<rect x="0" y="9" width="3" height="5" rx="1"/><rect x="5" y="6" width="3" height="8" rx="1"/><rect x="10" y="3" width="3" height="11" rx="1"/><rect x="15" y="0" width="3" height="14" rx="1"/>
<path d="M33 3.5a12 12 0 0 1 15 0l-1.6 1.8a9.6 9.6 0 0 0-11.8 0zM36 7a7.3 7.3 0 0 1 9 0l-1.6 1.8a4.9 4.9 0 0 0-5.8 0zM39 10.5a2.5 2.5 0 0 1 3 0L40.5 12.3z"/>
<rect x="54" y="1.5" width="21" height="11" rx="3" fill="none" stroke="{c}" stroke-width="1.4" opacity=".5"/><rect x="56" y="3.5" width="15" height="7" rx="1.5"/><rect x="76" y="5" width="1.6" height="4" rx=".8" opacity=".5"/>
</g></svg>"""


def with_status(raw, dev):
    """Add an iOS-style status bar strip above a raw capture, in its top colour."""
    im = Image.open(raw).convert('RGB')
    top = im.getpixel((6, 6))
    lum = 0.299 * top[0] + 0.587 * top[1] + 0.114 * top[2]
    return im.size, '#%02x%02x%02x' % top, ('#111' if lum > 140 else '#fff')


def screen(W, H, lang, key, text, bgk, dev):
    ta = lang == 'ta'
    raw = f'{R}{dev}-{key}.png'
    (rw, rh), topcol, fg = with_status(raw, dev)
    u = min(W, H * 0.56) / 100
    top, bot = BG[bgk]
    hs = u * (5.9 if ta else 8.2)
    fw = W * (0.74 if dev == 'phone' else 0.80)
    bez = fw * (0.022 if dev == 'phone' else 0.016)
    rad = fw * (0.125 if dev == 'phone' else 0.05)
    inner = fw - 2 * bez
    sb = inner * (0.12 if dev == 'phone' else 0.035)     # status bar height
    sh = inner * rh / rw
    icons = STATUS_ICONS.format(h=sb * 0.26, c=fg)
    island = (f'<div style="position:absolute;left:50%;top:{sb * 0.22}px;transform:translateX(-50%);width:{inner * 0.3}px;'
              f'height:{sb * 0.5}px;border-radius:999px;background:#000"></div>') if dev == 'phone' else ''
    return f"""<div class="c {'ta' if ta else ''}" style="width:{W}px;height:{H}px;background:linear-gradient(180deg,{top},{bot})">
{grain(0.32, '0.8', 2)}
<div class="abs" style="background:radial-gradient(90% 50% at 50% 0%,rgba(255,240,220,.16),rgba(0,0,0,0) 70%)"></div>
<div class="abs sans" style="top:{H * 0.07}px;bottom:auto;text-align:center;padding:0 7%;font-size:{hs}px;line-height:1.16">{text}</div>
<div style="position:absolute;left:50%;transform:translateX(-50%);top:{H * (0.255 if dev == 'phone' else 0.235)}px;width:{fw}px;
 padding:{bez}px;border-radius:{rad}px;background:#0c0c0e;box-shadow:0 50px 100px rgba(0,0,0,.45),0 0 0 {max(2, W * .002):.0f}px rgba(255,255,255,.12) inset">
 <div style="position:relative;border-radius:{rad - bez}px;overflow:hidden;background:{topcol}">
  <div style="height:{sb}px;position:relative;display:flex;align-items:center;justify-content:space-between;padding:0 {inner * 0.085}px;
   font:600 {sb * 0.3}px 'Inter Display',Inter,sans-serif;color:{fg}"><span style="padding-top:{sb * 0.06}px">9:41</span>{island}{icons}</div>
  <img src="{b64(raw)}" style="display:block;width:100%;height:{sh}px">
 </div></div></div>"""


def slide(W, H, dev, lang, item):
    key, text, bgk = item
    if key == 'HERO':
        return hero(W, H, lang, text, dev)
    if key == 'SCRIPTURE':
        return scripture(W, H, lang, dev)
    return screen(W, H, lang, key, text, bgk, dev)


def main(which=None, only=None):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        pg = b.new_page()
        for tname, (W, H, dev) in TARGETS.items():
            if which and tname != which:
                continue
            pg.set_viewport_size({'width': W, 'height': H})
            for lang, items in (('en', EN), ('ta', TA)):
                os.makedirs(f'{O}{tname}/{lang}', exist_ok=True)
                for i, it in enumerate(items, 1):
                    if only and i not in only:
                        continue
                    pg.set_content(f'<html><head><style>{CSS}</style></head><body>{slide(W, H, dev, lang, it)}</body></html>')
                    pg.wait_for_timeout(400)
                    pg.screenshot(path=f'{O}{tname}/{lang}/{i}.png', clip={'x': 0, 'y': 0, 'width': W, 'height': H})
        b.close()


if __name__ == '__main__':
    only = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else None
    main(sys.argv[1] if len(sys.argv) > 1 else None, only)
