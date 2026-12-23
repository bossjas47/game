/** ประชากรนอกเมือง: ซอมบี้ สัตว์ และจุดทิ้งเสบียงในพื้นที่ที่เพิ่มขึ้นมารอบเมือง
 *  ตัวเมืองเดิมใช้จำนวนและวิธีสุ่มเดิมทุกอย่าง (zeds.populate, beasts.populate) จึงหนาแน่นเท่าเดิม */
import { CORE, CX, FL, MAP } from '../shared/const';
import { YARD, inCore } from '../shared/outer';
import { PLANS, isHome } from '../shared/plans';
import { idx, inMap, type Building, type World } from '../shared/world';
import { placeOf } from '../shared/zombies';
import type { Game } from './game';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
/** ซอมบี้นอกเมืองต่อซอมบี้ในเมืองหนึ่งตัว: เล่นคนเดียวระดับปกติได้ 160 ต่อ 230 */
export const WILD = 160 / 230;
export type Zone = 'army' | 'village' | 'port' | 'factory' | 'road' | 'forest' | 'farm';
type Rect = [x0: number, z0: number, x1: number, z1: number];
/** แต่ละเขต: น้ำหนัก ส่วนที่อยู่ในอาคาร ชนิดซอมบี้กลางแจ้ง และกรอบที่ใช้สุ่มจุด (กรอบล้ำออกไปได้ zoneOf คัดอีกชั้น) */
const ZONES: Record<Zone, { n: number; ins: number; k: string; at: Rect[] }> = {
  army: { n: 44, ins: .55, k: 'army', at: [[396, 14, 504, 148]] }, village: { n: 32, ins: .5, k: 'house', at: [[148, 390, 352, 476]] }, port: { n: 28, ins: .5, k: 'port', at: [[340, 390, 456, 505]] }, factory: { n: 14, ins: .6, k: 'factory', at: [[288, 22, 388, 126]] },
  road: { n: 18, ins: .15, k: 'street', at: [[3, 3, MAP - 3, MAP - 3]] }, forest: { n: 12, ins: .3, k: 'forest', at: [[6, 6, CX, 262]] }, farm: { n: 12, ins: .5, k: 'field', at: [[8, 262, CX, 505], [130, 6, 286, 126], [446, 212, 505, 388]] },
};
const ALL = Object.keys(ZONES) as Zone[], SUM = ALL.reduce((s, k) => s + ZONES[k].n, 0);
/** จุดนี้อยู่เขตไหน ว่าง = ในเมืองเดิม หรือแถวโรงเลื่อยเก่าที่มีคนอยู่ ซอมบี้ไม่เกิดที่นั่น */
export function zoneOf(w: World, x: number, z: number): Zone | '' {
  if (inCore(x, z) || !inMap(Math.floor(x), Math.floor(z)) || (x < YARD.x1 + 12 && z < YARD.z1 + 12)) return ''; const r = Math.floor(z), a = w.river.a[r], b = a + w.river.w[r];
  if (x >= 390 && z < 152) return 'army'; if (x >= 286 && x < 390 && z < 130) return 'factory'; if (z >= 390 && z < 476 && x >= 146 && x < a) return 'village'; if (z >= 390 && x >= b && x < 456) return 'port';
  return w.floor[idx(Math.floor(x), r)] === FL.asphalt ? 'road' : x < CX && z < 262 ? 'forest' : 'farm';
}
/** อาคารนอกเมืองแยกตามเขต */
function blocks(w: World): Map<string, Building[]> { const m = new Map<string, Building[]>(); for (const b of w.buildings.slice(w.core.b, w.lands[0]?.b)) { const k = zoneOf(w, b.x + b.w / 2, b.z + b.d / 2), l = m.get(k); if (l) l.push(b); else m.set(k, [b]); } return m; }
/** วางหนึ่งตัวในเขตนี้ ห่างผู้เล่นอย่างน้อย far เมตร ให้ bs มาด้วยคือวางในอาคารได้ */
function put(g: Game, k: Zone, far: number, bs: Building[] = []): boolean {
  const { w, zeds: q } = g, Z = ZONES[k], add = (x: number, z: number, n: string): boolean => { q.add(q.pickKind(n), x + .5, z + .5); return true; }, tot = bs.reduce((s, b) => s + (PLANS[b.kind]?.zomb ?? 1), 0);
  if (tot && R() < Z.ins) for (let t = 0; t < 40; t++) { let s = R() * tot, b = bs[0]; for (const o of bs) if ((s -= PLANS[o.kind]?.zomb ?? 1) < 0) { b = o; break; } const x = Math.floor(rnd(b.x, b.x + b.w)), z = Math.floor(rnd(b.z, b.z + b.d)); if (q.open(x, z) && q.safe(x, z, far)) return add(x, z, placeOf(b.kind)); }
  for (let t = 0; t < 600; t++) { const [x0, z0, x1, z1] = Z.at[Math.floor(R() * Z.at.length)], x = Math.floor(rnd(x0, x1)), z = Math.floor(rnd(z0, z1)); if (zoneOf(w, x, z) === k && !w.bld[idx(x, z)] && q.open(x, z) && q.safe(x, z, far)) return add(x, z, Z.k); } return false;
}
/** ซอมบี้นอกเมืองชุดแรก n ตัว ตอนเริ่มห้องใหม่หรือห้องเก่าเพิ่งขยายแผนที่ */
export function fill(g: Game, n: number, far = 24): void { const bs = blocks(g.w); for (const k of ALL) for (let i = Math.round(n * ZONES[k].n / SUM); i > 0; i--) put(g, k, far, bs.get(k)); }
/** เติมตัวที่ตายไปทีละน้อยไกลสายตาผู้เล่น นับในเมืองกับแต่ละเขตแยกกัน ล้างเมืองจนเกลี้ยงแล้วนอกเมืองจึงไม่แน่นขึ้น */
export function refill(g: Game): void {
  const { w, zeds: q } = g, up = Math.min(1.5, 1 + .06 * g.day), n: Record<string, number> = {}; let town = 0, wild = 0; for (const z of q.list) if (inCore(z.x, z.z)) town++; else { const k = zoneOf(w, z.x, z.z); n[k] = (n[k] ?? 0) + 1; wild++; }
  const lack = q.town() * up - town; if (lack > 0) q.spawnFar(Math.min(14, Math.ceil(lack * .25)));
  const all = q.town() * WILD * up, need = ALL.map(k => Math.max(0, all * ZONES[k].n / SUM - (n[k] ?? 0))), tot = need.reduce((a, b) => a + b, 0); for (let i = Math.min(10, Math.ceil(Math.min(tot, all - wild) * .25)); i > 0; i--) { let s = R() * tot; put(g, ALL[Math.max(0, need.findIndex(v => (s -= v) < 0))], 60); }
}
const DOG = 0, CAT = 1, HEN = 2, ROOSTER = 3, DUCK = 4, BUFFALO = 5;
/** สัตว์นอกเมืองไม่เกิน 45 ตัว: ไก่กับแมวตามบ้าน หมาในหมู่บ้าน ควายกับเป็ดในนา เลขสัตว์มีไบต์เดียว (ทั้งห้อง 120 ตัว) เหลือไว้สิบตัวเสมอ */
export function animals(g: Game): void {
  const { w, beasts: q } = g, max = Math.min(q.list.length + 45, 110), add = (k: number, p: [number, number] | null): void => { if (p && q.list.length < max) q.add(k, p[0], p[1]); };
  const yard = (b: Building): [number, number] | null => { for (let t = 0; t < 30; t++) { const x = rnd(b.x - 4, b.x + b.w + 4), z = rnd(b.z - 4, b.z + b.d + 4); if (g.zeds.open(Math.floor(x), Math.floor(z)) && !w.indoor(x, z) && w.floor[idx(Math.floor(x), Math.floor(z))] !== FL.asphalt) return [x, z]; } return null; };
  const out = w.buildings.slice(w.core.b, w.lands[0]?.b).sort(() => R() - .5), homes = out.filter(b => isHome(b.kind)), vill = out.filter(b => zoneOf(w, b.x, b.z) === 'village');
  for (const b of homes.slice(0, 6)) { add(ROOSTER, yard(b)); add(HEN, yard(b)); add(HEN, yard(b)); } for (const b of [...homes.slice(6, 9), ...out.filter(b => b.kind === 'fisher').slice(0, 1)]) add(CAT, yard(b)); for (const b of [...vill.slice(0, 4), ...out.filter(b => b.kind === 'eatery').slice(0, 1)]) add(DOG, yard(b));
  const pad: [number, number][] = [], herd: [number, number][] = []; for (let z = 6; z < MAP - 6; z += 2) for (let x = 6; x < MAP - 6; x += 2) if (!inCore(x, z) && [idx(x, z), idx(x + 2, z), idx(x, z + 2)].every(i => w.floor[i] === FL.paddy && !w.block[i])) pad.push([x + .5, z + .5]);
  for (let t = 0; t < 200 && herd.length < 5 && pad.length; t++) { const p = pad[Math.floor(R() * pad.length)]; if (herd.some(o => Math.hypot(o[0] - p[0], o[1] - p[1]) < 24)) continue; if (herd.push(p) < 4) { add(BUFFALO, p); if (R() < .6) add(BUFFALO, [p[0] + 1.6, p[1] + 1.2]); } else for (let n = 0; n < 4; n++) add(DUCK, [p[0] + rnd(-1.5, 1.5), p[1] + rnd(-1.5, 1.5)]); }
}
/** จุดสุ่มสำหรับกล่องเสบียง: ในเมืองกรอบเดิม หรือบนถนนนอกเมือง */
export function dropAt(w: World, wild: boolean): [number, number] {
  if (wild) for (let t = 0; t < 400; t++) { const x = Math.floor(rnd(4, MAP - 4)), z = Math.floor(rnd(4, MAP - 4)); if (w.floor[idx(x, z)] === FL.asphalt && zoneOf(w, x, z)) return [x, z]; } return [CX + Math.floor(rnd(30, 215)), CX + Math.floor(rnd(24, 230))];
}
/** กรอบเมืองเดิมสำหรับการสุ่มที่เคยใช้ขนาดแผนที่ */
export const inTown = (lo: number, hi: number): number => CX + rnd(lo, CORE - hi);
