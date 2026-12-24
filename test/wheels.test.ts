/** จักรยาน รถเข็น เปลหาม: ใช้หน้าจอตัวจริง (Sim) ต่อกับเซิร์ฟเวอร์ผ่านสายที่หน่วง */
import { reseed } from './seed';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Sim } from '../src/client/world';
import { Game } from '../src/server/game';
import { down } from '../src/server/fight';
import type { Conn, Pl, Veh } from '../src/server/types';
import { E, ES, FL, MAP, angTo } from '../src/shared/const';
import { VEHS } from '../src/shared/defs';
import { ACT3 } from '../src/shared/gear/acts';
import { CART, LITTER } from '../src/shared/gear/wheels';
import { count } from '../src/shared/inv';
import { T, def } from '../src/shared/items';
import { VF, decodeSnap, type S2C } from '../src/shared/net';
import { SIG } from '../src/shared/sig';
import { edgeKey, idx } from '../src/shared/world';
import { ZT } from '../src/shared/zombies';
import { heal, kit, open } from './kit';

const BIKE = VEHS.findIndex(d => d.pedal), CARTK = VEHS.findIndex(d => d.cart), box = (g: Game): Veh[] => [...g.vehs.values()].filter(v => VEHS[v.k].box);
const wipe = (g: Game): void => { g.zeds.list.length = 0; g.zeds.by.clear(); };
interface Phone { s: Sim; p: Pl; tps: () => number; c: Conn; step: (mx?: number, mz?: number, run?: boolean) => void; ride: (gas: number, steer?: number) => void; told: () => string[]; cut: () => void }
/** เครื่องผู้เล่นตัวจริงผ่านสายที่หน่วงเที่ยวละ lag วินาที เรียก step ของทุกเครื่องแล้วค่อย tick */
function phone(g: Game, name: string, lag = .06): Phone {
  const up: [number, string | Uint8Array][] = [], dn: [number, string | Uint8Array][] = [], msgs: string[] = []; let tp = 0, live = true; const c: Conn = { send: d => dn.push([g.time + lag, d]), close: () => { live = false; } }, no = (): void => { /* ไม่มีจอ */ };
  const s = new Sim(d => up.push([g.time + lag, d]), { msg: (m: S2C) => { if (m.k === 'tp') tp++; if (m.k === 'msg') msgs.push(m.m); }, ready: no, edge: no, obj: no, item: no, crop: no, world: no });
  const post = (): void => { if (!live) return; while (up.length && up[0][0] <= g.time) g.message(c, up.shift()![1]); while (dn.length && dn[0][0] <= g.time) { const d = dn.shift()![1]; if (typeof d === 'string') for (const m of JSON.parse(d) as S2C[]) s.msg(m); else s.snap(decodeSnap(d)); } };
  g.connect(c); up.push([g.time, JSON.stringify({ k: 'join', v: SIG, name, prof: 1, look: { skin: 0, hair: 0, style: 1 } })]);
  const step = (mx = 0, mz = 0, run = false): void => { for (let i = 0; i < 3; i++) { s.frame(1 / 60); if (!s.car) s.walk(1 / 60, mx, mz, { run, sneak: false, aim: false, face: null }); } post(); }, ride = (gas: number, steer = 0): void => { for (let i = 0; i < 3; i++) { s.frame(1 / 60); s.drive(1 / 60, gas, steer, { brake: false, horn: false }); } post(); };
  for (let i = 0; i < 20; i++) { step(); g.tick(); } tp = 0; return { s, p: [...g.pls.values()].find(q => q.name === name)!, tps: () => tp, c, step, ride, told: () => msgs.splice(0), cut: () => { live = false; g.disconnect(c); } };
}
const go = (g: Game, s: number, f: () => void): void => { for (let i = 0; i < s * 20; i++) { wipe(g); f(); g.tick(); } };
/** ห้องว่าง คนหนึ่งถึงหลายคนยืนกลางที่โล่ง */
function yard(...names: string[]): { g: Game; q: Phone[]; x: number; z: number; all: (s: number, f?: () => void) => void } {
  reseed(5); const g = new Game('WHL', 77), q = names.map(n => phone(g, n)); wipe(g); const [x, z] = open(g, q[0].p, 9); for (const [i, r] of q.entries()) { put(g, r, x + i * .9, z); heal(r.p); r.p.prot = 1e9; } for (const v of box(g)) if (Math.hypot(v.x - x, v.z - z) < 30) { g.vehs.delete(v.id); g.all({ k: 'v-', id: v.id }); }
  const all = (s: number, f?: () => void): void => go(g, s, () => { if (f) f(); else for (const r of q) r.step(); }); all(.5); return { g, q, x, z, all };
}
const put = (g: Game, r: Phone, x: number, z: number): void => { r.p.x = x; r.p.z = z; r.p.budget = 5; g.to(r.p, { k: 'tp', x, z }); };
const near = (r: Phone, k: number): Veh => { const g = r.p; void g; const v = [...r.s.vehs.values()].filter(q => q.d.k === k).sort((a, b) => Math.hypot(a.x - r.s.x, a.z - r.s.z) - Math.hypot(b.x - r.s.x, b.z - r.s.z))[0]; assert.ok(v, 'ไม่เห็นรถในเครื่อง'); return v.d as unknown as Veh; };
/** วางรถจากกระเป๋าแล้วคืนคันบนเซิร์ฟเวอร์ */
function place(g: Game, r: Phone, id: 'bicycle' | 'pushcart', all: (s: number) => void): Veh { const i = r.p.inv.find(q => q.t === T(id))!; r.s.cmd({ k: 'gear', o: 'wput', id: i.u }); all(1.4); const v = g.vehs.get(near(r, id === 'bicycle' ? BIKE : CARTK).id); assert.ok(v); return v; }

