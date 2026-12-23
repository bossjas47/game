/** กลุ่มโจร: ดักบนถนน ต่อรอง สู้ หนี ปล้นฐาน ค่าย แลกของ และบันทึก */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/server/game';
import { lane, type Gang } from '../src/server/gang';
import { B, type Bad } from '../src/server/thug';
import type { Conn, Pl, Veh } from '../src/server/types';
import { MAP, angTo } from '../src/shared/const';
import { OT } from '../src/shared/defs';
import { BAND0, GA, bill, gangOps, isBand, pcs, total, type GangS } from '../src/shared/gang';
import { count } from '../src/shared/inv';
import { T, def, type Item } from '../src/shared/items';
import { VF, type S2C } from '../src/shared/net';
import { inCore, inYard } from '../src/shared/outer';
import { PS } from '../src/shared/story';
import { Bot } from './bots';
import { fort, heal, join, kit, secs, solo } from './kit';

const last = <K extends S2C['k']>(b: Bot, k: K): Extract<S2C, { k: K }> | undefined => b.msgs.filter(m => m.k === k).at(-1) as Extract<S2C, { k: K }> | undefined;
const gang = (g: Game): Gang => g.gang, view = (b: Bot): GangS => last(b, 'gang')!.s;
/** ปิดเรื่องอื่นที่อาจแทรกเข้ามา */
function still(g: Game, h = 33): void { g.folk.next = g.plan.horde = g.plan.ghost = g.plan.supply = g.plan.siege = g.plan.heli = g.plan.rainAt = 1e9; g['rainTo'] = g.s.rain = 0; g.s.hour = h; g['hourN'] = Math.floor(h) + 1; g.gang.next = g.gang.raid = 1e9; }
/** ยืนบนถนนนอกเมืองที่ดักได้ หันหน้าไปทางที่จะเดิน */
function road(g: Game, p: Pl): void {
  const w = g.w; for (let z = 150; z < 430; z += 7) for (let x = 54; x < 74; x++) { const r = lane(w, x, z + .5); if (!r?.v || r.w > 5 || inCore(x, z)) continue; for (const a of [0, Math.PI]) { p.x = r.c; p.z = z + .5; p.a = a; p.spd = 2.3; if (g.gang.toll(p)) return; } } assert.fail('หาถนนที่ดักได้ไม่เจอ');
}
/** เดินไปหาคนที่ดักจนโดนเรียก */
function halt(g: Game, p: Pl, s = 12): void { for (let i = 0; i < s * 20 && gang(g).act?.st === 0; i++) { const b = gang(g).men[0].p, d = Math.hypot(b.x - p.x, b.z - p.z); if (d > 9) { [p.x, p.z] = g.w.move(p.x, p.z, (b.x - p.x) / d * .12, (b.z - p.z) / d * .12, .27); p.a = angTo(b.x - p.x, b.z - p.z); } secs(g, .05); } assert.equal(gang(g).act?.st, 1, 'ไม่มีใครเรียกให้หยุด'); }
/** กลุ่มโจรดักผู้เล่นที่ถือของตามนี้ */
function stop(g: Game, p: Pl, ...L: [string, number][]): void { still(g); kit(g, p, ...L); p.prot = 0; road(g, p); halt(g, p); }
/** จับอาวุธในกระเป๋าไว้ในมือ */
const wield = (p: Pl, id: string): void => { const i = p.inv.find(q => q.t === T(id))!; if (def(i.t).gun) i.c = 12; p.eq.main = i.u; };
/** สู้กับคนที่ใกล้ที่สุดแบบคนเล่นทั่วไป: เดินเข้าไปตี หรือยิง */
function brawl(g: Game, p: Pl, b: Bot, s: number, o: { gun?: boolean; heal?: boolean } = {}): number {
  let t = 0; for (; t < s * 20 && !p.dead; t++) {
    const l = gang(g).men.filter(m => gang(g).foe(m)).map(m => ({ m, d: Math.hypot(m.p.x - p.x, m.p.z - p.z) })).sort((x, y) => x.d - y.d)[0]; if (!l) { if (!gang(g).act) break; secs(g, .05); continue; }
    const q = l.m.p, a = angTo(q.x - p.x, q.z - p.z); p.a = a; if (o.heal) heal(p); if (o.gun ? l.d < 15 : l.d < 1.5) b.cmd({ k: 'atk', a }); if (l.d > (o.gun ? 7 : 1.1)) { [p.x, p.z] = g.w.move(p.x, p.z, Math.sin(a) * .2, Math.cos(a) * .2, .27); p.spd = 4; } secs(g, .05);
  } return t / 20;
}

