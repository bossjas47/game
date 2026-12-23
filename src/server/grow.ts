/** ห้องที่เล่นค้างไว้ก่อนแผนที่ขยาย แปลงครั้งเดียวตอนโหลด แล้วเติมของที่เซฟเก่าไม่เคยมี
 *  รุ่นแรก (ไม่มีช่อง map) ใช้พิกัดของเมือง 256×256 เมตร ซึ่งตอนนี้อยู่กลางแผ่นเดิม 512×512 ต้องเลื่อนพิกัดทุกค่า
 *  รุ่นที่สอง (map = 512) พิกัดเดิมใช้ได้เลย เพราะแผนที่โตไปทางตะวันออกกับใต้ เปลี่ยนแค่เลขช่องและเลขขอบที่คิดจากความกว้างแผนที่
 *  เลขอาคาร ไฟ รถ และวัตถุของตัวเมืองตรงกันทุกชิ้น (w.core) สิ่งที่อ้างด้วยเลขจึงใช้ต่อได้เลย: os conts questAt lit gone plan */
import { CORE, CX, OLD, OPEN, PLAYER_R, TAU } from '../shared/const';
import { OBJS, VEHS, footprint } from '../shared/defs';
import { Rng, hash } from '../shared/rng';
import { idx, inMap, type Obj, type World } from '../shared/world';
import { LAND, WILD, animals, fill, stray, wilds } from './spread';
import type { Game } from './game';

interface XZ { x: number; z: number }
type Spot = [number, number] | null;
/** ทุกช่องของเซฟที่เป็นตำแหน่ง ถ้าเพิ่มช่องใหม่ที่เป็นตำแหน่งไม่ต้องแก้ที่นี่ เพราะเซฟใหม่ใช้พิกัดใหม่อยู่แล้ว */
interface Old {
  map?: number; lands?: number; home?: { f?: number[]; r?: number[]; p?: number[] }; pls: (XZ & { home?: Spot; back?: Spot })[]; items: XZ[]; corpses: XZ[]; vehs: XZ[]; added: XZ[]; beasts: (XZ & { hx: number; hz: number; wx: number; wz: number })[]; zeds: [kind: number, x: number, z: number, ...rest: unknown[]][];
  edges: [e: number, ...rest: unknown[]][]; edgeHp: [e: number, hp: number][]; story?: { marks?: [kind: number, x: number, z: number, i: number][] }; folk?: { call?: XZ | null; bx?: number; bz?: number; men?: XZ[] };
}

/** ข้อความที่ตัวละครเดิมทุกคนได้อ่านครั้งเดียว */
export const NEWS = 'แผนที่กว้างขึ้นอีกแล้ว ถนนลงใต้ไปถึงทะเล มีเรือแล่นไปสามเกาะ รอบตัวจังหวัดมีเหมืองหิน ถ้ำ ทุ่งนา และสนามบินร้าง';
/** เซฟแบบเก่าไม่มีขนาดแผนที่กำกับ */
export const isOld = (s: string): boolean => !s.includes('"map":');
/** เซฟจากแผนที่ 512×512 */
export const isMid = (s: string): boolean => s.startsWith(`{"map":${OLD},`);
/** เลขช่องและเลขขอบของแผนที่กว้าง 512 ช่อง → แผนที่ใหม่ */
export const midCell = (i: number): number => idx(i % OLD, Math.floor(i / OLD));
export const midEdge = (e: number): number => midCell(e >> 1) * 2 + (e & 1);
/** รหัสขอบของเมืองกว้าง 256 ช่อง → รหัสขอบบนแผนที่ใหม่ */
export const oldEdge = (e: number): number => { const i = e >> 1; return idx(i % CORE + CX, Math.floor(i / CORE) + CX) * 2 + (e & 1); };

/** แปลงเซฟเก่า คืน true ถ้าเป็นรุ่นแรกที่ยังไม่เคยมีของรอบนอก เซฟที่ใช้พิกัดใหม่อยู่แล้วไม่แตะเลย */
export function grow(d: Old): boolean {
  if (d.map === OLD) { for (const l of [d.edges, d.edgeHp]) for (const q of l) q[0] = midEdge(q[0]); const h = d.home; if (h) for (const [l, f] of [[h.f, midCell], [h.r, midCell], [h.p, midEdge]] as const) if (Array.isArray(l)) for (let i = 0; i + 1 < l.length; i += 2) l[i] = f(l[i]); return false; }
  if (d.map) return false;
  const mv = (o: XZ): void => { o.x += CX; o.z += CX; }, at = (q?: Spot): void => { if (q) { q[0] += CX; q[1] += CX; } };
  for (const p of d.pls) { mv(p); at(p.home); at(p.back); } for (const l of [d.items, d.corpses, d.vehs, d.added]) l.forEach(mv);
  for (const b of d.beasts) { mv(b); b.hx += CX; b.hz += CX; b.wx += CX; b.wz += CX; } for (const l of [d.zeds, d.story?.marks ?? []]) for (const q of l) { q[1] += CX; q[2] += CX; }
  for (const q of d.edges) q[0] = oldEdge(q[0]); for (const q of d.edgeHp) q[0] = oldEdge(q[0]);
  const f = d.folk; if (!f) return true; if (f.call) mv(f.call); if ((f.bx ?? -1) >= 0) { f.bx! += CX; f.bz! += CX; } // −1 = ยังไม่มีฐาน
  for (const m of f.men ?? []) if (m.x > 1 || m.z > 1) mv(m); return true; // 0 หรือ 1 = ยังไม่เคยออกมาในเมือง
}

