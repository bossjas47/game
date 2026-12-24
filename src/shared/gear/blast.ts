/** นาฬิกาปลุก คีมตัดเหล็ก และแท่งระเบิด: กติกาที่เซิร์ฟเวอร์กับหน้าจอใช้ร่วมกัน */
import { OT } from '../defs';
import { mkOp } from './op';
import type { OpsPart } from './ops';

declare module '../state' { interface ObjState { /** นาฬิกาปลุก: เวลาของเซิร์ฟเวอร์ (มิลลิวินาที) ที่จะเริ่มดัง 0 = ไม่ได้ตั้ง */ bell?: number } }

// ───────── นาฬิกาปลุก ─────────
export const CLOCK = OT('aclock');
/** เวลาที่เลือกได้: วินาที และข้อความ */
export const BELLS: readonly (readonly [sec: number, n: string])[] = [[10, '10 วิ'], [30, '30 วิ'], [60, '1 นาที'], [180, '3 นาที']];
/** ดังนานกี่วินาที และซอมบี้ได้ยินไกลกี่เมตร */
export const RING_S = 20, RING_R = 34;
/** 0 เงียบ 1 เดินรออยู่ 2 กำลังดัง (now = เวลาของเซิร์ฟเวอร์เป็นมิลลิวินาที) */
export const bellAt = (bell: number | undefined, now: number): 0 | 1 | 2 => !bell ? 0 : now < bell ? 1 : now < bell + RING_S * 1000 ? 2 : 0;

export const BLAST_OPS: OpsPart = {
  obj(_s, _me, o, st, r) {
    if (o.t !== CLOCK) return false; const on = !!st?.bell; r.push(mkOp('apick', on ? 'ปิดแล้วเก็บ' : 'เก็บนาฬิกา', .6)); if (!on) r.push(mkOp('aset', 'ตั้งปลุกใหม่', .8)); return true;
  },
};
