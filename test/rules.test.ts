/** กติกาเมืองที่ปรับเองได้ เป้าหมายและหมุดของทีม และฝูงที่เรียกมาเอง */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/server/game';
import { NOTE } from '../src/server/story';
import type { Conn, Pl } from '../src/server/types';
import { GOALS, PINS } from '../src/shared/board';
import { E, ES, FL, MAP, metalOf, planksOf } from '../src/shared/const';
import { OBJS } from '../src/shared/defs';
import { LOW } from '../src/shared/flood';
import { count } from '../src/shared/inv';
import { T } from '../src/shared/items';
import { DEFAULTS, type Options, type S2C } from '../src/shared/net';
import { PRESETS, RULE, RULES, fixOpt, oldOpt, presetOf, presetOpt, ruleText } from '../src/shared/rules';
import { objOps } from '../src/shared/state';
import { STARTS, startAt } from '../src/shared/start';
import { DOCS, MK, PS } from '../src/shared/story';
import { generate } from '../src/shared/outer';
import { edgeKey, idx } from '../src/shared/world';
import { ZS, isGhost } from '../src/shared/zombies';
import { Bot } from './bots';
import { fort, heal, join, kit, open, secs } from './kit';

/** เปิดห้องใหม่ด้วยกติกานี้ ซอมบี้ยังอยู่ครบ */
function room(o: Partial<Options> = {}, seed = 77): { g: Game; p: Pl; b: Bot } { const g = new Game('RULE', seed); let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot('ผู้ทดลอง', 0, d => g.message(c, d)); g.connect(c); b.join({ opts: { ...DEFAULTS, ...o } }); g.tick(); return { g, b, p: [...g.pls.values()][0] }; }
const rule = (g: Game, b: Bot, o: Partial<Options>): void => { b.cmd({ k: 'rule', o }); secs(g, .6, true); };
const kinds = (b: Bot, k: S2C['k']): S2C[] => b.msgs.filter(m => m.k === k), bigs = (b: Bot): string[] => b.msgs.flatMap(m => (m.k === 'big' ? [m.m] : [])), told = (b: Bot): string[] => b.msgs.flatMap(m => (m.k === 'msg' ? [m.m] : []));
const notes = (g: Game): number[] => [...g.w.objs.values()].filter(o => o.t === NOTE).map(o => o.v).sort((a, b) => a - b), placed = DOCS.flatMap((d, i) => (d.at.length ? [i] : []));
/** ข้ามเวลาทีละก้าว ผู้เล่นแข็งแรงและไม่โดนอะไร */
function skip(g: Game, p: Pl, h: number, step = .5, each?: () => void): void { for (let t = 0; t < h; t += step) { g.s.hour += step; heal(p); p.prot = g.time + 99; secs(g, .55, true); each?.(); } }

test('กติกา: ค่าที่ส่งมาแปลก ๆ ไม่ทำให้ห้องเพี้ยน แบบเมืองทุกแบบเลือกได้จากหน้าปรับกติกา', () => {
  assert.deepEqual(fixOpt({ zed: 99, diff: -3, dayMin: 'x', util: 1.7, story: 0, free: true, hack: 1 }), { ...DEFAULTS, zed: 1.6, diff: 0, util: 1, free: true }); assert.deepEqual(fixOpt(null), DEFAULTS); assert.deepEqual(fixOpt([1, 2]), DEFAULTS); assert.equal(fixOpt({ need: NaN }).need, 1);
  assert.equal(presetOf(DEFAULTS)?.id, 'tale', 'ค่าตั้งต้นต้องเท่ากับเมืองเดิมก่อนมีกติกา'); const all = RULES.flatMap(r => r.l); assert.equal(new Set(all.map(r => r.k)).size, all.length);
  for (const p of PRESETS) { const o = presetOpt(p, 60); assert.equal(presetOf(o)?.id, p.id); assert.deepEqual(fixOpt(o), o); for (const r of all) { assert.ok(r.o.some(q => q[0] === o[r.k]), `${p.n}: ${r.n} ไม่มีให้เลือก`); assert.ok(ruleText(r.k, o).length > 3); } } assert.equal(presetOf({ ...DEFAULTS, zed: .35 }), undefined);
});

