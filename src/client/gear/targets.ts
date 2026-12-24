/** สิ่งที่กดได้ของไอเทมใช้งานในรายการปุ่มโต้ตอบ (near.ts) นอกเหนือจากวัตถุ ประตู รถ และศพ ซึ่งใช้ shared/gear/*.ts */
import type { Op } from '../../shared/state';
import type { Target } from '../near';
import type { RP, Sim } from '../world';
import { huntTargets } from './huntkit';
import { wheelsMate } from './wheelskit';

/** เติมเป้าหมายชนิด 'gear' กดแล้วส่ง { k: 'gear', o: ชื่อคำสั่ง, id } */
export function gearTargets(s: Sim, out: Target[]): void { huntTargets(s, out); }
/** ปุ่มเพิ่มของเพื่อนที่ล้มอยู่ใกล้ ๆ กดแล้วส่ง { k: 'gear', o: ชื่อคำสั่ง, id: ผู้เล่น } */
export const mateOps = (s: Sim, r: RP): Op[] => wheelsMate(s, r);
