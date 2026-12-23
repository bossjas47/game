/** ฝูงเร่ร่อน: ฝูงใหญ่ที่เดินตามถนนไปเรื่อย ๆ ข้อมูลที่ทุกคนในห้องเห็นบนแผนที่ */
export interface HerdS {
  id: number; /** ตำแหน่งที่มีคนเห็นล่าสุด */ x: number; z: number; /** กำลังมุ่งไปทิศไหน 0–7 */ d: number; /** ราวกี่ตัว */ n: number; /** ชั่วโมงเกมที่เห็น */ t: number;
}
/** จำนวนตัวในฝูงของวันที่ d: วันแรก ๆ ฝูงเล็ก แล้วใหญ่ขึ้นทุกวันจนถึงเพดาน */
export const herdSize = (day: number, diff: number, people: number): number => Math.round(Math.min(64, 12 + 3.2 * Math.max(0, day - 1) + 2 * people) * [.65, 1, 1.25][diff]);
/** ฝูงได้ยินแตรไกลกว่าซอมบี้ทั่วไปกี่เท่า */
export const HEAR = 2.2;
