/** กลุ่มโจรโรงเลื่อยเก่า: คน คำพูด ราคา โอกาสต่อรอง ของแลกหน้าค่าย และสิ่งที่ส่งให้หน้าจอ (ใช้ร่วมกันทั้งเซิร์ฟเวอร์และหน้าจอ) */
import { clamp } from './const';
import { T, def, type Item } from './items';
import type { Look3 } from './net';
import { Rng, hash } from './rng';
import type { FolkOp } from './story';

/** เลขประจำตัวในโลก 200–207 ไม่ชนกับผู้เล่น (1–7) และคนในเรื่อง (100 ขึ้นไป) และยังเป็นเลขไบต์เดียว */
export const BAND0 = 200, MEN = 8;
export const isBand = (id: number): boolean => id >= BAND0 && id < BAND0 + MEN;
/** รั้วค่าย (ตรงกับที่วางไว้ใน outer.ts) และจุดหน้าประตูฝั่งตะวันออก */
export const YARD = { x0: 20, z0: 22, x1: 58, z1: 68, gx: 58, gz: 45.5 };
export const inYard = (x: number, z: number): boolean => x > YARD.x0 && x < YARD.x1 && z > YARD.z0 && z < YARD.z1;

export interface Thug { n: string; held: string; hp: number; look: Look3 }
/** คนแรกคือหัวหน้า มีลูกซองกระบอกเดียวของกลุ่ม */
export const THUGS: readonly Thug[] = [
  { n: 'เสือคง', held: 'shotgun', hp: 150, look: { skin: 3, hair: 0, style: 1 } },
  { n: 'เข้ม', held: 'pistol', hp: 100, look: { skin: 1, hair: 0, style: 0 } },
  { n: 'จ่อย', held: 'machete', hp: 92, look: { skin: 3, hair: 1, style: 2 } },
  { n: 'โต', held: 'stick', hp: 118, look: { skin: 1, hair: 0, style: 3 } },
  { n: 'มืด', held: 'pistol', hp: 95, look: { skin: 3, hair: 0, style: 2 } },
  { n: 'แหลม', held: 'machete', hp: 90, look: { skin: 0, hair: 1, style: 0 } },
  { n: 'หนวด', held: 'bat', hp: 100, look: { skin: 1, hair: 3, style: 1 } },
  { n: 'เปี๊ยก', held: 'stick', hp: 80, look: { skin: 0, hair: 0, style: 2 } },
];
/** หัวหน้าของกลุ่มที่ย้ายเข้ามาใหม่หลังกลุ่มเดิมแตก */
export const BOSS = ['เสือคง', 'เสือหาญ', 'เสือเดช', 'เสือมิ่ง'];

/** ท่าทีต่อผู้เล่น: ยังไม่มีเรื่อง เป็นศัตรู จ่ายแล้ว กลุ่มแตกไปแล้ว */
export const GA = { calm: 0, hate: 1, paid: 2, out: 3 } as const;
/** ราคาหรือกองของ: [เลขไอเท็ม, กี่ชิ้น] */
export type Price = [number, number][];
export interface DealS { /** มาปล้นฐาน ไม่ใช่ดักบนถนน */ r: boolean; /** คนที่พูดแทนกลุ่ม (ลำดับใน THUGS) */ by: number; x: number; z: number; p: Price; /** ยังต่อรองได้ */ h: boolean; /** ผู้เล่นที่โดนเรียก (0 = คนที่ฐาน) */ to: number; /** หมดเวลาเมื่อ (มิลลิวินาทีเกม) */ e: number; /** มากี่คน */ n: number }
export interface GangS {
  /** รู้ว่ามีกลุ่มนี้แล้ว */ k: boolean; a: number; /** ท่าทีนี้ถึงชั่วโมงเกมที่ */ to: number; /** เหลือกี่คน */ n: number; /** ชื่อหัวหน้า */ b: string; /** ความสัมพันธ์ -3 ถึง 3 */ m: number;
  /** ของที่ปล้นไปและยังอยู่ในค่าย กับที่ที่เก็บไว้ */ loot: Price; at?: [number, number];
  /** กำลังจะมาปล้นฐาน: ชั่วโมงที่มาถึง และทางที่จะมา */ raid?: [number, number, number]; deal?: DealS;
  /** บิตของคนที่กำลังสู้กับเราอยู่ */ hot: number; /** คนเฝ้าประตูที่แลกของได้ (0 = ไม่มี) */ g: number; /** บิตของแลกวันนี้ที่หมดไปแล้ว */ sold: number;
}
export const NO_GANG: GangS = { k: false, a: GA.calm, to: 0, n: MEN, b: BOSS[0], m: 0, loot: [], hot: 0, g: 0, sold: 0 };

