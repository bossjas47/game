/** กล้องส่องทางไกล เสื้อคลุมกลิ่นซอมบี้ กล้องมองกลางคืน และโดรน: ส่วนที่มีผลกับการเดินและมุมมองของตัวเรา */
import { MAP, angDiff, angTo, clamp } from '../../shared/const';
import { ACT3 } from '../../shared/gear/acts';
import { FLY, LOOK } from '../../shared/gear/scout';
import { PF, type S2C } from '../../shared/net';
import type { Sim } from '../world';
import type { KitPart, Spy } from './kit';

/** โดรนหนึ่งลำบนฟ้า: tx,tz,ta = ที่เซิร์ฟเวอร์บอกล่าสุด x,z,a,y = ที่วาด c = ถ่าน % own = มีคนบังคับอยู่ */
export interface Drone { id: number; tx: number; tz: number; ta: number; x: number; z: number; a: number; y: number; /** ความเร็วที่ใช้เอียงตัวและเสียงใบพัด */ vx: number; vz: number; c: number; own: boolean }

export class ScoutKit implements KitPart {
  /** กำลังส่องกล้อง */ look = false; /** จุดที่มองเทียบกับตัว */ lx = 0; lz = 0; /** ทิศที่มอง */ la = 0; /** ตามองอยู่ที่อื่น: ซอมบี้ใกล้ตัวกี่ตัว */ near = 0; /** เลื่อนจุดที่มองด้วยเมาส์ (ทิศในโลก 0–1) */ px = 0; pz = 0; /** กล้องส่องซูมออกกี่เท่า จอตั้งกว้างกว่า */ wide = 1.5;
  /** กลิ่นบนเสื้อคลุมที่ใส่อยู่ (%) 0 = ไม่มี และซอมบี้ยังแยกไม่ออกอยู่ไหม */ smell = 0; masked = false; /** ใครมีเลือดซอมบี้ทาอยู่ */ stains = new Set<number>();
  /** เปิดกล้องมองกลางคืนอยู่ และใครเปิดอยู่บ้าง */ nv = false; nvs = new Set<number>();
  /** กำลังบังคับโดรน และตำแหน่งที่เราขยับเองโดยไม่รอเซิร์ฟเวอร์ */ fly = false; fx = 0; fz = 0; fa = 0; vx = 0; vz = 0; /** โดรนทุกลำที่บินอยู่ ตามเลขคนบังคับ */ drones = new Map<number, Drone>(); /** โดรนของเราที่ตกอยู่ รอไปเก็บ */ fell: { u: number; x: number; z: number } | null = null; /** โดรนของเราถูกปล่อยไปแล้วเมื่อ (รอเซิร์ฟเวอร์ยืนยัน) */ private at = 0;
  private v = 0; private t = 0; private moved = false; private readonly eye: Spy = { x: 0, z: 0, a: 0, half: 1, near: 3.6, far: 50 }; private readonly top: Spy = { x: 0, z: 0, a: 0, half: Math.PI, near: 40, far: 44, high: true, free: true }; private readonly spot = { x: 0, z: 0, wide: 1.5, up: 0 };
  constructor(private s: Sim) {}
  msg(m: S2C): void { if (m.k !== 'gear') return; if (m.o === 'look') this.look = !!m.on; else if (m.o === 'near') this.near = m.n ?? 0; else if (m.o === 'smell') { this.smell = m.n ?? 0; this.masked = !!m.on; } else if (m.o === 'stain') this.stains = new Set(m.l); else if (m.o === 'nv') this.nv = !!m.on; else if (m.o === 'nvs') this.nvs = new Set(m.l); else if (m.o === 'drone') this.fly = !!m.on; else if (m.o === 'dr') this.sky(m.l ?? []); else if (m.o === 'drfell') this.fell = { u: m.id ?? 0, x: m.x ?? 0, z: m.z ?? 0 }; }
  clear(): void { this.look = this.masked = this.nv = this.fly = false; this.fell = null; this.drones.clear(); this.near = this.v = this.px = this.pz = this.smell = 0; this.stains.clear(); this.nvs.clear(); }
  /** ตาไม่ได้อยู่กับตัว */
  get away(): boolean { return this.look || this.fly; }
  /** โดรนของเราที่ยังอยู่บนฟ้า */
  get mine(): Drone | undefined { return this.drones.get(this.s.id); }
  /** เริ่มหรือเลิกส่องกล้อง */
  gaze(on: boolean): void {
    const s = this.s; if (on === this.look) return; if (on) this.recall(); this.look = on; this.near = this.v = this.px = this.pz = 0; if (!on) { s.cmd({ k: 'gear', o: 'look', on: false }); return; }
    s.job = null; s.fl &= ~(PF.run | PF.aim); this.la = s.a; this.lx = Math.sin(s.a) * LOOK.FIRST; this.lz = Math.cos(s.a) * LOOK.FIRST; this.hold(); this.t = s.now + .2; s.cmd({ k: 'gear', o: 'look', on: true, x: +(s.x + this.lx).toFixed(1), z: +(s.z + this.lz).toFixed(1) });
  }
  /** กดเปิดปิดกล้องมองกลางคืน เห็นผลทันที เซิร์ฟเวอร์แก้ให้ถ้าทำไม่ได้ */
  dark(on: boolean): void { this.nv = on; this.s.cmd({ k: 'gear', o: 'nv', on }); }
  /** รายชื่อโดรนบนฟ้าจากเซิร์ฟเวอร์ ชุดละหกตัวเลข */
  private sky(l: number[]): void {
    const on = new Set<number>(); for (let i = 0; i + 5 < l.length; i += 6) { const id = l[i]; on.add(id); let d = this.drones.get(id); if (!d) this.drones.set(id, (d = { id, tx: 0, tz: 0, ta: 0, x: l[i + 1], z: l[i + 2], a: l[i + 3], y: 1.2, vx: 0, vz: 0, c: 0, own: true })); d.tx = l[i + 1]; d.tz = l[i + 2]; d.ta = l[i + 3]; d.c = l[i + 4]; d.own = l[i + 5] > 0; } for (const id of this.drones.keys()) if (!on.has(id)) this.drones.delete(id);
    const m = this.mine; if (this.fly && m && this.s.now > this.at + 1) { const d = Math.hypot(m.tx - this.fx, m.tz - this.fz); if (d > 7) { this.fx += (m.tx - this.fx) * .5; this.fz += (m.tz - this.fz) * .5; } if (!m.own) this.fly = false; }
  }
  /** ปล่อยโดรน หรือกลับไปบังคับลำที่กำลังบินกลับ */
  launch(u: number): void { const s = this.s, m = this.mine; if (this.fly) return; this.gaze(false); this.fly = true; this.near = this.v = this.px = this.pz = this.vx = this.vz = 0; this.fell = null; this.at = s.now; this.fx = m?.x ?? s.x; this.fz = m?.z ?? s.z; this.fa = m?.a ?? s.a; s.job = null; s.fl &= ~(PF.run | PF.aim); s.cmd({ k: 'gear', o: 'drup', id: u }); }
  /** วางรีโมต โดรนบินกลับมาเอง */
  recall(): void { if (!this.fly) return; this.fly = false; this.near = 0; this.s.cmd({ k: 'gear', o: 'drhome' }); }
  /** จุดที่มองไม่ไกลเกินกำลังกล้อง และไม่หลุดขอบแผนที่ */
  private hold(): void { const s = this.s, d = Math.hypot(this.lx, this.lz), k = d > LOOK.R ? LOOK.R / d : 1; this.lx = clamp(this.lx * k, 2 - s.x, MAP - 2 - s.x); this.lz = clamp(this.lz * k, 2 - s.z, MAP - 2 - s.z); }
  /** หลุดเพราะตัวเราทำอย่างอื่น */
  private lost(): boolean { const s = this.s; return !!s.dodge.on || s.dodge.held > 0 || !!s.car || !s.ghostOk(); }
  /** บินตามจอย มีแรงเฉื่อย ฝนทำให้ช้าและส่าย */
  private pilot(dt: number, mx: number, mz: number): boolean {
    const s = this.s; if (this.lost()) { this.recall(); return false; } s.cool = Math.max(s.cool, s.now + .15); const x = mx + this.px, z = mz + this.pz, l = Math.hypot(x, z), m = Math.min(1, l), v = FLY.V * (1 - .35 * Math.min(1, s.rain)), k = 1 - Math.exp(-dt * 2.8), w = Math.min(1, s.rain) * 1.5;
    this.vx += ((l > .05 ? x / l * m * v : 0) - this.vx) * k; this.vz += ((l > .05 ? z / l * m * v : 0) - this.vz) * k; let dx = this.fx + (this.vx + Math.sin(s.now * 2.3) * w) * dt - s.x, dz = this.fz + (this.vz + Math.cos(s.now * 1.7) * w) * dt - s.z; const d = Math.hypot(dx, dz); if (d > FLY.R - 1) { dx *= (FLY.R - 1) / d; dz *= (FLY.R - 1) / d; } this.fx = clamp(s.x + dx, 3, MAP - 3); this.fz = clamp(s.z + dz, 3, MAP - 3);
    if (Math.hypot(this.vx, this.vz) > .8) this.fa += angDiff(this.fa, angTo(this.vx, this.vz)) * (1 - Math.exp(-dt * 4)); if (d > 2) s.a += angDiff(s.a, angTo(dx, dz)) * (1 - Math.exp(-dt * 6)); s.push(); if (s.now > this.t) { this.t = s.now + .2; s.send(JSON.stringify({ k: 'gear', o: 'drpos', x: +this.fx.toFixed(1), z: +this.fz.toFixed(1), a: +this.fa.toFixed(2) })); } return true;
  }
  step(dt: number, mx: number, mz: number): boolean {
    const s = this.s; if (this.fly) return this.pilot(dt, mx, mz); if (!this.look) return false; if (this.lost()) { this.gaze(false); return false; } s.cool = Math.max(s.cool, s.now + .15);
    const x = mx + this.px, z = mz + this.pz, l = Math.hypot(x, z), m = Math.min(1, l); this.v += (m * LOOK.V - this.v) * (1 - Math.exp(-dt * 6)); if (m > .06) { this.lx += x / l * this.v * dt; this.lz += z / l * this.v * dt; this.hold(); this.moved = true; if (Math.hypot(this.lx, this.lz) > 1) this.la = angTo(this.lx, this.lz); }
    s.a += angDiff(s.a, this.la) * (1 - Math.exp(-dt * 12)); s.push(); if (this.moved && s.now > this.t) { this.moved = false; this.t = s.now + .2; s.send(JSON.stringify({ k: 'gear', o: 'look', x: +(s.x + this.lx).toFixed(1), z: +(s.z + this.lz).toFixed(1) })); } return true;
  }
  let(): boolean { if (this.fly) { this.recall(); return true; } if (!this.look) return false; this.gaze(false); return true; }
  act(): number { return this.look ? ACT3.look : this.fly ? ACT3.pilot : 0; }
  /** ส่องกล้อง: มองจากตัวเราไปทางที่ส่อง กำแพงจึงยังบังเหมือนเดิม โดรน: มองลงมาจากข้างบน ไม่มีอะไรบังนอกจากหลังคา */
  spy(): Spy | null {
    if (this.fly && !this.lost()) { const e = this.top; e.x = this.fx; e.z = this.fz; return e; } if (!this.look || this.lost()) return null; const { s, eye } = this, d = Math.hypot(this.lx, this.lz); eye.x = s.x; eye.z = s.z; eye.a = this.la; eye.half = Math.min(1.45, Math.atan2(17, Math.max(3, d)) + .16); eye.far = d + 20; eye.high = s.up > 0; return eye;
  }
  view(): { x: number; z: number; wide?: number; up?: number } | null {
    if (this.fly && !this.lost()) { const e = this.spot; e.x = this.fx; e.z = this.fz; e.wide = this.wide * 1.15; e.up = 1.5; return e; }
    if (!this.look || this.lost()) return null; const { s, spot } = this; spot.x = s.x + this.lx; spot.z = s.z + this.lz; spot.wide = this.wide; spot.up = 0; return spot;
  }
}