test('ห้องใหม่มีจักรยานกับรถเข็นจอดอยู่กลางแจ้งทั่วเมือง และมีคันหนึ่งใกล้จุดเริ่ม', () => {
  for (const seed of [77, 4242]) {
    const g = new Game('WHL', seed), L = box(g), bikes = L.filter(v => v.k === BIKE), carts = L.filter(v => v.k === CARTK), w = g.w; assert.ok(bikes.length >= 15, `จักรยาน ${bikes.length}`); assert.ok(carts.length >= 8, `รถเข็น ${carts.length}`);
    for (const v of L) { const i = idx(Math.floor(v.x), Math.floor(v.z)); assert.ok(v.id > w.vehs.length && v.id <= 178, `เลข ${v.id}`); assert.ok(!w.bld[i] && !w.block[i] && w.floor[i] !== FL.water, 'จอดผิดที่'); for (const q of g.vehs.values()) if (q !== v) assert.ok(Math.hypot(q.x - v.x, q.z - v.z) > 1, 'จอดซ้อนกัน'); }
    const s = w.spawn, d = (k: Veh[]): number => Math.min(...k.map(v => Math.hypot(v.x - s.x, v.z - s.z))); assert.ok(d(bikes) < 45, `จักรยานใกล้สุด ${d(bikes)}`); assert.ok(d(carts) < 45, `รถเข็นใกล้สุด ${d(carts)}`);
  }
});

test('ห้องเก่าได้จักรยานตอนเปิดครั้งแรก เซฟแล้วโหลดใหม่ไม่เพิ่มซ้ำ', () => {
  const g = new Game('WHL', 77), old = JSON.parse(g.save()) as { gear?: unknown; vehs: Veh[] }; delete old.gear; old.vehs = old.vehs.filter(v => !VEHS[v.k].box); const a = new Game('WHL', 1, JSON.stringify(old)); assert.equal(a.seed, 77); const n = box(a).length; assert.ok(n >= 23, `ได้ ${n} คัน`);
  const b = new Game('WHL', 1, a.save()); assert.deepEqual(box(b).map(v => [v.id, v.k, v.x, v.z, v.hp]), box(a).map(v => [v.id, v.k, v.x, v.z, v.hp]));
  for (const f of ['old256', 'old512', 'old1024']) { const S = (JSON.parse(readFileSync(`test/${f}.json`, 'utf8')) as { save: { seed: number } }).save, o = new Game('WHL', 1, JSON.stringify(S)); assert.equal(o.seed, S.seed, f); assert.ok(box(o).length >= 23, `${f}: ${box(o).length} คัน`); }
});

