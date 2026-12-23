/** การสู้แบบมีจังหวะ: หลบ ง้างตีหนัก ตีขา และโดนจับ ตัวเลขชุดนี้หน้าเว็บกับเซิร์ฟเวอร์ใช้ร่วมกัน ต้องคิดได้ตรงกันทั้งสองฝั่ง */
import { noRun, pace } from './body';
import { clamp } from './const';
import type { MeS, Options } from './net';
import { PRESETS, RULE, presetOpt } from './rules';

/** ท่าเพิ่มของผู้เล่น ต่อในเลขที่ ACT ยังว่างอยู่ (23–29) เลขนี้ส่งผ่านเครือข่าย ห้ามสลับ */
export const ACT2 = { dodge: 23, wind: 24, heavy: 25, /** โดนจับ ยืนดิ้น */ held: 26, /** ดึงเพื่อน */ pull: 27, /** ย่อตัวตีขา */ low: 28, /** โดนดึงขาจนล้ม */ trip: 29 } as const;
export const isHeld = (act: number): boolean => { const a = act & 63; return a === ACT2.held || a === ACT2.trip; };

/** หลบหนึ่งก้าว: ไกลกี่เมตร ใช้เวลาเท่าไร ช่วงที่โดนกัดไม่เข้า รอก่อนหลบได้อีก และแรงที่เสีย */
export interface Dash { d: number; t: number; safe: number; rest: number; st: number }
export const DODGE: Dash = { d: 2.2, t: .32, safe: .3, rest: .9, st: 12 };
/** หมดแรง แบกหนัก หรือเจ็บขา ก้าวได้สั้นและช้าลง */
export function dodgeOf(s: MeS, load: number, cap: number, fit: number): Dash {
  const k = clamp(pace(s) * (load > cap ? Math.max(.5, 1 - (load / cap - 1) * .9) : 1) * (s.st < 10 ? .62 : 1) * (noRun(s) ? .6 : 1) * (s.wd ?? 1), .36, 1);
  return { d: +(DODGE.d * k * (1 + fit * .01)).toFixed(3), t: +(DODGE.t * (1 + (1 - k) * .6)).toFixed(3), safe: +(DODGE.safe * (.55 + .45 * k)).toFixed(3), rest: +(DODGE.rest * (1 + (1 - k) * .9)).toFixed(3), st: DODGE.st * (1 - fit * .04) };
}
/** ความเร็วระหว่างก้าวหลบ พุ่งแรงตอนต้นแล้วผ่อน: ส่วนของระยะทางที่ไปได้แล้วเมื่อผ่านไป k (0–1) */
export const dashAt = (k: number): number => { const q = 1 - clamp(k, 0, 1); return 1 - q * q; };

/** ง้างตีหนัก: กดเกิน tap วินาทีไม่นับเป็นการแตะ เริ่มง้างที่ show ง้างเต็มเมื่อผ่านไปอีก full วินาที lag = ยอมให้เน็ตแกว่งได้เท่านี้ keep = ท่าง้างค้างได้นานสุด */
export const WIND = { tap: .35, show: .2, full: .55, lag: .1, keep: 6 };
/** ผลของการตีหนัก คูณกับอาวุธเดิม (kd กับ st บวกเพิ่ม) rest = พักนานกว่าตีธรรมดากี่เท่า */
export interface Blow { dmg: number; kd: number; push: number; st: number; wear: number }
export const HEAVY: Blow & { stam: number; rest: number; at: number } = { dmg: 1.9, kd: .45, push: 1.9, st: .4, wear: .35, stam: 2, rest: 1.3, at: .28 };

/** ตีขา: เจ็บน้อยลงเหลือเท่านี้ โอกาสล้ม และแรงสะสมที่ทำให้ขาหัก (ตัวใหญ่ทนกว่า) */
export const LEGS = { dmg: .55, kd: .42, gun: .5, limb: 58, brute: 190, speed: .6 };

/** โดนจับ: โอกาสต่อการกัดหนึ่งครั้งตามความโหด กัดครั้งแรกเมื่อ กัดซ้ำทุก นานสุดกี่วินาที จับพร้อมกันได้กี่ตัว หลุดแล้วไม่โดนจับอีกกี่วินาที */
export const GRAB = { p: [.12, .22, .32], first: 1.6, every: 1.5, max: 5, two: 2, calm: 4, tap: .085, need: 8 };

/** ซอมบี้เงื้อนานเท่านี้ก่อนงับ คนที่ใช้การหลบได้เวลาเพิ่มอีก late วินาที เห็นแล้วกดหลบจึงทันแม้เน็ตหน่วง */
export const BITE = { at: .38, late: .1 };

/** เซฟเก่าที่ยังไม่มีกติกาข้อนี้: เมืองแบบที่ปิดไว้ให้ปิดตาม จะได้ยังตรงกับแบบเมืองเดิม */
export const oldGrab = (o: Options): boolean => !PRESETS.some(p => p.o.grab === false && (() => { const q = presetOpt(p, o.dayMin); return [...RULE.keys()].every(k => k === 'grab' || q[k] === o[k]); })());
