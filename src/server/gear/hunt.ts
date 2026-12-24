/** หน้าไม้ ถังดับเพลิง และลายแทง: ฝั่งเซิร์ฟเวอร์ */
import { armBad } from '../../shared/body';
import { ACT, FL, angDiff, angTo } from '../../shared/const';
import { ACT3 } from '../../shared/gear/acts';
import { BOLT, SPRAY, TANK } from '../../shared/gear/hunt';
import { T, type Item } from '../../shared/items';
import type { C2S, GItem } from '../../shared/net';
import { edgeReach, idx, inMap } from '../../shared/world';
import { ZS, ZT, isGhost } from '../../shared/zombies';
import { letGo } from '../body';
import { strike } from '../fight';
import type { Game } from '../game';
import type { Pl, Zed } from '../types';
import type { Part } from './part';

const R = Math.random, BOLT_T = T('bolt'), TANK_T = T('exting');

export class Hunt implements Part {
  /** พ่นถังอยู่ถึงเมื่อไร (เลขผู้เล่น → เวลา) */ private jet = new Map<number, number>(); /** ซอมบี้ที่ผงเข้าตา มองไม่เห็นถึงเมื่อไร */ private blind = new WeakMap<Zed, number>();
  constructor(private g: Game, d?: unknown) { void d; }
  save(): unknown { return undefined; }
  drop(p: Pl): void { this.jet.delete(p.id); }
  act(p: Pl): number { const t = this.jet.get(p.id); if (t === undefined) return 0; if (t > this.g.time) return ACT3.spray; this.jet.delete(p.id); return 0; }
  hide(_p: Pl, z: Zed): boolean { return (this.blind.get(z) ?? 0) > this.g.time; }
  fight(p: Pl, m: C2S, it?: Item): boolean { return it?.t === TANK_T && m.k === 'atk' ? this.spray(p, it, Number(m.a)) : false; }

  // ───────── หน้าไม้ ─────────
  /** ลูกที่ยิงออกไป: ไม่หักก็นอนรออยู่ตรงที่มันหยุด รอให้ลูกบินถึงก่อนค่อยวาง */
  shot(p: Pl, it: Item, lines: number[]): void {
    if ((it.c ?? 0) > 0) return; // ยิงแล้วไม่เปลืองลูก (ความสามารถพิเศษ) ลูกยังอยู่บนหน้าไม้ ห้ามงอกเพิ่ม
    const { g } = this; let x = lines[0], z = lines[1]; if (!Number.isFinite(x + z)) return; let L = Math.hypot(x - p.x, z - p.z) || .01;
    if (g.opt.pvp) for (const q of g.live) { const f = q === p || q.veh || q.up ? -1 : ((q.x - p.x) * (x - p.x) + (q.z - p.z) * (z - p.z)) / L; if (f > .3 && f < L && Math.abs((q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x)) / L < .34) { x = p.x + (x - p.x) / L * f; z = p.z + (z - p.z) / L * f; L = f; } }
    const at = this.lie(p.x, p.z, x, z), ok = R() < BOLT.keep; g.after(Math.max(.05, L / BOLT.v), () => { if (!at) g.fx('splash', x, z, { r: 24 }); else if (ok) this.bolt(at[0], at[1]); else g.fx('boltx', at[0], at[1], { r: 20 }); });
  }
  /** จุดที่ลูกนอนอยู่จริง: ถอยออกจากกำแพงกับของทึบมาทางคนยิง ตกน้ำลึก = null */
  private lie(x0: number, z0: number, x: number, z: number): [number, number] | null {
    const w = this.g.w, L = Math.hypot(x0 - x, z0 - z) || .01; for (let q = Math.min(.3, L / 2); q < L; q += .35) { const a = x + (x0 - x) / L * q, b = z + (z0 - z) / L * q, tx = Math.floor(a), tz = Math.floor(b), i = idx(tx, tz); if (!inMap(tx, tz) || w.block[i]) continue; return w.floor[i] === FL.water ? null : [a, b]; } return [x0, z0];
  }
  /** วางลูกหนึ่งดอก รวมกับกองใกล้ ๆ ก่อน กองเต็มเมืองแล้วไปรวมกับกองที่ไกลออกไป พื้นจะได้ไม่รกและไม่ไปไล่ของชิ้นอื่นหาย */
  private bolt(x: number, z: number): void {
    const { g } = this; let to: GItem | undefined, d0 = BOLT.near, far: GItem | undefined, d1 = 45, n = 0;
    for (const i of g.items.values()) { if (i.t !== BOLT_T) continue; n++; if (i.n >= BOLT.st) continue; const d = Math.hypot(i.x - x, i.z - z); if (d < d0 && g.w.reach(x, z, i.x, i.z)) { d0 = d; to = i; } if (d < d1) { d1 = d; far = i; } }
    if (!to && (n >= BOLT.max || g.items.size > 240)) { if (!far) { g.fx('boltx', x, z, { r: 20 }); return; } to = far; } if (to) { to.n++; g.all({ k: 'gi+', i: to }); } else g.dropItem(g.item('bolt'), x, z);
  }

