/** บ้านของเรา: ของที่ย้ายและยกกลับบ้านได้ ชั้นการวาง พื้น หลังคา สี และป้ายเขียนเอง (ใช้ร่วมกันทั้งเซิร์ฟเวอร์และหน้าจอ) */
import { E, FL, MAP } from './const';
import { OBJS, OT, footprint } from './defs';
import { TOOL_N, count } from './inv';
import { T, def, hasTool, type Item } from './items';
import { BUILDS, type Build } from './recipes';
import type { Actor, Op, State } from './state';
import { idx, inMap, type Obj, type World } from './world';

// ───────── ของที่ย้ายได้ ─────────
/** น้ำหนัก (กก.) ของที่ย้ายด้วยมือได้ ไม่มีในตาราง = ติดอยู่กับที่ */
const KG: Record<string, number> = {
  bed1: 18, bed2: 30, wardrobe: 28, drawer: 12, sofa: 24, tv: 9, table2: 14, table1: 6, stool: 2, desk: 16, fridge: 30, counter: 20, stove: 10, tub: 22, washer: 26, plant: 4, fan: 3, altar: 14, shelf: 13, cooler: 30, cashier: 14, crate: 9, boxes: 5, sacks: 20,
  rack: 8, pcdesk: 14, bchair: 20, vending: 90, noodlecart: 40, locker: 20, gunrack: 26, filecab: 14, hbed: 22, medcab: 5, bench: 11, sdesk: 6, board: 10, reception: 26, toolcab: 22, workbench: 26, tires: 8, lumber: 60, barrel: 9, hshelf: 24, gen: 40, stall: 18, cart: 16,
  jar: 26, trash: 2, bike: 12, hay: 18, scare: 3, watertank: 60, umbrella: 10, cone: 1, barrier: 9, spikes: 7, canline: 1, pcrate: 9, mat: 1, torchstand: 3, rug: 4, baseflag: 4, spot: 12, tower: 200, tent: 9, sandbag: 40, hishelf: 14,
  hammock: 4, bamset: 12, books: 14, frame: 1, curtain: 1, wshelf: 3, pots: 5, lights: 2, flamp: 4, rug2: 4, rug3: 2, lantern: 1, chime: 1, aqua: 12, nboard: 3, chick: 5, mailbox: 4, arch: 22, mysign: 4, hpost: 12, cushion: 2, clock: 1,
  speaker: 12, goal: 14, kickoff: 1, dryrack: 7, crock: 14, batbox: 14, solar: 14,
};
/** ย้ายที่ได้ แต่ยกติดตัวไปไม่ได้ (ของที่ตากหรือหมักอยู่ และไฟในแบต ไปด้วยกับของชิ้นนั้น) */
const STAY = new Set(['gen', 'baseflag', 'spot', 'tower', 'sandbag', 'dryrack', 'crock', 'batbox', 'solar']);
export const heavy = (t: number): number => KG[OBJS[t].id] ?? 0;
/** ของทึบที่ยกไม่ได้และไม่มีเลือดของตัวเอง แต่ผู้เล่นตั้งหรือปลูกขวางทางได้ */
const STURDY: Record<string, number> = { coop: 140, well: 400, papayat: 120, limet: 140, banana: 120 };
/** พลังของชิ้นนี้ เครื่องเรือนของเมืองที่ถูกย้ายไปขวางทางก็ทุบพังได้ ยิ่งหนักยิ่งทน */
export const tough = (t: number): number => OBJS[t].hp ?? (heavy(t) ? 40 + heavy(t) * 5 : STURDY[OBJS[t].id] ?? 0);
/** ของชิ้นนี้กลายเป็นของถือชนิดไหน ('' = ยกไปไม่ได้) */
export const liftAs = (t: number): string => { const k = heavy(t); return !k || k > 30 || STAY.has(OBJS[t].id) ? '' : k <= 5 ? 'furn_s' : k <= 14 ? 'furn_m' : 'furn_l'; };
/** ชื่อของในกระเป๋า เครื่องเรือนที่ยกมาใช้ชื่อของมันเอง */
export const nameOf = (i: Pick<Item, 't' | 'o'>): string => (i.o ? OBJS[i.o[0]]?.n : undefined) ?? def(i.t).n;

