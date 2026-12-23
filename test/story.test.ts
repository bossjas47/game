/** จดหมาย กล่องที่ซ่อนไว้ คนรอดชีวิตที่ช่วยกลับฐาน งานที่ฐาน และการอยู่ต่อหลัง ฮ. มา */
import test from 'node:test';
import assert from 'node:assert/strict';
import { linked } from '../src/server/acts';
import { FLAG } from '../src/server/base';
import { Flow, Flows, MAN, WAY } from '../src/server/flow';
import { Game } from '../src/server/game';
import type { Man } from '../src/server/folk';
import { NOTE, STASH, isKind } from '../src/server/story';
import type { Pl } from '../src/server/types';
import { E, ES, FL, PLAYER_R } from '../src/shared/const';
import { OBJS, OT } from '../src/shared/defs';
import { count, put } from '../src/shared/inv';
import { T, def } from '../src/shared/items';
import type { S2C } from '../src/shared/net';
import { objOps } from '../src/shared/state';
import { DOCS, MK, NPC0, PAGES, PROOF, PROOFS, PS, WHO, chapters, docAt, folkOps, pages, proofs, type StoryS } from '../src/shared/story';
import { edgeSolid, idx, type Obj } from '../src/shared/world';
import { ZT } from '../src/shared/zombies';
import type { Bot } from './bots';
import { fort, heal, join, kit, open, secs, solo } from './kit';

const last = <K extends S2C['k']>(b: Bot, k: K): Extract<S2C, { k: K }> | undefined => b.msgs.filter(m => m.k === k).at(-1) as Extract<S2C, { k: K }> | undefined;
const man = (g: Game, w: number): Man => g.folk.men[w];
/** ให้คนนี้ขอความช่วยเหลือตอนนี้เลย */
function ask(g: Game, w: number): Man { assert.ok(g.folk['hide'](man(g, w)), `${WHO[w].n} หาที่หลบไม่ได้`); return man(g, w); }
const noteOf = (g: Game, id: string): Obj => { const o = [...g.w.objs.values()].find(q => q.t === NOTE && q.v === docAt(id)); assert.ok(o, `ไม่มี ${id} ในเมือง`); return o!; };
/** ยืนข้างของชิ้นนี้แล้วกดปุ่ม */
function use(g: Game, p: Pl, b: Bot, o: Obj, op: string, t = 1): void { p.x = o.x + .5; p.z = o.z + .5; if (g.w.block[idx(o.x, o.z)]) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (g.w.reachObj(o, o.x + .5 + dx, o.z + .5 + dz) && !g.w.block[idx(o.x + dx, o.z + dz)]) { p.x += dx; p.z += dz; break; } b.cmd({ k: 'op', o: 'obj', id: o.id, op }); secs(g, t); }
const say = (p: Pl, b: Bot, f: Man, op: string): void => { p.x = f.p.x; p.z = f.p.z; b.cmd({ k: 'op', o: 'npc', id: NPC0 + f.w, op }); };
/** ผู้เล่นเดินไปที่ (x,z) เปิดประตูเอง ปีนหน้าต่างเอง */
function walk(g: Game, p: Pl, x: number, z: number, sp = 4.2, max = 240): number {
  const F = new Flow(g.w, 255, MAN).start(Math.floor(x), Math.floor(z), 0); let t = 0, ox = 0, oz = 0, side = 1, jams = 0, at = ''; while (Math.hypot(p.x - x, p.z - z) > .6 && t < max) {
    if (!F.step(p.x, p.z, x, z)) break; if (WAY.e >= 0) { const k = g.w.getK(WAY.e), [mx, mz] = g.w.edgeMid(WAY.e); if (Math.hypot(mx - p.x, mz - p.z) < .8) { if (k === E.door || k === E.gate || k === E.shutter || k === E.pdoor) for (const q of linked(g, WAY.e)) g.setEdge(q, k, (g.w.getS(q) | ES.open) & ~ES.locked); else { const w = WAY.e & 1; p.x = w ? mx + (Math.floor(p.x) >= mx ? -.5 : .5) : mx; p.z = w ? mz : mz + (Math.floor(p.z) >= mz ? -.5 : .5); secs(g, 1); t += 1; } } }
    const dx = WAY.x - p.x, dz = WAY.z - p.z, d = Math.hypot(dx, dz) || 1, m = Math.min(d, sp / 20); p.a = Math.atan2(dx, dz); p.fl = sp > 3 ? 4 : 0; p.run = sp > 3; const to = `${WAY.x},${WAY.z}`; if (to !== at) { at = to; jams = 0; } const jam = Math.hypot(p.x - ox, p.z - oz) < .02; if (jam) { side = -side; jams++; } const n = jam ? 3 + jams * 3 : 1; ox = p.x; oz = p.z; for (let i = 0; i < n; i++) { [p.x, p.z] = g.w.move(p.x, p.z, (jam ? dz * side : dx) / d * m, (jam ? -dx * side : dz) / d * m, PLAYER_R); secs(g, .05); t += .05; } // เดินชนเสาเต็ม ๆ ก็เบี่ยงออกข้าง ยังไม่พ้นก็เบี่ยงอีกฝั่งให้กว้างขึ้น
  } return t;
}

