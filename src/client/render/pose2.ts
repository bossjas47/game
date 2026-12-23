/** ท่าของการสู้แบบมีจังหวะ: หลบ ง้าง ตีหนัก เหวี่ยงต่ำ โดนจับ ดึงเพื่อน และซอมบี้ที่กอดคนไว้หรือขาหัก
 *  เขียนทับท่าพื้นฐานที่ pose.ts คิดไว้แล้ว เลขช่องกระดูกเหมือนกัน (กระดูก*3 + แกน) */
import { ACT2, WIND } from '../../shared/combat';
import { clamp, lerp } from '../../shared/const';
import { ZT } from '../../shared/zombies';
import type { PAnim, Pose, ZAnim } from './pose';

const HE = 6, CH = 3, AL = 9, FL = 12, AR = 18, FR = 21, HR = 24, TL = 27, SL = 30, TR = 36, SR = 39, JW = 45;
const ease = (k: number): number => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
/** ท่าย่อย: [ช่อง, ค่า, …] ช่อง 48 ขึ้นไปคือราก (สูง ก้ม เอียง หมุน หน้า ข้าง) */
type Set = readonly number[];
const mix = (p: Pose, s: Set, w: number, legs = true): void => { for (let i = 0; i < s.length; i += 2) { const c = s[i], v = s[i + 1]; if (!legs && (c >= 27 && c < 45 || c === 48 || c === 52)) continue; if (c < 48) p.e[c] = lerp(p.e[c], v, w); else p.r[c - 48] = lerp(p.r[c - 48], v, w); } };
/** ง้างกับจังหวะกระแทก แยกตามที่ถือ: มือเปล่า มือเดียว สองมือ */
const BACK: Set[] = [
  [AR, .6, AR + 2, -.25, FR, -2.2, AL, -1.15, AL + 2, -.2, FL, -1.9, CH, .06, CH + 1, -.85, HE + 1, .55, TL, -.42, SL, .4, TR, .35, SR, .35, 48, -.07],
  [AR, -2.85, AR + 2, -.5, FR, -1.7, HR, -.55, AL, -.95, AL + 2, .1, FL, -1.1, CH, -.2, CH + 1, -.85, HE, .1, HE + 1, .55, TL, -.45, SL, .4, TR, .4, SR, .25, 48, -.06],
  [AR, -2.15, AR + 2, -.6, FR, -1.75, HR, -.55, AL, -2.05, AL + 2, -.72, FL, -.95, CH, -.16, CH + 1, -1.02, HE, .08, HE + 1, .65, TL, -.45, SL, .4, TR, .42, SR, .25, 48, -.07],
], DOWN: Set[] = [
  [AR, -1.58, AR + 2, .12, FR, -.04, AL, -.55, FL, -2, CH, .34, CH + 1, .8, HE + 1, -.4, TL, -.95, SL, .8, TR, .6, SR, .25, 48, -.15, 52, .2],
  [AR, -.55, AR + 2, .42, FR, -.12, HR, .4, AL, .35, AL + 2, .3, FL, -.7, CH, .78, CH + 1, .72, HE, -.45, HE + 1, -.35, TL, -1, SL, .95, TR, .58, SR, .3, 48, -.2, 52, .18],
  [AR, -.62, AR + 2, .5, FR, -.22, HR, .3, AL, -.62, AL + 2, .2, FL, -.6, CH, .82, CH + 1, .78, HE, -.45, HE + 1, -.4, TL, -1, SL, .95, TR, .58, SR, .3, 48, -.21, 52, .18],
];
const kind = (h: number): number => (h === 2 || h === 4 ? 2 : h === 1 || h === 5 || h === 3 ? 1 : 0);

