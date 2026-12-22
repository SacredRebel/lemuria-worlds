"""find_contours for build_oak_v34.py: marching squares with linear interpolation, numpy only.

Same lines as scikit-image's (low values to the left, closed loops repeat their first point) for the smooth fields the
Oak source draws. Kept beside the source so that file stays byte for byte the one published in black-mountain-spatial.
"""
from collections import deque

import numpy as np

# Cell corners in order (r, c), (r, c+1), (r+1, c), (r+1, c+1) as bits 1, 2, 4, 8; each case lists (from, to) sides.
_CASES = {1: [("t", "l")], 2: [("r", "t")], 3: [("r", "l")], 4: [("l", "b")], 5: [("t", "b")], 6: [("r", "t"), ("l", "b")],
          7: [("r", "b")], 8: [("b", "r")], 9: [("t", "l"), ("b", "r")], 10: [("b", "t")], 11: [("b", "l")],
          12: [("l", "r")], 13: [("t", "r")], 14: [("l", "t")]}


def find_contours(field, level):
    F = np.asarray(field, float) - level
    up = F > 0
    code = up[:-1, :-1] * 1 + up[:-1, 1:] * 2 + up[1:, :-1] * 4 + up[1:, 1:] * 8

    def point(key):
        kind, r, c = key
        r2, c2 = (r, c + 1) if kind == "h" else (r + 1, c)
        a, b = F[r, c], F[r2, c2]
        t = a / (a - b)
        return (r + t * (r2 - r), c + t * (c2 - c))

    # Join the segments in raster order as scikit-image does, so every line also starts at the same point.
    lines, starts, ends, n = {}, {}, {}, 0
    for r, c in zip(*np.nonzero((code > 0) & (code < 15))):
        side = {"t": ("h", r, c), "b": ("h", r + 1, c), "l": ("v", r, c), "r": ("v", r, c + 1)}
        for a, b in _CASES[int(code[r, c])]:
            a, b = side[a], side[b]
            tail, tn = starts.pop(b, (None, None))
            head, hn = ends.pop(a, (None, None))
            if tail is None and head is None:
                lines[n] = q = deque((a, b)); starts[a] = (q, n); ends[b] = (q, n); n += 1
            elif head is None:
                tail.appendleft(a); starts[a] = (tail, tn)
            elif tail is None:
                head.append(b); ends[b] = (head, hn)
            elif tail is head:
                head.append(b)
            elif tn > hn:
                head.extend(tail); lines.pop(tn); starts[head[0]] = (head, hn); ends[head[-1]] = (head, hn)
            else:
                tail.extendleft(reversed(head)); starts.pop(head[0], None); lines.pop(hn, None)
                starts[tail[0]] = (tail, tn); ends[tail[-1]] = (tail, tn)
    return [np.array([point(k) for k in q]) for _, q in sorted(lines.items())]
