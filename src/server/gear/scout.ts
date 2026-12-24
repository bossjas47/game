/** กล้องส่องทางไกล เสื้อคลุมกลิ่นซอมบี้ กล้องมองกลางคืน และโดรน */
import { ACT3 } from '../../shared/gear/acts';
import { LOOK } from '../../shared/gear/scout';
import { count } from '../../shared/inv';
import type { C2S } from '../../shared/net';
import { letGo } from '../body';
import type { Game } from '../game';
import type { Pl } from '../types';
import type { Part, Why } from './part';

const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** สั่งได้โดยไม่ต้องละตาจากกล้อง */
const QUIET = new Set(['light', 'close', 'cancel', 'book', 'goal', 'pin', 'note', 'rule']);

export class Scout implements Part {
  /** คนที่กำลังส่องกล้อง: จุดที่มองเทียบกับตัว */ private looks = new Map<number, { dx: number; dz: number }>(); /** ตามองอยู่ที่อื่น: ซอมบี้ใกล้ตัวกี่ตัวที่บอกไปล่าสุด */ private near = new Map<number, number>(); private t = 0;
  constructor(private g: Game, d?: Record<string, never>) { void d; }
  save(): unknown { return undefined; }

  // ───────── กล้องส่องทางไกล ─────────
  /** on = เริ่มหรือเลิกส่อง ไม่บอก on = เลื่อนจุดที่มอง ซึ่งไม่ทำให้เริ่มส่องใหม่ถ้าเพิ่งโดนตีจนหลุดไป */
  private gaze(p: Pl, on: unknown, x: unknown, z: unknown): void {
    const g = this.g; if (on === false) { this.looks.delete(p.id); return; } let q = this.looks.get(p.id);
    if (!q) { if (!on) return; const no = !count(p.inv, 'binocs') ? 'ไม่มีกล้องส่องทางไกลในกระเป๋า' : p.veh ? 'ลงจากรถก่อนถึงจะส่องกล้องได้' : p.sleep ? 'ตื่นก่อนถึงจะส่องกล้องได้' : g.combat.holds.has(p.id) ? 'โดนจับอยู่ ดิ้นให้หลุดก่อน' : ''; if (no) { g.tell(p, no, 'warn'); g.to(p, { k: 'gear', o: 'look', on: false }); return; } g.stop(p); letGo(g, p); q = { dx: 0, dz: 0 }; this.looks.set(p.id, q); }
    if (ok(x) && ok(z)) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), k = d > LOOK.R ? LOOK.R / d : 1; q.dx = dx * k; q.dz = dz * k; }
  }
  /** ตามองอยู่ที่อื่น: บอกว่ามีซอมบี้กี่ตัวใกล้ตัวหรือกำลังพุ่งมาหา */
  private watch(p: Pl): void { let n = 0; for (const z of this.g.zeds.list) { const d = (z.x - p.x) ** 2 + (z.z - p.z) ** 2; if (d < LOOK.NEAR ** 2 || (z.tgt === p.id && d < 400)) n++; } if (n === (this.near.get(p.id) ?? 0)) return; this.near.set(p.id, n); this.g.to(p, { k: 'gear', o: 'near', n }); }

  // ───────── จุดต่อ ─────────
  hello(p: Pl): void { this.drop(p, 'gone'); }
  drop(p: Pl, why: Why): void { void why; this.near.delete(p.id); if (this.looks.delete(p.id)) this.g.to(p, { k: 'gear', o: 'look', on: false }); }
  hear(p: Pl, m: C2S): boolean {
    if (m.k !== 'gear') return false;
    if (m.o === 'look') { this.gaze(p, m.on, m.x, m.z); return true; } return false;
  }
  bar(p: Pl, m: C2S): boolean { if (this.looks.has(p.id) && !QUIET.has(m.k)) this.drop(p, ''); return false; }
  still(p: Pl, x: number, z: number, a: number): boolean { void x; void z; if (!this.looks.has(p.id)) return false; p.a = a; return true; }
  act(p: Pl): number { return this.looks.has(p.id) ? ACT3.look : 0; }
  /** ส่งสิ่งมีชีวิตรอบจุดกึ่งกลางระหว่างตัวกับที่มอง จึงเห็นทั้งฝูงข้างหน้าและตัวที่เดินเข้ามาข้างหลัง */
  eye(p: Pl): [number, number] | undefined { const q = this.looks.get(p.id); return q && [p.x + q.dx / 2, p.z + q.dz / 2]; }
  update(dt: number): void {
    if ((this.t -= dt) > 0) return; this.t = .5; const g = this.g;
    for (const id of this.looks.keys()) { const p = g.pls.get(id); if (p) this.watch(p); }
  }
}
