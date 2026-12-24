/** ปุ่มและหน้าจอของกลุ่ม hunt */
import { armBad } from '../../shared/body';
import { isHeld } from '../../shared/combat';
import { ACT, angDiff, angTo } from '../../shared/const';
import { SPRAY, TANK } from '../../shared/gear/hunt';
import { count } from '../../shared/inv';
import { T, def, type Item } from '../../shared/items';
import type { S2C } from '../../shared/net';
import { edgeReach } from '../../shared/world';
import { ZT } from '../../shared/zombies';
import { item } from '../icons';
import type { Aim } from '../input';
import type { App } from '../main';
import { put } from '../ui/dom';
import type { Look, UiPart } from './ui';

const TANK_T = T('exting');

export class HuntUi implements UiPart {
  /** ขึ้นสายไปแล้ว รอเซิร์ฟเวอร์ยืนยันว่ามีลูกอยู่บนหน้าไม้ถึงเมื่อไร */ private wait = 0; /** ยืนนิ่งว่างมือมานานเท่าไร */ private idle = 0;
  /** พ่นจังหวะต่อไปได้เมื่อไร */ private next = 0; /** ปุ่มโจมตีกดอยู่ตั้งแต่เฟรมก่อน */ private on = false; /** กดรอบนี้พ่นหรือทุบไปแล้ว */ private did = false; /** ผงหมดระหว่างกดค้าง รอยกนิ้วก่อนค่อยทุบ */ private dry = false;
  constructor(private app: App) {}

  // ───────── หน้าไม้ ─────────
  /** ถือหน้าไม้ที่ยังไม่มีลูกอยู่ */
  private get slack(): boolean { const i = this.app.sim.held; return !!i && !!def(i.t).gun?.bow && !(i.c ?? 0); }
  /** ยืนนิ่ง ๆ ไม่มีตัวไหนประชิด ขึ้นสายให้เอง ไม่ต้องกดทุกครั้งที่ยิง */
  private reload(dt: number): void {
    const { app } = this, s = app.sim, I = app.input; if (!this.slack) { this.idle = this.wait = 0; return; } if (s.act === ACT.reload) { this.wait = s.actT + s.actD + 1.1; this.idle = 0; return; }
    if (I.atk || I.mouse.l || Math.hypot(I.mx, I.mz) > .1 || s.now < s.cool || s.now < this.wait || s.job || s.car || s.dodge.held || !s.ghostOk() || !count(s.inv, def(s.held!.t).gun!.ammo)) { this.idle = 0; return; }
    if ((this.idle += dt) < .3) return; for (const z of s.zeds.values()) if (z.vis && z.st !== ZT.dead && Math.hypot(z.x - s.x, z.z - s.z) < 4) { this.idle = 0; return; } this.idle = 0; app.press('reload');
  }
  /** ขึ้นสายเสร็จในเครื่องเราก่อนข่าวจากเซิร์ฟเวอร์มาถึงนิดหนึ่ง ระหว่างนั้นอย่าเพิ่งขึ้นสายซ้ำ */
  private get late(): boolean { const s = this.app.sim; return this.slack && s.now >= s.cool && s.now < this.wait; }

