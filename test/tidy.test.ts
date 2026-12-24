/** ประตูหลังบ้านที่เคยโดนเตาหรือตู้ขวาง และบ้านเริ่มต้นที่ประตูล็อก */
import { reseed } from './seed';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLAG } from '../src/server/base';
import { Game } from '../src/server/game';
import { BASE_R, E, ES, MAP, isSteel } from '../src/shared/const';
import { OBJS, footprint } from '../src/shared/defs';
import { idx, type Building, type Obj, type World } from '../src/shared/world';
import { join, solo } from './kit';

/** เปิดประตูบานเดี่ยวทุกบานแล้วเดินเข้าไปจริง คืนประตูที่เข้าได้ไม่ถึง 4 ช่อง */
function stuck(g: Game, only?: (b: Building) => boolean): string[] {
  const w: World = g.w, out: string[] = [], D: [Building, number, number][] = [];
  for (const b of w.buildings) { if (only && !only(b)) continue; for (let z = b.z; z <= b.z + b.d; z++) for (let x = b.x; x <= b.x + b.w; x++) for (const s of [0, 1]) { const a = idx(x, z), e = a * 2 + s, k = w.getK(e), c = s ? a - 1 : a - MAP; if (k !== E.door || isSteel(k, w.getS(e)) || (w.bld[a] === b.i) === (w.bld[c] === b.i)) continue; w.setEdge(e, k, w.getS(e) | ES.open); D.push(w.bld[a] === b.i ? [b, a, c] : [b, c, a]); } }
  for (const [b, inn, from] of D) {
    const key = (x: number, z: number): number => z * MAP * 4 + x, S: [number, number] = [(from % MAP) * 4 + 2, Math.floor(from / MAP) * 4 + 2], seen = new Set([key(...S)]), Q = [S], cells = new Set<number>();
    for (let h = 0; h < Q.length && cells.size < 4; h++) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const [a, c] = Q[h], nx = (a + i) / 4, nz = (c + j) / 4, q = idx(Math.floor(nx), Math.floor(nz)), n = key(a + i, c + j); if (seen.has(n) || (q !== from && w.bld[q] !== b.i)) continue; const [mx, mz] = w.move(a / 4, c / 4, i / 4, j / 4, .27); if (Math.hypot(mx - nx, mz - nz) > .06) continue; seen.add(n); Q.push([a + i, c + j]); if (q !== from) cells.add(q); }
    if (cells.size < 4) out.push(`${b.kind} ${inn % MAP},${Math.floor(inn / MAP)}`);
  }
  return out;
}
const moved = (g: Game): number[] => [...g.added.values()].filter(o => o.id < 100000).map(o => o.id).sort((a, b) => a - b);

test('เปิดประตูหลังบ้านแล้วเดินเข้าได้ทุกหลัง ห้องใหม่และห้องเก่า', () => {
  for (const seed of [77, 5, 11]) { reseed(seed); const g = new Game('TIDY', seed); assert.ok(g.tidied > 90, `เลื่อนแค่ ${g.tidied} ชิ้น`); assert.equal(moved(g).length, g.tidied); assert.deepEqual(stuck(g), []); /* ไม่ทับจดหมาย ไม่ทับคน ไม่ซ้อนกับของแข็งชิ้นอื่น */ const men = new Set(g.folk.men.map(f => idx(Math.floor(f.p.x), Math.floor(f.p.z)))); for (const i of moved(g)) { const o = g.w.objs.get(i)!, [a, d] = footprint(OBJS[o.t], o.r); for (let z = o.z; z < o.z + d; z++) for (let x = o.x; x < o.x + a; x++) { assert.ok(!men.has(idx(x, z))); assert.ok(!g.w.at[idx(x, z)]!.some(q => q !== i && (q >= 100000 || OBJS[g.w.objs.get(q)!.t].solid)), `${OBJS[o.t].id} ซ้อนที่ ${x},${z}`); } } }
});

