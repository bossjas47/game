/** ชายทะเลและเกาะ: วัตถุ ของกิน แปลนอาคาร และของที่ค้นเจอ (วิธีอ่านแปลนอยู่ใน plans.ts)
 *  ลำดับวัตถุและไอเท็มคือหมายเลขในเซฟ ออกใช้แล้วห้ามแทรกหรือสลับ */
import type { ObjDef } from './defs';
import { DRY } from './farmdata';
import type { Cat, ItemDef } from './items';
import type { Pack } from './packs';
import type { Recipe } from './recipes';

const O = (id: string, n: string, w: number, d: number, h: number, solid: 0 | 1 | 2, m: number, x: Partial<ObjDef> = {}): ObjDef => ({ id, n, w, d, h, solid, m, o: 'free', ...x });
const I = (id: string, n: string, w: number, cat: Cat, m: (string | number)[], val: number, x: Partial<ItemDef> = {}): ItemDef => ({ id, n, w, cat, m, val, ...x });
const C = (out: string, n: number, time: number, need: [string, number][], x: Partial<Recipe> = {}): Recipe => ({ id: out, out, n, time, need, tab: 'cook', skill: 'cook', xp: 10, ...x });
const P = (s: string): string[] => s.split('\n').map(l => l.trimEnd()).filter(l => l.length);
/** อาคารห้องเดียว: ขอบบน แถวละ [ขอบซ้าย ช่องพื้น ขอบขวา] ขอบล่าง */
const box = (top: string, rows: string[], bottom: string): string[] => {
  const n = rows[0].length - 2, edge = (s: string): string => '+' + [...s].map(c => c + '+').join(''), gap = edge(' '.repeat(n));
  return [edge(top), ...rows.flatMap((r, i) => { const l = r[0] + [...r.slice(1, -1)].join(' ') + r[n + 1]; return i ? [gap, l] : [l]; }), edge(bottom)];
};
const wood = (p: number, n: number): [string, number][] => [['plank', p], ['nails', n]];
const WOODW = [0x9a7a56, 0x866848, 0xa88a62, 0x74583e, 0x8f8468], WOODI = [0xb8986c, 0xa8865c, 0xc0a478], RUST = [0x8d6a52, 0x7a6a5c, 0x6f7a80, 0x9a6248, 0x7d868b];
const SEAW = [0x7fa8a4, 0x9ab0a0, 0xb89a72, 0x8f9a8a, 0x6f95a8], PALE = [0xe8e2d2, 0xdfe6dc, 0xe9d8c0, 0xd6e2e4], THATCH = [0x9a7f52, 0x8a7048, 0xa88c5c];

