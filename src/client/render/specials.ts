/** ซอมบี้พิเศษและผีไทย: หน้าตา (โมเดลจาก art/creatures.py, art/ghosts.py) และท่าทางเฉพาะตัว */
import { clamp, lerp } from '../../shared/const';
import { ZKINDS, ZS, ZT, isGhost } from '../../shared/zombies';
import type { Look } from './chars';
import { poseZombie, type Pose, type ZAnim } from './pose';
import { poseGrip, poseGripLeg } from './pose2';
import { B } from './skin';

/** ภาพผิวลงสีมาครบแล้ว จึงย้อมด้วยสีกลางที่ให้ผลเท่ากับไม่ย้อม */
const PLAIN = 0xf1f1f1;
const SCALE: Record<number, number> = { [ZS.brute]: 1.16, [ZS.screamer]: 1.02, [ZS.crawler]: 1, [ZS.krasue]: 1.08, [ZS.pret]: 1 };
export const isSpecial = (kind: number): boolean => kind >= ZS.brute && kind !== ZS.soldier;
export const specialLook = (kind: number, seed: number): Look => ({ m: ZKINDS[kind].id, parts: ['body'], pal: Array<number>(8).fill(PLAIN), pat: Array<number>(8).fill(0), hat: false, scale: (SCALE[kind] ?? 1) * (!isGhost(kind) ? .97 + (seed % 7) * .01 : 1), fat: 1 });
/** หัวใจกระสือเต้นเป็นจังหวะ ใช้ทั้งขยายอวัยวะและแสง */
export const beat = (t: number): number => { const q = (t * 1.15) % 1; return Math.exp(-(((q - .1) / .07) ** 2)) + .6 * Math.exp(-(((q - .32) / .08) ** 2)); };

const E = { hi: B.hips * 3, ch: B.chest * 3, he: B.head * 3, al: B.armL * 3, fl: B.foreL * 3, hl: B.handL * 3, ar: B.armR * 3, fr: B.foreR * 3, hr: B.handR * 3, tl: B.thighL * 3, sl: B.shinL * 3, ol: B.footL * 3, tr: B.thighR * 3, sr: B.shinR * 3, or: B.footR * 3, jw: B.jaw * 3 };
/** 0-1-0 ตามช่วง a ขึ้น b ค้าง c ลง */
const hump = (t: number, a: number, b: number, c: number): number => clamp(t / a, 0, 1) * (1 - clamp((t - a - b) / c, 0, 1));
const ease = (k: number): number => k * k * (3 - 2 * k);

export function poseSpecial(p: Pose, kind: number, a: ZAnim): void {
  if (kind === ZS.krasue) return krasue(p, a); if (kind === ZS.pret) return pret(p, a);
  if (a.low && kind !== ZS.crawler) return poseZombie(p, a); if (a.st === ZT.hold) { if (kind === ZS.crawler) { crawler(p, a); return poseGripLeg(p, a); } poseZombie(p, a); if (kind === ZS.brute) { brute(p, a); poseGrip(p, a); } return; }
  if (kind === ZS.crawler && a.st !== ZT.dead && a.st !== ZT.down && a.st !== ZT.getup && a.st !== ZT.climb) return crawler(p, a);
  poseZombie(p, a.st === ZT.scream || (kind === ZS.brute && a.st === ZT.attack) ? { ...a, st: ZT.idle } : a); if (kind === ZS.brute) brute(p, a); else if (kind === ZS.screamer) screamer(p, a); else p.r[0] *= .97;
}