test('ดักบนถนนนอกเมือง: เตือนก่อน บอกราคาจากของที่มีจริง จ่ายแล้วของหายจากกระเป๋าและไม่โดนกวนอีกหนึ่งวัน', () => {
  const { g, p, b } = solo(); still(g); kit(g, p, ['cannedfish', 8], ['ammo9', 40], ['bandage', 4], ['machete', 1], ['serum', 1]); road(g, p); const G = gang(g), men = [...G.men];
  assert.equal(men.length, 2, 'มาคนเดียวต้องเจอแค่ 2 คน'); for (const m of men) { assert.ok(isBand(m.p.id)); assert.ok(Math.hypot(m.p.x - p.x, m.p.z - p.z) > 19, 'โผล่ใกล้เกินไป'); assert.ok(!inCore(m.p.x, m.p.z)); } assert.ok(men.every(m => m.i !== 0), 'หัวหน้าไม่ออกมาดักเอง'); assert.equal(view(b).k, false);
  halt(g, p); secs(g, .3); const s = view(b), D = s.deal!; assert.ok(s.k && D && !D.r && D.h); assert.equal(D.to, p.id); assert.ok(D.p.length > 0 && D.p.length <= 3, JSON.stringify(D.p)); assert.ok(b.msgs.some(m => m.k === 'chat' && m.id === BAND0 + D.by && m.m.length > 5), 'ไม่มีเสียงตะโกน');
  for (const [t, n] of D.p) { assert.ok(pcs(p.inv, t) >= n * 2, `ขอ${def(t).n}มากไป`); assert.ok(['food', 'drink', 'ammo', 'med'].includes(def(t).cat)); assert.notEqual(def(t).id, 'serum'); } assert.ok(Math.abs(D.e / 1000 - g.time - 30) < 2.5, 'ต้องมีเวลาคิดราว 30 วินาที');
  secs(g, 6); assert.equal(G.act?.st, 1); assert.equal(p.s.hp, 100, 'ระหว่างคุยห้ามทำร้าย'); assert.ok(G.men.every(m => m.st === B.stand));
  const had = D.p.map(([t]) => pcs(p.inv, t)); b.cmd({ k: 'deal', o: 'pay' }); secs(g, .3); D.p.forEach(([t, n], i) => assert.equal(pcs(p.inv, t), had[i] - n, `${def(t).n}ไม่หายจากกระเป๋า`)); D.p.forEach(([t]) => assert.equal(pcs(b.inv, t), pcs(p.inv, t), 'หน้าจอไม่รู้ว่าของหาย'));
  assert.equal(view(b).deal, undefined); assert.equal(view(b).a, GA.paid); assert.ok(view(b).to - g.hour > 20 && view(b).to - g.hour < 30); assert.ok(G.next > g.hour + 19); assert.equal(count(p.inv, 'serum'), 1);
  for (let i = 0; i < 80 && G.men.length; i++) { p.x += 0; secs(g, 1); if (i === 20) { p.x -= 0; const m = G.men[0]?.p; if (m) { const d = Math.hypot(p.x - m.x, p.z - m.z) || 1; p.x += (p.x - m.x) / d * 14; p.z += (p.z - m.z) / d * 14; } } } assert.equal(G.men.length, 0, 'จ่ายแล้วต้องเดินจากไป'); secs(g, .6); /* กลุ่มสรุปผลทุกครึ่งวินาที */ assert.equal(G.act, null); assert.equal(p.s.hp, 100);
  secs(g, .6); assert.ok(view(b).loot.length > 0 && view(b).at, 'ของที่จ่ายต้องไปอยู่ในค่าย'); G.next = 0; for (const m of [0, 1, 2]) { void m; p.spd = 2.3; G['scout'](g.hour); } assert.equal(G.act, null, 'จ่ายแล้วต้องไม่ดักซ้ำ');
});

test('ต่อรองสำเร็จราคาลดเหลือราวครึ่ง ต่อรองพลาดเขาโกรธและเหลือเวลาน้อยลง ต่อได้ครั้งเดียว', () => {
  const { g, p, b } = solo(); stop(g, p, ['cannedfish', 12], ['ammo9', 60], ['rice', 6], ['stick', 1]); const G = gang(g); secs(g, .2); const was = view(b).deal!; G.luck = () => 0; b.cmd({ k: 'deal', o: 'haggle' }); secs(g, .2); const now = view(b).deal!; assert.ok(total(now.p) < total(was.p) * .7, `${bill(was.p)} -> ${bill(now.p)}`); assert.equal(now.h, false); assert.equal(G.act?.st, 1);
  b.cmd({ k: 'deal', o: 'haggle' }); secs(g, .2); assert.deepEqual(view(b).deal!.p, now.p, 'ต่อซ้ำไม่ได้'); b.cmd({ k: 'deal', o: 'pay' }); secs(g, .2); assert.equal(view(b).a, GA.paid);
  const B2 = solo(1, 78); stop(B2.g, B2.p, ['cannedfish', 12], ['ammo9', 60], ['stick', 1]); gang(B2.g).luck = () => .99; secs(B2.g, .2); const w2 = view(B2.b).deal!, m0 = gang(B2.g).mood; B2.b.cmd({ k: 'deal', o: 'haggle' }); secs(B2.g, .2); const n2 = view(B2.b).deal!; assert.deepEqual(n2.p, w2.p); assert.equal(n2.h, false); assert.ok(n2.e / 1000 - B2.g.time < 12.5 && n2.e / 1000 - B2.g.time > 9, 'เวลาต้องเหลือน้อยลงแต่ยังพอจ่ายทัน'); assert.ok(gang(B2.g).mood < m0);
  B2.b.cmd({ k: 'deal', o: 'pay' }); secs(B2.g, .2); assert.equal(view(B2.b).a, GA.paid, 'โกรธแล้วก็ยังจ่ายได้'); assert.equal(B2.p.s.hp, 100);
});

test('ขู่: มีปืนและมีเพื่อนเขาถอยเอง ขู่ไม่สำเร็จได้สู้ และคนเดียวถือมีดพร้าเอาชนะได้', () => {
  const { g, p, b } = solo(); stop(g, p, ['cannedfish', 6], ['pistol', 1], ['ammo9', 40]); wield(p, 'pistol'); gang(g).luck = () => 0; b.cmd({ k: 'deal', o: 'fight' }); secs(g, .3); assert.equal(gang(g).act?.st, 3); assert.ok(gang(g).men.every(m => m.st === B.flee && m.calm), 'ต้องเดินจากไปเอง'); assert.equal(count(p.inv, 'cannedfish'), 6); secs(g, 4); assert.equal(p.s.hp, 100);
  let win = 0; for (let k = 0; k < 8; k++) { const q = solo(0, 80 + k); stop(q.g, q.p, ['cannedfish', 6], ['machete', 1], ['bandage', 6]); wield(q.p, 'machete'); gang(q.g).luck = () => .5; q.b.cmd({ k: 'deal', o: 'fight' }); secs(q.g, .1); assert.equal(gang(q.g).act?.st, 2); assert.equal(view(q.b).a, GA.hate); brawl(q.g, q.p, q.b, 60); if (!q.p.dead && q.p.s.hp > 0) win++; }
  assert.ok(win >= 5, `คนเดียวชนะ ${win}/8`);
});

test('ระดับสบาย: ไม่ทำอะไรเลยก็ไม่ตาย โดนจนเกือบหมดแรงแล้วเขาหยิบของที่ขอแล้วไป', () => {
  for (let k = 0; k < 4; k++) { const { g, p, b } = solo(0, 90 + k); g.opt.diff = 0; stop(g, p, ['cannedfish', 8], ['ammo9', 40]); gang(g).luck = () => .99; const at = [p.x, p.z]; b.cmd({ k: 'deal', o: 'fight' }); let low = 100; for (let i = 0; i < 1600 && !p.dead; i++) { p.x = at[0]; p.z = at[1]; secs(g, .05); low = Math.min(low, p.s.hp); if (!gang(g).act) break; } assert.ok(!p.dead, 'ระดับสบายต้องไม่ตาย'); assert.ok(low > 0); if (low < 30) assert.ok(count(p.inv, 'cannedfish') < 8 || count(p.inv, 'ammo9') < 40, 'ต้องเสียของ'); }
});

