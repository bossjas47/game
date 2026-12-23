/** ยึดเมืองคืนทีละย่าน: รัง ทางเข้า ด่าน จุดพัก และฝูงเร่ร่อน */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/server/game';
import { refill } from '../src/server/spread';
import { BLK, GRID, NEST, POST, REST } from '../src/server/turf';
import type { Pl } from '../src/server/types';
import { FL } from '../src/shared/const';
import { OBJS } from '../src/shared/defs';
import { PRESETS, presetOf, presetOpt } from '../src/shared/rules';
import { T } from '../src/shared/items';
import { objOps } from '../src/shared/state';
import { BURN_GAS, TURFS, gateCells, turfAt, turfName } from '../src/shared/turf';
import { idx } from '../src/shared/world';
import { ZS, ZT } from '../src/shared/zombies';
import type { Bot } from './bots';
import { heal, join, kit, secs, solo } from './kit';

const by = (g: Game, t: number): number => [...g.w.objs.values()].filter(o => o.t === t).length;
/** ไปยืนข้างของชิ้นนี้ */
function stand(g: Game, p: Pl, id: number): void { const o = g.w.objs.get(id)!, d = OBJS[o.t], cx = o.x + d.w / 2, cz = o.z + d.d / 2; for (let k = 0; k < 64; k++) { const a = k / 64 * 6.283, r = d.w / 2 + .5, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (g.w.block[idx(Math.floor(x), Math.floor(z))]) continue; const q = g.w.move(x, z, 0, 0, .27); if (Math.hypot(q[0] - x, q[1] - z) < .05 && g.w.reachObj(o, x, z)) { p.x = x; p.z = z; p.prot = g.time + 1e9; return; } } throw new Error('ไม่มีที่ยืนข้าง ' + d.n); }
/** เผารังของย่าน i แบบผู้เล่นทำ */
function burn(g: Game, p: Pl, b: Bot, i: number): void { const r = g.turf.rows[i]; stand(g, p, r.nest); kit(g, p, ['lighter', 1], ['gascan', 1]); p.inv[1].c = 9; b.cmd({ k: 'op', o: 'obj', id: r.nest, op: 'nestf' }); secs(g, 4); }
/** ตั้งด่านทุกทางของย่าน i */
function wall(g: Game, p: Pl, b: Bot, i: number): void { for (const q of g.turf.rows[i].g) { if (q.hp > 0) continue; for (const v of g.vehs.values()) if (gateCells(q.l).some(([x, z]) => g.vehDist(v, x + .5, z + .5) < .8)) v.x += 14; stand(g, p, q.post); kit(g, p, ['hammer', 1], ['plank', 3], ['scrap', 2], ['nails', 6]); b.cmd({ k: 'op', o: 'obj', id: q.post, op: 'gate' }); secs(g, 9); assert.ok(q.hp > 99, `ตั้งด่านย่าน ${i} ไม่สำเร็จ`); } }

