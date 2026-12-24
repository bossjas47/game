/** จุดต่อของไอเทมใช้งานในรายการปุ่มที่เซิร์ฟเวอร์กับหน้าจอใช้ร่วมกัน แต่ละกลุ่มเขียนของตัวเองในไฟล์ของกลุ่ม */
import type { CorpseS, VehS } from '../net';
import type { Actor, ObjState, Op, State } from '../state';
import type { Obj } from '../world';
import { BLAST_OPS } from './blast';
import { CAMP_OPS } from './camp';
import { HUNT_OPS } from './hunt';
import { SCOUT_OPS } from './scout';
import { WHEELS_OPS } from './wheels';

/** ศพที่ปุ่มของกลุ่มต้องรู้: ที่อยู่ ชนิดซอมบี้ และเป็นศพของผู้เล่นหรือไม่ */
export type Body = Pick<CorpseS, 'x' | 'z'> & Partial<Pick<CorpseS, 'kind' | 'p'>>;
export interface OpsPart {
  /** วัตถุ: เติมปุ่มลงใน r คืน true ถ้าวัตถุนี้มีแค่ปุ่มของเรา ไม่ต้องเติมปุ่มปกติต่อ */
  obj?(s: State, me: Actor, o: Obj, st: ObjState | undefined, r: Op[]): boolean;
  /** ขอบช่อง (ประตู รั้ว) k = ชนิด t = สถานะ เติมต่อจากปุ่มเปิด/งัดปกติ */
  edge?(s: State, me: Actor, e: number, k: number, t: number, r: Op[]): void;
  /** รถ: คืน true ถ้าไม่ต้องมีปุ่มของรถยนต์ปกติ seat = ที่นั่งว่างแรก หรือ -1 */
  veh?(me: Actor, v: VehS, seat: number, r: Op[]): boolean;
  /** ศพ: เติมต่อท้ายปุ่มปกติ */
  corpse?(s: State, me: Actor, c: Body, r: Op[]): void;
}
const PARTS: OpsPart[] = [WHEELS_OPS, CAMP_OPS, SCOUT_OPS, BLAST_OPS, HUNT_OPS];
export const gearObj = (s: State, me: Actor, o: Obj, st: ObjState | undefined, r: Op[]): boolean => PARTS.some(p => p.obj?.(s, me, o, st, r));
export const gearEdge = (s: State, me: Actor, e: number, k: number, t: number, r: Op[]): void => { for (const p of PARTS) p.edge?.(s, me, e, k, t, r); };
export const gearVeh = (me: Actor, v: VehS, seat: number, r: Op[]): boolean => PARTS.some(p => p.veh?.(me, v, seat, r));
export const gearCorpse = (s: State, me: Actor, c: Body, r: Op[]): Op[] => { for (const p of PARTS) p.corpse?.(s, me, c, r); return r; };
