/** นาฬิกาปลุก คีมตัดเหล็ก และแท่งระเบิด */
import { reseed } from './seed';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Game } from '../src/server/game';
import type { Pl, Zed } from '../src/server/types';
import { FL, MAP } from '../src/shared/const';
import { BELLS, CLOCK, RING_S } from '../src/shared/gear/blast';
import { count } from '../src/shared/inv';
import { objOps } from '../src/shared/state';
import type { Obj } from '../src/shared/world';
import { ZT } from '../src/shared/zombies';
import type { Bot } from './bots';
import { heal, join, kit, open, solo } from './kit';

const run = (g: Game, s: number, each?: () => void): void => { for (let i = 0; i < Math.round(s * 20); i++) { each?.(); g.tick(); } };
const told = (b: Bot, m: RegExp): number => b.msgs.filter(q => q.k === 'msg' && m.test(q.m)).length, fxs = (b: Bot, t: string): number => b.msgs.filter(m => m.k === 'fx' && m.t === t).length;
const clear = (g: Game): void => { g.zeds.list.length = 0; g.zeds.by.clear(); };
const zed = (g: Game, x: number, z: number, o: Partial<Zed> = {}, kind = 0): Zed => g.zeds.add(kind, x, z, { st: ZT.idle, hp: 62, sp: 1, cd: 0, ...o });
const clocks = (g: Game): Obj[] => [...g.w.objs.values()].filter(o => o.t === CLOCK);
/** ลานโล่ง ไม่มีซอมบี้และโจรมากวน คนเดียวที่ไม่มีใครมองเห็น */
function yard(R = 9, seed = 77): { g: Game; p: Pl; b: Bot; x: number; z: number } { const r = solo(1, seed), [x, z] = open(r.g, r.p, R); r.g.s.hour = 34; r.g.gang.update = () => { /* ไม่ให้โจรมากวน */ }; heal(r.p); r.p.prot = 1e9; clear(r.g); run(r.g, .1); return { ...r, x, z }; }
/** ทุกคนในเกมมีนาฬิกากี่เรือน รวมที่วาง ที่พื้น และในกระเป๋า */
const every = (g: Game, id: string): number => [...g.pls.values()].reduce((n, p) => n + count(p.inv, id), 0) + [...g.items.values()].reduce((n, i) => n + (i.t === g.item(id).t ? i.n : 0), 0);
const setClock = (b: Bot, p: Pl, t: number): void => { b.cmd({ k: 'gear', o: 'aset', id: p.inv.find(i => i.t === CLOCK_I(p))!.u, t }); };
let CI = 0; const CLOCK_I = (p: Pl): number => (CI ||= p.inv[0].t);

