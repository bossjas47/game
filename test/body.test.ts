import test from 'node:test';
import assert from 'node:assert/strict';
import { survive } from '../src/server/body';
import { Game } from '../src/server/game';
import type { Conn, Pl } from '../src/server/types';
import { WK, airTemp, conditions, needOf, noRun, pace, stamCap } from '../src/shared/body';
import { E, FL, MAP } from '../src/shared/const';
import { OBJS, OT, VEHS } from '../src/shared/defs';
import { T } from '../src/shared/items';
import { VF, type Wound } from '../src/shared/net';
import { gasOf } from '../src/shared/state';
import { Bot } from './bots';

/** ห้องหนึ่งคน ไม่มีซอมบี้มากวน */
function solo(prof = 0, seed = 77): { g: Game; p: Pl; b: Bot } {
  const g = new Game('BODY', seed); let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot('ผู้ทดลอง', prof, d => g.message(c, d)); g.connect(c); b.join({ opts: { diff: 1, infect: true, dayMin: 30, loot: 1 } }); g.tick(); const p = g.pls.get(b.id)!; quiet(g); return { g, p, b };
}
const quiet = (g: Game): void => { g.zeds.list.length = 0; g.s.rain = 0; };
/** เดินเวลาเฉพาะร่างกาย: hrs ชั่วโมงเกม */
function live(g: Game, hrs: number, each?: () => void): void { const n = Math.ceil(hrs / (g.rate * .5)); for (let i = 0; i < n; i++) { g.time += .5; g.s.hour += g.rate * .5; each?.(); survive(g, .5); } }
/** เดินเวลาแบบเต็มระบบ วินาทีจริง */
function secs(g: Game, s: number): void { for (let i = 0; i < s * 20; i++) { g.zeds.list.length = 0; g.tick(); } }
const W = (p: number, k: number, o: Partial<Wound> = {}): Wound => ({ p, k, q: 0, c: 0, h: 0, i: 0, ...o });
const has = (p: Pl, ic: string): boolean => conditions(p.s).some(c => c.ic === ic);

