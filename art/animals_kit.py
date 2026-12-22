"""ชุดเครื่องมือปั้นสัตว์ ใช้ร่วมกันทุกตัว (แกนเดียวกับ common.py: หันหน้า -Y, ขึ้น +Z, ซ้ายของตัวคือ +X)

ลำดับงานต่อหนึ่งตัว
  ดินครึ่งตัว (Clay) → เมชละเอียด → ลดโพลิกอนเป็น LOD0 → คลี่ UV → ลดต่อเป็น LOD1 โดยใช้ UV เดิม
  → เบคตำแหน่ง/นอร์มัล/เงาซอก → ทาสีขนทีละเท็กเซลด้วย numpy → กระดูก+น้ำหนัก → ท่าทาง → ส่งออก
"""
import sys, os, math, json, time, heapq
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import common as C
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

F32 = np.float32
_t0 = time.time(); SS = 1 if os.environ.get('ART_FAST') else 2            # ART_FAST=1 = เบคหยาบตอนลองงาน
def log(*a): print(f'[{time.time() - _t0:5.1f}s]', *a, flush=True)

# ───────────── คณิตเล็ก ๆ ─────────────
def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])   # + ก้มหน้า
def ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])   # + เอนไปทางซ้ายของตัว
def rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])   # + หันไปทางซ้ายของตัว
def rot(x=0., y=0., z=0.): return rz(z) @ ry(y) @ rx(x)
def unit(v): v = np.asarray(v, float); return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t

def pchip(t, v, q):
    """เส้นโค้งผ่านจุดแบบไม่แกว่งเกิน (monotone cubic) v: MxC, q: เวกเตอร์ → len(q)xC"""
    t = np.asarray(t, float); v = np.asarray(v, float); v = v[:, None] if v.ndim == 1 else v; q = np.asarray(q, float); h = np.diff(t); d = np.diff(v, axis=0) / h[:, None]; m = np.zeros_like(v)
    if len(t) > 2:
        w1, w2 = (2 * h[1:] + h[:-1])[:, None], (h[1:] + 2 * h[:-1])[:, None]
        with np.errstate(all='ignore'): m[1:-1] = np.where(d[:-1] * d[1:] > 0, (w1 + w2) / (w1 / d[:-1] + w2 / d[1:]), 0)
    m[0], m[-1] = d[0], d[-1]; i = np.clip(np.searchsorted(t, q) - 1, 0, len(t) - 2); s = np.clip((q - t[i]) / h[i], 0, 1)[:, None]; hh = h[i][:, None]
    return (1 + 2 * s) * (1 - s) ** 2 * v[i] + s * (1 - s) ** 2 * hh * m[i] + s * s * (3 - 2 * s) * v[i + 1] + s * s * (s - 1) * hh * m[i + 1]

class Frame:
    """แกนท้องถิ่น o = จุดกำเนิด, คอลัมน์ของ R = แกน x y z ของชิ้น, k = ขยายขนาด"""
    def __init__(s, o=(0, 0, 0), x=0., y=0., z=0., R=None, k=1.): s.o = np.array(o, float); s.R = rot(x, y, z) if R is None else np.asarray(R, float); s.k = float(k)
    def w(s, p): return np.asarray(p, float) * s.k @ s.R.T + s.o
    def l(s, p): return (np.asarray(p, float) - s.o) @ s.R / s.k
    def d(s, v): return np.asarray(v, float) @ s.R.T
    def sub(s, o, x=0., y=0., z=0., k=1.): return Frame(s.w(o), R=s.R @ rot(x, y, z), k=s.k * k)


# ───────────── รูปทรงดิน: คืน (ฟังก์ชันระยะ, มุมต่ำ, มุมสูง) ─────────────
def ell(c, r, x=0., y=0., z=0.):
    """ทรงรี"""
    c, r = [float(i) for i in c], [float(i) for i in (r if np.ndim(r) else (r, r, r))]; R = rot(x, y, z); e = np.sqrt(((R * np.array(r)) ** 2).sum(1)); m = [[float(R[j, i]) for j in range(3)] for i in range(3)]; plain = not (x or y or z)
    def f(X, Y, Z):
        d = (X - c[0], Y - c[1], Z - c[2]); a = d if plain else [m[i][0] * d[0] + m[i][1] * d[1] + m[i][2] * d[2] for i in range(3)]
        k0 = np.sqrt(sum((a[i] / r[i]) ** 2 for i in range(3))); k1 = np.sqrt(sum((a[i] / r[i] ** 2) ** 2 for i in range(3))); return k0 * (k0 - 1) / np.maximum(k1, 1e-5)
    return f, np.array(c) - e, np.array(c) + e

def _near(P, Y, Z):
    """จุดใกล้สุดบนเส้นหักในระนาบ yz: คืน (ดัชนีท่อน+เศษ, ระยะตามแนวตั้งฉากซ้ายมือ, ระยะเลยปลาย, ระยะ²)"""
    best = None
    for i, (p, q) in enumerate(zip(P[:-1], P[1:])):
        by, bz = q[0] - p[0], q[1] - p[1]; L = max(1e-12, by * by + bz * bz); l = math.sqrt(L); py, pz = Y - p[0], Z - p[1]; h = np.clip((py * by + pz * bz) / L, 0, 1); ey, ez = py - by * h, pz - bz * h; d2 = ey * ey + ez * ez; u = h + i; n = (ey * bz - ez * by) / l; t = (ey * by + ez * bz) / l
        if best is None: best = [u, n, t, d2]
        else:
            m = d2 < best[3]
            for j, v in enumerate((u, n, t, d2)): best[j] = np.where(m, v, best[j])
    return best

def limb(pts, n=0):
    """ท่อนยาวหน้าตัดรีเดินตามเส้น pts = [(x, y, z, รัศมีซ้ายขวา, รัศมีหน้าหลัง)] n > 0 = เกลี่ยเป็นเส้นโค้ง n จุด"""
    a = curve(pts, n) if n else np.array(pts, float); P = [(float(p[1]), float(p[2])) for p in a]; m = a[:, 3:].max(1)[:, None]; T = np.vstack([a, a[-1:]]).astype(F32)
    def f(X, Y, Z):
        u, _, _, ds = _near(P, Y, Z); j = u.astype(np.int32); w = (u - j).astype(F32); x, rl, rs = [T[j, c] * (1 - w) + T[j + 1, c] * w for c in (0, 3, 4)]; dx = (X - x) ** 2; rl, rs = rl * rl, rs * rs
        k0 = np.sqrt(dx / rl + ds / rs); return k0 * (k0 - 1) / np.maximum(np.sqrt(dx / (rl * rl) + ds / (rs * rs)), 1e-5)
    return f, (a[:, :3] - m).min(0), (a[:, :3] + m).max(0)

def strip(path, rows, edge=.35, tip=0.):
    """แผ่นยาวเดินตามเส้นในระนาบ yz (หูพับ ขนหาง ปีก): path = [(y, z)], rows = [(สัดส่วนความยาว, กว้าง +x, กว้าง -x, ครึ่งหนา, cup)]
    cup > 0 = ขอบห่อไปทาง -y เมื่อเส้นเดินขึ้น (ด้านในใบหู)"""
    a = np.array(path, float); P = [(float(p[0]), float(p[1])) for p in a]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(a, axis=0), axis=1))]; T = pchip([r[0] for r in rows], [r[1:] for r in rows], l / l[-1]); s_ = 1 - l / l[-1]
    if tip > 0: g = np.sqrt(np.maximum(1 - (1 - np.clip(s_ / tip, 0, 1)) ** 2, 1e-3))[:, None]; T[:, :2] *= g
    W, H = float(T[:, :2].max()), float(T[:, 2].max()); off = H + float(np.abs(T[:, 3]).max()) * W * W; T = np.vstack([T, T[-1:]]).astype(F32)
    def f(X, Y, Z):
        u, n, t, _ = _near(P, Y, Z); j = u.astype(np.int32); w = (u - j).astype(F32); wl, wr, th, cup = [T[j, c] * (1 - w) + T[j + 1, c] * w for c in range(4)]; xc = np.clip(X, -wr, wl); W_ = np.where(xc > 0, wl, wr); q = 1 - (1 - edge) * (xc / np.maximum(W_, 1e-4)) ** 2
        m = n + cup * xc * xc; return np.sqrt((X - xc) ** 2 + t * t + m * m / (1 + (2 * cup * xc) ** 2)) - th * q
    return f, np.array([-W - H, a[:, 0].min() - off, a[:, 1].min() - off]), np.array([W + H, a[:, 0].max() + off, a[:, 1].max() + off])

def tube(pts, k=0., n=0):
    """ท่อกลมโค้ง pts = [(x, y, z, รัศมี)]"""
    if n: pts = curve(pts, n)
    P = [[float(i) for i in p] for p in pts]; a = np.array(P); m = a[:, 3:4]
    def f(X, Y, Z):
        d = None
        for p, q in zip(P[:-1], P[1:]):
            b = [q[i] - p[i] for i in range(3)]; L = max(1e-9, sum(i * i for i in b)); w = (X - p[0], Y - p[1], Z - p[2]); h = np.clip((w[0] * b[0] + w[1] * b[1] + w[2] * b[2]) / L, 0, 1)
            e = np.sqrt(sum((w[i] - b[i] * h) ** 2 for i in range(3))) - (p[3] + (q[3] - p[3]) * h); d = e if d is None else smin(d, e, k)
        return d
    return f, (a[:, :3] - m).min(0), (a[:, :3] + m).max(0)

def curve(pts, n=16):
    """ทำเส้นหักเป็นเส้นโค้งนุ่ม (Catmull-Rom) ทุกคอลัมน์"""
    p = np.array(pts, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); t = np.linspace(0, len(p) - 1 - 1e-9, n); i = t.astype(int); s = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return .5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s ** 2 + (3 * b - a - 3 * c + d) * s ** 3)

