/** เสื้อชูชีพ เต็นท์พกพา และกีตาร์ */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/client/world';
import { Game } from '../src/server/game';
import type { Conn, Pl } from '../src/server/types';
import { FL, MAP, SPEED } from '../src/shared/const';
import { ACT3 } from '../src/shared/gear/acts';
import { PTENT, SWIM, deep, tentAt } from '../src/shared/gear/camp';
import { T } from '../src/shared/items';
import { decodeSnap, encodeMove, type S2C } from '../src/shared/net';
import { SIG } from '../src/shared/sig';
import { idx, type Obj } from '../src/shared/world';
import { ZT } from '../src/shared/zombies';
import type { Bot } from './bots';
import { heal, join, kit, open, secs, solo } from './kit';

const told = (b: Bot): string[] => b.msgs.flatMap(m => (m.k === 'msg' ? [m.m] : [])), has = (p: Pl, id: string): number => p.inv.reduce((n, i) => n + (i.t === T(id) ? i.n : 0), 0);
/** เครื่องผู้เล่นตัวจริง (Sim) ต่อกับเซิร์ฟเวอร์ผ่านสายที่หน่วงเที่ยวละ lag วินาที */
function phone(g: Game, name: string, lag: number): { s: Sim; p: Pl; tps: () => number; step: (mx?: number, mz?: number, run?: boolean) => void } {
  const up: [number, string | Uint8Array][] = [], down: [number, string | Uint8Array][] = []; let tp = 0; const c: Conn = { send: d => down.push([g.time + lag, d]), close: () => { /* จำลอง */ } }, no = (): void => { /* ไม่มีจอ */ };
  const s = new Sim(d => up.push([g.time + lag, d]), { msg: (m: S2C) => { if (m.k === 'tp') tp++; }, ready: no, edge: no, obj: no, item: no, crop: no, world: no }), post = (): void => { while (up.length && up[0][0] <= g.time) g.message(c, up.shift()![1]); while (down.length && down[0][0] <= g.time) { const d = down.shift()![1]; if (typeof d === 'string') for (const m of JSON.parse(d) as S2C[]) s.msg(m); else s.snap(decodeSnap(d)); } };
  g.connect(c); up.push([g.time, JSON.stringify({ k: 'join', v: SIG, name, prof: 1, look: { skin: 0, hair: 0, style: 1 } })]);
  const step = (mx = 0, mz = 0, run = false): void => { for (let i = 0; i < 3; i++) { s.frame(1 / 60); s.walk(1 / 60, mx, mz, { run, sneak: false, aim: false, face: null }); } post(); g.tick(); post(); };
  for (let i = 0; i < 20; i++) step(); tp = 0; return { s, p: [...g.pls.values()].find(q => q.name === name)!, tps: () => tp, step };
}
/** แถวที่แม่น้ำว่ายข้ามได้: สองฝั่งโล่งฝั่งละหลายช่อง คืน [ฝั่งซ้าย, ฝั่งขวา, แถว] */
function ford(g: Game, from = 150): [number, number, number] {
  const w = g.w, free = (x: number, z: number): boolean => { const i = idx(x, z); return w.floor[i] !== FL.water && w.floor[i] !== FL.paddy && !w.block[i] && !w.at[i]?.length && !w.kN[i] && !w.kW[i] && !w.bld[i]; };
  for (let z = from; z < 500; z++) { const a = w.river.a[z], b = a + w.river.w[z]; let ok = true; for (let k = 0; k < 5 && ok; k++) for (const j of [-1, 0, 1]) if (!free(a - 1 - k, z + j) || !free(b + k, z + j)) { ok = false; break; } for (let x = a; x < b && ok; x++) if (!deep(w, x + .5, z + .5)) ok = false; if (ok) return [a, b, z]; } throw new Error('ไม่มีที่ข้ามน้ำ');
}
const put = (g: Game, p: Pl, x: number, z: number): void => { p.x = x; p.z = z; g.to(p, { k: 'tp', x, z }); };
const wear = (g: Game, p: Pl, ...more: [string, number][]): void => { kit(g, p, ['lifevest', 1], ...more); p.eq.body = p.inv[0].u; heal(p); };
const calmly = (g: Game): void => { g.zeds.list.length = 0; g.zeds.by.clear(); };

