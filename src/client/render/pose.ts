/** ท่าทางทั้งหมดของผู้เล่นและซอมบี้ คำนวณมุมข้อต่อแล้วแปลงเป็นเมทริกซ์กระดูก */
import { ACT, HOLD, clamp, lerp } from '../../shared/const';
import type { Bone } from './models';
import { poseGrip, poseLame, poseMove } from './pose2';
import { ACT3 } from '../../shared/gear/acts';
import { poseGear } from './gear/pose';
import { poseRide } from './gear/wheelspose';
import { ZT } from '../../shared/zombies';
import { B } from './skin';

/** e[กระดูก*3 + แกน], r = [ยกสะโพก, เอียงหน้า, เอียงข้าง, หมุนตัว, เลื่อนหน้า, เลื่อนข้าง] */
export interface Pose { e: Float32Array; r: Float32Array }
export const newPose = (): Pose => ({ e: new Float32Array(48), r: new Float32Array(6) });
type Sparse = Record<string, number>;
const NAMES: Record<string, number> = { hi: 0, ch: 1, he: 2, al: 3, fl: 4, hl: 5, ar: 6, fr: 7, hr: 8, tl: 9, sl: 10, ol: 11, tr: 12, sr: 13, or: 14, jw: 15 };
interface Key { t: number; i: number[]; v: number[] }
/** แปลง {al_x:-1, y:-.2} เป็นคีย์เฟรม; แกน x,y,z / ราก: y(สูง) p(ก้ม) q(เอียง) w(หมุน) f(หน้า) s(ข้าง) */
const key = (t: number, s: Sparse): Key => {
  const i: number[] = [], v: number[] = [];
  for (const k in s) { const j = 'ypqwfs'.indexOf(k); if (k.length === 1 && j >= 0) i.push(48 + j); else i.push(NAMES[k.slice(0, 2)] * 3 + 'xyz'.indexOf(k[3])); v.push(s[k]); }
  return { t, i, v };
};
type Track = { idx: number[]; t: number[]; v: number[][] };
/** รวมคีย์เฟรมเป็นแทร็ก (ค่าที่ไม่ระบุจะยึดคีย์ก่อนหน้า) */
const track = (...ks: [number, Sparse][]): Track => {
  const K = ks.map(([t, s]) => key(t, s)), set = [...new Set(K.flatMap(k => k.i))]; const last = set.map(q => { for (const k of K) { const j = k.i.indexOf(q); if (j >= 0) return k.v[j]; } return 0; });
  return { idx: set, t: K.map(k => k.t), v: K.map(k => set.map((q, n) => { const j = k.i.indexOf(q); if (j >= 0) last[n] = k.v[j]; return last[n]; })) };
};
const get = (p: Pose, i: number): number => (i < 48 ? p.e[i] : p.r[i - 48]);
const put = (p: Pose, i: number, v: number): void => { if (i < 48) p.e[i] = v; else p.r[i - 48] = v; };
const play = (p: Pose, tr: Track, t: number, w = 1, only?: (i: number) => boolean): void => {
  let k = 0; while (k < tr.t.length - 2 && t > tr.t[k + 1]) k++;
  const n = Math.min(k + 1, tr.t.length - 1), a = tr.t[k], b = tr.t[n]; let f = b > a ? clamp((t - a) / (b - a), 0, 1) : 1; f = f * f * (3 - 2 * f);
  for (let j = 0; j < tr.idx.length; j++) { const i = tr.idx[j]; if (only && !only(i)) continue; put(p, i, lerp(get(p, i), lerp(tr.v[k][j], tr.v[n][j], f), w)); }
};
const UP = (i: number): boolean => i < 27 || i === 45 || i === 46 || i === 47; // เฉพาะท่อนบน

