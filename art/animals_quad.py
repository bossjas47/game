"""ท่าทางสัตว์สี่เท้า ใช้ร่วมกันระหว่างหมา แมว ควาย (ต่างกันที่ตัวเลข)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animals_kit import *

class Quad:
    """ตัวช่วยวางขา: cf/ch = จุดปลายนิ้วเท้าหน้า/หลังข้างซ้ายในท่าพัก, bf/bh = จุดอุ้งเท้า"""
    LEG = {'f': ('fu', 'fl', 'fp'), 'h': ('hu', 'hl', 'hp')}
    def __init__(s, m, cf, ch, bf=None, bh=None): s.m, s.rig, s.c, s.b = m, Rig(m), {'f': np.array(cf, float), 'h': np.array(ch, float)}, {'f': np.array(bf or cf, float), 'h': np.array(bh or ch, float)}
    def foot(s, p, k, dx=0., y=0., z=0., pitch=0., yaw=0., roll=0., turn=0., ball=False, fold=0.):
        """k = 'fL','fR','hL','hR'  (dx ออกข้างนอก, y ถอยหลัง, z ยก) จากตำแหน่งท่าพัก"""
        q, sd = k[0], k[1]; sx = 1 if sd == 'L' else -1; c = (s.b if ball else s.c)[q] * [sx, 1, 1]; p.ik(*[n + sd for n in s.LEG[q]], c + [dx * sx, y, z], c, rot(pitch, roll * sx, yaw * sx), turn=turn * sx, fold=fold); return p
    def plant(s, p, only='fh', **kw):
        for q in only:
            for sd in 'LR': s.foot(p, q + sd, **kw)
        return p
    def walk(s, n, v, duty, off, lift=(.05, .05), pitch=((.55, 1.25, -.10), (.60, .95, -.10)), mid=(0., 0.), bob=.006, sway=.006, nod=.05, low=.008, tail=.16, roll=.03, yaw=.05, head=0., neck=0., fps=30, extra=None, dx=0., tx=(0., 0.)):
        """เดินลำดับข้าง: หลังซ้าย หน้าซ้าย หลังขวา หน้าขวา  off = เฟสเท้าแตะพื้น"""
        tr = v * duty * n / fps
        def fn(t):
            p = s.rig.pose(); c1, c2 = math.cos(2 * math.pi * (t - off['hL'])), math.cos(2 * math.pi * (t - off['fL'])); p.t[:] = (sway * wave(t, -off['hL'] - .06), 0, -low + bob * math.cos(4 * math.pi * (t - off['hL'] - duty * .5)))
            p.set('body', x=.012 * wave(t, .1, 2), y=-roll * wave(t, -off['hL'] - .06), z=-yaw * c1); p.set('chest', x=-.012 * wave(t, .1, 2), y=roll * .7 * wave(t, -off['hL'] - .06), z=yaw * c1 - yaw * .8 * c2); nd = nod * wave(t, .12 - off['fL'], 2)
            p.set('neck', x=neck + nd, z=yaw * .5 * c2); p.set('head', x=head - nd * .55, z=yaw * .3 * c2)
            for i, nm in enumerate(('tail1', 'tail2')):
                if nm in s.rig.ix: p.set(nm, x=tx[i] + .04 * wave(t, .3 - i * .1, 2), z=tail * (1 + .5 * i) * wave(t, .1 - i * .13))
            for k in ('hL', 'hR', 'fL', 'fR'): j = 'fh'.index(k[0]); y, z, a = step(t - off[k], duty, tr, lift[j], *pitch[j]); s.foot(p, k, dx=dx, y=y + mid[j], z=z, pitch=a)
            if extra: extra(p, t)
            return p
        return fn
    def gallop(s, n, v, duty, off, flex=.24, lift=(.09, .055), pitch=((.55, 1.5, -.15), (.75, 1.1, -.10)), mid=(0., 0.), hop=.03, low=.02, pit=.07, neck=.18, head=-.12, tail=(-.5, -.3), fps=30, extra=None, knee=.25):
        """ควบ: สันหลังงอตอนเก็บขา เหยียดตอนพุ่ง  off = เฟสเท้าแตะพื้น  knee = หุบเข่าหลังแนบท้องตอนเหวี่ยง (กันต้นขาดันหนังท้อง)"""
        tr = v * duty * n / fps; hm = (off['hL'] + off['hR']) / 2; fm = (off['fL'] + off['fR']) / 2
        def fn(t):
            p = s.rig.pose(); g = math.cos(2 * math.pi * (t - hm + .04)); e = .5 - .5 * g; p.t[:] = (0, 0, -low + hop * math.cos(4 * math.pi * (t - (hm + fm) / 2 - duty * .5)))            # g = +1 ตอนขาหลังกำลังแตะ (ตัวงอ)
            p.set('body', x=-flex * .5 * g + pit * wave(t, -hm + .15)); p.set('chest', x=flex * g - pit * .4 * wave(t, -hm + .15)); p.set('neck', x=neck - flex * .55 * g); p.set('head', x=head + flex * .25 * g - pit * .4 * wave(t, -hm + .15))
            for i, nm in enumerate(('tail1', 'tail2')):
                if nm in s.rig.ix: p.set(nm, x=tail[i] + .16 * wave(t, -hm - .1 * i))
            for k in ('hL', 'hR', 'fL', 'fR'): j = 'fh'.index(k[0]); y, z, a = step(t - off[k], duty, tr, lift[j], *pitch[j]); s.foot(p, k, y=y + mid[j], z=z, pitch=a, fold=.66 * (z > 0), turn=knee * z / lift[j] * j)
            if extra: extra(p, t)
            return p
        return fn
