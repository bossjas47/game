/** โมเดลรถ: หน้ารถหัน +z จุดกำเนิดกลางคันระดับพื้น ตัวถังเป็นผิวโค้งต่อเนื่อง ซุ้มล้อ กระจก ไฟ กันชนแยกชิ้น */
import { Geo, GLOW, M, lin, mixHex, shade } from './geo';
import { LITE } from './mats';

type V3 = [number, number, number]; type V2 = [number, number];
/** หนึ่งช่องของผิว: สี วัสดุ กลุ่มผิวเรียบ (ต่างกลุ่ม = ขอบคม) และการเรืองแสง */
interface Cell { c: number; m: number; s?: number; g?: number }
type Pick = (i: number, j: number) => Cell | null;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const ease = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const RUBBER = 0x1c1d20, DARK = 0x15171a, CHROME = 0xb4bbc0, PLATE = 0xe8e8e0, RED = 0xa81e1a, AMBER = 0xd07a20, LENS = 0xcfd6d9;

/** ผิวจากตารางจุดครึ่งคัน (x>0) แล้วสะท้อนอีกข้าง: แถวไล่จากกลางท้าย → ข้าง → กลางหน้า คอลัมน์ไล่จากล่างขึ้นบน */
function skin(g: Geo, P: V3[][], cell: Pick, o: { mirror?: boolean; k?: (p: V3) => number } = {}): void {
  const R = P.length - 1, C = P[0].length - 1, Q: (Cell | null)[] = [], N: V3[] = [], m0 = g.mat, g0 = g.glow, mir = o.mirror !== false;
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
    const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1], ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    Q.push(cell(i, j)); N.push([vy * uz - vz * uy, vz * ux - vx * uz, vx * uy - vy * ux]);
  }
  const same = (a: V3, b: V3): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-4;
  for (const e of mir ? [1, -1] : [1]) {
    const seen = new Map<string, number>();
    const vert = (i: number, j: number, f: Cell): number => {
      const s = f.s ?? 0, K = `${i},${j},${s},${f.c},${f.m}`, h = seen.get(K); if (h !== undefined) return h; let x = 0, y = 0, z = 0;
      for (let a = i - 1; a <= i; a++) for (let b = j - 1; b <= j; b++) { if (a < 0 || b < 0 || a >= R || b >= C) continue; const t = Q[a * C + b]; if (t && (t.s ?? 0) === s) { const n = N[a * C + b]; x += n[0]; y += n[1]; z += n[2]; } }
      const p = P[i][j]; if (mir && Math.abs(p[0]) < 1e-4) x = 0; g.mat = f.m; g.glow = f.g ?? 0; const r = g.v(p[0] * e, p[1], p[2], x * e, y, z, lin(f.c), o.k ? o.k(p) : 1); seen.set(K, r); return r;
    };
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
      const f = Q[i * C + j]; if (!f) continue; const a = vert(i, j, f), b = vert(i + 1, j, f), c = vert(i + 1, j + 1, f), d = vert(i, j + 1, f), A = P[i][j], B = P[i + 1][j], D = P[i][j + 1], E = P[i + 1][j + 1];
      if (!same(A, D) && !same(D, E) && !same(A, E)) g.i.push(...(e > 0 ? [a, d, c] : [a, c, d])); if (!same(A, B) && !same(B, E) && !same(A, E)) g.i.push(...(e > 0 ? [a, c, b] : [a, b, c]));
    }
  }
  g.mat = m0; g.glow = g0;
}
/** กวาดหน้าตัด [ยื่นออก, สูง] ไปตามแนวครึ่งคัน: กันชน ไฟ คิ้ว */
function sweep(g: Geo, path: V2[], prof: V2[], cell: Pick): void {
  const n = path.length - 1;
  skin(g, path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n, i + 1)]; let nx = b[1] - a[1], nz = a[0] - b[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (Math.abs(p[0]) < 1e-4) { nx = 0; nz = Math.sign(p[1]); } return prof.map(([u, y]): V3 => [p[0] + nx * u, y, p[1] + nz * u]); }), cell);
}
/** วงซ้อนกันเป็นชั้น [สูง, แนวครึ่งคัน] ใช้กับห้องโดยสารและหลังคา */
const rings = (g: Geo, L: [number, V2[]][], cell: Pick): void => skin(g, L[0][1].map((_, i) => L.map(([y, r]): V3 => [r[i][0], y, r[i][1]])), cell);
/** กล่องลบมุม นอร์มัลไล่ต่อกันที่ขอบ จึงดูมน */
function soft(g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, r: number, hex: number, lo = .82): void {
  const X = w / 2, Y = h / 2, Z = d / 2, col = lin(hex), id: number[] = []; y += Y;
  for (let k = 0; k < 8; k++) { const a = k & 1 ? 1 : -1, b = k & 2 ? 1 : -1, c = k & 4 ? 1 : -1, s = b > 0 ? 1 : lo; id.push(g.v(x + a * X, y + b * (Y - r), z + c * (Z - r), a, 0, 0, col, s), g.v(x + a * (X - r), y + b * Y, z + c * (Z - r), 0, b, 0, col, s), g.v(x + a * (X - r), y + b * (Y - r), z + c * Z, 0, 0, c, col, s)); }
  const q = (a: number, b: number, c: number, e: number): void => { const P = (i: number): V3 => [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]], O = (i: number): V3 => [g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]], A = P(a), B = P(b), D = P(c), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], n = O(a), m = O(c), f = (u[1] * v[2] - u[2] * v[1]) * (n[0] + m[0]) + (u[2] * v[0] - u[0] * v[2]) * (n[1] + m[1]) + (u[0] * v[1] - u[1] * v[0]) * (n[2] + m[2]); if (f > 0) g.i.push(a, b, c, a, c, e); else g.i.push(a, c, b, a, e, c); };
  for (let ax = 0; ax < 3; ax++) { const u = [2, 4, 1][ax], v = [4, 1, 2][ax], w1 = [1, 2, 4][ax], ax2 = [1, 2, 0][ax]; for (const s of [0, w1]) q(id[s * 3 + ax], id[(s | u) * 3 + ax], id[(s | u | v) * 3 + ax], id[(s | v) * 3 + ax]); for (const a of [0, w1]) for (const b of [0, u]) { q(id[(a | b) * 3 + ax], id[(a | b | v) * 3 + ax], id[(a | b | v) * 3 + ax2], id[(a | b) * 3 + ax2]); } }
  for (let k = 0; k < 8; k++) { const [a, b, c] = [id[k * 3], id[k * 3 + 1], id[k * 3 + 2]], s = (k & 1 ? 1 : -1) * (k & 2 ? 1 : -1) * (k & 4 ? 1 : -1); if (s > 0) g.i.push(a, b, c); else g.i.push(a, c, b); }
}
/** ล้อ: ยางไหล่มน ขอบล้อ และก้าน หน้าล้อหันออกข้าง s */
function wheel(g: Geo, x: number, y: number, z: number, r: number, w: number, s: number, hub: number, spokes = 6, seg = LITE.on ? 10 : 14): void {
  g.push().move(x, y, z).rotZ(-Math.PI / 2 * s); g.mat = M.plain; const h = w / 2; g.lathe(0, 0, 0, [[r * .5, -h, .5], [r * .94, -h, .8], [r, -h * .68], [r, h * .68], [r * .94, h], [r * .7, h + .006, .8], [r * .66, h - .012, .5]], RUBBER, seg);
  g.lathe(0, 0, 0, [[r * .67, h - .006], [r * .63, h - .008], [r * .58, h - r * .2, .45]], hub, seg); g.cyl(0, h - r * .24, 0, r * .6, .005, 0x101113, 8, r * .6, { lo: 1 }); const c = lin(hub), y1 = h - .02, y0 = h - r * .1;
  for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2, b = Math.PI / spokes * .46, P = (R: number, t: number, Y: number, k: number): number => g.v(Math.cos(a + t) * R, Y, Math.sin(a + t) * R, Math.cos(a) * .3, 1, Math.sin(a) * .3, c, k), p = P(r * .1, -b * 2.4, y1, 1), q = P(r * .1, b * 2.4, y1, 1), u = P(r * .62, b, y0, .8), v = P(r * .62, -b, y0, .8); g.i.push(p, q, u, p, u, v); }
  g.cyl(0, h - r * .1, 0, r * .17, r * .1, shade(hub, .85), 7, r * .13, { lo: .7 }); g.pop();
}
/** บังโคลนโค้งรอบล้อ */
function guard(g: Geo, x: number, y: number, z: number, r: number, w: number, a0: number, a1: number, hex: number, n = 6): void {
  const P: V3[][] = []; for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n), c = Math.cos(a), s = Math.sin(a); P.push([[w / 2, y + s * (r - .035), z + c * (r - .035)], [w / 2, y + s * (r - .008), z + c * (r - .008)], [w * .3, y + s * (r + .006), z + c * (r + .006)], [0, y + s * (r + .01), z + c * (r + .01)]]); }
  g.push().move(x, 0, 0); skin(g, a0 > a1 ? P : P.reverse(), () => ({ c: hex, m: g.mat, g: g.glow })); g.pop();
}

