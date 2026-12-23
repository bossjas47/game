/** ตัวอาคาร กำแพง หลังคา รั้ว ของแต่ละชิ้นแผนที่ */
import { MAP, CHUNK, E, FL, FLOOR_Y, WALL_H } from '../../shared/const';
import { World, idx, inMap, type Building } from '../../shared/world';
import { Rng, hash, hash01 } from '../../shared/rng';
import { PLANS, isHome } from '../../shared/plans';
import { PACK_SHELLS } from './packs3d';
import { arch, over } from './arch';
import { Geo, M, GLOW, cutOf, leafUV, lin, shade, mixHex } from './geo';

const T = .06, CAP = 0x2b2723, H = WALL_H;
type Side = { c: number; m: number; ext: boolean; base: number };
export interface SignQuad { text: string; color: number; w: number; h: number; x: number; y: number; z: number; rot: number; cut: number; glow: boolean }

const BATH = 0xd9e6e8, KITCH = 0xe8e2d0;
/** อาคารที่ผนังไม่ใช่ปูนฉาบ: ไม้กระดาน และสังกะสี */
const PLANK = new Set(['shack', 'farma', 'headman', 'fisher', 'barn', 'hut', 'kuti', 'ranger', 'sawmill', 'bunkb', 'eatery', 'barrack']), STEEL = new Set(['warehouse', 'workshop', 'motorpool', 'portwh', 'mill', 'store', 'icehouse', 'boatshop', 'packing', 'fishmkt']);
const WALL = { plank: M.plank, steel: M.metal, brick: M.brick }, wallOf = (b: Building): number => PLANS[b.kind]?.wall ? WALL[PLANS[b.kind].wall!] : PLANK.has(b.kind) || (b.kind === 'farmb' && b.i % 3 > 0) ? M.plank : STEEL.has(b.kind) ? M.metal : M.plaster;
/** สีผนังของด้านที่หันเข้าหาช่อง (x,z) */
function side(w: World, x: number, z: number, bOther: number): Side {
  const b = inMap(x, z) ? w.bld[idx(x, z)] : 0;
  if (b) {
    const B = w.buildings[b - 1], rk = w.rooms[w.room[idx(x, z)] - 1]?.kind;
    const mat = wallOf(B);
    if (rk === 'bath') return { c: BATH, m: M.tile, ext: false, base: 0xa9bcc0 };
    if (rk === 'kitchen') return { c: mixHex(KITCH, B.inner, .4), m: M.plaster, ext: false, base: 0x9a8f7a };
    return { c: B.inner, m: mat, ext: false, base: isHome(B.kind) ? 0x6a4a30 : shade(B.inner, .6) };
  }
  const B = w.buildings[(bOther || 1) - 1];
  const mat = wallOf(B);
  return { c: B.color, m: mat, ext: true, base: B.kind === 'temple' ? 0xc9a24a : shade(B.color, .55) };
}
/** แผ่นผนังในพิกัดท้องถิ่น: ยาวตามแกน x เริ่มที่ 0, ด้านหน้า +z */
function slab(g: Geo, L: number, y0: number, y1: number, f: Side, b: Side, cut: number, o: { s?: boolean; e?: boolean; t?: number; under?: boolean } = {}): void {
  const t = o.t ?? T;
  g.cut = cut;
  const face = (s: Side, back: boolean): void => {
    const band = s.ext ? .34 : .24, q = (a: number, c: number, col: number, m: number, k0: number, k1: number): void => {
      if (c <= a) return; g.mat = m;
      if (back) g.quad([L, a, -t], [0, a, -t], [0, c, -t], [L, c, -t], col, [k0, k0, k1, k1]); else g.quad([0, a, t], [L, a, t], [L, c, t], [0, c, t], col, [k0, k0, k1, k1]);
    };
    if (y0 < band) { q(y0, band, s.base, s.ext ? M.concrete : s.m === M.tile ? M.tile : M.plaster, .7, .95); q(band, Math.min(y1, 1.1), s.c, s.m, .82, 1); q(1.1, y1, s.c, s.m, 1, 1); } else q(y0, y1, s.c, s.m, 1, 1);
  };
  face(f, false); face(b, true);
  g.mat = M.plain;
  g.quad([0, y1, t], [L, y1, t], [L, y1, -t], [0, y1, -t], CAP);
  if (o.under) g.quad([0, y0, -t], [L, y0, -t], [L, y0, t], [0, y0, t], shade(f.c, .7));
  g.mat = f.m; if (o.s) g.quad([0, y0, -t], [0, y0, t], [0, y1, t], [0, y1, -t], f.c, [.8, .8, 1, 1]);
  if (o.e) g.quad([L, y0, t], [L, y0, -t], [L, y1, -t], [L, y1, t], f.c, [.8, .8, 1, 1]);
  if (y0 < .4 && y1 > .5) { g.cut = 0; g.mat = M.plain; const i = t - .002; g.quad([0, .44, i], [L, .44, i], [L, .44, -i], [0, .44, -i], CAP); }
  g.cut = 0;
}
const frame = (g: Geo, c: number, y0: number, y1: number, cut: number, sill: boolean): void => {
  g.mat = M.wood; g.cut = cut; const t = .085;
  g.box(.05, y0, 0, .1, y1 - y0, t * 2, c, { lo: 1 }); g.box(.95, y0, 0, .1, y1 - y0, t * 2, c, { lo: 1 }); g.box(.5, y1 - .07, 0, .8, .07, t * 2, c, { lo: 1, bottom: true });
  if (sill) g.box(.5, y0, 0, .8, .06, t * 2.5, shade(c, 1.1), { lo: 1 });
  g.cut = 0;
};
const FR = [0x7a4a2a, 0xe8e2d2, 0x4a3426, 0x5a7a6a, 0xd8d8d4];

