/** สมุดสถิติ: ตัวนับขยับจากการเล่นจริง ปิดยอดเช้าละครั้ง ฉายาครบคนไม่ซ้ำ และเซฟเก่าเล่นต่อได้ */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/server/game';
import type { Conn, Pl } from '../src/server/types';
import { GROUP, REC_KEYS, STATS, STAT_KEYS, TITLES, far, hours, mins, pack, pickTitles, show, titleOf, whyOf, type Count, type Day, type MornS, type Stat } from '../src/shared/book';
import { E, ES } from '../src/shared/const';
import { OBJS } from '../src/shared/defs';
import { ITEMS, T, def } from '../src/shared/items';
import { encodeMove, type S2C } from '../src/shared/net';
import { Rng } from '../src/shared/rng';
import { edgeKey } from '../src/shared/world';
import { ZS } from '../src/shared/zombies';
import { Bot } from './bots';
import { fort, heal, join, kit, open, secs, solo } from './kit';

type Morn = Extract<S2C, { k: 'morn' }>;
/** สรุปเช้าที่ได้รับ ไม่นับใบเก่าที่ส่งให้ตอนเข้าเมือง */
const morns = (b: Bot): MornS[] => b.msgs.filter((m): m is Morn => m.k === 'morn' && !m.old).map(m => m.m);
const clear = (g: Game): void => { g.zeds.list.length = 0; g.zeds.by.clear(); };
/** กลับเข้าเมืองที่โหลดมาด้วยตัวเดิม */
function back(g: Game, tok: string): { b: Bot; c: Conn } { let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot('กลับมา', 0, d => g.message(c, d)); g.connect(c); b.join({ token: tok }); g.tick(); return { b, c }; }
const calm = (g: Game): void => { g.plan.siege = g.plan.horde = g.plan.ghost = g.plan.supply = 1e9; };

test('ฆ่าซอมบี้แยกตามวิธี รวมแล้วเท่ากับจำนวนที่โชว์ใต้ชื่อเสมอ', () => {
  const { g, p, b } = solo(2); calm(g); open(g, p, 6); p.prot = 1e9; const C = (): Count => g.book.of(p), foe = (d: number, kind = 0): void => { clear(g); g.zeds.add(kind, p.x, p.z + d, { hp: 1 }); };
  const tryIt = (k: Stat, set: () => void, cmd: () => void): void => { for (let i = 0; i < 12 && !C()[k]; i++) { set(); p.cool = 0; p.s.st = 100; cmd(); secs(g, 1.1, true); } assert.ok(C()[k], `ตัวนับ ${k} ไม่ขยับ`); }, atk = (): void => b.cmd({ k: 'atk', a: 0 });
  const gun = p.inv.find(i => i.t === T('pistol'))!, hold = (id: string): void => { const i = g.item(id); p.inv.push(i); p.eq.main = i.u; }; p.eq.main = gun.u;
  tryIt('gun', () => { foe(3); gun.c = 9; gun.d = 0; gun.j = undefined; }, () => b.cmd({ k: 'shoot', a: 0 })); assert.ok(C().shot! >= 1 && C().hit! >= 1 && C().shot! >= C().hit!);
  hold(ITEMS.find(i => i.melee && i.cat === 'weapon' && !['fist', 'pan', 'pestle', 'knife', 'cleaver'].includes(i.id))!.id); tryIt('melee', () => foe(1), atk); assert.equal(C().kit, undefined); hold('pan'); tryIt('kit', () => foe(1), atk); p.eq.main = 0; tryIt('fist', () => foe(1), atk);
  tryIt('stomp', () => { foe(.7); const z = g.zeds.list[0]; z.st = 5; z.t = 9; }, atk); assert.ok(!C().boss); tryIt('boss', () => { foe(1, ZS.crawler); }, atk);
  tryIt('throw', () => { foe(5); kit(g, p, ['stone', 5]); p.eq.main = p.inv[0].u; }, () => b.cmd({ k: 'throw', u: p.inv[0].u, x: p.x, z: p.z + 5 }));
  // ไฟเผาจนตาย ไม่เข้าจำนวนของใคร แต่คนขว้างได้ชื่อว่าเป็นเจ้าของไฟ
  const k0 = p.kills; tryIt('fire', () => { foe(5); g.zeds.list[0].hp = 60; kit(g, p, ['molotov', 2], ['lighter', 1]); }, () => { b.cmd({ k: 'throw', u: p.inv[0].u, x: p.x, z: p.z + 5 }); secs(g, 6, true); }); assert.equal(p.kills, k0);
  // กับดักของใครของคนนั้น
  const [x, z] = open(g, p, 6); kit(g, p, ['bamboo', 9], ['rope', 5], ['knife', 1]); b.cmd({ k: 'build', id: 'spikes', x: x + 2, z, r: 0, e: 0 }); secs(g, 12); assert.equal(C().build, 1, 'วางหนามไม่สำเร็จ'); clear(g); g.traps(g.zeds.add(0, x + 2.5, z + .5, { hp: 1 }), .6); assert.equal(g.zeds.list.length, 0); assert.equal(C().trap, 1); g.zeds.kill(g.zeds.add(0, x + 5.5, z + .5), null, ''); assert.equal(C().trap, 1, 'ตายที่อื่นไม่ใช่กับดักของเรา');
  // กระสือนับรวมกับที่ฆ่า เหมือนที่เกมนับ
  clear(g); g.zeds.kill(g.zeds.add(ZS.krasue, p.x + 3, p.z), p, ''); assert.equal(C().ghost, 1); const c = C(), by: Stat[] = ['melee', 'gun', 'sling', 'fist', 'stomp', 'push', 'car', 'toss', 'dogk', 'ghost']; assert.equal(c.kill, p.kills); assert.equal(by.reduce((a, k) => a + (c[k] ?? 0), 0), p.kills); assert.deepEqual(pack(g.book.of(p, true)), pack(c));
});

