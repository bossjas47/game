/** ชายทะเลและสามเกาะ: ผังครบทุกเมือง ทุกห้องเข้าได้ เกาะไปได้ทางเรือเท่านั้น เรือจากท่าเดิมลอดสะพานออกทะเลได้ เรือแปดลำ และปลาทะเล */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seaBoats } from '../src/server/coastboats';
import { boatOp } from '../src/server/boats';
import { Game } from '../src/server/game';
import type { Pl, Veh } from '../src/server/types';
import { hump, under } from '../src/shared/arch';
import { boatOps, fits, floats, isBoat, sail, type Hull } from '../src/shared/boat';
import { Coast } from '../src/shared/coast';
import { COAST } from '../src/shared/coastdata';
import { E, FL, MAP, SHUT, OPEN } from '../src/shared/const';
import { OBJS, VEHS, footprint } from '../src/shared/defs';
import { SHOAL, shoreOf, shoreOps } from '../src/shared/farm';
import { DRY } from '../src/shared/farmdata';
import { ITEMS, T } from '../src/shared/items';
import { VF, encodeDrive } from '../src/shared/net';
import { generate } from '../src/shared/outer';
import { PACKS } from '../src/shared/packs';
import { LEGEND, PLANS } from '../src/shared/plans';
import { RECIPES } from '../src/shared/recipes';
import { atSea, sea } from '../src/shared/sea';
import { waterOps } from '../src/shared/state';
import { idx, inMap, type World } from '../src/shared/world';
import type { Bot } from './bots';
import { join, secs, solo } from './kit';

/** เปิดหรือปิดเขตชายทะเลเฉพาะในบททดสอบนี้ */
const close = (on: boolean): void => { const S = SHUT as unknown as number[][]; S.length = 0; if (on) S.push([512, 380, 1024, 1024], [0, 512, 512, 1024]); };
close(false);
const SEEDS = [77, 901, 4242, 5, 1, 12345, 31337, 999999], mine = (x: number, z: number): boolean => z >= (x < 512 ? 512 : 640), at = (w: World, n: string): { x: number; z: number; k: string } => { const p = w.places.find(q => q.n === n); assert.ok(p, 'ไม่มี ' + n); return p!; };
const PIERS = ['สะพานปลาบ้านปากน้ำ', 'ท่าน้ำปากแม่น้ำ', 'ท่าเรือรีสอร์ต', 'ท่าเรือบริษัทประมง', 'ท่าเรือเกาะดง', 'ท่าเรือประภาคาร', 'สะพานเก่าเกาะร้าง'], ISLES = ['เกาะดง', 'เกาะประภาคาร', 'เกาะร้าง'];
const MAIN = ['นาเกลือดงทะเล', 'บ่อกุ้งริมทะเล', 'บ้านนาเกลือ', 'บ้านสวนริมน้ำ', 'บ้านท่าดง', 'ป่าชายเลนปากน้ำ', 'บ้านปากน้ำ', 'ตลาดปลาปากน้ำ', 'รีสอร์ตริมเลดงร้าง', 'สปาริมเล', 'สระว่ายน้ำรีสอร์ต', 'บาร์ริมหาด', 'หาดดงทะเล', 'หาดดงทะเลฝั่งตะวันออก', 'ที่หยุดรถชายทะเล', 'โรงงานปลากระป๋อง', 'บริษัทประมงดงทะเล', 'สวนมะพร้าวปลายหาด'];
/** ช่องที่เดินถึงจากจุดนี้ ผ่านประตูได้ ข้ามรั้วไม่ได้ ลงน้ำไม่ได้ */
function walk(w: World, x0: number, z0: number): Uint8Array {
  const pass = (e: number): boolean => { const k = w.getK(e); return k === E.none || k === E.door || k === E.gate || k === E.opening || k === E.shutter || k === E.glass || k === E.pdoor; }, seen = new Uint8Array(MAP * MAP), st = [idx(Math.floor(x0), Math.floor(z0))]; seen[st[0]] = 1;
  while (st.length) { const i = st.pop()!, x = i % MAP, z = (i / MAP) | 0; for (const [a, b, e] of [[x - 1, z, i * 2 + 1], [x + 1, z, (i + 1) * 2 + 1], [x, z - 1, i * 2], [x, z + 1, (i + MAP) * 2]]) { if (!inMap(a, b)) continue; const j = idx(a, b); if (seen[j] || w.block[j] || w.floor[j] === FL.water || !pass(e)) continue; seen[j] = 1; st.push(j); } } return seen;
}
/** น้ำที่เรือไปถึงจากจุดนี้ เผื่อข้างลำข้างละหนึ่งช่องครึ่ง คืนช่องก่อนหน้าไว้ไล่เส้นทาง (0 = ไปไม่ถึง) */
function cruise(w: World, x0: number, z0: number): Int32Array {
  const s = { w }, ok = (x: number, z: number): boolean => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (!floats(s, x + i + .5, z + j + .5)) return false; return true; }, from = new Int32Array(MAP * MAP), q = [idx(Math.floor(x0), Math.floor(z0))]; from[q[0]] = q[0] + 1;
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MAP, z = (i / MAP) | 0; for (const [a, b] of [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1], [x - 1, z - 1], [x + 1, z - 1], [x - 1, z + 1], [x + 1, z + 1]]) if (inMap(a, b) && !from[idx(a, b)] && ok(a, b)) { from[idx(a, b)] = i + 1; q.push(idx(a, b)); } } return from;
}
/** เส้นทางจากต้นทางของ cruise ถึงช่องที่ใกล้จุดนี้ที่สุดในรัศมี r */
function route(from: Int32Array, x: number, z: number, r = 9): [number, number][] {
  let b = -1, d = r * r; for (let j = Math.floor(z) - r; j <= z + r; j++) for (let i = Math.floor(x) - r; i <= x + r; i++) if (inMap(i, j) && from[idx(i, j)]) { const q = (i + .5 - x) ** 2 + (j + .5 - z) ** 2; if (q < d) { d = q; b = idx(i, j); } }
  const out: [number, number][] = []; while (b >= 0) { out.push([b % MAP + .5, ((b / MAP) | 0) + .5]); const p = from[b] - 1; if (p === b) break; b = p; } return out.reverse();
}
const river = (w: World, z = 470): [number, number] => [w.river.a[z] + w.river.w[z] / 2, z];

