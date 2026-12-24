/** ไอเทมใช้งาน 16 อย่าง ฝั่งเซิร์ฟเวอร์: รับจุดต่อจากระบบหลักแล้วส่งให้กลุ่มที่เป็นเจ้าของ */
import type { Item, ItemDef } from '../../shared/items';
import type { C2S } from '../../shared/net';
import type { Op } from '../../shared/state';
import type { Obj } from '../../shared/world';
import type { Game } from '../game';
import type { Corpse, Pl, Veh, Zed } from '../types';
import { Blast } from './blast';
import { Camp } from './camp';
import type { Part, Why } from './part';
import { Scout } from './scout';
import { Hunt } from './hunt';
import { Wheels } from './wheels';

export class Gear {
  readonly wheels: Wheels; readonly camp: Camp; readonly scout: Scout; readonly blast: Blast; readonly hunt: Hunt; private readonly parts: Part[];
  constructor(g: Game, d?: { wheels?: never; camp?: never; scout?: never; blast?: never; hunt?: never }) {
    this.wheels = new Wheels(g, d?.wheels); this.camp = new Camp(g, d?.camp); this.scout = new Scout(g, d?.scout); this.blast = new Blast(g, d?.blast); this.hunt = new Hunt(g, d?.hunt); this.parts = [this.wheels, this.camp, this.scout, this.blast, this.hunt];
  }
  save(): unknown { return { wheels: this.wheels.save?.(), camp: this.camp.save?.(), scout: this.scout.save?.(), blast: this.blast.save?.(), hunt: this.hunt.save?.() }; }
  hello(p: Pl): void { for (const q of this.parts) q.hello?.(p); }
  drop(p: Pl, why: Why = ''): void { for (const q of this.parts) q.drop?.(p, why); }
  update(dt: number): void { for (const q of this.parts) q.update?.(dt); }
  step(p: Pl, dt: number): void { for (const q of this.parts) q.step?.(p, dt); }
  hourly(): void { for (const q of this.parts) q.hourly?.(); }
  hear(p: Pl, m: C2S): boolean { return this.parts.some(q => q.hear?.(p, m)); }
  bar(p: Pl, m: C2S): boolean { return this.parts.some(q => q.bar?.(p, m)); }
  still(p: Pl, x: number, z: number, a: number): boolean { return this.parts.some(q => q.still?.(p, x, z, a)); }
  moved(p: Pl, d: number): void { for (const q of this.parts) q.moved?.(p, d); }
  use(p: Pl, i: Item, d: ItemDef, one: () => void): boolean { return this.parts.some(q => q.use?.(p, i, d, one)); }
  obj(p: Pl, o: Obj, f: Op): boolean { return this.parts.some(q => q.obj?.(p, o, f)); }
  edge(p: Pl, e: number, f: Op): boolean { return this.parts.some(q => q.edge?.(p, e, f)); }
  veh(p: Pl, v: Veh, f: Op): boolean { return this.parts.some(q => q.veh?.(p, v, f)); }
  corpse(p: Pl, c: Corpse, f: Op): boolean { return this.parts.some(q => q.corpse?.(p, c, f)); }
  built(p: Pl, id: string, o: number): void { for (const q of this.parts) q.built?.(p, id, o); }
  fight(p: Pl, m: C2S, it?: Item): boolean { return this.parts.some(q => q.fight?.(p, m, it)); }
  shot(p: Pl, it: Item, lines: number[], hit: number): void { for (const q of this.parts) q.shot?.(p, it, lines, hit); }
  landed(p: Pl, what: string, x: number, z: number): boolean { return this.parts.some(q => q.landed?.(p, what, x, z)); }
  eye(p: Pl): [number, number] | undefined { for (const q of this.parts) { const e = q.eye?.(p); if (e) return e; } return undefined; }
  act(p: Pl): number { for (const q of this.parts) { const a = q.act?.(p); if (a) return a; } return 0; }
  hide(p: Pl, z: Zed): boolean { return this.parts.some(q => q.hide?.(p, z)); }
  roof(p: Pl): boolean { return this.parts.some(q => q.roof?.(p)); }
}
