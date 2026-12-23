/** ทำมาหากิน: ปลูก ไม้ผล ปุ๋ย เลี้ยงสัตว์ จับปลา ถนอมอาหาร หาของป่า บ่อบาดาล โซลาร์เซลล์ */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Game } from '../src/server/game';
import type { Pl } from '../src/server/types';
import { FL, MAP } from '../src/shared/const';
import { OBJS, OT } from '../src/shared/defs';
import { BREW, DRY, FARM_CROPS, FARM_RECIPES, FARM_TREES, WILDS } from '../src/shared/farmdata';
import { shoreOf } from '../src/shared/farm';
import { count } from '../src/shared/inv';
import { ITEMS, T, def } from '../src/shared/items';
import { BUILDS, CROPS, PROFS, RECIPES } from '../src/shared/recipes';
import { buildWhy, objOps, powered } from '../src/shared/state';
import type { Obj } from '../src/shared/world';
import type { Bot } from './bots';
import { heal, join, kit, open, secs, solo } from './kit';

/** ไม่ให้ฝน น้ำหลาก หรือฝูงซอมบี้มารบกวน */
const calm = (g: Game): void => { const P = g.plan; P.horde = P.ghost = P.supply = P.siege = P.rainAt = P.powerOff = P.waterOff = P.wander = 1e9; g.flood.s.want = 1e9; g.s.rain = 0; g['rainTo'] = 0; };
/** ข้ามเวลาไปทีละชั่วโมงเกม */
const hrs = (g: Game, n: number, each?: () => void): void => { for (let i = 0; i < n; i++) { g.s.hour += 1; for (const p of g.live) heal(p); g.zeds.list.length = 0; g.zeds.by.clear(); g.tick(); each?.(); } };
const FARMER = PROFS.findIndex(q => q.id === 'farmer');
const by = (g: Game, id: string): Obj[] => [...g.w.objs.values()].filter(o => OBJS[o.t].id === id);
const ops = (g: Game, p: Pl, o: Obj): ReturnType<typeof objOps> => objOps(g.s, g.actor(p), o);
const act = (g: Game, b: Bot, id: number, op: string, s = 6): void => { b.cmd({ k: 'op', o: 'obj', id, op }); secs(g, s); };
const n = (p: Pl, id: string): number => count(p.inv, id);
/** สร้างผ่านข้อความจริงเหมือนกดบนหน้าจอ */
const build = (g: Game, p: Pl, b: Bot, id: string, x: number, z: number, s = 40): Obj | undefined => { const i = BUILDS.findIndex(q => q.id === id), had = new Set(g.w.objs.keys()); b.cmd({ k: 'build', id: BUILDS[i].id, x, z, r: 0, e: -1 } as never); secs(g, s); return [...g.w.objs.values()].find(o => !had.has(o.id) && OBJS[o.t].id === BUILDS[i].out); };
const rnd = (): number => Math.random() * 2 - 1;
/** บันทึก โหลด แล้วบันทึกซ้ำ ของที่เลี้ยงและปลูกไว้ต้องเหมือนเดิมทุกอย่าง */
const reload = (g: Game): Game => { const s = g.save(), h = new Game('BASE', 1, s), A = JSON.parse(s), Z = JSON.parse(h.save()); for (const k of ['os', 'added', 'conts', 'beasts', 'items']) assert.deepEqual(Z[k], A[k], k); return h; };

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
test('ของใหม่มีราคา มีน้ำหนัก และจำนวนรวมไม่เกินหนึ่งไบต์', () => { assert.ok(ITEMS.length < 230, `ของทั้งหมด ${ITEMS.length} ชนิด`); for (const d of ITEMS.slice(122)) assert.ok(d.w > 0 || d.id === 'baht', d.id); });

const HEN = 2, ROOSTER = 3, DUCK = 4, BUFFALO = 5;
const beastOp = (g: Game, b: Bot, id: number, op: string, s = 3): void => { b.cmd({ k: 'op', o: 'beast', id, op }); secs(g, s); };
const use = (g: Game, p: Pl, b: Bot, id: string, s = 2): void => { b.cmd({ k: 'use', u: p.inv.find(i => i.t === T(id))!.u }); secs(g, s); };
/** ที่โล่ง ไม่มีสัตว์อื่น */
const yard = (R = 7): { g: Game; p: Pl; b: Bot; x: number; z: number } => { const { g, p, b } = solo(), [x, z] = open(g, p, R); calm(g); g.beasts.list.length = 0; g.beasts.by.clear(); p.x = x + .5; p.z = z + .5; return { g, p, b, x, z }; };
const coopAt = (g: Game, x: number, z: number, f = 0): Obj => { const o = g.addObj(OT('coop'), x, z, 0, 0); g.setOs(o.id, { coop: { n: 0, f, e: 0, m: 0 } }); return o; };

