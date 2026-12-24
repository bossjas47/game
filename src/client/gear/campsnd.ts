/** เสียงของกลุ่ม camp: ชื่อเสียง → วิธีสร้าง (เสียงวนใช้ชื่อขึ้นต้น l_) และเหตุการณ์ fx → [เสียง, ความดัง, ระยะได้ยิน] */
import { SR, env, filt, loopy, metal, noise, norm, nz, shape, sum, tone, wood } from '../synth';

type B = Float32Array;
/** ฟองน้ำปุดขึ้นมาเป็นเม็ด ๆ */
const blub = (s: number, n: number, f: number): B => sum(s, ...Array.from({ length: n }, (_, i): [B, number, number] => { const k = ((i * .618) % 1), h = f * (.8 + ((i * .377) % 1) * .9); return [env(tone(.07, [h, h * 1.8]), .008, .018), .5 + k * .5, k * (s - .1)]; }));
/** ดีดสายหนึ่งเส้น (คาร์พลัส–สตรอง): เสียงซ่ายาวเท่าคลื่นหนึ่งลูกวนอยู่ในสาย ทุ้มและเบาลงทุกรอบ แล้วผ่านตัวไม้ที่ก้องสามย่าน k = เสียง (MIDI) s = ยาวกี่วินาที t60 = กี่วินาทีจึงเงียบ */
function pluck(k: number, s: number, t60: number): B {
  const f = 440 * 2 ** ((k - 69) / 12), P = SR / f - .5, N = Math.floor(P), fr = P - N, g = 10 ** (-3 / (f * t60)), o = new Float32Array(Math.ceil(s * SR)), E = new Float32Array(N + 1), c = Math.round(N * .21); let lp = 0, dc = 0, u1 = 0; for (let i = 0; i <= N; i++) { lp += (nz() - lp) * .42; E[i] = lp; dc += lp; } dc /= N + 1;
  for (let i = 0; i < o.length; i++) { const x = i <= N ? E[i] - dc - (i >= c ? (E[i - c] - dc) * .85 : 0) : 0, u = (i >= N ? o[i - N] * (1 - fr) : 0) + (i > N ? o[i - N - 1] * fr : 0); o[i] = x + g * .5 * (u + u1); u1 = u; }
  return shape(norm(sum(s, [o, .8], [filt(o.slice(), 1, [112], 4), .55], [filt(o.slice(), 1, [218], 4), .5], [filt(o.slice(), 1, [430], 3), .3]), .85), [1, 1, 1, .8, .42, 0]);
}
/** สายที่สังเคราะห์ไว้ เสียงอื่นได้จากการเล่นเร็วขึ้นหรือช้าลงไม่เกินสี่ขั้นครึ่งเสียง */
export const STRINGS = [45, 52, 59, 66, 73];
/** เสียงที่ k ใช้สายไหน เล่นเร็วกี่เท่า */
export const stringOf = (k: number): [string, number] => { let b = 0; for (let i = 1; i < STRINGS.length; i++) if (Math.abs(STRINGS[i] - k) < Math.abs(STRINGS[b] - k)) b = i; return ['gt' + b, 2 ** ((k - STRINGS[b]) / 12)]; };
export const CAMP_SOUNDS: Record<string, () => B> = {
  /** ทิ้งตัวลงน้ำ */ campdive: () => norm(sum(1.1, [env(filt(noise(1.1), 1, [420, 1900, 900, 600], .8), .02, .2), 1], [env(filt(noise(.5), 0, [260, 140], .8), .004, .1), .8], [blub(.8, 9, 330), .32, .16]), .85),
  /** ขึ้นจากน้ำ น้ำไหลลงจากเสื้อผ้า */ campout: () => norm(sum(1.3, [shape(filt(noise(1.3), 1, [900, 2300, 1500, 2600], .9), [0, 1, .5, .22, .1, 0]), 1], [blub(1.2, 12, 900), .3, .05]), .7),
  /** ก้าวเท้าเปียก */ campwet: () => norm(sum(.22, [env(filt(noise(.2), 1, [700, 1700, 800], 1.4), .006, .03), 1], [env(tone(.07, [240, 420]), .01, .02), .5, .05])),
  /** สะบัดผ้าใบและต่อเสา */ camptent: () => norm(sum(2.2, ...[0, .34, .7].map((t, i): [B, number, number] => [shape(filt(noise(.3), 1, [380, 1500 - i * 200, 520], .8), [0, 1, .35, .1, 0]), 1 - i * .12, t]), ...[1.1, 1.32, 1.6, 1.86].map((t, i): [B, number, number] => [metal(1500 + i * 170, .2), .3, t]))),
  /** ดึงผ้าใบตึงแล้วรูดซิป */ camptent2: () => norm(sum(1.1, [shape(filt(noise(.34), 1, [420, 1700, 600], .8), [0, 1, .3, .1, 0]), 1], [shape(filt(noise(.5), 1, [1500, 3400], 3), [0, .8, 1, .7, 0]), .5, .4], [wood(300, .2), .5, .95])),
  gt0: () => pluck(45, 1.7, 4), gt1: () => pluck(52, 1.6, 3.6), gt2: () => pluck(59, 1.45, 3), gt3: () => pluck(66, 1.3, 2.6), gt4: () => pluck(73, 1.15, 2.2),
  /** หยิบขึ้นมาแตะสายเบา ๆ เคาะตัวไม้ */ gtap: () => norm(sum(.4, [wood(165, .3), 1], [wood(240, .2), .5, .09], [env(filt(noise(.12), 1, [1700, 3000], 1.6), .01, .03), .5, .05])),
  /** ว่ายน้ำเบา ๆ คลื่นซัดตัวเป็นจังหวะ */ l_swim: () => loopy(norm(sum(3.55, [shape(filt(noise(3.55), 1, [520, 1300, 700, 520, 1250, 650, 520], .9), [.22, 1, .4, .22, .95, .35, .22]), 1], [blub(3.4, 16, 420), .22])), .25),
};
export const CAMP_FX: Record<string, [string, number, number]> = { tentgo: ['camptent', .6, 22], tentup: ['camptent2', .6, 22] };
