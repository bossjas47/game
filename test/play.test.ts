/** กิจกรรมกับเพื่อน: กติกาทำร้ายกันเอง ประลอง แข่ง ฟุตบอล เพลง และพลุ */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/server/game';
import { ACT, MAP, angTo } from '../src/shared/const';
import { OT, VEHS } from '../src/shared/defs';
import { count } from '../src/shared/inv';
import { PF, type S2C } from '../src/shared/net';
import { BALL, BALL_K, score, type FunS } from '../src/shared/play';
import type { Pl } from '../src/server/types';
import type { Bot } from './bots';
import { heal, join, kit, open, secs, solo } from './kit';

const view = (b: Bot): FunS => (b.msgs.filter(m => m.k === 'fun').at(-1) as Extract<S2C, { k: 'fun' }>).s, said = (b: Bot, w: string): boolean => b.msgs.some(m => m.k === 'msg' && m.m.includes(w));
function still(g: Game, h = 34): void { g.folk.next = g.plan.horde = g.plan.ghost = g.plan.supply = g.plan.siege = g.plan.heli = g.plan.rainAt = 1e9; g['rainTo'] = g.s.rain = 0; g.s.hour = h; g['hourN'] = Math.floor(h) + 1; g.gang.next = g.gang.raid = g.shop.next = 1e9; }
/** สองคนยืนหันหน้าเข้าหากันกลางที่โล่ง */
function pair(gap = 1): { g: Game; p: Pl; b: Bot; q: Pl; c: Bot; x: number; z: number } { const { g, p, b } = solo(), o = join(g, 'คู่แข่ง', 1), q = o.p; still(g); const [x, z] = open(g, p, 7); for (const [i, e] of [p, q].entries()) { heal(e); e.x = x; e.z = z + i * gap; e.prot = 0; e.inv = []; e.eq = { main: 0, head: 0, body: 0, bag: 0 }; } p.a = 0; q.a = Math.PI; return { g, p, b, q, c: o.b, x, z }; }
const arm = (g: Game, p: Pl, id: string, n = 1): void => { const i = g.item(id, n); p.inv = [i, g.item('lighter'), g.item('ammo9', 50), g.item('shell', 20)]; p.eq.main = i.u; if (id === 'pistol') i.c = 12; if (id === 'shotgun') i.c = 5; };
/** รถเปล่าหนึ่งคันมีคนขับ พุ่งใส่คนที่ยืนอยู่ */
function ram(g: Game, d: Pl, q: Pl, sp = 12): void { const v = [...g.vehs.values()].find(e => VEHS[e.k].id === 'pickup')!; v.hp = VEHS[v.k].hp; v.fuel = 30; v.x = q.x; v.z = q.z - 1.6; v.a = 0; v.seats.fill(0); v.seats[0] = d.id; d.veh = v.id; d.seat = 0; v.fl |= 1; for (let i = 0; i < 3; i++) { v.x = q.x; v.z = q.z - 1.6; v.v = sp; g.tick(); } g.exitVeh(d); }

test('ห้องปกติทำร้ายเพื่อนไม่ได้เลย ทั้งอาวุธ หมัด ปืน ไฟ และรถ แต่ไฟของตัวเองยังลวกตัวเอง', () => {
  const { g, p, b, q } = pair(); assert.equal(g.opt.pvp, false); for (const id of ['machete', 'axe', 'spear', 'pistol', 'shotgun', 'slingshot']) { arm(g, p, id); for (let i = 0; i < 3; i++) { p.cool = 0; p.a = 0; b.cmd({ k: 'atk', a: 0 }); secs(g, 1.2); } } p.eq.main = 0; p.cool = 0; b.cmd({ k: 'atk', a: 0 }); secs(g, 1); p.cool = 0; b.cmd({ k: 'shove', a: 0 }); secs(g, 1); assert.equal(q.s.hp, 100); assert.equal(q.s.w.length, 0);
  q.z = p.z + 6; arm(g, p, 'molotov'); p.cool = 0; b.cmd({ k: 'throw', u: p.inv[0].u, x: q.x, z: q.z }); secs(g, 4); assert.ok(g.fires.size > 0, 'ต้องมีไฟ'); assert.equal(q.s.hp, 100, 'ไฟของเพื่อนต้องไม่ลวก'); p.x = q.x; p.z = q.z; secs(g, 1); assert.ok(p.s.hp < 100, 'ไฟของตัวเองต้องร้อน'); secs(g, 14); heal(p); heal(q); ram(g, p, q); assert.equal(q.s.hp, 100, 'รถของเพื่อนต้องไม่ทำให้เจ็บ'); assert.ok(q.down <= 0 && !q.dead);
});

