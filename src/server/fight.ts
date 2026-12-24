/** การต่อสู้ แผล ล้ม และตาย */
import { headshot, kickOf, spreadOf } from '../shared/aim';
import { BONES, WK, armBad, bleeding } from '../shared/body';
import type { Blow } from '../shared/combat';
import { ACT, E, PLAYER_R, angDiff, angTo, clamp, isWin } from '../shared/const';
import { count, take } from '../shared/inv';
import { T, def, hasTool, type Gun, type Item, type Melee } from '../shared/items';
import { FIRE_GROW, PF, type C2S } from '../shared/net';
import { PROFS } from '../shared/recipes';
import { BAND0 } from '../shared/gang';
import { NPC0 } from '../shared/story';
import { edgeOpaque, edgeReach } from '../shared/world';
import { BEAST, ZS, ZT, isGhost } from '../shared/zombies';
import { letGo } from './body';
import { grit, oneIn } from './perks';
import { can, mul } from '../shared/perks';
import type { Game } from './game';
import type { Pl, Zed } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), FIST = def(T('fist')).melee!;
const gauss = (): number => (R() + R() + R() - 1.5) * .82;
const num = (v: unknown, d: number): number => { const n = Number(v); return Number.isFinite(n) ? n : d; };
/** ส่วนของร่างกายที่โดนบ่อยตามชนิดการโจมตี */
const HIT: Record<string, [number, number][]> = {
  zed: [[0, 8], [1, 22], [2, 22], [3, 22], [4, 10], [5, 8], [6, 8]], legs: [[5, 45], [6, 45], [4, 10]], brute: [[1, 40], [2, 20], [3, 20], [0, 8], [5, 6], [6, 6]], ghost: [[0, 25], [1, 55], [2, 10], [3, 10]], pret: [[0, 15], [1, 45], [2, 20], [3, 20]], fall: [[2, 25], [3, 25], [5, 25], [6, 25]], burn: [[1, 30], [2, 20], [3, 20], [5, 15], [6, 15]], glass: [[4, 100]], veh: [[1, 40], [5, 30], [6, 30]],
  gun: [[1, 34], [2, 14], [3, 14], [5, 17], [6, 17], [4, 4]], blade: [[2, 26], [3, 26], [1, 26], [4, 10], [5, 6], [6, 6]], club: [[1, 30], [2, 24], [3, 24], [5, 10], [6, 10], [0, 2]],
};
const pick = (t: [number, number][]): number => { let s = t.reduce((a, b) => a + b[1], 0) * R(); for (const [k, w] of t) if ((s -= w) < 0) return k; return t[0][0]; };
export function wound(p: Pl, part: number, k: number): void { const o = p.s.w.find(w => w.p === part && w.k === k); if (o) { o.h = Math.max(0, o.h - .6); o.q = 0; o.c = 0; o.d = 0; o.s = 0; } else if (p.s.w.length < 9) p.s.w.push({ p: part, k, q: 0, c: 0, h: 0, i: 0 }); }
const armor = (p: Pl, part: number): { def: number; bite: number } => { const u = part === 0 ? p.eq.head : part <= 3 ? p.eq.body : 0, i = u ? p.inv.find(q => q.u === u) : undefined; return (i && def(i.t).armor) || { def: 0, bite: 0 }; };

