/** ยึดเมืองคืนทีละย่าน: วางรังกับเสาทางเข้า เผารัง ตั้งด่าน และจุดพักของทีม
 *  รังกับเสาไม่ได้มากับแผนที่ เซิร์ฟเวอร์วางเองตอนเปิดห้อง ห้องเก่าจึงได้ระบบนี้โดยไม่ทับของที่ผู้เล่นสร้างไว้ */
import { ACT, E, FL } from '../shared/const';
import { OT } from '../shared/defs';
import { needsMet, take } from '../shared/inv';
import { hasTool, type Item } from '../shared/items';
import { inCore } from '../shared/outer';
import { PLANS } from '../shared/plans';
import { Rng, hash } from '../shared/rng';
import { SAFE } from '../shared/haul';
import type { Op } from '../shared/state';
import { BURN_GAS, GATE_MEND, GATE_NEED, TURFS, gateCells, gatesOf, openTurf, turfAt, turfName, type Line, type TurfRow } from '../shared/turf';
import { idx, inMap, type Building, type Obj, type World } from '../shared/world';
import { ZS, ZT, isGhost, placeOf } from '../shared/zombies';
import { can, mul } from '../shared/perks';
import { oneIn } from './perks';
import type { Game } from './game';
import { landOf, zoneOf } from './spread';
import type { Pl, Zed } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
export const NEST = OT('nest'), POST = OT('gpost'), BLK = OT('gblk'), GRID = OT('ggrid'), REST = OT('restpt');
/** รังไหม้หมดในกี่วินาที เสียงไฟดังไกลกี่เมตร และตัวที่แห่มาแต่ละระลอกเริ่มตอนไหม้ไปแล้วกี่ % */
const BURN = 40, LOUD = 58, WAVES = [4, 34, 64];
/** อาคารที่ไม่ทำรัง: วัด ปั๊มน้ำมัน ร้านริมทาง */
const NOT = new Set(['temple', 'citywat', 'gas', 'citygas', 'eatery', 'checkpoint', 'shack', 'platform', 'traincar', 'sleepcar', 'bandstand']);
/** ย่านที่ติดกันใช้ทางเข้าและด่านเดียวกัน ปิดครั้งเดียวได้ทั้งสองย่าน */
interface Gate { l: Line; hp: number; /** เลขวัตถุของเสา */ post: number; /** ของที่ประกอบเป็นด่าน */ objs: number[]; /** เป็นทางเข้าของย่านไหนบ้าง */ of: Row[] }
interface Row { i: number; /** 0 ยังมีรัง 1 เผาแล้ว 2 สงบ */ s: number; nest: number; burn: number; wave: number; seen: boolean; g: Gate[] }
export type TurfSave = [i: number, s: number, nest: number, burn: number, seen: number, g: [hp: number, post: number, objs: number[], x: number, z: number][]][];