test('จับไก่ได้เป็นตัวเป็น ๆ ปล่อยใกล้เล้าแล้วอยู่ประจำ ให้อาหารแล้วไข่ดกกว่า', () => {
  const lay = (feed: boolean): number => {
    const { g, p, b, x, z } = yard(); kit(g, p, ['hammer', 1], ['bamboo', 6], ['plank', 3], ['nails', 8]); const o = build(g, p, b, 'coop', x + 2, z, 20)!; assert.ok(o, 'สร้างเล้าไม่ได้'); assert.deepEqual(g.s.os.get(o.id)!.coop, { n: 0, f: 0, e: 0, m: 0 });
    let h = g.beasts.add(HEN, p.x + .8, p.z)!; h.coop = undefined; g.s.os.get(o.id)!.coop!.n = 0; for (let t = 0; t < 40 && !n(p, 'l_hen'); t++) { h.x = p.x + .8; h.z = p.z; h.sp = 0; h.wx = h.x; h.wz = h.z; beastOp(g, b, h.id, h.coop ? 'lift' : 'catch', 1.2); } assert.equal(n(p, 'l_hen'), 1); assert.equal(n(p, 'chicken'), 0, 'ต้องไม่กลายเป็นเนื้อทันที'); assert.equal(g.beasts.list.length, 0); assert.equal(g.s.os.get(o.id)!.coop!.n, 0);
    use(g, p, b, 'l_hen'); assert.equal(n(p, 'l_hen'), 0); h = g.beasts.list[0]; assert.equal(h.k, HEN); assert.equal(h.coop, o.id); assert.equal(g.s.os.get(o.id)!.coop!.n, 1);
    if (feed) { kit(g, p, ['corn', 4]); act(g, b, o.id, 'feedc', 3); assert.ok(g.s.os.get(o.id)!.coop!.f >= 16); } const [cx, cz] = g.w.objCenter(o); let far = 0, slept = false; for (let i = 0; i < 60; i++) { hrs(g, 1); secs(g, 3); const q = g.beasts.list[0]; if (Math.hypot(q.x - cx, q.z - cz) > 7.4) far++; slept ||= q.st === 3 || g.isNight; if (feed && g.s.os.get(o.id)!.coop!.f <= 1) g.s.os.get(o.id)!.coop!.f = 10; } assert.ok(far <= 6, `อยู่ไกลเล้า ${far} ครั้งจาก 60`); assert.ok(slept);
    // เข้าไปใกล้ก็ไม่หนี อุ้มได้ทันที
    const e = Math.floor(g.s.os.get(o.id)!.coop!.e); if (e) { p.x = o.x - .4; p.z = o.z + 1; kit(g, p); act(g, b, o.id, 'eggs', 3); assert.equal(n(p, 'egg'), e); } const q = g.beasts.list[0]; p.x = q.x + .5; p.z = q.z; beastOp(g, b, q.id, 'lift', 1.5); assert.equal(n(p, 'l_hen'), 1, 'อุ้มไก่ในเล้าต้องได้ทุกครั้ง'); return e;
  }; const a = lay(false), c = lay(true); assert.ok(a >= 1 && c >= a * 2, `ไม่ให้อาหาร ${a} ฟอง ให้อาหาร ${c} ฟอง`);
});
test('เชือดไก่เป็นได้เนื้อ ต้องมีมีด', () => { const { g, p, b } = yard(); kit(g, p, ['l_hen', 1], ['l_duck', 1]); b.cmd({ k: 'craft', id: 'cut_hen' }); secs(g, 5); assert.equal(n(p, 'chicken'), 0); p.inv.push(g.item('knife')); b.cmd({ k: 'craft', id: 'cut_hen' }); secs(g, 5); b.cmd({ k: 'craft', id: 'cut_duck' }); secs(g, 5); assert.equal(n(p, 'chicken'), 1); assert.equal(n(p, 'duckm'), 1); assert.equal(n(p, 'l_hen'), 0); });
test('ไก่ตัวผู้กับแม่ไก่ที่อิ่มมีลูก ลูกโตขึ้น เล้าไม่เกินแปดตัว และทั้งเมืองไม่ล้น', () => {
  for (const grow of [1, 4]) {
    const { g, x, z } = yard(); g.opt.grow = grow; const o = coopAt(g, x + 2, z, 24); g.beasts.add(HEN, x + 1, z); g.beasts.add(HEN, x + 1, z + 1); g.beasts.add(ROOSTER, x + 1, z + 2); let first = 0, h = 0, max = 0, grown = 0; for (; h < 24 * 30 / grow; h++) { hrs(g, 1); g.s.os.get(o.id)!.coop!.f = 20; const l = g.beasts.list.filter(q => q.coop === o.id && !q.dead); max = Math.max(max, l.length); if (!first && l.some(q => q.young)) { first = h; assert.ok(l.find(q => q.young)!.v & 8); } grown = l.filter(q => !q.young).length; }
    assert.ok(first > 0, 'ไม่มีลูกไก่เลย'); assert.equal(max, 8); assert.equal(grown, 8, 'ลูกต้องโตหมด'); assert.ok(g.beasts.list.filter(q => q.coop).every(q => !(q.v & 8) && q.v & 4)); assert.ok(g.s.os.get(o.id)!.coop!.e <= 24 && g.s.os.get(o.id)!.coop!.m <= 8);
  }
  const { g, x, z } = yard(8), k = [coopAt(g, x + 2, z), coopAt(g, x - 4, z)]; for (let i = 0; i < 20; i++) g.beasts.add(i % 5 ? HEN : DUCK, x + rnd() * 2, z + rnd() * 2); hrs(g, 2); assert.deepEqual(k.map(o => g.s.os.get(o.id)!.coop!.n), [8, 8]); for (let i = 0; i < 200; i++) g.beasts.add(1, 20, 20); assert.equal(g.beasts.list.length, 120); hrs(g, 60); assert.ok(g.beasts.list.length <= 120);
});
test('ซอมบี้กัดไก่ในเล้าได้ และบอกคนที่อยู่ใกล้', () => { const { g, b, x, z } = yard(), o = coopAt(g, x + 2, z); const h = g.beasts.add(HEN, x + 1, z)!; hrs(g, 1); assert.equal(h.coop, o.id); b.msgs.length = 0; g.beasts.hurt(h, 99, null); secs(g, 1); assert.equal(g.s.os.get(o.id)!.coop!.n, 0); assert.ok(b.msgs.some(m => m.k === 'msg' && /ในเล้า/.test(m.m))); });
test('ควายป้อนสามครั้งแล้วเชื่อง เดินตาม แบกของ ไม่พุ่งชนอีก บันทึกแล้วของยังอยู่ครบ', () => {
  const { g, p, b, x, z } = yard(8), o = g.beasts.add(BUFFALO, x + 1.8, z + .5)!; kit(g, p, ['paddy', 10], ['rope', 1], ['plank', 5]); const near = (): void => { p.x = o.x - 1.4; p.z = o.z; };
  near(); beastOp(g, b, o.id, 'feed', 3); near(); beastOp(g, b, o.id, 'feed', 3); assert.equal(o.fedN, 1, 'ป้อนติด ๆ กันไม่นับ'); hrs(g, 7); near(); beastOp(g, b, o.id, 'feed', 3); assert.ok(!(o.v & 4)); hrs(g, 7); near(); beastOp(g, b, o.id, 'feed', 3); assert.ok(o.v & 4, 'ต้องเชื่องแล้ว');
  g.beasts.noise(o.x + 3, o.z, 60); assert.ok(o.ch <= 0, 'ควายเชื่องต้องไม่ตื่น'); near(); beastOp(g, b, o.id, 'lead', 1); assert.equal(o.lead, p.id); for (let i = 0; i < 60; i++) { p.x = Math.min(x + 6.5, p.x + .1); secs(g, .1); } secs(g, 4); assert.ok(Math.hypot(o.x - p.x, o.z - p.z) < 3.2, `ห่าง ${Math.hypot(o.x - p.x, o.z - p.z).toFixed(1)}`);
  beastOp(g, b, o.id, 'tie', .5); assert.ok(!o.lead); near(); beastOp(g, b, o.id, 'pack', .5); assert.equal(p.cont, 'b' + o.id); b.cmd({ k: 'put', u: p.inv.find(i => i.t === T('plank'))!.u, n: 5 }); secs(g, .5); assert.equal(n(p, 'plank'), 0); assert.equal(count(g.conts.get('b' + o.id)!, 'plank'), 5);
  const h = reload(g), q = h.beasts.by.get(o.id)!; assert.ok(q.v & 4); assert.equal(count(h.conts.get('b' + o.id)!, 'plank'), 5); assert.ok(q.cd > 1e8); hrs(g, 24 * 12); assert.ok(o.x && Math.hypot(o.x - o.hx, o.z - o.hz) < 6); const dung = [...g.items.values()].filter(i => i.t === T('manure')).length; assert.ok(dung >= 1 && dung <= 5, `ปุ๋ย ${dung} กอง`);
  g.beasts.hurt(o, 999, null); secs(g, .2); assert.ok(!g.conts.has('b' + o.id)); assert.ok([...g.items.values()].some(i => i.t === T('plank')), 'ของในตะกร้าต้องหล่นลงพื้น');
});