// ───────── ตัวใหญ่: เดินโยกหนัก ๆ ทุบสองมือจากเหนือหัว ─────────
function brute(p: Pose, a: ZAnim): void {
  const { e, r } = p; if (a.st === ZT.dead || a.st === ZT.down || a.st === ZT.getup) { r[0] *= .84; e[E.al + 2] += .2; e[E.ar + 2] -= .25; return; }
  const mv = clamp(a.speed / .5, 0, 1), s = Math.sin(a.ph), br = Math.sin(a.time * 1.6 + a.seed) * .03; e[E.al + 2] += .34; e[E.ar + 2] -= .44; e[E.ch] = .20 + br; e[E.he] = -.12 - br; e[E.he + 2] *= .4; r[2] += s * .075 * mv; e[E.ch + 2] -= s * .06 * mv; e[E.tl + 2] += .06; e[E.tr + 2] -= .06; e[E.fr] -= .25;
  if (a.st === ZT.attack) {
    const up = ease(clamp(a.t / .26, 0, 1)), hit = ease(clamp((a.t - .28) / .14, 0, 1)), back = ease(clamp((a.t - .62) / .5, 0, 1)), k = up * (1 - back), arm = lerp(-2.75, -.75, hit);
    e[E.al] = lerp(e[E.al], arm, k); e[E.ar] = lerp(e[E.ar], arm - .1, k); e[E.fl] = lerp(e[E.fl], lerp(-.9, -.25, hit), k); e[E.fr] = lerp(e[E.fr], lerp(-1.0, -.2, hit), k); e[E.al + 2] = lerp(e[E.al + 2], .12, k); e[E.ar + 2] = lerp(e[E.ar + 2], -.12, k); e[E.ch] += lerp(-.32, .62, hit) * k; e[E.he] += lerp(.05, -.35, hit) * k; r[4] += .20 * hit * k; r[0] -= .08 * hit * k; e[E.tl] -= .4 * hit * k; e[E.sl] += .4 * hit * k; e[E.jw] = .3 + .25 * k;
  }
}

// ───────── ตัวกรีดร้อง: แขนหงิก หัวกระตุก กรีดร้องแอ่นหลังอ้าปากสุด ─────────
function screamer(p: Pose, a: ZAnim): void {
  const { e, r } = p; if (a.st === ZT.dead || a.st === ZT.down) { e[E.jw] = -.1; return; } const t = a.time, tw = Math.max(0, Math.sin(t * 1.3 + a.seed * 5) - .86) * 5; e[E.jw] = -.34 + .1 * Math.sin(t * 2.1); e[E.he + 2] += tw * .5 * Math.sin(t * 31); e[E.he] += .12;
  if (a.st === ZT.idle || a.st === ZT.walk || a.st === ZT.run) { e[E.fl] -= .75; e[E.fr] -= .6; e[E.al + 2] += .1; e[E.ar + 2] -= .1; }
  if (a.st === ZT.scream) {
    const k = ease(hump(a.t, .28, 1.35, .45)), sh = Math.sin(t * 47) * .035 * k; e[E.ch] = lerp(e[E.ch], -.42, k) + sh; e[E.he] = lerp(e[E.he], -.62, k); e[E.he + 1] = sh * 2; e[E.he + 2] *= 1 - k; e[E.al] = lerp(e[E.al], .55, k); e[E.ar] = lerp(e[E.ar], .55, k); e[E.al + 2] = lerp(e[E.al + 2], .75, k) + sh; e[E.ar + 2] = lerp(e[E.ar + 2], -.75, k) + sh; e[E.fl] = lerp(e[E.fl], -.35, k); e[E.fr] = lerp(e[E.fr], -.35, k); e[E.jw] = lerp(e[E.jw], .34, k); e[E.tl] -= .18 * k; e[E.sl] += .3 * k; e[E.tr] += .12 * k; r[0] -= .03 * k; r[4] -= .05 * k;
  }
}

