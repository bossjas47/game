/** ท่าสู้แบบมีจังหวะฝั่งหน้าจอ: ปุ่มหลบ วงง้างรอบปุ่มโจมตี (แตะค้างหรือคลิกซ้ายค้าง) ปุ่มดิ้นตอนโดนจับ และเครื่องหมายบนหัวเพื่อนที่โดนจับ */
import { armBad } from '../../shared/body';
import { ACT2, GRAB, HEAVY, WIND, isHeld, windOf } from '../../shared/combat';
import { angTo } from '../../shared/const';
import { def, type Gun, type Item, type Melee } from '../../shared/items';
import type { S2C } from '../../shared/net';
import { NPC0 } from '../../shared/story';
import { ZT } from '../../shared/zombies';
import { ui } from '../icons';
import type { Aim } from '../input';
import type { App } from '../main';
import type { RZ } from '../world';
import { $, cls, el, put } from './dom';

/** ส่วนในของ App ที่ท่าสู้ต้องใช้ */
export interface Hands { arm(): { it?: Item; gun?: Gun; thr: boolean; m: Melee }; target(r: number): RZ | undefined; attack(a: number, z?: RZ): void; busy(t: number): void; chase(t: number): void }
interface Look { face: number | null; aim: boolean; dir?: [number, number] }

export class MovesUi {
  /** เริ่มกดเมื่อไร (-1 = ไม่ได้กด) */ private t0 = -1; /** ง้างอยู่ตั้งแต่เมื่อไร (0 = ไม่ได้ง้าง) */ private w = 0; /** ง้างเต็มแล้ว */ private full = false; private on = false; /** กดค้างรอบนี้เหวี่ยงซ้ำแบบเดิม (เล็งเอง หรือแรงไม่พอง้าง) */ private old = false;
  /** แตะไว้ตอนยังพักแขนอยู่ ตีให้ทันทีที่พักเสร็จ (หมดอายุเมื่อ) */ private soon = 0; private was = 0; private tt = 0; private lost = 0;
  private box = el('div', 'grip', `<div class="gm"><b></b><i><u></u></i></div><button data-a="free">${ui('grab')}<span>ดิ้น!</span><em></em></button>`); private dge = el('button', 'dge', `<i class="arc"></i>${ui('dodge')}<em>หลบ</em>`); private ring = el('u', 'ring'); private cur = el('div', 'curs'); private marks = new Map<number, HTMLElement>();
  constructor(private app: App, private h: Hands) { this.dge.dataset.d = 'dodge'; this.dge.setAttribute('aria-label', 'หลบ'); }
  /** ความเต็มของวงง้าง 0–1 */
  get wound(): number { return this.w ? Math.min(1, (this.app.sim.now - this.w) / windOf(this.app.sim)) : 0; }

