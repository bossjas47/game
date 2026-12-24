/** เขาหิน เหมือง ถ้ำ หมู่บ้านในทุ่ง ย่านโรงงาน และสนามบินเล็ก: ทุกที่มีครบ เดินถึงได้ และไม่ไปยุ่งกับผืนอื่น */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/server/game';
import { E, ES, FL, MAP, OPEN, shut } from '../src/shared/const';
import { OBJS, VEHS, footprint } from '../src/shared/defs';
import { HILLS } from '../src/shared/hilldata';
import { Hills, inHills } from '../src/shared/hills';
import { ITEMS, LOOT } from '../src/shared/items';
import { generate } from '../src/shared/outer';
import { PACKS } from '../src/shared/packs';
import { LEGEND, PLANS } from '../src/shared/plans';
import { idx, inMap, type Building, type Land, type World } from '../src/shared/world';

const SEEDS = [77, 901, 4242, 5, 31337, 2654435761, 123456789, 8], FIRST = 70000, LAST = 89999, AV = 757;
const made = new Map<number, World>(), W = (s: number): World => { let w = made.get(s); if (!w) made.set(s, w = generate(s)); return w; };
/** อาคารของผืนนี้ (ผืนที่สามในลำดับ) */
const mine = (w: World): Building[] => w.buildings.slice(w.lands[2].b);
const hits = (w: World, i: number): number => w.block[i] - (shut(i % MAP, (i / MAP) | 0) ? 1 : 0);
/** ช่องที่เดินถึงจากถนนใหญ่โดยไม่ออกนอกผืน: ผ่านประตู ช่องเปิด และประตูม้วนได้ */
function walk(w: World): Uint8Array {
  const seen = new Uint8Array(MAP * MAP), st = [idx(AV + 4, 60), idx(AV + 4, 400)], pass = (e: number): boolean => { const q = w.getK(e); return q === E.none || q === E.door || q === E.gate || q === E.opening || q === E.shutter; }; for (const i of st) seen[i] = 1;
  while (st.length) { const i = st.pop()!, x = i % MAP, z = (i / MAP) | 0; for (const [a, b, e] of [[x - 1, z, i * 2 + 1], [x + 1, z, (i + 1) * 2 + 1], [x, z - 1, i * 2], [x, z + 1, (i + MAP) * 2]]) { if (!inHills(a, b)) continue; const j = idx(a, b); if (seen[j] || hits(w, j) > 0 || w.floor[j] === FL.water || !pass(e)) continue; seen[j] = 1; st.push(j); } }
  return seen;
}
const tally = (bad: Map<string, number>, s: string): void => { bad.set(s, (bad.get(s) ?? 0) + 1); }, list = (bad: Map<string, number>): string => [...bad].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}× ${k}`).join('\n');

test('เขาหินและทุ่ง: สถานที่ครบทุกแห่ง อาคาร 85–100 หลัง เลขวัตถุและจำนวนรถอยู่ในโควตา', () => {
  for (const s of SEEDS) {
    const w = W(s), b = mine(w), names = new Set(w.places.filter(p => inHills(Math.floor(p.x), Math.floor(p.z))).map(p => p.k)), ids = [...w.objs.keys()].filter(i => i >= FIRST && i <= LAST), v = w.vehs.slice(w.lands[2].v);
    console.log(`seed ${s} อาคาร ${b.length} วัตถุ ${ids.length} เลขสูงสุด ${Math.max(...ids)} รถ ${v.length}`);
    for (const k of ['quarry', 'cave', 'cavelet', 'blast', 'hillpost', 'lookout', 'nongprue', 'thungmai', 'facstrip', 'halt', 'junk', 'reststop', 'airfield', 'reservoir', 'scout', 'substation', 'estate', 'gas']) assert.ok(names.has(k), `seed ${s} ไม่มี ${k}`);
    for (const k of ['cave', 'cavelet', 'blasthut', 'qoffice', 'crushhs', 'terminal', 'hangar', 'ctower', 'firest', 'fueldep', 'sugarf', 'furnf', 'chickhs', 'depot', 'junkhut', 'halt', 'wagon', 'ricemill', 'kidschool', 'pumphs']) assert.ok(b.some(q => q.kind === k), `seed ${s} ไม่มีอาคาร ${k}`);
    assert.ok(b.length >= 85 && b.length <= 100, `seed ${s} อาคาร ${b.length} หลัง`); assert.ok(v.length <= 15, `รถ ${v.length} คัน`);
    for (const q of b) assert.ok(inHills(q.x, q.z) && inHills(q.x + q.w - 1, q.z + q.d - 1), `${q.kind} ล้ำเขต`); for (const o of w.objs.values()) if (inHills(o.x, o.z) && (o.id < FIRST || o.id > LAST)) assert.ok(o.id >= 90000 && o.id < 100000, `เลข ${o.id} หลุดเข้ามา`);
    const by = new Set<string>(), old = new Set<string>(); for (const q of w.buildings) if (q.sign) (q.i > w.lands[2].b ? by : old).add(q.sign + q.signColor); for (const [id, q] of w.boards) for (const t of q.t) (id >= FIRST && id <= LAST ? by : old).add(t + q.c); const fresh = [...by].filter(t => !old.has(t)).length; console.log(`ข้อความป้ายใหม่ ${fresh} แบบ`); assert.ok(fresh <= 35, `ข้อความป้ายใหม่ ${fresh} แบบ`);
  }
});

test('เขาหินและทุ่ง: ทุกห้องและทุกที่เดินถึงจากถนนใหญ่', () => {
  const bad = new Map<string, number>(); let n = 0, all = 0;
  for (const s of SEEDS) {
    const w = W(s), seen = walk(w), from = w.lands[2].b, room = new Set<number>(); for (let i = 0; i < MAP * MAP; i++) if (seen[i] && w.room[i]) room.add(w.room[i]);
    for (const r of w.rooms) if (r.b > from && !room.has(r.i)) { const b = w.buildings[r.b - 1]; if (PLANS[b.kind].dark && r.kind === 'room') { let open = false; for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) if (w.room[idx(x, z)] === r.i && !hits(w, idx(x, z))) open = true; if (!open) continue; } tally(bad, `ห้อง ${r.kind} ใน ${b.kind}`); }
    for (const o of w.objs.values()) { const d = OBJS[o.t]; if (!d.cont || o.id < FIRST || o.id > LAST) continue; all++; const [a, b] = footprint(d, o.r); let ok = false; for (let z = o.z - 1; z <= o.z + b && !ok; z++) for (let x = o.x - 1; x <= o.x + a; x++) if (inMap(x, z) && seen[idx(x, z)] && w.reachObj(o, x + .5, z + .5)) { ok = true; break; } if (!ok) { n++; const g = w.bld[idx(o.x, o.z)]; tally(bad, `ค้นไม่ถึง ${d.id} ใน ${g ? w.buildings[g - 1].kind : 'กลางแจ้ง'}`); } }
    for (const p of w.places) { const x = Math.floor(p.x), z = Math.floor(p.z); if (!inHills(x, z) || p.k === 'reservoir') continue; let ok = false; for (let b = z - 6; b <= z + 6; b++) for (let a = x - 6; a <= x + 6; a++) if (inMap(a, b) && seen[idx(a, b)]) ok = true; if (!ok) tally(bad, `ไปไม่ถึง ${p.n}`); }
    for (const v of w.vehs.slice(w.lands[2].v)) if (!seen[idx(Math.floor(v.x), Math.floor(v.z))]) tally(bad, `รถ ${VEHS[v.k].id} เข้าไม่ถึง`);
  }
  console.log(`ที่ค้นของ ${(all / SEEDS.length) | 0} จุดต่อ seed ค้นไม่ถึงรวม ${n}`); assert.equal(list(bad), '');
});

test('ถ้ำ: เข้าได้สองทาง ทะลุถึงกัน มืดทั้งวัน และมีน้ำสะอาด', () => {
  for (const s of SEEDS) {
    const w = W(s), seen = walk(w), b = mine(w).find(q => q.kind === 'cave')!; let floor = 0, got = 0, doors = 0; assert.ok(b.w >= 25 && b.d >= 20);
    for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) { const i = idx(x, z); if (hits(w, i)) continue; floor++; if (seen[i]) got++; if (x === b.x && w.kW[i] === E.opening) doors |= 1; if (x === b.x + b.w - 1 && w.kW[i + 1] === E.opening) doors |= 2; } assert.equal(doors, 3, 'ปากถ้ำไม่ครบสองทาง'); assert.equal(got, floor, `seed ${s} ในถ้ำเดินถึง ${got} จาก ${floor} ช่อง`); assert.ok(floor > 250);
    for (const k of ['cave', 'cavelet']) { const q = mine(w).find(c => c.kind === k)!; assert.ok(PLANS[k].dark); assert.ok(!w.lamps.some(l => l.b === q.i), 'ในถ้ำต้องไม่มีไฟเพดาน'); } assert.ok([...w.objs.values()].some(o => OBJS[o.t].id === 'spring' && w.bld[idx(o.x, o.z)] === b.i));
  }
});

/** ที่ที่รถต้องเข้าได้: ปั๊ม ลานโรงงาน เหมือง สนามบิน และกลางหมู่บ้าน */
const YARDS: [string, number, number][] = [['ปั๊ม', 778, 404], ['จุดพักรถ', 775, 430], ['โรงงานน้ำตาล', 715, 415], ['โรงงานไม้', 710, 480], ['ฟาร์มไก่', 700, 528], ['ศูนย์ขนส่ง', 720, 612], ['ลานรับซื้อข้าว', 783, 480], ['เตาอิฐ', 781, 521], ['ลานซากรถ', 781, 553], ['เหมือง', 880, 48], ['ลานปิกนิก', 744, 66], ['ทางวิ่ง', 900, 519], ['อาคารผู้โดยสาร', 860, 486], ['บ้านหนองปรือ', 590, 449], ['บ้านทุ่งใหม่', 602, 574]];
/** ช่องที่รถขับจากถนนใหญ่ไปถึง: กว้างสามเมตร ไม่มีของ อาคาร หรือรั้วคั่น */
const drive = (w: World): Uint8Array => {
  const ok = new Uint8Array(MAP * MAP), seen = new Uint8Array(MAP * MAP), Q: number[] = [], hard = (k: number, s: number): boolean => k !== E.none && k !== E.opening && !((k === E.gate || k === E.door) && (s & ES.open)), fit = (x: number, z: number): boolean => { for (let b = z - 1; b <= z + 1; b++) for (let a = x - 1; a <= x + 1; a++) { const i = idx(a, b); if (hits(w, i) || w.bld[i] || w.floor[i] === FL.water || (a >= x && hard(w.kW[i], w.sW[i])) || (b >= z && hard(w.kN[i], w.sN[i]))) return false; } return true; };
  for (let z = 1; z < 640; z++) for (let x = 513; x < MAP - 1; x++) if (inHills(x, z) && fit(x, z)) ok[idx(x, z)] = 1; for (const z of [86, 383, 500, 636]) for (let x = 757; x < 765; x++) { const i = idx(x, z); if (ok[i] && !seen[i]) { seen[i] = 1; Q.push(i); } }
  for (let q = 0; q < Q.length; q++) for (const d of [1, -1, MAP, -MAP]) { const i = Q[q] + d; if (ok[i] && !seen[i]) { seen[i] = 1; Q.push(i); } } return seen;
};
test('เขาหินและทุ่ง: รถไม่ติด ขับออกถนนใหญ่ได้ทุกคัน ทุ่งไม่มีที่ว่างเกิน 60 เมตร', () => {
  for (const s of SEEDS) {
    const w = W(s), way = drive(w); for (const v of w.vehs.slice(w.lands[2].v)) { let r = false; for (let b = Math.floor(v.z) - 2; b <= v.z + 2; b++) for (let a = Math.floor(v.x) - 2; a <= v.x + 2; a++) if (way[idx(a, b)]) r = true; assert.ok(r, `seed ${s} รถที่ ${v.x},${v.z} ขับออกไม่ได้`); }
    for (const [n, x, z] of YARDS) { let r = false; for (let b = z - 3; b <= z + 3; b++) for (let a = x - 3; a <= x + 3; a++) if (way[idx(a, b)]) r = true; assert.ok(r, `seed ${s} ขับรถเข้า${n}ไม่ได้`); }
    for (const v of w.vehs.slice(w.lands[2].v)) { const d = VEHS[v.k], q = Math.abs(v.a) > .8 && Math.abs(v.a) < 2.4, hx = q ? d.hl : d.hw, hz = q ? d.hw : d.hl; for (let z = Math.floor(v.z - hz); z < v.z + hz; z++) for (let x = Math.floor(v.x - hx); x < v.x + hx; x++) { const i = idx(x, z); assert.ok(!hits(w, i) && !w.bld[i] && w.floor[i] !== FL.water, `seed ${s} รถที่ ${v.x},${v.z} ทับของ`); } }
    const N = 510, D = new Uint16Array(N + 1); let best = 0, at = ''; for (let z = 380; z < 640; z++) { let old = 0; for (let x = 0; x < N; x++) { const i = idx(x + 512, z), t = D[x + 1]; D[x + 1] = w.at[i]?.length || w.bld[i] ? 0 : Math.min(D[x], t, old) + 1; old = t; if (D[x + 1] > best) { best = D[x + 1]; at = `${x + 512},${z}`; } } } console.log(`seed ${s} ที่ว่างกว้างสุด ${best} เมตร มุมขวาล่าง ${at}`); assert.ok(best < 60, `ที่ว่าง ${best} เมตรแถว ${at}`);
  }
});

test('เขาหินและทุ่ง: seed เดียวกันได้ผลเดียวกัน ผืนอื่นไม่ขยับ และสร้างเสร็จเร็ว', () => {
  const run = Hills.prototype.run; let ms = 1e9;
  const all = (w: World): string => JSON.stringify([[...w.objs.values()].filter(o => o.id >= FIRST && o.id <= LAST), mine(w), w.vehs.slice(w.lands[2].v), w.lamps.slice(w.lands[2].l), w.places, [...w.boards]]);
  try {
    Hills.prototype.run = function (this: Hills): void { const t = performance.now(); run.call(this); ms = Math.min(ms, performance.now() - t); }; for (const s of SEEDS.slice(0, 4)) assert.equal(all(generate(s)), all(W(s)));
    Hills.prototype.run = function (): void { /* ผืนว่าง */ };
    for (const s of SEEDS.slice(0, 4)) {
      const a = generate(s), b = W(s), n: Land = b, from = b.lands[2]; assert.deepEqual(a.buildings, b.buildings.slice(0, from.b)); assert.deepEqual(a.vehs, b.vehs.slice(0, from.v)); assert.deepEqual(a.lamps, b.lamps.slice(0, from.l));
      for (let z = 0; z < MAP; z++) for (let x = 0; x < MAP; x++) { if (inHills(x, z)) continue; const i = idx(x, z); if (a.floor[i] !== n.floor[i] || a.kN[i] !== n.kN[i] && !inHills(x, z - 1) || a.kW[i] !== n.kW[i] && !inHills(x - 1, z) || a.bld[i] !== n.bld[i] || (a.at[i]?.join() ?? '') !== (n.at[i]?.join() ?? '')) assert.fail(`seed ${s} ช่อง ${x},${z} นอกผืนเปลี่ยน`); }
      for (const o of a.objs.values()) if (!inHills(o.x, o.z)) assert.deepEqual(b.objs.get(o.id), o);
    }
  } finally { Hills.prototype.run = run; }
  console.log(`เวลาที่เพิ่ม ${ms.toFixed(0)} ms`); assert.ok(ms < 60, `ใช้เวลา ${ms.toFixed(0)} ms`);
});

test('ของในเขาหินและทุ่ง: ทุกตารางค้นของใช้ของที่มีจริง ทุกแปลนมีกลุ่มซอมบี้', () => {
  const ids = new Set(ITEMS.map(i => i.id)), kinds = new Set(OBJS.map(o => o.id)); for (const [k, l] of Object.entries(HILLS.loot!)) for (const [id] of l.t) assert.ok(ids.has(id), `${k}: ไม่มีของชื่อ ${id}`); for (const [c, id] of Object.entries(HILLS.legend!)) assert.ok(kinds.has(id), `${c}: ไม่มีวัตถุ ${id}`);
  for (const [k, p] of Object.entries(HILLS.plans!)) { assert.ok(HILLS.place![k], `แปลน ${k} ไม่มีกลุ่มซอมบี้`); assert.ok(!/[01]$/.test(k), k); assert.ok((p.names?.length ?? 0) <= (p.signs?.length ?? 0) || !p.names, `ป้าย ${k}`); } for (const k of Object.keys(HILLS.rank!)) assert.ok(HILLS.rank![k] >= 1 && HILLS.rank![k] <= 8);
});

test('ชื่อในทุกผืนไม่ทับกัน: วัตถุ แปลน ตัวอักษรในแปลน และตารางของ ไม่งั้นอาคารของผืนอื่นเปลี่ยนไปเงียบ ๆ', () => {
  const twice = (l: string[]): string[] => l.filter((k, i) => l.indexOf(k) !== i); assert.deepEqual(twice(OBJS.map(o => o.id)), [], 'วัตถุ'); assert.deepEqual(twice(ITEMS.map(i => i.id)), [], 'ของ');
  for (const k of ['plans', 'legend', 'loot', 'place', 'areas', 'rank'] as const) assert.deepEqual(twice(PACKS.flatMap(p => Object.keys(p[k] ?? {}))), [], k);
  for (const p of PACKS) { for (const k in p.plans) assert.equal(PLANS[k], p.plans[k], `แปลน ${k}`); for (const c in p.legend) { assert.equal(LEGEND[c], p.legend[c], `ตัวอักษร ${c}`); assert.ok(c.length === 1 && c > '~', `ตัวอักษร ${c} เป็นของแปลนเดิม`); } for (const k in p.loot) assert.equal(LOOT[k], p.loot[k], `ตาราง ${k}`); }
});

test('เขาหินและทุ่ง: ห้องที่สร้างตอนผืนยังปิดไม่มีรถค้างอยู่ข้างใน เปิดผืนแล้วรถไม่ซ้อนกัน', () => {
  const g = new Game('HILL', 77), all = g.w.vehs.length - g.w.lands[2].v, here = (q: Game): number => [...q.vehs.values()].filter(v => !VEHS[v.k].box && inHills(Math.floor(v.x), Math.floor(v.z))).length; /* ไม่นับจักรยานกับรถเข็นที่วางเพิ่มตามเมือง */ assert.equal(here(g), OPEN > 2 ? all : 0); assert.equal([...g.vehs.values()].filter(v => !VEHS[v.k].boat && !VEHS[v.k].box).length, g.w.lands[OPEN]?.v ?? g.w.vehs.length, 'ผืนที่เปิดแล้วรถต้องครบ');
  const d = JSON.parse(g.save()) as { lands: number; vehs: { x: number; z: number }[] }; d.lands = Math.min(OPEN, 2); d.vehs = d.vehs.filter(v => !inHills(Math.floor(v.x), Math.floor(v.z))); const q = new Game('HILL', 1, JSON.stringify(d)); assert.equal(q.seed, 77); assert.equal(here(q), OPEN > 2 ? all : 0); assert.equal(new Set([...q.vehs.values()].map(v => `${v.x},${v.z}`)).size, q.vehs.size, 'รถสองคันอยู่ที่เดียวกัน');
});
