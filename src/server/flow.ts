/** สนามทิศทาง: คำนวณครั้งเดียวต่อเป้าหมาย แล้วซอมบี้ทุกตัวที่ไปเป้าเดียวกันใช้ร่วมกัน */
import { E, FL, MAP, planksOf } from '../shared/const';
import { edgeClimb, edgeSolid, idx, inMap, type World } from '../shared/world';

const R = 40, S = R * 2 + 1, NB = 256, INF = 65535;
/** ต้นทุนเพิ่มเมื่อผ่านขอบ (-1 = ผ่านไม่ได้) */
function edgeCost(k: number, s: number): number {
  if (!k || !edgeSolid(k, s)) return 0; const p = planksOf(s) * 22;
  if (edgeClimb(k, s)) return 26;
  switch (k) { case E.window: case E.glass: return 40 + p; case E.door: case E.pdoor: return 62 + p; case E.gate: case E.shutter: return 95 + p; case E.pwall: return 120; default: return -1; }
}
export class Flow {
  readonly c = new Uint16Array(S * S).fill(INF); x0: number; z0: number; rev: number; used = 0;
  constructor(w: World, public tx: number, public tz: number, public born: number) {
    this.x0 = tx - R; this.z0 = tz - R; this.rev = w.rev; const { c, x0, z0 } = this, B: number[][] = Array.from({ length: NB }, () => []); let left = 1; c[R * S + R] = 0; B[0].push(R * S + R);
    for (let d = 0, idle = 0; left > 0 && idle < NB; d++) {
      const q = B[d & (NB - 1)]; if (!q.length) { idle++; continue; } idle = 0;
      for (let n = 0; n < q.length; n++) {
        const i = q[n]; left--; if (c[i] !== d) continue; const lx = i % S, lz = (i / S) | 0, x = x0 + lx, z = z0 + lz, m = idx(x, z);
        for (let k = 0; k < 4; k++) {
          const nx = x + (k === 0 ? -1 : k === 1 ? 1 : 0), nz = z + (k === 2 ? -1 : k === 3 ? 1 : 0), ax = nx - x0, az = nz - z0; if (ax < 0 || az < 0 || ax >= S || az >= S || !inMap(nx, nz)) continue; const j = az * S + ax, mj = idx(nx, nz); if (w.block[mj] || w.floor[mj] === FL.water) continue;
          const e = k === 0 ? edgeCost(w.kW[m], w.sW[m]) : k === 1 ? edgeCost(w.kW[mj], w.sW[mj]) : k === 2 ? edgeCost(w.kN[m], w.sN[m]) : edgeCost(w.kN[mj], w.sN[mj]); if (e < 0) continue; const v = d + 10 + e; if (v < c[j]) { c[j] = v; B[v & (NB - 1)].push(j); left++; }
        }
      }
      q.length = 0;
    }
  }
  at(x: number, z: number): number { const a = x - this.x0, b = z - this.z0; return a < 0 || b < 0 || a >= S || b >= S ? INF : this.c[b * S + a]; }
}
export const FAR = INF;
/** ขอบระหว่างช่องที่ติดกัน */
export const between = (x: number, z: number, nx: number, nz: number): number => (nx < x ? idx(x, z) * 2 + 1 : nx > x ? idx(nx, nz) * 2 + 1 : nz < z ? idx(x, z) * 2 : idx(nx, nz) * 2);
/** เก็บสนามไว้ใช้ซ้ำ คำนวณใหม่เมื่อเป้าหมายขยับหรือกำแพงเปลี่ยน */
export class Flows {
  private m = new Map<number, Flow>(); made = 0;
  constructor(private w: World) {}
  to(x: number, z: number, now: number): Flow {
    const tx = Math.max(0, Math.min(MAP - 1, Math.floor(x))), tz = Math.max(0, Math.min(MAP - 1, Math.floor(z))), k = idx(tx, tz); let f = this.m.get(k);
    if (!f || (f.rev !== this.w.rev && now - f.born > .7)) { f = new Flow(this.w, tx, tz, now); this.made++; this.m.set(k, f); if (this.m.size > 24) { let o = -1, t = Infinity; for (const [i, g] of this.m) if (g.used < t && i !== k) { t = g.used; o = i; } this.m.delete(o); } }
    f.used = now; return f;
  }
}