test('ค้นของ กินดื่ม เดิน ล้ม ช่วยเพื่อน ตาย และทำแผล นับจากคำสั่งจริง', () => {
  const { g, p, b } = solo(); calm(g); const { p: q, b: c } = join(g, 'เพื่อน'); const C = (): Count => g.book.of(p), D = (): Count => g.book.of(q); p.prot = 1e9;
  // หยิบของจากตู้นับ เก็บเข้าไปแล้วหยิบคืนไม่นับ
  let got = 0; for (const o of [...g.w.objs.values()]) { if (OBJS[o.t].cont !== 'fridge' && OBJS[o.t].cont !== 'kitchen') continue; const [x, z] = g.w.objCenter(o); p.inv = []; for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { p.x = x + dx; p.z = z + dz; if (g.w.reachObj(o, p.x, p.z)) break; } b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'cont' }); secs(g, 1.6); if (!p.cont || !g.conts.get(p.cont)?.length) continue; b.cmd({ k: 'takeall' }); secs(g, .2); got = C().loot ?? 0; if (got) break; }
  assert.ok(got > 0, 'หาตู้ที่มีของไม่เจอ'); b.cmd({ k: 'put', u: p.inv[0].u }); secs(g, .2); assert.ok(g.conts.get(p.cont)!.length); b.cmd({ k: 'takeall' }); secs(g, .2); assert.equal(g.conts.get(p.cont)!.length, 0); assert.equal(C().loot, got, 'ของที่ตัวเองเอาไปใส่ไม่ใช่ของที่ค้นเจอ');
  const food = ITEMS.find(i => i.cat === 'food' && i.eat && !i.raw && !i.eat.sick)!; for (const [id, k] of [[food.id, 'eat'], ['soda', 'drink'], ['water', 'drink'], ['liquor', 'booze'], ['inhaler', 'sniff'], ['energy', 'pep']] as [string, Stat][]) { heal(p); p.s.hu = p.s.th = 30; kit(g, p, [id, 1]); const i = p.inv[0]; if (def(i.t).id === 'water') { i.c = 5; i.f = 0; } const n = C()[k] ?? 0; b.cmd({ k: 'use', u: i.u }); secs(g, 6); assert.equal(C()[k], n + 1, `${id} ไม่เข้าตัวนับ ${k}`); } assert.equal(C().drink, 3, 'น้ำอัดลม น้ำเปล่า และเครื่องดื่มชูกำลัง');
  // เดินจริง 6 เมตร
  const [x, z] = open(g, p, 6), w0 = C().walk ?? 0; secs(g, .2); b.x = p.x; b.z = p.z; b.w = g.w; const goal = p.z + 6; for (let i = 0; i < 80 && b.z < goal; i++) { b.z += .1; b.send(encodeMove(b.x, b.z, 0, 0)); g.tick(); } assert.ok(Math.abs((C().walk ?? 0) - w0 - 6) < 1, `เดิน 6 เมตร นับได้ ${((C().walk ?? 0) - w0).toFixed(1)}`);
  // เพื่อนล้ม พยุง ทำแผลให้ แล้วตายจริง
  p.x = x + .5; p.z = z + .5; q.x = p.x + .8; q.z = p.z; q.prot = 0; secs(g, .1); q.prot = 0; q.s.hp = 9; g.hurt(q, 60, 'zed', 'ทดสอบ', q.x + 1, q.z); assert.ok(q.down > 0); assert.equal(D().down, 1); assert.ok(D().dmg! > 1); assert.equal(D().death, undefined); b.cmd({ k: 'op', o: 'pl', id: q.id, op: 'revive' }); b.cmd({ k: 'revive', id: q.id }); secs(g, 9); assert.equal(q.down, 0, 'พยุงไม่สำเร็จ'); assert.equal(C().rev, 1);
  heal(q); q.s.pn = 60; kit(g, p, ['para', 3], ['water', 1]); p.inv[1].c = 5; b.cmd({ k: 'heal', to: q.id }); secs(g, 4); assert.equal(C().heal, 1, 'ให้ยาเพื่อนไม่สำเร็จ'); p.s.pn = 60; b.cmd({ k: 'heal' }); secs(g, 4); assert.equal(C().heal, 1, 'รักษาตัวเองไม่นับ');
  q.prot = 0; g.hurt(q, 999, 'fall', 'ทดสอบ', q.x, q.z); q.down = .01; secs(g, 1); assert.ok(q.dead); assert.equal(D().death, 1); assert.ok(D().life! > 0); c.cmd({ k: 'respawn', prof: 0 }); secs(g, 1); assert.ok(!q.dead); assert.equal(D().death, 1); assert.equal(D().down, 2);
  // พังหน้าต่าง ตอกไม้ พูดคุย และไม่นับคนในเรื่อง
  const e = edgeKey(Math.floor(p.x) + 1, Math.floor(p.z), false); g.setEdge(e, E.window, 0); g.setEdge(e, E.window, ES.broken, p.id); assert.equal(C().smash, 1); g.setEdge(e, E.window, ES.broken | 1 << ES.plankShift, p.id); assert.equal(C().plank, 1); g.setEdge(e, E.window, ES.broken, p.id); assert.equal(C().plank, 1); assert.equal(C().smash, 1); b.cmd({ k: 'chat', m: 'สวัสดี' }); secs(g, .6); assert.equal(C().chat, 1); g.book.add({ id: 100 } as Pl, 'kill'); assert.equal(g.book.state().all.length, 2);
});