test('เปลี่ยนกติกากลางเกม: ทุกคนได้รับ บอกว่าใครเปลี่ยน บันทึกไว้ และห้องเก่าที่ไม่มีกติกาเล่นเหมือนเดิม', () => {
  const { g, b } = room(), { b: c } = join(g, 'เพื่อน'); rule(g, c, { diff: 2, xp: 4 }); assert.equal(g.opt.xp, 4); assert.equal(g.s.opt, g.opt, 'ต้องเป็นชุดเดียวกับที่ใช้คิดในเกม'); for (const q of [b, c]) { const o = kinds(q, 'opt').at(-1) as Extract<S2C, { k: 'opt' }>; assert.equal(o.opt.diff, 2); } assert.ok(told(b).some(t => t.includes('เพื่อน') && t.includes('ความโหด: โหด')), told(b).join('|'));
  const n = kinds(b, 'opt').length; rule(g, b, { diff: 2 }); assert.equal(kinds(b, 'opt').length, n, 'ไม่มีอะไรเปลี่ยนไม่ต้องส่ง'); rule(g, b, presetOpt(PRESETS[0])); assert.ok(bigs(c).some(t => t.includes('อิสระ'))); b.cmd({ k: 'rule', o: { zed: .35 } }); b.cmd({ k: 'rule', o: { zed: 1.6 } }); secs(g, .5, true); assert.equal(g.opt.zed, .35, 'กดรัวรับแค่ครั้งแรก');
  const h = new Game('RULE', 1, g.save()); assert.deepEqual(h.opt, g.opt); assert.equal(h.s.opt, h.opt); const d = JSON.parse(new Game('OLD', 5).save()); d.opt = { diff: 2, infect: false, dayMin: 60, loot: 1.6 }; delete d.board; const o = new Game('OLD', 1, JSON.stringify(d)); assert.deepEqual(o.opt, { ...DEFAULTS, ...d.opt }); assert.deepEqual(notes(o), placed); assert.ok(o.zeds.list.length > 100); assert.deepEqual(o.board.state(), { g: [], p: [] });
});

test('ปิดเนื้อเรื่อง: ไม่มีจดหมาย ไม่มีภารกิจวิทยุ ตู้ที่ซ่อนชิ้นส่วนไม่มีของ เปิดกลับมาแล้วทุกอย่างครบ', () => {
  const { g, p, b } = room({ story: false, folk: false }); assert.deepEqual(notes(g), []); const rad = g.w.objs.get(g.w.quest.radio)!, ops = (): string[] => objOps(g.s, g.actor(p), rad).map(o => o.op); kit(g, p, ['q_coil', 1]); assert.ok(!ops().some(o => /inspect|part|call|radio/.test(o)), ops().join()); p.inv = [];
  const [a, c, d] = [...g.questAt]; for (const [id] of [a, c, d]) assert.ok(!g.open('o' + id)!.some(i => /^q_/.test(String(i.t))) && !g.open('o' + id)!.some(i => i.t === T(a[1]) || i.t === T(c[1]) || i.t === T(d[1]))); g.delObj(c[0]);
  g.s.hour = 30; g['hourN'] = 31; secs(g, 1); rule(g, b, { story: true }); assert.deepEqual(notes(g), placed, 'จดหมายต้องกลับมาครบทุกฉบับ'); assert.ok(ops().includes('inspect')); assert.ok(g.open('o' + a[0])!.some(i => i.t === T(a[1])), 'ตู้ที่เปิดไปแล้วต้องได้ชิ้นส่วนคืน'); assert.ok(g.open('o' + d[0])!.some(i => i.t === T(d[1])));
  const at = [...g.questAt].find(q => q[1] === c[1])!; assert.notEqual(at[0], c[0]); assert.ok(g.w.objs.has(at[0])); assert.ok(g.open('o' + at[0])!.some(i => i.t === T(c[1])), 'ตู้ที่ถูกรื้อต้องย้ายที่ซ่อน');
  // อ่านไปหนึ่งฉบับที่บอกที่อยู่ของฉบับต่อไป แล้วปิดและเปิดอีกครั้ง
  const i = DOCS.findIndex(q => q.at.length && (q.to ?? []).length); const o = [...g.w.objs.values()].find(q => q.t === NOTE && q.v === i)!; g.story.read(p, o); const clue = g.story.marks.filter(m => m[0] === MK.clue); assert.ok(clue.length > 0); rule(g, b, { story: false }); assert.deepEqual(notes(g), []); assert.ok(g.story.docs.some(q => q[0] === i), 'ที่อ่านแล้วต้องไม่หาย');
  const s = new Game('RULE', 1, g.save()); assert.deepEqual(notes(s), [], 'โหลดห้องที่ปิดเนื้อเรื่องต้องไม่วางจดหมายคืน'); rule(g, b, { story: true }); assert.deepEqual(notes(g), placed.filter(q => q !== i)); for (const m of g.story.marks.filter(q => q[0] === MK.clue)) assert.ok([...g.w.objs.values()].some(q => q.t === NOTE && q.v === m[3] && q.x === m[1] && q.z === m[2]), 'หมุดต้องชี้ฉบับที่วางใหม่');
});

test('ปิดเนื้อเรื่องระหว่างรอเฮลิคอปเตอร์: ยกเลิกไม่ให้เกมจบ', () => {
  const { g, b } = room(); g.s.q.parts = 15; g.s.q.eta = g.hour + 1; secs(g, 1); rule(g, b, { story: false }); assert.equal(g.s.q.eta, 0); g.s.hour += 3; secs(g, 100); assert.equal(g.s.q.done, false); assert.ok(!kinds(b, 'end').length);
});

