/** กล้องส่องทางไกล เสื้อคลุมกลิ่นซอมบี้ กล้องมองกลางคืน และโดรน */
import './seed';
import test from 'node:test';
import assert from 'node:assert/strict';
import { die } from '../src/server/fight';
import { Game } from '../src/server/game';
import type { Pl, Zed } from '../src/server/types';
import { ACT3 } from '../src/shared/gear/acts';
import { FLY, LOOK, SMELL } from '../src/shared/gear/scout';
import { WK } from '../src/shared/body';
import { MAP, angTo } from '../src/shared/const';
import { encodeMove, PF } from '../src/shared/net';
import { PROFS } from '../src/shared/recipes';
import { T, def } from '../src/shared/items';
import { corpseOps } from '../src/shared/state';
import { ZS } from '../src/shared/zombies';
import type { Bot } from './bots';
import { heal, join, kit, open, secs, solo } from './kit';

const told = (b: Bot): string[] => b.msgs.flatMap(m => (m.k === 'msg' ? [m.m] : [])), gears = (b: Bot, o: string): { on?: boolean; n?: number; l?: number[]; s?: string }[] => b.msgs.flatMap(m => (m.k === 'gear' && m.o === o ? [m] : []));
const run = (g: Game, s: number, each?: () => void): void => { for (let i = 0; i < Math.round(s * 20); i++) { each?.(); g.tick(); } };
/** ซอมบี้หนึ่งตัวห่างจากคน dx,dz ยืนเฉย ๆ */
const zed = (g: Game, p: Pl, dx: number, dz: number, o: Partial<Zed> = {}, kind = 0): Zed => { const z = g.zeds.add(kind, p.x + dx, p.z + dz, { st: 0, hp: 62, sp: 1, cd: 99, ...o }); z.a = angTo(-dx, -dz); return z; };
/** คนเดียวกลางที่โล่ง เลือดเต็ม ไม่มีซอมบี้อื่น */
function yard(R = 9): { g: Game; p: Pl; b: Bot } { const r = solo(0); open(r.g, r.p, R); r.g.s.hour = 34; r.p.prot = 0; heal(r.p); r.g.gang.update = () => { /* ไม่ให้โจรมากวน */ }; for (const z of [...r.g.zeds.list]) r.g.zeds.drop(z); r.b.x = r.p.x; r.b.z = r.p.z; run(r.g, .1); return r; }
const look = (b: Bot, p: Pl, dx: number, dz: number, on?: boolean): void => b.cmd({ k: 'gear', o: 'look', ...(on === undefined ? {} : { on }), x: p.x + dx, z: p.z + dz });

test('ส่องกล้อง: เห็นฝูงที่อยู่ไกลและตัวที่อยู่ข้างหลังพร้อมกัน จุดที่มองไม่เกินกำลังกล้อง', () => {
  const { g, p, b } = yard(); const far = zed(g, p, 60, 0, { sp: 0 }), back = zed(g, p, -20, 0, { sp: 0 }); run(g, .2); assert.ok(!b.snap!.zs.some(z => z.id === far.id), 'ปกติมองไม่ถึง');
  look(b, p, 40, 0, true); run(g, .2); assert.ok(told(b).some(m => m.includes('ไม่มีกล้อง')), 'ไม่มีกล้องต้องบอก'); assert.equal(gears(b, 'look').at(-1)?.on, false); assert.equal(g.gear!.eye(p), undefined);
  kit(g, p, ['binocs', 1]); look(b, p, 400, 0, true); run(g, .2); const e = g.gear!.eye(p)!; assert.ok(Math.abs(Math.hypot(e[0] - p.x, e[1] - p.z) - LOOK.R / 2) < .01, 'มองเกินระยะไม่ได้'); assert.ok(b.snap!.zs.some(z => z.id === far.id), 'เห็นตัวที่อยู่ไกล'); assert.ok(b.snap!.zs.some(z => z.id === back.id), 'ยังได้ข้อมูลตัวข้างหลัง');
  assert.equal(b.snap!.ps.find(q => q.id === p.id)!.act & 63, ACT3.look, 'คนอื่นเห็นท่าส่องกล้อง'); const x = p.x; b.send(encodeMove(p.x + .3, p.z, 1.2, 0)); run(g, .1); assert.equal(p.x, x, 'ตัวไม่เดินระหว่างส่อง'); assert.ok(Math.abs(p.a - 1.2) < .02, 'หันตามที่มอง');
  look(b, p, 0, 0, false); run(g, .1); assert.equal(g.gear!.eye(p), undefined); assert.equal(g.gear!.act(p), 0); b.send(encodeMove(p.x + .3, p.z, 1.2, 0)); run(g, .1); assert.ok(p.x > x, 'เลิกส่องแล้วเดินได้');
});

