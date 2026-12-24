/** เสื้อชูชีพ เต็นท์พกพา และกีตาร์: ฝั่งเซิร์ฟเวอร์ รับจุดต่อแล้วส่งให้ส่วนที่เป็นเจ้าของ */
import { ACT3 } from '../../shared/gear/acts';
import type { Item, ItemDef } from '../../shared/items';
import type { C2S } from '../../shared/net';
import type { Game } from '../game';
import type { Pl, Zed } from '../types';
import { Swim } from './campswim';
import type { Part, Why } from './part';

export class Camp implements Part {
  readonly swim: Swim;
  constructor(private g: Game, d?: Record<string, never>) { void d; this.swim = new Swim(g); }
  /** ไม่มีอะไรต้องจำเพิ่ม: เสื้อและกีตาร์เป็นของในกระเป๋า เต็นท์เป็นวัตถุที่วางไว้ในเมือง */
  save(): unknown { return undefined; }
  drop(p: Pl, why: Why): void { this.swim.drop(p, why); }
  step(p: Pl, dt: number): void { this.swim.step(p, dt); }
  hear(p: Pl, _m: C2S): boolean { return this.swim.wet(p) && this.swim.no(p); }
  bar(p: Pl, m: C2S): boolean { return this.swim.bar(p, m); }
  still(p: Pl, x: number, z: number): boolean { return this.swim.still(p, x, z); }
  use(p: Pl, i: Item, d: ItemDef): boolean { if (d.swim && p.eq.body !== i.u) this.g.tell(p, 'ใส่แล้วเดินลงน้ำได้เลย ว่ายช้าและหนาว แรงหมดจะยิ่งช้า', 'info'); return false; }
  fight(p: Pl): boolean { return this.swim.wet(p) && this.swim.no(p); }
  hide(p: Pl, z: Zed): boolean { return this.swim.hide(p, z); }
  act(p: Pl): number { return this.swim.wet(p) ? ACT3.swim : 0; }
}