test('เปิดกติกาทำร้ายกันเองแล้วโดนได้ทุกทาง และปิดกลางเกมมีผลทันที', () => {
  const { g, p, b, q } = pair(); g.opt.pvp = true; const go = (id: string): number => { heal(q); q.prot = 0; q.down = 0; q.x = p.x; q.z = p.z + (id === 'pistol' || id === 'shotgun' ? 4 : 1); if (id) arm(g, p, id); else p.eq.main = 0; let n = 0; for (let i = 0; i < 6; i++) { p.cool = 0; q.prot = 0; const h = q.s.hp; b.cmd({ k: 'atk', a: 0 }); secs(g, 1.1); n = Math.max(n, h - q.s.hp); if (n > 1) break; } return n; };
  for (const id of ['', 'machete', 'pistol', 'shotgun']) { const n = go(id); assert.ok(n > 1 && n < 60, `${id || 'หมัด'} ${n}`); } heal(q); q.prot = 0; q.down = 0; ram(g, p, q); assert.ok(q.s.hp < 100, 'รถชนต้องเจ็บ'); g.opt.pvp = false; heal(q); q.prot = 0; assert.equal(go('machete'), 0);
});

test('ประลอง: ท้า รับ นับถอยหลัง สู้กันได้แค่สองคน จบแล้วไม่มีใครเจ็บหรือตาย ทุกคนเห็นผล', () => {
  const { g, p, b, q, c } = pair(), o = join(g, 'คนดู', 2); o.p.x = p.x + 1; o.p.z = p.z + .5; o.p.prot = 0; heal(o.p); g.message; b.cmd({ k: 'fun', o: 'duel', id: q.id }); secs(g, .3); assert.equal(view(c).d.length, 1); assert.equal(view(c).d[0].st, 0); arm(g, p, 'machete'); b.cmd({ k: 'atk', a: 0 }); secs(g, 1); assert.equal(view(c).d[0].h[1], 100, 'ยังไม่รับคำท้าต้องตีไม่โดน');
  c.cmd({ k: 'fun', o: 'yes', id: p.id }); secs(g, .3); assert.equal(view(b).d[0].st, 1); p.cool = 0; b.cmd({ k: 'atk', a: 0 }); secs(g, 1); assert.deepEqual(view(b).d[0].h, [100, 100], 'ช่วงนับถอยหลังตีไม่โดน'); secs(g, 2.6); assert.equal(view(b).d[0].st, 2); for (let i = 0; i < 60 && g.play.d.length; i++) { p.cool = 0; p.s.st = 100; b.cmd({ k: 'atk', a: 0 }); secs(g, .6); }
  assert.equal(g.play.d.length, 0, 'ต้องจบ'); assert.deepEqual([q.s.hp, q.s.w.length, q.down > 0, q.dead], [100, 0, false, false]); assert.equal(o.p.s.hp, 100); assert.ok(said(o.b, 'ชนะประลอง')); assert.equal(g.play.w.get(p.id), 1); const cond = p.inv[0].c!; assert.ok(cond > 0); p.cool = 0; b.cmd({ k: 'atk', a: 0 }); secs(g, 1); assert.equal(q.s.hp, 100, 'จบแล้วตีกันไม่ได้อีก');
});

