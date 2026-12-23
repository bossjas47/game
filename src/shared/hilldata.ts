/** เขาหิน เหมือง ถ้ำ และสนามบินเล็ก: วัตถุ แปลนอาคาร และของที่ค้นเจอ (วิธีอ่านแปลนอยู่ใน plans.ts) */
import type { ObjDef } from './defs';
import type { Pack } from './packs';

const O = (id: string, n: string, w: number, d: number, h: number, solid: 0 | 1 | 2, m: number, x: Partial<ObjDef> = {}): ObjDef => ({ id, n, w, d, h, solid, m, o: 'free', ...x });
void O;
export const HILLS: Pack = { objs: [], plans: {}, legend: {}, loot: {}, more: {}, place: {}, areas: {}, rank: {} };