test('ส่องกล้อง: ซอมบี้ใกล้ตัวยังทำร้ายได้ เตือนก่อน แล้วหลุดจากกล้องเมื่อโดน', () => {
  const { g, p, b } = yard(); kit(g, p, ['binocs', 1]); look(b, p, 30, 0, true); run(g, .2); assert.ok(g.gear!.eye(p)); zed(g, p, -5, 0, { cd: 0, sp: 1.4 }); const hp = p.s.hp; let warned = false; run(g, 14, () => { if (gears(b, 'near').some(m => (m.n ?? 0) > 0)) warned = true; if (p.s.hp < hp || g.combat.holds.has(p.id)) return; });
  assert.ok(warned, 'เตือนว่ามีตัวเข้ามาใกล้'); assert.ok(p.s.hp < hp || p.s.w.length || p.dead || p.down, 'โดนเล่นงานได้ตามปกติ'); assert.equal(g.gear!.eye(p), undefined, 'โดนแล้วหลุดจากกล้อง'); assert.equal(gears(b, 'look').at(-1)?.on, false);
  const n = gears(b, 'look').length; look(b, p, 20, 0); run(g, .1); assert.equal(g.gear!.eye(p), undefined, 'ข้อความเลื่อนที่ค้างในสายไม่ทำให้ส่องใหม่'); assert.equal(gears(b, 'look').length, n);
});

test('ส่องกล้อง: จะตี ทำงานอื่น หรือวางกล้องลง เลิกส่องทันที คุยได้ตามปกติ', () => {
  const { g, p, b } = yard(); kit(g, p, ['binocs', 1], ['water', 1]); const go = (): void => { look(b, p, 20, 0, true); run(g, .1); assert.ok(g.gear!.eye(p)); };
  go(); b.cmd({ k: 'chat', m: 'เห็นฝูงใหญ่' } as never); run(g, .1); assert.ok(g.gear!.eye(p), 'คุยไม่หลุด'); b.cmd({ k: 'atk', a: 0 }); run(g, .1); assert.equal(g.gear!.eye(p), undefined, 'จะตีก็เลิกส่อง'); run(g, 2);
  go(); b.cmd({ k: 'drop', u: p.inv.find(i => i.n === 1)!.u, n: 1 } as never); run(g, .2); assert.equal(g.gear!.eye(p), undefined, 'วางของก็เลิกส่อง'); kit(g, p, ['binocs', 1]); go(); b.cmd({ k: 'dodge', a: 0 }); run(g, .1); assert.equal(g.gear!.eye(p), undefined, 'หลบก็เลิกส่อง');
});

/** ใส่เสื้อคลุมที่ทาเลือดแล้ว c % */
function cloaked(c = 100): ReturnType<typeof yard> { const r = yard(12); kit(r.g, r.p, ['zcloak', 1]); r.p.inv[0].c = c; r.p.eq.body = r.p.inv[0].u; r.g.s.rain = 0; r.g.zeds.noise = () => { /* ฝีเท้าเรียกมันมาชนตัวได้ แต่ข้อนี้ดูแค่การมองเห็น */ }; run(r.g, 1.1); return r; }
/** เดินไปทางขวาทีละก้าว ความเร็ว v เมตรต่อวินาที */
const walk = (g: Game, p: Pl, b: Bot, s: number, v: number, fl = 0, each?: () => void): void => { const x0 = p.x; let t = 0; run(g, s, () => { t += .05; const x = x0 + Math.sin(t * v / 3) * 3; b.send(encodeMove(x, p.z, 1.57, fl)); each?.(); }); };

