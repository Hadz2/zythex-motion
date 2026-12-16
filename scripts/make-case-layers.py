#!/usr/bin/env python3
"""
Splits the OFFICIAL Launch Case artwork (public/brand/case/*.webp, downloaded
from zythexlabs.com) into separately animatable layers for the LaunchCase ad.
No new packaging is drawn: every pixel comes from the two official photos.

  empty.webp  (open case, transparent) → body.webp, lid-inner.webp, latch-l.webp, latch-r.webp
  closed.webp (closed case photo)      → lid-top.webp (outer face, perspective-rectified)

The geometry constants are mirrored in src/compositions/LaunchCase/caseGeometry.ts.

  python3 scripts/make-case-layers.py      (needs Pillow + numpy)
"""
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'public', 'brand', 'case')
OUT = os.path.join(SRC, 'layers')
os.makedirs(OUT, exist_ok=True)

# Hinge line in empty.webp pixel space (y as a function of x).
def hinge_y(x):
    return 583 + (x - 500) * 0.1144

# Latch boxes (x0, y0, x1, y1) in empty.webp pixel space.
LATCHES = {'l': (262, 808, 372, 978), 'r': (722, 858, 828, 1036)}

# Outer face corners in closed.webp: back-left, back-right, front-right, front-left.
TOP_QUAD = [(305, 100), (1380, 190), (1305, 560), (80, 428)]
TOP_SIZE = (1100, 620)

empty = np.asarray(Image.open(os.path.join(SRC, 'empty.webp')).convert('RGBA')).astype(np.float32)
H, W = empty.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
line = hinge_y(xx)

# Soft 3px split so neither layer shows a hard aliased seam.
t = np.clip((yy - (line + 4)) / 3.0, 0, 1)  # 0 = lid, 1 = body

body = empty.copy()
body[..., 3] *= t

# Inpaint behind each latch (row-wise interpolation between the box edges, plus
# matched grain) so the latches can move without revealing a hole or a ghost.
rng = np.random.default_rng(7)
for key, (x0, y0, x1, y1) in LATCHES.items():
    region = body[y0:y1, x0:x1, :3]
    left = body[y0:y1, x0 - 3:x0, :3].mean(axis=1)
    right = body[y0:y1, x1:x1 + 3, :3].mean(axis=1)
    w = x1 - x0
    a = np.linspace(0, 1, w)[None, :, None]
    fill = left[:, None, :] * (1 - a) + right[:, None, :] * a
    grain = rng.normal(0, 2.2, fill.shape[:2])[..., None]
    fill = fill + grain
    # Feathered mask: silver pixels (low saturation, bright) + a small margin.
    rgb = empty[y0:y1, x0:x1, :3] / 255.0
    mx, mn = rgb.max(axis=2), rgb.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    metal = ((sat < 0.32) & (mx > 0.28)).astype(np.uint8) * 255
    m = Image.fromarray(metal).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2.5))
    m = np.asarray(m).astype(np.float32)[..., None] / 255.0
    body[y0:y1, x0:x1, :3] = region * (1 - m) + fill * m
    # Latch layer: the original latch pixels with the same (slightly tighter) mask.
    lm = Image.fromarray(metal).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    lm = np.asarray(lm).astype(np.float32) / 255.0
    latch = empty[y0:y1, x0:x1].copy()
    latch[..., 3] = latch[..., 3] * lm
    Image.fromarray(latch.clip(0, 255).astype(np.uint8)).save(os.path.join(OUT, f'latch-{key}.webp'), lossless=True)

Image.fromarray(body.clip(0, 255).astype(np.uint8)).save(os.path.join(OUT, 'body.webp'), quality=94, method=6)

lid = empty.copy()
lid[..., 3] *= (1 - t)
# Crop to the lid's bounding box (keeps the texture small); offset recorded in caseGeometry.ts.
LID_BOX = (330, 100, 1080, 680)
Image.fromarray(lid[LID_BOX[1]:LID_BOX[3], LID_BOX[0]:LID_BOX[2]].clip(0, 255).astype(np.uint8)).save(
    os.path.join(OUT, 'lid-inner.webp'), quality=94, method=6)

# ── Outer face: perspective-rectify the closed photo's top face.
def homography(src, dst):
    A, b = [], []
    for (x, y), (u, v) in zip(src, dst):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    h = np.linalg.solve(np.array(A, float), np.array(b, float))
    return np.append(h, 1).reshape(3, 3)

closed = Image.open(os.path.join(SRC, 'closed.webp')).convert('RGB')
tw, th = TOP_SIZE
# PIL's PERSPECTIVE wants the inverse map (output → input) coefficients.
Hm = homography([(0, 0), (tw, 0), (tw, th), (0, th)], TOP_QUAD)
coeffs = (Hm / Hm[2, 2]).flatten()[:8]
top = closed.transform(TOP_SIZE, Image.PERSPECTIVE, tuple(coeffs), Image.BICUBIC).convert('RGBA')
# Rounded-corner alpha (the photo's corners are bevelled / show background).
mask = Image.new('L', (tw * 4, th * 4), 0)
from PIL import ImageDraw
ImageDraw.Draw(mask).rounded_rectangle((6, 6, tw * 4 - 6, th * 4 - 6), radius=int(th * 4 * 0.16), fill=255)
mask = mask.resize(TOP_SIZE, Image.LANCZOS)
top.putalpha(mask)
top.save(os.path.join(OUT, 'lid-top.webp'), quality=94, method=6)

print('case layers →', OUT)