export function poseMove(p: Pose, a: PAnim): void {
  const { e, r } = p, q = a.at, t = a.time, K = kind(a.hold), walk = a.speed > .4; switch (a.act) {
    case ACT2.dodge: { // เอนตัวไปทางที่พุ่ง ย่อเข่า ยกแขนกัน
      const k = Math.sin(Math.min(1, q * 1.1) * Math.PI) ** .7, sd = a.strafe, f = (a.back ? -1 : 1) * Math.sqrt(Math.max(0, 1 - sd * sd)), w = .85 * k; r[0] = lerp(r[0], -.2, w); r[1] += .36 * f * k; r[2] += -.38 * sd * k; e[CH] = lerp(e[CH], .22 - .1 * f, w); e[HE] = lerp(e[HE], -.2, w); e[AL] = lerp(e[AL], -.95, w); e[AR] = lerp(e[AR], a.hold ? -.6 : -.95, w); e[AL + 2] = lerp(e[AL + 2], .34, w); e[AR + 2] = lerp(e[AR + 2], -.4, w); e[FL] = lerp(e[FL], -1.6, w); e[FR] = lerp(e[FR], -1.2, w);
      const s = Math.sin(q * 5); e[TL] = lerp(e[TL], -.75 * f - .25 * s, w); e[TR] = lerp(e[TR], .55 * f - .2 + .25 * s, w); e[TL + 2] = lerp(e[TL + 2], .42 * Math.max(0, sd) + .1, w); e[TR + 2] = lerp(e[TR + 2], -.42 * Math.max(0, -sd) - .1, w); e[SL] = lerp(e[SL], 1, w); e[SR] = lerp(e[SR], .85, w); break;
    }
    case ACT2.wind: { const u = q * WIND.keep, k = ease(u / WIND.full), n = u > WIND.full ? Math.sin(t * 41) * .022 : 0; mix(p, BACK[K], k, !walk); e[CH + 1] += n; e[AR] += n * 1.6; r[2] += n * .4; break; }
    case ACT2.heavy: { const d = ease(q / .24), up = 1 - ease((q - .52) / .48); mix(p, BACK[K], up, !walk); mix(p, DOWN[K], d * up, !walk); if (q > .24 && q < .5) { const n = Math.sin((q - .24) * 60) * .04 * (1 - (q - .24) / .26); e[CH] += n; r[0] += n * .3; } break; }
    case ACT2.low: { const b = ease(q / .3), d = ease((q - .28) / .2), w = Math.min(1, (1 - q) * 4); mix(p, [AR, -.35, AR + 2, -1.15, FR, -.7, CH, .72, CH + 1, -.85, HE, -.6, HE + 1, .5, AL, K === 2 ? -.8 : -.6, AL + 2, K === 2 ? -.8 : .3, FL, -.9], b * w); mix(p, [AR, -.7, AR + 2, .75, FR, -.2, CH, .98, CH + 1, .75, HE, -.75, HE + 1, -.4, AL, K === 2 ? -.6 : .2, AL + 2, K === 2 ? .35 : .5, FL, -.6], d * w); r[0] -= .05 * w * (1 - Math.abs(q * 2 - 1)); break; }
    case ACT2.held: { // ยันตัวที่กอดอยู่ บิดตัวไปมา
      const s = Math.sin(t * 11 + a.seed), c = Math.cos(t * 9.3 + a.seed), g = Math.sin(t * 5.1 + a.seed); e[AL] = -1.32 + s * .28; e[AR] = -1.32 - s * .28; e[AL + 2] = -.12 + c * .14; e[AR + 2] = .12 + c * .14; e[FL] = -1.25 - c * .32; e[FR] = -1.25 + c * .32; e[CH] = -.12 + s * .07; e[CH + 1] = g * .42; e[CH + 2] = c * .1; e[HE] = -.28; e[HE + 1] = .4 * Math.sin(t * 3.3 + a.seed); e[HE + 2] = .18 * g;
      r[0] = -.1 + Math.abs(s) * .025; r[1] = -.09 + c * .04; r[2] = g * .1; r[4] = s * .035; e[TL] = -.45 + g * .12; e[SL] = .55 - g * .15; e[TR] = .38 + g * .1; e[SR] = .4 + g * .12; e[TL + 2] = .14; e[TR + 2] = -.14; break;
    }
    case ACT2.trip: { // หงายหลังลงไปนั่ง ถีบตัวที่ดึงขา
      const s = Math.sin(t * 10 + a.seed), c = Math.sin(t * 6.4 + a.seed); r[0] = -.74; r[1] = -.92 + c * .05; r[2] = c * .07; e[CH] = .46 + c * .06; e[CH + 1] = c * .15; e[HE] = .4; e[HE + 1] = 0; e[AL] = .85; e[AR] = .85; e[AL + 2] = .5; e[AR + 2] = -.5; e[FL] = -.35 - c * .1; e[FR] = -.35 + c * .1; e[TL] = -.55 - Math.max(0, s) * .55; e[SL] = .25 + Math.max(0, s) * 1.1; e[TR] = -.35 - Math.max(0, -s) * .75; e[SR] = .2 + Math.max(0, -s) * 1.25; e[TL + 2] = .12; e[TR + 2] = -.12; break;
    }
    case ACT2.pull: { // ก้มคว้าแล้วดึงกลับสุดตัว
      const g = ease(q / .36), y = ease((q - .36) / .26), w = Math.min(1, (1 - q) * 5); mix(p, [AL, -1.42, AR, -1.42, AL + 2, -.05, AR + 2, .05, FL, -.12, FR, -.12, CH, .46, HE, -.3, TL, -.6, SL, .5, TR, .35, SR, .2, 48, -.08, 52, .14], g * w); mix(p, [AL, -.85, AR, -.85, FL, -1.6, FR, -1.6, CH, -.3, CH + 1, .3, HE, .1, TL, -.35, SL, .5, TR, -.2, SR, .55, 48, -.04, 52, -.2], y * w); break;
    }
  }
}

