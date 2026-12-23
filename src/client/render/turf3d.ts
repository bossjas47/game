/** โมเดลของระบบยึดย่าน: รังซอมบี้ เสาทางเข้า แผงกั้นถนน ตะแกรง และจุดพักของทีม */
import { GLOW, M, mixHex, shade } from './geo';
import type { Props } from './packs3d';

const P = Math.PI, TAU = P * 2;
const RAG = [0x6a5c4a, 0x4e4438, 0x5c3a34, 0x3d4a4c, 0x75664e, 0x473a48], FLAG = 0xd8472a;
export const TURF_PROPS: Props = {
  // เศษไม้ ผ้า และขยะที่ลากมาสุมเป็นวงรก ๆ ตรงกลางเป็นหลุมดำ มีคราบลามออกมาบนพื้น
  nest: (g, r) => {
    const at = (a: number, R: number): [number, number] => [Math.cos(a) * R, Math.sin(a) * R]; g.mat = M.soil; for (let i = 0; i < 6; i++) { const [x, z] = at(i * 1.05 + r.next() * .5, .34 + r.next() * .2); g.cyl(x, 0, z, .5 + r.next() * .12, .02 + i * .004, mixHex(0x2a1d16, 0x3a2119, r.next()), 9); } g.mat = M.plain; g.cyl(0, .05, 0, .46, .02, 0x080605, 12);
    // ก้อนผ้ากับดินพอกเป็นวง ยิ่งสูงยิ่งแคบ ขนาดไม่เท่ากัน
    for (let t = 0; t < 3; t++) { const n = [13, 11, 7][t], R = [.74, .68, .66][t]; for (let i = 0; i < n; i++) { if (t === 2 && (i === 1 || i === 4)) continue; g.mat = (i + t) % 3 ? M.soil : M.fabric; const a = i / n * TAU + t * .27 + r.next() * .3, [x, z] = at(a, R + (r.next() - .5) * .12), s = .17 + r.next() * .1; g.push().move(x, .01 + t * .17 + r.next() * .05, z).rotY(P / 2 - a + (r.next() - .5) * .9).rotZ((r.next() - .5) * .5).scale(1.2 + r.next() * .5, .85 + r.next() * .3, .8 + r.next() * .35).ball(0, 0, 0, s, shade(RAG[(i * 5 + t) % 6], .55 + r.next() * .3), .8, 6, 4, .5).pop(); } }
    // ไม้หัก ขาเก้าอี้ และซี่ไม้ไผ่เสียบไขว้กันรอบวง
    g.mat = M.wood; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + r.next() * .4, [x0, z0] = at(a, .5 + r.next() * .2), [x1, z1] = at(a + (r.next() - .3) * 1.1, .8 + r.next() * .24), h = .12 + r.next() * .3; g.rod([x0, h, z0], [x1, h + .08 + r.next() * .5, z1], .012 + r.next() * .016, mixHex(0x7a5836, 0x37281b, r.next()), 5, .007); }
    // ที่นอนขาดพาดขอบ ถุงดำ และผ้าที่ขึงไขว้เหนือหลุม
    g.mat = M.fabric; g.push().move(-.56, .26, -.5).rotY(.8).rotX(-.75).box(0, 0, 0, .78, .13, .5, 0x7c725d, { lo: .6 }).box(.14, .13, .04, .3, .006, .24, 0x40251c).box(-.2, .13, -.1, .22, .006, .16, 0x4d2c20).pop(); g.mat = M.plain; for (const [x, z, s] of [[.66, -.46, .19], [.8, -.2, .14], [-.76, .38, .17]]) g.push().move(x, .02, z).rotZ(r.next() - .5).ball(0, 0, 0, s, 0x17181b, .85, 6, 4).pop();
    g.mat = M.fabric; for (let i = 0; i < 9; i++) { const a = r.next() * TAU, [x0, z0] = at(a, .66), [x1, z1] = at(a + 1.5 + r.next() * 2.2, .64), y = .4 + r.next() * .14, m: [number, number, number] = [(x0 + x1) / 2, y - .12 - r.next() * .08, (z0 + z1) / 2], c = i % 2 ? 0x4e221b : 0x5f5343; g.rod([x0, y, z0], m, .011, c, 4, .016); g.rod(m, [x1, y + .02, z1], .016, c, 4, .011); }
  },
  // เสาลายเหลืองดำกับป้ายเตือนสองด้าน
  gpost: g => {
    g.mat = M.concrete; g.cyl(0, 0, 0, .15, .09, 0x8d8a80, 9, .12); g.mat = M.metal; g.rod([0, 0, 0], [0, 1.86, 0], .034, 0x969ba0, 7); g.mat = M.plain; for (let i = 0; i < 5; i++) g.cyl(0, .12 + i * .16, 0, .05, .16, i % 2 ? 0x1f2125 : 0xe0ad22, 9);
    for (const k of [0, 1]) { g.push().rotY(k * P); g.push().move(0, 1.52, .038).rotZ(P / 4).box(0, -.235, -.014, .47, .47, .018, 0x1b1c1f).box(0, -.205, 0, .41, .41, .016, 0xe4ae1c).pop(); g.box(0, 1.49, .058, .052, .19, .008, 0x1b1c1f, { tx: 1.25 }); g.box(0, 1.41, .058, .05, .05, .008, 0x1b1c1f); g.pop(); }
  },
  // แผงไม้พาดขาสามเหลี่ยม แถบขาวแดง ลวดหนาม มีกระสอบถ่วง
  gblk: (g, r, v) => {
    g.mat = M.wood; const w = [0x8a6a42, 0x7c5f3c, 0x96764c]; for (const x of [-.36, .36]) for (const s of [-1, 1]) g.rod([x, 0, s * .34], [x, 1.02, s * -.03], .034, w[v % 3], 5); for (const s of [-1, 1]) g.rod([-.44, .3, s * .22], [.44, .32, s * .22], .026, shade(w[1], .9), 5);
    for (let i = 0; i < 3; i++) { const y = .34 + i * .26, z = .24 - i * .075; g.push().move(0, y, z).rotZ((r.next() - .5) * .09).box(0, 0, 0, .99, .17, .035, shade(w[(i + v) % 3], .9 + r.next() * .2)).pop(); g.push().move(0, y, -z).rotZ((r.next() - .5) * .09).box(0, 0, 0, .97, .17, .035, shade(w[(i + v + 1) % 3], .85 + r.next() * .2)).pop(); }
    g.mat = M.plain; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.box(-.4 + i * .2, .885, s * .113, .2, .12, .014, i % 2 ? 0xefe9dc : 0xc2302a);
    g.mat = M.metal; let q: [number, number, number] = [-.48, 1.06, 0]; for (let i = 1; i <= 14; i++) { const a = i * 1.7, p: [number, number, number] = [-.48 + i * .0686, 1.07 + Math.sin(a) * .075, Math.cos(a) * .085]; g.rod(q, p, .008, 0x8b9095, 3); q = p; }
    g.mat = M.fabric; g.push().move(-.2, 0, .02).rotY(.15).scale(1.5, 1, .9).ball(0, 0, 0, .19, 0x86795a, .62, 8, 4).pop().push().move(.24, 0, -.02).rotY(-.2).scale(1.5, 1, .9).ball(0, 0, 0, .18, 0x7c7152, .62, 8, 4).pop();
  },
  // เหล็กเส้นเรียงเหนือร่อง ล้อรถกับเท้าคนที่ก้าวดี ๆ ผ่านได้
  ggrid: (g, r) => {
    g.mat = M.plain; g.box(0, 0, 0, .99, .012, .99, 0x15130f); g.mat = M.metal; for (let i = 0; i < 6; i++) g.box(0, .014, -.42 + i * .168, 1, .055, .06, shade(0x9aa0a6, .8 + r.next() * .3)); for (const x of [-.47, .47]) g.box(x, .03, 0, .05, .05, 1, 0x7b8086);
    g.mat = M.metal; for (let i = 0; i < 5; i++) for (const x of [-.26, .24]) g.rod([x + (i % 2) * .12, .03, -.336 + i * .168], [x + (i % 2) * .12 + .02, .125, -.32 + i * .168], .012, 0xb08a66, 4, .002);
  },
  // แคร่ไม้ไผ่ใต้ผ้าใบ ตะเกียง และธงของทีม
  restpt: (g, r) => {
    g.mat = M.plain; const B = 0xa79c4c, D = 0x857a38, C: [number, number, number][] = [[-.9, 2, -.88], [.9, 2, -.88], [-.9, 1.62, .9], [.9, 1.62, .9]]; for (const [x, y, z] of C) { g.rod([x, 0, z], [x, y, z], .036, B, 7); for (const k of [.45, .95, 1.4]) g.cyl(x, k, z, .041, .02, D, 7); }
    g.rod([-.96, 1.98, -.88], [.96, 1.98, -.88], .026, B, 6); g.rod([-.96, 1.6, .9], [.96, 1.6, .9], .026, B, 6); for (const x of [-.72, .72]) for (const z of [-.62, .62]) g.rod([x, 0, z], [x, .4, z], .034, D, 6); for (const z of [-.62, .62]) g.rod([-.84, .39, z], [.84, .39, z], .03, D, 6);
    for (let i = 0; i < 13; i++) g.box(-.78 + i * .13, .42, 0, .115, .03, 1.42, shade(B, .86 + r.next() * .26)); g.mat = M.fabric; for (const [x, c] of [[-.4, 0x3a7a8a], [.4, 0xb8903a]]) { for (let i = 0; i < 5; i++) g.box(x, .452, -.52 + i * .26, .7, .02, .25, i % 2 ? c : 0xe0d2a8, { lo: 1 }); g.box(x, .47, -.5, .42, .1, .24, 0xe8e0d0, { tx: .85, tz: .7 }); }
    // ผ้าใบลาดลงมาทางหน้า ท้องหย่อนนิดหน่อย
    const Y = (u: number, t: number): number => 2.02 - t * .38 - Math.sin(u * P) * .05 - Math.sin(t * P) * .08, T = 0x3d6ea0; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const u0 = i / 4, u1 = (i + 1) / 4, a = j / 4, b = (j + 1) / 4, X = (u: number): number => -1.02 + u * 2.04, Z = (t: number): number => -1 + t * 2.04; g.quad([X(u0), Y(u0, b), Z(b)], [X(u1), Y(u1, b), Z(b)], [X(u1), Y(u1, a), Z(a)], [X(u0), Y(u0, a), Z(a)], i % 2 ? T : shade(T, 1.1), [1, 1, 1, 1], true); }
    g.mat = M.plain; g.rod([.96, 0, -.94], [.96, 2.9, -.94], .03, B, 7, .02); g.ball(.96, 2.9, -.94, .04, 0xd8a02a, 1, 7, 5); g.mat = M.fabric; for (let i = 0; i < 5; i++) { const w = (k: number): number => Math.sin(k * 1.3) * .03 * k / 4, x = (k: number): number => .94 - k * .15; g.quad([x(i + 1), 2.36, -.94 + w(i + 1)], [x(i), 2.36, -.94 + w(i)], [x(i), 2.84, -.94 + w(i)], [x(i + 1), 2.84, -.94 + w(i + 1)], i === 4 ? shade(FLAG, .86) : FLAG, [1, 1, 1, 1], true, [(i + 1) / 10, i / 10, i / 10, (i + 1) / 10]); }
    g.mat = M.metal; g.cyl(-.78, .455, .5, .06, .03, 0x3a3d40, 8); g.cyl(-.78, .64, .5, .05, .03, 0x3a3d40, 8, .02); g.mat = M.plain; g.glow = GLOW.night; g.cyl(-.78, .485, .5, .042, .15, 0xffcf7a, 8, .05); g.glow = 0;
  },
};
