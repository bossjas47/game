/** หน้าไม้ ถังดับเพลิง และลายแทง */
import { reseed } from './seed';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Flow, MAN } from '../src/server/flow';
import { Game } from '../src/server/game';
import type { Pl, Zed } from '../src/server/types';
import { ACT, E, FL, MAP, angTo } from '../src/shared/const';
import { OT } from '../src/shared/defs';
import { ACT3 } from '../src/shared/gear/acts';
import { BOLT, DIG, SHUN, SHUN_R, SOFT, SPRAY, sight } from '../src/shared/gear/hunt';
import { count } from '../src/shared/inv';
import { T, def, type Item } from '../src/shared/items';
import type { S2C } from '../src/shared/net';
import { PERKS } from '../src/shared/perks';
import { edgeKey, idx, inMap } from '../src/shared/world';
import { ZS, ZT } from '../src/shared/zombies';
import type { Bot } from './bots';
import { fort, heal, join, kit, open, secs, solo } from './kit';

const said = (b: Bot, w: string): boolean => b.msgs.some(m => m.k === 'msg' && m.m.includes(w)), fxs = (b: Bot, t: string): Extract<S2C, { k: 'fx' }>[] => b.msgs.filter((m): m is Extract<S2C, { k: 'fx' }> => m.k === 'fx' && m.t === t);
/** ไม่ให้เหตุการณ์อื่นมากวน กลางวันแสก ๆ */
function calm(g: Game): void { g.folk.next = g.plan.horde = g.plan.ghost = g.plan.supply = g.plan.siege = g.plan.heli = g.plan.rainAt = 1e9; g['rainTo'] = g.s.rain = 0; g.s.hour = 34; g['hourN'] = 35; g.gang.next = g.gang.raid = g.shop.next = 1e9; }
function yard(R = 9, prof = 1): { g: Game; p: Pl; b: Bot; x: number; z: number } { const r = solo(prof), [x, z] = open(r.g, r.p, R); calm(r.g); heal(r.p); r.p.prot = 1e9; return { ...r, x, z }; }
const BT = T('bolt'), XB = T('crossbow'), lying = (g: Game): number => [...g.items.values()].reduce((n, i) => n + (i.t === BT ? i.n : 0), 0);
/** ถือหน้าไม้ที่มีลูกอยู่หนึ่งดอก พกลูกอีก n ดอก */
function bow(g: Game, p: Pl, n = 0): Item { kit(g, p, ['crossbow', 1], ['bolt', Math.max(1, n)]); if (!n) p.inv.length = 1; const i = p.inv[0]; i.c = 1; p.eq.main = i.u; p.cool = 0; return i; }
const fire = (g: Game, p: Pl, b: Bot, it: Item, a = 0): void => { it.c = 1; p.cool = 0; b.cmd({ k: 'atk', a }); };
const zed = (g: Game, p: Pl, dx: number, dz: number, o: Partial<Zed> = {}, kind = 0): Zed => { const z = g.zeds.add(kind, p.x + dx, p.z + dz, { st: ZT.idle, hp: 62, sp: 0, cd: 99, ...o }); z.a = angTo(-dx, -dz); return z; };

test('หน้าไม้: ลูกที่ยิงออกไปนอนอยู่บนพื้นให้เก็บคืนราวสามในสี่ ไม่งอกและไม่ปูเป็นพรม', () => {
  reseed(5); const { g, p, b } = yard(9), it = bow(g, p); let back = 0, shots = 0, piles = 0; for (let r = 0; r < 12; r++) { g.items.clear(); for (let i = 0; i < 25; i++) { shots++; fire(g, p, b, it, r * .52); secs(g, .8); assert.equal(it.c, 0); } back += lying(g); piles = Math.max(piles, [...g.items.values()].length); } const k = back / shots; console.log(`# ยิง ${shots} ดอก เก็บคืนได้ ${back} (${(k * 100).toFixed(0)}%) กองมากสุดต่อ 25 ดอก ${piles}`); assert.ok(k > .66 && k < .79, `ได้คืน ${k.toFixed(2)}`); assert.ok(piles <= 9, `กองลูก ${piles}`);
  // ลูกที่หักมีเสียงบอก ลูกที่ไม่หักกับลูกที่หักรวมกันเท่ากับที่ยิงพอดี
  assert.equal(fxs(b, 'boltx').length + back, shots); assert.equal(b.seen.has('gi+'), true);
});

