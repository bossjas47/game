/** ทำมาหากินฝั่งเซิร์ฟเวอร์: นาข้าว ไม้ผล ปุ๋ย เล้าไก่ ควายที่เชื่องแล้ว ลอบ ราวตาก ไห ของป่า บ่อบาดาล และโซลาร์เซลล์
 *  ทุกอย่างคิดเป็นรายชั่วโมงเกม ไม่มีงานต่อ tick ที่ต้องไล่ดูทั้งแผนที่ */
import { ACT, FL, MAP, TAU, angDiff, angTo, clamp } from '../shared/const';
import { OBJS, OT } from '../shared/defs';
import { BREW, DRY, FARM_BUILDS, FARM_TREES, WILDS } from '../shared/farmdata';
import { BAT_Q, COOP_E, COOP_F, COOP_M, COOP_N, COOP_R, DRY_H, FERT_H, FERT_UP, RACK_N, SHOAL, SUCKER, SUN_R, TRAP_B, TRAP_N, VB, WELL_UP, WET_H, feedOf, good, herdOps, shoreOf, shoreOps, takeGood, type Shore } from '../shared/farm';
import { count, needsMet, take } from '../shared/inv';
import { T, def, type Item, type ItemDef } from '../shared/items';
import { CROPS, PROFS } from '../shared/recipes';
import { beastOps, fruitOf, waterOps, type ObjState, type Op } from '../shared/state';
import { edgeSolid, idx, inMap, type Obj } from '../shared/world';
import { BA, BEAST, BEAST_N } from '../shared/zombies';
import { can, mul } from '../shared/perks';
import type { Game } from './game';
import type { Beast, Pl } from './types';

declare module './types' {
  interface Beast {
    /** เล้าที่อยู่ประจำ */ coop?: number; /** ลูกสัตว์: อีกกี่ชั่วโมงเกมจะโต */ young?: number;
    /** ควาย: ป้อนไปแล้วกี่ครั้ง และชั่วโมงเกมที่ป้อนล่าสุด */ fedN?: number; fedAt?: number; /** คนที่จูงอยู่ */ lead?: number; /** สะสมไว้จนออกเป็นปุ๋ย */ dung?: number;
  }
}

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), int = (a: number, b: number): number => a + Math.floor(R() * (b - a + 1));
const HEN = BEAST.indexOf('hen'), ROOSTER = BEAST.indexOf('rooster'), DUCK = BEAST.indexOf('duck'), BUFFALO = BEAST.indexOf('buffalo'), COOP = OT('coop'), MANURE = T('manure');
const isBird = (k: number): boolean => k === HEN || k === ROOSTER || k === DUCK;
const LIVE: Record<string, number> = { l_hen: HEN, l_rooster: ROOSTER, l_duck: DUCK }, LIVE_OF: Record<number, string> = { [HEN]: 'l_hen', [ROOSTER]: 'l_rooster', [DUCK]: 'l_duck' };
/** ป้อนกี่ครั้งควายถึงเชื่อง ห่างกันอย่างน้อยกี่ชั่วโมงเกม ตะกร้าบนหลังจุกี่กิโล สัตว์ในเล้ารวมทั้งเมืองได้กี่ตัว */
const TAME_N = 3, TAME_GAP = 5, PACK_KG = 45, FLOCK_MAX = 48;
const TREE_OF: Record<string, string> = Object.fromEntries(FARM_BUILDS.filter(b => b.out === 'sapling').map(b => [b.id, b.id.slice(2)]));

export class Farm {
  constructor(private g: Game) {}
  private isFarmer(p: Pl): boolean { return PROFS[p.prof].id === 'farmer'; }