test('เสื้อคลุม: ทาจากศพซอมบี้ได้เต็ม ศพคนทาไม่ได้ และหมดเองใน 4–5 ชั่วโมงเกม', () => {
  const { g, p, b } = yard(); kit(g, p, ['zcloak', 1]); assert.equal(p.inv[0].c, 0, 'เริ่มจากไม่มีกลิ่น'); p.eq.body = p.inv[0].u; const z = zed(g, p, 1, 0); g.zeds.kill(z, null, ''); run(g, .1); const c = [...g.corpses.values()].at(-1)!; const me = { inv: p.inv, prof: PROFS[p.prof], xp: p.xp, pk: p.pk }; assert.ok(corpseOps(g.s, me, c).some(o => o.op === 'smear' && o.ok)); assert.ok(!corpseOps(g.s, me, { ...c, p: { name: 'ก', prof: 0, look: { skin: 0, hair: 0, style: 0 } } as never }).some(o => o.op === 'smear'), 'ศพคนไม่มีกลิ่นนี้');
  b.cmd({ k: 'op', o: 'corpse', id: c.id, op: 'smear' }); run(g, SMELL.JOB + .3); assert.ok(p.inv[0].c! > 99, 'เต็มหลอด'); assert.ok((gears(b, 'smell').at(-1)?.n ?? 0) >= 99); assert.deepEqual(gears(b, 'stain').at(-1)?.l, [p.id]); const h0 = g.hour; g.s.rain = 0; let h1 = 0; run(g, 500, () => { g.s.rain = 0; heal(p); if (!h1 && !p.inv[0].c) h1 = g.hour; }); assert.ok(h1 - h0 > 4 && h1 - h0 < 5, `จางหมดใน ${(h1 - h0).toFixed(2)} ชม.`); assert.equal(gears(b, 'smell').at(-1)?.n, 0); assert.ok(p.inv[0], 'เสื้อยังอยู่ ทาใหม่ได้');
});

test('เสื้อคลุม: ฝนชะหมดเร็วเมื่ออยู่กลางแจ้ง ลงน้ำหมดทันที', () => {
  const { g, p, b } = cloaked(); let s = 0; g.gear!.update = (u => dt => { u.call(g.gear, dt); g.s.rain = 1; })(g.gear!.update); run(g, 60, () => { g.s.rain = 1; if (p.inv[0].c) s += .05; }); assert.ok(s > 15 && s < 45, `กลางฝนหนักหมดใน ${s.toFixed(0)} วินาที`); assert.ok(told(b).some(m => m.includes('ฝนชะ')));
  p.inv[0].c = 100; const wet = g.w.isWater; g.w.isWater = () => true; run(g, 1.1); g.w.isWater = wet; assert.equal(p.inv[0].c, 0); assert.ok(told(b).some(m => m.includes('น้ำชะ')));
});

test('เสื้อคลุม: ซอมบี้มองไม่ออก แต่วิ่ง ตี หรือตะโกนแล้วรู้ตัว เงียบไปพักหนึ่งก็หลงกลิ่นอีก', () => {
  const { g, p, b } = cloaked(), z = zed(g, p, 4, 0, { sp: 0 }); g.gear!.scout.dice = () => 1; run(g, 3); assert.equal(z.tgt, 0, 'ยืนอยู่ตรงหน้ายังไม่รู้'); assert.ok(gears(b, 'smell').at(-1)?.on);
  b.cmd({ k: 'atk', a: 0 }); run(g, 1); assert.equal(z.tgt, p.id, 'ตีแล้วรู้ตัว'); assert.equal(gears(b, 'smell').at(-1)?.on, false); z.x = p.x + 7; run(g, SMELL.LOUD + 10); assert.equal(z.tgt, 0, 'อยู่เฉย ๆ และห่างพอ มันหลงกลิ่นไปเอง');
  z.x = p.x + 4; run(g, 2); assert.equal(z.tgt, 0); walk(g, p, b, 1.5, 4.2, PF.run); assert.equal(z.tgt, p.id, 'วิ่งแล้วรู้ตัว'); z.x = p.x + 8; z.tgt = 0; z.mem = 0; run(g, SMELL.LOUD + 2); p.vo = 1; p.vox = 3; p.voxT = g.time + 2; z.x = p.x + 4; run(g, 1); assert.equal(z.tgt, p.id, 'ตะโกนแล้วรู้ตัว');
  p.vox = 0; z.x = p.x + 2; z.z = p.z; run(g, SMELL.LOUD + 6, () => { z.wx = z.x; z.wz = z.z; }); assert.equal(z.tgt, p.id, 'ตัวที่ไล่อยู่ใกล้ ๆ ไม่หลงกลิ่นจนกว่าจะทิ้งห่าง'); p.eq.body = 0; run(g, .6); assert.equal(g.gear!.hide(p, z), false, 'ถอดแล้วไม่มีผล');
});

