/** ตัวจังหวัด: ที่หมายครบ เดินถึงทุกห้อง ถนนรถผ่านได้ ไม่มีอะไรทับกัน และไม่ไปแตะพื้นที่ของผืนอื่น */
import assert from 'node:assert/strict';
import test from 'node:test';
import { City } from '../src/shared/city';
import { E, ES, FL, MAP } from '../src/shared/const';
import { OBJS, OT, VEHS, footprint } from '../src/shared/defs';
import { generate } from '../src/shared/outer';
import { PLANS } from '../src/shared/plans';
import { idx, inMap, type Building, type World } from '../src/shared/world';

const SEEDS = [77, 901, 4242, 5, 12, 2024, 31337, 990001, 123456789, 3000000019], X0 = 512, Z0 = 88, Z1 = 380;
const memo = new Map<number, World>(), get = (s: number): World => { let w = memo.get(s); if (!w) memo.set(s, w = generate(s)); return w; };
const mine = (w: World): Building[] => w.buildings.slice(w.lands[0].b, w.lands[1].b), inside = (x: number, z: number): boolean => x >= X0 && z >= Z0 && z < Z1;
/** ทางหลวงแถวแรก และระยะที่ทั้งเมืองเลื่อนตามมัน */
const high = (w: World): number => { let z = 180; while (w.floor[idx(600, z)] !== FL.asphalt) z++; return z; }, shift = (w: World): number => high(w) - 191;
const VX = [592, 646, 700, 757, 812, 866, 936], HZ = [104, 146, 191, 238, 284, 331], wide = (v: boolean, i: number): number => (v ? i === 3 : i === 2) ? 8 : 5;
const NAMES: [string, string][] = [['mall', 'ห้างดงหลวงพลาซ่า'], ['cityhosp', 'โรงพยาบาลดงหลวง'], ['railsta', 'สถานีรถไฟดงหลวง'], ['busterm', 'สถานีขนส่งดงหลวง'], ['citymkt', 'ตลาดสดเทศบาล'], ['cityhall', 'ศาลากลางจังหวัด'], ['citypol', 'สถานีตำรวจเมือง'], ['bank', 'ธนาคารดงหลวง'], ['cinema', 'โรงหนังดงหลวงรามา'], ['cityhotel', 'โรงแรมดงหลวง'], ['techcol', 'วิทยาลัยเทคนิค'], ['firesta', 'สถานีดับเพลิง'], ['muaygym', 'ค่ายมวยดงหลวง'], ['hwstore', 'ไทเจริญค้าวัสดุ'], ['temple', 'วัดหลวงดงงาม']];
const MUST = [...NAMES.map(q => q[0]), 'platform', 'traincar', 'sleepcar', 'techshop', 'citygate', 'goldsmith0', 'pawn0', 'gasshop', 'citymart', 'flatblock', 'smallfac', 'godown', 'showroom', 'citygar'];
/** เดินจากทางหลวงฝั่งตะวันตกของเมือง (คน: ประตู หน้าต่าง ช่องเปิด ประตูที่ล็อกพังได้) · foot เฉพาะประตูที่ไม่ล็อก */
function walk(w: World, foot = false): Uint8Array {
  const seen = new Uint8Array(MAP * MAP), st = [idx(520, high(w) + 4)], ok = foot ? [E.none, E.door, E.gate, E.opening, E.shutter] : [E.none, E.door, E.gate, E.opening, E.shutter, E.glass, E.window, E.pdoor]; seen[st[0]] = 1;
  while (st.length) { const i = st.pop()!, x = i % MAP, z = (i / MAP) | 0; for (const [nx, nz, e] of [[x - 1, z, i * 2 + 1], [x + 1, z, (i + 1) * 2 + 1], [x, z - 1, i * 2], [x, z + 1, (i + MAP) * 2]]) { if (!inMap(nx, nz)) continue; const j = idx(nx, nz); if (seen[j] || w.block[j] || w.floor[j] === FL.water || !ok.includes(w.getK(e) as never) || (foot && w.getK(e) !== E.none && w.getK(e) !== E.opening && w.getS(e) & ES.locked)) continue; seen[j] = 1; st.push(j); } }
  return seen;
}
const each = (f: (w: World, seed: number) => void): void => { for (const s of SEEDS) f(get(s), s); };

