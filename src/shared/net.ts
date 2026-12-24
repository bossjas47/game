/** รูปแบบข้อมูลที่ส่งระหว่างเซิร์ฟเวอร์กับผู้เล่น */
import { MAP } from './const';
import type { Item } from './items';
import type { BookS, MornS } from './book';
import type { Skill } from './recipes';
import type { ObjState, Quest } from './state';
import type { GangS } from './gang';
import type { StoryS } from './story';
import type { BoardS } from './board';

/** คืนบุกใหญ่: at ชั่วโมงเกมที่ฝูงแรกมาถึง, w มาแล้วกี่ฝูง 0–3 (0 = ยังไม่เริ่ม), d ทิศที่มา 0–7 (-1 ยังไม่รู้), left เหลือกี่ตัว, n รอดมาแล้วกี่คืน at 0 = ห้องนี้ไม่มีคืนบุกใหญ่ own = ฝูงที่ผู้เล่นเรียกมาเอง มากี่ระลอก */
export interface SiegeS { at: number; w: number; d: number; left: number; n: number; own?: number }

export const PF = { aim: 1, sneak: 2, run: 4, light: 8, down: 16, sleep: 32, chat: 64, dead: 128 } as const;
/** เสียงคุยของผู้เล่น: ฟังเสียงเพื่อนได้ เปิดไมค์อยู่ กำลังส่งผ่านวิทยุ วิทยุเปิดเครื่องอยู่ */
export const VO = { hear: 1, mic: 2, tx: 4, radio: 8 } as const;
/** เซิร์ฟเวอร์ช่วยต่อสายเสียง */
export interface Ice { urls: string | string[]; username?: string; credential?: string }
/** สถานะรถ */
export const VF = { engine: 1, lights: 2, horn: 4, brake: 8 } as const;

export interface SnapP { id: number; x: number; z: number; a: number; fl: number; held: number; act: number; hp: number; veh: number; seat: number; /** อยู่บนหอคอย */ up: boolean; /** บิต 1 มีแผลต้องทำ 2 ลากศพอยู่ 4 หนาวสั่นหรือป่วย 8 ขากะเผลก */ ail: number }
export interface SnapV { id: number; x: number; z: number; a: number; v: number; steer: number; fl: number }
export interface SnapZ { id: number; x: number; z: number; a: number; st: number; kind: number; blood: number; fire: boolean; /** ขาหัก ลากตัวอยู่กับพื้น */ low?: boolean }
/** สัตว์: k ชนิด, v สีขน, st ท่า, y ความสูงจากพื้น, own เจ้าของ (หมาที่เชื่องแล้ว) */
export interface SnapA { id: number; k: number; v: number; x: number; z: number; a: number; st: number; own: number }
export interface Snap { time: number; ps: SnapP[]; vs: SnapV[]; zs: SnapZ[]; as: SnapA[] }

const q8 = (a: number): number => Math.round((a / (Math.PI * 2)) * 256) & 255;
const q16 = (a: number): number => Math.round((a / (Math.PI * 2)) * 65536) & 65535;
/** ตำแหน่งละเอียด 1/128 เมตร แผนที่กว้าง 512 เมตรจึงพอดี 16 บิต */
const PU = 65536 / MAP, pos = (v: number): number => Math.max(0, Math.min(65535, Math.round(v * PU)));
const s8 = (v: number): number => Math.max(-127, Math.min(127, Math.round(v)));
export const A8 = Math.PI * 2 / 256;