test('ปิดยอดเช้าละครั้งเดียว แม้หลับข้ามคืน บันทึก และโหลดกลับ', () => {
  const { g, p, b } = solo(); calm(g); const { p: q, b: c } = join(g, 'เพื่อน'); fort(g, [p, q]); const live = (s: number): void => { for (let i = 0; i < s; i++) { heal(p); heal(q); secs(g, 1); } }; g.book.add(p, 'loot', 40); g.s.hour = 29.95; live(10); assert.ok(g.hour > 30); assert.equal(morns(b).length, 1); assert.equal(morns(c).length, 1); const m = morns(b)[0]; assert.equal(m.d, 1); assert.deepEqual(m.ps.map(o => o.id), [p.id, q.id]); assert.equal(new Set(m.ps.map(o => o.t)).size, 2); assert.equal(g.book.of(p).loot, undefined, 'วันใหม่เริ่มนับจากศูนย์'); assert.ok(g.book.of(p).on! < .2); assert.equal(g.book.of(p, true).loot, 40); live(6); assert.equal(morns(b).length, 1);
  // ทั้งห้องหลับ เวลาเดินเร็ว ข้ามหกโมงเช้าไปแล้วก็ยังครั้งเดียว
  g.book.add(p, 'loot', 40); g.s.hour = 47; for (let i = 0; i < 40 && g.hour < 57; i++) { heal(p); heal(q); p.s.re = q.s.re = 10; p.sleep = q.sleep = true; secs(g, 1); } assert.ok(g.hour > 55, `หลับแล้วเวลาไม่ข้าม ${g.hour}`); p.sleep = q.sleep = false; assert.equal(morns(b).length, 2); assert.equal(morns(b)[1].d, 2); assert.ok(g.book.state().old![1].ps.every(o => !m.ps.some(k => k.id === o.id && k.t === o.t)), 'ฉายาไม่ซ้ำกับเมื่อวาน');
  // บันทึกหลังเช้าแล้วโหลด: ไม่ปิดยอดซ้ำ ฉายาเดิมยังอยู่
  g.book.add(p, 'fish', 3); const h = new Game('BASE', 1, g.save()); calm(h); assert.deepEqual(JSON.parse(JSON.stringify(h.book.state())), JSON.parse(JSON.stringify(g.book.state()))); const r = back(h, p.token); secs(h, 5); assert.equal(morns(r.b).length, 0); const old = r.b.msgs.find((o): o is Morn => o.k === 'morn')!; assert.equal(old.old, 1); assert.deepEqual(old.m, morns(b)[1]);
  // บันทึกก่อนหกโมงนิดเดียว โหลดแล้วเช้ามาครั้งเดียว และยอดของเมื่อวานยังครบ
  h.s.hour = 77.98; const s = h.save(), i = new Game('BASE', 1, s); calm(i); const u = back(i, p.token); for (let n = 0; n < 8; n++) { for (const o of i.pls.values()) heal(o); secs(i, 1); } assert.equal(morns(u.b).length, 1); assert.equal(morns(u.b)[0].d, 3); assert.equal(titleOf(morns(u.b)[0].ps[0].t), TITLES.find(t => t.id === 'fish')!.n); assert.deepEqual(morns(u.b)[0].ps.map(o => o.id), [p.id, q.id], 'เพื่อนอยู่เมื่อวานช่วงหนึ่ง ได้ฉายาด้วย');
  // วันถัดไปเพื่อนไม่ได้เข้ามา ไม่มีชื่อ และเก็บไว้ไม่เกินสิบเช้า
  for (let d = 0; d < 11; d++) { i.book.add([...i.pls.values()][0], 'loot', 5); i.s.hour = 101.98 + d * 24; for (const o of i.pls.values()) heal(o); secs(i, 2.5); } const L = morns(u.b); assert.equal(L.length, 12); assert.ok(L.slice(1).every(o => o.ps.length === 1 && o.ps[0].id === p.id)); assert.equal(i.book.state().old!.length, 10); for (let n = 1; n < L.length; n++) assert.notEqual(L[n].ps[0].t, L[n - 1].ps[0].t);
});

