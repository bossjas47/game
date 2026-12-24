/** หน้าไม้ ถังดับเพลิง และลายแทง: สถานะของตัวเราในเครื่อง */
import type { Target } from '../near';
import type { Sim } from '../world';
import type { KitPart } from './kit';

export class HuntKit implements KitPart {
  constructor(private s: Sim) { void this.s; }
  clear(): void { /* ยังไม่มีอะไรค้าง */ }
}
/** จุดขุดของลายแทงที่ยืนอยู่ใกล้ */
export function huntTargets(s: Sim, out: Target[]): void { void s; void out; }
