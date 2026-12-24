/** นาฬิกาปลุก คีมตัดเหล็ก และแท่งระเบิด */
import { reseed } from './seed';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Game } from '../src/server/game';
import { wave } from '../src/server/gear/blastwave';
import type { Bad } from '../src/server/thug';
import type { Pl, Zed } from '../src/server/types';
import { E, ES, FL, MAP, STEEL } from '../src/shared/const';
import { OT, VEHS } from '../src/shared/defs';
import { BELLS, BLOWN, CLOCK, CUT, RING_S } from '../src/shared/gear/blast';
import { DIGITS, SAFE, dialed } from '../src/shared/haul';
import { count } from '../src/shared/inv';
import { T } from '../src/shared/items';
import { BUILDS } from '../src/shared/recipes';
import { buildWhy, edgeOps, objOps } from '../src/shared/state';
import { PS } from '../src/shared/story';
import { idx, type Obj } from '../src/shared/world';
import { ZT } from '../src/shared/zombies';
import type { Bot } from './bots';
import { heal, join, kit, open, solo } from './kit';

const run = (g: Game, s: number, each?: () => void): void => { for (let i = 0; i < Math.round(s * 20); i++) { each?.(); g.tick(); } };
const told = (b: Bot, m: RegExp): number => b.msgs.filter(q => q.k === 'msg' && m.test(q.m)).length, fxs = (b: Bot, t: string): number => b.msgs.filter(m => m.k === 'fx' && m.t === t).length;
/** ฟ้าโปร่งตลอดและไม่มีหมาเห่า: ฝนกับฟ้าร้องกลบเสียง หมาเรียกซอมบี้ ผลจะไม่เท่ากันทุกครั้ง */
const fair = (g: Game): void => { g.plan.rainAt = 1e9; g['rainTo'] = g.s.rain = 0; g.boom = 0; g.beasts.list.length = 0; g.beasts.update = () => { /* เงียบ */ }; };
const clear = (g: Game): void => { g.zeds.list.length = 0; g.zeds.by.clear(); };
const zed = (g: Game, x: number, z: number, o: Partial<Zed> = {}, kind = 0): Zed => g.zeds.add(kind, x, z, { st: ZT.idle, hp: 62, sp: 1, cd: 0, ...o });
const clocks = (g: Game): Obj[] => [...g.w.objs.values()].filter(o => o.t === CLOCK);
/** ลานโล่ง ไม่มีซอมบี้และโจรมากวน คนเดียวที่ไม่มีใครมองเห็น */
function yard(R = 9, seed = 77): { g: Game; p: Pl; b: Bot; x: number; z: number } { const r = solo(1, seed), [x, z] = open(r.g, r.p, R); r.g.s.hour = 34; r.g.gang.update = () => { /* ไม่ให้โจรมากวน */ }; r.g.beasts.list.length = 0; r.g.beasts.update = () => { /* หมาเห่าเรียกซอมบี้ได้ และซอมบี้ไล่จับสัตว์ */ }; heal(r.p); r.p.prot = 1e9; clear(r.g); fair(r.g); run(r.g, .1); return { ...r, x, z }; }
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
  const r = join(h, 'คนใหม่', 1); r.p.x = x - 9; r.p.z = z - 9; r.p.prot = 1e9; clear(h); fair(h); const q = zed(h, x + 20, z); while (h.time * 1000 < at - 300) { h.tick(); q.x = x + 20; q.z = z; q.tgt = 0; } assert.ok(q.mem <= 0); run(h, 1); assert.ok(q.mem > 15, 'โหลดกลับมาแล้วต้องยังดังตามเวลา'); run(h, RING_S + 1, () => clear(h)); assert.equal(h.s.os.get(o.id)?.bell ?? 0, 0);
  const old = JSON.parse(readFileSync('test/old1024.json', 'utf8')).save, k = new Game('OLD', 1, JSON.stringify(old)); run(k, .5); assert.equal(clocks(k).length, 0);
});

