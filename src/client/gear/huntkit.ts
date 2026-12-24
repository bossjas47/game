/** หน้าไม้ ถังดับเพลิง และลายแทง: สถานะของตัวเราในเครื่อง */
import { ACT3 } from '../../shared/gear/acts';
import type { Target } from '../near';
import type { Sim } from '../world';
import type { KitPart } from './kit';

export class HuntKit implements KitPart {
  /** กำลังพ่นถังดับเพลิงถึงเมื่อไร */ till = 0;
  constructor(private s: Sim) {}
  get jet(): boolean { return this.s.now < this.till; }
  act(): number { return this.jet ? ACT3.spray : 0; }
  pace(): number { return this.jet ? .62 : 1; }
  calm(): boolean { return this.jet; }
  clear(): void { this.till = 0; }
}
/** จุดขุดของลายแทงที่ยืนอยู่ใกล้ */
export function huntTargets(s: Sim, out: Target[]): void { void s; void out; }