test('วิ่งหนีได้: เขายิงไล่แป๊บเดียวแล้วเลิก ไม่ตามเข้าเมือง', () => {
  let hurt = 0; for (let k = 0; k < 5; k++) { const { g, p } = solo(0, 100 + k); stop(g, p, ['cannedfish', 6]); const m = gang(g).men[0].p, a = angTo(p.x - m.x, p.z - m.z); let t = 0; for (; t < 600 && gang(g).act && gang(g).act!.st !== 3; t++) { [p.x, p.z] = g.w.move(p.x, p.z, Math.sin(a) * .21, Math.cos(a) * .21, .27); p.spd = 4.2; secs(g, .05); } assert.ok(!p.dead); assert.ok(t < 520, 'ต้องเลิกตามเองในครึ่งนาที'); hurt += 100 - p.s.hp; assert.equal(count(p.inv, 'cannedfish'), 6); }
  assert.ok(hurt / 5 < 45, `หนีแล้วเจ็บเฉลี่ย ${hurt / 5}`);
});

/** ขับรถบนถนนนอกเมืองไปหาคนที่ดัก จอดตรงที่โดนเรียกพอดี */
function ride(g: Game, p: Pl): Veh {
  still(g); kit(g, p, ['cannedfish', 8], ['ammo9', 40]); p.prot = 0; const w = g.w, v = [...g.vehs.values()].find(q => g.vd(q).seats.length >= 4)!; v.fl |= VF.engine; v.fuel = 30; v.seats[0] = p.id; p.veh = v.id; p.seat = 0; let ok = false;
  for (let z = 150; z < 430 && !ok; z += 7) for (let x = 54; x < 74 && !ok; x++) { const r = lane(w, x, z + .5); if (!r?.v || r.w > 5 || inCore(x, z)) continue; for (const a of [0, Math.PI]) { v.x = p.x = r.c; v.z = p.z = z + .5; v.a = p.a = a; v.v = 6; if ((ok = g.gang.toll(p))) break; } } assert.ok(ok, 'หาถนนที่ดักรถได้ไม่เจอ');
  for (let i = 0; i < 400 && gang(g).act?.st === 0; i++) { const s = Math.sign(gang(g).men[0].p.z - v.z); v.z += s * .3; p.z = v.z; v.v = 6; secs(g, .05); } v.v = 0; secs(g, .1); assert.equal(gang(g).act?.st, 1, 'ไม่มีใครเรียกรถให้หยุด'); return v;
}
const away = (g: Game, p: Pl): number => Math.min(...gang(g).men.map(m => Math.hypot(m.p.x - p.x, m.p.z - p.z)));

test('ขับรถมาเจอด่าน: เรียกแต่ไกล จ่ายจากในรถได้ ลงจากรถไม่ถือว่าหนี ขับหนีได้ และโหลดเซฟแล้วไม่โดนหาว่าหนี', () => {
  const { g, p, b } = solo(); ride(g, p); const d0 = away(g, p); assert.ok(d0 > 20 && d0 < 28, `เรียกที่ ${d0.toFixed(1)} เมตร`); secs(g, 1); g.exitVeh(p); assert.equal(p.veh, 0); secs(g, 2); assert.equal(gang(g).act?.st, 1, 'ลงจากรถแล้วต้องยังคุยกันอยู่'); const { h } = again(g, p); secs(h, 2); assert.equal(gang(h).act?.st, 1, 'โหลดแล้วต้องยังคุยกันอยู่'); const n = count(p.inv, 'cannedfish'); b.cmd({ k: 'deal', o: 'pay' }); secs(g, .2); assert.equal(view(b).a, GA.paid); assert.ok(count(p.inv, 'cannedfish') < n);
  const c = solo(0, 78), v = ride(c.g, c.p), m = gang(c.g).men[0].p, s = Math.sign(v.z - m.z), was = v.hp; let t = 0; for (; t < 900 && gang(c.g).act && gang(c.g).act!.st !== 3; t++) { v.z += s * .45; v.v = 9; c.p.z = v.z; secs(c.g, .05); } assert.ok(gang(c.g).hate > c.g.hour, 'ขับหนีแล้วเขาต้องโกรธ'); assert.ok(t < 600, 'ต้องเลิกตามเอง'); assert.ok(!c.p.dead && c.p.s.hp > 40, `ขับหนีแล้วเหลือ ${c.p.s.hp}`); assert.ok(was >= v.hp); assert.equal(count(c.p.inv, 'cannedfish'), 8);
});

// ───────── ปล้นฐาน ─────────
const L9: [string, number][] = [['cannedfish', 20], ['ammo9', 80], ['rice', 6], ['bandage', 10], ['plank', 5]];
/** ตั้งฐานในบ้านที่มีลังของ โจรมาถึงในอีก wait ชั่วโมงเกม คืนลังกับตำแหน่งธง */
function house(g: Game, ps: Pl[], wait = 1): { x: number; z: number; crate: Item[] } {
  still(g, 57); const F = fort(g, ps), w = g.w; for (const q of ps) q.prot = 0; let c: Item[] | null = null; for (let r = 1; r < 8 && !c; r++) for (let dz = -r; dz <= r && !c; dz++) for (let dx = -r; dx <= r && !c; dx++) { const x = Math.floor(F.x) + dx, z = Math.floor(F.z) + dz, i = z * MAP + x; if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || w.block[i] || w.at[i]?.length || w.bld[i] !== F.bld) continue; const o = g.addObj(OT('pcrate'), x, z, 0, 0); c = L9.map(([t, n]) => g.item(t, n)); g.conts.set('o' + o.id, c); } assert.ok(c); g.gang.raid = 57 + wait; return { x: F.x, z: F.z, crate: c! };
}
/** เดินเวลาจนโจรมาถึงและบอกราคา */
function knock(g: Game, s = 150): void { for (let i = 0; i < s && gang(g).act?.st !== 1; i++) secs(g, 1); assert.equal(gang(g).act?.st, 1, 'โจรไม่มาถึงหน้าฐาน'); }
const goods = (g: Game): Item[] => gang(g).box.flatMap(i => g.conts.get('o' + i) ?? []);

