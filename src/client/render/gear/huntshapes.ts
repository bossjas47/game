/** โมเดลของกลุ่ม hunt: SHAPES = ของในมือและไอคอน (จับที่จุดกำเนิด ปลายชี้ +y) PROPS = วัตถุที่วางในโลก (กึ่งกลางที่ 0,0 หน้า +z) */
import { M, shade, type Geo } from '../geo';
import type { Props, Shapes } from '../packs3d';

const PI = Math.PI, SHAFT = 0xb08d58, FLETCH = 0xc03a2a, STEEL = 0x9aa2a8, CORD = 0xe6dcc2;
type V3 = [number, number, number];

/** ลูกหน้าไม้หนึ่งดอก โคนอยู่ที่จุดกำเนิด หัวชี้ +y ยาว .37 เมตร */
export function boltGeo(g: Geo, k = 1): void {
  g.mat = M.wood; g.cyl(0, 0, 0, .0066 * k, .325, SHAFT, 5, .006 * k); g.mat = M.metal; g.lathe(0, .318, 0, [[.0072 * k, 0], [.0105 * k, .014], [.0005, .058]], STEEL, 6);
  g.mat = M.fabric; for (let i = 0; i < 3; i++) { const t = i * PI * 2 / 3 + PI / 2, c = Math.cos(t), s = Math.sin(t), p = (r: number, y: number): V3 => [c * r * k, y, s * r * k]; g.quad(p(.005, .012), p(.03, .004), p(.026, .06), p(.005, .096), i ? FLETCH : 0xe8dcc0, [1, 1, 1, 1], true); } g.mat = M.wood; g.cyl(0, -.006, 0, .0085 * k, .014, shade(SHAFT, .6), 5);
}
/** หน้าไม้: k = ขึ้นสายไปแล้วเท่าไร 0–1 bolt = มีลูกวางอยู่บนราง cord = ความหนาของสาย */
export function bowGeo(g: Geo, a: number, b: number, k = 0, bolt = false, cord = .0046): void {
  const tx = .315 - .05 * k, ty = .405 - .075 * k, sy = ty + (.135 - ty) * k, z = .031;
  // ราง ร่องวางลูก และพานท้ายแบบไม้ชิ้นเดียว
  g.mat = M.wood; g.box(0, -.07, 0, .038, .59, .046, a, { lo: .92, bottom: true, tx: .82 }); g.box(0, .15, .0232, .012, .35, .002, shade(a, .5), { lo: 1 }); g.push().move(0, -.055, .002).rotX(PI + .16).box(0, 0, -.006, .036, .3, .048, shade(a, .94), { tz: 1.85, lo: 1 }).pop(); g.push().move(0, .02, -.02).rotX(PI - .5).box(0, 0, 0, .028, .1, .034, shade(a, .86), { lo: 1 }).pop();
  // คันธนูโค้งสองข้าง ปลายงอเข้าหาคนยิงเมื่อขึ้นสาย
  for (const s of [-1, 1]) { const P: V3[] = [[0, .478, .012], [s * .11, .472 - .006 * k, .014], [s * .215, .448 - .035 * k, .019], [s * tx, ty, .026]], r = [.019, .016, .0125, .008]; for (let i = 0; i < 3; i++) g.rod(P[i], P[i + 1], r[i], shade(0xc8a262, 1 - i * .06), 6, r[i + 1]); }
  g.mat = M.fabric; g.box(0, .452, .001, .05, .05, .062, 0x8a6a3c, { lo: 1, bottom: true }); for (const y of [.458, .474, .49]) g.box(0, y, .001, .053, .006, .065, 0xcbb07a, { lo: 1, bottom: true });
  g.mat = M.plain; for (const s of [-1, 1]) { g.rod([s * tx, ty, .028], [0, sy, z], cord, CORD, 4); g.rod([s * tx, ty - .012, .026], [s * tx, ty + .014, .026], .0095, CORD, 5); }
  // ลิ้นล็อกสาย ไกปืน และห่วงเหยียบด้านหน้า
  g.mat = M.metal; g.box(0, .108, .023, .026, .034, .012, b, { lo: 1 }); g.push().move(0, .055, -.022).rotX(-.35).box(0, 0, -.022, .009, .014, .046, b, { lo: 1, bottom: true }).pop(); for (const s of [-1, 1]) g.rod([s * .02, .505, 0], [s * .042, .585, 0], .0055, b, 4); g.rod([-.042, .585, 0], [.042, .585, 0], .0055, b, 4);
  if (bolt) { g.push().move(0, .142, z + .004); boltGeo(g, 1.15); g.pop(); }
}

