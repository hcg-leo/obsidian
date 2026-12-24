import sys
from PIL import Image, ImageOps

src, dst = sys.argv[1], sys.argv[2]
x0, y0, x1, y1 = (float(v) for v in sys.argv[3:7])
img = ImageOps.exif_transpose(Image.open(src))
w, h = img.size
box = (round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h))
img.crop(box).save(dst)
print(f"{w}x{h} -> {box}")
