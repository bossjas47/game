import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/shared/outer';
import { MAP, E, FL, shut } from '../src/shared/const';
import { idx, type World } from '../src/shared/world';
import { OBJS } from '../src/shared/defs';

/** เดินได้ถึงช่องไหนบ้างจากจุดเกิด ถ้าเปิด/ทุบประตูได้ทุกบาน (climb = ยอมปีนรั้วตาข่ายกับกำแพงบล็อก) เกาะนับจากกลางเกาะ เพราะไปถึงด้วยเรือ */
export function reach(w: World, climb = false): Uint8Array {
  const pass = (k: number): boolean => (climb && (k === E.mesh || k === E.blockwall)) || k === E.none || k === E.door || k === E.opening || k === E.gate || k === E.shutter || k === E.glass || k === E.lowfence;
  const seen = new Uint8Array(MAP * MAP), q = [w.spawn, ...w.places.filter(p => p.k.startsWith('isle'))].map(p => idx(Math.floor(p.x), Math.floor(p.z)));
  for (const i of q) seen[i] = 1;
  while (q.length) {
    const c = q.pop()!, x = c % MAP, z = (c / MAP) | 0;
    const go = (d: number, k: number): void => { if (!seen[d] && pass(k) && !w.block[d] && w.floor[d] !== FL.water) { seen[d] = 1; q.push(d); } };
    if (x > 0) go(c - 1, w.kW[c]);
    if (x < MAP - 1) go(c + 1, w.kW[c + 1]);
    if (z > 0) go(c - MAP, w.kN[c]);
    if (z < MAP - 1) go(c + MAP, w.kN[c + MAP]);
  }
  return seen;
}

test('แผนที่เหมือนเดิมทุกครั้งเมื่อใช้ seed เดียวกัน', () => {
  const a = generate(42), b = generate(42);
  assert.deepEqual(a.kN, b.kN); assert.deepEqual(a.sW, b.sW); assert.deepEqual(a.floor, b.floor);
  assert.deepEqual([...a.objs.values()], [...b.objs.values()]);
  assert.deepEqual(a.vehs, b.vehs); assert.deepEqual(a.spawn, b.spawn);
});

test('ทุกห้องเดินเข้าได้ และที่เก็บของทุกชิ้นเอื้อมถึง', () => {
  const need = ['clinic', 'police', 'school', 'market', 'office', 'mart', 'hardware', 'workshop', 'temple', 'gasshop', 'warehouse'];
  for (let seed = 1; seed <= 25; seed++) {
    const w = generate(seed), seen = reach(w), over = reach(w, true), bad: string[] = [];
    for (const r of w.rooms) {
      if (shut(r.cx | 0, r.cz | 0)) continue; // เขตที่ยังปิดเดินไปไม่ได้อยู่แล้ว ตรวจในบททดสอบของผืนนั้น
      let ok = false, open = 0;
      for (let i = 0; i < MAP * MAP && !ok; i++) if (w.room[i] === r.i) { if (seen[i]) ok = true; if (!w.block[i]) open++; }
      if (!open && w.buildings[r.b - 1].kind.startsWith('cave')) continue; // เนื้อหินทึบรอบถ้ำ
      if (!ok) bad.push(`${w.buildings[r.b - 1].kind}:${r.kind}(${r.n}) @${r.cx | 0},${r.cz | 0} f${w.buildings[r.b - 1].front}`);
    }
    for (const o of w.objs.values()) {
      const d = OBJS[o.t];
      if ((!d.cont && !d.tap && !d.sleep && !d.heat) || shut(o.x, o.z)) continue;
      let ok = false;
      for (let z = o.z - 1; z <= o.z + 4 && !ok; z++) for (let x = o.x - 1; x <= o.x + 4; x++) {
        if ((w.bld[idx(o.x, o.z)] ? seen : over)[idx(x, z)] && w.objDist(o, x + .5, z + .5) < 1.05 && w.reachObj(o, x + .5, z + .5)) { ok = true; break; }
      }
      if (!ok) bad.push(`obj ${d.id} in ${w.bld[idx(o.x, o.z)] ? w.buildings[w.bld[idx(o.x, o.z)] - 1].kind : 'outside'}`);
    }
    assert.deepEqual([...new Set(bad)], [], 'seed ' + seed);
    const kinds = new Set(w.buildings.map(b => b.kind));
    for (const k of need) assert.ok(kinds.has(k), `seed ${seed} ไม่มี ${k}`);
    assert.ok(w.quest.radio > 0, 'ไม่มีเครื่องส่งวิทยุ');
    assert.ok(w.vehs.length >= 8, 'รถน้อยไป ' + w.vehs.length);
    assert.ok(w.lands[0].b < 250);
  }
});
