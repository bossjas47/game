"""แมวบ้านไทย: ตัวเพรียว หัวรูปลิ่ม หูใหญ่ ตาโต หางยาว สูงถึงไหล่ ~0.25 ม."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animals_kit import *
from animals_quad import Quad

HEAD = Frame((0, -.146, .266), x=.12)          # แกนหัว: จุดต่อท้ายทอย
EYES = [((.0168, -.0535, .0076), .0100)]
GAZE = (.40, -1, .06)
EAR = HEAD.sub((.0200, -.0245, .0225), x=-.02, y=.38, z=.50)
EARPATH = curve([(0, -.010), (0, .003), (-.0003, .015), (-.0010, .027), (-.0022, .0410)], 14)
EARROWS = [(0, .0165, .0175, .0050, 26), (.22, .0185, .0190, .0030, 40), (.45, .0160, .0162, .0025, 45), (.68, .0114, .0114, .0022, 48), (.86, .0066, .0066, .0019, 36), (1, .0030, .0030, .0017, 0)]      # ใบหูเป็นกรวยลึก มองข้างก็ยังเห็นเป็นหู
TAIL = [(0, .128, .222, .0135), (0, .168, .208, .0114), (0, .208, .172, .0104), (0, .240, .130, .0100), (0, .278, .104, .0096), (0, .320, .099, .0090), (0, .352, .108, .0078), (0, .372, .122, .0044)]
FX, HX = .0290, .0315                             # ระยะข้างของเท้าหน้า/หลัง

def paw(c, x0, y0, s=1.):
    """อุ้งเท้าแมว: กลมมน เล็บหดอยู่ข้างใน"""
    for dx, back, q in ((-.0072, .0052, .92), (-.0026, 0., 1.), (.0026, 0., 1.), (.0072, .0052, .92)):
        p = lambda f, z, r, w=1.: (x0 + dx * w * s, y0 - (f - back) * s, z * s * q, r * s * q); c.add(tube([p(.004 + back * .5, .0170, .0046, .75), p(.012, .0160, .0048, .95), p(.0195, .0115, .0050), p(.0235, .0066, .0045)], .0012), .0012, side=True)
        c.add(ell(p(.0205, .0034, 0)[:3], (.0034 * s, .0050 * s, .0034 * s)), .0016, side=True)
    c.add(limb([(x0, y0 + .001 * s, .026 * s, .0080 * s, .0076 * s), (x0, y0 - .004 * s, .0175 * s, .0088 * s, .0088 * s), (x0, y0 - .009 * s, .0095 * s, .0088 * s, .0078 * s)]), .004, side=True); c.add(ell((x0, y0 + .001 * s, .0058 * s), (.0080 * s, .0078 * s, .0058 * s)), .005, side=True)

def sculpt():
    c = Clay(); H = HEAD
    c.add(loft([(-.130, .206, .170, .013), (-.120, .223, .156, .025), (-.096, .238, .147, .0345), (-.064, .2440, .143, .0400, .46), (-.024, .2405, .1430, .0440, .48), (.020, .2390, .1465, .0450, .46), (.060, .2425, .1530, .0425), (.094, .2455, .1650, .0385), (.124, .2400, .1760, .0330), (.146, .2280, .1900, .0245), (.158, .2190, .1980, .0135)], (.015, .015)), .006)
    c.add(limb([(0, -.056, .204, .033, .038), (0, -.098, .220, .0310, .0370), (0, -.128, .242, .0285, .0335), (0, -.152, .262, .0265, .0295)], 12), .018)            # คอ
    c.add(ell((.0165, -.074, .2290), (.0085, .021, .0140), x=-.25), .012, side=True)                                                          # ยอดสะบัก
    # ── หัว
    c.add(loft([(-.0785, .0012, -.0125, .0105, .5, 2.4, 4.), (-.0740, .0042, -.0140, .0145, .5, 2.4, 5.), (-.0660, .0085, -.0148, .0175, .5, 2.4, 6.), (-.0575, .0165, -.0155, .0235, .5, 2.2, 5.), (-.0480, .0238, -.0190, .0295, .5, 2., 3.), (-.0365, .0285, -.0252, .0325), (-.0240, .0298, -.0272, .0325), (-.0110, .0268, -.0250, .0295), (.0010, .0205, -.0210, .0250), (.0130, .0125, -.0150, .0175)], (.006, .010)), .010, H)
    c.add(ell((.0245, -.0400, -.0060), (.0100, .0160, .0120), z=-.2), .010, H, True)          # แก้ม
    c.add(ell((.0074, -.0715, -.0080), (.0084, .0092, .0070), z=-.15), .0035, H, True)      # โหนกหนวด
    c.add(limb([(0, -.0540, .0145, .0074, .0060), (0, -.0670, .0062, .0062, .0052), (0, -.0772, .0006, .0052, .0044)]), .006, H)   # สันจมูก
    c.add(ell((.0166, -.0500, .0108), (.0122, .0110, .0106)), .006, H, True)                 # เบ้าตา
    c.cut(ell((.0206, -.0635, .0076), (.0100, .0100, .0062), z=.40, y=-.34), .0014, H, True)
    c.add(ell((0, -.0800, -.0010), (.0048, .0034, .0034)), .0018, H); c.cut(ell((.0031, -.0835, -.0020), (.0010, .0022, .0011), z=.7, y=.5), .0006, H, True); c.cut(limb([(0, -.0845, -.0048, .0006, .002), (0, -.0810, -.0120, .0006, .002)]), .0008, H)
    c.add(strip(EARPATH, EARROWS, edge=.55, tip=.10), .005, EAR, True)
    c.cut(ell((0, -.0075, .0070), (.0110, .0060, .0120)), .004, EAR, True)
    # ── ขาหน้า
    c.add(ell((.0245, -.086, .204), (.0125, .026, .044), x=-.45), .016, side=True)
    c.add(limb([(.0230, -.114, .180, .0110, .0135), (.0290, -.086, .158, .0125, .0205), (.0330, -.060, .136, .0098, .0130)], 9), .018, side=True)
    c.add(limb([(.0330, -.060, .139, .0095, .0128), (.0328, -.063, .115, .0092, .0112), (.0310, -.070, .080, .0076, .0084), (FX, -.074, .054, .0078, .0086), (FX, -.077, .038, .0074, .0074), (FX, -.081, .022, .0080, .0072)], 18), .007, side=True)
    c.add(ell((.0330, -.050, .141), (.0058, .0056, .0062)), .007, side=True)
    # ── ขาหลัง
    c.add(limb([(.0200, .120, .212, .0160, .0290), (.0270, .092, .182, .0180, .0350), (.0330, .064, .152, .0145, .0215)], 9), .016, side=True); c.add(ell((.0260, .044, .170), (.0070, .020, .0150), x=.55), .014, side=True)
    c.add(limb([(.0175, .140, .210, .0110, .0150), (.0260, .124, .175, .0115, .0195), (.0315, .092, .138, .0080, .0125)], 8), .014, side=True)
    c.add(limb([(.0340, .060, .149, .0118, .0160), (.0338, .072, .122, .0098, .0140), (.0325, .101, .091, .0068, .0088), (HX, .121, .073, .0072, .0086)], 14), .011, side=True)
    c.add(limb([(.0325, .080, .130, .0040, .0110), (.0320, .104, .108, .0030, .0098), (HX, .128, .084, .0030, .0055)], 8), .006, side=True)
    c.add(limb([(.0310, .094, .126, .0036, .0052), (.0316, .120, .098, .0030, .0034), (HX, .1335, .081, .0044, .0048)], 8), .006, side=True)
    c.add(limb([(HX, .1330, .081, .0046, .0050), (HX, .1240, .066, .0070, .0086), (HX, .1220, .044, .0068, .0074), (HX, .1180, .024, .0080, .0075)], 14), .005, side=True)
    paw(c, FX, -.0815); paw(c, HX, .1175, .97); c.add(tube(TAIL, 0, 34), .010); return c

def jaw():
    c = Clay(); H = HEAD
    c.add(loft([(-.0752, -.0110, -.0196, .0074, .5, 4, 2.2), (-.0670, -.0116, -.0232, .0108, .5, 4, 2.2), (-.0560, -.0120, -.0252, .0145, .5, 4, 2.2), (-.0430, -.0128, -.0268, .0190, .5, 4, 2.2), (-.0290, -.0150, -.0262, .0205), (-.0170, -.0180, -.0235, .0175)], (.006, .006)), .002, H); return c

# ───────────── โครงกระดูก ─────────────
def rig():
    h = lambda *q: tuple(HEAD.w(q)); t = curve(TAIL, 8)[:, :3]
    return sided([('body', '', (0, .085, .212), (0, .015, .214)), ('chest', 'body', (0, .010, .214), (0, -.085, .214)), ('neck', 'chest', (0, -.088, .218), (0, -.140, .256)), ('head', 'neck', h(0, .002, -.004), h(0, -.070, 0)), ('jaw', 'head', h(0, -.020, -.012), h(0, -.070, -.018)), ('ears', 'head', h(0, -.024, .020), h(0, -.024, .050)),
        ('tail1', 'body', (0, .142, .220), tuple(t[3])), ('tail2', 'tail1', tuple(t[3]), tuple(t[7])),
        ('fu?', 'chest', (.0260, -.090, .205), (.0330, -.058, .136)), ('fl?', 'fu?', (.0330, -.058, .136), (FX, -.074, .052)), ('fp?', 'fl?', (FX, -.074, .052), (FX, -.098, .006)),
        ('hu?', 'body', (.0240, .105, .205), (.0340, .062, .148)), ('hl?', 'hu?', (.0340, .062, .148), (HX, .126, .073)), ('hp?', 'hl?', (HX, .126, .073), (HX, .100, .006))])

# ───────────── แผ่น UV ─────────────
def chart(part, c, n):
    H = HEAD.l(c); nh = n @ HEAD.R; one = np.zeros(len(c), int)
    if part == 'eye': return one + 130
    if part == 'jaw': return np.where(nh[:, 2] > .45, 5, 4), 0, nh[:, 2] < -.2
    i = one + 2; k = one.copy(); mid = (n[:, 2] < -.2) | ((c[:, 1] < -.06) & (n[:, 1] < -.1)) | ((c[:, 1] > .06) & (n[:, 1] > .1) & (c[:, 2] < .2225))
    head = (H[:, 1] < -.003) & (np.linalg.norm(H - [0, -.040, 0], axis=1) < .085); i[head] = 1; mid[head] = nh[head, 2] < -.1
    pal = head & (nh[:, 2] < -.55) & (H[:, 1] < -.046) & (H[:, 2] < -.010); i[pal] = 6; mid[pal] = False
    q = EAR.l(c); u, off, d = onstrip(EARPATH, q, EARROWS); ear = head & (q[:, 2] > .0035) & (d < .012) & (np.abs(q[:, 0]) < .022); i[ear] = np.where((n @ EAR.R)[ear][:, 1] < 0, 101, 100)
    t = c[:, 1] > .161; i[t] = 3; mid[t] = n[t] @ [0, -.8, -.6] > 0
    for base, y0, z0, axis in ((110, -.075, .134, [(-.060, .136), (-.070, .080), (-.076, .045), (-.083, .022), (-.092, 0)]), (120, .095, .140, [(.062, .150), (.082, .112), (.125, .073), (.122, .045), (.110, 0)])):
        ay = np.interp(c[:, 2], [q[1] for q in axis][::-1], [q[0] for q in axis][::-1]); leg = (c[:, 2] < z0) & (np.abs(c[:, 1] - y0) < .062) & (c[:, 0] > .012); i[leg] = np.where(c[leg, 2] < .027, base + 2, base); i[leg & (n[:, 2] < -.72) & (c[:, 2] < .0075)] = base + 1
        pw = i == base + 2; k[pw & (n[:, 1] > .25)] = np.where(c[pw & (n[:, 1] > .25), 0] < FX, 1, 2); k[leg & ~pw & (n[:, 0] < -.35)] = 1; inn = (i == 2) & (np.abs(c[:, 1] - y0) < .055) & (c[:, 2] < z0 + .046) & (c[:, 0] < .032) & (n[:, 2] < .3); k[inn] = 1; k[(k == 1) & ~pw & (np.abs(c[:, 1] - y0) < .065) & (c[:, 1] > ay)] = 2
    return i, k, mid

# ───────────── สีขน ─────────────
def paint(sk):
    p, n = sk.p, sk.n; H = HEAD.l(p).astype(F32); nh = n @ HEAD.R.astype(F32); x, y, z = p.T; ax = np.abs(x); h = lambda *q: tuple(HEAD.w(q)); body = sk.on('skin'); dh = np.linalg.norm(H - np.array([0, -.040, 0], F32), axis=1); inhead = (H[:, 1] < .004) & (dh < .088); hs = sstep(.075, .048, dh) * sstep(.008, -.010, H[:, 1]); T = curve(TAIL, 24)
    segs = [((0, -.08, .22), (0, .13, .22), (0, 1, -.30)), ((0, -.115, .19), (0, -.095, .155), (0, .2, -1)), ((0, -.135, .25), (0, -.09, .22), (0, .10, -.08)), (h(0, -.080, 0), h(0, -.01, 0), HEAD.d((0, 1, .05)))]
    for s in (1, -1): segs += [((s * .027, -.09, .20), (s * .033, -.062, .14), (0, .15, -1)), ((s * .033, -.06, .13), (s * FX, -.076, .03), (0, 0, -1)), ((s * FX, -.08, .012), (s * FX, -.10, .005), (0, -1, -.3)), ((s * .025, .10, .20), (s * .034, .065, .15), (0, .10, -1)), ((s * .034, .068, .14), (s * HX, .12, .08), (0, .6, -1)), ((s * HX, .125, .07), (s * HX, .121, .025), (0, 0, -1)), ((s * HX, .11, .012), (s * HX, .09, .005), (0, -1, -.3))]
    t = T[::3, :3]; segs += [(a, b, b - a) for a, b in zip(t[:-1], t[1:])]; f = sk.flow(segs); s1, nf = fur(sk, f, .0020, .009, .30); s2, _ = fur(sk, f, .0055, .022, 0, 3); cl = fbm(p, .055, 3, 5)
    earm = np.zeros(len(p), bool); eu = np.zeros(len(p), F32); inner = np.zeros(len(p), F32); ex = np.zeros(len(p), F32)
    for s in (1, -1):
        q = EAR.l(p * np.array([s, 1, 1], F32)); u, off, d = onstrip(EARPATH, q, EARROWS); k = inhead & body & (x * s > 0) & (q[:, 2] > .0015) & (d < .012) & (np.abs(q[:, 0]) < .022); nn = (n * np.array([s, 1, 1], F32)) @ EAR.R.astype(F32); earm |= k; eu[k] = u[k]; ex[k] = q[k, 0]; inner[k] = sstep(.1, -.4, nn[k][:, 1])
    e = np.abs(H) * np.array([1, 0, 0], F32) + H * np.array([0, 1, 1], F32); eye = ell((.0206, -.0635, .0076), (.0100, .0100, .0062), z=.40, y=-.34)[0]; de = eye(*e.T); rim = 1 - sstep(-.0002, .0015, de); halo = sstep(.0062, .0022, de) * (1 - rim)
    nose = 1 - sstep(-.0004, .0007, ell((0, -.0803, -.0008), (.0050, .0040, .0036))[0](*H.T)); nost = 1 - sstep(-.0001, .0007, ell((.0031, -.0835, -.0020), (.0012, .0026, .0013), z=.7, y=.5)[0](*e.T)); cleft = (1 - sstep(.0004, .0014, segdist(H, (0, -.0835, -.0045), (0, -.0790, -.0125))[0])) * body
    mouth = body & inhead & (nh[:, 2] < -.6) & (H[:, 1] < -.044) & (H[:, 2] < -.0095) & (np.abs(H[:, 0]) < np.interp(-H[:, 1], [.044, .055, .064, .072, .078], [.013, .0145, .0125, .0095, .006])); lip = body * (1 - sstep(.0, .0018, H[:, 2] - np.interp(-H[:, 1], [.044, .055, .066, .078], [-.0165, -.0152, -.0148, -.0130]))) * sstep(-.043, -.050, H[:, 1]) * inhead
    muz = sstep(-.058, -.069, H[:, 1]) * inhead; under = sstep(.1, -.75, n[:, 2]) * (~inhead); low = sstep(.10, .02, z); dorsal = sstep(.35, .95, n[:, 2]) * sstep(.16, .21, z); w3 = np.stack([fbm(p, .032, 3, 40 + i) for i in range(3)], 1) * .012; X, Y, Z = (p + w3).T; hq = H + w3 * .5; xq = X + w3[:, 0]
    toe = np.zeros(len(p), F32)
    for (x0, y0, s) in ((FX, -.0815, 1.), (HX, .1175, .97)):
        for g in (-.0049, 0., .0049): toe = np.maximum(toe, (1 - sstep(.0003, .0014, np.abs(ax - x0 - g * s))) * sstep(.006, .012, y0 - y + (.002 if g else 0)) * (y0 - y < .035) * (z < .022) * (n[:, 1] < .3))
    pad = sstep(-.5, -.8, n[:, 2]) * (z < .008); innerleg = sstep(-.1, -.8, n[:, 0] * np.sign(x)) * sstep(.20, .15, z) * (~inhead); edge = lambda v, w=.25: sstep(-w, w, v + s2 * .16 + s1 * .10)
    tail = y > .160; D = np.linalg.norm(p[tail, None] - T[None, :, :3].astype(F32), axis=2); tu = np.zeros(len(p), F32); tu[tail] = (D.argmin(1) + .5 * fbm(p[tail], .02, 2, 3)) / 23.; leg = (z < .150) & ~tail
    # ── ลายสลิด: ริ้วข้างตัว แนวสันหลัง ปล้องขา วงหาง ลายหน้าผาก
    bar = lambda ph, k=.15: sstep(-k, .55, np.cos(ph * 2 * math.pi)); wob = fbm(p, .045, 3, 60)
    flank = bar((y + .40 * (.235 - z) * np.sign(y - .02) * -.6 + .010 * wob) / .0215) * sstep(.140, .175, z) * np.clip(.80 + .9 * fbm(p, .030, 2, 61), 0, 1) * sstep(.95, .55, n[:, 2]); spine = np.maximum(1 - sstep(.0035, .0075, ax + .002 * wob), .8 * (1 - sstep(.0015, .0045, np.abs(ax - .0150 - .003 * wob)))) * sstep(.3, .7, n[:, 2]) * (z > .2) * (~tail)
    legb = bar((z + .006 * wob + .25 * (y + .07) * (y < 0)) / .0185) * sstep(.028, .045, z) * (1 - .6 * innerleg); ring = bar(tu * 7.2 + .1, .1) * sstep(.02, .10, tu) ; tip = sstep(.84, .90, tu); neckb = bar(((p - np.array([0, -.10, .22], F32)) @ np.array([0, -.75, .66], F32) + .006 * wob) / .019) * sstep(-.085, -.105, y) * (~inhead) * sstep(.17, .20, z)
    ln = lambda a, b, r: 1 - sstep(r * .5, r * 1.25, segdist(e, a, b)[0] + .0006 * wob); hd = np.maximum.reduce([ln((.0050, -.0600, .0165), (.0075, -.0300, .0310), .0022), ln((.0125, -.0560, .0170), (.0150, -.0320, .0290), .0022), ln((0, -.0460, .0245), (0, -.0100, .0290), .0020), ln((.0275, -.0530, .0060), (.0330, -.0220, .0010), .0022), ln((.0230, -.0560, -.0045), (.0325, -.0280, -.0100), .0022), ln((.0100, -.0270, .0310), (.0100, -.0050, .0270), .0024)]) * inhead * (~earm)
    tab = np.maximum.reduce([flank * (~leg) * (~tail) * (~inhead), spine * (~inhead), legb * leg, np.maximum(ring, tip) * tail, neckb * .8, hd]); tab = np.clip(tab + (s2 * .20 + s1 * .12) * (tab > .02) * (tab < .98), 0, 1); out = []; ao = sk.ao
    for coat in range(4):
        pink = coat in (0, 2)
        if coat == 0:                                       # ส้มลาย คอ-เท้าขาว
            c = np.tile(hexc(0xcb8a4c), (len(p), 1)); c = lerp3(c, hexc(0xb87238), dorsal * .55); c = lerp3(c, hexc(0xe6c08c), np.maximum(under, innerleg) * .7); c = lerp3(c, hexc(0x94501f), tab * .85); w = np.maximum.reduce([edge(1.2 - np.sqrt((X / .034) ** 2 + ((Z - .185) / .055) ** 2 + ((Y + .125).clip(0) / .05) ** 2)) * (~inhead) * (y < -.05), edge((.030 - Z) / .006), edge((-.0610 - hq[:, 1]) / .006 - .5 + (.004 - hq[:, 2]) / .006) * hs * (1 - earm), edge((-.012 - hq[:, 2]) / .005) * hs]); c = lerp3(c, hexc(0xe9e0d2), w); c = lerp3(c, hexc(0xe8cfa6), halo * .6 * hs); iris = (.80, .50, .10)
        elif coat == 1:                                     # ดำล้วน ตาเหลือง
            c = np.tile(hexc(0x1b1817), (len(p), 1)); c = lerp3(c, hexc(0x352720), np.clip(under * .6 + .4 * (cl > .1) * sstep(.2, .8, cl + .3), 0, 1) * .5); c = lerp3(c, hexc(0x100e0f), dorsal * .5); iris = (.80, .68, .14)
        elif coat == 2:                                     # สามสี
            c = np.tile(hexc(0xe6ded1), (len(p), 1)); E = lambda cx, cy, cz, rx_, ry_, rz_, a=1.2: a - np.sqrt(((xq - cx) / rx_) ** 2 + ((Y - cy) / ry_) ** 2 + ((Z - cz) / rz_) ** 2) + cl * .15
            blk = np.maximum.reduce([E(.022, -.045, .235, .034, .034, .040), E(-.030, .040, .225, .032, .034, .038), E(.012, .118, .235, .034, .034, .034), (tu - .35) * 6 * tail - 9. * (~tail)]); org = np.maximum.reduce([E(-.026, -.070, .225, .030, .036, .040), E(.030, .030, .220, .032, .038, .042), E(-.024, .115, .200, .034, .040, .046), E(.030, .095, .180, .020, .030, .030), (.45 - tu) * 6 * tail - 9. * (~tail)]) * (~inhead) - 9. * inhead; blk = blk * (~inhead) - 9. * inhead
            hb = 1.15 - np.sqrt(((hq[:, 0] - .021) / .0165) ** 2 + ((hq[:, 1] + .036) / .034) ** 2 + ((hq[:, 2] - .016) / .030) ** 2); ho = 1.15 - np.sqrt(((hq[:, 0] + .021) / .0165) ** 2 + ((hq[:, 1] + .034) / .032) ** 2 + ((hq[:, 2] - .016) / .030) ** 2); wb = np.maximum(edge(blk * 2.2), edge(hb * 2.2) * hs); wo = np.maximum(edge(org * 2.2), edge(ho * 2.2) * hs); wb = np.maximum(wb, earm * (x > 0)); wo = np.maximum(wo, earm * (x < 0)); oc = lerp3(np.tile(hexc(0xc07a3c), (len(p), 1)), hexc(0x94501f), tab * .5); c = lerp3(c, oc, wo); c = lerp3(c, hexc(0x221c1a), wb); iris = (.62, .60, .20)
        else:                                               # วิเชียรมาศ แต้มเข้มเก้าแห่ง ตาฟ้า
            c = np.tile(hexc(0xd8c6a8), (len(p), 1)); c = lerp3(c, hexc(0xb79a75), dorsal * .55); c = lerp3(c, hexc(0xe6d9c0), np.maximum(under, innerleg) * .6); mask = sstep(.040, .017, np.linalg.norm((hq - np.array([0, -.066, .001], F32)) * np.array([1., 1., .85], F32), axis=1) + s2 * .0012) * hs; pt = np.maximum.reduce([mask, earm * sstep(.0, .25, eu), sstep(.088, .040, z + s2 * .003) * (~tail), sstep(.12, .40, tu) * tail]); c = lerp3(c, hexc(0x8c6a4c), sstep(.0, .5, pt) * .75); c = lerp3(c, hexc(0x34241c), sstep(.35, .95, pt)); iris = (.22, .50, .86)
        lum = c.mean(1); amp = .085 + .09 * (1 - lum); c = c * (1 + (s1 * .8 + s2 * .28) * amp + cl * .045)[:, None] + ((s1 + s2 * .3) * .010)[:, None]; c = c * (1 - toe * .38)[:, None]
        ear_in = lerp3(np.tile(hexc(0xc98f7e), (len(p), 1)), hexc(0x7a4a40), sstep(.30, .05, eu)); ear_in = lerp3(ear_in, hexc(0xe6dccd) if coat != 1 else hexc(0x4a3a34), sstep(.004, .011, ex) * sstep(.62, .2, eu) * (.5 + .5 * s1.clip(0, 1))); ear_in = ear_in * (.55 if coat in (1, 3) else 1.); c = lerp3(c, ear_in, inner * sstep(.95, .75, eu) * sstep(.0165, .0125, np.abs(ex))); c = lerp3(c, hexc(0x2a1c18), rim * .92 * (1 - nose)); c = lerp3(c, hexc(0x4a2a26), lip * .75); c = lerp3(c, hexc(0x5a3430), cleft * .7)
        c = lerp3(c, hexc(0xc98279) if pink else hexc(0x2a1d1b), nose); c = lerp3(c, hexc(0x3a1a18), nost * nose * .9); c[mouth] = hexc(0x8a4242) * (.85 + .15 * noise(p[mouth], .004, 3))[:, None]; c = lerp3(c, hexc(0xb77f76) if pink else hexc(0x2c211f), pad * .9)
        j = sk.on('jaw'); top = j & (nh[:, 2] > .35); tg = sstep(.0085, .0065, np.abs(H[:, 0])); tc = lerp3(np.tile(hexc(0x6a3232), (len(p), 1)), hexc(0xcf7b7c), tg * sstep(-.0712, -.0685, H[:, 1])); fang = 1 - sstep(.0010, .0020, np.linalg.norm(np.c_[np.abs(H[:, 0]) - .0062, H[:, 1] + .0705], axis=1)); tc = lerp3(tc, hexc(0xe8e0cc), fang); c[top] = tc[top]
        c = c * mix(1, np.clip(ao, 0, 1) ** 1.1, .60)[:, None]; k = sk.on('eye'); c[k] = paint_eye(sk, k, HEAD.w(EYES[0][0]), HEAD.d(GAZE), .98, .40, iris, (.55, .50, .42), slit=2.1, glint=.15); out.append(c)
    smoothk = np.maximum.reduce([nose, rim, pad, mouth * 1., (~body) * 1.]); return out, unit(lerp3(nf, n, smoothk))

def clips(m):
    q = Quad(m, (FX, -.105, 0), (HX, .0945, 0), (FX, -.082, 0), (HX, .117, 0)); P = q.rig.pose; W = q.rig.W; ix = q.rig.ix; trunk = (W[:, ix['body']] + W[:, ix['chest']]) > .6; back = (m.v0[:, 1] > .06) & (m.v0[:, 2] > .10) & (W[:, ix['tail2']] < .3) & (W[:, ix['tail1']] < .6); nofront = W[:, [ix[n] for n in ('fuL', 'flL', 'fpL', 'fuR', 'flR', 'fpR')]].sum(1) < .2
    def idle(t):
        p = P(); br = wave(t, 0, 2); look = keys(t, [(0, 0), (.10, 0), (.20, -.45), (.44, -.42), (.55, .15), (.64, .40), (.80, .38), (.92, 0), (1, 0)]); p.t[:] = (.003 * wave(t, .1), 0, -.004 + .0008 * br); p.set('chest', x=-.012 * br); p.set('neck', x=.02 * br, z=look * .45, y=look * .1); p.set('head', x=.08 * pulse(t, .33, .12), z=look * .55, y=look * .15); p.set('ears', x=-.35 * pulse(t, .50, .04) - .30 * pulse(t, .56, .03)); p.set('tail1', z=.16 * wave(t, 0, 2), x=.10 + .05 * wave(t, .2)); p.set('tail2', z=.45 * wave(t, -.14, 2), x=.10 * wave(t, .1, 2)); return q.plant(p)
    def sit(t):
        p = P(); br = wave(t, 0, 2); look = keys(t, [(0, 0), (.18, 0), (.30, .40), (.55, .36), (.70, 0), (1, 0)]); p.t[:] = (0, -.012, -.135); p.set('body', x=-1.06); p.set('chest', x=.05 + .012 * br); p.set('neck', x=.45 + .012 * br, z=look * .5); p.set('head', x=.52 - .02 * br, z=look * .6, y=look * .2); p.set('ears', x=-.30 * pulse(t, .62, .04))
        for _ in (0, 1, 2):
            for k in ('hL', 'hR'): q.foot(p, k, dx=.010, y=-.086, z=.003, pitch=-.66, yaw=.15, turn=-.1, ball=True)
            p.ground(.0, back)
        for k in ('fL', 'fR'): q.foot(p, k, dx=-.006, y=.030)
        w = .10 * wave(t, -.1, 2); p.level('tail1', y=-1.45, z=-1.30); p.level('tail2', y=-1.45, z=-3.0 + w); p.drop('tail1', 'x', .8, -.9, sel=p.sub('tail1')); return p
    def eat(t):
        p = P(); ch = wave(t, 0, 5); p.t[:] = (0, .004, -.046); p.set('body', x=.02); p.set('chest', x=.14 + .006 * ch); p.set('neck', x=.98 + .02 * wave(t, .1, 2)); p.set('head', x=-.02 + .05 * ch, z=.05 * wave(t)); p.set('jaw', x=.10 + .12 * ch); p.set('ears', x=-.1); p.set('tail1', x=-.25, z=.22 + .05 * wave(t)); p.set('tail2', x=.1, z=.55 + .18 * wave(t, -.1)); q.plant(p, 'h', y=-.012); q.plant(p, 'f', y=-.004, dx=.003); p.drop('tail1', 'x', .4, -.6); return p
    def call(t):
        """โก่งหลังขู่ฟ่อ หูลู่ หางชี้พอง"""
        k = ease(t / .22) * ease((1 - t) / .22); hs = pulse(t, .36, .16) + pulse(t, .64, .18); sh = .010 * wave(t, 0, 14) * hs * k; p = P(); p.t[:] = (0, .022 * k, .016 * k); p.set('body', x=-.46 * k + sh); p.set('chest', x=.92 * k); p.set('neck', x=-.55 * k - .08 * hs * k); p.set('head', x=.30 * k - .10 * hs * k); p.set('jaw', x=.55 * hs * k); p.set('ears', x=-.95 * k); p.set('tail1', x=1.75 * k, z=.05 * wave(t, 0, 3)); p.set('tail2', x=.35 * k, z=.16 * wave(t, .1, 3)); q.plant(p, 'h', y=-.030 * k); return q.plant(p, 'f', y=.016 * k)
    def curl():
        p = P(); p.set('body', y=.74, z=.30); p.level('chest', x=.05, y=.62, z=-.55); p.level('neck', x=.70, y=.30, z=-1.45); p.level('head', x=.25, y=.05, z=-2.35); p.set('ears', x=-.15)
        for sd, up in (('L', 0), ('R', 1)): p.set('fu' + sd, x=.75 - .1 * up); p.set('fl' + sd, x=-2.1 + .1 * up); p.set('fp' + sd, x=1.0); p.set('hu' + sd, x=-1.05 - .05 * up); p.set('hl' + sd, x=1.35 + .1 * up); p.set('hp' + sd, x=-.95)
        p.t[2] = -.12; p.ground(.0, trunk); p.drop('neck', 'x', -.3, .8, sel=p.sub('head'))
        for n, e in (('fuL', 'flL'), ('huL', 'hlL'), ('fuR', 'flR'), ('huR', 'hlR')): p.drop(n, 'y', 1.4, -.6, sel=p.sub(e))
        p.level('tail1', y=1.45, z=1.25); p.level('tail2', y=1.45, z=2.75); p.drop('tail1', 'y', .9, -.9); return p
    base = curl()
    def sleep(t):
        br = wave(t, 0, 2); p = blend(base, base, 0.); p.mul('chest', x=.016 * br); p.mul('neck', x=-.016 * br); p.mul('ears', x=-.30 * pulse(t, .55, .03)); p.mul('tail2', x=.05 * pulse(t, .8, .08)); return p
    def down():
        p = P(); p.set('body', y=1.50); p.set('chest', x=.08, z=-.06); p.set('neck', x=.05, z=-.10); p.set('head', x=.08, y=.05); p.set('jaw', x=.14); p.set('tail1', x=-.10); p.set('tail2', x=.2)
        for sd, up in (('L', 0), ('R', 1)): p.set('fu' + sd, x=-.35 + .28 * up); p.set('fl' + sd, x=.15 - .30 * up); p.set('fp' + sd, x=.45); p.set('hu' + sd, x=.35 - .30 * up); p.set('hl' + sd, x=-.12 + .3 * up); p.set('hp' + sd, x=.40)
        p.t[:] = (.05, 0, -.15); p.ground(.0, trunk)
        for n, a, u, v in (('neck', 'z', -.6, .6), ('fuL', 'y', .6, -.6), ('huL', 'y', .6, -.6), ('fuR', 'y', .3, -.9), ('huR', 'y', .3, -.9), ('tail1', 'z', .9, -.9)): p.drop(n, a, u, v, sel=p.sub(n[0] + 'l' + n[2]) if n[1] == 'u' else None)
        return p
    end = down()
    def die(t):
        a = P(); k = ease(t / .30); a.t[:] = (.008 * k, .01 * k, -.050 * k); a.set('body', x=-.10 * k, y=.10 * k); a.set('chest', x=.16 * k); a.set('neck', x=.40 * k); a.set('head', x=.25 * k); a.set('jaw', x=.25 * k)
        for kk in ('fL', 'fR', 'hL', 'hR'): q.foot(a, kk, dx=.01 * k, y=(-.015 if kk[0] == 'f' else .012) * k)
        if t < .18: return a
        w = min(1., (t - .18) / .50) ** 1.7; p = blend(a, end, w)
        if w < 1: p.t[2] += max(0, -p.skin()[:, 2].min())
        if t > .68: b = abs(math.exp(-(t - .68) * 16) * math.sin((t - .68) * 38)); p.mul('neck', z=-.10 * b); p.mul('fuR', y=.12 * b); p.mul('huR', y=.12 * b); p.mul('tail2', x=.3 * b)
        return p
    wo = {'hL': 0., 'fL': .24, 'hR': .5, 'fR': .74}; ro = {'hL': 0., 'hR': .08, 'fR': .47, 'fL': .57}
    make_clips(m, [('idle', 105, 1, 0, idle), ('walk', 16, 1, .60, q.walk(16, .60, .62, wo, lift=(.026, .024), mid=(.006, -.004), bob=.003, sway=.004, low=.012, tail=.14, tx=(.75, .10), head=-.03)), ('run', 10, 1, 3.6, q.gallop(10, 3.6, .20, ro, flex=.26, lift=(.045, .030), mid=(.012, .010), hop=.012, low=.026, neck=.15, tail=(.35, .10), knee=.24)), ('sit', 105, 1, 0, sit), ('sleep', 105, 1, 0, sleep), ('eat', 45, 1, 0, eat), ('call', 42, 0, 0, call), ('die', 30, 0, 0, die)])

def build(S=512):
    c = sculpt(); lo, hi_ = (0, -.27, -.005), (.075, .40, .35); hi = c.mesh('skin_hi', lo, hi_, .00115); src = c.mesh('src', lo, hi_, .0013, fine=False); log('ปั้น', len(hi.data.vertices))
    e = np.array(EYES[0][0]); jt = np.array([[.033, -.058, .136], [FX, -.074, .052], [.034, .062, .148], [HX, .126, .073], [FX, -.081, .022], [HX, .118, .022]])
    def dens(v, d1=False):
        H = HEAD.l(v); w = np.ones(len(v)); hd = (H[:, 1] < .004) & (np.linalg.norm(H - [0, -.04, 0], axis=1) < .09); w[hd] = 3 if d1 else 5; d = np.linalg.norm(H - e, axis=1); w[(EAR.l(v)[:, 2] > .001) & hd] = 5; w[v[:, 2] < .025] = 1.6 if d1 else 3
        if not d1: w[d < .0145] = 20
        return w * (1 + (2. if d1 else 2.5) * np.exp(-(np.linalg.norm(v[:, None] - jt[None], axis=2).min(1) / .012) ** 2)) * np.where(v[:, 1] > .165, 1.8, 1.)
    P = [sculpted('skin', hi, src, 1640, 480, dens, cage=.006, dens1=lambda v: dens(v, True), lim=.005)]; delete(src); log('LOD0')
    jh = jaw().mesh('jaw_hi', (0, -.27, .20), (.04, -.12, .30), .0007); P.append(sculpted('jaw', jh, jh, 80, 24, cage=.003, bone='jaw', pre=6000, lim=.002))
    q, r = EYES[0]; q, r, g = HEAD.w(q), r * HEAD.k, HEAD.d(GAZE); hv, hf = eyecap(q, r, g, 32, 14, 1.3); a, b, _ = mirror(hv, hf); eh = mesh_np('eye_hi', a, b); v, f = eyecap(q, r * 1.015, g, 9, 2, 1.15); P.append(Piece('eye', eh, v, f, 9, bone='head', cage=.002))
    m = Model('cat', S, P, chart, {1: 1.6, 4: .8, 5: .7, 6: .6, 100: 1., 101: 1., 130: 3., 111: .5, 121: .5, 112: 1.3, 122: 1.3, 3: 1.}); sk = m.bake(S * 2); log('เบค', len(sk.p)); cols, nf = paint(sk); log('ทาสี')
    for i, c_ in enumerate(cols): sk.save(f'cat_c{i}', c_, S)
    sk.save_n('cat', nf, S); bones, tails = rig()
    def fix(v, W, ix):
        q2 = EAR.l(np.abs(v[:, :1]) * [1, 0, 0] + v * [0, 1, 1]); H = HEAD.l(v); k = (H[:, 1] < .004) & (q2[:, 2] > -.002) & (np.linalg.norm(q2, axis=1) < .056); t = sstep(.0, .009, q2[k, 2]); W[k] = 0; W[k, ix['ears']] = t; W[k, ix['head']] = 1 - t; hold(v, W, ix, [('hu', 'body', .198, .232, .105, 1.0), ('fu', 'chest', .202, .236, -.09, 0)])
        T = curve(TAIL, 60)[:, :3]; k = v[:, 1] > .125; j = np.linalg.norm(v[k, None] - T[None], axis=2).argmin(1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(T, axis=0), axis=1))][j]; top = (v[k, 2] > .195) | (v[k, 1] > .165); a = sstep(.010, .050, s) * top; b_ = sstep(.075, .175, s); kk = np.nonzero(k)[0][top]; W[kk] = 0; W[kk, ix['body']] = 1 - a[top]; W[kk, ix['tail1']] = a[top] * (1 - b_[top]); W[kk, ix['tail2']] = a[top] * b_[top]                                       # หางยาวโค้งเรียบตลอดเส้น
    weigh(m, bones, tails, ('jaw', 'ears'), fix); export('cat', [('body', [m.low0, m.low1], 0)], bones, {'skins': 4}); clips(m); return m
