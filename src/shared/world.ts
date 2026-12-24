import { MAP, E, ES, FL, FLOOR_Y, OWN, PLAYER_R, isWin, metalOf, planksOf, shut } from './const';
import { OBJS, footprint, type ObjDef } from './defs';
import { hump, type Arch } from './arch';

export interface Obj {
  id: number; t: number; x: number; z: number; r: number; v: number;
  /** ตารางของที่ใช้แทนค่าปกติ (เช่น ชั้นในร้านยา) */
  loot?: string;
}
export interface Building {
  i: number; kind: string; name: string; x: number; z: number; w: number; d: number; front: number;
  roof: string; color: number; roofColor: number; inner: number; floors: number; sign?: string; signColor?: number;
}
export interface Room { i: number; b: number; kind: string; cx: number; cz: number; n: number }
export interface VehSpawn { k: number; x: number; z: number; a: number; c: number }
export interface Lamp { x: number; z: number; r: number; c: number; kind: 'street' | 'room'; b: number; room: number }
/** ข้อความบนป้ายข้างทาง ทีละบรรทัด (ผูกกับเลขวัตถุ ป้ายถูกรื้อข้อความก็หายไปด้วย) */
export interface Board { t: string[]; c: number }

/** ส่วนของแผนที่ที่ตัวสร้างเมืองเขียนลงไป ตารางเล็กระหว่างสร้างก็ใช้รูปนี้ */
export type Land = Pick<World, 'floor' | 'kN' | 'kW' | 'sN' | 'sW' | 'bld' | 'room' | 'objs' | 'at' | 'buildings' | 'rooms' | 'lamps' | 'vehs' | 'spawn' | 'places' | 'quest' | 'marks' | 'getK' | 'setEdge' | 'addObj'>;

export const N = MAP * MAP;
export const idx = (x: number, z: number): number => z * MAP + x;
export const inMap = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < MAP && z < MAP;
const postOf = (d: ObjDef): number => (d.solid === 2 ? Math.round(d.m * 100) : d.solid === 1 ? Math.round((0.5 - d.m) * 100) : 0);

/** รหัสขอบ: ช่อง*2 = ขอบทิศเหนือ, ช่อง*2+1 = ขอบทิศตะวันตก */
export const edgeKey = (x: number, z: number, west: boolean): number => idx(x, z) * 2 + (west ? 1 : 0);

export function edgeSolid(k: number, s: number): boolean {
  switch (k) {
    case E.none: case E.opening: return false;
    case E.door: case E.gate: case E.shutter: case E.pdoor: return !(s & ES.open) || planksOf(s) > 0;
    case E.glass: return !(s & ES.broken) || planksOf(s) > 0 || metalOf(s) > 0;
    default: return true;
  }
}
export function edgeOpaque(k: number, s: number): boolean {
  switch (k) {
    case E.wall: case E.pwall: return true;
    case E.door: case E.shutter: case E.pdoor: return !(s & ES.open) || planksOf(s) > 1;
    case E.window: case E.pwin: case E.glass: return planksOf(s) > 2 || metalOf(s) > 1; // เหล็กชั้นเดียวยังเหลือช่องให้มองและยิงลอด
    default: return false;
  }
}
/** ปีนข้ามได้: รั้วเตี้ย หรือหน้าต่างที่เปิด/แตกแล้ว */
export const edgeClimb = (k: number, s: number): boolean =>
  k === E.lowfence || (isWin(k) && (s & (ES.open | ES.broken)) !== 0 && planksOf(s) === 0 && metalOf(s) === 0);

/** มือเอื้อมผ่านไม่ได้: กำแพง ประตูปิด กระจก รั้วสูง (ข้ามรั้วเตี้ยหรือหน้าต่างที่เปิดอยู่ได้) */
export const edgeReach = (k: number, s: number): boolean => edgeSolid(k, s) && !edgeClimb(k, s) && k !== E.rail;

const WT = 0.07; // ครึ่งความหนาผนังที่ใช้ชน

