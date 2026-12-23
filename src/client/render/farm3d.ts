/** โมเดลของงานทำมาหากิน: พืชแต่ละระยะ ไม้ผล เล้า ลอบ ราวตาก ไห ของป่า บ่อบาดาล โซลาร์เซลล์ และของที่ถือได้
 *  ทุกชิ้นรวมเข้าเมชของแผนที่แต่ละช่วงตึก ไม่เพิ่มจำนวนครั้งที่วาด */
import { Rng } from '../../shared/rng';
import { Geo, M, mixHex, shade } from './geo';
import { LEAF, bushy, foliage, longLeaf } from './leaves';

const PI = Math.PI, { cos, sin } = Math;
type V3 = [number, number, number];
/** ใบเรียวคู่หนึ่งแผ่นพับกลาง ใช้กับต้นอ่อนและหญ้า */
function blade(g: Geo, x: number, y: number, z: number, a: number, l: number, w: number, up: number, c: number, sw = .3): void {
  const dx = cos(a), dz = sin(a), m: V3 = [x + dx * l * .5, y + up * l * .75, z + dz * l * .5], e: V3 = [x + dx * l, y + up * l * .62, z + dz * l]; g.tri([x, y, z], [m[0] - dz * w, m[1], m[2] + dx * w], [m[0] + dz * w, m[1], m[2] - dx * w], c, [.65, 1, 1], true, [0, sw, sw]); g.tri([m[0] - dz * w, m[1], m[2] + dx * w], e, [m[0] + dz * w, m[1], m[2] - dx * w], c, [1, 1.15, 1], true, [sw, sw * 1.6, sw]);
}
/** ต้นข้าว: กอใบเรียว ออกรวงแล้วเปลี่ยนเป็นสีทองและรวงโน้มลง */
function rice(g: Geo, r: Rng, st: number, n: number): void {
  const c = st >= 1 ? 0xc9a245 : st >= .8 ? 0xa3aa48 : st >= .4 ? 0x5f9a38 : 0x7ab04a, h = .16 + st * .5; g.mat = M.leaf;
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) + .5) / n * .9 - .45 + r.range(-.03, .03), z = (Math.floor(i / n) + .5) / n * .9 - .45 + r.range(-.03, .03), a0 = r.next() * 6.28;
    for (let k = 0; k < 4 + (st > .3 ? 3 : 0); k++) { const a = a0 + k * 1.3, l = h * r.range(.8, 1.1), sp = .03 + st * .05; g.tri([x - sin(a) * .014, 0, z + cos(a) * .014], [x + sin(a) * .014, 0, z - cos(a) * .014], [x + cos(a) * sp * 1.6, l, z + sin(a) * sp * 1.6], shade(c, r.range(.85, 1.15)), [.5, .5, 1.15], true, [0, 0, .5]); }
    if (st >= .8) for (let k = 0; k < 3; k++) { const a = a0 + 1 + k * 2.1, y = h * .95, e = st >= 1 ? .12 : .07; g.rod([x, y * .7, z], [x + cos(a) * e * .6, y, z + sin(a) * e * .6], .004, c, 3, .003); g.rod([x + cos(a) * e * .6, y, z + sin(a) * e * .6], [x + cos(a) * e * 1.5, y - (st >= 1 ? .1 : .03), z + sin(a) * e * 1.5], .018, st >= 1 ? 0xe0b84c : 0xb8bc5a, 4, .005); }
  }
}
const SPOTS: readonly [number, number][] = [[-.27, -.24], [.27, -.24], [-.27, .24], [.27, .24]];
/** พืชในแปลง แยกหน้าตาตั้งแต่ยังเล็ก คืน undefined = ใช้แบบเดิม */
export function farmCrop(kind: string, st: number, seed: number): Geo | undefined {
  const g = new Geo(), r = new Rng(seed * 31 + 7); g.mat = M.leaf;
  if (kind === 'rice') { g.push().move(0, .08, 0); rice(g, r, st, 4); g.pop(); return g; }
  if (kind === 'basil') { for (const [x, z] of SPOTS) { const h = .08 + st * .34; g.mat = M.leaf; g.rod([x, .08, z], [x, .08 + h, z], .012, 0x5a3f52, 4); bushy(g, r, x, .08 + h * .5, z, .1 + st * .17, 0x2f6b34, 5 + Math.round(st * 6)); if (st >= .8) { g.mat = M.plain; for (let k = 0; k < 4; k++) { const a = k * 1.57 + x; g.rod([x + cos(a) * .07, .06 + h, z + sin(a) * .07], [x + cos(a) * .1, .2 + h, z + sin(a) * .1], .011, k & 1 ? 0x8a5a9a : 0x6f4a80, 4, .004); } } } return g; }
  if (kind === 'eggplant') { for (const [x, z] of SPOTS) { const h = .1 + st * .42; g.mat = M.leaf; g.rod([x, .08, z], [x, .08 + h, z], .017, 0x5c6a34, 5, .01); for (let k = 0; k < 4 + st * 5; k++) { const a = k * 2.4 + z, y = .1 + h * (.35 + (k % 4) * .2); blade(g, x, y, z, a, .13 + st * .13, .05 + st * .035, .5, shade(0x5f8a45, r.range(.85, 1.12))); } g.mat = M.plain; if (st >= .6 && st < 1) for (let k = 0; k < 2; k++) g.ball(x + cos(k * 3 + z) * .1, .02 + h * .9, z + sin(k * 3 + z) * .1, .02, 0xb79ad8, 1, 5, 3); if (st >= 1) for (let k = 0; k < 4; k++) { const a = k * 1.57 + .5; g.ball(x + cos(a) * .13, .05 + h * (.35 + (k & 1) * .28), z + sin(a) * .13, .038, k & 1 ? 0xcfe0a0 : 0xe6ecd0, 1, 7, 5); } } return g; }
  if (kind === 'longbean') { const T = .75; g.mat = M.wood; for (const s of [-1, 1]) { for (const z of [-.3, .3]) g.rod([s * .3, .04, z], [s * .04, T + .32, z], .012, 0xb09a62, 4); } g.rod([0, T + .3, -.36], [0, T + .3, .36], .012, 0xb09a62, 4); g.mat = M.leaf; for (const [x, z] of SPOTS) { const top = .1 + st * (T + .1); g.rod([x, .06, z], [x * (1 - st * .8), top, z], .008, 0x5a8a3a, 3); for (let k = 0; k < 3 + st * 7; k++) { const t = (k + .5) / (3 + st * 7), a = k * 2.2 + x * 5; blade(g, x * (1 - st * .8 * t), .06 + (top - .06) * t, z, a, .11 + st * .05, .042, .25, shade(0x5f9a3c, r.range(.85, 1.15))); } g.mat = M.plain; if (st >= .6 && st < 1) for (let k = 0; k < 2; k++) g.ball(x * .4 + cos(k * 3) * .06, top * .7, z + sin(k * 3) * .06, .02, 0xd8b8e8, 1, 5, 3); if (st >= 1) for (let k = 0; k < 5; k++) { const a = k * 1.26 + z, y = .5 + (k % 3) * .16, px = x * .5 + cos(a) * .07, pz = z + sin(a) * .07; g.rod([px, y, pz], [px + cos(a) * .02, y - .34, pz + sin(a) * .02], .009, 0x9cc85a, 4, .005); } g.mat = M.leaf; } return g; }
  // ของเดิมที่ตอนเล็กเคยหน้าตาเหมือนกันหมด
  if (kind === 'morning') { for (let i = 0; i < 9; i++) { const x = (i % 3) * .3 - .3 + r.range(-.03, .03), z = Math.floor(i / 3) * .28 - .28, h = .08 + st * .22; g.rod([x, .08, z], [x + r.range(-.02, .02), .08 + h, z], .007, 0x8fc05a, 3); for (let k = 0; k < 2 + st * 4; k++) blade(g, x, .1 + h * (k + 1) / (3 + st * 4), z, k * 2.3 + i, .1 + st * .06, .018, .6, shade(0x4f9a3a, r.range(.85, 1.15))); } return g; }
  if (kind === 'pumpkin') { for (const [x, z] of SPOTS) { const n = 3 + Math.round(st * 5); for (let k = 0; k < n; k++) { const a = k * 2.4 + x * 3, d = .05 + st * .2 * (k / n + .3), px = x + cos(a) * d, pz = z + sin(a) * d, y = .12 + (k % 3) * .03; g.rod([x, .08, z], [px, y, pz], .008, 0x6f9a3c, 3); const q = .06 + st * .09; g.quad([px - q, y + .02, pz - q * .6], [px - q * .3, y + .05, pz + q], [px + q, y + .02, pz + q * .5], [px + q * .4, y + .04, pz - q], shade(0x4f8a34, r.range(.85, 1.15)), [.9, 1.05, 1, .9], true, [.15, .15, .15, .15]); } g.mat = M.plain; if (st >= .6 && st < 1) g.lathe(x + .1, .13, z, [[.004, 0], [.045, .05]], 0xf0b429, 6); if (st >= .8) { const big = st >= 1; if (big ? x * z > 0 : x < 0) g.ball(x, .06, z + .12, big ? .15 : .07, big ? 0xd9822b : 0x6f9a3c, .75, 9, 5); } g.mat = M.leaf; } return g; }
  if (kind === 'chili') { for (const [x, z] of SPOTS) { const h = .08 + st * .36; g.rod([x, .08, z], [x, .08 + h, z], .011, 0x5f7a34, 4); for (let k = 0; k < 5 + st * 9; k++) blade(g, x, .1 + h * (.3 + (k % 5) * .17), z, k * 2.4 + z * 4, .08 + st * .08, .02, .55, shade(0x457f30, r.range(.85, 1.2))); g.mat = M.plain; if (st >= .6 && st < .8) for (let k = 0; k < 3; k++) g.ball(x + cos(k * 2) * .1, .05 + h, z + sin(k * 2) * .1, .014, 0xf4f4ec, 1, 4, 3); if (st >= .8) for (let k = 0; k < 6; k++) { const a = k * 1.05 + x, y = .16 + h * (.4 + (k & 1) * .3); g.rod([x + cos(a) * .12, y, z + sin(a) * .12], [x + cos(a) * .14, y - .09, z + sin(a) * .14], .013, st >= 1 ? (k % 3 ? 0xd32a1e : 0xe8701e) : 0x6fa03a, 4, .003); } g.mat = M.leaf; } return g; }
  return undefined;
}
/** ใบมะละกอ: ก้านยาวแผ่รอบยอด ปลายก้านเป็นใบแฉก */
function papayaTop(g: Geo, r: Rng, y: number, s: number, n: number): void {
  for (let i = 0; i < n; i++) { const a = i * 2.39996, up = .15 + (i % 3) * .3, l = s * r.range(.75, 1), x = cos(a) * l, z = sin(a) * l, Y = y + up * l; g.mat = M.plain; g.rod([0, y - .02, 0], [x, Y, z], .012 * (s + .4), 0x9ab060, 4, .007); g.mat = M.leaf; for (let k = 0; k < 7; k++) { const b = a + (k - 3) * .62; blade(g, x, Y, z, b, s * .42 * (1 - Math.abs(k - 3) * .09), s * .075, -.22 - .1 * (k % 2), shade(LEAF[i % 4], r.range(1, 1.3)), .4); } }
}
type P = Record<string, (g: Geo, r: Rng, v: number) => void>;
export const FARM_PROPS: P = {
  sapling: (g, r) => { g.mat = M.soil; g.lathe(0, -.01, 0, [[.34, 0], [.27, .06], [.1, .1], [.001, .1]], 0x5a3e28, 10); g.mat = M.wood; g.rod([.16, .02, .1], [.14, .75, .08], .012, 0xa88f58, 4); void r; },
  papayat: (g, r, v) => {
    const h = 1.75 + (v % 4) * .14; g.mat = M.bark; g.cyl(0, 0, 0, .11, h, 0x8f8468, 8, .06); for (let i = 0; i < 9; i++) g.cyl(0, .2 + i * h / 10, 0, .112 - i * .0052, .018, 0x6f6650, 8); g.cut = 255; papayaTop(g, r, h, .95, 11);
    g.mat = M.plain; for (let i = 0; i < 5; i++) { const a = i * 1.26 + v; g.ball(cos(a) * .13, h - .34 - (i & 1) * .12, sin(a) * .13, .082, i === v % 5 ? 0xe09a3a : 0x6f9a42, 1.65, 7, 5); }
  },
  limet: (g, r, v) => {
    const c = mixHex(LEAF[v % 4], 0x3f7a2c, .5); g.mat = M.bark; g.cyl(0, 0, 0, .055, .62, 0x6f6146, 6, .04); for (let i = 0; i < 3; i++) { const a = i * 2.1 + v; g.rod([0, .5, 0], [cos(a) * .34, 1, sin(a) * .34], .026, 0x6f6146, 4, .014); } g.cut = 255; g.mat = M.leaf; foliage(g, r, 0, 1.2, 0, .68, c, .8, 1, [1, 0]); foliage(g, r, .3, .98, .18, .4, shade(c, 1.1), .8, 1, [1, 0]); foliage(g, r, -.28, 1.02, -.16, .4, shade(c, .95), .8, 1, [1, 0]);
    g.mat = M.plain; for (let i = 0; i < 11; i++) { const a = i * 2.4 + v, y = .82 + (i % 5) * .15, q = .5 + (y < 1.3 ? .14 : 0); g.ball(cos(a) * q, y, sin(a) * q, .042, i % 4 ? 0x93c43e : 0xd8d048, 1, 6, 4); }
  },
  ricefield: (g, r) => { g.mat = M.soil; for (let i = 0; i < 4; i++) g.box(-.36 + i * .24, -.03, 0, .12, .035, .92, shade(0x5a4630, r.range(.85, 1.1)), { tx: .6 }); },
};
/** เล้าไก่ยกพื้น หลังคาจาก มีรางอาหารและรังไข่ด้านหน้า */
FARM_PROPS.coop = (g, r) => {
  const w = 0x9a7a4a, d = 0x6f5433; g.mat = M.wood; for (const x of [-.82, .82]) for (const z of [-.72, .62]) g.rod([x, 0, z], [x, 1.18, z], .045, d, 6); g.mat = M.plank; g.box(0, .42, -.05, 1.74, .05, 1.42, w, { lo: .8 }); g.box(0, .47, -.73, 1.7, .62, .04, shade(w, .9)); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.box(s * .84, .47, -.62 + i * .23, .03, .6, .15, shade(w, r.range(.82, 1.1)));
  for (const x of [-.62, -.42, .42, .62]) g.box(x, .47, .62, .13, .6, .03, shade(w, r.range(.85, 1.1))); g.box(0, .98, .62, 1.7, .08, .035, shade(d, 1.1)); g.push().move(0, .16, 1.02).rotX(.62); g.box(0, -.02, -.12, .4, .03, .82, shade(w, .95)); for (let i = 0; i < 5; i++) g.box(0, .01, -.44 + i * .16, .4, .02, .025, d); g.pop();
  g.mat = M.tileroof; for (const s of [-1, 1]) { g.quad([-1.02, 1.62, -.06], [1.02, 1.62, -.06], [1.02, 1.08, s * .94 - .05], [-1.02, 1.08, s * .94 - .05], 0xa08850, [1, 1, .75, .75], true); for (let i = 0; i < 9; i++) { const x = -.94 + i * .235; g.rod([x, 1.63, -.06 + s * .02], [x, 1.08, s * .95 - .05], .022, shade(0x8f7642, r.range(.85, 1.2)), 3); } } g.mat = M.wood; g.rod([-1.04, 1.64, -.06], [1.04, 1.64, -.06], .04, 0x7a6236, 5);
  g.mat = M.plank; g.box(.62, .02, .84, .62, .035, .2, d); for (const z of [.74, .94]) g.box(.62, .05, z, .62, .07, .02, shade(w, .95)); g.mat = M.card; g.mat = M.plain; g.lathe(-.6, .46, .34, [[.16, 0], [.21, .06], [.17, .05], [.02, .02]], 0xc9ab62, 10);
};
/** ลอบไม้ไผ่สานทรงกระบอก จมน้ำครึ่งตัว ผูกกับหลักไม้ */
FARM_PROPS.fishtrap = (g, r) => {
  const c = 0xb99a5a; g.mat = M.wood; g.rod([.38, -.3, .3], [.33, .72, .26], .026, 0x8a7446, 5); g.push().move(0, .03, 0).rotY(.5); for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI, y = sin(a) * .19, z = cos(a) * .19; g.rod([-.4, y, z], [.3, y, z], .011, shade(c, r.range(.8, 1.15)), 3); g.rod([.3, y, z], [.46, y * .25, z * .25], .01, shade(c, .9), 3); } for (const x of [-.4, -.17, .07, .3]) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, b = (i + 1) / 10 * 2 * PI; g.rod([x, sin(a) * .2, cos(a) * .2], [x, sin(b) * .2, cos(b) * .2], .013, 0x8f7440, 3); } g.pop(); g.mat = M.fabric; g.rod([.33, .5, .26], [.05, .2, .06], .009, 0xd8cda8, 3); g.mat = M.plain; g.ball(-.3, .02, -.36, .05, 0xe05a2a, 1, 7, 5);
};
/** ต้นอ่อนของไม้ผลแต่ละชนิด */
function sapling(g: Geo, r: Rng, k: string, st: number): void {
  if (k === 'papaya') { const h = .18 + st * 1.3; g.mat = M.bark; g.cyl(0, .05, 0, .02 + st * .055, h, 0x8f9a68, 7, .014 + st * .03); papayaTop(g, r, .05 + h, .2 + st * .6, 5 + Math.round(st * 5)); }
  else if (k === 'banana') { const h = .16 + st * 1.1; g.mat = M.plain; g.cyl(0, .04, 0, .035 + st * .07, h, 0x9ab05a, 8, .02 + st * .04); const n = 2 + Math.round(st * 5); for (let i = 0; i < n; i++) longLeaf(g, 0, .02 + h, 0, i * 2.4 + r.next(), .28 + st * .95, .1 + st * .26, 1.25 - (i % 3) * .25, -.5, .25, 4, 0x6f9a3a, 1); }
  else { const h = .14 + st * .5; g.mat = M.bark; g.cyl(0, .05, 0, .012 + st * .03, h, 0x6f6146, 5, .008 + st * .02); g.mat = M.leaf; if (st < .6) bushy(g, r, 0, .05 + h * .7, 0, .14 + st * .3, 0x4f8a34, 6 + Math.round(st * 8)); else foliage(g, r, 0, .1 + h, 0, .2 + st * .32, 0x4a7f30, .85, 1.2, [1, 0]); }
}
/** วัตถุที่หน้าตาเปลี่ยนตามสถานะ (วาดทับตัวฐาน) */
export const LOOKS = new Set(['sapling', 'ricefield', 'coop', 'fishtrap']);
export function farmLook(id: string, k: string, st: number, seed: number): Geo {
  const g = new Geo(), r = new Rng(seed * 17 + 3);
  if (id === 'ricefield') rice(g, r, st, 5); else if (id === 'sapling') sapling(g, r, k.slice(2), st);
  else if (id === 'fishtrap') { g.mat = M.plain; const n = +k[1]; for (let i = 0; i < n; i++) { g.push().move(-.2 + i * .16, .1 + (i & 1) * .03, .05 - i * .06).rotY(.5 + i * .4).rotZ(PI / 2 - .3); g.lathe(0, -.09, 0, [[.004, 0], [.03, .05], [.032, .1], [.006, .18]], i & 1 ? 0x5f6a4a : 0x9fb0b8, 6); g.pop(); } }
  else if (id === 'coop') { g.mat = M.plain; if (k[1] === '1') for (let i = 0; i < 4; i++) g.ball(-.6 + cos(i * 1.6) * .07, .5, .34 + sin(i * 1.6) * .07, .032, i & 1 ? 0xe8c8a0 : 0xf2e8d8, 1.25, 7, 5); if (k[2] === '1') { g.box(.62, .055, .84, .58, .035, .17, 0xd8b45a, { tx: .95 }); for (let i = 0; i < 10; i++) g.box(.38 + i * .053, .09, .8 + (i % 3) * .04, .022, .012, .014, i % 2 ? 0xe8cc7a : 0xb8923a); } }
  return g;
}

