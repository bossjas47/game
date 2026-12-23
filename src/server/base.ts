/** ป้อมฐาน: ธงฐาน หอคอย สปอตไลต์ และคืนบุกใหญ่ */
import { WK } from '../shared/body';
import { ACT, BASE_R, DIR_N, FL, SPOT_HALF, SPOT_R, angDiff, angTo } from '../shared/const';
import { OBJS, OT } from '../shared/defs';
import type { SiegeS } from '../shared/net';
import { powered } from '../shared/state';
import { Rng, hash } from '../shared/rng';
import { edgeSolid, idx, inMap, type Obj } from '../shared/world';
import { ZS, ZT } from '../shared/zombies';
import { letGo } from './body';
import { FAR, type Flow } from './flow';
import type { Game } from './game';
import type { Pl, Zed } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), D45 = Math.PI / 4;
export const FLAG = OT('baseflag'), SPOT = OT('spot'), TOWER = OT('tower');
/** มา 3 ฝูง ห่างกัน 2 ชั่วโมงเกม และถอยไปเองก่อนฟ้าสาง */
const WAVES = 3, GAP = 2, LAST = 8.5;
/** ฝูงที่เรียกมาเอง: เล็ก กลาง ใหญ่ จำนวนต่อระลอกเทียบกับคืนบุกใหญ่ มาครั้งแรกกี่วินาทีหลังเรียก และห่างกันกี่วินาที */
const CALL = [.55, .85, 1.25], WAIT = 25, REST = 50, LONG = 540;
/** ตารางคืนบุกใหญ่ เก็บอยู่ในแผนของเมืองและบันทึกไปด้วยกัน */
export interface SiegePlan { /** ชั่วโมงเกมที่ฝูงแรกมาถึง */ siege: number; /** มาแล้วกี่ฝูง */ sw: number; /** ทิศที่มา 0–7 */ sd: number; /** รอดมาแล้วกี่คืน */ sn: number; /** ซอมบี้ที่ยังเหลือ */ sz: number[]; /** ฝูงล่าสุดมีกี่ตัว */ sk: number; /** เตือนไปแล้วกี่รอบ */ warn: number; /** จำนวนที่แต่ละคนจัดการก่อนเริ่มคืนนี้ */ sb: [number, number][]; /** ฝูงที่ผู้เล่นเรียกมาเอง: มากี่ระลอก ไม่มี = ฝูงตามคืนบุกใหญ่ */ own?: number }
/** คืนแรกคือคืนวันที่ 4 เมืองที่เล่นมานานแล้วให้เวลาเตรียมตัวอย่างน้อยหนึ่งวัน */
export const firstSiege = (h: number): SiegePlan => { let at = 3 * 24 + 20.5; while (at < h + 14) at += 24; return { siege: at, sw: 0, sd: -1, sn: 0, sz: [], sk: 0, warn: 0, sb: [] }; };

export class Base {
  flag: Obj | null = null; private goalT = 0; private sent = ''; private beams: { x: number; z: number; a: number }[] = []; /** ฝูงที่เรียกเอง: ระลอกต่อไปและหมดเวลาเมื่อ */ private ownT = 0; private ownE = 0;
  constructor(private g: Game) { this.find(); this.lamps(); for (const id of g.plan.sz) { const z = g.zeds?.by.get(id); if (z) { z.sg = true; this.send(z); } } }
  find(): void { this.flag = [...this.g.added.values()].find(o => o.t === FLAG) ?? null; }
  at(): [number, number] | null { return this.flag ? [this.flag.x + .5, this.flag.z + .5] : null; }
  /** กำลังโดนบุกอยู่ */
  get on(): boolean { return this.g.plan.sw > 0 || !!this.g.plan.own; }
  /** ห้องนี้ปิดคืนบุกใหญ่ไว้ หรือไม่มีซอมบี้เลย */
  get calm(): boolean { return this.g.opt.wave < 2 || !this.g.opt.zed; }
  /** ใกล้ถึงเวลาหรือกำลังโดนบุก หลับไม่ลง */
  get tense(): boolean { return this.on || (!this.calm && !this.g.s.q.eta && this.g.plan.siege - this.g.s.hour < 2.4); }
  state(): SiegeS { const P = this.g.plan; return { at: this.calm ? 0 : +P.siege.toFixed(2), w: P.sw, d: P.warn || P.own ? P.sd : -1, left: P.sz.length, n: P.sn, ...(P.own ? { own: P.own } : {}) }; }
  private push(): void { const s = this.state(), k = JSON.stringify(s); if (k === this.sent) return; this.sent = k; this.g.all({ k: 'siege', s }); }

