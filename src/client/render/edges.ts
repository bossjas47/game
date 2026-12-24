/** ส่วนของกำแพงที่เปลี่ยนสถานะได้: บานประตู หน้าต่าง ประตูม้วน รั้ว ไม้กั้น */
import { CHUNK, E, ES, STEEL, metalOf, planksOf } from '../../shared/const';
import { World, idx, inMap } from '../../shared/world';
import { hash, hash01 } from '../../shared/rng';
import { PLANS, isHome } from '../../shared/plans';
import { Geo, M, cutOf, shade, mixHex } from './geo';
import { torn } from './gear/blastshapes';
import { paintOf, windowWall } from './home';

const LEAF = [0x8a5a34, 0x6f4528, 0xa87848, 0x4f6f62, 0xb9b4a6, 0x5a6f86];
/** ที่พักคนที่ไม่ใช่บ้านแต่ก็มีผ้าม่าน */
const CURTAIN = ['shack', 'fisher', 'kuti', 'hut', 'ranger', 'barrack', 'armyhq'];
const IRON = [0x8d949a, 0x7b7f82, 0x93806c, 0x6f7a80];
/** แผ่นสังกะสีและเหล็กที่ตอกทับ: ปะกันหลายแผ่น มีหมุด ชั้นเดียวเหลือช่องมองที่หน้าต่าง */
function plates(g: Geo, e: number, n: number, x0: number, x1: number, y0: number, y1: number, z: number, slit: number): void {
  const W = x1 - x0, H = y1 - y0, t = .022 + n * .012; for (const sd of [-1, 1]) {
    const zz = z * sd, one = (cx: number, y: number, w: number, h: number, k: number): void => { const c = mixHex(IRON[(e + k * 3) % 4], 0x8a4f2c, hash01(e * 7 + k) * .42); g.mat = k % 3 ? M.metal : M.rust; g.push().move(cx, y, zz).rotZ((hash01(e * 3 + k) - .5) * .05).box(0, 0, 0, w, h, t, c, { lo: .92, bottom: true }); g.mat = M.metal; for (const a of [-1, 1]) for (const b of [.09, .91]) g.box(a * (w / 2 - .045), h * b - .012, sd * (t / 2 + .004), .026, .026, .012, 0x2f3236); g.pop(); };
    if (n > 1) { one(x0 + W * .27, y0, W * .56, H * .52, 1); one(x0 + W * .74, y0 + .01, W * .54, H * .5, 2); one(x0 + W * .3, y0 + H * .49, W * .62, H * .51, 4); one(x0 + W * .78, y0 + H * .48, W * .46, H * .52, 5); g.mat = M.metal; g.push().move(x0 + W / 2, y0 + H * .46, zz + sd * .03).rotZ(.1).box(0, 0, 0, W * 1.02, .075, .035, 0x4a4e52).pop(); }
    else if (slit) { one(x0 + W * .5, y0, W, H * .46, 1); one(x0 + W * .5, y0 + H * .66, W, H * .34, 2); } else { one(x0 + W * .52, y0 + H * .03, W * .9, H * .4, 1); one(x0 + W * .47, y0 + H * .5, W * .92, H * .36, 2); }
  }
}
/** anim: รหัสขอบ → สัดส่วนการเปิด 0-1 ระหว่างขยับ */
export function edgeMeshes(w: World, X: number, Z: number, anim: Map<number, number>): { solid: Geo; glass: Geo } {
  const g = new Geo(), q = new Geo();
  const one = (x: number, z: number, west: boolean): void => {
    const i = idx(x, z), k = west ? w.kW[i] : w.kN[i], ds = west ? w.sW[i] : w.sN[i], mt = metalOf(ds);
    if (k === E.opening && ds & ES.broken) torn(g, w, x, z, west, ds);
    if (!k || k === E.wall || k === E.opening || k === E.blockwall || k === E.rail) return;
    const s = west ? w.sW[i] : w.sN[i], e = i * 2 + (west ? 1 : 0), fx = west ? x - 1 : x, bz = west ? z : z - 1;
    const bf = inMap(fx, z) ? w.bld[idx(fx, z)] : 0, bb = inMap(x, bz) ? w.bld[idx(x, bz)] : 0, num = bf || bb, cut = cutOf(num), h = hash(e);
    if (k === E.mesh) return;
    for (const m of [g, q]) { m.push().move(x, 0, z); if (west) m.rotY(-Math.PI / 2); m.cut = cut || 255; }
    const op = anim.get(e) ?? (s & ES.open ? 1 : 0), dir = bf && !bb ? -1 : bb && !bf ? 1 : h & 1 ? 1 : -1, kind = num ? w.buildings[num - 1].kind : '';
    if (k === E.door || k === E.pdoor) {
      const glassy = (kind === 'mart' || kind === 'clinic' || PLANS[kind]?.glass) && (!bf || !bb), c = k === E.pdoor ? paintOf(w, e, 0xb08a56) : LEAF[(num * 7 + (bf && bb ? 3 : 0)) % LEAF.length];
      for (const m of [g, q]) { m.push().move(.1, 0, 0).rotY(op * 1.75 * dir); }
      if (glassy) { g.mat = M.metal; g.box(.02, .06, 0, .05, 2, .05, 0xaab2b6, { lo: 1 }); g.box(.78, .06, 0, .05, 2, .05, 0xaab2b6, { lo: 1 }); g.box(.4, .06, 0, .76, .1, .05, 0xaab2b6, { lo: 1 }); g.box(.4, 1.98, 0, .76, .08, .05, 0xaab2b6, { lo: 1 }); g.box(.68, .9, .05, .03, .3, .03, 0xe0e4e6); g.box(.68, .9, -.05, .03, .3, .03, 0xe0e4e6); q.mat = M.glass; q.quad([.04, .16, 0], [.76, .16, 0], [.76, 1.98, 0], [.04, 1.98, 0], 0xa8c8d0, [1, 1, 1, 1], true); }
      else if (mt === STEEL) {
        const t = [0x6a7680, 0x5f6b5c, 0x7a7468][num % 3]; g.mat = M.metal; g.box(.4, .04, 0, .8, 2.05, .075, t, { lo: .78 }); for (const zz of [-1, 1]) {
          for (const y of [.12, 1.02, 1.94]) g.box(.4, y, zz * .042, .74, .07, .012, shade(t, 1.18)); for (const xx of [.05, .75]) g.box(xx, .12, zz * .042, .05, 1.89, .012, shade(t, 1.18)); for (let n = 0; n < 6; n++) for (const xx of [.05, .75]) g.ball(xx, .22 + n * .34, zz * .05, .013, shade(t, .7), 1, 5, 3);
          g.box(.66, 1.14, zz * .058, .13, .24, .035, 0x2a2e32); g.box(.66, 1.2, zz * .078, .022, .07, .006, 0xc9a24a); g.cyl(.66, 1.31, zz * .062, .016, .03, 0xc9a24a, 7); g.box(.4, 1.6, zz * .046, .2, .07, .016, 0x1c2024);
        }
      }
      else if (k === E.pdoor) { g.mat = M.plank; g.box(.4, .05, 0, .8, 2, .05, c); g.mat = M.wood; for (const y of [.4, 1.55]) for (const zz of [-.045, .045]) g.box(.4, y, zz, .76, .12, .04, shade(c, .75)); g.mat = M.metal; g.box(.72, 1, .05, .04, .12, .03, 0x3a3a3a); }
      else {
        g.mat = M.wood; g.box(.4, .05, 0, .8, 2.02, .045, c, { lo: .85 });
        for (const zz of [-1, 1]) { const t = shade(c, 1.18); g.box(.4, .2, zz * .027, .56, .62, .012, t, { lo: 1 }); g.box(.4, 1, zz * .027, .56, .84, .012, t, { lo: 1 }); g.mat = M.metal; g.ball(.72, .98, zz * .05, .032, 0xc9a24a, 1, 6, 4); g.mat = M.wood; }
      }
      if (mt && mt !== STEEL) plates(g, e, mt, .02, .78, .08, 2.02, .042, 0); for (const m of [g, q]) m.pop();
    } else if (k === E.window) {
      const broken = (s & ES.broken) !== 0, c = [0xe8e4d8, 0x7a4a2a, 0x4a5a5a][num % 3];
      g.mat = M.wood; g.cut = cut;
      if (!broken) for (const sd of [0, 1]) {
        for (const m of [g, q]) m.push().move(sd ? .9 : .1, .96, 0).rotY(op * 1.3 * dir * (sd ? -1 : 1) + (sd ? Math.PI : 0));
        g.box(.2, 0, 0, .4, .05, .035, c, { lo: 1 }); g.box(.2, .98, 0, .4, .05, .035, c, { lo: 1 }); g.box(.02, .05, 0, .04, .93, .035, c, { lo: 1 }); g.box(.38, .05, 0, .04, .93, .035, c, { lo: 1 });
        q.mat = M.glass; q.quad([.04, .05, 0], [.36, .05, 0], [.36, .98, 0], [.04, .98, 0], 0x9fc0c8, [1, 1, 1, 1], true);
        for (const m of [g, q]) m.pop();
      } else { q.mat = M.glass; for (let n = 0; n < 5; n++) { const a = hash01(e * 5 + n), xx = .12 + n * .16; q.tri([xx, .96, 0], [xx + .13, .96, 0], [xx + a * .13, 1 + a * .34, 0], 0xb8d4da, [1, 1, 1], true); } }
      if (mt) plates(g, e, mt, .06, .94, .94, 2.02, .06, 1);
      // ผ้าม่านในบ้าน
      if ((isHome(kind) || CURTAIN.includes(kind) || PLANS[kind]?.warm) && bf !== bb) { const zz = bf ? .1 : -.1, cc = [0xb8473a, 0x5a7f9a, 0x7a9a6a, 0xc9a86a, 0xd8cfc0][h % 5]; g.mat = M.fabric; g.box(.5, 2.0, zz, .96, .03, .03, 0x6a5030); for (const sd of [.16, .84]) for (let n = 0; n < 3; n++) g.box(sd + (n - 1) * .08, .95, zz, .075, 1.05, .035, n % 2 ? cc : shade(cc, .85)); }
    } else if (k === E.glass) {
      q.mat = M.glass; if (!(s & ES.broken)) q.quad([.03, .14, 0], [1, .14, 0], [1, 2.35, 0], [.03, 2.35, 0], 0xa8c8d0, [1, 1, 1, 1], true); else for (let n = 0; n < 6; n++) { const a = hash01(e * 7 + n), xx = .04 + n * .16; q.tri([xx, .14, 0], [xx + .15, .14, 0], [xx + a * .15, .2 + a * .5, 0], 0xb8d4da, [1, 1, 1], true); if (n % 2) q.tri([xx, 2.35, 0], [xx + a * .2, 2.35, 0], [xx + .05, 2.2 - a * .4, 0], 0xb8d4da, [1, 1, 1], true); }
      if (mt) { g.cut = cut || 255; plates(g, e, mt, 0, 1, .12, 2.36, .04, 1); }
    } else if (k === E.shutter) {
      const y0 = .1 + op * 2.2, c = [0x9aa5a8, 0x7f9a9a, 0xb0aa98, 0x8a97a6][num % 4]; g.mat = M.metal;
      for (let y = y0; y < 2.38; y += .2) { const y1 = Math.min(2.4, y + .2); g.quad([0, y, .05], [1, y, .05], [1, y1, .02], [0, y1, .02], c, [.7, .7, 1.05, 1.05]); g.quad([1, y, -.02], [0, y, -.02], [0, y1, .01], [1, y1, .01], c, [.6, .6, .9, .9]); }
      g.box(.5, y0 - .05, 0, 1, .07, .1, shade(c, .7), { lo: 1 }); if (mt) plates(g, e, mt, .02, .98, y0 + .05, Math.max(y0 + .3, 2.3), .07, 0);
    } else if (k === E.gate) {
      g.mat = M.metal; const c = [0x3a4a52, 0x7a3a2a, 0x2f5a4a, 0x4a4a4a][hash((x >> 3) + (z >> 3) * 9) & 3]; g.push().move(0, 0, 0).rotY(op * 1.6 * (h & 1 ? 1 : -1) * 1);
      g.box(.5, .1, 0, .98, .06, .05, c, { lo: 1 }); g.box(.5, 1.45, 0, .98, .06, .05, c, { lo: 1 }); for (let n = 0; n <= 6; n++) g.rod([.03 + n * .157, .1, 0], [.03 + n * .157, 1.62, 0], .016, c, 4); g.box(.5, .3, 0, .9, .36, .02, shade(c, 1.2), { lo: .9 }); if (mt) plates(g, e, mt, .04, .96, .14, 1.56, .045, 0); g.pop();
      g.mat = M.concrete; g.box(0, 0, 0, .22, 1.75, .22, 0xb8b2a2);
    } else if (k === E.lowfence) {
      const c = paintOf(w, e, mixHex(0x9a7a52, 0x7f8078, hash01((x >> 4) * 9 + (z >> 4)))); g.mat = M.wood; g.box(.5, .28, 0, 1, .07, .035, shade(c, .85)); g.box(.5, .68, 0, 1, .07, .035, shade(c, .85));
      for (let n = 0; n < 4; n++) g.box(.13 + n * .25, 0, .03, .13, .84 + hash01(e + n * 7) * .12, .025, mixHex(c, 0xffffff, hash01(e * 3 + n) * .12), { lo: .75 });
    } else if (k === E.pwin) {
      windowWall(g, q, w, e, s, op, dir); if (mt) plates(g, e, mt, .06, .94, .94, 2.02, .07, 1);
    } else if (k === E.pwall) {
      const p0 = paintOf(w, e, 0xc29a62), p1 = w.paint.has(e) ? shade(p0, .78) : 0x8a6238;
      for (let n = 0; n < 9; n++) { const c = mixHex(p0, p1, hash01(e * 11 + n)); g.mat = M.wood; g.push().move(.5, .02 + n * .275, 0).rotZ((hash01(e * 5 + n) - .5) * .03).box(0, 0, 0, 1.02, .262, .06, c, { lo: .9 }).pop(); }
      g.box(.04, 0, 0, .1, 2.5, .13, 0x7a5636); g.box(.96, 0, 0, .1, 2.5, .13, 0x7a5636); if (mt) plates(g, e, mt, .03, .97, .1, 2.42, .05, 0); const y = .44; g.cut = 0; g.mat = M.plain; g.quad([0, y, .028], [1, y, .028], [1, y, -.028], [0, y, -.028], 0x6a4a2e);
    }
    const n = planksOf(s);
    if (n) { g.mat = M.wood; g.cut = cut || 255; for (let j = 0; j < n; j++) { const win = k === E.window || k === E.pwin, y = (win ? 1.05 : .55) + j * (win ? .28 : .42), a = (hash01(e * 13 + j) - .5) * .22, c = mixHex(0xc29a62, 0x9a7040, hash01(e + j * 3)); for (const zz of k === E.pwall ? [.09] : [.1]) { g.push().move(.5, y, zz * dir * -1).rotZ(a).box(0, 0, 0, 1.12, .17, .035, c, { lo: 1, bottom: true }); g.mat = M.metal; for (const xx of [-.48, .48]) g.box(xx, .07, 0, .03, .03, .05, 0x3a3a3a); g.mat = M.wood; g.pop(); } } }
    for (const m of [g, q]) m.pop();
  };
  for (let z = Z; z < Z + CHUNK; z++) for (let x = X; x < X + CHUNK; x++) { one(x, z, false); one(x, z, true); }
  return { solid: g, glass: q };
}