test('ตัวจังหวัดมีที่หมายครบทุกแห่งและมีชื่อบนแผนที่ที่ละชื่อเดียว', () => {
  each((w, s) => {
    const l = mine(w), kinds = new Set(l.map(b => b.kind)); for (const k of MUST) assert.ok(kinds.has(k), `seed ${s} ไม่มี ${k}`); assert.ok(l.length >= 200, `seed ${s} มีอาคาร ${l.length} หลัง`);
    for (const [k, n] of [...NAMES, ['', 'ตลาดโต้รุ่ง'], ['', 'สวนสาธารณะ'], ['', 'หอนาฬิกา'], ['', 'ด่านทหารตะวันออก'], ['', 'ย่านโรงงาน'], ['', 'ตัวเมืองดงหลวง']]) { const p = w.places.filter(q => q.n === n); assert.equal(p.length, 1, `seed ${s} ชื่อ ${n}`); assert.ok(inside(p[0].x, p[0].z)); if (k) assert.ok(l.some(b => b.kind === k && p[0].x >= b.x && p[0].x <= b.x + b.w && p[0].z >= b.z && p[0].z <= b.z + b.d), `ชื่อ ${n} ต้องอยู่ที่อาคารของมัน`); }
    const cars = l.filter(b => b.kind === 'traincar' || b.kind === 'sleepcar'); assert.equal(cars.length, 4); for (const k of ['loco', 'freight', 'clocktw', 'fount', 'boxring', 'firetruck']) assert.ok([...w.objs.values()].some(o => o.t === OT(k) && inside(o.x, o.z)), `ขาด ${k}`);
  });
});

test('อาคารในตัวจังหวัดไม่ทับกัน ไม่ล้ำถนน และอยู่ในเขตของตัวเอง', () => {
  each((w, s) => {
    const d = shift(w), road = (x: number, z: number): boolean => (x >= VX[0] && x < 941 && HZ.some((p, i) => z >= p + d && z < p + d + wide(false, i))) || (z >= HZ[0] + d && z < HZ[5] + d + 5 && VX.some((p, i) => x >= p && x < p + wide(true, i)));
    for (const b of mine(w)) { let n = 0; assert.ok(b.x >= X0 && b.z >= Z0 && b.x + b.w <= MAP && b.z + b.d <= Z1, `seed ${s} ${b.kind} ออกนอกเขต`); for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) { if (w.bld[idx(x, z)] === b.i) n++; assert.ok(!road(x, z), `seed ${s} ${b.kind} ทับถนนที่ ${x},${z}`); } if (b.kind !== 'citygate') assert.equal(n, b.w * b.d, `seed ${s} ${b.kind} ถูกทับที่ ${b.x},${b.z}`); }
  });
});

test('ทุกห้องในตัวจังหวัดเดินถึงจากข้างนอก ที่หมายใหญ่เข้าทางประตูได้ และตู้ทุกใบเอื้อมถึง', () => {
  each((w, s) => {
    const seen = walk(w), foot = walk(w, true), a = w.lands[0].b, b = w.lands[1].b, got = new Set<number>(), in2 = new Set<number>(), bad: string[] = []; for (let i = 0; i < MAP * MAP; i++) { if (seen[i] && w.room[i]) got.add(w.room[i]); if (foot[i] && w.bld[i]) in2.add(w.bld[i]); }
    for (const r of w.rooms) if (r.b > a && r.b <= b && !got.has(r.i)) bad.push(`ห้อง ${r.kind} ใน ${w.buildings[r.b - 1].kind} ที่ ${w.buildings[r.b - 1].x},${w.buildings[r.b - 1].z}`);
    for (const q of mine(w)) if (NAMES.some(n => n[0] === q.kind) && !in2.has(q.i)) bad.push(`เข้าประตู ${q.kind} ไม่ได้`);
    for (const o of w.objs.values()) { const d = OBJS[o.t]; if (!d.cont || !inside(o.x, o.z) || o.id < 30000 || o.id >= 50000) continue; const [fw, fd] = footprint(d, o.r); let ok = false; for (let z = o.z - 1; z <= o.z + fd && !ok; z++) for (let x = o.x - 1; x <= o.x + fw; x++) if (inMap(x, z) && seen[idx(x, z)] && w.reachObj(o, x + .5, z + .5)) { ok = true; break; } if (!ok) { const g = w.bld[idx(o.x, o.z)]; bad.push(`ค้นไม่ถึง ${d.id} ${g ? 'ใน ' + w.buildings[g - 1].kind : 'กลางแจ้ง'} ที่ ${o.x},${o.z}`); } }
    assert.deepEqual(bad.slice(0, 12), [], `seed ${s} มี ${bad.length} จุด`);
  });
});

