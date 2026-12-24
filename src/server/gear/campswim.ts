/** เสื้อชูชีพ: ว่ายข้ามน้ำลึก เซิร์ฟเวอร์คุมว่าใครลงน้ำได้ ความเปียก ความหนาว และแรง ลอยไม่ได้แล้วเมื่อไรพากลับขึ้นฝั่ง ไม่มีใครจมน้ำ */
import { isBoat } from '../../shared/boat';
import { FL } from '../../shared/const';
import { SWIM, afloat, deep } from '../../shared/gear/camp';
import type { C2S } from '../../shared/net';
import { mul } from '../../shared/perks';
import { idx, inMap } from '../../shared/world';
import { letGo } from '../body';
import type { Game } from '../game';
import type { Pl, Zed } from '../types';

/** x z = ที่แห้งล่าสุดที่ยืน in = อยู่ในน้ำแล้ว st bt = แรงและความอุ่นที่เหลือ (อยู่ในน้ำไม่มีวันอุ่นขึ้นเอง) say = บอกเหตุผลซ้ำได้อีกเมื่อ told = บอกเรื่องหนาวไปแล้ว */
interface Dip { x: number; z: number; in: boolean; st: number; bt: number; say: number; told: boolean }
const OFF = new Set(['use', 'eq', 'put', 'drop', 'give']), R = Math.random;

export class Swim {
  private of = new WeakMap<Pl, Dip>();
  constructor(private g: Game) {}
  private dip(p: Pl): Dip { let q = this.of.get(p); if (!q) this.of.set(p, q = { x: p.x, z: p.z, in: false, st: p.s.st, bt: p.s.bt, say: 0, told: false }); return q; }
  /** ตัวอยู่ในน้ำลึก ไม่ได้อยู่บนเรือ */
  wet(p: Pl): boolean { return !p.veh && !p.up && deep(this.g.w, p.x, p.z); }

  // ───────── ลงน้ำ ขึ้นฝั่ง ─────────
  /** ไม่มีเสื้อชูชีพลงน้ำลึกไม่ได้ ไม่ว่าเครื่องผู้เล่นจะส่งอะไรมา */
  still(p: Pl, x: number, z: number): boolean {
    if (p.veh || p.up || !Number.isFinite(x + z) || !deep(this.g.w, x, z) || (p.down <= 0 && !p.dead && afloat(p.inv, p.eq))) return false; this.g.to(p, { k: 'tp', x: p.x, z: p.z }); return true;
  }
  private dry(x: number, z: number): boolean { const w = this.g.w, X = Math.floor(x), Z = Math.floor(z); return inMap(X, Z) && w.floor[idx(X, Z)] !== FL.water && !w.block[idx(X, Z)]; }
  /** ฝั่งที่ใกล้ที่สุด วนหาออกไปทีละวง */
  private bank(x: number, z: number): [number, number] {
    const X = Math.floor(x), Z = Math.floor(z); for (let r = 1; r < 240; r++) { let b: [number, number] | null = null, d = 1e9; for (let i = -r; i <= r; i++) for (const [a, c] of [[i, -r], [i, r], [-r, i], [r, i]]) { const q = a * a + c * c; if (q < d && this.dry(X + a, Z + c)) { d = q; b = [X + a + .5, Z + c + .5]; } } if (b) return b; } const s = this.g.w.spawn; return [s.x, s.z];
  }
  /** พากลับไปที่แห้งล่าสุด */
  land(p: Pl): void { const q = this.dip(p); [p.x, p.z] = this.dry(q.x, q.z) ? [q.x, q.z] : this.bank(p.x, p.z); q.x = p.x; q.z = p.z; q.in = false; p.budget = Math.max(p.budget, 1); this.g.to(p, { k: 'tp', x: p.x, z: p.z }); }
  /** ทุก 1/20 วินาที */
  step(p: Pl, dt: number): void {
    const q = this.dip(p), { g } = this, s = p.s; if (!this.wet(p)) { q.in = false; if (!p.veh && !p.up) { q.x = p.x; q.z = p.z; } return; }
    if (p.down > 0 || !afloat(p.inv, p.eq)) { this.land(p); if (p.down <= 0) g.tell(p, 'ไม่มีเสื้อชูชีพแล้ว ต้องตะเกียกตะกายกลับขึ้นฝั่ง', 'warn'); return; }
    if (!q.in) { q.in = true; q.st = s.st; q.bt = s.bt; letGo(g, p); g.stop(p); if (p.cont) { g.to(p, { k: 'cont', c: p.cont, n: '', cap: 0, items: null }); p.cont = ''; } p.light = false; p.meKey = ''; if (!q.told) { q.told = true; g.tell(p, 'น้ำเย็นมาก ว่ายได้ช้า ๆ อย่าแช่นาน', 'info'); } }
    p.run = false; s.wt = 100; s.st = p.spd > .25 ? Math.max(0, Math.min(s.st, q.st) - SWIM.drain * (1 - g.lv(p, 'fit') * .06) * mul(p, 'lungs', .67) * dt) : Math.min(s.st, q.st + SWIM.rest * dt); q.st = s.st; if (p.spd > .25 && R() < dt * .3) g.xp(p, 'fit', 1);
    s.bt = Math.min(s.bt, q.bt); s.bt += Math.min(0, SWIM.cold[0] + (SWIM.cold[1] - SWIM.cold[0]) * g.night - s.bt) * (1 - Math.exp(-dt / SWIM.tau)); q.bt = s.bt;
  }
  /** หมดสติหรือตายกลางน้ำ: ลอยไปติดฝั่ง เพื่อนจะได้ช่วยและเก็บของได้ */
  drop(p: Pl, why: string): void { if ((why === 'down' || why === 'die') && this.wet(p)) this.land(p); }

  // ───────── ทำอะไรในน้ำไม่ได้บ้าง ─────────
  no(p: Pl, m = 'ว่ายน้ำอยู่ มือไม่ว่าง ขึ้นฝั่งก่อน'): true { const q = this.dip(p); if (this.g.time >= q.say) { q.say = this.g.time + 1.2; this.g.tell(p, m, 'warn'); } return true; }
  bar(p: Pl, m: C2S): boolean {
    if (!this.wet(p)) return false; if (m.k === 'op' && m.o === 'veh' && String(m.op).startsWith('seat') && isBoat(this.g.vehs.get(Number(m.id))?.k ?? -1)) return false;
    return this.no(p, (OFF.has(m.k) && p.eq.body > 0 && Number(m.u) === p.eq.body) || (m.k === 'eq' && m.s === 'body') ? 'อยู่กลางน้ำ ถอดเสื้อชูชีพไม่ได้' : undefined);
  }
  /** เห็นแค่หัวลอยอยู่ ซอมบี้บนฝั่งมองไม่ค่อยออก กลางคืนยิ่งยาก */
  hide(p: Pl, z: Zed): boolean { return this.wet(p) && Math.hypot(z.x - p.x, z.z - p.z) > SWIM.seen[this.g.isNight ? 1 : 0]; }
}
