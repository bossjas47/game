/** บอกชื่อเขตตอนเดินหรือขับเข้าพื้นที่ใหม่ จะได้รู้ว่าอยู่ตรงไหนของแผนที่ */
import { BASE_R, CORE, CX, DIR_N, FL, OLD } from '../../shared/const';
import { inCore } from '../../shared/outer';
import { PACKS } from '../../shared/packs';
import { TIER_N } from '../../shared/haul';
import { TURFS, turfAt, turfName, type TurfRow } from '../../shared/turf';
import { idx, inMap, type World } from '../../shared/world';
import { turfSay } from './turf';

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
const TOWN = 'อำเภอดงร้าง', AGAIN = 6 * 60e3, CALLED = 20 * 60e3;
/** ผืนใหญ่ของแผ่นดินใหม่ ใช้ตอนไม่ได้อยู่ในเขตที่มีชื่อเอง ลำดับตรงกับ landOf ฝั่งเซิร์ฟเวอร์ */
const LANDS: [string, string][] = [['ตัวจังหวัด', 'ตึกเยอะ ของเยอะ และซอมบี้แน่นกว่าทุกที่'], ['ชายทะเล', 'ลมแรง คนน้อย มีเกาะที่ต้องนั่งเรือไป'], ['เขาหิน', 'ทางคดเคี้ยว มองไม่เห็นว่าอะไรรออยู่หลังโขดหิน'], ['ทุ่งฝั่งตะวันออก', 'หมู่บ้าน โรงงาน และทางรถไฟเก่า'], ['ทุ่งฝั่งใต้', 'ทุ่งนากับบ้านริมน้ำ ใกล้ทะเลเข้าไปทุกที'], ['กลางทะเล', 'มองหาเกาะ แล้วเผื่อน้ำมันขากลับไว้ด้วย']];
function landAt(w: World, x: number, z: number): number { if (x < OLD && z < OLD) return -1; if (z > 700 && inMap(Math.floor(x), Math.floor(z)) && w.floor[idx(Math.floor(x), Math.floor(z))] === FL.water && Math.abs(x - w.river.a[767] - 40) > 60) return 5; return x >= OLD && z < 640 ? (z < 88 ? 2 : z < 380 ? 0 : 3) : z < 600 ? 4 : 1; }

/** ชื่อย่านของจุดหนึ่งในแผนที่ ใช้บอกว่าเพื่อนอยู่แถวไหน */
export function spotName(w: World, x: number, z: number, base?: { x: number; z: number } | null): string {
  if (base && Math.hypot(base.x - x, base.z - z) < BASE_R) return 'ที่ฐาน'; let n = '', d = 26;
  for (const p of w.places) { const a = AREA[p.k], k = Math.hypot(p.x - x, p.z - z); if (a && !inCore(p.x, p.z) && Math.abs(x - p.x) < a[0] && Math.abs(z - p.z) < a[1]) return p.n; if (k < d) { d = k; n = p.n; } }
  if (n) return n; const t = turfAt(x, z); if (t >= 0) return turfName(w, t); if (inCore(x, z)) return 'ในเมือง'; const l = landAt(w, x, z); if (l >= 0) return LANDS[l][0]; const c = CX + CORE / 2; return 'นอกเมืองทาง' + DIR_N[Math.round(Math.atan2(x - c, z - c) / (Math.PI / 4) + 8) % 8];
}

export class Zones {
  private t = 0; private cur = TOWN; private seen = new Map<string, number>([[TOWN, 0]]);
  reset(): void { this.t = 0; this.cur = TOWN; this.seen = new Map([[TOWN, performance.now()]]); }
  /** คืนชื่อเขตกับคำบอกเมื่อเพิ่งเข้าเขตใหม่ ไม่บอกซ้ำถี่ */
  tick(w: World, x: number, z: number, now: number, busy: () => boolean, rows: readonly TurfRow[] = []): [string, string] | null {
    if (now < this.t || busy()) return null; this.t = now + 700; let n = '', d = ''; const own = turfAt(x, z), row = own < 0 ? undefined : rows.find(r => r.i === own);
    if (inCore(x, z)) { n = TOWN; d = 'กลับเข้าเมืองแล้ว'; if (row) { n = turfName(w, own); d = turfSay(row); } } else for (const p of w.places) { const a = AREA[p.k]; if (a && !inCore(p.x, p.z) && Math.abs(x - p.x) < a[0] && Math.abs(z - p.z) < a[1]) { n = p.n; d = row?.s ? turfSay(row) : a[2]; break; } } if (!n && row) { n = turfName(w, own); d = !row.s && TURFS[own].lv > 2 ? TIER_N[3] : turfSay(row); }
    const l = n ? -1 : landAt(w, x, z); if (l >= 0) [n, d] = LANDS[l]; const key = n + (row ? row.s : ''); if (!n || key === this.cur) return null; const same = this.cur.startsWith(n); this.cur = key; const t = this.seen.get(key); if (t !== undefined && now - t < (row ? CALLED : AGAIN)) return null; this.seen.set(key, now); return same ? null : [n, d];
  }
}