test('ประลองหยุดเองเมื่ออีกฝ่ายหลุด เดินห่าง หรือซอมบี้มา และปฏิเสธคำท้าได้', () => {
  const { g, p, b, q, c, x, z } = pair(), start = (): void => { g.play.d = []; q.x = x; q.z = z + 1; b.cmd({ k: 'fun', o: 'duel', id: q.id }); secs(g, .3); c.cmd({ k: 'fun', o: 'yes', id: p.id }); secs(g, 4); assert.equal(g.play.d[0]?.st, 2); }; b.cmd({ k: 'fun', o: 'duel', id: q.id }); secs(g, .3); c.cmd({ k: 'fun', o: 'no', id: p.id }); secs(g, .3); assert.equal(g.play.d.length, 0); assert.ok(said(b, 'ขอผ่านก่อน'));
  start(); q.x += 40; secs(g, .6); assert.equal(g.play.d.length, 0); start(); g.zeds.add(0, x + 2, z + 2, {}); secs(g, .3, true); assert.equal(g.play.d.length, 0); assert.ok(said(c, 'ซอมบี้มา')); start(); b.cmd({ k: 'fun', o: 'give' }); secs(g, .3); assert.equal(g.play.d.length, 0); assert.equal(g.play.w.get(q.id), 1); start(); const conn = q.conn!; g.disconnect(conn); secs(g, .6); assert.equal(g.play.d.length, 0); assert.ok(said(b, 'อีกฝ่ายไม่อยู่แล้ว')); b.cmd({ k: 'fun', o: 'duel', id: 99 }); b.cmd({ k: 'fun', o: 'duel', id: p.id }); b.cmd({ k: 'fun', o: 'x' }); secs(g, .3); assert.equal(g.play.d.length, 0);
});

test('แข่งวิ่ง: คนเข้าร่วมที่จุดเริ่ม นับถอยหลัง เรียงอันดับตามเวลา จำสถิติของเส้นทาง คนหลุดไม่ค้าง', () => {
  const { g, p, b, q, c, x, z } = pair(), o = join(g, 'คนที่สาม', 2); o.p.x = x + 1; o.p.z = z; heal(o.p); const fx = x + 40, run = (e: Pl): void => { e.x = fx; e.z = z; }, back = (): void => { p.x = q.x = x; p.z = q.z = z; if (o.p.conn) { o.p.x = x; o.p.z = z; } };
  b.cmd({ k: 'fun', o: 'race', x: x + 4, z, m: 0, n: 'ใกล้' }); secs(g, .2); assert.equal(g.play.r, null, 'ใกล้เกินไป'); b.cmd({ k: 'fun', o: 'race', x: fx, z, m: 0, n: 'ตลาด<b>' }); secs(g, .3); assert.equal(view(c).r!.n, 'ตลาดb'); assert.ok(said(c, 'ตั้งแข่งวิ่ง')); q.x = x + 60; c.cmd({ k: 'fun', o: 'join' }); secs(g, .2); assert.equal(g.play.r!.ps.length, 1); q.x = x; c.cmd({ k: 'fun', o: 'join' }); o.b.cmd({ k: 'fun', o: 'join' }); secs(g, .2); assert.equal(g.play.r!.ps.length, 3); c.cmd({ k: 'fun', o: 'go' }); secs(g, .2); assert.equal(g.play.r!.st, 0, 'คนตั้งเท่านั้นที่ปล่อยตัว');
  b.cmd({ k: 'fun', o: 'go' }); secs(g, .2); assert.equal(g.play.r!.st, 1); secs(g, 3.6); assert.equal(g.play.r!.st, 2); secs(g, 5); run(q); secs(g, 3); run(p); secs(g, .5); g.disconnect(o.p.conn!); secs(g, .5); const r = view(b).r!; assert.equal(r.st, 3); assert.deepEqual(r.ps.map(e => e.id), [q.id, p.id, o.p.id]); assert.ok(r.ps[0].t < r.ps[1].t && r.ps[2].out); assert.ok(said(b, '1. คู่แข่ง')); assert.equal(g.play.c.length, 1); assert.equal(g.play.c[0].w, 'คู่แข่ง'); const old = g.play.c[0].t;
  secs(g, 21); assert.equal(g.play.r, null); back(); b.cmd({ k: 'fun', o: 'race', x: fx, z, m: 0, n: 'ตลาด' }); secs(g, .2); assert.equal(g.play.r!.best!.t, old); b.cmd({ k: 'fun', o: 'go' }); secs(g, 4); run(p); secs(g, .5); assert.equal(g.play.c.length, 1); assert.ok(g.play.c[0].t < old); assert.equal(g.play.c[0].w, 'ผู้ทดลอง'); const s = JSON.parse(g.save()), h = new Game('BASE', 1, JSON.stringify(s)); assert.deepEqual(h.play.c, g.play.c); assert.deepEqual(JSON.parse(h.save()).play, s.play);
  secs(g, 21); back(); b.cmd({ k: 'fun', o: 'race', x: fx, z, m: 1, n: 'ตลาด' }); secs(g, .2); b.cmd({ k: 'fun', o: 'go' }); secs(g, .2); assert.equal(g.play.r!.st, 0, 'แข่งรถต้องอยู่บนรถ'); b.cmd({ k: 'fun', o: 'quit' }); secs(g, .2); assert.equal(g.play.r, null);
});

