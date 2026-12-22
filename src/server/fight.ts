/** การต่อสู้ แผล ล้ม ตาย และสภาพร่างกาย */
import { ACT, E, PLAYER_R, angDiff, angTo, clamp } from '../shared/const';
import { count, take } from '../shared/inv';
import { T, def, hasTool, type Gun, type Item, type Melee } from '../shared/items';
import { PF, type C2S } from '../shared/net';
import { PROFS } from '../shared/recipes';
import { edgeClimb, edgeOpaque, edgeSolid } from '../shared/world';
import { BEAST, ZS, ZT } from '../shared/zombies';
import type { Game } from './game';
import type { Pl, Zed } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), FIST = def(T('fist')).melee!;
const gauss = (): number => (R() + R() + R() - 1.5) * .82;
const num = (v: unknown, d: number): number => { const n = Number(v); return Number.isFinite(n) ? n : d; };
/** ส่วนของร่างกายที่โดนบ่อยตามชนิดการโจมตี */
const HIT: Record<string, [number, number][]> = {
  zed: [[0, 8], [1, 22], [2, 22], [3, 22], [4, 10], [5, 8], [6, 8]], legs: [[5, 45], [6, 45], [4, 10]], brute: [[1, 50], [2, 20], [3, 20], [0, 10]], ghost: [[0, 25], [1, 55], [2, 10], [3, 10]], burn: [[1, 30], [2, 20], [3, 20], [5, 15], [6, 15]], glass: [[4, 100]], veh: [[1, 40], [5, 30], [6, 30]],
};
const BLEED = [0, .05, .18, .3, .02], PAIN = [0, 7, 17, 26, 18], HEAL = [1, 14, 30, 48, 40];
const pick = (t: [number, number][]): number => { let s = t.reduce((a, b) => a + b[1], 0) * R(); for (const [k, w] of t) if ((s -= w) < 0) return k; return t[0][0]; };
export function wound(p: Pl, part: number, k: number): void { const o = p.s.w.find(w => w.p === part && w.k === k); if (o) { o.h = Math.max(0, o.h - .6); o.q = 0; o.c = 0; } else if (p.s.w.length < 9) p.s.w.push({ p: part, k, q: 0, c: 0, h: 0, i: 0 }); }
const armor = (p: Pl, part: number): { def: number; bite: number } => { const u = part === 0 ? p.eq.head : part <= 3 ? p.eq.body : 0, i = u ? p.inv.find(q => q.u === u) : undefined; return (i && def(i.t).armor) || { def: 0, bite: 0 }; };

