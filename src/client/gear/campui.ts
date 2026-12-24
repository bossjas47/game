/** ปุ่มและหน้าจอของกลุ่ม camp */
import { SWIM } from '../../shared/gear/camp';
import { isBoat } from '../../shared/boat';
import type { App } from '../main';
import { vehDist } from '../near';
import type { Look, UiPart } from './ui';

export class CampUi implements UiPart {
  private on = false; private sayT = -9;
  constructor(private app: App) {}
  clear(): void { this.on = false; this.sayT = -9; }
  /** ปุ่มสู้จางลงตอนมือไม่ว่าง จะได้รู้ก่อนกด */
  frame(): void { this.app.hud.root.classList.toggle('busyh', this.app.sim.kit.camp.wet); }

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
