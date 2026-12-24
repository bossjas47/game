/** ปุ่มและหน้าจอของกลุ่ม hunt */
import { ACT } from '../../shared/const';
import { count } from '../../shared/inv';
import { def } from '../../shared/items';
import type { S2C } from '../../shared/net';
import { ZT } from '../../shared/zombies';
import type { Aim } from '../input';
import type { App } from '../main';
import type { Look, UiPart } from './ui';

export class HuntUi implements UiPart {
  /** ขึ้นสายไปแล้ว รอเซิร์ฟเวอร์ยืนยันว่ามีลูกอยู่บนหน้าไม้ถึงเมื่อไร */ private wait = 0; /** ยืนนิ่งว่างมือมานานเท่าไร */ private idle = 0;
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

  combat(): Look | null { if (!this.late) return null; const { input: I, sim: s } = this.app; return I.touch ? (I.atk ? { face: I.atk.man ? I.atk.a : s.a, aim: true } : null) : I.mouse.l ? { face: s.a, aim: true } : null; }
  loose(_A: Aim): boolean { return this.late; }
  frame(dt: number): void { this.reload(dt); }
  msg(m: S2C): void { const s = this.app.sim; if (m.k === 'act' && s.job && s.job.n === 'บรรจุกระสุน' && s.held && def(s.held.t).gun?.bow) s.job.n = 'ขึ้นสายหน้าไม้'; }
  clear(): void { this.idle = this.wait = 0; }
}
