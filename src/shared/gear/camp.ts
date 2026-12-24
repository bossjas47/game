/** เสื้อชูชีพ เต็นท์พกพา และกีตาร์: กติกาที่เซิร์ฟเวอร์กับหน้าจอใช้ร่วมกัน */
import { OBJS, OT } from '../defs';
import { T, def, type Item } from '../items';
import type { Eq } from '../net';
import { idx, inMap, type Obj, type World } from '../world';
import { mkOp } from './op';
import type { OpsPart } from './ops';

// ───────── ว่ายน้ำ ─────────
/** น้ำลึกทำให้เดินช้าเหลือ .55 เท่าอยู่แล้ว pace คูณต่อจากนั้น หมดแรงแล้วคูณ tired อีก · drain แรงที่เสียต่อวินาทีตอนว่าย rest ที่ได้คืนตอนลอยนิ่ง
 *  cold อุณหภูมิที่ตัวค่อย ๆ ลงไปหาเมื่อแช่น้ำ (กลางวัน กลางคืน) tau กี่วินาทีจึงลงไปราวสองในสาม · seen ซอมบี้เห็นหัวที่ลอยอยู่ไกลแค่ไหน (กลางวัน กลางคืน) */
export const SWIM = { pace: .82, tired: .6, low: 14, drain: 1.5, rest: 1.2, cold: [34.6, 32.6], tau: 165, seen: [9, 4], turn: 3.4 } as const;
/** จุดนี้เป็นน้ำลึก: แม่น้ำ คลอง บึง อ่างเก็บน้ำ ทะเล (ใต้สะพานและท่าน้ำไม่นับ เพราะพื้นเป็นอย่างอื่น) */
export const deep = (w: World, x: number, z: number): boolean => w.isWater(Math.floor(x), Math.floor(z));
/** สวมของที่ช่วยให้ลอยน้ำได้อยู่ */
export const afloat = (inv: readonly Item[], eq: Eq): boolean => eq.body > 0 && inv.some(i => i.u === eq.body && !!def(i.t).swim);

// ───────── เต็นท์ ─────────
/** เลขวัตถุของเต็นท์ที่กางแล้ว ค่า v ของวัตถุ: 1 = กางด้วยเต็นท์จากกระเป๋า เก็บแล้วได้คืน 0 = กางฟรีในเมืองที่สร้างฟรี เก็บแล้วไม่ได้อะไร */
export const PTENT = OT('ptent');
/** เต็นท์หลังที่จุดนี้อยู่ข้างใน */
export function tentAt(w: World, x: number, z: number): Obj | undefined { const X = Math.floor(x), Z = Math.floor(z); if (inMap(X, Z)) for (const id of w.at[idx(X, Z)] ?? []) { const o = w.objs.get(id); if (o?.t === PTENT) return o; } return undefined; }

// ───────── กีตาร์ ─────────
export const GUITAR = T('guitar');
/** n จำนวนเพลง · hear ได้ยินไกลกี่เมตร calm ใจสงบในระยะกี่เมตร noise ซอมบี้ได้ยินไกลกี่เมตร · pa ความกลัวที่ลดเพิ่มต่อวินาที rest ความล้าที่หายต่อชั่วโมงเกม ไม่เกิน cap · fire และ sit คูณเมื่ออยู่ข้างกองไฟและเมื่อนั่ง รวมกันไม่เกิน top · lead เริ่มเพลงหลังกดกี่มิลลิวินาที ให้ทุกเครื่องได้รับทัน */
export const SONG = { n: 4, hear: 22, calm: 7, noise: 9, pa: 4, rest: 6, cap: 70, fire: 2, sit: 2, top: 3, lead: 250 } as const;

export const CAMP_OPS: OpsPart = {
  obj: (_s, _me, o, _st, r) => { if (OBJS[o.t].id !== 'ptent') return false; r.push(mkOp('sleep', 'นอนในเต็นท์'), mkOp('tentup', o.v === 1 ? 'เก็บเต็นท์' : 'รื้อเต็นท์', 2.5)); return true; },
};
