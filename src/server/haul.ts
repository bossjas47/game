/** เสี่ยงมากได้มาก: วางตู้เซฟ ล็อกห้องด้วยประตูเหล็ก ปล่อยตัวที่ขังอยู่ข้างในตอนเปิด และให้ของค่อย ๆ กลับมาในที่ที่ไม่มีใครไปนาน
 *  ตู้เซฟกับห้องล็อกไม่ได้มากับแผนที่ เซิร์ฟเวอร์เลือกเองตอนเปิดห้อง ห้องเก่าจึงได้ด้วย โดยไม่แตะห้องที่มีคนเข้าไปแล้ว */
import { ACT, BASE_R, E, ES, MAP, OPEN, STEEL, isWin, planksOf } from '../shared/const';
import { OBJS, OT } from '../shared/defs';
import { BOOST, CELL, CRACK_R, DIGITS, FORCE_R, REFILL, SAFE, dialTime, dialed, sealed, tierAt, type Boost } from '../shared/haul';
import { backEdge } from '../shared/home';
import { def, hasTool, type Item } from '../shared/items';
import { isHome } from '../shared/plans';
import { Rng, hash, hash01 } from '../shared/rng';
import type { Op } from '../shared/state';
import { edgeClimb, edgeSolid, idx, inMap, type Building, type Obj } from '../shared/world';
import { ZKINDS, placeOf } from '../shared/zombies';
import type { Game } from './game';
import { landOf } from './spread';
import { NEST } from './turf';
import type { Corpse, Pl } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), G = Math.ceil(MAP / CELL), NOTE = OT('note');
/** จำนวนห้องล็อกกับตู้เซฟที่วางเพิ่มของแต่ละผืน: แผ่นเดิม ตัวจังหวัด ชายทะเล เขาหินและทุ่ง */
const ROOMS = [10, 16, 7, 8], SAFES = [9, 4, 4, 4];
/** ของข้างในน่าได้แค่ไหน ใช้เลือกว่าห้องไหนควรถูกล็อก */
const LURE: Record<string, number> = { guns: 10, ammo: 9, safe: 8, army: 7, med: 6, pharm: 6, electronics: 5, gadget: 5, tools: 4, hardware: 4, depot: 4, locker: 3, crate: 3, cargo: 3, parcel: 3, shop: 3, cash: 3, luggage: 3, boxes: 2, desk: 2, office: 2, drawer: 2, wardrobe: 2, clothes: 2, cooler: 2 };
/** อาคารที่น่าจะมีตู้เซฟ */
const RICH: Record<string, number> = { office: 5, portoffice: 5, armyhq: 5, police: 4, mart: 4, gasshop: 4, warehouse: 3, hardware: 3, market: 3, school: 2.5, clinic: 2.5, workshop: 2, motorshop: 2, pharmacy: 2.5, electronics: 2.5, clothes: 1.5, grocery: 2, netcafe: 1.5, coop: 4, feedmill: 4, store: 2, headman: 5, ranger: 2, health: 2 };
interface Vault { /** ขอบของประตูเหล็ก */ e: number; /** เลขห้องในแผนที่ */ r: number; /** ตัวที่ขังอยู่ข้างใน */ n: number; /** เปิดแล้ว */ on: boolean; cells: number[]; b: Building }
interface Den { r: number; cells: number[]; doors: number[]; wins: number[]; /** มีทางอื่นที่ปิดไม่ได้ */ open: boolean; objs: Obj[] }
export interface HaulSave { /** ผืนที่วางแล้ว เป็นบิต */ z: number; v: [e: number, n: number, on: number, cell: number][]; /** ช่องใหญ่ที่เพิ่งมีคนผ่าน [ช่อง, ชั่วโมงเกม] */ s?: [number, number][]; /** ตู้ที่ของกลับมาแล้วยังไม่มีใครเปิด */ b?: number[] }

