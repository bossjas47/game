/** ท่าของกลุ่ม camp: เรียกหลังท่าเดินพื้นฐาน เขียนทับมุมข้อต่อได้ (ดูลำดับแกนใน pose.ts) */
import { clamp, lerp } from '../../../shared/const';
import { ACT3 } from '../../../shared/gear/acts';
import type { PAnim, Pose } from '../pose';

/** ท่ากบหนึ่งรอบ: [เวลา, แขนยื่นหน้า, แขนกาง, งอศอก, ต้นขายกหน้า, ต้นขากาง, งอเข่า, ลำตัวยก] เหยียดลอยไปข้างหน้า → กวาดแขน → หุบแขนพร้อมชักขา → ถีบ */
const STROKE = [[0, -2.8, .06, -.08, .08, .06, .1, 0], [.28, -2.75, .12, -.08, .06, .05, .1, 0], [.52, -2.1, 1.15, -.5, .02, .1, .35, .06], [.7, -1.15, .3, -1.95, -.75, .5, 1.75, .12], [.84, -2.1, .05, -1.1, -.35, .6, .6, .05], [1, -2.8, .06, -.08, .08, .06, .1, 0]] as const;
/** จังหวะว่ายหนึ่งรอบกี่วินาที ใช้ร่วมกับหยดน้ำใน camp3d.ts */
export const STROKE_T = 1.65;

export const CAMP_POSE: Record<number, (p: Pose, a: PAnim) => void> = {
  /** ว่ายน้ำ: เดินหน้า = ท่ากบตัวเอน ลอยนิ่ง = ตั้งตัวตรงกวาดมือพยุงตัว */
  [ACT3.swim]: (p, a) => {
    const { e, r } = p, t = a.time + a.seed, k = clamp(a.speed / .7, 0, 1), u = (t / STROKE_T) % 1; let i = 0; while (i < STROKE.length - 2 && u > STROKE[i + 1][0]) i++; const A = STROKE[i], B = STROKE[i + 1], q = clamp((u - A[0]) / (B[0] - A[0]), 0, 1), f = q * q * (3 - 2 * q), v = (j: number): number => lerp(A[j], B[j], f), s = Math.sin(t * 2.3), c = Math.cos(t * 2.3);
    e.fill(0); r.fill(0); const ax = lerp(-.95 + c * .16, v(1), k), az = lerp(.85 + s * .22, v(2), k), fx = lerp(-.55, v(3), k), tx = lerp(-.45 + s * .3, v(4), k), tx2 = lerp(-.45 - s * .3, v(4), k), tz = lerp(.22, v(5), k), kn = lerp(.75, v(6), k);
    e[9] = e[18] = ax; e[11] = az; e[20] = -az; e[12] = e[21] = fx; e[15] = e[24] = lerp(.2, -.15, k); e[27] = tx; e[36] = tx2; e[29] = tz; e[38] = -tz; e[30] = e[39] = kn; e[33] = e[42] = lerp(.3, .7, k);
    r[0] = lerp(0, .06, k) + v(7) * k * .5; r[1] = lerp(.12, 1.02 - v(7), k); e[3] = lerp(.05, -.12, k); e[6] = lerp(-.12, -.72, k); r[2] = Math.sin(t * 1.1) * .04;
  },
};