export class World {
  floor = new Uint8Array(N);
  kN = new Uint8Array(N); kW = new Uint8Array(N);
  sN = new Uint8Array(N); sW = new Uint8Array(N);
  /** เลขอาคารของช่อง (ลำดับใน buildings + 1) */
  bld = new Uint16Array(N);
  room = new Uint16Array(N);
  /** จำนวนวัตถุทึบที่ขวางช่องนี้ (ใช้หาเส้นทาง) */
  block = new Uint8Array(N);
  /** ของกลมกลางช่อง (เสา ต้นไม้ ถังขยะ) เดินเลี่ยงข้าง ๆ ได้: รัศมีเป็นเซนติเมตร */
  post = new Uint8Array(N);
  objs = new Map<number, Obj>();
  at: (number[] | undefined)[] = new Array(N);
  buildings: Building[] = [];
  rooms: Room[] = [];
  lamps: Lamp[] = [];
  vehs: VehSpawn[] = [];
  spawn = { x: MAP / 2, z: MAP / 2, b: 0 };
  /** ป้ายชื่อสถานที่บนแผนที่ */
  places: { x: number; z: number; n: string; k: string }[] = [];
  quest = { radio: -1, helix: 0, heliz: 0 };
  /** อาคาร รถ และไฟ กี่รายการแรกที่เป็นของตัวเมืองเดิม ที่เหลืออยู่รอบนอก */
  core = { b: 0, v: 0, l: 0 };
  /** พื้นที่ใหม่แต่ละผืน (ดู lands.ts) เริ่มที่อาคาร รถ และไฟลำดับไหน ผืนแรกจึงบอกจำนวนของแผ่นเดิม 512×512 ด้วย */
  lands: { b: number; v: number; l: number }[] = [];
  /** แม่น้ำดง: ขอบตะวันตกและความกว้างของทุกแถว z (คำนวณจาก seed จึงตรงกันทุกเครื่อง) */
  river = { a: new Int16Array(MAP), w: new Int16Array(MAP) };
  /** สะพานโค้งข้ามปากแม่น้ำ (ดู arch.ts) */
  arch?: Arch;
  /** ข้อความบนป้ายข้างทางและป้ายหมู่บ้าน */
  boards = new Map<number, Board>();
  /** เส้นบนผิวถนน: x, z, กว้าง, ลึก, สี (0 ขาว 1 เหลือง) */
  marks: [number, number, number, number, number][] = [];
  /** เพิ่มทุกครั้งที่กำแพง/ประตู/ของเปลี่ยน เพื่อให้ส่วนอื่นรู้ว่าต้องคำนวณใหม่ */
  rev = 0;
  /** เพิ่มเฉพาะเมื่อทางเดินเปลี่ยน (ประตู กำแพง ของที่ขวางทาง) ซอมบี้จะได้ไม่หาทางใหม่ทุกครั้งที่มีของเล็ก ๆ เพิ่มมา */
  way = 0;
  /** หลังคาที่ผู้เล่นมุงเอง (0 ไม่มี 1 สังกะสี 2 กระเบื้อง 3 จาก) และจำนวนช่องที่มุง ดู home.ts */
  roof = new Uint8Array(N); roofs = 0;
  /** พื้นเดิมใต้พื้นที่ปูเอง · สีของผนังไม้ (ขอบ → ลำดับสี) · สีของอาคาร [นอก, ใน, สีเดิมนอก, สีเดิมใน] · ข้อความบนป้ายที่เขียนเอง */
  under = new Map<number, number>(); paint = new Map<number, number>(); tints = new Map<number, [number, number, number, number]>(); notes = new Map<number, string>();

  getK(e: number): number { return e & 1 ? this.kW[e >> 1] : this.kN[e >> 1]; }
  getS(e: number): number { return e & 1 ? this.sW[e >> 1] : this.sN[e >> 1]; }
  setEdge(e: number, k: number, s: number): void {
    if (e & 1) { this.kW[e >> 1] = k; this.sW[e >> 1] = s; } else { this.kN[e >> 1] = k; this.sN[e >> 1] = s; }
    this.rev++; this.way++;
  }
  /** จุดกึ่งกลางของขอบ */
  edgeMid(e: number): [number, number] {
    const i = e >> 1, x = i % MAP, z = (i / MAP) | 0;
    return e & 1 ? [x, z + 0.5] : [x + 0.5, z];
  }
  solidN(x: number, z: number): boolean { return inMap(x, z) && edgeSolid(this.kN[idx(x, z)], this.sN[idx(x, z)]); }
  solidW(x: number, z: number): boolean { return inMap(x, z) && edgeSolid(this.kW[idx(x, z)], this.sW[idx(x, z)]); }

