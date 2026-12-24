/** นาฬิกาปลุก คีมตัดเหล็ก และแท่งระเบิด: สถานะของตัวเราในเครื่อง */
import { CLOCK } from '../../shared/gear/blast';
import type { S2C } from '../../shared/net';
import type { Sim } from '../world';
import type { KitPart } from './kit';

/** นาฬิกาที่วางอยู่ในโลก bell = เวลาของเซิร์ฟเวอร์ที่จะดัง 0 = เงียบ r = ทิศที่หันหน้า */
export interface Clk { id: number; x: number; z: number; r: number; bell: number }
/** ชนวนที่กำลังไหม้: ตกที่ x0,z0 แล้วกลิ้งไปหยุดที่ x,z t = ตกเมื่อ end = จะระเบิดเมื่อ (เวลาของเครื่อง s.now) */
export interface Fuse { id: number; x0: number; z0: number; x: number; z: number; t: number; end: number }
export class BlastKit implements KitPart {
  readonly fuses = new Map<number, Fuse>();
  private list: Clk[] = []; private t = -9;
  constructor(private s: Sim) {}
  clear(): void { this.list = []; this.t = -9; this.fuses.clear(); }
  msg(m: S2C): void {
    if (m.k === 'os' || m.k === 'obj-') this.t = -9; else if (m.k === 'fx' && m.i && m.t === 'fuse') { const [x, z] = m.l ?? [m.x, m.z]; this.fuses.set(m.i, { id: m.i, x0: m.x, z0: m.z, x, z, t: this.s.now, end: this.s.now + (m.b ?? 4) }); } else if (m.k === 'fx' && m.i && m.t === 'dyn') this.fuses.delete(m.i);
  }
  /** นาฬิการอบตัว ภาพ เสียง และตัวเลขใช้รายการเดียวกัน ค้นใหม่ทุก .3 วินาที */
  clocks(): readonly Clk[] {
    const { s } = this; if (Math.abs(s.now - this.t) < .3) return this.list; this.t = s.now; const L: Clk[] = [];
    for (const [id, st] of s.os) { if (st.bell === undefined) continue; const o = s.w.objs.get(id); if (o?.t === CLOCK && Math.abs(o.x - s.x) < 56 && Math.abs(o.z - s.z) < 56) L.push({ id, x: o.x + .5, z: o.z + .5, r: o.r, bell: st.bell }); }
    return this.list = L;
  }
}
