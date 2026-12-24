/** กติกาของหน้าไม้ ถังดับเพลิง และลายแทง ที่เซิร์ฟเวอร์กับหน้าจอต้องคิดตรงกัน */
import type { Melee } from '../items';
import type { OpsPart } from './ops';

/** ลูกหน้าไม้: v = เมตรต่อวินาที keep = โอกาสที่ลูกไม่หัก near = รวมกับกองเดิมในระยะนี้ st = กองละกี่ลูก max = มีได้กี่กองทั้งเมือง */
export const BOLT = { v: 42, keep: .73, near: 1.5, st: 24, max: 40 };

/** ถังดับเพลิง: พ่นทีละ t วินาที หมดไปทีละ c หน่วย ไปไกล r เมตร กว้างข้างละ half เรเดียน ซอมบี้มองไม่เห็นอยู่ blind วินาที ดังไปไกล noise เมตร กองไฟเล็กลงครั้งละ out เมตร */
export const SPRAY = { t: .35, c: 4, r: 4.5, half: .44, blind: 3, noise: 10, out: .5 };
/** ถังเปล่าใช้ทุบได้ */
export const TANK: Melee = { dmg: 17, range: 1.25, time: 1.05, kd: .4, crit: .05, stam: 9, arc: 1.1, multi: 1, cond: 0, kind: 'blunt', two: true };

export const HUNT_OPS: OpsPart = {};
