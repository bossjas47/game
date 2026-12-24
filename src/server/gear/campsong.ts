/** กีตาร์: ใครเล่นเพลงอะไรอยู่ เริ่มเมื่อไร และคนที่นั่งฟังใกล้ ๆ ใจสงบเร็วขึ้น คนที่มาเล่นใกล้กันเข้าเพลงเดียวกันเสมอ เสียงไม่ตีกัน */
import { isHeld } from '../../shared/combat';
import { ACT, HOLD } from '../../shared/const';
import { OT } from '../../shared/defs';
import { ACT3 } from '../../shared/gear/acts';
import { GUITAR, SONG } from '../../shared/gear/camp';
import type { C2S, S2C } from '../../shared/net';
import { letGo } from '../body';
import type { Game } from '../game';
import type { Pl } from '../types';

/** วงที่เล่นเพลงเดียวกันอยู่: n = เพลง t = เวลาเริ่มตามนาฬิกาเซิร์ฟเวอร์ (มิลลิวินาที) men = คนเล่นเรียงตามที่เข้ามา พร้อมจุดที่นั่งและเวลาที่เริ่มนั่ง คนแรกเล่นทำนอง ที่เหลือเล่นคลอ */
interface Band { n: number; t: number; men: Map<Pl, [number, number, number]> }
/** คำสั่งที่ทำได้โดยไม่ต้องวางกีตาร์ */
const FREE = new Set(['light', 'lamp', 'seat']), FIRE = OT('campfire'), EVERY = .5;
export const sitting = (p: Pl): boolean => p.anim === ACT.sit || p.anim === ACT.sit + HOLD;

export class Song {
  private who = new Map<Pl, Band>(); private next = 0; private beat = 0; /** บอกคนฟังซ้ำได้อีกเมื่อ */ private told = new WeakMap<Pl, number>();
  constructor(private g: Game) {}
  on(p: Pl): boolean { return this.who.size > 0 && this.who.has(p); }
  private held(p: Pl): boolean { return p.inv.some(i => i.u === p.eq.main && i.t === GUITAR); }
  private msg(p: Pl): S2C { const b = this.who.get(p); return b ? { k: 'gear', o: 'strum', p: p.id, n: b.n, t: b.t, a: [...b.men.keys()].indexOf(p), on: true } : { k: 'gear', o: 'strum', p: p.id, on: false }; }
  /** คนที่เพิ่งเข้ามาได้ยินเพลงที่เล่นค้างอยู่ตรงจังหวะเดียวกับคนอื่น */
  hello(p: Pl): void { for (const q of this.who.keys()) this.g.to(p, this.msg(q)); }

  // ───────── เล่น หยุด ─────────
  hear(p: Pl, m: C2S): boolean { if (m.o !== 'strum') return false; if (m.on) this.play(p, Math.floor(Number(m.n))); else this.stop(p); return true; }
  private play(p: Pl, n: number): void {
    const { g } = this, no = (t: string): void => { g.tell(p, t, 'warn'); g.to(p, this.msg(p)); }; if (!(n >= 0 && n < SONG.n)) return; if (p.sleep || isHeld(p.anim)) return; if (p.veh) { no('ลงจากรถก่อน แล้วค่อยเล่น'); return; } if (!this.held(p)) { no('ต้องถือกีตาร์ก่อน'); return; }
    const old = this.who.get(p), t = Math.round(g.time * 1000) + SONG.lead; if (old) { if (old.n === n) return; old.n = n; old.t = t; for (const q of old.men.keys()) g.all(this.msg(q)); return; }
    if (p.job) g.stop(p); letGo(g, p); p.anim = 0; let b: Band | undefined, d: number = SONG.hear; for (const [q, c] of this.who) { const k = Math.hypot(q.x - p.x, q.z - p.z); if (k < d) { d = k; b = c; } }
    if (b) g.tell(p, `เล่นคลอเพลงเดียวกับ${[...b.men.keys()][0].name}`, 'good'); else b = { n, t, men: new Map() }; b.men.set(p, [p.x, p.z, g.time]); this.who.set(p, b); g.all(this.msg(p));
  }
  /** หยุดเล่น คนที่เหลือในวงเล่นต่อไม่ขาดตอน และมีคนเล่นทำนองเสมอ */
  stop(p: Pl): void { const { g } = this, b = this.who.get(p); if (!b) return; this.who.delete(p); b.men.delete(p); g.all(this.msg(p)); for (const q of b.men.keys()) g.all(this.msg(q)); }
  /** จะใช้มือทำอย่างอื่น: วางกีตาร์ให้เอง ไม่ต้องกดหยุดก่อน */
  bar(p: Pl, m: C2S): boolean { if (this.on(p) && !FREE.has(m.k)) this.stop(p); return false; }
  moved(p: Pl): void { const q = this.on(p) && this.who.get(p)!.men.get(p); if (!q) return; if (this.g.time < q[2] + .3) { q[0] = p.x; q[1] = p.z; } else if (Math.hypot(p.x - q[0], p.z - q[1]) > .4) this.stop(p); } // ช่วงแรกเป็นก้าวสุดท้ายก่อนนั่งที่เพิ่งมาถึง

  // ───────── คนฟัง ─────────
  private fire(p: Pl): boolean { const { g } = this; let f = false; g.w.near(p.x, p.z, 4, o => { if (o.t === FIRE && (g.s.os.get(o.id)?.fire ?? 0) > 0) f = true; }); return f; }
  /** ครึ่งวินาทีครั้ง: เลิกเล่นถ้ามือไปทำอย่างอื่นแล้ว (เช่นเริ่มเข็นรถเข็น) ใจสงบ หายล้าทีละนิด ข้างกองไฟและตอนนั่งได้ผลมากกว่า ฟังสองตัวพร้อมกันไม่บวกกัน */
  update(): void {
    const { g } = this; if (!this.who.size || g.time < this.next) return; this.next = g.time + EVERY; this.beat++; for (const p of [...this.who.keys()]) if (!p.conn || p.dead || p.down > 0 || p.sleep || p.veh || !this.held(p) || g.gear?.act(p) !== ACT3.strum) this.stop(p);
    const by = [...this.who.keys()].map(p => ({ p, f: this.fire(p) })); if (this.beat % 4 === 0) for (const { p } of by) g.zeds.noise(p.x, p.z, SONG.noise);
    for (const q of g.live) {
      if (q.dead || q.down > 0 || q.sleep) continue; let k = 0; for (const { p, f } of by) if (Math.hypot(p.x - q.x, p.z - q.z) <= SONG.calm) k = Math.max(k, f ? SONG.fire : 1); if (!k) continue; k = Math.min(SONG.top, this.on(q) || sitting(q) ? k * SONG.sit : k); const s = q.s;
      if (s.pa > 12 && !this.on(q) && !(this.told.get(q)! > g.time)) { this.told.set(q, g.time + 240); g.tell(q, sitting(q) ? 'ฟังเพลงแล้วใจสงบลง' : 'ฟังเพลงแล้วใจสงบลง นั่งฟังยิ่งสงบเร็วขึ้น', 'good'); }
      s.pa = Math.max(0, s.pa - SONG.pa * k * EVERY); if (s.re < SONG.cap) s.re = Math.min(SONG.cap, s.re + SONG.rest * k * g.rate * EVERY);
    }
  }
}
