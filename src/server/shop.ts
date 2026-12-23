/** รถพุ่มพวง: ตารางมาเยือน ขับเข้ามาตามถนน จอดขาย รับซื้อ รับสั่งของ หลบซอมบี้ และขับหนีเมื่อโดนทำร้าย
 *  รถคันนี้ไม่อยู่ใน g.vehs จึงขับไม่ได้ ค้นไม่ได้ พังไม่ได้ และไม่ถูกบันทึกเป็นรถของเมือง */
import { carPush } from '../shared/defs';
import { FL, MAP, angDiff, angTo, clamp } from '../shared/const';
import { depthAt } from '../shared/flood';
import { count, put, take } from '../shared/inv';
import { def, type Melee } from '../shared/items';
import { VF, type C2S } from '../shared/net';
import { Rng, hash } from '../shared/rng';
import { CATALOG, DRIVER, ORDERS, SELLER, SH, SHOP_R, TRUCK, baht, buyAt, deposit, firstVisit, loadUp, nextVisit, sellFor, sellWhy, type OrderS, type ShopS } from '../shared/shop';
import { edgeSolid, idx, inMap } from '../shared/world';
import { ZT, isGhost } from '../shared/zombies';
import { FAR } from './flow';
import { vehS, type Game } from './game';
import type { Pl, Veh } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), any = <X>(l: readonly X[]): X => l[Math.floor(R() * l.length)];
const ROAD = new Set<number>([FL.asphalt, FL.dirt, FL.concrete, FL.gravel]), D8: [number, number, number][] = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
/** จอดนานกี่ชั่วโมงเกม ความเร็วสูงสุด (ม./วิ) และระยะที่ถือว่าพ้นสายตา */
const STAY = 4, TOP = 7.5, SIGHT = 46;
/** เงินที่ลุงพกมาซื้อของต่อรอบ */
const PURSE = 3000;
type P2 = [number, number];
const SAY = {
  hi: ['มาแล้วจ้า ของสด ของแห้ง เลือกได้เลย', 'ผักสด ปลาสด ขนมก็มีนะ', 'เชิญ ๆ ดูก่อนได้ ไม่ซื้อไม่ว่า', 'วันนี้ของเยอะ มาดูเร็ว'],
  talk: ['ขับมาแต่เช้า ถนนโล่งดี ไม่มีใครแย่งเลน', 'ผักนี่ปลูกเองที่แคมป์ท้ายเขื่อน', 'เพลงนี้เปิดมาสิบปีแล้ว ยังไม่เบื่อเลย', 'มีของเหลือก็เอามาขายได้ น้ารับหมด ยกเว้นของเน่า', 'อยากได้อะไรหายาก สั่งไว้ รอบหน้าเอามาให้', 'รถคันนี้รอดมาได้เพราะไม่เคยจอดนาน', 'แคมป์โน้นเขาฝากถามว่ามีไข่สดบ้างไหม', 'กินข้าวกันหรือยัง อย่าลืมกินน้ำด้วยนะ'],
  rain: ['ฝนตกแบบนี้ระวังเป็นหวัดนะ น้ามีเสื้อกันฝนบ้างบางรอบ', 'ถนนลื่น เดินดี ๆ นะ'], flood: ['ข่าวว่าน้ำเหนือกำลังมา ยกของขึ้นที่สูงไว้ก่อนนะ', 'น้ำมาเมื่อไหร่น้าเข้ามาไม่ได้นะ ตุนของไว้หน่อย'], siege: ['ผ่านมาเห็นพวกมันรวมกันเยอะเลย คืนนี้ปิดบ้านดี ๆ', 'ได้ยินเสียงฝูงใหญ่แต่ไกล คืนนี้อย่าออกไปไหนนะ'],
  shut: ['พวกมันมา! ปิดก่อน ๆ', 'หลบก่อนนะ เดี๋ยวค่อยขายต่อ'], back: ['ไปหมดแล้วใช่ไหม… เอ้า ขายต่อ', 'ขอบใจมาก เลือกของต่อได้เลย'], bye: ['ไปก่อนนะ เดี๋ยวแวะมาใหม่', 'ขายดี ๆ แล้วเจอกันรอบหน้า'], mad: ['เฮ้ย! อย่าทำรถน้า!', 'พอเลย น้าไปละ!'], thank: ['ขอบใจจ้า', 'อุดหนุนกันเรื่อย ๆ นะ', 'ของดีเลยนะนั่น'], mute: ['ปิดก็ได้ เงียบ ๆ ดีเหมือนกัน'], loud: ['เอ้า เปิดเพลงหน่อย คึกคักดี'],
};

