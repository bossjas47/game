/** เสียงคุย: ส่งต่อข้อความต่อสาย ซอมบี้ได้ยินเสียงพูด วิทยุสื่อสาร และเซิร์ฟเวอร์ช่วยต่อสาย */
import { MAP } from '../src/shared/const';
import assert from 'node:assert/strict';
import test from 'node:test';
import { loud, tune } from '../src/client/voice';
import { Game } from '../src/server/game';
import { pickIce, relay } from '../src/server/turn';
import type { Conn } from '../src/server/types';
import { T, def } from '../src/shared/items';
import { PF, VO, type Ice, type S2C } from '../src/shared/net';
import { Bot } from './bots';

function room(n: number, profs: number[] = []): { g: Game; bots: Bot[]; conns: Conn[]; run: (s: number) => void } {
  const g = new Game('VOICE', 4242), bots: Bot[] = [], conns: Conn[] = []; for (let i = 0; i < n; i++) { let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot('คน' + (i + 1), profs[i] ?? i, d => g.message(c, d)); bots.push(b); conns.push(c); g.connect(c); b.join(i ? {} : { opts: { diff: 1, infect: true, dayMin: 30, loot: 1 } }); } g.tick();
  return { g, bots, conns, run: s => { for (let i = 0; i < s * 20; i++) g.tick(); } };
}
const last = <K extends S2C['k']>(b: Bot, k: K, f: (m: Extract<S2C, { k: K }>) => boolean = () => true): Extract<S2C, { k: K }> | undefined => b.msgs.filter((m): m is Extract<S2C, { k: K }> => m.k === k && f(m as Extract<S2C, { k: K }>)).at(-1);

test('เพื่อนเห็นว่าใครเปิดไมค์ และข้อความต่อสายไปถึงคนที่ส่งหาเท่านั้น', () => {
  const { g, bots: [a, b, c], conns, run } = room(3); a.cmd({ k: 'mic', v: VO.hear | VO.mic, s: 777 }); run(.2); const p = last(b, 'p', m => m.p.id === a.id)!.p; assert.equal(p.vo, VO.hear | VO.mic); assert.equal(p.vs, 777);
  a.cmd({ k: 'rtc', to: b.id, d: { s: 777, o: 'offer' } }); run(.1); const r = last(b, 'rtc')!; assert.equal(r.from, a.id); assert.deepEqual(r.d, { s: 777, o: 'offer' }); assert.equal(last(c, 'rtc'), undefined); assert.equal(last(a, 'rtc'), undefined);
  a.cmd({ k: 'rtc', to: a.id, d: { x: 1 } }); a.cmd({ k: 'rtc', to: 9, d: { x: 1 } }); a.cmd({ k: 'rtc', to: b.id, d: 'ไม่ใช่ข้อมูล' }); run(.1); assert.equal(last(a, 'rtc'), undefined); assert.equal(b.msgs.filter(m => m.k === 'rtc').length, 1);
  g.disconnect(conns[0]); run(.1); const q = last(b, 'p', m => m.p.id === a.id)!.p; assert.equal(q.on, false); assert.equal((q.vo ?? 0) & VO.mic, 0, 'หลุดแล้วไมค์ต้องถือว่าปิด'); b.cmd({ k: 'rtc', to: a.id, d: { x: 1 } }); run(.1);
});