test('จดหมายทุกฉบับมีที่อยู่ในทุกเมือง ในอาคารที่ถูก เดินไปถึงได้ และเมืองเดียวกันได้ที่เดิม', () => {
  for (const seed of [77, 5, 901, 4242, 31337]) {
    const g = new Game('A', seed), at = [...g.w.objs.values()].filter(o => o.t === NOTE), want = DOCS.filter(d => d.at.length).length; assert.equal(at.length, want, `เมือง ${seed} วางได้ ${at.length}/${want}`); assert.equal(new Set(at.map(o => o.v)).size, want);
    for (const o of at) { const i = idx(o.x, o.z), b = g.w.buildings[g.w.bld[i] - 1], d = DOCS[o.v]; assert.ok(b, 'ต้องอยู่ในอาคาร'); assert.ok(!g.w.block[i]); if (d.at[0] !== 'spawn') assert.ok(d.at.some(a => isKind(b.kind, a)), `${d.id} ไปอยู่ใน ${b.kind}`); else assert.equal(g.w.bld[i], g.w.bld[idx(Math.floor(g.w.spawn.x), Math.floor(g.w.spawn.z))]); }
    const h = new Game('B', seed); assert.deepEqual([...h.w.objs.values()].filter(o => o.t === NOTE).map(o => [o.v, o.x, o.z]), at.map(o => [o.v, o.x, o.z]));
  }
});
test('อ่านจดหมาย: ได้อ่านเอง เพื่อนรู้ด้วย มีหมุดบอกฉบับถัดไป และเจอซ้ำไม่ได้', () => {
  const { g, p, b } = solo(), m = join(g, 'เพื่อน'), o = noteOf(g, 'home'); assert.equal(objOps(g.s, g.actor(p), o)[0].op, 'read'); p.s.pa = 40; use(g, p, b, o, 'read'); assert.equal(last(b, 'doc')?.i, docAt('home')); assert.ok(p.s.pa < 40); assert.equal(last(m.b, 'doc'), undefined, 'เพื่อนไม่ควรเด้งหน้าอ่านขึ้นมาเอง'); const s = last(m.b, 'st')!.s; assert.deepEqual(s.docs.map(q => [q[0], q[2]]), [[docAt('home'), 'ผู้ทดลอง']]); assert.ok(!g.w.objs.has(o.id));
  for (const t of DOCS[docAt('home')].to ?? []) assert.ok(s.marks.some(q => q[0] === MK.clue && q[3] === docAt(t)), `ไม่มีหมุดของ ${t}`);
  const all = DOCS.flatMap((d, i) => (d.at.length ? [i] : [])); for (const i of all) { const n = [...g.w.objs.values()].find(q => q.t === NOTE && q.v === i); if (n) use(g, p, b, n, 'read'); heal(p); } const e = last(m.b, 'st')!.s; assert.equal(e.docs.length, all.length); assert.equal(e.marks.filter(q => q[0] === MK.clue).length, 0, 'อ่านครบแล้วต้องไม่เหลือหมุด'); assert.equal(pages(e), PAGES); assert.equal(proofs(e), PROOFS - DOCS.filter(d => d.ev && !d.at.length).length); assert.ok(proofs(e) >= PROOF, 'หลักฐานที่หาได้เองต้องพอ'); assert.ok(b.msgs.some(q => q.k === 'big' && q.m.includes('สูตรเซรั่ม')));
  assert.equal(g.s.q.at?.length, 4, 'สมุดช่างเอกต้องบอกที่อยู่ชิ้นส่วนวิทยุ'); const c = chapters(e, { hour: 50, flag: true, nights: 0, parts: 0, at: true, eta: 0, out: false }); assert.equal(c.length, 7); assert.ok(c[3].done && c[4].done && !c[2].done);
});
test('กล่องที่ซ่อนไว้: โผล่หลังอ่านจดหมาย มีของตามที่เขียน เปิดแล้วหมุดหายไป', () => {
  for (const seed of [77, 5, 901]) {
    const { g, p, b } = solo(0, seed); for (const d of DOCS.filter(q => q.box)) {
      const o = noteOf(g, d.id), home = g.w.bld[idx(o.x, o.z)]; use(g, p, b, o, 'read'); const m = last(b, 'st')!.s.marks.find(q => q[0] === MK.box && q[3] === docAt(d.id)); assert.ok(m, `${d.id} ไม่มีหมุดกล่อง`); const s = [...g.w.objs.values()].find(q => q.t === STASH && q.x === m![1] && q.z === m![2])!; assert.ok(s); if (!d.box!.at.length) assert.equal(g.w.bld[idx(s.x, s.z)], home, 'ต้องอยู่บ้านเดียวกับจดหมาย');
      const c = g.conts.get('o' + s.id)!; for (const [i, n] of d.box!.i) assert.ok((def(T(i)).st ? count(c, i) : c.filter(q => q.t === T(i)).length) >= n, `${d.id} ขาด ${i}`); assert.ok(objOps(g.s, g.actor(p), s)[0].n.includes('เปิด')); use(g, p, b, s, 'cont', 1.5); assert.equal(last(b, 'cont')?.c, 'o' + s.id); assert.ok(!last(b, 'st')!.s.marks.some(q => q[0] === MK.box && q[3] === docAt(d.id)), 'เปิดแล้วหมุดต้องหาย');
    }
  }
});
test('มีคนวิทยุขอความช่วยเหลือช่วงบ่ายวันแรก ทุกคนรู้ เห็นหมุด และหมดเวลาถ้าไม่ไป', () => {
  const { g, p, b } = solo(); g.s.hour = 13.9; g.plan.horde = g.plan.ghost = g.plan.supply = g.plan.siege = 1e9; let t = 0; while (!g.folk.call && t < 400) { g.tick(); heal(p); t += .05; } const c = g.folk.call!; assert.ok(c, 'ไม่มีใครเรียก'); assert.ok(g.hour < 17, `เรียกตอน ${g.hour.toFixed(1)}`); assert.ok(Math.hypot(c.x - p.x, c.z - p.z) > 30); assert.deepEqual(last(b, 'st')!.s.call, c); assert.ok(b.msgs.some(m => m.k === 'chat' && m.id === NPC0 + c.w && m.m === WHO[c.w].call)); /* วัดจากตัวอาคาร โรงเรียนยาว 26 เมตร คนที่หลบอยู่สุดปลายจึงห่างซอมบี้อีกปลายเกิน 22 เมตรได้ */ const B = g.w.buildings[g.w.bld[idx(Math.floor(c.x), Math.floor(c.z))] - 1]; assert.ok(g.zeds.list.filter(z => z.x > B.x - 7 && z.x < B.x + B.w + 7 && z.z > B.z - 7 && z.z < B.z + B.d + 7).length >= 3);
  assert.equal(g.folk.targets().length, 0, 'ระหว่างรอไม่เป็นเป้า'); const f = man(g, c.w); g.s.hour = c.end + .1; g['hourN'] = Math.ceil(g.s.hour); g.plan.siege = 1e9; secs(g, 1.2); assert.equal(g.folk.call, null); assert.equal(f.s, PS.away); assert.ok(g.folk.next > g.hour + 3);
});
test('พาคนกลับฐานได้จากทุกที่ที่เขาไปหลบ ผ่านประตู หน้าต่าง และรั้วเอง', () => {
  let hops = 0, worst = 0; for (const seed of [77, 5, 901]) {
    const { g, p, b } = solo(0, seed), F = fort(g, [p]); g.s.hour = 9; g.folk.next = g.plan.horde = g.plan.ghost = g.plan.supply = g.plan.siege = g.plan.heli = 1e9; const hop = g.folk['hop'].bind(g.folk); g.folk['hop'] = (...a) => { hops++; return hop(...a); };
    for (let w = 0; w < WHO.length; w++) {
      g.s.hour = 9 + w * .2; const f = ask(g, w), bl = g.w.buildings[g.w.bld[idx(Math.floor(f.p.x), Math.floor(f.p.z))] - 1]; g.zeds.list.length = 0; g.zeds.by.clear(); say(p, b, f, 'go'); secs(g, .2); assert.equal(+f.s, PS.follow, `${WHO[w].n} ไม่ตามมา`); assert.equal(f.l, p.id);
      // ผู้เล่นออกไปยืนนอกอาคารก่อน แล้วค่อยพากลับ
      const free = (x: number, z: number): boolean => !g.w.block[idx(x, z)] && !g.w.bld[idx(x, z)] && g.w.floor[idx(x, z)] !== FL.water, q = new Flows(g.w, MAN).to(f.p.x, f.p.z, g.time); let out: [number, number] | null = null, bc = 1e9; for (let z = bl.z - 4; z < bl.z + bl.d + 4; z++) for (let x = bl.x - 4; x < bl.x + bl.w + 4; x++) if (free(x, z) && q.at(x, z) > 60 && q.at(x, z) < bc) { bc = q.at(x, z); out = [x + .5, z + .5]; } assert.ok(out, 'ไม่มีทางออก');
      walk(g, p, out![0], out![1], 2.3, 60); let t = 0; while (Math.hypot(f.p.x - p.x, f.p.z - p.z) > 3.4 && t < 40) { secs(g, .25); t += .25; } worst = Math.max(worst, t); assert.ok(t < 40, `เมือง ${seed} ${WHO[w].n} ออกจาก${bl.name || bl.kind}ไม่ได้ ห่าง ${Math.hypot(f.p.x - p.x, f.p.z - p.z).toFixed(1)} ม.`);
      walk(g, p, F.x, F.z, 4.2); assert.ok(Math.hypot(p.x - F.x, p.z - F.z) < 1, `ผู้เล่นเดินกลับไม่ถึงฐาน เมือง ${seed} ${WHO[w].n} ค้างที่ ${p.x.toFixed(2)},${p.z.toFixed(2)} ไป ${F.x},${F.z} ทาง ${JSON.stringify(WAY)} ขอบ ${WAY.e >= 0 ? g.w.getK(WAY.e) + '/' + g.w.getS(WAY.e) : '-'} down ${p.down} hp ${p.s.hp}`); t = 0; while (f.s === PS.follow && t < 40) { secs(g, .25); t += .25; } worst = Math.max(worst, t); assert.equal(f.s, PS.home, `เมือง ${seed} ${WHO[w].n} มาไม่ถึงฐาน (${PS.stay === f.s ? 'รออยู่' : f.s}) ห่าง ${Math.hypot(f.p.x - F.x, f.p.z - F.z).toFixed(1)}`); heal(p); p.x = F.x; p.z = F.z;
    }
    assert.equal(last(b, 'st')!.s.ppl.filter(q => q.s === PS.home).length, WHO.length); secs(g, 8); for (const d of ['log2', 'pon3', 'fah3']) assert.ok(g.story.docs.some(q => q[0] === docAt(d)), `ไม่ได้เอกสาร ${d}`); for (const f of g.folk.men) assert.ok(Math.hypot(f.p.x - F.x, f.p.z - F.z) < 16);
  }
  console.log(`พากลับฐานครบทุกคน รอนานสุด ${worst.toFixed(1)} วินาที ต้องย้ายที่เพราะติด ${hops} ครั้ง`); assert.ok(hops <= 6, `ติดบ่อยเกินไป ${hops} ครั้ง`);
});
test('ขึ้นรถไปด้วยกัน ลงพร้อมกัน และรถเต็มก็รออยู่กับที่', () => {
  const { g, p, b } = solo(); const [x, z] = open(g, p, 7); const f = ask(g, 4); g.zeds.list.length = 0; g.zeds.by.clear(); say(p, b, f, 'go'); secs(g, .1); p.x = x; p.z = z; f.p.x = x + 1.5; f.p.z = z + 1; const v = [...g.vehs.values()].find(q => g.vd(q).seats.length >= 4 && g.vd(q).seats.length < 8)!; assert.ok(v); v.x = x + 3; v.z = z; v.a = 0; v.v = 0; v.key = true; v.fuel = 20; v.bat = 100; v.hp = g.vd(v).hp; v.flat = false; p.x = v.x - 1.6; p.z = v.z; b.cmd({ k: 'op', o: 'veh', id: v.id, op: 'seat:0' }); secs(g, .6); if (!p.veh) { v.seats[0] = p.id; p.veh = v.id; p.seat = 0; }
  let t = 0; while (!f.p.veh && t < 12) { secs(g, .1); t += .1; } assert.equal(f.p.veh, v.id, 'ไม่ขึ้นรถ'); assert.ok(v.seats.includes(NPC0 + 4)); assert.ok(b.snap!.ps.some(q => q.id === NPC0 + 4 && q.veh === v.id)); v.x += 4; secs(g, .2); assert.equal(f.p.x, v.x); g.exitVeh(p); secs(g, .5); assert.equal(f.p.veh, 0, 'ไม่ยอมลง'); assert.ok(Math.hypot(f.p.x - v.x, f.p.z - v.z) < 4);
  const T4 = ['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ'].map(n => join(g, n).p); g.vd(v).seats.forEach((_, i) => { const q = i ? T4[i - 1] : p; v.seats[i] = q.id; q.veh = v.id; q.seat = i; }); t = 0; while (f.s === PS.follow && t < 12) { secs(g, .1); t += .1; } assert.equal(f.s, PS.stay, 'รถเต็มต้องรอ'); const s = last(b, 'st')!.s.ppl.find(q => q.w === 4)!; assert.ok(s.x !== undefined && Math.hypot(s.x - f.p.x, s.z! - f.p.z) < .2, 'ต้องมีหมุดบอกที่รอ');
});