def _tab(rows, n=600):
    """ตารางหน้าตัดละเอียด อ่านเร็วด้วยดัชนี"""
    a = np.array(rows, float); t0, t1 = a[0, 0], a[-1, 0]; T = pchip(a[:, 0], a[:, 1:], np.linspace(t0, t1, n)).astype(F32)
    def at(y):
        i = np.clip((y - float(t0)) * float((n - 1) / (t1 - t0)), 0, n - 1.001); j = i.astype(np.int32); f = (i - j).astype(F32); return [T[j, c] * (1 - f) + T[j + 1, c] * f for c in range(T.shape[1])]
    return at, float(t0), float(t1), a

def loft(rows, cap=(0., 0.)):
    """ลำตัวจากหน้าตัดเรียงตามแกน y: rows = [(y, บน, ล่าง, ครึ่งกว้าง, ตำแหน่งกว้างสุด 0-1, เลขชี้กำลังบน, ล่าง)]
    cap = ความยาวปลายมนสองข้าง"""
    rows = [tuple(r) + (.5, 2., 2.)[len(r) - 4:] for r in rows]; at, y0, y1, a = _tab(rows)
    def f(X, Y, Z):
        Yc = np.clip(Y, y0, y1); top, bot, w, hw, pt, pb = at(Yc); g = np.ones_like(Yc)
        for c, e in ((cap[0], Yc - y0), (cap[1], y1 - Yc)):
            if c > 0: g = g * np.sqrt(np.maximum(1 - (1 - np.clip(e / c, 0, 1)) ** 2, 1e-3))
        zc = bot + (top - bot) * hw; v = Z - zc; up = v > 0; r = np.maximum(np.where(up, top - zc, zc - bot) * g, 1e-4); w = np.maximum(w * g, 1e-4); p = np.where(up, pt, pb); a, b = np.abs(X) / w, np.abs(v) / r
        m = np.maximum(np.maximum(a, b), 1e-3); a, b = a / m, b / m; k = np.maximum(a ** p + b ** p, 1e-3) ** (1 / p); q = m * k; G = np.sqrt(((a / k) ** (p - 1) / w) ** 2 + ((b / k) ** (p - 1) / r) ** 2); d = np.maximum((q - 1) / np.maximum(G, 1e-2), -.5); e = np.abs(Y - Yc)
        return np.where(e > 0, np.sqrt(np.maximum(d, 0) ** 2 + e * e), d)
    return f, np.array([-a[:, 3].max(), y0, a[:, 2].min()]), np.array([a[:, 3].max(), y1, a[:, 1].max()])

class Clay:
    """ดินครึ่งตัว (x ≥ 0) จดลำดับการปั้นไว้ก่อน แล้วค่อยคำนวณที่ความละเอียดใดก็ได้"""
    def __init__(s): s.ops = []
    def add(s, prim, k=.01, fr=None, side=False): s.ops.append(('a', prim, float(k), fr, side)); return s        # side = ชิ้นข้างเดียว (จะเกิดคู่อีกข้างเอง)
    def cut(s, prim, k=.005, fr=None, side=False): s.ops.append(('c', prim, float(k), fr, side)); return s
    def disp(s, fn, lo, hi, fr=None): s.ops.append(('d', (fn, np.array(lo, float), np.array(hi, float)), 0., fr, False)); return s  # นูน/บุ๋มเล็ก ๆ: + คือยุบ
    def field(s, lo, hi, step, fine=True):
        lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / step).astype(int) + 1; ax = [(lo[i] + np.arange(n[i]) * step).astype(F32) for i in range(3)]; D = np.full(n, .5, F32)
        for op, (fn, a, b), k, fr, side in s.ops:
            if op == 'd' and not fine: continue
            if fr is not None: q = fr.w(np.array([[x, y, z] for x in (a[0], b[0]) for y in (a[1], b[1]) for z in (a[2], b[2])])); a, b = q.min(0), q.max(0)
            pad = k + 3 * step; i0 = np.maximum(0, np.floor((a - pad - lo) / step).astype(int)); i1 = np.minimum(n, np.ceil((b + pad - lo) / step).astype(int) + 1)
            if (i1 - i0 < 3).any(): continue
            sl = tuple(slice(i0[i], i1[i]) for i in range(3)); X, Y, Z = ax[0][sl[0]][:, None, None], ax[1][sl[1]][None, :, None], ax[2][sl[2]][None, None, :]; sh = tuple(i1 - i0)
            def ev(X):
                if fr is None: d = fn(X, Y, Z)
                else:
                    x, y, z = X - float(fr.o[0]), Y - float(fr.o[1]), Z - float(fr.o[2]); R = fr.R / fr.k; d = fr.k * fn(*[float(R[0, i]) * x + float(R[1, i]) * y + float(R[2, i]) * z for i in range(3)])
                return np.broadcast_to(d, sh).astype(F32)
            d = ev(X)
            if side and a[0] - pad < 0: d = smin(d, ev(-X), k)
            D[sl] = smin(D[sl], d, k) if op == 'a' else smax(D[sl], -d, k) if op == 'c' else D[sl] + d
        return D, lo
    def mesh(s, name, lo, hi, step, relax=2, fine=True):
        """คำนวณครึ่งตัวแล้วสะท้อนเป็นเมชเต็มตัว"""
        import openvdb as vdb
        lo = np.array(lo, float); lo[0] = 0.; D, lo = s.field(lo, hi, step, fine); D = np.concatenate([D[:0:-1], D]); lo = lo - [(D.shape[0] // 2) * step, 0, 0]; g = vdb.FloatGrid(9.); g.copyFromArray(D, tolerance=0.); p, q = g.convertToQuads(0.)
        o = mesh_np(name, p * step + lo, q); return smooth(o, relax, .5) if relax else o

def mesh_np(name, v, f, smooth_=True):
    """สร้างเมชจากอาร์เรย์ (เร็วกว่า make) f: Mx3 หรือ Mx4"""
    f = np.asarray(f, np.int32); me = bpy.data.meshes.new(name); _, a_, b_ = np.unique(np.sort(f, 1), axis=0, return_inverse=True, return_counts=True); bad = np.nonzero(b_[a_.ravel()] > 1)[0]
    if len(bad): log(f'! {name}: หน้าซ้ำ', [np.round(np.asarray(v)[t].mean(0), 3).tolist() for t in f[bad[:6]]])
    me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, F32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, f.shape[1], dtype=np.int32)); me.update(calc_edges=True); assert not me.validate() and len(me.polygons) == len(f), f'{name}: มีหน้าซ้ำ/เสีย'
    o = link(bpy.data.objects.new(name, me)); return shade(o, smooth_)


def tris(o):
    me = o.data; me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); return t.reshape(-1, 3)

def bvh(v, f): return BVHTree.FromPolygons([tuple(map(float, p)) for p in v], [tuple(map(int, t)) for t in f])


# ───────────── ลดโพลิกอนครึ่งตัว (สะท้อนกลับเป็นเต็มตัวทีหลัง ซ้ายขวาจึงเท่ากันเป๊ะ) ─────────────
def halve(o, n):
    """ลดเมชละเอียดเหลือราว n สามเหลี่ยม ตัดเอาเฉพาะฝั่ง x ≥ 0 → (จุด, สามเหลี่ยม)"""
    import bmesh
    d = decimate(dup(o, '_h'), n, True); bm = bmesh.new(); bm.from_mesh(d.data); bmesh.ops.triangulate(bm, faces=bm.faces); g = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=g, dist=1e-5, plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_inner=True); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_area() < 1e-12 or max(v.co.x for v in f.verts) < 1e-5], context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.verts.index_update(); v = np.array([q.co[:] for q in bm.verts]); f = np.array([[q.index for q in t.verts] for t in bm.faces], np.int32); bm.free(); delete(d); v[np.abs(v[:, 0]) < 2e-5, 0] = 0
    r = np.arange(len(v))                                   # เก็บเฉพาะก้อนใหญ่สุด (โพรงข้างในกับเศษลอยทิ้ง)
    while True:
        m = np.minimum(np.minimum(r[f[:, 0]], r[f[:, 1]]), r[f[:, 2]]); q = r.copy()
        for i in range(3): np.minimum.at(q, f[:, i], m)
        q = q[q]
        if (q == r).all(): break
        r = q
    c = r[f[:, 0]]; u, k = np.unique(c, return_counts=True); f = f[c == u[k.argmax()]]
    if len(u) > 1: log(f'! ทิ้ง {len(u) - 1} ก้อนเล็ก', sorted(k.tolist())[-6:-1])
    u, f = np.unique(f, return_inverse=True); return v[u], f.reshape(-1, 3).astype(np.int32)