// ───────── นาฬิกาปลุก ─────────
test('นาฬิกาปลุก: วางที่เท้า ดังตรงเวลา ซอมบี้แห่มายืนรอบ แล้วเงียบเองและเก็บคืนได้', () => {
  reseed(3); const { g, p, b, x, z } = yard(12); kit(g, p, ['alarmclk', 2]); CI = p.inv[0].t; setClock(b, p, 0); run(g, 1.3); const o = clocks(g)[0]; assert.ok(o, 'ต้องมีนาฬิกาที่พื้น'); assert.deepEqual([o.x, o.z], [x, z]); assert.equal(count(p.inv, 'alarmclk'), 1); const at = g.s.os.get(o.id)!.bell!; assert.ok(Math.abs(at - g.time * 1000 - BELLS[0][0] * 1000) < 500);
  assert.deepEqual(objOps(g.s, g.actor(p), o).map(q => q.n), ['ปิดแล้วเก็บ']); p.x = x - 11; p.z = z - 11; const L = [zed(g, x + 25, z), zed(g, x - 5, z + 26), zed(g, x + 14, z - 15), zed(g, x + 60, z)], far = L[3], x0 = far.x; for (const q of L) q.hp = 1e6; const near = (): number => L.slice(0, 3).filter(q => Math.hypot(q.x - x - .5, q.z - z - .5) < 2.2).length;
  run(g, 9); assert.equal(near(), 0, 'ยังไม่ดัง ต้องยังไม่มีใครมา'); assert.ok(L.every(q => q.mem <= 0)); run(g, 2); assert.ok(L.slice(0, 3).every(q => q.mem > 20 && Math.hypot(q.gx - x, q.gz - z) < 5), 'ดังแล้วสามตัวในระยะต้องหันมา'); assert.ok(far.mem <= 0 && Math.abs(far.x - x0) < 6, 'ตัวที่ไกล 60 เมตรต้องไม่ได้ยิน');
  g.zeds.set = ((f): typeof g.zeds.set => (q, st) => { if (st !== ZT.bash) f.call(g.zeds, q, st); })(g.zeds.set); for (const q of L.slice(0, 3)) q.sp = 2; run(g, 15, () => { const s = g.s.os.get(o.id); if (s?.hp) s.hp = 12; }); assert.ok(near() >= 2, `มายืนรอบนาฬิกา ${near()} ตัว`); run(g, RING_S); assert.equal(g.s.os.get(o.id)?.bell, 0, 'ครบเวลาแล้วต้องเงียบเอง'); assert.deepEqual(objOps(g.s, g.actor(p), o).map(q => q.op), ['apick', 'aset']);
  clear(g); p.x = x + .9; p.z = z + .5; b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'apick' }); run(g, 1); assert.equal(clocks(g).length, 0); assert.equal(count(p.inv, 'alarmclk'), 2); assert.equal(g.s.os.has(o.id), false);
});
test('นาฬิกาปลุก: ใช้ซ้ำได้ วางหลายเรือนพร้อมกันได้ และตั้งใหม่ได้โดยไม่ต้องเก็บ', () => {
  const { g, p, b, x, z } = yard(); kit(g, p, ['alarmclk', 3]); CI = p.inv[0].t; for (let i = 0; i < 3; i++) { p.x = x + .5 + i * 2; setClock(b, p, i); run(g, 1.2, () => clear(g)); } assert.equal(clocks(g).length, 3); assert.equal(count(p.inv, 'alarmclk'), 0); const [a, c] = clocks(g), t = (o: Obj): number => g.s.os.get(o.id)!.bell!; assert.ok(t(c) - t(a) > 19000);
  // ช่องเดียวกันมีเรือนหนึ่งอยู่แล้ว ต้องไปลงช่องข้าง ๆ
  run(g, RING_S + 32, () => clear(g)); assert.equal(t(a), 0); assert.equal(t(c), 0, 'เรือน 30 วิต้องดังจบแล้ว'); assert.ok(t(clocks(g)[2]) > g.time * 1000, 'เรือน 1 นาทียังเดินอยู่'); p.x = a.x + .5; p.z = a.z + .5; b.cmd({ k: 'gear', o: 'aset', n: a.id, t: 3 }); run(g, 1, () => clear(g)); assert.ok(t(a) - g.time * 1000 > 178e3); kit(g, p, ['alarmclk', 1]); setClock(b, p, 1); run(g, 1.2, () => clear(g)); assert.equal(clocks(g).length, 4); assert.equal(new Set(clocks(g).map(o => o.x + ',' + o.z)).size, 4);
});
test('นาฬิกาปลุก: ไม่งอกและไม่หาย เมื่อกดพร้อมกัน ทิ้งหรือส่งของกลางคัน หลุดจากเกม หรือเดินหนี', () => {
  const { g, p, b, x, z } = yard(), { p: q, b: c } = join(g, 'เพื่อน', 1); q.x = p.x + .6; q.z = p.z; q.prot = 1e9; q.inv = []; const all = (): number => every(g, 'alarmclk') + clocks(g).length; kit(g, p, ['alarmclk', 1]); CI = p.inv[0].t; const u = p.inv[0].u;
  // กดรัวสองครั้งได้เรือนเดียว
  setClock(b, p, 3); setClock(b, p, 3); run(g, 1.2, () => clear(g)); assert.equal(all(), 1); assert.equal(clocks(g).length, 1); const o = clocks(g)[0];
  // สองคนเก็บในจังหวะเดียวกัน ได้คนเดียว อีกคนรู้ว่าไม่อยู่แล้ว
  for (const r of [b, c]) r.cmd({ k: 'op', o: 'obj', id: o.id, op: 'apick' }); run(g, 1, () => clear(g)); assert.equal(all(), 1); assert.equal(clocks(g).length, 0); assert.ok(told(b, /ไม่อยู่ตรงนี้แล้ว/) + told(c, /ไม่อยู่ตรงนี้แล้ว/) === 1);
  // ทิ้งลงพื้นหรือส่งให้เพื่อนระหว่างกำลังวาง
  for (const cut of [(): void => { b.cmd({ k: 'drop', u: p.inv[0].u, n: 1 }); }, (): void => { b.cmd({ k: 'give', to: q.id, u: p.inv[0].u, n: 1 }); }, (): void => { p.inv.length = 0; g.dropItem(g.item('alarmclk'), p.x, p.z); }]) { g.items.clear(); q.inv = []; kit(g, p, ['alarmclk', 1]); setClock(b, p, 1); run(g, .4, () => clear(g)); cut(); run(g, 1.2, () => clear(g)); assert.equal(all(), 1); assert.equal(clocks(g).length, 0); }
  // เดินหนีกลางคัน ของยังอยู่กับตัว
  g.items.clear(); q.inv = []; kit(g, p, ['alarmclk', 1]); setClock(b, p, 1); run(g, .7, () => clear(g)); p.x += 2; g.stop(p); run(g, 1, () => clear(g)); assert.equal(count(p.inv, 'alarmclk'), 1); assert.equal(clocks(g).length, 0);
  // ตั้งเวลาเรือนที่วางอยู่ แต่เพื่อนเก็บไปก่อน: ไม่มีเรือนผีเหลือในสถานะ
  setClock(b, p, 1); run(g, 1.2, () => clear(g)); const k = clocks(g)[0]; c.cmd({ k: 'op', o: 'obj', id: k.id, op: 'apick' }); run(g, .05); b.cmd({ k: 'gear', o: 'aset', n: k.id, t: 2 }); run(g, 1.2, () => clear(g)); assert.equal(clocks(g).length, 0); assert.equal(g.s.os.has(k.id), false); assert.equal(count(q.inv, 'alarmclk'), 1); assert.equal(all(), 1);
  // หลุดจากเกมหรือตายระหว่างวาง ของยังมีชิ้นเดียว
  c.cmd({ k: 'gear', o: 'aset', id: q.inv[0].u, t: 1 }); run(g, .4, () => clear(g)); g.disconnect(q.conn!); run(g, 1.5, () => clear(g)); assert.equal(all(), 1, 'หลุดกลางคัน'); clocks(g).forEach(e => g.delObj(e.id)); g.items.clear(); q.inv = []; kit(g, p, ['alarmclk', 1]); setClock(b, p, 1); run(g, .4, () => clear(g)); p.prot = 0; p.s.hp = 1; g.hurt(p, 500, 'fall', 'ลอง', p.x, p.z); run(g, 1.5, () => clear(g)); assert.ok(p.dead || p.down > 0); assert.equal(clocks(g).length, 0); assert.equal(all() + [...g.corpses.keys()].reduce((n, e) => n + count(g.conts.get('c' + e) ?? [], 'alarmclk'), 0), 1, 'ตายกลางคัน'); p.dead = false; p.down = 0; heal(p); p.prot = 1e9; p.x = x + .5; p.z = z + .5; g.items.clear();
  // ไม่มีของแล้วสั่ง หรือสั่งด้วยเลขของคนอื่น
  kit(g, p); b.cmd({ k: 'gear', o: 'aset', id: u, t: 1 }); b.cmd({ k: 'gear', o: 'aset', id: NaN, t: 'x' }); b.cmd({ k: 'gear', o: 'aset', n: 5, t: 1 }); run(g, 1.2, () => clear(g)); assert.equal(clocks(g).length, 0); assert.ok(told(b, /ไม่มีนาฬิกาปลุก/) >= 1); void x; void z;
});
test('นาฬิกาปลุก: วางในบ้านและบนถนนได้ ในน้ำ บนรถ และบนหอคอยไม่ได้พร้อมบอกเหตุผล', () => {
  const { g, p, b } = yard(), w = g.w, put = (x: number, z: number): number => { p.x = x; p.z = z; kit(g, p, ['alarmclk', 1]); CI = p.inv[0].t; const n = clocks(g).length; setClock(b, p, 3); run(g, 1.2, () => clear(g)); return clocks(g).length - n; }, find = (ok: (i: number) => boolean): [number, number] => { for (let i = 0; i < MAP * MAP; i++) if (ok(i) && !w.block[i] && !w.at[i]?.length && !w.post[i]) return [i % MAP + .5, Math.floor(i / MAP) + .5]; throw new Error('หาที่ไม่เจอ'); };
  const s = w.spawn; assert.equal(put(s.x, s.z), 1, 'ในบ้านต้องวางได้'); assert.ok(w.indoor(clocks(g)[0].x, clocks(g)[0].z)); assert.equal(put(...find(i => w.floor[i] === FL.asphalt)), 1, 'บนถนนต้องวางได้');
  const [wx, wz] = find(i => [0, 1, -1, MAP, -MAP].every(d => w.floor[i + d] === FL.water && w.kN[i + d] === 0 && w.kW[i + d] === 0)); assert.equal(put(wx, wz), 0); assert.ok(told(b, /น้ำ/) >= 1); assert.equal(count(p.inv, 'alarmclk'), 1);
  p.x = s.x; p.z = s.z; kit(g, p, ['alarmclk', 1]); p.up = 5; setClock(b, p, 1); p.up = 0; p.veh = 1; setClock(b, p, 1); p.veh = 0; run(g, .1); assert.ok(told(b, /หอคอย/) >= 1); assert.ok(told(b, /ลงจากรถก่อน/) >= 1); assert.equal(count(p.inv, 'alarmclk'), 1);
});
test('นาฬิกาปลุก: ซอมบี้ที่รุมอยู่ทุบพังได้ ปลุกคนหลับได้', () => {
  reseed(9); const { g, p, b, x, z } = yard(12); kit(g, p, ['alarmclk', 1]); CI = p.inv[0].t; setClock(b, p, 0); run(g, 1.2); const o = clocks(g)[0]; p.x = x - 10; p.z = z - 9; p.sleep = true; p.bed = 1; run(g, 10.4, () => clear(g)); assert.equal(p.sleep, false, 'คนหลับใกล้ ๆ ต้องตื่น');
  for (let i = 0; i < 6; i++) zed(g, x + .5 + Math.sin(i) * .8, z + .5 + Math.cos(i) * .8, { hp: 1e6 }); let t = 0; while (g.w.objs.has(o.id) && t < 90) { g.s.os.get(o.id)!.bell = g.time * 1000 - 5000; run(g, .5); t += .5; for (const q of g.zeds.list) { q.tgt = 0; if (Math.hypot(q.x - x, q.z - z) > 2.5) { q.x = x + .9; q.z = z + .5; } } } console.log(`หกตัวรุม พังใน ${t} วินาที`); assert.ok(!g.w.objs.has(o.id), 'หกตัวรุมต้องพัง'); assert.equal(fxs(b, 'aclkx'), 1); assert.ok(told(b, /ทุบนาฬิกาปลุกพัง/) === 1); assert.equal(every(g, 'alarmclk'), 0); run(g, 25, () => clear(g));
});
test('นาฬิกาปลุก: เซฟตอนกำลังเดินอยู่แล้วโหลดกลับ ยังดังตามเวลา เซฟเก่าโหลดได้', () => {
  const { g, p, b, x, z } = yard(12); kit(g, p, ['alarmclk', 1]); CI = p.inv[0].t; setClock(b, p, 1); run(g, 6, () => clear(g)); const s = g.save(), h = new Game('BASE', 1, s), o = clocks(h)[0]; assert.ok(o); const at = h.s.os.get(o.id)!.bell!; assert.equal(at, g.s.os.get(clocks(g)[0].id)!.bell); assert.deepEqual(JSON.parse(h.save()).os, JSON.parse(s).os); h.gang.update = () => { /* */ };
  // ห้องไม่เดินเวลาถ้าไม่มีคน เข้ามาแล้วเดินต่อจากเดิม
  const r = join(h, 'คนใหม่', 1); r.p.x = x - 9; r.p.z = z - 9; r.p.prot = 1e9; clear(h); const q = zed(h, x + 20, z); while (h.time * 1000 < at - 300) { h.tick(); q.x = x + 20; q.z = z; q.tgt = 0; } assert.ok(q.mem <= 0); run(h, 1); assert.ok(q.mem > 15, 'โหลดกลับมาแล้วต้องยังดังตามเวลา'); run(h, RING_S + 1, () => clear(h)); assert.equal(h.s.os.get(o.id)?.bell ?? 0, 0);
  const old = JSON.parse(readFileSync('test/old1024.json', 'utf8')).save, k = new Game('OLD', 1, JSON.stringify(old)); run(k, .5); assert.equal(clocks(k).length, 0);
});
