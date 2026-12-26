"""Rooms: boxes round every roofed stretch of floor, found by looking up from the walk grid. The game dims daylight inside
them and lights their lamps; nobody has to list rooms by hand, so a new building is lit right by itself."""
import numpy as np
from scipy.ndimage import binary_closing
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import grid


def find(parts, C, frame, least=36):
    x0, z0, nx, nz = frame; V, T, n = [], [], 0
    for p, *w in parts: v, t = grid.triangles(p, *w); V.append(v); T.append(t + n); n += len(v)
    tree = BVHTree.FromPolygons(np.vstack(V).tolist(), np.vstack(T).tolist(), all_triangles=True); up = Vector((0, 1, 0)); R = {}
    for (j, i), fs in C.items():
        if (i + j) % 2: continue  # every other cell is enough to find a roof
        for y, _ in fs:
            h = tree.ray_cast(Vector((x0 + (i + .5) * .5 + .017, y + .6, z0 + (j + .5) * .5 + .013)), up, 24)
            if h[0] is not None: R[(j // 2, i // 2, int(round(y / 1.0)))] = (y, h[0].y)
    rooms = []; level = sorted({k[2] for k in R})
    for L in level:
        M = np.zeros((nz // 2 + 1, nx // 2 + 1), bool); H = np.zeros(M.shape); Y = np.zeros(M.shape)
        for (j, i, l), (y, h) in R.items():
            if l == L: M[j, i] = True; H[j, i] = h; Y[j, i] = y
        G = binary_closing(M, np.ones((5, 5)), border_value=0) & ~M; q = np.argwhere(M); [H.__setitem__((j, i), H[tuple(q[np.abs(q - (j, i)).sum(1).argmin()])]) or Y.__setitem__((j, i), Y[tuple(q[np.abs(q - (j, i)).sum(1).argmin()])]) for j, i in np.argwhere(G)]; M |= G
        while True:  # the largest full rectangle, again and again
            best = (0,); run = np.zeros(M.shape[1], int)
            for j in range(M.shape[0]):
                run = np.where(M[j], run + 1, 0)
                if not run.any(): continue
                st = []
                for i in range(len(run) + 1):
                    h = run[i] if i < len(run) else 0; s = i
                    while st and st[-1][1] >= h:
                        s, k = st.pop(); a = k * (i - s)
                        if a > best[0]: best = (a, j - k + 1, s, k, i - s)
                    if h: st.append((s, h))
            if best[0] < least: break
            _, j, i, k, w = best; hh = H[j:j + k, i:i + w]; yy = Y[j:j + k, i:i + w]; M[j:j + k, i:i + w] = False; rooms.append([round(float(q), 2) for q in (x0 + i - .9, yy.min() - .4, z0 + j - .9, x0 + i + w + .9, np.percentile(hh, 80) + .4, z0 + j + k + .9)])
    return rooms