test('เช้าที่ฝูงใหญ่ยังไม่ถอยหรือ ฮ. กำลังมา รอจนจบก่อน วันที่ว่างเปล่าผ่านไปเงียบ ๆ', () => {
  const { g, p, b } = solo(); calm(g); fort(g, [p]); const to = (h: number, s = 2.5): void => { g.s.hour = h; heal(p); secs(g, s); }; g.book.add(p, 'kill', 3); g.plan.sw = 1; g.plan.sz = []; Object.defineProperty(g.base, 'on', { get: () => g.plan.sw > 0, configurable: true }); const sw = Object.getOwnPropertyDescriptor(g.plan, 'sw')!; Object.defineProperty(g.plan, 'sw', { get: () => 1, set: () => { /* ฝูงยังอยู่ */ }, configurable: true, enumerable: true }); to(30.5); assert.equal(morns(b).length, 0); Object.defineProperty(g.plan, 'sw', { ...sw, value: 0 }); g.plan.sn++; secs(g, 1.2); assert.equal(morns(b).length, 1); assert.equal(morns(b)[0].sg, 1, 'ผ่านคืนบุกใหญ่'); assert.equal(morns(b)[0].d, 1);
  g.book.add(p, 'kill', 3); g.s.q.eta = 60; to(54.5); assert.equal(morns(b).length, 1); g.s.q.eta = 0; secs(g, 1.2); assert.equal(morns(b).length, 2); assert.equal(morns(b)[1].sg, undefined); to(78.5); assert.equal(morns(b).length, 2, 'ไม่มีอะไรเกิดขึ้น ไม่ต้องสรุป'); g.book.add(p, 'kill', 3); to(102.5); assert.equal(morns(b).length, 3); assert.equal(morns(b)[2].d, 4);
});

