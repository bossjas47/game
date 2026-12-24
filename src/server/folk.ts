/** คนในเรื่อง: ขอความช่วยเหลือทางวิทยุ เดินตามผู้เล่น ขึ้นรถ สู้ป้องกันตัว แล้วมาอยู่ช่วยงานที่ฐาน */
import { NEED_N, WK, needOf, urgency } from '../shared/body';
import { ACT, BASE_R, E, ES, FL, MAP, PLAYER_R, TAU, angDiff, angTo, clamp, isWin, planksOf } from '../shared/const';
import { OBJS, OT, VEHS, footprint } from '../shared/defs';
import { count, put, take, totalW } from '../shared/inv';
import { T, def, freshness, itemWeight, type Item } from '../shared/items';
import { PF, type Wound } from '../shared/net';
import { CROPS, MEND, REHANG } from '../shared/recipes';
import { Rng, hash } from '../shared/rng';
import { EDGE_N, canPlank, mendOf } from '../shared/state';
import { DOCS, NPC0, PAGES, PS, WHO, docAt, folkOps, type CallS, type FolkS } from '../shared/story';
import { edgeClimb, edgeOpaque, edgeReach, edgeSolid, idx, inMap, type Obj } from '../shared/world';
import { ZS, ZT, isGhost } from '../shared/zombies';
import { linked } from './acts';
import { rise } from './fight';
import { FAR, Flows, MAN, WAY } from './flow';
import type { Game } from './game';
import { pile } from './story';
import type { Corpse, Pl, Zed } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), any = <X>(l: readonly X[]): X => l[Math.floor(R() * l.length)];
/** ลำดับใน WHO */
const TEACH = 0, DOC = 1, COP = 2, FARM = 3, SHOP = 4, MECH = 5, LAB = 6, COOK = 7, NURSE = 8;
/** คนที่เจอเป็นคนแรกได้: ช่วยเหลือง่ายและมีประโยชน์ทันที */
const FIRST = [TEACH, SHOP, MECH, COOK, NURSE];
const CRATE = OT('pcrate'), GEN = OT('gen'), PISTOL = T('pistol'), DOORY = new Set<number>([E.door, E.pdoor, E.gate, E.shutter]);
const BULLET = (k: number, s: number): boolean => edgeOpaque(k, s) || k === E.blockwall;
const HUNGRY = ['หิวจนไม่มีแรงแล้ว… ในลังพอมีอะไรกินบ้างไหม', 'วันนี้ยังไม่ได้กินอะไรเลย', 'ขอข้าวก่อนนะ แล้วจะลุกไปทำงานให้'], TENSE = ['เสียงมันใกล้เข้ามาแล้ว…', 'อยู่รวมกันไว้นะ อย่าออกไปคนเดียว', 'ประตูแน่นดีใช่ไหม'], SEEN = ['ข้างหลัง!', 'มันเห็นเราแล้ว!', 'มาอีกแล้ว ระวัง!'];
/** ของสดในลังทำเป็นอะไรได้: [ต้องใช้, ได้อะไร, กี่ชิ้น] */
const MENU: [[string, number][], string, number][] = [[[['noodle', 1], ['egg', 1]], 'noodlesoup', 1], [[['egg', 2]], 'omelet', 1], [[['pork', 1]], 'grillpork', 1], [[['fish', 1]], 'grillfish', 1], [[['chicken', 1]], 'grillchicken', 1], [[['duckm', 1]], 'grillduck', 1], [[['morning', 2]], 'stirveg', 1], [[['corn', 1]], 'grillcorn', 1], [[['rice', 1]], 'ricecook', 4]];

/** งานที่ต้องเดินไปทำ */
interface Task { x: number; z: number; /** ใช้กี่วินาที */ t: number; a: number; /** หันไปทาง */ to: [number, number]; fx?: string; fn: () => void; /** เลิกถ้าไปไม่ถึงภายใน */ end: number; on: number }
export interface Man {
  w: number; s: number; p: Pl; /** ผู้เล่นที่พาอยู่ */ l: number; /** ของที่ฝากหาอยู่ (-1 = ไม่มี) ฝากสำเร็จไปแล้วกี่ชิ้น และฝากได้อีกเมื่อ */ q: number; qn: number; qt: number; hun: boolean; /** ทำงานประจำวันถึงวันที่ กินข้าวถึงวันที่ */ day: number; ate: number; /** ตัวนับของงานเฉพาะคน */ t: number; ammo: number; /** ทักกันแล้ว */ met: boolean; /** เพิ่งออกจากฐาน ยังไม่นับว่ากลับถึงบ้าน */ out: boolean; /** เคยมาอยู่ที่ฐานแล้ว */ came: boolean;
  nav: number; wx: number; wz: number; ex: number; stuck: number; climb: number; cx: number; cz: number; door: number; idle: number; hx: number; hz: number; cool: number; hold: number; said: number; aid: number; aidT: number; job: Task | null; mv: boolean; lost: number; step: number; tk: number; plan: number;
}

