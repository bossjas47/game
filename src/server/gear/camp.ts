/** เสื้อชูชีพ เต็นท์พกพา และกีตาร์: ฝั่งเซิร์ฟเวอร์ รับจุดต่อแล้วส่งให้ส่วนที่เป็นเจ้าของ */
import { ACT3 } from '../../shared/gear/acts';
import type { Item, ItemDef } from '../../shared/items';
import type { C2S } from '../../shared/net';
import type { Op } from '../../shared/state';
import type { Obj } from '../../shared/world';
import type { Game } from '../game';
import type { Pl, Zed } from '../types';
import { Song } from './campsong';
import { Swim } from './campswim';
import { Tent } from './camptent';
import type { Part, Why } from './part';

export class Camp implements Part {
  readonly swim: Swim; readonly tent: Tent; readonly song: Song;
  constructor(private g: Game, d?: Record<string, never>) { void d; this.swim = new Swim(g); this.tent = new Tent(g); this.song = new Song(g); }
  /** ไม่มีอะไรต้องจำเพิ่ม: เสื้อและกีตาร์เป็นของในกระเป๋า เต็นท์เป็นวัตถุที่วางไว้ในเมือง */
  save(): unknown { return undefined; }
  hello(p: Pl): void { this.song.hello(p); }
  drop(p: Pl, why: Why): void { this.song.stop(p); this.swim.drop(p, why); }
  update(): void { this.tent.update(); this.song.update(); }
  step(p: Pl, dt: number): void { this.swim.step(p, dt); this.tent.step(p, dt); }
  hear(p: Pl, m: C2S): boolean { return (this.swim.wet(p) && this.swim.no(p)) || this.song.hear(p, m); }
  moved(p: Pl): void { this.song.moved(p); }
  bar(p: Pl, m: C2S): boolean { return this.swim.bar(p, m) || this.song.bar(p, m) || this.tent.bar(p, m); }
  still(p: Pl, x: number, z: number): boolean { return this.swim.still(p, x, z); }
  use(p: Pl, i: Item, d: ItemDef): boolean { if (d.swim && p.eq.body !== i.u) this.g.tell(p, 'ใส่แล้วเดินลงน้ำได้เลย ว่ายช้าและหนาว แรงหมดจะยิ่งช้า', 'info'); return false; }
  obj(p: Pl, o: Obj, f: Op): boolean { return this.tent.obj(p, o, f); }
  roof(p: Pl): boolean { return this.tent.roof(p); }
  fight(p: Pl): boolean { return this.swim.wet(p) && this.swim.no(p); }
  hide(p: Pl, z: Zed): boolean { return this.swim.hide(p, z) || this.tent.hide(p); }
  act(p: Pl): number { return this.swim.wet(p) ? ACT3.swim : this.song.on(p) ? ACT3.strum : 0; }
}
