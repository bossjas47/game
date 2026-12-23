/** บอกชื่อเขตตอนเดินหรือขับเข้าพื้นที่ใหม่ จะได้รู้ว่าอยู่ตรงไหนของแผนที่ */
import { BASE_R, CORE, CX, DIR_N } from '../../shared/const';
import { inCore } from '../../shared/outer';
import { PACKS } from '../../shared/packs';
import type { World } from '../../shared/world';

/** ขนาดครึ่งหนึ่งของเขต (กว้าง ลึก) และคำบอกสั้น ๆ */
const AREA: Record<string, [number, number, string]> = {
  army: [54, 58, 'ของดีเยอะ แต่ทหารติดเชื้อใส่เกราะและหมวก'],
  port: [30, 60, 'โกดังกับตู้สินค้ายังมีของ ระวังหลังตู้'],
  village: [46, 34, 'บ้านไม้ อนามัย และสหกรณ์'],
  factory: [30, 34, 'ต้นเรื่องของทั้งหมดนี้'],
  gang: [28, 26, 'มีคนอยู่ข้างใน แต่ใช่ว่าจะเป็นเพื่อน'],
  camp: [14, 12, 'เต็นท์ยังกางค้างไว้เหมือนวันนั้น'],
  temple: [17, 12, 'เงียบ พวกมันไม่ค่อยเดินขึ้นมาถึงนี่'],
  ranger: [12, 12, 'มีสมุดลาดตระเวนกับของใช้ในป่า'],
  check: [18, 20, 'สุดเขตอำเภอแล้ว'],
  pond: [24, 20, 'น้ำลึก ตกปลาได้'],
  orchard: [18, 20, 'มะม่วง กล้วย และมะพร้าว'],
};
for (const p of PACKS) Object.assign(AREA, p.areas);
const TOWN = 'อำเภอดงร้าง', AGAIN = 6 * 60e3;

/** ชื่อย่านของจุดหนึ่งในแผนที่ ใช้บอกว่าเพื่อนอยู่แถวไหน */
export function spotName(w: World, x: number, z: number, base?: { x: number; z: number } | null): string {
  if (base && Math.hypot(base.x - x, base.z - z) < BASE_R) return 'ที่ฐาน'; let n = '', d = 26;
  for (const p of w.places) { const a = AREA[p.k], k = Math.hypot(p.x - x, p.z - z); if (a && !inCore(p.x, p.z) && Math.abs(x - p.x) < a[0] && Math.abs(z - p.z) < a[1]) return p.n; if (k < d) { d = k; n = p.n; } }
  if (n) return n; if (inCore(x, z)) return 'ในเมือง'; const c = CX + CORE / 2; return 'นอกเมืองทาง' + DIR_N[Math.round(Math.atan2(x - c, z - c) / (Math.PI / 4) + 8) % 8];
}

export class Zones {
  private t = 0; private cur = TOWN; private seen = new Map<string, number>([[TOWN, 0]]);
  reset(): void { this.t = 0; this.cur = TOWN; this.seen = new Map([[TOWN, performance.now()]]); }
  /** คืนชื่อเขตกับคำบอกเมื่อเพิ่งเข้าเขตใหม่ ไม่บอกซ้ำถี่ */
  tick(w: World, x: number, z: number, now: number, busy: () => boolean): [string, string] | null {
    if (now < this.t || busy()) return null; this.t = now + 700; let n = '', d = '';
    if (inCore(x, z)) { n = TOWN; d = 'กลับเข้าเมืองแล้ว'; } else for (const p of w.places) { const a = AREA[p.k]; if (a && !inCore(p.x, p.z) && Math.abs(x - p.x) < a[0] && Math.abs(z - p.z) < a[1]) { n = p.n; d = a[2]; break; } }
    if (!n || n === this.cur) return null; this.cur = n; const t = this.seen.get(n); if (t !== undefined && now - t < AGAIN) return null; this.seen.set(n, now); return [n, d];
  }
}
