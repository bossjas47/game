"""เครื่องมือกลางสำหรับปั้น เบค และส่งออกสิ่งมีชีวิตจาก Blender เข้าเกม

แกนใน Blender: หันหน้าไป -Y, ขึ้นคือ +Z, ซ้ายของตัวละครคือ +X (หน่วยเมตร)
แกนในเกม:      หันหน้าไป +z, ขึ้นคือ +y  =>  เกม = (x, z, -y)
"""
import bpy, json, math, os
import numpy as np
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'models')
TMP = os.environ.get('ART_TMP', os.path.join(ROOT, 'art', 'tmp'))
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)


# ───────────── เมช <-> numpy ─────────────
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def link(o, coll=None):
    (coll or bpy.context.scene.collection).objects.link(o); return o

def make(name, verts, faces, uv=None, smooth=True):
    """verts Nx3, faces list/array ของดัชนี, uv ต่อ loop (Lx2)"""
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(int(i) for i in f) for f in faces]); me.update()
    if uv is not None:
        l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    return link(bpy.data.objects.new(name, me))

def co(o):
    a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def set_co(o, a):
    o.data.vertices.foreach_set('co', np.asarray(a, np.float32).ravel()); o.data.update()
def vn(o):
    a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertex_normals.foreach_get('vector', a); return a.reshape(-1, 3)
def edges(o):
    a = np.empty(len(o.data.edges) * 2, np.int32); o.data.edges.foreach_get('vertices', a); return a.reshape(-1, 2)
def faces(o):
    return [tuple(p.vertices) for p in o.data.polygons]

def active(o, *also):
    bpy.ops.object.select_all(action='DESELECT')
    for x in also: x.select_set(True)
    o.select_set(True); bpy.context.view_layer.objects.active = o

def apply(o):
    """ใช้ modifier ทั้งหมดให้เป็นเมชจริง"""
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = o.data; o.modifiers.clear(); o.data = me; me.name = o.name
    if old.users == 0: bpy.data.meshes.remove(old)
    return o

def dup(o, name):
    n = o.copy(); n.data = o.data.copy(); n.name = name; n.data.name = name; return link(n)

def delete(*os_):
    for o in os_: bpy.data.objects.remove(o, do_unlink=True)

def join(objs, name):
    active(objs[0], *objs[1:]); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o

def smooth(o, it=5, f=.5, mask=None):
    """เกลี่ยผิว (Laplacian) mask 0-1 ต่อจุด"""
    c = co(o).astype(np.float64); e = edges(o); n = len(c); deg = np.bincount(e.ravel(), minlength=n).clip(1)[:, None]
    for _ in range(it):
        s = np.zeros_like(c); np.add.at(s, e[:, 0], c[e[:, 1]]); np.add.at(s, e[:, 1], c[e[:, 0]]); d = (s / deg - c) * f
        c += d if mask is None else d * mask[:, None]
    set_co(o, c); return o

def subdiv(o, lv=1, simple=False):
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = lv; m.subdivision_type = 'SIMPLE' if simple else 'CATMULL_CLARK'; return apply(o)

def decimate(o, tris, sym=False):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; m.use_symmetry = sym; m.symmetry_axis = 'X'; apply(o)
    return o

def voxel(o, size):
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = size; m.use_smooth_shade = True; return apply(o)

def quads(o, n, sym=True):
    """จัดโพลิกอนใหม่ให้เป็นตารางสี่เหลี่ยมเรียงตามรูปทรง"""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.scale(bm, vec=(20, 20, 20), verts=bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.004); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    k = len(o.data.polygons); active(o); bpy.ops.object.quadriflow_remesh(mode='FACES', target_faces=n, use_mesh_symmetry=sym, use_preserve_sharp=False); set_co(o, co(o) / 20)
    if len(o.data.polygons) >= k: print('! quadriflow ไม่ทำงาน ใช้ decimate แทน'); decimate(o, n * 2, sym)
    return shade(o)

def shade(o, smooth_=True):
    o.data.polygons.foreach_set('use_smooth', np.full(len(o.data.polygons), smooth_)); o.data.update(); return o


