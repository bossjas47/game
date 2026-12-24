/** หน้าไม้ ถังดับเพลิง และลายแทง: สถานะของตัวเราในเครื่อง */
import { ACT3 } from '../../shared/gear/acts';
import { DIG } from '../../shared/gear/hunt';
import { mkOp } from '../../shared/gear/op';
import { hasTool } from '../../shared/items';
import type { S2C } from '../../shared/net';
import type { Target } from '../near';
import type { Sim } from '../world';
import type { KitPart } from './kit';

/** จุดในลายแทงที่ยังไม่มีใครขุด x,z = กลางหลุม */
export interface Spot { id: number; x: number; z: number }

export class HuntKit implements KitPart {
  /** ทุกจุดที่ทีมรู้ */ spots: readonly Spot[] = [];
  /** กำลังพ่นถังดับเพลิงถึงเมื่อไร */ till = 0;
  constructor(private s: Sim) {}
  get jet(): boolean { return this.s.now < this.till; }
  act(): number { return this.jet ? ACT3.spray : 0; }
  pace(): number { return this.jet ? .62 : 1; }
  calm(): boolean { return this.jet; }
  msg(m: S2C): void { if (m.k !== 'gear' || m.o !== 'digs') return; const L = m.l ?? [], S: Spot[] = []; for (let i = 0; i + 2 < L.length; i += 3) S.push({ id: L[i], x: L[i + 1] + .5, z: L[i + 2] + .5 }); this.spots = S; }
  clear(): void { this.till = 0; this.spots = []; }
}
/** จุดขุดของลายแทงที่ยืนอยู่ใกล้ */
export function huntTargets(s: Sim, out: Target[]): void {
  for (const q of s.kit.hunt.spots) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d > DIG.r || !s.w.reach(s.x, s.z, q.x, q.z)) continue; out.push({ kind: 'gear', id: q.id, n: 'จุดในลายแทง', x: q.x, y: .7, z: q.z, d, ops: [mkOp('digx', 'ขุด', DIG.t, !!hasTool(s.inv, 'dig'), 'ต้องมีจอบหรือพลั่วถึงจะขุดได้', 6)], score: d * .5 - 1.3 }); }
}