// ───────── ชั้นของการวาง ─────────
/** 0 ปูกับพื้น 1 ตั้งพื้น 2 แขวนผนัง 3 แขวนเหนือหัว ของต่างชั้นอยู่ช่องเดียวกันได้ */
const LAY: Record<string, number> = { rug: 0, rug2: 0, rug3: 0, frame: 2, curtain: 2, wshelf: 2, nboard: 2, clock: 2, lights: 3, lantern: 3, chime: 3 };
export const layerOf = (t: number): number => LAY[OBJS[t].id] ?? 1;
/** ของชิ้นที่กำลังย้าย ไม่นับว่าขวางตัวเอง */
export const HOLD = { id: 0 };
/** มีของในชั้นเดียวกันอยู่ในช่องนี้แล้ว (ของแขวนผนังแขวนได้ด้านละชิ้น) */
export function taken(w: World, i: number, t: number, r: number): boolean {
  const l = layerOf(t); for (const id of w.at[i] ?? []) { if (id === HOLD.id) continue; const o = w.objs.get(id); if (o && layerOf(o.t) === l && (l !== 2 || ((o.r ^ r) & 3) === 0)) return true; } return false;
}
/** ขอบที่อยู่ข้างหลังของที่หันทิศ r (0 เหนือ 1 ตะวันออก 2 ใต้ 3 ตะวันตก) */
export const backEdge = (x: number, z: number, r: number): number => ((r &= 3), r === 0 ? idx(x, z) * 2 : r === 1 ? idx(x + 1, z) * 2 + 1 : r === 2 ? idx(x, z + 1) * 2 : idx(x, z) * 2 + 1);
const HANGS = new Set<number>([E.wall, E.pwall]), VEIL = new Set<number>([E.wall, E.pwall, E.window, E.pwin, E.glass]);
/** กติกาที่ใช้กับของทุกชิ้นเพิ่มจากการก่อสร้างปกติ: ผนังผ่ากลางของชิ้นใหญ่ ของแขวนต้องมีที่แขวน */
export function layWhy(w: World, t: number, x: number, z: number, r: number): string {
  const d = OBJS[t], l = layerOf(t), [fw, fd] = footprint(d, r);
  if (l === 2) { const k = w.getK(backEdge(x, z, r)); return (d.id === 'curtain' ? VEIL : HANGS).has(k) ? '' : d.id === 'curtain' ? 'ต้องแขวนที่หน้าต่างหรือผนัง หมุนให้หลังชนผนัง' : 'ต้องแขวนกับผนัง หมุนให้หลังชนผนัง'; }
  if ((d.id === 'lantern' || d.id === 'chime') && !w.indoor(x, z)) return 'ต้องแขวนใต้หลังคา';
  if (l !== 3) for (let q = z; q < z + fd; q++) for (let c = x; c < x + fw; c++) { const i = idx(c, q); if ((c > x && w.kW[i] && w.kW[i] !== E.opening) || (q > z && w.kN[i] && w.kN[i] !== E.opening)) return 'มีผนังผ่ากลาง'; }
  return '';
}
/** สิ่งก่อสร้างสมมติ ใช้ตรวจที่วางของที่ย้ายหรือยกมา ด้วยกติกาเดียวกับของที่สร้างใหม่ (โอ่งย้ายเข้าบ้านได้ แต่ฝนไม่ลง) */
export const asBuild = (t: number): Build => { const id = OBJS[t].id; return { id: id === 'gen' || id === 'tower' || id === 'solar' ? id : 'mv', n: OBJS[t].n, d: '', time: 0, need: [], on: 'obj', out: id, cat: id === 'solar' ? 'farm' : 'furn', ic: 'rot' }; };

