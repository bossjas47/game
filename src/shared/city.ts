/** ตัวจังหวัด (x 512–1023, z 88–379) ต้องให้ผลเหมือนกันทุกเครื่อง: ห้ามใช้ Math.random เวลา หรือตรีโกณ */
import { MAP } from './const';
import { Ground } from './ground';
import type { Layout } from './lands';
import type { World } from './world';

/** เลขวัตถุของผืนนี้เริ่มที่นี่ ต้นไม้ตามธรรมชาติเริ่มที่ WILD จะได้ไม่เลื่อนเมื่อเนื้อหาเปลี่ยน */
const FIRST = 30000, WILD = FIRST + 15000;
export class City extends Ground {
  constructor(W: World, private L: Layout, seed: number, occ: Uint8Array) { super(W, MAP, seed, 0x51c17a11, FIRST, occ); this.gw = 3; }
  run(): void {
    void this.L; this.nid = Math.max(this.nid, WILD);
  }
}
