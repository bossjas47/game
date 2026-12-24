/** โมเดลของกลุ่ม blast: SHAPES = ของในมือและไอคอน (จับที่จุดกำเนิด ปลายชี้ +y) PROPS = วัตถุที่วางในโลก (กึ่งกลางที่ 0,0 หน้า +z) */
import { GLOW, M, shade, type Geo } from '../geo';
import type { Props, Shapes } from '../packs3d';

const PI = Math.PI;
/** นาฬิกาปลุกกระดิ่งคู่ ฐานที่ y = 0 หน้าปัดหัน +z สูง .19 a = สีตัวเรือน b = สีหน้าปัด */
export function clockBody(g: Geo, a: number, b: number): void {
  const Y = .078, brass = 0xd2a64a, dark = 0x23262a; g.mat = M.metal; for (const s of [-1, 1]) g.rod([s * .052, 0, .004], [s * .034, .032, 0], .007, brass, 5);
  g.mat = M.plain; g.glow = GLOW.gloss; g.push().move(0, Y, -.024).rotX(PI / 2); g.cyl(0, 0, 0, .06, .044, a, 18, .062, { lo: 1, bottom: true }); g.pop(); g.glow = GLOW.none;
  g.mat = M.metal; g.push().move(0, Y, .02).rotX(PI / 2); g.cyl(0, 0, 0, .062, .006, brass, 18, .057, { lo: 1 }); g.pop(); g.mat = M.plain; g.push().move(0, Y, .0255).rotX(PI / 2); g.cyl(0, 0, 0, .052, .002, b, 18, .052, { lo: 1 }); g.pop();
  for (let i = 0; i < 12; i++) { const t = i / 12 * PI * 2, big = i % 3 === 0; g.push().move(Math.sin(t) * .043, Y + Math.cos(t) * .043, .0285).rotZ(-t).box(0, big ? -.006 : -.003, 0, big ? .006 : .003, big ? .012 : .007, .001, dark, { lo: 1 }).pop(); }
  g.push().move(0, Y, .0295).rotZ(.95).box(0, 0, 0, .0065, .026, .001, dark, { lo: 1 }).pop(); g.push().move(0, Y, .0302).rotZ(-.95).box(0, 0, 0, .0045, .037, .001, dark, { lo: 1 }).pop(); g.push().move(0, Y, .031).rotZ(-2.5).box(0, 0, 0, .002, .038, .001, 0xc03228, { lo: 1 }).pop();
  g.mat = M.metal; for (const s of [-1, 1]) g.push().move(s * .034, Y + .052, 0).rotZ(-s * .52).lathe(0, 0, 0, [[.031, 0, .8], [.029, .011], [.02, .021], [.006, .026], [.001, .0265]], brass, 12).cyl(0, .025, 0, .0045, .008, shade(brass, .75), 6).pop();
  g.rod([0, Y + .058, 0], [0, Y + .087, 0], .0032, dark, 4); g.box(0, Y + .082, 0, .022, .009, .009, 0x8a8f94); g.rod([-.026, Y + .087, 0], [0, Y + .112, 0], .004, dark, 5); g.rod([0, Y + .112, 0], [.026, Y + .087, 0], .004, dark, 5);
  g.push().move(0, Y, -.027).rotX(-PI / 2).cyl(0, 0, 0, .012, .008, brass, 8).pop();
}
export const BLAST_SHAPES: Shapes = {
  alarmclk: (g, a, b) => { g.push().move(0, -.075, 0); clockBody(g, a, b); g.pop(); },
  cutter: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
  dynamite: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); },
};
/** นาฬิกาที่วางอยู่วาดใน blast3d.ts เพราะต้องสั่นตอนดัง */
export const BLAST_PROPS: Props = { aclock: () => undefined };
