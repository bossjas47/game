/** สิ่งที่กลุ่ม hunt วาดเองในฉาก */
import type { Scene } from '../../scene';
import type { Part3 } from './index';

export class Hunt3 implements Part3 {
  constructor(private sc: Scene) { void this.sc; }
  reset(): void { /* ยังไม่มีอะไรในฉาก */ }
}
