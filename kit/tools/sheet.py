#!/usr/bin/env python3
"""Contact sheet of stills:  python3 sheet.py stills/x sheet.jpg [cols]"""
import sys, glob, os
from PIL import Image, ImageDraw

d, out = sys.argv[1], sys.argv[2]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 7
fs = sorted(glob.glob(os.path.join(d, "f*.jpg")))
if not fs:
    print(f"No f*.jpg frames found in {d}", file=sys.stderr)
    sys.exit(1)

ims = []
for f in fs:
    im = Image.open(f).resize((270, 480))
    draw = ImageDraw.Draw(im)
    label = os.path.splitext(os.path.basename(f))[0]
    draw.rectangle([6, 6, 82, 28], fill=(0, 0, 0))
    draw.text((12, 11), label, fill=(255, 255, 255))
    ims.append(im)

sh = Image.new("RGB", (270 * min(W, len(ims)), 480 * ((len(ims) + W - 1) // W)))
for i, im in enumerate(ims):
    sh.paste(im, ((i % W) * 270, (i // W) * 480))
os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
sh.save(out, quality=88)
print(out, len(ims))