export function hurt(g: Game, p: Pl, dmg: number, src: string, why: string, x: number, z: number): void {
  if (p.dead || p.down > 0 || p.saved || g.time < p.prot || g.s.q.done) return; const part = pick(HIT[src] ?? HIT.zed), A = armor(p, part), s = p.s; if (p.sleep) g.wake(p); g.stop(p); s.hp = Math.max(0, s.hp - dmg * (1 - A.def)); s.pa = Math.min(100, s.pa + 10); p.meKey = '';
  if (src === 'zed' || src === 'legs' || src === 'brute') {
    const r = R(); let k = src === 'brute' ? (r < .5 ? 0 : r < .85 ? 2 : 3) : r < .6 ? 1 : r < .84 ? 2 : 3; if (k && R() < A.bite) { k = 0; g.fx('armor', p.x, p.z, { p: p.id }); }
    if (k) { wound(p, part, k); if (g.opt.infect && !p.infected) { let c = [0, .02, .06, [.22, .42, .65][g.opt.diff]][k]; if (count(p.inv, 'takrut')) c *= .5; if (p.buff.luck > g.hour) c *= .6; if (R() < c) p.infected = true; else if (k === 3 && count(p.inv, 'takrut')) g.tell(p, 'ตะกรุดร้อนวาบที่หน้าอก…', 'good'); } if (k === 3) g.tell(p, 'โดนกัด! รีบล้างแผลและพันแผล', 'bad'); }
  } else if (src === 'burn') { if (R() < .35) wound(p, part, 4); } else if (src === 'glass') wound(p, 4, 1); else if (src === 'veh' && dmg > 14) wound(p, part, 2); else if (src === 'ghost' && R() < .3) wound(p, part, 1);
  g.fx('hurt', p.x, p.z, { p: p.id, a: +angTo(x - p.x, z - p.z).toFixed(2), b: Math.round(dmg) }); if (s.hp <= 0) down(g, p, why);
}
export function down(g: Game, p: Pl, why: string): void {
  if (p.dead || p.down > 0) return; p.downBy = why; g.stop(p); g.wake(p); if (p.veh) g.exitVeh(p); p.light = false; if (!g.live.some(q => q !== p && q.down <= 0)) { die(g, p, why); return; }
  p.s.hp = 1; p.down = 60; p.meKey = ''; p.cont = ''; g.say(`${p.name} ล้มลงแล้ว! รีบไปช่วย`, 'bad'); g.all({ k: 'ping', id: p.id, x: p.x, z: p.z, t: 8 }); g.fx('down', p.x, p.z, { p: p.id });
}
export function die(g: Game, p: Pl, why: string): void {
  if (p.dead) return; p.dead = true; p.down = 0; p.downBy = why; g.stop(p); g.wake(p); if (p.veh) g.exitVeh(p); const id = g.zeds.newId(), rise = p.infected || /กัด|ติดเชื้อ/.test(why) || R() < .5;
  const c = { id, x: +p.x.toFixed(2), z: +p.z.toFixed(2), a: p.a, kind: 0, seed: p.id, t: Math.round(g.time * 1000), p: { name: p.name, prof: p.prof, look: p.look }, ...(rise ? { rise: g.time + 45 } : {}) }; g.corpses.set(id, c); g.conts.set('c' + id, p.inv); p.inv = []; p.eq = { main: 0, head: 0, body: 0, bag: 0 }; p.cont = ''; p.light = false; p.infected = false;
  const { rise: _, ...pub } = c as typeof c & { rise?: number }; void _; g.all({ k: 'co+', c: pub }); g.all({ k: 'p', p: g.pub(p) }); g.say(`${p.name} เสียชีวิต: ${why}`, 'bad'); g.to(p, { k: 'dead', why, day: g.day, kills: p.kills }); g.fx('death', p.x, p.z, { p: p.id }); g.dirty = true;
}

/** แนวกระสุน/แนวเหวี่ยงที่กำแพงกันได้ */
const REACH = (k: number, s: number): boolean => edgeSolid(k, s) && !edgeClimb(k, s) && k !== E.rail;
const BULLET = (k: number, s: number): boolean => edgeOpaque(k, s) || k === E.blockwall;
/** ระยะถึงขอบแรกที่ขวาง */
export function wallAt(g: Game, x0: number, z0: number, x1: number, z1: number, test: (k: number, s: number) => boolean): number { const e = g.w.ray(x0, z0, x1, z1, test), len = Math.hypot(x1 - x0, z1 - z0); if (e < 0) return len; const [mx, mz] = g.w.edgeMid(e), t = e & 1 ? (mx - x0) / (x1 - x0 || 1e-6) : (mz - z0) / (z1 - z0 || 1e-6); return clamp(t, 0, 1) * len; }

