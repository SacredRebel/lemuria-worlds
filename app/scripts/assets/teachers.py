# The six teachers of the Sanctuary, from Paul's own models (Tripo, no skeleton): gives each light figure the bones every person in Lemuria
# carries, so the movement kit walks it, and writes the two files person-body.ts reads.
#   blender -b --factory-startup -P teachers.py -- <folder with <id>.blend and <id>-joints.json> <out folder> [id ...]
# <id>.blend holds the meshes Near, Mid and Far: metres, feet at z=0, facing -Y.
import bpy, json, math, os, sys
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
SRC, OUT, *IDS = sys.argv[sys.argv.index('--') + 1:]
# Arms that were modelled lying on the body (folded, praying, at the flute) or round a staff stay as they were made: they go with the chest.
STILL = {'buddha': 'LR', 'krishna': 'LR', 'mary': 'LR', 'moses': 'R', 'laotzu': 'R', 'jesus': ''}
BARE = {'krishna': .2}  # up to this height the legs are bare
STAFF = ('moses', 'laotzu')  # a long staff in the right hand, standing on the ground
for a in list(IDS):
    if '=' in a: k, v = a.split('='); STILL[k] = v; IDS[IDS.index(a)] = k
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))

def near_seg(P, a, b):
    a, b = np.array(a), np.array(b); d = b - a; t = np.clip(((P - a) @ d) / max(d @ d, 1e-9), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1), t

def side(J, s, k): return J[s][k] if isinstance(J.get(s), dict) else J.get(f'{s}_{k}') or J.get(s + k[0].upper() + k[1:])

def weigh(P, J, B, still, bare=0):
    """Points -> a weight for every bone. Height says which part of the trunk, the arm's own line says what is sleeve, the skirt goes with both legs."""
    n = len(P); W = {b: np.zeros(n) for b in B}; z = P[:, 2]
    at = [('Hips', J['hips'][2]), ('Spine', B['Spine'][0][2] + .03), ('Spine1', B['Spine1'][0][2] + .03), ('Spine2', B['Spine2'][0][2] + .03), ('Neck', B['Neck'][0][2] + .01), ('Head', B['Head'][0][2] + .02)]
    up = [ss(h - .05, h + .05, z) if i else np.ones(n) for i, (_, h) in enumerate(at)]
    for i, (b, _) in enumerate(at): W[b] = up[i] * (1 - (up[i + 1] if i + 1 < len(at) else 0))
    # hair and beard below the jaw go with the head only near the neck's line; the rest of them lies on the chest and stays there
    hip = J['hips'][2]; knee = (side(J, 'left', 'knee')[2] + side(J, 'right', 'knee')[2]) / 2; ank = (side(J, 'left', 'ankle')[2] + side(J, 'right', 'ankle')[2]) / 2
    leg = 1 - ss(hip - .22, hip - .01, z); mid = (side(J, 'left', 'hip')[0] + side(J, 'right', 'hip')[0]) / 2
    # feet belong to one leg only; a hem beside them goes with both
    feet = np.minimum(*(near_seg(P * (1, 1, .6), [*(Vector(side(J, s, 'ankle')) * 1.35 - Vector(side(J, s, 'toe')) * .35)[:2], .02], [*side(J, s, 'toe')[:2], .02])[0] for s in ('left', 'right')))
    low = (1 - ss(ank - .01, ank + .07, z)) * (1 - ss(.055, .095, feet))
    wide = .11 * (1 - low) + .012; L = ss(-wide, wide, P[:, 0] - mid)
    if bare:  # shins and feet without cloth, close together or crossed: each point goes with the leg it is nearest to
        D = [np.minimum(near_seg(P, side(J, s, 'knee'), side(J, s, 'ankle'))[0], near_seg(P, side(J, s, 'ankle'), side(J, s, 'toe'))[0]) for s in ('left', 'right')]
        k = 1 - ss(bare - .06, bare + .04, z); L = L * (1 - k) + ss(-.012, .012, D[1] - D[0]) * k; low = np.maximum(low, 1 - ss(ank - .01, ank + .05, z))
    shin = (1 - ss(knee - .11, knee + .12, z)) * (.78 + .22 * low)
    W['Hips'] *= 1 - leg
    for s, m in (('Left', L), ('Right', 1 - L)):
        foot = low * 1.; ball = side(J, s.lower(), 'toe')[1] * .55 + side(J, s.lower(), 'ankle')[1] * .45; toe = foot * (1 - ss(ball - .02, ball + .02, P[:, 1]))
        W[s + 'UpLeg'] = leg * m * (1 - shin); W[s + 'Leg'] = leg * m * shin * (1 - foot); W[s + 'Foot'] = leg * m * shin * (foot - toe); W[s + 'ToeBase'] = leg * m * shin * toe
    for s in ('Left', 'Right'):
        if s[0] in still: continue
        q = s.lower(); sh, el, wr, he = (side(J, q, k) for k in ('shoulder', 'elbow', 'wrist', 'handEnd')); d1, t1 = near_seg(P, sh, el); d2, t2 = near_seg(P, el, wr); d3, _ = near_seg(P, wr, he)
        sg = 1 if sh[0] > 0 else -1; d = np.minimum(np.minimum(d1, d2), d3)
        # how far a point lies outside the trunk, against how near it is to the arm; a sleeve hangs down from its arm
        mx = J['chest'][0]; trunk = np.abs((P[:, 0] - mx) / (abs(sh[0] - mx) * .92)); drop = np.clip(np.interp(P[:, 0] * sg, sorted([sh[0] * sg, el[0] * sg, wr[0] * sg]), [v for _, v in sorted([(sh[0] * sg, sh[2]), (el[0] * sg, el[2]), (wr[0] * sg, wr[2])])]) - z, 0, .45)
        hang = np.maximum(d - drop * .85 * ss(abs(el[0]) * .7, abs(el[0]) * 1.05, P[:, 0] * sg) * ss(hip - .42, hip - .12, z), np.minimum(d, .02))
        a = (1 - ss(.06, .17, hang)) * ss(.72, 1.12, trunk + np.clip(-(P[:, 1] - sh[1]) - .12, 0, .3) * 3 * (d < .09)) * ss(-.42, -.22, z - min(he[2], wr[2], el[2]))
        a = np.maximum(a, (1 - ss(.06, .09, np.minimum(d3, np.where(t2 > .35, d2, 9)))))
        hand = ss(-.03, .03, d2 - d3) * (d3 < .14); fore = ss(-.06, .06, d1 - d2) * (1 - hand); arm = (1 - fore - hand).clip(0); sho = arm * (1 - ss(.0, .22, t1)) * .6
        for b in W: W[b] *= 1 - a
        W[s + 'Shoulder'] += a * sho; W[s + 'Arm'] += a * (arm - sho); W[s + 'ForeArm'] += a * fore; W[s + 'Hand'] += a * hand
    return W

