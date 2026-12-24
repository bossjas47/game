/** ไอเทมใช้งาน 16 อย่างรวมกัน: หาได้จริง ห้องเก่าใช้ได้ และกดมั่วทุกปุ่มพร้อมกันแล้วเมืองไม่พัง ของไม่งอก */
import { reseed } from './seed';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { down } from '../src/server/fight';
import { Game } from '../src/server/game';
import type { Conn, Pl } from '../src/server/types';
import { E, ES, MAP } from '../src/shared/const';
import { OBJS, OT, VEHS } from '../src/shared/defs';
import { count } from '../src/shared/inv';
import { ITEMS, LOOT, T, def, type Item } from '../src/shared/items';
import { RECIPES } from '../src/shared/recipes';
import { CATALOG, loadUp } from '../src/shared/shop';
import { corpseOps, edgeOps, objOps, vehOps } from '../src/shared/state';
import { Rng } from '../src/shared/rng';
import { edgeKey, idx, inMap } from '../src/shared/world';
import { ZT } from '../src/shared/zombies';
import { Bot } from './bots';
import { kit, open } from './kit';

const FIRST = T('bicycle'), NEW = ITEMS.map((d, t) => [t, d.id] as const).filter(([t]) => t >= FIRST), SIXTEEN = ['bicycle', 'pushcart', 'lifevest', 'tentkit', 'binocs', 'drone', 'nvg', 'zcloak', 'alarmclk', 'cutter', 'dynamite', 'crossbow', 'stretcher', 'exting', 'tmap', 'guitar'];
const R = Math.random, pick = <A>(L: readonly A[]): A => L[Math.floor(R() * L.length)];

test('ครบ 16 อย่าง ทุกอย่างหาได้จากตู้ ประดิษฐ์ หรือซื้อ แท่งระเบิดไม่มีขายและประดิษฐ์ไม่ได้', () => {
  const ids = new Set(NEW.map(([, i]) => i)); for (const i of SIXTEEN) assert.ok(ids.has(i), i); assert.equal(new Set(ITEMS.map(d => d.n)).size, ITEMS.length, 'ชื่อซ้ำ');
  const loot = new Set(Object.values(LOOT).flatMap(t => t.t.map(r => r[0]))), made = new Set(RECIPES.map(r => r.out)), sold = new Set(CATALOG.map(t => def(t).id)); for (let i = 1; i < 400; i++) for (const [t] of loadUp(new Rng(i * 31)).l) sold.add(def(t).id);
  for (const [, i] of NEW) assert.ok(loot.has(i) || made.has(i) || sold.has(i) || i === 'bicycle', `หา ${i} ไม่ได้จากที่ไหนเลย`); assert.ok(loot.has('dynamite') && !sold.has('dynamite') && !made.has('dynamite')); assert.ok(loot.has('tmap') && loot.has('cutter') && loot.has('stretcher'));
});

