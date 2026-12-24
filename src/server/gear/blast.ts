/** นาฬิกาปลุก คีมตัดเหล็ก และแท่งระเบิด: ฝั่งเซิร์ฟเวอร์ */
import { ACT, E, ES, FL, angTo } from '../../shared/const';
import { OBJS } from '../../shared/defs';
import { depthAt } from '../../shared/flood';
import { BELLS, CLOCK, CUT, RING_R, bellAt, canSnip } from '../../shared/gear/blast';
import { def, hasTool, type Item } from '../../shared/items';
import type { C2S } from '../../shared/net';
import type { Op } from '../../shared/state';
import { idx, inMap, type Obj } from '../../shared/world';
import { ZS, ZT, isGhost } from '../../shared/zombies';
import { linked } from '../acts';
import type { Game } from '../game';
import type { Pl } from '../types';
import type { Part } from './part';

const R = Math.random;
/** ท่าที่ซอมบี้ว่างพอจะหันมาทุบนาฬิกา */
const FREE = new Set<number>([ZT.idle, ZT.walk, ZT.run, ZT.crawl]);

export class Blast implements Part {
  /** นาฬิกาที่ตั้งไว้ → เวลาเกมที่จะเรียกซอมบี้ครั้งต่อไป (เวลาที่จะดังอยู่ในสถานะของวัตถุ จึงอยู่ในเซฟและทุกคนเห็นเอง) */ private bells = new Map<number, number>(); private bt = 0;
  constructor(private g: Game, d?: Record<string, never>) { void d; for (const [id, st] of g.s.os) if (st.bell) this.bells.set(id, 0); }
  save(): unknown { return undefined; }

  // ───────── จุดต่อ ─────────
  update(dt: number): void { if (this.bells.size && (this.bt -= dt) <= 0) { this.bt = .25; this.ring(); } }
  hear(p: Pl, m: C2S): boolean { if (m.k !== 'gear') return false; if (m.o === 'aset') { this.wind(p, m); return true; } return false; }
  obj(p: Pl, o: Obj, f: Op): boolean {
    if (o.t !== CLOCK) return false; const { g } = this; if (f.op === 'aset') { this.wind(p, { k: 'gear', o: 'aset', n: o.id, t: 1 }); return true; } if (f.op !== 'apick') return false;
    g.job(p, f.n, f.t, ACT.search, () => { if (g.w.objs.get(o.id) !== o) { g.tell(p, 'นาฬิกาไม่อยู่ตรงนี้แล้ว', 'warn'); return; } const on = !!g.s.os.get(o.id)?.bell; this.bells.delete(o.id); g.delObj(o.id); g.give(p, g.item('alarmclk')); g.fx(on ? 'aclkoff' : 'pick', o.x + .5, o.z + .5, { r: 20 }); g.dirty = true; }); return true;
  }
  /** คีมตัดเหล็ก: รั้วตาข่ายกลายเป็นช่องที่ใครก็เดินผ่านได้ แม่กุญแจหลุดแล้วประตูยังปิดอยู่แต่เปิดได้ */
  edge(p: Pl, e: number, f: Op): boolean {
    if (f.op !== 'snip') return false; const { g } = this, w = g.w, k = w.getK(e), [x, z] = w.edgeMid(e), ok = (): boolean => w.getK(e) === k && canSnip(k, w.getS(e)); if (!ok()) return true;
    g.job(p, f.n, f.t, ACT.craft, () => {
      if (!hasTool(p.inv, 'cut')) { g.tell(p, 'ไม่มีคีมตัดเหล็กในกระเป๋าแล้ว', 'warn'); return; } if (!ok()) { g.tell(p, 'ตรงนี้ถูกตัดไปแล้ว', 'info'); return; } g.zeds.noise(x, z, f.snd ?? 3); g.xp(p, 'build', 4);
      if (k === E.mesh) { g.setEdge(e, E.opening, CUT, p.id); g.wear(e); g.fx('snipx', x, z, { a: e & 1, r: 26 }); g.tell(p, 'ตัดเป็นช่องแล้ว ซอมบี้ก็เดินผ่านช่องนี้ได้', 'warn'); return; }
      for (const q of linked(g, e)) { const s = w.getS(q); if (canSnip(k, s)) g.setEdge(q, k, s & ~ES.locked, p.id); } g.fx('snipk', x, z, { r: 20 }); g.tell(p, 'แม่กุญแจขาดแล้ว เปิดได้เลย', 'good');
    });
    const j = p.job; for (let t = 0; t < f.t - .3; t += .85) g.after(t, () => { if (j && p.job === j) g.fx('snip', x, z, { p: p.id, r: 18 }); }); return true;
  }
  /** หักของออกจากกระเป๋าหนึ่งชิ้น คืน false ถ้าไม่ได้ถืออยู่แล้ว (ทิ้งหรือส่งให้เพื่อนไประหว่างทำ) */
  private spend(p: Pl, i: Item): boolean { const n = p.inv.indexOf(i); if (n < 0 || i.n < 1) return false; if (--i.n <= 0) p.inv.splice(n, 1); p.dInv = true; return true; }