test('หน้าไม้: ลูกหยุดตรงที่ควรหยุด ข้างตัวที่โดน หน้ากำแพง สุดระยะ และจมน้ำถ้าตกน้ำ', () => {
  reseed(9); const { g, p, b, x, z } = yard(12), it = bow(g, p), at = (): [number, number][] => [...g.items.values()].filter(i => i.t === BT).map(i => [i.x - p.x, i.z - p.z]); g.w.at; p.gunS.kick = 0; let n = 0;
  // โดนตัวที่ยืนห่างหกเมตร ลูกนอนข้างศพ
  for (let i = 0; i < 24; i++) { g.items.clear(); g.zeds.list.length = 0; g.zeds.by.clear(); const q = zed(g, p, 0, 6); fire(g, p, b, it, 0); secs(g, .5, true); for (const [dx, dz] of at()) { if (q.hp < 62) { n++; assert.ok(Math.abs(dx) < 1.1 && dz > 4.7 && dz < 6.8, `ลูกนอนที่ ${dx.toFixed(1)},${dz.toFixed(1)}`); } } } assert.ok(n > 8, `โดนแล้วเหลือลูก ${n}`);
  // กำแพงขวางที่สี่เมตร ลูกนอนฝั่งคนยิงเสมอ
  for (let i = -9; i <= 9; i++) g.w.setEdge(edgeKey(x + i, z + 4, false), E.wall, 0); n = 0; for (let i = 0; i < 24; i++) { g.items.clear(); fire(g, p, b, it, 0); secs(g, .5); for (const [, dz] of at()) { n++; assert.ok(dz > 2 && dz + p.z < z + 4, `ลูกทะลุกำแพงไปที่ ${dz.toFixed(1)}`); } } assert.ok(n > 8); for (let i = -9; i <= 9; i++) g.w.setEdge(edgeKey(x + i, z + 4, false), 0, 0);
  // ไม่โดนอะไรเลย ลูกไปได้ไกลสุดระยะ
  n = 0; for (let i = 0; i < 12; i++) { g.items.clear(); fire(g, p, b, it, Math.PI); secs(g, .8); for (const [dx, dz] of at()) { n++; assert.ok(Math.hypot(dx, dz) > 6, `สั้นไป ${Math.hypot(dx, dz).toFixed(1)}`); } } assert.ok(n > 4);
  // ตกน้ำแล้วหายจริง ไม่ลอยขึ้นมาให้เก็บ
  for (let j = 7; j <= 20; j++) for (let i = -9; i <= 9; i++) g.w.floor[idx(x + i, z - j)] = FL.water; b.msgs.length = 0; for (let i = 0; i < 12; i++) { g.items.clear(); fire(g, p, b, it, Math.PI); secs(g, .8); assert.equal(lying(g), 0); } assert.equal(fxs(b, 'splash').length, 12);
});

test('หน้าไม้: ลูกเก็บขึ้นมาใช้ใหม่ได้ บรรจุทีละดอก ไม่มีลูกก็บอก', () => {
  reseed(3); const { g, p, b } = yard(9), it = bow(g, p, 3); it.c = 0; b.cmd({ k: 'reload' }); assert.equal(p.anim, ACT.reload); secs(g, 2.4); assert.equal(it.c, 1); assert.equal(count(p.inv, 'bolt'), 2); b.cmd({ k: 'reload' }); secs(g, 2.4); assert.equal(it.c, 1, 'บรรจุเกินหนึ่งดอก'); assert.equal(count(p.inv, 'bolt'), 2);
  b.cmd({ k: 'atk', a: 0 }); assert.equal(it.c, 0); secs(g, 1); assert.equal(fxs(b, 'shot').length, 1); assert.equal(fxs(b, 'shot')[0].i, XB); b.cmd({ k: 'atk', a: 0 }); assert.equal(p.anim, ACT.reload, 'ยิงตอนไม่มีลูกต้องขึ้นสายให้'); secs(g, 2.4); assert.equal(it.c, 1); assert.equal(count(p.inv, 'bolt'), 1);
  // เดินไปเก็บด้วยคำสั่งเก็บของตามปกติ
  g.items.clear(); for (let i = 0; i < 40 && !g.items.size; i++) { fire(g, p, b, it, 0); secs(g, .8); } const u = [...g.items.values()][0]; assert.ok(u, 'ไม่มีลูกให้เก็บ'); p.x = u.x; p.z = u.z - .6; b.x = p.x; b.z = p.z; const c = count(p.inv, 'bolt'); b.cmd({ k: 'grab', u: u.u } as never); secs(g, .2); assert.equal(count(p.inv, 'bolt'), c + 1); assert.equal(g.items.size, 0);
  p.inv = [it]; it.c = 0; p.cool = 0; b.msgs.length = 0; b.cmd({ k: 'reload' }); secs(g, 2.2); assert.ok(said(b, 'ไม่มีลูกหน้าไม้')); assert.equal(it.c, 0);
});

test('หน้าไม้: ลูกรวมกอง กองเต็มไม่เกินที่กำหนด และพื้นรกแค่ไหนก็ไม่ไล่ของคนอื่นหาย', () => {
  reseed(21); const { g, p, b, x, z } = yard(12), it = bow(g, p); const a = g.dropItem(g.item('bolt', BOLT.st - 1), p.x, p.z + 3); void a; for (let i = -9; i <= 9; i++) g.w.setEdge(edgeKey(x + i, z + 4, false), E.wall, 0); for (let i = 0; i < 40; i++) { fire(g, p, b, it, 0); secs(g, .5); } for (const i of g.items.values()) assert.ok(i.n <= BOLT.st, `กองละ ${i.n}`); assert.ok(lying(g) > BOLT.st + 10);
  g.items.clear(); for (let i = 0; i < 250; i++) g.dropItem(g.item('stone', 1), p.x - 6 + i % 12, p.z - 6 + i / 25); const keep = [...g.items.keys()], n0 = g.items.size; for (let i = 0; i < 60; i++) { fire(g, p, b, it, 0); secs(g, .4); } assert.ok(keep.every(u => g.items.has(u)), 'ของคนอื่นบนพื้นหาย'); assert.ok(g.items.size <= n0 + 1);
});

test('หน้าไม้: ความสามารถประหยัดกระสุนไม่ทำให้ลูกงอก', () => {
  reseed(8); const { g, p, b } = yard(9), it = bow(g, p); p.pk = [PERKS.findIndex(q => q.id === 'save')]; let spent = 0; for (let i = 0; i < 200; i++) { fire(g, p, b, it, 0); if (it.c === 0) spent++; secs(g, .4); } assert.ok(spent < 185 && spent > 130, `เปลืองจริง ${spent}`); assert.equal(lying(g) + fxs(b, 'boltx').length, spent);
});

