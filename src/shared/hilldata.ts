/** เขาหิน เหมือง ถ้ำ หมู่บ้านในทุ่ง ย่านโรงงาน และสนามบินเล็ก: วัตถุ แปลนอาคาร และของที่ค้นเจอ (วิธีอ่านแปลนอยู่ใน plans.ts) */
import type { ObjDef } from './defs';
import type { Pack } from './packs';
import type { Plan } from './plans';

const O = (id: string, n: string, w: number, d: number, h: number, solid: 0 | 1 | 2, m: number, x: Partial<ObjDef> = {}): ObjDef => ({ id, n, w, d, h, solid, m, o: 'free', ...x });

/** อาคารห้องเดียว: ขอบบน แถวละ [ขอบซ้าย ช่องพื้น ขอบขวา] ขอบล่าง เขียนติดกันไม่ต้องเว้น */
const box = (top: string, rows: string[], bottom: string): string[] => {
  const n = rows[0].length - 2, edge = (s: string): string => '+' + [...s].map(c => c + '+').join(''), gap = edge(' '.repeat(n));
  for (const s of [top, bottom, ...rows.map(r => r.slice(1, -1))]) if (s.length !== n) throw new Error(`plan row ${s.length} != ${n}: ${s}`);
  return [edge(top), ...rows.flatMap((r, i) => { const l = r[0] + [...r.slice(1, -1)].join(' ') + r[n + 1]; return i ? [gap, l] : [l]; }), edge(bottom)];
};
/** กั้นห้อง: h แนวนอนเหนือแถว z เริ่มที่ช่อง x · v แนวตั้งซ้ายช่อง x เริ่มที่แถว z ทีละช่องตามตัวอักษรขอบ เว้นวรรค = ไม่มีผนัง */
const cut = (rows: string[], ...q: ['h' | 'v', number, number, string][]): string[] => {
  const g = rows.map(s => s.split('')); for (const [k, x, z, s] of q) [...s].forEach((c, i) => { if (k === 'h') g[z * 2][(x + i) * 2 + 1] = c; else g[(z + i) * 2 + 1][x * 2] = c; }); return g.map(l => l.join(''));
};

const WOODW = [0x9a7a56, 0x866848, 0xa88a62, 0x74583e, 0x8f8468], WOODI = [0xb8986c, 0xa8865c, 0xc0a478], RUST = [0x8d6a52, 0x7a6a5c, 0x6f7a80, 0x9a6248, 0x7d868b], ROOFS = [0xa8492e, 0x7a3b2c, 0x3f6e55, 0x4c5f73, 0x8a5a3a, 0x6f7a80];
const WALLS = [0xe9dcc0, 0xcfe0d2, 0xd3dfe6, 0xe8cdb6, 0xe6d9a8, 0xc9d3c0], STEEL = [0x9aa4a6, 0x8f9a94, 0xa8a898], GREY = [0x6f7a80, 0x7d868b, 0x5f6a70], CEM = [0xb2b4ac, 0xa8aca4], AIR = [0xdfe4e2, 0xd4dcdc], ROCK = [0x7a766c];

/** ถ้ำ: # คือเนื้อหิน ปูด้วยก้อน 2×2 กับ 1×1 เดินผ่านไม่ได้ ระหว่างหินกับพื้นมีผนังกั้นสายตา ขอบซ้าย l และขอบขวา r บอกแถวที่เป็นปากถ้ำ ขอบล่าง b */
const rockPlan = (rows: string[], l: number[], r: number[], b: number[]): string[] => {
  const n = rows[0].length, D = rows.length, c = rows.map(s => s.split('')), hard = (x: number, z: number): boolean => x < 0 || z < 0 || x >= n || z >= D || rows[z][x] === '#';
  for (let z = 0; z < D; z++) for (let x = 0; x < n; x++) if (c[z][x] === '#') { if (x + 1 < n && z + 1 < D && c[z][x + 1] === '#' && c[z + 1][x] === '#' && c[z + 1][x + 1] === '#') c[z][x] = c[z][x + 1] = c[z + 1][x] = c[z + 1][x + 1] = 'ฤ'; else c[z][x] = '๙'; }
  const g = Array.from({ length: D * 2 + 1 }, (_, j) => Array.from({ length: n * 2 + 1 }, (_, i) => j % 2 && i % 2 ? c[(j - 1) / 2][(i - 1) / 2] : j % 2 === 0 && i % 2 === 0 ? '+' : ' '));
  for (let z = 0; z < D; z++) for (let x = 0; x < n; x++) { if (hard(x, z)) continue; const j = z * 2 + 1, i = x * 2 + 1; if (hard(x, z - 1)) g[j - 1][i] = '-'; if (hard(x, z + 1)) g[j + 1][i] = z === D - 1 && b.includes(x) ? 'o' : '-'; if (hard(x - 1, z)) g[j][i - 1] = x === 0 && l.includes(z) ? 'o' : '|'; if (hard(x + 1, z)) g[j][i + 1] = x === n - 1 && r.includes(z) ? 'o' : '|'; }
  return g.map(s => s.join(''));
};
/** ผังถ้ำใหญ่ (30×24) กับโพรงเล็ก ตัวสร้างโมเดลใช้ผังเดียวกันนี้ */
export const CAVES: Record<string, string[]> = {
  cave: [
    '##############################',
    '#######....###########...#####',
    '#####........#######......####',
    '####..........#####...ΩΩ...###',
    '###....Φ.......###....ΩΩ...###',
    '##......Φ.......##.........###',
    '..........ΨΨ.....#...Φ....####',
    '..........ΨΨ............######',
    '##..................Φ..#######',
    '###...Φ........####....#######',
    '####.........######.....######',
    '#####......#########.....#####',
    '######....##########......####',
    '#####....###########.Φ.....###',
    '####.Φ..####..#######.......##',
    '###....####....######.........',
    '###...####......####..........',
    '##...#####..xx...##....Φ....##',
    '##......Φ.cc.......Φ.......###',
    '##...###..c.ฦ......#......####',
    '###..####...ฃ.ฃ..######..#####',
    '#########.r.ฃ.ฃ..#############',
    '##########g..k..##############',
    '##############################',
  ],
  cavelet: [
    '#########',
    '###...###',
    '##.xฃ..##',
    '#..cฃ...#',
    '#....ฦ..#',
    '##.....##',
    '###...###',
    '####..###',
  ],
};

