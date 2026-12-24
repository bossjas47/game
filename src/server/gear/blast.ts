/** นาฬิกาปลุก คีมตัดเหล็ก และแท่งระเบิด: ฝั่งเซิร์ฟเวอร์ */
import { ACT, E, ES, FL, angTo, clamp } from '../../shared/const';
import { OBJS } from '../../shared/defs';
import { depthAt } from '../../shared/flood';
import { BELLS, CLOCK, CUT, FUSE, FUSE_LAID, RING_R, bellAt, canSnip } from '../../shared/gear/blast';
import { def, hasTool, type Item } from '../../shared/items';
import type { C2S } from '../../shared/net';
import type { Op } from '../../shared/state';
import { idx, inMap, type Obj } from '../../shared/world';
import { ZS, ZT, isGhost } from '../../shared/zombies';
import { linked } from '../acts';
import type { Game } from '../game';
import type { Pl } from '../types';
import { wave } from './blastwave';
import type { Part } from './part';

const R = Math.random;
/** ท่าที่ซอมบี้ว่างพอจะหันมาทุบนาฬิกา */
const FREE = new Set<number>([ZT.idle, ZT.walk, ZT.run, ZT.crawl]);

export class Blast implements Part {
  /** นาฬิกาที่ตั้งไว้ → เวลาเกมที่จะเรียกซอมบี้ครั้งต่อไป (เวลาที่จะดังอยู่ในสถานะของวัตถุ จึงอยู่ในเซฟและทุกคนเห็นเอง) */ private bells = new Map<number, number>(); private bt = 0;
  /** แท่งระเบิดที่จุดชนวนแล้ว t = เวลาเกมที่จะระเบิด by = คนที่จุด */ private lit: { id: number; x: number; z: number; t: number; by: number }[] = []; private nid = 0; /** ฝูงที่แห่มาตามเสียงระเบิดมาได้อีกเมื่อ */ private mob = 0;
  constructor(private g: Game, d?: { s?: [x: number, z: number, left: number, by: number][] }) {
    for (const [id, st] of g.s.os) if (st.bell) this.bells.set(id, 0);
    if (Array.isArray(d?.s)) for (const q of d.s) if (Array.isArray(q) && q.length === 4 && q.every(v => Number.isFinite(v)) && inMap(Math.floor(q[0]), Math.floor(q[1]))) this.lit.push({ id: ++this.nid, x: q[0], z: q[1], t: g.time + clamp(q[2], .5, FUSE_LAID), by: q[3] });
  }
  save(): unknown { const { lit, g } = this; return lit.length ? { s: lit.map(q => [q.x, q.z, +(q.t - g.time).toFixed(2), q.by]) } : undefined; }
  hello(p: Pl): void { for (const q of this.lit) this.g.to(p, { k: 'fx', t: 'fuse', x: q.x, z: q.z, i: q.id, b: +(q.t - this.g.time).toFixed(2) }); }

  // ───────── จุดต่อ ─────────
  update(dt: number): void { if (this.bells.size && (this.bt -= dt) <= 0) { this.bt = .25; this.ring(); } if (this.lit.length) for (const q of [...this.lit]) if (q.t <= this.g.time) this.boom(q); }
  hear(p: Pl, m: C2S): boolean { if (m.k !== 'gear') return false; if (m.o === 'aset') { this.wind(p, m); return true; } if (m.o === 'dlay') { this.lay(p, Number(m.id)); return true; } return false; }
  landed(p: Pl, what: string, x: number, z: number): boolean { if (what !== 'blast') return false; const a = angTo(x - p.x, z - p.z) + (R() - .5), d = .25 + R() * .65, [tx, tz] = this.g.w.move(x, z, Math.sin(a) * d, Math.cos(a) * d, .12); this.light(p, x, z, tx, tz, FUSE); return true; }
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
    const { g } = this, set = Number(m.n) || 0, no = (s: string): void => g.tell(p, s, 'warn'), B = BELLS[Math.round(Number(m.t))] ?? BELLS[1], go = (o: Obj): void => { g.setOs(o.id, { ...g.s.os.get(o.id), bell: Math.round((g.time + B[0]) * 1000) }); this.bells.set(o.id, 0); g.dirty = true; g.fx('aclkset', o.x + .5, o.z + .5, { r: 20 }); g.tell(p, `นาฬิกาจะดังในอีก ${B[1].replace('วิ', 'วินาที')} รีบออกห่าง${g.rain > .45 ? ' ฝนตกหนักแบบนี้เสียงไปได้ไม่ไกล' : ''}`, 'good'); };
    if (p.veh) { no('ลงจากรถก่อน'); return; } if (p.up) { no('ลงจากหอคอยก่อน'); return; }
    if (set) { const o = g.w.objs.get(set); if (o?.t !== CLOCK) { no('นาฬิกาไม่อยู่ตรงนี้แล้ว'); return; } if (Math.hypot(o.x + .5 - p.x, o.z + .5 - p.z) > 2.2 || !g.w.reach(p.x, p.z, o.x + .5, o.z + .5)) { no('ไกลไปนิด เข้าใกล้อีกหน่อย'); return; } g.job(p, 'ตั้งนาฬิกาปลุก', .8, ACT.craft, () => { if (g.w.objs.get(o.id) === o) go(o); else no('นาฬิกาไม่อยู่ตรงนี้แล้ว'); }); return; }
    const i = p.inv.find(q => q.u === m.id && def(q.t).id === 'alarmclk'); if (!i) { no('ไม่มีนาฬิกาปลุกในกระเป๋า'); return; } const at = this.spot(p); if (typeof at === 'string') { no(at); return; }
    g.job(p, 'ตั้งนาฬิกาแล้ววาง', 1, ACT.craft, () => { const c = this.spot(p); if (typeof c === 'string') { no(c); return; } if (!this.spend(p, i)) { no('นาฬิกาไม่อยู่ในกระเป๋าแล้ว'); return; } go(g.addObj(CLOCK, c[0], c[1], ((Math.round(p.a / (Math.PI / 2)) % 4) + 6) % 4)); });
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