/** โดรนที่บินอยู่ ไม่ได้อยู่ในกระเป๋าใคร */
const flying = (g: Game): Item[] => [...(g.gear!.scout as unknown as { flies: Map<number, { it: Item }> }).flies.values()].map(q => q.it);
/** นับของใหม่ทั้งเมือง รวมที่วางอยู่ในโลกและที่บินอยู่ */
function census(g: Game): Map<string, number> {
  const m = new Map<string, number>(), add = (i: Item): void => { const d = def(i.t).id; if (i.t >= FIRST) m.set(d, (m.get(d) ?? 0) + i.n); }; for (const p of g.pls.values()) p.inv.forEach(add); for (const i of g.items.values()) add(i); for (const c of g.conts.values()) c.forEach(add); flying(g).forEach(add);
  for (const v of g.vehs.values()) { const d = VEHS[v.k]; if (d.box) m.set(d.id, (m.get(d.id) ?? 0) + 1); } for (const o of g.added.values()) { const i = o.t === OT('ptent') ? 'tentkit' : o.t === OT('aclock') ? 'alarmclk' : ''; if (i) m.set(i, (m.get(i) ?? 0) + 1); } return m;
}
/** เมืองยังปกติไหม */
function sane(g: Game, at: string): void {
  const seen = new Set<number>(), one = (i: Item, w: string): void => { assert.ok(Number.isFinite(i.n) && i.n > 0 && ITEMS[i.t], `${at}: ${w} มีของจำนวน ${i.n}`); assert.ok(!seen.has(i.u), `${at}: เลขของซ้ำ ${def(i.t).id} ใน${w}`); seen.add(i.u); };
  for (const p of g.pls.values()) { p.inv.forEach(i => one(i, 'เป้')); assert.ok(Number.isFinite(p.x + p.z + p.a) && inMap(Math.floor(p.x), Math.floor(p.z)), `${at}: ${p.name} อยู่ที่ ${p.x},${p.z}`); assert.ok(Number.isFinite(p.s.hp + p.s.st + p.s.bt + p.s.pa), `${at}: ร่างกายเพี้ยน`); if (p.veh) assert.equal(g.vehs.get(p.veh)?.seats[p.seat], p.id, `${at}: ที่นั่งไม่ตรง`); for (const k of ['main', 'head', 'body', 'bag'] as const) if (p.eq[k]) assert.ok(p.inv.some(i => i.u === p.eq[k]), `${at}: ถือของที่ไม่มี`); }
  flying(g).forEach(i => one(i, 'ฟ้า')); for (const i of g.items.values()) { one(i, 'พื้น'); assert.ok(Number.isFinite(i.x + i.z), `${at}: ของตกที่ ${i.x}`); } for (const [k, c] of g.conts) c.forEach(i => one(i, k)); for (const v of g.vehs.values()) { assert.ok(Number.isFinite(v.x + v.z + v.a + v.v + v.hp) && inMap(Math.floor(v.x), Math.floor(v.z)), `${at}: รถ ${v.id}`); v.seats.forEach((s, n) => { if (s && g.pls.has(s)) assert.ok(g.pls.get(s)!.veh === v.id && g.pls.get(s)!.seat === n, `${at}: รถ ${v.id} คิดว่ามีคนนั่ง`); }); }
  for (const z of g.zeds.list) assert.ok(Number.isFinite(z.x + z.z + z.hp), `${at}: ซอมบี้เพี้ยน`);
}
/** ชื่อคำสั่งทั้งหมดที่ฝั่งเซิร์ฟเวอร์ของไอเทมใหม่รับ อ่านจากโค้ดเลยจะได้ไม่ตกหล่น */
const WORDS = [...new Set(readdirSync('src/server/gear').flatMap(f => [...readFileSync('src/server/gear/' + f, 'utf8').matchAll(/case '([a-z0-9]+)'|m\.o [!=]== '([a-z0-9]+)'/g)].map(q => q[1] ?? q[2])))];

/** คำสั่งที่ต้องอ้างถึงของในเป้: ของอะไร */
const HINT: Record<string, string[]> = { wput: ['bicycle', 'pushcart'], aset: ['alarmclk'], look: ['binocs'], nv: ['nvg'], drup: ['drone'], dlay: ['dynamite'], strum: ['guitar'] };
/** ต้องถือหรือสวมไว้ก่อนถึงจะสั่งได้ */
const WORN: Record<string, 'main' | 'head'> = { strum: 'main', nv: 'head' };