const PLANS: Record<string, Plan> = {
  // ───── หมู่บ้านในทุ่ง ─────
  farmc: { floor: 6, roof: 'gable', walls: WOODW, roofs: RUST, inner: WOODI, zomb: 1.1, wall: 'plank',
    rows: cut(box('-w--w--w-', ['|BBr.KOs.F|', '|BB.......|', '|WW....t.c|', '|SS.....JL|', 'w.zz.....l|', '|.zz......|', '|V.TT...AA|'], '-w--d-w--'), ['v', 4, 0, '|||'], ['h', 0, 3, '--d--d---'], ['v', 7, 3, '|d'], ['h', 7, 5, '--']) },
  farmd: { floor: 5, roof: 'hip', walls: WALLS, roofs: ROOFS, zomb: 1.4,
    rows: cut(box('-w---w--w--', ['|BBr.BBr.J.L|', '|BB..BB....l|', '|WW..WW...M.|', '|K.........V|', 'wO....zz....|', '|s....zz..SS|', '|F.TT.......w', '|c.hh....p..|'], '-w---d--w--'), ['v', 4, 0, '|||'], ['v', 8, 0, '|||'], ['h', 0, 3, '--d---d-d--'], ['v', 4, 5, '||']) },
  villshop: { floor: 11, roof: 'gable', walls: [0xd9d2c2, 0xc9d8c0, 0xe2c9a8], roofs: ROOFS, zomb: 1.3, names: ['ร้านชำป้าสมใจ', 'ร้านชำลุงมี'], signs: [0x2f6f3a, 0xb8461e], loot: { crate: 'boxes' },
    rows: cut(box('-w---w-w-', ['|BBr.KOF.L|', '|BB.......|', '|......Rc.|', '|HH.HH..CC|', 'w.........|', '|HH.HH.X.C|', '|........p|'], '-ssss--d-'), ['h', 0, 3, '--d------'], ['v', 8, 0, '|d'], ['h', 8, 2, '-']) },
  noodlesh: { floor: 11, roof: 'shed', walls: [0xc9b48a, 0xd8c8a0], roofs: RUST, inner: [0xd2c09a], zomb: 1.4, names: ['ก๋วยเตี๋ยวเรือป้าแจ๋ว', 'ส้มตำแม่บุญ'], signs: [0xc8401e, 0x1f6f4a],
    rows: cut(box('-w---w--', ['|KOsF..JL|', '|.......l|', '|nn......|', '|........d', 'wTT.TT.X.|', '|h..h....w', '|TT.TT..C|'], '-sssss-d'), ['v', 6, 0, '|d'], ['h', 6, 2, '--']) },
  motofix: { floor: 11, roof: 'shed', walls: [0xb8b0a0, 0xa8b4b0], roofs: RUST, inner: CEM, zomb: 1.4, names: ['ช่างหนุ่ย ซ่อมมอเตอร์ไซค์'], signs: [0x1f4f8a], loot: { crate: 'parts' },
    rows: box('-w----w-', ['|UU.u.yy.|', '|......y.|', '|g......cd', 'w........|', '|kk....X.|', '|........|'], '-ssssss-') },
  ricemill: { floor: 11, roof: 'hall', walls: WOODW, roofs: RUST, inner: WOODI, zomb: 2, wall: 'plank', names: ['โรงสีชุมชน'], signs: [0x6b4a2c], loot: { sacks: 'millrice', crate: 'tools' },
    rows: box('--w---w---w-', ['|RR.RR..UU.u.|', '|R..R.......c|', '|...........cd', 'w..๗๗๗.๗๗๗...|', '|..๗๗๗.๗๗๗...|', '|...........X|', 'wRR.RR.RR..h.w', '|R..R..R.....|'], '-ooo--ooo-d-') },
  kidschool: { floor: 6, roof: 'gable', walls: [0xe6d9a8, 0xd9e0c8], roofs: [0x3f6a8a, 0x7a3b2c], zomb: 2, names: ['โรงเรียนบ้านทุ่งใหม่'], signs: [0x1f4f8a], loot: { desk: 'office' },
    rows: cut(box('-w-w-w-w-w-w-w-w-', ['|.QQQ...QQQ..DD.eH|', '|.............h...|', '|i.i.i.i.i.i......|', '|h.h.h.h.h.h.NN..m|', '|i.i.i.i.i.i......|', '|.................|', '|p...............p|'], '-ooo-ooooo-ooooo-'), ['v', 6, 0, '|||||'], ['v', 12, 0, '|||||'], ['h', 0, 5, '-d---d-d---d--d--']) },
  workrow: { floor: 11, roof: 'gable', walls: WOODW, roofs: RUST, inner: WOODI, zomb: 2, wall: 'plank', warm: true,
    rows: cut(box('-w-w--w-w--w-w-', ['|b.KOsb.KOsb.KOs|', '|b....b....b....|', '|..r.c..r.c..r.c|', '|..TTH..TTC..TTx|', '|..h.H..h.H..h.X|', '|...............|'], '-sss--sss--sss-'), ['v', 5, 0, '||||||'], ['v', 10, 0, '||||||'], ['h', 0, 3, '-d----d----d---']) },
  // ───── ย่านโรงงานริมถนนใหญ่ ─────
  sugarf: { floor: 11, roof: 'hall', walls: STEEL, roofs: GREY, inner: CEM, zomb: 5, wall: 'steel', names: ['โรงงานน้ำตาลทุ่งใหม่'], signs: [0x1f4f6a], loot: { crate: 'cargo', sacks: 'millrice', desk: 'office', boxes: 'boxes' },
    rows: cut(box('---w---w---w---w---w----', ['|DD.e.k.UU.u.gg.gg..RRRR.|', '|h.....................R.|', '|....kk..................d', '|........๕๕๕.๕๕๕.๕๕๕.....|', '|........๕๕๕.๕๕๕.๕๕๕.....|', 'w........๕๕๕.๕๕๕.๕๕๕.....w', '|........................|', 'd...๖๖๖๖.๖๖๖๖.๖๖๖๖.......d',
      '|........................|', 'w.cc.cc.RR.RR.RR......gg.w', '|.c..c..R..R..R.......g..|', '|........................|', 'w.xx.xx.....ZZZ.ZZZ......w', '|...............yy..kkk..|'], '-ssss--d--ssss--d--ssss-'), ['v', 6, 0, '|d|'], ['h', 0, 3, '------']) },
  factoff: { floor: 5, roof: 'flat', walls: [0xdcd8c6, 0xd0d8d8], roofs: [0x8a8a84], inner: [0xe2e0d0], zomb: 2.5, glass: true, loot: { desk: 'office' },
    rows: cut(box('-w--w--w--w-', ['|DDe.DDe.DD.k|', '|h...h...h..k|', '|............|', '|..........L.|', '|...........l|', 'wYY..NN..v..p|', '|............|'], '-w--dd--w---'), ['h', 0, 3, '--d------d--'], ['v', 10, 3, '|d'], ['h', 10, 5, '--']) },
  furnf: { floor: 11, roof: 'hall', walls: STEEL, roofs: RUST, inner: CEM, zomb: 4, wall: 'steel', names: ['โรงงานไม้ทุ่งใหม่'], signs: [0x6b4a2c], loot: { lumber: 'woodf', crate: 'woodf', wardrobe: 'none', boxes: 'hardware' },
    rows: box('--w---w---w---w---', ['|ZZZ.ZZZ.ZZZ.UU.uu.|', '|..................d', '|..๔๔...๔๔...๔๔....|', 'w..................w', '|..๔๔...๔๔...๔๔....|', '|..................|', 'wTT.TT.WW.SS.BB.cc.w', '|............BB....|', '|..................d', '|DDe....xx.....kkk.|', '|h.................|'], '-ssss---d---ssss--') },
  chickhs: { floor: 1, roof: 'shed', walls: [0x9a8a6a, 0x8a7a5a], roofs: GREY, inner: WOODI, zomb: 2, wall: 'plank', loot: { crate: 'hardware', sacks: 'millrice' },
    rows: box('-xx-xx-xx-xx-xx-xx-xx-w-', ['|ΓΓΓ.ΓΓΓ.ΓΓΓ.ΓΓΓ.ΓΓΓ.RR..|', 'd........................d', '|ΓΓΓ.ΓΓΓ.ΓΓΓ.ΓΓΓ.ΓΓΓ.R...|', '|........................|', '|ΓΓΓ.ΓΓΓ.ΓΓΓ.ΓΓΓ.ΓΓΓ...c.|', 'd........................d', '|ΓΓΓ.ΓΓΓ.....ΓΓΓ.ΓΓΓ.gg..|'], '-xx-xx--dd-xx-xx-xx-w---') },
  silohs: { floor: 11, roof: 'hall', walls: STEEL, roofs: GREY, inner: CEM, zomb: 3, wall: 'steel', names: ['ลานรับซื้อข้าว'], signs: [0x2f6f3a], loot: { sacks: 'millrice', desk: 'office' },
    rows: box('--w----w---', ['|UU.u...gg.g|', '|...........d', '|.๗๗๗..RRR..|', 'w.๗๗๗..R....w', '|...........|', '|DDe..RRR.RR|', '|h....R.....|'], '-ssss--d---') },
  kilnhs: { floor: 1, roof: 'shed', walls: WOODW, roofs: RUST, inner: WOODI, zomb: 2, loot: { crate: 'tools' },
    rows: box('--------------', ['|๑๑.๑๑.๑๑.๑๑.uc|', '|..............|', 'o๑๑.๑๑.๑๑.๑๑...o', 'o..............o', 'o๑๑.๑๑.๑๑.๑๑...o', '|..............|', '|UU.....g...ZZZ|', '|..............|'], 'oooo-oooo-oooo') },
  depot: { floor: 11, roof: 'hall', walls: STEEL, roofs: GREY, inner: CEM, zomb: 5, wall: 'steel', names: ['ศูนย์ขนส่งสินค้า'], signs: [0xb8461e], loot: { crate: 'cargo', boxes: 'boxes', desk: 'office' },
    rows: cut(box('--ssss----ssss------', ['|c.....cc........DDe.|', '|.................h..|', 'wcc.cc.xx.cc.RR......w', '|c..c..x..c..R.....kk|', 'd....................d', 'wcc.cc.xx.cc.RR......w', '|c..c..x..c..R....yy.|', '|....................|', '|....................|', '|u..................g|'], '-ssss-ssss-ssss-d---'), ['v', 16, 0, '|d'], ['h', 16, 2, '----']) },
  junkhut: { floor: 11, roof: 'shed', walls: [0x8a8478, 0x9a7a5a], roofs: RUST, inner: CEM, zomb: 2, wall: 'steel', names: ['รับซื้อของเก่า'], signs: [0xb8461e], loot: { crate: 'parts', locker: 'locker' },
    rows: box('-w--w--', ['|UU.u..b|', '|......b|', '|y.....X|', 'w.......|', '|kk..h.c|'], '--d--w-') },
  toilets: { floor: 5, roof: 'flat', walls: [0xd8dcd2, 0xcfd8d8], roofs: [0x8a8a84], inner: [0xe2e8e6], zomb: 1.5,
    rows: cut(box('-w-w-w-w-', ['|L.L.L..ll|', '|.........|', '|.........|', '|.......v.|', '|.........|'], '--oo--oo-'), ['v', 2, 0, '||'], ['v', 4, 0, '||'], ['v', 6, 0, '||'], ['h', 0, 2, 'd-d-d-']) },
  reststop: { floor: 5, roof: 'hall', walls: [0xd8cdb0], roofs: [0x3f6e55, 0xa8492e], inner: [0xe2dcc4], zomb: 3, names: ['จุดพักรถทุ่งใหม่'], signs: [0x1f6a42],
    rows: box('--w---w---w---', ['|KOs.KOs.KOs.FF|', '|..............|', '|nn..nn..nn....d', '|..............|', 'wTT.TT.TT.TT...w', '|h..h..h..h....|', '|TT.TT.TT...CCv|', '|..............|'], '-oooo-oooo-oo-') },
  nursery: { floor: 1, roof: 'shed', walls: WOODW, roofs: RUST, inner: WOODI, zomb: 1, names: ['สวนสมพร พันธุ์ไม้'], signs: [0x2f6f3a],
    rows: box('-w----w-', ['|II.II..c|', '|........|', 'wpp.pp.X.w', '|........|', '|pp.pp..p|', '|........|'], '-ooooo--') },
  // ───── ทางรถไฟ ─────
  halt: { floor: 11, roof: 'gable', walls: [0xd8b878, 0xc9b48a], roofs: [0x8a3a22, 0x5a4a3a], inner: WOODI, zomb: 1, wall: 'plank', names: ['ทุ่งใหม่'], signs: [0x3a3a38], loot: { desk: 'office' },
    rows: cut(box('-w--------', ['|DDe.NN.NN.|', '|h.........o', '|..r.......o', 'w....NN.NN.o', '|..........|'], '-w--oooooo'), ['v', 4, 0, '||d||']) },
  wagon: { floor: 6, roof: 'hall', walls: [0x7a3b2c, 0x5a4a40], roofs: [0x4a4640], inner: WOODI, zomb: 1, wall: 'steel', loot: { crate: 'cargo', boxes: 'boxes' },
    rows: box('---', ['|c.c|', '|c..|', '|...|', 'o...o', 'o...o', '|...|', '|x.c|', '|x.c|'], '---') },
  // ───── สนามบินเล็ก ─────
  terminal: { floor: 5, roof: 'flat', walls: AIR, roofs: [0x8a9296], inner: [0xe6ebe8], zomb: 4, glass: true, names: ['สนามบินดงร้าง'], signs: [0x1f4f8a], loot: { desk: 'office', crate: 'cargo', boxes: 'bags' },
    rows: cut(box('-w--w---w-w---w-w---w--w--w-w---ssss--', [
      '|DDe.DDk@@.DDkL.L..lKOsF.CC.Hkk.eΠ....x|', '|h...h.....h.......l.............Π....x|', '|...................KK.X...............|', '|ee....cTT...F...............c.........|', '|.................................ΛΛΛΛ.|', '|..ΔΔ.ΔΔ.ΔΔ........TT.TT.TT.......ΛΛΛΛ.|', 'd..................h..h..h.............d',
      '|....ΞΞΞ.ΞΞΞ...ΞΞΞ.ΞΞΞ...ΞΞΞ...........|', '|......................................|', '|....ΞΞΞ.ΞΞΞ...ΞΞΞ.ΞΞΞ...ΞΞΞ...........|', 'd............Θ...........Θ.............d', '|v..............................p......|', '|......Π..........Π..............c.x.c.|', '|......Π..........Π..............c...x.|'
    ], '-ww-dd-ww-ww-dd-ww-ww-dd-ww-ww---ssss-'), ['v', 7, 0, '||||'], ['v', 13, 0, '||||'], ['v', 19, 0, '||||'], ['v', 28, 0, '||||'], ['v', 32, 0, '|||||o|'], ['h', 0, 4, '---d------d-----o--ooooooooo--d-'], ['h', 32, 7, '------'], ['v', 32, 7, '||d||||']) },
  hangar: { floor: 11, roof: 'hall', walls: STEEL, roofs: [0x8a9296], inner: CEM, zomb: 3.5, wall: 'steel', names: ['โรงเก็บเครื่องบิน'], signs: [0x1f4f8a], loot: { crate: 'avia', boxes: 'electronics', desk: 'office' },
    rows: box('---w---w---w---w---w--', ['|UU.uu.kkk.gg.ZZZ.yy.c.|', '|......................d', '|......................|', '|cc..................gg|', '|.......๒๒๒๒๒๒๒๒.......|', 'w.......๒๒๒๒๒๒๒๒.......w', '|x......๒๒๒๒๒๒๒๒......c|', '|.......๒๒๒๒๒๒๒๒.......|', 'wx......๒๒๒๒๒๒๒๒......cw', '|.......๒๒๒๒๒๒๒๒.......|', '|.......๒๒๒๒๒๒๒๒.......|',
      '|......................|', 'wDDe.................xxw', '|h...................x.|', '|......................|', '|c....................g|', 'w......................w', '|c....................g|'], '---oooo-oooooo-oooo---') },
  airshop: { floor: 11, roof: 'shed', walls: STEEL, roofs: GREY, inner: CEM, zomb: 3, wall: 'steel', loot: { crate: 'parts', boxes: 'electronics', desk: 'office' },
    rows: box('--w---w---w---', ['|UU.UU.uu.kk.gg|', '|..............d', '|..cc.....cc..y|', 'w..............w', '|e....TT.TT...y|', '|DD............|', 'wh.....gg...xx.w', '|..............|', '|c............c|'], '-ssss-ssss--d-') },
  ctower: { floor: 5, roof: 'flat', walls: AIR, roofs: [0x8a9296], inner: [0xe2e8e6], zomb: 3, loot: { desk: 'office', crate: 'avia', boxes: 'electronics' },
    rows: box('-w---w-', ['|kk.@@.e|', '|......e|', '|DD....c|', 'wh......d', '|..TT...|', '|x.h...v|', '|.......|'], '-w-d-w-') },
  firest: { floor: 11, roof: 'flat', walls: [0xc9584a, 0xb84a3c], roofs: [0x8a8a84], inner: [0xe2dcc4], zomb: 3, names: ['ดับเพลิงและกู้ภัย'], signs: [0x8a2020], loot: { locker: 'fireeq', crate: 'fireeq', boxes: 'fireeq' },
    rows: cut(box('--w---w---w--w--', ['|uu.UU.kkk.b.b.kk|', '|..........b.b...|', '|.๓๓๓............|', '|.๓๓๓...c..TT..OK|', '|.๓๓๓...c..h...sF|', '|.๓๓๓............w', '|.๓๓๓...x..DD..SS|', '|.๓๓๓......h.....|', '|................d'], '-ssss-ssss--w-d-'), ['v', 10, 0, '||||d||||']) },
  fueldep: { floor: 11, roof: 'shed', walls: [0xb8b4a4], roofs: GREY, inner: CEM, zomb: 2, wall: 'brick', names: ['คลังน้ำมัน ห้ามสูบบุหรี่'], signs: [0x8a2020], loot: { crate: 'fuel', desk: 'office' },
    rows: box('--w--w--', ['|ggg.ggg.|', '|cc....cu|', '|........d', '|ggg.DDe.|', 'w....h...|', '|........|'], '-sss--d-') },
  // ───── ทุ่งด้านตะวันออก ─────
  pumphs: { floor: 11, roof: 'shed', walls: [0xc9c4b4, 0xb8c4c4], roofs: RUST, inner: CEM, zomb: 1.5, loot: { crate: 'tools' },
    rows: box('-w--w-', ['|UU.u.g|', '|......|', '|.๘๘...d', '|......|', '|c....k|'], '--d-w-') },
  scouthall: { floor: 11, roof: 'gable', walls: WOODW, roofs: [0x3f6e55, 0x7a3b2c], inner: WOODI, zomb: 2, wall: 'plank', names: ['ค่ายลูกเสือทุ่งใหม่'], signs: [0x6b4a2c], loot: { crate: 'camp', locker: 'camp' },
    rows: box('--w---w---w---', ['|QQQ......cc.kk|', '|..............|', '|NN.NN.NN......d', 'w..............w', '|NN.NN.NN...TT.|', '|...........h..|', 'wNN.NN.NN......w', '|..............|'], '-ooo-ooo-ooo--') },
  swhouse: { floor: 11, roof: 'flat', walls: [0xc9c4b4, 0xd0d0c4], roofs: [0x8a8a84], inner: [0xdcdcd0], zomb: 2, names: ['สถานีไฟฟ้าย่อย'], signs: [0x8a2020], loot: { desk: 'office', crate: 'electronics', boxes: 'electronics' },
    rows: box('-w----w-', ['|ee.kk.uu|', '|........|', '|DD......|', '|h....UU.|', '|........d', '|c......x|'], '-w-d--w-') },
  // ───── ถ้ำ ─────
  cave: { floor: 15, roof: 'flat', walls: ROCK, roofs: [0x4a4842], inner: [0x55524a], zomb: 9, dark: true, loot: { crate: 'smug', boxes: 'smug', drawer: 'smug', locker: 'army' }, rows: rockPlan(CAVES.cave, [6, 7], [15, 16], []) },
  cavelet: { floor: 15, roof: 'flat', walls: ROCK, roofs: [0x4a4842], inner: [0x55524a], zomb: 0, dark: true, loot: { crate: 'smug', boxes: 'camp' }, rows: rockPlan(CAVES.cavelet, [], [], [4, 5]) },
  // ───── เหมืองหิน ─────
  qoffice: { floor: 5, roof: 'hip', walls: [0xd8ccb0, 0xc9c4b4], roofs: ROOFS, zomb: 2.5, names: ['สำนักงานเหมืองหิน'], signs: [0x6b4a2c], loot: { desk: 'office', crate: 'tools' },
    rows: cut(box('-w--w--w--w--', ['|DDe.DDe.kk.JL|', '|h...h.......l|', '|.............|', '|.............d', '|YY..NN..TT..v|', 'w........h....w', '|p...........c|'], '-w--d--w-d-w-'), ['v', 4, 0, '|||'], ['v', 8, 0, '|||'], ['v', 11, 0, '|||'], ['h', 0, 3, '--d---d--d-d-']) },
  qdorm: { floor: 6, roof: 'gable', walls: WOODW, roofs: RUST, inner: WOODI, zomb: 2.5, wall: 'plank', warm: true,
    rows: cut(box('-w---w---w---w--', ['|b.brb.brb.brb.br|', '|b.b.b.b.b.b.b.b.|', '|k...k...k...k...|', '|................|', '|NN....NN....j..j|'], '-ooo-oooooo-ooo-'), ['v', 4, 0, '|||'], ['v', 8, 0, '|||'], ['v', 12, 0, '|||'], ['h', 0, 3, '-d---d---d---d--']) },
  weigh: { floor: 11, roof: 'shed', walls: [0xc9c4b4, 0xa8b4b0], roofs: GREY, inner: CEM, zomb: 1, loot: { desk: 'office', boxes: 'boxes' },
    rows: box('-w-w-', ['|DD.ek|', '|h....|', 'w.....w', '|j...x|'], 'w-d-w') },
  crushhs: { floor: 11, roof: 'hall', walls: STEEL, roofs: RUST, inner: CEM, zomb: 3, wall: 'steel', loot: { crate: 'tools', desk: 'office' },
    rows: box('--w----w--', ['|UU.uu.gg.c|', '|..........d', '|.๗๗๗..๗๗๗.|', 'w.๗๗๗..๗๗๗.w', '|..........|', '|kk..DDe..c|', '|....h.....|'], '-ssss-d-w-') },
  blasthut: { floor: 11, roof: 'flat', walls: [0x8a8c84], roofs: [0x6f7264], inner: [0xa9ab98], zomb: 14, wall: 'steel', names: ['คลังวัตถุระเบิด อันตราย'], signs: [0x8a2020], loot: { crate: 'blast', locker: 'army', desk: 'office' },
    rows: cut(box('---------', ['|ΣΣ.ΣΣ.ΣΣΣ|', '|.........|', '|Σ.......k|', '|Σ.cc....k|', '|.........|', '|DD......e|'], '---L-----'), ['h', 0, 4, '----L----']) },
};