test('เสื้อคลุม: เดินเฉียดเสี่ยง ย่องไม่เสี่ยง ตัวกรีดร้องกับผีไม่หลงกลิ่น ตัวคลานรู้เมื่อใกล้', () => {
  const { g, p, b } = cloaked(), z = zed(g, p, .7, 0, { sp: 0 }); let dice = 1; g.gear!.scout.dice = () => dice; run(g, 1); assert.equal(z.tgt, 0); dice = 0; walk(g, p, b, 1, 1, PF.sneak, () => { z.x = p.x + .7; }); assert.equal(z.tgt, 0, 'ย่องแล้วปลอดภัย'); walk(g, p, b, 1, 2, 0, () => { z.x = p.x + .7; }); assert.equal(z.tgt, p.id, 'เดินเฉียดแล้วโดนจับได้'); assert.ok(told(b).some(m => m.includes('ได้กลิ่นคน')));
  g.zeds.drop(z); dice = 1; run(g, SMELL.LOUD + 1); const at = (k: number, d: number): boolean => { const q = zed(g, p, d, 0, { sp: 0 }, k), r = g.gear!.hide(p, q); g.zeds.drop(q); return r; }; assert.ok(at(0, 1.5) && at(ZS.brute, 1.5) && at(ZS.soldier, 1.5)); assert.equal(at(ZS.screamer, 6), false); assert.equal(at(ZS.crawler, 1.5), false); assert.equal(at(ZS.crawler, 4), true);
});

test('เสื้อคลุม: มีแผลเปิดต้องกดซ้ำก่อนทา เสี่ยงติดเชื้อเฉพาะห้องที่เปิดไว้', () => {
  for (const infect of [true, false]) {
    const { g, p, b } = yard(); g.opt.infect = infect; kit(g, p, ['zcloak', 1]); p.eq.body = p.inv[0].u; g.gear!.scout.dice = () => 0; const z = zed(g, p, 1, 0); g.zeds.kill(z, null, ''); run(g, .1); const c = [...g.corpses.values()].at(-1)!; p.s.w = [{ k: WK.cut, p: 2, q: 0, i: 0, h: 0 } as never]; const go = (): void => { b.cmd({ k: 'op', o: 'corpse', id: c.id, op: 'smear' }); run(g, .1); };
    go(); if (infect) { assert.equal(p.job, null, 'ครั้งแรกเตือนก่อน'); assert.ok(told(b).some(m => m.includes('อาจติดเชื้อ'))); assert.equal(p.infected, false); go(); } assert.ok(p.job); run(g, SMELL.JOB + .2); assert.equal(p.inv[0].c! > 99, true); assert.equal(p.infected, infect, infect ? 'ดวงแย่สุดก็ติดเชื้อ' : 'ห้องนี้ไม่มีการติดเชื้อ');
  }
  const { g, p, b } = cloaked(); g.opt.infect = true; g.gear!.scout.dice = () => 0; p.s.w = [{ k: WK.cut, p: 2, q: 0, i: 0, h: 0 } as never]; run(g, 1); assert.ok(told(b).some(m => m.includes('รีบพันแผล')), 'เตือนก่อน'); assert.equal(p.infected, false); run(g, 12); assert.equal(p.infected, true, 'ปล่อยไว้นานก็เสี่ยง');
});

test('เสื้อคลุม: เดินผ่านกลางฝูงสิบสองตัว ทาเลือดแล้วรอด ไม่ทาโดนรุม', () => {
  const cross = (c: number, v: number, fl: number): number => {
    const r = yard(12), { g, p, b } = r; kit(g, p, ['zcloak', 1]); p.inv[0].c = c; p.eq.body = p.inv[0].u; run(g, 1.1); const x0 = p.x, z0 = p.z; g.combat.dice = () => 1; for (let i = 0; i < 12; i++) zed(g, p, 4 + (i % 4) * 1.7, (Math.floor(i / 4) - 1) * 1.9 + (i % 2 ? .5 : -.4), { cd: 0 });
    let x = x0; run(g, 13 / v, () => { x += v * .05; heal(p); b.send(encodeMove(x, z0, 1.57, fl)); if (p.s.hp < 100) p.kills++; }); return b.msgs.filter(m => m.k === 'fx' && m.t === 'hurt').length + p.kills;
  };
  const bare = cross(0, 1.3, PF.sneak), sneak = cross(100, 1.3, PF.sneak), slow = cross(100, 2, 0); console.log(`# โดนตี: ไม่ทา ${bare} · ย่องทาแล้ว ${sneak} · เดินทาแล้ว ${slow}`); assert.ok(bare > 0, 'ไม่ทาต้องโดน'); assert.equal(sneak, 0, 'ย่องผ่านได้ไม่โดน'); assert.ok(slow <= bare, 'เดินปกติเสี่ยงบ้าง');
});

