/** โมเดลของพื้นที่รอบนอก: ป่า หมู่บ้าน ค่ายทหาร ท่าเรือ โรงงาน (จุดกำเนิดกลางฐาน หลังหัน -z หน้าหัน +z เหมือน props.ts) */
import { Geo, M, lin, shade, mixHex } from './geo';
import type { Rng } from '../../shared/rng';
import { LEAF, bushy, foliage, longLeaf } from './leaves';

type Fn = (g: Geo, r: Rng, v: number) => void;
type P3 = [number, number, number];
export const OUTER: Record<string, Fn> = {};
const R = OUTER, PI = Math.PI;
const OLIVE = 0x5a6440, WOOD = 0x8a5a33;

/** ก้อนหิน/ผาหินปูน: ฐานกว้างเป็นสี่เหลี่ยมมน ผิวเป็นร่องตั้ง ใช้จุดร่วมกันจึงดูนุ่ม ด้านบนมีมอส */
const ROUND: readonly number[] = [1, 1.04, .98, .82, .5, 0], TOWER: readonly number[] = [1, .97, .98, .9, .92, .8, .74, .5, 0];
export function stone(g: Geo, r: Rng, x: number, z: number, sx: number, h: number, sz: number, c: number, moss = .5, seg = 9, prof = ROUND, sq = 3): void {
  const N = prof.length - 1, off = r.next() * 6.28, H = r.int(1, 9999), hash = (i: number, j: number): number => (Math.imul((i + 7) * 73856093 ^ (j + 3) * 19349663 ^ H * 83492791, 2654435761) >>> 0) / 4294967296, groove: number[] = [], s = g.count, P: P3[] = [];
  for (let i = 0; i < seg; i++) groove.push(.84 + hash(i, 77) * .3);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= seg; i++) {
    const k = i % seg, a = k / seg * PI * 2 + off, ca = Math.cos(a), sa = Math.sin(a), e = (Math.abs(ca) ** sq + Math.abs(sa) ** sq) ** (-1 / sq), q = prof[j] * e * (j === N ? 0 : groove[k] * (.88 + hash(k, j) * .24)), t = j / N, y = j === 0 ? -.12 : (1 - (1 - t) ** 1.5) * h * (j === N ? 1 : .93 + hash(k, j + 40) * .14); P.push([x + ca * q * sx, y, z + sa * q * sz]);
  }
  const at = (j: number, i: number): P3 => P[j * (seg + 1) + ((i % seg) + seg) % seg]; g.mat = M.soil;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= seg; i++) {
    const p = at(j, i), u = at(j, i + 1), v = at(j, i - 1), up = at(Math.min(N, j + 1), i), dn = at(Math.max(0, j - 1), i), ax = u[0] - v[0], ay = u[1] - v[1], az = u[2] - v[2], bx = up[0] - dn[0], by = up[1] - dn[1], bz = up[2] - dn[2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const l = Math.hypot(nx, ny, nz); if (j === N || l < 1e-5) { nx = 0; ny = 1; nz = 0; } else { nx /= l; ny /= l; nz /= l; }
    const k = i % seg, streak = hash(k, 5), col = mixHex(mixHex(shade(c, .8 + streak * .42), 0xb8a888, hash(k, j + 9) * .3), 0x58663a, Math.max(0, Math.min(1, (ny - .45) * 2)) * moss * (.4 + hash(k, j) * .6)); g.v(p[0], p[1], p[2], nx, Math.max(-.2, ny), nz, lin(col), j === 0 ? .6 : (.84 + .3 * (j / N)) * (.9 + hash(k, j + 60) * .2));
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < seg; i++) { const q = s + j * (seg + 1) + i; g.i.push(q, q + seg + 2, q + 1, q, q + seg + 1, q + seg + 2); }
}
/** ท่อนกลมนอนตามแกน x หัวท้ายเห็นเนื้อไม้ */
function trunk(g: Geo, x0: number, x1: number, y: number, z: number, r: number, c: number, seg = 7): void {
  g.mat = M.bark; g.rod([x0, y, z], [x1, y, z], r, c, seg, r * .94); g.mat = M.wood;
  for (const s of [0, 1]) { g.push().move(s ? x1 : x0, y, z).rotZ(s ? -PI / 2 : PI / 2); g.cyl(0, 0, 0, r * .95, .012, 0xc79a62, seg, r * .93, { lo: 1 }); g.pop(); }
}
/** แผ่นสี่เหลี่ยมตั้งหันหน้าไปทาง x */
const sideRect = (g: Geo, x: number, y0: number, y1: number, z0: number, z1: number, c: number, s: number): void => { if (s > 0) g.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], c); else g.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], c); };
const face = (g: Geo, x0: number, x1: number, y0: number, y1: number, z: number, c: number, s: number): void => { if (s > 0) g.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c); else g.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], c); };

