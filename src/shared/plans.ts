/**
 * แปลนอาคารวาดด้วยตัวอักษรแบบความละเอียดสองเท่า:
 *   แถวคู่/คอลัมน์คู่ = ขอบ (ผนัง - |, หน้าต่าง w, ประตู d, ประตูล็อก L, ช่องเปิด o, ประตูม้วน s, กระจก g, ลูกกรง x)
 *   แถวคี่และคอลัมน์คี่ = ช่องพื้น ใส่ตัวอักษรของเฟอร์นิเจอร์หรือจุด
 * ด้านล่างของภาพคือหน้าอาคารเสมอ ตัวสร้างเมืองจะหมุน/กลับด้านให้เอง
 */
import { PACKS } from './packs';
import { MORE } from './plans2';

export const LEGEND: Record<string, string> = {
  b: 'bed1', B: 'bed2', W: 'wardrobe', r: 'drawer', S: 'sofa', V: 'tv', T: 'table2', t: 'table1', h: 'stool', D: 'desk',
  F: 'fridge', K: 'counter', O: 'stove', s: 'sink', L: 'toilet', l: 'washb', J: 'tub', M: 'washer', p: 'plant', f: 'fan', A: 'altar',
  H: 'shelf', C: 'cooler', X: 'cashier', c: 'crate', x: 'boxes', R: 'sacks', a: 'rack', P: 'pcdesk', q: 'bchair', v: 'vending', n: 'noodlecart',
  k: 'locker', G: 'gunrack', e: 'filecab', E: 'hbed', m: 'medcab', N: 'bench', i: 'sdesk', Q: 'board', Y: 'reception',
  u: 'toolcab', U: 'workbench', y: 'tires', Z: 'lumber', g: 'barrel', I: 'hshelf', j: 'jar', '@': 'radio', '#': 'stall', $: 'cart',
  z: 'rug',
};

/** บ้านคนอยู่ ทั้งบ้านปูนในเมืองและบ้านไม้นอกเมือง */
export const isHome = (kind: string): boolean => kind.startsWith('house') || kind.startsWith('farm') || kind === 'headman';
export interface Plan {
  rows: string[]; floor: number; roof: 'gable' | 'hip' | 'flat' | 'temple' | 'shed' | 'canopy' | 'hall';
  floors?: number; walls: number[]; roofs: number[]; inner?: number[]; names?: string[]; signs?: number[];
  loot?: Record<string, string>; zomb: number;
  /** ผนังไม่ใช่ปูนฉาบ · warm บ้านหรือห้องพัก: ไฟสีอุ่นและมีผ้าม่าน · glass ประตูหน้าเป็นกระจก */
  wall?: 'plank' | 'steel' | 'brick'; warm?: boolean; glass?: boolean;
  /** มืดทั้งวัน ไม่มีไฟเพดาน (ถ้ำ) */
  dark?: boolean;
}
const P = (s: string): string[] => s.split('\n').map(l => l.trimEnd()).filter(l => l.length);

const WALLS = [0xe9dcc0, 0xcfe0d2, 0xd3dfe6, 0xe8cdb6, 0xe6d9a8, 0xd9c9c4, 0xc9d3c0, 0xe4e0d6];
const ROOFS = [0xa8492e, 0x7a3b2c, 0x3f6e55, 0x4c5f73, 0x8a5a3a, 0x6f7a80];
const SHOPW = [0xd9d2c2, 0xc9bda6, 0xbfc7c4, 0xd4c3b0, 0xb9b3a5, 0xd8cdb0, 0xc4b7ab];

