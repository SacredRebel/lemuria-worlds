"""Pictures for one Lemuria person, from the pinned Rocketbox originals (MIT). Run with python3 -I.

Makes web-sized colour and normal pictures, and a mask picture that fits glTF's roughness slot:
  G roughness. On the head: R skin, B hair. On the body: R skin, B 1 = top, 0.5 = shoes, 0 = trousers or skirt.
Skin, hair and clothes are told apart by colour, guided by which bone each part of the picture belongs to.
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

work, body_c, body_n, head_c, head_n = sys.argv[1:6]
opacity = sys.argv[6] or None                                    # shaved heads have no hair cards
geo = json.load(open(work + '/geometry.json'))
S = 1024

def load(path, size, mode='RGB'):
    im = Image.open(path).convert(mode)
    return im if im.size == (size, size) else im.resize((size, size), Image.LANCZOS)
def lin(c):
    c = np.asarray(c, dtype=np.float32) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def lab(im):
    m = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]], np.float32) / np.array([[.9505], [1], [1.089]], np.float32)
    x = np.maximum(lin(im) @ m.T, 0); f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, r):
    return np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
def paint(tris, value):
    """Paints value(triangle) over each triangle's place in the picture; places nobody uses stay 0."""
    im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im)
    for t in tris:
        v = value(t)
        if v:
            d.polygon([(t['uv'][k] * S, t['uv'][k + 1] * S) for k in (0, 2, 4)], fill=int(v), outline=int(v))
    return np.asarray(im)
def save(a, name, size=S, q=90, sub=0):
    im = a if isinstance(a, Image.Image) else Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255 + .5))
    if im.size[0] != size: im = im.resize((size, size), Image.LANCZOS)
    im.save(work + '/' + name, quality=q, subsampling=sub, optimize=True) if name.endswith('.jpg') else im.save(work + '/' + name, optimize=True)
    return im
def mean(im, w):
    s = float(w.sum()); return [round(float(x), 4) for x in ((lin(im) * w[..., None]).sum((0, 1)) / s if s > 50 else np.array([.18] * 3))]
def level(im): return np.asarray(im.convert('L'), np.float32) / 255

# ---- body ----
B = load(body_c, S); L = lab(B); lum = level(B); detail = lum - blur(lum, 6)
HAND = lambda b: 'Hand' in b
FEET = lambda b: b.endswith(('Foot', 'ToeBase'))
LEGS = lambda b: b.endswith(('UpLeg', 'Leg')) or b == 'Hips'
kind = paint(geo['body'], lambda t: 40 if HAND(t['b']) else 80 if FEET(t['b']) else 120 if LEGS(t['b']) else 160 if t['b'].endswith(('Arm', 'ForeArm')) or t['b'] in ('Neck', 'Head') else 200)
H = load(head_c, S); HL = lab(H); eye = geo['eye']
def face(t):
    x, y, z = t['p']
    front = z > eye[2] - .035
    if front and eye[1] - .075 < y < eye[1] - .012 and abs(x) < .055: return 40        # cheeks and nose: always skin
    if t['b'].startswith('Bip01 ') or (y < eye[1] + .035 and front): return 80          # the rest of the face
    if y < eye[1] - .09: return 120                                                     # neck
    return 200                                                                          # scalp and sides: hair, or skin where bare
where = paint(geo['head'], face)
# The hands say what this person's skin looks like; gloves or a wrong guess fall back to the cheeks.
cheek = np.median(HL[where == 40], 0); hand = np.median(L[kind == 40], 0) if (kind == 40).any() else cheek
if np.hypot(*(hand - cheek)[1:]) > 16: hand = cheek
def like(l, ref, tight):
    d = l - ref; return np.sqrt((d[..., 1] / 8) ** 2 + (d[..., 2] / 9) ** 2 + (d[..., 0] / 26) ** 2) * tight
tight = np.select([kind == 40, kind == 160, kind == 80, kind == 120, kind == 200], [.35, 1, 1.15, 1.15, 1.3], 2)
skin = 1 - smooth(like(L, hand, tight), 1.0, 1.7)
skin = blur(np.asarray(Image.fromarray(np.uint8(skin * 255)).filter(ImageFilter.MedianFilter(9)), np.float32) / 255, 1.2)
top = np.select([(kind == 160) | (kind == 200) | (kind == 40), kind == 80, kind == 120], [1, .5, 0], .5).astype(np.float32)
# Hips carry both the hem of a top and the waist of the trousers: follow the colour of whichever is nearer.
cloth = skin < .3; hips = paint(geo['body'], lambda t: 255 if t['b'] == 'Hips' else 0) > 0
upper = cloth & (kind == 200); lower = cloth & (kind == 120) & ~hips
if upper.any() and lower.any():
    a, b = np.median(L[upper], 0), np.median(L[lower], 0)
    near = np.linalg.norm(L - a, axis=-1) < np.linalg.norm(L - b, axis=-1); top = np.where(hips & near, 1, top)