  // ───────── แท่งระเบิด ─────────
  /** วางไว้ตรงหน้าแล้วจุดชนวน */
  private lay(p: Pl, u: number): void {
    const { g } = this, no = (s: string): void => g.tell(p, s, 'warn'), i = p.inv.find(q => q.u === u && def(q.t).throws === 'blast'); if (p.veh) { no('ลงจากรถก่อน'); return; } if (p.up) { no('ลงจากหอคอยก่อน'); return; } if (!i) { no('ไม่มีแท่งระเบิดในกระเป๋า'); return; } if (!hasTool(p.inv, 'fire')) { no('ต้องมีไฟแช็ก'); return; }
    const at = (): [number, number] => g.w.move(p.x, p.z, Math.sin(p.a) * .55, Math.cos(p.a) * .55, .12); if (this.wet(...at())) { no('ตรงนี้เปียก จุดชนวนไม่ติด'); return; }
    g.job(p, 'วางแล้วจุดชนวน', 1.3, ACT.search, () => { const l = hasTool(p.inv, 'fire'); if (!l) { no('ต้องมีไฟแช็ก'); return; } if (!this.spend(p, i)) { no('แท่งระเบิดไม่อยู่ในกระเป๋าแล้ว'); return; } l.c = (l.c ?? 1) - 1; const [x, z] = at(); this.light(p, x, z, x, z, FUSE_LAID); g.tell(p, 'จุดชนวนแล้ว วิ่งให้ห่างเกิน 5 เมตร!', 'bad'); });
  }
  private wet(x: number, z: number): boolean { return this.g.w.floor[idx(Math.floor(x), Math.floor(z))] === FL.water || depthAt(this.g.s, x, z) > 25; }
  /** ชนวนกำลังไหม้: ตกที่ x, z แล้วกลิ้งไปหยุดที่ tx, tz */
  private light(p: Pl, x: number, z: number, tx: number, tz: number, t: number): void {
    const { g } = this; if (this.wet(tx, tz)) { g.fx('splash', tx, tz); g.tell(p, 'ตกน้ำ ชนวนดับไปแล้ว', 'warn'); return; } const id = ++this.nid; this.lit.push({ id, x: tx, z: tz, t: g.time + t, by: p.id }); g.dirty = true; g.fx('fuse', x, z, { i: id, b: t, l: [+tx.toFixed(2), +tz.toFixed(2)], r: 60 });
  }
  private boom(q: Blast['lit'][number]): void {
    const { g } = this, n = this.lit.indexOf(q); if (n < 0) return; this.lit.splice(n, 1); const more = wave(g, q.x, q.z, g.pls.get(q.by) ?? null, q.id);
    for (const o of this.lit) if (Math.hypot(o.x - q.x, o.z - q.z) < 3) o.t = Math.min(o.t, g.time + .15); more.forEach(([x, z], i) => { this.lit.push({ id: ++this.nid, x: x + (R() - .5) * .5, z: z + (R() - .5) * .5, t: g.time + .15 + i * .12, by: q.by }); }); this.crowd(q.x, q.z);
  }
  /** เสียงดังไปทั้งย่าน ฝูงจากรอบนอกแห่มาตามเสียง ไม่เกินหนึ่งฝูงต่อ 40 วินาที */
  private crowd(x: number, z: number): void {
    const { g } = this, L = g.live.filter(p => Math.hypot(p.x - x, p.z - z) < 70); if (!L.length || !g.opt.zed || g.time < this.mob) return; this.mob = g.time + 40; for (const p of L) g.tell(p, 'เสียงดังไปทั้งย่าน พวกมันกำลังแห่มา', 'bad');
    g.after(3, () => { const n = Math.min(14, Math.round((4 + 2 * L.length) * [.65, 1, 1.3][g.opt.diff] * Math.min(1.3, g.opt.zed))); for (const o of g.zeds.spawnFar(n, x, z, 34, 52)) { o.gx = x + (R() - .5) * 6; o.gz = z + (R() - .5) * 6; o.mem = 45; } g.fx('horde', x, z, { r: 90 }); });
  }
}