test('วางลงพื้นแล้วเก็บใส่เป้: ของไม่เพิ่มไม่หาย ความเสียหายติดไปด้วย มีของข้างในเก็บไม่ได้', () => {
  const { g, q: [r], all } = yard('ก'); const n0 = g.vehs.size;
  for (const id of ['bicycle', 'pushcart'] as const) {
    kit(g, r.p, [id, 1], ['rag', 3]); all(.3);
    const v = place(g, r, id, all); assert.equal(count(r.p.inv, id), 0); assert.equal(g.vehs.size, n0 + 1); assert.deepEqual(g.open('v' + v.id), [], 'รถที่วางใหม่ต้องว่าง'); v.hp = Math.round(VEHS[v.k].hp * .4);
    r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'cont' }); all(.4); const rag = r.p.inv.find(i => def(i.t).id === 'rag')!; r.s.cmd({ k: 'put', u: rag.u, n: 1 }); all(1.4); assert.equal(g.conts.get('v' + v.id)?.length, 1); assert.ok((r.s.vehs.get(v.id)!.d.bat ?? 0) > 0, 'ทุกคนต้องเห็นว่ามีของในรถ');
    r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'wtake' }); all(1.6); assert.equal(count(r.p.inv, id), 0, 'มีของข้างในต้องเก็บไม่ได้'); assert.ok(r.told().some(t => t.includes('เอาของข้างในออกก่อน')));
    r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'cont' }); all(.3); r.s.cmd({ k: 'takeall' }); all(.5); r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'wtake' }); all(1.8); assert.equal(count(r.p.inv, id), 1); assert.equal(g.vehs.size, n0); assert.ok(!r.s.vehs.has(v.id), 'ในเครื่องต้องหายไปด้วย'); assert.equal(count(r.p.inv, 'rag'), 3);
    const it = r.p.inv.find(i => i.t === T(id))!; assert.ok(Math.abs((it.d ?? 0) - .6) < .02, `ความเสียหาย ${it.d}`); const v2 = place(g, r, id, all); assert.ok(Math.abs(v2.hp / VEHS[v2.k].hp - .4) < .02); r.s.cmd({ k: 'op', o: 'veh', id: v2.id, op: 'wtake' }); all(1.8); assert.equal(count(r.p.inv, id), 1);
  }
});

test('ปั่นจักรยาน: เร็วกว่าวิ่ง ปั่นเบา ๆ ไม่เหนื่อย ปั่นสุดแรงหมด คนซ้อนไปด้วยกัน เงียบ', () => {
  const { g, q: [r, m], all } = yard('ก', 'ข'); kit(g, r.p, ['bicycle', 1]); all(.3); const v = place(g, r, 'bicycle', all); let loud = 0; const N = g.zeds.noise.bind(g.zeds); g.zeds.noise = (x: number, z: number, q: number, ...a: never[]) => { loud = Math.max(loud, q); return N(x, z, q, ...a); };
  r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'seat:0' }); all(.8); assert.equal(r.p.veh, v.id); assert.ok(r.s.car, 'เครื่องต้องรู้ว่าขี่อยู่'); m.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'seat:1' }); all(.8); assert.equal(m.p.veh, v.id); assert.equal(m.p.seat, 1);
  for (const i of g.w.floor.keys()) if (g.w.floor[i] !== FL.water) g.w.floor[i] = r.s.w.floor[i] = FL.asphalt; loud = 0; const st0 = r.p.s.st, x0 = v.x, z0 = v.z; const loop = (gas: number): void => { r.ride(gas, .9); m.step(); }; go(g, 8, () => loop(.4)); assert.ok(r.p.s.st > st0 - 4, `ปั่นเบา ๆ แรงเหลือ ${r.p.s.st}`); let d = 0, px = v.x, pz = v.z; void x0; void z0;
  go(g, 4, () => { loop(1); d += Math.hypot(v.x - px, v.z - pz); px = v.x; pz = v.z; }); assert.ok(d / 4 > 5 && d / 4 < VEHS[v.k].top + .3, `เร็ว ${(d / 4).toFixed(2)} ม./วิ`); assert.ok(Math.hypot(v.x - r.s.x, v.z - r.s.z) < 1.2, 'ตำแหน่งสองฝั่งต้องตรงกัน'); assert.ok(Math.hypot(m.p.x - v.x, m.p.z - v.z) < .01); assert.ok(loud < 7, `ดัง ${loud}`);
  r.p.s.st = 30; r.s.stam = 30; r.s.me.st = 30; let slow = 9; go(g, 30, () => { loop(1); if (r.s.kit.wheels.tired) slow = Math.min(slow, v.v); }); assert.ok(slow < 4, `หมดแรงแล้วต้องช้าลง ${slow}`); assert.equal(v.fuel, 0);
  r.s.car!.s.fl ^= VF.lights; go(g, .5, () => loop(0)); assert.ok(v.fl & VF.lights, 'เปิดไฟหน้าได้');
  r.s.cmd({ k: 'leave' }); all(.6); go(g, 3, () => loop(0)); r.s.cmd({ k: 'leave' }); m.s.cmd({ k: 'leave' }); all(.8); assert.equal(r.p.veh, 0); assert.equal(m.p.veh, 0); assert.ok(Math.hypot(r.p.x - v.x, r.p.z - v.z) < 1.6); assert.deepEqual(v.seats, [0, 0]); assert.equal(v.fl, 0, 'ลงแล้วไฟต้องดับ');
});

