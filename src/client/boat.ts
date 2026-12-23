/** บังคับเรือบนเครื่องผู้เล่น ใช้กติกาเดียวกับที่เซิร์ฟเวอร์ตรวจ */
import { sail, type Hull } from '../shared/boat';
import { VF, encodeDrive } from '../shared/net';
import type { RV, Sim } from './world';

const hull: Hull = { k: 0, x: 0, z: 0, a: 0, v: 0, steer: 0 };
/** ขยับเรือที่เราเป็นคนพายหรือขับหนึ่งเฟรม คืน 1 เมื่อครูดตลิ่งแรง ๆ */
export function boatDrive(sim: Sim, v: RV, dt: number, gas: number, steer: number, brake: boolean): number {
  const s = v.s, on = (s.fl & VF.engine) > 0, was = Math.abs(s.v); hull.k = v.d.k; hull.x = v.x; hull.z = v.z; hull.a = v.a; hull.v = s.v; hull.steer = s.steer; let hit = false; for (let t = Math.min(.1, dt); t > 1e-4; t -= .034) hit = sail(sim, hull, Math.min(.034, t), gas, steer, brake, on) || hit;
  v.x = s.x = sim.x = hull.x; v.z = s.z = sim.z = hull.z; v.a = s.a = sim.a = hull.a; s.v = hull.v; v.v = Math.abs(hull.v); s.steer = hull.steer; v.roll += (-hull.steer * hull.v * .02 - v.roll) * Math.min(1, dt * 3);
  const q = sim['sent']; if (sim.now - q.t > .08 && (v.v > .02 || Math.abs(steer) > .05 || hit)) { q.t = sim.now; sim.send(encodeDrive(s)); } return hit && was - v.v > 1.2 ? 1 : 0;
}