test('กล้องมองกลางคืน: สวมให้เอง ไฟฉายดับ ใช้ถ่านราวหนึ่งคืน หมดแล้วปิดเอง ชาร์จแล้วใช้ต่อได้', () => {
  const { g, p, b } = yard(); g.s.hour = 42.5; b.cmd({ k: 'gear', o: 'nv', on: true }); run(g, .1); assert.ok(told(b).some(m => m.includes('ไม่มีกล้องมองกลางคืน'))); assert.equal(gears(b, 'nv').at(-1)?.on, false);
  kit(g, p, ['nvg', 1], ['flashlight', 1], ['battery', 4]); const it = p.inv[0]; p.eq.main = p.inv[1].u; b.cmd({ k: 'light' }); run(g, .1); assert.equal(p.light, true); b.cmd({ k: 'gear', o: 'nv', on: true }); run(g, .2); assert.equal(gears(b, 'nv').at(-1)?.on, true); assert.equal(p.eq.head, it.u, 'สวมให้เอง'); assert.equal(p.light, false, 'ไฟฉายดับ ซอมบี้จึงไม่เห็นแสง'); assert.deepEqual(gears(b, 'nvs').at(-1)?.l, [p.id]);
  const h0 = g.hour; let h1 = 0; run(g, 1100, () => { g.s.rain = 0; heal(p); if (g.zeds.list.length) for (const z of [...g.zeds.list]) g.zeds.drop(z); if (!h1 && !(it.c! > 0)) h1 = g.hour; if (b.msgs.length > 2000) b.msgs = b.msgs.filter(m => m.k === 'msg' || m.k === 'gear'); }); assert.ok(h1 - h0 > 10 && h1 - h0 < 13.5, `อยู่ได้ ${(h1 - h0).toFixed(1)} ชม.`); assert.equal(gears(b, 'nv').at(-1)?.on, false); assert.ok(told(b).some(m => m.includes('ใกล้หมด')) && told(b).some(m => m.includes('หมดแล้ว'))); assert.ok(p.inv.includes(it), 'หมดถ่านแล้วกล้องยังอยู่');
  b.cmd({ k: 'gear', o: 'nv', on: true }); run(g, .1); assert.equal(gears(b, 'nv').at(-1)?.on, false, 'ไม่มีถ่านเปิดไม่ได้'); b.cmd({ k: 'use', u: p.inv.find(i => def(i.t).id === 'battery')!.u }); run(g, 3); assert.ok(it.c! > 20, `ใส่ถ่านแล้วเหลือ ${it.c}`); b.cmd({ k: 'gear', o: 'nv', on: true }); run(g, .1); assert.equal(gears(b, 'nv').at(-1)?.on, true);
  b.cmd({ k: 'eq', s: 'head', u: 0 }); run(g, .7); assert.equal(gears(b, 'nv').at(-1)?.on, false, 'ถอดแล้วปิด');
});

test('กล้องมองกลางคืน: ล้ม ตาย หรือหลุดจากเกมแล้วปิด ของไม่หาย', () => {
  const { g, p, b } = yard(); kit(g, p, ['nvg', 1]); const u = p.inv[0].u, on = (): void => { b.cmd({ k: 'gear', o: 'nv', on: true }); run(g, .1); assert.equal(gears(b, 'nv').at(-1)?.on, true); }; on(); g.gear!.drop(p, 'down'); run(g, .1); assert.equal(gears(b, 'nv').at(-1)?.on, false); on(); g.gear!.drop(p, 'hurt'); run(g, .1); assert.equal(gears(b, 'nv').at(-1)?.on, true, 'โดนตีไม่ปิด'); g.gear!.drop(p, 'gone'); run(g, .1); assert.deepEqual(gears(b, 'nvs').at(-1)?.l, []); assert.ok(p.inv.some(i => i.u === u));
});

