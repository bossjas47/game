/** เครื่องมือวางตึก ถนน ป้าย และต้นไม้ของพื้นที่นอกตัวเมืองเดิม ทุกผืนใช้ร่วมกัน
 *  ผลต้องเหมือนกันทุกเครื่อง: ห้ามใช้ Math.random เวลา หรือตรีโกณ */
import { CORE, CX, FL, MAP } from './const';
import { OBJS, OT, VEHS, footprint } from './defs';
import { Gen, type Front } from './gen';
import { PLANS } from './plans';
import { hash01 } from './rng';
import { idx, type Building, type VehSpawn, type World } from './world';

/** ช่องนี้อยู่ในตัวเมืองเดิมไหม */
export const inCore = (x: number, z: number): boolean => x >= CX && z >= CX && x < CX + CORE && z < CX + CORE;
/** สีป้ายข้างทาง: เขียวบอกทาง น้ำเงินสถานที่ ไม้ และแดงห้ามเข้า */
export const BOARD = [0x1f6a42, 0x2a5a9a, 0x6b4a2c, 0x8a2a20];
export interface Way { v: boolean; p: number; w: number; a: number; b: number; f: number }

export class Ground extends Gen {
  /** ถนนที่ตัดไว้แล้ว: v แนวเหนือ–ใต้ p แถวแรก w กว้าง a–b ช่วงยาว f พื้น */
  ways: Way[] = [];
  /** S ขอบเขตที่วางของได้ · salt แยกลำดับสุ่มของแต่ละผืน · nid เลขวัตถุตัวแรก · occ ตารางจองที่ใช้ร่วมกันหลายผืน */
  constructor(protected W: World, S: number, protected seed: number, salt: number, nid: number, occ?: Uint8Array) { super(W, S, (seed ^ salt) >>> 0, nid, MAP, occ); }
  protected j(n: number): number { return this.r.int(-n, n); }
  protected F(dir: number, line: number, a0: number, a1: number, depth = 20): Front { return { dir, line, a0, a1, depth, zone: 'house' }; }
  protected name(x: number, z: number, n: string, k: string): void { this.W.places.push({ x, z, n, k }); }
  protected lampAt(x: number, z: number, r: number, dx = 0, dz = 1.1): void { if (this.obj('lamp', x, z, r) > 0) this.W.lamps.push({ x: x + .5 + dx, z: z + .5 + dz, r: 10, c: 0xffc070, kind: 'street', b: 0, room: 0 }); }
  protected veh(k: number, x: number, z: number, a = 0): void { this.W.vehs.push({ k, x, z, a, c: this.r.int(0, 7) }); }
  /** ของชิ้นยาวต้องไม่ทะลุผนังหรือรั้ว: ขอนไม้ในสนามเคยยื่นเข้าไปขวางประตูห้องในบ้าน */
  override obj(id: string, x: number, z: number, r = 0, v = this.r.int(0, 255), loot?: string): number {
    const { W } = this, [w, h] = footprint(OBJS[OT(id)], r); if (!this.has(x, z)) return -1; const b = W.bld[idx(x, z)];
    for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) { if (!this.has(i, j)) return -1; const c = idx(i, j); if (W.bld[c] !== b || (!b && ((i > x && W.kW[c]) || (j > z && W.kN[c])))) return -1; }
    return super.obj(id, x, z, r, v, loot);
  }
  /** วางอาคารตรงจุดที่กำหนด เว้นรอบ ๆ ไว้ไม่ให้มีของขวาง */
  protected put(kind: string, x: number, z: number, front: number, pad = 1, floor = -1): Building {
    const p = PLANS[kind].rows, a = (p[0].length - 1) / 2, d = (p.length - 1) / 2, w = front & 1 ? d : a, h = front & 1 ? a : d;
    if (floor >= 0) this.fill(x - pad, z - pad, x + w + pad, z + h + pad, floor); for (let q = z - pad; q < z + h + pad; q++) for (let k = x - pad; k < x + w + pad; k++) if (this.has(k, q)) this.occ[idx(k, q)] = 1;
    return this.build(kind, PLANS[kind], x, z, front, this.r.chance(.5));
  }
  /** ถนน: ถ้าตัดเข้าไปในเขตเมืองเดิมให้ถางของที่ขวางออกก่อน */
  protected road(v: boolean, p: number, wd: number, a: number, b: number, f: number, sh = -1): void {
    const { W } = this, s = sh >= 0 ? 1 : 0, x0 = v ? p - s : a, x1 = v ? p + wd + s : b, z0 = v ? a : p - s, z1 = v ? b : p + wd + s;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { if (!this.has(x, z) || !W.at[idx(x, z)]) continue; for (const id of [...W.at[idx(x, z)]!]) W.removeObj(id); }
    if (s) this.fill(x0, z0, x1, z1, sh, 1); if (v) this.fill(p, a, p + wd, b, f, 1); else this.fill(a, p, b, p + wd, f, 1); this.ways.push({ v, p, w: wd, a, b, f });
  }
  /** เส้นประกลางถนน เว้นช่วงทางแยก */
  protected dash(q: Way, a0 = q.a + 2): void {
    const mid = q.p + q.w / 2, near = (a: number): boolean => this.ways.some(o => o.v !== q.v && a > o.p - 4 && a < o.p + o.w + 4 && q.p + q.w > o.a && q.p < o.b);
    for (let a = a0; a < q.b - 3; a += 6) if (!near(a) && !near(a + 3)) this.W.marks.push(q.v ? [mid - .06, a, .12, 3, 0] : [a, mid - .06, 3, .12, 0]);
  }
  /** บึงหรือสระขอบไม่เรียบ */
  protected pond(cx: number, cz: number, rx: number, rz: number): void {
    for (let z = cz - rz - 2; z <= cz + rz + 2; z++) for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
      if (!this.has(x, z)) continue; const d = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 + (hash01((x >> 1) * 7349 ^ (z >> 1) * 9151 ^ this.seed) - .5) * .22; if (d > 1.28) continue; const i = idx(x, z); if (this.occ[i]) continue;
      this.W.floor[i] = d < 1 ? FL.water : FL.dirt; this.occ[i] = 1;
    }
    for (let k = 0; k < rx; k++) { const x = cx + this.j(rx - 2), z = cz + this.j(rz - 2); if (this.W.floor[idx(x, z)] === FL.water) this.obj('lotus', x, z); }
  }
  protected call(b: Building, n: string, c: number): Building { b.name = b.sign = n; b.signColor = c; return b; }
  /** ป้ายข้างทาง หันหน้าไปทาง r (0 ใต้ 1 ตะวันตก 2 เหนือ 3 ตะวันออก) ถ้าที่ไม่ว่างให้ขยับตามแนวถนน */
  protected board(x: number, z: number, r: number, t: string[], k: 0 | 1 | 2 | 3 = 0): void {
    for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) {
      const a = r & 1 ? x + d : x, b = r & 1 ? z : z + d; if (!this.has(a, b) || inCore(a, b)) continue; const i = idx(a, b), f = this.W.floor[i]; if (this.W.at[i] || this.W.bld[i] || f === FL.asphalt || f === FL.water || f === FL.wood) continue;
      const id = this.obj('sign', a, b, r, k); if (id < 0) continue; this.W.boards.set(id, { t, c: BOARD[k] }); this.occ[i] = 1; return;
    }
  }
  protected empty(x0: number, z0: number, x1: number, z1: number): boolean { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (!this.has(x, z) || this.occ[idx(x, z)] || this.W.at[idx(x, z)]) return false; return true; }
  /** ปักของเรียงเป็นแถว เช่น สวนผลไม้ */
  protected rows(x0: number, z0: number, x1: number, z1: number, step: number, id: string, miss = .08): void { for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) { const X = x + this.r.int(0, 1), Z = z + this.r.int(0, 1), i = idx(X, Z); if (!this.r.chance(miss) && this.has(X, Z) && !this.occ[i] && !this.W.at[i]) this.obj(id, X, Z, this.r.int(0, 3)); } for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (this.has(x, z)) this.occ[idx(x, z)] = 1; }

  /** จอดตรงนี้ได้ไหม: ไม่ทับรั้ว กำแพง ของ หรือน้ำ (รถนอกเมืองวางตรงแกนเสมอ) */
  protected parks(v: VehSpawn): boolean {
    const { W } = this, d = VEHS[v.k], s = Math.abs(v.a) > .8 && Math.abs(v.a) < 2.4, hx = (s ? d.hl : d.hw) + .12, hz = (s ? d.hw : d.hl) + .12;
    for (let z = Math.floor(v.z - hz); z < v.z + hz; z++) for (let x = Math.floor(v.x - hx); x < v.x + hx; x++) { if (!this.has(x, z)) return false; const i = idx(x, z); if (W.bld[i] || W.floor[i] === FL.water || W.block[i] || W.post[i] || (W.kN[i] && z > v.z - hz) || (W.kW[i] && x > v.x - hx)) return false; }
    return true;
  }

  /** กองหินปูนสูง เดินอ้อมเท่านั้น */
  protected crag(x: number, z: number, n: number): void { const { r } = this; for (let k = 0; k < n; k++) { const a = x + r.int(-5, 5), b = z + r.int(-5, 5); if (this.empty(a, b, a + 4, b + 4)) { this.obj('cliff', a, b, r.int(0, 3)); for (let q = 0; q < 3; q++) { const c = a + r.int(-3, 5), d = b + r.int(-3, 5); if (this.empty(c, d, c + 2, d + 2)) this.obj('rock', c, d, r.int(0, 3)); } } } }
  /** รถตั้งแต่คันที่ from: คันที่ทับรั้วหรือของให้ขยับไปที่โล่งใกล้ ๆ ไม่มีที่ก็เอาออก */
  protected tidy(from: number): void {
    const { W } = this, keep = W.vehs.slice(0, from), out: VehSpawn[] = [];
    for (const v of W.vehs.slice(from)) for (let r = 0, ok = false; r < 5 && !ok; r++) for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const n = { ...v, x: v.x + i * r, z: v.z + j * r }; if (!this.parks(n) || out.some(o => Math.abs(o.x - n.x) < 3.4 && Math.abs(o.z - n.z) < 3.4)) continue; out.push(n); ok = true; break; }
    W.vehs = [...keep, ...out];
  }
  /** รื้อของทุกชิ้นในกรอบนี้ออก */
  protected raze(x0: number, z0: number, x1: number, z1: number): void { const { W } = this; for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (this.has(x, z) && W.at[idx(x, z)]) for (const id of [...W.at[idx(x, z)]!]) W.removeObj(id); }
  /** ริมทางตรงนี้วางของไม่ได้: ผิวถนน น้ำ สะพาน รั้ว หรืออาคาร */
  protected bad(x: number, z: number): boolean { const { W } = this; if (!this.has(x, z)) return true; const i = idx(x, z), f = W.floor[i]; return f === FL.asphalt || f === FL.water || f === FL.wood || W.kN[i] > 0 || W.kW[i] > 0 || W.bld[i] > 0; }
}
