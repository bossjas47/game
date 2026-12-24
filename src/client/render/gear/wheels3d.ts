/** สิ่งที่กลุ่ม wheels วาดเองในฉาก */
import type { Scene } from '../../scene';
import type { Part3 } from './index';

export class Wheels3 implements Part3 {
  constructor(private sc: Scene) { void this.sc; }
  reset(): void { /* ยังไม่มีอะไรในฉาก */ }
}
