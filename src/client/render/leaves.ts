/** ตัวช่วยปั้นใบไม้ ใช้ร่วมกันทุกต้น */
import { Geo, M, leafUV, lin, shade, mixHex } from './geo';
import type { Rng } from '../../shared/rng';

const PI = Math.PI;
export const LEAF = [0x46622f, 0x3c5a2b, 0x4f6b33, 0x5a7238];

/** ช่อใบแผ่ออกจากจุดเดียว (กอไผ่ ไม้กระถาง) */
export function bushy(g: Geo, r: Rng, x: number, y: number, z: number, s: number, c: number, n: number): void {
  const m0 = g.mat; g.mat = M.card; for (let i = 0; i < n; i++) {
    const a = i / n * PI * 2 + r.next() * .9, el = .15 + r.next() * .75, cx = Math.cos(a) * Math.cos(el), cy = Math.sin(el), cz = Math.sin(a) * Math.cos(el), l = s * (.95 + r.next() * .5), w = l * .46, sx = -Math.sin(a), sz = Math.cos(a), nx = -Math.cos(a) * Math.sin(el), ny = Math.cos(el), nz = -Math.sin(a) * Math.sin(el), col = lin(mixHex(c, 0x8a9a4c, r.next() * .4)), k = .82 + r.next() * .34, v = r.next() < .7 ? 2 : 0;
    for (const f of [1, -1]) { let o = 0; for (let e = 0; e < 4; e++) { const su = (e === 1 || e === 2 ? 1 : -1) * f, sv = e > 1 ? 1 : 0; g.glow = leafUV(v, e === 1 || e === 2 ? 2 : 0, sv * 8); const q = g.v(x + sx * w * su + cx * l * sv, y + cy * l * sv - .1 * l * sv, z + sz * w * su + cz * l * sv, nx * .4, ny + .5, nz * .4, col, k * (sv ? 1.1 : .72), sv ? .62 : .3); if (!e) o = q; } g.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  } g.glow = 0; g.mat = m0;
}
/** พุ่มใบแบบก้อนเหลี่ยม */
export function clump(g: Geo, r: Rng, x: number, y: number, z: number, s: number, c: number, sy = .72): void {
  const seg = 7, rows = 4, b = g.count; void b; const off = r.next() * 6.28;
  const pt = (j: number, k: number): [number, number, number] => { const t = (j / rows) * PI, a = (k / seg) * PI * 2 + off, h = Math.imul(j * 7 + (k % seg) * 13 + 5, 2654435761) >>> 24, w = s * (.8 + h / 640); return [x + Math.sin(t) * Math.cos(a) * w, y - Math.cos(t) * w * sy, z + Math.sin(t) * Math.sin(a) * w]; };
  for (let j = 0; j < rows; j++) for (let k = 0; k < seg; k++) { const a = pt(j, k), b2 = pt(j + 1, k), c2 = pt(j + 1, k + 1), d = pt(j, k + 1), l0 = .5 + .5 * (j / rows), l1 = .5 + .5 * ((j + 1) / rows), sw = .35; if (j === 0) g.tri(a, b2, c2, c, [l0, l1, l1], false, [sw, sw, sw]); else if (j === rows - 1) g.tri(a, b2, d, c, [l0, l1, l0], false, [sw, sw, sw]); else g.quad(a, b2, c2, d, c, [l0, l1, l1, l0], false, [sw, sw, sw, sw]); }
}
/** ทรงพุ่มจากแผ่นช่อใบซ้อนสองชั้นรอบแกนทึบ: แสงตกตามทรงกลมจึงดูนุ่ม โคนมืดยอดสว่าง */
/** kinds = แบบช่อใบที่สุ่มใช้: 0 มะม่วง 1 ใบทั่วไป 2 ไผ่ 3 จามจุรี */
export function foliage(g: Geo, r: Rng, x: number, y: number, z: number, s: number, c: number, sy = .72, dens = 1, kinds: readonly number[] = [0, 0, 1]): void {
  clump(g, r, x, y, z, s * .7, shade(c, .62), sy); const m0 = g.mat, size = Math.min(1.02, .5 + s * .4), n = Math.max(7, Math.round(26 * s * s / (size * size) * dens)); g.mat = M.card;
  for (let i = 0; i < n; i++) {
    const inner = i % 3 === 0, t = 1 - (i + .5) / n * 1.72, a = i * 2.39996 + r.next() * .8, q = Math.sqrt(Math.max(0, 1 - t * t)), R0 = s * (inner ? .66 : .82) * (.92 + r.next() * .2), nx = q * Math.cos(a), nz = q * Math.sin(a), px = x + nx * R0, py = y + t * R0 * sy, pz = z + nz * R0;
    // แนวผิวของแผ่น: เอียงสุ่มจากแนวรัศมี ปลายช่อชี้ออกและห้อยลงเล็กน้อย
    let fx = nx + (r.next() - .5) * .9, fy = t + .45 + (r.next() - .5) * .7, fz = nz + (r.next() - .5) * .9; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    const b = a + (r.next() - .5) * 1.7; let ux = Math.cos(b), uy = -.25, uz = Math.sin(b); const d = ux * fx + uy * fy + uz * fz; ux -= fx * d; uy -= fy * d; uz -= fz * d; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const rx = uy * fz - uz * fy, ry = uz * fx - ux * fz, rz = ux * fy - uy * fx, h = size * (.82 + r.next() * .4) * .5, col = lin(mixHex(c, r.next() < .07 ? 0xa08f48 : 0x6f8a44, r.next() * .42)), k = (inner ? .74 : 1) * (.74 + .42 * (t * .5 + .5)) * (.86 + r.next() * .3), v = kinds[Math.floor(r.next() * kinds.length)], ay = t + .3; let o = 0;
    for (let e = 0; e < 4; e++) { const su = e === 1 || e === 2 ? 1 : -1, sv = e > 1 ? 1 : -1; g.glow = leafUV(v, e === 1 || e === 2 ? 2 : 0, e > 1 ? 8 : 0); const w = g.v(px + (rx * su + ux * (sv + .35)) * h, py + (ry * su + uy * (sv + .35)) * h, pz + (rz * su + uz * (sv + .35)) * h, nx + fx * .5, ay + fy * .5, nz + fz * .5, col, k * (sv > 0 ? 1.12 : .8), sv > 0 ? .3 : .24); if (!e) o = w; }
    g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  g.glow = 0; g.mat = m0;
}
/** ใบยาวโค้งหนึ่งใบ: ออกจากจุดเดียว ชูขึ้นแล้วโน้มลง พับกลางตามก้าน (ใบกล้วย ทางมะพร้าว) */
export function longLeaf(g: Geo, x: number, y: number, z: number, a: number, len: number, wide: number, el0: number, el1: number, fold: number, kind: number, c: number, k: number): void {
  const m0 = g.mat, S = 4, col = lin(c), dx = Math.cos(a), dz = Math.sin(a), b = g.count; g.mat = M.card; let px = x, py = y, pz = z;
  for (let i = 0; i <= S; i++) {
    const t = i / S, el = el0 + (el1 - el0) * t ** 1.15, ce = Math.cos(el), se = Math.sin(el), W = wide * .5, dr = fold * (.35 + t) * W, sw = t * t * .85, l = k * (.72 + .36 * Math.sin(t * 2.4));
    for (let u = 0; u < 3; u++) { const s = u - 1; g.glow = leafUV(kind, u, i * 2); g.v(px - dz * W * s * (1 - fold * .3), py - Math.abs(s) * dr, pz + dx * W * s * (1 - fold * .3), -dx * se * .8 - dz * s * fold * .8, ce * .9 + .35, -dz * se * .8 + dx * s * fold * .8, col, l * (s ? 1 : .92), sw); }
    px += dx * ce * len / S; py += se * len / S; pz += dz * ce * len / S;
  }
  for (let i = 0; i < S; i++) for (let u = 0; u < 2; u++) { const o = b + i * 3 + u; g.i.push(o, o + 1, o + 4, o, o + 4, o + 3, o, o + 4, o + 1, o, o + 3, o + 4); }
  g.glow = 0; g.mat = m0;
}