  // ───────── นาฬิกาปลุก ─────────
  /** ช่องใกล้เท้าที่ตั้งนาฬิกาได้ หรือเหตุผลที่วางไม่ได้ */
  private spot(p: Pl): [number, number] | string {
    const { w, s } = this.g, X = Math.floor(p.x), Z = Math.floor(p.z); let why = 'ตรงนี้ไม่มีที่ว่างให้วาง ขยับไปอีกนิด'; const d = ([a, b]: number[]): number => Math.hypot(X + a + .5 - p.x, Z + b + .5 - p.z);
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].sort((q, r) => d(q) - d(r))) {
      const x = X + a, z = Z + b; if (!inMap(x, z)) continue; const i = idx(x, z), f = w.floor[i]; if (f === FL.water || f === FL.paddy || depthAt(s, x + .5, z + .5) > 8) { why = 'ตรงนี้เป็นน้ำ วางแล้วนาฬิกาจม'; continue; }
      if (w.block[i] || w.post[i] || (w.at[i] ?? []).some(q => { const o = w.objs.get(q); return !!o && (o.t === CLOCK || !!OBJS[o.t].solid); }) || !w.reach(p.x, p.z, x + .5, z + .5)) continue; return [x, z];
    } return why;
  }
  /** ไขลานแล้ววางลงที่เท้า (id = ของในกระเป๋า) หรือตั้งเวลาใหม่ให้เรือนที่วางอยู่ (n = วัตถุ) t = เวลาที่เลือกใน BELLS */
  private wind(p: Pl, m: C2S): void {
    const { g } = this, set = Number(m.n) || 0, no = (s: string): void => g.tell(p, s, 'warn'), B = BELLS[Math.round(Number(m.t))] ?? BELLS[1], go = (o: Obj): void => { g.setOs(o.id, { ...g.s.os.get(o.id), bell: Math.round((g.time + B[0]) * 1000) }); this.bells.set(o.id, 0); g.dirty = true; g.fx('aclkset', o.x + .5, o.z + .5, { r: 20 }); g.tell(p, `นาฬิกาจะดังในอีก ${B[1].replace('วิ', 'วินาที')} รีบออกห่าง`, 'good'); };
    if (p.veh) { no('ลงจากรถก่อน'); return; } if (p.up) { no('ลงจากหอคอยก่อน'); return; }
    if (set) { const o = g.w.objs.get(set); if (o?.t !== CLOCK) { no('นาฬิกาไม่อยู่ตรงนี้แล้ว'); return; } if (Math.hypot(o.x + .5 - p.x, o.z + .5 - p.z) > 2.2 || !g.w.reach(p.x, p.z, o.x + .5, o.z + .5)) { no('ไกลไปนิด เข้าใกล้อีกหน่อย'); return; } g.job(p, 'ตั้งนาฬิกาปลุก', .8, ACT.craft, () => { if (g.w.objs.get(o.id) === o) go(o); else no('นาฬิกาไม่อยู่ตรงนี้แล้ว'); }); return; }
    const i = p.inv.find(q => q.u === m.id && def(q.t).id === 'alarmclk'); if (!i) { no('ไม่มีนาฬิกาปลุกในกระเป๋า'); return; } const at = this.spot(p); if (typeof at === 'string') { no(at); return; }
    g.job(p, 'ตั้งนาฬิกาแล้ววาง', 1, ACT.craft, () => { const c = this.spot(p); if (typeof c === 'string') { no(c); return; } if (!this.spend(p, i)) return; go(g.addObj(CLOCK, c[0], c[1], ((Math.round(p.a / (Math.PI / 2)) % 4) + 6) % 4)); });
  }
  /** เรือนที่ตั้งไว้ ตรวจทุก .25 วินาที */
  private ring(): void {
    const { g } = this, now = g.time * 1000; for (const [id, nx] of this.bells) {
      const o = g.w.objs.get(id), st = g.s.os.get(id); if (o?.t !== CLOCK || !st?.bell) { this.bells.delete(id); continue; } const b = bellAt(st.bell, now), x = o.x + .5, z = o.z + .5; if (b === 1) continue;
      if (!b) { this.bells.delete(id); g.setOs(id, { ...st, bell: 0 }); g.dirty = true; continue; }
      if (g.time >= nx) { this.bells.set(id, g.time + 2); g.noise(x, z, RING_R, 6); for (const p of g.live) if (p.sleep && Math.hypot(p.x - x, p.z - z) < 16) { g.wake(p); g.tell(p, 'เสียงนาฬิกาปลุกทำให้ตื่น'); } }
      this.paw(o, x, z);
    }
  }
  /** ซอมบี้ที่มายืนรุมมีโอกาสทุบ โดนสองทีก็พัง ตัวใหญ่ทีเดียวพัง */
  private paw(o: Obj, x: number, z: number): void {
    const { g } = this; let n = 0; for (const q of g.zeds.list) {
      if (Math.abs(q.x - x) > 1.3 || Math.abs(q.z - z) > 1.3 || q.tgt || q.cd > 0 || isGhost(q.kind) || !FREE.has(q.st)) continue; if (++n > 6) return; if (R() > .0125) continue;
      g.zeds.set(q, ZT.bash); q.cd = 1; q.a = angTo(x - q.x, z - q.z); const st = g.s.os.get(o.id), hp = (st?.hp ?? OBJS[CLOCK].hp!) - (q.kind === ZS.brute ? 30 : 6);
      if (hp > 0) { g.s.os.set(o.id, { ...st, hp }); g.fx('aclkhit', x, z, { r: 30 }); continue; }
      this.bells.delete(o.id); g.fx('aclkx', x, z, { r: 45 }); g.delObj(o.id, true); g.dirty = true; for (const p of g.live) if (Math.hypot(p.x - x, p.z - z) < 40) g.tell(p, 'ซอมบี้ทุบนาฬิกาปลุกพังแล้ว', 'warn'); return;
    }
  }
}
