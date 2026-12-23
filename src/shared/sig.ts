/** ลายนิ้วมือของข้อมูลเกม หน้าเว็บกับเซิร์ฟเวอร์ต้องตรงกัน ไม่งั้นหน้าเก่าที่ยังเปิดค้างอยู่จะไม่รู้จักของใหม่แล้วปุ่มพังทั้งหน้า */
import { OBJS } from './defs';
import { ITEMS } from './items';
import { BUILDS, PROFS, RECIPES } from './recipes';
import { hashStr } from './rng';
import { ZKINDS } from './zombies';

/** เพิ่มเลขนี้เมื่อรูปแบบข้อความเปลี่ยนจนหน้ารุ่นเก่าอ่านไม่ได้ */
const NET = 12;
export const SIG = hashStr(NET + '|' + [ITEMS, OBJS, ZKINDS, RECIPES, BUILDS, PROFS].map(l => (l as readonly { id: string }[]).map(d => d.id).join()).join('|'));
