/** แรงระเบิดหนึ่งครั้งในเกม: อะไรพัง ใครโดน และอะไรลามต่อ */
import { E, ES, FL, MAP, clamp, isWin, metalOf, planksOf } from '../../shared/const';
import { OBJS, OT } from '../../shared/defs';
import { BLAST_R, BLOWN, CUT } from '../../shared/gear/blast';
import { DIGITS, SAFE, dialed } from '../../shared/haul';
import { tough } from '../../shared/home';
import { T, def } from '../../shared/items';
import { edgeOpaque, edgeSolid, idx, inMap, type Obj } from '../../shared/world';
import { isGhost } from '../../shared/zombies';
import { FLAG } from '../base';
import type { Game } from '../game';
import { B } from '../thug';
import { REST } from '../turf';
import type { Pl } from '../types';

/** ระยะที่ประตู รั้ว ผนังไม้ และของพัง กับระยะที่กำแพงปูนทะลุ (เมตร) */
const BREAK = 2.2, PUNCH = 1.5, GLASS = 4.5, CHAIN = 3;
const WHY = 'แรงระเบิด', TNT = OT('tnt');
/** ของที่ไม่แตะ: จัดการที่อื่น เป็นของสำคัญ หรือไม่ควรทำลาย */
const KEEP = new Set(['nest', 'gpost', 'gblk', 'ggrid', 'note', 'stash', 'radio', 'altar', 'spirit']);
/** แรงที่คนได้รับตามระยะ: ติดตัวล้มแน่ 3 เมตรราว 65 พ้น 5 เมตรไม่เจ็บ */
export const harm = (d: number): number => (d >= BLAST_R ? 0 : 140 * Math.min(1, 1 - (d - 1) / 4.6) ** 1.35);
/** แรงที่ซอมบี้ได้รับ: ในสามเมตรตายเกือบหมด ไกลกว่านั้นล้ม */
export const shock = (d: number): number => (d >= 5.6 ? 0 : 260 * (1 - d / 5.6) ** 1.1);

const spanOf = (e: number, x: number, z: number): { d: number; px: number; pz: number } => { const i = e >> 1, a = i % MAP, b = (i / MAP) | 0, west = e & 1, px = west ? a : clamp(x, a + .08, a + .92), pz = west ? clamp(z, b + .08, b + .92) : b; return { d: Math.hypot(px - x, pz - z), px: west ? a + (x < a ? -.05 : .05) : px, pz: west ? pz : b + (z < b ? -.05 : .05) }; };
/** ขอบทั้งหมดที่แรงระเบิดไปถึงโดยไม่มีอะไรบัง เรียงจากใกล้ไปไกล */
function edges(g: Game, x: number, z: number, r: number): { e: number; k: number; d: number }[] {
  const { w } = g, out: { e: number; k: number; d: number }[] = [], n = Math.ceil(r), X = Math.floor(x), Z = Math.floor(z);
  for (let b = Z - n; b <= Z + n + 1; b++) for (let a = X - n; a <= X + n + 1; a++) if (inMap(a, b)) for (let west = 0; west < 2; west++) { const e = idx(a, b) * 2 + west, k = w.getK(e); if (!k || k === E.opening || k === E.rail) continue; const s = spanOf(e, x, z); if (s.d <= r && w.ray(x, z, s.px, s.pz, edgeSolid) < 0) out.push({ e, k, d: s.d }); }
  return out.sort((p, q) => p.d - q.d);
}
/** กำแพงที่ทะลุได้: ไม่ใช่แนวขอบแผนที่ และอีกฝั่งไม่ใช่น้ำ */
const punchable = (g: Game, e: number): boolean => { const i = e >> 1; return [i, e & 1 ? i - 1 : i - MAP].every(c => { const a = c % MAP, b = (c / MAP) | 0; return a > 3 && b > 3 && a < MAP - 4 && b < MAP - 4 && g.w.floor[c] !== FL.water; }); };
/** ผนังห้องล็อกแตก ตัวข้างในออกมาเหมือนตอนเปิดประตู (ยืมเงื่อนไขเดิมโดยถือว่าประตูเปิดอยู่ครู่เดียว ไม่มีใครเห็น) */
function vault(g: Game, e: number): void {
  const { w } = g, i = e >> 1, j = e & 1 ? i - 1 : i - MAP; for (const v of g.haul?.vaults ?? []) if (!v.on && (v.cells.includes(i) || v.cells.includes(j))) { const k = w.getK(v.e), s = w.getS(v.e); w.setEdge(v.e, E.opening, 0); g.haul?.edge(v.e); w.setEdge(v.e, k, s); }
}