def qem(V, F, target, w=None, C=None, reg=3e-4, seam=.15, flip=.25):
    """ยุบขอบลดสามเหลี่ยมด้วย quadric error  w = ความสำคัญต่อจุด
    C (Mx3) = รหัสมุม UV: ถ้าให้มา จะยุบเข้าหาจุดเดิมเท่านั้นและเลื่อนรอยตัด UV ได้ตามแนวรอยตัดเท่านั้น → UV เดิมใช้ต่อได้ทันที"""
    V = [list(map(float, p)) for p in V]; F = [list(map(int, f)) for f in F]; C = None if C is None else [list(map(int, c)) for c in C]; N = len(V); w = [1.] * N if w is None else list(map(float, w)); mid = [abs(p[0]) < 1e-7 for p in V]
    vf = [set() for _ in V]; Q = [[0.] * 10 for _ in V]
    def nrm(a, b, c):
        ux, uy, uz, vx, vy, vz = b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]; return uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
    def addq(q, n, p, k): d = -(n[0] * p[0] + n[1] * p[1] + n[2] * p[2]); a, b, c = n; q[0] += k * a * a; q[1] += k * a * b; q[2] += k * a * c; q[3] += k * a * d; q[4] += k * b * b; q[5] += k * b * c; q[6] += k * b * d; q[7] += k * c * c; q[8] += k * c * d; q[9] += k * d * d
    ef = {}
    for i, (a, b, c) in enumerate(F):
        n = nrm(V[a], V[b], V[c]); L = math.sqrt(sum(x * x for x in n)); L = max(L, 1e-14); u = [x / L for x in n]
        for v in (a, b, c): vf[v].add(i); addq(Q[v], u, V[v], L / 6)
        for j in range(3): e = (F[i][j], F[i][(j + 1) % 3]); ef.setdefault((min(e), max(e)), []).append((i, u, L))
    def isseam(a, b, fs):
        if len(fs) < 2: return True
        i, j = fs[0][0], fs[1][0]; return any(C[i][F[i].index(v)] != C[j][F[j].index(v)] for v in (a, b))
    for (a, b), fs in ef.items():
        if len(fs) == 1 or (C and isseam(a, b, fs)):
            for i, u, L in fs:
                e = [V[b][k] - V[a][k] for k in range(3)]; n = (e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]); l = math.sqrt(sum(x * x for x in n)) or 1e-12; n = [x / l for x in n]
                if not (mid[a] and mid[b]):
                    for v in (a, b): addq(Q[v], n, V[v], l * l * seam)
    def err(q, p): x, y, z = p; return q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]
    def nb(v): return {x for i in vf[v] for x in F[i]} - {v}
    def wedges(v): return {C[i][F[i].index(v)] for i in vf[v]}
    def seamnb(v):
        """เพื่อนบ้านตามแนวรอยตัด/ขอบ"""
        out = []
        for x in nb(v):
            fs = [i for i in vf[v] if x in F[i]]
            if len(fs) == 1 or C[fs[0]][F[fs[0]].index(v)] != C[fs[1]][F[fs[1]].index(v)] or C[fs[0]][F[fs[0]].index(x)] != C[fs[1]][F[fs[1]].index(x)]: out.append(x)
        return out
    def bad(u, v, p):
        for i in vf[u]:
            if v in F[i]: continue
            t = F[i]
            if mid[v] and all(mid[x] for x in t if x != u): return True         # หน้าที่แบนลงบนเส้นกลางจะซ้ำกับคู่กระจก
            a = [V[x] for x in t]; b = [p if x == u else V[x] for x in t]; n, m = nrm(*a), nrm(*b); ln, lm = math.sqrt(sum(x * x for x in n)), math.sqrt(sum(x * x for x in m)); e = max(sum((b[j][k] - b[j - 1][k]) ** 2 for k in range(3)) for j in range(3))
            if lm < .035 * e or n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < flip * ln * lm: return True
        return False
    def cand(a, b):
        """ทางยุบที่ดีที่สุดของขอบ ab: (ต้นทุน, จุดที่หายไป, จุดที่อยู่, ตำแหน่งใหม่)"""
        q = [x + y for x, y in zip(Q[a], Q[b])]; L2 = sum((V[a][k] - V[b][k]) ** 2 for k in range(3)); ww = .5 * (w[a] + w[b]); fs = [i for i in vf[a] if b in F[i]]; bd = len(fs) == 1; r = reg * L2 * L2; opts = []
        if mid[a] and mid[b] and not bd: return None
        if C is None:
            if mid[a] == mid[b]:
                ps = [V[a], V[b], [(x + y) / 2 for x, y in zip(V[a], V[b])]]
                if not mid[a]:
                    M = (q[0], q[1], q[2], q[4], q[5], q[7]); det = M[0] * (M[3] * M[5] - M[4] ** 2) - M[1] * (M[1] * M[5] - M[4] * M[2]) + M[2] * (M[1] * M[4] - M[3] * M[2]); tr = (M[0] + M[3] + M[5]) / 3
                    if det > 1e-4 * tr ** 3:
                        g = (-q[3], -q[6], -q[8]); x = (g[0] * (M[3] * M[5] - M[4] ** 2) - M[1] * (g[1] * M[5] - M[4] * g[2]) + M[2] * (g[1] * M[4] - M[3] * g[2])) / det; y = (M[0] * (g[1] * M[5] - g[2] * M[4]) - g[0] * (M[1] * M[5] - M[4] * M[2]) + M[2] * (M[1] * g[2] - g[1] * M[2])) / det; z = (M[0] * (M[3] * g[2] - M[4] * g[1]) - M[1] * (M[1] * g[2] - g[1] * M[2]) + g[0] * (M[1] * M[4] - M[3] * M[2])) / det; m = ps[2]
                        if (x - m[0]) ** 2 + (y - m[1]) ** 2 + (z - m[2]) ** 2 < 2 * L2 and x > 1e-4: ps.append([x, y, z])
                p = min(ps, key=lambda p: err(q, p)); opts = [(b, a, p)]
            else: opts = [(b, a, V[a])] if mid[a] else [(a, b, V[b])]
        else:
            sm = bd or any(C[fs[0]][F[fs[0]].index(v)] != C[fs[1]][F[fs[1]].index(v)] for v in (a, b))
            for u, v in ((a, b), (b, a)):
                if mid[u] and not (mid[v] and bd): continue
                if (len(wedges(u)) > 1 or mid[u]) and not (sm and len(seamnb(u)) == 2): continue
                opts.append((u, v, V[v]))
        best = None
        for u, v, p in opts:
            c = (max(0., err(q, p)) + r) * ww
            if best is None or c < best[0]: best = (c, u, v, p)
        return best
    ver = [0] * N; H = []
    def push(a, b):
        c = cand(a, b)
        if c: heapq.heappush(H, (c[0], min(a, b), max(a, b), ver[a] + ver[b], c[1], c[2], c[3]))
    for a, b in ef: push(a, b)
    alive = len(F)
    while alive > target and H:
        c, a, b, vr, u, v, p = heapq.heappop(H)
        if ver[a] < 0 or ver[b] < 0 or vr != ver[a] + ver[b] or v not in nb(u): continue
        fs = [i for i in vf[u] if v in F[i]]
        if len(nb(u) & nb(v)) != len(fs) or not {frozenset(F[i]) - {u} for i in vf[u] if v not in F[i]}.isdisjoint({frozenset(F[i]) - {v} for i in vf[v] if u not in F[i]}) or bad(u, v, p) or (p is not V[v] and bad(v, u, p)): continue
        if C:                                               # ย้ายรหัส UV ของแต่ละฝั่งรอยตัดไปหาจุดที่อยู่ต่อ
            mp = {C[i][F[i].index(u)]: C[i][F[i].index(v)] for i in fs}
            if any(C[i][F[i].index(u)] not in mp for i in vf[u]): continue
        for i in list(vf[u]):
            if i in fs:
                for x in F[i]: vf[x].discard(i)
                F[i] = None; alive -= 1
            else:
                j = F[i].index(u)
                if C: C[i][j] = mp[C[i][j]]
                F[i][j] = v; vf[v].add(i)
        vf[u] = set(); V[v] = list(p); mid[v] = mid[v] or mid[u]; Q[v] = [x + y for x, y in zip(Q[u], Q[v])]; w[v] = max(w[u], w[v]); ver[u] = -1; ver[v] += 1
        ns = nb(v)
        for x in ns: ver[x] += 1
        done = set()
        for x in [v, *ns]:
            for y in nb(x):
                k = (min(x, y), max(x, y))
                if k not in done: done.add(k); push(*k)
    keep = [i for i, f in enumerate(F) if f and not all(mid[x] for x in f)]; f = np.array([F[i] for i in keep], np.int32); used = np.unique(f); m = np.full(N, -1); m[used] = np.arange(len(used)); return np.array(V)[used], m[f].astype(np.int32), used, (np.array([C[i] for i in keep], np.int32) if C else None)

def fnorm(v, f): n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); a = np.linalg.norm(n, axis=1); return n / np.maximum(a, 1e-14)[:, None], a / 2
def vnorm(v, f):
    n, a = fnorm(v, f); q = np.zeros((len(v), 3))
    for i in range(3): np.add.at(q, f[:, i], n * a[:, None])
    return unit(q)

def fit(v, f, tree, it=4, k=.6, lim=.01):
    """ขยับจุดของเมชหยาบตามแนวตั้งฉาก ให้ผิวเฉลี่ยทับผิวละเอียด (กันขาลีบ/ตัวยุบ)"""
    v = v.copy(); mid = v[:, 0] < 1e-7
    for _ in range(it):
        n, a = fnorm(v, f); b = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]], float); b /= b.sum(1, keepdims=True); e = np.zeros(len(v)); W = np.full(len(v), 1e-12)
        for q in b:
            p = np.einsum('j,ijk->ik', q, v[f]); d = np.zeros(len(f))
            for i in range(len(f)):
                h, hn, _, r = tree.find_nearest(Vector(p[i]), lim * 2)
                if h is not None and hn.dot(Vector(n[i])) > .3: d[i] = np.clip((np.array(h) - p[i]) @ n[i], -lim, lim)
            for j in range(3): np.add.at(e, f[:, j], d * a * q[j]); np.add.at(W, f[:, j], a * q[j])
        v += vnorm(v, f) * (e / W * k)[:, None]; v[:, 0] = np.where(mid, 0, np.maximum(v[:, 0], 3e-4))         # ห้ามข้ามเส้นกลางตัว
    return v

def mirror(v, f):
    """ครึ่งตัว → เต็มตัว คืน (จุด, หน้า, ดัชนีคู่กระจกของจุด)"""
    m = np.arange(len(v)); o = np.nonzero(v[:, 0] > 1e-7)[0]; m[o] = len(v) + np.arange(len(o)); return np.vstack([v, v[o] * [-1, 1, 1]]), np.vstack([f, m[f][:, ::-1]]).astype(np.int32), m


# ───────────── ประกอบตัว: ชิ้นส่วน → LOD0/LOD1 → UV → เบค ─────────────
class Piece:
    """ชิ้นส่วนหนึ่ง: hi = เมชละเอียดเต็มตัวสำหรับเบค, v/f = ครึ่งตัว LOD0, n1 = งบ LOD1 ครึ่งตัว, w = ความสำคัญต่อจุดตอนลด LOD1, bone = ติดกระดูกเดียวทั้งชิ้น"""
    def __init__(s, name, hi, v, f, n1, w=None, bone=None, cage=.012): s.name, s.hi, s.v, s.f, s.n1, s.w, s.bone, s.cage = name, hi, np.asarray(v, float), np.asarray(f, np.int32), n1, w, bone, cage