// ───────── เสื้อชูชีพ ─────────
test('เสื้อชูชีพ: ว่ายข้ามแม่น้ำได้ ช้า เปียก และขึ้นอีกฝั่งโดยไม่ถูกดึงกลับ', () => {
  const g = new Game('CAMP', 77), { s, p, tps, step } = phone(g, 'นักว่าย', .06), [a, b, z] = ford(g); g.s.hour = 34; g.s.rain = 0; p.prot = g.time + 1e9; wear(g, p, ['hammer', 1]); p.eq.main = p.inv[1].u; put(g, p, a - 2.5, z + .5); for (let i = 0; i < 10; i++) { calmly(g); step(); }
  assert.ok(Math.abs(s.x - (a - 2.5)) < .2); const n0 = tps(); let t = 0, wet = 0, act = 0, top = 0, last = s.x; while (s.x < b + 1.2 && t < 60 * 20) { calmly(g); step(1, 0, true); t++; if (deep(g.w, p.x, p.z)) { wet++; if (s.kit.act() === ACT3.swim && s.pls.get(p.id)?.s.act === ACT3.swim) act++; if (wet > 20 && s.kit.camp.wet) top = Math.max(top, (s.x - last) * 20); } last = s.x; }
  assert.ok(s.x >= b + 1.2, 'ข้ามถึงอีกฝั่ง'); assert.equal(tps(), n0, 'ไม่มีการดึงตำแหน่งกลับ'); assert.ok(Math.abs(p.x - s.x) < .8); assert.ok(act > wet * .6, `เห็นท่าว่ายน้ำ ${act}/${wet}`); const v = SPEED.walk * .45; assert.ok(top < v * 1.25 && top > v * .6, `เร็ว ${top.toFixed(2)} เมตรต่อวินาที`); assert.equal(p.s.wt > 90, true); console.log(`# ข้ามแม่น้ำกว้าง ${b - a} ม. อยู่ในน้ำ ${(wet / 20).toFixed(1)} วิ แรงเหลือ ${p.s.st.toFixed(0)} ตัวเหลือ ${p.s.bt.toFixed(2)} องศา`);
  for (let i = 0; i < 20; i++) { calmly(g); step(); } assert.equal(s.kit.act(), 0); assert.equal(g.gear!.act(p), 0);
});
test('ไม่ใส่เสื้อชูชีพ: เดินลงน้ำลึกไม่ได้ ส่งตำแหน่งปลอมมาก็ไม่ได้', () => {
  const g = new Game('CAMP', 77), { s, p, step } = phone(g, 'คนเดินดิน', .06), [a, , z] = ford(g); g.s.hour = 34; p.prot = g.time + 1e9; kit(g, p, ['lifevest', 1]); heal(p); put(g, p, a - 1.5, z + .5); for (let i = 0; i < 100; i++) { calmly(g); step(1, 0); } assert.ok(s.x < a && p.x < a, 'หยุดที่ริมตลิ่ง');
  const { g: g2, p: q, b } = solo(); q.prot = g2.time + 1e9; kit(g2, q, ['lifevest', 1]); q.x = a - .4; q.z = z + .5; for (let i = 0; i < 20; i++) { b.send(encodeMove(a + .3 + i * .05, z + .5, 1.57, 0)); secs(g2, .1); } assert.ok(!deep(g2.w, q.x, q.z)); assert.ok(b.tps > 0);
});
test('ในน้ำ: ถอด ทิ้ง ให้ เก็บเสื้อไม่ได้ ใช้ของและสู้ไม่ได้ แต่ขึ้นเรือได้', () => {
  const { g, p, b } = solo(), { p: q } = join(g, 'เพื่อน'), [a, , z] = ford(g); g.s.hour = 34; for (const r of [p, q]) { r.prot = g.time + 1e9; } wear(g, p, ['water', 1], ['hammer', 1], ['rag', 6]); p.eq.main = p.inv[2].u; q.x = a - .5; q.z = z + .5; p.x = a + 1.2; p.z = z + .5; secs(g, .2); const u = p.eq.body, before = JSON.stringify(p.inv.map(i => [i.u, i.t, i.n]));
  assert.equal(g.gear!.act(p), ACT3.swim); for (const m of [{ k: 'use', u }, { k: 'eq', s: 'body', u: 0 }, { k: 'eq', s: 'body', u }, { k: 'drop', u, n: 1 }, { k: 'give', to: q.id, u, n: 1 }, { k: 'put', u, n: 1 }]) { b.msgs.length = 0; b.cmd(m); secs(g, 1.3); assert.equal(p.eq.body, u, m.k); assert.ok(told(b).some(t => t.includes('ถอดเสื้อชูชีพไม่ได้')), `${m.k} ต้องบอกเหตุผล`); }
  for (const m of [{ k: 'use', u: p.inv[1].u }, { k: 'eq', s: 'main', u: 0 }, { k: 'drop', u: p.inv[2].u, n: 1 }, { k: 'craft', id: 'bandage' }, { k: 'light' }, { k: 'emote', e: 0 }, { k: 'atk', a: 0 }, { k: 'shove', a: 0 }, { k: 'gear', o: 'strum', on: 1 }]) { b.msgs.length = 0; b.cmd(m); secs(g, 1.3); assert.ok(told(b).some(t => t.includes('ว่ายน้ำอยู่')), `${m.k} ต้องบอกเหตุผล`); }
  assert.equal(JSON.stringify(p.inv.map(i => [i.u, i.t, i.n])), before); assert.equal(p.job, null); assert.ok(deep(g.w, p.x, p.z), 'ยังอยู่ในน้ำ');
  const boat = [...g.vehs.values()].find(v => v.k && g.w.isWater(Math.floor(v.x), Math.floor(v.z))); assert.ok(boat, 'มีเรือในแม่น้ำ'); p.x = boat.x + .9; p.z = boat.z; if (!deep(g.w, p.x, p.z)) p.x = boat.x - .9; secs(g, .1); assert.ok(deep(g.w, p.x, p.z)); b.cmd({ k: 'op', o: 'veh', id: boat.id, op: 'seat:0' }); secs(g, 3); assert.equal(p.veh, boat.id, 'ปีนขึ้นเรือจากในน้ำได้'); assert.equal(g.gear!.act(p), 0);
});
test('ลอยไม่ได้แล้วกลางน้ำ: เสื้อหาย หมดสติ หรือตาย กลับไปอยู่ฝั่งเดิม ไม่มีใครจม', () => {
  const { g, p } = solo(), [a, , z] = ford(g); g.s.hour = 34; p.prot = g.time + 1e9; const swim = (): void => { wear(g, p, ['rag', 3]); p.down = 0; p.x = a - .6; p.z = z + .5; secs(g, .1); p.x = a + 2.5; secs(g, .2); assert.ok(deep(g.w, p.x, p.z)); assert.equal(p.s.wt, 100); };
  swim(); p.inv.splice(0, 1); secs(g, .1); assert.ok(!deep(g.w, p.x, p.z)); assert.ok(Math.hypot(p.x - a + .6, p.z - z - .5) < .1, 'กลับไปที่แห้งล่าสุด');
  swim(); p.prot = 0; g.opt.infect = false; g.hurt(p, 500, 'bleed', 'ทดสอบ', p.x, p.z); secs(g, .1); assert.ok(p.down > 0 || p.dead); assert.ok(!deep(g.w, p.x, p.z), 'หมดสติแล้วลอยมาติดฝั่ง');
  p.down = .01; secs(g, 1); assert.ok(p.dead); const c = [...g.corpses.values()].find(q => q.p); assert.ok(c && !deep(g.w, c.x, c.z), 'ศพกับของอยู่บนฝั่ง');
});
test('หลุดกลางน้ำแล้วต่อใหม่ว่ายต่อได้ เปิดเซฟแล้วอยู่บนฝั่ง', () => {
  const g = new Game('CAMP', 77); const { b, p } = join(g, 'นักว่าย'); const [a, , z] = ford(g); g.s.hour = 34; p.prot = g.time + 1e9; wear(g, p); p.x = a - .6; p.z = z + .5; secs(g, .1); p.x = a + 2.5; secs(g, .3); const conn = p.conn!, x = p.x; void b; g.disconnect(conn); secs(g, 1); assert.equal(p.x, x, 'ลอยอยู่ที่เดิมระหว่างหลุด');
  const msgs: S2C[] = [], c: Conn = { send: d => { if (typeof d === 'string') msgs.push(...(JSON.parse(d) as S2C[])); }, close: () => { /* จำลอง */ } }; g.connect(c); g.message(c, JSON.stringify({ k: 'join', v: SIG, name: p.name, token: p.token, prof: 0, look: { skin: 0, hair: 0, style: 1 } })); secs(g, .3); const hi = msgs.find(m => m.k === 'hi'); assert.ok(hi && hi.k === 'hi' && Math.abs(hi.x - x) < .01); assert.ok(p.conn && deep(g.w, p.x, p.z) && p.inv.length === 1); assert.equal(g.gear!.act(p), ACT3.swim);
  const s1 = g.save(), g2 = new Game('CAMP', 77, s1), q = [...g2.pls.values()][0]; assert.ok(!deep(g2.w, q.x, q.z), 'โหลดเซฟแล้วยืนบนฝั่ง'); assert.ok(Math.hypot(q.x - x, q.z - z) < 12); assert.equal(q.inv.length, 1);
});
test('แช่น้ำนานแล้วหนาว ข้ามแป๊บเดียวไม่เป็นไร แรงหมดก็ไม่จม', () => {
  const { g, p, b } = solo(), [a, , z] = ford(g); p.prot = g.time + 1e9; const soak = (hour: number, s: number): number => { g.s.hour = hour; g.s.rain = 0; (g as unknown as { rainTo: number }).rainTo = 0; wear(g, p); p.s.bt = 36.8; p.x = a - .6; p.z = z + .5; secs(g, .1); p.x = a + 2.5; for (let i = 0; i < s; i++) { p.s.hp = 100; secs(g, 1); } return p.s.bt; };
  const quick = soak(34, 20), day = soak(34, 100); b.msgs.length = 0; const night = soak(47, 100); console.log(`# ตัวเหลือ ${quick.toFixed(2)} (กลางวัน 20 วิ) ${day.toFixed(2)} (กลางวัน 100 วิ) ${night.toFixed(2)} (กลางคืน 100 วิ)`); assert.ok(quick > 36.2 && quick < 36.79); assert.ok(day < 36 && day > 35.1); assert.ok(night < 35.4 && night < day); assert.ok(told(b).some(t => t.includes('หนาวจนตัวสั่น')));
  g.s.hour = 34; wear(g, p); p.s.st = 5; for (let i = 0; i < 20 * 20; i++) { p.spd = 1; g.zeds.list.length = 0; g.tick(); } assert.ok(p.s.st < 1, 'ว่ายแล้วแรงลด'); assert.ok(deep(g.w, p.x, p.z) && !p.dead && !p.down); secs(g, 10); assert.ok(p.s.st > 8, 'ลอยนิ่งแล้วแรงค่อย ๆ คืน');
});
test('ซอมบี้ไม่ลงน้ำตาม และมองคนว่ายน้ำไม่ค่อยเห็น', () => {
  const { g, p } = solo(), [a, , z] = ford(g); g.s.hour = 47; p.prot = 0; wear(g, p); p.x = a - .6; p.z = z + .5; secs(g, .1); p.x = a + 3.2; secs(g, .1); g.opt.infect = false;
  const far = g.zeds.add(0, a - 2.5, z + .5, { st: ZT.idle }), sp = far.sp; far.a = Math.PI / 2; far.sp = 0; for (let i = 0; i < 80; i++) { far.x = a - 2.5; far.a = Math.PI / 2; g.tick(); } assert.notEqual(far.tgt, p.id, 'กลางคืนห่างหกเมตรมองไม่เห็น'); far.sp = sp; far.tgt = p.id; far.gx = p.x; far.gz = p.z; far.mem = 9; for (let i = 0; i < 600; i++) { p.s.hp = 100; for (const q of [...g.zeds.list]) if (q !== far) g.zeds.drop(q); g.tick(); assert.ok(!deep(g.w, far.x, far.z)); } assert.equal(p.s.w.length, 0); assert.ok(deep(g.w, p.x, p.z));
});

