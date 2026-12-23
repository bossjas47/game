/** ทำมาหากินฝั่งเซิร์ฟเวอร์: นาข้าว ไม้ผล ปุ๋ย
 *  ทุกอย่างคิดเป็นรายชั่วโมงเกม ไม่มีงานต่อ tick ที่ต้องไล่ดูทั้งแผนที่ */
import { ACT } from '../shared/const';
import { OBJS, OT } from '../shared/defs';
import { FARM_BUILDS, FARM_TREES } from '../shared/farmdata';
import { FERT_H, FERT_UP, SUCKER } from '../shared/farm';
import { take } from '../shared/inv';
import { CROPS, PROFS } from '../shared/recipes';
import { fruitOf, type ObjState, type Op } from '../shared/state';
import type { Obj } from '../shared/world';
import type { Game } from './game';
import type { Pl } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), int = (a: number, b: number): number => a + Math.floor(R() * (b - a + 1));
const TREE_OF: Record<string, string> = Object.fromEntries(FARM_BUILDS.filter(b => b.out === 'sapling').map(b => [b.id, b.id.slice(2)]));

export class Farm {
  constructor(private g: Game) {}
  private isFarmer(p: Pl): boolean { return PROFS[p.prof].id === 'farmer'; }

  // ───────── ปลูก ─────────
  /** เพิ่งสร้างของชิ้นใหม่ */
  built(p: Pl, bid: string, id: number): void {
    const { g } = this, k = TREE_OF[bid];
    if (k) { g.setOs(id, { tree: { k, g: this.isFarmer(p) ? .1 : 0, w: .6 } }); g.xp(p, 'farm', 6); g.tell(p, `ปลูก${FARM_TREES[k].n}แล้ว รดน้ำบ้างจะโตไวขึ้น`, 'good'); }
    else if (bid === 'riceplot') { g.setOs(id, { crop: { k: 'rice', g: this.isFarmer(p) ? .12 : 0, w: 1 } }); g.xp(p, 'farm', 6); }
  }
  /** ปุ่มของวัตถุ คืน true ถ้าจัดการแล้ว */
  obj(p: Pl, o: Obj, f: Op): boolean {
    const { g } = this, d = OBJS[o.t], cx = o.x + .5, cz = o.z + .5, os = (): ObjState => g.s.os.get(o.id) ?? {}, go = (anim: number, fn: () => void, fx = ''): true => { if (fx) for (let t = .3; t < f.t; t += .9) g.after(t, () => { if (p.job) g.fx(fx, cx, cz); }); g.job(p, f.n, f.t, anim, () => { if (!g.w.objs.has(o.id)) return; if (f.snd) g.zeds.noise(cx, cz, f.snd); fn(); }); return true; };
    switch (f.op) {
      case 'look': return true;
      case 'fert': return go(ACT.dig, () => { const s = os(); if (s.fert! > 0 || !take(p.inv, 'manure', 1)) return; p.dInv = true; g.setOs(o.id, { ...s, fert: FERT_H }); g.xp(p, 'farm', 4); g.tell(p, 'ใส่ปุ๋ยแล้ว อีกสองวันนี้จะโตเร็วขึ้น', 'good'); }, 'dig');
      case 'twater': return go(ACT.drink, () => { const s = os(); if (!s.tree || !take(p.inv, 'water', 1)) return; p.dInv = true; g.setOs(o.id, { ...s, tree: { ...s.tree, w: 1 } }); g.xp(p, 'farm', 2); g.fx('splash', cx, cz, { r: 16 }); });
      case 'sucker': return go(ACT.dig, () => { const s = os(), k = SUCKER[d.id]; if (!k || (s.sk ?? 0) > g.hour) return; g.give(p, g.item(k.out, d.id === 'banana' ? int(1, 2) : 1)); g.setOs(o.id, { ...s, sk: g.hour + k.hours / g.opt.grow }); g.xp(p, 'farm', 5); }, d.id === 'banana' ? 'dig' : 'rustle');
      case 'fruit': if (d.id !== 'papayat') return false; return go(ACT.search, () => { const q = fruitOf(d.id)!; g.give(p, g.item(q[0], int(q[1], q[2]))); g.give(p, g.item('s_papaya', int(1, 2))); g.setOs(o.id, { ...os(), pick: g.hour + q[3] / g.opt.grow }); g.book.add(p, 'fruit'); g.xp(p, 'farm', 3); }, 'rustle');
      case 'chop': if (d.id !== 'papayat' && d.id !== 'limet') return false; return go(ACT.swing2, () => { if (d.id === 'limet') g.give(p, g.item('stick', 2)); g.book.add(p, 'chop'); g.xp(p, 'fit', 6); g.fx('treefall', cx, cz); g.delObj(o.id, true); }, 'chop');
      case 'dis': if (d.id === 'sapling') return go(ACT.dig, () => { const t = os().tree, T = t && FARM_TREES[t.k]; g.delObj(o.id); if (T) g.give(p, g.item(T.seed)); }, 'dig');
    }
    return false;
  }

  // ───────── ทุกชั่วโมงเกม ─────────
  hourly(): void {
    const { g } = this, s = g.s, grow = g.opt.grow, done: [Obj, string][] = [];
    for (const [id, st] of s.os) {
      const o = g.w.objs.get(id); if (!o) continue; const d = OBJS[o.t]; let ch = false;
      const c = st.crop; if (c) { const C = CROPS[c.k]; if (d.id === 'ricefield') c.w = 1; if (C && st.fert! > 0 && c.g < 1 && c.w > .05) { const was = c.g; c.g = Math.min(1, c.g + grow / C.hours * FERT_UP); ch = c.g >= 1 || Math.floor(c.g * 8) !== Math.floor(was * 8); } }
      const t = st.tree; if (t) { const T = FARM_TREES[t.k]; if (!T) continue; const was = t.g; t.g = Math.min(1, t.g + grow / T.hours * ((t.w > .05 ? 1 : .55) + (st.fert! > 0 ? FERT_UP : 0))); t.w = Math.max(0, Math.min(1, t.w - .02 + s.rain * .5)); ch = Math.floor(t.g * 10) !== Math.floor(was * 10) || ch; if (t.g >= 1) done.push([o, T.obj]); }
      if (st.fert! > 0) { if (st.pick! > s.hour) st.pick! -= FERT_UP; st.fert!--; if (st.fert! <= 0) { delete st.fert; ch = true; } }
      if (ch) g.setOs(id, st);
    }
    // ต้นที่โตเต็มที่กลายเป็นไม้ผลจริง ออกลูกชุดแรกในราวครึ่งวันถึงหนึ่งวัน
    for (const [o, k] of done) { g.delObj(o.id); const n = g.addObj(OT(k), o.x, o.z, o.r, o.v); g.setOs(n.id, { pick: s.hour + rnd(10, 22) / grow }); }
  }
}
