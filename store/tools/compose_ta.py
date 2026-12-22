"""Store screenshots for the Tamil app: Dawnward – The Tamil Bible."""
import os, sys
import compose2 as c
from playwright.sync_api import sync_playwright

c.R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw-ta') + '/'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out-ta') + '/'
c.LOCK['ta'] = ('Dawnward', 'தமிழ் வேதாகமம்')
ITEMS = [
    ('HERO', 'ஒவ்வொரு நாளையும்<br>அவருடைய வார்த்தையுடன்<br>தொடங்குங்கள்.', None),
    ('SCRIPTURE', None, None),
    ('home-ta', 'தேவனுடைய வார்த்தை.<br>இலவசம், விளம்பரம் இல்லை.', 'stone'),
    ('reader-ta', 'உங்களோடு பேசும்<br>வசனங்களைக் குறியிடுங்கள்.', 'olive'),
    ('compare-ta', 'தமிழும் ஆங்கிலமும்,<br>அருகருகே.', 'dusk'),
    ('insights-ta', 'நபர்களையும் இடங்களையும்<br>அறிந்துகொள்ளுங்கள்.', 'clay'),
    ('tour-daily-ta', 'ஒவ்வொரு காலையும்<br>ஒரு வசனம், உங்கள் நேரத்தில்.', 'night'),
    ('search-ta', 'எந்த வசனத்தையும்<br>உடனே கண்டுபிடியுங்கள்.', 'stone'),
]

def main(which=None):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page()
        for tname, (W, H, dev) in c.TARGETS.items():
            if which and tname != which:
                continue
            pg.set_viewport_size({'width': W, 'height': H})
            os.makedirs(f'{OUT}{tname}', exist_ok=True)
            for i, it in enumerate(ITEMS, 1):
                pg.set_content(f'<html><head><style>{c.CSS}</style></head><body>{c.slide(W, H, dev, "ta", it)}</body></html>')
                pg.wait_for_timeout(400)
                pg.screenshot(path=f'{OUT}{tname}/{i}.png', clip={'x': 0, 'y': 0, 'width': W, 'height': H})
        b.close()

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
