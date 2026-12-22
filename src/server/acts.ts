/** สิ่งที่ผู้เล่นทำกับโลก: ค้น เปิด งัด ปีน สร้าง ทำอาหาร รักษา ใช้ของ */
import { ACT, E, ES, FL, MAP, angTo, clamp, planksOf } from '../shared/const';
import { OBJS, OT, VEHS, footprint } from '../shared/defs';
import { KEEP, count, craftWhy, fresh, put, take, totalW } from '../shared/inv';
import { T, def, freshness, hasTool, maxC, type Item } from '../shared/items';
import { VF, type C2S, type Wound } from '../shared/net';
import { BARRICADE, BUILDS, CROPS, PROFS, RECIPES, type Skill } from '../shared/recipes';
import { DOG_FOOD, HOLD_HELI, QPARTS, beastOps, buildWhy, edgeOps, foodFor, fruitOf, hot, jarOf, objOps, powered, vehOps, waterNear, waterOps, type ObjState, type Op } from '../shared/state';
import { idx, inMap, type Obj } from '../shared/world';
import { BA } from '../shared/zombies';
import { wound } from './fight';
import type { Game } from './game';
import type { Pl, Veh } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), int = (a: number, b: number): number => a + Math.floor(R() * (b - a + 1));
const num = (v: unknown, d = 0): number => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const own = (p: Pl, u: number): Item | undefined => p.inv.find(i => i.u === u);
const facing = (p: Pl, x: number, z: number): void => { if (Math.hypot(x - p.x, z - p.z) > .1) p.a = angTo(x - p.x, z - p.z); };

export function act(g: Game, p: Pl, m: C2S): void {
  if (p.dead || g.s.q.done) return; const u = num(m.u), id = Math.floor(num(m.id, -1));
  if (m.k === 'wake') { g.wake(p); return; } if (m.k === 'cancel') { g.stop(p); return; } if (m.k === 'close') { p.cont = ''; return; } if (p.down > 0) return;
  switch (m.k) {
    case 'op': op(g, p, String(m.o), id, String(m.op)); return;
    case 'take': case 'put': case 'takeall': move(g, p, m.k, u, num(m.n, 0)); return;
    case 'grab': { const i = g.items.get(u); if (!i || Math.hypot(i.x - p.x, i.z - p.z) > 1.9) return; const { x: _x, z: _z, ...it } = i; void _x; void _z; if (totalW(p.inv, p.eq) + def(it.t).w * it.n > g.cap(p) * 1.5) { g.tell(p, 'แบกไม่ไหวแล้ว', 'warn'); return; } g.items.delete(u); g.all({ k: 'gi-', u }); put(p.inv, it); p.dInv = true; g.animate(p, ACT.search, .35); g.fx('pick', p.x, p.z, { p: p.id, r: 16 }); return; }
    case 'drop': { const i = own(p, u); if (!i) return; const n = clamp(Math.floor(num(m.n, i.n)) || i.n, 1, i.n); if (n >= i.n) { p.inv.splice(p.inv.indexOf(i), 1); g.dropItem(i, p.x, p.z); } else { i.n -= n; g.dropItem({ ...i, u: g.uid++, n }, p.x, p.z); } p.dInv = p.dPub = true; g.fx('pick', p.x, p.z, { p: p.id, r: 14 }); return; }
    case 'give': { const q = g.pls.get(Math.floor(num(m.to))), i = own(p, u); if (!q || !i || q === p || q.dead || !q.conn || Math.hypot(q.x - p.x, q.z - p.z) > 2.8) return; const n = clamp(Math.floor(num(m.n, i.n)) || i.n, 1, i.n), it = n >= i.n ? i : { ...i, u: g.uid++, n }; if (n >= i.n) p.inv.splice(p.inv.indexOf(i), 1); else i.n -= n; facing(p, q.x, q.z); g.tell(q, `${p.name} ให้ ${def(it.t).n}${n > 1 ? ' ×' + n : ''}`, 'good'); g.give(q, it); p.dInv = p.dPub = true; g.fx('pick', q.x, q.z, { p: q.id, r: 14 }); return; }
    case 'eq': equip(g, p, String(m.s), u); return;
    case 'use': use(g, p, u); return;
    case 'heal': heal(g, p, num(m.to, p.id), num(m.p, -1), u); return;
    case 'craft': craft(g, p, String(m.id)); return;
    case 'build': build(g, p, m); return;
    case 'revive': { const q = g.pls.get(id); if (!q || q.down <= 0 || Math.hypot(q.x - p.x, q.z - p.z) > 1.9 || p.veh) return; facing(p, q.x, q.z); const t = (PROFS[p.prof].id === 'rescue' ? 2.5 : 5) / (1 + g.lv(p, 'aid') * .05); q.down = Math.max(q.down, t + 1.5); g.job(p, `ช่วย ${q.name}`, t, ACT.revive, () => { if (q.down <= 0 || q.dead) return; q.down = 0; q.s.hp = 25 + g.lv(p, 'aid') * 3; q.prot = g.time + 3; q.meKey = ''; g.xp(p, 'aid', 40); g.say(`${p.name} ช่วย ${q.name} ลุกขึ้นได้แล้ว`, 'good'); g.fx('heal', q.x, q.z, { p: q.id }); }); return; }
    case 'light': { if (p.light) p.light = false; else if (g.lamp(p)) p.light = true; else g.tell(p, 'ไม่มีไฟฉายหรือคบที่ใช้ได้', 'warn'); p.meKey = ''; g.fx('switch', p.x, p.z, { p: p.id, r: 8 }); return; }
    case 'lamp': { const rm = g.w.room[idx(Math.floor(p.x), Math.floor(p.z))]; if (!rm) return; const i = g.w.lamps.findIndex(l => l.kind === 'room' && l.room === rm); if (i < 0) return; if (!powered(g.s, p.x, p.z)) { g.tell(p, 'ไฟดับอยู่', 'warn'); return; } const on = !g.lit.has(i); if (on) g.lit.add(i); else g.lit.delete(i); g.all({ k: 'lit', i, on }); g.fx('switch', p.x, p.z, { r: 10 }); return; }
    case 'leave': if (p.veh) { const v = g.vehs.get(p.veh); if (v && Math.abs(v.v) > 4) { g.tell(p, 'รถยังวิ่งเร็วอยู่', 'warn'); return; } g.exitVeh(p); g.fx('cardoor', p.x, p.z); } return;
    case 'seat': { const v = g.vehs.get(p.veh), n = Math.floor(num(m.n, -1)); if (!v || n < 0 || n >= v.seats.length || v.seats[n]) return; if (p.seat === 0) { v.fl &= ~VF.horn; v.v = 0; } v.seats[p.seat] = 0; v.seats[n] = p.id; p.seat = n; g.vehMsg(v); return; }
    case 'engine': engine(g, p); return;
    case 'crash': { const v = g.vehs.get(p.veh), s = clamp(num(m.v), 0, 22); if (!v || p.seat !== 0 || s < 3.5 || g.time < v.smoke) return; v.smoke = g.time + .3; g.hurtVeh(v, (s - 2.5) ** 2 * 1.5); g.fx('crash', v.x, v.z, { b: Math.round(s) }); g.noise(v.x, v.z, 14 + s); if (s > 9) for (const q of v.seats) { const o = g.pls.get(q); if (o) g.hurt(o, (s - 8) * 2.4, 'veh', 'รถชน', v.x, v.z); } return; }
    case 'emote': { const e = Math.floor(num(m.n)); if (e < 30 || e > 37 || p.veh || p.job) return; g.animate(p, e, e === ACT.dance || e === ACT.sit || e === ACT.ram ? 8 : e === ACT.wai ? 1.6 : 2.4); return; }
  }
}