test('หน้าไม้: ยิงเงียบ ดอกเดียวล้มซอมบี้ธรรมดาในระยะใกล้ ไกลออกไปต้องสองดอก แลกกับขึ้นสายช้า', () => {
  reseed(14); const { g, p, b } = yard(16), it = bow(g, p), one = (d: number): number => { let n = 0; for (let i = 0; i < 40; i++) { g.zeds.list.length = 0; g.zeds.by.clear(); const q = zed(g, p, 0, d); let k = 0; while (q.hp > 0 && k < 9) { p.gunS.kick = 0; p.gunS.t = 0; k++; fire(g, p, b, it, 0); secs(g, .3, true); q.x = p.x; q.z = p.z + d; q.vx = q.vz = 0; } n += k; } return n / 40; };
  const near = one(6), mid = one(10), far = one(15); console.log(`# ลูกต่อซอมบี้ธรรมดาหนึ่งตัว: 6 ม. ${near} 10 ม. ${mid} 15 ม. ${far}`); assert.ok(near < 1.35, `ใกล้ใช้ ${near}`); assert.ok(far > near && far < 3.5, `ไกลใช้ ${far}`);
  // ซอมบี้ที่ยืนหันหลังห่างสิบสองเมตรต้องไม่ได้ยิน ส่วนปืนพกได้ยิน
  const hears = (id: string): boolean => { g.zeds.list.length = 0; g.zeds.by.clear(); kit(g, p, [id, 1]); p.inv[0].c = 1; p.eq.main = p.inv[0].u; p.cool = 0; const q = g.zeds.add(0, p.x, p.z + 12, { st: ZT.idle, hp: 62, sp: 1 }); q.a = 0; b.cmd({ k: 'atk', a: Math.PI }); secs(g, .4, true); return q.st !== ZT.idle || q.wx !== undefined && Math.hypot(q.wx - p.x, q.wz - p.z) < 3; }; assert.equal(hears('crossbow'), false, 'หน้าไม้ดังเกินไป'); assert.equal(hears('pistol'), true, 'ปืนพกต้องได้ยิน');
});

test('หน้าไม้: ไม่โดนเพื่อนเมื่อปิดกติกาทำร้ายกันเอง เปิดแล้วโดนและลูกตกตรงคนที่โดน', () => {
  reseed(4); const { g, p, b } = yard(16), q = join(g, 'เพื่อน', 1).p, it = bow(g, p); const go = (): { hp: number; far: number } => { let far = 0, hp = 0; for (let i = 0; i < 16; i++) { g.items.clear(); heal(q); q.prot = 0; q.down = 0; q.x = p.x; q.z = p.z + 5; const h = q.s.hp; p.gunS.kick = 0; fire(g, p, b, it, 0); secs(g, .8); hp = Math.max(hp, h - q.s.hp); for (const o of g.items.values()) far = Math.max(far, o.z - p.z); } return { hp, far }; };
  assert.equal(g.opt.pvp, false); const off = go(); assert.equal(off.hp, 0, 'เพื่อนเจ็บทั้งที่ปิดกติกา'); assert.ok(off.far > 9, 'ลูกต้องบินเลยไป'); g.opt.pvp = true; const on = go(); assert.ok(on.hp > 5, `เปิดกติกาแล้วต้องเจ็บ ${on.hp}`); q.dead = false;
});

test('หน้าไม้: เก็บใส่ตู้ หยิบกลับ และทำตก ลูกที่ขึ้นสายไว้ยังอยู่ ไม่หายไม่งอก', () => {
  const { g, p, b, x, z } = yard(6), it = bow(g, p, 4); const o = g.addObj(OT('gunrack'), x, z + 1, 0, 0); g.conts.set('o' + o.id, []); b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'cont' }); secs(g, .2); b.cmd({ k: 'put', u: it.u, n: 1 } as never); secs(g, .2); assert.equal(count(p.inv, 'crossbow'), 0); assert.equal(g.conts.get('o' + o.id)!.length, 1); assert.equal(p.eq.main, 0);
  b.cmd({ k: 'take', u: g.conts.get('o' + o.id)![0].u, n: 1 } as never); secs(g, .2); const back = p.inv.find(i => i.t === XB)!; assert.equal(back.c, 1); assert.equal(count(p.inv, 'bolt'), 4); b.cmd({ k: 'drop', u: back.u, n: 1 } as never); secs(g, .2); const d = [...g.items.values()].find(i => i.t === XB)!; assert.equal(d.c, 1); assert.equal(count(p.inv, 'crossbow'), 0);
  // กำลังขึ้นสายแล้วทิ้งหน้าไม้: ลูกไม่หาย
  b.cmd({ k: 'grab', u: d.u } as never); secs(g, .2); const h = p.inv.find(i => i.t === XB)!; h.c = 0; p.eq.main = h.u; p.cool = 0; b.cmd({ k: 'reload' }); secs(g, .5); b.cmd({ k: 'drop', u: h.u, n: 1 } as never); secs(g, 2.5); assert.equal(count(p.inv, 'bolt'), 4); assert.equal([...g.items.values()].find(i => i.t === XB)!.c, 0);
  // เล่นต่อจากเซฟ ลูกบนพื้นกับลูกบนหน้าไม้ยังอยู่
  g.dropItem(g.item('bolt', 3), p.x, p.z); const n = lying(g), G2 = new Game('BASE', 1, g.save()); assert.equal([...G2.items.values()].reduce((a, i) => a + (i.t === BT ? i.n : 0), 0), n); assert.ok(def(XB).gun!.bow);
});

