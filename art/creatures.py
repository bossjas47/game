"""ซอมบี้พิเศษ: ตัวใหญ่ ตัวกรีดร้อง ตัวคลาน
เริ่มจากร่างคนชุดเดียวกับตัวละคร ดัดทรงทั้งตัว ปั้นรายละเอียดเพิ่ม แล้วเบคผิว เสื้อผ้า ผม ลงภาพแผ่นเดียว

    blender -b --factory-startup -P art/creatures.py -- brute|screamer|crawler
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bake import *
import pickle

LAYER = dict(brute=8, screamer=9, crawler=10, krasue=11, pret=12)
bi = BONES.index
def dec(c): c = np.asarray(c, np.float32); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def enc(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-7) ** (1 / 2.4) - .055)
def dye(c, a, col):
    """ย้อมสีลงภาพถาวรแบบเดียวกับที่เกมคิด (คูณในสเปซแสงจริง)"""
    k = dec(np.array(col)); a = a[:, None]; return enc(dec(c) * (k * 1.14 * a + 1 - a))
def seg(P, a, b):
    d = b - a; t = (P - a) @ d / (d @ d); return t, P - (a + np.clip(t, 0, 1)[:, None] * d)

class Body:
    """ร่างคนที่ดัดได้ทั้งตัว: ผิว ตา เสื้อผ้า และข้อต่อขยับไปพร้อมกัน"""
    def __init__(s, sex, own=(), wear={}):
        bpy.ops.wm.open_mainfile(filepath=f'{TMP}/{sex}_1.blend'); bpy.context.preferences.edit.use_global_undo = False; D = bpy.data.objects; s.sex = sex; s.J = pickle.load(open(f'{TMP}/{sex}_J.pkl', 'rb')); s.lo, s.hi = D[sex + '_lo'], D[sex + '_hi']; s.eyes = [o for o in D if '.eye.' in o.name]; s.wear = {n: D[n] for n in own}
        for f, names in wear.items(): q = pull(f'{TMP}/{sex}_{f}.blend'); s.wear.update({n: q[n] for n in names}); delete(*[o for n, o in q.items() if n not in names])
        delete(*[o for o in list(D) if o.type == 'MESH' and o not in (s.lo, s.hi, *s.eyes, *s.wear.values())]); s.rest = co(s.lo).copy(); s.J0 = dict(s.J); L, V, F = tri_arrays(s.lo); s.V = V; s.tree = BVHTree.FromPolygons([Vector(p) for p in s.rest], V.tolist())
        W = groups_of(s.lo); e = edges(s.lo); deg = np.bincount(e.ravel(), minlength=len(W)).clip(1)[:, None]
        for _ in range(10): g = np.zeros_like(W); np.add.at(g, e[:, 0], W[e[:, 1]]); np.add.at(g, e[:, 1], W[e[:, 0]]); W = .5 * W + .5 * g / deg
        s.W = W / W.sum(1, keepdims=True); s.F = {o.name: s.lift(co(o), s.W, s.tree) for o in s.all()}; s.JW = {}; s.P0 = {n: co(o).copy() for n, o in s.wear.items()}
        for k, p in s.J.items(): g = np.exp(-((s.rest - p) ** 2).sum(1) / .06 ** 2); s.JW[k] = (s.W * g[:, None]).sum(0) / g.sum()
    def all(s): return [s.lo, s.hi, *s.eyes, *s.wear.values()]
    def lift(s, P, A, tree, src=None):
        """ค่าต่อจุด A ของร่างหยาบ ณ จุดบนผิวที่ใกล้ P ที่สุด"""
        c = s.rest if src is None else src; out = np.zeros((len(P), A.shape[1]), np.float32)
        for i, p in enumerate(P):
            q, _, t, _ = tree.find_nearest(Vector(p)); a, b, d = c[s.V[t]]; e0, e1, e2 = b - a, d - a, np.array(q) - a; d00, d01, d11, d20, d21 = e0 @ e0, e0 @ e1, e1 @ e1, e2 @ e0, e2 @ e1; n = max(1e-14, d00 * d11 - d01 * d01); v, w = (d11 * d20 - d01 * d21) / n, (d00 * d21 - d01 * d20) / n; out[i] = np.array([1 - v - w, v, w]) @ A[s.V[t]]
        return out
    def warp(s, fn, snug=()):
        near_ = {n: s.lift(co(s.wear[n]), s.rest, s.tree) for n in snug}
        flag = lambda W, f: np.c_[W, np.full(len(W), f)]
        for o in s.all(): set_co(o, fn(co(o).astype(np.float64), flag(s.F[o.name], float(o not in s.wear.values())), s.J0))
        s.J = {k: fn(np.array(v, float)[None].copy(), flag(s.JW[k][None], 0.), s.J0)[0] for k, v in s.J.items()}; s.J['hips'][0] = s.J['chest'][0] = s.J['head'][0] = s.J['jaw'][0] = 0
        for n, q in near_.items(): o = s.wear[n]; set_co(o, fn(q.astype(np.float64), flag(s.F[o.name], 0.), s.J0) + (s.P0[n] - q) * .95); smooth(o, 3, .4)
        s.warped = co(s.lo).copy(); s.wtree = BVHTree.FromPolygons([Vector(p) for p in s.warped], s.V.tolist())
    def rest_of(s, o): return s.lift(co(o), s.rest, s.wtree, s.warped)

def limb(q, P, w, a, b, k0, k1):
    """ขยายรอบแกนกระดูก a-b จากอัตรา k0 ถึง k1"""
    t, v = seg(P, a, b); k = k0 + (k1 - k0) * np.clip(t, 0, 1); q += v * ((k - 1) * w)[:, None]
def about(q, P, w, c, k): q += (P - c) * (np.asarray(k, float) - 1) * w[:, None]
def side(W, s): return W[:, [bi('arm' + s), bi('fore' + s), bi('hand' + s)]], W[:, [bi('thigh' + s), bi('shin' + s), bi('foot' + s)]]
def ragged(o, z, amp, seed=3, down=True, f=9):
    """ฉีกชายผ้าให้ขาดเป็นริ้ว"""
    c = fcen(o); h = z + amp * (noise3(c * [1, 1, .15], f, seed, 2) - .5) * 2 + amp * .8 * (noise3(c * [1, 1, .1], f * 3, seed + 3, 1) - .5); return cut(o, c[:, 2] > h if down else c[:, 2] < h)
def cut(o, keep): q = subset(o, keep, o.name + '_x'); n = o.name; delete(o); q.name = n; return q

def strand(root, d, ln, r, n, rnd, push=None, fall=.7, wild=.25):
    """ปอยผมหนึ่งช่อ: ท่อสามเหลี่ยมแบน ปลายเรียว คืน (จุด, หน้า, uv ต่อมุม, ระยะ 0-1 ต่อจุด)"""
    p = np.array(root, float); d = np.array(d, float); C = [p.copy()]
    for i in range(n): d = d + np.array([0, 0, -fall]) + (rnd.rand(3) - .5) * wild; d /= np.linalg.norm(d); p = p + d * ln / n; p = push(p) if push else p; C.append(p.copy())
    C = np.array(C); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; out = C - np.array([0, -.03, 0]); out[:, 2] = 0; out /= np.maximum(1e-6, np.linalg.norm(out, axis=1))[:, None]; S = np.cross(T, out); S /= np.maximum(1e-6, np.linalg.norm(S, axis=1))[:, None]; O = np.cross(S, T); w = r * np.interp(np.arange(n + 1) / n, [0, .15, .6, 1], [.6, 1, .8, .06])[:, None]
    P = np.stack([C + S * w, C + O * w * .45, C - S * w], 1).reshape(-1, 3); F, U = [], []
    for i in range(n):
        for a in range(3): b = (a + 1) % 3; F.append((i * 3 + a, i * 3 + b, i * 3 + 3 + b, i * 3 + 3 + a)); u = [(0, .5), (.5, 1), (1, 0)][a]; U += [(u[0], i / n), (u[1], i / n), (u[1], (i + 1) / n), (u[0], (i + 1) / n)]
    return P, F, U, np.repeat(np.arange(n + 1) / n, 3)
def locks(items, name):
    P, F, U, k = [], [], [], 0
    for p, f, u, _ in items: P.append(p); F += [tuple(i + k for i in q) for q in f]; U += u; k += len(p)
    o = make(name, np.concatenate(P), F, U); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def hang(o, J):
    """ปอยผม: โคนติดหัว ปลายพาดไหล่"""
    z = co(o)[:, 2]; k = sstep(-z, -J['head'][2] - .02, -J['armL'][2] + .02) * .8; W = np.zeros((len(z), len(BONES)), np.float32); W[:, bi('head')] = 1 - k; W[:, bi('chest')] = k; put_weights(o, W)

def assemble(name, B, skin_keep, jobs, wear, paint, relief=(.74, .55), hair=None, iris=(1, 1, 1), hands=1.2, face=1.15):
    """เมชเกมสองระดับ + ภาพผิวแผ่นเดียว  wear = {ชื่อ: (รุ่นใกล้, รุ่นไกล, ความสำคัญของภาพ)}"""
    import time; t0 = time.time(); tick = lambda s: print(f'  {s} {time.time() - t0:.0f} วิ', flush=True); sex = B.sex; code = LAYER[name] << 3; kz = LAND[sex]
    S = subset(B.lo, skin_keep, 'skin'); reduce(S, jobs(0)); R0 = B.rest_of(S); r, c, n = fattr(S, 'reg'), fcen(S), fnor(S); fr = np.array([R0[list(p.vertices)].mean(0) for p in S.data.polygons])
    hd = (r == 0) & (fr[:, 1] > -.035 + .25 * np.maximum(0, fr[:, 2] - kz['ez'])); limb_ = np.select([np.isin(r, [4, 6, 8]), np.isin(r, [5, 7, 9]), np.isin(r, [10, 12]), np.isin(r, [11, 13]), r == 14, r == 15, np.isin(r, [1, 2, 3])], [2, 4, 6, 8, 10, 12, 14], 0); half = np.where(np.isin(limb_, [10, 12]), n[:, 2] < -.1, n[:, 1] > 0); pan = majority(S, np.where(r == 0, hd, limb_ + half), 8); unwrap(S, pan); balance(S, majority(S, np.where(r == 0, np.where(hd, 1., face * 2), np.where(np.isin(r, [8, 9]), hands, 1.))))
    lows, highs, names = [S], [B.hi], ['skin']
    for k, (a, _, imp) in wear.items():
        h = B.wear[k]; q = dup(h, k + '0'); q.modifiers.clear(); decimate(q, a); W = groups_of(q); put_weights(q, W); kind = {'shorts': 'bottom', 'gown': 'top'}.get(k); unwrap(q, panels(q, kind, B.J, W) if kind else None); balance(q, imp); shade(q); lows.append(q); highs.append(h); names.append(k)
    quad = lambda w, h: make('patch', [(0, 0, 0), (w, 0, 0), (w, 0, h), (0, 0, h)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)]); pt, pe = quad(.05, .20), quad(.036, .036); balance(pt, 1.6); balance(pe, 4.); pack([*lows, pe, *([pt] if hair else [])], 4); pu, qu = uv_get(pt), uv_get(pe)
    def onto(pu): # พิกัดภายในแผ่นย่อยของทุกพิกเซล
        g = (np.arange(SIZE) + .5) / SIZE; X, Y = np.meshgrid(g, g); o_, e0, e1 = pu[0], pu[1] - pu[0], pu[3] - pu[0]; d = np.stack([X, Y], 2) - o_; u, v = d @ e0 / (e0 @ e0), d @ e1 / (e1 @ e1); m = (np.abs(u - .5) < .54) & (np.abs(v - .5) < .54); return o_, e0, e1, m, u[m], v[m]
    tick(f'คลี่ {[tris(o) for o in lows]}'); sh = Sheet(lows); rs = []
    for o in lows: m = dup(o, 'rest'); set_co(m, B.rest_of(o)); rs.append(m)
    RS = Sheet(rs); delete(*rs); tick('แผ่นผิว')
    for k, (o, h) in enumerate(zip(lows, highs)): sh.bake(k, o, h, .02 if k == 0 else .022, col=names[k].startswith('hair'), dist=.13, ao=20)
    sh.blur_ao(2); tick('เบค')
    for k, n_ in enumerate(names): m = sh.part == k; sh.rgb[m], sh.a[m] = paint(n_, sh.P[m], RS.P[m], sh.N[m], RS.NL[m], sh.C[m], fattr(lows[k], 'reg')[sh.face[m]] if k == 0 else None, highs[k])
    sh.finish(*relief); knots = []
    if hair: # แผ่นลายเส้นผมใช้ร่วมกันทุกปอย
        o_, e0, e1, m, u, v = onto(pu); st = noise3(np.c_[u * 13, v * 1.2, u * 0], 1, 9, 2); sh.rgb[m] = np.array(hair[2]) * (.55 + 1.0 * st)[:, None]; sh.a[m] = 0; sh.m |= m
        for L_ in hair[:2]:
            q = uv_get(L_); uv_set(L_, o_ + q[:, :1] * e0 + q[:, 1:] * e1); knots.append(L_)
    o_, e0, e1, m, u, v = onto(qu); sh.rgb[m] = paint_eye((u * 2 - 1) / .94, (v * 2 - 1) / .94, True) * np.array(iris); sh.a[m] = 0; sh.m |= m; balls = []
    for k in (0, 1):
        for o, q in eyes_low(sex, B.eyes, k): fresh_uv(o); vi = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', vi); w = .5 + .47 * q[vi]; uv_set(o, o_ + w[:, :1] * e0 + w[:, 1:] * e1); balls.append((k, o))
    sh.save(name, sh.m); tick('ลงสี')
    L1 = [lod(S, jobs(1), 'skin1')] + [lod(q, wear[n_][1]) for q, n_ in zip(lows[1:], names[1:])]
    put_weights(S, groups_of(S)); put_weights(L1[0], groups_of(L1[0]))
    for L_, gap in ((lows, .005), (L1, .008)):
        cov = [tree(L_[0])]
        for q, n_ in zip(L_[1:], names[1:]): fit(q, cov, gap, .05); cov = cov + [tree(q)]
    out = []
    for i, L_ in enumerate((lows, L1)): out.append(join([dup(o, 'j') for o in L_ + knots[i:i + 1] + [b for k, b in balls if k == i]], name + str(i)))
    for o in out: fattr(o, 'slot', np.full(len(o.data.polygons), code))
    export(name, [('body', out, code)], [(b, PARENT[i], tuple(B.J[b])) for i, b in enumerate(BONES)], {'layer': LAYER[name]}); tick('ส่งออก'); view(name, out, head=B.J['head'][2] + .08); bpy.ops.wm.save_as_mainfile(filepath=f'{TMP}/sp_{name}.blend', compress=False); return out

def view(name, out, dist=5.2, z=.95, head=1.55):
    """ภาพตรวจงาน: หน้า เฉียง หลัง และรุ่นไกล"""
    im = bpy.data.images.load(os.path.join(OUT, name + '.webp')); im.colorspace_settings.name = 'sRGB'; m = view_mat('v', im); t = m.node_tree; tx = [n for n in t.nodes if n.type == 'TEX_IMAGE'][0]; uv = t.nodes.new('ShaderNodeUVMap'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, 1, 1); t.links.new(uv.outputs[0], mp.inputs[0]); t.links.new(mp.outputs[0], tx.inputs[0])
    for o in bpy.data.objects: o.hide_render = True
    for o in out: setmat(o, m); shade(o)
    for i, (k, yw, pt) in enumerate(((0, .0, .1), (0, .75, .35), (0, 3.6, .25), (1, .75, .35))): out[k].hide_render = False; shot(f'{TMP}/sp_{name}_{i}.png', (0, 0, z), dist, yw, pt, .42, (520, 700), 10); out[k].hide_render = True
    out[0].hide_render = False; shot(f'{TMP}/sp_{name}_4.png', (0, -.06, head), 1.5, .4, .06, .42, (520, 700), 10); out[0].hide_render = True

GREY, BLOOD = np.array([.34, .33, .30]), np.array([.185, .024, .020])
def dry(c):
    """เลือดเก่าจากสีผิวซอมบี้ทั่วไป ทำให้คล้ำลง"""
    r = sstep(c[:, 0] / np.maximum(.01, c[:, 1]), 2.0, 3.6); return c * (1 - .34 * r)[:, None]
def grime(P, c, amt, seed): return mix(c, (.20, .155, .11), amt * sstep(noise3(P, 6, seed, 3), .42, .66))
def gore(P, c, m, seed, k=.95):
    """คราบเลือดขอบแตก"""
    n = noise3(P, 24, seed, 3); g = sstep(m + (n - .5) * .9, .46, .60); return mix(c, BLOOD * (.55 + .9 * noise3(P, 60, seed + 1, 2))[:, None], k * g)
def socket(P0, c, sex, dark=.7, r=.0125):
    """เบ้าตาคล้ำลึก"""
    L = LAND[sex]; d = np.hypot(np.abs(P0[:, 0]) - L['ex'], P0[:, 2] - L['ez']); return mix(c, (.085, .035, .035), dark * (P0[:, 1] < -.09) * (1 - sstep(d, r, r * 2.1)))

# ───────────── ตัวใหญ่: คนแบกข้าวสารบวมอืด แขนขวากลายพันธุ์ ─────────────
def brute():
    B = Body('m', ('shorts',), {'gear': ['sash']}); J0 = B.J0; rnd = rng(7)
    def fn(P, W, J):
        q = P.copy(); z = P[:, 2]; T = W[:, bi('hips')] + W[:, bi('chest')]; H = W[:, bi('head')] + W[:, bi('jaw')]; aL, lL = side(W, 'L'); aR, lR = side(W, 'R'); arms = aL.sum(1) + aR.sum(1); legs = lL.sum(1) + lR.sum(1)
        sx = np.interp(z, [.84, .95, 1.08, 1.20, 1.32, 1.42, 1.52], [1.26, 1.42, 1.60, 1.48, 1.40, 1.42, 1.3]); sy = np.interp(z, [.84, .95, 1.08, 1.20, 1.32, 1.42, 1.52], [1.22, 1.34, 1.52, 1.44, 1.40, 1.45, 1.3])
        q[:, 0] += P[:, 0] * (sx - 1) * T; q[:, 1] += P[:, 1] * (sy - 1) * T; fr = sstep(-P[:, 1], -.03, .10); bk = sstep(P[:, 1], .0, .10)
        q[:, 1] -= .150 * np.exp(-((z - 1.06) / .125) ** 2) * fr * T * np.exp(-(P[:, 0] / .16) ** 2); q[:, 2] -= .035 * np.exp(-((z - 1.0) / .09) ** 2) * fr * T
        h = np.exp(-((z - 1.40) / .12) ** 2) * np.exp(-((P[:, 0] + .04) / .15) ** 2) * bk; q[:, 1] += .125 * h; q[:, 2] += .050 * h
        sg = np.sign(P[:, 0]); q[:, 0] += sg * .070 * arms; q[:, 2] += .012 * arms
        for s, A, k in (('L', aL, (1.62, 1.50, 1.55, 1.36, 1.28)), ('R', aR, (1.95, 1.90, 2.25, 1.75, 1.55))):
            limb(q, P, A[:, 0], J['arm' + s], J['fore' + s], k[0], k[1]); limb(q, P, A[:, 1], J['fore' + s], J['hand' + s], k[2], k[3]); about(q, P, A[:, 2], J['hand' + s], k[4]); d = J['hand' + s] - J['arm' + s]; e = .10 if s == 'R' else .04; t = (P - J['arm' + s]) @ d / (d @ d); q += d * (e * np.clip(t, 0, 1.0) * A.sum(1))[:, None]
        for s, A in (('L', lL), ('R', lR)):
            limb(q, P, A[:, 0], J['thigh' + s], J['shin' + s], 1.42, 1.34); limb(q, P, A[:, 1], J['shin' + s], J['foot' + s], 1.36, 1.24); about(q, P, A[:, 2], np.array([J['foot' + s][0], J['foot' + s][1], 0]), (1.22, 1.16, 1.12)); q[:, 0] += (1 if s == 'L' else -1) * .040 * A.sum(1)
        nk = np.exp(-((z - 1.43) / .055) ** 2) * (H + T); q[:, 0] += P[:, 0] * .55 * nk; q[:, 1] += (P[:, 1] - .0) * .45 * nk; f = sstep(z, 1.36, 1.50) * (H + T); q[:, 1] -= .060 * f; q[:, 2] -= .040 * f; jw = H * np.exp(-((z - 1.47) / .035) ** 2); q[:, 0] += P[:, 0] * .22 * jw; return q
    set_co(B.hi, zdisp(co(B.hi), vreg(B.hi, 'head').astype(float), 'm')); set_co(B.lo, zdisp(co(B.lo), vreg(B.lo, 'head').astype(float), 'm')); B.warp(fn, ('sash',)); J = B.J
    # ปุ่มหนองและก้อนเนื้อ
    c, n, r = co(B.hi).astype(float), vn(B.hi), B.rest_of(B.hi); wR = B.F['m_hi'][:, [bi('armR'), bi('foreR')]].sum(1); hump = np.exp(-((r[:, 2] - 1.38) / .13) ** 2) * sstep(r[:, 1], .02, .09); rib = sstep(noise3(c, 7, 3, 2), .35, .75); d = .020 * rib * wR + .012 * (noise3(c, 9, 6, 2) - .4) * (hump + .6 * wR); v = np.abs(noise3(c + .02 * noise3(c, 20, 9, 1)[:, None], 13, 11, 1) - .5); d += .0045 * (1 - sstep(v, .008, .035)) * np.clip(wR + .5 * B.F['m_hi'][:, [bi('armL'), bi('foreL'), bi('thighL'), bi('thighR')]].sum(1), 0, 1)
    pr = np.clip(wR * 1.2 + hump * 1.6 + .10 * (r[:, 2] > 1.) * (r[:, 2] < 1.38), 0, None) * (r[:, 2] < 1.42); pr = pr / pr.sum(); boil = [(c[i], rnd.uniform(.016, .042)) for i in rnd.choice(len(c), 46, p=pr, replace=False)]
    for p, R_ in boil: g = np.sqrt(((c - p) ** 2).sum(1)) / R_; d += R_ * .55 * np.sqrt(np.clip(1 - g * g, 0, 1)) - R_ * .16 * np.exp(-(g / .25) ** 2)
    set_co(B.hi, c + n * d[:, None]); lo, ln = co(B.lo).astype(float), vn(B.lo); dl = np.zeros(len(lo)); wl = B.W[:, [bi('armR'), bi('foreR')]].sum(1); dl += .010 * wl
    for p, R_ in boil: g = np.sqrt(((lo - p) ** 2).sum(1)) / R_; dl += R_ * .42 * np.sqrt(np.clip(1 - g * g, 0, 1))
    set_co(B.lo, lo + ln * dl[:, None]); kz = J['shinL'][2]; B.wear['shorts'] = ragged(B.wear['shorts'], kz + .10, .050, 5)
    b = np.array([p for p, _ in boil]); br = np.array([q for _, q in boil])
    def paint(n_, P, P0, N, N0, C, reg, high):
        if n_ == 'skin':
            c, a = paint_skin(P0, N, reg, 'm', J0, True, 4); c = dye(c, a, (.70, .62, .50)); arm = np.clip(1.25 * sstep(-(P[:, 0]), .20, .36) * np.isin(reg, [5, 7, 9]), 0, 1); n1 = noise3(P, 8, 31, 3); n2 = noise3(P, 42, 32, 2); c = mix(c, np.array([.46, .20, .19]) * (.62 + .75 * n2)[:, None], arm * (.45 + .5 * sstep(n1, .35, .6))); hump = np.exp(-((P0[:, 2] - 1.38) / .14) ** 2) * sstep(P0[:, 1], .0, .08); c = mix(c, (.45, .27, .30), .6 * hump * sstep(n1, .35, .62))
            g = np.min([np.sqrt(((P - p) ** 2).sum(1)) / R_ for p, R_ in zip(b, br)], 0); c = mix(c, (.40, .15, .13), .58 * (1 - sstep(g, .70, 1.35))); c = mix(c, (.62, .45, .32), .75 * (1 - sstep(g, .30, .78))); c = mix(c, (.80, .72, .48), .75 * (1 - sstep(g, .05, .30)))
            belly = np.exp(-((P0[:, 2] - 1.07) / .11) ** 2) * sstep(-P0[:, 1], .04, .12); st = np.abs(np.sin((P[:, 0] * 1.0 + .012 * (noise3(P, 14, 40, 2) - .5) * 4) * 95)); c = mix(c, (.50, .18, .20), .55 * belly * (1 - sstep(st, .10, .30)) * sstep(noise3(P, 9, 41, 2), .40, .58)); c = gore(P, c, np.exp(-((P0[:, 2] - 1.36) / .09) ** 2) * sstep(-P0[:, 1], .02, .1) * .75, 50); c = grime(P, c, .55, 60); return socket(P0, dry(c), 'm', .55), np.zeros(len(P))
        c, a = paint_wear(n_, P0, N, N0 * [.9, 1, 1], C, J0, 'm', high, LAND['m']); c = dye(c, a, (.30, .32, .25) if n_ == 'shorts' else (.72, .24, .20)); c = grime(P, c, .75, 70); return gore(P, c, .38 * sstep(noise3(P, 5, 72, 2), .5, .7), 73), np.zeros(len(P))
    r, z0 = fattr(B.lo, 'reg'), B.rest[np.array([p.vertices[0] for p in B.lo.data.polygons])]; keep = np.isin(r, [0, 1, 2, 4, 5, 6, 7, 8, 9, 12, 13, 14, 15]) & ~(np.isin(r, [2]) & (z0[:, 2] < .965)) | (np.isin(r, [10, 11]) & (z0[:, 2] < .74))
    def jobs(k):
        rg = lambda o, *n: np.isin(fattr(o, 'reg'), [R[q] for q in n]); T = [(lambda o: rg(o, 'head'), 900, 220), (lambda o: rg(o, 'chest', 'belly'), 900, 250)]
        for s, m in (('L', 1.), ('R', 1.5)): T += [(lambda o, s=s: rg(o, 'hand' + s), int(280 * m), 80), (lambda o, s=s: rg(o, 'arm' + s, 'fore' + s), int(240 * m), int(70 * m))]
        for s in 'LR': T += [(lambda o, s=s: rg(o, 'thigh' + s, 'shin' + s), 170, 56), (lambda o, s=s: rg(o, 'foot' + s), 170, 50)]
        return [(f, a if k == 0 else b_) for f, a, b_ in T]
    return assemble('brute', B, keep, jobs, {'shorts': (340, 110, .8), 'sash': (300, 90, .9)}, paint)

# ───────────── ตัวกรีดร้อง: คนไข้หญิง กรามอ้ากว้าง คอโป่ง ผมยาวรุงรัง ─────────────
def screamer():
    B = Body('f', ('gown',), {'hair': ['hair_long']}); J0 = B.J0; L = LAND['f']
    def fn(P, W, J):
        q = P.copy(); z = P[:, 2]; H = W[:, bi('head')] + W[:, bi('jaw')]; T = W[:, bi('hips')] + W[:, bi('chest')]; x, ax = P[:, 0], np.abs(P[:, 0])
        for s in 'LR':
            A, G = side(W, s); limb(q, P, A[:, 0], J['arm' + s], J['fore' + s], .80, .74); limb(q, P, A[:, 1], J['fore' + s], J['hand' + s], .80, .84); d = J['hand' + s] - J['arm' + s]; t = (P - J['arm' + s]) @ d / (d @ d); q += d * (.10 * np.clip(t, 0, 1) * A.sum(1))[:, None]; about(q, P, A[:, 2], J['hand' + s], 1.16); limb(q, P, G[:, 0], J['thigh' + s], J['shin' + s], .86, .84); limb(q, P, G[:, 1], J['shin' + s], J['foot' + s], .84, .92)
        # คอโป่งเหมือนถุงลม
        nk = np.exp(-((z - (J['head'][2] - .045)) / .042) ** 2) * sstep(-P[:, 1], -.035, .035) * np.exp(-(ax / .10) ** 2) * (H + T); q[:, 1] -= .062 * nk; q[:, 0] += x * .75 * nk
        # กรามอ้า: หมุนรอบข้อขากรรไกร แยกตรงแนวปาก
        j = J['jaw']; f = np.clip((j[1] - .012 - P[:, 1]) / .035, 0, 1); lz = L['mz'] - .0005 + .004 * (ax / L['mw']) ** 2; soft = .0012 + .030 * sstep(ax, L['mw'] * .80, L['mw'] * 1.9); u = np.clip((lz - z) / (2 * soft) + .5, 0, 1); lowk = np.clip((z - (j[2] - .125)) / .045, 0, 1); w = f * u * lowk * sstep(H, .3, .7) * W[:, 16]; a = .86 * w; dy, dz = P[:, 1] - j[1], z - j[2]; q[:, 1] += dy * np.cos(a) - dz * np.sin(a) - dy + .012 * w; q[:, 2] += dy * np.sin(a) + dz * np.cos(a) - dz - .012 * w; q[:, 0] -= x * .16 * w
        up = f * (1 - u) * np.exp(-((z - L['mt']) / .014) ** 2) * (ax < .04) * (H > .5); q[:, 2] += .006 * up; return q
    for o in (B.hi, B.lo): set_co(o, zdisp(co(o), vreg(o, 'head').astype(float), 'f'))
    B.warp(fn); J = B.J; hair = B.wear['hair_long']; c = co(hair).astype(float); n = vn(hair); t = sstep(-c[:, 2], -1.50, -1.18); nz = np.stack([noise3(c * [1, 1, .35], 16, 80 + k, 2) - .5 for k in range(3)], 1); c += nz * (.006 + .070 * t)[:, None] + n * (.002 + .012 * t * noise3(c, 9, 84, 2))[:, None]; c[:, 2] -= .10 * t * (.4 + noise3(c * [1, 1, 0], 20, 85, 2)); fr = sstep(-c[:, 1], .03, .10) * sstep(-c[:, 2], -1.58, -1.45); c[:, 0] *= 1 + .10 * fr; set_co(hair, c); kz = J0['shinL'][2]; B.wear['gown'] = ragged(B.wear['gown'], kz + .13, .085, 9, f=11)
    hc = np.array([0, -.047, L['ez'] + .028]); rnd = rng(21)
    def out_(p):
        q = p - hc
        if p[2] > J['head'][2] + .02: d = np.linalg.norm(q * [1 / .100, 1 / .125, 1 / .125]); return hc + q * np.clip(d, 1.01, 1.10) / max(d, .3)
        e = np.hypot(p[0] / .20, (p[1] - .01) / .165); return p if e > 1 else np.array([p[0] / e, .01 + (p[1] - .01) / e, p[2]])
    def tress(n, seg_):
        o = []
        for i in range(n): a = [-.62, .55, -1.0, .95, -.42, -1.5, 1.45, -2.1, 2.0, -2.6, 2.7, 3.1, -.8, .75, 1.8, -1.8, -1.25, 1.2][i % 18] + (rnd.rand() - .5) * .2; root = hc + np.array([math.sin(a) * .066, -math.cos(a) * .088, .066 + .022 * rnd.rand()]); o.append(strand(root, (math.sin(a) * 1.1, -math.cos(a) * 1.2, .25), (.42 if abs(a) < .7 else .62) + .22 * rnd.rand(), .016 + .008 * rnd.rand(), seg_, rnd, out_, .8, .42))
        return o
    K0, K1 = locks(tress(18, 7), 'k0'), locks(tress(9, 4), 'k1'); hang(K0, J); hang(K1, J)
    def paint(n_, P, P0, N, N0, C, reg, high):
        n1 = noise3(P, 10, 90, 3)
        if n_ == 'skin':
            c, a = paint_skin(P0, N, reg, 'f', J0, True, 6); c = dye(c, a, (.86, .86, .82)); ax, y, h = np.abs(P0[:, 0]), P0[:, 1], P0[:, 2]; fr = (y < L['ey'] - .004) & (reg == 0)
            nk = np.exp(-((h - (J0['head'][2] - .045)) / .05) ** 2) * sstep(-y, -.03, .04); v = np.abs(noise3(P, 24, 92, 1) - .5); c = mix(c, (.62, .30, .32), .55 * nk); c = mix(c, (.34, .12, .20), .75 * nk * (1 - sstep(v, .01, .05)))
            e = np.hypot(ax - L['ex'], h - L['ez']); c = mix(c, (.07, .03, .035), .92 * fr * (1 - sstep(e, .013, .026))); tear = fr * np.exp(-((ax - L['ex'] - .002) / .0045) ** 2) * sstep(L['ez'] - h, .0, .01) * sstep(h - L['mz'], -.02, .02); c = mix(c, (.12, .02, .02), .9 * tear)
            # ปากที่ฉีกอ้า: ผิวที่ถูกยืดระหว่างริมฝีปากบนล่าง
            gap = np.abs(h - L['mz'] - .0005 * 0) < .0032; mo = fr & (ax < L['mw'] * 1.12) & gap; zz = P[:, 2]; zt = np.interp(ax, [0, L['mw']], [L['mz'] + .004, L['mz'] - .010]); up = zt - zz; c = np.where(mo[:, None], np.array([.028, .006, .008]), c); th = mo & (up < .015) & (up > .001) & (np.abs(np.sin(P[:, 0] * np.pi / .0072)) > .22); c = np.where(th[:, None], np.array([.80, .72, .52]), c); c = gore(P, c, fr * .9 * np.exp(-(np.maximum(0, np.abs(h - L['mz']) - .006) / .016) ** 2) * np.exp(-(ax / .04) ** 2), 95); c = gore(P, c, .55 * nk + .7 * np.isin(reg, [8, 9]), 96); return grime(P, dry(c), .35, 97), np.zeros(len(P))
        c, a = paint_wear(n_, P0, N, N0, C, J0, 'f', high, LAND['f'])
        if n_.startswith('hair'): return dye(c, a, (.115, .095, .09)), np.zeros(len(P))
        c = dye(c, a, (.74, .84, .80)); c = mix(c, (.56, .52, .36), .35 * sstep(n1, .45, .7)); f = sstep(-P0[:, 1], .02, .10); dr = noise3(np.c_[P[:, 0] * 26, P[:, 1] * 26, P[:, 2] * 2.4], 1, 98, 3); c = gore(P, c, f * np.exp(-(P[:, 0] / .10) ** 2) * sstep(P0[:, 2], .72, 1.32) * (.55 + .8 * dr), 99); c = grime(P, c, .5 + .4 * sstep(-P0[:, 2], -.75, -.5), 100); return c, np.zeros(len(P))
    r, z0 = fattr(B.lo, 'reg'), B.rest[np.array([p.vertices[0] for p in B.lo.data.polygons])]; c0 = np.abs(z0[:, 0]); nk = J0['head'][2] - .04; keep = (r == 0) | ((r == 1) & (z0[:, 2] > nk - .06) & (c0 < .13)) | np.isin(r, [4, 5, 6, 7, 8, 9, 12, 13, 14, 15]) | (np.isin(r, [10, 11]) & (z0[:, 2] < .74))
    def jobs(k):
        rg = lambda o, *n: np.isin(fattr(o, 'reg'), [R[q] for q in n]); T = [(lambda o: rg(o, 'head'), 1350, 300), (lambda o: rg(o, 'chest'), 70, 24)]
        for s in 'LR': T += [(lambda o, s=s: rg(o, 'hand' + s), 270, 76), (lambda o, s=s: rg(o, 'arm' + s, 'fore' + s), 140, 48), (lambda o, s=s: rg(o, 'thigh' + s, 'shin' + s), 130, 46), (lambda o, s=s: rg(o, 'foot' + s), 160, 48)]
        return [(f, a if k == 0 else b_) for f, a, b_ in T]
    return assemble('screamer', B, keep, jobs, {'gown': (680, 210, .85), 'hair_long': (560, 180, .8)}, paint, hair=(K0, K1, (.105, .088, .082)), iris=(1.15, 1.1, 1.))

# ───────────── ตัวคลาน: ผอมหนังหุ้มกระดูก แขนกับนิ้วยาวผิดรูป ─────────────
def crawler():
    B = Body('m', ('shorts',)); J0 = B.J0
    def fn(P, W, J):
        q = P.copy(); z = P[:, 2]; T = W[:, bi('hips')] + W[:, bi('chest')]; H = W[:, bi('head')] + W[:, bi('jaw')]; ax = np.abs(P[:, 0])
        sx = np.interp(z, [.86, .95, 1.06, 1.18, 1.32, 1.42], [.86, .80, .70, .86, .93, .85]); sy = np.interp(z, [.86, .95, 1.06, 1.18, 1.32, 1.42], [.82, .74, .62, .86, .92, .78]); q[:, 0] += P[:, 0] * (sx - 1) * T; q[:, 1] += (P[:, 1] - .03) * (sy - 1) * T
        for s in 'LR':
            A, G = side(W, s); limb(q, P, A[:, 0], J['arm' + s], J['fore' + s], .74, .66); limb(q, P, A[:, 1], J['fore' + s], J['hand' + s], .70, .78); d = J['hand' + s] - J['arm' + s]; t = (P - J['arm' + s]) @ d / (d @ d); q += d * (.30 * np.clip(t, 0, 1) * A.sum(1))[:, None]; h = J['hand' + s]; dn = d / np.linalg.norm(d); l = np.maximum(0, (P - h) @ dn); q += dn * (l * .62 * A[:, 2])[:, None]; about(q, P, A[:, 2] * sstep(l, 0, .05), h, 1.10); limb(q, P, G[:, 0], J['thigh' + s], J['shin' + s], .70, .72); limb(q, P, G[:, 1], J['shin' + s], J['foot' + s], .70, .82); about(q, P, G[:, 2], np.array([J['foot' + s][0], J['foot' + s][1], 0]), (1., 1.14, 1.)); q[:, 0] -= (1 if s == 'L' else -1) * .012 * A.sum(1)
        nk = np.exp(-((z - 1.44) / .045) ** 2) * (H + T); q[:, 0] -= P[:, 0] * .22 * nk; q[:, 1] -= (P[:, 1] - .0) * .2 * nk; f = sstep(z, 1.36, 1.52) * (H + T); q[:, 2] += .040 * f; q[:, 1] -= .030 * f; return q
    for o in (B.hi, B.lo): c = zdisp(co(o), vreg(o, 'head').astype(float), 'm'); set_co(o, c + (c - co(o)) * 0 + (zdisp(c, vreg(o, 'head').astype(float), 'm') - c) * .8)
    B.warp(fn); J = B.J; c, n, r = co(B.hi).astype(float), vn(B.hi), B.rest_of(B.hi); T = B.F['m_hi'][:, [0, 1]].sum(1); ax = np.abs(r[:, 0])
    # ซี่โครง กระดูกสันหลัง สะบัก กระดูกเชิงกราน
    ph = (r[:, 2] + .42 * ax * sstep(-r[:, 1], -.10, .08) - .20 * ax * sstep(r[:, 1], .02, .1)) / .0345; band = sstep(r[:, 2], 1.09, 1.14) * sstep(-r[:, 2], -1.385, -1.33) * sstep(ax, .018, .045); d = .0080 * (np.cos(ph * 2 * np.pi) - .35) * band * T; sp = np.exp(-(r[:, 0] / .010) ** 2) * sstep(r[:, 1], .02, .06); d += sp * T * (.004 + .010 * np.clip(np.cos(r[:, 2] * 2 * np.pi / .043), 0, 1)); d -= .006 * np.exp(-((ax - .026) / .012) ** 2) * sstep(r[:, 1], .03, .07) * T
    d += .015 * gauss(np.c_[ax, r[:, 1], r[:, 2]], (.085, .11, 1.31), .036) * T + .012 * gauss(np.c_[ax, r[:, 1], r[:, 2]], (.095, -.06, .98), .030) - .016 * gauss(np.c_[ax, r[:, 1], r[:, 2]], (.055, -.10, 1.07), .055)
    for k in ('foreL', 'foreR', 'shinL', 'shinR', 'handL', 'handR'): d += .0075 * gauss(r, J0[k], .036)
    d += .0016 * (noise3(c, 60, 12, 2) - .5); set_co(B.hi, c + n * d[:, None]); kz = J0['shinL'][2]; B.wear['shorts'] = ragged(B.wear['shorts'], kz + .20, .075, 13, f=12)
    c = co(B.wear['shorts']).astype(float); k = sstep(c[:, 2], .93, 1.0)[:, None]; c[:, :2] = c[:, :2] * (1 - .14 * k) + np.array([0, .02]) * .14 * k; set_co(B.wear['shorts'], c); hc = np.array([0, -.047 + (J['head'] - J0['head'])[1], LAND['m']['ez'] + .028 + (J['head'] - J0['head'])[2]]); rnd = rng(5)
    def out_(p): q = p - hc; d = np.linalg.norm(q * [1 / .098, 1 / .127, 1 / .120]); return hc + q * (np.clip(d, 1.0, 1.06) if p[2] > J['head'][2] + .03 else max(1., d)) / max(d, .3)
    def tress(n, seg_): return [strand(hc + np.array([math.sin(a) * .060, -math.cos(a) * .080, .070]), (math.sin(a), -math.cos(a), .2), .24 + .22 * rnd.rand(), .010, seg_, rnd, out_, .8, .45) for a in [-2.2, -1.2, 1.4, 2.5, 3.0, -.5, .8, -2.8, 1.9, -1.7][:n]]
    K0, K1 = locks(tress(10, 6), 'k0'), locks(tress(5, 3), 'k1'); hang(K0, J); hang(K1, J)
    def paint(n_, P, P0, N, N0, C, reg, high):
        if n_ == 'skin':
            c, a = paint_skin(P0, N, reg, 'm', J0, True, 12); c = dye(c, a, (.66, .66, .58)); n1 = noise3(P, 9, 110, 3); lim = B_far(P0, J0); c = mix(c, (.13, .11, .12), .86 * sstep(lim + .22 * (n1 - .5), .60, 1.02)); c = mix(c, (.42, .28, .30), .4 * sstep(n1, .48, .7)); rb = np.exp(-((P0[:, 2] - 1.24) / .12) ** 2) * sstep(-N[:, 1] * 0 + .5, .2, .4); c = mix(c, (.40, .30, .30), .25 * rb); c = gore(P, c, .9 * (reg == 0) * np.exp(-((P0[:, 2] - 1.47) / .035) ** 2) * sstep(-P0[:, 1], .05, .11) + .55 * np.isin(reg, [8, 9, 6, 7]) * n1 * 1.5, 111); c = gore(P, c, .62 * np.exp(-((P0[:, 2] - 1.33) / .08) ** 2) * sstep(-P0[:, 1], .02, .1), 112); return socket(P0, grime(P, dry(c), .7, 113), 'm', .8), np.zeros(len(P))
        c, a = paint_wear(n_, P0, N, N0 * [.9, 1, 1], C, J0, 'm', high, LAND['m']); c = dye(c, a, (.36, .27, .20)); return gore(P, grime(P, c, .9, 114), .5 * noise3(P, 7, 115, 2), 116), np.zeros(len(P))
    for o in (B.hi, B.lo): c, z = co(o).astype(float), B.rest_of(o)[:, 2]; k = (sstep(-z, -1.010, -.955) * sstep(z, .80, .90))[:, None]; m = np.array([0, .02]); c[:, :2] = m + (c[:, :2] - m) * (1 - .17 * k); set_co(o, c) # หดผิวใต้ขอบกางเกง กันทะลุตอนงอสะโพก
    r, z0 = fattr(B.lo, 'reg'), B.rest[np.array([p.vertices[0] for p in B.lo.data.polygons])]; keep = np.isin(r, [0, 1, 2, 4, 5, 6, 7, 8, 9, 12, 13, 14, 15]) & ~(np.isin(r, [2]) & (z0[:, 2] < .968)) | (np.isin(r, [10, 11]) & (z0[:, 2] < .775))
    def jobs(k):
        rg = lambda o, *n: np.isin(fattr(o, 'reg'), [R[q] for q in n]); T = [(lambda o: rg(o, 'head'), 860, 210), (lambda o: rg(o, 'chest', 'belly'), 900, 240)]
        for s in 'LR': T += [(lambda o, s=s: rg(o, 'hand' + s), 330, 96), (lambda o, s=s: rg(o, 'arm' + s, 'fore' + s), 170, 58), (lambda o, s=s: rg(o, 'thigh' + s, 'shin' + s), 150, 54), (lambda o, s=s: rg(o, 'foot' + s), 180, 54)]
        return [(f, a if k == 0 else b_) for f, a, b_ in T]
    return assemble('crawler', B, keep, jobs, {'shorts': (300, 100, .8)}, paint, (.80, .75), hair=(K0, K1, (.13, .115, .105)), iris=(1.3, 1.25, .7))
def B_far(P0, J):
    """0 ที่ลำตัว ถึง 1+ ที่ปลายนิ้วมือนิ้วเท้า"""
    out = np.zeros(len(P0))
    for s, sg in (('L', 1), ('R', -1)):
        m = P0[:, 0] * sg > 0; d = J['hand' + s] - J['arm' + s]; t = (P0 - J['arm' + s]) @ d / (d @ d); arm = np.abs(P0[:, 0]) > .15 + .12 * np.clip((1.3 - P0[:, 2]) / .4, 0, 1); out = np.where(m & arm, t, out); out = np.where(m & ~arm & (P0[:, 2] < .5), 1.1 - P0[:, 2] / .45 * .75, out)
    return out

if __name__ == '__main__':
    for a in sys.argv[sys.argv.index('--') + 1:]: globals()[a]()
