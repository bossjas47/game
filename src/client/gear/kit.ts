/** ไอเทมใช้งานที่มีผลกับการเดินและมุมมองของตัวเราในเครื่องนี้ แต่ละกลุ่มทำเฉพาะที่ตัวเองใช้
 *  ไฟล์ *kit.ts ห้ามแตะ DOM หรือ three เพราะเทสต์รันใน Node */
import type { S2C } from '../../shared/net';
import type { Sim } from '../world';
import { BlastKit } from './blastkit';
import { CampKit } from './campkit';
import { HuntKit } from './huntkit';
import { ScoutKit } from './scoutkit';
import { WheelsKit } from './wheelskit';

/** จุดที่ใช้คิดว่าเราเห็นอะไร แทนตัวเรา: a = ทิศกลาง half = ครึ่งมุม near = ระยะที่เห็นรอบตัว far = ไกลสุด high = มองข้ามรั้วและของเตี้ยได้ free = ไม่ต้องวาดหมอกบังสายตา */
export interface Spy { x: number; z: number; a: number; half: number; near: number; far: number; high?: boolean; free?: boolean }
export interface KitPart {
  /** ข้อความจากเซิร์ฟเวอร์ (ทุกชนิด) */ msg?(m: S2C): void;
  /** เข้าเมืองหรือต่อใหม่ ล้างสถานะทั้งหมด */ clear?(): void;
  /** ขยับของเฟรมนี้แทนการเดิน (ส่องกล้อง บังคับโดรน โดนหาม) mx,mz = ทิศจอยในโลก คืน true = ตัวเราไม่เดิน */ step?(dt: number, mx: number, mz: number): boolean;
  /** คูณความเร็วเดิน */ pace?(): number;
  /** วิ่งไม่ได้ตอนนี้ */ calm?(): boolean;
  /** เดินลงน้ำลึกได้ */ swim?(): boolean;
  /** รถคันนี้เราเป็นคนขยับเองอยู่ (กำลังเข็น): ไม่ชนตัวเรา และไม่เอาตำแหน่งจากเซิร์ฟเวอร์ */ owns?(veh: number): boolean;
  /** หันได้เร็วสุดกี่เรเดียนต่อวินาที */ turn?(): number;
  /** เดินเสร็จแล้ว ก่อนส่งตำแหน่ง x0,z0 = จุดก่อนเดิน แก้ s.x s.z ได้ */ after?(dt: number, x0: number, z0: number): void;
  /** ปล่อยสิ่งที่ทำค้างอยู่ (กำลังจะตี ผลัก หลบ) เซิร์ฟเวอร์ปล่อยให้เองเหมือนกัน คืน true ถ้ามีอะไรให้ปล่อย */ let?(): boolean;
  /** ท่าค้างของตัวเรา (ACT3) แสดงทันทีไม่รอเซิร์ฟเวอร์ */ act?(): number;
  /** มองจากจุดอื่นแทนตัวเรา */ spy?(): Spy | null;
  /** กล้องมองจุดนี้แทนตัวเรา wide = ซูมออกกี่เท่า up = ยกจุดมองขึ้น กลุ่มทำให้นุ่มนวลเอง */ view?(): { x: number; z: number; wide?: number; up?: number } | null;
}

export class Kit {
  readonly wheels: WheelsKit; readonly camp: CampKit; readonly scout: ScoutKit; readonly blast: BlastKit; readonly hunt: HuntKit; private readonly parts: KitPart[];
  constructor(s: Sim) { this.wheels = new WheelsKit(s); this.camp = new CampKit(s); this.scout = new ScoutKit(s); this.blast = new BlastKit(s); this.hunt = new HuntKit(s); this.parts = [this.wheels, this.camp, this.scout, this.blast, this.hunt]; }
  msg(m: S2C): void { for (const p of this.parts) p.msg?.(m); }
  clear(): void { for (const p of this.parts) p.clear?.(); }
  step(dt: number, mx: number, mz: number): boolean { for (const p of this.parts) if (p.step?.(dt, mx, mz)) return true; return false; }
  pace(): number { let k = 1; for (const p of this.parts) k *= p.pace?.() ?? 1; return k; }
  calm(): boolean { return this.parts.some(p => p.calm?.()); }
  swim(): boolean { return this.parts.some(p => p.swim?.()); }
  owns(veh: number): boolean { return this.parts.some(p => p.owns?.(veh)); }
  turn(): number { let k = 99; for (const p of this.parts) k = Math.min(k, p.turn?.() ?? 99); return k; }
  after(dt: number, x0: number, z0: number): void { for (const p of this.parts) p.after?.(dt, x0, z0); }
  let(): boolean { let r = false; for (const p of this.parts) if (p.let?.()) r = true; return r; }
  act(): number { for (const p of this.parts) { const a = p.act?.(); if (a) return a; } return 0; }
  spy(): Spy | null { for (const p of this.parts) { const e = p.spy?.(); if (e) return e; } return null; }
  view(): { x: number; z: number; wide?: number; up?: number } | null { for (const p of this.parts) { const e = p.view?.(); if (e) return e; } return null; }
}
