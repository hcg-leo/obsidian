import base64
import gzip
import json
import sys

from PIL import Image, ImageDraw, ImageOps

doc = json.loads(gzip.decompress(open(sys.argv[1], "rb").read()))["data"]["engine_snapshot"]
if len(sys.argv) == 2:
    print(doc["chrono_counter"])
    sys.exit()
out, after = sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else -1
bg = doc["document"]["config"]["background"]["color"]
items = [(c["value"]["t"], s["value"]) for c, s in zip(doc["chrono_components"], doc["stroke_components"])
         if c and c.get("value") and s and s.get("value") and c["value"]["t"] > after]
strokes, images, skipped = [], [], 0
for _, s in sorted(items, key=lambda i: i[0]):
    kind, v = next(iter(s.items()))
    if kind == "brushstroke":
        p = v["path"]
        pts = [p["start"]["pos"]] + [next(iter(g.values()))["end"]["pos"] for g in p["segments"]]
        strokes.append((pts, next(iter(v["style"].values()))))
    elif kind == "shapestroke" and "line" in v["shape"]:
        strokes.append(([v["shape"]["line"]["start"], v["shape"]["line"]["end"]], next(iter(v["style"].values()))))
    elif kind == "bitmapimage":
        a, (hw, hh) = v["rectangle"]["transform"]["affine"], v["rectangle"]["cuboid"]["half_extents"]
        images.append((v["image"], a[6] - hw * a[0], a[7] - hh * a[4], 2 * hw * a[0], 2 * hh * a[4]))
    else:
        skipped += 1

xs = [x for pts, _ in strokes for x, _ in pts] + [x for i in images for x in (i[1], i[1] + i[3])]
ys = [y for pts, _ in strokes for _, y in pts] + [y for i in images for y in (i[2], i[2] + i[4])]
if not xs:
    sys.exit("nothing drawn")
x0, y0 = min(xs) - 10, min(ys) - 10
w, h = max(xs) + 10 - x0, max(ys) + 10 - y0
k = 2
img = Image.new("RGB", (int(w * k), int(h * k)), "white")
draw = ImageDraw.Draw(img)


def ink(c):
    rgb = [c["r"], c["g"], c["b"]]
    if sum(abs(a - b) for a, b in zip(rgb, (bg["r"], bg["g"], bg["b"]))) < 0.3:
        return "white"
    if max(rgb) - min(rgb) < 0.15:
        return "black"
    return tuple(int(a * 255) for a in rgb)


for data, x, y, iw, ih in images:
    raw = base64.b64decode(data["data"])
    pic = Image.frombuffer("RGBa", (data["pixel_width"], data["pixel_height"]), raw, "raw", "RGBa", 0, 1).convert("RGBA")
    pic = pic.resize((max(1, int(iw * k)), max(1, int(ih * k))))
    img.paste(pic, (int((x - x0) * k), int((y - y0) * k)), pic)

for pts, style in strokes:
    pts = [((x - x0) * k, (y - y0) * k) for x, y in pts]
    sw, fill = max(1, int(style["stroke_width"] * k)), ink(style["stroke_color"])
    draw.line(pts, fill=fill, width=sw, joint="curve")
    for x, y in (pts[0], pts[-1]):
        draw.ellipse((x - sw / 2, y - sw / 2, x + sw / 2, y + sw / 2), fill=fill)

tiles = [img.crop((x, y, min(img.width, x + 1600), min(img.height, y + 1600)))
         for y in range(0, img.height, 1500) for x in range(0, img.width, 1500)]
tiles = [t for t in tiles if ImageOps.invert(t.convert("L")).getbbox()]
stem = out[:-4] if out.lower().endswith(".png") else out
for n, t in enumerate(tiles, 1):
    path = out if len(tiles) == 1 else f"{stem} {n}.png"
    t.save(path)
    print(path)
if skipped:
    print(f"{skipped} not drawn (text or vector images)")
