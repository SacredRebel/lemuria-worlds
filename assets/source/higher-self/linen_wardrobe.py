#!/usr/bin/env python3
"""Higher Self linen wardrobe texture pass (editable source).

Recolours the licensed Microsoft Rocketbox (MIT) body textures into natural linen tones while
preserving the original fold shading, seams and skin. Deterministic: same inputs give the same PNG.

usage: python3 -I linen_wardrobe.py <m006_body_color.png> <f007_body_color.png> <out_dir>
                [--regions <m006_head_color.png> <f007_head_color.png> <m006_opacity_color.png> <f007_opacity_color.png>]
This changes colour and surface weave only; garment geometry and cut remain the stock meshes.

With --regions it also writes the V17 character region masks the studio recolours at runtime (one shader,
no new geometry): higher-self-<id>-body-regions.png (R tunic/robe, G trousers, B under-layer, A skin),
higher-self-<id>-head-regions.png (R hair, G skin, B iris) and higher-self-<id>-regions.json (mean linear
luminance of each region, and mean linear skin colour, so the default look renders unchanged).
"""
import sys, os, json
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

def hsv(a):
    mx, mn = a.max(2), a.min(2)
    d = np.maximum(mx - mn, 1e-6)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    return h, s, mx

def background(v):
    # unused UV space is large flat black; thin dark seams inside garments are not background
    b = Image.fromarray(np.clip(v * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))
    return np.asarray(b, np.float32) / 255 < 0.012

def box(shape, *rects):
    m = np.zeros(shape, bool)
    for x0, y0, x1, y1 in rects: m[y0:y1, x0:x1] = True
    return m

def weave(shape, seed):
    # plain-weave linen: warp/weft ridges with irregular slubs (fixed seed, deterministic)
    y, x = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    rng = np.random.default_rng(seed)
    slub_x = np.repeat(rng.normal(0, 1, shape[1])[None, :], shape[0], 0)
    slub_y = np.repeat(rng.normal(0, 1, shape[0])[:, None], shape[1], 1)
    ridge = 0.5 * np.cos(x * np.pi * 0.95) * np.cos(y * np.pi * 0.95)
    return 1 + 0.035 * ridge + 0.025 * np.tanh(slub_x * 0.8) + 0.025 * np.tanh(slub_y * 0.8)

def recolour(a, masks, seed):
    L = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]).astype(np.float32)
    img = Image.fromarray(np.clip(L * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))
    L = np.asarray(img, np.float32) / 255  # median removes leather pores and specular grain
    fine = np.asarray(img.filter(ImageFilter.GaussianBlur(2.5)), np.float32) / 255
    broad = np.asarray(img.filter(ImageFilter.GaussianBlur(14)), np.float32) / 255
    # dark leather/denim sources carry sensor noise; damp detail where the source is dark
    gain = np.clip(fine / 0.3, 0.25, 1.0) ** 1.5
    detail = np.clip((L + 0.03) / (fine + 0.03), 0.72, 1.3) ** (0.9 * gain)
    out = a.copy()
    w = weave(L.shape, seed)
    for mask, tone, contrast in masks:
        if not mask.any(): continue
        mean = float(broad[mask].mean())
        shade = np.clip(1 + contrast * (broad - mean) / max(mean, 0.05), 0.72, 1.18)
        col = np.array(tone, np.float32)[None, None, :] * (shade * detail * w)[..., None]
        out[mask] = col[mask]
    return np.clip(out, 0, 1)

def vivid_raw(h, s):
    return (s > 0.35) & (h > 160) & (h < 340)

