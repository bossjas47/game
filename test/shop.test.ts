/** รถพุ่มพวง: ตารางมาเยือน ซื้อ ขาย สั่งของ หนีเมื่อโดนทำร้าย หลบซอมบี้ และบันทึก */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/server/game';
import { FL, MAP, angTo } from '../src/shared/const';
import { OBJS, VEHS } from '../src/shared/defs';
import { count } from '../src/shared/inv';
import { ITEMS, LOOT, T, def, type Item } from '../src/shared/items';
import type { S2C } from '../src/shared/net';
import { Rng } from '../src/shared/rng';
import { CATALOG, DRIVER, SH, TRUCK, buyAt, deposit, loadUp, priceOf, quality, sellFor, sellWhy, type ShopS } from '../src/shared/shop';
import type { Pl } from '../src/server/types';
import type { Bot } from './bots';
import { fort, join, kit, secs, solo } from './kit';

const last = <K extends S2C['k']>(b: Bot, k: K): Extract<S2C, { k: K }> | undefined => b.msgs.filter(m => m.k === k).at(-1) as Extract<S2C, { k: K }> | undefined;
const at = (g: Game): number => g.shop.st, view = (b: Bot): ShopS => last(b, 'shop')!.s, cash = (p: Pl): number => count(p.inv, 'baht'), said = (b: Bot, w: string): boolean => b.msgs.some(m => (m.k === 'msg' || m.k === 'chat') && m.m.includes(w));
function still(g: Game, h = 34): void { g.folk.next = g.plan.horde = g.plan.ghost = g.plan.supply = g.plan.siege = g.plan.heli = g.plan.rainAt = 1e9; g['rainTo'] = g.s.rain = 0; g.s.hour = h; g['hourN'] = Math.floor(h) + 1; g.gang.next = g.gang.raid = 1e9; g.shop.next = 1e9; }
/** ให้รถมาถึงและจอด แล้วพาทุกคนไปยืนข้างรถ */
function park(g: Game, ps: Pl[], h = 34): void {
  still(g, h); for (const p of ps) p.prot = g.time + 1e9; g.shop.come(); assert.equal(at(g), SH.come, 'รถไม่ยอมมา'); for (let i = 0; i < 90 && g.shop.st === SH.come; i++) secs(g, 1); assert.equal(at(g), SH.open, 'รถไม่ถึงที่จอด'); ps.forEach((p, i) => { p.x = g.shop.p.x + (i - ps.length / 2) * .3; p.z = g.shop.p.z; }); secs(g, .6);
}
/** เดินเวลาเร็วเฉพาะเรื่องของรถ */
function days(g: Game, hours: number, f: () => void): void { for (let i = 0; i < hours * 150; i++) { g.time += .5; g.s.hour += 1 / 150; if (g.s.hour > g.plan.siege + 9) g.plan.siege += 96; g.shop.update(.5); f(); } }

test('มาราวทุกสองวัน เฉพาะกลางวัน รอบแรกวันที่ 2 จอดราวสี่ชั่วโมง และไม่มาในคืนบุก', () => {
  const { g, b } = solo(); const got: { d: number; a: number; z: number }[] = []; let was = 0; g.folk.next = g.gang.next = g.gang.raid = 1e9;
  days(g, 14 * 24, () => { const s = g.shop.st; if (s === SH.open && was !== SH.open) got.push({ d: g.day, a: g.hod, z: 0 }); if (s !== SH.open && was === SH.open) got.at(-1)!.z = g.hod; if (s === SH.open) { assert.ok(g.hod > 8 && g.hod < 19.2, `จอดตอน ${g.hod}`); assert.ok(!g.base.on); } was = s; });
  assert.equal(got[0].d, 2); assert.ok(got.length >= 5 && got.length <= 8, `มา ${got.length} รอบ`); for (const q of got) { assert.ok(q.a > 8.5 && q.a < 15.6, `มาตอน ${q.a.toFixed(1)}`); assert.ok(q.z - q.a > 2.9 && q.z - q.a < 4.6, `อยู่นาน ${(q.z - q.a).toFixed(1)}`); } for (let i = 1; i < got.length; i++) assert.ok(got[i].d - got[i - 1].d >= 1 && got[i].d - got[i - 1].d <= 3, JSON.stringify(got)); void b;
});