test('จำนวนซอมบี้: ไม่มีเลย น้อยลง เพิ่มกลับ ไม่โผล่ข้างตัว และคนตายไม่ลุกขึ้นมาในเมืองที่ไม่มีซอมบี้', () => {
  const { g, p, b } = room({ zed: 0, ghost: false }); assert.equal(g.zeds.list.length, 0); skip(g, p, 72); assert.equal(g.zeds.list.length, 0, 'เล่นไปสามวันก็ต้องไม่มี'); p.prot = 0; g.hurt(p, 999, 'bite', 'โดนกัด', p.x, p.z); secs(g, 70, true); assert.equal(p.dead, true); assert.equal(g.zeds.list.length, 0); b.cmd({ k: 'respawn', prof: 1 }); secs(g, .2, true);
  rule(g, b, { zed: 1 }); const full = g.zeds.list.length; assert.ok(full > g.zeds.want * .8, `${full}/${g.zeds.want}`); assert.ok(g.zeds.list.every(z => Math.hypot(z.x - p.x, z.z - p.z) > 40), 'เพิ่มแล้วต้องไม่โผล่ใกล้ตัว');
  const near = [...g.zeds.list].sort((x, y) => Math.hypot(x.x - p.x, x.z - p.z) - Math.hypot(y.x - p.x, y.z - p.z)).slice(0, 20).map(z => z.id); rule(g, b, { zed: .35 }); assert.ok(g.zeds.list.length < full * .45 && g.zeds.list.length > full * .25, `${g.zeds.list.length}/${full}`); assert.ok(near.filter(i => g.zeds.by.has(i)).length > 16, 'ต้องเอาตัวที่ไกลออกก่อน');
  g.zeds.list[0].loot = [g.item('rice', 2)]; const id = g.zeds.list[0].id; rule(g, b, { zed: 0 }); assert.equal(g.zeds.list.length, 0); assert.equal(g.zeds.by.size, 0); assert.ok(g.open('c' + id)?.some(i => i.t === T('rice')), 'ของที่ติดตัวซอมบี้ต้องไม่หาย');
});

test('ปิดตัวพิเศษและผี: ตัวที่มีอยู่หายไปและไม่มาอีก', () => {
  const { g, p, b } = room({ ghost: true }); g.s.hour = 10 * 24 + 22; g['hourN'] = 10 * 24 + 23; for (const k of [ZS.brute, ZS.screamer, ZS.crawler, ZS.krasue, ZS.pret]) g.zeds.add(k, p.x + 60, p.z + 60); rule(g, b, { spec: false, ghost: false }); const odd = new Set<number>([ZS.brute, ZS.screamer, ZS.crawler, ZS.krasue, ZS.pret]); assert.ok(!g.zeds.list.some(z => odd.has(z.kind)));
  const n = new Set<number>(); for (let i = 0; i < 4000; i++) n.add(g.zeds.pickKind('street')); assert.ok(![ZS.brute, ZS.screamer, ZS.crawler].some(k => n.has(k))); let gh = 0; for (let i = 0; i < 40; i++) { g.plan.ghost = 0; g.s.hour = 11 * 24 + 22; secs(g, .55, true); if (g.zeds.list.some(z => isGhost(z.kind))) gh++; } assert.equal(gh, 0);
  rule(g, b, { ghost: true, wave: 0 }); for (let i = 0; i < 60 && !gh; i++) { g.plan.ghost = 0; g.s.hour = 12 * 24 + 22; g['hourN'] = 12 * 24 + 23; heal(p); p.prot = g.time + 9; secs(g, .55, true); if (g.zeds.list.some(z => isGhost(z.kind))) gh++; } assert.ok(gh > 0, 'เปิดแล้วต้องกลับมา');
});

test('ไฟฟ้าและน้ำประปา: ไม่มีตั้งแต่แรก ใช้ได้ตลอด และสลับกลางเกม', () => {
  const a = room({ util: 0, zed: 0 }); assert.equal(a.g.s.power, false); assert.equal(a.g.s.water, false); secs(a.g, 2); assert.ok(!bigs(a.b).some(t => /ไฟฟ้าดับ|น้ำประปา/.test(t)), 'ไม่มีมาแต่แรกไม่ต้องประกาศว่าดับ'); rule(a.g, a.b, { util: 1 }); assert.ok(a.g.s.power && a.g.s.water); assert.ok(a.g.plan.powerOff > a.g.hour + 23);
  const { g, p, b } = room({ util: 2, zed: 0, gang: false, wave: 0 }); skip(g, p, 24 * 9, 2); assert.ok(g.s.power && g.s.water); rule(g, b, { util: 1 }); assert.ok(g.s.power && g.s.water, 'เปลี่ยนเป็นดับได้แล้วต้องยังไม่ดับทันที'); skip(g, p, 24 * 5, 2); assert.ok(!g.s.power && !g.s.water); rule(g, b, { util: 2 }); assert.ok(g.s.power && g.s.water); assert.ok(bigs(b).some(t => t.includes('กลับมาแล้ว'))); rule(g, b, { util: 0 }); secs(g, 1); assert.ok(!g.s.power && !g.s.water);
});