def sculpted(name, hi, src, n0, n1, dens=None, cage=.012, bone=None, dens1=None, pre=24000, lim=.01):
    """ชิ้นจากดินปั้น: src = เมชที่ใช้ลดโพลิกอน, dens(จุด) = ความสำคัญ (มาก = เก็บรายละเอียด)"""
    v, f = halve(src, pre); v, f, _, _ = qem(v, f, n0, dens(v) if dens else None); v = fit(v, f, bvh(co(hi), tris(hi)), lim=lim); return Piece(name, hi, v, f, n1, (dens1 or dens)(v) if (dens1 or dens) else None, bone, cage)

class Model:
    """ตัวสัตว์หนึ่งชนิด"""
    def __init__(s, name, size, pieces, chart, scale=None, margin=.007):
        """chart(ชื่อชิ้น, จุดกลางหน้า, นอร์มัล) → (รหัสแผ่น, ป้ายตัด, ผ่ากลาง): รหัส ≥ 100 = แผ่นข้างเดียวมีคู่กระจก
        ป้ายตัด 1|2 = เปิดรอยตัดตรงที่ 1 ชนกับ 2, ผ่ากลาง = เปิดรอยตัดตามเส้นกลางตัว   scale = {รหัส: ขยายพื้นที่เท็กซ์เจอร์}"""
        s.name, s.size, s.pieces = name, size, pieces; V, F, P, W, ids, cut, opn = [], [], [], [], [], [], []; b = 0
        for i, p in enumerate(pieces):
            n, _ = fnorm(p.v, p.f); r = chart(p.name, p.v[p.f].mean(1), n); r = r if isinstance(r, tuple) else (r,); r = (*r, 0, 0)[:3]; [a.append(np.broadcast_to(q, len(p.f)).astype(int)) for a, q in zip((ids, cut, opn), r)]
            V.append(p.v); F.append(p.f + b); P.append(np.full(len(p.f), i)); W.append(np.ones(len(p.v)) if p.w is None else p.w); b += len(p.v)
        v, f, pid, w, ids, cut, opn = [np.concatenate(a) for a in (V, F, P, W, ids, cut, opn)]; M = len(f); s.v0, s.f0, s.m0 = mirror(v, f); s.p0 = np.r_[pid, pid]; ids = ids.tolist()
        nbf = {}
        for i, t in enumerate(f):
            for j in range(3): a, c = int(t[j]), int(t[(j + 1) % 3]); nbf.setdefault((min(a, c), max(a, c)), []).append(i)
        adj = [[] for _ in range(M)]
        for q in nbf.values():
            if len(q) == 2: adj[q[0]].append(q[1]); adj[q[1]].append(q[0])
        for _ in range(4):                                  # หน้าที่หลงแผ่น (เพื่อนบ้านส่วนใหญ่เป็นแผ่นอื่น) ให้ตามเพื่อน
            for i in range(M):
                if ids[i] in (111, 121): continue            # พื้นเท้าเป็นแถบแคบ ห้ามกลืน
                c = [ids[j] for j in adj[i]]
                for x in set(c):
                    if x != ids[i] and c.count(x) >= 2: ids[i] = x
        ids = np.array(ids); full = np.r_[ids, np.where(ids >= 100, ids + 1000, ids)]
        # ── รอยตัด
        ef = {}
        for i, t in enumerate(s.f0):
            for j in range(3): a, c = int(t[j]), int(t[(j + 1) % 3]); ef.setdefault((min(a, c), max(a, c)), []).append(i)
        lab = np.r_[cut, cut]; opn = np.r_[opn, opn] > 0; seams = set()
        for e, q in ef.items():
            if len(q) != 2: seams.add(e); continue
            i, j = q; ci, cj = lab[i], lab[j]
            if full[i] != full[j] or {ci, cj} == {1, 2} or (opn[i] and opn[j] and (i < M) != (j < M)): seams.add(e)
        o = s.low0 = mesh_np(name + '_lod0', s.v0, s.f0); me = o.data; me.uv_layers.new(name='UVMap'); E = edges(o); me.edges.foreach_set('use_seam', np.array([(min(a, b), max(a, b)) in seams for a, b in E.tolist()], bool)); active(o)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.001); bpy.ops.object.mode_set(mode='OBJECT')
        uv = s._uv(o); uv = s._level(uv, seams, ef, full, scale or {}); me.uv_layers.active.data.foreach_set('uv', uv.astype(F32).ravel())
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, rotate_method='ANY', scale=True, margin_method='FRACTION', margin=margin, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); uv = s.uv0 = s._uv(o)
        # ── LOD1: ยุบจาก LOD0 ฝั่งซ้าย แล้วสะท้อน ใช้ UV ชุดเดียวกัน
        q = np.round(uv[:M].reshape(-1, 2) * 1e5).astype(np.int64); key = np.c_[f.ravel(), q]; _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); C0 = first[inv.ravel()].reshape(-1, 3); V1, F1, C1, P1, U1 = [], [], [], [], []; b0 = b1 = 0; s.src1 = []
        for i, p in enumerate(pieces):
            k = pid == i; vv, ff, used, cc = qem(p.v, p.f, p.n1, p.w, C0[k]) if p.n1 < len(p.f) else (p.v, p.f, np.arange(len(p.v)), C0[k]); vv = fit(vv, ff, bvh(co(p.hi), tris(p.hi)), lim=p.cage); V1.append(vv); F1.append(ff + b1); C1.append(cc); P1.append(np.full(len(ff), i)); U1.append(used + b0); b0 += len(p.v); b1 += len(vv)
        v1, f1, c1, p1, u1 = [np.concatenate(a) for a in (V1, F1, C1, P1, U1)]; s.v1, s.f1, m1 = mirror(v1, f1); s.p1 = np.r_[p1, p1]; mc = (c1 // 3 + M) * 3 + 2 - c1 % 3; uu = uv.reshape(-1, 2); s.uv1 = np.concatenate([uu[c1], uu[mc[:, ::-1]]]); s.from0 = np.empty(len(s.v1), int); s.from0[np.arange(len(v1))] = u1; s.from0[m1] = s.m0[u1]; s.from0[np.arange(len(v1))] = u1
        s.low1 = mesh_np(name + '_lod1', s.v1, s.f1); s.low1.data.uv_layers.new(name='UVMap').data.foreach_set('uv', s.uv1.astype(F32).ravel()); s.low1.hide_render = True
        a = s.uv0; ar = np.abs(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])).sum() / 2; log(f'{name}: LOD0 {len(s.f0)} LOD1 {len(s.f1)} สามเหลี่ยม, ใช้เท็กซ์เจอร์ {ar * 100:.0f}%')
        _, a3 = fnorm(s.v0, s.f0); au = np.abs(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])) / 2; d = np.sqrt(au / np.maximum(a3, 1e-12)) * size             # ความละเอียดเท็กเซลต่อเมตรของแต่ละแผ่น
        for i in np.unique(s.isl):
            k = s.isl == i; w_ = a3[k] / a3[k].sum(); o_ = np.argsort(d[k]); cw = np.cumsum(w_[o_]); q = [d[k][o_][min(k.sum() - 1, np.searchsorted(cw, t))] for t in (.05, .5, .95)]
            if q[0] < .45 * q[1] or a3[k].sum() < a3.sum() * 2e-4: print(f'  ! แผ่น {full[k][0]}: {k.sum()} หน้า ความละเอียด 5/50/95% = {q[0]:.0f}/{q[1]:.0f}/{q[2]:.0f} เท็กเซล/ม.')
    @staticmethod
    def _uv(o): a = np.empty(len(o.data.loops) * 2, F32); o.data.uv_layers.active.data.foreach_get('uv', a); return a.reshape(-1, 3, 2).astype(float)
    def _level(s, uv, seams, ef, full, scale):
        """ทุกแผ่นความละเอียดเท่ากันต่อพื้นที่จริง แล้วคูณ scale ตามความสำคัญ"""
        n = len(s.f0); par = list(range(n))
        def root(i):
            while par[i] != i: par[i] = par[par[i]]; i = par[i]
            return i
        for e, q in ef.items():
            if e not in seams: par[root(q[0])] = root(q[1])
        r = np.array([root(i) for i in range(n)]); _, a3 = fnorm(s.v0, s.f0); au = np.abs(np.cross(uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0])) / 2; s.isl = r
        for i in np.unique(r):
            k = r == i; c = uv[k].reshape(-1, 2).mean(0); uv[k] = (uv[k] - c) * math.sqrt(a3[k].sum() / max(1e-12, au[k].sum())) * scale.get(int(full[k][0]) % 1000, 1.)
        return uv
    def bake(s, S, ao=20):
        """เบคทีละชิ้น (ชิ้นอื่นไม่บัง) → ตำแหน่ง นอร์มัล(แกน Blender) เงาซอก รหัสชิ้น ของทุกเท็กเซล"""
        lo, hi = s.v0.min(0) - .05, s.v0.max(0) + .05; P = np.zeros((S, S, 3), F32); N = np.zeros((S, S, 3), F32); A = np.zeros((S, S), F32); I = np.full((S, S), -1, np.int8); mp = mat_color('pos'); sa = max(512, S // 2)
        for i, p in enumerate(s.pieces):
            k = s.p0 == i; used, inv = np.unique(s.f0[k], return_inverse=True); o = mesh_np('_b', s.v0[used], inv.reshape(-1, 3)); o.data.uv_layers.new(name='UVMap').data.foreach_set('uv', s.uv0[k].astype(F32).ravel()); p.hi.hide_render = False
            attr(p.hi, 'Col', (co(p.hi) - lo) / (hi - lo) * .9 + .05); setmat(p.hi, mp)
            im = C.bake(o, [p.hi], S, 'c', cage=p.cage, margin=0); a = pixels(im); m = (a > .02).all(2); P[m] = (a[m] - .05) / .9 * (hi - lo) + lo; I[m] = i; bpy.data.images.remove(im)
            im = C.bake(o, [p.hi], S, 'n', cage=p.cage, margin=0); a = pixels(im)[m] * 2 - 1; N[m] = unit(np.c_[a[:, 0], -a[:, 2], a[:, 1]]); bpy.data.images.remove(im)
            im = C.bake(o, [p.hi], sa, 'ao', cage=p.cage, samples=ao, margin=4); a = pixels(im)[:, :, 0]; bpy.data.images.remove(im); a = np.repeat(np.repeat(a, S // sa, 0), S // sa, 1); A[m] = a[m]; delete(o); p.hi.hide_render = True
        return Skin(P, N, A, I, [p.name for p in s.pieces])


def plates(sk, names, v, f, uv):
    """แผ่นบาง (ปีก หาง): รังสีเบคที่เลยขอบแผ่นไปโดนด้านใน ได้นอร์มัลกลับด้าน (เห็นเป็นขีดดำตามขอบ) เปลี่ยนไปใช้นอร์มัลของสามเหลี่ยมตรงนั้นแทน"""
    S = sk.S; G = np.zeros((S, S, 3), F32); B = np.full((S, S), -9., F32); a = v[f]; fn = unit(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]))
    for q, n in zip(np.asarray(uv, float).reshape(-1, 3, 2) * S - .5, fn):
        lo, hi = np.maximum(0, np.floor(q.min(0)).astype(int) - 1), np.minimum(S - 1, np.ceil(q.max(0)).astype(int) + 1); e, g = q[1] - q[0], q[2] - q[0]; d = e[0] * g[1] - e[1] * g[0]
        if abs(d) < 1e-9: continue
        y, x = np.mgrid[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1]; x = x - q[0, 0]; y = y - q[0, 1]; b1 = (x * g[1] - y * g[0]) / d; b2 = (e[0] * y - e[1] * x) / d; b = np.minimum(np.minimum(b1, b2), 1 - b1 - b2); r = np.s_[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1]; w = b > B[r]; B[r] = np.where(w, b, B[r]); G[r] = np.where(w[..., None], n, G[r])
    i = np.nonzero(np.isin(sk.id, [sk.names.index(n) for n in names if n in sk.names]))[0]; g = G[sk.k][i]; t = (sk.n[i] * g).sum(1); w = sstep(-.10, .35, t)[:, None]; sk.n[i] = unit(g * (1 - w) + sk.n[i] * w).astype(F32); log('นอร์มัลขอบแผ่น แก้', int((t < .1).sum()), 'จาก', len(i)); return sk

def soft(o, w, it=12):
    """เกลี่ยผิวเฉพาะที่ w(จุด) 0-1 (ลบรอยต่อของดินใต้ขน)"""
    v = co(o).astype(F32); E = edges(o); k = np.asarray(w(v), F32)[:, None] * .6; n = len(v); d = np.maximum(1, np.bincount(E.ravel(), minlength=n)).astype(F32)[:, None]
    for _ in range(it): q = np.stack([np.bincount(E[:, 0], v[E[:, 1], c], n) + np.bincount(E[:, 1], v[E[:, 0], c], n) for c in range(3)], 1).astype(F32) / d; v = v + (q - v) * k
    o.data.vertices.foreach_set('co', v.ravel()); o.data.update(); return o

def hug(o, body, w, gap=.0015):
    """ดึงขอบแผ่น (ปีก) ให้แนบลำตัว: จุดที่ลอยเกิน gap ขยับเข้าหาผิว body ตามน้ำหนัก w(จุด) 0-1"""
    v = co(o).astype(float); t = bvh(co(body), tris(body)); k = np.asarray(w(v), float); d = np.zeros_like(v)
    for i in np.nonzero(k > .01)[0]:
        q, n, _, _ = t.find_nearest(Vector(v[i])); s = (Vector(v[i]) - q).dot(n)
        if s > gap: d[i] = np.array(n) * -min(s - gap, .02) * k[i]
    set_co(o, v + d); return o

# ───────────── ทาสีทีละเท็กเซล ─────────────
_L = np.random.RandomState(7).rand(64 ** 3).astype(F32)
def noise(p, cell, seed=0):
    """value noise 0-1 เม็ดขนาด cell เมตร"""
    q = np.asarray(p, F32) / float(cell) + np.array([seed * 17.13, seed * 5.71, seed * 11.93], F32); i = np.floor(q).astype(np.int32); f = q - i; f = f * f * (3 - 2 * f); i &= 63; j = (i + 1) & 63
    x0, y0, z0, x1, y1, z1 = i[:, 0] << 12, i[:, 1] << 6, i[:, 2], j[:, 0] << 12, j[:, 1] << 6, j[:, 2]; u, v, w = f[:, 0], f[:, 1], f[:, 2]; g = lambda x, y: _L[x + y + z0] * (1 - w) + _L[x + y + z1] * w
    return (g(x0, y0) * (1 - u) + g(x1, y0) * u) * (1 - v) + (g(x0, y1) * (1 - u) + g(x1, y1) * u) * v
def fbm(p, cell, oct=4, seed=0):
    """เมฆ -1..1"""
    s = 0; a = 1.; t = 0
    for i in range(oct): s = s + a * (noise(p, cell / 2 ** i, seed + i * 7) * 2 - 1); t += a; a *= .55
    return s / t * 1.6
def strands(p, f, cell, L, seed=0, m=9):
    """เส้นขน: ลากน้อยส์ไปตามทิศขน f ยาว ±L → ราว -1..1"""
    s = 0; t = 0
    for u in np.linspace(-1, 1, m): k = 1 - .7 * abs(u); s = s + k * (noise(p + f * F32(u * L), cell, seed) - .5); t += k * k
    return np.clip(s / math.sqrt(t) * 3.2, -1.3, 1.3)
def hexc(h): return np.array([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], F32)
def lerp3(a, b, t): return a + (b - a) * np.asarray(t)[..., None]

class Skin:
    """เท็กเซลทั้งหมดที่ใช้งาน: p ตำแหน่ง n นอร์มัล ao เงาซอก id รหัสชิ้น (ชื่อใน names)"""
    def __init__(s, P, N, A, I, names): s.S = len(I); s.k = np.nonzero(I >= 0); s.p, s.n, s.ao, s.id, s.names = P[s.k].astype(F32), N[s.k].astype(F32), A[s.k], I[s.k], names
    def on(s, name): return s.id == s.names.index(name)
    def flow(s, segs, power=3.):
        """ทิศขน: segs = [(a, b, ทิศ)] ผสมตามระยะถึงท่อนกระดูก แล้วแนบผิว"""
        W = 0; D = np.zeros_like(s.p)
        for a, b, d in segs: w = (1 / (segdist(s.p, a, b)[0] + .004) ** power)[:, None]; D += w * unit(d).astype(F32); W = W + w
        D /= W; D -= s.n * (D * s.n).sum(1, keepdims=True); return unit(D).astype(F32)
    def image(s, v, out):
        """รวมเท็กเซลเป็นภาพ ย่อเหลือ out และแผ่สีออกนอกแผ่น UV (มิพแมพจึงไม่ติดขอบดำ)"""
        im = np.zeros((s.S, s.S, 3), F32); m = np.zeros((s.S, s.S, 1), F32); im[s.k] = v; m[s.k] = 1; r = s.S // out; pool = lambda a, r: a.reshape(a.shape[0] // r, r, a.shape[1] // r, r, -1).mean((1, 3)); im, m = pool(im, r), pool(m, r); pyr = [(im, m)]
        while pyr[-1][0].shape[0] > 1: a, b = pyr[-1]; pyr.append((pool(a, 2), pool(b, 2)))
        f = pyr[-1][0] / np.maximum(pyr[-1][1], 1e-6)
        for a, b in pyr[-2::-1]: u = np.repeat(np.repeat(f, 2, 0), 2, 1); u = u if len(u) < 4 else (u + np.roll(u, 1, 0) + np.roll(u, -1, 0) + np.roll(u, 1, 1) + np.roll(u, -1, 1)) / 5; k = np.minimum(1, b * 4 if len(a) < out else (b > .02) * 1.); f = np.where(b > 1e-4, a / np.maximum(b, 1e-4), 0) * k + u * (1 - k)
        return f
    def save(s, name, v, out, q=85): save_img(os.path.join(C.OUT, name + '.webp'), s.image(np.clip(v, 0, 1), out), q)
    def save_n(s, name, n, out, q=90):
        """นอร์มัลแกนเกม (x, z, -y)"""
        f = unit(s.image(np.c_[n[:, 0], n[:, 2], -n[:, 1]], out)); save_img(os.path.join(C.OUT, name + '_n.webp'), f * .5 + .5, q)

def onstrip(path, q, rows=None):
    """พิกัดบนแผ่น strip ของจุด q (แกนท้องถิ่น): (สัดส่วนความยาว 0-1, ระยะด้านหลังแผ่น, ระยะห่างจากแผ่น)  rows = แถวเดียวกับที่ให้ strip เมื่อขอบแผ่นห่อลึก"""
    a = np.array(path, float); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(a, axis=0), axis=1))]; u, n, t, d = _near([tuple(map(float, r)) for r in a], q[:, 1], q[:, 2]); j = np.minimum(u.astype(int), len(a) - 2); f = (l[j] + (u - j) * (l[j + 1] - l[j])) / l[-1]
    if rows is not None: c = np.interp(f, [r[0] for r in rows], [r[4] for r in rows]); x = q[:, 0]; n = n + c * x * x; d = t * t + n * n / (1 + (2 * c * x) ** 2)
    return f, n, np.sqrt(d)

