"""สร้างสัตว์ทุกตัวในเมืองจากศูนย์ ลง public/models และไฟล์งานเปิดแก้ได้ art/animals.blend

  blender -b --factory-startup -P art/animals.py                 ทุกตัว
  blender -b --factory-startup -P art/animals.py -- dog cat      เฉพาะที่ระบุ (ตัวอื่นใน animals.blend คงเดิม)
  ... -- dog part    สร้างแต่ไม่รวมไฟล์ (ใช้ตอนรันหลายตัวพร้อมกัน)      ... -- join    รวมไฟล์อย่างเดียว

ปั้นอยู่ใน animals_<ตัว>.py (ไก่ เป็ด อยู่ใน animals_fowl.py) เครื่องมือร่วมอยู่ใน animals_kit.py"""
import sys, os, importlib, shutil, traceback; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animals_kit import *

BLEND = os.path.join(ROOT, 'art', 'animals.blend')
# ชนิด: (ไฟล์ปั้น, x ตัวแรก, ระยะห่าง, y, ท่าที่โชว์ในไฟล์งานของแต่ละสี)
KINDS = {'bird': ('bird', -1.62, .34, 0., ('idle', 'eat')), 'hen': ('fowl', -.86, .42, 0., ('idle', 'eat')), 'rooster': ('fowl', .06, .48, 0., ('call', 'walk')), 'duck': ('fowl', 1.06, .46, 0., ('walk', 'idle')),
         'cat': ('cat', -1.92, .46, 1.05, ('idle', 'walk', 'sit', 'sleep')), 'dog': ('dog', .10, .58, 1.15, ('idle', 'walk', 'sit', 'sleep')), 'buffalo': ('buffalo', -.95, 1.9, 3.7, ('idle', 'walk'))}
def file_of(kind): return os.path.join(TMP, f'animal_{kind}.blend')

def image(path, color):
    im = bpy.data.images.load(path); im.colorspace_settings.name = 'sRGB' if color else 'Non-Color'; im.name = os.path.basename(path); im.pack(); return im

