/** ชายทะเลและเกาะ (x < 512: z 512 ลงไป, x ≥ 512: z 640 ลงไป) ต้องให้ผลเหมือนกันทุกเครื่อง: ห้ามใช้ Math.random เวลา หรือตรีโกณ */
import { MAP } from './const';
import { Ground } from './ground';
import type { Layout } from './lands';
import type { World } from './world';

/** เลขวัตถุของผืนนี้เริ่มที่นี่ ต้นไม้ตามธรรมชาติเริ่มที่ WILD จะได้ไม่เลื่อนเมื่อเนื้อหาเปลี่ยน */
const FIRST = 50000, WILD = FIRST + 15000;
export class Coast extends Ground {
  constructor(W: World, private L: Layout, seed: number, occ: Uint8Array) { super(W, MAP, seed, 0x2c0a57e7, FIRST, occ); this.gw = 3; }
  run(): void {
    void this.L; this.nid = Math.max(this.nid, WILD);
  }
}
