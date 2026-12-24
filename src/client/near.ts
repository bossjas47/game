/** สิ่งรอบตัวที่ทำอะไรด้วยได้ เรียงจากน่าสนใจที่สุด */
import { angDiff, angTo, isSteel } from '../shared/const';
import { ACT2, isHeld } from '../shared/combat';
import { OBJS, VEHS } from '../shared/defs';
import { gangOps } from '../shared/gang';
import { shopTarget } from './ui/shop';
import { funTarget } from './ui/play';
import { count } from '../shared/inv';
import { def } from '../shared/items';
import type { VehS } from '../shared/net';
import { NPC0, PS, folkOps } from '../shared/story';
import { EDGE_N, beastOps, corpseOps, donorFor, edgeOps, objOps, powered, vehOps, waterOps, type Op } from '../shared/state';
import { edgeKey, idx, inMap } from '../shared/world';
import { BA } from '../shared/zombies';
import { tidy } from './home';
import { SHORE_N, herdBias, herdName, herdOps, shoreOf, shoreOps } from '../shared/farm';
import type { Sim } from './world';
import { boatOps, isBoat } from '../shared/boat';
import { gearTargets, mateOps } from './gear/targets';

export type TKind = 'obj' | 'edge' | 'veh' | 'water' | 'corpse' | 'beast' | 'item' | 'mate' | 'lamp' | 'npc' | 'gear';
export interface Target { kind: TKind; id: number; n: string; x: number; y: number; z: number; d: number; ops: Op[]; score: number }
export const vehDist = (v: { x: number; z: number; a: number }, k: number, x: number, z: number): number => { const d = VEHS[k], dx = x - v.x, dz = z - v.z, c = Math.cos(v.a), s = Math.sin(v.a), lx = Math.abs(dx * c - dz * s) - d.hw, lz = Math.abs(dx * s + dz * c) - d.hl; return Math.hypot(Math.max(0, lx), Math.max(0, lz)); };
const op = (o: string, n: string, ok = true, why = ''): Op => ({ op: o, n, t: 0, ok, why });
/** ของที่ใช้ทำแผลหรือรักษาเพื่อนได้ */
const CARE = ['bandage', 'rag', 'firstaid', 'fieldkit', 'betadine', 'suture', 'splint', 'saline'], CURE = ['ors', 'coldmed'];
/** ศพที่ค้นแล้วว่างเปล่า ไม่ต้องชวนให้ค้นอีก */
export const emptied = new Set<string>();

/** การรื้อทิ้ง ต้องกดเลือกเองจากรายการ ไม่ขึ้นเป็นปุ่มหลักถ้ายังมีอย่างอื่นให้ทำ */
const LAST = new Set(['dis', 'chop', 'undo', 'unmetal', 'unplank', 'mv', 'lift', 'gundo', 'snip', 'smear', 'bikeup', 'cartup', 'tentup']);
const pick = (ops: Op[]): Op => ops.find(o => o.ok && !LAST.has(o.op)) ?? ops.find(o => o.ok && o.op === 'unplank') ?? ops.find(o => !LAST.has(o.op)) ?? ops[0];

