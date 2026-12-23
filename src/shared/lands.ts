/** แผ่นดินใหม่ทางตะวันออกและใต้ของอำเภอดงร้าง (ครบ 1024×1024): พื้น แม่น้ำลงทะเล ชายหาด เกาะ ทางหลัก และทางรถไฟ
 *  จากนั้นแต่ละผืนวางตึกและของเองตามลำดับ ตัวจังหวัด → ชายทะเล → เขาหิน (ลำดับนี้อยู่ในเซฟ ห้ามสลับ)
 *  ผลต้องเหมือนกันทุกเครื่อง: ห้ามใช้ Math.random เวลา หรือตรีโกณ */
import { CX, E, FL, MAP, OLD, SHUT, shut } from './const';
import { City } from './city';
import { Coast } from './coast';
import { OT } from './defs';
import { finishRooms } from './gen';
import { Ground } from './ground';
import { Hills } from './hills';
import { hash01 } from './rng';
import { idx, inMap, type World } from './world';

/** แนวหลักที่ทุกผืนใช้ร่วมกัน คิดจาก seed ครั้งเดียว */
export interface Layout {
  /** ทางหลวง: แถวแรกจาก 8 แถว (188–192) และเลื่อนจากค่ากลาง 191 กี่ช่อง ผังเมืองทั้งผืนเลื่อนตามเลขนี้ */ h1: number; dz: number;
  /** ถนนท่าเรือที่ต่อจากแผ่นเดิม กว้าง 5 */ v4: number;
  /** ถนนใหญ่กลางตัวจังหวัด กว้าง 8 ยาวจากเขาหินลงไปถึงทะเล */ av: number;
  /** ถนนเลียบทะเล กว้าง 5 */ cr: number;
  /** แถวที่ทะเลเริ่ม ของทุกคอลัมน์ x */ shore: Int16Array;
  /** ทางรถไฟ: จุดกึ่งกลางของคันทางกว้าง 5 ช่อง เรียงจากตะวันออกไปสุดราง ห่างกันไม่เกินหนึ่งช่อง */ rail: [number, number][];
  /** เกาะ: จุดกึ่งกลางและรัศมี */ isles: { k: 'fish' | 'light' | 'wild'; x: number; z: number; rx: number; rz: number }[];
}
/** ทางหลวง ถนนท่าเรือ และแม่น้ำแถวล่างสุดของแผ่นเดิม */
export interface Line { h1: number; v4: number; bank: number; wide: number }

/** คลื่นนุ่ม ๆ หนึ่งมิติ ยาวช่วงละ c ช่อง ผลอยู่ระหว่าง -1 ถึง 1 */
const wave = (seed: number, salt: number) => (x: number, c: number): number => { const X = x / c, i = Math.floor(X), u = X - i, q = u * u * (3 - 2 * u), a = hash01(seed ^ (i * 7919 + salt)), b = hash01(seed ^ ((i + 1) * 7919 + salt)); return (a + (b - a) * q) * 2 - 1; };

/** พื้น น้ำ และทางหลักของแผ่นดินใหม่ทั้งหมด */
class Base extends Ground {
  constructor(W: World, private L: Layout, private at: Line, seed: number, occ: Uint8Array) { super(W, MAP, seed, 0x7a11d5e3, 90000, occ); }
  run(): void { this.land(); this.river(); this.sea(); this.isles(); this.roads(); this.rail(); this.bars(); }