/** โดรนทั้งหมดในโลก: ในกระเป๋าทุกคน บนพื้น ในที่เก็บและในศพ */
const drones = (g: Game): number => { const n = (L: Iterable<{ t: number; n: number }>): number => [...L].reduce((a, i) => a + (i.t === T('drone') ? i.n : 0), 0); return [...g.pls.values()].reduce((a, p) => a + n(p.inv), 0) + n(g.items.values()) + [...g.conts.values()].reduce((a, c) => a + n(c), 0); };
/** คนเดียวกลางที่โล่ง ปล่อยโดรนแล้ว บินไปทางขวา far เมตร */
function flying(far = 0): ReturnType<typeof yard> & { fly: (x: number, z: number, s: number) => void } {
  const r = yard(12), { g, p, b } = r; kit(g, p, ['drone', 1], ['water', 1]); g.s.rain = 0; b.cmd({ k: 'gear', o: 'drup', id: p.inv[0].u }); run(g, .1); let x = p.x, z = p.z; const fly = (X: number, Z: number, s: number): void => { let t = 0; run(g, s, () => { t += .05; const dx = X - x, dz = Z - z, d = Math.hypot(dx, dz), m = Math.min(d, FLY.V * .05); if (d > .01) { x += dx / d * m; z += dz / d * m; } if (t > .19) { t = 0; b.cmd({ k: 'gear', o: 'drpos', x, z, a: 1.57 }); } }); }; if (far) fly(p.x + far, p.z, far / FLY.V + .5); return { ...r, fly };
}
const inAir = (b: Bot): number[] => gears(b, 'dr').at(-1)?.l ?? [];

test('โดรน: ปล่อยได้เฉพาะกลางแจ้งและมีถ่าน ออกจากกระเป๋าไปบิน เห็นฝูงไกล เรียกกลับมาได้ชิ้นเดิม', () => {
  const { g, p, b } = yard(12), up = (): void => { b.cmd({ k: 'gear', o: 'drup' }); run(g, .1); }; up(); assert.ok(told(b).at(-1)!.includes('ไม่มีโดรน')); kit(g, p, ['drone', 1]); p.inv[0].c = 5; up(); assert.ok(told(b).at(-1)!.includes('ถ่านโดรน')); p.inv[0].c = 100; const w = g.w.indoor; g.w.indoor = () => 3; up(); g.w.indoor = w; assert.ok(told(b).at(-1)!.includes('กลางแจ้ง')); assert.equal(gears(b, 'drone').at(-1)?.on, false); assert.equal(p.inv.length, 1);
  const f = flying(70), q = f.p, far = zed(f.g, q, 78, 6, { sp: 0 }); run(f.g, .3); assert.equal(drones(f.g), 0, 'บินอยู่จึงไม่อยู่ในกระเป๋า'); assert.ok(f.b.snap!.zs.some(z => z.id === far.id), 'เห็นตัวที่อยู่ไกล 78 เมตร'); assert.equal(f.b.snap!.ps.find(r => r.id === q.id)!.act & 63, ACT3.pilot); const x = q.x; f.b.send(encodeMove(q.x + .4, q.z, 1, 0)); run(f.g, .1); assert.equal(q.x, x, 'คนบังคับยืนอยู่กับที่'); const l = inAir(f.b); assert.ok(Math.abs(l[1] - q.x - 70) < 3, `อยู่ห่าง ${l[1] - q.x}`);
  f.b.cmd({ k: 'gear', o: 'drhome' }); run(f.g, .1); f.b.send(encodeMove(q.x + .1, q.z, 1, 0)); run(f.g, .1); assert.ok(q.x > x, 'ปล่อยรีโมตแล้วเดินได้ทันที'); run(f.g, 70 / FLY.BACK + 1); assert.equal(drones(f.g), 1); assert.ok(q.inv.some(i => i.t === T('drone') && i.c! < 100 && i.c! > 80)); assert.deepEqual(inAir(f.b), []);
});

