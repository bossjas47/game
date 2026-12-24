/** บ้านของเรา (ฝั่งเซิร์ฟเวอร์): ย้ายและยกเครื่องเรือน ปูพื้น มุงหลังคา ทาสี เขียนป้าย ย้อนกลับชิ้นล่าสุด */
import { ACT, E, MAP, angTo } from '../shared/const';
import { OBJS, OT, footprint } from '../shared/defs';
import { COLORS, HOLD, MAX_NOTE, MAX_OBJ, NOTE_LEN, WRITES, applyHome, asBuild, backEdge, furnItem, heavy, isFurn, isMine, layerOf, liftAs, moveTime, paintAt, propped, tileOf, tileWhy, tough, type HomeMsg, type HomeS } from '../shared/home';
import { take, totalW } from '../shared/inv';
import { T, def } from '../shared/items';
import type { C2S } from '../shared/net';
import { BUILDS, type Build } from '../shared/recipes';
import { buildWhy, gasOf, haste } from '../shared/state';
import { idx, inMap, type Obj } from '../shared/world';
import { FLAG, SPOT } from './base';
import { text, type Game } from './game';
import { can, mul } from '../shared/perks';
import { oneIn } from './perks';
import type { Pl } from './types';

const int = (v: unknown, d = -1): number => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? n : d; };
const face = (p: Pl, x: number, z: number): void => { if (Math.hypot(x - p.x, z - p.z) > .1) p.a = angTo(x - p.x, z - p.z); };
const HPOST = OT('hpost'), UNDO_T = 90;
/** งานล่าสุดของแต่ละคน ย้อนกลับได้ */
interface Last { t: number; x: number; z: number; need: [string, number][]; obj?: number; edge?: number; kind?: number; tiles?: { roof: boolean; l: number[]; was: number[]; k: number } }

export class Home {
  private last = new Map<number, Last>();
  constructor(private g: Game) {}

  // ───────── เก็บและส่ง ─────────
  state(): HomeS {
    const w = this.g.w, r: number[] = []; if (w.roofs) for (let i = 0; i < w.roof.length; i++) if (w.roof[i]) r.push(i, w.roof[i]);
    return { f: [...w.under.keys()].flatMap(i => [i, w.floor[i]]), r, p: [...w.paint].flat(), b: [...w.tints].filter(q => q[1][0] || q[1][1]).flatMap(([b, q]) => [b, q[0], q[1]]), t: [...w.notes] };
  }
  private get empty(): boolean { const w = this.g.w; return !(w.under.size || w.roofs || w.paint.size || w.tints.size || w.notes.size); }
  hello(p: Pl): void { if (!this.empty) this.g.to(p, { k: 'home', s: this.state() }); }
  save(): HomeS | undefined { return this.empty ? undefined : this.state(); }
  load(d?: Partial<HomeS>): void {
    const w = this.g.w, N = w.floor.length, list = (a: unknown, n: number, ok: (q: number[]) => boolean): number[] => { const out: number[] = []; if (Array.isArray(a)) for (let i = 0; i + n <= a.length; i += n) { const q = a.slice(i, i + n).map(v => int(v)); if (ok(q)) out.push(...q); } return out; }; if (!d) return;
    applyHome(w, { k: 'home', s: { f: list(d.f, 2, q => q[0] >= 0 && q[0] < N && q[1] >= 0 && q[1] < 12), r: list(d.r, 2, q => q[0] >= 0 && q[0] < N && q[1] > 0 && q[1] < 4), p: list(d.p, 2, q => q[0] >= 0 && q[0] < N * 2 && !!COLORS[q[1]]), b: list(d.b, 3, q => !!w.buildings[q[0]] && q[1] >= 0 && q[1] <= COLORS.length && q[2] >= 0 && q[2] <= COLORS.length), t: Array.isArray(d.t) ? d.t.filter(q => Array.isArray(q) && WRITES.has(OBJS[w.objs.get(q[0])?.t ?? 0].id)).map(q => [q[0], text(q[1], NOTE_LEN)]) : [] } });
  }
  /** เปลี่ยนโลกแล้วบอกทุกคน */
  private set(m: HomeMsg): void { applyHome(this.g.w, m); this.g.all(m); this.g.dirty = true; }

