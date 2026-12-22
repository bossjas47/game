"""หมาจรจัดไทย: ตัวผอม ขายาว หูกึ่งตั้งปลายพับ หางเคียว สูงถึงไหล่ ~0.48 ม."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animals_kit import *
from animals_quad import Quad

HEAD = Frame((0, -.262, .562), x=.20, k=1.06)     # แกนหัว: จุดต่อท้ายทอย จมูกอยู่ทาง -y

EYES = [((.0290, -.1005, .0125), .0108)]   # (จุดกลางลูกตาในแกนหัว, รัศมี)
GAZE = (.52, -1, .06)                         # แนวมองของตาซ้าย (แกนหัว)
EAR = HEAD.sub((.0300, -.026, .0320), x=.02, y=.40, z=.50)
EARPATH = curve([(0, -.014), (0, .010), (-.0010, .030), (-.0030, .0500)], 16); EARROWS = [(0, .0190, .0200, .0065, 22), (.36, .0240, .0235, .0044, 30), (.66, .0222, .0222, .0036, 30), (.88, .0188, .0188, .0032, 22), (1, .0168, .0168, .0030, 12)]      # ใบหูเป็นกรวยลึก มองข้างก็ยังเห็นเป็นหู
FLAP = curve([(-.0030, .0495), (-.0072, .0518), (-.0122, .0492), (-.0158, .0410), (-.0180, .0290)], 14); FLAPROWS = [(0, .0166, .0166, .0030, 4), (.35, .0160, .0160, .0030, 4), (.66, .0126, .0130, .0027, 4), (.88, .0076, .0080, .0025, 2), (1, .0032, .0032, .0023, 0)]      # ปลายหูพับลงมาพิงหน้ากรวย
def onear(q):
    """พิกัดบนใบหู: (0 โคน - .62 สันพับ - 1 ปลาย, ระยะด้านหลังแผ่น, ระยะห่างจากแผ่น)"""
    a, b = onstrip(EARPATH, q, EARROWS), onstrip(FLAP, q, FLAPROWS); k = b[2] < a[2]; return np.where(k, .62 + .38 * b[0], .62 * a[0]), np.where(k, b[1], a[1]), np.where(k, b[2], a[2])
TAIL = [(0, .230, .428, .022), (0, .285, .456, .0185), (0, .322, .505, .0170), (0, .325, .562, .0160), (0, .297, .603, .0140), (0, .258, .616, .0110), (0, .232, .606, .0050)]

def paw(c, x0, y0, s=1.):
    """อุ้งเท้าหมา: นิ้วโค้ง 4 นิ้ว นิ้วกลางยาวกว่า เล็บทู่"""
    for dx, back, q in ((-.0134, .0090, .92), (-.0047, 0., 1.), (.0047, 0., 1.), (.0134, .0090, .92)):
        p = lambda f, z, r, w=1.: (x0 + dx * w * s, y0 - (f - back) * s, z * s * (1 if z < .02 else q), r * s * q)
        c.add(tube([p(.007 + back * .6, .0315, .0080, .80), p(.020, .0305, .0083, .95), p(.032, .0232, .0084), p(.0400, .0135, .0077), p(.0425, .0092, .0066)], .002), .0024, side=True)
        c.add(tube([p(.044, .0112, .0033), p(.0545, .0046, .0011)]), .0012, side=True)
        c.add(ell(p(.035, .0060, 0)[:3], (.0058 * s, .0085 * s, .0060 * s)), .003, side=True)
    c.add(limb([(x0, y0 + .001 * s, .046 * s, .0140 * s, .0128 * s), (x0, y0 - .006 * s, .030 * s, .0150 * s, .0150 * s), (x0, y0 - .016 * s, .0165 * s, .0150 * s, .0135 * s)]), .006, side=True)
    c.add(ell((x0, y0 + .000 * s, .0105 * s), (.0135 * s, .0130 * s, .0105 * s)), .008, side=True)

def sculpt():
    c = Clay(); H = HEAD
    # ── ลำตัว: เส้นหลัง / เส้นท้อง / ความกว้าง
    c.add(loft([(-.250, .405, .335, .026), (-.232, .438, .304, .044), (-.19, .468, .281, .060), (-.13, .485, .264, .069), (-.06, .477, .261, .077, .46), (.01, .469, .271, .076, .48), (.07, .467, .295, .068), (.12, .469, .319, .059), (.17, .469, .336, .056), (.215, .459, .350, .054), (.25, .438, .370, .044), (.268, .422, .386, .028)], (.03, .03)), .01)
    # ── คอ
    c.add(limb([(0, -.080, .408, .050, .062), (0, -.150, .430, .049, .062), (0, -.210, .480, .042, .052), (0, -.256, .534, .0385, .0435)], 12), .035)
    # ── หัว: กะโหลก โหนกแก้ม ปากบน (ขอบปากทิ้งลงคลุมขากรรไกรล่าง)
    c.add(loft([(-.1880, .0072, -.0215, .0164, .5, 2.4, 4.), (-.177, .0120, -.0268, .0212, .5, 2.6, 6.), (-.160, .0156, -.0285, .0240, .5, 2.6, 7.), (-.140, .0190, -.0295, .0266, .5, 2.5, 7.), (-.120, .0238, -.0312, .0312, .5, 2.2, 6.), (-.104, .0315, -.0375, .0388, .5, 2., 3.2), (-.085, .0405, -.0480, .0460, .5, 2., 2.2), (-.060, .0445, -.0530, .0482), (-.030, .0420, -.0520, .0440), (0., .0330, -.0440, .0370), (.022, .020, -.030, .024)], (.010, .02)), .02, H)
    c.add(ell((.0365, -.080, -.003), (.0120, .029, .0115), z=-.25), .012, H, True)         # โหนกแก้ม
    c.add(ell((.0335, -.050, -.026), (.015, .027, .023)), .012, H, True)                    # กล้ามเนื้อกราม
    c.add(ell((.0200, -.0975, .0290), (.012, .013, .0065), z=.4), .012, H, True)            # คิ้ว
    c.cut(limb([(0, -.050, .060, .004, .014), (0, -.106, .0475, .005, .014)]), .012, H)      # ร่องหน้าผาก
    # ── เบ้าตา
    c.add(ell((.0290, -.1000, .0125), (.0138, .0140, .0126)), .006, H, True)
    c.cut(ell((.0345, -.1105, .0126), (.0120, .0120, .0070), z=.52, y=-.16), .0020, H, True)
    # ── จมูก
    c.add(ell((0, -.1865, .0004), (.0138, .0098, .0098)), .0045, H)
    c.cut(ell((.0082, -.1945, -.0010), (.0022, .0050, .0027), z=.75, y=.6), .0012, H, True)
    c.cut(limb([(0, -.1985, -.006, .0009, .003), (0, -.1905, -.0190, .0009, .003)]), .001, H)
    # ── หูกึ่งตั้ง ปลายพับมาข้างหน้า
    c.add(strip(EARPATH, EARROWS), .008, EAR, True); c.add(strip(FLAP, FLAPROWS, tip=.12), .003, EAR, True)
    c.cut(ell((0, -.0105, .0100), (.0120, .0085, .0170)), .006, EAR, True)
    # ── ขาหน้า: สะบัก ต้นแขน ศอก แขนท่อนล่าง ข้อเท้า
    c.add(ell((.047, -.156, .400), (.024, .048, .086), x=-.50), .03, side=True)
    c.add(limb([(.044, -.208, .356, .022, .027), (.058, -.158, .308, .025, .040), (.066, -.120, .264, .0190, .025)], 9), .035, side=True)
    c.add(limb([(.066, -.121, .268, .0185, .0245), (.0665, -.130, .218, .0165, .0200), (.0645, -.134, .160, .0122, .0142), (.0625, -.136, .118, .0135, .0152), (.0625, -.143, .082, .0122, .0122), (.0625, -.151, .046, .0140, .0128)], 18), .012, side=True)
    c.add(tube([(.066, -.112, .262, .012), (.066, -.097, .275, .0095)]), .012, side=True)
    c.add(ell((.0625, -.1225, .107), (.006, .006, .008)), .008, side=True)
    # ── ขาหลัง: ก้น ต้นขา เข่า น่อง เอ็นร้อยหวาย ข้อเท้า
    c.add(limb([(.038, .200, .408, .029, .054), (.052, .155, .348, .031, .060), (.063, .120, .290, .025, .037)], 9), .03, side=True)
    c.add(ell((.050, .092, .322), (.012, .034, .026), x=.55), .025, side=True)              # พังผืดข้างพุง-เข่า
    c.add(limb([(.034, .236, .405, .020, .028), (.050, .212, .335, .021, .036), (.060, .160, .262, .014, .022)], 8), .025, side=True)
    c.add(limb([(.0655, .115, .284, .0205, .0280), (.0655, .136, .230, .0165, .0235), (.063, .184, .172, .0112, .0145), (.061, .216, .140, .0122, .0148)], 14), .020, side=True)
    c.add(limb([(.062, .150, .245, .0065, .0200), (.0618, .190, .207, .0050, .0185), (.061, .234, .162, .0050, .0100)], 8), .010, side=True)   # แผ่นหนังหน้าเอ็นร้อยหวาย
    c.add(limb([(.059, .172, .240, .0060, .0090), (.0605, .220, .188, .0048, .0055), (.061, .248, .156, .0072, .0080)], 8), .010, side=True)
    c.add(limb([(.061, .247, .156, .0075, .0082), (.061, .224, .130, .0112, .0140), (.061, .222, .088, .0102, .0115), (.061, .215, .046, .0135, .0124)], 14), .008, side=True)
    paw(c, .0625, -.151, 1.); paw(c, .061, .215, .96)
    # ── หางเคียว
    c.add(tube(TAIL, 0, 26), .018)
    # ── ซี่โครงบาง ๆ
    rib = lambda x, y, z: .0010 * np.sin((y + .42 * (z - .37)) * 6.2832 / .023) * sstep(-.085, -.05, y) * (1 - sstep(.06, .10, y)) * sstep(.285, .32, z) * (1 - sstep(.40, .44, z)) * (x > .02)
    c.disp(rib, (.02, -.09, .28), (.10, .11, .45))
    return c

def jaw():
    """ขากรรไกรล่างแยกชิ้น อ้าปากได้"""
    c = Clay(); H = HEAD
    c.add(loft([(-.1800, -.0200, -.0380, .0130, .5, 4, 2.2), (-.166, -.0205, -.0448, .0172, .5, 4, 2.2), (-.142, -.0210, -.0485, .0202, .5, 4, 2.2), (-.115, -.0215, -.0510, .0240, .5, 4, 2.2), (-.085, -.0230, -.0515, .0290), (-.055, -.0260, -.0510, .0285), (-.035, -.030, -.046, .022)], (.010, .012)), .004, H)
    return c


# ───────────── โครงกระดูก ─────────────
def rig():
    h = lambda *q: tuple(HEAD.w(q))
    return sided([('body', '', (0, .150, .415), (0, .040, .425)), ('chest', 'body', (0, .035, .425), (0, -.150, .425)), ('neck', 'chest', (0, -.150, .430), (0, -.250, .530)), ('head', 'neck', h(0, .004, -.012), h(0, -.150, 0)), ('jaw', 'head', h(0, -.045, -.020), h(0, -.170, -.032)), ('ears', 'head', h(0, -.026, .030), h(0, -.026, .080)),
        ('tail1', 'body', (0, .245, .436), (0, .325, .530)), ('tail2', 'tail1', (0, .325, .530), (0, .260, .616)),
        ('fu?', 'chest', (.050, -.160, .405), (.066, -.120, .264)), ('fl?', 'fu?', (.066, -.120, .264), (.0625, -.136, .117)), ('fp?', 'fl?', (.0625, -.136, .117), (.0625, -.180, .012)),
        ('hu?', 'body', (.048, .180, .392), (.0655, .120, .282)), ('hl?', 'hu?', (.0655, .120, .282), (.061, .226, .142)), ('hp?', 'hl?', (.061, .226, .142), (.061, .180, .012))])

# ───────────── แผ่น UV ─────────────
def chart(part, c, n):
    H = HEAD.l(c); nh = n @ HEAD.R; one = np.zeros(len(c), int)
    if part == 'eye': return one + 130
    if part == 'jaw': return np.where(nh[:, 2] > .45, 5, 4), 0, nh[:, 2] < -.2
    i = one + 2; k = one.copy(); mid = (n[:, 2] < -.2) | ((c[:, 1] < -.12) & (n[:, 1] < -.1)) | ((c[:, 1] > .12) & (n[:, 1] > .1) & (c[:, 2] < .432))          # ลำตัว+คอ ผ่ากลางจากคอหอยถึงโคนหาง
    head = (H[:, 1] < -.004) & (np.linalg.norm(H - [0, -.09, 0], axis=1) < .16); i[head] = 1; mid[head] = nh[head, 2] < -.1
    pal = head & (nh[:, 2] < -.55) & (H[:, 1] < -.108) & (H[:, 2] < -.016); i[pal] = 6; mid[pal] = False
    q = EAR.l(c); u, off, d = onear(q); ear = head & (q[:, 2] > .006) & (d < .02) & (np.abs(q[:, 0]) < .03); i[ear] = np.where(((n @ EAR.R)[ear][:, 1] * np.where(u[ear] < .5, 1, 0) + np.where(u[ear] < .5, 0, off[ear] * 400)) < 0, 101, 100)
    t = (c[:, 1] > .262) & (c[:, 2] > .425) & (c[:, 0] < .03); i[t] = 3; ax = np.array([p[:3] for p in curve(TAIL, 40)]); a = ax[np.linalg.norm(c[:, None] - ax[None], axis=2).argmin(1)]; mid[t] = (n[t] * ([0, .24, .54] - a[t])).sum(1) > 0
    for base, y0, z0, axis in ((110, -.13, .262, [(-.120, .264), (-.136, .117), (-.15, .046), (-.17, 0)]), (120, .16, .272, [(.105, .30), (.150, .215), (.224, .140), (.222, .09), (.2, 0)])):
        ay = np.interp(c[:, 2], [q[1] for q in axis][::-1], [q[0] for q in axis][::-1]); leg = (c[:, 2] < z0) & (np.abs(c[:, 1] - y0) < .13) & (c[:, 0] > .02); i[leg] = np.where(c[leg, 2] < .052, base + 2, base); i[leg & (n[:, 2] < -.72) & (c[:, 2] < .014)] = base + 1
        pw = i == base + 2; k[pw & (n[:, 1] > .25)] = np.where(c[pw & (n[:, 1] > .25), 0] < .0615, 1, 2); k[leg & ~pw & (n[:, 0] < -.35)] = 1; inn = (i == 2) & (np.abs(c[:, 1] - y0) < .11) & (c[:, 2] < z0 + .09) & (c[:, 0] < .062) & (n[:, 2] < .3); k[inn] = 1; k[(k == 1) & ~pw & (np.abs(c[:, 1] - y0) < .13) & (c[:, 1] > ay)] = 2
    return i, k, mid

# ───────────── สีขน ─────────────
def paint(sk):
    p, n = sk.p, sk.n; H = HEAD.l(p).astype(F32); nh = n @ HEAD.R.astype(F32); x, y, z = p.T; ax = np.abs(x); h = lambda *q: tuple(HEAD.w(q)); body = sk.on('skin'); dh = np.linalg.norm(H - np.array([0, -.09, 0], F32), axis=1); inhead = (H[:, 1] < .0) & (dh < .17); hs = sstep(.165, .10, dh) * sstep(.015, -.025, H[:, 1])
    segs = [((0, -.16, .43), (0, .25, .42), (0, 1, -.30)), ((0, -.23, .37), (0, -.20, .30), (0, .2, -1)), ((0, -.25, .53), (0, -.16, .44), (0, .10, -.08)), (h(0, -.18, 0), h(0, -.02, 0), HEAD.d((0, 1, .05)))]
    for s in (1, -1): segs += [((s * .055, -.15, .38), (s * .066, -.12, .27), (0, .15, -1)), ((s * .066, -.12, .26), (s * .0625, -.145, .06), (0, 0, -1)), ((s * .0625, -.15, .03), (s * .0625, -.19, .01), (0, -1, -.3)), ((s * .05, .18, .38), (s * .066, .13, .28), (0, .10, -1)), ((s * .066, .13, .26), (s * .061, .22, .15), (0, .6, -1)), ((s * .061, .225, .13), (s * .061, .215, .05), (0, 0, -1)), ((s * .061, .20, .03), (s * .061, .17, .01), (0, -1, -.3))]
    t = curve(TAIL, 9)[:, :3]; segs += [(a, b, b - a) for a, b in zip(t[:-1], t[1:])]; f = sk.flow(segs); s1, nf = fur(sk, f, .0030, .013, .30); s2, _ = fur(sk, f, .0085, .034, 0, 3); cl = fbm(p, .09, 3, 5)
    earm = np.zeros(len(p), bool); eu = np.zeros(len(p), F32); inner = np.zeros(len(p), F32)                        # หู
    for s in (1, -1):
        q = EAR.l(p * np.array([s, 1, 1], F32)); u, off, d = onear(q); k = inhead & body & (x * s > 0) & (q[:, 2] > -.002) & (d < .02) & (np.abs(q[:, 0]) < .03); nn = (n * np.array([s, 1, 1], F32)) @ EAR.R.astype(F32); earm |= k; eu[k] = u[k]; inner[k] = np.where(u[k] < .5, sstep(.1, -.4, nn[k][:, 1]), sstep(.0006, -.0006, off[k]))
    e = np.abs(H) * np.array([1, 0, 0], F32) + H * np.array([0, 1, 1], F32); eye, _, _ = ell((.0345, -.1105, .0126), (.0120, .0120, .0070), z=.52, y=-.16); de = eye(*e.T); rim = 1 - sstep(-.0002, .0026, de)
    nose = 1 - sstep(-.0006, .0010, ell((0, -.1865, .0004), (.0146, .0106, .0104))[0](*H.T)); nost = 1 - sstep(-.0002, .0014, ell((.0082, -.1945, -.0010), (.0026, .0060, .0032), z=.75, y=.6)[0](*e.T)); mouth = body & inhead & (nh[:, 2] < -.6) & (H[:, 1] < -.100) & (H[:, 2] < -.017) & (np.abs(H[:, 0]) < np.interp(-H[:, 1], [.10, .12, .14, .16, .18], [.022, .0225, .0195, .0170, .012])); lip = body * (1 - sstep(.0, .0040, H[:, 2] - np.interp(-H[:, 1], [.10, .12, .14, .16, .18], [-.036, -.0312, -.0295, -.0285, -.026]))) * sstep(-.098, -.110, H[:, 1]) * inhead
    muz = sstep(-.105, -.150, H[:, 1]) * inhead; under = sstep(.15, -.75, n[:, 2]) * (~inhead); low = sstep(.20, .06, z); paw_ = sstep(.075, .05, z); dorsal = sstep(.35, .95, n[:, 2]) * sstep(.33, .42, z); w3 = np.stack([fbm(p, .055, 3, 40 + i) for i in range(3)], 1) * .022; X, Y, Z = (p + w3).T; hq = H + w3
    claw = np.zeros(len(p), F32); toe = np.zeros(len(p), F32)
    for (x0, y0, s) in ((.0625, -.151, 1.), (.061, .215, .96)):
        for dx, back in ((-.0134, .009), (-.0047, 0), (.0047, 0), (.0134, .009)): claw = np.maximum(claw, 1 - sstep(.0034, .0046, segdist(np.c_[ax, y, z], (x0 + dx * s, y0 - (.0455 - back) * s, .0108 * s), (x0 + dx * s, y0 - (.056 - back) * s, .0040 * s))[0]))
        for g in (-.0092, 0., .0092): toe = np.maximum(toe, (1 - sstep(.0004, .0026, np.abs(ax - x0 - g * s))) * sstep(.010, .020, y0 - y + (.004 if g else 0)) * (y0 - y < .06) * (z < .040) * (n[:, 1] < .3))
    pad = sstep(-.45, -.8, n[:, 2]) * (z < .016); innerleg = sstep(-.1, -.8, n[:, 0] * np.sign(x)) * sstep(.40, .30, z) * (~inhead); edge = lambda v, w=.25: sstep(-w, w, v + s2 * .16 + s1 * .10)      # ขอบลายฟันปลาตามเส้นขน
    out = []; ao = sk.ao
    for coat in range(4):
        if coat == 0:                                       # น้ำตาลแดง หน้าดำ ท้องอ่อน
            c = np.tile(hexc(0x875637), (len(p), 1)); c = lerp3(c, hexc(0x5f3922), dorsal * .75); c = lerp3(c, hexc(0xb8916a), np.maximum(under, innerleg) * .8); c = lerp3(c, hexc(0x9e6d49), sstep(-.19, -.26, y) * sstep(.42, .34, z) * (~inhead) * .6); c = lerp3(c, hexc(0x33231a), edge(sstep(-.095, -.170, H[:, 1]) * inhead * 1.6 - .75) * .85 * inhead); c = lerp3(c, hexc(0x5a3218), earm * (1 - inner) * .7); c = lerp3(c, hexc(0x4c2b18), sstep(.55, .612, z) * sstep(.33, .24, y) * (y > .2) * .7); c = lerp3(c, hexc(0xc79a68), paw_ * .35); iris, skin_ = (.30, .15, .055), hexc(0x4a3026)
        elif coat == 1:                                     # ดำ อกขาว เท้าขาว
            c = np.tile(hexc(0x1d1917), (len(p), 1)); c = lerp3(c, hexc(0x3a2c24), np.clip(under + innerleg, 0, 1) * .5); w = np.maximum(edge(1.15 - np.sqrt((ax / .040) ** 2 + ((z - .355) / .085) ** 2 + ((np.minimum(y + .19, .05)) / .10).clip(0) ** 2)) * (y < -.12) * (1 - hs), edge(2.0 * (.082 + .012 * cl - z) / .03)); w = np.maximum(w, edge((-.120 - H[:, 1]) / .02 - 1.0 + (.006 - H[:, 2]) / .012) * hs * (1 - earm)); w = np.maximum(w, edge((.262 - y) / .02) * (y > .2) * (z > .57)); c = lerp3(c, hexc(0xe0d8ca), w); iris, skin_ = (.27, .14, .06), hexc(0x2a2020)
        elif coat == 2:                                     # ขาวปื้นน้ำตาล
            c = np.tile(hexc(0xe0d6c4), (len(p), 1)); hp = np.maximum(1.3 - np.sqrt(((np.abs(hq[:, 0]) - .040) / .030) ** 2 + ((hq[:, 1] + .062) / .055) ** 2 + ((hq[:, 2] - .015) / .055) ** 2), 0) * inhead; b1 = 1.25 - np.sqrt(((X + .02) / .115) ** 2 + ((Y - .075) / .090) ** 2 + ((Z - .46) / .085) ** 2); b2 = 1.2 - np.sqrt(((X - .055) / .06) ** 2 + ((Y + .150) / .062) ** 2 + ((Z - .42) / .070) ** 2); b3 = 1.2 - np.sqrt((X / .05) ** 2 + ((Y - .27) / .055) ** 2 + ((Z - .455) / .07) ** 2); b4 = 1.2 - np.sqrt(((X + .07) / .04) ** 2 + ((Y - .17) / .06) ** 2 + ((Z - .31) / .055) ** 2)
            w = np.maximum.reduce([edge(hp * 2.2 - .5) * inhead, edge((b1 + cl * .22) * 2.2), edge((b2 + cl * .25) * 2.2), edge((b3 + cl * .2) * 2.2), edge((b4 + cl * .25) * 2.2)]); w = np.maximum(w, earm * 1.); br = lerp3(np.tile(hexc(0x7d4d2a), (len(p), 1)), hexc(0x54321b), dorsal * .6 + .3 * (cl > .2)); c = lerp3(c, br, w); tick = sstep(.80, .90, noise(p, .011, 21)) * (1 - w) * sstep(.02, .3, noise(p, .10, 9) - .35); c = lerp3(c, hexc(0x9a7450), tick * .55); iris, skin_ = (.34, .19, .07), hexc(0x6a4a40)
        else:                                               # ครีม หลังเข้ม
            c = np.tile(hexc(0xd3b081), (len(p), 1)); c = lerp3(c, hexc(0xe7d2ac), np.maximum(under, innerleg) * .8); sd = 1.15 - np.sqrt((ax / .085) ** 2 + ((y - .02) / .235) ** 2 + ((z - .485) / .085) ** 2); c = lerp3(c, hexc(0x6d5236), edge((sd + cl * .14) * 2.) * .88); c = lerp3(c, hexc(0x4b3524), edge((sd - .55 + cl * .2) * 2.) * .6); c = lerp3(c, hexc(0x8d6c47), sstep(-.12, -.18, H[:, 1]) * inhead * .7); c = lerp3(c, hexc(0x8a6842), earm * (1 - inner) * .8); c = lerp3(c, hexc(0x7a5b3a), sstep(.45, .56, z) * (y > .25) * .7); iris, skin_ = (.31, .17, .06), hexc(0x3a2a24)
        lum = c.mean(1); amp = .085 + .09 * (1 - lum); c = c * (1 + (s1 * .8 + s2 * .24) * amp + cl * .05)[:, None] + ((s1 + s2 * .3) * .010)[:, None]; c = c * (1 - toe * .42)[:, None]                                 # เส้นขนสองขนาด
        c = lerp3(c, hexc(0x8b7355), low * (.18 + .20 * np.clip(cl, 0, 1)) * (.55 + .45 * (lum > .3)))                              # ฝุ่นตามขา
        ear_in = lerp3(np.tile(hexc(0xc08a76), (len(p), 1)), hexc(0x5a3a32), sstep(.35, .02, eu)); ear_in = lerp3(ear_in, c, .35 + .3 * sstep(.3, .6, eu)); c = lerp3(c, ear_in, inner * (eu < .62)); c = lerp3(c, skin_ * .45, rim * .95 * (1 - nose)); c = lerp3(c, hexc(0x2c1d1a), lip * .85)
        c = lerp3(c, hexc(0x1e1a1a) * (1 + .35 * fbm(p, .0035, 2, 4))[:, None] + .03, nose); c = lerp3(c, hexc(0x080606), nost * nose); c[mouth] = hexc(0x6a2c2c) * (.8 + .2 * noise(p[mouth], .006, 3))[:, None]; c = lerp3(c, hexc(0x2a2422), pad); c = lerp3(c, hexc(0x2b2320) if coat != 2 else hexc(0x6a584a), claw)
        j = sk.on('jaw'); top = j & (nh[:, 2] > .35); tg = sstep(.013, .010, np.abs(H[:, 0])); tc = lerp3(np.tile(hexc(0x55302e), (len(p), 1)), hexc(0xc86f74) * (.92 + .16 * noise(p, .004, 8))[:, None], tg * sstep(-.176, -.170, H[:, 1])); tooth = sstep(.0035, .001, np.abs(np.abs(H[:, 0]) - (.0150 - .03 * (H[:, 1] < -.165) * (-.165 - H[:, 1])))) * (H[:, 1] < -.105); tc = lerp3(tc, hexc(0xdcd2bb), tooth * .9); c[top] = tc[top]
        c = c * mix(1, np.clip(ao, 0, 1) ** 1.1, .62)[:, None]; k = sk.on('eye'); c[k] = paint_eye(sk, k, HEAD.w(EYES[0][0]), HEAD.d(GAZE), .66, .27, iris, (.42, .36, .32)); out.append(c)
    smoothk = np.maximum.reduce([nose, rim, claw, pad, mouth * 1., (~body) * 1.]); nf = unit(lerp3(nf, n, smoothk)); return out, nf

def clips(m):
    q = Quad(m, (.0625, -.1945, 0), (.061, .173, 0), (.0625, -.150, 0), (.061, .216, 0)); P = q.rig.pose; low = m.v0[:, 2] < .30; W = q.rig.W; ix = q.rig.ix; trunk = (W[:, ix['body']] + W[:, ix['chest']]) > .6
    def idle(t):
        p = P(); br = wave(t, 0, 2); look = keys(t, [(0, 0), (.12, 0), (.22, .42), (.42, .38), (.52, -.12), (.62, -.40), (.80, -.36), (.92, 0), (1, 0)]); p.t[:] = (.006 * wave(t, .1), 0, -.004 + .0016 * br); p.set('body', x=.004 * br, y=.012 * wave(t, .1)); p.set('chest', x=-.010 * br, y=-.012 * wave(t, .1)); p.set('neck', x=.02 * br + .05, z=look * .45, y=look * .1); p.set('head', x=-.05 + .10 * pulse(t, .32, .10), z=look * .55, y=look * .18)
        p.set('ears', x=-.32 * pulse(t, .47, .05) + .25 * pulse(t, .70, .035)); p.set('tail1', z=.20 * wave(t, 0, 3), x=.03 * br); p.set('tail2', z=.26 * wave(t, -.12, 3)); return q.plant(p)
    back = (m.v0[:, 1] > .15) & (m.v0[:, 2] > .20) & (W[:, ix['tail2']] < .3)
    def sit(t):
        p = P(); br = wave(t, 0, 2); look = .30 * wave(t, 0); p.t[:] = (0, -.045, -.29); p.set('body', x=-1.20); p.set('chest', x=.06 + .012 * br); p.set('neck', x=.66 + .015 * br, z=look * .5); p.set('head', x=.34 - .02 * br, z=look * .6, y=look * .2); p.set('ears', x=-.35 * pulse(t, .62, .04))
        for _ in (0, 1, 2):
            for k in ('hL', 'hR'): q.foot(p, k, dx=.026, y=-.205, z=.008, pitch=-1.0, yaw=.25, turn=-.2, ball=True)
            p.set('tail1', x=-.45, z=.10 * wave(t, 0, 2)); p.set('tail2', x=-.75, z=.16 * wave(t, -.1, 2)); p.drop('tail1', 'x', .8, -1.2, sel=p.sub('tail2')); p.ground(.0, back)
        for k in ('fL', 'fR'): q.foot(p, k, dx=-.012, y=.075)
        return p
    def eat(t):
        p = P(); ch = wave(t, 0, 4); p.t[:] = (0, .012, -.045); p.set('body', x=.10); p.set('chest', x=.20 + .01 * ch); p.set('neck', x=1.02 + .03 * wave(t, .1, 2)); p.set('head', x=.12 + .05 * ch, z=.06 * wave(t)); p.set('jaw', x=.13 + .13 * ch); p.set('ears', x=-.2); p.set('tail1', z=.10 * wave(t, 0, 2), x=-.10); p.set('tail2', z=.12 * wave(t, -.1, 2)); q.plant(p, 'h'); return q.plant(p, 'f', y=-.015, dx=.008)
    def call(t):
        b = pulse(t, .26, .10) + pulse(t, .62, .10); w = pulse(t, .16, .10) + pulse(t, .52, .10); p = P(); p.t[:] = (0, -.010 * b + .008 * w, -.012 - .006 * w + .004 * b); p.set('body', x=-.02 * b); p.set('chest', x=-.05 * b + .04 * w); p.set('neck', x=.10 * w - .16 * b); p.set('head', x=.10 * w - .20 * b); p.set('jaw', x=.52 * b); p.set('ears', x=-.35 * b); p.set('tail1', x=.10 * b, z=.12 * wave(t, 0, 2)); p.set('tail2', z=.15 * wave(t, -.1, 2)); return q.plant(p)
    def curl():
        """นอนขดตะแคงซ้าย หัวซุกใกล้ขาหลัง หางตวัดมาปิด"""
        p = P(); p.set('body', y=.80, z=.25); p.level('chest', x=.05, y=.70, z=-.42); p.level('neck', x=.75, y=.30, z=-1.25); p.level('head', x=.22, y=.10, z=-2.05); p.set('ears', x=-.20)
        for sd, up in (('L', 0), ('R', 1)): p.set('fu' + sd, x=.75 - .10 * up); p.set('fl' + sd, x=-2.15 + .1 * up); p.set('fp' + sd, x=1.0); p.set('hu' + sd, x=-1.05 - .05 * up); p.set('hl' + sd, x=1.35 + .1 * up); p.set('hp' + sd, x=-.95)
        p.t[2] = -.25; p.ground(.0, trunk); p.set('tail1', x=-2.1, z=-.3); p.set('tail2', x=-1.2, z=-.1); p.drop('neck', 'x', -.3, .8, sel=p.sub('head'))
        for n, e in (('fuL', 'flL'), ('huL', 'hlL'), ('fuR', 'flR'), ('huR', 'hlR'), ('tail1', 'tail2')): p.drop(n, 'y', 1.4, -.6, sel=p.sub(e))
        return p
    base = curl()
    def sleep(t):
        br = wave(t, 0, 2); p = blend(base, base, 0.); p.mul('chest', x=.014 * br); p.mul('neck', x=-.014 * br); p.mul('ears', x=-.25 * pulse(t, .6, .03)); return p
    def down():
        """ท่าตาย: นอนตะแคงซ้าย ขาเหยียด"""
        p = P(); p.set('body', x=0, y=1.50, z=0); p.set('chest', x=.05, y=.0, z=-.06); p.set('neck', x=.05, y=.0, z=-.10); p.set('head', x=.08, y=.05); p.set('jaw', x=.18); p.set('tail1', x=-1.0); p.set('tail2', x=-.7)
        for sd, up in (('L', 0), ('R', 1)): p.set('fu' + sd, x=-.35 + .28 * up); p.set('fl' + sd, x=.15 - .30 * up); p.set('fp' + sd, x=.50); p.set('hu' + sd, x=.35 - .30 * up); p.set('hl' + sd, x=-.12 + .3 * up); p.set('hp' + sd, x=.40)
        p.t[:] = (.10, 0, -.3); p.ground(.0, trunk)
        for n, a, u, v in (('neck', 'z', -.6, .6), ('fuL', 'y', .6, -.6), ('huL', 'y', .6, -.6), ('fuR', 'y', .3, -.9), ('huR', 'y', .3, -.9), ('tail1', 'z', .9, -.9)): p.drop(n, a, u, v, sel=p.sub(n[0] + 'l' + n[2]) if n[1] == 'u' else None)
        return p
    end = down()
    def die(t):
        a = P(); k = ease(t / .30); a.t[:] = (.015 * k, .02 * k, -.10 * k); a.set('body', x=-.10 * k, y=.10 * k); a.set('chest', x=.16 * k); a.set('neck', x=.45 * k); a.set('head', x=.25 * k); a.set('jaw', x=.25 * k)
        for kk in ('fL', 'fR', 'hL', 'hR'): q.foot(a, kk, dx=.02 * k, y=(-.03 if kk[0] == 'f' else .03) * k)
        if t < .18: return a
        w = min(1., (t - .18) / .50) ** 1.7; p = blend(a, end, w)
        if w < 1: p.t[2] += max(0, -p.skin()[:, 2].min())
        if t > .68: b = math.exp(-(t - .68) * 16) * math.sin((t - .68) * 38); p.mul('neck', z=-.10 * abs(b)); p.mul('fuR', y=.12 * abs(b)); p.mul('huR', y=.12 * abs(b))
        return p
    wo = {'hL': 0., 'fL': .24, 'hR': .5, 'fR': .74}; ro = {'hL': 0., 'hR': .10, 'fR': .47, 'fL': .58}
    make_clips(m, [('idle', 90, 1, 0, idle), ('walk', 18, 1, .9, q.walk(18, .9, .60, wo, mid=(.030, .0), low=.020, tail=.14)), ('run', 12, 1, 4.8, q.gallop(12, 4.8, .22, ro, mid=(.025, .010), low=.052, hop=.022, flex=.20, knee=.10)), ('sit', 90, 1, 0, sit), ('sleep', 90, 1, 0, sleep), ('eat', 48, 1, 0, eat), ('call', 30, 0, 0, call), ('die', 32, 0, 0, die)])

def build(S=512):
    c = sculpt(); lo, hi_ = (0, -.50, -.01), (.13, .36, .72); hi = c.mesh('skin_hi', lo, hi_, .0022); src = c.mesh('src', lo, hi_, .0025, fine=False); log('ปั้น', len(hi.data.vertices))
    e = np.array(EYES[0][0]); jt = np.array([[.066, -.12, .264], [.0625, -.136, .117], [.0655, .120, .282], [.061, .226, .142], [.06, -.15, .045], [.06, .215, .045]])
    def dens(v):
        H = HEAD.l(v); w = np.ones(len(v)); w[H[:, 1] < .02] = 5; d = np.linalg.norm(H - e, axis=1); w[d < .017] = 22; w[(EAR.l(v)[:, 2] > .0) & (H[:, 1] < .0)] = 5; w[v[:, 2] < .05] = 3; w = w * (1 + 2.5 * np.exp(-(np.linalg.norm(v[:, None] - jt[None], axis=2).min(1) / .022) ** 2)); w[(n_ := v[:, 2]) > .47] *= 1.0; return w
    def dens1(v):
        H = HEAD.l(v); w = np.ones(len(v)); w[H[:, 1] < .02] = 3; w[(EAR.l(v)[:, 2] > .0) & (H[:, 1] < .0)] = 5; w = w * (1 + 2. * np.exp(-(np.linalg.norm(v[:, None] - jt[None], axis=2).min(1) / .025) ** 2)); return w
    P = [sculpted('skin', hi, src, 1640, 480, dens, dens1=dens1)]; delete(src); log('LOD0')
    j = jaw(); jh = j.mesh('jaw_hi', (0, -.50, .40), (.06, -.20, .62), .0014); P.append(sculpted('jaw', jh, jh, 90, 26, cage=.006, bone='jaw', pre=6000, lim=.004))
    q, r = EYES[0]; q, r, g = HEAD.w(q), r * HEAD.k, HEAD.d(GAZE); hv, hf = eyecap(q, r, g, 32, 14, 1.3); a, b, _ = mirror(hv, hf); eh = mesh_np('eye_hi', a, b); v, f = eyecap(q, r * 1.015, g, 8, 2, 1.1); P.append(Piece('eye', eh, v, f, 8, bone='head', cage=.004))
    m = Model('dog', S, P, chart, {1: 1.55, 4: .8, 5: .7, 6: .6, 100: 1.1, 101: .9, 130: 3.2, 111: .5, 121: .5, 112: 1.6, 122: 1.6, 3: .9}); sk = m.bake(S * 2); log('เบค', len(sk.p)); cols, nf = paint(sk); log('ทาสี')
    for i, c_ in enumerate(cols): sk.save(f'dog_c{i}', c_, S)
    sk.save_n('dog', nf, S); bones, tails = rig()
    def fix(v, W, ix):
        q = EAR.l(v * [1, 1, 1]); q2 = EAR.l(np.abs(v[:, :1]) * [1, 0, 0] + v * [0, 1, 1]); H = HEAD.l(v); k = (H[:, 1] < .0) & (q2[:, 2] > -.004) & (np.linalg.norm(q2, axis=1) < .09); t = sstep(.0, .016, q2[k, 2]); W[k] = 0; W[k, ix['ears']] = t; W[k, ix['head']] = 1 - t; hold(v, W, ix, [('hu', 'body', .382, .442, .18, 1.0), ('fu', 'chest', .395, .455, -.16, 0)])
    weigh(m, bones, tails, ('jaw', 'ears'), fix); export('dog', [('body', [m.low0, m.low1], 0)], bones, {'skins': 4}); clips(m); return m