/** กำแพงและรั้วทั้งหมดของชิ้นแผนที่ (ส่วนที่ไม่ขยับ) */
export function walls(w: World, X: number, Z: number): Geo {
  const g = new Geo();
  const run = (x: number, z: number, west: boolean): number => {
    const e = idx(x, z), k = west ? w.kW[e] : w.kN[e];
    const at = (n: number): number => { const xx = west ? x : x + n, zz = west ? z + n : z; return inMap(xx, zz) ? (west ? w.kW : w.kN)[idx(xx, zz)] : 0; };
    const tiles = (n: number): [number, number, number, number] => { const xx = west ? x : x + n, zz = west ? z + n : z; return west ? [xx - 1, zz, xx, zz] : [xx, zz, xx, zz - 1]; };
    const [fx, fz, bx, bz] = tiles(0), bf = inMap(fx, fz) ? w.bld[idx(fx, fz)] : 0, bb = inMap(bx, bz) ? w.bld[idx(bx, bz)] : 0, num = bf || bb, cut = cutOf(num);
    g.push().move(x, 0, z); if (west) g.rotY(-Math.PI / 2);
    let n = 1;
    if (cut && (k === E.wall || k === E.window || k === E.door || k === E.opening || k === E.shutter || k === E.glass || (k === E.mesh))) {
      const f = side(w, fx, fz, bb), b = side(w, bx, bz, bf), fr = FR[hash(num) % FR.length];
      if (k === E.wall) {
        const lim = (west ? Z : X) + CHUNK - (west ? z : x);
        while (n < lim && at(n) === E.wall) {
          const [a, c, d, q] = tiles(n), f2 = inMap(a, c) ? w.bld[idx(a, c)] : 0, b2 = inMap(d, q) ? w.bld[idx(d, q)] : 0;
          const rk = (xx: number, zz: number): string => (inMap(xx, zz) ? w.rooms[w.room[idx(xx, zz)] - 1]?.kind : '') ?? '';
          if (f2 !== bf || b2 !== bb || rk(a, c) !== rk(fx, fz) || rk(d, q) !== rk(bx, bz)) break; n++;
        }
        const s = at(-1) === 0, e2 = at(n) === 0, a = s ? T : 0, L = n + a + (e2 ? T : 0);
        g.push().move(-a, 0, 0); slab(g, L, 0, H, f, b, cut, { s, e: e2 }); g.pop();
      } else if (k === E.window) { slab(g, 1, 0, .9, f, b, cut); slab(g, 1, 2.05, H, f, b, cut, { under: true }); frame(g, fr, .9, 2.05, cut, true); }
      else if (k === E.door) { slab(g, 1, 2.1, H, f, b, cut, { under: true }); frame(g, shade(fr, .85), 0, 2.1, cut, false); }
      else if (k === E.opening) slab(g, 1, 2.2, H, f, b, cut, { under: true, s: at(-1) === 0, e: at(1) === 0 });
      else if (k === E.shutter) { slab(g, 1, 2.5, H, f, b, cut, { under: true }); g.mat = M.metal; g.cut = cut; for (const [n2, xx] of [[-1, .03], [1, .97]]) if (at(n2) !== E.shutter) g.box(xx, 0, 0, .08, 2.5, .16, 0x7d868b, { lo: .9 }); g.box(.5, 2.36, -.02, 1, .2, .26, 0x9aa3a7, { bottom: true }); g.cut = 0; }
      else if (k === E.glass) { slab(g, 1, 0, .14, f, b, 0); slab(g, 1, 2.35, H, f, b, cut, { under: true }); g.mat = M.metal; g.cut = cut; g.box(0, .14, 0, .05, 2.21, .08, 0xb8bfc2, { lo: 1 }); if (at(1) !== E.glass) g.box(1, .14, 0, .05, 2.21, .08, 0xb8bfc2, { lo: 1 }); g.cut = 0; }
      else { // ลูกกรงห้องขัง
        g.mat = M.metal; g.cut = cut; for (let i = 0; i < 7; i++) g.rod([.07 + i * .143, 0, 0], [.07 + i * .143, 2.5, 0], .016, 0x5a6468, 4); g.box(.5, 1.2, 0, 1, .05, .04, 0x5a6468); g.box(.5, 2.45, 0, 1, .06, .05, 0x5a6468); g.cut = 0;
      }
    } else if (k === E.wall) { const f: Side = { c: 0xd8d0bc, m: M.plaster, ext: true, base: 0x8a8474 }; slab(g, 1, 0, H, f, f, 255); }
    else if (k === E.blockwall) {
      const lim = (west ? Z : X) + CHUNK - (west ? z : x); while (n < lim && at(n) === E.blockwall) n++;
      const c = [0xc9c2b2, 0xb8b4a8, 0xd6cbb0, 0xa9aca4][hash((x >> 4) * 31 + (z >> 4) * 7) & 3], f: Side = { c, m: M.brick, ext: true, base: shade(c, .6) };
      slab(g, n, 0, 1.5, f, f, 255); g.cut = 255; g.mat = M.concrete; g.box(n / 2, 1.5, 0, n, .07, .2, shade(c, .85), { lo: 1 });
      for (let i = 0; i <= n; i += 2) g.box(Math.min(i, n), 0, 0, .2, 1.68, .2, shade(c, .92)); g.cut = 0;
    } else if (k === E.mesh) {
      const lim = (west ? Z : X) + CHUNK - (west ? z : x); while (n < lim && at(n) === E.mesh) n++;
      g.mat = M.mesh; g.quad([0, .05, 0], [n, .05, 0], [n, 1.9, 0], [0, 1.9, 0], 0x9aa3a6, [1, 1, 1, 1], true); g.mat = M.metal; for (let i = 0; i <= n; i += 2) g.rod([Math.min(i, n), 0, 0], [Math.min(i, n), 1.95, 0], .028, 0x8a9296, 5); g.rod([0, 1.9, 0], [n, 1.9, 0], .02, 0x8a9296, 4);
    } else if (k === E.rail) {
      const lim = (west ? Z : X) + CHUNK - (west ? z : x); while (n < lim && at(n) === E.rail) n++;
      g.mat = M.concrete; g.box(n / 2, .72, 0, n, .16, .16, 0xc9c2b2); for (let i = 0; i <= n; i++) g.box(i, 0, 0, .15, .74, .15, i % 2 ? 0xc9c2b2 : 0xb8322a);
    }
    g.pop();
    return n;
  };
  for (let z = Z; z < Z + CHUNK; z++) for (let x = X; x < X + CHUNK;) { x += w.kN[idx(x, z)] ? run(x, z, false) : 1; }
  for (let x = X; x < X + CHUNK; x++) for (let z = Z; z < Z + CHUNK;) { z += w.kW[idx(x, z)] ? run(x, z, true) : 1; }
  return g;
}

