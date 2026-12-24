/** โมเดลของกลุ่ม blast: SHAPES = ของในมือและไอคอน (จับที่จุดกำเนิด ปลายชี้ +y) PROPS = วัตถุที่วางในโลก (กึ่งกลางที่ 0,0 หน้า +z) */
import { E, ES } from '../../../shared/const';
import { hash, hash01 } from '../../../shared/rng';
import { inMap, idx, type World } from '../../../shared/world';
import { GLOW, M, mixHex, shade, type Geo } from '../geo';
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
/** ปลายชนวนของมัดแท่งระเบิด (เมตร จากจุดกำเนิดไปทาง +y) */
export const WICK = .205;
/** มัดแท่งแดงสามแท่งคาดเทปดำ ชนวนโผล่ด้านบน กึ่งกลางที่จุดกำเนิด a = สีกระดาษห่อ b = สีฝาหัวท้าย */
export function bundle(g: Geo, a: number, b: number): void {
  for (let i = 0; i < 3; i++) { const t = i / 3 * PI * 2 + .5, x = Math.sin(t) * .0265, z = Math.cos(t) * .0265, c = shade(a, .92 + i * .08); g.mat = M.plain; g.cyl(x, -.105, z, .024, .21, c, 12, .024, { lo: .86, bottom: true }); g.cyl(x, .105, z, .0205, .006, b, 12, .018); g.push().move(x, -.105, z).rotX(PI).cyl(0, 0, 0, .0205, .006, b, 12, .018).pop(); for (const y of [-.09, .083]) g.cyl(x, y, z, .0246, .005, shade(b, .9), 12, .0246, { cap: false }); }
  g.mat = M.fabric; for (const y of [-.062, .036]) g.cyl(0, y, 0, .0535, .026, 0x24262a, 14, .0535, { lo: .9, bottom: true }); g.mat = M.plain; for (const y of [-.062, .036]) g.box(.034, y, .036, .03, .026, .012, 0x34373c);
  const wick = 0xcbb98c; g.mat = M.fabric; const P: [number, number, number][] = [[0, .1, 0], [.004, .135, .004], [.017, .162, .002], [.02, .186, -.007], [.008, WICK, -.012]]; for (let i = 1; i < P.length; i++) g.rod(P[i - 1], P[i], .0055, i === 4 ? 0x3a3128 : wick, 5);
}
export const BLAST_SHAPES: Shapes = {
  alarmclk: (g, a, b) => { g.push().move(0, -.075, 0); clockBody(g, a, b); g.pop(); },
  /** คีมตัดเหล็กด้ามยาว ด้ามซ้ายพาดผ่านมือ */
  cutter: (g, a, b) => {
    const P = .05, Y = .2; for (const [s, x0, x1] of [[-1, P - .012, -.022], [1, P + .012, .132]]) { g.mat = M.metal; g.rod([x0, Y, s * .006], [x1, -.16, s * .006], .0095, b, 6); g.mat = M.fabric; g.rod([x0 + (x1 - x0) * .5, Y - .18, s * .006], [x1, -.165, s * .006], .0165, a, 8); }
    g.mat = M.metal; for (const s of [-1, 1]) { g.push().move(P, Y - .02, s * .016).box(0, 0, 0, .062, .062, .008, shade(b, .8), { bottom: true }).pop(); for (const y of [.004, .038]) g.ball(P, Y - .004 + y, s * .022, .009, 0xd8dcde, 2, 6); }
    for (const s of [-1, 1]) { g.push().move(P + s * .016, Y + .035, 0).rotZ(s * .2); g.box(0, 0, 0, .03, .05, .026, shade(b, .62), { lo: 1 }); g.box(-s * .004, .05, 0, .02, .035, .02, 0xc4cace, { lo: 1 }); g.pop(); }
  },
  dynamite: (g, a, b) => bundle(g, a, b),
};
/** นาฬิกาที่วางอยู่วาดใน blast3d.ts เพราะต้องสั่นตอนดัง */
export const BLAST_PROPS: Props = { aclock: () => undefined };

