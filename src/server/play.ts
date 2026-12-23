/** กิจกรรมกับเพื่อน: ประลอง แข่งความเร็ว ฟุตบอล เพลง และพลุ ทุกอย่างผู้เล่นเริ่มเอง เกมไม่ชวนและไม่บังคับ
 *  รวมถึงกติกา "ทำร้ายกันเองได้" ซึ่งปิดอยู่แล้วต้องไม่มีทางโดนเพื่อนได้เลย */
import { ACT, DIR_N, FL, angDiff, angTo, clamp } from '../shared/const';
import { OT, VEHS } from '../shared/defs';
import { hasTool } from '../shared/items';
import type { Item, Melee } from '../shared/items';
import { PF, type C2S } from '../shared/net';
import { BALL, BALLS, BALL_K, DUEL_R, FIN_R, JOIN_R, KICK_R, RACE_N, TUNE_N, lap, score, type CourseS, type DuelS, type FunS, type RaceS } from '../shared/play';
import { NPC0 } from '../shared/story';
import { idx, inMap, type Obj } from '../shared/world';
import { ZT, isGhost } from '../shared/zombies';
import type { Game } from './game';
import type { Pl } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), r1 = (n: number): number => +n.toFixed(1);
const SPOT = OT('kickoff'), GOAL = OT('goal'), SPK = OT('speaker');
/** รัศมีลูกบอล แรงหน่วงบนพื้น และระยะจากจุดเขี่ยถึงประตูที่นับเป็นสนามเดียวกัน */
const BR = .13, DRAG = .55, FIELD = 42;
interface Ball { i: number; o: Obj; x: number; z: number; vx: number; vz: number; a: number; goals: { o: Obj; n: string; p: number }[]; /** พักหลังเข้าประตู */ rest: number; idle: number; by: number; snap: { id: number; k: number; v: number; x: number; z: number; a: number; st: number; own: number } }

export class Play {
  d: DuelS[] = []; r: RaceS | null = null; c: CourseS[] = []; w = new Map<number, number>(); balls: Ball[] = []; tunes = new Set<number>(); private fires: { x: number; z: number; id: number; t: number }[] = []; private t = 0; private n = 0; private rev = -1; private sent = ''; private mv = new Map<number, [number, number, number, number]>(); private boom = 0;
  constructor(private g: Game) {}
  state(): FunS { return { d: this.d, r: this.r, c: this.c, f: this.balls.map(b => ({ id: b.o.id, x: r1(b.o.x + .5), z: r1(b.o.z + .5), g: b.goals.map((q): [string, number] => [q.n, q.p]) })), w: [...this.w] }; }
  private push(): void { const s = this.state(), k = JSON.stringify(s); if (k === this.sent) return; this.sent = k; this.g.all({ k: 'fun', s }); }
  hello(p: Pl): void { this.g.to(p, { k: 'fun', s: this.state() }); }
  private ms(t: number): number { return Math.round((this.g.time + t) * 1000); }
  private near(x: number, z: number, r: number, m: string, c = ''): void { for (const p of this.g.pls.values()) if (p.conn && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r) this.g.tell(p, m, c); }
  private who(id: number): Pl | undefined { const p = id < NPC0 ? this.g.pls.get(id) : undefined; return p?.conn && !p.dead ? p : undefined; }

  update(dt: number): void {
    const { g } = this; if (!g.live.length) return; if (this.rev !== g.w.rev) this.scan(); for (const b of this.balls) this.roll(b, dt); this.t += dt; if (this.t < .25) return; this.t -= .25; this.n++;
    for (const q of [...this.d]) this.duelTick(q); if (this.r) this.raceTick(this.r); if (this.tunes.size && !(this.n & 3)) this.party(); if (!(this.n & 1) || this.d.length) this.push();
  }