export const PLANS: Record<string, Plan> = {
  house1: {
    floor: 6, roof: 'gable', walls: WALLS, roofs: ROOFS, zomb: 1.1,
    rows: P(`
+-+w+-+-+-+-+w+-+
|B B . W W|J . L|
+ + + + + + + + +
|B B . . .|. . l|
+ + + + + +-+d+-+
wr . . . .|F . K|
+-+-+-+d+-+ + + +
|V . . . .o. . Kw
+ + + + + + + + +
|. T T . .|. . s|
+ + + + + + + + +
wS S . . .|t . O|
+ + + + + + + + +
|. . z z p|h . .d
+-+w+-+d+-+-+w+-+
`) },
  house2: {
    floor: 6, roof: 'hip', walls: WALLS, roofs: ROOFS, zomb: 1.5,
    rows: P(`
+-+w+-+-+-+-+w+-+-+-+
|B B . . r|b . . W W|
+ + + + + + + + + + +
|B B . . .|b . . . r|
+ + + + + + + + + + +
|W W . . .|. . . . .|
+-+-+-+d+-+-+-+d+-+-+
|J . l|. . . . . . F|
+ + + + + + + + + + +
|L . .d. . . . t h K|
+-+w+-+ + + + + + + +
wS S . . . . . h . sw
+ + + + + + + + + + +
|. . . . . . . . . O|
+ + + + + + + + + + +
|V . f . . . p A A .d
+-+w+-+-+d+-+-+-+w+-+
`) },
  house3: {
    floor: 5, roof: 'gable', walls: WALLS, roofs: ROOFS, zomb: 1.9,
    rows: P(`
+-+w+-+-+-+w+-+-+-+w+-+-+
|B B . r|b . . r|J . l L|
+ + + + + + + + + + + + +
|B B . .|b . . .|. . . M|
+ + + + + + + + +-+-+d+-+
|. . . .|. . W W|K O . F|
+ + + + + + + + + + + + +
|W W . .|. . . .|K . . .w
+-+-+d+-+-+d+-+-+ + + + +
|. . . . . . . .o. . . t|
+ + + + + + + + + + + + +
wS S . . . . . .|s . h .w
+ + + + + + + + +-+-+-+d+
|. . . z z . . D D . . .d
+ + + + + + + + + + + + +
|V . . z z . . . . . . p|
+ + + + + + + + + + + + +
|f . . . . . . . A A . .|
+-+w+-+-+d+-+-+w+-+-+w+-+
`) },
  shack: {
    floor: 6, roof: 'shed', walls: [0x9a8566, 0x8a7a5e, 0xa39070], roofs: [0x8d9499, 0x7d6a58, 0x9a7a62], inner: [0xb09a78], zomb: .8,
    rows: P(`
+-+w+-+-+w+-+
|b . . . . F|
+ + + + + + +
|b . . . . Kw
+ + + + + + +
wr . z z . O|
+ + + + + + +
|. . z z . s|
+ + + + + + +
|W W . . . J|
+ + + + + + +
|. . . . t h|
+-+w+-+d+-+-+
`) },
  mart: {
    floor: 5, roof: 'flat', walls: [0xe8ebe6], roofs: [0x9aa0a0], inner: [0xeef0ec], zomb: 3,
    names: ['24 มาร์ท', 'มาร์ทใกล้บ้าน'], signs: [0x1f7a4a, 0xd8621e],
    rows: P(`
+-+-+-+-+-+-+-+-+-+-+-+
|c x . . c|. L|. . . .d
+ + + + + + + + + + + +
|x . . . .|l .|x . . c|
+-+-+-+L+-+-+d+-+-+d+-+
|C C C . C C . . . . v|
+ + + + + + + + + + + +
|. . . . . . . . . . .|
+ + + + + + + + + + + +
|C . H H H . H H . . .|
+ + + + + + + + + + + +
|C . . . . . . . . . X|
+ + + + + + + + + + + +
|C . H H H . H H . . X|
+ + + + + + + + + + + +
|. . . . . . . . . . X|
+ + + + + + + + + + + +
|. . . . . . . . . . .|
+-+g+g+g+g+d+d+g+g+g+-+
`) },
  clinic: {
    floor: 5, roof: 'flat', floors: 2, walls: [0xe6ece8], roofs: [0x8f9a98], inner: [0xdfeae6], zomb: 7,
    names: ['โรงพยาบาลดงร้าง'], signs: [0x1f6f8f], loot: { desk: 'office', fridge: 'med' },
    rows: P(`
+-+w+-+w+-+w+-+-+-+w+-+w+-+-+w+-+-+-+-+w+
|E . E . E . E|. . E . . .|m m . m|. . L|
+ + + + + + + + + + + + + + + + + + + + +
|E . E . E . E|m . E . . .|. . . .|. . l|
+ + + + + + + + + + + + + + + + + +-+d+-+
|. . . . . . .|m . . . D D|m . . m|. . .|
+ + + + + + + + + + + + + + + + + + + + +
|. . . . . . .|. . . . h .|F . . m|. . L|
+-+-+-+d+-+-+-+-+-+d+-+-+-+-+L+-+-+-+d+-+
|. . . . . . . . . . . . . . . . . . . .d
+ + + + + + + + + + + + + + + + + + + + +
|N N . . . . N N . . . . N N . . . . . v|
+-+-+-+-+d+-+-+ + + + + +-+-+-+-+d+-+-+-+
|e . . . . . .|. . . . .|E . . . . . . e|
+ + + + + + + + + + + + + + + + + + + + +
|D D . h . . Ew. Y Y . .wE . . h . D D .|
+ + + + + + + + + + + + + + + + + + + + +
|. . . . . . E|. . . . .|. . . . . . . m|
+ + + + + + + + + + + + + + + + + + + + +
wp . . m . r .|p . . . p|m . . . . . p .w
+-+w+-+-+w+-+-+g+d+d+d+g+-+w+-+-+w+-+-+-+
`) },
  police: {
    floor: 5, roof: 'hip', walls: [0xd9c79a], roofs: [0x7a2f28, 0x5f3a30], inner: [0xe6dec6], zomb: 6,
    names: ['สถานีตำรวจภูธรดงร้าง'], signs: [0x8a2020], loot: { desk: 'office' },
    rows: P(`
+-+-+-+w+-+-+-+w+-+-+-+w+-+-+
|b . .|b . .|G G . G|k k k k|
+ + + + + + + + + + + + + + +
|b . L|b . L|. . . c|. . . .|
+x+L+x+x+L+x+-+-+L+-+-+d+-+-+
|. . . . . . . . . . . . . .d
+ + + + + + + + + + + + + + +
|N N . . . e e . . . . . . .|
+-+-+-+d+-+-+-+ + +-+-+d+-+-+
|D D . . . D D|. .|D D . . e|
+ + + + + + + + + + + + + + +
wh . . . . . h|. .|h . . . .w
+ + + + + + + + + + + + + + +
|. . . . . . .o. .|. . . . p|
+ + + + + + + + + +-+-+-+-+-+
wD D . . . D D|. . . . Y Y .w
+ + + + + + + + + + + + + + +
|. h . . . h .|. . . . . . .|
+ + + + + + + + + + + + + + +
|e e . . . . p|. . . . N N v|
+-+w+-+-+w+-+-+-+d+d+-+-+w+-+
`) },
  school: {
    floor: 11, roof: 'gable', walls: [0xe8d9b0], roofs: [0x3f6a8a, 0x8a4a34], inner: [0xdfe6cf], zomb: 5,
    names: ['โรงเรียนบ้านดงร้าง'], signs: [0x2f5f9a], loot: { desk: 'office', shelf: 'boxes', locker: 'electronics' },
    rows: P(`
+-+w+-+w+-+w+-+-+w+-+w+-+w+-+-+w+-+w+-+w+-+-+w+-+w+-+
|. . . . . . .|. . . . . . .|. . . . . . .|e e . D D|
+ + + + + + + + + + + + + + + + + + + + + + + + + + +
|Q . i . i . i|Q . i . i . i|Q . i . i . i|. . . h .|
+ + + + + + + + + + + + + + + + + + + + + + + + + + +
|Q . i . i . i|Q . i . i . i|Q . i . i . i|H . . . k|
+ + + + + + + + + + + + + + + + + + + + + + + + + + +
|Q . i . i . i|Q . i . i . i|Q . i . i . i|H . . . k|
+ + + + + + + + + + + + + + + + + + + + + + + + + + +
|D D . . . . x|D D . . . . x|D D . . . . x|. . . . .|
+-+w+d+-+w+-+-+-+w+d+-+w+-+-+-+w+d+-+w+-+-+-+w+d+-+-+
 . . . . . . . . . . . . . . . . . . . . . . . . . . 
+ + + + + + + + + + + + + + + + + + + + + + + + + + +
 . . . . N N . . . . . . N N . . . . . . . . N N . . 
+ + + + + + + + + + + + + + + + + + + + + + + + + + +
`) },
  temple: {
    floor: 9, roof: 'temple', walls: [0xf2efe6], roofs: [0xb8481f], inner: [0xb23a28], zomb: 0,
    names: ['วัดดงร้าง'], signs: [0xc8962c],
    rows: P(`
+-+-+-+-+-+-+-+-+-+
|. p . A A . p . .|
+ + + + + + + + + +
|. . . . . . . . .|
+ + + + + + + + + +
w. . . . . . . . .w
+ + + + + + + + + +
|. . z z . z z . .|
+ + + + + + + + + +
w. . z z . z z . .w
+ + + + + + + + + +
|. . . . . . . . .|
+ + + + + + + + + +
w. . z z . z z . .w
+ + + + + + + + + +
|. . z z . z z . .|
+ + + + + + + + + +
w. . . . . . . . .w
+ + + + + + + + + +
|N N . . . . . N N|
+ + + + + + + + + +
w. . . . . . . . .w
+ + + + + + + + + +
|. . . . . . . . .|
+-+-+w+-+d+-+w+-+-+
`) },
  sala: {
    floor: 11, roof: 'hip', walls: [0xe8dfc8], roofs: [0xa8492e], zomb: .4,
    rows: P(`
+ + + + + + +
 . . . . . . 
+ + + + + + +
 . N N . . . 
+ + + + + + +
 . . . . . . 
+ + + + + + +
 . . . N N . 
+ + + + + + +
 . . . . . . 
+ + + + + + +
`) },
  market: {
    floor: 11, roof: 'hall', walls: [0xc9c2b0], roofs: [0x5a7a72, 0x9a5a40], zomb: 9,
    names: ['ตลาดสดดงร้าง'], signs: [0xc8401e],
    rows: P(`
+ + + + + + + + + + + + + + + + + + + + +
 c . . . . . x . . . . . . x . . . . . R 
+ + + + + + + + + + + + + + + + + + + + +
 . . # # . # # . . . . . . # # . # # . . 
+ + + + + + + + + + + + + + + + + + + + +
 . . . . . . . . . . . . . . . . . . . . 
+ + + + + + + + + + + + + + + + + + + + +
 . . # # . # # . . . . . . # # . # # . . 
+ + + + + + + + + + + + + + + + + + + + +
 . . . . . . . . . . . . . . . . . . . . 
+ + + + + + + + + + + + + + + + + + + + +
 . . # # . # # . . . . . . # # . # # . . 
+ + + + + + + + + + + + + + + + + + + + +
 . . . . . . . . . . . . . . . . . . . . 
+ + + + + + + + + + + + + + + + + + + + +
 . . # # . # # . . . . . . # # . # # . . 
+ + + + + + + + + + + + + + + + + + + + +
 . . . . . . . . . . . . . . . . . . . . 
+ + + + + + + + + + + + + + + + + + + + +
 . . # # . # # . . . . . . # # . # # . . 
+ + + + + + + + + + + + + + + + + + + + +
 x . . . . . . . . . . . . . . . . . . c 
+ + + + + + + + + + + + + + + + + + + + +
`) },
  gasshop: {
    floor: 5, roof: 'flat', walls: [0xe8ebe6], roofs: [0x9aa0a0], zomb: 1.6,
    names: ['ปั๊มน้ำมันดงร้าง'], signs: [0x1f4f9a],
    rows: P(`
+-+-+-+w+-+-+-+-+
|x c . .|L .|L .|
+ + + + + + + + +
|. . . .|l .|l .|
+-+d+-+-+-+d+-+d+
|C . . . C|. . . 
+ + + + + + + + +
|C . H . C|. . . 
+ + + + + + + + +
|. . H . .|v . y 
+ + + + + + + + +
|X . . . .d. . . 
+-+g+g+g+-+ + + +
`) },
  canopy: { floor: 3, roof: 'canopy', walls: [0xf0f0ec], roofs: [0x1f4f9a, 0x1f8a5a], zomb: .8,
    rows: P(`
+ + + + + + + + + + +
 . . . . . . . . . . 
+ + + + + + + + + + +
 . . . . . . . . . . 
+ + + + + + + + + + +
 . . . . . . . . . . 
+ + + + + + + + + + +
 . . . . . . . . . . 
+ + + + + + + + + + +
 . . . . . . . . . . 
+ + + + + + + + + + +
 . . . . . . . . . . 
+ + + + + + + + + + +
`) },
  workshop: {
    floor: 11, roof: 'shed', walls: [0xa9b0b2, 0xb8a888], roofs: [0x7d868b, 0x8a6a50], inner: [0xb8bab4], zomb: 2.4,
    names: ['อู่ช่างเอก', 'ช่างหนุ่มการช่าง', 'อู่ลุงดำ'], signs: [0x2a5a9a, 0xb8321e], loot: { desk: 'tools' },
    rows: P(`
+-+w+-+-+-+w+-+-+-+w+-+
|U U . u . U U|b . D D|
+ + + + + + + + + + + +
|. . . . . . .|b . . .|
+ + + + + + + +-+-+d+-+
|y . . . . . . . . . u|
+ + + + + + + + + + + +
wy . . . . . . . . . uw
+ + + + + + + + + + + +
|. . . . . . . . . . g|
+ + + + + + + + + + + +
|c . . . . . . . . . g|
+ + + + + + + + + + + +
|. . . . . . . . . . .|
+-+s+s+s+s+-+s+s+s+s+-+
`) },
  hardware: {
    floor: 11, roof: 'shed', walls: [0xbcb7a6], roofs: [0x7d868b, 0x9a5a40], inner: [0xc9c4b2], zomb: 2.6,
    names: ['ดงร้างวัสดุก่อสร้าง', 'เฮียเม้งค้าวัสดุ'], signs: [0xb8321e, 0x1f5f8f],
    rows: P(`
+-+-+w+-+-+-+w+-+-+-+w+-+-+
|Z Z Z . Z Z Z . Z Z Z . .d
+ + + + + + + + + + + + + +
|. . . . . . . . . . . . c|
+ + + + + + + + + + + + + +
|I I . I I . I I . . . . c|
+ + + + + + + + + + + + + +
w. . . . . . . . . . . . .w
+ + + + + + + + + + + + + +
|I I . I I . I I . . . . u|
+ + + + + + + + + + + + + +
|. . . . . . . . . . . . u|
+ + + + + + + + + + + + + +
|I I . I I . I I . . X . .|
+ + + + + + + + + + + + + +
|. . . . . . . . . . X . .|
+ + + + + + + + + + + + + +
|g . . . . . . . . . . . p|
+-+w+-+s+s+s+s+s+s+-+-+w+-+
`) },
  warehouse: {
    floor: 11, roof: 'hall', walls: [0x9a9488, 0x8f9a96], roofs: [0x7a6a5c, 0x6f7a80], inner: [0xa8a294], zomb: 3.5,
    names: ['โรงสีข้าวดงร้าง'], signs: [0x7a5a2a],
    rows: P(`
+-+-+-+w+-+-+-+w+-+-+-+w+-+-+-+
|R . R R . c c . c c . . D D e|
+ + + + + + + + + + + + + + + +
|R . R R . c . . . c . . h . .d
+ + + + + + + + + + + + + + + +
|. . . . . . . . . . . . . . .|
+ + + + + + + + + + + + + + + +
|R . R R . x x . c c . . . . .|
+ + + + + + + + + + + + + + + +
|R . R R . x . . c . . . . . Uw
+ + + + + + + + + + + + + + + +
w. . . . . . . . . . . . . . U|
+ + + + + + + + + + + + + + + +
|. . . . . . . . . . . . . . .|
+ + + + + + + + + + + + + + + +
|R . . . . . . . . . . . . g g|
+ + + + + + + + + + + + + + + +
|R . . . . . . . . . . . . . y|
+-+-+w+-+s+s+s+-+s+s+s+-+w+-+-+
`) },
  office: {
    floor: 9, roof: 'temple', walls: [0xe9e2cc], roofs: [0x8a2f22, 0x2f5f4a], inner: [0xe6dec6], zomb: 4,
    names: ['ที่ว่าการอำเภอดงร้าง'], signs: [0x7a5a1a], loot: { desk: 'office' },
    rows: P(`
+-+w+-+w+-+-+w+-+w+-+-+-+w+-+-+w+-+
|@ @ . k|e e . e e|D D . . .|J . L|
+ + + + + + + + + + + + + + + + + +
|. . . .|. . . . .|. h . . .|. . l|
+ + + + + + + + + + + + + + +-+d+-+
wD D . .|D D . D D|e . . p .|. . .d
+-+-+d+-+-+-+d+-+-+-+-+d+-+-+ + + +
|. . . . . . . . . . . . . . . . .|
+ + + + + + + + + + + + + + + + + +
|N N . . . . . . . . . . . . . N N|
+ + + + + +-+-+-+o+-+-+-+ + + + + +
|D D . . .|. . . . . . .|. . . D D|
+ + + + + + + + + + + + + + + + + +
wh . . . . . . Y Y Y Y . . . . . hw
+ + + + + + + + + + + + + + + + + +
|D D . . . . . . . . . . . . . D D|
+ + + + + + + + + + + + + + + + + +
wh . . . . . . . . . . . . . . . hw
+ + + + + + + + + + + + + + + + + +
|p e . . . N N . . . N N . . . e p|
+-+w+-+w+-+-+-+d+d+d+-+-+-+w+-+w+-+
`) },
};