/** พิกัดท้องถิ่นของอาคาร: หน้าอาคารอยู่ +z, กว้าง W ลึก D กึ่งกลางที่ 0 */
function local(g: Geo, b: Building): [number, number] {
  g.move(b.x + b.w / 2, 0, b.z + b.d / 2).rotY([0, -Math.PI / 2, Math.PI, Math.PI / 2][b.front]);
  return b.front % 2 ? [b.d, b.w] : [b.w, b.d];
}
const FRONT_ROT = [0, -Math.PI / 2, Math.PI, Math.PI / 2];

/** หลังคา ชั้นบน กันสาด ป้าย ของอาคารหนึ่งหลัง */
export function shell(w: World, b: Building, signs: SignQuad[]): Geo {
  const g = new Geo(), r = new Rng(hash(b.i * 977 + b.x * 31 + b.z)), cut = cutOf(b.i);
  g.push(); const [W, D] = local(g, b); g.cut = cut;
  const wall = wallOf(b), home = isHome(b.kind);
  const rc = b.roofColor, isTile = b.roof === 'temple' || ((home || b.roof === 'hip') && b.i % 3 !== 0 && b.roof !== 'shed'), rm = isTile ? M.tileroof : M.metalroof;
  const X = W / 2, Z = D / 2;
  const sign = (text: string, color: number, sw: number, sh: number, lx: number, y: number, lz: number, glow = false, turn = 0): void => {
    const a = FRONT_ROT[b.front], c = Math.cos(a), s = Math.sin(a);
    signs.push({ text, color, w: sw, h: sh, x: b.x + b.w / 2 + lx * c + lz * s, y, z: b.z + b.d / 2 + lz * c - lx * s, rot: a + turn, cut, glow });
  };
  /** หลังคาจั่ว สันยาวตามแกน (alongX) */
  const gable = (y: number, sx: number, sz: number, rise: number, ov: number, alongX: boolean, c: number, wallC: number, trim: number, th = .07): void => {
    g.push().move(0, y, 0); if (!alongX) { g.rotY(Math.PI / 2); [sx, sz] = [sz, sx]; }
    const e = ov * rise / sz, a = sx + ov * .8;
    g.mat = rm; for (const s of [1, -1]) {
      g.push(); if (s < 0) g.rotY(Math.PI);
      g.quad([-a, -e, sz + ov], [a, -e, sz + ov], [a, rise, 0], [-a, rise, 0], c, [.86, .86, 1, 1]);
      g.quad([a, -e - th, sz + ov], [-a, -e - th, sz + ov], [-a, rise - th, 0], [a, rise - th, 0], shade(c, .5));
      g.mat = M.plain; g.quad([-a, -e - th, sz + ov], [a, -e - th, sz + ov], [a, -e, sz + ov], [-a, -e, sz + ov], trim);
      for (const q of [1, -1]) { const p: [number, number, number][] = [[q * a, -e - .1, sz + ov], [q * a, rise - .1, 0], [q * a, rise + .02, 0], [q * a, -e + .02, sz + ov]]; if (q > 0) g.quad(p[0], p[1], p[2], p[3], trim); else g.quad(p[1], p[0], p[3], p[2], trim); }
      g.mat = rm; g.pop();
    }
    g.mat = wall; for (const q of [1, -1]) { g.push(); if (q < 0) g.rotY(Math.PI); g.tri([sx, 0, sz], [sx, 0, -sz], [sx, rise, 0], wallC); g.mat = M.plain; for (let i = 0; i < 4; i++) g.box(sx + .02, rise * .3 + i * .1, 0, .03, .05, .6 - i * .08, shade(wallC, .45)); g.mat = wall; g.pop(); }
    g.mat = M.concrete; g.box(0, rise - .04, 0, a * 2, .09, .2, shade(c, .8)); g.pop();
  };
  const hip = (y: number, sx: number, sz: number, rise: number, ov: number, c: number, trim: number): void => {
    const lx = sx >= sz, A = sx + ov, B = sz + ov, k = rise * (1 + ov / Math.min(sx, sz)), yb = y - rise * ov / Math.min(sx, sz), rx = lx ? sx - sz : 0, rz = lx ? 0 : sz - sx, yt = yb + k;
    g.mat = rm; const E1: [number, number, number][] = [[-A, yb, B], [A, yb, B], [A, yb, -B], [-A, yb, -B]], R1: [number, number, number] = [-rx, yt, -rz * -1], R2: [number, number, number] = [rx, yt, -rz];
    const a: [number, number, number] = lx ? R1 : [0, yt, rz], d: [number, number, number] = lx ? R2 : [0, yt, -rz];
    if (lx) { g.quad(E1[0], E1[1], d, a, c, [.86, .86, 1, 1]); g.quad(E1[2], E1[3], a, d, c, [.86, .86, 1, 1]); g.tri(E1[1], E1[2], d, c, [.86, .86, 1]); g.tri(E1[3], E1[0], a, c, [.86, .86, 1]); }
    else { g.tri(E1[0], E1[1], a, c, [.86, .86, 1]); g.tri(E1[2], E1[3], d, c, [.86, .86, 1]); g.quad(E1[1], E1[2], d, a, c, [.86, .86, 1, 1]); g.quad(E1[3], E1[0], a, d, c, [.86, .86, 1, 1]); }
    g.mat = M.plain; g.quad([-A, yb - .12, B], [A, yb - .12, B], E1[1], E1[0], trim); g.quad([A, yb - .12, -B], [-A, yb - .12, -B], E1[3], E1[2], trim); g.quad([A, yb - .12, B], [A, yb - .12, -B], E1[2], E1[1], trim); g.quad([-A, yb - .12, -B], [-A, yb - .12, B], E1[0], E1[3], trim);
    g.quad([-A, yb - .12, -B], [A, yb - .12, -B], [A, yb - .12, B], [-A, yb - .12, B], shade(c, .45));
    g.mat = M.concrete; const rd = (p: [number, number, number], q: [number, number, number]): void => { g.rod(p, q, .07, shade(c, .8), 4); }; rd(a, d); for (const [p, q] of [[E1[0], a], [E1[3], lx ? a : d], [E1[1], lx ? d : a], [E1[2], d]] as [[number, number, number], [number, number, number]][]) rd(p, q);
  };
  const columns = (hh: number, c: number, sz: number, every: number, m: number = M.concrete): void => {
    g.mat = m; const nx = Math.max(1, Math.round(W / every)), nz = Math.max(1, Math.round(D / every));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (i === 0 || j === 0 || i === nx || j === nz) { const px = -X + (i / nx) * W, pz = -Z + (j / nz) * D; g.box(px * .985, 0, pz * .985, sz, hh, sz, c); }
  };
  const isShop = /[01]$/.test(b.kind);
  if (b.roof === 'gable') {
    const veranda = b.kind === 'school', rise = Math.min(X, Z) * (veranda ? .42 : .62);
    gable(H, X, Z, rise, .55, W >= D, rc, b.color, b.kind === 'school' ? 0xe8e2d2 : shade(b.color, 1.05));
    if (veranda) { g.mat = M.concrete; for (let i = 0; i <= 13; i++) g.box(-X + .12 + (i / 13) * (W - .24), 0, Z - .12, .2, H, .2, 0xf0ead8); g.mat = M.wood; g.box(0, H - .22, Z - .12, W, .22, .12, 0xe8ddc0); }
    if (home) { if (r.chance(.5)) { g.mat = M.metal; g.rod([X * .5, H + rise, 0], [X * .5, H + rise + 1.5, 0], .02, 0x9aa0a4); for (let i = 0; i < 5; i++) g.rod([X * .5 - .45 + i * .05, H + rise + 1.1 + i * .07, 0], [X * .5 + .45 - i * .05, H + rise + 1.1 + i * .07, 0], .012, 0xb8bfc4, 3); } else dish(g, -X * .4, H + rise * .45, Z * .5); }
  } else if (b.roof === 'hip') {
    if (b.kind === 'sala' || b.kind === 'salab') { columns(H, 0xb8482e, .2, 2.5, M.wood); hip(H, X, Z, 1.7, .8, rc, 0xc9a24a); g.mat = M.plain; g.cyl(0, H + 1.7, 0, .06, .5, 0xd8a83a, 6, .01); } else { hip(H, X, Z, Math.min(X, Z) * .55, .6, rc, 0xd8cfb8); if (home && r.chance(.6)) dish(g, X * .35, H + .8, Z * .55); }
  } else if (b.roof === 'shed') {
    const rise = b.kind === 'shack' || b.kind === 'bunkb' ? .8 : 1.1, ov = .5, y0 = H + .02, y1 = H + rise; g.mat = rm;
    g.quad([-X - ov, y0 - .1, Z + ov + .3], [X + ov, y0 - .1, Z + ov + .3], [X + ov, y1, -Z - ov], [-X - ov, y1, -Z - ov], rc, [.9, .9, 1, 1]); g.quad([X + ov, y0 - .17, Z + ov + .3], [-X - ov, y0 - .17, Z + ov + .3], [-X - ov, y1 - .07, -Z - ov], [X + ov, y1 - .07, -Z - ov], shade(rc, .5));
    g.mat = M.plain; g.quad([-X - ov, y0 - .17, Z + ov + .3], [X + ov, y0 - .17, Z + ov + .3], [X + ov, y0 - .1, Z + ov + .3], [-X - ov, y0 - .1, Z + ov + .3], shade(rc, .7));
    g.mat = wall; const yb = y1 - rise * ov / (D + 2 * ov); g.quad([X, H, -Z], [-X, H, -Z], [-X, yb, -Z], [X, yb, -Z], b.color); g.tri([X, H, Z], [X, H, -Z], [X, yb, -Z], b.color); g.tri([-X, H, -Z], [-X, H, Z], [-X, yb, -Z], b.color);
    if (b.kind === 'shack') { g.mat = M.rust; g.box(-X * .3, H + .6, 0, 1, .04, 1.4, 0x9a6a4a); g.mat = M.plain; for (let i = 0; i < 3; i++) g.push().move(-X * .5 + i * 1.2, H + .3 + .25, Z * .2 - i * .4).rotY(i).wheel(0, .1, 0, .28, .16).pop(); }
  } else if (b.roof === 'hall') {
    const open = b.kind === 'market' || b.kind === 'fishmkt'; if (open) columns(H, 0x8a9a96, .22, 4, M.metal);
    gable(H, X, Z, Math.min(X, Z) * .36, .9, W >= D, rc, open ? shade(rc, .8) : b.color, shade(rc, .7));
    g.mat = M.metal; const al = W >= D; g.box(0, H + Math.min(X, Z) * .36, 0, al ? W * .7 : 1.1, .45, al ? 1.1 : D * .7, shade(rc, .85)); g.box(0, H + Math.min(X, Z) * .36 + .45, 0, al ? W * .72 : 1.6, .06, al ? 1.6 : D * .72, rc);
  } else if (b.roof === 'canopy') {
    g.mat = M.metal; g.box(0, 3.9, 0, W + 1, .7, D + 1, 0xf0f0ec, { lo: .9, top: 0xb8bcba, bottom: true }); g.box(0, 4.05, 0, W + 1.04, .36, D + 1.04, rc, { lo: 1 }); g.mat = M.concrete; for (const x of [-X * .55, X * .55]) g.box(x, 0, 0, .4, 3.9, .4, 0xe0e0da);
    g.mat = M.plain; g.glow = GLOW.power; for (const x of [-X * .5, 0, X * .5]) for (const z of [-Z * .5, Z * .5]) g.quad([x - .4, 3.89, z - .25], [x + .4, 3.89, z - .25], [x + .4, 3.89, z + .25], [x - .4, 3.89, z + .25], 0xfff4d8); g.glow = 0;
  } else if (b.roof === 'temple') {
    const al = W > D; if (!al) g.rotY(Math.PI / 2); const sx = al ? X : Z, sz = al ? Z : X, gold = 0xd8a83a, office = b.kind === 'office';
    const tier = (y: number, hx: number, hz: number, inner: number, rise: number, c: number, y2: number): void => {
      for (const s of [1, -1]) { g.push(); if (s < 0) g.rotY(Math.PI); g.mat = M.tileroof; g.quad([-hx, y, hz], [hx, y, hz], [hx, y + rise, inner], [-hx, y + rise, inner], c, [.8, .8, 1, 1]); g.quad([hx, y - .06, hz], [-hx, y - .06, hz], [-hx, y + rise - .06, inner], [hx, y + rise - .06, inner], shade(c, .4)); g.mat = M.plain; g.quad([-hx, y - .1, hz], [hx, y - .1, hz], [hx, y + .02, hz], [-hx, y + .02, hz], gold); for (const q of [1, -1]) g.rod([q * hx, y - .02, hz + .02], [q * hx, y + rise + .02, inner], .075, gold, 5); g.pop(); }
      void y2;
    };
    const rise = sz * (office ? .72 : 1.0);
    tier(H - .25, sx + .8, sz + .85, sz * .55, rise * .5, rc, 0);
    tier(H + rise * .38, sx + .3, sz * .66, 0, rise * .82, shade(rc, 1.06), 0);
    if (!office) tier(H + rise * .62, sx * .62, sz * .5, 0, rise * .72, shade(rc, 1.12), 0);
    const top = H + rise * .38 + rise * .82;
    for (const q of [1, -1]) { g.push(); if (q < 0) g.rotY(Math.PI); g.mat = M.plaster; const xx = sx + .02; g.quad([xx, H, sz], [xx, H, -sz], [xx, H + rise * .42, -sz * .6], [xx, H + rise * .42, sz * .6], b.color); g.mat = M.plain; g.tri([sx + .22, H + rise * .4, sz * .6], [sx + .22, H + rise * .4, -sz * .6], [sx + .22, top - .1, 0], office ? 0xe8ddc0 : 0xb8862a); if (!office) { g.tri([sx + .24, H + rise * .5, sz * .38], [sx + .24, H + rise * .5, -sz * .38], [sx + .24, top - .5, 0], 0x8a2a1e); }
      // ช่อฟ้า
      const chofa = (x: number, y: number): void => { g.rod([x, y, 0], [x + .1, y + .45, 0], .07, gold, 5, .05); g.rod([x + .1, y + .45, 0], [x + .42, y + .85, 0], .05, gold, 5, .012); }; chofa(sx + .3, top); if (!office) chofa(sx * .62, H + rise * 1.34);
      for (const s of [1, -1]) g.rod([sx + .8, H - .25, s * (sz + .85)], [sx + .95, H + .15, s * (sz + 1.1)], .05, gold, 5, .012); g.pop(); }
    if (!al) g.rotY(-Math.PI / 2);
    if (!office) { g.mat = M.plaster; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.cyl(s * (X + .55), 0, -Z + 1 + i * (D - 2) / 4, .16, H - .1, 0xf2efe6, 8, .14); g.mat = M.concrete; g.box(0, 0, Z + .5, 2.6, .12, 1, 0xd8cfb8); }
  } else if (b.roof === 'own') { PACK_SHELLS[b.kind]?.(g, b, W, D, H, r, sign); g.pop(); g.cut = 0; return g;
  } else {
    // หลังคาดาดฟ้า + ชั้นบน
    const top = H * b.floors, slabC = shade(b.color, .8);
    if (b.floors > 1) {
      for (let f = 0; f < 4; f++) {
        const L = f % 2 ? D : W, off = f % 2 ? X : Z; g.push().rotY(f * Math.PI / 2).move(0, 0, off); g.mat = M.plaster;
        g.quad([-L / 2, H, 0], [L / 2, H, 0], [L / 2, top, 0], [-L / 2, top, 0], b.color, [.9, .9, 1, 1]);
        for (let q = 1; q < b.floors; q++) {
          const y = q * H; g.mat = M.concrete; g.box(0, y - .06, .05, L + .1, .16, .14, slabC);
          if (f % 2 === 0 || !isShop) {
            const n = Math.max(1, Math.floor(L / 2.4)); for (let i = 0; i < n; i++) {
              const x = -L / 2 + (i + .5) * (L / n), ww = isShop ? 1.5 : 1.3; g.mat = M.wood; const fc = [0x5a4030, 0xd8d4c8, 0x4a6a5a][b.i % 3]; g.box(x, y + .72, .03, ww + .14, 1.34, .06, fc, { lo: 1 }); g.mat = M.glass;
              const lit = r.chance(.12); if (lit) g.glow = GLOW.power; for (const s of [-1, 1]) g.box(x + s * ww / 4, y + .79, .055, ww / 2 - .06, 1.2, .02, lit ? 0xc99a4a : r.chance(.2) ? 0x4a5a5a : 0x22302f, { lo: 1.4 }); g.glow = 0;
              if (r.chance(.3) && f !== 2) { g.mat = M.metal; g.box(x, y + .2, .3, .8, .5, .34, 0xd8dcda); g.mat = M.plain; g.push().move(x - .12, y + .45, .475).rotX(Math.PI / 2).cyl(0, 0, 0, .18, .01, 0x33393c, 10).pop(); }
              if (f === 0 && isShop && r.chance(.45)) { g.mat = M.metal; for (let k = 0; k <= 8; k++) g.rod([x - .8 + k * .2, y + .12, .55], [x - .8 + k * .2, y + .82, .55], .012, 0x3a4246, 3); g.box(x, y + .8, .55, 1.66, .04, .05, 0x3a4246); g.box(x, y + .05, .3, 1.7, .08, .55, slabC); if (r.chance(.6)) { g.mat = M.fabric; for (let k = 0; k < 3; k++) g.box(x - .5 + k * .5, y + .25, .58, .36, .56, .02, [0xb8473a, 0x3f6f9a, 0xd8cfc0, 0xc9a24a][r.int(0, 3)]); } }
            }
          }
        }
        g.pop();
      }
    }
    g.mat = M.concrete; g.quad([-X, top, Z], [X, top, Z], [X, top, -Z], [-X, top, -Z], rc, [.85, .85, 1, 1]);
    const ph = b.floors > 1 ? .7 : .5; for (const [x, z, a, c] of [[0, Z - .06, W, .12], [0, -Z + .06, W, .12], [X - .06, 0, .12, D], [-X + .06, 0, .12, D]]) { g.mat = M.plaster; g.box(x, top - (b.floors > 1 ? 0 : .02), z, a + .06, ph, c + .06, b.color, { lo: .9 }); g.mat = M.concrete; g.box(x, top + ph, z, a + .12, .06, c + .1, slabC); }
    // ของบนดาดฟ้า
    if (r.chance(.75)) { g.mat = M.plain; const x = r.range(-X + 1, X - 1), z = r.range(-Z + 1, -Z * .2); g.lathe(x, top, z, [[.45, 0, .7], [.47, .1], [.45, .5], [.47, .55], [.45, 1.1], [.3, 1.3], [.001, 1.4]], r.chance(.5) ? 0x2a62a8 : 0xb8bfc4, 11); }
    if (r.chance(.6)) dish(g, r.range(-X + 1, X - 1), top + .1, Z * .3);
    if (r.chance(.5)) { g.mat = M.concrete; g.box(-X + 1.2, top, -Z + 1.4, 1.8, 1.9, 2, shade(b.color, .95)); g.mat = M.metalroof; g.box(-X + 1.2, top + 1.9, -Z + 1.4, 2.1, .08, 2.3, 0x7d868b); }
    if (!isShop && W > 12) { g.mat = M.metal; for (let i = 0; i < 3; i++) g.box(-X + 3 + i * 3, top, 0, 1.2, .8, .9, 0xc8ced0); }
    if (isShop) {
      // กันสาดผ้าใบสลับสี
      const c = b.signColor ?? 0xb8322a, n = 10, y0 = 2.28, y1 = 2.66, zz = Z + .06, o = 1.35, sty = b.i % 3; g.mat = sty === 2 ? M.metalroof : M.fabric;
      for (let i = 0; i < n; i++) { const x0 = -X + .1 + (i / n) * (W - .2), x1 = -X + .1 + ((i + 1) / n) * (W - .2), cc = sty === 2 ? 0x8d979b : sty === 1 ? shade(c, .9) : i % 2 ? 0xece6d8 : c; g.quad([x0, y0, zz + o], [x1, y0, zz + o], [x1, y1, zz], [x0, y1, zz], cc, [.88, .88, 1, 1], true); if (sty !== 2) g.quad([x0, y0 - .2, zz + o + .02], [x1, y0 - .2, zz + o + .02], [x1, y0, zz + o], [x0, y0, zz + o], shade(cc, .92), [1, 1, 1, 1], true); }
      g.mat = M.metal; for (const s of [-1, 1]) g.rod([s * (X - .15), y0, zz + o], [s * (X - .15), 1.9, zz], .015, 0x6a7276, 4);
    }
  }
  if (b.sign) {
    if (isShop) {
      sign(b.sign, b.signColor!, W - .3, .78, 0, 3.18, Z + .2, true); g.mat = M.metal; g.box(0, 2.76, Z + .1, W - .2, .84, .14, 0x3a4246);
      if (r.chance(.35)) { const sx = X - .25; g.mat = M.metal; g.box(sx, 3.8, Z + .62, .14, .06, 1.1, 0x3a4246); g.box(sx, 3.0 + .82, Z + .72, .12, 1.0, .74, shade(b.signColor!, .8)); }
    } else if (b.kind === 'temple') { sign(b.sign, 0x8a2a1e, 2.6, .5, 0, 2.42, Z + .12); }
    else if (b.kind === 'market' || b.kind === 'fishmkt') { sign(b.sign, b.signColor!, 7, 1.1, 0, H + .5, Z + 1.0); g.mat = M.metal; g.box(0, H - .08, Z + .92, 7.1, 1.16, .08, 0x3a4246); }
    else { const sw = Math.min(W - 1.5, 3 + b.sign.length * .34), flat = b.roof === 'flat', sh = Math.min(1.1, sw * .16), y = flat ? H * b.floors + .55 + sh / 2 : H + .28 + sh / 2, z = flat ? Z + .12 : Z + (b.roof === 'shed' ? .95 : .75); sign(b.sign, b.signColor!, sw, sh, 0, y, z, b.kind === 'mart' || b.kind === 'gasshop' || b.kind === 'clinic'); g.mat = M.metal; g.box(0, y - sh / 2 - .05, z - .07, sw + .1, sh + .1, .1, 0x3a4246); }
    if (b.kind === 'clinic') { g.mat = M.plain; g.glow = GLOW.night; g.box(-X + 1.6, 3.4, Z + .06, .36, 1.2, .08, 0x1f9a5a, { lo: 1 }); g.box(-X + 1.6, 3.82, Z + .06, 1.2, .36, .09, 0x1f9a5a, { lo: 1 }); g.glow = 0; }
    if (b.kind === 'mart') { g.mat = M.plain; g.glow = GLOW.night; g.box(0, 2.42, Z + .12, W, .22, .12, b.signColor!, { lo: 1 }); g.box(0, 2.64, Z + .12, W, .08, .12, 0xf0ece0, { lo: 1 }); g.glow = 0; }
  }
  PACK_SHELLS[b.kind]?.(g, b, W, D, H * (b.floors ?? 1), r, sign);
  g.pop(); g.cut = 0;
  return g;
}
function dish(g: Geo, x: number, y: number, z: number): void {
  const c = g.cut; g.mat = M.metal; g.rod([x, y, z], [x, y + .5, z], .025, 0x8a9296); g.push().move(x, y + .62, z).rotY(.6).rotX(.9); g.lathe(0, 0, 0, [[.02, 0], [.25, .05], [.42, .16]], 0xb8262a, 12); g.lathe(0, .012, 0, [[.42, .16], [.25, .05], [.02, 0]], 0xd8dcdc, 12); g.rod([0, .02, 0], [0, .36, 0], .012, 0x8a9296, 4); g.pop(); g.cut = c;
}