test('ซอมบี้ได้ยินเสียงพูด ตะโกนไปไกลกว่า ย่องแล้วเบาลง ปิดไมค์แล้วไม่ได้ยิน', () => {
  const { g, bots: [a], run } = room(1), p = g.pls.get(a.id)!; const S = (g as unknown as { s: { hour: number; rain: number } }).s; S.hour = 34; S.rain = 0; let spot: [number, number] | undefined; for (let z = 20; z < MAP - 20 && !spot; z++) for (let x = 20; x < MAP - 20; x++) { let ok = true; for (let i = -1; i < 14 && ok; i++) if (g.w.bld[z * MAP + x + i] || !g.w.clear(x + .5, z + .5, x + i + .5, z + .5)) ok = false; if (ok) { spot = [x + .5, z + .5]; break; } } assert.ok(spot); const [x, z] = spot;
  const hears = (d: number, l: number, o: { mic?: boolean; sneak?: boolean } = {}): boolean => { g.zeds.list.length = 0; p.x = x; p.z = z; p.fl = o.sneak ? PF.sneak : 0; p.vox = 0; p.voxN = 0; const q = g.zeds.add(0, x + d, z); q.mem = 0; q.tgt = 0; a.cmd({ k: 'mic', v: VO.hear | (o.mic === false ? 0 : VO.mic), s: 1 }); a.cmd({ k: 'vox', l }); const old = g.zeds.noise.bind(g.zeds); let got = false; g.zeds.noise = (nx, nz, r, h) => { const b = q.mem; old(nx, nz, r, h); if (q.mem > b && Math.hypot(nx - x, nz - z) < 1) got = true; if (q.mem > b && !got) q.mem = b; }; for (let i = 0; i < 6; i++) { p.x = x; p.z = z; p.fl = o.sneak ? PF.sneak : 0; q.x = x + d; q.z = z; q.st = 0; g.tick(); } g.zeds.noise = old as typeof g.zeds.noise; return got; };
  assert.equal(hears(4, 2), true, 'พูดปกติที่ 4 เมตร'); assert.equal(hears(9, 2), false, 'พูดปกติที่ 9 เมตร'); assert.equal(hears(9, 3), true, 'ตะโกนที่ 9 เมตร'); assert.equal(hears(4, 1), false, 'กระซิบที่ 4 เมตร'); assert.equal(hears(4, 2, { sneak: true }), false, 'ย่องอยู่ที่ 4 เมตร'); assert.equal(hears(4, 3, { mic: false }), false, 'ปิดไมค์อยู่');
  run(1.5); assert.equal(p.vox, 0, 'หยุดพูดแล้วต้องเงียบ');
});

test('วิทยุสื่อสาร: เปิดเครื่อง ส่งได้เมื่อมีถ่าน เปลี่ยนถ่านได้ และคนอยู่ข้างเครื่องรับมีเสียงลอดให้ซอมบี้ได้ยิน', () => {
  const { g, bots: [a, b], run } = room(2, [0, 2]), W = T('walkie'), p = g.pls.get(a.id)!, q = g.pls.get(b.id)!, wa = p.inv.find(i => i.t === W)!, wb = q.inv.find(i => i.t === W)!; assert.ok(wa && wb, 'กู้ภัยกับตำรวจเริ่มพร้อมวิทยุ'); assert.equal(wa.c, 100);
  a.cmd({ k: 'mic', v: VO.hear | VO.mic | VO.tx, s: 5 }); run(.2); assert.equal((last(b, 'p', m => m.p.id === a.id)!.p.vo ?? 0) & VO.tx, 0, 'ยังไม่เปิดเครื่องส่งไม่ได้');
  a.cmd({ k: 'use', u: wa.u }); b.cmd({ k: 'use', u: wb.u }); run(.3); const vo = last(b, 'p', m => m.p.id === a.id)!.p.vo ?? 0; assert.ok(vo & VO.radio && vo & VO.tx, 'เปิดเครื่องแล้วส่งได้'); assert.equal(wa.on, 1); assert.ok(p.rd && q.rd);
  const heard: number[][] = [], old = g.zeds.noise.bind(g.zeds); g.zeds.noise = (x, z, r, h) => { heard.push([x, z, r]); old(x, z, r, h); }; q.x = p.x + 40; a.cmd({ k: 'vox', l: 2 }); run(.2); g.zeds.noise = old as typeof g.zeds.noise; assert.ok(heard.some(([x, , r]) => Math.abs(x - q.x) < 3 && r === 5), 'เสียงดังออกจากวิทยุของคนฟัง');
  const c0 = wa.c!; for (let i = 0; i < 60; i++) { a.cmd({ k: 'vox', l: 2 }); run(.5); } assert.ok(wa.c! < c0 - 1 && wa.c! > c0 - 20, `ถ่านลดลงพอดี ๆ ${c0} → ${wa.c}`); wa.c = .05; run(5); assert.equal(p.rd, false, 'ถ่านหมดแล้ววิทยุดับ'); assert.equal((last(b, 'p', m => m.p.id === a.id)!.p.vo ?? 0) & VO.radio, 0);
  const u = g.item('battery'); p.inv.push(u); const lamp = p.inv.find(i => def(i.t).id === 'flashlight'); if (lamp) lamp.c = 100; a.cmd({ k: 'use', u: u.u }); run(2); assert.equal(Math.round(wa.c!), 100, 'ใส่ถ่านแล้วเต็ม'); assert.equal(p.rd, true, 'กลับมาใช้ได้เลย');
  const s = JSON.parse(g.save()) as unknown; const h = new Game('VOICE', 1, JSON.stringify(s)), r = [...h.pls.values()].find(k => k.id === a.id)!; assert.equal(r.vo, 0); assert.equal(r.inv.find(i => i.t === W)!.on, 1, 'บันทึกแล้วโหลดเครื่องยังเปิดอยู่');
});