interface Body { /** [z, ครึ่งกว้าง, ไหล่ข้าง, ฝากลาง] ไล่จากท้ายไปหน้า */ st: [number, number, number, number][]; base: number; zw: number[]; r: number; R: number }
/** ผิวข้างตัวถังพร้อมซุ้มล้อ คืนฟังก์ชันหาจุดบนผิวข้าง (z, สัดส่วนความสูง) ไว้แปะรอยต่อและมือจับ */
function shell(g: Geo, B: Body, cell: Pick, over?: (z: number, p: V3[], w: number, belt: number) => void): { at: (z: number, f: number) => V3 } {
  const at = (z: number): number[] => { const S = B.st; let i = 0; while (i < S.length - 2 && z > S[i + 1][0]) i++; const a = S[i], b = S[i + 1], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)]; };
  const bot = (z: number): number => { let y = B.base; for (const c of B.zw) { const d = Math.abs(z - c); if (d < B.R) y = Math.max(y, B.r + Math.sqrt(B.R * B.R - d * d)); } return y; };
  const zs = B.st.map(s => s[0]); const A = LITE.on ? 6 : 8; for (const c of B.zw) for (let k = 0; k <= A; k++) zs.push(c + Math.cos(k / A * Math.PI) * B.R * (k % A ? 1 : 1.0001)); zs.sort((a, b) => a - b); const key = new Set(B.st.map(s => s[0])), Z = zs.filter((z, i) => { const p = zs[i - 1]; return i === 0 || z - p > .02 || (key.has(z) && !key.has(p) && z - p > 1e-6); });
  const side = (z: number, f: number): V3 => { const [w, belt] = at(z), b = bot(z), fl = B.zw.reduce((m, c) => Math.max(m, 1 - ease(B.R, B.R + .2, Math.abs(z - c))), 0) * .02, x = f < .14 ? mix(w - .024 + fl, w - .004 + fl, f / .14) : f < .52 ? mix(w - .004 + fl, w + fl * .5, (f - .14) / .38) : f < .86 ? mix(w + fl * .5, w - .012, (f - .52) / .34) : mix(w - .012, w - .045, (f - .86) / .14); return [x, mix(b, belt, f), z]; };
  const P = Z.map(z => { const [w, belt, top] = at(z), p: V3[] = [[w - .3, bot(z), z], side(z, 0), side(z, .14), side(z, .52), side(z, .86), side(z, 1), [w - .13, mix(belt, top, .6), z], [w * .5, mix(belt, top, .93), z], [0, top, z]]; over?.(z, p, w, belt); return p; });
  skin(g, P, cell, { k: p => mix(.7, 1, ease(.2, .7, p[1])) }); return { at: side };
}
/** ปิดหน้า/ท้ายตัวถังด้วยแผ่นโค้งน้อย ๆ */
function face(g: Geo, st: [number, number, number, number], base: number, dir: number, hex: number): void {
  const [z, w, belt, top] = st, E: V2[] = [[0, base], [w - .024, base], [w, mix(base, belt, .5)], [w - .012, mix(base, belt, .86)], [w - .045, belt], [w - .13, mix(belt, top, .6)], [w * .5, mix(belt, top, .93)], [0, top]], c = lin(hex), ym = (base + top) / 2, h = (top - base) / 2;
  for (const e of [1, -1]) { const m = g.v(0, ym, z + dir * .012, 0, 0, dir, c), id = E.map(([x, y]) => g.v(x * e, y, z, x * e / w * .5, (y - ym) / h * .45, dir, c, .9)); for (let i = 0; i < E.length - 1; i++) if (e * dir > 0) g.i.push(m, id[i], id[i + 1]); else g.i.push(m, id[i + 1], id[i]); }
}
/** เส้นรอยต่อแผ่นตัวถัง */
function seam(g: Geo, pts: V3[], w: number, along: 'y' | 'z'): void {
  const d = w / 2; for (const e of [1, -1]) for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], x = .006, q: [V3, V3, V3, V3] = along === 'z' ? [[(a[0] + x) * e, a[1], a[2] + d], [(a[0] + x) * e, a[1], a[2] - d], [(b[0] + x) * e, b[1], b[2] - d], [(b[0] + x) * e, b[1], b[2] + d]] : [[(a[0] + x) * e, a[1] - d, a[2]], [(b[0] + x) * e, b[1] - d, b[2]], [(b[0] + x) * e, b[1] + d, b[2]], [(a[0] + x) * e, a[1] + d, a[2]]]; if (e < 0) q.reverse(); if (along === 'y') q.reverse(); g.quad(...q, DARK); }
}
/** บุบและยับสำหรับซากรถ ช่วงหน้ายับกว่า */
function dent(g: Geo, from: number, seed: number, z0: number): void {
  for (let i = from * 3; i < g.p.length; i += 3) { const x = g.p[i], y = g.p[i + 1], z = g.p[i + 2], k = ease(z0, z0 + .9, z), u = Math.sin(z * 4.3 + y * 5.1 + seed) * Math.sin(x * 3.7 + seed * 1.7), v = Math.sin(x * 7.3 + z * 9.1 + seed * 2.3); g.p[i] += u * .022; g.p[i + 1] += v * (.008 + k * .045) * ease(.3, .8, y); g.p[i + 2] -= k * (.05 + .07 * Math.abs(v)); }
}
const box4 = (g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, c: number): void => { for (const s of [-1, 1]) g.box(s * x, y, z, w, h, d, c, { lo: 1 }); };
const cache = new Map<string, Geo>();

