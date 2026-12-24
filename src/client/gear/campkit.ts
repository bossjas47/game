/** เสื้อชูชีพ (ว่ายน้ำ) และกีตาร์: สถานะของตัวเราในเครื่อง */
import { clamp, lerp } from '../../shared/const';
import { ACT3 } from '../../shared/gear/acts';
import { GUITAR, SWIM, afloat, deep } from '../../shared/gear/camp';
import type { S2C } from '../../shared/net';
import type { Sim } from '../world';
import type { KitPart } from './kit';

/** คนที่กำลังเล่นกีตาร์: n = เพลง t = เวลาเริ่มตามนาฬิกาเซิร์ฟเวอร์ (มิลลิวินาที) part = 0 ทำนอง มากกว่านั้น = เล่นคลอ */
export interface Tuned { n: number; t: number; part: number }
export class CampKit implements KitPart {
  /** กำลังว่ายน้ำอยู่ */ wet = false; /** ผู้เล่น → เพลงที่เล่นอยู่ */ readonly songs = new Map<number, Tuned>(); /** เพลงที่เลือกไว้ล่าสุด */ tune = 0; /** กดเล่นแล้ว รอเซิร์ฟเวอร์ตอบถึงเมื่อไร */ private ask = -9;
  constructor(private s: Sim) {}
  clear(): void { this.wet = false; this.songs.clear(); this.ask = -9; }

  // ───────── กีตาร์ ─────────
  msg(m: S2C): void { if (m.k !== 'gear' || m.o !== 'strum') return; const p = m.p ?? 0, me = p === this.s.id; if (m.on) this.songs.set(p, { n: m.n ?? 0, t: m.t ?? 0, part: m.a ?? 0 }); else this.songs.delete(p); if (me) { this.ask = -9; if (m.on) this.tune = m.n ?? 0; } }
  /** ถือกีตาร์อยู่ในมือ */ get held(): boolean { return this.s.held?.t === GUITAR; }
  /** เราเองกำลังเล่นอยู่ (หรือเพิ่งกดเล่น) */ get plays(): boolean { return this.songs.has(this.s.id) || this.s.now < this.ask; }
  /** เล่นเพลงที่ n หรือเปลี่ยนเพลงถ้าเล่นอยู่แล้ว */
  play(n: number): void { const { s } = this; this.tune = n; if (!this.songs.has(s.id)) this.ask = s.now + 1.5; s.cmd({ k: 'gear', o: 'strum', n, on: true }); }
  /** หยุดเล่น คืน true ถ้าเล่นอยู่ */
  hush(): boolean { if (!this.plays) return false; this.songs.delete(this.s.id); this.ask = -9; this.s.cmd({ k: 'gear', o: 'strum', on: false }); return true; }
  let(): boolean { return this.hush(); }

  // ───────── ว่ายน้ำ ─────────
  private get in(): boolean { const s = this.s; return !s.car && !s.up && deep(s.w, s.x, s.z); }
  /** ขยับจอยเมื่อไรก็ลุกขึ้นเดินทันที */
  step(_dt: number, mx: number, mz: number): boolean { const s = this.s; if (Math.hypot(mx, mz) > .2 && this.plays) this.hush(); this.wet = this.in; if (this.wet) s.dodge.next = Math.max(s.dodge.next, s.now + .3); return false; }
  swim(): boolean { const s = this.s; return !s.down && afloat(s.inv, s.eq); }
  calm(): boolean { return this.wet; }
  pace(): number { return this.wet ? SWIM.pace * lerp(SWIM.tired, 1, clamp(Math.min(this.s.stam, this.s.me.st) / SWIM.low, 0, 1)) : 1; }
  turn(): number { return this.wet ? SWIM.turn : 99; }
  /** เพิ่งลงน้ำ: ปล่อยของที่เข็นหรือถือค้างอยู่ทันที เซิร์ฟเวอร์ทำเหมือนกัน */
  after(): void { const w = this.in; if (w && !this.wet) this.s.kit.let(); this.wet = w; }
  act(): number { return this.wet ? ACT3.swim : this.plays ? ACT3.strum : 0; }
}
