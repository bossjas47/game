/** จุดต่อฝั่งเซิร์ฟเวอร์ของไอเทมใช้งาน แต่ละกลุ่มทำเฉพาะที่ตัวเองใช้ */
import type { Item, ItemDef } from '../../shared/items';
import type { C2S } from '../../shared/net';
import type { Op } from '../../shared/state';
import type { Obj } from '../../shared/world';
import type { Corpse, Pl, Veh, Zed } from '../types';

/** ทำไมถึงต้องปล่อยของที่ทำค้างอยู่: โดนตี ล้ม ตาย จะลงมือสู้ ขึ้นรถ หลับ หลุดจากเกม หรืออื่น ๆ */
export type Why = 'hurt' | 'down' | 'die' | 'fight' | 'veh' | 'gone' | '';
export interface Part {
  /** ข้อมูลที่ต้องอยู่ในเซฟ (โหลดผ่านคอนสตรักเตอร์) */ save?(): unknown;
  /** ผู้เล่นเข้ามาหรือต่อใหม่: ส่งสิ่งที่ค้างอยู่ให้ */ hello?(p: Pl): void;
  /** ปล่อยสิ่งที่ทำค้างอยู่ทั้งหมด เรียกซ้ำได้ */ drop?(p: Pl, why: Why): void;
  /** ทุก 1/20 วินาที */ update?(dt: number): void;
  /** ทุก 1/20 วินาที ต่อผู้เล่นที่ยังอยู่ */ step?(p: Pl, dt: number): void;
  /** ทุกชั่วโมงเกม */ hourly?(): void;
  /** ข้อความ k: 'gear' จากเครื่องผู้เล่น (m.o = เรื่อง) คืน true ถ้าเป็นของกลุ่มนี้ */ hear?(p: Pl, m: C2S): boolean;
  /** คำสั่งทั่วไป (ใช้ของ วาง ประดิษฐ์ เปิดตู้ ฯลฯ) ทำไม่ได้ตอนนี้: บอกเหตุผลผู้เล่นแล้วคืน true */ bar?(p: Pl, m: C2S): boolean;
  /** ไม่รับการเดินจากเครื่องผู้เล่นตอนนี้ (โดนหามอยู่ บังคับโดรนอยู่) */ still?(p: Pl, x: number, z: number, a: number): boolean;
  /** เดินไปแล้ว d เมตร */ moved?(p: Pl, d: number): void;
  /** กดใช้ของในกระเป๋า one() = หักไปหนึ่งครั้งหรือหนึ่งชิ้น */ use?(p: Pl, i: Item, d: ItemDef, one: () => void): boolean;
  /** กดปุ่มของวัตถุ ขอบช่อง รถ ศพ (ตรวจระยะและเงื่อนไขแล้ว) */ obj?(p: Pl, o: Obj, f: Op): boolean;
  edge?(p: Pl, e: number, f: Op): boolean;
  veh?(p: Pl, v: Veh, f: Op): boolean;
  corpse?(p: Pl, c: Corpse, f: Op): boolean;
  /** เพิ่งก่อสร้างเสร็จ id = ชื่อในหน้าก่อสร้าง o = เลขวัตถุ */ built?(p: Pl, id: string, o: number): void;
  /** กดตี ยิง ผลัก หรือขว้าง ก่อนระบบสู้ปกติ คืน true ถ้าจัดการแล้ว */ fight?(p: Pl, m: C2S, it?: Item): boolean;
  /** ยิงธนูหรือหน้าไม้ออกไปแล้ว lines = จุดที่ลูกไปหยุด [x,z,...] hit = โดนกี่ตัว */ shot?(p: Pl, it: Item, lines: number[], hit: number): void;
  /** ของที่ขว้างตกถึงพื้นแล้ว (หักของและเล่นท่าให้แล้ว) what = ItemDef.throws */ landed?(p: Pl, what: string, x: number, z: number): boolean;
  /** จุดที่ใช้คิดว่าผู้เล่นคนนี้เห็นอะไร ถ้าไม่ใช่ตัวเขาเอง */ eye?(p: Pl): [number, number] | undefined;
  /** ท่าค้างที่ทุกคนเห็น (ACT3) */ act?(p: Pl): number;
  /** ซอมบี้ตัวนี้มองไม่ออกว่าเป็นคน */ hide?(p: Pl, z: Zed): boolean;
  /** นับว่าอยู่ใต้หลังคา */ roof?(p: Pl): boolean;
}