test('ฉายาครบทุกคน ไม่ซ้ำกัน ไม่ซ้ำเมื่อวาน และได้ผลเดิมทุกครั้งที่ตัวเลขเดิม', () => {
  const r = new Rng(5), fine = STAT_KEYS.filter(k => k !== 'on'), seen = new Map<number, number>(); let same = 0;
  for (let room = 0; room < 60; room++) {
    const n = 1 + room % 7, was = new Map<number, number[]>(); for (let d = 0; d < 12; d++) {
      const day: Day[] = Array.from({ length: n }, (_, i): Day => { const c: Count = { on: r.range(.2, 24), walk: r.range(0, 4000) }; for (let k = 0; k < (d % 4) * 6; k++) { const s = r.pick(fine); c[s] = STATS[s][1] === 'm' ? r.range(0, 5000) : STATS[s][1] === 's' ? r.range(0, 900) : STATS[s][1] === 'h' ? r.range(0, 24) : r.int(0, 40); } return { id: i + 1, c, was: was.get(i + 1) ?? [] }; });
      const T = pickTitles(day, room * 100 + d); assert.equal(T.size, n); assert.equal(new Set(T.values()).size, n, 'ฉายาซ้ำกันในเช้าเดียว'); assert.deepEqual([...pickTitles([...day].reverse(), room * 100 + d)].sort(), [...T].sort());
      for (const { id, c } of day) { const t = T.get(id)!, X = TITLES[t], v = X.v(c); assert.ok(X.s(c) >= 1, `${X.n} ให้คนที่ไม่เข้าเกณฑ์`); if (was.get(id)?.[0] === t) same++; seen.set(t, (seen.get(t) ?? 0) + 1); assert.ok(!/undefined|NaN|null/.test(whyOf(t, v)), whyOf(t, v)); was.set(id, [t, ...(was.get(id) ?? [])].slice(0, 3)); }
    }
  }
  assert.equal(same, 0, 'ได้ฉายาเดิมสองเช้าติด'); console.log(`ฉายาที่ออกในการสุ่ม ${seen.size}/${TITLES.length}`); assert.ok(seen.size > TITLES.length * .75);
  // คนเดียวทั้งห้องที่ทำแต่เรื่องเดิมทุกวัน กับวันที่เจ็ดคนไม่ได้ทำอะไรเลย
  let last: number[] = []; for (let d = 0; d < 6; d++) { const t = pickTitles([{ id: 1, c: { on: 20, kill: 30, melee: 30 }, was: last }], d).get(1)!; assert.notEqual(t, last[0]); last = [t, ...last].slice(0, 3); } const idle = new Map<number, number[]>(); for (let d = 0; d < 6; d++) { const T = pickTitles([1, 2, 3, 4, 5, 6, 7].map(id => ({ id, c: { on: 2 + id }, was: idle.get(id) ?? [] })), d); assert.equal(new Set(T.values()).size, 7); for (const [id, t] of T) { assert.notEqual(t, idle.get(id)?.[0]); idle.set(id, [t, ...(idle.get(id) ?? [])].slice(0, 3)); } }
  // คนที่มากที่สุดได้ฉายาประจำเรื่องนั้น
  const top = pickTitles([{ id: 1, c: { on: 9, kill: 40, melee: 9 } }, { id: 2, c: { on: 9, kill: 20, death: 3 } }, { id: 3, c: { on: 9, loot: 90, kill: 13 } }, { id: 4, c: { on: 9, talk: 900 } }], 3), name = (id: number): string => TITLES[top.get(id)!].id.replace(/\d$/, ''); assert.deepEqual([1, 2, 3, 4].map(name), ['kill', 'death', 'loot', 'talk']);
});

