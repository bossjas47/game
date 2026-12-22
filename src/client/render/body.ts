/** ร่างกายคน 1 เมชใช้ร่วมกันทุกตัว (ผู้เล่น+ซอมบี้) ขยับด้วยกระดูก 16 ชิ้นบน GPU */
import * as THREE from 'three';

/** ลำดับกระดูก */
export const B = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, handL: 5, armR: 6, foreR: 7, handR: 8, thighL: 9, shinL: 10, footL: 11, thighR: 12, shinR: 13, footR: 14, jaw: 15 } as const;
export const PARENT = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13, 2];
export const REST: [number, number, number][] = [
  [0, .93, 0], [0, 1.06, 0], [0, 1.48, 0], [.195, 1.385, 0], [.215, 1.115, 0], [.222, .865, 0], [-.195, 1.385, 0], [-.215, 1.115, 0], [-.222, .865, 0],
  [.092, .9, 0], [.098, .49, 0], [.1, .085, -.01], [-.092, .9, 0], [-.098, .49, 0], [-.1, .085, -.01], [0, 1.55, .03],
];
/** ช่องสี: 0 ผิว 1 เสื้อ 2 กางเกง 3 ผม 4 รองเท้า 5 เครื่องประดับ 6 แขนเสื้อท่อนล่าง 7 ขาท่อนล่าง */
export const PAL = { skin: 0, shirt: 1, pants: 2, hair: 3, shoe: 4, acc: 5, sleeve: 6, shin: 7 } as const;
/** ชิ้นส่วนเสริม (บิต) */
export const ATT = {
  hairShort: 1, hairLong: 2, hairBun: 3, cap: 4, ngob: 5, hardhat: 6, band: 7, chef: 8, police: 9, moto: 10, bagS: 11, bagL: 12, yam: 13, vest: 14, skirt: 15, armband: 16, apron: 17, reflect: 18, tie: 19, nurse: 20, gown: 21, hairMess: 22, wound: 23,
} as const;
export const attMask = (...a: number[]): number => a.reduce((m, i) => m | (1 << i), 0);

interface Ring { x: number; y: number; z: number; rx: number; rz: number; a: number; b?: number; w?: number; k?: number }
class Mesh {
  p: number[] = []; n: number[] = []; s: number[] = []; c: number[] = []; i: number[] = []; att = 0;
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, a: number, b: number, w: number, pal: number, k: number, sp = 0): number {
    const l = Math.hypot(nx, ny, nz) || 1; this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l); this.s.push(a, b, Math.round(w * 255), this.att); this.c.push(pal, Math.round(Math.min(1.9, k) * 127), sp, 0); return this.p.length / 3 - 1;
  }
  tube(r: Ring[], pal: number, seg: number, cap0 = false, cap1 = false, sp = 0, arc = 1, off = 0): void {
    const s = this.p.length / 3;
    r.forEach((q, j) => { const u = r[Math.max(0, j - 1)], d = r[Math.min(r.length - 1, j + 1)], dy = d.y - u.y, dr = (d.rx + d.rz - u.rx - u.rz) / 2; for (let k = 0; k <= seg; k++) { const t = off + (k / seg) * Math.PI * 2 * arc, c = Math.cos(t), e = Math.sin(t); this.v(q.x + c * q.rx, q.y, q.z + e * q.rz, c * q.rz * Math.abs(dy), -dr * Math.sign(dy) * Math.max(q.rx, q.rz), e * q.rx * Math.abs(dy), q.a, q.b ?? q.a, q.w ?? 0, pal, q.k ?? 1, sp); } });
    const up = r[r.length - 1].y > r[0].y;
    for (let j = 0; j < r.length - 1; j++) for (let k = 0; k < seg; k++) { const a = s + j * (seg + 1) + k, b = a + seg + 1; if (up) this.i.push(a, b, b + 1, a, b + 1, a + 1); else this.i.push(a, b + 1, b, a, a + 1, b + 1); }
    const cap = (q: Ring, dir: number): void => { const m = this.v(q.x, q.y, q.z, 0, dir, 0, q.a, q.b ?? q.a, q.w ?? 0, pal, q.k ?? 1, sp); const e: number[] = []; for (let k = 0; k <= seg; k++) { const t = off + (k / seg) * Math.PI * 2 * arc; e.push(this.v(q.x + Math.cos(t) * q.rx, q.y, q.z + Math.sin(t) * q.rz, 0, dir, 0, q.a, q.b ?? q.a, q.w ?? 0, pal, q.k ?? 1, sp)); } for (let k = 0; k < seg; k++) if (dir > 0) this.i.push(m, e[k + 1], e[k]); else this.i.push(m, e[k], e[k + 1]); };
    if (cap0) cap(r[0], up ? -1 : 1); if (cap1) cap(r[r.length - 1], up ? 1 : -1);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, bone: number, pal: number, k = 1, tx = 1, tz = 1, sp = 0): void {
    const X = w / 2, Z = d / 2, q = (a: number[], b: number[], c: number[], e: number[]): void => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const i = [a, b, c, e].map(o => this.v(o[0], o[1], o[2], nx, ny, nz, bone, bone, 0, pal, k, sp)); this.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
    const f = (sx: number, t: number, sz: number): number[] => [x + sx * X * (t ? tx : 1), y + t * h, z + sz * Z * (t ? tz : 1)];
    q(f(-1, 0, 1), f(1, 0, 1), f(1, 1, 1), f(-1, 1, 1)); q(f(1, 0, -1), f(-1, 0, -1), f(-1, 1, -1), f(1, 1, -1)); q(f(1, 0, 1), f(1, 0, -1), f(1, 1, -1), f(1, 1, 1)); q(f(-1, 0, -1), f(-1, 0, 1), f(-1, 1, 1), f(-1, 1, -1)); q(f(-1, 1, 1), f(1, 1, 1), f(1, 1, -1), f(-1, 1, -1)); q(f(-1, 0, -1), f(1, 0, -1), f(1, 0, 1), f(-1, 0, 1));
  }
}
const R = (x: number, y: number, z: number, rx: number, rz: number, a: number, b = a, w = 0, k = 1): Ring => ({ x, y, z, rx, rz, a, b, w, k });