test('โดรน: เซิร์ฟเวอร์จำกัดความเร็วและระยะ เสียงใบพัดล่อซอมบี้ไปหา', () => {
  const { g, p, b, fly } = flying(); b.cmd({ k: 'gear', o: 'drpos', x: p.x + 60, z: p.z, a: 0 }); run(g, .3); assert.ok(inAir(b)[1] - p.x < 5, 'วาร์ปไม่ได้'); for (let i = 0; i < 60; i++) b.cmd({ k: 'gear', o: 'drpos', x: p.x + 60, z: p.z, a: 0 }); run(g, .3); assert.ok(inAir(b)[1] - p.x < 9, 'ส่งถี่ก็ไม่เร็วขึ้น'); b.cmd({ k: 'gear', o: 'drpos', x: NaN, z: Infinity } as never); b.cmd({ k: 'gear', o: 'drpos', x: 'ก', z: null } as never); run(g, .1); assert.ok(Number.isFinite(inAir(b)[1]));
  fly(p.x + 200, p.z, 14); assert.ok(Math.hypot(inAir(b)[1] - p.x, inAir(b)[2] - p.z) < FLY.R + .2, 'ไม่ไกลเกินสัญญาณ'); const z = g.zeds.add(0, inAir(b)[1] + 9, inAir(b)[2], { st: 0, hp: 62, sp: 1, cd: 99 }); z.mem = 0; run(g, FLY.EVERY + .5); assert.ok(z.mem > 0, 'ได้ยินเสียงใบพัด'); assert.ok(Math.hypot(z.gx - inAir(b)[1], z.gz - inAir(b)[2]) < 4, 'เดินไปหาจุดที่โดรนบิน');
});

test('โดรน: กดซ้ำ ทิ้ง หรือส่งให้เพื่อนในจังหวะเดียวกัน ของไม่เพิ่มและไม่หาย', () => {
  const { g, p, b } = yard(12); kit(g, p, ['drone', 1]); const u = p.inv[0].u; b.cmd({ k: 'gear', o: 'drup', id: u }); b.cmd({ k: 'gear', o: 'drup', id: u }); b.cmd({ k: 'drop', u, n: 1 }); b.cmd({ k: 'gear', o: 'drup', id: u }); b.cmd({ k: 'give', to: p.id, u, n: 1 }); run(g, .2); const air = (): number => inAir(b).length / 6; run(g, .3); assert.equal(drones(g) + air(), 1);
  run(g, 4); assert.equal(drones(g) + air(), 1); b.cmd({ k: 'gear', o: 'drhome' }); b.cmd({ k: 'gear', o: 'drhome' }); run(g, 3); assert.equal(drones(g), 1); assert.equal(air(), 0); assert.equal(p.inv.filter(i => i.u === u).length + [...g.items.values()].filter(i => i.u === u).length, 1);
});

test('โดรน: โดนตี หลุดจากเกม ต่อใหม่ หรือตาย โดรนไม่หายและไม่เพิ่ม', () => {
  let f = flying(40); f.g.gear!.drop(f.p, 'hurt'); run(f.g, .3); assert.equal(gears(f.b, 'drone').at(-1)?.on, false); assert.equal(f.g.gear!.act(f.p), 0, 'โดนตีแล้วคนบังคับขยับได้'); assert.equal(inAir(f.b)[5], 0, 'บินกลับเอง'); f.b.cmd({ k: 'gear', o: 'drup' }); run(f.g, .3); assert.equal(inAir(f.b)[5], 1, 'กลับไปบังคับต่อได้'); assert.equal(drones(f.g), 0); f.g.gear!.drop(f.p, ''); run(f.g, 6); assert.equal(drones(f.g), 1);
  f = flying(40); const c = f.p.conn!; f.g.disconnect(c); assert.equal(drones(f.g), 1, 'หลุดกลางทางของกลับเข้ากระเป๋า'); run(f.g, 3); assert.equal(drones(f.g), 1); assert.ok(f.p.inv.some(i => i.t === T('drone')));
  f = flying(40); f.g.gear!.hello(f.p); run(f.g, 1); assert.equal(drones(f.g), 1, 'ต่อใหม่ทับสายเก่า'); assert.equal(inAir(f.b).length, 0);
  f = flying(40); die(f.g, f.p, 'ทดสอบ'); run(f.g, 1); assert.equal(drones(f.g), 1, 'ตายแล้วโดรนอยู่กับศพ'); assert.ok([...f.g.conts.values()].some(L => L.some(i => i.t === T('drone'))));
});