export function encodeSnap(time: number, ps: SnapP[], vs: SnapV[], zs: SnapZ[], as: SnapA[]): Uint8Array {
  const b = new Uint8Array(10 + ps.length * 12 + vs.length * 10 + zs.length * 9 + as.length * 9), d = new DataView(b.buffer); let o = 0;
  b[o++] = 1; d.setUint32(o, time >>> 0); o += 4; b[o++] = ps.length; b[o++] = vs.length; d.setUint16(o, zs.length); o += 2; b[o++] = as.length;
  for (const p of ps) { b[o] = p.id; d.setUint16(o + 1, pos(p.x)); d.setUint16(o + 3, pos(p.z)); b[o + 5] = q8(p.a); b[o + 6] = p.fl; b[o + 7] = p.held; b[o + 8] = p.act; b[o + 9] = Math.ceil(p.hp); b[o + 10] = p.veh; b[o + 11] = (p.seat & 7) | (p.up ? 8 : 0) | (p.ail << 4); o += 12; }
  for (const v of vs) { b[o] = v.id; d.setUint16(o + 1, pos(v.x)); d.setUint16(o + 3, pos(v.z)); d.setUint16(o + 5, q16(v.a)); d.setInt8(o + 7, s8(v.v * 6)); d.setInt8(o + 8, s8(v.steer * 100)); b[o + 9] = v.fl; o += 10; }
  for (const z of zs) { d.setUint16(o, z.id); d.setUint16(o + 2, pos(z.x)); d.setUint16(o + 4, pos(z.z)); b[o + 6] = q8(z.a); b[o + 7] = (z.st & 15) | (z.kind << 4); b[o + 8] = (z.blood & 7) | (z.fire ? 8 : 0) | (z.low ? 16 : 0); o += 9; }
  for (const a of as) { b[o] = a.id; b[o + 1] = a.k | (a.v << 4); d.setUint16(o + 2, pos(a.x)); d.setUint16(o + 4, pos(a.z)); b[o + 6] = q8(a.a); b[o + 7] = a.st; b[o + 8] = a.own; o += 9; }
  return b;
}
export function decodeSnap(b: Uint8Array): Snap {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), time = d.getUint32(1), np = b[5], nv = b[6], nz = d.getUint16(7), na = b[9]; let o = 10;
  const ps: SnapP[] = [], vs: SnapV[] = [], zs: SnapZ[] = [], as: SnapA[] = [];
  for (let i = 0; i < np; i++, o += 12) ps.push({ id: b[o], x: d.getUint16(o + 1) / PU, z: d.getUint16(o + 3) / PU, a: b[o + 5] * A8, fl: b[o + 6], held: b[o + 7], act: b[o + 8], hp: b[o + 9], veh: b[o + 10], seat: b[o + 11] & 7, up: (b[o + 11] & 8) > 0, ail: b[o + 11] >> 4 });
  for (let i = 0; i < nv; i++, o += 10) vs.push({ id: b[o], x: d.getUint16(o + 1) / PU, z: d.getUint16(o + 3) / PU, a: d.getUint16(o + 5) / 65536 * Math.PI * 2, v: d.getInt8(o + 7) / 6, steer: d.getInt8(o + 8) / 100, fl: b[o + 9] });
  for (let i = 0; i < nz; i++, o += 9) zs.push({ id: d.getUint16(o), x: d.getUint16(o + 2) / PU, z: d.getUint16(o + 4) / PU, a: b[o + 6] * A8, st: b[o + 7] & 15, kind: b[o + 7] >> 4, blood: b[o + 8] & 7, fire: (b[o + 8] & 8) > 0, ...(b[o + 8] & 16 ? { low: true } : {}) });
  for (let i = 0; i < na; i++, o += 9) as.push({ id: b[o], k: b[o + 1] & 15, v: b[o + 1] >> 4, x: d.getUint16(o + 2) / PU, z: d.getUint16(o + 4) / PU, a: b[o + 6] * A8, st: b[o + 7], own: b[o + 8] });
  return { time, ps, vs, zs, as };
}
export function encodeMove(x: number, z: number, a: number, fl: number): Uint8Array {
  const b = new Uint8Array(7), d = new DataView(b.buffer); b[0] = 1; d.setUint16(1, pos(x)); d.setUint16(3, pos(z)); b[5] = q8(a); b[6] = fl; return b;
}
export function encodeDrive(v: SnapV): Uint8Array {
  const b = new Uint8Array(11), d = new DataView(b.buffer); b[0] = 2; b[1] = v.id; d.setUint16(2, pos(v.x)); d.setUint16(4, pos(v.z)); d.setUint16(6, q16(v.a)); d.setInt8(8, s8(v.v * 6)); d.setInt8(9, s8(v.steer * 100)); b[10] = v.fl; return b;
}
export function decodeUp(b: Uint8Array): { t: 1; x: number; z: number; a: number; fl: number } | ({ t: 2 } & SnapV) | null {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] === 1 && b.length === 7) return { t: 1, x: d.getUint16(1) / PU, z: d.getUint16(3) / PU, a: b[5] * A8, fl: b[6] };
  if (b[0] === 2 && b.length === 11) return { t: 2, id: b[1], x: d.getUint16(2) / PU, z: d.getUint16(4) / PU, a: d.getUint16(6) / 65536 * Math.PI * 2, v: d.getInt8(8) / 6, steer: d.getInt8(9) / 100, fl: b[10] };
  return null;
}