export class Turf {
  rows: Row[] = []; gates: Gate[] = []; /** ด่านที่แถมให้ วางหลบบ้านและรถของผู้เล่น */ private gift = new Set<Gate>(); private of = new Map<number, Row | Gate>(); private sent = ''; private t = 0; private hum = 0;
  /** พื้นที่ประชากร → [ย่าน, ส่วนของพื้นที่นั้นที่อยู่ในย่าน] */ private part = new Map<string, [number, number][]>();
  constructor(private g: Game, d?: TurfSave) {
    const share = (l: Line, r: Row): Gate => { let q = this.gates.find(k => k.l.v === l.v && Math.abs(k.l.x - l.x) < 3 && Math.abs(k.l.z - l.z) < 3); if (!q) this.gates.push(q = { l, hp: 0, post: 0, objs: [], of: [] }); q.of.push(r); return q; };
    this.rows = TURFS.flatMap((t, i): Row[] => { if (!openTurf(i)) return []; const r: Row = { i, s: 0, nest: 0, burn: 0, wave: 0, seen: false, g: [] }; r.g = gatesOf(g.w, t.r, t.soft).map(l => share(l, r)); return [r]; });
    if (Array.isArray(d)) for (const [i, s, nest, burn, seen, G] of d) { const r = this.rows.find(q => q.i === i); if (!r) continue; r.s = s; r.nest = nest; r.burn = burn; r.seen = !!seen; r.wave = WAVES.filter(v => v <= burn).length; for (const [hp, post, objs, x, z] of G) { const q = r.g.find(k => Math.abs(k.l.x - x) < 3 && Math.abs(k.l.z - z) < 3); if (q) { q.hp = hp; q.post = post; q.objs = objs; } }
      /* แผนที่กว้างขึ้นแล้วมีถนนใหม่ตัดเข้าย่านที่ยึดไว้ก่อนแล้ว: แถมด่านของทางนั้นให้ ย่านจะได้ไม่หลุด */ if (s === 2) for (const q of r.g) if (!G.some(([, , , x, z]) => Math.abs(q.l.x - x) < 3 && Math.abs(q.l.z - z) < 3)) { q.hp = 100; this.gift.add(q); } }
    this.shares(); if (g.opt.turf) this.setup(); this.publish();
  }
  get on(): boolean { return this.g.opt.turf; }
  name(r: Row): string { return turfName(this.g.w, r.i); }