test('ถนนทุกสายในตัวจังหวัดมีทางกว้างสามเมตรให้รถผ่านตลอด', () => {
  each((w, s) => {
    const d = shift(w), hold = new Uint8Array(MAP * MAP); for (let i = 0; i < hold.length; i++) hold[i] = w.block[i] || w.post[i] > 20 ? 1 : 0;
    for (const v of w.vehs) { const D = VEHS[v.k], c = Math.abs(Math.cos(v.a)), q = Math.abs(Math.sin(v.a)), hx = D.hw * c + D.hl * q, hz = D.hw * q + D.hl * c; for (let z = Math.floor(v.z - hz + .3); z <= Math.floor(v.z + hz - .3); z++) for (let x = Math.floor(v.x - hx + .3); x <= Math.floor(v.x + hx - .3); x++) if (inMap(x, z)) hold[idx(x, z)] = 1; }
    const run = (x0: number, z0: number, x1: number, z1: number, n: string): void => { const fit = (x: number, z: number): boolean => { if (x < x0 || z < z0 || x + 3 > x1 || z + 3 > z1) return false; for (let j = z; j < z + 3; j++) for (let i = x; i < x + 3; i++) { const k = idx(i, j); if (hold[k] || (w.bld[k] && w.buildings[w.bld[k] - 1].kind !== 'citygate') || (j > z && w.kN[k]) || (i > x && w.kW[k])) return false; } return true; }; const V = x1 - x0 < z1 - z0, seen = new Set<number>(), st: number[] = []; for (let k = 0; k < (V ? x1 - x0 : z1 - z0); k++) { const x = V ? x0 + k : x0, z = V ? z0 : z0 + k; if (fit(x, z) && w.floor[idx(x + 1, z + 1)] === FL.asphalt) { st.push(idx(x, z)); seen.add(idx(x, z)); } } let far = 0; while (st.length) { const i = st.pop()!, x = i % MAP, z = (i / MAP) | 0; far = Math.max(far, V ? z + 3 : x + 3); for (const [a, b] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) { const j = idx(a, b); if (seen.has(j) || !fit(a, b)) continue; seen.add(j); st.push(j); } } assert.equal(far, V ? z1 : x1, `seed ${s} ${n} ตันที่ ${far}`); };
    VX.forEach((p, i) => { if (i !== 3) run(p, HZ[0] + d, p + 5, HZ[5] + d + 5, 'ถนนเหนือใต้ ' + p); }); HZ.forEach((p, i) => { if (i !== 3) run(VX[0], p + d, VX[6] + 5, p + d + wide(false, i), 'ถนนตะวันตกออก ' + p); });
    // ถนนใหญ่กับถนนหน้าห้างอ้อมหอนาฬิกา · ทางหลวงจากเขตเมืองถึงก่อนด่าน
    run(745, 92, 778, 372, 'ถนนใหญ่'); run(VX[0], HZ[3] + d - 14, VX[6] + 5, HZ[3] + d + 18, 'ถนนหน้าห้าง'); run(X0, high(w), 988, high(w) + 8, 'ทางหลวง');
  });
});

