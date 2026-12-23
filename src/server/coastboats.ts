/** เรือทะเลแปดลำ เลขรถ 225–232: ท่าบ้านปากน้ำ ปากแม่น้ำ รีสอร์ต บริษัทประมง และเกาะละลำสองลำ ไม่มีใครติดเกาะถาวร
 *  วางครั้งเดียวต่อห้องเมื่อเขตชายทะเลเปิดแล้ว ลำที่พังหรือจมไม่กลับมาใหม่ */
import { shut } from '../shared/const';
import { VEHS } from '../shared/defs';
import { moor } from './boats';
import type { Game } from './game';

const R = Math.random, FIRST = 225;
/** ชื่อท่าในแผนที่ ชนิดเรือ และขยับจากหัวท่าไปทางไหน */
const AT: [string, 'oar' | 'motor', number, number][] = [
  ['สะพานปลาบ้านปากน้ำ', 'motor', 4, 14], ['สะพานปลาบ้านปากน้ำ', 'oar', -5, 20], ['ท่าน้ำปากแม่น้ำ', 'oar', 0, 3], ['ท่าเรือรีสอร์ต', 'motor', 4, 14],
  ['ท่าเรือบริษัทประมง', 'motor', 5, 16], ['ท่าเรือเกาะดง', 'motor', 4, -10], ['ท่าเรือประภาคาร', 'motor', 3, -8], ['สะพานเก่าเกาะร้าง', 'oar', 3, -5],
];
/** คืนจำนวนเรือทะเลที่มีอยู่ในห้อง 0 = เขตยังไม่เปิด */
export function seaBoats(g: Game): number {
  let n = 0; for (let i = 0; i < AT.length; i++) if (g.vehs.has(FIRST + i)) n++; if (n) return n;
  AT.forEach(([at, boat, dx, dz], i) => {
    const p = g.w.places.find(q => q.n === at), k = VEHS.findIndex(d => d.boat === boat), d = VEHS[k]; if (!p || k < 0 || shut(Math.floor(p.x), Math.floor(p.z))) return; const m = moor(g, { w: g.w }, k, p.x + dx, p.z + dz, 14, true); if (!m) return; const id = FIRST + i;
    g.vehs.set(id, { id, k, c: i, x: +m.x.toFixed(2), z: +m.z.toFixed(2), a: m.a, hp: d.hp, fuel: boat === 'motor' ? 10 + R() * 6 : 0, key: false, seats: d.seats.map(() => 0), fl: 0, bat: 0, flat: false, v: 0, steer: 0, budget: 0, noise: 0, smoke: 0 }); n++;
  }); return n;
}
