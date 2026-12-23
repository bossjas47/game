/** ชายทะเลและเกาะ (x < 512: z 512 ลงไป, x ≥ 512: z 640 ลงไป) ต้องให้ผลเหมือนกันทุกเครื่อง: ห้ามใช้ Math.random เวลา หรือตรีโกณ
 *  ตะวันตกไปตะวันออก: บ้านนาเกลือ นาเกลือ บ่อกุ้ง ป่าชายเลน บ้านปากน้ำ หาด รีสอร์ต โรงงานปลากระป๋อง สวนมะพร้าว แล้วค่อยลงเกาะ */
import { COAST } from './coastdata';
import { E, ES, FL, MAP, OLD } from './const';
import { OBJS, footprint } from './defs';
import { rect, type Front } from './gen';
import { Ground } from './ground';
import { hash01 } from './rng';
import type { Layout } from './lands';
import { idx, inMap, type Building, type World } from './world';

/** เลขวัตถุของผืนนี้เริ่มที่นี่ ต้นไม้ตามธรรมชาติเริ่มที่ WILD จะได้ไม่เลื่อนเมื่อเนื้อหาเปลี่ยน */
const FIRST = 50000, WILD = FIRST + 15000, LAST = 69990;
/** ของในสนามบ้านแต่ละแบบ */
const SEAYARD = ['netpile', 'buoys', 'crabpots', 'jar', 'jar', 'coconut', 'coconut', 'fishbox', 'bush', 'trash', 'squidrack', 'crate'], FARMYARD = ['mango', 'banana', 'coconut', 'bush', 'bush', 'jar', 'jar', 'bike', 'trash', 'bamboo', 'hay', 'plant'];
interface Row { /** สุ่มแบบบ้านจากรายการนี้ */ k: string[]; /** กี่หลังต่อหนึ่งแนว */ n: number; yard: string[]; m?: number; /** ระยะหน้าบ้าน */ fm?: [number, number]; gap?: [number, number]; floor?: number[]; fence?: number[]; cars?: number }

export class Coast extends Ground {
  private v0 = 0;
  constructor(W: World, private L: Layout, seed: number, occ: Uint8Array) { super(W, MAP, seed, 0x2c0a57e7, FIRST, occ); this.gw = 3; }
  run(): void {
    this.v0 = this.W.vehs.length; const b0 = this.W.buildings.length, p0 = this.W.places.length; this.hold(); this.arch(); this.street();
    this.salt(); this.shrimp(); this.farms(); this.bank(); this.mangroves();
    this.fishers(); this.resort(); this.beach(); this.roadside(); this.cannery(); this.palms();
    this.isleFish(); this.isleLight(); this.isleWild();
    this.steps(b0); this.stray(); this.tidy(this.v0); this.nid = Math.max(this.nid, WILD); this.green(); this.order(p0);
  }
  /** เขตเล็กขึ้นป้ายก่อนเขตใหญ่ ยืนในลานโรงงานจึงไม่บอกว่าอยู่ที่หาด */
  private order(p0: number): void { const l = this.W.places, size = (k: string): number => { const a = COAST.areas?.[k]; return a ? a[0] * a[1] : 1e6; }; l.push(...l.splice(p0).sort((a, b) => size(a.k) - size(b.k))); }
  /** รถทั้งผืนไม่เกิน 22 คัน เลขรถมีไบต์เดียวใช้ร่วมกันทั้งแผนที่ */
  protected override veh(k: number, x: number, z: number, a = 0): void { if (this.W.vehs.length - this.v0 < 22) super.veh(k, x, z, a); }
  /** ฝั่งแม่น้ำ: คอลัมน์แรกที่เป็นน้ำ และคอลัมน์แรกที่พ้นน้ำ */
  private a(z: number): number { return this.W.river.a[z]; }
  private b(z: number): number { return this.W.river.a[z] + this.W.river.w[z]; }
  /** แถวแรกของทะเลที่เหนือสุดและใต้สุดในช่วงนี้ */
  private top(x0: number, x1: number): number { let s = MAP; for (let x = x0; x < x1; x++) s = Math.min(s, this.L.shore[x]); return s; }
  private low(x0: number, x1: number): number { let s = 0; for (let x = x0; x < x1; x++) s = Math.max(s, this.L.shore[x]); return s; }
  /** จองแนวถนนท่าเรือไว้แม้ยังไม่เปิดเขต ผังจะได้ไม่ขยับตอนเปิด */
  private hold(): void { const { v4, cr } = this.L; for (let z = OLD; z < cr; z++) this.occ.fill(1, idx(v4 - 1, z), idx(v4 + 6, z)); }
  /** สะพานเลียบทะเลโค้งขึ้นกลางแม่น้ำให้เรือลอด ราวเดิมถอดออกเพราะวาดตามแนวโค้งแทน น้ำสองข้างกันตกอยู่แล้ว */
  private arch(): void {
    const { W, L: { cr } } = this; let a = MAP, b = 0; for (let z = cr; z < cr + 5; z++) { a = Math.min(a, this.a(z) - 2); b = Math.max(b, this.b(z) + 2); }
    for (let x = a; x < b; x++) for (const z of [cr, cr + 5]) W.setEdge(idx(x, z) * 2, E.none, 0); W.arch = { x0: a + 1, x1: b - 1, z0: cr, z1: cr + 5 };
  }
  private take(x0: number, z0: number, x1: number, z1: number): void { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (this.has(x, z)) this.occ[idx(x, z)] = 1; }
  /** ของวางเกลื่อนในลานนี้ ไม่ให้ตกเข้าไปในอาคาร */
  private loose(k: string[], n: number, x0: number, z0: number, x1: number, z1: number, loot?: string): void { const { r, W } = this; for (let i = 0; i < n; i++) { const x = r.int(x0, x1), z = r.int(z0, z1), id = r.pick(k), t = r.int(0, 1); if (this.has(x, z) && !W.bld[idx(x, z)] && !W.at[idx(x, z)]) this.obj(id, x, z, t, undefined, loot); } }
  /** หน้าประตูทุกหลังต้องเดินเข้าได้: ยกของกลางแจ้งที่ขวางสองช่องแรกออก */
  private steps(b0: number): void {
    const { W } = this, out = (x: number, z: number): boolean => this.has(x, z) && !W.bld[idx(x, z)], open = (k: number): boolean => k === E.door || k === E.opening || k === E.shutter || k === E.gate || k === E.glass || k === E.pdoor;
    const free = (x: number, z: number, dx: number, dz: number): void => { for (let q = 0; q < 2; q++) { const a = x + dx * q, b = z + dz * q; if (!out(a, b)) return; for (const id of [...W.at[idx(a, b)] ?? []]) { const o = W.objs.get(id); if (o && OBJS[o.t].solid) W.removeObj(id); } } };
    for (const b of W.buildings.slice(b0)) {
      for (let x = b.x; x < b.x + b.w; x++) { if (open(W.kN[idx(x, b.z)])) free(x, b.z - 1, 0, -1); if (open(W.kN[idx(x, b.z + b.d)])) free(x, b.z + b.d, 0, 1); }
      for (let z = b.z; z < b.z + b.d; z++) { if (open(W.kW[idx(b.x, z)])) free(b.x - 1, z, -1, 0); if (open(W.kW[idx(b.x + b.w, z)])) free(b.x + b.w, z, 1, 0); }
    }
  }
  /** ของกลางแจ้งที่ค้นได้แต่ถูกรั้วหรือของอื่นล้อมจนเดินไปไม่ถึง ยกออก: ไล่ช่องที่เดินถึงกันจากข้างของ ถ้ากว้างเกิน 500 ช่องถือว่าออกถนนได้ */
  private stray(): void {
    const { W } = this, ok = new Uint8Array(MAP * MAP), pass = (e: number): boolean => { const k = W.getK(e); return k === E.none || k === E.door || k === E.gate || k === E.opening || k === E.shutter || k === E.glass || k === E.pdoor; }, free = (i: number): boolean => !W.block[i] && W.floor[i] !== FL.water;
    const far = (s: number): boolean => { if (ok[s]) return ok[s] < 3; const seen = [s]; let good = false; ok[s] = 3; for (let h = 0; h < seen.length && !good; h++) { const i = seen[h]; for (const [j, e] of [[i - 1, i * 2 + 1], [i + 1, (i + 1) * 2 + 1], [i - MAP, i * 2], [i + MAP, (i + MAP) * 2]]) { if (!inMap(j % MAP, (j / MAP) | 0) || ok[j] === 3 || !free(j) || !pass(e)) continue; if (ok[j] === 1) { good = true; break; } ok[j] = 3; seen.push(j); } if (seen.length > 500) good = true; } if (good) for (const i of seen) ok[i] = 1; return good; };
    for (const o of [...W.objs.values()]) { if (o.id < FIRST || o.id >= this.nid || !OBJS[o.t].cont || W.bld[idx(o.x, o.z)]) continue; const [a, b] = footprint(OBJS[o.t], o.r); let good = false; for (let z = o.z - 1; z <= o.z + b && !good; z++) for (let x = o.x - 1; x <= o.x + a; x++) if (this.has(x, z) && free(idx(x, z)) && W.reachObj(o, x + .5, z + .5) && far(idx(x, z))) { good = true; break; } if (!good) W.removeObj(o.id); }
  }
  /** ปูพื้นเฉพาะที่ยังว่าง */
  private lay(x0: number, z0: number, x1: number, z1: number, f: number, occ = 0): void { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { if (!this.has(x, z)) continue; const i = idx(x, z); if (this.occ[i] || this.W.bld[i]) continue; this.W.floor[i] = f; if (occ) this.occ[i] = 1; } }
  /** บ้านเรียงตามแนวถนน */
  private homes(fs: Front[], o: Row): Building[] {
    const { r } = this, out: Building[] = [], [g0, g1] = o.gap ?? [1, 5], [f0, f1] = o.fm ?? [3, 6]; let cars = o.cars ?? 0;
    for (const f of fs) for (let a = f.a0 + r.int(0, 3), n = 0; a < f.a1 - 6 && n < o.n;) {
      const q = this.lot(f, a, r.pick(o.k), r.int(f0, f1), r.int(1, 3), r.int(1, 3), r.pick(o.floor ?? [FL.grass, FL.grass, FL.dirt]), r.pick(o.fence ?? [0, 0, E.lowfence, E.lowfence])); if (!q) { a += 2; continue; }
      n++; out.push(q.b); if (cars > 0 && r.chance(.45)) { cars--; const [x0, z0, x1, z1] = rect(f, a, a + 3, 0, 4); this.veh(r.pick([0, 3, 3, 1]), (x0 + x1) / 2, (z0 + z1) / 2, f.dir % 2 ? Math.PI / 2 : 0); }
      this.yard(...q.lot, r.int(o.m ?? 6, (o.m ?? 6) + 4), o.yard); if (r.chance(.3)) { const [x, z] = rect(f, a + q.w - 1, a + q.w, 0, 1); this.obj('spirit', x, z, f.dir); } a += q.w + r.int(g0, g1);
    }
    return out;
  }
  /** ลองวางหลังเดียวตามแนวนี้ เริ่มหาจาก a */
  private one(f: Front, kind: string, a: number, fm: number, sm: number, bm: number, floor: number, fence = 0, yard: string[] = [], n = 6): Building | null {
    for (const s of [2, -2]) for (let t = Math.max(f.a0, a); t < f.a1 - 4 && t >= f.a0; t += s) { const q = this.lot(f, t, kind, fm, sm, bm, floor, fence); if (q) { if (yard.length) this.yard(...q.lot, n, yard); return q.b; } } return null;
  }

