/** เสียงของกลุ่ม blast: ชื่อเสียง → วิธีสร้าง (เสียงวนใช้ชื่อขึ้นต้น l_) และเหตุการณ์ fx → [เสียง, ความดัง, ระยะได้ยิน] */
import { SR, buf, env, filt, metal, mix, noise, norm, shape, strike, sum, tone } from '../synth';

export const BLAST_SOUNDS: Record<string, () => Float32Array> = {
  /** กระดิ่งคู่ ค้อนเคาะสลับซ้ายขวา หางเสียงวนไปต่อต้นรอบพอดี */
  l_aclock: () => { const o = buf(1), n = o.length; for (let i = 0; i < 18; i++) { const f = i & 1 ? 2310 : 2050, q = strike(.5, [[f, 1, .12], [f * 2.41, .5, .07], [f * 3.9, .3, .035], [f * .5, .2, .05]], .55, 5200), at = Math.round(i / 18 * SR), g = .8 + (i * 7 % 5) * .05; for (let j = 0; j < q.length; j++) o[(at + j) % n] += q[j] * g; } return norm(o, .8); },
  aclktick: () => norm(sum(.07, [env(filt(noise(.03), 1, [3400], 3), .0003, .004), 1], [env(tone(.04, [1850]), .0003, .006), .35]), .6),
  /** ไขลานสี่จังหวะแล้ววางลงพื้น */
  aclkset: () => { const o = buf(.95); for (let i = 0; i < 9; i++) mix(o, env(filt(noise(.03), 1, [2100 + (i % 3) * 500], 3), .0004, .005), i < 5 ? i * .045 : .32 + (i - 5) * .045, .8); mix(o, metal(1500, .2), .66, .4); mix(o, env(tone(.12, [170, 80]), .001, .03), .66, .9); return norm(o, .7); },
  aclkoff: () => norm(sum(.5, [env(filt(noise(.04), 1, [2400], 2), .0004, .006), 1], [strike(.45, [[2050, 1, .07], [4940, .4, .03]], .3, 4000), .5, .01]), .6),
  aclkhit: () => norm(sum(.55, [strike(.5, [[1480, 1, .1], [2310, .7, .14], [3560, .3, .05]], .9, 2600), .9], [env(tone(.14, [170, 80]), .001, .035), .8]), .8),
  /** ตัวเรือนแตก สปริงดีดออกมา */
  aclkx: () => norm(sum(1.3, [metal(620, .5), .7], [metal(1480, .4), .6, .03], [env(filt(noise(.3), 1, [3200, 900], .8), .001, .05), .9], [shape(tone(.95, [980, 300, 620, 250, 420, 210], 'tri', 1, .22, 23), [0, 1, .7, .45, .2, 0]), .55, .08], [strike(.6, [[2310, 1, .16]], .1, 4000), .3, .35], [metal(2600, .2), .3, .5]), .85),
};
export const BLAST_FX: Record<string, [string, number, number]> = { aclkset: ['aclkset', .6, 14], aclkoff: ['aclkoff', .6, 14], aclkhit: ['aclkhit', .75, 28], aclkx: ['aclkx', .9, 40] };