test('ของในตัวจังหวัดไม่ทับกัน ไม่คร่อมผนัง เลขอยู่ในช่วงของผืนนี้ และรถไม่ติดอยู่กับที่', () => {
  each((w, s) => {
    let n = 0; for (const o of w.objs.values()) {
      if (!inside(o.x, o.z) || o.id < 30000 || o.id > 60000) continue; n++; assert.ok(o.id < 50000, `เลข ${o.id}`); const d = OBJS[o.t], [a, b] = footprint(d, o.r); for (let z = o.z; z < o.z + b; z++) for (let x = o.x; x < o.x + a; x++) { const i = idx(x, z); assert.ok(inside(x, z), `seed ${s} ${d.id} ล้ำเขตที่ ${x},${z}`); if (d.solid) assert.equal(w.at[i]!.filter(q => OBJS[w.objs.get(q)!.t].solid).length, 1, `seed ${s} ${d.id} ทับของอื่นที่ ${x},${z}`); if (z > o.z) assert.ok(!w.kN[i], `seed ${s} ${d.id} คร่อมผนังที่ ${x},${z}`); if (x > o.x) assert.ok(!w.kW[i], `seed ${s} ${d.id} คร่อมผนังที่ ${x},${z}`); }
    }
    assert.ok(n > 6000, `มีของ ${n} ชิ้น`); const vs = w.vehs.slice(w.lands[0].v, w.lands[1].v), seen = walk(w); assert.ok(vs.length >= 20 && vs.length <= 45, `seed ${s} มีรถ ${vs.length} คัน`);
    for (const v of vs) { const x = Math.floor(v.x), z = Math.floor(v.z); assert.ok(inside(x, z)); assert.ok(seen[idx(x, z)], `seed ${s} เดินไปขึ้นรถที่ ${x},${z} ไม่ได้`); const c = Math.sin(v.a), q = Math.cos(v.a), clear = (k: number): boolean => [1, 2, 3, 4].every(m => { const a = Math.floor(v.x + c * k * (VEHS[v.k].hl + m * .7)), b = Math.floor(v.z + q * k * (VEHS[v.k].hl + m * .7)); return inMap(a, b) && !w.block[idx(a, b)] && !w.bld[idx(a, b)]; }); assert.ok(clear(1) || clear(-1), `seed ${s} ${VEHS[v.k].id} ที่ ${v.x.toFixed(1)},${v.z.toFixed(1)} ออกไม่ได้ทั้งหน้าและหลัง`); }
  });
});

test('ตัวจังหวัดเหมือนเดิมทุกครั้งที่สร้างจากเลขเดียวกัน และไม่แตะพื้นที่นอกเขต', () => {
  const key = (w: World, out: boolean): string => { const l: string[] = []; for (const o of w.objs.values()) if (!out || !inside(o.x, o.z)) l.push(`${o.t},${o.x},${o.z},${o.r},${o.v}${o.loot ?? ''}`); return l.sort().join(';'); };
  for (const s of SEEDS.slice(0, 4)) {
    const a = get(s), b = generate(s); assert.deepEqual(b.floor, a.floor); assert.deepEqual(b.kN, a.kN); assert.deepEqual(b.kW, a.kW); assert.deepEqual(b.bld, a.bld); assert.deepEqual(b.room, a.room); assert.equal(key(b, false), key(a, false)); assert.deepEqual(b.buildings, a.buildings); assert.deepEqual(b.vehs, a.vehs); assert.deepEqual(b.places, a.places); assert.deepEqual([...b.objs.keys()], [...a.objs.keys()]);
    const run = City.prototype.run; City.prototype.run = () => { /* ผืนนี้ไม่ทำอะไร */ }; try {
      const c = generate(s); for (let z = 0; z < MAP; z++) for (let x = 0; x < MAP; x++) { if (inside(x, z)) continue; const i = idx(x, z); if (a.floor[i] !== c.floor[i] || a.kN[i] !== c.kN[i] || a.kW[i] !== c.kW[i] || a.sN[i] !== c.sN[i] || a.sW[i] !== c.sW[i] || !a.bld[i] !== !c.bld[i]) assert.fail(`seed ${s} แตะช่องนอกเขตที่ ${x},${z}`); }
      assert.equal(key(a, true), key(c, true)); assert.deepEqual(a.buildings.slice(0, a.lands[0].b), c.buildings.slice(0, c.lands[0].b)); assert.deepEqual(a.vehs.slice(0, a.lands[0].v), c.vehs.slice(0, c.lands[0].v)); assert.deepEqual(a.lamps.slice(0, a.lands[0].l), c.lamps.slice(0, c.lands[0].l));
    } finally { City.prototype.run = run; }
  }
});

test('ห้องของดีในตัวจังหวัดมีประตูล็อก และป้ายไม่เกินที่จองไว้', () => {
  const lock = ['mall', 'cityhosp', 'citypol', 'bank', 'goldsmith0', 'pawn0', 'cityhall']; for (const k of lock) assert.ok(PLANS[k].rows.some(r => r.includes('L')), `${k} ไม่มีประตูล็อก`);
  each((w, s) => { const set = (l: Building[]): Set<string> => new Set(l.filter(b => b.sign).map(b => b.sign + '|' + b.signColor)), old = set(w.buildings.slice(0, w.lands[0].b)), n = [...set(mine(w))].filter(k => !old.has(k)).length; assert.ok(n <= 80, `seed ${s} ป้ายใหม่ ${n} แบบ`); });
});
