/** ปุ่มและหน้าจอของกลุ่ม hunt */
import { armBad } from '../../shared/body';
import { isHeld } from '../../shared/combat';
import { ACT, angDiff, angTo } from '../../shared/const';
import { SPRAY, TANK } from '../../shared/gear/hunt';
import { count } from '../../shared/inv';
import { T, def, hasTool, type Item, type ItemDef } from '../../shared/items';
import type { S2C } from '../../shared/net';
import { edgeReach } from '../../shared/world';
import { ZT } from '../../shared/zombies';
import { item } from '../icons';
import type { Aim } from '../input';
import type { App } from '../main';
import { $, el, put } from '../ui/dom';
import type { Spot } from './huntkit';
import { sketch, words } from './huntpage';
import type { Look, UiPart } from './ui';

const TANK_T = T('exting'), MAP_T = T('tmap');

export class HuntUi implements UiPart {
  /** ขึ้นสายไปแล้ว รอเซิร์ฟเวอร์ยืนยันว่ามีลูกอยู่บนหน้าไม้ถึงเมื่อไร */ private wait = 0; /** ยืนนิ่งว่างมือมานานเท่าไร */ private idle = 0;
  /** พ่นจังหวะต่อไปได้เมื่อไร */ private next = 0; /** ปุ่มโจมตีกดอยู่ตั้งแต่เฟรมก่อน */ private on = false; /** กดรอบนี้พ่นหรือทุบไปแล้ว */ private did = false; /** ผงหมดระหว่างกดค้าง รอยกนิ้วก่อนค่อยทุบ */ private dry = false;
  /** แผ่นลายแทงที่กางอยู่ */ private page?: HTMLElement; /** แผ่นนี้คือจุดไหน และเลือดเราตอนเฟรมก่อน */ private which = 0; private hp = 0; /** จุดที่ให้ลูกศรนำทางไปหา 0 = ไม่ต้อง และเลือกไว้ในห้องไหน (หลุดแล้วต่อใหม่ยังนำทางต่อ) */ private go = 0; private town = '';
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

  // ───────── ลายแทง ─────────
  /** จุดที่ใกล้เราที่สุดในระยะ d */
  private near(d: number): Spot | undefined { const s = this.app.sim; let b: Spot | undefined; for (const q of s.kit.hunt.spots) { const e = Math.hypot(q.x - s.x, q.z - s.z); if (e < d) { d = e; b = q; } } return b; }
  /** กางแผ่นลายแทงขึ้นมาดู เกมไม่หยุด แตะตรงไหนก็เก็บได้ */
  private show(q: Spot): void {
    const { app } = this, s = app.sim; app.panels.close(); this.fold(); const e = this.page = el('div', 'dmap', `<i data-a="g:lok"></i><section><canvas></canvas><article>${words(s, q, this.go === q.id)}</article></section>`); e.addEventListener('pointerdown', v => { if (!(v.target as HTMLElement).closest('[data-a]')) v.stopPropagation(); }); app.hud.root.append(e); sketch($<HTMLCanvasElement>('canvas', e), s.w, q, [s.x, s.z]); this.which = q.id; this.hp = s.me.hp; app.snd.play('page', .55);
  }
  /** ซ่อนก่อนแล้วค่อยเอาออก ถ้าเอาออกทันทีที่นิ้วแตะ เบราว์เซอร์จะส่งการแตะนั้นไปโดนสิ่งที่อยู่ข้างใต้ */
  private fold(): boolean { const e = this.page; if (!e) return false; e.style.display = 'none'; setTimeout(() => e.remove(), 700); this.page = undefined; this.which = 0; return true; }
  buttons(i: Item, _d: ItemDef): [string, string, string?][] { return i.t === MAP_T ? [['map', 'กางลายแทง', 'pri']] : []; }
  item(a: string, i: Item): void { if (a === 'map' && i.t === MAP_T) this.app.sim.cmd({ k: 'use', u: i.u }); }
  private lead(id: number): void { this.go = id; this.town = this.app.room; }
  way(): [string, string, number, number, string] | undefined { const q = this.go ? this.app.sim.kit.hunt.spots.find(o => o.id === this.go) : undefined; return q ? ['dig', 'dig', q.x, q.z, 'จุดขุด'] : undefined; }
  key(k: string): boolean { if (!this.page || !['Escape', 'Enter', 'Space', 'KeyE', 'KeyF'].includes(k)) return false; this.app.snd.play('page', .3); return this.fold(); }

