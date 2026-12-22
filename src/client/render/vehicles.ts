/** โมเดลรถ: หน้ารถหัน +z จุดกำเนิดกลางคันระดับพื้น */
import { Geo, M, shade } from './geo';

type Sec = [number, number, number, number, number]; // z, ล่าง, บน, ครึ่งกว้างล่าง, ครึ่งกว้างบน
/** ต่อหน้าตัดหลายชั้นเป็นลำตัว */
export function loft(g: Geo, s: Sec[], c: number, o: { top?: number; caps?: boolean } = {}): void {
  for (let i = 0; i < s.length - 1; i++) {
    const [z0, b0, t0, w0, v0] = s[i], [z1, b1, t1, w1, v1] = s[i + 1];
    g.quad([w1, b1, z1], [w0, b0, z0], [v0, t0, z0], [v1, t1, z1], c, [.62, .62, 1, 1]);
    g.quad([-w0, b0, z0], [-w1, b1, z1], [-v1, t1, z1], [-v0, t0, z0], c, [.62, .62, 1, 1]);
    g.quad([-v0, t0, z0], [-v1, t1, z1], [v1, t1, z1], [v0, t0, z0], o.top ?? c);
  }
  if (o.caps !== false) {
    const a = s[0], b = s[s.length - 1];
    g.quad([a[3], a[1], a[0]], [-a[3], a[1], a[0]], [-a[4], a[2], a[0]], [a[4], a[2], a[0]], c, [.65, .65, 1, 1]);
    g.quad([-b[3], b[1], b[0]], [b[3], b[1], b[0]], [b[4], b[2], b[0]], [-b[4], b[2], b[0]], c, [.65, .65, 1, 1]);
  }
}
const cache = new Map<string, Geo>();

