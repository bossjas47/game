/** กล้องส่องทางไกล เสื้อคลุมกลิ่นซอมบี้ กล้องมองกลางคืน และโดรน */
import './seed';
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Game } from '../src/server/game';
import type { Pl, Zed } from '../src/server/types';
import { ACT3 } from '../src/shared/gear/acts';
import { LOOK, SMELL } from '../src/shared/gear/scout';
import { WK } from '../src/shared/body';
import { angTo } from '../src/shared/const';
import { encodeMove, PF } from '../src/shared/net';
import { PROFS } from '../src/shared/recipes';
import { def } from '../src/shared/items';
import { corpseOps } from '../src/shared/state';
import { ZS } from '../src/shared/zombies';
import type { Bot } from './bots';
import { heal, kit, open, secs, solo } from './kit';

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
