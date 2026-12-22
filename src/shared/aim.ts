/** ความแม่นปืน: ยืนนิ่งเล็งนานขึ้นวงยิ่งแคบ ยิงรัวแล้วแรงสะท้อนทำให้วงกว้าง (คิดเหมือนกันทั้งเซิร์ฟเวอร์และเส้นเล็งบนจอ) */
import { armBad } from './body';
import { clamp } from './const';
import type { MeS } from './net';

export interface Steady { /** นิ่งแค่ไหน 0–1 */ t: number; /** แรงสะท้อนค้าง */ kick: number }
export const newSteady = (): Steady => ({ t: 0, kick: 0 });
export function stepSteady(a: Steady, aim: boolean, v: number, lv: number, dt: number): void {
  a.t = aim && v < .4 ? Math.min(1, a.t + dt / (1.15 - lv * .06)) : Math.max(0, a.t - dt * (aim ? 2.4 : 5)); a.kick = Math.max(0, a.kick - dt * (1.3 + lv * .12));
}
export const kickOf = (two?: boolean): number => (two ? .75 : .42);
/** ครึ่งมุมที่กระสุนกระจาย (เรเดียน) */
export function spreadOf(base: number, a: Steady, aim: boolean, lv: number, s: MeS, veh: boolean, drunk: boolean): number {
  return base * (1 - lv * .06) * (aim ? 1.4 - .7 * a.t : 1.85) * (1 + Math.min(1.4, a.kick) * .8) * (1 + s.pa / 130) * (1 + armBad(s) * 1.5) * (s.st < 20 ? 1.25 : 1) * (s.bt < 35.9 ? 1.45 : 1) * (veh ? 1.6 : 1) * (drunk ? 1.7 : 1);
}
/** โอกาสเข้าหัว: ใกล้ นิ่ง และมือชำนาญยิ่งสูง (f = ระยะ/ระยะหวังผล) */
export const headshot = (lv: number, a: Steady, aim: boolean, f: number): number => clamp((.05 + lv * .025 + (aim ? a.t * .17 : 0)) * (1.25 - clamp(f, 0, 1)), .02, .5);