/** เส้นลวดระหว่างเสาไฟฟ้า */
export function wires(w: World, poleT: number, X: number, Z: number): Geo {
  const g = new Geo(); g.cut = 255; g.mat = M.plain;
  for (let z = Z; z < Z + CHUNK; z++) for (let x = X; x < X + CHUNK; x++) for (const id of w.at[idx(x, z)] ?? []) {
    const o = w.objs.get(id)!; if (o.t !== poleT) continue;
    const nx = o.r & 1 ? x : x + 13, nz = o.r & 1 ? z + 13 : z; if (!inMap(nx, nz)) continue;
    const q = (w.at[idx(nx, nz)] ?? []).map(i => w.objs.get(i)!).find(p => p.t === poleT && (p.r & 1) === (o.r & 1)); if (!q) continue;
    const S = 6, line = (off: number, y: number, sag: number, r: number): void => { for (let i = 0; i < S; i++) { const f = (t: number): [number, number, number] => { const yy = y - sag * 4 * t * (1 - t); return o.r & 1 ? [x + .5 + off, yy, z + .5 + 13 * t] : [x + .5 + 13 * t, yy, z + .5 + off]; }; g.rod(f(i / S), f((i + 1) / S), r, 0x141517, 3); } };
    for (const off of [-.85, -.4, .4, .85]) line(off, 7.46, .5, .014); line(.12, 5.9, .75, .03); line(.16, 5.6, .95, .022); line(.1, 5.45, 1.05, .02);
  }
  return g;
}

