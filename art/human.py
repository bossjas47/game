"""คน: โหลดร่างพื้นฐาน CC0 ของ Blender Studio ใส่กระดูก ปั้นหน้า ตัดเสื้อผ้า และจำลองรอยยับ"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import bmesh
from mathutils import Matrix
from mathutils.bvhtree import BVHTree

BASE = os.environ.get('HUMAN_BASE', os.path.join(TMP, 'human_base_meshes_bundle.blend'))
SEX = {'m': 'GEO-body_male_realistic', 'f': 'GEO-body_female_realistic'}
# หมวดผิวจาก face set ของร่างพื้นฐาน
def region(fs):
    r = np.zeros(len(fs), np.int32)  # 0 หัว/คอ
    for k, v in {1: [1], 2: [19], 3: [18], 4: [21], 5: [20], 6: [12], 7: [11], 10: [24], 11: [23], 12: [15], 13: [16]}.items(): r[np.isin(fs, v)] = k
    r[np.isin(fs, [9] + list(range(64, 84)))] = 8; r[np.isin(fs, [10] + list(range(84, 104)))] = 9
    r[np.isin(fs, [14, 25] + list(range(46, 64)))] = 14; r[np.isin(fs, [13, 26] + list(range(27, 46)))] = 15
    return r
R = dict(head=0, chest=1, belly=2, pelvis=3, armL=4, armR=5, foreL=6, foreR=7, handL=8, handR=9, thighL=10, thighR=11, shinL=12, shinR=13, footL=14, footR=15)

BONES = ['hips', 'chest', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'jaw']
PARENT = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13, 2]

def fattr(o, name, val=None):
    """อ่าน/เขียนค่าต่อหน้าเมช"""
    if val is None:
        a = np.empty(len(o.data.polygons), np.int32); o.data.attributes[name].data.foreach_get('value', a); return a
    a = o.data.attributes.get(name) or o.data.attributes.new(name, 'INT', 'FACE'); a.data.foreach_set('value', np.asarray(val, np.int32))

def tidy(o, r, it=3):
    """เก็บหน้าที่ติดหมวดผิดกลางผิวอื่นให้กลืนกับรอบข้าง"""
    ek = {}; nb = [[] for _ in r]
    for p in o.data.polygons:
        for e in p.edge_keys: ek.setdefault(e, []).append(p.index)
    for f in ek.values():
        if len(f) == 2: nb[f[0]].append(f[1]); nb[f[1]].append(f[0])
    for _ in range(it):
        q = r.copy()
        for i, n in enumerate(nb):
            v = [r[j] for j in n]; m = max(set(v), key=v.count) if v else r[i]
            if v.count(r[i]) < v.count(m) and v.count(m) >= 3: q[i] = m
        r = q
    return r

def load(sex):
    n = SEX[sex]
    with bpy.data.libraries.load(BASE) as (a, b): b.objects = [n, n + '.eye.L', n + '.eye.R']
    body, eL, eR = b.objects
    eyes = []
    for e in (eL, eR):
        M = np.array(e.matrix_parent_inverse) @ np.array(e.matrix_basis); c = (M @ np.c_[co(e), np.ones(len(e.data.vertices))].T).T[:, :3]; e.parent = None; e.matrix_basis = Matrix(); link(e); set_co(e, c); shade(e); eyes.append(e)
    for x in [body]: x.parent = None; x.matrix_basis = Matrix(); link(x)
    hi = dup(body, sex + '_hi'); m = hi.modifiers[0]; m.levels = m.render_levels = 2; apply(hi)
    body.modifiers.clear(); body.name = sex + '_lo'
    for o in (body, hi): fattr(o, 'reg', tidy(o, region(fattr(o, '.sculpt_face_set')))); o.data.attributes.remove(o.data.attributes['.sculpt_face_set']); shade(o)
    return body, hi, eyes

def ring(o, a, b):
    """จุดบนรอยต่อระหว่างสองหมวด"""
    r = fattr(o, 'reg'); va = set(); vb = set()
    for p in o.data.polygons:
        if r[p.index] == a: va.update(p.vertices)
        elif r[p.index] == b: vb.update(p.vertices)
    return co(o)[sorted(va & vb)]

def joints(o):
    """หาตำแหน่งข้อต่อจากรอยต่อของร่างจริง (ท่ากางแขนเดิม)"""
    c = co(o); J = {}; top = c[:, 2].max(); mid = lambda a: (a.min(0) + a.max(0)) / 2
    J['hips'] = np.array([0, .01, top * .553]); J['chest'] = np.array([0, .012, top * .625]); neck = mid(ring(o, 0, 1)); J['head'] = np.array([0, neck[1] + .0, neck[2] + .035]); J['jaw'] = np.array([0, J['head'][1] - .035, J['head'][2] + .085])
    for s, sg in (('L', 1), ('R', -1)):
        sh = mid(ring(o, 1, R['arm' + s])); J['arm' + s] = np.array([sh[0] * .98, sh[1], sh[2] + .012]); J['fore' + s] = mid(ring(o, R['arm' + s], R['fore' + s])); J['hand' + s] = mid(ring(o, R['fore' + s], R['hand' + s]))
        th = mid(ring(o, R['pelvis'], R['thigh' + s])); J['thigh' + s] = np.array([sg * abs(th[0]) * .95, .0, top * .528]); J['shin' + s] = mid(ring(o, R['thigh' + s], R['shin' + s])); a = mid(ring(o, R['shin' + s], R['foot' + s])); J['foot' + s] = np.array([a[0], a[1] - .005, .075])
    return J

def rig(o, J, name):
    bones = [(b, PARENT[i], tuple(J[b])) for i, b in enumerate(BONES)]; c = co(o)
    T = {'hips': J['chest'], 'chest': J['head'], 'head': (0, J['head'][1] - .01, c[:, 2].max() - .02), 'jaw': (0, J['jaw'][1] - .07, J['jaw'][2] - .05)}
    for s in 'LR':
        T['hand' + s] = J['hand' + s] + (J['hand' + s] - J['fore' + s]) * .55; T['foot' + s] = (J['foot' + s][0] * 1.12, J['foot' + s][1] - .13, .02); T['thigh' + s] = J['shin' + s]; T['shin' + s] = J['foot' + s]
    a = armature(name, bones, {k: tuple(v) for k, v in T.items()}); a.data.bones['jaw'].use_deform = False; autoweight(o, a)
    # ขากรรไกร: ปั้นน้ำหนักเอง ใต้แนวปาก หน้าหู
    j = J['jaw']; c = co(o); r = np.zeros(len(c), bool)
    for p in o.data.polygons:
        if fattr_cache(o)[p.index] == 0: r[list(p.vertices)] = True
    f = np.clip((j[1] - .018 - c[:, 1]) / .045, 0, 1); line = j[2] - .012 + (j[1] - c[:, 1]) * .02; u = np.clip((line - c[:, 2]) / .012 + .5, 0, 1); nk = np.clip((c[:, 2] - (j[2] - .092)) / .03, 0, 1); w = f * u * nk * r
    g = o.vertex_groups.get('jaw') or o.vertex_groups.new(name='jaw'); h = o.vertex_groups['head']
    for i in np.nonzero(w > .01)[0]: g.add([int(i)], float(w[i]), 'REPLACE'); h.add([int(i)], float(1 - w[i]), 'REPLACE'); [o.vertex_groups[k].remove([int(i)]) for k in ('chest', 'hips') if k in o.vertex_groups]
    return a, bones
_fc = {}
def fattr_cache(o):
    if o.name not in _fc: _fc[o.name] = fattr(o, 'reg')
    return _fc[o.name]

# ───────────── เสื้อผ้า ─────────────
def shell(body, regs, name, off=.012, relax=14, cuts=(), grow=None):
    """ลอกผิวร่างกายเฉพาะส่วนมาเป็นแพทเทิร์นผ้า เกลี่ยให้เรียบ แล้วขยายออก cuts=[(จุด, แนวตั้งฉาก, หมวดที่ตัด)] ตัดทิ้งฝั่งที่แนวชี้ไป"""
    o = dup(body, name); r = fattr(o, 'reg'); keep = np.isin(r, [R[x] for x in regs]); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); lay = bm.faces.layers.int['reg']
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep[f.index]], context='FACES')
    for cut in cuts:
        ids = [R[x] for x in cut[2]] if len(cut) > 2 else None; fs = [f for f in bm.faces if ids is None or f[lay] in ids]; g = set(fs)
        for f in fs: g.update(f.verts); g.update(f.edges)
        bmesh.ops.bisect_plane(bm, geom=list(g), plane_co=tuple(map(float, cut[0])), plane_no=tuple(map(float, cut[1])), clear_outer=True, dist=1e-4)
    bmesh.ops.dissolve_degenerate(bm, dist=.002, edges=bm.edges); bm.to_mesh(o.data); bm.free()
    c0 = co(o).copy(); b = boundary(o); m = np.ones(len(c0)); m[b] = .25; smooth(o, relax, .5, m); c = co(o); n = vn(o); k = off if grow is None else off + grow(c); set_co(o, c + n * np.asarray(k).reshape(-1, 1) if np.ndim(k) else c + n * off); pushout(o, body, .004); return o

def boundary(o):
    bm = bmesh.new(); bm.from_mesh(o.data); r = [v.index for v in bm.verts if v.is_boundary]; bm.free(); return np.array(r, int)

def pushout(o, body, gap, lim=.08):
    """ดันผ้าออกให้พ้นผิวตัวอย่างน้อย gap (เฉพาะจุดที่ใกล้ผิวไม่เกิน lim)"""
    t = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get()); c = co(o)
    for i, p in enumerate(c):
        q, n, _, d = t.find_nearest(Vector(p))
        if q is not None and d < lim:
            s = (Vector(p) - q).dot(n)
            if s < gap: c[i] = np.array(q + n * gap)
    set_co(o, c)

def cloth(o, body, pin, frames=45, slack=.05, bend=.6, stiff=12., mass=.25, press=0., sub=1, grav=1., fric=6.):
    """จำลองผ้าจริง pin = น้ำหนักยึด 0-1 ต่อจุด (คอเสื้อ เอว)"""
    if sub:
        g = o.vertex_groups.new(name='pin'); [g.add([i], float(w), 'REPLACE') for i, w in enumerate(pin) if w > 0]; subdiv(o, sub)
    else:
        g = o.vertex_groups.new(name='pin'); [g.add([i], float(w), 'REPLACE') for i, w in enumerate(pin) if w > 0]
    cols = [(b, b.modifiers.new('col', 'COLLISION')) for b in (body if isinstance(body, list) else [body])]
    for b, _ in cols: b.collision.thickness_outer = .003; b.collision.cloth_friction = fric
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 6; s.mass = mass; s.tension_stiffness = stiff; s.compression_stiffness = stiff * .6; s.shear_stiffness = 4; s.bending_stiffness = bend; s.vertex_group_mass = 'pin'; s.shrink_min = -slack; s.effector_weights.gravity = grav; s.tension_damping = 8; s.compression_damping = 8; s.shear_damping = 8; s.air_damping = 2.
    if press: s.use_pressure = True; s.uniform_pressure_force = press
    m.collision_settings.distance_min = .003; m.collision_settings.collision_quality = 3; m.collision_settings.use_self_collision = False; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    apply(o); [b.modifiers.remove(m_) for b, m_ in cols]; sc.frame_set(1)
    g = o.vertex_groups.get('pin'); o.vertex_groups.remove(g); return o

def ramp(x, a, b): return np.clip((x - a) / (b - a), 0, 1)
def sstep(x, a, b): t = ramp(x, a, b); return t * t * (3 - 2 * t)

def vreg(o, *names):
    """จุดที่อยู่ในหมวดผิวที่ระบุ"""
    ids = [R[n] for n in names]; r = fattr(o, 'reg'); m = np.zeros(len(o.data.vertices), bool)
    for p in o.data.polygons:
        if r[p.index] in ids: m[list(p.vertices)] = True
    return m

def mannequin(body, sex):
    """หุ่นลองเสื้อ: เกลี่ยอกและเป้าให้เรียบแบบหุ่นร้านเสื้อผ้า ใช้เป็นตัวรับผ้าแทนร่างจริง"""
    m = dup(body, 'man'); c = co(m); crotch = c[vreg(m, 'pelvis') & (np.abs(c[:, 0]) < .012)][:, 2].min()
    f = vreg(m, 'chest', 'belly') * sstep(-vn(m)[:, 1], -.1, .4) * sstep(np.abs(c[:, 0]), .17, .13); smooth(m, 26 if sex == 'f' else 10, .5, f)
    c = co(m); q = vreg(m, 'pelvis', 'thighL', 'thighR') * sstep(np.abs(c[:, 0]), .1, .06) * sstep(c[:, 2], crotch + .19, crotch + .1) * sstep(-c[:, 1], -.03, .02); return smooth(m, 90, .5, q)

def outer(man, shirts, name='outer', gap=.004, far=.075):
    """พองหุ่นออกไปถึงผิวนอกของเสื้อทุกแบบ ใช้เป็นผิวอ้างอิงของที่สวมทับเสื้อ"""
    o = dup(man, name); c = co(o).astype(float); n = vn(o); m = vreg(o, 'chest', 'belly', 'pelvis', 'armL', 'armR'); dg = bpy.context.evaluated_depsgraph_get(); T = [BVHTree.FromObject(s, dg) for s in shirts]; h = np.zeros(len(c))
    for i in np.nonzero(m)[0]:
        for t in T:
            d0 = 0.; p = Vector(c[i]); q = Vector(n[i])
            while d0 < far:
                hit = t.ray_cast(p + q * (d0 + 1e-4), q, far - d0)
                if hit[0] is None: break
                d0 += hit[3] + 1e-4; h[i] = max(h[i], d0)
    e = edges(o)
    for _ in range(2): g = h.copy(); np.maximum.at(g, e[:, 0], h[e[:, 1]]); np.maximum.at(g, e[:, 1], h[e[:, 0]]); h = g
    deg = np.bincount(e.ravel(), minlength=len(h)).clip(1)
    for _ in range(6): g = np.zeros(len(h)); np.add.at(g, e[:, 0], h[e[:, 1]]); np.add.at(g, e[:, 1], h[e[:, 0]]); h = .5 * h + .5 * g / deg
    set_co(o, c + n * (h + gap * m)[:, None]); smooth(o, 6, .5, m.astype(float)); return o

def silhouette(cb, zs, pad):
    """วงรีรอบสะโพกและขาที่แต่ละความสูง [ครึ่งกว้าง, ครึ่งลึก, กลาง y]"""
    V = []
    for z in zs:
        q = cb[np.abs(cb[:, 2] - z) < .025]; rx = np.abs(q[:, 0]).max() + pad; V.append([rx, (q[:, 1].max() - q[:, 1].min()) / 2 + pad, (q[:, 1].max() + q[:, 1].min()) / 2])
    return np.array(V)

def skirt_weights(o, kz, mask=None):
    """น้ำหนักกระดูกของผ้าที่พาดสองขา"""
    c = co(o); x = sstep(c[:, 0], -.07, .07); top = sstep(c[:, 2], .72, .9); kn = sstep(-c[:, 2], -(kz + .1), -(kz - .06)); W = {'hips': top}; ids = np.arange(len(c)) if mask is None else np.nonzero(mask)[0]
    for g in o.vertex_groups: g.remove([int(i) for i in ids])
    for s, u in (('L', x), ('R', 1 - x)): W['thigh' + s] = (1 - top) * u * (1 - kn * .75); W['shin' + s] = (1 - top) * u * kn * .75
    for k, w in W.items():
        g = o.vertex_groups.get(k) or o.vertex_groups.new(name=k); [g.add([int(i)], float(w[i]), 'REPLACE') for i in ids if w[i] > .001]

def garments(body, J, sex, only=None, old=None):
    """เสื้อผ้าทั้งหมดที่ต้องจำลองผ้า คืน {ชื่อ: เมช}"""
    G = dict(old or {}); neck = J['head'][2] - .04; waist = J['chest'][2] - .05; sh = J['armL'][2]; man = mannequin(body, sex); kz = J['shinL'][2]; want = lambda n: only is None or n in only
    def at(a, b, t): return J[a] * (1 - t) + J[b] * t
    def sleeve(t):
        out = []
        for s in 'LR':
            if t < 1: p, n = at('arm' + s, 'fore' + s, t), J['fore' + s] - J['arm' + s]; out += [(p, n, ['arm' + s])]
            else: p, n = at('fore' + s, 'hand' + s, t - 1), J['hand' + s] - J['fore' + s]; out += [(p, n, ['fore' + s])]
        return out
    def toppin(o, lo=.015): c = co(o); return ramp(c[:, 2], sh + lo, sh + lo + .035) * (np.abs(c[:, 0]) < .15)
    arm = lambda c: ramp(np.abs(c[:, 0]), .16, .24); tuck = lambda c: ramp(c[:, 2], waist - .005, waist + .045)
    # กางเกงขายาว / ขาสั้น ทำก่อนเพื่อให้เสื้อปล่อยชายพาดทับได้
    legs = ['belly', 'pelvis', 'thighL', 'thighR', 'shinL', 'shinR']
    if want('pants') and 'pants' not in G:
        o = shell(man, legs, 'pants', .010, 24, [((0, 0, waist + .012), (0, 0, 1)), ((0, 0, .045), (0, 0, -1))], lambda c: .017 * ramp(-c[:, 2], -.8, -.2) + .004 - .010 * ramp(c[:, 2], waist - .03, waist)); c = co(o); G['pants'] = cloth(o, man, ramp(c[:, 2], waist - .035, waist - .01), 40, .1, .5)
    if want('shorts'):
        o = shell(man, legs[:4], 'shorts', .012, 26, [((0, 0, waist + .012), (0, 0, 1)), ((0, 0, kz + .055), (0, 0, -1))], lambda c: .03 * ramp(-c[:, 2], -.82, -kz) - .007 * ramp(c[:, 2], waist - .03, waist)); c = co(o); G['shorts'] = cloth(o, man, ramp(c[:, 2], waist - .035, waist - .01), 38, .08, .5)
    # เสื้อยืดปล่อยชาย แขนสั้นหลวม
    if want('tee'):
        o = shell(man, ['chest', 'belly', 'pelvis', 'armL', 'armR'], 'tee', .013, 24, [((0, 0, waist - .125), (0, 0, -1))] + sleeve(.6) + [((0, -.05, neck + .012), (0, -.5, 1))], lambda c: .012 * arm(c) + .016 * ramp(-c[:, 2], -(waist + .12), -(waist - .02))); pushout(o, G['pants'], .009, .022); smooth(o, 3); pushout(o, G['pants'], .008, .022); pushout(o, man, .008); G['tee'] = cloth(o, [man, G['pants']], toppin(o), 42, .07, .35)
    # เสื้อเชิ้ตแขนสั้น / แขนยาว: เก็บชายในกางเกง
    if want('shirtS'):
        o = shell(man, ['chest', 'belly', 'armL', 'armR'], 'shirtS', .003, 24, [((0, 0, waist - .02), (0, 0, -1))] + sleeve(.72) + [((0, -.05, neck + .02), (0, -.45, 1))], lambda c: (.009 + .013 * arm(c) + .01 * sstep(-c[:, 2], -(sh - .02), -(waist + .06))) * tuck(c)); c = co(o); G['shirtS'] = cloth(o, man, np.maximum(toppin(o), ramp(-c[:, 2], -(waist + .012), -(waist - .004))), 40, .08, .4)
    if want('shirtL'):
        o = shell(man, ['chest', 'belly', 'armL', 'armR', 'foreL', 'foreR'], 'shirtL', .003, 24, [((0, 0, waist - .02), (0, 0, -1))] + sleeve(1.93) + [((0, -.05, neck + .02), (0, -.45, 1))], lambda c: (.010 + .009 * arm(c) + .012 * sstep(-c[:, 2], -(sh - .02), -(waist + .06))) * tuck(c)); c = co(o); cuff = np.zeros(len(c))
        for s in 'LR': d = J['hand' + s] - J['fore' + s]; u = np.where(np.sign(c[:, 0]) == np.sign(J['hand' + s][0]), (c - J['fore' + s]) @ d / (d @ d), -9); e = u.max(); cuff = np.maximum(cuff, ramp(u, e - .12, e - .06))
        G['shirtL'] = cloth(o, man, np.maximum.reduce([toppin(o), ramp(-c[:, 2], -(waist + .012), -(waist - .004)), cuff]), 42, .09, .4)
    # กระโปรง / ผ้าถุง: ม้วนผ้าเป็นหลอดรอบสะโพกแล้วปล่อยให้ทิ้งตัว
    cb = co(man)[vreg(man, 'belly', 'pelvis', 'thighL', 'thighR', 'shinL', 'shinR')]
    def tube(name, hem, flare, slack, bend):
        n, m = 48, 28; Z = np.linspace(waist + .012, hem, m); V = silhouette(cb, Z, .009); hz = int(np.argmax(V[:, 0] * (Z > .7))); t = ramp(-Z, -Z[hz], -hem); low = np.arange(m) > hz
        rx = np.where(low, np.maximum.accumulate(np.maximum(V[hz, 0] * (1 + flare * t), V[:, 0] + .006)), V[:, 0]); ry = np.where(low, np.maximum(V[hz, 1] * (1 + flare * .7 * t), V[:, 1]), V[:, 1]); yc = np.where(low, V[hz, 2], V[:, 2]); a = np.arange(n)
        for i in range(m): # ขยายวงให้คลุมขาทั้งสองข้างแน่ ๆ
            q = cb[np.abs(cb[:, 2] - Z[i]) < .03]; k = np.hypot(q[:, 0] / rx[i], (q[:, 1] - yc[i]) / ry[i]).max() * 1.05
            if low[i] and k > 1: rx[i] *= k; ry[i] *= k
        rx = np.where(low, np.maximum.accumulate(rx), rx); ry = np.where(low, np.maximum.accumulate(ry), ry); a = np.arange(n) / n * 2 * np.pi + np.pi / 2
        P = np.array([[rx[i] * np.cos(a), yc[i] + ry[i] * np.sin(a), np.full(n, Z[i])] for i in range(m)]).transpose(0, 2, 1).reshape(-1, 3); F = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(m - 1) for j in range(n)]
        uv = [((j if (j or not w) else n) / n, 1 - i / (m - 1)) for i in range(m - 1) for j in range(n) for (i, j, w) in ((i, j, 0), (i + 1, j, 0), (i + 1, (j + 1) % n, 1), (i, (j + 1) % n, 1))]
        o = make(name, P, F, uv); skirt_weights(o, kz); pushout(o, man, .006); c = co(o); return cloth(o, man, ramp(c[:, 2], waist - .03, waist), 45, slack, bend, sub=1)
    if want('skirt'): G['skirt'] = tube('skirt', kz + .02, .06, .05, .6)
    if want('sarong'): G['sarong'] = tube('sarong', .13, .1, .06, .5)
    # ชุดคนไข้: เสื้อต่อชายยาวถึงเข่า
    if want('gown'):
        o = shell(man, ['chest', 'belly', 'armL', 'armR'], 'gown', .014, 26, [((0, 0, waist + .03), (0, 0, -1))] + sleeve(.85) + [((0, -.05, neck + .005), (0, -.5, 1))], lambda c: .016 * arm(c) + .02 * ramp(-c[:, 2], -(sh - .05), -(waist + .03)))
        bm = bmesh.new(); bm.from_mesh(o.data); E = [e for e in bm.edges if e.is_boundary and max(v.co.z for v in e.verts) < waist + .06 and max(abs(v.co.x) for v in e.verts) < .22]; hem = kz + .04; n = 17; z0 = waist + .03; Z = np.linspace(z0, hem, n + 1)[1:]; V = silhouette(cb, Z, .022); V[:, 0] = np.maximum.accumulate(V[:, 0]); V[:, 1] = np.maximum.accumulate(V[:, 1])
        for k in range(n):
            r = bmesh.ops.extrude_edge_only(bm, edges=E)['geom']; E = [e for e in r if isinstance(e, bmesh.types.BMEdge)]
            for v in [v for v in r if isinstance(v, bmesh.types.BMVert)]:
                q = math.hypot(v.co.x / V[k, 0], (v.co.y - V[k, 2]) / V[k, 1]); g = max(1., 1 / max(q, 1e-3)) ; v.co.x *= g; v.co.y = V[k, 2] + (v.co.y - V[k, 2]) * g; v.co.z = Z[k]
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); c = co(o); skirt_weights(o, kz, c[:, 2] < z0 - .005); pushout(o, man, .008); G['gown'] = cloth(o, man, toppin(o, .02), 45, .06, .4)
    return G, man

if __name__ == '__main__':
    import time, pickle; t = time.time(); arg = sys.argv[sys.argv.index('--') + 1:]; sex, only = arg[0], arg[1:]; path = f'{TMP}/{sex}_1.blend'
    if only: # ทำใหม่เฉพาะชิ้นที่ระบุ
        bpy.ops.wm.open_mainfile(filepath=path); D = bpy.data.objects; body = D[sex + '_lo']; J = pickle.load(open(f'{TMP}/{sex}_J.pkl', 'rb')); keep = {'tee': 'pants'}; old = {n: D[n] for n in ('pants',) if n in D and n not in only}; delete(*[D[n] for n in only + ['man'] if n in D])
        G, man = garments(body, J, sex, only, old)
    else:
        reset(); body, hi, eyes = load(sex); J = joints(body); arm, bones = rig(body, J, 'rig_' + sex); G, man = garments(body, J, sex)
        pickle.dump(J, open(f'{TMP}/{sex}_J.pkl', 'wb'))
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=False); print('ขั้น 1 เสร็จ', sex, {k: len(v.data.polygons) for k, v in G.items()}, round(time.time() - t), 'วิ')
