"""
Builds public/brand/rewards/09-bogo-credit-800.webp — a motion-project-only copy of
the official "$800 Store Credit" card updated to read "BOGO + $800 Store Credit".
The original artwork (background, border, logo, Mythic badge, holographic lines)
is preserved; only the reward text block is replaced, in the same layout used by
the other BOGO cards. The live website asset is NOT modified.

  python3 scripts/make-card-09.py <path-to-Inter-variable.woff2>
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC = 'public/brand/rewards/09-credit-800.webp'
DST = 'public/brand/rewards/09-bogo-credit-800.webp'
font_path = sys.argv[1]

im = Image.open(SRC).convert('RGBA')
a = np.asarray(im).astype(np.float32)

# 1) Erase old text. Low-frequency lighting = Coons patch interpolated from the
#    untouched border of the region; fine brushed-metal grain = high-pass of the
#    clean band above (rows 176–286), mirrored so horizontal streaks stay continuous.
x0, x1, y0, y1 = 56, 600, 288, 612
H, W = y1 - y0, x1 - x0
top, bot = a[y0, x0:x1, :3], a[y1 - 1, x0:x1, :3]
lef, rig = a[y0:y1, x0, :3], a[y0:y1, x1 - 1, :3]
u = np.linspace(0, 1, W)[None, :, None]
v = np.linspace(0, 1, H)[:, None, None]
low = ((1 - v) * top[None] + v * bot[None] + (1 - u) * lef[:, None] + u * rig[:, None]
       - ((1 - u) * (1 - v) * top[0] + u * (1 - v) * top[-1] + (1 - u) * v * bot[0] + u * v * bot[-1]))
band = a[176:286, x0:x1, :3]
band_blur = np.asarray(Image.fromarray(np.clip(band, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(8))).astype(np.float32)
grain = band - band_blur
grain = np.concatenate([grain, grain[::-1]] * 3, axis=0)[:H]
a[y0:y1, x0:x1, :3] = low + grain
out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')

# 2) Typeset like the other BOGO cards: big "BOGO", then "+ $800 Store Credit"
def font(size, weight):
    ft = ImageFont.truetype(font_path, size)
    ft.set_variation_by_axes([weight])
    return ft

layer = Image.new('RGBA', out.size, (0, 0, 0, 0))
d = ImageDraw.Draw(layer)
big = font(162, 700)
small = font(62, 650)
d.text((76, 300), 'BOGO', font=big, fill=(255, 255, 255, 255))
d.text((84, 506), '+ $800 Store Credit', font=small, fill=(255, 255, 255, 255))
# subtle top-to-bottom silver falloff like the original white type
grad = Image.linear_gradient('L').resize(out.size)
shade = Image.new('RGBA', out.size, (214, 224, 230, 255))
alpha = layer.split()[3]
tinted = Image.composite(shade, layer, grad.point(lambda v: int(v * 0.35)))
tinted.putalpha(alpha)
shadow = Image.new('RGBA', out.size, (0, 0, 0, 0))
shadow.putalpha(alpha.filter(ImageFilter.GaussianBlur(6)).point(lambda v: int(v * 0.35)))
out = Image.alpha_composite(out, shadow)
out = Image.alpha_composite(out, tinted)
out.save(DST, 'WEBP', quality=94, method=6)
print('wrote', DST)