/** ย้ายของระหว่างกระเป๋ากับที่เก็บที่เปิดอยู่ */
function move(g: Game, p: Pl, k: string, u: number, n: number): void {
  const key = p.cont, info = key ? g.contInfo(key) : null, c = info ? g.open(key) : null; if (!info || !c || info.d(p.x, p.z) > 2) return; const room = (): number => g.cap(p) * 1.5 - totalW(p.inv, p.eq);
  const grab = (i: Item, q: number): boolean => { const w = def(i.t).w, fit = w > 0 && i.n > 1 ? Math.min(q, Math.floor(room() / w + 1e-6)) : room() >= w ? q : 0; if (fit <= 0) return false; if (def(i.t).cat === 'quest') g.say(`${p.name} เจอ${def(i.t).n}!`, 'good'); if (fit >= i.n) { c.splice(c.indexOf(i), 1); put(p.inv, i); } else { i.n -= fit; put(p.inv, { ...i, u: g.uid++, n: fit }); } return true; };
  if (k === 'takeall') { let any = false, full = false; for (const i of [...c]) if (grab(i, i.n)) any = true; else full = true; if (full) g.tell(p, 'แบกไม่ไหวแล้ว', 'warn'); if (!any) return; }
  else if (k === 'take') { const i = c.find(q => q.u === u); if (!i) return; if (!grab(i, clamp(Math.floor(n) || i.n, 1, i.n))) { g.tell(p, 'แบกไม่ไหวแล้ว', 'warn'); return; } }
  else { const i = own(p, u); if (!i) return; const q = clamp(Math.floor(n) || i.n, 1, i.n), w = def(i.t).w, free = info.cap - totalW(c), fit = w > 0 ? Math.min(q, Math.floor(free / w + 1e-6)) : q; if (fit <= 0) { g.tell(p, `${info.n}เต็มแล้ว`, 'warn'); return; } if (fit >= i.n) { p.inv.splice(p.inv.indexOf(i), 1); put(c, i); } else { i.n -= fit; put(c, { ...i, u: g.uid++, n: fit }); } p.dPub = true; }
  p.dInv = true; g.fixEq(p); g.showCont(key); g.fx('pick', p.x, p.z, { p: p.id, r: 10 });
}
function equip(g: Game, p: Pl, slot: string, u: number): void {
  if (!['main', 'head', 'body', 'bag'].includes(slot)) return; const s = slot as 'main' | 'head' | 'body' | 'bag'; if (!u) { p.eq[s] = 0; p.dInv = p.dPub = true; return; } const i = own(p, u); if (!i) return; const d = def(i.t);
  if (s === 'head' || s === 'body' ? d.armor?.slot !== s : s === 'bag' ? !d.bag : false) return; if (p.eq[s] === u && s !== 'main') p.eq[s] = 0; else p.eq[s] = u; if (s === 'main') { p.cool = Math.max(p.cool, g.time + .2); if (p.light && !g.lamp(p)) p.light = false; } p.dInv = p.dPub = true; g.fx('equip', p.x, p.z, { p: p.id, r: 8 });
}

