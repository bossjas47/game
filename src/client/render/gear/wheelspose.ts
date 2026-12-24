/** ท่าของกลุ่ม wheels: เรียกหลังท่าเดินพื้นฐาน เขียนทับมุมข้อต่อได้ (ดูลำดับแกนใน pose.ts) */
import { clamp } from '../../../shared/const';
import { ACT3 } from '../../../shared/gear/acts';
import type { PAnim, Pose } from '../pose';

/** ความยาวท่อนแขนและท่อนขา (เมตร) */
const LEG = [.446, .375] as const, ARM = [.27, .245] as const;
/** งอกระดูกสองท่อนให้ปลายไปถึงจุด z = หน้า y = ขึ้น นับจากข้อแรก คืน [ทิศไปจุดนั้น, มุมที่ท่อนบนเบนออก, มุมงอข้อกลาง] */
function bend(z: number, y: number, [A, L]: readonly [number, number]): [number, number, number] { const d = clamp(Math.hypot(z, y), .1, (A + L) * .998); return [Math.atan2(z, -y), Math.acos(clamp((A * A + d * d - L * L) / (2 * A * d), -1, 1)), Math.PI - Math.acos(clamp((A * A + L * L - d * d) / (2 * A * L), -1, 1))]; }
/** ข้อเท้าไปที่จุดนี้ (นับจากสะโพก) เข่าชี้ไปข้างหน้า เท้าขนานพื้น */
function leg(p: Pose, right: boolean, z: number, y: number, toe = 0): void { const i = right ? 36 : 27, [b, u, k] = bend(z, y, LEG); p.e[i] = -(b + u); p.e[i + 3] = k; p.e[i + 6] = b + u - k + toe; }
/** มือไปที่จุดนี้ (นับจากไหล่) ศอกตก lean = ตัวเอนไปข้างหน้าเท่าไร out = กางแขนออก */
function arm(p: Pose, right: boolean, z: number, y: number, lean: number, out: number): void { const i = right ? 18 : 9, [b, u, k] = bend(z, y, ARM); p.e[i] = -(b - u) - lean; p.e[i + 3] = -k; p.e[i + 2] = right ? -out : out; }

/** ขี่จักรยาน (seat 4) และซ้อนท้าย (seat 5) a.ph = มุมขาจาน */
export function poseRide(p: Pose, a: PAnim): void {
  const { e, r } = p; if (a.seat === 5) { r[0] = .07; const L = .1; e[3] = L; e[6] = -.05 + Math.sin(a.time * .9 + a.seed) * .06; e[7] = Math.sin(a.time * .5 + a.seed) * .25; for (const s of [false, true]) { const i = s ? 36 : 27; e[i] = -1.02; e[i + 2] = s ? -.3 : .3; e[i + 3] = 1.0; e[i + 6] = -.05; arm(p, s, .3, -.24, L, -.12); } return; }
  const L = .34; r[0] = .05; r[2] = Math.sin(a.ph) * .025; e[3] = L; e[6] = -L * .75; for (const s of [false, true]) { const t = a.ph + (s ? Math.PI : 0); leg(p, s, .24 + Math.sin(t) * .165 - .07, -.66 + Math.cos(t) * .165 + .1, .12 + Math.sin(t) * .1); e[(s ? 36 : 27) + 2] = s ? -.02 : .02; arm(p, s, .335, -.33, L, .02); }
}
export const WHEELS_POSE: Record<number, (p: Pose, a: PAnim) => void> = {
  /* มือจับด้ามรถเข็น */ [ACT3.push]: (p, a) => { const b = Math.min(1, a.speed / 1.4), L = .16 + .1 * b; p.e[3] = L; p.e[4] = 0; p.e[6] = -L * .6; arm(p, false, .26, -.43, L, .06); arm(p, true, .26, -.43, L, .06); },
  /* หิ้วคานเปลไว้ข้างหลัง */ [ACT3.haul]: (p, a) => { const b = Math.min(1, a.speed / 1.2), L = .1 + .12 * b, k = Math.sin(a.ph * 2) * .03 * b; p.e[3] = L; p.e[4] = 0; p.e[6] = -L * .5; for (const i of [9, 18]) { p.e[i] = .34 - L + k; p.e[i + 3] = -.06; p.e[i + 2] = i === 9 ? .16 : -.16; } },
  /* นอนหงายบนเปล หัวไปทางคนหาม */ [ACT3.lie]: (p, a) => { const { e, r } = p, t = a.time; r[1] = -1.13; r[0] = -.4 + Math.sin(t * 5 + a.seed) * .003; e[3] = Math.sin(t * 1.5) * .02; e[6] = .12; e[7] = Math.sin(t * .4 + a.seed) * .3; e[9] = .02; e[11] = .04; e[12] = -.3; e[18] = .12; e[20] = .1; e[21] = -1.75; e[22] = .55; e[27] = -.1; e[29] = .06; e[30] = .22; e[36] = -.05; e[38] = -.08; e[39] = .12; },
};
