/** โมเดลของกลุ่ม wheels: SHAPES = ของในมือและไอคอน (จับที่จุดกำเนิด ปลายชี้ +y) PROPS = วัตถุที่วางในโลก (กึ่งกลางที่ 0,0 หน้า +z) */
import type { Props, Shapes } from '../packs3d';

export const WHEELS_SHAPES: Shapes = {
  bicycle: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  pushcart: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  stretcher: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
};
export const WHEELS_PROPS: Props = {};
