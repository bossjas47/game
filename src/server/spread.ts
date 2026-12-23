/** ประชากรนอกเมือง: ซอมบี้ สัตว์ และจุดทิ้งเสบียงในพื้นที่ที่เพิ่มขึ้นมารอบเมือง (แผ่นเดิม 512×512) และในแผ่นดินใหม่ทางตะวันออกกับใต้
 *  ตัวเมืองเดิมใช้จำนวนและวิธีสุ่มเดิมทุกอย่าง (zeds.populate, beasts.populate) จึงหนาแน่นเท่าเดิม */
import { CORE, CX, FL, MAP, OLD, OPEN, shut } from '../shared/const';
import { YARD, inCore } from '../shared/outer';
import { PLANS, isHome } from '../shared/plans';
import { idx, inMap, type Building, type World } from '../shared/world';
import { isGhost, placeOf } from '../shared/zombies';
import type { Game } from './game';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
/** ซอมบี้นอกเมืองต่อซอมบี้ในเมืองหนึ่งตัว: เล่นคนเดียวระดับปกติได้ 160 ต่อ 230 */
export const WILD = 160 / 230;
export type Zone = 'army' | 'village' | 'port' | 'factory' | 'road' | 'forest' | 'farm';
type Rect = [x0: number, z0: number, x1: number, z1: number];
/** แต่ละเขต: น้ำหนัก ส่วนที่อยู่ในอาคาร ชนิดซอมบี้กลางแจ้ง และกรอบที่ใช้สุ่มจุด (กรอบล้ำออกไปได้ zoneOf คัดอีกชั้น) */
const ZONES: Record<Zone, { n: number; ins: number; k: string; at: Rect[] }> = {
  army: { n: 44, ins: .55, k: 'army', at: [[396, 14, 504, 148]] }, village: { n: 32, ins: .5, k: 'house', at: [[148, 390, 352, 476]] }, port: { n: 28, ins: .5, k: 'port', at: [[340, 390, 456, 505]] }, factory: { n: 14, ins: .6, k: 'factory', at: [[288, 22, 388, 126]] },
  road: { n: 18, ins: .15, k: 'street', at: [[3, 3, OLD - 3, OLD - 3]] }, forest: { n: 12, ins: .3, k: 'forest', at: [[6, 6, CX, 262]] }, farm: { n: 12, ins: .5, k: 'field', at: [[8, 262, CX, 505], [130, 6, 286, 126], [446, 212, 505, 388]] },
};
const ALL = Object.keys(ZONES) as Zone[], SUM = ALL.reduce((s, k) => s + ZONES[k].n, 0);
/** จุดนี้อยู่เขตไหนของแผ่นเดิม ว่าง = ในเมืองเดิม แผ่นดินใหม่ หรือแถวโรงเลื่อยเก่าที่มีคนอยู่ ซอมบี้ไม่เกิดที่นั่น */
export function zoneOf(w: World, x: number, z: number): Zone | '' {
  if (inCore(x, z) || x < 0 || z < 0 || x >= OLD || z >= OLD || (x < YARD.x1 + 12 && z < YARD.z1 + 12)) return ''; const r = Math.floor(z), a = w.river.a[r], b = a + w.river.w[r];
  if (x >= 390 && z < 152) return 'army'; if (x >= 286 && x < 390 && z < 130) return 'factory'; if (z >= 390 && z < 476 && x >= 146 && x < a) return 'village'; if (z >= 390 && x >= b && x < 456) return 'port';
  return w.floor[idx(Math.floor(x), r)] === FL.asphalt ? 'road' : x < CX && z < 262 ? 'forest' : 'farm';
}
/** อาคารนอกเมืองแยกตามเขต */
function blocks(w: World): Map<string, Building[]> { const m = new Map<string, Building[]>(); for (const b of w.buildings.slice(w.core.b, w.lands[0].b)) { const k = zoneOf(w, b.x + b.w / 2, b.z + b.d / 2), l = m.get(k); if (l) l.push(b); else m.set(k, [b]); } return m; }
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
  const { w, zeds: q } = g, up = Math.min(1.5, 1 + .06 * g.day), n: Record<string, number> = {}, far = LAND.map(() => 0); let town = 0, wild = 0; for (const z of q.list) if (z.hd) continue; else if (inCore(z.x, z.z)) town++; else if (landOf(z.x, z.z) >= 0) far[landOf(z.x, z.z)]++; else { const k = zoneOf(w, z.x, z.z); n[k] = (n[k] ?? 0) + 1; wild++; }
  const ok = (k: string): number => g.turf?.left(k) ?? 1, lack = q.town() * up * ok('town') - town; if (lack > 0) q.spawnFar(Math.min(14, Math.ceil(lack * .25)));
  const all = q.town() * WILD * up, need = ALL.map(k => Math.max(0, all * ZONES[k].n / SUM * ok(k) - (n[k] ?? 0))), tot = need.reduce((a, b) => a + b, 0); for (let i = Math.min(10, Math.ceil(Math.min(tot, all - wild) * .25)); i > 0; i--) { let s = R() * tot; put(g, ALL[Math.max(0, need.findIndex(v => (s -= v) < 0))], 60); }
  for (let k = 0; k < OPEN; k++) { const miss = q.town() * LAND[k] * Math.min(1.3, up) * ok('l' + k) - far[k]; if (miss > 0) wilds(g, k, Math.min(14, Math.ceil(miss * .2)), 60, true); }
}
const DOG = 0, CAT = 1, HEN = 2, ROOSTER = 3, DUCK = 4, BUFFALO = 5;
/** สัตว์นอกเมืองไม่เกิน 45 ตัว: ไก่กับแมวตามบ้าน หมาในหมู่บ้าน ควายกับเป็ดในนา เลขสัตว์มีไบต์เดียว (ทั้งห้อง 120 ตัว) เหลือไว้สิบตัวเสมอ */
export function animals(g: Game): void {
  const { w, beasts: q } = g, max = Math.min(q.list.length + 45, 110), add = (k: number, p: [number, number] | null): void => { if (p && q.list.length < max) q.add(k, p[0], p[1]); };
  const yard = (b: Building): [number, number] | null => { for (let t = 0; t < 30; t++) { const x = rnd(b.x - 4, b.x + b.w + 4), z = rnd(b.z - 4, b.z + b.d + 4); if (g.zeds.open(Math.floor(x), Math.floor(z)) && !w.indoor(x, z) && w.floor[idx(Math.floor(x), Math.floor(z))] !== FL.asphalt) return [x, z]; } return null; };
  const out = w.buildings.slice(w.core.b, w.lands[0].b).sort(() => R() - .5), homes = out.filter(b => isHome(b.kind)), vill = out.filter(b => zoneOf(w, b.x, b.z) === 'village');
  for (const b of homes.slice(0, 6)) { add(ROOSTER, yard(b)); add(HEN, yard(b)); add(HEN, yard(b)); } for (const b of [...homes.slice(6, 9), ...out.filter(b => b.kind === 'fisher').slice(0, 1)]) add(CAT, yard(b)); for (const b of [...vill.slice(0, 4), ...out.filter(b => b.kind === 'eatery').slice(0, 1)]) add(DOG, yard(b));
  const pad: [number, number][] = [], herd: [number, number][] = []; for (let z = 6; z < OLD - 6; z += 2) for (let x = 6; x < OLD - 6; x += 2) if (!inCore(x, z) && [idx(x, z), idx(x + 2, z), idx(x, z + 2)].every(i => w.floor[i] === FL.paddy && !w.block[i])) pad.push([x + .5, z + .5]);
  for (let t = 0; t < 200 && herd.length < 5 && pad.length; t++) { const p = pad[Math.floor(R() * pad.length)]; if (herd.some(o => Math.hypot(o[0] - p[0], o[1] - p[1]) < 24)) continue; if (herd.push(p) < 4) { add(BUFFALO, p); if (R() < .6) add(BUFFALO, [p[0] + 1.6, p[1] + 1.2]); } else for (let n = 0; n < 4; n++) add(DUCK, [p[0] + rnd(-1.5, 1.5), p[1] + rnd(-1.5, 1.5)]); }
}
/** จุดสุ่มสำหรับกล่องเสบียง: ในเมืองกรอบเดิม หรือบนถนนนอกเมือง · by = คนที่อยู่แผ่นดินใหม่ ทิ้งให้บนถนนไม่ไกลจากคนนั้น */
export function dropAt(w: World, wild: boolean, by?: { x: number; z: number }): [number, number] {
  if (by) for (let t = 0; t < 200; t++) { const x = Math.floor(by.x + rnd(-170, 170)), z = Math.floor(by.z + rnd(-170, 170)); if (inMap(x, z) && !shut(x, z) && w.floor[idx(x, z)] === FL.asphalt) return [x, z]; }
  if (wild) for (let t = 0; t < 400; t++) { const x = Math.floor(rnd(4, OLD - 4)), z = Math.floor(rnd(4, OLD - 4)); if (w.floor[idx(x, z)] === FL.asphalt && zoneOf(w, x, z)) return [x, z]; } return [CX + Math.floor(rnd(30, 215)), CX + Math.floor(rnd(24, 230))];
}