test('หิว กระหาย ง่วง: ปิดแล้วไม่ลด ครึ่งหนึ่งลดช้าลง เปิดกลับมาแล้วลดตามเดิม', () => {
  const lose = (o: Partial<Options>): number[] => { const { g, p } = room({ zed: 0, gang: false, ...o }); p.s.hu = p.s.th = p.s.re = 90; for (let i = 0; i < 240; i++) { g.s.hour += .025; secs(g, .5); } return [p.s.hu, p.s.th, p.s.re].map(v => 90 - v); }, one = lose({}), half = lose({ need: .5 }), no = lose({ need: 0 }); assert.deepEqual(no, [0, 0, 0]); one.forEach((v, i) => assert.ok(v > 0 && Math.abs(half[i] / v - .5) < .1, `${half[i]}/${v}`));
  const { g, p, b } = room({ zed: 0 }); p.s.hu = 4; p.s.th = 3; p.s.re = 9; rule(g, b, { need: 0 }); assert.ok(p.s.hu >= 70 && p.s.th >= 70 && p.s.re >= 70);
});

test('ตายแล้วของติดตัวไป: ฟื้นมาถือของเดิม ศพว่าง ส่วนแบบปกติของอยู่ที่ศพ', () => {
  for (const keep of [true, false]) { const { g, p, b } = room({ keep, zed: 0 }); kit(g, p, ['machete', 1], ['cannedfish', 7]); p.eq.main = p.inv[0].u; p.prot = 0; g.hurt(p, 999, 'bite', 'โดนกัด', p.x, p.z); secs(g, 65); assert.ok(p.dead); const c = [...g.corpses.values()].find(q => q.p)!; assert.equal(count(g.open('c' + c.id)!, 'cannedfish'), keep ? 0 : 7);
    b.cmd({ k: 'respawn', prof: 2 }); secs(g, .3); assert.equal(p.dead, false); assert.equal(count(p.inv, 'cannedfish'), keep ? 7 : 0); if (keep) assert.equal(p.inv.find(i => i.u === p.eq.main)?.t, T('machete')); else assert.ok(p.inv.length > 2, 'ต้องได้ของเริ่มต้นตามอาชีพ'); }
  // ตายตอนเปิดกติกานี้ แล้วเพื่อนปิดก่อนฟื้น ของต้องไม่หาย
  const { g, p, b } = room({ keep: true, zed: 0 }), { b: c } = join(g, 'เพื่อน'); kit(g, p, ['cannedfish', 7]); p.prot = 0; g.hurt(p, 999, 'bite', 'โดนกัด', p.x, p.z); secs(g, 65); rule(g, c, { keep: false }); b.cmd({ k: 'respawn', prof: 2 }); secs(g, .3); assert.equal(count(p.inv, 'cannedfish'), 7);
});

test('ฝูงมาหาถึงที่: ปิดแล้วไม่มีทั้งคืนบุกใหญ่และฝูงเล็ก เปิดเฉพาะฝูงเล็กได้ ปิดกลางคืนบุกแล้วฝูงถอย', () => {
  const siege = (b: Bot): Extract<S2C, { k: 'siege' }>['s'] => (kinds(b, 'siege').at(-1) as Extract<S2C, { k: 'siege' }>).s;
  { const { g, p, b } = room({ wave: 0, zed: .35 }); assert.equal(g.base.state().at, 0); skip(g, p, 24 * 9, 1); assert.ok(!bigs(b).some(t => /ฝูง/.test(t)), bigs(b).join('|')); assert.equal(g.plan.sw, 0); }
  { const { g, p, b } = room({ wave: 1, zed: .35 }); skip(g, p, 24 * 9, 1); const L = bigs(b); assert.ok(L.some(t => t === 'ฝูงซอมบี้กำลังมา')); assert.ok(!L.some(t => /ฝูงใหญ่/.test(t)), L.join('|')); }
  { const { g, p, b } = room({ gang: false }); fort(g, [p]); g.s.hour = g.plan.siege + .1; g['hourN'] = Math.ceil(g.s.hour); secs(g, 1.2, true); assert.ok(g.base.on && g.plan.sz.length > 5); const id = [...g.plan.sz]; rule(g, b, { wave: 1 }); assert.equal(g.base.on, false); assert.equal(siege(b).w, 0); assert.equal(siege(b).at, 0); assert.ok(id.every(i => !g.zeds.by.get(i)?.sg)); assert.equal(g.base.tense, false);
    rule(g, b, { wave: 2 }); assert.ok(siege(b).at > g.hour + 25 && Math.abs(siege(b).at % 24 - 20.5) < .01); rule(g, b, { zed: 0 }); assert.equal(siege(b).at, 0); assert.equal(g.zeds.list.length, 0); }
  { const { g, p, b } = room({ gang: false }); fort(g, [p]); g.s.hour = g.plan.siege + .1; g['hourN'] = Math.ceil(g.s.hour); secs(g, 1.2, true); assert.ok(g.plan.sz.length > 5); rule(g, b, { zed: 0 }); assert.equal(g.base.on, false); assert.equal(g.zeds.list.length, 0, 'ปิดซอมบี้กลางคืนบุก ฝูงต้องหายไปด้วย'); }
});

