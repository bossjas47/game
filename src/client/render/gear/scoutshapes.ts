/** โมเดลของกลุ่ม scout: SHAPES = ของในมือและไอคอน (จับที่จุดกำเนิด ปลายชี้ +y) PROPS = วัตถุที่วางในโลก (กึ่งกลางที่ 0,0 หน้า +z) */
import type { Props, Shapes } from '../packs3d';

export const SCOUT_SHAPES: Shapes = {
  binocs: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  drone: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  nvg: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  zcloak: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
};
export const SCOUT_PROPS: Props = {};
