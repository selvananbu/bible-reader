import base64
from playwright.sync_api import sync_playwright
NT='file:///home/claude/bible-reader/node_modules/@expo-google-fonts/noto-sans-tamil/'
FG='/home/claude/bible-reader/design/icon-concepts/dawn-bible/android-foreground.png'
art='data:image/png;base64,'+base64.b64encode(open(FG,'rb').read()).decode()
T={'en':('The Bible','வேதாகமம்','Free, with no ads. In English and Tamil.'),
   'ta':('வேதாகமம்','The Bible','இலவசம், விளம்பரம் இல்லை. தமிழிலும் ஆங்கிலத்திலும்.')}
for lang,(a,b2,c) in T.items():
    ta=lang=='ta'
    html=f"""<html><head><style>
@font-face{{font-family:NT;src:url('{NT}700Bold/NotoSansTamil_700Bold.ttf')}}
@font-face{{font-family:NT5;src:url('{NT}500Medium/NotoSansTamil_500Medium.ttf')}}
*{{margin:0;box-sizing:border-box}}
.f{{width:1024px;height:500px;display:flex;align-items:center;justify-content:center;gap:40px;color:#fff;
 background:radial-gradient(42% 70% at 36% 30%,rgba(247,214,150,.28),rgba(247,214,150,0) 100%),linear-gradient(180deg,#0F2856,#1C4483 62%,#2D5996)}}
img{{width:360px;height:360px;margin-left:-40px}}
h1{{font:700 {72 if ta else 84}px/1.1 {'NT' if ta else "'Inter Display'"},sans-serif;letter-spacing:{0 if ta else -1}px}}
.s{{font:700 {40 if not ta else 38}px/1.3 {'NT' if not ta else "'Inter Display'"},sans-serif;color:#F3D79C;margin-top:6px}}
p{{font:500 {24 if ta else 26}px/1.4 {'NT5' if ta else 'Inter'},sans-serif;color:#D7E2F4;margin-top:18px;max-width:500px}}
</style></head><body><div class="f"><img src="{art}"><div><h1>{a}</h1><div class="s">{b2}</div><p>{c}</p></div></div></body></html>"""
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=br.new_page(viewport={'width':1024,'height':500}); pg.set_content(html); pg.wait_for_timeout(400)
        pg.screenshot(path=f'out/feature-graphic-{lang}.png'); br.close()