/** สุ่มชนิดแผลจากการโจมตีแต่ละแบบ (0 = แค่ช้ำ) */
function injury(src: string, dmg: number): number {
  const r = R(); switch (src) {
    case 'gun': return r < .26 ? WK.deep : r < .74 ? WK.cut : WK.scratch; case 'blade': return r < .22 ? WK.scratch : r < .74 ? WK.cut : r < .86 ? WK.deep : 0; case 'club': return r < .1 ? WK.frac : r < .3 ? WK.scratch : 0;
    case 'zed': case 'legs': return r < .58 ? WK.scratch : r < .79 ? WK.cut : r < .85 ? WK.deep : WK.bite; case 'brute': return r < .34 ? 0 : r < .56 ? WK.frac : r < .8 ? WK.cut : r < .9 ? WK.deep : WK.bite;
    case 'pret': return r < .4 ? 0 : r < .62 ? WK.frac : WK.cut; case 'ghost': return r < .3 ? WK.scratch : 0; case 'burn': return r < .35 ? WK.burn : 0; case 'glass': return r < .5 ? WK.scratch : r < .86 ? WK.cut : WK.deep;
    case 'veh': return dmg > 14 ? (r < .45 ? WK.frac : r < .7 ? WK.deep : WK.cut) : dmg > 6 ? (r < .16 ? WK.frac : r < .6 ? WK.cut : 0) : 0; case 'fall': return r < .5 ? WK.frac : r < .8 ? WK.cut : 0;
  } return 0;
}
export function hurt(g: Game, p: Pl, dmg: number, src: string, why: string, x: number, z: number): void {
  if (p.id >= BAND0) { g.gang.hurt(p, dmg, why, x, z); return; }
  if (p.id >= NPC0) { g.folk.hurt(p, dmg, why, x, z); return; }
  if (g.play.spared(p, src, why, x, z)) return;
  if (g.combat.missed(p, src)) return; dmg *= mul(p, 'tough', .8);
  if (p.dead || p.down > 0 || p.saved || g.time < p.prot || g.s.q.done) return; let part = pick(HIT[src] ?? HIT.zed); const A = armor(p, part), s = p.s, zed = src === 'zed' || src === 'legs' || src === 'brute'; if (p.sleep) g.wake(p); g.stop(p); letGo(g, p, 'hurt'); s.hp = Math.max(0, s.hp - dmg * (1 - A.def)); s.pa = Math.min(100, s.pa + 10); p.gunS.t = 0; p.meKey = '';
  let k = injury(src, dmg); if (k && R() < A.bite * (zed || src === 'glass' ? 1 : .5)) { k = 0; g.fx('armor', p.x, p.z, { p: p.id }); }
  if (k === WK.frac) { if (part === 0 || part === 4) part = [2, 3, 5, 6][Math.floor(R() * 4)]; g.tell(p, `${BONES[part]}หัก! ต้องดามด้วยเฝือกไม้`, 'bad'); g.fx('snap', p.x, p.z, { p: p.id }); }
  if (k) {
    wound(p, part, k); if (k === WK.deep) g.tell(p, 'แผลลึกมาก เลือดทะลัก พันแผลก่อนแล้วต้องเย็บ', 'bad');
    if (zed && g.opt.infect && !p.infected && k !== WK.frac) { let c = [0, .02, .06, [.22, .42, .65][g.opt.diff], 0, 0, .08][k]; if (count(p.inv, 'takrut')) c *= .5; if (p.buff.luck > g.hour) c *= .6; if (R() < c) p.infected = true; else if (k === WK.bite && count(p.inv, 'takrut')) g.tell(p, 'ตะกรุดร้อนวาบที่หน้าอก…', 'good'); } if (k === WK.bite) g.tell(p, 'โดนกัด! รีบล้างแผลและพันแผล', 'bad');
  }
  g.combat.jolt(p);
  g.book.hurt(p, dmg * (1 - A.def), k === WK.bite);
  g.fx('hurt', p.x, p.z, { p: p.id, a: +angTo(x - p.x, z - p.z).toFixed(2), b: Math.round(dmg) }); if (s.hp <= 0 && !grit(g, p)) down(g, p, why);
}
/** พยุงคนที่ล้มให้ลุกขึ้น */
export function rise(g: Game, q: Pl, by: Pl, hp: number): void { if (q.down <= 0 || q.dead) return; q.down = 0; q.s.bl = Math.max(q.s.bl, 52); q.s.bt = clamp(q.s.bt, 35.4, 39); q.s.hp = hp; if (can(by, 'brace')) { q.s.hp = Math.max(hp, 65); q.s.st = 100; } if (bleeding(q.s)) g.tell(q, 'เลือดยังไหลอยู่ รีบพันแผลก่อนจะล้มอีก', 'bad'); q.prot = g.time + 3; q.meKey = ''; g.book.add(by, 'rev'); g.xp(by, 'aid', 40); g.say(`${by.name} ช่วย ${q.name} ลุกขึ้นได้แล้ว`, 'good'); g.fx('heal', q.x, q.z, { p: q.id }); }
export function down(g: Game, p: Pl, why: string): void {
  if (p.dead || p.down > 0) return; p.downBy = why; g.stop(p); g.wake(p); letGo(g, p, 'down'); if (p.veh) g.exitVeh(p); if (p.up) g.base.off(p); p.light = false; if (!g.live.some(q => q !== p && q.down <= 0) && !g.folk.helper(p)) { die(g, p, why); return; }
  p.s.hp = 1; p.down = 60; p.meKey = ''; p.cont = ''; g.say(`${p.name} ล้มลงแล้ว! รีบไปช่วย`, 'bad'); g.all({ k: 'ping', id: p.id, x: p.x, z: p.z, t: 8 }); g.fx('down', p.x, p.z, { p: p.id });
  g.book.add(p, 'down');
}
export function die(g: Game, p: Pl, why: string): void {
  if (p.dead) return; if (p.up) g.base.off(p); p.dead = true; p.down = 0; p.downBy = why; g.stop(p); g.wake(p); letGo(g, p, 'die'); if (p.veh) g.exitVeh(p); const id = g.zeds.newId(), rise = g.opt.zed > 0 && (p.infected || /กัด|ติดเชื้อ/.test(why) || R() < .5);
  const c = { id, x: +p.x.toFixed(2), z: +p.z.toFixed(2), a: p.a, kind: 0, seed: p.id, t: Math.round(g.time * 1000), h: +g.hour.toFixed(2), p: { name: p.name, prof: p.prof, look: p.look }, ...(rise ? { rise: g.time + 45 } : {}) }; g.corpses.set(id, c); if (g.opt.keep) g.conts.set('c' + id, []); else { g.conts.set('c' + id, p.inv); p.inv = []; p.eq = { main: 0, head: 0, body: 0, bag: 0 }; } p.cont = ''; p.light = false; p.infected = false;
  const { rise: _, ...pub } = c as typeof c & { rise?: number }; void _; g.all({ k: 'co+', c: pub }); g.all({ k: 'p', p: g.pub(p) }); g.say(`${p.name} เสียชีวิต: ${why}`, 'bad'); g.to(p, { k: 'dead', why, day: g.day, kills: p.kills }); g.fx('death', p.x, p.z, { p: p.id }); g.dirty = true;
  g.book.add(p, 'death');
}