test('ปิดกลุ่มโจรและคนวิทยุ: เรื่องที่ค้างอยู่จบทันที ไม่กลับมาจนกว่าจะเปิด', () => {
  const { g, p, b } = room({ zed: 0 }); fort(g, [p]); g.s.hour = 3 * 24 + 10; g['hourN'] = 83; g.gang.raid = g.hour + .5; g.gang['warned'] = false; for (let i = 0; i < 400 && !g.gang.men.length; i++) { g.s.hour += .02; heal(p); p.prot = g.time + 9; secs(g, .55); } assert.ok(g.gang.men.length > 0, 'ต้องมีคนมาก่อนถึงจะลองปิด');
  rule(g, b, { gang: false }); assert.equal(g.gang.men.length, 0); assert.equal(g.gang.act, null); const s = (kinds(b, 'gang').at(-1) as Extract<S2C, { k: 'gang' }>).s; assert.ok(!s.k && !s.deal && !s.raid); skip(g, p, 24 * 6, 1, () => assert.equal(g.gang.men.length, 0)); rule(g, b, { gang: true }); assert.ok(g.gang.next > g.hour && g.gang.raid > g.hour + 20);
  const q = room({ zed: 0, gang: false }); q.g.s.hour = 34; q.g['hourN'] = 35; q.g.folk.next = 0; secs(q.g, 2); assert.ok(q.g.folk.call); const w = q.g.folk.call!.w; rule(q.g, q.b, { folk: false }); assert.equal(q.g.folk.call, null); assert.equal(q.g.folk.men[w].s, PS.away); skip(q.g, q.p, 24 * 4, 1, () => assert.equal(q.g.folk.call, null)); rule(q.g, q.b, { folk: true }); skip(q.g, q.p, 40, 1); assert.ok(bigs(q.b).filter(t => t === 'มีคนขอความช่วยเหลือ').length >= 2, 'เปิดแล้วต้องมีคนเรียกอีก');
});

test('ปิดน้ำหลาก: น้ำที่ท่วมอยู่ค่อย ๆ ลดจนแห้ง ไม่ท่วมอีก และเปิดกลับมาได้', () => {
  const { g, p, b } = room({ zed: 0, gang: false, folk: false, story: false }); g.flood.s.t0 = 100; g.flood.s.pk = 90; g.s.hour = 100 + 40; g['hourN'] = 141; secs(g, 1); const top = g.flood.tide.l; assert.ok(top > 60, String(top)); rule(g, b, { flood: false }); let was = g.flood.tide.l; assert.ok(Math.abs(was - top) < 6, 'ต้องไม่ลดฮวบ'); skip(g, p, 24 * 4, 1, () => { assert.ok(g.flood.tide.l <= was + .5, 'ต้องลดอย่างเดียว'); was = g.flood.tide.l; }); assert.equal(g.flood.tide.l, LOW); skip(g, p, 24 * 25, 3, () => assert.equal(g.flood.tide.l, LOW)); rule(g, b, { flood: true }); let max = LOW; skip(g, p, 24 * 12, 2, () => { max = Math.max(max, g.flood.tide.l); }); assert.ok(max > 20, `ต้องท่วมอีกได้ ${max}`);
});

test('สร้างฟรี ผักโตเร็ว เรียนรู้เร็ว', () => {
  const { g, p, b } = room({ zed: 0, free: true, grow: 4, xp: 4 }); p.inv = []; p.dInv = true; const [x, z] = open(g, p, 4); b.x = p.x; b.z = p.z; secs(g, .2); const n = g.added.size; b.cmd({ k: 'build', id: 'plot', x: x + 1, z, r: 0, e: 0 }); secs(g, 8); assert.equal(g.added.size, n + 1, told(b).slice(-2).join()); const o = [...g.added.values()].at(-1)!; assert.equal(OBJS[o.t].id, 'plot'); const was = p.xp.fit; g.xp(p, 'fit', 5); assert.equal(p.xp.fit - was, 20);
  rule(g, b, { free: false }); b.cmd({ k: 'build', id: 'plot', x: x - 1, z, r: 0, e: 0 }); secs(g, 8); assert.equal(g.added.size, n + 1, 'ปิดแล้วต้องใช้วัสดุ');
});

