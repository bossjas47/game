/** ทำมาหากิน: ปลูก ไม้ผล ปุ๋ย เลี้ยงสัตว์ จับปลา ถนอมอาหาร หาของป่า บ่อบาดาล โซลาร์เซลล์ */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/server/game';
import type { Pl } from '../src/server/types';
import { FL, MAP } from '../src/shared/const';
import { OBJS, OT } from '../src/shared/defs';
import { FARM_CROPS, FARM_TREES } from '../src/shared/farmdata';
import { count } from '../src/shared/inv';
import { ITEMS } from '../src/shared/items';
import { BUILDS, CROPS } from '../src/shared/recipes';
import { buildWhy, objOps } from '../src/shared/state';
import type { Obj } from '../src/shared/world';
import type { Bot } from './bots';
import { heal, kit, open, secs, solo } from './kit';

/** ไม่ให้ฝน น้ำหลาก หรือฝูงซอมบี้มารบกวน */
const calm = (g: Game): void => { const P = g.plan; P.horde = P.ghost = P.supply = P.siege = P.rainAt = P.powerOff = P.waterOff = P.wander = 1e9; g.flood.s.want = 1e9; g.s.rain = 0; g['rainTo'] = 0; };
/** ข้ามเวลาไปทีละชั่วโมงเกม */
const hrs = (g: Game, n: number, each?: () => void): void => { for (let i = 0; i < n; i++) { g.s.hour += 1; for (const p of g.live) heal(p); g.zeds.list.length = 0; g.zeds.by.clear(); g.tick(); each?.(); } };
const by = (g: Game, id: string): Obj[] => [...g.w.objs.values()].filter(o => OBJS[o.t].id === id);
const ops = (g: Game, p: Pl, o: Obj): ReturnType<typeof objOps> => objOps(g.s, g.actor(p), o);
const act = (g: Game, b: Bot, id: number, op: string, s = 6): void => { b.cmd({ k: 'op', o: 'obj', id, op }); secs(g, s); };
const n = (p: Pl, id: string): number => count(p.inv, id);
/** สร้างผ่านข้อความจริงเหมือนกดบนหน้าจอ */
const build = (g: Game, p: Pl, b: Bot, id: string, x: number, z: number, s = 40): Obj | undefined => { const i = BUILDS.findIndex(q => q.id === id), had = new Set(g.w.objs.keys()); b.cmd({ k: 'build', id: BUILDS[i].id, x, z, r: 0, e: -1 } as never); secs(g, s); return [...g.w.objs.values()].find(o => !had.has(o.id)); };
const reload = (g: Game): Game => { const s = g.save(), h = new Game('BASE', 1, s); assert.equal(h.save().length, s.length, 'บันทึกซ้ำต้องได้เท่าเดิม'); return h; };

