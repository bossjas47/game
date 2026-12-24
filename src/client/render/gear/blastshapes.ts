/** โมเดลของกลุ่ม blast: SHAPES = ของในมือและไอคอน (จับที่จุดกำเนิด ปลายชี้ +y) PROPS = วัตถุที่วางในโลก (กึ่งกลางที่ 0,0 หน้า +z) */
import type { Props, Shapes } from '../packs3d';

export const BLAST_SHAPES: Shapes = {
  alarmclk: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  cutter: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  dynamite: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
};
export const BLAST_PROPS: Props = {
  aclock: g => { g.box(0, 0, 0, .3, .3, .3, 0x888888); },
};
