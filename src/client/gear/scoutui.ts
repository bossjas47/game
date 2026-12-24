/** กล้องส่องทางไกล เสื้อคลุมกลิ่นซอมบี้ กล้องมองกลางคืน และโดรน: ปุ่มและหน้าจอ */
import { angTo } from '../../shared/const';
import { count } from '../../shared/inv';
import { FLY, NIGHT } from '../../shared/gear/scout';
import { T, def, type Item, type ItemDef } from '../../shared/items';
import type { S2C } from '../../shared/net';
import { item, ui } from '../icons';
import type { App } from '../main';
import { cls, el, put } from '../ui/dom';
import type { ScoutKit } from './scoutkit';
import type { Look, UiPart } from './ui';

/** ทิศแปดทิศ เริ่มจากเหนือ (z ลดลง) วนไปทางตะวันออก */
const WIND = ['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ'], wind = (dx: number, dz: number): string => WIND[((Math.round((Math.PI - angTo(dx, dz)) / (Math.PI / 4)) % 8) + 8) % 8];
const EYE: Look = { face: null, aim: false };

export class ScoutUi implements UiPart {
  /** ภาพในกล้อง: กรอบมืดกับช่องกลม ข้อความ และคำเตือน */ private glass?: HTMLElement; private on = false; private w = 0; private h = 0; private t = 0; /** เมาส์เคยอยู่กลางจอแล้ว ขอบจอจึงเลื่อนภาพได้ ไม่เลื่อนทันทีที่กดปุ่มริมจอ */ private free = false; private ct = 0; private lost = 0; private air = false;
  constructor(private app: App) {}
  private get kit(): ScoutKit { return this.app.sim.kit.scout; }

