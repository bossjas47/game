/** จักรยาน รถเข็น และเปลหาม: ฝั่งเซิร์ฟเวอร์ */
import { ACT, FL, angTo, clamp } from '../../shared/const';
import { VEHS } from '../../shared/defs';
import { ACT3 } from '../../shared/gear/acts';
import { CART, LITTER, BIKE, cartPace, isBike, isCart, slide } from '../../shared/gear/wheels';
import { totalW, take } from '../../shared/inv';
import { T, def, itemWeight, type Item } from '../../shared/items';
import { VF, type C2S } from '../../shared/net';
import { stamCap } from '../../shared/body';
import type { Op } from '../../shared/state';
import { idx, inMap } from '../../shared/world';
import { FLAG } from '../base';
import type { Game } from '../game';
import { hurt } from '../fight';
import type { Pl, Veh } from '../types';
import type { Part, Why } from './part';

const R = Math.random, num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d), BICYCLE = VEHS.findIndex(d => d.pedal), PUSHCART = VEHS.findIndex(d => d.cart);
/** เลขรถที่สร้างระหว่างเล่น ไล่จากท้ายลงมา เลขต้น ๆ เป็นของรถในแผนที่ */
const LAST = 178;
/** ที่จอดจักรยานและรถเข็นของเมือง: ชนิดสถานที่ จำนวน (กี่ที่แรก) */
const BIKES: [string, number, number?][] = [['home', 1], ['school', 2], ['market', 1], ['temple', 1], ['village', 2], ['port', 1], ['citymkt', 1], ['techcol', 2], ['citypark', 1], ['suburb', 2], ['railsta', 1], ['nightmkt', 1], ['cityhosp', 1], ['resort', 2], ['fishvil', 1], ['nongprue', 1], ['thungmai', 1], ['scout', 1]];
const CARTS: [string, number, number?][] = [['home', 1], ['market', 2, 2], ['hardware', 1], ['citymkt', 2], ['hwstore', 1], ['cityhosp', 1], ['railsta', 1], ['port', 1], ['cannery', 1], ['works', 1, 2]];
/** คำสั่งที่ทำได้โดยไม่ต้องปล่อยรถเข็นหรือเปล */
const KEEP = new Set(['take', 'put', 'takeall', 'grab', 'drop', 'give', 'eq', 'light', 'lamp']);
interface Push { v: number; lag: number; pace: number; t: number }

export class Wheels implements Part {
  private push = new Map<Pl, Push>(); /** คนหาม → คนเจ็บ */ private haul = new Map<Pl, { t: number; lag: number; snd: number }>(); /** คนเจ็บ → คนหาม */ private lie = new Map<number, Pl>(); /** แรงของคนปั่น */ private st = new Map<Pl, number>(); private n: number;
  constructor(private g: Game, d?: { n?: number }) { this.n = Math.floor(num(d?.n)); if (!this.n) this.n = this.scatter() + 1; }
  save(): unknown { return { n: this.n }; }

