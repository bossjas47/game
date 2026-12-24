/** ท่าส่องกล้องและบังคับโดรน (ACT3.look ACT3.pilot) */
import { ACT3 } from '../../../shared/gear/acts';
import type { PAnim, Pose } from '../pose';

export const SCOUT_POSE: Record<number, (p: Pose, a: PAnim) => void> = {
  /** ยกกล้องแนบตาสองมือ หายใจช้า ๆ */
  [ACT3.look]: (p, a) => { const e = p.e, b = Math.sin(a.time * 1.5 + a.seed) * .02; e[9] = e[18] = -1.42 + b; e[10] = -.52; e[19] = .52; e[11] = e[20] = 0; e[12] = e[21] = -2.02; e[3] += .04; e[6] = .02 - b; p.r[1] += .03; },
  /** ถือรีโมตสองมือที่ระดับอก ก้มดูจอนิด ๆ นิ้วโป้งขยับคันบังคับ */
  [ACT3.pilot]: (p, a) => { const e = p.e, b = Math.sin(a.time * 1.3 + a.seed) * .015, t = Math.sin(a.time * 3.1 + a.seed); e[9] = e[18] = -.62 + b; e[10] = -.25; e[19] = .25; e[11] = e[20] = 0; e[12] = -1.12 + t * .03; e[21] = -1.12 - t * .03; e[3] += .03; e[6] = .24; p.r[1] += .02; },
};
