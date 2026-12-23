/** ตัวสะพานโค้งข้ามปากแม่น้ำ: พื้นไม้ คานข้าง เสาในน้ำ และราวสีขาว วาดรวมในเมชพื้น */
import { CHUNK, FL } from '../../shared/const';
import { hump, under } from '../../shared/arch';
import type { World } from '../../shared/world';
import { shade, type Geo } from './geo';

/** ช่องนี้อยู่บนสะพาน ข้างล่างวาดเป็นน้ำ */
export const over = (w: World, x: number, z: number): boolean => { const q = w.arch; return !!q && z >= q.z0 && z < q.z1 && x >= q.x0 && x < q.x1; };
export function arch(g: Geo, w: World, X: number, Z: number): void {
  const q = w.arch; if (!q || Math.floor(q.z0 / CHUNK) * CHUNK !== Z || q.x0 >= X + CHUNK || q.x1 <= X) return;
  const zm = q.z0 + .5, y = (x: number): number => hump(w, x, zm) + .12, WOOD = 0x6b5038, W = 0xe6e2d6;
  for (let x = Math.max(X, q.x0); x < Math.min(X + CHUNK, q.x1); x++) {
    const a = y(x), b = y(x + 1); g.glow = 0; g.mat = FL.wood; g.quad([x, a, q.z1], [x + 1, b, q.z1], [x + 1, b, q.z0], [x, a, q.z0], 0xffffff); g.glow = 1; g.mat = 0;
    for (const [z, s] of [[q.z1, 1], [q.z0, -1]]) {
      const f = (y0: number, y1: number, h: number, o: number, c: number, k = 1): void => { const A: [number, number, number] = [x, y0 - h, z + o], B: [number, number, number] = [x + 1, y1 - h, z + o], C: [number, number, number] = [x + 1, y1, z + o], D: [number, number, number] = [x, y0, z + o]; if (k > 0) g.quad(A, B, C, D, c); else g.quad(B, A, D, C, c); };
      f(a, b, .36, .03 * s, WOOD, s); for (const [h, t] of [[1, .1], [.55, .07]]) { const c = h > .9 ? W : shade(W, .9); f(a + h, b + h, t, .05 * s, c, s); f(a + h, b + h, t, -.05 * s, c, -s); if (h > .9) g.quad([x, a + h, z + .05], [x + 1, b + h, z + .05], [x + 1, b + h, z - .05], [x, a + h, z - .05], c); }
      if ((x - q.x0) % 2 === 0) g.box(x + .06, a, z, .12, .94, .12, W); if ((x - q.x0) % 5 === 2 && !under(w, x, zm)) g.cyl(x + .5, -1.4, z - .35 * s, .16, a + 1.1, 0x8a8478, 6, .16, { cap: false, lo: .5 });
      // ขอบช่องเรือลอดทาสีไว้ให้เห็นจากในน้ำ
      if (under(w, x + 1, zm) !== under(w, x, zm)) { g.cyl(x + .5, -1.4, z - .35 * s, .2, a + 1.1, 0x8a8478, 7, .2, { cap: false, lo: .5 }); for (let i = 0; i < 3; i++) g.box(x + .5, a - .34 + i * .11, z + .05 * s, .9, .11, .04, i & 1 ? 0xf0ece0 : 0xc8322a, { lo: 1 }); }
    }
  }
  g.glow = 0;
}
