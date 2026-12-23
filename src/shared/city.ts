/** ตัวจังหวัดดงหลวง (x 512–1023, z 88–379) ผังถนนเป็นตาราง ตึกแถวล้อมบล็อก มีซอยกลางบล็อก ที่หมายใหญ่อยู่ในบล็อกของตัวเอง
 *  ต้องให้ผลเหมือนกันทุกเครื่อง: ห้ามใช้ Math.random เวลา หรือตรีโกณ */
import { E, FL, MAP } from './const';
import { BEND, bend } from './citydata';
import { rect } from './gen';
import { Ground, type Way } from './ground';
import type { Layout } from './lands';
import { OBJS, OT, VEHS } from './defs';
import { PLANS, type Plan } from './plans';
import { idx, type Building, type VehSpawn, type World } from './world';

/** เลขวัตถุของผืนนี้เริ่มที่นี่ ต้นไม้ตามธรรมชาติเริ่มที่ WILD จะได้ไม่เลื่อนเมื่อเนื้อหาเปลี่ยน */
const FIRST = 30000, WILD = FIRST + 15000;
/** ถนนเหนือ–ใต้ (แถวแรก) ช่องที่สี่คือถนนใหญ่ · ถนนตะวันตก–ออก ช่องที่สามคือทางหลวง ทั้งหมดเลื่อนตาม L.dz */
const VX = [592, 646, 700, 757, 812, 866, 936], HZ = [104, 146, 191, 238, 284, 331], X0 = 512, X1 = 1023, Z0 = 88, Z1 = 379;
type Box = [number, number, number, number];
/** สีตึกแถวทั้งช่วง สีเดียวกันเป็นคูหาติด ๆ กัน */
const TONE = [0xd9d2c2, 0xc9bda6, 0xbfc7c4, 0xd4c3b0, 0xd8cdb0, 0xcfd6c8, 0xd6c0a4, 0xe2d8b8, 0xb8c4cc, 0xdcc4bc, 0xc8d4c0, 0xe0dcd0];
/** สีพื้นดาดฟ้า บางหลังทากันซึม */
const DECK = [0x8f8f88, 0x9a968a, 0x84888a, 0xa39c8c, 0x8a8f84, 0x9a978c, 0x6f8a78, 0x9a7260, 0x7a8a98];
/** ร้านหนึ่งคูหาและสองคูหาที่สับกองไว้หยิบ ของหนักเครื่องอย่างร้านชำมีน้อย */
const SMALL = ['rowhome', 'rowhome', 'rowhome', 'coffee0', 'coffee1', 'phonefix0', 'phonefix1', 'bookstat0', 'bookstat1', 'tailor0', 'tailor1', 'washhouse0', 'washhouse1', 'dentist0', 'toyshop0', 'toyshop1', 'herbal0', 'herbal1', 'liquor0', 'liquor1', 'barber0', 'barber1', 'noodle0', 'noodle1', 'pharmacy0', 'netcafe1', 'clothes0', 'electronics1', 'coffin0', 'grocery1'];
const BIG = ['furnit0', 'bigfood0', 'twenty0', 'autopart0', 'snooker0', 'sportshop0', 'cityclinic0'];

/** ที่หมายใหญ่: ของครบทุกตู้และแน่นกว่าร้านทั่วไป ที่อื่นถูกคนขนไปก่อนบางส่วน */
const RICH = new Set(['mall', 'cityhosp', 'railsta', 'traincar', 'sleepcar', 'busterm', 'citymkt', 'cityhall', 'citypol', 'bank', 'cinema', 'cityhotel', 'techshop', 'firesta', 'muaygym', 'hwstore']);
const FULL: Record<string, string> = { shop: 'plaza', med: 'pharm', hardware: 'depot', tools: 'depot', clothes: 'style', wardrobe: 'style', electronics: 'gadget', market: 'fresh', office: 'clerk', desk: 'clerk', drawer: 'clerk', cargo: 'parcel', crate: 'parcel', boxes: 'parcel' };

export class City extends Ground {
  constructor(W: World, private L: Layout, seed: number, occ: Uint8Array) { super(W, MAP, seed, 0x51c17a11, FIRST, occ); this.gw = 3; }
  /** แถวแรกของถนนตะวันตก–ออกหลังเลื่อนแล้ว และจำนวนรถก่อนถึงผืนนี้ */
  private hz: number[] = []; private v0 = 0;
  /** รถหน้าบ้านที่รอหาที่จอดหลังวางของริมถนนครบแล้ว */
  private own: VehSpawn[] = [];
  /** ชื่อร้านเดิมในอำเภอดงร้างแยกตามแบบ ใช้ซ้ำเพื่อไม่ให้ป้ายกินที่ */
  private signs = new Map<string, [string, number][]>();
  private bagS: string[] = []; private bagB: string[] = [];
  /** อาคารที่กำลังสร้าง: โอกาสที่ตู้แต่ละใบถูกค้นไปแล้วเหลือแต่เศษ (-1 คือที่หมายใหญ่ ของแน่นกว่าปกติ) */
  private gone = 0;
  override build(kind: string, plan: Plan, x: number, z: number, front: number, mirror: boolean): Building { this.gone = RICH.has(kind) ? -1 : kind === 'techcol' ? .35 : /^(goldsmith|pawn)/.test(kind) ? 0 : /^(house|shack|row|flat|back|fisher)/.test(kind) ? this.r.pick([.4, .55, .7, .85]) : this.r.pick([0, .3, .5, .7]); const b = super.build(kind, plan, x, z, front, mirror); this.gone = 0; return b; }
  override obj(id: string, x: number, z: number, r = 0, v = this.r.int(0, 255), loot?: string): number { if (this.gone) { const c = OBJS[OT(id)].cont; if (c) { if (this.gone > 0) { if (this.r.chance(this.gone)) loot = 'left'; } else loot = FULL[loot ?? c] ?? loot; } } return super.obj(id, x, z, r, v, loot); }

  run(): void {
    const first = this.v0 = this.W.vehs.length; this.hz = HZ.map(z => z + this.L.dz);
    for (const b of this.W.buildings) if (b.sign && /[01]$/.test(b.kind)) { const k = b.kind.slice(0, -1), l = this.signs.get(k) ?? []; if (!l.some(q => q[0] === b.sign && q[1] === b.signColor)) l.push([b.sign, b.signColor!]); this.signs.set(k, l); }
    this.streets(); this.landmarks(); this.shops(); this.railway(); this.suburbs(); this.kerbs(); this.traffic(); this.label();
    this.nid = Math.max(this.nid, WILD); this.wild(); this.tidy(first);
    // รถที่ถูกขวางทั้งหน้าและหลังเอาออก
    this.W.vehs = this.W.vehs.filter((v, i) => i < first || this.runs(v, 1) || this.runs(v, -1)).slice(0, first + 45);
  }
  /** ทางข้างหน้า (k = 1) หรือข้างหลัง (-1) ของรถโล่งพอจะเคลื่อนออกไหม */
  private runs(v: { k: number; x: number; z: number; a: number }, k: number): boolean { const { W } = this, s = Math.abs(v.a) > .8 && Math.abs(v.a) < 2.4, d = VEHS[v.k], q = k * (s ? (v.a > 0 ? 1 : -1) : Math.abs(v.a) < 1 ? 1 : -1); for (let m = .6; m < 3.2; m += .5) for (const o of [-.7, 0, .7]) { const a = Math.floor(v.x + (s ? q * (d.hl + m) : o)), b = Math.floor(v.z + (s ? o : q * (d.hl + m))); if (!this.has(a, b)) return false; const i = idx(a, b); if (W.block[i] || W.bld[i]) return false; } return true; }

  // ───────────── เครื่องมือ ─────────────
  /** พื้นที่ในบล็อกแถว q คอลัมน์ c (ไม่รวมทางเท้า) */
  private box(c: number, q: number): Box { const e = c === 2 ? 755 : VX[c + 1] - 2, x = c === 3 ? 767 : VX[c] + 7, z = this.hz[q] + (q === 2 ? 10 : 7); return [x, z, e, this.hz[q + 1] - 2]; }
  private hold(x0: number, z0: number, x1: number, z1: number, v = 1): void { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (this.has(x, z)) this.occ[idx(x, z)] = v; }
  /** อาคารที่หมาย ไม่กลับด้าน และกันที่รอบ ๆ ไว้หนึ่งช่อง */
  private lm(kind: string, x: number, z: number, front = 0, floor = -1): Building { const p = PLANS[kind].rows, a = (p[0].length - 1) / 2, d = (p.length - 1) / 2, w = front & 1 ? d : a, h = front & 1 ? a : d; if (floor >= 0) this.fill(x - 1, z - 1, x + w + 1, z + h + 1, floor); this.hold(x - 1, z - 1, x + w + 1, z + h + 1); return this.build(kind, PLANS[kind], x, z, front, false); }
  /** วางของหลายชิ้น: [ชนิด, x, z, หัน] */
  private set(l: [string, number, number, number?, number?][]): void { for (const [k, x, z, q, v] of l) this.obj(k, x, z, q ?? 0, v ?? this.r.int(0, 255)); }
  private line(x: number, z: number, w: number, d: number, c = 0): void { this.W.marks.push([x, z, w, d, c]); }
  /** ช่องจอดรถเรียงตามแกน x */
  private bays(x0: number, z0: number, n: number, w: number, d: number): void { for (let k = 0; k <= n; k++) this.line(x0 + k * w - .06, z0, .12, d); }
  private take(big: boolean): string { const q = big ? this.bagB : this.bagS; if (!q.length) q.push(...this.r.shuffle([...(big ? BIG : SMALL)])); return q.pop()!; }

