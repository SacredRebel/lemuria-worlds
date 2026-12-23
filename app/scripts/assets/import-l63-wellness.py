"""Recovers four recorded L63 wellness concepts as walkable building sources for the resort (assets/source/l66/l63-wellness.json).

Runs the L63 lane's own code (SacredRebel/black-mountain-spatial docs/master-plan/l63: concepts_l63.py, plan_l63.py) and
writes what it draws: rooms, walls with their openings, roofs, columns and pools. NOTHING IS REDRAWN. Only the change of
frame, the split of vaults into flat strips and the finished floor of +0.30 m are added here. Furniture is not part of the
L63 record (it names pieces, it does not place them), so it is designed in resort-design.mjs and labelled as new.
Usage: python3 scripts/assets/import-l63-wellness.py <black-mountain-spatial checkout> [--check]
"""
import hashlib, json, math, subprocess, sys
from pathlib import Path

ROOT = Path(sys.argv[1]).resolve(); LANE = ROOT / "docs/master-plan/l63"; sys.path.insert(0, str(LANE)); sys.dont_write_bytecode = True
from kit_l63 import PHI, reg_poly, offset_convex, ccw, point_in  # noqa: E402
from plan_l63 import Design, plan_data  # noqa: E402
import concepts_l63 as CO  # noqa: E402

FLOOR = .30
MAT = {"rammed_earth": "rammed_earth", "lime": "plaster", "cob": "plaster", "cedar": "timber_light", "zinc": "roof_metal", "sedum": "roof_sod", "glulam": "timber", "bronze": "bronze",
       "limestone": "limestone", "travertine": "limestone", "oak_floor": "timber_light", "meadow": "chaparral", "gravel": "fieldstone", "glass": "glass"}
W = lambda x, y, z=0.: [round(float(x), 4), round(float(z) + FLOOR, 4), round(float(-y), 4)]
# The wall finish each concept's own text gives (`exterior`), and the use of each room.
FINISH = {"L63-WR-01": "rammed_earth", "L63-WR-02": "cedar", "L63-WR-05": "cob", "L63-WR-06": "cedar"}
USE = {"WARM": "bath", "TEMP": "bath", "COOL": "bath", "CH1": "bath", "CH2": "bath", "REST": "living", "HALL": "gallery", "CHG": "bath", "SAU": "bath", "LNG": "living"}


def inscribed(poly, step=.25):
    P = [(x, -y) for x, y in poly]
    if len(P) == 4 and all(abs(a[0] - b[0]) < 1e-6 or abs(a[1] - b[1]) < 1e-6 for a, b in zip(P, P[1:] + P[:1])): return dict(x0=round(min(p[0] for p in P), 3), x1=round(max(p[0] for p in P), 3), z0=round(min(p[1] for p in P), 3), z1=round(max(p[1] for p in P), 3))
    x0, x1 = min(p[0] for p in P), max(p[0] for p in P); z0, z1 = min(p[1] for p in P), max(p[1] for p in P)
    xs = [x0 + step * i for i in range(int((x1 - x0) / step) + 1)]; zs = [z0 + step * i for i in range(int((z1 - z0) / step) + 1)]
    ok = [[point_in((x + 1e-6, z + 1e-6), P) for x in xs] for z in zs]; best = (0, None)
    for a in range(len(zs)):
        row = [True] * len(xs)
        for b in range(a, len(zs)):
            row = [r and o for r, o in zip(row, ok[b])]; run = 0
            for j, r in enumerate(row):
                run = run + 1 if r else 0
                s = (run - 1) * (b - a)
                if run > 1 and s > best[0]: best = (s, (xs[j - run + 1], xs[j], zs[a], zs[b]))
    x0, x1, z0, z1 = best[1]; m = .3 if min(x1 - x0, z1 - z0) > 1.4 else .1
    return dict(x0=round(x0 + m, 3), x1=round(x1 - m, 3), z0=round(z0 + m, 3), z1=round(z1 - m, 3))