test('เลื่อนของครั้งเดียวต่อห้อง: ห้องที่เปิดไว้ก่อนได้ด้วย แต่บ้านที่ผู้เล่นใช้หรือแตะของไปแล้วไม่โดนยุ่ง', () => {
  reseed(9); const { g, p } = solo(), w = g.w; const old = (): Record<string, unknown> => { const d = JSON.parse(g.save()) as Record<string, unknown>; const base = new Set(moved(g)); d.added = (d.added as { id: number }[]).filter(o => !base.has(o.id)); d.gone = (d.gone as number[]).filter(i => !base.has(i)); delete d.tidy; return d; };
  const H = w.buildings.filter(b => b.kind === 'house2' && moved(g).some(i => { const o = w.objs.get(i)!; return w.bld[idx(o.x, o.z)] === b.i; })); assert.ok(H.length > 8); const inB = (q: Game, b: Building): number => moved(q).filter(i => { const o = q.w.objs.get(i)!; return q.w.bld[idx(o.x, o.z)] === b.i; }).length, far = H.filter(b => H.every(c => c === b || Math.hypot(c.x - b.x, c.z - b.z) > 44)), spare = H.filter(b => !far.slice(0, 2).includes(b)); assert.ok(far.length > 1);
  /* หลังแรกมีธงฐาน หลังที่สองผู้เล่นปูที่นอนไว้ หลังที่สามผู้เล่นตั้งลังไว้ */ const d = old(), [A, B] = far, C = spare[0], free = (b: Building): [number, number] => { for (let z = b.z + 1; z < b.z + b.d - 1; z++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) if (w.bld[idx(x, z)] === b.i && !w.at[idx(x, z)]?.length) return [x, z]; throw new Error('บ้านเต็ม'); }, box = (t: number, b: Building, id: number): void => { const [x, z] = free(b); (d.added as unknown[]).push({ id, t, x, z, r: 0, v: 0 }); };
  box(FLAG, A, 190001); box(OBJS.findIndex(o => o.id === 'crate'), C, 190002); { const [x, z] = free(B); (d.pls as { name: string; home: number[] | null }[]).find(q => q.name === p.name)!.home = [x + .5, z + .5]; } d.nid = 190010;
  const g2 = new Game('TIDY', 1, JSON.stringify(d)); assert.ok(g2.tidied > 60, `ห้องเก่าเลื่อน ${g2.tidied}`); for (const [b, n] of [[A, 'บ้านที่มีธงฐาน'], [B, 'บ้านที่ปูที่นอน'], [C, 'บ้านที่ตั้งลังไว้']] as [Building, string][]) assert.equal(inB(g2, b), 0, n); const at = w.bld[idx(Math.floor(p.x), Math.floor(p.z))], L = stuck(g2, b => b.i !== at && ![A, B, C].some(q => q.i === b.i) && /^(house|farm|rowhome)/.test(b.kind) && Math.hypot(b.x - A.x, b.z - A.z) > 44); assert.deepEqual(L, []);
  /* โหลดซ้ำไม่เลื่อนอีก และผู้เล่นย้ายกลับไปปิดประตูเองได้ */ const s2 = g2.save(), g3 = new Game('TIDY', 1, s2); assert.equal(g3.tidied, g2.tidied); { const a = JSON.parse(s2) as Record<string, unknown>, b = JSON.parse(g3.save()) as Record<string, unknown>; for (const k of ['turf', 'haul', 'story', 'folk', 'questAt', 'conts', 'edges', 'tidy']) assert.deepEqual(b[k], a[k], k); const o = JSON.parse(g.save()) as Record<string, unknown>; for (const k of ['turf', 'haul', 'story', 'questAt']) assert.deepEqual(a[k], o[k], `${k} ต้องเหมือนก่อนเลื่อนของ`); } assert.deepEqual(moved(g3), moved(g2)); for (const i of moved(g2)) assert.deepEqual([g3.w.objs.get(i)!.x, g3.w.objs.get(i)!.z], [g2.w.objs.get(i)!.x, g2.w.objs.get(i)!.z]);
  const o = g3.w.objs.get(moved(g3)[0])!, was = [o.x + 1, o.z]; g3.home.shift(o, was[0], was[1], o.r); const g4 = new Game('TIDY', 1, g3.save()); assert.deepEqual([g4.w.objs.get(o.id)!.x, g4.w.objs.get(o.id)!.z], was);
});