const EX = T('exting');
/** ถือถังดับเพลิงที่มีผงเหลือ c */
function tank(g: Game, p: Pl, c = 100): Item { kit(g, p, ['exting', 1]); const i = p.inv[0]; i.c = c; p.eq.main = i.u; p.cool = 0; return i; }
/** กดพ่นค้าง s วินาทีแบบที่เครื่องผู้เล่นส่งมา */
function hose(g: Game, b: Bot, s: number, a = 0): void { for (let t = 0; t < s; t += SPRAY.t) { b.cmd({ k: 'atk', a }); secs(g, SPRAY.t, true); } }

test('ถังดับเพลิง: ดับไฟได้ในไม่กี่จังหวะ พ่นจนหมดถังราวเก้าวินาที หมดแล้วพ่นไม่ได้แต่ยังทุบได้', () => {
  reseed(2); const { g, p, b } = yard(9), it = tank(g, p); g.fire(p.x, p.z + 3, 2.4, 60); g.fire(p.x, p.z - 3, 2.4, 60); hose(g, b, .3); assert.equal(it.c, 100 - SPRAY.c); assert.equal(g.fires.size, 2, 'ดับง่ายเกินไป'); assert.equal(g.gear!.act(p), ACT3.spray); hose(g, b, 1.9); assert.equal(g.fires.size, 1); assert.ok([...g.fires.values()][0].z < p.z, 'ไฟข้างหลังต้องยังอยู่'); assert.ok(fxs(b, 'fizz').length === 1 && b.seen.has('fire-')); secs(g, 1, true); assert.equal(g.gear!.act(p), 0, 'เลิกพ่นแล้วท่าต้องจบ');
  hose(g, b, 2.4, Math.PI); assert.equal(g.fires.size, 0); assert.ok(said(b, 'ดับไฟได้แล้ว')); let n = 0; it.c = 100; while (it.c! > 0 && n < 99) { hose(g, b, .3); n++; } console.log(`# พ่นเต็มถังได้ ${n} จังหวะ ${(n * SPRAY.t).toFixed(1)} วินาที`); assert.equal(n, 25); assert.ok(said(b, 'หมดแล้ว'));
  g.fire(p.x, p.z + 3, 2.4, 60); const q = zed(g, p, 0, 1); b.msgs.length = 0; secs(g, .5, true); b.cmd({ k: 'atk', a: 0 }); assert.equal(p.anim, ACT.swing2); assert.equal(g.gear!.act(p), 0); secs(g, 1.2, true); assert.equal(g.fires.size, 1, 'ถังเปล่าดับไฟไม่ได้'); assert.ok(q.hp < 62 && q.hp > 20, `ทุบแล้วเหลือ ${q.hp}`); assert.ok(p.inv.includes(it) && it.c === 0, 'ถังเปล่าต้องไม่หายและไม่ติดลบ');
});

test('ถังดับเพลิง: ส่งคำสั่งรัว ๆ ก็พ่นไม่เร็วขึ้น และพ่นในรถ บนหอคอย ตอนล้มไม่ได้', () => {
  const { g, p, b } = yard(6), it = tank(g, p); p.up = 5; b.cmd({ k: 'atk', a: 0 }); assert.equal(it.c, 100); p.up = 0; p.cool = 0; p.down = 9; b.cmd({ k: 'atk', a: 0 }); assert.equal(it.c, 100); p.down = 0; const v = [...g.vehs.values()][0]; p.veh = v.id; p.seat = 1; v.seats[1] = p.id; b.cmd({ k: 'atk', a: 0 }); assert.equal(it.c, 100); p.seat = 0; p.cool = 0; b.cmd({ k: 'atk', a: 0 }); assert.equal(it.c, 100); p.veh = 0; v.seats[1] = 0; b.cmd({ k: 'atk', a: NaN }); assert.equal(it.c, 100 - SPRAY.c);
  it.c = 100; for (let i = 0; i < 60; i++) { for (let k = 0; k < 3; k++) b.cmd({ k: 'atk', a: 0 }); secs(g, .05); } const used = 100 - it.c; assert.ok(used > 12 && used <= Math.ceil(3 / (SPRAY.t * .8)) * SPRAY.c, `สามวินาทีใช้ไป ${used}`);
});

test('ถังดับเพลิง: ซอมบี้ปล่อยเพื่อนที่จับอยู่ ผงะถอย มองไม่เห็นราวสามวินาที แล้วกลับมาเห็นใหม่ ไม่เจ็บเลย', () => {
  reseed(6); const { g, p, b, x, z } = yard(12), o = join(g, 'เพื่อน', 1), q = o.p; g.combat.dice = () => 1; tank(g, p); heal(q); q.prot = 0; q.x = p.x; q.z = p.z + 3.5; const s = zed(g, p, .5, 3.6, { sp: 1, cd: 0 }), far = zed(g, p, 0, 7, { sp: 1 }), side = zed(g, p, 3.5, 0, { sp: 1 }); g.combat.seize(s, q); assert.equal(g.combat.holds.size, 1); hose(g, b, .3); assert.equal(g.combat.holds.size, 0, 'เพื่อนต้องหลุด'); assert.ok(said(o.b, 'ช่วยดึงออกมาได้แล้ว')); assert.equal(s.hp, 62); assert.ok(g.gear!.hide(q, s) && !g.gear!.hide(q, far) && !g.gear!.hide(q, side), 'โดนเฉพาะตัวที่อยู่ในกรวย');
  // ยืนติดกับเพื่อนที่เพิ่งหลุดก็ไม่กัดจนกว่าจะหายพร่า
  g.zeds.list.length = 0; g.zeds.by.clear(); const u = zed(g, p, 0, 2, { sp: 1.2, cd: 0, tgt: p.id, mem: 9 }); p.prot = 0; q.x = x + 40; hose(g, b, .3); const h = p.s.hp; let t = 0; assert.equal(u.st, ZT.stagger); while (t < 12 && p.s.hp >= h) { secs(g, .1, true); t += .1; } console.log(`# โดนผงแล้วกลับมากัดได้หลัง ${t.toFixed(1)} วินาที`); assert.ok(t > 2.6 && t < 9, `กลับมากัดหลัง ${t.toFixed(1)}`);
});