function build(): Mesh {
  const m = new Mesh();
  // ลำตัว
  m.tube([R(0, .8, 0, .085, .085, 0, 0, 0, .75), R(0, .85, 0, .155, .115, 0, 0, 0, .85), R(0, .93, 0, .163, .118, 0), R(0, 1.0, .002, .152, .108, 0, 1, .25)], PAL.pants, 10, true);
  m.tube([R(0, .985, .002, .158, .114, 0, 1, .2, .9), R(0, 1.04, .004, .15, .108, 0, 1, .5), R(0, 1.14, .006, .158, .112, 1), R(0, 1.26, .004, .182, .122, 1), R(0, 1.35, 0, .186, .112, 1), R(0, 1.405, -.004, .15, .092, 1), R(0, 1.435, -.004, .082, .07, 1)], PAL.shirt, 10, false, true);
  m.tube([R(0, 1.42, .0, .052, .053, 1, 2, .2, .85), R(0, 1.5, .012, .047, .05, 2)], PAL.skin, 8);
  // หัว
  m.tube([R(0, 1.485, .026, .03, .034, 2, 2, 0, .8), R(0, 1.5, .03, .055, .06, 2, 2, 0, .9), R(0, 1.54, .018, .074, .083, 2), R(0, 1.6, .008, .083, .097, 2), R(0, 1.66, .004, .085, .099, 2), R(0, 1.715, 0, .076, .088, 2), R(0, 1.752, -.002, .05, .058, 2), R(0, 1.765, -.002, .01, .012, 2)], PAL.skin, 10, true, true);
  m.box(0, 1.575, .1, .024, .045, .026, 2, PAL.skin, 1.05, .6, .7); // จมูก
  for (const s of [-1, 1]) { m.box(s * .033, 1.612, .0905, .026, .012, .008, 2, 0, 1.6, 1, 1, 1); m.box(s * .033, 1.6125, .0935, .011, .011, .008, 2, 3, .3, 1, 1, 2); m.box(s * .034, 1.634, .092, .034, .008, .01, 2, PAL.hair, .8); m.box(s * .086, 1.585, 0, .014, .045, .03, 2, PAL.skin, .9); }
  m.box(0, 1.54, .094, .042, .009, .008, 2, 0, .55, 1, 1, 3);
  // แขน
  for (const s of [1, -1]) {
    const [A, F, H] = s > 0 ? [3, 4, 5] : [6, 7, 8], x = s * .195, sh = PAL.shirt;
    m.tube([R(x * .86, 1.42, 0, .035, .045, 1, A, .5), R(x, 1.405, 0, .06, .062, A, 1, .25), R(x * 1.02, 1.36, 0, .062, .062, A), R(s * .207, 1.26, 0, .053, .053, A, A, 0, .95), R(s * .211, 1.2, 0, .052, .052, A, A, 0, .85)], sh, 7, true);
    m.tube([R(s * .21, 1.24, 0, .044, .045, A, A, 0, .85), R(s * .214, 1.14, 0, .041, .042, A, F, .35), R(s * .216, 1.09, 0, .04, .041, F, A, .35)], PAL.sleeve, 7);
    m.tube([R(s * .216, 1.1, 0, .0415, .0425, F, A, .35), R(s * .218, 1.03, .002, .042, .043, F), R(s * .221, .93, .002, .032, .034, F), R(s * .222, .89, 0, .03, .032, F, H, .3, .85)], PAL.sleeve, 7);
    m.tube([R(s * .222, .9, 0, .025, .028, F, H, .4), R(s * .222, .86, .002, .022, .036, H), R(s * .22, .815, .006, .02, .042, H), R(s * .216, .775, .01, .016, .036, H), R(s * .212, .748, .012, .01, .024, H, H, 0, .85)], PAL.skin, 6, false, true);
    m.box(s * .212, .795, .042, .018, .05, .02, H, PAL.skin, .95);
  }
  // ขา
  for (const s of [1, -1]) {
    const [T, S, F] = s > 0 ? [9, 10, 11] : [12, 13, 14], x = s * .092;
    m.tube([R(x * .95, .93, 0, .07, .088, 0, T, .5), R(x, .85, 0, .08, .094, T, 0, .25), R(x * 1.02, .72, .004, .075, .083, T), R(x * 1.05, .56, .006, .06, .066, T), R(x * 1.06, .5, .006, .057, .062, T, S, .5)], PAL.pants, 8);
    m.tube([R(x * 1.05, .53, .006, .05, .055, T, S, .4, .9), R(x * 1.06, .47, .004, .054, .06, S, T, .4), R(x * 1.07, .36, -.008, .053, .06, S), R(x * 1.08, .2, -.008, .041, .045, S), R(x * 1.09, .1, -.004, .038, .042, S, F, .4, .8)], PAL.shin, 7);
    m.tube([R(x * 1.09, .13, -.008, .044, .052, S, F, .6), R(x * 1.09, .085, .004, .044, .07, F), R(x * 1.09, .05, .03, .046, .115, F), R(x * 1.09, .0, .034, .049, .125, F, F, 0, .6)], PAL.shoe, 8, false, true);
  }
  const at = (n: number, f: () => void): void => { m.att = n; f(); m.att = 0; };
  // ทรงผม
  const skull = (g: number, y0: number, k = 1): Ring[] => [R(0, y0, -.028, .083 + g, .082 + g, 2, 2, 0, .75 * k), R(0, 1.655, -.012, .09 + g, .1 + g, 2, 2, 0, .9 * k), R(0, 1.71, -.006, .084 + g, .098 + g, 2, 2, 0, k), R(0, 1.758, -.004, .06 + g, .07 + g, 2, 2, 0, 1.08 * k), R(0, 1.782, -.004, .016, .018, 2, 2, 0, 1.1 * k)];
  at(ATT.hairShort, () => { m.tube(skull(.005, 1.59), PAL.hair, 10, false, true); m.box(0, 1.668, .088, .13, .04, .022, 2, PAL.hair, 1, .8); });
  at(ATT.hairLong, () => { m.tube(skull(.008, 1.6), PAL.hair, 10, false, true); m.box(0, 1.665, .09, .14, .045, .024, 2, PAL.hair, 1, .8); m.tube([R(0, 1.36, -.075, .1, .032, 2, 1, .4, .7), R(0, 1.46, -.062, .105, .045, 2), R(0, 1.58, -.04, .1, .07, 2), R(0, 1.66, -.03, .094, .08, 2)], PAL.hair, 8, true); });
  at(ATT.hairBun, () => { m.tube(skull(.004, 1.6), PAL.hair, 10, false, true); m.tube([R(0, 1.66, -.12, .02, .02, 2), R(0, 1.685, -.125, .045, .042, 2), R(0, 1.72, -.125, .047, .044, 2), R(0, 1.75, -.12, .012, .012, 2)], PAL.hair, 7, true, true); m.box(0, 1.68, .088, .13, .03, .02, 2, PAL.hair, 1, .8); });
  at(ATT.hairMess, () => { m.tube(skull(.012, 1.57), PAL.hair, 9, false, true); for (let i = 0; i < 9; i++) { const a = i * .7 + .4, y = 1.68 + (i % 3) * .035; m.box(Math.cos(a) * .085, y, Math.sin(a) * .09 - .01, .045, .06, .045, 2, PAL.hair, .8 + (i % 3) * .15, .2, .2); } m.box(0, 1.655, .09, .12, .05, .02, 2, PAL.hair, .9, .7); });
  // หมวก
  at(ATT.cap, () => { m.tube([R(0, 1.665, 0, .098, .108, 2, 2, 0, .85), R(0, 1.73, 0, .095, .104, 2), R(0, 1.782, 0, .062, .068, 2, 2, 0, 1.1), R(0, 1.795, 0, .01, .01, 2, 2, 0, 1.15)], PAL.acc, 10, false, true); m.box(0, 1.665, .145, .13, .014, .1, 2, PAL.acc, .8, .8, .8); });
  at(ATT.ngob, () => { m.tube([R(0, 1.66, 0, .3, .3, 2, 2, 0, .8), R(0, 1.7, 0, .235, .235, 2, 2, 0, .95), R(0, 1.77, 0, .13, .13, 2, 2, 0, 1), R(0, 1.86, 0, .085, .085, 2, 2, 0, 1.05), R(0, 1.885, 0, .02, .02, 2, 2, 0, 1.1)], PAL.acc, 14, false, true, 4); m.tube([R(0, 1.7, 0, .23, .23, 2, 2, 0, .45), R(0, 1.655, 0, .295, .295, 2, 2, 0, .4)], PAL.acc, 14, false, false, 4); });
  at(ATT.hardhat, () => { m.tube([R(0, 1.665, 0, .108, .12, 2, 2, 0, .9), R(0, 1.72, 0, .108, .118, 2), R(0, 1.785, 0, .078, .085, 2, 2, 0, 1.08), R(0, 1.812, 0, .012, .014, 2, 2, 0, 1.12)], PAL.acc, 11, false, true); m.tube([R(0, 1.655, .012, .125, .15, 2, 2, 0, .8), R(0, 1.672, .01, .106, .118, 2)], PAL.acc, 11); m.box(0, 1.79, 0, .03, .03, .15, 2, PAL.acc, 1.1); });
  at(ATT.band, () => { m.tube([R(0, 1.655, 0, .096, .108, 2, 2, 0, .9), R(0, 1.69, 0, .097, .108, 2)], PAL.acc, 10); m.box(0, 1.66, -.13, .03, .03, .08, 2, PAL.acc); m.box(.02, 1.55, -.165, .02, .11, .012, 2, PAL.acc, .9); m.box(-.02, 1.57, -.165, .02, .09, .012, 2, PAL.acc, 1.1); });
  at(ATT.chef, () => { m.tube([R(0, 1.675, 0, .096, .106, 2, 2, 0, .85), R(0, 1.73, 0, .1, .11, 2), R(0, 1.77, 0, .128, .134, 2, 2, 0, 1.02), R(0, 1.83, 0, .125, .13, 2, 2, 0, 1.08), R(0, 1.855, 0, .07, .07, 2, 2, 0, 1.1)], PAL.acc, 11, false, true); });
  at(ATT.police, () => { m.tube([R(0, 1.68, 0, .098, .108, 2, 2, 0, .7), R(0, 1.725, .004, .1, .112, 2, 2, 0, .8), R(0, 1.75, .006, .142, .152, 2, 2, 0, 1), R(0, 1.775, .0, .13, .138, 2, 2, 0, 1.1), R(0, 1.785, 0, .02, .02, 2, 2, 0, 1.1)], PAL.shirt, 11, false, true); m.box(0, 1.675, .138, .13, .014, .07, 2, PAL.hair, .5, .85); m.box(0, 1.715, .117, .03, .03, .012, 2, PAL.acc, 1.8, 1, 1, 5); });
  at(ATT.moto, () => { m.tube([R(0, 1.5, .0, .1, .105, 2, 2, 0, .75), R(0, 1.56, .0, .122, .135, 2, 2, 0, .9), R(0, 1.66, 0, .13, .148, 2), R(0, 1.74, 0, .112, .128, 2, 2, 0, 1.08), R(0, 1.8, 0, .06, .07, 2, 2, 0, 1.12), R(0, 1.812, 0, .01, .01, 2, 2, 0, 1.15)], PAL.acc, 11, true, true); m.box(0, 1.585, .125, .17, .085, .04, 2, PAL.hair, .25, .9, .6, 2); });
  // กระเป๋า
  at(ATT.bagS, () => { m.box(0, 1.06, -.17, .25, .32, .12, 1, PAL.acc, .95, .9, .8); m.box(0, 1.09, -.24, .18, .15, .04, 1, PAL.acc, .8, .9, .8); for (const s of [-1, 1]) { m.box(s * .1, 1.12, .117, .035, .28, .014, 1, PAL.acc, .7); m.box(s * .1, 1.405, .02, .036, .02, .2, 1, PAL.acc, .75); } });
  at(ATT.bagL, () => { m.box(0, .98, -.2, .31, .46, .19, 1, PAL.acc, .95, .92, .85); m.box(0, 1.44, -.19, .29, .1, .17, 1, PAL.acc, .8, .8, .7); m.box(0, 1.02, -.32, .22, .2, .06, 1, PAL.acc, .8, .9, .7); for (const s of [-1, 1]) { m.box(s * .185, 1.0, -.2, .07, .2, .13, 1, PAL.acc, .75, .8); m.box(s * .11, 1.1, .117, .042, .3, .016, 1, PAL.acc, .65); m.box(s * .11, 1.405, .02, .044, .022, .22, 1, PAL.acc, .7); } });
  at(ATT.yam, () => { m.box(-.2, .84, -.02, .05, .26, .24, 0, PAL.acc, .95, 1, .9, 6); m.box(-.2, .8, -.02, .04, .05, .22, 0, PAL.acc, .7, 1, 1, 6); const n = 6; for (let i = 0; i < n; i++) { const t = i / n, x = -.18 + t * .28, y = 1.08 + t * .35; m.box(x, y, .118 - t * .03, .05, .075, .014, 1, PAL.acc, .8); m.box(x, y, -.12 + t * .03, .05, .075, .014, 1, PAL.acc, .8); } });
  // ชุด
  at(ATT.vest, () => { m.tube([R(0, 1.03, .004, .17, .13, 1, 0, .3, .8), R(0, 1.15, .006, .174, .132, 1), R(0, 1.28, .004, .186, .138, 1), R(0, 1.36, 0, .172, .122, 1, 1, 0, 1.1), R(0, 1.4, 0, .12, .1, 1)], PAL.hair, 10, false, false, 2); for (const x of [-.09, .02]) m.box(x + .03, 1.08, .135, .09, .09, .04, 1, PAL.hair, .7, 1, 1, 2); });
  at(ATT.reflect, () => { m.tube([R(0, 1.09, .006, .163, .117, 1), R(0, 1.13, .006, .165, .119, 1)], PAL.acc, 10, false, false, 7); m.tube([R(0, 1.24, .005, .186, .126, 1), R(0, 1.28, .004, .19, .129, 1)], PAL.acc, 10, false, false, 7); for (const s of [-1, 1]) m.box(s * .1, 1.13, .118, .035, .27, .012, 1, PAL.acc, 1.2, 1, 1, 7); });
  at(ATT.skirt, () => { m.tube([R(0, .36, .0, .185, .165, 9, 12, .5, .7), R(0, .6, 0, .182, .155, 9, 12, .5, .85), R(0, .8, 0, .175, .135, 0, 9, .3, .95), R(0, .93, 0, .17, .125, 0), R(0, 1.0, 0, .157, .114, 0, 1, .3)], PAL.pants, 12, false, false, 8); });
  at(ATT.apron, () => { m.box(0, .62, .125, .3, .72, .012, 0, PAL.acc, .95, .75); m.box(0, 1.12, .128, .2, .2, .012, 1, PAL.acc, 1, .8); });
  at(ATT.armband, () => { m.tube([R(.206, 1.27, 0, .06, .06, 3), R(.204, 1.32, 0, .066, .066, 3)], PAL.acc, 8); });
  at(ATT.tie, () => { m.box(0, 1.1, .124, .04, .28, .01, 1, PAL.acc, .9, .6); });
  at(ATT.nurse, () => { m.tube([R(0, 1.7, -.01, .098, .106, 2, 2, 0, .95), R(0, 1.76, -.02, .1, .09, 2, 2, 0, 1.1)], PAL.shirt, 10); m.box(0, 1.715, .1, .04, .012, .006, 2, PAL.acc); m.box(0, 1.702, .1, .012, .038, .006, 2, PAL.acc); });
  at(ATT.gown, () => { m.tube([R(0, .52, 0, .2, .17, 9, 12, .5, .75), R(0, .75, 0, .185, .15, 0, 9, .3, .9), R(0, .97, 0, .172, .125, 0, 1, .3), R(0, 1.05, 0, .166, .12, 1)], PAL.shirt, 12); });
  return m;
}

