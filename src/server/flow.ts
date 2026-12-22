/** สนามทิศทาง: คำนวณครั้งเดียวต่อเป้าหมาย แล้วซอมบี้ทุกตัวที่ไปเป้าเดียวกันใช้ร่วมกัน
 *  ขยายออกจากเป้าเท่าที่มีตัวไหนถามถึง ตัวที่อยู่ใกล้จึงไม่ต้องคิดทั้งวง */
import { E, FL, MAP, metalOf, planksOf } from '../shared/const';
import { edgeClimb, edgeSolid, idx, inMap, type World } from '../shared/world';

/** รัศมีสนามปกติ และสนามใหญ่ของคืนบุก */
const R0 = 40, R1 = 64, NB = 256, INF = 65535;
/** ต้นทุนเพิ่มเมื่อผ่านขอบ (-1 = ผ่านไม่ได้) รวมแล้วต้องไม่เกิน 245 เพราะถังเรียงลำดับมี 256 ช่อง */
function cost(k: number, s: number): number {
  if (!k || !edgeSolid(k, s)) return 0; const p = planksOf(s) * 22 + metalOf(s) * 45, c = (n: number): number => Math.min(240, n + p);
  if (edgeClimb(k, s)) return 26;
  switch (k) { case E.window: case E.glass: return c(40); case E.door: case E.pdoor: return c(62); case E.gate: case E.shutter: return c(95); case E.pwall: return c(120); default: return -1; }
}
/** คิดต้นทุนทุกแบบไว้ล่วงหน้า ชนิดขอบ × สถานะ 8 บิต */
const COST = Int16Array.from({ length: 32 << 8 }, (_, i) => cost(i >> 8, i & 255));
export const edgeCost = (k: number, s: number): number => COST[k << 8 | s];
export class Flow {
  tx = 0; tz = 0; born = 0; rev = -1; used = 0; private x0 = 0; private z0 = 0; private readonly S: number; private readonly c: Uint16Array;
  /** คิวแบบถัง: หัวแถวของแต่ละถัง ตัวถัดไป และช่องที่เก็บไว้ ช่องหนึ่งเข้าคิวได้ไม่เกิน 4 ครั้ง */
  private readonly head = new Int32Array(NB); private readonly nxt: Int32Array; private readonly cell: Int32Array; private n = 0; private left = 0; private d = 0;
  constructor(private w: World, private R = R0) { const S = this.S = R * 2 + 1; this.c = new Uint16Array(S * S); this.nxt = new Int32Array(S * S * 4 + 1); this.cell = new Int32Array(S * S * 4 + 1); }
  start(tx: number, tz: number, now: number): this {
    const { R, S } = this; this.tx = tx; this.tz = tz; this.x0 = tx - R; this.z0 = tz - R; this.born = this.used = now; this.rev = this.w.way; this.c.fill(INF); this.head.fill(-1); this.d = 0; this.n = this.left = 1; this.c[R * S + R] = 0; this.cell[0] = R * S + R; this.nxt[0] = -1; this.head[0] = 0; return this;
  }
  /** ขยายจนรู้ค่าของช่อง t แน่นอน */
  private grow(t: number): void {
    const { c, head, nxt, cell, S, x0, z0, w } = this, { block, floor, kW, sW, kN, sN } = w; let { n, left, d } = this;
    for (; left > 0 && c[t] > d; d++) {
      let e = head[d & (NB - 1)]; head[d & (NB - 1)] = -1;
      while (e >= 0) {
        const i = cell[e]; e = nxt[e]; left--; if (c[i] !== d) continue; const lx = i % S, lz = (i / S) | 0, x = x0 + lx, z = z0 + lz, m = idx(x, z);
        for (let k = 0; k < 4; k++) {
          const ax = lx + (k === 0 ? -1 : k === 1 ? 1 : 0), az = lz + (k === 2 ? -1 : k === 3 ? 1 : 0); if (ax < 0 || az < 0 || ax >= S || az >= S || !inMap(x0 + ax, z0 + az)) continue; const j = az * S + ax; if (c[j] <= d) continue; const mj = idx(x0 + ax, z0 + az); if (block[mj] || floor[mj] === FL.water) continue;
          const q = k === 0 ? COST[kW[m] << 8 | sW[m]] : k === 1 ? COST[kW[mj] << 8 | sW[mj]] : k === 2 ? COST[kN[m] << 8 | sN[m]] : COST[kN[mj] << 8 | sN[mj]]; if (q < 0) continue; const v = d + 10 + q; if (v < c[j]) { c[j] = v; cell[n] = j; nxt[n] = head[v & (NB - 1)]; head[v & (NB - 1)] = n++; left++; }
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
}
export const FAR = INF;
/** ขอบระหว่างช่องที่ติดกัน */
export const between = (x: number, z: number, nx: number, nz: number): number => (nx < x ? idx(x, z) * 2 + 1 : nx > x ? idx(nx, nz) * 2 + 1 : nz < z ? idx(x, z) * 2 : idx(nx, nz) * 2);
const tile = (v: number): number => Math.max(0, Math.min(MAP - 1, Math.floor(v)));
/** เก็บสนามไว้ใช้ซ้ำ คำนวณใหม่เมื่อเป้าหมายขยับหรือทางเดินเปลี่ยน */
export class Flows {
  private m = new Map<number, Flow>(); private b?: Flow; made = 0;
  constructor(private w: World) {}
  private fresh(f: Flow, now: number, wait: number): Flow { if (f.rev !== this.w.way && now - f.born > wait) { f.start(f.tx, f.tz, now); this.made++; } f.used = now; return f; }
  /** สนามใหญ่ไปที่ธงฐาน ทั้งฝูงใช้ร่วมกัน คำนวณใหม่ไม่ถี่กว่าทุก 2.5 วินาที */
  big(x: number, z: number, now: number): Flow { const tx = tile(x), tz = tile(z); let b = this.b; if (!b || b.tx !== tx || b.tz !== tz) { b = (this.b ??= new Flow(this.w, R1)).start(tx, tz, now); this.made++; } return this.fresh(b, now, 2.5); }
  /** slack: ยอมใช้สนามของเป้าที่ห่างกันไม่เกินกี่ช่อง (ต้องมองเห็นกันโล่ง ๆ) ฝูงที่แห่ตามเสียงเดียวกันจึงไม่ต้องคิดทางแยกทีละตัว */
  to(x: number, z: number, now: number, slack = 0): Flow {
    const { m } = this, tx = tile(x), tz = tile(z), k = idx(tx, tz); let f = m.get(k); if (f) return this.fresh(f, now, .7);
    if (slack) for (const q of m.values()) if (Math.abs(q.tx - tx) <= slack && Math.abs(q.tz - tz) <= slack && this.w.clear(q.tx + .5, q.tz + .5, x, z)) return this.fresh(q, now, .7);
    if (m.size >= 24) { let o = -1, t = Infinity; for (const [i, g] of m) if (g.used < t) { t = g.used; o = i; } f = m.get(o)!; m.delete(o); } else f = new Flow(this.w);
    m.set(k, f.start(tx, tz, now)); this.made++; return f;
  }
}
