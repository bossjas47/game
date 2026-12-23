/** เขาหิน เหมือง ถ้ำ (x 512–1023, z 0–87) และทุ่งกับสนามบินเล็ก (x 512–1023, z 380–639) ต้องให้ผลเหมือนกันทุกเครื่อง: ห้ามใช้ Math.random เวลา หรือตรีโกณ */
import { E, ES, FL, MAP } from './const';
import { rect, type Front, type Lot } from './gen';
import { BOARD, Ground } from './ground';
import { HILLS } from './hilldata';
import type { Layout } from './lands';
import { PLANS } from './plans';
import { hash01 } from './rng';
import { idx, type Building, type World } from './world';

/** เลขวัตถุของผืนนี้เริ่มที่นี่ ต้นไม้ตามธรรมชาติเริ่มที่ WILD จะได้ไม่เลื่อนเมื่อเนื้อหาเปลี่ยน */
const FIRST = 70000, WILD = FIRST + 15000;
/** ช่องของผืนนี้: เขาหินกับทุ่ง นอกนี้ห้ามเขียนอะไรลงไป */
export const inHills = (x: number, z: number): boolean => x >= 512 && x < MAP - 2 && (z >= 2 && z < 88 || z >= 380 && z < 640);

/** ของในสนามบ้านแต่ละแบบ */
const GARDEN = ['mango', 'banana', 'coconut', 'bush', 'bush', 'jar', 'jar', 'bike', 'trash', 'bamboo', 'plant', 'papayat', 'limet'], FARMY = ['hay', 'hay', 'jar', 'cart', 'crate', 'bush', 'banana'], SHOPY = ['trash', 'crate', 'jar', 'bench', 'plant', 'bike'];
const HOMES = ['farma', 'farma', 'farmb', 'farmc', 'farmc', 'farmd', 'house1', 'house2', 'hut'];

export class Hills extends Ground {
  constructor(W: World, private L: Layout, seed: number, occ: Uint8Array) { super(W, MAP, seed, 0x611e5a3b, FIRST, occ); this.gw = 3; }
  override readonly has = inHills;
  override fill(x0: number, z0: number, x1: number, z1: number, f: number, occ = 0): void { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (inHills(x, z)) { const i = idx(x, z); this.W.floor[i] = f; if (occ) this.occ[i] = occ; } }
  override free(x0: number, z0: number, x1: number, z1: number): boolean { return inHills(x0, z0) && inHills(x1 - 1, z1 - 1) && z0 < 88 === z1 <= 88 && super.free(x0, z0, x1, z1); }

  run(): void {
    const v0 = this.W.vehs.length, p0 = this.W.places.length; this.roads(); this.villages(); this.rail(); this.west(); this.east(); this.roadside(); this.airfield(); this.farms(); this.signs(); this.trails(); this.quarry(); this.caves(); this.posts(); this.massif();
    this.nid = Math.max(this.nid, WILD); this.paddies(); this.wild(); this.verge(); this.tidy(v0); this.order(p0);
  }

  /** ป้ายบอกเขตใช้ที่แรกที่ตรง เขตเล็กจึงต้องมาก่อนเขตใหญ่ที่ครอบอยู่ */
  private order(p0: number): void { const l = this.W.places, size = (k: string): number => { const a = HILLS.areas?.[k]; return a ? a[0] * a[1] : 1e6; }; l.push(...l.splice(p0).sort((a, b) => size(a.k) - size(b.k))); }

  /** ถนนบ้านหนองปรือ ถนนบ้านทุ่งใหม่ ซอยกลางหมู่บ้านทั้งสอง และทางเดินเชื่อม */
  private R1 = 0; private R2 = 0; private A = 0; private B = 0; private C = 0;
  private roads(): void {
    const { L: { av } } = this, P = FL.dirt, R1 = this.R1 = 448 + this.j(2), R2 = this.R2 = 573 + this.j(2), A = this.A = 560 + this.j(4), B = this.B = 600 + this.j(4), C = this.C = 532 + this.j(3);
    this.road(true, A, 3, R1 - 46, R1 + 48, P); this.road(true, B, 3, R2 - 44, R2 + 52, P); this.road(true, C, 3, R1 + 2, R2 + 2, P);
    this.road(false, R1, 4, 520, av - 1, FL.asphalt); this.road(false, R2, 4, 522, av - 1, FL.asphalt); this.fill(av - 1, R1, av, R1 + 4, FL.asphalt, 1); this.fill(av - 1, R2, av, R2 + 4, FL.asphalt, 1);
    for (const q of this.ways) if (q.f === FL.asphalt) this.dash(q);
  }

  /** หาที่ว่างให้อาคารหนึ่งหลังตรงไหนก็ได้ริมถนนในรายการ */
  private one(kind: string, fs: Front[], fm: number, sm: number, bm: number, y: number, fence: number, yard: string[] = [], k = 6): Lot & { f: Front } | null {
    const { r } = this; for (const f of r.shuffle(fs.slice())) { const t: number[] = []; for (let a = f.a0; a < f.a1 - 4; a += 2) t.push(a); for (const a of r.shuffle(t)) { const q = this.lot(f, a, kind, fm, sm, bm, y, fence); if (q) { if (yard.length) this.yard(...q.lot, k, yard); return { ...q, f }; } } } return null;
  }
  /** บ้านคน n หลัง มีสวนครัว ศาลพระภูมิ และรถเครื่องบ้าง */
  private homes(fs: Front[], n: number, kinds = HOMES): number {
    const { r } = this; let k = 0; for (let miss = 0; k < n && miss < 8;) {
      const q = this.one(r.pick(kinds), fs, r.int(3, 6), r.int(1, 3), r.int(3, 5), r.chance(.6) ? FL.grass : FL.dirt, r.pick([0, E.lowfence, E.lowfence, E.blockwall]), GARDEN, r.int(6, 10)); if (!q) { miss++; continue; }
      k++; const [x0, z0, x1, z1] = q.lot, { f } = q; if (r.chance(.45)) { const [x, z] = rect(f, f.dir % 2 ? z0 : x0, (f.dir % 2 ? z0 : x0) + 1, 0, 1); this.obj('spirit', x, z, f.dir); }
      if (r.chance(.6)) { const [x, z] = rect(f, f.dir % 2 ? z0 + 1 : x0 + 1, (f.dir % 2 ? z0 : x0) + 3, q.b[f.dir % 2 ? 'w' : 'd'] + 8, q.b[f.dir % 2 ? 'w' : 'd'] + 9); for (let i = 0; i < 2; i++) this.obj('veg', f.dir % 2 ? x : x + i * 3, f.dir % 2 ? z + i * 3 : z, f.dir % 2 ? 1 : 0); }
      if (r.chance(.2)) this.obj('well', r.int(x0 + 1, x1 - 2), r.int(z0 + 1, z1 - 2));
    } return k;
  }
  /** วางอาคารโดยไม่กลับซ้ายขวา: ที่ที่ประตูต้องตรงกับทางหรือลานข้างนอก */
  private fixed(kind: string, x: number, z: number, front: number, pad = 1, floor = -1): Building { const p = PLANS[kind].rows, a = (p[0].length - 1) / 2, d = (p.length - 1) / 2, w = front & 1 ? d : a, h = front & 1 ? a : d; if (floor >= 0) this.fill(x - pad, z - pad, x + w + pad, z + h + pad, floor); for (let q = z - pad; q < z + h + pad; q++) for (let k = x - pad; k < x + w + pad; k++) if (this.has(k, q)) this.occ[idx(k, q)] = 1; return this.build(kind, PLANS[kind], x, z, front, false); }
  /** ตั้งชื่ออาคารโดยไม่ติดป้าย (ข้อความป้ายแต่ละแบบกินหน่วยความจำการ์ดจอ) */
  private hush(b: Building, n: string): Building { b.name = n; delete b.sign; delete b.signColor; return b; }
  /** ป้ายชื่ออาคารบนแผนที่ */
  private mark(b: Building, k: string, n = b.name): void { this.name(b.x + b.w / 2, b.z + b.d / 2, n, k); }