// ───────── แผ่นดินใหม่ทางตะวันออกและใต้ ─────────
/** ซอมบี้ต่อซอมบี้ในเมืองเดิมหนึ่งตัว เรียงตามผืนใน lands.ts: ตัวจังหวัด (แน่นที่สุดในเกม) ชายทะเลและเกาะ เขาหินและทุ่ง */
export const LAND = [2.1, .5, .4];
const AT: Rect[][] = [[[516, 90, 1020, 378]], [[4, 516, 508, 744], [512, 642, 1020, 744], [150, 840, 302, 928]], [[516, 4, 1020, 86], [516, 382, 1020, 638]]];
/** จุดนี้อยู่ผืนไหน −1 = แผ่นเดิม */
export const landOf = (x: number, z: number): number => (x < OLD && z < OLD ? -1 : x >= OLD && z >= 88 && z < 380 ? 0 : x >= OLD && z < 640 ? 2 : 1);
/** จำนวนรวมของผืนที่เปิดแล้ว เมื่อในเมืองเดิมมี t ตัว */
export const beyond = (t: number): number => LAND.slice(0, OPEN).reduce((s, k) => s + Math.round(t * k), 0);
/** อาคารของแต่ละผืนกับน้ำหนักซอมบี้ข้างใน */
const memo = new WeakMap<World, { b: Building; n: number }[][]>();
const own = (w: World, k: number): { b: Building; n: number }[] => { let l = memo.get(w); if (!l) memo.set(w, l = w.lands.map((q, i) => w.buildings.slice(q.b, w.lands[i + 1]?.b).map(b => ({ b, n: PLANS[b.kind]?.zomb ?? 1 })).filter(q => q.n > 0))); return l[k] ?? []; };
/** วาง n ตัวในผืน k: ครึ่งหนึ่งในอาคาร ที่เหลือแถวหน้าอาคารที่คนเคยเยอะ และตามถนน out = ตัวที่มาแทนตัวที่ตาย อยู่ข้างนอกเท่านั้น บ้านที่ล้างแล้วจึงสะอาดไปตลอด */
export function wilds(g: Game, k: number, n: number, far = 24, out = false): void {
  const { w, zeds: q } = g, L = own(w, k), tot = L.reduce((s, o) => s + o.n, 0), pick = (): Building => { let s = R() * tot; for (const o of L) if ((s -= o.n) < 0) return o.b; return L[0].b; };
  for (let i = 0; i < n; i++) for (let t = 0; t < 60; t++) {
    const u = out ? .5 + R() * .5 : R(); if (tot && u < .5) { const b = pick(), x = Math.floor(rnd(b.x, b.x + b.w)), z = Math.floor(rnd(b.z, b.z + b.d)); if (w.bld[idx(x, z)] !== b.i || !q.open(x, z) || !q.safe(x, z, far)) continue; q.add(q.pickKind(placeOf(b.kind)), x + .5, z + .5); break; }
    let x: number, z: number; if (tot && u < .84) { const b = pick(); x = Math.floor(rnd(b.x - 13, b.x + b.w + 13)); z = Math.floor(rnd(b.z - 9, b.z + b.d + 15)); } else { const [x0, z0, x1, z1] = AT[k][Math.floor(R() * AT[k].length)]; x = Math.floor(rnd(x0, x1)); z = Math.floor(rnd(z0, z1)); }
    if (landOf(x, z) !== k || !q.open(x, z) || shut(x, z) || w.bld[idx(x, z)] || !q.safe(x, z, far)) continue; const f = w.floor[idx(x, z)], road = f === FL.asphalt || f === FL.sidewalk || f === FL.concrete || f === FL.cement; if (!road && R() < .7) continue; q.add(q.pickKind(road ? 'street' : 'field'), x + .5, z + .5); break;
  }
}
/** แบ่ง n ตัวให้แผ่นดินใหม่ตามส่วน คืนจำนวนที่เหลือของแผ่นเดิม */
export function share(g: Game, n: number, far: number): number { const S = 1 + WILD + LAND.slice(0, OPEN).reduce((a, b) => a + b, 0); let left = n; for (let k = 0; k < OPEN; k++) { const m = Math.round(n * LAND[k] / S); wilds(g, k, m, far); left -= m; } return left; }
/** จำนวนเปลี่ยนตามกติกาใหม่: ลดหรือเติมแยกทีละพื้นที่ (ในเมือง รอบเมือง และแผ่นดินใหม่แต่ละผืน) ไม่มีที่ไหนโล่งหรือแน่นอยู่ที่เดียว */
export function balance(g: Game): void {
  const q = g.zeds, t = q.town(), at = (z: { x: number; z: number }): number => (inCore(z.x, z.z) ? 0 : 2 + (landOf(z.x, z.z) < 0 ? -1 : landOf(z.x, z.z))), n = [0, 0, ...LAND.map(() => 0)]; for (const z of q.list) if (!z.sg && !z.hd && !isGhost(z.kind)) n[at(z)]++;
  for (let k = 0; k < 2 + OPEN; k++) { const want = Math.round(t * (k ? k > 1 ? LAND[k - 2] * (g.turf?.left('l' + (k - 2)) ?? 1) : WILD : g.turf?.left('town') ?? 1)), lack = want - n[k]; if (n[k] > want * 1.15) q.thin(-lack, z => at(z) === k); else if (n[k] < want * .8) { if (!k) q.downtown(lack, 45); else if (k === 1) fill(g, lack, 45); else wilds(g, k - 2, lack, 45); } }
}
/** สัตว์ของแต่ละผืน: [ชนิด, กี่ตัว] เลขสัตว์มีไบต์เดียว ทั้งห้องจึงไม่เกิน 150 ตัวรวมของเดิม */
const HERD: [number, number][][] = [[[DOG, 9], [CAT, 6], [HEN, 5]], [[DOG, 5], [CAT, 4], [HEN, 4]], [[DOG, 3], [HEN, 5], [ROOSTER, 2], [BUFFALO, 4], [DUCK, 5]]];
export function stray(g: Game, k: number): void {
  const { w, beasts: q } = g, L = own(w, k).map(o => o.b), homes = L.filter(b => isHome(b.kind)); if (!L.length) return;
  for (const [kind, n] of HERD[k]) for (let i = 0, t = 0; i < n && t < 200 && q.list.length < 150; t++) {
    let x: number, z: number; if (kind === BUFFALO || kind === DUCK) { const [x0, z0, x1, z1] = AT[k][Math.floor(R() * AT[k].length)]; x = rnd(x0, x1); z = rnd(z0, z1); if (w.floor[idx(Math.floor(x), Math.floor(z))] !== FL.paddy) continue; } else { const from = kind === DOG || !homes.length ? L : homes, b = from[Math.floor(R() * from.length)]; x = rnd(b.x - 5, b.x + b.w + 5); z = rnd(b.z - 3, b.z + b.d + 6); }
    const X = Math.floor(x), Z = Math.floor(z); if (!inMap(X, Z) || shut(X, Z) || w.block[idx(X, Z)] || w.floor[idx(X, Z)] === FL.water || w.indoor(x, z)) continue; if (q.add(kind, x, z)) i++;
  }
}
/** กรอบเมืองเดิมสำหรับการสุ่มที่เคยใช้ขนาดแผนที่ */
export const inTown = (lo: number, hi: number): number => CX + rnd(lo, CORE - hi);