// ───────── คีมตัดเหล็ก ─────────
/** กรงตาข่ายสี่เหลี่ยมกลางลาน (ขอบ x0..x1, z0..z1) คืนรหัสขอบด้านเหนือช่องกลาง */
function pen(g: Game, x0: number, z0: number, n: number): number { for (let i = 0; i < n; i++) for (const e of [idx(x0 + i, z0) * 2, idx(x0 + i, z0 + n) * 2, idx(x0, z0 + i) * 2 + 1, idx(x0 + n, z0 + i) * 2 + 1]) g.setEdge(e, E.mesh, 0); return idx(x0 + (n >> 1), z0) * 2; }
const ops = (g: Game, p: Pl, e: number): string[] => edgeOps(g.s, g.actor(p), e).map(q => `${q.op}${q.ok ? '' : '!'}`);
test('คีมตัดเหล็ก: รั้วตาข่ายกลายเป็นช่อง เงียบ ซอมบี้เดินผ่านช่องได้ และสร้างรั้วปิดใหม่ได้', () => {
  reseed(4); const { g, p, b, x, z } = yard(12), w = g.w, X = x - 3, Z = z + 1, e = pen(g, X, Z, 7), cx = X + 3.5; p.x = cx; p.z = Z - .7; kit(g, p); assert.ok(ops(g, p, e).includes('snip!')); assert.equal(edgeOps(g.s, g.actor(p), e).find(q => q.op === 'snip')!.why, 'ต้องมีคีมตัดเหล็ก'); b.cmd({ k: 'op', o: 'edge', id: e, op: 'snip' }); run(g, .1); assert.equal(p.job, null); assert.ok(told(b, /ต้องมีคีม/) >= 1);
  // ซอมบี้ในกรง เห็นคนอยู่นอกกรงแต่ออกไม่ได้
  let q = zed(g, cx, Z + 3.5, { hp: 1e6, sp: 1.6 }); const chase = (): void => { q.tgt = p.id; q.gx = p.x; q.gz = p.z; q.mem = 9; q.cd = 9; }; run(g, 6, chase); assert.ok(q.z > Z, 'ยังไม่ตัด ซอมบี้ต้องอยู่ในกรง');
  const L: number[] = [], f = g.zeds.noise; g.zeds.noise = (u, v, r, h) => { L.push(r); f.call(g.zeds, u, v, r, h); }; kit(g, p, ['cutter', 1]); b.cmd({ k: 'op', o: 'edge', id: e, op: 'snip' }); assert.ok(p.job); run(g, 3.2, () => clear(g)); assert.equal(w.getK(e), E.mesh, 'ต้องใช้เวลา'); run(g, .6, () => clear(g)); g.zeds.noise = f; assert.ok(L.length && Math.max(...L) <= 3, `ดังเกินไป ${Math.max(...L)} เมตร`); assert.equal(w.getK(e), E.opening); assert.equal(w.getS(e), CUT); assert.ok(fxs(b, 'snip') >= 3 && fxs(b, 'snipx') === 1);
  q = zed(g, cx, Z + 3.5, { hp: 1e6, sp: 1.6 }); p.z = Z - 5; run(g, 6, chase); assert.ok(q.z < Z, `ซอมบี้ต้องออกมาทางช่อง ${q.z.toFixed(1)}`); assert.deepEqual(edgeOps(g.s, g.actor(p), e), []); assert.equal(count(p.inv, 'cutter'), 1);
  // เดินผ่านเอง และปิดช่องด้วยรั้วใหม่
  clear(g); p.x = cx; p.z = Z - .6; [p.x, p.z] = w.move(p.x, p.z, 0, 1.2, .27); assert.ok(p.z > Z + .5); const B = BUILDS.find(q => q.id === 'fence')!; assert.equal(buildWhy(g.s, { ...g.actor(p), inv: [g.item('hammer'), g.item('plank', 9), g.item('nails', 40)] }, B, cx | 0, Z, 0, e, cx, Z - .7), '');
  // เซฟแล้วโหลด ช่องยังอยู่
  const h = new Game('BASE', 1, g.save()); assert.equal(h.w.getK(e), E.opening); assert.equal(h.w.getS(e), CUT);
});
test('คีมตัดเหล็ก: ตัดแม่กุญแจประตู ประตูรั้วทั้งแผง และประตูม้วนได้ แต่ประตูเหล็กกับประตูที่ตอกไม้ไม่ได้', () => {
  const { g, p, b, x, z } = yard(), w = g.w, e = idx(x, z + 1) * 2; kit(g, p, ['cutter', 1]); p.x = x + .5; p.z = z + .4; const cut = (): void => { b.cmd({ k: 'op', o: 'edge', id: e, op: 'snip' }); run(g, 3.6, () => clear(g)); };
  for (const k of [E.door, E.pdoor, E.shutter]) { g.setEdge(e, k, ES.locked); assert.ok(ops(g, p, e).includes('snip'), String(k)); cut(); assert.equal(w.getS(e), 0, 'ปลดล็อกแล้วยังปิดอยู่'); assert.ok(ops(g, p, e).includes('open')); b.cmd({ k: 'op', o: 'edge', id: e, op: 'open' }); assert.equal(w.getS(e) & ES.open, ES.open); }
  for (const d of [-1, 0, 1]) g.setEdge(e + d * 2, E.gate, ES.locked); cut(); for (const d of [-1, 0, 1]) assert.equal(w.getS(e + d * 2), 0, 'ประตูรั้วทั้งแผงต้องปลดล็อกพร้อมกัน'); g.setEdge(e - 2, E.none, 0); g.setEdge(e + 2, E.none, 0);
  g.setEdge(e, E.door, ES.locked | (STEEL << ES.metalShift)); assert.ok(!ops(g, p, e).some(q => q.startsWith('snip'))); cut(); assert.ok(w.getS(e) & ES.locked, 'ประตูเหล็กต้องไม่ขาด'); g.setEdge(e, E.door, ES.locked | (2 << ES.plankShift)); assert.ok(!ops(g, p, e).some(q => q.startsWith('snip'))); g.setEdge(e, E.door, 0); assert.ok(!ops(g, p, e).some(q => q.startsWith('snip')));
  // สองคนตัดพร้อมกัน และคนที่ส่งคีมให้เพื่อนกลางคัน
  const { p: q, b: c } = join(g, 'เพื่อน', 1); q.x = p.x; q.z = p.z; q.prot = 1e9; q.inv = []; g.setEdge(e, E.door, ES.locked); b.cmd({ k: 'op', o: 'edge', id: e, op: 'snip' }); run(g, 1, () => clear(g)); b.cmd({ k: 'give', to: q.id, u: p.inv[0].u, n: 1 }); run(g, 3, () => clear(g)); assert.ok(w.getS(e) & ES.locked, 'ไม่มีคีมแล้วต้องตัดไม่ได้'); assert.equal(every(g, 'cutter'), 1); void c;
});

