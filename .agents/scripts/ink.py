"""render an importer ink .svg (handwriting) to a png so it can be read.
usage: python ink.py <in.svg> <out.png>"""
import re
import sys

from PIL import Image, ImageDraw

src, out = sys.argv[1], sys.argv[2]
svg = open(src, encoding="utf-8").read()
w = float(re.search(r'<svg[^>]*?\swidth="([\d.]+)"', svg).group(1))
h = float(re.search(r'<svg[^>]*?\sheight="([\d.]+)"', svg).group(1))
k = max(0.25, min(2.0, 1600 / w)) if w else 1.0
img = Image.new("RGB", (max(1, int(w * k)), max(1, int(h * k))), "white")
draw = ImageDraw.Draw(img)


def ink(color):
    m = re.fullmatch(r"#([0-9a-fA-F]{6})", color or "")
    if not m:
        return "black"
    r, g, b = (int(m.group(1)[i:i + 2], 16) for i in (0, 2, 4))
    return "black" if 0.299 * r + 0.587 * g + 0.114 * b > 200 else (r, g, b)


for d, color, width in re.findall(r'<path d="([^"]+)" stroke="([^"]*)" stroke-width="([\d.]+)"', svg):
    nums = [float(n) * k for n in re.findall(r"-?[\d.]+", d)]
    pts = list(zip(nums[0::2], nums[1::2]))
    if not pts:
        continue
    sw = max(1, int(float(width) * k))
    draw.line(pts, fill=ink(color), width=sw, joint="curve")
    for x, y in (pts[0], pts[-1]):
        draw.ellipse((x - sw / 2, y - sw / 2, x + sw / 2, y + sw / 2), fill=ink(color))

for cx, cy, r, color in re.findall(r'<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.]+)" fill="([^"]*)"', svg):
    cx, cy, r = float(cx) * k, float(cy) * k, max(1.0, float(r) * k)
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=ink(color))

img.save(out)
