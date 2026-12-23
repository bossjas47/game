/** แผนที่ 1024×1024 เมตร: ห้องที่เล่นค้างไว้บนแผนที่ 256×256 และ 512×512 ต้องเล่นต่อได้ และแผ่นเดิมต้องเหมือนเดิมทุกช่อง */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FLAG } from '../src/server/base';
import { Game } from '../src/server/game';
import { NEWS, clearSpot, isMid, isOld, oldEdge, unstick } from '../src/server/grow';
import { LAND, WILD, beyond, landOf, refill, zoneOf } from '../src/server/spread';
import { NOTE, STASH, isKind } from '../src/server/story';
import { BLK, GRID, NEST, POST } from '../src/server/turf';
import type { Conn, Pl, Zed } from '../src/server/types';
import { Room } from '../src/server/worker';
import { CORE, CX, E, ES, FL, MAP, OLD as WIDE, OPEN, metalOf, planksOf, shut } from '../src/shared/const';
import { OBJS, OT, VEHS, footprint } from '../src/shared/defs';
import { town } from '../src/shared/gen';
import { VF, encodeDrive } from '../src/shared/net';
import { generate, inCore, inYard } from '../src/shared/outer';
import { DOCS, MK, PS } from '../src/shared/story';
import { SAFE } from '../src/shared/haul';
import { TURFS } from '../src/shared/turf';
import { idx, inMap, type Obj, type World } from '../src/shared/world';
import { ZS } from '../src/shared/zombies';
import { Bot } from './bots';
import { join, secs } from './kit';
import { landPrint } from './land';
import { townPrint } from './old';