test('จอดข้างทางที่เดินถึง ใกล้ธงฐานไม่เกิน 60 เมตร ไม่ทับของหรือรถ ขับเข้ามาตามถนนและออกไปจนลับตา', () => {
  for (const seed of [77, 5, 1234]) {
    const { g, p, b } = solo(0, seed); fort(g, [p]); still(g); const F = g.base.at()!; g.shop.come(); assert.equal(at(g), SH.come, `seed ${seed} รถไม่มา`); const v = g.shop.v, from = [v.x, v.z]; assert.ok(Math.hypot(v.x - p.x, v.z - p.z) > 30, 'โผล่ใกล้เกินไป'); let far = 0, lx = v.x, lz = v.z;
    for (let i = 0; i < 1600 && g.shop.st === SH.come; i++) { secs(g, .05); const d = Math.hypot(v.x - lx, v.z - lz); assert.ok(d < .8, `รถกระโดด ${d}`); far += d; lx = v.x; lz = v.z; const f = g.w.floor[Math.floor(v.z) * MAP + Math.floor(v.x)]; assert.ok(f !== FL.water && !g.w.bld[Math.floor(v.z) * MAP + Math.floor(v.x)], 'รถวิ่งทะลุบ้านหรือลงน้ำ'); }
    assert.equal(at(g), SH.open, `seed ${seed} รถไม่ถึง`); assert.ok(far > 20); assert.ok(Math.hypot(v.x - F[0], v.z - F[1]) <= 60, 'จอดไกลฐาน'); assert.equal(g.w.indoor(v.x, v.z), 0); for (const q of g.vehs.values()) assert.ok(Math.hypot(q.x - v.x, q.z - v.z) > 2.6, 'จอดทับรถคันอื่น'); assert.ok(g.zeds.open(Math.floor(g.shop.p.x), Math.floor(g.shop.p.z))); assert.ok(said(b, 'รถพุ่มพวงจอดขายของใกล้ฐาน')); assert.equal(view(b).st, SH.open); assert.ok(b.msgs.some(m => m.k === 'v' && m.v.id === TRUCK)); assert.ok(!g.vehs.has(TRUCK), 'รถต้องขับหรือค้นไม่ได้');
    g.s.hour = g.shop.to + .01; for (let i = 0; i < 120 && at(g) !== SH.away; i++) secs(g, 1); assert.equal(at(g), SH.away, 'รถไม่ออกไป'); assert.ok(b.msgs.some(m => m.k === 'v-' && m.id === TRUCK)); assert.ok(g.shop.next > g.hour + 24); assert.ok(from.length === 2);
  }
});