/** ยืนริมน้ำแบบที่ต้องการ คืนช่องน้ำข้างตัว */
const shore = (g: Game, p: Pl, k: string): [number, number] => {
  const w = g.w; for (let t = 0; t < 400000; t++) { const x = 6 + Math.floor(Math.random() * (MAP - 12)), z = 6 + Math.floor(Math.random() * (MAP - 12)), i = z * MAP + x, wet = k === 'paddy' ? FL.paddy : FL.water; if (w.floor[i] !== wet || w.at[i] || w.floor[i - 1] === FL.water || w.block[i - 1] || w.bld[i - 1] || w.kW[i] || (k !== 'paddy' && w.floor[i - 1] === FL.paddy)) continue; if (shoreOf(w, x - .5, z + .5) !== k) continue; p.x = x - .5; p.z = z + .5; return [x, z]; } throw new Error('หาริมน้ำไม่เจอ ' + k);
};
const water = (g: Game, b: Bot, op: string, s = 15): void => { b.cmd({ k: 'op', o: 'water', id: 0, op }); secs(g, s); };
test('ตกปลาได้หลายชนิดตามที่และเวลา เหยื่อช่วยให้ติดบ่อยขึ้น งมปูในนาไม่ต้องใช้คันเบ็ด', () => {
  const { g, p, b } = solo(FARMER); calm(g); const NEW = ['fish', 'catfish', 'snakehead', 'prawn', 'crab'], seen: Record<string, Set<string>> = {}; let bare = 0, bait = 0;
  for (const k of ['river', 'canal', 'paddy']) for (const h of [10, 22]) { g.s.hour = 24 + h; g['hourN'] = g.s.hour; const [x, z] = shore(g, p, k), ax = x - .5, az = z + .5, S = (seen[k + h] = new Set<string>()); for (let i = 0; i < 26; i++) { heal(p); p.x = ax; p.z = az; g.s.hour = 24 + h; g['hourN'] = g.s.hour; const w = i & 1; kit(g, p, ['rod', 1], ...(w ? [['worm', 1] as [string, number]] : [])); water(g, b, 'fish', 10.5); const got = NEW.filter(q => n(p, q)); got.forEach(q => S.add(q)); if (got.length) { if (w) bait++; else bare++; } if (w) assert.equal(n(p, 'worm'), 0, 'เหยื่อต้องถูกใช้'); } }
  assert.ok(seen.river22.has('prawn') || seen.river10.has('prawn')); assert.ok(!seen.river10.has('crab') && !seen.canal22.has('crab')); assert.ok(new Set(Object.values(seen).flatMap(q => [...q])).size >= 4); assert.ok(bait > bare, `ไม่มีเหยื่อ ${bare} มีเหยื่อ ${bait} จาก 78`);
  const [x, z] = shore(g, p, 'paddy'); kit(g, p, ['shovel', 1]); for (let i = 0; i < 14; i++) { p.x = x - .5; p.z = z + .5; heal(p); water(g, b, 'crabs', 6); } assert.ok(n(p, 'crab') >= 2); for (let i = 0; i < 8; i++) water(g, b, 'worm', 4); assert.ok(n(p, 'worm') >= 3); console.log(JSON.stringify(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, [...v]]))), bare, bait);
});
test('ลอบวางได้เฉพาะในน้ำ ดักเองข้ามคืน เต็มแล้วหยุด เก็บคืนได้', () => {
  const { g, p, b } = solo(); calm(g); const [x, z] = shore(g, p, 'canal'); kit(g, p, ['bamboo', 4], ['rope', 1], ['knife', 1], ['worm', 4]); const B = BUILDS.find(q => q.id === 'fishtrap')!; assert.match(buildWhy(g.s, g.actor(p), B, x - 1, z, 0, -1, p.x, p.z), /น้ำ/); const o = build(g, p, b, 'fishtrap', x, z, 12)!; assert.ok(o, 'วางลอบไม่ได้'); const at: [number, number] = [x - .5, z + .5], T0 = (): { c: string[]; b: number } => g.s.os.get(o.id)!.trap!; for (let i = 0; i < 4; i++) act(g, b, o.id, 'trapbait', 2); assert.equal(T0().b, 4);
  let h = 0; while (T0().c.length < 5 && h < 200) { hrs(g, 1); h++; } assert.ok(h > 6 && h < 120, `เต็มใน ${h} ชั่วโมง`); hrs(g, 60); assert.equal(T0().c.length, 5, 'ต้องไม่เกินห้าตัว'); const r = reload(g); assert.equal(r.s.os.get(o.id)!.trap!.c.length, 5); [p.x, p.z] = at; kit(g, p); act(g, b, o.id, 'trapget', 3); assert.equal(['fish', 'catfish', 'snakehead', 'prawn', 'crab'].reduce((a, q) => a + n(p, q), 0), 5); assert.equal(T0().c.length, 0); act(g, b, o.id, 'dis', 3); assert.ok(!g.w.objs.has(o.id)); assert.equal(n(p, 'rope'), 1);
});

