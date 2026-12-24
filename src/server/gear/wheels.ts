/** จักรยาน รถเข็น และเปลหาม: ฝั่งเซิร์ฟเวอร์ */
import type { Game } from '../game';
import type { Veh } from '../types';
import type { Part } from './part';

export class Wheels implements Part {
  constructor(private g: Game, d?: Record<string, never>) { void d; void this.g; }
  save(): unknown { return undefined; }
  /** จักรยานหรือรถเข็นโดนชนโดนทุบ */
  bump(v: Veh, dmg: number): void { void v; void dmg; }
}
