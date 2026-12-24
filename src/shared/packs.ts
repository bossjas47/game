/** ชุดเนื้อหาของพื้นที่ใหม่แต่ละผืน: วัตถุ ของ แปลนอาคาร และตารางของที่ค้นเจอ
 *  ลำดับคือหมายเลขในเซฟ: ชุดที่ออกใช้แล้วห้ามแทรก สลับ หรือเพิ่มข้างใน ของใหม่ให้เปิดชุดใหม่ต่อท้าย */
import { CITY } from './citydata';
import { COAST } from './coastdata';
import type { ObjDef } from './defs';
import { GEAR } from './geardata';
import { HAUL } from './hauldata';
import { HILLS } from './hilldata';
import type { ItemDef, Loot } from './items';
import type { Plan } from './plans';
import type { Build, Recipe } from './recipes';
import { TURF } from './turfdata';

export interface Pack {
  objs?: ObjDef[]; items?: ItemDef[]; recipes?: Recipe[]; builds?: Build[];
  /** แปลนอาคาร และตัวอักษรใหม่ที่ใช้ในแปลน (อักษรไทยหรือกรีกตัวเดียวก็ได้) */
  plans?: Record<string, Plan>; legend?: Record<string, string>;
  /** ตารางของที่ค้นเจอชุดใหม่ และของที่เติมเข้าตารางเดิม */
  loot?: Record<string, Loot>; more?: Record<string, Loot['t']>;
  /** ชนิดอาคาร → กลุ่มซอมบี้ที่อยู่ข้างใน และกลุ่มใหม่ */
  place?: Record<string, string>; zplace?: Record<string, [string, number][]>;
  /** ชื่อเขต (places.k) → ครึ่งกว้าง ครึ่งลึก คำบอกสั้น ๆ ตอนเดินเข้า · ความสำคัญของป้ายบนแผนที่ 1–8 */
  areas?: Record<string, [number, number, string]>; rank?: Record<string, number>;
}
export const PACKS: readonly Pack[] = [CITY, TURF, HAUL, COAST, HILLS, GEAR];