/** ฐานพร้อมลังหนึ่งใบ และคนตามที่ระบุอยู่ที่ฐานแล้ว */
function town(ws: number[], prof = 0): { g: Game; p: Pl; b: Bot; F: { x: number; z: number }; crate: string; put: (...L: [string, number][]) => void; has: (i: string) => number } {
  const { g, p, b } = solo(prof); const [x, z] = open(g, p, 8); g.addObj(FLAG, x, z, 0, 0); g.base.find(); const o = g.addObj(OT('pcrate'), x + 2, z - 1, 0, 0); g.conts.set('o' + o.id, []); g.folk.next = g.plan.horde = g.plan.ghost = g.plan.supply = g.plan.siege = g.plan.heli = g.plan.rainAt = 1e9; g.s.hour = 32.2; g['hourN'] = 33; p.x = x + .5; p.z = z + 1.5; p.prot = 1e9; secs(g, .6);
  for (const w of ws) { const f = man(g, w); f.p.x = x + .5 + (w % 3) * .7; f.p.z = z + 2.5; f.s = PS.follow; f.l = p.id; } secs(g, 2); for (const w of ws) assert.equal(man(g, w).s, PS.home, WHO[w].n + ' ไม่ยอมอยู่'); const c = 'o' + o.id; return { g, p, b, F: { x: x + .5, z: z + .5 }, crate: c, put: (...L) => { for (const [i, n] of L) if (def(T(i)).st) put(g.conts.get(c)!, g.item(i, n)); else for (let k = 0; k < n; k++) g.conts.get(c)!.push(g.item(i)); g.folk['box'].t = -9; }, has: i => count(g.conts.get(c)!, i) };
}
/** ข้ามไปถึงชั่วโมงที่ระบุ */
const to = (g: Game, p: Pl, h: number): void => { g.s.hour = h; g['hourN'] = Math.ceil(h); heal(p); secs(g, 1.2); };

