"""รวมคน ซอมบี้พิเศษ และผี เป็นไฟล์งานเปิดแก้ได้ art/creatures.blend พร้อมท่าทางเดียวกับในเกม

  ต้องมีไฟล์ขั้นกลางจาก bake.py, creatures.py, ghosts.py และ cast.json จาก cast.ts อยู่ใน $ART_TMP ก่อน
  blender -b --factory-startup -P art/cast.py"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np; from mathutils import Matrix, Vector
from common import *
from bake import CLOTH, ACC

TMP = os.environ['ART_TMP']; BLEND = os.path.join(ROOT, 'art', 'creatures.blend'); D = json.load(open(os.path.join(TMP, 'cast.json')))
SKIN = ['head', 'arms', 'hands', 'legs', 'shins', 'feet', 'bare', 'headz']; SLOT = dict(top=1, bottom=2, skirt=2, hair=3, shoe=4, hat=5, gear=6, bag=7); SPECIAL = [n for n in D['bones'] if n not in ('man', 'woman')]
G2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); B2G = G2B.inverted(); b3 = lambda o: (o[0], -o[2], o[1])

def coll(name, parent=None): c = bpy.data.collections.new(name); (parent or bpy.context.scene.collection).children.link(c); return c
def into(o, c): [q.objects.unlink(o) for q in list(o.users_collection)]; c.objects.link(o); return o

def take(path, names):
    """ยกวัตถุจากไฟล์ขั้นกลาง ฝังตำแหน่งลงในเมช แล้วปลดจากโครงเดิม"""
    with bpy.data.libraries.load(path) as (a, b): b.objects = [n for n in names if n in a.objects]
    got = {}
    for n, o in zip([n for n in names], b.objects):
        if o is None: continue
        bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    for o in b.objects:
        o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix(); o.modifiers.clear(); o.hide_viewport = o.hide_render = False; o.data.materials.clear(); o.data.materials.append(None)
        for at in ('reg', 'slot'):
            if at in o.data.attributes: o.data.attributes.remove(o.data.attributes[at])
        o.data.name = o.name; got[o.name.split('.')[0]] = o; bpy.context.scene.collection.objects.unlink(o)
    return got

IMG = {}; MAT = {}
def image(name):
    if name not in IMG: im = bpy.data.images.load(os.path.join(OUT, name + '.webp')); im.colorspace_settings.name = 'sRGB'; im.name = name + '.webp'; im.pack(); IMG[name] = im
    return IMG[name]
def lin(h): return [((c / 255 + .055) / 1.055) ** 2.4 if c / 255 > .04045 else c / 255 / 12.92 for c in ((h >> 16) & 255, (h >> 8) & 255, h & 255)]
def mat(sheet, tint=None, glow=0.):
    """ครึ่งซ้ายของภาพคือสี ครึ่งขวาบอกว่าตรงไหนย้อมสีได้ (หรือเรืองแสงในกรณีผี)"""
    key = (sheet, tint, glow)
    if key in MAT: return MAT[key]
    m = bpy.data.materials.new(sheet + (f' #{tint:06x}' if tint is not None else '')); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; p = N['Principled BSDF']; p.inputs['Roughness'].default_value = .78; p.inputs['Specular IOR Level'].default_value = .25
    uv = N.new('ShaderNodeUVMap'); tex = []
    for i in (0, 1): mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, 1, 1); mp.inputs['Location'].default_value = (.5 * i, 0, 0); im = N.new('ShaderNodeTexImage'); im.image = image(sheet); L.new(uv.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], im.inputs[0]); mp.location = (-900, -300 * i); im.location = (-650, -300 * i); tex.append(im)
    uv.location = (-1100, 0); out = tex[0].outputs[0]
    if tint is not None or glow:
        g = N.new('ShaderNodeGamma'); g.inputs[1].default_value = .4545; g.location = (-380, -300); L.new(tex[1].outputs[0], g.inputs[0])
        if tint is not None: x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.location = (-200, 0); x.inputs['B'].default_value = (*[min(1, c * 1.14) for c in lin(tint)], 1); L.new(g.outputs[0], x.inputs['Factor']); L.new(out, x.inputs['A']); out = x.outputs['Result']
        if glow: s = N.new('ShaderNodeMath'); s.operation = 'MULTIPLY_ADD'; s.inputs[1].default_value = -glow; s.inputs[2].default_value = glow; s.location = (-200, -300); L.new(g.outputs[0], s.inputs[0]); L.new(s.outputs[0], p.inputs['Emission Strength']); L.new(tex[0].outputs[0], p.inputs['Emission Color'])
    L.new(out, p.inputs['Base Color']); MAT[key] = m; return m

def rig(name):
    B = D['bones'][name]; o = armature('โครง ' + name, [(b['n'], b['p'], b3(b['o'])) for b in B]); bpy.context.scene.collection.objects.unlink(o)
    for b in o.pose.bones: b.rotation_mode = 'QUATERNION'
    o.data.display_type = 'STICK'; return o
def bake_clips(name, arm):
    """ท่าทางจากโค้ดเกม: เมทริกซ์เทียบท่าปั้น -> การหมุนของกระดูกแต่ละชิ้นเทียบกับกระดูกแม่"""
    B = D['bones'][name]; R = [arm.data.bones[b['n']].matrix_local.copy() for b in B]; Ri = [r.inverted() for r in R]; n = 0
    for c in D['clips']:
        if c['rig'] != name: continue
        F = len(c['f']); Q = np.zeros((16, F, 4)); T = np.zeros((F, 3))
        for f, row in enumerate(c['f']):
            S = [G2B @ Matrix((row[k * 12:k * 12 + 4], row[k * 12 + 4:k * 12 + 8], row[k * 12 + 8:k * 12 + 12], (0, 0, 0, 1))) @ B2G for k in range(16)]
            for k, b in enumerate(B):
                m = Ri[k] @ (S[b['p']].inverted() @ S[k] if b['p'] >= 0 else S[k]) @ R[k]; q = m.to_quaternion(); q.normalize(); q = np.array(q)
                if f and q @ Q[k, f - 1] < 0: q = -q
                Q[k, f] = q
                if b['p'] < 0: T[f] = m.to_translation()
        a = bpy.data.actions.new(c['n']); a.use_fake_user = True; a.use_frame_range = True; a.frame_start, a.frame_end = 1, 1 + (F - 1) * 2; a.use_cyclic = c['loop']; X = 1 + np.arange(F) * 2.
        def curve(path, i, v):
            still = np.ptp(v) < 1e-5; x, y = (X[:1], v[:1]) if still else (X, v); fc = a.fcurves.new(path, index=i); fc.keyframe_points.add(len(x)); fc.keyframe_points.foreach_set('co', np.c_[x, y].ravel()); fc.keyframe_points.foreach_set('interpolation', [1] * len(x)); fc.update()
            if c['loop'] and not still: fc.modifiers.new('CYCLES')
        for k, b in enumerate(B): [curve(f'pose.bones["{b["n"]}"].rotation_quaternion', i, Q[k, :, i]) for i in range(4)]
        [curve('pose.bones["hips"].location', i, T[:, i]) for i in range(3)]; n += 1
    return n
def play(o, clip):
    o.animation_data_create(); a = bpy.data.actions[clip]; o.animation_data.action = a
    if hasattr(a, 'slots') and a.slots: o.animation_data.action_slot = a.slots[0]

def wear(o, arm, m, c, name):
    q = o.copy(); q.name = name; into(q, c) if q.users_collection else c.objects.link(q); q.parent = arm; q.matrix_local = Matrix(); v = q.modifiers.new('โครงกระดูก', 'ARMATURE'); v.object = arm; q.material_slots[0].link = 'OBJECT'; q.material_slots[0].material = m; return q
def under_hat(o, h):
    """ผมที่อยู่ใต้หมวกหุบลง เหมือนที่เกมทำบนการ์ดจอ"""
    o = o.copy(); o.data = o.data.copy(); V = co(o); k = np.maximum(0, V[:, 2] - h); s = np.maximum(.5, 1 - k * 2.6)[:, None]; m = k > 0; V[m, :2] = [0, -.047] + (V[m, :2] - [0, -.047]) * s[m]; V[m, 2] = h + k[m] * .5; set_co(o, V); return o

def main():
    reset(); sc = bpy.context.scene; RIG = {n: rig(n) for n in D['bones']}; n = sum(bake_clips(k, o) for k, o in RIG.items()); print('ท่าทาง', n)
    slot = {p: SLOT.get(v[2], SLOT.get(t)) for t, tab in (('cloth', CLOTH), ('acc', ACC)) for p, v in tab.items()}; sheet = {**{p: 'cloth' for p in CLOTH}, **{p: 'acc' for p in ACC}}; P = {}
    for s, name in (('m', 'man'), ('f', 'woman')):
        w = [p for p in (*CLOTH, *ACC)]; low = [(p, 0, p + ('0' if p in ('head', 'headz') else '')) for p in SKIN] + [(p, 1, p + '1') for p in SKIN] + [(p, 0, p + '0') for p in w] + [(p, 1, p + '0_1') for p in w]; got = take(f'{TMP}/{s}_3.blend', [q[2] for q in low]); P[name] = {(p, l): got[o] for p, l, o in low if o in got}
    for k in SPECIAL: got = take(f'{TMP}/sp_{k}.blend', [k + '0', k + '1']); P[k] = {('body', 0): got[k + '0'], ('body', 1): got[k + '1']}
    # ── ตัวละครบนฉาก: แถวหน้าผู้รอดชีวิต แถวหลังซอมบี้และผี ──
    front, back, far = coll('ผู้รอดชีวิต'), coll('ซอมบี้และผี'), coll('รุ่นไกล (LOD1)'); nf = nb = 0
    for c in D['cast']:
        z = c['n'].startswith('ซอมบี้') or c['m'] in SPECIAL; g = coll(c['n'], back if z else front); a = RIG[c['m']].copy(); a.name = c['n']; g.objects.link(a); a.scale = [c['scale']] * 3; a.show_in_front = True
        a.location = (-5.45 + nb * 1.33 + (.3 if c['m'] == 'pret' else 0), 2.5, 0) if z else (-3.95 + nf * 1.1, 0, 0); a.rotation_euler = (0, 0, -.12 if not z else .1); nb += z; nf += not z; play(a, c['clip']); S = 'm' if c['m'] == 'man' else 'f'; head = b3(D['bones'][c['m']][2]['o'])[2]; used = {}; tag = f'{nf + nb:02d}'             # ชื่อใน Blender ยาวได้ 63 ไบต์ อักษรไทยกินตัวละ 3
        for p in c['parts']:
            o = P[c['m']].get((p, 0))
            if o is None: print('ไม่มีชิ้น', c['n'], p); continue
            if p == 'body': m = mat(c['m'], glow={'krasue': 1.6, 'pret': 1.2}.get(c['m'], 0.))
            else: m = mat(f'{S}_' + (sheet.get(p) or ('skinz' if c['n'].startswith('ซอมบี้') else 'skin')), c['pal'][slot.get(p, 0)])
            used[p] = m; wear(under_hat(o, head + .098) if c['hat'] and p.startswith('hair') else o, a, m, g, f'{tag} {p}')
        lg = coll(c['n'] + ' LOD1', far)
        for p in c['parts']:
            o = P[c['m']].get((p, 1))
            if o is not None: wear(under_hat(o, head + .098) if c['hat'] and p.startswith('hair') else o, a, used[p], lg, f'{tag} {p} LOD1')
    far.hide_viewport = far.hide_render = True
    # ── ตู้เสื้อผ้า: ทุกชิ้นที่เลือกใส่ได้ วางเรียงด้านหลัง ──
    closet = coll('ตู้เสื้อผ้า')
    for r, name in enumerate(('man', 'woman')):
        for i, p in enumerate([p for p in (*CLOTH, *ACC) if (p, 0) in P[name]]): o = P[name][(p, 0)].copy(); o.name = f'{"ชาย" if name == "man" else "หญิง"} {p}'; closet.objects.link(o); o.location = (-7.6 + i * .56, 6.5 + r * 1.6, 0); o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = mat(f'{"mf"[r]}_{sheet[p]}', (0xffffff, 0xb8473a, 0x3a5a8a, 0x2a1c14, 0x5a3c22, 0xf0c23a, 0xc8d838, 0x4a5a34)[slot[p]])
    closet.hide_render = True; stage = coll('ฉากโชว์'); f = into(make('พื้น', [(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [(0, 1, 2, 3)]), stage); setmat(f, view_mat('พื้น', base=(.24, .22, .19), rough=.95))
    for n_, e, sz, d, c in (('แดด', 3.4, .06, (.6, -.8, 1.1), (1, .95, .87)), ('ฟ้า', .8, 1.2, (-1, -.2, .7), (.72, .84, 1))): l = bpy.data.lights.new(n_, 'SUN'); l.energy, l.angle, l.color = e, sz, c; o = bpy.data.objects.new(n_, l); stage.objects.link(o); o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler()
    cam = bpy.data.objects.new('กล้อง', bpy.data.cameras.new('กล้อง')); stage.objects.link(cam); t = Vector((0, 1.2, 1.3)); d = Vector((.03, -1, .17)).normalized(); cam.data.angle = .60; cam.location = t + d * 19; cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); sc.camera = cam
    w = sc.world = bpy.data.worlds.new('ท้องฟ้า'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .64, .74, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55; sc.render.fps = 30; sc.frame_start, sc.frame_end = 1, 120; cycles(40).cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 1920, 760; sc.frame_set(11)
    for s in bpy.data.screens:
        for a in s.areas:
            if a.type == 'VIEW_3D': a.spaces[0].shading.type = 'MATERIAL'
    bpy.context.view_layer.update(); bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True); print('[ไฟล์งาน]', BLEND, f'{os.path.getsize(BLEND) / 1e6:.1f} MB', len(bpy.data.actions), 'ท่า', len(bpy.data.objects), 'ชิ้น')
    sc.render.filepath = os.path.join(TMP, 'cast.png'); bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    try: main()
    except Exception: import traceback; traceback.print_exc(); sys.exit(1)