  // ───────── ปลูก ─────────
  /** เพิ่งสร้างของชิ้นใหม่ */
  built(p: Pl, bid: string, id: number): void {
    const { g } = this, k = TREE_OF[bid];
    if (k) { g.setOs(id, { tree: { k, g: this.isFarmer(p) ? .1 : 0, w: .6 } }); g.xp(p, 'farm', 6); g.tell(p, `ปลูก${FARM_TREES[k].n}แล้ว รดน้ำบ้างจะโตไวขึ้น`, 'good'); }
    else if (bid === 'coop') { g.setOs(id, { coop: { n: 0, f: 0, e: 0, m: 0 } }); this.settle(id); g.tell(p, 'เล้าไก่เสร็จแล้ว จับไก่หรือเป็ดมาปล่อยแถวนี้ได้เลย', 'good'); }
    else if (bid === 'fishtrap') { g.setOs(id, { trap: { c: [], b: 0 } }); g.tell(p, 'วางลอบแล้ว ทิ้งไว้สักพักค่อยกลับมากู้', 'good'); }
    else if (bid === 'well') { g.setOs(id, { jar: 12 }); g.big('ขุดเจอน้ำใต้ดินแล้ว', 'น้ำใส ดื่มได้เลยไม่ต้องต้ม และซึมขึ้นมาใหม่เรื่อย ๆ', 'good'); }
    else if (bid === 'solar' || bid === 'batbox') { g.setOs(id, { sun: { on: false, q: 0 } }); this.power(true); g.tell(p, bid === 'solar' ? 'ตั้งแผงแล้ว กลางวันแดดดีจะมีไฟใช้รอบแผง' : 'ต่อกล่องแบตแล้ว ถ้ามีแผงโซลาร์ใกล้ ๆ กลางวันจะชาร์จเอง', 'good'); }
    else if (bid === 'riceplot') { g.setOs(id, { crop: { k: 'rice', g: this.isFarmer(p) ? .12 : 0, w: 1, ...(can(p, 'green') ? { b: 1 } : {}) } }); g.xp(p, 'farm', 6); }
  }
  /** ปุ่มของวัตถุ คืน true ถ้าจัดการแล้ว */
  obj(p: Pl, o: Obj, f: Op): boolean {
    const { g } = this, d = OBJS[o.t], cx = o.x + .5, cz = o.z + .5, os = (): ObjState => g.s.os.get(o.id) ?? {}, go = (anim: number, fn: () => void, fx = ''): true => { if (fx) for (let t = .3; t < f.t; t += .9) g.after(t, () => { if (p.job) g.fx(fx, cx, cz); }); g.job(p, f.n, f.t, anim, () => { if (!g.w.objs.has(o.id)) return; if (f.snd) g.zeds.noise(cx, cz, f.snd); fn(); }); return true; };
    /** ได้วัสดุคืน (เมืองที่สร้างฟรีไม่มีวัสดุให้คืน) */ const back = (...l: [string, number][]): void => { if (!g.opt.free) for (const [i, n] of l) g.give(p, g.item(i, n)); };
    const [op, arg] = f.op.split(':'); if (op === 'hang') return this.hang(p, arg, os, go, o); if (op === 'brew') return this.brew(p, arg, os, go, o.id);
    switch (f.op) {
      case 'look': return true;
      case 'sunsw': { const q = os().sun; if (!q) return true; g.setOs(o.id, { ...os(), sun: { ...q, off: !q.off } }); this.power(true); g.fx('switch', cx, cz, { r: 12 }); return true; }
      case 'unhang': return go(ACT.search, () => { this.unhang(p, os()); const { rack, ...rest } = os(); void rack; g.setOs(o.id, rest); });
      case 'unbrew': return go(ACT.search, () => { const { crock: q, ...rest } = os(), B = q && BREW[q.k]; if (!q || !B || q.h < B.hours) return; g.give(p, g.item(q.k, B.out)); g.setOs(o.id, rest); g.xp(p, 'cook', 14); g.tell(p, `ได้${def(T(q.k)).n}แล้ว`, 'good'); });
      case 'wild': return go(d.id === 'shoots' ? ACT.dig : ACT.search, () => { const W = WILDS[d.id]; g.delObj(o.id); g.give(p, g.item(W.out, (int(...W.n) + (g.lv(p, 'farm') > 2 ? 1 : 0)) * mul(p, 'keen', 2))); g.xp(p, 'farm', 5); if (d.id === 'antnest') { p.s.pn = Math.min(100, p.s.pn + 6); p.meKey = ''; g.tell(p, 'มดกัดยุบยับ แต่ได้ไข่มดแดงมาแล้ว', 'good'); } else if (R() < .25) g.give(p, g.item('worm', int(1, 2))); }, 'rustle');
      case 'fert': return go(ACT.dig, () => { const s = os(); if (s.fert! > 0 || !take(p.inv, 'manure', 1)) return; p.dInv = true; g.setOs(o.id, { ...s, fert: FERT_H }); g.xp(p, 'farm', 4); g.tell(p, 'ใส่ปุ๋ยแล้ว อีกสองวันนี้จะโตเร็วขึ้น', 'good'); }, 'dig');
      case 'twater': return go(ACT.drink, () => { const s = os(); if (!s.tree || !take(p.inv, 'water', 1)) return; p.dInv = true; g.setOs(o.id, { ...s, tree: { ...s.tree, w: 1 } }); g.xp(p, 'farm', 2); g.fx('splash', cx, cz, { r: 16 }); });
      case 'sucker': return go(ACT.dig, () => { const s = os(), k = SUCKER[d.id]; if (!k || (s.sk ?? 0) > g.hour) return; g.give(p, g.item(k.out, d.id === 'banana' ? int(1, 2) : 1)); g.setOs(o.id, { ...s, sk: g.hour + k.hours / g.opt.grow }); g.xp(p, 'farm', 5); }, d.id === 'banana' ? 'dig' : 'rustle');
      case 'fruit': if (d.id !== 'papayat') return false; return go(ACT.search, () => { const q = fruitOf(d.id)!; g.give(p, g.item(q[0], int(q[1], q[2]))); g.give(p, g.item('s_papaya', int(1, 2))); g.setOs(o.id, { ...os(), pick: g.hour + q[3] / g.opt.grow * mul(p, 'orchard', .5) }); g.book.add(p, 'fruit'); g.xp(p, 'farm', 3); }, 'rustle');
      case 'chop': if (d.id !== 'papayat' && d.id !== 'limet') return false; return go(ACT.swing2, () => { if (d.id === 'limet') g.give(p, g.item('stick', 2)); g.book.add(p, 'chop'); g.xp(p, 'fit', 6); g.fx('treefall', cx, cz); g.delObj(o.id, true); }, 'chop');
      case 'eggs': return go(ACT.search, () => { const c = os().coop, n = Math.floor(c?.e ?? 0); if (!c || !n) return; g.setOs(o.id, { ...os(), coop: { ...c, e: c.e - n } }); g.give(p, g.item('egg', n)); g.xp(p, 'farm', 3 + n); });
      case 'dung': return go(ACT.dig, () => { const c = os().coop, n = Math.floor(c?.m ?? 0); if (!c || !n) return; g.setOs(o.id, { ...os(), coop: { ...c, m: c.m - n } }); g.give(p, g.item('manure', n)); g.xp(p, 'farm', 3); }, 'dig');
      case 'feedc': return go(ACT.search, () => { const c = os().coop; if (!c) return; let f = c.f, n = 0; while (f <= COOP_F - 4) { const q = feedOf(p.inv); if (!q || !take(p.inv, q[0], 1)) break; f = Math.min(COOP_F, f + q[1]); n++; } if (!n) return; p.dInv = true; g.setOs(o.id, { ...os(), coop: { ...c, f } }); g.xp(p, 'farm', 4); g.fx('cluck', cx, cz, { r: 18 }); g.tell(p, c.n ? 'เทอาหารลงรางแล้ว ไก่กรูกันมากิน' : 'เทอาหารลงรางแล้ว แต่ยังไม่มีไก่สักตัว', 'good'); });
      case 'trapget': return go(ACT.search, () => { const t = os().trap; if (!t?.c.length) return; for (const k of new Set(t.c)) g.give(p, g.item(k, t.c.filter(q => q === k).length * mul(p, 'keen', 2))); g.setOs(o.id, { ...os(), trap: { ...t, c: [] } }); g.fx('splash', cx, cz, { r: 16 }); g.book.add(p, 'fish'); g.xp(p, 'farm', 4 + t.c.length * 2); });
      case 'trapbait': return go(ACT.search, () => { const t = os().trap; if (!t) return; const k = take(p.inv, 'worm', 1) ? 1 : take(p.inv, 'rice', 1) ? 3 : 0; if (!k) return; p.dInv = true; g.setOs(o.id, { ...os(), trap: { ...t, b: Math.min(TRAP_B, t.b + k) } }); g.xp(p, 'farm', 2); });
      case 'dis': if (d.id === 'dryrack') return go(ACT.search, () => { this.unhang(p, os()); g.delObj(o.id); back(['bamboo', 3], ['rope', 1]); });
        if (d.id === 'solar' || d.id === 'batbox') return go(ACT.saw, () => { g.delObj(o.id); g.base.lamps(); back(...(d.id === 'solar' ? [['elec', 6], ['wire', 3], ['scrap', 4]] : [['carbatt', 1], ['wire', 2], ['elec', 2], ['plank', 1]]) as [string, number][]); g.xp(p, 'build', 5); }, 'saw');
        if (d.id === 'crock') return go(ACT.search, () => { g.delObj(o.id); back(['stone', 3]); });
        if (d.id === 'fishtrap') return go(ACT.search, () => { const t = os().trap; g.delObj(o.id); for (const k of t?.c ?? []) g.give(p, g.item(k)); back(['bamboo', 3], ['rope', 1]); }, 'splash');
        if (d.id === 'sapling') return go(ACT.dig, () => { const t = os().tree, T = t && FARM_TREES[t.k]; g.delObj(o.id); if (T) back([T.seed, 1]); }, 'dig');
    }
    return false;
  }

