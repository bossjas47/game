/** โมเดลของกลุ่ม wheels: SHAPES = ของในมือและไอคอน (จับที่จุดกำเนิด ปลายชี้ +y) PROPS = วัตถุที่วางในโลก (กึ่งกลางที่ 0,0 หน้า +z) */
import { GLOW, Geo, M, shade } from '../geo';
import { LITE } from '../mats';
import type { Props, Shapes } from '../packs3d';

type P3 = [number, number, number];
const TAU = Math.PI * 2, RUB = 0x1e2023, STEEL = 0xb2b8bd, DARK = 0x2a2c30, WOOD = 0x9a7446, HIDE = 0x3b2a20;
/** สีจักรยานตามเลขสีของรถ */
export const BIKE_COLORS = [0x2f7f9a, 0xa83a30, 0x3f7f4a, 0x2e3136, 0xd2a236, 0xb9c0c4, 0x74477f, 0xc9708f];
/** ยางวงแหวน แกนตามแกน x */
function tyre(g: Geo, x: number, y: number, z: number, r: number, w: number, hub: number, spokes: number): void {
  const n = LITE.on ? 12 : 18; g.push().move(x, y, z).rotZ(Math.PI / 2); g.mat = M.plain; g.glow = 0; g.lathe(0, 0, 0, [[r - .032, w * .55, .55], [r - .036, 0, .5], [r - .032, -w * .55, .55], [r - .012, -w, .85], [r, 0, 1], [r - .012, w, .85], [r - .032, w * .55, .55]], RUB, n); g.mat = M.metal; g.glow = GLOW.gloss; g.lathe(0, 0, 0, [[r - .034, w * .7], [r - .05, 0, .75], [r - .034, -w * .7]], hub, n); g.pop();
  g.rod([x - .045, y, z], [x + .045, y, z], .02, hub, 6); for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU, s = i & 1 ? .03 : -.03; g.rod([x + s, y, z], [x, y + Math.cos(a) * (r - .04), z + Math.sin(a) * (r - .04)], .0035, hub, 3); }
}
/** บังโคลนโค้ง */
function fender(g: Geo, y: number, z: number, r: number, a0: number, a1: number, hex: number): void { const n = LITE.on ? 4 : 7, P = (a: number, x: number, k: number): P3 => [x, y + Math.cos(a) * k, z + Math.sin(a) * k]; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; for (const s of [-1, 1]) g.quad(P(a, 0, r + .012), P(b, 0, r + .012), P(b, s * .034, r - .004), P(a, s * .034, r - .004), hex, [1, 1, .8, .8], true); } }
/** กล่องเปิดฝา ผนังบาง */
function tray(g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, t: number, hex: number, flare = 0): void { g.box(x, y, z, w, t, d, shade(hex, .7)); const W = w / 2, D = d / 2, F = flare; for (const s of [-1, 1]) { g.quad([x + s * W, y, z - D], [x + s * W, y, z + D], [x + s * (W + F), y + h, z + D + F], [x + s * (W + F), y + h, z - D - F], hex, [.75, .75, 1, 1], true); g.quad([x - W, y, z + s * D], [x + W, y, z + s * D], [x + W + F, y + h, z + s * (D + F)], [x - W - F, y + h, z + s * (D + F)], hex, [.75, .75, 1, 1], true); } for (const s of [-1, 1]) { g.rod([x + s * (W + F), y + h, z - D - F], [x + s * (W + F), y + h, z + D + F], t * .7, shade(hex, 1.15), 4); g.rod([x - W - F, y + h, z + s * (D + F)], [x + W + F, y + h, z + s * (D + F)], t * .7, shade(hex, 1.15), 4); } }
const sack = (g: Geo, x: number, y: number, z: number, r: number, hex: number, k = .62): void => { g.mat = M.fabric; g.glow = 0; g.ball(x, y + r * k, z, r, hex, k, 8, 5, .7); };