/** ถังดับเพลิง: ก้นถังที่ y=0 มือจับที่ TANK_H หน้าถังอยู่ +z jet = ยกสายขึ้นมา ปากพ่นชี้ไปข้างหน้า */
export const TANK_H = .475;
export function tankGeo(g: Geo, a: number, b: number, jet = false): void {
  g.mat = M.plain; g.lathe(0, 0, 0, [[.058, 0], [.066, .012], [.068, .3], [.062, .335], [.045, .362], [.024, .376], [.02, .378]], a, 14); g.cyl(0, -.004, 0, .0695, .026, b, 14); g.cyl(0, .15, 0, .0688, .1, 0xe9e4d2, 14); g.box(0, .165, .0688, .05, .07, .002, shade(a, .8), { lo: 1 }); g.box(0, .19, .0702, .034, .012, .002, 0xf4f0e2, { lo: 1 });
  g.mat = M.metal; g.cyl(0, .376, 0, .019, .036, 0xb8953f, 8); g.rod([.012, .395, .0], [.03, .395, .022], .014, 0xc8ccd0, 8); g.mat = M.plain; g.push().move(0, .418, -.022).rotX(.1).box(0, 0, .04, .019, .012, .12, b, { lo: 1, bottom: true }).pop(); g.push().move(0, .452, -.03).rotX(-.24).box(0, 0, .045, .017, .01, .125, shade(b, 1.5), { lo: 1, bottom: true }).pop(); g.box(0, .412, -.026, .016, .05, .014, b, { lo: 1 });
  const H = shade(b, .8), P: V3[] = jet ? [[.0, .395, .018], [.034, .43, .09], [.026, .425, .19], [.0, .405, .27]] : [[.0, .395, .018], [.05, .385, .05], [.082, .3, .035], [.084, .19, .02], [.08, .13, .016]]; for (let i = 0; i + 1 < P.length; i++) g.rod(P[i], P[i + 1], .0095, H, 6);
  if (jet) g.rod([.0, .405, .265], [-.012, .398, .37], .013, H, 8, .026); else { g.rod([.08, .14, .016], [.078, .03, .014], .012, H, 8, .024); g.box(.07, .1, .016, .03, .016, .02, 0x2a2c2e, { lo: 1, bottom: true }); }
}

