/** บอกชื่อเขตตอนเดินหรือขับเข้าพื้นที่ใหม่ จะได้รู้ว่าอยู่ตรงไหนของแผนที่ */
import { inCore } from '../../shared/outer';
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
const TOWN = 'อำเภอดงร้าง', AGAIN = 6 * 60e3;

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