/** จักรยานแม่บ้าน ล้อหน้าอยู่ +z ride = มีคนขี่ (ขาจานวาดแยก ขาตั้งยกขึ้น) load = มีของในตะกร้า */
export function bike(g: Geo, color: number, o: { ride?: boolean; load?: boolean; wreck?: boolean } = {}): Geo {
  const c = o.wreck ? 0x6a4a36 : color, hub = o.wreck ? 0x5a5048 : STEEL, R = .335, Z = .53, tube = (a: P3, b: P3, r = .015, h = c): void => { g.rod(a, b, r, h, LITE.on ? 4 : 6); };
  tyre(g, 0, R, -Z, R, .021, hub, 10); if (o.wreck) { g.push().move(.03, 0, Z).rotY(.4).rotZ(.12); tyre(g, 0, R, 0, R, .021, hub, 7); g.pop(); } else tyre(g, 0, R, Z, R, .021, hub, 10);
  g.mat = o.wreck ? M.rust : M.metal; g.glow = o.wreck ? 0 : GLOW.gloss;
  tube([0, .7, .4], [0, .94, .325], .02); /* คอ */ tube([0, .72, .39], [0, .4, .1], .018); tube([0, .4, .1], [0, .285, -.06], .018); /* ท่อล่างโค้ง */ tube([0, .8, .365], [0, .52, .08], .013); tube([0, .52, .08], [0, .5, -.13], .013); tube([0, .285, -.06], [0, .78, -.235], .016); /* ท่อนั่ง */
  for (const s of [-1, 1]) { tube([s * .02, .285, -.07], [s * .055, R, -Z], .01); tube([s * .018, .66, -.195], [s * .055, R, -Z], .008); tube([s * .035, .71, .4], [s * .045, R, Z], .011); }
  tube([0, .78, -.235], [0, .87, -.265], .012, hub); tube([0, .94, .325], [0, 1.03, .3], .012, hub);
  for (const s of [-1, 1]) { tube([0, 1.03, .3], [s * .15, 1.06, .32], .011, hub); tube([s * .15, 1.06, .32], [s * .26, 1.04, .17], .011, hub); g.mat = M.plain; g.glow = 0; tube([s * .255, 1.042, .18], [s * .285, 1.032, .06], .017, DARK); g.mat = o.wreck ? M.rust : M.metal; g.glow = o.wreck ? 0 : GLOW.gloss; tube([s * .245, 1.02, .21], [s * .29, 1.0, .1], .005, hub); }
  fender(g, R, -Z, R + .022, -2.1, .45, c); fender(g, R, Z, R + .022, -1.35, .9, c);
  /* ที่ครอบโซ่ ตะแกรงท้าย */ g.box(.062, .275, -.28, .012, .075, .5, shade(c, .8)); for (const s of [-1, 0, 1]) tube([s * .06, .715, -.34], [s * .06, .715, -.85], .007, hub); for (const z of [-.36, -.6, -.84]) tube([-.07, .713, z], [.07, .713, z], .007, hub); for (const s of [-1, 1]) tube([s * .062, .712, -.74], [s * .055, R, -Z], .006, hub);
  /* อาน */ g.mat = M.fabric; g.glow = 0; g.push().move(0, .885, -.32).scale(1, .32, .8); g.ball(0, 0, 0, .105, HIDE, 1, 9, 5, .7); g.pop(); g.push().move(0, .888, -.235).scale(.46, .3, 1.35); g.ball(0, 0, 0, .1, HIDE, 1, 8, 5, .7); g.pop();
  /* ตะกร้าหน้า ไฟ ทับทิม */ g.mat = M.plain; tray(g, 0, .72, .565, .27, .215, .2, .01, o.wreck ? 0x4f463c : 0x8f959a, .035); g.mat = M.metal; g.cyl(0, .6, .5, .034, .05, hub, 8, .04); g.mat = M.plain; g.push().move(0, .635, .53).rotX(Math.PI / 2); g.cyl(0, 0, 0, .036, .035, 0xf0ead2, 8, .036); g.pop(); g.box(0, .625, -.87, .05, .035, .015, 0xb0261e);
  if (o.load) { sack(g, -.02, .735, .56, .14, 0x7d7f58, .95); g.mat = M.plain; g.box(.07, .78, .6, .1, .2, .09, 0xc2a36a); }
  g.mat = M.metal; if (!o.ride) { cranks(g, 0, .285, -.06); tube([.03, .3, -.2], [.16, .012, -.24], .009, hub); }
  return g;
}
/** ขาจานกับบันได จุดหมุนที่ (x,y,z) */
export function cranks(g: Geo, x: number, y: number, z: number): Geo { g.mat = M.metal; g.glow = 0; g.push().move(x, y, z).rotZ(Math.PI / 2); g.cyl(0, -.075, 0, .085, .006, STEEL, LITE.on ? 8 : 12, .085, { bottom: true }); g.pop(); for (const s of [-1, 1]) { g.rod([x + s * .02, y, z], [x + s * .085, y, z], .014, STEEL, 5); g.rod([x + s * .085, y, z], [x + s * .09, y + s * .165, z], .01, STEEL, 4); g.mat = M.plain; g.box(x + s * .135, y + s * .165 - .012, z, .09, .024, .07, DARK); g.mat = M.metal; } return g; }
/** รถเข็นสองล้อ คนเข็นอยู่ -z load 0–3 = ของในรถ */
export function cart(g: Geo, load = 0, wreck = false): Geo {
  const w = .6, L = .92, y = .44, h = .27, wood = wreck ? 0x5f4d3a : WOOD, iron = wreck ? 0x5d4436 : 0x59623f, bar = (a: P3, b: P3, r = .016): void => { g.rod(a, b, r, iron, LITE.on ? 4 : 6); };
  for (const s of [-1, 1]) if (!(wreck && s > 0)) tyre(g, s * .345, .25, .1, .25, .026, wreck ? 0x54463c : 0x8c9296, 6); g.mat = wreck ? M.rust : M.metal; g.glow = 0; bar([-.345, .25, .1], [.345, .25, .1], .014); for (const s of [-1, 1]) { bar([s * .22, .25, .1], [s * .22, y, .1], .014); bar([s * .25, y - .01, .52], [s * .25, y - .01, -.42]); bar([s * .25, y - .01, -.42], [s * .25, .93, -.7]); bar([s * .25, y - .01, -.34], [s * .27, .02, -.4]); g.mat = M.plain; g.rod([s * .25, .9, -.684], [s * .25, .965, -.72], .023, DARK, 6); g.mat = wreck ? M.rust : M.metal; } bar([-.25, .91, -.69], [.25, .91, -.69], .012); bar([-.26, .12, -.38], [.26, .12, -.38], .01);
  g.mat = M.plank; tray(g, 0, y, .06, w, h, L, .022, wood, .03); g.mat = M.wood; for (const s of [-1, 1]) for (const z of [-.36, .06, .48]) g.box(s * (w / 2 + .03), y + .02, z, .025, h, .05, shade(wood, .75));
  if (load > 0) { g.mat = M.wood; g.box(-.12, y + .03, .3, .3, .24, .3, 0xb68a55); g.mat = M.plain; g.box(.17, y + .03, .32, .17, .3, .24, 0x4a7a4f); }
  if (load > 1) { sack(g, -.1, y + .02, -.12, .19, 0xb9ab86, .8); g.mat = M.plain; g.box(.17, y + .03, -.1, .2, .26, .3, 0xa9503a); }
  if (load > 2) { sack(g, .02, y + .27, .1, .22, 0x74795a, .7); g.mat = M.wood; g.box(-.05, y + .27, .36, .34, .2, .24, 0xc29a62); g.mat = M.fabric; g.rod([-.32, y + h, -.1], [0, y + .6, .1], .008, 0xd8c79a, 4); g.rod([0, y + .6, .1], [.32, y + h, .3], .008, 0xd8c79a, 4); }
  return g;
}
/** เปลที่กำลังหาม: คนเจ็บอยู่ที่ 0,0 คนหามอยู่ +z ปลายท้ายลากพื้น */
export function litter(g: Geo): Geo {
  const F: P3 = [.27, .84, 1.12], B: P3 = [.27, .05, -.9], at = (t: number, x: number, dy = 0): P3 => [x, B[1] + (F[1] - B[1]) * t + dy, B[2] + (F[2] - B[2]) * t]; g.mat = M.wood; for (const s of [-1, 1]) { g.rod(at(-.02, s * .27), at(1.03, s * .27), .021, WOOD, 6); g.mat = M.fabric; g.rod(at(.93, s * .27), at(1.03, s * .27), .026, 0x4d4a3a, 6); g.mat = M.wood; } g.rod(at(.1, -.27), at(.1, .27), .016, shade(WOOD, .8), 5); g.rod(at(.88, -.27), at(.88, .27), .016, shade(WOOD, .8), 5);
  g.mat = M.fabric; const n = 7; for (let i = 0; i < n; i++) { const a = .08 + .8 * i / n, b = .08 + .8 * (i + 1) / n; for (const s of [-1, 1]) g.quad(at(a, s * .27, .012), at(b, s * .27, .012), at(b, 0, -.055), at(a, 0, -.055), i % 2 ? 0x8a8d63 : 0x858860, [1, 1, .75, .75], true); } g.rod(at(-.02, -.27, -.03), at(-.02, .27, -.03), .03, RUB, 6); return g;
}
export const WHEELS_SHAPES: Shapes = {
  bicycle: (g, a) => { g.push().rotY(1.05).move(0, -.5, 0); bike(g, a); g.pop(); },
  pushcart: g => { g.push().rotY(.5).move(0, -.5, 0); cart(g); g.pop(); },
  stretcher: (g, a, b) => { g.mat = M.wood; for (const s of [-1, 1]) g.rod([s * .05, -.55, 0], [s * .05, .75, 0], .02, b, 6); g.mat = M.fabric; g.push().move(0, -.4, 0); g.cyl(0, 0, 0, .085, 1, a, 10, .085, { bottom: true }); g.pop(); for (const y of [-.2, .3]) { g.mat = M.plain; g.cyl(0, y, 0, .092, .03, HIDE, 10, .092); } },
};
export const WHEELS_PROPS: Props = {};
