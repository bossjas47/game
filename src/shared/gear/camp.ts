/** เสื้อชูชีพ เต็นท์พกพา และกีตาร์: กติกาที่เซิร์ฟเวอร์กับหน้าจอใช้ร่วมกัน */
import { def, type Item } from '../items';
import type { Eq } from '../net';
import type { World } from '../world';
import type { OpsPart } from './ops';

// ───────── ว่ายน้ำ ─────────
/** น้ำลึกทำให้เดินช้าเหลือ .55 เท่าอยู่แล้ว pace คูณต่อจากนั้น หมดแรงแล้วคูณ tired อีก · drain แรงที่เสียต่อวินาทีตอนว่าย rest ที่ได้คืนตอนลอยนิ่ง
 *  cold อุณหภูมิที่ตัวค่อย ๆ ลงไปหาเมื่อแช่น้ำ (กลางวัน กลางคืน) tau กี่วินาทีจึงลงไปราวสองในสาม · seen ซอมบี้เห็นหัวที่ลอยอยู่ไกลแค่ไหน (กลางวัน กลางคืน) */
export const SWIM = { pace: .82, tired: .6, low: 14, drain: 1.5, rest: 1.2, cold: [34.6, 32.6], tau: 165, seen: [9, 4], turn: 3.4 } as const;
/** จุดนี้เป็นน้ำลึก: แม่น้ำ คลอง บึง อ่างเก็บน้ำ ทะเล (ใต้สะพานและท่าน้ำไม่นับ เพราะพื้นเป็นอย่างอื่น) */
export const deep = (w: World, x: number, z: number): boolean => w.isWater(Math.floor(x), Math.floor(z));
/** สวมของที่ช่วยให้ลอยน้ำได้อยู่ */
export const afloat = (inv: readonly Item[], eq: Eq): boolean => eq.body > 0 && inv.some(i => i.u === eq.body && !!def(i.t).swim);

export const CAMP_OPS: OpsPart = {};