def tangent(m):
    """นอร์มัลแมพในเกมเป็นแกนวัตถุ (หมุนตามกระดูกในเชดเดอร์เกม) แปลงเป็นแบบแทนเจนต์ ให้แสงใน Blender ถูกเมื่อขยับท่า"""
    src = bpy.data.images.load(os.path.join(C.OUT, m.name + '_n.webp')); src.colorspace_settings.name = 'Non-Color'; mt = bpy.data.materials.new('_n'); mt.use_nodes = True; t = mt.node_tree; N = t.nodes.new; L = t.links.new; a, s, c, v, n = N('ShaderNodeTexImage'), N('ShaderNodeSeparateColor'), N('ShaderNodeCombineColor'), N('ShaderNodeMath'), N('ShaderNodeNormalMap')
    a.image = src; v.operation = 'SUBTRACT'; v.inputs[0].default_value = 1; n.space = 'OBJECT'; L(a.outputs[0], s.inputs[0]); L(s.outputs[0], c.inputs[0]); L(s.outputs[2], v.inputs[1]); L(v.outputs[0], c.inputs[1]); L(s.outputs[1], c.inputs[2]); L(c.outputs[0], n.inputs['Color']); L(n.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
    S = src.size[0]; im = bpy.data.images.new('_t', S, S, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; o = N('ShaderNodeTexImage'); o.image = im; t.nodes.active = o; setmat(m.low0, mt); m.arm.data.pose_position = 'REST'; m.low0.hide_render = False; sc = cycles(1); b = sc.render.bake; b.use_selected_to_active = False; b.margin = 6; active(m.low0)
    bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT'); p = os.path.join(TMP, m.name + '_t.webp'); save_img(p, pixels(im), 92); m.arm.data.pose_position = 'POSE'; bpy.data.images.remove(im); bpy.data.images.remove(src); bpy.data.materials.remove(mt); im = image(p, False); os.remove(p); return im

def show(m):
    """จัดตัวโชว์: หนึ่งโครงกระดูกต่อหนึ่งสี (ใช้เมช/กระดูกข้อมูลเดียวกัน) อยู่ในคอลเลกชันชื่อเดียวกับสัตว์"""
    kind = m.name; _, x0, dx, y, acts = KINDS[kind]; col = bpy.data.collections.new(kind); bpy.context.scene.collection.children.link(col); nm = tangent(m); i = 0
    while os.path.exists(p := os.path.join(C.OUT, f'{kind}_c{i}.webp')):
        mt = view_mat(f'{kind}_c{i}', image(p, True), rough=.82); t = mt.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Specular IOR Level'].default_value = .22; a, n = t.nodes.new('ShaderNodeTexImage'), t.nodes.new('ShaderNodeNormalMap'); a.image = nm; t.links.new(a.outputs[0], n.inputs['Color']); t.links.new(n.outputs[0], b.inputs['Normal'])
        for j, q in enumerate(t.nodes): q.location = (-300 * (j % 4) + 300, -320 * (j // 4))
        mt.use_fake_user = True; arm = m.arm if i == 0 else m.arm.copy(); arm.name = f'{kind}_{i}'; arm.location = (x0 + dx * i, y, 0); arm.show_in_front = True; col.objects.link(arm); arm.animation_data_create(); arm.animation_data.action = act = bpy.data.actions[f'{kind}.{acts[i % len(acts)]}']
        if hasattr(act, 'slots') and act.slots: arm.animation_data.action_slot = act.slots[0]
        for l, o in enumerate((m.low0, m.low1)[:2 if i == 0 else 1]):
            o = o if i == 0 else o.copy(); o.name = f'{kind}_{i}_lod{l}'; col.objects.link(o); o.parent = arm; o.modifiers[0].object = arm
            if not o.data.materials: o.data.materials.append(mt)
            o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = mt; o.hide_render = o.hide_viewport = l > 0
        i += 1
    for o in col.objects:
        for c in list(o.users_collection):
            if c is not col: c.objects.unlink(o)
    return col

def part(kind):
    """ปั้น เบค ส่งออก แล้วเก็บเฉพาะของที่ใช้จริงเป็นไฟล์ย่อย"""
    reset(); D = importlib.import_module('animals_' + KINDS[kind][0]); m = D.build(kind) if KINDS[kind][0] == 'fowl' else D.build(); col = show(m); bpy.data.libraries.write(file_of(kind), {col, *[a for a in bpy.data.actions if a.name.startswith(kind + '.')], *[a for a in bpy.data.materials if a.name.startswith(kind + '_c')]}, fake_user=False, compress=True); log('เสร็จ', kind)

def join_all():
    """รวมทุกตัวเป็น art/animals.blend: ตัวที่เพิ่งสร้างมาจากไฟล์ย่อย ที่เหลือยกมาจากไฟล์เดิม"""
    reset(); sc = bpy.context.scene; got = []; used = []; old = os.path.join(TMP, 'animals_old.blend')
    if os.path.exists(BLEND): shutil.copy(BLEND, old); used.append(old)             # Blender ไม่ยอมบันทึกทับไฟล์ที่กำลังดึงของอยู่ จึงดึงจากสำเนา
    for kind in KINDS:
        src = file_of(kind) if os.path.exists(file_of(kind)) else old
        if not os.path.exists(src): continue
        if src != old: used.append(src)
        with bpy.data.libraries.load(src) as (a, b): b.collections = [c for c in a.collections if c == kind]; b.actions = [c for c in a.actions if c.startswith(kind + '.')]; b.materials = [c for c in a.materials if c.startswith(kind + '_c')]
        if not b.collections: continue
        sc.collection.children.link(b.collections[0]); got.append(kind)
        for a in b.actions: a.use_fake_user = True
    stage = bpy.data.collections.new('ฉากโชว์'); sc.collection.children.link(stage); f = make('พื้น', [(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [(0, 1, 2, 3)]); setmat(f, view_mat('พื้น', base=(.24, .22, .19), rough=.95))
    for n, e, sz, d, c in (('แดด', 3.6, .06, (.6, -.8, 1.1), (1, .95, .87)), ('ฟ้า', .8, 1.2, (-1, -.2, .7), (.72, .84, 1))): l = bpy.data.lights.new(n, 'SUN'); l.energy, l.angle, l.color = e, sz, c; o = link(bpy.data.objects.new(n, l)); o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler()
    cam = link(bpy.data.objects.new('กล้อง', bpy.data.cameras.new('กล้อง'))); t = Vector((.02, 1.72, .40)); d = Vector((.12, -1, .52)).normalized(); cam.data.angle = .50; cam.location = t + d * 12.6; cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); sc.camera = cam
    for o in (f, cam, *[o for o in bpy.data.objects if o.type == 'LIGHT']): sc.collection.objects.unlink(o); stage.objects.link(o)
    w = sc.world = bpy.data.worlds.new('ท้องฟ้า'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .64, .74, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55; sc.render.fps = 30; sc.frame_start, sc.frame_end = 1, 120; cycles(48).cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
    for s in bpy.data.screens:
        for a in s.areas:
            if a.type == 'VIEW_3D': a.spaces[0].shading.type = 'MATERIAL'
    bpy.context.view_layer.update(); bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True); print('[ไฟล์งาน]', BLEND, f'{os.path.getsize(BLEND) / 1e6:.1f} MB', got, len(bpy.data.actions), 'ท่า')
    for f_ in used: os.remove(f_)             # ไฟล์งานถือของล่าสุดไว้แล้ว ไฟล์ย่อยเก่าจะได้ไม่มาทับทีหลัง

if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; bad = [a for a in A if a not in KINDS and a not in ('part', 'join')]; assert not bad, f'ไม่รู้จัก {bad} (มี {list(KINDS)})'
    try:
        if 'join' not in A: [part(k) for k in ([a for a in A if a in KINDS] or KINDS)]
        if 'part' not in A: join_all()
    except Exception: traceback.print_exc(); sys.exit(1)             # ปกติ Blender จบด้วยรหัส 0 แม้สคริปต์พัง