export function targets(s: Sim): Target[] {
  const out: Target[] = [], { w, x, z } = s, me = s.actor, me2 = { id: s.id, inv: s.inv }, add = (kind: TKind, id: number, n: string, tx: number, y: number, tz: number, d: number, ops: Op[], bias = 0): void => { if (!ops.length) return; const a = d < .35 ? 0 : Math.abs(angDiff(s.a, angTo(tx - x, tz - z))); out.push({ kind, id, n, x: tx, y, z: tz, d, ops, score: d + a * .38 + bias }); }; if (s.car) return out;
  if (s.up) { const o = w.objs.get(s.up); if (o) { const [cx, cz] = w.objCenter(o); add('obj', o.id, 'หอคอย', cx + Math.sin(s.a) * 1.1, 2.6, cz + Math.cos(s.a) * 1.1, 0, [op('downt', 'ลงจากหอคอย')]); } return out; }
  // คนในเรื่อง: คนที่รอให้ช่วยขึ้นก่อน คนที่เดินตามอยู่ขึ้นเมื่อหันไปหา จะได้ไม่บังปุ่มประตูระหว่างทาง
  for (const p of s.pls.values()) { const f = s.folk(p.id); if (!f || p.s.up || p.s.veh) continue; const d = Math.hypot(p.x - x, p.z - z), n = s.pubOf(p.id)!.name; if (d > 2.4 || !w.reach(x, z, p.x, p.z)) continue; if (p.s.fl & 16) { if (d < 1.9) add('mate', p.id, n, p.x, 1, p.z, d, [op('revive', `ช่วย${n}`), ...mateOps(s, p)], -4); continue; } const ops = folkOps(f, me2); add('npc', p.id, n, p.x, 1.35, p.z, d, ops, f.s === PS.call ? -3.2 : f.s === PS.stay ? -.2 : f.s === PS.follow ? (f.l === s.id ? 1 : .8) : ops[0].op === 'gift' && ops[0].ok ? -.4 : .45); }
  for (const p of s.pls.values()) if (p.id !== s.id && p.id < NPC0 && isHeld(p.act)) { const d = Math.hypot(p.x - x, p.z - z); if (d < 2.35 && w.reach(x, z, p.x, p.z)) add('mate', p.id, `ช่วย${s.pubs.get(p.id)?.name ?? 'เพื่อน'}`, p.x, 1.2, p.z, d, [op('pull', 'ดึงเพื่อนออก')], -6); }
  for (const p of s.pls.values()) { if (p.id === s.id || p.id >= NPC0 || p.s.fl & 128 || p.s.up) continue; const d = Math.hypot(p.x - x, p.z - z); if (d > 2 || !w.reach(x, z, p.x, p.z)) continue; const n = s.pubs.get(p.id)?.name ?? 'เพื่อน'; if (p.s.fl & 16) { if (d < 1.9) add('mate', p.id, n, p.x, 1, p.z, d, [op('revive', `ช่วย ${n}`), ...mateOps(s, p)], -4); } else if (d < 2 && ((p.s.hp < 82 || p.s.ail & 1) && CARE.some(i => count(s.inv, i) > 0))) add('mate', p.id, n, p.x, 1.3, p.z, d, [op('heal', `ทำแผลให้ ${n}`)], p.s.ail & 1 ? -.6 : -.2); else if (d < 2 && p.s.ail & 4 && CURE.some(i => count(s.inv, i) > 0)) add('mate', p.id, n, p.x, 1.3, p.z, d, [op('heal', `ป้อนยาให้ ${n}`)], .2); }
  // คนเฝ้าประตูค่ายโจร: แลกของ จ่ายค่าคุ้มครอง คุย
  const gm = s.gang.g ? s.pls.get(s.gang.g) : undefined; if (gm) { const d = Math.hypot(gm.x - x, gm.z - z); if (d < 2.5 && w.reach(x, z, gm.x, gm.z)) add('npc', gm.id, s.pubOf(gm.id)?.name ?? '', gm.x, 1.35, gm.z, d, gangOps(s.gang, s.seed, s.day, s.inv), -2.6); }
  for (const i of s.items.values()) { const d = Math.hypot(i.x - x, i.z - z); if (d < 1.85 && w.reach(x, z, i.x, i.z)) add('item', i.u, def(i.t).n + (i.n > 1 ? ` ×${i.n}` : ''), i.x, .25, i.z, d, [op('grab', 'หยิบ' + def(i.t).n)], -.35); }
  w.near(x, z, 3, o => { const d = w.objDist(o, x, z); if (d > 1.65 || !w.reachObj(o, x, z)) return; const D = OBJS[o.t], ops = objOps(s, me, o); if (!ops.length) return; const [cx, cz] = w.objCenter(o), key = 'o' + o.id, main = ops.find(q => !LAST.has(q.op)); add('obj', o.id, D.n, cx, Math.min(1.7, D.h + .25), cz, d, ops, D.id === 'note' ? -1.6 : D.id === 'nest' ? -1.4 : D.id === 'stash' && !emptied.has(key) ? -1.2 : main ? (emptied.has(key) ? .8 : D.cont ? 0 : .12) : 2.4); });
  const tx = Math.floor(x), tz = Math.floor(z); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { if (!inMap(tx + i, tz + j)) continue; for (const west of [false, true]) { const e = edgeKey(tx + i, tz + j, west), k = w.getK(e); if (!k || k === 1) continue; const [mx, mz] = w.edgeMid(e), d = Math.hypot(mx - x, mz - z); if (d > 1.7 || !w.reachEdge(e, x, z)) continue; const ops = edgeOps(s, me, e); if (!ops.length) continue;
    // ซ่อมขึ้นเป็นปุ่มแรกเมื่อกำลังโดนบุกหรือใกล้พัง ไม่อย่างนั้นปุ่มแรกคือเปิดประตูตามเดิม
    if (ops[0].op === 'mend' && !s.siege.w && (s.eh.get(e) ?? 100) > 60) ops.push(ops.shift()!); const o = pick(ops), c = o.op; add('edge', e, isSteel(k, w.getS(e)) ? 'ประตูเหล็ก' : EDGE_N[k] ?? '', mx, 1.35, mz, Math.max(0, d - .5), ops, LAST.has(c) && c !== 'unplank' ? 2.3 : c === 'mend' ? .05 : c === 'metal' || c === 'rehang' || c === 'plank' || c === 'climb' ? .55 : c === 'close' || c === 'unplank' ? .3 : .05); } }
  for (const v of s.vehs.values()) { const d = vehDist(v, v.d.k, x, z); if (d > 1.6 || !w.reach(x, z, v.x, v.z)) continue; const free = v.d.seats.indexOf(0), dn = v.d.bat < 25 && donorFor({ id: v.id, k: v.d.k, x: v.x, z: v.z }, [...s.vehs.values()].map(r => ({ id: r.id, k: r.d.k, x: r.x, z: r.z, bat: r.d.hp > 0 ? r.d.bat : 0 }))); const ops = vehOps(me, v.d as VehS, free, !!dn); add('veh', v.id, VEHS[v.d.k].n, v.x, VEHS[v.d.k].box ? 1 : 1.7, v.z, d, s.kit.owns(v.id) ? ops.filter(o => o.op === 'cont') : ops, .1); }
  for (const v of s.vehs.values()) if (isBoat(v.d.k)) { const d = vehDist(v, v.d.k, x, z); if (d <= 1.6 && w.reach(x, z, v.x, v.z)) add('veh', v.id, VEHS[v.d.k].n, v.x, .8, v.z, d, boatOps(s, me, v.d, v.x, v.z), 0); }
  if (s.me.dg) { let c = [x, z, 0], q = 9; for (const r of s.corpses.values()) { const d = Math.hypot(r.c.x - x, r.c.z - z); if (d < q) { q = d; c = [r.c.x, r.c.z, r.c.id]; } } add('corpse', c[2], 'ศพที่ลากอยู่', c[0], .5, c[1], .1, [op('dropc', 'วางศพลง')], -6); }
  else for (const r of s.corpses.values()) { const d = Math.hypot(r.c.x - x, r.c.z - z), em = emptied.has('c' + r.c.id); if (d >= 1.85 || !w.reach(x, z, r.c.x, r.c.z)) continue; const ops = corpseOps(s, me, r.c); add('corpse', r.c.id, r.c.p ? 'ศพ ' + r.c.p.name : 'ศพ', r.c.x, .5, r.c.z, d, em ? ops.slice(1) : ops, em ? 1.6 : .1); }
  for (const b of s.beasts.values()) { if (b.s.st === BA.die) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < 2.05 && w.reach(x, z, b.x, b.z)) { const ops = herdOps(me, b.s.k, b.s.v) ?? beastOps(me, b.s.k, b.s.own, s.id, b.s.st === BA.sit || b.s.st === BA.sleep); if (ops.length) add('beast', b.id, herdName(b.s.k, b.s.v), b.x, .9, b.z, d, ops, herdBias(b.s.k, b.s.v)); } }
  const sh = shoreOf(w, x, z); if (sh) add('water', 0, SHORE_N[sh], x + Math.sin(s.a) * .8, .1, z + Math.cos(s.a) * .8, .4, shoreOps(me, sh, waterOps(me)), sh === 'paddy' ? 1.7 : 1.2);
  const rm = inMap(tx, tz) ? w.room[idx(tx, tz)] : 0; if (rm) { const i = w.lamps.findIndex(l => l.kind === 'room' && l.room === rm); if (i >= 0) { const l = w.lamps[i], p = powered(s, x, z); add('lamp', i, 'ไฟห้อง', l.x, 2.2, l.z, 1, [op('lamp', s.lit.has(i) ? 'ปิดไฟห้อง' : 'เปิดไฟห้อง', p, 'ไฟดับอยู่')], 2); } }
  gearTargets(s, out);
  shopTarget(s, out);
  funTarget(s, out);
  tidy(s, out);
  return out.sort((a, b) => a.score - b.score);
}
/** สั่งเซิร์ฟเวอร์ให้ทำ */
export function perform(s: Sim, t: Target, o: string): void {
  if (o === 'pull') { if (s.now < s.cool) return; s.cmd({ k: 'pull', id: t.id }); s.cool = s.now + .7; s.play(ACT2.pull, .65); return; }
  switch (t.kind) { case 'item': s.cmd({ k: 'grab', u: t.id }); break; case 'mate': s.cmd(o === 'revive' ? { k: 'revive', id: t.id } : o === 'heal' ? { k: 'heal', to: t.id } : { k: 'gear', o, id: t.id }); break; case 'gear': s.cmd({ k: 'gear', o, id: t.id }); break; case 'lamp': s.cmd({ k: 'lamp' }); break; default: s.cmd({ k: 'op', o: t.kind, id: t.id, op: o }); }
}
/** ปุ่มหลักของเป้าหมาย: อย่างแรกที่ทำได้และไม่ใช่การรื้อทิ้ง */
export const primary = (t: Target): Op => pick(t.ops);
/** ปุ่มรองที่ควรเห็นคู่กับปุ่มหลักโดยไม่ต้องกดดูเพิ่ม */
const PAIR = new Set(['mend', 'ofix', 'open', 'close', 'unplank', 'rehang', 'spotr', 'gfuel', 'carry', 'snip', 'smear', 'bikeup', 'cartup', 'tentup', 'push']);
export const second = (t: Target): Op | undefined => { const m = primary(t); return t.kind === 'edge' || t.kind === 'obj' || t.kind === 'mate' || t.kind === 'corpse' || t.kind === 'veh' ? t.ops.find(o => o.ok && o !== m && PAIR.has(o.op)) : undefined; };