test('ถังดับเพลิง: คนที่โดนจับพ่นใส่หน้ามันเองก็หลุด กำแพงกับประตูปิดกันผงได้ และผีไม่สะเทือน', () => {
  reseed(12); const { g, p, b, x, z } = yard(12), it = tank(g, p); p.prot = 0; const s = zed(g, p, 0, .6, { sp: 1 }); g.combat.seize(s, p); secs(g, .3, true); b.cmd({ k: 'atk', a: 2 }); assert.equal(g.combat.holds.size, 0); assert.equal(it.c, 100 - SPRAY.c); p.prot = 1e9; secs(g, 1, true); g.zeds.list.length = 0; g.zeds.by.clear();
  const wall = (k: number, st = 0): void => { for (let i = -5; i <= 5; i++) g.w.setEdge(edgeKey(x + i, z + 2, false), k, st); }; const run = (): { fire: number; hid: boolean } => { g.fires.clear(); g.fire(p.x, p.z + 3, 1.2, 60); g.zeds.list.length = 0; g.zeds.by.clear(); const q = zed(g, p, 0, 2.6); it.c = 100; p.x = x + .5; p.z = z + .5; hose(g, b, 1.4); return { fire: g.fires.size, hid: g.gear!.hide(p, q) }; }; wall(E.wall); assert.deepEqual(run(), { fire: 1, hid: false }); wall(E.door); assert.deepEqual(run(), { fire: 1, hid: false }); wall(E.lowfence); assert.deepEqual(run(), { fire: 0, hid: true }); wall(0); assert.deepEqual(run(), { fire: 0, hid: true });
  const ghost = g.zeds.add(ZS.krasue, p.x, p.z + 2, { st: ZT.idle }); it.c = 100; hose(g, b, .3); assert.equal(g.gear!.hide(p, ghost), false);
});

test('ถังดับเพลิง: กองไฟกับคบดับเมื่อพ่นใส่ตรง ๆ ไฟบนตัวซอมบี้ดับ หลุดเกมกลางคันแล้วผงที่ใช้ไปไม่กลับมา', () => {
  const { g, p, b, x, z } = yard(6), it = tank(g, p), o = g.addObj(OT('campfire'), x, z + 2, 0, 0); g.setOs(o.id, { fire: 5 }); hose(g, b, .3, Math.PI / 2); assert.ok((g.s.os.get(o.id)!.fire ?? 0) > 0, 'พ่นไปทางอื่นต้องไม่ดับ'); hose(g, b, .3); assert.equal(g.s.os.get(o.id)?.fire ?? 0, 0); const q = zed(g, p, 0, 1.5, { fire: 5 }); hose(g, b, .3); assert.ok(!q.fire); const c = it.c!; const h = new Game('BASE', 1, g.save()), r = [...h.pls.values()][0]; assert.equal(r.inv.find(i => i.t === EX)!.c, c);
});

// ───────── ลายแทง ─────────
type Spot = { id: number; x: number; z: number };
const hunt = (g: Game): { spots: Spot[]; seek(x: number, z: number): [number, number] | null; found(p: Pl, q: Spot, x: number, z: number): void } => g.gear!.hunt as never, digs = (b: Bot): Extract<S2C, { k: 'gear' }>[] => b.msgs.filter((m): m is Extract<S2C, { k: 'gear' }> => m.k === 'gear' && m.o === 'digs');
/** กางลายแทงหนึ่งแผ่น คืนจุดที่ได้ */
function unroll(g: Game, p: Pl, b: Bot): Spot { p.inv.push(g.item('tmap', 1)); secs(g, 1.3); b.cmd({ k: 'use', u: p.inv.at(-1)!.u }); assert.ok(!count(p.inv, 'tmap'), 'ลายแทงยังอยู่ในกระเป๋า'); return hunt(g).spots.at(-1)!; }
const stand = (p: Pl, b: Bot, x: number, z: number): void => { p.x = b.x = x; p.z = b.z = z; }, boxes = (g: Game): string[] => [...g.added.values()].filter(o => o.t === OT('stash')).map(o => 'o' + o.id);