  // ───── เสาไฟและป้ายของถนนเลียบทะเล ─────
  private street(): void {
    const { L: { cr, v4, av }, W } = this, y = cr - 1, wet = (x: number): boolean => x > this.a(cr) - 4 && x < this.b(cr) + 3, road = (x: number): boolean => (x > v4 - 3 && x < v4 + 7) || (x > av - 3 && x < av + 10);
    for (let x = 136, k = 0; x < 916; x += 13, k++) { if (wet(x)) continue; if (!road(x)) this.obj('pole', x, y, 0, k); if (x > 400 && k % 2 === 0 && !road(x + 5) && !wet(x + 5)) this.lampAt(x + 5, cr + 5, 2, 0, -1.1); }
    for (let z = 520, k = 0; z < cr - 6; z += 13, k++) { this.obj('pole', v4 + 5, z, 1, k); if (k % 2) this.lampAt(v4 - 1, z + 6, 3, 1.1, 0); }
    this.board(v4 + 7, cr - 3, 3, ['บ้านปากน้ำ', 'หาดดงทะเล'], 0); this.board(v4 - 3, OLD + 10, 0, ['ชายทะเลดงใต้'], 0); this.board(this.a(cr) - 8, cr - 3, 0, ['นาเกลือ  บ่อกุ้ง'], 0);
    // หัวถนนด้านตะวันตกปิดไว้ ต่อจากนี้เป็นคันนา
    this.obj('barrier', 131, cr + 1, 1); this.obj('cone', 132, cr + 3); void W;
  }