  // ───────── คำสั่งจากหน้าจอ ─────────
  /** คืน true ถ้าเป็นเรื่องของบ้าน */
  act(p: Pl, m: C2S): boolean {
    switch (m.k) {
      case 'mv': case 'setf': case 'note': case 'undo': break; default: return false;
    }
    if (p.veh || p.sleep) return true; if (p.up) { this.g.tell(p, 'อยู่บนหอคอย ต้องลงไปก่อน', 'warn'); return true; } const x = int(m.x), z = int(m.z), r = int(m.r, 0) & 3;
    if (m.k === 'mv') this.move(p, int(m.id), x, z, r); else if (m.k === 'setf') this.setDown(p, int(m.u), x, z, r); else if (m.k === 'note') this.write(p, int(m.id), text(m.t, NOTE_LEN)); else this.undo(p); return true;
  }
  /** ปุ่มบนของ คืน true ถ้าจัดการแล้ว */
  op(p: Pl, id: number, name: string): boolean {
    if (name === 'mv' || name === 'note') return true; if (name !== 'lift') return false; const o = this.g.w.objs.get(id); if (o && !p.veh && !p.up) this.lift(p, o); return true;
  }
  /** งานในหน้าก่อสร้างที่ไม่ใช่การวางของทีละชิ้น หรือของในห้องเต็มแล้ว คืน true ถ้าไม่ต้องทำต่อ */
  make(p: Pl, m: C2S): boolean {
    const b = BUILDS.find(q => q.id === m.id); if (!b || p.veh || p.up) return false; if (b.on === 'tile') { this.tile(p, b, int(m.x), int(m.z), int(m.r, 0)); return true; } if (b.on === 'paint') { this.paint(p, int(m.e), int(m.c, -1), !!(int(m.r, 0) & 1)); return true; }
    const f = this.full(b.on === 'edge'); if (f) this.g.tell(p, f, 'warn'); return !!f;
  }
  /** ของที่ผู้เล่นสร้างหรือย้ายเต็มห้องหรือยัง กันเซฟบวมและมือถือรับไม่ไหว */
  private full(edge = false): string { const { g } = this; let n = g.added.size - g.turf.props - (g.haul?.props ?? 0) - g.tidied; if (n < MAX_OBJ && edge) for (const [k] of g.edges.values()) if (isMine(k)) n++; return n >= MAX_OBJ ? `ของที่สร้างในเมืองนี้เต็ม ${MAX_OBJ.toLocaleString('en')} ชิ้นแล้ว รื้อที่ไม่ใช้ก่อน` : ''; }