test('ลายแทง: จุดขุดเดินไปถึงได้จริง ดินนุ่ม ไม่ไกลไม่ใกล้ ไม่ติดบ้าน น้ำ เขตหวงห้าม หรือฐาน', () => {
  let n = 0, mark = 0, none = 0, ms = 0, worst = 0, sum = 0; const D: number[] = []; for (let seed = 1; seed <= 6; seed++) {
    reseed(seed); const { g, p } = solo(1, seed * 7919), w = g.w, H = hunt(g); fort(g, [p]); const f = g.base.at()!; const from: [number, number][] = [[p.x, p.z]]; for (let t = 0; t < 900 && from.length < 15; t++) { const x = 8 + Math.floor(Math.random() * (MAP - 16)), z = 8 + Math.floor(Math.random() * (MAP - 16)), i = idx(x, z); if (!w.block[i] && !w.at[i]?.length && w.floor[i] !== FL.water && !(w.floor[i] === FL.rock)) from.push([x + .5, z + .5]); }
    for (const [x, z] of from) {
      const t0 = performance.now(), at = H.seek(x, z), t = performance.now() - t0; ms += t; worst = Math.max(worst, t); sum++; if (!at) { none++; continue; } n++; const [a, c] = at, i = idx(a, c), d = Math.hypot(a + .5 - x, c + .5 - z); D.push(d); assert.ok(d >= DIG.lo && d <= DIG.hi, `ห่าง ${d.toFixed(0)}`); assert.ok(SOFT.has(w.floor[i]) && !w.block[i] && !w.at[i]?.length, 'ขุดตรงนี้ไม่ได้'); if (sight(w, a + .5, c + .5)) mark++;
      for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (inMap(a + r, c + q)) assert.ok(!w.bld[idx(a + r, c + q)] && w.floor[idx(a + r, c + q)] !== FL.water, 'ติดบ้านหรือน้ำ'); assert.ok(Math.hypot(a - f[0], c - f[1]) >= SHUN_R, 'อยู่ในฐาน'); for (const q of w.places) { const s = SHUN[q.k]; assert.ok(!s || Math.abs(a - q.x) >= s[0] || Math.abs(c - q.z) >= s[1], 'อยู่ในเขต' + q.n); }
      // ถามทางจากระบบเดินของเกมเอง (คนละตัวกับที่ใช้หาจุด)
      assert.ok(new Flow(w, 260, MAN).start(Math.floor(x), Math.floor(z), 0).at(a, c) < 60000, `จาก ${x},${z} เดินไป ${a},${c} ไม่ได้`);
    }
  }
  D.sort((a, b) => a - b); console.log(`# หาจุด ${sum} ครั้ง ได้ ${n} ไม่มีที่เหมาะ ${none} มีของให้หมาย ${mark} ระยะกลาง ${D[D.length >> 1].toFixed(0)} ม. (${D[0].toFixed(0)}–${D.at(-1)!.toFixed(0)}) เฉลี่ย ${(ms / sum).toFixed(1)} ms นานสุด ${worst.toFixed(1)} ms`); assert.ok(n > sum * .8, `หาไม่เจอบ่อยไป ${none}/${sum}`); assert.ok(mark > n * .9);
});

test('ลายแทง: อยู่บนเกาะไม่ชี้ข้ามทะเล', () => {
  reseed(4); const { g } = solo(1), w = g.w, land = (x: number, z: number): Set<number> => { const S = new Set([idx(x, z)]), q = [[x, z]]; for (const [a, b] of q) for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = a + c, Z = b + d; if (!inMap(X, Z) || S.has(idx(X, Z)) || w.floor[idx(X, Z)] === FL.water) continue; S.add(idx(X, Z)); q.push([X, Z]); } return S; };
  for (const [x, z] of [[226, 884], [560, 908], [836, 888]]) { let at: [number, number] = [x, z]; for (let r = 0; r < 12; r++) { const i = idx(x + r, z); if (!w.block[i] && !w.at[i]?.length && w.floor[i] !== FL.water) { at = [x + r, z]; break; } } const L = land(...at); assert.ok(L.size < 40000, `ไม่ใช่เกาะ ${L.size}`); for (let k = 0; k < 12; k++) { const q = hunt(g).seek(at[0] + .5, at[1] + .5); if (q) assert.ok(L.has(idx(...q)), `จากเกาะ ${x},${z} ไปโผล่ที่ ${q}`); } }
});