test('ข้อความฉายาสั้นพอดีจอมือถือ ไม่ซ้ำ และตัวเลขอ่านเป็นภาษาคน', () => {
  assert.ok(TITLES.filter(t => !t.f).length >= 30); assert.ok(TITLES.filter(t => t.f).length > 7); assert.equal(new Set(TITLES.map(t => t.n)).size, TITLES.length); assert.equal(new Set(TITLES.map(t => t.id)).size, TITLES.length); const wide = (s: string): number => s.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length;
  for (const t of TITLES) { assert.ok(wide(t.n) <= 24, `${t.n} ยาวไป`); for (const v of [1, 7, 48, 999, 12345]) { const w = t.w(v, v); assert.ok(wide(w) <= 46, `${w} ยาวไป (${wide(w)})`); assert.ok(!/undefined|NaN|[a-zA-Z]/.test(w), w); } } assert.equal(titleOf(9999), ''); assert.equal(whyOf(9999, []), '');
  assert.deepEqual([far(840), far(12345), hours(.4), hours(1), hours(7.5), hours(24), hours(49.6), mins(45), mins(610), show('kill', 1234), show('sleep', 8)], ['840 เมตร', '12.3 กม.', '24 นาที', '1 ชั่วโมง', '7 ชั่วโมงครึ่ง', '1 วัน', '2 วัน 1 ชั่วโมงครึ่ง', '45 วินาที', '10 นาที', '1,234', '8 ชั่วโมง']);
});

test('เซฟเก่าที่ยังไม่มีสมุดเริ่มจากจำนวนที่เคยฆ่า ข้อมูลเพี้ยนก็ยังเข้าเมืองได้', () => {
  const { g, p } = solo(); p.kills = 57; const d = JSON.parse(g.save()); delete d.book; d.hour = 131.2; const h = new Game('BASE', 1, JSON.stringify(d)); calm(h); assert.equal(h.pls.size, 1); const q = h.pls.get(p.id)!, { b } = back(h, p.token); assert.equal(h.book.of(q, true).kill, 57); assert.deepEqual(b.msgs.filter(m => m.k === 'morn'), []); clear(h); h.zeds.damage(h.zeds.add(0, q.x + 1, q.z), 9999, q); assert.equal(h.book.of(q, true).kill, 58); assert.equal(h.book.of(q).kill, 1); h.s.hour = 149.98; heal(q); secs(h, 3); assert.equal(morns(b).length, 1); assert.equal(morns(b)[0].d, 6); assert.equal(morns(b)[0].g.kill, 1);
  // บันทึก → โหลด → บันทึก ได้สมุดเล่มเดิม
  const s = JSON.parse(h.save()).book, i = new Game('BASE', 1, h.save()); assert.deepEqual(JSON.parse(i.save()).book, s); assert.ok(s.old.length === 1 && s.all[0][1].kill === 58);
  for (const bad of [5, 'x', null, [], { day: 3, all: [[1]], old: [null, { d: 'x' }, { d: 4, ps: 7 }], rec: [], next: 'x', mine: {}, traps: [[1], [2, [1, 2, 3]]] }, { all: [[p.id, { kill: -4, loot: 'x', walk: 1e400, zzz: 5 }], [99, { kill: 4 }]], next: 9e9, rec: { kill: 'x', team: [4] } }]) { const o = new Game('BASE', 1, JSON.stringify({ ...d, book: bad })); assert.equal(o.pls.size, 1, 'ห้องหาย'); assert.equal(o.book.of(o.pls.get(p.id)!, true).kill, 57); const r = back(o, p.token); o.s.hour = 149.98; secs(o, 2); r.b.cmd({ k: 'book' }); secs(o, .1); const m = r.b.msgs.find(k => k.k === 'book'); assert.ok(m && m.k === 'book' && m.b.all.length === 1); }
  // เมืองใหม่ในห้องเดิมเริ่มสมุดเล่มใหม่
  h.book.reset(); assert.deepEqual(h.book.state(), { d: 7, now: [], all: [], rec: {}, old: [] });
});

