/** แผนที่เต็ม: วางตัวเมืองไว้กลาง แล้วต่อพื้นที่รอบนอก ต้องให้ผลเหมือนกันทุกเครื่อง ห้ามใช้ Math.random/เวลา/ตรีโกณ */
import { CORE, CX, E, ES, FL, MAP } from './const';
import { OBJS, OT, VEHS, footprint } from './defs';
import { Gen, finishRooms, rect, town, type Front, type Roads } from './gen';
import { PLANS } from './plans';
import { hash01 } from './rng';
import { World, idx, inMap, type Building, type VehSpawn } from './world';

export function generate(seed: number): World {
  const c = town(seed), w = new World();
  for (let z = 0; z < CORE; z++) for (let x = 0; x < CORE; x++) {
    const i = z * CORE + x, j = idx(x + CX, z + CX);
    w.floor[j] = c.floor[i]; w.kN[j] = c.kN[i]; w.kW[j] = c.kW[i]; w.sN[j] = c.sN[i]; w.sW[j] = c.sW[i]; w.bld[j] = c.bld[i]; w.room[j] = c.room[i];
  }
  const at = <T extends { x: number; z: number }>(o: T): T => ({ ...o, x: o.x + CX, z: o.z + CX });
  for (const o of c.objs.values()) w.addObj(at(o));
  w.buildings = c.buildings.map(at); w.rooms = c.rooms.map(q => ({ ...q, cx: q.cx + CX, cz: q.cz + CX })); w.lamps = c.lamps.map(at); w.vehs = c.vehs.map(at); w.places = c.places.map(at); w.spawn = at(c.spawn);
  w.marks = c.marks.map(q => [q[0] + CX, q[1] + CX, q[2], q[3], q[4]]); w.quest = { radio: c.quest.radio, helix: c.quest.helix + CX, heliz: c.quest.heliz + CX };
  w.core = { b: w.buildings.length, v: w.vehs.length, l: w.lamps.length };
  new Outer(w, c.road, seed).run(); finishRooms(w, MAP); return w;
}

/** ช่องนี้อยู่ในตัวเมืองเดิมไหม */
export const inCore = (x: number, z: number): boolean => x >= CX && z >= CX && x < CX + CORE && z < CX + CORE;
/** ลานโรงเลื่อยเก่าของกลุ่มโจร ไม่เอาของในเรื่องไปซ่อนในนั้น */
export const YARD = { x0: 20, z0: 22, x1: 58, z1: 68 };
export const inYard = (q: { x: number; z: number }): boolean => q.x >= YARD.x0 && q.z >= YARD.z0 && q.x < YARD.x1 && q.z < YARD.z1;
/** สีป้ายข้างทาง: เขียวบอกทาง น้ำเงินสถานที่ ไม้ และแดงห้ามเข้า */
const BOARD = [0x1f6a42, 0x2a5a9a, 0x6b4a2c, 0x8a2a20];
interface Way { v: boolean; p: number; w: number; a: number; b: number; f: number }