test('ทุกเมือง: สถานที่ครบ ร้อยหลังขึ้นไป ทุกห้องเดินเข้าได้ ของทุกชิ้นหยิบถึง และเกาะเดินไปไม่ถึง', () => {
  for (const seed of SEEDS) {
    const t0 = performance.now(), w = generate(seed), ms = performance.now() - t0, A = w.lands[1], B = w.lands[2], bs = w.buildings.slice(A.b, B.b), n = `เมือง ${seed}`; assert.ok(ms < 2500, `${n} สร้าง ${ms.toFixed(0)} ms`);
    for (const k of [...MAIN, ...ISLES, ...PIERS]) at(w, k); assert.ok(bs.length >= 120 && bs.length < 230, `${n} มี ${bs.length} หลัง`); for (const b of bs) assert.ok(mine(b.x, b.z) && mine(b.x + b.w - 1, b.z), `${n} ${b.kind} ออกนอกเขต`); for (const k in COAST.plans) assert.ok(bs.some(b => b.kind === k), `${n} ไม่มี ${k}`);
    const cars = w.vehs.slice(A.v, B.v), lamps = w.lamps.slice(A.l, B.l), main = walk(w, 500, 667), all = main.slice(), lands = ISLES.map(k => { const p = at(w, k); return walk(w, p.x, p.z); }); assert.ok(cars.length >= 12 && cars.length <= 22, `${n} รถ ${cars.length}`); assert.ok(lamps.length > 200); for (const v of cars) { assert.ok(main[idx(Math.floor(v.x), Math.floor(v.z))], `${n} รถติดที่ ${v.x},${v.z}`); const d = VEHS[v.k], side = Math.abs(Math.sin(v.a)) > .7, hx = side ? d.hl : d.hw, hz = side ? d.hw : d.hl; for (let z = Math.floor(v.z - hz); z < v.z + hz; z++) for (let x = Math.floor(v.x - hx); x < v.x + hx; x++) assert.ok(inMap(x, z) && !w.block[idx(x, z)] && !w.bld[idx(x, z)] && w.floor[idx(x, z)] !== FL.water, `${n} รถทับของที่ ${x},${z}`); }
    lands.forEach((s, k) => { let c = 0, both = 0; for (let i = 0; i < s.length; i++) { c += s[i]; if (s[i] && main[i]) both++; if (s[i]) all[i] = 1; } assert.equal(both, 0, `${n} ${ISLES[k]} เดินไปได้`); assert.ok(c > 900, `${n} ${ISLES[k]} กว้าง ${c}`); });
    for (const k of MAIN) { const p = at(w, k); let near = false; for (let j = -7; j < 8; j++) for (let i = -7; i < 8; i++) if (inMap(Math.floor(p.x) + i, Math.floor(p.z) + j) && main[idx(Math.floor(p.x) + i, Math.floor(p.z) + j)]) near = true; assert.ok(near, `${n} เดินไป ${k} ไม่ได้`); }
    const got = new Set<number>(); for (let i = 0; i < all.length; i++) if (all[i] && w.room[i]) got.add(w.room[i]); for (const r of w.rooms) if (r.b > A.b && r.b <= B.b && r.n) assert.ok(got.has(r.i), `${n} ห้อง ${r.kind} ใน ${w.buildings[r.b - 1].kind} ที่ ${w.buildings[r.b - 1].x},${w.buildings[r.b - 1].z} เข้าไม่ได้`);
    let bags = 0; for (const o of w.objs.values()) {
      if (o.id < 50000 || o.id >= 70000) { const d = OBJS[o.t]; if (mine(o.x, o.z) && o.id >= 70000 && o.id < 90000) assert.fail(`${n} ${d.id} ของผืนอื่นอยู่ในเขตนี้`); continue; } assert.ok(mine(o.x, o.z), `${n} ${OBJS[o.t].id} ออกนอกเขต`);
      const d = OBJS[o.t]; if (!d.cont && !d.sleep && !d.tap && !d.heat) continue; bags++; const [a, b] = footprint(d, o.r); let ok = false; for (let z = o.z - 1; z <= o.z + b && !ok; z++) for (let x = o.x - 1; x <= o.x + a; x++) if (inMap(x, z) && all[idx(x, z)] && w.reachObj(o, x + .5, z + .5)) { ok = true; break; } assert.ok(ok, `${n} ${d.id} ที่ ${o.x},${o.z} เอื้อมไม่ถึง`);
    } assert.ok(bags > 900, `${n} ของให้ค้น ${bags}`);
    // ทางน้ำ: ท่าเรือเดิม → ใต้สะพาน → ปากน้ำ → ทุกท่า และทุกเกาะขึ้นฝั่งได้มากกว่าสองด้าน
    const c = cruise(w, ...river(w)); for (const k of PIERS) { const p = at(w, k); assert.ok(route(c, p.x, p.z, 16).length > 1, `${n} เรือไป ${k} ไม่ได้`); }
    lands.forEach((s, k) => { const p = at(w, ISLES[k]), side = new Set<string>(); for (let i = 0; i < s.length; i++) { if (!s[i]) continue; const x = i % MAP, z = (i / MAP) | 0; for (const [dx, dz, m] of [[0, -2, 'น'], [0, 2, 'ต'], [-2, 0, 'ต.'], [2, 0, 'อ']] as const) if (c[idx(x + dx, z + dz)]) side.add(m + (x > p.x ? 1 : 0)); } assert.ok(side.size >= 4, `${n} ${ISLES[k]} ขึ้นฝั่งได้ ${side.size} ด้าน`); });
  }
});