test('จักรยาน: ชนซอมบี้แล้วล้มได้ พังแล้วขี่ไม่ได้ ซ่อมด้วยประแจ ไม่ระเบิด', () => {
  const { g, q: [r], all } = yard('ก'); kit(g, r.p, ['bicycle', 1], ['wrench', 1], ['scrap', 3]); all(.3); const v = place(g, r, 'bicycle', all); let falls = 0;
  for (let k = 0; k < 14 && !falls; k++) { heal(r.p); v.hp = 120; r.p.prot = 0; if (!r.p.veh) { put(g, r, v.x + .8, v.z); all(.4); r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'seat:0' }); all(.8); } go(g, 2.5, () => r.ride(1, .9)); const z = g.zeds.add(0, v.x + Math.sin(v.a) * 1.6, v.z + Math.cos(v.a) * 1.6, { st: ZT.idle, hp: 500, sp: 0, cd: 9 }); const hp = v.hp; for (let i = 0; i < 12; i++) { r.ride(1, .5); g.tick(); } assert.ok(v.hp < hp, 'ชนแล้วจักรยานต้องช้ำ'); if (!r.p.veh) falls++; void z; } assert.ok(falls, 'ชนซอมบี้หลายครั้งต้องมีล้มบ้าง'); assert.ok(r.p.s.hp > 60, `ล้มแล้วเหลือ ${r.p.s.hp}`);
  if (r.p.veh) { r.s.cmd({ k: 'leave' }); all(.5); } const fires = g.fires.size; g.hurtVeh(v, 999); assert.equal(v.hp, 0); assert.equal(g.fires.size, fires, 'จักรยานต้องไม่ระเบิด'); put(g, r, v.x + .8, v.z); heal(r.p); all(.5); r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'seat:0' }); all(.8); assert.equal(r.p.veh, 0); r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'wfix' }); all(5); assert.ok(v.hp > 40, `ซ่อมแล้ว ${v.hp}`); r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'seat:0' }); all(.8); assert.equal(r.p.veh, v.id);
});