// ───────── ท่าผู้เล่น ─────────
export { ACT };
const T1 = {
  swing: track([0, { ar_x: -.6, ar_z: -.5, fr_x: -1, ch_y: 0, al_x: -.3, fl_x: -.6 }], [.28, { ar_x: -2.5, ar_z: -.55, fr_x: -1.5, ch_y: -.65, ch_x: -.1, al_x: -.7, fl_x: -1.1, hr_x: -.5, tr_x: .25, tl_x: -.3 }], [.48, { ar_x: -1.25, ar_z: .35, fr_x: -.25, ch_y: .55, ch_x: .32, al_x: .35, fl_x: -.6, hr_x: .35, tr_x: .35, tl_x: -.45, sl_x: .3 }], [.64, { ar_x: -.45, ar_z: .5, fr_x: -.35, ch_y: .7, ch_x: .3, al_x: .4 }], [1, { ar_x: -.5, ar_z: -.15, fr_x: -.9, ch_y: 0, ch_x: 0, al_x: -.2, fl_x: -.5, hr_x: 0, tr_x: 0, tl_x: 0, sl_x: 0 }]),
  swing2: track([0, { ar_x: -.8, ar_z: .2, fr_x: -1.1, al_x: -.8, al_z: -.45, fl_x: -.9, ch_y: 0 }], [.32, { ar_x: -1.5, ar_z: -.65, fr_x: -1.7, al_x: -1.55, al_z: -.85, fl_x: -.75, ch_y: -.95, ch_x: -.05, tr_x: .3, tl_x: -.35, sl_x: .25, hr_x: -.5 }], [.52, { ar_x: -1.25, ar_z: .45, fr_x: -.35, al_x: -1.2, al_z: -.15, fl_x: -.5, ch_y: .6, ch_x: .25, tr_x: .4, tl_x: -.5, sl_x: .4, hr_x: .2 }], [.68, { ar_x: -1.05, ar_z: .95, fr_x: -.5, al_x: -.9, al_z: .35, fl_x: -1.1, ch_y: 1.0, ch_x: .25 }], [1, { ar_x: -.7, ar_z: .15, fr_x: -1.1, al_x: -.75, al_z: -.4, fl_x: -.9, ch_y: 0, ch_x: 0, tr_x: 0, tl_x: 0, sl_x: 0, hr_x: 0 }]),
  stab: track([0, { ar_x: -.6, fr_x: -1.5, ch_y: 0 }], [.3, { ar_x: .35, ar_z: -.25, fr_x: -1.9, ch_y: -.5, al_x: -.9, al_z: -.2, fl_x: -.7, tl_x: -.35, tr_x: .3, sl_x: .3 }], [.48, { ar_x: -1.5, ar_z: .15, fr_x: -.1, ch_y: .5, ch_x: .25, al_x: -.1, fl_x: -.8, tl_x: -.6, tr_x: .5, sl_x: .5, f: .1 }], [1, { ar_x: -.5, ar_z: 0, fr_x: -1, ch_y: 0, ch_x: 0, al_x: -.2, fl_x: -.5, tl_x: 0, tr_x: 0, sl_x: 0, f: 0 }]),
  shove: track([0, { al_x: -.7, ar_x: -.7, fl_x: -1.5, fr_x: -1.5 }], [.3, { al_x: -.6, ar_x: -.6, al_z: .25, ar_z: -.25, fl_x: -2, fr_x: -2, ch_x: -.15, tl_x: -.2 }], [.5, { al_x: -1.5, ar_x: -1.5, al_z: .1, ar_z: -.1, fl_x: -.15, fr_x: -.15, hl_x: -1.2, hr_x: -1.2, ch_x: .35, tl_x: -.55, tr_x: .4, sl_x: .4, f: .12 }], [1, { al_x: -.2, ar_x: -.2, al_z: 0, ar_z: 0, fl_x: -.4, fr_x: -.4, hl_x: 0, hr_x: 0, ch_x: 0, tl_x: 0, tr_x: 0, sl_x: 0, f: 0 }]),
  stomp: track([0, { tr_x: 0, sr_x: 0 }], [.38, { tr_x: -1.6, sr_x: 1.7, ch_x: .15, al_z: .7, ar_z: -.7, sl_x: .2, tl_x: -.1 }], [.55, { tr_x: -.55, sr_x: .15, ch_x: .4, y: -.05 }], [1, { tr_x: 0, sr_x: 0, ch_x: 0, al_z: 0, ar_z: 0, sl_x: 0, tl_x: 0, y: 0 }]),
  throw: track([0, { ar_x: -.5, fr_x: -1 }], [.4, { ar_x: -2.7, ar_z: -.4, fr_x: -1.5, ch_y: -.7, ch_x: -.15, al_x: -1.3, tl_x: -.3, tr_x: .25 }], [.58, { ar_x: -1.6, ar_z: 0, fr_x: -.1, ch_y: .5, ch_x: .3, al_x: .3 }], [1, { ar_x: 0, fr_x: -.2, ch_y: 0, ch_x: 0, al_x: 0, tl_x: 0, tr_x: 0 }]),
  punch: track([0, { ar_x: -.8, fr_x: -2, al_x: -.8, fl_x: -2 }], [.45, { ar_x: -1.5, fr_x: -.05, ch_y: .6, al_x: -.7, fl_x: -2.1, ch_x: .2, tl_x: -.35, tr_x: .3 }], [1, { ar_x: -.8, fr_x: -2, ch_y: 0, al_x: -.8, fl_x: -2, ch_x: 0, tl_x: 0, tr_x: 0 }]),
  climb: track([0, { y: 0 }], [.25, { al_x: -2.2, ar_x: -2.2, fl_x: -.6, fr_x: -.6, ch_x: .3, tl_x: -1.5, sl_x: 1.8, y: .1 }], [.55, { al_x: -.6, ar_x: -.6, fl_x: -.3, fr_x: -.3, ch_x: .9, tl_x: -1.9, sl_x: 1.9, tr_x: .3, sr_x: 1.2, y: .62, p: .1 }], [.8, { ch_x: .5, tl_x: -.6, sl_x: .6, tr_x: -1.5, sr_x: 1.7, y: .3 }], [1, { al_x: 0, ar_x: 0, fl_x: -.2, fr_x: -.2, ch_x: 0, tl_x: 0, sl_x: 0, tr_x: 0, sr_x: 0, y: 0, p: 0 }]),
  hit: track([0, { ch_x: 0 }], [.25, { ch_x: -.35, ch_y: .35, he_x: -.3, al_z: .7, ar_z: -.7, al_x: -.4, ar_x: -.4, tl_x: .2, f: -.06 }], [1, { ch_x: 0, ch_y: 0, he_x: 0, al_z: 0, ar_z: 0, al_x: 0, ar_x: 0, tl_x: 0, f: 0 }]),
  puke: track([0, { ch_x: 0, he_x: 0, al_x: -.2, ar_x: -.2, fl_x: -.3, fr_x: -.3, tl_x: 0, sl_x: 0, tr_x: 0, sr_x: 0, y: 0 }], [.2, { ch_x: .8, he_x: .4, al_x: -.95, ar_x: -.95, fl_x: -.45, fr_x: -.45, tl_x: -.5, sl_x: .8, tr_x: -.35, sr_x: .65, y: -.09 }], [.34, { ch_x: 1.02, he_x: .02, y: -.12 }], [.52, { ch_x: .82, he_x: .42 }], [.66, { ch_x: 1.02, he_x: .05 }], [.84, { ch_x: .6, he_x: .35 }], [1, { ch_x: 0, he_x: 0, al_x: -.2, ar_x: -.2, fl_x: -.3, fr_x: -.3, tl_x: 0, sl_x: 0, tr_x: 0, sr_x: 0, y: 0 }]),
  cough: track([0, { ch_x: 0, he_x: 0, ar_x: -.4, fr_x: -.9, ar_z: 0 }], [.22, { ch_x: .12, he_x: .1, ar_x: -1.3, fr_x: -2.05, ar_z: .42 }], [.34, { ch_x: .42, he_x: .34 }], [.48, { ch_x: .16, he_x: .12 }], [.6, { ch_x: .42, he_x: .34 }], [.78, { ch_x: .14, he_x: .1, ar_x: -1.3, fr_x: -2.05, ar_z: .42 }], [1, { ch_x: 0, he_x: 0, ar_x: -.4, fr_x: -.9, ar_z: 0 }]),
  muay: track([0, { al_x: -1.3, fl_x: -2.1, ar_x: -1.3, fr_x: -2.1, al_z: .1, ar_z: -.1 }], [.35, { tr_x: -.9, sr_x: 1.9, ch_x: -.2, ch_y: -.4 }], [.5, { tr_x: -1.55, sr_x: .1, ch_x: -.45, ch_y: .3, al_z: .5 }], [1, { tr_x: 0, sr_x: 0, ch_x: 0, ch_y: 0, al_z: .1 }]),
};
export interface PAnim {
  speed: number; ph: number; sneak: number; aim: number; /** 0 มือเปล่า 1 มือเดียว 2 สองมือ 3 ปืนพก 4 ปืนยาว 5 ไฟฉาย/คบเพลิง */ hold: number;
  act: number; at: number; /** 0-1 */ down: number; dead: number; seat: number; /** 1 เก้าอี้ 2 มอเตอร์ไซค์ 3 คนขับ */ sleep: number; time: number; seed: number; limp: number; back: number; strafe: number; recoil: number; /** ลากศพอยู่ */ drag: number; /** หนาวสั่นหรือป่วย 0–1 */ chill: number;
}
export function posePlayer(p: Pose, a: PAnim): void {
  p.e.fill(0); p.r.fill(0); const e = p.e, r = p.r, t = a.time;
  if (a.dead > 0) { layDown(p, a.dead, a.seed); return; }
  if (a.sleep > 0) { r[1] = -1.5; r[0] = -.78; e[3 * 3 + 2] = .25; e[6 * 3 + 2] = -.25; e[9 * 3] = -.15; e[10 * 3] = .3; e[3] = Math.sin(t * 1.4) * .015; return; }
  if (a.act === ACT3.lie) { poseGear(p, a); return; }
  if (a.down > 0) { // ล้มรอเพื่อนช่วย
    r[0] = -.7; r[1] = 1.35; const c = a.speed > .05 ? Math.sin(a.ph * 2) : Math.sin(t * 1.5) * .12; e[6] = -1.0; e[9] = -2.7 + c * .5; e[12] = -.7 - c * .3; e[18] = -2.7 - c * .5; e[21] = -.7 + c * .3; e[27] = .1 - c * .2; e[30] = .4; e[36] = .1 + c * .2; e[39] = .3; e[4] = c * .15; return;
  }
  const v = a.speed, run = clamp((v - 2.6) / 1.6, 0, 1), mv = clamp(v / 1.1, 0, 1), s = Math.sin(a.ph), c = Math.cos(a.ph), sg = a.back ? -1 : 1;
  // ยืนหายใจ
  const br = Math.sin(t * 1.9 + a.seed); e[3] = .03 + br * .015; e[9] = .04; e[18] = .04; e[11] = .07; e[20] = -.07; e[12] = -.22 - br * .02; e[21] = -.22 - br * .02; e[6] = -.02; e[7] = Math.sin(t * .7 + a.seed) * .07;
  // เดิน/วิ่ง
  const A = lerp(.52, .95, run) * mv, K = lerp(.75, 1.75, run) * mv;
  e[27] += -s * A * sg - run * .12; e[36] += s * A * sg - run * .12; e[30] += K * Math.max(0, c * sg) + .06 + run * .2; e[39] += K * Math.max(0, -c * sg) + .06 + run * .2; e[33] = s * .3 * mv; e[42] = -s * .3 * mv;
  e[9] += s * lerp(.42, .85, run) * mv; e[18] += -s * lerp(.42, .85, run) * mv; e[12] -= mv * lerp(.15, 1.25, run); e[21] -= mv * lerp(.15, 1.25, run);
  e[4] += s * .13 * mv; e[1] -= s * .07 * mv; e[3] += run * .26 * sg; e[6] -= run * .12; r[0] += (Math.abs(c) - .6) * lerp(.035, .06, run) * mv; e[2] = c * .03 * mv; e[5] = -c * .04 * mv;
  if (a.strafe) { e[29] += a.strafe * .12 * Math.sin(a.ph); e[38] -= a.strafe * .12 * Math.sin(a.ph); }
  if (a.sneak > 0) { const k = a.sneak; r[0] -= .27 * k; e[27] -= .95 * k; e[36] -= .55 * k; e[30] += 1.35 * k; e[39] += 1.25 * k; e[33] -= .35 * k; e[42] -= .6 * k; e[3] += .5 * k; e[6] -= .45 * k; e[9] -= .3 * k; e[18] -= .3 * k; e[12] -= .5 * k; e[21] -= .5 * k; }
  if (a.limp) { r[2] += Math.max(0, s) * .1 * a.limp * mv; r[0] -= Math.max(0, s) * .05 * a.limp * mv; }
  // ท่าถือของ
  if (a.seat > 3) { poseRide(p, a); return; }
  if (a.seat > 0) {
    if (a.seat === 2) { r[0] = -.12; e[27] = -1.15; e[36] = -1.15; e[29] = .2; e[38] = -.2; e[30] = 1.25; e[39] = 1.25; e[3] = .3; e[6] = -.25; e[9] = -.42; e[18] = -.42; e[12] = -1.25; e[21] = -1.25; e[11] = .28; e[20] = -.28; }
    else { r[0] = -.42; e[27] = -1.45; e[36] = -1.45; e[30] = 1.35; e[39] = 1.35; e[3] = -.05; e[9] = -.5; e[18] = -.5; e[12] = -.6; e[21] = -.6; if (a.seat === 3) { e[9] = -.55; e[18] = -.55; e[12] = -1.5; e[21] = -1.5; e[11] = .16; e[20] = -.16; } }
    return;
  }
  if (a.drag > 0) { const k = Math.sin(a.ph * 2) * .05 * mv; e[3] = .72 + k; e[6] = -.42; e[9] = -1.02 - k; e[18] = -1.02 - k; e[11] = -.1; e[20] = .1; e[12] = -.16; e[21] = -.16; e[27] -= .42; e[36] -= .3; e[30] += .62; e[39] += .55; r[0] -= .13; return; }
  if (a.chill > 0) { const q = Math.sin(t * 41 + a.seed) * .014 * a.chill, h = a.hold || a.act || v > 2.6 || a.aim > .1 ? 0 : a.chill; e[3] += .1 * a.chill + q; e[6] += .1 * a.chill; e[7] += q * 2; if (h) { e[9] = lerp(e[9], -.72, h); e[11] = lerp(e[11], -.4, h); e[12] = lerp(e[12], -1.85, h) + q * 3; e[18] = lerp(e[18], -.62, h); e[20] = lerp(e[20], .42, h); e[21] = lerp(e[21], -1.95, h) - q * 3; } }
  const ho = a.hold, am = a.aim;
  if (ho === 1 || ho === 5) { e[18] = lerp(e[18] * .5 - .25, -.75, am); e[21] = lerp(-.55 - run * .7, -1.25, am); e[20] = -.12; if (ho === 5) { e[18] = lerp(-.55, -1.2, am); e[21] = lerp(-.95, -.35, am); } if (am) { e[9] = lerp(e[9], -.6, am); e[12] = lerp(e[12], -1.3, am); e[4] += -.15 * am; } }
  else if (ho === 2) { const k = Math.max(.35, am); e[18] = lerp(e[18] * .4 - .35, -.75, am); e[21] = lerp(-.95, -1.15, am); e[20] = lerp(-.05, .12, k); e[9] = lerp(e[9] * .4 - .5, -.85, am); e[11] = lerp(-.25, -.42, k); e[12] = lerp(-1.0, -.95, am); e[4] += lerp(-.1, -.3, am); }
  else if (ho === 3) { e[18] = lerp(e[18] * .5 - .3, -1.42, am); e[21] = lerp(-.7, -.12, am); e[20] = lerp(-.08, .28, am); e[9] = lerp(e[9], -1.35, am); e[11] = lerp(e[11], -.36, am); e[12] = lerp(e[12], -.3, am); }
  else if (ho === 4) { e[18] = lerp(-.45, -.95, am); e[20] = lerp(-.05, -.28, am); e[21] = lerp(-1.05, -1.2, am); e[22] = lerp(0, .25, am); e[9] = lerp(-.75, -1.32, am); e[11] = lerp(-.4, -.42, am); e[12] = lerp(-.75, -.38, am); e[4] += lerp(-.1, -.35, am); e[7] += .35 * am; e[8] = -.12 * am; }
  if (a.recoil > 0) { const k = a.recoil; e[18] -= .28 * k; e[9] -= .2 * k; e[3] -= .12 * k; e[21] -= .2 * k; r[4] -= .03 * k; }
  if (a.act > 22 && a.act < 30) { poseMove(p, a); return; }
  if (a.act >= 48) { poseGear(p, a); return; }
  // การกระทำ
  const held = a.act >= ACT.wai + HOLD, q = held ? .5 : a.at, up = v > .4 ? UP : undefined;
  switch (held ? a.act - HOLD : a.act) {
    case ACT.swing: play(p, T1.swing, q, env(q), up); break; case ACT.swing2: play(p, T1.swing2, q, env(q), up); break; case ACT.stab: play(p, T1.stab, q, env(q), up); break;
    case ACT.shove: play(p, T1.shove, q, env(q), up); break; case ACT.stomp: play(p, T1.stomp, q, env(q)); break; case ACT.throw: play(p, T1.throw, q, env(q), up); break; case ACT.punch: play(p, T1.punch, q, env(q), up); break;
    case ACT.climb: play(p, T1.climb, q); break; case ACT.hit: play(p, T1.hit, q, 1, up); break; case ACT.muay: play(p, T1.muay, q, env(q)); break; case ACT.puke: play(p, T1.puke, q, env(q)); break; case ACT.cough: play(p, T1.cough, q, env(q), up); break;
    case ACT.reload: { const w = Math.min(1, q * 6, (1 - q) * 6), k = Math.sin(q * 14); e[18] = lerp(e[18], -.75, w); e[21] = lerp(e[21], -1.25, w); e[9] = lerp(e[9], -.7 + k * .25, w); e[11] = lerp(e[11], -.45, w); e[12] = lerp(e[12], -1.35 + k * .3, w); e[6] = lerp(e[6], .35, w); break; }
    case ACT.search: case ACT.heal: { const k = Math.sin(t * 7), l = Math.sin(t * 5.3 + 1); e[9] = -.85 + k * .16; e[18] = -.85 - l * .16; e[12] = -.8 + l * .2; e[21] = -.8 - k * .2; e[11] = -.1; e[20] = .1; e[3] += .28; e[6] = .25; break; }
    case ACT.craft: { const k = Math.max(0, Math.sin(t * 9)); e[18] = -.8 - k * .9; e[21] = -1.3 - k * .4; e[9] = -.9; e[12] = -.8; e[11] = -.25; e[3] += .25; e[6] = .3; break; }
    case ACT.saw: { const k = Math.sin(t * 9); e[18] = -.7 + k * .3; e[21] = -1.0 - k * .45; e[9] = -.9; e[12] = -.6; e[3] += .4; e[6] = .25; break; }
    case ACT.dig: { const k = Math.sin(t * 5); e[18] = -.9 + k * .35; e[21] = -.6; e[9] = -.7 + k * .35; e[11] = -.3; e[12] = -.5; e[3] += .5 + k * .18; e[27] -= .35; e[30] += .5; r[0] -= .08; e[6] = .1; break; }
    case ACT.eat: { const k = Math.max(0, Math.sin(t * 5)); e[18] = -1.0 - k * .55; e[21] = -1.55 - k * .55; e[20] = .25; e[9] = -.7; e[12] = -1.3; e[11] = -.25; e[6] = .12; break; }
    case ACT.drink: { const k = clamp(q * 5, 0, 1) * clamp((1 - q) * 5, 0, 1); e[18] = lerp(e[18], -1.75, k); e[21] = lerp(e[21], -1.75, k); e[20] = .3 * k; e[6] = -.35 * k; break; }
    case ACT.fish: { e[18] = -.9 + Math.sin(t * 1.5) * .05; e[21] = -.9; e[9] = -.8; e[11] = -.4; e[12] = -1.0; break; }
    case ACT.revive: { const k = Math.sin(t * 8); r[0] = -.52; e[27] = -1.6; e[30] = 2.0; e[36] = .15; e[39] = 1.7; e[3] = .55; e[9] = -.8 + k * .15; e[18] = -.8 + k * .15; e[12] = -.35; e[21] = -.35; e[11] = -.12; e[20] = .12; e[6] = .3; break; }
    case ACT.wai: { const w = Math.min(1, q * 5, (1 - q) * 5); e[9] = lerp(e[9], -.85, w); e[18] = lerp(e[18], -.85, w); e[10] = -.0; e[11] = lerp(e[11], -.52, w); e[20] = lerp(e[20], .52, w); e[12] = lerp(e[12], -1.95, w); e[21] = lerp(e[21], -1.95, w); e[3] += .3 * w * Math.sin(Math.min(1, q * 2) * Math.PI / 2); e[6] += .35 * w; break; }
    case ACT.wave: { const w = Math.min(1, q * 6, (1 - q) * 6); e[18] = lerp(e[18], -2.7, w); e[20] = lerp(e[20], -.35 + Math.sin(t * 11) * .28, w); e[21] = lerp(e[21], -.35, w); break; }
    case ACT.point: { const w = Math.min(1, q * 7, (1 - q) * 5); e[18] = lerp(e[18], -1.52, w); e[21] = lerp(e[21], -.05, w); e[4] += .15 * w; break; }
    case ACT.dance: { const k = Math.sin(t * 6), l = Math.sin(t * 3); e[9] = -1.15; e[11] = .9 + k * .25; e[12] = -1.5 - k * .3; e[18] = -1.15; e[20] = -.9 + k * .25; e[21] = -1.5 + k * .3; e[5] = l * .18; e[2] = -l * .14; e[1] = l * .25; r[0] -= .05 + Math.abs(k) * .05; e[27] -= .25 + k * .2; e[36] -= .25 - k * .2; e[30] += .4 + k * .25; e[39] += .4 - k * .25; e[8] = l * .15; break; }
    case ACT.sit: { r[0] = -.72; e[27] = -1.55; e[36] = -1.55; e[28] = .55; e[37] = -.55; e[30] = 2.1; e[39] = 2.1; e[29] = .55; e[38] = -.55; e[3] = .1; e[9] = -.55; e[18] = -.55; e[12] = -.7; e[21] = -.7; break; }
    case ACT.clap: { const k = Math.abs(Math.sin(t * 9)); e[9] = -1.05; e[18] = -1.05; e[11] = -.12 - .3 * k; e[20] = .12 + .3 * k; e[12] = -1.1; e[21] = -1.1; break; }
    case ACT.ram: { const l = t * 1.6; e[9] = -1.2; e[11] = .75 + Math.sin(l) * .4; e[12] = -1.35 - Math.cos(l) * .4; e[15] = -1.0; e[18] = -1.2; e[20] = -.75 + Math.sin(l) * .4; e[21] = -1.35 + Math.cos(l) * .4; e[24] = -1.0; r[0] = -.12; e[27] = -.45; e[30] = .75; e[36] = -.15 + Math.sin(l) * .2; e[39] = .55; e[5] = Math.sin(l) * .12; e[1] = Math.sin(l * .5) * .5; break; }
  }
}
const env = (q: number): number => Math.min(1, q * 9, (1 - q) * 6);

