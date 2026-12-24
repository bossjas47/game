/** โมเดลของกลุ่ม hunt: SHAPES = ของในมือและไอคอน (จับที่จุดกำเนิด ปลายชี้ +y) PROPS = วัตถุที่วางในโลก (กึ่งกลางที่ 0,0 หน้า +z) */
import type { Props, Shapes } from '../packs3d';

export const HUNT_SHAPES: Shapes = {
  crossbow: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  bolt: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  exting: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  tmap: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
};
export const HUNT_PROPS: Props = {};