// ───────── พื้นและหลังคา ─────────
/** สีหลังคาตามชนิด: 1 สังกะสี 2 กระเบื้อง 3 จาก */
export const ROOF_N = ['', 'สังกะสี', 'กระเบื้อง', 'จาก'];
/** เลขอาคารสมมติของใต้หลังคาที่ผู้เล่นมุงเอง (อาคารจริงมีไม่เกิน 250) */
export const OWN = 253;
export const MAX_OBJ = 1500, MAX_TILE = 3000, MAX_NOTE = 48, NOTE_LEN = 24;
/** ห่างเสาหรือผนังได้กี่ช่อง */
const SPAN = 3, ROOM_MAX = 120;
/** out ของงานปูพื้นมุงหลังคา: f = พื้น r = หลังคา ตามด้วยชนิด (f-1 = คืนพื้นเดิม, r0 = รื้อหลังคา) */
export const tileOf = (b: Build): { roof: boolean; k: number } => ({ roof: b.out[0] === 'r', k: +b.out.slice(1) });
const TALL = 2.3;
const holds = (k: number): boolean => k === E.wall || k === E.window || k === E.door || k === E.pwall || k === E.pdoor || k === E.pwin || k === E.glass || k === E.shutter || k === E.opening;
/** หลังคาช่องนี้มีผนังหรือเสาเรือนค้ำอยู่ใกล้พอไหม */
export function propped(w: World, x: number, z: number): boolean {
  const P = OT('hpost'); for (let q = z - SPAN; q <= z + SPAN + 1; q++) for (let c = x - SPAN; c <= x + SPAN + 1; c++) { if (!inMap(c, q)) continue; const i = idx(c, q); if ((c <= x + SPAN && holds(w.kN[i])) || (q <= z + SPAN && holds(w.kW[i]))) return true; if (c <= x + SPAN && q <= z + SPAN) for (const id of w.at[i] ?? []) if (w.objs.get(id)?.t === P) return true; } return false;
}
/** ช่องทั้งหมดในห้องที่ล้อมด้วยผนังรอบด้าน ไม่ใช่ห้องปิดหรือใหญ่เกินไป = null */
export function roomAt(w: World, x: number, z: number): number[] | null {
  const seen = new Set([idx(x, z)]), out = [idx(x, z)], shut = (k: number): boolean => k !== E.none && k !== E.lowfence && k !== E.rail;
  for (let n = 0; n < out.length; n++) { const i = out[n], c = i % MAP, q = (i / MAP) | 0; for (const [a, b, k] of [[c - 1, q, w.kW[i]], [c + 1, q, inMap(c + 1, q) ? w.kW[idx(c + 1, q)] : 1], [c, q - 1, w.kN[i]], [c, q + 1, inMap(c, q + 1) ? w.kN[idx(c, q + 1)] : 1]]) { if (shut(k)) continue; if (!inMap(a, b)) return null; const j = idx(a, b); if (seen.has(j)) continue; seen.add(j); out.push(j); if (out.length > ROOM_MAX) return null; } }
  return out;
}
/** ช่องที่จะปูหรือมุงเมื่อชี้ที่ (x,z) ด้วยขนาด n (1–3 = จัตุรัส, 0 = เต็มห้อง) */
export function tilesFor(w: World, b: Build, x: number, z: number, n: number): { l: number[]; why: string } {
  const { roof, k } = tileOf(b); if (!inMap(x, z)) return { l: [], why: 'นอกแผนที่' }; let all: number[] = [];
  if (n) { const o = (n - 1) >> 1; for (let q = z - o; q < z - o + n; q++) for (let c = x - o; c < x - o + n; c++) if (inMap(c, q)) all.push(idx(c, q)); } else { const r = roomAt(w, x, z); if (!r) return { l: [], why: 'ต้องเป็นห้องที่มีผนังล้อมครบ' }; all = r; }
  let why = ''; const ok = all.filter(i => {
    const no = (t: string): boolean => { why ||= t; return false; }, f = w.floor[i];
    if (roof) { if (!k) return w.roof[i] > 0 || no('ไม่มีหลังคาให้รื้อ'); if (w.roof[i] === k) return no('มุงแล้ว'); if (w.bld[i]) return no('ตรงนี้มีหลังคาอยู่แล้ว'); for (const id of w.at[i] ?? []) if (OBJS[w.objs.get(id)!.t].h > TALL + .4 && OBJS[w.objs.get(id)!.t].id !== 'hpost') return no('มีของสูงขวางอยู่'); return propped(w, i % MAP, (i / MAP) | 0) || no('ไกลผนังเกินไป ตั้งเสาเรือนช่วยค้ำ'); }
    if (k < 0) return w.under.has(i) || no('ไม่ใช่พื้นที่เราปู'); if (f === k) return no('ปูแล้ว'); if (f === FL.water || f === FL.paddy) return no('ปูบนน้ำไม่ได้'); for (const id of w.at[i] ?? []) if (OBJS[w.objs.get(id)!.t].id === 'plot') return no('มีแปลงผักอยู่'); return true;
  });
  return { l: ok, why: ok.length ? '' : why || 'ไม่มีช่องให้ทำ' };
}
/** ขนาดแปรงปูพื้นตามปุ่มเปลี่ยนขนาด 0 = เต็มห้อง */
export const BRUSH = [1, 2, 3, 0];
/** ตรวจที่ เครื่องมือ และวัสดุของงานปูพื้นมุงหลังคา คืนช่องที่ทำได้จริง วัสดุไม่ครบทุกช่องก็ทำเท่าที่มี */
export function tileWhy(s: State, me: Actor, b: Build, x: number, z: number, r: number, px: number, pz: number): { l: number[]; why: string } {
  const no = (why: string): { l: number[]; why: string } => ({ l: [], why }), w = s.w; if (Math.hypot(x + .5 - px, z + .5 - pz) > 4) return no('ไกลเกินไป'); if (!s.opt.free) for (const t of b.tools ?? []) if (!hasTool(me.inv, t)) return no('ต้องมี' + TOOL_N[t]);
  const q = tilesFor(w, b, x, z, BRUSH[r & 3]); if (q.why) return q; let max = tileOf(b).k > 0 ? MAX_TILE - w.roofs - w.under.size : q.l.length; if (max <= 0) return no('พื้นกับหลังคาในเมืองนี้เต็มแล้ว รื้อที่ไม่ใช้ก่อน');
  if (!s.opt.free) for (const [i, n] of b.need) max = Math.min(max, Math.floor(count(me.inv, i) / n)); if (max <= 0) return no('วัสดุไม่พอ');
  return { l: q.l.length > max ? q.l.sort((a, c) => far(a, x, z) - far(c, x, z)).slice(0, max) : q.l, why: '' };
}
const far = (i: number, x: number, z: number): number => (i % MAP - x) ** 2 + (((i / MAP) | 0) - z) ** 2;
export function setFloor(w: World, i: number, k: number): void { const u = w.under.get(i); if (k < 0) { if (u !== undefined) { w.floor[i] = u; w.under.delete(i); } } else { if (u === undefined) w.under.set(i, w.floor[i]); w.floor[i] = k; if (w.under.get(i) === k) w.under.delete(i); } w.rev++; }
export function setRoof(w: World, i: number, k: number): void { if (!w.roof[i] !== !k) w.roofs += k ? 1 : -1; w.roof[i] = k; w.rev++; }

