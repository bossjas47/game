/** กล้องส่องทางไกล โดรน และกล้องมองกลางคืน: สถานะของตัวเราในเครื่อง */
import type { Sim } from '../world';
import type { KitPart } from './kit';

export class ScoutKit implements KitPart {
  constructor(private s: Sim) { void this.s; }
  clear(): void { /* ยังไม่มีอะไรค้าง */ }
}