/** กิน ดื่ม ใช้ยา สวม ซ่อม */
function use(g: Game, p: Pl, u: number): void {
  const i = own(p, u); if (!i) return; const d = def(i.t), s = p.s, one = (): boolean => { if (!p.inv.includes(i)) return false; if (d.uses) { i.c = (i.c ?? 1) - 1; if (i.c <= 0 && !KEEP.has(d.id)) p.inv.splice(p.inv.indexOf(i), 1); } else if (--i.n <= 0) p.inv.splice(p.inv.indexOf(i), 1); p.dInv = true; return true; };
  if (d.armor) { equip(g, p, d.armor.slot, u); return; } if (d.bag) { equip(g, p, 'bag', u); return; }
  if (d.id === 'water') {
    if ((i.c ?? 0) <= 0) { g.tell(p, 'ขวดเปล่า เติมน้ำก่อน', 'warn'); return; } g.job(p, 'ดื่มน้ำ', 1.2, ACT.drink, () => { const dirty = i.f === -1; let n = 0; while ((i.c ?? 0) > 0 && s.th < 92 && n < 3) { i.c!--; n++; s.th = Math.min(100, s.th + 14); } if (!n && (i.c ?? 0) > 0) { i.c!--; s.th = 100; } if ((i.c ?? 0) <= 0) delete i.f; if (dirty && R() < .5) { s.si = Math.min(100, s.si + rnd(12, 26)); g.tell(p, 'น้ำนี่กลิ่นแปลก ๆ… ปวดท้องแล้ว', 'bad'); } p.dInv = true; p.meKey = ''; g.fx('drink', p.x, p.z, { p: p.id, r: 8 }); }); return;
  }
  if (d.id === 'liquor') { g.job(p, 'ดื่มเหล้า', 1.2, ACT.drink, () => { if (!one()) return; s.pa = Math.max(0, s.pa - 45); s.pn = Math.max(0, s.pn - 25); p.buff.drunk = g.hour + 1.5; s.th = Math.max(0, s.th - 4); p.meKey = ''; }); return; }
  if (d.eat) {
    const e = d.eat, f = freshness(i, g.hour), rot = f <= 0; g.job(p, (d.cat === 'drink' ? 'ดื่ม' : 'กิน') + d.n, (e.time ?? 2) * .8, d.cat === 'drink' ? ACT.drink : ACT.eat, () => {
      const q = d.uses ? 1 : i.c ?? 1; if (!one()) return; const k = rot ? .4 : q; s.hu = clamp(s.hu + (e.h ?? 0) * k, 0, 100); s.th = clamp(s.th + (e.t ?? 0) * (rot ? .5 : 1), 0, 100); s.re = clamp(s.re + (e.rest ?? 0), 0, 100); s.st = clamp(s.st + (e.stam ?? 0), 0, 100); s.pa = clamp(s.pa + (e.panic ?? 0) * (rot ? 0 : q), 0, 100); if (d.id === 'energy') p.buff.energy = g.hour + 1.5; if (d.id === 'coffee') p.buff.energy = g.hour + .8;
      let c = e.sick ?? 0; if (rot) c = Math.max(c, 70); if (c && R() * 100 < c) { s.si = Math.min(100, s.si + rnd(14, 30)); g.tell(p, rot ? 'ของเน่าชัด ๆ ท้องไส้ปั่นป่วน' : 'กินดิบแล้วปวดท้อง', 'bad'); } p.meKey = ''; g.fx(d.cat === 'drink' ? 'drink' : 'eat', p.x, p.z, { p: p.id, r: 8 });
    }); return;
  }
  if (d.raw) { g.tell(p, 'ต้องปรุงให้สุกก่อน', 'warn'); return; } if (d.med) { heal(g, p, p.id, -1, u); return; }
  if (d.id === 'battery') { const l = p.inv.find(q => def(q.t).id === 'flashlight' && (q.c ?? 0) < 60) ?? p.inv.find(q => def(q.t).id === 'flashlight'); if (!l) { g.tell(p, 'ไม่มีไฟฉายให้ใส่ถ่าน', 'warn'); return; } g.job(p, 'เปลี่ยนถ่าน', 1.2, ACT.craft, () => { if (one()) { l.c = 100; g.tell(p, 'ไฟฉายสว่างเต็มที่แล้ว', 'good'); } }); return; }
  if (d.id === 'tape') { const w = own(p, p.eq.main), M = w && maxC(def(w.t)); if (!w || !M || def(w.t).gun || (w.c ?? 0) >= M) { g.tell(p, 'ถืออาวุธที่ชำรุดก่อน', 'warn'); return; } g.job(p, 'ซ่อม' + def(w.t).n, 3, ACT.craft, () => { if (one()) { w.c = Math.min(M, (w.c ?? 0) + Math.ceil(M * .35)); g.xp(p, 'build', 4); } }); return; }
  if (d.id === 'dogfood') { g.tell(p, 'ยืนใกล้ ๆ หมาแล้วกด “ให้อาหารหมา”', 'info'); return; } if (d.id === 'takrut') { g.tell(p, 'พกติดตัวไว้ก็พอ ท่านคุ้มครองเอง', 'info'); return; } if (d.light && d.id === 'flashlight') { act(g, p, { k: 'light' }); return; } equip(g, p, 'main', u);
}
/** ทำแผล: ไม่ระบุแผล/ของ ระบบเลือกให้เหมาะที่สุด */
function heal(g: Game, p: Pl, to: number, part: number, u: number): void {
  const q = g.pls.get(to); if (!q || q.dead || !q.conn || Math.hypot(q.x - p.x, q.z - p.z) > 2) return; const s = q.s, w0 = s.w.filter(w => part < 0 || w.p === part), aid = g.lv(p, 'aid'); let it = u ? own(p, u) : undefined; const find = (...ids: string[]): Item | undefined => { for (const i of ids) { const f = p.inv.find(k => def(k.t).id === i && (k.c ?? 1) > 0); if (f) return f; } return undefined; };
  const open = w0.filter(w => !w.q).sort((a, b) => b.k - a.k)[0], dirty = w0.filter(w => !w.c && w.k !== 1).sort((a, b) => b.i - a.i || b.k - a.k)[0] ?? w0.find(w => !w.c); if (!it) it = open ? (open.c ? undefined : find('firstaid')) ?? find('bandage', 'rag', 'firstaid') : dirty ? find('betadine', 'liquor', 'firstaid') : undefined; if (!it && !open && !dirty && q.s.pn > 20) it = find('para');
  if (!it) { g.tell(p, w0.length ? 'ไม่มีอุปกรณ์ทำแผลที่ต้องใช้' : 'ไม่มีแผลให้รักษา', 'warn'); return; } const d = def(it.t), M = d.med; if (!M) return; let tgt: Wound | undefined; if (M.kind === 'bandage') tgt = open; else if (M.kind === 'clean') tgt = dirty; else if (M.kind === 'kit') tgt = open ?? dirty; if (['bandage', 'clean', 'kit'].includes(M.kind) && !tgt) { g.tell(p, 'ไม่มีแผลที่ต้องใช้สิ่งนี้', 'warn'); return; } const item = it;
  if (q !== p) facing(p, q.x, q.z); g.job(p, M.kind === 'pill' ? 'กิน' + d.n : M.kind === 'serum' ? 'ฉีดเซรั่ม' : (q === p ? 'ทำแผล' : `ทำแผลให้ ${q.name}`), (M.kind === 'pill' ? 1.2 : M.kind === 'serum' ? 2.5 : 3) / (1 + aid * .1), M.kind === 'pill' ? ACT.eat : ACT.heal, () => {
    if (!p.inv.includes(item) || q.dead || Math.hypot(q.x - p.x, q.z - p.z) > 2.6) return; if (d.uses) { item.c = (item.c ?? 1) - 1; if (item.c <= 0) p.inv.splice(p.inv.indexOf(item), 1); } else if (--item.n <= 0) p.inv.splice(p.inv.indexOf(item), 1); p.dInv = true; const k = M.q * (1 + aid * .06);
    if (tgt) { if (M.kind !== 'clean') tgt.q = Math.max(tgt.q, k); if (M.kind !== 'bandage') { tgt.c = 1; tgt.i = Math.max(0, tgt.i - 1.5); if (PROFS[p.prof].id === 'nurse' && q.infected && q.s.si < 6 && R() < .5) q.infected = false; if (M.kind === 'clean') q.s.pn = Math.min(100, q.s.pn + 8); } g.xp(p, 'aid', 8); }
    if (M.kind === 'pill') { if (M.pain) { q.buff.para = g.hour + 6; q.s.pn *= .5; } q.s.si = Math.max(0, q.s.si - (M.cureSick ?? 0) * (q.infected ? .4 : 1)); g.xp(p, 'aid', 3); } if (M.kind === 'serum') { q.infected = false; q.buff.fever = 0; q.s.si = Math.max(0, q.s.si - 60); g.say(`${q.name} ได้รับเซรั่มแล้ว`, 'good'); g.xp(p, 'aid', 40); } q.meKey = ''; g.fx('heal', q.x, q.z, { p: q.id, r: 20 });
  });
}
const heatNear = (g: Game, p: Pl): boolean => { let h = false; g.w.near(p.x, p.z, 3, o => { if (!h && g.w.objDist(o, p.x, p.z) < 1.8 && hot(g.s, o)) h = true; }); return h; };
function craft(g: Game, p: Pl, id: string): void {
  const r = RECIPES.find(q => q.id === id); if (!r || p.veh) return; const why = (): string => craftWhy(r, { inv: p.inv, heat: !!r.heat && heatNear(g, p) }), w = why(); if (w) { g.tell(p, w, 'warn'); return; } const lv = r.skill ? g.lv(p, r.skill) : 0, cook = r.tab === 'cook', chef = PROFS[p.prof].id === 'cook';
  g.job(p, (cook ? 'ทำ' : 'ประดิษฐ์') + (r.id === 'boil' ? 'น้ำต้มสุก' : def(T(r.out)).n), r.time / (1 + lv * .09) * (cook && chef ? .7 : 1), ACT.craft, () => {
    if (why()) return; if (r.id === 'boil') { for (const i of p.inv) if (def(i.t).id === 'water' && i.f === -1) delete i.f; p.dInv = true; g.tell(p, 'ต้มน้ำแล้ว ดื่มได้ปลอดภัย', 'good'); return; }
    for (const [i, n] of r.need) take(p.inv, i, n); if (r.water) take(p.inv, 'water', r.water); let n = r.n; const o = fresh(T(r.out), g.uid++, n, g.hour); if (cook) { const q = +(1 + (chef ? .4 : 0) + lv * .03).toFixed(2); if (q > 1 && !def(o.t).uses) o.c = q; } if (r.skill) g.xp(p, r.skill, r.xp ?? 3); n = o.n; g.give(p, o); g.fx(cook ? 'cooked' : 'crafted', p.x, p.z, { p: p.id, r: 20 }); if (n) g.tell(p, `ได้ ${def(o.t).n}${n > 1 ? ' ×' + n : ''}`, 'good');
  });
}
function build(g: Game, p: Pl, m: C2S): void {
  const b = BUILDS.find(q => q.id === m.id); if (!b || p.veh) return; const x = Math.floor(num(m.x)), z = Math.floor(num(m.z)), r = Math.floor(num(m.r)) & 3, e = Math.floor(num(m.e, -1)), why = (): string => buildWhy(g.s, g.actor(p), b, x, z, r, e, p.x, p.z) || (b.on === 'obj' && OBJS[OT(b.out)].solid && (g.zeds.list.some(q => q.x > x - .3 && q.x < x + 1.3 && q.z > z - .3 && q.z < z + 1.3) || g.live.some(q => q !== p && q.x > x - .3 && q.x < x + 1.3 && q.z > z - .3 && q.z < z + 1.3)) ? 'มีคนยืนขวางอยู่' : ''), w = why(); if (w) { g.tell(p, w, 'warn'); return; }
  const lv = g.lv(p, 'build'), carp = PROFS[p.prof].id === 'carpenter'; if (b.on === 'edge') { const [mx, mz] = g.w.edgeMid(e); facing(p, mx, mz); } else facing(p, x + .5, z + .5); const hammer = b.tools?.includes('hammer'); if (hammer) for (let k = 0; k < 4; k++) g.after(.4 + k * .8, () => { if (p.job) { g.fx('hammer', p.x, p.z); g.zeds.noise(p.x, p.z, 12); } });
  g.job(p, 'สร้าง' + b.n, b.time / (1 + lv * .09), b.id === 'plot' ? ACT.dig : ACT.craft, () => {
    if (why()) return; for (const [i, n] of b.need) take(p.inv, i, n); p.dInv = true; g.xp(p, 'build', b.xp ?? 5);
    if (b.on === 'edge') { const k = b.out === 'pwall' ? E.pwall : b.out === 'pdoor' ? E.pdoor : E.lowfence; g.setEdge(e, k, k === E.lowfence ? ES.locked : 0, p.id); if (carp || lv > 2) g.edgeHp.set(e, (k === E.pwall ? 320 : k === E.pdoor ? 200 : 90) * (1 + lv * .08 + (carp ? .3 : 0))); }
    else { const o = g.addObj(OT(b.out), x, z, r); if (b.id === 'jar') g.setOs(o.id, { jar: 0 }); if (b.id === 'gen') g.setOs(o.id, { gen: { f: 0, on: false } }); if (b.id.startsWith('campfire') || b.id === 'torchstand') g.setOs(o.id, { fire: b.id === 'torchstand' ? -1 : 0 }); if (b.id === 'crate') g.conts.set('o' + o.id, []); if (b.id === 'mat' && !p.home) { p.home = [x + .5, z + .5]; g.tell(p, 'ตั้งเสื่อเป็นจุดเกิดใหม่แล้ว', 'good'); } } g.fx('built', p.x, p.z);
  });
}