test('แข่งรถและแข่งเรือ: ต้องอยู่บนพาหนะให้ถูกชนิด ผู้โดยสารไม่นับแยก เส้นชัยกว้างกว่าวิ่ง', () => {
  for (const k of [1, 2]) { const { g, p, b, q, c, x, z } = pair(), cars = [...g.vehs.values()].slice(0, 2), sit = (e: Pl, i: number): void => { const v = cars[i]; if (k === 2) v.k = VEHS.findIndex(d => d.boat); else v.k = VEHS.findIndex(d => d.id === 'pickup'); v.seats.fill(0); v.seats[0] = e.id; v.x = e.x; v.z = e.z; v.v = 0; e.veh = v.id; e.seat = 0; }; b.cmd({ k: 'fun', o: 'race', x: x + 50, z, m: k, n: 'สะพาน' }); c.cmd({ k: 'fun', o: 'join' }); secs(g, .2); assert.equal(g.play.r!.ps.length, 2); b.cmd({ k: 'fun', o: 'go' }); secs(g, .2); assert.equal(g.play.r!.st, 0); assert.ok(said(b, 'ยังไม่พร้อม')); sit(p, 0); sit(q, 1); b.cmd({ k: 'fun', o: 'go' }); secs(g, 4); assert.equal(g.play.r!.st, 2, 'ต้องปล่อยตัวแล้ว'); for (const [e, t] of [[p, 1], [q, 2]] as [Pl, number][]) { secs(g, t); e.x = x + 44.5; e.z = z; const v = g.vehs.get(e.veh)!; v.x = e.x; v.z = e.z; secs(g, .4); } const r = view(b).r!; assert.equal(r.st, 3); assert.deepEqual(r.ps.map(e => e.id), [p.id, q.id]); assert.equal(g.play.c[0].k, k); }
});