/** เซฟจริงจากโค้ดก่อนขยายแผนที่ กับสิ่งที่โค้ดเก่าเห็นหลังโหลดเซฟนั้น (พิกัดเก่า) */
type P2 = [number, number]; interface Row { x: number; z: number; id: number; [k: string]: unknown }
interface Fix {
  towns: Record<string, string>; save: { seed: number; hour: number; added: Obj[]; items: (Row & { u: number })[]; corpses: Row[]; vehs: Row[]; beasts: (Row & { hx: number; hz: number })[]; zeds: number[][]; edges: [number, P2][]; edgeHp: P2[]; conts: [string, unknown[]][]; lit: number[]; gone: number[]; questAt: [number, string][]; story: { docs: unknown[]; marks: number[][] }; folk: { call: Row & { w: number }; bx: number; bz: number }; pls: (Row & { token: string; inv: unknown[] })[] };
  facts: { n: { b: number; l: number; v: number; r: number }; print: string; pls: { id: number; x: number; z: number; home: P2 | null; back: P2 | null; up: number; at: P2; inv: number }[]; flag: Row & { bld: number }; car: Row & { n: number }; dog: Row; men: { w: number; s: number; x: number; z: number; at: P2 }[]; edges: { plank: number; metal: number; open: number; wall: number[]; corner: number[]; hp: number }; crate: number; box: number; tower: number; gone: number[]; lit: number; spawn: P2 };
}
const { towns, save: S, facts: F } = JSON.parse(readFileSync('test/old256.json', 'utf8')) as Fix, OLD = JSON.stringify(S);
const foot = (t: number, r: number): P2 => footprint(OBJS[t], r), near = (a: number, b: number, m: string): void => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} ควรเป็น ${b}`);
/** เลขอาคารและเลขห้องตรงที่ยืน */
const where = (w: World, x: number, z: number): P2 => { const i = idx(Math.floor(x), Math.floor(z)); return [w.bld[i], w.room[i]]; };
/** ยามเฝ้ารังซอมบี้ของแต่ละย่าน: เกิดหลังสุดเสมอ รังละ 3 + 2 เท่าของระดับ อยู่ในอาคารเดียวกับรัง */
function wards(g: Game): Set<Zed> { const n = g.turf.rows.reduce((a, r) => a + (r.nest ? 3 + TURFS[r.i].lv * 2 : 0), 0); assert.ok(n > 20, `ยามเฝ้ารัง ${n}`); return new Set(g.zeds.list.slice(-n)); }
const rest = (g: Game): Zed[] => { const w = wards(g); return g.zeds.list.filter(z => !w.has(z)); };
/** ของที่ระบบยึดย่านและระบบของดีวางเพิ่มเอง */
const ofTurf = (o: { t: number }): boolean => [NEST, POST, BLK, GRID, SAFE].includes(o.t);
/** ผนังทุกด้านของห้องล็อก */
const vaultEdges = (g: Game): Set<number> => new Set(g.haul!.vaults.flatMap(v => v.cells.flatMap(c => [c * 2, c * 2 + 1, (c + MAP) * 2, (c + 1) * 2 + 1])));
/** แผนที่ของห้องนี้ถ้าไม่มีห้องล็อก (ประตูเหล็กและหน้าต่างที่ตอกไม้ไว้) */
function bare(g: Game): World { const { w } = g, o = generate(g.seed), C = { kN: w.kN.slice(), kW: w.kW.slice(), sN: w.sN.slice(), sW: w.sW.slice() }; assert.ok(g.haul!.vaults.length > 9); for (const e of vaultEdges(g)) { const i = e >> 1; if (e & 1) { C.kW[i] = o.kW[i]; C.sW[i] = o.sW[i]; } else { C.kN[i] = o.kN[i]; C.sN[i] = o.sN[i]; } } return Object.assign(Object.create(w) as World, C); }
/** จำนวนซอมบี้ในเมืองและแต่ละเขตนอกเมือง ไม่นับยามเฝ้ารัง */
const heads = (g: Game, skip = wards(g)): Record<string, number> => { const n: Record<string, number> = {}; for (const z of g.zeds.list) { if (skip.has(z)) continue; const l = landOf(z.x, z.z), k = inCore(z.x, z.z) ? 'town' : l >= 0 ? 'new' + l : zoneOf(g.w, z.x, z.z) || 'none'; n[k] = (n[k] ?? 0) + 1; } return n; };
const near2 = (a: number, b: number, d: number): void => assert.ok(Math.abs(a - b) <= d, `${a} ควรอยู่ราว ${b.toFixed(0)}`);
/** กลับเข้าห้องด้วยตัวละครเดิม */
function back(g: Game, token: string): { b: Bot; p: Pl } { let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot('กลับมา', 0, d => g.message(c, d)); g.connect(c); b.join({ token }); g.tick(); return { b, p: [...g.pls.values()].find(q => q.token === token)! }; }

test('เมืองเดิมอยู่กลางแผนที่ใหม่ เหมือนที่โค้ดเก่าสร้างทุกช่องทุกชิ้น นอกจากแนวถนนใหม่', () => {
  for (const [s, print] of Object.entries(towns)) { const w = generate(+s); assert.equal(townPrint(w, MAP, CX, town(+s).road, foot, { ...w.core, r: w.rooms.filter(q => q.b <= w.core.b).length }, o => o.id < 20000), print, `เมือง ${s} ไม่เหมือนเดิม`); }
});
test('รอบนอก: อาคารไม่เกิน 250 หลัง เลขของไม่ชนกับเมืองและของที่ผู้เล่นสร้าง รถทุกคันไม่ติดของ', () => {
  for (let seed = 101; seed < 109; seed++) {
    const w = generate(seed), n = w.core; assert.ok(w.lands[0].b <= 250 && w.lands[0].b > n.b + 60, `${w.lands[0].b} หลัง`); w.buildings.forEach((b, i) => assert.equal(inCore(b.x, b.z), i < n.b)); w.lamps.forEach((l, i) => assert.equal(inCore(l.x, l.z), i < n.l)); assert.ok(w.lands[0].v < 100 && w.vehs.length < 250);
    for (const o of w.objs.values()) assert.ok(inCore(o.x, o.z) ? o.id < 20000 : o.id >= 20000 && o.id < 100000, `เลข ${o.id} ที่ ${o.x},${o.z}`);
    w.vehs.forEach((v, i) => { assert.equal(inCore(v.x, v.z), i < n.v); if (i < n.v || i >= w.lands[1].v) return; const d = VEHS[v.k], side = Math.abs(Math.sin(v.a)) > .7, hx = side ? d.hl : d.hw, hz = side ? d.hw : d.hl; for (let z = Math.floor(v.z - hz); z < v.z + hz; z++) for (let x = Math.floor(v.x - hx); x < v.x + hx; x++) assert.ok(inMap(x, z) && !w.block[idx(x, z)] && !w.bld[idx(x, z)] && w.floor[idx(x, z)] !== FL.water, `เมือง ${seed} รถคันที่ ${i} ติดของที่ ${x},${z}`); });
  }
});
test('เซฟจากแผนที่เก่า: คน ของ รถ ประตู ฐาน จดหมาย และคนในเรื่องอยู่ที่เดิมครบ', () => {
  assert.ok(isOld(OLD)); const g = new Game('OLD', 1, OLD), w = g.w, built = new Set(S.added.map(o => o.id)), M = (e: number): P2 => { const i = e >> 1, x = i % 256, z = Math.floor(i / 256); return e & 1 ? [x + CX, z + CX + .5] : [x + CX + .5, z + CX]; }; assert.equal(g.seed, S.seed); assert.equal(g.hour, S.hour);
  assert.equal(townPrint(bare(g), MAP, CX, town(g.seed).road, foot, F.n, o => o.id < 20000 || built.has(o.id)), F.print, 'กำแพง ประตู ของที่สร้าง หรือของในเมืองไม่ตรงกับที่โค้ดเก่าเห็น');
  // คน
  assert.equal(g.pls.size, F.pls.length); for (const q of F.pls) { const p = g.pls.get(q.id)!; near(p.x, q.x + CX, 'x ผู้เล่น'); near(p.z, q.z + CX, 'z ผู้เล่น'); assert.deepEqual(where(w, p.x, p.z), q.at, `ผู้เล่น ${q.id} ไม่ได้อยู่ห้องเดิม`); assert.deepEqual(p.home, q.home && [q.home[0] + CX, q.home[1] + CX]); assert.deepEqual(p.back, q.back && [q.back[0] + CX, q.back[1] + CX]); assert.equal(p.up, q.up); assert.equal(p.inv.length, q.inv); }
  for (const q of F.men) { const p = g.folk.men[q.w].p; assert.equal(g.folk.men[q.w].s, q.s); near(p.x, q.s ? q.x + CX : q.x, 'x คนในเรื่อง'); near(p.z, q.s ? q.z + CX : q.z, 'z คนในเรื่อง'); if (q.s) assert.deepEqual(where(w, p.x, p.z), q.at); } assert.equal(F.men.filter(q => q.s === PS.home).length, 1); assert.equal(F.men.filter(q => q.s === PS.call).length, 1);
  assert.deepEqual(g.folk.call, { ...S.folk.call, x: S.folk.call.x + CX, z: S.folk.call.z + CX }); assert.equal(g.folk['bx'], S.folk.bx + CX); assert.equal(g.folk['bz'], S.folk.bz + CX);
  // ของ ศพ รถ สัตว์ ซอมบี้
  const moved = (n: string, l: Row[], at: (o: Row) => { x: number; z: number } | undefined): void => { for (const o of l) { const q = at(o); assert.ok(q, `${n}หาย`); near(q.x, o.x + CX, n); near(q.z, o.z + CX, n); } };
  moved('ของที่พื้น', S.items, o => g.items.get(o.u as number)); assert.equal(g.items.size, S.items.length); moved('ศพ', S.corpses, o => g.corpses.get(o.id)); moved('รถ', S.vehs, o => g.vehs.get(o.id)); moved('สัตว์', S.beasts, o => g.beasts.by.get(o.id)); moved('ของที่สร้าง', S.added as never, o => w.objs.get(o.id)); for (const o of S.beasts) { const q = g.beasts.by.get(o.id)!; near(q.hx, o.hx + CX, 'บ้านสัตว์'); near(q.hz, o.hz + CX, 'บ้านสัตว์'); }
  for (const [k, x, z, hp, id] of S.zeds) { const q = g.zeds.by.get(id)!; assert.equal(q.kind, k); assert.equal(q.hp, hp); near(q.x, x + CX, 'ซอมบี้'); near(q.z, z + CX, 'ซอมบี้'); }
  const kept = new Set(S.conts.map(q => q[0])); assert.deepEqual([...g.conts].filter(([k]) => kept.has(k)), S.conts, 'ของในที่เก็บต้องอยู่ครบ'); assert.deepEqual([...g.questAt], S.questAt); for (const [id] of S.questAt) assert.ok(OBJS[w.objs.get(id)!.t].cont, 'ชิ้นส่วนวิทยุต้องอยู่ในที่เก็บเดิม'); assert.equal(g.partPlaces().filter(Boolean).length, 4);
  // ประตู หน้าต่าง กำแพง
  const V = vaultEdges(g); assert.equal([...g.edges.keys()].filter(e => !V.has(e)).length, S.edges.length); for (const [e, [k, s]] of S.edges) { const n = oldEdge(e); assert.equal(w.getK(n), k); assert.equal(w.getS(n), s); assert.deepEqual(w.edgeMid(n), M(e)); } for (const [e, hp] of S.edgeHp) assert.equal(g.edgeHp.get(oldEdge(e)), hp); assert.equal(g.edgeHp.size, S.edgeHp.length);
  assert.ok(planksOf(w.getS(oldEdge(F.edges.plank))) >= 2); assert.equal(metalOf(w.getS(oldEdge(F.edges.metal))), 2); assert.ok(w.getS(oldEdge(F.edges.open)) & ES.open); for (const e of [...F.edges.wall, ...F.edges.corner]) assert.equal(w.getK(oldEdge(e)), E.pwall);
  // ฐาน จดหมาย และต้นไม้ที่โค่นไปแล้ว
  const f = g.base.flag!; assert.equal(f.id, F.flag.id); assert.equal(f.t, FLAG); assert.deepEqual([f.x, f.z], [F.flag.x + CX, F.flag.z + CX]); assert.equal(w.bld[idx(f.x, f.z)], F.flag.bld); assert.deepEqual(g.base.at(), [f.x + .5, f.z + .5]);
  assert.deepEqual(g.story.docs, S.story.docs); assert.equal(g.story.marks.length, S.story.marks.length); for (const [k, x, z, i] of g.story.marks) { const o = [...w.objs.values()].find(q => q.x === x && q.z === z && q.t === (k === MK.box ? STASH : NOTE)); assert.ok(o, 'หมุดต้องชี้ที่กล่องหรือจดหมายจริง'); if (k === MK.clue) assert.equal(o.v, i); }
  for (const id of S.gone) assert.ok(!w.objs.has(id)); assert.deepEqual([...g.gone], S.gone, 'ไม่มีของรอบนอกทับของเดิม จึงไม่ต้องเอาอะไรออกเพิ่ม');
  // รอบนอกที่เซฟเก่าไม่มี
  assert.equal([...g.vehs.values()].filter(v => !VEHS[v.k].boat).length, F.car.n + w.vehs.length - w.core.v); assert.equal([...g.vehs.values()].filter(v => VEHS[v.k].boat).length, 8); assert.ok([...g.vehs.keys()].every(i => i > 0 && i < 256)); assert.equal(S.lit.filter(i => g.lit.has(i)).length, F.lit); const L = w.lamps.filter((l, i) => i >= w.core.l && l.kind === 'room').length, on = [...g.lit].filter(i => i >= w.core.l); assert.ok(on.length > L * .15 && on.length < L * .45 && on.every(i => w.lamps[i].kind === 'room'), `ไฟรอบนอก ${on.length}/${L}`); assert.ok(g.dirty, 'ต้องบันทึกฉบับที่แปลงแล้ว');
  const n = heads(g), live = F.pls.length; assert.equal(n.town, S.zeds.length, 'ซอมบี้ในเมืองต้องเท่าเดิม'); near2(rest(g).filter(z => landOf(z.x, z.z) < 0).length - n.town, (230 + 45 * (live - 1)) * WILD, 12); near2(rest(g).filter(z => landOf(z.x, z.z) >= 0).length, beyond(230 + 45 * (live - 1)), 6); assert.ok(!n.none); assert.ok(g.beasts.list.length > S.beasts.length + 20 && g.beasts.list.length <= 150, `สัตว์ ${g.beasts.list.length}`); assert.equal(new Set(g.beasts.list.map(b => b.id)).size, g.beasts.list.length); assert.equal(new Set(g.zeds.list.map(z => z.id)).size, g.zeds.list.length);
});
test('เซฟจากแผนที่เก่า: เข้าห้องเดิม เล่นต่อ ขับรถ บันทึก แล้วโหลดซ้ำ ตำแหน่งไม่เลื่อนอีก', () => {
  const g = new Game('OLD', 1, OLD), w = g.w, A = back(g, S.pls[0].token), B = back(g, S.pls[1].token), hi = A.b.msgs.find(m => m.k === 'hi')!; assert.equal(A.p.id, S.pls[0].id); assert.ok(hi.k === 'hi' && hi.seed === S.seed); assert.deepEqual(A.b.w.kN, w.kN, 'เครื่องผู้เล่นต้องเห็นประตูเดียวกัน'); assert.deepEqual(A.b.w.sW, w.sW); assert.deepEqual(A.b.w.block, w.block); assert.equal(A.b.w.objs.size, w.objs.size);
  const f = g.folk.men.find(q => q.s === PS.home)!; secs(g, 4); assert.equal(f.s, PS.home); assert.ok(Math.hypot(f.p.x - g.base.at()![0], f.p.z - g.base.at()![1]) < 14, 'คนที่ฐานต้องอยู่แถวธง'); assert.equal(where(w, A.p.x, A.p.z)[0], F.flag.bld); const dog = g.beasts.by.get(F.dog.id)!; assert.equal(dog.own, A.p.id); assert.ok(Math.hypot(dog.x - A.p.x, dog.z - A.p.z) < 12, 'หมาต้องอยู่ใกล้เจ้าของ');
  // ค้นลังใบเดิม แล้วขับรถคันเดิมออกไป
  const crate = w.objs.get(F.crate)!; A.p.x = crate.x + .5; A.p.z = crate.z + 1.2; A.p.prot = 1e9; A.b.cmd({ k: 'op', o: 'obj', id: crate.id, op: 'cont' }); secs(g, 1.2); assert.ok(A.b.cont!.items!.length >= S.conts.find(q => q[0] === 'o' + F.crate)![1].length, 'ของในลังหาย'); // คนที่ฐานเก็บของมาใส่เพิ่มได้
  const v = g.vehs.get(F.car.id)!; A.p.x = v.x + 1.9; A.p.z = v.z; [A.p.x, A.p.z] = w.move(A.p.x, A.p.z, 0, 0, .27); A.b.cmd({ k: 'op', o: 'veh', id: v.id, op: 'seat:0' }); secs(g, .6); assert.equal(A.p.veh, v.id, 'ขึ้นรถไม่ได้'); for (let t = 0; t < 12 && !(v.fl & VF.engine); t++) { A.b.cmd({ k: 'engine' }); secs(g, 2.2); } assert.ok(v.fl & VF.engine, 'สตาร์ทไม่ติด');
  const [x0, z0] = [v.x, v.z], a = [...Array(32).keys()].map(k => k / 32 * Math.PI * 2).sort((p, q) => far(q) - far(p))[0]; function far(k: number): number { let n = 0; while (n < 12 && w.clear(x0, z0, x0 + Math.sin(k) * (n + 1), z0 + Math.cos(k) * (n + 1))) n++; return n; } const run = far(a); assert.ok(run >= 5, 'ไม่มีที่ให้ขับ'); for (let n = 0; n < run * 4; n++) { A.b.send(encodeDrive({ id: v.id, x: x0 + Math.sin(a) * (n + 1) * .25, z: z0 + Math.cos(a) * (n + 1) * .25, a, v: 5, steer: 0, fl: 0 })); g.tick(); } assert.ok(Math.hypot(v.x - x0, v.z - z0) > run - .5, 'รถไม่ขยับ'); g.exitVeh(A.p);
  // เล่นต่อจริงสามชั่วโมงเกม
  A.p.x = B.p.x = g.base.at()![0]; A.p.z = B.p.z = g.base.at()![1]; for (const q of [A, B]) { q.b.x = q.p.x; q.b.z = q.p.z; q.p.prot = 1e9; } const h0 = g.hour; for (let i = 0; g.hour < h0 + 3; i++) { if (i % 2 === 0) for (const q of [A, B]) q.b.step(.1, Math.random); g.tick(); } assert.deepEqual([...A.b.errs, ...B.b.errs], []); for (const q of [A, B]) { assert.ok(q.p.x > CX - 90 && q.p.x < CX + CORE + 90 && q.p.z > CX - 90 && q.p.z < CX + CORE + 90); assert.ok(Math.hypot(q.b.x - q.p.x, q.b.z - q.p.z) < 1.5, 'ตำแหน่งในเครื่องกับเซิร์ฟเวอร์ต้องตรงกัน'); }
  const s = g.save(); assert.ok(!isOld(s)); assert.equal(JSON.parse(s).ver, 1); const h = new Game('OLD', 1, s), one = JSON.parse(s), two = JSON.parse(h.save()); for (const k of Object.keys(one)) if (k !== 'pls' && k !== 'uid') assert.deepEqual(two[k], one[k], `${k} เปลี่ยนไปหลังโหลดซ้ำ`); for (const [i, p] of one.pls.entries()) for (const k of ['x', 'z', 'home', 'back', 'inv', 'eq', 'up']) assert.deepEqual(two.pls[i][k], p[k]); assert.equal(h.vehs.size, g.vehs.size); assert.equal(h.lit.size, g.lit.size);
});
test('ของรอบนอกที่มาทับที่เดิมต้องหลบ: คนขยับไปที่ว่างใกล้ ๆ ส่วนรถกับของที่สร้างไว้ไม่โดนทับ', () => {
  const g = new Game('OLD', 1, OLD), w = g.w, p = g.pls.get(1)!, v = g.vehs.get(F.car.id)!, x0 = p.x, z0 = p.z, add = (id: number, n: string, x: number, z: number): void => w.addObj({ id, t: OT(n), x: Math.floor(x), z: Math.floor(z), r: 0, v: 0 }), crate = w.objs.get(F.crate)!, up = g.pls.get(3)!, tower = [up.x, up.z]; assert.equal(clearSpot(w, x0, z0), null);
  add(29001, 'rock', x0 - .5, z0 - .5); add(29002, 'teak', v.x, v.z); add(29003, 'box20', crate.x - 1, crate.z - 2); add(29004, 'rock', up.x, up.z); assert.ok(clearSpot(w, x0, z0)); unstick(g);
  assert.ok(!w.objs.has(29002) && g.gone.has(29002), 'ต้นไม้ต้องไม่ขึ้นทับรถที่จอดไว้'); assert.ok(!w.objs.has(29003), 'ตู้ต้องไม่ทับลังของผู้เล่น'); const d = Math.hypot(p.x - x0, p.z - z0); assert.ok(d > .2 && d < 7, `ขยับ ${d.toFixed(1)} ม.`); const [a, b] = w.move(p.x, p.z, 0, 0, .27); assert.ok(Math.hypot(a - p.x, b - p.z) < .05, 'ต้องยืนได้โดยไม่ติด'); assert.ok(inMap(Math.floor(a), Math.floor(b)) && !w.block[idx(Math.floor(a), Math.floor(b))]); assert.equal(where(w, a, b)[0], F.flag.bld, 'ต้องยังอยู่ในบ้านเดิม'); assert.deepEqual([up.x, up.z], tower, 'คนบนหอคอยอยู่ที่เดิม');
});
test('เซฟเก่ากว่าที่มีจดหมายไม่ครบ: วางเฉพาะฉบับที่ยังไม่เคยวางและยังไม่มีใครอ่าน', () => {
  const g = new Game('LATE', 901), all = DOCS.flatMap((d, i) => (d.at.length ? [i] : [])), late = all.slice(-4), read = all[2], notes = (q: Game): Obj[] => [...q.w.objs.values()].filter(o => o.t === NOTE).sort((a, b) => a.v - b.v), spots = (q: Game): number[][] => notes(q).map(o => [o.v, o.x, o.z]); const d = JSON.parse(g.save()); d.added = d.added.filter((o: Obj) => o.t !== NOTE || (!late.includes(o.v) && o.v !== read)); d.story.docs = [[read, 9, 'สมชาย']]; const str = JSON.stringify(d), h = new Game('LATE', 1, str);
  assert.deepEqual(notes(h).map(o => o.v), all.filter(i => i !== read), 'ต้องมีครบทุกฉบับยกเว้นฉบับที่อ่านแล้ว'); assert.ok(h.dirty); const was = new Map(notes(g).map(o => [o.v, o.id])); for (const o of notes(h)) { const b = h.w.buildings[h.w.bld[idx(o.x, o.z)] - 1]; assert.ok(b); if (late.includes(o.v)) { assert.ok(o.id >= d.nid); assert.ok(DOCS[o.v].at.some(a => a === 'spawn' || isKind(b.kind, a)), `${DOCS[o.v].id} ไปอยู่ใน ${b.kind}`); assert.ok(!h.w.block[idx(o.x, o.z)]); } else assert.equal(o.id, was.get(o.v)); }
  assert.deepEqual(spots(new Game('LATE', 2, str)), spots(h), 'เซฟเดียวกันต้องวางที่เดียวกัน'); assert.deepEqual(spots(new Game('LATE', 3, h.save())), spots(h), 'โหลดซ้ำต้องไม่วางเพิ่ม'); const o = new Game('LATE', 1, OLD), known = new Set([...S.added.filter(q => q.t === NOTE).map(q => q.v), ...S.story.docs.map(q => (q as number[])[0])]); assert.equal(o.added.size - o.turf.props - o.haul!.props - S.added.length, all.filter(i => !known.has(i)).length, 'ห้องเก่าได้เฉพาะฉบับใหม่');
});
test('ห้องบน Cloudflare: สำรองเซฟเก่าไว้หนึ่งชุดก่อนแปลง และสำรองไม่ได้ก็ยังเปิดห้องเดิมได้', async () => {
  const err = console.error, room = (kept: Map<string, unknown>, bad = false): { load(c: string): Promise<Game>; save(all: boolean): Promise<void> } => new Room({ storage: { get: async (k: string) => kept.get(k), put: async (o: Record<string, unknown>) => { if (bad && 'b_n' in o) throw new Error('เต็ม'); for (const k in o) kept.set(k, o[k]); } }, blockConcurrencyWhile: async (f: () => Promise<unknown>) => f(), waitUntil: () => undefined } as never, {} as never) as never, cutUp = (s: string): Map<string, unknown> => { const m = new Map<string, unknown>([['n', 2]]), k = s.length >> 1; m.set('s0', s.slice(0, k)); m.set('s1', s.slice(k)); return m; };
  const kept = cutUp(OLD), r = room(kept), g = await r.load('OLD'); assert.equal(g.seed, S.seed); const copy = (): string => [...Array(kept.get('b_n') as number).keys()].map(i => kept.get('b_s' + i)).join(''); assert.equal(copy(), OLD); await r.save(true); const now = [...Array(kept.get('n') as number).keys()].map(i => kept.get('s' + i)).join(''); assert.ok(!isOld(now)); assert.equal(copy(), OLD); const again = await room(kept).load('OLD'); assert.deepEqual([...again.pls.values()].map(p => [p.x, p.z]), [...g.pls.values()].map(p => [p.x, p.z])); assert.equal(copy(), OLD, 'สำรองครั้งเดียว');
  const twice = cutUp(OLD); twice.set('b_n', 1); twice.set('b_s0', 'ฉบับแรก'); await room(twice).load('OLD'); assert.equal(twice.get('b_s0'), 'ฉบับแรก', 'มีสำรองอยู่แล้วต้องไม่ทับ'); console.error = () => { /* คาดไว้แล้ว */ }; try { const q = await room(cutUp(OLD), true).load('OLD'); assert.equal(q.seed, S.seed); assert.equal(q.pls.size, S.pls.length); } finally { console.error = err; } const fresh = cutUp(new Game('NEW', 3).save()); await room(fresh).load('NEW'); assert.ok(!fresh.has('b_n'), 'เซฟรุ่นใหม่ไม่ต้องสำรอง');
});
// ───────── ห้องจากแผนที่ 512×512 ─────────
interface Mid { save: { seed: number; vehs: Row[]; zeds: number[][]; items: Row[]; beasts: Row[]; board: { p: Row[] }; conts: [string, unknown[]][] }; facts: { print: string; n: { b: number; l: number; v: number }; pls: { id: number; x: number; z: number; home: P2 | null; back: P2 | null; inv: number }[]; room: P2; doors: [number, number, number][]; hp: number; box: number; vehs: number; lit: number; roofs: number; under: number } }
const { save: M, facts: Q } = JSON.parse(readFileSync('test/old512.json', 'utf8')) as Mid, MID = JSON.stringify(M);
test('ห้องจากแผนที่ 512×512: พื้น กำแพง ประตู บ้านที่สร้างเอง ของ รถ และคนอยู่ที่เดิมทุกช่อง ผืนที่เปิดใหม่มีรถและซอมบี้', () => {
  assert.ok(isMid(MID) && !isOld(MID) && !isMid(OLD)); const g = new Game('MID', 1, MID), w = g.w, at = (x: number, z: number, west = 0): number => idx(x, z) * 2 + west; assert.equal(g.seed, M.seed); assert.deepEqual({ b: w.lands[0].b, l: w.lands[0].l, v: w.lands[0].v }, Q.n);
  const gate = (o: { t: number; x: number }): boolean => ofTurf(o) || (o.t === OT('jersey') && o.x > 495 && o.x < 503); /* ด่านตะวันออกเปิดแล้ว แท่งกั้นสองแท่งหายไป */ assert.equal(landPrint(bare(g), MAP, gate), Q.print, 'แผ่นเดิมไม่เหมือนที่โค้ดเก่าเห็น');
  for (const q of Q.pls) { const p = g.pls.get(q.id)!; near(p.x, q.x, 'x ผู้เล่น'); near(p.z, q.z, 'z ผู้เล่น'); assert.deepEqual(p.home ?? null, q.home); assert.deepEqual(p.back ?? null, q.back); assert.equal(p.inv.length, q.inv); }
  const [X, Z] = Q.room; assert.equal(w.getK(at(X + 3, Z + 6)), E.pdoor); assert.equal(w.getK(at(X, Z + 2, 1)), E.pwall); assert.equal(w.roofs, Q.roofs); assert.equal(w.under.size, Q.under); assert.equal(w.floor[idx(X + 1, Z)], FL.wood); assert.equal(w.paint.get(at(X, Z)), 3); assert.equal(w.paint.get(at(X, Z + 1, 1)), 5); assert.ok(w.indoor(X + 2.5, Z + 2.5)); assert.equal(g.edgeHp.get(at(X + 1, Z)), JSON.parse(MID).edgeHp[0][1]); assert.equal(g.conts.get('o' + Q.box)!.length, 2);
  for (const [x, z, s] of Q.doors) { assert.equal(w.getK(at(x, z, s)), E.door); assert.equal(w.getS(at(x, z, s)), 2 << 4); assert.ok(planksOf(2 << 4) > 0); }
  for (const v of M.vehs) { const q = g.vehs.get(v.id)!; near(q.x, v.x, 'รถ'); near(q.z, v.z, 'รถ'); } for (const o of M.items) near(g.items.get(o.u as number)!.x, o.x, 'ของ'); for (const [k, x, z, hp, id] of M.zeds) { const q = g.zeds.by.get(id)!; assert.deepEqual([q.kind, q.x, q.z, q.hp], [k, x, z, hp]); } assert.deepEqual([g.board.pins[0].x, g.board.pins[0].z], [M.board.p[0].x, M.board.p[0].z]);
  assert.equal(g.vehs.size, M.vehs.length + w.vehs.slice(w.lands[0].v, w.lands[OPEN]?.v).length); assert.ok(g.zeds.list.filter(z => landOf(z.x, z.z) >= 0).length > 0); assert.equal(rest(g).filter(z => landOf(z.x, z.z) < 0).length, M.zeds.length, 'แผ่นเดิมไม่แน่นขึ้น'); assert.equal(g.news.size, Q.pls.length); assert.equal(new Set(g.vehs.keys()).size, g.vehs.size);
  // บันทึกแล้วเปิดอีกครั้ง: ไม่แปลงซ้ำ ไม่เติมซ้ำ
  const s2 = g.save(), h = new Game('MID', 1, s2); assert.ok(!isMid(s2) && s2.startsWith(`{"map":${MAP},"lands":${OPEN},`)); assert.equal(landPrint(bare(h), MAP, gate), Q.print); assert.equal(h.vehs.size, g.vehs.size); assert.equal(h.zeds.list.length, g.zeds.list.length); assert.equal(h.w.paint.get(at(X, Z)), 3); assert.equal(h.edgeHp.get(at(X + 1, Z)), g.edgeHp.get(at(X + 1, Z)));
  const ps = [...h.pls.values()]; for (const p of ps) { p.prot = 1e9; back(h, p.token); } secs(h, 20, true);
});
test('Cloudflare: เซฟ 512×512 ถูกสำรองแยกจากรุ่นแรกก่อนเขียนทับ', async () => {
  const kept = new Map<string, unknown>([['n', 1], ['s0', MID], ['b_n', 1], ['b_s0', 'รุ่นแรก']]), room = new Room({ storage: { get: async (k: string) => kept.get(k), put: async (o: Record<string, unknown>) => { for (const k in o) kept.set(k, o[k]); } }, blockConcurrencyWhile: async (f: () => Promise<unknown>) => f(), waitUntil: () => undefined } as never, {} as never) as unknown as { load(c: string): Promise<Game>; save(all: boolean): Promise<void> };
  const g = await room.load('MID'); assert.equal(g.seed, M.seed); await room.save(true); const all = (k: string): string => [...Array(kept.get(k ? k + '_n' : 'n') as number).keys()].map(i => kept.get((k ? k + '_s' : 's') + i)).join(''); assert.equal(all('c'), MID); assert.equal(kept.get('b_s0'), 'รุ่นแรก'); assert.ok(all('').startsWith(`{"map":${MAP}`));
});

test('ห้องที่แปลงแล้วบอกผู้เล่นเดิมคนละครั้งว่าแผนที่กว้างขึ้น คนที่ยังไม่กลับมาได้อ่านทีหลัง', () => {
  const read = (b: Bot): number => b.msgs.filter(m => m.k === 'msg' && m.m === NEWS).length, g = new Game('OLD', 1, OLD), A = back(g, S.pls[0].token); assert.equal(read(A.b), 0); secs(g, 6); assert.equal(read(A.b), 1); const N = join(g, 'คนใหม่'); secs(g, 6); assert.equal(read(N.b), 0, 'ตัวละครใหม่ไม่ต้องบอก');
  const h = new Game('OLD', 1, g.save()), A2 = back(h, S.pls[0].token), B = back(h, S.pls[1].token); secs(h, 6); assert.equal(read(A2.b), 0, 'บอกครั้งเดียว'); assert.equal(read(B.b), 1); B.p.conn = null; const B2 = back(h, S.pls[1].token); secs(h, 6); assert.equal(read(B2.b), 0); assert.ok(!new Game('NEW', 5).save().includes('"news"'), 'ห้องใหม่ไม่ต้องมีช่องนี้'); assert.deepEqual([...new Game('OLD', 1, h.save()).news], [3]);
});
test('ซอมบี้และสัตว์: ในเมืองหนาแน่นเท่าเดิม นอกเมืองกระจายตามเขต ไม่มีตัวไหนอยู่ในลานโรงเลื่อย', () => {
  for (const seed of [1, 77, 901]) {
    const g = new Game('POP', seed), n = heads(g), L = rest(g); for (const z of wards(g)) { const b = g.w.buildings[g.w.bld[idx(Math.floor(z.x), Math.floor(z.z))] - 1]; assert.ok(b && g.turf.rows.some(r => { const o = g.w.objs.get(r.nest); return !!o && g.w.bld[idx(o.x, o.z)] === b.i; }), 'ยามต้องอยู่ในอาคารเดียวกับรัง'); } const W: [string, number][] = [['army', 44], ['village', 32], ['port', 28], ['factory', 14], ['road', 18], ['forest', 12], ['farm', 12]]; assert.equal(n.town, 230, 'จำนวนในเมืองต้องเท่าเดิม'); assert.equal(g.zeds.want, 390 + beyond(230)); for (let k = 0; k < LAND.length; k++) near2(n['new' + k] ?? 0, k < OPEN ? 230 * LAND[k] : 0, 4); assert.ok(!g.zeds.list.some(z => shut(Math.floor(z.x), Math.floor(z.z)))); for (const [k, v] of W) near2(n[k] ?? 0, v, 2); assert.ok(!n.none); assert.ok(!g.zeds.list.some(inYard));
    const army = L.filter(z => zoneOf(g.w, z.x, z.z) === 'army'); assert.ok(army.filter(z => z.kind === ZS.soldier).length > army.length * .6, 'ในค่ายต้องเป็นทหารเป็นส่วนใหญ่'); assert.equal(g.zeds.list.filter(z => z.kind === ZS.soldier && inCore(z.x, z.z)).length, 0); const inside = L.filter(z => !inCore(z.x, z.z) && landOf(z.x, z.z) < 0 && g.w.indoor(z.x, z.z)).length; assert.ok(inside > 50 && inside < 105, `ในอาคารนอกเมือง ${inside}`);
    const l = g.beasts.list.filter(b => landOf(b.x, b.z) < 0), t = l.filter(b => inCore(b.x, b.z)).length; assert.ok(g.beasts.list.length <= 150 && l.length <= 110 && t >= 45 && t <= 60 && l.length - t >= 20, `สัตว์ในเมือง ${t} นอกเมือง ${l.length - t}`); assert.ok(l.every(b => !g.w.block[idx(Math.floor(b.x), Math.floor(b.z))]));
  }
  const g = new Game('POP', 5); assert.equal(g.zeds.town(7), 500); g.opt.diff = 2; assert.equal(g.zeds.town(1), 311);
});
test('ซอมบี้ที่ตายไปเกิดใหม่ตามเขตเดิม ไกลสายตาผู้เล่น ในเมืองกับนอกเมืองไม่ปนกัน', () => {
  const g = new Game('FILL', 77); for (const z of wards(g)) g.zeds.drop(z); const heads2 = (q: Game): Record<string, number> => heads(q, new Set()), far = beyond(230), kill = (f: (z: { x: number; z: number }) => boolean, n: number): void => { for (const z of [...g.zeds.list]) if (n > 0 && f(z)) { g.zeds.drop(z); n--; } }; g.pls.set(1, Object.assign(g.make(1, 'ก', 0, { skin: 0, hair: 0, style: 0 }), { x: g.w.spawn.x, z: g.w.spawn.z })); const day = 1 + .06 * g.day;
  kill(z => zoneOf(g.w, z.x, z.z) === 'army', 99); kill(z => inCore(z.x, z.z), 120); const old = new Set(g.zeds.list.map(z => z.id)), a = heads2(g); refill(g); const c = heads2(g); assert.equal(c.town - a.town, 14); const added = (k: string): number => (c[k] ?? 0) - (a[k] ?? 0), beyondN = (q: Record<string, number>): number => Object.keys(q).filter(k => k.startsWith('new')).reduce((s, k) => s + q[k], 0); near2(g.zeds.list.length - old.size - (beyondN(c) - beyondN(a)), 24, 1); assert.ok(added('army') >= 0); for (let i = 0; i < 60; i++) refill(g); const n = heads2(g); near2(n.town, 230 * day, 4); near2(g.zeds.list.length - n.town - beyondN(n), 160 * day, 9); near2(beyondN(n), far * day, 6); near2(n.army, 44 * day, 5); assert.ok(!n.none);
  for (const z of g.zeds.list) if (!old.has(z.id)) { assert.ok(Math.hypot(z.x - g.w.spawn.x, z.z - g.w.spawn.z) >= 58, 'ห้ามเกิดใกล้ผู้เล่น'); assert.ok(!g.w.indoor(z.x, z.z)); } for (let i = 0; i < 20; i++) refill(g); near2(g.zeds.list.length, (390 + far) * day, 14);
});
test('กล่องเสบียงลงกลางถนนเสมอ ส่วนใหญ่ในเมือง บางครั้งนอกเมือง', () => {
  const g = new Game('DROP', 901), t = OT('pcrate'); let had = new Set(g.added.keys()), town = 0, wild = 0; for (let i = 0; i < 80; i++) { g['supply'](); const l = [...g.added.values()].filter(o => o.t === t && !had.has(o.id)); had = new Set(g.added.keys()); for (const o of l) { assert.equal(g.w.floor[idx(o.x, o.z)], FL.asphalt); if (inCore(o.x, o.z)) town++; else { wild++; assert.ok(zoneOf(g.w, o.x, o.z)); } } } assert.ok(town >= 35 && wild >= 5, `ในเมือง ${town} นอกเมือง ${wild}`);
});
test('7 คนแยกกันทั้งแผนที่: เมือง ค่าย หมู่บ้าน ท่าเรือ ป่า โรงงาน ทางหลวง เล่นสองชั่วโมงเกมไม่ผิดพลาด ตำแหน่งตรงกัน', () => {
  const g = new Game('WIDE', 4242), bots: Bot[] = []; for (let i = 0; i < 7; i++) { let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot('คน' + i, i, d => g.message(c, d)); bots.push(b); g.connect(c); b.join(i ? {} : { opts: { diff: 1, infect: true, dayMin: 30, loot: 1 } }); g.tick(); }
  const w = g.w, at = (k: string): [number, number] => { const q = w.places.find(p => p.k === k && !inCore(p.x, p.z))!; assert.ok(q, 'ไม่มีที่ชื่อ ' + k); for (let r = 0; r < 30; r += .5) for (let a = 0; a < 6.28; a += .4) { const x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; if (g.zeds.open(Math.floor(x), Math.floor(z))) return [Math.floor(x) + .5, Math.floor(z) + .5]; } throw new Error(k); };
  const ps = bots.map(b => g.pls.get(b.id)!), go = ['army', 'village', 'port', 'camp', 'factory', 'check']; go.forEach((k, i) => { const [x, z] = at(k), b = bots[i + 1], p = ps[i + 1]; b.x = p.x = x; b.z = p.z = z; }); for (const p of ps) p.prot = 1e9; g.plan.horde = g.hour + 1;
  const h0 = g.hour; let sum = 0, n = 0, max = 0; for (let i = 0; g.hour < h0 + 2; i++) { const t = performance.now(); g.tick(); const d = performance.now() - t; sum += d; n++; max = Math.max(max, d); if (i % 2 === 0) for (const b of bots) b.step(.1, Math.random); } console.log(`7 คนทั่วแผนที่ เฉลี่ย ${(sum / n).toFixed(2)} ms ต่อรอบ มากสุด ${max.toFixed(1)} ms ซอมบี้ ${g.zeds.list.length}`);
  bots.forEach((b, i) => { assert.deepEqual(b.errs, []); assert.ok(b.snaps > n / 2 - 20); assert.ok(Math.hypot(b.x - ps[i].x, b.z - ps[i].z) < 1.5, `${b.name} ตำแหน่งไม่ตรง`); }); assert.ok(new Set(ps.map(p => (inCore(p.x, p.z) ? 'town' : zoneOf(w, p.x, p.z)))).size >= 5, 'ต้องกระจายกันอยู่จริง'); assert.ok(sum / n < 15, `ช้าเกินไป ${(sum / n).toFixed(1)} ms`); const s = g.save(); assert.equal(new Game('WIDE', 1, s).zeds.list.length, g.zeds.list.filter(z => z.kind !== ZS.krasue && z.kind !== ZS.pret).length);
});