export const COAST: Pack = {
  objs: [
    // ป่าชายเลนและริมหาด
    O('mangrove', 'ต้นโกงกาง', 1, 1, 5, 2, .3), O('mangrove2', 'ต้นแสม', 1, 1, 4.2, 2, .22), O('seabush', 'พุ่มรักทะเล', 1, 1, .9, 0, 0), O('drift', 'ขอนไม้ลอยน้ำ', 3, 1, .4, 1, .26, { dis: [['plank', 1], ['stick', 3]] }),
    O('surfrock', 'โขดหินริมทะเล', 3, 2, 1.1, 1, .24), O('searock', 'หินกลางน้ำ', 2, 2, 1.3, 1, .2), O('beachset', 'ร่มกับเตียงผ้าใบ', 2, 2, 2.3, 1, .22, { sleep: .7 }), O('deckchair', 'เตียงผ้าใบ', 1, 2, .6, 1, .2, { sleep: .7, dis: [['stick', 2], ['rag', 2]] }),
    O('kayak', 'เรือพาย', 1, 3, .5, 1, .22), O('shower', 'ฝักบัวล้างตัว', 1, 1, 2.3, 2, .12, { jar: 20 }), O('guardtower', 'หอไลฟ์การ์ด', 2, 2, 3.4, 1, .1, { cont: 'lifeguard', cap: 15 }), O('poolstep', 'บันไดสระ', 1, 1, 1, 0, 0),
    // ประมง
    O('longtail', 'เรือหางยาวเกยตื้น', 2, 7, 1.3, 1, .22, { cont: 'fishery', cap: 25, dis: wood(5, 6) }), O('netpile', 'กองอวน', 2, 1, .6, 1, .16, { dis: [['rope', 2]] }), O('squidrack', 'ราวตากหมึก', 3, 1, 1.5, 1, .3, { dis: [['stick', 3], ['rope', 1]] }), O('buoys', 'ทุ่นอวน', 1, 1, .7, 2, .3),
    O('crabpots', 'กองลอบปู', 2, 1, 1, 1, .12, { cont: 'fishery', cap: 10, dis: [['bamboo', 3]] }), O('fishbox', 'ลังปลา', 1, 1, .9, 1, .12, { cont: 'seafish', cap: 15 }), O('shellpile', 'กองเปลือกหอย', 2, 2, .5, 0, 0), O('anchor', 'สมอเรือ', 1, 1, 1.1, 2, .3), O('pierpost', 'เสาสะพาน', 1, 1, 1.1, 2, .14), O('fender', 'ยางกันกระแทก', 1, 1, .3, 0, 0),
    // นาเกลือและบ่อกุ้ง
    O('saltpile', 'กองเกลือ', 2, 2, 1.1, 1, .26, { cont: 'saltheap', cap: 40 }), O('windpump', 'กังหันชักน้ำ', 2, 2, 6.4, 1, .55), O('paddle', 'กังหันตีน้ำ', 2, 2, .9, 0, 0),
    // ในอาคาร
    O('boiler', 'หม้อนึ่งปลา', 2, 2, 2.3, 1, .12, { dis: [['scrap', 6]] }), O('canpallet', 'พาเลตปลากระป๋อง', 2, 2, 1.2, 1, .1, { cont: 'canned', cap: 60 }), O('conveyor', 'สายพานคัดปลา', 4, 1, .95, 1, .1, { dis: [['scrap', 4], ['elec', 1]] }), O('helm', 'แผงคุมเรือ', 2, 1, 1.4, 1, .06, { o: 'wall', cont: 'electronics', cap: 15 }),
    O('spiral', 'บันไดวน', 2, 2, 2.6, 1, .16), O('spabed', 'เตียงนวด', 1, 2, .75, 1, .12, { sleep: .95, dis: [['plank', 2], ['rag', 3]] }), O('barcounter', 'เคาน์เตอร์บาร์', 2, 1, 1.1, 1, .05, { o: 'front', cont: 'bar', cap: 15, dis: wood(3, 4) }), O('hullcrate', 'ลังสินค้าใหญ่', 2, 1, 1.15, 1, .06, { cont: 'shipcargo', cap: 60, dis: wood(4, 6) }),
    O('bunk', 'เตียงสองชั้น', 1, 2, 1.7, 1, .06, { o: 'wall', sleep: .95, dis: wood(3, 4) }), O('bbq', 'เตาย่างถังแดง', 1, 1, 1, 1, .16, { heat: true, dis: [['scrap', 2]] }),
    // ปลายทางรถไฟ
    O('searail', 'รางรถไฟ', 3, 1, .15, 0, 0), O('railstop', 'แท่นกันรถไฟ', 3, 1, 1.2, 1, .1),
  ],
  items: [
    I('mackerel', 'ปลาทู', .3, 'food', ['fish', 0x7f9aa8, 0x3f5a6a], 35, { st: 6, spoil: 36, raw: true, eat: { h: 10, sick: 45, time: 2.5 }, d: 'ฝูงใหญ่ว่ายเลียบฝั่ง ตกได้ทั้งวัน' }),
    I('seabass', 'ปลากะพง', 1.1, 'food', ['fish', 0xa8b0a8, 0x5a625a], 90, { st: 3, spoil: 40, raw: true, eat: { h: 22, sick: 45, time: 3.5 }, d: 'ตัวใหญ่ ตัวเดียวแบ่งกันได้หลายคน' }),
    I('squid', 'หมึกกล้วย', .3, 'food', ['squid', 0xdcc0b8, 0xb07a78], 45, { st: 6, spoil: 26, raw: true, eat: { h: 9, sick: 45, time: 2.5 }, d: 'ชอบขึ้นมาตอนกลางคืน' }),
    I('bluecrab', 'ปูม้า', .35, 'food', ['crab', 0x4a6a9a, 0x7a8ac0], 60, { st: 4, spoil: 44, raw: true, eat: { h: 10, sick: 50, time: 3 }, d: 'ก้ามสีน้ำเงิน นึ่งหรือเผาก็หวาน' }),
    I('friedmack', 'ปลาทูทอด', .28, 'food', ['fish', 0xb8823c, 0x7a5a34], 55, { st: 4, spoil: 60, eat: { h: 30, panic: -8, time: 2.5 }, d: 'เก็บได้สองสามวัน กินกับข้าวสวยก็อิ่ม' }),
    I('grillsquid', 'หมึกย่าง', .25, 'food', ['squid', 0xc8683c, 0x8a3a24], 80, { st: 4, spoil: 34, eat: { h: 26, panic: -18, time: 2.5 }, d: 'ย่างร้อน ๆ ริมหาด' }),
    I('driedsquid', 'หมึกแห้ง', .12, 'food', ['squid', 0xc89a6a, 0x9a6a44], 55, { st: 10, spoil: 900, eat: { h: 16, t: -5, stam: 10, time: 2.5 }, d: 'เบา เก็บได้นาน เคี้ยวเพลินระหว่างทาง' }),
    I('steamcrab', 'ปูม้านึ่ง', .35, 'food', ['crab', 0xd8602a, 0xe8903a], 110, { st: 3, spoil: 34, eat: { h: 34, panic: -24, time: 3.5 }, d: 'เนื้อแน่นหวาน' }),
    I('grillbass', 'ปลากะพงเผาเกลือ', .9, 'food', ['fish', 0xd8d0c0, 0x9a8a6a], 130, { st: 2, spoil: 40, eat: { h: 52, panic: -16, time: 3.5 }, d: 'พอกเกลือเผา เนื้อยังฉ่ำ' }),
    I('tomtalay', 'ต้มยำทะเล', .7, 'food', ['bowl', 0xd8502a, 0xf0d8c0], 120, { st: 2, spoil: 34, hot: true, buff: ['energy', 1.2], eat: { h: 48, t: 24, rest: 10, panic: -22, time: 3.5 }, d: 'เปรี้ยวเผ็ดร้อน ไล่หวัดไล่หนาว' }),
  ],
  recipes: [
    C('friedmack', 2, 5, [['mackerel', 2]], { tools: ['cook'], heat: true, xp: 8, note: 'ทอดกรอบ เก็บได้สองสามวัน' }),
    C('grillsquid', 1, 4, [['squid', 1]], { heat: true, xp: 7, note: 'ย่างบนไฟอ่อน' }),
    C('grillsquid', 1, 3, [['driedsquid', 1]], { id: 'toastsquid', heat: true, xp: 5, note: 'ปิ้งหมึกแห้งให้หอม' }),
    C('steamcrab', 1, 5, [['bluecrab', 1]], { tools: ['boil'], heat: true, water: 1, xp: 9 }),
    C('grillbass', 1, 7, [['seabass', 1], ['salt', 1]], { heat: true, xp: 14, note: 'พอกเกลือแล้วเผาทั้งตัว ไม่ต้องใช้กระทะ' }),
    C('tomtalay', 2, 6, [['squid', 1], ['mackerel', 1], ['chili', 2], ['lime', 1]], { tools: ['boil'], heat: true, water: 2, xp: 18, note: 'ไล่หวัดและความหนาว มีแรงขึ้น' }),
    C('khaotom', 2, 6, [['mackerel', 1], ['rice', 1]], { id: 'khaotomthu', tools: ['boil'], heat: true, water: 2, xp: 12, note: 'ใช้ปลาทูแทนปลาน้ำจืด' }),
  ],
  legend: { α: 'saltpile', β: 'boiler', γ: 'canpallet', δ: 'conveyor', ε: 'helm', ζ: 'spiral', η: 'spabed', θ: 'gen', λ: 'barcounter', μ: 'hullcrate', ξ: 'bunk', π: 'fishbox', σ: 'bbq', φ: 'netpile', ψ: 'crabpots' },
  plans: {
    // ───── หมู่บ้านประมง ─────
    stilt: { floor: 6, roof: 'gable', walls: SEAW, roofs: RUST, inner: WOODI, zomb: 1.1, wall: 'plank', warm: true, loot: { crate: 'fishery' },
      rows: P(`
+-+w+-+-+-+w+-+-+
|b . r|K O s . F|
+ + + + + + + + +
|b . .o. . . . .w
+-+-+-+ + + + + +
|J L .d. . T T .|
+ + + + + + + + +
|l . .|. . . . .|
+-+-+-+ + + + + +
w. . . . . . W W|
+-+w+-+-+d+-+w+-+
 c . . . . N N j 
+ + + + + + + + +
`) },
    stiltb: { floor: 6, roof: 'shed', walls: [...SEAW, ...WOODW], roofs: RUST, inner: WOODI, zomb: 1, wall: 'plank', warm: true, loot: { crate: 'fishery' },
      rows: P(`
+-+w+-+-+w+-+
|b . . K O s|
+ + + + + + +
|b . . . . F|
+ + + + + + +
w. z z . . .d
+ + + + + + +
|r z z . W W|
+-+w+-+d+-+-+
 . . . . . j 
+ + + + + + +
 φ φ . . . c 
+ + + + + + +
`) },
    // ───── นาเกลือ บ่อกุ้ง ─────
    saltbarn: { floor: 1, roof: 'gable', walls: WOODW, roofs: RUST, inner: WOODI, zomb: 1, wall: 'plank', names: ['ยุ้งเกลือ'], signs: [0x5a4a3a], loot: { crate: 'hardware', sacks: 'saltheap' },
      rows: box('--w--w--w--', ['|αα.αα.RR..c|', '|αα.αα.R...u|', 'w...........w', 'd...........d', '|RR.RR.xx.gg|', '|R..R..x..g.|'], '--ooo--ooo-') },
    shrimpshed: { floor: 11, roof: 'shed', walls: [0x9aa8a4, 0xa8a898], roofs: [0x5f7a80, 0x7d868b], inner: [0xb0b4ac], zomb: 1.2, wall: 'steel', names: ['โรงเก็บอาหารกุ้ง'], signs: [0x2a6a7a], loot: { sacks: 'none', crate: 'tools' },
      rows: box('--w--w--', ['|RR.RR.cu|', '|R..R....|', 'w.......ew', '|gg...DDe|', '|g.....h.|', '|x.......d'], '-ssss-d-') },
    guardhut: { floor: 6, roof: 'shed', walls: WOODW, roofs: RUST, inner: WOODI, zomb: .4, wall: 'plank', warm: true, loot: { crate: 'camp' },
      rows: box('-w--', ['|b.tr|', '|b..hw', 'w...k|', '|F..c|'], '-d-w') },
    // ───── รีสอร์ต ─────
    bungalow: { floor: 6, roof: 'hip', walls: PALE, roofs: THATCH, inner: [0xe6dcc4, 0xd8e2dc], zomb: .8, warm: true, loot: { drawer: 'guestroom', wardrobe: 'guestroom' },
      rows: P(`
+-+w+-+-+w+-+-+
|B B . r|J . L|
+ + + + + + + +
|B B . .|. . l|
+ + + + +-+d+-+
w. . . . . . .w
+ + + + + + + +
|W W . z z . F|
+ + + + + + + +
wp . . z z t h|
+-+w+-+d+-+w+-+
`) },
    bungalowb: { floor: 6, roof: 'gable', walls: PALE, roofs: THATCH, inner: [0xe6dcc4, 0xe2d2c4], zomb: 1, warm: true, loot: { drawer: 'guestroom', wardrobe: 'guestroom' },
      rows: P(`
+-+w+-+-+-+w+-+-+
|B B . b . r|J L|
+ + + + + + + + +
|B B . b . .|. l|
+ + + + + + +d+-+
w. . . . . . . .w
+ + + + + + + + +
|W W z z . . . F|
+ + + + + + + + +
wp . z z . t h K|
+-+w+-+-+d+-+w+-+
`) },
    lobby: { floor: 5, roof: 'hip', walls: PALE, roofs: [0x9a5a34, 0x8a7048], inner: [0xe8dfcc], zomb: 5, warm: true, glass: true, names: ['รีสอร์ตริมเลดงร้าง'], signs: [0x1f6f7a], loot: { desk: 'office', crate: 'cargo', boxes: 'boxes', reception: 'guestroom' },
      rows: P(`
+-+w+-+-+w+-+-+w+-+-+-+w+-+-+-+
|D D . e|K O O s F . x|L J|c c|
+ + + + + + + + + + + + + + + +
|h . . .|. . . . . . .|. l|. .|
+-+-+d+-+-+-+o+o+-+-+-+d+-+d+-+
|. . . . . . . . . . . . . . .d
+ + + + + + + + + + + + + + + +
|Y Y . . . T T . T T . T T . .w
+ + + + + + + + + + + + + + + +
w. . . . h N N . N N . N N . .|
+ + + + + + + + + + + + + + + +
|p . S S . . . . . . . . . . Cw
+ + + + + + + + + + + + + + + +
w. . z z . T T . T T . T T . C|
+ + + + + + + + + + + + + + + +
|v . z z . N N . N N . N N . p|
+-+w+-+d+d+-+w+-+-+d+d+-+w+-+-+
`) },
    spa: { floor: 6, roof: 'hip', walls: PALE, roofs: THATCH, inner: [0xe2d8c0], zomb: 1.6, warm: true, glass: true, names: ['สปาริมเล'], signs: [0x5a7a4a], loot: { wardrobe: 'guestroom', reception: 'bath' },
      rows: P(`
+-+w+-+-+w+-+-+w+-+
|η . .|η . .|J . L|
+ + + + + + + + + +
|η . r|η . r|. . l|
+-+d+-+-+d+-+-+d+-+
|. . . . . . . . .d
+ + + + + + + + + +
w. Y Y . . . . . p|
+ + + + + + + + + +
|. . . z z . S S .w
+ + + + + + + + + +
|W W . z z . . . a|
+-+w+-+-+d+d+-+w+-+
`) },
    staffb: { floor: 11, roof: 'gable', walls: [0xc8c4b0, 0xb8c0b4], roofs: RUST, inner: [0xd0ccb8], zomb: 2, warm: true,
      rows: box('-w-w-w-w-w-', ['|ξ.ξ.ξ.ξ.kkk|', '|ξ.ξ.ξ.ξ....|', '|...........d', 'w.TT.zz...KO|', '|.hh.zz....s|', '|WW.F..SS..V|'], '-w--d---w--') },
    genhut: { floor: 11, roof: 'flat', walls: [0xa8a89a], roofs: [0x7d868b], inner: [0xa8a89a], zomb: .2, loot: { crate: 'tools' },
      rows: box('-w--', ['|gg.u|', '|g...|', 'd....|', '|θ.yc|'], '-d--') },
    beachbar: { floor: 6, roof: 'hip', walls: WOODW, roofs: THATCH, inner: WOODI, zomb: 1.2, wall: 'plank', warm: true, names: ['บาร์ริมหาด'], signs: [0x8a3a5a], loot: { crate: 'bar' },
      rows: P(`
+-+w+-+-+-+w+-+-+
|K O s F C C x c|
+ + + + + + + + +
d. . . . . . . .|
+ + + + + + + + +
|λ λ λ λ λ λ . .|
+ + + + + + + + +
 h h . h h . . . 
+ + + + + + + + +
 . . t h . h t . 
+ + + + + + + + +
`) },
    changehut: { floor: 11, roof: 'shed', walls: [0x7fb0b4, 0xd8c890, 0xc88a72], roofs: RUST, inner: [0xd2d6cc], zomb: .4, loot: { locker: 'clothes' },
      rows: P(`
+-+-+-+w+-+-+
|J .|. J|L l|
+ + + + + + +
|. .|. .|. .|
+-+d+-+d+-+d+
 . . . . . . 
+ + + + + + +
 k k . N N . 
+ + + + + + +
`) },
    beachshop: { floor: 11, roof: 'shed', walls: [0xd8c890, 0x8fb8b4, 0xd8a890, 0xb8c8a0], roofs: RUST, inner: [0xdcd4c0], zomb: 1.1, names: ['ห่วงยางให้เช่า', 'ของฝากชายทะเล', 'อาหารทะเลแห้ง'], signs: [0x1f6f8a], loot: { rack: 'clothes', stall: 'beachgoods', shelf: 'beachgoods', crate: 'fishery' },
      rows: box('-w--w-', ['|xc.CCF|', '|......d', '|a.H.H.|', '|a.H.H.w', '|......|', '|##...X|'], '-ssss-') },
    // ───── เกาะประภาคาร ─────
    lighthouse: { floor: 11, roof: 'flat', walls: [0xe8e6de], roofs: [0xb8b4a8], inner: [0xdedcd0], zomb: .4, warm: true, names: ['ประภาคารเกาะดง'], signs: [0x8a2a20], loot: { crate: 'keeper', locker: 'keeper' },
      rows: box('--w---', ['|ζζ..e.|', '|ζζ...k|', 'w......w', '|DD...c|', '|h....b|', '|g..u.b|'], '--dd--') },
    keeper: { floor: 6, roof: 'hip', walls: [0xe8e6de], roofs: [0x8a3a2a], inner: [0xdcd6c4], zomb: .8, warm: true, loot: { rack: 'keeper', desk: 'keeper' },
      rows: P(`
+-+w+-+-+w+-+-+w+-+
|B B . W W|K O s F|
+ + + + + + + + + +
|B B . . .o. . . .w
+-+-+-+d+-+-+o+-+-+
|J . L|. . . . . .d
+ + + + + + + + + +
|l . .d. . . S S V|
+-+-+-+ + + + + + +
wD D h . . z z . .|
+ + + + + + + + + +
|e . . . . z z . aw
+-+w+-+d+-+-+w+-+-+
`) },
    // ───── เกาะหมู่บ้านประมง ─────
    isleschool: { floor: 6, roof: 'gable', walls: [0xe6dcb8], roofs: [0x3f6e55], inner: [0xe6e0c8], zomb: 2.4, names: ['โรงเรียนบ้านเกาะดง'], signs: [0x1f4f8a], loot: { desk: 'office' },
      rows: P(`
+-+w+-+w+-+-+w+-+w+-+-+w+-+-+
|. Q Q Q .|. Q Q Q .|D D . e|
+ + + + + + + + + + + + + + +
|. . . . .|. . . . .|h . . e|
+ + + + + + + + + + + + + + +
|i . i . i|i . i . i|. . . p|
+ + + + + + + + + + +-+d+-+-+
|i . i . i|i . i . i|. . . .|
+-+-+-+d+-+-+-+-+d+-+ + + + +
|. . . . . . . . . . . . . .d
+ + + + + + + + + + + + + + +
wN N . . N N . . N N . . v .w
+-+w+-+d+d+-+w+-+-+w+-+-+w+-+
`) },
    // ───── โรงงานปลากระป๋อง ─────
    cannery: { floor: 11, roof: 'hall', walls: [0x9ab0b4, 0xa8a898], roofs: [0x5f6a70, 0x7a5a4a], inner: [0xb8beb8], zomb: 9, wall: 'steel', names: ['โรงงานปลากระป๋องดงทะเล'], signs: [0x1f4f7a], loot: { desk: 'office', stall: 'seafish', cooler: 'seafish', boxes: 'canned' },
      rows: P(`
+-+-+w+-+-+w+-+-+w+-+-+w+-+-+w+-+-+w+-+-+
|β β . β β . γ γ . γ γ . .|C C C C C . .|
+ + + + + + + + + + + + + + + + + + + + +
|β β . β β . γ γ . γ γ . .o. . . . . . C|
+ + + + + + + + + + + + + + + + + + + + +
|. . . . . . . . . . . . .|C C . C C . C|
+ + + + + + + + + + + + + +-+-+-+-+-+L+-+
|. δ δ δ δ . δ δ δ δ . . .|k k k . J . L|
+ + + + + + + + + + + + + + + + + + + + +
|. . . . . . . . . . . . .d. . . . . . l|
+ + + + + + + + + + + + + +-+-+d+-+-+-+-+
d. δ δ δ δ . δ δ δ δ . . .|. . . . . . .d
+ + + + + + + + + + + + + + + + + + + + +
|. . . . . . . . . . . . .o. . . N N . .|
+ + + + + + + + + + + + + +-+-+-+d+-+-+-+
|. # # . # # . # # . . . .|D D . . . e e|
+ + + + + + + + + + + + + + + + + + + + +
|. . . . . . . . . . . . .|h . . . . . .w
+ + + + + + + + + + + + + + + + + + + + +
w. γ γ . γ γ . π π . x x .|D D . . S S p|
+ + + + + + + + + + + + + + + + + + + + +
|. γ γ . γ γ . π . . x . .|. . . . . . .|
+-+s+s+s+s+-+s+s+s+s+-+d+-+-+w+-+d+-+w+-+
`) },
    // ───── เรือสินค้าเกยตื้น เกาะร้าง ─────
    shipwreck: { floor: 11, roof: 'flat', walls: [0x7a4a3a], roofs: [0x6a5348], inner: [0x8a7468], zomb: 5, wall: 'steel', names: ['เรือสินค้าเกยตื้น'], signs: [0x3a2a24], loot: { crate: 'shipcargo', boxes: 'cargo', desk: 'keeper', barrel: 'none' },
      rows: P(`
+-+-+-+-+-+-+-+-+-+-+-+w+-+-+w+-+w+-+
|μ μ . μ μ|μ μ . x x c|u U U|ξ . k ξ|
+ + + + + + + + + + + + + + + + + + +
|. . . . .|. . . x . .|. . .|ξ . . ξ|
+ + + + + + + + + + + +-+d+-+-+d+-+-+
o. . . . .o. . . . . .d. . . . . . .d
+ + + + + + + + + + + +-+-+d+d+-+-+-+
|. . . . .|. . . . . .|g g .|. . ε ε|
+ + + + + + + + + + + + + + + + + + +
|c . μ μ .|c . . μ μ .|g . .|D D . h|
+-+-+o+o+-+-+-+-+-+-+w+-+w+-+-+w+-+w+
`) },
  },
  loot: {
    saltheap: { rolls: [2, 3], none: 0, t: [['salt', 24, 2, 4], ['plasticbag', 3], ['shovel', 1.2], ['rag', 2]] },
    seafish: { rolls: [2, 4], none: .15, t: [['mackerel', 10, 2, 6], ['squid', 6, 1, 4], ['bluecrab', 5, 1, 3], ['seabass', 4], ['salt', 5, 1, 2], ['plasticbag', 4], ['driedsquid', 4, 2, 5], ['driedfish', 5, 2, 6]] },
    beachgoods: { rolls: [1, 4], none: .15, t: [['pakaoma', 6], ['water', 8, 1, 2], ['soda', 8, 1, 3], ['chips', 6, 1, 3], ['coconut', 6, 1, 2], ['driedsquid', 6, 1, 4], ['choco', 4, 1, 2], ['raincoat', 3], ['rope', 3], ['hikingbag', 1], ['lighter', 4], ['flashlight', 2], ['rod', 2.5]] },
    lifeguard: { rolls: [2, 4], none: 0, t: [['firstaid', 7], ['bandage', 10, 1, 3], ['betadine', 6], ['splint', 5], ['suture', 3], ['ors', 6, 1, 3], ['water', 6, 1, 2], ['rope', 5, 1, 2], ['walkie', 4], ['flashlight', 4], ['pakaoma', 4]] },
    bar: { rolls: [2, 4], none: .1, t: [['liquor', 12, 1, 2], ['soda', 9, 1, 4], ['energy', 6, 1, 2], ['water', 7, 1, 2], ['coconut', 5, 1, 2], ['lime', 5, 2, 5], ['bottle', 6, 1, 4], ['chips', 5, 1, 3], ['lighter', 4], ['cleaver', 1.5]] },
    guestroom: { rolls: [1, 3], none: .25, t: [['pakaoma', 8], ['rag', 6, 1, 3], ['jacket', 4], ['hikingbag', 1.8], ['schoolbag', 3], ['para', 5], ['coldmed', 3], ['inhaler', 4], ['flashlight', 4], ['battery', 5, 1, 3], ['choco', 4], ['liquor', 3], ['raincoat', 3], ['walkie', .7], ['baht', 5, 40, 260]] },
    canned: { rolls: [2, 4], none: .05, t: [['cannedfish', 16, 4, 10], ['cannedfruit', 4, 2, 5], ['salt', 4, 1, 3], ['scrap', 4, 1, 3], ['plasticbag', 3], ['bottle', 2, 1, 3]] },
    keeper: { rolls: [2, 4], none: .1, t: [['flashlight', 6], ['battery', 8, 2, 5], ['raincoat', 5], ['walkie', 4], ['rope', 6, 1, 2], ['gascan', 4], ['liquor', 4], ['driedfish', 4, 2, 5], ['bandage', 4, 1, 2], ['wire', 4, 1, 2], ['elec', 4, 1, 3], ['crowbar', 2.5], ['shotgun', .8], ['shell', 2, 4, 8], ['axe', 1.5]] },
    shipcargo: { rolls: [3, 5], none: 0, t: [['rice', 7, 2, 4], ['cannedfish', 8, 4, 9], ['cannedfruit', 6, 3, 6], ['water', 6, 2, 4], ['noodle', 5, 4, 10], ['firstaid', 4], ['antibio', 4, 1, 2], ['bandage', 4, 2, 5], ['ammo9', 6, 12, 30], ['shell', 5, 6, 14], ['ammo308', 4, 5, 12], ['pistol', 2], ['shotgun', 1.6], ['rifle', 1.2], ['vest', 2], ['gunkit', 3], ['gascan', 5], ['carbatt', 2.5], ['tire', 2.5], ['elec', 5, 2, 5], ['wire', 5, 1, 4], ['nails', 5, 20, 60], ['scrap', 5, 2, 5], ['rope', 4, 1, 3], ['generator', .5], ['serum', .5], ['hikingbag', 2]] },
  },
  place: { stilt: 'port', stiltb: 'port', saltbarn: 'field', shrimpshed: 'field', guardhut: 'field', bungalow: 'guest', bungalowb: 'guest', lobby: 'guest', spa: 'guest', staffb: 'work', genhut: 'work', beachbar: 'guest', changehut: 'guest', beachshop: 'market', lighthouse: 'port', keeper: 'house', isleschool: 'school', cannery: 'factory', shipwreck: 'port' },
  zplace: { guest: [['villager', 8], ['office', 4], ['vendor', 3], ['rider', 2], ['worker', 1]] },
  areas: {
    saltpan: [80, 36, 'เกลือยังกองอยู่เต็มนา ตักไปตากปลาหมักปลาได้'], saltvil: [66, 30, 'บ้านไม้ริมนา ได้ยินแต่เสียงกังหัน'], rivervil: [56, 30, 'บ้านสวนริมน้ำ ข้าวยังเขียวอยู่ในนา'], bankvil: [42, 62, 'บ้านเรือนสองฝั่งถนนท่าเรือ'], shrimp: [96, 27, 'คันบ่อแคบ เดินเรียงหนึ่ง'], mangrove: [46, 40, 'รากไม้รกทึบ มองไม่เห็นว่าอะไรอยู่ข้างหลัง'],
    fishvil: [44, 46, 'หมู่บ้านประมง เรือยังผูกอยู่ที่ท่า'], resort: [74, 24, 'บังกะโลว่างเป็นสิบหลัง ของกินอยู่ในครัวใหญ่'], beach: [142, 40, 'ทรายยาวสุดตา ร่มยังกางค้างไว้'], cannery: [44, 38, 'โรงงานใหญ่ ปลากระป๋องเป็นตั้ง แต่ข้างในไม่เงียบ'], palms: [84, 40, 'มะพร้าวเรียงแถวไปจนสุดแผ่นดิน'],
    islefish: [82, 50, 'เกาะเล็ก ๆ มีบ้าน บ่อน้ำ และโรงเรียน เหมาะตั้งหลัก'], islelight: [44, 33, 'มองเห็นได้จากทุกทิศกลางทะเล'], islewild: [66, 44, 'ไม่มีคนอยู่ แต่มีเรือสินค้าลำหนึ่งไม่ได้กลับบ้าน'], pierc: [7, 15, 'ที่จอดเรือ ลองมองหาเรือข้างสะพาน'],
  },
  rank: { saltpan: 5, saltvil: 6, rivervil: 5, bankvil: 6, shrimp: 5, mangrove: 5, fishvil: 7, resort: 6, beach: 7, cannery: 6, palms: 4, railhalt: 5, islefish: 7, islelight: 7, islewild: 7, pierc: 3 },
};
// ของทะเลตากบนราวเดียวกับปลาน้ำจืด
DRY.driedfish.from.push('mackerel', 'seabass'); DRY.driedsquid = { from: ['squid'], n: 'ตากหมึก', salt: false };
