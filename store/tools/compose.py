"""Compose store screenshots: caption + framed app screenshot on the app's dawn sky."""
import base64, os, sys
from playwright.sync_api import sync_playwright
R='/home/claude/work/store2/raw/'; O='/home/claude/work/store2/out/'
NT='file:///home/claude/bible-reader/node_modules/@expo-google-fonts/noto-sans-tamil/'
ICON='/home/claude/bible-reader/design/icon-concepts/dawn-bible/icon.png'
def b64(p): return 'data:image/png;base64,'+base64.b64encode(open(p,'rb').read()).decode()

EN = [
 ('home-en',          'A verse for every morning', 'Verse of the day, a short meditation and quick ways into Scripture.'),
 ('reader-en',        'Read in comfort', 'Large, clear text. Highlight, bookmark and add your own notes.'),
 ('compare',          'English and Tamil, side by side', 'Compare any two Bibles, verse by verse.'),
 ('home-ta-dark',     'Made for Tamil readers too', 'Tamil IRV and TCV Bibles, with the whole app in Tamil.'),
 ('insights-ta-dark', 'Know the people and places', 'See who is who in a verse, their family and where it happened.'),
 ('search-en',        'Find any verse fast', 'Search for a word, or type a reference like John 3:16.'),
 ('tour-daily-en',    'A gentle daily reminder', 'One short verse a day, at the time you choose.'),
 ('BRAND',            'Free. No ads. No sign-in.', 'Works offline. Your notes stay on your phone.'),
]
TA = [
 ('home-ta',          'ஒவ்வொரு காலைக்கும் ஒரு வசனம்', 'இன்றைய வசனம், சிறு தியானம், வேதத்துக்குள் விரைவாக.'),
 ('reader-ta',        'இதமாக வாசியுங்கள்', 'பெரிய, தெளிவான எழுத்து. வண்ணமிடுங்கள், குறிப்பு எழுதுங்கள்.'),
 ('compare',          'தமிழும் ஆங்கிலமும் அருகருகே', 'இரண்டு வேதாகமங்களை வசனம் வசனமாக ஒப்பிடுங்கள்.'),
 ('insights-ta-dark', 'நபர்களையும் இடங்களையும் அறியுங்கள்', 'வசனத்தில் வரும் நபர்கள், அவர்கள் குடும்பம், இடங்கள்.'),
 ('search-ta',        'எந்த வசனத்தையும் உடனே கண்டுபிடியுங்கள்', 'ஒரு சொல்லைத் தேடுங்கள், அல்லது யோவான் 3:16 என்று எழுதுங்கள்.'),
 ('tour-daily-ta',    'தினமும் ஒரு மென்மையான நினைவூட்டல்', 'நீங்கள் தேர்ந்தெடுக்கும் நேரத்தில் ஒரு சிறிய வசனம்.'),
 ('home-ta-dark',     'இரவிலும் கண்களுக்கு இதமாக', 'இருண்ட தோற்றம், உங்களுக்கு ஏற்ற எழுத்து அளவு.'),
 ('BRAND',            'இலவசம். விளம்பரம் இல்லை.', 'கணக்கு தேவையில்லை. இணையம் இல்லாமலும் வாசிக்கலாம்.'),
]
# target: (canvas W, H, raw device, frame width fraction)
TARGETS = {
 'play-phone': (1080, 1920, 'phone', 0.70),
 'iphone-69':  (1320, 2868, 'phone', 0.76),
 'ipad-13':    (2064, 2752, 'ipad',  0.80),
}
CSS = f"""
@font-face{{font-family:NT;src:url('{NT}700Bold/NotoSansTamil_700Bold.ttf')}}
@font-face{{font-family:NT5;src:url('{NT}500Medium/NotoSansTamil_500Medium.ttf')}}
*{{margin:0;box-sizing:border-box}}
.c{{position:relative;overflow:hidden;color:#fff;display:flex;flex-direction:column;align-items:center;
  background:radial-gradient(60% 34% at 50% 0%,rgba(247,214,150,.30),rgba(247,214,150,0) 100%),
             linear-gradient(180deg,#0F2856 0%,#1C4483 62%,#2D5996 100%)}}
.cap{{text-align:center;padding:0 6%;width:100%}}
h1{{font-family:'Inter Display',Inter,NT,sans-serif;font-weight:700;letter-spacing:-.01em;line-height:1.12}}
p{{font-family:Inter,NT5,sans-serif;font-weight:500;color:#D7E2F4;line-height:1.4;margin-top:.55em}}
.ta h1{{font-family:NT,sans-serif;font-weight:700;letter-spacing:0;line-height:1.35}}
.ta p{{font-family:NT5,sans-serif}}
.ph{{flex:none;background:#0A1530;
  box-shadow:0 40px 90px rgba(4,10,30,.55),0 0 0 2px rgba(255,255,255,.10) inset}}
.ph img{{display:block;width:100%}}
.brand{{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 9%}}
.brand img{{border-radius:22%;box-shadow:0 30px 70px rgba(4,10,30,.5)}}
.brand .name{{font-family:'Inter Display',Inter,sans-serif;font-weight:700;margin-top:.9em}}
.brand .tname{{font-family:NT,sans-serif;color:#F3D79C;margin-top:.2em}}
.chips{{display:flex;flex-wrap:wrap;justify-content:center;gap:.6em;margin-top:1.4em}}
.chips span{{font-family:Inter,NT5,sans-serif;font-weight:600;background:rgba(255,255,255,.10);border:2px solid rgba(255,255,255,.22);border-radius:999px;padding:.45em 1em}}
"""
CHIPS = {'en':['English and Tamil','Works offline','Daily verse','Highlights and notes'],
         'ta':['தமிழ், ஆங்கிலம்','இணையம் இல்லாமலும்','தினமும் ஒரு வசனம்','குறிப்புகள்']}