  /** ตึกแถวติดกันหนึ่งแนว ลึก 10 หันหน้าไปทาง dir · must ร้านที่ต้องมี · hi ย่านกลางเมืองตึกสูงกว่า · แถวที่หันเหนือหรือตะวันตกเตี้ยกว่า กล้องมองจากตะวันออกเฉียงใต้จะได้เห็นถนน · ที่ที่จองไว้คือปากซอย */
  private row(dir: number, line: number, a0: number, a1: number, must: string[] = [], hi = 0, big = .34): void {
    const { r } = this, f = this.F(dir, line, a0, a1); let a = a0, run = 0, fl = 3, tone = TONE[0];
    const wide = (k: string): number => (PLANS[k].rows[0].length - 1) / 2; let left = must.reduce((s, k) => s + wide(k), 0);
    while (a + 5 <= a1) {
      if (!run) { run = r.int(3, 6); fl = dir === 1 || dir === 2 ? (r.chance(.15) ? 3 : 2) : 3 + (r.chance(hi ? .55 : .2) ? 1 : 0); tone = r.pick(TONE); }
      let k = must.length && (a1 - a <= left + 6 || r.chance(.3)) ? must[0] : this.take(a + 10 <= a1 && r.chance(big)), w = wide(k); if (a + w > a1) { if (k === must[0]) must.shift(); k = 'rowhome'; w = 5; }
      const [x0, z0, x1, z1] = rect(f, a, a + w, 0, 10); if (!this.free(x0, z0, x1, z1)) { a++; continue; } if (k === must[0]) { must.shift(); left -= w; }
      const b = this.build(k, PLANS[k], x0, z0, dir, r.chance(.5)); b.floors = fl; b.color = tone; b.roofColor = r.pick(DECK); const old = this.signs.get(k.slice(0, -1)); if (old) { const q = r.pick(old); this.call(b, q[0], q[1]); } a += w; run--;
    }
  }
  /** ของชิ้นเล็กชิดผนังในซอย ไม่ขวางทางเดิน: ข้างหน้าต้องโล่งสองช่อง */
  private tuck([x0, z0, x1, z1]: Box, n: number, list: string[]): void {
    const { W, r } = this, S = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]; const clear = (x: number, z: number): boolean => { const i = idx(x, z); return !W.bld[i] && !W.at[i] && W.floor[i] !== FL.water && W.floor[i] !== FL.asphalt; };
    for (let k = 0, m = 0; k < n * 9 && m < n; k++) {
      const x = r.int(x0, x1 - 1), z = r.int(z0, z1 - 1); if (!clear(x, z)) continue; const s = S.find(([a, b]) => W.bld[idx(x + a, z + b)] > 0); if (!s) continue; const [a, b, q] = s;
      if (!clear(x - a, z - b) || !clear(x - a * 2, z - b * 2) || !clear(x + b, z + a) || !clear(x - b, z - a) || W.kN[idx(x - a, z - b)] || W.kW[idx(x - a, z - b)]) continue; if (this.obj(r.pick(list), x, z, q) > 0) m++;
    }
  }
  /** กระจายของในที่โล่งของกรอบ ห่างจากของอื่นหนึ่งช่องทุกทิศ */
  private strew([x0, z0, x1, z1]: Box, n: number, list: string[], f?: number): void { const { W, r } = this; for (let k = 0, m = 0; k < n * 8 && m < n; k++) { const x = r.int(x0, x1 - 1), z = r.int(z0, z1 - 1); let ok = true; for (let j = z - 1; j < z + 3 && ok; j++) for (let i = x - 1; i < x + 3; i++) { const c = idx(i, j); if (W.at[c] || W.bld[c] || W.kN[c] || W.kW[c]) { ok = false; break; } } if (!ok || (f !== undefined && W.floor[idx(x, z)] !== f) || W.floor[idx(x, z)] === FL.asphalt) continue; if (this.obj(r.pick(list), x, z, r.int(0, 3)) > 0) m++; } }

  // ───────────── ถนน ทางเท้า วงเวียน ─────────────
  private streets(): void {
    const { hz, W, L } = this, A = FL.asphalt, S = FL.sidewalk, z0 = hz[0], z1 = hz[5] + 5, n = (i: number, v: boolean): number => (v ? i === 3 : i === 2) ? 8 : 5; const ways: Way[] = [];
    VX.forEach((p, i) => ways.push({ v: true, p, w: n(i, true), a: z0, b: z1, f: A })); hz.forEach((p, i) => ways.push({ v: false, p, w: n(i, false), a: VX[0], b: VX[6] + 5, f: A }));
    for (const q of ways) if (q.v) this.fill(q.p - 2, q.a - 2, q.p + q.w + 2, q.b + 2, S, 1); else this.fill(q.a - 2, q.p - 2, q.b + 2, q.p + q.w + 2, S, 1);
    for (const q of ways) if (q.v) this.fill(q.p, q.a, q.p + q.w, q.b, A, 1); else this.fill(q.a, q.p, q.b, q.p + q.w, A, 1);
    this.fill(L.av - 1, hz[0] - 2, L.av, hz[0] - 1, S, 1);
    // วงเวียนหอนาฬิกา: ถนนใหญ่ตัดกับถนนหน้าห้าง
    const cx = 761.5, cz = hz[3] + 2.5; for (let z = hz[3] - 13; z < hz[3] + 18; z++) for (let x = 745; x < 778; x++) { const d = Math.sqrt((x + .5 - cx) ** 2 + (z + .5 - cz) ** 2), i = idx(x, z); if (d < 13.2) this.occ[i] = 1; if (d < 3.7) W.floor[i] = S; else if (d < 11) W.floor[i] = A; else if (d < 13.2 && W.floor[i] !== A) W.floor[i] = S; }
    this.obj('clocktw', 760, hz[3] + 1); this.set([['flowerb', 759, hz[3], 0], ['flowerb', 762, hz[3], 0], ['flowerb', 759, hz[3] + 4, 0], ['flowerb', 762, hz[3] + 4, 0]]); this.lampAt(759, hz[3] - 1, 1, -1.1, 0); this.lampAt(763, hz[3] - 1, 2, 0, -1.1); this.lampAt(763, hz[3] + 5, 3, 1.1, 0); this.lampAt(759, hz[3] + 5, 0, 0, 1.1);
    // ลบเส้นยาวของทางหลักช่วงทางแยกใหม่ แล้วตีเส้นถนนย่อย ทางม้าลาย และเส้นหยุด
    const near = (v: number, l: number[], w: (i: number) => number, p: number): boolean => l.some((q, i) => v > q - p && v < q + w(i) + p - 3);
    W.marks = W.marks.filter(m => { const av = m[0] > L.av - 1 && m[0] < L.av + 9 && m[1] > hz[0] - 8 && m[1] < z1 + 4, hw = m[1] > L.h1 - 1 && m[1] < L.h1 + 9 && m[0] > VX[0] - 8 && m[0] < VX[6] + 9; return !(av && !hw && (near(m[1], hz, i => n(i, false), 6) || (m[1] > hz[3] - 17 && m[1] < hz[3] + 14))) && !(hw && near(m[0], VX, i => n(i, true), 6)); });
    this.ways.push(...ways); for (const q of ways) if (q.w < 8) this.dash(q);
    const zebra = (x: number, z: number, w: number, across: boolean): void => { for (let k = 0; k < w / .8 - 1; k++) this.W.marks.push(across ? [x + .35 + k * .8, z, .42, 2.2, 0] : [x, z + .35 + k * .8, 2.2, .42, 0]); };
    hz.forEach((p, i) => { if (i === 3) return; const w = n(i, false); zebra(L.av, p - 2.6, 8, true); zebra(L.av, p + w + .4, 8, true); if (i !== 2) { zebra(L.av - 2.6, p, w, false); zebra(L.av + 8.4, p, w, false); } });
    VX.forEach((p, i) => { if (i === 3) return; zebra(p - 2.6, L.h1, 8, false); zebra(p + 5.4, L.h1, 8, false); zebra(p, L.h1 - 2.6, 5, true); zebra(p, L.h1 + 8.4, 5, true); });
    for (const [z, w] of [[L.h1, 8], [hz[1], 5], [hz[4], 5]]) this.set([['tlight', L.av - 1, z - 1, 0], ['tlight', L.av + 8, z + w, 2], ['tlight', L.av + 8, z - 1, 3], ['tlight', L.av - 1, z + w, 1]]);
    for (const p of [VX[1], VX[4]]) this.set([['tlight', p - 1, L.h1 - 1, 0], ['tlight', p + 5, L.h1 + 8, 2]]);
  }

  // ───────────── ที่หมายใหญ่ ─────────────
  private landmarks(): void {
    const { r } = this, C = FL.concrete, A = FL.asphalt, G = FL.grass, car = (x: number, z: number, q = 0, p = .84): void => { if (r.chance(p)) this.obj('oldcar', x, z, q); };
    // ห้างดงหลวงพลาซ่า ลานจอดรถอยู่หน้าห้าง ทางขนของอยู่ริมทางหลวง
    { const [x0, z0, x1, z1] = this.box(1, 2); this.fill(x0, z0, x1, z1, C, 1); this.lm('mall', x0 + 2, z0 + 1); this.fill(x0, z1 - 8, x1, z1, A, 1); this.bays(x0 + 1, z1 - 8, 14, 3, 4.6); for (let k = 0; k < 14; k++) if (k !== 6 && k !== 7) car(x0 + 2 + k * 3, z1 - 8, r.int(0, 1) * 2, .5); this.set([['shcart', x0 + 20, z1 - 6], ['shcart', x0 + 23, z1 - 5], ['shcart', x0 + 41, z1 - 3]]); for (let k = 0; k < 6; k++) this.obj('palmpot', x0 + 4 + k * 7, z1 - 9); this.veh(1, x0 + 22, z1 - 4.6, 0); }
    // โรงพยาบาลจังหวัด ลานรถฉุกเฉินทางใต้
    { const [x0, z0, x1, z1] = this.box(4, 0); this.fill(x0, z0, x1, z1, C, 1); this.lm('cityhosp', x0 + 1, z0 + 1); this.fill(x0 + 26, z1 - 7, x1, z1, A, 1); this.fill(x1 - 5, z0 + 1, x1, z1, A, 1); this.set([['ambul', x1 - 4, z1 - 14, 0], ['ambul', x1 - 4, z1 - 20, 2], ['ambul', x0 + 27, z1 - 5, 1], ['stretch', x0 + 35, z1 - 6, 1], ['stretch', x0 + 24, z1 - 5, 0], ['wheelch', x0 + 16, z1 - 5], ['longseat', x0 + 6, z1 - 6], ['longseat', x0 + 11, z1 - 6], ['flowerb', x0 + 3, z1 - 2], ['flowerb', x0 + 8, z1 - 2], ['watertank', x1 - 5, z0 + 1], ['watertank', x1 - 4, z0 + 1], ['gen', x1 - 2, z0 + 1]]); this.veh(0, x1 - 7, z1 - 3.4, Math.PI / 2); }
    // ศาลากลาง สนามหญ้าและน้ำพุอยู่ด้านหน้า
    { const [x0, z0, x1, z1] = this.box(2, 0); this.fill(x0, z0, x1, z1, G, 1); this.lm('cityhall', x0 + 9, z0 + 1, 0, C); const m = x0 + 24, y = z0 + 15; this.fill(m - 4, y, m + 4, z1, C); this.fill(x0, y, x1, y + 3, C); this.fill(m - 5, y + 5, m + 5, y + 14, C); this.obj('fount', m - 2, y + 7); this.obj('flag', m, y + 2); this.fill(x0, z0, x0 + 7, y + 3, A); car(x0 + 1, z0 + 2); car(x0 + 4, z0 + 2); car(x0 + 1, z0 + 8); this.veh(1, x0 + 5, z0 + 11, 0); this.set([['flowerb', m - 8, y + 4], ['flowerb', m + 6, y + 4], ['flowerb', m - 11, y + 4], ['flowerb', m + 9, y + 4], ['longseat', m - 9, y + 8, 1], ['longseat', m + 8, y + 8, 3], ['raintree', x0 + 5, z1 - 6], ['raintree', x1 - 6, z1 - 6], ['raintree', x0 + 12, z1 - 4], ['raintree', x1 - 13, z1 - 4], ['coconut', x1 - 3, z0 + 6], ['coconut', x1 - 3, z0 + 12], ['flowerb', x0 + 10, z1 - 2], ['flowerb', x1 - 12, z1 - 2]]); }
    // โรงหนังหันเข้าถนนใหญ่
    { const [x0, z0, x1, z1] = this.box(2, 1); this.fill(x0, z0, x1, z1, C); this.lm('cinema', x1 - 21, z0, 3); this.hold(x1 - 24, z0, x1, z0 + 24); this.fill(x1 - 1, z0, x1, z0 + 24, FL.sidewalk); this.row(2, z0, x0, x1 - 24, ['goldsmith0']); this.row(0, z1, x0, x1, ['liquor0', 'coffee0']); this.row(1, x0, z0 + 13, z0 + 23); this.tuck([x0 + 10, z0 + 10, x1 - 20, z1 - 10], 9, ['dumpster', 'trash', 'boxes', 'crate', 'jar', 'watertank']); }
    // ธนาคารกับโรงแรมริมทางหลวง ลานจอดอยู่หลังตึก
    { const [x0, z0, x1, z1] = this.box(3, 1); this.fill(x0, z0, x1, z1, C); this.lm('cityhotel', x1 - 21, z1 - 14); this.lm('bank', x0 + 1, z1 - 12); this.hold(x0, z1 - 14, x1, z1); this.fill(x0 + 18, z0 + 11, x0 + 21, z1, A); this.fill(x0 + 2, z0 + 13, x1 - 2, z0 + 20, A, 1); this.bays(x0 + 3, z0 + 13, 12, 3, 4.4); for (let k = 0; k < 12; k++) if (k !== 5) car(x0 + 4 + k * 3, z0 + 13, 0, .45); this.veh(1, x0 + 20, z0 + 15.6, 0); this.row(2, z0, x0, x1, ['cityclinic0', 'pharmacy0']); this.set([['palmpot', x1 - 14, z1], ['palmpot', x1 - 9, z1]]); }
    // ตลาดสดเทศบาล แผงลอยล้นออกมารอบโรง
    { const [x0, z0, x1, z1] = this.box(3, 2); this.fill(x0, z0, x1, z1, C); this.lm('citymkt', x0 + 9, z0 + 13); this.hold(x0, z0 + 11, x1, z1); this.row(2, z0, x0 + 3, x1, ['liquor1', 'noodle0', 'herbal0']); for (let k = 0; k < 7; k++) { if (r.chance(.8)) this.obj('nstall', x1 - 5, z0 + 13 + k * 3, 1); if (k < 4 && r.chance(.8)) this.obj('nstall', x0 + 4, z0 + 13 + k * 3, 3); } this.set([['cart', x0 + 12, z1 - 2, 2], ['cart', x0 + 26, z1 - 2, 2], ['dumpster', x1 - 2, z0 + 14, 1], ['dumpster', x1 - 2, z0 + 20, 1], ['umbrella', x0 + 17, z1 - 2], ['umbrella', x0 + 21, z1 - 2]]); }
    // ค้าวัสดุ ลานไม้อยู่ข้างร้าน
    { const [x0, z0, x1, z1] = this.box(0, 2); this.fill(x0, z0, x1, z1, C); this.lm('hwstore', x1 - 23, z1 - 14); this.hold(x1 - 26, z1 - 18, x1, z1); this.row(2, z0, x0, x1, ['autopart0', 'phonefix0']); this.row(0, z1, x0, x1 - 26, ['liquor0']); this.set([['truck10', x1 - 14, z1 - 18, 1], ['lumber', x1 - 5, z1 - 17], ['lumber', x1 - 5, z1 - 19], ['pallet', x0 + 13, z0 + 12], ['pallet', x0 + 16, z0 + 12], ['sacks', x0 + 20, z0 + 12], ['mbikes', x0 + 3, z0 + 13]]); this.tuck([x0, z0 + 10, x1, z1 - 10], 7, ['dumpster', 'trash', 'crate', 'boxes']); }
    // สถานีขนส่ง ชานรถด้านใต้
    { const [x0, z0, x1, z1] = this.box(5, 2); this.fill(x0, z0, x1, z1, A, 1); this.lm('busterm', x0 + 6, z0 + 1, 0, C); this.fill(x0 + 5, z0 + 16, x0 + 55, z0 + 19, C); this.bays(x0 + 8, z0 + 19, 8, 6, 10); for (let k = 0; k < 8; k++) if (r.chance(k === 3 ? 0 : .66)) this.obj('bigbus', x0 + 9 + k * 6, z0 + 19 + r.int(0, 1), r.int(0, 1) * 2); this.set([['kiosk', x1 - 4, z0 + 3, 1], ['kiosk', x1 - 4, z0 + 7, 1], ['songth', x1 - 3, z0 + 12, 0], ['songth', x1 - 3, z0 + 19, 0], ['mbikes', x0 + 1, z0 + 3], ['mbikes', x0 + 1, z0 + 7], ['dumpster', x0 + 2, z0 + 12], ['luggage', x0 + 22, z0 + 17], ['luggage', x0 + 41, z0 + 17]]); this.veh(2, x0 + 2.6, z0 + 24, 0); }
    // สถานีตำรวจ ลานรถของกลางล้อมตาข่าย
    { const [x0, z0, x1, z1] = this.box(3, 3); this.fill(x0, z0, x1, z1, C); this.lm('citypol', x1 - 25, z1 - 14); this.hold(x0, z1 - 16, x1, z1); this.fill(x0, z1 - 15, x1 - 27, z1, A); this.fence(x0, z1 - 15, x1 - 27, z1, E.mesh, { side: 0, at: x0 + 6, w: 4 }); this.set([['oldcar', x0 + 1, z1 - 14], ['oldcar', x0 + 4, z1 - 14], ['burntcar', x0 + 12, z1 - 14], ['mbikes', x0 + 12, z1 - 7], ['booth', x0 + 11, z1 - 1], ['barrier', x0 + 4, z1 + 1, 0]]); this.veh(0, x0 + 9, z1 - 11, 0); this.row(2, z0, x0 + 9, x1, ['netcafe0']); this.row(3, x1, z0 + 12, z1 - 17); this.inner([x0 + 2, z0 + 12, x1 - 12, z1 - 16]); }
    // วิทยาลัยเทคนิค สองตึกกับโรงฝึกงาน มีสนามกลาง
    { const [x0, z0, x1, z1] = this.box(5, 3); this.fill(x0, z0, x1, z1, G, 1); this.lm('techcol', x0 + 3, z0 + 2, 0, C); this.lm('techshop', x0 + 40, z0 + 2, 0, C); const b = this.lm('techcol', x0 + 28, z1 - 11, 0, C); b.sign = ''; b.name = 'ตึกเรียน'; this.fence(x0, z0, x1, z1, E.mesh, { side: 0, at: x0 + 12, w: 5 }); this.fill(x0 + 11, z0 + 12, x0 + 18, z1, C); this.fill(x0 + 11, z0 + 12, x1 - 4, z0 + 15, C); this.set([['goal', x0 + 23, z0 + 16, 0], ['goal', x0 + 23, z1 - 3, 0], ['flag', x0 + 19, z0 + 17], ['raintree', x0 + 4, z0 + 18], ['raintree', x0 + 5, z1 - 5], ['mango', x0 + 8, z0 + 23], ['mbikes', x0 + 5, z0 + 13], ['mbikes', x0 + 8, z0 + 13], ['longseat', x0 + 21, z0 + 20, 1], ['raintree', x1 - 3, z0 + 17], ['bigbus', x0 + 14, z1 - 13, 0]]); this.veh(3, x0 + 38.5, z0 + 14.6, 0); }
    // สวนสาธารณะ บึงกลางสวน
    { const [x0, z0, x1, z1] = this.box(0, 3), cx = (x0 + x1) >> 1, cz = (z0 + z1) >> 1; this.fill(x0, z0, x1, z1, G); this.pond(cx + 2, cz - 1, 12, 7); this.fill(x0, z0 + 2, x1, z0 + 4, C); this.fill(x0, z1 - 4, x1, z1 - 2, C); this.fill(x0 + 3, z0, x0 + 5, z1, C); this.fill(x1 - 5, z0, x1 - 3, z1, C); this.put('sala', x0 + 7, z1 - 10, 0); this.put('sala', x1 - 12, z0 + 5, 0); this.set([['playset', x0 + 7, z0 + 6], ['playset', x0 + 7, z0 + 11], ['longseat', x0 + 14, z0 + 5], ['longseat', x0 + 21, z0 + 5], ['longseat', x0 + 18, z1 - 5], ['longseat', x0 + 26, z1 - 5], ['kiosk', x1 - 3, z1 - 7, 3], ['nstall', x0 + 14, z1 - 2, 0], ['nstall', x0 + 18, z1 - 2, 0], ['nstall', x0 + 22, z1 - 2, 0]]); for (let k = 0; k < 9; k++) this.set([[r.pick(['raintree', 'raintree', 'mango', 'coconut']), r.int(x0 + 6, x1 - 7), r.chance(.5) ? r.int(z0 + 5, z0 + 9) : r.int(z1 - 9, z1 - 6)]]); for (let k = 0; k < 6; k++) this.set([['flowerb', x0 + 8 + k * 6, k % 2 ? z0 + 1 : z1 - 1]]); for (let x = x0 + 8; x < x1; x += 14) { this.lampAt(x, z0 + 1, 0); this.lampAt(x, z1 - 1, 2, 0, -1.1); } this.yard(x0, z0, x1, z1, 22, ['bush', 'fern', 'plant']); this.hold(x0, z0, x1, z1); }
    // ตลาดโต้รุ่ง: ซอยกลางบล็อกหน้าห้าง แผงสองฝั่ง ธงราวคาดข้ามซอย
    { const [x0, z0, x1, z1] = this.box(1, 3), m = z0 + 11, n = z1 - 11; this.fill(x0, z0, x1, z1, C); this.row(2, z0, x0, x1, ['coffee1', 'phonefix0']); this.row(0, z1, x0, x1, ['bigfood0', 'noodle1']); for (let x = x0 + 1, k = 0; x < x1 - 2; x += 3, k++) { if (k % 5 === 4) continue; this.obj('nstall', x, m + 1, 0); this.obj('nstall', x + (k % 5 === 3 ? 0 : r.int(0, 1)), n - 3, 2); } for (let x = x0 + 4; x < x1 - 2; x += 8) this.obj('bunting', x, m + 4, 1); for (let x = x0 + 6; x < x1; x += 13) this.lampAt(x, m + 3, 0); this.strew([x0 + 2, m + 4, x1 - 2, n - 4], 8, ['umbrella', 'trash', 'stool', 'umbrella']); this.hold(x0, m, x1, n); this.tuck([x0, z0 + 10, x1, z1 - 10], 6, ['dumpster', 'boxes', 'trash']); }
    // วัดหลวงดงงาม
    { const [x0, z0, x1, z1] = this.box(1, 4); this.fill(x0, z0, x1, z1, G, 1); this.fence(x0, z0, x1, z1, E.blockwall, { side: 3, at: z0 + 16, w: 5 }); this.fill(x0 + 3, z0 + 3, x1 - 3, z1 - 3, C); this.call(this.lm('temple', x0 + 20, z0 + 14, 3, FL.marble), 'วัดหลวงดงงาม', 0xc8962c); this.set([['chedi', x0 + 9, z0 + 16], ['arch', x1 - 3, z0 + 17, 1], ['raintree', x0 + 7, z0 + 8], ['raintree', x0 + 7, z1 - 9], ['raintree', x1 - 8, z0 + 6], ['mango', x1 - 7, z1 - 6], ['spirit', x1 - 5, z0 + 13, 3], ['flowerb', x1 - 6, z0 + 24], ['flowerb', x1 - 6, z0 + 10], ['jar', x0 + 17, z0 + 13], ['jar', x0 + 17, z0 + 25]]); this.put('sala', x1 - 12, z0 + 4, 0); this.put('sala', x1 - 12, z1 - 10, 0); for (let k = 0; k < 4; k++) this.put('kuti', x0 + 4 + k * 6, z1 - 7, 2); this.put('sala', x0 + 14, z0 + 4, 0); for (let k = 0; k < 2; k++) this.put('kuti', x0 + 21 + k * 6, z0 + 3, 0); }
    // สถานีดับเพลิงกับบ้านพักเจ้าหน้าที่
    { const [x0, z0, x1, z1] = this.box(5, 0); this.lm('firesta', x0 + 2, z1 - 13, 0, C); this.fill(x0, z1 - 14, x0 + 22, z1, C, 1); this.set([['wtower', x0 + 2, z1 - 18]]); this.hold(x0 + 1, z1 - 19, x0 + 6, z1 - 14); this.homes(this.F(2, z0, x0, x1), 10); this.homes(this.F(0, z1, x0 + 23, x1), 10); this.lane([x0, z0 + 13, x1, z1 - 13]); }
    // ปั๊มใหญ่สองฝั่งเมือง
    { const [x0, z0, x1, z1] = this.box(0, 1); this.gas(x0, z1 - 21, 'ปั๊มดงหลวง ขาเข้า'); this.fill(x0 + 24, z0, x1, z1, C); this.lm('citygar', x0 + 30, z1 - 11); this.hold(x0 + 24, z1 - 12, x1, z1); this.row(2, z0, x0, x1, ['twenty0', 'autopart0']); this.set([['tires', x0 + 27, z1 - 3], ['tires', x0 + 28, z1 - 3], ['oldcar', x0 + 26, z1 - 10], ['burntcar', x0 + 26, z1 - 5]]); this.tuck([x0, z0 + 10, x1, z0 + 14], 5, ['dumpster', 'trash', 'crate']); this.fill(x0, z0 + 10, x0 + 24, z1 - 21, C); }
    { const [x0, z0, x1, z1] = this.box(5, 1); this.gas(x1 - 24, z1 - 21, 'ปั๊มดงหลวง ขาออก'); this.fill(x0, z0, x1 - 24, z1, C); this.fill(x0, z1 - 16, x0 + 35, z1, A); this.lm('showroom', x0 + 1, z1 - 14); this.hold(x0, z1 - 16, x0 + 36, z1); for (let k = 0; k < 6; k++) car(x0 + 18 + k * 3, z1 - 7, 0, .7); this.set([['bigad', x0 + 22, z1 - 15]]); this.veh(0, x0 + 20, z1 - 11.6, Math.PI / 2); this.veh(1, x0 + 28, z1 - 11.6, Math.PI / 2); this.row(2, z0, x0, x1, ['autopart0', 'twenty0']); this.fill(x0, z0 + 10, x1, z0 + 14, C); this.tuck([x0, z0 + 10, x1, z0 + 14], 6, ['dumpster', 'trash', 'crate']); this.inner([x0 + 2, z0 + 12, x1 - 26, z1 - 17]); }
  }
  /** ปั๊มน้ำมัน 23×20 หันหน้าลงใต้ */
  private gas(x: number, z: number, n: string): void { this.fill(x, z, x + 23, z + 21, FL.concrete, 1); this.call(this.build('gasshop', PLANS.gasshop, x + 1, z + 2, 0, false), n, 0x1f5f4a); this.lm('citymart', x + 11, z + 1); const b = this.build('canopy', PLANS.canopy, x + 6, z + 12, 0, false); for (const [i, j] of [[2, 1], [7, 1], [2, 4], [7, 4]]) this.obj('pump', b.x + i, b.z + j, 0); this.set([['atm', x + 9, z + 2, 0], ['tires', x + 1, z + 9], ['barrel', x + 2, z + 9], ['phonebox', x + 21, z + 11, 0]]); this.veh(0, x + 4, z + 15, 0); this.name(b.x + 5, b.z + 3, n, 'citygas'); }

  // ───────────── บล็อกตึกแถว ─────────────
  private shops(): void {
    const L: [number, number, string[], number][] = [[1, 0, ['grocery0', 'barber0'], 0], [3, 0, ['pharmacy1', 'coffin0', 'cityclinic0'], 0], [1, 1, ['autopart0', 'furnit0', 'electronics0'], 1], [4, 1, ['pharmacy0', 'bigfood0', 'dentist1'], 1], [2, 2, ['goldsmith0', 'goldsmith0', 'clothes1', 'sportshop0'], 1], [4, 2, ['netcafe0', 'snooker0', 'electronics0', 'noodle0'], 1], [2, 3, ['pawn0', 'goldsmith0', 'furnit0', 'grocery1'], 1], [4, 3, ['snooker0', 'herbal1'], 0], [2, 4, ['coffee0', 'twenty0', 'barber1'], 0], [3, 4, ['noodle1', 'bigfood0', 'coffee1', 'pawn0'], 1], [4, 4, ['netcafe1', 'grocery0', 'washhouse0'], 0]];
    for (const [c, q, must, hi] of L) this.block(c, q, must, hi);
    // บล็อกอยู่อาศัย: ตึกห้องเช่ากับบ้านมีรั้ว
    { const [x0, z0, x1, z1] = this.box(0, 0); this.fill(x0, z0, x1, z1, FL.gravel); this.lm('flatblock', x0 + 1, z0, 2); this.lm('flatblock', x0 + 24, z0, 2); this.lm('flatblock', x0 + 24, z1 - 13); this.hold(x0, z0, x1, z0 + 14); this.hold(x0 + 23, z1 - 14, x1, z1); this.homes(this.F(0, z1, x0, x0 + 23), 9); this.lane([x0, z0 + 14, x1, z1 - 14]); }
    { const [x0, z0, x1, z1] = this.box(0, 4); this.homes(this.F(2, z0, x0, x1), 11); this.homes(this.F(0, z1, x0, x1), 11); this.lane([x0, z0 + 14, x1, z1 - 14]); }
    { const [x0, z0, x1, z1] = this.box(5, 4); this.fill(x0, z0, x1, z1, FL.gravel); this.lm('flatblock', x0 + 1, z0, 2); this.lm('flatblock', x0 + 24, z0, 2); this.hold(x0, z0, x0 + 46, z0 + 14); this.homes(this.F(2, z0, x0 + 46, x1), 10); this.homes(this.F(0, z1, x0, x1), 11); this.lane([x0, z0 + 15, x1, z1 - 14]); }
  }
  /** บล็อกธรรมดา: ตึกแถวสี่ด้าน ปากซอยทุกด้าน ห้องพักและโกดังเล็กกลางบล็อก */
  private block(c: number, q: number, must: string[], hi: number): void {
    const { r } = this, [x0, z0, x1, z1] = this.box(c, q), D = z1 - z0, W = x1 - x0; this.fill(x0, z0, x1, z1, r.chance(.6) ? FL.concrete : FL.cement); const a = x0 + r.int(14, W - 18), b = x0 + r.int(12, W - 16); this.hold(a, z0, a + 3, z0 + 10); this.hold(b, z1 - 10, b + 3, z1);
    const n = Math.max(1, Math.floor((D - 27) / 5)) * 5, m = z0 + 10 + ((D - 20 - n) >> 1), h = Math.ceil(must.length / 2); if (c === 4 && q === 3) this.lm('muaygym', x0 + 15, z0 + 12);
    this.row(0, z1, x0, x1, must.slice(0, h), hi); this.row(2, z0, x0, x1, must.slice(h), hi); this.row(3, x1, m, m + n, [], hi, .2); this.row(1, x0, m, m + n, [], hi, .2);
    this.inner([x0 + 12, z0 + 12, x1 - 12, z1 - 12]); this.tuck([x0, z0 + 10, x1, z1 - 10], 14, ['dumpster', 'trash', 'boxes', 'crate', 'jar', 'watertank', 'plant', 'sacks', 'bench']); this.strew([x0, z0 + 10, x1, z1 - 10], 9, ['mbikes', 'washline', 'mbikes', 'stool', 'tires', 'flowerb', 'plant', 'cone', 'banana']);
  }
  /** อาคารเล็กชั้นเดียวกลางบล็อก เรียงหนึ่งหรือสองแถวตามที่ว่าง */
  private inner([x0, z0, x1, z1]: Box): void {
    const { r } = this, two = z1 - z0 >= 14; for (const [z, fr] of two ? [[z0, 0], [z1 - 6, 2]] : [[z0 + ((z1 - z0 - 6) >> 1), r.int(0, 1) * 2]] as [number, number][]) for (let a = x0, t = 0; a < x1 - 5 && t < 9; t++) {
      const k = x1 - a >= 22 && r.chance(.3) ? 'rowroom' : r.pick(['backroom', 'backroom', 'backstore', 'backwork', 'shack']), w = (PLANS[k].rows[0].length - 1) / 2, d = (PLANS[k].rows.length - 1) / 2; if (a + w > x1 || !this.free(a, z, a + w, z + d)) { a++; continue; } this.build(k, PLANS[k], a, z, fr, r.chance(.5)); this.hold(a - 1, z, a + w + 1, z + d); a += w + r.int(2, 3); }
  }
  /** บ้านมีรั้วเรียงตามแนวถนน ลึกไม่เกิน max */
  private homes(f: ReturnType<Ground['F']>, max: number, list = ['house1', 'house1', 'house1', 'house2', 'shack']): number {
    const { r } = this; let n = 0; for (let a = f.a0 + r.int(0, 1), t = 0; a < f.a1 - 7 && t < 60; t++) { let k = r.pick(list); const d = (PLANS[k].rows.length - 1) / 2; if (d + 1 > max) k = 'house1'; const fm = Math.max(1, Math.min(3, max - (PLANS[k].rows.length - 1) / 2 - 1)), q = this.lot(f, a, k, fm, r.int(1, 2), 1, r.chance(.5) ? FL.grass : FL.dirt, r.pick([E.blockwall, E.lowfence, E.blockwall, 0])); if (!q) { a++; continue; } n++; this.yard(...q.lot, 5, ['mango', 'plant', 'plant', 'jar', 'bush', 'banana']); const ex = f.dir === 3 ? q.lot[2] : f.dir === 1 ? q.lot[0] - 1 : q.lot[0], ez = f.dir === 0 ? q.lot[3] : f.dir === 2 ? q.lot[1] - 1 : q.lot[1]; if (r.chance(.4) && this.W.floor[idx(ex, ez)] !== FL.asphalt) this.obj('trash', ex, ez, f.dir); if (r.chance(.2)) this.own.push({ k: r.pick([0, 1, 3, 3]), x: f.dir === 3 ? q.lot[2] + 1.05 : f.dir === 1 ? q.lot[0] - 1.05 : q.lot[0] + 3, z: f.dir === 0 ? q.lot[3] + 1.05 : f.dir === 2 ? q.lot[1] - 1.05 : q.lot[1] + 3, a: f.dir & 1 ? 0 : Math.PI / 2, c: r.int(0, 7) }); a += q.w + (r.chance(.25) ? 2 : 0); }
    return n;
  }
  /** ซอยหลังบ้าน: ห้องแถวให้เช่า โรงเก็บของ ราวตากผ้า และต้นไม้ */
  private lane([x0, z0, x1, z1]: Box): void { if (z1 - z0 >= 6) this.inner([x0 + 1, z0, x1 - 1, z1]); this.strew([x0, z0, x1, z1], 6, ['washline', 'jar', 'banana', 'mbikes', 'plant', 'trash']); }

  // ───────────── ทางรถไฟและสถานี ─────────────
  private railway(): void {
    const { r, W, L, hz } = this, C = FL.concrete, X = 800, Z = 341; this.fill(X - 6, hz[5] + 7, X + 72, Z, C, 1); this.fill(X - 4, Z, X + 68, 356, C, 1);
    this.lm('railsta', X, Z, 2); this.lm('platform', X + 12, 350); this.set([['stbell', X + 9, 351], ['platname', X + 1, 353, 0], ['platname', X + 60, 353, 0], ['longseat', X + 5, 351], ['longseat', X + 55, 351], ['luggage', X + 8, 354], ['luggage', X + 53, 353], ['kiosk', X + 65, 351, 3], ['flowerb', X - 3, 354], ['flowerb', X + 65, 354], ['wtower', X + 76, 344], ['phonebox', X + 22, Z - 1, 2], ['songth', X + 30, Z - 3, 1], ['songth', X + 37, Z - 3, 1], ['mbikes', X + 10, Z - 3], ['mbikes', X + 14, Z - 3], ['cart', X + 48, Z - 2, 2]]);
    // ขบวนรถโดยสารที่จอดตายหน้าชานชาลา หัวรถจักรอยู่ด้านตะวันออก
    for (const [k, x] of [['traincar', X - 17], ['sleepcar', X + 4], ['traincar', X + 25], ['traincar', X + 46]] as [string, number][]) { this.raze(x, 357, x + 20, 360); this.build(k, PLANS[k], x, 357, 0, r.chance(.5)); } this.obj('loco', X + 67, 357, 1); this.obj('freight', X + 116, 357, 1); this.obj('freight', X + 126, 357, 1); this.obj('freight', 716, 357, 1); this.set([['crate', X + 119, 355, 0], ['crate', X + 121, 361], ['boxes', X + 122, 355], ['pallet', X + 130, 361]]);
    // ราง: ช่วงตรงยาวหกช่องต่อชิ้น ช่วงโค้งใช้ชิ้นเฉพาะที่เรียงพอดี
    for (let x = 1016; x > 700; x -= 6) { let ok = true; for (let i = x; i < x + 6; i++) if (W.bld[idx(i, 358)] || W.at[idx(i, 358)]) ok = false; if (ok) this.obj('railbed', x, 357, 0); else for (let i = x; i < x + 6; i++) if (!W.bld[idx(i, 358)] && !W.at[idx(i, 358)] && !W.at[idx(i, 357)]) this.obj('railbit', i, 358); }
    for (let k = 0; k < BEND; k++) { const [x, z] = bend(k); if (z < Z1) this.obj('railbend', Math.floor(x), Math.floor(z), 0, k); }
    this.set([['crossgate', L.av - 2, 354, 0], ['crossgate', L.av + 9, 361, 2]]); for (const z of [353.4, 362.2]) this.line(L.av + .3, z, 7.4, .3);
    // ชุมชนริมทางรถไฟฝั่งใต้: ซอยดินขนานราง
    this.road(false, 363, 3, 710, 942, FL.dirt); for (const [a, c] of [[710, 752], [770, 942]]) { this.homes(this.F(2, 367, a, c), 11, ['shack', 'shack', 'house1', 'house1', 'fisher']); } this.name(850, 370, 'ชุมชนริมทางรถไฟ', 'railside');
    // ฝั่งเหนือของราง: บ้านหันหน้าเข้าถนนสายล่าง
    const n = 354 - hz[5] - 8; for (const [a, c] of [[592, 676], [708, 754], [767, X - 8], [X + 82, 942]]) this.homes(this.F(2, hz[5] + 7, a, c), Math.min(12, n), ['house1', 'house1', 'house2', 'shack']);
  }

  // ───────────── ชานเมือง ─────────────
  private suburbs(): void {
    const { r, W, L, hz } = this, h = L.h1, A = FL.asphalt, d = L.dz;
    // ถนนรอบเมือง: ฝั่งตะวันตกเป็นหมู่บ้าน ฝั่งตะวันออกเป็นย่านโรงงาน
    this.road(true, 552, 4, 112 + d, h - 1, A, FL.gravel); this.road(true, 552, 4, h + 9, 340, A, FL.gravel); this.road(false, hz[1], 5, 556, VX[0], A, FL.gravel); this.road(false, hz[4], 5, 556, VX[0], A, FL.gravel); this.road(true, 976, 4, 112 + d, h - 1, A, FL.gravel); this.road(true, 976, 4, h + 9, 340, A, FL.gravel); this.road(false, hz[1], 5, VX[6] + 5, 976, A, FL.gravel); this.road(false, hz[4], 5, VX[6] + 5, 976, A, FL.gravel); this.road(false, 337, 3, 512, 592, FL.dirt);
    for (const q of this.ways.slice(-9)) if (q.f === A) this.dash(q);
    for (const z of [h - 1, h + 8]) this.fill(552, z, 556, z + 1, A, 1); for (const z of [h - 1, h + 8]) this.fill(976, z, 980, z + 1, A, 1);
    // แถวบ้านเหนือถนนสายบน
    for (const [a, c] of [[592, 752], [768, 942]]) { this.homes(this.F(0, hz[0] - 2, a, c), 10); }
    // ฝั่งตะวันตก
    const K = ['house1', 'house2', 'house1', 'shack', 'house3']; for (const [z0, z1] of [[114 + d, hz[1] - 2], [hz[1] + 7, h - 14], [h + 22, hz[4] - 2], [hz[4] + 7, 334]]) { this.homes(this.F(3, 551, z0, z1), 13, K); this.homes(this.F(1, 557, z0, z1), 13, K); this.homes(this.F(3, 589, z0, z1), 13, K); }
    this.place('rowroom', 526, 150 + d, 3); this.place('rowroom', 526, 262 + d, 3); this.place('flatblock', 572, h + 24, 3); this.place('flatblock', 522, 300 + d, 0);
    // ตลาดนัดริมทางหลวง
    { const x = 562, z = h + 10; this.fill(x - 4, z, 588, z + 10, FL.gravel, 1); for (let k = 0; k < 8; k++) if (r.chance(.85)) this.obj('nstall', x - 2 + k * 3, z + 1, 2); for (let k = 0; k < 8; k++) if (r.chance(.75)) this.obj('nstall', x - 2 + k * 3, z + 6, 0); this.set([['cart', x + 23, z + 1, 2], ['umbrella', x + 23, z + 6], ['mbikes', x - 4, z + 8]]); }
    // ซุ้มประตูเมืองคร่อมทางหลวง
    { this.build('citygate', PLANS.citygate, 532, h - 5, 3, false); this.set([['flowerb', 531, h - 3, 1], ['flowerb', 531, h + 10, 1]]); this.fill(531, h - 6, 535, h - 1, FL.gravel); }
    // ฝั่งตะวันออก: โรงงานเล็ก โกดัง อู่ และลานซากรถ
    const E1: [string, number, number, number][] = [['smallfac', 982, 116 + d, 1], ['godown', 962, 120 + d, 3], ['godown', 982, 136 + d, 1], ['smallfac', 962, 156 + d, 3], ['godown', 982, 156 + d, 1], ['godown', 982, h + 14, 1], ['citygar', 963, h + 24, 3], ['smallfac', 982, h + 34, 1], ['godown', 963, h + 42, 3], ['godown', 963, hz[4] + 12, 3], ['smallfac', 982, hz[4] + 8, 1], ['godown', 982, hz[4] + 28, 1]];
    E1.forEach(([k, x, z, f], i) => { const b = this.place(k, x, z, f, FL.concrete); if (!b) return; if (k === 'smallfac' && i > 3) { b.sign = ''; b.name = 'โรงงาน'; } this.strew([b.x - 5, b.z - 3, b.x + b.w + 5, b.z + b.d + 3], 5, ['pallet', 'crate', 'barrel', 'tires', 'boxes', 'trash']); this.hold(b.x - 5, b.z - 3, b.x + b.w + 7, b.z + b.d + 5); });
    // ลานซากรถล้อมตาข่าย
    { const x0 = 948, z0 = h + 58, x1 = 972, z1 = hz[4] - 3; this.raze(x0 - 1, z0 - 1, x1 + 1, z1 + 1); this.fill(x0, z0, x1, z1, FL.dirt, 1); this.fence(x0, z0, x1, z1, E.mesh, { side: 3, at: z0 + 12, w: 4 }); this.put('store', x1 - 11, z1 - 8, 2); this.set([['tires', x1 - 3, z0 + 2], ['tires', x1 - 3, z0 + 3], ['tires', x1 - 2, z0 + 2], ['barrel', x1 - 2, z0 + 5]]); for (let z = z0 + 2; z < z1 - 5; z += 6) for (let x = x0 + 2; x < x1 - 6; x += 4) if (r.chance(.72) && (z < z1 - 16 || x < x1 - 15)) this.obj(r.pick(['burntcar', 'burntcar', 'oldcar', 'songth']), x, z, r.int(0, 1) * 2); }
    this.homes(this.F(3, 975, hz[4] + 30, 334), 13); this.homes(this.F(1, 943, 112 + d, hz[1] - 3), 12); this.homes(this.F(1, 943, hz[4] + 8, 334), 12); this.homes(this.F(1, 981, 300 + d, 336), 12);
    // ที่ริมทางหลวงขาออก: ปั๊มเล็กกับร้านข้าว
    this.place('showroom', 946, h - 13, 0, FL.concrete); { const b = this.place('eatery', 948, h + 12, 2, FL.gravel); if (b) this.call(b, 'ข้าวแกงคนขับรถ', 0x1f6f4a); }
    // ด่านทหารสุดแผนที่: ตู้คอนเทนเนอร์ รถไหม้ กระสอบทราย รั้วยาวสองฝั่ง
    { const x = 1006; this.fill(x - 6, h - 8, X1 - 1, h + 17, FL.gravel); this.fill(512, h, X1 + 1, h + 8, A); for (const z of [h - 7, h - 1, h + 5, h + 11]) this.obj('box20', x + 4, z, 0); for (let k = 0; k < 6; k++) this.obj('jersey', x - 3 + (k & 1), h - 2 + k * 2, 1); this.set([['truck10', x + 8, h - 1, 0], ['burntcar', x + 8, h + 8, 0], ['army6', x - 2, h - 9, 1], ['burntcar', x - 8, h + 5, 1], ['burntcar', x - 13, h, 1], ['tower', x, h + 13], ['tent', x - 6, h + 12], ['tent', x - 9, h + 12], ['sandbag', x - 5, h - 3], ['sandbag', x - 5, h + 9], ['sandbag', x - 2, h + 10], ['crate', x - 4, h + 16], ['crate', x - 3, h + 16], ['booth', x - 5, h - 5, 1]]); for (let z = Math.max(Z0, h - 60); z < Math.min(354, h + 90); z++) if (z < h - 7 || z >= h + 17) { W.setEdge(idx(x + 5, z) * 2 + 1, E.mesh, 0); this.occ[idx(x + 5, z)] = 1; this.occ[idx(x + 4, z)] = 1; } this.board(x - 7, h - 3, 1, ['เขตทหาร ห้ามผ่าน', 'ฝ่าฝืนยิงทันที'], 3); this.hold(x - 12, h - 10, X1, h + 20); this.name(x, h + 4, 'ด่านทหารตะวันออก', 'eastgate'); }
    this.fields();
  }
  /** วางถ้าที่ว่างพอ (กันขอบหนึ่งช่อง) */
  private place(kind: string, x: number, z: number, front: number, floor = -1): Building | null { const p = PLANS[kind].rows, a = (p[0].length - 1) / 2, d = (p.length - 1) / 2, w = front & 1 ? d : a, h = front & 1 ? a : d; return this.free(x - 1, z - 1, x + w + 1, z + h + 1) ? this.put(kind, x, z, front, 1, floor) : null; }
  /** ทุ่งนาและที่รกรอบเมือง */
  private fields(): void {
    const { W, r } = this; for (const [x0, z0, x1, z1] of [[514, 92, 548, 146], [514, 200, 528, 256], [514, 344, 700, 354], [984, 210, 1006, 262], [948, 344, 1010, 354], [990, 92, 1008, 150], [600, 364, 660, 377], [944, 364, 1018, 377]] as Box[]) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = idx(x, z); if (this.occ[i] || W.at[i] || W.bld[i]) continue; const e = (x - x0) % 13 === 0 || (z - z0) % 11 === 0; W.floor[i] = e ? FL.dirt : FL.paddy; if (!e) this.occ[i] = 1; }
    for (const [x, z] of [[536, this.L.h1 - 9], [566, this.L.h1 - 8], [948, this.L.h1 + 11], [990, this.L.h1 - 9]]) if (this.free(x, z, x + 8, z + 1)) { this.obj('bigad', x, z, 0, r.int(0, 7)); this.hold(x, z, x + 8, z + 1); }
  }

  // ───────────── ริมถนนและรถ ─────────────
  /** ไฟถนนไม่ตั้งกลางผิวถนน (ตรงวงเวียนถนนกว้างกว่าแนวทางเท้า) */
  protected override lampAt(x: number, z: number, r: number, dx = 0, dz = 1.1): void { if (this.W.floor[idx(x, z)] !== FL.asphalt) super.lampAt(x, z, r, dx, dz); }
  /** เสาไฟฟ้า ไฟถนน ถังขยะ ม้านั่ง และของบนทางเท้าฝั่งชิดถนน */
  private kerbs(): void {
    const { r, W, hz, L } = this, cross = (q: Way, a: number, m: number): boolean => this.ways.some(o => o.v !== q.v && a > o.p - m && a < o.p + o.w + m - 1 && q.p + q.w > o.a && q.p < o.b), grid = this.ways.slice(0, 13);
    for (const q of grid) {
      const wide = q.w === 8, pole = !q.v || q.p === VX[0] || q.p === VX[4] || q.p === VX[6]; for (let a = q.a + 4, n = 0; a < q.b; a += 13, n++) { if (pole && !(q.v && q.p === L.av)) { const s = q.p + q.w, x = q.v ? s : a, z = q.v ? a : s; if (W.floor[idx(x, z)] !== FL.asphalt) this.obj('pole', x, z, q.v ? 1 : 0, n); } }
      for (let a = q.a + 9, n = 0; a < q.b - 3; a += wide ? 8 : 15, n++) { if (cross(q, a, 2)) continue; const o = wide && n % 2 === 1, s = o ? q.p + q.w : q.p - 1; if (q.v) this.lampAt(s, a, o ? 1 : 3, o ? -1.1 : 1.1, 0); else this.lampAt(a, s, o ? 2 : 0, 0, o ? -1.1 : 1.1); }
      for (let a = q.a + r.int(3, 6); a < q.b - 4; a += r.int(5, 10)) { if (cross(q, a, 5) || cross(q, a + 3, 4)) continue; const o = r.chance(.5), s = o ? q.p + q.w : q.p - 1, k = r.pick(['trash', 'flowerb', 'bench', 'palmpot', 'mbikes', 'flowerb', 'phonebox', 'cone', 'trash', 'busstop', 'kiosk', 'boxes', 'barrier']), two = k === 'mbikes' || k === 'kiosk'; if (two || (k === 'busstop' && !wide)) { if (!wide || !two) continue; } const f = q.v ? (o ? 1 : 3) : o ? 2 : 0; if (two && W.at[idx(q.v ? (o ? s + 1 : s - 1) : a, q.v ? a : o ? s + 1 : s - 1)]) continue; if (W.floor[idx(q.v ? s : a, q.v ? a : s)] === FL.asphalt) continue; this.obj(k, q.v ? (two && !o ? s - 1 : s) : a, q.v ? a : two && !o ? s - 1 : s, f); }
    }
    for (const [v, p, a0, a1] of [[false, L.h1 + 8, 514, 590], [false, L.h1 + 8, 946, 1000], [true, 556, 116, L.h1 - 4], [true, 556, L.h1 + 12, 334], [true, 980, 116, L.h1 - 4], [true, 980, L.h1 + 12, 334]] as [boolean, number, number, number][]) for (let a = a0, n = 0; a < a1; a += 13, n++) { const x = v ? p : a, z = v ? a : p; if (!this.bad(x, z)) this.obj('pole', x, z, v ? 1 : 0, n); const lx = v ? p - 5 : a + 6, lz = v ? a + 6 : p - 9; if (!this.bad(lx, lz)) this.lampAt(lx, lz, v ? 3 : 0, v ? 1.1 : 0, v ? 0 : 1.1); }
    for (let z = hz[5] + 14; z < 352; z += 12) this.lampAt(L.av - 1, z, 3, 1.1, 0);
    this.board(L.av + 10, L.h1 - 3, 1, ['ตัวเมืองดงหลวง', 'ห้างดงหลวง ← 90 ม.', 'โรงพยาบาล ↑ 80 ม.']); this.board(L.av - 2, hz[4] + 8, 0, ['สถานีรถไฟ', '60 เมตร']); this.board(515, L.h1 - 3, 1, ['ดงหลวง', 'ตัวจังหวัด 80 เมตร']);
  }
  /** รถบนถนน: ช่วงหนึ่งระหว่างสองแยกจอดฝั่งเดียว เหลือทางกว้างสามช่องเสมอ · ทางหลวงสองฝั่งเมืองรถติดยาว เว้นช่องกลาง */
  private traffic(): void {
    const { r, W, L } = this, grid = this.ways.slice(0, 13), ok = (x0: number, z0: number, x1: number, z1: number): boolean => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = idx(x, z); if (W.at[i] || W.bld[i]) return false; } return !W.vehs.some(v => v.x > x0 - 3 && v.x < x1 + 3 && v.z > z0 - 3 && v.z < z1 + 3); };
    for (const v of r.shuffle(this.own)) if (W.vehs.length < this.v0 + 30 && this.parks(v) && !W.vehs.some(o => Math.abs(o.x - v.x) < 5 && Math.abs(o.z - v.z) < 5)) W.vehs.push(v);
    let n = 0; for (const q of grid) {
      const cut = this.ways.filter(o => o.v !== q.v && q.p + q.w > o.a && q.p < o.b).map(o => [o.p - 5, o.p + o.w + 5]).sort((a, b) => a[0] - b[0]); let a = q.a + 8, side = r.chance(.5);
      while (a < q.b - 10) { const c = cut.find(([u, v]) => a + 5 > u && a < v); if (c) { a = c[1]; side = r.chance(.5); continue; } if (Math.abs(a - this.hz[3] - 2) < 17 && q.v && q.p === L.av) { a += 6; continue; }
        const k = r.pick(['oldcar', 'oldcar', 'oldcar', 'burntcar', 'songth', 'veh', 'veh']), len = k === 'songth' ? 5 : k === 'veh' ? 6 : 4, s = side ? q.p : q.p + q.w - 2, x = q.v ? s : a, z = q.v ? a : s; if (ok(x, z, q.v ? x + 2 : x + len, q.v ? z + len : z + 2)) { if (k === 'veh') { const c = side ? q.p + 1.06 : q.p + q.w - 1.06, v = { k: r.pick([0, 0, 1, 1, 2, 3, 3]), x: q.v ? c : a + 3, z: q.v ? a + 3 : c, a: q.v ? (r.chance(.5) ? 0 : Math.PI) : r.chance(.5) ? Math.PI / 2 : -Math.PI / 2, c: r.int(0, 7) }; if (n < 14 && this.parks(v)) { n++; W.vehs.push(v); } } else this.obj(k, x, z, q.v ? r.int(0, 1) * 2 : 1 + r.int(0, 1) * 2); } a += r.int(8, 26); }
    }
    this.obj('truck10', 572, L.h1, 1); this.veh(1, 565, L.h1 + 6.94, Math.PI / 2); this.veh(0, 990, L.h1 + 1.06, -Math.PI / 2);
    for (const [a0, a1] of [[540, 588], [944, 992]]) for (const z of [L.h1, L.h1 + 6]) for (let x = a0 + r.int(0, 3); x < a1; x += r.int(5, 8)) { if (!ok(x, z, x + 5, z + 2) || (x > 971 && x < 984) || (x > 547 && x < 560)) continue; const k = r.pick(['oldcar', 'oldcar', 'oldcar', 'songth', 'burntcar']); this.obj(k, x, z, 1 + r.int(0, 1) * 2); }
    
  }
  /** ชื่อบนแผนที่ ที่หมายเฉพาะมาก่อนชื่อย่าน */
  private label(): void {
    const { hz, L, W } = this, at = (kind: string, n: string, k = kind): void => { const b = W.buildings.find((q, i) => i >= W.lands[W.lands.length - 1].b && q.kind === kind); if (b) this.name(b.x + b.w / 2, b.z + b.d / 2, n, k); };
    at('mall', 'ห้างดงหลวงพลาซ่า'); at('cityhosp', 'โรงพยาบาลดงหลวง'); at('railsta', 'สถานีรถไฟดงหลวง'); at('busterm', 'สถานีขนส่งดงหลวง'); at('citymkt', 'ตลาดสดเทศบาล'); at('cityhall', 'ศาลากลางจังหวัด'); at('citypol', 'สถานีตำรวจเมือง'); at('bank', 'ธนาคารดงหลวง'); at('cinema', 'โรงหนังดงหลวงรามา'); at('cityhotel', 'โรงแรมดงหลวง'); at('techcol', 'วิทยาลัยเทคนิค'); at('firesta', 'สถานีดับเพลิง'); at('muaygym', 'ค่ายมวยดงหลวง'); at('hwstore', 'ไทเจริญค้าวัสดุ');
    const t = W.buildings.find((q, i) => i >= W.lands[W.lands.length - 1].b && q.kind === 'temple'); if (t) this.name(t.x + 6, t.z + 5, 'วัดหลวงดงงาม', 'citywat'); const [a, b, c, d] = this.box(0, 3); this.name((a + c) / 2, (b + d) / 2, 'สวนสาธารณะ', 'citypark'); const n = this.box(1, 3); this.name((n[0] + n[2]) / 2, (n[1] + n[3]) / 2, 'ตลาดโต้รุ่ง', 'nightmkt'); this.name(761, hz[3] + 2, 'หอนาฬิกา', 'clocksq');
    this.name(983, 234, 'ย่านโรงงาน', 'indust'); this.name(551, 234, 'ชานเมืองดงหลวง', 'suburb'); this.name(767, 216, 'ตัวเมืองดงหลวง', 'downtown');
  }
  /** ต้นไม้และพุ่มไม้ในที่ว่าง เลขวัตถุเริ่มที่ WILD */
  private wild(): void {
    const { r, W } = this, OPEN = ['bush', 'bush', 'bush', 'mango', 'coconut', 'banana', 'raintree', 'bamboo', 'fern', 'fern'], EDGE = ['raintree', 'bamboo', 'teak', 'teak', 'bush', 'coconut'];
    for (let k = 0; k < 9000 && this.nid < WILD + 4800; k++) { const x = r.int(X0 + 2, X1 - 3), z = r.int(Z0 + 1, Z1 - 1), i = idx(x, z), f = W.floor[i]; if (this.occ[i] || W.at[i] || W.bld[i] || W.kN[i] || W.kW[i] || (f !== FL.grass && f !== FL.dirt)) continue; const e = x > 1008 || z < 92 || x < 518; if (!r.chance(e ? .5 : .2)) continue; this.obj(r.pick(e ? EDGE : OPEN), x, z, r.int(0, 3)); }
  }
}