def masculine(path):
    a = np.asarray(Image.open(path).convert('RGB'), np.float32) / 255
    # classify on a softened copy so isolated grain pixels do not flip garment class
    h, s, v = hsv(np.asarray(Image.open(path).convert('RGB').filter(ImageFilter.GaussianBlur(3)), np.float32) / 255)
    H, W = a.shape[:2]
    skin = box((H, W), (0, 415, 128, 512), (384, 415, 512, 512))
    shoes = box((H, W), (118, 350, 205, 512), (310, 350, 395, 512)) & ~skin & (v > 0.3) & ((s < 0.4) | vivid_raw(h, s))
    vivid = (s > 0.35) & ((h > 160) & (h < 340))           # stock print shirt and lining (cyan, magenta)
    light = (s < 0.14) & (v > 0.42)                          # hood lining
    brown = (h > 18) & (h < 70) & (s > 0.12) & ~skin         # trousers
    fabric = ~skin & ~shoes & ~background(v)
    trousers = fabric & brown
    under = fabric & (vivid | light) & ~trousers
    tunic = fabric & ~trousers & ~under
    masculine.regions = dict(top=tunic, bottom=trousers, under=under, skin=skin & ~background(v))
    return recolour(a, [
        (tunic, (0.70, 0.65, 0.56), 0.6),     # natural oat linen over-shirt
        (trousers, (0.55, 0.48, 0.38), 0.55),   # sand linen trousers
        (under, (0.76, 0.73, 0.66), 0.45),      # undyed linen under-layer
        (shoes, (0.47, 0.34, 0.23), 0.45),     # vegetable-tanned leather
    ], 6)

def feminine(path):
    a = np.asarray(Image.open(path).convert('RGB'), np.float32) / 255
    h, s, v = hsv(a)
    H, W = a.shape[:2]
    regions = box((H, W), (0, 0, 108, 142), (404, 0, 512, 142), (218, 222, 298, 302))
    skin = regions & (h > 5) & (h < 40) & (s > 0.16) & (s < 0.66) & (v > 0.38)
    skin = np.asarray(Image.fromarray(skin.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))) > 127
    boots = (box((H, W), (0, 442, 512, 512)) | (box((H, W), (78, 0, 168, 142), (344, 0, 434, 142)) & (v < 0.32))) & ~skin
    blue = (h > 180) & (h < 260) & ~skin
    pink = (s > 0.45) & ((h > 320) | (h < 8)) & ~skin
    fabric = ~skin & ~boots & ~background(v)
    trousers = fabric & (blue | (box((H, W), (0, 270, 150, 440), (362, 270, 512, 440)) & (s < 0.25)))
    under = fabric & pink & ~trousers
    robe = fabric & ~trousers & ~under
    feminine.regions = dict(top=robe, bottom=trousers, under=under, skin=skin)
    return recolour(a, [
        (robe, (0.74, 0.70, 0.61), 0.6),      # ivory linen wrap jacket
        (trousers, (0.52, 0.55, 0.45), 0.55),   # sage-washed linen trousers
        (under, (0.78, 0.75, 0.68), 0.45),      # undyed linen camisole
        (boots, (0.45, 0.33, 0.24), 0.45),     # vegetable-tanned leather
    ], 7)

def components(m):
    # 4-connected labelling in scan order (deterministic; numpy and pillow only, as in CI)
    lab = np.zeros(m.shape, np.int32); n = 0; H, W = m.shape
    for y0, x0 in zip(*np.nonzero(m)):
        if lab[y0, x0]: continue
        n += 1; lab[y0, x0] = n; q = deque([(y0, x0)])
        while q:
            y, x = q.popleft()
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not lab[yy, xx]: lab[yy, xx] = n; q.append((yy, xx))
    return lab, n

def head_regions(path):
    """Hair (scalp, beard, loose hair island), face skin and iris on the Rocketbox head atlas."""
    im = Image.open(path).convert('RGB'); a = np.asarray(im, np.float32) / 255
    h, s, v = hsv(np.asarray(im.filter(ImageFilter.GaussianBlur(2)), np.float32) / 255)
    H, W = v.shape; y, x = np.mgrid[0:H, 0:W]
    raw = Image.fromarray(((a.max(2) > 0.03) * 255).astype(np.uint8))
    used = np.asarray(raw.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(9))) > 127
    lab, n = components(used)
    face_id = lab[150, 256]
    face = (lab == face_id) & ~((x < 200) & (y > 300))      # eye and mouth islands stay as modelled
    island = np.zeros_like(face)
    for k in range(1, n + 1):
        c = lab == k
        if k == face_id or c.sum() < 400: continue
        if y[c].mean() > 320 and x[c].mean() > 240: island |= c   # loose hair (bun, ponytail)
    skinlike = ((h > 4) & (h < 38) & (s > 0.18) & (s < 0.62) & (v > 0.42)) | (((h < 22) | (h > 335)) & (s > 0.28) & (v > 0.22))
    core = (x >= 190) & (x <= 322) & (y >= 112) & (y <= 198)   # eyes, nose, upper lip
    hair = face & ~skinlike & (v < 0.55) & ~core
    hair = np.asarray(Image.fromarray(hair.astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(5))) > 127
    hair = (hair & face) | island
    skin = face & ~hair
    reg = (x > 100) & (x < 170) & (y > 455) & (y < 500)
    L = a.mean(2); py, px = np.unravel_index(np.argmin(np.where(reg, L, 9)), L.shape)
    iris = ((x - px) ** 2 + (y - py) ** 2) <= 8.5 ** 2
    return a, dict(hair=hair, skin=skin, iris=iris)