// ───────── เต็นท์พกพา ─────────
const tents = (g: Game): Obj[] => [...g.w.objs.values()].filter(o => o.t === PTENT);
/** กลางที่โล่ง กลางคืน ฝนตก มีเต็นท์ในเป้ */
function field(...more: [string, number][]): { g: Game; p: Pl; b: Bot; x: number; z: number } { const { g, p, b } = solo(), [x, z] = open(g, p, 7); g.s.hour = 46; p.prot = g.time + 1e9; kit(g, p, ['tentkit', 1], ...more); heal(p); secs(g, .2); return { g, p, b, x, z }; }
const pitch = (g: Game, b: Bot, x: number, z: number, r = 0): void => { b.cmd({ k: 'build', id: 'ptent', x: x + 1, z, r }); secs(g, 3.4); };
const op = (b: Bot, o: Obj, k: string): void => b.cmd({ k: 'op', o: 'obj', id: o.id, op: k });

test('เต็นท์: กางจากเป้ นอนแห้งและอุ่นกลางฝน เก็บแล้วกลับเข้าเป้หนึ่งหลังเท่าเดิม', () => {
  const { g, p, b, x, z } = field(); pitch(g, b, x, z); assert.equal(tents(g).length, 1); assert.equal(has(p, 'tentkit'), 0); const o = tents(g)[0]; (g as unknown as { rainTo: number }).rainTo = 1; g.s.rain = 1; p.s.wt = 60; p.s.bt = 36; p.s.re = 30; op(b, o, 'sleep'); secs(g, .2); assert.ok(p.sleep); assert.ok(g.gear!.roof(p)); assert.ok(Math.hypot(p.x - o.x - 1, p.z - o.z - 1) < .6);
  const wt = p.s.wt, bt = p.s.bt; for (let i = 0; i < 60 && p.sleep; i++) { g.s.rain = 1; secs(g, .1); } assert.ok(p.s.wt < wt - 5, `แห้งขึ้น ${wt.toFixed(0)} → ${p.s.wt.toFixed(0)}`); assert.ok(p.s.bt > bt, 'อุ่นขึ้น'); assert.ok(p.s.re > 30.5);
  b.msgs.length = 0; b.cmd({ k: 'wake' }); secs(g, .2); assert.ok(!p.sleep); assert.ok(!g.gear!.roof(p)); assert.ok(Math.hypot(p.x - x - .5, p.z - z - .5) < .5, 'ลุกมายืนที่เดิม'); g.s.rain = 1; const w2 = p.s.wt; for (let i = 0; i < 30; i++) { g.s.rain = 1; secs(g, .1); } assert.ok(p.s.wt > w2, 'ออกมาข้างนอกก็เปียก');
  op(b, o, 'tentup'); secs(g, 1); assert.equal(tents(g).length, 1, 'ยังเก็บไม่เสร็จ'); secs(g, 2); assert.equal(tents(g).length, 0); assert.equal(has(p, 'tentkit'), 1);
});
test('เต็นท์: คนสองคนกดเก็บพร้อมกันได้เต็นท์หลังเดียว มีคนนอนอยู่เก็บไม่ได้ นอนได้สองคนคนละฝั่ง', () => {
  const { g, p, b, x, z } = field(), { p: q, b: c } = join(g, 'เพื่อน'), { p: r, b: d } = join(g, 'คนที่สาม'); for (const k of [q, r]) { k.prot = g.time + 1e9; k.inv = []; heal(k); k.x = x + .5; k.z = z + 1.5; } pitch(g, b, x, z); const o = tents(g)[0]; assert.ok(o); q.x = r.x = x + .4; for (const k of [p, q, r]) k.s.re = 40;
  op(b, o, 'sleep'); secs(g, .1); op(c, o, 'sleep'); secs(g, .1); assert.ok(p.sleep && q.sleep); assert.ok(Math.abs(p.x - q.x) > .8, 'คนละฝั่งกัน'); d.msgs.length = 0; op(d, o, 'sleep'); secs(g, .1); assert.ok(!r.sleep); assert.ok(told(d).some(t => t.includes('เต็มแล้ว'))); op(d, o, 'tentup'); secs(g, 3); assert.equal(tents(g).length, 1); assert.ok(told(d).some(t => t.includes('มีคนนอน')));
  b.cmd({ k: 'wake' }); c.cmd({ k: 'wake' }); secs(g, .2); op(b, o, 'tentup'); op(c, o, 'tentup'); secs(g, 3.2); assert.equal(tents(g).length, 0); assert.equal(has(p, 'tentkit') + has(q, 'tentkit') + [...g.items.values()].filter(i => i.t === T('tentkit')).length, 1);
});
test('เต็นท์: กางไม่สำเร็จไม่หาย กดซ้ำไม่เพิ่ม โดนทิ้งระหว่างกางก็ไม่งอก', () => {
  const { g, p, b, x, z } = field(); b.cmd({ k: 'build', id: 'ptent', x: x + 1, z, r: 0 }); b.cmd({ k: 'build', id: 'ptent', x: x + 1, z: z + 1, r: 0 }); secs(g, .5); b.cmd({ k: 'cancel' }); secs(g, 4); assert.equal(tents(g).length, 0); assert.equal(has(p, 'tentkit'), 1);
  b.cmd({ k: 'build', id: 'ptent', x: x + 1, z, r: 0 }); secs(g, 1); const u = p.inv[0].u; g.dropItem(p.inv.splice(0, 1)[0], p.x, p.z); secs(g, 3); assert.equal(tents(g).length, 0, 'เต็นท์ไม่อยู่ในเป้แล้ว กางไม่ได้'); assert.ok(g.items.has(u)); b.msgs.length = 0; pitch(g, b, x, z); assert.equal(tents(g).length, 0); assert.ok(told(b).some(t => t.includes('ไม่มีเต็นท์')));
  kit(g, p, ['tentkit', 1]); pitch(g, b, x, z); assert.equal(tents(g).length, 1); b.cmd({ k: 'undo' }); secs(g, .5); assert.equal(has(p, 'tentkit') + tents(g).length, 1, 'ปุ่มย้อนกลับไม่ทำให้ได้สองหลัง'); const o = tents(g)[0]; b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'dis' }); b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'lift' }); secs(g, 5); assert.equal(tents(g).length, 1, 'รื้อหรือยกแบบเครื่องเรือนไม่ได้');
});
test('เต็นท์ในเมืองที่สร้างฟรี: เต็นท์ฟรีเก็บแล้วไม่ได้ของ เต็นท์จากเป้ได้คืน', () => {
  const { g, p, b, x, z } = field(); g.opt.free = true; p.inv = []; pitch(g, b, x, z); assert.equal(tents(g).length, 1); op(b, tents(g)[0], 'tentup'); secs(g, 3); assert.equal(tents(g).length, 0); assert.equal(has(p, 'tentkit'), 0, 'ไม่งอกเต็นท์จากอากาศ');
  kit(g, p, ['tentkit', 1]); pitch(g, b, x, z); assert.equal(has(p, 'tentkit'), 0); op(b, tents(g)[0], 'tentup'); secs(g, 3); assert.equal(has(p, 'tentkit'), 1);
});
test('เต็นท์พังตอนหลับ: คนข้างในตื่น เต็นท์หายไป ซอมบี้ทุบพังได้ และเซฟจำเต็นท์ที่กางไว้', () => {
  const { g, p, b, x, z } = field(); pitch(g, b, x, z); const o = tents(g)[0], s1 = g.save(), g2 = new Game('BASE', 77, s1), o2 = tents(g2)[0]; assert.ok(o2 && o2.v === 1 && o2.x === o.x && o2.z === o.z); const s2 = g2.save(), g3 = new Game('BASE', 77, s2); assert.equal(tents(g3).length, 1);
  p.s.re = 40; op(b, o, 'sleep'); secs(g, .2); assert.ok(p.sleep); b.msgs.length = 0; for (let i = 0; i < 12 && tents(g).length; i++) g.base.hit(o, 6); assert.equal(tents(g).length, 0, 'ทุบสิบครั้งก็พัง'); secs(g, .2); assert.ok(!p.sleep); assert.ok(told(b).some(t => t.includes('เต็นท์พัง'))); assert.equal(has(p, 'tentkit'), 0);
});
test('เต็นท์: ซอมบี้ที่มาถึงทุบเต็นท์ก่อน กัดคนหลับทะลุผ้าใบไม่ได้ โดนทุบครั้งแรกคนข้างในตื่น', () => {
  for (const [dx, dz] of [[3, .5], [1, 4], [-1, -4]]) {
    const { g, p, b, x, z } = field(); pitch(g, b, x, z); const o = tents(g)[0], [cx, cz] = g.w.objCenter(o); op(b, o, 'sleep'); secs(g, .3); assert.ok(p.sleep); p.prot = 0; b.msgs.length = 0; const q = g.zeds.add(0 as never, cx + dx, cz + dz, { st: ZT.walk }); q.tgt = p.id; q.mem = 9; q.gx = p.x; q.gz = p.z;
    let t = 0; for (; t < 20 * 20 && p.sleep; t++) { for (const k of [...g.zeds.list]) if (k !== q) { g.zeds.list.splice(g.zeds.list.indexOf(k), 1); g.zeds.by.delete(k.id); } g.tick(); } assert.ok(!p.sleep, 'ตื่นแล้ว'); assert.equal(p.s.w.length, 0, 'ยังไม่โดนกัดตอนหลับ'); assert.ok((g.s.os.get(o.id)?.hp ?? 60) < 60, 'เต็นท์โดนทุบ'); assert.ok(told(b).some(k => k.includes('ทุบเต็นท์'))); assert.equal(tents(g).length, 1);
  }
});
test('เต็นท์: เซฟหรือหลุดจากเกมตอนหลับ กลับมายืนข้างเต็นท์ ไม่ค้างข้างใน', () => {
  const { g, p, b, x, z } = field(); pitch(g, b, x, z); op(b, tents(g)[0], 'sleep'); secs(g, .3); assert.ok(p.sleep && tentAt(g.w, p.x, p.z)); const g2 = new Game('BASE', 77, g.save()), q = [...g2.pls.values()][0]; assert.ok(!q.sleep); assert.ok(!tentAt(g2.w, q.x, q.z), 'เปิดเซฟแล้วอยู่นอกเต็นท์'); assert.ok(Math.hypot(q.x - x - .5, q.z - z - .5) < .6);
  g.disconnect(p.conn!); assert.ok(!p.sleep); assert.ok(!tentAt(g.w, p.x, p.z)); assert.ok(!g.gear!.roof(p)); assert.equal(tents(g).length, 1);
});
test('เซฟเก่าที่ไม่มีข้อมูลไอเทมใช้งาน: เปิดได้ เซฟซ้ำแล้วเหมือนเดิม', () => {
  const { g, p } = field(['guitar', 1], ['lifevest', 1]); p.eq.body = p.inv[2].u; const d = JSON.parse(g.save()); delete d.gear; const g2 = new Game('BASE', 77, JSON.stringify(d)), q = [...g2.pls.values()][0]; assert.equal(q.inv.length, 3); assert.equal(q.eq.body, p.eq.body); const g3 = new Game('BASE', 77, g2.save()), r = [...g3.pls.values()][0]; assert.deepEqual(r.inv.map(i => [i.u, i.t, i.n]), q.inv.map(i => [i.u, i.t, i.n]));
});
