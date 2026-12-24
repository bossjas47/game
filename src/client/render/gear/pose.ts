/** ท่าค้างของไอเทมใช้งาน (ACT3) */
import type { PAnim, Pose } from '../pose';
import { BLAST_POSE } from './blastpose';
import { CAMP_POSE } from './camppose';
import { HUNT_POSE } from './huntpose';
import { SCOUT_POSE } from './scoutpose';
import { WHEELS_POSE } from './wheelspose';

const POSE: Record<number, (p: Pose, a: PAnim) => void> = { ...WHEELS_POSE, ...CAMP_POSE, ...SCOUT_POSE, ...BLAST_POSE, ...HUNT_POSE };
export function poseGear(p: Pose, a: PAnim): void { POSE[a.act]?.(p, a); }