test('ขอเซิร์ฟเวอร์ช่วยต่อสาย: ได้ของโฮสต์ ถ้าล้มเหลวยังได้ STUN และขอถี่เกินไปไม่ได้', async () => {
  const { g, bots: [a], run } = room(1); let n = 0; const mine: Ice[] = [{ urls: 'stun:x' }, { urls: ['turn:y'], username: 'u', credential: 'c' }]; g.ice = async () => { n++; return mine; };
  a.cmd({ k: 'ice' }); await Promise.resolve(); await Promise.resolve(); assert.deepEqual(last(a, 'ice')!.s, mine); a.cmd({ k: 'ice' }); await Promise.resolve(); assert.equal(n, 1); run(6); g.ice = async () => { throw new Error('ล่ม'); }; a.cmd({ k: 'ice' }); await new Promise(r => setTimeout(r, 5)); assert.match(JSON.stringify(last(a, 'ice')!.s), /stun\.cloudflare\.com/); assert.equal(last(a, 'ice')!.s.length, 1);
});

test('รหัสเซิร์ฟเวอร์ช่วยต่อสายขอครั้งเดียวใช้ทั้งห้อง ไม่มีกุญแจหรือเกินโควตาได้แค่ STUN', async () => {
  const urls = ['stun:stun.cloudflare.com:53', 'turn:turn.cloudflare.com:3478?transport=udp', 'turn:turn.cloudflare.com:53?transport=udp', 'turn:turn.cloudflare.com:3478?transport=tcp', 'turn:turn.cloudflare.com:80?transport=tcp', 'turns:turn.cloudflare.com:5349?transport=tcp', 'turns:turn.cloudflare.com:443?transport=tcp'];
  const s = pickIce([{ urls: ['stun:stun.cloudflare.com:3478'] }, { urls, username: 'u', credential: 'c' }]); assert.equal(s.length, 2); assert.deepEqual(s[1].urls, ['turn:turn.cloudflare.com:3478?transport=udp', 'turn:turn.cloudflare.com:80?transport=tcp', 'turns:turn.cloudflare.com:443?transport=tcp']);
  const real = globalThis.fetch; let n = 0, seen = ''; globalThis.fetch = (async (u: string, o: RequestInit) => { n++; seen = u + ' ' + (o.headers as Record<string, string>).authorization; return new Response(JSON.stringify({ iceServers: [{ urls, username: 'u', credential: 'c' }] }), { status: 201 }); }) as typeof fetch;
  try { const f = relay('ID', 'KEY'), [a, b] = await Promise.all([f(), f()]); assert.equal(n, 1); assert.deepEqual(a, b); await f(); assert.equal(n, 1); assert.match(seen, /keys\/ID\/credentials\/generate-ice-servers Bearer KEY$/); assert.equal((await relay()()).length, 1); assert.equal((await relay('ID', 'KEY', async () => false)()).length, 1); assert.equal(n, 1); } finally { globalThis.fetch = real; }
});

test('เสียงเบาลงตามระยะ และตั้งค่าเสียงแบบประหยัดเน็ต', () => {
  assert.equal(loud(1), 1); assert.ok(loud(8) < loud(4) && loud(4) < 1); assert.equal(loud(24), 0); assert.equal(loud(9.5, true), 0); assert.ok(loud(6, true) < loud(6)); assert.equal(loud(4, false, true), loud(4) / 2);
  const sdp = 'v=0\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=1\r\na=rtpmap:0 PCMU/8000\r\n', out = tune(sdp); assert.match(out, /a=fmtp:111 minptime=10;usedtx=1;useinbandfec=1;stereo=0;maxaveragebitrate=26000\r\n/); assert.equal(tune(out), out); assert.match(tune('a=rtpmap:96 opus/48000/2\r\n'), /a=fmtp:96 usedtx=1/); assert.equal(tune('v=0'), 'v=0');
});