test('ผังเหมือนเดิมทุกครั้ง และเขียนเฉพาะในเขตของตัวเอง', () => {
  for (const seed of [77, 4242]) { const a = generate(seed), b = generate(seed); for (const k of ['floor', 'kN', 'kW', 'sN', 'sW', 'bld', 'room', 'block'] as const) assert.deepEqual(a[k], b[k]); assert.deepEqual([...a.objs], [...b.objs]); assert.deepEqual(a.vehs, b.vehs); assert.deepEqual(a.lamps, b.lamps); assert.deepEqual([...a.boards], [...b.boards]); assert.deepEqual(a.arch, b.arch); }
  // เทียบกับแผนที่ที่ไม่ได้วางชายทะเลเลย ทุกอย่างนอกเขตต้องเหมือนเดิมทุกช่องทุกชิ้น
  for (const seed of [77, 901, 31337]) {
    const a = generate(seed), P = Coast.prototype as { run: () => void }, run = P.run; let b: World; P.run = () => { /* ข้ามไป */ }; try { b = generate(seed); } finally { P.run = run; } const A = a.lands[1], B = a.lands[2], cut = <T>(l: T[], x: number, y: number): T[] => [...l.slice(0, x), ...l.slice(y)], out = (o: { id: number }): boolean => o.id < 50000 || o.id >= 70000, strip = (l: { i: number }[]): unknown[] => l.map(({ i, ...q }) => { void i; return q; });
    for (let i = 0; i < MAP * MAP; i++) { const x = i % MAP, z = (i / MAP) | 0; if (!mine(x, z) && (a.floor[i] !== b.floor[i] || a.block[i] !== b.block[i] || (a.bld[i] > 0) !== (b.bld[i] > 0) || (mine(x, z - 1) ? 0 : a.kN[i] !== b.kN[i]) || (mine(x - 1, z) ? 0 : a.kW[i] !== b.kW[i]))) assert.fail(`ช่อง ${x},${z} นอกเขตเปลี่ยน`); }
    assert.deepEqual([...a.objs.values()].filter(out), [...b.objs.values()].filter(out)); assert.deepEqual(cut(a.vehs, A.v, B.v), b.vehs); assert.deepEqual(cut(a.lamps, A.l, B.l).map(l => [l.x, l.z]), b.lamps.map(l => [l.x, l.z])); assert.deepEqual(strip(cut(a.buildings, A.b, B.b)), strip(b.buildings)); assert.ok(a.buildings.length - b.buildings.length >= 120); for (const o of a.objs.values()) if (!out(o)) assert.ok(mine(o.x, o.z), `${OBJS[o.t].id} ออกนอกเขต`);
  }
});

