/** กติกาเมืองที่ผู้เล่นปรับเองได้: แบบเมืองสำเร็จรูป รายการที่ปรับได้ และการตรวจค่าที่ส่งเข้ามา ใช้ร่วมกันทั้งหน้าเว็บและเซิร์ฟเวอร์ */
import { DEFAULTS, DIFF_N, type Options } from './net';

export interface Rule { k: keyof Options; n: string; /** บอกผลสั้น ๆ ใต้ชื่อ */ d?: string; o: [number | boolean, string][] }
const YES: [boolean, string][] = [[true, 'มี'], [false, 'ไม่มี']];
export const RULES: { n: string; l: Rule[] }[] = [
  { n: 'ซอมบี้และภัย', l: [
    { k: 'zed', n: 'ซอมบี้ในเมือง', o: [[0, 'ไม่มี'], [.35, 'น้อย'], [1, 'ปกติ'], [1.6, 'เยอะ']] },
    { k: 'diff', n: 'ความโหด', d: 'ซอมบี้อึด เร็ว และกัดแรงแค่ไหน', o: DIFF_N.map((n, i) => [i, i ? n : 'สบาย ๆ']) },
    { k: 'spec', n: 'ซอมบี้ตัวพิเศษ', d: 'ตัวใหญ่อึด ตัวกรีดร้อง ตัวคลานเร็ว', o: YES },
    { k: 'grab', n: 'ซอมบี้จับตัวได้', d: 'โดนจับแล้วต้องดิ้น หรือให้เพื่อนช่วยดึงออก', o: [[true, 'จับได้'], [false, 'ไม่จับ']] },
    { k: 'ghost', n: 'ผีตอนกลางคืน', d: 'กระสือกับเปรต', o: YES },
    { k: 'wave', n: 'ฝูงมาหาถึงที่', d: 'คืนบุกใหญ่มาตีฐานทุก 4–5 วัน', o: [[0, 'ไม่มา'], [1, 'ฝูงเล็ก'], [2, 'มีคืนบุกใหญ่']] },
    { k: 'turf', n: 'รังซอมบี้ประจำย่าน', d: 'เผารังแล้วปิดทางเข้า ย่านนั้นจะสงบ', o: YES },
    { k: 'roam', n: 'ฝูงเร่ร่อน', d: 'ฝูงใหญ่เดินตามถนน ใหญ่ขึ้นทุกวัน บีบแตรล่อได้', o: YES },
    { k: 'gang', n: 'กลุ่มโจร', d: 'ดักขอของบนถนนนอกเมือง และมาปล้นฐาน', o: YES },
    { k: 'flood', n: 'น้ำหลาก', o: YES },
    { k: 'infect', n: 'โดนกัดแล้วติดเชื้อ', o: [[true, 'ติดได้'], [false, 'ไม่ติด']] },
    { k: 'pvp', n: 'ผู้เล่นทำร้ายกันเอง', d: 'ถ้าเลือกไม่ได้ อาวุธ รถ และไฟของเพื่อนไม่ทำอันตรายกัน', o: [[false, 'ไม่ได้'], [true, 'ได้']] },
  ] },
  { n: 'การใช้ชีวิต', l: [
    { k: 'need', n: 'หิว กระหาย ง่วง', o: [[0, 'ไม่ต้องกิน'], [.5, 'ช้า'], [1, 'ปกติ']] },
    { k: 'loot', n: 'ของในเมือง', d: 'มีผลกับตู้ที่ยังไม่มีใครเปิด', o: [[.6, 'หายาก'], [1, 'ปกติ'], [1.6, 'เยอะ']] },
    { k: 'refill', n: 'ของในตู้กลับมาเอง', d: 'ที่ที่ไม่มีใครผ่านไปนาน ๆ มีของกลับมาบ้าง', o: [[0, 'ไม่กลับมา'], [1, 'ช้า ๆ'], [2, 'เร็ว']] },
    { k: 'util', n: 'ไฟฟ้าและน้ำประปา', o: [[0, 'ไม่มี'], [1, 'ดับในไม่กี่วัน'], [2, 'ใช้ได้ตลอด']] },
    { k: 'grow', n: 'ผักและสัตว์โต', o: [[1, 'ปกติ'], [2, 'เร็ว'], [4, 'เร็วมาก']] },
    { k: 'xp', n: 'เรียนรู้ฝีมือ', o: [[1, 'ปกติ'], [2, 'เร็ว'], [4, 'เร็วมาก']] },
    { k: 'free', n: 'ก่อสร้าง', o: [[false, 'ใช้วัสดุ'], [true, 'สร้างฟรี']] },
    { k: 'keep', n: 'ตายแล้วของในตัว', o: [[false, 'อยู่ที่ศพ'], [true, 'ติดตัวไป']] },
    { k: 'dayMin', n: 'ความยาวหนึ่งวัน', o: [[20, '20 นาที'], [30, '30 นาที'], [60, '1 ชั่วโมง'], [120, '2 ชั่วโมง']] },
    { k: 'shop', n: 'รถพุ่มพวง', d: 'แวะมาซื้อขายของราวทุกสองวัน', o: YES },
  ] },
  { n: 'เรื่องราว', l: [
    { k: 'story', n: 'เนื้อเรื่องและตอนจบ', d: 'จดหมาย ภารกิจ ซ่อมวิทยุเรียกเฮลิคอปเตอร์', o: YES },
    { k: 'folk', n: 'คนวิทยุขอความช่วยเหลือ', d: 'ช่วยแล้วพามาอยู่ที่ฐานได้', o: YES },
  ] },
];
export const RULE = new Map(RULES.flatMap(g => g.l).map(r => [r.k, r]));