  // ───────── วางรถไว้ตามเมือง ─────────
  /** ทำครั้งเดียวต่อห้อง ห้องเก่าได้ตอนโหลดครั้งแรกหลังอัปเดต */
  private scatter(): number {
    const { g } = this, w = g.w; let n = 0; const flag = [...g.added.values()].find(o => o.t === FLAG);
    const put = (k: number, x: number, z: number, r0: number, r1: number): void => { const s = this.spot(x, z, r0, r1, k); if (s && this.make(k, s[0], s[1], s[2], Math.round(VEHS[k].hp * (.55 + R() * .45)))) n++; };
    if (flag) { put(BICYCLE, flag.x, flag.z, 10, 34); put(PUSHCART, flag.x, flag.z, 10, 34); }
    for (const [k, L] of [[BICYCLE, BIKES], [PUSHCART, CARTS]] as const) for (const [at, many, of = 1] of L) { const P = w.places.filter(p => p.k === at).slice(0, of); if (!P.length) continue; for (let i = 0; i < many; i++) { const p = P[i % P.length]; put(k, p.x, p.z, 6, at === 'home' ? 26 : 34); } }
    return n;
  }
  /** ที่โล่งนอกอาคารใกล้จุดนี้ */
  private spot(x0: number, z0: number, r0: number, r1: number, k: number): [number, number, number] | null {
    const { g } = this, w = g.w, L = VEHS[k].hl; for (let i = 0; i < 160; i++) {
      const t = R() * 6.283, r = r0 + R() * (r1 - r0) * (i < 60 ? .6 : 1), x = x0 + Math.sin(t) * r, z = z0 + Math.cos(t) * r, a = Math.round(R() * 4) * 1.5708 + (R() - .5) * .3, X = Math.floor(x), Z = Math.floor(z); if (!inMap(X - 2, Z - 2) || !inMap(X + 2, Z + 2)) continue; let ok = true;
      for (let j = -1; j <= 1 && ok; j++) for (let q = -1; q <= 1; q++) { const c = idx(X + q, Z + j), f = w.floor[c]; if (w.bld[c] || w.block[c] || w.at[c]?.length || f === FL.water || f === FL.paddy || (i < 90 && f === FL.asphalt)) { ok = false; break; } } if (!ok) continue;
      for (const o of [-L, 0, L]) { const px = x + Math.sin(a) * o, pz = z + Math.cos(a) * o, [mx, mz] = w.move(px, pz, 0, 0, .34); if (Math.hypot(mx - px, mz - pz) > .02) ok = false; } if (!ok) continue; for (const v of g.vehs.values()) if (Math.hypot(v.x - x, v.z - z) < VEHS[v.k].hl + L + .4) { ok = false; break; } if (ok) return [x, z, a];
    } return null;
  }
  private make(k: number, x: number, z: number, a: number, hp: number, flat = false): Veh | null {
    const { g } = this; let id = LAST; while (id > g.w.vehs.length && g.vehs.has(id)) id--; if (id <= g.w.vehs.length) return null; const v: Veh = { id, k, c: Math.floor(R() * 8), x: +x.toFixed(2), z: +z.toFixed(2), a, hp, fuel: 0, key: true, seats: VEHS[k].seats.map(() => 0), fl: 0, bat: 0, flat, v: 0, steer: 0, budget: 0, noise: 0, smoke: 0 }; g.vehs.set(id, v); return v;
  }

