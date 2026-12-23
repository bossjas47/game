import type { Steady } from '../shared/aim';
import type { Item } from '../shared/items';
import type { CorpseS, Eq, Look3, MeS, S2C, VehS } from '../shared/net';
import type { Skill } from '../shared/recipes';

export interface Conn { send(d: string | Uint8Array): void; close(why?: string): void }
/** งานที่ใช้เวลา เช่น ค้น งัด สร้าง */
export interface Job { n: string; /** เวลาที่เริ่ม */ t0: number; /** เวลาที่จบ */ end: number; x: number; z: number; done: () => void }
export interface Pl {
  id: number; token: string; name: string; prof: number; look: Look3; conn: Conn | null;
  x: number; z: number; a: number; fl: number;
  /** ท่าทางที่กำลังทำ: ชนิด, เวลาที่จบ, ตัวนับให้อีกฝั่งรู้ว่าเริ่มใหม่ */ anim: number; animEnd: number; animN: number;
  s: MeS; inv: Item[]; eq: Eq; xp: Record<Skill, number>; /** ความสามารถพิเศษที่เลือกไว้ (เลขใน PERKS) */ pk: number[]; kills: number; dead: boolean; /** วินาทีที่เหลือก่อนตาย */ down: number; sleep: boolean; /** คุณภาพที่นอน */ bed: number; veh: number; seat: number; /** ยืนอยู่บนหอคอยเลขนี้ (0 = อยู่บนพื้น) */ up: number;
  home: [number, number] | null; cont: string; job: Job | null; budget: number; /** ตีได้อีกครั้งเมื่อ */ cool: number; infected: boolean; born: number; buff: Record<string, number>;
  out: S2C[]; dInv: boolean; /** ระยะที่เดินในรอบนี้ */ mv: number; run: boolean; prot: number; light: boolean; downBy: string; msgs: number; meKey: string; talk: number; watch?: number; saved: boolean; dPub: boolean; /** นับเวลาเสียงฝีเท้า */ ghostT: number; /** จุดที่ยืนก่อนขึ้นเตียง */ back: [number, number] | null;
  /** ความเร็วเดินเฉลี่ย */ spd: number; /** อาการที่บอกผู้เล่นไปแล้ว */ note: Record<string, number>; stink: number; pukeT: number; coughT: number;
  /** ซ่อนข้างพุ่มไม้ / อยู่ในห้องที่เปิดไฟ */ hide: boolean; lit: boolean; /** ศพที่กำลังลาก */ drag: number; gunS: Steady;
  /** เสียงคุย: สถานะ (VO) เลขหน้าเว็บ ความดังล่าสุด 0–3 ถึงเวลา รอบส่งเสียงให้ซอมบี้ได้ยิน วิทยุเปิดอยู่ และขอเซิร์ฟเวอร์ต่อสายได้อีกเมื่อ */ vo: number; vs: number; vox: number; voxT: number; voxN: number; rd: boolean; iceT: number;
}
export interface Zed {
  id: number; kind: number; x: number; z: number; a: number; hp: number; st: number; t: number; sp: number; tgt: number; gx: number; gz: number; mem: number; cd: number; hit: boolean; blood: number; fire: number;
  wx: number; wz: number; ex: number; nav: number; think: number; acc: number; stuck: number; loot?: Item[]; who?: CorpseS['p']; cx: number; cz: number; prey: number; scared: number; vx: number; vz: number;
  /** สิ่งก่อสร้างที่จะทุบเมื่อไปถึง (0 = ไม่มี) */ ob: number; /** มากับคืนบุกใหญ่ */ sg: boolean; /** โดนสปอตไลต์ส่องตาอยู่ */ dz: boolean; /** ตะแกรงของด่านไม่มีผลจนถึงเวลานี้ */ gt?: number; /** มากับฝูงเร่ร่อนเลขนี้ */ hd?: number; /** จุดล่าสุดที่หัวฝูงสั่งให้ไป */ hx?: number;
  /** ขาหัก ลุกไม่ได้อีก ลากตัวไปตลอดชีวิต */ lame?: boolean;
}
export interface Beast { id: number; k: number; v: number; x: number; z: number; a: number; hx: number; hz: number; st: number; t: number; d: number; own: number; hp: number; wx: number; wz: number; sp: number; cd: number; egg: number; hun: number; stay: boolean; dead: number; ch: number; stuck: number }
export interface Veh extends VehS { v: number; steer: number; budget: number; noise: number; smoke: number }
export interface Corpse extends CorpseS { /** จะลุกเป็นซอมบี้เมื่อ */ rise?: number }