test('รถเข็น: ขนของหนักผ่านประตู สองฝั่งเห็นตรงกัน วิ่งไม่ได้ จะสู้ต้องปล่อยก่อน', () => {
  const { g, q: [r, m], x, z, all } = yard('ก', 'ข'); kit(g, r.p, ['pushcart', 1]); put(g, r, x, z - 7); r.p.a = r.s.a = 0; all(.3); const v = place(g, r, 'pushcart', all); g.conts.set('v' + v.id, [g.item('plank', 20), g.item('scrap', 20)]); r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'push' }); all(.9); assert.equal(r.s.kit.act(), ACT3.push, r.told().join());
  assert.ok(r.s.kit.wheels.cart!.pace < .95 && r.s.kit.wheels.cart!.pace > .5, `ความเร็ว ${r.s.kit.wheels.cart!.pace}`); const X = Math.floor(x), Z = Math.floor(z) - 2; for (let i = -9; i <= 9; i++) { const e = edgeKey(X + i, Z, false); g.setEdge(e, i ? E.wall : E.door, i ? 0 : ES.open, 0); } all(.3); const x0 = X + .5;
  /* เดินไปตรงประตูแล้วเข็นผ่าน */ let far = 0, vmax = 0, last = [r.p.x, r.p.z]; const walk = (tx: number, tz: number, s: number, run = false): void => { go(g, s, () => { const dx = tx - r.s.x, dz = tz - r.s.z, l = Math.hypot(dx, dz); if (l > .12) r.step(dx / l, dz / l, run); else r.step(); m.step(); const c = r.s.vehs.get(v.id)!; far = Math.max(far, Math.hypot(c.x - v.x, c.z - v.z)); vmax = Math.max(vmax, Math.hypot(r.p.x - last[0], r.p.z - last[1]) * 20); last = [r.p.x, r.p.z]; }); };
  walk(x0, Z - 3, 3); walk(x0, Z + 5, 9, true); assert.ok(r.p.z > Z + 4 && v.z > Z + 4.5, `คน ${r.p.z - Z} รถ ${v.z - Z}`); assert.ok(far < .75, `สองฝั่งห่างกันสุด ${far.toFixed(2)}`); assert.ok(r.p.spd < 2.6, `เร็ว ${r.p.spd}`); assert.ok(Math.abs(Math.hypot(v.x - r.p.x, v.z - r.p.z) - CART.reach) < .4); assert.equal(m.s.pls.get(r.p.id)?.act, ACT3.push, 'เพื่อนต้องเห็นท่าเข็น'); assert.equal(g.conts.get('v' + v.id)!.length > 0, true); assert.ok(r.tps() < 3, `โดนดึงกลับ ${r.tps()}`);
  /* กำแพงตันกันทั้งรถและคน */ for (let i = -9; i <= 9; i++) g.setEdge(edgeKey(X + i, Z + 8, false), E.wall, 0, 0); all(.3); walk(x0, Z + 14, 3); assert.ok(v.z < Z + 8 && r.p.z < Z + 7.3, `ทะลุกำแพง ${v.z - Z}`); assert.ok(r.s.kit.wheels.cart, 'ดันกำแพงเฉย ๆ ไม่หลุดมือ');
  /* กดสู้ = ปล่อยมือก่อน */ assert.equal(r.s.kit.let(), true); all(.4); assert.equal(g.gear!.act(r.p), 0); assert.equal(r.s.kit.act(), 0); r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'push' }); all(.9); assert.equal(g.gear!.act(r.p), ACT3.push); r.s.send(JSON.stringify({ k: 'atk', a: 0 })); all(.3); assert.equal(g.gear!.act(r.p), 0, 'ตีตอนเข็นต้องหลุดมือ');
  /* คนที่สองจับซ้อนไม่ได้ หลุดสายแล้วรถอยู่ที่เดิม */ r.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'push' }); all(.9); put(g, m, v.x + .9, v.z); all(.5); m.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'push' }); all(.9); assert.equal(g.gear!.act(m.p), 0); r.cut(); go(g, .3, () => m.step()); m.s.cmd({ k: 'op', o: 'veh', id: v.id, op: 'push' }); go(g, .9, () => m.step()); assert.equal(g.gear!.act(m.p), ACT3.push, 'คนเดิมหลุดสายแล้วเพื่อนต้องเข็นต่อได้');
});