  // ───────── ปุ่ม ─────────
  buttons(_: Item, d: ItemDef): [string, string, string?][] { return d.id === 'binocs' ? [['look', 'ส่องกล้อง', 'pri']] : d.nv ? [['nv', this.kit.nv ? 'ปิดกล้อง' : 'เปิดกล้อง', 'pri']] : d.id === 'drone' ? [['drone', 'ปล่อยโดรน', 'pri']] : []; }
  item(a: string, i: Item): void { if (a === 'look') this.gaze(); else if (a === 'nv') this.dark(); else if (a === 'drone') this.launch(i); }
  press(a: string): boolean { if (a === 'look') this.gaze(); else if (a === 'unlook') this.unlook(); else if (a === 'nv') this.dark(); else if (a === 'drone') this.launch(); else if (a === 'home') this.recall(); else return false; return true; }
  key(k: string): boolean {
    const { app } = this; if (k === 'KeyU' && !app.panels.cur && app.sim.inv.some(i => def(i.t).nv)) { this.dark(); return true; }
    if (this.kit.fly && k === 'Escape') { this.recall(); return true; }
    if (this.kit.look && (k === 'Escape' || k === 'KeyO')) { this.unlook(); return true; } if (k !== 'KeyO' || app.panels.cur || !count(app.sim.inv, 'binocs')) return false; this.gaze(); return true;
  }
  quick(): string {
    const { app, kit } = this, s = app.sim, w = s.inv.find(i => i.u === s.eq.head && def(i.t).nv), nv = w && (kit.nv || (app.view?.isNight ?? 0) > .12) ? `<button class="${kit.nv ? 'act' : ''}" data-a="g:nv">${item(w.t)}<em>${kit.nv ? 'ปิดกล้อง' : 'มองมืด'}</em></button>` : ''; if (kit.away) return nv;
    const dr = s.inv.find(i => i.t === T('drone') && (i.c ?? 0) >= FLY.MIN); if (kit.mine) return `<button class="act" data-a="g:drone">${item(T('drone'))}<em>บังคับต่อ</em></button>` + nv;
    return nv + (dr && !s.w.indoor(s.x, s.z) ? `<button data-a="g:drone">${item(dr.t)}<em>ปล่อยโดรน</em></button>` : '') + (count(s.inv, 'binocs') ? `<button data-a="g:look">${item(T('binocs'))}<em>ส่องกล้อง</em></button>` : '');
  }
  bar(): { h: string; only?: boolean } | null { if (this.kit.fly) return { h: `<button class="go" data-a="g:home">${ui('home')}<b>เรียกกลับ</b></button>`, only: true }; return this.kit.look ? { h: `<button class="go" data-a="g:unlook">${ui('eye')}<b>เลิกส่อง</b></button>`, only: true } : null; }
  private no(m: string): void { this.app.hud.say(m, 'warn'); this.app.snd.play('no', .35); }
  private gaze(): void {
    const { app, kit } = this, s = app.sim; if (kit.look) { this.unlook(); return; } if (s.car) { this.no('ลงจากรถก่อนถึงจะส่องกล้องได้'); return; } if (!s.ghostOk() || s.dodge.held) return;
    app.panels.close(); app.snd.play('lens', .5); this.free = false; kit.gaze(true);
  }
  /** ปล่อยโดรนจากกระเป๋า หรือกลับไปบังคับลำที่กำลังบินกลับ */
  private launch(i?: Item): void {
    const { app, kit } = this, s = app.sim, it = i ?? s.inv.filter(q => q.t === T('drone')).sort((a, b) => (b.c ?? 0) - (a.c ?? 0))[0]; if (kit.fly || !s.ghostOk() || s.dodge.held) return; const no = s.car ? 'ลงจากรถก่อนถึงจะบังคับโดรนได้' : kit.mine ? '' : !it ? 'ไม่มีโดรนในกระเป๋า' : (it.c ?? 0) < FLY.MIN ? 'ถ่านโดรนเหลือน้อยเกินไป ใส่ถ่านไฟฉายเพื่อชาร์จ' : s.w.indoor(s.x, s.z) ? 'ออกไปกลางแจ้งก่อนถึงจะปล่อยโดรนได้' : ''; if (no) { this.no(no); return; }
    app.panels.close(); app.snd.play('drbeep', .5); this.free = false; kit.launch(it?.u ?? 0);
  }
  private recall(): void { this.kit.recall(); this.app.snd.play('drbeep', .4, 0, 0, .75); }
  /** ลูกศรไปหาโดรนที่ตก จนกว่าจะมีคนเก็บ */
  way(): [string, string, number, number, string] | undefined { const f = this.kit.fell; if (!f) return undefined; if (!this.app.sim.items.has(f.u)) { if (this.app.sim.now > this.lost + 3) this.kit.fell = null; return undefined; } this.lost = this.app.sim.now; return ['drone', 'drone', f.x, f.z, 'โดรน']; }
  /** เปิดปิดกล้องมองกลางคืน */
  private dark(): void { const { app, kit } = this, s = app.sim; if (!s.ghostOk()) return; if (!kit.nv && !s.inv.some(i => def(i.t).nv && (i.c ?? 0) > 0)) { this.no('ถ่านกล้องหมดแล้ว ใส่ถ่านไฟฉายเพื่อชาร์จ'); return; } app.snd.play('switch', .5); kit.dark(!kit.nv); if (kit.nv) { if ((app.view?.isNight ?? 1) < .1) app.hud.say('แสงจ้าเกินไป ภาพจะขาวโพลน ใช้ตอนมืดดีกว่า', 'warn'); if (innerWidth < 1000) app.panels.close(); } }
  private unlook(): void { this.kit.gaze(false); this.app.snd.play('lens', .4, 0, 0, .8); }
  /** ตามองอยู่ที่อื่น จอยและเมาส์จึงเลื่อนภาพแทนการหันตัว */
  combat(): Look | null {
    const { app, kit } = this, I = app.input, v = app.view; if (!kit.away) return null; kit.px = kit.pz = 0;
    if (!I.touch && v && !app.panels.cur) { const e = (q: number): number => (Math.abs(q) > .6 ? Math.sign(q) * Math.min(1, (Math.abs(q) - .6) / .32) : 0), x = e(I.mouse.x / v.width * 2 - 1), y = e(I.mouse.y / v.height * 2 - 1); if (!x && !y) this.free = true; else if (this.free) [kit.px, kit.pz] = I.world(x, y); } return EYE;
  }

