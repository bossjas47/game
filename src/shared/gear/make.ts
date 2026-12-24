/** ตัวช่วยเขียนข้อมูลของชุดไอเทมใช้งาน (ไฟล์ข้อมูลห้ามเรียก T() หรือ def() ตอนโหลด เพราะรายการของยังไม่ครบ) */
import type { ObjDef } from '../defs';
import type { ItemDef } from '../items';

export const gi = (id: string, n: string, w: number, cat: ItemDef['cat'], m: ItemDef['m'], val: number, x: Partial<ItemDef> = {}): ItemDef => ({ id, n, w, cat, m, val, ...x });
export const go = (id: string, n: string, w: number, d: number, h: number, solid: 0 | 1 | 2, m: number, o: ObjDef['o'], x: Partial<ObjDef> = {}): ObjDef => ({ id, n, w, d, h, solid, m, o, ...x });
