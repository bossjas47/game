/** รถพุ่มพวง: ราคา ของที่ขนมา ของที่อยากได้ และของสั่ง ใช้กติกาชุดเดียวกันทั้งเซิร์ฟเวอร์และหน้าจอ */
import { clamp } from './const';
import { ITEMS, T, def, freshness, maxC, type Item } from './items';
import type { Eq, PubP } from './net';
import type { Rng } from './rng';

/** เลขรถในข้อความเครือข่าย (รถในเมืองไม่เกิน 232 เรือ 233–240) และเลขคนขับ (ผู้เล่น 1–7 คนในเรื่องจาก 100 โจร 200–207) */
export const TRUCK = 241, DRIVER = 180, CASH = T('baht');
/** คนขับรถ */
export const SELLER: PubP = { id: DRIVER, name: 'น้าโก๋', prof: 0, look: { skin: 2, hair: 0, style: 0 }, head: 0, body: 0, bag: 0, on: true, dead: false, kills: 0 };
/** ไม่อยู่ กำลังเข้ามา จอดขาย กำลังออกไป */
export const SH = { away: 0, come: 1, open: 2, go: 3 } as const;
/** ของสั่ง: d มัดจำที่จ่ายแล้ว v ราคาเต็ม ok = มากับรถแล้ว */
export interface OrderS { t: number; p: number; n: string; d: number; v: number; ok: boolean }
export interface ShopS {
  st: number; x: number; z: number; /** ชั่วโมงเกมที่จะออกรถ */ to: number; /** ชั่วโมงเกมที่จะมาอีก รู้หลังรถออกไปแล้ว */ next: number; /** ปิดผ้าใบหลบซอมบี้ */ shut: boolean; /** ปิดเพลงแล้ว */ mute: boolean;
  /** ตัวคูณราคาขาย แพงขึ้นถ้าเคยโดนทำร้าย */ k: number; /** เงินที่เหลือไว้รับซื้อของ */ cash: number; /** ของบนรถ [ชนิด, จำนวน] */ l: [number, number][]; /** วันนี้อยากได้ [ชนิด, รับอีกกี่ชิ้น] */ w: [number, number][]; o: OrderS[];
}
export const NO_SHOP: ShopS = { st: 0, x: 0, z: 0, to: 0, next: 0, shut: false, mute: false, k: 1, cash: 0, l: [], w: [], o: [] };
/** อยู่ใกล้รถเท่านี้ (เมตร) ถึงซื้อขายได้ */
export const SHOP_R = 6;