  // ───── นาเกลือ ─────
  private salt(): void {
    const { r, W } = this, X = 66, Z = 590, C = 22, R = 17, x1 = X + 7 * C, z1 = Z + 4 * R; this.fill(X - 2, Z - 2, x1, z1, FL.dirt, 1);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) {
      const x = X + i * C, z = Z + j * R, dry = hash01(i * 7349 ^ j * 9151 ^ this.seed) > .22; this.fill(x, z, x + 20, z + 15, dry ? FL.salt : FL.mud, 1);
      if (dry && r.chance(.6)) for (let b = 0; b < 2; b++) for (let a = 0; a < 4; a++) if (r.chance(.72)) this.obj('saltpile', x + 2 + a * 5, z + 3 + b * 7, r.int(0, 3)); if (!dry) for (let k = 0; k < 3; k++) this.obj('bush', x + r.int(0, 19), z + r.int(0, 14));
    }
    for (const [i, j] of [[1, 1], [4, 0], [5, 2], [2, 3]]) this.obj('windpump', X + i * C + 17, Z + j * R + 12, 0); this.name(X + 77, Z + 34, 'นาเกลือดงทะเล', 'saltpan'); this.obj('cart', X + 40, Z - 4, 0);
    // ยุ้งเกลือเรียงริมทางเข้าด้านตะวันออก
    this.fill(x1, Z - 6, x1 + 18, z1, FL.dirt, 1); for (const z of [Z - 4, Z + 14, Z + 32]) this.put('saltbarn', x1 + 3, z, 3); this.put('guardhut', x1 + 4, Z + 52, 3); this.loose(['sacks', 'sacks', 'crate', 'barrel', 'trash', 'jar', 'lumber'], 12, x1 + 1, Z - 5, x1 + 13, Z + 62, 'saltheap'); this.veh(0, x1 + 13.5, Z + 26, 0);
    for (let z = Z - 2; z < z1; z++) for (let x = X - 2; x < x1; x++) if (W.floor[idx(x, z)] === FL.dirt && r.chance(.012)) this.obj('bush', x, z);
  }
  // ───── บ่อกุ้ง ─────
  private shrimp(): void {
    const { r, L: { cr } } = this, X = 52, Z = 683, C = 31, R = 22, x1 = X + 6 * C, z1 = Z + 2 * R; this.fill(X - 3, Z - 10, x1, z1, FL.dirt, 1); this.fill(130, cr + 6, 150, Z - 9, FL.gravel, 1);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const x = X + i * C, z = Z + j * R; this.fill(x, z, x + 28, z + 19, FL.water, 1); for (const [a, b] of [[4, 4], [21, 5], [5, 13], [20, 12]]) if (r.chance(.7)) this.obj('paddle', x + a, z + b, r.int(0, 1)); if (r.chance(.6)) this.obj('pump', x + 28, z + 8, 3); }
    this.put('shrimpshed', 154, Z - 9, 1); this.put('shrimpshed', 100, Z - 9, 2); this.put('guardhut', 66, Z - 8, 0); this.put('guardhut', X + 4 * C - 1, Z - 8, 0); this.obj('gen', 98, Z - 7); this.veh(0, 142, Z - 6, 0); this.loose(['sacks', 'netpile', 'barrel', 'crate', 'trash', 'jar', 'fishbox'], 16, X, Z - 9, x1 - 4, Z - 3); this.name(X + 92, Z + 20, 'บ่อกุ้งริมทะเล', 'shrimp');
  }
  // ───── บ้านนาเกลือ และบ้านสวนริมน้ำ: สองหมู่บ้านบนถนนลูกรังเส้นเดียวกัน ─────
  private farms(): void {
    const { r, L: { cr }, W } = this, tx = 240 + this.j(2), rz = 552 + this.j(3), end = this.a(rz) - 6, G = FL.gravel; this.road(true, tx, 4, OLD + 2, cr - 1, G); this.road(false, rz, 4, 14, end, G);
    const N = (a0: number, a1: number): Front => this.F(0, rz, a0, a1), S = (a0: number, a1: number): Front => this.F(2, rz + 4, a0, a1), H = ['farma', 'farma', 'farmb', 'farmb', 'stilt', 'house1', 'shack'];
    // กลางบ้านนาเกลือ: ศาลา ร้านค้า อนามัยเล็ก
    const s = this.one(N(130, 200), 'salab', 158, 3, 2, 2, FL.concrete, 0, ['bench', 'plant']), c = this.one(S(120, 200), 'coop', 150, 5, 1, 2, FL.concrete, 0, ['crate', 'sacks', 'trash']); if (s) this.name(s.x + 3, s.z + 2, 'บ้านนาเกลือ', 'saltvil'); if (c) { this.call(c, 'ร้านค้าบ้านนาเกลือ', 0x2f6f3a); this.name(c.x + 5, c.z + 3, c.name, 'mart'); }
    this.homes([N(64, 156), S(64, 148), N(170, tx - 2), S(172, tx - 2)], { k: H, n: 3, yard: FARMYARD, cars: 2, gap: [2, 8] }); this.homes([N(16, 58), S(16, 58)], { k: ['farma', 'hut', 'barn'], n: 2, yard: FARMYARD, gap: [6, 12] });
    // บ้านสวนริมน้ำ
    const m = this.one(N(tx + 6, end), 'headman', tx + 40, 4, 2, 3, FL.grass, E.blockwall, ['mango', 'plant', 'bush', 'jar']); if (m) { this.call(m, 'บ้านสวนตาแดง', 0x5a4a2a); this.name(m.x + 6, m.z + 4, 'บ้านสวนริมน้ำ', 'rivervil'); }
    this.homes([N(tx + 6, end), S(tx + 6, end), this.F(1, tx + 5, rz + 28, cr - 20)], { k: H, n: 3, yard: FARMYARD, cars: 2, gap: [2, 8] }); this.homes([N(tx + 6, end)], { k: ['barn'], n: 1, yard: ['hay', 'hay', 'cart'], floor: [FL.dirt] });
    // ริมถนนเลียบทะเลฝั่งตะวันตก
    this.homes([this.F(0, cr - 1, tx + 8, 318)], { k: ['farma', 'farmb', 'stilt'], n: 3, yard: FARMYARD, gap: [3, 10] });
    // นาข้าวมีคันดิน
    const field = (x0: number, z0: number, x1: number, z1: number): void => { for (let z = z0; z + 14 <= z1; z += 16) for (let x = x0; x + 18 <= x1; x += 21) { if (!this.free(x, z, x + 19, z + 14)) continue; this.fill(x, z, x + 19, z + 14, FL.paddy, 1); if (r.chance(.25)) this.obj('scare', x + r.int(4, 14), z + r.int(3, 10), 0); if (r.chance(.3)) this.obj('hay', x + r.int(2, 15), z - 2); } };
    field(6, 572, 62, 660); field(6, 516, 64, 534); field(tx + 8, 572, 340, 646); field(120, 516, 232, 532); field(tx + 8, 516, 330, 532);
    this.rows(68, 516, 112, 530, 5, 'coconut'); this.rows(228, 574, tx - 3, 586, 4, 'banana'); for (let a = 30; a < end; a += 26) { this.lampAt(a, rz - 1, 0); this.obj('pole', a + 13, rz + 4, 0, a); } this.board(tx + 5, cr - 4, 3, ['บ้านนาเกลือ', 'บ้านสวนริมน้ำ'], 0); void W;
  }
  // ───── บ้านท่าดง: สองฝั่งถนนท่าเรือ ─────
  private bank(): void {
    const { r, L: { v4: v, cr } } = this, w = (a0: number, a1: number): Front => this.F(3, v - 1, a0, a1), e = (a0: number, a1: number): Front => this.F(1, v + 6, a0, a1), H = ['house1', 'house2', 'farmb', 'farma', 'stilt', 'fisher', 'shack'], z = 546 + this.j(4); this.fill(v + 5, z, 507, z + 3, FL.dirt, 1);
    const s = this.one(e(560, 640), 'salab', 580, 4, 2, 2, FL.concrete, 0, ['bench', 'plant', 'flag']); if (s) this.name(s.x + 2, s.z + 3, 'บ้านท่าดง', 'bankvil');
    const q = this.one(w(550, 640), 'workshop', 566, 5, 1, 3, FL.gravel, 0, ['tires', 'barrel', 'trash', 'bike']); if (q) { this.call(q, 'อู่ช่างเล็ก ท่าดง', 0x8a2f1f); this.name(q.x + 3, q.z + 5, q.name, 'workshop'); this.veh(1, q.x + q.w + 2.4, q.z + 3, 0); }
    const f = this.one(e(600, 660), 'eatery', 612, 4, 2, 2, FL.gravel, 0, ['jar', 'plant', 'trash']); if (f) { this.call(f, 'ก๋วยเตี๋ยวเรือท่าดง', 0xc8401e); this.name(f.x + 3, f.z + 5, f.name, 'eatery'); } const g = this.one(w(590, 650), 'grocery0', 612, 2, 0, 2, FL.concrete); if (g) this.one(w(590, 655), 'noodle0', g.z + g.d, 2, 0, 2, FL.concrete);
    // ซอยหลังบ้านไปทางตะวันออก
    this.homes([this.F(0, z, v + 28, 508), this.F(2, z + 3, v + 28, 508)], { k: H, n: 2, yard: FARMYARD }); this.homes([w(518, 658), e(518, 658)], { k: H, n: 6, yard: [...FARMYARD, 'netpile', 'crabpots'], cars: 2, gap: [1, 7] }); this.rows(478, 516, 508, 560, 5, 'coconut'); this.rows(480, 614, 508, 640, 5, 'mango'); void cr;
  }
  // ───── ป่าชายเลน ─────
  private mangroves(): void {
    const { r, W, L: { cr } } = this, mud = (x0: number, x1: (z: number) => number, z0: number, z1: number): void => {
      for (let z = z0; z < z1; z++) for (let x = x0 + Math.round(hash01((z >> 2) * 911 ^ this.seed) * 5); x < x1(z); x++) { const i = idx(x, z); if (W.bld[i] || W.at[i] || W.floor[i] === FL.asphalt || W.floor[i] === FL.gravel || W.floor[i] === FL.wood || W.floor[i] === FL.concrete || z >= this.L.shore[x] || (W.floor[i] === FL.water && x >= this.a(z))) continue; if (this.occ[i] && W.floor[i] !== FL.dirt) continue; W.floor[i] = hash01((x >> 2) * 7349 ^ (z >> 2) * 9151 ^ this.seed) > .16 ? FL.mud : FL.dirt; }
    };
    const X0 = 256, Z0 = cr + 7, zc = 702 + this.j(3), e = this.a(zc) + 1, px = 292 + this.j(4); mud(X0, z => this.a(z) + 1, Z0, 752);
    // ลำรางเข้าไปในป่า มีท่าเล็กซ่อนอยู่สุดทาง
    const dx = e - 40; for (let z = zc; z < zc + 6; z++) for (let x = dx; x < e + 4; x++) { const i = idx(x, z); W.floor[i] = FL.water; this.occ[i] = 1; } for (let z = zc - 2; z < zc + 8; z++) for (let x = dx - 7; x < dx + 3; x++) if (((x - dx + 2) / 5) ** 2 + ((z - zc - 2.5) / 5) ** 2 < 1) { W.floor[idx(x, z)] = FL.water; this.occ[idx(x, z)] = 1; }
    // ทางเดินไม้: จากถนนลงไปถึงริมทะเล แยกไปท่า และหอชมวิวปลายทาง
    const deck = (x0: number, z0: number, x1: number, z1: number): void => this.fill(x0, z0, x1, z1, FL.wood, 1), zb = this.top(px - 4, px + 8) - 4; deck(px, cr + 6, px + 2, zb); deck(px, zc + 8, dx - 3, zc + 10); deck(dx - 5, zc + 6, dx + 5, zc + 10); deck(px - 3, zb - 5, px + 6, zb + 1); this.put('sala', px - 2, zb - 5, 0, 0); this.obj('hulk', dx - 9, zc - 1, 0); this.obj('crate', dx + 3, zc + 9, 0, undefined, 'keeper'); this.obj('lantern', dx - 4, zc + 9); for (const x of [dx - 5, dx + 4]) this.obj('pierpost', x, zc + 6);
    // ราวกันตกตรงหัวมุม และแผ่นป้ายปากทาง
    this.board(px - 2, cr + 8, 2, ['ทางเดินศึกษาป่าชายเลน'], 2); this.name(px + 20, zc - 4, 'ป่าชายเลนปากน้ำ', 'mangrove');
    this.grove(X0 + 2, Z0 + 1, e + 6, 752, .5); mud(330, z => this.a(z) + 1, 628, cr - 1); this.grove(330, 630, this.a(640) + 2, cr - 2, .4);
    const B = this.b(640); for (let z = 632; z < cr - 1; z++) for (let x = this.b(z) - 1; x < this.b(z) + 18 + (z % 5); x++) { const i = idx(x, z); if (W.bld[i] || W.at[i] || W.floor[i] === FL.water || (this.occ[i] && W.floor[i] !== FL.dirt)) continue; W.floor[i] = FL.mud; } this.grove(B - 1, 633, B + 20, cr - 2, .4); void r; void ES;
  }
  /** ปักโกงกางกับแสมบนโคลน เว้นช่องพอให้คนเบียดผ่าน */
  private grove(x0: number, z0: number, x1: number, z1: number, k: number): void {
    const { r, W } = this; for (let z = z0; z < z1; z += 3) for (let x = x0 + (z % 2); x < x1; x += 3) { const a = x + r.int(0, 1), b = z + r.int(0, 1), i = idx(a, b); if (r.chance(1 - k) || !this.has(a, b) || W.floor[i] !== FL.mud || W.at[i] || W.bld[i] || W.block[i]) continue; let near = false; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const f = W.floor[idx(a + p, b + q)]; if (f === FL.wood || f === FL.concrete || f === FL.gravel) near = true; } if (!near) this.obj(r.chance(.68) ? 'mangrove' : 'mangrove2', a, b, r.int(0, 3)); }
  }
  // ───── บ้านปากน้ำ: หมู่บ้านประมงปากแม่น้ำ ─────
  private fishers(): void {
    const { r, L: { v4: v, cr, shore }, W } = this, C = FL.concrete, Z1 = 690 + this.j(1), Z2 = 712 + this.j(1), lx = v + 1, end = shore[lx + 1], X1 = 475, west = (z: number): number => { let k = 0; for (let q = z - 2; q < z + 3; q++) k = Math.max(k, this.b(q)); return k + 2; };
    this.fill(lx, cr + 6, lx + 3, end - 1, C, 1); this.lay(west(Z1), Z1, X1, Z1 + 2, C, 1); this.lay(west(Z2), Z2, X1, Z2 + 2, C, 1);
    // สะพานปลา: ยื่นลงทะเลตรงสุดซอย กับอีกแห่งยื่นลงปากแม่น้ำ
    this.pier(lx, end - 3, 0, 30, 3); this.name(lx + 1, end + 4, 'สะพานปลาบ้านปากน้ำ', 'pierc'); const pz = Z1 + 11, px = this.b(pz + 1) + 2; this.pier(px, pz, 1, 18, 3); this.name(px - 9, pz + 1, 'ท่าน้ำปากแม่น้ำ', 'pierc'); this.lay(px, pz, lx, pz + 3, C, 1);
    // ของกลาง: ตลาดปลา โรงน้ำแข็ง อู่ต่อเรือ
    const m = this.one(this.F(1, lx + 3, Z2 + 4, end - 4), 'fishmkt', Z2 + 5, 2, 0, 1, C, 0, ['fishbox', 'fishbox', 'crate', 'netpile'], 8) ?? this.one(this.F(1, lx + 3, Z2 + 2, end - 2), 'fishmkt', Z2 + 2, 1, 0, 1, C, 0, ['fishbox', 'crate'], 3); if (m) { this.call(m, 'ตลาดปลาปากน้ำ', 0x1f5f8a); this.name(m.x + 3, m.z + 6, m.name, 'market'); } const ic = this.one(this.F(1, lx + 3, Z1 + 3, Z2), 'icehouse', Z1 + 3, 4, 0, 1, C, 0, ['barrel', 'fishbox'], 4); if (ic) { this.call(ic, 'โรงน้ำแข็งปากน้ำ', 0x2a6a9a); this.name(ic.x + 3, ic.z + 4, ic.name, 'warehouse'); }
    const bs = this.one(this.F(0, Z1, west(Z1 - 6), lx), 'boatshop', west(Z1 - 6), 2, 1, 1, FL.dirt, 0, ['lumber', 'tires', 'barrel', 'crate'], 5); if (bs) { this.call(bs, 'อู่ซ่อมเรือปากน้ำ', 0x5a3a20); this.name(bs.x + 5, bs.z + 3, bs.name, 'workshop'); }
    // เรือนครึ่งบกครึ่งน้ำริมตลิ่ง มีชานไม้ล้อม
    for (const z of [676, 717, 728]) { let e = 0; for (let q = z; q < z + 9; q++) e = Math.max(e, this.b(q)); const x = e - 5; this.fill(x - 2, z - 1, e + 3, z + 9, FL.wood, 1); this.put(r.pick(['stilt', 'stiltb']), x, z, 3, 0); for (const [a, b] of [[x - 2, z - 1], [x - 2, z + 8], [x - 2, z + 3]]) this.obj('pierpost', a, b); this.obj('netpile', x + 7, z + 7, 0); }
    this.homes([this.F(2, cr + 6, 402, lx - 1), this.F(2, cr + 6, lx + 4, X1), this.F(0, Z1, 402, lx - 1), this.F(0, Z1, lx + 4, X1), this.F(2, Z1 + 2, 402, lx - 1), this.F(2, Z1 + 2, lx + 4, X1), this.F(0, Z2, 402, lx - 1), this.F(0, Z2, lx + 4, X1), this.F(2, Z2 + 2, 406, lx - 1), this.F(2, Z2 + 2, lx + 12, X1)], { k: ['stilt', 'stiltb', 'fisher', 'stilt', 'stiltb', 'shack', 'fisher'], n: 3, yard: SEAYARD, m: 4, fm: [1, 2], gap: [0, 2], floor: [FL.dirt, FL.dirt, FL.sand], fence: [0, 0, 0, E.lowfence] });
    // หน้าหาดของหมู่บ้าน: เรือเกยตื้น ราวตากปลากับหมึก เปลือกหอย
    for (let x = this.b(738) + 4; x < X1; x += 5) { const z = shore[x] - r.int(8, 10); if (this.empty(x, z, x + 2, z + 7) && r.chance(.62)) this.obj('longtail', x, z, r.int(0, 1) * 2); } for (let k = 0; k < 60; k++) { const x = r.int(402, X1), z = r.int(Z2 + 3, shore[x] - 2); if (!this.bad(x, z)) this.obj(r.pick(['dryrack', 'squidrack', 'squidrack', 'nets', 'nets', 'crabpots', 'shellpile', 'buoys', 'netpile', 'fishbox', 'anchor']), x, z, r.int(0, 1)); }
    for (let z = cr + 12; z < end - 4; z += 15) this.lampAt(lx + 3, z, 1, -1.1, 0); this.name(lx + 8, Z1 + 1, 'บ้านปากน้ำ', 'fishvil'); this.obj('buoy', lx - 1, cr + 7, 2, 1); this.veh(0, lx + 7, cr + 3, Math.PI / 2); void W;
  }
  /** สะพานไม้ยื่นลงน้ำ: dir 0 ลงใต้ 1 ไปตะวันตก 2 ขึ้นเหนือ 3 ไปตะวันออก ปลายเปิดโล่งให้เทียบเรือ */
  private pier(x: number, z: number, dir: number, n: number, w: number, f: number = FL.wood): void {
    const at = (l: number, s: number): [number, number] => dir === 0 ? [x + s, z + l] : dir === 1 ? [x - 1 - l, z + s] : dir === 2 ? [x + s, z - 1 - l] : [x + l, z + s]; for (let l = 0; l < n; l++) for (let s = 0; s < w; s++) { const [a, b] = at(l, s); if (!this.has(a, b)) continue; const i = idx(a, b); this.W.floor[i] = f; this.occ[i] = 1; }
    for (let l = 5, k = 0; l < n; l += 4, k++) { const [a, b] = at(l, k & 1 ? w - 1 : 0); this.obj('pierpost', a, b); const [c, d] = at(l + 1, k & 1 ? -1 : w); if (this.has(c, d) && this.W.floor[idx(c, d)] === FL.water) this.obj('fender', c, d, dir & 1 ? (k & 1 ? 2 : 0) : (k & 1 ? 1 : 3)); }
    const [a, b] = at(n - 1, 0), s = this.obj('lantern', a, b); void s;
  }

  // ───── รีสอร์ตริมเลดงร้าง ─────
  private resort(): void {
    const { r, L: { cr, shore }, W } = this, C = FL.concrete, T = FL.tile, X0 = 557, X1 = 700, top = cr + 6, pz = 690;
    const lob = this.put('lobby', 618, top + 6, 2, 1, C), sp = this.put('spa', 679, top + 5, 1, 1, FL.sand); this.name(lob.x + 7, lob.z + 4, 'รีสอร์ตริมเลดงร้าง', 'resort'); this.name(sp.x + 3, sp.z + 4, 'สปาริมเล', 'spa'); this.fill(612, top, 640, top + 5, C, 1); this.obj('arch', 624, top, 0); this.veh(1, 614.5, top + 2.6, 0); this.board(610, top + 1, 2, ['รีสอร์ตริมเล'], 1);
    // สระน้ำ พื้นกระเบื้องรอบสระ
    this.fill(637, top + 5, 677, pz, C, 1); this.fill(652, top + 4, 675, pz - 1, T, 1); this.fill(656, top + 7, 671, top + 14, FL.water, 1); for (const [x, z, q] of [[656, top + 8, 1], [670, top + 12, 3]]) this.obj('poolstep', x, z, q); for (let x = 655; x < 672; x += 3) { this.obj('deckchair', x, top + 4, 0); if (x % 2) this.obj('deckchair', x, top + 15, 2); } this.obj('beachset', 672, top + 7, 0); this.obj('beachset', 653, top + 11, 0); this.obj('shower', 674, top + 15); for (const x of [642, 648]) { this.obj('umbrella', x, top + 9); this.obj('plant', x, top + 13); } this.name(663, top + 10, 'สระว่ายน้ำรีสอร์ต', 'pool');
    // ทางเดินหลัก กับทางลงหาด
    this.lay(X0 + 2, pz, X1, pz + 2, C, 1); this.lay(X0 + 60, pz + 2, X0 + 63, this.top(X0 + 58, X0 + 66) - 16, C, 1); this.lay(lob.x + 7, lob.z + 9, lob.x + 10, pz, C, 1);
    const K = ['bungalow', 'bungalow', 'bungalowb'], y = ['seabush', 'plant', 'coconut', 'bush', 'pots', 'hammock']; let n = 0;
    const row = (f: Front, max: number, fm: number): void => { for (let a = f.a0 + r.int(0, 2), k = 0; a < f.a1 - 8 && k < max && n < 20;) { const q = this.lot(f, a, r.pick(K), fm, 1, 1, r.chance(.5) ? FL.sand : FL.grass, 0); if (!q) { a++; continue; } n++; k++; this.yard(...q.lot, 5, y); a += q.w + r.int(1, 2); } };
    row(this.F(0, pz, X0, 612), 5, 2); row(this.F(2, pz + 2, X0, X0 + 59), 6, 2); row(this.F(2, pz + 2, X0 + 64, X1), 7, 2); for (const [a, b] of [[X0, X0 + 58], [X0 + 66, X1]]) row(this.F(0, this.top(a, b) - 15, a, b), 4, 3);
    // ของพนักงาน: บ้านพัก โรงไฟ
    this.put('staffb', 688, top + 4, 2, 1, FL.gravel); this.put('genhut', 690, top + 13, 0, 1, FL.gravel); this.obj('watertank', 696, top + 13); this.obj('watertank', 698, top + 13); this.veh(0, 703, top + 7, 0); this.lay(X0, top, 611, top + 2, FL.grass); for (let x = X0; x < 610; x += 2) if (r.chance(.8)) this.obj('bush', x, top + 1); for (let x = X0 + 8; x < X1; x += 15) this.lampAt(x, pz + 2, 2, 0, -1.1);
    // บาร์ริมหาด กับสะพานของรีสอร์ต
    const bx = 632, bz = this.top(bx, bx + 9) - 17; this.put('beachbar', bx, bz, 0, 1, FL.sand); this.name(bx + 4, bz + 2, 'บาร์ริมหาด', 'eatery'); this.obj('bbq', bx + 9, bz + 1); this.obj('lights', bx + 1, bz + 6, 0); for (const x of [bx - 4, bx + 10]) this.obj('umbrella', x, bz + 5); const qx = X0 + 60, qz = shore[qx + 1] - 3; this.pier(qx, qz, 0, 26, 3); this.name(qx + 1, qz + 6, 'ท่าเรือรีสอร์ต', 'pierc'); for (let k = 0; k < 4; k++) this.obj('kayak', qx + 6 + k * 2, qz - 3, 0);
    void W;
  }
  // ───── หาดดงทะเล ─────
  private beach(): void {
    const { r, L: { cr, shore, av }, W } = this, S = FL.sand, sandy = (x: number, z: number): boolean => this.has(x, z) && W.floor[idx(x, z)] === S; this.name(520, shore[520] - 9, 'หาดดงทะเล', 'beach'); this.name(738, shore[738] - 9, 'หาดดงทะเลฝั่งตะวันออก', 'beach');
    // ร้านหลังหาด: หน้าร้านหันเข้าถนน
    const shop = (f: Front, ks: string[]): void => { let a = f.a0; for (const k of r.shuffle(ks)) { const two = /[01]$/.test(k), q = this.lot(f, a, k, 4, two ? 0 : 1, 1, FL.concrete, 0); if (!q) { a += 2; continue; } a += q.w + (two ? 0 : r.int(0, 1)); if (k === 'eatery') this.call(q.b, 'ส้มตำริมเล', 0xb8481e); } };
    shop(this.F(2, cr + 6, 482, 556), ['beachshop', 'beachshop', 'grocery1', 'noodle1', 'clothes0', 'eatery', 'beachshop']); shop(this.F(2, cr + 6, 706, av - 3), ['beachshop', 'beachshop', 'eatery', 'pharmacy0', 'grocery0']); for (let k = 0; k < 16; k++) { const x = r.int(480, 555), z = cr + 7 + r.int(0, 1); if (!W.at[idx(x, z)]) this.obj(r.pick(['umbrella', 'plant', 'trash', 'cart', 'bike', 'pots']), x, z, 0); }
    // ลานจอดรถสุดถนนใหญ่
    this.fill(av - 2, cr + 6, av + 24, cr + 18, FL.asphalt, 1); for (let x = av + 1; x < av + 22; x += 3) W.marks.push([x, cr + 7, .1, 4.4, 0]); this.veh(1, av + 5.5, cr + 9.4, 0); this.veh(0, av + 14.5, cr + 9.4, 0); this.veh(2, av + 20.5, cr + 9.6, 0); this.lay(av + 1, cr + 18, av + 5, shore[av + 2] - 20, FL.concrete, 1); this.board(av - 3, cr + 8, 2, ['หาดดงทะเล'], 0);
    // ตลาดนัดริมหาด แผงเรียงแถว กับลานกางเต็นท์
    const m0 = cr + 26, m1 = Math.min(this.top(484, 554) - 28, m0 + 21); this.lay(486, m0, 550, m1, FL.concrete, 1); this.lay(515, cr + 7, 518, m0, FL.concrete, 1); for (let z = m0 + 2; z < m1 - 1; z += 5) for (let x = 488; x < 547; x += 4) { if (x > 512 && x < 519) continue; const k = r.pick(['stall', 'stall', 'cart', 'umbrella', 'umbrella', 'noodlecart', '', '']); if (k) this.obj(k, x + r.int(0, 1), z, k === 'umbrella' ? 0 : r.int(0, 1) * 2, undefined, k === 'stall' ? r.pick(['market', 'beachgoods', 'seafish']) : undefined); } for (let x = 492; x < 546; x += 12) { this.lampAt(x, m0, 2, 0, 1.1); this.obj('lights', x + 3, m0 + 6, 0); } for (let k = 0; k < 14; k++) this.obj(r.pick(['trash', 'stool', 'stool', 'boxes', 'crate', 'bench']), r.int(487, 548), r.int(m0, m1 - 1), 0); this.name(516, m0 + 9, 'ตลาดนัดริมหาด', 'market');
    const c0 = cr + 28, c1 = this.top(706, 752) - 26; if (c1 > c0 + 9) { this.lay(704, c0, 752, c1, S, 1); for (let x = 706; x < 748; x += 7) for (const z of [c0 + 1, c0 + 9]) if (z + 3 < c1 && r.chance(.7)) this.obj('tent', x + r.int(0, 2), z + r.int(0, 1), r.int(0, 1) * 2); for (const x of [716, 736]) { this.obj('campfire', x, c0 + 6); this.obj('log', x - 1, c0 + 7, 0); } for (let k = 0; k < 14; k++) this.obj(r.pick(['coconut', 'coconut', 'hammock', 'trash', 'bench', 'seabush']), r.int(705, 750), r.int(c0, c1 - 1), 0); this.name(728, c0 + 6, 'ลานกางเต็นท์ริมหาด', 'camp2'); }
    // ห้องเปลี่ยนเสื้อผ้า หอไลฟ์การ์ด ฝักบัว แผงขายของ
    for (const x of [512, 722]) { const z = this.top(x, x + 6) - 24; if (this.free(x - 1, z - 1, x + 7, z + 5)) this.put('changehut', x, z, 0, 1, FL.sand); this.obj('shower', x + 7, z + 1); this.obj('shower', x + 9, z + 1); } for (const x of [496, 548, 684, 748]) this.obj('guardtower', x, shore[x] - 15, 0);
    for (let k = 0; k < 9; k++) { const x = r.pick([r.int(484, 552), r.int(704, 766)]), z = shore[x] - r.int(17, 20); if (sandy(x, z) && this.empty(x, z, x + 2, z + 1)) this.obj(r.pick(['stall', 'cart', 'noodlecart']), x, z, 0, undefined, 'beachgoods'); }
    // ร่มกับเตียงผ้าใบเป็นแถว แล้วของกระจัดกระจาย
    for (let x = 482; x < 768; x += r.int(4, 6)) for (const d of [8, 12]) { const z = shore[x] - d + this.j(1); if (r.chance(.62) && this.empty(x, z, x + 2, z + 2) && sandy(x, z) && sandy(x + 1, z + 1)) this.obj('beachset', x, z, 0); }
    for (let k = 0; k < 90; k++) { const x = r.int(478, 770), z = shore[x] - r.int(2, 24); if (sandy(x, z) && !this.occ[idx(x, z)] && !W.at[idx(x, z)]) this.obj(r.pick(z > shore[x] - 6 ? ['drift', 'drift', 'kayak', 'buoys', 'surfrock'] : ['coconut', 'coconut', 'coconut', 'seabush', 'seabush', 'deckchair', 'trash', 'crate']), x, z, r.int(0, 3)); }
  }
  // ───── ริมถนนเลียบทะเลฝั่งเหนือ กับที่หยุดรถชายทะเล ─────
  private roadside(): void {
    const { r, L: { cr, av, rail, v4 }, W } = this, G = FL.gravel, N = (a0: number, a1: number): Front => this.F(0, cr - 1, a0, a1, 23), [ex, ez] = rail[rail.length - 1];
    // สุดราง: ชานชาลาปูนกับศาลา
    for (const [x, z] of rail) if (z >= 640) this.obj('searail', x - 1, z, 0, 0); this.obj('railstop', ex - 1, ez + 1, 0); this.fill(ex + 6, 642, ex + 15, ez + 1, FL.concrete, 1); const h = this.put('salab', ex + 8, 645, 1, 0); this.call(h, 'ที่หยุดรถชายทะเล', 0x2a5a9a); this.name(ex + 8, 649, h.name, 'railhalt'); for (const z of [643, 652]) this.obj('bench', ex + 7, z, 1); this.lampAt(ex + 7, 650, 3, 1.1, 0); this.board(ex + 6, ez - 1, 1, ['สุดทางรถไฟ'], 1); this.obj('coach', ex - 1, 640, 0);
    for (const [k, f, a, n] of [['eatery', N(512, 560), 516, 'ซีฟู้ดริมทาง'], ['workshop', N(560, 640), 566, 'อู่ช่างแดง'], ['eatery', N(676, 740), 690, 'ข้าวแกงชายทะเล'], ['coop', N(596, 650), 610, 'ร้านวัสดุประมง']] as [string, Front, number, string][]) { const b = this.one(f, k, a + this.j(4), 5, 2, 2, G, 0, ['jar', 'trash', 'plant', 'bush', 'barrel']); if (b) { this.call(b, n, [0xc8401e, 0x8a2f1f, 0x1f6f4a, 0x1f5f8a][n.length % 4]); this.name(b.x + b.w / 2, b.z + b.d / 2, n, k === 'coop' ? 'mart' : k); if (r.chance(.4)) this.veh(r.pick([0, 1, 3]), b.x - .6, b.z + b.d + 2.6, 0); } }
    this.homes([N(v4 + 8, 511), N(514, ex - 8), N(ex + 18, av - 4)], { k: ['house1', 'house2', 'farmb', 'farma', 'stilt', 'house3'], n: 4, yard: FARMYARD, gap: [3, 12], cars: 1 }); void W;
  }
  // ───── โรงงานปลากระป๋องกับท่าเรือของบริษัท ─────
  private cannery(): void {
    const { r, L: { cr, shore }, W } = this, C = FL.concrete, X0 = 784, X1 = 856, Z0 = cr + 8, Z1 = Math.min(this.top(X0, X1) - 5, Z0 + 47); for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) { const i = idx(x, z); W.floor[i] = hash01((x >> 2) * 31 ^ (z >> 2) * 57 ^ this.seed) < .3 ? FL.gravel : C; this.occ[i] = 1; }
    this.fence(X0, Z0, X1, Z1, E.mesh, { side: 2, at: 826, w: 4 }); for (let x = 826; x < 830; x++) W.sN[idx(x, Z0)] = ES.open; for (const [x, z] of [[792, Z1], [793, Z1], [794, Z1], [795, Z1], [840, Z1], [841, Z1], [842, Z1]]) W.setEdge(idx(x, z) * 2, E.none, 0); this.fill(826, cr + 6, 830, Z0, FL.asphalt, 1);
    const b = this.put('cannery', 789, Z0 + 7, 2), o = this.put('portoffice', 842, Z0 + 3, 2), w = this.put('portwh', 835, Z0 + 17, 1); this.put('icehouse', 815, Z0 + 8, 1); this.call(o, 'บริษัทประมงดงทะเล', 0x1f4f7a); this.call(w, 'คลังสินค้าแช่แข็ง', 0x1f4f7a); this.name(b.x + 10, b.z + 5, 'โรงงานปลากระป๋อง', 'cannery'); this.name(o.x + 4, o.z + 3, o.name, 'office');
    // ท่าเรือบริษัท พื้นปูน
    const pz = Z1 - 1; for (let k = 0; k < 5; k++) for (let a = 0; a < 4; a++) if (r.chance(.85)) this.obj(r.pick(['squidrack', 'squidrack', 'dryrack']), 802 + a * 5, Z0 + 33 + k * 3, 0); for (let x = 790; x < 800; x++) for (let z = pz; z < shore[x] + 2; z++) { W.floor[idx(x, z)] = C; this.occ[idx(x, z)] = 1; } const e = Math.max(shore[791], shore[795]); this.pier(792, e - 1, 0, 34, 4); this.name(794, e + 12, 'ท่าเรือบริษัทประมง', 'pierc'); this.obj('crane', 797, pz + 1, 0); for (let z = pz + 1; z < e; z += 4) this.obj('bollard', 790, z);
    for (const [x, z, q] of [[815, Z0 + 28, 1], [822, Z0 + 28, 1], [850, Z0 + 24, 0], [850, Z0 + 31, 0]]) if (z + 6 < Z1) this.obj('box20', x, z, q); this.veh(0, 824.5, Z0 + 20, 0); this.veh(0, 811.5, Z0 + 4.4, Math.PI / 2); for (let k = 0; k < 44; k++) { const x = r.int(X0 + 1, X1 - 3), z = r.int(Z0 + 1, Z1 - 2); if (!W.at[idx(x, z)] && !W.bld[idx(x, z)] && (x < 824 || x > 831)) this.obj(r.pick(['fishbox', 'fishbox', 'crate', 'barrel', 'netpile', 'nets', 'trash', 'tires', 'crabpots', 'buoys']), x, z, r.int(0, 1)); } for (let x = X0 + 10; x < X1; x += 18) this.lampAt(x, Z0 + 1, 0);
  }
  // ───── สวนมะพร้าวปลายหาด สุดถนน ─────
  private palms(): void {
    const { r, L: { cr, shore, av }, W } = this, S = (a0: number, a1: number): Front => this.F(2, cr + 6, a0, a1), N = (a0: number, a1: number): Front => this.F(0, cr - 1, a0, a1, 23);
    const c = this.one(S(866, 912), 'packing', 878, 5, 2, 2, FL.dirt, 0, ['coconut', 'hay', 'cart', 'crate']); if (c) { this.call(c, 'ลานมะพร้าวแห้ง', 0x6a5a2a); this.name(c.x + 6, c.z + 4, 'สวนมะพร้าวปลายหาด', 'palms'); this.veh(0, c.x - 2.5, c.z + 3, 0); }
    this.homes([N(av + 12, 840), N(850, 916), S(858, 918)], { k: ['farma', 'farmb', 'stilt', 'house2', 'fisher'], n: 3, yard: FARMYARD, gap: [4, 14], cars: 1 }); this.homes([this.F(0, cr + 1, 930, 990)], { k: ['hut', 'shack'], n: 2, yard: ['coconut', 'jar', 'stump', 'log'], gap: [14, 24] });
    // ปลายถนน: แท่งปูนปิดหัวถนน แล้วเป็นทางดินจนถึงหน้าผา
    for (let z = cr; z < cr + 5; z += 2) this.obj('jersey', 918, z, 1); this.board(916, cr - 2, 1, ['สุดถนนเลียบทะเล'], 3); this.lay(920, cr + 1, 994, cr + 3, FL.dirt, 1);
    for (let z = 644; z < 740; z += 5) { const x = 1004 + r.int(-4, 6); if (this.empty(x, z, x + 4, z + 4) && z + 4 < shore[Math.min(MAP - 1, x + 4)]) this.obj('cliff', x, z, r.int(0, 3)); if (r.chance(.6) && this.empty(x + 6, z, x + 10, z + 4)) this.obj('cliff', x + 6, z, r.int(0, 3)); } for (const [x, z] of [[986, 650], [980, 716]]) this.crag(x + this.j(4), z + this.j(3), 4);
    this.rows(864, 690, 996, 734, 6, 'coconut', .12); this.rows(930, 642, 984, 662, 6, 'coconut', .12); for (let k = 0; k < 50; k++) { const x = r.int(772, 1010), z = shore[x] - r.int(-1, 5); if (!this.bad(x, z) && !this.occ[idx(x, z)]) this.obj(r.pick(['surfrock', 'surfrock', 'drift', 'seabush']), x, z, r.int(0, 3)); } void W;
  }

  // ───── เกาะ ─────
  private isle(k: 'fish' | 'light' | 'wild'): Layout['isles'][0] { return this.L.isles.find(q => q.k === k)!; }
  /** แถวแรกที่เป็นแผ่นดินของเกาะเมื่อไล่จากทะเลเข้ามาตามคอลัมน์นี้ s = 1 จากทิศเหนือ, -1 จากทิศใต้ */
  private edge(q: { z: number; rz: number }, x: number, s: 1 | -1): number { let z = q.z - s * (q.rz + 8); while (this.W.floor[idx(x, z)] === FL.water && z !== q.z) z += s; return z; }
  /** ใส่ต้นไม้ในเกาะ */
  private isleGreen(q: Layout['isles'][0], n: number, ids: string[], shoreIds: string[]): void { const { r, W } = this; for (let k = 0; k < n; k++) { const x = q.x + r.int(-q.rx, q.rx), z = q.z + r.int(-q.rz, q.rz), i = idx(x, z), f = W.floor[i]; if (this.occ[i] || W.at[i] || W.bld[i] || (f !== FL.grass && f !== FL.dirt && f !== FL.sand)) continue; this.obj(r.pick(f === FL.sand ? shoreIds : ids), x, z, r.int(0, 3)); } }
  /** หินโผล่น้ำรอบเกาะ ห่างฝั่งพอให้เรือลอดได้ */
  private rocks(q: Layout['isles'][0], n: number, keep: [number, number][]): void { const { r, W } = this; for (let k = 0; k < n * 6 && n > 0; k++) { const x = q.x + r.int(-q.rx - 14, q.rx + 14), z = q.z + r.int(-q.rz - 14, q.rz + 14), d = ((x - q.x) / q.rx) ** 2 + ((z - q.z) / q.rz) ** 2; if (d < 1.35 || d > 1.75 || keep.some(([a, b]) => Math.abs(a - x) < 14 && Math.abs(b - z) < 20) || W.floor[idx(x, z)] !== FL.water || W.floor[idx(x + 1, z + 1)] !== FL.water || W.at[idx(x, z)]) continue; this.obj('searock', x, z, r.int(0, 3)); n--; } }
  // เกาะดง: หมู่บ้านบนเกาะ โรงเรียน สุขศาลา ท่าเรือสองฝั่ง
  private isleFish(): void {
    const { r, W } = this, q = this.isle('fish'), D = FL.dirt, z = q.z + this.j(2), x = q.x + this.j(4), n = this.edge(q, x, 1), s = this.edge(q, x + 28, -1); this.fill(x - 52, z, x + 54, z + 3, D, 1); this.fill(x, n + 1, x + 3, z, D, 1); this.fill(x + 28, z + 3, x + 31, s, D, 1);
    this.pier(x, n + 3, 2, 26, 3); this.name(x + 1, n - 6, 'ท่าเรือเกาะดง', 'pierc'); this.pier(x + 28, s - 2, 0, 18, 3); const N = (a: number, b: number): Front => this.F(0, z, a, b, 30), S = (a: number, b: number): Front => this.F(2, z + 3, a, b, 30);
    const sc = this.one(S(x - 34, x + 26), 'isleschool', x - 14, 7, 1, 2, FL.dirt, E.lowfence, ['raintree', 'bench', 'bush']); if (sc) { this.name(sc.x + 7, sc.z + 3, sc.name, 'school'); this.obj('flag', sc.x + 7, sc.z - 4); } const h = this.one(N(x + 4, x + 50), 'health', x + 8, 4, 1, 1, FL.concrete, 0, ['bench', 'plant']); if (h) { this.call(h, 'สุขศาลาเกาะดง', 0x1f6f8f); this.name(h.x + 5, h.z + 3, h.name, 'clinic'); }
    const g = this.one(N(x - 40, x - 1), 'beachshop', x - 9, 3, 1, 1, FL.dirt, 0, ['crate', 'jar']); if (g) { this.call(g, 'ร้านค้าเกาะดง', 0x2f6f3a); this.name(g.x + 3, g.z + 3, g.name, 'mart'); } const b = this.one(this.F(3, x, n + 5, z - 2), 'boatshop', n + 5, 3, 0, 1, FL.sand, 0, ['netpile', 'lumber', 'buoys', 'crabpots']); if (b) { this.call(b, 'อู่ซ่อมเรือเกาะดง', 0x5a3a20); this.name(b.x + 3, b.z + 5, b.name, 'workshop'); } const sa = this.one(S(x + 32, x + 54), 'salab', x + 33, 3, 1, 1, FL.concrete); if (sa) this.name(sa.x + 3, sa.z + 2, 'เกาะดง', 'islefish'); else this.name(x + 2, z + 1, 'เกาะดง', 'islefish');
    const H = ['stilt', 'stiltb', 'fisher', 'farma', 'stilt', 'fisher', 'shack'], o: Row = { k: H, n: 3, yard: [...SEAYARD, 'mango', 'banana', 'coop'], m: 6, fm: [3, 5], gap: [2, 5], floor: [FL.sand, FL.dirt, FL.grass] }; this.homes([N(x - 52, x - 2), N(x + 18, x + 54), S(x - 54, x - 20), S(x + 14, x + 27), S(x + 32, x + 54)], o); this.homes([this.F(1, x + 3, n + 5, z - 16), this.F(3, x + 28, z + 14, s - 4), this.F(1, x + 31, z + 14, s - 4)], { ...o, n: 1 });
    // บ่อน้ำกลางหมู่บ้าน เล้าไก่ แปลงผัก
    for (const [a, c] of [[x + 4, z - 2], [x - 30, z + 4]]) this.obj('well', a, c); for (const [a, c] of [[x - 22, z - 14], [x + 40, z + 16]]) if (this.empty(a, c, a + 2, c + 2)) this.obj('coop', a, c); for (let k = 0; k < 6; k++) { const a = q.x + r.int(-60, 60), c = q.z + r.int(-30, 30); if (this.empty(a, c, a + 2, c + 7) && W.floor[idx(a, c)] === FL.sand) this.obj('longtail', a, c, 0); } for (let a = x - 44; a < x + 52; a += 22) this.lampAt(a, z - 1, 0);
    this.isleGreen(q, 420, ['coconut', 'coconut', 'coconut', 'mango', 'banana', 'bush', 'bush', 'raintree'], ['coconut', 'seabush', 'seabush', 'drift', 'surfrock', 'nets']); this.rocks(q, 7, [[x, n - 14], [x + 28, s + 12]]);
  }
  // เกาะประภาคาร: หอสูงกลางเกาะ บ้านคนเฝ้าไฟ ท่าเล็กด้านเหนือ หาดด้านใต้
  private isleLight(): void {
    const { r } = this, q = this.isle('light'), G = FL.gravel, x = q.x - 3 + this.j(3), z = q.z - 6, n = this.edge(q, x + 2, 1); const t = this.put('lighthouse', x, z, 0, 2, FL.concrete); this.name(t.x + 3, t.z + 3, 'เกาะประภาคาร', 'islelight'); this.fill(x + 2, n + 1, x + 4, z - 2, G, 1); this.pier(x + 1, n + 3, 2, 20, 3); this.name(x + 2, n - 5, 'ท่าเรือประภาคาร', 'pierc'); this.fill(x + 2, z + 8, x + 4, this.edge(q, x + 2, -1) - 3, G, 1);
    this.fill(x - 13, z + 9, x + 14, z + 11, G, 1); const k = this.put('keeper', x - 12, z + 1, 0, 1, FL.grass); this.name(k.x + 4, k.z + 3, 'บ้านคนเฝ้าประภาคาร', 'keeper'); this.put('genhut', x + 10, z + 3, 0, 1, FL.concrete); this.put('guardhut', x + 17, z + 5, 3, 1, FL.dirt); this.obj('gen', x + 15, z + 3); this.obj('watertank', x - 14, z + 2); this.obj('well', x - 5, z + 12); this.obj('anchor', x + 7, z + 9); for (const [a, b] of [[x - 6, z + 12], [x + 6, z + 12]]) this.obj('bench', a, b, 2); for (const [a, b, d] of [[x + 1, z + 12, 1], [x + 5, z - 4, 0]]) this.lampAt(a, b, d === 1 ? 3 : 0, d === 1 ? 1.1 : 0, d === 1 ? 0 : 1.1);
    for (let i = 0; i < 26; i++) { const a = q.x + r.int(-q.rx, q.rx), b = q.z + r.int(-q.rz, q.rz), d = ((a - q.x) / q.rx) ** 2 + ((b - q.z) / q.rz) ** 2; if (d > .45 && d < .86 && this.empty(a, b, a + 3, b + 2)) this.obj(r.pick(['surfrock', 'rock', 'surfrock']), a, b, r.int(0, 3)); } this.isleGreen(q, 150, ['bush', 'bush', 'seabush', 'coconut', 'fern'], ['drift', 'seabush', 'surfrock', 'coconut']); this.rocks(q, 14, [[x + 2, n - 12], [x + 2, q.z + q.rz + 8]]);
  }
  // เกาะร้าง: ป่าทึบ เรือสินค้าเกยหาดด้านใต้ แคมป์ในซอกผา
  private isleWild(): void {
    const { r, W } = this, q = this.isle('wild'), sx = q.x - 12 + this.j(5), ss = this.edge(q, sx + 9, -1), sz = ss - 5; const b = this.put('shipwreck', sx, sz, 0, 1, FL.sand); this.name(b.x + 9, b.z + 2, 'ซากเรือสินค้า', 'warehouse'); this.name(q.x, q.z, 'เกาะร้าง', 'islewild');
    for (let k = 0; k < 14; k++) { const x = sx + r.int(-8, 24), z = sz - r.int(2, 9); if (!this.bad(x, z) && !W.at[idx(x, z)]) this.obj(r.pick(['crate', 'barrel', 'barrel', 'tires', 'boxes', 'drift']), x, z, 0, undefined, r.chance(.5) ? 'cargo' : undefined); } for (const [x, z, d] of [[sx - 9, sz - 4, 1], [sx + 21, sz - 9, 0]]) if (this.empty(x, z, x + (d ? 6 : 3), z + (d ? 3 : 6))) this.obj('box20', x, z, d, undefined, 'shipcargo'); this.obj('anchor', sx - 3, sz + 1); this.obj('hullcrate', sx + 4, sz - 4, 0);
    // แคมป์ในซอกผา: หินล้อมสามด้าน ปากทางหันไปทางตะวันออก
    const cx = q.x + 14 + this.j(3), cz = q.z - 13 + this.j(2); this.lay(cx - 1, cz - 1, cx + 12, cz + 8, FL.dirt, 1); for (const [a, c] of [[-5, -5], [-1, -5], [3, -5], [7, -5], [-5, -1], [-5, 3], [-5, 7], [-1, 8], [3, 8], [7, 8]]) { const x = cx + a, z = cz + c; for (const id of [...(W.at[idx(x, z)] ?? [])]) W.removeObj(id); this.obj('cliff', x, z, r.int(0, 3)); } this.obj('tent', cx, cz, 0); this.obj('tent', cx + 4, cz, 0); this.obj('campfire', cx + 4, cz + 5); this.obj('log', cx, cz + 6, 0); this.obj('hullcrate', cx + 8, cz, 0); this.obj('crate', cx + 8, cz + 2, 0, undefined, 'camp'); this.obj('stash', cx, cz + 4, 0, undefined, 'shipcargo'); this.name(cx + 5, cz + 3, 'แคมป์ในซอกผา', 'camp2');
    const hx = q.x - 34 + this.j(3), hz = q.z - 4 + this.j(3); this.put('hut', hx, hz, 0, 2, FL.dirt); this.obj('jar', hx - 2, hz + 3); this.obj('hammock', hx + 7, hz + 1, 0); this.put('guardhut', q.x + 36, q.z + 6 + this.j(2), 1, 1, FL.dirt); this.fill(hx + 6, hz + 6, sx + 4, hz + 7, FL.dirt, 1);
    // สะพานเก่าหักครึ่งด้านเหนือ
    const px = q.x - 20 + this.j(4), n = this.edge(q, px, 1); this.pier(px, n + 2, 2, 12, 2); this.name(px + 1, n - 3, 'สะพานเก่าเกาะร้าง', 'pierc'); this.isleGreen(q, 900, ['raintree', 'coconut', 'bamboo', 'bush', 'fern', 'fern', 'teak', 'mango', 'banana', 'seabush'], ['coconut', 'drift', 'seabush', 'surfrock', 'seabush']); this.rocks(q, 10, [[px, n - 10], [sx + 9, ss + 8], [q.x + q.rx, q.z]]);
  }

  // ───── ต้นไม้ตามธรรมชาติ ─────
  private green(): void {
    const { r, W, L } = this, put = (id: string, x: number, z: number): void => { if (this.nid < LAST) this.obj(id, x, z, r.int(0, 3)); };
    for (let k = 0; k < 9000 && this.nid < LAST; k++) {
      const x = r.int(3, MAP - 4), z = r.int(OLD, 760); if (x >= OLD && z < 640) continue; const i = idx(x, z); if (this.occ[i] || W.at[i] || z >= L.shore[x] - 1) continue; const f = W.floor[i], n = hash01((x >> 4) * 7349 ^ (z >> 4) * 9151 ^ this.seed);
      if (f === FL.sand) { if (r.chance(.12)) put(r.pick(['coconut', 'coconut', 'seabush', 'seabush', 'drift']), x, z); } else if (f === FL.grass || f === FL.dirt) { if (r.chance(n > .5 ? .55 : .24)) put(r.pick(z > 690 ? ['coconut', 'coconut', 'seabush', 'bush', 'bush', 'banana'] : ['bush', 'bush', 'coconut', 'mango', 'raintree', 'bamboo', 'banana', 'fern']), x, z); }
    }
  }
}
