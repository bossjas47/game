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
];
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
