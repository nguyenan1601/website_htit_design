"""
Responsive image variants for everything under public/ that is worth resizing.

For each JPG/PNG/WebP over 120 KB it writes <name>.w640.webp, .w1280.webp and .w1920.webp
(only widths smaller than the original) next to the file, and records the original size and
the widths in src/data/images.json. src/components/Img.astro reads that manifest to emit
srcset/sizes and width/height, so phones download a 640 px file instead of a 2560 px one.

Run after scripts/sync-content.py brings in new images:  python scripts/make-variants.py
Existing variants are kept; delete them to regenerate.
"""
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, 'public')
MANIFEST = os.path.join(ROOT, 'src', 'data', 'images.json')
WIDTHS = [640, 1280, 1920]
MIN_BYTES = 120_000

sys.stdout.reconfigure(encoding='utf-8')


def main():
    manifest = {}
    made = 0
    for dirpath, _, files in os.walk(PUBLIC):
        for f in files:
            if '.w' in f and f.endswith('.webp') and f.split('.w')[-1].split('.')[0].isdigit():
                continue  # a variant
            if not f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
                continue
            path = os.path.join(dirpath, f)
            url = '/' + os.path.relpath(path, PUBLIC).replace(os.sep, '/')
            try:
                im = Image.open(path)
                w, h = im.size
            except Exception as e:  # noqa: BLE001
                print('skip', url, e)
                continue
            entry = {'w': w, 'h': h, 'v': []}
            if os.path.getsize(path) >= MIN_BYTES:
                stem = os.path.splitext(path)[0]
                for vw in WIDTHS:
                    if vw >= w * 0.9:
                        continue
                    out = f'{stem}.w{vw}.webp'
                    if not os.path.exists(out):
                        rgb = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
                        rgb.resize((vw, round(h * vw / w)), Image.LANCZOS).save(out, 'WEBP', quality=74, method=5)
                        made += 1
                    entry['v'].append(vw)
            manifest[url] = entry
    with open(MANIFEST, 'w', encoding='utf-8') as fh:
        json.dump(dict(sorted(manifest.items())), fh, ensure_ascii=False, indent=0)
    print(f'{len(manifest)} images in manifest, {made} variants written')


if __name__ == '__main__':
    main()
