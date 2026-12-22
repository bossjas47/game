"""นกตัวเล็ก: นกเอี้ยง (น้ำตาลหัวดำ ปากเหลือง) กับนกพิราบเทา ใช้เมชเดียวกัน ยาว ~0.25 ม.
ปั้นตอนกางปีก แล้วพับด้วยกระดูกสามท่อน: ต้นแขน+ปลายแขนม้วนแผ่นขนในโอบลงข้างลำตัว, มือหมุนขนปลายปีกเก็บไปด้านหลังใต้แผ่นใน"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animals_kit import *
from animals_fowl import K, legs, necks, Biped

BODY = Frame((0, 0, .090), x=-.34)                                     # แกนลำตัว: -y ไปทางอก
HEAD = Frame((0, -.082, .152), x=.05); EYES = [((.0112, -.0062, .0030), .0036)]; GAZE = (1, -.25, .04)
k = K(H=HEAD, body=BODY, knee=(.0145, .001, .063), hock=(.0155, .015, .0400), ank=(.0155, .005, .0066), foot=.47, neck=[(0, -.036, .104, .0215, .0250), (0, -.058, .124, .0165, .0190), (0, -.071, .139, .0138, .0155), (0, -.080, .149, .0125, .0140)])
SPAN = np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1.]])                    # แผ่นปีกกาง: x ท้องถิ่น = ไปข้างหน้า, y = ออกปลายปีก, z = ขึ้น
SWEEP = .33; INNER = Frame(BODY.w((0, -.012, 0)), R=BODY.R @ SPAN); WRIST = np.array([.045, -.026, .0220]); HAND = Frame(BODY.w(WRIST), R=BODY.R @ rz(SWEEP) @ SPAN)
IPATH = curve([(.007, .0220), (.020, .0266), (.034, .0276), (.046, .0266), (.057, .0246)], 14); IROW = [(0, .003, .044, .0022, -3), (.25, .018, .055, .0022, -3), (.6, .027, .057, .0019, -3), (.88, .025, .052, .0016, -3), (1, .018, .040, .0014, -3)]
HPATH = curve([(-.008, 0), (.030, .0010), (.070, .0002), (.110, -.0022), (.144, -.0055)], 18); HROW = [(0, .005, .018, .0015, -2), (.2, .0115, .034, .0017, -2), (.45, .0130, .036, .0015, -2), (.7, .0100, .028, .0013, -2), (.9, .0050, .015, .0011, -2), (1, .0020, .005, .0010, 0)]
TPATH = curve([(.050, .0060), (.075, .0050), (.105, .0038), (.138, .0030)], 14); TROW = [(0, .0110, .0110, .0050, 0), (.3, .0135, .0135, .0034, -3), (.7, .0185, .0185, .0021, -3), (1, .0210, .0210, .0014, -2)]
BILL = [(-.0125, .0022, .0058, .0056), (-.0215, .0012, .0041, .0038), (-.0300, -.0014, .0025, .0023), (-.0365, -.0048, .0011, .0010)]        # จะงอยบน (y, z, รัศมี x, รัศมี z)

def sculpt():
    c = Clay(); H = HEAD
    c.add(loft([(-.064, .010, -.010, .011), (-.052, .0205, -.0215, .0195), (-.032, .0268, -.0305, .0258), (-.006, .0280, -.0340, .0270), (.020, .0245, -.0310, .0240), (.042, .0186, -.0215, .0176), (.060, .0136, -.0110, .0120), (.076, .0095, -.0030, .0080)], (.012, .012)), .004, BODY)
    c.add(strip(TPATH, TROW, edge=.5, tip=.06), .006, BODY); c.add(limb(k.neck, 30), .014)
    c.add(ell((0, .000, .002), (.0148, .0190, .0152)), .006, H); c.add(ell((.0060, -.0070, -.0040), (.0082, .0110, .0085)), .004, H, True); c.add(ell((.0088, -.0060, .0062), (.0050, .0068, .0042)), .003, H, True); c.cut(ell((.0142, -.0064, .0030), (.0042, .0046, .0035)), .0005, H, True)
    c.add(limb([(0, *b[:2], *b[2:]) for b in BILL], 12), .0022, H); c.cut(ell((.0030, -.0190, .0034), (.0012, .0026, .0008), z=-.3), .0004, H, True); legs(c, k); return c

def beak(): c = Clay(); c.add(limb([(0, -.0090, -.0048, .0052, .0026), (0, -.0200, -.0034, .0037, .0019), (0, -.0290, -.0042, .0021, .0013), (0, -.0346, -.0060, .0010, .0008)], 10), .001, HEAD); return c
def wing():
    a = Clay(); a.add(strip(IPATH, IROW, edge=.45, tip=.05), .001, INNER, True); b = Clay(); b.add(strip(HPATH, HROW, edge=.45, tip=.05), .001, HAND, True); return a, b

# ───────────── แกนวัด: จะงอย ขนตัว คอ ─────────────
def billr(H): B = np.array(BILL); q = -H[:, 1]; f = lambda i: np.interp(q, -B[:, 0], B[:, i]); return np.hypot(H[:, 0] / f(2), (H[:, 2] - f(1)) / f(3)) + np.maximum(0, H[:, 1] + .0150) * 400      # ≈1 บนผิวจะงอย
def feathered(v):
    f = k.foot; ay = np.interp(v[:, 2], [0, k.ank[2], k.hock[2], k.knee[2]], [k.ank[1], k.ank[1], k.hock[1], k.knee[1]]); leg = sstep(k.hock[2] + .009, k.hock[2] + .001, v[:, 2]) * (np.hypot(np.abs(v[:, 0]) - k.hock[0], (v[:, 1] - ay) * .8) < .026 * f); leg = np.maximum(leg, v[:, 2] < k.ank[2] * 1.5); return sstep(1.20, 1.40, billr(HEAD.l(v))) * (1 - leg)
def neckw(v): a, b, c = necks(k); d1, d2 = unit(b - a), unit(c - b); s3 = (v - c) @ d2 + 1.2 * np.maximum(0, -HEAD.l(v)[:, 1] - .008); return sstep(-.014, .016, (v - a) @ d1), sstep(-.011, .013, (v - b) @ d2), sstep(-.007, .005, s3)
def flat(p): return np.abs(p[:, :1]) * [1, 0, 0] + p * [0, 1, 1]        # พับข้างขวามาฝั่งซ้าย

# ───────────── โครงกระดูก (20 ท่อน) ─────────────
def rig():
    a, b, c = necks(k); H = HEAD; f = k.foot; (x0, y0, z0) = k.ank; B = BODY.w
    rows = [('body', '', (0, .004, .088), (0, .05, .080)), ('neck1', 'body', a, b), ('neck2', 'neck1', b, c), ('head', 'neck2', c, H.w((0, -.016, .003))), ('beak', 'head', H.w((0, -.0085, -.0040)), H.w((0, -.033, -.006))), ('tail', 'body', B((0, .058, .004)), B((0, .125, .003))),
            ('wing1?', 'body', B((.011, -.016, .0245)), B((.030, -.016, .0275))), ('wing2?', 'wing1?', B((.030, -.016, .0275)), B(WRIST)), ('wing3?', 'wing2?', B(WRIST), HAND.w((0, .130, -.004))),
            ('thigh?', 'body', (k.knee[0] - .001, k.knee[1] - .006, k.knee[2] + .006), k.hock), ('shank?', 'thigh?', k.hock, k.ank), ('foot?', 'shank?', k.ank, (x0, y0 - .012 * f, z0 * .55)), ('toe?', 'foot?', (x0, y0 - .012 * f, z0 * .55), (x0, y0 - .056 * f, .002))]
    return sided(rows)

# ───────────── แผ่น UV ─────────────
def chart(part, c, n):
    f = k.foot; (hx, hy, hz), (x0, y0, z0) = k.hock, k.ank; H = HEAD.l(c); nh = n @ HEAD.R; b = BODY.l(c); nb = n @ BODY.R; one = np.zeros(len(c), int)
    if part == 'eye': return one + 130
    if part == 'beak': return np.where(nh[:, 2] > .35, 6, 5), 0, nh[:, 2] < -.2
    if part in ('arm', 'hand'): return np.where(n @ (INNER if part == 'arm' else HAND).R[:, 2] > 0, 100, 101) + 2 * (part == 'hand')
    i = one + 2; cut = one.copy(); a1, a2, a3 = neckw(c); mid = ((n[:, 1] < -.1) & (a1 > .02)) | ((nb[:, 2] < .15) & (a1 < .5) & (b[:, 1] < 0)) | ((nb[:, 2] < -.1) & (b[:, 1] >= 0)); head = (a3 > .5) & (a1 > .5) | (H[:, 1] < -.011); i[head] = 1; mid[head] = nh[head, 2] < -.12
    t = (b[:, 1] > .060) & (nb[:, 2] < 0); i[t] = 3; mid[t] = False
    ay = np.interp(c[:, 2], [0, z0, hz, k.knee[2]], [y0, y0, hy, k.knee[1]]); leg = (c[:, 2] < hz + .008) & (np.abs(c[:, 1] - ay) < .05 * f) & (np.abs(c[:, 0] - hx) < .032 * f); foot = (c[:, 2] < z0 * 1.35) & (c[:, 0] > .002); i[leg | foot] = 110; near = (c[:, 2] < hz + .014) & (np.abs(c[:, 1] - ay) < .062 * f) & (np.abs(c[:, 0] - hx) < .036 * f); inn = near & (c[:, 0] < np.interp(c[:, 2], [0, z0, hz, k.knee[2]], [x0, x0, hx, k.knee[0]])); cut[inn] = np.where(c[inn, 1] < ay[inn], 1, 2)
    i[foot] = np.where(n[foot, 2] > -.12, 112, 111); cut[foot] = 0; return i, cut, mid

# ───────────── ขนนก ─────────────
def quills(sk):
    """กลุ่ม: 0 หลัง 1 คอ-หัว 2 อก-ท้อง 3 น่อง 5 หาง 10 ขนคลุมเล็ก 11 กลาง 12 ใหญ่ 13 ขนปีกใน 14 ขนปลายปีก 16 ขนคลุมปลายปีก 17 ขนไหล่ชั้นใน 18 พื้นใต้ขน"""
    p, n = sk.p, sk.n; x, y, z = p.T; Q = Quills(sk); b = BODY.l(p); nb = n @ BODY.R.astype(F32); a1, a2, a3 = neckw(p); A, B, C_ = necks(k); skin = sk.on('skin'); f = k.foot; ax = BODY.d((0, 1, 0)); hz = k.hock[2]
    segs = [(C_, B, unit(B - C_)), (B, A, unit(A - B)), (HEAD.w((0, -.012, .004)), C_, HEAD.d((0, 1, -.1))), (BODY.w((0, -.045, 0)), BODY.w((0, -.03, -.01)), BODY.d((0, .8, -.6))), (BODY.w((0, -.01, 0)), BODY.w((0, .07, .004)), ax)] + [((s * k.knee[0], k.knee[1], k.knee[2] - .008), (s * k.hock[0], k.hock[1], hz + .004), unit(np.array(k.hock) - k.knee)) for s in (1, -1)]
    F_ = sk.flow(segs, 4.); fe = feathered(p) > .5; tail = skin & (b[:, 1] > .066); g = np.zeros(len(p), int); thigh = (z < k.knee[2] - .002) & (np.abs(np.abs(x) - k.hock[0]) < .030 * f) & (np.abs(y - np.interp(z, [hz, k.knee[2]], [k.hock[1], k.knee[1]])) < .042 * f)
    g[nb[:, 2] < .10] = 2; g[thigh] = 3; tn = np.clip((a1 + a2 + a3) / 3, 0, 1); g[tn > .10] = 1; L, w = np.full(len(p), .0170, F32), np.full(len(p), .0115, F32); r = g == 2; L[r], w[r] = .0155, .0108; r = g == 3; L[r], w[r] = .0095, .0064; r = g == 1; L[r], w[r] = mix(.0160, .0070, tn[r] ** .8), mix(.0105, .0050, tn[r] ** .8)
    ph = (p @ unit(ax - np.array([0, 0, .5]))).astype(F32) + np.where(g == 3, -.01, 0); Q.scatter(skin & fe & ~tail, (L, w), F_, ph, g, 5, sh=.0008)
    # ── หาง 6 คู่ เส้นกลางทับเส้นนอก
    i = np.nonzero(skin & (b[:, 1] > .052))[0]; q = np.c_[b[i, 1], b[i, 0]]
    def put(i, q, a, e, w, g, D, **kw):
        """ประทับขนจาก a ไป e ในพิกัดแผ่น (ตามยาว, ขวาง), D = ทิศสามมิติของสองแกนนั้น"""
        a, e = np.array(a, float), np.array(e, float); d = e - a; l = np.linalg.norm(d); d = d / l; r = q - a; Q.stamp(i, r @ d, r @ np.array([-d[1], d[0]]), l, w, g, (0, e[0], e[1]), tuple(D[0] * d[0] + D[1] * d[1]), sh=.0007, **kw)
    T = (BODY.d((0, 1, 0)), BODY.d((1, 0, 0)))
    for j in range(5, -1, -1):
        for s in (1, -1): put(i, q, (.050, s * .0012 * j), (.1392 - .0012 * j, s * (.0015 + .0034 * j)), .0092, 5, T, tip=.14)
    # ── แผ่นขนใน (แขน) พิกัด (ออกปลายปีก, ไปข้างหน้า)
    i = np.nonzero(sk.on('arm'))[0]; q = INNER.l(flat(p[i])); q = np.c_[q[:, 1], q[:, 0]]; T = (INNER.R[:, 1], INNER.R[:, 0]); tr = lambda s: float(pchip([r[0] for r in IROW], [r[2] for r in IROW], [np.clip((s - .007) / .050, 0, 1)])[0, 0])
    put(i, q, (.030, .06), (.030, -.09), .16, 13, T, tip=.02)
    for j in range(9): s = .0555 - .0056 * j; put(i, q, (s, .006), (s - .0010, -tr(s) * 1.005 + .0006 * (j % 2)), .0112, 13, T, tip=.18)
    for j, (s, l) in enumerate(((.0215, .048), (.0160, .043), (.0110, .037))): put(i, q, (s, .010), (s - .0005, -l), .0145, 17, T, tip=.30)
    for (h0, h1, g_, m, w_) in ((.012, -.0265, 12, 8, .0098), (.018, -.0080, 11, 8, .0100), (.022, .0040, 10, 8, .0098), (.027, .0130, 10, 8, .0100), (.032, .0205, 10, 8, .0100)):
        for j in range(m): s = .0585 - .0072 * j - (.0034 if g_ == 11 or h0 == .027 else 0); put(i, q, (s, h0), (s - .0004, h1 + .0012 * math.sin(j * 2.3)), w_, g_, T)
    # ── ขนปลายปีก (มือ) เส้นนอกสุดอยู่ล่างสุด
    i = np.nonzero(sk.on('hand'))[0]; q = HAND.l(flat(p[i])); q = np.c_[q[:, 1], q[:, 0]]; T = (HAND.R[:, 1], HAND.R[:, 0]); tr = lambda s: float(pchip([r[0] for r in HROW], [r[2] for r in HROW], [np.clip((s + .008) / .152, 0, 1)])[0, 0])
    put(i, q, (-.03, 0), (.18, 0), .14, 18, T, tip=.02)
    for j, s in enumerate((.1452, .1440, .1385, .1290, .1165, .1020, .0865, .0705, .0545, .0390, .0240)): put(i, q, (.050 - .0048 * j, .0050 - .0002 * j), (s, -tr(s) * 1.01 + (.0040 if j == 0 else 0)), .0135 if j < 8 else .0150, 14, T, tip=.20, sharp=1.7)
    for j in range(9): s = .046 - .0062 * j; put(i, q, (s, .0085), (s + .030 - .0021 * j, -.0085 - .0016 * j), .0090, 16, T, tip=.35)
    for j in range(9): s = .060 - .0078 * j; put(i, q, (s, .0150), (s + .016, .0012), .0085, 10, T, tip=.4)
    return Q.done(), F_, dict(a1=a1, a2=a2, a3=a3, tn=tn, b=b, nb=nb, fe=fe)

def paint(sk):
    Q, F_, M = quills(sk); p, n = sk.p, sk.n; x, y, z = p.T; N = len(p); H = HEAD.l(p).astype(F32); nh = n @ HEAD.R.astype(F32); u, v, e, gr, rn = Q.u, Q.v, Q.e, Q.grp, Q.rnd; has = Q.id >= 0; b, nb, tn = M['b'], M['nb'], M['tn']; skin, beak_, f = sk.on('skin'), sk.on('beak'), k.foot; hz = k.hock[2]; x0, y0, z0 = k.ank
    s1, nf = fur(sk, F_, .0012, .006, .20, 2); s2, _ = fur(sk, F_, .003, .010, 0, 4); cl = fbm(p, .03, 3, 5); av = np.abs(v); edge = 1 - sstep(0, .34, e); shaft = (1 - sstep(.03, .15, av)) * sstep(1, .8, u); ao = np.clip(sk.ao, 0, 1); wing_ = gr >= 10; aH = flat(H)
    per = .0052 * f; ang = np.arctan2(np.abs(x) - x0, y0 - y); rad = np.hypot(np.abs(x) - x0, y - y0); hs = lambda q: np.abs(((np.where(q[:, 2] > z0 * 1.4, q[:, 2], z0 * 1.4 + np.hypot(np.abs(q[:, 0]) - x0, q[:, 1] - y0)) / per) % 1) - .5) * -2; line = sstep(.70, .98, -hs(p)); bw = np.maximum(sstep(1.42, 1.22, billr(H)) * skin * (H[:, 1] < -.0125), beak_); lw = (1 - feathered(p)) * (z < hz + .014) * skin; claw = (z < z0 * 1.2) * (rad > .92 * np.interp(np.abs(ang), [0, .25, .5, 2.2, 3.1], [.056, .050, .045, .030, .029]) * f)
    nrm = Q.normal(.13, .18, .40); nrm = unit(nrm + (nf - n) * .5 * has[:, None]); nrm = np.where((lw > .5)[:, None], bump(sk, hs, .0006, .12), nrm); nrm = np.where(((bw > .5) | sk.on('eye') | ~has & (lw < .5))[:, None], n, nrm).astype(F32); out = []; tone = lambda c: np.tile(hexc(c), (N, 1))
    for coat in range(2):
        r0 = rn[:, 0]; j = (1 + (r0 - .5) * .16)[:, None]
        if coat == 0:                                       # นกเอี้ยงสาริกา
            c = lerp3(tone(0x5d4131), hexc(0x7c5843), (gr == 2) * 1.); c = lerp3(c, hexc(0x86644f), (gr == 3) * .8); c = lerp3(c, hexc(0xddd5c6), sstep(.030, .052, b[:, 1]) * sstep(.05, -.35, nb[:, 2]) * (b[:, 1] < .075)); c = lerp3(c, c * .72, (1 - edge) * sstep(.3, .8, u) * .5 * has); c = lerp3(c, c * 1.28 + .02, edge * sstep(.5, .9, u) * .5 * has)
            hd = sstep(.10, .34, tn + .03 * s2); c = lerp3(c, lerp3(tone(0x1b191c), hexc(0x2f2f38), edge * .5 + .15 * s1), hd)
            c = np.where(np.isin(gr, (10, 11))[:, None], lerp3(tone(0x5e4232), hexc(0x7d5c46), edge * sstep(.45, .9, u) * .8), c); c = np.where((gr == 12)[:, None], lerp3(tone(0x4b3528), hexc(0x745540), edge * .7), c); c = np.where((gr == 17)[:, None], lerp3(tone(0x4a3529), hexc(0x7a5a44), edge * .7), c); c = np.where((gr == 13)[:, None], lerp3(tone(0x2a201c), hexc(0x5c4333), edge * .6 * (v > 0) + (v > .25) * .35), c)
            c = np.where(np.isin(gr, (14, 18))[:, None], lerp3(tone(0x1d191a), hexc(0x4a382e), edge * .45 * (gr == 14)), c); pw = (gr == 14) * sstep(.50, .42, u + .03 * s2) * (HAND.l(flat(p))[:, 0] < .006); c = lerp3(c, hexc(0xe9e4d8), np.maximum(pw, gr == 16)); c = lerp3(c, hexc(0xb9b2a4), ((gr == 16) | (pw > .5)) * edge * .45); c = np.where((gr == 5)[:, None], lerp3(tone(0x1c181a), hexc(0x3a2f2b), edge * .5), c); c = lerp3(c, hexc(0xe6e1d6), (gr == 5) * sstep(.86, .90, u + .10 * np.abs(b[:, 0]) / .02 - .02))
            bill, bill2, leg, iris, scl = 0xd9a126, 0xb98a2c, 0xc2912e, (.46, .20, .11), (.30, .24, .18)
        else:                                               # นกพิราบ
            c = lerp3(tone(0x9aa1ab), hexc(0x868d99), (gr == 2) * 1.); c = lerp3(c, hexc(0x949ba6), (gr == 3) * .9); c = lerp3(c, hexc(0xd3d6d9), sstep(.028, .044, b[:, 1]) * sstep(.1, .5, nb[:, 2]) * (b[:, 1] < .068)); c = lerp3(c, c * .84, (1 - edge) * sstep(.3, .8, u) * .5 * has); c = lerp3(c, c * 1.12 + .02, edge * sstep(.5, .9, u) * .6 * has)
            nk = sstep(.08, .28, tn + .03 * s2); hd = sstep(.66, .84, tn); ir = lerp3(tone(0x6c4f74), hexc(0x3e7060), np.clip(sstep(.30, .52, tn + .05 * cl) + .35 * (u > .55) * (tn > .25), 0, 1)); ir = lerp3(ir, ir * 1.5 + .04, edge * sstep(.4, .9, u) * .7); c = lerp3(c, ir, nk * .85); c = lerp3(c, lerp3(tone(0x596474), hexc(0x6d7887), edge * .5), hd)
            cv = lerp3(tone(0xa6adb7), hexc(0xc0c5cc), edge * sstep(.4, .9, u) * .8); bar = hexc(0x26282d); c = np.where(np.isin(gr, (10, 11, 17))[:, None], cv, c); c = np.where((gr == 17)[:, None], lerp3(c, bar, sstep(.52, .60, u) * sstep(.86, .80, u) * .9), c); c = np.where((gr == 12)[:, None], lerp3(cv, bar, sstep(.56, .66, u)), c); c = np.where((gr == 13)[:, None], lerp3(lerp3(tone(0x969da8), hexc(0xb2b8c0), edge * .5), bar, sstep(.66, .72, u) * sstep(.97, .92, u)), c)
            c = np.where((gr == 14)[:, None], lerp3(lerp3(tone(0x858d98), hexc(0x3d4149), sstep(.45, .95, u)), hexc(0xa9b0b9), edge * .4 * (u < .8)), c); c = np.where((gr == 18)[:, None], tone(0x59606b), c); c = np.where((gr == 16)[:, None], lerp3(tone(0x969da8), hexc(0xb4bac2), edge * .6), c); c = np.where((gr == 5)[:, None], lerp3(lerp3(tone(0x7e8691), hexc(0xa0a7b0), edge * .4), hexc(0x2b2e35), sstep(.74, .80, u) * sstep(1., .94, u)), c)
            bill, bill2, leg, iris, scl = 0x4b484c, 0x353338, 0xb1544c, (.86, .36, .10), (.55, .50, .46)
        c = lerp3(c, hexc(0x5d4131) if coat == 0 else hexc(0x9aa1ab), sk.on('arm') * sstep(.008, .017, INNER.l(flat(p))[:, 0]) * .8)
        root = sk.on('hand') * sstep(.024, .012, HAND.l(flat(p))[:, 1] + .3 * np.maximum(0, HAND.l(flat(p))[:, 0])); c = lerp3(c, hexc(0x56402f) if coat == 0 else hexc(0xa3aab4), root)
        c = c * j; lum = c.mean(1); c = c * (1 + (s1 * .55 + s2 * .35) * (.09 + .06 * (1 - lum)) + cl * .05)[:, None] + ((s1 + .4 * s2) * .008)[:, None]; c = lerp3(c, c * .60, (1 - Q.sh) * 1.1); c = lerp3(c, c * .8, shaft * wing_ * .4); de = np.linalg.norm(aH - EYES[0][0], axis=1); sk1 = skin & (lw < .5)
        if coat == 0: q = (aH - [.0112, -.0022, .0010]) / [.012, .0070, .0036]; bare = sstep(1.12, .92, np.linalg.norm(q, axis=1) + .05 * s1) * sk1 * (H[:, 0] != 0); c = lerp3(c, lerp3(tone(0xd3a022), hexc(0xa9781c), sstep(.2, 1., -nh[:, 2]) * .5 + .15 * np.abs(cl)), bare)
        c = lerp3(c, hexc(0x17120f if coat == 0 else 0x8a8c90), sstep(.0050, .0042, de) * sk1 * (.85 if coat == 0 else .7)); bc = lerp3(tone(bill), hexc(bill2), sstep(-.024, -.015, H[:, 1]) * sstep(.1, -.6, nh[:, 2]) * .9); bc = lerp3(bc, hexc(0xe7c066) if coat == 0 else hexc(0x6a666a), sstep(-.030, -.036, H[:, 1]) * .5)
        nos = 1 - sstep(.5, 1.3, np.linalg.norm((aH - [.0034, -.0190, .0034]) / [.0022, .0030, .0010], axis=1)); bc = lerp3(bc, hexc(0xd8d3cb), (coat == 1) * sstep(-.0215, -.0185, H[:, 1]) * sstep(.0014, .0028, H[:, 2]) * .95); bc = lerp3(bc, hexc(0x241c18), nos * .85); bc = lerp3(bc, hexc(0x7a4038), beak_ * (nh[:, 2] > .6) * .8); c = lerp3(c, bc, sstep(.35, .65, bw + .10 * s2 * (bw > .02) * (bw < .98)))
        lg = tone(leg) * (1 + .10 * fbm(p, .008, 3, 14))[:, None]; lg = lerp3(lg, hexc(leg) * .5, line * .5); lg = lerp3(lg, hexc(0x2c241e), claw * .9); c = lerp3(c, lg, sstep(.35, .65, lw + s2 * .12 * (lw > .02) * (lw < .98))); c = c * mix(1, ao ** 1.1, .6)[:, None]
        kk = sk.on('eye'); c[kk] = paint_eye(sk, kk, HEAD.w(EYES[0][0]), HEAD.d(GAZE), .92, .50, iris, scl, glint=.22); out.append(c)
    return out, nrm

# ───────────── ท่าทาง ─────────────
BR = BODY.R; MX = np.diag([-1., 1, 1])
def about(R): return BR @ R @ BR.T                                      # หมุนรอบแกนลำตัว
FOLD = [about(rot(*q)) for q in ((-.485, .828, -.532), (.174, .320, .527), (-.277, -.029, 1.212))]      # พับปีกซ้าย: ม้วนลงข้างตัวสองทอด แล้วหมุนมือไปด้านหลัง
class Flyer(Biped):
    def wing(s, p, sd, o=0., up=0., mid=0., tip=0., sweep=0., twist=0., bend=0.):
        """o: 0 พับ 1 กาง  up/mid/tip = มุมยกต้นแขน/ปลายแขน/มือ  sweep = มือลู่หลัง  bend = งอศอก  twist = คว่ำหน้าปีก"""
        W = [about(ry(-up) @ rx(twist) @ rz(bend)), about(ry(-mid) @ rz(-1.6 * bend)), about(ry(-tip) @ rz(sweep))]
        for n_, a, b in zip(('wing1', 'wing2', 'wing3'), FOLD, W): R = b if o >= 1 else a if o <= 0 else np.array(Matrix(a).to_quaternion().slerp(Matrix(b).to_quaternion(), o).to_matrix()); p.L[p.r.ix[n_ + sd]] = R if sd == 'L' else MX @ R @ MX
        return p
    def wings(s, p, *a, **kw): [s.wing(p, sd, *a, **kw) for sd in 'LR']; return p

def clips(m):
    q = Flyer(m, k); trunk = q.rig.W[:, q.rig.ix['body']] > .6; P = lambda: q.wings(q.pose())
    def idle(t):
        p = P(); br = wave(t, 0, 2); yw, pt, rl, fx, uz = saccade(t, [(.02, (.70, .02, .10, 0, .001)), (.13, (.35, .18, -.12, -.002, -.002)), (.25, (-.20, -.08, 0, 0, .002)), (.36, (-.85, .05, -.08, 0, 0)), (.50, (-.50, .22, .16, -.002, -.003)), (.64, (.10, 0, 0, 0, 0)), (.78, (.25, -.12, -.12, 0, .003)), (.92, (0, 0, 0, 0, 0))], .024); hop = pulse(t, .64, .05); sh = pulse(t, .82, .09)
        p.t[:] = (0, 0, -.0015 + .0005 * br - .003 * hop); p.set('body', x=.014 * br + .07 * hop); p.set('tail', x=-.03 * br - .30 * hop); q.head(p, z=uz + p.t[2] * .5, y=fx, yaw=yw, pitch=pt, roll=rl); q.wings(p, o=.05 * sh + .02 * hop); return q.plant(p)
    def hop(n, v, duty, lift, H):
        T = n / 30; tr = v * duty * T; cr = 4 * H * duty / (math.pi * (1 - duty))
        def fn(t):
            p = P(); y, z, a = step(t, duty, tr, lift, .55, 1.15, -.10); st = t < duty; u = t / duty if st else (t - duty) / (1 - duty); p.t[:] = (0, 0, -.002 + (-cr * math.sin(math.pi * u) if st else 4 * H * u * (1 - u))); lean = .10 * math.cos(2 * math.pi * (t - duty * .9)); p.set('body', x=.06 + lean); p.set('tail', x=-.05 - .16 * math.cos(2 * math.pi * (t - duty * .9 - .15)))
            for sd, o in (('L', .012), ('R', -.012)): q.foot(p, sd, y=y + .004, z=z, pitch=a, toe=(.6 * math.sin(math.pi * min(1., u / .7)) if not st else 0.))
            q.head(p, y=-.004, z=p.t[2] * .75 + .002, pitch=.04 + .05 * math.cos(2 * math.pi * t)); return q.wings(p, o=.05 * max(0., math.sin(2 * math.pi * (t - duty))) * (not st))
        return fn
    gz = -(HEAD.o[2] - .032)
    def eat(t):
        pk = max(pulse(t, c, .07) for c in (.12, .24, .50, .62, .74)); a = ease(1.08 * keys(t, [(0, .80), (.10, 1), (.30, 1), (.38, .55), (.45, 1), (.80, 1), (.90, .72), (1, .80)])); lk = pulse(t, .37, .11); up = 1 - pk; p = P(); p.set('body', x=.95 * a); p.t[:] = (0, .012 * a, -.004 * a); p.set('tail', x=-.10 * a + .06 * pk)
        q.head(p, x=.012 * wave(t), y=-.020 * a, z=gz * a + .016 * up * a + .012 * lk, pitch=(.62 + .20 * pk) * a - .30 * lk, yaw=.35 * wave(t) * up + .5 * lk, roll=.2 * lk); p.set('beak', x=.30 * pulse(t, .32, .05) + .26 * pulse(t, .84, .05)); return q.plant(p)
    def fly(t):
        """กระพือสามครั้งต่อรอบ ขาเก็บใต้หาง"""
        w = (3 * t) % 1; th = 2 * math.pi * w; A = 1 + .08 * wave(t); dn = math.cos(th); ups = max(0., -math.sin(th)); p = q.pose(); p.t[:] = (0, 0, .004 - .007 * math.cos(th - .5)); p.set('body', x=.40 + .03 * math.sin(th)); p.set('tail', x=.05 - .05 * math.sin(th))
        q.head(p, y=-.012, z=-.034 - .003 * math.cos(th - .5), pitch=.10)
        for sd in 'LR': q.foot(p, sd, y=.046, z=.058, pitch=1.75, toe=.9); q.wing(p, sd, 1., up=.26 + .80 * A * dn, mid=.08 + .16 * math.sin(th) * -1, tip=.05 + .34 * math.sin(th), sweep=.08 + .55 * ups ** 1.3, bend=.22 * ups, twist=.16 * math.sin(th))
        return p
    def down():
        p = q.pose(); p.set('body', y=1.50, x=.30); p.t[:] = (.01, 0, -.05); p.set('neck1', x=.45, z=.10); p.set('neck2', x=.30, z=.12); p.set('head', x=.10); p.set('beak', x=.25); p.set('tail', x=-.10)
        for sd, u in (('L', 0), ('R', 1)): p.set('thigh' + sd, x=.45 - .35 * u); p.set('shank' + sd, x=-.55 + .25 * u); p.set('foot' + sd, x=1.0); p.set('toe' + sd, x=.8); q.wing(p, sd, **(dict(o=1., up=1.22, mid=.10, tip=.10, sweep=.34, bend=.30) if u else {}))
        p.ground(0., trunk)
        for n_, a, u, v in (('neck1', 'y', -.9, .9), ('neck2', 'y', -.6, .6), ('head', 'y', -.5, .5), ('thighL', 'y', -.9, .6), ('thighR', 'y', -.6, .9), ('tail', 'y', -.5, .5)): p.drop(n_, a, u, v, sel=p.sub(n_))
        p.drop('wing1R', 'y', 0., 1.1, sel=p.sub('wing1R'))             # ปีกบนกางตกพาดพื้นด้านหลังตัว ไม่ชี้ฟ้า
        if p.skin()[:, 2].min() < -.0012: p.ground(0)
        return p
    end = down()
    def die(t):
        e = ease(t / .22); a = P(); a.t[:] = (0, .003 * e, -.010 * e); a.set('body', x=.16 * e); q.head(a, y=.006 * e, z=-.014 * e, pitch=.4 * e, roll=.3 * e); q.plant(a, sole=True); p = a if t < .14 else blend(a, end, min(1., (t - .14) / .42) ** 1.6); fl = math.sin(math.pi * min(1, t / .6)) ** .7 if t < .6 else 0; fp = math.sin(t * 2 * math.pi * 6)
        if fl:             # กระพือดิ้น แล้วค่อยเข้าท่าปีกตอนนอนตาย
            q.wings(p, o=min(1, .85 * fl), up=.35 + .7 * fp, tip=.2 * fp); g = ease((t - .22) / .36)
            for n_ in ('wing1L', 'wing2L', 'wing3L', 'wing1R', 'wing2R', 'wing3R'): i = p.r.ix[n_]; p.L[i] = np.array(Matrix(p.L[i]).to_quaternion().slerp(Matrix(end.L[i]).to_quaternion(), g).to_matrix())
        if .14 <= t < 1: p.t[2] += max(0, -p.skin()[:, 2].min())
        if t > .6: b = math.exp(-(t - .6) * 9) * math.sin((t - .6) * 46); p.mul('shankR', x=.35 * b); p.mul('shankL', x=-.3 * b); p.mul('neck2', z=.10 * b)
        return p
    make_clips(m, [('idle', 90, 1, 0, idle), ('walk', 10, 1, .30, hop(10, .30, .46, .017, .014)), ('eat', 66, 1, 0, eat), ('fly', 18, 1, 0, fly), ('die', 30, 0, 0, die)])

# ───────────── ประกอบ ─────────────
def build(S=512):
    H = HEAD; c = sculpt(); lo, hi = (0, -.145, -.003), (.05, .150, .185); sk_hi = c.mesh('skin_hi', lo, hi, .00068); soft(sk_hi, feathered, 14); src = c.mesh('src', lo, hi, .00085); soft(src, feathered, 12); log('ปั้น', len(sk_hi.data.vertices)); x0, y0, z0 = k.ank; e = np.array(EYES[0][0]); jt = np.array([k.hock, k.ank]); f = k.foot
    def dens(v, d1=False):
        h = H.l(v); w = np.ones(len(v)); w[np.linalg.norm(h - [0, -.010, .002], axis=1) < .030] = 3; w[h[:, 1] < -.017] = 6; w[v[:, 2] < z0 * 1.6] = 5 if d1 else 7
        if not d1: w[np.linalg.norm(flat(h) - e, axis=1) < .0060] = 16
        return w * (1 + 2. * np.exp(-(np.linalg.norm(v[:, None] - jt[None], axis=2).min(1) / (.012 * f)) ** 2)) * np.where(BODY.l(v)[:, 1] > .066, 1.6, 1.)
    Ps = [sculpted('skin', sk_hi, src, 452, 122, dens, cage=.004, dens1=lambda v: dens(v, True), lim=.003)]; delete(src); log('LOD0'); L = (0, -.10, .065), (.205, .085, .150)
    for n_, w, a, b in zip(('arm', 'hand'), wing(), (46, 44), (16, 14)): o = w.mesh(n_ + '_hi', *L, .00062); Ps.append(sculpted(n_, o, o, a, b, cage=.0025, pre=7000, lim=.002, bone=n_))
    o = np.array(H.o); bh = beak().mesh('beak_hi', (0, o[1] - .045, o[2] - .015), (.012, o[1] + .005, o[2] + .010), .00035); Ps.append(sculpted('beak', bh, bh, 14, 6, cage=.0012, bone='beak', pre=2000, lim=.001)); q, r = EYES[0]; q, g = H.w(q), H.d(GAZE); hv, hf = eyecap(q, r, g, 24, 10, 1.3); a, b, _ = mirror(hv, hf); eh = mesh_np('eye_hi', a, b); v, t = eyecap(q, r * 1.02, g, 6, 2, 1.12); Ps.append(Piece('eye', eh, v, t, 6, bone='head', cage=.0015))
    def arm(v, W, ix, u): s = INNER.l(flat(v[u]))[:, 1]; a, b = sstep(.006, .020, s), sstep(.024, .043, s); W[u] = 0; L = v[u, 0] > 0; W[u, ix['body']] = 1 - a; W[u, np.where(L, ix['wing1L'], ix['wing1R'])] = a * (1 - b); W[u, np.where(L, ix['wing2L'], ix['wing2R'])] = a * b
    for p_ in Ps: p_.bone = {'arm': arm, 'hand': 'wing3?'}.get(p_.bone, p_.bone)
    m = Model('bird', S, Ps, chart, {1: 1.45, 110: .9, 111: .5, 112: 1.0, 100: 1.05, 101: .55, 102: 1.05, 103: .60, 130: 2.4, 5: .9, 6: .6, 3: .7}); sk = m.bake(S * 2, 14); plates(sk, ('arm', 'hand'), m.v0, m.f0, m.uv0); plates(sk, ('arm', 'hand'), m.v1, m.f1, m.uv1); log('เบค', len(sk.p)); cols, nf = paint(sk); log('ทาสี')
    for i, c_ in enumerate(cols): sk.save(f'bird_c{i}', c_, S)
    sk.save_n('bird', nf, S); bones, tails = rig()
    def fix(v, W, ix):
        a1, a2, a3 = neckw(v); n_ = (BODY.l(v)[:, 1] < .0) & (v[:, 2] > k.knee[2]) & (a1 > 0); a1, a2, a3 = a1[n_], a2[n_], a3[n_]; W[n_] = 0; W[n_, ix['body']] = 1 - a1; W[n_, ix['neck1']] = a1 * (1 - a2); W[n_, ix['neck2']] = a1 * a2 * (1 - a3); W[n_, ix['head']] = a1 * a2 * a3
        b = BODY.l(v); T = b[:, 1] > .040; a = sstep(.046, .070, b[T, 1]); W[T] = 0; W[T, ix['body']] = 1 - a; W[T, ix['tail']] = a
        for sd, sx in (('L', 1), ('R', -1)): F = (v[:, 2] < z0 * 2) & (v[:, 0] * sx > 0); b = W[F][:, ix['shank' + sd]] * sstep(z0 * 1.0, z0 * 1.9, v[F, 2]); q = np.zeros_like(W[F]); q[:, ix['shank' + sd]] = b; q[:, ix['foot' + sd]] = 1 - b; W[F] = q; a = sstep(.004 * f, .016 * f, y0 - v[F, 1]) * (v[F, 2] < z0 * 1.6); W[F] *= (1 - a)[:, None]; W[F, ix['toe' + sd]] += a
    weigh(m, bones, tails, ('beak', 'toeL', 'toeR', 'tail', 'neck1', 'neck2', 'head', *[f'wing{i}{s}' for i in (1, 2, 3) for s in 'LR']), fix, reach=[('thigh', 'body', .030 * f, .052 * f)]); export('bird', [('body', [m.low0, m.low1], 0)], bones, {'skins': len(cols)}); clips(m); return m
