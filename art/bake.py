"""ขั้น 3: ลดโพลิกอน คลี่ UV เบครายละเอียดจากโมเดลละเอียด ลงสี แล้วส่งออกเข้าเกม

ภาพผิว 1 แผ่นต่อชุด: ครึ่งซ้าย = สี, ครึ่งขวา = สัดส่วนที่ย้อมสีได้ (ขาว = ใช้สีผิว/สีผ้าของแต่ละคน)
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gear import *
from mathutils.bvhtree import BVHTree

SIZE = int(os.environ.get('TEX', 1024))
SLOT = dict(skin=0, top=1, bottom=2, hair=3, shoe=4, hat=5, gear=6, bag=7)

# ───────────── เมช ─────────────
def tris(o, m=None):
    a = np.empty(len(o.data.polygons), np.int32); o.data.polygons.foreach_get('loop_total', a); a = a - 2; return int(a.sum() if m is None else a[m].sum())
def fcen(o): a = np.empty(len(o.data.polygons) * 3, np.float32); o.data.polygons.foreach_get('center', a); return a.reshape(-1, 3)
def fnor(o): a = np.empty(len(o.data.polygons) * 3, np.float32); o.data.polygons.foreach_get('normal', a); return a.reshape(-1, 3)
def subset(o, m, name):
    """คัดเฉพาะหน้าที่ m เป็นจริง"""
    n = dup(o, name); bm = bmesh.new(); bm.from_mesh(n.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not m[f.index]], context='FACES'); bm.to_mesh(n.data); bm.free(); return n
def reduce(o, jobs):
    """ลดโพลิกอนทีละบริเวณโดยผิวยังต่อกันสนิท jobs = [(ฟังก์ชันเลือกหน้า, จำนวนสามเหลี่ยมที่ต้องการ)]"""
    bpy.context.tool_settings.mesh_select_mode = (False, False, True)
    for sel, want in jobs:
        for _ in range(6): # คำสั่งลดเฉพาะส่วนมักลดไม่ถึงเป้าในครั้งเดียว
            m = sel(o); n = tris(o, m)
            if n <= want * 1.07 or not n: break
            me = o.data; me.vertices.foreach_set('select', np.zeros(len(me.vertices), bool)); me.edges.foreach_set('select', np.zeros(len(me.edges), bool)); me.polygons.foreach_set('select', m); me.update(); active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.decimate(ratio=max(.05, want / n)); bpy.ops.object.mode_set(mode='OBJECT')
            if tris(o, sel(o)) > n * .97: break
    return shade(o)
def neighbours(o):
    ek = {}
    for p in o.data.polygons:
        for e in p.edge_keys: ek.setdefault(e, []).append(p.index)
    return ek
def majority(o, r, it=4):
    nb = [[] for _ in r]
    for f in neighbours(o).values():
        if len(f) == 2: nb[f[0]].append(f[1]); nb[f[1]].append(f[0])
    r = np.array(r)
    for _ in range(it):
        q = r.copy()
        for i, n in enumerate(nb):
            v = [r[j] for j in n]
            if len(v) > 1 and v.count(r[i]) * 2 < len(v): q[i] = max(set(v), key=v.count)
        r = q
    return r

# ───────────── UV ─────────────
def uv_get(o): a = np.empty(len(o.data.loops) * 2, np.float32); o.data.uv_layers.active.data.foreach_get('uv', a); return a.reshape(-1, 2)
def uv_set(o, a): o.data.uv_layers.active.data.foreach_set('uv', np.asarray(a, np.float32).ravel()); o.data.update()
def fresh_uv(o):
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap')
def unwrap(o, panel=None):
    """คลี่ผิวตามแผ่นแพทเทิร์น (panel ต่อหน้า) หรือให้โปรแกรมแบ่งแผ่นเอง"""
    fresh_uv(o); active(o)
    if panel is not None:
        bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
        for e in bm.edges: f = e.link_faces; e.seam = len(f) != 2 or panel[f[0].index] != panel[f[1].index]
        bm.to_mesh(o.data); bm.free()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    if panel is None: bpy.ops.uv.smart_project(angle_limit=math.radians(76), island_margin=.004, area_weight=.3)
    else: bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.004)
    bpy.ops.object.mode_set(mode='OBJECT')
def islands(o):
    """หมายเลขแผ่น UV ต่อหน้า"""
    uv = np.round(uv_get(o) * 20000).astype(int); par = list(range(len(o.data.polygons))); key = {}
    def find(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for p in o.data.polygons:
        for l in p.loop_indices:
            k = (o.data.loops[l].vertex_index, uv[l, 0], uv[l, 1]); j = key.setdefault(k, p.index)
            if j != p.index: par[find(p.index)] = find(j)
    r = np.array([find(i) for i in range(len(par))]); return np.unique(r, return_inverse=True)[1]
def tri_arrays(o):
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles); L = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('loops', L); V = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('vertices', V); F = np.empty(n, np.int32); me.loop_triangles.foreach_get('polygon_index', F); return L.reshape(-1, 3), V.reshape(-1, 3), F
def balance(o, weight=1.):
    """ให้ความละเอียดภาพต่อพื้นที่ผิวเท่ากันทุกแผ่น แล้วคูณความสำคัญ"""
    L, V, F = tri_arrays(o); c = co(o)[V]; uv = uv_get(o); t = uv[L]; a3 = np.linalg.norm(np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]), axis=1) / 2; a2 = np.abs((t[:, 1, 0] - t[:, 0, 0]) * (t[:, 2, 1] - t[:, 0, 1]) - (t[:, 1, 1] - t[:, 0, 1]) * (t[:, 2, 0] - t[:, 0, 0])) / 2; isl = islands(o); w = np.broadcast_to(np.asarray(weight, float), len(isl)); lt = np.empty(len(o.data.polygons), np.int32); o.data.polygons.foreach_get('loop_total', lt); li = np.repeat(isl, lt)
    for i in range(isl.max() + 1):
        m = isl[F] == i; k = math.sqrt(a3[m].sum() / max(1e-12, a2[m].sum())) * w[isl == i].mean(); q = li == i; uv[q] = (uv[q] - uv[q].mean(0)) * k
    uv_set(o, uv)
def pack(objs, px=5):
    """จัดแผ่นของทุกชิ้นลงภาพเดียวกัน"""
    active(objs[0], *objs[1:]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=px / SIZE, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')

def lod(o, jobs, name=None):
    """ทำรุ่นเบาจาก o แล้วลอก UV และช่องสีจากผิวเดิมทีละแผ่น"""
    l = dup(o, name or o.name + '_1'); [o_.data.attributes.remove(o_.data.attributes['slot']) for o_ in [l] if 'slot' in l.data.attributes]
    if isinstance(jobs, int): decimate(l, jobs)
    else: reduce(l, jobs)
    L, V, F = tri_arrays(o); P = co(o); uv = uv_get(o); isl = islands(o); T = isl[F]; sl = fattr(o, 'slot') if 'slot' in o.data.attributes else None; n = fnor(o); vs = [Vector(p) for p in P]; ids = [np.nonzero(T == i)[0] for i in range(isl.max() + 1)]; B = [BVHTree.FromPolygons(vs, V[q].tolist()) for q in ids]; A = BVHTree.FromPolygons(vs, V.tolist()); fresh_uv(l); out = np.zeros((len(l.data.loops), 2), np.float32); s2 = np.zeros(len(l.data.polygons), np.int32)
    for p in l.data.polygons:
        c = p.center; best = None
        for q, _, j, d in A.find_nearest_range(c, .05) or [A.find_nearest(c)]:
            s = d - .02 * p.normal.dot(Vector(n[F[j]]))
            if best is None or s < best[0]: best = (s, j)
        j = best[1]; i = T[j]
        if sl is not None: s2[p.index] = sl[F[j]]
        for k in p.loop_indices:
            q, _, t, _ = B[i].find_nearest(l.data.vertices[l.data.loops[k].vertex_index].co); t = ids[i][t]; a, b, c_ = P[V[t]]; e0, e1, e2 = b - a, c_ - a, np.array(q) - a; d00, d01, d11, d20, d21 = e0 @ e0, e0 @ e1, e1 @ e1, e2 @ e0, e2 @ e1; dn = max(1e-14, d00 * d11 - d01 * d01); v, w = (d11 * d20 - d01 * d21) / dn, (d00 * d21 - d01 * d20) / dn; out[k] = uv[L[t]].T @ np.array([1 - v - w, v, w])
    uv_set(l, out)
    if sl is not None: fattr(l, 'slot', s2)
    return shade(l)

# ───────────── แปลงผิวเป็นภาพ ─────────────
class Sheet:
    """ภาพผิวหนึ่งแผ่น: ตำแหน่ง ทิศผิว เงาซอก ของทุกพิกเซล"""
    def __init__(s, objs):
        n = SIZE; s.P = np.zeros((n, n, 3), np.float32); s.NL = np.zeros((n, n, 3), np.float32); s.part = np.full((n, n), -1, np.int16); s.face = np.zeros((n, n), np.int32); s.names = [o.name for o in objs]
        for k, o in enumerate(objs):
            L, V, F = tri_arrays(o); T = uv_get(o)[L] * n - .5; c = co(o)[V]; m = vn(o)[V]; lo = np.floor(T.min(1)).astype(int).clip(0, n - 1); hi = np.ceil(T.max(1)).astype(int).clip(0, n - 1)
            for i in range(len(T)):
                (x0, y0), (x1, y1) = lo[i], hi[i]; a, b, c_ = T[i]; den = (b[0] - a[0]) * (c_[1] - a[1]) - (b[1] - a[1]) * (c_[0] - a[0])
                if abs(den) < 1e-9: continue
                X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); v = ((X - a[0]) * (c_[1] - a[1]) - (Y - a[1]) * (c_[0] - a[0])) / den; w = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / den; u = 1 - v - w; q = (u > -.02) & (v > -.02) & (w > -.02)
                if not q.any(): continue
                yy, xx = Y[q], X[q]; B = np.c_[u[q], v[q], w[q]]; s.P[yy, xx] = B @ c[i]; s.NL[yy, xx] = B @ m[i]; s.part[yy, xx] = k; s.face[yy, xx] = F[i]
        s.m = s.part >= 0; s.NL /= np.maximum(1e-6, np.linalg.norm(s.NL, axis=2))[..., None]; s.N = s.NL.copy(); s.AO = np.ones((n, n), np.float32); s.C = np.zeros((n, n, 3), np.float32); s.rgb = np.ones((n, n, 3), np.float32) * .5; s.a = np.ones((n, n), np.float32)
    def bake(s, k, low, high, cage=.02, col=False, dist=.16, ao=24):
        """เบคความละเอียดของชิ้น k จาก high"""
        w = bpy.context.scene.world or bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.light_settings.distance = dist; q = s.part == k
        im = bake(low, [high], SIZE, 'n', cage=cage, margin=0); a = pixels(im) * 2 - 1; bpy.data.images.remove(im); l = np.linalg.norm(a, axis=2); ok = q & (l > .5) & (l < 1.3); s.N[ok] = np.c_[a[ok][:, 0], -a[ok][:, 2], a[ok][:, 1]] / l[ok][:, None]
        im = bake(low, [high], SIZE, 'ao', cage=cage, samples=ao, margin=0); a = pixels(im)[..., 0]; bpy.data.images.remove(im); s.AO[ok] = a[ok]
        if col: high_m = list(high.data.materials); setmat(high, mat_color('c')); im = bake(low, [high], SIZE, 'c', cage=cage, margin=0); s.C[q] = pixels(im)[q]; bpy.data.images.remove(im)
    def blur_ao(s, it=2):
        """ลดเม็ดรบกวนของเงาซอก"""
        a, m = s.AO, s.m.astype(np.float32)
        for _ in range(it):
            t = a * m; n = m.copy(); z = t.copy()
            for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)): z += np.roll(t, d, ax); n += np.roll(m, d, ax)
            a = np.where(s.m, z / np.maximum(n, 1), a)
        s.AO = a
    def finish(s, ao=.85, relief=.6):
        """รวมเงาซอกและแสงเงาของรอยยับลงในสี เพื่อให้มือถือไม่ต้องคำนวณนอร์มัลแมป"""
        L = np.array([.12, -.42, .9]); L /= np.linalg.norm(L); d = (s.N - s.NL) @ L; k = np.clip(1 + relief * d, .55, 1.45) * (1 - ao + ao * np.power(np.maximum(s.AO, .30), .9)); s.rgb = s.rgb * k[..., None]
    def save(s, name, keep=None):
        lum = s.rgb.max(2); a = np.maximum(s.a, 1 - sstep(lum, .16, .34)); s.a = a if keep is None else np.where(keep, s.a, a) # สีเข้มจัดถือว่าย้อมได้ ขอบจึงไม่เกิดเส้นขาว
        rgb = fill(s.rgb, s.m); a = fill(s.a[..., None], s.m)[..., 0]; save_img(os.path.join(OUT, name + '.webp'), np.concatenate([rgb, np.repeat(a[..., None], 3, 2)], 1), 86); print('[ภาพ]', name, SIZE, 'ใช้พื้นที่', round(float(s.m.mean()), 2))

def fill(a, m):
    """เติมสีนอกแผ่น UV จากพิกเซลใกล้เคียง กันขอบเพี้ยนตอนย่อภาพ"""
    if a.shape[0] == 1: return a
    h, w = a.shape[:2]; A = a * m[..., None]; q = lambda x: x.reshape(h // 2, 2, w // 2, 2, *x.shape[2:]).sum((1, 3)); n = q(m.astype(np.float32)); s = q(A) / np.maximum(n, 1)[..., None]; up = fill(s, n > 0) if min(h, w) > 2 else s; return np.where(m[..., None], a, np.repeat(np.repeat(up, 2, 0), 2, 1))

# ───────────── ลวดลายพื้นฐาน ─────────────
def noise3(P, f, seed=0, octv=3):
    out = np.zeros(P.shape[:-1], np.float32); amp, tot = 1., 0.
    for o in range(octv):
        q = P * f * 2 ** o + seed * 13.7 + o * 5.1; i = np.floor(q).astype(np.int64); u = q - i; u = u * u * (3 - 2 * u); r = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    h = ((i[..., 0] + dx) * 73856093) ^ ((i[..., 1] + dy) * 19349663) ^ ((i[..., 2] + dz) * 83492791) ^ (seed * 7919 + o * 104729); h = (h ^ (h >> 13)) * 1274126177 & 0x7fffffff; h = (h ^ (h >> 16)) & 0xffff
                    r = r + (h / 65535.) * (u[..., 0] if dx else 1 - u[..., 0]) * (u[..., 1] if dy else 1 - u[..., 1]) * (u[..., 2] if dz else 1 - u[..., 2])
        out += r * amp; tot += amp; amp *= .5
    return out / tot
def gauss(P, c, r): return np.exp(-((P - np.asarray(c)) ** 2).sum(-1) / (r * r))
def dnear(P, Q):
    out = np.empty(len(P), np.float32)
    for i in range(0, len(P), 20000): out[i:i + 20000] = np.sqrt(((P[i:i + 20000, None] - Q[None]) ** 2).sum(-1).min(1))
    return out
def mix(c, d, t): t = np.clip(np.asarray(t), 0, 1); return c * (1 - t[..., None]) + np.asarray(d, np.float32) * t[..., None]
def over(c, a, col, m):
    """ทับด้วยสีคงที่ (ไม่ย้อม) โดยขอบไล่สีถูกต้องกับทุกสีที่ย้อมทีหลัง"""
    m = np.clip(np.asarray(m, np.float32), 0, 1)[:, None]; T = c * a[:, None] * (1 - m); X = c * (1 - a[:, None]) * (1 - m) + np.asarray(col, np.float32) * m; n = T + X; return n, T.mean(1) / np.maximum(1e-4, n.mean(1))
def line(d, w): return 1 - sstep(np.abs(d), w * .6, w * 1.4)
def rims(o):
    """แนวขอบเปิดของชิ้นผ้า เช่น คอ ปลายแขน ชาย"""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); E = [e for e in bm.edges if e.is_boundary]; adj = {}
    for e in E: a, b = e.verts; adj.setdefault(a.index, []).append(b.index); adj.setdefault(b.index, []).append(a.index)
    seen, out, comp = set(), [], {}
    for v in adj:
        if v in seen: continue
        st, q = [v], []; seen.add(v)
        while st:
            x = st.pop(); q.append(x); comp[x] = len(out); [(seen.add(y), st.append(y)) for y in adj[x] if y not in seen]
        out.append([len(q)])
    for e in E: # แตกขอบเป็นจุดถี่ ๆ ไม่ให้เส้นด้ายกลายเป็นวงกลม
        a, b = (np.array(v.co) for v in e.verts); k = max(1, int(np.ceil(np.linalg.norm(b - a) / .0025))); out[comp[e.verts[0].index]] += [a + (b - a) * i / k for i in range(k)]
    out = [np.array(q[1:]) for q in out if q[0] > 8]
    bm.free(); return out

LAND = dict(m=dict(ex=.033, ey=-.122, ez=1.574, er=.012, mz=1.5010, mt=1.5105, mb=1.4875, mw=.0265, nz=1.539, chin=1.467), f=dict(ex=.032, ey=-.124, ez=1.534, er=.012, mz=1.4650, mt=1.4800, mb=1.4525, mw=.0245, nz=1.505, chin=1.432))

# ───────────── ลงสีผิว ─────────────
def paint_skin(P, N, reg, sex, J, z=False, seed=1, bald=False):
    """คืน (สีคูณ, สัดส่วนที่ย้อมด้วยสีผิว)"""
    L = LAND[sex]; x, y, h = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x); head = reg == 0; n1 = noise3(P, 9, seed); n2 = noise3(P, 45, seed + 1); n3 = noise3(P, 160, seed + 2, 2); c = np.ones((len(P), 3), np.float32); a = np.ones(len(P), np.float32); fr = sstep(-N[:, 1], .0, .5)
    c *= (.93 + .07 * n2)[:, None] * (.97 + .06 * (n3 - .5))[:, None]; c = mix(c, (.98, .86, .80), .45 * sstep(n1, .45, .75))
    lip = lambda t: (1 - (ax / L['mw']) ** 2).clip(0); up = L['mz'] + (L['mt'] - L['mz']) * np.sqrt(lip(0)) * (1 - .18 * np.exp(-(ax / .004) ** 2)); lo = L['mz'] - (L['mz'] - L['mb']) * np.sqrt(lip(0)); front = head & (y < L['ey'] - .004)
    lips = front * sstep(up - h, -.0012, .0012) * sstep(h - lo, -.0015, .0015) * (ax < L['mw']); mline = front * np.exp(-((h - L['mz'] + .0010 * (ax / L['mw']) ** 2) / .0012) ** 2) * sstep(-ax, -L['mw'] * 1.06, -L['mw'] * .9)
    ed = np.sqrt((ax - L['ex']) ** 2 + (y - L['ey']) ** 2 + (h - L['ez']) ** 2); eye2 = np.hypot(ax - L['ex'], h - L['ez'])
    hl = np.array([0, -.047, L['ez'] + .028]); phi = np.arctan2(x, -(y - hl[1])); scalp = head * sstep(h - (hl[2] + hairline(phi, sex)), -.004, .012)
    hands = np.isin(reg, [8, 9]); feet = np.isin(reg, [14, 15]); joint = sum(gauss(P, J[k], .045) for k in ('foreL', 'foreR', 'shinL', 'shinR'))
    if not z:
        c = mix(c, (1., .74, .68), .38 * head * fr * (gauss(np.c_[ax, y, h], (.046, -.105, L['nz'] - .008), .024) + .8 * gauss(np.c_[ax, y, h], (0, -.16, L['nz'] - .002), .013) + .5 * gauss(np.c_[ax, y, h], (.082, -.03, L['nz'] + .01), .03)))
        c = mix(c, (.80, .62, .60), .35 * head * np.exp(-((eye2 - .019) / .008) ** 2) * (h < L['ez'])); c = mix(c, (1., .78, .72), .30 * (hands * sstep(n2, .3, .7) + joint * .7 + feet * .3))
        if sex == 'm': beard = head * sstep(L['mz'] + .012 - h, -.012, .02) * sstep(h - (L['chin'] - .03), 0, .03) * sstep(-y, .045, .09); c = mix(c, (.74, .72, .74), .26 * beard); c = mix(c, (.70, .66, .66), .22 * front * np.exp(-((h - (L['mt'] + .005)) / .005) ** 2) * (ax < .024))
        c = mix(c, (.90, .70, .66) if sex == 'm' else (.90, .60, .58), .72 * lips); c = mix(c, (.45, .24, .24), .85 * mline)
    else:
        c = mix(c, (.80, .88, .74), .55); c = mix(c, (.60, .60, .72), .55 * sstep(n1, .42, .72)); c = mix(c, (.70, .74, .42), .35 * sstep(noise3(P, 14, seed + 5), .5, .75)); c = mix(c, (.52, .40, .50), .5 * (hands + feet) * (.5 + .5 * n2)); q_ = P * [1.35, 1.35, .75] + .010 * (np.stack([noise3(P, 30, seed + 20 + k, 2) for k in range(3)], 1) - .5); v = np.abs(noise3(q_, 26, seed + 7, 1) - .5); vm = sstep(noise3(P, 11, seed + 8), .50, .66); c = mix(c, (.42, .45, .56), .50 * (1 - sstep(v, .004, .016)) * vm)
        c = mix(c, (.42, .26, .30), .72 * head * np.exp(-(eye2 / .021) ** 2)); c = mix(c, (.50, .34, .36), .5 * lips); c = mix(c, (.10, .03, .03), .92 * front * np.exp(-((h - L['mz'] + .001) / .0036) ** 2) * sstep(-ax, -L['mw'] * 1.1, -L['mw'] * .8)); a = a * .72
        # เลือดรอบปาก คาง คอ และมือ
        dr = noise3(np.c_[x * 60, y * 40, h * 7], 1, seed + 11, 3); bl = head * sstep(-y, .05, .10) * (gauss(np.c_[ax, y * .5, h], (0, -.075, L['mz'] - .010), .036) * 1.25 + .85 * sstep(L['mz'] - h, 0, .02) * np.exp(-(ax / .034) ** 2)); bm_ = sstep(bl + (dr - .5) * 1.1, .42, .62); fm = (np.isin(reg, [8, 9]) + .6 * np.isin(reg, [6, 7]) * sstep(n1, .4, .6)); bm_ = np.maximum(bm_, .85 * fm * sstep(noise3(P, 26, seed + 13), .46, .62))
        c, a = over(c, a, np.array([.27, .045, .035]) * (.6 + .8 * n2)[:, None], bm_ * .93)
        # แผลเน่า/รอยกัด
        R_ = np.random.RandomState(seed + 40); W = [((s_ * .055, -.095, L['nz'] - .02), .020) for s_ in ([1] if sex == 'm' else [-1])] + [(J['foreL'] * .45 + J['handL'] * .55 + [0, -.03, .02], .030), (J['armR'] * .4 + J['foreR'] * .6 + [0, -.045, 0], .036), (J['shinL'] * .5 + J['footL'] * .5 + [0, -.05, 0], .036), (J['shinR'] * .75 + J['footR'] * .25 + [0, -.05, 0], .028), (J['head'] + [.045, -.02, -.02], .024), ((-.07, -.13, J['armL'][2] - .07), .045), ((.06, -.1, J['chest'][2] + .02), .05)]
        for w, r in W: g = gauss(P, w, r) + (n2 - .5) * .7 + (n3 - .5) * .25; e = sstep(g, .30, .42); i = sstep(g, .48, .66); c, a = over(c, a, (.34, .13, .13), .86 * e); c, a = over(c, a, np.array([.42, .06, .05]) * (.5 + .9 * n3)[:, None], i)
        c = mix(c, (.42, .36, .28), .45 * sstep(noise3(P, 7, seed + 17), .52, .72))
    # คิ้ว ขนตา โคนผม
    t = np.clip((ax - .011) / .043, 0, 1); bz = L['ez'] + .0205 + .0065 * np.sin(np.clip(t * 1.25, 0, 1) * np.pi * .8) - .004 * t; bw = np.interp(t, [0, .3, 1], [.0034, .0038, .0012]) * (1. if sex == 'm' else .72); brow = head * (y < -.09) * (ax > .009) * (ax < .056) * (1 - sstep(np.abs(h - bz), bw * .7, bw * 1.5)) * (.72 + .28 * n3); c, a = over(c, a, (.085, .062, .05), .92 * brow)
    lash = head * (1 - sstep(ed - L['er'], .0008, .0026)) * (y < L['ey']) * (eye2 < .02); c, a = over(c, a, (.13, .09, .08) if not z else (.28, .08, .08), .85 * lash)
    dots = .75 + .5 * n3; sc = scalp * (.62 if not z else .5) * np.clip(dots, .6, 1); c, a = over(c, a, (.15, .12, .105), sc); nail = 0; return np.clip(c, 0, 1), np.clip(a, 0, 1)
def paint_eye(u, v, z=False):
    """ลูกตา u,v = -1..1 มองจากด้านหน้า"""
    r = np.hypot(u, v); c = np.ones((len(u), 3), np.float32) * [.93, .91, .88]; c *= (1 - .30 * sstep(v, .1, .8))[:, None]; c = mix(c, (.80, .52, .48), .45 * sstep(r, .55, .95))
    if z: c = mix(c, (.72, .66, .42), .6); c = mix(c, (.66, .14, .10), .75 * sstep(r, .42, .9)); c = mix(c, (.62, .64, .56), 1 - sstep(r, .40, .46)); return mix(c, (.25, .24, .22), .75 * (1 - sstep(r, .10, .17)))
    c = mix(c, (.20, .115, .07), 1 - sstep(r, .47, .53)); c = mix(c, (.36, .21, .11), .7 * (1 - sstep(r, .30, .44))); c = mix(c, (.02, .015, .015), 1 - sstep(r, .20, .25)); return mix(c, (1, 1, 1), 1 - sstep(np.hypot(u + .17, v - .2), .07, .12))

# ───────────── ลงสีเสื้อผ้าและของสวมใส่ ─────────────
def footframe(P):
    """พิกัดในรองเท้าแต่ละข้าง: t 0 ปลาย-1 ส้น, w ขวาง"""
    t = np.zeros(len(P)); w = np.zeros(len(P))
    for m in (P[:, 0] > 0, P[:, 0] <= 0):
        q = P[m][:, :2]
        if not len(q): continue
        c = q.mean(0); _, _, v = np.linalg.svd(q - c, full_matrices=False); ax = v[0] * (1 if v[0][1] > 0 else -1); l = (q - c) @ ax; t[m] = (l - l.min()) / (l.max() - l.min()); w[m] = (q - c) @ np.array([-ax[1], ax[0]])
    return t, w
def paint_wear(n, P, N, NL, C, J, sex, high, L):
    """สีของเสื้อผ้า/อุปกรณ์แต่ละชิ้น"""
    x, y, h = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x); c = np.ones((len(P), 3), np.float32) * .96; a = np.ones(len(P), np.float32); w = J['chest'][2] - .05; sh = J['armL'][2]; nk = J['head'][2] - .04; kz = J['shinL'][2]; front = NL[:, 1] < 0; wv = noise3(P, 260, 3, 1); big = noise3(P, 8, 5, 3); c *= (.95 + .08 * (wv - .5) + .06 * (big - .5))[:, None]; dk = lambda t, k=.72: c.__imul__((1 - (1 - k) * np.clip(t, 0, 1))[:, None])
    def tint(col, m): nonlocal c, a; c, a = over(c, a, col, m)
    if n in ('tee', 'shirtS', 'shirtL', 'gown'):
        for q in rims(high):
            m = q.mean(0); d = dnear(P, q)
            if abs(m[0]) < .05 and m[2] > sh - .02: dk(d < .013, .90); dk(line(d - .013, .0012), .66)
            else: dk(line(d - .019, .0012), .70); dk(line(d - .001, .002), .8)
        if n in ('shirtS', 'shirtL'):
            dk(line(ax - .0165, .0012) * front, .62); dk(line(x - .0165 + .003, .002) * front, .85)
            for k in range(7): z = nk - .035 - k * .078; d = np.hypot(x, h - z); tint((.90, .88, .82), (1 - sstep(d, .0046, .0058)) * front); dk(line(d - .0062, .0010) * front, .6)
            u, v = (x - .085) / .042, (h - (sh - .100)) / .046; e = np.maximum(np.abs(u), np.abs(v)); dk(line((e - 1) * .042, .0013) * front, .60); dk((line(v * .046 - .032, .0013) * (np.abs(u) < 1)) * front, .62)
            if n == 'shirtL':
                for s in 'LR': d_ = J['hand' + s] - J['fore' + s]; u = ((P - J['fore' + s]) @ d_) / (d_ @ d_) * (np.sign(x) == np.sign(J['hand' + s][0])); dk(line((u - .80) * .24, .0014), .62)
        if n == 'gown': dk((np.sin(ax * 330) * np.sin(h * 330) > .55), .88); dk(line(ax, .0014) * ~front, .6)
    elif n in ('pants', 'shorts'):
        if n == 'pants':
            b = h > w - .024; tint((.17, .115, .08), b * .97); c *= np.where(b & (line(h - (w - .021), .001) > .5), .7, 1)[:, None]; bu = b & front & (ax < .020); tint((.74, .68, .50), bu * .95); tint((.2, .17, .12), (bu & (ax < .013) & (np.abs(h - (w - .008)) < .008)) * .9)
            for q in (-.12, -.055, .055, .12): dk(b & (np.abs(x - q) < .006) & (np.abs(NL[:, 1]) > .3), 1.); m = b & (np.abs(x - q) < .006); a = np.where(m, 1., a); c = np.where(m[:, None], .8, c)
        else: b = h > w - .030; dk(b, .82); dk(b * (.5 + .5 * np.sin(np.arctan2(x, y) * 90)), .85); tint((.95, .94, .90), (sstep(np.abs(NL[:, 0]), .955, .975) * ~b) * .95)
        fly = front & (h < w - .03) & (h > w - .15); dk(line(x - .010 - .5 * (np.clip(w - .12 - h, 0, .03)), .0013) * fly, .60)
        pk = np.abs((ax - .105) * .92 + (h - (w - .035)) * .40); dk(line(pk, .0014) * front * (h < w - .03) * (h > w - .155) * (ax > .08), .55); dk(line(np.maximum(np.abs(ax - .085) / .045, np.abs(h - (w - .16)) / .050) * .045 - .045, .0013) * ~front, .62)
        dk(line(NL[:, 1] * .05, .0016) * (ax > J['thighL'][0]), .78); c *= (1 + .07 * gauss(np.c_[ax, y, h], (J['shinL'][0], -.06, kz + .02), .09))[:, None]
        for q in rims(high):
            if q.mean(0)[2] < w - .1: dk(line(dnear(P, q) - .018, .0013), .66)
    elif n == 'skirt': dk(h > w - .016, .84); dk(line(h - (w - .017), .0013), .6); dk(line(x, .0015) * ~front * (h < kz + .22), .55); [dk(line(dnear(P, q) - .022, .0013), .68) for q in rims(high) if q.mean(0)[2] < w - .1]
    elif n == 'sarong': # ผ้าถุงมีเชิง
        th = np.arctan2(x, -y); hem = h.min(); u, v = th * 7 / np.pi * 2, (h - hem) / .055; r1 = np.abs((u % 1) - .5) * 2 + np.abs((v % 1) - .5) * 2; cb = h < hem + .165; dk(cb, .62); tint((.86, .70, .34), cb * ((np.abs(r1 - 1) < .16) | (r1 < .28)) * .85); tint((.86, .70, .34), (line(h - hem - .168, .003) + line(h - hem - .178, .0014) + line(h - hem - .008, .002)) * .9); u2, v2 = th * 14 / np.pi, h / .045; r2 = np.abs(((u2 + .5 * (np.floor(v2) % 2)) % 1) - .5) + np.abs((v2 % 1) - .5); dk(~cb & (r2 < .2), .74); tint((.88, .78, .52), (~cb & (r2 < .07)) * .8); dk(h > w - .02, .8)
    elif n in ('shoes', 'boots', 'flip'):
        t, wd = footframe(P); top = NL[:, 2] > .35
        if n == 'shoes': s = h < .0255; tint((.90, .885, .84), s); c *= np.where(s & (np.abs(h - .012) < .0015), .8, 1)[:, None]; tint((.94, .93, .90), (sstep(np.sin((t - .30) * 2 * np.pi / .052), .1, .4) * (t > .33) * (t < .62) * (np.abs(wd) < .022) * top) * .95); dk(line((t - .235) * .27, .0018) * ~s, .62); dk(line(np.abs(wd) - .026, .0014) * (t > .3) * (t < .66) * top, .62); tint((.93, .92, .88), (~s & ~top & (np.abs(t - .56 - (h - .05) * 1.2) < .035) & (h > .032) & (h < .07)) * .8)
        elif n == 'boots': s = h < .033; dk(s, .42); dk(~s & (np.abs(h - .038) < .0018), 1.); tint((.62, .52, .34), line(h - .0385, .0016) * .8); tint((.60, .54, .44), (sstep(np.sin(h * 2 * np.pi / .016), .2, .6) * (h > .06) * (h < .132) * (np.abs(wd) < .020) * (NL[:, 1] < -.1)) * .85); dk(line((t - .24) * .27, .0018) * ~s, .6); dk(h > .128, .8)
        else: s = h < .0215; dk(s & ~top, .75); c *= np.where(s & top, .86 + .1 * (np.sin(t * 160) * np.sin(wd * 600) > 0), 1)[:, None]; dk(~s, .52)
    elif n.startswith('hair'):
        r, u, t = C[:, 0], C[:, 1], C[:, 2]; s = noise3(np.c_[r * 90, u * 34, t * 1.4], 1, 9, 2); k = .50 + .30 * r + .50 * (s - .5) + .14 * np.interp(t, [0, .35, .8, 1], [-.9, .5, .3, .0]); c = np.repeat(np.clip(k * 1.18, .22, 1.)[:, None], 3, 1).astype(np.float32) if n != 'hair_buzz' else c * (.52 + .25 * noise3(P, 300, 4, 1))[:, None]
    elif n == 'cap': vis = (y < -.13) & (h < L['ez'] + .058); dk(vis & (NL[:, 2] < -.2), .55); dk(line(y + .142, .0014) * (NL[:, 2] > .3) * (h < L['ez'] + .06), .7)
    elif n == 'hardhat': tint((.93, .93, .90), ((np.hypot(x, h - L['ez'] - .080) < .0135) & (y < -.10)) * .95); dk(NL[:, 2] < -.4, .5); dk(noise3(P, 40, 8) > .70, .86)
    elif n == 'ngob': r = np.hypot(x, y + .047); th = np.arctan2(x, y); dk((np.sin(r * 2 * np.pi / .0125) > .3), .82); dk((np.sin(th * 46 + np.floor(r / .0125) * np.pi) > .2) & (r > .05), .84); dk(NL[:, 2] < -.2, .52); dk(r > .198, .7)
    elif n == 'band': th = np.arctan2(x, y); s = np.sin((th * .1 + h - .1 * y) * 2 * np.pi / .012) > .45; tint((.72, .10, .09), s * .95); tint((.93, .92, .88), ((h < L['ez'] + .010) & (y > .05) & (np.sin(h * 900) > .2)) * .8)
    elif n == 'chef': dk(line(h - (L['ez'] + .105), .002), .82); dk(h < L['ez'] + .100, .96)
    elif n == 'police': bz = L['ez'] + .028; vis = (NL[:, 1] < .3) & (y < -.150) & (h < bz + .046); band = (h < bz + .040) & ~vis; tint((.30, .055, .06), band * .97); tint((.045, .045, .05), vis * .97); tint((.90, .78, .42), (np.hypot(x / .9, h - bz - .040) < .0155) * (y < -.12) * .97); tint((.86, .74, .40), line(h - bz - .012 - y * 0, .0018) * band * (y < -.09) * .9)
    elif n == 'moto': th = np.arctan2(x, -(y + .047)); m = (np.abs(th) < 1.12) & (h > L['ez'] - .030) & (h < L['ez'] + .034); tint((.055, .065, .085), m * .98); tint((.34, .40, .48), (m & (np.abs(h - L['ez'] - .016 - th * .012) < .0045)) * .7); dk(np.abs(h - L['ez'] - .037) < .003, .5); tint((.94, .93, .90), (np.abs(x - .030) < .011) * (h > L['ez'] + .04) * .9); dk(h < L['ez'] - .07, .7)
    elif n == 'nurse': tint((.16, .28, .52), (np.abs(h - h.max() + .012) < .0030) * .95)
    elif n == 'reflect':
        for z in (w + .06, w + .20): tint((.86, .88, .86), (np.abs(h - z) < .021) * .97); dk(line(np.abs(h - z) - .022, .0018), .55)
        tint((.86, .88, .86), ((np.abs(ax - .098) < .017) & (h > w + .22) & (np.abs(NL[:, 1]) + NL[:, 2] > .5)) * .97); dk(line(ax, .0025) * front, .3); [dk(line(dnear(P, q) - .004, .003), .5) for q in rims(high)[:6]]
    elif n == 'vest':
        dk((np.sin((h - w) * 2 * np.pi / .022) > .55) & (h > w + .13) & (h < w + .30), .72); pch = (h < w + .135) & (h > w + .035) & (y < -.13); dk(pch, .86); dk(line(np.abs(h - w - .118), .0016) * pch, .5); tint((.80, .80, .76), ((np.abs(h - w - .245) < .017) & (np.abs(x + .075) < .046) & front) * .9); dk((np.abs(h - w - .245) < .009) & (np.abs(x + .075) < .038) & front & (np.sin(x * 620) > -.2), .2); dk((np.abs(ax - .112) < .018) & (h > w + .30), .8)
    elif n == 'apron': dk(line(np.maximum(np.abs(x) / .085, np.abs(h - (w - .15)) / .055) * .055 - .055, .0014), .62); dk(line(x, .0013) * (np.abs(h - (w - .15)) < .055), .65); dk(np.abs(h - (w - .005)) < .013, .80); dk(noise3(P, 13, 23) > .66, .82)
    elif n == 'tie': dk(np.sin((h + x * .9) * 2 * np.pi / .035) > .55, .60); dk(h > nk - .055, .85)
    elif n == 'sash': # ผ้าขาวม้า
        u = np.arctan2(x, -y) * .16; g = (np.sin(u * 2 * np.pi / .026) > 0).astype(float) + (np.sin((h + .3 * x) * 2 * np.pi / .026) > 0); c *= (.50 + .25 * g)[:, None]; tint((.94, .92, .86), ((np.abs((u / .052) % 1 - .5) < .05) | (np.abs((h / .052) % 1 - .5) < .05)) * .75)
    elif n in ('bagS', 'bagL'):
        st = (y < .07) & (h > w + .0) | (NL[:, 1] < -.2) & (y < 0); dk(st, .58); tint((.18, .18, .19), (st & (np.abs(h - (sh - .14)) < .012)) * .9)
        if n == 'bagS': zp = np.abs(h - (w + .285 - .35 * (y - .16))) < .0045; tint((.72, .70, .66), (zp & (y > .1)) * .85); dk(np.abs(h - (w + .13)) < .003, .45); tint((.93, .92, .88), ((np.hypot(x, h - w - .115) < .020) & (y > .2)) * .85)
        else: dk((np.abs(ax - .075) < .012) & (y > .1), .5); dk(h > w + .43, .78); roll = (h < w - .03) & (y > .1); tint((.36, .40, .30), roll * .75)
    elif n == 'yam': bag = h < w - .02; v = (h - w) / .30; b = np.abs(((v * 7) % 1) - .5); tint((.92, .78, .36), (bag & (b < .10)) * .9); tint((.93, .91, .84), (bag & (np.abs(b - .25) < .035)) * .9); tint((.12, .12, .16), (bag & (np.abs(b - .40) < .05)) * .85); dk(~bag & (np.abs((h * 40) % 1 - .5) < .2), .75)
    return np.clip(c, 0, 1), np.clip(a, 0, 1)

# ───────────── ประกอบเป็นตัวละคร ─────────────
#   ชิ้น: (สามเหลี่ยมรุ่นใกล้, รุ่นไกล, ช่องสี, ความสำคัญของภาพ)
CLOTH = dict(tee=(600, 200, 'top', 1.), shirtS=(620, 210, 'top', 1.), shirtL=(720, 250, 'top', 1.), gown=(640, 210, 'top', .9), pants=(620, 200, 'bottom', .9), shorts=(330, 110, 'bottom', .9), skirt=(280, 100, 'bottom', .8), sarong=(320, 110, 'bottom', .9), shoes=(380, 120, 'shoe', 1.3), boots=(420, 130, 'shoe', 1.2), flip=(180, 60, 'shoe', 1.1))
ACC = dict(hair_short=(430, 150, 'hair', 1.), hair_side=(460, 150, 'hair', 1.), hair_mess=(480, 160, 'hair', 1.), hair_buzz=(170, 60, 'hair', .8), hair_long=(560, 180, 'hair', .9), hair_pony=(540, 170, 'hair', 1.), hair_bun=(520, 170, 'hair', 1.), hair_bob=(480, 160, 'hair', .9), cap=(170, 64, 'hat', 1.1), hardhat=(220, 80, 'hat', 1.), ngob=(220, 70, 'hat', .8), band=(150, 50, 'hat', 1.1), chef=(240, 80, 'hat', .9), police=(260, 90, 'hat', 1.1), moto=(260, 90, 'hat', 1.), nurse=(60, 24, 'hat', 1.2), reflect=(340, 110, 'gear', .9), vest=(420, 130, 'gear', .9), apron=(240, 80, 'gear', .8), tie=(44, 16, 'gear', 1.4), sash=(280, 90, 'gear', 1.), armband=(64, 24, 'gear', 1.2), bagS=(280, 90, 'bag', .9), bagL=(460, 140, 'bag', .8), yam=(260, 80, 'bag', 1.))
#   ผิว: หมวด -> (รุ่นใกล้, รุ่นไกล)
def skin_jobs(sex, J, k):
    L = LAND[sex]; reg = lambda o, *n: np.isin(fattr(o, 'reg'), [R[q] for q in n]); face = lambda o: reg(o, 'head') & (fcen(o)[:, 1] < -.085) & (fcen(o)[:, 2] > L['mb'] - .012) & (fcen(o)[:, 2] < L['ez'] + .032)
    T = [((lambda o: face(o)), 760, 170), ((lambda o: reg(o, 'head') & ~face(o)), 520, 150), ((lambda o: reg(o, 'chest', 'belly')), 460 if sex == 'm' else 60, 130 if sex == 'm' else 24)]
    for s in 'LR': T += [((lambda o, s=s: reg(o, 'hand' + s)), 270, 76), ((lambda o, s=s: reg(o, 'arm' + s, 'fore' + s)), 130, 46), ((lambda o, s=s: reg(o, 'thigh' + s, 'shin' + s)), 120, 44), ((lambda o, s=s: reg(o, 'foot' + s)), 170, 50)]
    return [(f, a if k == 0 else b) for f, a, b in T]

def zdisp(c, reg_head, sex):
    """หน้าซอมบี้: แก้มตอบ ขมับยุบ เบ้าตาลึก โหนกแก้มเด่น"""
    L = LAND[sex]; x, ax = c[:, 0], np.abs(c[:, 0]); q = np.c_[ax, c[:, 1], c[:, 2]]; s = np.sign(x); d = np.zeros_like(c); g = lambda p, r: gauss(q, p, r) * reg_head
    k = g((.047, -.098, L['mz'] + .022), .025); d[:, 0] -= s * k * .0085; d[:, 1] += k * .005; k = g((.070, -.075, L['ez'] + .030), .022); d[:, 0] -= s * k * .005; k = g((.054, -.104, L['ez'] - .027), .013); d[:, 0] += s * k * .0025; d[:, 1] -= k * .002
    e = np.sqrt((ax - L['ex']) ** 2 + (c[:, 1] - L['ey']) ** 2 + (c[:, 2] - L['ez']) ** 2); k = np.exp(-((e - .023) / .007) ** 2) * reg_head * (c[:, 1] < -.08); d[:, 1] += k * .0045; k = g((0, -.05, L['chin'] - .055), .03); d[:, 1] += k * .004; return c + d

def collar(o, J, name):
    """คอปกเสื้อเชิ้ต: แถบผ้าตั้งขึ้นแล้วพับลง เปิดด้านหน้า"""
    q = max(rims(o), key=lambda q: q[:, 2].mean() if abs(q[:, 0].mean()) < .05 else -9); m = q.mean(0); th = np.arctan2(q[:, 0] - m[0], -(q[:, 1] - m[1])); i = th.argsort(); th, q = th[i], q[i]; T = np.linspace(-np.pi + .0, np.pi, 27)[:-1]; g = .13; T = np.linspace(g, 2 * np.pi - g, 25); tt = np.where(T > np.pi, T - 2 * np.pi, T); B = np.stack([np.interp(tt, np.r_[th[-1] - 2 * np.pi, th, th[0] + 2 * np.pi], np.r_[q[-1, k], q[:, k], q[0, k]]) for k in range(3)], 1)
    out = np.c_[B[:, 0] - m[0], B[:, 1] - m[1]]; out /= np.linalg.norm(out, axis=1)[:, None]; f = np.clip((np.cos(tt) - .55) / .45, 0, 1); rows = [B + np.c_[out * -.002, np.full(len(B), -.004)], B + np.c_[out * -.0055, np.full(len(B), .019) - .006 * f], B + np.c_[out * .002, np.full(len(B), .024) - .008 * f], B + np.c_[out * .0145, np.full(len(B), .010) - .010 * f], B + np.c_[out * (.0205 + .002 * f)[:, None], np.full(len(B), -.013) - .022 * f]]
    n = len(B); P = np.concatenate(rows); F = [(r * n + j, r * n + j + 1, (r + 1) * n + j + 1, (r + 1) * n + j) for r in range(4) for j in range(n - 1)]; c = make(name, P, F); c.data.attributes.new('reg', 'INT', 'FACE').data.foreach_set('value', np.full(len(F), 1, np.int32)); fn = fnor(c); mid = fcen(c)
    if (fn[-(n - 1):] @ np.array([0, 0, 0.]) + ((mid[-(n - 1):, :2] - m[:2]) * fn[-(n - 1):, :2]).sum(1)).mean() < 0: bm = bmesh.new(); bm.from_mesh(c.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(c.data); bm.free()
    rigid(c, 'chest'); return c

def tree(o, k=None):
    """ผิวสำหรับวัดระยะ; k = ปุ่มเลือกหน้า"""
    L, V, F = tri_arrays(o); V = V if k is None else V[k[F]]; return BVHTree.FromPolygons([Vector(p) for p in co(o)], V.tolist())
def trunk(o):
    """หน้าที่อยู่บนลำตัวและขา ไม่รวมแขนเสื้อ"""
    a = groups_of(o).argmax(1); f = np.array([a[p.vertices[0]] for p in o.data.polygons]); return ~np.isin(f, [3, 4, 5, 6, 7, 8])
def fit(o, covers, gap, far=.045, it=4, sel=None):
    """ดันจุดของ o ให้อยู่นอกผิว covers อย่างน้อย gap"""
    V = co(o).astype(np.float64); F = [list(p.vertices) for p in o.data.polygons]
    def need(p):
        d = np.zeros(3)
        for T in covers:
            q = Vector(p + d); h, n, _, r = T.find_nearest(q)
            if h is None or r > far: continue
            s = (q - h).dot(n)
            if s < gap: d += np.array(n) * (gap - s)
        return d
    ok = np.ones(len(V), bool) if sel is None else sel(V)
    for _ in range(it):
        for i in np.nonzero(ok)[0]: V[i] += need(V[i])
        D, C = np.zeros_like(V), np.zeros(len(V))
        for f in F: # กลางหน้าก็ต้องพ้นผิว
            d = need(V[f].mean(0))
            if d @ d > 1e-8: D[f] += d; C[f] += 1
        m = (C > 0) & ok; V[m] += D[m] / C[m][:, None]
        if not m.any(): break
    set_co(o, V.astype(np.float32)); return shade(o)
def tuck(o, z, dz, r):
    """ต่อขอบเอวขึ้นไปใต้เสื้อ ไม่ให้เห็นช่องโหว่"""
    bm = bmesh.new(); bm.from_mesh(o.data); E = [e for e in bm.edges if e.is_boundary and all(v.co.z > z for v in e.verts)]
    if not E: bm.free(); return o
    uv = bm.loops.layers.uv.active; src = {}
    for e in E:
        for l in e.link_faces[0].loops:
            if l.vert in e.verts: src[l.vert.index] = l[uv].uv.copy() if uv else None
    c = sum((v.co for e in E for v in e.verts), Vector()) / (2 * len(E)); g = bmesh.ops.extrude_edge_only(bm, edges=E); new = [v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)]; bm.verts.index_update()
    for f in {f for v in new for f in v.link_faces}:
        for l in f.loops:
            if uv: k = min(src, key=lambda i: (bm.verts[i].co - l.vert.co).length_squared) if bm.verts.ensure_lookup_table() is None else 0; l[uv].uv = src[k]
    for v in new: d = Vector((v.co.x - c.x, v.co.y - c.y, 0)); v.co += Vector((0, 0, dz)) - d.normalized() * r
    bm.to_mesh(o.data); bm.free(); o.data.update(); return o
def pull(path):
    with bpy.data.libraries.load(path) as (a, b): b.objects = list(a.objects)
    for o in b.objects: link(o); o.hide_render = False
    return {o.name.split('.')[0]: o for o in b.objects}

def panels(o, kind, J, W=None):
    """แบ่งแผ่นแพทเทิร์นก่อนคลี่ UV: หน้า-หลัง ซ้าย-ขวา แขน"""
    c, n = fcen(o), fnor(o); b = (n[:, 1] > 0).astype(int)
    if kind == 'top': a = W.argmax(1); fa = np.array([a[list(p.vertices)[0]] for p in o.data.polygons]); arm = np.where(np.isin(fa, [3, 4, 5]), 2, np.where(np.isin(fa, [6, 7, 8]), 4, 0)); return majority(o, arm + b, 6)
    if kind == 'bottom': return majority(o, (c[:, 0] > 0) * 2 + b, 6)
    if kind == 'skirt': return majority(o, b, 6)
    return None

def group_matrix(o): return groups_of(o)

def eyes_low(sex, eyes, k):
    """ลูกตาเฉพาะซีกหน้า"""
    out = []; L = LAND[sex]
    for e in eyes:
        c = co(e); m = (c.min(0) + c.max(0)) / 2; r = (c.max(0) - c.min(0)).max() / 2; n, rings = ((10, 3) if k == 0 else (6, 1)); P = [m + [0, -r, 0]]
        for i in range(1, rings + 1): t = i / rings * 1.25; P += [m + r * np.array([math.sin(t) * math.cos(a), -math.cos(t), math.sin(t) * math.sin(a)]) for a in np.arange(n) / n * 2 * np.pi]
        F = [(0, 1 + (j + 1) % n, 1 + j) for j in range(n)] + [(1 + i * n + j, 1 + i * n + (j + 1) % n, 1 + (i + 1) * n + (j + 1) % n, 1 + (i + 1) * n + j) for i in range(rings - 1) for j in range(n)]; o = make('eye', P, F)
        if (fnor(o)[:, 1]).mean() > 0: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        rigid(o, 'head'); q = (co(o) - m) / r; o['uvw'] = 0; out.append((o, q[:, [0, 2]]))
    return out

def human(sex):
    import pickle, time; t0 = time.time(); tick = lambda s: print(f'  {s} {time.time() - t0:.0f} วิ', flush=True); bpy.ops.wm.open_mainfile(filepath=f'{TMP}/{sex}_1.blend'); D = bpy.data.objects; J = pickle.load(open(f'{TMP}/{sex}_J.pkl', 'rb')); body, hi = D[sex + '_lo'], D[sex + '_hi']; eyes = [o for o in D if '.eye.' in o.name]; high = {n: D[n] for n in CLOTH if n in D}; bpy.context.preferences.edit.use_global_undo = False
    for w in ('shoes', 'hair', 'hats', 'gear'): high.update(pull(f'{TMP}/{sex}_{w}.blend'))
    layer = 0 if sex == 'm' else 4; code = lambda slot, l: SLOT[slot] | ((layer + l) << 3); kz = J['shinL'][2]; nk = J['head'][2] - .04; w = J['chest'][2] - .05; parts = []; tick('โหลด')
    # ── ผิว ──
    r, c = fattr(body, 'reg'), fcen(body); yoke = (r == 1) & (c[:, 2] > nk - (.052 if sex == 'm' else .040)) & (np.abs(c[:, 0]) < .125); keep = (r == 0) | yoke | np.isin(r, [4, 5, 6, 7, 8, 9, 12, 13, 14, 15]) | (np.isin(r, [10, 11]) & (c[:, 2] < kz + .17))
    if sex == 'm': keep |= np.isin(r, [1, 2]) & (c[:, 2] > w - .045)
    S = subset(body, keep, 'skin'); reduce(S, skin_jobs(sex, J, 0)); r, c, n = fattr(S, 'reg'), fcen(S), fnor(S); hd = (r == 0) & (c[:, 1] > -.035 + .25 * np.maximum(0, c[:, 2] - LAND[sex]['ez'])); limb = np.select([np.isin(r, [4, 6, 8]), np.isin(r, [5, 7, 9]), np.isin(r, [10, 12]), np.isin(r, [11, 13]), r == 14, r == 15, np.isin(r, [1, 2])], [2, 4, 6, 8, 10, 12, 14], 0); half = np.where(limb >= 10, n[:, 2] < (-.25 if False else -.1), n[:, 1] > 0); half = np.where(limb == 14, n[:, 1] > 0, half); pan = np.where(r == 0, hd, limb + half); pan = majority(S, pan, 8); unwrap(S, pan); wt = np.where(r == 0, np.where(hd, 1.15, 2.6), np.where(np.isin(r, [8, 9]), 1.25, 1.))
    balance(S, majority(S, wt)); patch = make('patch', [(0, 0, 0), (.036, 0, 0), (.036, 0, .036), (0, 0, .036)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)]); balance(patch, 5.); pack([S, patch], 5); pu = uv_get(patch); p0, pd = pu.min(0) , pu.max(0) - pu.min(0); fattr(S, 'slot', np.full(len(S.data.polygons), code('skin', 0))); tick(f'ผิว {tris(S)}')
    S1 = lod(S, skin_jobs(sex, J, 1), 'skin1'); ey = [eyes_low(sex, eyes, k) for k in (0, 1)]
    for lst in ey:
        for o, q in lst: fresh_uv(o); vi = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', vi); uv_set(o, p0 + pd * (.5 + .47 * q[vi])); fattr(o, 'slot', np.full(len(o.data.polygons), code('skin', 0)))
    tick('ผิวรุ่นไกล'); Sz, S1z, hz = dup(S, 'skinz'), dup(S1, 'skin1z'), dup(hi, 'hiz')
    for o in (Sz, S1z, hz): set_co(o, zdisp(co(o), vreg(o, 'head').astype(float), sex))
    for z, low, h_ in ((0, S, hi), (1, Sz, hz)):
        sh = Sheet([low]); sh.bake(0, low, h_, .018, dist=.10); sh.blur_ao(3); m = sh.m; rg = fattr(low, 'reg')[sh.face[m]]; q = sh.P[m].copy()
        if z: q = q - (zdisp(q, (rg == 0).astype(float), sex) - q)
        sh.rgb[m], sh.a[m] = paint_skin(q, sh.N[m], rg, sex, J, bool(z)); sh.finish(.72, .30); n_ = SIZE; gy, gx = np.meshgrid(np.arange(n_), np.arange(n_), indexing='ij'); u, v = ((gx + .5) / n_ - p0[0]) / pd[0] * 2 - 1, ((gy + .5) / n_ - p0[1]) / pd[1] * 2 - 1; e = (np.abs(u) < 1.02) & (np.abs(v) < 1.02); sh.rgb[e] = paint_eye(u[e] / .94, v[e] / .94, bool(z)); sh.a[e] = 0; sh.m |= e; sh.save(f'{sex}_skin' + ('z' if z else ''), e); tick('ภาพผิว')
    def bits(o):
        r, c = fattr(o, 'reg'), fcen(o); y_ = (r == 1) & (c[:, 2] > nk - (.056 if sex == 'm' else .060)) & (np.abs(c[:, 0]) < .14); arms = np.isin(r, [4, 5, 6, 7, 8, 9]); d = {}; fl = np.zeros(len(r))
        for s, a, b in (('L', 'foreL', 'handL'), ('R', 'foreR', 'handR')): v = J[b] - J[a]; m = c[:, 0] > 0 if s == 'L' else c[:, 0] < 0; fl[m] = (((c - J[a]) @ v) / (v @ v))[m]
        up_ = np.zeros(len(r)); [up_.__setitem__(m_, (((c - J['arm' + s]) @ (J['fore' + s] - J['arm' + s])) / ((J['fore' + s] - J['arm' + s]) @ (J['fore' + s] - J['arm' + s])))[m_]) for s in 'LR' for m_ in [(c[:, 0] > 0) == (s == 'L')]]; d['head'] = (r == 0) | y_; d['arms'] = arms & (~np.isin(r, [4, 5]) | (up_ > .40)); d['hands'] = np.isin(r, [8, 9]) | (np.isin(r, [6, 7]) & (fl > .62)); d['legs'] = np.isin(r, [10, 11, 12, 13, 14, 15]); d['shins'] = np.isin(r, [10, 11, 12, 13]); d['feet'] = np.isin(r, [14, 15]) | (np.isin(r, [12, 13]) & (c[:, 2] < .17))
        if sex == 'm': d['bare'] = arms | (np.isin(r, [1, 2]) & ~y_)
        return d
    b0, b1 = bits(S), bits(S1); put_weights(S, groups_of(S)); W0 = groups_of(S); [put_weights(o, groups_of(o)) for o in (S1, Sz, S1z)]
    for n in b0: parts.append((n, [subset(S, b0[n], n), subset(S1, b1[n], n + '1')], 0))
    for k, o in enumerate((Sz, S1z)):
        q = subset(o, (b0 if k == 0 else b1)['head'], 'headz' + str(k)); (parts.append(('headz', [q], 0)) if k == 0 else parts[-1][1].append(q))
    for nm, i in (('head', 0), ('headz', len(parts) - 1)):
        for k in (0, 1): es = [dup(o, 'e') for o, _ in ey[k]]; [e.data.attributes.new('reg', 'INT', 'FACE') for e in es]; parts[i][1][k] = join([parts[i][1][k]] + es, nm + str(k))
    # ── เสื้อผ้า และของสวมใส่ ──
    LO = [{}, {}]; skin = (S, S1); part = lambda k, n: tree(skin[k], (b0, b1)[k][n]); yn = J['head'][1]
    def body_of(k, n, neck=True):
        """ผิวลำตัวของเสื้อผ้าชิ้น n ไม่รวมแขนเสื้อและปก"""
        o = LO[k][n]; c = fcen(o); return tree(o, trunk(o) & ~((np.hypot(c[:, 0], c[:, 1] - yn) < .092) & (c[:, 2] > nk - .055) & neck))
    for l, tab, sheet in ((2, CLOTH, 'cloth'), (3, ACC, 'acc')):
        lows, names, extra = [], [n for n in tab if n in high], {}
        for n in names:
            o = high[n]
            if n in ('shirtS', 'shirtL'): W = groups_of(o); put_weights(o, W); o2 = join([dup(o, n + '_h'), collar(o, J, 'col')], n + '_h'); high[n] = o2; o = o2
            q = dup(o, n + '0'); q.modifiers.clear(); kind = {'tee': 'top', 'shirtS': 'top', 'shirtL': 'top', 'gown': 'top', 'pants': 'bottom', 'shorts': 'bottom', 'skirt': 'skirt', 'sarong': 'skirt'}.get(n); decimate(q, tab[n][0]); W = groups_of(q); put_weights(q, W); unwrap(q, panels(q, kind, J, W) if kind else None); balance(q, tab[n][3]); fattr(q, 'slot', np.full(len(q.data.polygons), code(tab[n][2], l))); shade(q); lows.append(q)
        pack(lows, 4); tick(f'คลี่ {sheet}'); sh = Sheet(lows)
        for k, (n, q) in enumerate(zip(names, lows)): sh.bake(k, q, high[n], .022 if l == 2 else .014, col=n.startswith('hair'), dist=.12, ao=16)
        sh.blur_ao(2); tick(f'เบค {sheet}')
        for k, n in enumerate(names):
            m = sh.part == k
            if m.any(): sh.rgb[m], sh.a[m] = paint_wear(n, sh.P[m], sh.N[m], sh.NL[m], sh.C[m], J, sex, high[n], LAND[sex])
        sh.finish(.80, .95); sh.save(f'{sex}_{sheet}')
        for n, q in zip(names, lows): LO[0][n], LO[1][n] = q, lod(q, tab[n][1]); parts.append((n, [LO[0][n], LO[1][n]], 0))
        # จัดชิ้นที่ซ้อนกันไม่ให้ทะลุกัน (ทำหลังเบคภาพ)
        for k in (0, 1):
            D_ = LO[k]; gap = .005 if k == 0 else .008
            if l == 2:
                for n, r_ in (('boots', .17), ('shoes', .08)):
                    V = co(D_[n]); q = 1 - r_ * sstep(V[:, 2], .062, .090)
                    for s in 'LR': m = (V[:, 0] > 0) == (s == 'L'); V[m, :2] = J['foot' + s][:2] + [0, .012] + (V[m, :2] - J['foot' + s][:2] - [0, .012]) * q[m][:, None]
                    set_co(D_[n], V)
                fit(D_['pants'], [tree(D_['boots']), tree(D_['shoes'])], .003, .030, sel=lambda V: V[:, 2] < .16)
                for n in ('shorts', 'skirt', 'sarong', 'gown'): fit(D_[n], [part(k, 'legs')], gap, .035, sel=lambda V: V[:, 2] < kz + .20)
                for n in ('tee', 'shirtS', 'shirtL', 'gown'): fit(D_[n], [part(k, 'arms')], gap, .030, sel=lambda V: np.abs(V[:, 0]) > .17)
                for n in ('pants', 'shorts', 'skirt', 'sarong'): tuck(D_[n], w - .05, .048, .018)
            else:
                tops = [body_of(k, n) for n in ('tee', 'shirtS', 'shirtL')]; bots = [body_of(k, n) for n in ('pants', 'skirt', 'sarong')]
                for n, cov, g in (('reflect', tops + bots, gap + .002), ('vest', tops + bots, gap + .004), ('tie', tops[1:], gap), ('sash', tops + bots, gap + .002), ('apron', tops + bots, gap + .002), ('bagS', tops, gap + .004), ('bagL', tops, gap + .004), ('yam', tops, gap + .004)): fit(D_[n], cov, g)
                full = [tree(LO[k][n]) for n in ('tee', 'shirtS', 'shirtL')]
                for n in ('hair_long', 'hair_pony', 'hair_bob'):
                    if n in D_: fit(D_[n], full, gap + .003, .05, sel=lambda V: V[:, 2] < nk + .02)
        tick(sheet)
    export('man' if sex == 'm' else 'woman', parts, [(b, PARENT[i], tuple(J[b])) for i, b in enumerate(BONES)], {'layer': layer}); tick('ส่งออก'); bpy.ops.wm.save_as_mainfile(filepath=f'{TMP}/{sex}_3.blend', compress=False)

if __name__ == '__main__':
    for a in sys.argv[sys.argv.index('--') + 1:]: human(a)
