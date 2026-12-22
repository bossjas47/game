/** โมเดลเฟอร์นิเจอร์ ต้นไม้ และของในเมืองทั้งหมด ปั้นด้วยโค้ด: จุดกำเนิดอยู่กลางฐาน หลังหัน -z หน้าหัน +z */
import { Geo, M, GLOW, leafUV, lin, shade, mixHex } from './geo';
import { Rng } from '../../shared/rng';
import { vehicleBody } from './vehicles';
import { DK, DOCS } from '../../shared/story';

type Fn = (g: Geo, r: Rng, v: number) => void;
const R: Record<string, Fn> = {};
const PI = Math.PI;
const WOODS = [0x8a5a33, 0xa8733f, 0x6f452a, 0xb98a55, 0x7d5636];
const CLOTH = [0xb8473a, 0x3f6f9a, 0x4a7f5a, 0xc9a24a, 0x8a5a8f, 0xd8cfc0, 0x5a6a7a, 0xc77a4a];
const GOODS = [0xd8412f, 0xf0c23a, 0x2f7ed8, 0x3fa05a, 0xf2f0e8, 0xe87a2a, 0x8a3fa0, 0x2fb0b0, 0xe85a8a, 0x6a4a2a];
const LEAF = [0x46622f, 0x3c5a2b, 0x4f6b33, 0x5a7238];

const legs = (g: Geo, w: number, d: number, h: number, t: number, c: number): void => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * (w / 2 - t), 0, z * (d / 2 - t), t, h, t, c);
};