  // ───────── ย้าย ยก วางลง ─────────
  /** มีคนใช้ของชิ้นนี้อยู่ หรือของอยู่ในสภาพที่ขยับไม่ได้ */
  private busy(p: Pl, o: Obj): string {
    const { g } = this, w = g.w; for (const q of g.pls.values()) { if (q !== p && q.conn && q.cont === 'o' + o.id) return `${q.name} กำลังเปิดอยู่`; if (q.sleep && w.objDist(o, q.x, q.z) < .1) return 'มีคนนอนอยู่'; if (q.up === o.id) return 'มีคนอยู่บนหอคอย'; }
    return o.t === FLAG && g.base.on ? 'กำลังโดนบุก ย้ายฐานไม่ได้' : g.s.os.get(o.id)?.gen?.on ? 'ต้องดับเครื่องก่อน' : '';
  }
  /** วางของชนิด t ตรงนี้ได้ไหม hold = ชิ้นที่กำลังย้ายอยู่ */
  private spot(p: Pl, t: number, x: number, z: number, r: number, hold = 0): string {
    const { g } = this, d = OBJS[t], [fw, fd] = footprint(d, r); let why = ''; HOLD.id = hold; try { why = buildWhy(g.s, g.actor(p), asBuild(t), x, z, r, -1, p.x, p.z); } finally { HOLD.id = 0; }
    return why || (d.solid && [...g.zeds.list, ...g.live].some(q => q !== p && q.x > x - .3 && q.x < x + fw + .3 && q.z > z - .3 && q.z < z + fd + .3) ? 'มีคนยืนขวางอยู่' : '') || (d.solid && [...g.vehs.values()].some(v => { for (let q = z; q < z + fd; q++) for (let c = x; c < x + fw; c++) if (g.vehDist(v, c + .5, q + .5) < .5) return true; return false; }) ? 'มีรถจอดขวางอยู่' : '');
  }
  private move(p: Pl, id: number, x: number, z: number, r: number): void {
    const { g } = this, w = g.w, o = w.objs.get(id); if (!o) { g.tell(p, 'ของชิ้นนี้ไม่อยู่แล้ว', 'warn'); return; }
    const why = (): string => (!heavy(o.t) ? 'ของชิ้นนี้ติดอยู่กับที่' : w.objDist(o, p.x, p.z) > 3.2 || !w.reachObj(o, p.x, p.z) ? 'ไกลของที่จะย้ายเกินไป' : this.busy(p, o) || this.spot(p, o.t, x, z, r, id)), t = why(); if (t) { g.tell(p, t, 'warn'); return; }
    const [fw, fd] = footprint(OBJS[o.t], r); face(p, x + fw / 2, z + fd / 2); if (p.job) g.stop(p); p.cont = '';
    const mt = moveTime(o.t, g.lv(p, 'fit')); g.job(p, 'ย้าย' + OBJS[o.t].n, g.opt.free ? haste(mt) : mt, ACT.search, () => { if (w.objs.get(id) !== o) return; const q = why(); if (q) { g.tell(p, q, 'warn'); return; } this.shift(o, x, z, r); g.fx('built', x + fw / 2, z + fd / 2, { r: 18 }); });
  }
  /** ของชิ้นเดิม เลขเดิม ของข้างในอยู่ครบ แค่ไปอยู่ที่ใหม่ */
  shift(o: Obj, x: number, z: number, r: number): void {
    const { g } = this, w = g.w, [ow, od] = footprint(OBJS[o.t], o.r), was = { x: o.x, z: o.z, r: o.r }; if (OBJS[o.t].cont) g.open('o' + o.id);
    w.removeObj(o.id); o.x = x; o.z = z; o.r = r; w.addObj(o); if (o.id < 100000) g.gone.add(o.id); g.added.set(o.id, o); g.all({ k: 'objm', o: [o.id, o.t, x, z, r, o.v] }); g.dirty = true;
    for (const q of g.pls.values()) if (q.home && q.home[0] >= was.x && q.home[0] < was.x + ow && q.home[1] >= was.z && q.home[1] < was.z + od) q.home = [x + .5, z + .5];
    if (o.t === SPOT) { const s = g.s.os.get(o.id); if (s?.spot) g.setOs(o.id, { ...s, spot: { ...s.spot, a: (s.spot.a - 2 * (r - was.r)) & 7 } }); g.base.lamps(); } if (o.t === HPOST) this.sag(was.x, was.z);
  }
  private lift(p: Pl, o: Obj): void {
    const { g } = this, w = g.w, d = OBJS[o.t], a = liftAs(o.t), why = (): string => (!a ? 'หนักเกินกว่าจะยกไปได้' : w.objDist(o, p.x, p.z) > 2.4 || !w.reachObj(o, p.x, p.z) ? 'ไกลไปนิด เข้าใกล้อีกหน่อย' : this.busy(p, o) || (d.cont && g.open('o' + o.id)?.length ? 'ต้องเอาของข้างในออกให้หมดก่อน' : totalW(p.inv, p.eq) + def(T(a)).w > g.cap(p) * 1.5 ? 'แบกไม่ไหว เอาของในกระเป๋าออกบ้างก่อน' : '')), t = why(); if (t) { g.tell(p, t, 'warn'); return; }
    const [cx, cz] = w.objCenter(o); face(p, cx, cz); if (p.job) g.stop(p);
    g.job(p, 'ยก' + d.n, (g.opt.free ? .4 : .8 + heavy(o.t) * .05) / (1 + g.lv(p, 'fit') * .06), ACT.search, () => { if (w.objs.get(o.id) !== o) return; const q = why(); if (q) { g.tell(p, q, 'warn'); return; } const it = furnItem(o, g.uid++, d.heat ? gasOf(g.s, o) : undefined); if (!it) return; g.delObj(o.id); g.give(p, it); g.fx('pick', p.x, p.z, { p: p.id, r: 16 }); g.tell(p, `ยก${d.n}มาแล้ว เปิดกระเป๋าแล้วกดวางลงเมื่อถึงที่`, 'good'); });
  }
  private setDown(p: Pl, u: number, x: number, z: number, r: number): void {
    const { g } = this, i = p.inv.find(q => q.u === u); if (!i || !isFurn(i)) return; const [t, v = 0, st] = i.o!; if (!liftAs(t)) return; const [fw, fd] = footprint(OBJS[t], r), why = (): string => this.full() || this.spot(p, t, x, z, r), a = why(); if (a) { g.tell(p, a, 'warn'); return; }
    face(p, x + fw / 2, z + fd / 2); if (p.job) g.stop(p);
    g.job(p, 'วาง' + OBJS[t].n, .8, ACT.search, () => { const n = p.inv.indexOf(i); if (n < 0) return; const q = why(); if (q) { g.tell(p, q, 'warn'); return; } p.inv.splice(n, 1); p.dInv = true; const o = g.addObj(t, x, z, r, v & 255); this.fresh(o, st); g.fx('built', x + fw / 2, z + fd / 2, { r: 18 }); });
  }
  /** ของที่เพิ่งสร้างหรือวางลง: ในตู้ต้องว่าง โอ่งต้องแห้ง ไม่สุ่มของแถมให้ */
  fresh(o: Obj, gas?: number): void { const { g } = this, d = OBJS[o.t]; if (d.cont) g.conts.set('o' + o.id, []); if (d.jar) g.setOs(o.id, { jar: 0 }); if (d.heat && gas !== undefined && d.id !== 'campfire') g.setOs(o.id, { gas }); if (d.id === 'torchstand') g.setOs(o.id, { fire: 0 }); }

