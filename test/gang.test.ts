/** กลุ่มโจร: ดักบนถนน ต่อรอง สู้ หนี ปล้นฐาน ค่าย แลกของ และบันทึก */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/server/game';
import { lane, type Gang } from '../src/server/gang';
import { B, type Bad } from '../src/server/thug';
import type { Pl } from '../src/server/types';
import { angTo } from '../src/shared/const';
import { BAND0, GA, bill, isBand, pcs, total, type GangS } from '../src/shared/gang';
import { count } from '../src/shared/inv';
import { T, def } from '../src/shared/items';
import type { S2C } from '../src/shared/net';
import { inCore } from '../src/shared/outer';
import type { Bot } from './bots';
import { heal, join, kit, secs, solo } from './kit';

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
  for (let i = 0; i < 80 && G.men.length; i++) { p.x += 0; secs(g, 1); if (i === 20) { p.x -= 0; const m = G.men[0]?.p; if (m) { const d = Math.hypot(p.x - m.x, p.z - m.z) || 1; p.x += (p.x - m.x) / d * 14; p.z += (p.z - m.z) / d * 14; } } } assert.equal(G.men.length, 0, 'จ่ายแล้วต้องเดินจากไป'); assert.equal(G.act, null); assert.equal(p.s.hp, 100);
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