test('แปลนถูกรูปแบบ ตัวอักษรไม่ชนกับผืนอื่น และป้ายไม่เกินที่แผ่นภาพรับไหว', () => {
  // ชื่อทุกอย่างของชายทะเลต้องไม่ซ้ำกับของเดิมและผืนอื่น ไม่งั้นของคนละชิ้นจะทับกันเงียบ ๆ
  const once = (w: string, all: string[], own: string[]): void => { assert.ok(own.length > 0, w); for (const k of own) assert.equal(all.filter(q => q === k).length, 1, `${w} ${k} ซ้ำ`); }, names = (l?: readonly { id: string }[]): string[] => (l ?? []).map(o => o.id), keys = (f: (p: (typeof PACKS)[number]) => object | undefined): string[] => PACKS.flatMap(p => Object.keys(f(p) ?? {}));
  once('วัตถุ', names(OBJS), names(COAST.objs)); once('ของ', names(ITEMS), names(COAST.items)); once('สูตร', names(RECIPES as { id: string }[]), names(COAST.recipes as { id: string }[]).filter(Boolean)); for (const [w, f] of [['ตัวอักษร', p => p.legend], ['แปลน', p => p.plans], ['ตารางของ', p => p.loot], ['เขต', p => p.areas], ['ลำดับป้าย', p => p.rank]] as [string, (p: (typeof PACKS)[number]) => object | undefined][]) once(w, keys(f), Object.keys(f(COAST) ?? {}));
  const L = Object.entries(COAST.legend!); for (const [c, id] of L) { assert.equal(LEGEND[c], id); assert.ok(OBJS.some(o => o.id === id), id); }
  for (const [k, p] of Object.entries(COAST.plans!)) { const n = p.rows[0].length; assert.equal(PLANS[k], p); assert.ok(n % 2 && p.rows.length % 2, k); p.rows.forEach((r, i) => { assert.equal(r.length, n, `${k} แถว ${i}`); for (let c = 0; c < n; c++) { const ch = r[c]; if (i % 2 && c % 2) assert.ok(ch === '.' || ch === ' ' || LEGEND[ch], `${k} ${i} ตัว ${ch}`); } }); for (const id of Object.values(p.loot ?? {})) assert.ok(typeof id === 'string'); }
  for (const seed of SEEDS) { const w = generate(seed), A = w.lands[1], B = w.lands[2], own = new Set<string>(), other = new Set<string>(); w.buildings.forEach((b, i) => { if (b.sign) (i >= A.b && i < B.b ? own : other).add(b.sign + '|' + b.signColor); }); for (const [id, b] of w.boards) for (const t of b.t) (id >= 50000 && id < 70000 ? own : other).add(t + '|' + b.c); const nu = [...own].filter(k => !other.has(k)).length; assert.ok(nu <= 45, `ป้ายใหม่ ${nu} แบบ`); }
});

