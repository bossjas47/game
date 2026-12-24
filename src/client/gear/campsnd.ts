/** เสียงของกลุ่ม camp: ชื่อเสียง → วิธีสร้าง (เสียงวนใช้ชื่อขึ้นต้น l_) และเหตุการณ์ fx → [เสียง, ความดัง, ระยะได้ยิน] */
import { env, filt, loopy, noise, norm, shape, sum, tone } from '../synth';

type B = Float32Array;
/** ฟองน้ำปุดขึ้นมาเป็นเม็ด ๆ */
const blub = (s: number, n: number, f: number): B => sum(s, ...Array.from({ length: n }, (_, i): [B, number, number] => { const k = ((i * .618) % 1), h = f * (.8 + ((i * .377) % 1) * .9); return [env(tone(.07, [h, h * 1.8]), .008, .018), .5 + k * .5, k * (s - .1)]; }));
export const CAMP_SOUNDS: Record<string, () => B> = {
  /** ทิ้งตัวลงน้ำ */ campdive: () => norm(sum(1.1, [env(filt(noise(1.1), 1, [420, 1900, 900, 600], .8), .02, .2), 1], [env(filt(noise(.5), 0, [260, 140], .8), .004, .1), .8], [blub(.8, 9, 330), .32, .16]), .85),
  /** ขึ้นจากน้ำ น้ำไหลลงจากเสื้อผ้า */ campout: () => norm(sum(1.3, [shape(filt(noise(1.3), 1, [900, 2300, 1500, 2600], .9), [0, 1, .5, .22, .1, 0]), 1], [blub(1.2, 12, 900), .3, .05]), .7),
  /** ก้าวเท้าเปียก */ campwet: () => norm(sum(.22, [env(filt(noise(.2), 1, [700, 1700, 800], 1.4), .006, .03), 1], [env(tone(.07, [240, 420]), .01, .02), .5, .05])),
  /** ว่ายน้ำเบา ๆ คลื่นซัดตัวเป็นจังหวะ */ l_swim: () => loopy(norm(sum(3.55, [shape(filt(noise(3.55), 1, [520, 1300, 700, 520, 1250, 650, 520], .9), [.22, 1, .4, .22, .95, .35, .22]), 1], [blub(3.4, 16, 420), .22])), .25),
};
export const CAMP_FX: Record<string, [string, number, number]> = {};
