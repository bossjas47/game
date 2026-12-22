/** ประเภทซอมบี้: มีผลกับหน้าตา ของที่ตก และความอึด */
export interface ZKind { id: string; n: string; loot: string; hp: number; female?: number }
export const ZKINDS: ZKind[] = [
  { id: 'villager', n: 'ชาวบ้าน', loot: 'corpse', hp: 1, female: .5 },
  { id: 'office', n: 'พนักงานออฟฟิศ', loot: 'corpse', hp: 1, female: .5 },
  { id: 'nurse', n: 'พยาบาล', loot: 'c_nurse', hp: 1, female: .8 },
  { id: 'police', n: 'ตำรวจ', loot: 'c_police', hp: 1.35 },
  { id: 'worker', n: 'คนงานก่อสร้าง', loot: 'c_worker', hp: 1.25 },
  { id: 'farmer', n: 'ชาวนา', loot: 'c_farmer', hp: 1.05, female: .4 },
  { id: 'vendor', n: 'แม่ค้า', loot: 'c_vendor', hp: 1, female: .85 },
  { id: 'rider', n: 'ไรเดอร์ส่งอาหาร', loot: 'c_rider', hp: 1.1, female: .15 },
  { id: 'patient', n: 'คนไข้', loot: 'corpse', hp: .8, female: .5 },
  { id: 'mechanic', n: 'ช่างซ่อมรถ', loot: 'c_worker', hp: 1.15 },
  // พิเศษ
  { id: 'brute', n: 'ตัวใหญ่', loot: 'c_worker', hp: 7 },
  { id: 'screamer', n: 'ตัวกรีดร้อง', loot: 'c_nurse', hp: .8, female: 1 },
  { id: 'crawler', n: 'ตัวคลานเร็ว', loot: 'corpse', hp: .75 },
  // ผีไทย ออกเฉพาะกลางคืน
  { id: 'krasue', n: 'กระสือ', loot: '', hp: 1.8, female: 1 },
  { id: 'pret', n: 'เปรต', loot: '', hp: 99 },
];
export const ZS = { brute: 10, screamer: 11, crawler: 12, krasue: 13, pret: 14 } as const;
/** ท่าของซอมบี้ที่ส่งผ่านเครือข่าย */
export const ZT = { idle: 0, walk: 1, run: 2, attack: 3, stagger: 4, down: 5, getup: 6, bash: 7, crawl: 8, climb: 9, eat: 10, dead: 11, sit: 12, scream: 13 } as const;
/** สัตว์ (ตรงกับชื่อโมเดล) */
export const BEAST = ['dog', 'cat', 'hen', 'rooster', 'duck', 'buffalo'] as const;
export const BEAST_N = ['หมาจรจัด', 'แมว', 'แม่ไก่', 'ไก่ตัวผู้', 'เป็ด', 'ควาย'];
export const BA = { idle: 0, walk: 1, run: 2, sit: 3, sleep: 4, eat: 5, call: 6, die: 7, swim: 8, fly: 9 } as const;
export const BA_N = ['idle', 'walk', 'run', 'sit', 'sleep', 'eat', 'call', 'die', 'swim', 'fly'];
export const ZK = (id: string): number => ZKINDS.findIndex(k => k.id === id);
/** สุ่มประเภทตามสถานที่: [ชนิด, น้ำหนัก] */
export const ZPLACE: Record<string, [string, number][]> = {
  street: [['villager', 10], ['office', 3], ['vendor', 3], ['worker', 2], ['farmer', 2], ['rider', 3], ['police', .6], ['mechanic', 1]],
  house: [['villager', 10], ['farmer', 3], ['vendor', 1]],
  clinic: [['nurse', 5], ['patient', 8], ['villager', 3]],
  police: [['police', 9], ['villager', 2]],
  school: [['office', 7], ['villager', 3]],
  market: [['vendor', 9], ['villager', 6], ['rider', 1]],
  office: [['office', 9], ['villager', 2], ['police', 1]],
  shop: [['villager', 6], ['vendor', 5], ['rider', 1], ['office', 1]],
  work: [['worker', 6], ['mechanic', 6], ['villager', 2]],
  field: [['farmer', 9], ['villager', 3]],
};
export const placeOf = (kind: string): string => kind.startsWith('house') || kind === 'shack' ? 'house' : ZPLACE[kind] ? kind : ['workshop', 'hardware', 'warehouse', 'gasshop', 'canopy'].includes(kind) || kind.startsWith('motorshop') ? 'work' : kind === 'temple' || kind === 'sala' ? 'house' : 'shop';
