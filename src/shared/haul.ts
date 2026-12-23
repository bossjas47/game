/** เสี่ยงมากได้มาก: ตู้เซฟ ห้องที่ล็อกด้วยประตูเหล็ก และของดีตามความอันตรายของย่าน (ใช้ร่วมกันทั้งเซิร์ฟเวอร์และปุ่มบนหน้าจอ) */
import { OT } from './defs';
import { hasTool } from './items';
import { mul } from './perks';
import { levelOf } from './recipes';
import type { Actor, Op, State } from './state';
import { TURFS, turfAt } from './turf';
import type { Obj } from './world';

export const SAFE = OT('ironsafe');
/** รหัสตู้เซฟกี่ตัว และเวลาต่อตัวเป็นวินาที */
export const DIGITS = 4, DIAL = 6.5;
/** งัดตู้เซฟหรือประตูเหล็กใช้กี่วินาที และเสียงดังไปไกลกี่เมตร */
export const CRACK = 10, CRACK_R = 34, FORCE = 9, FORCE_R = 28;
const O = (op: string, n: string, t = 0, ok = true, why = '', snd = 0): Op => ({ op, n, t, ok, why, snd });
/** ได้เลขรหัสมาแล้วกี่ตัว ครบ DIGITS = เปิดแล้ว */
export const dialed = (s: State, id: number): number => s.os.get(id)?.lock ?? 0;
export const dialTime = (me: Actor): number => DIAL / (1 + levelOf(me.xp.sneak ?? 0) * .06) * (hasTool(me.inv, 'hear') ? .55 : 1) * mul(me, 'fingers', .5);
const strong = (me: Actor, t: number): number => t / (1 + levelOf(me.xp.build ?? 0) * .06);
/** ปุ่มของตู้เซฟที่ยังไม่เปิด คืน true ถ้ายังล็อกอยู่ */
export function safeOps(s: State, me: Actor, o: Obj, r: Op[]): boolean {
  if (o.t !== SAFE) return false; const n = dialed(s, o.id); if (n >= DIGITS) return false;
  r.push(O('dial', n ? `หมุนหารหัสต่อ (ได้แล้ว ${n}/${DIGITS})` : 'หมุนหารหัส', dialTime(me)), O('crack', 'งัดตู้เซฟ เสียงดัง', strong(me, CRACK), !!hasTool(me.inv, 'pry'), 'ต้องมีชะแลง', CRACK_R)); return true;
}
/** ปุ่มของประตูเหล็กที่ล็อกอยู่ */
export function steelOps(me: Actor, r: Op[]): void {
  r.push(O('unlock', 'ไขกุญแจ', 3 * mul(me, 'fingers', .5), !!hasTool(me.inv, 'keys'), 'ต้องมีพวงกุญแจ'), O('knock', 'เคาะฟังเสียงข้างใน', 1.2, true, '', 5), O('force', 'งัดประตูเหล็ก เสียงดัง', strong(me, FORCE), !!hasTool(me.inv, 'pry'), 'ต้องมีชะแลงหรือพวงกุญแจ', FORCE_R));
}

// ───────── ของดีตามความอันตราย ─────────
/** ระดับของจุดนี้: 1 ของทั่วไป 2 ของดีปน 3 ของดีมากและอันตรายมาก ติดกับที่ ไม่เปลี่ยนตามว่ายึดคืนแล้วหรือยัง */
export const tierAt = (x: number, z: number): number => { const i = turfAt(x, z); return i < 0 ? 1 : TURFS[i].lv; };
export const TIER_N = ['', '', 'ของดีปนมา', 'ของดีที่สุด อันตรายที่สุด'];
export interface Boost { /** สุ่มเพิ่มกี่รอบ */ n: number; /** โอกาสที่ว่างเปล่าเหลือกี่ส่วน */ none: number; /** โอกาสได้ของรางวัล */ p: number; /** ตารางของรางวัล */ t: string }
const PLAIN: Boost = { n: 0, none: 1, p: 0, t: '' };
export const BOOST: readonly Boost[] = [PLAIN, PLAIN, { n: 0, none: .7, p: .04, t: 'prize2' }, { n: .5, none: .4, p: .1, t: 'prize3' }];
/** ในห้องล็อกกับในตู้เซฟไม่มีใครแตะมาก่อน: ไม่ว่าง ได้มากกว่า และมีโอกาสได้ของรางวัลสูง */
export const sealed = (tier: number, safe: boolean): Boost => ({ n: safe ? 1 : 2, none: 0, p: [0, .4, .55, .7][tier] * (safe ? .7 : 1), t: tier > 1 ? 'prize3' : 'prize2' });
/** ของกลับมาเมื่อไม่มีใครผ่านมากี่ชั่วโมงเกม และโอกาสต่อตู้ต่อชั่วโมง ตามกติกา refill */
export const REFILL: readonly (readonly [wait: number, p: number])[] = [[0, 0], [72, 1 / 24], [24, 1 / 8]];
export const CELL = 32;