def fur(sk, f, cell, L, amp, seed=0, m=9):
    """ขนสั้น: คืน (ลายเส้น -1..1, นอร์มัลที่มีร่องขน)"""
    b = np.cross(sk.n, f).astype(F32); e = F32(cell * .4); h0, h1 = strands(sk.p - b * e, f, cell, L, seed, m), strands(sk.p + b * e, f, cell, L, seed, m); return (h0 + h1) * .6, unit(sk.n - b * ((h1 - h0) * amp)[:, None])

def bump(sk, h, e, amp):
    """นอร์มัลจากความสูง h(p) (+ = นูน) วัดความชันที่ระยะ e"""
    t = unit(np.cross(sk.n, np.where(np.abs(sk.n[:, 2:3]) < .9, np.array([[0, 0, 1.]]), np.array([[1., 0, 0]])))).astype(F32); b = np.cross(sk.n, t).astype(F32); e = F32(e); return unit(sk.n - amp * (t * (h(sk.p + t * e) - h(sk.p - t * e))[:, None] + b * (h(sk.p + b * e) - h(sk.p - b * e))[:, None]))

def paint_eye(sk, k, c, gaze, r_iris, r_pupil, iris, sclera, slit=1., glint=.13, rim=(.05, .035, .03)):
    """ลูกตา: รูม่านตา ม่านตา ขอบเข้ม ตาขาว จุดแสง (มุมเป็นเรเดียนจากแนวมอง) slit > 1 = รูม่านตาแนวตั้งแบบแมว  คืนสีของเท็กเซล k"""
    p = sk.p[k]; sx = np.where(p[:, :1] >= 0, 1., -1.); q = unit(p * np.c_[sx, np.ones_like(sx), np.ones_like(sx)] - np.asarray(c)); g = unit(gaze); u = unit(np.cross([0, 0, 1.], g)); v = np.cross(g, u); th = np.arccos(np.clip(q @ g, -1, 1)); a, b = q @ u, q @ v; rp = np.sqrt((a * slit) ** 2 + (b / math.sqrt(slit)) ** 2)
    ph = np.arctan2(b, a); ray = .82 + .18 * np.sin(ph * 17 + np.sin(ph * 5) * 2) + .10 * np.sin(ph * 31); t = np.clip(th / r_iris, 0, 1); col = np.asarray(iris, float) * (ray * (1.15 - .55 * t ** 3))[:, None] * (1 - .35 * sstep(-.1, .5, b))[:, None]
    col = lerp3(col, np.array(rim, float), sstep(r_iris * .86, r_iris, th)); col = lerp3(col, np.asarray(sclera, float) * (1 - .4 * sstep(.6, 1.1, th))[:, None], sstep(r_iris, r_iris * 1.10, th)); col = lerp3(col, np.array([.012, .010, .010]), 1 - sstep(r_pupil * .82, r_pupil * 1.12, rp))
    if glint: h = unit(g + v * .34 + u * -.20); col = lerp3(col, np.array([.93, .95, .97]), (1 - sstep(glint * .6, glint, np.arccos(np.clip(q @ h, -1, 1)))) * .95); h = unit(g - v * .30 + u * .28); col = col + (.10 * (1 - sstep(0, .30, np.arccos(np.clip(q @ h, -1, 1)))))[:, None]
    return np.clip(col, 0, 1)

