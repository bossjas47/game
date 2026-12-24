/** หน้าไม้ ถังดับเพลิง และลายแทง: ฝั่งเซิร์ฟเวอร์ */
import type { Game } from '../game';
import type { Part } from './part';

export class Hunt implements Part {
  constructor(private g: Game, d?: Record<string, never>) { void d; void this.g; }
  save(): unknown { return undefined; }
}