// ───────── ราคา ─────────
/** ราคากลางของของเดิม (บาท) ของใหม่ใส่ไว้ในช่อง val ของไอเท็มเอง */
const VAL: Record<string, number> = {
  noodle: 8, cannedfish: 25, cannedfruit: 40, chips: 12, cracker_s: 20, choco: 18, rice: 35, egg: 7, pork: 60, fish: 45, morning: 12, chili: 4, corn: 10, pumpkin: 40, banana: 5, mango: 14, coconut: 25, fishsauce: 35, ricecook: 30, friedrice: 75, noodlesoup: 60, tomyum: 85, omelet: 35, grillpork: 75, grillfish: 75, grillcorn: 20, stirveg: 45, chicken: 80, grillchicken: 120, dogfood: 30, duckm: 95, grillduck: 140,
  water: 10, soda: 15, energy: 18, coffee: 20, liquor: 130, rag: 3, dirtyrag: 1, bandage: 20, betadine: 60, para: 25, antibio: 130, firstaid: 380, inhaler: 25, serum: 2500, splint: 45, suture: 160, ors: 10, coldmed: 45, saline: 150, mask: 20,
  saw: 140, screwdriver: 60, flashlight: 120, battery: 20, lighter: 20, pot: 130, pan: 150, rod: 150, torch: 40, tape: 40, gascan: 380, hammer: 120, wrench: 130, crowbar: 200, generator: 4500, gunkit: 260, carbatt: 1200, tire: 700, walkie: 900,
  knife: 60, cleaver: 110, machete: 180, sickle: 90, axe: 280, hoe: 190, shovel: 200, pestle: 60, bat: 220, stick: 15, nailbat: 60, spear: 90, sword: 1800, pistol: 2800, shotgun: 3800, rifle: 5200, slingshot: 90, ammo9: 12, shell: 22, ammo308: 30, molotov: 120, cracker: 15,
  plank: 18, bamboo: 12, nails: 1, scrap: 20, rope: 35, wire: 45, stone: 1, elec: 60, bottle: 3, s_morning: 3, s_chili: 4, s_corn: 4, s_pumpkin: 6, plasticbag: 2, yam: 90, schoolbag: 180, hikingbag: 700, helmet: 280, hardhat: 120, jacket: 240, vest: 1400, takrut: 500, pakaoma: 70, raincoat: 90, furn_s: 20, furn_m: 45, furn_l: 90,
};
/** ไม่มีราคากำหนดไว้: คิดจากหมวด [ราคาตั้งต้น, บาทต่อกิโล] */
const BY: Record<string, [number, number]> = { food: [10, 45], drink: [10, 30], med: [35, 60], tool: [60, 35], mat: [3, 18], wear: [50, 45], seed: [4, 0], ammo: [10, 200], weapon: [60, 60], gun: [1500, 600], quest: [0, 0] };
export const priceOf = (t: number): number => { const d = def(t), b = BY[d.cat] ?? BY.mat; return d.val ?? VAL[d.id] ?? Math.max(1, Math.round(b[0] + b[1] * d.w)); };
/** ราคาที่เราจ่ายต่อชิ้น k = ตัวคูณของรถรอบนี้ */
export const buyAt = (t: number, k: number): number => Math.max(1, Math.ceil(priceOf(t) * 1.2 * k));
/** สภาพของชิ้นนี้ 0–1: ความทนหรือจำนวนที่เหลือ ความสด ฝีมือทำอาหาร และคราบในปืน */
export function quality(it: Item, hour: number): number {
  const d = def(it.t), m = maxC(d), f = freshness(it, hour); if (d.spoil && f <= 0) return 0;
  return (m ? .2 + .8 * clamp((it.c ?? m) / m, 0, 1) : 1) * (d.spoil ? .4 + .6 * f : 1) * (d.eat && !d.uses && it.c ? clamp(it.c, .5, 1.5) : 1) * (1 - (it.d ?? 0) * .4) * (it.j ? .8 : 1);
}
/** เขารับซื้อครึ่งราคากลาง ของที่อยากได้วันนี้ให้สองเท่า (ยังต่ำกว่าราคาที่เขาขาย จึงซื้อมาขายคืนไม่ได้กำไร) */
const HALF = .5;
/** ขาย n ชิ้นได้กี่บาท want = เขายังอยากได้อีกกี่ชิ้น */
export const sellFor = (it: Item, n: number, hour: number, want = 0): number => { const w = Math.min(n, want); return Math.floor(priceOf(it.t) * HALF * quality(it, hour) * (n + w) + 1e-6); };
/** ทำไมขายชิ้นนี้ไม่ได้ ('' = ขายได้) */
export function sellWhy(it: Item, hour: number, eq?: Eq): string {
  const d = def(it.t); if (it.t === CASH) return 'นี่เงิน'; if (d.cat === 'quest') return 'ของสำคัญ เก็บไว้เถอะ'; if (eq && (it.u === eq.main || it.u === eq.head || it.u === eq.body || it.u === eq.bag)) return 'ถืออยู่หรือสวมอยู่'; if (d.spoil && freshness(it, hour) <= 0) return 'เน่าแล้ว ไม่รับ';
  return sellFor(it, it.n, hour) < 1 ? 'ไม่มีราคา' : '';
}