export class Haul {
  vaults: Vault[] = []; private at = new Map<number, Vault>(); private room = new Map<number, Vault>(); private done = 0; private t = 0;
  /** ชั่วโมงเกมล่าสุดที่มีคนอยู่แถวช่องใหญ่นี้ */ seen = new Float32Array(G * G).fill(-1e6); back = new Set<number>(); private toldAt = -1e9;
  constructor(private g: Game, d?: HaulSave) {
    if (d) { this.done = d.z; for (const [c, h] of d.s ?? []) this.seen[c] = h; for (const id of d.b ?? []) this.back.add(id); for (const [e, n, on, c] of d.v) this.hold(e, n, !!on, c); }
    else { this.seen.fill(-1e6); for (const [key, l] of g.conts) if (key[0] === 'o' && !l.length) { const o = g.w.objs.get(+key.slice(1)); if (o) this.seen[this.cell(o.x, o.z)] = g.hour; } }
    for (let l = 0; l <= OPEN; l++) if (!(this.done & (1 << l))) { this.place(l); this.done |= 1 << l; }
  }
  private cell(x: number, z: number): number { return Math.min(G - 1, Math.max(0, (z / CELL) | 0)) * G + Math.min(G - 1, Math.max(0, (x / CELL) | 0)); }
  save(): HaulSave { const s: [number, number][] = [], h = this.g.hour; this.seen.forEach((v, c) => { if (h - v < 200) s.push([c, Math.round(v * 10) / 10]); }); return { z: this.done, v: this.vaults.map(v => [v.e, v.n, v.on ? 1 : 0, v.cells[0]]), s, ...(this.back.size ? { b: [...this.back] } : {}) }; }
  /** ของที่เซิร์ฟเวอร์วางเอง ไม่นับรวมกับของที่ผู้เล่นสร้าง */
  get props(): number { let n = 0; for (const o of this.g.added.values()) if (o.t === SAFE) n++; return n; }