test('ลายแทง: กางแล้วหมดไปหนึ่งแผ่น ทุกคนได้จุดเดียวกัน กางไม่ได้ก็ไม่เสียของ', () => {
  reseed(11); const { g, p, b } = yard(5), m = join(g, 'เพื่อน', 2); secs(g, .3); kit(g, p, ['tmap', 1], ['tmap', 1]); const [u1, u2] = p.inv.map(i => i.u); b.msgs.length = m.b.msgs.length = 0; b.cmd({ k: 'use', u: u1 }); b.cmd({ k: 'use', u: u1 }); b.cmd({ k: 'use', u: u2 }); secs(g, .2); assert.equal(hunt(g).spots.length, 1, 'กดรัว ๆ ได้หลายจุด'); assert.equal(count(p.inv, 'tmap'), 1); for (const q of [b, m.b]) { const d = digs(q); assert.equal(d.length, 1); assert.deepEqual(d[0].l, [hunt(g).spots[0].id, hunt(g).spots[0].x, hunt(g).spots[0].z]); assert.equal(d[0].p, p.id); assert.equal(d[0].id, d[0].l![0]); assert.ok(said(q, 'กางลายแทงแล้ว')); }
  // บนรถกางไม่ได้ ของยังอยู่
  const v = [...g.vehs.values()][0]; p.veh = v.id; secs(g, 1.4); const n = hunt(g).spots.length; b.cmd({ k: 'use', u: u2 }); p.veh = 0; secs(g, .1); assert.equal(hunt(g).spots.length, n); assert.equal(count(p.inv, 'tmap'), 1); assert.ok(said(b, 'ลงจากรถ'));
  // ครบห้าจุดแล้วต้องไปขุดก่อน
  p.inv.length = 0; while (hunt(g).spots.length < DIG.max) unroll(g, p, b); for (const a of hunt(g).spots) for (const c of hunt(g).spots) if (a !== c) assert.ok(Math.hypot(a.x - c.x, a.z - c.z) >= DIG.gap, 'จุดซ้อนกัน'); assert.equal(new Set(hunt(g).spots.map(q => q.id)).size, DIG.max); p.inv.push(g.item('tmap', 1)); secs(g, 1.3); b.cmd({ k: 'use', u: p.inv.at(-1)!.u }); secs(g, .1); assert.equal(hunt(g).spots.length, DIG.max); assert.equal(count(p.inv, 'tmap'), 1); assert.ok(said(b, 'ไปขุดก่อน'));
  // กลางทะเลหรือในห้องที่ปิดตาย ไม่มีที่ไหนตรง
  hunt(g).spots.length = 0; const [x, z] = [Math.floor(p.x), Math.floor(p.z)]; for (let i = -3; i <= 3; i++) for (const [a, c, west] of [[x + i, z - 3, false], [x + i, z + 4, false], [x - 3, z + i, true], [x + 4, z + i, true]] as [number, number, boolean][]) g.w.setEdge(edgeKey(a, c, west), E.wall, 0); secs(g, 1.4); b.cmd({ k: 'use', u: p.inv.at(-1)!.u }); secs(g, .1); assert.equal(hunt(g).spots.length, 0); assert.equal(count(p.inv, 'tmap'), 1); assert.ok(said(b, 'ลองเดินไปกางที่อื่น'));
});

test('ลายแทง: ขุดต้องมีจอบหรือพลั่ว ยืนใกล้ ๆ หกวินาที ได้กล่องเดียวไม่ว่าขุดกี่คน', () => {
  reseed(12); const { g, p, b } = yard(5), m = join(g, 'เพื่อน', 2); m.p.prot = 1e9; g.opt.zed = 0; const q = unroll(g, p, b), x = q.x + .5, z = q.z + .5; p.inv.length = 0; stand(p, b, x + 1, z); b.msgs.length = 0; b.cmd({ k: 'gear', o: 'digx', id: q.id }); assert.equal(p.job, null); secs(g, .1); assert.ok(said(b, 'จอบหรือพลั่ว'));
  kit(g, p, ['hoe', 1]); stand(p, b, x + 6, z); b.cmd({ k: 'gear', o: 'digx', id: q.id }); assert.equal(p.job, null, 'ขุดจากไกล ๆ ได้'); stand(p, b, x + 1, z); b.cmd({ k: 'gear', o: 'digx', id: q.id + 9 }); assert.equal(p.job, null);
  b.cmd({ k: 'gear', o: 'digx', id: q.id }); assert.ok(p.job); assert.equal(p.anim, ACT.dig); secs(g, 3); b.cmd({ k: 'gear', o: 'digx', id: q.id }); secs(g, 2.5); assert.equal(hunt(g).spots.length, 1, 'ขุดเสร็จเร็วไป'); assert.ok(fxs(b, 'dig').length >= 4); g.stop(p); secs(g, 2); assert.equal(hunt(g).spots.length, 1, 'เลิกกลางคันแล้วยังได้ของ');
  // สองคนขุดพร้อมกัน เสร็จในจังหวะเดียวกัน
  kit(g, m.p, ['shovel', 1]); stand(m.p, m.b, x - 1, z); b.cmd({ k: 'gear', o: 'digx', id: q.id }); m.b.cmd({ k: 'gear', o: 'digx', id: q.id }); assert.ok(p.job && m.p.job); secs(g, 6.3); assert.equal(hunt(g).spots.length, 0); assert.equal(p.job, null); assert.equal(m.p.job, null); const L = boxes(g); assert.equal(L.length, 1, `ได้ ${L.length} กล่อง`); const c = g.conts.get(L[0])!; assert.ok(c.length >= 3, `ในกล่องมี ${c.length} อย่าง`); assert.deepEqual(digs(b).at(-1)!.l, []); assert.ok(said(m.b, 'ขุดเจอก่อนแล้ว')); b.cmd({ k: 'gear', o: 'digx', id: q.id }); secs(g, .1); assert.ok(said(b, 'มีคนขุดไปแล้ว')); assert.equal(boxes(g).length, 1);
  // เปิดกล่องด้วยคำสั่งค้นของตามปกติ
  const o = g.w.objs.get(+L[0].slice(1))!; assert.ok(Math.hypot(o.x - q.x, o.z - q.z) < 3); stand(p, b, o.x + 1.2, o.z + .5); b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'cont' }); secs(g, 1.2); assert.equal(b.msgs.some(k => k.k === 'cont' && !!k.items?.length), true, 'เปิดกล่องไม่ได้');
  // หยิบหมดแล้วกล่องหายไปเมื่อเดินออก ระหว่างเปิดดูอยู่ยังอยู่ เซฟกลางทางก็ยังจำได้ กล่องอื่นไม่เกี่ยว
  const other = g.addObj(OT('stash'), Math.floor(p.x) + 4, Math.floor(p.z), 0); g.conts.set('o' + other.id, []); g.conts.get(L[0])!.length = 1; secs(g, 3); assert.ok(g.w.objs.has(o.id), 'ยังมีของอยู่แต่กล่องหาย'); g.conts.get(L[0])!.length = 0; secs(g, 3); assert.ok(g.w.objs.has(o.id), 'กล่องหายไปต่อหน้าคนที่เปิดอยู่');
  const h = new Game('BASE', 1, g.save()); assert.ok(h.w.objs.has(o.id)); secs(h, 3); assert.ok(!h.w.objs.has(o.id) && h.w.objs.has(other.id), 'โหลดเซฟแล้วลืมเก็บกล่องเปล่า'); b.cmd({ k: 'close' }); secs(g, 3); assert.ok(!g.w.objs.has(o.id), 'กล่องเปล่ายังค้างอยู่'); assert.ok(!g.conts.has(L[0])); assert.ok(g.w.objs.has(other.id), 'กล่องที่ไม่ได้ขุดเองก็โดนเก็บ');
});