/** ผิวดิน ถนน พื้นบ้าน ผิวน้ำ */
export function ground(w: World, X: number, Z: number): Geo {
  const g = new Geo(), done = new Uint8Array(CHUNK * CHUNK);
  const F = (x: number, z: number): number => over(w, x, z) ? FL.water : (inMap(x, z) ? w.floor[idx(x, z)] : w.floor[idx(Math.max(0, Math.min(MAP - 1, x)), Math.max(0, Math.min(MAP - 1, z)))] === FL.water ? FL.water : FL.grass);
  const flat = (x0: number, z0: number, x1: number, z1: number, y: number, m: number, glow = 0, c = 0xffffff): void => { g.mat = m; g.glow = glow; g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c); g.glow = 0; };
  for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
    if (done[j * CHUNK + i]) continue;
    const f = F(X + i, Z + j); let a = 1; while (i + a < CHUNK && !done[j * CHUNK + i + a] && F(X + i + a, Z + j) === f) a++;
    let b = 1; grow: while (j + b < CHUNK) { for (let k = 0; k < a; k++) if (done[(j + b) * CHUNK + i + k] || F(X + i + k, Z + j + b) !== f) break grow; b++; }
    for (let q = 0; q < b; q++) for (let p = 0; p < a; p++) done[(j + q) * CHUNK + i + p] = 1;
    flat(X + i, Z + j, X + i + a, Z + j + b, FLOOR_Y[f], f);
  }
  arch(g, w, X, Z);
  // ขอบต่างระดับ
  g.glow = 1; g.mat = 0;
  for (let z = Z; z < Z + CHUNK; z++) for (let x = X; x < X + CHUNK; x++) {
    const f = F(x, z), y = FLOOR_Y[f];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = F(x + dx, z + dz), yn = FLOOR_Y[n]; if (yn >= y) continue;
      if (n === FL.water && f === FL.sand) { // ชายหาดลาดลงน้ำ ไม่ใช่ตลิ่งตั้ง
        const L = 1.5, b0 = yn - .1, n0 = g.n.length; g.glow = 0; g.mat = FL.sand;
        if (dx > 0) g.quad([x + 1, y, z + 1], [x + 1 + L, b0, z + 1], [x + 1 + L, b0, z], [x + 1, y, z], 0xffffff); else if (dx < 0) g.quad([x - L, b0, z + 1], [x, y, z + 1], [x, y, z], [x - L, b0, z], 0xffffff);
        else if (dz > 0) g.quad([x, b0, z + 1 + L], [x + 1, b0, z + 1 + L], [x + 1, y, z + 1], [x, y, z + 1], 0xffffff); else g.quad([x, y, z], [x + 1, y, z], [x + 1, b0, z - L], [x, b0, z - L], 0xffffff);
        if (dx) for (const s of [-1, 1]) if (FLOOR_Y[F(x, z + s)] < y && FLOOR_Y[F(x + dx, z + s)] < y) { const cx = dx > 0 ? x + 1 : x, cz = s > 0 ? z + 1 : z, p: [number, number, number] = [cx, y, cz], a: [number, number, number] = [cx + dx * L, b0, cz], q: [number, number, number] = [cx + dx * L * .7, b0, cz + s * L * .7], e: [number, number, number] = [cx, b0, cz + s * L]; if (dx * s > 0) { g.tri(p, q, a, 0xffffff); g.tri(p, e, q, 0xffffff); } else { g.tri(p, a, q, 0xffffff); g.tri(p, q, e, 0xffffff); } }
        for (let k = n0; k < g.n.length; k++) g.n[k] = k % 3 === 1 ? 1 : 0; // แสงเรียบเท่าหาด ไม่เห็นเป็นเหลี่ยม
        g.glow = 1; g.mat = 0; continue;
      }
      if (n === FL.mud && (f === FL.dirt || f === FL.grass)) { // ดินลาดลงเลนนิดเดียว ไม่ให้เห็นเป็นเส้นขอบช่อง
        const L = .4, n0 = g.n.length; g.glow = 0; g.mat = f; if (dx > 0) g.quad([x + 1, y, z + 1], [x + 1 + L, yn, z + 1], [x + 1 + L, yn, z], [x + 1, y, z], 0xffffff); else if (dx < 0) g.quad([x - L, yn, z + 1], [x, y, z + 1], [x, y, z], [x - L, yn, z], 0xffffff);
        else if (dz > 0) g.quad([x, yn, z + 1 + L], [x + 1, yn, z + 1 + L], [x + 1, y, z + 1], [x, y, z + 1], 0xffffff); else g.quad([x, y, z], [x + 1, y, z], [x + 1, yn, z - L], [x, yn, z - L], 0xffffff);
        for (let k = n0; k < g.n.length; k++) g.n[k] = k % 3 === 1 ? 1 : 0; g.glow = 1; g.mat = 0; continue;
      }
      const c = n === FL.water || n === FL.paddy ? f === FL.mud ? 0x4a4034 : f === FL.rock ? 0x77756c : f === FL.salt ? 0x8a8272 : 0x5a4530 : f === FL.sidewalk ? 0xa8a296 : n === FL.salt || n === FL.mud ? 0x6a5a44 : 0x8a8478, yb = yn - .02;
      if (dx > 0) g.quad([x + 1, yb, z + 1], [x + 1, yb, z], [x + 1, y, z], [x + 1, y, z + 1], c, [.5, .5, 1, 1]); else if (dx < 0) g.quad([x, yb, z], [x, yb, z + 1], [x, y, z + 1], [x, y, z], c, [.5, .5, 1, 1]);
      else if (dz > 0) g.quad([x, yb, z + 1], [x + 1, yb, z + 1], [x + 1, y, z + 1], [x, y, z + 1], c, [.5, .5, 1, 1]); else g.quad([x + 1, yb, z], [x, yb, z], [x, y, z], [x + 1, y, z], c, [.5, .5, 1, 1]);
      if (f === FL.sidewalk && yn === 0) { const s = (x * 7 + z * 13) % 4 < 2 ? 0xc8bfa8 : 0xb0a898; const e = .14; if (dx > 0) flat(x + 1 - e, z, x + 1, z + 1, y + .006, 0, 1, s); else if (dx < 0) flat(x, z, x + e, z + 1, y + .006, 0, 1, s); else if (dz > 0) flat(x, z + 1 - e, x + 1, z + 1, y + .006, 0, 1, s); else flat(x, z, x + 1, z + e, y + .006, 0, 1, s); }
    }
  }
  for (const [x, z, a, b, c] of w.marks) if (x >= X && x < X + CHUNK && z >= Z && z < Z + CHUNK) flat(x, z, x + a, z + b, .012, 0, 1, c ? 0xb8923a : 0xb0aea4);
  flat(X, Z, X + CHUNK, Z + CHUNK, -.68, F(X + 16, Z + 16)); // รองพื้นไว้ใต้สุด ไม่ให้เห็นจุดดำตามรอยต่อของแผ่น
  // ขอบนอกแผนที่
  const O = 60, wet = FL.water, sea = FLOOR_Y[wet]; g.glow = 0;
  for (const [on, x0, x1, at] of [[X === 0, -O, 0, 0], [X + CHUNK === MAP, MAP, MAP + O, MAP - 1]] as [boolean, number, number, number][]) if (on) for (let z = Z; z < Z + CHUNK;) { const s = F(at, z) === wet; let e = z + 1; while (e < Z + CHUNK && (F(at, e) === wet) === s) e++; flat(x0, z, x1, e, s ? sea : 0, s ? wet : 0); z = e; }
  if (Z === 0) flat(X - (X ? 0 : O), -O, X + CHUNK + (X + CHUNK === MAP ? O : 0), 0, 0, 0); if (Z + CHUNK === MAP) flat(X - (X ? 0 : O), MAP, X + CHUNK + (X + CHUNK === MAP ? O : 0), MAP + O, sea, wet);
  return g;
}

