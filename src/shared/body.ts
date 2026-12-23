/** ร่างกายแบบสมจริง: อากาศ ตัวเปียก เลือดในร่าง กระดูกหัก และคำบอกอาการ (ใช้ร่วมกันทั้งเซิร์ฟเวอร์และหน้าจอ) */
import { clamp } from './const';
import type { MeS, Wound } from './net';
import { hash01 } from './rng';

/** ชนิดแผล */
export const WK = { bruise: 0, scratch: 1, cut: 2, bite: 3, burn: 4, frac: 5, deep: 6 } as const;
/** ชื่อกระดูกตามส่วนร่างกาย */
export const BONES = ['กะโหลก', 'ซี่โครง', 'แขนซ้าย', 'แขนขวา', 'มือ', 'ขาซ้าย', 'ขาขวา'];
/** ค่าร่างกายตอนเริ่ม และค่าที่เติมให้เซฟรุ่นเก่า */
export const BODY0 = { bl: 100, wt: 0, bt: 36.8, co: 0, po: 0 };

// ───────── แผล ─────────
/** เลือดที่เสียต่อวินาที เป็น % ของเลือดทั้งตัว */
const RATE = [0, .022, .1, .15, .008, 0, .26];
export function bleed(w: Wound): number {
  const left = Math.max(0, 1 - w.h * (w.k === WK.scratch ? 4 : 1.6)); if (!w.q) return RATE[w.k] * left;
  return w.k === WK.deep && !w.s ? .03 * left : 0;
}
export const bleeding = (s: MeS): boolean => s.w.some(w => !w.q && bleed(w) > 0);
export type Need = 'bandage' | 'stitch' | 'splint' | 'clean' | 'change' | '';
/** แผลนี้ต้องทำอะไรต่อ */
export function needOf(w: Wound): Need {
  if (w.k === WK.frac) return w.q ? '' : 'splint'; if (!w.q) return 'bandage'; if (w.k === WK.deep && !w.s) return 'stitch'; if (!w.c && w.k !== WK.scratch) return 'clean'; return (w.d ?? 0) >= 1 ? 'change' : '';
}
export const NEED_N: Record<Need, string> = { bandage: 'ต้องพันแผล', stitch: 'ต้องเย็บ', splint: 'ต้องดาม', clean: 'ต้องล้างแผล', change: 'ผ้าสกปรก ต้องเปลี่ยน', '': '' };
/** ลำดับความเร่งด่วน มากคือก่อน */
export const urgency = (w: Wound): number => { const n = needOf(w); return n === 'bandage' ? 50 + RATE[w.k] * 100 : n === 'stitch' ? 40 : n === 'splint' ? 30 : n === 'clean' ? 20 + w.i : n === 'change' ? 10 + w.i : 0; };
export const broken = (s: MeS, leg: boolean): Wound | undefined => s.w.find(w => w.k === WK.frac && (leg ? w.p >= 5 : w.p >= 2 && w.p <= 4));
/** แขนและมือใช้งานได้แย่ลงแค่ไหน 0 = ปกติ 1 = ใช้ไม่ได้ */
export function armBad(s: MeS): number { let a = 0; for (const w of s.w) if (w.p >= 2 && w.p <= 4) a += (w.k === WK.frac ? (w.q ? .32 : .6) : [0, .02, .08, .13, .12, 0, .2][w.k] * (w.q ? .6 : 1)) * (1 - w.h * .8); return Math.min(.8, a); }
/** วิ่งไม่ได้เพราะขาหัก ลากศพ หรือเสียเลือดจนหน้ามืด */
export const noRun = (s: MeS): boolean => !!s.dg || s.bl < 55 || !!broken(s, true) || (s.wd ?? 1) < .86;
/** ความเร็วที่เหลือจากสภาพร่างกาย */
export function pace(s: MeS): number {
  let leg = 0, brk = false; for (const w of s.w) if (w.p >= 5) { if (w.k === WK.frac) { brk = true; leg += (w.q ? .28 : .52) * (1 - w.h * .6); } else leg += (w.k === WK.scratch ? .05 : w.k === WK.deep ? .22 : .14) * (w.q ? .5 : 1) * (1 - w.h); }
  let v = Math.max(brk ? .4 : .55, 1 - leg); if (s.re < 15) v *= .88; if (s.hu < 8 || s.th < 8) v *= .9; if (s.si > 50) v *= .9; if (s.po > 45) v *= .93; if (s.bl < 72) v *= s.bl < 58 ? .72 : .88; if (s.bt < 35.1) v *= .88; else if (s.bt > 39.6) v *= .86; if (s.dg) v *= .56; return v;
}
/** แรงสูงสุดที่ฟื้นได้ถึงตอนนี้ */
export const stamCap = (s: MeS): number => clamp(100 - Math.max(0, 25 - s.re) * 1.6 - Math.max(0, 85 - s.bl) * 1.5 - (s.bt > 38.6 ? (s.bt - 38.6) * 30 : 0) - (s.po > 40 ? (s.po - 40) * .5 : 0), 12, 100);
/** เลือดสูงสุดบนหลอดเมื่อเสียเลือด */
export const hpCap = (s: MeS): number => (s.bl >= 85 ? 100 : Math.max(8, 100 - (85 - s.bl) * 2));

