"""Tileable textures by toroidal image quilting (Efros & Freeman): patches of the original picture, cut along least-visible seams, wrapping at the edges.
Usage: uv run --with pillow --with numpy --with scipy python packages/web/tools/quilt.py <original.png> <out.png> <seed> [snow]
The ground in assets/Terrain/ was made from assets/Terrain/original/ with seed 7 (`snow` for mountains: no patch of the snowfield, so no one peak repeats).
Run art.py afterwards to rebuild the textures."""
import sys, numpy as np
from PIL import Image
from scipy.signal import fftconvolve
from scipy.ndimage import gaussian_filter
src, dst, seed = sys.argv[1], sys.argv[2], int(sys.argv[3]); snow = len(sys.argv) > 4
S, n, V = 896, 8, 40; B = S // n; P = B + V; TOL = 0.15
rng = np.random.default_rng(seed)
ex = np.asarray(Image.open(src).convert('RGB').resize((S, S), Image.LANCZOS)).astype(np.float64)
low = gaussian_filter(ex, (S / 8, S / 8, 0), mode='reflect'); ex = ex - 0.85 * (low - low.mean((0, 1)))   # even out the light across the picture
E = ex.shape[0]
out = np.zeros((S, S, 3)); filled = np.zeros((S, S), bool)
corr = lambda x, k: fftconvolve(x, k[::-1, ::-1], mode='valid')
ex2 = (ex ** 2).sum(2)
# Patches allowed: with `snow`, none that holds more than a little of the bright snowfield.
allow = np.ones((E - P + 1, E - P + 1), bool)
if snow: allow = corr((ex.mean(2) > 190).astype(float), np.ones((P, P))) / P / P < 0.02
at = {}
def cut(e):  # least-cost path top to bottom through e (rows × cols); returns column per row
    c = e.copy()
    for y in range(1, len(c)):
        l = np.r_[np.inf, c[y - 1, :-1]]; r = np.r_[c[y - 1, 1:], np.inf]; c[y] += np.minimum(np.minimum(l, r), c[y - 1])
    path = [int(np.argmin(c[-1]))]
    for y in range(len(c) - 2, -1, -1):
        x = path[-1]; lo, hi = max(0, x - 1), min(c.shape[1], x + 2); path.append(lo + int(np.argmin(c[y, lo:hi])))
    return path[::-1]
for bi in range(n):
    for bj in range(n):
        ys = (np.arange(P) + bi * B) % S; xs = (np.arange(P) + bj * B) % S
        T = out[np.ix_(ys, xs)]; M = filled[np.ix_(ys, xs)].astype(float)
        if M.sum() == 0: ok0 = np.argwhere(allow); u, v = ok0[rng.integers(len(ok0))]
        else:
            err = corr(ex2, M) - 2 * sum(corr(ex[..., k], M * T[..., k]) for k in range(3))
            # No patch may simply carry on its neighbour's piece of the picture: that copies large parts whole.
            bad = ~allow
            for (a, b), (du, dv) in (((bi, bj - 1), (0, B)), ((bi - 1, bj), (B, 0))):
                if (a, b) in at: pu, pv = at[a, b][0] + du, at[a, b][1] + dv; bad[max(0, pu - B // 2):pu + B // 2, max(0, pv - B // 2):pv + B // 2] = True
            err = np.where(bad, np.inf, err)
            c0 = (M * (T ** 2).sum(2)).sum(); ok = np.argwhere(err <= err.min() + TOL * max(err.min() + c0, 0) + 1e-6 * c0)
            u, v = ok[rng.integers(len(ok))]
        at[bi, bj] = (u, v); C = ex[u:u + P, v:v + P]; e = ((C - T) ** 2).sum(2); new = np.ones((P, P))
        if M[:, :V].all():   # left
            for y, x in enumerate(cut(e[:, :V])): new[y, :x] = 0
        if M[:, -V:].all():  # right (wraps onto the first column)
            for y, x in enumerate(cut(e[:, -V:])): new[y, P - V + x + 1:] = 0
        if M[:V, :].all():   # top
            for x, y in enumerate(cut(e[:V, :].T)): new[:y, x] = 0
        if M[-V:, :].all():  # bottom (wraps onto the first row)
            for x, y in enumerate(cut(e[-V:, :].T)): new[P - V + y + 1:, x] = 0
        new = np.where(M > 0, gaussian_filter(new, 1.2), 1)
        out[np.ix_(ys, xs)] = new[..., None] * C + (1 - new[..., None]) * T
        filled[np.ix_(ys, xs)] = True
Image.fromarray(out.clip(0, 255).round().astype(np.uint8)).save(dst)
