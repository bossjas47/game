/** สร้างอำเภอดงร้างจาก seed — ฟังก์ชันนี้ต้องให้ผลเหมือนกันทุกเครื่อง ห้ามใช้ Math.random/เวลา/ตรีโกณ */
import { CORE, E, ES, FL } from './const';
import { OBJS, OT, footprint } from './defs';
import { LEGEND, PLANS, SHOPS, isHome, type Plan } from './plans';
import { Rng, hash01 } from './rng';
import type { Building, Land, Obj } from './world';

interface Placed { x: number; z: number; w: number; d: number }

/** ตารางว่างระหว่างสร้าง กว้างเท่าไรก็ได้ */
export class Grid implements Land {
  floor; kN; kW; sN; sW; bld; room; at: Land['at'];
  objs: Land['objs'] = new Map(); buildings: Land['buildings'] = []; rooms: Land['rooms'] = []; lamps: Land['lamps'] = []; vehs: Land['vehs'] = []; places: Land['places'] = []; marks: Land['marks'] = [];
  spawn = { x: 0, z: 0, b: 0 }; quest = { radio: -1, helix: 0, heliz: 0 };
  constructor(readonly S: number) { const n = S * S; this.floor = new Uint8Array(n); this.kN = new Uint8Array(n); this.kW = new Uint8Array(n); this.sN = new Uint8Array(n); this.sW = new Uint8Array(n); this.bld = new Uint16Array(n); this.room = new Uint16Array(n); this.at = new Array(n); }
  getK(e: number): number { return e & 1 ? this.kW[e >> 1] : this.kN[e >> 1]; }
  setEdge(e: number, k: number, s: number): void { if (e & 1) { this.kW[e >> 1] = k; this.sW[e >> 1] = s; } else { this.kN[e >> 1] = k; this.sN[e >> 1] = s; } }
  addObj(o: Obj): void { this.objs.set(o.id, o); const [w, h] = footprint(OBJS[o.t], o.r); for (let z = o.z; z < o.z + h; z++) for (let x = o.x; x < o.x + w; x++) if (x >= 0 && z >= 0 && x < this.S && z < this.S) (this.at[z * this.S + x] ??= []).push(o.id); }
}

/** ที่ที่ยังใช้หลอดไส้แสงเหลือง นอกจากบ้านคน */
const WARM = ['shack', 'fisher', 'kuti', 'hut', 'ranger', 'eatery', 'salab', 'bunkb', 'sawmill', 'barn'];
export class Gen {
  r: Rng;
  occ: Uint8Array; // 1 = จองแล้ว
  /** ความกว้างประตูรั้วหน้าบ้าน */
  protected gw = 2;
  /** ช่องที่ (x,z) และอยู่ในตารางไหม: ตารางกว้าง T ช่อง แต่วางของได้เฉพาะ S ช่องแรก */
  readonly i = (x: number, z: number): number => z * this.T + x;
  readonly has = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < this.S && z < this.S;
  constructor(public w: Land, readonly S: number, seed: number, public nid = 1, readonly T = S, occ?: Uint8Array) { this.r = new Rng(seed); this.occ = occ ?? new Uint8Array(S * T); }

  fill(x0: number, z0: number, x1: number, z1: number, f: number, occ = 0): void {
    for (let z = Math.max(0, z0); z < Math.min(this.S, z1); z++) for (let x = Math.max(0, x0); x < Math.min(this.S, x1); x++) {
      this.w.floor[this.i(x, z)] = f;
      if (occ) this.occ[this.i(x, z)] = occ;
    }
  }
  free(x0: number, z0: number, x1: number, z1: number): boolean {
    if (x0 < 2 || z0 < 2 || x1 > this.S - 2 || z1 > this.S - 2) return false;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (this.occ[this.i(x, z)]) return false;
    return true;
  }
  obj(id: string, x: number, z: number, r = 0, v = this.r.int(0, 255), loot?: string): number {
    const t = OT(id), [w, h] = footprint(OBJS[t], r);
    for (let zz = z; zz < z + h; zz++) for (let xx = x; xx < x + w; xx++) {
      if (!this.has(xx, zz) || this.w.at[this.i(xx, zz)]) return -1;
      if (OBJS[t].solid && !this.w.bld[this.i(xx, zz)] && this.doorway(xx, zz)) return -1;
    }
    const o = { id: this.nid++, t, x, z, r, v, ...(loot ? { loot } : {}) };
    this.w.addObj(o);
    return o.id;
  }

  /** ช่องนี้ติดประตูหรือไม่ (ห้ามวางของขวาง) */
  doorway(x: number, z: number): boolean {
    const d = (k: number): boolean => k === E.door || k === E.gate || k === E.shutter || k === E.opening;
    const w = this.w;
    return d(w.kN[this.i(x, z)]) || d(w.kW[this.i(x, z)]) || (z + 1 < this.S && d(w.kN[this.i(x, z + 1)])) || (x + 1 < this.S && d(w.kW[this.i(x + 1, z)]));
  }

