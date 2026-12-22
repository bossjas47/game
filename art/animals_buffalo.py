"""ควายปลัก: สูงถึงไหล่ ~1.3 ม. ยาว ~2.4 ม. ท้องถัง เขาโค้งพระจันทร์เสี้ยวมีปล้อง กีบแยก"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animals_kit import *
from animals_quad import Quad

HEAD = Frame((0, -1.02, 1.150), x=.50)         # แกนหัว: ท้ายทอย จมูกอยู่ทาง -y
EYES = [((.0930, -.1900, .0300), .0230)]
GAZE = (.92, -.48, .10)
EAR = HEAD.sub((.1120, -.0300, .0150), x=.10, y=1.78, z=-.12)
EARPATH = curve([(0, -.040), (0, .030), (-.004, .110), (-.010, .180), (-.020, .240)], 14)
TAIL = [(0, .800, 1.150, .046), (0, .885, 1.075, .032), (0, .925, .920, .022), (0, .932, .740, .0175), (0, .926, .590, .0170), (0, .920, .490, .0290), (0, .914, .400, .0210), (0, .910, .330, .0060)]
HORN = curve([(.050, -.012, .070), (.150, -.018, .100), (.290, .018, .118), (.420, .110, .126), (.500, .250, .130), (.505, .400, .134), (.455, .530, .140), (.385, .610, .146)], 60)
FX, HX = .185, .180

def horn(rings, seg, fine=False):
    """เขา: หน้าตัดแบน โคนเป็นเหลี่ยม มีปล้องขวางถี่ที่โคนแล้วเรียบไปทางปลาย → (จุด, สามเหลี่ยม) ข้าง +x"""
    P = HORN; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; l /= l[-1]; u = np.linspace(0, 1, rings) if fine else np.linspace(0, 1, rings) ** .92; C_ = np.stack([np.interp(u, l, P[:, i]) for i in range(3)], 1); T = unit(np.gradient(np.stack([np.interp(np.linspace(0, 1, 200), l, P[:, i]) for i in range(3)], 1), axis=0)); T = unit(np.stack([np.interp(u, np.linspace(0, 1, 200), T[:, i]) for i in range(3)], 1)); up = np.array([0, -.12, 1.]); B = unit(np.cross(T, up)); N = np.cross(B, T); r = np.interp(u, [0, .12, .35, .6, .8, .93, 1], [.060, .057, .050, .038, .025, .013, .004]); flat = np.interp(u, [0, .5, 1], [.66, .74, 1.]); v = []
    for i in range(rings):
        a = np.arange(seg) * 2 * math.pi / seg; k = r[i] * (1 + .10 * np.cos(3 * a + .6) * (1 - u[i]))
        if fine: k = k * (1 + (.050 * (1 - sstep(.45, .85, u[i])) * (np.abs(math.sin(u[i] * 74 + .8 * math.sin(u[i] * 21))) ** .6 - .6)) * (.6 + .4 * np.sin(a)))
        v.append(C_[i] + B[i] * (np.cos(a) * k)[:, None] + N[i] * (np.sin(a) * k * flat[i])[:, None])
    v = np.concatenate(v + [C_[-1:] + T[-1:] * .010]); f = []
    for i in range(rings - 1):
        for j in range(seg): a, b, c, d = i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg; f += [(a, b, d), (a, d, c)]
    e = len(v) - 1; f += [((rings - 1) * seg + j, (rings - 1) * seg + (j + 1) % seg, e) for j in range(seg)]; v, f = HEAD.w(v), np.array(f); n, _ = fnorm(v, f); c = v[f].mean(1); i = np.minimum(f[:, 0] // seg, rings - 1); s = ((c - HEAD.w(C_)[i]) * n).sum(1).mean(); return v, (f if s > 0 else f[:, ::-1])

def hoof(c, x0, y0, s=1.):
    """กีบแยกสองซีก ปลายมน มีกีบลอยด้านหลัง (y0 = แนวข้อตีน)"""
    for sx in (-1, 1):
        q = Frame((x0 + sx * .0285 * s, y0 - .042 * s, 0), z=sx * .06, k=s); c.add(loft([(-.094, .026, .003, .010, .3), (-.082, .044, 0., .0215, .25, 2, 3), (-.050, .066, 0., .0295, .25, 2, 4), (-.010, .082, 0., .0315, .25, 2, 4), (.030, .084, 0., .0300, .25, 2, 4), (.054, .072, .006, .0230, .3)], (.012, .016)), .006, q, True)
        c.add(ell((x0 + sx * .026 * s, y0 + .046 * s, .128 * s), (.015 * s, .017 * s, .024 * s), x=.4), .014, side=True)
    c.add(ell((x0, y0 - .030 * s, .070 * s), (.046 * s, .058 * s, .030 * s)), .02, side=True); c.cut(limb([(x0, y0 - .150 * s, .012 * s, .0032 * s, .036 * s), (x0, y0 - .085 * s, .030 * s, .0032 * s, .034 * s)]), .005, side=True)

def sculpt():
    c = Clay(); H = HEAD
    # ── ลำตัวถัง สันหลัง กระดูกเชิงกราน
    c.add(loft([(-.915, .98, .80, .09), (-.87, 1.075, .70, .165), (-.76, 1.190, .605, .235), (-.60, 1.275, .550, .290, .48), (-.45, 1.300, .535, .320, .46), (-.25, 1.270, .515, .362, .45), (0., 1.240, .495, .398, .44), (.22, 1.250, .520, .390, .46), (.42, 1.290, .600, .335, .50), (.58, 1.290, .700, .290, .50), (.72, 1.235, .780, .240), (.82, 1.145, .850, .175), (.875, 1.06, .90, .095)], (.07, .07)), .03)
    c.add(limb([(0, -.52, 1.262, .040, .045), (0, -.25, 1.240, .034, .036), (0, .10, 1.218, .032, .032), (0, .42, 1.262, .040, .040), (0, .66, 1.230, .040, .040), (0, .80, 1.140, .036, .040)], 14), .06)      # สันหลัง
    c.add(ell((.240, .400, 1.145), (.075, .100, .070), z=-.4), .15, side=True); c.add(ell((.120, .800, 1.060), (.055, .060, .060)), .07, side=True); c.add(limb([(.250, .400, 1.140, .040, .040), (.120, .790, 1.070, .040, .040)], 6), .14, side=True)     # ปุ่มสะโพก
    c.add(ell((0, -.77, .720), (.110, .170, .120), x=.35), .18)                                      # เนื้ออก
    # ── คอหนาแบนข้าง
    c.add(limb([(0, -.56, 1.000, .205, .290), (0, -.74, 1.020, .172, .250), (0, -.90, 1.060, .138, .198), (0, -1.03, 1.110, .118, .150)], 12), .12)
    # ── หัว
    c.add(loft([(-.520, .012, -.080, .068, .5, 2.6, 2.6), (-.495, .040, -.106, .092, .5, 2.6, 2.6), (-.445, .056, -.122, .092, .5, 2.4, 2.4), (-.375, .064, -.136, .082, .55), (-.300, .074, -.156, .086, .55), (-.225, .088, -.182, .099, .55), (-.150, .100, -.203, .114, .55), (-.075, .107, -.200, .116, .55), (-.005, .098, -.160, .112, .5), (.060, .062, -.110, .085)], (.03, .05)), .035, H)
    c.add(ell((0, -.030, .085), (.115, .055, .034)), .035, H)                                       # สันกลางเขา
    c.add(ell((.070, -.012, .070), (.062, .055, .048)), .025, H, True)                               # โคนเขา
    c.add(ell((.082, -.130, -.090), (.034, .085, .075)), .035, H, True)                              # กราม
    c.add(ell((.088, -.180, .040), (.030, .050, .030)), .025, H, True)                               # เบ้าตานูน
    c.cut(ell((.1130, -.2010, .0300), (.0310, .0310, .0175), z=-.30, y=.10), .006, H, True)
    c.add(ell((.048, -.480, .006), (.030, .042, .030)), .022, H, True); c.cut(ell((.049, -.524, -.006), (.0130, .032, .0170), z=.75, y=-.5), .008, H, True)     # รูจมูก
    c.cut(limb([(0, -.545, -.078, .13, .0075), (0, -.470, -.082, .13, .0070), (0, -.385, -.080, .12, .0060), (0, -.345, -.074, .10, .0020)], 10), .012, H); c.add(loft([(-.512, .0, -.095, .058, .5, 2.6, 2.6), (-.488, .028, -.100, .080, .5, 2.6, 2.6), (-.440, .044, -.112, .080, .5, 2.4, 2.4), (-.375, .050, -.124, .070), (-.310, .060, -.140, .072)], (.03, .03)), .004, H)            # แนวปากเป็นร่องตื้น
    c.add(strip(EARPATH, [(0, .040, .044, .024, 3), (.22, .058, .060, .012, 7), (.45, .070, .066, .0090, 8), (.70, .054, .050, .0078, 7), (.88, .026, .026, .0070, 4), (1, .008, .008, .0065, 0)], edge=.6, tip=.08), .025, EAR, True); c.cut(ell((0, -.030, .030), (.034, .022, .055)), .015, EAR, True)
    # ── ขาหน้า
    c.add(ell((.205, -.600, 1.000), (.100, .165, .300), x=-.30), .10, side=True)
    c.add(limb([(.200, -.790, .880, .090, .110), (.232, -.640, .770, .100, .150), (.236, -.500, .705, .080, .105)], 9), .09, side=True)
    c.add(limb([(.232, -.505, .720, .084, .108), (.220, -.530, .600, .072, .088), (.200, -.550, .480, .056, .062), (.190, -.556, .400, .062, .067), (FX, -.556, .330, .048, .050), (FX, -.556, .250, .042, .046), (FX, -.560, .170, .052, .056), (FX, -.578, .110, .049, .051), (FX, -.600, .060, .052, .052)], 26), .04, side=True)
    c.add(ell((.240, -.445, .745), (.045, .045, .055)), .05, side=True); hoof(c, FX, -.590)
    # ── ขาหลัง
    c.add(limb([(.150, .560, 1.030, .125, .230), (.195, .430, .860, .130, .230), (.232, .300, .730, .090, .125)], 9), .09, side=True); c.add(ell((.200, .200, .800), (.060, .140, .110), x=.5), .10, side=True)
    c.add(limb([(.120, .770, .990, .080, .095), (.165, .700, .820, .080, .125), (.205, .560, .680, .058, .085)], 8), .08, side=True)
    c.add(limb([(.236, .290, .720, .084, .112), (.225, .400, .640, .072, .104), (.200, .550, .560, .054, .072), (HX, .605, .500, .054, .072), (HX, .600, .400, .043, .052), (HX, .590, .270, .041, .047), (HX, .582, .170, .051, .055), (HX, .562, .110, .049, .051), (HX, .540, .060, .052, .052)], 26), .05, side=True)
    c.add(limb([(.185, .640, .680, .020, .035), (HX, .670, .585, .018, .026), (HX, .672, .530, .026, .030)], 8), .035, side=True); hoof(c, HX, .550)
    # ── หาง พู่
    c.add(tube(TAIL, 0, 40), .03)
    # ── ซี่โครง รอยย่นคอ
    c.disp(lambda x, y, z: .0018 * np.sin((y + .30 * (z - .9)) * 6.2832 / .115) * sstep(-.36, -.26, y) * (1 - sstep(.22, .34, y)) * sstep(.62, .74, z) * (1 - sstep(1.08, 1.18, z)) * (x > .15), (.10, -.40, .58), (.42, .38, 1.22))
    w = lambda x, y, z: .0024 * np.sin((y * .80 - z * .55 + .02 * np.sin(z * 24) + .012 * np.sin(z * 53 + 1)) * 6.2832 / .058) * sstep(-.70, -.80, y) * sstep(-1.02, -.95, y); c.disp(w, (0, -1.05, .75), (.20, -.68, 1.25)); return c


# ───────────── โครงกระดูก ─────────────
def rig():
    h = lambda *q: tuple(HEAD.w(q)); t = curve(TAIL, 40)[:, :3]; e = lambda *q: tuple(EAR.w(q))
    return sided([('body', '', (0, .45, 1.02), (0, .05, 1.02)), ('chest', 'body', (0, .02, 1.02), (0, -.54, 1.02)), ('neck', 'chest', (0, -.58, 1.04), (0, -.98, 1.12)), ('head', 'neck', h(0, .010, -.030), h(0, -.48, -.030)), ('ear?', 'head', e(0, 0, .0), e(0, 0, .22)),
        ('tail1', 'body', (0, .840, 1.120), tuple(t[17])), ('tail2', 'tail1', tuple(t[17]), tuple(t[38])),
        ('fu?', 'chest', (.190, -.620, 1.020), (.225, -.500, .700)), ('fl?', 'fu?', (.225, -.500, .700), (.190, -.555, .400)), ('fp?', 'fl?', (.190, -.555, .400), (FX, -.660, .04)),
        ('hu?', 'body', (.170, .500, 1.020), (.235, .270, .720)), ('hl?', 'hu?', (.235, .270, .720), (HX, .610, .510)), ('hp?', 'hl?', (HX, .610, .510), (HX, .480, .04))])

# ───────────── แผ่น UV ─────────────
def ontail(c, T=curve(TAIL, 40)):
    D = np.linalg.norm(c[:, None] - T[None, :, :3], axis=2); j = D.argmin(1); return (D.min(1) < T[j, 3] * 1.3 + .008) & (j > 4), j

def chart(part, c, n):
    H = HEAD.l(c); nh = n @ HEAD.R; one = np.zeros(len(c), int)
    if part == 'eye': return one + 130
    if part == 'horn':
        j = np.linalg.norm(H[:, None] - HORN[None], axis=2).argmin(1); o = H - HORN[j]; T = np.gradient(HORN, axis=0)[j]; sd = np.cross(T, [0, 0, 1.]); return one + 140, np.where(nh[:, 2] < .3, np.where((o * sd).sum(1) > 0, 1, 2), 0)
    i = one + 2; k = one.copy(); mid = (n[:, 2] < -.2) | ((c[:, 1] < -.62) & (n[:, 1] < -.1)) | ((c[:, 1] > .55) & (n[:, 1] > .1) & (c[:, 2] < 1.12))
    head = (H[:, 1] < -.02) & (H[:, 2] > -.212) & (np.linalg.norm(H - [0, -.27, -.02], axis=1) < .40); i[head] = 1; mid[head] = nh[head, 2] < -.1
    q = EAR.l(c); u, off, d = onstrip(EARPATH, q); ear = (c[:, 1] < -.9) & (q[:, 2] > .030) & (d < .07) & (np.abs(q[:, 0]) < .085); i[ear] = np.where((n @ EAR.R)[ear][:, 1] < 0, 101, 100); mid[ear] = False
    t, tj = ontail(c); A = curve(TAIL, 40)[:, 1:3]; g = np.gradient(A, axis=0)[tj]; o = c[:, 1:] - A[tj]; i[t] = 3; mid[t] = (o[:, 0] * g[:, 1] - o[:, 1] * g[:, 0])[t] > 0
    for base, y0, z0, w, axis in ((110, -.57, .555, .20, [(-.50, .72), (-.55, .48), (-.556, .30), (-.565, .17), (-.60, .06), (-.64, 0)]), (120, .55, .610, .22, [(.30, .72), (.45, .60), (.60, .50), (.60, .40), (.585, .17), (.55, .06), (.50, 0)])):
        ay = np.interp(c[:, 2], [q[1] for q in axis][::-1], [q[0] for q in axis][::-1]); leg = (c[:, 2] < z0) & (np.abs(c[:, 1] - y0) < w) & (c[:, 0] > .10) & ~t; i[leg] = np.where(c[leg, 2] < .090, base + 2, base); i[leg & (n[:, 2] < -.6) & (c[:, 2] < .022)] = base + 1
        pw = i == base + 2; f = pw & (c[:, 1] > ay + .012); k[f] = np.where(c[f, 0] < FX, 1, 2); k[leg & ~pw & (n[:, 0] < -.35)] = 1; inn = (i == 2) & (np.abs(c[:, 1] - y0) < .25) & (c[:, 2] < z0 + .20) & (c[:, 0] < .19) & (n[:, 2] < .3); k[inn] = 1; k[(k == 1) & ~pw & (np.abs(c[:, 1] - y0) < .27) & (c[:, 1] > ay)] = 2
    return i, k, mid

# ───────────── สีหนัง โคลน ─────────────
def paint(sk):
    p, n = sk.p, sk.n; H = HEAD.l(p).astype(F32); nh = n @ HEAD.R.astype(F32); x, y, z = p.T; ax = np.abs(x); h = lambda *q: tuple(HEAD.w(q)); body = sk.on('skin'); hs = sstep(.02, -.05, H[:, 1]) * body; tail, tj = ontail(p); tu = tj / 39.
    segs = [((0, -.5, 1.1), (0, .7, 1.1), (0, 1, -.45)), ((0, -.88, .85), (0, -.70, .60), (0, .3, -1)), ((0, -.98, 1.08), (0, -.7, 1.05), (0, .5, -.6)), (h(0, -.50, 0), h(0, -.02, 0), HEAD.d((0, 1, .05)))]
    for s in (1, -1): segs += [((s * .2, -.62, 1.), (s * .23, -.5, .7), (0, .2, -1)), ((s * .22, -.5, .68), (s * FX, -.56, .1), (0, 0, -1)), ((s * .18, .5, 1.), (s * .235, .28, .74), (0, .25, -1)), ((s * .23, .3, .70), (s * HX, .58, .54), (0, .7, -1)), ((s * HX, .6, .48), (s * HX, .56, .1), (0, 0, -1))]
    t = curve(TAIL, 7)[:, :3]; segs += [(a, b, b - a) for a, b in zip(t[:-1], t[1:])]; f = sk.flow(segs); s1, nf = fur(sk, f, .0105, .050, .16); s2, _ = fur(sk, f, .030, .11, 0, 3); cl = fbm(p, .30, 3, 5); fine = fbm(p, .035, 3, 6)
    nb = bump(sk, lambda q: noise(q, .020, 31) + .6 * noise(q, .011, 32), .0035, .16); nf = unit(nf * .55 + nb * .45)                                                        # หนังหยาบ + ขนบาง
    e = np.abs(H) * np.array([1, 0, 0], F32) + H * np.array([0, 1, 1], F32); de = ell((.1130, -.2010, .0300), (.0310, .0310, .0175), z=-.30, y=.10)[0](*e.T); rim = 1 - sstep(-.001, .0065, de); spot = np.maximum(sstep(.022, .008, segdist(e, (.105, -.262, .034), (.098, -.245, .060))[0]), sstep(.034, .014, segdist(e, (.088, -.150, -.120), (.080, -.120, -.140))[0])) * hs
    nose = sstep(-.462, -.496, H[:, 1] + .25 * (H[:, 2] - .01).clip(0) + .004 * fine) * sstep(-.082, -.060, H[:, 2]) * hs; nost = 1 - sstep(-.001, .007, ell((.049, -.524, -.006), (.0140, .034, .0185), z=.75, y=-.5)[0](*e.T)); lip = sstep(-.30, -.38, H[:, 1]) * sstep(-.050, -.075, H[:, 2] + .006 * fine) * hs; gape = (1 - sstep(.003, .009, np.abs(H[:, 2] - np.interp(-H[:, 1], [.33, .385, .47, .55], [-.072, -.080, -.082, -.078])))) * sstep(-.325, -.36, H[:, 1]) * hs
    earm = np.zeros(len(p), bool); eu = np.zeros(len(p), F32); inner = np.zeros(len(p), F32); ex = np.zeros(len(p), F32)
    for s in (1, -1):
        q = EAR.l(p * np.array([s, 1, 1], F32)); u, off, d = onstrip(EARPATH, q); k = body & (x * s > 0) & (y < -.9) & (q[:, 2] > .012) & (d < .07) & (np.abs(q[:, 0]) < .085); nn = (n * np.array([s, 1, 1], F32)) @ EAR.R.astype(F32); earm |= k; eu[k] = u[k]; ex[k] = q[k, 0]; inner[k] = sstep(.1, -.4, nn[k][:, 1])
    leg = z < .52; hoofm = sstep(.092, .080, z - .30 * ((np.where(y < 0, -.62, .52) - y).clip(0) * 0) + .004 * fine); under = sstep(.1, -.8, n[:, 2]) * (~leg); sock = sstep(.10, .14, z) * np.where(y < 0, sstep(.42, .30, z), sstep(.56, .40, z)) * leg * (.75 + .25 * s2); dorsal = sstep(.3, .95, n[:, 2]) * sstep(.9, 1.15, z)
    q0 = (p - np.array([0, -1.05, 1.0], F32)) @ np.array([0, .47, -.88], F32) + .50 * ax + .010 * fine; chev = np.maximum(sstep(.036, .018, np.abs(q0 - .085)), sstep(.040, .020, np.abs(q0 - .270))) * sstep(.0, .09, 1.04 + (-.58 - y) * .21 - z) * (y < -.62) * sstep(-.215, -.235, H[:, 2] - 9. * (H[:, 1] > -.02))
    pw = p + .13 * np.stack([fbm(p, .19, 3, 81 + i) for i in range(3)], 1).astype(F32); splash = sstep(.06, .38, fbm(pw, .42, 4, 71) - .30 * dorsal - .10 * (y < -.8)); mud = np.clip(np.maximum(sstep(.66, .30, z + .22 * fbm(p, .28, 4, 70)), splash * .8 * (~tail)) * (.72 + .5 * fbm(p, .05, 3, 72)), 0, 1) * body; mud = mud * (1 - hs * .85) * (1 - .9 * earm); crack = sstep(.10, .0, np.abs(noise(p, .040, 73) - .5)) * mud; ao = sk.ao; horn_ = sk.on('horn')
    Hj = np.zeros(int(horn_.sum()), int); hp = e[horn_]
    for a in range(0, len(hp), 200000): Hj[a:a + 200000] = np.linalg.norm(hp[a:a + 200000, None] - HORN[None].astype(F32), axis=2).argmin(1)
    hu = Hj / 59.; ridge = np.abs(np.sin(hu * 74 + .8 * np.sin(hu * 21))); out = []
    for coat in range(2):
        if coat == 0:                                       # เทาดำเคลือบโคลน บั้งคอขาว
            c = np.tile(hexc(0x4c4a4b), (len(p), 1)); c = lerp3(c, hexc(0x3b3839), dorsal * .65); c = lerp3(c, hexc(0x6a6463), np.clip(under * .55 + .25 * cl.clip(0, 1), 0, 1)); c = lerp3(c, hexc(0x5c4a3c), (s1 > .35) * .22 * (1 - hs * .4)); c = lerp3(c, hexc(0xa79f95), np.maximum(sock * .72, chev * .85)); c = lerp3(c, hexc(0x9c948b), np.maximum(spot * .75, lip * .75)); mc, mc2, nosec, rimc, ho, ho2, ear_in = hexc(0x857763), hexc(0x64574a), hexc(0x262223), hexc(0x231f1f), hexc(0x443d39), hexc(0x1d1a19), hexc(0x6d5a55); iris = (.20, .11, .06); tuft = hexc(0x1c1919); hoofc = hexc(0x2c2826)
        else:                                               # ควายเผือก ชมพู ขนครีม
            c = np.tile(hexc(0xcf9f8b), (len(p), 1)); c = lerp3(c, hexc(0xdfc0a6), dorsal * .55); c = lerp3(c, hexc(0xd8988a), np.clip(under * .7 + .3 * cl.clip(0, 1), 0, 1)); c = lerp3(c, hexc(0xe6cab2), sstep(.0, .8, s1) * .22); c = lerp3(c, hexc(0xe6c9b4), np.maximum(sock * .4, chev * .55)); c = lerp3(c, hexc(0xd9907f), np.maximum(lip * .6, spot * .3)); mc, mc2, nosec, rimc, ho, ho2, ear_in = hexc(0xa58a6d), hexc(0x86704f), hexc(0xc47d72), hexc(0x9c5f57), hexc(0xbda17a), hexc(0x6d553f), hexc(0xd58d80); iris = (.42, .36, .36); tuft = hexc(0xe0c7a6); hoofc = hexc(0x8a7050)
        c = c * (1 + s1 * .05 + s2 * .022 + fine * .07 + cl * .05)[:, None]; c = lerp3(c, lerp3(np.tile(mc, (len(p), 1)), mc2, sstep(-.3, .5, fine)), mud * .82); c = c * (1 - crack * .22)[:, None]
        k = tail & (tu > .60); c[k] = lerp3(c[k], tuft, sstep(.60, .68, tu[k])) * (1 + s1[k] * .25)[:, None]; ei = lerp3(np.tile(ear_in, (len(p), 1)), ear_in * .5, sstep(.35, .05, eu)); ei = lerp3(ei, hexc(0xb5aa9d) if coat == 0 else hexc(0xf0dcc6), sstep(.030, .056, np.abs(ex)) * .7 + .25 * (s1 > .3)); c = lerp3(c, ei, inner * sstep(1., .85, eu))
        c = lerp3(c, rimc, rim * .9); c = lerp3(c, nosec * (1 + .25 * noise(p, .010, 9))[:, None], nose); c = lerp3(c, nosec * .35, nost); c = lerp3(c, rimc * .6, gape * .8); c = lerp3(c, hoofc * (1 + .20 * fine + .10 * np.sin(z * 420))[:, None], hoofm * leg * .92); c = lerp3(c, mc, hoofm * leg * np.clip(.35 + .5 * fine, 0, .6))
        c[horn_] = lerp3(np.tile(ho, (len(hu), 1)), ho2, sstep(.35, .92, hu)) * (.70 + .38 * ridge * (1 - sstep(.5, .85, hu)) + .30 * sstep(.5, .85, hu) + .10 * fine[horn_])[:, None]
        c = c * mix(1, np.clip(ao, 0, 1) ** 1.1, .60)[:, None]; k = sk.on('eye'); c[k] = paint_eye(sk, k, HEAD.w(EYES[0][0]), HEAD.d(GAZE), .92, .42, iris, (.36, .28, .25), slit=.62, glint=.15); out.append(c)
    smoothk = np.maximum.reduce([nose * .6, rim, hoofm * leg * .7, (~body) * 1.]); return out, unit(lerp3(nf, n, smoothk))

def clips(m):
    q = Quad(m, (FX, -.712, 0), (HX, .428, 0), (FX, -.630, 0), (HX, .510, 0)); P = q.rig.pose; W = q.rig.W; ix = q.rig.ix; trunk = (W[:, ix['body']] + W[:, ix['chest']]) > .6
    def ears(p, a, b): p.set('earL', x=.0, z=a, y=.25 * abs(a)); p.set('earR', z=-b, y=-.25 * abs(b)); return p
    def swish(p, t, k=1., n=2): p.set('tail1', z=.20 * k * wave(t, 0, n), y=0, x=.03); p.set('tail2', z=.42 * k * wave(t, -.13, n), x=.04)
    def idle(t):
        p = P(); br = wave(t, 0, 2); look = keys(t, [(0, 0), (.15, .0), (.30, .18), (.50, .16), (.65, -.10), (.85, -.10), (1, 0)]); p.t[:] = (.012 * wave(t, .1), 0, -.012 + .003 * br); p.set('body', y=.008 * wave(t, .1)); p.set('chest', x=-.004 * br, y=-.008 * wave(t, .1)); p.set('neck', x=.05 + .015 * br, z=look * .5); p.set('head', x=.03 + .05 * pulse(t, .42, .16), z=look * .6, y=look * .25); ears(p, .55 * (pulse(t, .20, .035) + pulse(t, .27, .035)) + .08 * wave(t, .3), .55 * (pulse(t, .62, .035) + pulse(t, .69, .035)) + .08 * wave(t, .1)); swish(p, t, 1.2, 2); return q.plant(p)
    def eat(t):
        p = P(); ch = wave(t, 0, 4); sw = wave(t, .1); p.t[:] = (0, .02, -.050); p.set('body', x=.045); p.set('chest', x=.15); p.set('neck', x=.98, z=.10 * sw); p.set('head', x=.16 + .045 * ch + .10 * pulse(t, .5, .2), z=.14 * sw, y=.05 * ch); ears(p, .35 * pulse(t, .3, .05), .35 * pulse(t, .75, .05)); swish(p, t, .9, 1); q.foot(p, 'fL', y=-.13); q.foot(p, 'fR', y=.10); q.plant(p, 'h'); p.drop('neck', 'x', -.35, .5, z=.012, sel=p.sub('head')); return p
    def lie():
        """หมอบ พับขาหน้าใต้อก ขาหลังเบนออกข้าง"""
        p = P(); p.set('body', x=-.02, y=.10); p.set('chest', x=.03, y=-.05); p.set('neck', x=.22, z=.05); p.set('head', x=-.05)
        for sd, sx in (('L', 1), ('R', -1)): p.level('fu' + sd, x=.10, y=-.52 * sx); p.level('fl' + sd, x=-1.05, y=-.22 * sx, z=-.12 * sx); p.level('fp' + sd, x=1.52, y=-.05 * sx, z=-.15 * sx); p.level('hu' + sd, x=-.30, y=-.50 * sx - .10); p.level('hl' + sd, x=.22, y=-.35 * sx, z=-.10 * sx); p.level('hp' + sd, x=-1.42, z=-.20 * sx)
        p.t[2] = -.48; p.ground(.0, trunk); p.set('tail1', x=-.10, z=.35); p.set('tail2', x=.6, z=.5)
        for sd in 'LR': p.drop('fl' + sd, 'x', -.5, .5, sel=p.sub('fp' + sd)); p.drop('hl' + sd, 'x', .5, -.5, sel=p.sub('hp' + sd))
        p.drop('tail2', 'x', 1.2, -.6)
        return p
    base = lie()
    def sleep(t):
        br = wave(t, 0, 2); p = blend(base, base, 0.); p.mul('chest', x=.006 * br); p.mul('neck', x=-.006 * br + .10 * pulse(t, .5, .3)); p.mul('head', x=.10 * pulse(t, .5, .3)); p.mul('earL', z=.5 * pulse(t, .3, .035)); p.mul('earR', z=-.5 * pulse(t, .7, .035)); p.mul('tail2', z=.10 * wave(t)); return p
    def down():
        p = P(); p.set('body', y=1.38); p.set('chest', x=.05, y=.05); p.set('neck', x=.05, z=.0); p.set('head', x=.05, y=.12); p.set('tail1', x=-.05); p.set('tail2', x=.05)
        for sd, up in (('L', 0), ('R', 1)): p.set('fu' + sd, x=-.22 + .20 * up); p.set('fl' + sd, x=.10 - .25 * up); p.set('fp' + sd, x=.15 + .15 * up); p.set('hu' + sd, x=.20 - .20 * up); p.set('hl' + sd, x=-.10 + .2 * up); p.set('hp' + sd, x=.10)
        p.t[:] = (.25, 0, -.65); p.ground(.0, trunk)
        for n, a, u, v in (('neck', 'z', -.6, .6), ('fuL', 'y', .6, -.6), ('huL', 'y', .6, -.6), ('fuR', 'y', .1, -.55), ('huR', 'y', .1, -.55), ('tail1', 'z', .9, -.9)): p.drop(n, a, u, v, sel=p.sub(n[0] + 'l' + n[2]) if n[1] == 'u' else None)
        return p
    end = down()
    def die(t):
        a = P(); k = ease(t / .32); a.t[:] = (.03 * k, .02 * k, -.20 * k); a.set('body', x=.06 * k, y=.08 * k); a.set('chest', x=.12 * k); a.set('neck', x=.35 * k); a.set('head', x=.15 * k)
        for kk in ('fL', 'fR', 'hL', 'hR'): q.foot(a, kk, dx=.05 * k, y=(-.06 if kk[0] == 'f' else .04) * k)
        if t < .20: return a
        w = min(1., (t - .20) / .52) ** 1.9; p = blend(a, end, w)
        if w < 1: p.t[2] += max(0, -p.skin()[:, 2].min())
        if t > .72: b = abs(math.exp(-(t - .72) * 14) * math.sin((t - .72) * 34)); p.mul('neck', z=-.08 * b); p.mul('fuR', y=.08 * b); p.mul('huR', y=.08 * b)
        return p
    wo = {'hL': 0., 'fL': .23, 'hR': .5, 'fR': .73}; ro = {'hL': 0., 'hR': .12, 'fR': .44, 'fL': .58}; ew = lambda p, t: ears(p, .10 * wave(t, .1, 2), .10 * wave(t, .1, 2))
    make_clips(m, [('idle', 120, 1, 0, idle), ('walk', 36, 1, .78, q.walk(36, .78, .66, wo, lift=(.085, .070), pitch=((.42, .95, -.06), (.40, .70, -.05)), mid=(.030, -.010), bob=.010, sway=.012, nod=.035, low=.022, tail=.10, roll=.018, yaw=.035, neck=.06, extra=ew)), ('run', 18, 1, 4.4, q.gallop(18, 4.4, .30, ro, flex=.10, lift=(.16, .11), pitch=((.45, 1.15, -.05), (.45, .90, -.05)), mid=(.070, .0), hop=.045, low=.055, pit=.06, neck=.42, head=.28, tail=(.75, .15), knee=.20, extra=lambda p, t: ears(p, -.45, -.45))), ('eat', 90, 1, 0, eat), ('sleep', 120, 1, 0, sleep), ('die', 36, 0, 0, die)])

def build(S=1024):
    c = sculpt(); lo, hi_ = (0, -1.60, -.02), (.45, .98, 1.36); hi = c.mesh('skin_hi', lo, hi_, .0060); src = c.mesh('src', lo, hi_, .0075, fine=False); log('ปั้น', len(hi.data.vertices)); e = np.array(EYES[0][0]); jt = np.array([[.225, -.50, .70], [.19, -.555, .40], [.235, .27, .72], [HX, .61, .51], [FX, -.565, .15], [HX, .58, .15]])
    def dens(v, d1=False):
        H = HEAD.l(v); w = np.ones(len(v)); hd = (H[:, 1] < -.01) & (np.linalg.norm(H - [0, -.27, -.02], axis=1) < .36); w[hd] = 3.5 if d1 else 5; q = EAR.l(v); w[(q[:, 2] > .01) & (v[:, 1] < -.9) & (np.abs(q[:, 1]) < .08) & (v[:, 0] > .11)] = 5; w[v[:, 2] < .10] = 3 if d1 else 5
        if not d1: w[np.linalg.norm(H - e, axis=1) < .036] = 18
        return w * (1 + (2. if d1 else 2.5) * np.exp(-(np.linalg.norm(v[:, None] - jt[None], axis=2).min(1) / .075) ** 2)) * np.where(ontail(v)[0], 2.2, 1.)
    P = [sculpted('skin', hi, src, 2330, 640, dens, cage=.030, dens1=lambda v: dens(v, True), lim=.025)]; delete(src); log('LOD0')
    v, f = horn(260, 48, True); a, b, _ = mirror(v, f); hh = mesh_np('horn_hi', a, b); v, f = horn(17, 8); P.append(Piece('horn', hh, v, f, 72, bone='head', cage=.012))
    q, r = EYES[0]; q, g = HEAD.w(q), HEAD.d(GAZE); hv, hf = eyecap(q, r, g, 32, 14, 1.3); a, b, _ = mirror(hv, hf); eh = mesh_np('eye_hi', a, b); v, f = eyecap(q, r * 1.015, g, 9, 2, 1.15); P.append(Piece('eye', eh, v, f, 9, bone='head', cage=.006))
    m = Model('buffalo', S, P, chart, {1: 1.55, 100: 1., 101: 1., 130: 3., 140: 1.05, 111: .4, 121: .4, 112: 1.3, 122: 1.3, 3: .9}, margin=.005); sk = m.bake(S * SS, 12); log('เบค', len(sk.p)); cols, nf = paint(sk); log('ทาสี')
    for i, c_ in enumerate(cols): sk.save(f'buffalo_c{i}', c_, S)
    sk.save_n('buffalo', nf, S); bones, tails = rig()
    def fix(v, W, ix):
        for s, nm in ((1, 'earL'), (-1, 'earR')): q = EAR.l(v * [s, 1, 1]); u, off, d = onstrip(EARPATH, q); k = (v[:, 0] * s > 0) & (v[:, 1] < -.9) & (q[:, 2] > -.02) & (d < .08) & (np.abs(q[:, 0]) < .09); t = sstep(.0, .055, q[k, 2]); W[k] = 0; W[k, ix[nm]] = t; W[k, ix['head']] = 1 - t
        hold(v, W, ix, [('hu', 'body', .97, 1.15, .50, .9), ('fu', 'chest', 1.02, 1.20, -.62, 0)]); T = curve(TAIL, 40)[:, :3]; t, j = ontail(v); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(T, axis=0), axis=1))][j]; W[t] = 0; a = sstep(.05, .16, s[t]); b = sstep(.24, .48, s[t]); W[t, ix['body']] = 1 - a; W[t, ix['tail1']] = a * (1 - b); W[t, ix['tail2']] = a * b
    weigh(m, bones, tails, ('earL', 'earR'), fix, reach=[('fp', 'fl', .10, .16), ('fl', 'fu', .11, .19), ('fu', 'chest', .15, .25), ('hp', 'hl', .10, .16), ('hl', 'hu', .13, .22), ('hu', 'body', .19, .32)]); export('buffalo', [('body', [m.low0, m.low1], 0)], bones, {'skins': 2}); clips(m); return m
