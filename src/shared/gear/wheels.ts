/** จักรยาน รถเข็น และเปลหาม: กติกาที่เซิร์ฟเวอร์กับหน้าจอใช้ร่วมกัน */
import { VEHS, carPush } from '../defs';
import { T, hasTool } from '../items';
import type { Actor } from '../state';
import type { World } from '../world';
import { mkOp } from './op';
import type { OpsPart } from './ops';

/** รถเข็น: อยู่หน้าคนเข็นกี่เมตร รัศมีที่ชนของ หลุดมือเมื่อห่างเกินเท่าไร */
export const CART = { reach: 1.02, r: .34, slip: 1.5, slack: .1, turn: 3.2, /** ความเร็วเดินตอนรถเปล่ากับตอนเต็ม */ empty: .95, full: .6 };
/** เปลหาม: คนเจ็บอยู่หลังคนหามกี่เมตร */
export const LITTER = { back: 1.25, slip: 2, pace: .62, /** มีเพื่อนเดินประคองอยู่ข้าง ๆ */ pair: .9, near: 1.7, /** เวลาที่เหลือของคนเจ็บเดินช้าลง */ calm: .4 };
/** จักรยาน: แรงที่เสียต่อวินาทีเมื่อปั่นเต็มที่ คนซ้อนทำให้หนักขึ้น เหนื่อยจนหมดแรงปั่นได้แค่นี้ */
export const BIKE = { tire: 1.7, rest: 2.6, pillion: 1.35, weak: .42 };

export const isBike = (k: number): boolean => !!VEHS[k].pedal;
export const isCart = (k: number): boolean => !!VEHS[k].cart;
export const cartPace = (kg: number, cap: number): number => CART.empty - (CART.empty - CART.full) * Math.min(1, kg / cap);

export const WHEELS_OPS: OpsPart = {
  veh(me: Actor, v, seat, r) {
    const d = VEHS[v.k]; if (!d.box) return false; const ok = v.hp > 0, wrench = hasTool(me.inv, 'wrench'), scrap = me.inv.some(i => i.t === T('scrap'));
    if (d.pedal) { if (seat < 0) r.push(mkOp('seat', 'ขี่จักรยาน', 0, false, 'มีคนขี่และซ้อนเต็มแล้ว')); else r.push(mkOp('seat:' + seat, seat ? 'ซ้อนท้ายจักรยาน' : 'ขี่จักรยาน', .3, ok, 'จักรยานพัง ต้องซ่อมก่อน')); r.push(mkOp('cont', 'ดูตะกร้า')); }
    else { r.push(mkOp('push', 'เข็นรถเข็น', .3, ok, 'รถเข็นพัง ต้องซ่อมก่อน')); r.push(mkOp('cont', 'เปิดดูของในรถเข็น')); }
    if (v.hp < d.hp || v.flat) r.push(mkOp('wfix', v.flat ? 'ปะยาง' + d.n : `ซ่อม${d.n} (${Math.floor(v.hp / d.hp * 100)}%)`, 4, wrench && scrap, 'ต้องมีประแจกับเศษเหล็ก', 6));
    r.push(mkOp('wtake', `เก็บ${d.n}ใส่เป้`, 1.2, !v.seats.some(Boolean), 'มีคนขี่อยู่')); return true;
  },
};
/** ดันวงกลมออกจากรถคันอื่น ใช้ตอนรถเข็นไถลไปชน */
export function clearOf(w: World, vs: Iterable<{ id: number; k: number; x: number; z: number; a: number }>, skip: number, x: number, z: number, r: number): [number, number] { for (const q of vs) if (q.id !== skip) { const c = carPush(q, x, z, r); if (c) [x, z] = w.move(x, z, c[0] - x, c[1] - z, r); } return [x, z]; }
/** ของที่ลากหรือเข็นอยู่ไถลไปหาจุดที่ห่างจากคน reach เมตร (ลบ = ข้างหลัง) ไม่เกิน max เมตรต่อครั้ง ติดกำแพงก็หยุดตรงนั้น */
export function slide(w: World, x: number, z: number, px: number, pz: number, a: number, max: number, reach = CART.reach, r = CART.r): [number, number] {
  const dx = px + Math.sin(a) * reach - x, dz = pz + Math.cos(a) * reach - z, l = Math.hypot(dx, dz); if (l < 1e-3) return [x, z]; const m = Math.min(l, max) / l; return w.move(x, z, dx * m, dz * m, r);
}
