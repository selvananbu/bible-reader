"""Store screenshots for the English app: Firstlight – The English Bible."""
import os, sys
import compose2 as c
from playwright.sync_api import sync_playwright

c.R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw-en') + '/'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out-en') + '/'
c.LOCK['en'] = ('Firstlight', 'The English Bible')
ITEMS = [
    ('HERO', 'Begin each day<br>with His Word.', None),
    ('SCRIPTURE', None, None),
    ('home-en', "God's Word.<br>Free, with no ads.", 'stone'),
    ('reader-en', 'Keep the verses<br>that speak to you.', 'olive'),
    ('compare', 'Two Bibles,<br>side by side.', 'dusk'),
    ('insights-en', 'Meet the people<br>and places.', 'clay'),
    ('tour-daily-en', 'A verse every morning,<br>at your time.', 'night'),
    ('search-en', 'Find any verse<br>in a moment.', 'stone'),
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
                pg.set_content(f'<html><head><style>{c.CSS}</style></head><body>{c.slide(W, H, dev, "en", it)}</body></html>')
                pg.wait_for_timeout(400)
                pg.screenshot(path=f'{OUT}{tname}/{i}.png', clip={'x': 0, 'y': 0, 'width': W, 'height': H})
        b.close()

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
