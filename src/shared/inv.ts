/** ฟังก์ชันจัดการช่องเก็บของที่ใช้ทั้งเซิร์ฟเวอร์และหน้าจอ */
import { can, mul, type Able } from './perks';
import { pace, noRun } from './body';
import { SPEED } from './const';
import { T, def, hasTool, itemWeight, maxC, type Item } from './items';
import type { Eq, MeS } from './net';
import type { Prof, Recipe } from './recipes';

/** จำนวนที่มี (ของที่นับเป็นครั้ง เช่น เทป น้ำปลา จะนับจำนวนครั้ง) */
export function count(inv: readonly Item[], id: string): number {
  const t = T(id), u = def(t).uses; let n = 0;
  for (const i of inv) if (i.t === t) n += u ? (i.c ?? 0) : i.n;
  return n;
}
/** หักของออก คืน false ถ้าไม่พอ (ไม่หักอะไรเลย) */
export function take(inv: Item[], id: string, n: number): boolean {
  if (count(inv, id) < n) return false;
  const t = T(id), u = def(t).uses;
  for (let k = inv.length - 1; k >= 0 && n > 0; k--) {
    const i = inv[k]; if (i.t !== t) continue;
    if (u) { const d = Math.min(n, i.c ?? 0); i.c = (i.c ?? 0) - d; n -= d; if (i.c <= 0 && !KEEP.has(id)) inv.splice(k, 1); }
    else { const d = Math.min(n, i.n); i.n -= d; n -= d; if (i.n <= 0) inv.splice(k, 1); }
  }
  return true;
}
/** ภาชนะที่ใช้หมดแล้วยังอยู่ */
export const KEEP = new Set(['water', 'gascan', 'lighter', 'flashlight', 'pakaoma', 'walkie', 'drone', 'nvg', 'zcloak', 'exting']);
export const needsMet = (inv: readonly Item[], need: readonly [string, number][]): boolean => need.every(n => count(inv, n[0]) >= n[1]);
/** ใส่ของ ซ้อนกับกองเดิมถ้าได้ */
export function put(inv: Item[], it: Item): void {
  const d = def(it.t);
  if (d.st) for (const i of inv) {
    if (i.t !== it.t || i.n >= d.st || (d.spoil && Math.abs((i.f ?? 0) - (it.f ?? 0)) > 12) || (i.c ?? 0) !== (it.c ?? 0)) continue;
    const m = Math.min(d.st - i.n, it.n); if (d.spoil) i.f = Math.min(i.f ?? 0, it.f ?? 0); i.n += m; it.n -= m; if (it.n <= 0) return;
  }
  inv.push(it);
}
export const totalW = (inv: readonly Item[], eq?: Eq): number => { let w = 0; for (const i of inv) w += itemWeight(i) * (eq && (i.u === eq.head || i.u === eq.body || i.u === eq.bag) ? .3 : 1); return w; };
export const bagOf = (inv: readonly Item[], eq: Eq): number => { const b = inv.find(i => i.u === eq.bag); return b ? def(b.t).bag ?? 0 : 0; };
export const capOf = (inv: readonly Item[], eq: Eq, prof: Prof, fit: number, me?: Able): number => (prof.id === 'rescue' ? 18 : 13) + fit * .6 + bagOf(inv, eq) + (me && can(me, 'mule') ? 6 : 0);
export function fresh(t: number, u: number, n: number, hour: number): Item {
  const d = def(t), i: Item = { u, t, n }; const c = d.gun ? 0 : d.c0 ?? maxC(d); if (c !== undefined) i.c = c; if (d.spoil) i.f = hour; return i;
}

export interface Mv { sneak: boolean; run: boolean; aim: boolean; down: boolean }
/** ความเร็วเดินจริงหลังคิดน้ำหนัก แผล และสภาพร่างกาย */
export function moveSpeed(m: Mv, s: MeS, load: number, cap: number, fit: number, me?: Able): number {
  if (m.down) return SPEED.crawl;
  let v = m.sneak ? (SPEED.sneak + fit * .02) * mul(me, 'creep', 1.4) : m.aim ? SPEED.aim : m.run && s.st > 1 && !noRun(s) ? SPEED.run + fit * .05 : SPEED.walk;
  if (load > cap) v *= Math.max(.45, 1 - (load / cap - 1) * 1.1);
  if (s.wd) v *= s.wd; // ลุยน้ำ
  return v * pace(s);
}
export interface CraftCtx { inv: readonly Item[]; heat: boolean }
export function craftWhy(r: Recipe, c: CraftCtx): string {
  for (const t of r.tools ?? []) if (!hasTool(c.inv, t)) return 'ต้องมี' + TOOL_N[t];
  if (r.heat && !c.heat) return 'ต้องอยู่ใกล้เตาหรือกองไฟ';
  if (r.water && cleanWater(c.inv) < r.water) return 'น้ำไม่พอ';
  return needsMet(c.inv, r.need) ? '' : 'วัตถุดิบไม่ครบ';
}
export const cleanWater = (inv: readonly Item[]): number => count(inv, 'water');
export const TOOL_N: Record<string, string> = { knife: 'มีด', chop: 'ขวานหรือพร้า', saw: 'เลื่อย', hammer: 'ค้อน', dig: 'จอบหรือพลั่ว', fire: 'ไฟแช็ก', cook: 'กระทะหรือหม้อ', boil: 'หม้อ', wrench: 'ประแจ', screw: 'ไขควง', pry: 'ชะแลง', gas: 'แกลลอนน้ำมัน', fishing: 'คันเบ็ด', harvest: 'เคียว', keys: 'พวงกุญแจ', hear: 'หูฟังแพทย์', cut: 'คีมตัดเหล็ก' };