/** เลขวัตถุของพื้นที่รอบนอกเริ่มที่นี่ (ในเมืองไม่ถึงหมื่น ของที่ผู้เล่นสร้างเริ่มที่แสน) */
const FIRST = 20000;
class Outer extends Gen {
  private h1: number; private h2: number; private v2: number; private cx: number[]; private ways: Way[] = [];
  /** ขอบตะวันตกของแม่น้ำและความกว้าง ทุกแถวของแผนที่ */
  private bank: number[] = []; private wide: number[] = [];
  constructor(private W: World, road: Roads, private seed: number) {
    super(W, MAP, (seed ^ 0x3c6ef372) >>> 0, FIRST); this.h1 = road.h1 + CX; this.h2 = road.h2 + CX; this.v2 = road.v2 + CX; this.cx = road.cx; this.gw = 3;
    for (let z = CX; z < CX + CORE; z++) this.occ.fill(1, idx(CX, z), idx(CX + CORE, z));
  }
  private j(n: number): number { return this.r.int(-n, n); }
  private F(dir: number, line: number, a0: number, a1: number, depth = 20): Front { return { dir, line, a0, a1, depth, zone: 'house' }; }
  private name(x: number, z: number, n: string, k: string): void { this.W.places.push({ x, z, n, k }); }
  private lampAt(x: number, z: number, r: number, dx = 0, dz = 1.1): void { if (this.obj('lamp', x, z, r) > 0) this.W.lamps.push({ x: x + .5 + dx, z: z + .5 + dz, r: 10, c: 0xffc070, kind: 'street', b: 0, room: 0 }); }
  private veh(k: number, x: number, z: number, a = 0): void { this.W.vehs.push({ k, x, z, a, c: this.r.int(0, 7) }); }
  /** ของชิ้นยาวต้องไม่ทะลุผนังหรือรั้ว: ขอนไม้ในสนามเคยยื่นเข้าไปขวางประตูห้องในบ้าน */
  override obj(id: string, x: number, z: number, r = 0, v = this.r.int(0, 255), loot?: string): number {
    const { W } = this, [w, h] = footprint(OBJS[OT(id)], r); if (!inMap(x, z)) return -1; const b = W.bld[idx(x, z)];
    for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) { if (!inMap(i, j)) return -1; const c = idx(i, j); if (W.bld[c] !== b || (!b && ((i > x && W.kW[c]) || (j > z && W.kN[c])))) return -1; }
    return super.obj(id, x, z, r, v, loot);
  }
  /** วางอาคารตรงจุดที่กำหนด เว้นรอบ ๆ ไว้ไม่ให้มีของขวาง */
  private put(kind: string, x: number, z: number, front: number, pad = 1, floor = -1): Building {
    const p = PLANS[kind].rows, a = (p[0].length - 1) / 2, d = (p.length - 1) / 2, w = front & 1 ? d : a, h = front & 1 ? a : d;
    if (floor >= 0) this.fill(x - pad, z - pad, x + w + pad, z + h + pad, floor); for (let q = z - pad; q < z + h + pad; q++) for (let k = x - pad; k < x + w + pad; k++) if (inMap(k, q)) this.occ[idx(k, q)] = 1;
    return this.build(kind, PLANS[kind], x, z, front, this.r.chance(.5));
  }
  /** ถนน: ถ้าตัดเข้าไปในเขตเมืองเดิมให้ถางของที่ขวางออกก่อน */
  private road(v: boolean, p: number, wd: number, a: number, b: number, f: number, sh = -1): void {
    const { W } = this, s = sh >= 0 ? 1 : 0, x0 = v ? p - s : a, x1 = v ? p + wd + s : b, z0 = v ? a : p - s, z1 = v ? b : p + wd + s;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { if (!inMap(x, z) || !W.at[idx(x, z)]) continue; for (const id of [...W.at[idx(x, z)]!]) W.removeObj(id); }
    if (s) this.fill(x0, z0, x1, z1, sh, 1); if (v) this.fill(p, a, p + wd, b, f, 1); else this.fill(a, p, b, p + wd, f, 1); this.ways.push({ v, p, w: wd, a, b, f });
  }
  /** เส้นประกลางถนน เว้นช่วงทางแยก */
  private dash(q: Way, a0 = q.a + 2): void {
    const mid = q.p + q.w / 2, near = (a: number): boolean => this.ways.some(o => o.v !== q.v && a > o.p - 4 && a < o.p + o.w + 4 && q.p + q.w > o.a && q.p < o.b);
    for (let a = a0; a < q.b - 3; a += 6) if (!near(a) && !near(a + 3)) this.W.marks.push(q.v ? [mid - .06, a, .12, 3, 0] : [a, mid - .06, 3, .12, 0]);
  }
  /** บึงหรือสระขอบไม่เรียบ */
  private pond(cx: number, cz: number, rx: number, rz: number): void {
    for (let z = cz - rz - 2; z <= cz + rz + 2; z++) for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
      if (!inMap(x, z)) continue; const d = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 + (hash01((x >> 1) * 7349 ^ (z >> 1) * 9151 ^ this.seed) - .5) * .22; if (d > 1.28) continue; const i = idx(x, z); if (this.occ[i]) continue;
      this.W.floor[i] = d < 1 ? FL.water : FL.dirt; this.occ[i] = 1;
    }
    for (let k = 0; k < rx; k++) { const x = cx + this.j(rx - 2), z = cz + this.j(rz - 2); if (this.W.floor[idx(x, z)] === FL.water) this.obj('lotus', x, z); }
  }
  private call(b: Building, n: string, c: number): Building { b.name = b.sign = n; b.signColor = c; return b; }
  /** ป้ายข้างทาง หันหน้าไปทาง r (0 ใต้ 1 ตะวันตก 2 เหนือ 3 ตะวันออก) ถ้าที่ไม่ว่างให้ขยับตามแนวถนน */
  private board(x: number, z: number, r: number, t: string[], k: 0 | 1 | 2 | 3 = 0): void {
    for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) {
      const a = r & 1 ? x + d : x, b = r & 1 ? z : z + d; if (!inMap(a, b) || inCore(a, b)) continue; const i = idx(a, b), f = this.W.floor[i]; if (this.W.at[i] || this.W.bld[i] || f === FL.asphalt || f === FL.water || f === FL.wood) continue;
      const id = this.obj('sign', a, b, r, k); if (id < 0) continue; this.W.boards.set(id, { t, c: BOARD[k] }); this.occ[i] = 1; return;
    }
  }
  private empty(x0: number, z0: number, x1: number, z1: number): boolean { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (!inMap(x, z) || this.occ[idx(x, z)] || this.W.at[idx(x, z)]) return false; return true; }
  /** ปักของเรียงเป็นแถว เช่น สวนผลไม้ */
  private rows(x0: number, z0: number, x1: number, z1: number, step: number, id: string, miss = .08): void { for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) { const X = x + this.r.int(0, 1), Z = z + this.r.int(0, 1), i = idx(X, Z); if (!this.r.chance(miss) && inMap(X, Z) && !this.occ[i] && !this.W.at[i]) this.obj(id, X, Z, this.r.int(0, 3)); } for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (inMap(x, z)) this.occ[idx(x, z)] = 1; }

  run(): void {
    this.land(); this.river(); this.roads(); this.army(); this.factory(); this.port(); this.village(); this.forest(); this.gang(); this.west(); this.north(); this.east(); this.signs(); this.fields(); this.wild(); this.roadside();
    // รถที่ทับรั้วหรือของให้ขยับไปที่โล่งใกล้ ๆ ไม่มีที่ก็เอาออก
    const { W } = this, keep = W.vehs.slice(0, W.core.v), out: VehSpawn[] = [];
    for (const v of W.vehs.slice(W.core.v)) for (let r = 0, ok = false; r < 5 && !ok; r++) for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const n = { ...v, x: v.x + i * r, z: v.z + j * r }; if (!this.parks(n) || out.some(o => Math.abs(o.x - n.x) < 3.4 && Math.abs(o.z - n.z) < 3.4)) continue; out.push(n); ok = true; break; }
    W.vehs = [...keep, ...out];
  }
  /** จอดตรงนี้ได้ไหม: ไม่ทับรั้ว กำแพง ของ หรือน้ำ (รถนอกเมืองวางตรงแกนเสมอ) */
  private parks(v: VehSpawn): boolean {
    const { W } = this, d = VEHS[v.k], s = Math.abs(v.a) > .8 && Math.abs(v.a) < 2.4, hx = (s ? d.hl : d.hw) + .12, hz = (s ? d.hw : d.hl) + .12;
    for (let z = Math.floor(v.z - hz); z < v.z + hz; z++) for (let x = Math.floor(v.x - hx); x < v.x + hx; x++) { if (!inMap(x, z)) return false; const i = idx(x, z); if (W.bld[i] || W.floor[i] === FL.water || W.block[i] || W.post[i] || (W.kN[i] && z > v.z - hz) || (W.kW[i] && x > v.x - hx)) return false; }
    return true;
  }

  private land(): void {
    const { W, seed } = this;
    for (let z = 0; z < MAP; z++) for (let x = 0; x < MAP; x++) { if (inCore(x, z)) continue; const a = x - CX, b = z - CX, n = hash01((a >> 3) * 73856093 ^ (b >> 3) * 19349663 ^ seed) * .6 + hash01(a * 83492791 ^ b * 2971215073 ^ seed) * .4; W.floor[idx(x, z)] = n > .8 ? FL.dirt : FL.grass; }
  }
  /** คลองดงไหลจากเหนือลงใต้ พ้นเมืองแล้วกว้างเป็นแม่น้ำ */
  private river(): void {
    const { r, bank, wide } = this, E0 = CX + CORE; for (let k = 0; k < CORE; k++) { bank[CX + k] = this.cx[k] + CX; wide[CX + k] = 7; }
    let c = bank[CX], t = c; for (let z = CX - 1; z >= 0; z--) { if (z % 24 === 0) t = r.int(346, 364); if (z % 5 === 0 && c !== t) c += c < t ? 1 : -1; bank[z] = c; wide[z] = 7; }
    c = bank[E0 - 1]; t = c; for (let z = E0; z < MAP; z++) { if (z % 24 === 0) t = r.int(349, 355); if (z % 4 === 0 && c !== t) c += c < t ? 1 : -1; bank[z] = c; wide[z] = Math.min(26, 7 + ((z - E0) * .42 | 0)); }
    this.W.river.a.set(bank); this.W.river.w.set(wide);
    for (let z = 0; z < MAP; z++) { if (z >= CX && z < E0) continue; const a = bank[z], n = wide[z]; this.fill(a - 1 - (z % 7 < 3 ? 1 : 0), z, a + n + 1 + (z % 9 < 4 ? 1 : 0), z + 1, FL.dirt, 1); this.fill(a, z, a + n, z + 1, FL.water, 1); }
  }
  private V0 = 0; private V4 = 0; private N1 = 0; private S1 = 0;
  private roads(): void {
    const { h1, h2, v2, bank, wide, W } = this, A = FL.asphalt, D = FL.dirt, far = CX + CORE, V0 = this.V0 = 62 + this.j(3), V4 = this.V4 = 434 + this.j(4), N1 = this.N1 = 60 + this.j(3), S1 = this.S1 = 436 + this.j(3);
    this.road(true, V0, 3, 44, 462, D); this.road(false, N1, 3, V0, 290, D); this.road(false, h2 + 1, 3, V0, CX + 24, D); this.road(false, S1, 3, V0, 150, D);
    this.road(false, h1, 8, 0, CX, A, FL.gravel); this.road(false, h1, 8, far, MAP, A, FL.gravel); this.road(true, v2, 6, N1, CX + 14, A, FL.gravel); this.road(true, v2, 6, far - 14, S1 + 34, A, FL.gravel);
    this.road(false, h2, 5, far, V4, A, FL.gravel); this.road(true, V4, 5, 148, h1 - 1, A, FL.gravel); this.road(true, V4, 5, h1 + 9, 502, A, FL.gravel);
    const L = bank[S1] - 1, R = bank[S1] + wide[S1] + 1; this.road(false, S1, 4, 150, L, A); this.road(false, S1, 4, R, V4, A);
    // สะพานไม้ข้ามแม่น้ำระหว่างหมู่บ้านกับท่าเรือ
    this.fill(L, S1, R, S1 + 4, FL.wood, 1); for (let x = L; x < R; x++) for (const z of [S1, S1 + 4]) W.setEdge(idx(x, z) * 2, E.rail, 0); this.ways.push({ v: false, p: S1, w: 4, a: L, b: R, f: FL.wood });
    // ทางหลวงตีเส้นต่อจากในเมือง
    for (const [a0, a1] of [[4, CX], [far - 2, MAP - 4]]) for (let a = a0; a < a1; a += 6) { const near = (q: number): boolean => q > V4 - 4 && q < V4 + 9 || q > V0 - 3 && q < V0 + 6; if (near(a) || near(a + 3)) continue; for (const e of [-.14, .14]) W.marks.push([a, h1 + 4 + e - .05, 6, .1, 1]); for (const e of [.35, 7.53]) W.marks.push([a, h1 + e, 6, .12, 0]); }
    for (const q of this.ways) if (q.f === A && q.w < 8) this.dash(q);
  }

  // ───── ค่ายทหารร้าง (ตะวันออกเฉียงเหนือ) ─────
  private army(): void {
    const { W, V4: v, r } = this, X0 = 396, X1 = 504, Z0 = 14, Z1 = 148, C = FL.concrete;
    this.fill(v, 58, v + 5, Z1, FL.asphalt, 1); this.fill(X0 + 6, 94, X1 - 6, 98, FL.asphalt, 1); this.fence(X0, Z0, X1, Z1, E.mesh, { side: 0, at: v, w: 5 }); for (let x = v; x < v + 5; x++) W.sN[idx(x, Z1)] = ES.open;
    // กองบังคับการท้ายถนน มีเสาธงและลานกลม
    const hq = v - 5; this.fill(v - 7, 50, v + 12, 60, C, 1); this.put('armyhq', hq, 41, 0, 1, C); this.obj('flag', v + 2, 55); for (const x of [v - 6, v + 9]) { this.obj('sandbag', x, 51, 0); this.obj('plant', x, 53); }
    // โรงนอน
    let n = 0; for (const z of [104, 116]) for (const x of [400, 416]) { this.put('barrack', x, z, 0, 1, FL.gravel); if (n++ % 2) this.obj('trash', x + 14, z + 6); } this.put('mess', 402, 130, 0, 1, C); this.obj('watertank', 416, 131); this.obj('watertank', 416, 134);
    this.put('infirm', 404, 80, 0, 1, C); this.put('armory', 478, 40, 0, 2, C); this.fence(475, 37, 490, 49, E.mesh, { side: 0, at: 481, w: 2 });
    // ลานจอด ฮ.
    const px = v + 14, pz = 104; this.fill(px, pz, px + 22, pz + 22, C, 1); const m = (x: number, z: number, w: number, d: number, k = 0): void => { W.marks.push([px + x, pz + z, w, d, k]); }; for (const [x, z, w, d] of [[1, 1, 20, .3], [1, 20.7, 20, .3], [1, 1, .3, 20], [20.7, 1, .3, 20]]) m(x, z, w, d, 1); m(7, 6, 1.2, 10); m(13.8, 6, 1.2, 10); m(8, 10.4, 6, 1.2);
    // โรงรถ
    this.fill(482, 100, 500, 134, C, 1); this.put('motorpool', 484, 102, 0); this.put('motorpool', 484, 122, 2); this.obj('army6', 484, 112, 1); this.obj('army6', 493, 114, 1); this.veh(0, 498.5, 98.8, Math.PI / 2); this.veh(0, v + 9, 86, 0); this.veh(3, 402, 100.5, 0);
    // เต็นท์สนามและลังเสบียงที่ยังไม่ได้แจก
    for (let k = 0; k < 8; k++) this.obj('tent', v + 13 + (k % 4) * 5, 66 + (k >> 2) * 9, 0, k * 8 + 7); for (let k = 0; k < 10; k++) this.obj(r.pick(['crate', 'crate', 'boxes']), v + 13 + (k % 5), 84 + (k / 5 | 0), 0, undefined, 'army');
    for (let k = 0; k < 4; k++) this.obj('box20', v + 38 + k * 4, 62, 0); this.obj('gen', v + 34, 64); this.obj('mast', 498, 30);
    // ป้อมหน้าประตู
    for (const s of [-1, 1]) { const x = s < 0 ? v - 3 : v + 6; this.obj('booth', s < 0 ? v - 2 : v + 6, Z1 - 3, 0); for (let k = 0; k < 3; k++) this.obj('sandbag', x + s * k * 2 - (s < 0 ? 1 : 0), Z1 + 3, 0); this.obj('jersey', s < 0 ? v - 1 : v + 4, Z1 + 7 + s * 2, 0); }
    for (const [x, z] of [[X0 + 2, Z0 + 2], [X1 - 4, Z0 + 2], [X0 + 2, Z1 - 4], [X1 - 4, Z1 - 4]]) { this.obj('tower', x, z); this.obj('sandbag', x, z + 3, 0); }
    for (let z = 66; z < Z1 - 6; z += 18) { this.lampAt(v - 2, z, 3, 1.1, 0); this.lampAt(v + 6, z + 9, 1, -1.1, 0); } this.yard(X0 + 2, Z0 + 2, X1 - 2, 36, 40, ['teak', 'raintree', 'bush', 'bush', 'coconut', 'fern']); this.yard(X0 + 2, 50, X1 - 2, Z1 - 2, 46, ['bush', 'fern', 'trash', 'barrel', 'sandbag', 'cone', 'crate']);
    for (let z = Z0; z < Z1; z++) { for (let x = X0; x < X1; x++) { const i = idx(x, z), f = W.floor[i]; if ((f === FL.grass || f === FL.dirt) && hash01((x >> 2) * 911 ^ (z >> 2) * 613 ^ this.seed) < .24) W.floor[i] = FL.gravel; } this.occ.fill(1, idx(X0 - 1, z), idx(X1 + 1, z)); } this.name(v + 2, 92, 'ค่ายทหารดงร้าง', 'army');
  }

  // ───── โรงงานอาหารสัตว์ ต้นน้ำของคลองดง ─────
  private factory(): void {
    const { bank, N1, r, W } = this, X0 = 290, Z0 = 24, Z1 = 104; let X1 = MAP; for (let z = Z0; z <= Z1; z++) X1 = Math.min(X1, bank[z] - 3); const C = FL.concrete, x = X0 + 4;
    this.fill(X0, Z0, X1, Z1, C); this.fence(X0, Z0, X1, Z1, E.mesh, { side: 1, at: N1, w: 3 }); for (let z = N1; z < N1 + 3; z++) W.sW[idx(X0, z)] = ES.open;
    const b = this.put('mill', x + 18, 38, 0); this.put('lab', x + 2, 40, 0); this.put('store', x + 4, 78, 2); this.put('store', x + 18, 78, 2);
    for (let k = 0; k < 3; k++) this.obj('silo', X1 - 6, 36 + k * 5); for (let z = Z0 + 10; z < Z1 - 6; z += 14) this.lampAt(X0 + 2, z, 3, 1.1, 0);
    // ท่อที่ปล่อยของเสียลงคลอง กับถังเปล่ากองอยู่ข้าง ๆ
    const pz = 58 + this.j(3); this.fill(X1, pz - 1, bank[pz], pz + 5, FL.dirt); for (let z = pz - 1; z < pz + 5; z++) W.setEdge(idx(X1, z) * 2 + 1, E.none, 0); this.obj('pipe', bank[pz] - 3, pz + 1, 3); for (let k = 0; k < 9; k++) this.obj('barrel', X1 - 4 + k % 3, pz - 2 + (k / 3 | 0));
    this.obj('box20', x + 34, 66, 1); this.obj('box20', x + 34, 72, 1); this.obj('wreck', x + 10, 66, 1, 3); this.obj('booth', X0 + 2, N1 - 3, 3); this.veh(0, x + 24, 72, Math.PI / 2); this.veh(3, x + 6, 50.5); this.yard(X0 + 2, Z0 + 2, X1 - 2, Z1 - 2, 8, ['plant']); for (let k = 0; k < 16; k++) { const a = r.int(X0 + 2, X1 - 4), c = r.int(Z0 + 2, Z1 - 4); if (!W.at[idx(a, c)] && !W.bld[idx(a, c)] && (a > X0 + 18 || c < N1 - 2 || c > N1 + 4)) this.obj(r.pick(['barrel', 'sacks', 'crate', 'trash', 'tires', 'boxes']), a, c, 0, undefined, r.chance(.5) ? 'rice' : undefined); }
    for (let z = Z0 - 1; z < Z1 + 1; z++) this.occ.fill(1, idx(X0 - 1, z), idx(bank[z], z)); this.name(b.x + 9, b.z + 5, 'โรงงานอาหารสัตว์', 'factory');
  }

  // ───── ท่าเรือดงใต้ (ตะวันออกเฉียงใต้) ─────
  private port(): void {
    const { bank, wide, S1, V4: v, r, W } = this, C = FL.concrete, Z0 = 394, Z1 = 503; let q0 = 0; for (let z = Z0; z < Z1; z++) q0 = Math.max(q0, bank[z] + wide[z]);
    // ลานคอนกรีตริมน้ำ กว้างจากตลิ่งถึงถนน
    for (let z = Z0; z < Z1; z++) for (let x = bank[z] + wide[z]; x < v - 1; x++) { const i = idx(x, z); if (W.floor[i] !== FL.asphalt) W.floor[i] = x < q0 + 9 ? C : (hash01((x >> 2) * 31 ^ (z >> 2) * 57 ^ this.seed) < .45 ? FL.gravel : C); this.occ[i] = 1; }
    const X = q0 + 12, E2 = v - 11; // แถวโกดังริมน้ำ กับแถวริมถนน
    this.put('portwh', X, Z0 + 3, 1); this.put('icehouse', X + 1, Z0 + 22, 1); this.put('portwh', E2, Z0 + 3, 3); this.put('portoffice', E2 - 1, S1 - 8, 0);
    this.put('fishmkt', q0 + 2, S1 + 8, 2); this.put('portwh', X, S1 + 46, 1); this.put('boatshop', E2 + 1, S1 + 48, 3);
    // ตู้คอนเทนเนอร์เป็นแถว เดินลัดเลาะได้
    for (let a = 0; a < 6; a++) for (let c = 0; c < 3; c++) if (!r.chance(.2)) this.obj('box20', X + a * 5 - 2, S1 + 19 + c * 8, 0); for (const z of [Z0 + 8, S1 + 30]) this.obj('crane', q0 + 2, z);
    // สะพานท่าเทียบเรือ
    const piers = [Z0 + 14, S1 + 14, S1 + 34, S1 + 52]; piers.forEach((z, k) => { const e = bank[z] + wide[z], n = k % 2 ? 13 : 9; if (z + 3 >= MAP - 3) return; this.fill(e - n, z, e, z + 3, FL.wood, 1); for (let x = e - n; x < e; x += 4) this.obj('bollard', x, z + 2 * (((x - e) / 4 | 0) & 1)); this.obj(k % 2 ? 'nets' : 'crate', e + 1, z + 4, 0); });
    for (let z = Z0 + 2; z < Z1 - 2; z += 7) if (z < S1 - 2 || z > S1 + 6) this.obj('bollard', bank[z] + wide[z], z); for (const z of [Z0 + 28, S1 + 24, S1 + 44]) this.obj('hulk', q0 + 4 + r.int(0, 2), z, r.int(0, 1) * 2);
    for (let k = 0; k < 40; k++) { const x = r.int(q0, v - 3), z = r.int(Z0, Z1 - 2); if (z > S1 - 3 && z < S1 + 7) continue; if (!W.at[idx(x, z)] && !W.bld[idx(x, z)]) this.obj(r.pick(['crate', 'crate', 'barrel', 'boxes', 'nets', 'trash', 'tires', 'cone', 'lumber']), x, z, r.int(0, 1), undefined, r.chance(.4) ? 'cargo' : undefined); }
    for (let z = Z0 + 6; z < Z1 - 4; z += 16) this.lampAt(q0 + 10, z, 3, 1.1, 0); this.veh(0, E2 + 8.5, Z0 + 26, 0); this.veh(0, X + 14, S1 + 44.5, Math.PI / 2); this.veh(2, E2 - 4, S1 - 4, Math.PI / 2); this.name(q0 + 14, S1 - 2, 'ท่าเรือดงใต้', 'port');
    // บ้านชาวประมงฝั่งตรงข้ามถนน
    let n = 0; for (const f of [this.F(1, v + 6, 392, S1 - 2), this.F(1, v + 6, S1 + 6, 500)]) for (let a = f.a0 + r.int(0, 3); a < f.a1 - 8 && n < 7;) { const q = this.lot(f, a, 'fisher', r.int(3, 5), r.int(1, 3), 2, r.chance(.5) ? FL.dirt : FL.grass, r.pick([0, E.lowfence, E.lowfence])); if (!q) { a += 2; continue; } n++; this.yard(...q.lot, 7, ['nets', 'coconut', 'coconut', 'jar', 'banana', 'bush', 'trash', 'crate']); if (r.chance(.4)) this.obj('hulk', q.lot[2] + 1, q.lot[1] + 1, 0); if (n === 2 || n === 5) this.veh(3, q.lot[0] + 1.6, q.lot[1] + 1.8, 0); a += q.w + r.int(1, 4); }
  }

  // ───── หมู่บ้านดงใต้ ─────
  private village(): void {
    const { S1, v2, r, bank } = this, east = bank[S1] - 5, N = (a0: number, a1: number): Front => this.F(0, S1, a0, a1), S = (a0: number, a1: number): Front => this.F(2, S1 + 4, a0, a1), G = FL.concrete;
    const one = (kind: string, fs: Front[], fm: number, sm: number, bm: number, y: number, fence: number, yard: string[] = [], k = 6): Building | undefined => { for (const f of r.shuffle(fs)) { const t: number[] = []; for (let a = f.a0; a < f.a1 - 6; a += 2) t.push(a); for (const a of r.shuffle(t)) { const q = this.lot(f, a, kind, fm, sm, bm, y, fence); if (q) { if (yard.length) this.yard(...q.lot, k, yard); return q.b; } } } return undefined; };
    const mid = [N(v2 - 50, v2 - 3), N(v2 + 9, v2 + 52), S(v2 - 50, v2 - 3), S(v2 + 9, v2 + 52)], all = [N(152, v2 - 3), S(152, v2 - 3), N(v2 + 9, east), S(v2 + 9, east), this.F(3, v2 - 1, S1 + 6, S1 + 34), this.F(1, v2 + 7, S1 + 6, S1 + 34), this.F(3, v2 - 1, 394, S1 - 2), this.F(1, v2 + 7, 394, S1 - 2)];
    const h = one('health', mid, 4, 2, 2, G, E.lowfence, ['bench', 'plant', 'bush', 'mango']), c = one('coop', mid, 5, 1, 2, G, 0, ['crate', 'sacks', 'trash']), m = one('headman', mid, 4, 2, 3, FL.grass, E.blockwall, ['mango', 'plant', 'bush', 'jar']), s = one('salab', mid, 3, 2, 2, G, 0, ['bench', 'plant']);
    if (s) this.name(s.x + 3, s.z + 2, 'บ้านดงใต้', 'village'); for (const b of [h, c, m]) if (b) this.name(b.x + b.w / 2, b.z + b.d / 2, b.name, b.kind); if (h) this.veh(0, h.x - .6, h.z + h.d + 2.4, 0); if (c) this.obj('gen', c.x - 1, c.z + 2);
    let n = 0; for (const f of r.shuffle(all)) for (let a = f.a0 + r.int(0, 4), k = 0; a < f.a1 - 8 && n < 13 && k < 3;) {
      const q = this.lot(f, a, r.pick(['farma', 'farma', 'farmb', 'farmb', 'fisher']), r.int(3, 6), r.int(1, 3), r.int(2, 4), r.chance(.6) ? FL.grass : FL.dirt, r.pick([0, E.lowfence, E.lowfence, E.blockwall])); if (!q) { a += 2; continue; }
      n++; k++; this.yard(...q.lot, r.int(6, 10), ['mango', 'banana', 'coconut', 'bush', 'bush', 'jar', 'jar', 'bike', 'trash', 'bamboo', 'plant']); if (r.chance(.5)) { const [x, z] = rect(f, a, a + 1, 0, 1); this.obj('spirit', x, z, f.dir); } if (r.chance(.3)) { const [x, z, x1, z1] = rect(f, a, a + 4, 0, 3); this.veh(r.pick([0, 3, 3, 1]), (x + x1) / 2, (z + z1) / 2, f.dir % 2 ? Math.PI / 2 : 0); } a += q.w + r.int(2, 9);
    }
    for (let k = 0; k < 3; k++) one('barn', all, r.int(4, 7), 1, 2, FL.dirt, 0, ['hay', 'hay', 'jar', 'cart', 'crate'], 5); this.obj('buoy', v2 - 2, S1 - 3, 0, 2);
    for (let a = 160; a < east; a += 26) { this.lampAt(a, S1 - 1, 0); if (a + 13 < east && this.W.floor[idx(a + 13, S1 + 4)] !== FL.asphalt) this.obj('pole', a + 13, S1 + 4, 0, a); }
  }

  // ───── ป่าเขาดง (ตะวันตก) ─────
  /** กองหินปูนสูง เดินอ้อมเท่านั้น */
  private crag(x: number, z: number, n: number): void { const { r } = this; for (let k = 0; k < n; k++) { const a = x + r.int(-5, 5), b = z + r.int(-5, 5); if (this.empty(a, b, a + 4, b + 4)) { this.obj('cliff', a, b, r.int(0, 3)); for (let q = 0; q < 3; q++) { const c = a + r.int(-3, 5), d = b + r.int(-3, 5); if (this.empty(c, d, c + 2, d + 2)) this.obj('rock', c, d, r.int(0, 3)); } } } }
  private forest(): void {
    const { h1, h2, V0, r } = this, P = FL.dirt;
    const q = this.lot(this.F(0, h1 - 1, V0 + 7, V0 + 40, 26), V0 + 9 + r.int(0, 6), 'ranger', 7, 3, 3, FL.dirt, E.lowfence); if (q) { this.name(q.b.x + 6, q.b.z + 3, q.b.name, 'ranger'); this.yard(...q.lot, 7, ['bench', 'log', 'plant', 'jar', 'bush']); this.veh(0, q.lot[0] - 2.4, q.lot[3] - 3, 0); this.board(q.lot[2] + 1, h1 - 3, 0, ['หน่วยพิทักษ์ป่า', 'เขาดง']); }
    // ลานกางเต็นท์ข้างสระ
    const cz = 100 + this.j(4), cx = 100; this.fill(V0 + 3, cz, cx - 6, cz + 2, P, 1); this.pond(cx + 14, cz - 6, 9, 8); for (let z = cz - 8; z < cz + 9; z++) for (let x = cx - 8; x < cx + 6; x++) if (((x - cx + 1) / 7) ** 2 + ((z - cz) / 8.5) ** 2 < 1 && !this.occ[idx(x, z)]) { this.W.floor[idx(x, z)] = P; }
    for (const [x, z, a] of [[-6, -6, 0], [-2, -8, 0], [2, -5, 0], [-6, 4, 2], [-1, 5, 2]]) this.obj('tent', cx + x, cz + z, a); this.obj('log', cx - 3, cz + 1, 0); this.obj('log', cx + 1, cz - 1, 1); this.obj('table2', cx + 3, cz + 4); this.obj('trash', cx - 7, cz - 2); this.obj('bench', cx + 3, cz + 1, 1); this.name(cx, cz, 'ลานกางเต็นท์เขาดง', 'camp'); for (let z = cz - 9; z < cz + 9; z++) this.occ.fill(1, idx(cx - 8, z), idx(cx + 6, z));
    // สำนักสงฆ์กลางป่า ศาลากับกุฏิไม้
    const mx = V0 + 10, mz = h1 + 24 + this.j(3); this.fill(V0 + 3, mz + 5, mx + 2, mz + 7, P, 1); this.fill(mx, mz, mx + 30, mz + 20, P); this.put('salab', mx + 3, mz + 3, 1); for (const [x, z, f] of [[14, 2, 0], [22, 3, 0], [15, 13, 2], [23, 13, 2]]) this.put('kuti', mx + x, mz + z, f); for (let k = 0; k < 4; k++) this.obj('jar', mx + 12 + k, mz + 9); this.yard(mx, mz, mx + 30, mz + 20, 16, ['raintree', 'teak', 'bush', 'fern', 'plant', 'bamboo']); for (let z = mz; z < mz + 20; z++) this.occ.fill(1, idx(mx, z), idx(mx + 30, z)); this.name(mx + 15, mz + 9, 'สำนักสงฆ์ป่าดง', 'temple');
    // กระท่อมพราน
    for (const z of [N_HUT, h2 + 18]) { const x = z === N_HUT ? 20 + r.int(0, 10) : 24 + r.int(0, 8); this.fill(x + 6, z + 5, V0, z + 6, P, 1); this.put('hut', x, z, 0, 2, P); this.obj('jar', x - 1, z + 2); this.obj('stump', x + 6, z + 2); this.obj('lumber', x + 1, z - 2, 0); }
    // ผาหินปูนเป็นหย่อม ๆ
    for (const [x, z] of [[24, 100], [40, 124], [14, 148], [86, 26], [104, 50], [112, 150], [84, 138], [20, 214], [44, 236], [110, 20], [118, 112], [34, 168]]) this.crag(x + this.j(4), z + this.j(4), r.int(3, 7));
  }

  // ───── โรงเลื่อยเก่า ที่ซ่องสุมของกลุ่มโจร (มุมตะวันตกเฉียงเหนือ) ─────
  private gang(): void {
    const { V0, r, W } = this, { x0: X0, x1: X1, z0: Z0, z1: Z1 } = YARD, P = FL.dirt; this.fill(X0, Z0, X1, Z1, P); this.fill(X1, 44, V0, 47, P, 1); this.fence(X0, Z0, X1, Z1, E.pwall, { side: 3, at: 44, w: 3 }); for (let z = 44; z < 47; z++) W.sW[idx(X1, z)] = ES.open;
    const b = this.put('sawmill', X0 + 4, Z0 + 5, 0); this.put('bunkb', X0 + 4, Z0 + 34, 2); this.put('bunkb', X0 + 18, Z0 + 36, 2); this.put('hut', X0 + 27, Z0 + 5, 0); this.obj('logs', X0 + 6, Z0 + 16, 0); this.obj('logs', X0 + 13, Z0 + 16, 0); this.obj('logs', X0 + 31, Z0 + 26, 1); this.obj('tower', X1 - 4, 38); this.obj('tower', X0 + 2, Z1 - 5);
    for (const [x, z, a] of [[X1 + 1, 41, 0], [X1 + 1, 49, 0], [X1 - 3, 48, 1], [X0 + 20, Z0 + 26, 0], [X0 + 25, Z0 + 26, 0]]) this.obj('sandbag', x, z, a); this.obj('log', X0 + 20, Z0 + 22, 0); this.obj('log', X0 + 24, Z0 + 20, 1); this.obj('watertank', X0 + 15, Z0 + 31); this.obj('gen', X0 + 21, Z0 + 5); this.veh(0, X0 + 34, Z0 + 17, 0); this.veh(3, X0 + 30, Z0 + 33, 0);
    for (let k = 0; k < 16; k++) { const a = r.int(X0 + 1, X1 - 4), c = r.int(Z0 + 1, Z1 - 2); if (!W.bld[idx(a, c)]) this.obj(r.pick(['stump', 'barrel', 'crate', 'trash', 'tires', 'boxes', 'lumber']), a, c); } this.name(b.x + 8, b.z + 4, 'โรงเลื่อยเก่า', 'gang'); for (let z = Z0 - 1; z < Z1 + 1; z++) this.occ.fill(1, idx(X0 - 1, z), idx(X1 + 1, z));
    // ผาล้อมสามด้าน เข้าได้ทางเดียว
    for (let x = 8; x < 66; x += 4) { const z = 12 + r.int(0, 4); if (this.empty(x, z, x + 4, z + 4)) this.obj('cliff', x, z, r.int(0, 3)); } for (let z = 18; z < 80; z += 4) { const x = 8 + r.int(0, 5); if (this.empty(x, z, x + 4, z + 4)) this.obj('cliff', x, z, r.int(0, 3)); } for (let x = 14; x < 56; x += 4) { const z = 72 + r.int(0, 4); if (this.empty(x, z, x + 4, z + 4)) this.obj('cliff', x, z, r.int(0, 3)); }
  }

  // ───── ไร่นาและบึงทางตะวันตกเฉียงใต้ ─────
  private west(): void {
    const { V0, r } = this, z = 344 + this.j(5); this.pond(102, z, 20, 15); this.fill(V0 + 3, z - 1, 81, z + 1, FL.dirt, 1); this.fill(81, z - 1, 91, z + 1, FL.wood, 1); this.obj('hulk', 78, z + 3, 0); this.name(102, z, 'บึงดงตะวันตก', 'pond');
    let n = 0; const fs = [this.F(3, V0, 268, 330), this.F(1, V0 + 3, 268, 322), this.F(3, V0, 356, 450), this.F(1, V0 + 3, 366, 432)]; for (const f of fs) for (let a = f.a0 + r.int(0, 14), k = 0; a < f.a1 - 10 && k < 2;) { const q = this.lot(f, a, n % 3 === 2 ? 'barn' : r.pick(['farma', 'farmb', 'hut']), r.int(4, 7), r.int(2, 4), 3, r.chance(.5) ? FL.grass : FL.dirt, r.pick([0, 0, E.lowfence])); if (!q) { a += 3; continue; } n++; k++; this.yard(...q.lot, 8, ['hay', 'banana', 'coconut', 'jar', 'bush', 'mango', 'cart', 'bamboo']); if (n === 1 || n === 4) this.veh(n === 1 ? 3 : 0, q.lot[0] + 2, q.lot[1] + 2, 0); a += q.w + r.int(10, 26); }
  }

  // ───── สวนผลไม้และป่าสักทางเหนือ ─────
  private north(): void {
    const { v2, N1, r } = this, z = N1 + 6, one = (f: Front, k: string, a: number): Building | undefined => { for (let t = a; t < f.a1 - 6; t += 2) { const q = this.lot(f, t, k, r.int(4, 7), 2, 3, r.chance(.5) ? FL.grass : FL.dirt, k.startsWith('farm') ? r.pick([0, E.lowfence]) : 0); if (q) { this.yard(...q.lot, 7, ['mango', 'coconut', 'jar', 'bush', 'banana', 'crate', 'hay']); return q.b; } } return undefined; };
    const p = one(this.F(1, v2 + 7, z, CX - 2), 'packing', z + 4); if (p) { this.name(p.x + 6, p.z + 4, 'สวนผลไม้ดงเหนือ', 'orchard'); this.veh(0, p.x - 2.5, p.z + p.d + 3, 0); } one(this.F(3, v2 - 1, z, CX - 2), 'farmb', z + 2); one(this.F(3, v2 - 1, z, CX - 2), 'farma', z + 30); one(this.F(1, v2 + 7, z, CX - 2), 'farma', z + 36); one(this.F(0, N1, 140, 240), 'barn', 176 + this.j(20)); one(this.F(0, N1, 262, 284), 'farmb', 263);
    for (const [x0, z0, x1, z1, id] of [[134, z, 176, 98, 'mango'], [180, z, v2 - 22, 98, 'banana'], [134, 102, 200, 124, 'coconut'], [132, 8, 172, N1 - 4, 'teak'], [196, 8, 238, N1 - 12, 'teak'], [282, 108, 340, 126, 'mango']] as [number, number, number, number, string][]) this.rows(x0, z0, x1, z1, id === 'teak' ? 4 : id === 'banana' ? 3 : 5, id);
  }

  // ───── ริมทางหลวงตะวันออก ─────
  private east(): void {
    const { h1, V4: v, r } = this, C = FL.concrete, f = this.F(0, h1 - 1, 388, v - 4), a = 392 + r.int(0, 10), [x0, z0, x1, z1] = rect(f, a, a + 22, 0, 20);
    if (this.free(x0, z0, x1, z1)) { this.fill(x0, z0, x1, z1, C, 1); const [bx, bz] = rect(f, a + 1, a + 9, 13, 19), b = this.call(this.build('gasshop', PLANS.gasshop, bx, bz, 0, false), 'ปั๊มน้ำมันริมทาง', 0xb8461e), [kx, kz] = rect(f, a + 6, a + 16, 3, 9); this.build('canopy', PLANS.canopy, kx, kz, 0, false); for (const d of [2, 5, 8]) this.obj('pump', kx + d - (d === 8 ? 1 : 0), kz + 2 + d % 2, 0); this.name(kx + 5, kz + 3, b.name, 'gas'); this.veh(1, x0 + 18.5, z0 + 5, 0); this.obj('barrel', bx + 9, bz + 1); this.obj('tires', bx + 9, bz + 3); }
    const lots: [string, Front, number][] = [['eatery', this.F(2, h1 + 9, 388, v - 4), 4], ['eatery', this.F(2, h1 + 9, v + 9, 480), 5], ['farmb', this.F(0, h1 - 1, v + 9, 474), 4], ['farma', this.F(2, h1 + 9, v + 9, 480), 5], ['farma', this.F(1, v + 6, h1 + 34, 380), 4], ['barn', this.F(1, v + 6, h1 + 60, 380), 4]];
    for (const [k, q, fm] of lots) for (let t = q.a0 + r.int(0, 4); t < q.a1 - 6; t += 2) { const l = this.lot(q, t, k, fm, 2, 3, k === 'eatery' ? FL.gravel : FL.grass, 0); if (!l) continue; if (k === 'eatery') { this.call(l.b, q.a0 < v ? 'ครัวลุงโต ริมทาง' : 'ข้าวแกงคนขับรถ', q.a0 < v ? 0xc8401e : 0x1f6f4a); this.name(l.b.x + l.b.w / 2, l.b.z + l.b.d / 2, l.b.name, 'eatery'); } this.yard(...l.lot, 6, ['coconut', 'jar', 'bush', 'banana', 'mango', 'trash']); if (r.chance(.6)) this.veh(r.pick([0, 1, 3]), l.lot[0] + 2, k === 'eatery' ? l.lot[1] + 2.2 : l.lot[3] - 2.2, 0); break; }
    // ด่านสุดท้ายก่อนออกจากอำเภอ
    const x = 486; for (let k = 0; k < 4; k++) { if (k !== 2) this.obj('jersey', x + (k & 1) * 3, h1 + k * 2, 1); this.obj('jersey', x + 12 + (k & 1), h1 + k * 2, 1); } this.obj('army6', x + 2, h1 - 6, 1); this.obj('coach', x - 14, h1 + 1, 1, 2); this.obj('booth', x - 1, h1 - 2, 1); for (let k = 0; k < 5; k++) { this.obj('sandbag', x - 2 + k * 2, h1 + 10, 0); if (k < 3) this.obj('tent', x + k * 4, h1 + 13, 0, 7 + k * 8); } this.obj('tower', x + 14, h1 - 5); this.obj('crate', x + 10, h1 + 11, 0, undefined, 'army'); this.obj('crate', x + 11, h1 + 11, 0, undefined, 'army'); this.name(x + 4, h1 + 4, 'ด่านตรวจตะวันออก', 'check');
    for (let z = h1 - 8; z < h1 + 18; z++) this.occ.fill(1, idx(x - 3, z), idx(MAP - 3, z));
  }

  // ───── ป้ายบอกทาง (ขับชิดซ้าย ป้ายอยู่ข้างซ้ายของรถ) ─────
  private signs(): void {
    const { h1, h2, v2, V0, V4, N1, S1, bank, wide, W } = this, far = CX + CORE;
    for (const o of W.objs.values()) if (o.id < FIRST) { if (o.t === OT('sign')) W.boards.set(o.id, { t: ['สิ้นสุดเขตอำเภอ', 'ขอให้เดินทางปลอดภัย'], c: BOARD[0] }); else if (o.t === OT('buoy')) W.boards.set(o.id, { t: ['หมู่ที่ ๑', 'บ้านดงร้าง'], c: BOARD[0] }); } else if (o.t === OT('buoy')) W.boards.set(o.id, { t: ['หมู่ที่ ๔', 'บ้านดงใต้'], c: BOARD[0] });
    this.board(CX - 14, h1 - 2, 1, ['ยินดีต้อนรับสู่', 'อำเภอดงร้าง']); this.board(far + 13, h1 + 9, 3, ['ยินดีต้อนรับสู่', 'อำเภอดงร้าง']); this.board(6, h1 - 2, 3, ['ทางขาดข้างหน้า', 'ห้ามผ่าน'], 3); this.board(MAP - 8, h1 + 9, 1, ['ปิดถนน', 'ห้ามผ่าน'], 3);
    this.board(V0 - 7, h1 - 2, 1, ['↑ อำเภอดงร้าง', '← ลานกางเต็นท์เขาดง', '→ บึงดงตะวันตก']); this.board(V0 + 10, h1 + 9, 3, ['→ ลานกางเต็นท์เขาดง', '← บึงดงตะวันตก']);
    this.board(V4 - 8, h1 - 2, 1, ['← ค่ายทหารดงร้าง', '→ ท่าเรือดงใต้']); this.board(V4 + 12, h1 + 9, 3, ['↑ อำเภอดงร้าง', '→ ค่ายทหารดงร้าง', '← ท่าเรือดงใต้']); this.board(392, h2 - 2, 1, ['← ทางหลวง', '→ ท่าเรือดงใต้']);
    this.board(v2 + 7, far + 6, 2, ['↑ บ้านดงใต้', '← ท่าเรือดงใต้']); this.board(v2 + 7, S1 - 9, 2, ['← ท่าเรือดงใต้', '→ ทุ่งนาดงใต้']); this.board(v2 - 2, CX - 6, 0, ['↑ สวนผลไม้ดงเหนือ', '→ โรงงานอาหารสัตว์']); this.board(v2 - 2, N1 + 9, 0, ['← เขตป่าเขาดง', '→ โรงงานอาหารสัตว์']);
    this.board(bank[S1] - 5, S1 - 1, 1, ['สะพานท่าดง', 'ห้ามรถบรรทุกผ่าน'], 1); this.board(bank[S1] + wide[S1] + 5, S1 + 4, 3, ['↑ บ้านดงใต้', '600 เมตร']); this.board(V4 + 6, S1 - 9, 2, ['→ ท่าเรือดงใต้'], 1); this.board(V4 - 2, h1 - 14, 0, ['↑ ค่ายทหารดงร้าง']); this.board(V4 - 6, 155, 0, ['เขตทหาร', 'ห้ามเข้าก่อนได้รับอนุญาต'], 3);
    this.board(285, N1 - 1, 1, ['เขตโรงงาน', 'บุคคลภายนอกห้ามเข้า'], 1); this.board(V0 - 2, 74, 0, ['โรงเลื่อยเก่า', 'มีเจ้าของ ห้ามเข้า'], 3); this.board(V0 + 4, 112, 0, ['ลานกางเต็นท์เขาดง', 'ห้ามก่อไฟในป่า'], 2); this.board(V0 + 4, h1 + 20, 2, ['สำนักสงฆ์ป่าดง', 'เขตอภัยทาน'], 2); this.board(V0 + 4, 334, 2, ['บึงดงตะวันตก', 'ระวังน้ำลึก'], 1);
  }

  // ───── ทุ่งนา ─────
  private fields(): void {
    const { r } = this, Z: [number, number, number, number, number][] = [[130, 388, 344, 500, 90], [4, 270, 122, 500, 70], [446, 212, 500, 384, 34], [390, 260, 430, 384, 16], [262, 70, 286, 124, 6]];
    for (const [x0, z0, x1, z1, n] of Z) for (let k = 0; k < n; k++) { const a = r.int(x0, x1), b = r.int(z0, z1), w = r.int(9, 18), d = r.int(8, 15); if (!this.free(a, b, a + w, b + d)) continue; this.fill(a, b, a + w, b + d, FL.dirt, 1); if (r.chance(.82)) { this.fill(a + 1, b + 1, a + w - 1, b + d - 1, FL.paddy, 1); if (r.chance(.4)) this.obj('scare', a + (w >> 1), b + (d >> 1), r.int(0, 3)); } else this.rows(a + 1, b + 1, a + w - 1, b + d - 1, 3, 'banana'); if (r.chance(.3) && a + w + 2 < MAP - 2 && this.empty(a + w, b + d - 2, a + w + 2, b + d)) this.obj('hay', a + w, b + d - 2); }
  }
  /** ต้นไม้ตามธรรมชาติ ป่าทางตะวันตกหนาที่สุด */
  private wild(): void {
    const { r, W, bank, wide } = this, WOOD = ['teak', 'teak', 'teak', 'teak', 'teak', 'bamboo', 'bamboo', 'fern', 'fern', 'fern', 'bush', 'raintree', 'mound', 'stump'], EDGE = ['raintree', 'bamboo', 'mango', 'bush', 'coconut', 'teak', 'teak'], OPEN = ['bush', 'bush', 'mango', 'coconut', 'banana', 'raintree', 'bamboo', 'fern'], RIVER = ['bamboo', 'bamboo', 'coconut', 'bush'];
    for (let k = 0; k < 26000; k++) {
      const x = r.int(2, MAP - 3), z = r.int(2, MAP - 3), i = idx(x, z), wood = x < 126 && z < 262; if (inCore(x, z) || this.occ[i] || W.at[i] || W.kN[i] || W.kW[i]) continue;
      const edge = Math.min(x, z, MAP - 1 - x, MAP - 1 - z), water = x > bank[z] - 9 && x < bank[z] + wide[z] + 8; if (!r.chance(wood ? .42 : edge < 9 ? .34 : water ? .24 : .14)) continue;
      const id = water ? r.pick(RIVER) : wood ? r.pick(WOOD) : edge < 9 ? r.pick(EDGE) : r.pick(OPEN); if (wood && r.chance(.03) && this.empty(x, z, x + 3, z + 1)) this.obj('log', x, z, 0); else if (wood && r.chance(.025) && this.empty(x, z, x + 2, z + 2)) this.obj('rock', x, z, r.int(0, 3)); else this.obj(id, x, z, r.int(0, 3));
    }
    for (let z = 3; z < MAP - 3; z += r.int(3, 7)) { if (z >= CX && z < CX + CORE) continue; const x = bank[z] + r.int(1, wide[z] - 2); if (W.floor[idx(x, z)] === FL.water && !W.at[idx(x, z)]) this.obj('lotus', x, z); }
  }
  /** เสาไฟฟ้า ไฟถนน ซากรถ และของริมทาง */
  private roadside(): void {
    const { r, W, h1, h2, v2 } = this, bad = (x: number, z: number): boolean => { if (!inMap(x, z)) return true; const i = idx(x, z), f = W.floor[i]; return f === FL.asphalt || f === FL.water || f === FL.wood || W.kN[i] > 0 || W.kW[i] > 0 || W.bld[i] > 0; };
    const poles = (v: boolean, side: number, a0: number, a1: number, lamp: number): void => { for (let a = a0, n = 0; a < a1; a += 13, n++) { const x = v ? side : a, z = v ? a : side; if (!inCore(x, z) && !bad(x, z)) this.obj('pole', x, z, v ? 1 : 0, n); if (lamp >= 0 && n % 2 === 0) { const lx = v ? lamp : a + 6, lz = v ? a + 6 : lamp; if (!inCore(lx, lz) && !bad(lx, lz)) this.lampAt(lx, lz, v ? 3 : 0, v ? 1.1 : 0, v ? 0 : 1.1); } } };
    poles(false, h1 + 8, 4, CX, h1 - 1); poles(false, h1 + 8, 381, MAP - 24, h1 - 1); poles(false, h2 + 5, 392, this.V4, h2 - 1); poles(true, v2 + 6, 70, CX + 14, v2 - 1); poles(true, v2 + 6, 382, this.S1 + 30, v2 - 1); poles(true, this.V4 + 5, 154, h1 - 3, -1); poles(true, this.V4 + 5, h1 + 14, 498, this.V4 - 1);
    const main = this.ways.filter(q => q.f !== FL.wood && q.b - q.a > 30); for (let k = 0; k < 90; k++) {
      const q = r.pick(main), a = r.int(q.a + 4, q.b - 12), lane = r.chance(.5) ? 0 : Math.max(0, q.w - 2), x = q.v ? q.p + lane : a, z = q.v ? a : q.p + lane; let ok = !inCore(x, z) && !inCore(x + 4, z + 4) && q.w > 3; for (let c = z - 1; c < z + (q.v ? 5 : 3) && ok; c++) for (let b = x - 1; b < x + (q.v ? 3 : 5); b++) if (!inMap(b, c) || W.at[idx(b, c)] || W.kN[idx(b, c)] || W.kW[idx(b, c)] || W.bld[idx(b, c)]) ok = false; if (W.vehs.some(o => Math.abs(o.x - x) < 7 && Math.abs(o.z - z) < 7)) ok = false; if (!ok) { const s = r.chance(.5) ? -1 : q.w, X = q.v ? q.p + s : a, Y = q.v ? a : q.p + s; if (!inCore(X, Y) && !bad(X, Y)) this.obj(r.pick(['bush', 'fern', 'trash', 'cone', 'boxes', 'stump']), X, Y); continue; }
      if (k < 34) this.obj(r.chance(.12) ? 'tuktuk' : 'wreck', x, z, q.v ? (r.chance(.5) ? 0 : 2) : r.chance(.5) ? 1 : 3); else if (W.vehs.length - W.core.v < 34) this.veh(r.pick([0, 0, 1, 1, 3, 3]), x + (q.v ? 1 : 2), z + (q.v ? 2 : 1), q.v ? (r.chance(.5) ? 0 : Math.PI) : r.chance(.5) ? Math.PI / 2 : -Math.PI / 2);
    }
    // ทางตะวันตกมีรถบัสจอดทิ้งไว้
    for (let t = 0, a = 96; t < 12; t++, a -= 6) if (this.free9(a, h1 + 5)) { this.obj('coach', a, h1 + 5, 1, 1); break; }
  }
  private free9(x: number, z: number): boolean { const [w, d] = footprint(OBJS[OBJS.findIndex(o => o.id === 'coach')], 1); for (let b = z; b < z + d; b++) for (let a = x - 1; a < x + w + 1; a++) if (!inMap(a, b) || this.W.at[idx(a, b)]) return false; return true; }
}
/** แถวที่ตั้งกระท่อมพรานหลังเหนือ */
const N_HUT = 112;