  // ───────── น้ำและไฟใช้เอง ─────────
  /** แผงจ่ายไฟเมื่อมีแดด กล่องแบตชาร์จจากแผงใกล้ ๆ ตอนกลางวัน แล้วจ่ายตอนไม่มีแดด (now = คิดสถานะเฉย ๆ ไม่นับเวลา) */
  private power(now = false): void {
    const { g } = this, sun = g.hod >= 6.8 && g.hod < 17.6 && g.s.rain < .35, L: [number, Obj, ObjState][] = []; for (const [id, s] of g.s.os) if (s.sun) { const o = g.w.objs.get(id); if (o) L.push([id, o, s]); } const panels = L.filter(q => OBJS[q[1].t].id === 'solar');
    for (const [id, o, s] of L) { const u = s.sun!, was = `${u.on}${Math.floor(u.q)}`; if (OBJS[o.t].id === 'solar') u.on = sun && !g.w.indoor(o.x, o.z); else { const n = sun ? panels.filter(q => !g.w.indoor(q[1].x, q[1].z) && Math.hypot(q[1].x - o.x, q[1].z - o.z) <= SUN_R).length : 0; if (!now) u.q = +Math.max(0, Math.min(BAT_Q, u.q + (n ? 1.5 * n : u.off ? 0 : -1))).toFixed(2); u.on = !u.off && u.q > 0; } if (`${u.on}${Math.floor(u.q)}` !== was || now) g.setOs(id, s); }
    if (L.length) g.base.lamps();
  }
  private wells(): void { const { g } = this; for (const [id, s] of g.s.os) { const o = g.w.objs.get(id); if (o && OBJS[o.t].id === 'well' && (s.jar ?? 0) < 40) g.setOs(id, { ...s, jar: Math.min(40, (s.jar ?? 0) + WELL_UP) }); } }
  /** กินอาหารที่มีผลต่อไปอีกพักหนึ่ง */
  ate(p: Pl, d: ItemDef, rot: boolean): void {
    if (rot) return; const { g } = this, s = p.s; if (d.hot) { if (s.bt < 36.8) s.bt = Math.min(36.8, s.bt + .7); s.co = Math.max(0, s.co - 12); p.meKey = ''; } const b = d.buff; if (!b) return; p.buff[b[0]] = Math.max(p.buff[b[0]] ?? 0, g.hour + b[1]); p.meKey = ''; g.tell(p, b[0] === 'full' ? 'อิ่มอยู่ท้อง จะหิวช้าลงไปอีกหลายชั่วโมง' : 'มีแรงขึ้นมาก วิ่งได้นานกว่าเดิมพักใหญ่', 'good');
  }

  // ───────── ตากและหมัก ─────────
  private hang(p: Pl, k: string, os: () => ObjState, go: (a: number, fn: () => void) => true, o: Obj): true {
    const { g } = this, D = DRY[k]; if (!D) return true; return go(ACT.search, () => { const s = os(), f: string[] = []; if (s.rack || (D.salt && !count(p.inv, 'salt'))) return; for (const i of D.from) while (f.length < RACK_N && takeGood(p.inv, i, g.hour)) f.push(i); if (!f.length) return; if (D.salt) take(p.inv, 'salt', 1); p.dInv = true; g.setOs(o.id, { ...s, rack: { k, n: f.length, h: 0, w: 0, f } }); g.xp(p, 'cook', 4); g.tell(p, g.w.indoor(o.x, o.z) ? 'แขวนแล้ว ในร่มแห้งช้ากว่ากลางแดดเท่าตัว' : 'ตากแล้ว แดดดีราวแปดชั่วโมงก็แห้ง ฝนมาให้รีบเก็บ', 'info'); });
  }
  /** เก็บของลงจากราว ยังไม่แห้งก็ได้ของสดที่ใกล้เสียคืน */
  private unhang(p: Pl, s: ObjState): void { const { g } = this, q = s.rack; if (!q) return; if (q.h >= DRY_H) { g.give(p, g.item(q.k, q.n)); g.xp(p, 'cook', 6 + q.n); return; } for (const k of new Set(q.f)) { const it = g.item(k, q.f.filter(i => i === k).length); it.f = g.hour - (def(it.t).spoil ?? 0) * .5; g.give(p, it); } }
  private brew(p: Pl, k: string, os: () => ObjState, go: (a: number, fn: () => void) => true, id: number): true {
    const { g } = this, B = BREW[k]; if (!B) return true; return go(ACT.search, () => { const s = os(); if (s.crock || !needsMet(p.inv, B.need) || good(p.inv, B.any[0], g.hour) < B.any[1]) return; let n = B.any[1]; for (const i of B.any[0]) while (n > 0 && takeGood(p.inv, i, g.hour)) n--; for (const [i, q] of B.need) take(p.inv, i, q); p.dInv = true; g.setOs(id, { ...s, crock: { k, h: 0 } }); g.xp(p, 'cook', 6); g.tell(p, `ปิดฝาไหแล้ว อีก ${Math.ceil(B.hours / g.opt.grow / 24 * 10) / 10} วันค่อยมาเปิด`, 'info'); });
  }
  private keep(): void {
    const { g } = this, grow = g.opt.grow, sun = g.hod >= 7 && g.hod < 17.5 && g.s.rain < .15, wet = g.s.rain > .2; for (const [id, s] of g.s.os) {
      const c = s.crock; if (c && c.h < BREW[c.k].hours) { const was = c.h; c.h = Math.min(BREW[c.k].hours, c.h + grow); if (Math.floor(was / 4) !== Math.floor(c.h / 4) || c.h >= BREW[c.k].hours) g.setOs(id, s); }
      const q = s.rack; if (!q || q.h >= DRY_H && !wet) continue; const o = g.w.objs.get(id); if (!o) continue; const roof = !!g.w.indoor(o.x, o.z), h0 = q.h, w0 = q.w; if (wet && !roof) q.w++; else { q.w = Math.max(0, q.w - .5); if (sun) q.h = Math.min(DRY_H, q.h + (roof ? .5 : 1) * grow); }
      const say = (m: string): void => { for (const p of g.live) if (Math.hypot(p.x - o.x, p.z - o.z) < 60) g.tell(p, m, 'warn'); }; if (q.w >= WET_H) { const { rack, ...rest } = s; void rack; g.setOs(id, rest); say('ของบนราวตากโดนฝนจนขึ้นรา เสียหมดแล้ว'); continue; } if (!w0 && q.w) say('ฝนตกใส่ราวตากของ รีบไปเก็บก่อนขึ้นรา'); if (q.h !== h0 || q.w !== w0) g.setOs(id, s);
    }
  }

