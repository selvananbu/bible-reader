"""Copy the content the phone app ships with into apps/mobile/assets/content.

Which Bibles are built into the app depends on the app being built (EXPO_PUBLIC_APP_VARIANT): the "bundled" list
of that app in apps/mobile/apps.json (Tamil app: Tamil IRV plus KJV, so comparing works offline too).
They go into two fixed slots (pack-1.json, pack-2.json) because the app's require() paths must be static;
bundled.json says which version is in which slot. Everything else downloads on first use.
"""
import json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIST = os.path.join(ROOT, 'content', 'dist')
OUT = os.path.join(ROOT, 'apps', 'mobile', 'assets', 'content')
APPS = json.load(open(os.path.join(ROOT, 'apps', 'mobile', 'apps.json')))

variant = os.environ.get('EXPO_PUBLIC_APP_VARIANT', 'all')
entry = APPS.get(variant) if variant != '_doc' else None
ids = (entry or APPS['all'])['bundled']
if len(ids) != 2:
    sys.exit('sync_mobile: each app ships exactly two built-in Bibles (two slots in src/content.ts)')
os.makedirs(OUT, exist_ok=True)
for old in os.listdir(OUT):  # old layout (kjv.json, bsb.json) and previous slots
    if old.endswith('.json'):
        os.remove(os.path.join(OUT, old))
shutil.copy(os.path.join(DIST, 'manifest.json'), OUT)
shutil.copy(os.path.join(DIST, 'xrefs-all.json'), OUT)
slots = {}
for i, vid in enumerate(ids, 1):
    src = os.path.join(DIST, 'packs', f'{vid}.json')
    if not os.path.exists(src):
        sys.exit(f'sync_mobile: no pack for {vid} ({src})')
    shutil.copy(src, os.path.join(OUT, f'pack-{i}.json'))
    slots[f'pack-{i}'] = vid
with open(os.path.join(OUT, 'bundled.json'), 'w') as f:
    json.dump(slots, f)
print(f'sync_mobile: app "{variant}" ships {", ".join(ids)}')
