/** ปุ่มและหน้าจอของไอเทมใช้งาน แต่ละกลุ่มทำเฉพาะที่ตัวเองใช้ ปุ่มบนจอใช้ data-a="g:ชื่อ" */
import type { Item, ItemDef } from '../../shared/items';
import type { S2C } from '../../shared/net';
import type { Aim } from '../input';
import type { App } from '../main';
import type { Target } from '../near';
import { BlastUi } from './blastui';
import { CampUi } from './campui';
import { HuntUi } from './huntui';
import { ScoutUi } from './scoutui';
import { WheelsUi } from './wheelsui';

/** ทิศหันหน้าและการเล็งของเฟรมนี้ */
export interface Look { face: number | null; aim: boolean; dir?: [number, number] }
export interface UiPart {
  /** ปุ่มเพิ่มของชิ้นนี้ในกระเป๋า [ชื่อ, ข้อความ, คลาส 'pri' = เด่น] กดแล้วเรียก item(ชื่อ) */ buttons?(i: Item, d: ItemDef): [string, string, string?][];
  /** กดปุ่มจาก buttons */ item?(a: string, i: Item): void;
  /** กดปุ่ม data-a="g:ชื่อ" บนจอ คืน true ถ้าเป็นของกลุ่มนี้ */ press?(a: string): boolean;
  /** แป้นพิมพ์ (KeyboardEvent.code) */ key?(k: string): boolean;
  /** แตะปุ่มโต้ตอบ (Target ของ near.ts) ก่อนส่งให้เซิร์ฟเวอร์ คืน true ถ้าจัดการเองแล้ว เช่นเปิดหน้าให้เลือก */ tap?(t: Target, op: string): boolean;
  /** ทุกเฟรมหลังวาดฉาก */ frame?(dt: number): void;
  /** ทุกเฟรมก่อนการโจมตีปกติ คืนค่า = กลุ่มนี้ใช้ปุ่มโจมตีอยู่ */ combat?(dt: number): Look | null;
  /** ปล่อยนิ้วจากปุ่มโจมตี คืน true = จัดการแล้ว */ loose?(A: Aim): boolean;
  /** ปุ่มของสิ่งที่ทำค้างอยู่ วางในช่องปุ่มโต้ตอบ (<button data-a="g:..">ไอคอน<b>ข้อความ</b></button> คลาส go = เด่น) only = ไม่แสดงปุ่มโต้ตอบอื่น */ bar?(): { h: string; only?: boolean } | null;
  /** ปุ่มลัดในแถวเดียวกับทำแผลและดื่มน้ำ */ quick?(): string;
  /** ลูกศรชี้ทาง [คีย์, ไอคอน, x, z, ชื่อ] */ way?(): [string, string, number, number, string] | undefined;
  /** ข้อความจากเซิร์ฟเวอร์ (ทุกชนิด หลัง Sim รับแล้ว) */ msg?(m: S2C): void;
  /** ออกจากห้องหรือเข้าเมืองใหม่ */ clear?(): void;
}
/** ไอคอนของปุ่มโต้ตอบ: ชื่อคำสั่ง → ไอคอนเส้น */
export const GEAR_ICON: Record<string, string> = { push: 'cart', unpush: 'exit', cartup: 'bag', bikeup: 'bag', carry: 'litter', setdown: 'drop', tentup: 'bag', smear: 'blood', snip: 'cut', aset: 'clock', apick: 'hand', digx: 'dig' };

export class GearUi {
  readonly wheels: WheelsUi; readonly camp: CampUi; readonly scout: ScoutUi; readonly blast: BlastUi; readonly hunt: HuntUi; private readonly parts: UiPart[]; /** การกดปุ่มโจมตีรอบนี้ใช้ไปกับการปล่อยของที่ทำค้างอยู่ */ private eat = false; private on = false;
  constructor(private app: App) { this.wheels = new WheelsUi(app); this.camp = new CampUi(app); this.scout = new ScoutUi(app); this.blast = new BlastUi(app); this.hunt = new HuntUi(app); this.parts = [this.wheels, this.camp, this.scout, this.blast, this.hunt]; }
  buttons(i: Item, d: ItemDef): [string, string, string?][] { return this.parts.flatMap(p => p.buttons?.(i, d) ?? []); }
  item(a: string, i: Item): void { for (const p of this.parts) p.item?.(a, i); }
  press(a: string): boolean { return a.startsWith('g:') && (this.parts.some(p => p.press?.(a.slice(2))), true); }
  key(k: string): boolean { return this.parts.some(p => p.key?.(k)); }
  tap(t: Target, op: string): boolean { return this.parts.some(p => p.tap?.(t, op)); }
  frame(dt: number): void { for (const p of this.parts) p.frame?.(dt); }
  /** ปุ่มโจมตี: กดครั้งแรกตอนเข็นรถ หามเปล ส่องกล้อง ฯลฯ คือปล่อยก่อน ยังไม่ตี */
  combat(dt: number): Look | null {
    const { app } = this, I = app.input, on = I.touch ? !!I.atk : I.mouse.l && !app.panels.cur && !app.placing, rise = on && !this.on; this.on = on; if (rise && app.sim.kit.let()) this.eat = true; if (this.eat) { if (!on) this.eat = false; return { face: null, aim: false }; }
    for (const p of this.parts) { const r = p.combat?.(dt); if (r) return r; } return null;
  }
  loose(A: Aim): boolean { const e = this.eat || this.app.sim.kit.let(); this.eat = false; if (e) return true; return this.parts.some(p => p.loose?.(A)); }
  bar(): { h: string; only?: boolean } | null { let h = '', only = false; for (const p of this.parts) { const b = p.bar?.(); if (b) { h += b.h; only ||= !!b.only; } } return h ? { h, only } : null; }
  /** ปุ่มลัด เรียงจากเรื่องด่วนก่อน จอตั้งมีที่ให้แค่ไม่กี่ปุ่ม */
  quick(): string[] { return [this.hunt, this.wheels, this.camp, this.blast, this.scout].flatMap((p: UiPart) => (p.quick?.() ?? '').split(/(?=<button)/).filter(Boolean)); }
  ways(): [string, string, number, number, string][] { return this.parts.flatMap(p => { const w = p.way?.(); return w ? [w] : []; }); }
  msg(m: S2C): void { for (const p of this.parts) p.msg?.(m); }
  clear(): void { this.eat = this.on = false; for (const p of this.parts) p.clear?.(); }
}