  // ───────── วาง เก็บ ซ่อม ขึ้นขี่ ─────────
  hear(p: Pl, m: C2S): boolean {
    const { g } = this; switch (m.o) {
      case 'wput': { const i = p.inv.find(q => q.u === num(m.id)); if (i) this.place(p, i); return true; }
      case 'unpush': case 'setdown': this.free(p); return true;
      case 'carry': this.lift(p, Math.floor(num(m.id))); return true;
    } void g; return false;
  }
  private place(p: Pl, i: Item): void {
    const { g } = this, d = def(i.t), k = d.id === 'bicycle' ? BICYCLE : d.id === 'pushcart' ? PUSHCART : -1; if (k < 0) return; if (p.veh || p.up || p.sleep) { g.tell(p, 'ลงมายืนบนพื้นก่อน', 'warn'); return; } const s = Math.sin(p.a), c = Math.cos(p.a), [x, z] = g.w.move(p.x, p.z, s * 1.05, c * 1.05, .34), X = Math.floor(x), Z = Math.floor(z);
    if (Math.hypot(x - p.x, z - p.z) < .6 || !inMap(X, Z) || g.w.floor[idx(X, Z)] === FL.water || [...g.vehs.values()].some(v => g.vehDist(v, x, z) < .3)) { g.tell(p, 'ที่ตรงนี้แคบไป หันไปทางโล่ง ๆ', 'warn'); return; }
    let a = p.a; if (k === BICYCLE) for (const t of [p.a + 1.5708, p.a]) { a = t; if ([-.6, .6].every(o => { const px = x + Math.sin(t) * o, pz = z + Math.cos(t) * o, [mx, mz] = g.w.move(x, z, px - x, pz - z, .2); return Math.hypot(mx - px, mz - pz) < .15; })) break; }
    g.job(p, 'วาง' + d.n, .7, ACT.search, () => { const at = p.inv.indexOf(i); if (at < 0) return; const v = this.make(k, x, z, a, Math.max(1, Math.round(VEHS[k].hp * (1 - (i.d ?? 0)))), !!i.j); if (!v) { g.tell(p, 'ในเมืองมีรถเยอะเกินไปแล้ว เก็บคันอื่นก่อน', 'warn'); return; } if (--i.n <= 0) p.inv.splice(at, 1); p.dInv = p.dPub = true; g.vehMsg(v); g.fx('wdown', x, z, { r: 18 }); });
  }
  veh(p: Pl, v: Veh, f: Op): boolean {
    const { g } = this, d = VEHS[v.k]; if (!d.box) return false;
    if (f.op.startsWith('seat:')) { const n = Number(f.op.slice(5)); g.job(p, n ? 'ซ้อนท้าย' : 'ขึ้นจักรยาน', f.t, ACT.search, () => { if (v.seats[n] || p.veh || Math.abs(v.v) > 2 || v.hp <= 0 || g.vehs.get(v.id) !== v) return; this.free(p); v.seats[n] = p.id; p.veh = v.id; p.seat = n; p.x = v.x; p.z = v.z; p.light = false; g.vehMsg(v); g.fx('wup', v.x, v.z, { r: 14 }); if (!n) g.tell(p, 'ดันจอยเบา ๆ ปั่นได้เรื่อย ๆ ดันสุดปั่นเร็วแต่เหนื่อย', 'info'); }); return true; }
    if (f.op === 'cont') { const key = 'v' + v.id; p.cont = key; g.showCont(key, p); g.fx('pick', v.x, v.z, { r: 14 }); return true; }
    if (f.op === 'push') { g.job(p, f.n, f.t, ACT.search, () => this.grip(p, v)); return true; }
    if (f.op === 'wfix') { g.job(p, f.n, f.t, ACT.craft, () => { if (g.vehs.get(v.id) !== v || !take(p.inv, 'scrap', 1)) return; p.dInv = true; if (v.flat) v.flat = false; else v.hp = Math.min(d.hp, v.hp + d.hp * (.45 + g.lv(p, 'mech') * .05)); g.vehMsg(v); g.xp(p, 'mech', 8); g.fx('wrench', v.x, v.z); }); return true; }
    if (f.op === 'wtake') { if ((g.conts.get('v' + v.id)?.length ?? 0) > 0) { g.tell(p, 'เอาของข้างในออกก่อน ถึงจะเก็บใส่เป้ได้', 'warn'); return true; } const w = def(T(d.pedal ? 'bicycle' : 'pushcart')).w; if (totalW(p.inv, p.eq) + w > g.cap(p) * 1.5) { g.tell(p, `หนัก ${w} กก. แบกไม่ไหว เอาของในเป้ออกก่อน`, 'warn'); return true; } g.job(p, f.n, f.t, ACT.search, () => { if (g.vehs.get(v.id) !== v || v.seats.some(Boolean) || g.conts.get('v' + v.id)?.length) return; for (const [q, P] of this.push) if (P.v === v.id) this.free(q); this.gone(v); const it = g.item(d.pedal ? 'bicycle' : 'pushcart', 1); if (v.hp < d.hp) it.d = +(1 - v.hp / d.hp).toFixed(2); if (v.flat) it.j = 1; g.give(p, it); g.fx('wup', v.x, v.z, { r: 14 }); }); return true; }
    return false;
  }
  private gone(v: Veh): void { const { g } = this; g.spill('v' + v.id, v.x, v.z); g.vehs.delete(v.id); g.all({ k: 'v-', id: v.id }); g.dirty = true; }
  /** จักรยานหรือรถเข็นโดนชนโดนทุบ */
  bump(v: Veh, dmg: number): void {
    const { g } = this, was = v.hp; if (was <= 0 || dmg <= 0) return; v.hp = Math.max(0, was - dmg); if (v.hp <= 0) { g.fx('wrench', v.x, v.z, { r: 26 }); for (const id of [...v.seats]) { const q = g.body(id); if (q) { g.exitVeh(q); g.tell(q, 'จักรยานพังแล้ว ต้องใช้ประแจกับเศษเหล็กซ่อม', 'bad'); } } for (const [q, P] of this.push) if (P.v === v.id) { this.free(q); g.tell(q, 'รถเข็นพังแล้ว ต้องใช้ประแจกับเศษเหล็กซ่อม', 'bad'); } } if (v.hp <= 0 || Math.floor(was / 20) !== Math.floor(v.hp / 20)) g.vehMsg(v);
  }
  /** ปั่นชนของแข็ง s = เมตรต่อวินาที */
  crash(p: Pl, v: Veh, s: number): void {
    const { g } = this; this.bump(v, (s - 2) ** 2 * .8); g.fx('wdown', v.x, v.z, { r: 20 }); g.noise(v.x, v.z, 6 + s); if (s > 5.2 && R() < .3 + (s - 5.2) * .2) for (const id of [...v.seats]) { const q = g.body(id); if (q) this.fall(q, v); } void p;
  }
  /** ล้มจากจักรยาน */
  fall(q: Pl, v: Veh): void { const { g } = this; g.exitVeh(q); g.tell(q, 'ล้มจากจักรยาน!', 'bad'); hurt(g, q, 5, 'fall', 'ล้มจากจักรยาน', v.x, v.z); }