test('ปล้นฐาน: วิทยุเตือนก่อนราวหนึ่งชั่วโมงเกม หยุดหน้าฐานบอกราคาไม่เกินหนึ่งในสี่ของลัง จ่ายจากลังแล้วเขากลับไป', () => {
  const { g, p, b } = solo(); const H = house(g, [p], 2.2), G = gang(g); secs(g, 60); assert.ok(!b.msgs.some(m => m.k === 'big'), 'ยังไม่ถึงเวลาเตือน'); assert.equal(G.men.length, 0); for (let i = 0; i < 60 && !G.warned; i++) secs(g, 1); assert.ok(b.msgs.some(m => m.k === 'big' && m.m.includes('โจร')), 'ไม่มีคำเตือน'); const at = g.hour; secs(g, .6); const R = view(b).raid!; assert.ok(R && R[0] - at > .8 && R[0] - at < 1.2, 'ต้องเตือนก่อนราวหนึ่งชั่วโมง'); assert.ok(Math.hypot(R[1] - H.x, R[2] - H.z) > 26);
  knock(g); const near = Math.hypot(G.act!.x - H.x, G.act!.z - H.z), D = view(b).deal!; assert.ok(near > 5 && near < 26, `หยุดห่างธง ${near.toFixed(1)}`); assert.ok(D.r && [...G.men].length === 3, 'คนเดียวที่ฐาน มา 3 คน'); assert.equal(G.men.some(m => m.i === 0), true, 'หัวหน้ามาเอง'); assert.equal(g.w.bld[Math.floor(G.act!.z) * 512 + Math.floor(G.act!.x)] === 0, true, 'ต้องหยุดข้างนอก');
  for (const [t, n] of D.p) { assert.ok(n <= Math.max(1, Math.round(pcs(H.crate, t) * .25)), `ขอ${def(t).n} ${n} จาก ${pcs(H.crate, t)}`); assert.notEqual(def(t).id, 'plank'); } p.inv = []; const had = D.p.map(([t]) => pcs(H.crate, t)); secs(g, 5); assert.equal(p.s.hp, 100); b.cmd({ k: 'deal', o: 'pay' }); secs(g, .3);
  D.p.forEach(([t, n], i) => assert.equal(pcs(H.crate, t), had[i] - n, 'ต้องตัดจากลังในฐาน')); assert.equal(view(b).a, GA.paid); assert.ok(view(b).to - g.hour > 45, 'จ่ายแล้วอยู่ได้ราวสองวันขึ้นไป'); assert.ok(G.raid > view(b).to - 30 && G.raid > g.hour + 40); for (let i = 0; i < 60 && G.men.length; i++) secs(g, 1); assert.equal(G.men.length, 0); D.p.forEach(([t, n]) => assert.equal(pcs(goods(g), t), n, 'ของที่จ่ายไปอยู่ในลังที่ค่าย')); assert.ok(G.box.every(i => inYard(g.w.objs.get(i)!)));
});

test('ปล้นฐาน: ไม่ยอมจ่ายก็สู้กัน เขาเข้ามาในบ้าน ขนของกลับค่าย และคนที่ฐานเอาชนะได้', () => {
  const { g, p, b } = solo(0, 78), H = house(g, [p]), G = gang(g); knock(g); G.luck = () => .99; b.cmd({ k: 'deal', o: 'fight' }); secs(g, .1); assert.equal(G.act?.st, 2); assert.ok(G.men.some(m => m.st === B.loot), 'ต้องมีคนไปขนของ'); let inn = false; const n0 = H.crate.reduce((a, i) => a + i.n, 0);
  for (let i = 0; i < 160 && G.act; i++) { heal(p); secs(g, .5); inn ||= G.men.some(m => Math.hypot(m.p.x - H.x, m.p.z - H.z) < 5); } assert.ok(inn, 'เขาต้องเข้ามาถึงในบ้าน'); assert.ok(H.crate.reduce((a, i) => a + i.n, 0) < n0, 'ของต้องหายจากลัง'); assert.ok(H.crate.length > 0 && H.crate.reduce((a, i) => a + i.n, 0) > n0 * .25, 'ไม่ควรโดนขนจนเกลี้ยง');
  for (let i = 0; i < 160 && G.act; i++) { heal(p); secs(g, .5); } assert.equal(G.act, null, 'การปล้นต้องจบเอง'); assert.ok(goods(g).length > 0, 'ของต้องไปอยู่ในค่าย'); assert.ok(b.msgs.some(m => m.k === 'msg' && m.m.includes('ของที่หายไป')), 'ต้องบอกว่าอะไรหาย');
  let win = 0; for (let k = 0; k < 6; k++) { const q = solo(0, 120 + k); house(q.g, [q.p]); kit(q.g, q.p, ['shotgun', 1], ['shell', 30], ['bandage', 6]); wield(q.p, 'shotgun'); knock(q.g); gang(q.g).luck = () => .5; const at = [q.p.x, q.p.z]; q.b.cmd({ k: 'deal', o: 'fight' }); for (let i = 0; i < 20 * 120 && gang(q.g).act && !q.p.dead; i++) { const G2 = gang(q.g), l = G2.men.filter(m => G2.foe(m) && q.g.w.clear(q.p.x, q.p.z, m.p.x, m.p.z)).sort((x, y) => Math.hypot(x.p.x - q.p.x, x.p.z - q.p.z) - Math.hypot(y.p.x - q.p.x, y.p.z - q.p.z))[0]; q.p.x = at[0]; q.p.z = at[1]; if (l) { q.p.a = angTo(l.p.x - q.p.x, l.p.z - q.p.z); if (!(q.p.inv[0].c)) q.p.inv[0].c = 5; q.b.cmd({ k: 'atk', a: q.p.a }); } secs(q.g, .05); } if (!q.p.dead) win++; } assert.ok(win >= 4, `เฝ้าบ้านคนเดียวรอด ${win}/6`);
});