  private villages(): void {
    const { R1, R2, A, B, C, r } = this, G = FL.concrete, D = FL.dirt, no = E.none;
    const sides = (R: number, x0: number, x1: number): Front[] => [this.F(0, R, x0, x1), this.F(2, R + 4, x0, x1)], lane = (x: number, z0: number, z1: number): Front[] => [this.F(3, x, z0, z1), this.F(1, x + 3, z0, z1)];
    // บ้านหนองปรือ
    { const mid = [...sides(R1, A - 36, A + 44)], all = [...sides(R1, 516, 654), ...lane(A, R1 - 46, R1 - 14), ...lane(A, R1 + 18, R1 + 48), ...lane(C, R1 + 20, R1 + 54)];
      const s = this.one('salab', mid, 3, 2, 3, G, no, ['bench', 'plant', 'bench']), h = this.one('health', mid, 4, 2, 2, G, E.lowfence, ['bench', 'plant', 'bush', 'mango']), g = this.one('villshop', mid, 3, 1, 2, G, no, SHOPY), n = this.one('noodlesh', mid, 3, 1, 2, G, no, SHOPY), m = this.one('motofix', [...sides(R1, A - 40, A + 80)], 4, 1, 2, FL.gravel, no, ['tires', 'bike', 'bike', 'barrel', 'trash']), q = this.one('ricemill', [...sides(R1, 516, 654)], 6, 2, 3, G, no, ['hay', 'crate', 'cart', 'sacks'], 5);
      if (s) this.call(s.b, 'ศาลากลางบ้าน', 0x6b4a2c); this.name(590, R1 + 2, 'บ้านหนองปรือ', 'nongprue'); if (h) { this.call(h.b, 'อนามัยบ้านหนองปรือ', 0x1f6f8f); this.mark(h.b, 'health'); this.park(1, h.lot, h.f); } if (g) this.mark(g.b, 'grocery'); if (n) this.mark(n.b, 'eatery'); if (m) { this.mark(m.b, 'workshop'); this.veh(3, m.lot[0] + 1.4, m.f.dir ? m.lot[1] + 1.8 : m.lot[3] - 1.8, 0); }
      if (q) { this.mark(q.b, 'mill'); for (let k = 0; k < 2; k++) { const [x, z] = rect(q.f, q.lot[0] + 2 + k * 5, q.lot[0] + 6 + k * 5, 1, 4); this.obj('ricemat', x, z); } }
      this.one('barn', all, r.int(4, 6), 1, 5, D, E.lowfence, FARMY, 7); this.homes(all, 8); this.tower(A, R1); }
    // บ้านทุ่งใหม่
    { const mid = [...sides(R2, B - 40, B + 40)], all = [...sides(R2, 518, 654), ...lane(B, R2 - 44, R2 - 14), ...lane(B, R2 + 18, R2 + 52), ...lane(C, R2 - 48, R2 - 14)];
      const h = this.one('kidschool', mid, 9, 3, 3, D, E.lowfence, ['raintree', 'bush', 'bench', 'mango'], 8), s = this.one('salab', mid, 3, 2, 3, G, no, ['bench', 'plant', 'bench']), g = this.one('villshop', mid, 3, 1, 2, G, no, SHOPY);
      if (h) { this.mark(h.b, 'school'); const [x0, z0, x1, z1] = rect(h.f, h.lot[0] + 3, h.lot[2] - 3, 2, 7); this.obj('flag', (x0 + x1) >> 1, h.f.dir ? z0 : z1 - 1); this.obj('goal', x0, (z0 + z1) >> 1, 3); this.obj('goal', x1 - 1, (z0 + z1) >> 1, 1); } if (s) this.call(s.b, 'ศาลากลางบ้าน', 0x6b4a2c); this.name(602, R2 + 2, 'บ้านทุ่งใหม่', 'thungmai'); if (g) this.mark(g.b, 'grocery');
      this.one('barn', all, r.int(4, 6), 1, 5, D, E.lowfence, FARMY, 7); this.homes(all, 10); this.tower(B, R2); }
    // ไฟและป้ายหน้าหมู่บ้าน
    for (const [R, X] of [[R1, A], [R2, B]]) { for (let x = 526; x < 750; x += 26) { this.lampAt(x, R - 1, 0); const i = idx(x + 13, R + 4); if (this.has(x + 13, R + 4) && !this.bad(x + 13, R + 4)) this.obj('pole', x + 13, R + 4, 0, x); } const id = this.obj('buoy', X + 46, R - 2, 1, 2); if (id > 0) this.W.boards.set(id, { t: R === R1 ? ['หมู่ที่ ๗', 'บ้านหนองปรือ'] : ['หมู่ที่ ๘', 'บ้านทุ่งใหม่'], c: BOARD[0] }); }
  }
  /** จอดรถข้างรั้ว แล้วจองทางออกกว้างสามเมตรถึงถนน รั้วบ้านหลังอื่นจะได้ไม่มาปิด ไม่มีที่ก็จอดปลายถนน เลี่ยงช่องที่จะตั้งเสาไฟ */
  private park(k: number, [x0, , x1]: Lot['lot'], f: Front): void {
    for (const a of [x0 - 3, x1, x0 - 4, x1 + 1, x0 - 5, x1 + 2]) { const [p, q, s, t] = rect(f, a, a + 3, 0, 8); if ([0, 1, 2].some(i => (a + i - 526) % 13 === 0) || !this.empty(p, q, s, t)) continue; this.fill(p, q, s, t, FL.gravel, 1); this.veh(k, a + 1.5, (q + t) / 2, 0); return; }
    this.veh(k, 524.5, f.dir ? f.line - 2 : f.line + 2, Math.PI / 2);
  }
  /** ถังน้ำทรงแก้วกลางหมู่บ้าน */
  private tower(x: number, z: number): void { for (const [a, b] of [[x + 4, z - 3], [x - 4, z - 3], [x + 4, z + 6], [x - 4, z + 6], [x + 10, z - 4], [x - 12, z - 4], [x + 16, z + 6], [x + 4, z - 22], [x - 4, z - 26], [x + 4, z + 26]]) if (this.empty(a, b, a + 2, b + 2) && this.obj('fieldtank', a, b) > 0) { for (let q = b; q < b + 2; q++) this.occ.fill(1, idx(a, q), idx(a + 2, q)); return; } }