  private land(): void {
    const { W, seed } = this;
    for (let z = 0; z < MAP; z++) for (let x = z < OLD ? OLD : 0; x < MAP; x++) { const a = x - CX, b = z - CX, n = hash01((a >> 3) * 73856093 ^ (b >> 3) * 19349663 ^ seed) * .6 + hash01(a * 83492791 ^ b * 2971215073 ^ seed) * .4; W.floor[idx(x, z)] = n > .8 ? FL.dirt : FL.grass; }
    for (let z = 0; z < OLD; z++) this.occ.fill(1, idx(0, z), idx(OLD, z));
  }
  /** แม่น้ำดงกว้างขึ้นเรื่อย ๆ จนถึงปากอ่าว */
  private river(): void {
    const { W, L, at } = this, w = wave(this.seed, 31); let end = 0;
    for (let z = OLD; z < MAP; z++) {
      if (z < 770) { const t = (z - OLD) / 230, k = Math.max(0, (z - 690) / 54), n = Math.round(at.wide + 10 * t + 34 * k * k), c = at.bank + at.wide / 2 + (z - OLD) * .07 + w(z, 40) * 5 * Math.min(1, t * 3); W.river.a[z] = Math.round(c - n / 2); W.river.w[z] = Math.min(84, n); end = z; } else { W.river.a[z] = W.river.a[end]; W.river.w[z] = W.river.w[end]; }
      const a = W.river.a[z], n = W.river.w[z]; if (z > L.shore[a + (n >> 1)] + 2) continue; this.fill(a - 1 - (z % 7 < 3 ? 1 : 0), z, a + n + 1 + (z % 9 < 4 ? 1 : 0), z + 1, FL.dirt, 1); this.fill(a, z, a + n, z + 1, FL.water, 1);
    }
  }
  private sea(): void {
    const { W, L, occ } = this, w = wave(this.seed, 57);
    for (let x = 0; x < MAP; x++) {
      const s = L.shore[x], beach = x > 472 && x < 776, n = beach ? 22 + Math.round(w(x, 19) * 5) : 4 + Math.round(w(x, 11) * 2);
      for (let z = s - n; z < MAP; z++) { const i = idx(x, z); if (z >= s) { W.floor[i] = FL.water; occ[i] = 1; } else if (W.floor[i] !== FL.water) W.floor[i] = FL.sand; }
    }
  }
  /** เกาะ: หาดทรายล้อมรอบ ข้างในเป็นหญ้า */
  private isles(): void {
    const { W, L, seed } = this;
    for (const q of L.isles) for (let z = q.z - q.rz - 6; z <= q.z + q.rz + 6; z++) for (let x = q.x - q.rx - 6; x <= q.x + q.rx + 6; x++) {
      if (!inMap(x, z)) continue; const n = (hash01((x >> 3) * 7349 ^ (z >> 3) * 9151 ^ seed) - .5) * .2 + (hash01((x >> 1) * 5147 ^ (z >> 1) * 8513 ^ seed) - .5) * .06, d = ((x + .5 - q.x) / q.rx) ** 2 + ((z + .5 - q.z) / q.rz) ** 2 + n; if (d > 1) continue; const i = idx(x, z); W.floor[i] = d > .74 ? FL.sand : hash01((x >> 2) * 911 ^ (z >> 2) * 613 ^ seed) > .84 ? FL.dirt : FL.grass; this.occ[i] = 0;
    }
  }
  private roads(): void {
    const { W, L: { h1, v4, av, cr } } = this, A = FL.asphalt, G = FL.gravel;
    this.road(false, h1, 8, OLD, MAP, A, G); this.road(true, av, 8, 50, cr + 5, A, G); if (!shut(v4, OLD + 4)) this.road(true, v4, 5, 502, cr + 5, A, G);
    this.road(false, cr, 5, 130, 920, A, G);
    // สะพานไม้ของถนนเลียบทะเลข้ามแม่น้ำ
    let a = 999, b = 0; for (let z = cr; z < cr + 5; z++) { a = Math.min(a, W.river.a[z] - 2); b = Math.max(b, W.river.a[z] + W.river.w[z] + 2); } for (let z = cr - 1; z < cr + 6; z += 6) for (let x = a; x < b; x++) W.floor[idx(x, z)] = x > W.river.a[z] - 1 && x < W.river.a[z] + W.river.w[z] ? FL.water : FL.dirt; this.fill(a, cr, b, cr + 5, FL.wood, 1); for (let x = a; x < b; x++) for (const z of [cr, cr + 5]) W.setEdge(idx(x, z) * 2, E.rail, 0);
    // เส้นจราจร: ทางหลวงกับถนนใหญ่มีเส้นเหลืองคู่
    const near = (v: number, l: [number, number][]): boolean => l.some(([p, n]) => v > p - 4 && v < p + n + 1);
    for (let x = OLD - 2; x < MAP - 4; x += 6) if (!near(x, [[av, 8]])) { for (const e of [-.14, .14]) W.marks.push([x, h1 + 4 + e - .05, 6, .1, 1]); for (const e of [.35, 7.53]) W.marks.push([x, h1 + e, 6, .12, 0]); }
    for (let z = 52; z < cr - 4; z += 6) if (!near(z, [[h1, 8], [cr, 5]])) { for (const e of [-.14, .14]) W.marks.push([av + 4 + e - .05, z, .1, 6, 1]); for (const e of [.35, 7.53]) W.marks.push([av + e, z, .12, 6, 0]); }
    for (const q of this.ways) if (q.w < 8) this.dash(q);
  }
  /** คันทางรถไฟ ตัดกับถนนที่ไหนถนนอยู่บนสุด */
  private rail(): void {
    const { W, L } = this; for (const [x, z] of L.rail) for (let b = z - 2; b <= z + 2; b++) for (let a = x - 2; a <= x + 2; a++) { if (!inMap(a, b)) continue; const i = idx(a, b); this.occ[i] = 1; if (W.floor[i] !== FL.asphalt && W.floor[i] !== FL.water) W.floor[i] = FL.gravel; }
  }
  /** แผงกั้นและป้ายตรงถนนที่ยังไปต่อไม่ได้ */
  private bars(): void {
    const { L: { h1, v4, av, cr }, W } = this, bar = (v: boolean, p: number, w: number, at: number, r: number): void => { for (let k = 0; k < w; k += 2) this.obj('jersey', v ? p + k : at, v ? at : p + k, v ? 0 : 1); this.board(v ? p - 2 : at, v ? at : p - 2, r, ['ทางขาด', 'กำลังซ่อม ยังผ่านไม่ได้'], 3); };
    for (const [z, r] of [[88, 0], [377, 2]]) if (shut(av, r ? z + 6 : z - 6)) bar(true, av, 8, z, r); if (shut(v4, OLD + 4)) void cr; void h1; void W;
  }
}