export class Shop {
  st: number = SH.away; /** ชั่วโมงเกมที่จะมาครั้งหน้า */ next: number; to = 0; k = 1; cash = PURSE; shut = false; mute = false; /** มาแล้วกี่รอบ */ n = 0; l: [number, number][] = []; w: [number, number][] = []; o: OrderS[] = [];
  v: Veh; p: Pl; /** จุดที่จอด */ at: [number, number, number] = [0, 0, 0]; private path: P2[] = []; private len: number[] = []; private s = 0; private back = false; private t = 0; private wait = 0; private song = 0; private clear = 0; private said = new Map<number, number>(); private sent = ''; private late = 0;
  constructor(private g: Game) {
    this.next = firstVisit(g.hour, R()); this.v = { id: TRUCK, k: 0, c: 4, x: 0, z: 0, a: 0, hp: 700, fuel: 40, key: false, seats: [0, 0, 0, 0, 0, 0, 0, 0], fl: 0, bat: 100, v: 0, steer: 0, budget: 0, noise: 0, smoke: 0 };
    const u = g.uid; this.p = g.make(DRIVER, SELLER.name, 0, SELLER.look); g.uid = u; this.p.inv = []; this.p.eq = { main: 0, head: 0, body: 0, bag: 0 };
  }

  // ───────── ให้ส่วนอื่นถาม ─────────
  /** รถอยู่ในเมืองให้เห็นได้ */
  get here(): boolean { return this.st !== SH.away; }
  /** คนขับยืนขายอยู่ข้างรถ */
  get out(): boolean { return this.st === SH.open && !this.shut; }
  state(): ShopS { const q = (n: number): number => +n.toFixed(1), open = this.st === SH.open || this.st === SH.come; return { st: this.st, x: q(this.at[0]), z: q(this.at[1]), to: q(this.to), next: this.n && !this.here ? q(this.next) : 0, shut: this.shut, mute: this.mute, k: this.k, cash: this.cash, l: open ? this.l : [], w: open ? this.w : [], o: this.o }; }
  private push(): void { const s = this.state(), k = JSON.stringify(s); if (k === this.sent) return; this.sent = k; this.g.all({ k: 'shop', s }); }
  hello(p: Pl): void { if (this.here) this.g.to(p, { k: 'v', v: vehS(this.v) }); this.g.to(p, { k: 'shop', s: this.state() }); }
  private say(m: string, r = 26): void { const { g, v } = this; this.p.talk = g.time; for (const q of g.pls.values()) if (q.conn && (q.x - v.x) ** 2 + (q.z - v.z) ** 2 < r * r) g.to(q, { k: 'chat', id: DRIVER, n: SELLER.name, m }); }
  /** ทำไมตอนนี้รถมาหรืออยู่ต่อไม่ได้ ('' = ได้) */
  why(x?: number, z?: number): string {
    const { g } = this; if (!g.opt.shop) return 'off'; if (g.s.q.done || g.s.q.eta) return 'end'; if (g.base.on || g.base.tense) return 'siege'; if (g.gang.act?.k === 1 || g.gang.warned) return 'gang'; if (g.night > .7 || g.hod < 6) return 'night';
    return x !== undefined && z !== undefined && depthAt(g.s, x, z) > 12 ? 'flood' : '';
  }

