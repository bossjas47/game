/** โมเดลของกลุ่ม camp: SHAPES = ของในมือและไอคอน (จับที่จุดกำเนิด ปลายชี้ +y) PROPS = วัตถุที่วางในโลก (กึ่งกลางที่ 0,0 หน้า +z) */
import { type Geo, M, lin, shade } from '../geo';
import type { Props, Shapes } from '../packs3d';

type P2 = readonly [number, number];
type P3 = [number, number, number];
/** แผ่นหนาตามเส้นรอบรูปที่เรียงทวนเข็มเมื่อมองจาก +z ทุกจุดต้องมองเห็นได้จากจุดกลาง c */
function slab(g: Geo, P: readonly P2[], c: P2, z0: number, z1: number, front: number, back: number, side: number): void {
  const n = P.length, F = lin(front), B = lin(back), S = lin(side), f = g.v(c[0], c[1], z1, 0, 0, 1, F), b = g.v(c[0], c[1], z0, 0, 0, -1, B, .8), s = g.count;
  for (let i = 0; i <= n; i++) { const [x, y] = P[i % n], q = P[(i + 1) % n], r = P[(i + n - 1) % n], nx = q[1] - r[1], ny = r[0] - q[0]; g.v(x, y, z1, 0, 0, 1, F); g.v(x, y, z0, 0, 0, -1, B, .8); g.v(x, y, z1, nx, ny, 0, S); g.v(x, y, z0, nx, ny, 0, S, .75); }
  for (let i = 0; i < n; i++) { const a = s + i * 4, d = a + 4; g.i.push(f, a, d, b, d + 1, a + 1, a + 3, d + 3, d + 2, a + 3, d + 2, a + 2); }
}
/** เส้นรอบตัวกีตาร์ครึ่งขวา ไล่จากก้นขึ้นไปหาคอ */
const HALF: P2[] = [[0, -.47], [.09, -.463], [.155, -.426], [.19, -.362], [.19, -.3], [.162, -.232], [.13, -.178], [.13, -.13], [.146, -.085], [.138, -.04], [.092, -.008], [.03, 0]];
const BODY: P2[] = [...HALF, ...HALF.slice(1).reverse().map(([x, y]): P2 => [-x, y])];

export const CAMP_SHAPES: Shapes = {
  /** เสื้อโฟมสีส้มสองแผ่นหน้า สายรัดเหลืองสองเส้น */
  lifevest: (g, a, b) => {
    g.mat = M.fabric; g.box(0, .01, -.052, .33, .37, .055, shade(a, .84), { tx: .78, lo: .8 }); for (const s of [-1, 1]) { g.box(s * .086, 0, .03, .158, .29, .1, a, { tx: .94, tz: .8, lo: .8 }); g.box(s * .1, .29, -.006, .1, .085, .13, shade(a, 1.08), { tx: .72, tz: .7, lo: .92 }); }
    for (const y of [.05, .18]) g.box(0, y, .012, .345, .036, .148, b, { lo: .95 }); g.mat = M.plain; for (const y of [.046, .176]) g.box(0, y, .086, .05, .044, .014, 0x23272b); for (const s of [-1, 1]) g.box(s * .09, .245, .073, .07, .02, .006, 0xd8dcd8, { lo: 1 });
  },
  /** ผ้าเต็นท์ม้วนกลม รัดสายสองเส้น มีปลายเสาโผล่ */
  tentkit: (g, a, b) => {
    g.mat = M.fabric; g.lathe(0, 0, 0, [[.001, -.27, .8], [.08, -.27, .8], [.104, -.25, .86], [.108, 0, 1], [.104, .25, 1], [.08, .27, 1], [.001, .27, 1]], a, 12); for (const y of [-.15, .15]) g.lathe(0, y, 0, [[.108, -.02], [.116, -.016], [.116, .016], [.108, .02]], b, 12);
    g.mat = M.plain; for (const y of [-.15, .15]) g.box(0, y - .022, .114, .036, .044, .016, 0x23272b); g.rod([0, -.15, .122], [0, -.06, .165], .009, 0x2b2f2a, 4); g.rod([0, -.06, .165], [0, .06, .165], .011, 0x2b2f2a, 4); g.rod([0, .06, .165], [0, .15, .122], .009, 0x2b2f2a, 4); g.mat = M.metal; for (const [x, z] of [[.03, .02], [-.035, .01], [0, -.04]]) g.rod([x, .25, z], [x, .31, z], .011, 0xc4cacc, 5);
  },
  /** กีตาร์โปร่ง: จับตรงโคนคอ ตัวกีตาร์อยู่ −y คออยู่ +y หน้าโพรงเสียงหัน +z */
  guitar: (g, a, b) => {
    const top = 0xd9a45c, z = .048; g.mat = M.wood; slab(g, BODY, [0, -.18], -z, z, top, shade(a, .8), shade(a, .72)); g.mat = M.plain;
    slab(g, BODY.map(([x, y]): P2 => [x * 1.02, (y + .235) * 1.015 - .235]), [0, -.18], z - .014, z - .004, 0xeadfc0, 0xeadfc0, 0xeadfc0); const ring = (r: number, c: number, d: number): void => { const q: P2[] = []; for (let i = 0; i < 12; i++) q.push([Math.cos(i * Math.PI / 6) * r, -.16 + Math.sin(i * Math.PI / 6) * r]); slab(g, q, [0, -.16], z, z + d, c, c, c); }; ring(.062, 0x6a3a1c, .002); ring(.048, 0x120c08, .003);
    slab(g, [[.045, -.2], [.1, -.235], [.092, -.285], [.05, -.265], [.03, -.225]], [.062, -.24], z, z + .002, 0x3a2012, 0x3a2012, 0x3a2012); g.mat = M.wood; g.box(0, -.345, z + .006, .125, .024, .014, b); g.box(0, 0, 0, .052, .4, .03, shade(a, .9), { tx: .84, lo: .9 }); g.box(0, -.115, z - .02, .052, .52, .012 + .02, b, { tx: .84, lo: 1 });
    g.push().move(0, .4, .012).rotX(-.2); g.box(0, 0, 0, .078, .15, .02, shade(b, 1.25), { tx: .86, lo: .95 }); g.mat = M.metal; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(s * .048, .025 + i * .045, 0, .026, .015, .014, 0xd2d6d2); g.pop(); for (let i = 0; i < 6; i++) g.box(0, .37 - i * .062 + i * i * .0026, z - .003, .046, .004, .003, 0xb8bcb4, { lo: 1 }); g.mat = M.plain; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .0066; g.quad([x * 1.2 - .0011, -.335, z + .018], [x * 1.2 + .0011, -.335, z + .018], [x + .0011, .4, z + .008], [x - .0011, .4, z + .008], 0xf0ece0, [1, 1, 1, 1], true); }
  },
};