test('โดรน: ถ่านหมดในราวสามนาที ลงพื้นที่เดินถึง กลางฝนหมดเร็วกว่า', () => {
  const time = (rain: number): number => { const { g, p, b, fly } = flying(20); let t = 0; for (let i = 0; i < 260 && drones(g) === 0; i++) { g.s.rain = rain; for (const z of [...g.zeds.list]) g.zeds.drop(z); heal(p); fly(p.x + 20, p.z + (i % 2 ? 6 : -6), 1); g.s.rain = rain; t++; } assert.equal(drones(g), 1); const i = [...g.items.values()].find(q => q.t === T('drone'))!; assert.ok(i, 'วางอยู่บนพื้น'); assert.equal(i.c, 0); assert.ok(!g.w.indoor(i.x, i.z) && !g.w.isWater(i.x, i.z) && !g.w.block[Math.floor(i.z) * MAP + Math.floor(i.x)]); assert.equal(gears(b, 'drfell').at(-1)?.n, undefined); assert.ok(gears(b, 'drfell').length === 1 && told(b).some(m => m.includes('ใกล้หมด'))); return t; };
  const dry = time(0), wet = time(1); console.log(`# ถ่านโดรนอยู่ได้ ${dry} วินาที กลางฝนหนัก ${wet} วินาที`); assert.ok(dry > 165 && dry < 190); assert.ok(wet < dry * .75);
  const { g } = yard(); const B = g.w.buildings.find(q => q.w > 8 && q.d > 8)!, at = (g.gear!.scout as unknown as { land(x: number, z: number): [number, number] }).land(B.x + B.w / 2, B.z + B.d / 2); assert.ok(!g.w.indoor(...at), 'ตกบนหลังคาแล้วไถลลงข้างบ้าน'); assert.ok(at[0] > B.x - 4 && at[0] < B.x + B.w + 4 && at[1] > B.z - 4 && at[1] < B.z + B.d + 4);
});

test('โดรน: เพื่อนเห็นด้วย เตือนคนบังคับเมื่อซอมบี้เข้าใกล้ตัว และออกท่าอื่นแล้วโดรนบินกลับ', () => {
  const { g, p, b } = flying(30), o = join(g, 'เพื่อน'); run(g, .5); assert.equal(inAir(o.b)[0], p.id, 'เพื่อนได้ตำแหน่งโดรน'); assert.equal(gears(b, 'near').at(-1)?.n ?? 0, 0); const z = zed(g, p, 5, 0, { sp: 0 }); run(g, .7); assert.ok((gears(b, 'near').at(-1)?.n ?? 0) > 0, 'เตือนว่ามีซอมบี้ใกล้ตัวจริง'); g.zeds.drop(z);
  b.cmd({ k: 'shove', a: 0 }); run(g, .3); assert.equal(inAir(b)[5], 0, 'ผลักแล้วรีโมตหลุดมือ โดรนกลับเอง'); run(g, 5); assert.equal(drones(g), 1); run(g, .5); assert.deepEqual(inAir(o.b), [], 'เพื่อนเลิกเห็น');
});

test('โดรน: เซฟระหว่างบินแล้วโหลด ได้คืนหนึ่งลำข้างคนบังคับ เซฟซ้ำเหมือนเดิม และเซฟเก่ายังโหลดได้', () => {
  const { g, p, b } = flying(40), again = (d: string): Game => { const m = new Game('BASE', 1, d); assert.equal(m.seed, g.seed, 'เซฟต้องโหลดได้'); assert.equal(m.pls.size, 1); return m; }, d = g.save(), h = again(d); assert.equal(drones(h), 1); const i = [...h.items.values()].find(q => q.t === T('drone'))!; assert.ok(i && Math.hypot(i.x - p.x, i.z - p.z) < 3, 'อยู่ข้างคนบังคับ'); assert.ok(i.c! < 100 && i.c! > 80, 'ถ่านเท่าเดิม'); const k = again(h.save()); assert.equal(drones(k), 1, 'โหลดซ้ำไม่เพิ่ม'); assert.deepEqual([...k.items], [...h.items]);
  run(g, .3); assert.equal(drones(g), 0); assert.equal(inAir(b).length, 6, 'ห้องเดิมยังบินต่อ'); for (const gear of [undefined, null, {}, { scout: null }, { scout: { fly: [null, [1], ['ก', 2, {}], [5, 5, { t: 1, n: 1, u: 5 }], [5, 5, null]] } }, { scout: { fly: 'พัง' } }]) { const e = JSON.parse(d); e.gear = gear; const m = again(JSON.stringify(e)); assert.equal(drones(m), 0); for (let q = 0; q < 5; q++) m.tick(); }
});