  // ───────── เวลา ─────────
  update(dt: number): void {
    const { g } = this; if (!g.live.length) return; this.t += dt; if (this.t >= .5) { this.t -= .5; this.slow(); } if (this.path.length) this.drive(dt);
  }
  private slow(): void {
    const { g, v } = this, h = g.hour;
    if (this.st === SH.away) { if (h >= this.next) this.come(); }
    else if (this.st === SH.open) {
      const why = this.why(v.x, v.z); if (why || h >= this.to) { this.leave(why); this.push(); return; } this.danger();
      if (!this.shut) {
        if (!this.mute && g.time > this.song) { this.song = g.time + 7; g.zeds.noise(v.x, v.z, 15); } if (g.hod > 17.4) v.fl |= VF.lights;
        for (const p of g.live) { const d = Math.hypot(p.x - v.x, p.z - v.z); if (d < 7 && (this.said.get(p.id) ?? 0) < this.n) { this.said.set(p.id, this.n); this.say(any(SAY.hi)); const o = this.o.find(q => q.p === p.id && q.ok); if (o) g.tell(p, `ของที่สั่งไว้มาแล้ว: ${def(o.t).n} ไปรับที่รถพุ่มพวงได้เลย`, 'good'); break; } }
        const q = g.live.filter(p => p.down <= 0).sort((a, b) => Math.hypot(a.x - this.p.x, a.z - this.p.z) - Math.hypot(b.x - this.p.x, b.z - this.p.z))[0]; if (q && Math.hypot(q.x - this.p.x, q.z - this.p.z) < 5) this.p.a = angTo(q.x - this.p.x, q.z - this.p.z); if (this.p.anim && g.time > this.p.animEnd) this.p.anim = 0;
      }
    } else if (this.st === SH.go && !this.path.length) { // ไม่มีทางออก รอจนไม่มีใครเห็นแล้วค่อยหายไป
      this.late += .5; if (this.late > 90 || !g.live.some(p => Math.hypot(p.x - v.x, p.z - v.z) < SIGHT)) this.gone();
    }
    this.push();
  }
  /** ซอมบี้เข้ามาใกล้: ปิดผ้าใบหลบอยู่ในรถจนกว่าจะไป */
  private danger(): void {
    const { g, v } = this, r = this.shut ? 12 : 9; let near = false; for (const z of g.zeds.list) if (z.st !== ZT.dead && (z.x - v.x) ** 2 + (z.z - v.z) ** 2 < r * r && (!isGhost(z.kind)) && (Math.hypot(z.x - v.x, z.z - v.z) < 4 || g.w.los(z.x, z.z, v.x, v.z))) { near = true; break; }
    if (near) { this.clear = 0; if (!this.shut) { this.say(any(SAY.shut)); this.shut = true; g.fx('closem', v.x, v.z, { r: 26 }); } } else if (this.shut && (this.clear += .5) >= 3) { this.shut = false; this.stand(); this.say(any(SAY.back)); g.fx('openm', v.x, v.z, { r: 26 }); }
  }