test('ซื้อ: จ่ายเงินครบ ของลดจากรถ หลายคนกดซื้อพร้อมกันไม่มีของหรือเงินงอก', () => {
  const { g, p, b } = solo(), c = join(g, 'เพื่อนหนึ่ง', 1), d = join(g, 'เพื่อนสอง', 2), ps = [p, c.p, d.p], bs = [b, c.b, d.b]; park(g, ps); for (const q of ps) { kit(g, q, ['baht', 5000]); q.eq = { main: 0, head: 0, body: 0, bag: 0 }; } const t = T('rice'); g.shop.l = [[t, 7], [T('nails'), 50]]; const one = buyAt(t, g.shop.k), sum = 15000, purse = g.shop.cash;
  for (const q of bs) for (let i = 0; i < 4; i++) q.cmd({ k: 'shop', o: 'buy', t, n: 1 }); secs(g, .2); const all = ps.reduce((n, q) => n + count(q.inv, 'rice'), 0) + [...g.items.values()].filter(i => i.t === t).reduce((n, i) => n + i.n, 0); assert.equal(all, 7, 'ข้าวสารต้องขายได้ 7 ถุงพอดี'); assert.equal(g.shop.l[0][1], 0); assert.equal(ps.reduce((n, q) => n + cash(q), 0), sum - 7 * one); assert.equal(g.shop.cash - purse, 7 * one); assert.equal(view(b).l[0][1], 0);
  kit(g, p, ['baht', one + 3]); g.shop.l = [[t, 9]]; b.cmd({ k: 'shop', o: 'buy', t, n: 9 }); secs(g, .2); assert.equal(count(p.inv, 'rice'), 1, 'ซื้อได้เท่าที่มีเงิน'); assert.equal(cash(p), 3); b.cmd({ k: 'shop', o: 'buy', t, n: 1 }); secs(g, .2); assert.equal(count(p.inv, 'rice'), 1); assert.ok(said(b, 'เงินไม่พอ'));
  for (const n of [-5, 1e9, NaN, 'x']) b.cmd({ k: 'shop', o: 'buy', t: 'x', n }); b.cmd({ k: 'shop', o: 'buy', t: -1, n: 1 }); b.cmd({ k: 'shop', o: 'buy', t: 99999, n: 1 }); secs(g, .2); assert.equal(cash(p), 3); p.x += 30; kit(g, p, ['baht', 900]); b.cmd({ k: 'shop', o: 'buy', t, n: 1 }); secs(g, .2); assert.equal(cash(p), 900, 'อยู่ไกลซื้อไม่ได้');
});

test('ขาย: ราคาตามสภาพและความสด ของเน่าไม่รับ ของที่อยากได้ให้สองเท่าเท่าที่ขาด กดซ้ำไม่ได้เงินซ้ำ', () => {
  const { g, p, b } = solo(); park(g, [p]); kit(g, p, ['corn', 6], ['scrap', 10], ['egg', 8], ['machete', 1], ['machete', 1]); p.eq = { main: 0, head: 0, body: 0, bag: 0 }; const [corn, scrap, egg, m1, m2] = p.inv; g.shop.w = [[T('corn'), 4]]; g.shop.cash = 3000; const h = g.hour, want = sellFor(corn, 6, h, 4); assert.equal(want, Math.floor(priceOf(corn.t) * .5 * (6 + 4)));
  for (let i = 0; i < 3; i++) b.cmd({ k: 'shop', o: 'sell', u: corn.u, n: 6 }); secs(g, .2); assert.equal(cash(p), want); assert.equal(count(p.inv, 'corn'), 0); assert.equal(g.shop.w[0][1], 0); assert.equal(g.shop.cash, 3000 - want);
  b.cmd({ k: 'shop', o: 'sell', u: scrap.u, n: 4 }); secs(g, .2); assert.equal(count(p.inv, 'scrap'), 6); assert.equal(cash(p), want + 40); egg.f = h - 9999; const c0 = cash(p); b.cmd({ k: 'shop', o: 'sell', u: egg.u, n: 8 }); secs(g, .2); assert.equal(cash(p), c0); assert.equal(count(p.inv, 'egg'), 8); assert.ok(said(b, 'เน่า'));
  m2.c = 5; assert.ok(sellFor(m2, 1, h) < sellFor(m1, 1, h) * .5, 'ของใกล้พังต้องถูกกว่า'); p.eq.main = m1.u; b.cmd({ k: 'shop', o: 'sell', u: m1.u, n: 1 }); secs(g, .2); assert.ok(p.inv.includes(m1), 'ของในมือห้ามขาย'); p.eq.main = 0; g.shop.cash = 5; b.cmd({ k: 'shop', o: 'sell', u: m1.u, n: 1 }); secs(g, .2); assert.ok(p.inv.includes(m1)); assert.ok(said(b, 'เงินในรถไม่พอ'));
  assert.ok(sellWhy(g.item('q_coil'), h)); assert.ok(sellWhy(g.item('baht', 50), h)); assert.equal(sellWhy(g.item('fish'), h), ''); const half = g.item('grillfish'); half.f = h - def(half.t).spoil! / 2; assert.ok(quality(half, h) > .6 && quality(half, h) < .8);
});