def export(aid):
    c = next(c for c in CO.REG if c["aid"] == aid); D = Design(aid, c["name"], c["category"]); c["build"](D)
    ext = FINISH[aid]; PD = plan_data(D); assert not PD.get("unplaced_links"), PD["unplaced_links"]
    walls = [dict(p=W(*w["p"])[::2], q=W(*w["q"])[::2], t=w["t"], y0=round(w["z0"] + FLOOR, 3), y1=round(w["z1"] + FLOOR, 3), exterior=w["ext"], mat=MAT[ext if w["ext"] else "lime"], inner="plaster", rooms=w["rooms"],
                  openings=[dict(kind=o["kind"], s0=round(float(o["s0"]), 3), s1=round(float(o["s1"]), 3), sill=round(float(o["sill"]), 3), head=round(float(o["head"]), 3), **({"link": list(o["link"])} if "link" in o else {})) for o in sorted(w["openings"], key=lambda o: o["s0"])])
             for w in PD["walls"]]
    roofs, sheets = [], []
    for rf in D.roofs:
        if rf["kind"] == "facets": roofs.append(dict(kind="facets", mat=MAT[rf["m"]], t=rf.get("t", .3), facets=[[W(*p) for p in f] for f in rf["facets"]]))
        elif rf["kind"] == "slab": roofs.append(dict(kind="facets", mat=MAT[rf["m"]], t=rf.get("t", .3), facets=[[W(x, y, rf["z"]) for x, y in ccw(rf["poly"])]]))
        elif rf["kind"] == "vault":
            n, half, arc = 10, rf["W"] / 2, []
            for i in range(n + 1):
                a = math.pi * i / n; arc.append((-half * math.cos(a), rf["rise"] * math.sin(a)))
            fs = [[W(rf["cx"] - rf["L"] / 2, rf["cy"] + a[0], rf["z0"] + a[1] + rf["t"]), W(rf["cx"] + rf["L"] / 2, rf["cy"] + a[0], rf["z0"] + a[1] + rf["t"]), W(rf["cx"] + rf["L"] / 2, rf["cy"] + b[0], rf["z0"] + b[1] + rf["t"]), W(rf["cx"] - rf["L"] / 2, rf["cy"] + b[0], rf["z0"] + b[1] + rf["t"])] for a, b in zip(arc, arc[1:])]
            roofs.append(dict(kind="facets", mat=MAT[rf["m"]], t=rf["t"], facets=fs))
            for e in (-1, 1): sheets.append(dict(mat=MAT[ext], pts=[W(rf["cx"] + e * (rf["L"] / 2 - .02), rf["cy"] + v, rf["z0"] + h) for v, h in arc]))
        else: raise SystemExit("Unhandled roof " + rf["kind"])
    if aid == "L63-WR-02":   # the glazed crown drum is drawn by a function in the concept, on its own ring
        ring = reg_poly(12, 9 / PHI ** 2, rot=-105); zt = 3.6 + 3.6 * (1 - 1 / PHI ** 2)
        for i in range(12): a, b = ring[i], ring[(i + 1) % 12]; sheets.append(dict(mat="glass", pts=[W(*a, zt), W(*b, zt), W(*b, zt + 1.2), W(*a, zt + 1.2)]))
    rooms = []
    for r in D.rooms:
        if r["kind"] not in ("room", "court"): continue
        k = r["id"].split("_")[-1]; name = r["name"] + (" " + r["id"][1] if r["kind"] == "court" else ""); name = f"Court {r['id'][1]}, {r['name'].lower()}" if aid == "L63-WR-05" and r["kind"] == "room" and k != "LNG" else name
        if aid == "L63-WR-01" and k in ("CH1", "CH2"): name += " " + k[-1]
        rooms.append(dict(id=r["id"], name=name, use="court" if r["kind"] == "court" else USE.get(k, "bed"), level=0, poly=[W(x, y)[::2] for x, y in r["poly"]], floor=MAT[r["floor"]], rect=inscribed(r["poly"])))
    pts = [p for w in walls for p in (w["p"], w["q"])] + [[x, -y] for p, _ in D.pools for x, y in p]
    X, Z = [p[0] for p in pts], [p[1] for p in pts]
    return dict(schema="lemuria.sacred-building.source.v1", id=aid.lower() + "-" + c["name"].lower().replace(" ", "-"), concept=aid, name=c["name"], idea=c["function"] if "function" in c else c.get("fn", ""), geometry=c["geometry"],
                status="L63 concept design: not placed, approved, engineered or entitled", frame="metres; +Y up; +Z entry side (south); finished floor +0.30 m", finishedFloor=FLOOR,
                walls=walls, rooms=rooms, roofs=roofs, sheets=sheets, columns=[dict(x=round(float(x), 3), z=round(float(-y), 3), r=r, y0=round(z0 + FLOOR, 3), y1=round(z1 + FLOOR, 3), mat=MAT[m]) for x, y, r, z0, z1, m in D.cols],
                pools=[dict(poly=[W(x, y)[::2] for x, y in p], depth=d) for p, d in D.pools], trees=[dict(x=round(float(x), 2), z=round(float(-y), 2), h=h) for x, y, h, _ in D.trees],
                site=dict(x0=round(min(X) - 8, 1), x1=round(max(X) + 8, 1), z0=round(min(Z) - 8, 1), z1=round(max(Z) + 8, 1)))


git = lambda *a: subprocess.check_output(["git", "-C", str(ROOT), *a], text=True).strip()
files = {f: hashlib.sha256((LANE / f).read_bytes()).hexdigest() for f in ("concepts_l63.py", "plan_l63.py", "kit_l63.py")}
doc = dict(schema="lemuria.l63-wellness.v1", source=dict(repository="SacredRebel/black-mountain-spatial", path="docs/master-plan/l63", files=files), buildings=[export(a) for a in FINISH])
text = json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n"; out = Path(__file__).resolve().parents[3] / "assets/source/l66/l63-wellness.json"
if "--check" in sys.argv:
    if out.read_text() != text: raise SystemExit("l63-wellness.json does not match the L63 lane's code")
else: out.write_text(text)
for b in doc["buildings"]: print(b["id"], len(b["walls"]), "walls", [(r["id"], r["name"]) for r in b["rooms"]][:14], b["site"])