test('สะพานเลียบทะเล: เดินข้ามได้ ปลายเสมอดิน กลางสูงพอให้เรือลอด และตกน้ำไม่ได้', () => {
  for (const seed of SEEDS.slice(0, 4)) { const w = generate(seed), q = w.arch!; assert.ok(q && q.x1 - q.x0 > 28); const z = q.z0 + 2, m = (q.x0 + q.x1) / 2; assert.equal(hump(w, q.x0, z), 0); assert.equal(hump(w, q.x1, z), 0); assert.ok(hump(w, m, z) > 1.4 && under(w, m, z)); assert.equal(hump(w, m, q.z0 - 1), 0); let wide = 0; for (let x = q.x0; x < q.x1; x++) { wide += under(w, x + .5, z) ? 1 : 0; assert.ok(Math.abs(hump(w, x + 1, z) - hump(w, x, z)) < .26, 'ชันเกินไป'); } assert.ok(wide > 14, `ช่องเรือกว้าง ${wide}`);
    let x = q.x0 - 3.5; for (let i = 0; i < 400; i++) [x] = w.move(x, z + .5, .12, 0, .27); assert.ok(x > q.x1 + 2, `เดินข้ามได้ถึง ${x}`); const [, zz] = w.move(m, q.z1 - .4, 0, 3, .27); assert.ok(zz < q.z1, 'เดินตกสะพาน'); assert.ok(w.groundY(m, z) > 1.5 && w.groundY(m, z, .5) > 1.5); }
});

