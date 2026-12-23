/** แปลนอาคารของพื้นที่รอบนอก: ค่ายทหาร ท่าเรือ โรงงาน หมู่บ้าน ป่า (วิธีอ่านแปลนอยู่ใน plans.ts) */
import type { Plan } from './plans';

const P = (s: string): string[] => s.split('\n').map(l => l.trimEnd()).filter(l => l.length);
/** อาคารห้องเดียว: ขอบบน แถวละ [ขอบซ้าย ช่องพื้น ขอบขวา] ขอบล่าง เขียนติดกันไม่ต้องเว้น */
const box = (top: string, rows: string[], bottom: string): string[] => {
  const n = rows[0].length - 2, edge = (s: string): string => '+' + [...s].map(c => c + '+').join(''), gap = edge(' '.repeat(n));
  return [edge(top), ...rows.flatMap((r, i) => { const l = r[0] + [...r.slice(1, -1)].join(' ') + r[n + 1]; return i ? [gap, l] : [l]; }), edge(bottom)];
};
/** โรงโล่งไม่มีผนัง */
const open = (rows: string[]): string[] => box(' '.repeat(rows[0].length), rows.map(r => ` ${r} `), ' '.repeat(rows[0].length));

const WOODW = [0x9a7a56, 0x866848, 0xa88a62, 0x74583e, 0x8f8468], WOODI = [0xb8986c, 0xa8865c, 0xc0a478], RUST = [0x8d6a52, 0x7a6a5c, 0x6f7a80, 0x9a6248, 0x7d868b];
const ARMYW = [0x7c8560, 0x868c6a], ARMYR = [0x5a6446, 0x4c553c], ARMYI = [0xc9c8ac, 0xbfc2a6], ARMYS = [0x3f4a2c];
const PORTW = [0x6f8f9c, 0x8a9a98, 0x9a8a72], PORTR = [0x58707c, 0x7a5a4a, 0x6f7a80];

