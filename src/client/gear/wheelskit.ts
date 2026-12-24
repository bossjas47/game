/** จักรยาน รถเข็น และเปลหาม: สถานะของตัวเราในเครื่อง */
import type { Op } from '../../shared/state';
import type { RP, RV, Sim } from '../world';
import type { KitPart } from './kit';

export class WheelsKit implements KitPart {
  constructor(private s: Sim) { void this.s; }
  clear(): void { /* ยังไม่มีอะไรค้าง */ }
}
/** ปั่นจักรยาน แทน Sim.drive ของรถยนต์ คืนค่าแรงชนเหมือนกัน */
export function pedal(s: Sim, v: RV, dt: number, gas: number, steer: number, brake: boolean): number { void s; void v; void dt; void gas; void steer; void brake; return 0; }
/** ปุ่มหามเพื่อนที่ล้มอยู่ */
export const wheelsMate = (s: Sim, r: RP): Op[] => { void s; void r; return []; };