test('ฟุตบอล: เลี้ยงด้วยการเดิน เตะแล้วกลิ้ง เด้งกำแพง นับประตู กลับจุดเขี่ย ไม่หลุดออกนอกเมือง', () => {
  const { g, p, b, x, z, q, c } = pair(); q.x = x + 30; const X = Math.floor(x), Z = Math.floor(z), k = g.addObj(OT('kickoff'), X, Z, 0), n = g.addObj(OT('goal'), X - 1, Z - 6, 0), s = g.addObj(OT('goal'), X - 1, Z + 6, 0); secs(g, .1); const B = g.play.balls[0]; assert.ok(B); assert.deepEqual(B.goals.map(e => e.n).sort(), ['เหนือ', 'ใต้'].sort()); assert.ok(b.snap!.as.some(a => a.id === BALL && a.k === BALL_K), 'ต้องเห็นลูกบอล');
  p.x = B.x; p.z = B.z - .9; p.a = 0; for (let i = 0; i < 30; i++) { p.z += .1; g.tick(); } assert.ok(B.z > Z + 1.4, 'เดินชนแล้วบอลต้องไป'); g.play['reset'](B); p.x = B.x; p.z = B.z - .6; p.a = 0; p.cool = 0; b.cmd({ k: 'op', o: 'beast', id: BALL, op: 'kick' }); for (let i = 0; i < 40 && !B.rest; i++) g.tick(); assert.ok(B.rest, 'เตะตรงต้องเข้าประตูใต้'); assert.equal(B.goals.find(e => e.n === 'เหนือ')!.p, 1); assert.equal(B.goals.find(e => e.n === 'ใต้')!.p, 0); assert.ok(said(b, 'เข้าประตู!')); secs(g, 3); assert.ok(Math.hypot(B.x - k.x - .5, B.z - k.z - .5) < .1, 'กลับจุดเขี่ย'); assert.match(score(view(b).f[0].g), /\d : \d/);
  p.x = x + 9; for (let i = 0; i < 400; i++) { if (i % 20 === 0) { const a = i * 1.7; B.vx = Math.sin(a) * 15; B.vz = Math.cos(a) * 15; } g.tick(); assert.ok(Number.isFinite(B.x) && B.x > 1 && B.z > 1 && B.x < MAP - 1 && B.z < MAP - 1); assert.ok(!g.w.block[Math.floor(B.z) * MAP + Math.floor(B.x)], 'ลูกบอลเข้าไปอยู่ในของทึบ'); } b.cmd({ k: 'op', o: 'obj', id: k.id, op: 'ballzero' }); p.x = k.x + .5; p.z = k.z + 1; b.cmd({ k: 'op', o: 'obj', id: k.id, op: 'ballzero' }); secs(g, .3); assert.ok(B.goals.every(e => e.p === 0)); g.delObj(n.id); g.delObj(s.id); g.delObj(k.id); secs(g, .3); assert.equal(g.play.balls.length, 0); void c;
});

test('สร้างจุดเขี่ย ประตู และลำโพงจากวัสดุได้ ประตูหันข้างก็นับลูก เก็บคืนแล้วบอลหายไปด้วย', () => {
  const { g, p, b, q, x, z } = pair(), X = Math.floor(x), Z = Math.floor(z), make = (id: string, L: [string, number][], bx: number, bz: number, r: number): void => { kit(g, p, ...L); p.x = bx + .5; p.z = bz + 1.7; const n = g.added.size; b.cmd({ k: 'build', id, x: bx, z: bz, r, e: 0 }); secs(g, 9); assert.equal(g.added.size, n + 1, `สร้าง ${id} ไม่สำเร็จ`); }; q.x = x + 40;
  make('kickoff', [['rag', 3], ['tape', 1]], X, Z, 0); make('goal', [['bamboo', 3], ['rope', 1]], X + 6, Z - 1, 1); make('speaker', [['plank', 1], ['elec', 2], ['wire', 1], ['battery', 2]], X - 3, Z, 0); const B = g.play.balls[0], G = [...g.added.values()].find(o => o.t === OT('goal'))!; assert.equal(B.goals.length, 1); const [gx, gz] = g.w.objCenter(G); assert.ok(g.w.objDist(G, gx, gz - 1) <= .001 && g.w.objDist(G, gx - 1, gz) > .3, 'ประตูหันข้างต้องยาวตามแกน z'); p.x = B.x - .8; p.z = B.z; B.z = gz; p.z = gz; p.a = Math.PI / 2; p.cool = 0; b.cmd({ k: 'op', o: 'beast', id: BALL, op: 'kick' }); for (let i = 0; i < 60 && !B.rest; i++) g.tick(); assert.equal(B.goals[0].p, 1); secs(g, .6); assert.equal(score(view(b).f[0].g), 'ยิงเข้า 1 ลูก');
  const k = B.o; p.x = k.x + .5; p.z = k.z + 1; b.cmd({ k: 'op', o: 'obj', id: k.id, op: 'dis' }); secs(g, 5); assert.equal(g.play.balls.length, 0); assert.ok(count(p.inv, 'rag') >= 1);
});