// ───── ตึกแถว: ส่วนหลังร้าน + หน้าร้านแต่ละประเภท (กว้าง 5) ─────
const BACKS = [P(`
+-+w+-+w+d+
|J L|K O .|
+ + + + + +
|. l|s . .|
+d+-+-+o+-+
|. . . . x|
+ + + + + +
|. b b . r|
+-+-+-+d+-+
`), P(`
+-+w+-+w+d+
|L J|O K .|
+ + + + + +
|. .|F . .|
+-+d+-+o+-+
|. . . . x|
+ + + + + +
|b b . . r|
+-+-+-+d+-+
`)];
const FRONTS: Record<string, { rows: string[]; names: string[]; signs: number[]; loot?: Record<string, string>; zomb: number }> = {
  grocery: { zomb: 1.3, names: ['ร้านชำป้าแดง', 'เจ๊หมวยพาณิชย์', 'ร้านลุงหนวด', 'มิตรภาพของชำ'], signs: [0xb8321e, 0x1f6f4a, 0x2a5a9a],
    rows: P(`
|H . . . C|
+ + + + + +
|H . H . C|
+ + + + + +
|H . H . C|
+ + + + + +
|H . H . .|
+ + + + + +
|H . . . X|
+ + + + + +
|R . . . .|
+s+s+s+s+s+`) },
  noodle: { zomb: 1.6, names: ['ก๋วยเตี๋ยวเรือ', 'ข้าวมันไก่เฮียอ้วน', 'ตามสั่งป้าน้อย', 'ข้าวแกงแม่ศรี'], signs: [0xc8401e, 0xd8902a, 0x1f6f4a], loot: { cooler: 'cooler' },
    rows: P(`
|F s K . .|
+ + + + + +
|. . . . .|
+ + + + + +
|h t h . C|
+ + + + + +
|. . . t h|
+ + + + + +
|h t h . .|
+ + + + + +
|n n . . f|
+s+s+s+s+s+`) },
  barber: { zomb: 1, names: ['ตัดผมชายช่างต้อม', 'เสริมสวยพี่นก'], signs: [0x9a2f6a, 0x2a5a9a], loot: { counter: 'bath', shelf: 'bath' },
    rows: P(`
|K . . . H|
+ + + + + +
|K q . . .|
+ + + + + +
|K . . . N|
+ + + + + +
|K q . . N|
+ + + + + +
|K . . . .|
+ + + + + +
|p . . . f|
+s+s+s+s+s+`) },
  electronics: { zomb: 1.1, names: ['ช่างแดงซ่อมทีวี', 'ดงร้างอิเล็กทรอนิกส์'], signs: [0x2a5a9a, 0xd8902a], loot: { shelf: 'electronics', counter: 'electronics', boxes: 'electronics' },
    rows: P(`
|H . V . x|
+ + + + + +
|H . . . H|
+ + + + + +
|H . x . H|
+ + + + + +
|H . . . H|
+ + + + + +
|. . . X K|
+ + + + + +
|V . . . .|
+s+s+s+s+s+`) },
  clothes: { zomb: 1, names: ['ร้านเสื้อผ้าน้องฟ้า', 'ห้องเสื้อสมศรี'], signs: [0x9a2f6a, 0x1f6f6a], loot: { shelf: 'clothes', boxes: 'clothes' },
    rows: P(`
|H . a . H|
+ + + + + +
|H . . . H|
+ + + + + +
|. . a . .|
+ + + + + +
|a . . . a|
+ + + + + +
|. . a . .|
+ + + + + +
|X . . . a|
+s+s+s+s+s+`) },
  pharmacy: { zomb: 1.2, names: ['ร้านขายยาเภสัชดงร้าง', 'หมอยาบ้านดง'], signs: [0x1f7a4a], loot: { shelf: 'med', counter: 'med' },
    rows: P(`
|m m . . m|
+ + + + + +
|. . . . .|
+ + + + + +
|X X X . X|
+ + + + + +
|. . . . .|
+ + + + + +
|H . . . H|
+ + + + + +
|p . . . N|
+s+s+s+s+s+`) },
  netcafe: { zomb: 2, names: ['ร้านเกมโปรเพลเยอร์', 'เน็ตคาเฟ่ 99'], signs: [0x4a2f9a, 0x1f6f8f], loot: { shelf: 'shop' },
    rows: P(`
|P . . . P|
+ + + + + +
|P h . h P|
+ + + + + +
|P h . h P|
+ + + + + +
|P h . h P|
+ + + + + +
|. . . . X|
+ + + + + +
|C . . . .|
+s+s+s+s+s+`) },
  motorshop: { zomb: 1.2, names: ['ซ่อมมอเตอร์ไซค์พี่บอย', 'ยางยนต์ ปะยาง'], signs: [0xb8321e, 0x2a5a9a], loot: { shelf: 'tools' },
    rows: P(`
|U U . . u|
+ + + + + +
|. . . . H|
+ + + + + +
|y . . . .|
+ + + + + +
|y . . . g|
+ + + + + +
|y . . . .|
+ + + + + +
|. . . . .|
+s+s+s+s+s+`) },
  coffin: { zomb: .8, names: ['สังฆภัณฑ์ไพศาล', 'ดอกไม้สดป้าพร'], signs: [0xb8902a], loot: { shelf: 'boxes' },
    rows: P(`
|H . c . H|
+ + + + + +
|H . . . H|
+ + + + + +
|H . x . H|
+ + + + + +
|. . . . .|
+ + + + + +
|p . p . X|
+ + + + + +
|p . p . .|
+s+s+s+s+s+`) },
};
export const SHOPS = Object.keys(FRONTS);
for (const k of SHOPS) {
  const f = FRONTS[k];
  BACKS.forEach((b, i) => {
    PLANS[`${k}${i}`] = {
      rows: [...b, ...f.rows], floor: 5, roof: 'flat', floors: 2, walls: SHOPW, roofs: [0x8a8a84, 0x7d7a72],
      inner: [0xd8d2c2, 0xc9d4cc, 0xd9cdb8], names: f.names, signs: f.signs, loot: f.loot, zomb: f.zomb,
    };
  });
}
// บ้านไม้นอกเมืองใช้แปลนเดียวกับบ้านในเมือง
const FARM = { walls: [0x9a7a56, 0x866848, 0xa88a62, 0x8f8468, 0x7c6a50], inner: [0xb8986c, 0xc0a478, 0xc9b48a], roofs: [0x8d6a52, 0x7a3b2c, 0x6f7a80, 0x9a6248, 0x3f6e55] };
PLANS.farma = { ...PLANS.house1, ...FARM }; PLANS.farmb = { ...PLANS.house2, ...FARM }; PLANS.headman = { ...PLANS.house3, ...FARM, names: ['ที่ทำการผู้ใหญ่บ้าน'], signs: [0x2f5f3a] };
PLANS.boatshop = { ...PLANS.workshop, walls: [0x8a9a98, 0x9a8a72], names: ['อู่ซ่อมเรือท่าดง'], signs: [0x1f4f6a] };
PLANS.salab = { ...PLANS.sala, roofs: [0x7a3b2c, 0x8d6a52] };
Object.assign(PLANS, MORE);
for (const p of PACKS) { Object.assign(LEGEND, p.legend); Object.assign(PLANS, p.plans); }
for (const k in PLANS) {
  const r = PLANS[k].rows, w = r[0].length;
  if (w % 2 !== 1 || r.length % 2 !== 1) throw new Error(`plan ${k}: size ${w}x${r.length}`);
  r.forEach((l, i) => { if (l.length !== w) PLANS[k].rows[i] = l.length < w && !/\S/.test(l.slice(w)) ? l.padEnd(w) : (() => { throw new Error(`plan ${k} row ${i}: ${l.length} != ${w}: ${l}`); })(); });
}
