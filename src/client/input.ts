/** การควบคุม: จอยสติ๊กลอยและปุ่มโจมตีบนมือถือ เมาส์กับคีย์บอร์ดบนคอม */
import { clamp } from '../shared/const';
import type { View } from './render/view';

export interface Aim { /** ทิศในโลก */ a: number; /** ความแรงการลาก 0–1 */ d: number; /** ลากเล็งเองอยู่ */ man: boolean; /** ลากกลับมากลางปุ่ม = ยกเลิก */ cancel: boolean }
export interface Bind { down(k: string): void; up(k: string): void; /** ปล่อยนิ้วจากปุ่มโจมตี */ fire(a: Aim): void; tap(x: number, y: number): void; hold(x: number, y: number): void; active(): boolean }
/** มุมกล้องปกติ และขอบเขตของโหมดถ่ายรูป: ความชันต่ำสุดกับสูงสุด ระยะใกล้กับไกลสุด */
export const LENS = { pitch: .93, low: .1, high: 1.36, near: 5, far: 34 };
const STICK = 54, RUN = 66;

export class Input {
  /** ทิศที่อยากเดินในโลก และความแรง */ mx = 0; mz = 0; run = false; sneak = false; touch = matchMedia('(pointer: coarse)').matches; keys = new Set<string>(); mouse = { x: 0, y: 0, l: false, r: false }; atk: Aim | null = null; atkT = 0; sens = 1; swap = false; /** โหมดถ่ายรูป: ทุกนิ้วหมุนและเงยกล้อง ไม่มีจอย */ free = false; brake = false; horn = false;
  /** ทิศของจอยบนจอ (ใช้ตอนขับรถ) */ sx = 0; sy = 0; private st = { id: -1, x: 0, y: 0 }; private cam = new Map<number, { x: number; y: number; x0: number; y0: number; t: number; mv: boolean }>(); private pinch = 0; private holdT = 0; private base: HTMLElement; private knob: HTMLElement; private at = { id: -1, x: 0, y: 0 };
  constructor(private pad: HTMLElement, private b: Bind, private view: () => View | undefined) {
    this.base = document.createElement('div'); this.base.className = 'stick'; this.base.innerHTML = '<b></b><i></i>'; pad.append(this.base); this.knob = this.base.querySelector('i')!; this.rest();
    pad.addEventListener('pointerdown', e => this.pd(e)); addEventListener('pointermove', e => this.pm(e), { passive: true }); addEventListener('pointerup', e => this.pu(e)); addEventListener('pointercancel', e => this.pu(e, true)); pad.addEventListener('wheel', e => { const v = this.view(); if (v && b.active()) v.zoomTo = clamp(v.zoomTo * (1 + Math.sign(e.deltaY) * .09), this.free ? LENS.near : 13, 34); }, { passive: true }); addEventListener('contextmenu', e => { if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLImageElement)) e.preventDefault(); });
    addEventListener('keydown', e => { if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey) return; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && b.active()) e.preventDefault(); if (!e.repeat) { this.touch = false; document.documentElement.classList.remove('touch'); this.keys.add(e.code); b.down(e.code); } }); addEventListener('keyup', e => { if (this.keys.delete(e.code)) b.up(e.code); }); addEventListener('blur', () => this.clear());
    for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false } as AddEventListenerOptions); document.addEventListener('touchmove', e => { if (!(e.target as HTMLElement).closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  }
  clear(): void { this.keys.clear(); this.st.id = -1; this.at.id = -1; this.atk = null; this.cam.clear(); this.mouse.l = this.mouse.r = false; this.sx = this.sy = 0; this.brake = this.horn = false; this.rest(); }
  /** วางจอยไว้มุมจอตอนไม่ได้แตะ */
  private rest(): void { this.base.classList.remove('on', 'run'); this.base.style.transform = ''; this.knob.style.transform = ''; }
  private left(x: number): boolean { const l = x < innerWidth * (innerWidth > innerHeight ? .42 : .5); return this.swap ? x > innerWidth * (innerWidth > innerHeight ? .58 : .5) : l; }
  private pd(e: PointerEvent): void {
    if (e.pointerType === 'mouse') { this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (e.button === 0) this.mouse.l = true; if (e.button === 2) this.mouse.r = true; if (e.button === 1 || (this.free && !e.button)) this.cam.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: 0, mv: true }); return; }
    if (!this.touch) { this.touch = true; document.documentElement.classList.add('touch'); } if (!this.b.active()) return;
    if (!this.free && this.st.id < 0 && this.left(e.clientX) && e.clientY > innerHeight * .28) { this.st = { id: e.pointerId, x: e.clientX, y: e.clientY }; const r = this.base.offsetParent?.getBoundingClientRect() ?? { left: 0, top: 0 }; this.base.classList.add('on'); this.base.style.transform = `translate(${e.clientX - r.left - this.base.offsetLeft - this.base.offsetWidth / 2}px,${e.clientY - r.top - this.base.offsetTop - this.base.offsetHeight / 2}px)`; this.stick(e.clientX, e.clientY); return; }
    this.cam.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), mv: false }); this.pinch = 0; clearTimeout(this.holdT); if (this.cam.size === 1) this.holdT = window.setTimeout(() => { const c = this.cam.get(e.pointerId); if (c && !c.mv) { c.mv = true; this.b.hold(c.x, c.y); } }, 480);
  }
  private stick(x: number, y: number): void { const dx = x - this.st.x, dy = y - this.st.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / STICK); this.sx = dx / d * k; this.sy = dy / d * k; this.run = d > RUN; this.base.classList.toggle('run', this.run); const r = Math.min(d, STICK + (this.run ? 8 : 0)); this.knob.style.transform = `translate(${dx / d * r}px,${dy / d * r}px)`; if (d > 104) { const o = d - 104; this.st.x += dx / d * o; this.st.y += dy / d * o; } }
  private pm(e: PointerEvent): void {
    if (e.pointerType === 'mouse') { const c = this.cam.get(e.pointerId), v = this.view(); if (c && v) { v.yawTo -= (e.clientX - c.x) * .008 * this.sens; this.tilt(v, e.clientY - c.y); c.x = e.clientX; c.y = e.clientY; } this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (this.at.id === e.pointerId) this.aimAt(e.clientX, e.clientY); return; } if (e.pointerId === this.st.id) { this.stick(e.clientX, e.clientY); return; } if (e.pointerId === this.at.id) { this.aimAt(e.clientX, e.clientY); return; }
    const c = this.cam.get(e.pointerId), v = this.view(); if (!c || !v) return; const dx = e.clientX - c.x, dy = e.clientY - c.y; c.x = e.clientX; c.y = e.clientY; if (!c.mv && Math.hypot(c.x - c.x0, c.y - c.y0) > 11) c.mv = true; if (this.cam.size === 1) { if (c.mv) { v.yawTo -= dx * .0085 * this.sens; this.tilt(v, dy); } return; } const [p, q] = [...this.cam.values()], d = Math.hypot(p.x - q.x, p.y - q.y); if (this.pinch) v.zoomTo = clamp(v.zoomTo * this.pinch / d, this.free ? LENS.near : 12, this.free ? LENS.far : 32); this.pinch = d; p.mv = q.mv = true;
  }
  private pu(e: PointerEvent, cancel = false): void {
    if (e.pointerType === 'mouse') { if (e.button === 0) this.mouse.l = false; if (e.button === 2) this.mouse.r = false; } if (e.pointerId === this.st.id) { this.st.id = -1; this.sx = this.sy = 0; this.run = false; this.rest(); return; } if (e.pointerId === this.at.id) { this.at.id = -1; const a = this.atk; this.atk = null; if (a && !cancel) this.b.fire(a); return; }
    const c = this.cam.get(e.pointerId); if (!c) return; this.cam.delete(e.pointerId); this.pinch = 0; clearTimeout(this.holdT); if (!c.mv && !cancel && e.pointerType !== 'mouse') this.b.tap(c.x0, c.y0);
  }
  /** ปุ่มโจมตี: แตะ = ล็อกเป้าใกล้สุดให้เอง ลาก = เล็งเอง */
  bindAttack(el: HTMLElement): void { el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (this.at.id >= 0) return; const r = el.getBoundingClientRect(); this.at = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2 }; this.atkT = performance.now(); this.atk = { a: 0, d: 0, man: false, cancel: false }; }); }
  private aimAt(x: number, y: number): void { const a = this.atk; if (!a) return; const dx = x - this.at.x, dy = y - this.at.y, d = Math.hypot(dx, dy); if (d > 22) { a.man = true; a.cancel = false; a.d = clamp((d - 14) / 88, 0, 1); const [wx, wz] = this.world(dx, dy); a.a = Math.atan2(wx, wz); } else if (a.man) { a.cancel = true; a.d = 0; } }
  private tilt(v: View, dy: number): void { if (this.free) v.pitch = clamp(v.pitch + dy * .0055 * this.sens, LENS.low, LENS.high); }
  /** ทิศบนจอ → ทิศในโลก */
  world(sx: number, sy: number): [number, number] { const y = this.view()?.yaw ?? 0, c = Math.cos(y), s = Math.sin(y); return [c * sx + s * sy, -s * sx + c * sy]; }
  /** อ่านปุ่มทิศทางของเฟรมนี้ */
  read(): void { let x = this.sx, y = this.sy; if (!this.touch || this.keys.size) { const k = (a: string, b: string): number => +(this.keys.has(a) || this.keys.has(b)); const kx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), ky = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); if (kx || ky) { const l = Math.hypot(kx, ky); x = kx / l; y = ky / l; } if (!this.touch) this.run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'); } [this.mx, this.mz] = this.world(x, y); this.gas = -y; this.steer = x; }
  gas = 0; steer = 0;
}