  // ───────── ทำร้ายกันเอง ─────────
  /** ห้องไม่ได้เปิดให้ทำร้ายกันเอง: รถและไฟของเพื่อนไม่ทำอันตราย (ไฟที่ตัวเองขว้างยังลวกตัวเอง) */
  spared(p: Pl, src: string, why: string, x: number, z: number): boolean {
    const { g } = this; if (g.opt.pvp || p.id >= NPC0) return false; if (src === 'veh' && why === 'โดนรถชน') { const v = [...g.vehs.values()].find(q => (q.x - x) ** 2 + (q.z - z) ** 2 < .2), d = v?.seats[0] ?? 0; return d > 0 && d < NPC0 && d !== p.id; }
    if (src === 'burn' && why === 'ไฟคลอก') { const f = this.fires.find(q => q.t > g.time && (q.x - x) ** 2 + (q.z - z) ** 2 < .3); return !!f && f.id !== p.id; } return false;
  }
  /** จำไว้ว่าไฟกองนี้ใครขว้าง */
  lit(p: Pl, x: number, z: number): void { this.fires = this.fires.filter(q => q.t > this.g.time); this.fires.push({ x, z, id: p.id, t: this.g.time + 40 }); }
  /** คู่ประลองที่กำลังสู้กันอยู่ */
  rival(p: Pl): Pl | undefined { const d = this.d.find(q => q.st === 2 && (q.a === p.id || q.b === p.id)); return d && this.who(d.a === p.id ? d.b : d.a); }
  /** เหวี่ยงอาวุธหรือหมัดโดนคนได้เฉพาะคู่ประลอง หรือเมื่อห้องเปิดให้ทำร้ายกัน k = แรงจากฝีมือ */
  struck(p: Pl, M: Melee, k: number): void {
    const { g } = this, foe = this.rival(p), hit = (q: Pl): boolean => { const d = Math.hypot(q.x - p.x, q.z - p.z); return d < M.range + .3 && (d < .5 || Math.abs(angDiff(p.a, angTo(q.x - p.x, q.z - p.z))) < .95) && g.w.reach(p.x, p.z, q.x, q.z); };
    if (foe && g.combat.missed(foe, 'club')) return;
    if (foe) { if (foe.veh || foe.up || !hit(foe)) return; const D = this.d.find(q => q.st === 2 && (q.a === p.id || q.b === p.id))!, i = D.a === foe.id ? 0 : 1, n = clamp(M.dmg * k * .3 * rnd(.85, 1.15), 4, 20); D.h[i] = Math.max(0, Math.round(D.h[i] - n)); g.fx('hitb', foe.x, foe.z, { a: +angTo(foe.x - p.x, foe.z - p.z).toFixed(2), r: 40 }); g.to(p, { k: 'mk', b: D.h[i] ? 1 : 2 }); g.stop(foe); if (!D.h[i]) this.finish(D, p, foe); this.push(); return; }
    if (!g.opt.pvp || p.id >= NPC0) return; let n = 0; for (const q of g.live) if (q !== p && !q.veh && !q.up && !this.rival(q) && !g.combat.missed(q, 'club') && hit(q)) { g.hurt(q, clamp(M.dmg * k * .36, 4, 30), M.dmg > 16 && M.kind !== 'blunt' ? 'blade' : 'club', `โดน ${p.name} ทำร้าย`, p.x, p.z); g.fx('hitb', q.x, q.z, { a: +angTo(q.x - p.x, q.z - p.z).toFixed(2) }); g.to(p, { k: 'mk', b: 1 }); if (++n >= M.multi) break; }
  }
  /** กระสุนโดนคนเฉพาะห้องที่เปิดให้ทำร้ายกัน ในการประลองปืนไม่มีผล */
  shot(p: Pl, L: number[], dmg: number): void {
    const { g } = this; if (this.rival(p)) { g.tell(p, 'ปืนไม่มีผลในการประลอง ใช้มือเปล่าหรืออาวุธประชิด', 'warn'); return; } if (!g.opt.pvp || p.id >= NPC0) return; const got = new Map<Pl, number>(); for (let i = 0; i < L.length; i += 2) {
      const dx = L[i] - p.x, dz = L[i + 1] - p.z, n = Math.hypot(dx, dz) || 1; let best: Pl | undefined, bd = 1e9; for (const q of g.live) { if (q === p || q.veh || q.up || this.rival(q)) continue; const f = ((q.x - p.x) * dx + (q.z - p.z) * dz) / n; if (f < .3 || f > n + .3 || f > bd) continue; if (Math.abs((q.x - p.x) * dz - (q.z - p.z) * dx) / n < .34) { best = q; bd = f; } } if (best) got.set(best, (got.get(best) ?? 0) + dmg * .3);
    }
    for (const [q, n] of got) { g.hurt(q, clamp(n, 5, 45), 'gun', `โดน ${p.name} ยิง`, p.x, p.z); g.to(p, { k: 'mk', b: 1 }); }
  }