class Quills:
    """ขนนก: ประทับทีละเส้นจากหลังไปหน้าให้ซ้อนแบบกระเบื้อง แล้วจำว่าเท็กเซลไหนเป็นของเส้นใด ตรงไหนของเส้น
    id เส้น (-1 = ไม่มีขน)  u ตามเส้น 0-1  v ขวางเส้น -1..1  e ระยะถึงขอบ 0-1  sh เงาจากเส้นบน"""
    def __init__(s, sk): N = len(sk.p); s.sk = sk; s.id = np.full(N, -1, np.int32); s.u, s.v, s.e = [np.zeros(N, F32) for _ in range(3)]; s.sh = np.ones(N, F32); s.o = np.argsort(sk.p[:, 1]); s.y = sk.p[s.o, 1]; s.g, s.root, s.d = [], [], []
    def stamp(s, i, a, b, L, w, g, root, d, tip=.45, sharp=2., sh=.0016):
        """i = เท็กเซลที่อาจโดน, a/b = ระยะตามเส้น/ขวางเส้นจากโคน (เมตร), tip = สัดส่วนช่วงปลายที่สอบลง, sharp 2 = ปลายมน 1 = ปลายแหลม"""
        def half(u, w): t = np.clip((u - 1 + tip) / tip, 0, 1); return w / 2 * (.6 + .4 * np.clip(u / .35, 0, 1)) * np.maximum(1 - t ** max(sharp, 1.2), 0) ** (1 / sharp)
        if sh: u = (a - sh) / L; m = (u > 0) & (u < 1) & (np.abs(b) < half(u, w * 1.08)); k = i[m]; s.sh[k] = np.minimum(s.sh[k], .66)
        u = a / L; h = half(u, w); m = (u > 0) & (u < 1) & (np.abs(b) < h); k = i[m]; h = np.maximum(h[m], 1e-5); q = b[m] / h; s.id[k] = len(s.g); s.u[k] = u[m]; s.v[k] = b[m] / (w / 2); s.e[k] = np.minimum(1 - np.abs(q), (1 - u[m]) * L / (w / 2)); s.sh[k] = 1; s.g.append(g); s.root.append(root); s.d.append(d)
    def scatter(s, where, size, flow, phi, g, seed=0, gap=.60, cap=26000, **kw):
        """โปรยขนทั่วบริเวณ where: size = (ยาว, กว้าง) ต่อเท็กเซล, flow = ทิศขน, phi = ลำดับ (มาก = อยู่ล่าง/ประทับก่อน), g = กลุ่มต่อเท็กเซล"""
        k = np.nonzero(where)[0]; r = np.random.RandomState(seed); k = r.permutation(k)[:cap]; P = s.sk.p[k]; W = size[1][k] * gap; acc = np.zeros((len(k), 3), F32); rad = np.zeros(len(k), F32); nn = np.zeros((len(k), 3), F32); pick = []
        for j in range(len(k)):
            n = len(pick)
            if n:
                d = acc[:n] - P[j]; d2 = (d * d).sum(1); m = d2 < ((rad[:n] + W[j]) * .5) ** 2
                if m.any() and (nn[:n][m] @ s.sk.n[k[j]] > .2).any(): continue
            acc[n], rad[n], nn[n] = P[j], W[j], s.sk.n[k[j]]; pick.append(k[j])
        if not pick: return 0
        pick = np.array(pick); pick = pick[np.argsort(-phi[pick])]; ok = where.copy()
        for q in pick:
            L, w = float(size[0][q]), float(size[1][q]); p0, d, n = s.sk.p[q], flow[q], s.sk.n[q]; R = L + .004; i0, i1 = np.searchsorted(s.y, (p0[1] - R, p0[1] + R)); i = s.o[i0:i1]; D = s.sk.p[i] - p0; m = (np.abs(D[:, 2]) < R) & (np.abs(D[:, 0]) < R); i, D = i[m], D[m]; m = ok[i] & (np.abs(D @ n) < .42 * L) & (s.sk.n[i] @ n > .1); i, D = i[m], D[m]; b = np.cross(n, d); s.stamp(i, D @ d + L * .30, D @ b, L, w, int(g[q]), p0, d, **kw)
        return len(pick)
    def done(s): s.g, s.root, s.d = np.array(s.g + [-1]), np.array(s.root + [(0, 0, 0)], F32), np.array(s.d + [(0, 1, 0)], F32); s.r = np.random.RandomState(3).rand(len(s.g), 4).astype(F32); s.grp = s.g[s.id]; s.rnd = s.r[s.id]; s.at = s.root[s.id]; s.at[s.id < 0] = s.sk.p[s.id < 0]; return s
    def normal(s, tilt=.17, curl=.22, lip=.45):
        """นอร์มัล: ปลายขนเผยอ กลางเส้นนูน ขอบม้วนลง"""
        n = s.sk.n; k = s.id >= 0; d = s.d[s.id]; d = unit(d - n * (d * n).sum(1, keepdims=True)).astype(F32); b = np.cross(n, d); rim = (1 - sstep(0, .22, s.e)) * k; f = n - d * (tilt * k * (1 - .4 * s.u))[:, None] + b * (s.v * curl * k + np.sign(s.v) * rim * lip * (s.u < .8))[:, None] + d * (rim * lip * sstep(.6, .9, s.u))[:, None]; return unit(f).astype(F32)

def saccade(t, ks, dt=.035):
    """ขยับแล้วนิ่ง (หัวนก): ks = [(เวลาเริ่มขยับ, ค่าใหม่)] วนรอบ 0-1"""
    v = np.asarray(ks[-1][1], float)
    for a, b in ks:
        if t >= a: k = ease((t - a) / dt); v = v * (1 - k) + np.asarray(b, float) * k
    return v

def segdist(p, a, b):
    """ระยะถึงท่อน ab และตำแหน่ง 0-1 ตามท่อน"""
    a, b = np.asarray(a, F32), np.asarray(b, F32); d = b - a; t = np.clip((p - a) @ d / max(1e-12, float(d @ d)), 0, 1); return np.linalg.norm(p - a - t[:, None] * d, axis=1), t


def eyecap(c, r, gaze, seg=8, rings=3, ang=1.25):
    """ฝาลูกตาทรงกลมหันไปทาง gaze → (จุด, สามเหลี่ยม)"""
    g = unit(gaze); a = unit(np.cross(g, [0, 0, 1.])); b = np.cross(a, g); v = [np.array(c) + g * r]; f = []
    for i in range(1, rings + 1):
        t = ang * i / rings
        for j in range(seg): p = 2 * math.pi * (j + .5 * (i % 2)) / seg; v.append(np.array(c) + r * (g * math.cos(t) + (a * math.cos(p) + b * math.sin(p)) * math.sin(t)))
    for j in range(seg): f.append((0, 1 + (j + 1) % seg, 1 + j))
    for i in range(1, rings):
        for j in range(seg):
            A, B, C_, D = 1 + (i - 1) * seg + j, 1 + (i - 1) * seg + (j + 1) % seg, 1 + i * seg + j, 1 + i * seg + (j + 1) % seg; f += ([(A, B, C_), (B, D, C_)] if i % 2 == 0 else [(A, B, D), (A, D, C_)])
    v, f = np.array(v), np.array(f, np.int32); n, _ = fnorm(v, f); return v, f if (n @ g).mean() > 0 else f[:, ::-1]