/** กติกาของเมือง คำอธิบายและแบบสำเร็จรูปอยู่ใน rules.ts ค่าตั้งต้นต้องเท่ากับเมืองก่อนมีกติกานี้ เซฟเก่าจะได้เล่นเหมือนเดิม */
export interface Options {
  diff: number; infect: boolean; dayMin: number; loot: number;
  /** จดหมาย ภารกิจ ซ่อมวิทยุ และตอนจบ */ story: boolean; /** คนวิทยุขอความช่วยเหลือ */ folk: boolean;
  /** จำนวนซอมบี้ 0 = ไม่มี 1 = ปกติ */ zed: number; spec: boolean; ghost: boolean; /** ฝูงที่มาหาเอง 0 ไม่มา 1 ฝูงเล็ก 2 มีคืนบุกใหญ่ด้วย */ wave: number; gang: boolean; flood: boolean;
  /** ไฟฟ้าและประปา 0 ไม่มี 1 ดับในไม่กี่วัน 2 ใช้ได้ตลอด */ util: number; /** หิว กระหาย ง่วง เร็วกี่เท่า */ need: number; /** ฝีมือขึ้นเร็วกี่เท่า */ xp: number; /** ผักและสัตว์โตเร็วกี่เท่า */ grow: number;
  /** เริ่มที่ไหน ลำดับใน STARTS เลือกได้เฉพาะตอนเปิดห้องใหม่ */ home: number; /** ตายแล้วของติดตัวไป */ keep: boolean; /** ก่อสร้างไม่ใช้วัสดุ */ free: boolean; /** ผู้เล่นทำร้ายกันได้ */ pvp: boolean; /** รถขายของแวะมา */ shop: boolean;
  /** ซอมบี้จับตัวได้ ต้องดิ้นหรือให้เพื่อนช่วยดึง */ grab: boolean;
  /** รังซอมบี้ประจำย่าน เผาแล้วปิดทางเข้า ย่านนั้นจะสงบ */ turf: boolean; /** ฝูงใหญ่เดินตามถนน */ roam: boolean;
  /** ของกลับมาในที่ที่ไม่มีใครไปนาน 0 ไม่กลับมา 1 ช้า ๆ 2 เร็ว */ refill: number;
}
export const DEFAULTS: Options = { diff: 1, infect: true, dayMin: 30, loot: 1, story: true, folk: true, zed: 1, spec: true, ghost: true, wave: 2, gang: true, flood: true, util: 1, need: 1, xp: 1, grow: 1, home: 0, keep: false, free: false, pvp: false, shop: true, grab: true, turf: true, roam: true, refill: 1 };
export const DIFF_N = ['สบาย ๆ กับเพื่อน', 'ปกติ', 'โหด'];

/** แผล: p ส่วนร่างกาย, k ชนิด 1 ข่วน 2 ฉีก 3 กัด 4 ไหม้ 5 กระดูกหัก 6 แผลลึก, q คุณภาพผ้าพันแผลหรือเฝือก (0 = ยังไม่ทำ), c ฆ่าเชื้อแล้ว, h หายไปแล้วกี่ส่วน 0–1, i อักเสบ, d ผ้าสกปรก 0–1, s เย็บแล้ว */
export interface Wound { p: number; k: number; q: number; c: number; h: number; i: number; d?: number; s?: number }
export const PARTS = ['ศีรษะ', 'ลำตัว', 'แขนซ้าย', 'แขนขวา', 'มือ', 'ขาซ้าย', 'ขาขวา'];
export const WOUNDS = ['', 'รอยข่วน', 'แผลฉีก', 'รอยกัด', 'แผลไหม้', 'กระดูกหัก', 'แผลลึก'];