def staff(P, J):
    """How much a point belongs to the staff: along the line from its foot through the fist, and its crook above the shoulder."""
    foot = P[(P[:, 2] > .1) & (P[:, 2] < .45)]; foot = foot[foot[:, 0] < foot[:, 0].min() + .05].mean(0)
    fist = P[(np.abs(P[:, 2] - J['chest'][2]) < .06) & (np.linalg.norm(P[:, :2] - foot[:2], axis=1) < .16) & (P[:, 0] < foot[0] + .06)]; fist = fist.mean(0) if len(fist) else foot + (0, 0, 1)
    d = (fist - foot) / (fist[2] - foot[2]); off = np.linalg.norm(P[:, :2] - (foot + (P[:, 2] - foot[2])[:, None] * d)[:, :2], axis=1); sh = side(J, 'right', 'shoulder')
    print('STAFF foot', foot.round(2), 'fist', fist.round(2)); return np.maximum(1 - ss(.04, .07, off), (P[:, 2] > sh[2] - .12) * (P[:, 0] < sh[0] - .16) * 1.)

def firm(P, J, still):
    """Where nothing may soften: the hands, the soles, the face."""
    k = ss(-.02, .03, P[:, 2] - J['head'][2])
    for s in ('left', 'right'):
        k = np.maximum(k, (1 - ss(.05, .09, near_seg(P, side(J, s, 'ankle'), side(J, s, 'toe'))[0])) * .8)
        if s[0].upper() not in still: k = np.maximum(k, 1 - ss(.04, .09, near_seg(P, side(J, s, 'wrist'), side(J, s, 'handEnd'))[0]))
    return k

def smooth(me, M, rounds, keep):
    """Lets the weights flow along the cloth, so no fold tears where one bone ends. Seams share their place, so they are welded first."""
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); key = np.round(co.reshape(-1, 3) * 5000).astype(np.int64); _, idx = np.unique(key, axis=0, return_inverse=True); idx = idx.reshape(-1); n = idx.max() + 1
    c = np.bincount(idx, minlength=n); A = np.stack([np.bincount(idx, M[:, k], n) / c for k in range(M.shape[1])], 1); K = np.bincount(idx, keep, n) / c
    e = np.empty(len(me.edges) * 2, np.int64); me.edges.foreach_get('vertices', e); e = idx[e.reshape(-1, 2)]; e = np.concatenate([e, e[:, ::-1]]); deg = np.bincount(e[:, 0], minlength=n).clip(1); own = A.copy()
    for _ in range(rounds):
        N = np.stack([np.bincount(e[:, 0], A[e[:, 1], k], n) / deg for k in range(A.shape[1])], 1); A = A * .4 + N * .6; A = A * (1 - K[:, None]) + own * K[:, None]
    return A[idx]