  /** ประตูลานที่เปิดหาถนนใหญ่: [ฝั่ง 0 ตะวันตก 1 ตะวันออก, z ต้น, z ปลาย, x ของประตู] */
  private gates: number[][] = [];
  /** ช่องนี้อยู่ในทางรถหลังประตูลาน ห้ามมีของรก */
  private lane(x: number, z: number): boolean { return this.gates.some(q => z >= q[1] && z < q[2] && Math.abs(x - q[3]) < 8); }
  /** ช่วง z นี้ริมถนนใหญ่ไม่ขวางประตูลานและปากทางแยก */
  private clear(side: number, z0: number, z1: number): boolean { const { av } = this.L, l = this.ways.filter(q => !q.v && (side ? q.a <= av + 9 && q.b > av + 9 : q.b >= av - 2 && q.a < av - 2)).map(q => [side, q.p, q.p + q.w]); return ![...this.gates, ...l].some(q => q[0] === side && z0 < q[2] + 1 && z1 > q[1] - 1); }
  /** ลานล้อมรั้ว: ปูพื้น จองที่ แล้วล้อม ประตูเปิดค้างไว้ (side 0 ใต้ 1 ตะวันตก 2 เหนือ 3 ตะวันออก) */
  private plot(x0: number, z0: number, x1: number, z1: number, f: number, kind: number = E.none, side = 0, at = 0, w = 4): void {
    const { W } = this; this.fill(x0, z0, x1, z1, f, 1); if (side & 1) this.gates.push([side === 1 ? 1 : 0, at, at + w, side === 1 ? x0 : x1]); if (!kind) return; this.fence(x0, z0, x1, z1, kind, { side, at, w });
    for (let a = at; a < at + w; a++) if (side & 1) W.sW[idx(side === 1 ? x0 : x1, a)] = ES.open; else W.sN[idx(a, side ? z0 : z1)] = ES.open;
  }
  /** ของชุดเดียวกันหลายชิ้น: [ช่อง x, ช่อง z, ทิศ] */
  private set(id: string, l: [number, number, number?][], loot?: string): void { for (const [x, z, a] of l) this.obj(id, x, z, a ?? 0, undefined, loot); }
  /** ของรกในลานกว้าง เว้นทางเข้าออกไว้ */
  private litter(x0: number, z0: number, x1: number, z1: number, n: number, list: string[], loot?: string): void { const { r, W } = this; for (let k = 0; k < n; k++) { const x = r.int(x0, x1 - 1), z = r.int(z0, z1 - 1); if (this.has(x, z) && !W.bld[idx(x, z)] && !W.at[idx(x, z)] && !this.lane(x, z)) this.obj(r.pick(list), x, z, r.int(0, 3), undefined, loot && r.chance(.4) ? loot : undefined); } }

  // ───── ทางรถไฟ ป้ายหยุดรถ และขบวนที่จอดทิ้ง ─────
  private rail(): void {
    const { L, R1, R2, W } = this, cx: number[] = []; for (const [x, z] of L.rail) cx[z] = x; const road = (z: number): boolean => [R1, R2].some(p => z + 4 > p && z < p + 4);
    const s = 382 + Math.ceil((R2 + 14 - 382) / 4) * 4, y = R2 + 7; this.put('wagon', 661, s + 8, 0, 0); this.put('wagon', 661, s + 24, 0, 0); this.obj('tankwag', 661, s, 0); this.obj('flatwag', 661, s + 16, 0);
    for (let z = 382; z < 638; z += 4) { const a = cx[z], b = cx[z + 4] ?? a; this.obj('track', a - 1, z, 0, road(z) ? 2 : b < a ? 1 : 0); }
    this.fill(665, y, 667, y + 22, FL.cement, 1); this.put('halt', 667, y + 3, 1, 1, FL.cement); this.name(664, y + 8, 'ป้ายหยุดรถทุ่งใหม่', 'halt'); this.lampAt(666, y, 1, -1.1, 0); this.lampAt(666, y + 20, 1, -1.1, 0); this.set('trash', [[668, y + 14]]); this.set('bench', [[665, y + 16, 1]]);
    for (const p of [R1, R2]) { this.obj('xsign', 658, p - 2, 1); this.obj('xsign', 666, p + 5, 3); this.obj('barrier', 657, p + 4, 1); } this.obj('signal', 658, R1 - 14, 0); this.obj('signal', 666, R2 - 16, 2); this.obj('signal', 658, 604, 0);
    for (let z = 388; z < 636; z += 22) if (![R1, R2].some(p => z > p - 3 && z < p + 6)) this.obj('telepole', 657, z, 1);
  }

  // ───── ย่านโรงงานฝั่งตะวันตกของถนนใหญ่ ─────
  private west(): void {
    const { R1, R2, W } = this, C = FL.concrete, K = FL.gravel, X = 692, Y = 755, gate = (z: number): void => { this.fill(Y, z, Y + 2, z + 4, C, 1); };
    // โรงงานน้ำตาล
    { const z = R1 - 62; this.plot(X, z, Y, R1 - 4, C, E.mesh, 3, z + 27); gate(z + 27); const b = this.fixed('sugarf', 697, z + 4, 0); this.name(b.x + 12, b.z + 7, b.name, 'facstrip'); this.put('factoff', 737, z + 4, 0); this.put('weigh', 748, z + 20, 0); this.put('store', 698, z + 47, 2); this.put('qdorm', 716, z + 49, 2);
      this.set('silo', [[724, z + 6], [724, z + 12], [729, z + 6]]); this.set('tipper10', [[718, z + 27, 1], [706, z + 32, 1], [730, z + 34, 1]]); this.set('box20', [[738, z + 44], [743, z + 44]]); this.obj('gen', 722, z + 19); this.obj('watertank', 723, z + 19); this.veh(0, 744.5, z + 16.2, Math.PI / 2);
      this.litter(X + 2, z + 20, Y - 8, z + 46, 16, ['sacks', 'barrel', 'crate', 'trash', 'cone', 'boxes', 'hay'], 'cargo'); for (const q of [z + 14, z + 36]) this.lampAt(735, q, 3, 1.1, 0); this.lampAt(753, z + 32, 1, -1.1, 0); }
    // โรงงานไม้
    { const z = R1 + 8; this.plot(X, z, Y, z + 42, K, E.mesh, 3, z + 22); gate(z + 22); const b = this.put('furnf', 700, z + 5, 0, 1, C); this.mark(b, 'works'); this.put('store', 736, z + 5, 0, 1, C); this.set('logs', [[698, z + 24], [698, z + 29], [706, z + 24], [706, z + 32], [714, z + 28]]); this.set('lumber', [[722, z + 8], [722, z + 10], [722, z + 12], [730, z + 30], [730, z + 33]]); this.set('tipper10', [[738, z + 28, 1]]); this.lampAt(724, z + 20, 0); this.litter(X + 2, z + 18, Y - 2, z + 40, 9, ['barrel', 'crate', 'trash', 'stump', 'tires']); }
    // ฟาร์มไก่
    { const z = R1 + 54; this.plot(676, z, Y, z + 44, FL.dirt, E.lowfence, 3, z + 20, 4); gate(z + 20); for (let k = 0; k < 3; k++) { this.put('chickhs', 688, z + 4 + k * 13, 0, 1); this.obj('feedsilo', 684, z + 6 + k * 13); this.obj('watertank', 713, z + 5 + k * 13); } const b = this.put('farmd', 736, z + 5, 3, 1); this.name(700, z + 20, 'ฟาร์มไก่ทุ่งใหม่', 'farm2'); void b; this.set('hay', [[718, z + 34], [721, z + 34], [718, z + 37]]); this.obj('cart', 726, z + 30); this.litter(714, z + 24, 750, z + 42, 9, ['papayat', 'banana', 'jar', 'bush', 'crate', 'trash']); this.lampAt(730, z + 18, 0); }
    // ศูนย์ขนส่งกับโรงน้ำแข็ง
    { const z = R2 + 9; this.plot(X, z, Y, 638, C, E.mesh, 3, z + 28); gate(z + 28); const b = this.fixed('depot', 697, z + 4, 0); this.mark(b, 'works'); this.put('icehouse', 740, z + 4, 0); this.put('weigh', 748, z + 21, 0);
      this.set('trailer', [[698, z + 17], [703, z + 17], [713, z + 18]]); this.set('box20', [[694, z + 38], [698, z + 38], [702, z + 38], [710, z + 38], [714, z + 38], [722, z + 40, 1], [722, z + 44, 1]]); this.set('tipper10', [[724, z + 18, 1], [736, z + 33, 1]]); this.veh(0, 733.5, z + 13, 0); for (const x of [708, 730]) this.lampAt(x, z + 33, 0); this.litter(X + 2, z + 28, Y - 2, 636, 12, ['barrel', 'crate', 'trash', 'cone', 'tires', 'boxes'], 'cargo'); }
  }