// ───────── มูลค่าและราคา ─────────
const VAL: Record<string, number> = { rice: 1.7, water: 1.4, liquor: 1.6, ammo9: .3, shell: .5, ammo308: .55, firstaid: 5, antibio: 4, betadine: 2, saline: 2.5, suture: 2.5, para: 1.5, coldmed: 1.2, splint: 1.2, ors: .7, bandage: .8, inhaler: .6, mask: .4, dogfood: .5, fishsauce: .7, serum: 0 };
/** โจรอยากได้แค่ไหนต่อหนึ่งชิ้น 0 = ไม่เอา: อาหาร น้ำ ยา กระสุน เท่านั้น (เซรั่มไม่แตะ) */
export function worth(t: number): number {
  const d = def(t), v = VAL[d.id]; if (v !== undefined) return v; if (d.cat === 'food') return clamp((d.eat?.h ?? 8) / 13, .3, 3); return d.cat === 'drink' ? 1 : d.cat === 'med' ? 1 : 0;
}
/** ของชนิดนี้มีกี่ชิ้น ของที่นับเป็นครั้งนับเป็นชิ้นถ้ายังไม่หมด */
export function pcs(inv: readonly Item[], t: number): number { const u = def(t).uses; let n = 0; for (const i of inv) if (i.t === t) n += u ? ((i.c ?? 1) > 0 ? 1 : 0) : i.n; return n; }
/** หยิบออกจากกอง คืนของชิ้นที่หยิบมาจริง */
export function draw(inv: Item[], t: number, n: number, uid: () => number): Item[] {
  const out: Item[] = [], u = def(t).uses; for (let k = inv.length - 1; k >= 0 && n > 0; k--) { const i = inv[k]; if (i.t !== t || (u && (i.c ?? 1) <= 0)) continue; if (i.n <= n) { n -= i.n; inv.splice(k, 1); out.push(i); } else { i.n -= n; out.push({ ...i, u: uid(), n }); n = 0; } } return out;
}
export const total = (p: Price): number => p.reduce((a, [t, n]) => a + worth(t) * n, 0);
/** รวมของหลายกองเป็นรายการเดียว มูลค่ามากก่อน */
export function sum(piles: readonly (readonly Item[])[]): Price {
  const m = new Map<number, number>(); for (const l of piles) for (const i of l) if (worth(i.t) > 0 && (!def(i.t).uses || (i.c ?? 1) > 0)) m.set(i.t, (m.get(i.t) ?? 0) + (def(i.t).uses ? 1 : i.n));
  return [...m].sort((a, b) => b[1] * worth(b[0]) - a[1] * worth(a[0]) || a[0] - b[0]);
}
/** ราคาคิดจากของที่มีอยู่จริงเท่านั้น จึงจ่ายไหวเสมอ: ของที่มีเยอะสุดไม่เกิน kinds อย่าง อย่างละ share มูลค่ารวมไม่เกิน most */
export function ask(piles: readonly (readonly Item[])[], share: number, kinds: number, most: number): Price {
  const out: Price = []; let left = most; for (const [t, n] of sum(piles)) { if (out.length >= kinds || left <= 0) break; const w = worth(t), k = Math.max(1, Math.min(Math.round(n * share), Math.floor(left / w))); if (out.length && k * w > left * 1.3) continue; out.push([t, k]); left -= k * w; } return out;
}
/** ลดราคาเหลือราวครึ่ง ลดไม่ได้แล้วคืน null */
export function cut(p: Price): Price | null {
  const q = p.map(([t, n]): [number, number] => [t, Math.floor(n * .55)]).filter(k => k[1] > 0); if (!q.length) { if (p.length < 2) return null; q.push([p[0][0], 1]); } return total(q) < total(p) ? q : null;
}
/** ถือปืน ถืออาวุธหนัก มีเพื่อนยืนอยู่ด้วยกี่คน ความสัมพันธ์ และฝั่งเขามากี่คน */
export interface Side { gun: boolean; arm: boolean; mates: number; mood: number; men: number }
/** โอกาสที่ต่อรองแล้วเขายอมลด */
export const sway = (q: Side): number => clamp(.42 + (q.gun ? .16 : q.arm ? .08 : 0) + .09 * q.mates + .08 * q.mood - .04 * (q.men - 2), .1, .9);
/** โอกาสที่ขู่แล้วเขาถอยเอง ถ้าไม่ถอยคือได้สู้กัน */
export const cow = (q: Side): number => clamp((q.gun ? .26 : q.arm ? .06 : 0) + .17 * q.mates - .11 * (q.men - 2), 0, .75);
export const ODDS = (p: number): string => (p >= .62 ? 'น่าจะได้' : p >= .42 ? 'ครึ่ง ๆ' : p >= .2 ? 'ยาก' : 'แทบไม่มีทาง');
/** ดูจากของในมือ: ปืน หรืออาวุธที่ตีแรง */
export const armed = (it: Item | undefined): { gun: boolean; arm: boolean } => { const d = it && def(it.t); return { gun: !!d?.gun && d.gun.noise > 12, arm: (d?.melee?.dmg ?? 0) >= 33 }; };