/** ผังร่วม: แนวชายฝั่ง ทางรถไฟ และเกาะ */
function layout(at: Line, seed: number): Layout {
  const w = wave(seed, 11), shore = new Int16Array(MAP); for (let x = 0; x < MAP; x++) shore[x] = 744 + Math.round(w(x, 74) * 13 + w(x + 400, 27) * 6);
  const rail: [number, number][] = [], P: [number, number][] = [[1023, 358], [702, 358], [686, 361], [673, 369], [665, 381], [662, 398], [662, 640], [658, 654]];
  for (let k = 0; k + 1 < P.length; k++) { const [x0, z0] = P[k], [x1, z1] = P[k + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)); for (let i = k ? 1 : 0; i <= n; i++) rail.push([Math.round(x0 + (x1 - x0) * i / n), Math.round(z0 + (z1 - z0) * i / n)]); }
  return { h1: at.h1, dz: at.h1 - 191, v4: at.v4, av: 757, cr: 665, shore, rail, isles: [{ k: 'fish', x: 226, z: 884, rx: 74, rz: 42 }, { k: 'light', x: 560, z: 908, rx: 36, rz: 25 }, { k: 'wild', x: 836, z: 888, rx: 58, rz: 36 }] };
}

/** ต่อแผ่นดินใหม่เข้ากับแผ่นเดิม */
export function lands(w: World, at: Line, seed: number): void {
  const L = layout(at, seed), occ = new Uint8Array(MAP * MAP);
  // เปิดด่านตะวันออก: แถวแท่งกั้นชั้นในเคยปิดทางหลวงสนิท เว้นเลนกลางให้รถผ่าน
  for (const z of [at.h1 + 2, at.h1 + 4]) for (const id of [...w.at[idx(498 + ((z - at.h1) / 2 & 1), z)] ?? []]) if (w.objs.get(id)!.t === OT('jersey')) w.removeObj(id);
  for (const b of w.boards.values()) if (b.t[0] === 'ปิดถนน') { b.t = ['ตัวจังหวัด', '300 เมตร']; b.c = 0x1f6a42; }
  new Base(w, L, at, seed, occ).run();
  for (const P of [City, Coast, Hills]) { const n = w.buildings.length; w.lands.push({ b: n, v: w.vehs.length, l: w.lamps.length }); new P(w, L, seed, occ).run(); finishRooms(w, MAP, MAP, n); }
  for (const [x0, z0, x1, z1] of SHUT) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) w.block[idx(x, z)]++;
}
