/** กล้องส่องทางไกล เสื้อคลุมกลิ่นซอมบี้ กล้องมองกลางคืน และโดรน: ส่วนที่มีผลกับการเดินและมุมมองของตัวเรา */
import { MAP, angDiff, angTo, clamp } from '../../shared/const';
import { ACT3 } from '../../shared/gear/acts';
import { LOOK } from '../../shared/gear/scout';
import { PF, type S2C } from '../../shared/net';
import type { Sim } from '../world';
import type { KitPart, Spy } from './kit';

export class ScoutKit implements KitPart {
  /** กำลังส่องกล้อง */ look = false; /** จุดที่มองเทียบกับตัว */ lx = 0; lz = 0; /** ทิศที่มอง */ la = 0; /** ตามองอยู่ที่อื่น: ซอมบี้ใกล้ตัวกี่ตัว */ near = 0; /** เลื่อนจุดที่มองด้วยเมาส์ (ทิศในโลก 0–1) */ px = 0; pz = 0; /** กล้องส่องซูมออกกี่เท่า จอตั้งกว้างกว่า */ wide = 1.5;
  /** กลิ่นบนเสื้อคลุมที่ใส่อยู่ (%) 0 = ไม่มี และซอมบี้ยังแยกไม่ออกอยู่ไหม */ smell = 0; masked = false; /** ใครมีเลือดซอมบี้ทาอยู่ */ stains = new Set<number>();
  /** เปิดกล้องมองกลางคืนอยู่ และใครเปิดอยู่บ้าง */ nv = false; nvs = new Set<number>();
  private v = 0; private t = 0; private moved = false; private readonly eye: Spy = { x: 0, z: 0, a: 0, half: 1, near: 3.6, far: 50 }; private readonly spot = { x: 0, z: 0, wide: 1.5, up: 0 };
  constructor(private s: Sim) {}
  msg(m: S2C): void { if (m.k !== 'gear') return; if (m.o === 'look') this.look = !!m.on; else if (m.o === 'near') this.near = m.n ?? 0; else if (m.o === 'smell') { this.smell = m.n ?? 0; this.masked = !!m.on; } else if (m.o === 'stain') this.stains = new Set(m.l); else if (m.o === 'nv') this.nv = !!m.on; else if (m.o === 'nvs') this.nvs = new Set(m.l); }
  clear(): void { this.look = this.masked = this.nv = false; this.near = this.v = this.px = this.pz = this.smell = 0; this.stains.clear(); this.nvs.clear(); }
  /** ตาไม่ได้อยู่กับตัว */
  get away(): boolean { return this.look; }
  /** เริ่มหรือเลิกส่องกล้อง */
  gaze(on: boolean): void {
    const s = this.s; if (on === this.look) return; this.look = on; this.near = this.v = this.px = this.pz = 0; if (!on) { s.cmd({ k: 'gear', o: 'look', on: false }); return; }
    s.job = null; s.fl &= ~(PF.run | PF.aim); this.la = s.a; this.lx = Math.sin(s.a) * LOOK.FIRST; this.lz = Math.cos(s.a) * LOOK.FIRST; this.hold(); this.t = s.now + .2; s.cmd({ k: 'gear', o: 'look', on: true, x: +(s.x + this.lx).toFixed(1), z: +(s.z + this.lz).toFixed(1) });
  }
  /** กดเปิดปิดกล้องมองกลางคืน เห็นผลทันที เซิร์ฟเวอร์แก้ให้ถ้าทำไม่ได้ */
  dark(on: boolean): void { this.nv = on; this.s.cmd({ k: 'gear', o: 'nv', on }); }
  /** จุดที่มองไม่ไกลเกินกำลังกล้อง และไม่หลุดขอบแผนที่ */
  private hold(): void { const s = this.s, d = Math.hypot(this.lx, this.lz), k = d > LOOK.R ? LOOK.R / d : 1; this.lx = clamp(this.lx * k, 2 - s.x, MAP - 2 - s.x); this.lz = clamp(this.lz * k, 2 - s.z, MAP - 2 - s.z); }
  /** หลุดเพราะตัวเราทำอย่างอื่น */
  private lost(): boolean { const s = this.s; return !!s.dodge.on || s.dodge.held > 0 || !!s.car || !s.ghostOk(); }
  step(dt: number, mx: number, mz: number): boolean {
    const s = this.s; if (!this.look) return false; if (this.lost()) { this.gaze(false); return false; } s.cool = Math.max(s.cool, s.now + .15);
    const x = mx + this.px, z = mz + this.pz, l = Math.hypot(x, z), m = Math.min(1, l); this.v += (m * LOOK.V - this.v) * (1 - Math.exp(-dt * 6)); if (m > .06) { this.lx += x / l * this.v * dt; this.lz += z / l * this.v * dt; this.hold(); this.moved = true; if (Math.hypot(this.lx, this.lz) > 1) this.la = angTo(this.lx, this.lz); }
    s.a += angDiff(s.a, this.la) * (1 - Math.exp(-dt * 12)); s.push(); if (this.moved && s.now > this.t) { this.moved = false; this.t = s.now + .2; s.send(JSON.stringify({ k: 'gear', o: 'look', x: +(s.x + this.lx).toFixed(1), z: +(s.z + this.lz).toFixed(1) })); } return true;
  }
  let(): boolean { if (!this.look) return false; this.gaze(false); return true; }
  act(): number { return this.look ? ACT3.look : 0; }
  /** มองจากตัวเราไปทางที่ส่อง กำแพงจึงยังบังเหมือนเดิม */
  spy(): Spy | null {
    if (!this.look || this.lost()) return null; const { s, eye } = this, d = Math.hypot(this.lx, this.lz); eye.x = s.x; eye.z = s.z; eye.a = this.la; eye.half = Math.min(1.45, Math.atan2(17, Math.max(3, d)) + .16); eye.far = d + 20; eye.high = s.up > 0; return eye;
  }
  view(): { x: number; z: number; wide?: number; up?: number } | null { if (!this.look || this.lost()) return null; const { s, spot } = this; spot.x = s.x + this.lx; spot.z = s.z + this.lz; spot.wide = this.wide; spot.up = 0; return spot; }
}