R.bed1 = (g, r, v) => bed(g, .9, v); R.bed2 = (g, r, v) => bed(g, 1.84, v);
function bed(g: Geo, w: number, v: number): void {
  const wd = WOODS[v % 5], cl = CLOTH[(v >> 3) % 8];
  g.mat = M.wood; g.box(0, 0, 0, w, .26, 1.92, wd); g.box(0, 0, -.94, w, .85, .06, shade(wd, .9));
  g.mat = M.fabric; g.box(0, .26, .01, w - .05, .18, 1.84, 0xe6e0d2, { lo: .85, tx: .98, tz: .99 });
  g.box(0, .3, .32, w + .02, .17, 1.2, cl, { lo: .8, tx: .97 }); g.box(0, .44, -.22, w - .02, .035, .16, shade(cl, 1.35));
  for (const x of w > 1.2 ? [-.42, .42] : [0]) g.box(x, .43, -.68, .56, .11, .34, 0xf0ece0, { tx: .8, tz: .7 });
}
R.wardrobe = (g, r, v) => {
  const c = WOODS[v % 5]; g.mat = M.wood;
  g.box(0, .06, -.12, 1.74, 1.86, .58, c); g.box(0, 0, -.12, 1.64, .06, .5, shade(c, .5)); g.box(0, 1.92, -.1, 1.82, .06, .66, shade(c, .8));
  for (const x of [-.43, .43]) { g.box(x, .14, .175, .82, 1.7, .025, shade(c, 1.12)); g.mat = M.metal; g.box(x * .16, .95, .2, .025, .2, .03, 0xc9b070); g.mat = M.wood; }
  if (v & 8) { g.mat = M.plain; g.box(-.4, 1.98, -.12, .6, .3, .42, 0xa9825a); g.box(.35, 1.98, -.1, .4, .22, .36, 0x6a7a8a); }
};
R.drawer = (g, r, v) => {
  const c = WOODS[(v + 1) % 5]; g.mat = M.wood; g.box(0, .05, -.1, .74, .78, .52, c); g.box(0, .83, -.09, .8, .04, .58, shade(c, .85));
  for (let i = 0; i < 3; i++) { g.box(0, .11 + i * .24, .165, .66, .21, .02, shade(c, 1.15)); g.box(0, .2 + i * .24, .18, .12, .03, .03, 0x3a3026); }
  g.mat = M.plain; if (v & 4) { g.cyl(-.2, .87, -.1, .07, .18, 0xc95a4a, 7, .05); g.ball(-.2, 1.02, -.1, .13, 0x5a8a3a, .9, 6, 4); } else g.box(.12, .87, -.12, .22, .26, .03, 0x4a3a2a, { top: 0x4a3a2a });
};
R.sofa = (g, r, v) => {
  const c = CLOTH[v % 8]; g.mat = M.fabric; g.box(0, .08, -.02, 1.8, .3, .78, shade(c, .8)); g.box(0, .3, -.34, 1.8, .5, .2, shade(c, .92), { tz: .7 });
  for (const x of [-.84, .84]) g.box(x, .08, 0, .18, .5, .8, shade(c, .86), { tx: .8 });
  for (const x of [-.38, .38]) g.box(x, .38, .05, .72, .13, .6, c, { tx: .95, tz: .95 });
  g.box(-.55, .5, -.12, .34, .3, .12, CLOTH[(v + 3) % 8], { tx: .9 });
};
R.tv = (g, r, v) => {
  g.mat = M.wood; g.box(0, 0, -.12, .84, .5, .5, WOODS[v % 5]); g.box(0, .08, .14, .76, .34, .02, shade(WOODS[v % 5], .7));
  g.mat = M.plain; if (v & 1) { g.box(0, .5, -.12, .62, .5, .42, 0x33333a); g.box(0, .55, .1, .5, .38, .02, 0x1a2426, { lo: 1.6 }); } else { g.box(0, .5, -.14, .24, .06, .2, 0x222226); g.box(0, .56, -.14, .86, .5, .05, 0x17181b); g.box(0, .59, -.11, .8, .44, .01, 0x1d2a30, { lo: 1.7 }); }
};
R.table2 = (g, r, v) => {
  const c = WOODS[v % 5]; g.mat = M.wood; legs(g, 1.66, .78, .7, .07, shade(c, .8)); g.box(0, .7, 0, 1.72, .05, .82, c);
  g.mat = M.plain; if (v & 1) { g.mat = M.fabric; g.box(0, .752, 0, 1.0, .006, .8, 0xd8d2c0); g.mat = M.plain; }
  g.cyl(-.35, .755, .05, .13, .03, 0xe8e6dc, 9, .16); g.cyl(.3, .755, -.1, .11, .07, 0x4a8fc4, 9, .14); g.cyl(.55, .755, .16, .045, .13, 0xc8d8dc, 7);
};
R.table1 = (g, r, v) => {
  const c = WOODS[(v + 2) % 5]; g.mat = M.wood;
  if (v & 1) { g.cyl(0, 0, 0, .24, .05, shade(c, .7), 8); g.cyl(0, .05, 0, .05, .63, shade(c, .8), 6); g.cyl(0, .68, 0, .38, .045, c, 12); } else { legs(g, .7, .7, .68, .06, shade(c, .8)); g.box(0, .68, 0, .74, .05, .74, c); }
  g.mat = M.plain; g.cyl(.12, .73, .1, .05, .13, 0xd8dee0, 7); g.box(-.12, .73, -.05, .2, .02, .28, 0xd8c8a0);
  g.cyl(-.15, .73, .2, .035, .16, 0xb8321e, 6);
};
R.stool = (g, r, v) => {
  const c = [0xc42a26, 0x2f6fc0, 0x2f9a5a, 0xd8782a, 0xc42a26][v % 5]; g.mat = M.plain;
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.push().move(x * .13, .2, z * .13).rotZ(x * .09).rotX(-z * .09).box(0, -.21, 0, .05, .42, .05, shade(c, .85)).pop();
  g.box(0, .4, 0, .32, .035, .32, c, { tx: .92, tz: .92 }); g.box(0, .22, 0, .3, .02, .3, shade(c, .7));
};
R.desk = (g, r, v) => {
  const c = WOODS[(v + 3) % 5]; g.mat = M.wood; g.box(0, .72, -.05, 1.76, .05, .78, c); g.box(-.82, 0, -.05, .05, .72, .7, shade(c, .85)); g.box(.6, 0, -.05, .5, .72, .7, shade(c, .9)); g.box(-.1, .3, -.38, 1.4, .42, .03, shade(c, .7));
  for (let i = 0; i < 3; i++) g.box(.6, .06 + i * .22, .31, .44, .19, .02, shade(c, 1.15));
  g.mat = M.plain; g.box(-.3, .77, -.1, .3, .02, .4, 0xe8e4d4); g.box(.05, .77, 0, .24, .05, .3, 0x2f5f8f); g.cyl(.6, .77, -.2, .07, .02, 0x333333, 8); g.rod([.6, .78, -.2], [.55, 1.1, -.12], .012, 0x333333); g.cyl(.5, 1.05, -.05, .1, .1, 0x2f7a5a, 8, .05);
  if (v & 1) { g.box(-.35, .77, -.2, .1, .1, .1, 0x222222); g.box(-.35, .85, -.2, .5, .34, .05, 0x1c1d20); g.box(-.35, .88, -.172, .44, .28, .01, 0x22343c); }
};
R.fridge = (g, r, v) => {
  const c = [0xe6e8e6, 0xb9d2c8, 0xc6cdd2, 0xa83a34][v % 4]; g.mat = M.metal; g.box(0, .05, -.06, .72, 1.68, .64, c, { tx: .98, tz: .98 }); g.box(0, 1.16, .27, .7, .55, .03, shade(c, 1.04)); g.box(0, .1, .27, .7, 1.03, .03, shade(c, 1.04));
  g.box(-.28, 1.25, .3, .03, .3, .03, 0x8a8f94); g.box(-.28, .7, .3, .03, .36, .03, 0x8a8f94); g.mat = M.plain; g.box(.1, 1.35, .287, .1, .12, .006, 0xf0c23a); g.box(.22, .9, .287, .12, .1, .006, 0xd8412f); g.box(0, 0, -.06, .66, .05, .58, 0x222222);
};
const counterBase = (g: Geo, c: number, top: number): void => { g.mat = M.wood; g.box(0, .08, -.06, .98, .76, .8, c); g.box(0, 0, -.1, .98, .08, .7, 0x2a2622); g.box(-.24, .14, .345, .44, .66, .02, shade(c, 1.14)); g.box(.24, .14, .345, .44, .66, .02, shade(c, 1.14)); g.mat = M.tile; g.box(0, .84, -.05, 1, .06, .88, top); g.mat = M.plain; };
R.counter = (g, r, v) => {
  counterBase(g, [0xb9a47e, 0x8aa89a, 0xa8b4ba, 0x9a6a42][v % 4], 0xc9c5b8);
  if (v & 1) { g.cyl(-.2, .9, -.15, .11, .14, 0xb8bfc4, 9); g.box(.22, .9, -.1, .26, .03, .36, 0xc79a5e); } else { for (let i = 0; i < 4; i++) g.cyl(-.3 + i * .17, .9, -.25, .045, .16 + (i % 2) * .08, GOODS[(v + i) % 10], 6, .03); g.cyl(.15, .9, .1, .12, .05, 0xe8e4da, 9, .15); }
  if (v & 2) { g.mat = M.wood; g.box(0, 1.5, -.3, .98, .55, .32, [0xb9a47e, 0x8aa89a, 0xa8b4ba, 0x9a6a42][v % 4]); g.box(0, 1.53, -.13, .94, .49, .02, 0xd8cdb0); }
};
R.stove = (g, r, v) => { counterBase(g, 0x9aa3a6, 0xaab0b2); g.mat = M.metal; g.box(0, .9, -.05, .72, .09, .46, 0x2c2e32); for (const x of [-.19, .19]) { g.cyl(x, .99, -.05, .11, .025, 0x17181a, 9); g.cyl(x, .99, -.05, .05, .04, 0x8a8f94, 7); } g.mat = M.plain; for (const x of [-.19, .19]) g.box(x, .92, .185, .05, .04, .02, 0xd8dcdf); if (v & 1) { g.mat = M.metal; g.cyl(-.19, 1.02, -.05, .15, .13, 0xb4babf, 10, .16); g.rod([-.05, 1.13, -.05], [.1, 1.15, -.05], .014, 0x222222); } g.mat = M.metal; g.cyl(.34, .1, .2, .12, .42, 0x3a7a4a, 9, .11); };
R.sink = g => { counterBase(g, 0xa8b4ba, 0xaeb4b6); g.mat = M.metal; g.box(-.05, .885, -.03, .6, .02, .46, 0x767c80); g.box(-.05, .89, -.03, .5, .016, .36, 0x3d4245); g.rod([-.05, .9, -.32], [-.05, 1.18, -.32], .018, 0xc8ced2); g.rod([-.05, 1.17, -.32], [-.05, 1.15, -.12], .016, 0xc8ced2); g.mat = M.plain; g.box(.38, .9, -.1, .16, .1, .3, 0xd8dcda); };
R.toilet = g => { g.mat = M.plain; g.cyl(0, 0, .03, .15, .34, 0xe8ebea, 9, .2); g.cyl(0, .34, .06, .22, .06, 0xf2f4f3, 11); g.cyl(0, .401, .06, .13, .004, 0x5a7278, 9); g.box(0, .3, -.24, .42, .44, .18, 0xeef0ef); g.box(0, .74, -.24, .45, .04, .2, 0xffffff); g.box(0, .36, -.1, .36, .42, .04, 0xdfe3e2); g.cyl(.32, 0, -.15, .09, .16, 0x4a8fc4, 8, .11); };
R.washb = g => { g.mat = M.plain; g.cyl(0, 0, -.16, .09, .66, 0xe8ebea, 8); g.box(0, .66, -.14, .5, .14, .42, 0xf0f2f1, { lo: .7 }); g.box(0, .795, -.12, .38, .01, .28, 0xb6c2c4); g.rod([0, .8, -.3], [0, .96, -.27], .015, 0xc8ced2); g.box(0, 1.15, -.36, .56, .6, .08, 0xc9d2d4); g.mat = M.glass; g.box(0, 1.18, -.315, .5, .54, .01, 0x8fb0b8, { lo: 1.3 }); };
R.tub = (g, r, v) => { g.mat = M.plain; const c = [0x2f6fa0, 0x3a8a8a, 0x8a5030][v % 3]; g.lathe(0, 0, 0, [[.3, 0, .7], [.36, .3, .9], [.36, .72], [.39, .74], [.39, .78], [.35, .78], [.34, .6, .6]], c, 12); g.cyl(0, .64, 0, .335, .004, 0x7fb0b8, 12); g.cyl(.08, .66, .06, .1, .07, 0xe86a9a, 8, .12); };
R.washer = g => { g.mat = M.metal; g.box(0, .04, -.06, .74, .86, .62, 0xdfe5ea); g.box(0, .9, -.06, .76, .05, .64, 0x4a7ab0); g.mat = M.plain; g.box(-.17, .955, -.03, .34, .01, .44, 0x9fc0dc); g.box(.2, .955, -.03, .3, .01, .44, 0xb8d0e4); g.box(0, .95, -.32, .76, .12, .1, 0xc8d4de); for (const x of [-.2, 0, .2]) g.cyl(x, 1.02, -.27, .035, .02, 0x33566f, 7); };
R.plant = (g, r, v) => { g.mat = M.plain; g.cyl(0, 0, 0, .15, .28, [0xa85a38, 0x5a6a6a, 0xc8b89a][v % 3], 9, .21); g.mat = M.leaf; bushy(g, r, 0, .28, 0, .32, LEAF[v % 4], 9); };
R.fan = g => { g.mat = M.plain; g.cyl(0, 0, 0, .19, .05, 0x2f5f9a, 10); g.cyl(0, .05, 0, .022, .78, 0xd8dee0, 6); g.push().move(0, .95, .06).rotX(PI / 2); g.cyl(0, -.05, 0, .23, .1, 0x9fb8c8, 12, .23, { cap: false, lo: 1 }); g.cyl(0, 0, 0, .2, .012, 0x4a8fd0, 3); g.cyl(0, .02, 0, .05, .04, 0x2f5f9a, 8); g.pop(); };
R.altar = g => { g.mat = M.wood; const c = 0x8a2a1e; g.box(0, 0, 0, 1.6, .5, .66, c); g.box(0, .5, -.06, 1.7, .05, .7, 0xc8962c); g.box(-.42, .55, -.14, .5, .25, .4, c); g.box(.42, .55, -.14, .5, .25, .4, c); g.box(0, .55, -.2, .46, .5, .34, c); for (const [x, y] of [[-.42, .8], [.42, .8], [0, 1.05]]) { g.box(x, y, -.17, .54, .04, .42, 0xd8a83a); } g.mat = M.plain; for (const x of [-.5, -.34, .34, .5]) { g.cyl(x, .84, -.1, .03, .12, 0xf2d24a, 6); g.cyl(x, .96, -.1, .012, .04, 0xffb84a, 5, .002); } g.cyl(0, 1.09, -.16, .1, .16, 0xd8a83a, 8, .14); for (let i = 0; i < 7; i++) g.ball(Math.cos(i) * .09, 1.22 + (i % 3) * .05, -.16 + Math.sin(i) * .09, .06, i % 2 ? 0xf0a02a : 0xf4f0e0, 1, 6, 4); };
const goods = (g: Geo, r: Rng, x0: number, x1: number, y: number, z: number, d: number, hmax: number, p = .8): void => {
  let x = x0;
  while (x < x1 - .05) { const w = .07 + r.next() * .11; if (x + w > x1) break; if (r.chance(p)) { const h = hmax * (.45 + r.next() * .5), c = r.pick(GOODS); if (r.chance(.4)) g.cyl(x + w / 2, y, z, w * .42, h, c, 6, w * .42, { top: 0xd8dcdc }); else g.box(x + w / 2, y, z, w * .88, h, d * (.6 + r.next() * .35), c, { lo: .75 }); } x += w; }
};
R.shelf = (g, r) => {
  g.mat = M.metal; g.box(0, 0, 0, .96, .12, .84, 0x8f979b); g.box(0, .12, 0, .94, 1.34, .05, 0xc4cacc);
  for (const x of [-.47, .47]) g.box(x, 0, 0, .03, 1.5, .08, 0x7a8286);
  g.mat = M.plain; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = .13 + i * .35, d = .34 - i * .03; if (i) g.box(0, y - .02, s * (d / 2 + .03), .92, .02, d, 0xb0b8ba); goods(g, r, -.44, .44, y, s * (d / 2 + .04), d, .28, .62); }
};
R.cooler = (g, r) => {
  g.mat = M.metal; g.box(0, 0, -.42, .98, 1.95, .08, 0x3a4348); g.box(-.47, 0, 0, .04, 1.95, .86, 0xc8322a); g.box(.47, 0, 0, .04, 1.95, .86, 0xc8322a); g.box(0, 0, 0, .94, .18, .84, 0x2c3236); g.box(0, 1.7, 0, .98, .25, .88, 0xc8322a); g.mat = M.plain;
  g.glow = GLOW.power; g.box(0, 1.76, .442, .8, .13, .01, 0xf6f2e2, { lo: 1 }); g.box(0, .2, -.37, .88, 1.48, .01, 0xa8c8cc, { lo: 1 }); g.glow = 0;
  for (let i = 0; i < 4; i++) { const y = .2 + i * .37; g.box(0, y, -.02, .88, .015, .68, 0x9aa8ac); for (let k = 0; k < 7; k++) if (r.chance(.75)) g.cyl(-.37 + k * .123, y + .015, .22, .044, .22, r.pick(GOODS), 6, .03); }
  g.mat = M.metal; g.box(0, .2, .4, .03, 1.5, .03, 0xaab4b8); g.box(.06, .8, .43, .025, .4, .03, 0xe8ecee);
};
R.cashier = (g, r, v) => { g.mat = M.wood; g.box(0, 0, 0, .98, .92, .72, [0xd8d2c0, 0x9a6a42][v % 2]); g.box(0, .92, 0, 1, .05, .84, 0x5a4a3a); g.box(0, .2, .365, .9, .5, .01, [0xc8401e, 0x1f7a4a][v % 2]); g.mat = M.plain; g.box(-.2, .97, -.08, .36, .14, .36, 0x33363b); g.push().move(-.2, 1.1, -.02).rotX(-.5).box(0, 0, 0, .3, .2, .03, 0x202226).pop(); goods(g, r, .1, .46, .97, .05, .3, .2, .9); };
R.crate = (g, r, v) => { g.rotY((v % 7 - 3) * .04); g.mat = M.wood; const c = 0xa87a48; g.box(0, .03, 0, .72, .74, .72, shade(c, .7)); for (const y of [.02, .28, .54]) { g.box(0, y, 0, .8, .2, .78, c, { lo: .85 }); } for (const x of [-.34, .34]) for (const z of [-.4, .4]) g.box(x, 0, z, .09, .8, .03, shade(c, 1.1)); g.box(0, .74, 0, .82, .05, .82, shade(c, 1.05)); };
R.pcrate = g => { g.mat = M.plank; const c = 0xc29a62; g.box(0, 0, 0, .84, .66, .7, c); g.box(0, .66, 0, .88, .1, .74, shade(c, .92)); g.mat = M.metal; for (const x of [-.36, .36]) g.box(x, 0, 0, .05, .775, .76, 0x5a5f64); g.box(0, .52, .36, .12, .16, .03, 0xc9a24a); };
R.boxes = (g, r, v) => { g.mat = M.plain; const c = 0xb58d5e; const bx = (x: number, y: number, z: number, w: number, h: number, a: number): void => { g.push().move(x, y, z).rotY(a).box(0, 0, 0, w, h, w * .8, c, { lo: .82 }).box(0, h, 0, .06, .004, w * .8, 0xd8c08a).box(0, h * .3, w * .4, w * .5, h * .3, .004, GOODS[v % 10]).pop(); }; bx(-.14, 0, -.05, .52, .4, .1); bx(.24, 0, .18, .38, .3, -.3); bx(-.1, .4, -.04, .42, .34, -.15); };
R.sacks = (g, r) => { g.mat = M.fabric; const s = (x: number, y: number, z: number, a: number): void => { g.push().move(x, y, z).rotY(a).box(0, 0, 0, .7, .2, .4, 0xe6e0cc, { tx: .86, tz: .72, lo: .7 }).box(0, .04, .2, .26, .1, .01, 0x2f6fb0).pop(); }; s(0, 0, -.18, 0); s(.02, 0, .2, .06); s(-.03, .2, -.12, .1); s(.03, .2, .22, -.08); s(0, .4, .04, 1.5); if (r.chance(.5)) s(.02, .6, .02, .2); };
R.rack = (g, r) => { g.mat = M.metal; for (const x of [-.42, .42]) { g.rod([x, 0, 0], [x, 1.45, 0], .018, 0x9aa0a4); g.rod([x, .02, -.28], [x, .02, .28], .018, 0x9aa0a4); } g.rod([-.44, 1.45, 0], [.44, 1.45, 0], .018, 0xc0c6ca); g.mat = M.fabric; for (let i = 0; i < 8; i++) { const c = r.pick(CLOTH), x = -.36 + i * .1; g.box(x, .62 + r.next() * .2, 0, .05, .72, .42, c, { tz: .7 }); } };
R.pcdesk = (g, r, v) => { g.mat = M.plain; g.box(0, .7, -.1, .94, .04, .66, 0x3a3d44); g.box(-.44, 0, -.1, .04, .7, .6, 0x2b2d33); g.box(.44, 0, -.1, .04, .7, .6, 0x2b2d33); g.box(0, .74, -.28, .2, .05, .14, 0x17181b); g.box(0, .8, -.3, .66, .4, .04, 0x17181b); g.glow = GLOW.power; g.box(0, .83, -.277, .6, .34, .006, [0x3a7ad8, 0x2fae7a, 0xb84ad8][v % 3], { lo: .5 }); g.glow = 0; g.box(0, .745, -.02, .42, .02, .15, 0x1c1d22); g.box(.3, .05, -.15, .2, .44, .46, 0x202228); g.glow = GLOW.power; g.box(.3, .12, .085, .03, .28, .01, 0xe8404a, { lo: 1 }); g.glow = 0; };
R.bchair = g => { g.mat = M.metal; g.cyl(0, 0, 0, .26, .06, 0xc0c6ca, 12); g.cyl(0, .06, 0, .06, .34, 0xaab0b4, 8); g.mat = M.fabric; g.box(0, .4, 0, .52, .14, .52, 0xa82a2a); g.push().move(0, .52, -.24).rotX(-.15).box(0, 0, 0, .5, .62, .1, 0xa82a2a, { tx: .9 }).box(0, .62, 0, .26, .16, .09, 0x8f2222).pop(); g.mat = M.metal; for (const x of [-.3, .3]) g.box(x, .62, .02, .06, .05, .42, 0xc0c6ca); g.box(0, .18, .36, .4, .04, .18, 0xaab0b4); };
R.vending = (g, r, v) => { const c = [0x2a5ab0, 0xc42a26][v % 2]; g.mat = M.metal; g.box(0, .05, -.04, .9, 1.82, .76, c); g.mat = M.plain; g.glow = GLOW.power; g.box(0, .85, .345, .74, .92, .01, 0xe8f0ee, { lo: .9 }); g.glow = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) g.cyl(-.3 + i * .12, .9 + j * .29, .365, .04, .19, GOODS[(i + j * 3 + v) % 10], 6); g.box(0, .3, .345, .6, .22, .02, 0x17181b); g.box(.3, .6, .35, .12, .18, .02, 0xc8ced2); };
R.noodlecart = (g, r, v) => {
  g.mat = M.metal; g.box(0, .3, 0, 1.7, .55, .78, 0xb9c0c4); g.box(0, .85, 0, 1.76, .04, .84, 0xd8dee0); for (const x of [-.6, .6]) g.wheel(x, .22, .3, .2, .06); g.box(-.5, .89, 0, .62, .5, .6, 0xcfd8dc, { lo: 1 }); g.mat = M.plain; for (let i = 0; i < 4; i++) g.ball(-.7 + i * .14, 1.02, .31, .045, 0xe8c08a, 1, 5, 4);
  g.mat = M.metal; g.cyl(.12, .89, 0, .2, .24, 0x9aa2a6, 11); g.cyl(.12, 1.13, 0, .19, .004, 0x8a5a2a, 11); g.cyl(.58, .89, 0, .2, .24, 0x9aa2a6, 11, .2, { top: 0xd8dcde });
  for (const x of [-.82, .82]) for (const z of [-.36, .36]) g.rod([x, .85, z], [x, 1.85, z], .016, 0x9aa0a4); g.mat = M.fabric; const c = [0xc8401e, 0x1f6fa0, 0xd8a02a][v % 3]; for (let i = 0; i < 8; i++) g.quad([-.96 + i * .24, 1.8, .58], [-.72 + i * .24, 1.8, .58], [-.72 + i * .24, 2.02, -.45], [-.96 + i * .24, 2.02, -.45], i % 2 ? 0xf0ece0 : c, [1, 1, 1, 1], true); g.mat = M.plain; g.glow = GLOW.power; g.box(-.5, 1.2, .305, .5, .12, .005, 0xfff0c0, { lo: 1 }); g.glow = 0;
};
R.locker = (g, r, v) => { const c = [0x7f8f96, 0x6a8a7a, 0x8a8f94][v % 3]; g.mat = M.metal; g.box(0, 0, -.05, .84, 1.82, .66, c); for (const x of [-.21, .21]) { g.box(x, .06, .285, .4, 1.7, .015, shade(c, 1.12)); for (let i = 0; i < 3; i++) g.box(x, 1.5 + i * .06, .296, .22, .02, .004, 0x2a2e32); g.box(x + .13, .9, .3, .03, .1, .02, 0x2a2e32); } };
R.gunrack = g => { g.mat = M.metal; g.box(0, 0, -.06, .86, 1.85, .6, 0x3a4442); g.box(0, .3, .245, .74, 1.4, .01, 0x1d2322); g.mat = M.plain; for (let i = 0; i < 4; i++) { const x = -.27 + i * .18; g.box(x, .42, .27, .04, .9, .04, 0x24272a); g.box(x, .34, .27, .06, .34, .05, 0x6d4425); } g.mat = M.glass; g.box(0, 1.76, .25, .5, .08, .02, 0xc9a24a); };
R.filecab = (g, r, v) => { const c = [0x8f9a92, 0x9a917d, 0x7f8a92][v % 3]; g.mat = M.metal; g.box(0, 0, -.08, .62, 1.3, .62, c); for (let i = 0; i < 4; i++) { g.box(0, .04 + i * .315, .235, .56, .29, .015, shade(c, 1.12)); g.box(0, .2 + i * .315, .25, .16, .03, .02, 0x3a3f43); g.box(0, .1 + i * .315, .245, .1, .05, .004, 0xf0ead8); } };
R.hbed = (g, r, v) => { g.mat = M.metal; for (const x of [-.4, .4]) for (const z of [-.85, .85]) g.rod([x, 0, z], [x, .5, z], .02, 0xc0c6ca); g.box(0, .46, 0, .86, .06, 1.86, 0xd8dee0); g.box(0, .3, -.93, .86, .7, .04, 0xdfe6e8); g.box(0, .3, .93, .86, .45, .04, 0xdfe6e8); g.mat = M.fabric; g.box(0, .52, 0, .8, .14, 1.78, 0x9fc4bc); g.box(0, .58, .25, .84, .1, 1.1, 0xe8ece8, { tx: .97 }); g.box(0, .65, -.62, .5, .1, .32, 0xf4f4f0, { tx: .8, tz: .7 }); if (v & 1) { g.mat = M.metal; g.rod([.42, 0, -.75], [.42, 1.75, -.75], .013, 0xc8ced2); g.rod([.34, 1.75, -.75], [.5, 1.75, -.75], .01, 0xc8ced2); g.mat = M.plain; g.box(.36, 1.5, -.75, .09, .2, .03, 0xd8e8ec); } if ((v >> 2) % 4 === 0) { g.mat = M.plain; g.box(.1, .69, .2, .4, .004, .5, 0x6a1410); } };
R.medcab = (g, r) => { g.mat = M.metal; g.box(0, 0, -.12, .8, 1.76, .5, 0xe4eae8); g.box(0, .04, .135, .76, .74, .015, 0xf0f4f2); g.mat = M.plain; g.box(0, .86, .13, .74, .84, .01, 0x9fb8bc, { lo: 1 }); for (let i = 0; i < 3; i++) goods(g, r, -.34, .34, .88 + i * .27, .1, .12, .2, .8); g.box(0, .3, .15, .06, .2, .01, 0x1f9a5a); g.box(0, .37, .15, .2, .06, .01, 0x1f9a5a); };
R.bench = (g, r, v) => { g.mat = M.wood; const c = v & 1 ? 0x8a5a33 : 0x9a7a52; for (let i = 0; i < 4; i++) g.box(0, .42, -.18 + i * .12, 1.7, .04, .1, c); g.mat = M.concrete; for (const x of [-.6, .6]) g.box(x, 0, 0, .12, .42, .42, 0x9a968c); };
R.sdesk = g => { g.mat = M.wood; g.box(0, .66, .1, .6, .04, .42, 0xb98a55); g.box(0, .5, .1, .54, .14, .36, 0x9a7040); g.mat = M.metal; legs(g.push().move(0, 0, .1), .58, .4, .5, .035, 0x5a6a6a); g.pop(); g.mat = M.wood; g.box(0, .38, -.3, .36, .035, .32, 0xb98a55); g.box(0, .62, -.44, .36, .2, .03, 0xb98a55); g.mat = M.metal; g.push().move(0, 0, -.3); legs(g, .34, .3, .38, .03, 0x5a6a6a); g.pop(); g.rod([-.15, .38, -.44], [-.15, .8, -.45], .012, 0x5a6a6a); g.rod([.15, .38, -.44], [.15, .8, -.45], .012, 0x5a6a6a); };
R.board = g => { g.mat = M.plain; g.box(0, .85, -.42, 2.8, 1.12, .04, 0x7a5a34); g.box(0, .9, -.395, 2.68, 1.02, .01, 0x2c5a42, { lo: .95 }); g.mat = M.plain; for (const [x, y, w] of [[-.9, 1.65, .7], [-.85, 1.5, .85], [-.95, 1.35, .6], [.3, 1.6, .9], [.2, 1.4, .6], [.75, 1.15, .5]]) g.box(x, y, -.388, w, .035, .002, 0xb8ccc0); g.mat = M.wood; g.box(0, .82, -.36, 2.7, .03, .1, 0x7a5a34); };
R.reception = (g, r, v) => { g.mat = M.wood; g.box(0, 0, .04, 1.98, 1.0, .5, 0xb98a55); g.box(0, 1, .06, 2, .05, .62, 0x6a4a2e); g.box(0, .15, .295, 1.9, .7, .01, 0xd8cfb8); g.box(0, .7, -.32, 1.9, .04, .3, 0xa87a48); g.mat = M.plain; if (v & 1) { g.box(-.5, .74, -.3, .36, .3, .04, 0x1c1d20); } else { g.box(.4, 1.05, .05, .3, .16, .2, 0xe8e4d4); } g.cyl(.75, 1.05, .1, .05, .12, 0x2f7ed8, 7); };
R.toolcab = g => { g.mat = M.metal; g.box(0, .08, -.05, .76, 1, .56, 0xb8261e); for (let i = 0; i < 5; i++) { g.box(0, .12 + i * .185, .235, .7, .165, .015, 0xd0362c); g.box(0, .22 + i * .185, .25, .5, .02, .02, 0xc8ced2); } g.box(0, 1.08, -.05, .8, .04, .6, 0x24262a); g.mat = M.plain; g.box(-.15, 1.12, -.05, .34, .12, .2, 0xd8a02a); for (const x of [-.3, .3]) for (const z of [-.25, .15]) g.wheel(x, .05, z, .05, .04); };
R.workbench = (g, r) => { g.mat = M.wood; legs(g, 1.8, .8, .86, .1, 0x7a5636); g.box(0, .86, 0, 1.9, .07, .86, 0xa87a48); g.box(0, .25, 0, 1.7, .04, .7, 0x8a6238); g.box(0, .93, -.42, 1.84, .8, .03, 0xb99a6a); g.mat = M.metal; g.box(.7, .93, .18, .2, .16, .2, 0x3a5a7a); g.box(-.6, 1.3, -.39, .06, .3, .02, 0x9aa1a8); g.box(-.4, 1.25, -.39, .2, .05, .02, 0xc8322a); g.box(-.1, 1.2, -.39, .04, .4, .02, 0x8a8f94); g.box(.2, 1.35, -.39, .26, .12, .02, 0xd8a02a); g.mat = M.plain; goods(g, r, -.8, .3, .93, .05, .3, .18, .5); g.box(.2, .29, 0, .5, .3, .5, 0x5a6a4a); };
R.tires = (g, r) => { for (let i = 0; i < 3; i++) g.push().move((r.next() - .5) * .08, .1 + i * .2, (r.next() - .5) * .08).rotZ(PI / 2).wheel(0, 0, 0, .34, .19, 0x202225, 0x111214).pop(); if (r.chance(.5)) g.push().move(.3, .32, .32).rotY(.7).rotZ(.25).wheel(0, 0, 0, .32, .18, 0x25272a, 0x4a4f54).pop(); };
R.lumber = (g, r) => { g.mat = M.wood; for (const x of [-1, 1]) g.box(x, 0, 0, .1, .1, .86, 0x6a4a2e); for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - (j >> 1); i++) g.box((r.next() - .5) * .16, .1 + j * .13, -.34 + i * .165 + (j >> 1) * .08, 2.7, .11, .15, mixHex(0xc29a62, 0x9a7040, r.next()), { lo: .9 }); };
R.barrel = (g, r, v) => { const c = [0x2f5f9a, 0xa8382a, 0x3a6a4a][v % 3]; g.mat = M.rust; g.lathe(0, 0, 0, [[.27, 0, .7], [.28, .02, .8], [.27, .28], [.29, .3], [.27, .32], [.27, .58], [.29, .6], [.27, .62], [.28, .88], [.26, .9], [.25, .87, .8], [.001, .87, .8]], c, 12); };
R.hshelf = (g, r) => { g.mat = M.metal; for (const x of [-.95, .95]) for (const z of [-.38, .38]) g.box(x, 0, z, .05, 2, .05, 0xc8641e); for (let i = 0; i < 4; i++) { const y = .1 + i * .56; g.mat = M.metal; g.box(0, y, 0, 1.92, .04, .82, 0x5a6a74); g.mat = M.plain; if (i < 3) for (const z of [-.2, .2]) { let x = -.88; while (x < .8) { const w = .16 + r.next() * .2, k = r.next(); if (k < .4) g.cyl(x + w / 2, y + .04, z, w * .42, .16 + r.next() * .12, r.pick(GOODS), 8, w * .42, { top: 0xc8ced2 }); else if (k < .75) g.box(x + w / 2, y + .04, z, w * .9, .15 + r.next() * .25, .3, r.pick([0xb58d5e, 0x9a7a52, 0x3a6ab0, 0xc8a02a])); x += w + .03; } } } };
R.pump = (g, r, v) => { g.mat = M.concrete; g.box(0, 0, 0, .96, .14, .86, 0xa8a59a); g.mat = M.metal; g.box(0, .14, 0, .62, 1.32, .4, [0x1f5fae, 0xd8d8d2][v % 2]); g.box(0, 1.46, 0, .7, .14, .46, 0xe8c23a); g.mat = M.plain; g.box(0, 1.02, .21, .46, .28, .01, 0x1a2a2a, { lo: 1.6 }); for (const x of [-.14, .14]) g.box(x, .7, .215, .16, .2, .04, [0x2f9a5a, 0xc8322a][x > 0 ? 1 : 0]); g.rod([.33, 1.2, .05], [.42, .5, .12], .02, 0x17181a); g.rod([.42, .5, .12], [.36, .9, .1], .02, 0x17181a); };
R.gen = g => { g.mat = M.metal; for (const z of [-.3, .3]) { g.rod([-.38, .06, z], [.38, .06, z], .025, 0x2a2c30); g.rod([-.38, .06, z], [-.38, .66, z], .025, 0x2a2c30); g.rod([.38, .06, z], [.38, .66, z], .025, 0x2a2c30); g.rod([-.38, .66, z], [.38, .66, z], .025, 0x2a2c30); } g.box(0, .44, 0, .7, .2, .5, 0xd8a02a, { tx: .92, tz: .9 }); g.box(-.12, .1, 0, .4, .32, .4, 0x3a3d42); g.box(.22, .1, 0, .24, .34, .42, 0x23262a); g.mat = M.plain; g.box(.35, .2, 0, .01, .18, .3, 0x9aa1a6); };
const heap = (g: Geo, r: Rng, x: number, y: number, z: number, w: number, d: number, c: number, s: number): void => { g.mat = M.plain; for (let i = 0; i < 9; i++) g.ball(x + (r.next() - .5) * w, y + r.next() * .03, z + (r.next() - .5) * d, s, mixHex(c, 0xffffff, r.next() * .14), .85, 5, 3); };
R.stall = (g, r, v) => {
  g.mat = M.wood; legs(g, 1.86, .86, .7, .08, 0x6a4a30); g.push().move(0, .7, 0).rotX(.12); g.box(0, 0, 0, 1.92, .05, .92, 0x9a7a52); g.mat = M.plain;
  const pr: [number, number][] = [[0x4a8f35, .07], [0xd8412f, .055], [0xf0b434, .075], [0x8ab04a, .08], [0xe8dcc0, .06], [0x9a5a8a, .055], [0xd8822a, .1], [0xe0b0a0, .07]];
  for (let i = 0; i < 4; i++) { const x = -.7 + i * .465, [c, s] = pr[(v + i * 3) % 8]; g.mat = M.wood; g.box(x, .05, 0, .42, .1, .74, [0xc8a86a, 0x3a7ab0, 0xc8a86a, 0xb8382a][i], { lo: .7 }); if (r.chance(.78)) heap(g, r, x, .1, 0, .26, .52, c, s); }
  g.pop(); g.mat = M.fabric; g.box(0, .3, .43, 1.84, .42, .01, [0x3a6ab0, 0xb8382a, 0x3a7a4a][v % 3]);
};
R.cart = (g, r, v) => {
  g.mat = M.metal; g.box(0, .42, 0, 1.6, .5, .76, 0xc2c9cc); g.box(0, .92, 0, 1.66, .03, .82, 0xdfe5e7); g.wheel(-.45, .3, .36, .3, .05, 0x24262a, 0xb0b6ba); g.wheel(-.45, .3, -.36, .3, .05, 0x24262a, 0xb0b6ba); g.rod([.75, .42, .2], [.75, 0, .2], .02, 0x7a8084); g.rod([.8, .8, 0], [1, .9, 0], .02, 0x7a8084);
  g.mat = M.plain; for (let i = 0; i < 3; i++) heap(g, r, -.5 + i * .4, .95, 0, .24, .4, [0xe0a04a, 0xc8502a, 0x8ab04a, 0xf0d24a][(v + i) % 4], .05); g.mat = M.metal; g.rod([0, .9, 0], [0, 2.1, 0], .018, 0xc0c6ca); g.mat = M.fabric; umbrella(g, 0, 1.75, 0, 1.05, [0xc8322a, 0x2a6ab0, 0xd8a02a, 0x2f9a5a][v % 4]);
};
function umbrella(g: Geo, x: number, y: number, z: number, r: number, c: number): void { const n = 8; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, b = ((i + 1) / n) * PI * 2; g.tri([x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x, y + .42, z], i % 2 ? 0xf0ece0 : c, [.85, .85, 1], true); } }
R.umbrella = (g, r, v) => { g.mat = M.concrete; g.cyl(0, 0, 0, .12, .7, 0xa8a59a, 8); g.cyl(0, .7, 0, .42, .05, 0xc4c0b4, 12); g.mat = M.metal; g.rod([0, .75, 0], [0, 2.3, 0], .02, 0xc0c6ca); g.mat = M.fabric; umbrella(g, 0, 1.95, 0, 1.15, [0x2f8a4a, 0xc8322a, 0x2a5ab0][v % 3]); g.mat = M.plain; g.cyl(.15, .75, .1, .035, .2, 0x6a4a1a, 6); };
R.jar = (g, r, v) => { g.mat = M.plain; const c = [0x7a3d1c, 0x6a4a2a, 0x8a4a22][v % 3]; g.lathe(0, 0, 0, [[.22, 0, .6], [.33, .16, .8], [.4, .42], [.39, .62], [.31, .82], [.25, .88], [.29, .93], [.29, .97], [.24, .97], [.23, .9, .5]], c, 13); g.lathe(0, 0, 0, [[.402, .4], [.408, .48], [.4, .58]], 0xb8863a, 13); g.cyl(0, .9, 0, .235, .004, 0x4a6a70, 12); if (v & 1) g.box(.02, .965, 0, .62, .025, .6, 0x8a9296, { lo: 1 }); };
R.spirit = (g, r, v) => {
  g.mat = M.concrete; g.box(0, 0, 0, .5, .14, .5, 0xd8d2c4); g.cyl(0, .14, 0, .1, .86, 0xe8dfc8, 8, .08); g.box(0, 1, 0, .66, .06, .66, 0xd8a83a); g.mat = M.plain; const c = [0xf0ece0, 0xc8322a, 0xe8c84a][v % 3];
  g.box(0, 1.06, -.06, .34, .3, .3, c); g.box(0, 1.1, .1, .14, .2, .01, 0x3a1a10); for (const x of [-.22, .22]) for (const z of [-.2, .24]) g.box(x, 1.06, z, .03, .3, .03, 0xd8a83a);
  g.mat = M.tileroof; for (let i = 0; i < 2; i++) { const w = .36 - i * .1, y = 1.36 + i * .12, h = .26, z = .34 - i * .06; for (const s of [-1, 1]) g.quad([s * w, y, s * z], [s * w, y, -s * z], [0, y + h, -s * z], [0, y + h, s * z], [0xb8481f, 0x2f6f4a, 0x8a2f22][v % 3]); g.mat = M.plain; for (const s of [-1, 1]) g.tri([-w * s, y, z * s], [w * s, y, z * s], [0, y + h, z * s], 0xd8a83a); g.mat = M.tileroof; }
  g.mat = M.plain; g.cyl(0, 1.7, 0, .025, .24, 0xd8a83a, 5, .002); for (let i = 0; i < 5; i++) g.ball(-.2 + i * .1, 1.02 - Math.abs(i - 2) * -.02, .32, .035, 0xf0a02a, 1, 5, 3); g.cyl(.18, 1.06, .26, .022, .1, 0xd8201a, 6, .014); g.cyl(-.16, 1.06, .27, .03, .05, 0xf0f0ea, 6);
};
R.trash = (g, r, v) => { if (v % 3 === 0) { g.mat = M.plain; for (const [x, z, s] of [[0, 0, .26], [.2, .12, .2], [-.14, .16, .18]]) g.ball(x, 0, z, s, 0x24262a, .95, 7, 4); } else { const c = v % 3 === 1 ? 0x2f7a4a : 0x2a5a9a; g.mat = M.plain; g.box(0, .08, 0, .5, .74, .46, c, { tx: 1.12, tz: 1.12 }); g.box(0, .82, .01, .6, .06, .56, shade(c, .8), { tx: .92, tz: .92 }); g.wheel(-.2, .08, -.24, .08, .05); g.wheel(.2, .08, -.24, .08, .05); } };
R.pole = (g, r, v) => {
  g.cut = 255; g.mat = M.concrete; g.box(0, 0, 0, .28, 8, .24, 0xb4afa2, { tx: .62, tz: .62 }); g.mat = M.metal; g.box(0, 7.2, 0, 1.9, .09, .09, 0x6a6e70); g.box(0, 6.6, 0, 1.3, .08, .08, 0x6a6e70); g.mat = M.plain; for (const x of [-.85, -.4, .4, .85]) g.cyl(x, 7.29, 0, .04, .16, 0x7a4a30, 6);
  if (v % 4 === 0) { g.mat = M.metal; g.cyl(.4, 5.2, .02, .26, .74, 0x8a9296, 10); g.cyl(.4, 5.94, .02, .05, .16, 0x5a3a2a, 6); g.box(.18, 5.3, 0, .2, .5, .1, 0x6a6e70); }
  if (v % 3 === 1) { g.mat = M.plain; for (let i = 0; i < 5; i++) g.push().move((r.next() - .5) * .1, 4.4 + i * .05, .16).rotX(PI / 2).cyl(0, 0, 0, .18 + r.next() * .1, .03, 0x17181a, 9, .16, { cap: false }).pop(); }
};
R.lamp = g => { g.cut = 255; g.mat = M.metal; g.cyl(0, 0, 0, .1, .5, 0x7a8286, 8, .08); g.cyl(0, .5, 0, .06, 4.5, 0x8a9296, 7, .045); g.rod([0, 4.9, 0], [0, 5.2, 1.2], .035, 0x8a9296); g.box(0, 5.12, 1.35, .2, .09, .5, 0x6a7276); g.mat = M.plain; g.glow = GLOW.night; g.box(0, 5.1, 1.35, .14, .02, .4, 0xffd9a0, { lo: 1, bottom: true }); g.glow = 0; };
/** ช่อใบแผ่ออกจากจุดเดียว (กอไผ่ ไม้กระถาง) */
function bushy(g: Geo, r: Rng, x: number, y: number, z: number, s: number, c: number, n: number): void {
  const m0 = g.mat; g.mat = M.card; for (let i = 0; i < n; i++) {
    const a = i / n * PI * 2 + r.next() * .9, el = .15 + r.next() * .75, cx = Math.cos(a) * Math.cos(el), cy = Math.sin(el), cz = Math.sin(a) * Math.cos(el), l = s * (.95 + r.next() * .5), w = l * .46, sx = -Math.sin(a), sz = Math.cos(a), nx = -Math.cos(a) * Math.sin(el), ny = Math.cos(el), nz = -Math.sin(a) * Math.sin(el), col = lin(mixHex(c, 0x8a9a4c, r.next() * .4)), k = .82 + r.next() * .34, v = r.next() < .7 ? 2 : 0;
    for (const f of [1, -1]) { let o = 0; for (let e = 0; e < 4; e++) { const su = (e === 1 || e === 2 ? 1 : -1) * f, sv = e > 1 ? 1 : 0; g.glow = leafUV(v, e === 1 || e === 2 ? 2 : 0, sv * 8); const q = g.v(x + sx * w * su + cx * l * sv, y + cy * l * sv - .1 * l * sv, z + sz * w * su + cz * l * sv, nx * .4, ny + .5, nz * .4, col, k * (sv ? 1.1 : .72), sv ? .62 : .3); if (!e) o = q; } g.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  } g.glow = 0; g.mat = m0;
}
/** พุ่มใบแบบก้อนเหลี่ยม */
function clump(g: Geo, r: Rng, x: number, y: number, z: number, s: number, c: number, sy = .72): void {
  const seg = 7, rows = 4, b = g.count; void b; const off = r.next() * 6.28;
  const pt = (j: number, k: number): [number, number, number] => { const t = (j / rows) * PI, a = (k / seg) * PI * 2 + off, h = Math.imul(j * 7 + (k % seg) * 13 + 5, 2654435761) >>> 24, w = s * (.8 + h / 640); return [x + Math.sin(t) * Math.cos(a) * w, y - Math.cos(t) * w * sy, z + Math.sin(t) * Math.sin(a) * w]; };
  for (let j = 0; j < rows; j++) for (let k = 0; k < seg; k++) { const a = pt(j, k), b2 = pt(j + 1, k), c2 = pt(j + 1, k + 1), d = pt(j, k + 1), l0 = .5 + .5 * (j / rows), l1 = .5 + .5 * ((j + 1) / rows), sw = .35; if (j === 0) g.tri(a, b2, c2, c, [l0, l1, l1], false, [sw, sw, sw]); else if (j === rows - 1) g.tri(a, b2, d, c, [l0, l1, l0], false, [sw, sw, sw]); else g.quad(a, b2, c2, d, c, [l0, l1, l1, l0], false, [sw, sw, sw, sw]); }
}
/** ทรงพุ่มจากแผ่นช่อใบซ้อนสองชั้นรอบแกนทึบ: แสงตกตามทรงกลมจึงดูนุ่ม โคนมืดยอดสว่าง */
/** kinds = แบบช่อใบที่สุ่มใช้: 0 มะม่วง 1 ใบทั่วไป 2 ไผ่ 3 จามจุรี */
function foliage(g: Geo, r: Rng, x: number, y: number, z: number, s: number, c: number, sy = .72, dens = 1, kinds: readonly number[] = [0, 0, 1]): void {
  clump(g, r, x, y, z, s * .7, shade(c, .62), sy); const m0 = g.mat, size = Math.min(1.02, .5 + s * .4), n = Math.max(7, Math.round(26 * s * s / (size * size) * dens)); g.mat = M.card;
  for (let i = 0; i < n; i++) {
    const inner = i % 3 === 0, t = 1 - (i + .5) / n * 1.72, a = i * 2.39996 + r.next() * .8, q = Math.sqrt(Math.max(0, 1 - t * t)), R0 = s * (inner ? .66 : .82) * (.92 + r.next() * .2), nx = q * Math.cos(a), nz = q * Math.sin(a), px = x + nx * R0, py = y + t * R0 * sy, pz = z + nz * R0;
    // แนวผิวของแผ่น: เอียงสุ่มจากแนวรัศมี ปลายช่อชี้ออกและห้อยลงเล็กน้อย
    let fx = nx + (r.next() - .5) * .9, fy = t + .45 + (r.next() - .5) * .7, fz = nz + (r.next() - .5) * .9; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    const b = a + (r.next() - .5) * 1.7; let ux = Math.cos(b), uy = -.25, uz = Math.sin(b); const d = ux * fx + uy * fy + uz * fz; ux -= fx * d; uy -= fy * d; uz -= fz * d; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const rx = uy * fz - uz * fy, ry = uz * fx - ux * fz, rz = ux * fy - uy * fx, h = size * (.82 + r.next() * .4) * .5, col = lin(mixHex(c, r.next() < .07 ? 0xa08f48 : 0x6f8a44, r.next() * .42)), k = (inner ? .74 : 1) * (.74 + .42 * (t * .5 + .5)) * (.86 + r.next() * .3), v = kinds[Math.floor(r.next() * kinds.length)], ay = t + .3; let o = 0;
    for (let e = 0; e < 4; e++) { const su = e === 1 || e === 2 ? 1 : -1, sv = e > 1 ? 1 : -1; g.glow = leafUV(v, e === 1 || e === 2 ? 2 : 0, e > 1 ? 8 : 0); const w = g.v(px + (rx * su + ux * (sv + .35)) * h, py + (ry * su + uy * (sv + .35)) * h, pz + (rz * su + uz * (sv + .35)) * h, nx + fx * .5, ay + fy * .5, nz + fz * .5, col, k * (sv > 0 ? 1.12 : .8), sv > 0 ? .3 : .24); if (!e) o = w; }
    g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  g.glow = 0; g.mat = m0;
}
/** ใบยาวโค้งหนึ่งใบ: ออกจากจุดเดียว ชูขึ้นแล้วโน้มลง พับกลางตามก้าน (ใบกล้วย ทางมะพร้าว) */
function longLeaf(g: Geo, x: number, y: number, z: number, a: number, len: number, wide: number, el0: number, el1: number, fold: number, kind: number, c: number, k: number): void {
  const m0 = g.mat, S = 4, col = lin(c), dx = Math.cos(a), dz = Math.sin(a), b = g.count; g.mat = M.card; let px = x, py = y, pz = z;
  for (let i = 0; i <= S; i++) {
    const t = i / S, el = el0 + (el1 - el0) * t ** 1.15, ce = Math.cos(el), se = Math.sin(el), W = wide * .5, dr = fold * (.35 + t) * W, sw = t * t * .85, l = k * (.72 + .36 * Math.sin(t * 2.4));
    for (let u = 0; u < 3; u++) { const s = u - 1; g.glow = leafUV(kind, u, i * 2); g.v(px - dz * W * s * (1 - fold * .3), py - Math.abs(s) * dr, pz + dx * W * s * (1 - fold * .3), -dx * se * .8 - dz * s * fold * .8, ce * .9 + .35, -dz * se * .8 + dx * s * fold * .8, col, l * (s ? 1 : .92), sw); }
    px += dx * ce * len / S; py += se * len / S; pz += dz * ce * len / S;
  }
  for (let i = 0; i < S; i++) for (let u = 0; u < 2; u++) { const o = b + i * 3 + u; g.i.push(o, o + 1, o + 4, o, o + 4, o + 3, o, o + 4, o + 1, o, o + 3, o + 4); }
  g.glow = 0; g.mat = m0;
}
R.mango = (g, r, v) => { g.cut = 255; g.mat = M.bark; const h = 1.7 + (v % 5) * .12; g.cyl(0, 0, 0, .2, h, 0x6a5440, 7, .13); const c = LEAF[v % 4]; for (let i = 0; i < 3; i++) { const a = i * 2.1 + v; g.rod([0, h - .2, 0], [Math.cos(a) * .8, h + .8, Math.sin(a) * .8], .08, 0x6a5440, 5, .04); } g.mat = M.leaf; foliage(g, r, 0, h + 1.35, 0, 1.35, c); for (let i = 0; i < 5; i++) { const a = i * 1.26 + v; foliage(g, r, Math.cos(a) * 1.05, h + .85 + r.next() * .5, Math.sin(a) * 1.05, .85 + r.next() * .3, mixHex(c, 0x7a9a3a, r.next() * .35)); } if (v & 1) { g.mat = M.plain; for (let i = 0; i < 6; i++) { const a = r.next() * 6.28; g.ball(Math.cos(a) * 1.5, h + .35 + r.next() * .5, Math.sin(a) * 1.5, .07, 0xe8b034, 1.3, 5, 3); } } };
R.raintree = (g, r, v) => { g.cut = 255; g.mat = M.bark; g.cyl(0, 0, 0, .46, 2.6, 0x5a4a3c, 9, .28); const c = LEAF[(v + 1) % 4]; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + v, x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6; g.mat = M.bark; g.rod([0, 2.4, 0], [x, 4.4 + r.next() * .5, z], .16, 0x5a4a3c, 5, .06); g.mat = M.leaf; foliage(g, r, x, 5 + r.next() * .6, z, 1.7 + r.next() * .4, mixHex(c, 0x6a8a3a, r.next() * .4), .5, .6, [3, 3, 1]); } g.mat = M.leaf; foliage(g, r, 0, 5.8, 0, 2.3, c, .5, .6, [3, 3, 1]); };
R.banana = (g, r, v) => {
  g.cut = 255; const n = 2 + (v % 2);
  for (let q = 0; q < n; q++) {
    const a0 = q * 2.3 + v, d = q ? .28 + r.next() * .14 : 0, x = Math.cos(a0) * d, z = Math.sin(a0) * d, h = q ? .75 + r.next() * .7 : 1.75 + r.next() * .5, s = q ? .72 + r.next() * .2 : 1; g.mat = M.bark; g.cyl(x, 0, z, .125 * s, h, 0x8a9650, 8, .07 * s); g.cyl(x, 0, z, .14 * s, h * .3, 0x7a6a40, 8, .11 * s);
    const m = q ? 6 : 8; for (let i = 0; i < m; i++) { const old = i >= m - 2 && !q, a = i * 2.39996 + a0 + r.next() * .3, up = 1.25 - i / m * .75; longLeaf(g, x, h - .06, z, a, (1.7 + r.next() * .45) * s, (.52 + r.next() * .1) * s, old ? .35 : up, old ? -1.5 : -.15 - i / m * .75 - r.next() * .3, .28 + r.next() * .2, 4, old ? mixHex(0x6e6046, 0x4c4030, r.next()) : mixHex(0x567f30, 0x74923a, r.next()), .9 + r.next() * .2); }
    if (q === 0 && v & 2) { const X = x + Math.cos(a0) * .34, Z = z + Math.sin(a0) * .34; g.mat = M.plain; g.rod([x, h, z], [X, h - .1, Z], .025, 0x7a8a40, 5); g.rod([X, h - .1, Z], [X, h - .85, Z], .02, 0x7a8a40, 5); for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const a = i * .9 + j * .4; g.ball(X + Math.cos(a) * .085, h - .24 - j * .11, Z + Math.sin(a) * .085, .032, mixHex(0x9ab040, 0xd8c04a, r.next()), 2.1, 5, 3); } g.ball(X, h - .95, Z, .055, 0x6a2a3a, 1.7, 6, 4); }
  }
};
R.coconut = (g, r, v) => {
  g.cut = 255; g.mat = M.bark; const h = 5 + (v % 6) * .4, bx = ((v >> 3) % 5 - 2) * .22; let px = 0; const N = 6; for (let i = 0; i < N; i++) { const t = (i + 1) / N, nx = bx * t * t * 1.6; g.rod([px, (i * h) / N, 0], [nx, ((i + 1) * h) / N, 0], .17 - i * .012, 0x8a7a66, 7, .15 - i * .012); px = nx; }
  const m = 15; for (let i = 0; i < m; i++) { const a = i * 2.39996 + v, t = i / m, old = i === m - 1; longLeaf(g, px, h - .02, 0, a, 2.35 + r.next() * .4, .95 + r.next() * .15, old ? -.4 : 1.3 - t * 1.25, old ? -1.5 : .1 - t * 1.25 - r.next() * .25, .5 + r.next() * .2, 5, old ? 0x66573e : mixHex(0x4c752c, 0x6f8c3a, r.next() * .8), .9 + r.next() * .2); }
  g.mat = M.plain; for (let i = 0; i < 7; i++) { const a = i * .9; g.ball(px + Math.cos(a) * .21, h - .3 - (i % 2) * .12, Math.sin(a) * .21, .13, i % 3 ? 0x7a9a42 : 0x9a7a3a, 1.15, 7, 5); }
};
R.bamboo = (g, r, v) => { g.cut = 255; for (let i = 0; i < 11; i++) { const a = r.next() * 6.28, d = r.next() * .4, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 3.6 + r.next() * 2.2, lx = x + Math.cos(a) * (.5 + r.next() * .9), lz = z + Math.sin(a) * (.5 + r.next() * .9); g.mat = M.plain; g.sway = .12; g.rod([x, 0, z], [(x + lx) / 2 * .8 + x * .2, h * .6, (z + lz) / 2 * .8 + z * .2], .045, 0x8a9a42, 5, .038); g.rod([(x + lx) / 2 * .8 + x * .2, h * .6, (z + lz) / 2 * .8 + z * .2], [lx, h, lz], .038, 0x9aa84a, 5, .015); g.sway = 0; g.mat = M.leaf; bushy(g, r, lx, h * .82, lz, .75, 0x6a8f34, 5); bushy(g, r, (x + lx) / 2, h * .6, (z + lz) / 2, .6, 0x5f8530, 4); } void v; };
R.bush = (g, r, v) => { g.mat = M.leaf; const c = LEAF[v % 4]; const K = [[1], [1, 3], [1, 0], [3]][v % 4]; foliage(g, r, 0, .3, 0, .44, c, .8, 1.6, K); foliage(g, r, .28, .2, .14, .32, shade(c, 1.1), .8, 1.4, K); if (v & 1) foliage(g, r, -.26, .22, -.12, .32, shade(c, .92), .8, 1.4, K); if (v % 5 === 0) { g.mat = M.plain; for (let i = 0; i < 8; i++) { const a = r.next() * 6.28; g.ball(Math.cos(a) * .38, .35 + r.next() * .25, Math.sin(a) * .38, .045, [0xe84a7a, 0xf0a02a, 0xf4f0e8][v % 3], 1, 5, 3); } } };
R.bike = (g, r, v) => { g.push(); if (v % 4 === 0) g.move(0, .16, 0).rotZ(1.25).move(0, 0, 0); g.add(vehicleBody('moto', [0x8a2a24, 0x2a4a6a, 0x2a2c30, 0x4a6a4a][v % 4], true)); g.pop(); };
R.wreck = (g, r, v) => { g.add(vehicleBody(v % 3 === 0 ? 'pickup' : 'sedan', [0x7a8a92, 0x8a3a2e, 0xb8b4a8, 0x3a4a5a, 0x5a6a4a, 0xa88a4a][v % 6], true)); };
R.tuktuk = (g, r, v) => { g.add(vehicleBody('tuktuk', [0x2a5a9a, 0x2f7a4a][v % 2], true)); };
R.hay = (g, r) => { g.mat = M.bark; g.lathe(0, 0, 0, [[.82, 0, .6], [.86, .3, .8], [.72, .8, .95], [.4, 1.25, 1.05], [.06, 1.5, 1.1]], 0xc9a854, 11); g.mat = M.wood; g.cyl(0, 1.3, 0, .04, .7, 0x6a4a30, 5); void r; };
R.flag = g => { g.cut = 255; g.mat = M.concrete; g.box(0, 0, 0, .8, .24, .8, 0xc9c4b6); g.mat = M.metal; g.cyl(0, .24, 0, .05, 6.8, 0xd8dee0, 7, .03); g.mat = M.fabric; const c = [0xb8282a, 0xf0ece4, 0x26306a, 0x26306a, 0xf0ece4, 0xb8282a]; for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const x0 = i * .36, x1 = x0 + .36, y0 = 5.9 + j * .16, y1 = y0 + .16; g.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], c[j], [1, 1, 1, 1], true, [i / 4, (i + 1) / 4, (i + 1) / 4, i / 4]); } };
R.mast = g => { g.cut = 255; g.mat = M.concrete; g.box(0, 0, 0, 1.6, .3, 1.6, 0xa8a59a); g.mat = M.metal; const H = 22, n = 11; for (let j = 0; j < n; j++) { const y0 = .3 + (j * H) / n, y1 = .3 + ((j + 1) * H) / n, a = .62 * (1 - j / n) + .16, b = .62 * (1 - (j + 1) / n) + .16, c = j % 2 ? 0xe8e4dc : 0xb82a20; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.rod([sx * a, y0, sz * a], [sx * b, y1, sz * b], .04, c, 4); const [tx, tz] = sx === sz ? [sx, -sz] : [-sx, sz]; g.rod([sx * a, y0, sz * a], [tx * b, y1, tz * b], .02, c, 3); g.rod([sx * a, y0, sz * a], [tx * a, y0, tz * a], .02, c, 3); } } g.mat = M.plain; g.glow = GLOW.always; g.ball(0, H + .4, 0, .16, 0xff2a1a, 1, 7, 4, 1); g.glow = 0; g.mat = M.metal; for (const y of [15, 18]) g.push().move(.5, y, 0).rotZ(-PI / 2).cyl(0, 0, 0, .1, .3, 0xd8dee0, 9, .5).pop(); };
R.radio = g => { g.mat = M.metal; g.box(0, 0, -.1, 1.8, .74, .66, 0x4a5a52); g.box(0, .74, -.02, 1.86, .05, .82, 0x2a3230); g.box(-.45, .79, -.2, .8, .66, .4, 0x5f6f66); g.box(.42, .79, -.2, .74, .5, .4, 0x4a5a52); g.mat = M.plain; g.glow = GLOW.power; g.box(-.6, 1.2, .003, .34, .14, .01, 0xf0b04a, { lo: .8 }); g.box(.3, 1.08, .003, .3, .1, .01, 0x6ae08a, { lo: .8 }); g.glow = 0; for (let i = 0; i < 6; i++) g.push().move(-.75 + i * .12, .98, .005).rotX(PI / 2).cyl(0, 0, 0, .035, .03, 0x17181a, 8).pop(); for (let i = 0; i < 4; i++) g.push().move(.18 + i * .15, .92, .005).rotX(PI / 2).cyl(0, 0, 0, .03, .03, 0xc8ced2, 8).pop(); g.box(-.2, .79, .2, .16, .03, .16, 0x23262a); g.rod([-.2, .82, .2], [-.24, 1.08, .24], .01, 0x8a8f94); g.ball(-.24, 1.05, .24, .035, 0x23262a, 1.2, 6, 4); };
R.sign = (g, r, v) => { g.cut = 255; g.mat = M.metal; for (const x of [-.5, .5]) g.rod([x, 0, 0], [x, 2.2, 0], .03, 0x9aa0a4); g.box(0, 1.35, .03, 1.5, .85, .03, v === 0 ? 0x1f6a42 : 0x2a5a9a); };
R.buoy = g => { g.cut = 255; g.mat = M.concrete; for (const x of [-.32, .32]) g.box(x, 0, 0, .16, 2.6, .16, 0xd8cfb8); g.box(0, 1.5, 0, .9, .9, .1, 0x1f6a42); };
R.scare = g => { g.mat = M.wood; g.rod([0, 0, 0], [0, 1.6, 0], .03, 0x7a5a3a); g.rod([-.6, 1.2, 0], [.6, 1.2, 0], .025, 0x7a5a3a); g.mat = M.fabric; g.box(0, .75, 0, .42, .52, .16, 0xb8473a, { tx: 1.1 }); for (const s of [-1, 1]) g.box(s * .4, 1.08, 0, .36, .18, .1, 0xb8473a); g.ball(0, 1.32, 0, .14, 0xd8c08a, 1.1, 7, 5); g.cyl(0, 1.55, 0, .3, .16, 0xc9a854, 10, .02); };
R.watertank = (g, r, v) => { g.mat = M.metal; legs(g, .86, .86, .6, .06, 0x7a8286); g.box(0, .58, 0, .9, .05, .9, 0x8a9296); g.mat = M.plain; g.lathe(0, .63, 0, [[.4, 0, .75], [.42, .08], [.4, .3], [.42, .34], [.4, .6], [.42, .64], [.4, 1], [.3, 1.2], [.12, 1.3], [.001, 1.32]], [0x2a62a8, 0xb8bfc4][v % 2], 12); };
R.cone = g => { g.mat = M.plain; g.box(0, 0, 0, .36, .04, .36, 0x24262a); g.cyl(0, .04, 0, .13, .3, 0xe8641e, 9, .085); g.cyl(0, .34, 0, .085, .12, 0xf0f0ea, 9, .06); g.cyl(0, .46, 0, .06, .18, 0xe8641e, 9, .025); };
R.barrier = g => { g.mat = M.metal; for (const x of [-.75, .75]) { g.rod([x, 0, -.24], [x, .95, 0], .02, 0x8a8f94); g.rod([x, 0, .24], [x, .95, 0], .02, 0x8a8f94); } g.mat = M.plain; for (const y of [.4, .72]) for (let i = 0; i < 6; i++) g.box(-.75 + i * .3, y, 0, .3, .2, .04, i % 2 ? 0xf0ece4 : 0xc8322a); };
R.booth = g => { g.cut = 255; g.mat = M.plaster; g.box(0, 0, 0, .92, .95, .92, 0xe8dfc8); for (const x of [-.42, .42]) for (const z of [-.42, .42]) g.box(x, .95, z, .07, 1.05, .07, 0x8a3a2e); g.box(0, 2, 0, 1.25, .1, 1.25, 0x7a3b2c); g.mat = M.glass; g.box(0, .95, -.42, .8, 1.05, .02, 0x7a9aa0); };
R.spikes = (g, r) => { g.mat = M.plain; for (let i = 0; i < 9; i++) { const x = -.4 + (i % 3) * .4 + (r.next() - .5) * .1, z = -.35 + ((i / 3) | 0) * .35 + (r.next() - .5) * .1, a = r.next() * 6.28, t = .28; g.rod([x, 0, z], [x + Math.cos(a) * t, .62, z + Math.sin(a) * t], .03, 0x9aa84a, 5, .004); } g.mat = M.wood; for (const z of [-.3, .3]) g.rod([-.46, .1, z], [.46, .1, z], .028, 0x7a6a3a); };
R.canline = g => { g.mat = M.wood; for (const x of [-.45, .45]) g.rod([x, 0, 0], [x, .46, 0], .022, 0x9aa84a); g.mat = M.plain; g.rod([-.45, .42, 0], [.45, .42, 0], .006, 0xd8d0b8, 3); for (let i = 0; i < 5; i++) { const x = -.32 + i * .16; g.rod([x, .42, 0], [x, .34, 0], .003, 0xd8d0b8, 3); g.cyl(x, .22, 0, .035, .12, GOODS[i], 7); } };
R.campfire = (g, r) => { g.mat = M.plain; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; g.push().move(Math.cos(a) * .36, 0, Math.sin(a) * .36).rotY(a).box(0, 0, 0, .13, .1 + r.next() * .06, .16, mixHex(0x7a7a74, 0x5a5a56, r.next()), { tx: .75, tz: .75 }).pop(); } g.cyl(0, 0, 0, .3, .02, 0x17130f, 9); g.mat = M.bark; for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; g.rod([Math.cos(a) * .27, .04, Math.sin(a) * .27], [Math.cos(a) * -.05, .26, Math.sin(a) * -.05], .04, 0x4a3322); } };
R.mat = (g, r, v) => { g.mat = M.fabric; const c = [0xb8903a, 0x3a7a8a, 0xa8483a][v % 3]; for (let i = 0; i < 8; i++) g.box(0, .005, -.84 + i * .24, .82, .025, .235, i % 2 ? c : 0xe0d2a8, { lo: 1 }); g.box(0, .03, -.74, .4, .09, .24, 0xe8e0d0, { tx: .85, tz: .7 }); };
R.grave = (g, r) => { g.mat = M.soil; const L = 9, C = 9, P: [number, number, number][][] = []; for (let i = 0; i <= L; i++) { const t = i / L, a = Math.sin(t * PI) ** .45, row: [number, number, number][] = []; for (let j = 0; j <= C; j++) { const u = j / C * 2 - 1, e = i % L && j % C ? 1 : 0; row.push([u * .43 * (.5 + .5 * a) + (r.next() - .5) * .05 * e, e ? .2 * Math.cos(u * 1.45) * a + r.next() * .035 : -.02, .1 + (t - .5) * 1.62 + (r.next() - .5) * .06 * e]); } P.push(row); } for (let i = 0; i < L; i++) for (let j = 0; j < C; j++) { const c = mixHex(0x5f4229, 0x765338, r.next()); g.tri(P[i][j], P[i + 1][j], P[i + 1][j + 1], c); g.tri(P[i][j], P[i + 1][j + 1], P[i][j + 1], c); } for (let i = 0; i < 14; i++) { const a = r.next() * 6.28, x = Math.cos(a) * (.34 + r.next() * .12), z = .1 + Math.sin(a) * (.7 + r.next() * .16); g.push().move(x, 0, z).rotY(r.next() * 3).box(0, 0, 0, .06 + r.next() * .08, .04 + r.next() * .06, .06 + r.next() * .07, mixHex(0x4a3220, 0x6e4e34, r.next()), { tx: .7, tz: .7 }).pop(); } g.mat = M.wood; g.push().move(0, 0, -.84).rotX(-.06 + r.next() * .12).box(0, 0, 0, .3, .62, .035, 0x9a7a54, { bottom: true }).box(0, .1, .02, .22, .3, .004, 0xe0d6bc).pop(); g.mat = M.plain; for (const x of [-.05, 0, .05]) { g.rod([x, .1, -.64], [x * 1.3, .36, -.65], .004, 0xb0402c, 3); g.ball(x * 1.3, .365, -.65, .007, 0xd8d0c0, 1, 4, 3); } g.mat = M.leaf; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.ball(Math.cos(a) * .12, .245, -.38 + Math.sin(a) * .11, .03, i % 3 ? 0xf0a020 : 0xf6f0e0, .8, 5, 3); } };
R.plot = (g, r) => { g.mat = M.soil; g.box(0, -.02, 0, .96, .06, .96, 0x4a3220); for (let i = 0; i < 4; i++) g.box(0, .02, -.36 + i * .24, .92, .09 + r.next() * .02, .16, 0x5a3e28, { tx: .96, tz: .5 }); };
R.torchstand = g => { g.mat = M.plain; g.rod([0, 0, 0], [0, 1.4, 0], .035, 0x9aa84a, 6); for (let i = 0; i < 3; i++) { const a = i * 2.09; g.rod([Math.cos(a) * .22, 0, Math.sin(a) * .22], [0, .5, 0], .018, 0x7a6a3a, 4); } g.mat = M.fabric; g.cyl(0, 1.36, 0, .07, .2, 0x3a2a1e, 7, .09); };
R.baseflag = g => {
  g.mat = M.plain; g.rod([0, 0, 0], [0, 2.62, 0], .034, 0xa8a050, 7, .022); for (let i = 1; i < 7; i++) g.cyl(0, i * .38, 0, .038 - i * .0015, .018, 0x7a7436, 7); g.ball(0, 2.64, 0, .045, 0xd8a02a, 1, 7, 5);
  g.mat = M.concrete; for (let i = 0; i < 8; i++) { const a = i * .785; g.push().move(Math.cos(a) * .24, 0, Math.sin(a) * .24).rotY(a * 1.7).box(0, 0, 0, .2, .13 + (i % 3) * .035, .17, i % 2 ? 0x8d8a80 : 0x77746a, { tx: .8, tz: .78 }).pop(); } g.mat = M.soil; g.cyl(0, 0, 0, .23, .1, 0x5a4028, 8, .1);
  // ผืนธงผ้าส้มแดง ทาสีขาวเป็นรูปบ้าน ปลายผืนสะบัดตามลม
  g.mat = M.fabric; const C = 0xd8472a, X = (i: number): number => .03 + i * .16, w = (i: number): number => Math.sin(i * 1.25) * .035 * i / 5, dy = (i: number): number => -i * i * .0035; for (let i = 0; i < 6; i++) { const s0 = i / 6 * .5, s1 = (i + 1) / 6 * .5; g.quad([X(i), 1.86 + dy(i), w(i)], [X(i + 1), 1.86 + dy(i + 1), w(i + 1)], [X(i + 1), 2.54 + dy(i + 1), w(i + 1)], [X(i), 2.54 + dy(i), w(i)], i === 5 ? shade(C, .86) : C, [.86, .86, 1.06, 1.06], true, [s0, s1, s1, s0]); }
  for (const zz of [.012, -.012]) { const q = (x: number, y: number): [number, number, number] => { const i = (x - .03) / .16; return [x, y + dy(i), w(i) + zz]; }, s: [number, number, number, number] = [.12, .3, .3, .12]; g.quad(q(.32, 1.98), q(.72, 1.98), q(.72, 2.2), q(.32, 2.2), 0xf4efe2, [1, 1, 1, 1], true, s); g.quad(q(.24, 2.2), q(.8, 2.2), q(.52, 2.42), q(.52, 2.42), 0xf4efe2, [1, 1, 1, 1], true, s); }
};
/** ขาตั้งสปอตไลต์ (ตัวโคมหมุนได้ วาดแยก) */
R.spot = g => { g.mat = M.metal; for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; g.rod([Math.cos(a) * .36, 0, Math.sin(a) * .36], [0, .82, 0], .022, 0xd8a02a, 6); g.box(Math.cos(a) * .36, 0, Math.sin(a) * .36, .08, .025, .08, 0x2a2c30); } g.rod([0, .5, 0], [0, 1.4, 0], .03, 0x3a3d42, 7); g.cyl(0, .8, 0, .055, .07, 0x2a2c30, 8); g.mat = M.plain; g.box(.16, 0, -.14, .26, .2, .2, 0x3f6f4a, { tx: .94, tz: .94 }); g.rod([.16, .2, -.14], [.03, .55, 0], .009, 0x1c1d1f, 4); g.rod([.03, .55, 0], [0, 1.38, -.03], .009, 0x1c1d1f, 4); };
/** ตัวโคมสปอตไลต์ จุดหมุนอยู่ที่ก้านเสา หน้าหัน +z */
export function spotHead(on: boolean): Geo {
  const g = new Geo(); g.mat = M.metal; g.box(0, -.02, 0, .52, .05, .05, 0x3a3d42); for (const x of [-.26, .26]) g.box(x, -.02, 0, .035, .3, .05, 0x3a3d42); g.push().move(0, .22, 0).rotX(PI / 2 + .16); g.cyl(0, -.14, 0, .13, .1, 0x2a2c30, 12, .19); g.cyl(0, -.05, 0, .19, .22, 0xd8a02a, 14, .235); g.cyl(0, .165, 0, .245, .03, 0x2a2c30, 14, .245); g.mat = M.glass; g.glow = on ? GLOW.always : GLOW.gloss; g.cyl(0, .175, 0, .205, .025, on ? 0xfff6dc : 0x9aa6aa, 14, .205); g.glow = 0; g.pop(); return g;
}
R.tower = (g, r) => {
  const H = 3, P = .8, wd = 0xa07a48, dk = 0x7a5836, X = [-1, 1]; g.mat = M.wood; for (const x of X) for (const z of X) { g.rod([x * (P + .1), 0, z * (P + .1)], [x * P, H + 1, z * P], .062, dk, 7, .05); g.mat = M.fabric; g.cyl(x * P, H - .16, z * P, .075, .13, 0xc9b482, 8, .075); g.mat = M.wood; }
  const bar = (a: [number, number, number], b: [number, number, number]): void => { g.rod(a, b, .026, shade(wd, .9), 5); }; for (const x of X) { bar([x * .89, .35, -.89], [x * .82, 2.6, .82]); bar([x * .89, .35, .89], [x * .82, 2.6, -.82]); } bar([-.89, .35, -.89], [.82, 2.6, -.82]); bar([.89, .35, -.89], [-.82, 2.6, -.82]);
  for (const z of X) g.box(0, H - .16, z * .72, 1.86, .1, .09, dk); g.mat = M.plank; for (let i = 0; i < 9; i++) g.box(-.84 + i * .21, H - .06, 0, .2, .055, 1.86, mixHex(0xb98f58, 0x8a6238, r.next()), { lo: 1, bottom: true });
  // ราวรอบชั้นบน เว้นช่องบันไดด้านหน้า
  g.mat = M.wood; for (const y of [.42, .9]) { g.rod([-P, H + y, -P], [P, H + y, -P], .03, wd, 6); for (const x of X) g.rod([x * P, H + y, -P], [x * P, H + y, P], .03, wd, 6); for (const x of X) g.rod([x * P, H + y, P], [x * .34, H + y, P], .03, wd, 6); } g.mat = M.plank; for (const x of X) for (let i = 0; i < 3; i++) g.box(x * (P + .035), H + .1 + i * .24, 0, .022, .2, 1.5, mixHex(0xb98f58, 0x8a6238, r.next()), { lo: .95 }); for (let i = 0; i < 3; i++) g.box(0, H + .1 + i * .24, -P - .035, 1.5, .2, .022, mixHex(0xb98f58, 0x8a6238, r.next()), { lo: .95 });
  g.mat = M.wood; for (const x of X) g.rod([x * .24, 0, 1.12], [x * .24, H + .55, .84], .034, dk, 6); for (let i = 1; i < 10; i++) { const y = i * .33, z = 1.12 - .28 * y / 3.55; g.rod([-.25, y, z], [.25, y, z], .022, wd, 5); }
};
R.rug = (g, r, v) => { g.mat = M.fabric; const c = [0x8a2f2a, 0x2f4a6a, 0x6a5a2f][v % 3]; g.box(0, .001, 0, 1.8, .012, 1.8, c, { lo: 1 }); g.box(0, .013, 0, 1.56, .002, 1.56, 0xd8b878, { lo: 1 }); g.box(0, .015, 0, 1.44, .002, 1.44, shade(c, .85), { lo: 1 }); g.push().move(0, .017, 0).rotY(PI / 4).box(0, 0, 0, .7, .002, .7, 0xd8b878, { lo: 1 }).pop(); };
R.lotus = (g, r) => { g.mat = M.leaf; for (let i = 0; i < 5; i++) { const a = r.next() * 6.28, d = r.next() * .4; g.cyl(Math.cos(a) * d, .16, Math.sin(a) * d, .17 + r.next() * .1, .01, 0x4a8a3a, 9); } g.mat = M.plain; for (let i = 0; i < 6; i++) { const a = i * 1.05; g.tri([0, .18, 0], [Math.cos(a) * .09, .34, Math.sin(a) * .09], [Math.cos(a + .7) * .07, .24, Math.sin(a + .7) * .07], 0xe88ab0, [.8, 1.1, 1], true); } };