export function vehicleBody(kind: string, color: number, wreck = false): Geo {
  const key = `${kind}:${color}:${wreck ? 1 : 0}:${LITE.on ? 1 : 0}`, hit = cache.get(key); if (hit) return hit;
  const g = new Geo(), pm = wreck ? M.rust : M.metal, pg = wreck ? 0 : GLOW.gloss, hub = wreck ? 0x54504a : 0xa9afb4, flat = wreck ? .025 : 0; if (wreck && kind !== 'moto') g.rotZ(.014);
  const paint: Cell = { c: color, m: pm, s: 0, g: pg }, glass: Cell = wreck ? { c: 0x3a3c35, m: M.concrete, s: 1 } : { c: 0x141c20, m: M.glass, s: 1 }, trim: Cell = { c: DARK, m: M.plain, s: 2 }, on = (m: number, gl = 0): void => { g.mat = m; g.glow = gl; };
  const lens = (c: number): Cell => ({ c: wreck ? shade(c, .45) : c, m: M.plain, s: 3, g: pg }), VS = [.06, .14, .52, .86, 1], wheels = (x: number, zs: number[], r: number, w: number, n = 6): void => { on(M.plain); for (const z of zs) for (const s of [-1, 1]) if (!(wreck && s > 0 && z === zs[0])) wheel(g, s * x, r - flat, z, r, w, s, hub, n); else g.wheel(x - .05, r * .72, z, r * .42, .05, 0x4a3a30, 0x3a3029); };
  /** ไฟหุ้มมุม: ขอบดำรอบเลนส์ ช่วงแรกเป็นไฟเลี้ยว */
  const lamp = (path: V2[], y0: number, y1: number, col: (i: number) => number, out = .012): void => sweep(g, path, [[-.02, y0], [out, y0 + .004], [out + .003, y0 + .022], [out + .006, (y0 + y1) / 2], [out + .001, y1 - .02], [-.02, y1]], (i, j) => (j === 1 || j === 4 || j === 0 ? trim : lens(j === 3 ? shade(col(i), .8) : col(i))));

  if (kind === 'sedan') {
    const st: Body['st'] = [[-2.06, .64, .8, .85], [-2.02, .74, .845, .91], [-1.93, .81, .885, .95], [-1.7, .84, .9, .972], [-1.34, .852, .905, .975], [0, .86, .895, .93], [.8, .86, .885, .925], [1.3, .85, .85, .9], [1.72, .825, .795, .84], [1.92, .785, .745, .785], [2.01, .71, .695, .725], [2.05, .61, .65, .672]], B: Body = { st, base: .235, zw: [1.28, -1.28], r: .3, R: .362 };
    const zs: number[] = [], T = shell(g, B, (i, j) => (j === 0 ? trim : j > 5 && zs[i] > -1.3 && zs[i + 1] < .81 ? null : paint), z => { zs.push(z); });
    on(pm, pg); face(g, st[0], .235, -1, color); face(g, st[st.length - 1], .235, 1, color);
    const lo: V2[] = [[0, -1.47], [.54, -1.44], [.65, -1.38], [.715, -1.24], [.745, -.98], [.762, -.27], [.765, -.2], [.76, .52], [.742, .71], [.69, .8], [.36, .91], [0, .94]], up: V2[] = [[0, -.79], [.46, -.77], [.54, -.73], [.58, -.63], [.592, -.54], [.6, -.24], [.6, -.18], [.594, .08], [.578, .15], [.53, .2], [.28, .26], [0, .28]], at = (t: number, b: number): V2[] => lo.map((p, i): V2 => [mix(p[0], up[i][0], t) + (p[0] ? b : 0), mix(p[1], up[i][1], t)]), win = [1, 0, 0, 2, 1, 2, 1, 0, 0, 1, 1];
    rings(g, [[.895, lo], [.94, at(.1, .012)], [1.315, at(.9, .014)], [1.362, up], [1.4, up.map((p): V2 => [p[0] * .8, mix(p[1], -.25, .14)])], [1.415, up.map((p): V2 => [0, mix(p[1], -.25, .3)])]], (i, j) => (j === 1 && win[i] ? win[i] === 1 ? glass : trim : paint));
    on(M.plain); for (const z of [.74, -.25, -.82]) seam(g, VS.map(f => T.at(z, f)), .012, 'z'); seam(g, [-.7, -.25, .2, .74].map(z => T.at(z, .06)), .012, 'y');
    for (const e of [1, -1]) { for (const [a, b] of [[1.0, 1.35], [1.35, 1.7], [1.7, 1.9]]) { const X = (z: number): V3 => { const q = T.at(z, 1); return [e * (q[0] - .075), q[1] + .017 - (z > 1.6 ? .003 : 0), z]; }, p = X(a), q = X(b), d = .006; const Q: [V3, V3, V3, V3] = [[p[0] + d, p[1], p[2]], [p[0] - d, p[1], p[2]], [q[0] - d, q[1], q[2]], [q[0] + d, q[1], q[2]]]; g.quad(...Q, DARK); } }
    on(pm, pg); for (const s of [-1, 1]) { soft(g, s * .9, .925, .55, .16, .105, .085, .028, color); on(M.plain); g.box(s * .8, .905, .55, .1, .04, .05, DARK); g.box(s * .9, .94, .505, .12, .075, .006, 0x7f8a90, { lo: 1 }); for (const z of [.02, -.68]) soft(g, s * (T.at(z, .8)[0] + .012), .765, z, .022, .03, .15, .008, wreck ? DARK : shade(color, .8)); on(pm, pg); }
    const fp: V2[] = [[.853, 1.66], [.832, 1.78], [.79, 1.95], [.7, 2.035], [.5, 2.075], [0, 2.09]], rp: V2[] = [[0, -2.1], [.5, -2.085], [.72, -2.03], [.81, -1.92], [.848, -1.74], [.856, -1.66]], bp: V2[] = [[-.05, .2], [.006, .225], [.016, .34], [.006, .46], [-.03, .49]]; sweep(g, fp, bp, () => paint); sweep(g, rp, bp, () => paint);
    lamp([[.832, 1.73], [.8, 1.9], [.735, 1.985], [.65, 2.035], [.44, 2.058]], .53, .655, i => (i === 0 ? AMBER : LENS)); lamp([[.42, -2.068], [.51, -2.066], [.68, -2.052], [.77, -1.99], [.825, -1.86]], .6, .78, i => (i === 0 ? 0xb9b4ac : RED));
    on(M.plain); soft(g, 0, .545, 2.045, .8, .095, .04, .012, DARK); on(M.metal, pg); for (const y of [.57, .605]) g.box(0, y, 2.066, .74, .012, .01, CHROME); on(M.plain); soft(g, 0, .255, 2.092, .96, .095, .03, .012, DARK); box4(g, .57, .27, 2.066, .12, .06, .03, wreck ? 0x565a58 : 0xb9c2c4); g.box(0, .37, 2.112, .36, .095, .008, PLATE); g.box(0, .62, -2.075, .42, .1, .008, PLATE); soft(g, 0, .245, -2.102, .9, .085, .03, .012, DARK);
    g.box(0, .24, 0, 1.12, .5, 3.7, 0x0e0f11, { lo: 1 }); for (const e of [-.3, .22]) g.rod([e, .945, .93], [e + .26, 1.13, .69], .008, DARK, 3); on(M.metal); g.rod([-.48, .25, -2.13], [-.48, .25, -1.8], .028, 0x6a6a68, 6); wheels(.745, [1.28, -1.28], .3, .19, 5);
  } else if (kind === 'pickup') {
    if (wreck) g.scale(1, 1, .84);
    const RB = -2.36, st: Body['st'] = [[RB, .872, 1.02, .53], [-.37, .885, 1.02, .53], [-.335, .885, 1.02, .53], [-.3, .89, 1.02, 1.02], [.9, .898, 1.02, 1.03], [1.13, .898, 1.015, 1.06], [1.75, .888, .99, 1.045], [2.12, .865, .96, 1.0], [2.25, .83, .93, .965], [2.33, .76, .885, .915], [2.36, .68, .845, .87]], B: Body = { st, base: .42, zw: [1.55, -1.5], r: .38, R: .458 }, zs: number[] = [];
    const inner: Cell = { c: shade(color, .72), m: pm, s: 4 }, T = shell(g, B, (i, j) => { const b = zs[i + 1]; if (b < -.36) return j === 0 ? trim : j < 5 ? paint : j === 5 ? { c: 0x24272a, m: M.plain, s: 5 } : j === 6 ? inner : { c: 0x4a4f53, m: M.metal, s: 6 }; if (b < -.29) return j < 5 ? trim : null; return j < 2 ? trim : j > 5 && b < .91 ? null : paint; }, (z, p, w, belt) => { zs.push(z); if (z < -.32) { p[5] = [w - .012, belt, z]; p[6] = [w - .09, belt, z]; p[7] = [w - .1, .53, z]; p[8] = [0, .53, z]; } });
    on(pm, pg); face(g, st[st.length - 1], .42, 1, color); on(pm); g.quad([.79, .53, -.365], [-.79, .53, -.365], [-.79, 1.02, -.365], [.79, 1.02, -.365], shade(color, .72)); soft(g, 0, .98, -.36, 1.7, .05, .05, .014, 0x24272a); for (const s of [-1, 1]) soft(g, s * .675, .5, -1.5, .24, .29, .92, .05, shade(color, .66));
    on(pm, pg); soft(g, 0, .47, RB - .035, 1.7, .55, .065, .018, color); on(M.plain); soft(g, 0, .87, RB - .07, .2, .06, .015, .006, DARK); on(pm); g.box(0, .6, RB - .0705, 1.3, .015, .006, shade(color, .7)); g.box(0, .8, RB - .0705, 1.3, .015, .006, shade(color, .7)); on(M.plain); box4(g, .845, .74, RB - .055, .085, .2, .05, wreck ? 0x5a1a16 : RED); box4(g, .845, .675, RB - .055, .085, .06, .05, wreck ? 0x5a4a30 : AMBER); box4(g, .845, .62, RB - .055, .085, .05, .05, 0xb8b8b0);
    const lo: V2[] = [[0, -.3], [.62, -.3], [.76, -.29], [.835, -.23], [.842, -.12], [.845, .3], [.845, .36], [.838, .82], [.822, .98], [.765, 1.05], [.4, 1.12], [0, 1.14]], up: V2[] = [[0, -.2], [.54, -.2], [.63, -.19], [.675, -.13], [.68, -.05], [.685, .25], [.685, .31], [.68, .38], [.662, .44], [.61, .485], [.32, .53], [0, .545]], at = (t: number, b: number): V2[] => lo.map((p, i): V2 => [mix(p[0], up[i][0], t) + (p[0] ? b : 0), mix(p[1], up[i][1], t)]), win = [1, 0, 0, 0, 1, 2, 1, 0, 0, 1, 1];
    rings(g, [[1.02, lo], [1.062, at(.08, .01)], [1.53, at(.9, .012)], [1.582, up], [1.622, up.map((p): V2 => [p[0] * .8, mix(p[1], .15, .14)])], [1.638, up.map((p): V2 => [0, mix(p[1], .15, .3)])]], (i, j) => (j === 1 && win[i] ? win[i] === 1 ? glass : trim : paint));
    on(M.plain); for (const z of [.99, .33]) seam(g, VS.slice(1).map(f => T.at(z, f)), .013, 'z');
    on(pm, pg); for (const s of [-1, 1]) { soft(g, s * .985, 1.05, .78, .17, .17, .09, .03, wreck ? DARK : color); on(M.plain); g.box(s * .88, 1.06, .78, .1, .05, .05, DARK); g.box(s * .985, 1.07, .732, .13, .13, .006, 0x7f8a90, { lo: 1 }); soft(g, s * (T.at(.45, .8)[0] + .012), .885, .45, .022, .035, .15, .008, DARK); soft(g, s * .86, .33, .35, .1, .05, 1.35, .018, 0x202326); on(pm, pg); }
    const fp: V2[] = [[.905, 2.0], [.9, 2.12], [.86, 2.28], [.77, 2.38], [.5, 2.42], [0, 2.435]], fb: V2[] = [[-.06, .35], [.0, .37], [.014, .48], [.0, .6], [-.05, .625]]; sweep(g, fp, fb, () => paint); sweep(g, [[0, -2.44], [.6, -2.44], [.84, -2.41], [.885, -2.32], [.89, -2.1]], [[-.04, .37], [.01, .385], [.014, .44], [.0, .485], [-.06, .49]], () => ({ c: wreck ? 0x4a4640 : CHROME, m: pm, s: 0, g: pg }));
    lamp([[.86, 2.13], [.832, 2.245], [.765, 2.325], [.68, 2.362], [.46, 2.375]], .675, .85, i => (i === 0 ? AMBER : LENS)); on(M.plain); soft(g, 0, .645, 2.355, .88, .195, .05, .016, DARK); on(M.metal, pg); for (const y of [.68, .735, .79]) g.box(0, y, 2.38, .84, .018, .012, wreck ? 0x5a5852 : CHROME); on(M.plain); soft(g, 0, .39, 2.436, .96, .1, .035, .012, DARK); box4(g, .61, .43, 2.415, .13, .07, .03, wreck ? 0x565a58 : 0xb9c2c4); g.box(0, .5, 2.458, .36, .095, .008, PLATE); g.box(0, .505, -2.462, .42, .1, .008, PLATE);
    g.box(0, .3, -1.3, 1.12, .21, 2.0, 0x0e0f11, { lo: 1 }); g.box(0, .3, 1.0, 1.12, .5, 2.6, 0x0e0f11, { lo: 1 }); for (const e of [-.34, .24]) g.rod([e, 1.075, 1.13], [e + .3, 1.28, .92], .009, DARK, 3); if (!wreck) g.rod([.8, 1.03, 1.04], [.82, 1.72, .9], .006, DARK, 3); on(M.metal); g.rod([.55, .33, -2.4], [.55, .33, -1.9], .032, 0x6a6a68, 6);
    // โครงเหล็กท้ายกระบะ
    if (!wreck) { on(M.metal); const t = 0x8f979c; for (const s of [-1, 1]) { const x = s * .835; g.rod([x, 1.0, -.42], [x, 1.76, -.42], .024, t, 6); g.rod([x, 1.76, -.42], [x, 1.76, -.38], .024, t, 6); g.rod([x, 1.0, -2.3], [x, 1.44, -2.3], .022, t, 6); g.rod([x, 1.44, -2.31], [x, 1.44, -.42], .022, t, 6); g.rod([x, 1.22, -2.3], [x, 1.22, -.42], .014, t, 5); g.rod([x, 1.0, -1.36], [x, 1.44, -1.36], .018, t, 5); } for (const y of [1.76, 1.44]) g.rod([-.835, y, -.42], [.835, y, -.42], .024, t, 6); for (const x of [-.3, .3]) g.rod([x, 1.02, -.42], [x, 1.76, -.42], .014, t, 5); }
    wheels(.785, [1.55, -1.5], .38, .235, 6); on(M.plain); for (const z of [1.08, -1.98]) box4(g, .79, .2, z, .22, .24, .012, 0x1a1b1d);
  } else if (kind === 'tuktuk') {
    const c2 = 0xe8c23a, blue = [0x2a5a9a, 0x2f7a4a].includes(color), roof = blue ? c2 : shade(color, 1.12), vinyl = 0x9a2626, pipe = wreck ? 0x77706a : 0xc2c9cd, paint2: Cell = { ...paint, c: c2, s: 7 };
    // ท้ายรถ: แผงข้างโค้งและซุ้มล้อ
    const st: Body['st'] = [[-1.36, .52, .74, .74], [-1.32, .6, .77, .77], [-1.22, .635, .78, .78], [-.8, .645, .78, .78], [-.2, .645, .76, .76], [-.14, .63, .74, .74]], B: Body = { st, base: .27, zw: [-.92], r: .23, R: .29 }; shell(g, B, (_, j) => (j === 0 ? trim : j < 5 ? j === 3 ? paint2 : paint : null)); on(pm, pg); face(g, st[0], .27, -1, color);
    on(pm); for (const e of [1, -1]) { const q: [V3, V3, V3, V3] = [[e * .57, .3, -1.3], [e * .57, .3, -.16], [e * .57, .76, -.16], [e * .57, .78, -1.3]]; if (e < 0) q.reverse(); g.quad(...q, shade(color, .6)); g.quad([e > 0 ? .57 : -.64, .78, -.16], [e > 0 ? .64 : -.57, .78, -.16], [e > 0 ? .64 : -.57, .785, -1.3], [e > 0 ? .57 : -.64, .785, -1.3], pipe); }
    g.box(0, .23, -.42, 1.24, .07, 1.86, shade(color, .55), { bottom: true }); g.box(0, .3, -.1, 1.0, .01, 1.1, 0x4a4e52);
    // หน้ากากหน้า
    const c0: V2[] = [[.5, .5], [.47, .78], [.34, .98], [.17, 1.09], [0, 1.12]], c1: V2[] = [[.56, .46], [.54, .74], [.42, .96], [.22, 1.08], [0, 1.115]], cv: V2[] = [[.57, .42], [.555, .66], [.45, .85], [.24, .95], [0, .98]]; rings(g, [[.3, c0], [.42, c1], [.72, c1.map(([x, z]): V2 => [x * 1.02, z - .015])], [.92, cv], [.965, cv.map(([x, z]): V2 => [x * .9, z - .07])], [.95, cv.map(([x, z]): V2 => [x * .55, z - .3])]], (_, j) => (j === 1 ? paint2 : j === 4 ? { ...trim, c: 0x26282b } : paint));
    on(pm); g.quad([.55, .3, .48], [-.55, .3, .48], [-.52, .95, .62], [.52, .95, .62], shade(color, .5));
    // หลังคาผ้าใบโค้งบนโครงท่อ
    const r0: V2[] = [[0, -1.42], [.48, -1.41], [.61, -1.35], [.655, -1.22], [.66, -.45], [.655, .24], [.6, .42], [.44, .5], [0, .53]], rk = (k: number, z: number): V2[] => r0.map(([x, q]): V2 => [x * k, mix(q, -.45, z)]); rings(g, [[1.585, r0.map(([x, q]): V2 => [x * 1.012, q * 1.008])], [1.645, rk(1.006, 0)], [1.69, rk(.965, .035)], [1.735, rk(.6, .3)], [1.748, rk(0, .5)]], (_, j) => (j === 0 ? { ...paint, c: blue ? color : c2, s: 8 } : { ...paint, c: roof }));
    on(M.plain); g.quad([-.6, 1.6, .4], [-.6, 1.6, -1.34], [.6, 1.6, -1.34], [.6, 1.6, .4], 0x3a3a38);
    on(M.metal, pg); for (const s of [-1, 1]) { g.rod([s * .54, .94, .64], [s * .53, 1.62, .34], .02, pipe, 6); g.rod([s * .6, .76, -1.26], [s * .585, 1.62, -1.24], .02, pipe, 6); g.rod([s * .605, .76, -.18], [s * .59, 1.62, -.18], .018, pipe, 6); g.rod([s * .62, .98, -.18], [s * .61, .98, -1.24], .014, pipe, 5); g.rod([s * .625, .88, -.18], [s * .615, .88, -1.24], .01, pipe, 5); g.rod([s * .62, .3, -.12], [s * .62, .76, -.12], .015, pipe, 5); }
    g.rod([-.53, 1.6, .35], [.53, 1.6, .35], .018, pipe, 5); on(M.fabric); soft(g, 0, .36, -.86, 1.1, .2, .56, .05, vinyl); soft(g, 0, .56, -.86, 1.1, .1, .56, .045, vinyl); g.push().move(0, .6, -1.18).rotX(-.12); soft(g, 0, 0, 0, 1.1, .5, .13, .05, vinyl); g.pop(); soft(g, 0, .34, .1, .5, .22, .36, .04, 0x2a2624); soft(g, 0, .54, .09, .5, .09, .38, .035, 0x332b28); for (const x of [-.18, .18]) g.box(x, .655, -.86, .01, .008, .5, shade(vinyl, .6));
    on(M.plain); g.rod([0, .6, .84], [0, 1.1, .58], .022, 0x2a2c30, 6); g.rod([-.3, 1.07, .54], [.3, 1.07, .54], .015, 0x2a2c30, 5); box4(g, .29, 1.05, .54, .1, .04, .04, 0x18191b); soft(g, 0, .98, .66, .3, .12, .08, .02, 0x26282b); if (!wreck) { on(M.glass); g.quad([-.47, .97, .66], [.47, .97, .66], [.47, 1.55, .37], [-.47, 1.55, .37], 0x2b3d44, [1, 1, 1.2, 1.2], true); } on(M.plain); g.rod([-.1, .99, .665], [.16, 1.3, .52], .007, DARK, 3);
    g.push().move(0, .7, 1.1).rotX(Math.PI / 2); on(M.metal, pg); g.lathe(0, 0, 0, [[.1, -.03], [.115, .02], [.105, .045], [.095, .035]], pipe, 12); g.cyl(0, .02, 0, .095, .012, wreck ? 0x606462 : LENS, 12, .07, { lo: 1 }); g.pop(); on(M.plain); box4(g, .36, .68, .985, .09, .07, .05, AMBER); box4(g, .5, .5, -1.385, .13, .09, .03, RED); box4(g, .5, .43, -1.385, .13, .05, .03, AMBER); g.box(0, .42, -1.385, .36, .1, .012, PLATE); g.box(0, .46, 1.125, .3, .07, .01, PLATE); soft(g, 0, 1.555, .555, .46, .1, .05, .014, blue ? color : 0xf2ece0);
    on(pm, pg); guard(g, 0, .22, 1.02, .275, .17, 2.75, .25, color); on(M.metal); for (const s of [-1, 1]) g.rod([s * .075, .22, 1.02], [s * .06, .6, .88], .02, 0x6b7075, 5); wheel(g, 0, .22, 1.02, .22, .1, 1, hub, 5, 12); wheel(g, 0, .22, 1.02, .2, .1, -1, hub, 5, 10); wheels(.565, [-.92], .23, .13, 5); on(M.plain); box4(g, .57, .12, -1.27, .14, .2, .01, 0x1a1b1d);
  } else {
    // มอเตอร์ไซค์แบบครอบครัว (ก้าวผ่านกลางลำ มีบังลมและตะกร้าหน้า)
    const steel = wreck ? 0x6a625a : 0x9aa2a8, dk = 0x24262a, spoke = (z: number): void => { on(M.plain); g.push().move(0, .29, z).rotZ(Math.PI / 2); g.lathe(0, 0, 0, [[.236, -.03], [.272, -.036], [.29, -.016], [.29, .016], [.272, .036], [.236, .03]], RUBBER, LITE.on ? 12 : 16); on(M.metal, pg); g.lathe(0, 0, 0, [[.24, .026], [.226, .014], [.226, -.014], [.24, -.026]], steel, LITE.on ? 12 : 16); g.cyl(0, -.045, 0, .05, .09, steel, 8); for (let i = 0, n = LITE.on ? 6 : 9; i < n; i++) { const a = i / n * Math.PI * 2, b = a + .5, s = i % 2 ? .028 : -.028; g.rod([Math.cos(a) * .045, s, Math.sin(a) * .045], [Math.cos(b) * .23, 0, Math.sin(b) * .23], .0045, 0xb0b6ba, 3); } g.pop(); };
    /** ลำตัวมนจากหน้าตัด [z, ล่าง, บน, ครึ่งกว้าง] */
    const tube = (s: [number, number, number, number][], f: Cell): void => skin(g, s.map(([z, a, b, w]): V3[] => [[0, a, z], [w * .7, a + (b - a) * .06, z], [w, mix(a, b, .38), z], [w * .96, mix(a, b, .72), z], [w * .62, b - (b - a) * .04, z], [0, b, z]]), () => f);
    spoke(.62); spoke(-.6);
    tube([[-.9, .725, .77, .012], [-.84, .68, .8, .06], [-.62, .6, .805, .105], [-.34, .52, .78, .12], [-.1, .45, .72, .1], [.02, .4, .62, .075], [.08, .36, .57, .07], [.2, .35, .55, .07], [.28, .38, .62, .068], [.36, .5, .8, .062], [.43, .68, .95, .05], [.45, .74, .96, .02]], paint);
    tube([[-.74, .795, .83, .05], [-.68, .79, .865, .1], [-.46, .785, .875, .125], [-.38, .775, .85, .128], [-.14, .755, .825, .122], [.03, .71, .775, .075], [.07, .7, .74, .03]], { c: 0x1b1b1d, m: M.fabric, s: 0 });
    // บังลมหน้าขา
    const L: Cell = { c: wreck ? 0x8a867c : mixHex(color, 0xf0f0ec, color === 0xd8dcdc ? 0 : .12), m: pm, s: 0, g: pg }; for (const [a, b] of [[.0, 0], [.012, 1]] as V2[]) skin(g, [[.3, .1, .22], [.35, .15, .235], [.41, .1, .17], [.45, .05, .09]].map(([z, x0, x1]): V3[] => { const q: V3[] = [[x0 * .8, .36, z + .03 - a], [mix(x0, x1, .72), .42, z - a], [x1, .6, z - .03 - a], [x1 * .92, .78, z - .02 - a], [x0 * .9, .9, z - a]]; return b ? q.reverse() : q; }), () => (b ? { ...L, c: 0x2c2e31, g: 0, m: M.plain } : L));
    // แฮนด์ ไฟหน้า หน้าปัด
    tube([[.3, .985, 1.03, .06], [.36, .95, 1.06, .105], [.46, .92, 1.055, .115], [.54, .93, 1.03, .095], [.575, .95, 1.0, .05]], paint); g.push().move(0, .985, .562).rotX(Math.PI / 2 + .12); on(M.plain, pg); g.cyl(0, 0, 0, .064, .02, wreck ? 0x6c706e : LENS, 10, .05, { lo: 1 }); g.pop(); on(M.plain); g.box(0, 1.045, .37, .13, .012, .09, dk); box4(g, .1, .955, .535, .05, .035, .03, AMBER);
    on(M.metal, pg); for (const s of [-1, 1]) { g.rod([s * .05, 1.0, .38], [s * .24, 1.03, .33], .012, steel, 5); g.rod([s * .06, .84, .46], [s * .065, .3, .62], .021, steel, 6); g.rod([s * .06, .52, .555], [s * .065, .29, .62], .028, dk, 6); g.rod([s * .075, .3, -.6], [s * .11, .66, -.5], .012, steel, 5); g.rod([s * .08, .36, -.584], [s * .105, .58, -.523], .028, s > 0 ? 0xb03024 : 0xa83020, 7); on(M.plain); g.rod([s * .22, 1.027, .334], [s * .335, 1.035, .305], .019, 0x141416, 6); g.rod([s * .19, 1.02, .37], [s * .31, 1.015, .37], .006, steel, 3); g.rod([s * .19, 1.035, .345], [s * .27, 1.19, .37], .005, dk, 3); g.push().move(s * .285, 1.17, .368).rotX(-.15); soft(g, 0, 0, 0, .115, .07, .025, .02, dk); g.box(0, .008, -.0135, .095, .054, .003, 0x7f8a90, { lo: 1 }); g.pop(); on(M.metal, pg); g.rod([s * .06, .3, -.6], [s * .06, .34, -.12], .018, dk, 5); }
    g.rod([-.1, .8, -.8], [.1, .8, -.8], .012, steel, 5); for (const s of [-1, 1]) g.rod([s * .1, .8, -.8], [s * .115, .77, -.5], .012, steel, 5); on(pm, pg); guard(g, 0, .29, .62, .325, .1, 2.5, .15, color); guard(g, 0, .29, -.6, .335, .11, 3.05, 1.35, dk);
    // เครื่องยนต์ ท่อไอเสีย บังโซ่ ขาตั้ง
    on(M.metal); soft(g, 0, .2, -.06, .2, .2, .3, .05, 0x5b6065); g.push().move(0, .33, .1).rotX(Math.PI / 2 - .12); g.cyl(0, 0, 0, .062, .15, 0x7a8086, 9, .056); for (let i = 0; i < 4; i++) g.cyl(0, .03 + i * .03, 0, .075, .008, 0x63686d, 9); g.pop(); for (const s of [-1, 1]) { g.push().move(s * .1, .3, -.06).rotZ(-Math.PI / 2 * s).cyl(0, 0, 0, .085, .035, 0x868c91, 10, .07).pop(); } g.rod([.05, .3, .22], [.1, .19, .08], .016, 0x8a8f94, 6); g.rod([.1, .19, .08], [.125, .22, -.25], .017, 0x8a8f94, 6); g.rod([.125, .22, -.25], [.14, .3, -.74], .036, wreck ? 0x5a4a40 : 0x9aa0a4, 8, .042); g.box(-.085, .26, -.36, .02, .1, .5, dk); g.rod([-.08, .2, -.02], [-.2, .015, -.1], .01, dk, 4); for (const s of [-1, 1]) { g.rod([s * .1, .21, .02], [s * .22, .2, .02], .009, steel, 4); on(M.plain); g.box(s * .21, .19, .02, .09, .03, .05, 0x141416); on(M.metal); }
    on(M.plain, pg); g.box(0, .715, -.905, .11, .06, .03, wreck ? 0x5a1a16 : RED, { lo: 1 }); on(M.plain); box4(g, .09, .7, -.87, .05, .035, .04, AMBER); g.box(0, .54, -.93, .17, .13, .006, PLATE);
    if (!wreck) { // ตะกร้าลวด
      on(M.metal); const b = 0x44484c, C = (t: number, k: number): V3 => { const u = Math.floor(t) % 4, f = t - Math.floor(t), Q: V2[] = [[-.15, .83], [.15, .83], [.13, .6], [-.13, .6]], a = Q[u], c = Q[(u + 1) % 4], q = mix(.82, 1, k); return [mix(a[0], c[0], f) * q, .72 + .19 * k, mix(.71, mix(a[1], c[1], f), q)]; };
      for (const [k, r] of [[0, .005], [.52, .004], [1, .008]]) for (let i = 0; i < 4; i++) g.rod(C(i, k), C(i + .9999, k), r, b, 3); const n = LITE.on ? 2 : 4; for (let i = 0; i < 4 * n; i++) g.rod(C(i / n, 0), C(i / n, 1), .0035, b, 3); for (let i = 1; i < n; i++) { const a = C(i / n, 0), c = C(3 - i / n, 0); g.rod(a, c, .0035, b, 3); }
    }
  }
  if (wreck) dent(g, 0, color % 97, kind === 'moto' ? 9 : kind === 'tuktuk' ? 1.1 : 1.5);
  cache.set(key, g); return g;
}
/** ตำแหน่งไฟหน้าของรถแต่ละชนิด [x, y, z] */
export const HEADLIGHTS: Record<string, [number, number, number][]> = {
  sedan: [[-.6, .6, 2.05], [.6, .6, 2.05]], pickup: [[-.66, .76, 2.37], [.66, .76, 2.37]], tuktuk: [[0, .7, 1.14]], moto: [[0, .985, .58]], bicycle: [[0, .635, .57]],
};
export const TAILLIGHTS: Record<string, [number, number, number][]> = {
  sedan: [[-.72, .69, -2.06], [.72, .69, -2.06]], pickup: [[-.845, .84, -2.44], [.845, .84, -2.44]], tuktuk: [[-.5, .54, -1.41], [.5, .54, -1.41]], moto: [[0, .745, -.93]], bicycle: [[0, .642, -.885]],
};
export const CAR_COLORS = [0xd8dcdc, 0x2a2d32, 0x8a949a, 0xa82a24, 0x24427a, 0xc9b98a, 0x2f5a44, 0xd8782a];