test('ซื้อมาขายคืนไม่มีทางได้กำไร และของทุกอย่างมีราคาสมเหตุผล', () => {
  for (const [t, d] of ITEMS.entries()) { assert.ok(Number.isInteger(priceOf(t)) && priceOf(t) >= 0 && priceOf(t) < 9000, d.id); if (!priceOf(t) || d.cat === 'quest') continue; const it: Item = { u: 1, t, n: 1, ...(d.uses ? { c: d.uses } : {}), f: 0 }; for (const n of [1, 5]) assert.ok(sellFor({ ...it, n }, n, 0, n) <= buyAt(t, 1) * n, `${d.id} ซื้อแล้วขายคืนได้กำไร`); }
  for (let i = 1; i < 60; i++) { const q = loadUp(new Rng(i * 97)); assert.ok(q.l.length >= 15 && q.l.length <= 20, `${q.l.length} รายการ`); assert.equal(new Set(q.l.map(o => o[0])).size, q.l.length); assert.ok(q.w.length >= 2 && q.w.length <= 3); assert.ok(q.w.every(o => !q.l.some(e => e[0] === o[0]))); assert.ok(q.l.every(o => o[1] > 0 && o[0] !== T('baht'))); } assert.notDeepEqual(loadUp(new Rng(1)).l, loadUp(new Rng(2)).l);
  for (const k of ['cash', 'corpse', 'drawer']) assert.ok(LOOT[k].t.some(r => r[0] === 'baht'), k); assert.equal(def(T('baht')).w, 0);
});

test('สั่งของ: มัดจำวันนี้ รอบหน้ามาพร้อมรถ จ่ายที่เหลือแล้วได้ของชิ้นเดียว', () => {
  const { g, p, b } = solo(); park(g, [p]); const t = T('serum'), v = buyAt(t, 1), d = deposit(v); assert.ok(CATALOG.includes(t)); kit(g, p, ['baht', d - 1]); b.cmd({ k: 'shop', o: 'order', t }); secs(g, .2); assert.equal(g.shop.o.length, 0); kit(g, p, ['baht', v + 10]); b.cmd({ k: 'shop', o: 'order', t: T('rice') }); b.cmd({ k: 'shop', o: 'order', t }); secs(g, .2); assert.equal(cash(p), v + 10 - d); assert.deepEqual([g.shop.o.length, g.shop.o[0].ok], [1, false]);
  b.cmd({ k: 'shop', o: 'take', t }); secs(g, .2); assert.equal(count(p.inv, 'serum'), 0, 'ของยังไม่มา'); const s = JSON.parse(g.save()); assert.equal(s.shop.o.length, 1); g.shop.leave(); for (let i = 0; i < 120 && at(g) !== SH.away; i++) secs(g, 1); assert.equal(at(g), SH.away);
  park(g, [p], 82); assert.ok(g.shop.o[0].ok); assert.ok(said(b, 'ของที่สั่งไว้มาแล้ว')); for (let i = 0; i < 3; i++) b.cmd({ k: 'shop', o: 'take', t }); secs(g, .2); assert.equal(count(p.inv, 'serum'), 1); assert.equal(cash(p), 10); assert.equal(g.shop.o.length, 0); for (let i = 0; i < 4; i++) { kit(g, p, ['baht', 9000]); b.cmd({ k: 'shop', o: 'order', t: CATALOG[i] }); secs(g, .1); } assert.equal(g.shop.o.length, 2, 'สั่งค้างได้คนละสองอย่าง');
});

