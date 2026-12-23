/** ก้าวหลบและตอนโดนจับของตัวเรา: ขยับเองทันทีไม่รอเซิร์ฟเวอร์ เดินผ่าน World.move จึงไม่ทะลุกำแพง รั้ว หรือลงน้ำ */
import { ACT2, dashAt, dodgeOf } from '../shared/combat';
import { ACT, PLAYER_R, TAU, angDiff, angTo } from '../shared/const';
import { carPush } from '../shared/defs';
import type { Sim } from './world';

export class Dash {
  /** กำลังก้าวอยู่: ทิศ เวลาที่ผ่านไป เวลาทั้งหมด ระยะ */ on: { a: number; t: number; T: number; d: number } | null = null; /** หลบได้อีกเมื่อ */ next = 0; /** ก้าวล่าสุดพักนานเท่าไร ใช้วาดวงรอบปุ่ม */ rest = 1;
  /** โดนซอมบี้จับอยู่กี่ตัว ดิ้นไปแล้วกี่ส่วนร้อย โดนดึงขาจนล้ม และเริ่มเมื่อ */ held = 0; grip = 0; leg = false; since = 0; private last = 0;
  constructor(private s: Sim) {}
  /** หลบไปทาง a (มุมในโลก) คืน false = ตอนนี้หลบไม่ได้ */
  go(a: number): boolean {
    const s = this.s; if (this.on || this.held || s.now < this.next || !s.ghostOk() || s.car || s.up || (s.act === ACT.climb && s.now - s.actT < s.actD)) return false;
    const D = dodgeOf({ ...s.me, st: Math.min(s.me.st, s.stam) }, s.load, s.cap, s.lv('fit')); s.job = null; s.cmd({ k: 'dodge', a: +a.toFixed(3) }); this.on = { a, t: 0, T: D.t, d: D.d }; this.next = s.now + D.rest; this.rest = D.rest; s.stam = Math.max(0, s.stam - D.st); s.cool = Math.max(s.cool, s.now + D.t * .8); s.slowT = 0; s.play(ACT2.dodge, D.t + .1); return true;
  }
  /** ข่าวจากเซิร์ฟเวอร์: โดนจับ แรงดิ้นขยับ หรือหลุดแล้ว */
  hold(n: number, g = 0, leg = false): void {
    const s = this.s; if (n && !this.held) { this.on = null; this.since = s.now; s.vx = s.vz = 0; s.job = null; s.act = 0; s.flush(); } if (!n && this.held) { this.next = Math.min(this.next, s.now); s.slowT = 0; s.cool = Math.min(s.cool, s.now + .1); }
    this.held = n; this.grip = n ? g : 0; this.leg = leg; this.last = s.now;
  }
  clear(): void { this.on = null; this.held = this.grip = 0; }
  /** หนึ่งเฟรม คืน true = เฟรมนี้ไม่ต้องเดินตามปุ่ม */
  step(dt: number): boolean {
    const s = this.s; if (this.held && (s.now > this.last + 7 || s.car || s.dead)) this.held = 0;
    if (this.held) { s.vx = s.vz = 0; let z = null, b = 1.4; for (const q of s.zeds.values()) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < b) { b = d; z = q; } } if (z && !this.leg) s.a += angDiff(s.a, angTo(z.x - s.x, z.z - s.z)) * (1 - Math.exp(-dt * 9)); s.fl = 0; s.push(); return true; }
    const q = this.on; if (!q) return false; if (s.car || s.up || !s.ghostOk()) { this.on = null; return false; }
    let left = q.d * (dashAt((q.t + dt) / q.T) - dashAt(q.t / q.T)); const x0 = s.x, z0 = s.z; q.t += dt;
    while (left > 1e-4) {
      const k = Math.min(.2, left), X = s.x, Z = s.z; left -= k; const [dx, dz] = s.bump(Math.sin(q.a) * k, Math.cos(q.a) * k); [s.x, s.z] = s.w.move(s.x, s.z, dx, dz, PLAYER_R); for (const v of s.vehs.values()) { const c = carPush({ k: v.d.k, x: v.x, z: v.z, a: v.a }, s.x, s.z, PLAYER_R); if (c) [s.x, s.z] = s.w.move(s.x, s.z, c[0] - s.x, c[1] - s.z, PLAYER_R); }
      if (Math.abs(s.x - X - Math.sin(q.a) * k) + Math.abs(s.z - Z - Math.cos(q.a) * k) > .02) s.flush(); // ไถลเลี้ยวตามผนัง ส่งจุดเลี้ยวไปด้วย เซิร์ฟเวอร์ลากเส้นตรงแล้วจะได้ไม่ตัดมุม
    }
    s.vx = (s.x - x0) / dt; s.vz = (s.z - z0) / dt; s.ph += Math.hypot(s.x - x0, s.z - z0) * TAU / 2.6; s.fl = 0; s.push(); if (q.t >= q.T) { this.on = null; s.vx *= .3; s.vz *= .3; } return true;
  }
}