  /** วางอาคาร หน้าอาคารหันไปทิศ front (0 ใต้, 1 ตะวันตก, 2 เหนือ, 3 ตะวันออก) */
  build(kind: string, plan: Plan, x: number, z: number, front: number, mirror: boolean): Building {
    let g = plan.rows.map(s => s.split(''));
    if (mirror) g = g.map(l => l.slice().reverse());
    for (let k = 0; k < front; k++) {
      const R = g.length, C = g[0].length;
      g = Array.from({ length: C }, (_, r) => Array.from({ length: R }, (_, c) => g[R - 1 - c][r]));
    }
    const W = (g[0].length - 1) / 2, D = (g.length - 1) / 2, w = this.w, r = this.r;
    const b: Building = {
      i: w.buildings.length + 1, kind, name: plan.names ? r.pick(plan.names) : '', x, z, w: W, d: D, front,
      roof: plan.roof, color: r.pick(plan.walls), roofColor: r.pick(plan.roofs), inner: r.pick(plan.inner ?? [0xe4ddcc, 0xd6e0d8, 0xe2d4c4]),
      floors: plan.floors ? r.int(plan.floors, plan.floors + (kind.match(/[01]$/) ? 1 : 0)) : 1,
    };
    if (plan.names) { b.sign = b.name; b.signColor = r.pick(plan.signs!); }
    w.buildings.push(b);

    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
      const k = this.i(x + i, z + j);
      w.floor[k] = plan.floor; w.bld[k] = b.i; this.occ[k] = 1;
    }
    // ขอบ
    const edge = (e: number, ch: string): void => {
      let k: number = E.none, s = 0;
      switch (ch) {
        case '-': case '|': k = E.wall; break;
        case 'w': k = E.window; if (r.chance(.12)) s = ES.broken; else if (r.chance(.06)) s = ES.open; break;
        case 'd': k = E.door; s = r.chance(.16) ? ES.open : r.chance(.1) ? ES.locked : 0; break;
        case 'L': k = E.door; s = ES.locked; break;
        case 'o': k = E.opening; break;
        case 's': k = E.shutter; break;
        case 'g': k = E.glass; if (r.chance(.18)) s = ES.broken; break;
        case 'x': k = E.mesh; break;
        default: return;
      }
      w.setEdge(e, k, s);
    };
    // ประตูม้วนเปิดพร้อมกันทั้งแผง
    const shutterOpen = r.chance(.45);
    for (let R = 0; R <= D * 2; R++) for (let C = 0; C <= W * 2; C++) {
      const ch = g[R][C];
      if (R % 2 === 0 && C % 2 === 1) { edge(this.i(x + (C - 1) / 2, z + R / 2) * 2, ch); if (ch === 's' && shutterOpen) w.sN[this.i(x + (C - 1) / 2, z + R / 2)] = ES.open; }
      else if (R % 2 === 1 && C % 2 === 0) { edge(this.i(x + C / 2, z + (R - 1) / 2) * 2 + 1, ch); if (ch === 's' && shutterOpen) w.sW[this.i(x + C / 2, z + (R - 1) / 2)] = ES.open; }
    }
    // เฟอร์นิเจอร์
    const T = (i: number, j: number): string => (i >= 0 && j >= 0 && i < W && j < D ? g[j * 2 + 1][i * 2 + 1] : '#');
    const used = new Uint8Array(W * D);
    const hard = (i: number, j: number, dir: number): boolean => {
      // มีผนังทึบด้านทิศ dir ของช่องหรือไม่ (0 เหนือ, 1 ตะวันออก, 2 ใต้, 3 ตะวันตก)
      const X = x + i, Z = z + j;
      const k = dir === 0 ? w.kN[this.i(X, Z)] : dir === 2 ? w.kN[this.i(X, Z + 1)] : dir === 3 ? w.kW[this.i(X, Z)] : w.kW[this.i(X + 1, Z)];
      return k === E.wall || k === E.window || k === E.mesh || k === E.glass;
    };
    const pending: { ch: string; i: number; j: number; rot: number }[] = [];
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
      const ch = T(i, j);
      if (used[j * W + i] || !LEGEND[ch]) continue;
      const od = OBJS[OT(LEGEND[ch])];
      let fw = od.w, fd = od.d;
      const fits = (a: number, c: number): boolean => {
        for (let q = 0; q < c; q++) for (let p = 0; p < a; p++) if (T(i + p, j + q) !== ch || i + p >= W || j + q >= D || used[(j + q) * W + i + p]) return false;
        return true;
      };
      let odd = false;
      if (!fits(fw, fd)) { if (fits(fd, fw)) { [fw, fd] = [fd, fw]; odd = true; } else continue; }
      for (let q = 0; q < fd; q++) for (let p = 0; p < fw; p++) used[(j + q) * W + i + p] = 1;
      const cand = od.w === od.d ? [0, 1, 2, 3] : odd ? [1, 3] : [0, 2];
      let best = cand[0], bs = -1;
      for (const c of cand) {
        // หลังของวัตถุเมื่อหมุน c: 0 เหนือ, 1 ตะวันออก, 2 ใต้, 3 ตะวันตก
        let s = 0;
        const n = c & 1 ? fd : fw;
        for (let q = 0; q < n; q++) {
          const bi = c === 1 ? i + fw - 1 : c === 3 ? i : i + q, bj = c === 0 ? j : c === 2 ? j + fd - 1 : j + q;
          const fi = c === 1 ? i - 1 : c === 3 ? i + fw : i + q, fj = c === 0 ? j + fd : c === 2 ? j - 1 : j + q;
          if (od.o === 'wall') { if (hard(bi, bj, c)) s += 4; }
          const ft = T(fi, fj), front2 = hard(c === 1 ? i : c === 3 ? i + fw - 1 : fi, c === 0 ? j + fd - 1 : c === 2 ? j : fj, (c + 2) % 4);
          if (!front2 && (ft === '.' || ft === 'h' || ft === 'z')) s += 1.5;
          else if (!front2) s += .3;
        }
        s /= n;
        if (od.o === 'front' && c === front) s += 6;
        if (s > bs) { bs = s; best = c; }
      }
      pending.push({ ch, i, j, rot: best });
    }
    for (const p of pending) {
      const id = LEGEND[p.ch];
      if (id === 'sdesk') {
        const bd = pending.filter(q => q.ch === 'Q').sort((a, c) => Math.abs(a.i - p.i) + Math.abs(a.j - p.j) - Math.abs(c.i - p.i) - Math.abs(c.j - p.j))[0];
        if (bd) p.rot = front % 2 === 0 ? (bd.i < p.i ? 1 : 3) : (bd.j < p.j ? 2 : 0);
      }
      const loot = plan.loot?.[id];
      this.obj(id, x + p.i, z + p.j, p.rot, r.int(0, 255), loot);
    }
    return b;
  }

  /** รั้วรอบพื้นที่ เว้นประตูไว้ */
  fence(x0: number, z0: number, x1: number, z1: number, kind: number, gate: { side: number; at: number; w: number }): void {
    const put = (x: number, z: number, west: boolean, side: number, a: number): void => {
      if (!this.has(x, z)) return;
      const e = this.i(x, z) * 2 + (west ? 1 : 0);
      if (this.w.getK(e) !== E.none) return;
      if (side === gate.side && a >= gate.at && a < gate.at + gate.w) { this.w.setEdge(e, E.gate, this.r.chance(.5) ? ES.open : 0); return; }
      this.w.setEdge(e, kind, 0);
    };
    for (let x = x0; x < x1; x++) { put(x, z0, false, 2, x); put(x, z1, false, 0, x); }
    for (let z = z0; z < z1; z++) { put(x0, z, true, 1, z); put(x1, z, true, 3, z); }
  }
  /** วางของกระจายในสนาม */
  yard(x0: number, z0: number, x1: number, z1: number, n: number, list: string[]): void {
    const { w, r } = this;
    for (let k = 0; k < n; k++) {
      const x = r.int(x0, x1 - 1), z = r.int(z0, z1 - 1);
      if (!this.has(x, z) || w.bld[this.i(x, z)] || w.floor[this.i(x, z)] === FL.asphalt || w.floor[this.i(x, z)] === FL.concrete || w.floor[this.i(x, z)] === FL.sidewalk) continue;
      this.obj(r.pick(list), x, z, r.int(0, 3));
    }
  }
  /** วางอาคารบนแปลงริมถนน เว้นหน้า ข้าง หลัง คืน null ถ้าไม่ว่าง */
  lot(f: Front, a: number, kind: string, fm: number, sm: number, bm: number, yard: number, fence: number): Lot | null {
    const { w, r } = this, p = PLANS[kind].rows, W = (p[0].length - 1) / 2, D = (p.length - 1) / 2, LW = W + sm * 2, LD = D + fm + bm;
    const [x0, z0, x1, z1] = rect(f, a, a + LW, 0, LD);
    if (a + LW > f.a1 || !this.free(x0, z0, x1, z1)) return null;
    if (yard >= 0) this.fill(x0, z0, x1, z1, yard);
    const [bx, bz] = rect(f, a + sm, a + sm + W, fm, fm + D);
    const b = this.build(kind, PLANS[kind], bx, bz, f.dir, r.chance(.5));
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) this.occ[this.i(x, z)] = 1;
    if (fence) {
      // ประตูรั้วตรงกับประตูหน้าบ้าน
      let ga = a + sm + (W >> 1);
      const line = f.dir === 0 ? bz + b.d : bz;
      for (let k = 0; k < W; k++) {
        const e = f.dir % 2 === 0 ? this.i(bx + k, line) * 2 : this.i(f.dir === 3 ? bx + b.w : bx, bz + k) * 2 + 1;
        if (w.getK(e) === E.door) { ga = (f.dir % 2 === 0 ? bx : bz) + k; break; }
      }
      this.fence(x0, z0, x1, z1, fence, { side: f.dir, at: ga, w: this.gw });
      const [px0, pz0, px1, pz1] = rect(f, ga, ga + 2, 0, fm);
      this.fill(px0, pz0, px1, pz1, FL.concrete);
    }
    return { b, w: LW, lot: [x0, z0, x1, z1] };
  }
}

