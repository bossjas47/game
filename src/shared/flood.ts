/** ฤดูฝนและน้ำหลาก: ความสูงพื้นสมมุติของทุกช่อง ระดับน้ำตามปฏิทิน ความลึก และผลต่อการเดิน
 *  ใช้กติกาชุดเดียวกันทั้งเซิร์ฟเวอร์และเครื่องผู้เล่น ตัวเลขทุกตัวเป็นเซนติเมตร วัดจากริมตลิ่งแม่น้ำ */
import { BASE_R, FL, FLOOR_Y, MAP, OLD, clamp, lerp } from './const';
import { OBJS, OT } from './defs';
import { def } from './items';
import type { MeS } from './net';
import { hash, hash01 } from './rng';
import { idx, inMap, type Obj, type World } from './world';

/** สถานะน้ำที่เซิร์ฟเวอร์ส่งให้ทุกคน: l ระดับน้ำ, d กระสอบทรายกันน้ำในเขตฐานได้กี่ ซม., x z ธงฐาน, p ช่วงของปฏิทิน (PH), at ชั่วโมงเกมที่จะเปลี่ยนช่วง, m ระดับสูงสุดที่คาดไว้ของรอบนี้ (0 = ยังไม่มีข่าวหรือน้ำลดแล้ว) */
export interface Tide { l: number; d: number; x: number; z: number; p: number; at: number; m: number }
declare module './state' { interface State { /** น้ำหลาก ไม่มี = ระดับปกติ */ tide?: Tide } }
declare module './net' { interface MeS { /** เดินได้เร็วกี่เท่าเมื่อลุยน้ำ แต่ละฝั่งคิดเองจากกติกาเดียวกัน ไม่ส่งผ่านเครือข่าย */ wd?: number } }

/** ช่วงของปฏิทินน้ำ: ปกติ น้ำเหนือกำลังมา กำลังขึ้น ทรงตัวสูงสุด กำลังลด */
export const PH = { dry: 0, warn: 1, rise: 2, peak: 3, fall: 4 } as const;
/** ระดับปกติของแม่น้ำ และเวลาของแต่ละช่วงเป็นชั่วโมงเกม: ค่อย ๆ ขึ้นจนปริ่มตลิ่ง ท่วมขึ้น ทรงตัว ลดกลับถึงตลิ่ง ลดจนปกติ */
export const LOW = -55, PRE = 36, RISE = 28, PEAK = 28, FALL = 32, POST = 24;
/** แม่น้ำ คลอง และบึงลึกเท่านี้เสมอ */
export const DEEP = 300;
/** ลึกเกินนี้เครื่องยนต์ดับ ของในตู้เปียก และเรือลอยได้ */
export const STALL = 35, SOAK = 25, FLOAT = 30;
/** กระสอบทรายหนึ่งกองกันน้ำได้กี่ ซม. และสูงสุดเท่าไร */
export const BAG_CM = 3, BAG_MAX = 40;