/** style 0-3 ผู้ชาย 4-7 ผู้หญิง */
export interface Look3 { skin: number; hair: number; style: number }
export interface PubP { id: number; name: string; prof: number; look: Look3; head: number; body: number; bag: number; on: boolean; dead: boolean; kills: number; /** สถานะเสียงคุย (VO) */ vo?: number; /** เลขประจำหน้าเว็บที่เปิดอยู่ เปลี่ยนเมื่อโหลดหน้าใหม่ ต้องต่อสายเสียงใหม่ */ vs?: number }
export interface Eq { main: number; head: number; body: number; bag: number }
export interface MeS { hp: number; hu: number; th: number; re: number; st: number; pa: number; pn: number; si: number; w: Wound[]; /** เลือดในร่าง % */ bl: number; /** ตัวเปียก % */ wt: number; /** อุณหภูมิร่างกาย °C */ bt: number; /** หวัด */ co: number; /** ท้องเสีย */ po: number; /** กำลังลากศพ */ dg?: boolean; buff?: string[]; /** เวลาที่เหลือก่อนตายเมื่อล้มอยู่ */ dn?: number; sl?: boolean; lt?: boolean }
export interface GItem extends Item { x: number; z: number }
export interface CorpseS { id: number; x: number; z: number; a: number; kind: number; seed: number; t: number; /** ชั่วโมงเกมที่ตาย ใช้คิดว่าเน่าหรือยัง */ h?: number; /** ผู้เล่นที่ตาย: หน้าตา */ p?: { name: string; prof: number; look: Look3; /** คนในเรื่องลำดับที่ */ c?: number } }
export interface VehS { id: number; k: number; c: number; x: number; z: number; a: number; hp: number; fuel: number; /** มีกุญแจหรือต่อสายตรงแล้ว */ key: boolean; seats: number[]; fl: number; /** ไฟแบตเตอรี่ % */ bat: number; /** ยางแบน */ flat?: boolean }
export interface FireS { id: number; x: number; z: number; r: number; /** หมดตอน (มิลลิวินาทีเกม) */ t: number; /** เริ่มติดตอน ถ้าไฟค่อย ๆ ลุก */ b?: number }
/** เวลาที่ไฟใช้ลุกเต็มกอง (มิลลิวินาที) */
export const FIRE_GROW = 3500;