  // ───────── ปูพื้น มุงหลังคา ─────────
  private tile(p: Pl, b: Build, x: number, z: number, r: number): void {
    const { g } = this, w = g.w, calc = (): { l: number[]; why: string } => tileWhy(g.s, g.actor(p), b, x, z, r, p.x, p.z), a = calc(); if (a.why) { g.tell(p, a.why, 'warn'); return; } const { roof, k } = tileOf(b), t0 = Math.min(9, b.time * a.l.length ** .75), t = (g.opt.free ? haste(t0) : t0) / (1 + g.lv(p, 'build') * .09) / mul(p, 'hands', 1.5); face(p, x + .5, z + .5); if (p.job) g.stop(p);
    if (b.tools?.includes('hammer')) for (let q = .4; q < t; q += .8) g.after(q, () => { if (p.job) { g.fx('hammer', p.x, p.z); g.zeds.noise(p.x, p.z, 11 * mul(p, 'hush', .5)); } });
    g.job(p, b.n, t, ACT.craft, () => {
      const q = calc(); if (q.why) { g.tell(p, q.why, 'warn'); return; } const n = q.l.length, free = g.opt.free || (k > 0 && can(p, 'thrift') && oneIn(3)), was = q.l.map(i => (roof ? w.roof[i] : w.under.has(i) ? w.floor[i] : -1));
      if (k > 0 && !free) for (const [i, c] of b.need) take(p.inv, i, c * n); p.dInv = true; if (b.xp) g.xp(p, 'build', b.xp * n); const flat = q.l.flatMap(i => [i, k]);
      if (k <= 0) { const back = new Map<string, number>(); was.forEach(o => { for (const [i, c] of BUILDS.find(f => f.out === (roof ? 'r' : 'f') + o)?.need ?? []) back.set(i, (back.get(i) ?? 0) + c * .5); }); if (!free) for (const [i, c] of back) if (c >= 1) g.give(p, g.item(i, Math.floor(c))); }
      this.set(roof ? { k: 'tile', r: flat } : { k: 'tile', f: flat }); if (roof && !k) this.bare(q.l); this.last.set(p.id, { t: g.time, x: p.x, z: p.z, need: k > 0 && !free ? b.need.map(([i, c]) => [i, c * n]) : [], tiles: { roof, l: q.l, was, k } }); g.fx('built', p.x, p.z);
    });
  }
  /** ผนังหรือเสาหายไป: หลังคาแถวนั้นที่ไม่เหลืออะไรค้ำพังลงมา */
  private sag(x: number, z: number): void {
    const { g } = this, w = g.w; if (!w.roofs) return; const l: number[] = []; for (let q = z - 5; q <= z + 5; q++) for (let c = x - 5; c <= x + 5; c++) if (inMap(c, q) && w.roof[idx(c, q)] && !propped(w, c, q)) l.push(idx(c, q)); if (!l.length) return;
    this.set({ k: 'tile', r: l.flatMap(i => [i, 0]) }); this.bare(l); g.fx('break', x + .5, z + .5); for (const p of g.live) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 400) g.tell(p, 'หลังคาส่วนที่ไม่มีอะไรค้ำพังลงมา', 'warn');
  }
  /** ของที่แขวนใต้หลังคาซึ่งเพิ่งหายไป ตกลงพื้นให้เก็บได้ */
  private bare(l: number[]): void { const w = this.g.w; for (const i of l) for (const id of [...(w.at[i] ?? [])]) { const o = w.objs.get(id); if (o && (OBJS[o.t].id === 'lantern' || OBJS[o.t].id === 'chime') && !w.indoor(o.x, o.z)) this.fall(o); } }
  private fall(o: Obj): void { const { g } = this, it = furnItem(o, g.uid++); g.delObj(o.id); if (it) g.dropItem(it, o.x + .5, o.z + .5); }
  /** ขอบนี้ไม่มีผนังแล้ว */
  lost(e: number): void {
    const w = this.g.w, i = e >> 1, x = i % MAP, z = (i / MAP) | 0; if (w.paint.has(e)) this.set({ k: 'paint', e: [e] }); for (const j of [i, e & 1 ? i - 1 : i - MAP]) for (const id of [...(w.at[j] ?? [])]) { const o = w.objs.get(id); if (o && layerOf(o.t) === 2 && backEdge(o.x, o.z, o.r) === e) this.fall(o); } this.sag(x, z);
  }
  /** ไม่มีทางไปหาเหยื่อ: ของที่ผู้เล่นวางขวางอยู่ตรงหน้าซอมบี้ (0 = ไม่มี) */
  bar(x: number, z: number): number { const { g } = this; let id = 0, bd = .62; g.w.near(x, z, 1, o => { if (!OBJS[o.t].solid || !g.added.has(o.id) || !tough(o.t)) return; const d = g.w.objDist(o, x, z); if (d < bd) { bd = d; id = o.id; } }); return id; }
  /** ของชิ้นนี้ถูกรื้อหรือพังไปแล้ว */
  gone(o: Obj): void { const w = this.g.w; if (w.notes.has(o.id)) this.set({ k: 'note', id: o.id, t: '' }); if (o.t === HPOST) this.sag(o.x, o.z); }

  // ───────── ทาสี เขียนป้าย ─────────
  private paint(p: Pl, e: number, c: number, one: boolean): void {
    const { g } = this, w = g.w, calc = (): ReturnType<typeof paintAt> => paintAt(w, e, p.x, p.z, one), a = calc(); if (a.why) { g.tell(p, a.why, 'warn'); return; } if (c >= COLORS.length) return; const [mx, mz] = w.edgeMid(e); face(p, mx, mz); if (p.job) g.stop(p);
    g.job(p, 'ทาสี', g.opt.free ? .6 : a.b === undefined ? Math.min(4, 1 + a.e!.length * .12) : 3, ACT.wave, () => { const q = calc(); if (q.why) return; if (q.b !== undefined) { const t = w.tints.get(q.b), n = Math.max(0, c + 1); this.set({ k: 'paint', b: q.b, o: q.inn ? t?.[0] ?? 0 : n, i: q.inn ? n : t?.[1] ?? 0 }); } else this.set(c < 0 ? { k: 'paint', e: q.e } : { k: 'paint', e: q.e, c }); g.fx('splash', mx, mz, { r: 14 }); });
  }
  private write(p: Pl, id: number, t: string): void {
    const { g } = this, w = g.w, o = w.objs.get(id); if (!o || !WRITES.has(OBJS[o.t].id)) return; if (w.objDist(o, p.x, p.z) > 3 || !w.reachObj(o, p.x, p.z)) { g.tell(p, 'ไกลไปนิด เข้าใกล้อีกหน่อย', 'warn'); return; } if (t && !w.notes.has(id) && w.notes.size >= MAX_NOTE) { g.tell(p, `ป้ายที่มีข้อความเต็ม ${MAX_NOTE} แผ่นแล้ว`, 'warn'); return; } if ((w.notes.get(id) ?? '') === t) return;
    this.set({ k: 'note', id, t }); g.fx('page', o.x + .5, o.z + .5, { r: 12 });
  }

  // ───────── ย้อนกลับชิ้นล่าสุด ─────────
  /** จำของที่เพิ่งสร้างไว้ และเก็บงานต่อท้ายการสร้าง */
  built(p: Pl, b: Build, id: number, saved = false): void {
    const { g } = this, need = g.opt.free || saved ? [] : b.need; if (b.on === 'edge') { this.last.set(p.id, { t: g.time, x: p.x, z: p.z, need, edge: id, kind: g.w.getK(id) }); return; } const o = g.w.objs.get(id); if (!o) return;
    if (OBJS[o.t].cont && !g.conts.has('o' + id)) this.fresh(o, OBJS[o.t].heat ? 0 : undefined); if (o.t !== FLAG) this.last.set(p.id, { t: g.time, x: p.x, z: p.z, need, obj: id }); else this.last.delete(p.id);
  }
  private undo(p: Pl): void {
    const { g } = this, w = g.w, l = this.last.get(p.id), no = (t: string): void => g.tell(p, t, 'warn'); if (!l || g.time - l.t > UNDO_T) { no('ไม่มีอะไรให้ย้อนกลับ'); return; } if (Math.hypot(l.x - p.x, l.z - p.z) > 8) { no('อยู่ไกลจากที่สร้างเกินไป'); return; }
    if (l.obj !== undefined) { const o = w.objs.get(l.obj); if (!o) { this.last.delete(p.id); no('ของชิ้นนั้นไม่อยู่แล้ว'); return; } const b = this.busy(p, o) || (g.conts.get('o' + o.id)?.length ? 'ต้องเอาของข้างในออกให้หมดก่อน' : ''); if (b) { no(b); return; } g.delObj(o.id); }
    else if (l.edge !== undefined) { if (w.getK(l.edge) !== l.kind || w.getS(l.edge) & 0xf8) { this.last.delete(p.id); no('ผนังตรงนั้นเปลี่ยนไปแล้ว'); return; } g.setEdge(l.edge, E.none, 0); g.wear(l.edge); }
    else if (l.tiles) { const { roof, l: a, was, k } = l.tiles, q: number[] = []; a.forEach((i, n) => { if (roof ? w.roof[i] === k : k < 0 ? !w.under.has(i) : w.floor[i] === k) q.push(i, was[n]); }); if (roof && k > 0) this.bare(a.filter((_, n) => !was[n])); this.set(roof ? { k: 'tile', r: q } : { k: 'tile', f: q }); }
    this.last.delete(p.id); for (const [i, n] of l.need) g.give(p, g.item(i, n)); g.fx('built', p.x, p.z, { r: 18 }); g.tell(p, 'ย้อนกลับแล้ว', 'good');
  }
}