test('ราวตาก: แดดแห้งในหนึ่งวัน ในร่มช้ากว่า ฝนตกแล้วเสียถ้าไม่เก็บ', () => {
  const { g, p, b, x, z } = yard(); kit(g, p, ['bamboo', 5], ['rope', 1], ['knife', 1], ['salt', 1], ['fish', 4], ['banana', 7]); const o = build(g, p, b, 'dryrack', x + 1, z, 12)!; assert.ok(o); const S = (): { k: string; n: number; h: number; w: number } | undefined => g.s.os.get(o.id)?.rack, near = (): void => { p.x = o.x + 1; p.z = o.z + 1.5; };
  g.s.hour = 24 + 6.9; g['hourN'] = 31; near(); act(g, b, o.id, 'hang:driedfish', 4); assert.deepEqual([S()!.k, S()!.n], ['driedfish', 4]); assert.equal(n(p, 'fish'), 0); assert.equal(n(p, 'salt'), 7, 'ใช้เกลือหนึ่งหยิบ'); hrs(g, 10); assert.ok(S()!.h >= 8); const r = reload(g); assert.deepEqual(r.s.os.get(o.id)!.rack, S()); near(); act(g, b, o.id, 'unhang', 3); assert.equal(n(p, 'driedfish'), 4); assert.ok(!S());
  // เก็บก่อนแห้งได้ของสดคืน
  near(); act(g, b, o.id, 'hang:driedbanana', 4); assert.equal(S()!.n, 5); act(g, b, o.id, 'unhang', 3); assert.equal(n(p, 'banana'), 7); near(); act(g, b, o.id, 'hang:driedbanana', 4); g.s.rain = .8; g['rainTo'] = .8; g.plan.rainAt = 1e9; b.msgs.length = 0; hrs(g, 2); assert.ok(S(), 'เพิ่งเปียก ยังไม่เสีย'); assert.ok(b.msgs.some(m => m.k === 'msg' && /ฝนตกใส่ราว/.test(m.m))); hrs(g, 3); assert.ok(!S(), 'ตากฝนนานต้องเสีย');
  // ใต้หลังคาไม่โดนฝน แต่แห้งช้า
  const w = g.w, i = o.z * MAP + o.x; w.bld[i] = 1; g.setOs(o.id, { rack: { k: 'jerky', n: 2, h: 0, w: 0, f: ['pork', 'pork'] } }); g.s.hour = 72 + 8; g['hourN'] = 80; hrs(g, 5); assert.equal(S()!.h, 0, 'ฝนตกไม่มีแดด'); assert.equal(S()!.w, 0); g.s.rain = 0; g['rainTo'] = 0; hrs(g, 4); assert.ok(S()!.h > 0 && S()!.h <= 2.5, `ในร่มได้ ${S()!.h}`); w.bld[i] = 0; assert.ok(def(T('driedfish')).spoil! > 10 * def(T('fish')).spoil!);
});
test('ไหหมัก: ปลาร้า ผักดอง ไข่เค็ม ครบเวลาจึงตักได้', () => {
  for (const [k, give, out, grow] of [['plara', [['fish', 2], ['catfish', 1], ['salt', 1], ['rice', 1]], 6, 1], ['pickle', [['morning', 3], ['salt', 1]], 3, 1], ['saltegg', [['egg', 5], ['salt', 1]], 5, 4]] as [string, [string, number][], number, number][]) {
    const { g, p, b, x, z } = yard(); g.opt.grow = grow; const o = g.addObj(OT('crock'), x + 1, z, 0, 0); kit(g, p, ...give); assert.ok(ops(g, p, o).find(q => q.op === 'brew:' + k)!.ok); act(g, b, o.id, 'brew:' + k, 4); assert.equal(g.s.os.get(o.id)!.crock!.k, k); assert.equal(ops(g, p, o)[0].op, 'look'); let h = 0; while (ops(g, p, o)[0].op === 'look' && h < 200) { hrs(g, 1); h++; } assert.ok(Math.abs(h - BREW[k].hours / grow) <= 1, `${k} ${h}`); p.x = x + .5; p.z = z + .5; act(g, b, o.id, 'unbrew', 3); assert.equal(n(p, k), out); assert.ok(!g.s.os.get(o.id)!.crock);
  }
});
test('ของป่า: มีจำนวนจำกัด ขึ้นถูกที่ เก็บได้ แล้วเกิดใหม่ ไม่สะสมใน 30 วัน', () => {
  const { g, p, b } = solo(); calm(g); let max = 0; const add0 = g.added.size, W = Object.keys(WILDS), all = (): Obj[] => W.flatMap(k => by(g, k)); hrs(g, 1); assert.ok(all().length >= 10, `เริ่มมี ${all().length}`);
  for (let d = 0; d < 30; d++) { g.s.rain = d % 6 === 2 ? .5 : 0; g['rainTo'] = g.s.rain; for (let h = 0; h < 24; h++) { hrs(g, 1); g.plan.rainAt = 1e9; } for (const k of W) assert.ok(by(g, k).length <= WILDS[k].max, `${k} ${by(g, k).length}`); max = Math.max(max, all().length); } assert.ok(max <= 46); assert.ok(g.added.size - add0 <= 60, `ของเพิ่ม ${g.added.size - add0}`); assert.ok(g.s.os.size < 400);
  for (const o of all()) { const i = o.z * MAP + o.x, f = g.w.floor[i]; assert.ok((f === FL.grass || f === FL.dirt) && !g.w.bld[i] && !g.w.block[i]); } for (const o of by(g, 'greens')) assert.ok(shoreOf(g.w, o.x + .5, o.z + .5));
  kit(g, p, ['knife', 1], ['stick', 1]); for (const k of W) { const o = by(g, k)[0]; assert.ok(o, k); const c = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].map(([a, c]) => [o.x + a + .5, o.z + c + .5]).find(([a, c]) => !g.w.block[Math.floor(c) * MAP + Math.floor(a)] && g.w.reachObj(o, a, c))!; p.x = c[0]; p.z = c[1]; heal(p); act(g, b, o.id, 'wild', 5); assert.ok(n(p, WILDS[k].out) >= 1, k); assert.ok(!g.w.objs.has(o.id)); } const r = reload(g); assert.equal([...r.s.os.values()].filter(q => q.wild).length, [...g.s.os.values()].filter(q => q.wild).length);
});