test('แผลฉีกเลือดไหลเรื่อย ๆ จนหมดสติ แต่พันแผลแล้วเลือดกลับมาเอง', () => {
  const { g, p } = solo(); p.s.w = [W(2, WK.cut)]; const t0 = g.time; live(g, 1); const lost = 100 - p.s.bl; assert.ok(lost > 3 && lost < 12, `หนึ่งชั่วโมงเกมเสียเลือด ${lost.toFixed(1)}%`); assert.ok(has(p, 'blood'));
  p.s.w[0].q = 1; p.s.w[0].c = 1; const bl = p.s.bl; live(g, 3); assert.ok(p.s.bl > bl, 'พันแล้วเลือดต้องฟื้น'); assert.equal(needOf(p.s.w[0]), ''); void t0;
  const { g: h, p: q } = solo(); q.s.w = [W(1, WK.deep), W(5, WK.bite)]; let sec = 0; while (!q.dead && sec < 1200) { h.time += .5; h.s.hour += h.rate * .5; survive(h, .5); sec += .5; } console.log(`แผลลึก+รอยกัดไม่รักษา: ตายใน ${sec} วินาทีจริง (${q.downBy})`); assert.ok(sec > 90 && sec < 420, `ตายใน ${sec} วินาที`); assert.equal(q.downBy, 'เสียเลือดมาก');
});
test('แผลลึกต้องเย็บ พันอย่างเดียวเลือดยังซึม', () => {
  const { g, p } = solo(1); p.s.w = [W(6, WK.deep, { q: 1 })]; assert.equal(needOf(p.s.w[0]), 'stitch'); live(g, 2); const a = p.s.bl; assert.ok(a < 98); p.inv = [g.item('suture')]; g.message(p.conn!, JSON.stringify({ k: 'heal' })); secs(g, 9); assert.equal(p.s.w[0].s, 1, 'เย็บแผลไม่สำเร็จ'); p.s.w[0].c = 1; const b = p.s.bl; live(g, 2); assert.ok(p.s.bl >= b);
});
test('ขาหักวิ่งไม่ได้ ดามแล้วเดินดีขึ้นและหายใน 2–4 วันเกม', () => {
  const { g, p } = solo(); p.s.w = [W(5, WK.frac)]; assert.ok(noRun(p.s)); const v0 = pace(p.s); p.inv = [g.item('splint')]; g.message(p.conn!, JSON.stringify({ k: 'heal' })); secs(g, 8); assert.ok(p.s.w[0].q > 0, 'ดามไม่สำเร็จ'); assert.ok(pace(p.s) > v0 + .1); assert.ok(noRun(p.s)); let h = 0; while (p.s.w.length && h < 200) { live(g, 1, () => { p.s.hu = p.s.th = p.s.re = 80; }); h++; } console.log(`กระดูกติดใน ${h} ชม.เกม`); assert.ok(h > 40 && h < 100);
});
test('ตากฝนตอนกลางคืนตัวเปียกและหนาว ผิงไฟแล้วอุ่นและแห้ง', () => {
  const { g, p } = solo(); const f = open(g, p); g.s.hour = 26; g.s.rain = .9; live(g, 1.5, () => { g.s.rain = .9; }); console.log(`ตากฝนตีสอง 1.5 ชม.: ตัวเปียก ${p.s.wt.toFixed(0)}% อุณหภูมิ ${p.s.bt.toFixed(1)} หวัด ${p.s.co.toFixed(0)}`); assert.ok(p.s.wt > 80); assert.ok(p.s.bt < 36.2, `อุณหภูมิ ${p.s.bt}`); assert.ok(p.s.bt > 34.2, 'หนาวเร็วเกินไป'); assert.ok(p.s.co > 8);
  g.s.rain = 0; const o = g.addObj(OT('campfire'), Math.floor(f[0]) + 1, Math.floor(f[1]), 0, 0); g.setOs(o.id, { fire: 9 }); const w = p.s.wt; live(g, 1); assert.ok(p.s.wt < w * .3, `ผิงไฟ 1 ชม. ยังเปียก ${p.s.wt}`); assert.ok(p.s.bt > 36.2);
});
test('บ่ายแดดจัด เดินธรรมดาไม่เป็นไร วิ่งนาน ๆ ร้อนจนหน้ามืด', () => {
  const { g, p } = solo(); open(g, p); g.s.hour = 13; p.spd = 1.6; live(g, 1.5, () => { p.spd = 1.6; p.s.th = 80; }); assert.ok(p.s.bt < 38.2, `เดินแล้ว ${p.s.bt}`); live(g, 1.2, () => { p.run = true; p.spd = 3.6; p.s.th = 80; }); console.log(`วิ่งกลางแดด 1.2 ชม.: ${p.s.bt.toFixed(1)}° แรงสูงสุด ${stamCap(p.s).toFixed(0)}`); assert.ok(p.s.bt > 38.2 && p.s.bt < 41); assert.ok(stamCap(p.s) < 100); p.run = false; p.spd = 0; live(g, 2, () => { p.s.th = 80; }); assert.ok(p.s.bt < 38.2); assert.ok(airTemp(14, 0) > airTemp(5, 0) + 7);
});
test('ใช้ชีวิตปกติ 3 วันโดยไม่โดนฝน ไม่ป่วยหรือหนาวเอง', () => {
  const { g, p } = solo(); open(g, p); let lo = 99, hi = 0, co = 0, low = 100; live(g, 72, () => { const h = g.hod, k = g.time % 60; p.sleep = false; p.run = h > 7 && h < 18 && k < 5; p.spd = h > 7 && h < 18 ? (k < 5 ? 3.6 : k < 30 ? 1.6 : 0) : 0; p.s.hu = p.s.th = 70; p.s.re = 70; p.s.hp = Math.max(p.s.hp, 50); lo = Math.min(lo, p.s.bt); hi = Math.max(hi, p.s.bt); co = Math.max(co, p.s.co); low = Math.min(low, p.s.hp); }); console.log(`สามวันปกติ: อุณหภูมิตัว ${lo.toFixed(1)}–${hi.toFixed(1)} หวัดสูงสุด ${co.toFixed(0)} เลือดต่ำสุด ${low.toFixed(0)}`); assert.ok(lo > 36, `หนาวเอง ${lo}`); assert.ok(hi < 38, `ร้อนเอง ${hi}`); assert.ok(co < 12, `เป็นหวัดเอง ${co}`); assert.equal(p.dead, false);
});
test('เอื้อมผ่านกำแพงไม่ได้ แต่ข้ามรั้วเตี้ยได้', () => {
  const { g, p, b } = solo(); const w = g.w; let n = 0; for (const o of w.objs.values()) { if (!OBJS[o.t].cont || !w.bld[o.z * MAP + o.x]) continue; for (const [dx, dz] of [[-1, 0], [0, -1]] as const) { const x = o.x + dx, z = o.z + dz, i = z * MAP + x; if (w.bld[i] || w.block[i] || w.floor[i] === FL.water) continue; const e = dx ? (o.z * MAP + o.x) * 2 + 1 : (o.z * MAP + o.x) * 2; if (w.getK(e) !== E.wall) continue; p.x = x + .5; p.z = z + .5; g.conts.delete('o' + o.id); p.cont = ''; b.cmd({ k: 'op', o: 'obj', id: o.id, op: 'cont' }); secs(g, 1.2); assert.equal(p.cont, '', `ค้น ${OBJS[o.t].n} ทะลุกำแพงได้`); if (++n >= 4) return; } } assert.ok(n > 0, 'หาตู้ติดผนังนอกไม่เจอ');
});
test('ศพเน่าทำให้ป่วย หน้ากากช่วยได้ ลากไปเผาแล้วหาย', () => {
  const run = (mask: boolean): number => { const { g, p } = solo(); open(g, p); const id = g.zeds.newId(); g.corpses.set(id, { id, x: p.x + 1, z: p.z, a: 0, kind: 0, seed: 1, t: 0, h: g.hour - 12 }); if (mask) p.inv.push(g.item('mask')); else p.inv = p.inv.filter(i => i.t !== T('mask')); live(g, 2, () => { p.s.hu = p.s.th = 80; }); return p.s.po; }; const a = run(false), b = run(true); assert.ok(a > 5, `ไม่ป่วยเลย ${a}`); assert.ok(b < a * .5, `หน้ากากไม่ช่วย ${b} กับ ${a}`);
  const { g, p, b: bot } = solo(); const f = open(g, p), id = g.zeds.newId(); g.corpses.set(id, { id, x: p.x + 1, z: p.z, a: 0, kind: 0, seed: 1, t: 0, h: g.hour - 12 }); g.conts.set('c' + id, []); const op = (o: string): void => bot.cmd({ k: 'op', o: 'corpse', id, op: o }); op('drag'); secs(g, 1); assert.equal(p.drag, id); assert.ok(noRun(p.s), 'ลากศพแล้วต้องวิ่งไม่ได้'); for (let i = 0; i < 40; i++) { p.x = f[0] - i * .05; g.zeds.list.length = 0; g.tick(); } const c = g.corpses.get(id)!; assert.ok(Math.hypot(c.x - p.x, c.z - p.z) < 1.2, 'ศพไม่ตามมา'); op('dropc'); secs(g, .2); assert.equal(p.drag, 0); p.inv.push(g.item('lighter'), g.item('stick', 2)); op('burn'); secs(g, 13); assert.equal(g.corpses.has(id), false, 'เผาศพไม่สำเร็จ');
});
test('น้ำดิบและของเน่าทำให้ท้องเสีย เกลือแร่ช่วย', () => {
  const { g, p, b } = solo(); let sick = 0; for (let n = 0; n < 12; n++) { p.s.po = 0; p.s.th = 40; const w = g.item('water'); w.c = 5; w.f = -1; p.inv = [w]; b.cmd({ k: 'use', u: w.u }); secs(g, 1.5); if (p.s.po > 10) sick++; } assert.ok(sick >= 3 && sick <= 11, `ดื่มน้ำดิบ 12 ครั้ง ป่วย ${sick}`);
  p.s.po = 60; p.pukeT = 0; const th = p.s.th; live(g, .1); assert.ok(p.s.th < th - 4, 'อาเจียนต้องเสียน้ำ'); const o = g.item('ors'), w = g.item('water'); w.c = 5; p.inv = [o, w]; const po = p.s.po; p.anim = 0; b.cmd({ k: 'heal' }); secs(g, 4); assert.ok(p.s.po < po - 15, `เกลือแร่ไม่ช่วย ${po} → ${p.s.po}`);
});
test('ปืนสกปรกขัดลำ กระชากแล้วยิงต่อได้ ล้างแล้วแทบไม่ขัด', () => {
  const { g, p, b } = solo(2); const gun = p.inv.find(i => i.t === T('pistol'))!; p.eq.main = gun.u; p.inv.push(g.item('ammo9', 90), g.item('ammo9', 90)); const fire = (n: number, dirt: number): number => { let j = 0; for (let k = 0; k < n; k++) { gun.d = dirt; gun.c = 10; p.cool = 0; b.cmd({ k: 'shoot', a: 0 }); g.zeds.list.length = 0; g.tick(); if (gun.j) { j++; p.cool = 0; b.cmd({ k: 'reload' }); secs(g, 1.4); assert.equal(gun.j, undefined, 'เคลียร์ไม่สำเร็จ'); } } return j; }; const dirty = fire(140, 1), clean = fire(140, 0); console.log(`ยิง 140 นัด ขัดลำ: ปืนสกปรก ${dirty} ปืนสะอาด ${clean}`); assert.ok(dirty >= 3); assert.ok(clean <= 3); p.inv.push(g.item('gunkit')); gun.d = .8; b.cmd({ k: 'use', u: p.inv.at(-1)!.u }); secs(g, 7); assert.equal(gun.d, 0);
});
test('แบตหมดสตาร์ทไม่ติด เปลี่ยนแบตและยางแล้ววิ่งได้', () => {
  const { g, p, b } = solo(4); const v = [...g.vehs.values()].find(q => VEHS[q.k].id !== 'moto')!; v.bat = 3; v.key = true; v.fuel = 20; v.hp = VEHS[v.k].hp; v.flat = true; const at = (): void => { p.x = v.x + 1.6; p.z = v.z; }; at(); p.inv.push(g.item('carbatt'), g.item('tire'), g.item('wrench')); const op = (o: string): void => b.cmd({ k: 'op', o: 'veh', id: v.id, op: o });
  op('seat:0'); secs(g, .6); assert.equal(p.veh, v.id); b.cmd({ k: 'engine' }); secs(g, 3); assert.equal(v.fl & VF.engine, 0, 'แบตหมดแต่สตาร์ทติด'); b.cmd({ k: 'leave' }); secs(g, .3); at(); op('vbat'); secs(g, 7); assert.ok(v.bat > 90, 'เปลี่ยนแบตไม่สำเร็จ'); at(); op('vtire'); secs(g, 9); assert.equal(v.flat, false); at(); op('seat:0'); secs(g, .6); for (let i = 0; i < 8 && !(v.fl & VF.engine); i++) { b.cmd({ k: 'engine' }); secs(g, 2.5); } assert.ok(v.fl & VF.engine, 'สตาร์ทไม่ติด');
});
test('แก๊สในเตามีจำกัด', () => { const { g } = solo(); const o = [...g.w.objs.values()].filter(q => gasOf(g.s, q) > 0).slice(0, 50).map(q => gasOf(g.s, q)); assert.ok(Math.min(...o) >= 6 && Math.max(...o) <= 24); });
test('โหลดเซฟรุ่นเก่าที่ยังไม่มีค่าร่างกายแบบใหม่ได้', () => {
  const { g } = solo(); const s = JSON.parse(g.save()) as Record<string, unknown>; const strip = (o: unknown): void => { if (Array.isArray(o)) o.forEach(strip); else if (o && typeof o === 'object') { const r = o as Record<string, unknown>; if ('hp' in r && 'hu' in r) for (const k of ['bl', 'wt', 'bt', 'co', 'po']) delete r[k]; if ('fuel' in r) { delete r.bat; delete r.flat; } Object.values(r).forEach(strip); } }; strip(s); const h = new Game('OLD', 1, JSON.stringify(s)), p = [...h.pls.values()][0]; assert.equal(p.s.bl, 100); assert.equal(p.s.bt, 36.8); for (const v of h.vehs.values()) assert.ok(Number.isFinite(v.bat)); for (let i = 0; i < 40; i++) h.tick();
});
/** พาผู้เล่นไปที่โล่งบนดิน/หญ้า ไกลสิ่งของ */
function open(g: Game, p: Pl): [number, number] {
  const w = g.w; for (let r = 1; r < 90; r++) for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, x = Math.floor(p.x + Math.sin(a) * r), z = Math.floor(p.z + Math.cos(a) * r); let ok = x > 6 && z > 6 && x < MAP - 6 && z < MAP - 6; for (let j = -4; j <= 4 && ok; j++) for (let i = -4; i <= 4; i++) { const q = (z + j) * MAP + x + i; if (w.bld[q] || w.at[q]?.length || w.block[q] || w.floor[q] === FL.water || w.floor[q] === FL.paddy || (!i && !j && w.floor[q] !== FL.grass && w.floor[q] !== FL.dirt)) { ok = false; break; } } if (ok) { p.x = x + .5; p.z = z + .5; return [p.x, p.z]; } } throw new Error('หาที่โล่งไม่เจอ');
}