test('สร้างฟรี: ตอกไม้ เสริมเหล็ก ซ่อมประตู ไม่ใช้ของ และรื้อแล้วไม่ได้ของคืน', () => {
  const { g, p, b } = room({ zed: 0, free: true }); p.inv = []; p.dInv = true; const [x, z] = open(g, p, 4), e = edgeKey(x, z - 1, false), op = (q: string, t = 5): void => { b.cmd({ k: 'op', o: 'edge', id: e, op: q }); secs(g, t); }; g.setEdge(e, E.pdoor, 0); p.x = x + .5; p.z = z - .3; p.a = Math.PI; b.x = p.x; b.z = p.z; secs(g, .2);
  op('plank'); assert.equal(planksOf(g.w.getS(e)), 1, told(b).slice(-2).join()); op('unplank'); assert.equal(planksOf(g.w.getS(e)), 0); op('metal'); assert.equal(metalOf(g.w.getS(e)), 1); op('unmetal'); assert.equal(metalOf(g.w.getS(e)), 0); for (let i = 0; i < 6; i++) g.hitEdge(e, 11); secs(g, .2); assert.ok(g.s.eh.has(e)); op('mend'); assert.equal(g.s.eh.has(e), false); op('undo'); assert.equal(g.w.getK(e), E.none); assert.deepEqual(p.inv, []);
  g.setEdge(e, E.pdoor, 0); rule(g, b, { free: false }); op('plank'); assert.equal(planksOf(g.w.getS(e)), 0, 'ปิดแล้วต้องมีค้อนกับไม้');
});

test('เป้าหมายของทีม: ตั้ง ขีดว่าเสร็จ ยกขึ้นก่อน ลบ จำกัดจำนวน และอยู่ในเซฟ', () => {
  const { g, b } = room({ zed: 0 }), { b: c } = join(g, 'เพื่อน'), S = (): Extract<S2C, { k: 'board' }>['s'] => (kinds(c, 'board').at(-1) as Extract<S2C, { k: 'board' }>).s, do_ = (q: Bot, m: Record<string, unknown>): void => { q.cmd({ k: 'goal', ...m }); secs(g, .25); };
  do_(b, { a: 'add', t: '  สร้างบ้าน\u202e ริมน้ำ ' }); do_(b, { a: 'add', t: 'หารถ' }); assert.deepEqual(S().g.map(q => q.t), ['สร้างบ้าน ริมน้ำ', 'หารถ']); assert.equal(S().g[0].by, 'ผู้ทดลอง'); do_(c, { a: 'add', t: 'หารถ' }); assert.equal(S().g.length, 2, 'ตั้งซ้ำไม่ได้'); do_(c, { a: 'add', t: '   ' }); assert.equal(S().g.length, 2);
  do_(c, { a: 'top', id: S().g[1].id }); assert.equal(S().g[0].t, 'หารถ'); do_(c, { a: 'done', id: S().g[0].id }); assert.equal(S().g[0].done, 'เพื่อน'); assert.ok(bigs(b).includes('สำเร็จ: หารถ')); do_(b, { a: 'undo', id: S().g[0].id }); assert.equal(S().g[0].done, undefined); do_(b, { a: 'del', id: S().g[0].id }); assert.equal(S().g.length, 1); do_(b, { a: 'del', id: 999 }); do_(b, { a: 'xx', id: S().g[0].id }); assert.equal(S().g.length, 1);
  for (let i = 0; i < 20; i++) do_(b, { a: 'add', t: 'ข้อ ' + i }); assert.equal(S().g.length, GOALS); for (let i = 0; i < 40; i++) { do_(b, { a: 'done', id: S().g.find(q => !q.done)!.id }); do_(b, { a: 'add', t: 'ใหม่ ' + i }); } assert.ok(S().g.length <= 24 && S().g.filter(q => !q.done).length === GOALS); const h = new Game('RULE', 1, g.save()); assert.deepEqual(h.board.state(), g.board.state());
  const d = JSON.parse(g.save()); d.board = { n: 'x', g: [null, { id: 3, t: 'ดี', by: 'ก' }, { id: 'z', t: 5 }], p: [{ id: 4, x: 1e9, z: 5, i: 99, n: 'ไกล' }, 7] }; const k = new Game('RULE', 1, JSON.stringify(d)); assert.ok(k.pls.size > 0, 'กระดานเสียต้องไม่ทำให้ทั้งห้องหาย'); assert.deepEqual(k.board.goals, [{ id: 3, t: 'ดี', by: 'ก' }]); assert.equal(k.board.pins[0].x, MAP - 1); assert.equal(k.board.pins[0].i, 0);
});