  // ───────── ประลอง ─────────
  private busy(id: number): boolean { return this.d.some(q => q.st > 0 && (q.a === id || q.b === id)); }
  private challenge(p: Pl, id: number): void {
    const { g } = this, q = this.who(id); if (!q || q === p) return; if (this.busy(p.id) || this.busy(id)) { g.tell(p, 'กำลังประลองกันอยู่', 'warn'); return; } if (Math.hypot(q.x - p.x, q.z - p.z) > DUEL_R) { g.tell(p, `${q.name} อยู่ไกลไป เดินเข้าไปใกล้ก่อน`, 'warn'); return; } if (this.d.some(o => o.a === id && o.b === p.id)) { this.accept(p, id); return; } if (this.d.some(o => o.a === p.id && o.b === id)) return;
    this.d = this.d.filter(o => o.a !== p.id); this.d.push({ a: p.id, b: id, st: 0, at: this.ms(25), h: [100, 100] }); g.tell(p, `ท้า ${q.name} แล้ว รอเขารับ`, 'info'); g.animate(p, ACT.wai, 1.2);
  }
  private accept(p: Pl, id: number): void {
    const { g } = this, D = this.d.find(q => q.st === 0 && q.a === id && q.b === p.id), a = this.who(id); if (!D || !a || this.busy(p.id) || this.busy(id)) return; if (Math.hypot(a.x - p.x, a.z - p.z) > DUEL_R || a.veh || p.veh || a.down > 0 || p.down > 0) { g.tell(p, 'ต้องยืนอยู่ใกล้กันทั้งคู่', 'warn'); return; } D.st = 1; D.at = this.ms(3.2); D.h = [100, 100]; this.d = this.d.filter(q => q === D || q.st > 0 || (q.a !== id && q.b !== id && q.a !== p.id && q.b !== p.id)); this.near(p.x, p.z, 40, `${a.name} กับ ${p.name} กำลังจะประลองกัน`, 'info');
  }
  private duelTick(D: DuelS): void {
    const { g } = this, a = this.who(D.a), b = this.who(D.b), now = g.time * 1000, stop = (m: string): void => { this.d = this.d.filter(q => q !== D); if (m) for (const q of [a, b]) if (q) g.tell(q, m, 'info'); }; if (!a || !b) { stop(D.st ? 'การประลองจบ อีกฝ่ายไม่อยู่แล้ว' : ''); return; }
    if (D.st === 0) { if (now > D.at) stop(''); return; } if (a.down > 0 || b.down > 0 || a.veh || b.veh || a.sleep || b.sleep) { stop('หยุดการประลองไว้ก่อน'); return; } if (Math.hypot(a.x - b.x, a.z - b.z) > 26) { stop('อยู่ห่างกันเกินไป หยุดการประลอง'); return; }
    if (g.zeds.list.some(z => !isGhost(z.kind) && z.st !== ZT.dead && [a, b].some(q => (z.x - q.x) ** 2 + (z.z - q.z) ** 2 < 36))) { stop('ซอมบี้มา! หยุดประลองไว้ก่อน'); return; }
    if (D.st === 1) { if (now >= D.at) { D.st = 2; D.at = this.ms(90); } } else if (now > D.at) { if (Math.abs(D.h[0] - D.h[1]) < 1) { g.say(`${a.name} กับ ${b.name} ประลองเสมอกัน`, 'info'); stop(''); } else this.finish(D, D.h[0] > D.h[1] ? a : b, D.h[0] > D.h[1] ? b : a); }
  }
  private finish(D: DuelS, win: Pl, lose: Pl): void { const { g } = this, left = D.a === win.id ? D.h[0] : D.h[1]; this.d = this.d.filter(q => q !== D); this.w.set(win.id, (this.w.get(win.id) ?? 0) + 1); g.say(`${win.name} ชนะประลอง ${lose.name} (เหลือแรง ${left}%)`, 'good'); g.fx('cheer', win.x, win.z, { p: win.id, r: 40 }); for (const q of [win, lose]) q.prot = Math.max(q.prot, g.time + 1); g.dirty = true; }