def build(i):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(SRC, i + '.blend')); J = json.load(open(os.path.join(SRC, i + '-joints.json'), encoding='utf8')); J = J.get('joints', J); v = lambda p: list(map(float, p))
    hips, chest, neck, head, top = (v(J[k]) for k in ('hips', 'chest', 'neck', 'head', 'headTop')); mix = lambda a, b, t: [x + (y - x) * t for x, y in zip(a, b)]
    B = {'Hips': (hips, mix(hips, neck, .15), None)}; s = [mix(hips, neck, t) for t in (.16, .42, .68)]; B['Spine'] = (s[0], s[1], 'Hips'); B['Spine1'] = (s[1], s[2], 'Spine'); B['Spine2'] = (s[2], neck, 'Spine1'); B['Neck'] = (neck, head, 'Spine2'); B['Head'] = (head, top, 'Neck')
    for S in ('Left', 'Right'):
        q = S.lower(); g = lambda k: v(side(J, q, k)); sh = g('shoulder'); inn = mix(neck, sh, .22); inn[2] = sh[2] - .01
        B[S + 'UpLeg'] = (g('hip'), g('knee'), 'Hips'); B[S + 'Leg'] = (g('knee'), g('ankle'), S + 'UpLeg'); toe = g('toe'); ank = g('ankle'); ball = mix(ank, toe, .62); ball[2] = max(.02, min(.035, toe[2] if toe[2] > 0 else .03)); B[S + 'Foot'] = (ank, ball, S + 'Leg'); B[S + 'ToeBase'] = (ball, [toe[0], toe[1] - .01, ball[2]], S + 'Foot')
        B[S + 'Shoulder'] = (inn, sh, 'Spine2'); B[S + 'Arm'] = (sh, g('elbow'), S + 'Shoulder'); B[S + 'ForeArm'] = (g('elbow'), g('wrist'), S + 'Arm'); B[S + 'Hand'] = (g('wrist'), g('handEnd'), S + 'ForeArm')
    arm = bpy.data.objects.new('Skeleton', bpy.data.armatures.new('Skeleton')); bpy.context.scene.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for n, (a, b, p) in B.items():
        e = arm.data.edit_bones.new(n); e.head = a; e.tail = b if (Vector(b) - Vector(a)).length > .01 else Vector(a) + Vector((0, 0, .03))
        if p: e.parent = arm.data.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT'); names = list(B); base = None
    for name in ('Near', 'Mid', 'Far'):
        o = bpy.data.objects[name]; me = o.data; co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); P = co.reshape(-1, 3)
        if base is None:
            W = weigh(P, J, B, STILL.get(i, ''), BARE.get(i, 0)); M = np.stack([W[n] for n in names], 1); M /= M.sum(1, keepdims=True).clip(1e-6); K = firm(P, J, STILL.get(i, ''))
            if i in STAFF: k = staff(P, J); M *= 1 - k[:, None]; M[:, names.index('Hips')] += k; K = np.maximum(K, k)
            M = smooth(me, M, 34, K); M /= M.sum(1, keepdims=True); kd = KDTree(len(P)); [kd.insert(p, k) for k, p in enumerate(P)]; kd.balance(); base = M
        else: M = np.stack([np.mean([base[k] for _, k, _ in kd.find_n(p, 3)], 0) for p in P])
        cut = np.sort(M, 1)[:, -4][:, None]; M = np.where(M >= cut, M, 0); M /= M.sum(1, keepdims=True); o.vertex_groups.clear()
        for k, n in enumerate(names):
            g = o.vertex_groups.new(name=n)
            for x in np.nonzero(M[:, k] > .004)[0]: g.add([int(x)], float(M[x, k]), 'REPLACE')
        o.parent = arm; mod = o.modifiers.new('Skeleton', 'ARMATURE'); mod.object = arm
    for f, kinds in ((i + '.glb', ('Near',)), (i + '-far.glb', ('Mid', 'Far'))):
        bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True)
        for k in kinds: bpy.data.objects[k].hide_set(False); bpy.data.objects[k].select_set(True)
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, f), use_selection=True, export_format='GLB', export_animations=False, export_skins=True, export_morph=False, export_image_format='JPEG', export_jpeg_quality=86, export_tangents=False, export_attributes=False, export_apply=False)
        print('TEACHER', f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
os.makedirs(OUT, exist_ok=True)
for i in IDS or ['jesus', 'buddha', 'krishna', 'laotzu', 'moses', 'mary']: build(i)