test('บ้านเริ่มต้นของห้องใหม่ประตูไม่ล็อก เครื่องผู้เล่นเห็นตรงกัน', () => {
  let had = 0; for (let k = 0; k < 14; k++) { const g = new Game('TIDY', k * 7919 + 13), w = g.w, b = w.buildings[w.spawn.b - 1]; for (let z = b.z; z <= b.z + b.d; z++) for (let x = b.x; x <= b.x + b.w; x++) for (const s of [0, 1]) { const e = idx(x, z) * 2 + s; if (w.getK(e) !== E.door) continue; assert.ok(!(w.getS(e) & ES.locked), `เมือง ${k * 7919 + 13} ประตูล็อก`); if (g.edges.has(e)) had++; } }
  assert.ok(had > 0, 'ไม่มีเมืองไหนเคยล็อกเลย บททดสอบนี้ไม่ได้พิสูจน์อะไร'); const g = new Game('TIDY', 102960), { b } = join(g, 'ก'); assert.ok(g.edges.size > 0); for (const [e, [k, s]] of g.edges) assert.deepEqual([b.w.getK(e), b.w.getS(e)], [k, s]); for (const i of moved(g)) { const o = g.w.objs.get(i)!, c = b.w.objs.get(i)!; assert.deepEqual([c.x, c.z, c.r, c.t], [o.x, o.z, o.r, o.t]); }
});

test('ห้องเก่าทั้งสามรุ่น: ต่างจากเดิมเฉพาะของที่เลื่อนให้พ้นประตู บ้านที่คนใช้อยู่และฐานไม่โดนแตะ', () => {
  for (const f of ['old256', 'old512', 'old1024']) {
    const s = JSON.stringify((JSON.parse(readFileSync(`test/${f}.json`, 'utf8')) as { save: object }).save), load = (q: string): Game => { reseed(31); return new Game('OLD', 1, q); }, a = load(s.replace(/\}$/, ',"tidy":0}')), b = load(s), M = new Set(moved(b).filter(i => !a.added.has(i))); assert.equal(a.tidied, 0); assert.ok(b.tidied > 60, `${f} เลื่อน ${b.tidied}`); assert.equal(M.size, b.tidied);
    const A = JSON.parse(a.save()) as Record<string, unknown>, B = JSON.parse(b.save()) as Record<string, unknown>, stay = (d: Record<string, unknown>): Obj[] => (d.added as Obj[]).filter(o => !M.has(o.id)); for (const k of Object.keys(A)) if (!['added', 'gone', 'tidy', 'zeds', 'beasts'].includes(k)) assert.deepEqual(B[k], A[k], `${f} ${k}`); assert.deepEqual(stay(B), stay(A)); assert.deepEqual((B.gone as number[]).filter(i => !M.has(i)), A.gone);
    /* คน สัตว์ และซอมบี้อยู่ครบ ขยับเฉพาะตัวที่ยืนตรงที่ของเลื่อนไป */ for (const k of ['zeds', 'beasts'] as const) { const p = a[k].list, q = b[k].list; assert.equal(q.length, p.length); assert.ok(q.filter((z, i) => z.x !== p[i].x || z.z !== p[i].z).length < 12); }
    const used = new Set<number>(); for (const p of b.pls.values()) { used.add(b.w.bld[idx(Math.floor(p.x), Math.floor(p.z))]); if (p.home) used.add(b.w.bld[idx(Math.floor(p.home[0]), Math.floor(p.home[1]))]); } const at = b.base.at();
    for (const i of M) { const o = b.w.objs.get(i)!, was = a.w.objs.get(i)!, h = b.w.bld[idx(o.x, o.z)]; assert.equal(o.t, was.t); assert.equal(h, a.w.bld[idx(was.x, was.z)], 'ต้องอยู่ในอาคารเดิม'); assert.ok(!used.has(h)); assert.ok(Math.abs(o.x - was.x) + Math.abs(o.z - was.z) <= 4); if (at) assert.ok(Math.hypot(o.x - at[0], o.z - at[1]) > BASE_R); assert.deepEqual(b.conts.get('o' + i), a.conts.get('o' + i)); }
  }
});