  // ───────── แข่งความเร็ว ─────────
  private ride(p: Pl): number { const v = p.veh ? this.g.vehs.get(p.veh) : undefined; return v ? (VEHS[v.k].boat ? 2 : 1) : 0; }
  private setup(p: Pl, x: number, z: number, k: number, n: string): void {
    const { g } = this; if (this.r && this.r.st < 3) { g.tell(p, 'มีการแข่งอยู่แล้ว รอให้จบก่อน', 'warn'); return; } if (!Number.isFinite(x) || !Number.isFinite(z) || !inMap(Math.floor(x), Math.floor(z))) return; if (Math.hypot(x - p.x, z - p.z) < 25) { g.tell(p, 'เส้นชัยใกล้ไป เลือกให้ห่างอย่างน้อย 25 เมตร', 'warn'); return; }
    this.r = { by: p.id, n: n || 'จุดที่ปักไว้', k, sx: r1(p.x), sz: r1(p.z), x: r1(x), z: r1(z), st: 0, at: 0, ps: [{ id: p.id, n: p.name, d: Math.round(Math.hypot(x - p.x, z - p.z)), t: 0 }] }; const c = this.course(this.r); if (c) this.r.best = { t: c.t, w: c.w }; for (const q of g.live) if (q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 45) g.tell(q, `${p.name} ตั้งแข่ง${RACE_N[k]}ไป${this.r.n} เข้าร่วมได้ที่หน้ากิจกรรม`, 'info');
  }
  private course(r: RaceS): CourseS | undefined { return this.c.find(c => c.k === r.k && Math.hypot(c.x - r.x, c.z - r.z) < 6 && Math.hypot(c.sx - r.sx, c.sz - r.sz) < 12); }
  private join(p: Pl): void { const { r, g } = this; if (!r || r.st !== 0 || r.ps.some(q => q.id === p.id)) return; if (Math.hypot(p.x - r.sx, p.z - r.sz) > JOIN_R) { g.tell(p, 'ต้องไปที่จุดเริ่มก่อน', 'warn'); return; } r.ps.push({ id: p.id, n: p.name, d: Math.round(Math.hypot(r.x - p.x, r.z - p.z)), t: 0 }); }
  private go(p: Pl): void {
    const { r, g } = this; if (!r || r.st !== 0 || r.by !== p.id) return; const bad = r.ps.find(q => { const o = this.who(q.id); return !o || Math.hypot(o.x - r.sx, o.z - r.sz) > JOIN_R + 4 || this.ride(o) !== r.k; }); if (bad) { g.tell(p, `${bad.n} ยังไม่พร้อม ${['ต้องลงจากรถและยืนที่จุดเริ่ม', 'ต้องอยู่บนรถที่จุดเริ่ม', 'ต้องอยู่บนเรือที่จุดเริ่ม'][r.k]}`, 'warn'); return; } r.st = 1; r.at = this.ms(3.4);
  }
  /** ออกจากการแข่ง คนตั้งออกก่อนเริ่มคือยกเลิก */
  private quit(p: Pl): void { const { r } = this; if (!r || r.st > 2) return; if (r.st === 0 && r.by === p.id) { this.r = null; return; } const q = r.ps.find(o => o.id === p.id); if (!q || q.t) return; if (r.st === 0) r.ps.splice(r.ps.indexOf(q), 1); else q.out = true; }
  private raceTick(r: RaceS): void {
    const { g } = this, now = g.time * 1000; if (r.st === 3) { if (now > r.at) this.r = null; return; } if (r.st === 0) { if (!this.who(r.by)) { this.r = null; return; } r.ps = r.ps.filter(q => this.who(q.id)); return; }
    if (r.st === 1) { if (now >= r.at) { r.st = 2; r.at = Math.round(now); } return; } const t = (now - r.at) / 1000; for (const q of r.ps) {
      if (q.t || q.out) continue; const p = this.who(q.id); if (!p) { q.out = true; continue; } if (this.ride(p) !== r.k && (r.k === 0 || t > 6)) { if (r.k === 0) { q.out = true; g.tell(p, 'แข่งวิ่งห้ามขึ้นรถ ออกจากการแข่งแล้ว', 'warn'); } continue; }
      const d = Math.hypot(p.x - r.x, p.z - r.z); q.d = Math.round(d); if (d < FIN_R[r.k]) { q.t = Math.max(.1, r1(t)); q.d = 0; const n = r.ps.filter(o => o.t).length; this.board(r, n); g.fx('cheer', p.x, p.z, { p: p.id, r: 40 }); for (const o of r.ps) { const w = this.who(o.id); if (w) g.tell(w, `${q.n} เข้าที่ ${n} เวลา ${lap(q.t)}`, 'good'); } }
    }
    if (r.ps.every(q => q.t || q.out) || t > 900) this.end(r);
  }
  /** คนแรกที่ถึงเท่านั้นที่ลุ้นสถิติของเส้นทาง */
  private board(r: RaceS, n: number): void { if (n !== 1) return; const q = r.ps.find(o => o.t)!, c = this.course(r); if (c) { if (q.t < c.t) { this.near(r.x, r.z, 600, `สถิติใหม่ของเส้นทางนี้: ${q.n} ${lap(q.t)} (เดิม ${c.w} ${lap(c.t)})`, 'good'); c.t = q.t; c.w = q.n; } } else { this.c.push({ n: r.n, k: r.k, sx: r.sx, sz: r.sz, x: r.x, z: r.z, t: q.t, w: q.n }); if (this.c.length > 16) this.c.shift(); } this.g.dirty = true; }
  private end(r: RaceS): void { const { g } = this, L = r.ps.filter(q => q.t).sort((a, b) => a.t - b.t); r.st = 3; r.at = this.ms(20); r.ps.sort((a, b) => (a.t || 1e9) - (b.t || 1e9)); if (L.length) g.say(`ผลแข่ง${RACE_N[r.k]}ไป${r.n}: ${L.slice(0, 3).map((q, i) => `${i + 1}. ${q.n} ${lap(q.t)}`).join('  ')}`, 'good'); }

