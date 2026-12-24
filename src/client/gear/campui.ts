/** ปุ่มและหน้าจอของกลุ่ม camp */
import { isBoat } from '../../shared/boat';
import { ACT } from '../../shared/const';
import { GUITAR, SONG, SWIM } from '../../shared/gear/camp';
import type { Item, ItemDef } from '../../shared/items';
import { buildOf, buildWhy } from '../../shared/state';
import { ui } from '../icons';
import type { App } from '../main';
import { vehDist } from '../near';
import { AIR_N } from './campsong';
import type { Look, UiPart } from './ui';

export class CampUi implements UiPart {
  private on = false; private sayT = -9;
  constructor(private app: App) {}
  clear(): void { this.on = false; this.sayT = this.sat = -9; }
  /** ปุ่มสู้จางลงตอนมือไม่ว่าง จะได้รู้ก่อนกด */
  frame(): void { this.app.hud.root.classList.toggle('busyh', this.app.sim.kit.camp.wet); }

  // ───────── กระเป๋า ─────────
  buttons(i: Item, d: ItemDef): [string, string, string?][] { return d.id === 'tentkit' ? [['tentset', 'กางเต็นท์', 'pri']] : i.t === GUITAR ? [['gtplay', 'เล่นกีตาร์', 'pri'], this.app.sim.eq.main === i.u ? ['gtstow', 'เก็บใส่เป้'] : ['gthold', 'ถือ']] : []; }
  item(a: string, i: Item): void {
    if (a === 'tentset') { this.pitch(); return; } if (i.t !== GUITAR) return; const { app } = this, s = app.sim, u = a === 'gtstow' ? 0 : i.u; if (a !== 'gthold' && a !== 'gtstow' && a !== 'gtplay') return;
    if (s.eq.main !== u) { s.cmd({ k: 'eq', s: 'main', u }); s.eq.main = u; app.snd.play('equip', .4); } if (a === 'gtplay') { app.panels.close(); this.strum(); }
  }
  /** เปิดโหมดวางเต็นท์ เลือกที่ว่างตรงหน้าและหันปากเต็นท์เข้าหาตัวให้ก่อน แตะพื้นเพื่อย้ายได้ตามปกติ */
  private pitch(): void {
    const { app } = this, s = app.sim; app.place('ptent'); const q = app.placing; if (!q) return; let best: [number, number, number] | null = null; for (const d of [1.75, 2.1]) for (const k of [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6, 3.1]) { const a = s.a + k, x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d; if (!best) best = [x, z, a]; if (!buildWhy(s, s.actor, buildOf('ptent')!, Math.floor(x - .5), Math.floor(z - .5), 0, 0, s.x, s.z)) { best = [x, z, a]; s.a = a; q.at = [x, z]; q.r = Math.round(-(a + Math.PI) / (Math.PI / 2)) & 3; return; } } q.at = [best![0], best![1]];
  }

  // ───────── กีตาร์ ─────────
  private strum(n = this.app.sim.kit.camp.tune): void { const { app } = this, s = app.sim; if (s.car) { app.hud.say('ลงจากรถก่อน แล้วค่อยเล่น', 'warn'); app.snd.play('no', .3); return; } app.snd.play('gtap', .45); s.kit.camp.play(n); }
  press(a: string): boolean {
    const { app } = this, s = app.sim, K = s.kit.camp; if (a === 'gtplay') this.strum(); else if (/^gt\d$/.test(a)) this.strum(+a[2]); else if (a === 'gtstop') { K.hush(); app.snd.play('tap', .4); } else if (a === 'gtsit') { s.cmd({ k: 'emote', n: ACT.sit, h: 1 }); app.snd.play('tap', .4); this.sat = s.now + 1; } else return false; app.hud.refresh(); return true;
  }
  private sat = -9;
  /** มีคนเล่นกีตาร์อยู่ใกล้จนใจสงบได้ */
  private near(): boolean { const s = this.app.sim; for (const id of s.kit.camp.songs.keys()) { const r = s.pls.get(id); if (r && id !== s.id && Math.hypot(r.x - s.x, r.z - s.z) < SONG.calm) return true; } return false; }
  quick(): string {
    const s = this.app.sim, K = s.kit.camp; if (K.wet || K.plays) return ''; if (K.held) return `<button data-a="g:gtplay">${ui('guitar')}<em>เล่นเพลง</em></button>`; const a = (s.pls.get(s.id)?.s.act ?? 0) & 63;
    return s.now > this.sat && a !== ACT.sit && a !== ACT.sit + 10 && Math.hypot(s.vx, s.vz) < .3 && this.near() ? `<button data-a="g:gtsit">${ui('guitar')}<em>นั่งฟัง</em></button>` : '';
  }
  /** แถบเลือกเพลงตอนกำลังเล่น */
  private airs(): { h: string; only: boolean } { const K = this.app.sim.kit.camp, q = K.songs.get(this.app.sim.id); return { h: `<div class="pl airs"><b>${q?.part ? 'เล่นคลอเพื่อน' : 'เลือกเพลง'}</b><span>${AIR_N.map((n, i) => `<button class="${i === K.tune ? 'on' : ''}" data-a="g:gt${i}">${n}</button>`).join('')}</span></div><button class="go" data-a="g:gtstop">${ui('x')}<b>หยุดเล่น</b></button>`, only: true }; }

  // ───────── ว่ายน้ำ ─────────
  /** ว่ายอยู่ตีและยิงไม่ได้ กดแล้วต้องบอกว่าทำไม */
  combat(): Look | null {
    const { app } = this, s = app.sim, I = app.input, on = I.touch ? !!I.atk : I.mouse.l && !app.panels.cur && !app.placing, rise = on && !this.on; this.on = on; if (!s.kit.camp.wet) return null;
    if (rise && s.now > this.sayT) { this.sayT = s.now + 1.6; app.hud.say('ว่ายน้ำอยู่ ใช้อาวุธไม่ได้', 'warn'); app.snd.play('no', .3); } return { face: null, aim: false };
  }
  bar(): { h: string; only?: boolean } | null {
    const s = this.app.sim; if (!s.kit.camp.wet) return s.kit.camp.plays ? this.airs() : null; const st = Math.min(s.stam, s.me.st), tired = st < SWIM.low, cold = s.me.bt < 35.9, heat = Math.max(0, Math.min(1, (s.me.bt - 34) / 2.8)), boat = [...s.vehs.values()].some(v => isBoat(v.d.k) && vehDist(v, v.d.k, s.x, s.z) <= 1.6);
    return { h: `<div class="pl swm"><b>ว่ายน้ำอยู่</b>${cold || tired ? `<small class="bad">${cold ? 'หนาวจนสั่น รีบขึ้นฝั่ง' : 'เหนื่อยแล้ว ลอยพักก่อน'}</small>` : ''}<u style="--v:${(st / 100).toFixed(2)}"><em>แรง</em><i></i></u><u class="wm" style="--v:${heat.toFixed(2)}"><em>ตัวอุ่น</em><i></i></u></div>`, only: !boat };
  }
}