// ───────── ปุ่มโต้ตอบกับของรอบตัว ─────────
function op(g: Game, p: Pl, kind: string, id: number, name: string): void {
  if (p.job) g.stop(p); const me = g.actor(p); let list: Op[] = []; if (p.veh) return;
  if (kind === 'obj') { const o = g.w.objs.get(id); if (!o || g.w.objDist(o, p.x, p.z) > 1.7) return; list = objOps(g.s, me, o); const f = list.find(q => q.op === name); if (!f) return; if (!f.ok) { g.tell(p, f.why ?? '', 'warn'); return; } const [cx, cz] = g.w.objCenter(o); facing(p, cx, cz); objDo(g, p, o, f); return; }
  if (kind === 'edge') { if (id < 0 || id >= MAP * MAP * 2) return; const [mx, mz] = g.w.edgeMid(id); if (Math.hypot(mx - p.x, mz - p.z) > 1.75) return; const f = edgeOps(g.s, me, id).find(q => q.op === name); if (!f) return; if (!f.ok) { g.tell(p, f.why ?? '', 'warn'); return; } facing(p, mx, mz); edgeDo(g, p, id, f); return; }
  if (kind === 'veh') { const v = g.vehs.get(id); if (!v || g.vehDist(v, p.x, p.z) > 1.7) return; const f = vehOps(me, v, v.seats.indexOf(0)).find(q => q.op === name || (name.startsWith('seat') && q.op.startsWith('seat'))); if (!f) return; if (!f.ok) { g.tell(p, f.why ?? '', 'warn'); return; } facing(p, v.x, v.z); vehDo(g, p, v, f); return; }
  if (kind === 'water') { if (!waterNear(g.w, p.x, p.z)) return; const f = waterOps(me).find(q => q.op === name); if (!f) return; if (!f.ok) { g.tell(p, f.why ?? '', 'warn'); return; } if (name === 'fish') g.job(p, f.n, f.t * (PROFS[p.prof].id === 'farmer' ? .7 : 1), ACT.fish, () => { g.xp(p, 'farm', 6); if (R() < .62) { g.give(p, g.item('fish')); g.tell(p, 'ได้ปลาแล้ว!', 'good'); g.fx('splash', p.x, p.z); } else g.tell(p, 'ปลาไม่กินเบ็ด', 'warn'); }); else g.job(p, f.n, f.t, ACT.search, () => { const i = p.inv.find(q => def(q.t).id === 'water' && (q.c ?? 0) <= 0); if (i) { i.c = 5; i.f = -1; p.dInv = true; g.fx('splash', p.x, p.z); } }); return; }
  if (kind === 'corpse') { const c = g.corpses.get(id); if (!c || Math.hypot(c.x - p.x, c.z - p.z) > 1.9) return; const key = 'c' + id, go = (): void => { if (!g.corpses.has(id)) return; p.cont = key; g.showCont(key, p); }; facing(p, c.x, c.z); if (g.conts.has(key) && !c.p) go(); else g.job(p, 'ค้นศพ', .8, ACT.search, go); return; }
  if (kind === 'beast') { const b = g.beasts.by.get(id); if (!b || b.dead || Math.hypot(b.x - p.x, b.z - p.z) > 2.1) return; const f = beastOps(me, b.k, b.own, p.id, b.stay).find(q => q.op === name); if (!f) return; if (!f.ok) { g.tell(p, f.why ?? '', 'warn'); return; } facing(p, b.x, b.z);
    if (name === 'feed') { b.wx = b.x; b.wz = b.z; b.cd = 2; g.job(p, f.n, f.t, ACT.search, () => { const i = DOG_FOOD.find(q => count(p.inv, q)); if (!i || b.dead) return; take(p.inv, i, 1); p.dInv = true; g.beasts.feed(b, p, i); }); } else if (name === 'catch') g.job(p, f.n, f.t, ACT.search, () => g.beasts.grab(b, p)); else if (name === 'pet') { b.st = BA.sit; b.t = 0; b.cd = 3; g.job(p, f.n, f.t, ACT.search, () => { p.s.pa = Math.max(0, p.s.pa - 25); p.meKey = ''; g.fx('love', b.x, b.z, { i: b.k }); }); } else { b.stay = name === 'stay'; b.hx = b.x; b.hz = b.z; g.fx('whistle', p.x, p.z, { r: 24 }); g.tell(p, b.stay ? 'หมานั่งเฝ้าตรงนี้แล้ว' : 'หมาจะตามคุณไป', 'good'); } }
}
const wood = (p: Pl): string | undefined => ['stick', 'bamboo', 'plank'].find(i => count(p.inv, i) > 0);
function objDo(g: Game, p: Pl, o: Obj, f: Op): void {
  const d = OBJS[o.t], st: ObjState = g.s.os.get(o.id) ?? {}, [k, arg] = f.op.split(':'), snd = f.snd ?? 0, alive = (): boolean => g.w.objs.has(o.id), farmer = PROFS[p.prof].id === 'farmer'; const go = (n: string, anim: number, fn: () => void, fx = ''): void => { if (fx) for (let t = .3; t < f.t; t += .9) g.after(t, () => { if (p.job) g.fx(fx, o.x + .5, o.z + .5); }); g.job(p, n, f.t, anim, () => { if (!alive()) return; if (snd) g.zeds.noise(o.x + .5, o.z + .5, snd); fn(); }); };
  switch (k) {
    case 'cont': { const key = 'o' + o.id, open = (): void => { p.cont = key; g.showCont(key, p); g.fx('open', o.x + .5, o.z + .5, { r: 16 }); }; if (g.conts.has(key)) open(); else g.job(p, 'ค้น' + d.n, .8, ACT.search, open); return; }
    case 'cook': return;
    case 'plant': go(f.n, ACT.dig, () => { const c = CROPS[arg]; if (c && !st.crop && take(p.inv, c.seed, 1)) { p.dInv = true; g.setOs(o.id, { ...st, crop: { k: arg, g: farmer ? .12 : 0, w: .55 } }); g.xp(p, 'farm', 6); } }); return;
    case 'harvest': go(f.n, ACT.search, () => { if (!st.crop) return; const c = CROPS[st.crop.k]; g.give(p, g.item(c.out, int(c.yield[0], c.yield[1]) + (farmer ? 2 : 0) + Math.floor(g.lv(p, 'farm') / 3))); g.give(p, g.item(c.seed, int(1, 3))); g.setOs(o.id, {}); g.xp(p, 'farm', 18); }); return;
    case 'water': go('รดน้ำ', ACT.drink, () => { if (st.crop && take(p.inv, 'water', 1)) { p.dInv = true; st.crop.w = Math.min(1, st.crop.w + .5); g.setOs(o.id, st); g.xp(p, 'farm', 2); g.fx('splash', o.x + .5, o.z + .5, { r: 16 }); } }); return;
    case 'dis': go(f.n, d.id === 'plot' ? ACT.dig : ACT.saw, () => { const built = g.added.has(o.id), b = BUILDS.find(q => q.on === 'obj' && q.out === d.id); if (built && b) { for (const [i, n] of b.need) { const q = Math.floor(n * .6 + .3); if (q) g.give(p, g.item(i, q)); } } else for (const [i, n] of d.dis ?? []) { const q = Math.max(0, n - (R() < .35 - g.lv(p, 'build') * .05 ? 1 : 0)); if (q) g.give(p, g.item(i, q)); } g.xp(p, d.id === 'plot' ? 'farm' : 'build', 5); g.delObj(o.id); }, d.id === 'plot' ? 'dig' : 'saw'); return;
    case 'gtoggle': go(f.n, ACT.craft, () => { const q = st.gen ?? { f: 0, on: false }; q.on = !q.on && q.f > 0; g.setOs(o.id, { ...st, gen: q }); g.fx(q.on ? 'genon' : 'genoff', o.x + .5, o.z + .5); g.xp(p, 'mech', 2); }); return;
    case 'gfuel': go('เติมน้ำมัน', ACT.drink, () => { const q = st.gen ?? { f: 0, on: false }, n = Math.min(20 - q.f, count(p.inv, 'gascan')); if (n > 0 && take(p.inv, 'gascan', Math.floor(n))) { q.f += Math.floor(n); p.dInv = true; g.setOs(o.id, { ...st, gen: q }); } }); return;
    case 'gpack': go(f.n, ACT.search, () => { g.delObj(o.id); g.give(p, g.item('generator')); }); return;
    case 'light': go(f.n, ACT.craft, () => { const l = hasTool(p.inv, 'fire'); if (!l) return; if (d.id === 'torchstand') { if ((st.fire ?? 0) >= 0 && !take(p.inv, 'rag', 1)) return; g.setOs(o.id, { ...st, fire: 12 }); } else { const w = wood(p); if (!w || !take(p.inv, w, 1)) return; g.setOs(o.id, { ...st, fire: 4 }); } l.c = (l.c ?? 1) - 1; p.dInv = true; g.fx('ignite', o.x + .5, o.z + .5); }); return;
    case 'fuel': go('เติมฟืน', ACT.search, () => { const w = wood(p); if (w && take(p.inv, w, 1)) { p.dInv = true; g.setOs(o.id, { ...st, fire: Math.min(12, (st.fire ?? 0) + (w === 'plank' ? 3 : 4)) }); } }); return;
    case 'douse': go(f.n, ACT.search, () => g.setOs(o.id, { ...st, fire: 0 })); return;
    case 'fill': go('เติมน้ำ', ACT.search, () => { let j = d.jar ? jarOf(g.s, o) : 999; for (const i of p.inv) if (def(i.t).id === 'water' && (i.c ?? 0) < 5 && j >= 1) { const n = Math.min(5 - (i.c ?? 0), Math.floor(j)); if (i.f === -1 && (i.c ?? 0) > 0) continue; i.c = (i.c ?? 0) + n; delete i.f; j -= n; } if (d.jar) g.setOs(o.id, { ...st, jar: +j.toFixed(1) }); p.dInv = true; g.fx('pour', o.x + .5, o.z + .5, { r: 16 }); }); return;
    case 'drink': go('ดื่มน้ำ', ACT.drink, () => { let j = d.jar ? jarOf(g.s, o) : 999, n = 0; while (j >= 1 && p.s.th < 94 && n < 5) { j--; n++; p.s.th = Math.min(100, p.s.th + 14); } if (d.jar) g.setOs(o.id, { ...st, jar: +j.toFixed(1) }); p.meKey = ''; g.fx('drink', p.x, p.z, { p: p.id, r: 8 }); }); return;
    case 'sleep': {
      if (p.s.w.some(w => !w.q && w.k > 1)) { g.tell(p, 'เลือดยังไหลอยู่ พันแผลก่อนนอน', 'warn'); return; } if (g.zeds.list.some(z => z.tgt === p.id || (z.x - p.x) ** 2 + (z.z - p.z) ** 2 < 25)) { g.tell(p, 'มีซอมบี้อยู่ใกล้ นอนไม่ลง', 'warn'); return; } if (p.s.re > 92 && !g.isNight) { g.tell(p, 'ยังไม่ง่วง', 'warn'); return; } if (g.live.some(q => q !== p && q.sleep && g.w.objDist(o, q.x, q.z) < .1 && d.w === 1)) { g.tell(p, 'มีคนนอนอยู่แล้ว', 'warn'); return; }
      p.back = [p.x, p.z]; const [w, h] = footprint(d, o.r); p.x = o.x + w / 2 + (d.w > 1 && d.d > 1 ? (o.r & 1 ? 0 : p.id & 1 ? -.45 : .45) : 0); p.z = o.z + h / 2 + (d.w > 1 && d.d > 1 && o.r & 1 ? (p.id & 1 ? -.45 : .45) : 0); p.a = [0, -Math.PI / 2, Math.PI, Math.PI / 2][o.r] + (d.id === 'sofa' ? Math.PI / 2 : 0); p.sleep = true; p.light = false; p.bed = d.sleep ?? 1; p.meKey = ''; const n = g.live.length, z = g.live.filter(q => q.sleep).length; if (n > 1) g.say(`${p.name} นอนแล้ว (${z}/${n}) ${z < n ? 'ถ้านอนครบทุกคนเวลาจะเดินเร็วขึ้น' : ''}`, 'info'); return;
    }
    case 'home': go(f.n, ACT.search, () => { p.home = [o.x + .5, o.z + 1]; g.tell(p, 'ตั้งเป็นจุดเกิดใหม่แล้ว', 'good'); }); return;
    case 'gas': go('เติมน้ำมัน', ACT.search, () => { const c = p.inv.find(i => def(i.t).id === 'gascan' && (i.c ?? 0) < 20); if (c) { c.c = 20; p.dInv = true; g.fx('pour', o.x + .5, o.z + .5); } }); return;
    case 'fruit': go(f.n, ACT.search, () => { const q = fruitOf(d.id)!; g.give(p, g.item(q[0], int(q[1], q[2]))); g.setOs(o.id, { ...st, pick: g.hour + q[3] }); g.xp(p, 'farm', 3); }, 'rustle'); return;
    case 'cut': go(f.n, ACT.swing, () => { g.give(p, g.item('bamboo', 2)); st.hp = (st.hp ?? 4) - 1; if (st.hp <= 0) g.delObj(o.id, true); else g.s.os.set(o.id, st); }, 'chop'); return;
    case 'chop': go(f.n, ACT.swing2, () => { const big = d.id === 'raintree', n = big ? 6 : d.id === 'banana' ? 0 : 3; if (n) g.give(p, g.item('plank', n)); g.give(p, g.item(d.id === 'banana' ? 'rope' : 'stick', big ? 3 : 1)); g.xp(p, 'fit', 12); g.fx('treefall', o.x + .5, o.z + .5); g.zeds.noise(o.x, o.z, 22); g.delObj(o.id, true); }, 'chop'); return;
    case 'inspect': go(f.n, ACT.search, () => { g.s.q.at = g.partPlaces(); g.all({ k: 'q', q: g.s.q }); g.big('วิทยุขาดชิ้นส่วน 4 ชิ้น', 'ดูตำแหน่งที่น่าจะมีในแผนที่', 'good'); }); return;
    case 'part': go(f.n, ACT.craft, () => { const i = Number(arg); if (!take(p.inv, QPARTS[i], 1)) return; g.s.q.parts |= 1 << i; p.dInv = true; g.all({ k: 'q', q: g.s.q }); g.xp(p, 'mech', 30); const n = [0, 1, 2, 3].filter(b => g.s.q.parts & (1 << b)).length; g.big(`ติดตั้งแล้ว ${n}/4 ชิ้น`, n === 4 ? 'เรียกเฮลิคอปเตอร์ได้แล้ว ถ้ามีไฟฟ้า' : '', 'good'); }); return;
    case 'call': go(f.n, ACT.search, () => { g.s.q.eta = g.hour + HOLD_HELI; g.all({ k: 'q', q: g.s.q }); g.big('ติดต่อฐานทัพได้แล้ว!', `ฮ. จะมารับที่สนามโรงเรียนใน ${HOLD_HELI} ชั่วโมง ยื้อไว้ให้ได้`, 'good'); g.fx('radio', o.x + 1, o.z + .5, { r: 80 }); g.zeds.noise(o.x, o.z, 60, 10); }); return;
    case 'radio': { const h = Math.max(0, g.s.q.eta - g.hour); g.tell(p, h > 0 ? `“อีก ${Math.ceil(h / g.rate / 60)} นาทีถึงสนามโรงเรียน… ทนไว้”` : '“เราลงจอดแล้ว รีบมา!”', 'info'); g.fx('radio', o.x + 1, o.z + .5, { r: 20 }); return; }
    case 'news': g.tell(p, ['“…โรคระบาดในหลายจังหวัด ขอให้ประชาชนอยู่ในบ้าน…”', '“…ผู้ติดเชื้อจะก้าวร้าว อย่าให้ถูกกัด เสียงดังจะดึงดูดพวกมัน…”', '“…กองทัพรับส่งผู้รอดชีวิตด้วย ฮ. หากติดต่อทางวิทยุที่ว่าการอำเภอได้…”', '“…ซ่า… ไม่มีสัญญาณ…”'][Math.min(3, g.day - 1)], 'info'); g.fx('tv', o.x + .5, o.z + .5, { r: 14 }); g.zeds.noise(o.x, o.z, 7); return;
    case 'pray': g.job(p, f.n, f.t, ACT.wai, () => { p.s.pa = Math.max(0, p.s.pa - 40); if (!(p.buff.luck > g.hour)) { p.buff.luck = g.hour + 8; g.tell(p, 'ใจสงบลง รู้สึกแคล้วคลาด', 'good'); } p.meKey = ''; g.fx('bell', o.x + .5, o.z + .5, { r: 24 }); }); return;
    case 'merit': g.job(p, f.n, f.t, ACT.wai, () => { const i = foodFor(p.inv); if (!i) return; if (def(i.t).uses) i.c = (i.c ?? 1) - 1; else if (--i.n <= 0) p.inv.splice(p.inv.indexOf(i), 1); p.dInv = true; p.s.pa = Math.max(0, p.s.pa - 60); for (const q of g.live) if (Math.hypot(q.x - p.x, q.z - p.z) < 10) { q.buff.merit = g.hour + 24; q.meKey = ''; } const n = g.zeds.bless(p.x, p.z, 48); g.tell(p, n ? 'วิญญาณรับส่วนบุญแล้วจากไปอย่างสงบ' : 'อิ่มบุญ ผีจะไม่มายุ่งหนึ่งวันเต็ม', 'good'); g.fx('bell', o.x + .5, o.z + .5); }); return;
  }
}
/** ประตูรั้ว/ประตูม้วนเปิดพร้อมกันทั้งแผง */
function linked(g: Game, e: number): number[] {
  const k = g.w.getK(e), out = [e]; if (k !== E.gate && k !== E.shutter) return out; const step = e & 1 ? MAP * 2 : 2; for (const s of [-step, step]) for (let q = e + s, n = 0; n < 5 && q >= 0 && q < MAP * MAP * 2 && g.w.getK(q) === k; q += s, n++) out.push(q); return out;
}
function edgeDo(g: Game, p: Pl, e: number, f: Op): void {
  const w = g.w, k = w.getK(e), [mx, mz] = w.edgeMid(e), S = (): number => w.getS(e), same = (): boolean => w.getK(e) === k, snd = (): void => { if (f.snd) g.zeds.noise(mx, mz, f.snd); }, metal = k === E.shutter || k === E.gate;
  switch (f.op) {
    case 'open': case 'close': { if (f.op === 'close' && k !== E.window && [...g.live, ...g.zeds.list].some(q => Math.hypot(q.x - mx, q.z - mz) < .3)) { g.tell(p, 'มีอะไรขวางประตูอยู่', 'warn'); return; } for (const q of linked(g, e)) { const s = w.getS(q); if (s & (ES.locked | ES.broken) || planksOf(s)) continue; g.setEdge(q, k, f.op === 'open' ? s | ES.open : s & ~ES.open, p.id); } g.fx((f.op === 'open' ? 'open' : 'close') + (k === E.window ? 'w' : metal ? 'm' : 'd'), mx, mz, { r: 30 }); snd(); return; }
    case 'pry': g.job(p, f.n, f.t / (1 + g.lv(p, 'build') * .06), ACT.craft, () => { if (!same()) return; for (const q of linked(g, e)) g.setEdge(q, k, (w.getS(q) & ~ES.locked) | ES.open, p.id); g.fx(metal ? 'openm' : 'crack', mx, mz); snd(); g.xp(p, 'build', 5); }); return;
    case 'kick': g.job(p, f.n, .55, ACT.muay, () => { if (!same()) return; g.fx('bash', mx, mz); snd(); if (R() < .32 + g.lv(p, 'fit') * .06 + (PROFS[p.prof].id === 'boxer' ? .25 : 0)) { g.setEdge(e, k, (S() | ES.open | ES.broken) & ~ES.locked, p.id); g.fx('break', mx, mz); } else p.s.st = Math.max(0, p.s.st - 8); }); return;
    case 'climb': g.job(p, f.n, f.t / (1 + g.lv(p, 'fit') * .05), ACT.climb, () => { const west = (e & 1) > 0, sx = west ? (p.x < mx ? 1 : -1) : 0, sz = west ? 0 : (p.z < mz ? 1 : -1); let x = west ? mx + sx * .5 : p.x, z = west ? p.z : mz + sz * .5; if (k === E.window) { if (west) z = mz; else x = mx; } const i = idx(Math.floor(x), Math.floor(z)); if (!inMap(Math.floor(x), Math.floor(z)) || w.block[i] || w.floor[i] === FL.water) { g.tell(p, 'อีกฝั่งมีของขวางอยู่', 'warn'); return; } [x, z] = w.move(x, z, 0, 0, .27); p.x = x; p.z = z; p.budget = Math.max(p.budget, 2); g.to(p, { k: 'tp', x, z }); g.xp(p, 'fit', 2); g.fx('land', x, z, { r: 16 }); if (k === E.window && S() & ES.broken && R() < .14) { g.tell(p, 'โดนเศษกระจกบาด', 'bad'); g.hurt(p, 3, 'glass', 'กระจกบาด', mx, mz); } }); return;
    case 'smash': g.job(p, f.n, f.t, p.eq.main ? ACT.swing : ACT.punch, () => { if (!same()) return; g.breakEdge(e); if (!p.eq.main && R() < .3) { wound(p, 4, 1); p.meKey = ''; g.tell(p, 'มือโดนกระจกบาด', 'bad'); } }); return;
    case 'plank': for (let t = .5; t < f.t; t += .7) g.after(t, () => { if (p.job) { g.fx('hammer', mx, mz); g.zeds.noise(mx, mz, 11); } }); g.job(p, f.n, f.t, ACT.craft, () => { const s = S(), n = planksOf(s); if (!same() || n >= 4 || !BARRICADE.every(b => count(p.inv, b[0]) >= b[1])) return; for (const b of BARRICADE) take(p.inv, b[0], b[1]); p.dInv = true; g.setEdge(e, k, (s & ~ES.plankMask) | ((n + 1) << ES.plankShift), p.id); g.edgeHp.set(e, 90 * (1 + g.lv(p, 'build') * .06)); g.xp(p, 'build', 6); }); return;
    case 'unplank': g.job(p, f.n, f.t, ACT.craft, () => { const s = S(), n = planksOf(s); if (!same() || !n) return; g.setEdge(e, k, (s & ~ES.plankMask) | ((n - 1) << ES.plankShift), p.id); if (n === 1) g.edgeHp.delete(e); if (R() < .8) g.give(p, g.item('plank')); g.fx('crack', mx, mz); snd(); }); return;
    case 'undo': g.job(p, f.n, f.t, ACT.saw, () => { if (!same()) return; g.edgeHp.delete(e); g.setEdge(e, E.none, 0, p.id); g.give(p, g.item('plank', k === E.lowfence ? 1 : 2)); g.fx('crack', mx, mz); snd(); }); return;
  }
}
function vehDo(g: Game, p: Pl, v: Veh, f: Op): void {
  const d = VEHS[v.k];
  if (f.op.startsWith('seat:')) { const n = Number(f.op.slice(5)); g.job(p, 'ขึ้นรถ', .35, ACT.search, () => { if (v.seats[n] || p.veh || Math.abs(v.v) > 2) return; v.seats[n] = p.id; p.veh = v.id; p.seat = n; p.x = v.x; p.z = v.z; p.light = false; g.vehMsg(v); g.fx('cardoor', v.x, v.z); if (n === 0 && !v.key) g.tell(p, 'ไม่มีกุญแจ กดสตาร์ทเพื่อต่อสายตรง (ต้องมีไขควง)', 'warn'); }); return; }
  if (f.op === 'cont') { const key = 'v' + v.id, go = (): void => { p.cont = key; g.showCont(key, p); g.fx('cardoor', v.x, v.z, { r: 20 }); }; if (g.conts.has(key)) go(); else g.job(p, 'ค้นรถ', .8, ACT.search, go); return; }
  if (f.op === 'vgas') { g.job(p, 'เติมน้ำมัน', f.t, ACT.search, () => { const n = Math.floor(Math.min(d.tank - v.fuel, count(p.inv, 'gascan'))); if (n > 0 && take(p.inv, 'gascan', n)) { v.fuel += n; p.dInv = true; g.vehMsg(v); } }); return; }
  if (f.op === 'vfix') g.job(p, 'ซ่อมรถ', f.t, ACT.craft, () => { if (!take(p.inv, 'scrap', 1)) return; p.dInv = true; v.hp = Math.min(d.hp, v.hp + d.hp * (.16 + g.lv(p, 'mech') * .03)); g.vehMsg(v); g.xp(p, 'mech', 12); g.fx('wrench', v.x, v.z); });
}
/** สตาร์ท/ดับเครื่อง ไม่มีกุญแจต้องต่อสายตรง */
function engine(g: Game, p: Pl): void {
  const v = g.vehs.get(p.veh); if (!v || p.seat !== 0 || p.job) return; const set = (on: boolean): void => { v.fl = on ? v.fl | VF.engine | (g.night > .2 ? VF.lights : 0) : v.fl & ~(VF.engine | VF.lights); g.fx(on ? 'carstart' : 'carstop', v.x, v.z); g.vehMsg(v); if (on) g.zeds.noise(v.x, v.z, 14); }; if (v.fl & VF.engine) { set(false); return; }
  if (v.hp <= 0) { g.tell(p, 'รถพังยับ สตาร์ทไม่ติดแล้ว', 'bad'); return; } if (v.fuel <= 0) { g.tell(p, 'น้ำมันหมด', 'bad'); return; } if (v.key) { set(true); return; }
  const mech = g.lv(p, 'mech'), pro = PROFS[p.prof].id === 'mechanic'; if (!hasTool(p.inv, 'screw') && !pro) { g.tell(p, 'ไม่มีกุญแจ ต้องมีไขควงเพื่อต่อสายตรง', 'warn'); return; } p.job = null; g.job(p, 'ต่อสายตรง', pro ? 3 : 9 / (1 + mech * .15), ACT.craft, () => { if (!pro && R() > .5 + mech * .1) { g.tell(p, 'ไฟไม่เดิน ลองใหม่', 'warn'); g.fx('spark', v.x, v.z); g.xp(p, 'mech', 6); return; } v.key = true; g.xp(p, 'mech', 20); set(true); });
}
export type { Skill };
