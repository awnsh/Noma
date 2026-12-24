"""Repaints the glass corner as matte aluminum. Run from `Noma Website/`:
    python design/originals/make-aluminum-corner.py [preview-folder]
Reads the glass originals beside this file. With a folder, writes only previews there."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

SRC, OUT = Path(__file__).parent, Path('public/media')
W, H = 2326, 776
# Lines across the cut, as (distance from the right edge at y=0, change per row).
OUTER = (117.0, 0.99)
FIN = {
    #        where the bright edge ends, bevel colour,   rim,             groove,        lip
    'dark':  dict(inner=(182.0, 1.016), base=(62, 65, 66), rim=(96, 99, 103), groove=(13, 14, 15), lip=(88, 91, 95)),
    'light': dict(inner=(176.7, 1.060), base=(157, 160, 164), rim=(206, 210, 214), groove=(66, 69, 73), lip=(188, 192, 197)),
}
GROOVE_Y = (17, 131)  # rows where the groove starts and stops

def load(name):
    return np.asarray(Image.open(SRC / name).convert('RGBA')).astype(np.float64)

def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def blur(a, r):
    n = int(np.ceil(r * 3))
    k = np.exp(-(np.arange(-n, n + 1) / r) ** 2 / 2); k /= k.sum()
    for ax in (0, 1):
        pad = [(n, n) if i == ax else (0, 0) for i in (0, 1)]
        q = np.moveaxis(np.pad(a, pad, 'edge'), ax, 0)
        a = np.moveaxis(sum(w * q[i:i + a.shape[ax]] for i, w in enumerate(k)), 0, ax)
    return a

def strip(img, alpha, fin):
    """New colour and how much of it to use, for each pixel."""
    p = FIN[fin]
    y, x = np.mgrid[0:H, 0:W].astype(np.float64)
    r = W - 1 - x
    c = np.sqrt(0.5)
    d_in = (p['inner'][0] - p['inner'][1] * y - r) * c   # px past the bright edge
    d_out = (r - (OUTER[0] - OUTER[1] * y)) * c          # px to the outline
    use = ramp(d_in, -3.2, -1.2) * (y < 178) * (r < 200)
    across = np.clip(d_in / np.maximum(d_in + d_out, 1), 0, 1)
    along = np.clip(y / 175, 0, 1)
    # A flat plane under one soft light: only a slight change across and along it.
    shade = 1.06 - 0.09 * across - 0.07 * along
    # The case's own grain: same strength as the bare metal beside the N.
    m = img[..., :3].mean(2)
    patch = (m - blur(m, 4))[62:108, W - 158:W - 128]
    amp = float(np.clip(1.48 * np.median(np.abs(patch - np.median(patch))), 0.5, 1.0))
    rng = np.random.default_rng(65)
    n = blur(rng.normal(size=(H, W)), 0.8); n *= amp / n.std()
    s = blur(rng.normal(size=(H, W)), 9); s *= 0.8 / s.std()
    col = np.array(p['base'])[None, None] * shade[..., None] + (n + s)[..., None]
    # Fine machined rim where the bevel meets the outline.
    a = blur((alpha > 128).astype(float), 1.3)
    k = (1 - ramp(a, 0.55, 0.97)) * 0.7
    col = col * (1 - k[..., None]) + np.array(p['rim']) * k[..., None]
    # The hairline groove, halfway across.
    mid = ((p['inner'][0] + OUTER[0]) / 2, (p['inner'][1] + OUTER[1]) / 2)
    d = (mid[0] - mid[1] * y - r) * c
    ends = ramp(y, GROOVE_Y[0] - 1, GROOVE_Y[0] + 1) * (1 - ramp(y, GROOVE_Y[1] - 1, GROOVE_Y[1] + 1))
    lip = np.exp(-((d - 2.4) / 0.8) ** 2) * ends * 0.55
    core = (1 - ramp(np.abs(d), 0.7, 1.8)) * ends
    for w, q in ((lip, p['lip']), (core, p['groove'])):
        col = col * (1 - w[..., None]) + np.array(q) * w[..., None]
    return np.clip(col, 0, 255), use, amp

def paint(img, alpha, fin, onto_black=False):
    col, use, amp = strip(img, alpha, fin)
    w = use * (alpha / 255 if onto_black else alpha > 0)
    out = img.copy()
    out[..., :3] = img[..., :3] * (1 - w[..., None]) + col * w[..., None]
    return out, w, amp

def pic(a, mode='RGBA'):
    return Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)).convert(mode)

def main():
    dark, light = load('noma-site-board-dark.webp'), load('noma-site-board-light.webp')
    tuned = load('noma-site-board-dark-tuned.webp')
    alpha = dark[..., 3]
    nd, w, ad = paint(dark, alpha, 'dark')
    nl, _, al = paint(light, alpha, 'light')
    print('grain', round(ad, 2), round(al, 2))
    if len(sys.argv) > 1:
        s = Image.new('RGB', (1500, 1500))
        for i, a in enumerate((dark, nd, light, nl)):
            b = Image.new('RGBA', (W, H), (150, 165, 185, 255)); b.alpha_composite(pic(a))
            s.paste(b.convert('RGB').crop((W - 250, 0, W, 250)).resize((750, 750), 3), (i % 2 * 750, i // 2 * 750))
        s.save(Path(sys.argv[1]) / 'bevel.png')
        return
    nt, _, _ = paint(tuned, alpha, 'dark', onto_black=True)
    save = lambda im, name: im.save(OUT / name, quality=94, method=6, alpha_quality=100)
    for fin, a, mode in (('dark', nd, 'RGBA'), ('light', nl, 'RGBA'), ('dark-tuned', nt, 'RGB')):
        full = pic(a, mode)
        save(full, f'noma-site-board-{fin}.webp')
        for size in ('md',) if fin == 'dark-tuned' else ('md', 'sm'):
            # Only the strip is swapped, so every key and the outline stay as they were.
            small = load(f'noma-site-board-{fin}-{size}.webp')
            wh = (small.shape[1], small.shape[0])
            m = np.asarray(Image.fromarray(w.astype(np.float32)).resize(wh, 3)).clip(0, 1)[..., None]
            m[m < 0.02] = 0
            small[..., :3] = small[..., :3] * (1 - m) + np.asarray(full.convert('RGBA').resize(wh, 3))[..., :3] * m
            save(pic(small, mode), f'noma-site-board-{fin}-{size}.webp')
    corner = load('noma-corner-board.webp')
    cw = w[:, W - 1200:, None]
    corner[..., :3] = corner[..., :3] * (1 - cw) + nd[:, W - 1200:, :3] * cw
    save(pic(corner), 'noma-corner-board.webp')
    # The link preview holds the same board, smaller, on black: find it, then swap in the strip.
    og = np.asarray(Image.open(SRC / 'og-image.png').convert('RGB')).astype(np.float64)
    best = None
    for ww in range(1060, 1072):
        hh = round(ww * H / W)
        im = np.asarray(pic(dark).resize((ww, hh), 3)).astype(np.float64)
        q = im[..., :3] * im[..., 3:] / 255
        for px in range(62, 73):
            for py in range(202, 213):
                e = np.abs(og[py + 10:py + hh - 10:3, px + 10:px + ww - 10:3] - q[10:hh - 10:3, 10:ww - 10:3]).mean()
                if best is None or e < best[0]: best = (e, ww, hh, px, py)
    e, ww, hh, px, py = best
    print('preview board at', best)
    im = np.asarray(pic(nd).resize((ww, hh), 3)).astype(np.float64)
    m = np.asarray(Image.fromarray((w * alpha / 255).astype(np.float32)).resize((ww, hh), 3)).clip(0, 1)[..., None]
    reg = og[py:py + hh, px:px + ww]
    reg[:] = reg * (1 - m) + im[..., :3] * m
    pic(og, 'RGB').save('public/og-image.png', optimize=True)

main()