/** แปลงพิกัดตามแนวถนน (a) และความลึกจากถนน (d) เป็นสี่เหลี่ยมบนแผนที่ */
export interface Lot { b: Building; w: number; lot: [number, number, number, number] }
export interface Front { dir: number; line: number; a0: number; a1: number; depth: number; zone: 'shop' | 'house' | 'big' | 'farm' }
export const rect = (f: Front, a0: number, a1: number, d0: number, d1: number): [number, number, number, number] => {
  switch (f.dir) {
    case 0: return [a0, f.line - d1, a1, f.line - d0];
    case 2: return [a0, f.line + d0, a1, f.line + d1];
    case 3: return [f.line - d1, a0, f.line - d0, a1];
    default: return [f.line + d0, a0, f.line + d1, a1];
  }
};

/** แนวถนนและคลองที่ต่อออกไปนอกเมือง: h1 ทางหลวง h2 ถนนตะวันตก–ออก v2 ถนนเหนือ–ใต้ cx แนวคลองทุกแถว */
export interface Roads { h1: number; h2: number; v2: number; cx: number[] }
/** ตัวเมืองดงร้างกว้าง 256 ช่อง: ห้องที่เปิดเล่นอยู่อ้างเลขวัตถุจากตรงนี้ ห้ามเปลี่ยนลำดับการสุ่ม */
export function town(seed: number): Grid & { road: Roads } {
  const w = new Grid(CORE), g = new Gen(w, CORE, seed), { r, i: idx, has: inMap } = g;
  // ───── ภูมิประเทศ: หญ้า ดิน คลอง ─────
  for (let z = 0; z < CORE; z++) for (let x = 0; x < CORE; x++) {
    const n = hash01((x >> 3) * 73856093 ^ (z >> 3) * 19349663 ^ seed) * .6 + hash01(x * 83492791 ^ z * 2971215073 ^ seed) * .4;
    w.floor[idx(x, z)] = n > .8 ? FL.dirt : FL.grass;
  }
  const cx: number[] = [];
  let c = r.int(225, 231), tgt = c;
  for (let z = 0; z < CORE; z++) {
    if (z % 24 === 0) tgt = r.int(222, 233);
    if (z % 5 === 0 && c !== tgt) c += c < tgt ? 1 : -1;
    cx[z] = c;
    g.fill(c - 1, z, c + 8, z + 1, FL.dirt, 1);
    g.fill(c, z, c + 7, z + 1, FL.water, 1);
  }

  // ───── ถนน ─────
  const j = (): number => r.int(-2, 2);
  const V1 = 60 + j(), V2 = 124 + j(), V3 = 187 + j();
  const H0 = 27 + j(), H1 = 62 + j(), H2 = 118 + j(), H3 = 166 + j(), H4 = 206 + j();
  const WW = { v1: 4, v2: 6, v3: 4, h0: 4, h1: 8, h2: 5, h3: 5, h4: 4 };
  const SW = 2; // ทางเท้า
  type Road = { v: boolean; p: number; w: number; a: number; b: number; walk: boolean };
  const roads: Road[] = [
    { v: false, p: H1, w: WW.h1, a: 0, b: CORE, walk: false },
    { v: true, p: V2, w: WW.v2, a: 14, b: 242, walk: true },
    { v: false, p: H2, w: WW.h2, a: 24, b: CORE, walk: true },
    { v: false, p: H3, w: WW.h3, a: 24, b: 224, walk: true },
    { v: true, p: V1, w: WW.v1, a: H0, b: H4 + WW.h4, walk: false },
    { v: true, p: V3, w: WW.v3, a: H0, b: H4 + WW.h4, walk: false },
    { v: false, p: H0, w: WW.h0, a: V1, b: V3 + WW.v3, walk: false },
    { v: false, p: H4, w: WW.h4, a: V1, b: V3 + WW.v3, walk: false },
  ];
  for (const q of roads) if (q.walk) {
    if (q.v) g.fill(q.p - SW, q.a, q.p + q.w + SW, q.b, FL.sidewalk, 1); else g.fill(q.a, q.p - SW, q.b, q.p + q.w + SW, FL.sidewalk, 1);
  }
  // ไหล่ทางหลวงเป็นกรวด
  g.fill(0, H1 - 1, CORE, H1 + WW.h1 + 1, FL.gravel, 1);
  for (const q of roads) { if (q.v) g.fill(q.p, q.a, q.p + q.w, q.b, FL.asphalt, 1); else g.fill(q.a, q.p, q.b, q.p + q.w, FL.asphalt, 1); }
  // เส้นจราจรและทางม้าลาย
  const cross = (v: boolean, at: number): boolean => roads.some(o => o.v !== v && at > o.p - 5 && at < o.p + o.w + 5);
  for (const q of roads.slice(0, 4)) {
    const mid = q.p + q.w / 2;
    for (let a = q.a + 2; a < q.b - 4; a += 6) {
      if (cross(q.v, a) || cross(q.v, a + 3)) continue;
      if (q.p === H1) for (const e of [-.14, .14]) w.marks.push(q.v ? [mid + e - .05, a, .1, 6, 1] : [a, mid + e - .05, 6, .1, 1]);
      else w.marks.push(q.v ? [mid - .06, a, .12, 3, 0] : [a, mid - .06, 3, .12, 0]);
      if (q.p === H1) for (const e of [.35, q.w - .47]) w.marks.push([a, q.p + e, 6, .12, 0]);
    }
  }
  for (const v of [roads[1]]) for (const h of [roads[0], roads[2], roads[3]]) for (const s of [-3.4, h.w + 1]) for (let k = 0; k < v.w / .8 - 1; k++) w.marks.push([v.p + .35 + k * .8, h.p + s, .42, 2.4, 0]);
  // สะพานมีราวกันตก
  for (const [p, wd] of [[H1, WW.h1], [H2, WW.h2]]) {
    for (let x = cx[p] - 2; x < cx[p] + 9; x++) for (const z of [p, p + wd]) if (inMap(x, z)) w.setEdge(idx(x, z) * 2, E.rail, 0);
  }

  // ───── แปลงที่ดินริมถนน ─────
  const big: string[] = r.shuffle(['clinic', 'police', 'school', 'market', 'office', 'mart', 'hardware', 'workshop']);
  const placedBig = new Set<string>();
  const homes: { b: Building; lot: [number, number, number, number] }[] = [];
  const shopBag: string[] = [];
  const nextShop = (): string => {
    if (!shopBag.length) shopBag.push(...r.shuffle([...SHOPS, 'grocery', 'noodle', 'noodle']));
    return shopBag.pop()!;
  };
  // หน้าต่างแปลง: dir = ทิศที่หน้าอาคารหัน; rect() กลับทิศ 1/3 ให้ตรงกับการหมุนแปลน
  const F = (dir: number, line: number, a0: number, a1: number, depth: number, zone: Front['zone']): Front => ({ dir, line, a0, a1, depth, zone });
  const v1r = V1 + WW.v1, v2r = V2 + WW.v2 + SW, v3r = V3 + WW.v3, v2l = V2 - SW;
  const h1b = H1 + WW.h1 + 1, h2t = H2 - SW, h2b = H2 + WW.h2 + SW, h3t = H3 - SW, h3b = H3 + WW.h3 + SW;

  // อาคารใหญ่ก่อน (หาที่ว่างจากรายการหน้าถนนที่เหมาะ)
  const bigFronts: Front[] = r.shuffle([
    F(0, h2t, v1r + 2, v2l - 14, 30, 'big'), F(0, h2t, v2r + 12, V3 - 2, 30, 'big'),
    F(2, h2b, v1r + 2, v2l - 14, 30, 'big'), F(2, h2b, v2r + 12, V3 - 2, 30, 'big'),
    F(2, h1b, v1r + 2, v2l - 2, 30, 'big'), F(2, h1b, v2r + 2, V3 - 2, 30, 'big'),
    F(0, h3t, v1r + 2, v2l - 14, 30, 'big'), F(0, h3t, v2r + 12, V3 - 2, 30, 'big'),
    F(2, h3b, v1r + 2, v2l - 2, 28, 'big'), F(2, h3b, v2r + 2, V3 - 2, 28, 'big'),
    F(0, H1 - 1, v1r + 2, v2l - 2, 26, 'big'), F(0, H1 - 1, v2r + 2, V3 - 2, 26, 'big'),
  ]);
  const MARG: Record<string, [number, number, number, number]> = {
    clinic: [6, 3, 3, FL.concrete], police: [5, 3, 3, FL.concrete], school: [13, 3, 3, FL.dirt], market: [2, 2, 2, FL.concrete],
    office: [9, 4, 6, FL.concrete], mart: [5, 1, 1, FL.concrete], hardware: [4, 2, 3, FL.concrete], workshop: [5, 1, 3, FL.gravel],
    warehouse: [6, 2, 3, FL.gravel],
  };
  const decorateBig = (k: string, q: { b: Building; lot: [number, number, number, number] }, f: Front): void => {
    const [x0, z0, x1, z1] = q.lot, m = MARG[k][0];
    const [fx0, fz0, fx1, fz1] = rect(f, f.dir % 2 ? z0 : x0, f.dir % 2 ? z1 : x1, 0, m);
    w.places.push({ x: q.b.x + q.b.w / 2, z: q.b.z + q.b.d / 2, n: q.b.name, k });
    if (k === 'office' || k === 'school') {
      const mx = (fx0 + fx1) >> 1, mz = (fz0 + fz1) >> 1;
      g.obj('flag', f.dir % 2 ? (f.dir === 3 ? fx0 + 2 : fx1 - 3) : mx, f.dir % 2 ? mz : f.dir === 0 ? fz0 + 2 : fz1 - 3);
      if (k === 'school') { w.quest.helix = mx + .5; w.quest.heliz = mz + .5; }
      g.yard(x0 + 1, z0 + 1, x1 - 1, z1 - 1, 9, ['mango', 'raintree', 'bush', 'bench', 'trash']);
    }
    if (k === 'office') {
      const [ax, az] = rect(f, (f.dir % 2 ? z1 : x1) - 3, (f.dir % 2 ? z1 : x1) - 1, m + q.b.d * (f.dir % 2 ? 0 : 1) + 2 + (f.dir % 2 ? q.b.w : 0), m + (f.dir % 2 ? q.b.w : q.b.d) + 4);
      g.obj('mast', ax, az);
      const rad = [...w.objs.values()].find(o => o.t === OT('radio'));
      if (rad) w.quest.radio = rad.id;
    }
    const lots = k === 'market' ? 5 : k === 'school' ? 0 : 3;
    for (let n = 0; n < lots; n++) {
      const vx = r.int(fx0 + 1, Math.max(fx0 + 1, fx1 - 4)), vz = r.int(fz0, Math.max(fz0, fz1 - 4));
      if (n === 0 && k !== 'market') w.vehs.push({ k: k === 'police' || k === 'hardware' ? 0 : r.pick([0, 1, 1, 3]), x: vx + 1.5, z: vz + 2, a: f.dir % 2 ? Math.PI / 2 : 0, c: r.int(0, 7) });
      else g.obj(r.pick(['bike', 'bike', 'trash', 'cart', 'cone']), vx, vz, r.int(0, 3));
    }
    if (k === 'market') {
      g.yard(x0, z0, x1, z1, 6, ['trash']);
      for (let n = 0; n < 6; n++) g.obj(r.pick(['cart', 'umbrella', 'crate']), r.int(fx0, fx1 - 3), r.int(fz0, fz1 - 2), f.dir);
    }
    if (k === 'clinic') { g.obj('barrier', fx0 + 2, fz0 + 1, f.dir); g.obj('barrier', fx1 - 5, fz0 + 1, f.dir); g.obj('watertank', x0 + 1, z0 + 1); }
    if (k === 'police') { g.obj('booth', fx0 + 1, fz0 + 1, f.dir); g.obj('barrier', fx1 - 5, fz1 - 2, f.dir); }
    if (k === 'workshop') { g.obj('wreck', fx0 + 1, fz0, 0); g.obj('tires', fx1 - 2, fz1 - 2); g.obj('barrel', fx1 - 3, fz1 - 2); }
    if (k === 'hardware') { g.obj('lumber', fx0 + 1, fz1 - 2); g.obj('sacks', fx1 - 2, fz1 - 2); }
  };
  for (const k of big) {
    const [fm, sm, bm, yard] = MARG[k];
    out: for (let pass = 0; pass < 2; pass++) for (const f of r.shuffle(bigFronts.slice())) {
      const tries: number[] = [];
      for (let a = f.a0; a < f.a1; a += 3) tries.push(a);
      for (const a of r.shuffle(tries)) {
        const q = g.lot(f, a, k, fm, sm, bm, yard, k === 'school' || k === 'office' ? E.blockwall : 0);
        if (q) { decorateBig(k, q, f); placedBig.add(k); break out; }
      }
    }
  }
  // ปั๊มน้ำมันริมทางหลวง
  for (const f of r.shuffle([F(0, H1 - 1, v3r + 2, cx[H1] - 4, 26, 'big'), F(2, h1b, v3r + 2, cx[H1] - 4, 26, 'big'), F(0, H1 - 1, 14, V1 - 2, 26, 'big'), F(2, h1b, 14, V1 - 2, 26, 'big')])) {
    const a = r.int(f.a0, Math.max(f.a0, f.a1 - 24));
    const [x0, z0, x1, z1] = rect(f, a, a + 22, 0, 20);
    if (!g.free(x0, z0, x1, z1)) continue;
    g.fill(x0, z0, x1, z1, FL.concrete);
    const [bx, bz] = rect(f, a + 1, a + 9, 13, 19);
    const b = g.build('gasshop', PLANS.gasshop, bx, bz, f.dir, false);
    const [kx, kz] = rect(f, a + 6, a + 16, 3, 9);
    g.build('canopy', PLANS.canopy, kx, kz, f.dir, false);
    for (const da of [2, 5, 8]) g.obj('pump', kx + da - (da === 8 ? 1 : 0), kz + 2 + (da % 2), f.dir);
    w.places.push({ x: kx + 5, z: kz + 3, n: b.name, k: 'gas' });
    w.vehs.push({ k: 0, x: x0 + 17.5, z: (z0 + z1) / 2 + (f.dir ? 5 : -5), a: 0, c: r.int(0, 7) });
    g.obj('barrel', bx + 9, bz + 1); g.obj('tires', bx + 9, bz + 3);
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) g.occ[idx(x, z)] = 1;
    break;
  }
  // วัด: ฝั่งตะวันตกหรือข้ามคลอง
  temple: for (const f of r.shuffle([F(0, h2t, 24, V1 - 1, 34, 'big'), F(2, h3b, 24, V1 - 1, 34, 'big'), F(2, h2b, 24, V1 - 1, 34, 'big'), F(0, h2t, v3r + 1, cx[H2] - 2, 34, 'big'), F(2, h3b, v1r + 1, v2l - 1, 34, 'big'), F(2, h3b, v2r + 1, V3 - 1, 34, 'big')])) {
    for (let a = f.a0 + r.int(0, 2); a + 32 <= f.a1; a += 2) {
      const [x0, z0, x1, z1] = rect(f, a, a + 32, 0, 32);
      if (!g.free(x0, z0, x1, z1)) continue;
      g.fill(x0, z0, x1, z1, FL.concrete);
      const [bx, bz] = rect(f, a + 4, a + 13, 12, 24);
      const b = g.build('temple', PLANS.temple, bx, bz, f.dir, false);
      const [sx, sz] = rect(f, a + 19, a + 25, 6, 11);
      g.build('sala', PLANS.sala, sx, sz, f.dir, false);
      const [ex, ez] = rect(f, a + 19, a + 25, 18, 23);
      g.build('sala', PLANS.sala, ex, ez, f.dir, false);
      for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { g.occ[idx(x, z)] = 1; if (!w.bld[idx(x, z)] && (x < x0 + 3 || x > x1 - 4 || z < z0 + 3 || z > z1 - 4)) w.floor[idx(x, z)] = FL.grass; }
      g.fence(x0, z0, x1, z1, E.blockwall, { side: f.dir, at: a + 7, w: 3 });
      g.yard(x0 + 1, z0 + 1, x1 - 1, z1 - 1, 26, ['raintree', 'coconut', 'bush', 'plant', 'mango']);
      g.obj('jar', bx - 2, bz + 3); g.obj('jar', bx - 2, bz + 5); g.obj('watertank', x1 - 3, z0 + 2);
      w.places.push({ x: b.x + 4, z: b.z + 6, n: b.name, k: 'temple' });
      break temple;
    }
  }
  // โรงสีนอกเมือง
  {
    const fs = [F(0, h2t, v3r + 2, cx[H2] - 3, 24, 'big'), F(2, h2b, v3r + 2, cx[H2] - 3, 24, 'big'), F(0, h3t, v3r + 2, 224, 24, 'big')];
    for (const f of r.shuffle(fs)) {
      const [fm, sm, bm, yard] = MARG.warehouse;
      const q = g.lot(f, f.a0 + r.int(0, 4), 'warehouse', fm, sm, bm, yard, E.mesh);
      if (q) { w.places.push({ x: q.b.x + 7, z: q.b.z + 4, n: q.b.name, k: 'warehouse' }); w.vehs.push({ k: 0, x: q.lot[0] + 4, z: f.dir ? q.lot[1] + 3 : q.lot[3] - 3, a: 0, c: 3 }); g.yard(...q.lot, 5, ['hay', 'crate', 'barrel']); break; }
    }
  }

  // ตึกแถวริมถนนสายหลัก
  const shopFronts: Front[] = [
    F(3, v2l, h1b + 3, h2t - 2, 14, 'shop'), F(1, v2r, h1b + 3, h2t - 2, 14, 'shop'),
    F(3, v2l, h2b + 2, h3t - 2, 14, 'shop'), F(1, v2r, h2b + 2, h3t - 2, 14, 'shop'),
    F(0, h2t, v1r + 2, v2l - 1, 13, 'shop'), F(2, h2b, v2r + 1, V3 - 2, 13, 'shop'),
    F(0, h2t, v2r + 1, V3 - 2, 13, 'shop'), F(2, h2b, v1r + 2, v2l - 1, 13, 'shop'),
  ];
  let shops = 0;
  shopFronts.forEach((f, fi) => {
    let a = f.a0 + r.int(0, 2), run = 0;
    const max = fi < 4 ? 99 : 6;
    let placed = 0;
    while (a + 5 <= f.a1 && placed < max) {
      const k = nextShop() + r.int(0, 1);
      const [x0, z0, x1, z1] = rect(f, a, a + 5, 0, 12);
      if (!g.free(x0, z0, x1, z1)) { a++; run = 0; continue; }
      const [bx, bz] = rect(f, a, a + 5, 0, 10);
      g.build(k, PLANS[k], bx, bz, f.dir, r.chance(.5));
      const [ax, az, ax1, az1] = rect(f, a, a + 5, 10, 12);
      g.fill(ax, az, ax1, az1, FL.concrete, 1);
      if (r.chance(.55)) g.obj(r.pick(['trash', 'jar', 'crate', 'plant', 'boxes']), r.int(ax, ax1 - 1), r.int(az, az1 - 1), r.int(0, 3));
      a += 5; run++; placed++; shops++;
      if (run >= 3 && r.chance(.35)) { a += r.int(2, 3); run = 0; }
    }
  });

  // บ้านเรือน
  const houseFronts: Front[] = [];
  const addH = (v: boolean, p: number, wd: number, a0: number, a1: number, walk: number): void => {
    if (v) { houseFronts.push(F(3, p - walk, a0, a1, 18, 'house'), F(1, p + wd + walk, a0, a1, 18, 'house')); }
    else { houseFronts.push(F(0, p - walk, a0, a1, 18, 'house'), F(2, p + wd + walk, a0, a1, 18, 'house')); }
  };
  addH(true, V1, WW.v1, H0, H4 + WW.h4, 0); addH(true, V3, WW.v3, H0, H4 + WW.h4, 0);
  addH(false, H0, WW.h0, V1, V3 + WW.v3, 0); addH(false, H4, WW.h4, V1, V3 + WW.v3, 0);
  addH(false, H3, WW.h3, 26, 222, SW); addH(false, H2, WW.h2, 26, 222, SW);
  addH(true, V2, WW.v2, 15, H1 - 4, SW); addH(true, V2, WW.v2, h3b + 2, 240, SW);
  for (const f of houseFronts) {
    let a = f.a0 + r.int(0, 3);
    while (a < f.a1 - 8) {
      const kind = r.pick(['house1', 'house1', 'house2', 'house2', 'house3', 'shack']);
      const fm = r.int(3, 5), sm = r.int(1, 2), bm = r.int(2, 3);
      const fence = kind === 'shack' ? (r.chance(.5) ? E.lowfence : 0) : r.pick([E.blockwall, E.blockwall, E.lowfence, E.lowfence, E.mesh, 0]);
      const q = g.lot(f, a, kind, fm, sm, bm, r.chance(.6) ? FL.grass : FL.dirt, fence);
      if (!q) { a += 2; continue; }
      homes.push({ b: q.b, lot: q.lot });
      g.yard(...q.lot, r.int(5, 9), ['mango', 'banana', 'coconut', 'bush', 'bush', 'plant', 'jar', 'bike', 'trash', 'boxes']);
      const [sx, sz] = rect(f, a, a + 1, 0, 1);
      if (r.chance(.4)) g.obj('spirit', sx, sz, f.dir);
      if (r.chance(.16)) { const [vx, vz, vx1, vz1] = rect(f, a, a + 4, 0, fm); w.vehs.push({ k: r.pick([1, 3, 3, 0, 2]), x: (vx + vx1) / 2, z: (vz + vz1) / 2, a: f.dir % 2 ? Math.PI / 2 : 0, c: r.int(0, 7) }); }
      a += q.w + r.int(0, 3);
    }
  }

  // ───── ทุ่งนา สวน ป่า ─────
  const inTown = (x: number, z: number): boolean => g.occ[idx(x, z)] !== 0;
  for (let k = 0; k < 110; k++) {
    const x0 = r.chance(.45) ? r.int(236, 250) - 4 : r.chance(.5) ? r.int(2, 40) : r.int(4, 238), z0 = x0 > 40 && x0 < 215 ? (r.chance(.5) ? r.int(214, 240) : r.int(2, 12)) : r.int(2, 240);
    const W = r.int(8, 15), D = r.int(8, 15);
    if (!g.free(x0, z0, x0 + W, z0 + D)) continue;
    g.fill(x0, z0, x0 + W, z0 + D, FL.dirt, 1);
    if (r.chance(.72)) { g.fill(x0 + 1, z0 + 1, x0 + W - 1, z0 + D - 1, FL.paddy, 1); if (r.chance(.5)) g.obj('scare', x0 + (W >> 1), z0 + (D >> 1), r.int(0, 3)); }
    else for (let z = z0 + 1; z < z0 + D - 1; z += 3) for (let x = x0 + 1; x < x0 + W - 1; x += 3) g.obj('banana', x, z, r.int(0, 3));
    if (r.chance(.4)) g.obj('hay', x0 + W, z0 + D - 2);
  }
  for (let k = 0; k < 2100; k++) {
    const x = r.int(2, CORE - 3), z = r.int(2, CORE - 3), i = idx(x, z);
    if (w.at[i] || w.bld[i] || w.kN[i] || w.kW[i]) continue;
    const f = w.floor[i];
    if (f !== FL.grass && f !== FL.dirt) continue;
    const edge = Math.min(x, z, CORE - 1 - x, CORE - 1 - z), town = inTown(x, z);
    if (town && !r.chance(.1)) continue;
    if (!town && edge > 26 && !r.chance(.5)) continue;
    const nearWater = Math.abs(x - cx[z] - 3) < 8;
    g.obj(nearWater ? r.pick(['bamboo', 'bamboo', 'coconut', 'bush']) : edge < 14 ? r.pick(['raintree', 'bamboo', 'mango', 'bush', 'coconut']) : r.pick(['bush', 'bush', 'mango', 'coconut', 'banana', 'raintree', 'bamboo']), x, z, r.int(0, 3));
  }
  for (let z = 4; z < CORE - 4; z += r.int(3, 7)) { const x = cx[z] + r.int(1, 5); if (w.floor[idx(x, z)] === FL.water) g.obj('lotus', x, z); }

  // ───── เสาไฟ ไฟถนน ของริมทาง ─────
  const roadside = (q: Road): void => {
    const off = q.walk ? 1 : 1;
    let n = 0;
    for (let a = q.a + 6; a < q.b - 4; a += 13) {
      const side = q.w + off - 1, x = q.v ? q.p + side + (q.walk ? 1 : 0) : a, z = q.v ? a : q.p + side + (q.walk ? 1 : 0);
      if (!inMap(x, z) || w.floor[idx(x, z)] === FL.asphalt || w.floor[idx(x, z)] === FL.water || w.kN[idx(x, z)] || w.kW[idx(x, z)]) continue;
      g.obj('pole', x, z, q.v ? 1 : 0, n);
      const lx = q.v ? q.p - off - (q.walk ? 0 : 0) : a + 6, lz = q.v ? a + 6 : q.p - off;
      if ((q.walk || q.p === H1) && inMap(lx, lz) && w.floor[idx(lx, lz)] !== FL.asphalt && w.floor[idx(lx, lz)] !== FL.water && g.obj('lamp', lx, lz, q.v ? 3 : 0) > 0)
        w.lamps.push({ x: lx + .5 + (q.v ? 1.1 : 0), z: lz + .5 + (q.v ? 0 : 1.1), r: 10, c: 0xffc070, kind: 'street', b: 0, room: 0 });
      n++;
    }
  };
  roads.slice(0, 4).forEach(roadside);
  for (let k = 0; k < 90; k++) {
    const q = r.pick(roads), a = r.int(q.a + 4, q.b - 5), s = r.chance(.5) ? -1 : q.w;
    const x = q.v ? q.p + s : a, z = q.v ? a : q.p + s, i = idx(x, z);
    if (!inMap(x, z) || w.floor[i] === FL.asphalt || w.floor[i] === FL.water || w.kN[i] || w.kW[i]) continue;
    g.obj(r.pick(['trash', 'trash', 'bike', 'bench', 'cone', 'boxes', 'cart']), x, z, q.v ? 1 : 0);
  }
  // ซากรถบนถนน + รถที่ยังขับได้
  for (let k = 0; k < 60; k++) {
    const q = r.pick(roads), a = r.int(q.a + 8, q.b - 12), lane = r.chance(.5) ? 0 : q.w - 2;
    const x = q.v ? q.p + lane : a, z = q.v ? a : q.p + lane;
    let ok = true;
    for (let zz = z - 1; zz < z + (q.v ? 5 : 3); zz++) for (let xx = x - 1; xx < x + (q.v ? 3 : 5); xx++) if (!inMap(xx, zz) || w.at[idx(xx, zz)] || w.kN[idx(xx, zz)] || w.kW[idx(xx, zz)]) ok = false;
    if (w.vehs.some(v => Math.abs(v.x - x) < 6 && Math.abs(v.z - z) < 6)) ok = false;
    if (!ok) continue;
    if (k < 30) g.obj(r.chance(.16) ? 'tuktuk' : 'wreck', x, z, q.v ? (r.chance(.5) ? 0 : 2) : r.chance(.5) ? 1 : 3);
    else if (w.vehs.length < 26) w.vehs.push({ k: r.pick([0, 0, 1, 1, 2, 3, 3]), x: x + (q.v ? 1 : 2), z: z + (q.v ? 2 : 1), a: q.v ? (r.chance(.5) ? 0 : Math.PI) : (r.chance(.5) ? Math.PI / 2 : -Math.PI / 2), c: r.int(0, 7) });
  }
  w.vehs = w.vehs.filter(v => {
    for (let zz = Math.floor(v.z - 1.2); zz <= v.z + 1.2; zz++) for (let xx = Math.floor(v.x - 1.2); xx <= v.x + 1.2; xx++) {
      if (!inMap(xx, zz)) return false;
      const i = idx(xx, zz);
      if (w.bld[i] || w.floor[i] === FL.water || (w.at[i] ?? []).some(id => OBJS[w.objs.get(id)!.t].solid)) return false;
    }
    return true;
  });
  // ป้ายต้อนรับ
  g.obj('buoy', V2 - 3, H1 - 3, 0, 1); g.obj('sign', 6, H1 - 2, 3, 0); g.obj('sign', CORE - 8, H1 + WW.h1 + 1, 1, 0);

  finishRooms(w, CORE);

  // ───── จุดเริ่ม: บ้านหลังหนึ่งในซอย ─────
  const cand = homes.filter(h => h.b.kind !== 'shack' && h.b.x > 40 && h.b.x < 210);
  const home = cand.length ? r.pick(cand) : homes[0] ?? { b: w.buildings[0] };
  const hb = home.b;
  let sx = hb.x + hb.w / 2, sz = hb.z + hb.d / 2, bd = 1e9;
  for (let z = hb.z; z < hb.z + hb.d; z++) for (let x = hb.x; x < hb.x + hb.w; x++) {
    if (w.at[idx(x, z)]) continue;
    const d = (x + .5 - hb.x - hb.w / 2) ** 2 + (z + .5 - hb.z - hb.d / 2) ** 2;
    if (d < bd) { bd = d; sx = x + .5; sz = z + .5; }
  }
  w.spawn = { x: sx, z: sz, b: hb.i };
  w.places.push({ x: sx, z: sz, n: 'บ้านเริ่มต้น', k: 'home' });
  if (!w.quest.helix) { w.quest.helix = (V2 + WW.v2 / 2) | 0; w.quest.heliz = H2 + 2; }
  return Object.assign(w, { road: { h1: H1, h2: H2, v2: V2, cx } });
}