  // ───────── ถังดับเพลิง ─────────
  private get tank(): Item | undefined { const i = this.app.sim.held; return i?.t === TANK_T ? i : undefined; }
  /** หันไปหาเพื่อนที่โดนจับก่อน แล้วค่อยไฟหรือซอมบี้ที่ใกล้สุด ไม่มีอะไรเลยก็พ่นไปข้างหน้า */
  private seek(): number {
    const s = this.app.sim, I = this.app.input; let a = Math.hypot(I.mx, I.mz) > .15 ? angTo(I.mx, I.mz) : s.a, b = 99; const see = (x: number, z: number, r: number, k = 0): void => { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (d > SPRAY.r + r + .6) return; const q = angTo(dx, dz), v = Math.max(0, d - r) + Math.abs(angDiff(s.a, q)) * .7 - k; if (v < b && s.w.ray(s.x, s.z, x, z, edgeReach) < 0) { b = v; a = q; } };
    for (const r of s.pls.values()) if (r.id !== s.id && isHeld(r.act)) see(r.x, r.z, .3, 20); for (const f of s.fires.values()) if (f.t > s.server) see(f.x, f.z, f.r * .7); for (const z of s.zeds.values()) if (z.vis && z.st !== ZT.dead && z.st !== ZT.down) see(z.x, z.z, .3); return a;
  }
  private jet(it: Item): Look | null {
    const { app } = this, s = app.sim, I = app.input, A = I.atk, on = I.touch ? !!A && !A.cancel : I.mouse.l && !app.panels.cur && !app.placing; if (s.dodge.held) return null; if (!on) { this.on = this.dry = false; return null; }
    if (!this.on) { this.on = true; this.did = false; } const a = I.touch ? (A!.man ? A!.a : this.seek()) : this.mouse(); this.puff(it, a); return { face: a, aim: false };
  }
  private mouse(): number { const { sim: s, input: I, view: v } = this.app, [x, z] = v!.pick(I.mouse.x, I.mouse.y, .2); return angTo(x - s.x, z - s.z); }
  private puff(it: Item, a: number): void {
    const { app } = this, s = app.sim; if (s.now < this.next || s.now < s.cool) return; if ((it.c ?? 0) > 0) { if (s.up || s.car) { this.next = s.now + .8; if (!this.did) app.hud.say(s.up ? 'อยู่บนหอคอย พ่นไม่ถึงพื้น' : 'ลงจากรถก่อน แล้วค่อยพ่น', 'warn'); this.did = true; return; } this.next = s.now + SPRAY.t; this.did = this.dry = true; s.job = null; s.kit.hunt.till = s.now + SPRAY.t + .12; s.cmd({ k: 'atk', a: +a.toFixed(3) }); return; }
    if (this.dry || s.up || s.car) return; this.did = true; const t = TANK.time * (s.me.st < TANK.stam ? 1.35 : 1) * (1 + armBad(s.me) * .7); s.job = null; s.face(a); s.cmd({ k: 'atk', a: +a.toFixed(3) }); s.cool = s.now + t; app.lastCool = t; s.play(ACT.swing2, t); app.snd.play('swing1', .4, 0, t * .2);
  }

  // ───────── จุดต่อ ─────────
  combat(): Look | null {
    const { input: I, sim: s } = this.app, it = this.tank; if (it) return this.jet(it); this.on = false; if (!this.late) return null; return I.touch ? (I.atk ? { face: I.atk.man ? I.atk.a : s.a, aim: true } : null) : I.mouse.l ? { face: s.a, aim: true } : null;
  }
  loose(A: Aim): boolean { const it = this.tank, s = this.app.sim; if (it && !s.dodge.held) { if (!A.cancel && !(this.on && this.did)) this.puff(it, A.man ? A.a : this.seek()); this.on = this.did = this.dry = false; return true; } return this.late; }
  /** ถังที่ยังมีผงอยู่ในกระเป๋า แต่ไม่ได้ถือ และแถวนี้มีเรื่องให้ใช้ */
  quick(): string {
    const s = this.app.sim; if (!s.ghostOk() || s.car || s.up || this.tank) return ''; const i = s.inv.find(q => q.t === TANK_T && (q.c ?? 0) > 0); if (!i) return ''; let near = false; for (const f of s.fires.values()) if (f.t > s.server && Math.hypot(f.x - s.x, f.z - s.z) < f.r + 7) near = true; if (!near) for (const r of s.pls.values()) if (r.id !== s.id && isHeld(r.act) && Math.hypot(r.x - s.x, r.z - s.z) < 12) near = true;
    return near ? `<button data-a="g:tank">${item(TANK_T)}<em>ถังดับเพลิง</em></button>` : '';
  }
  press(a: string): boolean { if (a !== 'tank') return false; const s = this.app.sim, i = s.inv.find(q => q.t === TANK_T && (q.c ?? 0) > 0); if (i) { s.cmd({ k: 'eq', s: 'main', u: i.u }); this.app.snd.play('equip', .4); } return true; }
  frame(dt: number): void { this.reload(dt); if (this.tank) { const e = this.app.hud.atk.children[1]; if (e) put(e as HTMLElement, item(TANK_T)); } }
  msg(m: S2C): void { const s = this.app.sim; if (m.k === 'act' && s.job && s.job.n === 'บรรจุกระสุน' && s.held && def(s.held.t).gun?.bow) s.job.n = 'ขึ้นสายหน้าไม้'; }
  clear(): void { this.idle = this.wait = this.next = 0; this.on = this.did = this.dry = false; }
}