// ───────── สีและข้อความ ─────────
export const COLORS: [string, number][] = [['ขาวนวล', 0xf0ead8], ['เหลืองครีม', 0xe6cf8c], ['ส้มอิฐ', 0xc4754c], ['ชมพูกลีบบัว', 0xdba0a4], ['แดงเลือดหมู', 0x8c3a34], ['เขียวอ่อน', 0x9cc6a4], ['เขียวใบตอง', 0x557c4c], ['ฟ้า', 0x86b2cc], ['น้ำเงินคราม', 0x3c5884], ['เทา', 0x868a8c]];
const MINE = new Set<number>([E.pwall, E.pdoor, E.pwin, E.lowfence]);
/** ขอบที่ผู้เล่นสร้างเอง */
export const isMine = (k: number): boolean => MINE.has(k);
/** สิ่งที่จะโดนทาเมื่อชี้ที่ขอบนี้: ผนังไม้ของเรา (ทั้งแนวหรือแผ่นเดียว) หรืออาคารทั้งหลัง (ด้านที่ยืนอยู่) */
export function paintAt(w: World, e: number, px: number, pz: number, one: boolean): { e?: number[]; b?: number; inn?: boolean; why: string } {
  if (!(e >= 0) || (e >> 1) >= w.floor.length) return { why: 'ไกลเกินไป' }; const [mx, mz] = w.edgeMid(e), k = w.getK(e), i = e >> 1, j = e & 1 ? i - 1 : i - MAP; if (Math.hypot(mx - px, mz - pz) > 2.7) return { why: 'ไกลเกินไป' };
  if (MINE.has(k)) { if (one) return { e: [e], why: '' }; const out = [e], seen = new Set(out); for (let n = 0; n < out.length && out.length < 80; n++) { const q = out[n], c = (q >> 1) % MAP, d = ((q >> 1) / MAP) | 0, ends: [number, number][] = q & 1 ? [[c, d], [c, d + 1]] : [[c, d], [c + 1, d]]; for (const [a, b] of ends) for (const [x, z, west] of [[a, b, 0], [a - 1, b, 0], [a, b, 1], [a, b - 1, 1]]) { if (!inMap(x, z)) continue; const f = idx(x, z) * 2 + west; if (!seen.has(f) && MINE.has(w.getK(f))) { seen.add(f); out.push(f); } } } return { e: out, why: '' }; }
  const b = w.bld[i] || (j >= 0 ? w.bld[j] : 0); if (!k || !b || k === E.none) return { why: 'แตะผนังที่จะทา' }; const inn = inMap(Math.floor(px), Math.floor(pz)) && w.bld[idx(Math.floor(px), Math.floor(pz))] === b; return { b: b - 1, inn, why: '' };
}
/** ป้ายที่เขียนข้อความเองได้ */
export const WRITES = new Set(['mysign', 'nboard']);