// ───────── ตัวคลาน: วิ่งสี่ขาตัวต่ำ ศอกกางเหมือนแมงมุม ─────────
function crawler(p: Pose, a: ZAnim): void {
  p.e.fill(0); p.r.fill(0); const { e, r } = p, t = a.time, v = a.speed, mv = clamp(v / .6, 0, 1), f = a.ph * 1.35, s = Math.sin(f), c = Math.cos(f), idle = 1 - mv, br = Math.sin(t * 2.3 + a.seed) * .02;
  r[0] = -.52 + Math.abs(c) * .035 * mv + br; r[1] = 1.22; r[2] = s * .07 * mv; e[E.hi + 1] = s * .10 * mv; e[E.ch] = -.10; e[E.ch + 1] = -s * .16 * mv; e[E.he] = -1.02 - .1 * mv; e[E.he + 1] = Math.sin(t * .9 + a.seed * 3) * .35 * idle; e[E.he + 2] = Math.sin(t * .7 + a.seed) * .3 * idle; e[E.jw] = .18 + .12 * Math.sin(t * 3.1);
  // แขน: ต้นแขนกางออก ปลายแขนตั้งลงพื้น ขาหน้าขวาไปพร้อมขาหลังซ้าย
  const L = s, R = -s, up = (q: number): number => Math.max(0, q) * mv; e[E.al] = -1.32 + L * .52 * mv; e[E.ar] = -1.32 + R * .52 * mv; e[E.al + 2] = .62; e[E.ar + 2] = -.62; e[E.fl] = -.42 - up(c) * .75; e[E.fr] = -.42 - up(-c) * .75; e[E.fl + 2] = -.95; e[E.fr + 2] = .95; e[E.hl] = -.55; e[E.hr] = -.55;
  e[E.tl] = -1.78 - R * .42 * mv; e[E.tr] = -1.78 - L * .42 * mv; e[E.tl + 2] = .52; e[E.tr + 2] = -.52; e[E.sl] = 1.62 + up(-c) * .55; e[E.sr] = 1.62 + up(c) * .55; e[E.ol] = -.35; e[E.or] = -.35;
  if (a.st === ZT.attack) { const k = hump(a.t, .22, .22, .4), g = ease(clamp((a.t - .16) / .18, 0, 1)); r[1] = lerp(r[1], .72, k); r[0] += .10 * k; r[4] = .42 * g * k; e[E.al] = lerp(e[E.al], -2.1, k); e[E.ar] = lerp(e[E.ar], -2.1, k); e[E.fl] = lerp(e[E.fl], -.3, k); e[E.fr] = lerp(e[E.fr], -.3, k); e[E.fl + 2] *= 1 - k; e[E.fr + 2] *= 1 - k; e[E.he] = lerp(e[E.he], -.55, k); e[E.jw] = .5 * k; }
  else if (a.st === ZT.stagger) { const k = hump(a.t, .1, .1, .3); r[2] += .4 * k; r[0] -= .08 * k; e[E.he + 2] += .6 * k; }
  else if (a.st === ZT.bash) { const k = Math.sin(t * 6 + a.seed), l = Math.sin(t * 6 + a.seed + 2.3); r[1] = .85; e[E.al] = -2 - k * .5; e[E.ar] = -2 - l * .5; e[E.fl + 2] = e[E.fr + 2] = 0; }
  else if (a.st === ZT.eat) { const k = Math.sin(t * 5 + a.seed); e[E.he] = -.35 + k * .12; e[E.fl] -= .3; e[E.fr] -= .3; }
}

// ───────── กระสือ: ลอยขึ้นลง ผมกับไส้พลิ้วตามแรงลม ─────────
function krasue(p: Pose, a: ZAnim): void {
  p.e.fill(0); p.r.fill(0); const { e, r } = p, t = a.time, mv = clamp(a.speed / 2.4, 0, 1.4), w = (k: number, q = 0): number => Math.sin(t * k + q + a.seed);
  r[0] = .02 + w(1.5) * .075; r[1] = .08 + .30 * mv; r[2] = w(1.1, 1) * .05; r[5] = w(.8, 2) * .06; r[3] = w(.7, 1) * .08; e[E.ch] = -.10 * mv; e[E.he] = -.10 - .26 * mv + w(1.3, 2) * .05; e[E.he + 1] = w(.6) * .20 * (1 - mv * .6); e[E.he + 2] = w(.9, 3) * .10; e[E.jw] = .02 + .12 * Math.max(0, w(2.2));
  for (const [b, s, q] of [[B.armL, 1, 0], [B.armR, -1, 1.3]] as const) { const i = b * 3; e[i] = .10 + .42 * mv + w(1.9, q) * .09; e[i + 2] = s * (.05 + .08 * mv) + w(1.4, q + 2) * .06; e[i + 3] = .06 + .28 * mv + w(1.9, q - .8) * .14; e[i + 5] = w(1.7, q + 1) * .10; e[i + 6] = .05 + .2 * mv + w(1.9, q - 1.6) * .20; e[i + 8] = w(1.7, q + .2) * .16; }
  for (const [b, s, q] of [[B.thighL, 1, .5], [B.thighR, -1, 2]] as const) { const i = b * 3; e[i] = .04 + .34 * mv + w(2.1, q) * .08; e[i + 2] = s * .05 + w(1.6, q + 1) * .09; e[i + 3] = .05 + .30 * mv + w(2.1, q - .9) * .15; e[i + 5] = w(1.6, q) * .14; e[i + 6] = .08 + .26 * mv + w(2.1, q - 1.8) * .24; e[i + 8] = w(1.6, q - 1) * .20; }
  if (a.st === ZT.attack) { const k = hump(a.t, .16, .12, .4); r[4] = .55 * k; r[1] += .35 * k; r[0] -= .06 * k; e[E.he] -= .30 * k; e[E.jw] = .55 * k; }
}