def linear(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)

def mean_luma(a, m):
    l = linear(a); y = 0.2126 * l[..., 0] + 0.7152 * l[..., 1] + 0.0722 * l[..., 2]
    return round(float(y[m].mean()), 5) if m.any() else 0.0

def weighted_luma(rgba):
    # hair cards, brows and lashes are faint strands: weight each texel by its opacity
    l = linear(rgba[..., :3]); y = 0.2126 * l[..., 0] + 0.7152 * l[..., 1] + 0.0722 * l[..., 2]
    return round(float((y * rgba[..., 3]).sum() / max(float(rgba[..., 3].sum()), 1e-6)), 5)

def mean_rgb(a, m):
    return [round(float(c), 5) for c in linear(a)[m].mean(0)] if m.any() else [0.0, 0.0, 0.0]

def majority(masks, radius=3):
    # Recolouring needs whole garment panels: a 7x7 majority vote removes isolated misclassified grain
    # (the linen pass above keeps its own masks; only the runtime region masks are smoothed).
    keys = list(masks)
    none = ~np.any(np.stack([masks[k] for k in keys]), 0)
    votes = [np.asarray(Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.BoxBlur(radius)), np.float32) for m in [none] + [masks[k] for k in keys]]
    win = np.argmax(np.stack(votes), 0)
    return {k: win == i + 1 for i, k in enumerate(keys)}

def write_regions(out, kind, body, body_masks, head_png, cards_png):
    body_masks = majority(body_masks)
    head, hm = head_regions(head_png)
    cards = np.asarray(Image.open(cards_png).convert('RGBA'), np.float32) / 255
    rgba = np.stack([body_masks[k] for k in ('top', 'bottom', 'under', 'skin')], 2).astype(np.uint8) * 255
    Image.fromarray(rgba, 'RGBA').save(os.path.join(out, 'higher-self-%s-body-regions.png' % kind), optimize=True)
    rgb = np.stack([hm[k] for k in ('hair', 'skin', 'iris')], 2).astype(np.uint8) * 255
    Image.fromarray(rgb, 'RGB').save(os.path.join(out, 'higher-self-%s-head-regions.png' % kind), optimize=True)
    stats = {'version': 1,
             'body': {k: mean_luma(body, body_masks[k]) for k in ('top', 'bottom', 'under')},
             'bodySkin': mean_rgb(body, body_masks['skin']),
             'head': {'hair': mean_luma(head, hm['hair']), 'iris': mean_luma(head, hm['iris']), 'cards': weighted_luma(cards)},
             'headSkin': mean_rgb(head, hm['skin'])}
    with open(os.path.join(out, 'higher-self-%s-regions.json' % kind), 'w') as f: json.dump(stats, f, sort_keys=True)
    print('wrote regions', kind)

if __name__ == '__main__':
    m, f, out = sys.argv[1:4]
    heads = sys.argv[5:9] if len(sys.argv) >= 9 and sys.argv[4] == '--regions' else None
    os.makedirs(out, exist_ok=True)
    for kind, name, fn, src in (('masculine', 'higher-self-masculine-linen.png', masculine, m), ('feminine', 'higher-self-feminine-linen.png', feminine, f)):
        body = fn(src)
        Image.fromarray((body * 255 + 0.5).astype(np.uint8)).save(os.path.join(out, name), optimize=True)
        print('wrote', name)
        if heads: write_regions(out, kind, body, fn.regions, *((heads[0], heads[2]) if kind == 'masculine' else (heads[1], heads[3])))