/** แบบเมือง: ค่าที่ต่างจากค่าตั้งต้น ความยาววันคงไว้ตามที่เลือก */
export interface Preset { id: string; n: string; ic: string; d: string; o: Partial<Options> }
const CALM = { story: false, folk: false } as const;
export const PRESETS: Preset[] = [
  { id: 'free', n: 'อิสระ', ic: 'sun', d: 'ไม่มีภารกิจ ไม่มีตอนจบ อยากอยู่ตรงไหน ทำอะไร เลือกเองทั้งหมด', o: { ...CALM, wave: 1 } },
  { id: 'farm', n: 'บ้านไร่', ic: 'food', d: 'ซอมบี้น้อย ไม่มีโจร ไม่มีฝูงมาบุก หิวช้า ผักโตเร็ว', o: { ...CALM, diff: 0, zed: .35, spec: false, grab: false, ghost: false, wave: 0, gang: false, turf: false, roam: false, need: .5, grow: 2, xp: 2 } },
  { id: 'hard', n: 'เอาชีวิตรอด', ic: 'skull', d: 'ไม่มีเนื้อเรื่อง แต่ภัยมาครบ ทั้งคืนบุกใหญ่ โจร ผี และน้ำหลาก', o: { ...CALM } },
  { id: 'toy', n: 'สนามเล่น', ic: 'build', d: 'ไม่มีซอมบี้ ไม่หิว สร้างได้ฟรีและเสร็จไว เอาไว้สร้างบ้านหรือเล่นกันเฉย ๆ', o: { ...CALM, diff: 0, infect: false, zed: 0, spec: false, grab: false, ghost: false, wave: 0, gang: false, turf: false, roam: false, flood: false, util: 2, need: 0, grow: 4, xp: 4, keep: true, free: true, refill: 2 } },
  { id: 'tale', n: 'ตามเนื้อเรื่อง', ic: 'paper', d: 'จดหมาย ภารกิจ คนขอความช่วยเหลือ และหนีไปกับเฮลิคอปเตอร์', o: {} },
];
export const presetOpt = (p: Preset, dayMin = DEFAULTS.dayMin): Options => ({ ...DEFAULTS, ...p.o, dayMin });
/** กติกาชุดนี้ตรงกับแบบเมืองไหน ปรับเองแล้วได้ undefined */
export const presetOf = (o: Options): Preset | undefined => PRESETS.find(p => { const q = presetOpt(p, o.dayMin); return [...RULE.keys()].every(k => q[k] === o[k]); });

/** ข้อที่เพิ่มหลังจากมีแบบเมืองให้เลือกแล้ว */
const LATER = ['grab', 'turf', 'roam', 'refill'] as const;
/** กติกาในเซฟเก่า: ข้อที่ขาดใช้ค่าตั้งต้น (ห้องรุ่นแรกเล่นตามเนื้อเรื่อง) ส่วนข้อที่เพิ่มทีหลังใช้ค่าของแบบเมืองที่ตรงกับข้ออื่นทั้งหมด */
export function oldOpt(d: Partial<Options>): Options {
  const r: Options = { ...DEFAULTS, ...d }, miss = LATER.filter(k => d[k] === undefined), late = new Set<keyof Options>(miss), p = miss.length ? PRESETS.find(q => { const o = presetOpt(q); return [...RULE.keys()].every(k => k === 'dayMin' || late.has(k) || r[k] === o[k]); }) : undefined;
  if (p) { const o = presetOpt(p); for (const k of miss) Object.assign(r, { [k]: o[k] }); } return r;
}

/** ช่วงที่ยอมรับของค่าตัวเลข */
const SPAN: Partial<Record<keyof Options, [number, number]>> = { diff: [0, 2], dayMin: [10, 120], loot: [.4, 2], zed: [0, 1.6], wave: [0, 2], util: [0, 2], need: [0, 2], xp: [1, 4], grow: [1, 4], home: [0, 5], refill: [0, 2] }, WHOLE = new Set<keyof Options>(['diff', 'wave', 'util', 'home', 'refill']);
/** ค่าที่ส่งมาจากหน้าเว็บ: รับเฉพาะช่องที่รู้จักและอยู่ในช่วง ที่เหลือใช้ของเดิม */
export function fixOpt(v: unknown, base: Options = DEFAULTS): Options {
  const o = { ...base } as Record<string, number | boolean>, q = (v ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(DEFAULTS) as (keyof Options)[]) { const n = q[k], was = DEFAULTS[k]; if (typeof was === 'boolean') { if (typeof n === 'boolean') o[k] = n; } else if (typeof n === 'number' && Number.isFinite(n)) { const [lo, hi] = SPAN[k]!, c = Math.max(lo, Math.min(hi, n)); o[k] = WHOLE.has(k) ? Math.floor(c) : c; } }
  return o as unknown as Options;
}
/** ช่องที่ต่างกันระหว่างกติกาสองชุด */
export const changed = (a: Options, b: Options): (keyof Options)[] => (Object.keys(DEFAULTS) as (keyof Options)[]).filter(k => a[k] !== b[k]);
/** คำอ่านของค่าหนึ่ง เช่น “ซอมบี้ในเมือง: น้อย” */
export function ruleText(k: keyof Options, o: Options): string { const r = RULE.get(k); if (!r) return ''; const v = o[k]; return `${r.n}: ${r.o.find(q => q[0] === v)?.[1] ?? v}`; }