/** แนวกระสุน/แนวเหวี่ยงที่กำแพงกันได้ */
const REACH = edgeReach;
const BULLET = (k: number, s: number): boolean => edgeOpaque(k, s) || k === E.blockwall;
/** ระยะถึงขอบแรกที่ขวาง */
export function wallAt(g: Game, x0: number, z0: number, x1: number, z1: number, test: (k: number, s: number, e: number) => boolean): number { const e = g.w.ray(x0, z0, x1, z1, test), len = Math.hypot(x1 - x0, z1 - z0); if (e < 0) return len; const [mx, mz] = g.w.edgeMid(e), t = e & 1 ? (mx - x0) / (x1 - x0 || 1e-6) : (mz - z0) / (z1 - z0 || 1e-6); return clamp(t, 0, 1) * len; }

export function fight(g: Game, p: Pl, m: C2S): void {
  if (p.dead || p.down > 0 || p.sleep || g.s.q.done) return; const it = p.inv.find(i => i.u === p.eq.main), d = it ? def(it.t) : undefined, a = num(m.a, p.a); let k = m.k; if (k === 'atk' && d?.gun) k = 'shoot'; if (k === 'atk' && d?.throws && d.id !== 'stone') k = 'throw';
  if (g.gear?.fight(p, m, it)) return;
  if (k === 'reload') { if (it && d?.gun && g.time >= p.cool) reload(g, p, it, d.gun); return; } if (g.time < p.cool || p.veh && p.seat === 0) return; g.stop(p); letGo(g, p, 'fight'); if (!p.veh) p.a = a; const ab = armBad(p.s);
  if (p.up && k !== 'throw' && k !== 'shoot') { p.cool = g.time + .8; g.tell(p, 'อยู่บนหอคอย ตีไม่ถึง ใช้ปืนหรือขว้างของแทน', 'warn'); return; }
  if (k === 'throw') { toss(g, p, m); return; } if (k === 'shoot') { if (it && d?.gun) shoot(g, p, it, d.gun, a); return; } if (p.veh) return; const fit = g.lv(p, 'fit'), ml = g.lv(p, 'melee'), boxer = PROFS[p.prof].id === 'boxer';
  if (k === 'shove') g.after(.2, () => { if (g.gang.shoved(p, boxer ? 14 : 2)) g.to(p, { k: 'mk', b: 1 }); });
  if (k === 'shove') g.after(.15, () => g.play.kick(p, true));
  if (k === 'shove') {
    p.cool = g.time + .62; const weak = p.s.st < 6; p.s.st = Math.max(0, p.s.st - 6 * (1 - fit * .04)); g.animate(p, boxer ? ACT.muay : ACT.shove, .55); g.after(.2, () => { if (p.dead || p.down > 0) return; let n = 0; for (const z of near(g, p, 1.35, .95)) { if (n++ >= (boxer ? 4 : 3)) break; g.zeds.damage(z, boxer ? 14 : 2, p, { kd: ((weak ? .1 : .3) + fit * .03 + (boxer ? .35 : 0)) * (1 - ab * .7), push: weak || ab > .4 ? 2 : 4.2, ax: z.x - p.x, az: z.z - p.z }); g.fx('thud', z.x, z.z); } if (n) { g.xp(p, 'melee', 1); g.to(p, { k: 'mk', b: 1 }); } g.zeds.noise(p.x, p.z, 5); }); return;
  }
  if (g.combat.heavy(p, m, it)) return;
  const M: Melee = d?.melee ?? FIST, tired = p.s.st < M.stam, t = M.time * (tired ? 1.35 : 1) * (1 + ab * .7) / (1 + ml * .025) / g.combat.pace(p), low = near(g, p, 1.05, .9)[0], stomp = low && low.st === ZT.down && !near(g, p, M.range, .8).some(z => z.st !== ZT.down);
  p.cool = g.time + t * .93; p.s.st = Math.max(0, p.s.st - M.stam * (1 - fit * .04)); g.animate(p, stomp ? ACT.stomp : M === FIST ? ACT.punch : M.kind === 'stab' ? ACT.stab : M.two ? ACT.swing2 : ACT.swing, t); g.fx('swing', p.x, p.z, { p: p.id, b: M.two ? 1 : 0, r: 24 }); g.after(t * .42, () => strike(g, p, M, stomp ? undefined : it, tired, stomp));
  g.combat.duck(p, near(g, p, M.range, .8)[0]);
}
/** ซอมบี้ในระยะเอื้อม เรียงจากใกล้ไปไกล */
function near(g: Game, p: Pl, range: number, half: number): Zed[] {
  const out: [number, Zed][] = []; for (const z of g.zeds.list) { const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz), rr = z.kind === ZS.brute ? .45 : z.kind === ZS.pret ? .5 : .28; if (d > range + rr || (d > .45 && Math.abs(angDiff(p.a, angTo(dx, dz))) > half) || g.w.ray(p.x, p.z, z.x, z.z, REACH) >= 0) continue; out.push([d + (z.st === ZT.down ? 1 : 0), z]); } return out.sort((a, b) => a[0] - b[0]).map(q => q[1]);
}
/** H = ตีหนัก (ดู combat.ts) */
export function strike(g: Game, p: Pl, M: Melee, it: Item | undefined, tired: boolean, stomp?: boolean, H?: Blow): void {
  if (p.dead || p.down > 0) return; const ml = g.lv(p, 'melee'), ab = 1 - armBad(p.s) * (stomp ? 0 : .6), boxer = PROFS[p.prof].id === 'boxer', most = M.multi + (ml >= 5 ? 1 : 0) + (can(p, 'wide') ? 1 : 0), end = can(p, 'finish'), hits = near(g, p, M.range, clamp(M.arc * .66, .45, 1.1)).slice(0, most); g.zeds.noise(p.x, p.z, 6); let best = 0;
  for (const [n, z] of hits.entries()) {
    const back = z.tgt === 0 && (p.fl & PF.sneak) > 0, crit = back || R() < M.crit + ml * .012, dmg = (stomp ? 30 : M.dmg) * rnd(.85, 1.15) * (1 + ml * .06) * (M === FIST && boxer ? 1.9 : boxer ? 1.15 : 1) * (tired ? .6 : 1) * (crit ? 2.2 : 1) * (z.st === ZT.down ? 1.6 : 1) * (p.buff.drunk > g.hour ? 1.1 : 1) * (n ? .65 : 1) * ab * (p.s.bt < 35.9 ? .88 : 1) * (H?.dmg ?? 1) * (back ? mul(p, 'stab', 2) : 1);
    const dead = g.zeds.damage(z, end && z.st === ZT.down && z.kind !== ZS.brute && !isGhost(z.kind) ? Math.max(dmg, z.hp * 3) : dmg, p, { kd: M.kd * (1 + ml * .04) * (crit ? 1.5 : 1) + (H?.kd ?? 0), push: (M.kind === 'stab' ? 1.2 : 2.6) * (H?.push ?? 1), ax: z.x - p.x, az: z.z - p.z, st: ((M === FIST ? .45 : M.kind === 'blunt' ? .72 : .6) + (M.two ? .1 : 0) + ml * .02) * (tired ? .6 : 1) * (n ? .6 : 1) + (crit ? .3 : 0) + (H?.st ?? 0) }); g.fx(z.kind === ZS.pret ? 'ghosthit' : M.kind === 'blunt' || stomp ? 'hitb' : 'hitc', z.x, z.z, { a: +angTo(z.x - p.x, z.z - p.z).toFixed(2) }); g.xp(p, 'melee', dead ? 9 : 2); if (back) g.xp(p, 'sneak', 8); best = Math.max(best, dead ? 2 : crit ? 3 : 1);
  }
  if (!hits.length) for (const b of g.beasts.list) if (!b.dead && ['hen', 'rooster', 'duck'].includes(BEAST[b.k]) && Math.hypot(b.x - p.x, b.z - p.z) < M.range + .25 && Math.abs(angDiff(p.a, angTo(b.x - p.x, b.z - p.z))) < .8) { g.beasts.hurt(b, M.dmg, p); best = 1; break; }
  if (!hits.length) g.shop.struck(p, M);
  if (H) M = { ...M, dmg: M.dmg * H.dmg * (M === FIST && boxer ? 1.65 : 1), kd: M.kd + H.kd };
  g.play.struck(p, M, (1 + ml * .06) * (M === FIST && boxer ? 1.9 : boxer ? 1.15 : 1) * (tired ? .6 : 1) * ab);
  best = Math.max(best, g.gang.struck(p, M, (1 + ml * .06) * (M === FIST && boxer ? 1.9 : boxer ? 1.15 : 1) * (tired ? .6 : 1) * ab, M.crit + ml * .012, hits.length, most)); if (best === 2) g.combat.heat(p);
  if (best && H) g.fx('heavy', p.x + Math.sin(p.a) * .9, p.z + Math.cos(p.a) * .9, { a: +p.a.toFixed(2), p: p.id, r: 30 });
  if (best) { g.to(p, { k: 'mk', b: best }); if (it && def(it.t).melee?.cond && R() < (.6 - ml * .035 + (H?.wear ?? 0)) * mul(p, 'care', .5)) { it.c = (it.c ?? 1) - 1; p.dInv = true; if (it.c <= 0) { p.inv.splice(p.inv.indexOf(it), 1); p.eq.main = 0; p.dPub = true; g.tell(p, `${def(it.t).n}พังแล้ว!`, 'bad'); g.fx('snap', p.x, p.z); } } }
}
function reload(g: Game, p: Pl, it: Item, G: Gun): void {
  if (it.j) { clear(g, p, it); return; } const need = G.mag - (it.c ?? 0), have = count(p.inv, G.ammo); if (need <= 0) return; if (!have) { g.tell(p, `ไม่มี${def(T(G.ammo)).n}`, 'warn'); return; } const t = G.reload * (1 - g.lv(p, 'guns') * .045) * (1 + armBad(p.s)) * (p.s.pa > 70 ? 1.2 : 1) * mul(p, 'load', .67); p.cool = g.time + t; g.animate(p, ACT.reload, t); g.fx('reload', p.x, p.z, { p: p.id, r: 14 }); g.to(p, { k: 'act', n: 'บรรจุกระสุน', d: t });
  g.after(t, () => { if (p.dead || p.eq.main !== it.u || !p.inv.includes(it)) return; const n = Math.min(G.mag - (it.c ?? 0), count(p.inv, G.ammo)); if (n > 0 && take(p.inv, G.ammo, n)) { it.c = (it.c ?? 0) + n; p.dInv = true; g.to(p, { k: 'act0', ok: true }); } });
}
/** กระชากลำเลื่อนเคลียร์กระสุนที่ขัดลำ */
function clear(g: Game, p: Pl, it: Item): void { const t = 1.15 * (1 - g.lv(p, 'guns') * .05) * (1 + armBad(p.s) * .6) * mul(p, 'load', .67); p.cool = g.time + t; g.animate(p, ACT.reload, t); g.fx('rack', p.x, p.z, { p: p.id, r: 16 }); g.to(p, { k: 'act', n: 'เคลียร์กระสุนขัดลำ', d: t }); g.after(t, () => { if (p.dead || !p.inv.includes(it)) return; delete it.j; p.dInv = true; g.to(p, { k: 'act0', ok: true }); g.xp(p, 'guns', 2); }); }
function shoot(g: Game, p: Pl, it: Item, G: Gun, a: number): void {
  if (it.j) { g.fx('click', p.x, p.z, { p: p.id, r: 10 }); clear(g, p, it); return; } if ((it.c ?? 0) <= 0) { p.cool = g.time + .35; g.fx('click', p.x, p.z, { p: p.id, r: 10 }); reload(g, p, it, G); return; } const lv = g.lv(p, 'guns'), w = g.w; if (!can(p, 'save') || !oneIn(5)) it.c = (it.c ?? 1) - 1; p.dInv = true; p.cool = g.time + G.time * .92; g.animate(p, ACT.shoot, .22); const sling = T('slingshot') === it.t, T0 = sling || !!G.bow, aim = (p.fl & PF.aim) > 0, lines: number[] = [], spread = spreadOf(G.spread, p.gunS, aim, lv, p.s, !!p.veh, p.buff.drunk > g.hour) * mul(p, 'calm', .75), heads = new Set<Zed>();
  if (!T0) { it.d = Math.min(1, +((it.d ?? 0) + (G.pellets ? .012 : .007) * (p.s.wt > 60 ? 1.6 : 1)).toFixed(3)); if (it.c! > 0 && R() < .002 + Math.max(0, it.d - .35) * .11) { it.j = 1; g.after(.12, () => { g.fx('jam', p.x, p.z, { p: p.id, r: 12 }); g.tell(p, 'ปืนขัดลำ! กดยิงหรือบรรจุเพื่อกระชากลำเลื่อน', 'bad'); }); } } let mark = 0; const hit = new Map<Zed, number>();
  const far = G.range * (p.up ? 1.2 : 1), test = p.up ? g.w.high : BULLET; // ยิงจากหอคอยได้ไกลขึ้นและข้ามรั้วได้
  for (let n = 0; n < (G.pellets ?? 1); n++) {
    const b = a + gauss() * spread, dx = Math.sin(b), dz = Math.cos(b), x1 = p.x + dx * far, z1 = p.z + dz * far; let max = wallAt(g, p.x, p.z, x1, z1, test), left = 1 + (G.pierce ?? 0) + (!T0 && can(p, 'pierce') ? 1 : 0); const c: [number, Zed][] = [];
    for (const z of g.zeds.list) { const ex = z.x - p.x, ez = z.z - p.z, f = ex * dx + ez * dz; if (f < .2 || f > max) continue; const s = Math.abs(ex * dz - ez * dx); if (s < (z.kind === ZS.brute ? .52 : z.st === ZT.down || z.kind === ZS.crawler ? .3 : .36)) c.push([f, z]); } c.sort((q, r) => q[0] - r[0]);
    for (const [f, z] of c) { hit.set(z, (hit.get(z) ?? 0) + G.dmg * rnd(.85, 1.15) * (1 + lv * .05) * (f > G.range * .6 ? 1 - (f / G.range - .6) : 1) * (z.st !== ZT.down && R() < headshot(lv, p.gunS, aim, f / G.range) * mul(p, 'head', 1.5) / (G.pellets ? 3 : 1) ? (heads.add(z), 3) : 1)); if (--left <= 0) { max = f; break; } }
    const e = w.ray(p.x, p.z, p.x + dx * max, p.z + dz * max, (k, s) => (isWin(k) || k === E.glass) && !(s & 3) && !edgeOpaque(k, s)); if (e >= 0 && !p.up) g.breakEdge(e); lines.push(+(p.x + dx * max).toFixed(1), +(p.z + dz * max).toFixed(1));
  }
  for (const [z, dmg] of hit) { const dead = g.zeds.damage(z, dmg, p, { kd: sling ? .1 : G.pellets ? .7 : .35, push: G.pellets ? 4.5 : 2, ax: z.x - p.x, az: z.z - p.z, how: 'gun' }); g.fx(z.kind === ZS.pret ? 'ghosthit' : 'hitg', z.x, z.z, { a: +a.toFixed(2) }); g.xp(p, 'guns', dead ? 12 : 4); mark = Math.max(mark, dead ? 2 : heads.has(z) ? 3 : 1); }
  mark = Math.max(mark, g.gang.shot(p, lines, G.dmg * (1 + lv * .05), G.range, sling, hit.size > 0));
  g.shop.shot(p, lines);
  g.play.shot(p, lines, G.dmg * (1 + lv * .05));
  p.gunS.kick = Math.min(1.6, p.gunS.kick + (T0 ? .1 : kickOf(G.two) * (1 + armBad(p.s)))); p.gunS.t *= .55;
  g.book.shot(p, hit.size, heads.size); if (G.bow) g.gear?.shot(p, it, lines, hit.size);
  if (mark) g.to(p, { k: 'mk', b: mark }); g.fx('shot', p.x, p.z, { a: +a.toFixed(2), i: it.t, p: p.id, l: lines, r: Math.max(30, G.noise * 1.3) }); g.noise(p.x, p.z, G.noise * mul(p, 'muffle', .67)); if (mark === 2) g.combat.heat(p); if (it.c === 0 && G.mag > 1) g.tell(p, 'กระสุนหมดแม็ก', 'warn');
}
/** โยนของ */
function toss(g: Game, p: Pl, m: C2S): void {
  const it = p.inv.find(i => i.u === (Number(m.u) || p.eq.main)), d = it && def(it.t); if (!it || !d?.throws) return; const flame = d.throws !== 'stone'; if (flame) { const l = hasTool(p.inv, 'fire'); if (!l) { g.tell(p, 'ต้องมีไฟแช็ก', 'warn'); return; } l.c = (l.c ?? 1) - 1; }
  let tx = num(m.x, p.x), tz = num(m.z, p.z); const dist = Math.hypot(tx - p.x, tz - p.z) || .01, max = Math.min(dist, p.up ? 19 : 15, wallAt(g, p.x, p.z, tx, tz, p.up ? g.w.high : edgeOpaque) - (dist > .5 ? .3 : 0)); tx = p.x + (tx - p.x) / dist * Math.max(.4, max); tz = p.z + (tz - p.z) / dist * Math.max(.4, max);
  if (--it.n <= 0) p.inv.splice(p.inv.indexOf(it), 1); p.dInv = p.dPub = true; p.a = angTo(tx - p.x, tz - p.z); p.cool = g.time + .8; g.animate(p, ACT.throw, .7); const fly = .35 + max * .06, id = d.throws, sx = p.x, sz = p.z; g.after(.3, () => g.fx('throw', sx, sz, { i: it.t, b: +fly.toFixed(2), l: [+tx.toFixed(1), +tz.toFixed(1)] }));
  g.after(.3 + fly, () => {
    if (g.gear?.landed(p, id, tx, tz)) return;
    if (id === 'fire') g.book.flame(p, tx, tz);
    if (id === 'fire') g.shop.flame(p, tx, tz);
    if (id === 'fire') { g.play.lit(p, tx, tz); g.turf.flame(p, tx, tz); }
    if (id === 'fire') { g.fire(tx, tz, 2.4, 13); g.fx('molotov', tx, tz); g.noise(tx, tz, 16); for (const z of [...g.zeds.list]) if (Math.hypot(z.x - tx, z.z - tz) < 2.4 && !isGhost(z.kind)) { z.fire = 5; g.zeds.damage(z, 20, p); } }
    else if (id === 'noise') for (let i = 0; i < 9; i++) g.after(i * .3 + R() * .1, () => { g.fx('bang', tx, tz, { r: 70 }); if (i % 3 === 0) g.noise(tx, tz, 32, 5); });
    else { g.fx('stone', tx, tz); g.noise(tx, tz, 9, 2); const z = g.zeds.list.find(q => Math.hypot(q.x - tx, q.z - tz) < .5); if (z) g.zeds.damage(z, 9, p); }
  });
}

/** กองไฟจากระเบิดขวด */
export function fires(g: Game, dt: number): void {
  if (!g.fires.size) return; const now = g.time * 1000;
  for (const [id, f] of g.fires) {
    if (f.t < now || g.rain > .8 && !g.w.indoor(f.x, f.z) && R() < dt * .4) { g.fires.delete(id); g.all({ k: 'fire-', id }); continue; } if (g.tickN % 6) continue; const rr = f.b ? f.r * Math.min(1, (now - f.b) / FIRE_GROW) : f.r; if (rr < .25) continue;
    for (const z of g.zeds.list) if (!isGhost(z.kind) && (z.x - f.x) ** 2 + (z.z - f.z) ** 2 < rr * rr) z.fire = Math.max(z.fire, 4); for (const p of g.live) if (!p.up && (p.x - f.x) ** 2 + (p.z - f.z) ** 2 < (rr + PLAYER_R * .3) ** 2) hurt(g, p, 3.5, 'burn', 'ไฟคลอก', f.x, f.z); for (const b of g.beasts.list) if (!b.dead && (b.x - f.x) ** 2 + (b.z - f.z) ** 2 < rr * rr) g.beasts.hurt(b, 8, null);
    g.gang.burn(f.x, f.z, rr);
  }
}