/** ขับเรือตามเส้นทางเหมือนเครื่องผู้เล่น คืนวินาทีที่ใช้ */
function helm(g: Game, b: Bot, v: Veh, path: [number, number][], max: number): number {
  const h: Hull = { k: v.k, x: v.x, z: v.z, a: v.a, v: 0, steer: 0 }; let t = 0, n = 0, i = 0; const end = path[path.length - 1];
  for (; t < max && Math.hypot(end[0] - h.x, end[1] - h.z) > 1.6; t += .02) { while (i < path.length - 1 && Math.hypot(path[i][0] - h.x, path[i][1] - h.z) < 5) i++; const [x, z] = path[i], q = Math.atan2(x - h.x, z - h.z) - h.a, d = Math.atan2(Math.sin(q), Math.cos(q)), on = (v.fl & VF.engine) > 0; sail(g.s, h, .02, Math.abs(d) > 1.2 ? .35 : 1, Math.max(-1, Math.min(1, d * 1.7)), false, on); if (++n % 4 === 0) b.send(encodeDrive({ id: v.id, x: h.x, z: h.z, a: h.a, v: h.v, steer: h.steer, fl: on ? VF.engine : 0 })); if (n % 5 === 0) { g.zeds.list.length = 0; g.zeds.by.clear(); g.tick(); } }
  assert.ok(t < max, `ไปไม่ถึง ค้างที่ ${h.x.toFixed(1)},${h.z.toFixed(1)}`); for (let k = 0; k < 200 && Math.abs(h.v) > .3; k++) { sail(g.s, h, .02, 0, 0, true, (v.fl & VF.engine) > 0); if (k % 4 === 0) b.send(encodeDrive({ id: v.id, x: h.x, z: h.z, a: h.a, v: h.v, steer: 0, fl: v.fl & VF.engine })); if (k % 5 === 0) g.tick(); }
  assert.ok(Math.hypot(v.x - h.x, v.z - h.z) < 1.5, `เซิร์ฟเวอร์เห็นเรือห่าง ${Math.hypot(v.x - h.x, v.z - h.z).toFixed(2)}`); return t;
}
/** ยืนริมฝั่งข้างเรือลำนี้ */
function beside(g: Game, p: Pl, v: Veh): void { for (let z = Math.floor(v.z) - 5; z <= v.z + 5; z++) for (let x = Math.floor(v.x) - 5; x <= v.x + 5; x++) if (g.w.floor[idx(x, z)] !== FL.water && !g.w.block[idx(x, z)] && g.vehDist(v, x + .5, z + .5) < 1.3 && g.w.reach(x + .5, z + .5, v.x, v.z)) { p.x = x + .5; p.z = z + .5; return; } assert.fail(`ไม่มีที่ยืนข้างเรือ ${v.id} ที่ ${v.x},${v.z}`); }
const boat = (g: Game, id: number): Veh => { const v = g.vehs.get(id); assert.ok(v, 'ไม่มีเรือ ' + id); return v!; };
const seated = (g: Game, p: Pl, v: Veh, n: number): void => { beside(g, p, v); p.prot = 1e9; assert.ok(boatOp(g, p, v.id, 'seat:' + n)); secs(g, 1); assert.equal(p.veh, v.id, 'ลงเรือไม่ได้'); assert.equal(p.seat, n); };
const engine = (g: Game, b: Bot, v: Veh): void => { for (let k = 0; k < 20 && !(v.fl & VF.engine); k++) { b.cmd({ k: 'engine' }); secs(g, 1.4); } assert.ok(v.fl & VF.engine, 'เครื่องไม่ติด'); };

test('เรือทะเลแปดลำ เลข 225–232 จอดในน้ำข้างท่า ลงได้ทุกลำ วางครั้งเดียว เขตปิดไม่มีเรือ และเซฟเก่าได้เรือด้วย', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    const { g } = solo(0, seed), L = [...g.vehs.values()].filter(v => v.id >= 225 && v.id <= 232); assert.equal(L.length, 8, `เมือง ${seed}`); assert.equal([...g.vehs.values()].filter(v => isBoat(v.k)).length, 16); const c = cruise(g.w, ...river(g.w)); for (const v of L) { assert.ok(isBoat(v.k) && fits(g.s, v.k, v.x, v.z, v.a)); assert.ok(route(c, v.x, v.z, 5).length > 1, `เรือ ${v.id} ออกทะเลไม่ได้`); beside(g, [...g.pls.values()][0], v); }
    for (const k of ISLES) { const p = at(g.w, k), R = k === 'เกาะดง' ? 80 : 62; assert.ok(L.some(v => Math.abs(v.x - p.x) < R && Math.abs(v.z - p.z) < R), `ไม่มีเรือที่ ${k}`); }
  }
  const { g } = solo(), o = JSON.parse(g.save()); assert.equal(o.ver, 1); g.vehs.delete(225); assert.equal(seaBoats(g), 7, 'เรือที่หายไปไม่งอกกลับมา'); const again = new Game('BASE', 1, g.save()); assert.equal([...again.vehs.keys()].filter(i => i >= 225 && i <= 232).length, 7);
  delete o.flood.sea; o.vehs = o.vehs.filter((v: { id: number }) => v.id < 225 || v.id > 232); const old = new Game('BASE', 1, JSON.stringify(o)); assert.equal([...old.vehs.keys()].filter(i => i >= 225 && i <= 232).length, 8, 'เซฟเก่าที่เพิ่งเปิดเขตต้องได้เรือ');
  close(true); try { const shut = solo().g; assert.equal([...shut.vehs.keys()].filter(i => i >= 225 && i <= 232).length, 0); assert.equal(shut.flood.s.sea, 0); assert.ok(OPEN > 1 || [...shut.vehs.values()].every(v => !mine(v.x, v.z)), 'มีรถอยู่ในเขตที่ยังปิด เปิดเขตแล้วจะซ้อนกันสองคัน'); } finally { close(false); }
});

