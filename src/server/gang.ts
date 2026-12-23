/** กลุ่มโจรโรงเลื่อยเก่า: ดักเก็บค่าผ่านทางบนถนนนอกเมือง ปล้นฐาน เฝ้าค่าย และแลกของหน้าประตู
 *  ร่างของแต่ละคนถูกสร้างเฉพาะตอนที่มีผู้เล่นอยู่ใกล้ ตอนไม่มีใครตื่นเหลือแค่ดูเวลาทุกครึ่งวินาที */
import { ACT, BASE_R, FL, TAU, angDiff, angTo, clamp } from '../shared/const';
import { OBJS, OT } from '../shared/defs';
import { BOSS, FEE_H, GA, GATE, MEN, SAY, THUGS, armed, ask, bill, cow, cut, draw, fee, gangOps, pcs, sum, swaps, sway, total, worth, type GangS, type Price, type Side } from '../shared/gang';
import { put, totalW } from '../shared/inv';
import { T, def, itemWeight, type Item, type Melee } from '../shared/items';
import { PF, type C2S } from '../shared/net';
import { YARD, inCore, inYard } from '../shared/outer';
import { NPC0 } from '../shared/story';
import { edgeClimb, edgeSolid, idx, inMap, type Obj, type World } from '../shared/world';
import { FAR } from './flow';
import type { Man } from './folk';
import type { Game } from './game';
import { B, Crew, type Bad } from './thug';
import type { Pl, Veh } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), any = <X>(l: readonly X[]): X => l[Math.floor(R() * l.length)];
const CRATE = OT('pcrate'), CAP = OBJS[OT('pcrate')].cap ?? 80, ROAD = new Set<number>([FL.asphalt, FL.dirt, FL.concrete, FL.gravel]);
/** ลำดับใน folk.ts: ดาบตำรวจที่เฝ้าฐานเก่ง */
const COP = 2;
/** คนที่พกปืน */
const GUNS = [1, 4];
/** ที่วางลังของที่ปล้นมาในค่าย */
const SPOTS: readonly [number, number][] = [[46, 33], [48, 33], [50, 33], [44, 33], [46, 35], [48, 35], [50, 35], [44, 35], [47, 54], [45, 54]];
/** จุดยืนในค่าย: หัวหน้าข้างกองของ สองคนเฝ้าประตู ที่เหลือกระจายในลาน */
const POSTS: readonly [number, number][] = [[47.5, 36.6], [56.4, 43.3], [56.4, 47.6], [50.5, 45.5], [43.5, 36.5], [41.5, 47.5], [36.5, 36.5], [47.5, 52.5]];
/** ช่องรอบธงที่ลองเดินเข้าไปหา */
const AIMS: readonly [number, number][] = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [4, 1], [-4, 1], [1, 5], [1, -5], [7, 0], [-7, 0], [0, 8], [0, -8]];
/** ห่างกันอย่างน้อยกี่ชั่วโมงจากคืนบุกใหญ่ */
const CLEAR = 12;
/** ปล้นฐานซ้ำทุกกี่ชั่วโมง ตามระดับความยาก */
const GAP: readonly [number, number][] = [[72, 104], [54, 92], [48, 74]];

/** เรื่องที่กำลังเกิดขึ้น: ดักบนถนน (0) หรือปล้นฐาน (1) */
export interface Act {
  k: 0 | 1; /** 0 กำลังออกมา 1 รอคำตอบ 2 สู้กัน 3 แยกย้าย */ st: 0 | 1 | 2 | 3; /** ผู้เล่นที่โดนเรียก */ who: number; x: number; z: number; /** เข้าช่วงนี้เมื่อ และรอถึงเมื่อ */ t: number; end: number;
  p: Price; hag: boolean; /** คนพูด */ by: number; /** มากี่คน หมดสภาพไปแล้วกี่คน */ n: number; lost: number; /** ไม่เจอใครมากี่วินาที */ far: number; /** ผู้เล่นหนีไปเมื่อ */ ran: number; /** ได้ของไปแล้ว */ took: Price; /** เร่งไปแล้ว */ hur: boolean; /** ได้สู้กันแล้ว */ war: boolean; /** ชั่งใจไปแล้วตอนเสียไปกี่คน */ seen: number; /** ปล้นฐาน: ขนได้อีกเท่าไร (มูลค่า) */ cap?: number; /** เรียกตอนอยู่ในรถ จึงคุยกันได้ไกลกว่า แม้ลงจากรถแล้ว */ car?: boolean;
}

export class Gang {
  /** คนที่มีร่างอยู่ในโลกตอนนี้ */
  men: Bad[] = []; act: Act | null = null; gen = 0; /** ลำดับของคนที่ยังอยู่ */ up: number[] = Array.from({ length: MEN }, (_, i) => i); /** พักแผลถึงชั่วโมง */ rest = new Map<number, number>();
  mood = 0; met = false; paid = 0; hate = 0; out = 0; next: number; raid: number; warned = false; from: [number, number] | null = null; /** ช่องใกล้ธงที่เดินถึงได้จริง (ธงอาจโดนของล้อมไว้) */ aim: [number, number] | null = null; /** ลังในค่ายที่เก็บของที่ปล้นมา */ box: number[] = []; sold = 0; private sday = 0; private grow = 0; private lastSiege = -99;
  /** ตัวสุ่มของการต่อรองและการยอมแพ้ บททดสอบเปลี่ยนให้ออกผลที่ต้องการได้ */
  luck: () => number = Math.random;
  private crew: Crew; private slowT = 0; private sent = ''; private on: boolean; private filled = false; private heat = new Map<number, number>(); private alarm = 0; private quiet = 0; private mute = 0; private hiT = 0; private way = { x: 0, z: 0, t: -99 }; private dustT = 0;
  constructor(private g: Game) {
    this.crew = new Crew(g, this); this.on = g.w.places.some(p => p.k === 'gang'); const h = g.hour; this.next = Math.max(h + rnd(3, 8), 24 + rnd(8, 14)); this.raid = this.slot(Math.max(h + rnd(20, 44), 48 + rnd(9, 30)));
  }

  // ───────── สถานะ ─────────
  att(): number { const h = this.g.hour; return h < this.out ? GA.out : h < this.paid ? GA.paid : h < this.hate ? GA.hate : GA.calm; }
  get boss(): string { return BOSS[this.gen % BOSS.length]; }
  who(id: number): Pl | undefined { for (const b of this.men) if (b.p.id === id) return b.st === B.give ? undefined : b.p; return undefined; }
  /** กำลังเป็นศัตรูกับเรา */
  foe(b: Bad): boolean { return b.st === B.fight || b.st === B.loot || (b.st === B.flee && !b.calm); }
  raiding(b: Bad): boolean { return !b.home && this.act?.k === 1; }
  /** คนที่พร้อมออกงานและยังไม่มีร่างอยู่ในโลก */
  private fit(): number[] { const h = this.g.hour; return this.up.filter(i => (this.rest.get(i) ?? 0) <= h && !this.men.some(b => b.i === i)); }
  private able(): number { const h = this.g.hour; return this.up.filter(i => (this.rest.get(i) ?? 0) <= h && !this.men.some(b => b.i === i && (b.st === B.give || (b.st === B.flee && !b.calm)))).length; }
  private stolen(): Price { const l: Item[][] = []; for (const id of this.box) if (this.g.w.objs.has(id)) l.push(this.g.conts.get('o' + id) ?? []); return l.length ? sum(l) : []; }
  state(): GangS {
    const a = this.att(), A = this.act, r = (n: number): number => +n.toFixed(1); let hot = 0; for (const b of this.men) if (b.st === B.fight || b.st === B.loot) hot |= 1 << b.i; const o = this.box.map(i => this.g.w.objs.get(i)).find(q => q && this.g.conts.get('o' + q.id)?.length), G = a === GA.calm || a === GA.paid ? this.men.find(b => b.home && b.i > 0 && b.st === B.stand && Math.hypot(b.p.x - GATE.x, b.p.z - GATE.z) < 6) : undefined;
    return {
      k: this.met && this.g.opt.gang, a, to: r(a === GA.hate ? this.hate : a === GA.paid ? this.paid : a === GA.out ? this.out : 0), n: this.up.length, b: this.boss, m: r(this.mood), loot: this.stolen().slice(0, 6), ...(o ? { at: [o.x + .5, o.z + .5] as [number, number] } : {}), hot, g: G?.p.id ?? 0, sold: this.sday === this.g.day ? this.sold : 0,
      ...(this.warned && this.from ? { raid: [r(this.raid), this.from[0], this.from[1]] as [number, number, number] } : A?.k === 1 && A.st < 3 ? { raid: [r(this.raid), r(A.x), r(A.z)] as [number, number, number] } : {}), ...(A?.st === 1 ? { deal: { r: A.k === 1, by: A.by, x: r(A.x), z: r(A.z), p: A.p, h: A.hag, to: A.who, e: Math.round(A.end * 1000), n: A.n } } : {}),
    };
  }
  /** ส่งให้หน้าจอเฉพาะตอนที่เปลี่ยน */
  push(): void { const s = this.state(), k = JSON.stringify(s); if (k === this.sent) return; this.sent = k; this.g.all({ k: 'gang', s }); }
  private meet(): void { if (!this.met) { this.met = true; this.g.dirty = true; } }
  private cheer(n: number): void { this.mood = clamp(this.mood + n, -3, 3); }