// ───── ป่าเขา ─────
const LIME = [0x86847a, 0x7a786e, 0x929082, 0x6f6f66];
R.rock = (g, r, v) => { const c = LIME[v % 4]; stone(g, r, v & 1 ? -.1 : .08, 0, .86, .85 + (v % 3) * .18, .8, c, .7, 10); stone(g, r, v & 2 ? .6 : -.6, .56, .36, .42, .34, shade(c, .92), .5, 7); if (v & 4) stone(g, r, .56, -.6, .3, .3, .28, shade(c, 1.05), .4, 7); if (v % 5 === 0) bushy(g, r, -.5, .1, .62, .34, LEAF[v % 4], 7); };
R.cliff = (g, r, v) => {
  g.cut = 255; const c = LIME[(v + 1) % 4], h = 4.4 + (v % 5) * .55, s = v & 1 ? 1 : -1, q = v & 2 ? 1 : -1;
  stone(g, r, 0, 0, 2.02, h * .78, 2.02, c, .6, 14, TOWER, 5); stone(g, r, s * .55, q * .45, 1.42, h, 1.36, mixHex(c, 0xa8a392, .3), .9, 11, TOWER, 4); stone(g, r, -s * 1.05, -q * .95, 1.12, h * .52, 1.1, shade(c, .95), .8, 9, TOWER, 4); stone(g, r, -s * 1.5, q * 1.45, .72, .9, .7, shade(c, .9), .7, 8);
  g.mat = M.leaf; foliage(g, r, s * .55, h + .15, q * .45, .85, LEAF[v % 4], .62, .9, [1, 0]); bushy(g, r, -s * 1.05, h * .5, -q * .95, .7, LEAF[(v + 2) % 4], 9); bushy(g, r, -s * 1.2, h * .72, q * .9, .5, LEAF[(v + 1) % 4], 6);
};
R.teak = (g, r, v) => {
  g.cut = 255; const h = 6.4 + (v % 6) * .5, bx = ((v >> 2) % 3 - 1) * .22, c = [0x5f7a35, 0x6d8238, 0x567034, 0x7c8640][v % 4]; g.mat = M.bark; g.cyl(0, 0, 0, .3, .5, 0x8f8068, 8, .2, { cap: false }); g.rod([0, .4, 0], [bx, h, 0], .2, 0x9a8a70, 7, .1); g.rod([bx, h, 0], [bx * 1.5, h + 2, .1], .1, 0x9a8a70, 5, .03);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + v, y = h - .7 + i * .55, l = 1.05 - i * .16; g.mat = M.bark; g.rod([bx, y - .3, 0], [bx + Math.cos(a) * l, y + .3, Math.sin(a) * l], .05, 0x9a8a70, 4, .025); foliage(g, r, bx + Math.cos(a) * l, y + .5, Math.sin(a) * l, 1.02 - i * .1, mixHex(c, 0x8f9a48, r.next() * .35), .7, .62, [1, 1, 0]); }
  foliage(g, r, bx * 1.4, h + 1.75, .05, 1.05, c, .82, .7, [1, 1, 0]);
};
R.log = (g, r, v) => {
  const c = [0x6e5a44, 0x5d4d3c, 0x7a6850][v % 3]; trunk(g, -1.4, 1.38, .27, 0, .27, c, 8); g.mat = M.bark; g.rod([.35, .4, .1], [.55, .92, .3], .06, c, 5, .03); g.rod([-.6, .36, -.12], [-.75, .7, -.42], .05, c, 5, .025);
  g.mat = M.soil; for (let i = 0; i < 5; i++) { const x = -1 + i * .28 + r.next() * .1, q = .1 + r.next() * .07; g.push().move(x, .47, (r.next() - .5) * .14).scale(1.4, .5, 1); g.ball(0, 0, 0, q, mixHex(0x4f6430, 0x66783a, r.next()), 1, 6, 3); g.pop(); } g.mat = M.plain; for (let i = 0; i < 4; i++) { const x = .5 + r.next() * .7; g.cyl(x, .2 + r.next() * .14, .25 + r.next() * .03, .025, .06, 0xe8dcc0, 5, .02); g.ball(x, .26 + r.next() * .1, .27, .055, 0xc77a3a, .6, 6, 3); }
};
R.stump = (g, r, v) => { const c = 0x74604a, h = .3 + (v % 4) * .06; g.mat = M.bark; for (let i = 0; i < 5; i++) { const a = i * 1.26 + r.next() * .5; g.rod([Math.cos(a) * .44, 0, Math.sin(a) * .44], [Math.cos(a) * .15, h * .7, Math.sin(a) * .15], .085, c, 5, .1); } g.cyl(0, 0, 0, .34, h, c, 9, .28); g.mat = M.wood; g.cyl(0, h, 0, .27, .012, 0xc79a62, 9, .27, { lo: 1 }); g.cyl(0, h + .012, 0, .15, .003, 0xa87a48, 8, .15, { lo: 1 }); if (v & 1) { g.mat = M.wood; g.push().move(.05, h + .05, .02).rotZ(.7).rotY(.4).box(0, 0, 0, .04, .5, .035, WOOD).pop(); g.mat = M.metal; g.push().move(-.02, h + .02, .02).rotY(.4).box(0, 0, 0, .05, .1, .17, 0x8a9296).pop(); } };
R.fern = (g, r, v) => { const n = 7 + v % 3, c = [0x5c8434, 0x4c7430, 0x6e9440][v % 3]; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r.next() * .5; longLeaf(g, 0, .02, 0, a, .62 + r.next() * .3, .34, 1.15 + r.next() * .2, -.45 - r.next() * .4, .3, 5, mixHex(c, 0x8fa048, r.next() * .4), .85 + r.next() * .25); } };
R.mound = (g, r, v) => {
  g.mat = M.soil; const c = [0x7a5236, 0x6c4830, 0x865c3e][v % 3], one = (x: number, z: number, q: number, h: number): void => { g.push().move(x, 0, z).rotZ((r.next() - .5) * .14).rotX((r.next() - .5) * .14); g.lathe(0, 0, 0, [[q * 1.25, 0, .6], [q, h * .22, .78], [q * .82, h * .5, .9], [q * .56, h * .78, 1], [q * .2, h * .97, 1.08], [.001, h, 1.1]], c, 7); g.pop(); };
  one(0, 0, .48, 1.3 + (v % 4) * .12); one(.34, .2, .28, .8); one(-.3, .26, .24, .58); if (v % 3 === 1) one(-.16, -.36, .26, .95);
  // จอมปลวกที่ชาวบ้านนับถือ ผูกผ้าสามสีไว้
  if (v % 4 === 0) { g.mat = M.fabric; [0xa8382e, 0xc9ac4a, 0x3f7a55].forEach((k, i) => g.cyl(0, .46 + i * .09, 0, .45 - i * .03, .09, k, 9, .42 - i * .03, { cap: false, lo: .9 })); g.mat = M.plain; for (let i = 0; i < 3; i++) g.cyl(.1 + i * .06, 0, .62, .008, .2, 0xb8402a, 4); }
};

