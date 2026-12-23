/** หน้าตากลุ่มโจร ลำดับตรงกับ THUGS ใน shared/gang.ts: เสื้อผ้าชาวบ้านเก่า ๆ และผ้าปิดหน้าทุกคน (สีผ้าคือช่อง "อุปกรณ์") */
import type { Look } from './chars';

/** [เสื้อ, ท่อนล่าง, รองเท้า, ผม, หมวก, ของสวมทับ, สี 8 ช่อง, ลายเสื้อ, ส่วนสูง, ความท้วม] */
type Rough = [string, string, string, string, string, string[], number[], number, number, number];
const ROUGH: readonly Rough[] = [
  /* หัวหน้า */ ['shirtL', 'pants', 'boots', 'hair_side', 'cap', ['vest'], [0x9c7458, 0x2c2f2a, 0x3b3a30, 0x17120f, 0x1d1814, 0x23261f, 0x7a2024, 0], 0, 1.05, 1.1],
  /* คล้าว */ ['tee', 'pants', 'flip', 'hair_short', '', ['sash'], [0xb98d6b, 0x54503f, 0x2f3a4c, 0x17120f, 0x3a3a44, 0, 0x2f4f86, 0], 0, 1, .96],
  /* จ่อย */ ['shirtS', 'shorts', 'flip', 'hair_mess', '', [], [0x9c7458, 0x7a4a34, 0x4a4438, 0x2a1c14, 0x5a4a3a, 0, 0x3f5a35, 0], 1, .96, .92],
  /* ยักษ์ */ ['', 'pants', 'boots', 'hair_buzz', '', ['sash'], [0xb98d6b, 0x2c2a26, 0x4a4030, 0x17120f, 0x2a201a, 0, 0x8a3030, 0], 0, 1.09, 1.22],
  /* มืด */ ['shirtL', 'sarong', 'flip', 'hair_mess', '', [], [0x9c7458, 0x25282e, 0x5a2a2a, 0x17120f, 0x2f2a26, 0, 0x2b2d33, 0], 0, .99, .98],
  /* แหลม */ ['tee', 'shorts', 'shoes', 'hair_short', 'cap', [], [0xcfa583, 0x6a6f3f, 0x33363c, 0x2a1c14, 0x3a3632, 0x5b3a24, 0xb08a3c, 0], 0, .97, .93],
  /* หนวด */ ['shirtL', 'pants', 'boots', 'hair_side', 'ngob', [], [0xb98d6b, 0x2b3a6b, 0x4b463a, 0x5a5552, 0x33281f, 0xb99a62, 0x6a3a2a, 0], 0, 1, 1.12],
  /* เปี๊ยก */ ['tee', 'pants', 'flip', 'hair_mess', 'band', [], [0xcfa583, 0x8a8578, 0x3a4a5a, 0x17120f, 0x4a4a52, 0x8a2f2f, 0x2f5f5a, 0], 0, .93, .9],
];
/** ขอบบนของผ้าปิดหน้า พาดสันจมูกพอดี (ความสูงบนโมเดลผู้ชายก่อนขยับท่า) */
export const CLOTH = 1.553;
export function thugLook(i: number, make: (d: { fem: boolean; top: string; bottom: string; shoe: string; hair: string; hat: string; gear: string[]; bag: string }, pal: number[], pat: number[], scale: number, fat: number) => Look): Look {
  const [top, bottom, shoe, hair, hat, gear, pal, pt, scale, fat] = ROUGH[i % ROUGH.length]; return { ...make({ fem: false, top, bottom, shoe, hair, hat, gear, bag: '' }, [...pal], [0, pt, bottom === 'sarong' ? 1 : 0, 0, 0, 0, 0, 0], scale, fat), mask: CLOTH };
}