test('เปลหาม: ย้ายเพื่อนที่ล้มออกไปก่อนแล้วช่วยได้ เวลาเดินช้าลง วางลงแล้วตำแหน่งตรงกันสองฝั่ง', () => {
  const { g, q: [r, m, h], x, z, all } = yard('ก', 'ข', 'ค'); put(g, h, x - 7, z); kit(g, r.p, ['stretcher', 1]); all(.4); down(g, m.p, 'ลอง'); all(.4); assert.ok(m.s.down); const t0 = m.p.down; r.s.cmd({ k: 'gear', o: 'carry', id: m.p.id }); all(1.8); assert.equal(r.s.kit.act(), ACT3.haul, r.told().join()); assert.equal(m.s.kit.act(), ACT3.lie); assert.equal(g.gear!.act(m.p), ACT3.lie);
  const x0 = r.p.x, z0 = r.p.z; go(g, 9, () => { r.step(0, 1, true); m.step(1, 0); h.step(); }); const d = Math.hypot(r.p.x - x0, r.p.z - z0); assert.ok(d > 8 && d < 9 * 2.35 * LITTER.pace * 1.25, `หามไปได้ ${d}`); assert.ok(Math.abs(Math.hypot(m.p.x - r.p.x, m.p.z - r.p.z) - LITTER.back) < .3, 'คนเจ็บต้องอยู่บนเปล'); assert.ok(Math.hypot(m.s.x - m.p.x, m.s.z - m.p.z) < .8, 'เครื่องของคนเจ็บต้องเห็นตัวเองไปด้วย'); const used = t0 - m.p.down; assert.ok(used < 6.5 && used > 3, `เวลาคนเจ็บเดินไป ${used} วิ ใน 11 วิ`);
  assert.equal(h.s.pls.get(m.p.id)?.act, ACT3.lie, 'คนอื่นต้องเห็นว่านอนบนเปล'); r.s.kit.let(); all(.8); assert.equal(g.gear!.act(m.p), 0); assert.ok(Math.hypot(m.s.x - m.p.x, m.s.z - m.p.z) < .05, `วางแล้วห่างกัน ${Math.hypot(m.s.x - m.p.x, m.s.z - m.p.z)}`); r.s.cmd({ k: 'revive', id: m.p.id }); go(g, 6.5, () => { r.step(); m.step(); h.step(); }); assert.equal(m.p.down, 0, r.told().join()); const mx = m.p.x; go(g, 1, () => { r.step(); m.step(1, 0); h.step(); }); assert.ok(m.p.x > mx + 1.2, 'ลุกแล้วต้องเดินได้'); assert.equal(count(r.p.inv, 'stretcher'), 1);
  /* คนหามล้ม หลุดสาย หรือคนเจ็บหลุดสาย: ปล่อยทั้งคู่ */ for (const f of [(): void => down(g, r.p, 'ลอง'), (): void => m.cut()]) { heal(r.p); r.p.down = 0; heal(m.p); m.p.down = 0; put(g, r, m.p.x + 1, m.p.z); all(.5); down(g, m.p, 'ลอง'); all(.3); r.s.cmd({ k: 'gear', o: 'carry', id: m.p.id }); all(1.8); assert.equal(g.gear!.act(r.p), ACT3.haul, r.told().join()); f(); all(.4); assert.equal(g.gear!.act(r.p), 0); assert.equal(g.gear!.act(m.p), 0); }
});

test('รถเต็มโควตาวางเพิ่มไม่ได้และของไม่หาย คำสั่งมั่วไม่ทำให้พัง', () => {
  const { g, q: [r], all } = yard('ก'); kit(g, r.p, ['bicycle', 1]); all(.3); for (let i = g.w.vehs.length + 1; i <= 178; i++) if (!g.vehs.has(i)) g.vehs.set(i, { id: i, k: BIKE, c: 0, x: 500 + i, z: 20, a: 0, hp: 9, fuel: 0, key: true, seats: [0, 0], fl: 0, bat: 0, flat: false, v: 0, steer: 0, budget: 0, noise: 0, smoke: 0 }); const n = g.vehs.size, i = r.p.inv[0]; r.s.cmd({ k: 'gear', o: 'wput', id: i.u }); all(1.3); assert.equal(g.vehs.size, n); assert.equal(count(r.p.inv, 'bicycle'), 1); assert.ok(r.told().some(t => t.includes('เยอะเกินไป')));
  for (const m of [{ o: 'carry', id: 9999 }, { o: 'carry', id: r.p.id }, { o: 'carry' }, { o: 'wput', id: 'x' }, { o: 'unpush' }, { o: 'setdown', id: -1 }]) r.s.send(JSON.stringify({ k: 'gear', ...m })); r.s.send(JSON.stringify({ k: 'op', o: 'veh', id: 178, op: 'push' })); all(.5); assert.equal(g.gear!.act(r.p), 0); void MAP; void angTo;
});