  // ───────── ถังดับเพลิง ─────────
  /** พ่นหนึ่งจังหวะ เครื่องผู้เล่นส่งมาเรื่อย ๆ ตลอดที่กดค้าง */
  private spray(p: Pl, it: Item, a: number): boolean {
    const { g } = this; if (g.time < p.cool || (p.veh && p.seat === 0)) return true; if (p.veh || p.up) { p.cool = g.time + .8; g.tell(p, p.up ? 'อยู่บนหอคอย พ่นไม่ถึงพื้น' : 'ลงจากรถก่อน แล้วค่อยพ่น', 'warn'); return true; }
    g.stop(p); letGo(g, p, 'fight'); if (Number.isFinite(a)) p.a = a; if ((it.c ?? 0) <= 0) { this.club(p, it); return true; }
    it.c = Math.max(0, it.c! - SPRAY.c); p.dInv = true; p.cool = g.time + SPRAY.t * .86; this.jet.set(p.id, g.time + SPRAY.t + .25); g.noise(p.x, p.z, SPRAY.noise);
    for (const h of [...g.combat.holds.values()]) { const L = [...h.z]; if (h.p !== p && !this.hits(p, h.p.x, h.p.z, .4) && !L.some(z => this.hits(p, z.x, z.z, .35))) continue; if (h.p === p) g.combat.free(h); else g.combat.hit(L[0], p); for (const z of L) this.daze(p, z); }
    for (const z of g.zeds.list) if (Math.abs(z.x - p.x) < 6 && Math.abs(z.z - p.z) < 6 && this.hits(p, z.x, z.z, z.kind === ZS.brute ? .5 : .3)) this.daze(p, z);
    for (const [id, f] of g.fires) { if (!this.hits(p, f.x, f.z, f.r * .8)) continue; f.r = +(f.r - SPRAY.out).toFixed(2); if (f.r > .45) { g.all({ k: 'fire+', f }); continue; } g.fires.delete(id); g.all({ k: 'fire-', id }); g.fx('fizz', f.x, f.z, { r: 32 }); if (![...g.fires.values()].some(q => Math.hypot(q.x - p.x, q.z - p.z) < 12)) g.tell(p, 'ดับไฟได้แล้ว', 'good'); }
    g.w.near(p.x, p.z, 3.4, o => { const st = g.s.os.get(o.id); if (!st || !((st.fire ?? 0) > 0)) return; const [x, z] = g.w.objCenter(o); if (Math.hypot(x - p.x, z - p.z) > 3.4 || Math.abs(angDiff(p.a, angTo(x - p.x, z - p.z))) > .3 || g.w.ray(p.x, p.z, x, z, edgeReach) >= 0) return; g.setOs(o.id, { ...st, fire: 0 }); g.fx('fizz', x, z, { r: 28 }); });
    g.gang.shoved(p, 1); if (!it.c) g.tell(p, 'ผงในถังหมดแล้ว ถังเปล่ายังใช้ทุบได้', 'warn'); return true;
  }
  /** จุดนี้โดนผงที่พ่นอยู่ไหม r = ตัวมันกว้างเท่าไร กำแพงกับประตูปิดกันไว้ได้ */
  private hits(p: Pl, x: number, z: number, r: number): boolean { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < SPRAY.r + r && (d < .4 || Math.abs(angDiff(p.a, angTo(dx, dz))) < SPRAY.half + Math.atan2(r, d)) && this.g.w.ray(p.x, p.z, x, z, edgeReach) < 0; }
  /** ผงเข้าหน้าซอมบี้: ไฟที่ติดตัวดับ ผงะถอย และมองไม่เห็นพักหนึ่ง (ยังได้ยินอยู่) */
  private daze(p: Pl, z: Zed): void {
    z.fire = 0; if (isGhost(z.kind)) return; const { g } = this, big = z.kind === ZS.brute, t = SPRAY.blind * (big ? .5 : 1), dx = z.x - p.x, dz = z.z - p.z, l = Math.hypot(dx, dz) || 1; this.blind.set(z, g.time + t); z.tgt = 0; z.mem = Math.min(z.mem, .3); z.cd = Math.max(z.cd, t); if (z.st === ZT.down || z.st === ZT.climb || z.st === ZT.hold || (big && R() < .6)) return;
    g.zeds.set(z, ZT.stagger); z.vx = dx / l * (big ? .8 : 2.2); z.vz = dz / l * (big ? .8 : 2.2);
  }
  /** ถังเปล่าหนัก ๆ เหวี่ยงทุบ */
  private club(p: Pl, it: Item): void { const { g } = this, tired = p.s.st < TANK.stam, t = TANK.time * (tired ? 1.35 : 1) * (1 + armBad(p.s) * .7); p.cool = g.time + t * .93; p.s.st = Math.max(0, p.s.st - TANK.stam); g.animate(p, ACT.swing2, t); g.fx('swing', p.x, p.z, { p: p.id, b: 1, r: 24 }); g.after(t * .42, () => strike(g, p, TANK, it, tired)); }
}