  // ───────── ของป่า ─────────
  /** เลขต้นไม้ที่ของป่าแต่ละอย่างชอบขึ้นใกล้ ๆ หาไว้ครั้งเดียว */ private near?: Record<string, number[]>;
  /** ชั่วโมงที่ฝนตกล่าสุด */ private wetAt = -99;
  private spot(k: string): [number, number] | null {
    const { g } = this, w = g.w, by = WILDS[k].by; if (!this.near) { this.near = {}; for (const q in WILDS) this.near[q] = []; const of = new Map<number, string[]>(); for (const q in WILDS) for (const t of WILDS[q].by) { const i = OT(t); of.set(i, [...(of.get(i) ?? []), q]); } for (const o of w.objs.values()) for (const q of of.get(o.t) ?? []) this.near[q].push(o.id); }
    // หกในสิบอยู่ในระยะที่เดินไปหาได้จากใครสักคน ที่เหลือไกลออกไปอีกหน่อย แผนที่กว้างเท่าไรของป่ารอบตัวก็ไม่บางลง ไม่โผล่ต่อหน้า
    const p = g.live[Math.floor(R() * g.live.length)], far = R() < .6 ? 75 : 210, L = this.near[k], ok = (x: number, z: number): boolean => { if (!inMap(x, z)) return false; const i = idx(x, z), f = w.floor[i]; return (f === FL.grass || f === FL.dirt) && !w.bld[i] && !w.at[i]?.length && !w.block[i] && g.live.every(q => Math.hypot(q.x - x, q.z - z) > 13); };
    for (let t = 0; t < 120; t++) {
      let x: number, z: number; if (by.length) { const o = L.length ? w.objs.get(L[Math.floor(R() * L.length)]) : undefined; if (!o) continue; if (p && Math.hypot(o.x - p.x, o.z - p.z) > far) continue; x = o.x + int(-1, 1); z = o.z + int(-1, 1); } else { x = Math.floor(p ? p.x + rnd(-far, far) : rnd(4, MAP - 4)); z = Math.floor(p ? p.z + rnd(-far, far) : rnd(4, MAP - 4)); if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inMap(x + a, z + b) && (w.floor[idx(x + a, z + b)] === FL.water || w.floor[idx(x + a, z + b)] === FL.paddy))) continue; }
      if (ok(x, z)) return [x, z];
    } return null;
  }
  private forage(): void {
    const { g } = this, h = g.hour, n: Record<string, number> = {}, old: number[] = []; if (g.s.rain > .2) this.wetAt = h; for (const [id, s] of g.s.os) { if (s.wild === undefined) continue; const o = g.w.objs.get(id); if (!o) continue; if (s.wild < h && g.live.every(p => Math.hypot(p.x - o.x, p.z - o.z) > 12)) old.push(id); else n[OBJS[o.t].id] = (n[OBJS[o.t].id] ?? 0) + 1; }
    for (const id of old) g.delObj(id); for (const k in WILDS) { const have = n[k] ?? 0, max = WILDS[k].max, add = have < max * .4 ? Math.ceil(max * .4) : k === 'mushrooms' ? (h - this.wetAt < 14 ? 3 : R() < .5 ? 1 : 0) : 1; for (let i = have; i < Math.min(max, have + add); i++) { const at = this.spot(k); if (!at) continue; const o = g.addObj(OT(k), at[0], at[1], int(0, 3)); g.setOs(o.id, { wild: Math.round(h + rnd(40, 80)) }); } }
  }

  // ───────── ริมน้ำ ─────────
  /** สุ่มว่าเจอตัวอะไร ตามที่และเวลา */
  private haul(k: Shore): string { const t = Object.entries(SHOAL[k]), i = this.g.isNight ? 1 : 0; let q = R() * t.reduce((a, b) => a + b[1][i], 0); for (const [id, w] of t) if ((q -= w[i]) <= 0) return id; return 'fish'; }
  /** ปุ่มริมน้ำ คืน true ถ้าจัดการแล้ว */
  water(p: Pl, name: string): boolean {
    if (name === 'fillc' && /^(sea|pier)$/.test(shoreOf(this.g.w, p.x, p.z))) { this.g.tell(p, 'น้ำทะเลเค็ม ดื่มไม่ได้', 'warn'); return true; }
    if (name === 'fillc') return false; const { g } = this, k = shoreOf(g.w, p.x, p.z); if (!k) return true; const me = g.actor(p), f = shoreOps(me, k, waterOps(me)).find(q => q.op === name); if (!f) return true; if (!f.ok) { g.tell(p, f.why ?? '', 'warn'); return true; } const lv = g.lv(p, 'farm') * .02 + (g.s.rain > .2 ? .08 : 0);
    if (name === 'worm') g.job(p, f.n, f.t, ACT.dig, () => { if (R() < .8) { g.give(p, g.item('worm', int(1, 3))); g.fx('dig', p.x, p.z); } else g.tell(p, 'ขุดแล้วไม่เจอสักตัว', 'info'); });
    else if (name === 'crabs') g.job(p, f.n, f.t, ACT.search, () => { g.fx('splash', p.x, p.z, { r: 14 }); if (R() < .5 + lv) { g.give(p, g.item('crab', int(1, 2))); g.xp(p, 'farm', 3); } else g.tell(p, 'ปูมุดรูหนีไปแล้ว', 'info'); });
    else if (name === 'fish') g.job(p, f.n, f.t * (this.isFarmer(p) ? .7 : 1), ACT.fish, () => { g.xp(p, 'farm', 6); const bait = take(p.inv, 'worm', 1); if (bait) p.dInv = true; if (R() > (bait ? .86 : .56) + lv) { g.tell(p, bait ? 'โดนตอดเหยื่อไปเปล่า ๆ' : 'ปลาไม่กินเบ็ด ลองขุดไส้เดือนมาเกี่ยวดู', 'warn'); return; } const id = this.haul(k); g.give(p, g.item(id)); g.book.add(p, 'fish'); g.tell(p, `ได้${def(T(id)).n}แล้ว!`, 'good'); g.fx('splash', p.x, p.z); });
    return true;
  }
  /** ลอบที่วางทิ้งไว้ */
  private traps(): void { const { g } = this; for (const [id, s] of g.s.os) { const t = s.trap; if (!t || t.c.length >= TRAP_N || R() > (t.b > 0 ? .26 : .12) * g.opt.grow) continue; const o = g.w.objs.get(id); if (!o) continue; const k = shoreOf(g.w, o.x + .5, o.z + .5) || 'canal'; if (k !== 'pool') g.setOs(id, { ...s, trap: { c: [...t.c, this.haul(k)], b: Math.max(0, t.b - 1) } }); } }

  // ───────── ไก่ เป็ด ควาย ─────────
  /** จำนวนตัวในเล้า ส่งให้ทุกคนเห็นเมื่อเปลี่ยน */
  private recount(id: number): void { const { g } = this, s = g.s.os.get(id), c = s?.coop; if (!s || !c) return; const n = g.beasts.list.filter(b => b.coop === id && !b.dead).length; if (n !== c.n) g.setOs(id, { ...s, coop: { ...c, n } }); }
  /** ไก่ที่เดินอยู่ใกล้เล้าซึ่งยังมีที่ว่าง ให้เข้ามาอยู่ประจำ */
  private settle(id: number): void {
    const { g } = this, o = g.w.objs.get(id); if (!o) return; const [x, z] = g.w.objCenter(o); let n = g.beasts.list.filter(b => b.coop === id && !b.dead).length, all = g.beasts.list.filter(b => b.coop).length; for (const b of g.beasts.list) { if (n >= COOP_N || all >= FLOCK_MAX) break; if (b.dead || b.coop || !isBird(b.k) || Math.hypot(b.x - x, b.z - z) > COOP_R) continue; b.coop = id; b.v |= VB.tame; b.hx = x; b.hz = z; n++; all++; } this.recount(id);
  }
  /** ที่ว่างในรายชื่อสัตว์: ถ้าเต็มให้ไก่หรือแมวจรที่อยู่ไกลทุกคนหายไปหนึ่งตัว */
  private room(): boolean { const { g } = this, l = g.beasts.list; if (l.length < 190) return true; const far = l.find(b => !b.dead && !b.coop && !b.own && b.k !== BUFFALO && BEAST[b.k] !== 'dog' && g.live.every(p => Math.hypot(p.x - b.x, p.z - b.z) > 60)); if (!far) return false; g.beasts['drop'](far); return true; }
  /** กดใช้ของในกระเป๋า: ปล่อยไก่ลงพื้น */
  use(p: Pl, i: Item): boolean {
    const { g } = this, k = LIVE[def(i.t).id]; if (k === undefined) return false;
    g.job(p, 'ปล่อย' + BEAST_N[k], .8, ACT.search, () => {
      if (!p.inv.includes(i)) return; if (!this.room()) { g.tell(p, 'แถวนี้สัตว์เยอะเกินไปแล้ว', 'warn'); return; } const x = p.x + Math.sin(p.a) * .8, z = p.z + Math.cos(p.a) * .8, ok = g.beasts['free'](x, z) && g.w.ray(p.x, p.z, x, z, edgeSolid) < 0, b = g.beasts.add(k, ok ? x : p.x, ok ? z : p.z); if (!b) return;
      p.inv.splice(p.inv.indexOf(i), 1); p.dInv = true; g.fx(k === DUCK ? 'quack' : 'cluck', b.x, b.z); let best = 0, d = COOP_R; for (const [id, s] of g.s.os) if (s.coop && s.coop.n < COOP_N) { const o = g.w.objs.get(id); if (!o) continue; const q = g.w.objDist(o, b.x, b.z); if (q < d) { d = q; best = id; } }
      if (best) this.settle(best); const c = b.coop && g.s.os.get(b.coop)?.coop; g.tell(p, c ? `มันเข้าไปอยู่กับเล้าแล้ว (${c.n}/${COOP_N} ตัว)${c.f <= 0 ? ' อย่าลืมให้อาหาร' : ''}` : 'ปล่อยแล้ว ถ้าไม่มีเล้าที่ยังว่างอยู่ใกล้ ๆ มันจะเดินหายไป', c ? 'good' : 'info');
    }); return true;
  }
  /** ปุ่มของไก่ เป็ด ควาย คืน true ถ้าจัดการแล้ว */
  beast(p: Pl, id: number, name: string): boolean {
    const { g } = this, b = g.beasts.by.get(id); if (!b || b.dead || !(isBird(b.k) || b.k === BUFFALO) || Math.hypot(b.x - p.x, b.z - p.z) > 2.6 || !g.w.reach(p.x, p.z, b.x, b.z)) return false;
    const me = g.actor(p), f = (herdOps(me, b.k, b.v) ?? beastOps(me, b.k, b.own, p.id, b.stay)).find(q => q.op === name); if (!f) return true; if (!f.ok) { g.tell(p, f.why ?? '', 'warn'); return true; } p.a = angTo(b.x - p.x, b.z - p.z); const hold = (): void => { b.wx = b.x; b.wz = b.z; b.t = 0; b.d = f.t + 1; };
    switch (name) {
      case 'catch': case 'lift': g.job(p, f.n, f.t, ACT.search, () => this.grab(b, p)); return true;
      case 'feed': hold(); g.job(p, f.n, f.t, ACT.search, () => this.feedBuffalo(b, p)); return true;
      case 'lead': g.job(p, f.n, f.t, ACT.search, () => { if (b.dead) return; b.lead = p.id; b.v |= VB.led; g.tell(p, 'จูงควายอยู่ เดินนำไปได้เลย', 'good'); }); return true;
      case 'tie': this.tie(b); g.tell(p, 'ผูกควายไว้ตรงนี้แล้ว', 'good'); return true;
      case 'pack': { hold(); const key = 'b' + b.id; if (!g.conts.has(key)) g.conts.set(key, []); p.cont = key; g.showCont(key, p); g.fx('open', b.x, b.z, { r: 12 }); return true; }
    }
    return true;
  }
  private tie(b: Beast): void { delete b.lead; b.v &= ~VB.led; b.hx = b.x; b.hz = b.z; b.wx = b.x; b.wz = b.z; b.sp = 0; }
  /** จับไก่หรือเป็ดได้เป็นตัวเป็น ๆ ตัวที่อยู่ในเล้าอุ้มได้เลย */
  private grab(b: Beast, p: Pl): void {
    const { g } = this, tame = !!b.coop, gone = b.dead || !g.beasts.by.has(b.id); if (gone || Math.hypot(b.x - p.x, b.z - p.z) > (tame ? 2.6 : 1.7) || (!tame && Math.random() > .5 + (p.fl & 2 ? .3 : 0) + g.lv(p, 'sneak') * .04 + (b.st === BA.sleep ? .4 : 0))) { if (!gone) g.beasts['flee'](b, p.x, p.z); g.tell(p, 'หลุดมือไปแล้ว ลองย่องเข้าไปใกล้ ๆ', 'warn'); return; }
    const id = b.coop; g.beasts['drop'](b); if (id) this.recount(id); g.give(p, g.item(LIVE_OF[b.k])); g.fx(b.k === DUCK ? 'quack' : 'cluck', p.x, p.z); if (tame) return; g.tell(p, `จับ${BEAST_N[b.k]}ได้แล้ว กดปล่อยใกล้เล้าเพื่อเลี้ยง หรือเชือดเอาเนื้อที่หน้าสูตร`, 'good'); g.book.add(p, 'hen'); g.xp(p, 'sneak', 5);
  }
  private feedBuffalo(b: Beast, p: Pl): void {
    const { g } = this, q = feedOf(p.inv); if (b.dead || !q || !take(p.inv, q[0], 1)) return; p.dInv = true; b.st = BA.eat; b.t = 0; b.d = 4; g.fx('moo', b.x, b.z, { r: 24 }); g.xp(p, 'farm', 4); b.hp = Math.min(420, b.hp + 60);
    if (b.v & VB.tame) { b.dung = (b.dung ?? 0) + 3; g.tell(p, 'ควายเคี้ยวเอื้องอย่างสบายใจ', 'good'); return; } if (g.hour - (b.fedAt ?? -99) < TAME_GAP) { g.tell(p, 'มันอิ่มอยู่ รออีกสักครึ่งวันค่อยป้อนใหม่', 'info'); return; }
    b.fedAt = g.hour; b.fedN = (b.fedN ?? 0) + 1; if (b.fedN < TAME_N) { g.tell(p, `มันเริ่มไว้ใจแล้ว (${b.fedN}/${TAME_N}) ครึ่งวันข้างหน้าค่อยมาป้อนอีก`, 'good'); return; }
    b.v |= VB.tame; b.cd = 1e9; b.ch = 0; this.tie(b); g.say(`${p.name} ฝึกควายจนเชื่องแล้ว จูงไปไหนมาไหนและให้แบกของได้`, 'good'); g.fx('love', b.x, b.z, { i: b.k }); g.book.add(p, 'pet');
  }
  /** ตะกร้าบนหลังควาย */
  pack(id: number): ReturnType<Game['contInfo']> { const b = this.g.beasts.by.get(id); return b && !b.dead && b.v & VB.tame ? { n: 'ตะกร้าควาย', cap: PACK_KG, x: b.x, z: b.z, d: (x, z) => Math.hypot(x - b.x, z - b.z) - .6 } : null; }
  /** สัตว์กำลังจะตาย บอกเจ้าของบ้านครั้งเดียวต่อช่วง */
  private cry = -1e9;
  died(b: Beast, by: Pl | null): void {
    const { g } = this; if (b.k === BUFFALO) { if (!(b.v & VB.tame)) return; g.spill('b' + b.id, b.x, b.z); b.own = 0; if (!by) g.say('ควายของเราตายแล้ว ของในตะกร้าหล่นอยู่แถวนั้น', 'bad'); return; }
    const id = b.coop; if (!id) return; delete b.coop; this.recount(id); if (by || g.time < this.cry) return; this.cry = g.time + 25; const n = g.s.os.get(id)?.coop?.n ?? 0; for (const p of g.live) if (Math.hypot(p.x - b.x, p.z - b.z) < 70) g.tell(p, `ซอมบี้กัดไก่ในเล้า เหลือ ${n} ตัว ล้อมรั้วไว้จะปลอดภัยกว่า`, 'bad');
  }
  /** สัตว์ที่เชื่องแล้วเดินเอง คืน true ถ้าจัดการท่าทางแล้ว */
  step(b: Beast, dt: number, think: boolean): boolean {
    if (!(b.v & VB.tame)) return false; const { g } = this, w = g.w;
    if (b.k === BUFFALO) { this.buffalo(b, dt, think); return true; } if (!b.coop) { b.v &= ~VB.tame; return false; }
    const o = w.objs.get(b.coop); if (!o || o.t !== COOP) { delete b.coop; b.v &= ~VB.tame; return false; } const [cx, cz] = w.objCenter(o), d = Math.hypot(b.x - cx, b.z - cz), run = b.k === DUCK ? 2.4 : 2.9, slot = b.id * 2.39996;
    if (think) { let zd = 3.6, zx = 0, zz = 0; for (const q of g.zeds.list) { const ax = q.x - b.x, az = q.z - b.z; if (ax > zd || ax < -zd || az > zd || az < -zd || q.st === 5) continue; const r = Math.hypot(ax, az); if (r < zd) { zd = r; zx = q.x; zz = q.z; } } if (zd < 3.6) { g.beasts['flee'](b, zx, zz); b.st = BA.run; } }
    if (b.sp > 1) { this.walk(b, b.wx, b.wz, b.sp, dt, cx, cz); if (b.t > b.d || Math.hypot(b.wx - b.x, b.wz - b.z) < .2) { b.sp = 0; b.t = 0; b.d = 1; } return true; }
    // กลางคืนมุดนอนใต้เล้า เช้าออกมาคุ้ยเขี่ยรอบ ๆ
    if (g.isNight) { const sx = cx + Math.sin(slot) * .55, sz = cz + Math.cos(slot) * .55; if (Math.hypot(sx - b.x, sz - b.z) < .12) { b.st = BA.sleep; return true; } if (d > 14) { b.x = sx; b.z = sz; return true; } this.walk(b, sx, sz, d > 5 ? run * .6 : .6, dt, cx, cz); return true; }
    if (b.st === BA.sleep) { b.st = BA.idle; b.t = 9; b.d = 0; } if (b.t > b.d) { b.t = 0; b.d = rnd(2, 6); if (R() < .5 || d < 1.5) { const a = d > 4.6 ? angTo(cx - b.x, cz - b.z) : d < 1.5 ? slot : rnd(0, TAU), q = d < 1.5 ? 2.4 : rnd(1, 2.6); b.wx = (d < 1.5 ? cx : b.x) + Math.sin(a) * q; b.wz = (d < 1.5 ? cz : b.z) + Math.cos(a) * q; } else { b.wx = b.x; b.wz = b.z; b.st = R() < .75 ? BA.eat : BA.idle; } if (R() < .08) g.fx(b.k === DUCK ? 'quack' : 'cluck', b.x, b.z, { r: 18 }); if (b.k === ROOSTER && !b.young && g.hod > 5.2 && g.hod < 7 && R() < .4) { b.st = BA.call; b.d = 2.4; b.wx = b.x; b.wz = b.z; g.fx('crow', b.x, b.z, { r: 50 }); } }
    if (Math.hypot(b.wx - b.x, b.wz - b.z) > .15) this.walk(b, b.wx, b.wz, b.k === DUCK ? .5 : .55, dt, cx, cz); else if (b.st === BA.walk || b.st === BA.run) b.st = BA.idle; return true;
  }
  /** เดินตรงไปยังจุดหมาย ลอดใต้เล้าได้ แต่ไม่ทะลุรั้ว กำแพง หรือลงน้ำ */
  private walk(b: Beast, tx: number, tz: number, sp: number, dt: number, cx: number, cz: number): void {
    const w = this.g.w, dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz); if (d < .05) { b.st = BA.idle; return; } const s = Math.min(d, sp * dt), x = b.x + dx / d * s, z = b.z + dz / d * s, i = idx(Math.floor(x), Math.floor(z)), under = Math.abs(x - cx) < 1.1 && Math.abs(z - cz) < 1.1;
    b.a += clamp(angDiff(b.a, angTo(dx, dz)), -9 * dt, 9 * dt); if (inMap(Math.floor(x), Math.floor(z)) && (under || !w.block[i]) && (w.floor[i] !== FL.water || b.k === DUCK) && w.ray(b.x, b.z, x, z, edgeSolid) < 0) { b.x = x; b.z = z; } else { b.wx = b.x; b.wz = b.z; b.t = b.d; } b.st = b.k === DUCK && (w.floor[i] === FL.water || w.floor[i] === FL.paddy) ? BA.swim : sp > 1 ? BA.run : BA.walk;
  }
  /** ควายที่เชื่องแล้ว: ถูกจูงก็เดินตาม ไม่อย่างนั้นเล็มหญ้าอยู่แถวที่ผูกไว้ */
  private buffalo(b: Beast, dt: number, think: boolean): void {
    const { g } = this, w = g.w, G = g.beasts, own = b.lead ? g.pls.get(b.lead) : undefined, busy = g.live.some(p => p.cont === 'b' + b.id); if (b.lead && (!own || own.dead || !own.conn)) this.tie(b); if (busy) { b.wx = b.x; b.wz = b.z; if (b.st === BA.walk || b.st === BA.run) b.st = BA.idle; return; }
    if (b.lead && own) {
      const d = Math.hypot(own.x - b.x, own.z - b.z); if (d > 26 || own.veh) { this.tie(b); g.tell(own, own.veh ? 'ควายขึ้นรถด้วยไม่ได้ มันรออยู่ตรงนี้' : 'เชือกหลุดมือ ควายรออยู่ข้างหลัง', 'warn'); return; }
      if (think) { if (d < 2.3) { b.wx = b.x; b.wz = b.z; } else if (w.clear(b.x, b.z, own.x, own.z)) { b.wx = own.x; b.wz = own.z; } else { const f = g.zeds.flows.to(own.x, own.z, g.time), x = Math.floor(b.x), q = Math.floor(b.z); let c = f.at(x, q), tx = own.x, tz = own.z; for (const [ax, az] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const n = f.peek(x + ax, q + az); if (n < c && w.ray(x + .5, q + .5, x + ax + .5, q + az + .5, edgeSolid) < 0) { c = n; tx = x + ax + .5; tz = q + az + .5; } } b.wx = tx; b.wz = tz; } }
      if (Math.hypot(b.wx - b.x, b.wz - b.z) < .2) { b.st = BA.idle; return; } G['go'](b, d > 7 ? 5 : d > 4 ? 3.4 : 2.3, dt); return;
    }
    if (b.t > b.d) { b.t = 0; b.d = rnd(4, 9); const far = Math.hypot(b.x - b.hx, b.z - b.hz) > 2.2, a = far ? angTo(b.hx - b.x, b.hz - b.z) : rnd(0, TAU); if (R() < .4 || far) { b.wx = b.x + Math.sin(a) * 1.4; b.wz = b.z + Math.cos(a) * 1.4; b.st = BA.walk; } else { b.wx = b.x; b.wz = b.z; b.st = R() < .7 ? BA.eat : BA.idle; } if (R() < .05) g.fx('moo', b.x, b.z, { r: 24 }); } b.sp = .7; G['go'](b, .7, dt);
  }
  /** ทุกชั่วโมงเกม: กินอาหาร ออกไข่ ฟักลูก ลูกโต และปุ๋ย */
  private herd(): void {
    const { g } = this, grow = g.opt.grow, l = g.beasts.list, flock = l.filter(b => b.coop && !b.dead).length; let spare = FLOCK_MAX - flock; const lay = g.live.some(q => can(q, 'barn')) ? 1.5 : 1;
    for (const [id, s] of g.s.os) {
      if (!s.coop) continue; const o = g.w.objs.get(id); if (!o) continue; this.settle(id); const c = g.s.os.get(id)!.coop!, was = JSON.stringify([Math.floor(c.e), Math.floor(c.m), Math.ceil(c.f)]), mine = l.filter(b => b.coop === id && !b.dead), big = mine.filter(b => !b.young), fed = c.f > 0; c.n = mine.length; if (!mine.length) continue; c.f = +Math.max(0, c.f - mine.length / 12).toFixed(3);
      c.e = +Math.min(COOP_E, c.e + big.filter(b => b.k !== ROOSTER).length * grow * lay / (fed ? 10 : 32)).toFixed(3); c.m = +Math.min(COOP_M, c.m + mine.length * grow / 30).toFixed(3); const pair = big.some(b => b.k === HEN) && big.some(b => b.k === ROOSTER), ducks = big.filter(b => b.k === DUCK).length > 1;
      if (fed && (pair || ducks) && mine.length < COOP_N && spare > 0 && R() < grow / 48 && this.room()) { const k = pair && (!ducks || R() < .6) ? (R() < .65 ? HEN : ROOSTER) : DUCK, m = big.find(b => b.k === (k === DUCK ? DUCK : HEN))!, y = g.beasts.add(k, m.x, m.z); if (y) { y.coop = id; y.v |= VB.tame | VB.young; y.young = 72; y.hx = m.hx; y.hz = m.hz; spare--; c.n++; const [x, z] = g.w.objCenter(o); for (const p of g.live) if (Math.hypot(p.x - x, p.z - z) < 40) g.tell(p, k === DUCK ? 'ลูกเป็ดฟักออกมาตัวหนึ่งที่เล้า' : 'ลูกไก่ฟักออกมาตัวหนึ่งที่เล้า', 'good'); } }
      if (JSON.stringify([Math.floor(c.e), Math.floor(c.m), Math.ceil(c.f)]) !== was || c.n !== mine.length) g.setOs(id, g.s.os.get(id)!);
    }
    for (const b of l) { if (b.dead) continue; if (b.young) { b.young -= grow; if (b.young <= 0) { delete b.young; b.v &= ~VB.young; } } if (b.k === BUFFALO) { b.dung = (b.dung ?? R() * 20) + (b.v & VB.tame ? 2 : 1) * grow; if (b.dung >= 22) { b.dung = 0; let n = 0; for (const i of g.items.values()) if (i.t === MANURE && Math.hypot(i.x - b.x, i.z - b.z) < 10) n++; if (n < 3) g.dropItem(g.item('manure'), b.x + rnd(-.6, .6), b.z + rnd(-.6, .6)); } } }
  }

  // ───────── ทุกชั่วโมงเกม ─────────
  hourly(): void {
    const { g } = this, s = g.s, grow = g.opt.grow, done: [Obj, string][] = [];
    for (const [id, st] of s.os) {
      const o = g.w.objs.get(id); if (!o) continue; const d = OBJS[o.t]; let ch = false;
      const c = st.crop; if (c) { const C = CROPS[c.k]; if (d.id === 'ricefield') c.w = 1; if (C && st.fert! > 0 && c.g < 1 && c.w > .05) { const was = c.g; c.g = Math.min(1, c.g + grow / C.hours * FERT_UP); ch = c.g >= 1 || Math.floor(c.g * 8) !== Math.floor(was * 8); } }
      const t = st.tree; if (t) { const T = FARM_TREES[t.k]; if (!T) continue; const was = t.g; t.g = Math.min(1, t.g + grow / T.hours * ((t.w > .05 ? 1 : .55) + (st.fert! > 0 ? FERT_UP : 0))); t.w = Math.max(0, Math.min(1, t.w - .02 + s.rain * .5)); ch = Math.floor(t.g * 10) !== Math.floor(was * 10) || ch; if (t.g >= 1) done.push([o, T.obj]); }
      if (st.fert! > 0) { if (st.pick! > s.hour) st.pick! -= FERT_UP; st.fert!--; if (st.fert! <= 0) { delete st.fert; ch = true; } }
      if (ch) g.setOs(id, st);
    }
    this.herd(); this.traps(); this.keep(); this.forage(); this.power(); this.wells();
    for (const p of g.live) if (p.buff.full > s.hour) p.s.hu = Math.min(100, p.s.hu + 1.1 * g.opt.need); // อยู่ท้อง: ชั่วโมงละ 2.5 เหลือราว 1.4
    // ต้นที่โตเต็มที่กลายเป็นไม้ผลจริง ออกลูกชุดแรกในราวครึ่งวันถึงหนึ่งวัน
    for (const [o, k] of done) { g.delObj(o.id); const n = g.addObj(OT(k), o.x, o.z, o.r, o.v); g.setOs(n.id, { pick: s.hour + rnd(10, 22) / grow }); }
  }
}