// ───────────── ของที่ถือได้ ─────────────
export const FARM_SHAPES: Record<string, (g: Geo, a: number, b: number, c: number) => void> = {
  beans: (g, a) => { g.mat = M.plain; for (let i = 0; i < 7; i++) { const x = (i - 3) * .012, b = Math.abs(i - 3) * .004; g.rod([x - .02, .012 + b, -.2], [x, .02 + b, 0], .0085, shade(a, .85 + (i % 3) * .13), 5); g.rod([x, .02 + b, 0], [x + .03, .012 + b, .2], .0085, shade(a, .85 + (i % 3) * .13), 5, .005); } g.mat = M.fabric; g.box(0, 0, -.02, .1, .045, .03, 0xd8b04a); },
  gourd: (g, a, b) => { g.mat = M.plain; g.push().move(0, .075, 0).rotZ(PI / 2 - .12); g.lathe(0, -.19, 0, [[.012, 0], [.05, .04], [.078, .14], [.07, .24], [.036, .34], [.01, .38]], a, 11); g.lathe(0, -.15, 0, [[.066, .06], [.0795, .12], [.076, .18]], b, 11); g.pop(); g.cyl(.2, .1, 0, .008, .03, 0x6a5a34, 5); },
  limes: (g, a) => { g.mat = M.plain; for (const [x, z, k] of [[-.035, 0, 1], [.035, .012, .9], [.002, -.05, 1.1], [.004, .052, 1.05]]) { g.ball(x, 0, z, .032, shade(a, k), 1.02, 9, 6); g.cyl(x, .062, z, .006, .006, 0x6a7a34, 5); } },
  grain: (g, a) => { g.mat = M.fabric; g.lathe(0, 0, 0, [[.1, 0, .7], [.12, .05], [.108, .12], [.118, .14], [.102, .135]], 0xb99a62, 11); g.mat = M.plain; g.lathe(0, .115, 0, [[.104, 0], [.07, .03], [.001, .05]], a, 11); for (let i = 0; i < 14; i++) { const t = i * 2.4, q = .02 + (i % 5) * .018; g.box(cos(t) * q, .145 - q * .35, sin(t) * q, .02, .008, .007, i % 3 ? shade(a, 1.18) : shade(a, .8)); } },
  sprig: (g, a, b) => { g.mat = M.soil; g.ball(0, 0, 0, .06, b, .85, 8, 5); g.mat = M.plain; g.rod([0, .08, 0], [.01, .24, 0], .012, shade(a, .8), 5, .006); g.mat = M.leaf; for (let i = 0; i < 6; i++) blade(g, .005, .13 + i * .02, 0, i * 2.4, .12, .024, .9 - (i % 3) * .3, shade(a, .9 + (i % 3) * .12), 0); },
  /** ไก่หรือเป็ดในตะกร้าสานหิ้ว */ bird: (g, a, b) => { g.mat = M.mesh; g.mat = M.wood; g.lathe(0, 0, 0, [[.1, 0, .7], [.13, .04], [.14, .09], [.135, .1], [.12, .09]], 0xc0a060, 12); for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * PI; g.rod([cos(t) * .128, .03, sin(t) * .128], [cos(t) * .14, .1, sin(t) * .14], .006, 0x97793f, 3); } g.rod([-.13, .1, 0], [-.07, .3, 0], .007, 0x97793f, 4); g.rod([.13, .1, 0], [.07, .3, 0], .007, 0x97793f, 4); g.rod([-.07, .3, 0], [.07, .3, 0], .007, 0x97793f, 4); g.mat = M.plain; g.push().move(0, .05, -.01); g.ball(0, 0, 0, .092, a, .95, 9, 6); g.push().move(0, .11, -.075).rotX(-.7); g.tri([-.03, 0, 0], [.03, 0, 0], [0, .11, -.03], b, [.8, .8, 1.1], true); g.tri([-.045, 0, .01], [.01, 0, .01], [-.03, .09, -.02], shade(a, .7), [.8, .8, 1.1], true); g.pop(); g.cyl(0, .09, .055, .034, .09, shade(a, 1.12), 7, .024); g.ball(0, .165, .062, .03, shade(a, 1.15), 1, 8, 5); g.tri([-.01, .19, .086], [.01, .19, .086], [0, .185, .125], 0xe8b040, [1, 1, 1], true); if (b !== 0xe0a030) { g.box(0, .222, .062, .008, .025, .04, 0xd0281e, { tz: .5 }); g.box(0, .168, .09, .012, .02, .008, 0xd0281e); } for (const s of [-1, 1]) g.box(s * .026, .195, .078, .006, .008, .008, 0x141414); g.pop(); },
  prawn: (g, a, b) => { g.mat = M.plain; let x = -.07, y = .02; for (let i = 0; i < 6; i++) { g.ball(x, y - .012, 0, .026 - i * .0028, shade(a, 1 - i * .04), 1, 7, 5); x += .03; y = .02 + Math.max(0, .02 - (i - 2.5) ** 2 * .003); } g.tri([x - .01, .02, 0], [x + .04, .016, .03], [x + .04, .016, -.03], b, [1, 1, 1], true); for (const s of [-1, 1]) { g.rod([-.08, .03, s * .01], [-.2, .05, s * .05], .0035, b, 3, .002); g.rod([-.05, .012, s * .02], [-.14, .008, s * .085], .006, b, 4); g.rod([-.14, .008, s * .085], [-.2, .01, s * .07], .009, b, 4, .003); for (let i = 0; i < 3; i++) g.rod([-.03 + i * .03, .014, s * .015], [-.02 + i * .03, 0, s * .055], .003, b, 3); } },
  crab: (g, a, b) => { g.mat = M.plain; for (const [x, z, k] of [[0, 0, 1], [.12, .07, .85]] as const) { g.ball(x, .012, z, .048 * k, shade(a, k), .55, 9, 5); for (const s of [-1, 1]) { g.rod([x + s * .035 * k, .025, z + .03 * k], [x + s * .07 * k, .02, z + .065 * k], .009 * k, b, 4); g.ball(x + s * .07 * k, .008, z + .078 * k, .019 * k, b, .8, 6, 4); for (let i = 0; i < 3; i++) g.rod([x + s * .04 * k, .025, z - i * .02 * k], [x + s * .085 * k, 0, z - (.01 + i * .026) * k], .005 * k, shade(b, .85), 3); } } },
  worm: (g, a) => { g.mat = M.plain; for (let k = 0; k < 3; k++) { let x = -.09, z = k * .035 - .03; for (let i = 0; i < 6; i++) { const X = x + .032, Z = k * .035 - .03 + (i % 2 ? -.012 : .016); g.rod([x, .008, z], [X, .008, Z], .0075, shade(a, i === 2 ? 1.25 : .9 + k * .1), 5); x = X; z = Z; } } },
  heap: (g, a) => { g.mat = M.soil; g.lathe(0, 0, 0, [[.13, 0], [.11, .035], [.05, .075], [.001, .085]], a, 9); for (let i = 0; i < 6; i++) { const t = i * 1.05; g.ball(cos(t) * .085, .012, sin(t) * .085, .032, shade(a, .85 + (i % 3) * .15), .8, 6, 4); } for (let i = 0; i < 4; i++) g.rod([cos(i * 2) * .03, .07, sin(i * 2) * .03], [cos(i * 2) * .09, .095, sin(i * 2) * .09], .003, 0xb8a05a, 3); },
};