function layDown(p: Pose, k: number, seed: number): void {
  const { e, r } = p, s = Math.sin(seed * 3.7), f = seed % 1 > .5 ? 1 : -1, w = k * k * (3 - 2 * k);
  r[1] = 1.5 * f * w; r[0] = -.83 * w + Math.sin(k * 3.14) * .1; r[2] = s * .14 * w; e[11] = (.35 + s * .5) * w; e[20] = (-.7 + s * .4) * w; e[9] = (f > 0 ? -2.2 * Math.abs(s) : -.3) * w; e[18] = (f > 0 ? -.4 : .3) * w; e[12] = -.7 * w; e[21] = (-.3 - Math.abs(s) * .8) * w; e[27] = -.25 * s * w; e[29] = .22 * w; e[36] = .3 * s * w; e[38] = -.16 * w; e[30] = .5 * Math.abs(s) * w; e[39] = .25 * w; e[7] = s * .9 * w; e[4] = s * .2 * w;
}

// ───────── ท่าซอมบี้ ─────────
export const ZA = { idle: 0, walk: 1, run: 2, attack: 3, stagger: 4, down: 5, getup: 6, bash: 7, crawl: 8, climb: 9, eat: 10, dead: 11, sit: 12 } as const;
export interface ZAnim { st: number; t: number; /** เวลาในสถานะ */ speed: number; ph: number; time: number; seed: number; /** ขาหัก */ low?: boolean }
export function poseZombie(p: Pose, a: ZAnim): void {
  p.e.fill(0); p.r.fill(0); const { e, r } = p, sd = a.seed, h1 = Math.sin(sd * 12.9), h2 = Math.sin(sd * 7.3 + 2), h3 = Math.sin(sd * 5.1 + 4), t = a.time;
  if (a.st === ZA.dead) { layDown(p, clamp(a.t / .55, 0, 1), sd); return; }
  if (a.st === ZA.down) { const k = clamp(a.t / .4, 0, 1); layDown(p, k, sd); const w = Math.sin(t * 6 + sd) * .12; e[18] += w; e[27] += w; e[7] += w; return; }
  if (a.st === ZA.getup) { const k = 1 - clamp(a.t / 1.0, 0, 1); layDown(p, k, sd); e[27] -= .9 * Math.sin(k * 3.14); e[30] += 1.3 * Math.sin(k * 3.14); e[9] -= .8 * Math.sin(k * 3.14); return; }
  if (a.low) { poseLame(p, a); return; }
  // ท่าพื้นฐาน: หลังค่อม หัวเอียง
  e[3] = .22 + .14 * h1; e[5] = .12 * h2; e[6] = -.1 + .2 * h3; e[8] = .32 * h1; e[7] = .22 * h2 + Math.sin(t * .8 + sd * 9) * .12; e[45] = .3;
  const sway = Math.sin(t * 1.1 + sd * 20); e[5] += sway * .05; r[2] = sway * .025; e[9] = -.15 + .2 * h2; e[18] = -.15 - .2 * h3; e[12] = -.35 - .25 * Math.abs(h1); e[21] = -.35 - .25 * Math.abs(h3); e[11] = .1; e[20] = -.1;
  if (a.st === ZA.crawl) { const s = Math.sin(a.ph * 1.6); r[0] = -.74; r[1] = 1.38; e[6] = -1.05; e[9] = -2.6 + s * .55; e[12] = -.6 - s * .4; e[18] = -2.6 - s * .55; e[21] = -.6 + s * .4; e[27] = .05 + .1 * h1; e[36] = .05 - .1 * h2; e[30] = .15; e[4] = s * .22; return; }
  if (a.st === ZA.eat) { const s = Math.sin(t * 5 + sd * 9); r[0] = -.6; e[27] = -1.3; e[30] = 2.3; e[36] = -1.1; e[39] = 2.3; e[29] = .25; e[38] = -.25; e[3] = .95 + s * .06; e[6] = .3 + s * .12; e[9] = -.9 + s * .2; e[18] = -.9 - s * .2; e[12] = -1.3; e[21] = -1.3; return; }
  if (a.st === ZA.sit) { r[0] = -.74; e[27] = -1.45; e[36] = -1.5; e[30] = .4; e[39] = .1; e[29] = .2; e[38] = -.2; e[3] = .4; e[6] = .5; e[9] = -.1; e[18] = .1; e[12] = -.2; e[21] = -.2; return; }
  const v = a.speed, mv = clamp(v / .5, 0, 1), run = clamp((v - 1.8) / 1.4, 0, 1), s = Math.sin(a.ph), c = Math.cos(a.ph), limp = .35 + .65 * Math.abs(h1), side = h2 > 0 ? 1 : -1;
  const AL = lerp(.38, .85, run) * mv * (side > 0 ? 1 : lerp(limp, 1, run)), AR = lerp(.38, .85, run) * mv * (side > 0 ? lerp(limp, 1, run) : 1), K = lerp(.45, 1.5, run) * mv;
  e[27] += -s * AL; e[36] += s * AR; e[30] += .12 + K * Math.max(0, c) * (side > 0 ? 1 : limp); e[39] += .12 + K * Math.max(0, -c) * (side > 0 ? limp : 1); e[33] = s * .2 * mv; e[42] = -s * .2 * mv;
  r[2] += s * .07 * mv * (1 - run) * (1 + limp); r[0] += (Math.abs(c) - .7) * .05 * mv; e[4] = s * .16 * mv; e[3] += run * .28;
  // แขนยื่นเมื่อไล่ล่า
  const reach = a.st === ZA.walk || a.st === ZA.run ? clamp((v - .55) / .5, 0, 1) : 0, up = .55 + .45 * Math.abs(h3);
  if (reach) { e[9] = lerp(e[9], -1.35 * up + s * .1, reach * (h1 > -.5 ? 1 : .25)); e[18] = lerp(e[18], -1.35 * (1.5 - up) - s * .1, reach * (h1 < .5 ? 1 : .3)); e[12] = lerp(e[12], -.35, reach); e[21] = lerp(e[21], -.3, reach); }
  if (run) { e[9] = lerp(e[9], s * .7 - .3, run * .7); e[18] = lerp(e[18], -s * .7 - .3, run * .7); }
  if (a.st === ZA.attack) { const q = clamp(a.t / .9, 0, 1), k = Math.sin(q * Math.PI), l = Math.sin(clamp((q - .25) / .4, 0, 1) * Math.PI); e[9] = lerp(e[9], -1.6, k); e[18] = lerp(e[18], -1.6, k); e[11] = .25 * k; e[20] = -.25 * k; e[12] = lerp(e[12], -.25 - .7 * l, k); e[21] = lerp(e[21], -.25 - .7 * l, k); e[3] += .3 * k + .3 * l; e[6] -= .35 * k - .5 * l; e[27] -= .35 * l; r[4] = .14 * l; }
  else if (a.st === ZA.stagger) { const q = clamp(a.t / .45, 0, 1), k = Math.sin(Math.min(1, q * 1.6) * Math.PI); e[3] -= .65 * k; e[4] += .5 * k * side; e[6] -= .45 * k; e[11] += .8 * k; e[20] -= .8 * k; e[27] += .3 * k; r[4] = -.1 * k; r[2] += .1 * k * side; }
  else if (a.st === ZA.bash) { const k = Math.sin(t * 5.2 + sd * 9), l = Math.sin(t * 5.2 + sd * 9 + 2.4); e[9] = -1.9 - k * .55; e[18] = -1.9 - l * .55; e[12] = -.7 + k * .3; e[21] = -.7 + l * .3; e[3] += .12 + k * .1; e[6] -= .1; }
  else if (a.st === ZA.climb) { const q = clamp(a.t / 1.6, 0, 1); play(p, T1.climb, q, 1); }
  else if (a.st === ZT.hold) poseGrip(p, a);
}