export type S2C =
  | { k: 'room'; code: string; day: number; opt: Options; ps: PubP[]; me?: PubP; max: number; /** โลกเพิ่งเริ่มใหม่ ผู้เล่นคนแรกตั้งค่าเกมได้ */ fresh: boolean; again?: boolean; /** รุ่นของข้อมูลเกมบนเซิร์ฟเวอร์ (SIG) */ v?: number; /** ให้หน้าเลือกตัวละครสร้างเมืองรอไว้ก่อน */ seed: number; hour: number }
  | { k: 'hi'; id: number; token: string; seed: number; opt: Options; hour: number; edges: [number, number, number][]; add: number[][]; del: number[]; os: [number, ObjState][]; items: GItem[]; corpses: CorpseS[]; vehs: VehS[]; ps: PubP[]; q: Quest; power: boolean; water: boolean; rain: number; lit: number[]; x: number; z: number; /** ยืนอยู่บนหอคอยเลขนี้ */ up: number; time: number; fires: FireS[]; eh: [number, number][]; siege: SiegeS; story: StoryS }
  | { k: 'p'; p: PubP } | { k: 'bye'; id: number }
  | { k: 'inv'; inv: Item[]; eq: Eq; xp: Record<Skill, number>; pk?: number[] }
  | { k: 'me'; s: MeS } | { k: 'tp'; x: number; z: number; a?: number; /** ขึ้นหอคอยเลขนี้ ไม่มี = อยู่บนพื้น */ up?: number }
  | { k: 'edge'; e: number; t: number; s: number; pl?: number } | { k: 'eh'; e: number; p: number } | { k: 'siege'; s: SiegeS } | { k: 'obj+'; o: number[] } | { k: 'obj-'; id: number; brk?: boolean } | { k: 'os'; id: number; s: ObjState | null }
  | { k: 'gi+'; i: GItem } | { k: 'gi-'; u: number } | { k: 'co+'; c: CorpseS } | { k: 'co-'; id: number } | { k: 'cm'; id: number; x: number; z: number; a: number }
  | { k: 'cont'; c: string; n: string; cap: number; items: Item[] | null }
  | { k: 'v'; v: VehS } | { k: 'v-'; id: number }
  | { k: 'env'; hour: number; rain: number; power: boolean; water: boolean; rate: number; time: number }
  | { k: 'lit'; i: number; on: boolean }
  | { k: 'act'; n: string; d: number } | { k: 'act0'; ok: boolean }
  | { k: 'fx'; t: string; x: number; z: number; a?: number; b?: number; i?: number; p?: number; l?: number[] }
  | { k: 'chat'; id: number; n: string; m: string; sys?: string } | { k: 'ping'; id: number; x: number; z: number; t: number }
  | { k: 'msg'; m: string; c?: string } | { k: 'big'; m: string; s: string; c?: string }
  | { k: 'fire+'; f: FireS } | { k: 'fire-'; id: number }
  | { k: 'heli'; x0: number; z0: number; x1: number; z1: number; d: number; land?: boolean; t: number }
  | { k: 'q'; q: Quest } | { k: 'dead'; why: string; day: number; kills: number } | { k: 'end'; day: number; hours: number; ps: { name: string; prof: number; kills: number; saved: boolean }[]; /** คนในเรื่องที่รอดมาด้วยกัน หลักฐานกี่ชิ้น สูตรเซรั่มกี่หน้า */ ppl: number[]; ev: number; pg: number }
  | /** น้ำหลาก ส่งเมื่อระดับเปลี่ยนทีละเซนติเมตร */ { k: 'tide'; s: import('./flood').Tide }
  | { k: 'st'; s: StoryS } | /** เปิดอ่านเอกสารนี้ */ { k: 'doc'; i: number }
  | /** สรุปเช้าและฉายา old = ของเช้าที่แล้ว ส่งให้คนที่เพิ่งเข้ามา */ { k: 'morn'; m: MornS; old?: 1 } | /** สมุดสถิติที่ขอเปิดดู */ { k: 'book'; b: BookS }
  | /** กลุ่มโจร */ { k: 'gang'; s: GangS }
  | /** ตู้ของเมืองที่มีของกลับมาแล้ว */ { k: 'fresh'; o: number[] }
  | /** สภาพของแต่ละย่าน */ { k: 'turf'; s: import('./turf').TurfRow[] }
  | /** ฝูงเร่ร่อนที่มีคนเห็น */ { k: 'roam'; s: import('./roam').HerdS[] }
  | /** รถพุ่มพวง */ { k: 'shop'; s: import('./shop').ShopS }
  | /** กิจกรรมกับเพื่อน */ { k: 'fun'; s: import('./play').FunS }
  | /** ไอเทมใช้งาน */ import('./gear/net').GearMsg
  | /** บ้านของเรา: พื้น หลังคา สี ป้าย ของที่ย้าย */ import('./home').HomeMsg
  | /** กติกาเมืองเปลี่ยน */ { k: 'opt'; opt: Options }
  | /** เราโดนซอมบี้จับอยู่กี่ตัว (0 = หลุดแล้ว) g ดิ้นไปแล้วกี่ส่วนร้อย l โดนดึงขาจนล้ม */ { k: 'hold'; n: number; g?: number; l?: 1 }
  | /** เป้าหมายของทีมและหมุดบนแผนที่ */ { k: 'board'; s: BoardS }
  | { k: 'rtc'; from: number; d: unknown } | { k: 'ice'; s: Ice[] }
  | { k: 'mk'; b: number } | { k: 'pong'; t: number } | { k: 'err'; m: string } | /** ตัวละครนี้ไปเล่นที่อีกหน้าแล้ว หน้านี้ต้องหยุดต่อกลับ */ { k: 'out' };
/** คำสั่งจากผู้เล่น */
export interface C2S { k: string; [x: string]: unknown }
/** รหัสห้องที่ใช้ได้: A-Z กับตัวเลข ไม่เกิน 8 ตัว */
export const roomCode = (s: string | null): string => (s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'DONG';
