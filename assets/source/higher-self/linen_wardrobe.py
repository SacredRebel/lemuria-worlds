#!/usr/bin/env python3
"""Higher Self linen wardrobe texture pass (editable source).

Recolours the licensed Microsoft Rocketbox (MIT) body textures into natural linen tones while
preserving the original fold shading, seams and skin. Deterministic: same inputs give the same PNG.

usage: python3 -I linen_wardrobe.py <m006_body_color.png> <f007_body_color.png> <out_dir>
This changes colour and surface weave only; garment geometry and cut remain the stock meshes.
"""
import sys, os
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
    return recolour(a, [
        (robe, (0.74, 0.70, 0.61), 0.6),      # ivory linen wrap jacket
        (trousers, (0.52, 0.55, 0.45), 0.55),   # sage-washed linen trousers
        (under, (0.78, 0.75, 0.68), 0.45),      # undyed linen camisole
        (boots, (0.45, 0.33, 0.24), 0.45),     # vegetable-tanned leather
    ], 7)

if __name__ == '__main__':
    m, f, out = sys.argv[1:4]
    os.makedirs(out, exist_ok=True)
    for name, fn, src in (('higher-self-masculine-linen.png', masculine, m), ('higher-self-feminine-linen.png', feminine, f)):
        Image.fromarray((fn(src) * 255 + 0.5).astype(np.uint8)).save(os.path.join(out, name), optimize=True)
        print('wrote', name)
