/** ทำมาหากิน: รายการของที่ปลูก เลี้ยง จับ เก็บจากป่า และถนอมไว้กิน แยกจากไฟล์หลักเพื่อให้ต่อเติมง่าย
 *  ทุกรายการต่อท้ายได้อย่างเดียว เพราะลำดับคือหมายเลขที่อยู่ในเซฟและในข้อความ */
import type { ObjDef } from './defs';
import type { Cat, ItemDef } from './items';
import type { Build, Recipe } from './recipes';

type Need = [string, number][];
const I = (id: string, n: string, w: number, cat: Cat, m: (string | number)[], val: number, x: Partial<ItemDef> = {}): ItemDef => ({ id, n, w, cat, m, val, ...x });
const O = (id: string, n: string, w: number, d: number, h: number, solid: 0 | 1 | 2, m: number, x: Partial<ObjDef> = {}): ObjDef => ({ id, n, w, d, h, solid, m, o: 'free', ...x });
const B = (id: string, n: string, d: string, time: number, need: Need, out: string, ic: string, x: Partial<Build> = {}): Build => ({ id, n, d, time, need, on: 'obj', out, cat: 'farm', ic, xp: 8, one: true, ...x });
const C = (out: string, n: number, time: number, need: Need, x: Partial<Recipe> = {}): Recipe => ({ id: out, out, n, time, need, tab: 'cook', skill: 'cook', xp: 10, ...x });