top = blur(top, 2)
rough = np.where(kind == 80, .55, .86) - detail * .5; rough = rough * (1 - skin) + (.54 - detail * .4) * skin
save(B, 'body.jpg', q=88); save(load(body_n, S), 'body_normal.jpg', q=90)
bodymask = save(np.stack([skin, np.clip(rough, .2, 1), top], -1), 'body_mask.jpg', q=88)
used = kind > 0; notskin = (1 - skin) * used
means = {'skinBody': mean(B, skin * used), 'top': mean(B, notskin * (top > .9)), 'bottom': mean(B, notskin * (top < .1))}

# ---- head ----
hlum = level(H); hdetail = hlum - blur(hlum, 5); d = like(HL, cheek, 1)
pale = len(sys.argv) > 7 and sys.argv[7] == 'pale'                                      # blonde and grey hair is close to skin: look harder
yy, xx = np.mgrid[0:S, 0:S] / S; mouth = (yy > .62) & (xx < .17) | (yy > .82) & (xx < .36)   # every head keeps its mouth and eyes in this corner
flood = Image.fromarray(np.uint8(where > 0) * 255).copy(); cheeks = np.argwhere((where == 40) & ~mouth); nose = cheeks[np.linalg.norm(cheeks - cheeks.mean(0), axis=1).argmin()]
ImageDraw.floodfill(flood, (int(nose[1]), int(nose[0])), 128)                          # the face, and all that is one piece with it
if (np.asarray(flood)[(where == 40) & ~mouth] == 128).mean() < .9: raise SystemExit('The face is not one piece; hair cannot be told from skin')
strand = (where > 0) & (np.asarray(flood) == 255) & ~mouth & (d > .5)                           # loose hair (a tail or a bun) on its own patch
hair = np.maximum(smooth(d, *((.45, .85) if pale else (1.1, 1.9))) * (where == 200), 0)
if pale:                                                                               # hair is streaky, skin is smooth
    hair = np.maximum(hair, smooth(blur(np.abs(hdetail) * 8, 8), .10, .2) * (where == 200))
hair = blur(np.asarray(Image.fromarray(np.uint8(hair * 255)).filter(ImageFilter.MedianFilter(7)), np.float32) / 255, 11 if pale else 2.5)   # a soft hairline
hair = np.where(mouth, 0, np.maximum(hair, strand))
isface = ~mouth & ((where == 40) | (where == 80) | (where == 120) | (where == 200))
hskin = np.where(isface, 1 - hair, 0) * (1 - paint(geo['eyes'], lambda t: 255) / 255.)
redder = smooth(HL[..., 1] - cheek[1], 5, 14) * (where == 80)                           # lips
shine = blur(paint(geo['head'], lambda t: 255 if t['p'][2] > eye[2] + .012 and abs(t['p'][0]) < .03 else 0) / 255., 14)
hr = (.56 - .1 * shine - .1 * redder - hdetail * .7) * (1 - hair) + (.5 - hdetail * .4) * hair
save(load(head_c, 2048), 'head.jpg', 2048, 84, 2); save(load(head_n, S), 'head_normal.jpg', q=92)
headmask = save(np.stack([blur(hskin, 1), np.clip(hr, .2, 1), hair], -1), 'head_mask.jpg', q=88)
O = load(opacity, S, 'RGBA') if opacity else Image.new('RGBA', (S, S)); oa = np.asarray(O, np.float32)[..., 3] / 255
means |= {'skin': mean(H, hskin * (where <= 80) * (where > 0)), 'hair': mean(H, hair) if hair.sum() > 4000 else mean(O.convert('RGB'), oa * (oa > .5)), 'cards': mean(O.convert('RGB'), oa * (oa > .5)), 'scalp': round(float(hair.sum() / max(1, (where == 200).sum())), 3)}
if opacity: save(O, 'hair.png')
if opacity: save(O, 'hair_small.png', 256)

# ---- one sheet for the middle and far bodies: body, head, hair cards on a hair-coloured ground ----
sheet = Image.new('RGB', (S, S)); mask = Image.new('RGB', (S, S), (0, 150, 255)); h = S // 2
ground = tuple(int(round(255 * (12.92 * c if c <= .0031308 else 1.055 * c ** (1 / 2.4) - .055))) for c in means['cards'])
cards = Image.new('RGB', (S, S), ground); cards.paste(O.convert('RGB'), mask=O.getchannel('A'))
for im, m, xy in ((B, bodymask, (0, 0)), (H, headmask, (h, 0)), (cards, None, (0, h))):
    sheet.paste(im.resize((h, h), Image.LANCZOS), xy)
    if m: mask.paste(m.resize((h, h), Image.LANCZOS), xy)
save(sheet, 'sheet.jpg', q=86); save(mask, 'sheet_mask.jpg', q=86)
json.dump(means, open(work + '/mean.json', 'w'))
# ---- the same four pictures at the size they were drawn, as plain RGBA for the encoder ----
for path, name in ((body_c, 'body'), (body_n, 'body_normal'), (head_c, 'head'), (head_n, 'head_normal')):
    open(work + '/' + name + '.rgba', 'wb').write(load(path, 2048, 'RGBA').tobytes())
