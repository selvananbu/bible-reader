"""Play feature graphic (1024x500) in the dawn-landscape style, Tamil app."""
import sys
sys.argv = sys.argv[:1]
from compose2 import CSS, hills_svg, grain, b64, ICON, O
from playwright.sync_api import sync_playwright
W, H = 1024, 500
T = {'en': ('Dawnward', 'The English Bible. Free, with no ads and no sign-in.'),
     'ta': ('வேதாகமம்', 'இலவசம், விளம்பரம் இல்லை. தமிழிலும் ஆங்கிலத்திலும்.')}
for lang, (name, tag) in [('ta', ('Dawnward', 'தமிழ் வேதாகமம். இலவசம், விளம்பரம் இல்லை, உள்நுழைவு தேவையில்லை.'))]:
    ta = False  # Latin brand styling; the Tamil tagline falls back to the Tamil font
    sx, sy = W * 0.70, H * 0.56
    html = f"""<div class="c {'ta' if ta else ''}" style="width:{W}px;height:{H}px">
<svg class="abs" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>
 <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16213E"/><stop offset="0.25" stop-color="#3B4469"/>
  <stop offset="0.45" stop-color="#8E7790"/><stop offset="0.53" stop-color="#E7A57E"/><stop offset="0.58" stop-color="#F6CF9C"/></linearGradient>
 <radialGradient id="sun" cx="{sx}" cy="{sy}" r="{W * 0.5}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFF4DA"/>
  <stop offset="0.06" stop-color="#FFE2A8" stop-opacity=".95"/><stop offset="0.2" stop-color="#F7B77E" stop-opacity=".45"/><stop offset="1" stop-color="#F7B77E" stop-opacity="0"/></radialGradient>
 <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3C9A8" stop-opacity="0"/><stop offset="0.45" stop-color="#F3C9A8" stop-opacity=".3"/><stop offset="1" stop-color="#F3C9A8" stop-opacity="0"/></linearGradient>
 <linearGradient id="side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#10142A" stop-opacity=".75"/><stop offset="0.55" stop-color="#10142A" stop-opacity="0"/></linearGradient>
</defs><rect width="{W}" height="{H}" fill="url(#sky)"/><rect width="{W}" height="{H}" fill="url(#sun)"/>
<circle cx="{sx}" cy="{sy}" r="{W * 0.03}" fill="#FFF6E2"/>{hills_svg(W, H, seed=4)}<rect width="{W}" height="{H}" fill="url(#side)"/></svg>
{grain(0.25, '0.85', 5)}
<div class="abs" style="display:flex;align-items:center;gap:30px;padding-left:70px">
 <img src="{b64(ICON)}" style="width:150px;height:150px;border-radius:22%;box-shadow:0 12px 34px rgba(0,0,0,.45)">
 <div><div class="serif" style="font-size:76px;line-height:1.1;font-weight:500">{name}</div>
 <div class="sans" style="font-size:{22 if ta else 25}px;font-weight:500;color:rgba(255,255,255,.85);margin-top:12px;max-width:{430 if ta else 420}px;line-height:1.4">{tag}</div></div></div></div>"""
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = br.new_page(viewport={'width': W, 'height': H})
        pg.set_content(f'<html><head><style>{CSS}</style></head><body>{html}</body></html>'); pg.wait_for_timeout(400)
        pg.screenshot(path=f'out-ta/feature-graphic-{lang}.png'); br.close()