test('ปล้นฐานตอนไม่มีคนอยู่: ของหายบางส่วน มีข้อความทิ้งไว้ ตามไปเอาคืนจากลังในค่ายได้', () => {
  const { g, p, b } = solo(); const H = house(g, [p]), G = gang(g), was = H.crate.map(i => ({ ...i })); p.x = H.x + 95; for (let i = 0; i < 150 && !G.box.length; i++) secs(g, 1); assert.equal(G.act, null); assert.equal(G.men.length, 0); assert.ok(b.msgs.some(m => m.k === 'big' && m.m.includes('ฐานโดนปล้น')), 'ไม่มีข้อความบอก'); const L = goods(g); assert.ok(L.length > 0);
  for (const i of was) { const gone = i.n - pcs(H.crate, i.t); assert.equal(pcs(L, i.t), gone, 'ของที่หายต้องอยู่ในค่ายครบ'); assert.ok(gone <= Math.ceil(i.n * .35), `${def(i.t).n} หาย ${gone}/${i.n}`); } assert.equal(pcs(H.crate, T('plank')), 5); secs(g, .6); const s = view(b); assert.ok(s.loot.length > 0 && s.at && inYard({ x: s.at[0], z: s.at[1] })); assert.ok(G.raid > g.hour + 40);
  G.out = g.hour + 500; const o = g.w.objs.get(G.box[0])!; for (const [dx, dz] of [[.5, 1.5], [.5, -.6], [1.6, .5], [-.6, .5]]) if (!g.w.block[Math.floor(o.z + dz) * MAP + Math.floor(o.x + dx)]) { p.x = o.x + dx; p.z = o.z + dz; break; } secs(g, .2); b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'cont' }); secs(g, 2); assert.equal(b.cont?.c, 'o' + o.id, 'เปิดลังในค่ายไม่ได้'); const n = pcs(p.inv, L[0].t); b.cmd({ k: 'takeall' }); secs(g, .3); assert.ok(pcs(p.inv, L[0].t) > n, 'หยิบคืนไม่ได้'); secs(g, .6); assert.ok(view(b).loot.reduce((a, q) => a + q[1], 0) < s.loot.reduce((a, q) => a + q[1], 0), 'หน้าจอต้องรู้ว่าเอาคืนแล้ว');
});

test('ไม่ปล้นใกล้คืนบุกใหญ่ ตอนเฮลิคอปเตอร์กำลังมา ตอนไม่มีฐาน ก่อนวันที่ 3 หรือกลางคืน', () => {
  const go = (f: (g: Game) => void, h = 57): boolean => { const { g, p } = solo(); house(g, [p]); g.s.hour = h; g['hourN'] = Math.floor(h) + 1; g.gang.raid = h + .3; f(g); for (let i = 0; i < 100; i++) { secs(g, 1); if (g.gang.warned || g.gang.act) return true; } return false; };
  assert.equal(go(() => { /* ปกติ */ }), true); assert.equal(go(g => { g.plan.siege = 57 + 9; }), false, 'ใกล้คืนบุกใหญ่'); assert.equal(go(g => { g.s.q.eta = 60; }), false, 'เฮลิคอปเตอร์กำลังมา'); assert.equal(go(g => { g.delObj(g.base.flag!.id); g.base.find(); }), false, 'ไม่มีฐาน'); assert.equal(go(() => { /* วันที่ 2 */ }, 33), false, 'ก่อนวันที่ 3'); assert.equal(go(() => { /* ดึก */ }, 70.5), false, 'กลางคืน'); assert.equal(go(g => { g.gang.paid = 90; }), false, 'จ่ายแล้ว');
  const { g } = solo(); for (let h = 0; h < 200; h += 7) { g.plan.siege = 92.5; const s = g.gang.slot(h); assert.ok(s >= 48 && s % 24 >= 8.4 && s % 24 <= 18 && Math.abs(s - 92.5) > 12, `นัดปล้นชั่วโมง ${s}`); }
  const q = solo(); house(q.g, [q.p]); for (let i = 0; i < 30 && !q.g.gang.warned; i++) secs(q.g, 1); assert.ok(q.g.gang.warned); q.g.s.q.eta = 70; for (let i = 0; i < 100; i++) secs(q.g, 1); assert.equal(q.g.gang.act, null, 'เตือนไปแล้วแต่เฮลิคอปเตอร์มาก่อน ต้องไม่มา'); assert.equal(q.g.gang.warned, false);
});

test('คนรอดชีวิตที่ฐานช่วยสู้กับโจร และโดนทำร้ายได้แต่ไม่ถูกซ้ำตอนล้ม', () => {
  let hits = 0, shots = 0; for (let k = 0; k < 3; k++) { const { g, p, b } = solo(0, 140 + k), H = house(g, [p]), G = gang(g); knock(g); for (const w of [2, 5]) { const f = g.folk.men[w]; f.s = PS.home; f.p.x = H.x; f.p.z = H.z; f.p.s.hp = 100; f.p.inv = []; if (w === 2) f.ammo = 20; } const full = G.men.map(m => m.max); G.luck = () => .99; b.cmd({ k: 'deal', o: 'fight' }); secs(g, .1); const M = [...G.men]; assert.equal(G.act?.st, 2);
    for (let i = 0; i < 90 && G.act; i++) { heal(p); secs(g, .5); for (const w of [2, 5]) { const f = g.folk.men[w]; assert.ok(!f.p.dead); } } hits += M.filter((m, i) => m.p.s.hp < full[i] - 1).length; shots += b.msgs.filter(m => m.k === 'fx' && m.t === 'shot' && m.p === 102).length; }
  assert.ok(hits >= 3, `คนที่ฐานทำร้ายโจรได้ ${hits} คน`); assert.ok(shots > 0, 'ดาบสมหมายต้องยิงช่วย');
});

// ───────── ค่ายที่โรงเลื่อยเก่า ─────────
/** ยืนนอกประตูค่าย คนในค่ายประจำที่แล้ว */
function camp(g: Game, p: Pl, ...L: [string, number][]): void { still(g, 34); kit(g, p, ...L); p.prot = 0; p.x = 84.5; p.z = 45.5; secs(g, 1.2); assert.equal(gang(g).men.length, 8, 'คนในค่ายต้องอยู่ครบตอนมีคนมาใกล้'); }
/** ไปยืนข้างคนเฝ้าประตู */
function gate(g: Game, p: Pl): number { const b = gang(g).men.find(m => m.p.id === gang(g).state().g); assert.ok(b, 'ไม่มีคนเฝ้าประตู'); p.x = b!.p.x + 1.3; p.z = b!.p.z; secs(g, .1); return b!.p.id; }