  // ───────── เข็นรถเข็น ─────────
  private grip(p: Pl, v: Veh): void {
    const { g } = this; if (g.vehs.get(v.id) !== v || !isCart(v.k) || v.hp <= 0 || p.veh || p.up || p.down > 0 || p.dead) return; for (const P of this.push.values()) if (P.v === v.id) { g.tell(p, 'มีเพื่อนเข็นอยู่', 'warn'); return; } if (g.vehDist(v, p.x, p.z) > 2.1) return;
    g.stop(p); this.free(p); g.gear?.drop(p); p.a = angTo(v.x - p.x, v.z - p.z); const P: Push = { v: v.id, lag: -1.2, pace: 0, t: 0 }; this.push.set(p, P); this.tellPace(p, P); g.fx('wup', v.x, v.z, { r: 14 });
  }
  private tellPace(p: Pl, P: Push): void { const { g } = this, v = g.vehs.get(P.v)!, D = VEHS[v.k], kg = (g.conts.get('v' + v.id) ?? []).reduce((a, i) => a + itemWeight(i), 0), k = Math.round(cartPace(kg, D.cap) * 100); if (k === P.pace) return; P.pace = k; g.to(p, { k: 'gear', o: 'push', id: v.id, n: k, x: v.x, z: v.z, a: +p.a.toFixed(3) }); }
  /** ปล่อยรถเข็นหรือวางเปลลง */
  free(p: Pl): void {
    const { g } = this; if (this.push.delete(p)) g.to(p, { k: 'gear', o: 'push', id: 0 }); const H = this.haul.get(p); if (!H) return; this.haul.delete(p); this.lie.delete(H.t); g.to(p, { k: 'gear', o: 'haul', id: 0 }); const q = g.body(H.t); if (q) { q.budget = 3; g.to(q, { k: 'gear', o: 'lie', id: 0, x: q.x, z: q.z }); g.to(q, { k: 'tp', x: q.x, z: q.z }); } g.fx('litter', p.x, p.z, { r: 14 });
  }

  // ───────── หามเปล ─────────
  private lift(p: Pl, id: number): void {
    const { g } = this, q = g.body(id), ok = (): boolean => !!q && q.down > 0 && !q.dead && !this.lie.has(id) && !p.veh && !p.up && p.down <= 0 && !p.dead && Math.hypot(q.x - p.x, q.z - p.z) < 2.5 && g.w.reach(p.x, p.z, q.x, q.z) && p.inv.some(i => i.t === T('stretcher'));
    if (!q || q === p) return; if (!p.inv.some(i => i.t === T('stretcher'))) { g.tell(p, 'ต้องมีเปลหาม', 'warn'); return; } if (!ok()) { g.tell(p, this.lie.has(id) ? 'มีคนหามอยู่แล้ว' : 'เข้าใกล้อีกหน่อย', 'warn'); return; }
    p.a = angTo(q.x - p.x, q.z - p.z); g.job(p, `อุ้ม${q.name}ขึ้นเปล`, 1.1, ACT.revive, () => { if (!ok()) return; this.free(p); g.gear?.drop(p); p.a = angTo(p.x - q.x, p.z - q.z); this.haul.set(p, { t: id, lag: -1, snd: 0 }); this.lie.set(id, p); g.to(p, { k: 'gear', o: 'haul', id, a: +p.a.toFixed(3) }); g.to(q, { k: 'gear', o: 'lie', id: p.id }); g.tell(q, `${p.name}กำลังหามคุณออกไป`, 'good'); g.fx('litter', q.x, q.z, { r: 14 }); });
  }
  /** ทุกคนเห็นว่าในรถมีของมากน้อยแค่ไหน (ใช้ช่องแบตเตอรี่ซึ่งรถสองแบบนี้ไม่มี) */
  private loads(): void { const { g } = this; for (const v of g.vehs.values()) { const D = VEHS[v.k]; if (!D.box) continue; const c = g.conts.get('v' + v.id), kg = c?.length ? c.reduce((a, i) => a + itemWeight(i), 0) : 0, n = kg ? Math.max(5, Math.min(100, Math.ceil(kg / D.cap * 20) * 5)) : 0; if (n !== v.bat) { v.bat = n; g.vehMsg(v); } } }
  /** คนเจ็บบนเปลหมดแรงช้าลง */
  ease(p: Pl): number { return this.lie.has(p.id) ? LITTER.calm : 1; }