type Sec = [number, number, number, number, number]; // z, ล่าง, บน, ครึ่งกว้างล่าง, ครึ่งกว้างบน
/** ลำตัวมนจากหน้าตัดหลายชั้น */
function hull(g: Geo, s: Sec[], c: Cell): void { skin(g, s.map(([z, a, b, w, v]): V3[] => [[0, a - .02, z], [w * .7, a, z], [w * .97, mix(a, b, .2), z], [mix(w, v, .5), mix(a, b, .55), z], [v * .98, mix(a, b, .86), z], [v * .62, b, z], [0, b + .02, z]]), () => c); }
/** เฮลิคอปเตอร์กู้ภัย หัวชี้ +z */
export function heliBody(): Geo {
  const g = new Geo(), c = 0x4a5a3c, dk = 0x2a332a, body: Cell = { c, m: M.metal, s: 0, g: GLOW.gloss }; g.mat = M.metal; hull(g, [[-2.3, 1.45, 1.9, .05, .05], [-2.1, 1.2, 2.12, .36, .32], [-1.3, .72, 2.3, .85, .78], [-.5, .58, 2.34, .97, .9], [.4, .55, 2.35, 1.0, .92], [1.3, .55, 2.2, .97, .84], [1.9, .6, 1.86, .84, .66], [2.35, .7, 1.52, .66, .48], [2.7, .85, 1.25, .4, .28], [2.84, 1.0, 1.1, .08, .08]], body);
  hull(g, [[-6.45, 1.84, 2.02, .03, .03], [-6.35, 1.76, 2.1, .1, .08], [-4.2, 1.55, 2.14, .19, .16], [-2.0, 1.25, 2.2, .38, .34]], body); g.push().move(0, 1.7, -6.2).box(0, 0, 0, .08, 1.35, .6, c, { tz: .6 }).pop(); g.box(0, 1.72, -5.5, 1.7, .05, .34, dk); g.mat = M.glass; g.quad([-.6, 1.36, 2.44], [.6, 1.36, 2.44], [.72, 2.0, 1.74], [-.72, 2.0, 1.74], 0x24343c, [1, 1, 1.3, 1.3], true); for (const s of [-1, 1]) { g.quad([s * .99, 1.3, 1.5], [s * 1.01, 1.3, .7], [s * .93, 2.0, .7], [s * .89, 1.96, 1.4], 0x24343c, [1, 1, 1.2, 1.2], true); g.quad([s * .97, 1.3, 1.62], [s * .8, 1.3, 2.08], [s * .74, 1.62, 2.0], [s * .9, 1.9, 1.56], 0x24343c, [1, 1, 1.2, 1.2], true); }
  g.mat = M.plain; for (const s of [-1, 1]) g.box(s * .995, .75, -.55, .03, 1.25, 1.25, 0x14181a, { lo: 1 }); g.mat = M.metal; soft(g, 0, 2.3, -.1, .66, .26, 1.4, .09, dk); g.cyl(0, 2.5, .1, .07, .2, 0x55595d, 8); for (const s of [-1, 1]) { g.rod([s * .95, .08, -1.7], [s * .95, .08, 1.9], .045, 0x33383c, 6); g.rod([s * .95, .08, 1.9], [s * .95, .22, 2.2], .045, 0x33383c, 6); for (const z of [-.9, 1]) g.rod([s * .95, .08, z], [s * .6, .7, z], .04, 0x33383c, 5); } g.mat = M.plain; g.glow = 1; g.ball(0, .62, 2.1, .07, 0xfff4d0, 1, 7, 5); g.ball(0, 3.1, -6.3, .06, 0xff3020, 1, 6, 4); g.glow = 0; return g;
}
export function heliRotor(): Geo { const g = new Geo(); g.mat = M.metal; g.cyl(0, -.06, 0, .16, .14, 0x3a3f42, 8); for (let i = 0; i < 2; i++) { g.push().rotY(i * Math.PI / 2); g.box(0, 0, 0, 11, .03, .3, 0x202426); g.pop(); } return g; }