test('บันทึกตอนรถจอดอยู่แล้วเปิดใหม่ ของ เงิน ของสั่ง และเวลาออกยังเหมือนเดิม เซฟเก่าไม่มีส่วนนี้ก็เปิดได้', () => {
  const { g, p, b } = solo(); park(g, [p]); kit(g, p, ['baht', 3000]); b.cmd({ k: 'shop', o: 'buy', t: g.shop.l[0][0], n: 2 }); b.cmd({ k: 'shop', o: 'order', t: T('walkie') }); secs(g, .2); const a = JSON.parse(g.save()), g2 = new Game('BASE', 1, JSON.stringify(a)), c = JSON.parse(g2.save()); assert.deepEqual(c.shop, a.shop); assert.equal(g2.shop.st, SH.open); assert.equal(cash([...g2.pls.values()][0]), cash(p)); assert.deepEqual(g2.shop.l, g.shop.l);
  delete a.shop; const old = new Game('BASE', 1, JSON.stringify(a)); assert.equal(old.shop.st, SH.away); assert.ok(old.shop.next > old.hour + 1 && old.shop.next < old.hour + 48); assert.equal(old.seed, g.seed); for (const bad of [5, 'x', { at: [1, 2], l: 7, o: [{ t: 9999, p: 1 }], n: 'q' }, { at: [1e9, 0, 0] }, { next: null, l: [[99999, 2], [3]], at: [200, 200, 0] }]) { const q = new Game('BASE', 1, JSON.stringify({ ...a, shop: bad })); assert.equal(q.seed, g.seed, JSON.stringify(bad)); secs(q, .2); }
});

test('โดนผู้เล่นทำร้ายแล้วขับหนี ไม่มีของตก รอบหน้าขายแพงขึ้น แล้วค่อย ๆ ลดลง', () => {
  const { g, p, b } = solo(); park(g, [p]); const n = g.items.size, s = g.shop; kit(g, p, ['machete', 1]); p.eq.main = p.inv[0].u; p.x = s.p.x + Math.sin(s.p.a) * 1; p.z = s.p.z + Math.cos(s.p.a) * 1; p.a = angTo(s.p.x - p.x, s.p.z - p.z); b.cmd({ k: 'atk', a: p.a }); secs(g, 1.2); assert.equal(at(g), SH.go, 'ต้องขับหนี'); assert.ok(s.k > 1.3); assert.ok(said(b, 'ตกใจหนีไป')); assert.equal(g.items.size, n); assert.equal(s.p.s.hp, 100); for (let i = 0; i < 120 && at(g) !== SH.away; i++) secs(g, 1); const k = s.k; park(g, [p], 106); assert.ok(s.k > 1 && s.k < k); assert.ok(buyAt(T('rice'), s.k) > buyAt(T('rice'), 1));
  kit(g, p, ['pistol', 1], ['ammo9', 20]); p.inv[0].c = 12; p.eq.main = p.inv[0].u; p.a = angTo(s.v.x - p.x, s.v.z - p.z); b.cmd({ k: 'atk', a: p.a }); secs(g, .6); assert.equal(at(g), SH.go);
});

test('ซอมบี้เข้าใกล้ปิดผ้าใบ ซื้อขายไม่ได้ ไล่ไปแล้วเปิดต่อ ปิดเพลงได้ และตีซอมบี้ข้างรถไม่นับว่าทำร้าย', () => {
  const { g, p, b } = solo(); park(g, [p]); const s = g.shop, z = g.zeds.add(0, s.v.x + 4, s.v.z + 1, {}); secs(g, 1.2, true); assert.ok(s.shut); assert.ok(!s.out); kit(g, p, ['baht', 500], ['machete', 1]); b.cmd({ k: 'shop', o: 'buy', t: s.l[0][0], n: 1 }); secs(g, .2, true); assert.equal(cash(p), 500); p.eq.main = p.inv[1].u; p.a = angTo(s.v.x - p.x, s.v.z - p.z); b.cmd({ k: 'atk', a: p.a }); secs(g, 1, true); assert.equal(at(g), SH.open, 'ตีตอนมีซอมบี้อยู่ใกล้ห้ามนับ'); g.zeds.drop(z); secs(g, 4.5); assert.ok(!s.shut && s.out);
  assert.equal(s.mute, false); b.cmd({ k: 'shop', o: 'mute' }); secs(g, .2); assert.ok(s.mute); assert.ok(view(b).mute); b.cmd({ k: 'op', o: 'npc', id: DRIVER, op: 'talk' }); secs(g, 3.2); b.cmd({ k: 'op', o: 'npc', id: DRIVER, op: 'talk' }); secs(g, .2); assert.ok(b.msgs.filter(m => m.k === 'chat' && m.id === DRIVER).length >= 2); assert.ok(b.snap!.ps.some(q => q.id === DRIVER), 'ต้องเห็นคนขับยืนอยู่'); assert.ok(b.snap!.vs.some(q => q.id === TRUCK), 'ต้องเห็นรถ');
});

