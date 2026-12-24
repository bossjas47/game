/** นาฬิกาปลุก คีมตัดเหล็ก และแท่งระเบิด: กติกาที่เซิร์ฟเวอร์กับหน้าจอใช้ร่วมกัน */
import { E, ES, MAP, isSteel, planksOf } from '../const';
import { OT } from '../defs';
import { hasTool } from '../items';
import { mul } from '../perks';
import { levelOf } from '../recipes';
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

/** แม่กุญแจที่คีมตัดขาด: ประตูทุกแบบที่ล็อกอยู่ ยกเว้นประตูเหล็กและประตูที่ตอกไม้ทับ */
const LOCKS = new Set<number>([E.door, E.pdoor, E.gate, E.shutter]);
export const canSnip = (k: number, s: number): boolean => k === E.mesh || (LOCKS.has(k) && !!(s & ES.locked) && !(s & (ES.open | ES.broken)) && !planksOf(s) && !isSteel(k, s));
/** สถานะของช่องที่ตัดหรือระเบิดไว้ (ชนิด E.opening) ใช้เลือกภาพที่วาด: ตาข่ายขาดมีแผ่นห้อย หรือกำแพงแหว่งมีเศษปูน */
export const CUT = ES.open | ES.broken, BLOWN = ES.broken;

// ───────── แท่งระเบิด (ของในเกม หาได้อย่างเดียว) ─────────
/** รัศมีที่คนยังเจ็บ (เมตร) เวลาชนวนตอนขว้างและตอนวาง (วินาที) */
export const BLAST_R = 5, FUSE = 4, FUSE_LAID = 5;

export const BLAST_OPS: OpsPart = {
  edge(s, me, e, k, t, r) {
    if (!canSnip(k, t)) return; const i = e >> 1, cage = k === E.mesh && !!(s.w.bld[i] || s.w.bld[e & 1 ? i - 1 : i - MAP]), sec = (k !== E.mesh ? 3 : cage ? 5 : 3.5) / (1 + levelOf(me.xp.build) * .09) / mul(me, 'hands', 1.5);
    r.push(mkOp('snip', k !== E.mesh ? 'ตัดแม่กุญแจ' : cage ? 'ตัดลูกกรง' : 'ตัดรั้วตาข่าย', sec, !!hasTool(me.inv, 'cut'), 'ต้องมีคีมตัดเหล็ก', 3));
  },
  obj(_s, _me, o, st, r) {
    if (o.t !== CLOCK) return false; const on = !!st?.bell; r.push(mkOp('apick', on ? 'ปิดแล้วเก็บ' : 'เก็บนาฬิกา', .6)); if (!on) r.push(mkOp('aset', 'ตั้งปลุกใหม่', .8)); return true;
  },
};
