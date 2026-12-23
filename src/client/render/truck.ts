/** รถพุ่มพวง: กระบะเดิมในเมืองเสริมหลังคาผ้าใบ กระสอบผัก ถุงของแห้งห้อยข้างรถ ตาชั่ง ลำโพง และหลอดไฟราวตอนเย็น */
import { GLOW, Geo, M, shade } from './geo';
import { vehicleBody } from './vehicles';

const TOP = 2.02, Z0 = -2.5, Z1 = -.34, STR = [0xf1ead8, 0xc9402f], BAGS = [0xf4f2ea, 0xe98a9b, 0x8fcf9a, 0xf2d060, 0x9cc7ea, 0xf4f2ea, 0xe8a25c];
/** หลอดไฟราวใต้ชายคา ตำแหน่งในรถ */
export const BULBS: [number, number, number][] = [-1, 1].flatMap(s => [-2.3, -1.72, -1.14, -.56].map((z): [number, number, number] => [s * 1.36, 1.72, z]));
/** shut = ปิดผ้าใบอยู่ (หลบซอมบี้หรือกำลังวิ่ง) lit = เปิดไฟราว */
export function truckBody(color: number, shut: boolean, lit: boolean): Geo {
  const g = new Geo(); g.add(vehicleBody('pickup', color)); g.glow = GLOW.none;
  g.mat = M.metal; for (const s of [-1, 1]) for (const z of [Z0 + .14, -1.4, Z1 - .08]) g.rod([s * .86, 1.0, z], [s * .86, TOP, z], .02, 0x7f878c, 5); for (const z of [Z0 + .14, Z1 - .08]) g.rod([-.86, TOP, z], [.86, TOP, z], .018, 0x7f878c, 5);
  // หลังคาผ้าใบลายทาง โค้งกลาง
  g.mat = M.fabric; const n = 9, w = (Z1 - Z0) / n; for (let i = 0; i < n; i++) { const a = Z0 + i * w, b = a + w, c = STR[i & 1], y = [TOP, TOP + .13, TOP + .17], x = [.96, .5, 0]; for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const p: [number, number, number][] = [[s * x[k], y[k], a], [s * x[k], y[k], b], [s * x[k + 1], y[k + 1], b], [s * x[k + 1], y[k + 1], a]]; if (s < 0) p.reverse(); g.quad(p[0], p[1], p[2], p[3], c, [.92, .92, 1, 1], true); }
    // ชายคา: กางออกตอนขาย พับลงคลุมข้างตอนปิด
    for (const s of [-1, 1]) if (shut) { g.box(s * .955, 1.02, a + w / 2, .025, TOP - 1.02, w * .98, shade(c, .93), { lo: .8 }); } else { const p: [number, number, number][] = [[s * .96, TOP, a], [s * .96, TOP, b], [s * 1.42, TOP - .2, b], [s * 1.42, TOP - .2, a]]; if (s > 0) p.reverse(); g.quad(p[0], p[1], p[2], p[3], c, [1, 1, .9, .9], true); g.box(s * 1.42, TOP - .31, a + w / 2, .014, .11, w * .94, shade(c, .95)); } }
  g.box(0, TOP - .08, Z0 - .005, 1.9, .1, .015, STR[1]); if (shut) g.box(0, 1.0, Z0 - .02, 1.88, TOP - 1.0, .025, 0xd8cfb6, { lo: .8 }); else for (const s of [-1, 1]) { g.mat = M.metal; for (const z of [Z0 + .1, Z1 - .06]) g.rod([s * .86, 1.62, z], [s * 1.4, TOP - .2, z], .011, 0x8f979c, 4); }
  // ลำโพงฮอร์นบนหัวรถ หน้าและข้าง
  g.mat = M.metal; g.rod([-.62, 1.66, .1], [.62, 1.66, .1], .018, 0x6d757a, 5); for (const [x, r] of [[-.36, .35], [.36, -.35]]) { g.push().move(x, 1.8, .06).rotY(r).rotX(Math.PI / 2); g.cyl(0, -.1, 0, .05, .14, 0x4a5258, 8); g.cyl(0, .04, 0, .045, .24, 0xb9c4c6, 11, .17, { cap: false }); g.cyl(0, .2, 0, .06, .02, 0x2a2f33, 8); g.pop(); g.rod([x, 1.66, .1], [x, 1.78, .06], .014, 0x6d757a, 4); }
  if (shut) return g;
  // ชั้นวางเอียงสองข้าง: ลังผัก ผลไม้ และของแห้ง
  const veg = [0x3f8f3a, 0xd23b2a, 0xe8b53a, 0x6a9f3e, 0xd97a28, 0x7a4a8a, 0xf0d060], put = (x: number, y: number, z: number, c: number, i: number): void => { g.mat = M.wood; g.box(x, y, z, .4, .13, .3, 0xb08a56, { lo: .8 }); g.mat = i % 3 ? M.plain : M.leaf; for (let k = 0; k < 6; k++) g.ball(x - .12 + (k % 3) * .12, y + .1, z - .07 + (k / 3 | 0) * .14, .062, shade(c, .88 + (k * 7 % 5) * .06), .9, 6, 4); };
  g.mat = M.plank; g.box(0, .98, -1.42, 1.66, .04, 1.9, 0x9a7444); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) put(s * .58, 1.02, -2.2 + i * .315, veg[(i + (s > 0 ? 3 : 0)) % veg.length], i); g.mat = M.plain; for (let i = 0; i < 5; i++) { g.box(0, 1.02, -2.2 + i * .36, .34, .32 + (i % 2) * .1, .28, [0xc9a36a, 0x3f6f9a, 0xd8cfc0, 0xa8483a, 0x5a8a5a][i], { lo: .85 }); g.box(0, 1.36 + (i % 2) * .1, -2.2 + i * .36, .24, .16, .2, [0xf2d060, 0xe98a9b, 0x9cc7ea, 0xf4f2ea, 0xe8a25c][i]); }
  // ถุงใส่ของห้อยเรียงเป็นพวง
  for (const s of [-1, 1]) { g.mat = M.metal; g.rod([s * .93, 1.86, Z0 + .1], [s * .93, 1.86, Z1 - .06], .008, 0x5a6266, 4); for (let i = 0; i < 11; i++) { const z = Z0 + .2 + i * .183, h = .13 + (i * 5 % 4) * .035, y = 1.7 - (i * 3 % 4) * .07, c = BAGS[(i + (s > 0 ? 2 : 0)) % 7]; g.mat = M.plain; g.rod([s * .93, 1.86, z], [s * .95, y + h * .9, z], .004, 0xe8e4da, 3); g.box(s * .955, y, z, .075, h, .105, c, { lo: .85, tx: .7, tz: .8 }); g.box(s * .955, y + .012, z, .079, h * .45, .108, shade(veg[i % 7], 1.05), { tx: .9, tz: .95 }); } }
  // ตาชั่งแขวนท้ายรถ
  g.mat = M.metal; g.rod([.55, TOP - .02, Z0 - .02], [.55, 1.72, Z0 - .02], .006, 0x4a4f53, 3); g.push().move(.55, 1.64, Z0 - .03).rotX(Math.PI / 2); g.cyl(0, -.02, 0, .085, .04, 0xd8dcdc, 12); g.cyl(0, -.03, 0, .07, .012, 0xf6f2e4, 12); g.pop(); g.cyl(.55, 1.3, Z0 - .03, .11, .022, 0xc2c9cd, 12, .13); for (let i = 0; i < 3; i++) { const t = i * 2.1; g.rod([.55, 1.55, Z0 - .03], [.55 + Math.cos(t) * .12, 1.32, Z0 - .03 + Math.sin(t) * .12], .003, 0x8a9094, 3); }
  g.mat = M.plain; for (const [x, y, z] of BULBS) { g.glow = GLOW.none; g.rod([x, y + .1, z], [x, y + .03, z], .005, 0x2a2a2a, 3); g.glow = lit ? GLOW.always : GLOW.none; g.ball(x, y - .035, z, .034, lit ? 0xffe2a0 : 0xe8e4d4, 1.2, 6, 4); } g.glow = GLOW.none; return g;
}