  // ───────── ทุกรอบ ─────────
  update(dt: number): void {
    const { g } = this; if (g.tickN % 20 === 7) this.loads();
    for (const [p, P] of this.push) {
      const v = g.vehs.get(P.v); if (!v || !p.conn || p.dead || p.down > 0 || p.veh || p.sleep || p.up || !g.pls.has(p.id)) { this.free(p); continue; } const [x, z] = slide(g.w, v.x, v.z, p.x, p.z, p.a, 7 * dt), l = Math.hypot(p.x + Math.sin(p.a) * CART.reach - x, p.z + Math.cos(p.a) * CART.reach - z), sp = Math.hypot(x - v.x, z - v.z) / dt; v.x = x; v.z = z; v.a = p.a; v.v = Math.min(3, sp);
      P.lag = l > CART.slip ? P.lag + dt : Math.min(P.lag + dt, 0); if (P.lag > .7) { this.free(p); g.tell(p, 'รถเข็นติด หลุดมือไปแล้ว', 'warn'); continue; } P.t -= dt; if (P.t <= 0) { P.t = .9; this.tellPace(p, P); if (sp > .5) g.zeds.noise(v.x, v.z, 4 + (1 - P.pace / 100) * 9); }
    }
    for (const [p, H] of this.haul) {
      const q = g.body(H.t); if (!q || !p.conn || p.dead || p.down > 0 || p.veh || p.sleep || p.up || q.down <= 0 || q.dead || !g.pls.has(p.id)) { this.free(p); continue; } const [x, z] = slide(g.w, q.x, q.z, p.x, p.z, p.a, 6 * dt, -LITTER.back, .27), l = Math.hypot(p.x - x, p.z - z); q.x = x; q.z = z; q.a = p.a + Math.PI; q.budget = 3; H.lag = l > LITTER.slip ? H.lag + dt : 0; if (H.lag > .7) { this.free(p); g.tell(p, 'เปลติดของ เลยต้องวางลงก่อน', 'warn'); continue; }
      H.snd -= dt; if (H.snd <= 0 && p.spd > .4) { H.snd = .9; g.zeds.noise(p.x, p.z, 4); }
    }
  }
  /** คนปั่นจักรยาน: แรง เสียงโซ่ กระดิ่ง */
  step(p: Pl, dt: number): void {
    const { g } = this, v = p.veh && p.seat === 0 ? g.vehs.get(p.veh) : undefined; if (!v || !isBike(v.k)) { if (this.st.size) this.st.delete(p); return; }
    const e = clamp(Math.abs(v.v) / VEHS[v.k].top, 0, 1), was = this.st.get(p) ?? p.s.st, net = BIKE.rest - (BIKE.rest + BIKE.tire) * e * e * (v.seats[1] ? BIKE.pillion : 1) * (v.flat ? 1.5 : 1) * (1 - g.lv(p, 'fit') * .04) * (totalW(p.inv, p.eq) > g.cap(p) ? 1.25 : 1); p.s.st = clamp(Math.min(p.s.st, was) + net * dt, 0, stamCap(p.s)); this.st.set(p, p.s.st);
    if (e > .55 && R() < dt * .25) g.xp(p, 'fit', 1); if (g.tickN % 18 === p.id % 18) { if (v.fl & VF.horn) g.noise(v.x, v.z, 15); else if (e > .15) g.zeds.noise(v.x, v.z, 3 + e * 1.5); }
  }
  bar(p: Pl, m: C2S): boolean {
    if (p.veh) { const v = this.g.vehs.get(p.veh); if (!v || !VEHS[v.k].box) return false; if (m.k === 'crash') { const s = clamp(num(m.v), 0, 12); if (p.seat === 0 && s > 2.4 && this.g.time >= v.smoke) { v.smoke = this.g.time + .4; this.crash(p, v, s); } return true; } return m.k === 'engine'; }
    const P = this.push.get(p), H = this.haul.get(p); if (!P && !H) return false; if (KEEP.has(String(m.k))) { if (H && (m.k === 'drop' || m.k === 'give')) { const i = p.inv.find(q => q.u === num(m.u)); if (i && i.t === T('stretcher')) this.free(p); } return false; }
    if (m.k === 'op') { const o = String(m.o), q = String(m.op); if (o === 'edge' && (q === 'open' || q === 'close')) return false; if (P && o === 'veh' && num(m.id) === P.v && q === 'cont') return false; } this.free(p); return false;
  }
  still(p: Pl): boolean { return this.lie.has(p.id); }
  /** โดนกัดยังไม่ปล่อยมือ โดนจับ ล้ม จะสู้ หรือขึ้นรถถึงปล่อย */
  drop(p: Pl, why: Why): void { if (why === 'hurt') return; if (this.push.has(p) || this.haul.has(p)) this.free(p); const c = this.lie.get(p.id); if (c && why !== 'down') this.free(c); }
  act(p: Pl): number { return this.push.has(p) ? ACT3.push : this.haul.has(p) ? ACT3.haul : this.lie.has(p.id) ? ACT3.lie : 0; }
}