  // ───────── หาที่จอดและทางวิ่ง ─────────
  /** รถทั้งคันผ่านช่องนี้ได้ */
  private fits(x: number, z: number): boolean {
    const { w } = this.g; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = z + j; if (!inMap(a, b)) return false; const k = idx(a, b), f = w.floor[k]; if (w.block[k] || w.post[k] || w.bld[k] || f === FL.water || f === FL.paddy) return false; if (i > -1 && w.kW[k] && edgeSolid(w.kW[k], w.sW[k])) return false; if (j > -1 && w.kN[k] && edgeSolid(w.kN[k], w.sN[k])) return false; }
    return !this.cars.some(q => (q[0] - x - .5) ** 2 + (q[1] - z - .5) ** 2 < 9);
  }
  private cars: P2[] = [];
  private road(x: number, z: number): boolean { return inMap(x, z) && ROAD.has(this.g.w.floor[idx(x, z)]) && this.fits(x, z); }
  /** ที่จอดข้างทาง: ใกล้ธงฐานไม่เกิน 60 เมตร ไม่มีก็แถวตลาด คืนตำแหน่งกับทิศ */
  spot(): [number, number, number][] {
    const { g } = this, w = g.w, fl = g.base.at(), mk = w.places.find(p => p.k === 'market') ?? { x: w.spawn.x, z: w.spawn.z }; this.cars = [...g.vehs.values()].map(v => [v.x, v.z]); const out: { q: [number, number, number]; s: number }[] = [];
    for (const [c, r0, r1, far] of [...(fl ? [[fl, 7, 60, false] as const] : []), [[mk.x, mk.z] as P2, 0, 60, true] as const]) {
      const cx = Math.floor(c[0]), cz = Math.floor(c[1]), ways = g.folk.ways.to(c[0], c[1], g.time); for (let z = cz - r1; z <= cz + r1; z++) for (let x = cx - r1; x <= cx + r1; x++) {
        const d = Math.hypot(x - cx, z - cz); if (d > r1 || d < r0 || !inMap(x, z) || !ROAD.has(w.floor[idx(x, z)]) || w.bld[idx(x, z)] || (x + z) & 1) continue; if (depthAt(g.s, x + .5, z + .5) > 6) continue; const reach = far || d > 38 || ways.at(x, z) !== FAR; if (!reach) continue;
        for (const v of [true, false]) { const ok = v ? [-2, 0, 2].every(i => this.fits(x, z + i)) : [-2, 0, 2].every(i => this.fits(x + i, z)); if (!ok) continue; const curb = [2, 3, -2, -3].some(i => { const a = v ? x + i : x, b = v ? z : z + i; return inMap(a, b) && !ROAD.has(w.floor[idx(a, b)]); }); let run = 0; for (const s of [1, -1]) for (let i = 3; i < 14; i++) if (this.road(v ? x : x + i * s, v ? z + i * s : z)) run++; else break; if (run < 8) continue; out.push({ q: [x + .5, z + .5, v ? 0 : Math.PI / 2], s: Math.abs(d - (far ? 12 : 16)) + (curb ? 0 : 14) - run * .3 }); }
      }
      if (out.length) break;
    }
    return out.sort((a, b) => a.s - b.s).filter((q, i, l) => !l.slice(0, i).some((o, j) => j < 40 && Math.hypot(o.q[0] - q.q[0], o.q[1] - q.q[1]) < 6)).slice(0, 8).map(o => o.q);
  }
  /** ทางถนนจากจุดนี้ออกไปจนพ้นสายตาทุกคน เรียงจากจุดเริ่มออกไป */
  private way(x0: number, z0: number, shun?: P2): P2[] | null {
    const { g } = this, ps = g.live, from = new Map<number, number>(), dist = new Map<number, number>(), s = idx(x0, z0), Q: number[][] = [[s]]; dist.set(s, 0); from.set(s, -1); let best = -1, bs = -1e9, seen = 0; if (!this.fits(x0, z0)) return null;
    for (let d = 0; d < 1400 && d < Q.length && seen < 9000; d++) for (const i of Q[d] ?? []) {
      if (dist.get(i) !== d) continue; seen++; const x = i % MAP, z = (i / MAP) | 0; if (d >= 380) { let nd = 1e9; for (const p of ps) nd = Math.min(nd, Math.hypot(p.x - x, p.z - z)); const q = Math.min(nd, SIGHT + 4) * 10 - Math.abs(d - 700) * .12; if (q > bs) { bs = q; best = i; } if (nd > SIGHT + 2 && d >= 700) { d = 1e9; break; } }
      for (const [ax, az, c] of D8) { const X = x + ax, Z = z + az; if (shun && (X - shun[0]) ** 2 + (Z - shun[1]) ** 2 < 9) continue; const j = idx(X, Z), n = d + c; if (!inMap(X, Z) || (dist.get(j) ?? 1e9) <= n || !this.road(X, Z) || depthAt(g.s, X + .5, Z + .5) > 20) continue; dist.set(j, n); from.set(j, i); (Q[n] ??= []).push(j); }
    }
    if (best < 0) return null; const P: P2[] = []; for (let i = best; i >= 0; i = from.get(i)!) P.push([i % MAP + .5, ((i / MAP) | 0) + .5]); return this.smooth(P.reverse());
  }
  /** ดึงเส้นให้ตรงแล้วลบมุมให้โค้ง */
  private smooth(P: P2[]): P2[] {
    const line = (a: P2, b: P2): boolean => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .6); for (let i = 0; i <= n; i++) if (!this.fits(Math.floor(a[0] + (b[0] - a[0]) * i / n), Math.floor(a[1] + (b[1] - a[1]) * i / n))) return false; return true; }; let Q: P2[] = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = Math.min(P.length - 1, i + 26); while (j > i + 1 && !line(P[i], P[j])) j--; Q.push(P[j]); i = j; }
    for (let k = 0; k < 2; k++) { const N: P2[] = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const [a, b] = Q[i], [c, d] = Q[i + 1], l = Math.hypot(c - a, d - b), t = Math.min(.25, 2.4 / (l || 1)); if (i) N.push([a + (c - a) * t, b + (d - b) * t]); if (i < Q.length - 2) N.push([c - (c - a) * t, d - (d - b) * t]); } N.push(Q[Q.length - 1]); Q = N; } return Q;
  }
  private follow(P: P2[]): void { this.path = P; this.len = [0]; for (let i = 1; i < P.length; i++) this.len.push(this.len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.s = 0; this.wait = 0; }
  private on(s: number): P2 { const { path: P, len: L } = this, q = clamp(s, 0, L[L.length - 1]); let i = 1; while (i < P.length - 1 && L[i] < q) i++; const t = (q - L[i - 1]) / (L[i] - L[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; }

  // ───────── มาและไป ─────────
  /** ถึงเวลาแล้ว: หาที่จอดและขับเข้ามา ไม่ได้ก็เลื่อนไป */
  come(): void {
    const { g, v } = this, h = g.hour, later = (n: number): void => { this.next = h + n; const d = this.next % 24; if (d > 14.6 || d < 8.5) this.next = nextVisit(h, R(), 1); }; if (g.hod > 15 || g.hod < 8) { later(1); return; } const why = this.why(); if (why) { later(why === 'off' || why === 'end' ? 24 : rnd(1, 2)); return; }
    for (const [x, z, a] of this.spot()) {
      const X = Math.floor(x), Z = Math.floor(z); for (const s of R() < .5 ? [1, -1] : [-1, 1]) {
        const dx = a ? s : 0, dz = a ? 0 : s, px = X - dx * 5, pz = Z - dz * 5; if (![1, 2, 3, 4, 5].every(i => this.fits(X - dx * i, Z - dz * i))) continue; const W = this.way(px, pz, [X, Z]); if (!W) continue;
        this.at = [x, z, angTo(dx, dz)]; this.follow([...W.reverse(), [x, z]]); this.st = SH.come; this.back = false; this.n++; this.to = h + STAY; this.cash = PURSE + 400 * Math.max(0, g.live.length - 1); this.mute = this.shut = false; this.k = Math.max(1, +(this.k - .1).toFixed(2)); this.late = 0;
        const L = loadUp(new Rng(hash(g.seed ^ this.n * 7919) ^ 0x5a17)); this.l = L.l; this.w = L.w; for (const o of this.o) o.ok = true; [v.x, v.z] = this.path[0]; v.a = this.head(0); v.v = 0; v.fl = VF.engine; g.all({ k: 'v', v: vehS(v) }); g.say('ได้ยินเสียงเพลงรถพุ่มพวงแว่วมาแต่ไกล', 'good'); g.dirty = true; this.push(); return;
      }
    }
    later(2);
  }
  private head(s: number): number { const a = this.on(s - 1.2), b = this.on(s + 1.2); return angTo(b[0] - a[0], b[1] - a[1]) + (this.back ? Math.PI : 0); }
  /** ขับไปตามเส้น หยุดบีบแตรเมื่อมีคนขวาง ซอมบี้ที่ขวางโดนชนกระเด็น */
  private drive(dt: number): void {
    const { g, v } = this, L = this.len[this.len.length - 1], left = L - this.s, dir = this.back ? -1 : 1, s = Math.sin(v.a) * dir, c = Math.cos(v.a) * dir; let max = Math.min(this.back ? 3 : TOP, Math.sqrt(2 * 2.6 * Math.max(0, left)) + (this.st === SH.come ? .35 : 2));
    let block = false; for (const p of g.live) { if (p.up) continue; const dx = p.x - v.x, dz = p.z - v.z, f = dx * s + dz * c, w = Math.abs(dx * c - dz * s); if (f > 0 && f < 3.4 + Math.abs(v.v) * .9 && w < (p.veh ? 2 : 1.25)) { block = true; break; } }
    if (block && this.wait < 25) { this.wait += dt; max = 0; } v.fl = block && this.wait % 2.4 < .5 && this.wait > .4 ? v.fl | VF.horn : v.fl & ~VF.horn; const sp = Math.abs(v.v), n = clamp(max, sp - 9 * dt, sp + 3 * dt); if (n < sp - .02) v.fl |= VF.brake; else v.fl &= ~VF.brake; v.fl |= VF.engine; v.v = n * dir; this.s += n * dt; [v.x, v.z] = this.on(this.s); if (n > .05) v.a += clamp(angDiff(v.a, this.head(this.s)), -2.4 * dt, 2.4 * dt);
    if (n > 1.5) for (const z of [...g.zeds.list]) { const dx = z.x - v.x, dz = z.z - v.z, f = dx * s + dz * c, w = dx * c - dz * s; if (f > 0 && f < 2.9 && Math.abs(w) < 1.2 && !isGhost(z.kind) && z.st !== ZT.down) { g.zeds.damage(z, 8, null, { kd: 1, push: 4, ax: s * .4 + c * Math.sign(w || 1), az: c * .4 - s * Math.sign(w || 1) }); g.fx('carhit', z.x, z.z, { b: 4 }); } }
    if (this.s < L - .06 && !(this.st === SH.come && this.s > L - .25 && n < .3)) return; this.path = []; v.v = 0; if (this.st === SH.come) this.park(); else this.gone();
  }
  private park(): void {
    const { g, v } = this; [v.x, v.z] = [this.at[0], this.at[1]]; this.at[2] = v.a; v.fl = 0; this.st = SH.open; this.to = Math.min(Math.max(this.to, g.hour + 3.2), g.hour - g.hod + 18.7); this.song = g.time + 3; this.stand(); g.all({ k: 'v', v: vehS(v) });
    const fl = g.base.at(), h = Math.round(this.to % 24), near = fl && Math.hypot(fl[0] - v.x, fl[1] - v.z) < 62 ? 'ใกล้ฐาน' : 'แถวตลาด'; g.say(`รถพุ่มพวงจอดขายของ${near} อยู่ถึงราว ${h} โมง ดูที่จอดในแผนที่`, 'good'); g.dirty = true; this.push();
  }
  /** คนขับลงมายืนข้างรถด้านที่โล่ง */
  private stand(): void {
    const { g, v, p } = this, c = Math.cos(v.a), s = Math.sin(v.a), L: P2[] = [[1.5, -.6], [-1.5, -.6], [1.5, .6], [-1.5, .6], [0, -3.1], [1.5, -1.8], [-1.5, -1.8]], free = (x: number, z: number): boolean => g.zeds.open(Math.floor(x), Math.floor(z)) && g.w.ray(v.x, v.z, x, z, edgeSolid) < 0, walk = (q: P2): boolean => ROAD.has(g.w.floor[idx(Math.floor(q[0]), Math.floor(q[1]))]);
    const all = L.map(([a, b]): P2 => [v.x + a * c + b * s, v.z - a * s + b * c]).filter(q => free(q[0], q[1])), q = all.find(o => !walk(o)) ?? all[0] ?? [v.x + 1.5 * c, v.z - 1.5 * s]; p.x = q[0]; p.z = q[1]; p.a = angTo(p.x - v.x, p.z - v.z); p.anim = 0;
  }
  leave(why = ''): void {
    const { g, v } = this; if (this.st !== SH.open) { if (this.st === SH.come) { this.st = SH.go; this.path = this.path.slice(); } return; } this.st = SH.go; this.shut = false; this.late = 0; this.say(any(why === 'mad' ? SAY.mad : SAY.bye), 40); if (why !== 'mad') g.say(why === 'siege' || why === 'gang' ? 'รถพุ่มพวงรีบไปก่อน แถวนี้จะไม่ปลอดภัยแล้ว' : 'รถพุ่มพวงไปแล้ว อีกวันสองวันจะแวะมาใหม่', 'info');
    this.next = nextVisit(g.hour, R(), why === 'mad' ? 3 : 2); this.cars = [...g.vehs.values()].map(q => [q.x, q.z]); const X = Math.floor(v.x), Z = Math.floor(v.z), dx = Math.round(Math.sin(v.a)), dz = Math.round(Math.cos(v.a)); this.back = false; v.fl = VF.engine | (g.hod > 17.4 ? VF.lights : 0);
    const at = (s: number): P2[] | null => { for (const n of [5, 4, 3]) if (Array.from({ length: n }, (_, i) => i + 1).every(i => this.fits(X + dx * s * i, Z + dz * s * i))) { const W = this.way(X + dx * s * n, Z + dz * s * n, [X, Z]); if (W) return W; } return null; }; let W = at(1); if (!W) { W = at(-1); this.back = !!W; } if (W) this.follow([[v.x, v.z], ...W]); else this.path = []; g.dirty = true;
  }
  /** รถจอดอยู่ ซอมบี้ต้องเดินอ้อม ไม่ทะลุตัวรถ */
  bump(z: { id: number; x: number; z: number }, step: number): void { if (this.st === SH.away || Math.abs(this.v.v) > 1.5) return; const c = carPush(this.v, z.x, z.z, .3, z.id & 1 ? 1 : -1); if (c) [z.x, z.z] = this.g.w.move(z.x, z.z, c[0] - z.x + c[2] * step, c[1] - z.z + c[3] * step, .27); }
  private gone(): void { this.path = []; this.st = SH.away; this.l = []; this.w = []; this.shut = false; this.v.v = 0; this.v.fl = 0; this.g.all({ k: 'v-', id: TRUCK }); this.g.dirty = true; this.push(); }

  // ───────── โดนทำร้าย ─────────
  /** ตกใจขับหนี รอบหน้าขายแพงขึ้น ไม่มีของตกให้เก็บ */
  mad(p: Pl): void { const { g } = this; if (this.st !== SH.open) return; this.k = Math.min(2, +(this.k + .35).toFixed(2)); g.say(`${p.name} ทำให้คนขับรถพุ่มพวงตกใจหนีไป รอบหน้าของจะแพงขึ้น`, 'bad'); this.leave('mad'); this.push(); }
  /** กำลังสู้กับซอมบี้ข้างรถไม่นับว่าทำร้าย */
  private busy(): boolean { const { v } = this; return !this.out || this.g.zeds.list.some(z => (z.x - v.x) ** 2 + (z.z - v.z) ** 2 < 100); }
  struck(p: Pl, M: Melee): void { if (this.busy()) return; const d = Math.hypot(this.p.x - p.x, this.p.z - p.z), hit = d < M.range + .3 && Math.abs(angDiff(p.a, angTo(this.p.x - p.x, this.p.z - p.z))) < .8, car = this.g.vehDist(this.v, p.x + Math.sin(p.a) * M.range * .7, p.z + Math.cos(p.a) * M.range * .7) <= 0; if (hit || car) this.mad(p); }
  shot(p: Pl, L: number[]): void {
    if (this.busy()) return; const { v } = this; if (Math.hypot(v.x - p.x, v.z - p.z) > 45) return; for (let i = 0; i < L.length; i += 2) { const dx = L[i] - p.x, dz = L[i + 1] - p.z, n = Math.hypot(dx, dz) || 1, t = clamp(((this.p.x - p.x) * dx + (this.p.z - p.z) * dz) / (n * n), 0, 1); if (Math.hypot(p.x + dx * t - this.p.x, p.z + dz * t - this.p.z) < .4) { this.mad(p); return; } for (let q = 0; q <= n; q += .4) if (this.g.vehDist(v, p.x + dx * q / n, p.z + dz * q / n) <= 0) { this.mad(p); return; } }
  }
  flame(p: Pl, x: number, z: number): void { if (!this.busy() && this.g.vehDist(this.v, x, z) < 2.8) this.mad(p); }

  // ───────── ซื้อขาย ─────────
  /** ปุ่มที่คนขับ */
  op(p: Pl, name: string): void { if (Math.hypot(p.x - this.v.x, p.z - this.v.z) < SHOP_R + 1 && name === 'talk') this.answer(p, { k: 'shop', o: 'talk' }); }
  answer(p: Pl, m: C2S): void {
    const { g, v } = this, o = String(m.o), t = Math.floor(Number(m.t)), n = clamp(Math.floor(Number(m.n)) || 1, 1, 9999); if (p.dead || p.down > 0 || p.veh || p.sleep) return; if (this.st !== SH.open) { g.tell(p, this.st === SH.away || this.st === SH.go ? 'รถพุ่มพวงไปแล้ว' : 'รอให้รถจอดก่อน', 'warn'); return; }
    if (g.vehDist(v, p.x, p.z) > SHOP_R - 1.5) { g.tell(p, 'เดินเข้าไปใกล้รถก่อน', 'warn'); return; } if (o === 'mute') { this.mute = !this.mute; this.say(any(this.mute ? SAY.mute : SAY.loud)); this.push(); return; } if (this.shut) { g.tell(p, 'น้าโก๋ปิดผ้าใบหลบซอมบี้อยู่ ไล่มันไปก่อน', 'warn'); return; }
    if (o === 'talk') { if (g.time < this.p.talk + 2.5) return; const f = g.s.tide, S = g.plan.siege - g.hour; this.say(S > 0 && S < 16 && R() < .7 ? any(SAY.siege) : f && f.m > 0 && R() < .7 ? any(SAY.flood) : g.rain > .3 && R() < .5 ? any(SAY.rain) : any(SAY.talk)); return; }
    if (o === 'buy') this.buy(p, t, n); else if (o === 'sell') this.sell(p, Math.floor(Number(m.u)), n); else if (o === 'order') this.order(p, t); else if (o === 'take') this.fetch(p, t); else return;
    this.push();
  }
  private done(p: Pl): void { const { g } = this; p.dInv = p.dPub = true; g.fx('pick', p.x, p.z, { p: p.id, r: 12 }); g.dirty = true; if (R() < .22 && g.time > this.p.talk + 6) this.say(any(SAY.thank)); }
  /** ส่งของให้ แยกกองตามที่ซ้อนได้ */
  private hand(p: Pl, t: number, n: number): void { const d = def(t), st = d.st ?? 1; for (let q = n; q > 0; q -= st) this.g.give(p, this.g.item(d.id, Math.min(st, q))); }
  private buy(p: Pl, t: number, n: number): void {
    const { g } = this, r = this.l.find(q => q[0] === t); if (!r || r[1] <= 0) { g.tell(p, 'ของหมดแล้ว', 'warn'); return; } const at = buyAt(t, this.k), have = count(p.inv, 'baht'), q = Math.min(n, r[1], def(t).st ? 9999 : 5, Math.floor(have / at)); if (q < 1) { g.tell(p, `เงินไม่พอ ${def(t).n} ราคา ${baht(at)}`, 'warn'); return; }
    if (!take(p.inv, 'baht', at * q)) return; r[1] -= q; this.cash += at * q; this.hand(p, t, q); g.tell(p, `ซื้อ${def(t).n}${q > 1 ? ` ×${q}` : ''} จ่าย ${baht(at * q)}`, 'good'); this.done(p);
  }
  private sell(p: Pl, u: number, n: number): void {
    const { g } = this, it = p.inv.find(q => q.u === u); if (!it) return; const why = sellWhy(it, g.hour, p.eq); if (why) { g.tell(p, why, 'warn'); return; } const w = this.w.find(q => q[0] === it.t); let q = Math.min(n, it.n), b = sellFor(it, q, g.hour, w?.[1] ?? 0); if (b > this.cash) { while (q > 1 && sellFor(it, q, g.hour, w?.[1] ?? 0) > this.cash) q = q >> 1; b = sellFor(it, q, g.hour, w?.[1] ?? 0); if (b > this.cash) { g.tell(p, 'เงินในรถไม่พอรับซื้อชิ้นนี้แล้ว รอรอบหน้านะ', 'warn'); return; } }
    if (b < 1) { g.tell(p, 'ชิ้นเดียวไม่มีราคา ขายทีละหลายชิ้น', 'warn'); return; } const nm = def(it.t).n; if (q >= it.n) p.inv.splice(p.inv.indexOf(it), 1); else it.n -= q; if (w) w[1] = Math.max(0, w[1] - q); this.cash -= b; put(p.inv, g.item('baht', b)); g.tell(p, `ขาย${nm}${q > 1 ? ` ×${q}` : ''} ได้ ${baht(b)}`, 'good'); this.done(p);
  }
  private order(p: Pl, t: number): void {
    const { g } = this; if (!CATALOG.includes(t)) return; if (this.o.filter(q => q.p === p.id).length >= ORDERS) { g.tell(p, `สั่งค้างไว้ได้คนละ ${ORDERS} อย่าง`, 'warn'); return; } const v = buyAt(t, this.k), d = deposit(v); if (!take(p.inv, 'baht', d)) { g.tell(p, `เงินไม่พอมัดจำ ต้องมี ${baht(d)}`, 'warn'); return; }
    this.o.push({ t, p: p.id, n: p.name, d, v, ok: false }); g.tell(p, `สั่ง${def(t).n}แล้ว มัดจำ ${baht(d)} รอบหน้าจ่ายอีก ${baht(v - d)}`, 'good'); this.done(p);
  }
  private fetch(p: Pl, t: number): void {
    const { g } = this, o = this.o.find(q => q.p === p.id && q.t === t && q.ok); if (!o) return; if (!take(p.inv, 'baht', o.v - o.d)) { g.tell(p, `ต้องจ่ายส่วนที่เหลืออีก ${baht(o.v - o.d)}`, 'warn'); return; } this.o.splice(this.o.indexOf(o), 1); this.hand(p, t, 1); g.tell(p, `ได้รับ${def(t).n}ที่สั่งไว้แล้ว`, 'good'); this.done(p);
  }

  // ───────── บันทึก/โหลด ─────────
  save(): object { const r = (n: number): number => +n.toFixed(2); return { next: r(this.next), n: this.n, k: this.k, o: this.o, ...(this.st === SH.come || this.st === SH.open ? { at: this.at.map(r), to: r(this.to), cash: this.cash, mute: this.mute, l: this.l, w: this.w } : {}) }; }
  /** เซฟเก่าไม่มีส่วนนี้ อ่านไม่ออกก็เริ่มตารางใหม่ รถที่กำลังเข้ามาตอนบันทึกถือว่าจอดแล้ว */
  load(d: Record<string, unknown> | undefined): void {
    if (!d || typeof d !== 'object') return; const { g, v } = this, num = (q: unknown, k: number): number => (typeof q === 'number' && Number.isFinite(q) ? q : k), pair = (q: unknown): [number, number][] => (Array.isArray(q) ? q.filter(i => Array.isArray(i) && i.length === 2 && def(i[0]) && num(i[1], -1) >= 0) as [number, number][] : []); this.next = num(d.next, this.next); this.n = num(d.n, 0); this.k = clamp(num(d.k, 1), 1, 2);
    this.o = (Array.isArray(d.o) ? d.o as OrderS[] : []).filter(q => q && def(q.t) && num(q.v, 0) > 0 && num(q.d, -1) >= 0 && Number.isInteger(q.p)); const at = d.at; if (!Array.isArray(at) || at.length !== 3 || !at.every(q => Number.isFinite(q)) || !inMap(Math.floor(at[0]), Math.floor(at[1]))) return;
    this.at = at as [number, number, number]; [v.x, v.z, v.a] = this.at; this.st = SH.open; this.to = num(d.to, g.hour + 1); this.cash = num(d.cash, PURSE); this.mute = !!d.mute; this.l = pair(d.l); this.w = pair(d.w); this.stand(); for (const p of g.pls.values()) this.said.set(p.id, this.n);
  }
}
