/** โหมดถ่ายรูป: ซ่อนปุ่มทั้งหมด หมุน เงย และซูมกล้องรอบตัวได้อิสระ ทำท่า แล้วบันทึกหรือส่งรูปให้เพื่อน */
import type { App } from '../main';
import { ui } from '../icons';
import { LENS } from '../input';
import { store } from '../link';
import { $, clock, cls, el, taps } from './dom';
import { spotName } from './zone';

/** ด้านยาวของรูปที่ได้ (พิกเซล) */
const SIDE = 1920;
const POSES: [number, string][] = [[0, 'ยืนเฉย ๆ'], [31, 'โบกมือ'], [30, 'ไหว้'], [32, 'ชี้'], [34, 'นั่งพัก'], [35, 'ปรบมือ'], [33, 'เต้น'], [36, 'รำวง'], [37, 'ออกอาวุธ']];

export class Photo {
  on = false; private posed = false; private root: HTMLElement; private want = false; private file: File | null = null; private url = ''; private hp = 0; private zoom = 19; private date = store.get('stamp', true); private hintT = 0;
  constructor(private app: App, host: HTMLElement) {
    this.root = el('div', 'cam', `<button class="cx" data-cx aria-label="ออกจากโหมดถ่ายรูป">${ui('x')}</button><button class="cd" data-cd></button><p class="ch">ลากเพื่อหมุนกล้อง ${app.input?.touch === false ? 'หมุนล้อเมาส์' : 'หุบหรือกางนิ้ว'}เพื่อซูม</p>
<div class="cb"><div class="ce scroll">${POSES.map(([n, t]) => `<button data-ce="${n}">${t}</button>`).join('')}</div><button class="cs" data-cs aria-label="ถ่ายรูป"><i></i></button></div><div class="cf"></div>
<div class="cv"><img alt="รูปที่เพิ่งถ่าย"><footer><button data-cr>ถ่ายใหม่</button><a download>บันทึก</a><button class="pri" data-cg>${ui('share')}ส่งให้เพื่อน</button></footer><small>แตะค้างที่รูปเพื่อบันทึกหรือคัดลอกก็ได้</small></div>`); host.append(this.root); taps(this.root);
    this.root.addEventListener('click', e => { const g = e.target as HTMLElement, at = (k: string): string | undefined => g.closest<HTMLElement>(`[data-${k}]`)?.getAttribute('data-' + k) ?? undefined; let v: string | undefined;
      if (at('cx') !== undefined) this.close(); else if (at('cs') !== undefined) this.shoot(); else if ((v = at('ce')) !== undefined) this.pose(+v); else if (at('cr') !== undefined) this.again(); else if (at('cg') !== undefined) void this.send(); else if (at('cd') !== undefined) { this.date = !this.date; store.set('stamp', this.date); app.snd.play('tap', .3); this.stamp(); } }); this.stamp();
  }
  private stamp(): void { const b = $('.cd', this.root); b.innerHTML = `${ui(this.date ? 'check' : 'x')}<span>ประทับวันที่</span>`; cls(b, 'off', !this.date); }
  open(): void {
    const { app } = this, s = app.sim, v = app.view, car = s.car; if (this.on || !v || app.state !== 'play') return; if (!s.ghostOk()) { app.hud.say('ถ่ายรูปไม่ได้ตอนนี้', 'warn'); return; } if (car && s.seat === 0 && Math.abs(car.s.v) > .6) { app.hud.say('จอดรถก่อนถึงจะถ่ายรูปได้', 'warn'); return; }
    app.panels.close(); app.press('unplace'); app.scene?.guide(null); app.input.clear(); app.input.free = true; this.on = true; this.hp = s.me.hp; this.zoom = v.zoomTo; v.bare = true; v.pitch = .5; v.zoomTo = Math.min(v.zoomTo, 12); cls(app.hud.root, 'shoot', true); cls(this.root, 'on', true); cls(this.root, 'got', false); this.mark(0); cls($('.ch', this.root), 'gone', false); clearTimeout(this.hintT); this.hintT = window.setTimeout(() => cls($('.ch', this.root), 'gone', true), 4500); app.snd.play('ok', .25);
  }
  close(): void {
    if (!this.on) return; const { app } = this, v = app.view; this.on = false; this.want = false; if (this.posed) { this.posed = false; app.sim.cmd({ k: 'emote', n: 0 }); } app.input.free = false; app.input.clear(); if (v) { v.bare = false; v.pitch = LENS.pitch; v.zoomTo = this.zoom; v.sharp(0); } cls(app.hud.root, 'shoot', false); cls(this.root, 'on', false); this.drop();
  }
  private drop(): void { if (this.url) URL.revokeObjectURL(this.url); this.url = ''; this.file = null; $<HTMLImageElement>('img', this.root).removeAttribute('src'); }
  private again(): void { cls(this.root, 'got', false); this.drop(); this.app.snd.play('tap', .3); }
  private pose(n: number): void { const s = this.app.sim; this.app.snd.play('tap', .3); s.cmd({ k: 'emote', n, h: 1 }); this.posed = n > 0; this.mark(n); }
  private mark(n: number): void { this.root.querySelectorAll<HTMLElement>('[data-ce]').forEach(b => cls(b, 'act', +b.dataset.ce! === n)); }
  private shoot(): void { if (this.want || this.root.classList.contains('got')) return; this.want = true; this.app.snd.play('click', .6); const f = $('.cf', this.root); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  /** ก่อนวาดเฟรมนี้: ออกเองเมื่อโดนทำร้าย ล้ม หลับ หรือรถออกตัว และเพิ่มความละเอียดเฟรมที่จะเก็บ */
  before(): void {
    if (!this.on) return; const { app } = this, s = app.sim, hit = s.me.hp < this.hp - 2; this.hp = s.me.hp; if (hit || !s.ghostOk() || app.menu.page || app.panels.cur || (s.car && s.seat === 0 && Math.abs(s.car.s.v) > 1.5)) { this.close(); if (hit) app.hud.say('มีอะไรทำร้ายคุณ!', 'bad'); return; }
    if (this.want) { const v = app.view!; v.sharp(Math.min(3, SIDE / Math.max(v.width, v.height))); }
  }
  /** หลังวาดเสร็จในจังหวะเดียวกัน: คัดลอกภาพออกมาก่อนเบราว์เซอร์ล้างทิ้ง */
  after(): void {
    if (!this.want) return; this.want = false; const { app } = this, s = app.sim, src = app.view!.canvas, W = src.width, H = src.height, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; if (g) g.drawImage(src, 0, 0); app.view!.sharp(0); if (!g) return;
    if (this.date) { const u = Math.min(W, H) / 100, x = u * 4, y = H - u * 4; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = u * 1.2; g.shadowOffsetY = u * .25; g.fillStyle = '#f4f6ee'; g.font = `600 ${u * 3.6}px Plex, sans-serif`; g.fillText(`วันที่ ${s.day} · ${clock(s.hour)} · ${spotName(s.w, s.x, s.z, s.flag)}`, x, y); g.fillStyle = '#ffc400'; g.font = `700 ${u * 6}px Petch, Plex, sans-serif`; g.fillText('อำเภอร้าง', x, y - u * 5.4); }
    c.toBlob(b => { if (!b || !this.on) return; this.drop(); const n = `amphoe-rang-${s.day}-${clock(s.hour).replace(':', '')}.jpg`; this.file = new File([b], n, { type: 'image/jpeg' }); this.url = URL.createObjectURL(b); const i = $<HTMLImageElement>('img', this.root), a = $<HTMLAnchorElement>('a', this.root); i.src = this.url; a.href = this.url; a.download = n; cls($('[data-cg]', this.root), 'hide', !this.can()); cls(this.root, 'got', true); }, 'image/jpeg', .92);
  }
  private can(): boolean { try { return !!this.file && !!navigator.canShare?.({ files: [this.file] }); } catch { return false; } }
  private async send(): Promise<void> { if (!this.file) return; try { await navigator.share({ files: [this.file] }); } catch (e) { if ((e as Error).name !== 'AbortError') cls($('[data-cg]', this.root), 'hide', true); } }
}