test('ลำโพง: เต้นข้าง ๆ หายเครียดเร็วกว่ายืนฟัง เปิดค้างไว้แล้วบันทึกได้', () => {
  const { g, p, b, q, x, z } = pair(), o = g.addObj(OT('speaker'), Math.floor(x) + 1, Math.floor(z), 0); secs(g, .1); b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'tune:1' }); secs(g, .2); assert.equal(g.s.os.get(o.id)?.tune, 1); p.s.pa = q.s.pa = 95; b.cmd({ k: 'emote', n: ACT.dance }); secs(g, 6); assert.ok(q.s.pa < 95 && q.s.pa - p.s.pa > 18, `เต้นเหลือ ${p.s.pa.toFixed(0)} ยืนฟังเหลือ ${q.s.pa.toFixed(0)}`); const h = new Game('BASE', 1, g.save()); h.play['scan'](); assert.equal(h.play.tunes.size, 1); b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'tune:0' }); secs(g, .2); assert.equal(g.s.os.get(o.id)?.tune, undefined); assert.equal(g.play.tunes.size, 0);
});

test('พลุ: จุดกลางแจ้งต้องมีไฟแช็ก ทุกคนในเมืองเห็น ซอมบี้ไกล ๆ หันมา', () => {
  const { g, p, b, q, c, x, z } = pair(); kit(g, p, ['firework', 2]); b.cmd({ k: 'use', u: p.inv[0].u }); secs(g, 2); assert.equal(count(p.inv, 'firework'), 2); assert.ok(said(b, 'ไฟแช็ก')); kit(g, p, ['firework', 2], ['lighter', 1]); q.x = 30; q.z = 30; const Z = g.zeds.add(0, x + 45, z, {}), d0 = Math.hypot(Z.x - x, Z.z - z); b.cmd({ k: 'use', u: p.inv[0].u }); secs(g, 9, true); assert.equal(count(p.inv, 'firework'), 1); assert.equal(c.msgs.filter(m => m.k === 'fx' && m.t === 'fwork').length, 5, 'คนไกล ๆ ต้องเห็นครบห้าลูก'); assert.ok(Math.hypot(Z.x - x, Z.z - z) < d0 - 1, 'ซอมบี้ต้องเดินเข้ามาหา');
});

test('เซฟเก่าไม่มีกิจกรรมก็เปิดได้ ข้อมูลเพี้ยนไม่ทำให้ห้องพัง', () => {
  const { g } = solo(), a = JSON.parse(g.save()); delete a.play; const h = new Game('BASE', 1, JSON.stringify(a)); assert.equal(h.seed, g.seed); assert.deepEqual(h.play.c, []); for (const bad of [7, 'x', { c: 5, w: [[1]] }, { c: [{ n: 1 }, null], w: 'q' }]) { const e = new Game('BASE', 1, JSON.stringify({ ...a, play: bad })); assert.equal(e.seed, g.seed); assert.deepEqual(e.play.c, []); secs(e, .3); } assert.ok(PF.run === 4); void angTo;
});