test('ค่าย: มีคนเฉพาะตอนมีผู้เล่นใกล้ เฝ้าประตูเตือน แลกของได้วันละครั้งต่ออย่าง จ่ายค่าคุ้มครองได้ อยู่ไกลหรือของไม่พอแลกไม่ได้', () => {
  const { g, p, b } = solo(); still(g, 34); secs(g, 2); assert.equal(gang(g).men.length, 0, 'ไม่มีใครใกล้ก็ไม่ต้องมีร่าง'); camp(g, p, ['cannedfish', 20], ['noodle', 20], ['rice', 12], ['liquor', 3], ['water', 6], ['bandage', 9], ['para', 3], ['ammo9', 60], ['grillpork', 6], ['energy', 6], ['egg', 8], ['shell', 20]); const G = gang(g); for (const m of G.men) { assert.ok(inYard(m.p), `${m.p.name} ยืนนอกค่าย`); assert.ok(m.home); } secs(g, 1); const s0 = view(b); assert.ok(s0.g >= BAND0);
  b.cmd({ k: 'op', o: 'npc', id: s0.g, op: 'swap0' }); secs(g, .2); assert.equal(view(b).sold, 0, 'อยู่ไกลแลกไม่ได้'); const id = gate(g, p); secs(g, 1.2); assert.ok(b.msgs.some(m => m.k === 'chat' && isBand(m.id)), 'คนเฝ้าต้องพูดเตือน');
  for (const i of [0, 1, 2]) { const o = gangOps(view(b), g.seed, g.day, p.inv).find(q => q.op === 'swap' + i)!; assert.ok(o.ok, `${o.n}: ${o.why}`); const was = new Map(p.inv.map(q => [q.t, pcs(p.inv, q.t)])), w0 = p.inv.reduce((a, q) => a + q.n, 0); b.cmd({ k: 'op', o: 'npc', id, op: 'swap' + i }); secs(g, .3); assert.ok(p.inv.some(q => pcs(p.inv, q.t) > (was.get(q.t) ?? 0)), 'ต้องได้ของใหม่'); assert.ok([...was].some(([t, n]) => pcs(p.inv, t) < n), 'ต้องเสียของ'); assert.notEqual(p.inv.reduce((a, q) => a + q.n, 0), w0); const n1 = p.inv.reduce((a, q) => a + q.n, 0); b.cmd({ k: 'op', o: 'npc', id, op: 'swap' + i }); secs(g, .3); assert.equal(p.inv.reduce((a, q) => a + q.n, 0), n1, 'แลกซ้ำในวันเดียวไม่ได้'); }
  assert.equal(view(b).a, GA.calm); b.cmd({ k: 'op', o: 'npc', id, op: 'fee' }); secs(g, .3); assert.equal(view(b).a, GA.paid); assert.ok(Math.abs(view(b).to - g.hour - 48) < .5); assert.ok(!gangOps(view(b), g.seed, g.day, p.inv).some(o => o.op === 'fee')); assert.ok(G.raid > view(b).to && G.next >= view(b).to - .1); b.cmd({ k: 'op', o: 'npc', id, op: 'talk' }); secs(g, .2); assert.equal(p.s.hp, 100);
  g.s.hour += 24; g['hourN'] += 24; secs(g, 1.2); assert.equal(view(b).sold, 0, 'วันใหม่ต้องมีของแลกอีก'); p.inv = []; const none = gangOps(view(b), g.seed, g.day, p.inv).filter(o => o.op !== 'talk'); assert.ok(none.length === 3 && none.every(o => !o.ok && o.why)); b.cmd({ k: 'op', o: 'npc', id, op: none[0].op }); secs(g, .2); assert.equal(p.inv.length, 0); p.x = 130; secs(g, 2); assert.equal(G.men.length, 0, 'เดินจากไปแล้วต้องเก็บร่าง');
});

test('ค่าย: บุกเข้าไปโดนเตือนก่อนแล้วค่อยสู้ เป็นศัตรูอยู่แลกของไม่ได้ ชนะแล้วไม่มีการปล้นหลายวันจนกลุ่มใหม่ย้ายเข้ามา', () => {
  const { g, p, b } = solo(); camp(g, p, ['machete', 1], ['cannedfish', 9]); const G = gang(g); p.x = 53.5; p.z = 45.5; let t = 0; for (; t < 30 && !G.state().hot; t++) { heal(p); secs(g, 1); } assert.ok(t >= 5 && t < 25, `เตือนก่อนสู้ ${t} วินาที`); assert.ok(b.msgs.filter(m => m.k === 'chat' && isBand(m.id)).length >= 2); assert.equal(view(b).a, GA.hate); assert.equal(view(b).g, 0); assert.equal(gangOps(view(b), g.seed, g.day, p.inv).length, 0);
  wield(p, 'machete'); G.luck = () => .99; brawl(g, p, b, 120, { heal: true }); assert.equal(G.att(), GA.out, 'กลุ่มต้องแตก'); assert.ok(b.msgs.some(m => m.k === 'big' && m.m.includes('แตก'))); const end = G.out; assert.ok(end - g.hour > 140 && end - g.hour < 195); const bodies = [...g.corpses.values()].filter(c => (c.p?.c ?? 0) >= 100); assert.ok(bodies.length > 0); for (const c of bodies) assert.ok((g.conts.get('c' + c.id) ?? []).length > 0, 'ศพต้องมีของให้ค้น'); for (let i = 0; i < 90 && G.men.length; i++) { heal(p); secs(g, 1); } assert.equal(G.men.length, 0);
  G.raid = G.next = 0; g.addObj(g.base.flag?.t ?? OT('flag'), 300, 300, 0, 0); g.base.find(); for (let h = g.hour + 1; h < end - 2; h += 9) { g.s.hour = h; g['hourN'] = Math.floor(h) + 1; heal(p); secs(g, 1.2); assert.ok(!G.act && !G.warned && !G.men.length, 'ช่วงที่กลุ่มแตกต้องเงียบ'); } p.x = 84; p.z = 45.5; heal(p); secs(g, 2); assert.equal(G.men.length, 0, 'ค่ายต้องร้าง');
  p.x = 200; g.s.hour = end + .1; g['hourN'] = Math.floor(end) + 1; heal(p); secs(g, 1.2); assert.equal(G.gen, 1); assert.equal(view(b).a, GA.calm); assert.notEqual(view(b).b, 'เสือคง'); assert.equal(view(b).n, 6); p.x = 84; heal(p); secs(g, 1.5); assert.ok(G.men.length >= 5, 'กลุ่มใหม่ต้องอยู่ที่ค่าย');
});