export function fight(g: Game, p: Pl, m: C2S): void {
  if (p.dead || p.down > 0 || p.sleep || g.s.q.done) return; const it = p.inv.find(i => i.u === p.eq.main), d = it ? def(it.t) : undefined, a = num(m.a, p.a); let k = m.k; if (k === 'atk' && d?.gun) k = 'shoot'; if (k === 'atk' && d?.throws && d.id !== 'stone') k = 'throw';
  if (k === 'reload') { if (it && d?.gun && g.time >= p.cool) reload(g, p, it, d.gun); return; } if (g.time < p.cool || p.veh && p.seat === 0) return; g.stop(p); if (!p.veh) p.a = a;
  if (k === 'throw') { toss(g, p, m); return; } if (k === 'shoot') { if (it && d?.gun) shoot(g, p, it, d.gun, a); return; } if (p.veh) return; const fit = g.lv(p, 'fit'), ml = g.lv(p, 'melee'), boxer = PROFS[p.prof].id === 'boxer';
  if (k === 'shove') {
    p.cool = g.time + .62; const weak = p.s.st < 6; p.s.st = Math.max(0, p.s.st - 6 * (1 - fit * .04)); g.animate(p, boxer ? ACT.muay : ACT.shove, .55); g.after(.2, () => { if (p.dead || p.down > 0) return; let n = 0; for (const z of near(g, p, 1.35, .95)) { if (n++ >= (boxer ? 4 : 3)) break; g.zeds.damage(z, boxer ? 14 : 2, p, { kd: (weak ? .1 : .3) + fit * .03 + (boxer ? .35 : 0), push: weak ? 2 : 4.2, ax: z.x - p.x, az: z.z - p.z }); g.fx('thud', z.x, z.z); } if (n) { g.xp(p, 'melee', 1); g.to(p, { k: 'mk', b: 1 }); } g.zeds.noise(p.x, p.z, 5); }); return;
  }
  const M: Melee = d?.melee ?? FIST, tired = p.s.st < M.stam, t = M.time * (tired ? 1.35 : 1) / (1 + ml * .025), low = near(g, p, 1.05, .9)[0], stomp = low && low.st === ZT.down && !near(g, p, M.range, .8).some(z => z.st !== ZT.down);
  p.cool = g.time + t * .93; p.s.st = Math.max(0, p.s.st - M.stam * (1 - fit * .04)); g.animate(p, stomp ? ACT.stomp : M === FIST ? ACT.punch : M.kind === 'stab' ? ACT.stab : M.two ? ACT.swing2 : ACT.swing, t); g.fx('swing', p.x, p.z, { p: p.id, b: M.two ? 1 : 0, r: 24 }); g.after(t * .42, () => strike(g, p, M, stomp ? undefined : it, tired, stomp));
}
/** ซอมบี้ในระยะเอื้อม เรียงจากใกล้ไปไกล */
function near(g: Game, p: Pl, range: number, half: number): Zed[] {
  const out: [number, Zed][] = []; for (const z of g.zeds.list) { const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz), rr = z.kind === ZS.brute ? .45 : z.kind === ZS.pret ? .5 : .28; if (d > range + rr || (d > .45 && Math.abs(angDiff(p.a, angTo(dx, dz))) > half) || g.w.ray(p.x, p.z, z.x, z.z, REACH) >= 0) continue; out.push([d + (z.st === ZT.down ? 1 : 0), z]); } return out.sort((a, b) => a[0] - b[0]).map(q => q[1]);
}
function strike(g: Game, p: Pl, M: Melee, it: Item | undefined, tired: boolean, stomp?: boolean): void {
  if (p.dead || p.down > 0) return; const ml = g.lv(p, 'melee'), boxer = PROFS[p.prof].id === 'boxer', hits = near(g, p, M.range, clamp(M.arc * .66, .45, 1.1)).slice(0, M.multi + (ml >= 5 ? 1 : 0)); g.zeds.noise(p.x, p.z, 6); let best = 0;
  for (const [n, z] of hits.entries()) {
    const back = z.tgt === 0 && (p.fl & PF.sneak) > 0, crit = back || R() < M.crit + ml * .012, dmg = (stomp ? 30 : M.dmg) * rnd(.85, 1.15) * (1 + ml * .06) * (M === FIST && boxer ? 1.9 : boxer ? 1.15 : 1) * (tired ? .6 : 1) * (crit ? 2.2 : 1) * (z.st === ZT.down ? 1.6 : 1) * (p.buff.drunk > g.hour ? 1.1 : 1) * (n ? .65 : 1);
    const dead = g.zeds.damage(z, dmg, p, { kd: M.kd * (1 + ml * .04) * (crit ? 1.5 : 1), push: M.kind === 'stab' ? 1.2 : 2.6, ax: z.x - p.x, az: z.z - p.z, st: ((M === FIST ? .45 : M.kind === 'blunt' ? .72 : .6) + (M.two ? .1 : 0) + ml * .02) * (tired ? .6 : 1) * (n ? .6 : 1) + (crit ? .3 : 0) }); g.fx(z.kind === ZS.pret ? 'ghosthit' : M.kind === 'blunt' || stomp ? 'hitb' : 'hitc', z.x, z.z, { a: +angTo(z.x - p.x, z.z - p.z).toFixed(2) }); g.xp(p, 'melee', dead ? 9 : 2); if (back) g.xp(p, 'sneak', 8); best = Math.max(best, dead ? 2 : crit ? 3 : 1);
  }
  if (!hits.length) for (const b of g.beasts.list) if (!b.dead && ['hen', 'rooster', 'duck'].includes(BEAST[b.k]) && Math.hypot(b.x - p.x, b.z - p.z) < M.range + .25 && Math.abs(angDiff(p.a, angTo(b.x - p.x, b.z - p.z))) < .8) { g.beasts.hurt(b, M.dmg, p); best = 1; break; }
  if (best) { g.to(p, { k: 'mk', b: best }); if (it && def(it.t).melee?.cond && R() < .6 - ml * .035) { it.c = (it.c ?? 1) - 1; p.dInv = true; if (it.c <= 0) { p.inv.splice(p.inv.indexOf(it), 1); p.eq.main = 0; p.dPub = true; g.tell(p, `${def(it.t).n}พังแล้ว!`, 'bad'); g.fx('snap', p.x, p.z); } } }
}
function reload(g: Game, p: Pl, it: Item, G: Gun): void {
  const need = G.mag - (it.c ?? 0), have = count(p.inv, G.ammo); if (need <= 0) return; if (!have) { g.tell(p, `ไม่มี${def(T(G.ammo)).n}`, 'warn'); return; } const t = G.reload * (1 - g.lv(p, 'guns') * .045); p.cool = g.time + t; g.animate(p, ACT.reload, t); g.fx('reload', p.x, p.z, { p: p.id, r: 14 }); g.to(p, { k: 'act', n: 'บรรจุกระสุน', d: t });
  g.after(t, () => { if (p.dead || p.eq.main !== it.u || !p.inv.includes(it)) return; const n = Math.min(G.mag - (it.c ?? 0), count(p.inv, G.ammo)); if (n > 0 && take(p.inv, G.ammo, n)) { it.c = (it.c ?? 0) + n; p.dInv = true; g.to(p, { k: 'act0', ok: true }); } });
}
function shoot(g: Game, p: Pl, it: Item, G: Gun, a: number): void {
  if ((it.c ?? 0) <= 0) { p.cool = g.time + .35; g.fx('click', p.x, p.z, { p: p.id, r: 10 }); reload(g, p, it, G); return; } const lv = g.lv(p, 'guns'), w = g.w; it.c = (it.c ?? 1) - 1; p.dInv = true; p.cool = g.time + G.time * .92; g.animate(p, ACT.shoot, .22); const T0 = T('slingshot') === it.t, v = p.budget; void v;
  const spread = G.spread * (1 - lv * .06) * (p.fl & PF.aim ? 1 : 1.7) * (1 + p.s.pa / 130) * (p.veh ? 1.6 : 1) * (p.buff.drunk > g.hour ? 1.7 : 1), lines: number[] = []; let mark = 0; const hit = new Map<Zed, number>();
  for (let n = 0; n < (G.pellets ?? 1); n++) {
    const b = a + gauss() * spread, dx = Math.sin(b), dz = Math.cos(b), x1 = p.x + dx * G.range, z1 = p.z + dz * G.range; let max = wallAt(g, p.x, p.z, x1, z1, BULLET), left = 1 + (G.pierce ?? 0); const c: [number, Zed][] = [];
    for (const z of g.zeds.list) { const ex = z.x - p.x, ez = z.z - p.z, f = ex * dx + ez * dz; if (f < .2 || f > max) continue; const s = Math.abs(ex * dz - ez * dx); if (s < (z.kind === ZS.brute ? .52 : z.st === ZT.down || z.kind === ZS.crawler ? .3 : .36)) c.push([f, z]); } c.sort((q, r) => q[0] - r[0]);
    for (const [f, z] of c) { hit.set(z, (hit.get(z) ?? 0) + G.dmg * rnd(.85, 1.15) * (1 + lv * .05) * (f > G.range * .6 ? 1 - (f / G.range - .6) : 1) * (R() < .1 + lv * .02 ? 2.2 : 1)); if (--left <= 0) { max = f; break; } }
    const e = w.ray(p.x, p.z, p.x + dx * max, p.z + dz * max, (k, s) => (k === E.window || k === E.glass) && !(s & 3)); if (e >= 0) g.breakEdge(e); lines.push(+(p.x + dx * max).toFixed(1), +(p.z + dz * max).toFixed(1));
  }
  for (const [z, dmg] of hit) { const dead = g.zeds.damage(z, dmg, p, { kd: T0 ? .1 : G.pellets ? .7 : .35, push: G.pellets ? 4.5 : 2, ax: z.x - p.x, az: z.z - p.z, how: 'gun' }); g.fx(z.kind === ZS.pret ? 'ghosthit' : 'hitg', z.x, z.z, { a: +a.toFixed(2) }); g.xp(p, 'guns', dead ? 12 : 4); mark = Math.max(mark, dead ? 2 : 1); }
  if (mark) g.to(p, { k: 'mk', b: mark }); g.fx('shot', p.x, p.z, { a: +a.toFixed(2), i: it.t, p: p.id, l: lines, r: Math.max(30, G.noise * 1.3) }); g.noise(p.x, p.z, G.noise); if (it.c === 0) g.tell(p, 'กระสุนหมดแม็ก', 'warn');
}
/** โยนของ */
function toss(g: Game, p: Pl, m: C2S): void {
  const it = p.inv.find(i => i.u === (Number(m.u) || p.eq.main)), d = it && def(it.t); if (!it || !d?.throws) return; const flame = d.throws !== 'stone'; if (flame) { const l = hasTool(p.inv, 'fire'); if (!l) { g.tell(p, 'ต้องมีไฟแช็ก', 'warn'); return; } l.c = (l.c ?? 1) - 1; }
  let tx = num(m.x, p.x), tz = num(m.z, p.z); const dist = Math.hypot(tx - p.x, tz - p.z) || .01, max = Math.min(dist, 15, wallAt(g, p.x, p.z, tx, tz, edgeOpaque) - (dist > .5 ? .3 : 0)); tx = p.x + (tx - p.x) / dist * Math.max(.4, max); tz = p.z + (tz - p.z) / dist * Math.max(.4, max);
  if (--it.n <= 0) p.inv.splice(p.inv.indexOf(it), 1); p.dInv = p.dPub = true; p.a = angTo(tx - p.x, tz - p.z); p.cool = g.time + .8; g.animate(p, ACT.throw, .7); const fly = .35 + max * .06, id = d.throws, sx = p.x, sz = p.z; g.after(.3, () => g.fx('throw', sx, sz, { i: it.t, b: +fly.toFixed(2), l: [+tx.toFixed(1), +tz.toFixed(1)] }));
  g.after(.3 + fly, () => {
    if (id === 'fire') { g.fire(tx, tz, 2.4, 13); g.fx('molotov', tx, tz); g.noise(tx, tz, 16); for (const z of [...g.zeds.list]) if (Math.hypot(z.x - tx, z.z - tz) < 2.4 && z.kind < ZS.krasue) { z.fire = 5; g.zeds.damage(z, 20, p); } }
    else if (id === 'noise') for (let i = 0; i < 9; i++) g.after(i * .3 + R() * .1, () => { g.fx('bang', tx, tz, { r: 70 }); if (i % 3 === 0) g.noise(tx, tz, 32, 5); });
    else { g.fx('stone', tx, tz); g.noise(tx, tz, 9, 2); const z = g.zeds.list.find(q => Math.hypot(q.x - tx, q.z - tz) < .5); if (z) g.zeds.damage(z, 9, p); }
  });
}