  // ───────── เลือกที่ ─────────
  /** ห้องทั้งหมดของอาคาร พร้อมประตู หน้าต่าง และที่เก็บของ */
  private dens(b: Building): Den[] {
    const { w } = this.g, m = new Map<number, Den>(); for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) {
      if (!inMap(x, z)) continue; const i = idx(x, z), r = w.room[i]; if (w.bld[i] !== b.i || !r) continue; let q = m.get(r); if (!q) m.set(r, q = { r, cells: [], doors: [], wins: [], open: false, objs: [] }); q.cells.push(i);
      for (const id of w.at[i] ?? []) { const o = w.objs.get(id)!; if (!q.objs.includes(o)) q.objs.push(o); }
      for (const [dx, dz, e] of [[0, -1, i * 2], [-1, 0, i * 2 + 1], [0, 1, (i + MAP) * 2], [1, 0, (i + 1) * 2 + 1]] as const) { if (!inMap(x + dx, z + dz) || w.room[i + dx + dz * MAP] === r) continue; const k = w.getK(e); if (k === E.door) q.doors.push(e); else if (k === E.window) q.wins.push(e); else if (k !== E.wall) q.open = true; }
    } return [...m.values()];
  }
  /** ที่ที่ผู้เล่นใช้อยู่ หรือเคยเข้าไปยุ่งแล้ว */
  private busy(b: Building): boolean {
    const { g } = this, w = g.w, H = g.base?.at(), cx = b.x + b.w / 2, cz = b.z + b.d / 2; if (w.spawn.b === b.i || (H && Math.hypot(H[0] - cx, H[1] - cz) < BASE_R + 8)) return true;
    for (const p of g.pls.values()) if ((p.home && Math.hypot(p.home[0] - cx, p.home[1] - cz) < 16) || w.bld[idx(Math.floor(p.x), Math.floor(p.z))] === b.i) return true; return false;
  }
  private place(l: number): void {
    const { g } = this, w = g.w, folk = new Set<number>(), parts = g.opt.story ? g.questAt : new Map<number, string>(), L = w.buildings.filter(b => landOf(b.x + b.w / 2, b.z + b.d / 2) + 1 === l && !this.busy(b)); for (const f of g.folk?.men ?? []) folk.add(w.room[idx(Math.floor(f.p.x), Math.floor(f.p.z))]);
    const C: [number, Den, Building][] = [], far = (x: number, z: number, A: readonly { x: number; z: number }[], d: number): boolean => A.every(q => Math.hypot(q.x - x, q.z - z) > d);
    for (const b of L) for (const q of this.dens(b)) {
      if (q.doors.length !== 1 || q.open || q.cells.length < 3 || q.cells.length > 60 || q.wins.length > 5 || folk.has(q.r)) continue; const box = q.objs.filter(o => OBJS[o.t].cont && o.t !== SAFE); if (!box.length || [...q.doors, ...q.wins].some(e => g.edges.has(e)) || q.objs.some(o => o.id >= 100000 || o.t === NEST || o.t === NOTE || parts.has(o.id) || g.conts.has('o' + o.id))) continue;
      const v = box.reduce((s, o) => s + (LURE[o.loot ?? OBJS[o.t].cont!] ?? 1), 0); if (v < 3) continue; C.push([Math.min(v, 14) + tierAt(b.x, b.z) * 2.5 - q.wins.length * 1.2 - (isHome(b.kind) ? 7 : 0) + rnd(0, 8), q, b]);
    }
    C.sort((a, b) => b[0] - a[0]); const at: { x: number; z: number }[] = [], kinds = new Map<string, number>(); for (const [, q, b] of C) {
      if (at.length >= ROOMS[l]) break; const [x, z] = w.edgeMid(q.doors[0]), k = b.kind.replace(/\d+$/, ''), n = kinds.get(k) ?? 0; if (n > 2 || !far(x, z, at, 24)) continue; kinds.set(k, n + 1); at.push({ x, z }); const e = q.doors[0], t = tierAt(x, z), most = Math.max(1, Math.floor(q.cells.length / 4));
      g.setEdge(e, E.door, ES.locked | (STEEL << ES.metalShift)); for (const v of q.wins) g.setEdge(v, w.getK(v), (w.getS(v) & ES.broken) | ES.locked | (4 << ES.plankShift)); this.hold(e, Math.min(most, Math.floor(hash01(e * 7 + g.seed) * (t + 2))), false, q.cells[0]);
    }
    const S: { x: number; z: number }[] = []; for (const o of w.objs.values()) if (o.t === SAFE) S.push(o); const have = S.length, K = L.filter(b => !isHome(b.kind) || R() < .06).map(b => [(RICH[b.kind.replace(/\d+$/, '')] ?? (isHome(b.kind) ? 1.5 : .6)) * (1 + tierAt(b.x, b.z) * .25) * rnd(.4, 1.6), b] as const).sort((a, b) => b[0] - a[0]);
    for (const [, b] of K) { if (S.length - have >= SAFES[l]) break; if (!far(b.x + b.w / 2, b.z + b.d / 2, S, 30)) continue; const c = this.nook(b); if (c) { const o = g.addObj(SAFE, ...c); S.push(o); } }
  }
  /** มุมห้องที่ตั้งตู้เซฟได้: หลังชนผนัง ข้างหนึ่งชนผนังหรือของ ข้างหน้ามีที่ยืน ไม่ขวางประตู ทั้งช่องติดประตูและช่องที่เป็นทางเดียวออกจากหน้าประตู */
  private nook(b: Building): [number, number, number] | null {
    const { w } = this.g, out: [number, number, number][] = []; for (const q of this.dens(b)) {
      if (this.room.has(q.r) || q.cells.length < 4 || !(q.doors.length || q.open)) continue; const own = new Set(q.cells), step = [-MAP, 1, MAP, -1], edges = (i: number): number[] => [i * 2, (i + 1) * 2 + 1, (i + MAP) * 2, i * 2 + 1].map(e => w.getK(e));
      const choke = (i: number): boolean => step.some(d => { const n = i + d; if (!own.has(n) || w.block[n]) return false; const s = edges(n); return s.includes(E.door) && !step.some((f, j) => n + f !== i && !s[j] && own.has(n + f) && !w.block[n + f]); });
      for (const i of q.cells) {
        const x = i % MAP, z = (i / MAP) | 0; if (w.at[i]?.length || w.block[i] || w.post[i]) continue; const sides = edges(i); if (sides.some(k => k && k !== E.wall) || choke(i)) continue;
        for (let r = 0; r < 4; r++) { if (w.getK(backEdge(x, z, r)) !== E.wall) continue; const front = i + step[(r + 2) & 3], a = i + step[(r + 1) & 3], c = i + step[(r + 3) & 3], shut = (j: number, k: number): boolean => k === E.wall || !own.has(j) || !!w.block[j]; if (sides[(r + 2) & 3] || !own.has(front) || w.block[front]) continue; if (shut(a, sides[(r + 1) & 3]) || shut(c, sides[(r + 3) & 3])) out.push([x, z, r]); }
      }
    } return out.length ? out[Math.floor(R() * out.length)] : null;
  }
  /** จำห้องล็อกไว้ ห้องที่ประตูถูกรื้อหรือแผนที่เปลี่ยนไปแล้วไม่ต้องจำ */
  private hold(e: number, n: number, on: boolean, c: number): void {
    const { w } = this.g, b = w.buildings[w.bld[c] - 1], q = b && this.dens(b).find(d => d.r === w.room[c]); if (!q) return;
    const v: Vault = { e, r: q.r, n, on, cells: q.cells, b }; this.vaults.push(v); this.room.set(q.r, v); if (!on) for (const k of [e, ...q.wins]) this.at.set(k, v);
  }

  // ───────── ของข้างใน ─────────
  /** ของในที่เก็บใบนี้ดีกว่าปกติแค่ไหน */
  boost(o: Obj): Boost { const { w } = this.g, t = tierAt(o.x, o.z); if (o.t === SAFE) return sealed(t, true); const v = this.room.get(w.room[idx(o.x, o.z)]); return v ? sealed(t, false) : o.id < 100000 ? BOOST[t] : BOOST[1]; }
  /** ประตูหรือหน้าต่างบานนี้เพิ่งเปลี่ยนสภาพ ถ้าเข้าห้องได้แล้วให้ตัวข้างในออกมา */
  edge(e: number): void {
    const v = this.at.get(e); if (!v || v.on) return; const { g } = this, w = g.w, k = w.getK(e), s = w.getS(e); if (k && edgeSolid(k, s) && !edgeClimb(k, s) && !(isWin(k) && !planksOf(s))) return;
    v.on = true; for (const [q, u] of this.at) if (u === v) this.at.delete(q); const [mx, mz] = w.edgeMid(e), n = Math.round(v.n * Math.min(1.5, g.opt.zed)), C = v.cells.filter(i => !w.block[i]).map(i => [i % MAP + .5, ((i / MAP) | 0) + .5] as const).sort((a, b) => Math.hypot(b[0] - mx, b[1] - mz) - Math.hypot(a[0] - mx, a[1] - mz));
    for (let q = 0; q < n && C.length; q++) { const [x, z] = C.splice(Math.floor(R() * Math.min(C.length, 4)), 1)[0]; if (Math.hypot(x - mx, z - mz) < .9) continue; g.zeds.add(g.zeds.pickKind(placeOf(v.b.kind)), x, z, { a: Math.atan2(mx - x, mz - z) }); }
    if (C.length && hash01(v.e * 13 + 5) < .5) { const [x, z] = C[Math.floor(R() * C.length)], id = g.zeds.newId(), c: Corpse = { id, x, z, a: rnd(0, 6.28), kind: g.zeds.pickKind(placeOf(v.b.kind)), seed: id, t: Math.round(g.time * 1000), h: +(g.hour - 40).toFixed(2) }; if (ZKINDS[c.kind]) { g.corpses.set(id, c); g.all({ k: 'co+', c }); } }
    g.zeds.noise(mx, mz, 7); g.dirty = true; for (const p of g.live) if (Math.hypot(p.x - mx, p.z - mz) < 9) g.tell(p, n ? 'มีตัวขังอยู่ข้างใน ระวัง!' : 'ห้องนี้ยังไม่มีใครแตะ ของอยู่ครบ', n ? 'bad' : 'good');
  }

  // ───────── ลงมือ ─────────
  /** ดังเป็นจังหวะระหว่างงัด */
  private pound(p: Pl, x: number, z: number, t: number, r: number): void { for (let q = .7; q < t; q += 1.3) this.g.after(q, () => { if (p.job) { this.g.fx('bashm', x, z); this.g.noise(x, z, r); } }); }
  private bent(p: Pl): void { const { g } = this, i = hasTool(p.inv, 'pry'); if (!i) return; i.c = (i.c ?? 1) - 9; p.dInv = true; if (i.c <= 0) { p.inv.splice(p.inv.indexOf(i), 1); g.tell(p, 'ชะแลงหักคามือ', 'bad'); } }
  /** ตู้เซฟ */
  safe(p: Pl, o: Obj, f: Op): boolean {
    if (o.t !== SAFE || (f.op !== 'dial' && f.op !== 'crack')) return false; const { g } = this, [x, z] = g.w.objCenter(o), here = (): boolean => g.w.objs.has(o.id) && dialed(g.s, o.id) < DIGITS, set = (n: number): void => g.setOs(o.id, { ...g.s.os.get(o.id), lock: n });
    const open = (): void => { set(DIGITS); g.book.add(p, 'safe'); g.dirty = true; g.fx('safe', x, z, { r: 20 }); const key = 'o' + o.id; p.cont = key; g.showCont(key, p); };
    if (f.op === 'crack') { this.pound(p, x, z, f.t, CRACK_R); g.job(p, 'งัดตู้เซฟ', f.t, ACT.craft, () => { if (!here()) return; this.bent(p); g.noise(x, z, CRACK_R); g.fx('openm', x, z); g.xp(p, 'build', 14); open(); }); return true; }
    const turn = (): void => { const t = dialTime(g.actor(p)); for (let q = .5; q < t; q += .9) g.after(q, () => { if (p.job) g.fx('dial', x, z, { r: 7 }); }); g.job(p, `หมุนหารหัส ${dialed(g.s, o.id)}/${DIGITS}`, t, ACT.search, () => { if (!here()) return; const n = dialed(g.s, o.id) + 1; g.xp(p, 'sneak', 5); if (n >= DIGITS) { open(); return; } set(n); g.fx('digit', x, z, { r: 9 }); if (!p.dead && p.down <= 0) turn(); }); }; turn(); return true;
  }
  /** ประตูเหล็กของห้องล็อก */
  door(p: Pl, e: number, f: Op): boolean {
    if (f.op !== 'unlock' && f.op !== 'knock' && f.op !== 'force') return false; const { g } = this, w = g.w, k = w.getK(e), [x, z] = w.edgeMid(e), shut = (): boolean => w.getK(e) === k && !!(w.getS(e) & ES.locked), open = (): void => { g.book.add(p, 'vault'); g.setEdge(e, k, (w.getS(e) & ~ES.locked) | ES.open, p.id); };
    if (f.op === 'knock') { g.after(.3, () => { if (p.job) g.fx('knock', x, z, { r: 14 }); }); g.job(p, 'เคาะประตู', f.t, ACT.search, () => { g.zeds.noise(x, z, f.snd ?? 5); const v = this.at.get(e), n = v && g.opt.zed ? Math.round(v.n * Math.min(1.5, g.opt.zed)) : 0; if (n) { g.fx('scrape', x, z, { r: 14 }); g.tell(p, n > 2 ? 'มีเสียงครางหลายเสียงกับเสียงเล็บขูดประตู' : 'มีเสียงครางตอบกลับมา ข้างในมีตัวอยู่', 'warn'); } else g.tell(p, 'เงียบสนิท ไม่มีอะไรขยับข้างใน', 'good'); }); return true; }
    if (f.op === 'unlock') { g.job(p, f.n, f.t, ACT.search, () => { const i = hasTool(p.inv, 'keys'); if (!shut() || !i) return; i.c = (i.c ?? 1) - 1; if (i.c <= 0) { p.inv.splice(p.inv.indexOf(i), 1); g.tell(p, 'ลองจนกุญแจหักหมดพวงแล้ว', 'info'); } p.dInv = true; g.fx('opend', x, z, { r: 14 }); g.xp(p, 'sneak', 8); open(); }); return true; }
    this.pound(p, x, z, f.t, FORCE_R); g.job(p, 'งัดประตูเหล็ก', f.t, ACT.craft, () => { if (!shut()) return; this.bent(p); g.fx('openm', x, z); g.xp(p, 'build', 10); open(); g.noise(x, z, FORCE_R); }); return true;
  }

  // ───────── ของกลับมา ─────────
  update(dt: number): void { if ((this.t += dt) < 3) return; this.t = 0; const h = this.g.hour; for (const p of this.g.live) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) this.seen[this.cell(p.x + a * CELL, p.z + b * CELL)] = h; }
  /** ทุกชั่วโมงเกม: ตู้ของเมืองที่ว่างเปล่าและไม่มีใครผ่านไปนานพอ ค่อย ๆ มีของกลับมาทีละตู้ */
  hourly(): void {
    const { g } = this, w = g.w, [wait, p] = REFILL[g.opt.refill] ?? REFILL[0]; if (!p) return; const h = g.hour, H = g.base.at(), rests = g.turf.rests(), out: number[] = [];
    for (const [key, l] of g.conts) {
      if (key[0] !== 'o' || l.length || R() > p) continue; const id = +key.slice(1), o = id < 100000 ? w.objs.get(id) : undefined; if (!o || o.t === SAFE || this.room.has(w.room[idx(o.x, o.z)]) || !w.bld[idx(o.x, o.z)] || h - this.seen[this.cell(o.x, o.z)] < wait) continue;
      const own = (x: number, z: number, d: number): boolean => Math.hypot(o.x - x, o.z - z) < d; if ((H && own(H[0], H[1], BASE_R + 4)) || rests.some(q => own(q.x, q.z, 14)) || [...g.pls.values()].some(q => q.home && own(q.home[0], q.home[1], 16))) continue;
      const t = tierAt(o.x, o.z), got: Item[] = g.roll(o.loot ?? OBJS[o.t].cont ?? '', new Rng(hash((id * 2654435761 ^ g.seed) + Math.floor(h) * 7919)), { ...BOOST[1], none: 0 }, t > 1 ? 2 : 1); if (!got.length) continue; for (const i of got) { const s = def(i.t).spoil; if (s) i.f = h - rnd(0, s * .3); } g.conts.set(key, got); this.back.add(id); out.push(id); if (out.length >= 60) break;
    }
    if (out.length) { g.all({ k: 'fresh', o: out }); g.dirty = true; }
  }
  /** เปิดตู้ที่ของเพิ่งกลับมา: บอกให้รู้ว่าทำไม */
  looked(p: Pl, id: number): void { if (!this.back.delete(id) || this.g.time - this.toldAt < 300) return; this.toldAt = this.g.time; this.g.tell(p, 'มีคนแวะมาหลบแถวนี้ตอนเราไม่อยู่ แล้วทิ้งของไว้บ้าง', 'info'); }
}