export const BONES = 16, ROW = 64;
const SKIN = /* glsl */`
uniform highp sampler2D uBones; attribute vec4 bone; attribute vec4 pal;
mat4 boneM(int b){ ivec2 p=ivec2(b*3,gl_InstanceID); vec4 a=texelFetch(uBones,p,0),c=texelFetch(uBones,p+ivec2(1,0),0),d=texelFetch(uBones,p+ivec2(2,0),0); return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.); }
mat4 skinM(){ float w=bone.z/255.; mat4 A=boneM(int(bone.x+.5)); return w>.004?A*(1.-w)+boneM(int(bone.y+.5))*w:A; }
vec3 hatFix(vec3 p){ int a=int(bone.w+.5); if((a==1||a==2||a==3||a==22)&&p.y>1.67){ vec4 f=texelFetch(uBones,ivec2(56,gl_InstanceID),0); int m=int(f.x+.5)|(int(f.y+.5)<<12); if((m&0x770)!=0){ float k=p.y-1.67; p.xz*=max(0.,1.-k*7.); p.y=1.67+k*.25; } } return p; }
bool hiddenAtt(){ int a=int(bone.w+.5); if(a==0) return false; vec4 f=texelFetch(uBones,ivec2(56,gl_InstanceID),0); int m=int(f.x+.5)|(int(f.y+.5)<<12); return ((m>>a)&1)==0; }
`;
export function bodyGeometry(): THREE.InstancedBufferGeometry {
  const m = build(), g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m.p), 3));
  const n = new Int8Array((m.n.length / 3) * 4); for (let i = 0; i < m.n.length / 3; i++) for (let k = 0; k < 3; k++) n[i * 4 + k] = Math.round(m.n[i * 3 + k] * 127);
  g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('bone', new THREE.BufferAttribute(new Uint8Array(m.s), 4)); g.setAttribute('pal', new THREE.BufferAttribute(new Uint8Array(m.c), 4));
  g.setIndex(m.i); g.instanceCount = 0; return g;
}

