#!/usr/bin/env python3
"""MIGRAÇÃO three (MIGRATE.md §4.2): compara migrate/<A>/*.png com migrate/<B>/*.png.
Gera migrate/lado-a-lado-<A>-<B>/<vista>.jpg (antes | depois | diferença) e imprime % de pixels > 8/255 e > 32/255.
Uso: python3 tools/migrate/diff.py r128 r136"""
import sys, os, glob
from PIL import Image, ImageChops
A, B = sys.argv[1], sys.argv[2]
root = os.path.join(os.path.dirname(__file__), '..', '..', 'migrate')
out = os.path.join(root, f'lado-a-lado-{A}-{B}'); os.makedirs(out, exist_ok=True)
rows = []
for fa in sorted(glob.glob(os.path.join(root, A, '*.png'))):
    n = os.path.basename(fa); fb = os.path.join(root, B, n)
    if not os.path.exists(fb): rows.append((n, None, None)); continue
    a = Image.open(fa).convert('RGB'); b = Image.open(fb).convert('RGB').resize(a.size)
    d = ImageChops.difference(a, b).convert('L'); h = d.histogram(); tot = sum(h)
    p8 = 100 * sum(h[9:]) / tot; p32 = 100 * sum(h[33:]) / tot
    dv = d.point(lambda v: min(255, v * 4)).convert('RGB')
    W, H = a.size; g = Image.new('RGB', (W * 3, H)); g.paste(a, (0, 0)); g.paste(b, (W, 0)); g.paste(dv, (W * 2, 0))
    g.resize((W * 3 // 2, H // 2)).save(os.path.join(out, n.replace('.png', '.jpg')), quality=82)
    rows.append((n, p8, p32))
rows.sort(key=lambda r: -(r[1] or 0))
for n, p8, p32 in rows:
    print(f'{n:34s} ' + ('FALTA' if p8 is None else f'{p8:6.2f}% >8   {p32:6.2f}% >32'))
