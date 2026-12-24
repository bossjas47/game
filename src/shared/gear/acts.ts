/** ท่าของไอเทมใช้งาน: ค้างไว้ตลอดที่ยังทำอยู่ เซิร์ฟเวอร์เป็นคนบอก (หมายเลขส่งผ่านเครือข่าย ใช้ได้ 48–63) */
export const ACT3 = { /** ดีดกีตาร์ */ strum: 48, /** ส่องกล้อง */ look: 49, /** เข็นรถ */ push: 50, /** หามเปล */ haul: 51, /** นอนบนเปล */ lie: 52, /** บังคับโดรน */ pilot: 53, /** พ่นถังดับเพลิง */ spray: 54, /** ว่ายน้ำ */ swim: 55 } as const;
export const isGearAct = (a: number): boolean => (a & 63) >= 48;
/** ท่าที่ไม่ต้องวาดของในมือ (มีของชิ้นใหญ่ของท่านั้นเองอยู่แล้ว หรือมือไม่ว่าง) */
export const HANDS = new Set<number>([ACT3.look, ACT3.push, ACT3.haul, ACT3.lie, ACT3.pilot, ACT3.swim]);
