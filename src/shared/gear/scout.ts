/** กล้องส่องทางไกล เสื้อคลุมกลิ่นซอมบี้ กล้องมองกลางคืน และโดรน: กติกาที่เซิร์ฟเวอร์กับหน้าจอใช้ร่วมกัน */
import { def, type Item } from '../items';
import { isGhost } from '../zombies';
import { mkOp } from './op';
import type { OpsPart } from './ops';

/** กล้องส่องทางไกล: R = เลื่อนจุดที่มองไปได้ไกลสุดกี่เมตรจากตัว V = เลื่อนกี่เมตรต่อวินาที FIRST = เริ่มส่องที่ระยะนี้ NEAR = เตือนเมื่อซอมบี้เข้ามาใกล้ตัวเท่านี้ */
export const LOOK = { R: 40, V: 20, FIRST: 14, NEAR: 8 };

/** เสื้อคลุมกลิ่นซอมบี้ (กลิ่นเป็น %): WEAR = จางต่อชั่วโมงเกมที่ใส่ RAIN = หลุดเพิ่มต่อชั่วโมงเกมกลางฝนหนัก WADE = น้ำลึกกี่เซนติเมตรถึงชะหมด LOUD = วิ่ง สู้ หรือส่งเสียงแล้วซอมบี้รู้ตัวกี่วินาที
 *  CHASE = ตัวที่ไล่อยู่ต้องห่างเท่านี้ถึงจะหลงกลิ่น TOUCH = เดินปกติเฉียดใกล้กว่านี้มีโอกาส SPOT ต่อวินาทีที่มันจะรู้ JOB = ทากี่วินาที CUT = โอกาสติดเชื้อตอนทาทั้งที่มีแผลเปิด SEEP = โอกาสต่อชั่วโมงเกมที่ใส่ทั้งที่มีแผลเปิด */
export const SMELL = { WEAR: 22, RAIN: 240, WADE: 45, LOUD: 6, CHASE: 4.5, TOUCH: 1, SPOT: .08, JOB: 2.5, CUT: .12, SEEP: .2 };
/** กล้องมองกลางคืน: USE = ถ่านที่ใช้ต่อชั่วโมงเกม (เต็มหลอดอยู่ได้ราวหนึ่งคืน) LOW = เตือนเมื่อเหลือเท่านี้ */
export const NIGHT = { USE: 8.5, LOW: 15 };
/** โดรน: V = บินเร็วสุดเมตรต่อวินาที BACK = เร็วตอนบินกลับเอง R = ไปได้ไกลสุดจากคนบังคับ UP = สูงจากพื้น USE = ถ่านต่อวินาที (เต็มหลอดราว 3 นาที) WET = ใช้ถ่านเพิ่มกี่เท่ากลางฝนหนัก MIN = ต้องมีถ่านเท่านี้ถึงปล่อยได้ LOW = เตือนเมื่อเหลือเท่านี้ NOISE = เสียงใบพัดล่อซอมบี้กี่เมตร ทุก EVERY วินาที */
export const FLY = { V: 9, BACK: 11, R: 90, UP: 9, USE: 100 / 180, WET: 1.4, MIN: 10, LOW: 20, NOISE: 14, EVERY: 1.5 };
/** เสื้อคลุมที่ควรทา: ตัวที่ใส่อยู่ก่อนถ้ายังไม่เต็ม ไม่งั้นตัวที่กลิ่นจางสุด */
export function cloakOf(inv: readonly Item[], worn = 0): Item | undefined { const L = inv.filter(i => def(i.t).smell).sort((a, b) => (a.c ?? 0) - (b.c ?? 0)); return L.find(i => i.u === worn && (i.c ?? 0) < 90) ?? L[0]; }
/** ศพซอมบี้ ไม่ใช่ศพคนหรือผี */
export const isZed = (c: { kind?: number; p?: unknown }): boolean => !c.p && c.kind !== undefined && !isGhost(c.kind);

export const SCOUT_OPS: OpsPart = {
  corpse: (_, me, c, r) => { const it = isZed(c) ? cloakOf(me.inv) : undefined; if (it) r.push(mkOp('smear', 'ทาเลือดใส่เสื้อคลุม', SMELL.JOB, (it.c ?? 0) < 90, 'เสื้อคลุมยังเหม็นเต็มที่อยู่')); },
};