// ───────── บันทึก/โหลด ─────────
/** โหลดเซฟแล้วคนเดิมกลับเข้ามา */
function again(g: Game, p: Pl): { h: Game; q: Pl; c: Bot } { const h = new Game('BASE', 1, g.save()); let c: Bot; const k: Conn = { send: d => c.recv(d), close: () => { /* จำลอง */ } }; c = new Bot(p.name, p.prof, d => h.message(k, d)); h.connect(k); c.join({ token: p.token }); h.tick(); const q = [...h.pls.values()].find(o => o.name === p.name)!; assert.ok(q.conn, 'เข้าเมืองเดิมไม่ได้'); q.prot = 0; return { h, q, c }; }
const all = (g: Game, p: Pl): number => [p.inv, ...g.conts.values(), ...gang(g).men.map(m => m.bag)].flat().filter(i => ['food', 'drink', 'ammo', 'med'].includes(def(i.t).cat)).reduce((a, i) => a + i.n, 0) + [...g.items.values()].reduce((a, i) => a + i.n, 0);
test('บันทึกแล้วโหลดกลางเรื่องทุกช่วง: คน ท่าที ราคา และของอยู่ครบ เล่นต่อจนจบได้', () => {
  type Fix = [string, (g: Game, p: Pl, b: Bot) => void]; const food: [string, number][] = [['cannedfish', 8], ['ammo9', 40], ['machete', 1]]; const list: Fix[] = [
    ['กำลังเดินออกมาดัก', (g, p) => { still(g); kit(g, p, ...food); p.prot = 0; road(g, p); secs(g, .5); }], ['รอคำตอบบนถนน', (g, p) => { stop(g, p, ...food); }], ['สู้กันบนถนน', (g, p, b) => { stop(g, p, ...food); gang(g).luck = () => .99; b.cmd({ k: 'deal', o: 'fight' }); secs(g, 2); }],
    ['เตือนแล้วกำลังมา', (g, p) => { house(g, [p]); secs(g, 10); assert.ok(gang(g).warned); }], ['เดินเข้าฐาน', (g, p) => { house(g, [p]); for (let i = 0; i < 100 && !gang(g).act; i++) secs(g, 1); secs(g, 2); assert.equal(gang(g).act?.st, 0); }], ['ยืนขอของหน้าฐาน', (g, p) => { house(g, [p]); knock(g); }], ['สู้กันในฐาน', (g, p, b) => { house(g, [p]); knock(g); gang(g).luck = () => .99; b.cmd({ k: 'deal', o: 'fight' }); for (let i = 0; i < 40 && !gang(g).men.some(m => m.bag.length); i++) { heal(p); secs(g, .5); } }], ['จ่ายแล้วกำลังเดินกลับ', (g, p, b) => { house(g, [p]); knock(g); b.cmd({ k: 'deal', o: 'pay' }); secs(g, 2); }],
    ['ยืนอยู่ในค่าย', (g, p) => { camp(g, p, ...food); }], ['สู้กันในค่าย', (g, p) => { camp(g, p, ...food); gang(g).hate = 1e6; p.x = 60; for (let i = 0; i < 20 && !gang(g).state().hot; i++) { heal(p); secs(g, 1); } heal(p); }], ['กลุ่มแตกไปแล้ว', (g, p) => { camp(g, p, ...food); gang(g)['broken'](); secs(g, 1); }]];
  for (const [name, f] of list) {
    const { g, p, b } = solo(0, 77); f(g, p, b); const G = gang(g), n = all(g, p), one = JSON.parse(g.save()) as Record<string, unknown>, two = JSON.parse(new Game('BASE', 1, g.save()).save()) as Record<string, unknown>; const strip = (o: unknown): Record<string, unknown> => { const q = structuredClone(o) as { act?: { t?: number; end?: number } | null }; if (q.act) { delete q.act.t; delete q.act.end; } return q as Record<string, unknown>; }; assert.deepEqual(strip(two.gang), strip(one.gang), `${name}: โหลดแล้วบันทึกซ้ำไม่เหมือนเดิม`);
    const { h, q, c } = again(g, p), H = gang(h); assert.equal(all(h, q), n, `${name}: ของหายหรืองอกตอนโหลด`); assert.equal(H.men.length, G.men.length, name); assert.equal(H.att(), G.att(), name); assert.equal(H.act?.st, G.act?.st, name); assert.deepEqual(H.act?.p, G.act?.p, name); assert.ok(last(c, 'gang'), 'เข้ามาใหม่ต้องได้สถานะของกลุ่ม'); if (G.act?.st === 1) { assert.ok(view(c).deal!.e / 1000 - h.time > 15, `${name}: ต้องมีเวลาตอบหลังโหลด`); }
    still(h, h.s.hour); H.raid = G.raid; for (let i = 0; i < 260 && (H.act || H.warned); i++) { heal(q); secs(h, 1); } assert.equal(H.act, null, `${name}: โหลดแล้วเรื่องไม่จบ`); assert.ok(!q.dead); assert.equal(h.gang.warned, false, name);
  }
});