test('บอท 7 คนหลายวัน: เช้ามาครบ ข้อความเล็ก และไม่ถ่วงเวลา', () => {
  const g = new Game('TEST', 4242), bots: Bot[] = [], conns: Conn[] = [], r = new Rng(9); for (let i = 0; i < 7; i++) { let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot('บอทชื่อยาวหน่อย' + (i + 1), i % 8, d => g.message(c, d)); bots.push(b); conns.push(c); g.connect(c); b.join(i ? {} : { opts: { diff: 1, infect: true, dayMin: 30, loot: 1 } }); } calm(g);
  let spent = 0, n = 0; const B = g.book, u = B.update.bind(B), w = B.walk.bind(B); B.update = dt => { const t = performance.now(); u(dt); spent += performance.now() - t; }; B.walk = p => { const t = performance.now(); w(p); spent += performance.now() - t; };
  for (let d = 0; d < 4; d++) { if (d === 2) g.disconnect(conns[6]); for (let i = 0; i < 20 * 60; i++, n++) { g.tick(); if (i % 2 === 0) for (const b of bots) if (d < 2 || b !== bots[6]) b.step(.1, () => r.next()); } g.s.hour = 29.9 + d * 24; for (let i = 0; i < 200; i++, n++) { g.tick(); if (i % 2 === 0) for (const b of bots) if (d < 2 || b !== bots[6]) b.step(.1, () => r.next()); } }
  const L = morns(bots[0]); assert.deepEqual(L.map(m => m.d), [1, 2, 3, 4]); assert.equal(L[0].ps.length, 7); assert.equal(L[3].ps.length, 6, 'คนที่ออกไปแล้วไม่ได้ฉายา'); for (const m of L) assert.equal(new Set(m.ps.map(p => p.t)).size, m.ps.length); for (const p of g.pls.values()) assert.equal(g.book.of(p, true).kill ?? 0, p.kills);
  bots[1].cmd({ k: 'book', o: 1 }); bots[1].cmd({ k: 'book', o: 1 }); g.tick(); const S = bots[1].msgs.filter((m): m is Extract<S2C, { k: 'book' }> => m.k === 'book'); assert.equal(S.length, 1, 'ถามรัว ๆ ตอบครั้งเดียว'); assert.equal(S[0].b.old!.length, 4); secs(g, 1); bots[2].cmd({ k: 'book' }); g.tick(); assert.ok(bots[2].msgs.some(m => m.k === 'book' && !m.b.old), 'ถามซ้ำระหว่างเปิดดูไม่ต้องส่งเช้าเก่ามาอีก'); const kb = (o: unknown): number => JSON.stringify(o).length / 1024, sum = B.state(); assert.ok(sum.rec.team![0] > 0 && REC_KEYS.every(k => sum.rec[k]));
  console.log(`สรุปเช้า ${Math.max(...L.map(kb)).toFixed(1)} KB | สมุดทั้งเล่ม ${kb(sum).toFixed(1)} KB | ในเซฟ ${kb(B.save()).toFixed(1)} KB | เวลาต่อ tick ${(spent / n * 1000).toFixed(1)} µs`); for (const m of L) console.log(`วันที่ ${m.d} ${GROUP.map(k => m.g[k] ? `${STATS[k][0]} ${m.g[k]}` : '').filter(Boolean).join(' · ')}\n` + m.ps.map(p => `  ${p.n}: ${titleOf(p.t)} — ${whyOf(p.t, p.v)}`).join('\n')); assert.ok(kb(L[0]) < 1.6); assert.ok(kb(sum) < 24); assert.ok(spent / n < .2, 'ช้าเกินไป');
});
