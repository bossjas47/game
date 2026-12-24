/** นาฬิกาปลุก คีมตัดเหล็ก และแท่งระเบิด: สถานะของตัวเราในเครื่อง */
import type { Sim } from '../world';
import type { KitPart } from './kit';

export class BlastKit implements KitPart {
  constructor(private s: Sim) { void this.s; }
  clear(): void { /* ยังไม่มีอะไรค้าง */ }
}