/** ใส่ระบบกระดูกให้วัสดุ Lambert + ลายผ้า เลือด คราบดิน */
export function charMaterial(common: string, uniforms: Record<string, THREE.IUniform>, bones: THREE.IUniform): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.customProgramCacheKey = () => 'chars';
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms, { uBones: bones });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vWN; varying vec3 vL; varying vec3 vLN; varying vec4 vAux; varying vec3 vCol; varying vec4 vF; varying vec4 vG;${SKIN}`)
      .replace('#include <beginnormal_vertex>', 'mat4 SM=skinM(); vec3 objectNormal=mat3(SM)*normal;')
      .replace('#include <begin_vertex>', `vec3 transformed=(SM*vec4(hatFix(position),1.)).xyz; vL=position; vLN=normal; vAux=vec4(0.);
vec4 pc=texelFetch(uBones,ivec2(48+int(pal.x+.5),gl_InstanceID),0); vCol=pc.rgb*(pal.y/127.); vF=texelFetch(uBones,ivec2(57,gl_InstanceID),0); vec4 f0=texelFetch(uBones,ivec2(56,gl_InstanceID),0); vG=vec4(pal.z,pal.x,f0.z,f0.w); vAux.x=pc.a;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nif(hiddenAtt()||vF.x<.01) gl_Position=vec4(2.,2.,2.,1.);')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW=transformed; vWN=normalize(objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + common + `varying vec4 vF; varying vec4 vG;
vec3 charCol(){ vec3 c=vCol; float sp=floor(vG.x+.5), pi=floor(vG.y+.5), sd=vG.w; vec3 p=vL; vec4 n=texture2D(uNoise,vec2(p.x+p.z*.7,p.y)*1.1+sd), n2=texture2D(uNoise,vec2(atan(p.x,p.z)*.35,p.y)*2.3+sd*1.7);
  float z=vF.z, pat=floor(vAux.x+.5);
  if(sp>.5&&sp<1.5){ c=mix(vec3(.62,.6,.56),vec3(.75,.72,.5),z); } else if(sp<2.5&&sp>1.5&&pi>2.5&&pi<3.5&&p.y>1.6&&p.y<1.63) c=mix(vec3(.02,.015,.01),vec3(.62,.62,.5),z); else if(sp>2.5&&sp<3.5) c=mix(vec3(.3,.12,.1),vec3(.08,.01,.01),z);
  else if(sp>3.5&&sp<4.5){ c*=.75+.35*step(.5,fract(length(p.xz)*26.)); } else if(sp>5.5&&sp<6.5){ c*=.7+.6*step(.5,fract(p.y*22.))*step(.3,fract(p.z*16.)); } else if(sp>6.5&&sp<7.5){ c=mix(c,vec3(.85,.9,.75),.25); }
  if(sp<.5||sp>7.5){
    if(pi>.5&&pi<1.5||pi>5.5&&pi<6.5||pi>1.5&&pi<2.5){
      if(pat>.5&&pat<1.5){ vec2 q=vec2(atan(p.x,p.z)*2.2,p.y*7.); float a=step(.5,fract(q.x*2.)),b=step(.5,fract(q.y*2.)); c*=.62+.28*a+.28*b; } // ตาราง
      else if(pat>1.5&&pat<2.5){ c=mix(c,vec3(.8,.78,.7),step(.62,fract(p.y*13.))*.75); } // ลายขวาง
      else if(pat>2.5&&pat<3.5){ vec2 q=vec2(atan(p.x,p.z)*5.,p.y*15.); q.x+=.5*mod(floor(q.y),2.); c=mix(c,vec3(.85,.75,.3),1.-smoothstep(.16,.24,length(fract(q)-.5))); } // ลายดอก
      else if(pat>3.5&&pat<4.5&&p.z>0.&&p.y>1.12&&p.y<1.32&&abs(p.x)<.08) c=mix(c,vec3(.85),.8); // โลโก้อก
    }
    c*=.88+.2*n.b;
  }
  if(pi>5.5&&pi<6.5||pi>6.5) c*=1.;
  // คราบดินและเลือด
  float dirt=vF.w; c=mix(c,vec3(.13,.09,.055),dirt*smoothstep(.42,.72,n.r+.25*(1.-smoothstep(0.,.7,p.y)))*.75);
  float bl=vG.z; if(bl>.01){ float m=n2.g*.7+n.r*.5+.24*z*(1.-smoothstep(.0,.14,abs(p.y-1.5)))+.12*(1.-smoothstep(0.,.3,abs(p.y-1.15)))*step(0.,p.z); float s=smoothstep(1.12-bl*.62,1.2-bl*.55,m); c=mix(c,vec3(.115,.01,.008)*(.5+.9*n.b),s*.92); }
  return c; }`)
      .replace('#include <clipping_planes_fragment>', 'if(vF.x<.99&&vF.x<=ign(gl_FragCoord.xy)+.001) discard;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb=charCol(); float ind=texture2D(uAO,vW.xz/256.).g;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(1.,.82,ind)*mix(.62,1.,smoothstep(0.,.6,vL.y));')
      .replace('#include <opaque_fragment>', `outgoingLight=worldLight(outgoingLight,diffuseColor.rgb,normalize(vWN),1.);
{ vec3 V=normalize(cameraPosition-vW); float rim=pow(1.-max(dot(V,normalize(vWN)),0.),2.5); outgoingLight+=diffuseColor.rgb*rim*(.12*uSky+litAt(vW.xz-V.xz*.4,vec3(0.,1.,0.))*.55); outgoingLight=mix(outgoingLight,vec3(1.1,.95,.8),vF.y); }
#include <opaque_fragment>`);
  };
  return mat;
}
export function charDepth(bones: THREE.IUniform): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial();
  m.customProgramCacheKey = () => 'charsD';
  m.onBeforeCompile = sh => { sh.uniforms.uBones = bones; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN).replace('#include <begin_vertex>', 'vec3 transformed=(skinM()*vec4(hatFix(position),1.)).xyz;').replace('#include <project_vertex>', '#include <project_vertex>\nif(hiddenAtt()||texelFetch(uBones,ivec2(57,gl_InstanceID),0).x<.5) gl_Position=vec4(2.,2.,2.,1.);'); };
  return m;
}