test('ปิดกติการถพุ่มพวงกลางคันแล้วรถไปเลยและไม่มาอีก คืนบุก น้ำท่วม และโจรปล้นก็ไม่มา', () => {
  const { g, p } = solo(); park(g, [p]); g.opt.shop = false; secs(g, 1.2); assert.equal(at(g), SH.go); for (let i = 0; i < 120 && at(g) !== SH.away; i++) secs(g, 1); assert.equal(at(g), SH.away); g.s.hour = 82; g.shop.next = 82; secs(g, 1.2); assert.equal(at(g), SH.away); assert.ok(g.shop.next > 100); g.opt.shop = true;
  g.plan.siege = g.hour + 1; g.shop.next = g.hour; secs(g, 1.2); assert.equal(at(g), SH.away, 'ใกล้คืนบุกห้ามมา'); assert.ok(g.shop.next > g.hour); g.plan.siege = 1e9; g.gang.warned = true; assert.equal(g.shop.why(), 'gang'); g.gang.warned = false; assert.equal(g.shop.why(), ''); const q = g.shop.spot()[0]; g.s.tide = { l: 220, d: 0, x: 0, z: 0, p: 3, at: 0, m: 220 }; assert.equal(g.shop.why(q[0], q[1]), 'flood'); assert.ok(g.shop.spot().every(o => g.shop.why(o[0], o[1]) === ''));
});

test('เลขรถและคนขับไม่ชนกับใคร และรถไม่โผล่ในเซฟเป็นรถของเมือง', () => {
  const { g, p } = solo(); assert.ok([...g.vehs.keys()].every(i => i !== TRUCK && i < 241)); assert.ok(![...g.pls.keys()].includes(DRIVER)); park(g, [p]); const d = JSON.parse(g.save()); assert.ok(d.vehs.every((v: { id: number }) => v.id !== TRUCK)); assert.ok(d.pls.every((q: { id: number }) => q.id !== DRIVER)); assert.equal(VEHS[g.shop.v.k].id, 'pickup'); void OBJS;
});

test('ซอมบี้เดินอ้อมรถที่จอดอยู่ ไม่ทะลุตัวรถ', () => {
  const { g, p } = solo(); park(g, [p]); const v = g.shop.v, d = VEHS[v.k], s = Math.sin(v.a), c = Math.cos(v.a), D = d.hl + 1.3, z = g.zeds.add(0, v.x - s * D, v.z - c * D, {}); p.x = v.x + s * D; p.z = v.z + c * D; p.prot = 0; let near = 99; /* ตัวเดินช้าสุดใช้เวลาอ้อมเกือบครึ่งนาที */ for (let i = 0; i < 1100 && near > 1.3; i++) { p.s.hp = 100; p.a = v.a; g.zeds.list = [z]; if (i % 20 === 0) g.zeds.noise(p.x, p.z, 20, 3); g.tick(); const dx = z.x - v.x, dz = z.z - v.z; assert.ok(Math.abs(dx * c - dz * s) > d.hw * .9 || Math.abs(dx * s + dz * c) > d.hl * .93, `จมอยู่ในรถตอนรอบที่ ${i}`); near = Math.hypot(z.x - p.x, z.z - p.z); } assert.ok(near < 1.4, `อ้อมไปไม่ถึง เหลือ ${near.toFixed(1)}`);
});
