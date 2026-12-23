/** โมเดลของหน้าน้ำหลาก: ชั้นยกของหนีน้ำ */
import { Geo, M, shade } from './geo';
import type { Rng } from '../../shared/rng';

export const WETS: Record<string, (g: Geo, r: Rng, v: number) => void> = {
  // ขายาวพ้นระดับน้ำสูงสุด มีชั้นสองชั้น ข้าวของมัดไว้ข้างบน
  hishelf: (g, r) => {
    const w = 0x9a7444, d = 0x7a5832; g.mat = M.plank; for (const x of [-.86, .86]) for (const z of [-.34, .34]) g.box(x, 0, z, .1, 1.72, .1, shade(d, .9 + r.next() * .2)); for (const y of [.96, 1.5]) for (const z of [-.28, 0, .28]) g.box(0, y, z, 1.9, .05, .25, shade(w, .9 + r.next() * .2)); g.mat = M.wood;
    for (const s of [-1, 1]) g.rod([s * .84, .12, -.38], [-s * .84, .92, -.38], .028, d, 5); for (const z of [-.41, .41]) { g.box(0, .9, z, 1.84, .09, .035, shade(d, .85)); g.box(0, 1.44, z, 1.84, .09, .035, shade(d, .85)); }
    g.mat = M.plank; g.box(-.5, 1.01, 0, .62, .34, .52, 0xb08a56); g.box(-.5, 1.35, 0, .66, .05, .56, 0x94703f); g.mat = M.plain; g.box(.22, 1.01, -.04, .5, .27, .44, 0xc9a36a); g.box(.66, 1.01, .05, .3, .36, .4, 0x3f6f9a); g.mat = M.fabric; g.box(.3, 1.55, 0, .7, .2, .5, 0x86795a, { tx: .82, tz: .8 }); g.mat = M.plain; g.box(-.45, 1.55, .02, .5, .16, .4, 0xd8cfc0);
  },
};
