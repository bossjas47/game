/** กล้องส่องทางไกล เสื้อคลุมกลิ่นซอมบี้ กล้องมองกลางคืน และโดรน */
import './seed';
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Game } from '../src/server/game';
import type { Pl, Zed } from '../src/server/types';
import { angTo } from '../src/shared/const';
import { ACT3 } from '../src/shared/gear/acts';
import { LOOK } from '../src/shared/gear/scout';
import { encodeMove } from '../src/shared/net';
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