// ───────── อากาศ ─────────
/** อุณหภูมิอากาศ (°C) เย็นสุดก่อนรุ่งสาง ร้อนสุดบ่ายสอง ฝนตกแล้วเย็นลง */
export function airTemp(hour: number, rain: number): number {
  const h = ((hour % 24) + 24) % 24, up = h >= 5.5 && h < 14, t = up ? (h - 5.5) / 8.5 : ((h < 5.5 ? h + 24 : h) - 14) / 15.5, k = .5 - .5 * Math.cos(Math.PI * t);
  return (up ? 25 + 10 * k : 35 - 10 * k) + (hash01(Math.floor(hour / 24) * 31 + 7) - .5) * 3 - Math.min(1, rain) * 5;
}
/** แดดแรงแค่ไหน 0–1 */
export const sunAt = (hour: number, rain: number): number => { const h = ((hour % 24) + 24) % 24; return Math.max(0, Math.sin((h - 6) / 12.4 * Math.PI)) * clamp(1 - rain * 2.5, 0, 1); };

// ───────── คำบอกอาการ ─────────
export interface Cond { ic: string; n: string; tip: string; /** 0 ดี 1 เฝ้าดู 2 อันตราย */ bad: 0 | 1 | 2; v: number }
/** อาการที่เป็นอยู่ เรียงจากอันตรายที่สุด */
export function conditions(s: MeS): Cond[] {
  const r: Cond[] = [], C = (ic: string, n: string, tip: string, bad: 0 | 1 | 2, v = 1): void => { r.push({ ic, n, tip, bad, v }); }, W = s.w;
  if (bleeding(s)) C('blood', 'เลือดกำลังออก', 'พันแผลให้เร็วที่สุด', 2); else if (W.some(w => needOf(w) === 'stitch')) C('blood', 'แผลลึกเลือดซึม', 'พันไว้ไม่พอ ต้องเย็บด้วยชุดเย็บแผล', 2, .5);
  const f = W.filter(w => w.k === WK.frac); if (f.some(w => !w.q)) C('bone', 'กระดูกหัก', 'ดามด้วยเฝือกไม้ (ไม้กระดาน 1 เศษผ้า 3)', 2); else if (f.length) C('bone', 'ใส่เฝือกอยู่', 'ห้ามวิ่งหรือเหวี่ยงแรงจนกว่ากระดูกจะติด', 1, Math.max(...f.map(w => 1 - w.h)));
  if (s.bl < 88) C('pale', s.bl < 65 ? 'เสียเลือดมาก หน้ามืด' : 'เสียเลือด ตัวซีด', s.bl < 65 ? 'นั่งพัก กินน้ำกินข้าว หรือให้น้ำเกลือ' : 'กินให้อิ่ม ดื่มน้ำ แล้วเลือดจะค่อย ๆ กลับมา', s.bl < 65 ? 2 : 1, s.bl / 100);
  const fever = s.si > 28; if (s.bt >= 39.8 && !fever) C('hot', 'ฮีตสโตรก', 'หยุดวิ่ง เข้าที่ร่ม ทำตัวให้เปียก ดื่มน้ำ', 2); else if (s.bt >= 38.2) C(fever ? 'sick' : 'hot', fever ? 'ไข้ขึ้น' : 'ร้อนจัด', fever ? 'กินพาราลดไข้ และรักษาต้นเหตุ' : 'พักในร่ม ดื่มน้ำบ่อย ๆ ก่อนจะเป็นลม', 1, clamp((s.bt - 37) / 3, .2, 1));
  if (s.bt <= 35.1) C('cold', 'ตัวเย็นเกินไป', 'เข้าใกล้กองไฟและเช็ดตัวให้แห้งเดี๋ยวนี้', 2); else if (s.bt <= 35.9) C('cold', 'หนาวสั่น', 'เข้าร่ม เช็ดตัว หรือผิงไฟ', 1, .6);
  if (s.wt > 40) C('wet', 'ตัวเปียก', 'เช็ดด้วยผ้าขาวม้าหรือยืนใกล้ไฟ ไม่งั้นจะเป็นหวัด', s.wt > 75 ? 1 : 0, s.wt / 100);
  if (s.co >= 35) C('flu', 'เป็นหวัด', 'ไอจามเสียงดัง ซอมบี้ได้ยิน กินยาแก้หวัดหรือต้มยำร้อน ๆ', 1, s.co / 100);
  if (s.po >= 12) C('belly', s.po > 45 ? 'ท้องร่วง อาเจียน' : 'ท้องเสีย', 'เสียน้ำเร็ว ดื่มผงเกลือแร่และพัก', s.po > 45 ? 2 : 1, s.po / 100);
  if (s.si > 8 && !(s.bt >= 38.2 && fever)) C('sick', 'ติดเชื้อ', 'ล้างแผล เปลี่ยนผ้า กินยาแก้อักเสบ ถ้าโดนกัดต้องหาเซรั่ม', s.si > 45 ? 2 : 1, s.si / 100);
  if (W.some(w => needOf(w) === 'change')) C('cloth', 'ผ้าพันแผลสกปรก', 'เปลี่ยนผ้าใหม่ก่อนแผลจะอักเสบ', 1);
  return r.sort((a, b) => b.bad - a.bad);
}

// ───────── ศพเน่า ─────────
/** ชั่วโมงที่ศพเริ่มเหม็นและทำให้ป่วย */
export const ROT = 9;
export const rotten = (h: number | undefined, hour: number): boolean => hour - (h ?? hour) > ROT;