  // ───── ฝั่งตะวันออกของถนนใหญ่: ปั๊ม จุดพักรถ ลานข้าว เตาอิฐ ลานซากรถ ─────
  private east(): void {
    const { R2, r } = this, C = FL.concrete, K = FL.gravel, X = 766;
    { const f = this.F(1, X, 385, 408), a = 386, [x0, z0, x1, z1] = rect(f, a, a + 22, 0, 20); this.plot(x0, z0, x1, z1, C); const [bx, bz] = rect(f, a + 1, a + 9, 13, 19), b = this.call(this.put('gasshop', bx, bz, 1, 0), 'ปั๊มน้ำมันริมทาง', 0xb8461e), [kx, kz] = rect(f, a + 6, a + 16, 3, 9); this.put('canopy', kx, kz, 1, 0); for (const d of [2, 5, 7]) this.obj('pump', kx + 2 + d % 2, kz + d, 1); this.name(kx + 3, kz + 5, b.name, 'gas'); this.veh(1, x0 + 14, z1 - 3, Math.PI / 2); this.set('barrel', [[bx + 1, bz + 9], [bx + 2, bz + 9]]); this.obj('tires', bx + 4, bz + 9); this.obj('vending', bx + 5, bz + 9, 1); this.lampAt(x0 + 1, z0 + 1, 1, -1.1, 0); this.fill(X + 20, 386, 799, 408, FL.grass); }
    { const b = (this.plot(X, 410, 799, 440, C), this.put('reststop', 781, 413, 1, 0)); this.mark(b, 'reststop'); this.put('toilets', 783, 429, 1, 0); this.obj('coach', 769, 414, 0, 1); this.set('umbrella', [[777, 413], [777, 417], [777, 421]]); this.set('table2', [[777, 414], [777, 418], [777, 422]]); this.set('bench', [[779, 431, 1], [779, 435, 1]]); this.set('trash', [[779, 427], [791, 411]]); this.set('cart', [[773, 428, 1]]); this.obj('wreck', 773, 433, 0); this.lampAt(767, 412, 3, 1.1, 0); this.lampAt(767, 436, 3, 1.1, 0); }
    { this.plot(X, 447, 799, 492, K, E.mesh, 1, 458); this.fill(764, 458, X, 462, K); this.mark(this.hush(this.put('silohs', 786, 452, 1, 1, C), 'ลานรับซื้อข้าว'), 'mill'); this.set('silo', [[794, 449], [794, 454], [794, 460]]); this.fill(769, 468, 797, 490, C); for (let k = 0; k < 10; k++) if (!r.chance(.15)) this.obj('ricemat', 770 + (k % 5) * 5, 471 + (k / 5 | 0) * 8, 0); this.set('tipper10', [[775, 450]]); this.set('hay', [[769, 464], [771, 464]]); this.set('cart', [[782, 480]]); this.lampAt(784, 466, 0); this.litter(768, 463, 798, 490, 8, ['sacks', 'sacks', 'crate', 'trash'], 'millrice'); }
    { this.plot(X, 505, 799, 535, FL.dirt, E.lowfence, 1, 519); this.fill(764, 519, X, 523, FL.dirt); const b = this.put('kilnhs', 788, 508, 1); this.mark(b, 'works', 'เตาอิฐทุ่งใหม่'); this.set('kiln', [[776, 508], [776, 526]]); this.set('bricks', [[770, 508], [770, 510], [770, 512], [773, 508], [773, 510], [770, 529], [770, 531], [783, 528], [783, 530]]); this.put('hut', 789, 526, 1); this.set('lumber', [[782, 508, 1], [784, 508, 1]]); this.lampAt(768, 517, 3, 1.1, 0); }
    { const z = 539, e = R2 - 4; this.plot(X, z, 799, e, FL.dirt, E.pwall, 1, 551); this.fill(764, 551, X, 555, FL.dirt); this.put('junkhut', 768, z + 2, 1, 1, K); this.name(784, 554, 'ลานซากรถ', 'junk'); for (let a = 0; a < 6; a++) for (let c = 0; c < 4; c++) { const x = 777 + a * 4 - (c % 2 && a % 3 === 2 ? 1 : 0), q = z + 1 + c * 7; if (q + 4 < e && !r.chance(.16)) this.obj(r.chance(.6) ? 'junkcar' : 'wreck', x, q, r.pick([0, 2])); } this.set('tires', [[769, z + 20], [770, z + 20], [769, z + 21], [774, z + 3]]); this.obj('crane', 771, z + 23); this.litter(768, z + 2, 798, e - 1, 10, ['tires', 'barrel', 'trash', 'crate'], 'parts'); }
  }

  // ───── บ้านและร้านริมทาง ─────
  private roadside(): void {
    const { R1, R2, r } = this, C = FL.concrete, z = R2 + 8, f = this.F(1, 769, z, 638); this.fill(766, z, 769, 638, FL.sidewalk, 1); let a = z;
    const shops = r.shuffle(['grocery', 'motorshop', 'barber', 'noodle', 'electronics', 'pharmacy', 'clothes']).slice(0, 4); for (const s of shops) { const [x0, z0, x1, z1] = rect(f, a, a + 5, 0, 12); this.plot(x0, z0, x1, z1, C); const [bx, bz] = rect(f, a, a + 5, 0, 10); this.put(s + r.int(0, 1), bx, bz, 1, 0); if (r.chance(.6)) this.obj(r.pick(['trash', 'jar', 'crate']), x1 - 1, r.int(z0, z1 - 1)); a += 5; }
    { const q = this.lot(f, a + 2, 'workrow', 2, 1, 3, C, E.none); if (q) this.yard(...q.lot, 7, SHOPY); a += 20; } { const q = this.lot(f, a, 'eatery', 4, 1, 2, FL.gravel, E.none); if (q) { this.call(q.b, 'ข้าวแกงคนขับรถ', 0x1f6f4a); this.mark(q.b, 'eatery'); this.yard(...q.lot, 5, SHOPY); } }
    // ริมถนนเข้าหมู่บ้านช่วงระหว่างทางรถไฟกับถนนใหญ่
    const by = [this.F(0, R2, 668, 754)], near = [this.F(0, R1, 667, 691), this.F(2, R1 + 4, 667, 691), this.F(0, R2, 667, 754), this.F(2, R2 + 4, 672, 691)];
    const g = this.one('workshop', by, 5, 1, 2, FL.gravel, E.none, ['tires', 'tires', 'barrel', 'bike', 'trash']), p = this.one('nursery', by, 4, 3, 3, FL.dirt, E.lowfence, ['plant', 'plant', 'limet', 'papayat', 'sapling', 'pots', 'mango'], 16);
    if (g) { this.mark(g.b, 'workshop', 'อู่ริมทางทุ่งใหม่'); this.obj('wreck', g.lot[2] - 3, g.lot[3] - 5, 0); } if (p) this.mark(p.b, 'nursery'); this.homes(near, 6, ['house1', 'house2', 'house3', 'farmc', 'farmd', 'farmd', 'shack']);
  }