def slide(W,H,dev,frac,lang,item):
    key,head,sub = item
    ta = lang=='ta'
    hs = min(0.088*W, 0.047*H) * (0.86 if ta else 1)
    ss = hs*(0.56 if ta else 0.5)
    if key=='BRAND':
        ic = int(min(W*0.46, H*0.27))
        chips=''.join(f'<span>{c}</span>' for c in CHIPS[lang])
        return f"""<div class="c {'ta' if ta else ''}" style="width:{W}px;height:{H}px">
          <div class="brand" style="font-size:{hs}px"><img src="{b64(ICON)}" style="width:{ic}px;height:{ic}px">
          <div class="name" style="font-size:{hs*1.15}px">The Bible</div>
          <div class="tname" style="font-size:{hs*0.8}px">வேதாகமம்</div>
          <h1 style="font-size:{hs}px;margin-top:1.1em">{head}</h1><p style="font-size:{ss}px">{sub}</p>
          <div class="chips" style="font-size:{ss*0.95}px">{chips}</div></div></div>"""
    raw = f'{R}{dev}-{key}.png'
    capH = H*(0.185 if dev=='phone' else 0.175)
    fw = W*frac; bez = fw*(0.028 if dev=='phone' else 0.02); rad = fw*(0.12 if dev=='phone' else 0.05)
    return f"""<div class="c {'ta' if ta else ''}" style="width:{W}px;height:{H}px;padding-top:{H*0.06}px">
      <div class="cap" style="height:{capH}px"><h1 style="font-size:{hs}px">{head}</h1><p style="font-size:{ss}px">{sub}</p></div>
      <div class="ph" style="margin-top:{H*0.025}px;width:{fw}px;padding:{bez}px;border-radius:{rad}px">
        <img src="{b64(raw)}" style="border-radius:{rad-bez}px"></div></div>"""

def main(which=None):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=b.new_page()
        for tname,(W,H,dev,frac) in TARGETS.items():
            if which and tname!=which: continue
            pg.set_viewport_size({'width':W,'height':H})
            for lang,items in (('en',EN),('ta',TA)):
                os.makedirs(f'{O}{tname}/{lang}',exist_ok=True)
                for i,it in enumerate(items,1):
                    pg.set_content(f'<html><head><style>{CSS}</style></head><body>{slide(W,H,dev,frac,lang,it)}</body></html>')
                    pg.wait_for_timeout(250)
                    pg.screenshot(path=f'{O}{tname}/{lang}/{i}.png', clip={'x':0,'y':0,'width':W,'height':H})
        b.close()
main(sys.argv[1] if len(sys.argv)>1 else None)