  // ───────── วางของในโลก ─────────
  /** วางรัง เสา และด่านที่ควรมีแต่ยังไม่มี */
  private setup(): void {
    const { g } = this, has = (id: number): boolean => !!id && g.w.objs.has(id); this.of.clear();
    for (const q of this.gates) { if (!has(q.post)) { q.post = this.post(q.l); if (q.post) g.s.os.set(q.post, { gate: Math.ceil(q.hp) }); } q.objs = q.objs.filter(has); if (q.hp > 0 && !q.objs.length) this.raise(q); this.link(q); }
    for (const r of this.rows) {
      if (!r.s && !has(r.nest)) { r.nest = this.lair(r); r.burn = 0; r.seen = false; if (!r.nest) r.s = 1; } if (r.nest && !r.s) this.of.set(r.nest, r); this.check(r, true); const o = g.w.objs.get(r.nest); if (o && r.burn > 0) g.fire(o.x + 1, o.z + 1, 1.5, BURN * (1 - r.burn / 100) + 2, false);
    }
  }
  private link(q: Gate): void { for (const id of [q.post, ...q.objs]) if (id) this.of.set(id, q); }
  /** ชื่อย่านที่ใช้ทางเข้านี้ */
  who(q: Gate): string { return q.of.map(r => this.name(r)).join('กับ'); }
  /** เสาป้ายริมถนนข้างแนวด่าน */
  private post(l: Line): number {
    const { g } = this, w = g.w, ok = (x: number, z: number): boolean => { if (!inMap(x, z)) return false; const i = idx(x, z); return !w.at[i]?.length && !w.block[i] && !w.bld[i] && !w.under.has(i) && !w.indoor(x + .5, z + .5) && w.floor[i] !== FL.water && w.floor[i] !== FL.asphalt; };
    for (const off of [2, 3, 4, 1]) for (const e of [l.n - 1 + off, -off]) for (const d of [0, 1, -1, 2, -2, 3]) { const x = l.v ? l.x + d : l.x + e, z = l.v ? l.z + e : l.z + d; if (ok(x, z)) return g.addObj(POST, x, z, l.v).id; }
    for (let k = 0; k < l.n; k++) { const x = l.v ? l.x : l.x + k, z = l.v ? l.z + k : l.z; if (inMap(x, z) && !w.at[idx(x, z)]?.length && !w.block[idx(x, z)]) return g.addObj(POST, x, z, l.v).id; } return 0;
  }
  /** ที่ทำรัง: ในอาคารหลังใหญ่ของย่าน เดินเข้าไปถึงได้ ไม่ใกล้ฐาน ของที่ผู้เล่นสร้าง หรือบ้านเริ่มต้น */
  private lair(r: Row): number {
    const { g } = this, w = g.w, [x0, z0, x1, z1] = TURFS[r.i].r, mine = [...g.added.values()].filter(o => o.id >= 100000 && ![POST, BLK, GRID, NEST, SAFE].includes(o.t)), flag = g.base?.at(), who = [...g.pls.values()];
    const far = (x: number, z: number): boolean => x > x0 + 1 && x < x1 - 1 && z > z0 + 1 && z < z1 - 1 && Math.hypot(w.spawn.x - x, w.spawn.z - z) > 42 && (!flag || Math.hypot(flag[0] - x, flag[1] - z) > 48) && who.every(p => Math.hypot(p.x - x, p.z - z) > 32 && (!p.home || Math.hypot(p.home[0] - x, p.home[1] - z) > 32)) && mine.every(o => Math.hypot(o.x - x, o.z - z) > 13);
    /* ย่านเล็กอย่างเกาะมีแต่บ้านหลังเล็ก รอบแรกหาไม่ได้จึงยอมที่แคบลง */ for (const [least, room] of [[42, 6], [24, 4]]) {
    const L = w.buildings.filter(b => { const x = b.x + b.w / 2, z = b.z + b.d / 2; return x > x0 + 6 && x < x1 - 6 && z > z0 + 6 && z < z1 - 6 && !NOT.has(b.kind) && b.w * b.d >= least; }).map(b => [Math.sqrt(b.w * b.d) * rnd(.5, 1.5), b] as const).sort((a, b) => b[0] - a[0]);
    for (const [, b] of L) { const at = this.den(b, far, room); if (!at) continue; const o = g.addObj(NEST, at[0], at[1], 0), n = 3 + TURFS[r.i].lv * 2; for (let k = 0, t = 0; k < n * g.opt.zed && t < 80; t++) { const x = Math.floor(rnd(b.x, b.x + b.w)), z = Math.floor(rnd(b.z, b.z + b.d)); if (w.bld[idx(x, z)] !== b.i || !g.zeds.open(x, z)) continue; g.zeds.add(g.zeds.pickKind(placeOf(b.kind)), x + .5, z + .5); k++; } return o.id; } } return 0;
  }
  /** จุดว่าง 2×2 ในอาคารที่เดินจากข้างนอกเข้าไปถึง */
  private den(b: Building, far: (x: number, z: number) => boolean, room = 6): [number, number] | null {
    const { w } = this.g, X = b.x - 2, Z = b.z - 2, W = b.w + 4, D = b.d + 4, seen = new Uint8Array(W * D), Q: number[] = [], free = (x: number, z: number): boolean => inMap(x, z) && !w.block[idx(x, z)] && w.floor[idx(x, z)] !== FL.water, soft = (k: number): boolean => k === E.none || k === E.door || k === E.opening || k === E.gate || k === E.shutter || k === E.pdoor;
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if ((x === 0 || z === 0 || x === W - 1 || z === D - 1) && free(X + x, Z + z) && !w.bld[idx(X + x, Z + z)]) { seen[z * W + x] = 1; Q.push(z * W + x); }
    for (let q = 0; q < Q.length; q++) { const x = Q[q] % W, z = (Q[q] / W) | 0; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, nz = z + c, j = nz * W + nx; if (nx < 0 || nz < 0 || nx >= W || nz >= D || seen[j] || !free(X + nx, Z + nz)) continue; const m = idx(X + x, Z + z), n = idx(X + nx, Z + nz); if (!soft(a > 0 ? w.kW[n] : a < 0 ? w.kW[m] : c > 0 ? w.kN[n] : w.kN[m])) continue; seen[j] = 1; Q.push(j); } }
    const C: [number, number, number][] = []; for (let z = b.z; z < b.z + b.d - 1; z++) for (let x = b.x; x < b.x + b.w - 1; x++) {
      if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, c]) => { const i = idx(x + a, z + c); return w.bld[i] === b.i && !w.block[i] && !w.at[i]?.length && !w.post[i] && seen[(z + c - Z) * W + x + a - X]; }) || w.kW[idx(x + 1, z)] || w.kW[idx(x + 1, z + 1)] || w.kN[idx(x, z + 1)] || w.kN[idx(x + 1, z + 1)] || !far(x + 1, z + 1)) continue;
      // ไม่ขวางประตู และยังเดินรอบได้อย่างน้อยหนึ่งในสามของรอบรัง
      let open = 0, door = false; for (let k = -1; k < 3; k++) for (const [a, c] of [[k, -1], [k, 2], [-1, k], [2, k]]) if (seen[(z + c - Z) * W + x + a - X]) open++; for (const [a, c] of [[0, 0], [1, 0], [0, 2], [1, 2]]) if (![E.none, E.wall].includes(w.kN[idx(x + a, z + c)] as 0)) door = true; for (const [a, c] of [[0, 0], [0, 1], [2, 0], [2, 1]]) if (![E.none, E.wall].includes(w.kW[idx(x + a, z + c)] as 0)) door = true;
      if (open >= room && !door) C.push([x, z, open + R() * 6]);
    }
    C.sort((a, c) => c[2] - a[2]); return C.length ? [C[0][0], C[0][1]] : null;
  }

  // ───────── ประชากร ─────────
  /** พื้นที่ประชากรของจุดนี้: town ในเมืองเดิม, l0–l2 แผ่นดินใหม่, นอกนั้นชื่อเขตรอบเมือง */
  private zone(w: World, x: number, z: number): string { return inCore(x, z) ? 'town' : landOf(x, z) >= 0 ? 'l' + landOf(x, z) : zoneOf(w, x, z) || 'farm'; }
  private shares(): void {
    const { w } = this.g, tot = new Map<string, number>(), own = new Map<string, Map<number, number>>(); this.part.clear();
    for (const b of w.buildings) { const x = b.x + b.w / 2, z = b.z + b.d / 2, k = this.zone(w, x, z), n = b.w * b.d * (PLANS[b.kind]?.zomb ?? 1), i = turfAt(x, z); tot.set(k, (tot.get(k) ?? 0) + n); if (i < 0) continue; let m = own.get(k); if (!m) own.set(k, m = new Map()); m.set(i, (m.get(i) ?? 0) + n); }
    for (const [k, m] of own) this.part.set(k, [...m].map(([i, n]) => [i, n / (tot.get(k) || 1) * .94]));
  }
  /** ส่วนของประชากรที่ยังเติมได้ในพื้นที่นี้ ย่านที่สงบไม่ถูกนับ ย่านที่เผารังแล้วนับครึ่งเดียว ที่อื่นจึงไม่แน่นขึ้นมาแทน */
  left(k: string): number { if (!this.on) return 1; let n = 1; for (const [i, s] of this.part.get(k) ?? []) { const r = this.rows.find(q => q.i === i); if (r?.s) n -= s * (r.s > 1 ? 1 : .5); } return Math.max(.03, n); }
  /** ห้ามซอมบี้เกิดตรงนี้: ย่านสงบห้ามเสมอ ย่านที่เผารังแล้วแต่ยังไม่ปิดทางเข้าห้ามครึ่งหนึ่ง */
  bar(x: number, z: number): boolean { if (!this.on) return false; const i = turfAt(x, z), r = i < 0 ? undefined : this.rows.find(q => q.i === i); return !!r && (r.s > 1 || (r.s > 0 && R() < .5)); }
  calm(x: number, z: number): boolean { const i = turfAt(x, z); return this.on && i >= 0 && this.rows.find(q => q.i === i)?.s === 2; }

  // ───────── ส่งให้ทุกคน ─────────
  state(): TurfRow[] {
    if (!this.on) return []; const { w } = this.g, rests = this.rests(); return this.rows.map(r => {
      const o = r.seen && !r.s ? w.objs.get(r.nest) : undefined, q = rests.find(p => turfAt(p.x, p.z) === r.i);
      return { i: r.i, s: r.s, g: r.g.map(({ l, hp }) => [+(l.x + (l.v ? .5 : l.n / 2)).toFixed(1), +(l.z + (l.v ? l.n / 2 : .5)).toFixed(1), Math.ceil(hp / 10) * 10] as [number, number, number]), ...(o ? { n: [o.x + 1, o.z + 1] as [number, number] } : {}), ...(r.burn > 0 && !r.s ? { b: Math.floor(r.burn / 10) * 10 } : {}), ...(q ? { r: [q.x, q.z, q.id] as [number, number, number] } : {}) };
    });
  }
  /** จุดพักที่มีอยู่ */
  rests(): { id: number; x: number; z: number }[] { return [...this.g.added.values()].filter(o => o.t === REST).map(o => ({ id: o.id, x: o.x + 1, z: o.z + 1 })); }
  private publish(): void { const s = this.state(), k = JSON.stringify(s); this.g.s.turf = s; if (k === this.sent) return; const first = !this.sent; this.sent = k; if (!first) { this.g.all({ k: 'turf', s }); this.g.dirty = true; } }
  hello(p: Pl): void { this.g.to(p, { k: 'turf', s: this.g.s.turf ?? [] }); }
  save(): TurfSave { return this.rows.map(r => [r.i, r.s, r.nest, Math.round(r.burn), r.seen ? 1 : 0, r.g.map(q => [Math.round(q.hp), q.post, q.objs, q.l.x, q.l.z])]); }
  /** ของที่เซิร์ฟเวอร์วางเอง ไม่นับรวมกับของที่ผู้เล่นสร้าง */
  get props(): number { return this.of.size; }
  /** ห้องเปลี่ยนกติกา */
  shift(): void {
    if (this.on) this.setup(); else { for (const id of [...this.rows.map(r => r.nest), ...this.gates.flatMap(q => [q.post, ...q.objs])]) if (id && this.g.w.objs.has(id)) this.g.delObj(id); for (const r of this.rows) r.nest = r.burn = r.wave = 0; for (const q of this.gates) { q.post = 0; q.objs = []; } } this.publish();
  }

  // ───────── เดินเวลา ─────────
  update(dt: number): void {
    if (!this.on || (this.t += dt) < .5) return; const d = this.t, { g } = this, w = g.w; this.t = 0; this.hum -= d; const buzz = this.hum <= 0; if (buzz) this.hum = 5;
    for (const r of this.rows) {
      if (r.s) continue; const o = w.objs.get(r.nest); if (!o) continue; const x = o.x + 1, z = o.z + 1;
      if (r.burn > 0) { this.blaze(r, x, z, d); continue; }
      let near = false; for (const p of g.live) { const q = Math.hypot(p.x - x, p.z - z); if (q < 30) near = true; if (!r.seen && q < 15 && !p.veh && ((q < 9 && w.indoor(p.x, p.z) === w.indoor(x, z)) || w.los(p.x, p.z, x, z))) { r.seen = true; g.big('เจอรังซอมบี้แล้ว', `${this.name(r)} · ราดน้ำมันแล้วจุดไฟเผาได้`, 'bad'); g.all({ k: 'ping', id: p.id, x, z, t: 0 }); } }
      if (near && buzz) g.fx('nest', x, z, { r: 32 });
    }
    this.publish();
  }
  /** จุดไฟเผารัง */
  private ignite(r: Row, by: Pl | null): void {
    const { g } = this, o = g.w.objs.get(r.nest); if (!o || r.burn > 0 || r.s) return; r.burn = .1; r.wave = 0; r.seen = true; g.setOs(o.id, { nest: 0 }); g.fire(o.x + 1, o.z + 1, 1.5, BURN + 2, true); g.fx('ignite', o.x + 1, o.z + 1); g.big('รังกำลังไหม้', `${this.name(r)} · พวกมันได้ยินแล้ว ยันไว้หรือรีบถอย`, 'bad'); if (by) g.book.add(by, 'nest'); this.publish();
  }
  private blaze(r: Row, x: number, z: number, dt: number): void {
    const { g } = this, was = r.burn, lv = TURFS[r.i].lv; r.burn = Math.min(100, r.burn + dt * 100 / BURN); if (Math.floor(was / 10) !== Math.floor(r.burn / 10)) { g.setOs(r.nest, { nest: Math.floor(r.burn / 10) * 10 }); g.fx('nestb', x, z, { r: 60 }); g.noise(x, z, LOUD, 6); }
    while (r.wave < WAVES.length && r.burn >= WAVES[r.wave]) {
      r.wave++; if (!g.opt.zed) continue; const n = Math.min(18, Math.round((4 + 2 * g.live.length + 2 * lv) * [.65, 1, 1.3][g.opt.diff] * Math.min(1.2, g.opt.zed))), near = g.live.filter(p => Math.hypot(p.x - x, p.z - z) < 70); if (!near.length) continue;
      for (const q of g.zeds.spawnFar(n, x, z, 24, 40)) { q.gx = x + rnd(-3, 3); q.gz = z + rnd(-3, 3); q.mem = 40; } g.fx('horde', x, z, { r: 90 });
    }
    if (r.burn >= 100) this.ash(r, x, z);
  }
  /** รังไหม้หมด ของของคนที่ไม่รอดตกอยู่ในกองเถ้า */
  private ash(r: Row, x: number, z: number, v = 'เผา'): void {
    const { g } = this, q = new Rng(hash(r.nest * 71 ^ g.seed)), got: Item[] = []; this.of.delete(r.nest); g.delObj(r.nest); r.nest = r.burn = 0; r.s = 1; g.fx('scorch', x, z); g.fx('break', x, z);
    for (const t of ['guns', 'med', 'shop', 'tools']) got.push(...g.roll(t, q)); for (const i of got.slice(0, 7 + TURFS[r.i].lv)) g.dropItem(i, x + rnd(-1, 1), z + rnd(-1, 1));
    for (const p of g.live) if (Math.hypot(p.x - x, p.z - z) < 60) g.xp(p, 'melee', 25); const n = r.g.filter(k => k.hp <= 0).length;
    if (n) g.big(`${v}รัง${this.name(r)}แล้ว`, `ซอมบี้กลับมาน้อยลงครึ่งหนึ่ง ปิดทางเข้าอีก ${n} ทางย่านนี้จะสงบ`, 'good'); this.check(r); g.dirty = true;
  }
  /** ดูว่าย่านนี้สงบหรือยัง */
  private check(r: Row, quiet = false): void {
    const { g } = this, shut = r.g.every(q => q.hp > 0); if (r.s === 1 && shut) { r.s = 2; if (!quiet) g.big(`${this.name(r)}สงบแล้ว`, 'ซอมบี้จะไม่กลับเข้ามาอีก ตั้งจุดพักทีมได้ที่หน้าก่อสร้าง', 'good'); } else if (r.s === 2 && !shut) { r.s = 1; if (!quiet) g.say(`${this.name(r)}ไม่สงบแล้ว ซ่อมด่านที่พังก่อนพวกมันจะกลับเข้ามาเต็ม`, 'bad'); }
  }

  // ───────── ด่าน ─────────
  /** ตั้งของของด่านตามแนว ข้ามช่องที่มีของอยู่แล้ว */
  private raise(q: Gate): void { const { g } = this, w = g.w, mild = this.gift.has(q), taken = (x: number, z: number, i: number): boolean => w.under.has(i) || !!w.indoor(x + .5, z + .5) || [...g.vehs.values()].some(v => g.vehDist(v, x + .5, z + .5) < .8) || [...g.pls.values()].some(p => Math.abs(p.x - x - .5) < .9 && Math.abs(p.z - z - .5) < .9); for (const [x, z, k] of gateCells(q.l)) { if (!inMap(x, z)) continue; const i = idx(x, z); if (w.at[i]?.length || w.block[i] || w.floor[i] === FL.water || (mild && taken(x, z, i))) continue; q.objs.push(g.addObj(k ? GRID : BLK, x, z, q.l.v).id); } }
  private blocked(q: Gate, by: Pl): string {
    const { g } = this, C = gateCells(q.l); for (const v of g.vehs.values()) if (C.some(([x, z]) => g.vehDist(v, x + .5, z + .5) < .7)) return 'มีรถจอดขวางแนวด่าน'; return [...g.live, ...g.zeds.on].some(p => p !== by && C.some(([x, z, k]) => !k && Math.abs(p.x - x - .5) < .8 && Math.abs(p.z - z - .5) < .8)) ? 'มีคนยืนขวางแนวด่าน' : '';
  }
  /** ด่านเสียหาย n จุด (เต็ม 100) */
  wear(q: Gate, n: number): void {
    if (q.hp <= 0) return; const { g } = this, was = q.hp; q.hp = Math.max(0, q.hp - n); if (q.hp > 0) { if (Math.ceil(was / 10) !== Math.ceil(q.hp / 10)) { g.setOs(q.post, { gate: Math.ceil(q.hp) }); if (was > 40 && q.hp <= 40) g.say(`ด่านทางเข้า${this.who(q)}ใกล้พังแล้ว`, 'warn'); } return; }
    this.clear(q); g.setOs(q.post, { gate: 0 }); const [x, z] = this.mid(q); g.fx('break', x, z); g.say(`ด่านทางเข้า${this.who(q)}พังแล้ว`, 'bad'); for (const r of q.of) this.check(r); this.publish();
  }
  mid(q: { l: Line }): [number, number] { const l = q.l; return [l.x + (l.v ? .5 : l.n / 2), l.z + (l.v ? l.n / 2 : .5)]; }
  private clear(q: Gate): void { const { g } = this; for (const id of q.objs) { this.of.delete(id); if (g.w.objs.has(id)) g.delObj(id, true); } q.objs = []; }
  /** ซอมบี้เหยียบตะแกรง: ขาติดแล้วล้ม ด่านสึกทีละนิด */
  trap(z: Zed, o: Obj): void {
    const { g } = this; if ((z.gt ?? 0) > g.time || isGhost(z.kind)) return; z.gt = g.time + 9; const q = this.of.get(o.id); if (!q || !('l' in q)) return; const big = z.kind === ZS.brute; g.fx('grid', z.x, z.z, { r: 40 }); this.wear(q, big ? 4 : 1);
    if (g.zeds.damage(z, big ? 6 : 14, null) || big) return; g.zeds.set(z, ZT.down); z.scared = rnd(2.2, 4.2);
  }

  // ───────── คำสั่งของผู้เล่น ─────────
  /** คืน true ถ้าเป็นของในระบบนี้ */
  op(p: Pl, o: Obj, f: Op): boolean {
    const { g } = this, at = this.of.get(o.id); if (f.op === 'nestf') {
      if (at && !('l' in at)) g.job(p, f.n, f.t, ACT.craft, () => { const l = hasTool(p.inv, 'fire'); if (!l || at.burn > 0 || !g.w.objs.has(o.id) || !take(p.inv, 'gascan', BURN_GAS)) return; l.c = (l.c ?? 1) - 1; p.dInv = true; this.ignite(at, p); }); return true;
    }
    if (f.op !== 'gate' && f.op !== 'gmend' && f.op !== 'gundo') return false; if (!at || !('l' in at)) return true; const q = at, [x, z] = this.mid(q);
    const why = f.op === 'gate' ? this.blocked(q, p) : ''; if (why) { g.tell(p, why, 'warn'); return true; }
    if (f.op !== 'gundo') for (let k = 0; k < Math.max(1, f.t / .8 - 1); k++) g.after(.4 + k * .8, () => { if (p.job) { g.fx('hammer', p.x, p.z); g.zeds.noise(p.x, p.z, 13 * mul(p, 'hush', .5)); } });
    g.job(p, f.n, f.t, ACT.craft, () => {
      if (f.op === 'gundo') { if (q.hp <= 0) return; this.clear(q); q.hp = 0; g.setOs(q.post, { gate: 0 }); if (!g.opt.free) g.give(p, g.item('plank', 2)); for (const r of q.of) this.check(r); this.publish(); return; }
      if (f.op === 'gate' ? q.hp > 0 || !!this.blocked(q, p) : q.hp <= 0) return; const need = f.op === 'gate' ? GATE_NEED : GATE_MEND; if (!g.opt.free) { if (!needsMet(p.inv, need)) return; if (!can(p, 'thrift') || !oneIn(3)) for (const [i, n] of need) take(p.inv, i, n); } p.dInv = true;
      if (f.op === 'gate') { q.hp = 100; this.raise(q); this.link(q); g.xp(p, 'build', 18); g.book.add(p, 'gate'); const L = q.of.flatMap(r => { const n = r.g.filter(k => k.hp <= 0).length; return n || !r.s ? [`${this.name(r)}เหลือ${[n ? `อีก ${n} ทาง` : '', r.s ? '' : 'รังที่ต้องเผา'].filter(Boolean).join('กับ')}`] : []; }); if (L.length) g.say(`${p.name} ตั้งด่านแล้ว · ${L.join(' · ')}`, 'good'); } else { q.hp = can(p, 'mend') ? 100 : Math.min(100, q.hp + 40 + g.lv(p, 'build') * 4); g.xp(p, 'build', 6); }
      g.setOs(q.post, { gate: Math.ceil(q.hp) }); g.fx('built', x, z); for (const r of q.of) this.check(r); this.publish();
    }); return true;
  }
  /** ขวดเพลิงตกใส่รัง */
  flame(p: Pl, x: number, z: number): void { if (!this.on) return; for (const r of this.rows) { const o = r.s || r.burn ? undefined : this.g.w.objs.get(r.nest); if (o && Math.hypot(o.x + 1 - x, o.z + 1 - z) < 2.6) this.ignite(r, p); } }
  /** แรงระเบิด: รังพังทันที ด่านสึกหนัก */
  burst(p: Pl | null, x: number, z: number, d: number): void { if (!this.on) return; for (const r of this.rows) { const o = r.s ? undefined : this.g.w.objs.get(r.nest); if (!o || this.g.w.objDist(o, x, z) > d) continue; if (p && !r.burn) this.g.book.add(p, 'nest'); this.ash(r, o.x + 1, o.z + 1, 'ระเบิด'); } for (const q of this.gates) if (q.hp > 0 && q.objs.some(id => { const o = this.g.w.objs.get(id); return !!o && this.g.w.objDist(o, x, z) <= d; })) this.wear(q, 45); }
  /** เพิ่งตั้งจุดพัก */
  built(p: Pl, id: string, x: number, z: number): void { if (id !== 'restpt') return; const i = turfAt(x, z), r = this.rows.find(q => q.i === i); this.g.big('ตั้งจุดพักทีมแล้ว', `${r ? this.name(r) + ' · ' : ''}ตายแล้วเลือกเกิดใหม่ที่นี่ได้`, 'good'); void p; this.publish(); }
  gone(o: Obj): void { if (o.t === REST) this.g.after(0, () => this.publish()); }
  /** จุดพักที่เลือกเกิดใหม่ได้ */
  haven(id: number): [number, number] | null { const o = this.g.w.objs.get(id); return o && o.t === REST && (!this.on || this.calm(o.x + 1, o.z + 1)) ? [o.x + 1, o.z + 1] : null; }
}
