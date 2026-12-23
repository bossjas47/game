/** ทำมาหากิน: กติกาที่ใช้ร่วมกันทั้งเซิร์ฟเวอร์และปุ่มบนหน้าจอ (นาข้าว ไม้ผล ปุ๋ย เล้าไก่ ควาย)
 *  สถานะทั้งหมดอยู่กับวัตถุแต่ละชิ้น จึงบันทึกและส่งไปกับระบบเดิม เซฟเก่าไม่มีก็คือยังไม่เคยทำ */
import { FL } from './const';
import { OBJS, footprint } from './defs';
import { BREW, DRY, FARM_TREES, WILDS } from './farmdata';
import { TOOL_N, count, needsMet } from './inv';
import { T, def, freshness, hasTool, type Item } from './items';
import { levelOf, type Build, type Skill } from './recipes';
import { bay } from './sea';
import type { Actor, ObjState, Op, State } from './state';
import { edgeSolid, idx, inMap, type Obj, type World } from './world';
import { BEAST, BEAST_N } from './zombies';

declare module './state' {
  interface ObjState {
    /** ปุ๋ยคอกยังออกฤทธิ์อีกกี่ชั่วโมงเกม */ fert?: number;
    /** ต้นอ่อน: k ชนิด, g โตแล้วกี่ส่วน 0–1, w ความชื้น 0–1 */ tree?: { k: string; g: number; w: number };
    /** ชั่วโมงเกมที่ขุดหน่อหรือตอนกิ่งได้อีกครั้ง */ sk?: number;
    /** เล้า: n จำนวนตัว, f อาหารในราง, e ไข่, m ปุ๋ย */ coop?: { n: number; f: number; e: number; m: number };
    /** ลอบ: c ปลาที่เข้าแล้ว, b เหยื่อที่เหลือ */ trap?: { c: string[]; b: number };
    /** ราวตาก: k จะได้อะไร, n กี่ชิ้น, h โดนแดดแล้วกี่ชั่วโมง, w เปียกฝนกี่ชั่วโมง, f ของสดที่แขวนไว้ */ rack?: { k: string; n: number; h: number; w: number; f: string[] };
    /** ไห: k กำลังหมักอะไร, h ผ่านไปกี่ชั่วโมง */ crock?: { k: string; h: number };
    /** ของป่า: ชั่วโมงเกมที่จะโรยไปเอง */ wild?: number;
    /** แผงโซลาร์และกล่องแบต: on กำลังจ่ายไฟ, q ไฟที่เก็บไว้ (กล่องแบต), off ผู้เล่นปิดไว้ */ sun?: { on: boolean; q: number; off?: boolean };
  }
}
const lv = (me: Actor, s: Skill): number => levelOf(me.xp[s] ?? 0);
const fast = (me: Actor, s: Skill, t: number): number => t / (1 + lv(me, s) * .09);
const has = (me: Actor, id: string): boolean => count(me.inv, id) > 0;
const tool = (me: Actor, t: string): boolean => !!hasTool(me.inv, t);
const O = (op: string, n: string, t = 0, ok = true, why = '', snd = 0): Op => ({ op, n, t, ok, why, snd });
const need = (t: string): string => 'ต้องมี' + TOOL_N[t];
/** ปุ๋ยหนึ่งกองอยู่ได้กี่ชั่วโมงเกม และเร่งให้โตขึ้นอีกกี่เท่าของปกติ */
export const FERT_H = 48, FERT_UP = .6;
/** ต้นที่ขุดหน่อหรือตอนกิ่งไปปลูกต่อได้: ของที่ได้ ชื่อปุ่ม เครื่องมือ ชั่วโมงกว่าจะทำได้อีก */
export const SUCKER: Record<string, { out: string; n: string; tool: string; hours: number }> = { banana: { out: 's_banana', n: 'ขุดหน่อกล้วย', tool: 'dig', hours: 60 }, limet: { out: 's_lime', n: 'ตอนกิ่งมะนาว', tool: 'knife', hours: 72 } };
/** เล้าหนึ่งหลังเลี้ยงได้กี่ตัว รัศมีที่ไก่อยู่ประจำ อาหารเต็มราง ไข่และปุ๋ยค้างได้เท่าไร */
export const COOP_N = 8, COOP_R = 8, COOP_F = 24, COOP_E = 24, COOP_M = 8;
/** อาหารสัตว์ หนึ่งชิ้นได้กี่ส่วน (ไก่หนึ่งตัวกินครึ่งวันต่อส่วน) */
export const FEED: readonly [string, number][] = [['paddy', 2], ['corn', 4], ['morning', 2], ['pumpkin', 8], ['longbean', 2], ['eggplant', 2], ['banana', 3], ['papaya', 6], ['rice', 8]];
export const feedOf = (inv: Actor['inv']): [string, number] | undefined => FEED.find(f => count(inv, f[0]) > 0);
/** ราวหนึ่งตากได้กี่ชิ้น ต้องโดนแดดกี่ชั่วโมง เปียกฝนกี่ชั่วโมงถึงเสีย */
export const RACK_N = 5, DRY_H = 8, WET_H = 3;
/** นับและหยิบเฉพาะชิ้นที่ยังไม่เน่า ของเน่าเอาไปตากหรือหมักไม่ได้ */
export const good = (inv: Actor['inv'], l: readonly string[], hour: number): number => inv.reduce((a, i) => a + (l.includes(def(i.t).id) && freshness(i, hour) > 0 ? i.n : 0), 0);
export function takeGood(inv: Item[], id: string, hour: number): boolean { for (let k = inv.length - 1; k >= 0; k--) { const i = inv[k]; if (def(i.t).id !== id || freshness(i, hour) <= 0) continue; if (--i.n <= 0) inv.splice(k, 1); return true; } return false; }
/** ไฟจากแผงและกล่องแบตไปได้กี่เมตร ความจุของกล่องแบตเป็นชั่วโมงเกม และน้ำซึมเข้าบ่อชั่วโมงละเท่าไร */
export const SUN_R = 9, BAT_Q = 11, WELL_UP = 4;
/** มีไฟจากแดดหรือแบตเตอรี่ใกล้ ๆ ไหม */
export const sunny = (s: State, x: number, z: number): boolean => { for (const [id, o] of s.os) if (o.sun?.on) { const g = s.w.objs.get(id); if (g && (g.x - x) ** 2 + (g.z - z) ** 2 < SUN_R * SUN_R) return true; } return false; };
/** ลอบหนึ่งลูกจุกี่ตัว และเหยื่อที่ใส่ไว้ได้ */
export const TRAP_N = 5, TRAP_B = 4;
export type Shore = 'river' | 'canal' | 'paddy' | 'sea' | 'pier' | 'pool' | 'shrimp';
export const SHORE_N: Record<Shore, string> = { river: 'แม่น้ำ', canal: 'คลอง', paddy: 'นาน้ำขัง', sea: 'ทะเล', pier: 'ทะเล', pool: 'สระว่ายน้ำ', shrimp: 'บ่อกุ้ง' };
/** อะไรอยู่ตรงไหน: [กลางวัน, กลางคืน] ยิ่งมากยิ่งเจอบ่อย */
export const SHOAL: Record<Shore, Record<string, [number, number]>> = { river: { fish: [10, 6], prawn: [3, 9], catfish: [1, 4], snakehead: [2, 1] }, canal: { fish: [8, 4], snakehead: [5, 3], catfish: [3, 8], prawn: [1, 2] }, paddy: { crab: [7, 7], snakehead: [6, 2], catfish: [2, 7], fish: [2, 1] }, sea: { mackerel: [6, 3], seabass: [2, 2], squid: [1, 3], bluecrab: [6, 8] }, pier: { mackerel: [10, 5], seabass: [3, 4], squid: [1, 9], bluecrab: [1, 2] }, pool: {}, shrimp: { prawn: [9, 12], fish: [1, 1] } };
/** ยืนอยู่ริมน้ำแบบไหน */
export function shoreOf(w: World, x: number, z: number): Shore | '' {
  let r: Shore | '' = ''; for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI * 2, d = i < 8 ? 1.1 : 0, tx = Math.floor(x + Math.sin(a) * d), tz = Math.floor(z + Math.cos(a) * d); if (!inMap(tx, tz)) continue; const f = w.floor[idx(tx, tz)]; if (f === FL.water) { const q = w.river.a[tz]; const s = bay(w, tx, tz); if (s) return s === 'sea' && w.floor[idx(Math.floor(x), Math.floor(z))] === FL.wood ? 'pier' : s; return tx >= q && tx < q + w.river.w[tz] ? 'river' : 'canal'; } if (f === FL.paddy) r = 'paddy'; } return r;
}
/** ปุ่มริมน้ำ: base = ปุ่มเดิมของคลอง (ตกปลา ตักน้ำ) */
export function shoreOps(me: Actor, k: Shore, base: Op[]): Op[] {
  const n = count(me.inv, 'worm'), fish = { ...base[0], n: (k === 'paddy' ? 'ตกปลาในนา' : k === 'shrimp' ? 'ตกกุ้ง' : 'ตกปลา') + (n ? ` (เหยื่อ ${n})` : '') }, dig = O('worm', 'ขุดไส้เดือน', 3.5, tool(me, 'dig'), need('dig')); if (k === 'pool') return base.slice(1).map(o => ({ ...o, n: o.n.replace('น้ำคลอง', 'น้ำในสระ') })); if (k === 'sea' || k === 'pier') return [{ ...fish, n: fish.n.replace('ตกปลา', 'ตกปลาทะเล') }, ...(k === 'sea' ? [dig] : [])]; return k === 'paddy' ? [...(fish.ok ? [fish] : []), O('crabs', 'งมปูในนา', 5), dig] : [fish, ...base.slice(1), dig];
}
/** บิตใน v ของสัตว์: 4 = อยู่ประจำหรือเชื่องแล้ว, 8 = ลูกสัตว์ (ควาย = กำลังจูงอยู่) */
export const VB = { tame: 4, young: 8, led: 8 } as const;
const FED = new Set(['papayat', 'limet', 'banana', 'mango', 'coconut']);

