/** ท่าส่องกล้องและบังคับโดรน (ACT3.look ACT3.pilot) */
import { ACT3 } from '../../../shared/gear/acts';
import type { PAnim, Pose } from '../pose';

export const SCOUT_POSE: Record<number, (p: Pose, a: PAnim) => void> = {
  /** ยกกล้องแนบตาสองมือ หายใจช้า ๆ */
  [ACT3.look]: (p, a) => { const e = p.e, b = Math.sin(a.time * 1.5 + a.seed) * .02; e[9] = e[18] = -1.42 + b; e[10] = -.52; e[19] = .52; e[11] = e[20] = 0; e[12] = e[21] = -2.02; e[3] += .04; e[6] = .02 - b; p.r[1] += .03; },
};
