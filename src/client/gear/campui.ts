/** ปุ่มและหน้าจอของกลุ่ม camp */
import { isBoat } from '../../shared/boat';
import { SWIM } from '../../shared/gear/camp';
import type { Item, ItemDef } from '../../shared/items';
import { buildOf, buildWhy } from '../../shared/state';
import type { App } from '../main';
import { vehDist } from '../near';
import type { Look, UiPart } from './ui';

export class CampUi implements UiPart {
  private on = false; private sayT = -9;
  constructor(private app: App) {}
  clear(): void { this.on = false; this.sayT = -9; }
  /** ปุ่มสู้จางลงตอนมือไม่ว่าง จะได้รู้ก่อนกด */
  frame(): void { this.app.hud.root.classList.toggle('busyh', this.app.sim.kit.camp.wet); }

  // ───────── กระเป๋า ─────────
  buttons(_i: Item, d: ItemDef): [string, string, string?][] { return d.id === 'tentkit' ? [['pitch', 'กางเต็นท์', 'pri']] : []; }
  item(a: string, _i: Item): void { if (a === 'pitch') this.pitch(); }
  /** เปิดโหมดวางเต็นท์ เลือกที่ว่างตรงหน้าและหันปากเต็นท์เข้าหาตัวให้ก่อน แตะพื้นเพื่อย้ายได้ตามปกติ */
  private pitch(): void {
    const { app } = this, s = app.sim; app.place('ptent'); const q = app.placing; if (!q) return; let best: [number, number, number] | null = null; for (const d of [1.75, 2.1]) for (const k of [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6, 3.1]) { const a = s.a + k, x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d; if (!best) best = [x, z, a]; if (!buildWhy(s, s.actor, buildOf('ptent')!, Math.floor(x - .5), Math.floor(z - .5), 0, 0, s.x, s.z)) { best = [x, z, a]; s.a = a; q.at = [x, z]; q.r = Math.round(-(a + Math.PI) / (Math.PI / 2)) & 3; return; } } q.at = [best![0], best![1]];
  }

  // ───────── ว่ายน้ำ ─────────
  /** ว่ายอยู่ตีและยิงไม่ได้ กดแล้วต้องบอกว่าทำไม */
  combat(): Look | null {
    const { app } = this, s = app.sim, I = app.input, on = I.touch ? !!I.atk : I.mouse.l && !app.panels.cur && !app.placing, rise = on && !this.on; this.on = on; if (!s.kit.camp.wet) return null;
    if (rise && s.now > this.sayT) { this.sayT = s.now + 1.6; app.hud.say('ว่ายน้ำอยู่ ใช้อาวุธไม่ได้', 'warn'); app.snd.play('no', .3); } return { face: null, aim: false };
  }
  bar(): { h: string; only?: boolean } | null {
    const s = this.app.sim; if (!s.kit.camp.wet) return null; const st = Math.min(s.stam, s.me.st), tired = st < SWIM.low, cold = s.me.bt < 35.9, heat = Math.max(0, Math.min(1, (s.me.bt - 34) / 2.8)), boat = [...s.vehs.values()].some(v => isBoat(v.d.k) && vehDist(v, v.d.k, s.x, s.z) <= 1.6);
    return { h: `<div class="pl swm"><b>ว่ายน้ำอยู่</b>${cold || tired ? `<small class="bad">${cold ? 'หนาวจนสั่น รีบขึ้นฝั่ง' : 'เหนื่อยแล้ว ลอยพักก่อน'}</small>` : ''}<u style="--v:${(st / 100).toFixed(2)}"><em>แรง</em><i></i></u><u class="wm" style="--v:${heat.toFixed(2)}"><em>ตัวอุ่น</em><i></i></u></div>`, only: !boat };
  }
}