  addObj(o: Obj): void {
    this.objs.set(o.id, o);
    const d = OBJS[o.t], [w, h] = footprint(d, o.r);
    const blocks = d.solid === 1 && d.m < 0.26, post = blocks ? 0 : postOf(d);
    for (let z = o.z; z < o.z + h; z++) for (let x = o.x; x < o.x + w; x++) {
      if (!inMap(x, z)) continue;
      const i = idx(x, z);
      (this.at[i] ??= []).push(o.id);
      if (blocks) this.block[i]++; else if (post > this.post[i]) this.post[i] = post;
    }
    this.rev++; if (blocks || post) this.way++;
  }
  removeObj(id: number): Obj | undefined {
    const o = this.objs.get(id);
    if (!o) return undefined;
    this.objs.delete(id);
    const d = OBJS[o.t], [w, h] = footprint(d, o.r);
    const blocks = d.solid === 1 && d.m < 0.26, post = blocks ? 0 : postOf(d);
    for (let z = o.z; z < o.z + h; z++) for (let x = o.x; x < o.x + w; x++) {
      if (!inMap(x, z)) continue;
      const i = idx(x, z), a = this.at[i];
      if (a) { const j = a.indexOf(id); if (j >= 0) a.splice(j, 1); if (!a.length) this.at[i] = undefined; }
      if (blocks && this.block[i]) this.block[i]--; else if (post) { let m = 0; for (const k of this.at[i] ?? []) { const q = OBJS[this.objs.get(k)!.t]; if (q.solid !== 1 || q.m >= 0.26) m = Math.max(m, postOf(q)); } this.post[i] = m; }
    }
    this.rev++; if (blocks || post) this.way++;
    return o;
  }
  objCenter(o: Obj): [number, number] {
    const [w, h] = footprint(OBJS[o.t], o.r);
    return [o.x + w / 2, o.z + h / 2];
  }

  /** k ย่อความสูงของพื้น (รถใช้ครึ่งเดียว) แต่ความโค้งของสะพานเต็มเสมอ */
  groundY(x: number, z: number, k = 1): number {
    const tx = Math.floor(x), tz = Math.floor(z);
    return inMap(tx, tz) ? FLOOR_Y[this.floor[idx(tx, tz)]] * k + hump(this, x, z) : 0;
  }
  isWater(x: number, z: number): boolean { return inMap(x, z) && this.floor[idx(x, z)] === FL.water; }

