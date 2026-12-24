/** ท่าของกลุ่ม scout: เรียกหลังท่าเดินพื้นฐาน เขียนทับมุมข้อต่อได้ (ดูลำดับแกนใน pose.ts) */
import type { PAnim, Pose } from '../pose';

export const SCOUT_POSE: Record<number, (p: Pose, a: PAnim) => void> = {};