// ───────── ปุ่มบนของ ─────────
const op = (o: string, n: string, t = 0): Op => ({ op: o, n, t, ok: true, why: '' });
/** เติมปุ่มย้าย ยก และเขียนป้าย ไว้ก่อนปุ่มรื้อ */
export function homeOps(s: State, me: Actor, o: Obj, r: Op[]): Op[] {
  void s; void me; const d = OBJS[o.t], k = heavy(o.t); if (!k) return r; const add: Op[] = []; if (WRITES.has(d.id)) r.unshift(op('note', d.id === 'nboard' ? 'เขียนกระดาน' : 'เขียนป้าย')); add.push(op('mv', 'ย้าย' + d.n)); if (liftAs(o.t)) add.push(op('lift', d.jar ? `ยก${d.n}ไปด้วย (เทน้ำทิ้ง)` : `ยก${d.n}ไปด้วย`, .8 + k * .05));
  const i = r.findIndex(q => q.op === 'dis'); if (i < 0) { r.push(...add); if (o.id >= 100000 && BUILDS.some(b => b.on === 'obj' && b.out === d.id) && d.id !== 'gen') r.push(op('dis', 'รื้อ' + d.n, 1.5)); } else r.splice(i, 0, ...add); return r;
}
/** เวลาที่ใช้ย้ายของ ตามน้ำหนัก */
export const moveTime = (t: number, fit: number): number => Math.min(3, .5 + heavy(t) * .035) / (1 + fit * .06);