export function vehicleBody(kind: string, color: number, wreck = false): Geo {
  const key = `${kind}:${color}:${wreck ? 1 : 0}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const g = new Geo();
  if (wreck && kind !== 'moto') g.move(0, -.07, 0).rotZ(.018);
  const paint = wreck ? M.rust : M.metal, glass = wreck ? 0x1c2224 : 0x1b2a30;
  const arch = (x: number, z: number, r: number): void => { g.mat = M.plain; for (const s of [-1, 1]) g.push().move(s * x, r, z).rotZ(Math.PI / 2).cyl(0, -.02, 0, r + .07, .04, 0x111214, 12, r + .07, { lo: 1, bottom: true }).pop(); };
  const wheels = (x: number, zs: number[], r: number, w: number): void => { g.mat = M.plain; for (const z of zs) for (const s of [-1, 1]) if (!(wreck && s > 0 && z === zs[0])) g.wheel(s * x, r - (wreck ? .02 : 0), z, r, w); };
  const lamps = (x: number, y: number, z: number, w: number, h: number, c: number): void => { g.mat = M.plain; for (const s of [-1, 1]) g.box(s * x, y, z, w, h, .04, c, { lo: 1 }); };
  if (kind === 'sedan') {
    g.mat = paint;
    loft(g, [[-2.08, .42, .72, .72, .7], [-1.98, .3, .88, .84, .78], [-1.3, .27, .93, .88, .82], [.7, .27, .92, .88, .82], [1.5, .27, .82, .87, .8], [1.95, .3, .72, .82, .74], [2.08, .42, .6, .7, .66]], color);
    g.mat = M.glass;
    loft(g, [[-1.42, .9, .92, .78, .78], [-.82, .9, 1.38, .8, .63], [.1, .9, 1.38, .8, .63], [.82, .9, .92, .77, .77]], glass);
    g.mat = paint; g.box(0, 1.37, -.36, 1.3, .035, 1.02, color, { tx: .95, tz: .95 });
    for (const s of [-1, 1]) { g.rod([s * .78, .92, .82], [s * .635, 1.385, .1], .025, color, 4); g.rod([s * .8, .92, -.36], [s * .64, 1.385, -.36], .03, color, 4); g.rod([s * .78, .92, -1.42], [s * .635, 1.385, -.84], .035, color, 4); g.box(s * .93, .9, .55, .14, .1, .08, shade(color, .7)); }
    lamps(.6, .58, 2.0, .3, .12, wreck ? 0x7a7f80 : 0xf4f2e4); lamps(.62, .66, -2.03, .26, .14, 0xa81e1a);
    g.mat = M.plain; g.box(0, .32, 2.03, 1.5, .14, .08, 0x22252a); g.box(0, .32, -2.03, 1.5, .14, .08, 0x22252a); g.box(0, .44, 2.075, .42, .1, .02, 0xe8e8e0); g.box(0, .5, -2.075, .42, .1, .02, 0xe8e8e0);
    arch(.86, 1.3, .3); arch(.86, -1.3, .3); wheels(.8, [1.3, -1.3], .31, .2);
  } else if (kind === 'pickup') {
    if (wreck) g.scale(1, 1, .84);
    g.mat = paint;
    loft(g, [[-.28, .42, 1.02, .9, .88], [1.0, .42, 1.02, .92, .86], [1.12, .42, 1.0, .92, .84], [2.15, .42, .93, .9, .8], [2.38, .46, .8, .84, .76]], color);
    g.mat = M.glass; loft(g, [[-.27, 1.0, 1.02, .82, .82], [-.18, 1.0, 1.6, .84, .68], [.52, 1.0, 1.6, .84, .68], [1.12, 1.0, 1.02, .8, .8]], glass);
    g.mat = paint; g.box(0, 1.59, .16, 1.4, .04, .82, color, { tx: .95, tz: .92 });
    for (const s of [-1, 1]) {
      g.rod([s * .81, 1.02, 1.12], [s * .69, 1.6, .54], .03, color, 4); g.rod([s * .82, 1.0, -.25], [s * .69, 1.6, -.17], .04, color, 4); g.rod([s * .84, 1.02, .35], [s * .7, 1.6, .35], .025, color, 4);
      g.box(s * .98, 1.02, .85, .16, .14, .08, 0x22252a);
      g.box(s * .87, .42, -1.36, .08, .58, 2.12, color); g.box(s * .87, 1.0, -1.36, .11, .035, 2.14, shade(color, .75));
      // โครงเหล็กท้ายกระบะ
      if (!wreck) { g.mat = M.metal; g.rod([s * .85, 1.0, -.35], [s * .85, 1.78, -.35], .025, 0x9aa0a4, 5); g.rod([s * .85, 1.0, -2.36], [s * .85, 1.45, -2.36], .025, 0x9aa0a4, 5); g.rod([s * .85, 1.45, -2.36], [s * .85, 1.45, -.35], .022, 0x9aa0a4, 5); g.rod([s * .85, 1.0, -1.35], [s * .85, 1.45, -1.35], .02, 0x9aa0a4, 5); g.mat = paint; }
    }
    if (!wreck) { g.mat = M.metal; g.rod([-.85, 1.78, -.35], [.85, 1.78, -.35], .025, 0x9aa0a4, 5); g.mat = paint; }
    g.box(0, .42, -2.39, 1.72, .58, .07, color); g.mat = M.metal; g.box(0, .42, -1.36, 1.68, .08, 2.06, 0x34383c);
    g.mat = M.plain; g.box(0, .34, 0, 1.5, .12, 4.4, 0x17191b); g.box(0, .38, 2.4, 1.72, .18, .12, 0x2a2d30); g.box(0, .64, 2.36, .9, .14, .05, 0x17191b); g.box(0, .4, -2.45, 1.6, .12, .08, 0x2a2d30); g.box(0, .52, 2.47, .42, .1, .01, 0xe8e8e0);
    lamps(.66, .66, 2.33, .26, .16, wreck ? 0x7a7f80 : 0xf4f2e4); lamps(.82, .64, -2.42, .1, .24, 0xa81e1a);
    arch(.9, 1.55, .38); arch(.9, -1.5, .38); wheels(.82, [1.55, -1.5], .38, .24);
  } else if (kind === 'tuktuk') {
    const c2 = 0xe8c23a;
    g.mat = paint; loft(g, [[.5, .3, .95, .6, .56], [.95, .3, .98, .42, .36], [1.25, .36, .86, .2, .18]], color);
    g.box(0, .26, -.45, 1.26, .1, 1.9, shade(color, .6)); for (const s of [-1, 1]) { g.box(s * .62, .36, -.75, .06, .42, 1.2, color); g.box(s * .62, .78, -.75, .08, .04, 1.22, c2); g.rod([s * .52, .95, .52], [s * .5, 1.68, .3], .022, 0xc8ced2, 5); g.rod([s * .6, .78, -1.3], [s * .58, 1.68, -1.25], .022, 0xc8ced2, 5); g.rod([s * .6, .78, -.18], [s * .58, 1.68, -.2], .018, 0xc8ced2, 5); }
    g.box(0, .36, -1.36, 1.26, .5, .05, color); g.mat = M.fabric; g.box(0, .36, -.95, 1.1, .28, .55, 0xa82a2a); g.box(0, .62, -1.24, 1.1, .45, .1, 0xa82a2a); g.box(0, .4, .2, .5, .26, .36, 0x2a2420);
    g.mat = M.metal; g.box(0, 1.68, -.45, 1.3, .07, 1.95, [0x2a5a9a, 0x2f7a4a].includes(color) ? c2 : shade(color, 1.2), { tx: .94, tz: .96 }); g.mat = M.plain; g.box(0, 1.6, .5, .8, .1, .03, 0xf2ece0); g.box(0, 1.6, -1.42, .9, .1, .03, 0xc8322a);
    g.rod([0, .9, .82], [0, 1.08, .6], .018, 0x2a2c30, 5); g.rod([-.3, 1.08, .58], [.3, 1.08, .58], .016, 0x2a2c30, 5); g.mat = M.glass; g.quad([-.46, .98, .74], [.46, .98, .74], [.44, 1.55, .4], [-.44, 1.55, .4], 0x3a5560, [1, 1, 1.2, 1.2], true);
    lamps(.0, .7, 1.24, .16, .14, wreck ? 0x7a7f80 : 0xf4f2e4); lamps(.52, .5, -1.39, .12, .1, 0xa81e1a);
    g.wheel(0, .22, 1.12, .22, .11); wheels(.56, [-.95], .23, .13);
  } else {
    // มอเตอร์ไซค์
    const w = (z: number): void => { g.mat = M.plain; g.push().move(0, .29, z).rotZ(Math.PI / 2); g.lathe(0, 0, 0, [[.2, -.03], [.29, -.045], [.3, 0], [.29, .045], [.2, .03]], 0x1b1c1f, 14); g.lathe(0, 0, 0, [[.2, .03], [.2, -.03]], 0x55595d, 14); g.cyl(0, -.04, 0, .05, .08, 0x9aa0a4, 7); for (let i = 0; i < 5; i++) { const a = i * 1.257; g.rod([0, 0, 0], [Math.cos(a) * .21, 0, Math.sin(a) * .21], .009, 0xb0b6ba, 3); } g.pop(); };
    w(.62); w(-.6); g.mat = paint;
    loft(g, [[-.78, .62, .7, .07, .05], [-.45, .5, .74, .12, .1], [-.12, .42, .7, .1, .08], [.18, .4, .6, .08, .06]], color);
    loft(g, [[.2, .32, .5, .1, .07], [.36, .4, .86, .13, .09], [.5, .72, .98, .1, .06]], color); g.mat = M.fabric; g.box(0, .71, -.32, .22, .09, .74, 0x1a1a1c, { tx: .8, tz: .92 });
    g.mat = M.metal; g.box(0, .24, -.02, .16, .2, .34, 0x4a4e52); g.rod([.12, .26, -.05], [.14, .3, -.78], .035, 0x8a8f94, 6); for (const s of [-1, 1]) { g.rod([s * .06, .9, .42], [s * .07, .3, .62], .02, 0x8a8f94, 5); g.rod([s * .07, .3, -.6], [s * .1, .62, -.5], .018, 0x8a8f94, 5); g.rod([s * .03, .98, .4], [s * .28, 1.03, .3], .014, 0x2a2c30, 5); g.rod([s * .24, 1.02, .31], [s * .33, 1.03, .28], .02, 0x1a1a1c, 5); g.rod([s * .2, 1.04, .32], [s * .24, 1.18, .36], .006, 0x2a2c30, 3); g.box(s * .26, 1.17, .36, .09, .06, .02, 0x2a2c30); }
    g.mat = M.plain; g.box(0, .84, .5, .15, .13, .06, wreck ? 0x7a7f80 : 0xf4f2e4, { lo: 1 }); g.box(0, .64, -.82, .1, .07, .04, 0xa81e1a, { lo: 1 }); g.box(0, .44, -.84, .16, .12, .01, 0xe8e8e0); g.mat = M.metal; g.box(0, .52, .62, .1, .03, .3, color);
  }
  cache.set(key, g);
  return g;
}
/** ตำแหน่งไฟหน้าของรถแต่ละชนิด [x, y, z] */
export const HEADLIGHTS: Record<string, [number, number, number][]> = {
  sedan: [[-.6, .64, 2.04], [.6, .64, 2.04]], pickup: [[-.66, .74, 2.37], [.66, .74, 2.37]], tuktuk: [[0, .77, 1.28]], moto: [[0, .9, .55]],
};
export const CAR_COLORS = [0xd8dcdc, 0x2a2d32, 0x8a949a, 0xa82a24, 0x24427a, 0xc9b98a, 0x2f5a44, 0xd8782a];

/** เฮลิคอปเตอร์กู้ภัย หัวชี้ +z */
export function heliBody(): Geo {
  const g = new Geo(), c = 0x4a5a3c, dk = 0x2a332a; g.mat = M.metal; loft(g, [[-2.2, 1.25, 2.1, .32, .3], [-1.3, .72, 2.3, .85, .78], [.2, .55, 2.35, 1.0, .92], [1.5, .55, 2.1, .95, .8], [2.3, .68, 1.6, .7, .5], [2.75, .85, 1.25, .35, .22]], c);
  loft(g, [[-6.4, 1.75, 2.1, .1, .08], [-4.2, 1.55, 2.12, .18, .15], [-2.0, 1.25, 2.15, .36, .32]], c); g.push().move(0, 1.7, -6.2).box(0, 0, 0, .08, 1.35, .6, c, { tz: .6 }).pop(); g.box(0, 1.72, -5.5, 1.7, .05, .34, dk); g.mat = M.glass; g.quad([-.62, 1.35, 2.42], [.62, 1.35, 2.42], [.78, 2.02, 1.62], [-.78, 2.02, 1.62], 0x24343c, [1, 1, 1.3, 1.3], true); for (const s of [-1, 1]) g.quad([s * .97, 1.3, 1.5], [s * .99, 1.3, .7], [s * .9, 2.0, .7], [s * .84, 1.98, 1.4], 0x24343c, [1, 1, 1.2, 1.2], true);
  g.mat = M.plain; for (const s of [-1, 1]) g.box(s * .995, .75, -.75, .02, 1.25, 1.25, 0x14181a, { lo: 1 }); g.mat = M.metal; g.box(0, 2.28, -.1, .7, .28, 1.5, dk, { tx: .7, tz: .8 }); g.cyl(0, 2.5, .1, .07, .2, 0x55595d, 8); for (const s of [-1, 1]) { g.rod([s * .95, .08, -1.7], [s * .95, .08, 1.9], .045, 0x33383c, 6); g.rod([s * .95, .08, 1.9], [s * .95, .22, 2.2], .045, 0x33383c, 6); for (const z of [-.9, 1]) g.rod([s * .95, .08, z], [s * .6, .7, z], .04, 0x33383c, 5); } g.mat = M.plain; g.glow = 1; g.ball(0, .62, 2.1, .07, 0xfff4d0, 1, 7, 5); g.ball(0, 3.1, -6.3, .06, 0xff3020, 1, 6, 4); g.glow = 0; return g;
}
export function heliRotor(): Geo { const g = new Geo(); g.mat = M.metal; g.cyl(0, -.06, 0, .16, .14, 0x3a3f42, 8); for (let i = 0; i < 2; i++) { g.push().rotY(i * Math.PI / 2); g.box(0, 0, 0, 11, .03, .3, 0x202426); g.pop(); } return g; }