// ───────── ของบนรถ ─────────
type Row = [string, number, number];
const FOOD: Row[] = [['rice', 2, 6], ['noodle', 6, 15], ['cannedfish', 3, 10], ['egg', 6, 20], ['morning', 3, 8], ['chili', 5, 15], ['corn', 3, 8], ['pumpkin', 1, 3], ['banana', 5, 12], ['mango', 3, 8], ['coconut', 2, 5], ['fishsauce', 1, 4], ['pork', 2, 5], ['fish', 2, 5], ['cannedfruit', 2, 5], ['chips', 3, 8], ['cracker_s', 2, 5], ['choco', 3, 8], ['soda', 3, 10], ['water', 2, 6], ['coffee', 2, 6], ['energy', 2, 6], ['dogfood', 1, 3]];
const POOL: [number, Row[]][] = [
  [6, FOOD], [2, [['s_morning', 8, 20], ['s_chili', 6, 15], ['s_corn', 6, 15], ['s_pumpkin', 4, 10]]],
  [3, [['nails', 30, 90], ['rope', 2, 6], ['wire', 2, 5], ['tape', 1, 4], ['battery', 3, 8], ['plank', 4, 10], ['rag', 5, 12], ['gascan', 1, 2], ['lighter', 2, 5]]],
  [2, [['knife', 1, 3], ['hammer', 1, 2], ['saw', 1, 2], ['screwdriver', 1, 2], ['wrench', 1, 2], ['rod', 1, 2], ['pot', 1, 2], ['pan', 1, 2], ['flashlight', 1, 2], ['hoe', 1, 2], ['shovel', 1, 2], ['sickle', 1, 2], ['machete', 1, 1]]],
  [1, [['lifevest', 1, 2], ['tentkit', 1, 1], ['binocs', 1, 1], ['alarmclk', 1, 3], ['cutter', 1, 1], ['exting', 1, 2], ['stretcher', 1, 1], ['guitar', 1, 1], ['bolt', 8, 16], ['tmap', 1, 1], ['bicycle', 1, 1], ['pushcart', 1, 1]]],
  [2, [['bandage', 3, 8], ['para', 1, 3], ['betadine', 1, 2], ['ors', 3, 10], ['coldmed', 1, 3], ['inhaler', 1, 3], ['mask', 2, 5], ['splint', 1, 3]]],
  [1, [['pakaoma', 1, 3], ['raincoat', 1, 3], ['jacket', 1, 1], ['helmet', 1, 1], ['yam', 1, 2], ['schoolbag', 1, 1], ['hardhat', 1, 2]]],
  [1, [['antibio', 1, 2], ['suture', 1, 2], ['saline', 1, 2], ['tire', 1, 2], ['gunkit', 1, 1], ['walkie', 1, 2], ['hikingbag', 1, 1], ['ammo9', 10, 30], ['shell', 6, 16], ['slingshot', 1, 1], ['firstaid', 1, 1]]],
];
/** สั่งล่วงหน้าได้ มัดจำครึ่งหนึ่ง มากับรถรอบหน้า */
export const CATALOG = ['serum', 'firstaid', 'antibio', 'walkie', 'generator', 'carbatt', 'tire', 'gascan', 'hikingbag', 'vest', 'gunkit', 'takrut', 'bicycle', 'pushcart', 'lifevest', 'tentkit', 'binocs', 'crossbow', 'bolt', 'drone'].map(T);
export const deposit = (v: number): number => Math.ceil(v / 2);
/** หนึ่งคนสั่งค้างไว้ได้กี่อย่าง */
export const ORDERS = 2;
/** ของที่ชาวเมืองหาหรือทำเองได้ ใช้สุ่มว่าวันนี้อยากได้อะไร */
const WANT: Row[] = [['morning', 5, 10], ['chili', 8, 16], ['corn', 5, 10], ['pumpkin', 2, 4], ['egg', 6, 14], ['fish', 3, 6], ['grillfish', 2, 5], ['grillcorn', 4, 8], ['friedrice', 2, 4], ['stirveg', 2, 5], ['omelet', 2, 5], ['mango', 5, 10], ['banana', 8, 16], ['coconut', 3, 6], ['chicken', 2, 4], ['grillchicken', 1, 3], ['scrap', 6, 12], ['elec', 3, 6], ['wire', 3, 6], ['bamboo', 5, 10], ['bottle', 8, 16], ['rope', 3, 6]];
/** ของที่ต้องไปหาเอง ไม่มีขายบนรถ แต่เขารับซื้อ */
const FOUND = new Set(['dynamite', 'nvg', 'zcloak']);
/** ของใหม่ที่ใส่ราคาไว้ในไอเท็มเองก็มีสิทธิ์มากับรถด้วย (ผักใหม่ ของแต่งบ้าน พลุ …) */
const extra = (): Row[] => ITEMS.filter((d, t) => d.val !== undefined && t !== CASH && d.cat !== 'quest' && !VAL[d.id] && !FOUND.has(d.id)).map(d => [d.id, 1, d.val! > 400 ? 1 : d.st ? Math.min(d.st, d.val! < 30 ? 8 : 3) : 2]);
/** จัดของขึ้นรถหนึ่งรอบ: 16–20 รายการ และของที่อยากได้ 2–3 อย่าง */
export function loadUp(r: Rng): { l: [number, number][]; w: [number, number][] } {
  const l: [number, number][] = [], add = (q: Row): void => { const t = T(q[0]); if (!l.some(o => o[0] === t)) l.push([t, r.int(q[1], q[2])]); };
  for (const [n, rows] of POOL) for (const q of r.shuffle([...rows]).slice(0, n + (n > 1 && n < 6 && r.chance(.3) ? 1 : 0))) add(q); for (const q of r.shuffle(extra()).slice(0, 2)) add(q);
  const w = r.shuffle(WANT.filter(q => !l.some(o => o[0] === T(q[0])))).slice(0, r.int(2, 3)).map((q): [number, number] => [T(q[0]), r.int(q[1], q[2])]); return { l: l.slice(0, 20), w };
}
/** เวลาที่จะมารอบแรก: วันที่ 2 ตอนสาย เมืองที่เล่นมานานแล้วมาพรุ่งนี้ */
export const firstVisit = (h: number, r: number): number => Math.max(24, Math.ceil((h + 2) / 24) * 24) + 8.8 + r * 4;
/** รอบถัดไป: เว้นหนึ่งวัน เวลาไม่ซ้ำเดิม */
export const nextVisit = (h: number, r: number, gap = 2): number => (Math.floor(h / 24) + gap) * 24 + 8.8 + r * 5;
export const baht = (n: number): string => `${Math.floor(n).toLocaleString('en-US')} บาท`;
