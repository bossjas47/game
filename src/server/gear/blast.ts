/** นาฬิกาปลุก คีมตัดเหล็ก และแท่งระเบิด: ฝั่งเซิร์ฟเวอร์ */
import type { Game } from '../game';
import type { Part } from './part';

export class Blast implements Part {
  constructor(private g: Game, d?: Record<string, never>) { void d; void this.g; }
  save(): unknown { return undefined; }
}