  // ───────── ทุก tick ─────────
  update(dt: number): void {
    const { g } = this; if (!g.live.length) { if (this.act) { this.act.t += dt; this.act.end += dt; } return; } if (g.s.q.done || !this.on || !g.opt.gang) return; this.slowT += dt; if (this.slowT >= .5) { this.slowT -= .5; this.slow(); } const M = this.men; if (!M.length) return;
    const tg = g.targets(); for (const b of M) if (b.st !== B.give) tg.push(b.p); for (const b of [...M]) this.crew.step(b, dt);
    for (let i = 1; i < M.length; i++) for (let j = 0; j < i; j++) { const a = M[i].p, b = M[j].p, dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz); if (l < .62 && l > 1e-3) { const k = (.62 - l) * 2.4 * dt / l; [a.x, a.z] = g.w.move(a.x, a.z, dx * k, dz * k, .27); [b.x, b.z] = g.w.move(b.x, b.z, -dx * k, -dz * k, .27); } }
  }
  private slow(): void {
    const { g } = this, h = g.hour; if (g.base.on) this.lastSiege = h; if (this.sday !== g.day) { this.sday = g.day; this.sold = 0; } this.years(h); const A = this.act;
    if (A) { if (A.k === 0) this.road(A); else this.home(A); if (A.st === 2) this.brawl(A); if (this.act === A && !this.men.some(b => !b.home)) this.finish(A); } else if (h >= this.raid - 1) this.due(h); else if (h >= this.next) this.scout(h);
    this.camp(); if (this.out <= h && this.met && this.able() <= 2 && this.up.length > 0 && (this.alarm || A)) this.broken(); this.push();
  }
  /** คนเพิ่มวันละคน และกลุ่มใหม่ย้ายเข้ามาหลังกลุ่มเดิมแตก */
  private years(h: number): void {
    const { g } = this; if (this.out && h >= this.out) {
      const F = g.base.flag; if (F && inYard(F)) { this.out = h + 24; return; } this.out = 0; this.gen++; this.up = [0, 1, 2, 3, 5, 6]; this.rest.clear(); this.mood = 0; this.hate = this.paid = 0; this.grow = h + 24; this.next = h + rnd(8, 20); this.raid = this.slot(h + rnd(36, 60)); g.say(`มีควันไฟขึ้นที่โรงเลื่อยเก่าอีกแล้ว กลุ่มของ${this.boss}ย้ายเข้ามาอยู่แทน`, 'warn'); g.dirty = true; return;
    }
    if (this.up.length >= MEN || h < this.out) { this.grow = h + 24; return; } if (!this.grow) this.grow = h + 24; if (h >= this.grow) { this.grow = h + 24; const i = Array.from({ length: MEN }, (_, k) => k).find(k => !this.up.includes(k)); if (i !== undefined) { this.up.push(i); this.up.sort((a, b) => a - b); } }
    // ศพของกลุ่มไม่ถูกเก็บตามปกติเพราะเป็นศพที่มีชื่อ จึงต้องเก็บเอง
    if (g.time > this.dustT) { this.dustT = g.time + 30; const l = [...g.corpses.values()].filter(c => (c.p?.c ?? 0) >= 100); l.forEach((c, k) => { if (h - (c.h ?? h) < 30 && l.length - k <= 10) return; g.corpses.delete(c.id); g.conts.delete('c' + c.id); g.all({ k: 'co-', id: c.id }); }); }
  }

  /** ห้องปิดกลุ่มโจร: หายไปจากถนนและค่ายทั้งหมด ของที่ปล้นไปยังอยู่ในลังที่ค่ายให้ไปเอาคืน */
  quit(): void { for (const b of [...this.men]) this.left(b); this.men = []; this.act = null; this.warned = false; this.from = null; this.alarm = 0; this.filled = false; this.push(); this.g.dirty = true; }
  /** เปิดกลุ่มโจรอีกครั้ง ให้เวลาตั้งตัวก่อน */
  back(): void { const h = this.g.hour; this.hate = this.paid = 0; this.next = h + rnd(6, 14); this.raid = this.slot(h + rnd(24, 44)); this.push(); this.g.dirty = true; }

  // ───────── คนในกลุ่ม ─────────
  private summon(i: number, x: number, z: number): Bad { const b = this.crew.born(i, i ? THUGS[i].n : this.boss, x, z); this.men.push(b); return b; }
  remove(b: Bad): void { const i = this.men.indexOf(b); if (i >= 0) this.men.splice(i, 1); }
  /** ถอยพ้นสายตาไปแล้ว ของที่ขนมาไปอยู่ในลังที่ค่าย */
  left(b: Bad): void { const { g } = this; if (b.bag.length) { const A = this.act; if (A && !b.home) A.took = this.merge(A.took, sum([b.bag])); this.stash(b.bag); b.bag = []; } if (b.p.s.hp < b.max * .6 || !b.p.eq.main) this.rest.set(b.i, g.hour + rnd(12, 22)); this.remove(b); g.dirty = true; }
  dead(b: Bad): void { this.up = this.up.filter(i => i !== b.i); if (this.up.length < MEN && !this.grow) this.grow = this.g.hour + 24; }
  /** ตาย หนี หรือยอมแพ้ไปหนึ่งคน */
  fell(b: Bad, died: boolean): void { this.cheer(died ? -.4 : -.15); const A = this.act; if (A && !b.home) A.lost++; if (b.i === 0 && b.st !== B.flee) this.broken(); this.g.dirty = true; }
  /** หัวหน้าล้มหรือคนหมดสภาพเกือบหมด: ไม่มีการปล้นอีกหลายวัน */
  private broken(): void {
    const { g } = this, h = g.hour; if (this.out > h) return; this.meet(); this.out = h + rnd(144, 192); this.paid = this.hate = 0; this.warned = false; this.from = null; this.alarm = 0; for (const b of this.men) if (b.st !== B.give) { this.crew.set(b, B.flee); b.calm = false; } if (this.act) this.act.st = 3; const L = this.stolen();
    g.big('กลุ่มโจรแตกแล้ว', L.length ? 'ของที่โดนปล้นไปยังอยู่ในลังที่โรงเลื่อยเก่า' : 'ถนนนอกเมืองปลอดภัยไปอีกหลายวัน', 'good'); for (const q of g.live) if (this.men.some(b => Math.hypot(b.p.x - q.x, b.p.z - q.z) < 50)) { g.xp(q, 'guns', 40); g.xp(q, 'melee', 40); q.s.pa = Math.max(0, q.s.pa - 30); q.meKey = ''; } g.dirty = true;
  }
  /** จุดที่จะถอยไป: ห่างผู้เล่นและเดินถึง คนในกลุ่มใช้ร่วมกัน */
  exit(b: Bad): [number, number] {
    const { g } = this, p = b.p, W = this.way; if (g.time - W.t < 12) { const d = Math.hypot(W.x - p.x, W.z - p.z); if (d > 9 && d < 36 && this.crew.near(W.x, W.z) > 12) return [W.x, W.z]; } let q: Pl | undefined, qd = Infinity; for (const o of g.live) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < qd) { qd = d; q = o; } } const a0 = q ? angTo(p.x - q.x, p.z - q.z) : 0; let n = 0;
    for (let t = 0; t < 24 && n < 7; t++) { const a = a0 + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .3, d = rnd(24, 33), x = Math.floor(p.x + Math.sin(a) * d) + .5, z = Math.floor(p.z + Math.cos(a) * d) + .5; if (!this.crew.free(x, z) || g.w.bld[idx(Math.floor(x), Math.floor(z))] || this.crew.near(x, z) < qd * .7) continue; n++; const c = g.folk.ways.to(x, z, g.time).at(Math.floor(p.x), Math.floor(p.z)); if (c === FAR || c > d * 24) continue; this.way = { x, z, t: g.time }; return [x, z]; }
    return [p.x + Math.sin(a0) * 12, p.z + Math.cos(a0) * 12];
  }
  /** ไม่มีใครให้สู้แล้ว */
  idle(b: Bad): void {
    const { g } = this, A = this.act; if (b.home) { if (g.time - b.seen > 6) this.crew.set(b, B.stand); return; } if (g.time < b.sT) return; b.sT = g.time + .5; if (A?.k !== 1 || A.st !== 2) return; const k = b.bag.length > 3 ? '' : this.goal(b); if (k) { this.crew.set(b, B.loot); b.T = g.time; b.goal = k; } else if (b.bag.length || g.time - A.t > 25) { this.crew.set(b, B.flee); b.calm = false; }
  }
  done(b: Bad): void { const k = R() < .4 && totalW(b.bag) < 9 ? this.goal(b) : ''; if (k) { b.goal = k; b.T = this.g.time; } else { this.crew.set(b, B.flee); b.calm = false; } }
  /** ผู้เล่นหรือคนที่ฐานลงมือก่อน */
  provoked(b: Bad, by: Pl): void {
    const { g } = this; if (by.id >= NPC0 + 100) return; if (b.home) { this.paid = 0; this.hate = Math.max(this.hate, g.hour + 30); this.raise(by, true); return; } const A = this.act; if (A && (A.st < 2 || (A.st === 3 && b.calm))) this.war(A);
  }
  private war(A: Act): void {
    const { g } = this, now = g.time; if (A.st === 2) return; const was = A.st; A.st = 2; A.war = true; A.t = now; A.far = 0; this.paid = 0; this.hate = Math.max(this.hate, g.hour + rnd(24, 36)); this.cheer(-.5); const M = this.men.filter(b => !b.home && b.st !== B.give && b.st !== B.fight && !(b.st === B.flee && !b.calm)); const H = A.k ? this.aim ?? g.base.at() : null, q = g.pls.get(A.who); for (const b of M) { this.crew.set(b, B.fight); b.foeT = now + rnd(.2, .8); b.cool = now + rnd(.6, 1.5); if (H) [b.lx, b.lz] = H; else if (q) { b.lx = q.x; b.lz = q.z; } }
    if (A.k) A.cap ??= total(sum(this.store().map(o => o[1]))) * .42; if (A.k === 1 && was < 3) { const n = M.length >= 4 ? 2 : M.length === 3 ? 1 : 0; for (const b of M.filter(o => o.i > 0 && !GUNS.includes(o.i)).slice(0, n)) { const k = this.goal(b); if (k) { this.crew.set(b, B.loot); b.goal = k; } } } const s = this.voice(A); if (s) this.crew.say(s, any(SAY.fight)); g.dirty = true; this.push();
  }
  private voice(A: Act): Bad | undefined { return this.men.find(b => b.i === A.by && !b.home && b.st !== B.give) ?? this.men.find(b => !b.home && b.st !== B.give); }
  /** แยกย้ายกันกลับ calm = ไม่ได้หนี */
  private leave(A: Act, calm: boolean): void { A.st = 3; A.t = this.g.time; for (const b of this.men) if (!b.home && b.st !== B.give) { this.crew.set(b, B.flee); b.calm = calm; } this.g.dirty = true; }
  private merge(a: Price, b: Price): Price { const m = new Map(a); for (const [t, n] of b) m.set(t, (m.get(t) ?? 0) + n); return [...m]; }
  /** เรื่องจบ ทุกคนไปหมดแล้ว */
  private finish(A: Act): void {
    const { g } = this; this.act = null; this.from = null; if (A.k === 1 && A.t) { if (this.att() !== GA.out && this.raid <= g.hour) this.raid = this.slot(g.hour + rnd(...GAP[g.opt.diff])); if (A.war) g.say(A.took.length ? `โจรกลับไปแล้ว ของที่หายไป: ${bill(A.took)}` : 'โจรกลับไปแล้ว ไม่มีของหาย', A.took.length ? 'warn' : 'good'); } g.dirty = true;
  }
  /** เก็บของเข้าลังในค่าย ลังเต็มก็ตั้งลังใหม่ */
  private stash(l: readonly Item[]): void {
    const { g } = this, w = g.w; this.box = this.box.filter(i => w.objs.has(i)); for (const i of l) {
      let c: Item[] | undefined; for (const id of this.box) { const q = g.conts.get('o' + id) ?? []; g.conts.set('o' + id, q); if (totalW(q) + itemWeight(i) <= CAP) { c = q; break; } }
      if (!c && this.box.length < 4) { const at = SPOTS.find(([x, z]) => !w.block[idx(x, z)] && !w.at[idx(x, z)]?.length); if (at) { const o = g.addObj(CRATE, at[0], at[1], 0, 0); c = []; g.conts.set('o' + o.id, c); this.box.push(o.id); } } if (c) put(c, i);
    } for (const id of this.box) g.showCont('o' + id); g.dirty = true;
  }

  // ───────── คำตอบของผู้เล่น ─────────
  /** {k:'deal', o:'pay'|'haggle'|'fight'} */
  answer(p: Pl, m: C2S): void {
    const A = this.act, { g } = this; if (!A || A.st !== 1 || p.dead || p.down > 0 || p.sleep || p.saved || typeof m.o !== 'string') return; if (!this.men.some(b => !b.home && Math.hypot(b.p.x - p.x, b.p.z - p.z) < (A.k ? 45 : 32))) { g.tell(p, 'อยู่ไกลเกินไป ตะโกนไม่ถึง', 'warn'); return; }
    if (m.o === 'pay') this.pay(A, p); else if (m.o === 'haggle') { if (A.hag) this.haggle(A, p); } else if (m.o === 'fight') { const s = this.voice(A); if (this.luck() < cow(this.side(p, A.n))) { g.book.add(p, 'scare'); if (s) this.crew.say(s, any(SAY.back)); g.say(`${p.name} ขู่จนโจรถอยไปเอง`, 'good'); g.xp(p, 'sneak', 30); this.after(A); this.leave(A, true); } else this.war(A); } this.push();
  }
  /** ฝั่งเรามีใครบ้างที่โจรมองเห็น */
  private side(p: Pl, men: number): Side { const { g } = this, l = [...g.live, ...g.folk.around.map(f => f.p)].filter(q => q.down <= 0 && Math.hypot(q.x - p.x, q.z - p.z) < 18), a = l.map(q => armed(q.inv.find(i => i.u === q.eq.main))); return { gun: a.some(q => q.gun), arm: a.some(q => q.arm), mates: l.filter(q => q !== p).length, mood: this.mood, men }; }
  private haggle(A: Act, p: Pl): void {
    const { g } = this, s = this.voice(A); A.hag = false; if (this.luck() < sway(this.side(p, A.n))) { const q = cut(A.p); if (q) { A.p = q; A.end = Math.max(A.end, g.time + 15); if (s) this.crew.say(s, any(SAY.less)); g.xp(p, 'sneak', 15); g.book.add(p, 'deal'); return; } if (s) this.crew.say(s, any(SAY.same)); return; }
    this.cheer(-.3); A.end = Math.min(A.end, g.time + 12); if (s) this.crew.say(s, any(SAY.angry)); if (g.opt.diff === 2 && this.luck() < .35) this.war(A);
  }
  /** กองของที่ใช้จ่ายได้: ลังของฐานก่อน แล้วค่อยหยิบจากตัวคนจ่าย */
  private purse(A: Act, p: Pl | undefined): Item[][] { return [...(A.k ? this.store().map(s => s[1]) : []), ...(p ? [p.inv] : [])]; }
  private pay(A: Act, p: Pl): void {
    const { g } = this, s = this.voice(A), L = this.purse(A, p), has = (t: number): number => L.reduce((a, l) => a + pcs(l, t), 0); if (!A.p.every(([t, n]) => has(t) >= n)) {
      const q = g.pls.get(A.who); if (A.k === 0 && q && q !== p && q.conn && !q.dead && A.p.every(([t, n]) => pcs(q.inv, t) >= n)) { g.tell(p, `ของที่เขาขออยู่กับ ${q.name} ให้เขาเป็นคนจ่าย`, 'warn'); return; } A.p = this.quote(A, q?.conn && !q.dead && A.k === 0 ? q : p); if (!A.p.length) { this.waive(A); return; } if (s) this.crew.say(s, any(SAY.short)); return;
    }
    const got: Item[] = []; for (const [t, n] of A.p) { let k = n; for (const l of L) { if (k <= 0) break; const d = draw(l, t, k, () => g.uid++); for (const i of d) k -= pieces(i); got.push(...d); } } if (s) { s.bag.push(...got); this.crew.say(s, any(SAY.paid)); } else this.stash(got);
    p.dInv = p.dPub = true; p.meKey = ''; if (A.k) for (const [k] of this.store(true)) g.showCont(k); g.say(`${p.name} จ่ายให้โจร: ${bill(A.p)}`, 'warn'); g.book.add(p, 'toll'); g.fx('pick', p.x, p.z, { r: 12 }); A.took = A.p; this.cheer(.5); this.hate = 0; this.paid = g.hour + (A.k ? rnd(52, 70) : rnd(22, 28)); this.after(A); this.leave(A, true);
  }
  /** ไม่มีอะไรให้เอา */
  private waive(A: Act): void { const s = this.voice(A); if (s) this.crew.say(s, any(SAY.none)); this.after(A); this.leave(A, true); }
  /** จบเรื่องกันดี ๆ: เว้นระยะก่อนรอบต่อไป */
  private after(A: Act): void { const h = this.g.hour; this.next = Math.max(this.next, h + rnd(20, 30)); if (A.k === 1) this.raid = this.slot(h + rnd(...GAP[this.g.opt.diff])); }
  private quote(A: Act, p: Pl): Price { const d = this.g.opt.diff; if (A.k) { const q = ask(this.store().map(s => s[1]), .25, 4, [16, 26, 38][d]); if (q.length) return q; } return ask([p.inv], .25, 3, [6, 9, 13][d]); }

  // ───────── ดักบนถนน ─────────
  /** ถึงเวลาแล้ว รอจังหวะที่มีคนเดินหรือขับอยู่บนถนนนอกเมือง */
  private scout(h: number): void {
    const { g } = this, a = this.att(); if (g.day < 2 || a >= GA.paid || g.hod < 7.5 || g.hod > 17.5 || g.base.tense || g.s.q.eta || this.warned || this.raid - h < 2) return;
    for (const p of g.live) { if (p.down > 0 || p.sleep || p.saved || p.up || inCore(p.x, p.z) || g.time < p.prot) continue; const v = p.veh ? g.vehs.get(p.veh) : undefined; if (v ? p.seat !== 0 || Math.abs(v.v) < 3 : p.spd < 1.2) continue; if (this.luck() < .05 && this.toll(p)) return; }
  }
  /** วางคนดักข้างหน้าผู้เล่นคนนี้ คืน false ถ้าตรงนี้ไม่เหมาะ */
  toll(p: Pl): boolean {
    const { g } = this, w = g.w; if (this.act || !this.on || inCore(p.x, p.z)) return false; const v = p.veh ? g.vehs.get(p.veh) : undefined, a = v ? (v.v < 0 ? v.a + Math.PI : v.a) : p.a, r = lane(w, p.x, p.z), D = v ? 38 : 25; if (!r) return false; const c = r.v ? Math.cos(a) : Math.sin(a), s = Math.sign(c); if (Math.abs(c) < .6) return false; const at = (l: number, o = 0): [number, number] => (r.v ? [r.c + o, p.z + s * l] : [p.x + s * l, r.c + o]);
    for (let i = 1; i <= D + 3; i++) { const [x, z] = at(i), X = Math.floor(x), Z = Math.floor(z), k = idx(X, Z); if (!inMap(X, Z) || inCore(x, z) || w.block[k] || !ROAD.has(w.floor[k]) || this.crew.deep(x, z)) return false; } const [x, z] = at(D); if (Math.hypot(x - GATE.x, z - GATE.z) < 62 || inYard(p) || g.zeds.list.filter(q => Math.hypot(q.x - x, q.z - z) < 15).length > 3) return false;
    const near = g.live.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 30).length, n = clamp(near + 1 + (g.opt.diff === 2 ? 1 : 0), 2, 4), ok = this.fit().filter(i => i > 0).sort(() => R() - .5), gun = ok.filter(i => GUNS.includes(i)).slice(0, n > 3 ? 2 : 1), M = [...gun, ...ok.filter(i => !GUNS.includes(i))].slice(0, n); if (M.length < 2) return false;
    this.act = { k: 0, st: 0, who: p.id, x: +x.toFixed(1), z: +z.toFixed(1), t: g.time, end: 0, p: [], hag: true, by: M[0], n: M.length, lost: 0, far: 0, ran: 0, took: [], hur: false, war: false, seen: 0 };
    M.forEach((i, k) => { const [px, pz] = at(D + rnd(-.4, .4), (k - (M.length - 1) / 2) * 1.5); let q: [number, number] | null = null; for (let t = 0; t < 16 && !q; t++) { const e = at(D + rnd(-1, 4), (r.w / 2 + rnd(2.5, 7)) * ((k + t) % 2 ? 1 : -1)); if (this.crew.free(e[0], e[1]) && w.clear(e[0], e[1], px, pz)) q = e; } q ??= at(D + 3 + k, (k - (M.length - 1) / 2) * 1.2); const b = this.summon(i, q[0], q[1]); b.px = px; b.pz = pz; b.fx = p.x; b.fz = p.z; b.p.a = angTo(px - q[0], pz - q[1]); }); this.next = g.hour + rnd(3, 6); g.dirty = true; return true;
  }
  private road(A: Act): void {
    const { g } = this, now = g.time, q = g.pls.get(A.who), M = this.men.filter(b => !b.home); if (!M.length) return; if (A.st < 2 && (!q || !q.conn || q.dead || q.down > 0)) { this.leave(A, true); return; } const s = this.voice(A); if (!s || !q) return; for (const b of M) if (b.st === B.stand) { b.fx = q.x; b.fz = q.z; } const d = Math.min(...M.map(b => Math.hypot(b.p.x - q.x, b.p.z - q.z))); if (A.st < 2) { A.x = +s.p.x.toFixed(1); A.z = +s.p.z.toFixed(1); }
    if (A.st === 0) { if (d < (q.veh ? 27 : 13.5) && this.crew.sight(s.p, q)) this.halt(A, q, s); else if (now - A.t > 45 || d > 62) this.leave(A, true); return; }
    if (A.st === 1) {
      if (d > (q.veh || A.car ? 34 : 25)) { A.ran = now; this.crew.say(s, any(SAY.run)); this.cheer(-.4); this.war(A); return; } if (now >= A.end) { this.war(A); return; } if (!A.hur && A.end - now < 12) { A.hur = true; this.crew.say(s, any(SAY.hurry)); }
      if (g.zeds.list.filter(z => z.tgt && Math.hypot(z.x - s.p.x, z.z - s.p.z) < 11).length > 4) { this.crew.say(s, any(SAY.zed)); this.after(A); this.leave(A, true); }
    }
  }
  private halt(A: Act, q: Pl, s: Bad): void {
    const { g } = this; this.meet(); A.st = 1; A.t = g.time; A.car = !!q.veh; A.end = g.time + 30; A.p = this.quote(A, q); this.next = g.hour + rnd(20, 30); this.crew.say(s, any(SAY.halt)); g.dirty = true; if (!A.p.length) g.after(2.5, () => { if (this.act === A && A.st === 1) { this.waive(A); this.push(); } });
  }

  // ───────── ระหว่างสู้ ─────────
  private brawl(A: Act): void {
    const { g } = this, now = g.time, F = this.men.filter(b => !b.home && (b.st === B.fight || b.st === B.loot)), s = F[0]; if (!s) { if (A.st === 2) A.st = 3; return; } if (A.k === 0 && A.ran && now - A.ran > 10) { this.crew.say(s, any(SAY.drop)); this.leave(A, true); return; }
    if (A.lost > A.seen) { A.seen = A.lost; if (A.lost * 2 >= A.n && this.luck() < [.95, .6, .35][g.opt.diff]) { this.crew.say(s, any(SAY.flee)); this.leave(A, false); return; } } if (now - A.t > (A.k ? 105 : 90) || (A.k === 1 && !this.haul() && !F.some(b => b.st === B.loot))) { this.crew.say(s, any(SAY.drop)); this.leave(A, false); return; }
    const near = g.live.filter(q => !q.saved && F.some(b => Math.hypot(b.p.x - q.x, b.p.z - q.z) < 30)), alive = near.filter(q => q.down <= 0 && g.time > q.prot); if (alive.length && F.some(b => now - b.seen < 6)) { A.far = 0; return; } A.far += .5; if (A.k === 1) { if (A.far > 5 && F.every(b => b.st === B.fight && !this.goal(b))) this.leave(A, false); return; } if (A.far < 6.5) return; // นานกว่าช่วงคุ้มกันตอนเน็ตหลุดแล้วกลับเข้ามา
    for (const q of near) if (q.down > 0) { const b = F.find(o => Math.hypot(o.p.x - q.x, o.p.z - q.z) < 14); if (b) { this.rob(A, q, b); break; } } this.leave(A, true);
  }
  /** หยิบของจากคนที่สู้ไม่ไหวแล้ว ไม่เกินที่ขอไว้ */
  private rob(A: Act | null, q: Pl, b: Bad): void { const { g } = this, want = A?.p.length ? A.p : ask([q.inv], .25, 3, 9), got: Item[] = []; for (const [t, n] of want) got.push(...draw(q.inv, t, n, () => g.uid++)); if (got.length) { b.bag.push(...got); q.dInv = q.dPub = true; g.tell(q, `โจรเอาของไป: ${bill(sum([got]))}`, 'bad'); } this.crew.say(b, any(SAY.rob)); }
  /** ยังไม่ตาย: เล่นคนเดียวหรือระดับสบาย โจรเอาของแล้วปล่อยไป */
  mercy(q: Pl): boolean { const { g } = this, d = g.opt.diff; return d === 0 || (d === 1 && !g.live.some(o => o !== q && o.down <= 0 && Math.hypot(o.x - q.x, o.z - q.z) < 60) && !g.folk.helper(q)); }
  spare(q: Pl, b: Bad): void { const { g } = this, A = this.act; q.prot = g.time + 8; this.mute = g.time + 30; this.rob(b.home ? null : A, q, b); this.next = Math.max(this.next, g.hour + rnd(18, 28)); if (b.home) this.calm(); else if (A) { if (A.k === 0) this.leave(A, true); else A.far = Math.max(A.far, 3); } }

  // ───────── ปล้นฐาน ─────────
  /** เวลาปล้นที่เร็วที่สุดนับจากชั่วโมงนี้: กลางวัน วันที่ 3 ขึ้นไป ห่างจากคืนบุกใหญ่ */
  slot(h: number): number { const P = this.g.plan; for (let t = Math.max(h, 48), n = 0; n < 480; t += .5, n++) { const o = t % 24; if (o >= 8.5 && o <= 17.8 && Math.abs(P.siege - t) > CLEAR + 1 && t - this.lastSiege > CLEAR) return +t.toFixed(2); } return h + 96; }
  /** ตอนนี้ปล้นได้ไหม */
  private may(t: number): boolean { const { g } = this, o = t % 24, q = g.s.q, F = g.base.flag; return !!F && !inYard(F) && !this.crew.deep(F.x + .5, F.z + .5) && t >= 48 && o >= 8 && o <= 19 && this.paid < t && this.out <= t && !q.eta && !q.done && !g.base.on && g.plan.siege - t > CLEAR && t - this.lastSiege > CLEAR; }
  private due(h: number): void {
    const { g } = this, t = Math.max(this.raid, h); if (!this.may(t) || this.fit().length < 3) { if (this.warned) g.say(this.paid > h ? 'โจรเปลี่ยนใจกลับไปแล้ว' : 'พวกโจรไม่มาแล้ว', 'good'); this.warned = false; this.from = null; this.raid = this.slot(h + rnd(5, 26)); return; }
    if (!this.warned) { this.raid = Math.max(this.raid, h + .9); const at = this.approach(); if (!at) { this.raid = this.slot(h + rnd(8, 24)); return; } this.warned = true; this.from = at; this.meet(); g.big('วิทยุ: โจรกำลังมาที่ฐาน', 'อีกราวหนึ่งชั่วโมงถึง จ่ายให้หรือเตรียมสู้ก็ได้', 'bad'); g.say(`มีคนเห็นพวก${this.boss}ออกจากโรงเลื่อย มุ่งหน้ามาทางฐาน`, 'warn'); for (const p of g.live) g.wake(p); g.dirty = true; return; }
    if (h < this.raid) return; this.warned = false; if (this.guests().length) { if (this.arrive()) return; this.raid = this.slot(h + rnd(6, 20)); return; } this.burgle(); this.raid = this.slot(h + rnd(...GAP[g.opt.diff]));
  }
  /** คนที่อยู่บ้าน */
  private guests(): Pl[] { const H = this.g.base.at(); return H ? this.g.live.filter(p => !p.saved && Math.hypot(p.x - H[0], p.z - H[1]) < 46) : []; }
  /** ลังและตู้รอบธงที่เคยเปิดแล้ว */
  private store(all = false): [string, Item[], Obj][] { const { g } = this, H = g.base.at(), m = new Map<string, [string, Item[], Obj]>(); if (H) g.w.near(H[0], H[1], BASE_R, o => { const k = 'o' + o.id, c = g.conts.get(k); if (c && (all || c.length)) m.set(k, [k, c, o]); }); return [...m.values()]; }
  private goal(b: Bad): string { let k = '', bd = 1e9; if (!this.haul()) return ''; for (const [id, c, o] of this.store()) { if (this.men.some(q => q !== b && q.st === B.loot && q.goal === id) || !c.some(i => worth(i.t) > 0)) continue; const [x, z] = this.g.w.objCenter(o), d = Math.hypot(x - b.p.x, z - b.p.z); if (d < bd && this.crew.can(b, x, z)) { bd = d; k = id; } } return k; }
  /** หยิบชิ้นนี้ไป คืน true ถ้ายังขนต่อได้ เกือบครึ่งของที่ฐานมีก็พอใจแล้ว */
  haul(i?: Item): boolean { const A = this.act; if (A?.k !== 1 || A.cap === undefined) return true; if (i) A.cap -= worth(i.t) * pieces(i); return A.cap > 1.5; }
  /** ทางที่จะเข้าฐาน: ราว 30 กว่าเมตรจากธง เดินถึง และไม่มีใครเห็น */
  private approach(): [number, number] | null {
    const { g } = this, w = g.w, H = g.base.at(); if (!H) return null; let best: [number, number] | null = null, bs = -1e9;
    for (const [ox, oz] of AIMS) {
      const tx = H[0] + ox, tz = H[1] + oz; if ((ox || oz) && !this.crew.free(tx, tz)) continue; const F = g.zeds.flows.to(tx, tz, g.time);
      for (let t = 0; t < 60; t++) { const a = rnd(0, TAU), d = rnd(28, 36), x = Math.floor(H[0] + Math.sin(a) * d), z = Math.floor(H[1] + Math.cos(a) * d); if (!this.crew.free(x, z) || w.bld[idx(x, z)]) continue; const c = F.at(x, z); if (c === FAR || this.crew.soaked(x, z, H[0], H[1])) continue; const q = this.crew.near(x + .5, z + .5); if (q < 18 || this.crew.watched(x + .5, z + .5, 27)) continue; const s = -c / 12 + (ROAD.has(w.floor[idx(x, z)]) ? 10 : 0) + Math.min(q, 40) * .3 + rnd(0, 6); if (s > bs) { bs = s; best = [x + .5, z + .5]; } }
      if (best) { this.aim = [tx, tz]; return best; }
    } return null;
  }
  /** มาถึงแล้วและมีคนอยู่บ้าน คืน false ถ้าหาที่เข้าไม่ได้ */
  arrive(): boolean {
    const { g } = this, H = g.base.at(); if (this.act || !H) return false; const home = this.guests(), F = this.fit(), n = Math.min(F.length, clamp(2 + home.length + g.opt.diff - 1, 3, 6)); if (n < 3) return false; if (!this.from || this.crew.near(...this.from) < 18 || this.crew.watched(...this.from, 27)) this.from = this.approach(); const at = this.from; if (!at) return false;
    const gun = F.filter(i => GUNS.includes(i)).slice(0, n > 4 ? 2 : 1), M = [...F.filter(i => i === 0), ...gun, ...F.filter(i => i > 0 && !GUNS.includes(i))].slice(0, n), A = M[0]; this.act = { k: 1, st: 0, who: home[0]?.id ?? 0, x: at[0], z: at[1], t: g.time, end: 0, p: [], hag: true, by: A, n: M.length, lost: 0, far: 0, ran: 0, took: [], hur: false, war: false, seen: 0 }; this.raid = g.hour;
    M.forEach((i, k) => { let x = at[0], z = at[1]; for (let t = 0; t < 12 && k; t++) { const X = at[0] + rnd(-2.5, 2.5), Z = at[1] + rnd(-2.5, 2.5); if (this.crew.free(X, Z) && g.w.clear(at[0], at[1], X, Z)) { x = X; z = Z; break; } } const b = this.summon(i, x, z); this.crew.set(b, B.come); b.p.a = angTo(H[0] - x, H[1] - z); }); for (const q of home) g.wake(q); g.dirty = true; return true;
  }
  /** เดินเข้าหาฐาน หัวหน้าหยุดเมื่อใกล้พอหรือเจอประตูที่ปิดอยู่ คนอื่นตามหลัง */
  march(b: Bad, dt: number): void {
    const { g } = this, w = g.w, A = this.act, H = this.aim ?? g.base.at(), s = A && this.voice(A); if (!A || A.st || !H || !s) { b.px = b.p.x; b.pz = b.p.z; this.crew.set(b, B.stand); return; } if (b !== s) { this.crew.walk(b, s.p.x, s.p.z, 3.2, dt, 1.4 + .3 * (b.i % 4)); return; }
    const p = b.p, d = Math.hypot(H[0] - p.x, H[1] - p.z); let stop = d < 13.5; if (!stop && b.ex >= 0 && d < 25) { const k = w.getK(b.ex), t = w.getS(b.ex), [x, z] = w.edgeMid(b.ex); stop = edgeSolid(k, t) && !edgeClimb(k, t) && Math.hypot(x - p.x, z - p.z) < 1.8; } if (stop || g.time - A.t > 50) this.knock(A, b, H); else this.crew.storm(b, H[0], H[1], 2.7, dt, 2);
  }
  /** หยุดหน้าฐานแล้วตะโกนบอกราคา */
  private knock(A: Act, s: Bad, H: [number, number]): void {
    const { g } = this, w = g.w, p = s.p, home = this.guests(); A.st = 1; A.t = g.time; A.end = g.time + 40; A.x = +p.x.toFixed(1); A.z = +p.z.toFixed(1); const q = home.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; A.who = 0; A.p = q ? this.quote(A, q) : ask(this.store().map(o => o[1]), .25, 4, 26); const a0 = angTo(H[0] - p.x, H[1] - p.z); let k = 0;
    for (const b of this.men) { if (b.home || b.st !== B.come) continue; b.fx = H[0]; b.fz = H[1]; b.px = p.x; b.pz = p.z; if (b !== s) for (let t = 0; t < 14; t++) { const a = a0 + (k % 2 ? 1 : -1) * (1.2 + .35 * Math.floor(k / 2)) + rnd(-.3, .3), r = rnd(1.3, 2.8), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; k++; if (this.crew.free(x, z) && w.clear(p.x, p.z, x, z)) { b.px = x; b.pz = z; break; } } this.crew.set(b, B.stand); }
    this.crew.say(s, any(SAY.raid)); if (!A.p.length) g.after(3, () => { if (this.act === A && A.st === 1) { this.waive(A); this.push(); } }); g.dirty = true; this.push();
  }
  private home(A: Act): void { const { g } = this, now = g.time; if (!g.base.flag) { if (A.st < 3) this.leave(A, true); return; } if (A.st !== 1) return; const s = this.voice(A); if (!s) return; if (now >= A.end) { this.war(A); return; } if (!A.hur && A.end - now < 14) { A.hur = true; this.crew.say(s, any(SAY.hurry)); } }
  /** ไม่มีใครอยู่บ้าน: เข้าไปหยิบแล้วทิ้งข้อความไว้ */
  burgle(): void {
    const { g } = this, L = this.store().map(s => s[1]), cop = g.folk.around.some(f => f.w === COP && f.p.down <= 0 && this.atHome(f)), p = ask(L, cop ? .1 : .3, cop ? 2 : 6, cop ? 9 : 45), got: Item[] = []; this.meet(); this.from = null;
    for (const [t, n] of p) { let k = n; for (const l of L) { if (k <= 0) break; const d = draw(l, t, k, () => g.uid++); for (const i of d) k -= pieces(i); got.push(...d); } } this.stash(got); for (const [k] of this.store(true)) g.showCont(k);
    if (!got.length) g.big('มีคนเข้ามาค้นฐาน', 'ไม่มีอะไรให้หยิบ เขียนทิ้งไว้ว่า “คราวหน้าจะมาใหม่”', 'bad'); else g.big(cop ? 'ดาบสมหมายไล่โจรไปได้' : 'ฐานโดนปล้นตอนไม่มีคนอยู่', `ของหายไป: ${bill(p)}`, 'bad'); if (got.length) g.say(`โจรเขียนทิ้งไว้ว่า “ขอยืมไปใช้ก่อน ถ้าอยากได้คืนมาเอาที่โรงเลื่อย”`, 'warn'); g.dirty = true; this.push();
  }
  private atHome(f: Man): boolean { const H = this.g.base.at(); return !!H && Math.hypot(f.p.x - H[0], f.p.z - H[1]) < BASE_R + 4; }
  /** คนที่ฐานช่วยสู้: คืน true ถ้ากำลังสู้กับโจรอยู่ */
  aid(f: Man, dt = .05): boolean {
    if (!this.men.length || (this.act?.st !== 2 && !this.alarm)) return false; const { g } = this, p = f.p, w = g.w; if (p.up && f.w !== COP) return false; const gun = f.w === COP && f.ammo > 0; let b: Bad | undefined, bd = gun ? 14 : 7; for (const o of this.men) { if (o.st !== B.fight && o.st !== B.loot) continue; const d = Math.hypot(o.p.x - p.x, o.p.z - p.z); if (d < bd && this.crew.sight(p, o.p)) { b = o; bd = d; } } if (!b) return false;
    const q = b, dx = q.p.x - p.x, dz = q.p.z - p.z, a = angTo(dx, dz); p.a += angDiff(p.a, a) * Math.min(1, dt * 9); if (g.time < f.cool) return !gun && bd < 7 && !p.up ? (bd > 1.2 && g.time > f.hold ? g.folk.go(f, q.p.x, q.p.z, 3.6, dt, 1) : 0, f.hold = Math.max(f.hold, g.time + .06), true) : false;
    if (gun) { f.ammo--; f.cool = g.time + rnd(1, 1.5); f.hold = g.time + .4; p.fl |= PF.aim; p.a = a; g.animate(p, ACT.shoot, .22); g.fx('shot', p.x, p.z, { a: +a.toFixed(2), i: T('pistol'), p: p.id, l: [+q.p.x.toFixed(1), +q.p.z.toFixed(1)], r: 54 }); g.noise(p.x, p.z, 34); if (R() < clamp(1 - bd * .05, .3, .85)) this.crew.hit(q, rnd(26, 40), p, 'gun', dx, dz, 2); return true; }
    if (bd < 1.35 && !p.up && w.clear(p.x, p.z, q.p.x, q.p.z)) { f.cool = g.time + rnd(1.2, 1.6); f.hold = g.time + .5; g.animate(p, ACT.swing, .6); g.fx('swing', p.x, p.z, { p: p.id, b: 0, r: 24 }); g.after(.24, () => { if (p.down <= 0 && this.men.includes(q) && Math.hypot(q.p.x - p.x, q.p.z - p.z) < 1.9) this.crew.hit(q, rnd(14, 22), p, 'club', dx, dz, 2.6); }); return true; }
    if (p.up) return false; f.job = null; f.hold = Math.max(f.hold, g.time + .06); g.folk.go(f, q.p.x, q.p.z, 3.6, dt, 1); return true;
  }

  // ───────── ค่าย ─────────
  private camp(): void {
    const { g } = this, now = g.time, h = g.hour; let near = 1e9; for (const p of g.live) near = Math.min(near, toYard(p)); const M = this.men.filter(b => b.home); if (near > 52) { this.filled = false; this.heat.clear(); if (M.length && !this.alarm) for (const b of M) if (b.st === B.stand) this.remove(b); if (this.alarm && !M.some(b => b.st === B.fight)) this.alarm = 0; return; } if (h < this.out) return;
    if (!this.filled && near < 38) { this.filled = true; this.fill(); return; } if (!M.length) return; if (this.alarm) { this.defend(M); return; } const bad = this.att() === GA.hate;
    for (const q of g.live) {
      if (q.saved || q.down > 0 || q.sleep) continue; const d = toYard(q), inn = inYard(q) && q.x < YARD.x1 - 2.5; let H = this.heat.get(q.id) ?? 0; if (d > 32) { if (H) this.heat.delete(q.id); continue; } const s = M.filter(b => b.st === B.stand && this.notice(b, q)).sort((a, b) => Math.hypot(a.p.x - q.x, a.p.z - q.z) - Math.hypot(b.p.x - q.x, b.p.z - q.z))[0]; if (!s || now < this.mute) { if (H) this.heat.set(q.id, Math.max(0, H - .25)); continue; } const D = Math.hypot(s.p.x - q.x, s.p.z - q.z); s.fx = q.x; s.fz = q.z;
      if (bad) { if (!H) { this.meet(); this.crew.say(s, any(SAY.stay), 4); } H += inn ? 2 : D < 13 ? 1.4 : D < 19 ? .6 : .15; if (H >= 4) { this.raise(q); return; } } else if (inn) { if (!H) { this.meet(); this.crew.say(s, any(SAY.out)); } const was = H; H += .5; if (was < 7 && H >= 7) this.crew.say(s, any(SAY.last)); if (H >= 12) { this.paid = 0; this.hate = h + 24; this.cheer(-.5); this.raise(q); return; } } else { H = Math.max(0, H - .25); if (D < 13 && now > this.hiT) { this.hiT = now + 70; this.meet(); this.crew.say(s, any(SAY.gate)); } } this.heat.set(q.id, H);
    }
  }
  /** คนที่ยืนอยู่สังเกตเห็นผู้เล่นคนนี้ไหม ย่องเข้าหาจากข้างหลังตอนกลางคืนเข้าได้ใกล้กว่า */
  private notice(b: Bad, q: Pl): boolean { const { g } = this, p = b.p, d = Math.hypot(q.x - p.x, q.z - p.z), r = (24 - 11 * g.night * (q.light ? .2 : 1)) * (q.fl & PF.sneak ? .5 : 1) * (q.hide ? .6 : 1) * (q.veh ? 1.4 : 1) * (Math.abs(angDiff(p.a, angTo(q.x - p.x, q.z - p.z))) > 1.5 ? .55 : 1); return d < r && this.crew.sight(p, q); }
  /** จัดคนลงประจำที่ */
  private fill(): void {
    const { g } = this, F = this.fit(), order = [...F.filter(i => i === 0), ...F.filter(i => i > 0)]; let k = 1; for (const i of order) { const [x, z] = POSTS[i === 0 ? 0 : k++] ?? POSTS[3]; let X = x, Z = z; for (let t = 0; t < 14 && !this.crew.free(X, Z); t++) { X = x + rnd(-3, 3); Z = z + rnd(-3, 3); } if (!this.crew.free(X, Z) || g.live.some(q => Math.hypot(q.x - X, q.z - Z) < 9)) continue; const b = this.summon(i, X, Z); b.home = true; b.fx = i && k <= 3 ? GATE.x + 8 : X + rnd(-4, 4); b.fz = i && k <= 3 ? GATE.z : Z + rnd(-4, 4); b.p.a = angTo(b.fx - X, b.fz - Z); }
  }
  /** ทั้งค่ายลุกมาสู้ */
  private raise(by: Pl, hurt = false): void {
    const { g } = this, now = g.time; if (!hurt && now < this.mute) return; const M = this.men.filter(b => b.home && b.st === B.stand); for (const b of M) { this.crew.set(b, B.fight); b.mad = by.id; b.lx = by.x; b.lz = by.z; const d = Math.hypot(b.p.x - by.x, b.p.z - by.z); b.foeT = now + rnd(.2, .7) + d * .03; b.off = Math.max(b.off, now + rnd(.1, .5) + d * .025); b.cool = now + rnd(.8, 1.7) + d * .02; } if (!this.alarm) { this.quiet = 0; if (M[0]) this.crew.say(M[0], any(SAY.fight)); g.dirty = true; } this.alarm = now; this.heat.clear(); this.push();
  }
  private defend(M: Bad[]): void {
    const { g } = this, foes = g.live.filter(q => !q.saved && q.down <= 0 && toYard(q) < 20); for (const b of M) if (b.st === B.fight && toYard(b.p) > 24) { this.crew.set(b, B.stand); } if (foes.length && M.some(b => b.st === B.fight && g.time - b.seen < 8)) { this.quiet = 0; return; } this.quiet += .5; if (this.quiet < 5) return;
    for (const q of g.live) if (q.down > 0) { const b = M.find(o => o.st === B.fight && Math.hypot(o.p.x - q.x, o.p.z - q.z) < 14); if (b) { this.rob(null, q, b); break; } } this.calm();
  }
  /** เลิกสู้ กลับไปประจำที่ */
  private calm(): void { this.alarm = 0; this.quiet = 0; this.heat.clear(); for (const b of this.men) if (b.home && b.st === B.fight) { this.crew.set(b, B.stand); if (b.bag.length) { this.stash(b.bag); b.bag = []; } } }

  // ───────── แลกของหน้าค่าย ─────────
  /** แตะซ้ำเร็ว ๆ ไม่กลายเป็นแลกอย่างถัดไปที่เลื่อนมาอยู่ใต้นิ้ว */ private wait = 0;
  op(p: Pl, id: number, name: string): void {
    const { g } = this, b = this.men.find(o => o.p.id === id); if (!b || !b.home || b.st !== B.stand || id !== this.state().g) return; const q = b.p; if (Math.hypot(q.x - p.x, q.z - p.z) > 2.9 || !g.w.reach(p.x, p.z, q.x, q.z)) { g.tell(p, 'ไกลไปนิด เข้าใกล้อีกหน่อย', 'warn'); return; }
    const o = gangOps(this.state(), g.seed, g.day, p.inv).find(k => k.op === name); if (!o) return; if (!o.ok) { g.tell(p, o.why ?? '', 'warn'); return; } p.a = angTo(q.x - p.x, q.z - p.z); b.fx = p.x; b.fz = p.z; const uid = (): number => g.uid++; if (name === 'talk') { this.crew.say(b, any(SAY.talk), 1.2); return; } if (g.time < this.wait) return; this.wait = g.time + .5;
    if (name === 'fee') { const [i, n] = fee(p.inv); draw(p.inv, T(i), n, uid); this.paid = Math.max(this.paid, g.hour) + FEE_H; this.cheer(1); if (this.warned) { this.warned = false; this.from = null; } if (this.raid < this.paid) this.raid = this.slot(this.paid + rnd(4, 24)); this.next = Math.max(this.next, this.paid); this.crew.say(b, any(SAY.fee)); g.say(`${p.name} จ่ายค่าคุ้มครองแล้ว โจรจะไม่ยุ่งกับเรา 2 วัน`, 'good'); }
    else { const i = Number(name.slice(4)), S = swaps(g.seed, g.day)[i]; if (!S || this.sold >> i & 1) return; draw(p.inv, T(S[0][0]), S[0][1], uid); this.sold |= 1 << i; this.sday = g.day; const it = g.item(S[1][0], S[1][1]); if (S[1][2]) it.c = S[1][2]; g.give(p, it); this.cheer(.15); g.book.add(p, 'swap'); this.crew.say(b, any(SAY.swap)); g.tell(p, 'แลกได้ ' + bill([[it.t, S[1][1]]]), 'good'); }
    p.dInv = p.dPub = true; g.fx('pick', p.x, p.z, { r: 12 }); g.dirty = true; this.push();
  }

  // ───────── ผู้เล่น รถ และไฟทำร้ายโจร ─────────
  hurt(p: Pl, dmg: number, why: string, x: number, z: number): void { const b = this.men.find(o => o.p === p); if (b && why) this.crew.hit(b, dmg * .7, null, 'zed', p.x - x, p.z - z); }
  struck(p: Pl, M: Melee, k: number, crit: number, busy: number, max: number): number { return this.men.length ? this.crew.struck(p, M, k, crit, busy, max) : 0; }
  shot(p: Pl, lines: number[], dmg: number, range: number, weak: boolean, busy: boolean): number { return this.men.length ? this.crew.shot(p, lines, dmg, range, weak, busy) : 0; }
  shoved(p: Pl, dmg: number): boolean { return this.men.length > 0 && p.down <= 0 && !p.dead && this.crew.shoved(p, dmg); }
  burn(x: number, z: number, r: number): void { for (const b of [...this.men]) if (Math.hypot(b.p.x - x, b.p.z - z) < r) { this.crew.hit(b, 8, null, 'fire'); if (R() < .12) this.g.fx('hurt', b.p.x, b.p.z, { p: b.p.id, b: 2 }); } }
  ram(v: Veh, by: Pl, sp: number, s: number, c: number, ahead: number, hw: number, hl: number, mass: number): void { for (const b of [...this.men]) { const dx = b.p.x - v.x, dz = b.p.z - v.z, lx = dx * c - dz * s, lz = (dx * s + dz * c) * ahead; if (Math.abs(lx) > hw + .25 || lz < 0 || lz > hl + .4 || this.g.time < b.p.prot) continue; b.p.prot = this.g.time + .6; this.crew.hit(b, sp * sp * 1.8 * mass, by, 'car', dx + s * ahead * 2, dz + c * ahead * 2, sp * 2); this.crew.stun(b, 1.2); this.g.hurtVeh(v, 5); } }

  // ───────── บันทึก/โหลด ─────────
  save(): object {
    const r = (n: number): number => +n.toFixed(2); return {
      gen: this.gen, up: this.up, rest: [...this.rest], mood: r(this.mood), met: this.met, paid: this.paid, hate: this.hate, out: this.out, next: this.next, raid: this.raid, warned: this.warned, from: this.from, aim: this.aim, box: this.box, sold: this.sold, sday: this.sday, grow: this.grow, last: this.lastSiege, act: this.act, alarm: this.alarm ? 1 : 0,
      men: this.men.map(b => ({ i: b.i, st: b.st, x: r(b.p.x), z: r(b.p.z), a: r(b.p.a), hp: Math.round(b.p.s.hp), bag: b.bag, am: b.am, c: b.p.inv[0]?.c, no: !b.p.eq.main, home: b.home, px: r(b.px), pz: r(b.pz), fx: r(b.fx), fz: r(b.fz), calm: b.calm, sunk: b.sunk, goal: b.goal })),
    };
  }
  /** เซฟเก่าไม่มีส่วนนี้ ข้อมูลที่อ่านไม่ออกก็เริ่มกลุ่มใหม่ ห้ามทำให้ทั้งเมืองโหลดไม่ได้ */
  load(d: Record<string, unknown> | undefined): void {
    if (!d || typeof d !== 'object') return; try {
      const n = (v: unknown, k: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : k), ok = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < MEN, a = <X>(v: unknown): X[] => (Array.isArray(v) ? v as X[] : []), xy = (v: unknown): [number, number] | null => (Array.isArray(v) && v.length === 2 && v.every(q => Number.isFinite(q)) ? v as [number, number] : null);
      this.gen = n(d.gen, 0); this.up = [...new Set(a<number>(d.up).filter(ok))]; this.rest = new Map(a<[number, number]>(d.rest).filter(q => Array.isArray(q) && ok(q[0]) && n(q[1], -1) >= 0)); this.mood = n(d.mood, 0); this.met = !!d.met; this.paid = n(d.paid, 0); this.hate = n(d.hate, 0); this.out = n(d.out, 0); this.next = n(d.next, this.next); this.raid = n(d.raid, this.raid); this.warned = !!d.warned; this.from = xy(d.from); this.aim = xy(d.aim); this.box = a<number>(d.box).filter(q => Number.isInteger(q)); this.sold = n(d.sold, 0); this.sday = n(d.sday, 0); this.grow = n(d.grow, 0); this.lastSiege = n(d.last, -99);
      for (const m of a<Record<string, number & string & boolean & Item[]>>(d.men)) { if (!ok(m.i) || this.men.some(b => b.i === m.i)) continue; const b = this.summon(m.i, n(m.x, 0), n(m.z, 0)), it = b.p.inv[0]; b.st = n(m.st, 0); b.p.a = n(m.a, 0); b.p.s.hp = n(m.hp, 50); b.bag = a<Item>(m.bag); b.am = n(m.am, 0); if (m.no) { b.p.inv = []; b.p.eq.main = 0; } else if (typeof m.c === 'number') it.c = m.c; b.home = !!m.home; b.px = n(m.px, b.p.x); b.pz = n(m.pz, b.p.z); b.fx = n(m.fx, b.p.x); b.fz = n(m.fz, b.p.z); b.calm = !!m.calm; b.sunk = !!m.sunk; b.goal = String(m.goal ?? ''); b.foeT = this.g.time + 1; b.cool = this.g.time + 2; }
      const A = d.act as Partial<Act> | null, now = this.g.time, list = (v: unknown): Price => a<Price[number]>(v).filter(q => Array.isArray(q) && n(q[0], -1) >= 0 && n(q[1], 0) > 0); if (A && typeof A === 'object' && this.men.some(b => !b.home)) {
        const st = ([0, 1, 2, 3] as const).find(q => q === A.st) ?? 3; this.act = { k: A.k === 1 ? 1 : 0, st, who: n(A.who, 0), x: n(A.x, 0), z: n(A.z, 0), t: Math.max(n(A.t, 0), now - 20), end: st === 1 ? Math.max(n(A.end, 0), now + 20) : n(A.end, 0), p: list(A.p), hag: !!A.hag, by: n(A.by, 1), n: n(A.n, 2), lost: n(A.lost, 0), far: n(A.far, 0), ran: n(A.ran, 0), took: list(A.took), hur: !!A.hur, war: !!A.war, seen: n(A.seen, 0), ...(typeof A.car === 'boolean' ? { car: A.car } : {}), ...(typeof A.cap === 'number' ? { cap: A.cap } : {}) };
      } this.filled = this.men.some(b => b.home); if (d.alarm && this.filled) this.alarm = this.g.time;
    } catch (e) { console.error('อ่านข้อมูลกลุ่มโจรไม่ได้ เริ่มใหม่', e); this.men = []; this.act = null; this.box = []; this.up = Array.from({ length: MEN }, (_, i) => i); }
  }
}
/** ของที่นับเป็นครั้งนับเป็นหนึ่งชิ้น */
const pieces = (i: Item): number => (def(i.t).uses ? 1 : i.n);
/** ระยะจากรั้วค่าย (0 = อยู่ข้างใน) */
const toYard = (p: { x: number; z: number }): number => Math.hypot(Math.max(YARD.x0 - p.x, 0, p.x - YARD.x1), Math.max(YARD.z0 - p.z, 0, p.z - YARD.z1));
/** ถนนตรงนี้: แนวตั้งหรือแนวนอน กลางถนนอยู่ไหน กว้างเท่าไร */
export function lane(w: World, x: number, z: number): { v: boolean; c: number; w: number } | null {
  const X = Math.floor(x), Z = Math.floor(z), ok = (a: number, b: number): boolean => inMap(a, b) && ROAD.has(w.floor[idx(a, b)]); if (!ok(X, Z)) return null; const run = (dx: number, dz: number): number => { let n = 0; while (n < 24 && ok(X + dx * (n + 1), Z + dz * (n + 1))) n++; return n; }, l = run(-1, 0), r = run(1, 0), u = run(0, -1), d = run(0, 1), H = l + r + 1, V = u + d + 1;
  return V >= 18 && H <= 9 ? { v: true, c: X - l + H / 2, w: H } : H >= 18 && V <= 9 ? { v: false, c: Z - u + V / 2, w: V } : null;
}