test('เซฟเก่าที่ไม่มีข้อมูลกลุ่มโจรเปิดได้ ข้อมูลเสียก็ไม่ทำให้เมืองพัง คำสั่งมั่ว ๆ ไม่มีผล', () => {
  const { g, p } = solo(0, 5); still(g, 60); const d = JSON.parse(g.save()) as Record<string, unknown>; assert.ok(d.gang); delete d.gang; const o = new Game('BASE', 1, JSON.stringify(d)); assert.equal(o.seed, g.seed); assert.equal(o.pls.size, 1); assert.equal(o.gang.men.length, 0); assert.equal(o.gang.up.length, 8); assert.ok(o.gang.next > 60 && o.gang.raid > 60, 'ห้องเก่าต้องมีเวลาตั้งตัวก่อน'); const back = JSON.parse(o.save()) as Record<string, unknown>; assert.ok(back.gang); assert.ok(new Game('BASE', 1, o.save()).pls.has(p.id));
  const log = console.error; console.error = () => { /* คาดไว้แล้ว */ }; for (const bad of [null, 5, 'x', [], {}, { up: 'x', men: 5, act: 7 }, { men: [null, { i: 99 }, { i: 1 }] }, { rest: [1, 2], act: { k: 0 } }, { up: [1, 1.5, -3, 900], men: [{ i: 1, x: 'a', z: null }], act: { p: [], k: 1, st: 1 }, box: [1, 2, 3], from: 'x' }]) { const q = new Game('BASE', 1, JSON.stringify({ ...d, gang: bad })); assert.equal(q.pls.size, 1, JSON.stringify(bad)); const r = again(q, [...q.pls.values()][0]); secs(r.h, 1.5); assert.ok(r.h.gang.state()); } console.error = log;
  const s = solo(0, 77); stop(s.g, s.p, ['cannedfish', 8], ['ammo9', 40]); const n = s.p.inv.reduce((a, i) => a + i.n, 0), A = gang(s.g).act!; for (const m of [{ o: 'x' }, { o: 5 }, {}, { o: null }, { o: ['pay'] }, { o: { a: 1 } }]) s.b.cmd({ k: 'deal', ...m }); for (const op of ['swap0', 'swap9', 'swap', 'swap-1', 'fee', 'talk', '__proto__', '']) for (const id of [200, 201, 207, 208, 255, -1, 1e9, NaN]) { s.b.cmd({ k: 'op', o: 'npc', id, op }); secs(s.g, .05); } assert.equal(gang(s.g).act, A); assert.equal(A.st, 1); assert.equal(s.p.inv.reduce((a, i) => a + i.n, 0), n);
  const far = join(s.g, 'คนไกล'); far.p.x = 256; far.p.z = 256; far.b.cmd({ k: 'deal', o: 'pay' }); far.b.cmd({ k: 'deal', o: 'fight' }); secs(s.g, .2); assert.equal(A.st, 1, 'คนที่อยู่ไกลตอบแทนไม่ได้'); s.p.down = 5; s.b.cmd({ k: 'deal', o: 'pay' }); assert.equal(s.p.inv.reduce((a, i) => a + i.n, 0), n, 'คนล้มอยู่จ่ายไม่ได้');
});

test('7 คนสู้กับโจรทั้งค่ายพร้อมกัน เซิร์ฟเวอร์ยังทันเวลา และตอนไม่มีโจรตื่นแทบไม่กินเวลา', () => {
  const { g, p } = solo(0, 77), ps = [p, ...['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ'].map(n => join(g, n).p)]; g.zeds.populate(g.zeds.want); still(g, 34); const G = gang(g), cost = (n: number, f: () => void): number => { let u = 0; const was = G.update.bind(G); G.update = dt => { const t = performance.now(); was(dt); u += performance.now() - t; }; for (let i = 0; i < n; i++) { f(); g.tick(); } G.update = was; return u / n; }; const idle = cost(400, () => ps.forEach(heal)); assert.equal(G.men.length, 0);
  ps.forEach((q, i) => { q.x = 66 + i % 3; q.z = 42 + i; q.prot = 0; }); G.hate = 1e6; let max = 0, sum = 0, k = 0; const big: number[] = [], run = cost(20 * 30, () => { ps.forEach((q, i) => { heal(q); q.x = 57 + i % 3 * 1.2; q.z = 43 + i * .8; }); for (const m of G.men) m.p.s.hp = m.max; const t = performance.now(); void t; k++; }); for (let i = 0; i < 20 * 15; i++) { ps.forEach(heal); for (const m of G.men) m.p.s.hp = m.max; const t = performance.now(); g.tick(); const d = performance.now() - t; sum += d; big.push(d); max = Math.max(max, d); } big.sort((a, b) => b - a); assert.ok(G.men.filter(m => m.st === B.fight).length >= 5, 'ต้องกำลังสู้กันจริง');
  console.log(`โจร ${G.men.length} คนกับผู้เล่น 7 คน: ส่วนของโจร ${run.toFixed(3)} ms ต่อ tick ตอนไม่มีใครตื่น ${idle.toFixed(4)} ms ทั้งเกมเฉลี่ย ${(sum / 300).toFixed(2)} ms ช้าสุด ${big.slice(0, 4).map(q => q.toFixed(0)).join(' ')} ms (${k})`); assert.ok(idle < .1, `ว่างอยู่กิน ${idle} ms`); assert.ok(run < 2.5, `ส่วนของโจร ${run} ms`); assert.ok(big[6] < 45);
});

test('ฤดูน้ำหลาก: ถนนหรือรอบฐานที่น้ำลึกไม่มีใครมาดักหรือมาปล้น และไม่มีใครยืนแช่น้ำ', () => {
  // ใช้ได้ทั้งตอนที่มีและยังไม่มีระบบน้ำ: บอกแค่ว่าตรงไหนลึก
  const deep = (g: Game, f: (x: number, z: number) => boolean): void => { const q = g as unknown as { flood?: object }, slow = (x: number, z: number): number => (f(x, z) ? .55 : 1); q.flood ??= {}; Object.defineProperty(q.flood, 'wet', { configurable: true, get: () => true, set: () => { /* บททดสอบกำหนดเอง */ } }); Object.assign(q.flood, { slow }); };
  const { g, p } = solo(); still(g); kit(g, p, ['cannedfish', 8]); p.prot = 0; road(g, p); const at = [p.x, p.z, p.a]; for (const b of [...gang(g).men]) gang(g).remove(b); gang(g).act = null; [p.x, p.z, p.a] = at; assert.ok(gang(g).toll(p), 'ถนนแห้งต้องดักได้'); for (const b of [...gang(g).men]) gang(g).remove(b); gang(g).act = null; deep(g, () => true); assert.equal(gang(g).toll(p), false, 'น้ำลึกต้องไม่มีใครดัก');
  const q = solo(), H = house(q.g, [q.p]); deep(q.g, (x, z) => Math.hypot(x - H.x, z - H.z) > 12); for (let i = 0; i < 100; i++) secs(q.g, 1); assert.ok(!q.g.gang.warned && !q.g.gang.act, 'น้ำล้อมฐานอยู่ต้องไม่มีใครลุยมา');
  const c = solo(); deep(c.g, (x, z) => z > 44); still(c.g, 34); c.p.prot = 0; c.p.x = 84.5; c.p.z = 40; secs(c.g, 1.2); assert.ok(gang(c.g).men.length > 0 && gang(c.g).men.every(m => m.p.z <= 44.6), 'คนในค่ายต้องยืนบนที่แห้ง');
});