test('สองคนขับเรือหางยาวจากบ้านปากน้ำไปเกาะประภาคาร ขึ้นหาดได้ แล้วไปต่อเกาะร้าง น้ำมันพอทั้งเที่ยว', () => {
  const { g, p, b } = solo(), two = join(g, 'เพื่อน'), v = boat(g, 225); seated(g, p, v, 0); seated(g, two.p, v, 1); const f0 = v.fuel; engine(g, b, v); const L = at(g.w, 'ท่าเรือประภาคาร'), t = helm(g, b, v, route(cruise(g.w, v.x, v.z), L.x + 3, L.z - 3), 60); assert.ok(t > 12 && t < 40, `ข้ามไปใช้ ${t.toFixed(0)} วินาที`);
  b.cmd({ k: 'engine' }); secs(g, 1.5); two.b.cmd({ k: 'leave' }); secs(g, .5); b.cmd({ k: 'leave' }); secs(g, .5); for (const q of [p, two.p]) { assert.equal(q.veh, 0, 'ขึ้นฝั่งไม่ได้'); assert.ok(g.w.floor[idx(Math.floor(q.x), Math.floor(q.z))] !== FL.water); } const isle = walk(g.w, at(g.w, 'เกาะประภาคาร').x, at(g.w, 'เกาะประภาคาร').z); assert.ok(isle[idx(Math.floor(p.x), Math.floor(p.z))], 'ไม่ได้อยู่บนเกาะ');
  // ไปต่อเกาะร้างแล้วขึ้นตรงหาดทราย ไม่ใช่ท่า
  seated(g, p, v, 0); engine(g, b, v); const W = at(g.w, 'เกาะร้าง'), c = cruise(g.w, v.x, v.z); let best: [number, number][] = []; for (let z = Math.floor(W.z) - 45; z < W.z; z++) { const x = Math.floor(W.x) - 6; if (g.w.floor[idx(x, z)] === FL.sand) { best = route(c, x + .5, z - 1.5, 4); break; } } assert.ok(best.length > 20); helm(g, b, v, best, 90); b.cmd({ k: 'engine' }); secs(g, 1.5); b.cmd({ k: 'leave' }); secs(g, .5); assert.equal(p.veh, 0, 'ขึ้นหาดไม่ได้'); assert.ok(f0 - v.fuel < 9, `กินน้ำมัน ${(f0 - v.fuel).toFixed(1)} ลิตร`); assert.ok(v.fuel > 0);
  // ออกกลางทะเลแล้วลงไม่ได้ หลุดจากเกมกลางทะเลต้องได้กลับขึ้นบก
  seated(g, p, v, 0); v.x = p.x = 480; v.z = p.z = 850; b.cmd({ k: 'leave' }); secs(g, .3); assert.equal(p.veh, v.id); g.exitVeh(p); assert.ok(g.w.floor[idx(Math.floor(p.x), Math.floor(p.z))] !== FL.water, 'ค้างกลางทะเล');
});

test('เรือหางยาวจากท่าเรือดงใต้เดิมลงแม่น้ำ ลอดสะพานเลียบทะเล ออกทะเลถึงเกาะดง', () => {
  for (const seed of [77, 901]) { const { g, p, b } = solo(0, seed), v = [...g.vehs.values()].find(q => VEHS[q.k].boat === 'motor' && q.id > 232 && q.z > 440)!; assert.ok(v, 'ไม่มีเรือที่ท่าเดิม'); v.fuel = 20; seated(g, p, v, 0); engine(g, b, v); const I = at(g.w, 'ท่าเรือเกาะดง'), path = route(cruise(g.w, v.x, v.z), I.x + 4, I.z - 3); assert.ok(path.some(([x, z]) => under(g.w, x, z)), 'ไม่ได้ลอดสะพาน'); const t = helm(g, b, v, path, 150); assert.ok(t < 110, `ใช้ ${t.toFixed(0)} วินาที`); assert.ok(v.fuel > 8, `น้ำมันเหลือ ${v.fuel}`); b.cmd({ k: 'engine' }); secs(g, 1.5); b.cmd({ k: 'leave' }); secs(g, .5); assert.equal(p.veh, 0); }
});