// ───────── ความสูงพื้น ─────────
const memo = new WeakMap<World, Uint8Array>();
/** ความสูงพื้นดินทุกช่อง (0 ริมตลิ่ง ราว 120 ห่างออกไป 45 เมตร) อาคารหนึ่งหลังสูงเท่ากันทั้งหลัง 255 = น้ำไม่มีวันถึง */
export function heights(w: World): Uint8Array {
  const old = memo.get(w); if (old) return old; const h = new Uint8Array(MAP * MAP), { a, w: wide } = w.river, B0 = w.lands[0]?.b ?? w.buildings.length, seed = hash(a[40] * 8191 + a[300] * 131 + a[470] * 7 + B0);
  // คลื่นพื้นดินสองขนาด: เนินกว้าง 16 เมตร กับแอ่งเล็ก 8 เมตร
  const net = (c: number, s: number): ((x: number, z: number) => number) => { const n = OLD / c + 2, g = new Float64Array(n * n); for (let i = 0; i < g.length; i++) g[i] = hash01(seed + s + i * 7919) * 2 - 1; return (x, z) => { const X = (x + .5) / c, Z = (z + .5) / c, i = Math.floor(X), j = Math.floor(Z), u = X - i, v = Z - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), k = j * n + i; return (g[k] * (1 - p) + g[k + 1] * p) * (1 - q) + (g[k + n] * (1 - p) + g[k + n + 1] * p) * q; }; }, hill = net(16, 11), dip = net(8, 977);
  for (let z = 0; z < OLD; z++) for (let x = 0; x < OLD; x++) {
    const i = idx(x, z), d = x < a[z] ? a[z] - x : x >= a[z] + wide[z] ? x - a[z] - wide[z] + 1 : 0; if (w.floor[i] === FL.water) { h[i] = d ? 255 : 0; continue; }
    const t = Math.min(1, d / 45), up = 120 * t * (.6 + .4 * t) + Math.min(60, Math.max(0, d - 45) * .8), k = Math.min(1, d / 14); h[i] = Math.round(clamp(up + (hill(x, z) * 20 + dip(x, z) * 9) * k, 1, 230));
  }
  // แผ่นดินใหม่: ฝั่งตะวันออกสูงพ้นน้ำ ทางใต้พื้นลาดสูงขึ้นทีละนิดจนน้ำหลากหายไปก่อนถึงทะเล ผิวน้ำจึงไหลลงเป็นเนินเดียวกันทั้งแม่น้ำ
  h.fill(230, OLD * MAP); for (let z = 0; z < OLD; z++) h.fill(230, idx(OLD, z), idx(0, z + 1));
  for (let z = OLD; z < Math.min(MAP, OLD + 260); z++) { const up = (z - OLD) * .8, l = a[z], q = a[z] + wide[z]; for (let x = Math.max(0, l - 130); x < Math.min(MAP, q + 130); x++) { const i = idx(x, z), d = x < l ? l - x : x >= q ? x - q + 1 : 0; if (w.floor[i] === FL.water) { h[i] = d ? 255 : Math.min(254, Math.round(up)); continue; } const t = Math.min(1, d / 45), k = Math.min(1, d / 14); h[i] = Math.round(clamp(up + 120 * t * (.6 + .4 * t) + Math.min(60, Math.max(0, d - 45) * .8) + (hill(x % OLD, z % OLD) * 20 + dip(x % OLD, z % OLD) * 9) * k, 1, 230)); } }
  // อาคารปรับพื้นเสมอกันทั้งหลัง ดินรอบบ้านสามช่องค่อย ๆ ไล่ไปหาระดับเดิม น้ำข้างนอกกับข้างในจึงเสมอกันที่ประตู
  const raw = h.slice(); w.buildings.forEach((b, n) => { let s = 0, c = 0; for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) if (inMap(x, z) && w.bld[idx(x, z)] === n + 1) { s += raw[idx(x, z)]; c++; } if (!c) return; const m = Math.round(s / c);
    for (let z = b.z - 3; z < b.z + b.d + 3; z++) for (let x = b.x - 3; x < b.x + b.w + 3; x++) { if (!inMap(x, z)) continue; const i = idx(x, z); if (w.bld[i] === n + 1) { h[i] = m; continue; } if (w.bld[i] || w.floor[i] === FL.water) continue; const r = Math.max(b.x - x, x - b.x - b.w + 1, b.z - z, z - b.z - b.d + 1); if (r > 0) h[i] = Math.round(m + (h[i] - m) * r / 4); } });
  memo.set(w, h); return h;
}

// ───────── ความลึก ─────────
interface Sea { w: World; tide?: Tide }
/** กระสอบทรายรอบธงฐานช่วยลดน้ำตรงนี้กี่ ซม. */
export const dykeAt = (t: Tide, x: number, z: number): number => t.d ? t.d * clamp((BASE_R + .5 - Math.hypot(x - t.x, z - t.z)) / 2, 0, 1) : 0;
/** ผิวน้ำสูงจากพื้นตรงจุดนี้กี่ ซม. ถ้าระดับน้ำเป็น l (0 = แห้ง) */
export function depthIf(s: Sea, l: number, x: number, z: number): number {
  const tx = Math.floor(x), tz = Math.floor(z); if (!inMap(tx, tz)) return 0; const i = idx(tx, tz), f = s.w.floor[i]; if (f === FL.water) return DEEP; if (l <= -12) return 0; const b = heights(s.w)[i]; return b === 255 ? 0 : Math.max(0, l - (s.tide ? dykeAt(s.tide, x, z) : 0) - b - FLOOR_Y[f] * 100);
}
export const depthAt = (s: Sea, x: number, z: number): number => depthIf(s, s.tide?.l ?? LOW, x, z);
/** ลุยน้ำลึกเท่านี้ (ซม.) เดินได้เร็วกี่เท่า */
export const wade = (d: number): number => d <= 8 ? 1 : d < 18 ? lerp(1, .8, (d - 8) / 10) : d < 48 ? lerp(.8, .55, (d - 18) / 30) : .55;
/** น้ำต้านจนวิ่งไม่ได้ */
export const wading = (s: MeS): boolean => (s.wd ?? 1) < .86;

