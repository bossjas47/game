"""ของที่สวมใส่: ผม หมวก รองเท้า กระเป๋า เสื้อเกราะ ฯลฯ ปั้นด้วย SDF ให้เข้ากับหุ่นแต่ละเพศ"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import *
from mathutils import kdtree
import openvdb as vdb

rng = np.random.RandomState
def norm(v): return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))

# ───────────── เครื่องมือปั้นเพิ่มเติม ─────────────
def near(S, lo, hi):
    """กรอบย่อยของเนื้อดิน (แก้ในที่) ทำให้เติมเส้นเล็ก ๆ จำนวนมากได้เร็ว"""
    i0 = np.clip(np.floor((np.array(lo) - S.lo) / S.step).astype(int), 0, S.n - 1); i1 = np.clip(np.ceil((np.array(hi) - S.lo) / S.step).astype(int) + 1, 1, S.n); t = object.__new__(Sculpt); t.lo = S.lo; t.step = S.step
    sl = tuple(slice(a, max(a, b)) for a, b in zip(i0, i1)); t.X, t.Y, t.Z, t.d = S.X[sl], S.Y[sl], S.Z[sl], S.d[sl]; return t
def lock(S, pts, k=.003):
    for p, q in zip(pts[:-1], pts[1:]):
        r = max(p[3], q[3]) + k + S.step * 2; t = near(S, np.minimum(p[:3], q[:3]) - r, np.maximum(p[:3], q[:3]) + r)
        if t.d.size: t.d[...] = smin(t.d, t.cone(p[:3], q[:3], p[3], q[3]), k)
def poly2(u, v, P):
    """ระยะถึงรูปหลายเหลี่ยม 2 มิติ (ลบ = ข้างใน)"""
    P = np.asarray(P, np.float32); d = np.full(u.shape, 1e9, np.float32); s = np.ones(u.shape, np.float32)
    for i in range(len(P)):
        a, b = P[i], P[i - 1]; e = b - a; wx, wy = u - a[0], v - a[1]; h = np.clip((wx * e[0] + wy * e[1]) / max(1e-12, e @ e), 0, 1); d = np.minimum(d, (wx - e[0] * h) ** 2 + (wy - e[1] * h) ** 2)
        c1, c2, c3 = v >= a[1], v < b[1], e[0] * wy > e[1] * wx; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s * np.sqrt(d)
def lathe(S, c, P, sx=1., sy=1.): return poly2(np.hypot((S.X - c[0]) / sx, (S.Y - c[1]) / sy), S.Z - c[2], P) * min(sx, sy)
def box(S, c, h, r=.01, rot=0.):
    x, y, z = S.X - c[0], S.Y - c[1], S.Z - c[2]
    if rot: ca, sa = math.cos(rot), math.sin(rot); y, z = ca * y + sa * z, -sa * y + ca * z
    q = [np.abs(x) - h[0] + r, np.abs(y) - h[1] + r, np.abs(z) - h[2] + r]; return np.sqrt(sum(np.maximum(k, 0) ** 2 for k in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def sdf_of(S, o, band=.12):
    """สนามระยะจากเมชจริง (ร่างกาย) บนกริดเดียวกับเนื้อดิน"""
    me = o.data; me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); g = vdb.FloatGrid.createLevelSetFromPolygons(((co(o) - S.lo) / S.step).astype(np.float64), triangles=t.reshape(-1, 3).astype(np.uint32), halfWidth=band / S.step)
    a = np.empty(S.n, np.float32); g.copyToArray(a, ijk=(0, 0, 0)); return a * S.step
def sample(S, F, p):
    """ค่าและแนวลาดของสนาม F ที่จุด p (Nx3)"""
    q = np.clip((p - S.lo) / S.step, 0, np.array(S.n) - 2.001); i = q.astype(int); f = q - i; v = 0
    g = np.zeros((len(p), 3)); C = {}
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): C[a, b, c] = F[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c]
    w = lambda k, a: f[:, k] if a else 1 - f[:, k]
    for (a, b, c), x in C.items():
        v = v + x * w(0, a) * w(1, b) * w(2, c); g[:, 0] += x * (1 if a else -1) * w(1, b) * w(2, c); g[:, 1] += x * (1 if b else -1) * w(0, a) * w(2, c); g[:, 2] += x * (1 if c else -1) * w(0, a) * w(1, b)
    return v, norm(g)
def prune(S, o, F, lim):
    """ลบหน้าที่จมอยู่ในตัว มองไม่เห็นในเกม"""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); c = np.array([f.calc_center_median()[:] for f in bm.faces]); v, _ = sample(S, F, c); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.nonzero(v < lim)[0]], context='FACES')
    # เก็บเฉพาะก้อนใหญ่
    seen = set(); isl = []
    for v0 in bm.verts:
        if v0 in seen: continue
        st = [v0]; seen.add(v0); q = []
        while st:
            x = st.pop(); q.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y not in seen: seen.add(y); st.append(y)
        isl.append(q)
    big = max(map(len, isl)); bmesh.ops.delete(bm, geom=[v for q in isl if len(q) < big * .05 for v in q], context='VERTS'); bm.to_mesh(o.data); bm.free(); return shade(o)

class Head:
    """พื้นที่ทำงานรอบศีรษะของเพศหนึ่ง ๆ พร้อมสนามระยะหัว"""
    def __init__(s, sex, body, step=.0024, low=1.30):
        s.sex = sex; top = co(body)[:, 2].max(); s.top = top; s.dz = top - 1.684; s.k = 1. if sex == 'm' else .97; s.S = lambda low=low, w=.17, st=step: Sculpt((-w, -.23, low + s.dz), (w, .19, 1.80 + s.dz), st); s.body = body; s.C = np.array([0, -.047, 1.602 + s.dz])
    def new(s, **k): S = s.S(**k); s.H = sdf_of(S, s.body, .09); return S

def hairline(phi, sex):
    """ความสูงของแนวผมเหนือกลางหัว (0 = ด้านหน้า, ±pi = ท้ายทอย)"""
    a = np.abs(phi); return np.interp(a, [0, .45, .8, 1.15, 1.45, 1.7, 2.1, 2.6, 3.15], [.036, .034, .020, .004, -.030, -.022, -.044, -.066, -.070] if sex == 'm' else [.034, .032, .020, .004, -.026, -.020, -.044, -.070, -.074])

def hair(hd, style):
    """ปั้นทรงผมจากช่อผมที่ไหลตามทิศบนหนังศีรษะ คืน (เมช, ข้อมูลช่อผมสำหรับลงสี)"""
    sex = hd.sex; long_ = style in ('long', 'pony'); S = hd.new(low=1.16 if long_ else 1.42, st=.0030 if long_ else .0024); H = hd.H; C = hd.C; r = rng(hash(style) % 1000 if False else {'short': 3, 'side': 5, 'mess': 8, 'buzz': 2, 'long': 11, 'pony': 13, 'bun': 17, 'bob': 19}[style]); W = C + np.array([.012, .062, .062])
    phi = np.arctan2(S.X, -(S.Y - C[1])); zl = C[2] + hairline(phi, sex); cap = {'short': .0065, 'side': .007, 'mess': .008, 'buzz': .0036, 'long': .0095, 'pony': .0065, 'bun': .0065, 'bob': .010}[style]; up = sstep(S.Z, zl - .002, zl + (.03 if style != 'buzz' else .012)); side = sstep(S.Z, C[2] + .005, C[2] + .05)
    if style in ('short', 'side'): cap = cap * (.45 + .55 * side)
    S.d = np.where(S.Z > zl - .006, H - (cap + .004) * up + .004, .05).astype(np.float32)
    # รากผม: สุ่มบนผิวศีรษะเหนือแนวผม
    M = {'short': 240, 'side': 230, 'mess': 260, 'buzz': 0, 'long': 230, 'pony': 230, 'bun': 230, 'bob': 230}[style]
    i = np.arange(M * 3) + .5; ph = np.pi * (1 + 5 ** .5) * i; ct = 1 - 1.45 * i / (M * 3); st_ = np.sqrt(np.maximum(0, 1 - ct ** 2)); d = np.c_[st_ * np.sin(ph), -st_ * np.cos(ph), ct]; p = C + d * np.array([.075, .1, .085]) if M else np.zeros((0, 3)); info = []
    if M:
        for _ in range(8): v, g = sample(S, H, p); p = p - g * v[:, None]
        a = np.arctan2(p[:, 0], -(p[:, 1] - C[1])); keep = p[:, 2] > C[2] + hairline(a, sex) + .004
        if style == 'short': keep &= p[:, 2] > C[2] + .012
        p = p[keep]; p = p[r.permutation(len(p))[:M]]; n = len(p); q = p - C; rnd = r.rand(n, 6); up_ = sstep(p[:, 2], C[2] + .0, C[2] + .055)[:, None]
        away = norm(p - W); down = np.array([0, 0, -1.]); part = .03 if sex == 'm' else .008; sx = np.where(p[:, 0:1] > part, 1., -1.)
        L, R0, lift, steps = {'short': (.040, .0082, .006, 4), 'side': (.066, .0085, .007, 5), 'mess': (.060, .0092, .011, 5), 'long': (.34, .0125, .007, 12), 'pony': (.13, .0085, .004, 7), 'bun': (.13, .0085, .004, 7), 'bob': (.19, .0125, .008, 9)}[style]
        front = sstep(-q[:, 1:2], .02, .07)
        bk = sstep(q[:, 1:2], .015, .075); flat = np.c_[1 - .88 * bk, np.ones(n), np.ones(n)]
        if style == 'short': dr = norm(away + np.array([.35, -.25, .0]) * up_ + (rnd[:, :3] - .5) * .5)
        elif style == 'side': dr = norm(np.c_[-sx * .0 - np.where(p[:, 0:1] < part, 1., -.7), np.full((n, 1), .42), -.15 - .9 * bk] * flat + (rnd[:, :3] - .5) * .2)
        elif style == 'mess': dr = norm(away * .8 + (rnd[:, :3] - .5) * 1.5 + down * .2)
        elif style in ('long', 'bob'): dr = norm(np.c_[sx[:, 0] * 1.0, .30 + .4 * (1 - front[:, 0]), -.4 - .8 * bk[:, 0]] * flat + (rnd[:, :3] - .5) * .16)
        else: K = C + (np.array([0, .108, .012]) if style == 'pony' else np.array([0, .098, .048])); dr = norm(K - p)
        ln = L * (.75 + .5 * rnd[:, 3]); P = [p.copy()]; x = p.copy(); dd = dr.copy()
        for s in range(steps):
            t = (s + 1) / steps
            if style in ('pony', 'bun'): dd = norm(K - x); stp = np.minimum(ln / steps, np.linalg.norm(K - x, axis=1) * .5)
            else: dd = norm(dd + down * {'short': .10, 'side': .16, 'mess': .12, 'long': .75, 'bob': .62}[style] + (r.rand(n, 3) - .5) * {'short': .3, 'side': .12, 'mess': .55, 'long': .10, 'bob': .08}[style]); stp = ln / steps
            x = x + dd * stp[:, None]; v, g = sample(S, H, x); want = lift * (1. if style != 'mess' else (.6 + 1.6 * t * rnd[:, 4])); fix = np.maximum(0, want - v); x = x + g * fix[:, None]
            if style == 'long' : x[:, 1] = np.where((x[:, 2] < C[2] - .09) & (x[:, 1] < C[1] + .035), x[:, 1] + .010, x[:, 1])
            if style == 'bob': x += -(x - C) * np.array([1, 1, 0]) * (.07 * (t > .7))
            dd = norm(x - P[-1]); P.append(x.copy())
        P = np.array(P).transpose(1, 0, 2); t = np.linspace(0, 1, steps + 1); prof = np.interp(t, [0, .25, .7, 1], [.75, 1, .85, .22] if style not in ('long', 'bob') else [.7, 1, 1, .45]); rad = R0 * (.75 + .5 * rnd[:, 5:6]) * prof[None]
        for j in range(n): lock(S, np.c_[P[j], rad[j]], .0028); info.append((P[j], j))
        extra = []
        if style == 'pony':
            for j in range(26):
                a = r.rand() * 6.28; o = np.array([math.cos(a), math.sin(a) * .7, 0]) * .016 * r.rand() ** .5; b = K + np.array([0, .004, 0]); q_ = [b + o * .4]; v_ = np.array([0, .5, .25]) + o * 6
                for s in range(9): v_ = v_ + np.array([0, -.03, -.34]); v_ /= np.linalg.norm(v_); q_.append(q_[-1] + v_ * .026 * (.8 + .5 * r.rand()) + o * [.16, .10, .05, .02, 0, -.02, -.05, -.08, -.1][s])
                q_ = np.array(q_); extra.append(np.c_[q_, .0085 * np.interp(np.linspace(0, 1, 10), [0, .2, .7, 1], [.7, 1, .9, .25])])
            S.add(S.ell(K, (.017, .013, .017)), .004)
        if style == 'bun':
            for j in range(15):
                a0 = j / 15 * 6.28; q_ = [];
                for s in range(8): a = a0 + s * .42; b = -1.2 + s * .36; q_.append(K + np.array([0, .024, .004]) + np.array([math.cos(a) * math.cos(b) * .033, math.sin(b) * .028, math.sin(a) * math.cos(b) * .033]))
                extra.append(np.c_[np.array(q_), np.full(8, .0095)])
            S.add(S.ell(K + np.array([0, .024, .004]), (.030, .025, .030)), .004)
        for j, e in enumerate(extra): lock(S, e, .0022); info.append((e[:, :3], 1000 + j))
        if style in ('long', 'bob', 'pony', 'bun', 'side'): # เปิดหน้า ไม่ให้ผมบังตา
            f = box(S, (0, C[1] - .11, C[2] - .035), (.052, .05, .068), .02); S.d = smax(S.d, -f, .008)
    o = S.mesh('hair_' + style); prune(S, o, H, .0008); smooth(o, 1, .5); return o, info

def hats(hd):
    """หมวกทุกแบบ คืน {ชื่อ: เมช}"""
    out = {}; C = hd.C; z = C[2]; k = hd.k
    def fin(n, S, lim=.004): o = S.mesh(n); prune(S, o, hd.H, lim); out[n] = o; return o
    base = [0, C[1], 0]
    # หมวกแก๊ป
    S = hd.new(low=1.50); th = np.arctan2(S.X, -(S.Y - C[1])); d = S.ell((0, C[1] + .002, z + .018), (.093 * k, .118 * k, .088)); d = smax(d, (z + .020) - S.Z, .003); S.d = d.astype(np.float32); S.d += (.0011 * np.exp(-(((np.mod(th + np.pi / 6, np.pi / 3) - np.pi / 6) * np.hypot(S.X, S.Y - C[1])) / .0022) ** 2) * (S.Z < z + .1)).astype(np.float32); S.add(S.ell((0, C[1] + .002, z + .106), (.008, .008, .005)), .002)
    x = S.X; y = S.Y - (C[1] - .10 * k); br = poly2(x, y, [(-.082, .045), (-.088, .0), (-.078, -.045), (-.05, -.072), (0, -.080), (.05, -.072), (.078, -.045), (.088, 0), (.082, .045)]); zc = z + .026 - 3.2 * x ** 2 + y * .18; S.add(smax(br, np.abs(S.Z - zc) - .0032, .002), .003); fin('cap', S)
    # หมวกนิรภัยช่าง
    S = hd.new(low=1.50); d = S.ell((0, C[1] + .004, z + .012), (.108 * k, .134 * k, .108)); d = smax(d, (z + .012) - S.Z, .003); S.d = d.astype(np.float32)
    for q in (0, -.028, .028): S.add(smax(S.ell((q, C[1] + .004, z + .014), (.010, .132 * k, .113 - abs(q) * .12)), (z + .055) - S.Z, .008), .004)
    x, y = S.X, S.Y - (C[1] + .004); e = np.hypot(x / (.118 * k), y / np.where(y < 0, .180 * k, .148 * k)) - 1; S.add(smax(e * .12, np.abs(S.Z - (z + .017 + np.where(y < 0, y * .12, 0))) - .0035, .002), .004); fin('hardhat', S)
    # งอบ
    S = hd.new(low=1.50, w=.24, st=.0034); c = (0, C[1], z); P = [(0, .150), (.052, .148), (.062, .134), (.066, .112), (.12, .074), (.185, .022), (.205, -.002), (.202, -.008), (.18, .012), (.115, .062), (.06, .098), (0, .10)]; S2 = Sculpt((-.25, C[1] - .25, z - .03), (.25, C[1] + .25, z + .18), .0034); S2.d = lathe(S2, c, P).astype(np.float32); r_ = np.hypot(S2.X, S2.Y - C[1]); a = np.arctan2(S2.X, S2.Y); S2.d += (.0010 * np.sin(r_ * 2 * np.pi / .0125) * (r_ > .06) + .0008 * np.sin(a * 40)).astype(np.float32); out['ngob'] = S2.mesh('ngob')
    # มงคล/ผ้าคาดหัว
    S = hd.new(low=1.45); zz = S.Z - (z + .030 + .10 * (S.Y - C[1])); S.d = smax(hd.H - .0115, np.abs(zz) - .0105, .005).astype(np.float32); S.d += (.0014 * np.sin((np.arctan2(S.X, S.Y - C[1]) * .1 + zz * 1.) * 2 * np.pi / .012)).astype(np.float32); K = np.array([0, .066, z + .04]); S.add(S.ell(K, (.016, .012, .014)), .004)
    for sx in (-1, 1): S.add(S.tube([(*K, .008), (sx * .018, .078, z + .005, .007), (sx * .026, .080, z - .045, .0065), (sx * .024, .076, z - .085, .005)], .004), .003)
    fin('band', S)
    # หมวกเชฟ
    S = hd.new(low=1.50); th = np.arctan2(S.X, S.Y - C[1]); r_ = np.hypot(S.X, (S.Y - C[1]) / 1.22); puff = .020 * sstep(S.Z, z + .075, z + .12) * (1 - .35 * sstep(S.Z, z + .14, z + .17)); pl = .0035 * np.abs(np.sin(th * 11)) * sstep(S.Z, z + .068, z + .10); d = np.maximum(r_ - (.083 * k + puff - pl), np.maximum((z + .022) - S.Z, S.Z - (z + .165))); S.d = smax(r_ - (.083 * k + puff - pl), np.maximum((z + .022) - S.Z, S.Z - (z + .162)), .022).astype(np.float32); fin('chef', S)
    # หมวกตำรวจทรงหม้อตาล
    S = Sculpt((-.18, C[1] - .22, z - .02), (.18, C[1] + .19, z + .14), .0026); hd.H = sdf_of(S, hd.body, .09); sy = 1.18; tilt = -(S.Y - C[1]) * .16; Z0 = S.Z; S.Z = Z0 - tilt; P = [(0, .100), (.09, .092), (.118, .078), (.121, .070), (.086, .048), (.085, .020), (0, .020)]; S.d = lathe(S, (0, C[1], z), np.array(P) * [k, 1], 1, sy).astype(np.float32); S.add(lathe(S, (0, C[1], z), np.array([(.118, .080), (.124, .076), (.118, .070)]) * [k, 1], 1, sy), .002); S.Z = Z0
    x = S.X; y = S.Y - (C[1] - .092 * k); br = poly2(x, y, [(-.078, .03), (-.074, -.015), (-.05, -.046), (0, -.058), (.05, -.046), (.074, -.015), (.078, .03)]); S.add(smax(br, np.abs(S.Z - (z + .030 - 2.4 * x ** 2 + y * .55)) - .0028, .002), .002); S.add(S.ell((0, C[1] - .118 * k, z + .064), (.013, .006, .016)), .002); fin('police', S)
    # หมวกกันน็อก
    S = Sculpt((-.17, C[1] - .20, z - .14), (.17, C[1] + .19, z + .15), .0028); hd.H = sdf_of(S, hd.body, .09); c = np.array([0, C[1] + .004, z - .002]); d = smin(S.ell(c + [0, 0, .006], (.128, .152, .128)), S.ell(c + [0, -.03, -.068], (.105, .118, .062)), .03); d = smax(d, (z - .118) - S.Z, .012); S.d = d.astype(np.float32); vis = smax(np.abs(S.Z - (z - .018)) - .040, (S.Y - (C[1] - .035)), .01); S.cut(smax(vis, -(d + .009), .004), .003); S.add(smax(d - .004, np.abs(S.Z - (z + .032)) - .003, .003), .002)
    for sx in (-1, 1): S.add(S.ell((sx * .124, C[1] - .015, z - .004), (.010, .020, .020)), .003)
    fin('moto', S, .006)
    # หมวกพยาบาล
    S = hd.new(low=1.55); t = S.Z - (z + .066 - (S.Y - C[1]) * .16); fr = -(S.Y - (C[1] - .016)); wd = np.abs(S.X) - (.058 + t * .5); S.d = smax(smax(np.abs(S.Y - (C[1] - .030 - t * .35 + 5. * S.X ** 2)) - .0048, np.abs(t - .012) - .026, .004), wd, .006).astype(np.float32); S.add(smax(smax(hd.H - .014, np.abs(S.Y - (C[1] - .012)) - .026, .006), (z + .055) - S.Z, .006), .008); fin('nurse', S, .008)
    return out

class Torso:
    """พื้นที่ทำงานรอบลำตัว ใช้หุ่น + เสื้อเป็นผิวอ้างอิง"""
    def __init__(s, sex, man, out, J): s.sex, s.body, s.man, s.J = sex, man, out, J; s.w = J['chest'][2] - .05; s.sh = J['armL'][2]; s.nk = J['head'][2] - .04
    def new(s, lo=(-.27, -.27, .78), hi=(.27, .40, 1.50), st=.0042): S = Sculpt(lo, hi, st); s.T = sdf_of(S, s.man, .16); return S

def trunk_only(o):
    """ลำตัวไม่มีแขน ปิดรูที่หัวไหล่ ใช้วัดระยะของเสื้อกั๊กและสายกระเป๋า"""
    t = dup(o, 'trunk'); r = fattr(t, 'reg'); bm = bmesh.new(); bm.from_mesh(t.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if r[f.index] in (4, 5, 6, 7, 8, 9)], context='FACES')
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(t.data); bm.free(); t.hide_render = True; return t

def body_gear(to, only=None):
    """ของสวมทับเสื้อ ผิวอ้างอิง T = ผิวนอกสุดของเสื้อทุกแบบ (0 = ผิวเสื้อ)"""
    out = {}; J = to.J; w, sh, nk = to.w, to.sh, to.nk; f = to.sex == 'f'; a = .118 if f else .135; top = nk - .012; want = lambda n: only is None or n in only
    def fin(n, S, lim=.0, base=None): o = S.mesh(n); prune(S, o, to.T if base is None else base, lim); out[n] = o; return o
    def trunk(S, bottom): # ขอบเขตลำตัวไม่รวมแขน ช่องคอ และแนวคอวีด้านหน้า
        arm = np.abs(S.X) - np.interp(S.Z, [bottom, sh - .13, sh - .03, sh + .04, sh + .2], [.4, .4, a + .040, a + .008, a]).astype(np.float32); d = smax(smax(arm, bottom - S.Z, .006), S.Z - top, .004); n = np.hypot(S.X / 1.05, S.Y - .004) - .088 + np.maximum(0, nk - .06 - S.Z) * 1.2; nv = np.where(S.Y < .0, np.abs(S.X) * 1.3 - (S.Z - (nk - .17)) * .60, 1.); return d, n, nv
    cb = co(to.man)[vreg(to.man, 'belly', 'pelvis', 'thighL', 'thighR')]
    tr = trunk_only(to.body)
    # เสื้อกั๊กสะท้อนแสง
    if want('reflect'):
        S = to.new(); T = to.T = sdf_of(S, tr, .14); d, n, nv = trunk(S, w - .07); S.d = smax(smax(T - .009, d, .005), -n, .004).astype(np.float32); S.cut(np.where(S.Y < 0, nv, 1.), .004); S.cut(np.where(S.Y < 0, np.abs(S.X) - .0035, 1.), .002); fin('reflect', S, .003)
    # เกราะ
    if want('vest'):
        S = to.new(); T = to.T = sdf_of(S, tr, .14); d, n, nv = trunk(S, w + .02); d = np.maximum(d, np.abs(S.X) - (.158 if f else .182)); S.d = smax(smax(T - .017, d, .010), -n + .004, .008).astype(np.float32); S.cut(np.where(S.Y < 0, nv + .03, 1.), .008)
        for x0, z0, h in ((-.075, w + .085, (.035, .018, .046)), (.0, w + .085, (.034, .018, .046)), (.075, w + .085, (.035, .018, .046)), (.066, w + .225, (.040, .010, .032))): yy = (S.Y[0, :, 0])[np.argmax(T[int((x0 - S.lo[0]) / S.step), :, int((z0 - S.lo[2]) / S.step)] < .017)]; S.add(box(S, (x0, yy - .004, z0), h, .008), .003)
        S.d += (.0010 * np.sin(S.Z * 2 * np.pi / .022) * (S.Z < w + .30) * (S.Z > w + .13)).astype(np.float32); fin('vest', S, .004)
    # ผ้ากันเปื้อน: อกโค้งตามตัว ช่วงล่างทิ้งตรง
    if want('apron'):
        S = Sculpt((-.26, -.32, .46), (.26, .2, sh + .02), .0045); T = to.T = sdf_of(S, to.man, .16); Z = np.linspace(.46, w + .02, 16); V = silhouette(cb, Z, .0); hz = Z > w - .16; V[~hz] = V[hz][0]; V[:, 0] = np.maximum(V[:, 0] * 1.3, .23); rx, ry, yc = [np.interp(S.Z, Z, V[:, i]) for i in range(3)]; el = (np.hypot(S.X / rx, (S.Y - yc) / ry) - 1) * np.minimum(rx, ry); t = sstep(S.Z, w - .12, w - .02); base = (el * (1 - t) + np.minimum(T, el + .02 * t) * t).astype(np.float32); wd = np.interp(S.Z, [.46, .55, w - .02, w + .02, w + .05, sh - .05], [.165, .172, .168, .150, .108, .080])
        S.d = smax(smax(base - .011 - .004 * np.sin(S.X * 55 + 1) * sstep(-S.Z, -.8, -.5), np.abs(S.X) - wd, .006), S.Y - .01, .004).astype(np.float32); S.d = smax(smax(S.d, S.Z - (sh - .045), .006), .50 - S.Z, .006); S.add(smax(smax(T - .012, np.abs(S.Z - (w - .005)) - .013, .003), S.Y - .15, .003), .003); fin('apron', S, .004, base)
    # เนกไท
    if want('tie'):
        S = to.new((-.1, -.27, w - .02), (.1, .05, nk + .03), .0028); T = to.T; wd = np.interp(S.Z, [w + .0, w + .03, w + .10, nk - .06], [.002, .030, .026, .013]); S.d = smax(smax(T - .008, np.abs(S.X) - wd, .003), np.maximum((w + .01) - S.Z, S.Z - (nk - .045)), .004).astype(np.float32); S.d = np.where(S.Y < 0, S.d, .05).astype(np.float32); j = int((nk - .040 - S.lo[2]) / S.step); yy = S.Y[0, :, 0][np.argmax(T[S.n[0] // 2, :, j] < .004)]; S.add(S.ell((0, yy + .002, nk - .040), (.017, .012, .016)), .004); fin('tie', S, .002)
    # ผ้าขาวม้าคาดเอว
    if want('sash'):
        S = to.new((-.27, -.29, w - .32), (.27, .26, w + .10), .0042); T = to.T; V = silhouette(cb, [w - .02], .05)[0]; zz = S.Z - (w - .015 + .02 * S.X); S.d = smax(smax(T - .017, np.abs(zz) - .038, .016), np.hypot(S.X / V[0], (S.Y - V[2]) / V[1]) * V[1] - V[1], .004).astype(np.float32); S.d += (.0035 * np.sin((zz + .3 * S.X * np.sign(S.Y)) * 2 * np.pi / .021)).astype(np.float32); j = int((w - .01 - S.lo[2]) / S.step); i = int((.06 - S.lo[0]) / S.step); yy = S.Y[0, :, 0][np.argmax(T[i, :, j] < .016)]; S.add(S.ell((.06, yy, w - .015), (.030, .022, .026)), .008)
        for dx, L in ((-.012, .20), (.028, .26)):
            for q in range(3): S.add(S.tube([(.06 + dx * .5, yy - .004, w - .03, .012), (.06 + dx * 1.3 + (q - 1) * .016, yy - .010, w - .11, .010), (.06 + dx * 1.7 + (q - 1) * .022, yy - .002, w - .03 - L, .008)], .006), .005)
        fin('sash', S, .001)
    # เป้ / กระเป๋า
    def straps(S, T, x0, x1, off, low): return smax(smax(smax(T - off, np.abs(np.abs(S.X) - (x0 + x1) / 2 - .10 * np.maximum(0, sh - .1 - S.Z)) - (x1 - x0) / 2, .004), low - S.Z, .006), S.Z - top - .02, .004)
    bk = .110 if not f else .088
    if want('bagS'):
        S = to.new((-.24, -.29, w - .06), (.24, .38, sh + .16), .0046); T = to.T; st = straps(S, T, .074, .110, .015, w + .14); S.d = np.where(S.Y < bk + .06, st, .05).astype(np.float32); zc = w + .20
        S.add(box(S, (0, bk + .075, zc), (.140, .070, .19), .050), .004); S.add(box(S, (0, bk + .150, zc - .07), (.100, .030, .085), .026), .006); S.cut(smax(np.abs(S.Z - (zc + .085 - .35 * (S.Y - bk - .07))) - .0022, -(S.Y - bk - .02), .001) , .002); S.add(S.tube([(-.03, bk + .06, zc + .185, .006), (-.02, bk + .07, zc + .22, .006), (.02, bk + .07, zc + .22, .006), (.03, bk + .06, zc + .185, .006)], .003), .004); fin('bagS', S, .001)
    if want('bagL'):
        S = to.new((-.29, -.29, w - .22), (.29, .48, sh + .30), .0052); T = to.T; st = straps(S, T, .072, .118, .019, w + .10); V = silhouette(cb, [w - .02], .06)[0]; hipb = smax(smax(T - .017, np.abs(S.Z - (w - .02)) - .024, .008), np.hypot(S.X / V[0], (S.Y - V[2]) / V[1]) * V[1] - V[1], .004); S.d = np.minimum(np.where(S.Y < bk + .06, st, .05), hipb).astype(np.float32); zc = w + .19
        S.add(box(S, (0, bk + .105, zc), (.158, .095, .27), .060), .006); S.add(box(S, (0, bk + .205, zc - .09), (.115, .032, .11), .030), .008); S.add(box(S, (0, bk + .10, zc + .275), (.150, .098, .055), .045), .006)
        for sx in (-1, 1): S.add(box(S, (sx * .165, bk + .10, zc - .12), (.036, .060, .10), .030), .006); S.add(smax(np.abs(np.abs(S.X) - .075) - .010, smax(box(S, (0, bk + .105, zc + .06), (.163, .101, .275), .06), -(S.Y - bk - .06), .002), .002), .002)
        rl = np.hypot(S.Y - (bk + .11), S.Z - (zc - .30)) - .055; S.add(smax(rl + .002 * np.sin(np.arctan2(S.Y - bk - .11, S.Z - zc + .30) * 3 + np.hypot(S.Y - bk - .11, S.Z - zc + .30) * 300) * (np.abs(S.X) > .16), np.abs(S.X) - .17, .012), .005); fin('bagL', S, .001)
    # ย่าม
    if want('yam'):
        S = to.new((-.36, -.29, w - .40), (.24, .29, sh + .14), .0044); T = to.T; p0 = np.array([.085, 0, sh + .06]); p1 = np.array([-.175, 0, w - .02]); e = p1 - p0; n_ = np.array([-e[2], 0, e[0]]) / np.linalg.norm(e); pl = (S.X - p0[0]) * n_[0] + (S.Z - p0[2]) * n_[2]; S.d = smax(smax(smax(T - .012, np.abs(pl) - .021, .004), (w - .04) - S.Z, .01), S.Z - top - .02, .004).astype(np.float32); hx = -(silhouette(cb, [w - .12], 0)[0, 0] + .040); b_ = box(S, (hx, .0, w - .165), (.042, .150, .140), .036); S.add(b_, .01); S.d += (.0016 * np.sin(S.Y * 2 * np.pi / .03 + S.Z * 20) * (S.X < hx + .02) * (S.Z < w - .05)).astype(np.float32)
        for q in range(10): S.add(S.cone((hx, -.126 + q * .028, w - .30), (hx - .002, -.126 + q * .028, w - .35), .0056, .003), .003)
        fin('yam', S, .0)
    # ปลอกแขน
    if want('armband'):
        A, F = J['armL'], J['foreL']; u = (F - A) / np.linalg.norm(F - A); m = A + (F - A) * .40; S = Sculpt(m - .12, m + .12, .003); T = to.T = sdf_of(S, to.man, .1); t = (S.X - m[0]) * u[0] + (S.Y - m[1]) * u[1] + (S.Z - m[2]) * u[2]; S.d = smax(T - .007, np.abs(t) - .036, .004).astype(np.float32); fin('armband', S, .001)
    return out

def shoes(sex, body, J):
    """รองเท้าข้างซ้าย แล้วสะท้อนเป็นข้างขวา"""
    out = {}; c = co(body)[vreg(body, 'footL')]; q = c[c[:, 2] < .05]; m = q[:, :2].mean(0); u, s, v = np.linalg.svd(q[:, :2] - m, full_matrices=False); ax = v[0] * (1 if v[0][1] < 0 else -1); per = np.array([-ax[1], ax[0]]); per *= np.sign(per[0]) if per[0] else 1; l = (q[:, :2] - m) @ ax; w_ = (q[:, :2] - m) @ per; L0, L1 = l.min(), l.max(); W = np.abs(w_).max(); k = (L1 - L0) / .262
    def frame(o):
        p = co(o).copy(); g = p.copy(); g[:, :2] = m + np.outer(-p[:, 1], ax) + np.outer(p[:, 0], per); set_co(o, g); r = dup(o, o.name + 'R'); g = co(r).copy(); g[:, 0] *= -1; set_co(r, g); bm = bmesh.new(); bm.from_mesh(r.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(r.data); bm.free(); 
        n = np.cross(ax.tolist() + [0], per.tolist() + [0])[2]
        if n > 0: pass
        for x in (o, r):
            bm = bmesh.new(); bm.from_mesh(x.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(x.data); bm.free()
        s_ = np.r_[np.zeros(len(o.data.vertices)), np.ones(len(r.data.vertices))]; return shade(join([o, r], o.name))
    y0, y1 = -(L1 + .010 * k), -(L0 - .008 * k); P = lambda t: y0 + (y1 - y0) * t  # t 0 ปลายเท้า 1 ส้น
    # พื้นรองเท้าใช้ร่วมกัน (มองจากบน)
    sole = [(-.018, P(.01)), (.012, P(0)), (.034, P(.05)), (.050, P(.18)), (.052, P(.32)), (.043, P(.52)), (.038, P(.75)), (.036, P(.90)), (.020, P(.99)), (-.012, P(1.)), (-.034, P(.91)), (-.036, P(.72)), (-.034, P(.52)), (-.044, P(.32)), (-.044, P(.16)), (-.034, P(.05))]; sole = np.array(sole) * [W / .046, 1]
    def upper(S, puff, h):
        a = W / .046; d = S.ell((-.002 * a, P(.17), .030), (.046 * a + puff, .054 * k, .030 + puff)); d = smin(d, S.ell((.0, P(.36), .040), (.043 * a + puff, .062 * k, .036 + puff)), .02); d = smin(d, S.ell((0, P(.58), .052), (.037 * a + puff, .058 * k, .046 + puff)), .025); d = smin(d, S.ell((0, P(.82), .045), (.034 * a + puff, .050 * k, .050 + puff)), .025); return smin(d, S.cone((0, P(.74), .06), (0, P(.76), h), .044 * a + puff * .5, .040 * a + puff * .6 + (h - .1) * .10), .02)
    def new(top): return Sculpt((-.09, y0 - .02, -.012), (.09, y1 + .02, top), .0026)
    # ผ้าใบ
    S = new(.13); d = upper(S, .004, .102); d = smax(d, np.maximum(-S.Z, S.Z - .096), .004); S.d = d.astype(np.float32); S.cut(S.ell((0, P(.75), .118), (.034, .045 * k, .034)), .004); S.d -= (.0022 * sstep(-S.Y, -P(.16), -P(.10)) * (S.Z < .045)).astype(np.float32); s = poly2(S.X, S.Y, sole); S.add(smax(s - .003, np.maximum(-S.Z, S.Z - .026), .004), .0015)
    for i in range(5): y = P(.34 + .055 * i); zt = np.interp(.34 + .055 * i, [.3, .6], [.074, .100]); S.add(S.tube([(-.026, y, zt - .012, .0032), (0, y - .004, zt + .001, .0034), (.026, y, zt - .012, .0032)], .003), .0015)
    S.add(S.ell((0, P(.60), .103), (.020, .012, .016)), .004); out['shoes'] = frame(S.mesh('shoes'))
    # บูต
    S = new(.17); d = upper(S, .007, .155); d = smax(d, np.maximum(-S.Z, S.Z - .142), .004); S.d = d.astype(np.float32); S.cut(S.cone((0, P(.76), .115), (0, P(.76), .2), .032, .036), .003); S.d -= (.003 * sstep(-S.Y, -P(.20), -P(.12)) * (S.Z < .05)).astype(np.float32); s = poly2(S.X, S.Y, sole); lug = .004 * (np.sin(S.Y * 2 * np.pi / .024) > 0) * (S.Z < .012); S.add(smax(s - .006 + lug, np.maximum(-S.Z, S.Z - .034), .003), .0015); S.d += (.0022 * np.sin(S.Z * 2 * np.pi / .035 + S.Y * 30) * np.exp(-((S.Z - .13) / .04) ** 2)).astype(np.float32); S.add(smax(d - .003, np.abs(S.Z - .136) - .006, .003), .002)
    for i in range(5): z = .066 + .016 * i; y = np.interp(z, [.06, .09, .14], [P(.44), P(.56), P(.60)]) - .008; S.add(S.tube([(-.022, y + .008, z, .0028), (0, y - .002, z + .004, .003), (.022, y + .008, z, .0028)], .002), .0015)
    out['boots'] = frame(S.mesh('boots'))
    # รองเท้าแตะหูหนีบ
    S = new(.10); s = poly2(S.X, S.Y, sole); S.d = smax(s - .004, np.maximum(-S.Z, S.Z - (.013 + .006 * sstep(S.Y, P(.45), P(.9)))), .003).astype(np.float32); a = W / .046
    for sx in (-1, 1): S.add(S.tube([(-.014 * a, P(.17), .014, .0048), (-.012 * a, P(.24), .046, .0058), (sx * .028 * a, P(.38), .050, .0072), (sx * .043 * a, P(.52), .014, .0075)], .008), .003)
    out['flip'] = frame(S.mesh('flip')); return out


# ───────────── น้ำหนักกระดูก + บันทึกเป็นชุด ─────────────
def groups_of(o):
    n = [g.name for g in o.vertex_groups]; W = np.zeros((len(o.data.vertices), len(BONES)), np.float32); m = {i: BONES.index(k) for i, k in enumerate(n) if k in BONES}
    for v in o.data.vertices:
        for g in v.groups:
            if g.group in m: W[v.index, m[g.group]] = g.weight
    return W
def put_weights(o, W):
    for g in list(o.vertex_groups): o.vertex_groups.remove(g)
    a = np.argsort(-W, 1)[:, :2]; r = np.arange(len(W)); w0, w1 = W[r, a[:, 0]], W[r, a[:, 1]]; t = np.maximum(w0 + w1, 1e-6); G = [o.vertex_groups.new(name=b) for b in BONES]
    for i in r:
        G[a[i, 0]].add([int(i)], float(w0[i] / t[i]), 'REPLACE')
        if w1[i] / t[i] > .02: G[a[i, 1]].add([int(i)], float(w1[i] / t[i]), 'REPLACE')
def like(o, src, W, allow, k=4):
    """ลอกน้ำหนักจากผิวที่ใกล้ที่สุดของ src เฉพาะกระดูกที่อนุญาต"""
    ids = [BONES.index(b) for b in allow]; w = np.zeros_like(W); w[:, ids] = W[:, ids]; ok = np.nonzero(w.sum(1) > .3)[0]; c = co(src); t = kdtree.KDTree(len(ok)); [t.insert(c[i], j) for j, i in enumerate(ok)]; t.balance(); out = np.zeros((len(o.data.vertices), len(BONES)), np.float32)
    for i, p in enumerate(co(o)):
        for q, j, d in t.find_n(p, k): out[i] += w[ok[j]] / (d + .004)
    put_weights(o, out / np.maximum(1e-9, out.sum(1, keepdims=True)))
def rigid(o, b): W = np.zeros((len(o.data.vertices), len(BONES)), np.float32); W[:, BONES.index(b)] = 1; put_weights(o, W)

if __name__ == '__main__':
    import pickle, time; t0 = time.time(); arg = sys.argv[sys.argv.index('--') + 1:]; sex, what, only = arg[0], arg[1], arg[2:] or None
    bpy.ops.wm.open_mainfile(filepath=f'{TMP}/{sex}_1.blend'); D = bpy.data.objects; body, man = D[sex + '_lo'], D['man']; J = pickle.load(open(f'{TMP}/{sex}_J.pkl', 'rb')); items = {}; info = {}
    if what == 'hair':
        hd = Head(sex, body)
        for st in only or (['short', 'side', 'mess', 'buzz'] if sex == 'm' else ['long', 'pony', 'bun', 'bob']):
            o, inf = hair(hd, st); items['hair_' + st] = o; rigid(o, 'head'); c = co(o)
            if inf: # สีต่อจุด: เส้นผมที่ใกล้ที่สุด (สุ่มประจำช่อ, ตำแหน่งขวางช่อ, ระยะจากโคน)
                P, K = [], []
                for pts, j in inf:
                    n = len(pts); u = np.linspace(0, n - 1, n * 3); q = np.c_[[np.interp(u, np.arange(n), pts[:, k]) for k in range(3)]].T; d = np.gradient(q, axis=0); d /= np.maximum(1e-9, np.linalg.norm(d, axis=1))[:, None]; P.append(q); K += [(j, *d[k], k / len(q)) for k in range(len(q))]
                P = np.concatenate(P); t = kdtree.KDTree(len(P)); [t.insert(p, i) for i, p in enumerate(P)]; t.balance(); A = np.zeros((len(c), 3), np.float32)
                for i, p in enumerate(c):
                    q, j, _ = t.find(p); j_, dx, dy, dz, tt = K[j]; dd = np.array([dx, dy, dz]); s_ = np.cross(dd, [0, 0, 1.]) + 1e-6; s_ /= np.linalg.norm(s_); A[i] = ((j_ * .6180339) % 1, .5 + float((p - P[j]) @ s_) / .03, tt)
                attr(o, 'Col', A)
            else: attr(o, 'Col', np.full((len(c), 3), .5, np.float32))
    elif what == 'hats': hd = Head(sex, body); items = hats(hd); [rigid(o, 'head') for o in items.values()]
    elif what == 'gear':
        ot = outer(man, [D[n] for n in ('tee', 'shirtS', 'shirtL')]); items = body_gear(Torso(sex, man, ot, J), only); W = groups_of(man); w = J['chest'][2] - .05
        for n, o in items.items():
            if n in ('bagS', 'tie', 'vest', 'reflect'): like(o, man, W, ['chest', 'hips'])
            elif n == 'armband': like(o, man, W, ['armL'])
            elif n == 'apron': like(o, man, W, ['chest', 'hips']); c = co(o); skirt_weights(o, J['shinL'][2], c[:, 2] < w - .1)
            elif n == 'sash': like(o, man, W, ['hips'])
            elif n == 'bagL': rigid(o, 'chest')
            else: like(o, man, W, ['chest', 'hips'])
    else: # ปลายเท้าขยับตามเท้า ข้อเท้าตามหน้าแข้ง
        items = shoes(sex, body, J)
        for n, o in items.items():
            c = co(o); u = sstep(c[:, 2], .075, .125); W = np.zeros((len(c), len(BONES)), np.float32); L = c[:, 0] > 0
            for s, m in (('L', L), ('R', ~L)): W[m, BONES.index('foot' + s)] = 1 - u[m]; W[m, BONES.index('shin' + s)] = u[m]
            put_weights(o, W)
    for n, o in items.items(): o.name = n; o.data.name = n; o.hide_render = False
    bpy.data.libraries.write(f'{TMP}/{sex}_{what}.blend', set(items.values()), fake_user=True); print('ขั้น 2 เสร็จ', sex, what, {k: len(v.data.polygons) for k, v in items.items()}, round(time.time() - t0), 'วิ')