// ───── ค่ายพักและค่ายทหาร ─────
R.tent = (g, r, v) => {
  const army = v % 8 === 7, c = army ? OLIVE : [0x2f7fa8, 0xd8762a, 0x3f8a55, 0xc9a23a, 0x8a4a8a, 0x2a5a8f, 0xb8473a][v % 7], H = 1.42, X = .92, Z = 1.32, e = .12, wear = (k: number): number => shade(c, k); g.mat = M.fabric;
  for (const s of [-1, 1]) { const m: P3 = [s * X * .53, H * .48, 0], q = (z0: number, z1: number): void => { const sag = .05; const a: P3 = [s * X, .02, z0], b: P3 = [s * X, .02, z1], p: P3 = [m[0] - s * sag, m[1] - sag, z0], u: P3 = [m[0] - s * sag, m[1] - sag, z1], t0: P3 = [0, H - (z0 ? 0 : .06), z0], t1: P3 = [0, H - (z1 ? 0 : .06), z1]; if (s > 0) { g.quad(b, a, p, u, wear(.86), [.7, .7, .92, .92], true); g.quad(u, p, t0, t1, wear(1.02), [.92, .92, 1.1, 1.1], true); } else { g.quad(a, b, u, p, wear(.8), [.7, .7, .92, .92], true); g.quad(p, u, t1, t0, wear(.95), [.92, .92, 1.1, 1.1], true); } }; q(-Z, 0); q(0, Z); }
  g.tri([X, .02, -Z], [-X, .02, -Z], [0, H, -Z], wear(.74), [.7, .7, 1], true); for (const s of [-1, 1]) g.tri([s * X, .02, Z], [s * X * .52, .02, Z + .22], [0, H, Z], wear(.9), [.7, .7, 1], true);
  g.quad([-X + e, .015, Z - e], [X - e, .015, Z - e], [X - e, .015, -Z + e], [-X + e, .015, -Z + e], army ? 0x4a4c36 : 0x6a6a72); g.box(-.3, .02, -.2, .56, .1, 1.7, army ? 0x6a7048 : [0x8a3a3a, 0x3a5a8a, 0x5a6a3a][v % 3], { tx: .94, tz: .97 }); g.box(-.3, .1, -.86, .4, .09, .26, 0xd8d2c0, { tx: .8, tz: .7 }); g.box(.46, .02, -.5, .34, .36, .3, army ? 0x4a5232 : 0x7a4a2a, { tx: .8, tz: .8 });
  g.mat = M.metal; for (const z of [-Z, Z]) g.rod([0, 0, z], [0, H + .06, z], .016, 0xb8bfc4, 5); g.mat = M.plain; for (const s of [-1, 1]) for (const z of [-Z, Z]) { g.rod([s * X * .5, H * .5, z], [s * (X + .06), .02, z + Math.sign(z) * .16], .005, 0xe8e2d0, 3); }
};
/** ถุงทรายนิ่ม ๆ ทรงหมอน */
function pillow(g: Geo, w: number, h: number, d: number, c: number): void {
  const col = lin(c), s = g.count, J: [number, number, number, number][] = [[.7, 0, -.4, .5], [1, .3, 0, .74], [1, .62, .35, .95], [.74, .94, 1.6, 1.04], [.02, 1, 3, 1.08]]; for (const [q, y, ny, k] of J) for (let i = 0; i <= 8; i++) { const a = i / 8 * PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = (ca ** 4 + sa ** 4) ** -.25 * q; g.v(ca * e * w / 2, y * h, sa * e * d / 2, ca, ny, sa, col, k); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const q = s + j * 9 + i; g.i.push(q, q + 9, q + 10, q, q + 10, q + 1); }
}
R.sandbag = (g, r, v) => { g.mat = M.fabric; const c = [0x86795a, 0x7c7152, 0x918464][v % 3], bag = (x: number, y: number, z: number, a: number): void => { g.push().move(x, y, z).rotY(a + (r.next() - .5) * .16); pillow(g, .56, .21, .34, shade(c, .84 + r.next() * .28)); g.pop(); }; for (let y = 0; y < 4; y++) { const n = y % 2 ? 3 : 4; for (let i = 0; i < n; i++) if (y < 3 || i !== v % 4) bag((i - (n - 1) / 2) * .485, y * .185, (r.next() - .5) * .05, 0); } for (const x of [-.55, .6]) bag(x, 0, .31, .2); };
/** ล้อคู่หลังรถใหญ่ */
const axle = (g: Geo, x: number, z: number, q: number, w: number, dual = false): void => { for (const s of [-1, 1]) { g.wheel(s * x, q, z, q, w); if (dual) g.wheel(s * (x - w - .04), q, z, q, w); } };
R.army6 = (g, r, v) => {
  const c = [0x59633f, 0x646c48, 0x4e5838][v % 3], d = shade(c, .55); axle(g, .98, 2.35, .5, .3); axle(g, .98, -.95, .5, .28); axle(g, .98, -2.15, .5, .28); g.mat = M.metal; g.box(0, .55, -.2, .9, .22, 6.3, 0x26281f);
  g.mat = M.metal; g.box(0, .78, 2.55, 1.7, .66, 1.25, c, { tx: .92, tz: .96 }); g.box(0, 1.42, 2.55, 1.5, .06, 1.15, shade(c, 1.12)); g.mat = M.rust; for (const s of [-1, 1]) { g.box(s * .96, .98, 2.35, .42, .1, 1.35, shade(c, .92)); g.box(s * .98, .74, 1.62, .34, .26, .1, d); } g.box(0, .66, 3.24, 2.24, .22, .16, d); g.mat = M.metal; for (let i = 0; i < 6; i++) g.box(-.45 + i * .18, .92, 3.185, .06, .42, .03, 0x22241c);
  g.mat = M.plain; for (const s of [-1, 1]) g.push().move(s * .66, 1.12, 3.17).rotX(PI / 2).cyl(0, 0, 0, .13, .06, 0xd8d2b0, 9, .13, { lo: 1 }).pop();
  g.mat = M.rust; g.box(0, .78, 1.42, 2.16, .78, 1.12, c, { lo: .75 }); for (const s of [-1, 1]) for (const z of [.9, 1.92]) g.box(s * 1.02, 1.56, z, .09, .72, .09, c); g.mat = M.metal; g.box(0, 2.26, 1.42, 2.16, .1, 1.2, shade(c, 1.05), { bottom: true }); g.mat = M.glass; face(g, -.96, .96, 1.58, 2.24, 1.95, 0x18201f, 1); face(g, -.96, .96, 1.58, 2.24, .88, 0x18201f, -1);
  g.mat = M.rust; g.box(0, .92, -1.72, 2.3, .1, 4.1, shade(c, .8)); for (const s of [-1, 1]) g.box(s * 1.12, 1.02, -1.72, .07, .52, 4.1, c); g.box(0, 1.02, .31, 2.3, .62, .07, c); if (v & 1) g.box(0, 1.02, -3.76, 2.3, .52, .07, c); else g.box(0, .5, -3.8, 2.3, .52, .07, shade(c, .9));
  // ผ้าใบคลุมหลัง ขาดเป็นช่อง
  g.mat = M.fabric; const t = [0x6a6e4c, 0x5d6340, 0x757552][v % 3], N = 5, arc = (i: number): [number, number] => { const a = i / N * PI; return [-Math.cos(a) * 1.14, 1.52 + Math.sin(a) ** .72 * 1.18]; }; for (let k = 0; k < 4; k++) { const z0 = .28 - k * 1.01, z1 = z0 - 1.01; for (let i = 0; i < N; i++) { if ((k * 5 + i + v) % 9 === 4) continue; const [x0, y0] = arc(i), [x1, y1] = arc(i + 1), s = k % 2 ? .97 : 1; g.quad([x0, y0, z1], [x0, y0, z0], [x1 * s, y1 * s, z0], [x1 * s, y1 * s, z1], shade(t, .86 + r.next() * .22), [.85, .85, 1, 1], true); } } g.mat = M.metal; for (let k = 0; k < 5; k++) for (let i = 0; i < N; i++) { const [x0, y0] = arc(i), [x1, y1] = arc(i + 1); g.rod([x0, y0 - .02, .28 - k * 1.01], [x1, y1 - .02, .28 - k * 1.01], .02, 0x3a3d30, 3); }
  g.mat = M.plank; g.box(-.5, 1.02, -2.4, .8, .46, .62, 0x5f6a3e); g.box(.45, 1.02, -1.5, .7, .4, .56, 0x6a7248);
};
R.coach = (g, r, v) => {
  // รถบัส: 1 รถเมล์สีส้มครีม 2 รถโรงเรียนสีเหลือง นอกนั้นรถทัวร์ฟ้าขาว
  const [lo, up, st] = v % 3 === 1 ? [0xb0562a, 0xb4a88c, 0x8a2a1e] : v % 3 === 2 ? [0xb88a2c, 0xb8902e, 0x2a2c30] : [0x3a6f9a, 0xa9aca4, 0xa83028], W = 1.16, L = 4.28; axle(g, 1.0, 2.75, .46, .28); axle(g, 1.0, -2.45, .46, .28, true);
  g.mat = M.rust; for (const s of [-1, 1]) { for (const [a, b] of [[-L, -3.05], [-1.85, 2.15], [3.35, L]]) sideRect(g, s * W, .38, 1.36, a, b, lo, s); sideRect(g, s * W, .98, 1.36, -3.05, -1.85, lo, s); sideRect(g, s * W, .98, 1.36, 2.15, 3.35, lo, s); sideRect(g, s * (W + .004), 1.2, 1.3, -L, L, st, s); g.mat = M.metal; sideRect(g, s * W, 2.16, 2.72, -L, L, up, s); g.mat = M.rust; }
  face(g, -W, W, .38, 1.36, L, lo, 1); face(g, -W, W, .38, 1.5, -L, lo, -1); g.mat = M.metal; face(g, -W, W, 2.28, 2.72, L, up, 1); face(g, -W, W, 2.2, 2.72, -L, up, -1); g.mat = M.concrete; g.quad([-W, 2.72, L], [W, 2.72, L], [W * .82, 2.92, L - .12], [-W * .82, 2.92, L - .12], up); g.quad([W, 2.72, -L], [-W, 2.72, -L], [-W * .82, 2.92, -L + .12], [W * .82, 2.92, -L + .12], up);
  for (const s of [-1, 1]) { const a: P3 = [s * W, 2.72, L], b: P3 = [s * W, 2.72, -L], c: P3 = [s * W * .82, 2.92, -L + .12], d: P3 = [s * W * .82, 2.92, L - .12]; if (s > 0) g.quad(a, b, c, d, up); else g.quad(b, a, d, c, up); } g.quad([-W * .82, 2.92, L - .12], [W * .82, 2.92, L - .12], [W * .82, 2.92, -L + .12], [-W * .82, 2.92, -L + .12], shade(up, 1.03));
  for (const s of [-1, 1]) { g.mat = M.plain; for (let i = 0; i <= 8; i++) { const z = -L + .06 + i * (L * 2 - .12) / 8; g.box(s * (W - .02), 1.36, z, .05, .8, .12, shade(up, .9)); } g.mat = M.glass; for (let i = 0; i < 8; i++) if ((i * 3 + v + (s > 0 ? 1 : 0)) % 7 !== 3) { const z = -L + .12 + i * (L * 2 - .12) / 8; sideRect(g, s * (W - .03), 1.38, 2.14, z, z + (L * 2 - .12) / 8 - .12, 0x1a2224, s); } }
  g.mat = M.glass; face(g, -W + .08, W - .08, 1.38, 2.27, L - .02, 0x1c2628, 1); face(g, -W + .14, W - .14, 1.52, 2.18, -L + .02, 0x1c2628, -1); g.mat = M.plain; g.box(0, 1.36, 0, W * 1.9, .02, L * 1.96, 0x2a2622);
  g.box(0, .3, L + .06, W * 2.02, .24, .14, 0x2a2c30); g.box(0, .3, -L - .06, W * 2.02, .24, .14, 0x2a2c30); for (const s of [-1, 1]) { g.box(s * .84, .74, L + .02, .32, .2, .04, 0xd8d6c4); g.box(s * .9, .9, -L - .02, .2, .3, .04, 0x8a2018); g.box(s * (W + .12), 1.7, L - .3, .06, .34, .16, 0x24262a); } g.box(0, 2.34, L + .015, 1.3, .3, .03, v % 3 === 2 ? 0xc8322a : 0x1a1c1e);
  // ประตูหน้าเปิดค้าง
  g.mat = M.rust; sideRect(g, W + .006, .42, 2.12, 3.42, 4.12, 0x14161a, 1); g.push().move(W + .02, .42, 3.4).rotY(-1.1).box(0, 0, 0, .04, 1.66, .5, shade(lo, .8)).pop();
};
R.jersey = (g, r, v) => {
  g.mat = M.concrete; const c = 0xb4afa2, X = .97, P: [number, number][] = [[.29, 0], [.29, .1], [.16, .34], [.09, .82], [-.09, .82], [-.16, .34], [-.29, .1], [-.29, 0]]; for (let i = 0; i < P.length - 1; i++) { const [z0, y0] = P[i], [z1, y1] = P[i + 1]; g.quad([-X, y0, z0], [X, y0, z0], [X, y1, z1], [-X, y1, z1], c, [y0 ? .9 : .7, y0 ? .9 : .7, 1, 1]); } for (const s of [-1, 1]) for (const [z, y0, y1, z1] of [[.29, 0, .1, .29], [.29, .1, .34, .16], [.16, .34, .82, .09]]) { const q: [P3, P3, P3, P3] = [[s * X, y0, z], [s * X, y0, -z], [s * X, y1, -z1], [s * X, y1, z1]]; if (s > 0) g.quad(...q, shade(c, .9)); else g.quad(q[1], q[0], q[3], q[2], shade(c, .9)); }
  g.mat = M.plain; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = -.8 + i * .42, a: P3 = [x, .5, s * .137], b: P3 = [x + .2, .5, s * .137], d: P3 = [x + .34, .72, s * .108], e: P3 = [x + .14, .72, s * .108]; if (s > 0) g.quad(a, b, d, e, v & 1 ? 0xc8322a : 0xe0a02a); else g.quad(b, a, e, d, v & 1 ? 0xc8322a : 0xe0a02a); }
};