# ───────────── กระดูกและน้ำหนัก ─────────────
def sided(rows):
    """ขยายรายการกระดูก: ชื่อลงท้าย ? = มีสองข้าง (L ที่ +x, R ที่ -x) rows = [(ชื่อ, ชื่อแม่, หัว, ปลาย)] → (bones, tails)"""
    out, tails = [], {}; ix = {}
    def put(n, p, h, t): ix[n] = len(out); out.append((n, ix[p] if p else -1, tuple(map(float, h)))); tails[n] = tuple(map(float, t))
    i = 0
    while i < len(rows):
        if '?' not in rows[i][0]: put(*rows[i]); i += 1; continue
        j = i
        while j < len(rows) and '?' in rows[j][0]: j += 1
        for sd, sx in (('L', 1), ('R', -1)):
            for n, p, h, t in rows[i:j]: put(n.replace('?', sd), p.replace('?', sd), (h[0] * sx, h[1], h[2]), (t[0] * sx, t[1], t[2]))
        i = j
    assert len(out) <= 20, f'กระดูกเกิน 20: {len(out)}'; return out, tails

def hold(v, W, ix, rows):
    """หนังเหนือข้อสะโพก/ไหล่ไม่ตามขา: rows = [(กระดูกขา, แม่, z0, z1, y ของข้อ, ความเอียง)] เหนือ z1 ย้ายน้ำหนักไปแม่ทั้งหมด (เอียง = ด้านหน้าข้อเริ่มยึดต่ำกว่า)"""
    for n, p, z0, z1, y, k in rows:
        for sd in 'LR': a = W[:, ix[n + sd]] * sstep(z0, z1, v[:, 2] - k * (v[:, 1] - y)); W[:, ix[n + sd]] -= a; W[:, ix[p]] += a

def weigh(m, bones, tails, skip=(), fix=None, relax=3, reach=()):
    """น้ำหนักกระดูกของผิวหลัก (ชิ้นแรก) ด้วย bone heat แล้วเกลี่ย ทำให้ซ้ายขวาเท่ากัน เหลือ 2 กระดูกต่อจุด; ชิ้นอื่นติดกระดูก Piece.bone
    fix(จุด, W, ดัชนีชื่อ) = แก้น้ำหนักเฉพาะที่   reach = [(กระดูกขา, แม่, r0, r1)] ผิวที่ไกลแกนกระดูกเกิน r1 ไม่ตามขา"""
    names = [b[0] for b in bones]; ix = {n: i for i, n in enumerate(names)}; arm = armature(m.name, bones, tails); k = m.p0 == 0; used, inv = np.unique(m.f0[k], return_inverse=True); f = inv.reshape(-1, 3); o = mesh_np('_w', m.v0[used] * 10, f)
    a10 = armature('_a', [(n, p, tuple(np.array(c) * 10)) for n, p, c in bones], {n: tuple(np.array(t) * 10) for n, t in tails.items()})
    for b in a10.data.bones: b.use_deform = b.name not in skip
    active(a10, o); bpy.context.view_layer.objects.active = a10; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); W = np.zeros((len(used), len(names))); gi = {g.index: ix[g.name] for g in o.vertex_groups if g.name in ix}
    for v in o.data.vertices:
        for g in v.groups:
            if g.group in gi: W[v.index, gi[g.group]] = g.weight
    z = W.sum(1) < 1e-4
    if z.any():
        log(f'! {z.sum()} จุดไม่มีน้ำหนัก ใช้กระดูกใกล้สุด'); D = np.stack([segdist(m.v0[used][z].astype(F32), b[2], tails[b[0]])[0] + (9 if b[0] in skip else 0) for b in bones], 1); W[np.nonzero(z)[0], D.argmin(1)] = 1
    sw = np.array([ix[n[:-1] + {'L': 'R', 'R': 'L'}[n[-1]]] if n[-1] in 'LR' and n[:-1] + 'L' in ix else i for i, n in enumerate(names)]); full = np.zeros((len(m.v0), len(names))); full[used] = W; mir = np.empty(len(m.v0), int); mir[np.arange(len(m.m0))] = m.m0; mir[m.m0] = np.arange(len(m.m0)); full = (full + full[mir][:, sw]) / 2
    E = np.unique(np.sort(np.concatenate([m.f0[k][:, [0, 1]], m.f0[k][:, [1, 2]], m.f0[k][:, [2, 0]]]), 1), axis=0); deg = np.bincount(E.ravel(), minlength=len(full)).clip(1)[:, None]
    for _ in range(relax): q = np.zeros_like(full); np.add.at(q, E[:, 0], full[E[:, 1]]); np.add.at(q, E[:, 1], full[E[:, 0]]); full = full * .5 + q / deg * .5
    for n, p, r0, r1 in reach:
        for sd in 'LR': j = ix[n + sd]; q = ix[p + sd] if p + sd in ix else ix[p]; a = full[:, j] * sstep(r0, r1, segdist(m.v0.astype(F32), bones[j][2], tails[n + sd])[0]); full[:, j] -= a; full[:, q] += a
    if fix:
        fix(m.v0, full, ix)
        for _ in range(2): q = np.zeros_like(full); np.add.at(q, E[:, 0], full[E[:, 1]]); np.add.at(q, E[:, 1], full[E[:, 0]]); full = full * .6 + q / deg * .4
    for i, p in enumerate(m.pieces):
        if p.bone is None: continue
        u = np.unique(m.f0[m.p0 == i])
        if callable(p.bone): p.bone(m.v0, full, ix, u); continue
        full[u] = 0; L = m.v0[u, 0] > 0; full[u, np.where(L, ix[p.bone.replace('?', 'L')], ix[p.bone.replace('?', 'R')])] = 1
    r = np.arange(len(full))[:, None]; t = np.argsort(-full, 1)[:, :2]; W = np.zeros_like(full); W[r, t] = full[r, t]; W /= W.sum(1, keepdims=True); delete(o, a10); m.W0, m.W1, m.arm, m.bones, m.tails = W, W[m.from0], arm, bones, tails
    for ob, w in ((m.low0, m.W0), (m.low1, m.W1)):
        for j, n in enumerate(names):
            g = ob.vertex_groups.new(name=n); q = np.nonzero(w[:, j] > .002)[0]
            for i in q: g.add([int(i)], float(w[i, j]), 'REPLACE')
        ob.parent = arm; md = ob.modifiers.new('Armature', 'ARMATURE'); md.object = arm
    return arm


# ───────────── ท่าทาง: คำนวณท่าเป็นตัวเลขก่อน แล้วค่อยเขียนเป็น Action ─────────────
def wave(t, ph=0., n=1): return math.sin(2 * math.pi * (n * t + ph))
def pulse(t, c, w):
    """ระฆังแคบ ๆ รอบเวลา c (วนรอบ 0-1)"""
    d = (t - c + .5) % 1 - .5; return math.exp(-(d / w) ** 2 * 4)
def ease(x): x = min(1., max(0., x)); return x * x * (3 - 2 * x)
def keys(t, ks):
    """ค่าตามคีย์ [(เวลา, ค่า)] เชื่อมนุ่ม"""
    r = pchip([k[0] for k in ks], [k[1] for k in ks], [t])[0]; return float(r[0]) if len(r) == 1 else r

class Rig:
    """โครงกระดูกเชิงตัวเลข ใช้คำนวณท่า/IK/จุดสัมผัสพื้น"""
    def __init__(s, m): s.m, s.names = m, [b[0] for b in m.bones]; s.ix = {n: i for i, n in enumerate(s.names)}; s.par = [b[1] for b in m.bones]; s.H = np.array([b[2] for b in m.bones], float); s.V, s.W = m.v0, m.W0; s.a = np.argsort(-s.W, 1)[:, :2]; r = np.arange(len(s.V)); s.w = s.W[r[:, None], s.a]
    def pose(s): return Pose(s)

