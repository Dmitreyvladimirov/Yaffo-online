"""Draws the view of the district from above: roofs, streets, parks and tree crowns.
Everything is computed from data/buildings.json and data/world.json; no aerial photograph is used.
usage: roofs.py <site folder>   (coast.json next to this script is the OpenStreetMap coastline)
   writes img/map/air.webp and air-s.webp"""
import json, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

site = sys.argv[1]
world = json.load(open(site + '/data/world.json'))
houses = json.load(open(site + '/data/buildings.json'))
x0, z0, x1, z1 = world['area']
N = 4096
fx, fz = N / (x1 - x0), N / (z1 - z0)          # pixels per decimetre


def pts(flat):
    return [((flat[i] - x0) * fx, (flat[i + 1] - z0) * fz) for i in range(0, len(flat) - 1, 2)]


def noise(cell, seed):
    r = np.random.default_rng(seed).random((N // cell + 2, N // cell + 2)) * 255
    return np.asarray(Image.fromarray(r.astype('u1')).resize((N, N), Image.BICUBIC), 'f4') / 255 - .5


def rings(key, colour):
    for ring_set in world.get(key, []):
        ring = ring_set[0] if ring_set and isinstance(ring_set[0], list) else ring_set
        if len(ring) >= 6:
            d.polygon(pts(ring), fill=colour)


im = Image.new('RGB', (N, N), (139, 130, 116))
d = ImageDraw.Draw(im)
coast = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'coast.json')))
d.line([((x - x0) * fx, (y - z0) * fz) for x, y in coast[:-2]], fill=(196, 176, 138), width=90, joint='curve')   # the beach
d.polygon([((x - x0) * fx, (y - z0) * fz) for x, y in coast], fill=(58, 112, 122))
for e in world['edges']:
    d.line(pts(e[4]), fill=(104, 104, 106), width=max(3, round(e[3] * fx)), joint='curve')
rings('walk', (164, 157, 145))
rings('side', (164, 157, 145))
rings('parks', (112, 118, 76))
for line in world['tram']:
    d.line(pts(line), fill=(140, 116, 98), width=round(26 * fx))

ROOFS = [(206, 203, 196), (192, 188, 180), (178, 176, 171), (160, 158, 154), (214, 208, 194), (143, 142, 141), (186, 176, 160)]
for b in houses:
    rnd = random.Random(b[0])
    p = pts(b[6])
    if len(p) < 3:
        continue
    old = b[2] and b[2] < 1945
    c = (164, 96, 70) if rnd.random() < (.3 if old else .05) else rnd.choice(ROOFS)
    k = rnd.uniform(.9, 1.06)
    c = tuple(int(v * k) for v in c)
    d.polygon([(x + 2.5, y - 2.5) for x, y in p], fill=(84, 80, 76))      # a short shadow to the north-east
    d.polygon(p, fill=c)
    d.line(p + p[:1], fill=tuple(min(255, int(v * 1.12)) for v in c), width=2)   # parapet
    # seams, patches, hatches: only inside the outline
    xs, ys = [q[0] for q in p], [q[1] for q in p]
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    if w < 10 or h < 10:
        continue
    box = (int(min(xs)), int(min(ys)), int(max(xs)) + 1, int(max(ys)) + 1)
    layer, mask = im.crop(box), Image.new('L', (box[2] - box[0], box[3] - box[1]))
    ImageDraw.Draw(mask).polygon([(x - box[0], y - box[1]) for x, y in p], fill=255)
    ld = ImageDraw.Draw(layer)
    for _ in range(int(min(14, w * h / 260))):
        x, y, s, t = rnd.uniform(0, w), rnd.uniform(0, h), rnd.uniform(3, 11), rnd.uniform(3, 9)
        k = rnd.choice([.8, .88, 1.1, 1.18, .7])
        ld.rectangle((x, y, x + s, y + t), fill=tuple(min(255, int(v * k)) for v in c))
    im.paste(layer, box[:2], mask.filter(ImageFilter.MinFilter(3)))

for i, t in enumerate(world['trees']):
    rnd = random.Random(i)
    x, y = pts(t[:2])[0]
    r = max(2.5, t[3] * fx * rnd.uniform(.85, 1.1))
    g = rnd.uniform(.8, 1.2)
    d.ellipse((x - r, y - r, x + r, y + r), fill=(int(66 * g), int(80 * g), int(46 * g)))
    d.ellipse((x - r * .6, y - r * .1, x + r * .2, y + r * .65), fill=(int(88 * g), int(102 * g), int(58 * g)))

a = np.asarray(im.filter(ImageFilter.GaussianBlur(.7)), 'f4')
a = a * (1 + .16 * noise(64, 1) + .12 * noise(12, 2) + .12 * noise(3, 3))[..., None]
im = Image.fromarray(np.clip(a, 0, 255).astype('u1'))
im.save(site + '/img/map/air.webp', quality=78, method=4)
im.resize((2048, 2048), Image.LANCZOS).save(site + '/img/map/air-s.webp', quality=78, method=4)
print('roofs: drawn', len(houses), 'houses,', len(world['trees']), 'trees')