const manure = (me: Actor, st: ObjState | undefined, r: Op[], n: string): void => { if (!(st?.fert! > 0) && has(me, 'manure')) r.push(O('fert', n, 1.6)); };
/** แปลงผักและต้นไม้เดิม: เติมปุ่มที่เกี่ยวกับปุ๋ย เคียว และหน่อ */
export function plotOps(me: Actor, st: ObjState | undefined, r: Op[]): void {
  const c = st?.crop; if (!c) return; if (c.g < 1) { manure(me, st, r, 'ใส่ปุ๋ยคอก'); return; }
  const h = r.find(q => q.op === 'harvest'); if (h && c.k === 'rice' && !tool(me, 'harvest')) { h.ok = false; h.why = 'ต้องใช้เคียวเกี่ยว'; }
}
export function treeOps(s: State, me: Actor, o: Obj, r: Op[]): void {
  const id = OBJS[o.t].id, st = s.os.get(o.id), k = SUCKER[id]; if (k) { const w = (st?.sk ?? 0) - s.hour; r.push(O('sucker', k.n, fast(me, 'farm', 4), tool(me, k.tool) && w <= 0, w > 0 ? 'เพิ่งเอาไป รออีกสองสามวัน' : need(k.tool), 4)); }
  if (id === 'well') r.push(O('dis', 'กลบบ่อ', 8, tool(me, 'dig'), need('dig')));
  if (FED.has(id) && (st?.pick ?? 0) > s.hour + 6) manure(me, st, r, 'ใส่ปุ๋ยคอกที่โคนต้น');
}
/** ของทำมาหากินทั้งหมด คืน true ถ้าจัดปุ่มครบแล้ว */
export function farmOps(s: State, me: Actor, o: Obj, st: ObjState | undefined, r: Op[]): boolean {
  const d = OBJS[o.t];
  if (d.id === 'ricefield') {
    const c = st?.crop; if (!c) r.push(O('plant:rice', 'ดำข้าว', fast(me, 'farm', 2.5), has(me, 'paddy'), 'ไม่มีข้าวเปลือก'));
    else if (c.g >= 1) { r.push(O('harvest', 'เกี่ยวข้าว', fast(me, 'farm', 2.5))); plotOps(me, st, r); } else { r.push(O('look', `ข้าวโตแล้ว ${Math.floor(c.g * 100)}%`)); plotOps(me, st, r); }
    r.push(O('dis', 'ถอนต้นข้าวทิ้ง', 2)); return true;
  }
  if (d.id === 'sapling') {
    const t = st?.tree, T = t && FARM_TREES[t.k]; if (t && T) { r.push(O('twater', `รดน้ำต้น${T.n} (โต ${Math.floor(t.g * 100)}%)`, 1.4, t.w < .9 && has(me, 'water'), t.w >= .9 ? 'ดินยังชุ่มอยู่' : 'ไม่มีน้ำ')); manure(me, st, r, 'ใส่ปุ๋ยคอก'); }
    r.push(O('dis', 'ขุดต้นอ่อนคืน', 2, tool(me, 'dig'), need('dig'))); return true;
  }
  if (d.id === 'coop') {
    const c = st?.coop ?? { n: 0, f: 0, e: 0, m: 0 }, e = Math.floor(c.e), m = Math.floor(c.m), full = c.f > COOP_F - 4; if (e) r.push(O('eggs', `เก็บไข่ ${e} ฟอง`, 1.2)); if (m) r.push(O('dung', `ตักปุ๋ยคอก ${m} กอง`, 1.6));
    r.push(O('feedc', `ให้อาหาร (มี ${c.n}/${COOP_N} ตัว อาหาร${c.f > 0 ? `เหลือ ${Math.ceil(c.f)}` : 'หมด'})`, 1.2, !full && !!feedOf(me.inv), full ? 'อาหารเต็มรางแล้ว' : 'ต้องมีข้าวเปลือก ข้าวโพด หรือเศษผัก'));
    r.push(O('dis', 'รื้อเล้าไก่', fast(me, 'build', 5), tool(me, 'hammer') || tool(me, 'pry') || tool(me, 'saw'), 'ต้องมีค้อน เลื่อย หรือชะแลง', 8)); return true;
  }
  if (d.id === 'fishtrap') {
    const t = st?.trap ?? { c: [], b: 0 }, k = t.c.length, bait = has(me, 'worm') || has(me, 'rice'); r.push(k ? O('trapget', `กู้ลอบ (ได้ ${k} ตัว)`, 2) : O('look', 'ลอบยังว่าง ทิ้งไว้ก่อน')); r.push(O('trapbait', `ใส่เหยื่อ (${t.b}/${TRAP_B})`, 1.2, t.b < TRAP_B && bait, t.b >= TRAP_B ? 'ใส่เหยื่อเต็มแล้ว' : 'ต้องมีไส้เดือนหรือข้าวสาร')); r.push(O('dis', 'เก็บลอบ', 2)); return true;
  }
  if (d.id === 'dryrack') {
    const q = st?.rack; if (!q) { let any = false; for (const k in DRY) { const D = DRY[k], m = good(me.inv, D.from, s.hour); if (!m) continue; any = true; r.push(O('hang:' + k, `${D.n} ${Math.min(RACK_N, m)} ชิ้น`, 2.5, !D.salt || has(me, 'salt'), 'ต้องมีเกลือ')); } if (!any) r.push(O('hang', 'ตากของ', 0, false, 'ต้องมีปลา เนื้อ หรือกล้วยที่ยังไม่เสีย')); }
    else { const N = def(T(q.k)).n; if (q.h >= DRY_H) r.push(O('unhang', `เก็บ${N} ${q.n} ชิ้น`, 1.6)); else { r.push(O('look', `กำลังตาก${N} ${Math.floor(q.h / DRY_H * 100)}%${q.w > 0 ? ' เริ่มขึ้นรา' : ''}`)); r.push(O('unhang', 'เก็บลงก่อน ยังไม่แห้ง', 1.6)); } }
    r.push(O('dis', 'รื้อราวตาก', 2)); return true;
  }
  if (d.id === 'crock') {
    const q = st?.crock; if (!q) { let any = false; for (const k in BREW) { const b = BREW[k]; if (good(me.inv, b.any[0], s.hour) < b.any[1]) continue; any = true; r.push(O('brew:' + k, b.n, 3, needsMet(me.inv, b.need), 'ต้องมี' + b.need.map(([i, n]) => `${def(T(i)).n} ${n}`).join(' '))); } if (!any) r.push(O('brew', 'หมักของในไห', 0, false, 'ต้องมีปลา 3 ผัก 3 หรือไข่ 5 กับเกลือ')); }
    else { const N = def(T(q.k)).n, left = Math.ceil(BREW[q.k].hours - q.h); r.push(left <= 0 ? O('unbrew', `ตัก${N}ออกจากไห`, 1.8) : O('look', `${N}หมักอยู่ อีก ${Math.ceil(left / (s.opt?.grow || 1))} ชม.`)); }
    r.push(O('dis', 'เก็บไห', 2)); return true;
  }
  if (d.id === 'solar' || d.id === 'batbox') {
    const q = st?.sun, open = tool(me, 'screw') || tool(me, 'wrench'); if (d.id === 'solar') r.push(O('look', q?.on ? 'กำลังจ่ายไฟรอบแผง' : 'ไม่มีแดด แผงไม่จ่ายไฟ')); else r.push(O('sunsw', `${q?.off ? 'เปิด' : 'ปิด'}ไฟแบต (${Math.round((q?.q ?? 0) / BAT_Q * 100)}%)`, .4));
    r.push(O('dis', 'รื้อ' + d.n, fast(me, 'build', 5), open, 'ต้องมีประแจหรือไขควง')); return true;
  }
  const w = WILDS[d.id]; if (w) { const t = d.id === 'shoots' ? tool(me, 'knife') || tool(me, 'dig') : d.id !== 'antnest' || has(me, 'stick') || has(me, 'bamboo'); r.push(O('wild', w.act, d.id === 'shoots' || d.id === 'antnest' ? 3.5 : 2, t, d.id === 'shoots' ? 'ต้องมีมีด จอบ หรือพลั่ว' : 'ต้องมีไม้ยาว ใช้ไม้ไผ่หรือกิ่งไม้ก็ได้', 2)); return true; }
  return false;
}
/** ปุ่มของสัตว์ที่เลี้ยงไว้ undefined = ใช้ปุ่มเดิมของสัตว์ป่า (v = ค่าที่เซิร์ฟเวอร์ส่งมากับตำแหน่ง) */
export function herdOps(me: Actor, k: number, v: number): Op[] | undefined {
  const id = BEAST[k], tame = (v & VB.tame) > 0; if (id === 'dog' || id === 'cat') return undefined;
  if (id !== 'buffalo') { const n = id === 'duck' ? 'เป็ด' : 'ไก่'; return v & VB.young ? [] : tame ? [O('lift', 'อุ้ม' + n, .8)] : undefined; }
  const f = feedOf(me.inv), food = O('feed', tame ? 'ให้อาหารควาย' : 'ป้อนอาหารควาย', 2, !!f, 'ต้องมีข้าวเปลือก ข้าวโพด หรือเศษผัก'); if (!tame) return [food];
  return [O('pack', 'เปิดตะกร้าบนหลัง'), v & VB.led ? O('tie', 'ผูกไว้ตรงนี้') : O('lead', 'จูงไปด้วยกัน', .6, has(me, 'rope'), 'ต้องมีเชือก'), food];
}
/** ไก่ในเล้าเดินวนอยู่ทั้งวัน ให้ปุ่มของเล้าและของอื่นรอบตัวขึ้นก่อน ส่วนควายตัวใหญ่ วัดจากกลางตัวจึงต้องหักระยะออก */
export const herdBias = (k: number, v: number): number => (BEAST[k] === 'buffalo' ? -.3 : v & VB.tame ? 1.5 : .15);
export const herdName = (k: number, v: number): string => (v & VB.young && BEAST[k] !== 'buffalo' ? (BEAST[k] === 'duck' ? 'ลูกเป็ด' : 'ลูกไก่') : BEAST[k] === 'buffalo' && v & VB.tame ? 'ควายของเรา' : BEAST_N[k]);
/** ที่วางของพวกนี้: คืนเหตุผลที่วางไม่ได้ '' = วางได้ undefined = ใช้กติกากลางต่อ */
export function farmWhy(s: State, b: Build, x: number, z: number, r: number, px: number, pz: number): string | undefined {
  if (b.cat !== 'farm') return undefined; const w = s.w, [fw, fd] = footprint(OBJS.find(d => d.id === b.out)!, r), all = (f: (i: number, x: number, z: number) => boolean): boolean => { for (let q = z; q < z + fd; q++) for (let c = x; c < x + fw; c++) if (!inMap(c, q) || !f(idx(c, q), c, q)) return false; return true; }, free = all(i => !w.at[i]), way = (): string => (w.ray(px, pz, x + fw / 2, z + fd / 2, edgeSolid) >= 0 ? 'มีกำแพงกั้น' : '');
  const sky = all(i => !w.bld[i] && !w.roof[i]), soil = sky && all(i => w.floor[i] === FL.grass || w.floor[i] === FL.dirt);
  if (b.id === 'riceplot') return !all(i => w.floor[i] === FL.paddy) ? 'ต้องปลูกในนาที่มีน้ำขัง' : !free ? 'มีของวางอยู่แล้ว' : way();
  if (b.id === 'fishtrap') { const wet = (q: number, c: number): boolean => inMap(c, q) && (w.floor[idx(c, q)] === FL.water || w.floor[idx(c, q)] === FL.paddy); return !wet(z, x) ? 'ต้องวางในน้ำริมตลิ่งหรือในนา' : !free ? 'มีของวางอยู่แล้ว' : way(); }
  if (b.out === 'sapling' && !soil) return 'ต้องเป็นพื้นดินหรือหญ้า'; if ((b.id === 'coop' || b.id === 'solar') && !sky) return b.id === 'solar' ? 'ต้องตั้งกลางแดด' : 'ต้องสร้างกลางแจ้ง'; if (b.id === 'well' && !soil) return 'ต้องขุดบนพื้นดินหรือหญ้ากลางแจ้ง';
  return undefined;
}
/** หน้าตาของวัตถุที่เปลี่ยนไปตามสถานะ: k แบบ, g ขั้น 0–1 (หน้าจอวาดใหม่เฉพาะตอนขั้นเปลี่ยน) */
export function lookOf(st: ObjState | undefined): { k: string; g: number } | undefined {
  if (!st) return undefined; const step = (g: number): number => (g >= 1 ? 1 : Math.floor(g * 5) / 5);
  if (st.crop) return { k: st.crop.k, g: step(st.crop.g) }; if (st.tree) return { k: 't:' + st.tree.k, g: step(st.tree.g) };
  if (st.coop) return { k: 'c' + (st.coop.e >= 1 ? 1 : 0) + (st.coop.f > 0 ? 1 : 0), g: 0 };
  if (st.rack) return { k: 'd' + st.rack.n + ':' + st.rack.k, g: st.rack.h >= DRY_H ? 1 : 0 };
  if (st.sun) return { k: 's' + (st.sun.on ? 1 : 0), g: Math.floor(st.sun.q / BAT_Q * 4) / 4 };
  if (st.trap) return { k: 'f' + Math.min(3, st.trap.c.length), g: 0 };
  return undefined;
}