// ───────── แลกของหน้าค่าย ─────────
/** [ให้เขา, ได้กลับมา] เลขที่สามคือจำนวนครั้งที่ใช้ได้ เช่น ลิตรในแกลลอน */
export type Swap = [[string, number], [string, number, number?]];
const SWAPS: readonly Swap[] = [
  [['cannedfish', 2], ['ammo9', 8]], [['noodle', 5], ['ammo9', 6]], [['rice', 2], ['shell', 5]], [['cannedfish', 3], ['gascan', 1, 10]], [['liquor', 1], ['shell', 4]], [['water', 2], ['ammo9', 6]], [['bandage', 3], ['ammo9', 8]], [['para', 1], ['shell', 3]],
  [['ammo9', 12], ['antibio', 1]], [['grillpork', 2], ['ammo308', 4]], [['energy', 3], ['cracker', 4]], [['egg', 4], ['ammo9', 5]], [['rice', 3], ['gascan', 1, 14]], [['shell', 6], ['cannedfish', 4]],
];
for (const [a, b] of SWAPS) { T(a[0]); T(b[0]); }
/** ของแลกของวันนี้ สามอย่าง เมืองเดียวกันวันเดียวกันได้เหมือนกันทุกเครื่อง */
export function swaps(seed: number, day: number): Swap[] { const r = new Rng(hash(seed ^ Math.imul(day + 5, 40503))); return r.shuffle([...SWAPS]).slice(0, 3); }
/** ค่าคุ้มครองที่จ่ายหน้าประตูได้: อย่างแรกที่มีพอ */
const FEE: readonly [string, number][] = [['cannedfish', 4], ['rice', 4], ['noodle', 9], ['ammo9', 20], ['cannedfruit', 4], ['grillpork', 3]];
for (const f of FEE) T(f[0]);
/** จ่ายครั้งหนึ่งอยู่ได้กี่ชั่วโมงเกม */
export const FEE_H = 48;
export const fee = (inv: readonly Item[]): readonly [string, number] => FEE.find(([i, n]) => pcs(inv, T(i)) >= n) ?? FEE[0];
const nx = (i: string, n: number): string => def(T(i)).n + (n > 1 ? ` ${n}` : '');
/** ปุ่มที่กดกับคนเฝ้าประตูได้ ใช้ร่วมกันทั้งหน้าจอและเซิร์ฟเวอร์ */
export function gangOps(s: GangS, seed: number, day: number, inv: readonly Item[]): FolkOp[] {
  const r: FolkOp[] = [], add = (op: string, n: string, ok = true, why = ''): void => { r.push({ op, n, ok, why, t: 0 }); }; if (s.a === GA.hate || s.a === GA.out) return r;
  swaps(seed, day).forEach(([a, b], i) => { if (s.sold >> i & 1) return; const h = pcs(inv, T(a[0])); add('swap' + i, `แลก${nx(b[0], b[2] ?? b[1])}${b[2] ? ' ลิตร' : ''} ด้วย${nx(a[0], a[1])}`, h >= a[1], `ต้องมี${nx(a[0], a[1])} มีอยู่ ${h}`); });
  r.sort((a, b) => +b.ok - +a.ok); if (s.a !== GA.paid) { const f = fee(inv); add('fee', `จ่ายค่าคุ้มครอง 2 วัน (${nx(f[0], f[1])})`, pcs(inv, T(f[0])) >= f[1], `ต้องมี${nx(f[0], f[1])}`); } add('talk', 'คุย'); return r;
}