test('ลายแทง: คนกางออกจากห้องไปแล้วเพื่อนก็ยังขุดได้ คนที่เข้ามาทีหลังเห็นจุดด้วย', () => {
  reseed(14); const { g, p, b } = yard(5), m = join(g, 'เพื่อน', 2); g.opt.zed = 0; const q = unroll(g, p, b); g.disconnect(p.conn!); secs(g, 1); assert.equal(p.conn, null); const e = join(g, 'มาทีหลัง', 3); secs(g, .3); assert.deepEqual(digs(e.b).at(-1)?.l, [q.id, q.x, q.z]); e.p.prot = 1e9; heal(e.p); kit(g, e.p, ['shovel', 1]); stand(e.p, e.b, q.x + 1.3, q.z + .5); e.b.cmd({ k: 'gear', o: 'digx', id: q.id }); secs(g, 6.3); assert.equal(boxes(g).length, 1); assert.equal(hunt(g).spots.length, 0); assert.ok(said(m.b, 'มาทีหลัง ขุดเจอ'));
});

test('ลายแทง: จุดอยู่ในเซฟ เซฟเก่าและข้อมูลพังไม่ทำให้ห้องล่ม', () => {
  reseed(15); const { g, p, b } = yard(5); const a = unroll(g, p, b), c = unroll(g, p, b), d = JSON.parse(g.save()) as { gear?: Record<string, unknown> }, h = new Game('BASE', 1, JSON.stringify(d)); assert.deepEqual(hunt(h).spots, [a, c]); const r = join(h, 'คนใหม่', 1); secs(h, .3); assert.equal(digs(r.b).at(-1)!.l!.length, 6); const n = unroll(h, r.p, r.b); assert.ok(n.id !== a.id && n.id !== c.id, 'เลขจุดซ้ำ');
  delete d.gear; assert.equal(hunt(new Game('BASE', 1, JSON.stringify(d))).spots.length, 0); d.gear = { hunt: { s: [[1, 200, 200], [1, 210, 200], ['x', 3, 3], null, [2, -5, 9], [3, 1e9, 1], [4, 2.5, 3], 7, [5, 220, 200]] } }; assert.deepEqual(hunt(new Game('BASE', 1, JSON.stringify(d))).spots.map(q => q.id), [1, 5]); for (const s of [null, 5, 'a', {}, { s: 'b' }]) { d.gear = { hunt: s }; assert.equal(hunt(new Game('BASE', 1, JSON.stringify(d))).spots.length, 0); }
});

test('ลายแทง: ราวหนึ่งในห้ามีตัวลุกจากหลุม และของในกล่องไม่ว่างเปล่า', () => {
  reseed(16); const { g, p, b, x, z } = yard(9); kit(g, p, ['hoe', 1]); let up = 0, most = 0; const N = 400, sum = new Map<string, number>(); for (let i = 0; i < N; i++) { g.zeds.list.length = 0; g.zeds.by.clear(); const q = { id: i + 1, x: x + (i % 7) - 3, z: z + (Math.floor(i / 7) % 7) - 3 }; stand(p, b, q.x + .5 + Math.sin(i), q.z + .5 + Math.cos(i)); hunt(g).spots.push(q); hunt(g).found(p, q, q.x + .5, q.z + .5); const k = g.zeds.list.length; if (k) { up++; most = Math.max(most, k); assert.ok(g.zeds.list.every(o => o.st === ZT.getup && ![ZS.brute, ZS.screamer, ZS.crawler].includes(o.kind as never) && Math.hypot(o.x - p.x, o.z - p.z) > 1.4), 'ลุกชิดคนขุดเกินไป'); } const L = boxes(g); assert.equal(L.length, 1); const c = g.conts.get(L[0])!; assert.ok(c.length > 2, 'กล่องเกือบเปล่า'); for (const o of c) sum.set(def(o.t).id, (sum.get(def(o.t).id) ?? 0) + o.n); g.delObj(+L[0].slice(1)); }
  console.log(`# ขุด ${N} หลุม มีตัวลุก ${(up / N * 100).toFixed(0)}% มากสุด ${most} ตัว ต่อหลุม: ${[...sum].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k} ${(n / N).toFixed(2)}`).join(' ')}`); assert.ok(up > N * .13 && up < N * .27); assert.ok(most === 2); g.opt.zed = 0; for (let i = 0; i < 60; i++) { g.zeds.list.length = 0; const q = { id: 900 + i, x, z }; hunt(g).spots.push(q); hunt(g).found(p, q, x + .5, z + .5); assert.equal(g.zeds.list.length, 0, 'ห้องไม่มีซอมบี้แต่ยังลุก'); for (const o of boxes(g)) g.delObj(+o.slice(1)); }
});