test('ตกปลาทะเลได้ปลาทะเล น้ำทะเลดื่มไม่ได้ สระว่ายน้ำไม่มีปลา ปลาทะเลย่างและตากได้', () => {
  const { g, p } = solo(), w = g.w, me = g.actor(p); p.inv = [g.item('rod', 1), g.item('worm', 9)]; const P = at(w, 'สะพานปลาบ้านปากน้ำ'); let end = Math.floor(P.z); while (w.floor[idx(Math.floor(P.x), end + 1)] === FL.wood) end++; assert.equal(shoreOf(w, P.x, end + .5), 'pier'); const ops = shoreOps(me, 'sea', waterOps(me)).map(o => o.op); assert.deepEqual(shoreOps(me, 'pier', waterOps(me)).map(o => o.op), ['fish'], 'ขุดไส้เดือนบนสะพานไม่ได้'); assert.deepEqual(ops, ['fish', 'worm']); p.x = P.x; p.z = end + .5; assert.ok(g.farm.water(p, 'fillc'), 'ตักน้ำทะเลไม่ได้');
  p.x = P.x; p.z = end + .5; const got: Record<string, number> = {}; for (let i = 0; i < 400; i++) { const id = g.farm['haul'](i & 1 ? 'sea' : 'pier'); got[id] = (got[id] ?? 0) + 1; } for (const id of Object.keys(SHOAL.sea)) { assert.ok(got[id] > 0, 'ไม่เคยได้ ' + id); assert.ok(T(id) > 0); } p.inv = [g.item('rod', 1), g.item('worm', 40)]; let n = 0; for (let k = 0; k < 14; k++) { assert.ok(g.farm.water(p, 'fish')); secs(g, 15); } n = p.inv.filter(i => Object.keys(SHOAL.sea).some(id => T(id) === i.t)).reduce((s, i) => s + i.n, 0); assert.ok(n > 0, 'ตกสิบสี่ครั้งไม่ได้ปลาทะเลเลย');
  const S = at(w, 'สระว่ายน้ำรีสอร์ต'); let pool: [number, number] | null = null; for (let z = Math.floor(S.z) - 14; z < S.z + 14 && !pool; z++) for (let x = Math.floor(S.x) - 14; x < S.x + 14; x++) if (w.floor[idx(x, z)] === FL.tile && w.floor[idx(x, z + 1)] === FL.water) { pool = [x + .5, z + .5]; break; } assert.ok(pool, 'หาขอบสระไม่เจอ'); assert.equal(shoreOf(w, ...pool!), 'pool'); assert.ok(!shoreOps(me, 'pool', waterOps(me)).some(o => o.op === 'fish' || o.op === 'worm'));
  const F = at(w, 'บ่อกุ้งริมทะเล'); let pond: [number, number] | null = null; for (let z = Math.floor(F.z) - 24; z < F.z + 24 && !pond; z++) for (let x = Math.floor(F.x) - 60; x < F.x + 60; x++) if (w.floor[idx(x, z)] !== FL.water && !w.block[idx(x, z)] && w.floor[idx(x, z + 1)] === FL.water) { pond = [x + .5, z + .5]; break; } assert.ok(pond); assert.equal(shoreOf(w, ...pond!), 'shrimp');
  assert.equal(shoreOf(w, w.river.a[600] - .5, 600.5), 'river'); assert.ok(!atSea(w, w.river.a[600] + 3, 600)); assert.ok(sea(w).mouth > 730 && sea(w).mouth < 768); for (const id of ['mackerel', 'seabass', 'squid', 'bluecrab']) assert.ok(RECIPES.some(r => JSON.stringify(r).includes(id)), 'ไม่มีสูตรของ ' + id); assert.ok(DRY.driedfish.from.includes('mackerel') && DRY.driedsquid.from.includes('squid'));
  const v = boat(g, 226); assert.deepEqual(boatOps(g.s, me, v, v.x, v.z).map(o => o.op).slice(0, 1), ['seat:0']);
});