test('ทุกย่านมีรังหนึ่งรังในอาคารที่เดินถึง มีทางเข้าหนึ่งถึงสามทาง ไม่ชิดจุดเริ่มต้น', () => {
  for (const seed of [77, 901, 5, 1234]) {
    const g = new Game('T', seed), w = g.w; assert.equal(by(g, NEST), g.turf.rows.length, `เมือง ${seed} มีย่านที่ไม่มีรัง`);
    for (const r of g.turf.rows) { const o = w.objs.get(r.nest)!; assert.equal(turfAt(o.x + 1, o.z + 1), r.i, 'รังอยู่นอกย่าน'); assert.ok(w.bld[idx(o.x, o.z)], 'รังอยู่กลางแจ้ง'); assert.ok(Math.hypot(o.x - w.spawn.x, o.z - w.spawn.z) > 40, 'รังชิดจุดเริ่มต้น'); assert.ok(r.g.length >= 1 && r.g.length <= 3, `${turfName(w, r.i)} มีทางเข้า ${r.g.length} ทาง`); for (const q of r.g) assert.ok(q.post && w.objs.has(q.post), 'ไม่มีเสาทางเข้า'); }
    assert.equal(by(g, POST), g.turf.gates.length); assert.ok(g.turf.gates.some(q => q.of.length > 1), 'ย่านติดกันควรใช้ด่านเดียวกันได้'); assert.equal(new Set(g.turf.rows.map(r => turfName(w, r.i))).size, g.turf.rows.length, 'ชื่อย่านซ้ำกัน');
  }
});
test('เผารัง: ต้องมีน้ำมันกับไฟ ไหม้แล้วซอมบี้แห่มา ของตกอยู่ในเถ้า ย่านเงียบลงครึ่งหนึ่ง', () => {
  const { g, p, b } = solo(); const r = g.turf.rows[3], o = g.w.objs.get(r.nest)!; stand(g, p, r.nest); secs(g, 1); assert.ok(r.seen, 'ยืนข้างรังแล้วยังไม่เจอ'); assert.ok(b.msgs.some(m => m.k === 'turf' && m.s.find(q => q.i === 3)?.n)); kit(g, p, ['lighter', 1]); assert.equal(objOps(g.s, g.actor(p), o)[0].ok, false, 'ไม่มีน้ำมันก็เผาได้');
  burn(g, p, b, 3); assert.ok(r.burn > 0, 'จุดไฟไม่ติด'); assert.equal(p.inv.find(i => i.t === T('gascan'))?.c, 9 - BURN_GAS); p.x += 20; p.z += 20; heal(p); let most = 0; for (let i = 0; i < 48 * 20; i++) { g.tick(); most = Math.max(most, g.zeds.list.length); heal(p); p.prot = g.time + 9; } assert.ok(most >= 15, `แห่มาแค่ ${most} ตัว`);
  assert.equal(r.s, 1); assert.ok(!g.w.objs.has(o.id), 'รังยังอยู่'); assert.ok([...g.items.values()].filter(i => Math.hypot(i.x - o.x - 1, i.z - o.z - 1) < 3).length >= 2, 'ไม่มีของในเถ้า'); assert.ok(g.turf.left('town') < .95 && g.turf.left('town') > .7, `เหลือ ${g.turf.left('town')}`);
});
test('ปิดทางเข้าครบหลังเผารังแล้วย่านสงบ ไม่มีซอมบี้เกิดในย่าน ที่อื่นไม่แน่นขึ้นมาแทน', () => {
  const { g, p, b } = solo(); burn(g, p, b, 3); secs(g, 45); wall(g, p, b, 3); const r = g.turf.rows[3]; assert.equal(r.s, 2, 'ปิดครบแล้วยังไม่สงบ'); assert.ok(b.msgs.some(m => m.k === 'big' && m.m.includes('สงบแล้ว'))); p.x = 20; p.z = 480;
  g.zeds.list.length = 0; g.zeds.by.clear(); for (let k = 0; k < 90; k++) refill(g); const inside = g.zeds.list.filter(z => turfAt(z.x, z.z) === 3).length, town = g.zeds.list.filter(z => turfAt(z.x, z.z) >= 0 && turfAt(z.x, z.z) < 3).length; assert.equal(inside, 0, `มีซอมบี้เกิดในย่านที่สงบ ${inside} ตัว`); assert.ok(town > 90, `ย่านอื่นมี ${town} ตัว`); assert.ok(g.zeds.list.length < g.zeds.want * 1.06, 'ทั้งแผนที่แน่นกว่าเดิม');
  // ย่านข้าง ๆ ใช้ด่านร่วมกัน เหลือทางเข้าน้อยลง
  assert.ok(g.turf.rows[2].g.filter(q => q.hp <= 0).length < g.turf.rows[2].g.length);
});
test('ด่าน: คน รถ และรถพุ่มพวงผ่านได้ ซอมบี้ล้ม ด่านสึกจนพังแล้วย่านไม่สงบ ซ่อมและรื้อได้', () => {
  const { g, p, b } = solo(); wall(g, p, b, 3); const r = g.turf.rows[3], q = r.g[0], [mx, mz] = g.turf.mid(q), v = q.l.v; assert.ok(by(g, GRID) >= 8 && by(g, BLK) >= 4);
  let gap = 0, best = 0; for (let k = -1; k <= q.l.n; k++) { const x = v ? q.l.x : q.l.x + k, z = v ? q.l.z + k : q.l.z; if (!g.w.block[idx(x, z)] && !g.w.post[idx(x, z)]) best = Math.max(best, ++gap); else gap = 0; } assert.ok(best >= 3, `ช่องกลางด่านกว้าง ${best} ม. รถผ่านไม่ได้`);
  const a = g.zeds.add(0, mx + (v ? -.6 : 0), mz + (v ? 0 : -.6), { gx: mx + (v ? 6 : 0), gz: mz + (v ? 0 : 6), mem: 20, wx: mx + (v ? 6 : 0), wz: mz + (v ? 0 : 6) }), hp = q.hp; let fell = false; p.x = 20; p.z = 480; p.prot = g.time + 1e9; for (let i = 0; i < 100; i++) { g.tick(); if (a.st === ZT.down) fell = true; } assert.ok(fell, 'ซอมบี้เดินข้ามตะแกรงได้สบาย'); assert.ok(q.hp < hp);
  r.s = 2; g.turf.wear(q, 60); secs(g, .2); assert.ok(b.msgs.some(m => m.k === 'msg' && m.m.includes('ใกล้พัง'))); stand(g, p, q.post); kit(g, p, ['hammer', 1], ['scrap', 1], ['nails', 2]); b.cmd({ k: 'op', o: 'obj', id: q.post, op: 'gmend' }); secs(g, 6); assert.ok(q.hp > 70, `ซ่อมแล้วได้ ${q.hp}`);
  g.turf.wear(q, 200); assert.equal(r.s, 1, 'ด่านพังแล้วย่านยังสงบ'); assert.equal(q.objs.length, 0); assert.ok([...g.w.objs.values()].filter(o => (o.t === BLK || o.t === GRID) && Math.hypot(o.x - mx, o.z - mz) < 8).length === 0, 'ซากด่านยังขวางอยู่');
  const u = r.g[1]; stand(g, p, u.post); b.cmd({ k: 'op', o: 'obj', id: u.post, op: 'gundo' }); secs(g, 4); assert.equal(u.hp, 0, 'รื้อด่านไม่ได้');
});
test('จุดพัก: ตั้งได้เฉพาะย่านที่สงบ ย่านละจุด ตายแล้วเลือกเกิดที่นั่นได้', () => {
  const { g, p, b } = solo(); const r = g.turf.rows[3], mats = (): void => kit(g, p, ['bamboo', 4], ['rag', 6], ['rope', 1]); const free = (): [number, number] => { const [x0, z0, x1, z1] = TURFS[3].r; for (let z = z0 + 20; z < z1 - 20; z++) for (let x = x0 + 20; x < x1 - 20; x++) { let ok = true; for (let j = -2; j < 5 && ok; j++) for (let i = -2; i < 5; i++) { const q = idx(x + i, z + j); if (g.w.block[q] || g.w.bld[q] || g.w.at[q]?.length || g.w.kN[q] || g.w.kW[q] || g.w.floor[q] === FL.water) { ok = false; break; } } if (ok) return [x, z]; } throw new Error('ไม่มีที่ว่าง'); };
  const [x, z] = free(), put = (dx = 0): void => { p.x = x + dx - .8; p.z = z + 1; mats(); b.cmd({ k: 'build', id: 'restpt', x: x + dx, z, r: 0, e: 0 }); secs(g, 9); }; put(); assert.equal(by(g, REST), 0, 'ตั้งในย่านที่ยังมีรังได้');
  burn(g, p, b, 3); secs(g, 45); wall(g, p, b, 3); put(); assert.equal(by(g, REST), 1, b.msgs.filter(m => m.k === 'msg').slice(-2).map(m => (m as { m: string }).m).join()); const o = [...g.w.objs.values()].find(q => q.t === REST)!; assert.ok(b.w.objs.has(o.id)); secs(g, 1); assert.equal(g.s.turf!.find(q => q.i === 3)!.r![2], o.id); put(3); assert.equal(by(g, REST), 1, 'ตั้งซ้ำในย่านเดียวกันได้');
  p.x = 20; p.z = 480; p.home = null; g.hurt(p, 999, 'fall', 'ทดสอบ', p.x, p.z); p.down = .01; secs(g, 1); assert.ok(p.dead); b.cmd({ k: 'respawn', prof: 0, at: o.id }); secs(g, 1); assert.ok(!p.dead && Math.hypot(p.x - o.x - 1, p.z - o.z - 1) < 4, `เกิดห่างจุดพัก ${Math.hypot(p.x - o.x - 1, p.z - o.z - 1).toFixed(0)} ม.`); void r;
});
test('บันทึกแล้วเปิดใหม่ได้เหมือนเดิม ห้องเก่าที่ยังไม่มีระบบนี้ได้รังกับเสาครบโดยไม่ทับของเดิม', () => {
  const { g, p, b } = solo(); burn(g, p, b, 3); secs(g, 45); wall(g, p, b, 3); secs(g, 1); const d = JSON.parse(g.save()), h = new Game('T', 1, JSON.stringify(d)); assert.deepEqual(h.turf.state(), g.turf.state()); assert.equal(by(h, NEST), by(g, NEST)); assert.equal(by(h, GRID), by(g, GRID));
  const old = JSON.parse(g.save()); delete old.turf; delete old.roam; const own = new Set([NEST, POST, BLK, GRID]); old.added = old.added.filter((o: { t: number }) => !own.has(o.t)); const k = new Game('T', 1, JSON.stringify(old)); assert.equal(by(k, NEST), k.turf.rows.length); assert.equal(by(k, POST), k.turf.gates.length); for (const o of old.added) assert.ok(k.w.objs.has(o.id), 'ของเดิมหาย');
  // ไหม้ค้างอยู่ตอนบันทึก เปิดมาไหม้ต่อจนหมด
  burn(g, p, b, 2); secs(g, 8); const m = new Game('T', 1, g.save()), { p: q } = join(m, 'คนใหม่'); assert.ok(m.turf.rows[2].burn > 10); q.prot = 1e9; secs(m, 45); assert.equal(m.turf.rows[2].s, 1);
});
test('ปิดระบบแล้วของหายไปจากเมือง เปิดใหม่กลับมาตามเดิม บ้านไร่กับสนามเล่นไม่มีรัง ห้องเก่าแบบนั้นก็ไม่โผล่ขึ้นมา', () => {
  const { g, p, b } = solo(); burn(g, p, b, 3); secs(g, 45); wall(g, p, b, 3); const n = by(g, GRID); g.time += 5; b.cmd({ k: 'rule', o: { turf: false } }); secs(g, .2); assert.equal(by(g, NEST) + by(g, POST) + by(g, GRID) + by(g, BLK), 0); assert.equal(g.turf.left('town'), 1); g.time += 5; b.cmd({ k: 'rule', o: { turf: true } }); secs(g, .2); assert.equal(by(g, NEST), g.turf.rows.length - 1); assert.equal(by(g, GRID), n); assert.equal(g.turf.rows[3].s, 2);
  for (const q of PRESETS) assert.equal(presetOf(presetOpt(q))?.id, q.id); const farm = PRESETS.find(q => q.id === 'farm')!, f = new Game('F', 9); f.reset(9, presetOpt(farm)); assert.equal(by(f, NEST), 0); const s = JSON.parse(f.save()); delete s.opt.turf; delete s.opt.roam; delete s.turf; const old = new Game('F', 9, JSON.stringify(s)); assert.equal(old.opt.turf, false, 'บ้านไร่ห้องเก่ามีรังโผล่ขึ้นมา'); assert.equal(by(old, NEST), 0);
});

