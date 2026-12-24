/** ภาพ 3 มิติของไอเทมใช้งาน: รับจุดต่อจาก scene.ts แล้วส่งให้กลุ่มที่เป็นเจ้าของ */
import type { S2C } from '../../../shared/net';
import type { Scene } from '../../scene';
import type { RP, RV } from '../../world';
import { Blast3 } from './blast3d';
import { Camp3 } from './camp3d';
import { Hunt3 } from './hunt3d';
import { Scout3 } from './scout3d';
import { Wheels3 } from './wheels3d';

export type Fx = Extract<S2C, { k: 'fx' }>;
/** ตัวละครที่กำลังจะวาด แก้ค่าได้ */
export interface Doll { x: number; y: number; z: number; a: number; /** ของที่วาดในมือ (หมายเลขไอเทม) 0 = มือเปล่า */ hold: number; /** ความเร็วที่ใช้คิดท่าเดิน */ speed: number; /** ขนาดเงาใต้ตัว 0 = ไม่มี */ shade: number }
export interface Part3 {
  /** ทุกเฟรม หลังรถและก่อนตัวละคร */ draw?(dt: number): void;
  /** ก่อนวาดผู้เล่นหนึ่งคน act = ท่าค้าง (ACT3) หรือ 0 */ doll?(r: RP, me: boolean, act: number, d: Doll): void;
  /** เพิ่งวางของชนิด t ไว้ในมือของคนล่าสุดที่ doll() เรียก เปลี่ยนรูปหรือเมทริกซ์ของ m ได้ */ grip?(m: import('three').Mesh, t: number): void;
  /** ก่อนวางรถหนึ่งคัน แก้ตำแหน่งหรือความเอียงของ m ได้ */ veh?(r: RV, m: import('three').Mesh, dt: number): void;
  /** เอฟเฟกต์จากเซิร์ฟเวอร์ คืน true ถ้าทำครบแล้ว (เสียงใน *_FX ของ sound เล่นให้เองเมื่อคืน false) */ event?(m: Fx): boolean;
  /** โลกใหม่: ลบทุกอย่างที่เพิ่มไว้ในฉาก */ reset?(): void;
}
export class Gear3 {
  private readonly parts: Part3[];
  constructor(sc: Scene) { this.parts = [new Wheels3(sc), new Camp3(sc), new Scout3(sc), new Blast3(sc), new Hunt3(sc)]; }
  draw(dt: number): void { for (const p of this.parts) p.draw?.(dt); }
  doll(r: RP, me: boolean, act: number, d: Doll): void { for (const p of this.parts) p.doll?.(r, me, act, d); }
  grip(m: import('three').Mesh, t: number): void { for (const p of this.parts) p.grip?.(m, t); }
  veh(r: RV, m: import('three').Mesh, dt: number): void { for (const p of this.parts) p.veh?.(r, m, dt); }
  event(m: Fx): boolean { return this.parts.some(p => p.event?.(m)); }
  reset(): void { for (const p of this.parts) p.reset?.(); }
}