/** กอหญ้า ต้นข้าว ใบไม้ร่วง เศษขยะบนพื้น */
export function tufts(w: World, X: number, Z: number, dens: number): Geo {
  const g = new Geo(); g.mat = M.card;
  for (let z = Z; z < Z + CHUNK; z++) for (let x = X; x < X + CHUNK; x++) {
    const i = idx(x, z), f = w.floor[i]; if (w.bld[i]) continue;
    const h0 = hash(i * 7 + 3), rice = f === FL.paddy;
    if (f !== FL.grass && !rice && !(f === FL.dirt && h0 % 7 === 0)) continue;
    const n = rice ? 4 : f === FL.dirt ? 1 : Math.round((1 + (h0 % 5)) * dens * 1.15);
    for (let k = 0; k < n; k++) {
      const a = hash01(i * 13 + k), b = hash01(i * 17 + k * 5 + 1), c = hash01(i * 19 + k * 3 + 2);
      const px = rice ? x + .25 + (k % 2) * .5 + a * .08 : x + a, pz = rice ? z + .25 + (k >> 1) * .5 + b * .08 : z + b, y = rice ? -.12 : 0, hh = rice ? .5 + c * .2 : .17 + c * c * .4;
      if (!rice && w.at[i] && k > 1) continue;
      const col = lin(rice ? mixHex(0x4b742a, 0x857840, hash01((x >> 3) * 31 + (z >> 3))) : mixHex(0x4c6427, 0x857c3c, hash01(i * 3 + k) * .8));
      const wd = (rice ? .36 : .16 + hh * .34) * (.85 + a * .3), k1 = .9 + b * .25; for (let q = 0; q < 2; q++) { const t = a * 6 + q * 1.5708, dx = Math.cos(t) * wd, dz = Math.sin(t) * wd, o = g.count; for (let e = 0; e < 4; e++) { const s = e === 1 || e === 2 ? 1 : -1, top = e > 1; g.glow = leafUV(rice ? 7 : 6, s > 0 ? 2 : 0, top ? 8 : 0); g.v(px + dx * s, y + (top ? hh : -.01), pz + dz * s, 0, 1, 0, col, top ? k1 : k1 * .8, top ? .5 : 0); } g.i.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); }
    }
  }
  return g;
}
