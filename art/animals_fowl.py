"""ไก่บ้านตัวเมีย ไก่ชนตัวผู้ เป็ด: ตัว+คอ+หัว+ขาเป็นผิวเดียว ปีกพับเป็นเปลือกแยก ขนวาดทีละเส้นซ้อนแบบกระเบื้อง"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animals_kit import *

WINGR = np.array([[0, 1, 0], [0, 0, 1], [1, 0, 0.]])                    # แกนแผ่นปีก: x ท้องถิ่น = ขึ้น, y = ออกนอกตัว, z = ไปทางหาง
class K:                                                             # สัดส่วนของแต่ละชนิด
    def __init__(s, **k): s.__dict__.update(k)
KIND = {
    'hen': K(H=Frame((0, -.142, .380), x=.10), knee=(.044, -.012, .170), hock=(.0445, .030, .094), ank=(.0445, .012, .014), tilt=0., foot=1., comb=(1., 1.), lo=(0, -.23, -.004), hi=(.115, .27, .45), step=.00115,
        neck=[(0, -.062, .240, .052, .062), (0, -.098, .292, .038, .047), (0, -.118, .335, .0275, .0330), (0, -.132, .370, .0215, .0240)], tail=(.158, .280), wing=[(.0622, -.106), (.0762, -.064), (.0803, -.010), (.0759, .045), (.0611, .100), (.0330, .150)], wz=.216, wrow=[(0, .020, .016, .007, 6), (.16, .040, .038, .008, 6.3), (.42, .043, .042, .0075, 7.8), (.68, .031, .027, .0065, 9.4), (.88, .016, .012, .0050, 4), (1, .006, .005, .004, 0)], wroll=.25, wpitch=-.06),
    'rooster': K(H=Frame((0, -.145, .605), x=.06, k=1.10), knee=(.052, .000, .285), hock=(.0530, .048, .170), ank=(.0530, .022, .016), foot=1.28, comb=(1.45, 1.55), lo=(0, -.23, -.004), hi=(.12, .47, .70), step=.0013,
        neck=[(0, -.070, .420, .054, .066), (0, -.104, .485, .040, .051), (0, -.121, .543, .0290, .0355), (0, -.134, .592, .0225, .0255)], tail=(.158, .318), wing=[(.0665, -.106), (.0736, -.058), (.0720, -.005), (.0614, .055), (.0513, .115), (.0454, .165)], wz=.0, wrow=[(0, .020, .016, .007, 8.6), (.16, .040, .038, .008, 8.7), (.42, .042, .042, .0075, 8.5), (.68, .029, .029, .0065, 11.8), (.88, .015, .013, .0050, 6), (1, .006, .005, .004, 0)], wroll=.67, wpitch=0.),
    'duck': K(H=Frame((0, -.176, .338), x=.10), knee=(.046, .018, .128), hock=(.0530, .050, .070), ank=(.0560, .030, .010), foot=1., lo=(0, -.29, -.004), hi=(.125, .30, .40), step=.00115,
        neck=[(0, -.100, .172, .056, .062), (0, -.146, .216, .0350, .0400), (0, -.160, .264, .0232, .0255), (0, -.164, .312, .0205, .0225)], wing=[(.0800, -.112), (.0921, -.060), (.0937, .005), (.0865, .065), (.0689, .130), (.0470, .190)], wz=.157, wrow=[(0, .020, .016, .007, 7), (.16, .040, .040, .009, 7.3), (.42, .044, .046, .0085, 7.6), (.68, .033, .031, .0075, 9.5), (.88, .017, .014, .0055, 10), (1, .006, .005, .004, 0)], wroll=.24, wpitch=.08)}
KIND['rooster'].body = Frame((0, .025, .372), x=-.55)
CEYE = [((.0148, -.0065, .0050), .0050)]; DEYE = [((.0178, -.0060, .0085), .0050)]
def eyes(kind): return DEYE if kind == 'duck' else CEYE
def wingframe(kind):
    """แกนแผ่นปีก: roll = ขอบบนเอนเข้าหาหลัง, pitch = ปลายปีกเชิดขึ้น"""
    k = KIND[kind]; R = WINGR @ rz(-k.wroll) @ ry(k.wpitch); return Frame((0, 0, k.wz), R=R) if kind != 'rooster' else Frame(k.body.w((0, 0, .010)), R=k.body.R @ R)
GAZE = (1, -.22, .04)

BILL = curve([(-.0280, .0035), (-.0440, -.0030), (-.0620, -.0075), (-.0780, -.0092), (-.0900, -.0084)], 16)                # แนวจะงอยเป็ด (y, z) แกนหัว
def legs(c, k, duck=False):
    s = k.foot; (kx, ky, kz), (hx, hy, hz), (x0, y0, z0) = k.knee, k.hock, k.ank; t = 1.15 if duck else 1.
    c.add(limb([(kx - .008 * s, ky + .012 * s, kz + .028 * s, .024 * s, .038 * s), (kx, ky, kz, .0235 * s, .032 * s), (mix(kx, hx, .5), mix(ky, hy, .5), mix(kz, hz, .5), .0145 * s, .0195 * s), (hx, hy - .004 * s, hz + .012 * s, .0080 * s, .0095 * s)], 12), .016 * s, side=True)      # น่อง
    c.add(limb([(hx, hy - .001, hz + .012 * s, .0068 * s, .0078 * s), (hx, hy, hz, .0068 * t * s, .0080 * t * s), (mix(hx, x0, .4), mix(hy, y0, .4), mix(hz, z0, .4), .0050 * t * s, .0058 * t * s), (x0, y0 + .002, z0 + .008 * s, .0052 * t * s, .0058 * t * s), (x0, y0 - .002, z0 - .003 * s, .0066 * s, .0070 * s)], 14), .004 * s, side=True)
    for a, L, r in ((0., .056, .0044), (.52, .046, .0040), (-.50, .044, .0040)) if not duck else ((0., .060, .0040), (.46, .056, .0038), (-.46, .050, .0038)):
        d = lambda q: (x0 + math.sin(a) * q * s, y0 - .002 - math.cos(a) * q * s); kn = [(0, .0105, 1.), (.30, .0098, 1.12), (.34, .0082, .92), (.62, .0068, 1.05), (.67, .0056, .82), (.90, .0042, .85)]
        c.add(tube([(*d(q * L), z * (z0 / .014 if q < .3 else 1) , r * w * s) for q, z, w in kn]), .0022, side=True); c.add(tube([(*d(.90 * L), .0040, r * .55 * s), (*d(1.02 * L), .0032, r * .38 * s), (*d(1.16 * L), .0010, r * .14 * s)]), .001, side=True)
    c.add(tube([(x0, y0 + .002, .0110 * (z0 / .014), .0036 * s), (x0 - .003 * s, y0 + .014 * s, .0060, .0030 * s), (x0 - .004 * s, y0 + .023 * s, .0030, .0018 * s), (x0 - .004 * s, y0 + .029 * s, .0012, .0006 * s)]), .002, side=True)
    if duck: c.add(strip([(y0 + .002, .0085), (y0 - .025, .0052), (y0 - .050, .0036), (y0 - .061, .0030)], [(0, .004, .004, .0030, 0), (.45, .0135, .0130, .0019, 0), (.85, .0255, .0230, .0016, 0), (1, .0265, .0235, .0014, 0)], edge=.8), .002, Frame((x0, 0, 0)), True)

def chickhead(c, H, comb, wat):
    c.add(ell((0, .002, .002), (.0172, .0235, .0185)), .010, H); c.add(ell((.0075, -.0070, -.0055), (.0100, .0140, .0110)), .006, H, True); c.add(ell((.0110, -.0060, .0078), (.0072, .0090, .0066)), .004, H, True); c.cut(ell((.0185, -.0072, .0050), (.0062, .0062, .0044)), .0008, H, True)
    c.add(limb([(0, -.0130, .0020, .0088, .0098), (0, -.0250, .0008, .0066, .0076), (0, -.0360, -.0042, .0036, .0046), (0, -.0415, -.0094, .0015, .0018)], 12), .0030, H); c.cut(ell((.0052, -.0260, .0030), (.0022, .0040, .0013), z=-.35), .0006, H, True)
    h, w = comb                                             # หงอน ขอบหยัก
    c.add(ell((0, -.0020, .0185), (.0036 * w ** .5, .0205, .0078 * h)), .0030, H)
    for y, z in ((-.0180, .72), (-.0095, .95), (-.0005, 1.), (.0085, .92), (.0165, .70)): c.add(limb([(0, y * .92, .019, .0036 * w ** .5, .0066), (0, y + .0012, .020 + .0085 * h * z, .0030 * w ** .5, .0043), (0, y + .0036, .020 + .0165 * h * z, .0020, .0017)]), .0022, H)
    c.add(ell((.0062, -.0170, -.0140 - .006 * wat), (.0032 * w ** .4, .0066 * wat, .0105 * wat), x=.15), .0022, H, True); c.add(ell((.0148, .0070, -.0060), (.0036, .0046, .0064 * w ** .5)), .0014, H, True)      # เหนียง ติ่งหู

def sculpt(kind):
    c = Clay(); k = KIND[kind]; H = k.H
    if kind == 'hen':
        c.add(loft([(-.140, .236, .196, .020), (-.124, .264, .164, .043), (-.094, .285, .140, .061), (-.046, .292, .127, .0740), (0., .286, .122, .0785), (.045, .279, .128, .0750), (.090, .279, .146, .0630), (.130, .288, .176, .0460), (.160, .297, .210, .0270), (.180, .299, .240, .0130)], (.02, .02)), .01)
        c.add(ell((0, .150, .285), (.030, .040, .026), x=-.7), .02)
        for a, L, x in ((.55, .098, .004), (.78, .108, .003), (1.02, .110, .002), (1.26, .102, .002), (1.50, .086, .001)): d = np.array([math.cos(a), math.sin(a)]); q = lambda t, r, f: (x, .140 + d[0] * L * t, .262 + d[1] * L * t, r, f); c.add(limb([q(0, .013, .016), q(.4, .0105, .021), q(.8, .0060, .0225), q(1., .0038, .0150)], 9), .014)       # หางตั้งรูปพัด
    elif kind == 'rooster':
        B = k.body; c.add(loft([(-.166, .028, -.022, .020), (-.150, .054, -.046, .043), (-.115, .073, -.068, .061), (-.065, .081, -.079, .0705), (-.010, .079, -.077, .0705), (.045, .071, -.066, .0620), (.095, .058, -.048, .0470), (.135, .045, -.028, .0320), (.165, .032, -.010, .0180)], (.02, .02)), .012, B)
        c.add(ell((.020, .138, .318), (.020, .046, .034), x=-.5), .035, side=True); c.add(ell((0, .150, .322), (.030, .044, .030), x=-.5), .025)
        for a, L, x in ((.10, .150, .010), (.32, .170, .009), (.54, .178, .007), (.76, .168, .005), (.98, .145, .003)): d = np.array([math.cos(a), math.sin(a)]); q = lambda t, r, f: (x, .130 + d[0] * L * t, .310 + d[1] * L * t - .012 * t * t, r, f); c.add(limb([q(0, .014, .017), q(.4, .0095, .020), q(.8, .0055, .0185), q(1., .0034, .0110)], 7), .008)
    else:
        c.add(loft([(-.186, .188, .138, .022), (-.172, .213, .110, .048), (-.140, .232, .086, .069), (-.085, .240, .070, .084), (-.020, .238, .064, .0905), (.045, .230, .066, .0880), (.105, .219, .078, .0770), (.155, .209, .100, .0610), (.198, .207, .130, .0440), (.232, .214, .163, .0310), (.262, .226, .194, .0210), (.286, .236, .217, .0125)], (.02, .015)), .01)
        c.add(ell((0, .262, .221), (.029, .040, .0085), x=.36), .018); c.add(tube([(0, .232, .216, .0052), (0, .252, .238, .0050), (0, .254, .257, .0044), (0, .241, .266, .0036), (0, .230, .257, .0022)], .003, 14), .006)      # หาง ขนม้วน
    c.add(limb(k.neck, 30), .030 if kind != 'duck' else .034)
    if kind == 'duck':
        c.add(ell((0, .000, .004), (.0225, .0330, .0245)), .012, H); c.add(ell((.0095, -.010, -.004), (.0125, .020, .0150)), .008, H, True); c.cut(ell((.0225, -.0070, .0085), (.0070, .0062, .0046)), .0008, H, True)
        c.add(loft([(-.0560, .0000, -.0095, .0125), (-.0440, .0050, -.0110, .0135, .4), (-.0320, .0112, -.0115, .0142, .4), (-.0180, .0170, -.0110, .0155, .4)], (.012, .008)), .004, H)
        c.add(strip(BILL, [(0, .0135, .0135, .0062, 14), (.35, .0140, .0140, .0044, 12), (.62, .0162, .0162, .0030, 9), (.84, .0182, .0182, .0023, 8), (1, .0165, .0165, .0020, 10)], edge=.55, tip=.16), .005, H); c.add(ell((0, -.0862, -.0098), (.0042, .0040, .0026)), .0015, H); c.cut(ell((.0060, -.0470, .0045), (.0026, .0050, .0018), z=-.2, y=.7), .0006, H, True)
    else: chickhead(c, H, k.comb, 1. if kind == 'hen' else 1.45)
    legs(c, k, kind == 'duck')
    if kind == 'rooster': (hx, hy, hz), (x0, y0, z0) = k.hock, k.ank; c.add(tube([(x0 - .004, mix(hy, y0, .62) + .004, mix(hz, z0, .62), .0046), (x0 - .010, mix(hy, y0, .62) + .016, mix(hz, z0, .62) + .002, .0030), (x0 - .013, mix(hy, y0, .62) + .028, mix(hz, z0, .62) + .008, .0008)]), .002, side=True)            # เดือย
    return c

def wing(kind):
    k = KIND[kind]; c = Clay(); c.add(strip(curve(k.wing, 22), k.wrow, edge=.45, tip=.04), .003, wingframe(kind), True); return c

SICKLE = [curve([(.004, .140, .318), (.005, .205, .405), (.006, .275, .438), (.007, .345, .408), (.008, .398, .330), (.008, .425, .245)], 22), curve([(.012, .140, .310), (.014, .198, .378), (.017, .260, .398), (.019, .318, .365), (.020, .358, .300), (.020, .378, .238)], 20), curve([(.020, .138, .300), (.024, .185, .345), (.028, .235, .352), (.031, .280, .318), (.032, .310, .262), (.032, .322, .215)], 18)]
def sickles():
    """ขนหางโค้งยาวของตัวผู้"""
    c = Clay(); c.add(ell((.014, .142, .305), (.014, .022, .022)), .006, side=True)
    for i, p in enumerate(SICKLE): n = len(p); u = np.linspace(0, 1, n); r = np.interp(u, [0, .15, .6, .9, 1], [.009, .0140, .0170, .0125, .0030]) * (1 - .10 * i); c.add(limb([(*q, .0034, a) for q, a in zip(p.tolist(), r)]), .004, side=True)
    return c

def beak(kind):
    c = Clay(); H = KIND[kind].H
    if kind == 'duck': c.add(loft([(-.0820, -.0108, -.0142, .0140, .5, 3, 2.2), (-.0740, -.0110, -.0154, .0160, .5, 3, 2.2), (-.0560, -.0110, -.0158, .0145, .5, 3, 2.2), (-.0360, -.0106, -.0158, .0125, .5, 3, 2.2), (-.0200, -.0100, -.0155, .0120)], (.006, .006)), .001, H)
    else: c.add(limb([(0, -.0080, -.0070, .0078, .0045), (0, -.0190, -.0080, .0062, .0038), (0, -.0290, -.0092, .0038, .0026), (0, -.0345, -.0108, .0016, .0013)], 10), .001, H)
    return c

def billline(H): return -.0205 + .55 * np.maximum(0, H[:, 2] - .004) - .30 * np.maximum(0, -.004 - H[:, 2])      # ขอบจะงอยเป็ดกับขนหน้า (y แกนหัว)
def feathered(kind, v):
    """บริเวณมีขน 0-1 (ไม่รวมหน้า หงอน จะงอย แข้ง)"""
    k = KIND[kind]; H = k.H.l(v); f = k.foot; ay = np.interp(v[:, 2], [0, k.ank[2], k.hock[2], k.knee[2]], [k.ank[1], k.ank[1], k.hock[1], k.knee[1]])
    if kind == 'duck': hd = 1 - sstep(.0016, -.0016, H[:, 1] - billline(H)) * (H[:, 2] > -.024) * (np.abs(H[:, 0]) < .03) * (H[:, 1] > -.11)
    else:
        hd = sstep(.026, .036, np.linalg.norm(H * [1, 1, .9] - [0, -.004, .004], axis=1)); w = 1. if kind == 'hen' else 1.45; q = np.linalg.norm((np.abs(H) * [1, 0, 0] + H * [0, 1, 1] - [.0062, -.0170, -.0140 - .006 * w]) / [.0062, .0085 * w, .0125 * w], axis=1)
        hd = hd * np.maximum(sstep(.95, 1.15, q), H[:, 2] > 0) * (1 - (H[:, 2] > .018) * (np.abs(H[:, 0]) < .0085) * (np.abs(H[:, 1]) < .036))
    leg = sstep(k.hock[2] + (.030 if kind != 'duck' else .022), k.hock[2] + (.004 if kind != 'duck' else .006), v[:, 2]) * (np.hypot(np.abs(v[:, 0]) - k.hock[0], (v[:, 1] - ay) * .8) < .026 * f); leg = np.maximum(leg, v[:, 2] < k.ank[2] * 1.5); return hd * (1 - leg)

# ───────────── แกนวัดร่วม: คอ หาง ปีก ─────────────
def necks(k):
    """จุดหมุนคอสองข้อกับหัว"""
    a = np.array([q[:3] for q in k.neck], float); return (np.array([0, -.112, .204]) if k is KIND['duck'] else mix(a[0], a[1], .2)), mix(a[1], a[2], .35), k.H.w((0, .006, -.010))     # เป็ด: ข้อโคนคออยู่ชิดแนวหลัง ก้มแล้วหลังไม่โหนก
def neckw(k, v):
    """(สัดส่วนพ้นตัวขึ้นคอ, พ้นครึ่งคอ, พ้นคอขึ้นหัว) 0-1 ต่อจุด ใช้ทั้งน้ำหนักกระดูกและลายขน"""
    a, b, c = necks(k); d1, d2 = unit(b - a), unit(c - b); s3 = (v - c) @ d2 + 1.2 * np.maximum(0, -k.H.l(v)[:, 1] - .015); w = k is KIND['duck']; return sstep(-.024 - .018 * w, .036 + .006 * w, (v - a) @ d1), sstep(-.024 - .008 * w, .028 + .008 * w, (v - b) @ d2), sstep(-.014, .010, s3)
TAILAX = {'hen': ((0, .136, .262), 1.05), 'rooster': ((0, .130, .314), .56), 'duck': ((0, .205, .190), .40)}
def tailu(kind, v): o, a = TAILAX[kind]; return (v[:, 1] - o[1]) * math.cos(a) + (v[:, 2] - o[2]) * math.sin(a)
def wingq(kind, p):
    """พิกัดบนปีกพับ (ข้างซ้าย; ข้างขวาสะท้อนก่อน): (สัดส่วนตามยาว, ระยะตามยาว ม., สูงในแผ่น ม., หันออกนอก)"""
    k = KIND[kind]; W = wingframe(kind); P = curve(k.wing, 22); q = W.l(np.abs(p[:, :1]) * [1, 0, 0] + p * [0, 1, 1]); u, off, _ = onstrip(P, q); return u, u * np.linalg.norm(np.diff(P, axis=0), axis=1).sum(), q[:, 0], off

def wingedge(kind, v):
    """ความเป็นขอบบน/ล่างของแผ่นปีก 0-1 (ปลายปีกปล่อยลอย)"""
    k = KIND[kind]; u, _, X, _ = wingq(kind, v); R = pchip([q[0] for q in k.wrow], [q[1:3] for q in k.wrow], u); return sstep(.35, 1., np.abs(X) / np.where(X > 0, R[:, 0], R[:, 1])) * sstep(.92, .62, u)

# ───────────── โครงกระดูก ─────────────
def rig(kind):
    k = KIND[kind]; a, b, c = necks(k); W = wingframe(kind); P = curve(k.wing, 22); f = k.foot; (kx, ky, kz), (x0, y0, z0) = k.knee, k.ank; o, an = TAILAX[kind]; L = .10; wz = lambda z: tuple(W.w((.004, np.interp(z, P[:, 1], P[:, 0]) - .006, z))); H = k.H
    rows = [('body', '', (0, .008, {'hen': .205, 'rooster': .372, 'duck': .158}[kind]), (0, .10, {'hen': .215, 'rooster': .315, 'duck': .160}[kind])), ('neck1', 'body', a, b), ('neck2', 'neck1', b, c), ('head', 'neck2', c, H.w((0, -.030, .004))), ('beak', 'head', H.w((0, -.009, -.0075)), H.w((0, -.034, -.010)))]
    rows += [('tail', 'body', o, (0, o[1] + L * math.cos(an), o[2] + L * math.sin(an)))] + ([('tail2', 'tail', (0, .222, .405), (0, .36, .385))] if kind == 'rooster' else [])
    rows += [('wing1?', 'body', wz(P[0, 1] + .010), wz(.020)), ('wing2?', 'wing1?', wz(.020), wz(P[-1, 1] - .005)), ('thigh?', 'body', (kx - .002, ky - .012 * f, kz + .012 * f), k.hock), ('shank?', 'thigh?', k.hock, k.ank), ('foot?', 'shank?', k.ank, (x0, y0 - .012 * f, z0 * .55)), ('toe?', 'foot?', (x0, y0 - .012 * f, z0 * .55), (x0, y0 - .056 * f, .003))]
    return sided(rows)

# ───────────── แผ่น UV ─────────────
def chart(kind):
    k = KIND[kind]; duck = kind == 'duck'; f = k.foot; (hx, hy, hz), (x0, y0, z0) = k.hock, k.ank
    def go(part, c, n):
        H = k.H.l(c); nh = n @ k.H.R; one = np.zeros(len(c), int)
        if part == 'eye': return one + 130
        if part == 'beak': return np.where(nh[:, 2] > .35, 6, 5), 0, nh[:, 2] < -.2
        if part == 'wing': return np.where((n @ wingframe(kind).R)[:, 1] > 0, 100, 101)
        if part == 'sick': return np.where(n[:, 0] > 0, 106, 107) + 2 * (tailu(kind, c) + .18 * (c[:, 2] - .314) > .118)
        i = one + 2; cut = one.copy(); a1, a2, a3 = neckw(k, c); trunk = c[:, 1] < {'hen': .150, 'rooster': .150, 'duck': .20}[kind]
        mid = ((n[:, 1] < -.1) & (a1 > .02)) | ((n[:, 2] < .15) & (a1 < .5) & (c[:, 1] < 0)) | ((n[:, 2] < -.1) & (c[:, 1] >= 0)); head = (a3 > .5) & (a1 > .5) | (H[:, 1] < -.016) & (np.linalg.norm(H * [1, .45, 1], axis=1) < .05); i[head] = 1; mid[head] = nh[head, 2] < -.12
        if duck: t = (c[:, 1] > .222) & (n[:, 2] < .0); i[t] = 3; mid[t] = False; curl = (c[:, 1] > .222) & (c[:, 2] > .236 + (c[:, 1] - .24) * .45) & (c[:, 0] < .0075); i[curl] = 105
        else:
            comb = head & (H[:, 2] > .0205) & (c[:, 0] < .0065); i[comb] = 103; w = head & (H[:, 2] < -.0125) & (H[:, 1] < -.006) & (H[:, 1] > -.031) & (c[:, 0] > .001); i[w] = 104
            t = (tailu(kind, c) > (.040 if kind == 'hen' else .062)) & (c[:, 1] > .13); i[t] = 105; mid[t] = False
        ay = np.interp(c[:, 2], [0, z0, hz, k.knee[2] + .03], [y0, y0, hy, k.knee[1]]); top = {'hen': .124, 'rooster': .262, 'duck': .066}[kind]; leg = (c[:, 2] < top) & (np.abs(c[:, 1] - ay) < .05 * f) & (np.abs(c[:, 0] - hx) < .032 * f); foot = (c[:, 2] < z0 * 1.35) & (c[:, 0] > .004); i[leg | foot] = 110; near = (c[:, 2] < top + .022 * f) & (np.abs(c[:, 1] - ay) < .062 * f) & (np.abs(c[:, 0] - hx) < .036 * f); inn = near & (c[:, 0] < np.interp(c[:, 2], [0, z0, hz, k.knee[2]], [x0, x0, hx, k.knee[0]])); cut[inn] = np.where(c[inn, 1] < ay[inn], 1, 2)
        i[foot] = np.where(n[foot, 2] > -.12, 112, 111); cut[foot] = 0; return i, cut, mid
    return go

# ───────────── ขนนก ─────────────
def quills(kind, sk):
    """จัดเรียงขนทั้งตัว → Quills  กลุ่ม: 0 ลำตัว 1 สร้อยคอ 2 อก 3 น่อง 5 หาง 6 สร้อยหลัง 10-12 ขนคลุมปีก 13 ขนปีกใน 14 ขนปีกนอก 15 ก้านหางโค้ง"""
    k = KIND[kind]; p, n = sk.p, sk.n; x, y, z = p.T; Q = Quills(sk); a1, a2, a3 = neckw(k, p); a, b, c = necks(k); skin = sk.on('skin'); duck = kind == 'duck'; cock = kind == 'rooster'; f = k.foot; tu = tailu(kind, p); an = TAILAX[kind][1]; hz = k.hock[2]
    ax = k.body.d((0, 1, 0)) if cock else np.array([0, 1, -.02]); segs = [(c, b, unit(b - c)), (b, a, unit(a - b)), ((0, -.09, a[2] - .06), (0, -.09, a[2] - .10), (0, .55, -1)), ((0, -.03, a[2] - .03), (0, .12, a[2] - .03 - (.09 if cock else 0)), ax), ((0, -.02, k.knee[2]), (0, .12, k.knee[2]), (0, 1, .10 if not cock else -.35))] + [((s * k.knee[0], k.knee[1], k.knee[2] - .02), (s * k.hock[0], k.hock[1], hz + .01), unit(np.array(k.hock) - k.knee)) for s in (1, -1)]
    F_ = sk.flow(segs, 4.); fe = feathered(kind, p) > .5; tail = (tu > (.030 if kind == 'hen' else .055 if cock else 9)) & (y > .13); g = np.zeros(len(p), int); front = sstep(-.30, -.85, n[:, 1]); neck = a1 + a2 + a3 > .42 + front * {'hen': .55, 'rooster': 1.95, 'duck': 0.}[kind]; thigh = (z < k.knee[2] - (.0 if not cock else -.01)) & (np.abs(np.abs(x) - k.hock[0]) < .03 * f) & (np.abs(y - np.interp(z, [hz, k.knee[2]], [k.hock[1], k.knee[1]])) < .045 * f)
    g[(y < -.02) & (n[:, 2] < .35)] = 2; g[thigh] = 3; g[neck] = 1; nk = (a1 > .42) & ~neck; sad = (k.body.l(p)[:, 2] > .006) & (k.body.l(p)[:, 1] > .055) & ~neck if cock else np.zeros(len(p), bool); g[sad] = 6
    L0, w0 = {'hen': (.031, .0195), 'rooster': (.032, .0200), 'duck': (.029, .0205)}[kind]; L, w = np.full(len(p), L0, F32), np.full(len(p), w0, F32); r = g == 3; L[r], w[r] = .024 * f, .0140 * f; r = g == 2; L[r], w[r] = L0 * .9, w0 * .95; r = neck; tn = np.clip((a1 + a2 + a3 - .42) / 2.2, 0, 1)
    if duck: L[r], w[r] = mix(.020, .0085, tn[r]), mix(.0145, .0070, tn[r])
    else: L[r], w[r] = mix(.048 if cock else .036, .013, tn[r] ** .8) * (1.2 if cock else 1), mix(.0125 if cock else .0135, .0062, tn[r])
    L[nk], w[nk] = mix(.026, .013, tn[nk]), mix(.0165, .0085, tn[nk]); L[sad], w[sad] = .062, .0125; ph = (p @ unit(ax - np.array([0, 0, .55]))).astype(F32) + np.where(g == 3, -.02, 0); w3 = skin & fe & ~tail
    for q, kw in (((g != 1) & (g != 6), {}), ((g == 6), dict(tip=.7, sharp=1.35, gap=.72)), ((g == 1), dict(tip=.7, sharp=1.35, gap=.72) if not duck else {})): Q.scatter(w3 & q, (L, w), F_, ph, g, 5, **kw)
    if tail.any():                                          # หางพัด: เส้นบนสุดทับเส้นถัดไป
        o = np.array(TAILAX[kind][0]); i = np.nonzero(skin & tail)[0]; q = p[i] - o; A = (.50, .66, .82, .98, 1.14, 1.30, 1.46) if not cock else (-.02, .18, .36, .54, .72, .90, 1.06); ln = (.100, .110, .118, .122, .121, .115, .104) if not cock else (.158, .176, .188, .193, .186, .172, .150)
        for t, l, w_ in [(A[0], ln[0] * 1.15, .075), (A[-1], ln[-1] * 1.15, .075)] + [(a_, l_, .034 if not cock else .036) for a_, l_ in zip(A, ln)]: d = np.array([0, math.cos(t), math.sin(t)]); Q.stamp(i, q @ d, q @ np.array([0, -math.sin(t), math.cos(t)]), l, w_, 5, tuple(o + d * l), tuple(d), tip=.22)
    if cock:                                                # ก้านหางโค้ง
        i = np.nonzero(sk.on('sick'))[0]; q = np.abs(p[i][:, :1]) * [1, 0, 0] + p[i] * [0, 1, 1]
        for j, P in enumerate(SICKLE[::-1]):
            D = np.linalg.norm(q[:, None] - P[None], axis=2); jn = D.argmin(1); tg = unit(np.gradient(P, axis=0)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; e = q - P[jn]; along = (e * tg[jn]).sum(1); aa = s[jn] + along; bb = e[:, 1] * -tg[jn, 2] + e[:, 2] * tg[jn, 1]; m = D.min(1) < .024
            Q.stamp(i[m], aa[m] + .012, bb[m], s[-1] + .016, .042, 15, tuple(P[-1]), (0, .3, -1), tip=.14, sh=0); u = np.linspace(0, 1, 13)
    # ── ปีกพับ
    i = np.nonzero(sk.on('wing'))[0]; u, S, X, off = wingq(kind, p[i]); lt = (S.max() - S.min()) / max(1e-6, u.max() - u.min()); W = wingframe(kind); t = np.linspace(0, 1, 60); R = pchip([q[0] for q in k.wrow], [q[1:3] for q in k.wrow], t);  hr = float(R.max()); X = X / np.maximum(np.where(X > 0, np.interp(u, t, R[:, 0]), np.interp(u, t, R[:, 1])), 1e-4) * hr; o = ((n[i] * np.where(p[i][:, :1] < 0, -1, 1) * [1, 0, 0] + n[i] * [0, 1, 1]) @ W.R)[:, 1] > -.12; i, S, X = i[o], S[o], X[o]; dz, dx = W.d((0, 0, 1)), W.d((1, 0, 0))
    def put(s0, h0, s1, h1, w, g, **kw):
        A, B = np.array([s0 * lt, h0 * hr]), np.array([s1 * lt, h1 * hr]); d = B - A; l = np.linalg.norm(d); d = d / l; q = np.c_[S, X] - A; Q.stamp(i, q @ d, q @ np.array([-d[1], d[0]]), l, w, g, (0, s1, h1), tuple(dz * d[0] + dx * d[1]), **kw)
    put(-.2, 0, 1.2, 0, .30, 13, tip=.02, sh=0)
    for j in range(5): put(.44, -1.05 + .20 * j, (.90, .945, .98, 1.01, 1.02)[j], (-1.05, -.62, -.20, .22, .62)[j], .036, 14, tip=.18)
    for j in range(9): h = -1.12 + .27 * j; put(.33 + .005 * j, h, (.69, .735, .775, .81, .84, .86, .865, .85, .82)[j], h * 1.02, .0235, 13, tip=.20)
    for (s0, s1, w_, g_, m) in ((.22, .445, .0215, 12, 10), (.125, .315, .0200, 11, 10), (.055, .205, .0180, 10, 10), (-.005, .135, .0190, 10, 9), (-.06, .070, .0200, 10, 8)):
        for j in range(m): h = -1.16 + 2.32 * j / (m - 1) + (.06 if g_ == 10 else 0) * (-1) ** j; put(s0 + .012 * math.sin(j * 2.1), h, s1 + .012 * math.sin(j * 2.1 + 1), h * .99, w_, g_)
    return Q.done(), F_, g, dict(a1=a1, a2=a2, a3=a3, tu=tu, fe=fe)

def paint(kind, sk):
    k = KIND[kind]; Q, F_, g, M = quills(kind, sk); p, n = sk.p, sk.n; x, y, z = p.T; H = k.H.l(p).astype(F32); nh = n @ k.H.R.astype(F32); u, v, e, gr, at, rn = Q.u, Q.v, Q.e, Q.grp, Q.at, Q.rnd; has = Q.id >= 0; duck, cock = kind == 'duck', kind == 'rooster'; f = k.foot; N = len(p)
    s1, nb = fur(sk, F_, .0021, .010, .20, 2); s2, _ = fur(sk, F_, .005, .018, 0, 4); cl = fbm(p, .05, 3, 5); skin, wing, sick, beak = [sk.on(q) if q in sk.names else np.zeros(N, bool) for q in ('skin', 'wing', 'sick', 'beak')]; av = np.abs(v); tipk = sstep(.55, .95, u); edge = 1 - sstep(.0, .34, e); shaft = (1 - sstep(.03, .13, av)) * sstep(1, .8, u)
    hx, hy, hz = k.hock; x0, y0, z0 = k.ank; fe = M['fe']; foot = skin & (z < hz + .030 * f) & ~fe; face = skin & ~fe & ~foot; ep = EYEP(kind); de = np.linalg.norm((np.abs(H) * [1, 0, 0] + H * [0, 1, 1]) - ep, axis=1); hsz = np.linalg.norm(H, axis=1)
    # ── แข้ง: เกล็ดขวาง นิ้วเป็นปล้อง
    ang = np.arctan2(np.abs(x) - x0, y0 - y); rad = np.hypot(np.abs(x) - x0, y - y0); per = .0052 * f; ph = np.where(z > z0 * 1.4, z, z0 * 1.4 + rad) / per; scut = np.abs((ph + .15 * np.sin(ang * 3)) % 1 - .5) * 2; line = sstep(.72, .98, scut) * foot; toeL = np.where(ang * 0 + 1 > 0, (.056 if not duck else .060) * f, 0); claw = foot & (z < z0 * 1.2) & (rad > (.900 + .0 * ang) * np.interp(np.abs(ang), [0, .25, .5, 2.2, 3.1], [.056, .050, .045, .030, .029]) * f * (1.07 if duck else 1)) & (~duck | (z < .0055))
    hs = lambda q: np.abs(((np.where(q[:, 2] > z0 * 1.4, q[:, 2], z0 * 1.4 + np.hypot(np.abs(q[:, 0]) - x0, q[:, 1] - y0)) / per) % 1) - .5) * -2
    nrm = Q.normal(.16 if not duck else .11, .20, .42); nrm = unit(nrm + (nb - n) * .6 * has[:, None]); nl = bump(sk, hs, .0011, .13); nrm = np.where(foot[:, None], nl, nrm); lump = bump(sk, lambda q: fbm(q, .0055, 2, 9), .0012, .16); nrm = np.where(face[:, None], lump if not duck else n, nrm); nrm = np.where((beak | sk.on('eye') | (wing & ~has))[:, None], n, nrm).astype(F32)
    ao = np.clip(sk.ao, 0, 1); out = []
    tone = lambda c: np.tile(hexc(c), (N, 1)); wavy = lambda a, w=.10: sstep(-w, w, a + s2 * .05 + s1 * .03)
    for coat in range(2):
        r0, r1, r2 = rn[:, 0], rn[:, 1], rn[:, 2]; j = lambda a: (1 + (r0 - .5) * a)[:, None]
        if kind == 'hen' and coat == 0:                     # ไก่บ้านสีน้ำตาลแดง
            c = tone(0x9c5a2c); c = lerp3(c, hexc(0xb9733f), (gr == 2) * .8 + 0.); c = lerp3(c, hexc(0xa8713f), (gr == 3) * .9); c = lerp3(c, hexc(0x5f3319), (1 - edge) * sstep(.35, .75, u) * (1 - tipk) * .55 * (gr != 1)); c = lerp3(c, hexc(0xc98a4a), edge * tipk * .55 * has); c = lerp3(c, hexc(0xd9a566), shaft * .35 * np.isin(gr, (0, 2, 3)))
            nk = lerp3(tone(0xc9822f), hexc(0x3b2315), (1 - sstep(.25, .55, av)) * sstep(.95, .6, u) * sstep(2.6, 1.2, M['a1'] + M['a2'] + M['a3'])); nk = lerp3(nk, hexc(0xa85f24), sstep(1.8, 2.9, M['a1'] + M['a2'] + M['a3'])); c = np.where((gr == 1)[:, None], nk, c)
            wg = lerp3(tone(0x8c4d25), hexc(0x4a2a19), np.isin(gr, (12,)) * .4 + (gr == 13) * .75); wg = lerp3(wg, hexc(0x2f211b), (gr == 14) * 1.); wg = lerp3(wg, hexc(0xb87840), edge * np.where(np.isin(gr, (13, 14)), .55, .5) * (v < .4)); c = np.where((gr >= 10)[:, None], wg, c); tl = lerp3(tone(0x2b1f1a), hexc(0x7a4826), sstep(.55, .15, u) * .8 + edge * .25); c = np.where((gr == 5)[:, None], tl, c); red, leg, bk, iris, lobe = 0xa8362a, 0xb8995a, 0x9c7f50, (.82, .42, .10), 0xc05a48
        elif kind == 'hen':                                 # ไก่ลาย ขาวดำเป็นจุด
            c = tone(0x201e20); c = lerp3(c, hexc(0x2c3a36), sstep(.2, .7, u) * (1 - edge) * .35); wt = (r1 < .52); wh = (r2 < .15); m = np.where(wh, .95, wt * sstep(.60, .74, u + .10 * (1 - av)) * 1.); m = np.where(gr == 1, sstep(.20, .75, av + .25 * (r2 - .5)) * (r1 < .85) * .92, m); m = np.where(gr == 13, np.maximum(sstep(.80, .88, u), (v < -.35) * .9) * (r1 < .75), m); m = np.where(gr == 14, (r1 < .5) * .85, m); m = np.where(gr == 5, np.maximum(sstep(.84, .90, u), (r1 < .3) * sstep(.3, .1, u)), m); c = lerp3(c, hexc(0xe4e0d6), m); red, leg, bk, iris, lobe = 0xae3529, 0xa89f84, 0xa39a84, (.80, .38, .10), 0xd8b8a8
        elif cock:
            if coat == 0: hk, hk2, bd, gl, bow, tw = 0xdca63c, 0xf0cb74, 0x18171b, 0x1c3a33, 0xc98528, 1.          # เหลืองหางขาว
            else: hk, hk2, bd, gl, bow, tw = 0x6e2515, 0x9c4420, 0x17151a, 0x173a30, 0x5c1d13, 0.                  # ประดู่หางดำ
            c = tone(bd); c = lerp3(c, hexc(gl), sstep(.3, .8, u) * (1 - edge) * .55); hh = lerp3(tone(hk), hexc(hk2), sstep(.35, .95, u) * .75); hh = lerp3(hh, hexc(0x2a1810), (1 - sstep(.05, .30, av)) * sstep(.9, .5, u) * (.45 if coat == 0 else .6)); h2 = np.isin(gr, (1, 6)); c = np.where(h2[:, None], hh * j(.16), c); c = lerp3(c, hexc(bd), (gr == 1) * sstep(.62, .42, M['a1']) * sstep(-.09, -.12, y) * .0)
            wg = lerp3(tone(bow), hexc(hk2), edge * .3); wg = np.where((gr == 12)[:, None], lerp3(tone(0x1a2b3a), hexc(0x1c4a44), sstep(.4, .9, u)), wg); wg = np.where((gr == 13)[:, None], lerp3(tone(bd), hexc(0xe6dcc6) if coat == 0 else hexc(0x6a2c18), (v < .15) * sstep(.25, .5, u) * .9), wg); wg = np.where((gr == 14)[:, None], lerp3(tone(bd), hexc(0xe6dcc6), (tw * (v < 0)) * .8), wg); c = np.where((gr >= 10) & (gr < 15), 1, 0)[:, None] * wg + np.where((gr >= 10) & (gr < 15), 0, 1)[:, None] * c
            tl = lerp3(tone(bd), hexc(0x20443a), sstep(.3, .9, u) * (1 - edge) * .5); tl = lerp3(tl, hexc(0xece5d6), tw * ((gr == 15) * 1. + (gr == 5) * sstep(.55, .35, u))); c = np.where(((gr == 5) | sick)[:, None], tl, c); red, leg, bk, iris, lobe = (0xb82a22, 0xc2a052, 0xc6a866, (.86, .55, .16), 0xb8382c) if coat == 0 else (0xa8241e, 0x86825a, 0x8c7a56, (.80, .42, .12), 0xa8342a)
        elif coat == 0:                                     # เป็ดขาว
            c = tone(0xece8dc); c = lerp3(c, hexc(0xc9c3b4), sstep(.6, .15, u) * .55 * has); c = lerp3(c, hexc(0xf8f6f0), edge * tipk * .8); c = lerp3(c, hexc(0xe6d7b0), sstep(.0, -.1, y) * sstep(-.35, -.9, n[:, 1]) * .35 + sstep(-.2, -.9, n[:, 2]) * .25); red, leg, bk, iris, lobe = 0, 0xdf7d26, 0xe39a34, (.20, .28, .42), 0
        else:                                               # เป็ดเทศบ้านสีน้ำตาล
            c = tone(0x684830); c = lerp3(c, hexc(0x40291b), (1 - edge) * sstep(.25, .6, u) * .7); c = lerp3(c, hexc(0xc49a68), sstep(.45, .85, 1 - np.minimum(1, e / .38)) * np.where(gr == 1, .35, .85) * has); c = lerp3(c, hexc(0xc7a477), shaft * .15); hd = M['a1'] + M['a2'] + M['a3']; c = np.where((gr == 1)[:, None], lerp3(c, hexc(0x6b4c33), .5), c); c = lerp3(c, hexc(0x33241b), sstep(.35, .95, nh[:, 2]) * sstep(2.0, 2.6, hd) * .75); c = lerp3(c, hexc(0xb79a74), sstep(2.0, 2.8, hd) * sstep(.1, -.6, nh[:, 2]) * .45); c = lerp3(c, hexc(0x2c1f18), (1 - sstep(.0014, .0036, np.abs(H[:, 2] - .0085 + .10 * (H[:, 1] + .006)))) * sstep(.018, .008, H[:, 1]) * (M['a3'] > .5) * (~beak) * .8)
            sp = gr == 13; c = np.where(sp[:, None], lerp3(tone(0x4b3524), hexc(0x2f4272), sstep(.52, .58, u) * sstep(.90, .84, u)), c); c = lerp3(c, hexc(0x17120f), sp * (sstep(.84, .88, u) * sstep(.95, .92, u) + sstep(.46, .50, u) * sstep(.56, .53, u))); c = lerp3(c, hexc(0xe8dfcd), sp * sstep(.92, .95, u) + (gr == 12) * sstep(.80, .88, u)); c = np.where((gr == 14)[:, None], lerp3(tone(0x3f2d21), hexc(0x9c7a54), edge * .5), c); red, leg, bk, iris, lobe = 0, 0xc8712a, 0x7f7440, (.24, .16, .10), 0
        c = c * j(.22 if not (duck and coat == 0) else .07); lum = c.mean(1); c = c * (1 + (s1 * .55 + s2 * .35) * (.10 + .06 * (1 - lum)) + cl * .05)[:, None] + ((s1 + .4 * s2) * .010)[:, None]; c = lerp3(c, c * .55, (1 - Q.sh)[:, None][:, 0] * (1.15 if lum.mean() < .6 else .75)); inn = wing & ~has; white = duck and coat == 0; c = lerp3(c, lerp3(c, c.mean(1, keepdims=True) * [1.0, .95, .88] * (.8 if not white else 1.05), .5), inn)
        # ── หน้า หงอน เหนียง จะงอย แข้ง
        if not duck:
            rd = tone(red) * (1 + .16 * fbm(p, .008, 3, 12) + .10 * fbm(p, .003, 2, 13))[:, None]; rd = lerp3(rd, hexc(0x7a1c18), sstep(.8, .3, ao) * .5); rd = lerp3(rd, hexc(0xd8574a), sstep(.026, .040, H[:, 2]) * .35); fr = skin & ~foot; k_ = np.clip(1 - feathered(kind, p + n * 0) + s2 * .10, 0, 1); c = np.where(fr[:, None], lerp3(c, rd, sstep(.35, .65, k_)), c); c = lerp3(c, hexc(lobe), (np.linalg.norm((np.abs(H) * [1, 0, 0] + H * [0, 1, 1] - [.0148, .0070, -.0060]) / [.006, .0052, .0070], axis=1) < 1) * fr * .75)
            bm = skin & (H[:, 1] < -.0175 + .10 * (H[:, 2] - .002)) & (H[:, 2] > -.0125) & (np.abs(H[:, 0]) < .0095) & (H[:, 2] < .0105); bw = bm * sstep(-.0165, -.0215, H[:, 1] - .10 * (H[:, 2] - .002)); bc = lerp3(tone(bk), hexc(0x5a4630), sstep(.5, 1., nh[:, 2]) * .45 + sstep(-.024, -.018, H[:, 1]) * .25); bc = lerp3(bc, hexc(0xdcc794), sstep(-.030, -.041, H[:, 1]) * .55); nos = 1 - sstep(.4, 1.3, np.linalg.norm((np.abs(H) * [1, 0, 0] + H * [0, 1, 1] - [.0052, -.0260, .0032]) / [.0026, .0042, .0015], axis=1)); bc = lerp3(bc, hexc(0x2a1e16), nos * .9); bc = lerp3(bc, hexc(0x8a4a40), (nh[:, 2] < -.5) * .6); c = np.where(beak[:, None], lerp3(bc, hexc(0xb86a60), (nh[:, 2] > .6) * .7), lerp3(c, bc, bw)); c = lerp3(c, hexc(0x3a1512), (1 - sstep(.0052, .0066, de)) * fr * .8)
        else:
            yb = billline(H); bm = skin & (H[:, 1] < yb + .003) & (H[:, 2] > -.024) & (np.abs(H[:, 0]) < .03); bw = bm * sstep(yb + .0014, yb - .0008, H[:, 1]); bc = tone(bk) * (1 + .06 * fbm(p, .012, 3, 12))[:, None]; bc = lerp3(bc, hexc(0xb86f1e) if coat == 0 else hexc(0x4a4326), sstep(.3, 1., nh[:, 2]) * sstep(.008, .001, np.abs(H[:, 0])) * .5); bc = lerp3(bc, hexc(0xefdcb8) if coat == 0 else hexc(0x2c281c), (1 - sstep(.7, 1.2, np.linalg.norm((H - [0, -.0868, -.0090]) / [.0052, .0052, .0060], axis=1))) * .8); nos = 1 - sstep(.4, 1.3, np.linalg.norm((np.abs(H) * [1, 0, 0] + H * [0, 1, 1] - [.0060, -.0470, .0045]) / [.0030, .0054, .0030], axis=1)); bc = lerp3(bc, hexc(0x3a2410), nos * .85); bc = lerp3(bc, hexc(0xc9785a), (nh[:, 2] < -.5) * .5); c = np.where(beak[:, None], lerp3(bc, hexc(0xc87a66), (nh[:, 2] > .6) * .6), lerp3(c, bc, bw)); c = lerp3(c, hexc(0x2a1d14) if coat else hexc(0xb59a72), (1 - sstep(.0054, .0070, de)) * skin * (.8 if coat else .55))
        lg = tone(leg) * (1 + .10 * fbm(p, .012, 3, 14))[:, None]; lg = lerp3(lg, hexc(leg) * .45, line * .55); lg = lerp3(lg, hexc(0x5b4a38), sstep(-.3, -.9, n[:, 2]) * (z < z0) * .45); lg = lerp3(lg, hexc(0xd8c9a4) if not duck else hexc(0x4a3420), claw * .85)
        if duck: web = foot & (z < .012) & (rad > .016) & (np.minimum(np.abs(ang), np.minimum(np.abs(ang - .46), np.abs(ang + .46))) * rad > .0045); lg = lerp3(lg, hexc(leg) * .80, web * .6)
        lw = (1 - feathered(kind, p)) * (z < hz + .04 * f) * skin; c = lerp3(c, lg, sstep(.35, .65, lw + s2 * .12 * (lw > .02)))
        c = c * mix(1, ao ** 1.1, .62 if not white else np.where(wing | (skin & fe & (np.abs(x) > .02)), .26, .50))[:, None]; kk = sk.on('eye'); q0 = eyes(kind)[0][0]; c[kk] = paint_eye(sk, kk, k.H.w(q0), k.H.d(GAZE), .92, .48, iris, (.10, .05, .04) if not duck else (.12, .10, .08), glint=.20); out.append(c)
    return out, nrm
def EYEP(kind): return np.array(eyes(kind)[0][0])

# ───────────── ท่าทาง ─────────────
class Biped:
    """ตัวช่วยท่านก: วางเท้า วางหัวตามตำแหน่ง กางปีก"""
    def __init__(s, m, k): f = k.foot; s.m, s.k, s.rig = m, k, Rig(m); x0, y0, _ = k.ank; s.tip = np.array([x0, y0 - .058 * f, 0]); s.sole = np.array([x0, y0 - .004 * f, 0]); s.hd = np.array(necks(k)[2]); s.knees = np.array(k.knee)
    def pose(s): return s.rig.pose()
    def foot(s, p, sd, dx=0., y=0., z=0., pitch=0., yaw=0., roll=0., toe=0., turn=0., sole=False):
        sx = 1 if sd == 'L' else -1; c = (s.sole if sole else s.tip) * [sx, 1, 1]; p.ik('thigh' + sd, 'shank' + sd, 'foot' + sd, c + [dx * sx, y, z], c, rot(pitch, roll * sx, yaw * sx), turn=turn * sx); p.set('toe' + sd, x=toe); return p
    def plant(s, p, **kw):
        for sd in 'LR': s.foot(p, sd, **kw)
        return p
    def head(s, p, x=0., y=0., z=0., pitch=0., yaw=0., roll=0.):
        """หัวอยู่ที่ตำแหน่งท่าพัก + (x, y, z) ในแกนโลก หันทิศรวมตามมุม คองอเอง"""
        p.ik('neck1', 'neck2', 'head', s.hd + [x, y, z], s.hd, rot(pitch, roll, yaw)); return p
    def wing(s, p, sd, open=0., lift=0., pitch=0., tip=0., tlift=0.):
        """กางปีก open = กางออกข้าง lift = ยกขึ้น tip/tlift = ท่อนปลายเพิ่ม"""
        q = -1 if sd == 'L' else 1; i = p.r.ix; p.L[i['wing1' + sd]] = ry(q * lift) @ rz(q * open) @ rx(pitch); p.L[i['wing2' + sd]] = ry(q * tlift) @ rz(q * tip); return p
    def walk(s, n, v, duty, lift, pitch=(.62, 1.15, -.16), mid=0., low=.006, bob=.005, sway=.006, roll=.03, yaw=.05, lean=0., bobhead=.6, hz=0., hy=0., hp=0., wings=None, tail=.03, toe=.7, narrow=0., fps=30, tyaw=0.):
        """เดิน/วิ่งสองขา หัวนกค้างนิ่งในอากาศช่วงหนึ่งแล้วพุ่งไปข้างหน้า (bobhead = สัดส่วนเวลาที่หัวนิ่ง, 0 = ไม่โยก)"""
        T = n / fps; tr = v * duty * T
        def fn(t):
            p = s.pose(); w = math.cos(2 * math.pi * (t - duty / 2)); p.t[:] = (sway * w, 0, -low + bob * math.cos(4 * math.pi * (t - duty / 2))); p.set('body', x=lean, y=roll * w, z=yaw * math.cos(2 * math.pi * t)); p.set('tail', x=tail * wave(t, .1, 2), z=tyaw * math.sin(2 * math.pi * (t - .1)))
            for sd, o in (('L', 0.), ('R', .5)): y, z, a = step(t - o, duty, tr, lift, *pitch); u = ((t - o) % 1 - duty) / (1 - duty); s.foot(p, sd, dx=-narrow, y=y + mid, z=z, pitch=a, toe=toe * math.sin(math.pi * min(1., u / .74)) ** 1.5 if u > 0 else 0.)
            u = (2 * (t - .06)) % 1; A = v * T / 2 * bobhead; b = 0.
            if bobhead: b = A * (u / bobhead - .5) if u < bobhead else A * (.5 - ease((u - bobhead) / (1 - bobhead)))
            s.head(p, x=sway * w * .4, y=hy + b, z=hz - low * .5, pitch=hp); [s.wing(p, sd, **wings(t)) for sd in 'LR'] if wings else 0; return p
        return fn

def clips(m, kind):
    k = KIND[kind]; q = Biped(m, k); P = q.pose; duck, cock = kind == 'duck', kind == 'rooster'; W = q.rig.W; ix = q.rig.ix; trunk = W[:, ix['body']] > .6; f = k.foot; belly = trunk & (m.v0[:, 2] < k.knee[2] + .02)
    def idle(t):
        p = P(); br = wave(t, 0, 2); yw, pt, rl, fx, uz = saccade(t, [(.03, (.55, .05, .06, 0, 0)), (.17, (.30, .16, -.10, .004, -.004)), (.30, (-.12, -.06, .0, 0, .004)), (.40, (-.62, .04, -.05, 0, 0)), (.56, (-.45, .20, .14, .006, -.008)), (.68, (.05, 0, 0, 0, 0)), (.82, (.12, -.10, -.12, 0, .006)), (.93, (0, 0, 0, 0, 0))], .030); p.t[:] = (.002 * wave(t, .1), 0, -.003 + .0008 * br); p.set('body', x=.010 * br); sh = pulse(t, .74, .10)
        p.set('tail', x=-.04 * br + .10 * sh, z=.22 * sh * math.sin(t * 2 * math.pi * 14)); q.head(p, z=-.003 + uz * f, y=fx, yaw=yw, pitch=pt, roll=rl); [q.wing(p, sd, open=.05 * sh, lift=.04 * sh + .008 * br) for sd in 'LR']; return q.plant(p)
    def sit_(p, z=None):
        p.t[2] = -k.knee[2] + .075 * f; p.ground(.0, belly); q.plant(p, y=.004, dx=.004); p.ground(.0); return q.plant(p, y=.004, dx=.004)
    DEADW = {'L': (.04, 0, .30), 'R': (.07, -.02, .52)}             # ปีกตอนตาย (กาง, ยก, สะบัดไปทางหลัง): ปีกบนทิ้งตัวแผ่คลุมหลัง ไม่ชี้ฟ้า
    def die(t):
        a = P(); e = ease(t / .25); a.t[:] = (0, .01 * e, -.03 * e * f); a.set('body', x=.16 * e); q.head(a, y=.02 * e, z=-.05 * e * f, pitch=.4 * e, roll=.3 * e); fl = math.exp(-t * 2.2) * math.sin(math.pi * min(1, t * 1.6)) ** .6 if t < .62 else 0; q.plant(a, sole=True)
        if t < .15: p = a
        else: w = min(1., (t - .15) / .45) ** 1.6; p = blend(a, end, w)
        fp = math.sin(t * 2 * math.pi * 5.5); g = ease((t - .3) / .4); [q.wing(p, sd, open=.95 * fl + DEADW[sd][0] * g, lift=fl * .75 * fp + DEADW[sd][1] * g, pitch=DEADW[sd][2] * g, tip=.35 * fl) for sd in 'LR']
        if .15 <= t < 1: p.t[2] += max(0, -p.skin()[:, 2].min())
        if t > .6: b = math.exp(-(t - .6) * 9) * math.sin((t - .6) * 46); p.mul('shankR', x=.35 * b); p.mul('shankL', x=-.3 * b); p.mul('neck2', z=.10 * b)
        return p
    def down():
        p = P(); p.set('body', y=1.42, x=.06); p.t[:] = (.03, 0, -.10); p.set('neck1', x=.55, z=.10); p.set('neck2', x=.28, z=.15); p.set('head', x=.15, y=.10); p.set('beak', x=.22 if not duck else .07); p.set('tail', x=-.15)
        for sd, u in (('L', 0), ('R', 1)): p.set('thigh' + sd, x=.30 - .35 * u); p.set('shank' + sd, x=-.35 + .15 * u); p.set('foot' + sd, x=.85); p.set('toe' + sd, x=.55); q.wing(p, sd, *DEADW[sd])
        p.ground(.0, trunk)
        for n, a, u, v in (('neck1', 'y', -.9, .9), ('neck2', 'y', -.6, .6), ('head', 'y', -.5, .5), ('thighL', 'y', -.9, .6), ('thighR', 'y', -.6, .9), ('tail', 'y', -.5, .5)): p.drop(n, a, u, v, sel=p.sub(n))
        if p.skin()[:, 2].min() < -.002: p.ground(0)
        return p
    end = down()
    if not duck:
        gz = -(k.H.o[2] - (.050 if not cock else .058)); lean, dz, dy = (.74, -.038, .014) if not cock else (1.20, -.120, .036)
        def bow(t, a):
            """ก้มจิก a 0-1"""
            p = P(); p.set('body', x=lean * a); p.t[:] = (0, dy * a, dz * a); return p
        def eat(t):
            pk = max(pulse(t, .14, .075), pulse(t, .27, .075), pulse(t, .52, .075), pulse(t, .64, .075), pulse(t, .76, .075)); a = ease(1.08 * keys(t, [(0, .80), (.10, 1), (.32, 1), (.40, .72), (.47, 1), (.80, 1), (.90, .84), (1, .80)])); lk = .5 * pulse(t, .40, .12); p = bow(t, a); up = 1 - pk; hx = .030 * math.sin(2 * math.pi * t) * f
            q.head(p, x=hx, y=(-.035 if not cock else -.030) * f + .030 * up * f * 0, z=gz + .042 * up * f + .045 * lk * f, pitch=.62 + .20 * pk - .45 * lk, yaw=.35 * math.sin(2 * math.pi * t) * up + lk, roll=.25 * lk); p.set('beak', x=.28 * pulse(t, .33, .05) + .25 * pulse(t, .83, .05) + .18 * up * abs(math.sin(t * 40)) * (a > .95)); p.set('tail', x=-(.34 if not cock else .26) * a + .05 * pk); return q.plant(p)
        def sleep(t):
            br = wave(t, 0, 2); p = P(); lv = .24 if cock else -.03; p.set('body', x=lv); sit_(p); p.set('body', x=lv + .008 * br); nod = pulse(t, .62, .20); q.head(p, y=.045 * f, z=p.t[2] - (.050 if not cock else .075) + .0025 * br - .006 * nod, pitch=.10 + .10 * nod, yaw=.10); p.set('tail', x=(-.12 if not cock else .16) + .01 * br); p.set('tail2', x=.22) if cock else 0; [q.wing(p, sd, open=.05, lift=.02 + .014 * br, pitch=0) for sd in 'LR']; return p
        fw = lambda n, v_: (lambda t: dict(open=.62 + .10 * wave(t, .25), lift=.18 + .42 * wave(t), pitch=0, tip=.22, tlift=.16 * wave(t, -.15)))
    else:
        def eat(t):
            """ไซ้จะงอยตักกับพื้น"""
            a = ease(1.1 * keys(t, [(0, 1), (.60, 1), (.73, .05), (.86, .10), (1, 1)])); sw = wave(t, 0, 5) * a; p = P(); p.set('body', x=.46 * a - .04 * (1 - a)); p.t[:] = (0, .016 * a, .004 * a); q.head(p, x=.028 * wave(t, 0, 1) * a, y=(-.046 + .010 * wave(t, .1, 2)) * a, z=-(k.H.o[2] - .076) * a + .003 * sw, pitch=.62 * a - .30 * (1 - a), yaw=.30 * wave(t, 0, 1) * a, roll=.04 * sw); p.set('beak', x=.10 * abs(math.sin(t * 2 * math.pi * 5)) * a + .16 * abs(math.sin(t * 2 * math.pi * 6)) * (1 - a)); p.set('tail', x=-.16 * a, z=.30 * pulse(t, .8, .1) * math.sin(t * 90)); return q.plant(p)
        def sleep(t):
            br = wave(t, 0, 2); p = P(); p.set('body', x=-.02); sit_(p); p.set('body', x=-.02 + .008 * br); q.head(p, x=.020, y=.112, z=p.t[2] - .082 + .002 * br, pitch=.42, yaw=2.75, roll=0); p.twist('neck1', 'neck2', .75); p.twist('neck2', 'head', 1.75); p.set('tail', x=-.05); [q.wing(p, sd, open=.0, lift=.012 * br) for sd in 'LR']; return p
        def swim(t):
            """ลอยน้ำ: z = 0 คือผิวน้ำ ขาพายสลับกันใต้น้ำ"""
            p = P(); p.t[:] = (0, 0, -.122 + .003 * wave(t, .1, 2)); p.set('body', x=-.03 + .012 * wave(t, 0, 2), y=.025 * wave(t, .1), z=.05 * wave(t, .05)); p.set('tail', x=.06 * wave(t, .2, 2), z=.10 * wave(t, .3))
            for sd, o in (('L', 0.), ('R', .5)): u = (t - o) % 1; y = .062 * math.cos(2 * math.pi * u) * -1; back = u < .5; q.foot(p, sd, y=.045 + y, z=-.105 + (0 if back else .022 * math.sin(math.pi * (u - .5) * 2)), pitch=.75 + .55 * math.sin(2 * math.pi * (u - .02)), toe=0. if back else .5, sole=True)
            q.head(p, y=.012 * wave(t, .1, 2), z=-.122, pitch=.02); return p
    def call(t):
        """โก่งคอขัน: กระพือปีกก่อน แล้วยืดตัวขัน"""
        a = keys(t, [(0, 0), (.16, 0), (.34, 1), (.80, 1), (.94, 0), (1, 0)]); fl = ease(t / .05) * ease((.26 - t) / .06); w = math.sin(2 * math.pi * t * 11); v = keys(t, [(0, 0), (.34, 0), (.42, 1), (.52, .7), (.60, 1), (.78, .9), (.84, 0), (1, 0)]); tr = .010 * math.sin(t * 160) * v; p = P(); p.set('body', x=-.26 * a - .06 * fl); p.t[:] = (0, .010 * a, .008 * a - .004); p.set('tail', x=.34 * a); p.set('tail2', x=-.10 * a)
        q.head(p, y=.040 * a - .030 * v * (t > .5) + .02 * fl, z=.048 * a - .012 * v * (t > .5) + tr, pitch=-.86 * a + .16 * v); p.set('beak', x=.70 * v); [q.wing(p, sd, open=.85 * fl + .06 * a, lift=.30 * fl + .62 * fl * w, tip=.25 * fl, tlift=.25 * fl * math.sin(2 * math.pi * t * 11 - .6)) for sd in 'LR']; return q.plant(p)
    L = [('idle', 108, 1, 0, idle)]
    if kind == 'hen': L += [('walk', 18, 1, .34, q.walk(18, .34, .62, .040, mid=.006, hy=.014, hz=-.014)), ('run', 9, 1, 1.55, q.walk(9, 1.55, .36, .055, pitch=(.75, 1.35, -.20), mid=.012, low=.014, bob=.008, lean=.20, bobhead=0, hy=-.040, hz=-.050, hp=.10, wings=fw(9, 1), sway=.004, yaw=.08))]
    if cock: L += [('walk', 21, 1, .48, q.walk(21, .48, .62, .070, mid=.010, low=.010, hy=.018, hz=-.016)), ('run', 11, 1, 2.0, q.walk(11, 2.0, .36, .095, pitch=(.75, 1.35, -.20), mid=.016, low=.024, bob=.012, lean=.30, bobhead=0, hy=-.070, hz=-.085, hp=.10, wings=fw(11, 1), sway=.004, yaw=.08))]
    if duck: L += [('walk', 21, 1, .24, q.walk(21, .24, .64, .036, toe=.40, pitch=(.55, .85, -.20), mid=.004, low=.004, bob=.003, sway=.014, roll=-.13, yaw=.12, bobhead=.25, narrow=.012, tyaw=.22)), ('run', 11, 1, .95, q.walk(11, .95, .42, .046, toe=.40, pitch=(.70, 1.0, -.24), mid=.006, low=.008, bob=.006, sway=.012, roll=-.12, yaw=.13, lean=.06, bobhead=0, hy=-.030, hz=-.030, hp=.04, narrow=.010, tyaw=.25, wings=lambda t: dict(open=.45 + .08 * wave(t, .25), lift=.14 + .28 * wave(t), tip=.15)))]
    L += [('eat', 75 if not duck else 66, 1, 0, eat)] + ([('swim', 30, 1, .35, swim)] if duck else []) + [('sleep', 96, 1, 0, sleep)] + ([('call', 72, 0, 0, call)] if cock else []) + [('die', 32, 0, 0, die)]
    make_clips(m, L)

# ───────────── ประกอบ ─────────────
def build(kind, S=512):
    k = KIND[kind]; H = k.H; duck, cock = kind == 'duck', kind == 'rooster'; c = sculpt(kind); hi = c.mesh('skin_hi', k.lo, k.hi, k.step); soft(hi, lambda v: feathered(kind, v), 14); src = c.mesh('src', k.lo, k.hi, k.step * 1.15); soft(src, lambda v: feathered(kind, v), 12); log('ปั้น', len(hi.data.vertices)); f = k.foot; x0, y0, z0 = k.ank
    e = EYEP(kind); jt = np.array([k.hock, k.ank])
    def dens(v, d1=False):
        h = H.l(v); w = np.ones(len(v)); hd = np.linalg.norm(h - [0, -.012 if not duck else -.03, .004], axis=1) < (.045 if not duck else .07); w[hd] = (6 if not d1 else 5) if not duck else (4 if not d1 else 3); w[hd & (h[:, 2] > .020)] = 12 if not duck else 4; ft = v[:, 2] < z0 * 1.6; w[ft] = 7 if d1 else 10
        if not d1: w[np.linalg.norm(np.abs(h) * [1, 0, 0] + h * [0, 1, 1] - e, axis=1) < .0085] = 30
        return w * (1 + 2.5 * np.exp(-(np.linalg.norm(v[:, None] - jt[None], axis=2).min(1) / (.012 * f)) ** 2)) * np.where((tailu(kind, v) > .02) & (v[:, 1] > .12), 1.6, 1.)
    n0, n1 = {'hen': (1180, 290), 'rooster': (1080, 262), 'duck': (1160, 290)}[kind]; Ps = [sculpted('skin', hi, src, n0, n1, dens, cage=.006, dens1=lambda v: dens(v, True), lim=.005)]; delete(src); log('LOD0')
    wh = hug(hug(wing(kind).mesh('wing_hi', k.lo, k.hi, k.step), hi, lambda v: wingedge(kind, v), .0030), hi, lambda v: wingedge(kind, v) ** 2 * (wingq(kind, v)[2] > 0), -.0022); Ps.append(sculpted('wing', wh, wh, 180, 50, cage=.004, pre=9000, lim=.003, bone='wing')); o = np.array(H.o)
    if cock: sh = sickles().mesh('sick_hi', k.lo, k.hi, k.step); Ps.append(sculpted('sick', sh, sh, 168, 62, cage=.004, pre=9000, lim=.003, bone='sick'))
    bh = beak(kind).mesh('beak_hi', (0, o[1] - .11 * H.k, o[2] - .05), (.03, o[1] + .02, o[2] + .03), .0006); Ps.append(sculpted('beak', bh, bh, 40, 14, cage=.002, bone='beak', pre=3000, lim=.0015)); q, r = eyes(kind)[0]; q, r, g = H.w(q), r * H.k, H.d(GAZE); hv, hf = eyecap(q, r, g, 28, 12, 1.3); a, b, _ = mirror(hv, hf); eh = mesh_np('eye_hi', a, b); v, t = eyecap(q, r * 1.02, g, 8, 2, 1.12); Ps.append(Piece('eye', eh, v, t, 8, bone='head', cage=.002))
    def wbone(v, W, ix, u): t = sstep(.36, .62, wingq(kind, v[u])[0]); W[u] = 0; L = v[u, 0] > 0; W[u, np.where(L, ix['wing1L'], ix['wing1R'])] = 1 - t; W[u, np.where(L, ix['wing2L'], ix['wing2R'])] = t
    def sbone(v, W, ix, u): t = sstep(.045, .125, tailu(kind, v[u])); W[u] = 0; W[u, ix['tail']] = 1 - t; W[u, ix['tail2']] = t
    for p_ in Ps: p_.bone = {'wing': wbone, 'sick': sbone}.get(p_.bone, p_.bone)
    m = Model(kind, S, Ps, chart(kind), {1: 1.45 if not duck else 1.35, 103: 1.2, 104: 1., 110: 1., 111: .55, 112: 1.25, 100: 1.12, 101: .42, 106: .85, 107: .6, 108: .85, 109: .6, 130: 2.6, 5: .8, 6: .6, 3: .7}); sk = m.bake(S * SS if S > 512 else S * 2, 14); plates(sk, ('wing', 'sick'), m.v0, m.f0, m.uv0); plates(sk, ('wing', 'sick'), m.v1, m.f1, m.uv1); log('เบค', len(sk.p)); cols, nf = paint(kind, sk); log('ทาสี')
    for i, c_ in enumerate(cols): sk.save(f'{kind}_c{i}', c_, S)
    sk.save_n(kind, nf, S); bones, tails = rig(kind)
    def fix(v, W, ix):
        a1, a2, a3 = neckw(k, v); n_ = (v[:, 1] < .03) & (v[:, 2] > k.knee[2]) & (a1 > 0); a1, a2, a3 = a1[n_], a2[n_], a3[n_]; W[n_] = 0; W[n_, ix['body']] = 1 - a1; W[n_, ix['neck1']] = a1 * (1 - a2); W[n_, ix['neck2']] = a1 * a2 * (1 - a3); W[n_, ix['head']] = a1 * a2 * a3
        t = tailu(kind, v); T = (v[:, 1] > .10) & (v[:, 2] > k.knee[2] - .03); a = sstep(-.01, .045, t[T]); W[T] *= 0; W[T, ix['body']] = 1 - a; W[T, ix['tail']] = a
        for sd, sx in (('L', 1), ('R', -1)): F = (v[:, 2] < z0 * 2) & (v[:, 0] * sx > 0); b = W[F][:, ix['shank' + sd]] * sstep(z0 * 1.0, z0 * 1.9, v[F, 2]); q = np.zeros_like(W[F]); q[:, ix['shank' + sd]] = b; q[:, ix['foot' + sd]] = 1 - b; W[F] = q; a = sstep(.004 * f, .016 * f, y0 - v[F, 1]) * (v[F, 2] < z0 * 1.6); W[F] *= (1 - a)[:, None]; W[F, ix['toe' + sd]] += a
    weigh(m, bones, tails, ('beak', 'wing1L', 'wing1R', 'wing2L', 'wing2R', 'toeL', 'toeR', 'tail', 'neck1', 'neck2', 'head') + (('tail2',) if cock else ()), fix, reach=[('thigh', 'body', .030 * f, .052 * f)]); export(kind, [('body', [m.low0, m.low1], 0)], bones, {'skins': len(cols)}); clips(m, kind); return m
