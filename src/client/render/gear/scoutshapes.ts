/** โมเดลกล้องส่องทางไกล โดรน กล้องมองกลางคืน และเสื้อคลุม: Shapes = ของในมือและไอคอน (จุดจับอยู่ที่ 0 ปลายชี้ +y) Props = วัตถุในฉาก
 *  ห้ามนำเข้า items3d.ts scene.ts หรือ props*.ts ใช้แค่ ../geo */
import { GLOW, M, mixHex, shade, type Geo } from '../geo';
import type { Props, Shapes } from '../packs3d';

type V3 = [number, number, number];
/** เสื้อคลุมผ้าขี้ริ้วเย็บต่อกัน ชายขาดวิ่น เปิดด้านหน้า +z ใส่พอดีตัวคนสูงราว 1.7 เมตร เท้าอยู่ที่ 0  b = สีเลือด, wet = ทาเลือดแล้ว */
export function cloak(g: Geo, a: number, b: number, wet: boolean): void {
  const N = 16, Y = [1.5, 1.41, 1.14, .92, .66], X = [.1, .235, .325, .355, .385], Z = [.1, .165, .235, .27, .3], h = (i: number): number => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); }, at = (i: number, j: number): V3 => { const t = .34 + (i / N) * (Math.PI * 2 - .68), k = j === 4 ? h(i * 3) * .2 - .07 : 0, r = 1 + (i & 1 && j > 1 ? .05 : 0); return [Math.sin(t) * X[j] * r, Y[j] + k, Math.cos(t) * Z[j] * r - .015]; };
  g.mat = M.fabric; for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const q = h(i * 7 + j * 31), c = q < .2 ? mixHex(a, 0x6b5636, .6) : q < .38 ? mixHex(a, 0x39443c, .6) : shade(a, .88 + q * .2); g.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), wet ? mixHex(c, b, .16) : c, [.86, .86, 1, 1], true); }
  g.ball(0, 1.4, -.1, .125, shade(a, .82), .7, 9, 5); g.rod([-.1, 1.44, .09], [.1, 1.42, .1], .014, 0x8a744c, 5); g.rod([.03, 1.43, .105], [.05, 1.24, .15], .01, 0x8a744c, 4); if (!wet) return;
  // คราบเลือดเป็นดวงไม่เท่ากัน ไหลย้อยลงข้างล่าง แปะนอกผิวผ้านิดเดียว
  const on = (t: number, y: number): V3 => { let k = 0; while (k < 3 && y < Y[k + 1]) k++; const q = Math.max(0, Math.min(1, (Y[k] - y) / (Y[k] - Y[k + 1]))); return [Math.sin(t) * ((X[k] + (X[k + 1] - X[k]) * q) * 1.05 + .012), y, Math.cos(t) * ((Z[k] + (Z[k + 1] - Z[k]) * q) * 1.05 + .012) - .015]; };
  g.mat = M.plain; for (let n = 0; n < 17; n++) { const t0 = .5 + h(n * 11 + 5) * 5.3, y0 = .84 + h(n * 13 + 1) * .5, r = .035 + h(n * 17 + 9) * .07, c = shade(b, .62 + h(n * 19) * .5), m = 8, P = Array.from({ length: m }, (_, i) => { const w = i / m * Math.PI * 2, d = r * (.65 + h(n * 23 + i * 7) * .7) * (Math.sin(w) < -.6 ? 1.9 : 1); return on(t0 - Math.cos(w) * d / .32, Math.max(.7, y0 + Math.sin(w) * d)); }), o = on(t0, y0); for (let i = 0; i < m; i++) g.tri(o, P[i], P[(i + 1) % m], c, [1, .9, .9], true); }
}
/** กล้องมองกลางคืนพร้อมสายรัดหัว กลางหัวอยู่ที่ 0 มองไปทาง +z  on = เลนส์เรืองเขียว */
export function goggles(g: Geo, a: number, b: number, on: boolean): void {
  g.mat = M.fabric; g.push().scale(1, 1, 1.13); g.lathe(0, -.016, 0, [[.108, 0, .8], [.116, .004], [.116, .028], [.108, .032]], shade(a, .72), 18); g.pop(); let q: V3 = [0, .014, .128]; for (let i = 1; i <= 7; i++) { const t = i / 7 * Math.PI, n: V3 = [0, .014 + Math.sin(t) * .118, Math.cos(t) * .128]; g.rod(q, n, .009, shade(a, .72), 4); q = n; }
  g.mat = M.plain; g.box(0, -.026, .134, .132, .052, .03, a, { bottom: true }); g.box(0, .026, .132, .05, .018, .03, shade(a, .8), { bottom: true }); g.box(0, -.024, -.142, .07, .05, .026, shade(a, .85), { bottom: true });
  for (const s of [-1, 1]) {
    g.push().move(s * .034, 0, .146).rotX(Math.PI / 2); g.cyl(0, 0, 0, .0245, .046, shade(a, 1.12), 12, .0265); g.cyl(0, .046, 0, .0305, .022, shade(a, .66), 12); g.glow = on ? GLOW.always : GLOW.gloss; g.cyl(0, .0665, 0, .0235, .002, on ? b : mixHex(b, 0x0c2014, .55), 12); g.glow = GLOW.none; g.cyl(0, .014, 0, .0275, .006, 0x15181a, 12); g.pop();
  }
  g.glow = on ? GLOW.always : GLOW.none; g.box(.05, .012, .1492, .008, .008, .003, on ? 0xff5040 : 0x3a1814); g.glow = GLOW.none;
}
export const SCOUT_SHAPES: Shapes = {
  /** กระบอกคู่ เลนส์หน้าอยู่ +y ช่องมองอยู่ -y */
  binocs: (g, a, b) => {
    g.mat = M.plain; for (const s of [-1, 1]) {
      const x = s * .036; g.cyl(x, -.02, 0, .0245, .085, a, 12, .031); g.cyl(x, .065, 0, .0335, .02, b, 12); g.cyl(x * .92, -.055, 0, .0175, .036, shade(a, .85), 10, .023); g.cyl(x * .92, -.074, 0, .0205, .02, b, 10, .0185);
      g.glow = GLOW.gloss; g.cyl(x, .0855, 0, .028, .002, 0x3a2c58, 12); g.cyl(x * .92, -.0755, 0, .0135, .002, 0x24303a, 10, .0135, { bottom: true }); g.glow = GLOW.none; g.cyl(x, .012, 0, .0275, .008, b, 12); g.cyl(x, .03, 0, .0288, .008, b, 12);
    }
    g.box(0, .0, 0, .03, .05, .018, shade(a, .8), { bottom: true }); g.cyl(0, -.028, .002, .0085, .076, b, 9); g.cyl(0, .012, .003, .0115, .016, 0x4a5054, 10);
    g.mat = M.fabric; g.rod([-.062, .02, 0], [-.075, -.05, -.012], .0035, 0x2a241c, 4); g.rod([.062, .02, 0], [.075, -.05, -.012], .0035, 0x2a241c, 4); g.rod([-.075, -.05, -.012], [0, -.115, -.02], .0035, 0x2a241c, 4); g.rod([.075, -.05, -.012], [0, -.115, -.02], .0035, 0x2a241c, 4);
  },
  drone: (g, a) => { g.box(0, 0, 0, .16, .16, .16, a); }, nvg: (g, a, b) => { goggles(g, a, b, false); }, 
  zcloak: (g, a, b) => { g.push().scale(.3).move(0, -1.08, 0); cloak(g, a, b, true); g.pop(); },
};
export const SCOUT_PROPS: Props = {};