test('งานประจำวันที่ฐาน: ของลงลัง กินข้าววันละมื้อ หิวแล้วหยุดงาน', () => {
  const { g, p, b, put, has } = town([1, 4, 6]); secs(g, 1); assert.ok(has('water') >= 0); to(g, p, 57); assert.equal(g.conts.size > 0, true); const c = g.conts.get([...g.conts.keys()].find(k => g.w.objs.get(+k.slice(1))?.t === OT('pcrate'))!)!; assert.ok(c.filter(i => i.t === T('water')).length >= 3, 'ฟ้าต้องกรองน้ำให้'); assert.ok(c.length >= 5, `ของในลัง ${c.map(i => def(i.t).id)}`); assert.ok(b.msgs.some(m => m.k === 'msg' && m.m.startsWith('ที่ฐาน:')));
  c.length = 0; g.folk['box'].t = -9; to(g, p, 60.1); assert.ok([1, 4, 6].every(w => man(g, w).hun), 'ไม่มีข้าวต้องหิว'); assert.ok(b.msgs.some(m => m.k === 'msg' && m.m.includes('ไม่มีอะไรกิน'))); assert.equal(last(b, 'st')!.s.ppl.filter(q => q.h).length, 3); to(g, p, 80.6); assert.equal(c.length, 0, 'หิวอยู่ต้องไม่ทำงาน แต่มี ' + c.map(i => def(i.t).id));
  put(['cannedfish', 2], ['pork', 3], ['chips', 1]); secs(g, 3); assert.ok([1, 4, 6].every(w => !man(g, w).hun)); assert.equal(has('pork'), 3, 'ไม่กินของดิบ'); secs(g, 1); assert.ok(c.some(i => i.t === T('water')), 'อิ่มแล้วต้องกลับมาทำงาน'); const dirty = g.item('water'); dirty.f = -1; c.push(dirty); secs(g, 22); assert.ok(c.every(i => i.t !== T('water') || i.f !== -1), 'ฟ้าต้องกรองน้ำคลอง');
});
test('หมออรุณทำเซรั่มเมื่อสูตรครบ ทุกสองวัน', () => {
  const { g, p, put, has } = town([1]); put(['cannedfish', 9]); secs(g, 1); assert.equal(has('serum'), 0); for (const d of ['f1', 'f2', 'f3']) g.story.learn(docAt(d), 'ก'); const day = (d: number): void => { to(g, p, d * 24 + 7); to(g, p, d * 24 + 12.2); }; day(2); assert.equal(has('serum'), 1); day(3); assert.equal(has('serum'), 1, 'วันถัดไปยังไม่ได้'); day(4); assert.equal(has('serum'), 2);
});
test('ลุงผลรดน้ำและเก็บเกี่ยว ช่างเอกซ่อมประตูกับเติมน้ำมัน ป้าแสงทำกับข้าว', () => {
  const { g, p, b, F, put, has } = town([3, 5, 7]); put(['cannedfish', 9], ['plank', 6], ['nails', 30], ['scrap', 5], ['gascan', 1], ['pork', 2], ['rice', 1]); const plot = g.addObj([...OBJS.keys()].find(k => OBJS[k].id === 'plot')!, Math.floor(F.x) - 4, Math.floor(F.z) + 2, 0, 0); g.setOs(plot.id, { crop: { k: 'morning', g: .5, w: .2 } }); const e = idx(Math.floor(F.x) + 5, Math.floor(F.z)) * 2 + 1; g.setEdge(e, E.door, 0); g.hitEdge(e, 40); const wear = g.s.eh.get(e)!; assert.ok(wear < 85); const gen = g.addObj(OT('gen'), Math.floor(F.x) - 3, Math.floor(F.z) - 3, 0, 0); g.setOs(gen.id, { gen: { f: 1, on: true } });
  for (let t = 0; t < 60 && (g.s.eh.has(e) || g.s.os.get(gen.id)!.gen!.f < 10 || g.s.os.get(plot.id)!.crop!.w < .9); t++) { heal(p); secs(g, 1); } assert.ok(g.s.os.get(plot.id)!.crop!.w > .9, 'ลุงผลไม่รดน้ำ'); assert.ok(!g.s.eh.has(e), 'ช่างเอกไม่ซ่อมประตู'); assert.ok(g.s.os.get(gen.id)!.gen!.f > 15, 'ไม่เติมน้ำมัน'); assert.equal(has('plank'), 5);
  g.setOs(plot.id, { crop: { k: 'morning', g: 1, w: .8 } }); for (let t = 0; t < 40 && g.s.os.get(plot.id)?.crop?.g === 1; t++) secs(g, 1); assert.ok(!(g.s.os.get(plot.id)?.crop?.g === 1), 'ลุงผลไม่เก็บเกี่ยว'); assert.ok(b.msgs.some(m => m.k === 'msg' && m.m.includes('ลุงผลเก็บ'))); secs(g, 20); assert.ok(has('grillpork') >= 2 || b.msgs.some(m => m.k === 'msg' && m.m.includes('ป้าแสงทำ')), 'ป้าแสงไม่ทำกับข้าว');
  // ประตูพังทั้งบาน: ตั้งบานใหม่
  g.setEdge(e, E.door, ES.broken | ES.open); g.wear(e); for (let t = 0; t < 60 && g.w.getS(e) & ES.broken; t++) secs(g, 1); assert.equal(g.w.getS(e) & ES.broken, 0, 'ช่างเอกไม่ตั้งบานใหม่');
});
test('พยาบาลฝนทำแผลให้คนที่ยืนใกล้ ครูนิดช่วยให้เรียนรู้เร็วขึ้น', () => {
  const { g, p, b, put } = town([8, 0]); put(['bandage', 4], ['cannedfish', 9]); g.hurt(p, 1, 'x', 'x', p.x, p.z); p.prot = 0; let n = 0; while (!p.s.w.length && n++ < 40) g.hurt(p, 6, 'zed', 'ทดสอบ', p.x + 1, p.z); assert.ok(p.s.w.length); p.prot = 1e9; const q = man(g, 8).p; for (let t = 0; t < 30 && !b.msgs.some(m => m.k === 'msg' && m.m.includes('ทำแผลให้แล้ว')); t++) { p.x = q.x + 1; p.z = q.z; secs(g, 1); } assert.ok(b.msgs.some(m => m.k === 'msg' && m.m.includes('ทำแผลให้แล้ว')), 'พยาบาลไม่ทำแผล');
  const xp = p.xp.cook; for (let i = 0; i < 400; i++) g.xp(p, 'cook', 1); const near = p.xp.cook - xp; p.x += 60; const y = p.xp.farm; for (let i = 0; i < 400; i++) g.xp(p, 'farm', 1); assert.equal(p.xp.farm - y, 400); assert.ok(near > 450 && near < 550, `ใกล้ครูได้ ${near}`);
});
test('ฝากหาของ: ขอทีละอย่าง ให้แล้วได้ของตอบแทน', () => {
  const { g, p, b, put } = town([0]); put(['cannedfish', 9]); const f = man(g, 0); f.qt = 0; secs(g, 1); assert.equal(f.q, 0); const s = last(b, 'st')!.s.ppl[0]; assert.equal(s.q, 0); const W = WHO[0].want[0]; kit(g, p, ['fist', 1]); assert.equal(folkOps(s, p).find(o => o.op === 'gift')!.ok, false); say(p, b, f, 'gift'); secs(g, .2); assert.equal(f.q, 0, 'ไม่มีของต้องให้ไม่ได้');
  p.inv.push(...(def(T(W.i)).st ? [g.item(W.i, W.n)] : Array.from({ length: W.n }, () => g.item(W.i)))); const xp = p.xp[W.sk]; say(p, b, f, 'gift'); secs(g, .2); assert.equal(f.q, -1); assert.equal(f.qn, 1); assert.ok(p.xp[W.sk] > xp); for (const [i, n] of W.give) assert.ok((def(T(i)).st ? count(p.inv, i) : p.inv.filter(q => q.t === T(i)).length) >= n, 'ไม่ได้ ' + i); assert.equal(count(p.inv, W.i) - (W.give.find(q => q[0] === W.i)?.[1] ?? 0), 0, 'ของที่ให้ต้องหายไป'); secs(g, 2); assert.equal(f.q, -1, 'ยังไม่ขออย่างต่อไปทันที'); f.qt = 0; secs(g, 1); assert.equal(f.q, 1);
});
test('ซอมบี้ทำร้ายคนในเรื่องได้ ล้มแล้วช่วยพยุงทัน ไม่ทันก็ตายจริงและอาจลุกเป็นซอมบี้', () => {
  const { g, p, b } = town([4, 2]); const f = man(g, 4), q = f.p; f.s = PS.follow; f.out = true; f.l = p.id; man(g, 2).p.x += 30; man(g, 2).s = PS.away; const z = g.zeds.add(0, q.x + 1.1, q.z, { hp: 9999, tgt: q.id, mem: 99 }); let t = 0; while (q.down <= 0 && t < 90) { z.hp = 9999; z.mem = 99; z.tgt = q.id; if (z.st === ZT.down) z.st = ZT.walk; p.x = q.x - 3; p.z = q.z; heal(p); secs(g, .1, true); t += .1; } assert.ok(q.down > 0, 'ซอมบี้ทำอะไรไม่ได้'); console.log(`ซอมบี้ตัวเดียวล้มเจ๊หงส์ใน ${t.toFixed(0)} วินาที`); assert.ok(b.msgs.some(m => m.k === 'ping' && m.id === q.id && m.t === 8));
  secs(g, .3); assert.equal(g.targets().some(o => o.id === q.id), false, 'คนที่ล้มไม่เป็นเป้า'); p.x = q.x + .8; p.z = q.z; p.fl = 0; b.cmd({ k: 'op', o: 'pl', id: q.id, op: 'revive' }); b.cmd({ k: 'revive', id: q.id }); secs(g, 9); assert.equal(q.down, 0, 'ช่วยพยุงไม่สำเร็จ'); assert.equal(+f.s, PS.follow); q.prot = 0; q.s.hp = 1; g.hurt(q, 50, 'x', 'ทดสอบ', q.x + 1, q.z); assert.ok(q.down > 0); p.x += 40; q.down = .01; secs(g, .3); assert.equal(+f.s, PS.dead); const c = [...g.corpses.values()].find(o => o.p?.c === 4)!; assert.ok(c); assert.equal(g.body(q.id), undefined); assert.equal(last(b, 'st')!.s.ppl.find(o => o.w === 4)!.s, PS.dead); c.rise = g.time; for (const o of g.live) { o.x = c.x + 10; o.z = c.z; } secs(g, 2, true); const r = g.zeds.list.find(o => o.who?.c === 4); assert.ok(r, 'ศพต้องลุกได้'); g.zeds.damage(r!, 9999, p, {}); assert.ok([...g.corpses.values()].some(o => o.p?.c === 4));
});
test('ดาบสมหมายยิงคุ้มกันและขึ้นหอคอยคืนบุก เล่นคนเดียวล้มก็มีคนช่วย', () => {
  const { g, p, F } = town([2]); const f = man(g, 2); let k = 0, t = 0; const n0 = 4;
  // บางครั้งเขาพลาดจนล้มเอง จึงให้ลองได้สามรอบ
  for (let q = 0; q < 3 && k < 3; q++) { g.zeds.list.length = 0; g.zeds.by.clear(); heal(f.p); f.p.down = 0; f.ammo = 12; f.p.x = F.x + 1.4; f.p.z = F.z + 2; for (let n = 0; n < n0; n++) g.zeds.add(0, F.x + 11, F.z + n - 2, { tgt: p.id, mem: 99 }); for (t = 0; g.zeds.list.length && t < 45; t += .05) { heal(p); g.tick(); } k = n0 - g.zeds.list.length; }
  assert.ok(k >= 3, `ยิงได้ ${k} ตัว`); assert.ok(f.ammo < 12); assert.ok(f.p.kills >= 3); console.log(`ดาบสมหมายจัดการ ${k} ตัวใน ${t.toFixed(0)} วินาที ใช้กระสุน ${12 - f.ammo} นัด`);
  p.prot = 0; p.x = f.p.x + 3; p.z = f.p.z; g.zeds.list.length = 0; g.zeds.by.clear(); g.hurt(p, 400, 'x', 'ทดสอบ', p.x, p.z); assert.ok(!p.dead, 'มีคนช่วยได้ ต้องยังไม่ตาย'); assert.ok(p.down > 0); t = 0; while (p.down > 0 && t < 30) { secs(g, .25); t += .25; } assert.ok(!p.dead && p.down === 0, 'ดาบสมหมายไม่มาช่วย');
  const T0 = g.addObj(OT('tower'), Math.floor(F.x) + 4, Math.floor(F.z) - 5, 0, 0); heal(p); p.prot = 1e9; g.plan.sw = 1; g.plan.siege = g.hour - .1; for (t = 0; t < 40 && !f.p.up; t += .5) { g.plan.sw = 1; secs(g, .5); } if (g.base.tense) assert.equal(f.p.up, T0.id, 'ไม่ขึ้นหอคอย');
});
test('บันทึกแล้วโหลด: จดหมาย หมุด คน งาน และเซฟเก่าที่ยังไม่มีเนื้อเรื่อง', () => {
  const { g, p, b, put } = town([0, 5, 7]); put(['cannedfish', 9]); use(g, p, b, noteOf(g, 'home'), 'read'); use(g, p, b, noteOf(g, 'kid'), 'read'); const f = man(g, 5); f.q = 1; f.qn = 1; g.folk.men[3].s = PS.dead; const A = JSON.stringify(g.story.state()), s = g.save(), h = new Game('BASE', 1, s); assert.equal(JSON.stringify(h.story.state()), A); assert.equal(h.folk.men[5].q, 1); assert.equal([...h.w.objs.values()].filter(o => o.t === NOTE).length, [...g.w.objs.values()].filter(o => o.t === NOTE).length); assert.ok(h.folk.men[0].came); const j = join(h, 'ผู้มาใหม่'); assert.deepEqual((last(j.b, 'hi') as { story: StoryS }).story.docs.length, 2); secs(h, 2); assert.equal(h.folk.men[0].s, PS.home);
  const old = JSON.parse(s); delete old.story; delete old.folk; old.added = old.added.filter((o: Obj) => o.t !== NOTE && o.t !== STASH); const o = new Game('BASE', 1, JSON.stringify(old)); assert.equal(o.seed, g.seed, 'เซฟเก่าต้องโหลดได้'); assert.equal([...o.w.objs.values()].filter(q => q.t === NOTE).length, DOCS.filter(d => d.at.length).length); assert.equal(o.folk.state().length, 0); assert.ok(o.folk.next > o.hour + 1 && o.folk.next < o.hour + 26); const r = join(o, 'คนเก่า'); secs(o, 1); assert.equal(r.p.name, 'คนเก่า');
});
test('ขึ้น ฮ. แล้วเลือกอยู่ต่อ: เมืองเดิมเดินต่อ คนที่ฐานยังอยู่ และเรียก ฮ. ได้อีกในวันถัดไป', () => {
  const { g, p, b } = town([0, 7]); g.story.learn(docAt('pon1'), 'ก'); g.s.q.parts = 15; g.s.q.at = ['a', 'b', 'c', 'd']; g.s.q.eta = g.hour + .01; p.x = g.w.quest.helix; p.z = g.w.quest.heliz; let t = 0; while (!g.s.q.done && t < 120) { heal(p); p.x = g.w.quest.helix; p.z = g.w.quest.heliz; secs(g, .5); t += .5; } assert.ok(g.s.q.done, 'ฮ. ไม่ออก'); const e = last(b, 'end')!; assert.deepEqual(e.ppl, [0, 7]); assert.equal(e.ev, 1); const c = join(g, 'มาทีหลัง'); assert.ok(last(c.b, 'end'), 'คนมาทีหลังต้องเห็นหน้าจบ'); const seed = g.seed;
  b.cmd({ k: 'stay' }); secs(g, .3); assert.equal(g.s.q.done, false); assert.equal(g.seed, seed); assert.equal(p.saved, false); assert.equal(last(b, 'q')!.q.done, false); assert.equal(man(g, 0).s, PS.home); secs(g, 7); assert.ok([...g.w.objs.values()].some(o => o.t === OT('pcrate') && Math.hypot(o.x - g.w.quest.helix, o.z - g.w.quest.heliz) < 12)); const radio = [...g.w.objs.values()].find(o => o.id === g.w.quest.radio)!; g.s.power = true; const op = objOps(g.s, g.actor(p), radio).find(o => o.op === 'call')!; assert.equal(op.ok, false); assert.ok(op.why!.includes('ชั่วโมง')); g.s.hour += 25; assert.equal(objOps(g.s, g.actor(p), radio).find(o => o.op === 'call')!.ok, true); const h = p.s.hp; p.prot = 0; g.hurt(p, 5, 'claw', 'x', p.x, p.z); assert.ok(p.s.hp < h, 'อยู่ต่อแล้วต้องบาดเจ็บได้ตามปกติ');
});