// ───────── เปรต: ก้าวยาวช้า ๆ แขนห้อยแกว่ง ร้องโหยหวนยื่นมือขอส่วนบุญ ─────────
function pret(p: Pose, a: ZAnim): void {
  p.e.fill(0); p.r.fill(0); const { e, r } = p, t = a.time, mv = clamp(a.speed / 1.0, 0, 1), f = a.ph * .52, s = Math.sin(f), c = Math.cos(f), w = (k: number, q = 0): number => Math.sin(t * k + q + a.seed);
  e[E.ch] = .26 + w(.7) * .03; e[E.ch + 2] = w(.5, 1) * .05; e[E.he] = .02 + w(.8, 2) * .06; e[E.he + 1] = w(.37, 1) * .35 * (1 - mv * .5); e[E.he + 2] = w(.45, 3) * .22; r[2] = w(.5) * .02 + s * .035 * mv; r[0] = (Math.abs(c) - .8) * .05 * mv - .02;
  e[E.tl] = -s * .44 * mv - .04; e[E.tr] = s * .44 * mv - .04; e[E.sl] = .10 + Math.max(0, c) * .62 * mv; e[E.sr] = .10 + Math.max(0, -c) * .62 * mv; e[E.ol] = s * .2 * mv; e[E.or] = -s * .2 * mv; e[E.ch + 1] = s * .10 * mv;
  e[E.al] = -.16 + s * .22 * mv + w(.6, 1) * .04; e[E.ar] = -.16 - s * .22 * mv + w(.6, 2) * .04; e[E.al + 2] = .06; e[E.ar + 2] = -.06; e[E.fl] = -.22 - .08 * w(.6); e[E.fr] = -.22 - .08 * w(.6, 1); e[E.hl] = -.15; e[E.hr] = -.15;
  if (a.st === ZT.scream) { const k = ease(hump(a.t, .5, 1.3, .6)), sh = Math.sin(t * 39) * .02 * k; e[E.ch] = lerp(e[E.ch], -.12, k); e[E.he] = lerp(e[E.he], -.60, k) + sh; e[E.he + 1] *= 1 - k; e[E.he + 2] = sh * 2; e[E.al] = lerp(e[E.al], -1.55, k); e[E.ar] = lerp(e[E.ar], -1.55, k); e[E.al + 2] = lerp(e[E.al + 2], .30, k); e[E.ar + 2] = lerp(e[E.ar + 2], -.30, k); e[E.fl] = lerp(e[E.fl], -.95, k); e[E.fr] = lerp(e[E.fr], -.95, k); e[E.hl] = lerp(e[E.hl], .5, k); e[E.hr] = lerp(e[E.hr], .5, k); }
  else if (a.st === ZT.attack) { const up = ease(clamp(a.t / .55, 0, 1)), hit = ease(clamp((a.t - .6) / .24, 0, 1)), k = up * (1 - ease(clamp((a.t - 1.2) / .7, 0, 1))); e[E.ar] = lerp(e[E.ar], lerp(-2.7, -.65, hit), k); e[E.ar + 2] = lerp(e[E.ar + 2], lerp(-.5, .25, hit), k); e[E.fr] = lerp(e[E.fr], lerp(-.9, -.12, hit), k); e[E.ch] += lerp(-.15, .75, hit) * k; e[E.ch + 1] += lerp(-.45, .45, hit) * k; e[E.he] -= .35 * hit * k; e[E.tl] -= .55 * hit * k; e[E.sl] += .65 * hit * k; e[E.tr] += .25 * hit * k; r[0] -= .14 * hit * k; r[4] = .35 * hit * k; }
}
