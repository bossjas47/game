/** ท่าของกลุ่ม hunt: เรียกหลังท่าเดินพื้นฐาน เขียนทับมุมข้อต่อได้ (ดูลำดับแกนใน pose.ts) */
import type { PAnim, Pose } from '../pose';

export const HUNT_POSE: Record<number, (p: Pose, a: PAnim) => void> = {};