export class Folk {
  men: Man[]; call: CallS | null = null; /** ชั่วโมงที่จะมีคนเรียกหาอีก */ next = 14; private bx = -1; private bz = -1; /** แม่ลูกเจอกันแล้ว */ private pair = false; private flows: Flows; private slowT = 0; private box: { t: number; l: [string, Item[]][] } = { t: -9, l: [] }; private news: string[] = []; private dull = 0;
  constructor(private g: Game) { this.flows = new Flows(g.w, MAN); this.men = WHO.map((_, w) => this.born(w)); }
  private born(w: number): Man {
    const W = WHO[w], p = this.g.make(NPC0 + w, W.n, W.prof, W.look), it = this.g.item(W.held); if (def(it.t).gun) it.c = 12; p.inv = [it]; p.eq = { main: it.u, head: 0, body: 0, bag: 0 };
    return { w, s: PS.away, p, l: 0, q: -1, qn: 0, qt: 0, hun: false, day: 0, ate: 0, t: 0, ammo: w === DOC || w === NURSE ? 5 : 12, met: false, out: false, came: false, nav: 0, wx: 0, wz: 0, ex: -1, stuck: 0, climb: 0, cx: 0, cz: 0, door: -1, idle: 0, hx: 0, hz: 0, cool: 0, hold: 0, said: 0, aid: 0, aidT: 0, job: null, mv: false, lost: 0, step: 0, tk: Math.floor(R() * 9), plan: rnd(0, 4) };
  }
  /** คนที่อยู่ในโลกตอนนี้ */
  who(id: number): Pl | undefined { const f = this.men[id - NPC0]; return f && f.s >= PS.follow && f.s <= PS.home ? f.p : undefined; }
  /** คนที่ผู้เล่นมองเห็นได้ รวมคนที่ยังรอความช่วยเหลือ */
  seen(): Pl[] { return this.men.filter(f => f.s >= PS.call && f.s <= PS.home).map(f => f.p); }
  get around(): Man[] { return this.men.filter(f => f.s >= PS.follow && f.s <= PS.home); }
  view(f: Man): FolkS { const p = f.p; return { w: f.w, s: f.s, ...(f.s === PS.stay ? { x: +p.x.toFixed(1), z: +p.z.toFixed(1) } : {}), ...(f.s === PS.follow ? { l: f.l } : {}), ...(f.q >= 0 ? { q: f.q } : {}), ...(f.hun ? { h: true } : {}) }; }
  state(): FolkS[] { return this.men.filter(f => f.s !== PS.away).map(f => this.view(f)); }
  /** รอดมาถึงตอนนี้ */
  alive(): number[] { return this.around.map(f => f.w); }
  private close(p: { x: number; z: number }, r: number): Pl | undefined { let b: Pl | undefined, bd = r * r; for (const q of this.g.live) { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; b = q; } } return b; }
  /** ซอมบี้เห็นเป็นเหยื่อเฉพาะตอนที่มีผู้เล่นอยู่แถวนั้น คนที่เฝ้าฐานจึงไม่ตายลับหลัง */
  targets(): Pl[] { return this.around.filter(f => f.p.down <= 0 && this.g.time > f.p.prot && this.close(f.p, 45)).map(f => f.p); }
  /** มีคนที่ลุกมาช่วยพยุงคนล้มตรงนี้ได้ไหม */
  helper(p: Pl): boolean { return this.around.some(f => f.p !== p && f.p.down <= 0 && Math.hypot(f.p.x - p.x, f.p.z - p.z) < 18); }
  private say(f: Man, m: string, gap = 0): void { const { g } = this, p = f.p; if (gap && g.time < f.said) return; f.said = g.time + gap; p.talk = g.time; for (const q of g.pls.values()) if (q.conn && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 576) g.to(q, { k: 'chat', id: p.id, n: p.name, m }); }
  /** ครูอยู่ใกล้ ๆ เรียนรู้ได้เร็วขึ้น */
  lesson(p: Pl, n: number): number { const f = this.men[TEACH]; if (f.s !== PS.home || f.hun || Math.hypot(p.x - this.bx, p.z - this.bz) > BASE_R) return n; const v = n * 1.25, k = Math.floor(v); return k + (R() < v - k ? 1 : 0); }

  // ───────── ปุ่มของผู้เล่น ─────────
  op(p: Pl, id: number, name: string): void {
    const { g } = this, f = this.men[id - NPC0]; if (!f || f.s === PS.away || f.s === PS.dead || f.p.down > 0) return; const q = f.p; if (Math.hypot(q.x - p.x, q.z - p.z) > 2.9 || !g.w.reach(p.x, p.z, q.x, q.z)) { g.tell(p, 'ไกลไปนิด เข้าใกล้อีกหน่อย', 'warn'); return; }
    const o = folkOps(this.view(f), p).find(k => k.op === name); if (!o) return; if (!o.ok) { g.tell(p, o.why ?? '', 'warn'); return; } p.a = angTo(q.x - p.x, q.z - p.z); if (!f.job && !f.climb && !q.up) q.a = angTo(p.x - q.x, p.z - q.z);
    if (name === 'talk') this.talk(f, p); else if (name === 'go') this.come(f, p); else if (name === 'gift') this.gift(f, p); else if (name === 'stay') { const H = g.base.at(); if (H && Math.hypot(q.x - H[0], q.z - H[1]) < 13) { this.settle(f); return; } f.s = PS.stay; f.l = q.fl = 0; this.say(f, 'ได้ จะรออยู่ตรงนี้ รีบกลับมานะ'); g.story.push(); }
  }
  private talk(f: Man, p: Pl): void { const W = WHO[f.w], { g } = this; if (g.time < f.said) return; const m = f.hun ? any(HUNGRY) : f.q >= 0 && f.tk % 2 === 0 ? W.want[f.q].ask : g.base.tense ? any(TENSE) : W.talk[Math.floor(f.tk / 2) % W.talk.length]; f.tk++; this.say(f, m, 1.2); if (!f.job && !f.p.anim) g.animate(f.p, ACT.point, 1.2); p.s.pa = Math.max(0, p.s.pa - 6); p.meKey = ''; }
  private come(f: Man, p: Pl): void {
    const { g } = this, first = f.s === PS.call; if (first) { this.call = null; this.next = this.daytime(g.hour + rnd(18, 28)); f.p.s.hp = 100; g.say(`${f.p.name} ออกเดินทางไปกับ ${p.name}`, 'good'); }
    f.out = f.s === PS.home; f.s = PS.follow; f.l = p.id; f.job = null; f.aid = 0; f.lost = f.stuck = 0; f.p.prot = g.time + 2; if (f.p.up) g.base.off(f.p); this.say(f, first ? WHO[f.w].go : any(['ไปกัน', 'ตามมาแล้ว', 'พร้อมแล้ว ไปเลย'])); if (!g.base.flag) g.after(3, () => g.tell(p, 'ยังไม่มีธงฐาน ปักธงฐานไว้สักที่ แล้วพาเขาไปที่ธง', 'info')); g.story.push(); g.dirty = true;
  }
  private gift(f: Man, p: Pl): void {
    const { g } = this, W = WHO[f.w].want[f.q], d = def(T(W.i)); if (d.uses) for (let k = 0; k < W.n; k++) p.inv.splice(p.inv.findIndex(i => i.t === T(W.i) && (i.c ?? 1) > 0), 1); else if (!take(p.inv, W.i, W.n)) return;
    f.q = -1; f.qn++; f.qt = g.hour + rnd(14, 22); f.hun = false; this.say(f, W.ok, 2); for (const i of pile(g, W.give)) g.give(p, i); g.xp(p, W.sk, 60); p.dInv = p.dPub = true; g.fx('love', f.p.x, f.p.z, { r: 24 }); g.tell(p, 'ได้ ' + W.give.map(([i, n]) => def(T(i)).n + (n > 1 ? ' ×' + n : '')).join(', '), 'good'); g.story.push(); g.dirty = true;
    g.book.add(p, 'favour');
  }

  // ───────── เจ็บและตาย ─────────
  hurt(p: Pl, dmg: number, why: string, x: number, z: number): void {
    const { g } = this, f = this.men[p.id - NPC0]; if (!f || f.s < PS.follow || f.s > PS.home || p.down > 0 || g.time < p.prot || g.s.q.done) return; p.s.hp -= dmg * .8; f.job = null; p.downBy = why; g.fx('hurt', p.x, p.z, { p: p.id, a: +angTo(x - p.x, z - p.z).toFixed(2), b: Math.round(dmg) }); if (p.s.hp > 0) { this.say(f, any(SEEN), 25); return; }
    if (p.veh) g.exitVeh(p); if (p.up) g.base.off(p); p.s.hp = 1; p.down = 75; p.anim = 0; f.climb = 0; f.aid = 0; this.say(f, 'ช่วยด้วย…'); g.say(`${p.name} ล้มลงแล้ว! รีบไปช่วย`, 'bad'); g.all({ k: 'ping', id: p.id, x: p.x, z: p.z, t: 8 }); g.fx('down', p.x, p.z, { p: p.id });
  }
  private die(f: Man): void {
    const { g } = this, p = f.p, id = g.zeds.newId(); f.s = PS.dead; f.q = -1; f.l = 0; p.dead = true; p.down = 0; const c: Corpse = { id, x: +p.x.toFixed(2), z: +p.z.toFixed(2), a: p.a, kind: 0, seed: p.id, t: Math.round(g.time * 1000), h: +g.hour.toFixed(2), p: { name: p.name, prof: p.prof, look: p.look, c: f.w } }; g.corpses.set(id, c); g.conts.set('c' + id, p.inv); p.inv = []; g.all({ k: 'co+', c: { ...c } }); if (R() < .6) c.rise = g.time + 45;
    g.say(`${p.name} เสียชีวิตแล้ว`, 'bad'); g.fx('death', p.x, p.z, { p: p.id }); for (const q of g.live) if (Math.hypot(q.x - p.x, q.z - p.z) < 30) { q.s.pa = Math.min(100, q.s.pa + 25); q.meKey = ''; } g.story.push(); g.dirty = true;
  }

  // ───────── เดิน ─────────
  get ways(): Flows { return this.flows; }
  private free(x: number, z: number): boolean { const { w } = this.g; if (!inMap(x, z)) return false; const i = idx(x, z); return !w.block[i] && w.floor[i] !== FL.water; }
  /** เดินไปที่ (x,z) คืน true เมื่อถึงแล้ว */
  go(f: Man, x: number, z: number, sp: number, dt: number, near = .4): boolean {
    const { g } = this, w = g.w, p = f.p, D = Math.hypot(x - p.x, z - p.z); if (D < near && w.clear(p.x, p.z, x, z)) { f.stuck = 0; return true; }
    f.nav -= dt; if (f.nav <= 0) { f.nav = .22 + R() * .06; f.ex = -1; if (D < 12 && w.clear(p.x, p.z, x, z)) { f.wx = x; f.wz = z; } else if (this.flows.to(x, z, g.time).step(p.x, p.z, x, z)) { f.wx = WAY.x; f.wz = WAY.z; f.ex = WAY.e; } else { f.wx = p.x; f.wz = p.z; } }
    if (f.ex >= 0) { const [mx, mz] = w.edgeMid(f.ex); if (!edgeSolid(w.getK(f.ex), w.getS(f.ex))) { f.ex = -1; f.nav = 0; } else if (Math.hypot(mx - p.x, mz - p.z) < .85) { this.pass(f, f.ex, mx, mz); return false; } }
    if (g.flood.wet) sp *= g.flood.slow(p.x, p.z);
    sp *= (f.w === FARM ? .87 : 1) * (p.s.hp < 30 ? .75 : 1); const dx = f.wx - p.x, dz = f.wz - p.z, d = Math.hypot(dx, dz); let vx = 0, vz = 0; if (d > .06) { const k = Math.min(sp, d / dt); vx = dx / d * k; vz = dz / d * k; }
    for (const q of [...g.live, ...this.around.map(o => o.p)]) if (q !== p && !q.veh && !q.up) { const ax = p.x - q.x, az = p.z - q.z, l = Math.hypot(ax, az); if (l < .5 && l > 1e-3) { vx += ax / l * (.5 - l) * 5; vz += az / l * (.5 - l) * 5; } }
    const ox = p.x, oz = p.z; [p.x, p.z] = w.move(p.x, p.z, vx * dt, vz * dt, PLAYER_R); const mv = Math.hypot(p.x - ox, p.z - oz); if (mv > .002) p.a += angDiff(p.a, angTo(p.x - ox, p.z - oz)) * Math.min(1, dt * 10);
    const run = sp > 2.9, sn = (p.fl & PF.sneak) > 0; p.run = run; p.fl = (p.fl & ~PF.run) | (run ? PF.run : 0); f.step -= dt; if (f.step <= 0 && mv > .01) { f.step = .7; g.zeds.noise(p.x, p.z, sn ? 1 : run ? 7 : 3); }
    if (mv < sp * dt * .25) { f.stuck += dt; if (f.stuck > .2 && R() < dt * 6) { const a = angTo(dx, dz) + (R() < .5 ? -1 : 1) * rnd(.9, 1.7) * (f.stuck > 2 ? 1.6 : 1); f.wx = p.x + Math.sin(a); f.wz = p.z + Math.cos(a); f.nav = .4; } if (f.stuck > 6) { f.stuck = 0; this.hop(f, x, z, 1.5, 7); } } else f.stuck = Math.max(0, f.stuck - dt * .5); return false;
  }
  /** ผ่านประตู หน้าต่าง หรือรั้วที่ขวางหน้า */
  private pass(f: Man, e: number, mx: number, mz: number): void {
    const { g } = this, w = g.w, p = f.p, k = w.getK(e), s = w.getS(e), west = (e & 1) > 0; p.a = west ? angTo(mx - p.x, 0) : angTo(0, mz - p.z); f.nav = 0;
    if (!edgeClimb(k, s) && (DOORY.has(k) || k === E.window)) { if (s & ES.locked && f.hold < g.time - 3) { f.hold = g.time + .7; g.animate(p, ACT.search, .7); return; } for (const q of isWin(k) ? [e] : linked(g, e)) { const t = w.getS(q); if (!(t & ES.broken) && !planksOf(t)) g.setEdge(q, k, (t | ES.open) & ~ES.locked); } g.fx('open' + (isWin(k) ? 'w' : k === E.shutter || k === E.gate ? 'm' : 'd'), mx, mz, { r: 30 }); g.zeds.noise(mx, mz, 3); if (k !== E.window) f.door = e; return; }
    const sx = west ? (p.x < mx ? 1 : -1) : 0, sz = west ? 0 : p.z < mz ? 1 : -1; let x = west ? mx + sx * .5 : p.x, z = west ? p.z : mz + sz * .5; if (isWin(k)) { if (west) z = mz; else x = mx; } if (!this.free(Math.floor(x), Math.floor(z))) { f.stuck += 1; f.ex = -1; f.nav = .4; return; }
    f.cx = x; f.cz = z; f.climb = k === E.blockwall || k === E.mesh ? 1.9 : 1; g.animate(p, ACT.climb, f.climb);
  }
  /** ปิดประตูที่ตัวเองเปิดไว้ เมื่อไม่มีใครจะเดินตามเข้ามา */
  private shut(f: Man): void {
    if (f.door < 0) return; const { g } = this, w = g.w, p = f.p, e = f.door, [mx, mz] = w.edgeMid(e), d = Math.hypot(mx - p.x, mz - p.z); if (d < 1.15) return; if (d > 4 || !(w.getS(e) & ES.open)) { f.door = -1; return; }
    if ([...g.live, ...this.around.map(o => o.p), ...g.zeds.list].some(q => q !== p && Math.hypot(q.x - mx, q.z - mz) < 1.9)) return; f.door = -1; const k = w.getK(e); for (const q of linked(g, e)) { const s = w.getS(q); if (!(s & (ES.locked | ES.broken))) g.setEdge(q, k, s & ~ES.open); } g.fx('close' + (k === E.shutter || k === E.gate ? 'm' : 'd'), mx, mz, { r: 30 });
  }
  /** ติดอยู่จนเดินไม่ได้: โผล่ใกล้ที่หมาย ตรงที่เดินต่อไปได้ */
  private hop(f: Man, x: number, z: number, r0: number, r1: number): boolean {
    const { g } = this, q = this.flows.to(x, z, g.time), seen = (a: number, b: number): boolean => g.live.some(o => Math.hypot(o.x - a, o.z - b) < 24 && Math.abs(angDiff(o.a, angTo(a - o.x, b - o.z))) < 1.5 && g.w.los(o.x, o.z, a, b)); for (let t = 0; t < 80; t++) { const a = rnd(0, TAU), d = rnd(r0, r1), tx = Math.floor(x + Math.sin(a) * d), tz = Math.floor(z + Math.cos(a) * d); if (!this.free(tx, tz) || q.at(tx, tz) > (r1 + 3) * 14 || (t < 50 && seen(tx + .5, tz + .5)) || g.zeds.list.some(o => Math.hypot(o.x - tx, o.z - tz) < 2)) continue; f.p.x = tx + .5; f.p.z = tz + .5; f.nav = 0; f.ex = -1; f.stuck = 0; f.climb = 0; return true; } return false;
  }

  // ───────── ทุก tick ─────────
  update(dt: number): void {
    const { g } = this; if (!g.live.length || g.s.q.done) return; this.slowT += dt; if (this.slowT >= .5) { this.slowT -= .5; this.slow(.5); }
    for (const f of this.men) {
      if (f.s < PS.follow || f.s > PS.home) continue; const p = f.p; if (p.anim && g.time > p.animEnd) p.anim = 0;
      if (p.down > 0) { p.down -= dt * (g.gear?.wheels.ease(p) ?? 1); if (p.down <= 0) { if (g.opt.diff === 0) { p.down = 0; p.s.hp = 30; p.prot = g.time + 4; g.say(`${p.name} ฝืนลุกขึ้นมาได้เอง`, 'info'); } else this.die(f); } continue; }
      p.run = false; p.fl &= ~(PF.run | PF.aim); if (f.climb > 0) { f.climb -= dt; if (f.climb <= 0) { [p.x, p.z] = g.w.move(f.cx, f.cz, 0, 0, PLAYER_R); p.anim = 0; f.nav = 0; f.ex = -1; } continue; }
      if (p.veh) { const v = g.vehs.get(p.veh), L = g.pls.get(f.l); if (!v) p.veh = 0; else if (!L || L.veh !== v.id) { if (Math.abs(v.v) < 1) g.exitVeh(p); } continue; }
      if (!this.close(p, 70)) { if (f.s === PS.follow) this.wait(f, 'รอก่อน! ตามไม่ทันแล้ว จะรออยู่ตรงนี้นะ'); continue; }
      this.guard(f); if (g.time < f.hold) continue; if (p.up) { this.watch(f); continue; } if (f.aid && this.help(f, dt)) continue;
      if (f.s === PS.follow) this.follow(f, dt); else if (f.s === PS.home) this.home(f, dt); this.shut(f);
    }
  }
  private wait(f: Man, m: string): void { const { g } = this; f.s = PS.stay; f.l = f.p.fl = 0; this.say(f, m); g.say(`${f.p.name} รออยู่ข้างหลัง ดูตำแหน่งในแผนที่`, 'warn'); g.story.push(); g.dirty = true; }
  private follow(f: Man, dt: number): void {
    const { g } = this, w = g.w, p = f.p, L = g.pls.get(f.l); if (!L || !L.conn || L.dead) { const q = this.close(p, 16); if (q && q.down <= 0) { f.l = q.id; f.lost = 0; this.say(f, `งั้นไปกับ ${q.name} นะ`); g.story.push(); return; } f.lost += dt; if (f.lost > 20) this.wait(f, 'จะรออยู่ตรงนี้ก็แล้วกัน'); return; } f.lost = 0;
    const d = Math.hypot(L.x - p.x, L.z - p.z); if (d > 55) { this.wait(f, 'รอก่อน! ตามไม่ทันแล้ว จะรออยู่ตรงนี้นะ'); return; }
    if (L.veh) { const v = g.vehs.get(L.veh); if (!v) return; if (g.vehDist(v, p.x, p.z) < 1.3) { if (Math.abs(v.v) > 3) return; const n = v.seats.findIndex((s, i) => i > 0 && !s); if (n < 1) { this.wait(f, 'รถเต็มแล้ว จะรออยู่ตรงนี้ กลับมารับด้วยนะ'); return; } v.seats[n] = p.id; p.veh = v.id; p.seat = n; p.x = v.x; p.z = v.z; p.fl = 0; g.vehMsg(v); g.fx('cardoor', v.x, v.z); return; } p.fl = 0; const a = angTo(p.x - v.x, p.z - v.z), r = VEHS[v.k].hl + .5; this.go(f, d < 7 ? v.x : v.x + Math.sin(a) * r, d < 7 ? v.z : v.z + Math.cos(a) * r, 4.4, dt, .5); return; }
    const H = g.base.at(), hd = H ? Math.hypot(p.x - H[0], p.z - H[1]) : 99; if (hd > BASE_R + 2) f.out = false; if (H && !f.out && hd < 9 && Math.hypot(L.x - H[0], L.z - H[1]) < 14) { this.settle(f); return; }
    // เดินเรียงหลังคนนำ ไม่เบียดกัน
    const line = this.men.filter(o => o.s === PS.follow && o.l === f.l), n = line.indexOf(f), a = L.a + Math.PI + (n % 2 ? 1 : -1) * .75 * Math.ceil(n / 2), r = 1.5 + .4 * Math.floor(n / 3), see = L.up > 0 || L.sleep || w.clear(p.x, p.z, L.x, L.z); let x = L.x + Math.sin(a) * r, z = L.z + Math.cos(a) * r; if (!w.clear(L.x, L.z, x, z)) { x = L.x; z = L.z; }
    const want = (L.up ? 2.6 : 2) + n * .22; if (see && d < want + (f.mv ? 0 : 1.1)) { f.mv = false; p.fl = (L.fl & PF.sneak) | 0; return; } f.mv = true; const sn = (L.fl & PF.sneak) > 0 && d < 8; p.fl = sn ? PF.sneak : 0; this.go(f, x, z, sn ? 1.2 : d > 12 ? 4.9 : d > 6 || L.run ? 4.4 : d > 4 ? 3.2 : 2.35, dt, .45);
  }
  /** ถึงฐานแล้ว */
  private settle(f: Man): void {
    if (!f.came) this.g.book.brought(f);
    const { g } = this, W = WHO[f.w], fresh = !f.came; f.came = true; f.s = PS.home; f.l = 0; f.idle = 3; f.hx = f.p.x; f.hz = f.p.z; f.day = Math.max(f.day, g.hod < 15 ? g.day - 1 : g.day); f.ate = Math.max(f.ate, g.hod >= 11 ? g.day : g.day - 1); if (f.q < 0) f.qt = Math.max(f.qt, g.hour + rnd(2, 4)); this.say(f, fresh ? W.home : any(['กลับถึงบ้านแล้ว', 'ถึงแล้ว เหนื่อยชะมัด', 'ที่นี่ปลอดภัยกว่าข้างนอกเยอะ'])); g.story.push(); g.dirty = true; if (!fresh) return;
    g.big(`${W.n}มาอยู่ที่ฐานแล้ว`, W.job, 'good'); for (const q of g.live) if (Math.hypot(q.x - f.p.x, q.z - f.p.z) < 40) { g.xp(q, 'sneak', 40); g.xp(q, 'fit', 20); q.s.pa = Math.max(0, q.s.pa - 40); q.meKey = ''; } if (W.doc) { const i = docAt(W.doc); g.after(5, () => { if (g.story.docs.some(q => q[0] === i)) return; this.say(f, 'เก็บสิ่งนี้ไว้ด้วย มันสำคัญมาก'); g.story.learn(i, W.n); g.say(`${W.n} มอบ “${DOCS[i].t}” ให้ อ่านได้ในแท็บภารกิจ`, 'good'); }); }
  }
  /** อยู่ที่ฐาน */
  private home(f: Man, dt: number): void {
    const { g } = this, p = f.p, J = f.job, d = Math.hypot(p.x - this.bx, p.z - this.bz); p.fl = 0;
    if (J) { if (!J.on && g.time > J.end) { f.job = null; f.plan = 20; return; } if (!J.on && !this.go(f, J.x, J.z, 2.2, dt, .35)) return; p.a += angDiff(p.a, angTo(J.to[0] - p.x, J.to[1] - p.z)) * Math.min(1, dt * 8); if (!J.on) { J.on = g.time + J.t; g.animate(p, J.a, J.t); } else if (g.time >= J.on) { f.job = null; f.plan = 2; J.fn(); } else if (J.fx && g.tickN % 14 === 0) { g.fx(J.fx, J.to[0], J.to[1], { r: 30 }); if (J.fx === 'hammer') g.zeds.noise(p.x, p.z, 8); } return; }
    if (d > 38) { if (!this.close(p, 16)) this.hop(f, this.bx, this.bz, 9, 18); return; } if (d > 13) { this.go(f, this.bx, this.bz, 2.35, dt, 2); return; }
    if (f.w === COP && g.base.tense) { const o = this.tower(); if (o) { const [x, z] = g.w.objCenter(o); if (g.w.objDist(o, p.x, p.z) < .9) { p.up = o.id; p.x = x + .45; p.z = z; g.animate(p, ACT.climb, .9); this.say(f, 'ผมขึ้นเวรเอง', 60); } else this.go(f, x, z, 3, dt, .5); return; } }
    f.idle -= dt; if (f.idle <= 0) { f.idle = rnd(8, 20); const s = this.nook(f); if (s) { f.hx = s[0]; f.hz = s[1]; } } if (Math.hypot(f.hx - p.x, f.hz - p.z) > .5) { this.go(f, f.hx, f.hz, 1.25, dt, .4); return; } if (!p.anim && g.night > .5 && !g.base.tense) g.animate(p, ACT.sit, 8);
  }
  /** มุมที่จะไปยืน: ใกล้ธงและมองเห็นกัน กลางคืนหรือฝนตกเข้าในร่ม */
  private nook(f: Man): [number, number] | null { const { g } = this, w = g.w, wet = g.night > .3 || g.rain > .15 || g.base.tense, r = wet ? 4 : 6.5; for (let t = 0; t < 24; t++) { const a = rnd(0, TAU), d = rnd(1.2, r), x = Math.floor(this.bx + Math.sin(a) * d), z = Math.floor(this.bz + Math.cos(a) * d); if (!this.free(x, z) || w.at[idx(x, z)] || (wet && w.indoor(this.bx, this.bz) && !w.indoor(x + .5, z + .5)) || !w.clear(this.bx, this.bz, x + .5, z + .5) || this.around.some(o => o !== f && Math.hypot(o.hx - x - .5, o.hz - z - .5) < 1.3)) continue; return [x + .5, z + .5]; } return null; }
  private tower(): Obj | undefined { const { g } = this; for (const o of g.added.values()) if (OBJS[o.t].id === 'tower' && Math.hypot(o.x + 1 - this.bx, o.z + 1 - this.bz) < BASE_R && g.live.filter(q => q.up === o.id).length < 2) return o; return undefined; }
  /** อยู่บนหอคอย */
  private watch(f: Man): void { const { g } = this, p = f.p; if (!g.w.objs.has(p.up)) { p.up = 0; this.hurt(p, 18, 'ตกจากหอคอย', p.x, p.z); return; } if (!g.base.tense) { g.base.off(p); f.nav = 0; } }
  /** เข้าไปพยุงคนที่ล้ม */
  private help(f: Man, dt: number): boolean {
    const { g } = this, p = f.p, q = g.body(f.aid); f.aidT += dt; if (!q || q.down <= 0 || q.dead || f.aidT > 40) { f.aid = 0; return false; } f.job = null; p.fl = 0; if (!this.go(f, q.x, q.z, 4.4, dt, 1)) return true; const t = f.w === NURSE || f.w === DOC ? 3.2 : 5.5; p.a = angTo(q.x - p.x, q.z - p.z); if (p.anim !== ACT.revive) { g.animate(p, ACT.revive, t); this.say(f, 'ลุกไหวไหม จับมือไว้', 20); return true; } q.down = Math.max(q.down, 2); if (p.animEnd - g.time < .1) { f.aid = 0; p.anim = 0; rise(g, q, p, f.w === NURSE || f.w === DOC ? 38 : 24); } return true;
  }

  // ───────── ต่อสู้ ─────────
  private guard(f: Man): void {
    if (this.g.gang.aid(f)) return;
    const { g } = this, w = g.w, p = f.p; if (g.time < f.cool || (g.tickN + f.w) % 3) return; const gun = f.w === COP, L = f.s === PS.follow ? g.pls.get(f.l) : undefined, quiet = !!L && (L.fl & PF.sneak) > 0; let a: Zed | undefined, ad = 1.45, b: Zed | undefined, bd = p.up ? 17 : g.base.on ? 13 : 9.5;
    for (const z of g.zeds.list) { if (isGhost(z.kind) || z.st === ZT.down) continue; const dx = z.x - p.x, dz = z.z - p.z; if (dx > 17 || dx < -17 || dz > 17 || dz < -17) continue; const d = Math.hypot(dx, dz); if (!p.up && d < ad && (z.tgt || z.mem > 0 || d < .8) && w.ray(p.x, p.z, z.x, z.z, edgeReach) < 0) { a = z; ad = d; } if (gun && d < bd && (z.tgt || z.sg) && !(quiet && d > 3.5) && w.ray(p.x, p.z, z.x, z.z, p.up ? w.high : BULLET) < 0) { b = z; bd = d; } }
    if (a) { const z = a, ax = z.x - p.x, az = z.z - p.z; p.a = angTo(ax, az); f.cool = g.time + rnd(1.1, 1.4); f.hold = g.time + .4; g.animate(p, gun ? ACT.shove : def(p.inv[0].t).melee?.kind === 'stab' ? ACT.stab : ACT.swing, .6); g.fx('swing', p.x, p.z, { p: p.id, b: 0, r: 24 }); g.after(.24, () => { if (p.dead || p.down > 0 || !g.zeds.by.has(z.id) || Math.hypot(z.x - p.x, z.z - p.z) > 1.9) return; g.zeds.damage(z, gun ? 6 : rnd(16, 26), p, { kd: gun ? .5 : .28, push: 3.4, ax, az }); g.fx(gun ? 'thud' : 'hitb', z.x, z.z, { a: +angTo(ax, az).toFixed(2) }); }); return; }
    if (!b) return; if (f.ammo <= 0) { const n = f.s === PS.home ? this.grab('ammo9', 12) : 0; if (n) { f.ammo = n; f.cool = g.time + 1.8; f.hold = g.time + 1.7; g.animate(p, ACT.reload, 1.7); g.fx('reload', p.x, p.z, { p: p.id, r: 14 }); } else { f.cool = g.time + 5; this.say(f, 'กระสุนหมดแล้ว! ใส่ 9 มม. ไว้ในลังให้ผมด้วย', 90); } return; }
    const z = b, a0 = angTo(z.x - p.x, z.z - p.z); f.ammo--; p.a = a0; p.fl |= PF.aim; f.cool = g.time + rnd(.75, 1.1); f.hold = g.time + (p.up ? 0 : .35); g.animate(p, ACT.shoot, .22); g.fx('shot', p.x, p.z, { a: +a0.toFixed(2), i: PISTOL, p: p.id, l: [+z.x.toFixed(1), +z.z.toFixed(1)], r: 54 }); g.noise(p.x, p.z, 34); if (R() < clamp(1.05 - bd * .045, .35, .95)) { g.fx('hitg', z.x, z.z, { a: +a0.toFixed(2) }); g.zeds.damage(z, rnd(42, 64), p, { kd: .3, push: 2, ax: z.x - p.x, az: z.z - p.z, how: 'gun' }); }
  }

  // ───────── ของในลังของฐาน ─────────
  private crates(): [string, Item[]][] { const { g, box } = this; if (g.time - box.t < 2) return box.l; box.t = g.time; box.l = []; for (const o of g.added.values()) if (o.t === CRATE && Math.hypot(o.x + .5 - this.bx, o.z + .5 - this.bz) < BASE_R) { const c = g.open('o' + o.id); if (c) box.l.push(['o' + o.id, c]); } return box.l; }
  private stockOf(id: string): number { let n = 0; for (const [, c] of this.crates()) n += count(c, id); return n; }
  /** หยิบจากลัง คืนจำนวนที่ได้จริง */
  private grab(id: string, n: number): number { let got = 0; for (const [k, c] of this.crates()) { const m = Math.min(n - got, count(c, id)); if (m > 0 && take(c, id, m)) { got += m; this.g.showCont(k); this.g.dirty = true; } if (got >= n) break; } return got; }
  private pay(need: readonly (readonly [string, number])[]): boolean { if (!need.every(([i, n]) => this.stockOf(i) >= n)) return false; for (const [i, n] of need) this.grab(i, n); return true; }
  /** ใส่ลัง เต็มหรือไม่มีลังก็วางไว้ข้างธง */
  private stock(l: Item[]): void { const { g } = this; for (const i of l) { const c = this.crates().find(q => totalW(q[1]) + itemWeight(i) <= 80); if (c) { put(c[1], i); g.showCont(c[0]); } else g.dropItem(i, this.bx, this.bz); } g.dirty = true; }

  // ───────── ทุกครึ่งวินาที ─────────
  private slow(dt: number): void {
    const { g } = this, H = g.base.at(), h = g.hour; if (H) { if (this.bx !== H[0] || this.bz !== H[1]) this.box.t = -9; [this.bx, this.bz] = H; } this.ring();
    for (const f of this.men) {
      const p = f.p; if (f.s === PS.call) { if (!f.met) { const q = this.close(p, 6); if (q && (g.w.los(p.x, p.z, q.x, q.z) || Math.hypot(q.x - p.x, q.z - p.z) < 1.5)) { f.met = true; p.a = angTo(q.x - p.x, q.z - p.z); this.say(f, WHO[f.w].hi); } } continue; }
      if (f.s < PS.follow || f.s > PS.home || p.down > 0) continue; if (f.s === PS.stay && H && Math.hypot(p.x - H[0], p.z - H[1]) < 9) { this.settle(f); continue; } p.s.hp = Math.min(100, p.s.hp + 10 * g.rate * dt); if (!f.aid) this.rally(f); if ((f.w === NURSE || (f.w === DOC && this.men[NURSE].s !== PS.home)) && !f.hun) this.nurse(f); if (f.s === PS.home) this.chores(f, dt, h);
    }
    const t = this.men[TEACH]; if (t.s === PS.home) for (const q of g.live) if (Math.hypot(q.x - t.p.x, q.z - t.p.z) < 9 && q.s.pa > 0) q.s.pa = Math.max(0, q.s.pa - 2.5 * dt);
    const a = this.men[LAB], b = this.men[COOK]; if (!this.pair && a.s === PS.home && b.s === PS.home && this.close(a.p, 24)) { this.pair = true; this.say(b, 'ฟ้า! …นึกว่าจะไม่ได้เจอกันแล้วลูก'); g.after(3.5, () => this.say(a, 'แม่… ฟ้าขอโทษ')); g.after(7, () => { this.say(b, 'กลับมาก็พอแล้ว กินข้าวก่อนนะ'); g.big('แม่ลูกได้เจอกันแล้ว', 'ป้าแสงกับฟ้าอยู่ด้วยกันที่ฐาน', 'good'); for (const q of g.live) { q.s.pa = Math.max(0, q.s.pa - 50); q.meKey = ''; } }); }
    if (this.news.length) { g.say('ที่ฐาน: ' + this.news.join(' · '), 'good'); this.news = []; } this.dull += dt; if (this.dull > 3) { this.dull = 0; g.story.push(); }
  }
  /** ใครล้มอยู่ใกล้ ๆ ให้คนที่ใกล้สุดเข้าไปช่วย */
  private rally(f: Man): void { const { g } = this; if (f.p.veh || f.p.up || f.s === PS.stay && !this.close(f.p, 18)) return; for (const q of [...g.live, ...this.around.map(o => o.p)]) { if (q === f.p || q.down <= 0 || q.dead || this.men.some(o => o.aid === q.id)) continue; const d = Math.hypot(q.x - f.p.x, q.z - f.p.z); if (d > 18 || this.around.some(o => o !== f && !o.aid && !o.p.veh && !o.p.up && o.p.down <= 0 && o.p !== q && Math.hypot(o.p.x - q.x, o.p.z - q.z) < d)) continue; f.aid = q.id; f.aidT = 0; f.job = null; return; } }
  /** พยาบาลทำแผลให้คนที่อยู่ใกล้ */
  private nurse(f: Man): void {
    const { g } = this, p = f.p; if (f.job || f.aid || p.veh || p.up || g.time < f.cool) return; let to: Pl | undefined, W: Wound | undefined; for (const q of g.live) { if (q.down > 0 || q.veh || q.up || q.spd > .6 || Math.hypot(q.x - p.x, q.z - p.z) > 4 || !g.w.clear(p.x, p.z, q.x, q.z)) continue; const w = q.s.w.filter(k => needOf(k)).sort((a, b) => urgency(b) - urgency(a))[0]; if (w && (!W || urgency(w) > urgency(W))) { W = w; to = q; } }
    if (!to || !W || g.zeds.list.some(z => z.tgt && Math.abs(z.x - p.x) < 5 && Math.abs(z.z - p.z) < 5)) return; const q = to, w = W, n = needOf(w), kit = n === 'splint' ? this.grab('splint', 1) : n === 'stitch' ? this.grab('suture', 1) : n === 'clean' ? this.grab('betadine', 1) : this.grab('bandage', 1) || this.grab('rag', 1); if (!kit) { if (f.ammo <= 0) { this.say(f, `${NEED_N[n]}แต่อุปกรณ์หมดแล้ว ฝากหาผ้าพันแผลใส่ลังไว้ให้หน่อยนะ`, 60); return; } f.ammo--; }
    p.a = angTo(q.x - p.x, q.z - p.z); f.cool = g.time + 5; f.hold = g.time + 3.6; g.animate(p, ACT.heal, 3.6); this.say(f, any(['นิ่ง ๆ นะ เดี๋ยวก็เสร็จ', 'ขอดูแผลหน่อย', 'เจ็บนิดเดียว ทนหน่อยนะ']), 8);
    g.after(3.4, () => { if (q.dead || p.dead || p.down > 0 || !q.s.w.includes(w) || Math.hypot(q.x - p.x, q.z - p.z) > 5) return; w.q = Math.max(w.q, 1.1); w.d = 0; w.c = 1; w.i = Math.max(0, w.i - 1); if (w.k === WK.deep) w.s = 1; q.meKey = ''; g.fx('heal', q.x, q.z, { p: q.id }); g.tell(q, `${p.name}ทำแผลให้แล้ว`, 'good'); });
  }
  private daytime(h: number): number { const d = h % 24; return d < 7 ? h - d + 7 + R() * 2 : d > 16 ? h - d + 24 + 7 + R() * 2 : h; }

  // ───────── งานที่ฐาน ─────────
  private chores(f: Man, dt: number, h: number): void {
    const { g } = this, D = g.day, c = g.hod, W = WHO[f.w];
    if (c >= 12 && f.ate < D || f.hun) { const ok = this.eat(); if (ok) { f.ate = Math.max(f.ate, c >= 12 ? D : D - 1); f.hun = false; } else if (!f.hun) { f.hun = true; f.ate = D; if (!this.men.some(o => o !== f && o.hun)) g.say('คนที่ฐานไม่มีอะไรกินแล้ว ใส่อาหารไว้ในลังใกล้ธงหน่อย', 'warn'); g.story.push(); } } if (f.hun) return;
    if (f.q < 0 && f.qn < W.want.length && h > f.qt && c > 6.5 && c < 20 && !g.base.tense) { f.q = f.qn; this.say(f, W.want[f.q].ask); g.say(`${W.n}อยากฝากหาของ ดูในแท็บภารกิจ`, 'info'); g.story.push(); g.dirty = true; }
    if (c >= 6.5 && f.day < D) { f.day = D; this.morning(f); } if (f.w === COOK) { const m = D * 2 + (c >= 17 ? 1 : 0); if ((c >= 7 && c < 11 || c >= 17 && c < 21) && f.t < m && !f.job) { f.t = m; this.meal(f); } }
    if (!f.job && !f.aid && !f.p.anim && Math.random() < dt / 70 && Math.random() < 3 / (2 + this.men.filter(q => q.s === PS.home).length) && !g.base.tense && this.close(f.p, 7)) this.say(f, any(W.talk), 45); f.plan -= dt; if (f.plan > 0 || f.job || f.aid || f.p.up || f.p.veh) return; f.plan = 4; if (f.w === FARM) this.farm(f); else if (f.w === MECH) this.fix(f);
  }
  private eat(): boolean { const { g } = this; let b: Item | undefined, k = '', bv = 1e9; for (const [key, c] of this.crates()) for (const i of c) { const d = def(i.t), e = d.eat; if (d.cat !== 'food' || d.raw || !e || (e.h ?? 0) < 9 || freshness(i, g.hour) <= 0) continue; const v = (e.h ?? 0) + (d.spoil ? -40 : 0); if (v < bv) { bv = v; b = i; k = key; } } if (!b) return false; const c = this.crates().find(q => q[0] === k)![1]; if (--b.n <= 0) c.splice(c.indexOf(b), 1); g.showCont(k); g.dirty = true; return true; }
  private morning(f: Man): void {
    const { g } = this, r = new Rng(hash(g.seed ^ g.day * 7919 ^ f.w * 31)), n = WHO[f.w].n; switch (f.w) {
      case DOC: if (g.story.pages >= PAGES && g.day >= f.t) { f.t = g.day + 2; this.stock([g.item('serum')]); this.news.push('หมออรุณทำเซรั่มเสร็จแล้ว 1 หลอด'); } else { const m = r.pick([['para', 1], ['bandage', 2], ['ors', 2], ['betadine', 1], ['coldmed', 1]] as [string, number][]); this.stock(pile(g, [m])); this.news.push(`${n}จัด${def(T(m[0])).n}ไว้ให้`); } return;
      case COP: f.ammo = Math.max(f.ammo, 12); return; case NURSE: f.ammo = 5; return;
      case FARM: { if ([...g.s.os].some(([id, s]) => s.crop && this.mine(id))) return; const m = r.pick([['morning', 3], ['banana', 3], ['corn', 2], ['chili', 4], ['mango', 2]] as [string, number][]); this.stock(pile(g, [m])); this.news.push(`${n}เก็บ${def(T(m[0])).n}มาให้`); return; }
      case SHOP: { const l = [...g.roll('shop', r), ...g.roll('kitchen', r)].slice(0, 3); if (!l.length) l.push(g.item('noodle', 3)); this.stock(l); this.news.push(`${n}หาของมาได้: ${l.map(i => def(i.t).n).join(' ')}`); return; }
      case LAB: this.stock(pile(g, [['water', 3]])); this.news.push(`${n}กรองน้ำไว้ 3 ขวด`); return;
    }
  }
  private mine(id: number): boolean { const o = this.g.w.objs.get(id); return !!o && Math.hypot(o.x + .5 - this.bx, o.z + .5 - this.bz) < BASE_R; }
  private meal(f: Man): void {
    const { g } = this; if (!this.crates().length) return; const n = Math.min(10, g.live.length + this.around.length), cook = (): void => { const got = new Map<string, number>(); let left = n; for (const [need, out, k] of MENU) while (left > 0 && this.pay(need)) { this.stock([g.item(out, k)]); got.set(out, (got.get(out) ?? 0) + k); left -= k; } if (!got.size) return; this.news.push('ป้าแสงทำ' + [...got].map(([i, k]) => def(T(i)).n + (k > 1 ? ` ${k}` : '')).join(' ')); g.fx('cooked', f.p.x, f.p.z, { p: f.p.id, r: 20 }); };
    if (!MENU.some(([need]) => need.every(([i, k]) => this.stockOf(i) >= k))) { this.say(f, 'วันนี้ไม่มีของสดในลังเลย ใครผ่านตลาดหยิบมาฝากหน่อยนะลูก', 300); return; } const o = g.w.objs.get(+this.crates()[0][0].slice(1)); if (!o || !this.task(f, o, 6, ACT.craft, cook)) cook();
  }
  /** ช่องข้างของชิ้นนี้ที่เดินไปถึงจากธง */
  private beside(o: Obj): [number, number] | null { const { g } = this, [w, h] = footprint(OBJS[o.t], o.r), q = this.flows.to(this.bx, this.bz, g.time); let b: [number, number] | null = null, bc = 420; for (let z = o.z - 1; z <= o.z + h; z++) for (let x = o.x - 1; x <= o.x + w; x++) { if (!this.free(x, z)) continue; const c = q.at(x, z); if (c < bc && g.w.reachObj(o, x + .5, z + .5)) { bc = c; b = [x + .5, z + .5]; } } return b; }
  private task(f: Man, o: Obj, t: number, a: number, fn: () => void, fx?: string): boolean { if (!this.close(f.p, 60)) { f.plan = 8; fn(); return true; } const s = this.beside(o); if (!s) return false; f.job = { x: s[0], z: s[1], t, a, to: this.g.w.objCenter(o), fx, fn, end: this.g.time + 25, on: 0 }; f.stuck = 0; if (f.p.anim === ACT.sit) f.p.anim = 0; return true; }
  /** ลุงผลดูแลแปลงผัก */
  private farm(f: Man): void {
    const { g } = this; if (g.night > .6 || g.base.tense) return; for (const [id, s] of g.s.os) {
      const c = s.crop, o = g.w.objs.get(id); if (!c || !o || !this.mine(id)) continue;
      if (c.g >= 1) { if (this.task(f, o, 3, ACT.search, () => { const n = g.s.os.get(id)?.crop; if (!n || n.g < 1) return; const C = CROPS[n.k], k = Math.round(rnd(C.yield[0], C.yield[1])) + 1; this.stock([g.item(C.out, k), g.item(C.seed, 1)]); const again = this.grab(C.seed, 1); g.setOs(id, again ? { crop: { k: n.k, g: .1, w: .7 } } : {}); this.news.push(`ลุงผลเก็บ${C.n}ได้ ${k}`); }, 'rustle')) return; }
      else if (c.w < .4 && this.task(f, o, 2.2, ACT.search, () => { const n = g.s.os.get(id); if (n?.crop) g.setOs(id, { ...n, crop: { ...n.crop, w: 1 } }); }, 'splash')) return;
    }
  }
  /** ช่างเอกซ่อมของรอบฐานด้วยไม้ ตะปู และเศษเหล็กในลัง */
  private fix(f: Man): void {
    const { g } = this, w = g.w, q = this.flows.to(this.bx, this.bz, g.time), side = (e: number): [number, number] | null => { const [mx, mz] = w.edgeMid(e), v = e & 1 ? [[mx - .5, mz], [mx + .5, mz]] : [[mx, mz - .5], [mx, mz + .5]]; let b: [number, number] | null = null, bc = 420; for (const [x, z] of v) { const tx = Math.floor(x), tz = Math.floor(z); if (!this.free(tx, tz)) continue; const c = q.at(tx, tz); if (c < bc) { bc = c; b = [tx + .5, tz + .5]; } } return b; };
    const at = (e: number, t: number, fn: () => void): boolean => { if (!this.close(f.p, 60)) { f.plan = 8; fn(); return true; } const s = side(e); if (!s) return false; f.job = { x: s[0], z: s[1], t, a: ACT.craft, to: w.edgeMid(e), fx: 'hammer', fn, end: g.time + 25, on: 0 }; f.stuck = 0; return true; }, inR = (e: number): boolean => { const [mx, mz] = w.edgeMid(e); return Math.hypot(mx - this.bx, mz - this.bz) < BASE_R; };
    for (const [e, pc] of [...g.s.eh].sort((a, b) => a[1] - b[1])) { if (pc > 85 || !inR(e)) continue; const m = mendOf(w.getK(e), w.getS(e)); if (!m || !MEND[m.m].every(([i, n]) => this.stockOf(i) >= n)) continue; if (at(e, 3, () => { const k = mendOf(w.getK(e), w.getS(e)); if (k && this.pay(MEND[k.m])) { g.wear(e); g.fx('built', ...w.edgeMid(e)); } })) return; }
    for (const [e, [k, s]] of g.edges) { if (!DOORY.has(k) || !(s & ES.broken) || planksOf(s) || !canPlank(k) || !inR(e)) continue; const m = k === E.shutter || k === E.gate ? 'iron' : 'wood'; if (!REHANG[m].every(([i, n]) => this.stockOf(i) >= n)) continue; if (at(e, 5, () => { if (w.getK(e) !== k || !(w.getS(e) & ES.broken) || !this.pay(REHANG[m])) return; g.setEdge(e, k, 0); g.wear(e); g.fx('built', ...w.edgeMid(e)); this.news.push(`ช่างเอกตั้ง${EDGE_N[k]}ใหม่แล้ว`); })) return; }
    for (const [id, s] of g.s.os) {
      if (!this.mine(id)) continue; const o = w.objs.get(id)!, d = OBJS[o.t]; if (o.t === GEN && s.gen && s.gen.f < 6 && this.stockOf('gascan') >= 4) { if (this.task(f, o, 3, ACT.search, () => { const n = g.s.os.get(id); if (!n?.gen) return; const l = this.grab('gascan', Math.floor(20 - n.gen.f)); if (l) { g.setOs(id, { ...n, gen: { ...n.gen, f: n.gen.f + l } }); this.news.push('ช่างเอกเติมน้ำมันเครื่องปั่นไฟแล้ว'); } }, 'pour')) return; continue; }
      if (d.hp && s.hp !== undefined && s.hp < d.hp * .8 && MEND.wood.every(([i, n]) => this.stockOf(i) >= n) && this.task(f, o, 3, ACT.craft, () => { if (w.objs.has(id) && this.pay(MEND.wood)) { g.objHp(o, -d.hp! * .3); g.fx('built', ...w.objCenter(o)); } }, 'hammer')) return;
    }
    if (g.base.tense || g.night > .6) return; for (const v of g.vehs.values()) { const D = VEHS[v.k]; if (v.hp > D.hp * .7 || Math.hypot(v.x - this.bx, v.z - this.bz) > BASE_R || v.seats.some(Boolean) || this.stockOf('scrap') < 1) continue; const a = angTo(this.bx - v.x, this.bz - v.z), x = v.x + Math.sin(a) * (D.hl + .5), z = v.z + Math.cos(a) * (D.hl + .5); if (!this.free(Math.floor(x), Math.floor(z))) continue; f.job = { x, z, t: 6, a: ACT.craft, to: [v.x, v.z], fx: 'hammer', end: g.time + 25, on: 0, fn: () => { if (this.grab('scrap', 1)) { v.hp = Math.min(D.hp, v.hp + D.hp * .15); g.vehMsg(v); } } }; return; }
  }

  // ───────── ขอความช่วยเหลือ ─────────
  /** ห้องปิดเรื่องนี้: คนที่กำลังเรียกอยู่ย้ายที่หลบไป คนที่ฐานแล้วอยู่ต่อเหมือนเดิม */
  hush(): void { const c = this.call; if (!c) return; const f = this.men[c.w]; if (f.s === PS.call) f.s = PS.away; f.qt = this.g.hour + 6; this.call = null; this.g.story.push(); }
  private ring(): void {
    const { g } = this, h = g.hour, c = this.call; if (this.men[LAB].s === PS.home && !this.men[LAB].hun && g.tickN % 400 < 10) for (const [k, l] of this.crates()) { const n = l.filter(i => def(i.t).id === 'water' && i.f === -1); if (n.length) { for (const i of n) delete i.f; g.showCont(k); this.news.push('ฟ้ากรองน้ำคลองในลังให้ดื่มได้แล้ว'); } }
    if (!g.opt.folk) { this.next = Math.max(this.next, h + 1); return; }
    if (c) { const f = this.men[c.w]; if (h > c.end && !this.close(f.p, 30)) { f.s = PS.away; f.qt = h + 30; this.call = null; this.next = this.daytime(h + rnd(5, 12)); g.say(`สัญญาณของ${f.p.name}เงียบไปแล้ว อาจย้ายที่หลบ รอฟังวิทยุไว้`, 'warn'); g.story.push(); } return; }
    if (h < this.next || g.s.q.eta || g.base.tense || g.hod < 6.5 || g.hod > 19) return; const first = !this.men.some(f => f.s !== PS.away), l = this.men.filter(f => f.s === PS.away && h >= f.qt && (!first || FIRST.includes(f.w))).sort(() => R() - .5); for (const f of l) if (this.hide(f)) return; this.next = h + 2;
  }
  /** ให้คนนี้ไปหลบอยู่ในอาคารสักหลัง มีซอมบี้ป้วนเปี้ยนอยู่ข้างนอก แล้ววิทยุเรียก */
  private hide(f: Man): boolean {
    const { g } = this, w = g.w, W = WHO[f.w], r = new Rng(Math.floor(R() * 4e9)), o = any(g.live), hx = this.bx < 0 ? o.x : this.bx, hz = this.bx < 0 ? o.z : this.bz, D = (b: number): number => { const B = w.buildings[b], x = B.x + B.w / 2, z = B.z + B.d / 2; return g.live.some(p => Math.hypot(p.x - x, p.z - z) < 36) ? 0 : Math.hypot(hx - x, hz - z); }, all = g.story.houses(W.at, r).filter(b => D(b) > 36), bs = [...all.filter(b => D(b) < 125), ...all.filter(b => D(b) >= 125)].slice(0, 5); // เลือกที่ที่เดินไปกลับไหวก่อน
    for (const b of bs) {
      const t = g.story.spot(b, r, (x, z) => !g.zeds.list.some(q => Math.hypot(q.x - x - .5, q.z - z - .5) < 1.6)); if (!t) continue; const B = w.buildings[b], p = f.p; p.x = t[0] + .5; p.z = t[1] + .5; p.a = rnd(0, TAU); p.s.hp = 100; p.down = 0; p.dead = false; p.up = p.veh = 0; f.met = f.out = false; f.s = PS.call; f.job = null; f.aid = 0;
      this.call = { w: f.w, x: +p.x.toFixed(1), z: +p.z.toFixed(1), n: B.name || 'บ้านคน', end: +(g.hour + 30).toFixed(2) }; const n = g.opt.zed ? clamp(Math.round((3 + g.live.length * .8) * [.7, 1, 1.4][g.opt.diff] * Math.max(.5, g.opt.zed)), g.opt.zed < 1 ? 2 : 3, 9) : 0; let got = 0; for (let k = 0; k < 90 && got < n; k++) { const a = rnd(0, TAU), x = Math.floor(B.x + B.w / 2 + Math.sin(a) * (B.w / 2 + rnd(1, 5))), z = Math.floor(B.z + B.d / 2 + Math.cos(a) * (B.d / 2 + rnd(1, 5))); if (!g.zeds.open(x, z) || w.bld[idx(x, z)]) continue; g.zeds.add(g.zeds.pickKind('street'), x + .5, z + .5); got++; }
      g.big('มีคนขอความช่วยเหลือ', `${W.n} หลบอยู่ที่${this.call.n} ดูในแผนที่`, 'info'); g.all({ k: 'chat', id: p.id, n: W.n + ' (วิทยุ)', m: W.call, sys: 'radio' }); for (const q of g.live) g.fx('radio', q.x, q.z, { r: 3 }); g.story.push(); g.dirty = true; return true;
    }
    return false;
  }

  // ───────── บันทึก/โหลด ─────────
  save(): object { return { call: this.call, next: this.next, bx: this.bx, bz: this.bz, pair: this.pair, men: this.men.map(f => ({ s: f.s, x: +f.p.x.toFixed(2), z: +f.p.z.toFixed(2), hp: Math.round(f.p.s.hp), dn: f.p.down, l: f.l, q: f.q, qn: f.qn, qt: +f.qt.toFixed(1), hun: f.hun, day: f.day, ate: f.ate, t: f.t, ammo: f.ammo, met: f.met, out: f.out, came: f.came })) }; }
  load(d: { call?: CallS | null; next?: number; bx?: number; bz?: number; pair?: boolean; men?: Record<string, number | boolean>[] } | undefined): void {
    if (!d) { this.next = this.daytime(Math.max(14, this.g.hour + 1.5)); return; } this.call = d.call ?? null; this.next = d.next ?? 14; this.bx = d.bx ?? -1; this.bz = d.bz ?? -1; this.pair = !!d.pair;
    d.men?.forEach((m, i) => { const f = this.men[i]; if (!f) return; const { x, z, hp, dn, ...o } = m; Object.assign(f, o); const p = f.p; p.x = clamp(+x || 1, 1, MAP - 1); p.z = clamp(+z || 1, 1, MAP - 1); p.s.hp = +hp || 100; p.down = +dn || 0; p.dead = f.s === PS.dead; f.hx = p.x; f.hz = p.z; if (f.s === PS.call && this.call?.w !== i) f.s = PS.away; });
  }
}