/** กองไฟจากระเบิดขวด */
export function fires(g: Game, dt: number): void {
  if (!g.fires.size) return; const now = g.time * 1000;
  for (const [id, f] of g.fires) {
    if (f.t < now || g.rain > .8 && !g.w.indoor(f.x, f.z) && R() < dt * .4) { g.fires.delete(id); g.all({ k: 'fire-', id }); continue; } if (g.tickN % 6) continue;
    for (const z of g.zeds.list) if (z.kind < ZS.krasue && (z.x - f.x) ** 2 + (z.z - f.z) ** 2 < f.r * f.r) z.fire = Math.max(z.fire, 4); for (const p of g.live) if ((p.x - f.x) ** 2 + (p.z - f.z) ** 2 < (f.r + PLAYER_R * .3) ** 2) hurt(g, p, 3.5, 'burn', 'ไฟคลอก', f.x, f.z); for (const b of g.beasts.list) if (!b.dead && (b.x - f.x) ** 2 + (b.z - f.z) ** 2 < f.r * f.r) g.beasts.hurt(b, 8, null);
  }
}

/** ความหิว แผล ความกลัว โรค ทุกครึ่งวินาที */
export function survive(g: Game, dt: number): void {
  const hr = g.rate * dt, hour = g.hour;
  for (const p of g.live) {
    const s = p.s; if (p.down > 0) { p.down -= dt; if (p.down <= 0) die(g, p, p.downBy); continue; } if (p.saved) continue; const eff = (p.run ? 1.5 : 1) * (p.sleep ? .45 : 1);
    s.hu = Math.max(0, s.hu - 2.5 * hr * eff); s.th = Math.max(0, s.th - 3.8 * hr * eff); if (!p.sleep) s.re = Math.max(0, s.re - 4.2 * hr * (PROFS[p.prof].id === 'farmer' ? .75 : 1)); let bleed = 0, pain = 0;
    for (const w of s.w) { const o = 1 - w.h; if (!w.q) bleed += BLEED[w.k] * o; pain += PAIN[w.k] * o * (w.q ? .6 : 1) + w.i * 8; w.h += hr / HEAL[w.k] * (w.q ? .6 + .5 * w.q : .3) * (s.hu > 30 ? 1 : .5) * (p.sleep ? 1.6 : 1); w.i = w.c ? Math.max(0, w.i - hr * .12) : Math.min(3, w.i + hr * (w.k === 1 ? .02 : .05)); if (w.i > 2) s.si = Math.min(100, s.si + hr); } if (s.w.some(w => w.h >= 1)) s.w = s.w.filter(w => w.h < 1);
    s.hp -= bleed * dt; if (bleed > .1 && R() < dt * .35) g.fx('drip', p.x, p.z, { r: 30 }); if (bleed < .03 && s.hu > 20 && s.th > 20 && s.si < 55) s.hp = Math.min(100, s.hp + (5 + (s.hu > 70 ? 3 : 0)) * hr * (p.sleep ? 1.8 : 1)); if (s.hu <= 0) s.hp -= 4 * hr; if (s.th <= 0) s.hp -= 8 * hr;
    if (p.infected) { s.si += 2.5 * hr; if (s.si > 30 && !(p.buff.fever > 0)) { p.buff.fever = 1; g.tell(p, 'ตัวร้อนจี๋ แผลที่โดนกัดเริ่มดำ… ต้องหาเซรั่ม', 'bad'); } if (s.si >= 100) { die(g, p, 'ติดเชื้อ'); continue; } } else { s.si = Math.max(0, s.si - 1.5 * hr); if (s.si < 5) p.buff.fever = 0; } if (s.si > 70) s.hp -= (s.si - 70) * .06 * hr;
    let near = 0; for (const z of g.zeds.list) { const d = (z.x - p.x) ** 2 + (z.z - p.z) ** 2; if (d < 49) near += z.tgt === p.id ? 2 : z.kind >= ZS.krasue ? 5 : .5; } const calm = p.buff.merit > hour ? .5 : 1; if (near) s.pa = Math.min(100, s.pa + Math.min(9, near * 1.4) * calm * dt * (1 - Math.min(.6, p.kills * .004))); else if (g.isNight && !p.light && !g.w.indoor(p.x, p.z) && s.pa < 34) s.pa += 1.4 * calm * dt; else s.pa = Math.max(0, s.pa - (g.live.some(q => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 8) ? 6 : 4) * dt);
    s.pn += (Math.min(100, pain * (p.buff.para > hour ? .4 : 1)) - s.pn) * .25; if (s.hp <= 0) down(g, p, bleed > .05 ? 'เสียเลือดมาก' : s.th <= 0 ? 'ขาดน้ำ' : s.hu <= 0 ? 'อดอาหาร' : 'ป่วยหนัก');
  }
  for (const c of g.corpses.values()) if (c.rise && c.rise < g.time) { g.corpses.delete(c.id); g.all({ k: 'co-', id: c.id }); const z = g.zeds.add(0, c.x, c.z, { st: ZT.getup, id: c.id, a: c.a, who: c.p, loot: g.conts.get('c' + c.id) ?? [] }); g.conts.delete('c' + c.id); void z; g.fx('groan', c.x, c.z); if (c.p) g.say(`ศพของ${c.p.name}ลุกขึ้นมาแล้ว!`, 'bad'); }
}