# ───────────── ปั้นด้วยสนามระยะ (SDF) ─────────────
def smin(a, b, k):
    """รวมผิวสองก้อนแบบเนื้อเดียวกัน k = ความนุ่มของรอยต่อ (เมตร)"""
    if k <= 0: return np.minimum(a, b)
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)

class Sculpt:
    """เนื้อดินสำหรับปั้น: เติม (add) เฉือน (cut) แล้วแปลงเป็นเมช"""
    def __init__(s, lo, hi, step):
        s.lo = np.array(lo, float); s.step = step; s.n = np.ceil((np.array(hi) - s.lo) / step).astype(int) + 1
        ax = [s.lo[i] + np.arange(s.n[i]) * step for i in range(3)]; s.X, s.Y, s.Z = [a.astype(np.float32) for a in np.meshgrid(*ax, indexing='ij')]; s.d = np.full(s.n, 9., np.float32)
    # รูปทรงพื้นฐาน
    def ell(s, c, r, rot=(0, 0, 0)):
        x, y, z = s.X - c[0], s.Y - c[1], s.Z - c[2]
        if any(rot):
            from mathutils import Euler
            m = np.array(Euler(rot).to_matrix()).T; x, y, z = [m[i][0] * x + m[i][1] * y + m[i][2] * z for i in range(3)]
        r = np.maximum(r, 1e-4); k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2)
        return np.where(k1 > 1e-6, k0 * (k0 - 1) / np.maximum(k1, 1e-6), -min(r)).astype(np.float32)
    def cone(s, a, b, ra, rb):
        """แคปซูลปลายรัศมีต่างกัน"""
        a, b = np.array(a, float), np.array(b, float); ba = b - a; L = max(1e-9, ba @ ba); px, py, pz = s.X - a[0], s.Y - a[1], s.Z - a[2]
        h = np.clip((px * ba[0] + py * ba[1] + pz * ba[2]) / L, 0, 1); return (np.sqrt((px - ba[0] * h) ** 2 + (py - ba[1] * h) ** 2 + (pz - ba[2] * h) ** 2) - (ra + (rb - ra) * h)).astype(np.float32)
    def tube(s, pts, k=.0):
        """ท่อโค้ง pts = [(x,y,z,r),...]"""
        d = None
        for p, q in zip(pts[:-1], pts[1:]):
            e = s.cone(p[:3], q[:3], p[3], q[3]); d = e if d is None else smin(d, e, k)
        return d
    # การปั้น
    def add(s, d, k=.02): s.d = smin(s.d, d, k); return s
    def cut(s, d, k=.01): s.d = smax(s.d, -d, k); return s
    def both(s, fn, k=.02, cut=False):
        """ทำสองข้างซ้ายขวา fn(sx) คืนระยะ"""
        for sx in (1, -1): (s.cut if cut else s.add)(fn(sx), k)
        return s
    def mesh(s, name, iso=0.):
        import openvdb as vdb
        g = vdb.FloatGrid(9.); g.copyFromArray(s.d, tolerance=0.); p, q = g.convertToQuads(iso)
        return make(name, p * s.step + s.lo, q)


