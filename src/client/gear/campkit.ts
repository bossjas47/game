/** เสื้อชูชีพ (ว่ายน้ำ) และกีตาร์: สถานะของตัวเราในเครื่อง */
import type { Sim } from '../world';
import type { KitPart } from './kit';

export class CampKit implements KitPart {
  constructor(private s: Sim) { void this.s; }
  clear(): void { /* ยังไม่มีอะไรค้าง */ }
}
