/** เสี่ยงมากได้มาก: ตู้เซฟ ห้องล็อก ของดีตามความอันตราย และของที่กลับมาเอง */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/server/game';
import { landOf } from '../src/server/spread';
import { NEST } from '../src/server/turf';
import type { Pl } from '../src/server/types';
import { E, ES, FL, MAP, STEEL, isSteel, isWin, metalOf, planksOf } from '../src/shared/const';
import { OBJS, OT } from '../src/shared/defs';
import { BOOST, DIGITS, SAFE, dialTime, sealed, tierAt } from '../src/shared/haul';
import { T, def } from '../src/shared/items';
import { PACKS } from '../src/shared/packs';
import { Rng } from '../src/shared/rng';
import { edgeOps, objOps } from '../src/shared/state';
import { edgeSolid, idx, type Obj } from '../src/shared/world';
import type { Bot } from './bots';
import { heal, join, kit, secs, solo } from './kit';

type V = NonNullable<Game['haul']>['vaults'][number];
const safes = (g: Game): Obj[] => [...g.w.objs.values()].filter(o => o.t === SAFE), vaults = (g: Game): V[] => g.haul!.vaults;
/** ช่องหน้าประตูห้องล็อก ฝั่งนอกห้อง */
const step = (v: V): [number, number] => { const i = v.e >> 1, j = v.e & 1 ? i - 1 : i - MAP, o = v.cells.includes(i) ? j : i; return [o % MAP + .5, ((o / MAP) | 0) + .5]; };
function at(g: Game, p: Pl, b: Bot, x: number, z: number): void { p.x = x; p.z = z; b.x = x; b.z = z; heal(p); p.prot = g.time + 1e6; g.tick(); }
/** ยืนหน้าตู้ */
function front(g: Game, p: Pl, b: Bot, o: Obj): void { for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const x = o.x + dx + .5, z = o.z + dz + .5; if (g.w.block[idx(o.x + dx, o.z + dz)] || !g.w.reachObj(o, x, z)) continue; at(g, p, b, x, z); return; } assert.fail('ไม่มีที่ยืนหน้าตู้เซฟ'); }
const cont = (b: Bot): Bot['cont'] => b.cont;
const said = (b: Bot, s: string): boolean => b.msgs.some(m => m.k === 'msg' && m.m.includes(s));
const pick = (g: Game, n = 1): V => vaults(g).filter(v => !v.on && v.n >= n && (([x, z]) => landOf(x, z) < 0)(step(v)))[0];