// ───────── ปฏิทิน ─────────
const ease = (t: number): number => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
/** ระดับน้ำที่ชั่วโมง h เมื่อน้ำล้นตลิ่งตอน t0 และขึ้นสูงสุด pk */
export function levelAt(h: number, t0: number, pk: number): number {
  const t = h - t0; if (!t0 || t <= -PRE || t >= RISE + PEAK + FALL + POST) return LOW; if (t < 0) return lerp(LOW, -4, ease(1 + t / PRE)); if (t < RISE) return lerp(-4, pk, ease(t / RISE)); if (t < RISE + PEAK) return pk;
  return t < RISE + PEAK + FALL ? lerp(pk, -6, ease((t - RISE - PEAK) / FALL)) : lerp(-6, LOW, ease((t - RISE - PEAK - FALL) / POST));
}
/** ช่วงของปฏิทินและชั่วโมงที่จะเปลี่ยนช่วง */
export function phaseAt(h: number, t0: number): [number, number] { const t = h - t0; return !t0 || t < -PRE || t >= RISE + PEAK + FALL ? [PH.dry, 0] : t < 0 ? [PH.warn, t0] : t < RISE ? [PH.rise, t0 + RISE] : t < RISE + PEAK ? [PH.peak, t0 + RISE + PEAK] : [PH.fall, t0 + RISE + PEAK + FALL]; }
/** คืนบุกใหญ่ที่เริ่มชั่วโมง s น้ำท่วมสูงอยู่หรือเปล่า */
export const clash = (s: number, t0: number, pk: number): boolean => [-2, 3, 9].some(k => levelAt(s + k, t0, pk) > 28);
/** เลือกชั่วโมงที่น้ำล้นตลิ่ง: ไม่เร็วกว่า want และช่วงน้ำสูงไม่ทับคืนบุกใหญ่ที่เริ่มชั่วโมง s (ครั้งถัดไปห่างอีกสี่ถึงห้าวัน) คืน 0 = รอให้คืนบุกนี้ผ่านไปก่อน */
export const pickStart = (want: number, s: number, r: number): number => want <= s - 84 ? want : want <= s + 13 ? Math.max(want, s + 2 + r * 6) : 0;

// ───────── ของที่โดนน้ำ ─────────
const SEALED = new Set(['cannedfish', 'cannedfruit', 'fishsauce', 'coconut', 'pumpkin', 'betadine', 'saline', 'serum', 'inhaler', 'splint']), WIRED = new Set(['battery', 'elec', 'flashlight', 'walkie']);
/** แช่น้ำแล้วเสีย: อาหารและยาที่ไม่ได้ปิดผนึก เมล็ดพันธุ์ ของใช้ไฟฟ้า */
export const soaks = (t: number): boolean => { const d = def(t); return ((d.cat === 'food' || d.cat === 'med' || d.cat === 'seed') && !SEALED.has(d.id)) || WIRED.has(d.id); };
/** ชั้นยกของสูงพ้นน้ำเสมอ */
export const RACK = OT('hishelf');
/** ที่เก็บของใบนี้แช่น้ำลึกกี่ ซม. ถ้าระดับน้ำเป็น l */
export const soakIf = (s: Sea, l: number, o: Obj): number => { if (o.t === RACK || !OBJS[o.t].cont) return 0; const [x, z] = s.w.objCenter(o); return depthIf(s, l, x, z); };

/** กระสอบทรายที่กองอยู่ในเขตฐานช่วยลดน้ำได้กี่ ซม. */
export const BAG = OT('sandbag');
export function dyke(objs: Iterable<{ t: number; x: number; z: number }>, x: number, z: number): number { let n = 0; for (const o of objs) if (o.t === BAG && Math.hypot(o.x + .5 - x, o.z + .5 - z) <= BASE_R) n++; return Math.min(BAG_MAX, n * BAG_CM); }