function riot(seed: number, sec: number, crowd: number): void {
  reseed(seed); const g = new Game('RIOT', 77), bots: { b: Bot; p: Pl; c: Conn; /** ยืนนิ่งรองานเสร็จถึงตอนไหน */ rest?: number }[] = [], enter = (name: string, prof: number, tok?: string): { b: Bot; p: Pl; c: Conn } => { let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot(name, prof, d => g.message(c, d)); g.connect(c); b.join({ opts: { diff: 1, infect: true, dayMin: 30, loot: 1, refill: 0 }, ...(tok ? { token: tok } : {}) }); return { b, p: [...g.pls.values()].find(q => q.name === name)!, c }; };
  const O = g.open.bind(g); g.open = (k: string): Item[] | null => { const had = g.conts.has(k), r = O(k); if (!had && r) r.length = 0; return r; };
  for (let i = 0; i < 7; i++) bots.push(enter('คน' + i, i % 5)); g.tick(); const [x, z] = open(g, bots[0].p, 8), put = (t: string, a: number, b: number): void => { g.addObj(OT(t), x + a, z + b, 0, 0); };
  for (const [t, a, b] of [['fridge', -3, -3], ['campfire', 0, 3], ['bed', 3, -3], ['crate', 4, 2], ['safe', -5, 1]] as const) if (OBJS.some(o => o.id === t)) put(t, a, b); for (let i = -6; i <= 6; i++) { g.setEdge(edgeKey(x + i, z - 6, false), i % 4 ? E.mesh : E.gate, i % 4 ? 0 : ES.locked, 60); g.setEdge(edgeKey(x + i, z + 7, false), i % 5 ? E.wall : E.door, i % 5 ? 0 : ES.locked, 60); }
  const car = [...g.vehs.values()].find(v => VEHS[v.k].id === 'pickup')!; car.x = x + 6; car.z = z - 1; const all = NEW.map(([, i]) => [i, i === 'bolt' ? 12 : i === 'dynamite' ? 3 : 1] as [string, number]);
  for (const [i, q] of bots.entries()) { q.p.x = x + (i % 4) - 1; q.p.z = z + Math.floor(i / 4); kit(g, q.p, ...all.filter(([, n], k) => n > 1 || (k + i) % 3 !== 1), ['battery', 4], ['shovel', 1], ['lighter', 1], ['wrench', 1], ['scrap', 3], ['bandage', 3], ['cleaver', 1]); g.to(q.p, { k: 'tp', x: q.p.x, z: q.p.z }); }
  g.zeds.list.length = 0; g.zeds.by.clear(); g.tick(); let base = census(g), nextZ = 0; const loose = new Set(LOOT.buried.t.map(r => r[0])), errs: string[] = [], E0 = console.error; console.error = (...a: unknown[]): void => { errs.push(a.map(String).join(' ')); };
  try {
    for (let n = 0; n < sec * 20; n++) {
      if (n % 80 === 0 && g.gear!.hunt.spots.length < 3) g.gear!.hunt.spots.push({ id: 900 + n / 80, x: Math.floor(x + R() * 6 - 3), z: Math.floor(z + R() * 6 - 3) });
      if (g.time > nextZ) { nextZ = g.time + 1.5; for (const q of [...g.zeds.list]) if (Math.hypot(q.x - x, q.z - z) > 18) g.zeds.drop(q); if (g.zeds.list.length < crowd) { const a = R() * 6.28; g.zeds.add(R() < .1 ? 1 : 0, x + Math.sin(a) * 7, z + Math.cos(a) * 7, { st: ZT.walk, hp: 90, sp: 2, cd: 0 }); } }
      for (const q of bots) {
        const { b, p } = q; if (p.dead) { if (R() < .1) b.cmd({ k: 'respawn', prof: 1 }); continue; } if (Math.hypot(p.x - x, p.z - z) > 22 && !p.veh && p.down <= 0) { p.x = x; p.z = z; p.budget = 5; g.to(p, { k: 'tp', x, z }); } if (R() < .02) p.prot = 0; if (R() < .02) { p.s.w = []; p.s.bl = p.s.hp = 100; } if (!crowd && !p.down && R() < .003) down(g, p, 'ลอง'); if (p.down <= 0 && (p.job ? g.time < (q.rest ?? 0) + 3 : g.time < (q.rest ?? 0))) continue;
        if (p.down > 0 && R() < .01) { p.down = 0; p.s.hp = 60; p.s.bl = 90; p.s.w = []; } if (R() < .7) b.step(.05, () => Math.max(.35, R())); if (R() > .25) continue; q.rest = g.time + .1 + R() * .5; const u = p.inv.length ? pick(p.inv).u : 0, near = [...g.w.objs.values()].filter(o => Math.abs(o.x - p.x) < 3 && Math.abs(o.z - p.z) < 3), me = g.actor(p), cars = [...g.vehs.values()].filter(v => g.vehDist(v, p.x, p.z) < 2), mine = (): number => p.inv.find(i => i.t === pick(NEW)[0])?.u ?? u, mate = (): number => (bots.find(o => o.p !== p && o.p.down > 0 && Math.hypot(o.p.x - p.x, o.p.z - p.z) < 2.4) ?? pick(bots)).p.id;
        switch (pick(R() < .6 ? [3, 4, 5, 8, 9, 17] : [0, 1, 2, 6, 6, 7, 7, 10, 11, 12, 13, 14, 15])) {
          case 0: case 1: b.cmd({ k: 'use', u }); break; case 2: b.cmd({ k: 'eq', s: pick(['main', 'head', 'body', 'bag']), u: R() < .8 ? u : 0 }); break;
          case 3: case 4: case 5: { const o = pick(WORDS), fit = p.inv.find(i => HINT[o]?.includes(def(i.t).id)), dig = o === 'digx' && g.gear!.hunt.spots.find(s => Math.hypot(s.x - p.x, s.z - p.z) < 2.4); if (fit && WORN[o] && R() < .7) b.cmd({ k: 'eq', s: WORN[o], u: fit.u }); b.send(JSON.stringify({ k: 'gear', o, id: R() < .6 ? (dig ? dig.id : fit?.u ?? mate()) : pick([mine(), mate(), near.length ? pick(near).id : 0, cars.length ? pick(cars).id : 0, -1, NaN]), x: p.x + (R() - .5) * 8, z: p.z + (R() - .5) * 8, a: R() * 7 - 3, h: R() * 9, t: pick([1, 5, 30, -4]), n: pick([0, 1, 2, 9, 1e9]), on: R() < .5, p: pick(bots).p.id, l: [1, 2, 3], s: 'x' })); break; }
          case 6: if (near.length) { const o = pick(near), L = objOps(g.s, me, o); if (L.length) b.cmd({ k: 'op', o: 'obj', id: o.id, op: pick(L).op }); } break;
          case 7: { const X = Math.floor(p.x), Z = Math.floor(p.z), e = pick([edgeKey(X, Z, false), edgeKey(X, Z, true), edgeKey(X, Z + 1, false), edgeKey(X + 1, Z, true)]), L = edgeOps(g.s, me, e); if (L.length) b.cmd({ k: 'op', o: 'edge', id: e, op: pick(L).op }); break; }
          case 8: case 9: case 15: { const L = cars; if (L.length) { const v = pick(L), F = vehOps(me, v, v.seats.indexOf(0)); if (F.length) b.cmd({ k: 'op', o: 'veh', id: v.id, op: pick(F).op }); } else if (p.veh) b.cmd({ k: 'leave' }); break; }
          case 10: { const L = [...g.corpses.values()].filter(c => Math.hypot(c.x - p.x, c.z - p.z) < 2); if (L.length) { const c = pick(L), F = corpseOps(g.s, me, c); if (F.length) b.cmd({ k: 'op', o: 'corpse', id: c.id, op: pick(F).op }); } break; }
          case 11: b.send(JSON.stringify({ k: pick(['atk', 'shoot', 'shove', 'reload', 'throw', 'dodge', 'pull', 'tug']), a: R() * 6.28, d: R() * 9, x: p.x + 2, z: p.z + 2, u, id: pick(bots).p.id })); break;
          case 12: if (g.items.size && R() < .7) { const L = [...g.items.values()].filter(i => Math.hypot(i.x - p.x, i.z - p.z) < 2.2); if (L.length) b.cmd({ k: 'grab', u: pick(L).u }); } else if (u) b.cmd(R() < .5 ? { k: 'drop', u } : { k: 'give', to: pick(bots).p.id, u }); break;
          case 13: { const c = p.cont ? g.conts.get(p.cont) : undefined; b.send(JSON.stringify(R() < .5 ? { k: 'put', u, n: 1 } : c?.length ? { k: 'take', u: pick(c).u } : { k: 'takeall' })); break; }
          case 17: { const t = pick(NEW)[1], i = p.inv.find(q => def(q.t).id === t); if (i) b.cmd({ k: 'use', u: i.u }); break; }
          case 14: if (R() < .5) b.send(JSON.stringify({ k: 'build', id: 'ptent', x: Math.floor(p.x) + 1, z: Math.floor(p.z), r: 0 })); else if (p.veh) b.cmd({ k: 'leave' }); else if (R() < .15) { const tok = b.tok, i = bots.indexOf(q); g.disconnect(q.c); g.tick(); bots[i] = enter(p.name, p.prof, tok); } break;
        }
      }
      g.tick(); if (errs.length) assert.fail(errs[0].slice(0, 600)); if (n % 20 === 19) { sane(g, `วินาที ${(n + 1) / 20}`); const c = census(g); for (const [i, k] of c) if (!loose.has(i)) assert.ok(k <= (base.get(i) ?? 0), `${i} งอกจาก ${base.get(i) ?? 0} เป็น ${k} วินาที ${(n + 1) / 20}`); base = c; }
    }
    const s = g.save(), h = new Game('RIOT', 1, s); assert.equal(h.seed, g.seed); for (let i = 0; i < 60; i++) h.tick(); sane(h, 'โหลดเซฟ'); const c = census(h), a = census(g); for (const [i, k] of a) if (!loose.has(i)) assert.ok((c.get(i) ?? 0) <= k, `โหลดแล้ว ${i} งอก`); if (errs.length) assert.fail(errs[0].slice(0, 600));
  } finally { console.error = E0; }
}
for (const [seed, crowd] of [[3, 0], [11, 0], [29, 9]]) test(`กดมั่วทุกปุ่มพร้อมกัน 7 คน ชุดที่ ${seed} ซอมบี้ ${crowd} ตัว: ไม่พัง ของไม่งอก เซฟแล้วโหลดได้`, () => riot(seed, 45, crowd));

test('ห้องที่เล่นอยู่ก่อนอัปเดต: เปิดแล้วเจอของใหม่ในตู้ที่ยังไม่มีใครค้น', () => {
  reseed(7); const S = (JSON.parse(readFileSync('test/old1024.json', 'utf8')) as { save: { seed: number } }).save, g = new Game('OLD', 1, JSON.stringify(S)); assert.equal(g.seed, S.seed); const got = new Set<string>(); let n = 0;
  for (const o of g.w.objs.values()) if (OBJS[o.t].cont && !g.conts.has('o' + o.id)) { n++; for (const i of g.open('o' + o.id) ?? []) if (i.t >= FIRST) got.add(def(i.t).id); } assert.ok(n > 500, `ตู้ที่ยังไม่ค้น ${n}`); const miss = SIXTEEN.filter(i => !got.has(i) && !['bicycle', 'guitar', 'tentkit', 'pushcart', 'zcloak', 'drone', 'nvg'].includes(i)); assert.deepEqual(miss, [], `เจอ ${[...got].join(' ')}`); void MAP; void idx; void count;
});