test('หมุดบนแผนที่: ปัก แก้ชื่อ เปลี่ยนชนิด ลบ ทุกคนเห็นและคนที่เข้ามาทีหลังได้ครบ', () => {
  const { g, b } = room({ zed: 0 }), do_ = (m: Record<string, unknown>): void => { b.cmd({ k: 'pin', ...m }); secs(g, .25); }; do_({ a: 'add', x: 200.26, z: 300, i: 1 }); do_({ a: 'add', x: 'a', z: 3 }); do_({ a: 'add', x: 250, z: 260, i: 6, n: 'ซอมบี้เพียบ' }); assert.deepEqual(g.board.pins.map(q => [q.x, q.z, q.i, q.n]), [[200.3, 300, 1, 'บ้านเรา'], [250, 260, 6, 'ซอมบี้เพียบ']]);
  const id = g.board.pins[0].id; do_({ a: 'set', id, n: 'บ้านริมคลอง' }); do_({ a: 'set', id, i: 2 }); assert.deepEqual([g.board.pins[0].n, g.board.pins[0].i], ['บ้านริมคลอง', 2]); const { b: c } = join(g, 'เพื่อน'); assert.equal((kinds(c, 'board').at(-1) as Extract<S2C, { k: 'board' }>).s.p.length, 2); do_({ a: 'del', id }); assert.equal(g.board.pins.length, 1); for (let i = 0; i < 40; i++) do_({ a: 'add', x: 10 + i, z: 20 }); assert.equal(g.board.pins.length, PINS); const h = new Game('RULE', 1, g.save()); assert.deepEqual(h.board.pins, g.board.pins);
});

test('เรียกฝูงมาเอง: ต้องอยู่ที่ฐาน มาตามจำนวนระลอก ไม่กระทบคืนบุกใหญ่ ใช้ได้แม้เมืองไม่มีซอมบี้', () => {
  const { g, p, b } = room({ zed: 0, gang: false, folk: false }); b.cmd({ k: 'horde', n: 2 }); secs(g, .2, true); assert.equal(g.base.on, false, 'ไม่มีธงฐานเรียกไม่ได้'); fort(g, [p]); const x = p.x; p.x += 60; b.cmd({ k: 'horde', n: 2 }); secs(g, .2, true); assert.equal(g.base.on, false); p.x = x; b.cmd({ k: 'horde', n: 2 }); secs(g, 1, true);
  const st = (): Extract<S2C, { k: 'siege' }>['s'] => (kinds(b, 'siege').at(-1) as Extract<S2C, { k: 'siege' }>).s; assert.equal(st().own, 2); assert.equal(st().w, 0); assert.ok(st().d >= 0); assert.equal(g.zeds.list.length, 0); secs(g, 25, true); assert.equal(st().w, 1); const n = g.plan.sz.length; assert.ok(n >= 6 && n < 40, String(n)); const c = [p.x, p.z]; const d0 = g.zeds.list.map(z => Math.hypot(z.x - c[0], z.z - c[1])); assert.ok(Math.min(...d0) > 20); secs(g, 9, true); const d1 = g.zeds.list.filter(z => z.sg).map(z => Math.hypot(z.x - c[0], z.z - c[1])); assert.ok(d1.reduce((q, v) => q + v, 0) / d1.length < d0.reduce((q, v) => q + v, 0) / d0.length - 4, 'ต้องเดินมาหาฐาน');
  const kill = (): void => { for (const z of [...g.zeds.list]) g.zeds.kill(z, p, 'melee'); }; kill(); secs(g, 10, true); assert.equal(st().w, 2, 'เก็บหมดเร็วระลอกต่อไปมาเร็ว'); const h = new Game('RULE', 1, g.save()); assert.equal(h.plan.own, 2); assert.equal(h.plan.sz.length, g.plan.sz.length); kill(); secs(g, 1, true); assert.equal(st().own, undefined); assert.equal(g.base.on, false); assert.ok(bigs(b).includes('เอาอยู่!')); assert.equal(g.plan.sn, 0, 'ไม่นับเป็นคืนบุกใหญ่'); assert.equal(g.zeds.list.length, 0);
  b.cmd({ k: 'horde', n: 1 }); secs(g, 27, true); assert.ok(g.plan.sz.length > 0); g.base.fall(g.base.flag!); secs(g, 1, true); assert.equal(g.base.on, false); assert.equal(g.zeds.list.length, 0, 'เมืองไม่มีซอมบี้ แพ้แล้วฝูงต้องหายไป'); assert.ok(bigs(b).includes('ฐานแตกแล้ว!'));
});

