/** เสียงของกลุ่ม wheels: ชื่อเสียง → วิธีสร้าง (เสียงวนใช้ชื่อขึ้นต้น l_) และเหตุการณ์ fx → [เสียง, ความดัง, ระยะได้ยิน] */
import { crackle, env, filt, loopy, metal, noise, norm, strike, sum, tone, wood } from '../synth';

const ding = (f: number, s: number): Float32Array => strike(s, [[f, 1, .24], [f * 1.61, .7, .17], [f * 2.53, .5, .1], [f * 3.4, .3, .06]], .3, 5200);
export const WHEELS_SOUNDS: Record<string, () => Float32Array> = {
  /* กระดิ่งจักรยาน กริ๊งสองที */ bell: () => norm(sum(1, [ding(2080, .8), 1], [ding(2125, .8), .85, .14])),
  /* ยกรถขึ้นหรือก้าวขึ้นขี่ */ wup: () => norm(sum(.4, [metal(620, .28), .45], [wood(205, .2), .8, .03], [env(filt(noise(.24), 1, [2400, 1300], 1.2), .02, .07), .35, .05])),
  /* วางลงหรือล้มกระแทก */ wdown: () => norm(sum(.6, [metal(415, .45), .8], [metal(960, .35), .35, .07], [wood(150, .25), .9, .01], [crackle(.3, 40, 2600), .3, .05])),
  /* ผ้าเปลกับไม้คาน */ litter: () => norm(sum(.6, [env(filt(noise(.5), 1, [900, 1900, 700], 1.1), .08, .16), .8], [wood(260, .2), .5, .05], [env(tone(.3, [310, 260, 330], 'saw', .5), .05, .1), .12, .2])),
  /* โซ่กับยางบดถนน */ l_bike: () => { const o = env(filt(noise(1.3, .5), 1, [420, 520, 420], .8), .001, 99); for (let t = 0; t < 1.3; t += .052) { const c = env(filt(noise(.012), 1, [3600], 2), .0004, .003), k = Math.floor(t * 22050); for (let i = 0; i < c.length && k + i < o.length; i++) o[k + i] += c[i] * .55; } return norm(loopy(o), .7); },
  /* ล้อรถเข็นกระแทกพื้น */ l_cart: () => norm(loopy(sum(1.7, [env(filt(noise(1.7, .9), 0, [190, 260, 170, 230], .9), .001, 99), 1], [crackle(1.7, 26, 700, .012), .7], [crackle(1.7, 9, 1900, .006), .45], [wood(170, .3), .35, .3], [wood(150, .3), .3, .95])), .8),
};
export const WHEELS_FX: Record<string, [string, number, number]> = { wup: ['wup', .5, 16], wdown: ['wdown', .7, 22], litter: ['litter', .6, 16] };