  // ───────── จุดต่อ ─────────
  combat(): Look | null {
    const { input: I, sim: s } = this.app, it = this.tank; if (it) return this.jet(it); this.on = false; if (!this.late) return null; return I.touch ? (I.atk ? { face: I.atk.man ? I.atk.a : s.a, aim: true } : null) : I.mouse.l ? { face: s.a, aim: true } : null;
  }
  loose(A: Aim): boolean { const it = this.tank, s = this.app.sim; if (it && !s.dodge.held) { if (!A.cancel && !(this.on && this.did)) this.puff(it, A.man ? A.a : this.seek()); this.on = this.did = this.dry = false; return true; } return this.late; }
  quick(): string { return this.lend() + this.peek(); }
  /** ใกล้จุดขุดแล้ว กางแผ่นดูอีกทีได้ */
  private peek(): string { const s = this.app.sim, q = s.ghostOk() && !s.car ? this.near(45) : undefined; return q && (q.id === this.go || hasTool(s.inv, 'dig')) ? `<button data-a="g:lsee">${item(MAP_T)}<em>ลายแทง</em></button>` : ''; }
  /** ถังที่ยังมีผงอยู่ในกระเป๋า แต่ไม่ได้ถือ และแถวนี้มีเรื่องให้ใช้ */
  private lend(): string {
    const s = this.app.sim; if (!s.ghostOk() || s.car || s.up || this.tank) return ''; const i = s.inv.find(q => q.t === TANK_T && (q.c ?? 0) > 0); if (!i) return ''; let near = false; for (const f of s.fires.values()) if (f.t > s.server && Math.hypot(f.x - s.x, f.z - s.z) < f.r + 7) near = true; if (!near) for (const r of s.pls.values()) if (r.id !== s.id && isHeld(r.act) && Math.hypot(r.x - s.x, r.z - s.z) < 12) near = true;
    return near ? `<button data-a="g:tank">${item(TANK_T)}<em>ถังดับเพลิง</em></button>` : '';
  }
  press(a: string): boolean {
    if (a === 'lok') { this.app.snd.play('page', .3); this.fold(); return true; } if (a === 'lsee') { const q = this.near(45); if (q) this.show(q); return true; } if (a.startsWith('lopen')) { const q = this.app.sim.kit.hunt.spots.find(o => o.id === +a.slice(5)); if (q) this.show(q); return true; }
    if (a === 'lgo') { this.lead(this.go === this.which ? 0 : this.which); this.app.snd.play('tap', .4); this.fold(); return true; } if (a === 'lmap') { const q = this.app.sim.kit.hunt.spots.find(o => o.id === this.which); this.fold(); if (q) this.app.panels.open('map', [q.x, q.z]); return true; }
    if (a !== 'tank') return false; const s = this.app.sim, i = s.inv.find(q => q.t === TANK_T && (q.c ?? 0) > 0); if (i) { s.cmd({ k: 'eq', s: 'main', u: i.u }); this.app.snd.play('equip', .4); } return true;
  }
  frame(dt: number): void {
    this.reload(dt); if (this.page) { const s = this.app.sim, h = s.me.hp; if (h < this.hp - 1.5 || !s.ghostOk() || this.app.panels.cur || !s.kit.hunt.spots.some(q => q.id === this.which)) this.fold(); this.hp = h; }
    if (this.tank) { const e = this.app.hud.atk.children[1]; if (e) put(e as HTMLElement, item(TANK_T)); }
  }
  msg(m: S2C): void {
    const s = this.app.sim; if (m.k === 'gear' && m.o === 'digs' && m.id) { const q = s.kit.hunt.spots.find(o => o.id === m.id); if (q && m.p === s.id) { this.lead(q.id); this.show(q); } else this.app.snd.play('page', .25); } if (m.k === 'act' && s.job && s.job.n === 'บรรจุกระสุน' && s.held && def(s.held.t).gun?.bow) s.job.n = 'ขึ้นสายหน้าไม้';
  }
  clear(): void { this.fold(); if (this.town !== this.app.room) this.go = 0; this.idle = this.wait = this.next = 0; this.on = this.did = this.dry = false; }
}