// ───────── แท่งระเบิด ─────────
const lying = (g: Game): number => [...g.items.values()].reduce((n, i) => n + (i.t === T('dynamite') ? i.n : 0), 0), fuses = (g: Game): number => ((g.gear!.save() as { blast?: { s: unknown[] } }).blast?.s.length ?? 0);
const boom = (g: Game, x: number, z: number, by: Pl | null): [number, number][] => wave(g, x, z, by, 0);
/** ยืนไกล ๆ ให้พ้นแรงระเบิด */
const away = (p: Pl, x: number, z: number, d = 14): void => { p.x = x - d; p.z = z; };
test('แท่งระเบิด: ไม่มีไฟแช็กขว้างและวางไม่ได้ มีแล้วหักหนึ่งแท่ง ชนวนไหม้ราวสี่วินาทีแล้วระเบิดครั้งเดียว', () => {
  const { g, p, b, x, z } = yard(12); kit(g, p, ['dynamite', 4]); p.eq.main = p.inv[0].u; b.cmd({ k: 'throw', x: x + 9, z }); b.cmd({ k: 'gear', o: 'dlay', id: p.inv[0].u }); run(g, 1.6); assert.equal(count(p.inv, 'dynamite'), 4); assert.equal(fuses(g), 0); assert.ok(told(b, /ต้องมีไฟแช็ก/) >= 2);
  kit(g, p, ['dynamite', 4], ['lighter', 1]); p.inv[1].c = 5; p.eq.main = p.inv[0].u; p.cool = 0; b.cmd({ k: 'throw', x: x + 9, z }); assert.equal(count(p.inv, 'dynamite'), 3); assert.equal(p.inv[1].c, 4); run(g, 1.4); assert.equal(fuses(g), 1); assert.equal(fxs(b, 'fuse'), 1); assert.equal(fxs(b, 'dyn'), 0); run(g, 2.6); assert.equal(fxs(b, 'dyn'), 0, 'ระเบิดเร็วไป'); run(g, 1.4); assert.equal(fxs(b, 'dyn'), 1); assert.equal(fuses(g), 0); assert.equal(p.s.hp, 100, 'ขว้างไกล 9 เมตรต้องไม่โดน');
  // วางแล้วจุด กดรัวก็ได้แท่งเดียว และวิ่งหนีทัน
  for (let i = 0; i < 3; i++) b.cmd({ k: 'gear', o: 'dlay', id: p.inv[0].u }); run(g, 1.5); assert.equal(count(p.inv, 'dynamite'), 2); assert.equal(fuses(g), 1); assert.ok(told(b, /วิ่งให้ห่าง/) === 1); away(p, x, z); run(g, 5.2); assert.equal(fxs(b, 'dyn'), 2); assert.equal(count(p.inv, 'dynamite') + lying(g) + fuses(g), 2);
  // ทิ้งหรือส่งของระหว่างกำลังจุด
  b.cmd({ k: 'gear', o: 'dlay', id: p.inv[0].u }); run(g, .5); b.cmd({ k: 'drop', u: p.inv[0].u, n: 2 }); run(g, 1.5); assert.equal(count(p.inv, 'dynamite') + lying(g), 2); assert.equal(fuses(g), 0); assert.ok(told(b, /ไม่อยู่ในกระเป๋าแล้ว/) === 1);
});
test('แท่งระเบิด: ซอมบี้ในสามเมตรตาย ไกลกว่านั้นล้ม คนเจ็บลดลงตามระยะ กำแพงบังได้', () => {
  reseed(5); const { g, p, x, z } = yard(12), X = x + .5, Z = z + .5; away(p, X, Z); const at = [1, 2, 2.9, 4.6, 5.3, 7, 9], L = at.map((d, i) => zed(g, X + Math.sin(i * .9) * d, Z + Math.cos(i * .9) * d, { hp: 70 })); boom(g, X, Z, p); assert.deepEqual(L.map(q => g.zeds.by.has(q.id)), [false, false, false, true, true, true, true]); assert.equal(p.kills, 3); assert.ok(L.slice(3, 5).filter(q => q.st === ZT.down).length >= 1, 'ตัวที่รอดต้องล้ม'); assert.ok(L[3].hp < 70 && L[6].hp === 70); clear(g);
  // คน: ระยะไหนเจ็บเท่าไร
  const hit = (d: number, q = p, by: Pl | null = p): number => { heal(q); q.dead = false; q.down = 0; q.prot = 0; q.x = X + d; q.z = Z; boom(g, X, Z, by); const h = q.dead || q.down > 0 ? 100 : 100 - q.s.hp; q.dead = false; q.down = 0; heal(q); q.prot = 1e9; return h; }, D = [1.2, 3.1, 4, 4.8, 5.2].map(d => hit(d)); console.log(`คนเต็มร้อยโดนที่ 1.2/3.1/4/4.8/5.2 เมตร: ${D.map(v => v.toFixed(0)).join('/')}`); assert.equal(D[0], 100); assert.ok(D[1] < 80 && D[1] > 40, 'เกินสามเมตรต้องไม่ตายทันที'); assert.ok(D[2] < D[1] && D[3] < D[2] && D[3] > 0); assert.equal(D[4], 0);
  // กติกาไม่ทำร้ายกัน: เพื่อนไม่เจ็บ เปิดให้ทำร้ายกันแล้วเจ็บ
  const { p: q } = join(g, 'เพื่อน', 1); away(p, X, Z); assert.equal(g.opt.pvp, false); assert.equal(hit(1.5, q, p), 0); g.opt.pvp = true; assert.ok(hit(2.5, q, p) > 50); g.opt.pvp = false;
  // กำแพงปูนไกลเกินทะลุ บังได้ทั้งคนและซอมบี้
  for (let i = -4; i < 5; i++) g.setEdge(idx(x + 3, z + i) * 2 + 1, E.wall, 0); assert.equal(hit(2.9), 0, 'หลังกำแพงต้องไม่เจ็บ'); away(p, X, Z); const s = zed(g, X + 2.9, Z, { hp: 70 }); boom(g, X, Z, p); assert.ok(g.zeds.by.has(s.id) && s.hp === 70);
  // กำแพงชิดแท่งระเบิดทะลุ คนข้างหลังโดนบางส่วน
  for (let i = -4; i < 5; i++) { g.setEdge(idx(x + 3, z + i) * 2 + 1, E.none, 0); g.setEdge(idx(x + 1, z + i) * 2 + 1, E.wall, 0); } const part = hit(2.5); assert.equal(g.w.getK(idx(x + 1, z) * 2 + 1), E.opening); assert.ok(part > 15 && part < 50, `หลังกำแพงที่ทะลุโดน ${part.toFixed(0)}`);
});
test('แท่งระเบิด: กำแพงทะลุเป็นช่องเดินผ่านได้ ประตูเหล็กหลุด หน้าต่างแตก รั้วพัง แต่ราวสะพาน ขอบแผนที่ และธงฐานไม่พัง', () => {
  const { g, p, b, x, z } = yard(12), w = g.w, N = (i: number): number => idx(x + i, z) * 2; away(p, x, z); for (let i = -4; i < 5; i++) g.setEdge(N(i), E.wall, 0); boom(g, x + .4, z + .5, p); const open = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter(i => w.getK(N(i)) === E.opening); assert.deepEqual(open, [-1, 0]); assert.equal(w.getS(N(0)), BLOWN); assert.deepEqual(w.move(x + .5, z + .6, 0, -1.2, .27).map(v => +v.toFixed(1)), [x + .5, z - .6].map(v => +v.toFixed(1)), 'ต้องเดินผ่านช่องได้');
  const q = zed(g, x + .5, z - 5, { hp: 1e6, sp: 1.6 }); p.x = x + .5; p.z = z + 4; run(g, 7, () => { q.tgt = p.id; q.gx = p.x; q.gz = p.z; q.mem = 9; q.cd = 9; }); assert.ok(q.z > z, 'ซอมบี้ต้องเดินผ่านช่องได้'); clear(g); away(p, x, z);
  // ไกลเกินไปกำแพงไม่ทะลุ
  for (let i = -4; i < 5; i++) g.setEdge(N(i), E.wall, 0); boom(g, x + .4, z + 1.9, p); assert.ok([-1, 0, 1].every(i => w.getK(N(i)) === E.wall));
  const after = (k: number, s = 0, d = 1): [number, number] => { g.setEdge(N(0), k, s); boom(g, x + .5, z + d, p); return [w.getK(N(0)), w.getS(N(0))]; }, wide = ES.open | ES.broken; assert.deepEqual(after(E.door, ES.locked | (STEEL << ES.metalShift)), [E.door, wide], 'ประตูเหล็ก'); assert.deepEqual(after(E.shutter, ES.locked | (4 << ES.plankShift)), [E.shutter, wide]); assert.deepEqual(after(E.window, 3 << ES.plankShift), [E.window, ES.broken]); assert.deepEqual(after(E.window, 0, 4), [E.window, ES.broken], 'หน้าต่างแตกได้ไกลกว่า'); assert.deepEqual(after(E.mesh), [E.opening, CUT]); for (const k of [E.pwall, E.pdoor, E.lowfence]) assert.equal(after(k, k === E.pwall ? 2 << ES.metalShift : 0)[0], E.none, String(k)); assert.deepEqual(after(E.blockwall), [E.opening, BLOWN]); assert.equal(after(E.rail)[0], E.rail);
  // แนวขอบแผนที่
  const m = idx(2, 300) * 2 + 1; g.setEdge(m, E.wall, 0); boom(g, 2.5, 300.5, p); assert.equal(w.getK(m), E.wall);
  // ของที่ผู้เล่นสร้าง ธงฐาน ของตกออกมาไม่หาย
  const f = g.addObj(OT('baseflag'), x, z + 3, 0), rest = g.addObj(OT('restpt'), x - 1, z + 1, 0), c = g.addObj(OT('crate'), x + 1, z + 3, 0), far = g.addObj(OT('crate'), x + 5, z + 3, 0); g.conts.set('o' + c.id, [g.item('water'), g.item('cannedfish', 3)]); g.items.clear(); boom(g, x + 1.5, z + 2.5, p); assert.ok(w.objs.has(f.id) && !g.s.os.get(f.id)?.hp, 'ธงฐานต้องไม่โดน'); assert.ok(w.objs.has(rest.id) && !g.s.os.get(rest.id)?.hp, 'จุดพักของทีมต้องไม่โดน'); assert.equal(w.objs.has(c.id), false); assert.ok(w.objs.has(far.id)); assert.equal([...g.items.values()].reduce((n, i) => n + i.n, 0), 4); g.opt.pvp = true; boom(g, x + .5, z + 2.5, p); assert.ok((g.s.os.get(f.id)?.hp ?? 0) > 0); g.opt.pvp = false; void b;
});
test('แท่งระเบิด: ตู้เซฟเปิดโดยของข้างในครบ ตู้ของภารกิจไม่พัง รถพังตามระยะ', () => {
  const { g, p, x, z } = yard(12), w = g.w; away(p, x, z); const s = [...w.objs.values()].find(o => o.t === SAFE)!; assert.ok(s, 'เมืองต้องมีตู้เซฟ'); const [cx, cz] = w.objCenter(s), h = new Game('BASE', 1, g.save()), want = h.open('o' + s.id)!.map(i => [i.t, i.n]); const near = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, c]) => [cx + a, cz + c]).find(([a, c]) => w.reach(cx, cz, a, c) && !w.block[idx(Math.floor(a), Math.floor(c))])!; boom(g, near[0], near[1], p); assert.equal(dialed(g.s, s.id), DIGITS); assert.ok(w.objs.has(s.id)); assert.deepEqual(g.open('o' + s.id)!.map(i => [i.t, i.n]), want); assert.equal(g.book.of(p).safe, 1);
  const c = g.addObj(OT('drawer'), x, z, 0); g.questAt.set(c.id, 'fuse'); boom(g, x + .5, z + 1.4, p); assert.ok(w.objs.has(c.id), 'ตู้ที่มีของภารกิจต้องไม่พัง'); g.questAt.delete(c.id);
  const v = [...g.vehs.values()].find(q => VEHS[q.k].id === 'sedan') ?? [...g.vehs.values()][0]; v.x = x + 5; v.z = z + 5; v.a = 0; v.hp = VEHS[v.k].hp; const hp = v.hp; boom(g, v.x + VEHS[v.k].hw + 3, v.z, p); const a = hp - v.hp; boom(g, v.x + VEHS[v.k].hw + .4, v.z, p); assert.ok(a > 20 && hp - v.hp - a > a * 2, `รถเสียหาย ${a.toFixed(0)} แล้ว ${(hp - v.hp - a).toFixed(0)}`);
});
test('แท่งระเบิด: ผนังห้องล็อกทะลุแล้วตัวข้างในออกมา ประตูยังล็อกเหมือนเดิม', () => {
  const { g, p } = yard(12), w = g.w, V = g.haul!.vaults.filter(q => !q.on && q.n > 0); assert.ok(V.length, 'ต้องมีห้องล็อกที่มีซอมบี้'); let done = 0; for (const v of V) {
    const own = new Set(v.cells), e = v.cells.flatMap(i => [[i * 2, i - MAP], [i * 2 + 1, i - 1], [(i + MAP) * 2, i + MAP], [(i + 1) * 2 + 1, i + 1]]).find(([e, o]) => w.getK(e) === E.wall && !own.has(o) && !w.block[o] && w.floor[o] !== FL.water && Math.hypot(w.edgeMid(e)[0] - w.edgeMid(v.e)[0], w.edgeMid(e)[1] - w.edgeMid(v.e)[1]) > 3); if (!e) continue;
    const [mx, mz] = w.edgeMid(e[0]), ox = e[1] % MAP + .5, oz = Math.floor(e[1] / MAP) + .5; p.x = ox + 30; p.z = oz; clear(g); const s = w.getS(v.e), n = g.book.of(p).vault ?? 0; if ([...Array(9).keys()].some(q => [0, 1].some(o => { const i = idx(Math.floor(mx) + q % 3 - 1, Math.floor(mz) + Math.floor(q / 3) - 1) * 2 + o; return w.getK(i) === E.window; }))) continue; boom(g, mx + (ox - mx) * .8, mz + (oz - mz) * .8, p); if (w.getK(e[0]) !== E.opening) continue; done++; assert.equal(v.on, true); assert.equal(w.getS(v.e), s); assert.ok(g.zeds.list.length >= 1, 'ตัวข้างในต้องออกมา'); assert.equal(g.book.of(p).vault, n + 1); break;
  } assert.equal(done, 1, 'หาผนังห้องล็อกมาลองไม่ได้');
});
test('แท่งระเบิด: รังซอมบี้พังทันที นับเหมือนเผารัง ด่านสึกแต่ไม่หายในแท่งเดียว', () => {
  const { g, p, b } = solo(); g.gang.update = () => { /* ไม่ให้โจรมากวน */ }; p.prot = 1e9; const r = g.turf.rows[3], o = g.w.objs.get(r.nest)!, n = g.book.of(p).nest ?? 0; p.x = o.x + 1; p.z = o.z + 20; const side = [[-.6, 1], [2.6, 1], [1, -.6], [1, 2.6]].map(([a, c]) => [o.x + a, o.z + c]).find(([a, c]) => g.w.reachObj(o, a, c) && !g.w.block[idx(Math.floor(a), Math.floor(c))])!; boom(g, side[0], side[1], p); assert.equal(r.s, 1); assert.equal(g.w.objs.has(o.id), false); assert.equal(g.book.of(p).nest, n + 1); run(g, .2); assert.ok(b.msgs.some(m => m.k === 'big' && /ระเบิดรัง/.test(m.m)));
  const q = g.turf.gates[0]; q.hp = 100; (g.turf as unknown as { raise(q: unknown): void }).raise(q); const k = g.w.objs.get(q.objs[0])!; boom(g, k.x + .5, k.z + .5, p); assert.ok(q.hp > 0 && q.hp < 60, `ด่านเหลือ ${q.hp}`);
});
test('แท่งระเบิด: ลามไปแท่งที่วางอยู่ใกล้ ๆ ลังวัตถุระเบิด และแท่งที่จุดไว้ ไม่มีแท่งไหนค้างหรือระเบิดซ้ำ', () => {
  const { g, p, b, x, z } = yard(12); away(p, x, z); g.items.clear(); g.dropItem(g.item('dynamite', 3), x + 2, z); g.dropItem(g.item('dynamite', 1), x + 8, z); const c = g.addObj(OT('tnt'), x, z + 2, 0); g.conts.set('o' + c.id, [g.item('dynamite', 2), g.item('nails', 30)]); kit(g, p, ['dynamite', 1], ['lighter', 1]); p.inv[1].c = 5; const land = g.gear!.blast as unknown as { light(p: Pl, x: number, z: number, tx: number, tz: number, t: number): void }; land.light(p, x + .5, z + .5, x + .5, z + .5, 1); land.light(p, x + .5, z - 1.5, x + .5, z - 1.5, 30); run(g, 6, () => clear(g)); assert.equal(fxs(b, 'dyn'), 1 + 1 + 3 + 2); assert.equal(fuses(g), 0); assert.equal(lying(g), 1, 'แท่งที่ไกล 8 เมตรต้องไม่ลาม'); assert.equal(g.w.objs.has(c.id), false); assert.equal([...g.items.values()].find(i => i.t === T('nails'))?.n, 30);
  // มีกำแพงคั่นไม่ลาม
  g.items.clear(); for (let i = -4; i < 5; i++) g.setEdge(idx(x + 2, z + i) * 2 + 1, E.wall, 0); g.dropItem(g.item('dynamite', 1), x + 2.6, z + .5); assert.equal(boom(g, x + .2, z + .5, p).length, 0); assert.equal(lying(g), 1);
});
test('แท่งระเบิด: ดังไปทั้งย่าน ฝูงแห่มาไม่เกินหนึ่งฝูงต่อสี่สิบวินาที และปลุกคนหลับ', () => {
  reseed(8); const { g, p, b, x, z } = yard(12); away(p, x, z, 40); const L: [number, number][] = [], f = g.zeds.noise; g.zeds.noise = (u, v, r, h) => { L.push([r, h ?? 0]); f.call(g.zeds, u, v, r, h); }; const q = zed(g, x + 80, z); p.sleep = true; p.bed = 1; const land = g.gear!.blast as unknown as { light(p: Pl, x: number, z: number, tx: number, tz: number, t: number): void }; land.light(p, x, z, x, z, .1); land.light(p, x + 1, z + 5, x + 1, z + 5, .4); run(g, .3); assert.ok(L.some(([r, h]) => r >= 90 && r <= 110 && h >= 8)); assert.ok(q.mem > 60 && Math.hypot(q.gx - x, q.gz - z) < 12, 'ซอมบี้ไกล 80 เมตรต้องหันมา'); assert.equal(p.sleep, false); g.zeds.noise = f; const far = g.zeds.spawnFar.bind(g.zeds); let n = 0; g.zeds.spawnFar = (...a) => { const l = far(...a); if (a[1] === x) { n += l.length; assert.ok(l.every(q => Math.hypot(q.x - x, q.z - z) > 25), 'ฝูงโผล่ใกล้เกินไป'); } return l; }; run(g, 4); assert.equal(fxs(b, 'horde'), 1); assert.ok(n >= 5 && n <= 16, `แห่มา ${n} ตัว`); assert.ok(told(b, /ดังไปทั้งย่าน/) === 1);
});
test('แท่งระเบิด: เซฟตอนชนวนกำลังไหม้แล้วโหลดกลับ ยังระเบิดครั้งเดียว ข้อมูลเสียถูกข้าม เซฟเก่าโหลดได้', () => {
  const { g, p, b, x, z } = yard(12); kit(g, p, ['dynamite', 2], ['lighter', 1]); p.inv[1].c = 5; b.cmd({ k: 'gear', o: 'dlay', id: p.inv[0].u }); run(g, 2); assert.equal(fuses(g), 1); const s = g.save(), h = new Game('BASE', 1, s); assert.equal(fuses(h), 1); h.gang.update = () => { /* */ }; assert.deepEqual(JSON.parse(h.save()).gear.blast.s.length, 1); const r = join(h, 'คนใหม่', 1); r.p.prot = 1e9; r.p.x = x - 20; r.p.z = z; assert.equal(fxs(r.b, 'fuse'), 1, 'คนที่เข้ามาทีหลังต้องเห็นชนวนที่ไหม้อยู่'); run(h, 6, () => clear(h)); assert.equal(fxs(r.b, 'dyn'), 1); assert.equal(fuses(h), 0); assert.equal(JSON.parse(h.save()).gear.blast, undefined);
  const d = JSON.parse(s); d.gear.blast = { s: [null, [1, 2], ['a', 3, 1, 2], [NaN, 5, 1, 1], [x, z, 1, 99], [-4, 5, 1, 1]] }; const k = new Game('BASE', 1, JSON.stringify(d)); assert.equal(fuses(k), 1); d.gear.blast = 'พัง'; assert.equal(fuses(new Game('BASE', 1, JSON.stringify(d))), 0); delete d.gear; const o = new Game('BASE', 1, JSON.stringify(d)); assert.equal(fuses(o), 0); run(o, .5);
});
test('แท่งระเบิด: สัตว์เจ็บแต่หมาของเพื่อนไม่โดน ผู้รอดชีวิตไม่โดนตามกติกา โจรโดนแล้วหันมาเล่นงานคนขว้าง', () => {
  const { g, p, x, z } = yard(12); away(p, x, z); const X = x + .5, Z = z + .5, dog = g.beasts.add(0, X + 1.5, Z)!, mine = g.beasts.add(0, X - 1.5, Z)!; mine.own = p.id; const h = mine.hp; boom(g, X, Z, p); assert.ok(dog.dead, 'หมาจรในระยะเมตรครึ่งต้องไม่รอด'); assert.equal(mine.hp, h); assert.ok(!mine.dead);
  const f = g.folk.men[0]; f.s = PS.follow; f.p.x = X + 2; f.p.z = Z; f.p.s.hp = 100; f.p.prot = 0; assert.ok(g.folk.around.includes(f)); boom(g, X, Z, p); assert.equal(f.p.s.hp, 100); g.opt.pvp = true; boom(g, X, Z, p); assert.ok(f.p.s.hp < 40); g.opt.pvp = false; f.p.x += 90;
  const m = (g.gang as unknown as { summon(i: number, x: number, z: number): Bad }).summon(1, X + 3.4, Z), n = m.p.s.hp; boom(g, X, Z, p); assert.ok(m.p.s.hp < n - 20, `โจรเหลือ ${m.p.s.hp}`); assert.equal(m.mad, p.id);
});
test('แท่งระเบิด: กลางฝูงสองร้อยตัวกับคนเจ็ดคน เซิร์ฟเวอร์ใช้เวลาสั้นพอ', () => {
  const { g, p, x, z } = yard(12); for (let i = 0; i < 6; i++) join(g, 'เพื่อน' + i).p.prot = 1e9; g.zeds.populate(g.zeds.want); for (let i = 0; i < 200; i++) zed(g, x + Math.sin(i) * (1 + i % 12), z + Math.cos(i) * (1 + i % 12)); away(p, x, z); const T0: number[] = []; for (let k = 0; k < 12; k++) { const t = performance.now(); boom(g, x + .5 + k % 3, z + .5, p); T0.push(performance.now() - t); }
  T0.sort((a, b) => a - b); console.log(`ระเบิดหนึ่งลูก: กลาง ${T0[6].toFixed(1)} ms ช้าสุด ${T0[11].toFixed(1)} ms`); assert.ok(T0[6] < 25, `${T0[6].toFixed(1)} ms`); const L = g.gear!.blast, t = performance.now(); for (let i = 0; i < 20000; i++) L.update(.05); assert.ok((performance.now() - t) / 20000 < .02, 'ตอนไม่มีอะไรจุดอยู่ต้องแทบไม่กินเวลา');
});
