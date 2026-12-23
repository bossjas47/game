/** ฤดูฝนและน้ำหลาก: ความสูงพื้น ปฏิทิน เดินลุยน้ำ รถดับ ของเสียหาย กระสอบทราย เรือ บันทึกและโหลด */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Flood } from '../src/server/flood';
import { Game } from '../src/server/game';
import type { Pl } from '../src/server/types';
import { FL, MAP, PLAYER_R } from '../src/shared/const';
import { BAG_MAX, LOW, PEAK, PH, RISE, depthAt, heights, levelAt, wade, type Tide } from '../src/shared/flood';
import { moveSpeed } from '../src/shared/inv';
import { encodeMove, type MeS, type S2C } from '../src/shared/net';
import { generate } from '../src/shared/outer';
import { Bot } from './bots';
import { join, solo } from './kit';

/** ตั้งน้ำให้อยู่ที่ระดับนี้และทรงตัว */
const hold = (g: Game, l: number): void => { g.flood.s = { want: 0, t0: g.hour - RISE - 1, pk: l, n: 0, said: 4 }; g.flood.step(); assert.equal(g.s.tide!.l, l); };
/** จำสถานะน้ำล่าสุดที่บอทได้รับ */
const watch = (b: Bot): { t?: Tide; all: string[] } => { const o: { t?: Tide; all: string[] } = { all: [] }, old = b.recv.bind(b); b.recv = d => { old(d); if (typeof d === 'string') for (const m of JSON.parse(d) as S2C[]) { if (m.k === 'tide') o.t = m.s; if (m.k === 'big') o.all.push(m.m); } }; return o; };
/** แถวที่เดินตรงจากที่สูงลงไปถึงริมคลองได้โดยไม่มีอะไรขวาง */
function lane(g: Game, len = 40): { z: number; x0: number; x1: number } { const w = g.w; for (let z = 140; z < 380; z++) { const a = w.river.a[z], x0 = a - len, x1 = a - 2; if (w.clear(x0 + .5, z + .5, x1 + .5, z + .5) && w.clear(x0 + .5, z + .1, x1 + .5, z + .1) && w.clear(x0 + .5, z + .9, x1 + .5, z + .9)) return { z: z + .5, x0: x0 + .5, x1: x1 + .5 }; } throw new Error('ไม่มีทางเดินลงคลอง'); }