/** id = แท่งที่ระเบิด คืนตำแหน่งแท่งระเบิดอื่นที่ต้องระเบิดตาม [x, z] */
export function wave(g: Game, x: number, z: number, by: Pl | null, id: number): [number, number][] {
  const { w } = g, pl = by?.id ?? 0, near = <T extends { x: number; z: number }>(l: Iterable<T>, r: number): { q: T; d: number; ok: boolean }[] => { const out: { q: T; d: number; ok: boolean }[] = []; for (const q of l) { const d = Math.hypot(q.x - x, q.z - z); if (d < r) out.push({ q, d, ok: w.ray(x, z, q.x, q.z, edgeOpaque) < 0 }); } return out; };
  // จดไว้ก่อนว่าใครมีกำแพงบัง แล้วค่อยพังของ: กำแพงที่ทะลุกันแรงได้เกินครึ่ง ถ้ายังอยู่ก็กันได้หมด
  const zs = near(g.zeds.list, 7.5), ps = near(g.live, BLAST_R), fs = near(g.folk.around.map(f => f.p), BLAST_R), ms = near(g.gang.men.map(b => ({ b, x: b.p.x, z: b.p.z })), BLAST_R), bs = near(g.beasts.list, BLAST_R), pass = (o: { q: { x: number; z: number }; ok: boolean }): number => (o.ok ? 1 : w.ray(x, z, o.q.x, o.q.z, edgeOpaque) < 0 ? .4 : 0);

  // ───── กำแพง ประตู รั้ว ─────
  const E0 = edges(g, x, z, GLASS), holes: number[] = [], shut = (g.haul?.vaults ?? []).filter(v => !v.on); let glass = 0; const put = (e: number, k: number, s: number): void => { g.setEdge(e, k, s, pl); g.wear(e); };
  for (const { e, k, d } of E0) {
    const s = w.getS(e); if (isWin(k) || k === E.glass) { if (s & ES.broken && !planksOf(s) && !metalOf(s)) continue; if (d > BREAK && (planksOf(s) || metalOf(s))) continue; put(e, k, ES.broken); if (!glass++) g.fx('glass', ...w.edgeMid(e)); continue; }
    if (d > BREAK || k === E.wall || k === E.blockwall) continue; const [mx, mz] = w.edgeMid(e); if (k === E.mesh) put(e, E.opening, CUT); else if (k === E.door || k === E.gate || k === E.shutter) { put(e, k, ES.open | ES.broken); holes.push(mx, mz); } else put(e, E.none, 0);
  }
  const hard = (e: number): boolean => { const k = w.getK(e); return (k === E.wall || k === E.blockwall) && punchable(g, e); }, first = E0.find(q => q.d <= PUNCH && hard(q.e)); if (first) {
    const step = first.e & 1 ? MAP * 2 : 2, next = E0.find(q => (q.e === first.e - step || q.e === first.e + step) && q.d <= PUNCH && hard(q.e)); for (const q of [first, next]) if (q) { put(q.e, E.opening, BLOWN); g.home?.lost(q.e); vault(g, q.e); holes.push(...w.edgeMid(q.e)); }
  }
  if (by) for (const v of shut) if (v.on) g.book.add(by, 'vault');

  // ───── ของ ─────
  const objs: [Obj, number][] = []; w.near(x, z, CHAIN + .5, o => { const d = w.objDist(o, x, z); if (d <= CHAIN && w.reachObj(o, x, z)) objs.push([o, d]); }); const more: [number, number][] = [];
  for (const [o, d] of objs) {
    if (!w.objs.has(o.id)) continue; const D = OBJS[o.t], key = 'o' + o.id, [cx, cz] = w.objCenter(o);
    if (o.t === SAFE) { if (d <= BREAK && dialed(g.s, o.id) < DIGITS) { g.setOs(o.id, { ...g.s.os.get(o.id), lock: DIGITS }); if (by) g.book.add(by, 'safe'); g.fx('safe', cx, cz, { r: 20 }); } continue; }
    if (KEEP.has(D.id) || g.questAt.has(o.id) || ((o.t === FLAG || o.t === REST) && !g.opt.pvp)) continue;
    if (o.t === TNT) { const c = g.open(key), l = c ? c.filter(i => i.t === T('dynamite')) : [], n = l.reduce((s, i) => s + i.n, 0); if (c) for (const i of l) c.splice(c.indexOf(i), 1); g.delObj(o.id, true); for (let i = 0; i < Math.min(5, n); i++) more.push([cx, cz]); continue; }
    const hp = tough(o.t), dmg = 620 * (1 - d / 3.2); if (!hp || d > BREAK) continue; if (D.cont && dmg >= (g.s.os.get(o.id)?.hp ?? hp)) g.open(key); g.objHp(o, dmg);
  }
  g.turf.burst(by, x, z, BREAK); if (by) g.shop.flame(by, x, z);

  // ───── ซอมบี้ คน สัตว์ รถ ─────
  for (const o of zs) {
    const { q, d } = o, k = pass(o), dx = (q.x - x) / (d || 1), dz = (q.z - z) / (d || 1); if (!k || isGhost(q.kind) || !g.zeds.by.has(q.id)) continue; const dmg = shock(d) * k;
    if (dmg >= q.hp) { [q.x, q.z] = w.move(q.x, q.z, dx * Math.max(0, 1.7 - d * .3), dz * Math.max(0, 1.7 - d * .3), .25); g.zeds.damage(q, dmg, by, { how: 'blast' }); continue; }
    if (!g.zeds.damage(q, Math.max(1, dmg), null, { kd: d < 5.5 ? .97 : .4 })) { const v = 6 * k * (1 - d / 8); q.vx = dx * v; q.vz = dz * v; }
  }
  for (const o of ps) { if (!g.opt.pvp && o.q !== by) continue; const dmg = harm(o.d) * pass(o) * (o.q.veh ? .45 : o.q.up ? .4 : 1); if (dmg > 2) g.hurt(o.q, dmg, 'veh', WHY, x, z); }
  if (g.opt.pvp) for (const o of fs) { const dmg = harm(o.d) * pass(o); if (dmg > 2) g.folk.hurt(o.q, dmg, WHY, x, z); }
  for (const o of ms) { const dmg = harm(o.d) * pass(o), { b } = o.q; if (dmg <= 2) continue; if (by && b.st !== B.give) { b.mad = by.id; g.gang.provoked(b, by); } g.gang.hurt(b.p, dmg / .7, WHY, x, z); }
  for (const o of bs) if (g.opt.pvp || !o.q.own) { const dmg = harm(o.d) * pass(o); if (dmg > 2) g.beasts.hurt(o.q, dmg, by); }
  for (const v of [...g.vehs.values()]) { const d = g.vehDist(v, x, z); if (d < 4.5 && w.ray(x, z, v.x, v.z, edgeOpaque) < 0) g.hurtVeh(v, 380 * (1 - d / 4.8)); }

  // ───── เสียงและภาพ แล้วลามไปแท่งอื่น ─────
  g.fx('dyn', x, z, { i: id, r: 200, ...(holes.length ? { l: holes.slice(0, 8).map(v => +v.toFixed(1)) } : {}) }); g.noise(x, z, 100, 14); for (const p of g.live) if (p.sleep && Math.hypot(p.x - x, p.z - z) < 70) g.wake(p); g.dirty = true;
  for (const [u, i] of [...g.items]) if (def(i.t).throws === 'blast' && Math.hypot(i.x - x, i.z - z) < CHAIN && w.ray(x, z, i.x, i.z, edgeOpaque) < 0) { g.items.delete(u); g.all({ k: 'gi-', u }); for (let n = 0; n < Math.min(5, i.n); n++) more.push([i.x, i.z]); }
  return more;
}