export const HILLS: Pack = {
  objs: [
    // ภูเขา
    O('crag8', 'ผาหินปูน', 8, 8, 11, 1, .2), O('crag84', 'ผาหินปูน', 8, 4, 9, 1, .2), O('crag4', 'ผาหินปูน', 4, 4, 7.5, 1, .16), O('crag2', 'แท่งหิน', 2, 2, 4.2, 1, .14),
    O('face', 'หน้าผาเหมือง', 4, 2, 7, 1, .1), O('stoneheap', 'กองหิน', 3, 3, 1.8, 1, .22), O('stalag', 'หินงอก', 1, 1, 1.7, 2, .3), O('stalagb', 'เสาหินงอก', 2, 2, 2.6, 1, .2), O('caver', 'ผนังถ้ำ', 1, 1, .4, 1, 0), O('caver2', 'ผนังถ้ำ', 2, 2, .4, 1, 0), O('spring', 'น้ำผุดในถ้ำ', 2, 2, .4, 1, .3, { jar: 400 }),
    // เหมือง
    O('crusher', 'เครื่องโม่หิน', 4, 6, 6.2, 1, .12, { cont: 'tools', cap: 20 }), O('convey', 'สายพานลำเลียงหิน', 2, 7, 4.4, 1, .16), O('digger', 'รถแบ็กโฮ', 3, 6, 3.6, 1, .16, { cont: 'trunk', cap: 25 }), O('dumper', 'รถบรรทุกหิน', 3, 7, 3.2, 1, .16, { cont: 'trunk', cap: 30 }),
    O('tnt', 'ลังวัตถุระเบิด', 1, 1, .7, 1, .1, { cont: 'blast', cap: 30 }), O('fueltank', 'ถังน้ำมันใหญ่', 2, 4, 2.4, 1, .14, { cont: 'fuel', cap: 40 }),
    // หมู่บ้านและโรงงาน
    O('fieldtank', 'ถังน้ำหมู่บ้าน', 2, 2, 12, 1, .24, { jar: 200 }), O('veg', 'แปลงผัก', 2, 1, .5, 0, 0, { cont: 'veg', cap: 10 }), O('huller', 'เครื่องสีข้าว', 3, 2, 2.4, 1, .12), O('vat', 'หม้อต้มน้ำตาล', 3, 3, 3, 1, .16), O('beltin', 'สายพานในโรงงาน', 4, 1, .95, 1, .08), O('tsaw', 'โต๊ะเลื่อยไม้', 2, 1, 1, 1, .08, { cont: 'woodf', cap: 15 }),
    O('cages', 'กรงไก่', 3, 1, 1.3, 1, .06, { cont: 'eggs', cap: 15 }), O('feedsilo', 'ถังอาหารสัตว์', 2, 2, 6.4, 1, .2), O('ricemat', 'ลานตากข้าว', 4, 3, .06, 0, 0), O('kiln', 'เตาเผาอิฐ', 5, 5, 4.6, 1, .16), O('bricks', 'กองอิฐ', 2, 1, 1, 1, .08),
    O('junkcar', 'ซากรถซ้อนกัน', 2, 4, 2.4, 1, .1, { cont: 'parts', cap: 30 }), O('trailer', 'ตู้พ่วงรถบรรทุก', 3, 9, 3.9, 1, .14, { cont: 'cargo', cap: 60 }), O('tipper10', 'รถสิบล้อ', 3, 8, 3.3, 1, .14, { cont: 'trunk', cap: 40 }),
    // ทางรถไฟ
    O('track', 'รางรถไฟ', 3, 4, .2, 0, 0), O('xsign', 'ป้ายทางข้ามรถไฟ', 1, 1, 2.8, 2, .1), O('signal', 'เสาสัญญาณรถไฟ', 1, 1, 6, 2, .14), O('telepole', 'เสาโทรเลข', 1, 1, 6.5, 2, .14), O('tankwag', 'ตู้รถไฟบรรทุกน้ำมัน', 3, 8, 3.6, 1, .1, { cont: 'fuel', cap: 60 }), O('flatwag', 'ตู้รถไฟบรรทุกซุง', 3, 8, 2.6, 1, .1, { cont: 'lumber', cap: 60 }),
    // สนามบินเล็ก
    O('plane', 'เครื่องบินเล็ก', 8, 7, 2.7, 1, .2, { cont: 'avia', cap: 40 }), O('planex', 'ซากเครื่องบินตก', 8, 7, 2.7, 1, .2, { cont: 'avia', cap: 40 }), O('windsock', 'ถุงลม', 1, 1, 5.6, 2, .12), O('rwlight', 'ไฟทางวิ่ง', 1, 1, .4, 0, 0), O('bagtrolley', 'รถเข็นกระเป๋า', 1, 2, 1.2, 1, .14, { cont: 'bags', cap: 25 }),
    O('checkin', 'เคาน์เตอร์เช็กอิน', 2, 1, 1.15, 1, .06, { o: 'front', cont: 'office', cap: 15 }), O('xgate', 'ประตูตรวจโลหะ', 1, 1, 2.2, 0, 0, { o: 'front' }), O('bagbelt', 'สายพานกระเป๋า', 4, 2, .7, 1, .1, { cont: 'bags', cap: 40 }), O('seats', 'เก้าอี้พักรอ', 3, 1, .85, 1, .14, { o: 'front' }), O('firetr', 'รถดับเพลิง', 3, 6, 3, 1, .14, { cont: 'fireeq', cap: 40 }),
    // ทุ่งด้านตะวันออก
    O('pumpset', 'เครื่องสูบน้ำ', 2, 1, 1.1, 1, .1, { dis: [['scrap', 3], ['wire', 1]] }), O('xformer', 'หม้อแปลงไฟฟ้า', 2, 2, 2.8, 1, .12), O('pylon', 'เสาไฟแรงสูง', 2, 2, 15, 1, .2),
  ],
  plans: PLANS,
  legend: { Γ: 'cages', Δ: 'checkin', Θ: 'xgate', Λ: 'bagbelt', Ξ: 'seats', Π: 'bagtrolley', Σ: 'tnt', Φ: 'stalag', Ψ: 'stalagb', Ω: 'spring', '๑': 'bricks', '๒': 'plane', '๓': 'firetr', '๔': 'tsaw', '๕': 'vat', '๖': 'beltin', '๗': 'huller', '๘': 'pumpset', '๙': 'caver', ฤ: 'caver2', ฦ: 'campfire', ฃ: 'mat' },
  loot: {
    blast: { rolls: [2, 5], none: .04, t: [['gascan', 6], ['bottle', 7, 2, 5], ['lighter', 5, 1, 2], ['nails', 8, 30, 80], ['scrap', 6, 2, 6], ['wire', 5, 2, 4], ['shell', 6, 8, 18], ['ammo308', 5, 6, 16], ['ammo9', 5, 10, 24], ['helmet', 3], ['hardhat', 3], ['cracker', 6, 3, 8], ['firework', 2.5, 1, 3], ['molotov', 1.8, 1, 2], ['rope', 3, 1, 2]] },
    avia: { rolls: [2, 4], none: .08, t: [['firstaid', 5], ['cannedfruit', 5, 1, 3], ['noodle', 3, 1, 4], ['water', 6, 1, 2], ['walkie', 4], ['battery', 6, 2, 5], ['flashlight', 4], ['jacket', 3], ['energy', 4, 1, 2], ['bandage', 4, 1, 3], ['elec', 4, 1, 3], ['gascan', 2.5], ['rope', 2], ['hikingbag', 1]] },
    bags: { rolls: [1, 3], none: .15, t: [['jacket', 6], ['pakaoma', 4], ['schoolbag', 4], ['yam', 3], ['hikingbag', 2.2], ['choco', 5, 1, 2], ['chips', 4, 1, 2], ['para', 4], ['coldmed', 3], ['battery', 4, 1, 3], ['flashlight', 2], ['liquor', 3], ['mask', 3], ['inhaler', 3], ['driedbanana', 3, 1, 3], ['takrut', .4]] },
    fuel: { rolls: [1, 3], none: .1, t: [['gascan', 10, 1, 2], ['bottle', 4, 1, 3], ['rag', 4, 1, 3], ['wrench', 3], ['tire', 2], ['carbatt', 1.5], ['lighter', 2], ['scrap', 3, 1, 2]] },
    fireeq: { rolls: [2, 4], none: .08, t: [['axe', 6], ['helmet', 5], ['rope', 5, 1, 2], ['flashlight', 5], ['firstaid', 3], ['bandage', 5, 1, 3], ['raincoat', 4], ['crowbar', 4], ['water', 5], ['walkie', 2.5], ['mask', 4, 1, 2], ['battery', 3, 1, 3]] },
    parts: { rolls: [1, 4], none: .12, t: [['tire', 8], ['carbatt', 3.2], ['scrap', 11, 2, 5], ['wire', 5, 1, 2], ['wrench', 4], ['gascan', 3.5], ['elec', 3, 1, 2], ['screwdriver', 3], ['tape', 3], ['rag', 3, 1, 3]] },
    woodf: { rolls: [2, 4], none: .05, t: [['plank', 16, 3, 8], ['nails', 8, 15, 40], ['stick', 5, 2, 4], ['saw', 3], ['hammer', 3], ['tape', 3], ['rope', 2]] },
    millrice: { rolls: [1, 2], none: .1, t: [['rice', 18, 2, 5], ['paddy', 8, 6, 20], ['s_corn', 2, 2, 6]] },
    eggs: { rolls: [1, 2], none: .3, t: [['egg', 14, 2, 6], ['l_hen', 1.6], ['manure', 5, 1, 3]] },
    veg: { rolls: [1, 2], none: .12, t: [['basil', 6, 2, 4], ['chili', 6, 2, 5], ['eggplant', 6, 1, 4], ['longbean', 6, 1, 4], ['morning', 6, 1, 3], ['pumpkin', 2], ['corn', 4, 1, 3], ['s_basil', 1.5, 1, 4], ['s_eggplant', 1.5, 1, 4]] },
    smug: { rolls: [2, 4], none: .06, t: [['liquor', 5, 1, 2], ['cannedfish', 7, 2, 6], ['noodle', 5, 2, 6], ['water', 6, 1, 3], ['ammo9', 5, 8, 20], ['shell', 3, 4, 10], ['pistol', .9], ['shotgun', .5], ['walkie', 2], ['battery', 4, 2, 4], ['firstaid', 2.5], ['torch', 4, 1, 2], ['rope', 3], ['machete', 2], ['takrut', 1]] },
  },
  place: { villshop: 'shop', noodlesh: 'market', motofix: 'work', ricemill: 'work', kidschool: 'school', workrow: 'house', farmc: 'house', farmd: 'house', sugarf: 'factory', factoff: 'office', furnf: 'work', chickhs: 'field', silohs: 'work', kilnhs: 'work', depot: 'work', junkhut: 'work', toilets: 'street', reststop: 'market', nursery: 'field', halt: 'street', wagon: 'work',
    terminal: 'office', hangar: 'work', airshop: 'work', ctower: 'army', firest: 'work', fueldep: 'work', pumphs: 'work', scouthall: 'school', swhouse: 'work', qoffice: 'office', qdorm: 'work', weigh: 'work', crushhs: 'work', blasthut: 'army', cave: 'forest', cavelet: 'forest' },
  areas: {
    nongprue: [72, 50, 'หมู่บ้านเงียบ ๆ กลางนา'], thungmai: [84, 52, 'หมู่บ้านริมทุ่ง มีโรงเรียนเล็ก'], facstrip: [40, 34, 'โรงงานและลานรถบรรทุก'], junk: [18, 17, 'อะไหล่รถเพียบ'], halt: [14, 16, 'ตู้รถไฟจอดทิ้งบนราง'], reststop: [18, 18, 'ของกินและห้องน้ำ'],
    airfield: [105, 55, 'โล่งและเงียบ ของดีอยู่ในอาคาร'], reservoir: [40, 26, 'น้ำใสกว่าคลอง'], scout: [38, 28, 'เต็นท์และของเดินป่า'], substation: [15, 14, 'ระวังไฟดูด'], estate: [30, 26, 'สวนผลไม้และยุ้ง'],
    quarry: [42, 28, 'บ่อหิน เครื่องจักร และคลังระเบิด'], cave: [18, 14, 'มืดสนิท เตรียมไฟฉาย'], cavelet: [7, 6, 'ที่หลบฝนของใครบางคน'], lookout: [12, 10, 'มองเห็นทั้งจังหวัด'], hillpost: [16, 12, 'ทางขึ้นเขาหิน'], picnic: [14, 10, 'โต๊ะปิกนิกใต้ต้นจามจุรี'], blast: [12, 11, 'อันตราย มีทั้งของดีและฝูงซอมบี้'], farm2: [36, 22, 'ไข่ไก่ในกรงยังพอมี'],
  },
  rank: { quarry: 7, cave: 6, airfield: 8, nongprue: 7, thungmai: 7, facstrip: 5, halt: 4, junk: 4, reservoir: 4, scout: 4, reststop: 3, substation: 3, estate: 3, hillpost: 3, lookout: 3, cavelet: 1, picnic: 2, blast: 4, farm2: 3, quarryoff: 1, hangar: 3, firest: 3, ctower: 3, pump: 1, nursery: 1 },
};
