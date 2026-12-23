/** ของในระบบยึดย่าน: รังซอมบี้ เสาทางเข้า ด่านกั้นถนน และจุดพักของทีม (ต่อท้ายรายการเดิม ห้ามแทรก) */
import type { ObjDef } from './defs';
import type { Pack } from './packs';

const O = (id: string, n: string, w: number, d: number, h: number, solid: 0 | 1 | 2, m: number, x: Partial<ObjDef> = {}): ObjDef => ({ id, n, w, d, h, solid, m, o: 'free', ...x });
export const TURF: Pack = {
  objs: [
    O('nest', 'รังซอมบี้', 2, 2, 1.1, 1, .16), O('gpost', 'ทางเข้าย่าน', 1, 1, 1.9, 2, .07), O('gblk', 'แผงกั้นถนน', 1, 1, 1.15, 1, .03), O('ggrid', 'ตะแกรงกันซอมบี้', 1, 1, .1, 0, 0),
    O('restpt', 'จุดพักทีม', 2, 2, 2.2, 1, .34, { sleep: 1.05, hp: 500 }),
  ],
  builds: [
    { id: 'restpt', n: 'จุดพักทีม', d: 'ตั้งได้ในย่านที่ยึดคืนแล้ว ย่านละจุด นอนพักได้ และเลือกเกิดใหม่ที่นี่ได้', time: 8, need: [['bamboo', 4], ['rag', 6], ['rope', 1]], on: 'obj', out: 'restpt', xp: 16, cat: 'guard', ic: 'flag', one: true },
  ],
};