/** ซอมบี้กอดเหยื่อ: แขนล็อก ตัวแนบ อ้าปากงับเป็นจังหวะ */
export function poseGrip(p: Pose, a: ZAnim): void {
  const { e, r } = p, t = a.time, s = Math.sin(t * 8.3 + a.seed), g = Math.sin(t * 5.1 + a.seed), k = Math.min(1, a.t * 6), b = Math.max(0, Math.sin(t * 4.2 + a.seed)) ** 3; mix(p, [AL, -1.42 + s * .08, AR, -1.42 - s * .08, AL + 2, -.16, AR + 2, .16, FL, -.62 - s * .1, FR, -.62 + s * .1, CH, .34 + b * .22, CH + 1, g * .24, HE, -.32 + b * .42, HE + 1, g * .3, HE + 2, .28 * Math.sin(a.seed * 3), TL, -.35, SL, .32, TR, .34, SR, .25, JW, .25 + b * .4, 48, -.05, 49, .06, 50, g * .06, 52, .05], k); void r;
}
/** ขาหัก: นอนคว่ำลากตัวด้วยแขน ขาลากตามไม่ขยับ */
export function poseLame(p: Pose, a: ZAnim): void {
  const { e, r } = p, h = Math.sin(a.seed * 12.9), t = a.time, mv = clamp(a.speed / .3, 0, 1), s = Math.sin(a.ph * 2.6) * mv + Math.sin(t * 1.3 + a.seed) * .15 * (1 - mv); r[0] = -.76; r[1] = 1.4; r[2] = s * .06; e[HE] = -1.05; e[HE + 1] = Math.sin(t * .9 + a.seed * 4) * .25; e[HE + 2] = .2 * h; e[JW] = .3; e[AL] = -2.55 + s * .5; e[FL] = -.55 - s * .45; e[AR] = -2.55 - s * .5; e[FR] = -.55 + s * .45; e[AL + 2] = .28; e[AR + 2] = -.28; e[CH + 1] = s * .26;
  e[TL] = .08 + .1 * h; e[TR] = -.05; e[TL + 2] = .3 + .15 * h; e[TR + 2] = -.12; e[SL] = .35 + .25 * h; e[SR] = .1; e[34] = .8; e[43] = -1; // เท้าบิดผิดรูป
  if (a.st === ZT.attack || a.st === ZT.hold) { const k = a.st === ZT.hold ? .8 + .2 * Math.sin(t * 7) : Math.sin(clamp(a.t / .9, 0, 1) * Math.PI); r[1] = lerp(r[1], 1.12, k); r[4] = .16 * k; e[AL] = lerp(e[AL], -2.35, k); e[AR] = lerp(e[AR], -2.35, k); e[FL] = lerp(e[FL], -.15, k); e[FR] = lerp(e[FR], -.15, k); e[AL + 2] = lerp(e[AL + 2], -.05, k); e[AR + 2] = lerp(e[AR + 2], .05, k); e[HE] = lerp(e[HE], -.8, k); e[JW] = .3 + .4 * k; }
  else if (a.st === ZT.stagger) { const k = Math.sin(Math.min(1, a.t / .3) * Math.PI); r[2] += .4 * k; e[HE + 2] += .6 * k; }
}
/** ตัวคลานเร็วกอดขาเหยื่อ */
export function poseGripLeg(p: Pose, a: ZAnim): void { const { e, r } = p, s = Math.sin(a.time * 9 + a.seed); r[1] = .98; r[4] = .2 + s * .04; e[AL] = -2 + s * .1; e[AR] = -2 - s * .1; e[AL + 2] = -.05; e[AR + 2] = .05; e[FL] = -.5; e[FR] = -.5; e[FL + 2] = e[FR + 2] = 0; e[HE] = -.6 + s * .14; e[HE + 1] = s * .3; e[JW] = .35 + .2 * s; }