/** จดหมายที่วางทิ้งไว้ ใหญ่กว่าของจริงเล็กน้อยให้เห็นบนจอมือถือ รูปทรงตามชนิดเอกสาร */
R.note = (g, r, v) => {
  const k = DOCS[v]?.k ?? DK.letter, ink = 0x3a4a6a, lines = (x: number, y: number, w: number, z0: number, n: number, gap = .038, c = ink): void => { for (let i = 0; i < n; i++) { const q = w * (i === n - 1 ? .55 : .84 + r.next() * .16); g.box(x - (w - q) / 2, y, z0 + i * gap, q, .0015, .009, c, { lo: 1 }); } }; g.push().rotY(-.35 + r.next() * .7); g.mat = M.plain;
  if (k === DK.diary) {
    const c = [0x7a3a2a, 0x2f5a6a, 0x3a6a4a, 0x6a4a7a][v & 3]; g.mat = M.fabric; g.box(0, 0, 0, .56, .012, .4, c, { lo: .9 }); g.mat = M.plain; for (const x of [-1, 1]) { g.push().move(x * .13, .012, 0).rotZ(x * .05); g.box(0, 0, 0, .25, .022, .365, 0xf3ecd8, { lo: .8 }); lines(0, .0225, .2, -.14, x < 0 ? 8 : 5); g.pop(); } g.mat = M.wood; g.rod([.02, .05, .13], [.2, .046, .02], .009, 0xd8a02a, 6); g.rod([.2, .046, .02], [.222, .045, .006], .006, 0x2a2420, 5, .001);
  } else if (k === DK.memo) {
    g.mat = M.wood; g.box(0, 0, 0, .33, .012, .46, 0x8a6238, { lo: .85 }); g.mat = M.plain; g.push().move(.004, .012, .012).rotY(.03).box(0, 0, 0, .29, .006, .4, 0xf2efe6, { lo: .9 }); lines(0, .0065, .23, -.13, 8, .036); g.box(.06, .0065, .165, .1, .0015, .035, 0xb03a3a, { lo: 1 }); g.pop(); g.mat = M.metal; g.box(0, .012, -.205, .13, .022, .045, 0xaab0b4); g.cyl(0, .034, -.205, .018, .012, 0x8a9094, 8);
  } else if (k === DK.notice) {
    g.box(0, .001, 0, .36, .006, .48, 0xf4f1e4, { lo: .9 }); g.box(0, .0075, -.17, .3, .0015, .06, 0xb8362c, { lo: 1 }); lines(0, .0075, .28, -.1, 7, .042, 0x2a2c30); for (const x of [-.15, .15]) g.box(x, .0075, -.225, .05, .002, .03, 0xe0d8a8, { lo: 1 });
  } else {
    g.push().move(-.09, .001, .05).rotY(.5).box(0, 0, 0, .3, .006, .2, 0xc9ab7a, { lo: .9 }); g.box(0, .006, -.02, .3, .001, .012, 0xa98a5a, { lo: 1 }); g.pop(); g.push().move(.03, .008, -.01).rotX(-.012); g.box(0, 0, 0, .29, .005, .4, 0xf7f3e6, { lo: .92 }); lines(0, .0055, .23, -.15, 9, .034); g.pop();
  } g.pop();
};
/** กล่องที่มีคนซ่อนของไว้ให้: ลังไม้มัดเชือก มีผ้าคลุมครึ่งหนึ่ง */
R.stash = (g, r, v) => {
  const c = WOODS[v % 5]; g.push().rotY(-.2 + r.next() * .4); g.mat = M.plank; g.box(0, 0, 0, .66, .3, .44, c, { lo: .7 }); g.box(0, .3, 0, .7, .045, .48, shade(c, 1.12)); g.mat = M.metal; for (const x of [-.24, .24]) g.box(x, .04, .222, .05, .24, .012, 0x6a6e70); g.box(0, .24, .232, .09, .1, .02, 0xc9a24a); g.mat = M.fabric; g.box(-.13, .345, 0, .4, .014, .56, CLOTH[(v + 2) % 8], { lo: 1 }); g.box(-.13, .16, .262, .4, .19, .012, shade(CLOTH[(v + 2) % 8], .9), { lo: .85 }); g.box(.12, .345, 0, .035, .02, .5, 0xc9b482); g.box(.12, .02, .236, .035, .33, .014, 0xc9b482); g.pop();
};

