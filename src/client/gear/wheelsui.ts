/** ปุ่มและหน้าจอของจักรยาน รถเข็น และเปลหาม */
import type { Item, ItemDef } from '../../shared/items';
import { ui } from '../icons';
import type { App } from '../main';
import type { UiPart } from './ui';

export class WheelsUi implements UiPart {
  constructor(private app: App) {}
  buttons(_i: Item, d: ItemDef): [string, string, string?][] { return d.id === 'bicycle' || d.id === 'pushcart' ? [['wput', 'วางลงพื้น', 'pri']] : []; }
  item(a: string, i: Item): void { if (a !== 'wput') return; this.app.sim.cmd({ k: 'gear', o: 'wput', id: i.u }); this.app.panels.close(); }
  bar(): { h: string } | null { const K = this.app.sim.kit.wheels; if (K.cart) return { h: `<button data-a="g:unpush">${ui('exit')}<b>ปล่อยรถเข็น</b></button>` }; if (K.haul) return { h: `<button data-a="g:setdown">${ui('drop')}<b>วางเปลลง</b></button>` }; return null; }
  press(a: string): boolean { if (a !== 'unpush' && a !== 'setdown') return false; this.app.sim.kit.wheels.let(); return true; }
}