test('กับข้าวทุกอย่างทำได้จริงจากของที่บอก และบางอย่างมีผลต่อไปอีก', () => {
  const { g, p, b, x, z } = yard(), fire = g.addObj(OT('campfire'), x + 1, z, 0, 0); let made = 0;
  for (const r of FARM_RECIPES) { g.setOs(fire.id, { fire: 9 }); heal(p); kit(g, p, ...r.need, ['knife', 1], ['pot', 1], ['pan', 1], ...(r.water ? [['water', 1] as [string, number]] : [])); const had = n(p, r.out) - 0; for (const i of p.inv) if (def(i.t).uses && i.t !== T('water')) i.c = def(i.t).uses; b.cmd({ k: 'craft', id: r.id }); secs(g, r.time + 1); assert.equal(n(p, r.out), had + r.n, `${r.id} ทำไม่ได้`); made++; } assert.equal(made, FARM_RECIPES.length); console.log(`ทำได้ ${made} สูตร`);
  const eat = (id: string): void => { kit(g, p, [id, 1]); use(g, p, b, id, 4); assert.equal(n(p, id), 0, id); }; heal(p); eat('krapao'); assert.ok(p.buff.energy > g.hour + .5); p.s.co = 40; eat('khaotom'); assert.ok(p.s.co < 32, `หวัดเหลือ ${p.s.co}`);
  const hunger = (): number => { p.s.hu = 90; const h0 = g.s.hour; for (let i = 0; i < 4; i++) { g.s.hour += 1; g.tick(); } void h0; for (let i = 0; i < 20; i++) g.tick(); return 90 - p.s.hu; }; p.buff.full = 0; heal(p); const a = hunger(); eat('namphrik'); assert.ok(p.buff.full > g.hour + 9); const c = hunger(); assert.ok(c < a, `ปกติหิว ${a.toFixed(2)} อิ่มทน ${c.toFixed(2)}`);
});
test('บ่อบาดาล: ขุดนาน ใช้ของครบ น้ำซึมขึ้นเอง ดื่มได้เลย', () => {
  const { g, p, b, x, z } = yard(); kit(g, p, ['shovel', 1], ['stone', 14], ['rope', 2], ['plank', 4], ['water', 1]); p.inv.find(i => i.t === T('water'))!.c = 0; const W = BUILDS.find(q => q.id === 'well')!; assert.equal(buildWhy(g.s, g.actor(p), W, x + 1, z, 0, -1, p.x, p.z), ''); b.cmd({ k: 'build', id: 'well', x: x + 1, z, r: 0, e: -1 }); secs(g, 20); const dug = (): Obj[] => by(g, 'well').filter(o => o.id >= 100000); /* ไม่นับบ่อที่มีอยู่ตามหมู่บ้าน */ assert.equal(dug().length, 0, 'ต้องใช้เวลานาน'); secs(g, 30); const o = dug()[0]; assert.ok(o); assert.equal(n(p, 'stone'), 0);
  act(g, b, o.id, 'fill', 3); const w = p.inv.find(i => i.t === T('water'))!; assert.equal(w.c, 5); assert.notEqual(w.f, -1, 'น้ำบ่อต้องสะอาด'); const j = g.s.os.get(o.id)!.jar!; hrs(g, 3); assert.equal(g.s.os.get(o.id)!.jar, j + 12); hrs(g, 30); assert.equal(g.s.os.get(o.id)!.jar, 40, 'ไม่ล้นบ่อ'); p.x = x + .5; p.z = z + .5; p.s.th = 20; act(g, b, o.id, 'drink', 3); assert.ok(p.s.th > 60); assert.equal(p.s.po, 0);
});
test('โซลาร์เซลล์มีไฟตอนกลางวัน กล่องแบตเก็บไว้ใช้กลางคืน ฝนตกไม่มีไฟ', () => {
  const { g, p, b, x, z } = yard(); g.s.power = false; g.s.hour = 24 + 8.2; g['hourN'] = 32; kit(g, p, ['screwdriver', 1], ['elec', 8], ['wire', 7], ['scrap', 5], ['carbatt', 1], ['plank', 2]); const near = (): boolean => powered(g.s, x + .5, z + .5); assert.ok(!near());
  const s = build(g, p, b, 'solar', x + 1, z - 1, 22)!; assert.ok(s, 'ตั้งแผงไม่ได้'); assert.ok(near(), 'กลางวันต้องมีไฟทันที'); assert.ok(!powered(g.s, x + 14, z), 'ไกลเกินต้องไม่มีไฟ'); const q = build(g, p, b, 'batbox', x - 1, z, 14)!; assert.ok(q); hrs(g, 9); const S = (): { on: boolean; q: number; off?: boolean } => g.s.os.get(q.id)!.sun!; assert.ok(S().q >= 9, `ชาร์จได้ ${S().q}`); assert.ok(g.hod > 17 && g.hod < 18); hrs(g, 2); assert.ok(!g.s.os.get(s.id)!.sun!.on, 'กลางคืนแผงไม่จ่าย'); assert.ok(near(), 'กล่องแบตต้องจ่ายแทน');
  act(g, b, q.id, 'sunsw', .5); assert.ok(!near(), 'ปิดแล้วต้องดับ'); const had = S().q; hrs(g, 2); assert.equal(S().q, had, 'ปิดไว้ไฟไม่หมด'); p.x = x + .5; p.z = z + .5; act(g, b, q.id, 'sunsw', .5); assert.ok(near()); const r = reload(g); assert.ok(powered(r.s, x + .5, z + .5)); hrs(g, 9); assert.ok(!near(), 'ใกล้เช้าไฟต้องหมด'); hrs(g, 4); assert.ok(near(), 'เช้าแล้วกลับมามีไฟ'); g.s.rain = .8; g['rainTo'] = .8; S().q = 0; hrs(g, 2); assert.ok(!near(), 'ฝนตกหนักไม่มีแดด');
});
test('เซฟเก่าที่ยังไม่มีของพวกนี้โหลดแล้วเล่นต่อได้', () => {
  const { g, p } = solo(); calm(g); secs(g, 1); const d = JSON.parse(g.save()); for (const [, q] of d.os) for (const k of ['fert', 'tree', 'coop', 'trap', 'rack', 'crock', 'sun', 'wild', 'sk']) delete q[k]; for (const q of d.beasts) for (const k of ['coop', 'young', 'fedN', 'fedAt', 'lead', 'dung']) delete q[k]; for (const q of d.pls) delete q.buff.full; d.added = d.added.filter((o: Obj) => o.t < OT('sapling')); d.os = d.os.filter(([id]: [number]) => id < 100000 || d.added.some((o: Obj) => o.id === id));
  const h = new Game('BASE', 1, JSON.stringify(d)); assert.equal(h.seed, g.seed); assert.equal(h.beasts.list.length, d.beasts.length); assert.equal([...h.pls.values()][0].name, p.name); h['hourly'](); h.tick(); assert.ok(h.save().length > 1000);
});
test('ฟาร์มใหญ่ 40 วันไม่มีอะไรโตไม่หยุด และเซิร์ฟเวอร์ยังเบา', () => {
  const { g, p, b, x, z } = yard(9); void b; for (let i = 0; i < 6; i++) join(g, 'เพื่อน' + i); calm(g); g.opt.grow = 4; g.zeds.list.length = 0; g.zeds.by.clear(); const C = [coopAt(g, x + 3, z), coopAt(g, x - 5, z), coopAt(g, x, z + 4)]; for (const o of C) for (const k of [HEN, HEN, ROOSTER]) { const h = g.beasts.add(k, o.x - .5, o.z + .5)!; h.hx = h.x; } const cow = g.beasts.add(BUFFALO, x, z - 3)!; cow.v |= 4; cow.cd = 1e9;
  for (let i = 0; i < 9; i++) g.setOs(g.addObj(OT('plot'), x - 4 + i, z - 6, 0, 0).id, { crop: { k: Object.keys(CROPS)[i % 8], g: .2, w: 1 }, fert: 40 }); for (let i = 0; i < 4; i++) g.setOs(g.addObj(OT('crock'), x - 4 + i, z - 8, 0, 0).id, { crock: { k: 'plara', h: 0 } }); const trap = g.addObj(OT('fishtrap'), x - 8, z, 0, 0); g.setOs(trap.id, { trap: { c: [], b: 4 } }); g.setOs(g.addObj(OT('sapling'), x + 6, z + 6, 0, 0).id, { tree: { k: 'banana', g: 0, w: 1 } });
  const size: number[] = []; let hourT = 0; for (let d = 0; d < 40; d++) { for (let h = 0; h < 24; h++) { const t = performance.now(); hrs(g, 1); hourT = Math.max(hourT, d ? performance.now() - t : 0); for (const o of C) { const c = g.s.os.get(o.id)!.coop!; c.f = 20; } } size.push(g.save().length); assert.ok(g.beasts.list.length <= 120 && g.items.size <= 260, `สัตว์ ${g.beasts.list.length} ของพื้น ${g.items.size}`); }
  assert.ok(g.beasts.list.filter(q => q.coop).length <= 24); assert.ok(size[39] < size[4] * 1.35 + 9000, `เซฟโตจาก ${size[4]} เป็น ${size[39]}`); let sum = 0, step = 0; for (let i = 0; i < 600; i++) { g.zeds.list.length = 0; const t = performance.now(); g.beasts.update(.05); sum += performance.now() - t; step++; } console.log(`เซฟวันที่ 5: ${size[4]} วันที่ 40: ${size[39]} ไบต์ ชั่วโมงที่ช้าสุด ${hourT.toFixed(1)} ms สัตว์ ${g.beasts.list.length} ตัวต่อ tick ${(sum / step).toFixed(3)} ms ของพื้น ${g.items.size} วัตถุเพิ่ม ${g.added.size}`); assert.ok(sum / step < 1.2); assert.ok(p.s.hp > 0);
});