  // ───────── ภาพในกล้อง ─────────
  private build(): HTMLElement {
    const g = el('div', 'lens', '<svg aria-hidden="true"></svg><p class="lt"></p><p class="ln"></p>'); this.app.hud.root.prepend(g); return g;
  }
  /** ภาพจากโดรน: ขอบมืดบาง ๆ มุมกรอบสี่มุม และกากบาทกลางภาพ */
  private frameAir(W: number, H: number, tall: boolean): void {
    const x0 = tall ? 18 : W * .25, x1 = W - x0, y0 = tall ? H * .2 : 62, y1 = tall ? H * .64 : H - 18, q = 24, cx = W / 2, cy = H / 2, c = (x: number, y: number, a: number, b: number): string => `M${x + a * q} ${y}H${x}V${y + b * q}`;
    this.glass!.firstElementChild!.setAttribute('viewBox', `0 0 ${W} ${H}`); this.glass!.firstElementChild!.innerHTML = `<defs><radialGradient id="lnsc" r=".72"><stop offset=".62" stop-color="#04080a" stop-opacity="0"/><stop offset="1" stop-color="#04080a" stop-opacity=".72"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#lnsc)"/><path class="k" d="${c(x0, y0, 1, 1)}${c(x1, y0, -1, 1)}${c(x0, y1, 1, -1)}${c(x1, y1, -1, -1)}M${cx - 16} ${cy}h10M${cx + 6} ${cy}h10M${cx} ${cy - 16}v10M${cx} ${cy + 6}v10"/>`;
    this.glass!.style.setProperty('--gy', `${Math.round(tall ? y0 - 6 : y1 - 18)}px`); this.glass!.style.setProperty('--gt', `${Math.round(y0 + (tall ? 30 : 10))}px`);
  }
  /** วงกลมนุ่ม ๆ สองวงซ้อนกัน จอตั้งวงใหญ่จนล้นขอบซ้ายขวา จะได้ไม่เสียพื้นที่ */
  private lay(W: number, H: number): void {
    this.w = W; this.h = H; const tall = H > W; this.kit.wide = tall ? 1.9 : 1.5; if (this.air) { this.frameAir(W, H, tall); return; } const R = tall ? W * .6 : Math.min(H * .485, W * .3), dx = tall ? W * .2 : R * .68, cx = W / 2, cy = tall ? H * .45 : H / 2, c = (x: number, f: string): string => `<circle cx="${x.toFixed(1)}" cy="${cy.toFixed(1)}" r="${R.toFixed(1)}" fill="${f}"/>`, m = [18, 34, 50].map(q => `M${cx + q} ${cy - (q === 34 ? 7 : 4)}v${q === 34 ? 14 : 8}M${cx - q} ${cy - (q === 34 ? 7 : 4)}v${q === 34 ? 14 : 8}`).join('');
    const svg = this.glass!.firstElementChild!; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = `<defs><radialGradient id="lnsa"><stop offset=".88"/><stop offset="1" stop-opacity="0"/></radialGradient><radialGradient id="lnsb"><stop offset=".62" stop-color="#0a140c" stop-opacity="0"/><stop offset=".93" stop-color="#0a140c" stop-opacity=".5"/><stop offset="1" stop-color="#0a140c" stop-opacity=".2"/></radialGradient><mask id="lnsm"><rect width="100%" height="100%" fill="#fff"/>${c(cx - dx, 'url(#lnsa)')}${c(cx + dx, 'url(#lnsa)')}</mask></defs><rect width="100%" height="100%" fill="#020403" mask="url(#lnsm)"/><rect class="dim" width="100%" height="100%" fill="#02060a"/>${c(cx - dx, 'url(#lnsb)')}${c(cx + dx, 'url(#lnsb)')}<path d="M${cx - 58} ${cy}h44M${cx + 14} ${cy}h44M${cx} ${cy - 40}v26M${cx} ${cy + 14}v26${m}"/>`;
    this.glass!.style.setProperty('--gy', `${Math.round(cy + R * .8)}px`); this.glass!.style.setProperty('--gt', `${Math.round(Math.max(cy - R * .84, 46))}px`);
  }
  /** ข้างนาฬิกา: กลิ่นบนเสื้อคลุมเหลือกี่ % แดงเมื่อซอมบี้รู้ตัว */
  private chip(): void {
    const { smell: n, masked } = this.kit, host = this.app.hud.root.querySelector('.clk')!; let e = host.querySelector<HTMLElement>('.zsm'); if (!n) { e?.remove(); return; } if (!e) host.append((e = el('span', 'sml zsm'))); put(e, `${ui(masked ? 'blood' : 'eye')}${n}%`); cls(e, 'bad', !masked); cls(e, 'low', n < 20); e.title = masked ? 'กลิ่นซอมบี้บนเสื้อคลุม' : 'ซอมบี้รู้ตัวแล้ว';
  }
  /** ถ่านของกล้องมองกลางคืนที่เปิดอยู่ */
  private cell(): void { const s = this.app.sim, w = this.kit.nv ? s.inv.find(i => i.u === s.eq.head && def(i.t).nv) : undefined, host = this.app.hud.root.querySelector('.clk')!; let e = host.querySelector<HTMLElement>('.nvc'); if (!w) { e?.remove(); return; } if (!e) host.append((e = el('span', 'sml nvc'))); const n = Math.ceil(w.c ?? 0); put(e, `${ui('battery')}${n}%`); cls(e, 'low', n <= NIGHT.LOW); }
  frame(dt: number): void {
    if ((this.ct -= dt) <= 0) { this.ct = .2; this.chip(); this.cell(); }
    const { app, kit } = this, s = app.sim, v = app.view; if (v) { const u = v.post.fin.uniforms.nv, k = kit.nv && s.on && !s.dead ? 1 : 0; u.value += (k - u.value) * Math.min(1, dt * (k ? 5 : 11)); }
    const on = kit.away && s.on && !s.dead; if (on && this.air !== kit.fly) { this.air = kit.fly; this.w = 0; } if (on !== this.on) { this.on = on; if (on) this.glass ??= this.build(); cls(this.glass!, 'on', on); cls(app.hud.root, 'eyed', on); this.t = 0; } if (on) cls(this.glass!, 'air', this.air); if (!on || !v) return;
    if (this.w !== v.width || this.h !== v.height) this.lay(v.width, v.height); if ((this.t -= dt) > 0) return; this.t = .15;
    const X = kit.fly ? kit.fx - s.x : kit.lx, Z = kit.fly ? kit.fz - s.z : kit.lz, d = Math.hypot(X, Z), x = s.x + X, z = s.z + Z, m = kit.mine; let n = 0; for (const q of s.zeds.values()) if (q.alpha > .4 && (q.x - x) ** 2 + (q.z - z) ** 2 < 170) n++;
    put(this.glass!.children[1] as HTMLElement, `${kit.fly ? `<u class="${(m?.c ?? 99) <= FLY.LOW ? 'low' : ''}">${ui('battery')}${m?.c ?? '–'}%</u>` : ''}<b>${Math.round(d)}</b> ม.${d > 2 ? ` ทิศ${wind(X, Z)}` : ''}${n ? `<i>เห็นซอมบี้ ${n} ตัว</i>` : ''}`); this.warn(kit.near); this.glass!.style.setProperty('--dim', (v.isNight * .3).toFixed(2));
  }
  /** มีตัวเข้ามาใกล้ทั้งที่ตามองอยู่ที่อื่น */
  private was = 0;
  private warn(n: number): void { const e = this.glass!.children[2] as HTMLElement; if (n > this.was) this.app.snd.play('nearby', .8); this.was = n; put(e, n ? `${ui('skull')} ซอมบี้อยู่ใกล้ตัว ${n} ตัว` : ''); cls(e, 'on', n > 0); }
  msg(m: S2C): void { void m; }
  clear(): void { this.on = false; this.was = 0; if (this.glass) cls(this.glass, 'on', false); cls(this.app.hud.root, 'eyed', false); }
}