test('ตู้เซฟกับห้องล็อก: มีครบทุกผืนของแผนที่ ไม่ล็อกที่ที่มีคนอยู่ ไม่ขังรังหรือของในเรื่อง', () => {
  for (const seed of [77, 901, 5]) {
    const g = new Game('T', seed), w = g.w, L = (l: number): V[] => vaults(g).filter(v => { const [x, z] = w.edgeMid(v.e); return landOf(x, z) + 1 === l; }); assert.ok(L(0).length >= 6, `อำเภอมีห้องล็อก ${L(0).length}`); assert.ok(L(1).length >= 8, `ตัวจังหวัดมีห้องล็อก ${L(1).length}`); for (const l of [2, 3]) assert.ok(L(l).length >= 4, `ผืน ${l} มีห้องล็อก ${L(l).length}`);
    assert.ok([...g.added.values()].filter(o => o.t === SAFE && landOf(o.x, o.z) < 0).length >= 6, 'อำเภอมีตู้เซฟน้อยไป'); const S = safes(g); assert.ok(S.length >= 22 && S.length <= 60, `ตู้เซฟ ${S.length}`);
    for (const v of vaults(g)) {
      assert.ok(isSteel(w.getK(v.e), w.getS(v.e)) && w.getS(v.e) & ES.locked); assert.notEqual(v.b.i, w.spawn.b, 'บ้านเริ่มต้นโดนล็อก'); let box = 0; for (const i of v.cells) { assert.equal(w.room[i], v.r); for (const id of w.at[i] ?? []) { const o = w.objs.get(id)!; if (OBJS[o.t].cont) box++; assert.ok(o.t !== NEST && OBJS[o.t].id !== 'note' && !g.questAt.has(id), 'ขังรังหรือของในเรื่องไว้'); } } assert.ok(box, 'ห้องล็อกไม่มีที่เก็บของ');
      for (const i of v.cells) for (const e of [i * 2, i * 2 + 1, (i + MAP) * 2, (i + 1) * 2 + 1]) if (isWin(w.getK(e))) { const o = e & 1 ? (v.cells.includes(e >> 1) ? (e >> 1) - 1 : e >> 1) : (v.cells.includes(e >> 1) ? (e >> 1) - MAP : e >> 1); if (!v.cells.includes(o)) assert.equal(planksOf(w.getS(e)), 4, 'หน้าต่างห้องล็อกไม่ได้ตอกไม้'); }
    }
    for (const [i, v] of vaults(g).entries()) for (const u of vaults(g).slice(i + 1)) { const [a, b] = step(v), [c, d] = step(u); assert.ok(Math.hypot(a - c, b - d) > 20, 'ห้องล็อกอยู่ชิดกัน'); }
    // ตู้เซฟที่วางเพิ่มเดินไปถึงได้จริง ประตูที่ล็อกธรรมดางัดได้จึงนับว่าผ่าน เกาะนับจากกลางเกาะเพราะไปถึงด้วยเรือ
    const seen = new Uint8Array(MAP * MAP), Q = [w.spawn, ...w.places.filter(p => p.k.startsWith('isle'))].map(p => idx(Math.floor(p.x), Math.floor(p.z))); for (const i of Q) seen[i] = 1; for (let q = 0; q < Q.length; q++) { const i = Q[q]; for (const [d, e] of [[-MAP, i * 2], [MAP, (i + MAP) * 2], [-1, i * 2 + 1], [1, (i + 1) * 2 + 1]] as const) { const j = i + d; if (j < 0 || j >= MAP * MAP || seen[j] || w.block[j] || w.floor[j] === FL.water) continue; const k = w.getK(e); if (k && ![E.door, E.opening, E.gate, E.shutter].includes(k as 3) && edgeSolid(k, w.getS(e))) continue; if (isSteel(k, w.getS(e))) continue; seen[j] = 1; Q.push(j); } }
    for (const o of g.added.values()) if (o.t === SAFE) assert.ok([1, -1, MAP, -MAP].some(d => seen[idx(o.x, o.z) + d]), `ตู้เซฟ ${o.x},${o.z} ไปไม่ถึง`);
  }
});
test('หมุนรหัส: ทีละตัวต่อเองจนครบ หยุดกลางทางแล้วกลับมาหมุนต่อได้ มีหูฟังแพทย์เร็วขึ้น เปิดแล้วมีของแน่นอน', () => {
  const { g, p, b } = solo(), o = safes(g).find(q => landOf(q.x, q.z) < 0)!; front(g, p, b, o); kit(g, p); let ops = objOps(g.s, g.actor(p), o); assert.deepEqual(ops.filter(q => q.op === 'cont'), [], 'ตู้ที่ล็อกอยู่เปิดค้นได้เลย'); assert.ok(ops.find(q => q.op === 'dial')?.ok); assert.equal(ops.find(q => q.op === 'crack')?.ok, false);
  b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'cont' }); secs(g, 2); assert.equal(cont(b), null, 'เปิดตู้ที่ล็อกได้'); const slow = dialTime(g.actor(p)); kit(g, p, ['stetho', 1]); assert.ok(dialTime(g.actor(p)) < slow * .6);
  b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'dial' }); secs(g, dialTime(g.actor(p)) * 1.6); assert.equal(g.s.os.get(o.id)?.lock, 1); assert.ok(p.job, 'หมุนตัวแรกได้แล้วไม่ต่อเอง'); b.cmd({ k: 'cancel' }); secs(g, .3); assert.ok(!p.job); assert.equal(g.s.os.get(o.id)?.lock, 1, 'หยุดแล้วต้องเริ่มใหม่');
  ops = objOps(g.s, g.actor(p), o); assert.match(ops[0].n, /1\/4/); const xp = p.xp.sneak; b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'dial' }); secs(g, dialTime(g.actor(p)) * 3 + 1); assert.equal(g.s.os.get(o.id)?.lock, DIGITS); assert.ok(p.xp.sneak > xp); assert.equal(cont(b)?.c, 'o' + o.id); assert.ok(cont(b)!.items!.length > 0, 'ตู้เซฟว่างเปล่า'); assert.equal(g.book.of(p).safe ?? 1, 1);
  assert.ok(objOps(g.s, g.actor(p), o).some(q => q.op === 'cont'), 'เปิดแล้วค้นไม่ได้');
});
test('งัดตู้เซฟ: เร็วกว่าแต่เสียงดังเรียกซอมบี้ ชะแลงสึก', () => {
  const { g, p, b } = solo(), o = safes(g).find(q => landOf(q.x, q.z) < 0)!; front(g, p, b, o); kit(g, p, ['crowbar', 1]); const c = p.inv[0].c!; g.s.rain = 0; b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'crack' }); g.tick(); const [x, z] = g.w.objCenter(o); let far = null as { gx: number; gz: number; mem: number } | null; for (let a = 0; a < 40 && !far; a++) { const X = x + Math.sin(a) * 17, Z = z + Math.cos(a) * 17; if (!g.w.block[idx(Math.floor(X), Math.floor(Z))] && !g.w.bld[idx(Math.floor(X), Math.floor(Z))]) far = g.zeds.add(0, X, Z); } assert.ok(far);
  let heard = false; for (let i = 0; i < 20 * 14; i++) { g.tick(); if (far!.mem > 0) heard = true; } assert.ok(heard, 'งัดแล้วซอมบี้ไม่ได้ยิน'); assert.equal(g.s.os.get(o.id)?.lock, DIGITS); assert.ok(p.inv[0].c! < c, 'ชะแลงไม่สึก'); assert.equal(b.cont?.c, 'o' + o.id);
});
test('ประตูเหล็ก: ไม่มีกุญแจทำได้แค่เคาะ ไขเงียบ งัดดัง ข้างในมีตัวเมื่อเปิด ประตูยังใช้ปิดได้', () => {
  const { g, p, b } = solo(), v = pick(g), w = g.w; at(g, p, b, ...step(v)); kit(g, p); const ops = edgeOps(g.s, g.actor(p), v.e); assert.deepEqual(ops.map(q => q.op), ['unlock', 'knock', 'force']); assert.deepEqual(ops.map(q => q.ok), [false, true, false]); secs(g, 1);
  for (const op of ['open', 'pry', 'kick', 'unmetal']) b.cmd({ k: 'op', o: 'edge', id: v.e, op }); secs(g, 6); assert.ok(w.getS(v.e) & ES.locked, 'เปิดด้วยวิธีธรรมดาได้'); b.cmd({ k: 'op', o: 'edge', id: v.e, op: 'knock' }); secs(g, 2); assert.ok(said(b, 'ครางตอบกลับมา') || said(b, 'หลายเสียง'), 'เคาะแล้วไม่บอกว่ามีตัวอยู่');
  kit(g, p, ['keyring', 1]); const uses = p.inv[0].c!; assert.equal(uses, 3); b.cmd({ k: 'op', o: 'edge', id: v.e, op: 'unlock' }); for (let i = 0; i < 20 * 4; i++) { g.tick(); if (v.on) break; } assert.ok(v.on, 'ไขแล้วไม่เปิด'); assert.equal(p.inv[0].c, uses - 1); assert.ok(g.zeds.list.length >= 1 && g.zeds.list.length <= Math.ceil(v.n * 1.5), `โผล่มา ${g.zeds.list.length} ตัว จาก ${v.n}`); assert.ok(g.zeds.list.every(z => v.cells.includes(idx(Math.floor(z.x), Math.floor(z.z)))), 'ตัวที่ขังอยู่เกิดนอกห้อง'); assert.ok(said(b, 'ขังอยู่ข้างใน'));
  secs(g, .2); assert.ok(w.getS(v.e) & ES.open && !(w.getS(v.e) & ES.locked) && metalOf(w.getS(v.e)) === STEEL, 'ไขแล้วประตูไม่เป็นประตูเหล็กที่เปิดอยู่'); assert.equal(g.book.of(p).vault, 1); at(g, p, b, ...step(v)); b.cmd({ k: 'op', o: 'edge', id: v.e, op: 'close' }); secs(g, 1); assert.ok(!(w.getS(v.e) & ES.open), 'ปิดประตูเหล็กไม่ได้'); assert.ok(edgeOps(g.s, g.actor(p), v.e).some(q => q.op === 'open')); assert.ok(!edgeOps(g.s, g.actor(p), v.e).some(q => q.op === 'unmetal'), 'แกะประตูเหล็กเป็นแผ่นเหล็กได้');
  const u = vaults(g).filter(q => !q.on)[1]; at(g, p, b, ...step(u)); kit(g, p, ['crowbar', 1]); b.msgs.length = 0; b.cmd({ k: 'op', o: 'edge', id: u.e, op: 'force' }); secs(g, 12); assert.ok(u.on, 'งัดไม่ออก'); assert.ok(b.msgs.filter(m => m.k === 'fx' && m.t === 'bashm').length >= 3, 'งัดแล้วเงียบ');
});
test('ทุบเข้าทางไหนก็นับว่าเปิด: ประตูพังไม่ทิ้งแผ่นเหล็กค้าง ปีนหน้าต่างที่รื้อไม้แล้วก็เจอตัวข้างใน และไม่ปล่อยออกมาซ้ำ', () => {
  const { g, p, b } = solo(), w = g.w, v = pick(g); at(g, p, b, 20, 480); let n = 0; while (!(w.getS(v.e) & ES.broken) && n++ < 400) g.hitEdge(v.e, 60); assert.ok(w.getS(v.e) & ES.broken, 'ทุบไม่พัง'); assert.equal(metalOf(w.getS(v.e)), 0, 'พังแล้วยังมีแผ่นเหล็ก'); assert.ok(n > 8, `ทุบแค่ ${n} ที`); assert.ok(v.on); const had = g.zeds.list.length; assert.ok(had >= 1); g.setEdge(v.e, w.getK(v.e), w.getS(v.e)); assert.equal(g.zeds.list.length, had, 'ปล่อยตัวซ้ำ');
  const u = vaults(g).find(q => !q.on && q.n && q.cells.some(i => [i * 2, i * 2 + 1, (i + MAP) * 2, (i + 1) * 2 + 1].some(e => isWin(w.getK(e))))); if (u) { const e = u.cells.flatMap(i => [i * 2, i * 2 + 1, (i + MAP) * 2, (i + 1) * 2 + 1]).find(q => isWin(w.getK(q)))!; g.setEdge(e, w.getK(e), 0); assert.ok(u.on, 'รื้อไม้หน้าต่างแล้วยังไม่นับว่าเปิด'); }
});
test('ของดีตามความอันตราย: ย่านระดับ 3 ได้ของรางวัลบ่อยกว่าระดับ 2 ที่ทั่วไปเหมือนเดิม ห้องล็อกไม่เคยว่าง', () => {
  const g = new Game('T', 77), rare = new Set(PACKS.flatMap(q => Object.entries(q.loot ?? {}).filter(([k]) => k === 'prize3').flatMap(([, t]) => t.t.map(r => r[0])))), hit = (up: (typeof BOOST)[number], table = 'locker'): [number, number] => { let n = 0, none = 0; for (let i = 0; i < 1500; i++) { const l = g.roll(table, new Rng(i * 7 + 3), up); if (!l.length) none++; if (l.some(q => ['hvest', 'armypack', 'fieldkit', 'ammo308', 'toolbox'].includes(def(q.t).id))) n++; } return [n, none]; };
  const a = hit(BOOST[1]), c = hit(BOOST[2]), d = hit(BOOST[3]), e = hit(sealed(1, false)), f = hit(sealed(3, true)); assert.ok(d[0] > c[0] && c[0] >= a[0] && f[0] > d[0], [a, c, d, e, f].join(' | ')); assert.ok(d[1] < a[1], 'ที่อันตรายยังว่างบ่อยเท่าที่ทั่วไป'); assert.equal(e[1], 0); assert.equal(f[1], 0); assert.ok(rare.size > 8);
  assert.equal(tierAt(216, 233), 1); assert.equal(tierAt(434, 92), 3); assert.ok(tierAt(675, 212) === 3, 'ห้างควรเป็นที่อันตรายที่สุด');
  // ตารางของที่เพิ่มใหม่อยู่ท้ายสุด ของเดิมยังสุ่มได้เหมือนเดิม
  for (const id of ['goldneck', 'gemring', 'keyring', 'stetho', 'fieldkit', 'hvest', 'toolbox', 'armypack']) assert.ok(T(id) > 0);
});
test('ของกลับมาเอง: เฉพาะตู้ของเมืองที่ว่างและไม่มีใครไปนาน ไม่ใช่ที่บ้านหรือที่ปิดกติกาไว้', () => {
  const { g, p, b } = solo(); at(g, p, b, 20, 480); const L = [...g.w.objs.values()].filter(o => o.id < 100000 && OBJS[o.t].cont && o.t !== SAFE && g.w.bld[idx(o.x, o.z)] && landOf(o.x, o.z) < 0 && !vaults(g).some(v => v.cells.includes(idx(o.x, o.z)))).slice(0, 400), near = L.filter(o => Math.hypot(o.x - L[0].x, o.z - L[0].z) < 14); for (const o of L) g.conts.set('o' + o.id, []); p.home = [L[0].x, L[0].z];
  const day = (h: number): void => { for (let i = 0; i < h; i++) { g.s.hour += 1; g.haul!.hourly(); } }, full = (): number => L.filter(o => g.conts.get('o' + o.id)!.length).length; g.haul!.seen.fill(g.hour); day(60); assert.equal(full(), 0, 'ของกลับมาทั้งที่เพิ่งมีคนผ่าน'); day(48); const n = full(); assert.ok(n > 60 && n < 380, `กลับมา ${n} จาก ${L.length}`); assert.ok(near.every(o => !g.conts.get('o' + o.id)!.length), 'ของกลับมาในบ้านของเราเอง'); g.tick(); assert.ok(b.msgs.some(m => m.k === 'fresh' && m.o.length));
  const all = L.filter(o => g.conts.get('o' + o.id)!.length); assert.ok(all.every(o => g.conts.get('o' + o.id)!.length <= 2), 'กลับมามากเกินไป'); const o = all.find(q => g.w.objs.has(q.id) && [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([a, c]) => !g.w.block[idx(q.x + a, q.z + c)] && g.w.reachObj(q, q.x + a + .5, q.z + c + .5)))!; front(g, p, b, o); b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'cont' }); secs(g, 1.5); assert.ok(said(b, 'แวะมาหลบแถวนี้'), 'ไม่บอกว่าทำไมมีของ');
  for (const q of L) g.conts.set('o' + q.id, []); g.opt.refill = 0; day(200); assert.equal(full(), 0, 'ปิดกติกาแล้วของยังกลับมา');
});
test('บันทึกแล้วเปิดใหม่ได้เหมือนเดิม ห้องที่ไขแล้วไม่ปล่อยตัวออกมาอีก', () => {
  const { g, p, b } = solo(), v = pick(g), o = safes(g).find(q => q.id >= 100000)!; g.setEdge(v.e, E.door, ES.open | (STEEL << ES.metalShift)); assert.ok(v.on); g.setOs(o.id, { lock: 2 }); void [p, b]; const h = new Game('T', 1, g.save()); assert.equal(vaults(h).length, vaults(g).length); assert.equal(safes(h).length, safes(g).length); assert.equal(h.s.os.get(o.id)?.lock, 2); const u = vaults(h).find(q => q.e === v.e)!; assert.ok(u.on); assert.deepEqual([...u.cells].sort(), [...v.cells].sort());
  const n = h.zeds.list.length; h.setEdge(u.e, E.door, STEEL << ES.metalShift); h.setEdge(u.e, E.door, ES.open | (STEEL << ES.metalShift)); assert.equal(h.zeds.list.length, n); const x = vaults(h).find(q => !q.on && q.n > 0)!; h.setEdge(x.e, E.door, ES.open | (STEEL << ES.metalShift)); assert.ok(x.on && h.zeds.list.length > n);
  assert.deepEqual(new Game('T', 1, h.save()).haul!.save().v.length, vaults(h).length);
});
test('ห้องเก่าที่ยังไม่มีระบบนี้: ได้ตู้เซฟกับห้องล็อกด้วย แต่ไม่ล็อกห้องที่มีคนค้นแล้ว อยู่ในบ้าน หรือสร้างของไว้', () => {
  const first = new Game('T', 77), V = vaults(first); const { g, p, b } = join2(77); const used = V.slice(0, 3), [a, c, d] = used; /* ค้นไปแล้ว · เป็นบ้านของคนในทีม · มีของที่สร้างไว้ */
  for (const v of vaults(g)) { g.setEdge(v.e, E.door, 0); } g.zeds.list.length = 0; g.zeds.by.clear(); const boxes = (v: V): number[] => v.cells.flatMap(i => [...(g.w.at[i] ?? [])]).filter(id => OBJS[g.w.objs.get(id)!.t].cont); g.conts.set('o' + boxes(a)[0], []); at(g, p, b, ...step(c)); p.home = [step(c)[0], step(c)[1]]; const free = d.cells.find(i => !g.w.at[i]?.length && !g.w.block[i])!; g.addObj(OT('pcrate'), free % MAP, (free / MAP) | 0, 0);
  const s = JSON.parse(g.save()); delete s.haul; s.edges = s.edges.filter(([e]: [number]) => !vaults(g).some(v => v.e === e || v.cells.some(i => [i * 2, i * 2 + 1, (i + MAP) * 2, (i + 1) * 2 + 1].includes(e)))); s.added = s.added.filter((o: Obj) => o.t !== SAFE); const h = new Game('T', 1, JSON.stringify(s)); assert.ok(vaults(h).length >= 14, `ได้ห้องล็อก ${vaults(h).length}`); assert.ok(safes(h).length >= 20);
  for (const [v, n] of [[a, 'ห้องที่ค้นแล้ว'], [d, 'ห้องที่สร้างของไว้']] as const) assert.ok(!vaults(h).some(q => q.r === v.r), n + 'โดนล็อก'); assert.ok(!vaults(h).some(q => q.b.i === c.b.i), 'บ้านของทีมโดนล็อก');
});
function join2(seed: number): { g: Game; p: Pl; b: Bot } { const g = new Game('OLD', seed), { b, p } = join(g, 'คนเก่า'); return { g, p, b }; }