// ───────────── ของ ─────────────
export const FARM_ITEMS: ItemDef[] = [
  // ผักผลไม้และเมล็ด
  I('basil', 'ใบกะเพรา', .05, 'food', ['leaf', 0x2e7d46], 6, { st: 10, spoil: 80, eat: { h: 2, time: 1 }, d: 'ผัดกับเนื้อแล้วหอมไปทั้งซอย' }),
  I('eggplant', 'มะเขือเปราะ', .15, 'food', ['round', 0xb9d08a, 0x5f8f3a], 6, { st: 8, spoil: 150, eat: { h: 7, t: 3, time: 1.4 } }),
  I('longbean', 'ถั่วฝักยาว', .12, 'food', ['beans', 0x6fa243], 7, { st: 8, spoil: 110, eat: { h: 8, t: 2, time: 1.4 } }),
  I('papaya', 'มะละกอ', 1, 'food', ['gourd', 0x7fa64a, 0xe89a3c], 20, { st: 3, spoil: 140, eat: { h: 20, t: 10, time: 2.5 }, d: 'สุกก็หวาน ดิบก็ตำส้มตำ' }),
  I('lime', 'มะนาว', .06, 'food', ['limes', 0x8fbf3f], 5, { st: 12, spoil: 320, eat: { h: 1, t: 6, time: .8 } }),
  I('s_basil', 'เมล็ดกะเพรา', .02, 'seed', ['seeds', 0x2e7d46], 3, { st: 20, seed: 'basil' }),
  I('s_eggplant', 'เมล็ดมะเขือ', .02, 'seed', ['seeds', 0xb9d08a], 3, { st: 20, seed: 'eggplant' }),
  I('s_longbean', 'เมล็ดถั่วฝักยาว', .02, 'seed', ['seeds', 0x6fa243], 3, { st: 20, seed: 'longbean' }),
  I('paddy', 'ข้าวเปลือก', .1, 'seed', ['grain', 0xd8b45a], 4, { st: 40, seed: 'rice', d: 'ดำในนาหรือปลูกในแปลง ตำแล้วได้ข้าวสาร ไก่กับควายก็ชอบกิน' }),
  I('s_papaya', 'เมล็ดมะละกอ', .02, 'seed', ['seeds', 0xe89a3c], 6, { st: 10, seed: 'papaya', d: 'ปลูกลงดิน ราว 4 วันเริ่มมีลูก' }),
  I('s_lime', 'กิ่งตอนมะนาว', .3, 'seed', ['sprig', 0x4f8f3a, 0x6b5436], 15, { st: 5, seed: 'lime', d: 'ปลูกลงดิน ราว 6 วันเริ่มมีลูก' }),
  I('s_banana', 'หน่อกล้วย', .8, 'seed', ['sprig', 0x8fae4a, 0x8a7a4a], 12, { st: 4, seed: 'banana', d: 'ปลูกลงดิน ราว 4 วันเริ่มออกเครือ' }),
  I('manure', 'ปุ๋ยคอก', .4, 'mat', ['heap', 0x5a4128], 8, { st: 10, d: 'ใส่แปลงผัก นาข้าว หรือโคนต้น พืชโตเร็วขึ้นครึ่งเท่าไปสองวัน' }),
  // สัตว์เป็น ๆ
  I('l_hen', 'แม่ไก่เป็น ๆ', 1.6, 'food', ['bird', 0xb0642e, 0xd8a03a], 120, { d: 'ปล่อยใกล้เล้าไก่ มันจะอยู่กับเราและออกไข่ให้ หรือใช้มีดเชือดเอาเนื้อที่หน้าสูตร' }),
  I('l_rooster', 'ไก่ตัวผู้เป็น ๆ', 1.8, 'food', ['bird', 0x8a2f1c, 0x1f4a3a], 130, { d: 'เลี้ยงคู่กับแม่ไก่ในเล้าเดียวกัน ให้อาหารให้พอ เดี๋ยวมีลูกไก่' }),
  I('l_duck', 'เป็ดเป็น ๆ', 1.8, 'food', ['bird', 0xe8e2d0, 0xe0a030], 140, { d: 'ปล่อยใกล้เล้า ออกไข่เหมือนไก่ เลี้ยงสองตัวขึ้นไปจะมีลูกเป็ด' }),
  // จากน้ำ
  I('catfish', 'ปลาดุก', .5, 'food', ['fish', 0x4a4640, 0x3a3630], 35, { st: 4, spoil: 44, raw: true, eat: { h: 13, sick: 45, time: 3 }, d: 'ชอบออกหากินตอนกลางคืนในคลองและนา' }),
  I('snakehead', 'ปลาช่อน', .7, 'food', ['fish', 0x5f6a4a, 0x3f4a34], 45, { st: 4, spoil: 40, raw: true, eat: { h: 16, sick: 45, time: 3 }, d: 'ปลานาตัวอวบ เนื้อแน่น ทำแกงหรือตากแห้งก็ได้' }),
  I('prawn', 'กุ้งแม่น้ำ', .25, 'food', ['prawn', 0x7fa0b0, 0x4a7fb0], 40, { st: 6, spoil: 26, raw: true, eat: { h: 8, sick: 45, time: 2.5 }, d: 'ติดเบ็ดตอนกลางคืนริมแม่น้ำ' }),
  I('crab', 'ปูนา', .15, 'food', ['crab', 0x7a4a34, 0x9a5a3a], 12, { st: 8, spoil: 60, raw: true, eat: { h: 5, sick: 50, time: 2.5 }, d: 'งมได้ในนาที่มีน้ำขัง ใส่ส้มตำก็อร่อย' }),
  I('worm', 'ไส้เดือน', .02, 'mat', ['worm', 0xb0685a], 2, { st: 20, d: 'เกี่ยวเบ็ดหรือใส่ในลอบ ปลากินดีกว่าเดิมมาก' }),
];
/** พืชในแปลง */
export const FARM_CROPS: Record<string, { n: string; hours: number; out: string; yield: [number, number]; seed: string; color: number }> = {
  basil: { n: 'กะเพรา', hours: 36, out: 'basil', yield: [4, 7], seed: 's_basil', color: 0x2e7d46 },
  eggplant: { n: 'มะเขือ', hours: 60, out: 'eggplant', yield: [4, 7], seed: 's_eggplant', color: 0xb9d08a },
  longbean: { n: 'ถั่วฝักยาว', hours: 50, out: 'longbean', yield: [4, 8], seed: 's_longbean', color: 0x6fa243 },
  rice: { n: 'ข้าว', hours: 90, out: 'paddy', yield: [8, 12], seed: 'paddy', color: 0xd8b45a },
};
/** ไม้ยืนต้นที่ปลูกเอง: ชื่อ ชั่วโมงกว่าจะโต วัตถุตอนโตแล้ว และของที่ใช้ปลูก */
export const FARM_TREES: Record<string, { n: string; hours: number; obj: string; seed: string }> = {
  papaya: { n: 'มะละกอ', hours: 96, obj: 'papayat', seed: 's_papaya' },
  lime: { n: 'มะนาว', hours: 144, obj: 'limet', seed: 's_lime' },
  banana: { n: 'กล้วย', hours: 90, obj: 'banana', seed: 's_banana' },
};
/** ผลของต้นที่ปลูก: ของ น้อยสุด มากสุด ชั่วโมงกว่าจะออกใหม่ ชื่อปุ่ม */
export const FARM_FRUIT: Record<string, [string, number, number, number, string]> = { papayat: ['papaya', 2, 4, 48, 'เก็บมะละกอ'], limet: ['lime', 5, 9, 54, 'เก็บมะนาว'] };