test('ความสูงพื้นเหมือนกันทุกครั้งที่สร้าง ริมน้ำต่ำ ไกลน้ำสูง และทั้งอาคารสูงเท่ากัน', () => {
  for (const seed of [77, 4242]) {
    const w = generate(seed), h = heights(w), k = heights(generate(seed)); assert.deepEqual(h, k); assert.equal(heights(w), h); const { a, w: W } = w.river; let near = 0, far = 0, n = 0;
    for (let z = 10; z < MAP - 10; z += 3) { near += h[z * MAP + a[z] - 1] + h[z * MAP + a[z] + W[z]]; const x = a[z] - 50; far += h[z * MAP + x]; n++; } near /= n * 2; far /= n; assert.ok(near < 12, `ริมน้ำสูงเฉลี่ย ${near.toFixed(0)}`); assert.ok(far > 100 && far < 150, `ห่างน้ำ 50 ม. สูงเฉลี่ย ${far.toFixed(0)}`);
    let wet = 0; w.buildings.forEach((b, i) => { const s = new Set<number>(); for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) if (w.bld[z * MAP + x] === i + 1 && w.floor[z * MAP + x] !== FL.water) s.add(h[z * MAP + x]); assert.ok(s.size <= 1, `${b.kind} พื้นไม่เสมอกัน`); if ([...s][0] < 70) wet++; }); assert.ok(wet >= 5, `มีอาคารที่จะโดนน้ำท่วมแค่ ${wet} หลัง`);
  }
});
test('ปฏิทิน: เตือนก่อนอย่างน้อยครึ่งวัน ขึ้น ทรงตัว ลด ยอดน้ำครั้งแรกวันที่ 6–7 และไม่เคยทับคืนบุกใหญ่', () => {
  const { g, b } = solo(), o = watch(b); g.tick(); const first: number[] = [], gap: number[] = [];
  for (let room = 0; room < 24; room++) {
    g.s.hour = 8; Object.assign(g.plan, { siege: 92.5, sw: 0, warn: 0 }); g.flood = new Flood(g); let last = 0, warned = 0, seen = 0; const peaks: number[] = []; o.all.length = 0;
    for (let h = 8; h < 24 * 46; h += .25) {
      g.s.hour = h; if (h > g.plan.siege - 13.5) g.plan.warn = 1; if (h > g.plan.siege + 8.5) { g.plan.siege += 24 * (Math.random() < .5 ? 4 : 5); g.plan.warn = 0; } g.flood.update(.5); g['flush'](); const T = g.s.tide!;
      if (h >= g.plan.siege && h < g.plan.siege + 8.5) assert.ok(T.l <= 32, `คืนบุกชั่วโมง ${h} น้ำสูง ${T.l}`); for (const m of o.all) { if (m === 'น้ำเหนือกำลังมา') warned = h; if (m === 'น้ำล้นตลิ่งแล้ว') { assert.ok(warned && h - warned >= 12, `เตือนล่วงหน้า ${h - warned} ชม.`); warned = 0; seen++; } if (m === 'น้ำขึ้นสูงสุดแล้ว') { peaks.push(h); assert.ok(T.l >= 76 && T.l <= 96, `ยอดน้ำ ${T.l}`); } } o.all.length = 0; assert.ok(Math.abs(T.l - last) < 40 || h === 8); last = T.l;
    }
    assert.ok(seen >= 3 && peaks.length >= 3, `46 วันท่วม ${peaks.length} ครั้ง`); first.push(peaks[0] / 24 + 1); for (let i = 1; i < peaks.length; i++) gap.push((peaks[i] - peaks[i - 1]) / 24);
  }
  console.log(`ยอดน้ำแรกวันที่ ${Math.min(...first).toFixed(1)}–${Math.max(...first).toFixed(1)} เว้นช่วง ${Math.min(...gap).toFixed(1)}–${Math.max(...gap).toFixed(1)} วัน`); assert.ok(Math.min(...first) >= 6 && Math.max(...first) < 7); assert.ok(Math.min(...gap) >= 10.5 && Math.max(...gap) < 17);
  assert.ok(PEAK >= 24 && PEAK <= 36); assert.equal(levelAt(500, 0, 90), LOW);
});
test('เดินลุยน้ำด้วยกติกาเดียวกับเครื่องจริง ช้าลงตามความลึก และเซิร์ฟเวอร์ไม่ดึงกลับเลย', () => {
  const { g, p, b } = solo(), o = watch(b); hold(g, 88); g.tick(); const L = lane(g), me: MeS = { ...p.s }, mail: [number, Uint8Array][] = []; let x = L.x0, z = L.z, sent = 0, t = 0; p.x = x; p.z = z; p.prot = 1e9; b.tps = 0;
  const go = (to: number, run: boolean): { deep: number; dry: number; ran: number } => {
    let dd = 0, dt = 0, sd = 0, st = 0, ran = 0; const F = 1 / 60; for (let i = 0; i < 60 * 80 && Math.abs(to - x) > .3; i++) {
      const s = { w: b.w, tide: o.t! }, d = depthAt(s, x, z); me.wd = wade(d); const v = moveSpeed({ sneak: false, run, aim: false, down: false }, me, 0, 1, 0), q = x; [x, z] = b.w.move(x, z, Math.sign(to - x) * v * F, 0, PLAYER_R); if (d > 46) { dd += Math.abs(x - q); dt += F; } if (d < 5) { sd += Math.abs(x - q); st += F; } if (d > 16 && v > 2.4) ran++;
      t += F; if (t - sent > .075) { sent = t; mail.push([t + .1, encodeMove(x, z, 0, run ? 4 : 0)]); } while (mail.length && mail[0][0] <= t) b.send(mail.shift()![1]); if (i % 3 === 2) { p.s.st = 100; g.zeds.list.length = 0; g.zeds.by.clear(); g.tick(); }
    } return { deep: dd / dt, dry: sd / st, ran };
  };
  const a = go(L.x1, false), c = go(L.x0, true), e = go(L.x1, true); for (let i = 0; i < 6; i++) { for (const m of mail.splice(0)) b.send(m[1]); g.tick(); } console.log(`เดินแห้ง ${a.dry.toFixed(2)} ลุยลึก ${a.deep.toFixed(2)} ม./วิ วิ่งแห้ง ${c.dry.toFixed(2)} กดวิ่งในน้ำลึก ${e.deep.toFixed(2)}`);
  assert.equal(b.tps, 0, 'โดนดึงกลับ'); assert.ok(Math.hypot(p.x - x, p.z - z) < .3); assert.ok(a.deep / a.dry > .52 && a.deep / a.dry < .6, `อัตราส่วน ${a.deep / a.dry}`); assert.ok(Math.abs(e.deep - a.deep) < .05, 'ในน้ำลึกต้องวิ่งไม่ได้'); assert.equal(c.ran + e.ran, 0); assert.ok(p.s.wt > 25, `ตัวเปียก ${p.s.wt}`);
  // คนโกงความเร็วในน้ำยังโดนดึงกลับ
  for (let i = 0; i < 60; i++) { x -= .24; b.send(encodeMove(x, z, 0, 4)); g.tick(); } assert.ok(b.tps > 0, 'วิ่งเต็มฝีเท้าในน้ำลึกแล้วเซิร์ฟเวอร์ไม่ทัก');
});
test('ซอมบี้ลุยน้ำช้าลงเท่ากัน และข้อความระดับน้ำส่งเฉพาะตอนเปลี่ยน', () => {
  const { g, p, b } = solo(); hold(g, 88); const L = lane(g), d = depthAt(g.s, L.x1 - 6, L.z); assert.ok(d > 40, `ลึก ${d}`); assert.equal(g.flood.slow(L.x1 - 6, L.z), wade(d)); assert.equal(g.flood.slow(p.x, p.z), 1);
  b.msgs.length = 0; for (let i = 0; i < 400; i++) g.tick(); assert.ok(b.msgs.filter(m => m.k === 'tide').length <= 1, 'ส่งซ้ำทั้งที่ระดับไม่เปลี่ยน'); const j = join(g, 'คนมาทีหลัง'); assert.equal((j.b.msgs.find(m => m.k === 'tide') as { s: Tide }).s.l, 88);
});
test('บันทึกตอนน้ำสูงสุดแล้วโหลดได้เหมือนเดิม เซฟเก่าที่ไม่มีข้อมูลน้ำโหลดได้และน้ำยังไม่มาในสองวันแรก', () => {
  const { g } = solo(); hold(g, 90); const s = g.save(), h = new Game('BASE', 1, s); assert.equal(h.s.tide!.l, 90); assert.deepEqual(h.flood.s, g.flood.s); assert.equal(JSON.stringify(JSON.parse(h.save()).flood), JSON.stringify(JSON.parse(s).flood)); assert.equal(h.s.tide!.p, PH.peak);
  for (const hour of [30, 300, 1111]) { const o = JSON.parse(s); delete o.flood; o.hour = o.hourN = hour; delete o.plan.siege; const q = new Game('BASE', 1, JSON.stringify(o)); assert.equal(q.hour, hour); assert.equal(q.s.tide!.l, LOW); const p: Pl = [...q.pls.values()][0]; q.live = [p]; let first = 0; for (let k = hour; k < hour + 24 * 12; k += .5) { q.s.hour = k; if (k > q.plan.siege + 9) q.plan.siege += 96; q.flood.update(.5); if (!first && q.s.tide!.l > LOW) first = k - hour; } assert.ok(first >= 48, `น้ำเริ่มขึ้นหลังโหลด ${first} ชม.`); assert.ok(first < 24 * 9); }
});
void BAG_MAX;
