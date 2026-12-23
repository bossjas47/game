/** ฤดูฝนและน้ำหลาก: ความสูงพื้น ปฏิทิน เดินลุยน้ำ รถดับ ของเสียหาย กระสอบทราย เรือ บันทึกและโหลด */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Flood } from '../src/server/flood';
import { Game } from '../src/server/game';
import type { Pl, Veh } from '../src/server/types';
import { FL, MAP, OLD, PLAYER_R } from '../src/shared/const';
import { OBJS, OT, VEHS } from '../src/shared/defs';
import { boatOps, fits, floats, isBoat, sail, type Hull } from '../src/shared/boat';
import { BAG_CM, BAG_MAX, LOW, PEAK, PH, RISE, depthAt, heights, levelAt, soakIf, soaks, wade, type Tide } from '../src/shared/flood';
import { count, moveSpeed } from '../src/shared/inv';
import { T } from '../src/shared/items';
import { VF, encodeDrive, encodeMove, type MeS, type S2C } from '../src/shared/net';
import { generate } from '../src/shared/outer';
import { Bot } from './bots';
import { heal, join, kit, solo } from './kit';

/** ตั้งน้ำให้อยู่ที่ระดับนี้และทรงตัว */
const hold = (g: Game, l: number): void => { g.flood.s = { ...g.flood.s, want: 0, t0: g.hour - RISE - 1, pk: l, n: 0, said: 4 }; g.flood.step(); assert.equal(g.s.tide!.l, l); };
/** จำสถานะน้ำล่าสุดที่บอทได้รับ */
const watch = (b: Bot): { t?: Tide; all: string[] } => { const o: { t?: Tide; all: string[] } = { all: [] }, old = b.recv.bind(b); b.recv = d => { old(d); if (typeof d === 'string') for (const m of JSON.parse(d) as S2C[]) { if (m.k === 'tide') o.t = m.s; if (m.k === 'big') o.all.push(m.m); } }; return o; };
/** แถวที่เดินตรงจากที่สูงลงไปถึงริมคลองได้โดยไม่มีอะไรขวาง */
function lane(g: Game, len = 40): { z: number; x0: number; x1: number } { const w = g.w; for (let z = 140; z < 380; z++) { const a = w.river.a[z], x0 = a - len, x1 = a - 2; if (w.clear(x0 + .5, z + .5, x1 + .5, z + .5) && w.clear(x0 + .5, z + .1, x1 + .5, z + .1) && w.clear(x0 + .5, z + .9, x1 + .5, z + .9)) return { z: z + .5, x0: x0 + .5, x1: x1 + .5 }; } throw new Error('ไม่มีทางเดินลงคลอง'); }