// ───────────── วัตถุในโลก ─────────────
export const FARM_OBJS: ObjDef[] = [
  O('sapling', 'ต้นอ่อน', 1, 1, .6, 0, 0),
  O('papayat', 'ต้นมะละกอ', 1, 1, 3, 2, .12),
  O('limet', 'ต้นมะนาว', 1, 1, 2, 2, .2),
  O('ricefield', 'นาข้าว', 1, 1, .4, 0, 0),
  O('coop', 'เล้าไก่', 2, 2, 1.5, 1, .12),
  O('fishtrap', 'ลอบดักปลา', 1, 1, .5, 0, 0),
];

// ───────────── สิ่งที่สร้างได้ ─────────────
export const FARM_BUILDS: Build[] = [
  B('riceplot', 'นาข้าว', 'ดำข้าวในนาที่มีน้ำขัง ไม่ต้องรดน้ำ พอรวงเหลืองเกี่ยวด้วยเคียว', 3, [['paddy', 2]], 'ricefield', '@paddy', { xp: 5, one: false }),
  B('t_papaya', 'ปลูกมะละกอ', 'ปลูกบนดินหรือหญ้า ราว 4 วันเริ่มมีลูก แล้วออกลูกเรื่อย ๆ', 5, [['s_papaya', 1]], 'sapling', '@papaya', { tools: ['dig'] }),
  B('t_lime', 'ปลูกมะนาว', 'ปลูกบนดินหรือหญ้า ราว 6 วันเริ่มมีลูก แล้วออกลูกเรื่อย ๆ', 5, [['s_lime', 1]], 'sapling', '@lime', { tools: ['dig'] }),
  B('t_banana', 'ปลูกกล้วย', 'ขุดหน่อจากกอกล้วยมาปลูกบนดินหรือหญ้า ราว 4 วันเริ่มออกเครือ', 5, [['s_banana', 1]], 'sapling', '@banana', { tools: ['dig'] }),
  B('coop', 'เล้าไก่', 'ไก่และเป็ดที่ปล่อยใกล้เล้าจะอยู่ประจำ ไม่หนีคน ให้อาหารแล้วไข่ดกขึ้น ได้ปุ๋ยด้วย เลี้ยงได้ 8 ตัว', 12, [['bamboo', 6], ['plank', 3], ['nails', 8]], 'coop', '@egg', { tools: ['hammer'], xp: 24 }),
  B('fishtrap', 'ลอบดักปลา', 'วางในน้ำริมตลิ่งหรือในนา ทิ้งไว้ข้ามวันแล้วกลับมากู้ ใส่ไส้เดือนหรือข้าวแล้วปลาเข้าเร็วขึ้น', 8, [['bamboo', 4], ['rope', 1]], 'fishtrap', '@fish', { tools: ['knife'], xp: 12 }),
];

// ───────────── สูตร ─────────────
export const FARM_RECIPES: Recipe[] = [
  C('rice', 1, 5, [['paddy', 5]], { id: 'pound', tab: 'craft', skill: 'farm', xp: 4, note: 'ตำข้าวเปลือกให้เป็นข้าวสาร' }),
  C('chicken', 1, 4, [['l_hen', 1]], { id: 'cut_hen', tools: ['knife'], xp: 4, note: 'เชือดแม่ไก่เอาเนื้อ' }),
  C('chicken', 1, 4, [['l_rooster', 1]], { id: 'cut_rooster', tools: ['knife'], xp: 4, note: 'เชือดไก่ตัวผู้เอาเนื้อ' }),
  C('duckm', 1, 4, [['l_duck', 1]], { id: 'cut_duck', tools: ['knife'], xp: 4, note: 'เชือดเป็ดเอาเนื้อ' }),
];

// ───────────── ของเหล่านี้ไปโผล่ที่ไหนบ้าง ─────────────
export const FARM_LOOT: Record<string, [string, number, number?, number?][]> = {
  market: [['basil', 5, 2, 5], ['eggplant', 5, 2, 5], ['longbean', 5, 2, 5], ['papaya', 4, 1, 2], ['lime', 6, 2, 6], ['s_basil', 2, 2, 6], ['s_eggplant', 2, 2, 6], ['s_longbean', 2, 2, 6]],
  fridge: [['basil', 3, 1, 3], ['eggplant', 3, 1, 3], ['longbean', 3, 1, 3], ['lime', 4, 1, 4], ['papaya', 2]],
  hardware: [['s_basil', 1.5, 3, 8], ['s_eggplant', 1.5, 3, 8], ['s_longbean', 1.5, 3, 8], ['s_papaya', 1.5, 2, 4], ['s_lime', 1], ['manure', 2, 2, 5]],
  rice: [['paddy', 8, 6, 20], ['s_basil', 1, 2, 5], ['s_longbean', 1, 2, 5]],
  c_farmer: [['paddy', 4, 4, 10], ['s_eggplant', 2, 2, 4], ['s_longbean', 2, 2, 4], ['s_papaya', 1, 1, 2]],
};
