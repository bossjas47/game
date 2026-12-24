/** ตัวช่วยของบททดสอบ: เปิดห้องคนเดียว เข้าห้อง หาที่โล่ง เดินเวลา ตั้งฐาน */
import assert from 'node:assert/strict';
import { FLAG } from '../src/server/base';
import { Game } from '../src/server/game';
import type { Conn, Pl } from '../src/server/types';
import { FL, MAP } from '../src/shared/const';
import { Bot } from './bots';

export function solo(prof = 0, seed = 77): { g: Game; p: Pl; b: Bot } { const g = new Game('BASE', seed), { b, p } = join(g, 'ผู้ทดลอง', prof); g.zeds.list.length = 0; g.zeds.by.clear(); return { g, p, b }; }
export function join(g: Game, name: string, prof = 0): { b: Bot; p: Pl } { let b: Bot; const c: Conn = { send: d => b.recv(d), close: () => { /* จำลอง */ } }; b = new Bot(name, prof, d => g.message(c, d)); g.connect(c); b.join({ opts: { diff: 1, infect: true, dayMin: 30, loot: 1 } }); g.tick(); return { b, p: [...g.pls.values()].find(q => q.name === name)! }; }
/** ที่โล่งกลางแจ้งกว้าง R ช่อง เก็บต้นไม้ ของ และรถที่จอดขวางออกให้ด้วย (จักรยานกับรถเข็นจอดสุ่มที่ใหม่ทุกครั้ง) */
export function open(g: Game, p: Pl, R = 5): [number, number] {
  const w = g.w; for (let r = 1; r < 110; r++) for (let k = 0; k < 48; k++) { const a = k / 48 * 6.283, x = Math.floor(p.x + Math.sin(a) * r), z = Math.floor(p.z + Math.cos(a) * r); let ok = x > 12 && z > 12 && x < MAP - 12 && z < MAP - 12; for (let j = -R; j <= R && ok; j++) for (let i = -R; i <= R; i++) { const q = (z + j) * MAP + x + i; if (w.bld[q] || w.kN[q] || w.kW[q] || w.floor[q] === FL.water || w.floor[q] === FL.paddy) { ok = false; break; } } if (!ok) continue; for (const o of [...w.objs.values()]) if (Math.abs(o.x - x) <= R + 2 && Math.abs(o.z - z) <= R + 2) g.delObj(o.id); for (const v of [...g.vehs.values()]) if (Math.abs(v.x - x) <= R + 3 && Math.abs(v.z - z) <= R + 3) { g.vehs.delete(v.id); g.all({ k: 'v-', id: v.id }); } p.x = x + .5; p.z = z + .5; return [x, z]; } throw new Error('หาที่โล่งไม่เจอ');
}
/** เดินเวลา ไม่ให้ซอมบี้อื่นมากวน */
export function secs(g: Game, s: number, keep = false): void { for (let i = 0; i < s * 20; i++) { if (!keep) { g.zeds.list.length = 0; g.zeds.by.clear(); } g.tick(); } }
export const kit = (g: Game, p: Pl, ...L: [string, number][]): void => { p.inv = L.map(([i, n]) => g.item(i, n)); p.dInv = true; };
export const heal = (p: Pl): void => { p.s.hp = p.s.bl = p.s.st = 100; p.s.hu = p.s.th = p.s.re = 90; p.s.w = []; p.s.pa = 0; p.infected = false; };
/** ตั้งฐานในบ้านจริงของเมือง: ธงกลางบ้าน คนอยู่ข้างใน */
export function fort(g: Game, ps: Pl[]): { x: number; z: number; bld: number } {
  const w = g.w, i0 = Math.floor(w.spawn.z) * MAP + Math.floor(w.spawn.x), bld = w.bld[i0] || 1, B = w.buildings[bld - 1]; let at: [number, number] | null = null; for (let z = B.z + 1; z < B.z + B.d - 1 && !at; z++) for (let x = B.x + 1; x < B.x + B.w - 1; x++) { const i = z * MAP + x; if (w.bld[i] === bld && !w.block[i] && !w.at[i]?.length) { at = [x, z]; break; } } assert.ok(at); const f = g.addObj(FLAG, at![0], at![1], 0, 0); g.base.find(); for (const p of ps) { p.x = f.x + .5; p.z = f.z + .5; p.prot = g.time + 1e9; } return { x: f.x + .5, z: f.z + .5, bld };
}