export const MORE: Record<string, Plan> = {
  // ───── ค่ายทหาร ─────
  barrack: { floor: 11, roof: 'gable', walls: ARMYW, roofs: ARMYR, inner: ARMYI, zomb: 5, loot: { locker: 'army' },
    rows: P(`
+-+w+-+w+-+w+-+w+-+w+-+w+-+w+
|b b . b b . b b . b b . k k|
+ + + + + + + + + + + + + + +
|b b . b b . b b . b b . . .|
+ + + + + + + + + + + + + + +
|. . . . . . . . . . . . . .d
+ + + + + + + + + + + + + + +
d. . . . . . . . . . . . . .|
+ + + + + + + + + + + + + + +
|b b . b b . b b . b b . . .|
+ + + + + + + + + + + + + + +
|b b . b b . b b . b b . k k|
+-+w+-+w+-+d+-+w+-+w+-+w+-+w+
`) },
  armyhq: { floor: 11, roof: 'hip', walls: ARMYW, roofs: ARMYR, inner: ARMYI, zomb: 5, names: ['กองบังคับการชั่วคราว'], signs: ARMYS, loot: { desk: 'office', locker: 'army' },
    rows: P(`
+-+w+-+-+w+-+-+-+w+-+-+w+-+-+-+
|e e . D D e|G . k|D D . e|B B|
+ + + + + + + + + + + + + + + +
|. . . h . .|. . k|. h . .|B B|
+ + + + + + + + + + + + + + + +
|T T . . . .|c . .|. . . .d. r|
+-+-+-+-+-+d+-+L+-+-+d+-+-+-+-+
|. . . . . . . . . . . . . . .d
+ + + + + + + + + + + + + + + +
|N N . . . . . . . . . . . N N|
+-+-+-+d+-+-+ + + +-+-+-+d+-+-+
|D D . . D D|. . .|D D . . D D|
+ + + + + + + + + + + + + + + +
wh . . . . h|. . .|h . . . . hw
+ + + + + + + + + + + + + + + +
|e . . . . k|p . p|k . . . . e|
+-+w+-+-+w+-+-+d+-+-+w+-+-+w+-+
`) },
  armory: { floor: 11, roof: 'flat', walls: [0x8a8c7c], roofs: [0x6f7264], inner: [0xa9ab98], zomb: 3, names: ['คลังอาวุธ'], signs: ARMYS, loot: { crate: 'ammo', locker: 'army' },
    rows: P(`
+-+-+-+-+-+-+-+-+
|G G . G G . G G|
+ + + + + + + + +
|. . . . . . . .|
+ + + + + + + + +
|c c . c c . . c|
+-+-+x+x+x+x+L+-+
|. . . . . . . .|
+ + + + + + + + +
|D D . k k . . e|
+-+-+w+-+-+-+L+-+
`) },
  mess: { floor: 11, roof: 'gable', walls: ARMYW, roofs: ARMYR, inner: ARMYI, zomb: 3.5, names: ['โรงเลี้ยง'], signs: ARMYS, loot: { crate: 'army', boxes: 'army' },
    rows: P(`
+-+w+-+-+w+-+-+-+w+-+-+w+
|K O O s|F F . x R R c .d
+ + + + + + + + + + + + +
|K . . .o. . . . . . . .|
+ + + + + + + + + + + + +
|K K . K|. . . . . . . v|
+-+-+-+-+ + + + + + + + +
|. . . . . . . . . . . .|
+ + + + + + + + + + + + +
wT T . T T . T T . T T .w
+ + + + + + + + + + + + +
|N N . N N . N N . N N .|
+ + + + + + + + + + + + +
wT T . T T . T T . T T .w
+ + + + + + + + + + + + +
|. . . . . . . . . . . .|
+-+w+-+-+d+d+-+-+w+-+-+w+
`) },
  infirm: { floor: 5, roof: 'hip', walls: [0xc6cbb4], roofs: ARMYR, inner: [0xdfe6da], zomb: 4, names: ['หน่วยพยาบาลสนาม'], signs: [0x1f6f4a], loot: { desk: 'office', fridge: 'med' },
    rows: P(`
+-+w+-+w+-+w+-+-+w+-+
|E . E . E . E|m . m|
+ + + + + + + + + + +
|E . E . E . E|. . .|
+ + + + + + + +-+d+-+
|. . . . . . . . . .d
+ + + + + + + + + + +
|m . . . . N N . . .|
+ + + + + +-+-+-+d+-+
|D D . . p|L . . . F|
+ + + + + + + + + + +
wh . . . .|l . . . sw
+-+w+-+d+-+-+w+-+-+-+
`) },
  motorpool: { floor: 11, roof: 'shed', walls: [0x7f866c], roofs: [0x5a6446], inner: [0xa4a88e], zomb: 3, names: ['โรงซ่อมรถ'], signs: ARMYS,
    rows: box('--w---w---w---', ['|UU.u.u.yy.gg.c|', '|..............|', 'w..............w', '|..............|', 'w..............w', '|..............|'], '-ssss-ssss--d-') },
  // ───── ท่าเรือ ─────
  portwh: { floor: 11, roof: 'hall', walls: PORTW, roofs: PORTR, inner: [0xa8a294], zomb: 4, names: ['โกดังท่าเรือ ก', 'โกดังท่าเรือ ข', 'โกดังท่าเรือ ค'], signs: [0x1f4f6a], loot: { crate: 'cargo', boxes: 'cargo' },
    rows: box('--w---w---w----', ['|cc.cc.xx.cc.DDe|', '|c..c..x..c..h..d', '|...............|', 'w.cc.cc.xx.cc...w', '|.c..c..x..c....|', '|...............|', 'wRR.RR.....ZZZ..w', '|R.............g|'], '-ssss--w-ssss--') },
  portoffice: { floor: 5, roof: 'flat', walls: [0xdcd8c6], roofs: [0x8a8a84], inner: [0xe2e0d0], zomb: 2.5, names: ['สำนักงานท่าเรือดงใต้'], signs: [0x1f4f6a], loot: { desk: 'office' },
    rows: P(`
+-+w+-+-+w+-+-+w+-+
|D D . e|e . . D D|
+ + + + + + + + + +
|h . . .|. . . h k|
+-+-+d+-+-+d+-+-+-+
|. . . . . . . . .d
+ + + + + + + + + +
wY Y . . . . . N N|
+ + + + + + + + + +
|. . . . . . . . vw
+-+w+-+d+d+-+-+w+-+
`) },
  icehouse: { floor: 11, roof: 'shed', walls: [0xb9ccd0], roofs: [0x7d868b], inner: [0xc4d4d6], zomb: 2.5, names: ['โรงน้ำแข็งท่าดง'], signs: [0x2a6a9a], loot: { cooler: 'fishery' },
    rows: P(`
+-+-+-+-+-+-+w+-+-+-+
|C C C C C C|. . c c|
+ + + + + + + + + + +
|. . . . . .|. . . .|
+ + + + + + + + + + +
|C . C C . .o. . . .|
+ + + + + + + + + + +
|C . C C . C|. . . .w
+-+-+-+-+-+-+ + + + +
|. . . . . . . . . c|
+ + + + + + + + + + +
w. # # . # # . . . cw
+ + + + + + + + + + +
|. . . . . . . X . .|
+-+s+s+s+s+-+-+w+d+-+
`) },
  fishmkt: { floor: 11, roof: 'hall', walls: [0xb8bcb0], roofs: [0x4a7a8a, 0x5a7a72], zomb: 4, names: ['สะพานปลาดงใต้'], signs: [0x1f5f8a], loot: { stall: 'fishery' },
    rows: open(['.##.##..##.##.', '..............', '.##.##..##.##.', '..............', '.##.##..##.##.', '..............', 'c.........x..c']) },
  fisher: { floor: 6, roof: 'gable', walls: WOODW, roofs: RUST, inner: WOODI, zomb: 1.1, loot: { crate: 'fishery' },
    rows: P(`
+-+w+-+-+w+-+-+
|b . r|K O s F|
+ + + + + + + +
|b . .o. . . .w
+-+d+-+ + + + +
w. . . . . . .|
+ + + + + + + +
|W W . z z . J|
+ + + + + + + +
|c . . z z . L|
+-+w+-+d+-+w+-+
`) },
  // ───── โรงงานอาหารสัตว์ ต้นน้ำ ─────
  mill: { floor: 11, roof: 'hall', walls: [0x9aa4a6, 0xa8a898], roofs: [0x5f6a70, 0x7a5a4a], inner: [0xb2b4ac], zomb: 8, names: ['โรงงานอาหารสัตว์'], signs: [0x8a2020], loot: { sacks: 'none', crate: 'boxes', barrel: 'none' },
    rows: box('---w---w---w---w--', ['|gg.gg.UU.u.cc.cc..d', '|g..........c...c..|', '|..................|', 'w.RRR.RRR..gg.gg...w', '|.R...R....g..g....|', '|..................|', 'w.RRR.RRR..xx.xx...w', '|..................|', '|kkk............DDe|'], '--ssss---w-ssss---') },
  lab: { floor: 5, roof: 'flat', walls: [0xd4d8d4], roofs: [0x8f9a98], inner: [0xe2e8e6], zomb: 4, names: ['ฝ่ายวิจัยและทดลอง'], signs: [0x3a5a6a], loot: { desk: 'office', cooler: 'med', table2: 'office' },
    rows: P(`
+-+w+-+-+w+-+-+w+-+-+-+
|D D . D D .|C C . m m|
+ + + + + + + + + + + +
|h . . h . .|. . . . m|
+ + + + + + + + + + + +
|. . . . . .o. . . . .|
+ + + + + + + + + + + +
|T T . T T .|T T . . C|
+-+-+-+-+-+d+-+-+-+L+-+
|. . . . . . . . . . .d
+ + + + + + + + + + + +
|k k . N N . . e e . p|
+-+w+-+-+-+d+-+-+w+-+-+
`) },
  store: { floor: 11, roof: 'shed', walls: [0x9aa4a6], roofs: [0x7d868b], inner: [0xa8aca4], zomb: 2.5, loot: { crate: 'boxes' },
    rows: box('--w---w--', ['|RR.RR.cc.|', '|R..R..c..d', '|.........|', 'wRR.RR.gg.w', '|.........|', '|x.......y|'], '-sss-sss-') },
  // ───── หมู่บ้านและไร่นา ─────
  health: { floor: 5, roof: 'hip', walls: [0xe6ece4], roofs: [0x3f6e55], inner: [0xe2ebe4], zomb: 3, names: ['อนามัยบ้านดงใต้'], signs: [0x1f6f8f], loot: { desk: 'office' },
    rows: P(`
+-+w+-+-+w+-+-+w+-+-+-+
|E . E .|m m . m|. J L|
+ + + + + + + + + + + +
|E . E .|. . . .|. . l|
+ + + + + + + + +-+d+-+
|. . . .d. D D e|. . .d
+-+d+-+-+-+-+-+-+ + + +
|. . . . . . . . . . .|
+ + + + + + + + + + + +
wN N . N N . . Y Y . vw
+ + + + + + + + + + + +
|p . . . . . . . . . p|
+-+w+-+-+d+d+-+-+w+-+-+
`) },
  coop: { floor: 11, roof: 'gable', walls: [0xd2cfb4], roofs: [0x3f6a8a, 0x7a3b2c], inner: [0xd6d2ba], zomb: 2.4, names: ['สหกรณ์การเกษตรดงใต้'], signs: [0x2f6f3a], loot: { crate: 'hardware' },
    rows: box('--w---w----', ['|RR.RR.II...d', '|R..R......c|', 'w......II..cw', '|II.II.....u|', '|.........X.|', '|H.H.H.H..X.|', '|p..........|'], '-w-sssss-w-') },
  barn: { floor: 1, roof: 'gable', walls: WOODW, roofs: RUST, inner: WOODI, zomb: .7, loot: { crate: 'hardware' },
    rows: box('--w-w--', ['|RR...RR|', '|R.....R|', '|.......|', '|c.....g|', '|y.....c|'], '--ooo--') },
  packing: { floor: 11, roof: 'hall', walls: [0xa8a488, 0x9aa892], roofs: [0x6f7a80, 0x7a6a5c], inner: [0xb4b09a], zomb: 2, names: ['โรงคัดผลไม้'], signs: [0x3a7a2f], loot: { crate: 'market', sacks: 'market' },
    rows: box('--w---w---w-', ['|cc.##.##.RR.|', '|c........R..d', '|..##.##.....|', 'w............w', '|xx.##.##..DD|', '|x.........h.|', '|e...........|'], '-oooo-oooo--') },
  eatery: { floor: 11, roof: 'shed', walls: [0xc9b48a, 0xb8a07a], roofs: RUST, inner: [0xd2c09a], zomb: 1.6, names: ['ครัวลุงโต ริมทาง', 'ข้าวแกงคนขับรถ'], signs: [0xc8401e, 0xd8902a],
    rows: P(`
+-+w+-+-+w+-+-+w+-+-+-+
|K O O s F|x c|J . . L|
+ + + + + + + + + + + +
|K . . . .o. .|. . . l|
+-+-+o+-+-+-+-+-+d+-+-+
|. . . . . . . . . . .d
+ + + + + + + + + + + +
|C . h t h . h t h . X|
+ + + + + + + + + + + +
|C . . . . . . . . . .|
+ + + + + + + + + + + +
|. . h t h . h t h . .|
+ + + + + + + + + + + +
|n n . . . . . . . . f|
+-+-+o+o+o+o+o+o+o+-+-+
`) },
  // ───── ป่า ─────
  ranger: { floor: 6, roof: 'hip', walls: WOODW, roofs: [0x3f6e55, 0x4c5f4a], inner: WOODI, zomb: 2, names: ['หน่วยพิทักษ์ป่าเขาดง'], signs: [0x3a5a2a], loot: { desk: 'office', locker: 'camp' },
    rows: P(`
+-+w+-+-+w+-+-+-+w+-+-+w+
|b . k|b . k|G c|D D . e|
+ + + + + + + + + + + + +
|b . .|b . .|. .|h . . .|
+-+d+-+-+d+-+-+L+-+d+-+-+
|. . . . . . . . . . . .d
+ + + + + + + + + + + + +
|. . . N N . . . . . . .|
+-+-+d+-+ + + + +-+-+d+-+
|K O . s|. Y Y .|J . . L|
+ + + + + + + + + + + + +
wF . . t|. . . .|. . . l|
+-+w+-+-+-+d+d+-+-+w+-+-+
`) },
  hut: { floor: 6, roof: 'gable', walls: WOODW, roofs: RUST, inner: WOODI, zomb: .5, loot: { crate: 'camp', drawer: 'camp' },
    rows: box('-w-w-', ['|b...c|', '|b.zz.|', 'w..zzKw', '|r...O|', '|...th|'], '-d-w-') },
  kuti: { floor: 6, roof: 'gable', walls: WOODW, roofs: [0x8a4a34, 0x7a3b2c], inner: WOODI, zomb: .3,
    rows: box('-w--', ['|AA.r|', '|....w', 'w...b|', '|...b|'], '-d--') },
  sawmill: { floor: 1, roof: 'shed', walls: WOODW, roofs: RUST, inner: WOODI, zomb: 0, names: ['โรงเลื่อยเก่า'], signs: [0x5a3a20], loot: { crate: 'tools' },
    rows: box('----w-----w-----', ['|ZZZ.ZZZ.ZZZ.UU.u|', '|................|', '|..ZZZ.....ZZZ..g|', 'w................d', '|..ZZZ.....ZZZ..c|', '|................|', '|y.............xc|'], '--ooo-oooo-ooo--') },
  bunkb: { floor: 6, roof: 'shed', walls: WOODW, roofs: RUST, inner: WOODI, zomb: 0, loot: { crate: 'cargo', locker: 'locker' },
    rows: box('-w-w-w-w--', ['|b.b.b.b.rk|', '|b.b.b.b..k|', '|..........d', 'wTT.TT..KOcw', '|h....h...x|'], '--w-d--w--') },
};
