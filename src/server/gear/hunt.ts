/** หน้าไม้ ถังดับเพลิง และลายแทง: ฝั่งเซิร์ฟเวอร์ */
import { FL } from '../../shared/const';
import { BOLT } from '../../shared/gear/hunt';
import { T, type Item } from '../../shared/items';
import type { GItem } from '../../shared/net';
import { idx, inMap } from '../../shared/world';
import type { Game } from '../game';
import type { Pl } from '../types';
import type { Part } from './part';

const R = Math.random, BOLT_T = T('bolt');

export class Hunt implements Part {
  constructor(private g: Game, d?: unknown) { void d; }
  save(): unknown { return undefined; }

  // ───────── หน้าไม้ ─────────
  /** ลูกที่ยิงออกไป: ไม่หักก็นอนรออยู่ตรงที่มันหยุด รอให้ลูกบินถึงก่อนค่อยวาง */
  shot(p: Pl, it: Item, lines: number[]): void {
    if ((it.c ?? 0) > 0) return; // ยิงแล้วไม่เปลืองลูก (ความสามารถพิเศษ) ลูกยังอยู่บนหน้าไม้ ห้ามงอกเพิ่ม
    const { g } = this; let x = lines[0], z = lines[1]; if (!Number.isFinite(x + z)) return; let L = Math.hypot(x - p.x, z - p.z) || .01;
    if (g.opt.pvp) for (const q of g.live) { const f = q === p || q.veh || q.up ? -1 : ((q.x - p.x) * (x - p.x) + (q.z - p.z) * (z - p.z)) / L; if (f > .3 && f < L && Math.abs((q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x)) / L < .34) { x = p.x + (x - p.x) / L * f; z = p.z + (z - p.z) / L * f; L = f; } }
    const at = this.lie(p.x, p.z, x, z), ok = R() < BOLT.keep; g.after(Math.max(.05, L / BOLT.v), () => { if (!at) g.fx('splash', x, z, { r: 24 }); else if (ok) this.bolt(at[0], at[1]); else g.fx('boltx', at[0], at[1], { r: 20 }); });
  }
  /** จุดที่ลูกนอนอยู่จริง: ถอยออกจากกำแพงกับของทึบมาทางคนยิง ตกน้ำลึก = null */
  private lie(x0: number, z0: number, x: number, z: number): [number, number] | null {
    const w = this.g.w, L = Math.hypot(x0 - x, z0 - z) || .01; for (let q = Math.min(.3, L / 2); q < L; q += .35) { const a = x + (x0 - x) / L * q, b = z + (z0 - z) / L * q, tx = Math.floor(a), tz = Math.floor(b), i = idx(tx, tz); if (!inMap(tx, tz) || w.block[i]) continue; return w.floor[i] === FL.water ? null : [a, b]; } return [x0, z0];
  }
  /** วางลูกหนึ่งดอก รวมกับกองใกล้ ๆ ก่อน กองเต็มเมืองแล้วไปรวมกับกองที่ไกลออกไป พื้นจะได้ไม่รกและไม่ไปไล่ของชิ้นอื่นหาย */
  private bolt(x: number, z: number): void {
    const { g } = this; let to: GItem | undefined, d0 = BOLT.near, far: GItem | undefined, d1 = 45, n = 0;
    for (const i of g.items.values()) { if (i.t !== BOLT_T) continue; n++; if (i.n >= BOLT.st) continue; const d = Math.hypot(i.x - x, i.z - z); if (d < d0 && g.w.reach(x, z, i.x, i.z)) { d0 = d; to = i; } if (d < d1) { d1 = d; far = i; } }
    if (!to && (n >= BOLT.max || g.items.size > 240)) { if (!far) { g.fx('boltx', x, z, { r: 20 }); return; } to = far; } if (to) { to.n++; g.all({ k: 'gi+', i: to }); } else g.dropItem(g.item('bolt'), x, z);
  }
}