# ───────────── วัสดุและการเบค ─────────────
def attr(o, name, val):
    """ใส่สีต่อจุด (Nx3 หรือ Nx4) เป็น color attribute"""
    v = np.asarray(val, np.float32); v = np.c_[v, np.ones(len(v), np.float32)] if v.shape[1] == 3 else v
    a = o.data.color_attributes.get(name) or o.data.color_attributes.new(name, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', v.ravel()); return a

def mat_color(name, col='Col'):
    """วัสดุเรืองแสงจากสีต่อจุด ใช้ตอนเบคสี"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = col
    e = t.nodes.new('ShaderNodeEmission'); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(a.outputs['Color'], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0]); return m

def setmat(o, m):
    o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), np.int32))

def cycles(samples=16):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = False; s.cycles.use_adaptive_sampling = False; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; return s

def bake(low, highs, size, kind, img=None, cage=.02, samples=1, margin=6, clear=True):
    """เบคจากเมชละเอียดลงเมชเกม kind: 'n' นอร์มัลแกนเกม, 'c' สี, 'ao' เงาซอก  คืน array HxWx3 (0-1)"""
    s = cycles(samples)
    if img is None: img = bpy.data.images.new('bake_' + kind, size, size, alpha=False, float_buffer=True); img.colorspace_settings.name = 'Non-Color'
    m = bpy.data.materials.new('bake'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n; setmat(low, m)
    b = s.render.bake; b.use_selected_to_active = bool(highs); b.cage_extrusion = cage; b.max_ray_distance = cage * 2.5; b.margin = margin; b.use_clear = clear; b.margin_type = 'EXTEND'
    hidden = [o for o in bpy.data.objects if o.type == 'MESH' and o is not low and o not in highs and not o.hide_render]
    for o in hidden: o.hide_render = True
    active(low, *highs)
    if kind == 'n': bpy.ops.object.bake(type='NORMAL', normal_space='OBJECT', normal_r='POS_X', normal_g='POS_Z', normal_b='NEG_Y')
    elif kind == 'ao':
        if not s.world: s.world = bpy.data.worlds.new('w')
        bpy.ops.object.bake(type='AO')
    else: bpy.ops.object.bake(type='EMIT')
    for o in hidden: o.hide_render = False
    return img

def pixels(img):
    w, h = img.size; a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(h, w, 4)[:, :, :3]

def save_img(path, a, q=88, srgb=False):
    """a: HxWx3 0-1 (แถวแรกคือล่างสุดแบบ Blender) บันทึกเป็น webp/png"""
    a = np.clip(a, 0, 1)
    if srgb: a = np.where(a <= .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-6), 1 / 2.4) - .055)
    h, w = a.shape[:2]; im = bpy.data.images.new('save', w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([a, np.ones((h, w))]).astype(np.float32).ravel())
    im.file_format = 'PNG' if path.endswith('.png') else 'WEBP'; im.filepath_raw = path; im.save(quality=q); bpy.data.images.remove(im)


# ───────────── ส่งออกเข้าเกม ─────────────
def weights(o, names):
    """คืน (ดัชนีกระดูก 2 ตัวแรก, น้ำหนักตัวที่สอง 0-1) ต่อจุด"""
    gi = {g.index: names.index(g.name) for g in o.vertex_groups if g.name in names}; W = np.zeros((len(o.data.vertices), len(names)), np.float32)
    for v in o.data.vertices:
        for g in v.groups:
            if g.group in gi: W[v.index, gi[g.group]] += g.weight
    a = W.argsort(1)[:, ::-1][:, :2]; r = np.arange(len(W)); w0, w1 = W[r, a[:, 0]], W[r, a[:, 1]]; assert (w0 > 0).all(), f'{o.name}: มีจุดไม่มีกระดูก {(w0 <= 0).sum()}'
    return a, w1 / (w0 + w1)

def export(name, parts, bones, meta=None):
    """parts = [(ชื่อ, [LOD0, LOD1...], slot)] bones = [(ชื่อ, ดัชนีแม่, (x,y,z) แกน Blender)]
    ไฟล์ .bin: ตำแหน่ง u16x4 | นอร์มัล i8x4 | uv u16x2 | กระดูก u8x4 (b0,b1,น้ำหนัก b1,ช่องสี) | ดัชนี u16"""
    names = [b[0] for b in bones]; P, N, T, B, I, info = [], [], [], [], [], []; base = 0; ni = 0
    for pn, lods, slot in parts:
        ranges = []
        for o in lods:
            me = o.data; me.calc_loop_triangles(); L = len(me.loops); vi = np.empty(L, np.int32); me.loops.foreach_get('vertex_index', vi); nr = np.empty(L * 3, np.float32); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3)
            uv = np.zeros(L * 2, np.float32)
            if me.uv_layers: me.uv_layers.active.data.foreach_get('uv', uv)
            uv = uv.reshape(-1, 2); nq = np.round(nr * 127).astype(np.int32); uq = np.round(np.clip(uv, 0, 1) * 65535).astype(np.int32); sl = np.full(L, slot, np.int32)
            at = me.attributes.get('slot')
            if at:
                fs = np.empty(len(me.polygons), np.int32); at.data.foreach_get('value', fs); ls = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', ls); sl = np.repeat(fs, ls)
            key = np.c_[vi, nq // 6, uq, sl]; _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); c = (np.array(o.matrix_world) @ np.c_[co(o), np.ones(len(me.vertices))].T).T[:, :3]
            b, w1 = weights(o, names); v = vi[first]; P.append(c[v]); N.append(nr[first]); T.append(uq[first]); B.append(np.c_[b[v], np.round(w1[v] * 255), sl[first]])
            t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', t); I.append(inv[t] + base); ranges.append([ni, len(t)]); ni += len(t); base += len(first)
        info.append({'n': pn, 'lod': ranges})
    G = lambda a: np.c_[a[:, 0], a[:, 2], -a[:, 1]]
    p = G(np.concatenate(P)); n = G(np.concatenate(N)); t = np.concatenate(T); b = np.concatenate(B); i = np.concatenate(I); lo, hi = p.min(0), p.max(0); V = len(p); assert V < 65536, f'{name}: {V} จุด มากเกิน 65535'
    pq = np.c_[np.round((p - lo) / (hi - lo) * 65535), np.zeros(V)].astype('<u2'); nq = np.c_[np.round(n / np.maximum(1e-6, np.linalg.norm(n, axis=1))[:, None] * 127), np.zeros(V)].astype('i1')
    with open(os.path.join(OUT, name + '.bin'), 'wb') as f:
        for a in (pq, nq, t.astype('<u2'), b.astype('u1'), i.astype('<u2')): f.write(a.tobytes())
    js = {'name': name, 'verts': V, 'indices': int(len(i)), 'min': lo.round(5).tolist(), 'max': hi.round(5).tolist(), 'bones': [{'n': q[0], 'p': q[1], 'o': [round(float(q[2][0]), 4), round(float(q[2][2]), 4), round(-float(q[2][1]), 4)]} for q in bones], 'parts': info, **(meta or {})}
    json.dump(js, open(os.path.join(OUT, name + '.json'), 'w'), ensure_ascii=False, separators=(',', ':')); print(f'[ส่งออก] {name}: {V} จุด', {q["n"]: q["lod"][0][1] // 3 for q in info})


def armature(name, bones, tails=None):
    """สร้างโครงกระดูกจากรายการเดียวกับ export: bones = [(ชื่อ, แม่, (x,y,z))] tails = {ชื่อ: (x,y,z)}"""
    a = bpy.data.armatures.new(name); o = link(bpy.data.objects.new(name, a)); active(o); bpy.ops.object.mode_set(mode='EDIT'); eb = []
    for n, p, c in bones:
        b = a.edit_bones.new(n); b.head = c; kids = [q[2] for q in bones if q[1] >= 0 and bones[q[1]][0] == n]; t = (tails or {}).get(n) or (kids[0] if kids else (c[0], c[1], c[2] + .05)); b.tail = t if (Vector(t) - Vector(c)).length > .004 else (c[0], c[1], c[2] + .02); b.parent = eb[p] if p >= 0 else None; eb.append(b)
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in o.pose.bones: b.rotation_mode = 'XYZ'
    return o

def autoweight(o, arm):
    """ให้ Blender คำนวณน้ำหนักกระดูก แล้วเก็บไว้แค่ 2 กระดูกต่อจุด"""
    active(arm, o); bpy.context.view_layer.objects.active = arm; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); active(o); bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=2); bpy.ops.object.vertex_group_normalize_all(lock_active=False); return o

def export_anim(name, arm, clips, fps=30):
    """เบคแอ็กชันทุกเฟรมลง <name>_a.bin และเพิ่มรายการ clips ใน <name>.json
    clips = [(ชื่อในเกม, action, เฟรมแรก, เฟรมสุดท้าย, วนซ้ำ, ความเร็วเดินที่ท่านี้พอดี m/s)]
    ต่อเฟรม: เลื่อนตัวรากจากท่าพัก 3 x i16 (หน่วย 1/4000 ม.) แล้วตามด้วยควอเทอร์เนียน xyzw ของทุกกระดูก i16 (หมุนเทียบแม่ แกนเกม)"""
    path = os.path.join(OUT, name + '.json'); js = json.load(open(path)); names = [b['n'] for b in js['bones']]; par = [b['p'] for b in js['bones']]; out, info = [], []; off = 0; sc = bpy.context.scene
    if not arm.animation_data: arm.animation_data_create()
    for cn, act, f0, f1, loop, spd in clips:
        arm.animation_data.action = act
        if hasattr(arm.animation_data, 'action_slot') and act.slots and arm.animation_data.action_slot is None: arm.animation_data.action_slot = act.slots[0]
        for f in range(f0, f1 + 1):
            sc.frame_set(f); A = []; row = []
            for n in names:
                pb = arm.pose.bones[n]; A.append((pb.matrix @ pb.bone.matrix_local.inverted()).to_3x3().normalized())
            r = arm.pose.bones[names[0]]; d = r.matrix.translation - r.bone.matrix_local.translation; row += [d.x * 4000, d.z * 4000, -d.y * 4000]
            for i, p in enumerate(par):
                q = (A[i] if p < 0 else A[p].transposed() @ A[i]).to_quaternion(); q.normalize(); row += [q.x * 32767, q.z * 32767, -q.y * 32767, q.w * 32767]
            out.append(np.clip(np.round(row), -32767, 32767))
        n = f1 - f0 + 1; info.append({'n': cn, 'o': off, 'f': n, 'fps': fps, 'loop': int(loop), 'spd': spd}); off += n
    np.array(out).astype('<i2').tofile(os.path.join(OUT, name + '_a.bin')); js['clips'] = info; json.dump(js, open(path, 'w'), ensure_ascii=False, separators=(',', ':')); print('[ท่าทาง]', name, [(c['n'], c['f']) for c in info])


# ───────────── ถ่ายภาพตรวจงาน ─────────────
def shot(path, target=(0, 0, .9), dist=4., yaw=.5, pitch=.25, fov=.6, size=(700, 700), samples=24, floor=True, bg=(.32, .34, .37)):
    """เรนเดอร์ภาพตรวจงานด้วย Cycles; yaw 0 = มองจากด้านหน้า"""
    s = cycles(samples); s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = size; s.render.resolution_percentage = 100; tmp = []
    if not s.world: s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (*bg, 1); s.world.node_tree.nodes['Background'].inputs[1].default_value = .9
    t = Vector(target); d = Vector((math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch))); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); link(cam); tmp.append(cam); cam.data.angle = fov; cam.location = t + d * dist; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); s.camera = cam
    for e, sz, dr, c in ((3.2, .3, (.7, -.8, 1.1), (1, .95, .88)), (1.1, 1., (-1., -.3, .5), (.7, .82, 1)), (2., .5, (.1, 1., .7), (1, .9, .8))):
        l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.angle = sz; l.color = c; o = bpy.data.objects.new('l', l); link(o); tmp.append(o); o.rotation_euler = Vector(dr).to_track_quat('Z', 'Y').to_euler()
    if floor:
        f = make('floor', [(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [(0, 1, 2, 3)]); m = bpy.data.materials.new('f'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.2, .2, .2, 1); f.data.materials.append(m); tmp.append(f)
    s.render.image_settings.file_format = 'PNG'; s.render.filepath = path; bpy.ops.render.render(write_still=True); delete(*tmp)

def view_mat(name, color_img=None, normal=None, col=None, rough=.7, base=(.6, .6, .6)):
    """วัสดุดูตัวอย่างใน Blender ใกล้เคียงกับในเกม"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = rough; p.inputs['Base Color'].default_value = (*base, 1)
    if color_img:
        n = t.nodes.new('ShaderNodeTexImage'); n.image = color_img; t.links.new(n.outputs[0], p.inputs['Base Color'])
    if col:
        a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = col; t.links.new(a.outputs['Color'], p.inputs['Base Color'])
    return m