// ───────── ข้อความระหว่างเซิร์ฟเวอร์กับหน้าจอ ─────────
export interface HomeS { /** พื้น: ช่อง, ชนิด, … */ f: number[]; /** หลังคา: ช่อง, ชนิด, … */ r: number[]; /** ผนังไม้ที่ทาสี: ขอบ, สี, … */ p: number[]; /** อาคารที่ทาสี: อาคาร, สีนอก + 1, สีใน + 1, … */ b: number[]; /** ป้าย */ t: [number, string][] }
export type HomeMsg = { k: 'home'; s: HomeS } | { k: 'tile'; f?: number[]; r?: number[] } | { k: 'paint'; /** ผนังไม้ */ e?: number[]; /** สี ไม่มี = ล้างสี */ c?: number; /** อาคาร กับสีนอกและสีใน (นับจาก 1, 0 = สีเดิม) */ b?: number; o?: number; i?: number } | { k: 'note'; id: number; t: string } | { k: 'objm'; o: number[] };
/** สิ่งที่หน้าจอต้องวาดใหม่ */
export interface Redraw { tiles: number[]; at: [number, number][]; edges: number[]; blds: number[] }
/** ใช้ข้อความกับโลก (หน้าจอและผู้เล่นจำลองใช้ชุดเดียวกัน) */
export function applyHome(w: World, m: HomeMsg): Redraw {
  const R: Redraw = { tiles: [], at: [], edges: [], blds: [] }, fl = (a: number[] = []): void => { for (let i = 0; i < a.length; i += 2) { setFloor(w, a[i], a[i + 1]); R.tiles.push(a[i]); } }, rf = (a: number[] = []): void => { for (let i = 0; i < a.length; i += 2) { setRoof(w, a[i], a[i + 1]); R.tiles.push(a[i]); } };
  switch (m.k) {
    case 'home': fl(m.s.f); rf(m.s.r); for (let i = 0; i < m.s.p.length; i += 2) { w.paint.set(m.s.p[i], m.s.p[i + 1]); R.edges.push(m.s.p[i]); } for (let i = 0; i < m.s.b.length; i += 3) { tint(w, m.s.b[i], m.s.b[i + 1], m.s.b[i + 2]); R.blds.push(m.s.b[i]); } for (const [id, t] of m.s.t) { w.notes.set(id, t); const o = w.objs.get(id); if (o) R.at.push([o.x, o.z]); } break;
    case 'tile': fl(m.f); rf(m.r); break;
    case 'paint': if (m.e) for (const e of m.e) { if (m.c === undefined || !COLORS[m.c]) w.paint.delete(e); else w.paint.set(e, m.c); R.edges.push(e); } else if (m.b !== undefined) { tint(w, m.b, m.o ?? 0, m.i ?? 0); R.blds.push(m.b); } break;
    case 'note': { if (m.t) w.notes.set(m.id, m.t); else w.notes.delete(m.id); const o = w.objs.get(m.id); if (o) R.at.push([o.x, o.z]); break; }
    case 'objm': { const [id, t, x, z, r, v] = m.o, o = w.removeObj(id); if (o) R.at.push([o.x, o.z]); w.addObj({ ...(o ?? { id, t, v }), id, t, x, z, r, v }); R.at.push([x, z]); break; }
  }
  return R;
}
/** ทาสีอาคาร: o สีผนังนอก i สีผนังใน นับจาก 1 (0 = สีเดิม) */
export function tint(w: World, b: number, o: number, i: number): void { const B = w.buildings[b]; if (!B) return; const c = w.tints.get(b); if (!c) w.tints.set(b, [o, i, B.color, B.inner]); else { c[0] = o; c[1] = i; } const q = w.tints.get(b)!; B.color = o ? COLORS[o - 1][1] : q[2]; B.inner = i ? COLORS[i - 1][1] : q[3]; }

/** รายการของที่สร้างแบบปูเป็นช่อง */
export const TILES: readonly Build[] = BUILDS.filter(b => b.on === 'tile');
export const isFurn = (i: Item): boolean => i.o !== undefined && !!OBJS[i.o[0]];
export const FURN = ['furn_s', 'furn_m', 'furn_l'];
export const furnItem = (o: Pick<Obj, 't' | 'v'>, u: number, st?: number): Item | null => { const a = liftAs(o.t); return a ? { u, t: T(a), n: 1, o: st === undefined ? [o.t, o.v] : [o.t, o.v, st] } : null; };