  /** ดันวงกลมออกจากสิ่งกีดขวาง คืนตำแหน่งใหม่ */
  private push(x: number, z: number, r: number, swim: boolean): [number, number] {
    for (let it = 0; it < 3; it++) {
      let moved = false;
      const x0 = Math.floor(x - r) - 1, x1 = Math.floor(x + r) + 1, z0 = Math.floor(z - r) - 1, z1 = Math.floor(z + r) + 1;
      const R = r + WT;
      for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) {
        if (!inMap(tx, tz)) continue;
        const i = idx(tx, tz);
        if (this.kN[i] && edgeSolid(this.kN[i], this.sN[i])) {
          const cx = x < tx ? tx : x > tx + 1 ? tx + 1 : x, dx = x - cx, dz = z - tz, d2 = dx * dx + dz * dz;
          if (d2 < R * R) {
            const d = Math.sqrt(d2);
            if (d > 1e-5) { x = cx + (dx / d) * R; z = tz + (dz / d) * R; } else z = tz + R;
            moved = true;
          }
        }
        if (this.kW[i] && edgeSolid(this.kW[i], this.sW[i])) {
          const cz = z < tz ? tz : z > tz + 1 ? tz + 1 : z, dx = x - tx, dz = z - cz, d2 = dx * dx + dz * dz;
          if (d2 < R * R) {
            const d = Math.sqrt(d2);
            if (d > 1e-5) { x = tx + (dx / d) * R; z = cz + (dz / d) * R; } else x = tx + R;
            moved = true;
          }
        }
        if ((!swim && this.floor[i] === FL.water && !this.bridge(tx, tz)) || shut(tx, tz)) {
          const p = pushBox(x, z, r, tx, tz, tx + 1, tz + 1);
          if (p) { x = p[0]; z = p[1]; moved = true; }
        }
        const a = this.at[i];
        if (a) for (const id of a) {
          const o = this.objs.get(id)!, d = OBJS[o.t];
          if (!d.solid) continue;
          if (d.solid === 2) {
            const cx = tx + 0.5, cz = tz + 0.5, q = r + d.m, dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
            if (d2 < q * q) {
              const l = Math.sqrt(d2) || 1e-3;
              x = cx + (dx / l) * q; z = cz + (dz / l) * q; moved = true;
            }
          } else {
            const [w, h] = footprint(d, o.r), m = d.m;
            const p = pushBox(x, z, r, o.x + m, o.z + m, o.x + w - m, o.z + h - m);
            if (p) { x = p[0]; z = p[1]; moved = true; }
          }
        }
      }
      if (!moved) break;
    }
    return [x, z];
  }
  bridge(_x: number, _z: number): boolean { return false; }

  /** เคลื่อนวงกลมโดยไม่ทะลุกำแพง swim = ลงน้ำได้ */
  move(x: number, z: number, dx: number, dz: number, r: number, swim = false): [number, number] {
    const len = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(len / 0.16));
    for (let i = 0; i < steps; i++) {
      [x, z] = this.push(x + dx / steps, z + dz / steps, r, swim);
    }
    const lo = r + 0.5, hi = MAP - r - 0.5;
    return [x < lo ? lo : x > hi ? hi : x, z < lo ? lo : z > hi ? hi : z];
  }

  /** เส้นตรงระหว่างสองจุดข้ามขอบที่ test คืน true หรือไม่ — คืนรหัสขอบแรกที่เจอ หรือ -1 */
  ray(x0: number, z0: number, x1: number, z1: number, test: (k: number, s: number, e: number) => boolean): number {
    let tx = Math.floor(x0), tz = Math.floor(z0);
    const ex = Math.floor(x1), ez = Math.floor(z1);
    const dx = x1 - x0, dz = z1 - z0;
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx ? Math.abs(1 / dx) : Infinity, tdz = dz ? Math.abs(1 / dz) : Infinity;
    let mx = dx ? (dx > 0 ? tx + 1 - x0 : x0 - tx) * tdx : Infinity;
    let mz = dz ? (dz > 0 ? tz + 1 - z0 : z0 - tz) * tdz : Infinity;
    for (let n = 0; n < 200 && (tx !== ex || tz !== ez); n++) {
      if (mx < mz) {
        const cx = sx > 0 ? tx + 1 : tx;
        if (inMap(cx, tz)) { const i = idx(cx, tz); if (this.kW[i] && test(this.kW[i], this.sW[i], i * 2 + 1)) return i * 2 + 1; }
        tx += sx; mx += tdx;
      } else {
        const cz = sz > 0 ? tz + 1 : tz;
        if (inMap(tx, cz)) { const i = idx(tx, cz); if (this.kN[i] && test(this.kN[i], this.sN[i], i * 2)) return i * 2; }
        tz += sz; mz += tdz;
      }
    }
    return -1;
  }
  los(x0: number, z0: number, x1: number, z1: number): boolean { return this.ray(x0, z0, x1, z1, edgeOpaque) < 0; }
  /** ขอบนี้ติดตัวอาคาร (มีหลังคา) ไม่ใช่รั้วหรือกำแพงกลางแจ้ง */
  roofed(e: number): boolean { const i = e >> 1, j = e & 1 ? i - 1 : i - MAP; return this.bld[i] > 0 || this.roof[i] > 0 || (j >= 0 && (this.bld[j] > 0 || this.roof[j] > 0)); }
  /** สิ่งที่บังคนบนหอคอย: รั้วกับกำแพงกลางแจ้งเตี้ยกว่า เหลือแต่ตัวอาคาร */
  readonly high = (k: number, s: number, e: number): boolean => edgeOpaque(k, s) && this.roofed(e);
  /** เดินเป็นเส้นตรงถึงกันได้โดยไม่ติดอะไร */
  clear(x0: number, z0: number, x1: number, z1: number): boolean {
    if (this.ray(x0, z0, x1, z1, edgeSolid) >= 0) return false;
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.5);
    for (let i = 1; i < n; i++) {
      const x = Math.floor(x0 + ((x1 - x0) * i) / n), z = Math.floor(z0 + ((z1 - z0) * i) / n);
      if (!inMap(x, z)) return false;
      const j = idx(x, z);
      if (this.block[j] || this.floor[j] === FL.water) return false;
      if (this.post[j]) { // ปลายทางหรือต้นทางอยู่ตรงเสาพอดีถือว่าไม่ขวาง
        const cx = x + 0.5 - x0, cz = z + 0.5 - z0, ux = (x1 - x0) / d, uz = (z1 - z0) / d, t = Math.max(0, Math.min(d, cx * ux + cz * uz)), q = this.post[j] / 100 + PLAYER_R;
        if (Math.hypot(cx - ux * t, cz - uz * t) < q - 0.02 && Math.hypot(cx, cz) > q - 0.05 && Math.hypot(x + 0.5 - x1, z + 0.5 - z1) > q - 0.05) return false;
      }
    }
    return true;
  }
  /** ช่องนี้ข้ามไปทางนั้นได้โดยไม่มีผนังหรือของทึบขวาง */
  side(x: number, z: number, nx: number, nz: number): boolean {
    if (!inMap(nx, nz)) return false; const i = idx(nx, nz); if (this.block[i] || this.floor[i] === FL.water) return false;
    const e = nx < x ? idx(x, z) * 2 + 1 : nx > x ? i * 2 + 1 : nz < z ? idx(x, z) * 2 : i * 2; return !edgeSolid(this.getK(e), this.getS(e));
  }
  /** ทางแคบช่องเดียวที่มีเสาหรือต้นไม้ปักกลาง ตัวคนลอดไม่ได้ */
  pinch(x: number, z: number): boolean { return this.post[idx(x, z)] > 0 && ((!this.side(x, z, x - 1, z) && !this.side(x, z, x + 1, z)) || (!this.side(x, z, x, z - 1) && !this.side(x, z, x, z + 1))); }
  /** มีหลังคาเหนือช่องนี้: เลขอาคารในเมือง หรือ OWN = ใต้หลังคาที่ผู้เล่นมุงเอง */
  indoor(x: number, z: number): number {
    const tx = Math.floor(x), tz = Math.floor(z);
    if (!inMap(tx, tz)) return 0; const i = idx(tx, tz);
    return this.bld[i] || (this.roof[i] ? OWN : 0);
  }
  /** วัตถุรอบจุดในรัศมีช่อง */
  near(x: number, z: number, r: number, fn: (o: Obj) => void): void {
    const seen = new Set<number>();
    for (let tz = Math.floor(z - r); tz <= Math.floor(z + r); tz++) for (let tx = Math.floor(x - r); tx <= Math.floor(x + r); tx++) {
      if (!inMap(tx, tz)) continue;
      const a = this.at[idx(tx, tz)];
      if (a) for (const id of a) if (!seen.has(id)) { seen.add(id); fn(this.objs.get(id)!); }
    }
  }
  /** เอื้อมจากจุดหนึ่งถึงอีกจุดโดยไม่มีกำแพงกั้น */
  reach(x0: number, z0: number, x1: number, z1: number): boolean { return this.ray(x0, z0, x1, z1, edgeReach) < 0; }
  /** เอื้อมถึงวัตถุ: ดูจากจุดของวัตถุที่ใกล้ตัวที่สุด */
  reachObj(o: Obj, x: number, z: number): boolean {
    const [w, h] = footprint(OBJS[o.t], o.r);
    return this.reach(x, z, Math.max(o.x + 0.08, Math.min(o.x + w - 0.08, x)), Math.max(o.z + 0.08, Math.min(o.z + h - 0.08, z)));
  }
  /** เอื้อมถึงขอบ (ประตู หน้าต่าง) จากด้านที่ยืนอยู่ */
  reachEdge(e: number, x: number, z: number): boolean {
    const [mx, mz] = this.edgeMid(e), west = (e & 1) > 0;
    return this.reach(x, z, west ? mx + (x < mx ? -0.06 : 0.06) : mx, west ? mz : mz + (z < mz ? -0.06 : 0.06));
  }
  /** ระยะจากจุดถึงขอบกล่องของวัตถุ */
  objDist(o: Obj, x: number, z: number): number {
    const [w, h] = footprint(OBJS[o.t], o.r);
    const cx = Math.max(o.x, Math.min(o.x + w, x)), cz = Math.max(o.z, Math.min(o.z + h, z));
    return Math.hypot(x - cx, z - cz);
  }
}

function pushBox(x: number, z: number, r: number, x0: number, z0: number, x1: number, z1: number): [number, number] | null {
  const cx = x < x0 ? x0 : x > x1 ? x1 : x, cz = z < z0 ? z0 : z > z1 ? z1 : z;
  const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return null;
  if (d2 > 1e-9) { const d = Math.sqrt(d2); return [cx + (dx / d) * r, cz + (dz / d) * r]; }
  // อยู่ข้างในกล่อง: ออกทางด้านที่ใกล้ที่สุด
  const l = x - x0, ri = x1 - x, t = z - z0, b = z1 - z, m = Math.min(l, ri, t, b);
  if (m === l) return [x0 - r, z];
  if (m === ri) return [x1 + r, z];
  if (m === t) return [x, z0 - r];
  return [x, z1 + r];
}