/** หน้าตัดครึ่งซ้ายของเต็นท์: ชายล่าง → สันหลังคา */
const RIB: P2[] = [[.93, .015], [.86, .42], [.56, .86], [0, 1.17]];
export const CAMP_PROPS: Props = {
  /** เต็นท์นอนสองคน: ผ้าโค้งสองสี ชายกันฝนยื่นหน้า ปากเต็นท์เปิดค้างไว้ ข้างในมีที่นอนสองที่ */
  ptent: g => {
    const A = 0x3f7a4a, Y = 0xd8a02a, Z = .93, W = (s: number, j: number, z: number, k = 1): P3 => { const q = 1 - .035 * Math.cos(z / Z * Math.PI) - (Math.abs(z) > .9 ? 0 : .012); return [s * RIB[j][0] * k * (j === 3 ? 1 : 1), RIB[j][1] * (j ? q : 1), z]; }; g.mat = M.fabric;
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) for (const [z0, z1] of [[-Z, 0], [0, Z]]) { const c = j === 1 ? shade(A, s > 0 ? 1.04 : .94) : j === 2 ? shade(A, s > 0 ? 1.14 : 1.04) : shade(A, .82), K: [number, number, number, number] = j ? [.93, .93, 1.05, 1.05] : [.7, .7, .92, .92]; if (s > 0) g.quad(W(s, j, z1), W(s, j, z0), W(s, j + 1, z0), W(s, j + 1, z1), c, K, true); else g.quad(W(s, j, z0), W(s, j, z1), W(s, j + 1, z1), W(s, j + 1, z0), c, K, true); }
    for (const s of [-1, 1]) { const r = (x: number, y: number, z: number): P3 => [s * x, y, z], P = [r(.6, .875, -Z - .02), r(.6, .875, Z + .02), r(0, 1.215, Z + .24), r(0, 1.2, -Z - .05)]; if (s < 0) P.reverse(); g.quad(P[1], P[0], P[3], P[2], shade(Y, s > 0 ? 1.04 : .92), [.9, .9, 1.06, 1.06], true); }
    const back = (x: number): void => { for (let j = 0; j < 3; j++) g.quad([RIB[j][0] * x, RIB[j][1], -Z], [-RIB[j][0] * x, RIB[j][1], -Z], [-RIB[j + 1][0] * x, RIB[j + 1][1], -Z], [RIB[j + 1][0] * x, RIB[j + 1][1], -Z], shade(A, .74), [.72 + j * .1, .72 + j * .1, .84 + j * .1, .84 + j * .1], true); }; back(1); g.quad([.2, .5, -Z - .006], [-.2, .5, -Z - .006], [-.13, .74, -Z - .006], [.13, .74, -Z - .006], 0x24302a, [1, 1, 1, 1], true);
    for (const s of [-1, 1]) { g.quad([s * .92, .02, Z], [s * .84, .42, Z], [s * .55, .86, Z], [s * .62, .3, Z + .03], shade(A, .92), [.75, .9, 1, .85], true); g.quad([s * .55, .86, Z], [0, 1.15, Z], [s * .3, .9, Z + .02], [s * .6, .55, Z + .05], shade(A, 1.02), [1, 1.04, .98, .9], true); g.box(s * .63, .3, Z + .03, .07, .34, .07, shade(Y, .92), { tx: .7, tz: .7, lo: .85 }); }
    g.quad([-.86, .02, Z - .02], [.86, .02, Z - .02], [.86, .02, -Z + .03], [-.86, .02, -Z + .03], 0x59605c); for (const [s, c] of [[-1, 0x3b5a86], [1, 0x8a4a34]]) { g.box(s * .43, .022, .02, .66, .055, 1.62, c, { tx: .95, tz: .98, lo: .78 }); g.box(s * .43, .075, -.68, .4, .075, .24, 0xd9d3c2, { tx: .8, tz: .72 }); }
    g.mat = M.metal; for (const z of [Z + .01, -Z - .01]) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) g.rod([s * RIB[j][0], RIB[j][1], z], [s * RIB[j + 1][0], RIB[j + 1][1], z], .014, 0xaab2b4, 4); g.mat = M.plain; for (const s of [-1, 1]) for (const z of [-1, 1]) { g.rod([s * .6, .87, z * Z], [s * .99, .03, z * .985], .005, 0xe6dfc8, 3); g.rod([s * .985, -.02, z * .98], [s * .995, .07, z * .985], .012, 0xc9a53a, 4); }
  },
};
