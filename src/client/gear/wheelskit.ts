/** จักรยาน รถเข็น และเปลหาม: สถานะของตัวเราในเครื่อง ใช้กติกาเดียวกับที่เซิร์ฟเวอร์ใช้ */
import { FL, TAU, clamp } from '../../shared/const';
import { VEHS } from '../../shared/defs';
import { stamCap } from '../../shared/body';
import { ACT3 } from '../../shared/gear/acts';
import { BIKE, CART, LITTER, clearOf, slide } from '../../shared/gear/wheels';
import { T } from '../../shared/items';
import { VF, encodeDrive, type S2C } from '../../shared/net';
import { mkOp } from '../../shared/gear/op';
import type { Op } from '../../shared/state';
import { edgeSolid, idx, inMap } from '../../shared/world';
import type { RP, RV, Sim } from '../world';
import type { KitPart } from './kit';

export class WheelsKit implements KitPart {
  /** รถเข็นที่จับอยู่ */ cart: { id: number; pace: number; lag: number } | null = null; /** คนเจ็บที่หามอยู่ */ haul: { id: number; x: number; z: number } | null = null; /** คนที่กำลังหามเรา */ by = 0; /** หมดแรงปั่น */ tired = false; /** ระยะที่ล้อหมุนไป */ roll = 0;
  constructor(private s: Sim) {}
  clear(): void { this.cart = null; this.haul = null; this.by = 0; this.tired = false; }
  msg(m: S2C): void {
    if (m.k === 'dead') this.clear(); if (m.k !== 'gear') return; const { s } = this;
    if (m.o === 'push') { if (!m.id) { this.cart = null; return; } const v = s.vehs.get(m.id); if (!v) return; if (this.cart?.id !== m.id) { v.x = v.s.x = m.x ?? v.x; v.z = v.s.z = m.z ?? v.z; s.a = m.a ?? s.a; s.vx = s.vz = 0; } this.cart = { id: m.id, pace: (m.n ?? 90) / 100, lag: this.cart?.lag ?? -1 }; }
    else if (m.o === 'haul') { const r = m.id ? s.pls.get(m.id) : undefined; if (!m.id || !r) { this.haul = null; return; } this.haul = { id: m.id, x: r.x, z: r.z }; s.a = m.a ?? s.a; s.vx = s.vz = 0; }
    else if (m.o === 'lie') { this.by = m.id ?? 0; if (!m.id && m.x !== undefined && m.z !== undefined) { s.x = m.x; s.z = m.z; } }
  }
  owns(veh: number): boolean { return this.cart?.id === veh; }
  calm(): boolean { return !!this.cart || !!this.haul; }
  /** มีเพื่อนเดินประคองเปลอยู่ไหม */
  get pair(): boolean { const { s, haul: h } = this; if (!h) return false; for (const p of s.pls.values()) if (p.id !== s.id && p.id !== h.id && !(p.s.fl & 144) && !p.s.veh && Math.hypot(p.x - h.x, p.z - h.z) < LITTER.near) return true; return false; }
  pace(): number { return this.cart?.pace ?? (this.haul ? this.pair ? LITTER.pair : LITTER.pace : 1); }
  turn(): number { return this.cart ? CART.turn : this.haul ? 2.8 : 99; }
  act(): number { return this.cart ? ACT3.push : this.haul ? ACT3.haul : this.by ? ACT3.lie : 0; }
  let(): boolean { const { s } = this; if (this.cart) { s.cmd({ k: 'gear', o: 'unpush' }); this.cart = null; return true; } if (this.haul) { s.cmd({ k: 'gear', o: 'setdown' }); this.haul = null; return true; } return false; }
  /** นอนอยู่บนเปล ตัวเราไปตามคนหาม */
  step(): boolean {
    const { s } = this; if (!this.by) return false; const r = s.pls.get(this.by); if (!r || !s.down) { this.by = 0; return false; } s.x = r.x - Math.sin(r.a) * LITTER.back; s.z = r.z - Math.cos(r.a) * LITTER.back; s.a = r.a + Math.PI; return true;
  }
  after(dt: number): void {
    const { s } = this, c = this.cart, h = this.haul;
    if (c) {
      const v = s.vehs.get(c.id); if (!v || s.down || s.dead) { this.cart = null; return; } let [x, z] = slide(s.w, v.x, v.z, s.x, s.z, s.a, 7 * dt); [x, z] = clearOf(s.w, cars(s), c.id, x, z, CART.r); const ex = x - s.x - Math.sin(s.a) * CART.reach, ez = z - s.z - Math.cos(s.a) * CART.reach, e = Math.hypot(ex, ez); v.v = Math.hypot(x - v.x, z - v.z) / dt; v.x = v.s.x = x; v.z = v.s.z = z; v.a = v.s.a = s.a;
      /* รถติดของ คนเข็นก็ไปต่อไม่ได้ */ if (e > CART.slack) { const k = (e - CART.slack) / e * Math.min(1, dt * 14); [s.x, s.z] = s.w.move(s.x, s.z, ex * k, ez * k, .27); } c.lag = e > CART.slip ? c.lag + dt : Math.min(c.lag + dt, 0); if (c.lag > .6) this.let();
    }
    if (h) { const r = s.pls.get(h.id); if (!r || s.down || s.dead) { if (s.down || s.dead) this.haul = null; return; } [h.x, h.z] = slide(s.w, h.x, h.z, s.x, s.z, s.a, 6 * dt, -LITTER.back, .27); const ex = h.x - s.x + Math.sin(s.a) * LITTER.back, ez = h.z - s.z + Math.cos(s.a) * LITTER.back, e = Math.hypot(ex, ez); if (e > .3) { const k = (e - .3) / e * Math.min(1, dt * 10); [s.x, s.z] = s.w.move(s.x, s.z, ex * k, ez * k, .27); } r.x = h.x; r.z = h.z; r.a = s.a + Math.PI; }
  }
}
function* cars(s: Sim): Generator<{ id: number; k: number; x: number; z: number; a: number }> { for (const v of s.vehs.values()) if (Math.abs(v.x - s.x) < 6 && Math.abs(v.z - s.z) < 6) yield { id: v.id, k: v.d.k, x: v.x, z: v.z, a: v.a }; }
/** พื้นที่ปั่นแล้วหนืด */
const SOFT: Record<number, number> = { [FL.grass]: .8, [FL.dirt]: .88, [FL.gravel]: .85, [FL.sand]: .5, [FL.mud]: .45, [FL.paddy]: .3 };
/** ปั่นจักรยาน แทน Sim.drive ของรถยนต์ ดันจอยเบา ๆ ปั่นเรื่อย ๆ ดันสุดปั่นเร็ว คืนค่าแรงชนเหมือนกัน */
export function pedal(s: Sim, v: RV, dt: number, gas: number, steer: number, brake: boolean, bell = false): number {
  const D = VEHS[v.d.k], q = v.s, w = s.w, K = s.kit.wheels, X = Math.floor(v.x), Z = Math.floor(v.z), soft = SOFT[inMap(X, Z) ? w.floor[idx(X, Z)] : 0] ?? 1, two = !!v.d.seats[1]; if (s.stam <= 1) K.tired = true; else if (s.stam > 22) K.tired = false;
  const top = D.top * (K.tired ? BIKE.weak : 1) * (two ? .9 : 1) * (v.d.flat ? .55 : 1) * soft, g = Math.abs(gas) < .1 ? 0 : gas; let sp = q.v; const want = g > 0 ? top * Math.min(1, .28 + g * .74) : g < 0 ? sp > .4 ? 0 : -1.1 : 0;
  if (brake) sp = Math.abs(sp) < 9 * dt ? 0 : sp - Math.sign(sp) * 9 * dt; else if (g > 0 && sp < want) sp = Math.min(want, sp + D.acc * (two ? .75 : 1) * (1 - .6 * Math.max(0, sp) / D.top) * dt); else if (g < 0) sp = sp > .4 ? Math.max(0, sp - 6 * dt) : Math.max(want, sp - 1.5 * dt); else { const f = (sp > want && g > 0 ? 1.4 : .75) * (soft < .6 ? 3 : 1) * dt; sp = Math.abs(sp - want) < f ? want : sp - Math.sign(sp - want) * f; }
  q.steer += clamp(steer - q.steer, -6 * dt, 6 * dt); v.a += q.steer * D.turn * clamp(sp / 2.4, -1, 1) * (1 - .4 * Math.abs(sp) / D.top) * dt; K.roll += sp * dt; let nx = v.x + Math.sin(v.a) * sp * dt, nz = v.z + Math.cos(v.a) * sp * dt, hit = 0, px = 0, pz = 0;
  for (const o of [.55, -.55]) { const cx = nx + Math.sin(v.a) * o, cz = nz + Math.cos(v.a) * o, [qx, qz] = w.move(cx, cz, 0, 0, .25); if (Math.hypot(qx - cx, qz - cz) > .012) { px += qx - cx; pz += qz - cz; hit = 1; } }
  const [cx, cz] = clearOf(w, cars(s), v.id, nx, nz, .4); if (Math.hypot(cx - nx, cz - nz) > .01) { px += cx - nx; pz += cz - nz; hit = 1; }
  if (hit) { const l = Math.hypot(px, pz) || 1, into = -(Math.sin(v.a) * px + Math.cos(v.a) * pz) / l * Math.sign(sp || 1), imp = Math.abs(sp) * Math.max(0, into); if (imp > 2.6 && s.now > s['carHit']) { s['carHit'] = s.now + .5; s.cmd({ k: 'crash', v: +imp.toFixed(1) }); } else hit = 0; sp *= 1 - Math.max(0, into) * .9; const m = Math.min(1, .45 / l); nx += px * m; nz += pz * m; if (w.ray(v.x, v.z, nx, nz, edgeSolid) < 0) { v.x = nx; v.z = nz; } } else { v.x = nx; v.z = nz; }
  const e = clamp(Math.abs(sp) / D.top, 0, 1), net = BIKE.rest - (BIKE.rest + BIKE.tire) * e * e * (two ? BIKE.pillion : 1) * (v.d.flat ? 1.5 : 1) * (1 - s.lv('fit') * .04) * (s.load > s.cap ? 1.25 : 1); s.stam = clamp(Math.min(s.stam, s.me.st + 6) + net * dt, 0, stamCap(s.me));
  q.v = sp; v.v = Math.abs(sp); v.roll += (-q.steer * sp * .03 - v.roll) * Math.min(1, dt * 6); s.x = q.x = v.x; s.z = q.z = v.z; s.a = q.a = v.a; q.fl = (q.fl & VF.lights) | (bell ? VF.horn : 0) | (brake && sp > .5 ? VF.brake : 0); const S = s['sent']; if (s.now - S.t > .08 && (Math.abs(sp) > .02 || q.fl !== S.fl || hit)) { S.t = s.now; S.fl = q.fl; s.send(encodeDrive(q)); } return hit;
}
/** มุมขาจานตามระยะที่ล้อหมุน */
export const crank = (roll: number): number => (roll / (TAU * .33) * TAU / 2.6) % TAU;
/** ปุ่มหามเพื่อนที่ล้มอยู่ */
export const wheelsMate = (s: Sim, r: RP): Op[] => (s.kit.wheels.haul || r.act === ACT3.lie || !s.inv.some(i => i.t === T('stretcher')) ? [] : [mkOp('carry', 'หามขึ้นเปล')]);
