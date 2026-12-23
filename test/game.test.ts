import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/server/game';
import type { Conn } from '../src/server/types';
import { encodeMove } from '../src/shared/net';
import { ACT, HOLD } from '../src/shared/const';
import { Rng } from '../src/shared/rng';
import { Bot } from './bots';

function party(g: Game, n: number): { bots: Bot[]; conns: Conn[] } {
  const bots: Bot[] = [], conns: Conn[] = []; for (let i = 0; i < n; i++) { let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot('บอท' + (i + 1), i % 8, d => g.message(c, d)); bots.push(b); conns.push(c); g.connect(c); b.join(i ? {} : { opts: { diff: 1, infect: true, dayMin: 30, loot: 1 } }); } return { bots, conns };
}

test('7 คนเล่นพร้อมกัน 12 นาที ไม่ค้าง ไม่หลุด ตำแหน่งตรงกัน', () => {
  const g = new Game('TEST', 4242), { bots } = party(g, 7), r = new Rng(9), T = 12 * 60 * 20; let worst = 0; const t0 = performance.now(), late: number[] = [];
  for (let i = 0; i < T; i++) { const a = performance.now(); g.tick(); const d = performance.now() - a; late.push(d); worst = Math.max(worst, d); if (i % 2 === 0) for (const b of bots) b.step(.1, () => r.next()); }
  late.sort((a, b) => a - b); const sec = T / 20, kb = (b: Bot): string => ((b.bin + b.bytes) / sec / 1024).toFixed(1); console.log(`tick เฉลี่ย ${((performance.now() - t0) / T).toFixed(2)} ms, p99 ${late[Math.floor(T * .99)].toFixed(1)}, มากสุด ${worst.toFixed(1)} ms | รับข้อมูล/คน ${bots.map(kb).join(' ')} KB/วิ | tp ${bots.map(b => b.tps)} | ฆ่า ${[...g.pls.values()].map(p => p.kills)} | ตาย ${bots.map(b => b.msgs.filter(m => m.k === 'dead').length)} | ซอมบี้ ${g.zeds.list.length} | สนามเส้นทาง ${g.zeds.flows.made} | วันที่ ${g.day} ${g.hod.toFixed(1)} น.`);
  for (const b of bots) { assert.ok(b.id >= 1 && b.id <= 7); assert.ok(b.snaps > T / 2 - 20, 'ได้สแนปช็อตไม่ครบ'); if (!b.dead) { const p = g.pls.get(b.id)!; assert.ok(Math.hypot(p.x - b.x, p.z - b.z) < 1.2, `${b.name} ตำแหน่งไม่ตรง ${p.x},${p.z} กับ ${b.x},${b.z}`); } assert.deepEqual(b.errs, []); }
  assert.ok(g.hour > 16, 'เวลาไม่เดิน'); assert.ok(late[Math.floor(T * .99)] < 25, 'tick ช้าเกินไป'); assert.ok([...g.pls.values()].reduce((a, p) => a + p.kills, 0) > 5, 'บอทฆ่าซอมบี้ไม่ได้เลย'); assert.ok(g.conts.size > 10, 'ไม่มีใครค้นของ');
});
test('ห้องรับได้ 7 คนเท่านั้น คนเดิมกลับมาเล่นต่อได้', () => {
  const g = new Game('FULL', 7), { bots, conns } = party(g, 7); g.tick(); let b8: Bot; const c8: Conn = { send: d => b8.recv(d), close: () => { /* */ } }; b8 = new Bot('คนที่แปด', 0, d => g.message(c8, d)); g.connect(c8); b8.join(); g.tick(); assert.equal(g.pls.size, 7); assert.match(b8.errs[0], /เต็ม/);
  const tok = bots[2].tok, id = bots[2].id, inv = JSON.stringify(g.pls.get(id)!.inv); g.disconnect(conns[2]); g.tick(); assert.equal(g.alive().length, 6); let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* */ } }; b = new Bot('กลับมา', 0, d => g.message(c, d)); g.connect(c); b.join({ token: tok }); g.tick(); assert.equal(b.id, id); assert.equal(JSON.stringify(g.pls.get(id)!.inv), inv); assert.equal(g.alive().length, 7);
  g.disconnect(conns[4]); let d: Bot; const e: Conn = { send: q => d.recv(q), close: () => { /* */ } }; d = new Bot('เปลี่ยนเครื่อง', 0, q => g.message(e, q)); g.connect(e); d.join({ take: bots[4].id }); g.tick(); assert.equal(d.id, bots[4].id);
  // เปิดอีกหน้าทั้งที่หน้าเดิมยังต่ออยู่: หน้าเดิมได้ข้อความ out แล้วถูกปิด จะได้ไม่แย่งกันต่อกลับไปมา
  let shut = 0, two: Bot; conns[0].close = () => { shut++; }; const h: Conn = { send: q => two.recv(q), close: () => { /* */ } }; two = new Bot('สองหน้า', 0, q => g.message(h, q)); g.connect(h); two.join({ token: bots[0].tok }); g.tick(); assert.equal(two.id, bots[0].id); assert.equal(shut, 1); assert.ok(bots[0].msgs.some(m => m.k === 'out')); assert.equal(g.alive().length, 7);
});
test('บันทึกแล้วโหลดได้โลกเดิม', () => {
  const g = new Game('SAVE', 99), { bots } = party(g, 3), r = new Rng(3); for (let i = 0; i < 20 * 90; i++) { g.tick(); if (i % 2 === 0) for (const b of bots) b.step(.1, () => r.next()); }
  const s = g.save(), h = new Game('SAVE', 1, s); assert.equal(h.seed, g.seed); assert.equal(h.hour, g.hour); assert.equal(h.pls.size, 3); assert.deepEqual([...h.edges], [...g.edges]); assert.deepEqual(h.w.kN, g.w.kN); assert.deepEqual(h.w.sW, g.w.sW); assert.deepEqual([...h.conts], [...g.conts]); assert.deepEqual([...h.pls.values()].map(p => [p.inv, p.xp, p.token]), [...g.pls.values()].map(p => [p.inv, p.xp, p.token])); assert.ok(Math.abs(h.zeds.list.length - g.zeds.list.length) <= 2); assert.equal(h.beasts.list.length, g.beasts.list.length); console.log('ขนาดเซฟ', (s.length / 1024).toFixed(0), 'KB'); for (let i = 0; i < 40; i++) h.tick();
});
test('หน้าเว็บรุ่นเก่าที่เปิดค้างไว้เข้าเมืองไม่ได้ และได้ข้อความบอกให้เปิดใหม่', () => {
  const g = new Game('OLD', 5); let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot('หน้าเก่า', 0, d => g.message(c, d)); g.connect(c); const r = b.msgs.find(m => m.k === 'room'); assert.ok(r && r.k === 'room' && typeof r.v === 'number'); b.join({ v: undefined }); g.tick(); assert.equal(g.pls.size, 0); assert.match(b.errs[0], /อัปเดต/); b.join({ v: 123 }); assert.equal(g.pls.size, 0); b.join(); g.tick(); assert.equal(g.pls.size, 1);
});
test('ท่าค้างตอนถ่ายรูปอยู่จนกว่าจะขยับหรือสั่งเลิก เพื่อนเห็นท่าเดียวกัน', () => {
  const g = new Game('SNAP', 77), { bots } = party(g, 2), [a, b] = bots; for (let i = 0; i < 40; i++) g.tick(); const p = [...g.pls.values()].find(q => q.name === 'บอท1')!, run = (s: number): void => { for (let i = 0; i < s * 20; i++) g.tick(); };
  a.cmd({ k: 'emote', n: ACT.sit, h: 1 }); run(20); assert.equal(p.anim, ACT.sit + HOLD, 'นั่งค้างเกินเวลาปกติ'); const s = b.snap!.ps.find(q => q.id === p.id)!; assert.equal(s.act & 63, ACT.sit + HOLD, 'เพื่อนเห็นท่าค้าง');
  a.cmd({ k: 'emote', n: 0 }); assert.equal(p.anim, 0); a.cmd({ k: 'emote', n: ACT.wai, h: 1 }); assert.equal(p.anim, ACT.wai + HOLD); g.tick(); a.send(encodeMove(p.x + .12, p.z, p.a, 0)); assert.equal(p.anim, 0, 'ขยับแล้วเลิกท่า');
  a.cmd({ k: 'emote', n: ACT.wai }); assert.equal(p.anim, ACT.wai); run(3); assert.equal(p.anim, 0, 'ท่าปกติจบเอง'); a.cmd({ k: 'emote', n: 99, h: 1 }); assert.equal(p.anim, 0);
});
