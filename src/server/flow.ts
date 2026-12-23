/** สนามทิศทาง: คำนวณครั้งเดียวต่อเป้าหมาย แล้วซอมบี้ทุกตัวที่ไปเป้าเดียวกันใช้ร่วมกัน
 *  ขยายออกจากเป้าเท่าที่มีตัวไหนถามถึง ตัวที่อยู่ใกล้จึงไม่ต้องคิดทั้งวง */
import { E, ES, FL, MAP, clamp, metalOf, planksOf } from '../shared/const';
import { edgeClimb, edgeSolid, idx, inMap, type World } from '../shared/world';

/** รัศมีสนามปกติ และสนามใหญ่ของคืนบุก */
const R0 = 40, R1 = 64, NB = 256, INF = 65535;
/** ต้นทุนเพิ่มเมื่อผ่านขอบ (-1 = ผ่านไม่ได้) รวมแล้วต้องไม่เกิน 245 เพราะถังเรียงลำดับมี 256 ช่อง */
function cost(k: number, s: number): number {
  if (!k || !edgeSolid(k, s)) return 0; const p = planksOf(s) * 22 + metalOf(s) * 45, c = (n: number): number => Math.min(240, n + p);
  if (edgeClimb(k, s)) return 26;
  switch (k) { case E.window: case E.pwin: case E.glass: return c(40); case E.door: case E.pdoor: return c(62); case E.gate: case E.shutter: return c(95); case E.pwall: return c(120); default: return -1; }
}
/** คนเดินเรื่องเปิดปิดประตูเองได้ ปีนหน้าต่างกับรั้วได้ แต่ไม่ทุบของ */
function costMan(k: number, s: number): number {
  if (!k || !edgeSolid(k, s)) return 0; if (planksOf(s) || metalOf(s)) return -1; const lock = s & ES.locked ? 45 : 0; if (edgeClimb(k, s)) return 34;
  switch (k) { case E.door: case E.pdoor: case E.gate: return 8 + lock; case E.shutter: return 22 + lock * 2; case E.window: case E.pwin: return 48 + lock; case E.rail: return 30; case E.blockwall: case E.mesh: return 90; default: return -1; }
}
/** คิดต้นทุนทุกแบบไว้ล่วงหน้า ชนิดขอบ × สถานะ 8 บิต */
const table = (f: (k: number, s: number) => number): Int16Array => Int16Array.from({ length: 32 << 8 }, (_, i) => f(i >> 8, i & 255));
const COST = table(cost); export const MAN = table(costMan);
export class Flow {
  tx = 0; tz = 0; born = 0; rev = -1; used = 0; private x0 = 0; private z0 = 0; private readonly S: number; private readonly c: Uint16Array;
  /** คิวแบบถัง: หัวแถวของแต่ละถัง ตัวถัดไป และช่องที่เก็บไว้ ช่องหนึ่งเข้าคิวได้ไม่เกิน 4 ครั้ง */
  private readonly head = new Int32Array(NB); private readonly nxt: Int32Array; private readonly cell: Int32Array; private n = 0; private left = 0; private d = 0;
  constructor(private w: World, private R = R0, private C = COST) { const S = this.S = R * 2 + 1; this.c = new Uint16Array(S * S); this.nxt = new Int32Array(S * S * 4 + 1); this.cell = new Int32Array(S * S * 4 + 1); }
  start(tx: number, tz: number, now: number): this {
    const { R, S } = this; this.tx = tx; this.tz = tz; this.x0 = tx - R; this.z0 = tz - R; this.born = this.used = now; this.rev = this.w.way; this.c.fill(INF); this.head.fill(-1); this.d = 0; this.n = this.left = 1; this.c[R * S + R] = 0; this.cell[0] = R * S + R; this.nxt[0] = -1; this.head[0] = 0; return this;
  }
  /** ขยายจนรู้ค่าของช่อง t แน่นอน */
  private grow(t: number): void {
    const { c, head, nxt, cell, S, x0, z0, w, C } = this, { block, post, floor, kW, sW, kN, sN } = w; let { n, left, d } = this;
    for (; left > 0 && c[t] > d; d++) {
      let e = head[d & (NB - 1)]; head[d & (NB - 1)] = -1;
      while (e >= 0) {
        const i = cell[e]; e = nxt[e]; left--; if (c[i] !== d) continue; const lx = i % S, lz = (i / S) | 0, x = x0 + lx, z = z0 + lz, m = idx(x, z);
        for (let k = 0; k < 4; k++) {
          const ax = lx + (k === 0 ? -1 : k === 1 ? 1 : 0), az = lz + (k === 2 ? -1 : k === 3 ? 1 : 0); if (ax < 0 || az < 0 || ax >= S || az >= S || !inMap(x0 + ax, z0 + az)) continue; const j = az * S + ax; if (c[j] <= d) continue; const mj = idx(x0 + ax, z0 + az); if (block[mj] || floor[mj] === FL.water || (post[mj] && w.pinch(x0 + ax, z0 + az))) continue;
          // ช่องที่มีเสากลางช่องแพงกว่า จะได้เดินอ้อมช่องข้าง ๆ
          const q = k === 0 ? C[kW[m] << 8 | sW[m]] : k === 1 ? C[kW[mj] << 8 | sW[mj]] : k === 2 ? C[kN[m] << 8 | sN[m]] : C[kN[mj] << 8 | sN[mj]]; if (q < 0) continue; const v = d + (post[mj] ? Math.min(245, 40 + q) : 10 + q); if (v < c[j]) { c[j] = v; cell[n] = j; nxt[n] = head[v & (NB - 1)]; head[v & (NB - 1)] = n++; left++; }
        }
      }
    }
    this.n = n; this.left = left; this.d = d;
  }
  private i(x: number, z: number): number { const a = x - this.x0, b = z - this.z0, S = this.S; return a < 0 || b < 0 || a >= S || b >= S ? -1 : b * S + a; }
  /** ระยะเดินจากช่องนี้ถึงเป้า */
  at(x: number, z: number): number { const i = this.i(x, z); if (i < 0) return INF; if (this.left > 0 && this.c[i] > this.d) this.grow(i); return this.c[i]; }
  /** ค่าเท่าที่รู้อยู่แล้ว ใช้ดูช่องข้าง ๆ หลังถาม at() ของช่องที่ยืน: ช่องที่ใกล้เป้ากว่ารู้ค่าแล้วเสมอ */
  peek(x: number, z: number): number { const i = this.i(x, z); return i < 0 ? INF : this.c[i]; }
  /** จากจุด (px,pz) ควรเดินไปไหนต่อเพื่อถึง (tx,tz) ซึ่งอยู่ในช่องเป้า ผลอยู่ใน WAY คืน false ถ้าไม่มีทางไป */
  step(px: number, pz: number, tx: number, tz: number): boolean {
    const { w, C } = this; let x = Math.floor(px), y = Math.floor(pz), c = this.at(x, y); WAY.e = -1; WAY.x = tx; WAY.z = tz;
    if (c === INF) { // ยืนเบียดอยู่ในช่องที่มีของวางขวาง ก้าวออกไปช่องข้าง ๆ ก่อน
      for (let n = 0; n < 4; n++) { const nx = x + (n === 0 ? -1 : n === 1 ? 1 : 0), nz = y + (n === 2 ? -1 : n === 3 ? 1 : 0), v = this.at(nx, nz), e = between(x, y, nx, nz); if (v < c && !edgeSolid(w.getK(e), w.getS(e))) { c = v; WAY.x = nx + .5; WAY.z = nz + .5; } } return c < INF;
    }
    for (let k = 0; k < 7; k++) {
      let bx = -1, bz = -1, bc = c, bt = INF; for (let n = 0; n < 4; n++) { const nx = x + (n === 0 ? -1 : n === 1 ? 1 : 0), nz = y + (n === 2 ? -1 : n === 3 ? 1 : 0), v = this.peek(nx, nz); if (v >= c) continue; const q = between(x, y, nx, nz), ec = C[w.getK(q) << 8 | w.getS(q)]; if (ec >= 0 && v + ec < bt) { bt = v + ec; bc = v; bx = nx; bz = nz; } } // ข้ามกำแพงที่ผ่านไม่ได้ ไม่ไปยืนทุบเสียเปล่า
      if (bx < 0) break; const e = between(x, y, bx, bz), K = w.getK(e); if (K && edgeSolid(K, w.getS(e))) { if (k === 0) { WAY.e = e; const [mx, mz] = w.edgeMid(e); WAY.x = mx + (x + .5 - mx) * .7; WAY.z = mz + (y + .5 - mz) * .7; if (e & 1) WAY.z = clamp(pz, mz - .22, mz + .22); else WAY.x = clamp(px, mx - .22, mx + .22); } break; }
      if (k > 0 && !w.clear(px, pz, bx + .5, bz + .5)) break; const P = c > 0 && bc > 0 ? w.post[idx(bx, bz)] / 100 : 0; if (P) { const v = bx === x, o = P + .3, a = v ? w.side(bx, bz, bx - 1, bz) : w.side(bx, bz, bx, bz - 1), b = v ? w.side(bx, bz, bx + 1, bz) : w.side(bx, bz, bx, bz + 1), s = a && (!b || (v ? px < bx + .5 : pz < bz + .5)) ? -o : b ? o : 0; WAY.x = bx + .5 + (v ? s : 0); WAY.z = bz + .5 + (v ? 0 : s); break; }
      x = bx; y = bz; c = bc; WAY.x = x + .5; WAY.z = y + .5; if (c === 0) { WAY.x = tx; WAY.z = tz; break; }
    }
    return true;
  }
}
/** ผลของ Flow.step: จุดที่ควรเดินไป และขอบที่ขวางหน้าอยู่ (-1 = โล่ง) */
export const WAY = { x: 0, z: 0, e: -1 };
export const FAR = INF;
/** ขอบระหว่างช่องที่ติดกัน */
export const between = (x: number, z: number, nx: number, nz: number): number => (nx < x ? idx(x, z) * 2 + 1 : nx > x ? idx(nx, nz) * 2 + 1 : nz < z ? idx(x, z) * 2 : idx(nx, nz) * 2);
const tile = (v: number): number => Math.max(0, Math.min(MAP - 1, Math.floor(v)));
/** เก็บสนามไว้ใช้ซ้ำ คำนวณใหม่เมื่อเป้าหมายขยับหรือทางเดินเปลี่ยน */
export class Flows {
  private m = new Map<number, Flow>(); private b?: Flow; made = 0;
  constructor(private w: World, private C = COST) {}
  private fresh(f: Flow, now: number, wait: number): Flow { if (f.rev !== this.w.way && now - f.born > wait) { f.start(f.tx, f.tz, now); this.made++; } f.used = now; return f; }
  /** สนามใหญ่ไปที่ธงฐาน ทั้งฝูงใช้ร่วมกัน คำนวณใหม่ไม่ถี่กว่าทุก 2.5 วินาที */
  big(x: number, z: number, now: number): Flow { const tx = tile(x), tz = tile(z); let b = this.b; if (!b || b.tx !== tx || b.tz !== tz) { b = (this.b ??= new Flow(this.w, R1, this.C)).start(tx, tz, now); this.made++; } return this.fresh(b, now, 2.5); }
  /** slack: ยอมใช้สนามของเป้าที่ห่างกันไม่เกินกี่ช่อง (ต้องมองเห็นกันโล่ง ๆ) ฝูงที่แห่ตามเสียงเดียวกันจึงไม่ต้องคิดทางแยกทีละตัว */
  to(x: number, z: number, now: number, slack = 0): Flow {
    const { m } = this, tx = tile(x), tz = tile(z), k = idx(tx, tz); let f = m.get(k); if (f) return this.fresh(f, now, .7);
    if (slack) for (const q of m.values()) if (Math.abs(q.tx - tx) <= slack && Math.abs(q.tz - tz) <= slack && this.w.clear(q.tx + .5, q.tz + .5, x, z)) return this.fresh(q, now, .7);
    if (m.size >= 24) { let o = -1, t = Infinity; for (const [i, g] of m) if (g.used < t) { t = g.used; o = i; } f = m.get(o)!; m.delete(o); } else f = new Flow(this.w, R0, this.C);
    m.set(k, f.start(tx, tz, now)); this.made++; return f;
  }
}