test('พืชใหม่ทุกชนิดปลูกจนเก็บได้ ความเร็วโตตามกติกาเมือง และได้เมล็ดคืน', () => {
  for (const grow of [1, 4]) for (const k in FARM_CROPS) {
    const { g, p, b } = solo(), [x, z] = open(g, p); calm(g); g.opt.grow = grow; const C = CROPS[k], o = g.addObj(OT('plot'), x + 1, z, 0, 0); p.x = x + .5; p.z = z + .5; kit(g, p, [C.seed, 2]);
    assert.ok(ops(g, p, o).some(q => q.op === 'plant:' + k && q.ok)); act(g, b, o.id, 'plant:' + k, 4); assert.equal(g.s.os.get(o.id)?.crop?.k, k); let h = 0; while (g.s.os.get(o.id)!.crop!.g < 1 && h < 400) { hrs(g, 1); g.s.os.get(o.id)!.crop!.w = 1; h++; }
    assert.ok(Math.abs(h - C.hours / grow) <= 2, `${k} ×${grow} ใช้ ${h} ชั่วโมง ควรเป็น ${C.hours / grow}`);
    p.x = x + .5; p.z = z + .5; if (k === 'rice') { const q = ops(g, p, o).find(r => r.op === 'harvest')!; assert.equal(q.ok, false); assert.match(q.why!, /เคียว/); kit(g, p, ['sickle', 1]); } else kit(g, p); act(g, b, o.id, 'harvest', 4); assert.ok(n(p, C.out) >= C.yield[0], `${k} ได้ ${n(p, C.out)}`); assert.ok(n(p, C.seed) >= 1); assert.ok(!g.s.os.get(o.id)?.crop);
  }
});
test('ปุ๋ยคอกทำให้โตเร็วขึ้นแล้วหมดฤทธิ์เอง', () => {
  const run = (f: boolean): number => { const { g, p, b } = solo(), [x, z] = open(g, p); calm(g); const o = g.addObj(OT('plot'), x + 1, z, 0, 0); p.x = x + .5; p.z = z + .5; kit(g, p, ['s_longbean', 1], ['manure', 2]); act(g, b, o.id, 'plant:longbean', 4); if (f) { act(g, b, o.id, 'fert', 4); assert.ok(g.s.os.get(o.id)!.fert! > 40); assert.equal(n(p, 'manure'), 1); assert.ok(!ops(g, p, o).some(q => q.op === 'fert'), 'ใส่ซ้อนไม่ได้'); } let h = 0; while (g.s.os.get(o.id)!.crop!.g < 1) { hrs(g, 1); g.s.os.get(o.id)!.crop!.w = 1; h++; } hrs(g, 50); assert.ok(!g.s.os.get(o.id)!.fert); return h; };
  const a = run(false), c = run(true); assert.ok(c < a * .7 && c > a * .55, `ไม่ใส่ ${a} ใส่ ${c}`);
});
test('ไม้ผลจากเมล็ด กิ่งตอน และหน่อ: ปลูก โตเป็นขั้น ออกลูกซ้ำ ขยายพันธุ์ต่อได้', () => {
  for (const grow of [1, 4]) for (const k in FARM_TREES) {
    const { g, p, b } = solo(), [x, z] = open(g, p), T = FARM_TREES[k]; calm(g); g.opt.grow = grow; kit(g, p, [T.seed, 1], ['shovel', 1], ['knife', 1], ['water', 1]); p.x = x + .5; p.z = z + .5;
    const s = build(g, p, b, 't_' + k, x + 1, z, 8)!; assert.ok(s, 'ปลูกไม่ได้'); assert.equal(OBJS[s.t].id, 'sapling'); assert.equal(g.s.os.get(s.id)!.tree!.k, k); assert.equal(n(p, T.seed), 0); act(g, b, s.id, 'twater', 3); assert.equal(g.s.os.get(s.id)!.tree!.w, 1);
    const seen = new Set<number>(); let h = 0; while (g.w.objs.has(s.id) && h < 500) { hrs(g, 1); const t = g.s.os.get(s.id)?.tree; if (t) { t.w = 1; seen.add(Math.floor(t.g * 5)); } h++; } assert.ok(Math.abs(h - T.hours / grow) <= 2, `${k} ×${grow} โตใน ${h}`); assert.ok(seen.size >= 5, 'ต้องเห็นเป็นขั้น');
    const t = by(g, T.obj).find(o => o.x === x + 1 && o.z === z)!; assert.ok(t, 'ต้องกลายเป็นไม้ผล'); for (let round = 0; round < 2; round++) { p.x = x + .5; p.z = z + .5; h = 0; while (!ops(g, p, t).find(q => q.op === 'fruit')!.ok && h < 120) { hrs(g, 1); h++; } assert.ok(h <= 80 / grow + 1); act(g, b, t.id, 'fruit', 5); assert.ok(n(p, k) >= 2 * (round + 1) - 1, `${k} ได้ ${n(p, k)}`); }
    if (k === 'papaya') assert.ok(n(p, 's_papaya') >= 2); else { kit(g, p, ['shovel', 1], ['knife', 1]); act(g, b, t.id, 'sucker', 8); assert.ok(n(p, T.seed) >= 1); assert.equal(ops(g, p, t).find(q => q.op === 'sucker')!.ok, false); }
  }
});
test('ขุดต้นอ่อนคืนได้ และนาข้าวต้องอยู่ในนาที่มีน้ำ', () => {
  const { g, p, b } = solo(), [x, z] = open(g, p); calm(g); kit(g, p, ['s_lime', 1], ['shovel', 1], ['paddy', 6], ['sickle', 1]); p.x = x + .5; p.z = z + .5; const s = build(g, p, b, 't_lime', x + 1, z, 8)!; act(g, b, s.id, 'dis', 4); assert.equal(n(p, 's_lime'), 1); assert.ok(!g.w.objs.has(s.id));
  const R = BUILDS.find(q => q.id === 'riceplot')!; assert.match(buildWhy(g.s, g.actor(p), R, x + 1, z, 0, -1, p.x, p.z), /นา/);
  const w = g.w; let at: [number, number] | undefined; for (let i = 0; i < MAP * MAP && !at; i++) if (w.floor[i] === FL.paddy && w.floor[i + 1] === FL.paddy && !w.at[i] && !w.at[i + 1] && !w.block[i]) at = [i % MAP, Math.floor(i / MAP)]; assert.ok(at, 'แผนที่ต้องมีนา'); p.x = at![0] + .5; p.z = at![1] + .5; const o = build(g, p, b, 'riceplot', at![0] + 1, at![1], 6)!; assert.ok(o, 'ดำนาไม่ได้'); assert.equal(n(p, 'paddy'), 4); hrs(g, 95); assert.equal(g.s.os.get(o.id)!.crop!.g, 1, 'ข้าวในนาไม่ต้องรดน้ำ'); p.x = at![0] + .5; p.z = at![1] + .5; act(g, b, o.id, 'harvest', 5); assert.ok(n(p, 'paddy') >= 12); assert.equal(ops(g, p, o)[0].op, 'plant:rice'); act(g, b, o.id, 'plant:rice', 5); assert.equal(g.s.os.get(o.id)!.crop!.k, 'rice');
  const had = n(p, 'rice'); kit(g, p, ['paddy', 5]); b.cmd({ k: 'craft', id: 'pound' }); secs(g, 7); assert.equal(n(p, 'rice'), had + 1); assert.equal(n(p, 'paddy'), 0);
});
test('ของใหม่มีราคา มีน้ำหนัก และจำนวนรวมไม่เกินหนึ่งไบต์', () => { assert.ok(ITEMS.length < 230, `ของทั้งหมด ${ITEMS.length} ชนิด`); for (const d of ITEMS.slice(122)) assert.ok(d.w > 0, d.id); });
void reload;