export const PROP_IDS = Object.keys(R);
const cacheG = new Map<string, Geo>();
/** โมเดลของวัตถุ (มีแคช) */
export function prop(id: string, v: number): Geo {
  const k = id + ':' + (v & 31);
  let g = cacheG.get(k);
  if (!g) { g = new Geo(); const f = R[id]; if (f) f(g, new Rng((v & 31) * 977 + id.length * 131 + id.charCodeAt(0)), v & 31); cacheG.set(k, g); }
  return g;
}

/** ต้นพืชในแปลงผัก: stage 0-1 */
export function crop(kind: string, st: number, seed: number): Geo {
  const g = new Geo(), r = new Rng(seed + 7); g.mat = M.leaf;
  for (let i = 0; i < 4; i++) {
    const x = -.27 + (i % 2) * .54, z = -.24 + (i >> 1) * .48, h = .08 + st * (kind === 'corn' ? 1.2 : kind === 'chili' ? .55 : .3);
    if (kind === 'corn') { g.rod([x, .1, z], [x, .1 + h, z], .02, 0x6a8f34, 5, .012); for (let k = 0; k < 5; k++) { const a = k * 2.4 + i, y = .1 + h * (.25 + k * .15), l = .16 + st * .2; g.quad([x, y, z], [x + Math.cos(a) * l * .5 - Math.sin(a) * .035, y + .14 * st, z + Math.sin(a) * l * .5 + Math.cos(a) * .035], [x + Math.cos(a) * l, y + .05 * st, z + Math.sin(a) * l], [x + Math.cos(a) * l * .5 + Math.sin(a) * .035, y + .14 * st, z + Math.sin(a) * l * .5 - Math.cos(a) * .035], 0x6f9a38, [.7, 1, 1, 1], true, [0, .3, .6, .3]); } if (st >= 1) { g.mat = M.plain; g.ball(x + .05, .1 + h * .55, z, .045, 0xf2c23a, 2.4, 6, 4); g.mat = M.leaf; } } else {
      bushy(g, r, x, .1, z, .1 + st * (kind === 'pumpkin' ? .3 : .24), kind === 'morning' ? 0x4a9a38 : 0x4f8532, 5 + Math.round(st * 5));
      if (st >= 1) { g.mat = M.plain; if (kind === 'chili') for (let k = 0; k < 5; k++) { const a = k * 1.26 + i; g.rod([x + Math.cos(a) * .13, .32, z + Math.sin(a) * .13], [x + Math.cos(a) * .15, .22, z + Math.sin(a) * .15], .014, 0xd32a1e, 4, .003); } if (kind === 'pumpkin' && i % 2) g.ball(x, .08, z + .14, .14, 0xd9822b, .75, 9, 5); g.mat = M.leaf; }
    }
  }
  return g;
}