/** โครงกระดูกคนหนึ่งแบบ: โมเดลปั้นในท่ากางแขน แต่ท่าทางทั้งหมดคิดจากท่ายืนตรงแขนแนบตัว q จึงหมุนจากท่าปั้นมาเป็นท่ายืน */
export interface Rig { par: Int8Array; /** ระยะจากข้อแม่ในท่ายืน */ off: Float32Array; q: Float32Array; o: Float32Array; /** สัดส่วนความสูงสะโพกเทียบกับท่ามาตรฐาน */ k: number }
/** ทิศของแขนขาในท่ายืน (ซ้าย = +x) */
const DOWN: Record<number, [number, number, number]> = { [B.armL]: [.20, -.98, -.02], [B.foreL]: [.07, -.99, .10], [B.thighL]: [.02, -1, .012], [B.shinL]: [.015, -1, -.03] };
export function humanRig(bones: Bone[]): Rig {
  const n = 16, par = new Int8Array(n), off = new Float32Array(n * 3), q = new Float32Array(n * 9), o = new Float32Array(n * 3); bones.forEach((b, i) => { par[i] = b.p; o.set(b.o, i * 3); });
  const child: Record<number, number> = { [B.armL]: B.foreL, [B.foreL]: B.handL, [B.armR]: B.foreR, [B.foreR]: B.handR, [B.thighL]: B.shinL, [B.shinL]: B.footL, [B.thighR]: B.shinR, [B.shinR]: B.footR };
  for (let i = 0; i < n; i++) {
    const c = child[i], m = q.subarray(i * 9, i * 9 + 9); m[0] = m[4] = m[8] = 1;
    if (c !== undefined) { // หมุนสั้นที่สุดจากแนวกระดูกตอนปั้นไปแนวตอนยืน
      const right = i === B.armR || i === B.foreR || i === B.thighR || i === B.shinR, t = DOWN[right ? i - (i < 9 ? 3 : 3) : i]; let ax = o[c * 3] - o[i * 3], ay = o[c * 3 + 1] - o[i * 3 + 1], az = o[c * 3 + 2] - o[i * 3 + 2], bx = t[0] * (right ? -1 : 1), by = t[1], bz = t[2]; const la = Math.hypot(ax, ay, az), lb = Math.hypot(bx, by, bz); ax /= la; ay /= la; az /= la; bx /= lb; by /= lb; bz /= lb;
      const vx = ay * bz - az * by, vy = az * bx - ax * bz, vz = ax * by - ay * bx, d = ax * bx + ay * by + az * bz, h = 1 / (1 + d); m[0] = d + h * vx * vx; m[1] = h * vx * vy - vz; m[2] = h * vx * vz + vy; m[3] = h * vx * vy + vz; m[4] = d + h * vy * vy; m[5] = h * vy * vz - vx; m[6] = h * vx * vz - vy; m[7] = h * vy * vz + vx; m[8] = d + h * vz * vz;
    } else if (i === B.handL || i === B.handR) m.set(q.subarray((i - 1) * 9, i * 9));
  }
  for (let i = 1; i < n; i++) { const p = par[i], d = [0, 1, 2].map(k => o[i * 3 + k] - o[p * 3 + k]), m = q.subarray(p * 9, p * 9 + 9); for (let k = 0; k < 3; k++) off[i * 3 + k] = m[k * 3] * d[0] + m[k * 3 + 1] * d[1] + m[k * 3 + 2] * d[2]; }
  return { par, off, q, o, k: o[1] / .93 };
}

