/** โมเดลของกลุ่ม camp: SHAPES = ของในมือและไอคอน (จับที่จุดกำเนิด ปลายชี้ +y) PROPS = วัตถุที่วางในโลก (กึ่งกลางที่ 0,0 หน้า +z) */
import type { Props, Shapes } from '../packs3d';

export const CAMP_SHAPES: Shapes = {
  lifevest: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  tentkit: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  guitar: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
};
export const CAMP_PROPS: Props = {
  ptent: g => { g.box(0, 0, 0, .3, .3, .3, 0x888888); },
};
