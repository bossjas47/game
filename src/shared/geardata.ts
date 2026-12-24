/** ไอเทมใช้งาน 16 อย่าง: ของแต่ละชิ้นเปิดวิธีเล่นใหม่หนึ่งแบบ (ต่อท้ายรายการเดิม ออกใช้แล้วห้ามแทรกหรือสลับ) */
import { BLAST } from './gear/blastdata';
import { CAMP } from './gear/campdata';
import { SCOUT } from './gear/scoutdata';
import { WHEELS } from './gear/wheelsdata';
import type { Pack } from './packs';

const G = [WHEELS, CAMP, SCOUT, BLAST];
/** ตารางของที่ค้นเจอของทั้งสี่กลุ่มเติมเข้าตารางเดียวกันได้ ต้องต่อกัน ไม่ใช่ทับกัน */
const more: NonNullable<Pack['more']> = {}; for (const p of G) for (const k in p.more) (more[k] ??= []).push(...p.more[k]);
export const GEAR: Pack = { items: G.flatMap(p => p.items ?? []), objs: G.flatMap(p => p.objs ?? []), recipes: G.flatMap(p => p.recipes ?? []), builds: G.flatMap(p => p.builds ?? []), loot: Object.assign({}, ...G.map(p => p.loot ?? {})), more };