/** แยกห้อง จัดประเภทห้อง และวางไฟเพดาน ในกรอบ S×S ของตารางกว้าง T หรือเฉพาะอาคารตั้งแต่ลำดับ from */
export function finishRooms(w: Land, S: number, T = S, from = -1): void {
  const Q: number[] = [];
  let n = w.rooms.length;
  const scan = (i: number): void => {
    if (!w.bld[i] || w.room[i]) return;
    n++;
    const b = w.bld[i];
    let sx = 0, sz = 0, cnt = 0;
    const kinds = new Set<string>();
    Q.length = 0; Q.push(i); w.room[i] = n;
    while (Q.length) {
      const c = Q.pop()!, x = c % T, z = (c / T) | 0;
      sx += x + .5; sz += z + .5; cnt++;
      for (const id of w.at[c] ?? []) kinds.add(OBJS[w.objs.get(id)!.t].id);
      const go = (d: number, k: number): void => { if (k === E.none && w.bld[d] === b && !w.room[d]) { w.room[d] = n; Q.push(d); } };
      if (x > 0) go(c - 1, w.kW[c]);
      if (x < T - 1) go(c + 1, w.kW[c + 1]);
      if (z > 0) go(c - T, w.kN[c]);
      if (z < T - 1) go(c + T, w.kN[c + T]);
    }
    const has = (...a: string[]): boolean => a.some(k => kinds.has(k));
    const kind = has('toilet') ? 'bath' : has('gunrack') ? 'armory' : has('hbed') ? 'ward' : has('medcab') ? 'med' : has('stove') ? 'kitchen' : has('sofa', 'tv') ? 'living'
      : has('bed1', 'bed2') ? 'bed' : has('shelf', 'cashier', 'cooler', 'rack', 'hshelf') ? 'shop' : has('desk', 'filecab') ? 'office' : has('sdesk') ? 'class' : 'room';
    w.rooms.push({ i: n, b, kind, cx: sx / cnt, cz: sz / cnt, n: cnt });
    const bk = w.buildings[b - 1].kind;
    if (cnt >= 3 && !PLANS[bk]?.dark) w.lamps.push({ x: sx / cnt, z: sz / cnt, r: Math.min(11, 4.2 + Math.sqrt(cnt) * .8), c: isHome(bk) || WARM.includes(bk) || PLANS[bk]?.warm ? 0xffd9a0 : 0xe6f2ff, kind: 'room', b, room: n });
  };
  if (from < 0) for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) scan(z * T + x);
  else for (const b of w.buildings.slice(from)) for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) scan(z * T + x);
}
