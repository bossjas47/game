/** ท่าของกลุ่ม hunt: เรียกหลังท่าเดินพื้นฐาน เขียนทับมุมข้อต่อได้ (ดูลำดับแกนใน pose.ts) */
import { ACT3 } from '../../../shared/gear/acts';
import type { PAnim, Pose } from '../pose';

export const HUNT_POSE: Record<number, (p: Pose, a: PAnim) => void> = {
  // พ่นถังดับเพลิง: มือขวาหิ้วถังไว้ข้างหน้าสะโพก มือซ้ายประคองปากพ่น ตัวสั่นตามแรงดัน
  [ACT3.spray]: (p, a) => { const e = p.e, k = Math.sin(a.time * 41 + a.seed) * .022, w = Math.sin(a.time * 2.3) * .05; e[18] = -.32 + k; e[20] = .1; e[21] = -.95 - k; e[24] = .1; e[9] = -.98 + k; e[11] = -.42; e[12] = -.62 - k; e[15] = 0; e[3] += .16; e[4] = .12 + w; e[6] = .02; if (a.speed < .2) { p.r[0] -= .035; e[27] -= .16; e[30] += .26; e[36] += .12; e[39] += .16; } },
};