test('ความสูงพื้นเหมือนกันทุกครั้งที่สร้าง ริมน้ำต่ำ ไกลน้ำสูง และทั้งอาคารสูงเท่ากัน', () => {
  for (const seed of [77, 4242]) {
    const w = generate(seed), h = heights(w), k = heights(generate(seed)); assert.deepEqual(h, k); assert.equal(heights(w), h); const { a, w: W } = w.river; let near = 0, far = 0, n = 0;
    for (let z = 10; z < OLD - 10; z += 3) { near += h[z * MAP + a[z] - 1] + h[z * MAP + a[z] + W[z]]; const x = a[z] - 50; far += h[z * MAP + x]; n++; } near /= n * 2; far /= n; assert.ok(near < 12, `ริมน้ำสูงเฉลี่ย ${near.toFixed(0)}`); assert.ok(far > 100 && far < 150, `ห่างน้ำ 50 ม. สูงเฉลี่ย ${far.toFixed(0)}`);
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
/** ช่องว่างกลางแจ้งในเมืองที่น้ำลึกระหว่าง a ถึง b และรอบ ๆ ว่างพอวางของ */
function pool(g: Game, a: number, b: number, n = 2): [number, number] { const w = g.w; for (let z = 150; z < 370; z++) for (let x = 290; x < 350; x++) { let ok = true; for (let j = -n; j <= n && ok; j++) for (let i = -n; i <= n; i++) { const q = (z + j) * MAP + x + i, d = depthAt(g.s, x + i + .5, z + j + .5); if (w.at[q] || w.block[q] || w.bld[q] || w.kN[q] || w.kW[q] || (w.floor[q] !== FL.grass && w.floor[q] !== FL.dirt && w.floor[q] !== FL.concrete) || d < a || d > b) { ok = false; break; } } if (ok) return [x, z]; } throw new Error(`ไม่มีที่ว่างที่น้ำลึก ${a}–${b}`); }
/** เดินชั่วโมงเกมของโมดูลน้ำอย่างเดียว */
const pass = (g: Game, hours: number): void => { for (let i = 0; i < hours * 2; i++) { g.s.hour += .5; for (let k = 0; k < 4; k++) g.flood.update(.5); } g['flush'](); };

test('ของในตู้เตี้ยเสียทีละน้อย ของบนชั้นยกและบนที่สูงอยู่ครบ ของบนพื้นลอยหาย แปลงผักตาย กองไฟดับ', () => {
  const { g, p, b } = solo(); hold(g, 88); g.flood.s.t0 = g.hour - RISE - 1; const [x, z] = pool(g, 35, 75), dry = pool({ ...g, s: { ...g.s } } as Game, 0, 0), put = (id: string, X: number, Z: number): string => { const o = g.addObj(OT(id), X, Z, 0); g.conts.set('o' + o.id, [g.item('rice', 20), g.item('para', 10), g.item('battery', 10), g.item('cannedfish', 6), g.item('plank', 5), g.item('water', 2)]); return 'o' + o.id; };
  const low = put('pcrate', x, z), high = put('hishelf', x - 2, z + 2), far = put('pcrate', dry[0], dry[1]), n = (k: string, i: string): number => count(g.conts.get(k)!, i), all = ['rice', 'para', 'battery'].map(i => n(high, i)); assert.ok(soakIf(g.s, 88, g.w.objs.get(+low.slice(1))!) > 25); assert.equal(soakIf(g.s, 88, g.w.objs.get(+high.slice(1))!), 0); assert.ok(soaks(T('rice')) && soaks(T('para')) && soaks(T('s_corn')) && soaks(T('walkie')) && !soaks(T('cannedfish')) && !soaks(T('nails')) && !soaks(T('q_coil')));
  const plot = g.addObj(OT('plot'), x + 1, z - 2, 0), fire = g.addObj(OT('campfire'), x + 2, z, 0); g.setOs(plot.id, { crop: { k: 'corn', g: .4, w: .5 } }); g.setOs(fire.id, { fire: 5 }); p.x = x + .5; p.z = z + 1.7; g.dropItem(g.item('nails', 5), x + .5, z + 1.5); g.dropItem(g.item('q_coil'), x + .5, z + 1.5); g.dropItem(g.item('nails', 5), dry[0] + .5, dry[1] + .5);
  p.cont = low; b.msgs.length = 0; pass(g, 4); assert.ok(n(low, 'rice') > 8 && n(low, 'rice') < 20, `สี่ชั่วโมงแรกข้าวเหลือ ${n(low, 'rice')}`); assert.ok(b.msgs.some(m => m.k === 'cont' && m.items?.length), 'หน้าต่างที่เปิดอยู่ต้องเห็นของลดลง'); assert.ok(b.msgs.some(m => m.k === 'msg' && /เสียไปแล้ว/.test(m.m)), 'ต้องเตือน'); assert.ok(!g.s.os.get(plot.id)?.crop, 'ผักใต้น้ำต้องตาย'); assert.equal(g.s.os.get(fire.id)?.fire, 0);
  pass(g, 20); assert.ok(n(low, 'rice') + n(low, 'battery') < 14, `หนึ่งวันในน้ำเหลือ ${n(low, 'rice')} ${n(low, 'battery')} จาก 30 (ปกติราว 4)`); assert.equal(n(low, 'cannedfish'), 6); assert.equal(n(low, 'plank'), 5); assert.equal(n(low, 'water'), n(high, 'water'));
  for (const k of [high, far]) assert.deepEqual(['rice', 'para', 'battery'].map(i => n(k, i)), all, 'ของที่ไม่โดนน้ำต้องอยู่ครบ'); for (let i = 0; i < 90; i++) g.flood['drift'](); const L = [...g.items.values()]; assert.equal(L.filter(i => i.t === T('nails')).length, 1, 'ของบนพื้นที่จมน้ำต้องลอยไป'); assert.equal(L.filter(i => i.t === T('q_coil')).length, 1, 'ชิ้นส่วนภารกิจห้ามหาย');
});
test('กระสอบทรายวางได้เฉพาะในเขตฐาน กองละ 3 ซม. ไม่เกิน 40 ซม. และน้ำในฐานตื้นลงจริง', () => {
  const { g, p, b } = solo(); hold(g, 88); const [x, z] = pool(g, 45, 80), at = (): number => depthAt(g.s, x + .5, z + .5), d0 = at(); p.x = x + .5; p.z = z + 1.5; heal(p); kit(g, p, ['rag', 60], ['shovel', 1]); p.prot = 1e9; const build = (X: number, Z: number): void => { b.cmd({ k: 'build', id: 'sandbag', x: X, z: Z, r: 0, e: -1 }); for (let i = 0; i < 160; i++) { g.zeds.list.length = 0; g.zeds.by.clear(); p.s.st = 100; g.tick(); } }; const bags = (): number => [...g.added.values()].filter(o => OBJS[o.t].id === 'sandbag').length;
  build(x - 1, z); assert.equal(bags(), 0, 'ยังไม่มีฐานต้องวางไม่ได้'); g.addObj(OT('baseflag'), x + 1, z, 0); g.base.find(); g.flood.step(); b.msgs.length = 0; build(x - 1, z); assert.equal(bags(), 1); assert.equal(count(p.inv, 'rag'), 58); assert.equal(g.s.tide!.d, BAG_CM); assert.ok(b.msgs.some(m => m.k === 'msg' && /กันน้ำเข้าฐานได้ 3 ซม/.test(m.m))); assert.ok(Math.abs(d0 - at() - BAG_CM) < .01);
  for (let i = 0; i < 20; i++) g.addObj(OT('sandbag'), x - 9 + (i % 5) * 3, z - 8 + Math.floor(i / 5), 0); g.flood.step(); assert.equal(g.s.tide!.d, BAG_MAX); assert.ok(Math.abs(d0 - at() - BAG_MAX) < .01, `ลดจาก ${d0} เหลือ ${at()}`); assert.ok(wade(at()) > wade(d0)); for (let i = 0; i < 3; i++) g.addObj(OT('sandbag'), x + 40, z + i, 0); g.flood.step(); assert.equal(g.s.tide!.d, BAG_MAX);
  const s = g.save(), h = new Game('BASE', 1, s); assert.equal(h.s.tide!.d, BAG_MAX);
});
test('รถจอดในน้ำลึก: เครื่องดับ เสียหาย และสตาร์ทไม่ติดจนกว่าจะพ้นน้ำ', () => {
  const { g, p, b } = solo(0); hold(g, 88); const v = [...g.vehs.values()].find(q => VEHS[q.k].id === 'pickup' || VEHS[q.k].id === 'sedan')!, [x, z] = pool(g, 45, 80, 1); v.x = x + .5; v.z = z + .5; v.key = true; v.bat = 90; v.fuel = 20; v.hp = VEHS[v.k].hp; v.seats[0] = p.id; p.veh = v.id; p.seat = 0; v.fl |= VF.engine; for (let i = 0; i < 30; i++) g.tick(); assert.ok(!(v.fl & VF.engine), 'เครื่องต้องดับ'); assert.ok(v.hp < VEHS[v.k].hp * .9); const hp = v.hp;
  b.msgs.length = 0; for (let k = 0; k < 8; k++) { b.cmd({ k: 'engine' }); for (let i = 0; i < 60; i++) g.tick(); assert.ok(!(v.fl & VF.engine), 'สตาร์ทติดกลางน้ำ'); } assert.ok(b.msgs.some(m => m.k === 'msg' && /น้ำ/.test(m.m))); assert.equal(v.hp, hp);
  hold(g, -30); for (let k = 0; k < 20 && !(v.fl & VF.engine); k++) { b.cmd({ k: 'engine' }); for (let i = 0; i < 60; i++) g.tick(); } assert.ok(v.fl & VF.engine, 'พ้นน้ำแล้วต้องสตาร์ทได้');
});
/** ขับเรือเหมือนเครื่องผู้เล่น: หันหาจุดหมายแล้วเร่ง ส่งตำแหน่งทุก 80 มิลลิวินาที คืนวินาทีที่ใช้ */
function helm(g: Game, b: Bot, v: { id: number } & Hull, to: [number, number], max: number, near = 1.2): number {
  const h: Hull = { k: v.k, x: v.x, z: v.z, a: v.a, v: 0, steer: 0 }; let t = 0, n = 0; for (; t < max && Math.hypot(to[0] - h.x, to[1] - h.z) > near; t += .02) { const q = Math.atan2(to[0] - h.x, to[1] - h.z) - h.a, d = Math.atan2(Math.sin(q), Math.cos(q)), on = (g.vehs.get(v.id)!.fl & VF.engine) > 0; sail(g.s, h, .02, Math.abs(d) > 1.4 ? .35 : 1, Math.max(-1, Math.min(1, d * 1.7)), false, on); if (++n % 4 === 0) b.send(encodeDrive({ id: v.id, x: h.x, z: h.z, a: h.a, v: h.v, steer: h.steer, fl: on ? VF.engine : 0 })); if (n % 5 === 0) { g.zeds.list.length = 0; g.zeds.by.clear(); g.tick(); } } const r = g.vehs.get(v.id)!; assert.ok(Math.hypot(r.x - h.x, r.z - h.z) < 1, `เซิร์ฟเวอร์เห็นเรือห่าง ${Math.hypot(r.x - h.x, r.z - h.z).toFixed(2)}`); return t;
}
const run = (g: Game, s: number): void => { for (let i = 0; i < s * 20; i++) { g.zeds.list.length = 0; g.zeds.by.clear(); g.tick(); } };
/** เรือของอำเภอ ไม่นับเรือทะเลเลข 225–232 ซึ่งตรวจใน coast.test.ts */
const river = (g: Game): Veh[] => [...g.vehs.values()].filter(v => isBoat(v.k) && !(v.id >= 225 && v.id <= 232));
test('มีเรือแปดลำทุกเมืองทั้งห้องใหม่และเซฟเก่า จอดบนน้ำ ลงจากฝั่งได้ และเลขรถไม่ชนกัน', () => {
  for (const seed of [77, 4242, 99, 5, 1234]) { const { g } = solo(0, seed), L = river(g); assert.equal(L.length, 8, `เมือง ${seed} มีเรือ ${L.length} ลำ`); assert.equal(L.filter(v => VEHS[v.k].id === 'longtail').length, 2);
    for (const v of L) { assert.ok(v.id < 256 && v.id > 200); assert.ok(fits(g.s, v.k, v.x, v.z, v.a)); let ok = false; for (let z = Math.floor(v.z) - 5; z <= v.z + 5 && !ok; z++) for (let x = Math.floor(v.x) - 5; x <= v.x + 5; x++) if (g.w.floor[z * MAP + x] !== FL.water && !g.w.block[z * MAP + x] && g.vehDist(v, x + .5, z + .5) < 1.2 && g.w.reach(x + .5, z + .5, v.x, v.z)) { ok = true; break; } assert.ok(ok, `เมือง ${seed} เรือที่ ${v.x},${v.z} ลงจากฝั่งไม่ได้`); }
    const o = JSON.parse(g.save()); delete o.flood; o.vehs = o.vehs.filter((v: { k: number }) => !isBoat(v.k)); const h = new Game('BASE', 1, JSON.stringify(o)); assert.equal(river(h).length, 8); const k = new Game('BASE', 1, h.save()); assert.equal(river(k).length, 8, 'โหลดซ้ำแล้วเรือต้องไม่งอก'); assert.equal(k.vehs.size, g.vehs.size, 'เรือทะเลก็ต้องไม่งอก'); }
});
test('ลงเรือพายจากฝั่ง ข้ามแม่น้ำ ขึ้นอีกฝั่ง ลงกลางน้ำไม่ได้ และพายขึ้นบกไม่ได้', () => {
  const { g, p, b } = solo(); const A = g.w.river.a, W = g.w.river.w, v = [...g.vehs.values()].find(q => VEHS[q.k].id === 'rowboat' && q.z > 380 && q.x < A[Math.floor(q.z)] + 4)!; assert.ok(v, 'ไม่มีเรือฝั่งตะวันตก'); let at: [number, number] | null = null; for (let z = Math.floor(v.z) - 3; z <= v.z + 3 && !at; z++) for (let x = Math.floor(v.x) - 4; x < v.x; x++) if (g.w.floor[z * MAP + x] !== FL.water && !g.w.block[z * MAP + x] && g.vehDist(v, x + .5, z + .5) < 1.3) { at = [x + .5, z + .5]; break; } assert.ok(at); [p.x, p.z] = at!; p.prot = 1e9;
  assert.deepEqual(boatOps(g.s, g.actor(p), v, v.x, v.z).map(o => o.op), ['seat:0', 'cont']); b.cmd({ k: 'op', o: 'veh', id: v.id, op: 'seat:0' }); run(g, 1); assert.equal(p.veh, v.id); assert.equal(p.seat, 0);
  const row = Math.floor(v.z), mid: [number, number] = [A[row] + W[row] / 2, row + .5]; helm(g, b, v, mid, 30, 2); b.cmd({ k: 'leave' }); run(g, .5); assert.equal(p.veh, v.id, 'กลางน้ำต้องลงไม่ได้'); const t = helm(g, b, v, [A[row] + W[row] - 1.6, row + .5], 40, 1.6); b.cmd({ k: 'leave' }); run(g, .5); assert.equal(p.veh, 0); assert.ok(p.x >= A[row] + W[row] && g.w.floor[Math.floor(p.z) * MAP + Math.floor(p.x)] !== FL.water, `ขึ้นฝั่งที่ ${p.x},${p.z}`); assert.ok(g.vehDist(v, p.x, p.z) <= 1.9, `ขึ้นฝั่งแล้วเรืออยู่ห่าง ${g.vehDist(v, p.x, p.z).toFixed(2)} ม.`); assert.ok(t < 25, `ใช้เวลา ${t}`); assert.equal(v.fuel, 0); assert.equal(b.tps, 1, 'ย้ายตำแหน่งแค่ตอนขึ้นฝั่ง');
  // พายเข้าหาตลิ่งเต็มแรง เรือต้องอยู่ในน้ำเสมอ และข้อความโกงที่วางเรือบนบกต้องถูกปฏิเสธ
  b.cmd({ k: 'op', o: 'veh', id: v.id, op: 'seat:0' }); run(g, 1); assert.equal(p.veh, v.id); const h: Hull = { k: v.k, x: v.x, z: v.z, a: Math.PI / 2, v: 0, steer: 0 }; for (let i = 0; i < 600; i++) { sail(g.s, h, .02, 1, 0, false, false); assert.ok(floats(g.s, h.x, h.z)); } assert.ok(h.x < A[Math.floor(h.z)] + W[Math.floor(h.z)]); const x0 = v.x; for (let i = 0; i < 20; i++) { b.send(encodeDrive({ id: v.id, x: v.x + .3, z: v.z, a: 1.57, v: 3, steer: 0, fl: 0 })); g.tick(); } assert.ok(floats(g.s, v.x, v.z), `เรือไปอยู่บนบก ${v.x} จาก ${x0}`);
  // หลุดจากเกมกลางแม่น้ำ: โผล่บนตลิ่ง ไม่ค้างกลางน้ำ
  v.x = mid[0]; v.z = mid[1]; p.x = v.x; p.z = v.z; g.exitVeh(p); assert.ok(g.w.floor[Math.floor(p.z) * MAP + Math.floor(p.x)] !== FL.water);
});
test('เรือหางยาวดึงเชือกสตาร์ท ไม่ใช้กุญแจหรือแบต เร็วกว่าเรือพาย กินน้ำมัน และเรือที่เกยตื้นเข็นลงน้ำได้', () => {
  const { g, p, b } = solo(); p.prot = 1e9; const v = [...g.vehs.values()].find(q => VEHS[q.k].id === 'longtail')!; v.seats[0] = p.id; p.veh = v.id; p.seat = 0; v.x = g.w.river.a[420] + 12; v.z = 420; v.a = 0; for (let i = 0; i < 20 && !(v.fl & VF.engine); i++) { b.cmd({ k: 'engine' }); run(g, 1.2); } assert.ok(v.fl & VF.engine, 'สตาร์ทไม่ติด'); const f = v.fuel, S = g.w.river, t = helm(g, b, v, [S.a[400] + 6, 400], 30, 2.5); console.log(`หางยาว 21 ม. ใช้ ${t.toFixed(1)} วิ น้ำมันลด ${(f - v.fuel).toFixed(2)} ลิตร`); assert.ok(t < 9); assert.ok(v.fuel < f); g.exitVeh(p);
  // น้ำหลาก: พายเข้าถนนที่จมน้ำได้ พอน้ำลดเรือเกยตื้น นั่งไม่ได้ ต้องเข็น
  hold(g, 88); const r = [...g.vehs.values()].find(q => VEHS[q.k].id === 'rowboat')!; let at: [number, number] | null = null; for (let z = 150; z < 370 && !at; z++) for (let x = g.w.river.a[z] - 9; x < g.w.river.a[z] - 4; x++) if (g.w.floor[z * MAP + x] !== FL.water && fits(g.s, r.k, x + .5, z + .5, 0)) { at = [x + .5, z + .5]; break; } assert.ok(at, 'ไม่มีที่ริมคลองให้เรือลอย'); [r.x, r.z] = at!; r.a = 0; p.x = r.x + .9; p.z = r.z; assert.equal(boatOps(g.s, g.actor(p), r, r.x, r.z)[0].op, 'seat:0'); hold(g, -30); assert.equal(boatOps(g.s, g.actor(p), r, r.x, r.z)[0].op, 'vpush'); b.cmd({ k: 'op', o: 'veh', id: r.id, op: 'seat:0' }); run(g, 1); assert.equal(p.veh, 0); p.x = r.x + .9; p.z = r.z; b.cmd({ k: 'op', o: 'veh', id: r.id, op: 'vpush' }); run(g, 9); assert.ok(floats(g.s, r.x, r.z), 'เข็นแล้วเรือต้องอยู่ในน้ำ'); assert.ok(g.w.floor[Math.floor(p.z) * MAP + Math.floor(p.x)] !== FL.water && g.vehDist(r, p.x, p.z) < 2.3);
});
test('เจ็ดคนลุยน้ำตอนน้ำสูงสุด ใช้เวลาต่อรอบเพิ่มขึ้นน้อยกว่าหนึ่งมิลลิวินาที', () => {
  const { g, p } = solo(), L: Pl[] = [p]; for (let i = 0; i < 6; i++) L.push(join(g, 'ลุย' + i).p); hold(g, 88); const at: [number, number][] = []; for (let z = 150; z < 370 && at.length < 7; z += 28) for (let x = g.w.river.a[z] - 12; x < g.w.river.a[z] - 3; x++) if (!g.w.block[z * MAP + x] && !g.w.bld[z * MAP + x] && depthAt(g.s, x + .5, z + .5) > 45) { at.push([x + .5, z + .5]); break; } assert.equal(at.length, 7);
  const put7 = (): void => L.forEach((q, i) => { [q.x, q.z] = at[i]; heal(q); q.prot = 1e9; }); const time = (n: number, f: () => void): number => { const t = performance.now(); for (let i = 0; i < n; i++) f(); return (performance.now() - t) / n; };
  const run7 = (l: number): number => { hold(g, l); put7(); for (let i = 0; i < 200; i++) g.tick(); return Math.min(...[0, 1, 2].map(() => { put7(); return time(400, () => g.tick()); })); }; const dry = run7(-55), wet = run7(88); put7(); const only = time(4000, () => g.flood.update(.05)); console.log(`รอบละ ${dry.toFixed(3)} มิลลิวินาทีตอนแห้ง ${wet.toFixed(3)} ตอนน้ำสูงสุด เฉพาะระบบน้ำ ${only.toFixed(4)}`); assert.ok(only < .5, `ระบบน้ำใช้ ${only}`); assert.ok(wet < dry + 1, `แห้ง ${dry} น้ำ ${wet}`);
});
test('ไม่มีใครติดอยู่กลางน้ำ: คนนั่งพายแทนคนที่หลุดไป เรือน้ำมันหมดยังพายเข้าฝั่งได้ เรือเปล่ากลับเข้าฝั่ง และห้องที่ปิดกลางแม่น้ำโหลดได้', () => {
  const { g, p, b } = solo(), two = join(g, 'คนนั่ง'), R = g.w.river, z = 420, mid = R.a[z] + R.w[z] / 2, dry = (q: { x: number; z: number }): boolean => g.w.floor[Math.floor(q.z) * MAP + Math.floor(q.x)] !== FL.water; p.prot = two.p.prot = 1e9; const near = (v: { x: number; z: number; id: number }): boolean => { for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = Math.floor(v.x) + i, y = Math.floor(v.z) + j; if (dry({ x, z: y }) && !g.w.block[y * MAP + x] && g.vehDist(g.vehs.get(v.id)!, x + .5, y + .5) <= 1.6 && g.w.reach(x + .5, y + .5, v.x, v.z)) return true; } return false; };
  const put = (id: string, ...L: Pl[]): Parameters<typeof g.vehMsg>[0] => { const v = [...g.vehs.values()].find(q => VEHS[q.k].id === id)!; v.x = mid; v.z = z + .5; v.a = 0; v.v = 0; v.seats.fill(0); L.forEach((q, i) => { v.seats[i] = q.id; q.veh = v.id; q.seat = i; q.x = v.x; q.z = v.z; }); return v; };
  // คนพายหลุดจากเกม คนนั่งได้พายแทนและพาเรือเข้าฝั่งเอง
  const v = put('rowboat', p, two.p); g.exitVeh(p); assert.ok(dry(p)); assert.equal(v.seats[0], two.p.id); assert.equal(two.p.seat, 0); assert.ok(Math.abs(v.x - mid) < .01, 'ยังมีคนอยู่ เรือต้องไม่กระโดดเข้าฝั่ง'); helm(g, two.b, v, [R.a[z] + 1.6, z + .5], 40, 1.4); two.b.cmd({ k: 'leave' }); run(g, .5); assert.equal(two.p.veh, 0); assert.ok(dry(two.p));
  // คนเดียวหลุดกลางน้ำ เรือเปล่ากลับมาอยู่ริมฝั่งที่ลงได้
  put('rowboat', p); g.exitVeh(p); assert.ok(dry(p)); assert.ok(near(v), `เรือค้างอยู่ที่ ${v.x},${v.z}`); assert.ok(fits(g.s, v.k, v.x, v.z, v.a));
  // น้ำมันหมดกลางแม่น้ำ: สตาร์ทไม่ได้ แต่ยังพายช้า ๆ เข้าฝั่งแล้วขึ้นบกได้
  const t = put('longtail', p); t.fuel = 0; b.cmd({ k: 'engine' }); run(g, 1.5); assert.ok(!(t.fl & VF.engine)); const sec = helm(g, b, t, [R.a[z] + 1.8, z + .5], 90, 1.6); b.cmd({ k: 'leave' }); run(g, .5); console.log(`น้ำมันหมดกลางแม่น้ำ พายเข้าฝั่ง ${(mid - R.a[z]).toFixed(0)} ม. ใช้ ${sec.toFixed(0)} วิ`); assert.equal(p.veh, 0); assert.ok(dry(p)); assert.ok(sec > 5 && sec < 60, `${sec}`);
  // ห้องปิดตอนมีสองคนอยู่กลางแม่น้ำ
  put('rowboat', p, two.p); const h = new Game('BASE', 1, g.save()); assert.equal(h.pls.size, 2); for (const q of h.pls.values()) { assert.equal(q.veh, 0); assert.ok(dry(q), `${q.name} ค้างกลางน้ำ`); } const o = h.vehs.get(v.id)!; assert.ok(o.seats.every(q => !q)); assert.ok(near(o) || Math.abs(o.x - mid) > 1, `เรือค้างที่ ${o.x},${o.z}`);
});