/** คำนวณเมทริกซ์กระดูกลงใน out (3 แถว x 4 ต่อกระดูก) */
const W = new Float32Array(16 * 12);
export function solve(p: Pose, rig: Rig, x: number, y: number, z: number, a: number, sc: number, fat: number, out: Float32Array, o: number): void {
  const { e, r } = p, { par: PA, off, q: QB, o: J, k: hk } = rig;
  // ราก: เลื่อน + หมุนตัว + เอียงรอบสะโพก
  const ca = Math.cos(a + r[3]), sa = Math.sin(a + r[3]), cp = Math.cos(r[1]), sp = Math.sin(r[1]), cr = Math.cos(r[2]), sr = Math.sin(r[2]);
  // R = Ry * Rx * Rz
  const R0 = ca * cr + sa * sp * sr, R1 = -ca * sr + sa * sp * cr, R2 = sa * cp, R3 = cp * sr, R4 = cp * cr, R5 = -sp, R6 = -sa * cr + ca * sp * sr, R7 = sa * sr + ca * sp * cr, R8 = ca * cp;
  for (let b = 0; b < 16; b++) {
    const ex = e[b * 3], ey = e[b * 3 + 1], ez = e[b * 3 + 2], w = b * 12, cx = Math.cos(ex), sx = Math.sin(ex), cy = Math.cos(ey), sy = Math.sin(ey), cz = Math.cos(ez), sz = Math.sin(ez);
    const m0 = cy * cz + sy * sx * sz, m1 = -cy * sz + sy * sx * cz, m2 = sy * cx, m3 = cx * sz, m4 = cx * cz, m5 = -sx, m6 = -sy * cz + cy * sx * sz, m7 = sy * sz + cy * sx * cz, m8 = cy * cx;
    let a0, a1, a2, a3, a4, a5, a6, a7, a8, tx, ty, tz; const par = PA[b];
    if (par < 0) { a0 = R0 * sc; a1 = R1 * sc; a2 = R2 * sc; a3 = R3 * sc; a4 = R4 * sc; a5 = R5 * sc; a6 = R6 * sc; a7 = R7 * sc; a8 = R8 * sc; tx = x + (sa * r[4] + ca * r[5]) * sc; ty = y + (J[1] + r[0] * hk) * sc; tz = z + (ca * r[4] - sa * r[5]) * sc; }
    else { const q = par * 12, dx = off[b * 3], dy = off[b * 3 + 1], dz = off[b * 3 + 2]; a0 = W[q]; a1 = W[q + 1]; a2 = W[q + 2]; a3 = W[q + 4]; a4 = W[q + 5]; a5 = W[q + 6]; a6 = W[q + 8]; a7 = W[q + 9]; a8 = W[q + 10]; tx = a0 * dx + a1 * dy + a2 * dz + W[q + 3]; ty = a3 * dx + a4 * dy + a5 * dz + W[q + 7]; tz = a6 * dx + a7 * dy + a8 * dz + W[q + 11]; }
    W[w] = a0 * m0 + a1 * m3 + a2 * m6; W[w + 1] = a0 * m1 + a1 * m4 + a2 * m7; W[w + 2] = a0 * m2 + a1 * m5 + a2 * m8; W[w + 3] = tx;
    W[w + 4] = a3 * m0 + a4 * m3 + a5 * m6; W[w + 5] = a3 * m1 + a4 * m4 + a5 * m7; W[w + 6] = a3 * m2 + a4 * m5 + a5 * m8; W[w + 7] = ty;
    W[w + 8] = a6 * m0 + a7 * m3 + a8 * m6; W[w + 9] = a6 * m1 + a7 * m4 + a8 * m7; W[w + 10] = a6 * m2 + a7 * m5 + a8 * m8; W[w + 11] = tz;
  }
  for (let b = 0; b < 16; b++) {
    const w = b * 12, k = o + w, g = b * 9, rx = J[b * 3], ry = J[b * 3 + 1], rz = J[b * 3 + 2], f = b <= 1 || b === 9 || b === 12 ? fat : 1;
    for (let i = 0; i < 12; i += 4) { const u = W[w + i] * f, v = W[w + i + 1], t = W[w + i + 2] * f, a0 = u * QB[g] + v * QB[g + 3] + t * QB[g + 6], a1 = u * QB[g + 1] + v * QB[g + 4] + t * QB[g + 7], a2 = u * QB[g + 2] + v * QB[g + 5] + t * QB[g + 8]; out[k + i] = a0; out[k + i + 1] = a1; out[k + i + 2] = a2; out[k + i + 3] = W[w + i + 3] - a0 * rx - a1 * ry - a2 * rz; }
  }
}
/** เมทริกซ์โลกของกระดูกจาก solve ล่าสุด (คอลัมน์เมเจอร์สำหรับ three.js) */
export function boneWorld(b: number, m: { elements: number[] }): void {
  const w = b * 12, e = m.elements; e[0] = W[w]; e[1] = W[w + 4]; e[2] = W[w + 8]; e[3] = 0; e[4] = W[w + 1]; e[5] = W[w + 5]; e[6] = W[w + 9]; e[7] = 0; e[8] = W[w + 2]; e[9] = W[w + 6]; e[10] = W[w + 10]; e[11] = 0; e[12] = W[w + 3]; e[13] = W[w + 7]; e[14] = W[w + 11]; e[15] = 1;
}