  // ───────── ปุ่ม ─────────
  press(a: string): boolean { if (a === 'dodge') this.dodge(); else if (a === 'free' || (a === 'kick' && this.app.sim.dodge.held)) this.tug(); else return false; return true; }
  key(k: string): boolean { const s = this.app.sim; if (s.dodge.held && (k === 'Space' || k === 'KeyX' || k === 'KeyE')) { this.tug(); return true; } if (k === 'KeyX' && !(s.car && s.seat === 0)) { this.dodge(); return true; } return false; }
  /** หลบไปทางที่กดเดินอยู่ ไม่ได้กดก็ถอยหลังห่างจากตัวที่ใกล้สุด */
  dodge(): void {
    const { app } = this, s = app.sim, I = app.input; if (s.dodge.held) { this.tug(); return; } if (app.placing || !s.ghostOk()) return; const [mx, mz] = Math.hypot(I.sx, I.sy) > .15 ? I.world(I.sx, I.sy) : [I.mx, I.mz]; let a = s.a + Math.PI; if (Math.hypot(mx, mz) > .15) a = angTo(mx, mz);
    else { let z: { x: number; z: number } | undefined, b = 5; for (const q of s.zeds.values()) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < b && q.st !== ZT.dead && q.st !== ZT.down && q.vis) { b = d; z = q; } } z ??= this.h.target(5); if (z) a = angTo(s.x - z.x, s.z - z.z); }
    if (!s.dodge.go(Math.atan2(Math.sin(a), Math.cos(a)))) return; this.drop(false); this.soon = 0; if (this.on) this.t0 = s.now + .1; app.snd.play('dodge', .5, 0, 0, .95 + Math.random() * .12); const v = app.view; if (v) v.fx.puff(s.x, v.w.groundY(s.x, s.z) + .1, s.z, [.5, .47, .4], 3, .4); if (app.panels.cur) app.panels.close();
  }
  /** ดิ้นหนึ่งที */
  private tug(): void { const s = this.app.sim, t = performance.now(); if (!s.dodge.held || t - this.tt < GRAB.tap * 900) return; this.tt = t; s.cmd({ k: 'free' }); this.app.snd.play('tug', .42, 0, 0, .9 + Math.random() * .25); this.box.classList.toggle('tk'); if (this.app.set.vib) navigator.vibrate?.(10); }
  /** ปุ่มโจมตีตอนโดนจับ: อาวุธมือเดียวตีตัวที่จับอยู่ ของสองมือเหวี่ยงไม่ออก ใช้ดิ้นแทน */
  private strike(): void {
    const s = this.app.sim, k = this.h.arm(), no = k.gun ? k.gun.two || !(k.it?.c ?? 0) || !!k.it?.j : k.thr || k.m.two; if (no || s.now < s.cool) { this.tug(); return; } let z: RZ | undefined, b = 1.6; for (const q of s.zeds.values()) { const d = Math.hypot(q.x - s.x, q.z - s.z) + (q.st === ZT.hold ? 0 : 1); if (d < b) { b = d; z = q; } } this.h.attack(z ? angTo(z.x - s.x, z.z - s.z) : s.a, z);
  }

  // ───────── ง้างตีหนัก ─────────
  /** เลิกง้าง */
  private drop(tell = true): void { const s = this.app.sim; this.t0 = -1; if (!this.w) return; this.w = 0; this.full = false; if (s.act === ACT2.wind) s.act = 0; if (tell) s.cmd({ k: 'wind', x: 1 }); }
  private heavy(a: number): void {
    const { app } = this, s = app.sim, M = this.h.arm().m, t = M.time * (1 + armBad(s.me) * .7) / (1 + s.lv('melee') * .025) / s.pace; this.w = 0; this.full = false; this.t0 = -1; s.face(a); s.cmd({ k: 'atk', a: +a.toFixed(3), h: 1 }); this.h.busy(t * HEAVY.rest); s.play(ACT2.heavy, t * 1.1); this.h.chase(.45); app.snd.play(M.two ? 'swing1' : 'swing', .55, 0, t * .12, .78 + Math.random() * .06);
  }
  /** แตะสั้น: ตีธรรมดา ถ้ายังพักแขนอยู่อีกนิดเดียวจำไว้ตีต่อให้ */
  private hit(a: number, z?: RZ): void { const s = this.app.sim; if (s.now < s.cool) { if (s.cool - s.now < .34) this.soon = s.now + .4; return; } this.h.attack(a, z); }
  private mouse(): number { const { sim: s, input: I, view: v } = this.app, [x, z] = v!.pick(I.mouse.x, I.mouse.y, .2); return angTo(x - s.x, z - s.z); }
  /** ปล่อยนิ้วจากปุ่มโจมตี คืน true = จัดการแล้ว */
  loose(A: Aim): boolean {
    const s = this.app.sim; if (s.dodge.held) return true; const a0 = A.man ? A.a : null; if (this.w) { if (A.cancel) { this.drop(); return true; } const k = this.h.arm(), z = a0 === null ? this.h.target(k.m.range + 1.6) : undefined, a = a0 ?? (z ? angTo(z.x - s.x, z.z - s.z) : s.a); if (this.wound >= 1) this.heavy(a); else { this.w = 0; this.full = false; if (s.act === ACT2.wind) s.act = 0; this.h.attack(a, z); } this.t0 = -1; return true; }
    this.t0 = -1; if (!A.man && !A.cancel && s.now < s.cool && this.melee) { if (s.cool - s.now < .34) this.soon = s.now + .4; return true; } return false;
  }
  private get melee(): boolean { const s = this.app.sim, k = this.h.arm(); return !s.car && !s.up && !k.gun && (!k.thr || (this.app.input.touch && def(k.it!.t).id === 'stone')); }
  /** เรียกทุกเฟรมก่อนการโจมตีปกติ คืน null = ให้ระบบเดิมจัดการ */
  combat(): Look | null {
    const { app, h } = this, s = app.sim, I = app.input, T = I.touch, A = T ? I.atk : null, on = T ? !!A : I.mouse.l && !app.panels.cur && !app.placing, rise = on && !this.on, fall = !on && this.on; this.on = on;
    if (s.dodge.held) { if (rise) this.strike(); this.drop(false); return { face: null, aim: false }; } if (!this.melee) { this.drop(); this.soon = 0; return null; }
    if (rise) { this.t0 = s.now; this.old = false; } if (this.soon && s.now >= s.cool) { const z = T ? h.target(h.arm().m.range + 2.4) : undefined, a = T ? (z ? angTo(z.x - s.x, z.z - s.z) : s.a) : this.mouse(), ok = s.now < this.soon; this.soon = 0; if (ok) { h.attack(a, z); if (on) this.t0 = s.now; } }
    if (fall) { if (T) this.drop(); else { const a = this.mouse(), up = this.t0 >= 0; if (this.w && this.wound >= 1) this.heavy(a); else { if (this.w) { this.w = 0; this.full = false; if (s.act === ACT2.wind) s.act = 0; } if (up && !this.old && !app.panels.cur) this.hit(a); } this.t0 = -1; } return null; }
    if (!on || this.old) return null; if (this.t0 < 0) return { face: T ? null : this.mouse(), aim: false }; if (A?.man && !this.w) { this.old = true; return null; }
    const k = h.arm(), z = T && !A!.man ? h.target(k.m.range + 2.4) : undefined, a = T ? (A!.man ? A!.a : z ? angTo(z.x - s.x, z.z - s.z) : null) : this.mouse();
    if (!this.w) {
      if (s.now - this.t0 < WIND.show || s.now < s.cool) return { face: a, aim: false }; if (s.me.st < k.m.stam * HEAVY.stam * .6 + 2) { this.old = true; return null; }
      this.w = s.now; this.full = false; s.job = null; s.cmd({ k: 'wind' }); s.play(ACT2.wind, WIND.keep); app.snd.play('wind', .34);
    }
    if (s.now - this.w > WIND.keep || s.me.st < 3) { this.drop(); this.old = false; return null; } if (!this.full && this.wound >= 1) { this.full = true; app.snd.play('tap', .4, 0, 0, 1.3); if (app.set.vib) navigator.vibrate?.(16); } return { face: a, aim: true };
  }
  /** ย่ออยู่แล้วตีตัวที่รู้ตัวแล้ว: เปลี่ยนเป็นท่าเหวี่ยงต่ำ */
  low(z?: RZ): void { const s = this.app.sim; if (!this.app.input.sneak) return; z ??= this.h.target(this.h.arm().m.range + .4); if (z && z.st !== ZT.idle && z.st !== ZT.down && z.st !== ZT.eat && s.now - s.actT < .02 && s.act !== ACT2.heavy) s.act = ACT2.low; }

  // ───────── ข่าวจากเซิร์ฟเวอร์ ─────────
  msg(m: S2C): void {
    if (m.k !== 'fx') return; const { app } = this, s = app.sim, v = app.view, me = m.p === s.id; if (!v) return; const d = Math.hypot(m.x - s.x, m.z - s.z), y = d < 40 ? v.w.groundY(m.x, m.z) : 0; switch (m.t) {
      case 'hurt': if (me && this.w) { this.w = 0; this.full = false; if (s.act === ACT2.wind) s.act = 0; this.t0 = s.now + .15; } break;
      case 'dodge': if (!me) v.fx.puff(m.x, y + .1, m.z, [.5, .47, .4], 3, .4); break;
      case 'heavy': v.shake = Math.max(v.shake, me ? .62 : Math.max(0, .4 - d * .05)); v.fx.puff(m.x, y + .9, m.z, [.55, .5, .42], 4, .35); if (me && app.set.vib) navigator.vibrate?.(34); break;
      case 'grab': if (me) { v.shake = Math.max(v.shake, .8); if (app.set.vib) navigator.vibrate?.([70, 40, 70]); } break;
      case 'freed': v.fx.puff(m.x, y + .5, m.z, [.5, .47, .4], 6, .7); break; case 'legs': v.fx.blood(m.x, y + .35, m.z, 0, 0, 6); break;
    }
  }

  // ───────── ทุกเฟรม ─────────
  frame(): void {
    const { app, box } = this, s = app.sim, D = s.dodge, root = app.hud.root, n = D.held; if (!box.isConnected) { root.append(box, this.cur); $('.btns', root).append(this.dge); app.hud.atk.append(this.ring); }
    if (n && !this.was) { this.drop(false); this.soon = 0; if (app.photo.on) app.photo.close(); if (app.menu.page === 'how') app.menu.go(''); if (app.panels.cur) app.panels.close(); if (app.placing) app.press('unplace'); } this.was = n; cls(root, 'hug', n > 0);
    if (n) { put($('.gm b', box), D.leg ? 'โดนดึงขา!' : n > 1 ? 'โดนรุมจับ!' : 'โดนจับ!'); put($('em', box), app.input.touch ? 'แตะรัว ๆ' : 'กด Space รัว ๆ'); box.style.setProperty('--g', (D.grip / 100).toFixed(2)); }
    const c = s.now < D.next ? Math.min(1, (D.next - s.now) / Math.max(.2, D.rest)) : 0; this.dge.style.setProperty('--c', c.toFixed(2)); cls(this.dge, 'hide', s.up > 0 || !!s.car);
    const w = this.wound, show = this.w > 0 ? w : 0; this.ring.style.setProperty('--w', show.toFixed(3)); cls(this.ring, 'on', show > 0); cls(this.ring, 'full', show >= 1); const cu = show > 0 && !app.input.touch; cls(this.cur, 'on', cu); if (cu) { this.cur.style.setProperty('--w', show.toFixed(3)); cls(this.cur, 'full', show >= 1); this.cur.style.transform = `translate(${app.input.mouse.x}px,${app.input.mouse.y}px)`; } this.mates();
  }
  /** เพื่อนที่โดนจับอยู่มีเครื่องหมายบนหัว อยู่นอกจอก็ชี้ที่ขอบจอ */
  private mates(): void {
    const { app, marks } = this, s = app.sim, v = app.view, on = new Set<number>(); if (v && !s.dead) for (const r of s.pls.values()) {
      if (r.id === s.id || r.id >= NPC0 || !isHeld(r.act)) continue; const d = Math.hypot(r.x - s.x, r.z - s.z); if (d > 60) continue; on.add(r.id); let e = marks.get(r.id); if (!e) { e = el('div', 'hugm', `<i>${ui('grab')}</i><b>โดนจับ!</b>`); $('.world', app.hud.root).append(e); marks.set(r.id, e); if (d < 16 && s.now > this.lost) { this.lost = s.now + 3; app.snd.play('no', .4); } }
      const [px, py] = v.project(r.x, 2.55, r.z), m = 24, out = px < m || py < m || px > v.width - m || py > v.height - m, [x, y] = out ? app.hud.edge(px, py, v.width, v.height, 40) : [px, py]; cls(e, 'out', out); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    } for (const [id, e] of marks) if (!on.has(id)) { e.remove(); marks.delete(id); }
  }
}