class Pose:
    """ท่าหนึ่งเฟรม: L = การหมุนเทียบแม่ (แกนตัวสัตว์), t = เลื่อนตัวราก"""
    def __init__(s, rig): s.r = rig; s.L = [np.eye(3) for _ in rig.names]; s.t = np.zeros(3); s.miss = 0.
    def set(s, n, x=0., y=0., z=0.): s.L[s.r.ix[n]] = rot(x, y, z); return s
    def mul(s, n, x=0., y=0., z=0.): i = s.r.ix[n]; s.L[i] = s.L[i] @ rot(x, y, z); return s
    def g(s, n):
        """(การหมุนรวม, ตำแหน่งหัวกระดูก) ในแกนตัวสัตว์"""
        i = s.r.ix[n] if isinstance(n, str) else n; p = s.r.par[i]
        if p < 0: return s.L[i], s.r.H[i] + s.t
        G, q = s.g(p); return G @ s.L[i], q + G @ (s.r.H[i] - s.r.H[p])
    def at(s, n, p): G, q = s.g(n); return q + G @ (np.asarray(p, float) - s.r.H[s.r.ix[n]])
    def level(s, n, x=0., y=0., z=0.):
        """ตั้งทิศรวมของกระดูก (ไม่ขึ้นกับแม่)"""
        i = s.r.ix[n]; G, _ = s.g(s.r.par[i]); s.L[i] = G.T @ rot(x, y, z); return s
    def ik(s, up, lo, ft, target, contact, foot, ref=None, turn=0., fold=0.):
        """ขาสามท่อน: จุดสัมผัส contact (พิกัดท่าพัก) ไปอยู่ที่ target โดยเท้ามีทิศรวม foot (3x3) เข่า/ศอกงอในระนาบเดิมของตัว
        ref = ทิศอ้างอิงของระนาบ (ค่าเริ่มต้น = ทิศของแม่), turn = กางเข่าออกรอบแนวขา, fold = ห้ามพับสั้นกว่าสัดส่วนนี้ (ยอมให้เท้าต่ำลงได้ไม่เกินครึ่งของที่ยก)"""
        r = s.r; iu, il, if_ = r.ix[up], r.ix[lo], r.ix[ft]; Hu, Hl, Hf = r.H[iu], r.H[il], r.H[if_]; Gp, qp = s.g(r.par[iu]); P = qp + Gp @ (Hu - r.H[r.par[iu]]); A = np.asarray(target, float) - foot @ (np.asarray(contact, float) - Hf)
        a, b = np.linalg.norm(Hl - Hu), np.linalg.norm(Hf - Hl); D = A - P; d = np.linalg.norm(D); Dn = D / d; lim = (a + b) * .9985; dd = min(max(d, abs(a - b) * 1.02 + 1e-4), lim); s.miss = max(s.miss, abs(d - dd)); dd = max(dd, min(fold * (a + b), d + .5 * max(0., target[2]) / max(.2, -Dn[2]))); n0 = unit(np.cross(Hl - Hu, Hf - Hl)); n = (Gp if ref is None else ref) @ n0; n = unit(n - Dn * (n @ Dn))
        if turn: c, k = math.cos(turn), math.sin(turn); n = n * c + np.cross(Dn, n) * k
        D0 = unit(Hf - Hu); sg = np.sign((Hl - Hu) @ np.cross(n0, D0)) or 1.; al = (a * a - b * b + dd * dd) / (2 * dd); h = math.sqrt(max(0, a * a - al * al)); K = P + Dn * al + np.cross(n, Dn) * h * sg; A2 = P + Dn * dd
        fr = lambda u, n: np.stack([u, n, np.cross(u, n)], 1); Gu = fr(unit(K - P), n) @ fr(unit(Hl - Hu), n0).T; Gl = fr(unit(A2 - K), n) @ fr(unit(Hf - Hl), n0).T; s.L[iu] = Gp.T @ Gu; s.L[il] = Gu.T @ Gl; s.L[if_] = Gl.T @ foot; return s
    def twist(s, n, c, a):
        """บิดกระดูก n รอบแนวตัวเองโดยลูก c อยู่ที่เดิมทิศเดิม (กระจายการบิดคอหลายข้อ)"""
        i, j = s.r.ix[n], s.r.ix[c]; G, q = s.g(i); Gc, qc = s.g(j); u = unit(qc - q); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]); R = np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K; p = s.r.par[i]; Gp = s.g(p)[0] if p >= 0 else np.eye(3); s.L[i] = Gp.T @ R @ G; s.L[j] = (R @ G).T @ Gc; return s
    def skin(s):
        G = [s.g(i) for i in range(len(s.r.names))]; R = np.array([g[0] for g in G]); q = np.array([g[1] for g in G]); out = 0
        for k in (0, 1): b = s.r.a[:, k]; out = out + (np.einsum('ijk,ik->ij', R[b], s.r.V - s.r.H[b]) + q[b]) * s.r.w[:, k:k + 1]
        return out
    def sub(s, n):
        """จุดที่ขยับตามกระดูก n และลูกหลาน"""
        r = s.r; c = getattr(r, '_sub', None)
        if c is None: c = r._sub = {}
        if n not in c:
            k = {r.ix[n]}
            for i, p in enumerate(r.par):
                if p in k: k.add(i)
            c[n] = r.W[:, sorted(k)].sum(1) > .55
        return c[n]
    def drop(s, n, axis, a0, a1, z=.001, sel=None):
        """หมุนกระดูก n รอบแกนของแม่ ('x','y','z') จากมุม a0 ไปหา a1 หยุดเมื่อส่วนนั้นแตะพื้นครั้งแรก"""
        i = s.r.ix[n]; L = s.L[i].copy(); m = s.sub(n) if sel is None else sel
        def low(a): s.L[i] = rot(**{axis: a}) @ L; return s.skin()[m, 2].min() - z
        f0 = low(a0); hit = None
        for q in np.linspace(a0, a1, 13)[1:]:
            f = low(q)
            if (f > 0) != (f0 > 0): hit = q; break
            prev = q
        if hit is None: a = a1 if abs(low(a1)) < abs(low(a0)) else a0; low(a); return s
        lo, hi = hit - (a1 - a0) / 12, hit
        for _ in range(10):
            c = (lo + hi) / 2
            if (low(c) > 0) == (f0 > 0): lo = c
            else: hi = c
        low(lo if f0 > 0 else hi); return s
    def ground(s, z=0., sel=None):
        """เลื่อนตัวขึ้นลงให้จุดต่ำสุดแตะพื้นพอดี"""
        v = s.skin()[:, 2]; s.t[2] += z - (v if sel is None else v[sel]).min(); return s

def blend(a, b, t):
    """ท่ากลางระหว่างสองท่า"""
    p = Pose(a.r); p.t = a.t * (1 - t) + b.t * t; p.L = [np.array(Matrix(x).to_quaternion().slerp(Matrix(y).to_quaternion(), t).to_matrix()) for x, y in zip(a.L, b.L)]; return p

def step(ph, duty, travel, lift, off=.6, sw=1.1, land=-.12, over=.6):
    """หนึ่งก้าว ph 0-1 นับจากเท้าแตะพื้น → (y เทียบกลางก้าว, ยกสูง, ก้มเท้า) ช่วงเหยียบเคลื่อนถอยหลังด้วยความเร็วคงที่เป๊ะ"""
    ph %= 1.
    if ph < duty: u = ph / duty; return travel * (u - .5), 0., off * ease((u - .55) / .45) + land * (1 - ease(u / .18)) * 0
    u = (ph - duty) / (1 - duty); m = travel / duty * (1 - duty) * over; y = (1 + 2 * u) * (1 - u) ** 2 * travel / 2 + u * (1 - u) ** 2 * m - u * u * (3 - 2 * u) * travel / 2 + u * u * (u - 1) * m
    return y, lift * math.sin(math.pi * u ** .85) ** 1.2, float(keys(u, [(0, off), (.30, sw), (.72, land), (.9, land * .8), (1, 0)]))

def make_clips(m, clips, fps=30):
    """clips = [(ชื่อ, จำนวนเฟรม, วนซ้ำ, ความเร็ว, ฟังก์ชัน(t 0-1) → Pose)] เขียนเป็น Action ชื่อ <สัตว์>.<ท่า> แล้วส่งออก
    ท่าวนซ้ำ: เฟรมสุดท้ายหยุดก่อนครบรอบหนึ่งเฟรม (ต่อกลับเฟรมแรกได้สนิท)"""
    arm, rig = m.arm, Rig(m); arm.animation_data_create(); R = [np.array(arm.data.bones[n].matrix_local.to_3x3()) for n in rig.names]; out = []; rep = []
    for b in arm.pose.bones: b.rotation_mode = 'QUATERNION'
    for name, n, loop, spd, fn in clips:
        act = bpy.data.actions.new(f'{m.name}.{name}'); act.use_fake_user = True; arm.animation_data.action = act
        if hasattr(act, 'slots') and not act.slots: arm.animation_data.action_slot = act.slots.new('OBJECT', m.name)
        Q = np.zeros((n, len(R), 4)); T = np.zeros((n, 3)); miss = 0; zmin = 9; zs = []
        for f in range(n):
            p = fn(f / n if loop else f / (n - 1)); miss = max(miss, p.miss); T[f] = R[0].T @ p.t; zs.append(p.skin()[:, 2].min())
            for i in range(len(R)):
                q = np.array(Matrix(R[i].T @ p.L[i] @ R[i]).to_quaternion()[:]); Q[f, i] = -q if f and q @ Q[f - 1, i] < 0 else q
        N_ = n + (1 if loop else 0); fr = np.arange(1, N_ + 1, dtype=float); fc = act.fcurves
        if loop: Q = np.concatenate([Q, Q[:1] * np.where((Q[:1] * Q[-1:]).sum(2, keepdims=True) < 0, -1, 1)]); T = np.concatenate([T, T[:1]])         # คีย์ปิดรอบ (ไม่ส่งออก) ให้เล่นวนใน Blender ได้สนิท
        def curve_(path, k, v, grp):
            c = fc.new(path, index=k, action_group=grp); c.keyframe_points.add(N_); a = np.empty(N_ * 2, F32); a[::2] = fr; a[1::2] = v; c.keyframe_points.foreach_set('co', a); c.keyframe_points.foreach_set('interpolation', np.ones(N_, np.int32)); c.update(); loop and c.modifiers.new('CYCLES')
        for i, b in enumerate(rig.names):
            for k in range(4): curve_(f'pose.bones["{b}"].rotation_quaternion', k, Q[:, i, k], b)
        for k in range(3): curve_(f'pose.bones["{rig.names[0]}"].location', k, T[:, k], rig.names[0])
        act.frame_start, act.frame_end, act.use_frame_range, act.use_cyclic = 1, n, True, bool(loop); out.append((name, act, 1, n, loop, spd)); rep.append(f'{name}:{n}f' + (f' v={spd:.2f}' if spd else '') + f' z={min(zs) * 1000:.0f}..{max(zs) * 1000:.0f}มม' + (f' !ขาเอื้อมไม่ถึง {miss * 1000:.0f}มม' if miss > .002 else ''))
    export_anim(m.name, arm, out, fps); arm.animation_data.action = out[0][1]; print('  ' + ' | '.join(rep)); return out


# ───────────── ภาพตรวจงานหลายมุม ─────────────
def views(path, cams, target, dist, size=(420, 420), cols=4, samples=10, fov=.35, **kw):
    """cams = [(yaw, pitch)] หรือ [(yaw, pitch, target, dist)] รวมเป็นภาพเดียว"""
    ims = []
    for i, c in enumerate(cams):
        t, d = (c[2], c[3]) if len(c) > 2 else (target, dist); p = os.path.join(TMP, f'_v{os.getpid()}_{i}.png'); shot(p, t, d, c[0], c[1], fov, size, samples, **kw); im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; ims.append(pixels(im).copy()); bpy.data.images.remove(im); os.remove(p)
    while len(ims) % cols: ims.append(np.zeros_like(ims[0]))
    rows = [np.concatenate(ims[i:i + cols], 1) for i in range(0, len(ims), cols)]; save_img(path, np.concatenate(rows[::-1], 0)); print('[ภาพ]', path)