// ───────── ช่องที่ตัดหรือระเบิด ─────────
const WIRE = 0x9aa3a6, POST = 0x8a9296;
/** ตาข่ายขาด: ขอบบนยังโยงอยู่ สองข้างถูกแหวกพับออกเป็นม่าน */
function flaps(g: Geo, h: number): void {
  const d = h & 1 ? 1 : -1, a = .3 + hash01(h) * .14, b = .24 + hash01(h * 3) * .14, top = 1.46; g.cut = 0; g.mat = M.metal; for (const x of [0, 1]) g.rod([x, 0, 0], [x, 1.95, 0], .028, POST, 5); g.rod([0, 1.9, 0], [1, 1.9, 0], .02, POST, 4);
  g.mat = M.mesh; const q = (p: [number, number, number][], k = 1): void => { g.quad(p[0], p[1], p[2], p[3], shade(WIRE, k), [1, 1, 1, 1], true); }; q([[0, top, 0], [1, top, 0], [1, 1.9, 0], [0, 1.9, 0]]); q([[0, .05, 0], [.09, .05, 0], [.09, top, 0], [0, top, 0]]); q([[.91, .05, 0], [1, .05, 0], [1, top, 0], [.91, top, 0]]);
  q([[.09, .05, 0], [.09 + a * .55, .04, a * d], [.09 + a * .2, top * .8, a * .62 * d], [.09, top, 0]], 1.12); q([[.09 + a * .55, .04, a * d], [.09 + a * .3, .04, a * 1.5 * d], [.09 + a * .1, top * .62, a * .95 * d], [.09 + a * .2, top * .8, a * .62 * d]], 1.2);
  q([[.91, .05, 0], [.91, top, 0], [.91 - b * .2, top * .78, -b * .7 * d], [.91 - b * .5, .04, -b * 1.1 * d]], 1.12); q([[.3, top, 0], [.7, top, 0], [.64, top - .24, .07 * d], [.4, top - .17, .09 * d]], 1.15);
}
/** กำแพงแหว่ง: ขอบสองข้างหยักเป็นฟันปลา ตอปูนที่พื้น และเศษอิฐกระจาย c = สีปูน hi = ความสูงของกำแพงที่เหลือข้าง ๆ (0 = ไม่มี) */
function rubble(g: Geo, h: number, c: number, l: number, r: number): void {
  const N = (k: number): number => hash01(h * 7 + k * 13), brick = 0xa85a40, one = (x: number, y: number, z: number, w: number, t: number, d: number, k: number): void => { g.mat = k % 3 ? M.concrete : M.brick; g.push().move(x, y, z).rotY(N(k) * 3).rotZ((N(k + 40) - .5) * .7).box(0, 0, 0, w, t, d, k % 3 ? mixHex(c, 0x6a665e, N(k + 80) * .5) : brick, { bottom: true }).pop(); }; g.cut = 0;
  for (const [s, H] of [[0, l], [1, r]]) if (H) for (let i = 0; i < 6; i++) { const y = i / 6 * H, w = .05 + N(i + s * 9) * .13 * (1 - i / 9) + (i ? 0 : .08); g.mat = i & 1 ? M.brick : M.concrete; g.cut = y > .5 ? 255 : 0; g.box(s ? 1 - w / 2 : w / 2, y, 0, w, H / 6 + .01, .115, i & 1 ? brick : mixHex(c, 0x3a3632, .25 + N(i) * .2), { lo: .9, bottom: true }); } g.cut = 0;
  for (let i = 0; i < 5; i++) { const w = .2, y = .05 + N(i + 21) * .15; g.mat = i & 1 ? M.concrete : M.brick; g.box(.1 + i * .2, 0, 0, w, y, .12, i & 1 ? mixHex(c, 0x3a3632, .35) : brick, { lo: .8 }); }
  for (let i = 0; i < 13; i++) { const z = (N(i + 50) - .5) * 2, k = 1 - Math.abs(z) * .45; one(N(i + 60) * 1.3 - .15, 0, z * .95, (.09 + N(i + 70) * .16) * k, (.06 + N(i + 90) * .1) * k, (.08 + N(i + 30) * .13) * k, i + 1); }
}
/** วาดช่องหนึ่งช่อง (ขอบชนิด E.opening ที่มีสถานะ ES.broken) เรียกจาก edges.ts */
export function torn(g: Geo, w: World, x: number, z: number, west: boolean, s: number): void {
  const at = (n: number): number => { const a = west ? x : x + n, b = west ? z + n : z; return inMap(a, b) ? (west ? w.kW : w.kN)[idx(a, b)] : 0; }, i = idx(x, z), h = hash(i * 2 + (west ? 1 : 0)), tall = (k: number): number => (k === E.blockwall ? 1.5 : k === E.wall || k === E.window || k === E.door || k === E.glass || k === E.shutter ? 2.2 : 0);
  g.push().move(x, 0, z); if (west) g.rotY(-PI / 2); if (s & ES.open) flaps(g, h); else rubble(g, h, w.bld[i] || (inMap(west ? x - 1 : x, west ? z : z - 1) && w.bld[idx(west ? x - 1 : x, west ? z : z - 1)]) ? 0xcfc6b4 : 0xc0b9aa, tall(at(-1)), tall(at(1))); g.cut = 0; g.pop();
}