  // ───────── สิ่งก่อสร้าง ─────────
  /** ปักธงใหม่ = ย้ายฐาน ธงเก่าหายไป */
  raise(o: Obj, p: Pl): void { const old = this.flag; this.flag = o; if (old) this.g.delObj(old.id); this.g.big(old ? 'ย้ายฐานมาที่นี่แล้ว' : 'ตั้งฐานแล้ว', `${p.name} ปักธงฐาน ตายแล้วจะกลับมาเกิดที่นี่`, 'good'); this.push(); }
  /** ของชิ้นนี้หายไปจากโลกแล้ว */
  gone(o: Obj): void { if (this.flag?.id === o.id) this.flag = null; if (o.t === TOWER) for (const p of this.g.pls.values()) if (p.up === o.id) this.off(p); }
  /** ซอมบี้ทุบ */
  hit(o: Obj, dmg: number): void { const { g } = this, [x, z] = g.w.objCenter(o); g.fx(o.t === SPOT ? 'bashm' : 'bash', x, z); g.zeds.noise(x, z, 9); g.objHp(o, dmg); }
  /** พังลงมา */
  fall(o: Obj): void {
    const { g } = this, [x, z] = g.w.objCenter(o), up = o.t === TOWER ? [...g.pls.values()].filter(p => p.up === o.id) : [], flag = this.flag?.id === o.id; g.fx('break', x, z); g.delObj(o.id, true);
    if (o.t === TOWER) { g.say('หอคอยถล่มลงมาแล้ว!', 'bad'); g.noise(x, z, 24); for (const p of up) if (p.conn && !p.dead) g.hurt(p, rnd(14, 24), 'fall', 'ตกจากหอคอย', x, z); } else if (flag && this.on) this.end(false); else if (flag) g.big('ธงฐานถูกทำลาย', 'ปักธงใหม่เพื่อตั้งฐานอีกครั้ง', 'bad');
  }
  climb(p: Pl, o: Obj, t: number): void {
    const { g } = this, here = (): Pl[] => [...g.live, ...g.folk.around.map(f => f.p)].filter(q => q.up === o.id && q !== p); if (here().length >= 2) { g.tell(p, 'บนหอคอยเต็มแล้ว ขึ้นได้ 2 คน', 'warn'); return; } if (p.s.w.some(q => q.k === WK.frac && q.p > 1 && !q.q)) { g.tell(p, 'กระดูกหักอยู่ ปีนไม่ไหว', 'warn'); return; }
    letGo(g, p); g.job(p, 'ปีนขึ้นหอคอย', t / (1 + g.lv(p, 'fit') * .05), ACT.climb, () => {
      if (!g.w.objs.has(o.id) || here().length >= 2) return; const [x, z] = g.w.objCenter(o); if (p.cont) { g.to(p, { k: 'cont', c: p.cont, n: '', cap: 0, items: null }); p.cont = ''; } p.up = o.id; p.x = x + (here().some(q => q.x < x) ? .45 : -.45); p.z = z; g.to(p, { k: 'tp', x: p.x, z: p.z, up: o.id }); g.fx('land', x, z, { r: 16 }); g.tell(p, 'หันแล้วยิงข้ามรั้วได้เลย กด “ลงจากหอคอย” เพื่อลง', 'info');
    });
  }
  /** ลงมายืนข้างหอ */
  off(p: Pl): void {
    const { g } = this, o = g.w.objs.get(p.up), c = o ? g.w.objCenter(o) : [p.x, p.z]; p.up = 0; let to = c;
    if (o) for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) { const a = p.a + k * D45, x = c[0] + Math.sin(a) * 1.5, z = c[1] + Math.cos(a) * 1.5, tx = Math.floor(x), tz = Math.floor(z), i = idx(tx, tz); if (inMap(tx, tz) && !g.w.block[i] && g.w.floor[i] !== FL.water && g.w.ray(c[0], c[1], x, z, edgeSolid) < 0) { to = [x, z]; break; } }
    [p.x, p.z] = g.w.move(to[0], to[1], 0, 0, .27); p.budget = 2; g.to(p, { k: 'tp', x: p.x, z: p.z });
  }

  // ───────── สปอตไลต์ ─────────
  lamps(): void { const { g } = this; this.beams = []; for (const [id, s] of g.s.os) if (s.spot?.on) { const o = g.w.objs.get(id); if (o && powered(g.s, o.x, o.z)) this.beams.push({ x: o.x + .5, z: o.z + .5, a: s.spot.a * D45 }); } }
  /** ตรงนี้โดนสปอตไลต์ส่องอยู่ไหม มีผลเฉพาะตอนมืด */
  beam(x: number, z: number): boolean { if (this.g.night < .3) return false; for (const s of this.beams) { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (d < SPOT_R - 1.5 && Math.abs(angDiff(s.a, angTo(dx, dz))) < SPOT_HALF && this.g.w.los(s.x, s.z, x, z)) return true; } return false; }
  /** สปอตไลต์ที่ใช้ไฟจากเครื่องปั่นไฟเครื่องนี้ */
  load(o: Obj): number { return this.g.s.power ? 0 : this.beams.filter(b => (b.x - o.x) ** 2 + (b.z - o.z) ** 2 < 14 * 14).length; }

  // ───────── คืนบุกใหญ่ ─────────
  /** ศูนย์กลางที่ฝูงมุ่งไป: ธง ถ้าไม่มีก็คนที่อยู่ */
  private center(): [number, number] { const { g } = this, p = g.live.find(q => q.down <= 0) ?? g.live[0]; return this.at() ?? (p ? [p.x, p.z] : [g.w.spawn.x, g.w.spawn.z]); }
  private field(): Flow | null { return this.flag ? this.g.zeds.flows.big(this.flag.x + .5, this.flag.z + .5, this.g.time) : null; }
  /** สุ่มช่องกลางแจ้งในทิศนี้ที่เดินไปถึงฐานได้ */
  private tile(c: [number, number], a: number, half: number, f: Flow | null): [number, number] | null { const b = a + rnd(-half, half), d = rnd(42, 58), x = Math.floor(c[0] + Math.sin(b) * d), z = Math.floor(c[1] + Math.cos(b) * d); return !this.g.zeds.open(x, z) || this.g.w.bld[idx(x, z)] || (f && f.at(x, z) === FAR) ? null : [x, z]; }
  private pick(): number { const c = this.center(), f = this.field(), last = this.g.plan.sd, n = DIR_N.map((_, k) => { let q = 0; for (let t = 0; t < 50; t++) if (this.tile(c, k * D45, .35, f)) q++; return k === last ? q * .4 : q; }), m = Math.max(...n), ok = n.flatMap((v, k) => (v >= m * .5 ? [k] : [])); return ok[Math.floor(R() * ok.length)] ?? 0; }
  /** สั่งให้มุ่งหน้าไปที่ฐาน */
  private send(z: Zed): void { if (z.tgt) return; const { g } = this; if (this.flag) { z.gx = this.flag.x + .5; z.gz = this.flag.z + .5; z.ob = this.flag.id; } else { let b: Pl | undefined, bd = 1e9; for (const p of g.live) { const d = Math.hypot(p.x - z.x, p.z - z.z); if (d < bd) { bd = d; b = p; } } if (!b) return; z.gx = b.x + rnd(-3, 3); z.gz = b.z + rnd(-3, 3); z.ob = 0; } z.mem = Math.max(z.mem, 16); }
  /** ทุกครึ่งวินาที */
  update(dt: number): void {
    const { g } = this, P = g.plan, h = g.s.hour, q = g.s.q; this.lamps(); if (P.own) { this.fun(dt); return; }
    if (!P.sw && this.calm) { while (P.siege < h + 14) P.siege += 96; P.warn = 0; this.push(); return; }
    if (!P.sw) {
      if (q.eta && !q.done) { if (h > P.siege - 1) { P.siege += 24; P.warn = 0; this.push(); } return; }
      const w = this.flag ? 'เสริมประตู ซ่อมผนัง เติมน้ำมันเครื่องปั่นไฟ' : 'ปักธงฐานแล้วเสริมกำแพงให้ทัน';
      if (P.warn < 1 && h > P.siege - 13.5) { P.sd = this.pick(); P.warn = 1; g.big('คืนนี้ฝูงใหญ่จะบุก', `มาทางทิศ${DIR_N[P.sd]} ราวสองทุ่มครึ่ง ${w}`, 'bad'); g.dirty = true; }
      if (P.warn < 2 && h > P.siege - 2.4) { P.warn = 2; for (const p of g.live) g.wake(p); g.big('ฝูงใหญ่ใกล้เข้ามาแล้ว', `อีกราวสองชั่วโมงจากทิศ${DIR_N[P.sd]} กลับฐานด่วน`, 'bad'); g.fx('howl', ...this.center(), { r: 400 }); }
      if (h >= P.siege) { P.sb = [...g.pls.values()].map(p => [p.id, p.kills]); this.wave(); } this.push(); return;
    }
    P.sz = P.sz.filter(id => g.zeds.by.has(id)); if (P.sw < WAVES && h >= P.siege + P.sw * GAP) this.wave();
    if ((P.sw >= WAVES && P.sz.length <= Math.max(2, P.sk * .15)) || h >= P.siege + LAST) { this.end(true); return; }
    this.goalT -= dt; if (this.goalT <= 0) { this.goalT = 5; for (const id of P.sz) this.send(g.zeds.by.get(id)!); } this.push();
  }
  private wave(): void {
    const { g } = this, P = g.plan, k = P.sw, c = this.center(), f = this.field(), n = Math.round((10 + 5 * g.live.length + 3 * (P.own ? 0 : P.sn)) * [.6, 1, 1.35][g.opt.diff] * (P.own ? CALL[P.own - 1] : [.7, 1, 1.2][k])); let got = 0, sx = 0, sz = 0; if (P.sd < 0) P.sd = this.pick();
    for (let t = 0, T = n * 40; t < T && got < n; t++) {
      const q = this.tile(c, P.sd * D45, .4 + t / T * 2.7, f); if (!q || g.live.some(p => (p.x - q[0]) ** 2 + (p.z - q[1]) ** 2 < 26 * 26)) continue;
      const z = g.zeds.add(k && got % 12 === 5 ? ZS.brute : k === 2 && got === 3 ? ZS.screamer : g.zeds.pickKind('street'), q[0] + .5, q[1] + .5, { st: ZT.idle, sg: true }); this.send(z); P.sz.push(z.id); got++; sx += q[0]; sz += q[1];
    }
    P.sw++; P.sk = got; this.goalT = 5; const x = got ? sx / got : c[0], z = got ? sz / got : c[1]; if (P.own) g.big(P.own > 1 ? `ระลอกที่ ${k + 1}/${P.own} มาแล้ว` : 'ฝูงมาถึงแล้ว!', `มาจากทิศ${DIR_N[P.sd]} รักษาธงฐานไว้ให้ได้`, 'bad'); else g.big(k ? `ฝูงที่ ${k + 1} มาแล้ว` : 'ฝูงใหญ่มาถึงแล้ว!', [`มาจากทิศ${DIR_N[P.sd]} ${this.flag ? 'รักษาธงฐานไว้ให้ได้' : 'ยื้อให้ถึงเช้า'}`, 'มีตัวใหญ่ปนมาด้วย รีบซ่อมกำแพงระหว่างรอ', 'ฝูงสุดท้ายของคืนนี้ เอาให้อยู่!'][k], 'bad');
    g.all({ k: 'ping', id: 0, x: +x.toFixed(1), z: +z.toFixed(1), t: 10 }); g.fx('horde', x, z, { r: 400 }); g.dirty = true;
  }
  private end(won: boolean): void {
    const { g } = this, P = g.plan; for (const id of P.sz) { const z = g.zeds.by.get(id); if (z) { z.sg = false; z.ob = 0; if (!won) g.zeds.horde.add(id); } } const was = new Map(P.sb), top = [...g.pls.values()].map(p => ({ p, n: p.kills - (was.get(p.id) ?? p.kills) })).sort((a, b) => b.n - a.n)[0];
    if (P.own) { this.fin(won, top); return; }
    P.siege += 24 * (R() < .5 ? 4 : 5); P.sw = P.sk = P.warn = 0; P.sz = []; P.sb = []; P.horde = Math.max(P.horde, g.s.hour + 20); g.dirty = true;
    if (!won) { g.big('ฐานแตกแล้ว!', 'ธงถูกทำลาย หนีไปตั้งหลัก แล้วปักธงใหม่', 'bad'); this.push(); return; }
    P.sn++; g.big('รอดคืนบุกใหญ่แล้ว!', top && top.n > 0 ? `คนเก่งคืนนี้ ${top.p.name} จัดการไป ${top.n} ตัว` : 'ทุกคนช่วยกันยื้อจนพวกมันถอย', 'good'); for (const p of g.live) { g.xp(p, 'build', 40); p.s.pa = Math.max(0, p.s.pa - 60); p.meKey = ''; } this.reward(); this.push();
  }
  // ───────── ฝูงที่เรียกมาเอง ─────────
  /** ผู้เล่นอยากลองกำแพง: เรียกฝูงมาหาธงฐาน n = 1 เล็ก 2 กลาง 3 ใหญ่ มาตามจำนวนระลอกนั้น */
  call(p: Pl, n: number): void {
    const { g } = this, P = g.plan, F = this.flag, no = (t: string): void => g.tell(p, t, 'warn'); if (!(n >= 1 && n <= 3)) return; if (this.on) { no('มีฝูงบุกอยู่แล้ว'); return; } if (!F) { no('ปักธงฐานก่อน ฝูงจะได้รู้ว่าต้องมาที่ไหน'); return; }
    if (Math.hypot(p.x - F.x, p.z - F.z) > BASE_R) { no('ต้องอยู่ในเขตฐานถึงจะเรียกฝูงได้'); return; } if (g.s.q.eta) { no('รอเฮลิคอปเตอร์อยู่ เรียกฝูงเพิ่มไม่ได้'); return; } if (!this.calm && Math.abs(P.siege - g.s.hour) < 3) { no('คืนบุกใหญ่ใกล้มาถึงแล้ว เก็บแรงไว้ก่อน'); return; }
    P.own = n; P.sd = this.pick(); P.sw = P.sk = 0; P.sz = []; P.sb = [...g.pls.values()].map(q => [q.id, q.kills]); this.ownT = WAIT; this.ownE = LONG; for (const q of g.live) g.wake(q);
    g.big(`${p.name} เรียกฝูงมาแล้ว`, `จะมาจากทิศ${DIR_N[P.sd]} ในอีก ${WAIT} วินาที`, 'bad'); g.fx('howl', F.x + .5, F.z + .5, { r: 400 }); g.dirty = true; this.push();
  }
  /** ทุกครึ่งวินาทีระหว่างฝูงที่เรียกมา นับเป็นวินาทีจริง ความยาววันจึงไม่มีผล */
  private fun(dt: number): void {
    const { g } = this, P = g.plan, N = P.own!; P.sz = P.sz.filter(id => g.zeds.by.has(id)); if (!this.ownE) { this.ownE = LONG; this.ownT = 10; } this.ownE -= dt; this.ownT -= dt;
    if (P.sw < N && (this.ownT <= 0 || (P.sw > 0 && P.sz.length <= 1 && this.ownT > 8))) { if (P.sw && this.ownT > 8) this.ownT = 8; else { this.wave(); this.ownT = REST; } }
    if ((P.sw >= N && P.sz.length <= Math.max(1, P.sk * .1)) || this.ownE <= 0) { this.end(true); return; } this.goalT -= dt; if (this.goalT <= 0) { this.goalT = 5; for (const id of P.sz) this.send(g.zeds.by.get(id)!); } this.push();
  }
  private fin(won: boolean, top?: { p: Pl; n: number }): void {
    const { g } = this, P = g.plan, n = P.own!; if (!g.opt.zed) g.zeds.thin(1e4); P.own = undefined; P.sw = P.sk = 0; P.sz = []; P.sb = []; P.sd = -1; this.ownE = 0; g.dirty = true;
    if (won) { g.big('เอาอยู่!', top && top.n > 0 ? `คนเก่งรอบนี้ ${top.p.name} จัดการไป ${top.n} ตัว` : 'ฝูงที่เรียกมาถอยไปหมดแล้ว', 'good'); for (const p of g.live) { g.xp(p, 'build', 10 * n); p.s.pa = Math.max(0, p.s.pa - 40); p.meKey = ''; } } else g.big('ฐานแตกแล้ว!', 'ธงถูกทำลาย ปักธงใหม่แล้วลองอีกครั้งได้', 'bad'); this.push();
  }
  /** กติกาเปลี่ยน was = เดิมมีคืนบุกใหญ่ ปิดกลางคืนบุกก็ให้ฝูงถอย เปิดใหม่ก็ให้เวลาเตรียมตัวเกินหนึ่งวัน */
  shift(was: boolean): void {
    const { g } = this, P = g.plan, on = !this.calm; if (on === was) return; if (on) { let at = 20.5; while (at < g.s.hour + 26) at += 24; P.siege = at; P.warn = 0; P.sd = P.own ? P.sd : -1; }
    else if (P.sw && !P.own) { for (const id of P.sz) { const z = g.zeds.by.get(id); if (z) { z.sg = false; z.ob = 0; z.gx = z.wx; z.gz = z.wz; } } P.sw = P.sk = P.warn = 0; P.sz = []; P.sb = []; g.say('ฝูงใหญ่ถอยไปแล้ว', 'good'); } g.dirty = true; this.push();
  }
  /** ลังรางวัลข้างฐาน */
  private reward(): void {
    const { g } = this, c = this.center(); for (let t = 0; t < 160; t++) {
      const a = rnd(0, 6.28), d = rnd(3, 4.5 + t * .1), x = Math.floor(c[0] + Math.sin(a) * d), z = Math.floor(c[1] + Math.cos(a) * d), i = idx(x, z); if (!g.zeds.open(x, z) || g.w.at[i] || g.w.bld[i]) continue;
      const o = g.addObj(OT('pcrate'), x, z, 0, 777 & 255), r = new Rng(hash(o.id * 31 ^ g.seed)); g.conts.set('o' + o.id, [...g.roll('guns', r), ...g.roll('med', r), ...g.roll('hardware', r), g.item('plank', 6), g.item('nails', 40), g.item('scrap', 5), ...(r.chance(.4) ? [g.item('serum')] : [])]);
      g.all({ k: 'ping', id: 0, x: x + .5, z: z + .5, t: 9 }); g.fx('smoke', x + .5, z + .5, { r: 400 }); g.say('ทหารทิ้งลังรางวัลไว้ข้างฐาน มีควันแดงบอกตำแหน่ง', 'good'); return;
    }
  }
}
export const objHpOf = (g: Game, o: Obj): number => g.s.os.get(o.id)?.hp ?? OBJS[o.t].hp ?? 0;