test('ของเน่าเอาไปตากหรือหมักไม่ได้ และของที่ถนอมไว้ทุกอย่างมีสูตรให้ใช้', () => {
  const { g, p, b, x, z } = yard(), o = g.addObj(OT('dryrack'), x + 1, z, 0, 0), c = g.addObj(OT('crock'), x - 1, z, 0, 0); kit(g, p, ['fish', 3], ['salt', 1], ['rice', 1]); for (const i of p.inv) if (i.t === T('fish')) i.f = g.hour - 200; assert.ok(!ops(g, p, o).some(q => q.op === 'hang:driedfish')); assert.ok(!ops(g, p, c).some(q => q.op === 'brew:plara')); act(g, b, o.id, 'hang:driedfish', 4); assert.ok(!g.s.os.get(o.id)?.rack); assert.equal(n(p, 'fish'), 3);
  g.give(p, g.item('fish', 2)); act(g, b, o.id, 'hang:driedfish', 4); assert.equal(g.s.os.get(o.id)!.rack!.n, 2, 'หยิบเฉพาะตัวที่สด'); assert.equal(n(p, 'fish'), 3);
  for (const k of [...Object.keys(DRY), ...Object.keys(BREW), 'smokedfish']) assert.ok(RECIPES.some(r => r.need.some(q => q[0] === k)), k + ' ไม่มีสูตรใช้'); for (const w of Object.values(WILDS)) assert.ok(RECIPES.some(r => r.need.some(q => q[0] === w.out)), w.out);
});
test('รื้อแผงกับกล่องแบตได้แบตคืน เมืองที่สร้างฟรีไม่ปั๊มวัสดุ', () => {
  const { g, p, b, x, z } = yard(); kit(g, p, ['screwdriver', 1], ['shovel', 1]); const at = (t: string, dx: number): Obj => { const o = g.addObj(OT(t), x + dx, z, 0, 0); if (t !== 'crock') g.setOs(o.id, { sun: { on: true, q: 5 } }); return o; }; const q = at('batbox', 1); assert.equal(ops(g, p, q).filter(f => f.op === 'dis').length, 1); act(g, b, q.id, 'dis', 7); assert.ok(!g.w.objs.has(q.id)); assert.equal(n(p, 'carbatt'), 1); g.opt.free = true; const s = at('crock', -1); act(g, b, s.id, 'dis', 4); assert.ok(!g.w.objs.has(s.id)); assert.equal(n(p, 'stone'), 0); assert.ok(!powered(g.s, x, z) || g.s.power);
});

test('เซฟรุ่นแรกสุดโหลดแล้วเล่นต่อสองวัน ของป่าขึ้นเอง และเซฟซ้ำได้', () => {
  const S = JSON.parse(readFileSync('test/old256.json', 'utf8')).save, g = new Game('OLD', 1, JSON.stringify(S)), beasts = g.beasts.list.length; assert.ok(beasts); hrs(g, 48); const wild = [...g.s.os.values()].filter(q => q.wild).length; assert.ok(wild >= 15 && wild <= 46, `ของป่า ${wild}`); const h = reload(g); assert.equal([...h.s.os.values()].filter(q => q.wild).length, wild); hrs(h, 3); assert.ok(h.save().length > 1000);
});
