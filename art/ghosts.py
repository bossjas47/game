"""ผีไทย: กระสือ และเปรต — ปั้นขึ้นใหม่ทั้งตัวด้วยเนื้อดินดิจิทัล (SDF) ไม่ได้ใช้ร่างคนสำเร็จรูป

    blender -b --factory-startup -P art/ghosts.py -- krasue|pret
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creatures import *

def sph(S, c, r): return S.ell(c, (r, r, r))
def ball(S, c, r, k=.01):
    """เติมก้อนกลมเฉพาะบริเวณใกล้ ๆ"""
    c = np.array(c, float); r = np.broadcast_to(np.array(r, float), 3); t = near(S, c - r - k - S.step * 2, c + r + k + S.step * 2); t.d[...] = smin(t.d, t.ell(c, tuple(r)), k)
def dent(S, c, r, k=.01, rot=(0, 0, 0)):
    c = np.array(c, float); m = max(r) + k + S.step * 2; t = near(S, c - m, c + m); t.d[...] = smax(t.d, -t.ell(c, tuple(r), rot), k)
def lump(S, c, r, k=.01, rot=(0, 0, 0)):
    c = np.array(c, float); m = max(r) + k + S.step * 2; t = near(S, c - m, c + m); t.d[...] = smin(t.d, t.ell(c, tuple(r), rot), k)
def spline(P, n):
    """เส้นโค้งผ่านจุด (Catmull-Rom)"""
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(len(P) - 1):
        a, b, c, d = Q[i:i + 4]
        for t in np.arange(n) / n: out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [P[-1]])
def vessel(S, P, k=.003, n=6): lock(S, spline(P, n), k)
def merge(objs, size, name):
    o = join(objs, name); voxel(o, size); shade(o); return o
def tidy_low(o, n):
    """ลดโพลิกอนจากรุ่นละเอียด แล้วทิ้งเศษเล็ก"""
    q = dup(o, o.name + '0'); decimate(q, n); return shade(q)
def by_height(o, stops):
    """น้ำหนักกระดูกไล่ตามความสูง stops = [(z, กระดูก), ...] เรียงจากสูงลงต่ำ"""
    z = co(o)[:, 2]; W = np.zeros((len(z), len(BONES)), np.float32); Z = [s[0] for s in stops]
    for i, (h, b) in enumerate(stops):
        w = np.ones(len(z))
        if i: w *= sstep(-z, -Z[i - 1], -h)
        if i + 1 < len(stops): w *= 1 - sstep(-z, -h, -Z[i + 1])
        W[:, bi(b)] += w
    put_weights(o, W / np.maximum(W.sum(1, keepdims=True), 1e-6)); return o

def craft(name, J, pieces, hair=None, eyes=None, relief=(.78, .6), shots={}):
    """pieces = [(ชื่อ, รุ่นละเอียด, รุ่นใกล้, รุ่นไกล, ความสำคัญ, ระยะเบค, ฟังก์ชันน้ำหนัก, ฟังก์ชันสี)] สีคืน (rgb, a) a=1 ไม่เรืองแสง"""
    import time; t0 = time.time(); tick = lambda s: print(f'  {s} {time.time() - t0:.0f} วิ', flush=True); code = LAYER[name] << 3; lows = []
    for n, h, a, *_ in pieces: h.name = n; q = tidy_low(h, a); q.data.name = n; unwrap(q); lows.append(q)
    for q, p in zip(lows, pieces): balance(q, p[4])
    quad = lambda w, h: make('patch', [(0, 0, 0), (w, 0, 0), (w, 0, h), (0, 0, h)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)]); sc = shots.get('patch', 1.); pt, pe = quad(.05 * sc, .20 * sc), quad(.036 * sc, .036 * sc); balance(pt, 1.4); balance(pe, 3.2); pack([*lows, pe, pt], 4); tick(f'คลี่ {[tris(o) for o in lows]}')
    def onto(pu):
        g = (np.arange(SIZE) + .5) / SIZE; X, Y = np.meshgrid(g, g); o_, e0, e1 = pu[0], pu[1] - pu[0], pu[3] - pu[0]; d = np.stack([X, Y], 2) - o_; u, v = d @ e0 / (e0 @ e0), d @ e1 / (e1 @ e1); m = (np.abs(u - .5) < .54) & (np.abs(v - .5) < .54); return o_, e0, e1, m, u[m], v[m]
    sh = Sheet(lows)
    for k, p in enumerate(pieces): sh.bake(k, lows[k], p[1], p[5], dist=p[5] * 7, ao=20)
    sh.blur_ao(2); tick('เบค')
    for k, p in enumerate(pieces): m = sh.part == k; sh.rgb[m], sh.a[m] = p[7](sh.P[m], sh.N[m])
    sh.finish(*relief); extra = [[], []]
    if hair:
        o_, e0, e1, m, u, v = onto(uv_get(pt)); st = noise3(np.c_[u * 13, v * 1.2, u * 0], 1, 9, 2); sh.rgb[m] = np.array(hair[2]) * (.55 + 1.0 * st)[:, None]; sh.a[m] = 1; sh.m |= m
        for i in (0, 1): q = uv_get(hair[i]); uv_set(hair[i], o_ + q[:, :1] * e0 + q[:, 1:] * e1); extra[i].append(hair[i])
    if eyes: # ลูกตา = (จุดกลาง, รัศมี, ฟังก์ชันสี)
        o_, e0, e1, m, u, v = onto(uv_get(pe)); sh.rgb[m] = eyes[2]((u * 2 - 1) / .94, (v * 2 - 1) / .94); sh.a[m] = 0; sh.m |= m
        for i, (n, rings) in enumerate(((10, 3), (6, 1))):
            for c in eyes[0]:
                c = np.array(c, float); r = eyes[1]; P = [c + [0, -r, 0]]
                for j in range(1, rings + 1): t = j / rings * 1.25; P += [c + r * np.array([math.sin(t) * math.cos(a), -math.cos(t), math.sin(t) * math.sin(a)]) for a in np.arange(n) / n * 2 * np.pi]
                F = [(0, 1 + (j + 1) % n, 1 + j) for j in range(n)] + [(1 + g * n + j, 1 + g * n + (j + 1) % n, 1 + (g + 1) * n + (j + 1) % n, 1 + (g + 1) * n + j) for g in range(rings - 1) for j in range(n)]; o = make('eye', P, F)
                if fnor(o)[:, 1].mean() > 0: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
                rigid(o, 'head'); q = ((co(o) - c) / r)[:, [0, 2]]; fresh_uv(o); vi = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', vi); w = .5 + .47 * q[vi]; uv_set(o, o_ + w[:, :1] * e0 + w[:, 1:] * e1); extra[i].append(o)
    sh.save(name, sh.m); tick('ลงสี'); L1 = [lod(q, p[3]) for q, p in zip(lows, pieces)]; out = []
    for i, L_ in enumerate((lows, L1)):
        for q, p in zip(L_, pieces): p[6](q)
        out.append(join([dup(o, 'j') for o in L_ + extra[i]], name + str(i)))
    for o in out: fattr(o, 'slot', np.full(len(o.data.polygons), code))
    export(name, [('body', out, code)], [(b, PARENT[i], tuple(J[b])) for i, b in enumerate(BONES)], {'layer': LAYER[name]}); tick('ส่งออก'); view(name, out, **shots.get('view', {})); bpy.ops.wm.save_as_mainfile(filepath=f'{TMP}/sp_{name}.blend', compress=False); return out

# ───────────── กระสือ: หัวหญิงผมยาวลอยได้ ลากอวัยวะเรืองแสงห้อยตามมา ─────────────
def krasue():
    reset(); bpy.context.preferences.edit.use_global_undo = False; rnd = rng(3); V = lambda *a: np.array(a, float); ex, ez = .0315, 1.611
    J = dict(hips=V(0, .005, 1.255), chest=V(0, .008, 1.395), head=V(0, .006, 1.478), jaw=V(0, -.012, 1.552), armL=V(.060, .055, 1.60), foreL=V(.095, .100, 1.36), handL=V(.115, .125, 1.12), thighL=V(.028, -.004, 1.10), shinL=V(.050, .0, .905), footL=V(.055, .012, .715))
    for a in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot'): J[a + 'R'] = J[a + 'L'] * [-1, 1, 1]
    # ── หัวและใบหน้า ──
    S = Sculpt((-.105, -.150, 1.375), (.105, .130, 1.735), .0019); S.add(S.ell((0, .016, 1.638), (.0735, .0915, .079)), 0); S.add(S.ell((0, -.028, 1.578), (.0560, .0585, .083)), .030); S.both(lambda s: S.cone((s * .046, -.004, 1.540), (s * .006, -.070, 1.497), .0185, .0150), .022); S.add(S.cone((0, .010, 1.545), (0, .008, 1.40), .043, .041), .020)
    S.both(lambda s: S.ell((s * .0445, -.0585, 1.5850), (.0200, .0165, .0115)), .016); S.add(S.tube([(-.046, -.066, 1.6275, .0085), (-.020, -.0830, 1.6335, .0092), (.020, -.0830, 1.6335, .0092), (.046, -.066, 1.6275, .0085)], .01), .014)
    for s in (1, -1): dent(S, (s * ex, -.0905, ez), (.0205, .0180, .0135), .011); dent(S, (s * .0485, -.062, 1.547), (.0165, .0150, .0210), .016)
    S.add(S.cone((0, -.0830, 1.6270), (0, -.1050, 1.5830), .0062, .0082), .009); ball(S, (0, -.1065, 1.5800), (.0085, .0082, .0074), .005)
    for s in (1, -1): ball(S, (s * .0100, -.0965, 1.5765), (.0066, .0092, .0060), .005); dent(S, (s * .0055, -.1040, 1.5725), (.0030, .0044, .0030), .002)
    # เปลือกตา เบิกโพลง
    for s in (1, -1): ball(S, (s * ex, -.0735, ez), (.0158, .0140, .0140), .004); dent(S, (s * ex, -.0940, ez - .0005), (.0142, .0200, .0088), .0018)
    # ปากแสยะ เห็นฟันและเขี้ยว
    ball(S, (0, -.083, 1.5380), (.0270, .0150, .0200), .012); mz = 1.5395; mw = .0265; arc = lambda t, up: np.array([mw * math.sin(t), -.0960 + .0150 * (abs(math.sin(t)) ** 2.2), mz + (.0088 if up else -.0118) * math.cos(t) + .0050 * math.sin(t) ** 2])
    dent(S, (0, -.0930, 1.5385), (.0250, .0170, .0102), .003); dent(S, (0, -.0760, 1.5370), (.0185, .0210, .0085), .003)
    for up in (1, 0): lock(S, np.array([np.r_[arc(t, up), .0036 if up else .0042] for t in np.linspace(-1.5, 1.5, 15)]), .003)
    teeth = []
    for up in (1, 0):
        for i, t in enumerate(np.linspace(-1.05, 1.05, 9)): p = arc(t, up) + [0, .0052, 0]; fang = abs(abs(t) - .79) < .05; l = (.0120 if up else .0095) if fang else .0062; teeth.append((p, p + np.array([0, -.0008, -l if up else l * .9]), fang)); lock(S, np.array([np.r_[p, .0027], np.r_[teeth[-1][1], .0007 if fang else .0020]]), .0006)
    # คอขาดวิ่น
    a = np.arctan2(S.X, S.Y); S.d = smax(S.d, (1.432 + .016 * np.sin(a * 5 + 1) + .010 * np.sin(a * 11 + 2)) - S.Z, .004); face = S.mesh('face'); smooth(face, 1, .3); TT = np.array([(p + q) / 2 for p, q, _ in teeth])
    # ── ผม: หมวกผมแสกกลาง + ช่อยาวไหลลงหลังและข้าง ──
    S = Sculpt((-.20, -.14, 1.02), (.20, .26, 1.745), .0034); H = smin(S.ell((0, .016, 1.638), (.0735, .0915, .079)), S.ell((0, -.028, 1.578), (.0560, .0585, .083)), .03); ph = np.arctan2(S.X, -(S.Y - .010)); hl = np.interp(np.abs(ph), [0, .5, .95, 1.4, 1.8, 3.2], [1.668, 1.664, 1.640, 1.585, 1.545, 1.500]); S.d = np.where(S.Z > hl - .008, H - .0105 * sstep(S.Z, hl - .004, hl + .030) + .0035 * np.exp(-(S.X / .004) ** 2) * (S.Y < .06) - .0005, .06).astype(np.float32)
    hc = V(0, .012, 1.632); R_ = V(.0735, .0915, .083)
    def flow(p, t):
        """กันผมทะลุหัวและไหล่ลม"""
        q = (p - hc) / R_; d = np.linalg.norm(q); lo_ = 1.10 + .10 * t; p = hc + (p - hc) * (lo_ / d) if d < lo_ and p[2] > 1.50 else p; f = np.hypot(p[0] / .070, (p[1] + .01) / .075); return np.array([p[0] / f, -.01 + (p[1] + .01) / f, p[2]]) if (f < 1 and p[2] < 1.52) else p
    for i in range(150):
        s = 1 if i % 2 else -1; back = rnd.rand(); a = s * (.55 + 2.55 * back ** .8); el = .25 + 1.05 * rnd.rand(); p = hc + R_ * V(math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)) * 1.04; d = V(math.sin(a) * .75, -math.cos(a) * .55 + (.18 if back > .3 else 0), .1); C = [p]; L_ = (.36 + .26 * rnd.rand()) * (1 if back > .25 else .8); n = 11; wv = rnd.rand() * 6
        for j in range(n): t = j / n; d = d + V(0, 0, -.75) + V(.14 * math.sin(wv + j * 1.1), .10 * math.cos(wv * 1.7 + j * .9), 0); d /= np.linalg.norm(d); p = flow(p + d * L_ / n, t); C.append(p)
        r = .0082 + .0045 * rnd.rand(); lock(S, np.c_[np.array(C), r * np.interp(np.arange(n + 1) / n, [0, .2, .7, 1], [.7, 1, .8, .15])], .0045)
    mane = S.mesh('mane'); smooth(mane, 1, .3)
    def tress(n, seg_, seed):
        q = rng(seed); o = []
        for i in range(n):
            a = [-.72, .70, 1.0, -1.05, 1.6, -1.6, 2.2, -2.2, 2.8, -2.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5][i % 16] + (q.rand() - .5) * .25; root = hc + R_ * V(math.sin(a) * .8, -math.cos(a) * .8, .62) * 1.03; o.append(strand(root, (math.sin(a) * .8, -math.cos(a) * .6, -.1), .46 + .28 * q.rand(), .0125 + .006 * q.rand(), seg_, q, lambda p: flow(p, .15), 1.15, .55))
        return o
    K0, K1 = locks(tress(16, 7, 5), 'k0'), locks(tress(8, 4, 5), 'k1')
    # ── อวัยวะ ──
    S = Sculpt((-.125, -.115, 1.02), (.125, .105, 1.46), .0024); vessel(S, [(0, -.010, 1.455, .0125), (.002, -.008, 1.39, .0120), (0, -.002, 1.325, .0118)]) # หลอดลม
    for z in np.arange(1.335, 1.445, .0125): ball(S, (.001, -.009, z), (.0150, .0150, .0036), .002)
    vessel(S, [(.006, .014, 1.45, .009), (.004, .018, 1.36, .008), (.012, .022, 1.24, .009), (.022, .012, 1.165, .012)])
    for s in (1, -1): vessel(S, [(0, -.002, 1.328, .0100), (s * .022, .004, 1.300, .0082), (s * .042, .012, 1.275, .0065)]); S.add(S.ell((s * .058, .020, 1.250), (.0355, .0420, .0800), (0, s * .16, 0)), .004); S.add(S.ell((s * .060, .018, 1.185), (.0330, .0380, .0360)), .010); dent(S, (s * .088, .0, 1.236), (.024, .060, .0042), .006, (0, s * .5, 0)); dent(S, (s * .030, -.050, 1.215), (.030, .035, .050), .012)
    lump(S, (.010, -.047, 1.222), (.0330, .0290, .0400), .005, (0, -.35, 0)); ball(S, (.020, -.052, 1.188), (.0190, .0190, .0200), .012) # หัวใจ
    vessel(S, [(.002, -.044, 1.255, .0110), (.004, -.040, 1.292, .0105), (-.016, -.030, 1.304, .0090), (-.030, -.012, 1.285, .0075)]); vessel(S, [(-.014, -.046, 1.250, .0085), (-.020, -.034, 1.290, .0070), (-.012, -.018, 1.330, .0055)]); vessel(S, [(.020, -.050, 1.252, .0075), (.034, -.036, 1.280, .0060), (.050, -.012, 1.290, .0050)])
    S.add(S.ell((-.034, -.012, 1.128), (.0620, .0430, .0270), (0, .30, 0)), .004); S.add(S.ell((.020, -.018, 1.118), (.0400, .0300, .0170), (0, .15, 0)), .010) # ตับ
    vessel(S, [(.022, .010, 1.170, .0130), (.052, .004, 1.142, .0230), (.066, -.008, 1.108, .0250), (.044, -.020, 1.082, .0200), (.012, -.018, 1.076, .0130)], .006) # กระเพาะ
    n3 = noise3(np.stack([S.X, S.Y, S.Z], 3), 55, 4, 2); S.d = S.d + (.0032 * (n3 - .5)).astype(np.float32); guts = S.mesh('guts'); smooth(guts, 1, .35)
    S = Sculpt((-.125, -.105, .60), (.125, .115, 1.115), .0027); P = [] # ไส้ขดเป็นก้อน แล้วห้อยยาวสองสาย
    for i in range(66): t = i / 65; a = t * 2 * math.pi * 7.4; w = .047 + .016 * math.sin(a * 2.3); P.append((w * math.cos(a) * (1.18 - .25 * t), w * math.sin(a) * .92, 1.088 - .125 * t + .012 * math.sin(a * 1.7 + 1), .0128 + .0018 * math.sin(i * 1.9)))
    lock(S, spline(P, 3), .002)
    for pts in ([(.040, .010, .985, .0128), (.050, -.012, .935, .0130), (.030, -.010, .880, .0126), (.058, .012, .835, .0128), (.066, .004, .775, .0122), (.048, .010, .725, .0112), (.056, .014, .668, .0080), (.052, .012, .640, .0040)], [(-.036, .0, .985, .0126), (-.056, .014, .930, .0130), (-.060, -.008, .865, .0126), (-.036, .002, .815, .0128), (-.052, .018, .760, .0118), (-.066, .010, .712, .0085), (-.062, .012, .690, .0040)], [(-.010, -.036, .990, .0118), (-.018, -.050, .905, .0120), (.006, -.046, .845, .0118), (.028, -.040, .900, .0116), (.024, -.030, .985, .0110)], [(.004, .036, .990, .0100), (.010, .046, .900, .0098), (-.010, .042, .820, .0085), (.002, .046, .752, .0050)]): lock(S, spline(pts, 8), .002)
    q = np.stack([S.X, S.Y, S.Z], 3); S.d = S.d + (.0022 * np.sin(q[..., 2] * 420 + 9 * noise3(q, 14, 5, 1)) * .5 + .0016 * (noise3(q, 60, 6, 2) - .5)).astype(np.float32); coil = S.mesh('coil'); smooth(coil, 1, .3)
    # ── น้ำหนักกระดูก ──
    def w_face(o): c = co(o); W = np.zeros((len(c), 16), np.float32); jw = sstep(-c[:, 1], .030, .062) * sstep(mz + .001 - c[:, 2], -.004, .006) * sstep(c[:, 2], 1.468, 1.490); nk = sstep(-c[:, 2], -1.482, -1.445); W[:, bi('jaw')] = jw; W[:, bi('chest')] = nk * (1 - jw); W[:, bi('head')] = np.maximum(0, 1 - jw - nk); put_weights(o, W)
    def w_mane(o):
        c = co(o); W = np.zeros((len(c), 16), np.float32); z = c[:, 2]; top = sstep(z, 1.50, 1.575); lr = sstep(c[:, 0], -.035, .035); a = (1 - top) * sstep(z, 1.30, 1.42); b = (1 - top) * (1 - sstep(z, 1.30, 1.42)) * sstep(z, 1.08, 1.19); e = np.maximum(0, 1 - top - a - b); W[:, bi('head')] = top
        for s, k in (('L', lr), ('R', 1 - lr)): W[:, bi('arm' + s)] = a * k; W[:, bi('fore' + s)] = b * k; W[:, bi('hand' + s)] = e * k
        put_weights(o, W)
    def w_guts(o): c = co(o); W = np.zeros((len(c), 16), np.float32); k = sstep(c[:, 2], 1.31, 1.39); W[:, bi('chest')] = k; W[:, bi('hips')] = 1 - k; put_weights(o, W)
    def w_coil(o):
        c = co(o); W = np.zeros((len(c), 16), np.float32); z = c[:, 2]; top = sstep(z, 1.0, 1.06); lr = sstep(c[:, 0], -.03, .03); a = (1 - top) * sstep(z, .87, .94); b = (1 - top) * (1 - sstep(z, .87, .94)) * sstep(z, .70, .76); e = np.maximum(0, 1 - top - a - b); W[:, bi('hips')] = top
        for s, k in (('L', lr), ('R', 1 - lr)): W[:, bi('thigh' + s)] = a * k; W[:, bi('shin' + s)] = b * k; W[:, bi('foot' + s)] = e * k
        put_weights(o, W)
    for k in (K0, K1): w_mane(k)
    # ── สี ──
    def p_face(P, N):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x); n1, n2 = noise3(P, 14, 201, 3), noise3(P, 70, 202, 2); c = np.ones((len(P), 3), np.float32) * [.74, .76, .66]; c *= (.90 + .16 * n2)[:, None]; c = mix(c, (.56, .60, .56), .5 * sstep(n1, .42, .68)); v = np.abs(noise3(P + .01 * n1[:, None], 34, 203, 1) - .5); c = mix(c, (.36, .36, .46), .5 * (1 - sstep(v, .008, .030)) * sstep(noise3(P, 12, 204), .46, .62))
        fr = y < -.045; e = np.hypot(ax - ex, (z - ez) * 1.15); c = mix(c, (.10, .035, .045), .90 * fr * (1 - sstep(e, .0135, .0285))); br = np.interp(np.clip((ax - .010) / .042, 0, 1), [0, .5, 1], [1.6290, 1.6385, 1.6300]); c = mix(c, (.10, .08, .07), .85 * fr * (ax > .010) * (ax < .053) * (1 - sstep(np.abs(z - br), .0014, .0034)))
        m = np.hypot(x / (mw * 1.12), (z - mz + .0015) / .0145); c = mix(c, (.36, .05, .05), fr * .95 * (1 - sstep(m, 1.02, 1.30))); c = mix(c, (.030, .006, .008), fr * (1 - sstep(m, .72, .92))); d = dnear(P, TT); c = mix(c, (.86, .80, .62), fr * (y < -.080) * (1 - sstep(d, .0036, .0052)) * sstep(N[:, 1] * -1, -.2, .4)); dr = noise3(np.c_[x * 110, z * 14, z * 0], 1, 205, 2); c = gore(P, c, fr * (ax < .034) * sstep(mz - .006 - z, .0, .006) * np.exp(-(np.maximum(0, mz - .012 - z) / .05) ** 2) * (.35 + .9 * dr), 206)
        nk = sstep(-z, -1.492, -1.440); c = gore(P, c, 1.2 * nk, 207, 1.); hl = np.interp(np.abs(np.arctan2(x, -(y - .010))), [0, .5, .95, 1.4, 1.8, 3.2], [1.676, 1.672, 1.650, 1.600, 1.560, 1.510]); c = mix(c, (.095, .080, .080), .95 * sstep(z - hl, -.004, .006)); return c, np.ones(len(P))
    def p_mane(P, N): s = noise3(np.c_[np.arctan2(P[:, 0], P[:, 1]) * 13, P[:, 2] * 5, P[:, 1] * 40], 1, 210, 3); return np.array([.105, .090, .092]) * (.45 + 1.25 * s)[:, None], np.ones(len(P))
    def p_guts(P, N):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; n1, n2 = noise3(P, 30, 220, 3), noise3(P, 110, 221, 2); hr = np.sqrt(((P - [.012, -.047, 1.215]) / [.040, .034, .050]) ** 2 @ np.ones(3)); lv = np.sqrt(((P - [-.022, -.014, 1.124]) / [.080, .050, .036]) ** 2 @ np.ones(3)); st = np.sqrt(((P - [.056, -.006, 1.108]) / [.040, .040, .048]) ** 2 @ np.ones(3)); lg = np.sqrt(((np.c_[np.abs(x), y, z] - [.058, .020, 1.235]) / [.046, .054, .100]) ** 2 @ np.ones(3))
        c = np.ones((len(P), 3)) * [.70, .34, .30]; c = np.where((lg < 1.05)[:, None], np.array([.66, .20, .20]) * (.65 + .7 * n1)[:, None], c); c = np.where((lv < 1.05)[:, None], np.array([.40, .065, .055]) * (.7 + .6 * n1)[:, None], c); c = np.where(((st < 1.08) & (lv > .9))[:, None], np.array([.78, .40, .30]) * (.75 + .5 * n1)[:, None], c); c = np.where((hr < 1.08)[:, None], np.array([.88, .09, .055]) * (.7 + .6 * n1)[:, None], c)
        v = np.abs(noise3(P, 62, 222, 1) - .5); c = mix(c, (.98, .30, .12), .55 * (1 - sstep(v, .010, .040)) * sstep(n2, .3, .6)); c = mix(c, (.92, .78, .60), (z > 1.325) * (y < .004) * .55 * (np.sin(z * 2 * np.pi / .0125) > -.1)); return c, np.zeros(len(P))
    def p_coil(P, N): n1, n2 = noise3(P, 34, 230, 3), noise3(P, 120, 231, 2); c = np.array([.84, .36, .27]) * (.62 + .70 * n1)[:, None]; v = np.abs(noise3(P, 70, 232, 1) - .5); c = mix(c, (.62, .05, .04), .75 * (1 - sstep(v, .012, .045))); c = mix(c, (.95, .62, .30), .35 * sstep(n2, .55, .8)); k = sstep(-P[:, 2], -.80, -.64); return mix(c, (.42, .05, .04), .7 * k), np.zeros(len(P))
    def iris(u, v): r = np.hypot(u, v); c = np.ones((len(u), 3), np.float32) * [.90, .74, .58]; c = mix(c, (.80, .12, .06), .8 * sstep(r, .45, .9)); c = mix(c, (1., .34, .08), 1 - sstep(r, .36, .42)); return mix(c, (.05, .01, .01), 1 - sstep(r, .14, .19))
    return craft('krasue', J, [('face', face, 1500, 330, 1.5, .006, w_face, p_face), ('mane', mane, 1000, 320, .75, .012, w_mane, p_mane), ('guts', guts, 1250, 300, 1., .008, w_guts, p_guts), ('coil', coil, 1500, 340, .8, .006, w_coil, p_coil)], (K0, K1, (.105, .090, .092)), ([(ex, -.0735, ez), (-ex, -.0735, ez)], .0122, iris), (.70, .5), dict(patch=.8, view=dict(dist=2.9, z=1.20, head=1.60)))

# ───────────── เปรต: สูงเท่าต้นตาล ผอมโซ คอยาว ปากเท่ารูเข็ม มือใหญ่เท่าใบลาน ─────────────
def pret():
    reset(); bpy.context.preferences.edit.use_global_undo = False; rnd = rng(9); V = lambda *a: np.array(a, float)
    J = dict(hips=V(0, .02, 1.700), chest=V(0, .03, 1.900), head=V(0, -.004, 2.985), jaw=V(0, -.030, 3.065), armL=V(.205, .020, 2.500), foreL=V(.480, .025, 1.955), handL=V(.725, -.020, 1.370), thighL=V(.088, .005, 1.640), shinL=V(.116, -.012, .885), footL=V(.132, .020, .110))
    for a in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot'): J[a + 'R'] = J[a + 'L'] * [-1, 1, 1]
    # ── ลำตัวและแขนขา ──
    S = Sculpt((-.80, -.30, -.01), (.80, .27, 2.80), .0088); cage = S.ell((0, .015, 2.300), (.172, .118, .300)); S.add(cage, 0); S.add(S.ell((0, .010, 2.505), (.165, .075, .075)), .05); S.add(S.cone((0, .040, 2.10), (0, .040, 1.72), .070, .080), .05); S.add(S.ell((0, -.050, 1.930), (.128, .128, .150)), .05); S.add(S.ell((0, .015, 1.695), (.132, .088, .085)), .05)
    S.both(lambda s: S.ell((s * .100, -.040, 1.760), (.036, .022, .050), (0, 0, s * .5)), .02)
    S.both(lambda s: S.tube([(s * .088, .008, 1.660, .064), (s * .100, -.012, 1.30, .046), (s * .114, -.008, .940, .037), (s * .118, .010, .820, .038), (s * .124, .028, .600, .036), (s * .130, .026, .320, .026), (s * .132, .024, .110, .026)], .03), .03); S.both(lambda s: S.ell((s * .116, -.022, .888), (.046, .044, .052)), .02)
    S.both(lambda s: S.tube([(s * .185, .020, 2.520, .050), (s * .225, .022, 2.470, .044), (s * .345, .028, 2.220, .030), (s * .468, .028, 1.985, .029), (s * .492, .020, 1.920, .032), (s * .580, .002, 1.720, .032), (s * .680, -.014, 1.480, .023), (s * .738, -.022, 1.340, .025)], .03), .035); S.both(lambda s: S.ell((s * .482, .036, 1.958), (.034, .034, .042)), .015)
    # ซี่โครง ไหปลาร้า สะบัก กระดูกสันหลัง
    for i in range(9):
        z0 = 2.500 - i * .052
        for s in (1, -1):
            C = []
            for a in np.linspace(.18, 2.75, 12): z = z0 - .075 * (1 - math.cos(a)) * .5 * (1 if i < 7 else .7); e = max(.05, 1 - ((z - 2.300) / .300) ** 2) ** .5; C.append((s * math.sin(a) * .172 * e, .015 + math.cos(a) * .118 * e, z, .0105))
            if i > 6: C = C[:9]
            lock(S, np.array(C), .010)
    for s in (1, -1): lock(S, np.array([(s * .020, -.072, 2.548, .013), (s * .100, -.066, 2.572, .012), (s * .185, .0, 2.575, .014)]), .010); lump(S, (s * .098, .118, 2.395), (.060, .016, .095), .02, (.12, 0, s * .25)); lock(S, np.array([(s * .050, .128, 2.470, .010), (s * .170, .080, 2.520, .012)]), .012)
    S.add(S.cone((0, -.098, 2.500), (0, -.108, 2.270), .013, .010), .015)
    for z in np.arange(1.74, 2.64, .050): ball(S, (0, .040 + .078 * math.exp(-((z - 2.33) / .36) ** 2) + .012, z), (.013, .021, .017), .012)
    S.add(S.tube([(0, .040, 2.560, .058), (0, .034, 2.660, .042), (0, .020, 2.790, .034)], .03), .04)
    # เท้ายาว นิ้วกาง
    for s in (1, -1):
        lock(S, np.array([(s * .132, .055, .050, .038), (s * .136, -.020, .052, .036), (s * .142, -.120, .036, .034), (s * .146, -.175, .028, .030)]), .03)
        for i in range(5): f = (i - 2) * .021; l = [.060, .075, .080, .072, .085][i if s < 0 else i]; lock(S, np.array([(s * (.146 - f), -.175, .026, .0125), (s * (.148 - f * 1.35), -.175 - l * .55, .026, .0125 if i < 4 else .014), (s * (.150 - f * 1.6), -.175 - l, .014, .0100)]), .008)
    body = S.mesh('b0')
    # ── หัวและคอ ──
    S = Sculpt((-.130, -.170, 2.720), (.130, .165, 3.360), .0042); S.add(S.tube([(0, .028, 2.720, .036), (0, .014, 2.850, .034), (0, -.004, 2.985, .038), (0, .0, 3.060, .045)], .02), 0)
    for s in (1, -1): vessel(S, [(s * .026, -.012, 2.720, .009), (s * .030, -.016, 2.860, .008), (s * .046, .012, 3.040, .010)], .008)
    ball(S, (0, -.030, 2.872), (.011, .012, .018), .010); S.add(S.ell((0, .024, 3.215), (.088, .114, .112)), .03); S.add(S.ell((0, -.040, 3.110), (.060, .062, .112)), .035); S.both(lambda s: S.cone((s * .052, -.006, 3.060), (s * .008, -.082, 2.992), .018, .016), .02); S.both(lambda s: S.ell((s * .054, -.066, 3.122), (.021, .017, .012)), .012); S.add(S.tube([(-.056, -.066, 3.180, .011), (-.024, -.090, 3.190, .012), (.024, -.090, 3.190, .012), (.056, -.066, 3.180, .011)], .01), .014)
    for s in (1, -1): dent(S, (s * .0365, -.100, 3.156), (.0265, .0300, .0205), .010); dent(S, (s * .0600, -.052, 3.060), (.0230, .0320, .0330), .018); lump(S, (s * .092, .012, 3.130), (.010, .024, .046), .008, (0, s * .25, 0)); dent(S, (s * .082, -.020, 3.215), (.018, .035, .035), .02)
    S.add(S.cone((0, -.090, 3.180), (0, -.112, 3.112), .0075, .0095), .010); ball(S, (0, -.112, 3.108), (.0120, .0100, .0085), .006); dent(S, (.006, -.113, 3.099), (.0042, .006, .0042), .003); dent(S, (-.006, -.113, 3.099), (.0042, .006, .0042), .003)
    ball(S, (0, -.088, 3.048), (.022, .018, .022), .014)
    for a in np.arange(14) / 14 * 2 * np.pi: ball(S, (.0135 * math.cos(a), -.105, 3.048 + .0125 * math.sin(a)), .0050 + .0010 * (int(a * 7) % 2), .004)
    dent(S, (0, -.105, 3.048), (.0090, .040, .0085), .004); head = S.mesh('b1')
    # ── มือใหญ่ นิ้วยาวเล็บแหลม ──
    hands_ = []
    for s in (1, -1):
        S = Sculpt((min(s * .66, s * 1.02), -.17, .78), (max(s * .66, s * 1.02), .10, 1.42), .0050); D = V(s * .385, -.075, -.920); D /= np.linalg.norm(D); U = np.cross(D, V(0, 1, 0)) * s; U /= np.linalg.norm(U); N_ = np.cross(D, U); w = J['handL'] * [s, 1, 1]; S.add(S.cone(w - D * .05, w + D * .03, .025, .030), 0); at = lambda l, u, n=0: w + D * l + U * u + N_ * n * s
        for u in (-.034, -.012, .012, .034): lock(S, np.array([np.r_[at(.02, u * .5), .021], np.r_[at(.155, u * 1.25), .0205]]), .018)
        for i, (u, l) in enumerate(((-.046, .200), (-.016, .235), (.016, .225), (.046, .180))):
            q = [np.r_[at(.150, u), .0185], np.r_[at(.150 + l * .42, u * 1.30, .010), .0145], np.r_[at(.150 + l * .46, u * 1.32, .010), .0165], np.r_[at(.150 + l * .76, u * 1.45, -.006), .0120], np.r_[at(.150 + l * .80, u * 1.46, -.008), .0135], np.r_[at(.150 + l, u * 1.50, -.030), .0100], np.r_[at(.150 + l + .042, u * 1.52, -.050), .0022]]; lock(S, np.array(q), .006)
        q = [np.r_[at(.030, -.034), .022], np.r_[at(.090, -.088, -.010), .0175], np.r_[at(.150, -.122, -.024), .0145], np.r_[at(.205, -.136, -.038), .0110], np.r_[at(.242, -.140, -.050), .0022]]; lock(S, np.array(q), .012)
        for u in (-.030, -.010, .012, .032): lock(S, np.array([np.r_[at(.03, u * .5, .020), .0050], np.r_[at(.150, u * 1.2, .019), .0062]]), .006)
        hands_.append(S.mesh('h' + str(s)))
    whole = merge([body, head, *hands_], .0066, 'whole'); c, n = co(whole).astype(float), vn(whole); d = .0035 * (noise3(c, 26, 12, 3) - .5); v = np.abs(noise3((c + .02 * noise3(c, 9, 14, 1)[:, None]) * [1.6, 1.6, .16], 15, 13, 1) - .5); d += .0030 * (1 - sstep(v, .010, .060)) * np.maximum(sstep(np.abs(c[:, 0]), .20, .30), sstep(-c[:, 2], -1.55, -1.40)); set_co(whole, c + n * d[:, None])
    # ── ผ้าเตี่ยวเก่าขาด ──
    S = Sculpt((-.23, -.26, 1.00), (.23, .20, 1.83), .0062); T = smin(S.ell((0, .015, 1.700), (.150, .108, .100)), S.ell((0, -.050, 1.930), (.128, .128, .150)), .05); sh_ = smax(np.abs(T - .016) - .0065, np.abs(S.Z - 1.735) - .055, .006); S.add(sh_, 0)
    wav = .012 * np.sin(S.X * 60 + S.Z * 9) + .010 * np.sin(S.X * 31 + 1); fl = lambda y, hw, z0, z1, dy: smax(smax(np.abs(S.Y - y - wav - dy * (1.76 - S.Z)) - .0065, np.abs(S.X + .012 * np.sin(S.Z * 14)) - hw - .02 * (1.76 - S.Z), .006), smax(S.Z - z0, z1 + .045 * np.sin(S.X * 47 + 2) + .030 * np.sin(S.X * 111) - S.Z, .003), .004); S.add(fl(-.142, .082, 1.775, 1.160, .02), .006); S.add(fl(.128, .090, 1.765, 1.250, .05), .006); lump(S, (.040, -.158, 1.745), (.042, .026, .034), .012); cloth_ = S.mesh('cloth_'); smooth(cloth_, 1, .3)
    # ── กระดูก ──
    def w_body(o):
        T_ = {'hips': J['chest'], 'chest': (0, .035, 2.62), 'head': (0, .02, 3.32), 'jaw': (0, -.08, 3.0)}
        for s in 'LR': k = 1 if s == 'L' else -1; T_['hand' + s] = J['hand' + s] + V(k * .13, -.03, -.33); T_['foot' + s] = (k * .148, -.20, .02); T_['thigh' + s] = J['shin' + s]; T_['shin' + s] = J['foot' + s]
        c = co(o).astype(float); W = np.zeros((len(c), 16), np.float32) # น้ำหนักตามระยะถึงท่อนกระดูก (ผิวซ้อนกันหลายชั้น โปรแกรมคิดเองไม่ได้)
        for b in BONES:
            if b != 'jaw': _, v = seg(c, np.array(J[b], float), np.array(T_[b], float) if b in T_ else J[{'arm': 'fore', 'fore': 'hand'}[b[:-1]] + b[-1]]); W[:, bi(b)] = 1 / (np.linalg.norm(v, axis=1) + .012) ** 5
        W /= W.sum(1, keepdims=True); e = edges(o); deg = np.bincount(e.ravel(), minlength=len(W)).clip(1)[:, None]
        for _ in range(2): g = np.zeros_like(W); np.add.at(g, e[:, 0], W[e[:, 1]]); np.add.at(g, e[:, 1], W[e[:, 0]]); W = .5 * W + .5 * g / deg
        # คอยาว: โค้งจากอกไปหัว
        nk = (np.abs(c[:, 0]) < .14) & (c[:, 2] > 2.60); k = sstep(c[:, 2], 2.66, 3.02); W[nk] = 0; W[nk, bi('chest')] = 1 - k[nk]; W[nk, bi('head')] = k[nk]; put_weights(o, W)
    def w_cloth(o): c = co(o); W = np.zeros((len(c), 16), np.float32); k = sstep(-c[:, 2], -1.66, -1.40) * .75; lr = sstep(c[:, 0], -.05, .05); W[:, bi('hips')] = 1 - k; W[:, bi('thighL')] = k * lr; W[:, bi('thighR')] = k * (1 - lr); put_weights(o, W)
    # ── ผมยาวบางรุงรัง ──
    hc = V(0, .024, 3.215)
    def out_(p):
        q = p - hc; d = np.linalg.norm(q / [.090, .116, .114])
        if p[2] > 3.10: return hc + q * np.clip(d, 1.01, 1.08) / max(d, .3)
        f = np.hypot(p[0] / .085, (p[1] - .02) / .085); p = np.array([p[0] / f, .02 + (p[1] - .02) / f, p[2]]) if f < 1 else p; g = np.hypot(p[0] / .24, (p[1] - .02) / .15); return np.array([p[0] / g, .02 + (p[1] - .02) / g, p[2]]) if (g < 1 and p[2] < 2.60) else p
    def tress(m, seg_, seed):
        q = rng(seed); o = []
        for i in range(m): a = [-.75, .80, 1.2, -1.3, 1.7, -1.8, 2.2, -2.3, 2.7, -2.8, 3.1, -.95, 1.0, 1.45, -1.55, 2.0, -2.05, 2.45, -2.55, 2.95][i % 20] + (q.rand() - .5) * .2; root = hc + V(math.sin(a) * .070, -math.cos(a) * .090, .080); o.append(strand(root, (math.sin(a), -math.cos(a), .1), .55 + .45 * q.rand(), .017 + .008 * q.rand(), seg_, q, out_, .8, .40))
        return o
    K0, K1 = locks(tress(20, 7, 4), 'k0'), locks(tress(10, 4, 4), 'k1')
    for k in (K0, K1): z = co(k)[:, 2]; W = np.zeros((len(z), 16), np.float32); t = sstep(-z, -2.95, -2.60); W[:, bi('head')] = 1 - t; W[:, bi('chest')] = t; put_weights(k, W)
    # ── สี ──
    def p_body(P, N):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x); n1, n2, n3 = noise3(P, 5, 301, 3), noise3(P, 28, 302, 2), noise3(P, 95, 303, 2); c = np.ones((len(P), 3), np.float32) * [.50, .455, .39]; c *= (.80 + .22 * n2 + .16 * n3)[:, None]; c = mix(c, (.62, .60, .54), .55 * sstep(n1, .42, .66)); c = mix(c, (.32, .27, .25), .50 * sstep(noise3(P, 8, 304, 2), .50, .72)); far = np.maximum(sstep(-z, -.75, -.05) * (ax < .3), sstep(-z, -1.60, -1.05) * (ax > .45)); c = mix(c, (.135, .110, .100), .88 * sstep(far + .25 * (n2 - .5), .30, .95)); v = np.abs(noise3((P + .02 * noise3(P, 9, 14, 1)[:, None]) * [1.6, 1.6, .16], 15, 13, 1) - .5); c = mix(c, (.27, .24, .25), .40 * (1 - sstep(v, .010, .060)) * np.maximum(ax > .20, z < 1.5))
        h = z > 2.93; fr = h & (y < -.03); e = np.hypot(ax - .0365, z - 3.156); c = mix(c, (.055, .030, .030), .95 * fr * (1 - sstep(e, .016, .033))); m = np.hypot(x, z - 3.048); c = mix(c, (.30, .13, .12), fr * .8 * (1 - sstep(m, .014, .024))); c = mix(c, (.020, .006, .006), fr * (1 - sstep(m, .0085, .0125))); cap = h * sstep(z - np.interp(np.abs(np.arctan2(x, -(y - .01))), [0, .6, 1.2, 1.8, 3.2], [3.262, 3.250, 3.200, 3.130, 3.080]), -.01, .02); c = mix(c, (.115, .10, .095), .80 * cap * (.6 + .6 * n3)); return c, np.ones(len(P))
    def p_cloth(P, N): n1 = noise3(P, 9, 310, 3); c = np.ones((len(P), 3), np.float32) * [.50, .43, .32] * (.70 + .5 * noise3(P * [1, 1, .2], 60, 311, 2))[:, None]; c = mix(c, (.20, .15, .11), .8 * sstep(n1 + .35 * sstep(-P[:, 2], -1.6, -1.2), .45, .85)); return c, np.ones(len(P))
    def iris(u, v): r = np.hypot(u, v); c = np.ones((len(u), 3), np.float32) * [.85, .80, .66]; c = mix(c, (.72, .20, .12), .7 * sstep(r, .5, .95)); return mix(c, (.03, .01, .01), 1 - sstep(r, .16, .22))
    return craft('pret', J, [('whole', whole, 4000, 980, 1., .016, w_body, p_body), ('cloth_', cloth_, 380, 120, .7, .012, w_cloth, p_cloth)], (K0, K1, (.115, .10, .095)), ([(.0365, -.0590, 3.156), (-.0365, -.0590, 3.156)], .0158, iris), (.80, .75), dict(patch=1.6, view=dict(dist=9.6, z=1.72, head=3.12)))

if __name__ == '__main__':
    for a in sys.argv[sys.argv.index('--') + 1:]: globals()[a]()
