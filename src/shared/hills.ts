/** เขาหิน เหมือง ถ้ำ (x 512–1023, z 0–87) และทุ่งกับสนามบินเล็ก (x 512–1023, z 380–639) ต้องให้ผลเหมือนกันทุกเครื่อง: ห้ามใช้ Math.random เวลา หรือตรีโกณ */
import { E, ES, FL, MAP } from './const';
import { rect, type Front, type Lot } from './gen';
import { Ground } from './ground';
import type { Layout } from './lands';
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
    const v0 = this.W.vehs.length; this.roads(); this.villages();
    this.nid = Math.max(this.nid, WILD); this.tidy(v0);
  }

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
  /** ป้ายชื่ออาคารบนแผนที่ */
  private mark(b: Building, k: string, n = b.name): void { this.name(b.x + b.w / 2, b.z + b.d / 2, n, k); }

  private villages(): void {
    const { R1, R2, A, B, C, r } = this, G = FL.concrete, D = FL.dirt, no = E.none;
    const sides = (R: number, x0: number, x1: number): Front[] => [this.F(0, R, x0, x1), this.F(2, R + 4, x0, x1)], lane = (x: number, z0: number, z1: number): Front[] => [this.F(3, x, z0, z1), this.F(1, x + 3, z0, z1)];
    // บ้านหนองปรือ
    { const mid = [...sides(R1, A - 36, A + 44)], all = [...sides(R1, 516, 654), ...lane(A, R1 - 46, R1 - 14), ...lane(A, R1 + 18, R1 + 48), ...lane(C, R1 + 20, R1 + 54)];
      const s = this.one('salab', mid, 3, 2, 3, G, no, ['bench', 'plant', 'bench']), h = this.one('health', mid, 4, 2, 2, G, E.lowfence, ['bench', 'plant', 'bush', 'mango']), g = this.one('villshop', mid, 3, 1, 2, G, no, SHOPY), n = this.one('noodlesh', mid, 3, 1, 2, G, no, SHOPY), m = this.one('motofix', [...sides(R1, A - 40, A + 80)], 4, 1, 2, FL.gravel, no, ['tires', 'bike', 'bike', 'barrel', 'trash']), q = this.one('ricemill', [...sides(R1, 516, 654)], 6, 2, 3, G, no, ['hay', 'crate', 'cart', 'sacks'], 5);
      if (s) { this.call(s.b, 'ศาลากลางบ้านหนองปรือ', 0x6b4a2c); this.mark(s.b, 'nongprue', 'บ้านหนองปรือ'); } if (h) { this.call(h.b, 'อนามัยบ้านหนองปรือ', 0x1f6f8f); this.mark(h.b, 'health'); this.veh(1, h.lot[0] - .8, h.lot[1] + 3, 0); } if (g) this.mark(g.b, 'grocery'); if (n) this.mark(n.b, 'eatery'); if (m) { this.mark(m.b, 'workshop'); this.veh(3, m.lot[0] + 1.4, m.f.dir ? m.lot[1] + 1.8 : m.lot[3] - 1.8, 0); }
      if (q) { this.mark(q.b, 'mill'); for (let k = 0; k < 2; k++) { const [x, z] = rect(q.f, q.lot[0] + 2 + k * 5, q.lot[0] + 6 + k * 5, 1, 4); this.obj('ricemat', x, z); } }
      this.one('barn', all, r.int(4, 6), 1, 5, D, E.lowfence, FARMY, 7); this.homes(all, 8); this.tower(A, R1); }
    // บ้านทุ่งใหม่
    { const mid = [...sides(R2, B - 40, B + 40)], all = [...sides(R2, 518, 654), ...lane(B, R2 - 44, R2 - 14), ...lane(B, R2 + 18, R2 + 52), ...lane(C, R2 - 48, R2 - 14)];
      const h = this.one('kidschool', mid, 9, 3, 3, D, E.lowfence, ['raintree', 'bush', 'bench', 'mango'], 8), s = this.one('salab', mid, 3, 2, 3, G, no, ['bench', 'plant', 'bench']), g = this.one('villshop', mid, 3, 1, 2, G, no, SHOPY);
      if (h) { this.mark(h.b, 'school'); const [x0, z0, x1, z1] = rect(h.f, h.lot[0] + 3, h.lot[2] - 3, 2, 7); this.obj('flag', (x0 + x1) >> 1, h.f.dir ? z0 : z1 - 1); this.obj('goal', x0, (z0 + z1) >> 1, 3); this.obj('goal', x1 - 1, (z0 + z1) >> 1, 1); } if (s) { this.call(s.b, 'ศาลากลางบ้านทุ่งใหม่', 0x6b4a2c); this.mark(s.b, 'thungmai', 'บ้านทุ่งใหม่'); } if (g) this.mark(g.b, 'grocery');
      this.one('barn', all, r.int(4, 6), 1, 5, D, E.lowfence, FARMY, 7); this.homes(all, 10); this.tower(B, R2); }
    // ไฟและป้ายหน้าหมู่บ้าน
    for (const [R, X] of [[R1, A], [R2, B]]) { for (let x = 526; x < 750; x += 26) { this.lampAt(x, R - 1, 0); const i = idx(x + 13, R + 4); if (this.has(x + 13, R + 4) && !this.bad(x + 13, R + 4)) this.obj('pole', x + 13, R + 4, 0, x); } this.obj('buoy', X + 46, R - 2, 1, 2); void hash01; void ES; }
  }
  /** ถังน้ำทรงแก้วกลางหมู่บ้าน */
  private tower(x: number, z: number): void { for (const [a, b] of [[x + 4, z - 3], [x - 4, z - 3], [x + 4, z + 6], [x - 4, z + 6], [x + 10, z - 4], [x - 12, z - 4], [x + 16, z + 6], [x + 4, z - 22], [x - 4, z - 26], [x + 4, z + 26]]) if (this.empty(a, b, a + 2, b + 2) && this.obj('wtower', a, b) > 0) { for (let q = b; q < b + 2; q++) this.occ.fill(1, idx(a, q), idx(a + 2, q)); return; } }
}
