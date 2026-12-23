import { MAP } from '../src/shared/const';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/server/game';
import type { Conn, Pl } from '../src/server/types';
import { QPARTS } from '../src/shared/state';
import { Bot } from './bots';

function party(n: number): { g: Game; bots: Bot[]; pl: Pl[] } {
  const g = new Game('END', 4242), bots: Bot[] = []; for (let i = 0; i < n; i++) { let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot('คน' + i, i, d => g.message(c, d)); bots.push(b); g.connect(c); b.join(i ? {} : { opts: { diff: 1, infect: true, dayMin: 30, loot: 1 } }); } g.tick(); return { g, bots, pl: bots.map(b => g.pls.get(b.id)!) };
}
/** เดินเวลาจริง (วินาที) โดยกันซอมบี้ไม่ให้มายุ่งกับผล */
const secs = (g: Game, s: number): void => { for (let i = 0; i < s * 20; i++) { for (const p of g.live) p.prot = g.time + 5; g.tick(); } };
function radio(g: Game, b: Bot, p: Pl): void {
  const o = g.w.objs.get(g.w.quest.radio)!; let at: [number, number] | null = null; for (let dz = -2; dz <= 3 && !at; dz++) for (let dx = -2; dx <= 3; dx++) { const x = o.x + dx + .5, z = o.z + dz + .5, i = Math.floor(z) * MAP + Math.floor(x); if (!g.w.block[i] && g.w.objDist(o, x, z) < 1.1 && g.w.reachObj(o, x, z)) { at = [x, z]; break; } } assert.ok(at, 'ยืนข้างวิทยุไม่ได้'); [p.x, p.z] = at;
  const op = (n: string): void => b.cmd({ k: 'op', o: 'obj', id: o.id, op: n }); op('inspect'); secs(g, 4); assert.ok(g.s.q.at, 'ตรวจวิทยุแล้วต้องรู้ตำแหน่ง'); op('call'); secs(g, 1); assert.ok(!g.s.q.eta, 'ชิ้นส่วนไม่ครบแต่เรียกได้');
  for (let i = 0; i < 4; i++) { p.inv.push(g.item(QPARTS[i])); [p.x, p.z] = at; op('part:' + i); secs(g, 7); } assert.equal(g.s.q.parts, 15, 'ติดตั้งไม่ครบ'); g.s.power = true; [p.x, p.z] = at; op('call'); secs(g, 5); assert.ok(g.s.q.eta > g.hour, 'เรียก ฮ. ไม่ได้');
}
test('ซ่อมวิทยุ เรียก ฮ. คนที่มาถึงรอด คนที่มาไม่ทันไม่รอด', () => {
  const { g, bots, pl } = party(3); radio(g, bots[0], pl[0]); const wait = (g.s.q.eta - g.hour) / g.rate; console.log(`รอ ฮ. ${wait.toFixed(0)} วินาทีจริง`); assert.ok(wait > 60 && wait < 700); g.s.hour = g.s.q.eta - 12 * g.rate; secs(g, 14); const { helix: x, heliz: z } = g.w.quest; [pl[0], pl[1]].forEach((p, i) => { p.x = x + i; p.z = z; }); pl[2].x = x + 40; secs(g, 70); assert.ok(!g.s.q.done, 'ฮ. ต้องรอคนที่ยังมาไม่ถึง'); secs(g, 8);
  for (const b of bots) { const e = b.msgs.find(m => m.k === 'end'); assert.ok(e && e.k === 'end', 'ไม่ได้รับฉากจบ'); assert.deepEqual(e.ps.map(p => p.saved), [true, true, false]); assert.ok(b.msgs.filter(m => m.k === 'heli').length >= 2); }
  // เริ่มเมืองใหม่ด้วยกัน
  assert.ok(g.s.q.done); const old = g.seed; bots[1].cmd({ k: 'again' }); assert.notEqual(g.seed, old); assert.equal(g.pls.size, 0); assert.ok(!g.s.q.done && !g.s.q.eta && !g.s.q.parts); for (const b of bots) b.join(); secs(g, 1); assert.equal(g.live.length, 3); assert.ok(g.live.every(p => p.s.hp === 100 && !p.saved));
});
test('ไม่มีใครไปที่จุดรับ ฮ. บินกลับและเรียกใหม่ได้', () => { const { g, bots, pl } = party(1); radio(g, bots[0], pl[0]); g.s.hour = g.s.q.eta - 5 * g.rate; pl[0].x = g.w.quest.helix + 60 > MAP - 6 ? g.w.quest.helix - 60 : g.w.quest.helix + 60; secs(g, 90); assert.equal(g.s.q.eta, 0); assert.ok(!g.s.q.done); assert.equal(pl[0].saved, false); });