/** ลายแทง: แผ่นหนังเก่าคลี่ไว้ ปลายสองข้างยังม้วนอยู่ มีเส้นประไปหากากบาทแดง */
export function mapGeo(g: Geo, a: number, b: number): void {
  const W = .17, D = .118, H = (x: number): number => .012 + .05 * (x / W) ** 2, n = 6; g.push().rotX(.3).move(0, .02, 0); g.mat = M.fabric; for (let i = 0; i < n; i++) { const x0 = -W + 2 * W * i / n, x1 = -W + 2 * W * (i + 1) / n, k = shade(a, 1 - (i % 2) * .05); g.quad([x0, H(x0), D], [x1, H(x1), D], [x1, H(x1), -D], [x0, H(x0), -D], k, [1, 1, .9, .9], true); }
  g.mat = M.plain; for (const s of [-1, 1]) { g.rod([s * (W + .012), H(W) + .016, D + .006], [s * (W + .012), H(W) + .016, -D - .006], .024, shade(a, .84), 9); for (const z of [D + .0065, -D - .0065]) g.rod([s * (W + .012), H(W) + .016, z], [s * (W + .012), H(W) + .016, z + Math.sign(z) * .001], .013, shade(a, .5), 8); }
  const dot = (x: number, z: number, w: number, d: number, r: number, c: number): void => { g.push().move(x, H(x) + .0022, z).rotZ(.6 * x / W).rotY(r).box(0, 0, 0, w, .0014, d, c, { lo: 1 }).pop(); };
  for (const [x, z, r] of [[-.125, .075, .5], [-.092, .052, .7], [-.062, .024, .95], [-.03, .002, .55], [.006, -.012, .2]]) dot(x, z, .022, .0085, r, b); for (const s of [-1, 1]) dot(.068, -.03, .075, .016, s * .78, 0xb0281c);
  for (const [x, z] of [[-.11, -.05], [-.085, -.068], [-.06, -.045]]) { dot(x, z, .026, .005, .95, shade(a, .42)); dot(x + .017, z, .026, .005, -.95, shade(a, .42)); } for (const [x, z, r] of [[.02, .082, .3], [.056, .07, .12], [.093, .072, -.25], [.125, .058, -.5]]) dot(x, z, .036, .007, r, 0x54808c); g.pop();
}
/** จุดขุดในโลก: กองดินที่เพิ่งกลบ ไม้ไขว้ทาสีแดง และหลักผูกผ้าให้เห็นแต่ไกล */
export function spotGeo(g: Geo): void {
  const E = 0x5c4630; g.mat = M.soil; g.push().scale(1, 1, .86).rotY(.4).lathe(0, 0, 0, [[.74, .003], [.7, .05], [.54, .12], [.34, .165], [.13, .185], [0, .188]], E, 11).pop(); g.push().move(.3, 0, .34).scale(1, 1, .8).lathe(0, 0, 0, [[.42, .003], [.38, .04], [.22, .095], [0, .115]], shade(E, .9), 9).pop(); g.push().move(-.38, 0, -.24).lathe(0, 0, 0, [[.36, .003], [.3, .05], [.14, .1], [0, .112]], shade(E, 1.08), 8).pop();
  for (let i = 0; i < 11; i++) { const t = i / 11 * 6.283 + (i % 3) * .22, r = .68 + (i % 4) * .085, k = .05 + (i % 3) * .03; g.push().move(Math.sin(t) * r, -.005, Math.cos(t) * r * .9).rotY(t * 3).box(0, 0, 0, k * 1.25, k * .75, k, shade(E, .8 + (i % 4) * .11), { lo: .85, tx: .66, tz: .66 }).pop(); }
  g.mat = M.plank; for (const s of [-1, 1]) { g.push().move(.02, .176 + (s > 0 ? .032 : 0), 0).rotY(s * .8 + .06).rotZ(s * .06); g.box(0, 0, 0, .98, .03, .115, s > 0 ? 0x97301f : 0x8c2c1e, { lo: .85, bottom: true }); for (const e of [-1, 1]) g.box(e * .478, .001, 0, .045, .03, .117, 0x9a8160, { lo: .85, bottom: true }); g.pop(); }
  g.mat = M.metal; g.cyl(.02, .236, 0, .016, .008, 0x6c6a64, 6); g.mat = M.wood; g.push().move(-.44, 0, -.46).rotZ(.07); g.box(0, 0, 0, .045, 1.08, .045, 0x8a6a44, { lo: .8 }); g.mat = M.fabric; g.sway = .35; g.quad([.024, .82, 0], [.38, .76, .05], [.34, 1, .02], [.024, 1.04, 0], 0xcf4a30, [1, .86, .9, 1], true); g.sway = 0; g.pop();
}

export const HUNT_SHAPES: Shapes = {
  // ในมือใช้รูปใน hunt3d แทน รูปนี้พลิกให้คันธนูแผ่ออก วางบนพื้นแล้วนอนแบน และเห็นเป็นหน้าไม้ในช่องกระเป๋า
  crossbow: (g, a, b) => { g.push().rotY(-PI / 2 + .3); bowGeo(g, a, b, 1, false, .0125); g.pop(); },
  // ปักเฉียงอยู่กับพื้น เห็นหางแดงได้ไกล
  bolt: g => { g.push().move(.05, .335, -.03).rotZ(PI - .3).rotX(.22); boltGeo(g, 1.35); g.pop(); },
  exting: (g, a, b) => tankGeo(g, a, b),
  tmap: (g, a, b) => mapGeo(g, a, b),
};
export const HUNT_PROPS: Props = {};