// ───────── คำพูด ─────────
export const SAY = {
  halt: ['หยุดตรงนั้น! ทางนี้ต้องจ่ายค่าผ่าน', 'เฮ้ย จะรีบไปไหน วางของไว้ก่อน', 'หยุดก่อน! ถนนเส้นนี้มีเจ้าของ'],
  hurry: ['จะจ่ายหรือไม่จ่าย อย่าให้รอนาน', 'คิดนานไปแล้วนะ'],
  paid: ['พูดกันรู้เรื่องดี ไปได้', 'ขอบใจ วันนี้ไม่มีใครกวนแล้ว', 'แค่นี้ก็จบ ไปดี ๆ ล่ะ'],
  less: ['เออ ลดให้ก็ได้ แต่แค่ครั้งนี้', 'ใจแข็งดีนี่ เอาเท่านี้ก็พอ'],
  same: ['ไม่ลด ราคานี้แหละ', 'นี่ไม่ใช่ตลาดนัด จ่ายมา'],
  angry: ['กวนกันใช่ไหม! ให้อีกแป๊บเดียว', 'ต่อรองมากนัก จ่ายมาเดี๋ยวนี้!'],
  short: ['ของไม่ครบนี่… งั้นเอาเท่าที่เหลือ', 'หายไปไหนครึ่งหนึ่ง เอาที่มีมาก็แล้วกัน'],
  back: ['ใจเย็น ๆ วันนี้ไม่คุ้ม ไปกันเถอะ', 'เออ ๆ ไปก็ได้ ไม่ต้องยกปืน'],
  fight: ['งั้นก็เจ็บตัวหน่อย!', 'จัดการมัน!', 'อยากลองดีใช่ไหม!'],
  run: ['มันหนี! อย่าให้ไปได้', 'กลับมานี่!'],
  drop: ['ปล่อยมันไป', 'ไว้เจอกันใหม่', 'เสียเวลา กลับดีกว่า'],
  none: ['ตัวเปล่าแบบนี้จะเอาอะไร ไปเถอะ', 'ไม่มีอะไรเลยเหรอ… ไป ๆ'],
  yield: ['ยอมแล้ว! เอาของไปเลย', 'พอแล้ว วางอาวุธแล้ว!'],
  flee: ['ไม่ไหวแล้ว ถอย!', 'หนีก่อน!'],
  rob: ['เอาของไปแค่นี้พอ ไปกัน', 'เตือนแล้วไม่ฟัง ขอไปนะ'],
  raid: ['คนในฐานออกมาคุยกันหน่อย!', 'ได้ยินว่ามีของเยอะ แบ่งกันบ้าง'],
  loot: ['ขนเร็ว ๆ!', 'หยิบที่กินได้ก่อน', 'เอาลังนั้นด้วย'],
  gone: ['ได้ของแล้ว ไป!', 'พอแล้ว กลับค่าย'],
  gate: ['หยุดหน้ารั้วนั่นแหละ จะแลกของก็พูดมา', 'อย่าเข้ามาข้างใน มีอะไรคุยกันตรงนี้'],
  out: ['ใครให้เข้ามา ออกไป!', 'ข้างในไม่ใช่ที่เดินเล่น ออกไปเดี๋ยวนี้'],
  last: ['เตือนแล้วไม่ฟัง!', 'บอกให้ออกไป!'],
  stay: ['อย่าเข้ามาใกล้! ไม่งั้นยิง', 'หยุดตรงนั้น ถอยไปเลย!'],
  swap: ['ได้ แลกกัน', 'ของดีนี่ ตกลง', 'ถือว่าพอกัน'],
  fee: ['ตกลง สองวันนี้ไม่มีใครไปยุ่งกับพวกเอ็ง', 'รับไว้แล้ว เจอกันบนถนนก็โบกมือให้'],
  talk: ['ข้างนอกก็อดเหมือนกันหมด อยู่ที่ใครมือไวกว่า', 'เมื่อก่อนพวกเราก็เลื่อยไม้อยู่ที่นี่แหละ', 'เสบียงหมดเมื่อไหร่ก็ต้องออกถนน ไม่ได้อยากทำหรอก', 'ถ้าเห็นฝูงมันมาทางนี้ ตะโกนบอกกันด้วย', 'หัวหน้าบอกว่าไม่ฆ่าใครถ้าไม่จำเป็น'],
  zed: ['ข้างหลัง!', 'พวกมันมาแล้ว!', 'กันมันไว้!'],
} as const;