  // ───── สนามบินเล็ก ─────
  private airfield(): void {
    const { W, L: { av }, r } = this, C = FL.concrete, A = FL.asphalt, X0 = 802, X1 = 1010, Z0 = 447, Z1 = 556, G = 497, m = (x: number, z: number, w: number, d: number, k = 0): void => { W.marks.push([x, z, w, d, k]); };
    this.road(false, G, 4, av + 8, 876, A, FL.gravel); this.fill(X0, Z0, X1, Z1, FL.grass); this.fill(X0, G - 1, 876, G + 5, FL.gravel); this.fill(X0, G, 876, G + 4, A); this.fence(X0, Z0, X1, Z1, E.mesh, { side: 1, at: G, w: 4 }); for (let z = G; z < G + 4; z++) W.sW[idx(X0, z)] = ES.open;
    for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) if (hash01((x >> 2) * 911 ^ (z >> 2) * 613 ^ this.seed) < .14 && W.floor[idx(x, z)] === FL.grass) W.floor[idx(x, z)] = FL.dirt;
    // รั้วขาดสามช่อง
    const hx = 858 + this.j(6), hn = 952 + this.j(5), he = 534 + this.j(3); for (let k = 0; k < 2; k++) { W.setEdge(idx(hx + k, Z1) * 2, E.none, 0); W.setEdge(idx(hn + k, Z0) * 2, E.none, 0); W.setEdge(idx(X1, he + k) * 2 + 1, E.none, 0); }
    // ทางวิ่งกับเส้น
    this.fill(808, 512, 1004, 527, A); for (let x = 809; x < 1003; x += 12) for (const z of [512.5, 526.2]) m(x, z, Math.min(12, 1003 - x), .3); for (let x = 832; x < 976; x += 11) m(x, 519.2, 6, .6); for (const x of [811, 995]) for (let k = 0; k < 6; k++) m(x, 513.6 + k * 2.1, 6.5, 1);
    for (let x = 809; x < 1004; x += 13) for (const z of [511, 527]) this.obj('rwlight', x, z, 0, r.chance(.7) ? 0 : 1); this.fill(884, 486, 956, 512, C); this.fill(957, 484, 1000, 512, C); for (const x of [893, 915, 940, 968, 990]) m(x, 487, .2, 24, 1); for (let x = 886; x < 998; x += 12) m(x, 488.2, Math.min(12, 999 - x), .2, 1);
    // อาคาร
    const t = this.fixed('terminal', 884, 470, 0, 2, C); this.name(t.x + 19, t.z + 18, 'สนามบินดงร้าง', 'airfield'); this.mark(this.hush(this.put('hangar', 934, 466, 0, 1, C), 'โรงเก็บเครื่องบิน'), 'hangar'); this.put('airshop', 962, 474, 0, 1, C); this.mark(this.put('firest', 984, 474, 0, 1, C), 'firest'); this.mark(this.put('ctower', 866, 473, 0, 1, C), 'ctower', 'หอบังคับการบิน'); this.put('fueldep', 988, 452, 0, 1, C); this.put('store', 840, 452, 0, 1, C); this.put('store', 820, 536, 2, 1, C); this.put('weigh', 806, 491, 0, 1, C);
    this.set('fueltank', [[975, 452], [978, 452], [981, 452]]); this.set('sandbag', [[974, 457], [977, 457], [980, 457]]); this.set('barrel', [[985, 452], [985, 453], [985, 455]]);
    // ลานจอดรถหน้าอาคารผู้โดยสาร
    this.fill(844, 476, 864, G, C); this.fill(874, 474, 882, G + 4, C); for (let k = 0; k < 6; k++) m(846 + k * 3, 478, .14, 5); this.veh(1, 850.5, 480.6, 0); this.veh(0, 859.5, 480.6, 0); this.set('wreck', [[846, 479], [855, 479, 2]]); this.set('bagtrolley', [[880, 478], [881, 483, 1], [890, 488], [899, 489, 1]]); this.lampAt(865, 488, 3, 1.1, 0); this.lampAt(845, 494, 0); this.lampAt(882, 494, 1, -1.1, 0); this.set('flag', [[878, 472]]); this.set('bench', [[870, 484], [866, 484]]); this.set('tuktuk', [[869, 491, 1]]);
    // เครื่องบิน
    this.obj('plane', 924, 493, r.pick([0, 2])); this.obj('planex', 984 + this.j(3), 514, 1); this.litter(976, 510, 1002, 530, 9, ['trash', 'boxes', 'barrel', 'cone'], 'avia'); this.set('windsock', [[1002, 506], [814, 531]]); this.set('cone', [[920, 492], [934, 492], [920, 501], [934, 501], [902, 505]]); this.set('gen', [[935, 495]]);
    // ด่านทหารช่วงวันแรก ๆ
    this.set('jersey', [[812, G, 1], [816, G + 2, 1], [820, G, 1]]); this.set('sandbag', [[812, G - 3], [814, G - 3], [812, G + 6], [814, G + 6], [816, G + 6], [824, G - 3, 1]]); this.set('tent', [[812, G + 9, 0], [816, G + 9, 0], [820, G + 9, 0]].map(q => q as [number, number, number])); this.obj('army6', 826, G + 7, 1); this.set('crate', [[824, G + 11], [825, G + 11], [827, G + 11]], 'army'); this.obj('booth', 810, G - 2, 1); this.obj('mast', 836, G + 10);
    this.litter(X0 + 2, 530, X1 - 2, Z1 - 1, 20, ['bush', 'bush', 'fern', 'trash', 'barrel', 'cone', 'crate']); this.litter(X0 + 2, Z0 + 1, 880, 470, 14, ['bush', 'bush', 'fern', 'trash']); this.set('box20', [[852, 536, 1], [868, 540, 1]]); for (let z = Z0; z < Z1; z++) this.occ.fill(1, idx(X0, z), idx(X1, z));
  }

  // ───── ทุ่งด้านตะวันออก: สถานีไฟฟ้า สวน อ่างเก็บน้ำ ค่ายลูกเสือ ─────
  private farms(): void {
    const { R2, L: { av }, r } = this, D = FL.dirt, N = 442; this.road(false, N, 3, av + 8, 1008, D); this.road(false, R2, 3, av + 8, 1008, D);
    { this.plot(804, 386, 832, 414, FL.gravel, E.mesh, 0, 816, 3); this.fill(816, 414, 819, N, D, 1); this.mark(this.hush(this.put('swhouse', 819, 389, 0, 1, FL.concrete), 'สถานีไฟฟ้าย่อย'), 'substation'); this.set('xformer', [[808, 391], [808, 396], [808, 401], [813, 391], [813, 396]]); this.set('pylon', [[806, 407], [827, 407], [844, 384], [904, 384], [964, 384]]); this.lampAt(815, 412, 0); }
    { const f = this.F(0, N, 838, 892), y = ['mango', 'papayat', 'jar', 'bush', 'plant', 'cart']; const q = this.lot(f, 840, 'farmd', 7, 3, 5, FL.grass, E.lowfence); if (q) { this.name(866, 430, 'สวนผู้ใหญ่ดำ', 'estate'); this.yard(...q.lot, 9, y); } const b = this.lot(f, 858, 'barn', 6, 2, 3, D, 0); if (b) this.yard(...b.lot, 6, FARMY); const p = this.lot(f, 872, 'packing', 6, 2, 3, D, 0); if (p) { this.call(p.b, 'โรงคัดผลไม้', 0x3a7a2f); this.yard(...p.lot, 7, ['crate', 'crate', 'cart', 'trash']); this.veh(0, p.lot[0] + 3, p.lot[3] - 3, 0); } }
    this.rows(838, 386, 892, 418, 5, 'limet', .12); this.rows(898, 386, 950, 438, 5, 'mango', .1); this.rows(956, 386, 1006, 438, 5, r.pick(['coconut', 'banana']), .12);
    // อ่างเก็บน้ำ
    { const cx = 880 + this.j(4), cz = 608; this.fill(cx - 2, R2 + 3, cx + 1, cz - 17, D, 1); this.mark(this.put('pumphs', cx + 3, R2 + 5, 1, 1, FL.concrete), 'pump', 'โรงสูบน้ำ'); this.pond(cx, cz, 33, 19); this.fill(cx - 2, cz - 19, cx + 1, cz - 8, FL.wood, 1); for (let z = cz - 19; z < cz - 8; z++) for (const x of [cx - 2, cx + 1]) if (this.W.floor[idx(x === cx + 1 ? x : x - 1, z)] === FL.water) this.W.setEdge(idx(x, z) * 2 + 1, E.rail, 0); this.name(cx, cz - 6, 'อ่างเก็บน้ำทุ่งใหม่', 'reservoir'); this.set('pumpset', [[cx + 4, R2 + 13], [cx + 7, R2 + 13]]); this.set('bench', [[cx - 6, R2 + 9]]); this.lampAt(cx - 3, R2 + 6, 3, 1.1, 0); this.obj('hulk', cx - 9, R2 + 11, 1); }
    // ค่ายลูกเสือ
    { const x = 932, z = R2 + 5; this.plot(x, z, 1006, 637, FL.grass); this.put('scouthall', x + 6, z + 5, 2, 1, D); this.name(x + 30, z + 24, 'ค่ายลูกเสือทุ่งใหม่', 'scout'); this.put('hut', x + 60, z + 6, 2, 1, D); this.obj('flag', x + 30, z + 8); const cx = x + 38, cz = z + 30; for (let q = cz - 8; q < cz + 9; q++) for (let p = cx - 10; p < cx + 11; p++) if (((p - cx) / 10) ** 2 + ((q - cz) / 8) ** 2 < 1) this.W.floor[idx(p, q)] = D;
      this.set('campfire', [[cx, cz]]); this.set('log', [[cx - 1, cz - 3, 0], [cx - 1, cz + 3, 0], [cx - 4, cz - 1, 1], [cx + 4, cz - 1, 1]]); this.set('tent', [[cx - 12, cz - 10, 0], [cx - 5, cz - 13, 0], [cx + 3, cz - 13, 0], [cx + 11, cz - 10, 0], [cx - 13, cz + 5, 2], [cx - 5, cz + 10, 2], [cx + 4, cz + 10, 2], [cx + 12, cz + 5, 2]]); this.obj('tower', 1000, 631); this.obj('well', x + 24, z + 14); this.set('table2', [[x + 24, z + 20], [x + 24, z + 23]]); this.set('bench', [[x + 24, z + 19], [x + 24, z + 24]]); this.yard(x + 1, z + 1, 1005, 636, 46, ['raintree', 'teak', 'teak', 'bush', 'fern', 'bamboo', 'mango', 'stump']); this.board(x + 28, R2 + 4, 2, ['ค่ายลูกเสือทุ่งใหม่'], 2); }
    this.rows(806, R2 + 7, 838, 636, 4, 'papayat', .12); this.rows(806, 559, 1006, 570, 5, 'coconut', .3);
  }
  /** ป้ายบอกทางริมถนนใหญ่ (ขับชิดซ้าย ป้ายอยู่ข้างซ้ายของรถ) */
  private signs(): void {
    const { R1, R2 } = this, up = (z: number, t: string[]): void => this.board(755, z, 0, t), dn = (z: number, t: string[]): void => this.board(767, z, 2, t);
    const L = '←', R = '→'; up(R1 + 6, ['บ้านหนองปรือ', L]); dn(R1 - 3, ['บ้านหนองปรือ', R]); up(503, ['สนามบินดงร้าง', R]); dn(494, ['สนามบินดงร้าง', L]); up(R2 + 7, ['บ้านทุ่งใหม่', L]); dn(R2 - 3, ['บ้านทุ่งใหม่', R]); up(R2 + 11, ['อ่างเก็บน้ำ', R]); dn(R2 - 7, ['อ่างเก็บน้ำ', L]);
  }

  // ───── ทุ่งนาและต้นไม้ ─────
  private paddies(): void {
    const { r } = this; for (const [x0, z0, x1, z1, n] of [[514, 382, 652, 630, 220], [666, 382, 690, 630, 20], [804, 416, 836, 438, 6]] as [number, number, number, number, number][]) for (let k = 0; k < n; k++) { const a = r.int(x0, x1), b = r.int(z0, z1), w = r.int(9, 18), d = r.int(8, 15); if (!this.free(a, b, a + w, b + d) || a + w > x1 + 8) continue; this.fill(a, b, a + w, b + d, FL.dirt, 1); if (r.chance(.86)) { this.fill(a + 1, b + 1, a + w - 1, b + d - 1, FL.paddy, 1); if (r.chance(.4)) this.obj('scare', a + (w >> 1), b + (d >> 1), r.int(0, 3)); } else this.rows(a + 1, b + 1, a + w - 1, b + d - 1, 3, r.pick(['banana', 'papayat'])); if (r.chance(.3) && this.empty(a + w, b + d - 2, a + w + 2, b + d)) this.obj('hay', a + w, b + d - 2); }
  }
  private wild(): void {
    const { r, W } = this, OPEN = ['bush', 'bush', 'mango', 'coconut', 'banana', 'raintree', 'bamboo', 'fern'], EDGE = ['raintree', 'bamboo', 'mango', 'bush', 'coconut'];
    for (let k = 0; k < 9000; k++) { const x = r.int(512, MAP - 4), z = r.int(380, 639), i = idx(x, z); if (this.occ[i] || W.at[i] || W.kN[i] || W.kW[i] || !r.chance(x > MAP - 16 ? .4 : .17)) continue; this.obj(r.pick(x > MAP - 16 ? EDGE : OPEN), x, z, r.int(0, 3)); }
    // บนเขา: ไผ่กับพุ่มไม้ตามซอกหิน ชายเขาด้านตะวันตกเป็นป่าโปร่ง
    const HILL = ['bamboo', 'bamboo', 'bush', 'bush', 'fern', 'fern', 'raintree', 'teak', 'stump']; for (let k = 0; k < 5200; k++) { const x = r.int(512, MAP - 4), z = r.int(2, 87), i = idx(x, z), way = this.pass[z * MAP + x]; if (this.occ[i] || W.at[i] || W.kN[i] || W.kW[i] || W.floor[i] === FL.asphalt || W.floor[i] === FL.gravel || way && W.floor[i] === FL.rock || !r.chance(way ? .07 : .3)) continue; const id = r.pick(way ? ['fern', 'bush', 'stump'] : HILL); if ((id === 'teak' || id === 'raintree') && this.near(x, z)) continue; this.obj(id, x, z, r.int(0, 3)); }
  }
  /** เสาไฟฟ้า ไฟถนน และซากรถริมถนนใหญ่ */
  private verge(): void {
    const { r, W, L: { av } } = this; for (let z = 384, n = 0; z < 638; z += 13, n++) { const p = [z, z + 2, z - 2, z + 4].find(q => !this.bad(av + 8, q) && this.clear(1, q, q + 1)), q = [z + 6, z + 8, z + 4, z + 11].find(q => !this.bad(av - 1, q) && this.clear(0, q, q + 1)); if (p) this.obj('pole', av + 8, p, 1, n); if (n % 2 === 0 && q) this.lampAt(av - 1, q, 3, 1.1, 0); }
    for (let k = 0; k < 16; k++) { const z = r.int(384, 630), x = av + (r.chance(.5) ? 0 : 6); let ok = this.clear(x > av ? 1 : 0, z - 1, z + 6); for (let q = z - 1; q < z + 5; q++) for (let p = x - 1; p < x + 3; p++) if (W.at[idx(p, q)] || W.kN[idx(p, q)] || W.kW[idx(p, q)]) ok = false; if (ok && k < 9) this.obj(r.chance(.15) ? 'tuktuk' : 'wreck', x, z, r.chance(.5) ? 0 : 2); else if (ok) this.obj(r.pick(['cone', 'trash', 'boxes']), x, z); }
  }

  // ───── เขาหิน ─────
  /** ช่องทางเดินและลานบนเขา 1 = ห้ามมีผาหิน */
  private pass = new Uint8Array(MAP * 88);
  private disc(cx: number, cz: number, rx: number, rz: number, f: number): void {
    const { W, seed } = this; for (let z = Math.floor(cz - rz - 1); z <= cz + rz + 1; z++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      if (z >= 88 || !inHills(x, z) || ((x + .5 - cx) / rx) ** 2 + ((z + .5 - cz) / rz) ** 2 + (hash01((x >> 1) * 7349 ^ (z >> 1) * 9151 ^ seed) - .5) * .5 > 1) continue; this.pass[z * MAP + x] = 1; const i = idx(x, z); if (!this.occ[i] && !W.bld[i]) W.floor[i] = f;
    }
  }
  /** ทางเดินคดเคี้ยวผ่านจุดต่าง ๆ กว้างราวสองเท่าของ w */
  private trail(w: number, f: number, ...p: [number, number][]): void { for (let k = 0; k + 1 < p.length; k++) { const [x0, z0] = p[k], [x1, z1] = p[k + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)); for (let i = 0; i <= n; i++) this.disc(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, w, w, f); } }
  private room(x0: number, z0: number, x1: number, z1: number, f: number): void { this.fill(x0, z0, x1, z1, f); for (let z = z0; z < z1; z++) this.pass.fill(1, z * MAP + x0, z * MAP + x1); }

  /** ทางเดินเจ็ดสายกับลานลับ */
  private CX = 0; private CZ = 0;
  private trails(): void {
    const D = FL.dirt, j = (n = 2): number => this.j(n), cx = this.CX = 684 + j(3), cz = this.CZ = 17 + j(2), a = cz + 16, b = cz + 7;
    this.trail(3, D, [757, 47], [742 + j(), 45 + j()], [729 + j(), 37 + j()], [cx + 31, a]); this.trail(2.6, D, [cx - 1, b], [668 + j(), 34 + j()], [648 + j(), 22 + j()], [630 + j(), 31 + j()], [610, 20], [592 + j(), 34 + j()], [574 + j(), 52 + j()], [560, 68], [552, 86]);
    this.trail(2.4, D, [702 + j(), 87], [694 + j(), 72 + j()], [706 + j(), 58 + j()], [724 + j(), 52 + j()], [743, 46]); this.trail(2.4, D, [764, 42], [782 + j(), 27 + j()], [802 + j(), 17 + j()], [820 + j(), 24 + j()], [842, 21]);
    this.trail(2.6, D, [917, 45], [931 + j(), 54 + j()], [945 + j(), 47 + j()], [950, 38]); this.trail(2.4, D, [945, 47], [966 + j(), 58 + j()], [984 + j(), 47 + j()], [998 + j(), 64 + j()], [994, 87]); this.trail(2.4, D, [861, 78], [856 + j(), 87]); this.trail(2.2, D, [648, 22], [642 + j(), 40 + j()], [646, 54], [645, 65], [637, 66]); this.trail(2.2, D, [812 + j(), 52], [804 + j(), 66], [806 + j(), 74]); this.trail(2.2, D, [966, 58], [974 + j(), 74]);
    // ลานลับปลายทางตัน มีของรอคนที่เดินมาถึง
    for (const [x, z, k] of [[806, 75, 0], [974, 75, 1], [592, 36, 2], [668, 36, 3], [802, 16, 4]]) { this.disc(x, z, 6, 5, D); if (k === 0) { this.set('tent', [[x - 3, z - 2, 0]]); this.set('campfire', [[x + 1, z + 1]]); this.set('log', [[x, z - 2, 0]]); this.set('crate', [[x + 3, z - 1]], 'smug'); } else if (k === 1) { this.set('box20', [[x - 2, z - 4, 1]], 'cargo'); this.set('barrel', [[x + 3, z], [x + 3, z + 1]]); } else if (k === 2) { this.set('log', [[x - 2, z, 0]]); this.set('campfire', [[x, z + 2]]); this.set('crate', [[x + 2, z - 1]], 'camp'); } else if (k === 3) { this.set('bench', [[x - 1, z - 2]]); this.set('stump', [[x + 2, z + 1]]); } else { this.set('tent', [[x, z - 3, 0]]); this.set('boxes', [[x - 2, z - 1]], 'camp'); this.set('stump', [[x - 2, z + 1]]); } }
  }

  /** เหมืองหิน: ถนนลูกรัง ลานชั่ง บ่อหินสามชั้น เครื่องโม่ และที่พักคนงาน */
  private quarry(): void {
    const { W, L: { av }, r, seed } = this, G = FL.gravel, K = FL.rock, X = 838;
    this.room(752, 40, 770, 50, G); this.room(av + 7, 45, X + 6, 52, G); this.room(X, 11, X + 80, 81, G); for (let z = 11; z < 54; z++) for (let x = X; x < X + 80; x++) if (hash01((x >> 2) * 3571 ^ (z >> 2) * 8111 ^ seed) < .5) W.floor[idx(x, z)] = K;
    // หน้าหินสามชั้น ชั้นนอกสูงสุด เว้นช่องให้เดินขึ้นไปแต่ละชั้น
    const face = (x: number, z: number, a: number, h: number): void => { this.obj('face', x, z, a, 3 * r.int(0, 9) + h); }, g1 = 862 + this.j(4), g2 = 892 + this.j(4), g3 = 874 + this.j(5);
    for (let x = X; x < X + 80; x += 4) face(x, 9, 0, 2); for (let z = 11; z < 41; z += 4) face(X + 78, z, 1, 2); for (let x = X + 4; x < X + 72; x += 4) if (!(x + 4 > g1 && x < g1 + 3) && !(x + 4 > g2 && x < g2 + 3)) face(x, 17, 0, 1); for (let z = 19; z < 39; z += 4) face(X + 72, z, 1, 1); for (let x = X + 12; x < X + 64; x += 4) if (!(x + 4 > g3 && x < g3 + 3)) face(x, 24, 0, 0); for (let z = 26; z < 41; z += 4) face(X + 64, z, 1, 0);
    // เครื่องจักร
    this.mark(this.put('crushhs', X + 13, 30, 0, 1, G), 'quarry', 'เหมืองหินเขาผา'); this.obj('crusher', X + 28, 32, 0); this.set('convey', [[X + 32, 34, 1], [X + 39, 34, 1]]); this.set('stoneheap', [[X + 47, 33], [X + 50, 35], [X + 47, 37], [X + 24, 40], [X + 56, 29], [X + 57, 48], [X + 8, 28], [X + 6, 32], [X + 62, 44], [X + 34, 13], [X + 66, 13]]);
    this.set('digger', [[X + 54, 38, 1], [X + 20, 20, 1], [X + 68, 30, 0]]); this.set('dumper', [[X + 34, 43, 1], [X + 12, 40, 3], [X + 44, 20, 1], [X + 46, 50, 1]]); this.set('tnt', [[X + 38, 14], [X + 39, 14], [X + 74, 24]]); this.set('barrel', [[X + 27, 30], [X + 27, 31], [X + 66, 42]]); this.set('tires', [[X + 10, 44], [X + 11, 44]]); this.set('gen', [[X + 24, 32]]); this.set('cone', [[X + 6, 46], [X + 6, 51], [X + 20, 46]]);
    // ที่ทำงานและที่พัก
    const C = FL.concrete; this.put('weigh', X + 2, 40, 0, 1, C); this.fill(X + 1, 47, X + 9, 50, FL.cement); this.mark(this.put('qoffice', X + 2, 56, 2, 1, C), 'quarryoff', 'สำนักงานเหมืองหิน'); this.hush(this.put('workshop', X + 18, 56, 2, 1, C), 'โรงซ่อมเครื่องจักร'); this.put('store', X + 32, 56, 2, 1, C); this.put('qdorm', X + 46, 57, 2, 1); this.put('qdorm', X + 46, 68, 2, 1); this.hush(this.put('eatery', X + 28, 68, 2, 1, C), 'โรงอาหารคนงาน');
    this.set('fueltank', [[X + 65, 56], [X + 68, 56]]); this.set('gen', [[X + 65, 62], [X + 67, 62]]); this.set('watertank', [[X + 42, 66], [X + 43, 66], [X + 64, 70]]); this.set('table2', [[X + 48, 64], [X + 52, 64]]); this.set('bench', [[X + 48, 65], [X + 52, 65], [X + 30, 65]]); this.set('trash', [[X + 41, 70], [X + 63, 66]]); this.set('lumber', [[X + 4, 66], [X + 4, 68]]); this.set('pipe', [[X + 8, 66, 1]]); this.set('box20', [[X + 12, 70], [X + 16, 70]]);
    this.veh(0, X + 24.5, 53.5, Math.PI / 2); this.veh(0, X + 60, 53.5, Math.PI / 2); for (const [x, z] of [[X + 16, 53], [X + 42, 53], [X + 62, 54], [X + 26, 64]]) this.lampAt(x, z, 2, 0, -1.1); this.lampAt(790, 44, 0); this.lampAt(818, 44, 0); this.litter(X + 2, 64, X + 76, 80, 14, ['trash', 'barrel', 'crate', 'boxes', 'tires', 'stump'], 'tools'); this.litter(X + 2, 27, X + 60, 52, 12, ['rock', 'rock', 'cone', 'barrel']);
    // คลังวัตถุระเบิด: แยกไว้ในซอกผาทางตะวันออก
    this.disc(950, 28, 14, 12, G); this.disc(950, 36, 6, 6, G); const b = this.put('blasthut', 946, 22, 0, 1, C); this.name(b.x + 4.5, b.z + 3, 'คลังวัตถุระเบิด', 'blast'); this.fence(941, 18, 960, 32, E.mesh, { side: 0, at: 949, w: 3 }); for (let x = 949; x < 952; x++) W.sN[idx(x, 32)] = ES.open; this.set('sandbag', [[944, 34, 0], [955, 34, 0], [946, 34, 0]]); this.set('tnt', [[943, 24], [943, 25]]); this.obj('booth', 956, 33, 0); this.obj('barrel', 957, 24); this.board(947, 36, 0, ['ห้ามผ่าน'], 3);
  }

  /** ถ้ำใหญ่ทะลุสองทาง กับโพรงเล็กที่มีคนเคยอยู่ */
  private caves(): void {
    const { CX: x, CZ: z } = this, b = this.fixed('cave', x, z, 0, 0); b.color = 0x7a766c; for (let q = z; q < z + b.d; q++) this.pass.fill(1, q * MAP + x, q * MAP + x + b.w); this.name(x + b.w / 2, z + b.d / 2, 'ถ้ำค้างคาว', 'cave'); this.board(x + 33, z + 12, 0, ['ถ้ำค้างคาว']); this.board(x - 5, z + 4, 0, ['ถ้ำค้างคาว']);
    const c = this.fixed('cavelet', 632, 54, 0, 0); for (let q = c.z; q < c.z + c.d + 5; q++) this.pass.fill(1, q * MAP + c.x, q * MAP + c.x + c.w); this.name(c.x + 4, c.z + 4, 'โพรงคนหลบ', 'cavelet');
  }

  /** ใกล้ปากถ้ำหรือโพรง ไม่ให้มีไม้ใหญ่บังตอนมองเข้าไปข้างใน */
  private near(x: number, z: number): boolean { return x > this.CX - 7 && x < this.CX + 37 && z > this.CZ - 7 && z < this.CZ + 31 || x > 626 && x < 648 && z > 48 && z < 70; }

  /** หน่วยพิทักษ์เขา ลานปิกนิก และศาลาชมวิว */
  private posts(): void {
    const { L: { av } } = this, D = FL.dirt; this.room(av + 9, 55, av + 32, 77, D); this.mark(this.call(this.put('ranger', av + 18, 59, 1), 'หน่วยพิทักษ์เขาหิน', 0x3f5a2c), 'hillpost'); this.obj('tower', av + 28, 57); this.obj('flag', av + 13, 65); this.set('bench', [[av + 11, 72], [av + 14, 72]]); this.set('log', [[av + 26, 74]]); this.obj('watertank', av + 26, 62); this.veh(0, av + 13.5, 58.6, 0); this.lampAt(av + 10, 68, 3, 1.1, 0);
    this.disc(738, 66, 14, 10, D); this.trail(2.6, D, [748, 66], [756, 66]); for (const [x, z] of [[728, 62], [734, 60], [741, 61], [731, 70], [740, 71]]) { this.obj('table2', x, z); this.obj('bench', x, z - 1); this.obj('bench', x, z + 1); } this.set('trash', [[745, 63], [727, 67]]); this.set('cart', [[746, 69, 1]]); this.set('campfire', [[736, 66]]); this.set('raintree', [[737, 64], [729, 65], [744, 73]]); this.name(738, 66, 'ลานปิกนิกตีนเขา', 'picnic');
    this.disc(610, 17, 10, 8, D); this.mark(this.hush(this.put('salab', 606, 12, 0, 1, FL.concrete), 'ศาลาชมวิว'), 'lookout'); this.set('bench', [[604, 21], [613, 20]]); this.obj('crate', 614, 13, 0, undefined, 'camp');
    this.board(752, 43, 0, ['ถ้ำค้างคาว', '←']); this.board(756, 43, 0, ['เหมืองหินเขาผา', '→']); this.set('jersey', [[756, 46], [759, 46], [762, 46]]); this.obj('wreck', 767, 41, 0);
  }

  /** ผาหินเรียงชิดกันเต็มภูเขา ด้านที่บังทางเดินจากกล้องใช้ก้อนเตี้ย */
  private massif(): void {
    const { r, W, seed, pass, occ } = this, X0 = 548, X1 = 1020, N = X1 - X0, ok = new Uint8Array(N * 88);
    for (let z = 2; z < 85; z++) for (let x = X0; x < X1; x++) { const i = idx(x, z); if (pass[z * MAP + x] || occ[i] || W.at[i] || W.bld[i]) continue; const n = hash01((x >> 3) * 4871 ^ (z >> 3) * 6133 ^ seed) * 8 + hash01((x >> 1) * 977 ^ (z >> 1) * 3301 ^ seed) * 3; if (x > 554 + n * 1.5 && x < 1016 - n && z < 86 - n * .7) { ok[z * N + x - X0] = 1; W.floor[i] = hash01(x * 5147 ^ z * 8513 ^ seed) < .9 ? FL.rock : FL.dirt; } }
    const near = (x: number, z: number, w: number, d: number, m: number): boolean => { for (let q = Math.max(0, z - m); q < z + d; q++) for (let p = x - m; p < x + w; p++) if (pass[q * MAP + p]) return true; return false; };
    for (const [id, w, d, step, miss, a] of [['crag8', 8, 8, 2, .3, 0], ['crag84', 8, 4, 2, .35, 0], ['crag84', 4, 8, 2, .35, 1], ['crag4', 4, 4, 1, .1, 0], ['crag2', 2, 2, 1, .2, 0]] as [string, number, number, number, number, number][])
      for (let z = 2; z + d <= 85; z += step) for (let x = 0; x + w <= N; x += step) {
        let fit = true; for (let q = z; q < z + d && fit; q++) for (let p = x; p < x + w; p++) if (!ok[q * N + p]) { fit = false; break; } if (!fit || r.chance(miss)) continue; const X = x + X0, h = near(X, z, w, d, 3) ? 0 : near(X, z, w, d, 7) ? 1 : 2;
        if (this.obj(id, X, z, a ? r.pick([1, 3]) : w === d ? r.int(0, 3) : r.pick([0, 2]), 3 * r.int(0, 9) + h) < 0) continue; for (let q = z; q < z + d; q++) { ok.fill(0, q * N + x, q * N + x + w); occ.fill(1, idx(X, q), idx(X + w, q)); }
      }
  }
}
