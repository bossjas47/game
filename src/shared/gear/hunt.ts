/** กติกาของหน้าไม้ ถังดับเพลิง และลายแทง ที่เซิร์ฟเวอร์กับหน้าจอต้องคิดตรงกัน */
import { BASE_R, FL } from '../const';
import { OBJS } from '../defs';
import type { Melee } from '../items';
import type { Obj, World } from '../world';
import type { OpsPart } from './ops';

/** ลูกหน้าไม้: v = เมตรต่อวินาที keep = โอกาสที่ลูกไม่หัก near = รวมกับกองเดิมในระยะนี้ st = กองละกี่ลูก max = มีได้กี่กองทั้งเมือง */
export const BOLT = { v: 42, keep: .73, near: 1.5, st: 24, max: 40 };

/** ถังดับเพลิง: พ่นทีละ t วินาที หมดไปทีละ c หน่วย ไปไกล r เมตร กว้างข้างละ half เรเดียน ซอมบี้มองไม่เห็นอยู่ blind วินาที ดังไปไกล noise เมตร กองไฟเล็กลงครั้งละ out เมตร */
export const SPRAY = { t: .35, c: 4, r: 4.5, half: .44, blind: 3, noise: 10, out: .5 };
/** ถังเปล่าใช้ทุบได้ */
export const TANK: Melee = { dmg: 17, range: 1.25, time: 1.05, kd: .4, crit: .05, stam: 9, arc: 1.1, multi: 1, cond: 0, kind: 'blunt', two: true };

/** ลายแทง: จุดขุดอยู่ห่างคนกาง lo–hi เมตร เดินไปไม่เกิน walk ก้าว ค้างไว้ได้ max จุดต่อเมือง ห่างกันอย่างน้อย gap เมตร ขุด t วินาที ยืนห่างได้ r เมตร bad = โอกาสที่มีตัวลุกขึ้นมาจากหลุม */
export const DIG = { lo: 60, hi: 220, walk: 420, max: 5, gap: 20, t: 6, r: 2.2, bad: .2 };
/** ดินที่ขุดได้ */
export const SOFT: ReadonlySet<number> = new Set([FL.grass, FL.dirt, FL.sand, FL.mud]);
/** ที่ที่ไม่มีใครเอาของไปฝัง: เขตทหาร ค่ายโจร และรอบฐาน (ครึ่งกว้าง ครึ่งลึก) */
export const SHUN: Readonly<Record<string, readonly [number, number]>> = { army: [58, 62], gang: [32, 30], eastgate: [20, 20], blast: [14, 14] }, SHUN_R = BASE_R + 4;
/** ของที่ตั้งอยู่กับที่และเห็นแต่ไกล ใช้เป็นคำใบ้ว่าฝังไว้ข้างอะไร */
const SIGHT = new Set(['mango', 'raintree', 'coconut', 'banana', 'bamboo', 'teak', 'papayat', 'limet', 'mangrove', 'mangrove2', 'stump', 'mound', 'rock', 'cliff', 'crag2', 'crag4', 'crag8', 'surfrock', 'drift', 'log', 'spirit', 'well', 'hay', 'tower', 'wreck', 'burntcar', 'watertank', 'windpump', 'hulk', 'telepole']);
export function sight(w: World, x: number, z: number, r = 4.6): Obj | undefined { let b: Obj | undefined, d = r; w.near(x, z, r + 2, o => { if (!SIGHT.has(OBJS[o.t].id)) return; const q = w.objDist(o, x, z); if (q < d) { d = q; b = o; } }); return b; }

export const HUNT_OPS: OpsPart = {};
