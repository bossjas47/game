/** เสื้อชูชีพ (ว่ายน้ำ) และกีตาร์: สถานะของตัวเราในเครื่อง */
import { clamp, lerp } from '../../shared/const';
import { ACT3 } from '../../shared/gear/acts';
import { SWIM, afloat, deep } from '../../shared/gear/camp';
import type { Sim } from '../world';
import type { KitPart } from './kit';

export class CampKit implements KitPart {
  /** กำลังว่ายน้ำอยู่ */ wet = false;
  constructor(private s: Sim) {}
  clear(): void { this.wet = false; }
  private get in(): boolean { const s = this.s; return !s.car && !s.up && deep(s.w, s.x, s.z); }
  step(): boolean { const s = this.s; this.wet = this.in; if (this.wet) s.dodge.next = Math.max(s.dodge.next, s.now + .3); return false; }
  swim(): boolean { const s = this.s; return !s.down && afloat(s.inv, s.eq); }
  calm(): boolean { return this.wet; }
  pace(): number { return this.wet ? SWIM.pace * lerp(SWIM.tired, 1, clamp(Math.min(this.s.stam, this.s.me.st) / SWIM.low, 0, 1)) : 1; }
  turn(): number { return this.wet ? SWIM.turn : 99; }
  /** เพิ่งลงน้ำ: ปล่อยของที่เข็นหรือถือค้างอยู่ทันที เซิร์ฟเวอร์ทำเหมือนกัน */
  after(): void { const w = this.in; if (w && !this.wet) this.s.kit.let(); this.wet = w; }
  act(): number { return this.wet ? ACT3.swim : 0; }
}