// ───── ท่าเรือและโรงงาน ─────
R.box20 = (g, r, v) => {
  const c = [0x9a3a2a, 0x2f5f8a, 0x3a7050, 0xc07030, 0x6a7278, 0x2a7a80, 0x7a3038, 0xb09a4a][v % 8], X = 1.24, Z = 2.88, H = 2.5, ajar = v % 3 === 0; g.mat = M.metal; for (const x of [-X, X]) for (const z of [-Z, Z]) g.box(x * .97, 0, z * .985, .12, H, .13, shade(c, .8)); for (const y of [.02, H - .14]) { for (const x of [-X, X]) g.box(x * .98, y, 0, .09, .14, Z * 2, shade(c, .78)); g.box(0, y, -Z * .99, X * 2, .14, .08, shade(c, .78)); g.box(0, y, Z * .99, X * 2, .14, .08, shade(c, .78)); }
  // ผนังลอนจริง หนึ่งลอนกว้าง 44 ซม.
  g.mat = M.rust; const N = 13, w = Z * 1.94 / N; for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const z = -Z * .97 + i * w, a = s * X * .985, b = s * X * .93, k = shade(c, .94 + (i * 7 + v) % 5 * .025); sideRect(g, a, .16, H - .12, z, z + w * .5, k, s); sideRect(g, b, .16, H - .12, z + w * .62, z + w * .88, shade(k, .82), s); const e = (z0: number, x0: number, z1: number, x1: number): void => { const p: P3 = [x0, .16, z0], q: P3 = [x1, .16, z1], u: P3 = [x1, H - .12, z1], t: P3 = [x0, H - .12, z0]; if (s > 0) g.quad(q, p, t, u, shade(k, .9)); else g.quad(p, q, u, t, shade(k, .9)); }; e(z + w * .5, a, z + w * .62, b); e(z + w * .88, b, z + w, a); }
  g.box(0, H - .06, 0, X * 1.92, .04, Z * 1.94, shade(c, 1.05)); face(g, -X * .95, X * .95, .16, H - .12, -Z * .96, shade(c, .9), -1); face(g, -X * .95, X * .95, .16, H - .12, Z * .93, ajar ? 0x14120f : shade(c, .5), 1);
  for (const s of [-1, 1]) { g.push().move(s * X * .94, 0, Z * .97).rotY(ajar && s > 0 ? 1.25 : 0); const o = -s * X * .47; g.mat = M.rust; g.box(o, .16, 0, X * .92, H - .3, .06, shade(c, .98)); g.mat = M.metal; for (const k of [.28, .66]) { g.rod([-s * X * .94 * k, .14, .06], [-s * X * .94 * k, H - .16, .06], .018, 0xa8adb0, 5); g.box(-s * X * .94 * k, 1.02, .08, .14, .04, .03, 0xa8adb0); } g.mat = M.plain; if (s > 0) g.box(o, 1.5, .035, .5, .3, .006, 0xe8e4d8); g.pop(); }
};
R.crane = (g, r, v) => {
  g.cut = 255; const y = 4.4, c = [0xd8a02a, 0xc8622a][v % 2]; g.mat = M.metal; for (const x of [-1.25, 1.25]) for (const z of [-1.25, 1.25]) { g.box(x, 0, z, .3, .3, .3, 0x3a3d42); g.rod([x, .2, z], [x * .8, y, z * .8], .11, c, 6, .09); } for (const s of [-1, 1]) { g.rod([-1.2, .9, s * 1.2], [1.02, y - .2, s * 1.02], .045, c, 4); g.rod([1.2, .9, s * 1.2], [-1.02, y - .2, s * 1.02], .045, c, 4); g.rod([s * 1.2, .9, -1.2], [s * 1.02, y - .2, 1.02], .045, c, 4); }
  g.box(0, y, 0, 2.5, .18, 2.5, shade(c, .8), { bottom: true }); g.cyl(0, y + .18, 0, .8, .26, 0x3a3d42, 12); g.mat = M.rust; g.box(.7, y + .44, 0, 2.3, 1.5, 1.7, c, { tx: .96, tz: .96 }); g.box(1.9, y + .5, 0, .7, .9, 1.4, 0x5a5e60); g.mat = M.glass; sideRect(g, -.47, y + .95, y + 1.8, -.7, .7, 0x1c2628, -1); for (const s of [-1, 1]) face(g, -.36, .4, y + 1, y + 1.75, s * .855, 0x1c2628, s);
  // บูมโครงถักยื่นไปทางแม่น้ำ
  g.mat = M.metal; const A: P3 = [-.3, y + .9, 0], B: P3 = [-7.6, y + 7.6, 0], N = 7, at = (t: number, oy: number, oz: number): P3 => { const k = 1 - .62 * t; return [A[0] + (B[0] - A[0]) * t + oy * .67 * k, A[1] + (B[1] - A[1]) * t + oy * .74 * k, oz * k]; };
  for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N; for (const [oy, oz] of [[-.34, -.34], [-.34, .34], [.34, 0]]) g.rod(at(t0, oy, oz), at(t1, oy, oz), .05, c, 4); const s = i % 2 ? 1 : -1; g.rod(at(t0, -.34, s * .34), at(t1, -.34, -s * .34), .028, c, 3); g.rod(at(t0, .34, 0), at(t1, -.34, .34), .028, c, 3); g.rod(at(t0, .34, 0), at(t1, -.34, -.34), .028, c, 3); }
  g.rod([.9, y + 1.94, 0], [1.3, y + 4.3, 0], .07, c, 5); for (const z of [-.12, .12]) { g.rod([1.3, y + 4.3, z], [B[0], B[1], z], .018, 0x2a2c30, 3); g.rod([1.3, y + 4.3, z], [1.9, y + 1.4, z], .018, 0x2a2c30, 3); } g.rod([B[0], B[1], 0], [B[0], y - 1.2, 0], .016, 0x2a2c30, 3); g.mat = M.plain; g.box(B[0], y - 1.7, 0, .3, .5, .2, 0xc8322a); g.rod([B[0], y - 1.7, 0], [B[0] + .14, y - 2, 0], .04, 0x3a3d42, 5); g.rod([B[0] + .14, y - 2, 0], [B[0] - .1, y - 2.05, 0], .035, 0x3a3d42, 5);
  g.mat = M.metal; for (const z of [.72, 1]) g.rod([1.26, 0, z], [1.02, y, z * .86], .025, 0xb8bfc4, 4); for (let i = 1; i < 11; i++) { const t = i / 11; g.rod([1.26 - .24 * t, y * t, .72 - .1 * t], [1.26 - .24 * t, y * t, 1 - .14 * t], .016, 0xb8bfc4, 3); }
};
R.nets = (g, r, v) => {
  g.mat = M.wood; for (const x of [-1.35, 0, 1.35]) { g.rod([x, 0, -.2], [x, 1.62, .02], .035, 0x9aa04a, 5); g.rod([x, 0, .24], [x, 1.62, -.02], .035, 0x8a9042, 5); } g.rod([-1.46, 1.58, 0], [1.46, 1.58, 0], .032, 0x9aa04a, 5);
  g.mat = M.mesh; const c = [0x3f8a7a, 0x4a7aa0, 0xb89a4a][v % 3], N = 7, bot = (i: number, s: number): P3 => { const x = -1.36 + i * 2.72 / N; return [x, .24 + Math.abs(Math.sin(i * 1.3 + v)) * .34, s * (.2 + Math.sin(i * 2.1) * .06)]; }, top = (i: number): P3 => [-1.36 + i * 2.72 / N, 1.6 - Math.sin(i / N * PI * 2) ** 2 * .05, 0]; for (let i = 0; i < N; i++) { g.quad(bot(i, 1), bot(i + 1, 1), top(i + 1), top(i), c, [.8, .8, 1, 1], true); g.quad(bot(i + 1, -1), bot(i, -1), top(i), top(i + 1), shade(c, .85), [.8, .8, 1, 1], true); }
  g.mat = M.plain; for (let i = 0; i <= N; i++) { const b = bot(i, 1); g.ball(b[0], b[1] - .05, b[2], .055, i % 2 ? 0xe8e2d0 : 0xd8622a, 1, 6, 4); } g.mat = M.fabric; g.ball(.9, 0, .3, .24, shade(c, .8), .6, 7, 4);
};
R.logs = (g, r, v) => { const q = .3; for (let y = 0; y < 3; y++) { const n = 5 - y; for (let i = 0; i < n; i++) { if (y === 2 && i === v % 3) continue; const e = (r.next() - .5) * .3; trunk(g, -2.2 + e, 2.2 + e, q + y * q * 1.72, (i - (n - 1) / 2) * q * 2, q * (.9 + r.next() * .1), mixHex(0x7a6650, 0x5f4d3a, r.next()), 7); } } g.mat = M.wood; for (const x of [-1.4, 1.4]) for (const s of [-1, 1]) g.rod([x, 0, s * 1.36], [x, 1.25, s * 1.26], .05, 0x6a4a30, 5); };
/** ลำเรือไม้: L ยาว W กว้าง H สูง กลางลำอยู่ที่ศูนย์ หัวเรือหัน +z */
export function boatHull(g: Geo, L: number, W: number, H: number, out: number, inn: number, trim: number, wreck = 0): void {
  const N = 9, X = (t: number): number => W / 2 * (1 - Math.abs(t) ** 2.6 * (t > 0 ? .97 : .66)), K = (t: number): number => H * .16 * Math.abs(t) ** 2 + (t > 0 ? H * .85 * t ** 5 : 0), T = (t: number): number => H * (.78 + .22 * t * t) + (t > 0 ? H * .75 * t ** 4 : H * .18 * t ** 4); g.mat = wreck ? M.rust : M.plank;
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
    const a = i / N * 2 - 1, b = (i + 1) / N * 2 - 1, za = a * L / 2, zb = b * L / 2, q = (t: number, u: number, k = 1): P3 => [s * X(t) * (u ? 1 : .52) * k, u ? T(t) : K(t), t * L / 2]; void za; void zb; if (wreck && s > 0 && i === wreck % N) continue;
    if (s > 0) { g.quad(q(b, 0), q(a, 0), q(a, 1), q(b, 1), out, [.7, .7, 1, 1]); g.quad(q(a, 0, .9), q(b, 0, .9), q(b, 1, .93), q(a, 1, .93), inn, [.55, .55, .9, .9]); } else { g.quad(q(a, 0), q(b, 0), q(b, 1), q(a, 1), out, [.7, .7, 1, 1]); g.quad(q(b, 0, .9), q(a, 0, .9), q(a, 1, .93), q(b, 1, .93), inn, [.55, .55, .9, .9]); }
    const m = g.mat; g.mat = M.wood; const o0 = q(a, 1), o1 = q(b, 1), i0 = q(a, 1, .9), i1 = q(b, 1, .9); if (s > 0) g.quad(o1, o0, i0, i1, trim); else g.quad(o0, o1, i1, i0, trim); g.mat = m;
  }
  for (let i = 0; i < N; i++) { const a = i / N * 2 - 1, b = (i + 1) / N * 2 - 1, y0 = K(a) + .03, y1 = K(b) + .03; g.quad([-X(a) * .52, y0, a * L / 2], [X(a) * .52, y0, a * L / 2], [X(b) * .52, y1, b * L / 2], [-X(b) * .52, y1, b * L / 2], shade(inn, .8), [1, 1, 1, 1], true); }
  const x = X(-1), k = K(-1), t = T(-1); g.quad([x, t, -L / 2], [x * .52, k, -L / 2], [-x * .52, k, -L / 2], [-x, t, -L / 2], out, [1, .7, .7, 1], true); g.mat = M.wood; for (const z of [-.5, -.05, .4]) g.box(0, H * .5, z * L / 2, X(z) * 1.76, .05, .2, shade(inn, 1.1), { bottom: true });
}
R.hulk = (g, r, v) => { const c = [0x3f7a9a, 0x4a8a5a, 0xc8c0a8, 0xa8503a][v % 4]; g.push().move(.04, .1, 0).rotZ(v & 1 ? .3 : -.27); boatHull(g, 4.6, 1.44, .72, c, 0x8a6a48, 0xd8cfb8, 3 + v % 4); g.pop(); g.mat = M.wood; g.rod([-.8, 0, -.9], [.5, .1, -.5], .035, 0x9a7a50, 5); g.mat = M.plank; g.push().move(.5, .02, 1.5).rotY(.5).box(0, 0, 0, .9, .04, .18, 0x8a6a48).pop(); g.mat = M.mesh; g.quad([-.5, .05, -1.9], [.3, .4, -2], [.4, .78, -1.1], [-.4, .5, -1], 0x4a7a8a, [1, 1, 1, 1], true); };
R.silo = (g, r, v) => {
  g.cut = 255; const c = 0xb4babb, q = 1.62; g.mat = M.concrete; g.box(0, 0, 0, 3.7, .16, 3.7, 0xa8a59a); g.mat = M.metal; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .3; g.rod([Math.cos(a) * q * .97, .1, Math.sin(a) * q * .97], [Math.cos(a) * q * .97, 2.7, Math.sin(a) * q * .97], .075, 0x7a8286, 5); } g.lathe(0, .95, 0, [[.16, 0, .6], [.2, .1, .7], [q, 1.55, .9]], c, 14); g.mat = M.metalroof; g.lathe(0, 2.5, 0, [[q, 0, .85], [q, 1.9], [q, 3.8], [q, 5.4]], c, 16); g.mat = M.metal; for (const y of [3.7, 4.9, 6.1, 7.3]) g.lathe(0, y, 0, [[q, 0], [q + .05, .03], [q + .05, .1], [q, .13]], shade(c, .8), 16);
  g.lathe(0, 7.9, 0, [[q + .06, 0, .8], [q * .55, .95], [.3, 1.5, 1.05], [.3, 1.7], [.001, 1.72, 1.1]], shade(c, .95), 16); for (const x of [-.2, .2]) g.rod([x, .1, q + .16], [x, 8.1, q + .16], .022, 0x8a9296, 4); for (let i = 1; i < 21; i++) g.rod([-.2, i * .39, q + .16], [.2, i * .39, q + .16], .013, 0x8a9296, 3); g.mat = M.plain; if (v & 1) for (let i = 0; i < 3; i++) { const a = .9 + i * .16; g.quad([Math.cos(a) * (q + .012), 5.2, Math.sin(a) * (q + .012)], [Math.cos(a + .13) * (q + .012), 5.2, Math.sin(a + .13) * (q + .012)], [Math.cos(a + .13) * (q + .012), 5.9, Math.sin(a + .13) * (q + .012)], [Math.cos(a) * (q + .012), 5.9, Math.sin(a) * (q + .012)], 0x2f6a42, [1, 1, 1, 1], true); }
};
R.pipe = g => {
  g.mat = M.concrete; g.push().move(0, .58, -1.85).rotX(PI / 2); g.cyl(0, 0, 0, .52, 3.7, 0xa8a496, 12, .52, { cap: false, lo: 1 }); g.lathe(0, 3.45, 0, [[.52, 0], [.6, .02], [.6, .26], [.44, .27, .6]], 0xb4b0a2, 12); g.mat = M.plain; g.cyl(0, 3.6, 0, .45, .02, 0x0d0f0a, 12, .45, { lo: 1 }); g.pop(); g.mat = M.concrete; for (const z of [-1.2, .5]) g.box(0, 0, z, 1.24, .32, .3, 0x9a968a);
  // คราบน้ำเสียสีเขียวคล้ำไหลออกปากท่อ
  g.mat = M.plain; g.quad([-.3, .2, 1.89], [.3, .2, 1.89], [.2, .36, 1.87], [-.2, .36, 1.87], 0x3f5a1e, [1, 1, 1, 1], true); g.quad([-.36, -.5, 2.2], [.36, -.5, 2.2], [.3, .2, 1.89], [-.3, .2, 1.89], 0x4c6a22, [.8, .8, 1, 1], true); g.box(0, .005, 1.95, .9, .02, .5, 0x33461c, { lo: 1, tx: .8, tz: .8 });
};
R.bollard = (g, r, v) => { g.mat = M.metal; g.cyl(0, 0, 0, .24, .06, 0x3a3d42, 10); g.cyl(0, .06, 0, .13, .42, 0x4a4e52, 10, .12); g.lathe(0, .46, 0, [[.12, 0, .8], [.23, .06], [.24, .13], [.14, .2, 1.1], [.001, .21, 1.1]], v & 1 ? 0xd8a02a : 0x5a5e62, 10); if (v % 3 !== 1) { g.mat = M.fabric; for (let i = 0; i < 3; i++) g.lathe(0, .1 + i * .06, 0, [[.13, 0], [.19, .02], [.19, .05], [.13, .07]], shade(0xb89a62, .85 + i * .1), 9); } void r; };
