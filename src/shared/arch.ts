/** สะพานโค้งของถนนเลียบทะเล: คนกับรถข้ามข้างบน เรือลอดช่วงกลางออกทะเลได้
 *  การเดินยังคิดบนพื้นราบเหมือนเดิม ความสูงมีผลแค่ภาพกับทางเรือ */
import type { World } from './world';

/** ช่วงที่สะพานโค้ง ปลายทั้งสองข้างเสมอพื้นดิน */
export interface Arch { x0: number; x1: number; z0: number; z1: number }
const RISE = 1.6, RAMP = .34;
/** สะพานตรงนี้สูงจากระดับปกติกี่เมตร นอกสะพานเป็นศูนย์ */
export function hump(w: World, x: number, z: number): number {
  const q = w.arch; if (!q || z < q.z0 || z >= q.z1 || x <= q.x0 || x >= q.x1) return 0; const t = Math.min(x - q.x0, q.x1 - x) / (q.x1 - q.x0) / RAMP; return t >= 1 ? RISE : RISE * t * t * (3 - 2 * t);
}
/** ช่องที่เรือลอดได้: ใต้สะพานช่วงที่สูงพอ */
export const under = (w: World, x: number, z: number): boolean => hump(w, x, z) > 1.05;
/** รถบนทางลาดเชิดหน้ากี่เรเดียน (บวก = หน้าทิ่ม) */
export const tilt = (w: World, x: number, z: number, a: number, h: number): number => { if (!w.arch) return 0; const s = Math.sin(a) * h, c = Math.cos(a) * h; return -Math.atan2(hump(w, x + s, z + c) - hump(w, x - s, z - c), h * 2); };