/** ของที่มากับพื้นที่ใหม่ (ไม่ใช่ของที่ผู้เล่นสร้าง) เลขเริ่มที่ lo: 20000 รอบเมืองเดิม 30000 แผ่นดินฝั่งตะวันออกและใต้ */
const fresh = (o: Obj, lo: number): boolean => o.id >= lo && o.id < 100000;
/** ถ้ามีของรอบนอกชิ้นใหม่ทับจุดนี้ คืนจุดว่างใกล้ที่สุด เลือกในอาคารเดียวกันก่อน แล้วค่อยที่ที่เอื้อมถึงกัน */
export function clearSpot(w: World, x: number, z: number, lo = 20000): [number, number] | null {
  let hit = false; w.near(x, z, 1.2, o => { if (fresh(o, lo) && OBJS[o.t].solid && w.objDist(o, x, z) < PLAYER_R) hit = true; }); if (!hit) return null;
  for (const lv of [2, 1, 0]) for (let r = .5; r < 12; r += .5) for (let k = 0; k < 16; k++) {
    const a = k / 16 * TAU, nx = x + Math.sin(a) * r, nz = z + Math.cos(a) * r; if (!inMap(Math.floor(nx), Math.floor(nz)) || w.block[idx(Math.floor(nx), Math.floor(nz))] || (lv && !w.reach(x, z, nx, nz)) || (lv > 1 && w.indoor(nx, nz) !== w.indoor(x, z))) continue;
    const q = w.move(nx, nz, 0, 0, PLAYER_R); if (Math.hypot(q[0] - nx, q[1] - nz) < .02) return q;
  }
  return null;
}
/** ของที่อยู่มาก่อนต้องไม่โดนของใหม่ทับ: คนขยับออกมายืนที่ว่าง ส่วนรถที่จอดไว้กับของที่สร้างไว้ให้เอาของใหม่ออก */
export function unstick(g: Game, men: XZ[] = [], lo = 20000): void {
  const { w } = g, who: XZ[] = [...[...g.pls.values()].filter(q => !q.up), ...men]; for (const p of who) { const q = clearSpot(w, p.x, p.z, lo); if (q) [p.x, p.z] = q; }
  const cut = (x: number, z: number): void => { for (const id of [...(inMap(x, z) ? w.at[idx(x, z)] ?? [] : [])]) if (fresh(w.objs.get(id)!, lo)) g.delObj(id); };
  for (const o of [...g.added.values()]) if (OBJS[o.t].solid) { const [a, b] = footprint(OBJS[o.t], o.r); for (let z = o.z; z < o.z + b; z++) for (let x = o.x; x < o.x + a; x++) cut(x, z); }
  for (const v of g.vehs.values()) for (let z = Math.floor(v.z) - 3; z <= v.z + 3; z++) for (let x = Math.floor(v.x) - 3; x <= v.x + 3; x++) if (g.vehDist(v, x + .5, z + .5) < .5) cut(x, z);
}

/** เติมสิ่งที่ห้องใหม่มีให้พื้นที่รอบนอก: รถ ไฟในห้อง ซอมบี้ และสัตว์ สุ่มแบบเดียวกับตอนเริ่มเมือง พลาดตรงไหนก็ยังเล่นห้องเดิมต่อได้ */
export function settle(g: Game, d: Old): void {
  g.dirty = true; g.news = new Set(g.pls.keys()); try {
    unstick(g, (d.folk?.men ?? []).filter(m => m.x > 1 || m.z > 1)); // ก่อนเติมรถรอบนอก เพราะดูเฉพาะรถที่จอดอยู่เดิม
    const { w } = g, q = w.lands[0]; stock(g, w.core, q, 0x6d617);
    fill(g, Math.round(g.zeds.town(crowd(g)) * WILD)); animals(g);
  } catch (e) { console.error('เติมพื้นที่รอบนอกไม่ครบ', e); }
}
/** ผืนที่เปิดเพิ่มหลังบันทึกครั้งล่าสุด (from = เปิดไว้แล้วกี่ผืน) */
export function open(g: Game, from: number): void {
  if (from >= OPEN) return; g.dirty = true; g.news = new Set(g.pls.keys()); try {
    unstick(g, [], 30000); const { w } = g; for (let k = from; k < OPEN; k++) { stock(g, w.lands[k], w.lands[k + 1], 0x6d617 + k + 1); wilds(g, k, Math.round(g.zeds.town(crowd(g)) * LAND[k])); stray(g, k); }
  } catch (e) { console.error('เติมพื้นที่ใหม่ไม่ครบ', e); }
}
const crowd = (g: Game): number => Math.max(1, [...g.pls.values()].filter(p => !p.dead).length);
/** รถและไฟในห้องของช่วง a ถึง b */
function stock(g: Game, a: { v: number; l: number }, b: { v: number; l: number } | undefined, salt: number): void {
    const { w } = g, r = new Rng(hash(g.seed ^ salt));
    w.vehs.slice(a.v, b?.v).forEach((v, i) => { const q = VEHS[v.k]; let id = a.v + i + 1; while (g.vehs.has(id)) id = id % 255 + 1; g.vehs.set(id, { id, k: v.k, c: v.c, x: v.x, z: v.z, a: v.a, hp: Math.round(q.hp * r.range(.45, 1)), fuel: r.range(.08, .5) * q.tank, key: r.chance(.5), seats: q.seats.map(() => 0), fl: 0, bat: Math.round(r.chance(.3) ? r.range(0, 11) : r.range(30, 100)), flat: r.chance(.14), v: 0, steer: 0, budget: 0, noise: 0, smoke: 0 }); });
    w.lamps.forEach((l, i) => { if (i >= a.l && i < (b?.l ?? 1e9) && l.kind === 'room' && r.chance(.3)) g.lit.add(i); });
}