test('จุดเริ่มของห้องที่เปิดไว้ก่อนแผนที่ใหญ่ขึ้นอยู่ที่เดิม', () => {
  const was: Record<number, [number, number][]> = { 77: [[245.5, 453.5], [443.5, 427.5], [78.5, 176.5]], 901: [[269.5, 430.5], [450.5, 493.5], [86.5, 177.5]], 1234: [[303.5, 449.5], [447.5, 482.5], [80.5, 178.5]], 42: [[190.5, 449.5], [444.5, 460.5], [85.5, 179.5]], 3: [[284.5, 446.5], [442.5, 413.5], [87.5, 177.5]] };
  for (const [seed, L] of Object.entries(was)) L.forEach(([x, z], i) => { const w = generate(+seed); startAt(w, i + 1, +seed); assert.deepEqual([w.spawn.x, w.spawn.z], [x, z], `เมือง ${seed} จุดเริ่ม ${STARTS[i + 1].n}`); });
});
test('บ้านเริ่มต้นไม่มีประตูล็อก ทุกเมืองทุกจุดเริ่ม', () => {
  let had = 0; for (let seed = 500; seed < 516; seed++) { const w = generate(seed); for (let k = 1; k < STARTS.length; k++) {
    const N = w.sN.slice(), W = w.sW.slice(); startAt(w, k, seed); const B = w.buildings[w.spawn.b - 1]; for (let z = B.z; z <= B.z + B.d; z++) for (let x = B.x; x <= B.x + B.w; x++) { const i = idx(x, z); for (const [t, was, now] of [[w.kN, N, w.sN], [w.kW, W, w.sW]]) if (t[i] === E.door) { assert.ok(!(now[i] & ES.locked), `เมือง ${seed} ${STARTS[k].n} ประตูล็อก`); if (was[i] & ES.locked) had++; } }
  } } assert.ok(had > 2, `เคยล็อกแค่ ${had} บาน ข้อนี้แทบไม่ได้ทดสอบอะไร`);
});
test('เลือกจุดเริ่มต้นได้: อยู่ในบ้านของพื้นที่นั้น เดินออกไปถึงถนนได้ ไม่มีซอมบี้ใกล้ตัว และจำได้หลังโหลด', () => {
  for (const seed of [3, 77, 901, 20260]) for (let k = 0; k < STARTS.length; k++) {
    const { g, p, b } = room({ home: k }, seed), w = g.w, s = w.spawn, B = w.buildings[s.b - 1]; assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 3, `${seed}/${k} คนแรกต้องอยู่ที่จุดเริ่ม`); assert.equal(w.bld[idx(Math.floor(p.x), Math.floor(p.z))], s.b, 'ต้องอยู่ในบ้าน');
    if (!k) { const o = generate(seed); assert.deepEqual(s, o.spawn, 'ตัวอำเภอต้องเริ่มที่เดิม'); } else assert.ok([/./, /^farm/, /^fisher$/, /^ranger$/, /^house/, /^fisher$/][k].test(B.kind), `${seed}/${k} ${B.kind}`);
    const c = generate(seed); startAt(c, k, seed); startAt(c, k, seed); assert.deepEqual(c.spawn, s, 'หน้าเว็บต้องได้จุดเดียวกัน'); const l = c.places.filter(q => q.k === 'home'); assert.equal(l.length, 1); assert.deepEqual([l[0].x, l[0].z], [s.x, s.z]);
    assert.ok(g.zeds.list.every(z => Math.hypot(z.x - s.x, z.z - s.z) > 12), `${seed}/${k} มีซอมบี้ใกล้จุดเริ่ม`); const f = g.zeds.flows.big(p.x, p.z, g.time); let road = 0; for (let z = -70; z <= 70; z++) for (let x = -70; x <= 70; x++) { const X = Math.floor(s.x) + x, Z = Math.floor(s.z) + z; if (X > 0 && Z > 0 && X < MAP && Z < MAP && w.floor[idx(X, Z)] === FL.asphalt && f.at(X, Z) < 60000) road++; } assert.ok(road > 0, `${seed}/${k} เดินไปถนนไม่ได้`);
    const { p: q } = join(g, 'เพื่อน'); assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 6, 'เพื่อนต้องเกิดข้างกัน'); rule(g, b, { home: (k + 1) % STARTS.length }); assert.equal(g.opt.home, k, 'เปลี่ยนกลางเกมไม่ได้'); const h = new Game('RULE', 1, g.save()); assert.deepEqual(h.w.spawn, s);
  }
});
test('กติกาในเซฟทุกรุ่น: ห้องรุ่นแรกยังมีเนื้อเรื่อง ข้อที่เพิ่มทีหลังตามแบบเมืองเดิม และข้อที่ปรับเองไม่โดนแก้', () => {
  assert.deepEqual(oldOpt({ diff: 1, infect: true, dayMin: 30, loot: 1 }), DEFAULTS, 'ห้องก่อนมีกติกาเมืองต้องเล่นตามเนื้อเรื่องต่อ'); assert.equal(oldOpt({}).story, true); assert.equal(oldOpt({ diff: 0, infect: false, dayMin: 60, loot: 1.6 }).story, true);
  for (const p of PRESETS) { const now = presetOpt(p, 45), { grab, turf, roam, ...was } = now; assert.deepEqual(oldOpt(was), now, `แบบ${p.n}ก่อนมีสามข้อใหม่`); assert.deepEqual(oldOpt(now), now); void [grab, turf, roam]; }
  const farm = presetOpt(PRESETS.find(p => p.id === 'farm')!), { grab: _g, turf: _t, roam: _r, ...mine } = { ...farm, zed: .5 }; const o = oldOpt(mine); assert.equal(o.zed, .5); assert.deepEqual([o.grab, o.turf, o.roam], [true, true, true], 'ปรับเองจนไม่ตรงแบบไหน ใช้ค่าตั้งต้น'); assert.equal(oldOpt({ ...farm, turf: true }).turf, true); void [_g, _t, _r];
});