  // ───────── ฟุตบอล ─────────
  /** ของในเมืองเปลี่ยน: หาจุดเขี่ย ประตู และลำโพงที่วางไว้ใหม่ */
  private scan(): void {
    const { g } = this, old = this.balls; this.rev = g.w.rev; const all = [...g.added.values()], goals = all.filter(o => o.t === GOAL); this.balls = all.filter(o => o.t === SPOT).slice(0, BALLS).map((o, i): Ball => { const was = old.find(b => b.o.id === o.id); return was ? { ...was, i, snap: { ...was.snap, id: BALL + i } } : { i, o, x: o.x + .5, z: o.z + .5, vx: 0, vz: 0, a: 0, goals: [], rest: 0, idle: 0, by: 0, snap: { id: BALL + i, k: BALL_K, v: 0, x: o.x + .5, z: o.z + .5, a: 0, st: 0, own: 0 } }; });
    for (const b of this.balls) { const x = b.o.x + .5, z = b.o.z + .5, L = goals.map(o => ({ o, c: g.w.objCenter(o) })).filter(q => Math.hypot(q.c[0] - x, q.c[1] - z) < FIELD).sort((p, q) => Math.hypot(p.c[0] - x, p.c[1] - z) - Math.hypot(q.c[0] - x, q.c[1] - z)).slice(0, 2); if (L.length !== b.goals.length || L.some(q => !b.goals.some(o => o.o.id === q.o.id))) b.goals = L.map(q => ({ o: q.o, n: DIR_N[((Math.round(angTo(q.c[0] - x, q.c[1] - z) / (Math.PI / 4)) % 8) + 8) % 8], p: 0 })); }
    this.tunes = new Set(all.filter(o => o.t === SPK && (g.s.os.get(o.id)?.tune ?? 0) > 0).map(o => o.id));
  }
  private reset(b: Ball): void { b.x = b.o.x + .5; b.z = b.o.z + .5; b.vx = b.vz = b.rest = b.idle = 0; }
  private roll(b: Ball, dt: number): void {
    const { g } = this, w = g.w; if (b.rest) { b.vx *= .8; b.vz *= .8; if (g.time > b.rest) { this.reset(b); g.fx('ball', b.x, b.z, { b: 0, r: 30 }); } } let sp = Math.hypot(b.vx, b.vz), close = false;
    for (const p of g.live) {
      const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz); if (d > 5) { this.mv.delete(p.id); continue; } close = true; const m = this.mv.get(p.id) ?? [p.x, p.z, 0, 0], vx = m[2] + ((p.x - m[0]) / dt - m[2]) * .3, vz = m[3] + ((p.z - m[1]) / dt - m[3]) * .3; this.mv.set(p.id, [p.x, p.z, vx, vz]); if (b.rest || p.up || p.down > 0) continue;
      if (p.veh) { const v = g.vehs.get(p.veh); if (v && p.seat === 0 && Math.abs(v.v) > 1 && g.vehDist(v, b.x, b.z) < .2) { b.vx = Math.sin(v.a) * v.v * 1.25; b.vz = Math.cos(v.a) * v.v * 1.25; b.by = p.id; } continue; }
      if (d > .5) continue; const n = d > .02 ? [dx / d, dz / d] : [Math.sin(p.a), Math.cos(p.a)], ps = Math.hypot(vx, vz); b.by = p.id; if (ps > .4) { const s = Math.min(8, ps * 1.3 + .5), k = .7, X = vx / ps * k + n[0] * (1 - k), Z = vz / ps * k + n[1] * (1 - k), l = Math.hypot(X, Z) || 1; if (b.vx * X / l + b.vz * Z / l < s) { b.vx = X / l * s; b.vz = Z / l * s; } } else [b.x, b.z] = w.move(b.x, b.z, n[0] * (.5 - d), n[1] * (.5 - d), BR);
    }
    sp = Math.hypot(b.vx, b.vz); if (sp < .06) { b.vx = b.vz = 0; b.idle = close ? 0 : b.idle + dt; if (b.idle > 45 && Math.hypot(b.x - b.o.x - .5, b.z - b.o.z - .5) > 1) this.reset(b); }
    else { b.idle = 0; const q = idx(Math.floor(b.x), Math.floor(b.z)), wet = w.floor[q] === FL.water || w.floor[q] === FL.paddy, n = Math.ceil(sp * dt / .2); for (let i = 0; i < n; i++) { const dx = b.vx * dt / n, dz = b.vz * dt / n, [x, z] = w.move(b.x, b.z, dx, dz, BR), hx = Math.abs(x - b.x - dx) > 1e-4, hz = Math.abs(z - b.z - dz) > 1e-4; b.x = x; b.z = z; if (hx) b.vx *= -.62; if (hz) b.vz *= -.62; if ((hx || hz) && sp > 3.5) { g.fx('ball', x, z, { b: 1, r: 26 }); sp = 0; } if (!b.rest && this.scored(b)) break; } const s = Math.hypot(b.vx, b.vz), k = Math.max(0, 1 - (DRAG + (wet ? 5 : 0)) * dt - .5 * dt / (s || 1)); b.vx *= k; b.vz *= k; }
    if (!Number.isFinite(b.x + b.z) || !inMap(Math.floor(b.x), Math.floor(b.z)) || b.x < 2 || b.z < 2) this.reset(b); const s = b.snap; s.x = b.x; s.z = b.z; if (sp > .3) b.a = angTo(b.vx, b.vz); s.a = b.a; s.st = sp > .3 ? 1 : 0;
  }
  private scored(b: Ball): boolean {
    const { g } = this, i = b.goals.findIndex(q => g.w.objDist(q.o, b.x, b.z) <= .001); if (i < 0) return false; const by = this.who(b.by); if (b.goals.length > 1) b.goals[1 - i].p++; else b.goals[i].p++; b.rest = g.time + 2.4; const [x, z] = g.w.objCenter(b.goals[i].o); g.fx('goal', x, z, { r: 60 }); this.near(b.x, b.z, 50, `เข้าประตู! ${score(b.goals.map((q): [string, number] => [q.n, q.p]))}${by ? ` (${by.name})` : ''}`, 'good'); return true;
  }
  /** เตะบอลไปทางที่หันอยู่ วิ่งเตะแรงกว่า ย่องเตะเบากว่า soft = มาจากปุ่มผลัก ไม่มีบอลก็ไม่ต้องบอกอะไร */
  kick(p: Pl, soft = false): void {
    const { g } = this, b = this.balls.filter(q => !q.rest).sort((q, o) => Math.hypot(q.x - p.x, q.z - p.z) - Math.hypot(o.x - p.x, o.z - p.z))[0]; if (!b || Math.hypot(b.x - p.x, b.z - p.z) > KICK_R + .15 + Math.min(.8, Math.hypot(b.vx, b.vz) * .15) || p.veh || p.up || p.down > 0 || (!soft && g.time < p.cool)) return; const s = (p.fl & PF.sneak ? 5.5 : p.fl & PF.run ? 14 : 11) * rnd(.94, 1.06), a = p.a + rnd(-.05, .05); if (!soft) { p.cool = g.time + .4; g.stop(p); g.animate(p, ACT.muay, .4); } b.vx = Math.sin(a) * s; b.vz = Math.cos(a) * s; b.by = p.id; b.idle = 0; g.fx('ball', b.x, b.z, { b: 2, p: p.id, r: 32 });
  }

  // ───────── เพลงและพลุ ─────────
  /** ปุ่มที่ลำโพงและจุดเขี่ยบอล */
  use(p: Pl, o: Obj, k: string, arg?: string): boolean {
    const { g } = this; if (k === 'tune') { const n = clamp(Math.floor(Number(arg)) || 0, 0, TUNE_N.length), { tune: _, ...st } = g.s.os.get(o.id) ?? {}; void _; g.setOs(o.id, n ? { ...st, tune: n } : st); if (n) this.tunes.add(o.id); else this.tunes.delete(o.id); g.fx('switch', o.x + .5, o.z + .5, { r: 12 }); return true; }
    if (k !== 'ballback' && k !== 'ballzero') return false; const b = this.balls.find(q => q.o.id === o.id); if (!b) { g.tell(p, `เล่นพร้อมกันได้ไม่เกิน ${BALLS} สนาม`, 'warn'); return true; } this.reset(b); if (k === 'ballzero') { for (const q of b.goals) q.p = 0; this.near(b.x, b.z, 40, 'เริ่มนับคะแนนใหม่', 'info'); } return true;
  }
  /** วินาทีละครั้ง: คนเต้นข้างลำโพงหายเครียด คนฟังเฉย ๆ ก็ดีขึ้นนิดหน่อย ซอมบี้แถวนั้นได้ยิน */
  private party(): void {
    const { g } = this; for (const id of [...this.tunes]) { const o = g.w.objs.get(id); if (!o || !g.s.os.get(id)?.tune) { this.tunes.delete(id); continue; } const x = o.x + .5, z = o.z + .5; if (g.live.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 10000) && this.n % 24 === 0) g.noise(x, z, 24, 2); for (const p of g.live) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 64 && p.s.pa > 0) p.s.pa = Math.max(0, p.s.pa - (p.anim === ACT.dance && g.time < p.animEnd ? 5 : .5)); }
  }
  /** จุดพลุ: ตั้งบนพื้น จุดชนวน แล้วขึ้นห้าลูก ซอมบี้ทั้งย่านแห่ไปที่จุดนั้น one = ใช้ของไปหนึ่งชิ้น */
  launch(p: Pl, one: () => boolean): void {
    const { g } = this; if (g.w.indoor(p.x, p.z)) { g.tell(p, 'ต้องจุดกลางแจ้ง', 'warn'); return; } const L: Item | undefined = hasTool(p.inv, 'fire'); if (!L) { g.tell(p, 'ต้องมีไฟแช็ก', 'warn'); return; } if (g.time < this.boom) { g.tell(p, 'รอพลุลูกก่อนหมดก่อน', 'warn'); return; }
    g.job(p, 'จุดชนวนพลุ', 1.6, ACT.search, () => { if (!one()) return; L.c = (L.c ?? 1) - 1; p.dInv = true; const x = p.x + Math.sin(p.a) * .6, z = p.z + Math.cos(p.a) * .6, seed = Math.floor(R() * 200); this.boom = g.time + 3; g.fx('fuse', x, z, { r: 40 }); g.tell(p, 'ชนวนติดแล้ว ถอยออกมา', 'info'); for (let i = 0; i < 5; i++) g.after(2.2 + i * .85, () => { g.fx('fwork', x, z, { b: i, i: seed + i, r: 900 }); if (!(i & 1)) g.noise(x, z, 75, 14); }); });
  }

  answer(p: Pl, m: C2S): void {
    const { g } = this, o = String(m.o), id = Math.floor(Number(m.id)); if (p.dead) return; if (o === 'duel') this.challenge(p, id); else if (o === 'yes') this.accept(p, id); else if (o === 'no') { const D = this.d.find(q => q.st === 0 && q.a === id && q.b === p.id), a = this.who(id); if (D) { this.d = this.d.filter(q => q !== D); if (a) g.tell(a, `${p.name} ขอผ่านก่อน`, 'info'); } } else if (o === 'give') { const D = this.d.find(q => q.a === p.id || q.b === p.id); if (!D) return; const q = this.who(D.a === p.id ? D.b : D.a); if (D.st === 2 && q) { if (D.a === p.id) D.h[0] = 0; else D.h[1] = 0; this.finish(D, q, p); } else this.d = this.d.filter(e => e !== D); }
    else if (o === 'race') this.setup(p, Number(m.x), Number(m.z), clamp(Math.floor(Number(m.m)) || 0, 0, 2), String(m.n ?? '').replace(/[<>&"]/g, '').slice(0, 24)); else if (o === 'join') this.join(p); else if (o === 'go') this.go(p); else if (o === 'quit') this.quit(p); else return; this.push();
  }

  // ───────── บันทึก/โหลด ─────────
  save(): object { return { c: this.c, w: [...this.w] }; }
  /** เซฟเก่าไม่มีส่วนนี้ */
  load(d: Record<string, unknown> | undefined): void {
    if (!d || typeof d !== 'object') return; const n = (q: unknown): boolean => typeof q === 'number' && Number.isFinite(q); this.c = (Array.isArray(d.c) ? d.c as CourseS[] : []).filter(c => c && n(c.x) && n(c.z) && n(c.sx) && n(c.sz) && n(c.t) && [0, 1, 2].includes(c.k) && typeof c.n === 'string' && typeof c.w === 'string').slice(-16); this.w = new Map((Array.isArray(d.w) ? d.w as [number, number][] : []).filter(q => Array.isArray(q) && n(q[0]) && n(q[1])));
  }
}