// ───────── ฝูงเร่ร่อน ─────────
/** เดินเวลาโดยเก็บซอมบี้ทั่วไปออก เหลือแต่ตัวในฝูง */
function run(g: Game, s: number): void { for (let i = 0; i < s * 20; i++) { for (const z of g.zeds.list) if (!z.hd) g.zeds.by.delete(z.id); g.zeds.list = g.zeds.list.filter(z => z.hd); g.tick(); } }
/** ห้องวันที่ d ที่มีฝูงหนึ่งฝูง */
function herd(d = 6, seed = 77, prep?: (g: Game, p: Pl, b: Bot) => void): ReturnType<typeof solo> & { h: Game['roam']['list'][0] } { const s = solo(0, seed), { g, p } = s; prep?.(g, p, s.b); g.s.hour = (d - 1) * 24 + 9; g.plan.siege = g.plan.horde = g.plan.ghost = g.plan.supply = g.plan.heli = g.plan.wander = 1e9; g.roam.at = 0; g.roam.press = 1e9; p.prot = 1e9; p.x = 254; p.z = 260; for (let i = 0; i < 60 && !g.roam.list.length; i++) secs(g, .5); g.roam.at = 1e9; g.roam.list.length = Math.min(1, g.roam.list.length); assert.ok(g.roam.list.length, 'ไม่มีฝูงเกิด'); return { ...s, h: g.roam.list[0] }; }
test('ฝูงใหญ่ขึ้นทุกวัน เดินตามถนน ไกลคนเป็นแค่จุดไม่เปลืองแรง ใกล้คนเป็นตัวจริงแล้วกลับเป็นจุดได้', () => {
  const small = herd(2).h.n, { g, p, h } = herd(12); assert.ok(h.n > small * 1.6, `วันที่ 2 มี ${small} ตัว วันที่ 12 มี ${h.n} ตัว`); let far = 0, road = 0, n = 0, x = h.x, z = h.z; for (let i = 0; i < 240; i++) { run(g, 1); far += Math.hypot(h.x - x, h.z - z); x = h.x; z = h.z; n++; if (g.w.floor[idx(Math.floor(x), Math.floor(z))] === FL.asphalt) road++; if (h.real.length) break; } assert.ok(far > 40, `สี่นาทีเดินไป ${far.toFixed(0)} ม.`); assert.ok(road / n > .5, `อยู่บนถนน ${Math.round(road / n * 100)}%`); assert.equal(g.zeds.list.filter(q => q.hd).length, h.real.length);
  g.zeds.list.length = 0; g.zeds.by.clear(); h.real = []; const n0 = h.n; p.x = h.x + 70; p.z = h.z; for (let i = 0; i < 30; i++) g.tick(); assert.ok(h.real.length > n0 * .8, `เป็นตัวจริง ${h.real.length} จาก ${n0}`); const d = JSON.parse(g.save()); assert.equal(d.zeds.length, g.zeds.list.length - h.real.length, 'บันทึกตัวในฝูงซ้ำ'); assert.equal(d.roam.h[0][3], n0);
  const all = g.zeds.list.length, live = h.real.length; p.x = h.x > 256 ? 40 : 470; p.z = h.z > 256 ? 40 : 470; for (let i = 0; i < 40; i++) g.tick(); assert.equal(h.real.length, 0, 'ห่างแล้วยังเป็นตัวจริง'); assert.equal(g.zeds.list.length, all - live); assert.ok(h.n >= live - 2);
});
test('แตรล่อฝูงให้เลี้ยวตาม เสียงเบาไม่มีผล ฝูงจริงเดินเป็นกลุ่มไปถึง', () => {
  const { g, p, h } = herd(6); const X = h.x, Z = h.z, C = [...g.w.vehs]; void C; g.roam.hear(X + 30, Z, 20); assert.equal(h.lure, 0, 'เสียงเบาก็ล่อได้'); let to: [number, number] | null = null; for (let k = 0; k < 64 && !to; k++) { const a = k / 64 * 6.283, x = X + Math.sin(a) * 60, z = Z + Math.cos(a) * 60, i = idx(Math.floor(x), Math.floor(z)); if (x > 8 && z > 8 && g.w.floor[i] === FL.asphalt && !g.w.block[i]) to = [x, z]; } assert.ok(to); p.x = X + 100; p.z = Z; for (let i = 0; i < 20; i++) g.tick(); const M = (): typeof g.zeds.list => g.zeds.list.filter(q => q.hd === h.id), n = M().length; assert.ok(n > 10);
  p.x = to![0] > X ? to![0] + 62 : to![0] - 62; p.z = to![1]; for (let i = 0; i < 110 * 20; i++) { if (i % 16 === 0) g.noise(to![0], to![1], 46); g.tick(); } const near = M().filter(q => Math.hypot(q.x - to![0], q.z - to![1]) < 14).length; assert.ok(near > n * .6, `ตามเสียงแตรไปถึง ${near} จาก ${n}`);
});
test('ฝูงแตกเมื่อเหลือไม่กี่ตัว และแห่ไปกดดันด่านได้โดยไม่พังด่านที่ยังดีในครั้งเดียว', () => {
  const a = herd(6); a.p.x = a.h.x + 70; a.p.z = a.h.z; for (let i = 0; i < 30; i++) a.g.tick(); for (const q of a.g.zeds.list.filter(q => q.hd).slice(3)) a.g.zeds.kill(q, a.p, ''); for (let i = 0; i < 20; i++) a.g.tick(); assert.equal(a.g.roam.list.length, 0); assert.ok(a.b.msgs.some(m => m.k === 'big' && m.m.includes('แตกแล้ว'))); assert.ok(a.g.roam.at > a.g.hour + 8, 'ฝูงใหม่มาแทนทันที');
  const { g, p, b, h } = herd(6, 901, (g, p, b) => { wall(g, p, b, 3); g.turf.rows[3].s = 2; }); p.x = 470; p.z = 470; h.x = 254; h.z = 392; h.path = []; h.rest = 0; h.n = 40; g.roam.press = 0; run(g, .6); assert.equal(b.msgs.filter(m => m.k === 'msg' && m.m.includes('มุ่งไปที่ด่าน')).length, 1, 'ไม่เตือนตอนฝูงมุ่งไปที่ด่าน'); for (let i = 0; i < 900 && !(h.gate?.[1]); i++) run(g, 1); assert.ok(h.gate, 'ไปไม่ถึงด่าน'); const q = g.turf.gates[h.gate![0]], was = q.hp; run(g, 70); assert.ok(q.hp > 5 && q.hp < was - 20, `ด่านเหลือ ${q.hp} จาก ${was}`); assert.equal(h.gate, undefined, 'กดดันไม่เลิก');
});
test('ชายทะเล เกาะ และเหมืองยึดคืนได้เหมือนในเมือง ซอมบี้ที่แห่มาอยู่บนเกาะเดียวกัน ฝูงเร่ร่อนไม่ข้ามน้ำไปพังด่าน', () => {
  const { g, p, b } = solo(); for (const i of [19, 24, 25, 30]) {
    const r = g.turf.rows[i], n = turfName(g.w, i); burn(g, p, b, i); assert.ok(r.burn > 0, `${n} จุดไฟไม่ติด`); const was = new Set(g.zeds.list.map(z => z.id)), came = new Set<number>(); for (let t = 0; t < 90 * 20 && (t < 1320 || came.size < 5); t++) { g.tick(); heal(p); p.prot = g.time + 9; for (const z of [...g.zeds.list]) if (!was.has(z.id) && Math.hypot(z.x - p.x, z.z - p.z) < 4) { came.add(z.id); if (came.size > 3) g.zeds.drop(z); } }
    assert.ok(came.size >= 5, `${n} แห่มาถึงตัวแค่ ${came.size}`); assert.equal(r.s, 1); wall(g, p, b, i); assert.equal(r.s, 2, `${n} ยังไม่สงบ`);
  }
  // เหลือด่านที่ไปถึงได้เฉพาะบนฝั่ง
  const R = g.roam as unknown as { near(x: number, z: number): number; raid(h: unknown): boolean; herd(id: number, x: number, z: number, n: number): { gate?: [number, number] } }, land = (i: number): number => { const [x, z] = g.turf.mid(g.turf.rows[i].g[0]); return R.near(x, z); }; assert.ok(land(19) >= 0 && land(30) >= 0); assert.equal(land(24), -1); assert.equal(land(25), -1);
  for (let k = 0; k < 24; k++) { const h = R.herd(900 + k, 700, 650, 30); if (R.raid(h)) assert.ok(![24, 25].some(i => g.turf.gates[h.gate![0]].of.some(q => q.i === i)), 'ฝูงมุ่งไปด่านบนเกาะ'); }
});
test('รังและฝูงไม่ทำให้ซอมบี้เดินค้างคนละที่: ตัวใหญ่ไม่ล้มบนตะแกรง', () => { const { g, p, b } = solo(); wall(g, p, b, 3); const q = g.turf.rows[3].g[0], o = g.w.objs.get(q.objs.find(id => g.w.objs.get(id)!.t === GRID)!)!, z = g.zeds.add(ZS.brute, o.x + .5, o.z + .5, {}); p.x = 20; p.z = 480; const hp = q.hp; g.traps(z, .05); assert.notEqual(z.st, ZT.down); assert.equal(q.hp, hp - 4); });
