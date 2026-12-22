/** สถานะโลกที่เปลี่ยนระหว่างเล่น และรายการสิ่งที่ทำกับของรอบตัวได้ (ใช้ร่วมกันทั้งเซิร์ฟเวอร์และปุ่มบนหน้าจอ) */
import { E, ES, FL, planksOf } from './const';
import { OBJS, OT, VEHS, footprint } from './defs';
import { TOOL_N, count, needsMet } from './inv';
import { T, def, hasTool, type Item } from './items';
import type { CorpseS, VehS } from './net';
import { hash01 } from './rng';
import { BARRICADE, BUILDS, CROPS, levelOf, type Build, type Prof, type Skill } from './recipes';
import { BEAST } from './zombies';
import { edgeSolid, idx, inMap, type Obj, type World } from './world';

export interface ObjState {
  /** แปลงผัก: k ชนิด, g โตแล้วกี่ส่วน 0–1, w ความชื้น 0–1 */ crop?: { k: string; g: number; w: number };
  gen?: { f: number; on: boolean }; /** ชั่วโมงไฟที่เหลือ */ fire?: number; /** น้ำในโอ่ง */ jar?: number; hp?: number; /** ชั่วโมงเกมที่เก็บผลได้อีกครั้ง */ pick?: number; /** แก๊สในถังเหลือทำอาหารได้กี่ครั้ง */ gas?: number;
}
export interface Quest { /** บิตชิ้นส่วนที่ติดตั้งแล้ว */ parts: number; /** ชั่วโมงเกมที่ ฮ. มาถึง (0 = ยังไม่เรียก) */ eta: number; done: boolean; /** ชื่อสถานที่ที่มีชิ้นส่วน รู้หลังตรวจดูวิทยุ */ at?: string[] }
export interface State { w: World; os: Map<number, ObjState>; hour: number; rain: number; power: boolean; water: boolean; q: Quest }
export interface Actor { inv: readonly Item[]; prof: Prof; xp: Record<Skill, number> }
/** สิ่งที่ทำได้หนึ่งอย่าง: t = วินาทีที่ใช้, snd = รัศมีเสียง */
export interface Op { op: string; n: string; t: number; ok: boolean; why?: string; snd?: number }
export const QPARTS = ['q_coil', 'q_amp', 'q_mic', 'q_battery'];
export const HOLD_HELI = 3;      // ชั่วโมงเกมที่ต้องรอ ฮ. หลังเรียก
const lv = (me: Actor, s: Skill): number => levelOf(me.xp[s] ?? 0);
const fast = (me: Actor, s: Skill, t: number): number => t / (1 + lv(me, s) * .09);
const has = (me: Actor, id: string): boolean => count(me.inv, id) > 0;
const tool = (me: Actor, t: string): boolean => !!hasTool(me.inv, t);
const O = (op: string, n: string, t = 0, ok = true, why = '', snd = 0): Op => ({ op, n, t, ok, why, snd });

/** มีไฟฟ้าใช้ตรงนี้ไหม (ไฟหลวง หรือเครื่องปั่นไฟใกล้ ๆ) */
export function powered(s: State, x: number, z: number): boolean {
  if (s.power) return true;
  for (const [id, o] of s.os) if (o.gen?.on) { const g = s.w.objs.get(id); if (g && (g.x - x) ** 2 + (g.z - z) ** 2 < 14 * 14) return true; }
  return false;
}
export const ripe = (s: State, id: number): boolean => (s.os.get(id)?.pick ?? 0) <= s.hour;
export const jarOf = (s: State, o: Obj): number => s.os.get(o.id)?.jar ?? (OBJS[o.t].jar ?? 0) * .55;
export const maxWater = (me: Actor): boolean => me.inv.some(i => i.t === T('water') && (i.c ?? 0) < 5);
/** แก๊สหุงต้มที่เหลือในเตา แต่ละบ้านเหลือไม่เท่ากัน */
export const gasOf = (s: State, o: Obj): number => s.os.get(o.id)?.gas ?? 6 + Math.floor(hash01(o.id * 131 + 5) * 19);
/** ไฟหุงต้มที่ใช้ได้ */
export const hot = (s: State, o: Obj): boolean => !!OBJS[o.t].heat && (OBJS[o.t].id === 'campfire' ? (s.os.get(o.id)?.fire ?? 0) > 0 : gasOf(s, o) > 0);
const FRUIT: Record<string, [string, number, number, number, string]> = { mango: ['mango', 2, 4, 60, 'สอยมะม่วง'], banana: ['banana', 3, 6, 72, 'ตัดกล้วย'], coconut: ['coconut', 1, 3, 72, 'สอยมะพร้าว'] };
export const fruitOf = (id: string): [string, number, number, number, string] | undefined => FRUIT[id];
const FOODY = new Set(['food', 'drink']);
export const foodFor = (inv: readonly Item[]): Item | undefined => inv.find(i => { const d = def(i.t); return FOODY.has(d.cat) && !!d.eat; });
const TREES = new Set(['mango', 'raintree', 'coconut', 'banana']);
const METAL = new Set(['fridge', 'stove', 'sink', 'washer', 'cooler', 'vending', 'locker', 'filecab', 'toolcab', 'wreck', 'tuktuk', 'bike', 'barrier', 'medcab', 'hbed', 'noodlecart', 'cart', 'tv', 'pcdesk', 'fan']);

export function objOps(s: State, me: Actor, o: Obj): Op[] {
  const d = OBJS[o.t], st = s.os.get(o.id), r: Op[] = [];
  if (d.id === 'plot') {
    const c = st?.crop;
    if (!c) { for (const k in CROPS) if (has(me, CROPS[k].seed)) r.push(O('plant:' + k, 'ปลูก' + CROPS[k].n, fast(me, 'farm', 2))); if (!r.length) r.push(O('plant', 'ปลูกผัก', 0, false, 'ไม่มีเมล็ดพันธุ์')); }
    else if (c.g >= 1) r.push(O('harvest', 'เก็บ' + CROPS[c.k].n, fast(me, 'farm', 2)));
    else r.push(O('water', `รดน้ำ${CROPS[c.k].n} (โต ${Math.floor(c.g * 100)}%)`, 1.4, c.w < .9 && has(me, 'water'), c.w >= .9 ? 'ดินยังชุ่มอยู่' : 'ไม่มีน้ำ'));
    r.push(O('dis', 'ถมแปลง', 2)); return r;
  }
  if (d.cont) r.push(O('cont', d.id === 'pcrate' ? 'เปิดลัง' : 'ค้น' + d.n));
  if (d.id === 'gen') {
    const g = st?.gen ?? { f: 0, on: false }; r.push(O('gtoggle', g.on ? 'ดับเครื่องปั่นไฟ' : 'สตาร์ทเครื่องปั่นไฟ', 1, g.on || g.f > 0, 'น้ำมันหมด', 12));
    r.push(O('gfuel', `เติมน้ำมัน (${Math.ceil(g.f)}/20 ลิตร)`, 2.5, has(me, 'gascan') && g.f < 19.5, g.f >= 19.5 ? 'ถังเต็มแล้ว' : 'ไม่มีน้ำมัน')); if (!g.on) r.push(O('gpack', 'เก็บเครื่องปั่นไฟ', 3)); return r;
  }
  if (d.id === 'campfire') {
    const f = st?.fire ?? 0, fuel = has(me, 'plank') || has(me, 'stick') || has(me, 'bamboo');
    if (f > 0) { r.push(O('cook', 'ทำอาหาร')); r.push(O('fuel', `เติมฟืน (เหลือ ${f.toFixed(1)} ชม.)`, 1, fuel && f < 10, f >= 10 ? 'ฟืนเต็มแล้ว' : 'ไม่มีไม้')); } else r.push(O('light', 'ก่อไฟ', 2, fuel && tool(me, 'fire'), fuel ? 'ต้องมีไฟแช็ก' : 'ต้องมีไม้หรือไม้ไผ่'));
    r.push(O('dis', 'รื้อกองไฟ', 1.5)); return r;
  }
  if (d.id === 'torchstand') { const f = st?.fire ?? 0; r.push(f > 0 ? O('douse', 'ดับคบ', .5) : O('light', 'จุดคบ', 1, tool(me, 'fire') && (has(me, 'rag') || f < 0), 'ต้องมีไฟแช็กกับเศษผ้า')); r.push(O('dis', 'รื้อ', 1.5)); return r; }
  if (d.heat) { const q = gasOf(s, o); r.push(O('cook', q > 0 ? `ทำอาหาร (แก๊สเหลือ ${q} ครั้ง)` : 'ทำอาหาร', 0, q > 0, 'แก๊สหมดแล้ว ต้องก่อกองไฟแทน')); }
  if (d.tap) { const w = s.water; r.push(O('fill', 'เติมน้ำใส่ขวด', 1.6, w && maxWater(me), w ? 'ไม่มีขวดว่าง' : 'น้ำไม่ไหลแล้ว')); r.push(O('drink', 'ดื่มน้ำ', 1.4, w, 'น้ำไม่ไหลแล้ว')); }
  if (d.jar) { const j = jarOf(s, o); r.push(O('fill', `ตักน้ำใส่ขวด (${Math.floor(j)}/${d.jar})`, 1.6, j >= 1 && maxWater(me), j >= 1 ? 'ไม่มีขวดว่าง' : 'น้ำแห้งแล้ว')); r.push(O('drink', 'ดื่มน้ำ', 1.4, j >= 1, 'น้ำแห้งแล้ว')); r.push(O('bathe', 'ตักน้ำราดตัวคลายร้อน', 2.5, j >= 4, 'น้ำไม่พอ', 3)); }
  if (d.sleep) r.push(O('sleep', 'นอนพัก'));
  if (d.id === 'mat') r.push(O('home', 'ตั้งเป็นจุดเกิดใหม่', 1));
  if (d.id === 'pump') { const p = powered(s, o.x, o.z), can = me.inv.some(i => i.t === T('gascan') && (i.c ?? 0) < 20); r.push(O('gas', 'เติมน้ำมันใส่แกลลอน', 3, p && can, !p ? 'ไม่มีไฟ ต้องใช้เครื่องปั่นไฟ' : 'ไม่มีแกลลอนว่าง', 10)); }
  const f = FRUIT[d.id]; if (f) r.push(O('fruit', f[4], 2.5, ripe(s, o.id), 'ยังไม่มีผลสุก', 4));
  if (d.id === 'bamboo') r.push(O('cut', 'ตัดไม้ไผ่', 3.5, tool(me, 'knife') || tool(me, 'chop'), 'ต้องมีมีด', 8));
  if (TREES.has(d.id)) r.push(O('chop', 'โค่น' + d.n, 9, tool(me, 'chop'), 'ต้องมีขวานหรือพร้า', 16));
  if (d.id === 'radio') {
    for (let i = 0; i < 4; i++) if (!(s.q.parts & (1 << i)) && has(me, QPARTS[i])) r.push(O('part:' + i, 'ติดตั้ง' + def(T(QPARTS[i])).n, fast(me, 'mech', 5)));
    const n = [0, 1, 2, 3].filter(i => s.q.parts & (1 << i)).length, p = powered(s, o.x, o.z);
    if (!s.q.at) r.push(O('inspect', 'ตรวจดูเครื่องส่งวิทยุ', 2.5)); else if (s.q.eta) r.push(O('radio', 'ฟังวิทยุ')); else r.push(O('call', n < 4 ? `ซ่อมวิทยุ (มีชิ้นส่วน ${n}/4)` : 'เรียกเฮลิคอปเตอร์', 4, n === 4 && p, n < 4 ? 'ชิ้นส่วนยังไม่ครบ' : 'ไม่มีไฟ ต้องใช้เครื่องปั่นไฟ')); return r;
  }
  if (d.id === 'altar' || d.id === 'spirit') { r.push(O('pray', 'ไหว้ขอพร', 2.5)); r.push(O('merit', 'ถวายอาหาร อุทิศส่วนกุศล', 3, !!foodFor(me.inv), 'ไม่มีอาหารจะถวาย')); }
  if (d.id === 'tv') r.push(O('news', 'เปิดดูข่าว', .5, powered(s, o.x, o.z), 'ไม่มีไฟ'));
  if (d.dis) { const m = METAL.has(d.id), ok = m ? tool(me, 'wrench') || tool(me, 'screw') || tool(me, 'pry') : tool(me, 'hammer') || tool(me, 'pry') || tool(me, 'saw'); r.push(O('dis', 'รื้อ' + d.n, fast(me, 'build', d.hp ? 2.5 : 5), ok, m ? 'ต้องมีประแจหรือไขควง' : 'ต้องมีค้อน เลื่อย หรือชะแลง', 8)); }
  else if (d.hp && d.id !== 'gen') r.push(O('dis', 'รื้อ' + d.n, 1.5));
  return r;
}

const DOORY = new Set<number>([E.door, E.pdoor, E.gate, E.shutter]);
export const canPlank = (k: number): boolean => k === E.door || k === E.window || k === E.glass || k === E.shutter || k === E.pdoor || k === E.gate;
export const EDGE_N: Record<number, string> = { [E.window]: 'หน้าต่าง', [E.door]: 'ประตู', [E.lowfence]: 'รั้วเตี้ย', [E.blockwall]: 'รั้วปูน', [E.shutter]: 'ประตูม้วน', [E.gate]: 'ประตูรั้ว', [E.glass]: 'กระจกหน้าร้าน', [E.rail]: 'ราวกั้น', [E.pwall]: 'ผนังไม้', [E.mesh]: 'รั้วตาข่าย', [E.pdoor]: 'ประตูไม้' };
/** พลังชีวิตของประตู/หน้าต่างแต่ละแบบ (ไม้ที่ตอกเพิ่มแผ่นละ 90) */
export const EDGE_HP: Record<number, number> = { [E.window]: 30, [E.door]: 160, [E.shutter]: 320, [E.gate]: 220, [E.glass]: 40, [E.pwall]: 320, [E.pdoor]: 200, [E.lowfence]: 90 };
export function edgeOps(s: State, me: Actor, e: number): Op[] {
  const k = s.w.getK(e), t = s.w.getS(e), p = planksOf(t), r: Op[] = []; if (!k || k === E.wall || k === E.opening) return r; const n = EDGE_N[k] ?? '';
  if (p) r.push(O('unplank', `งัดไม้กั้นออก (${p} แผ่น)`, fast(me, 'build', 2.5), tool(me, 'pry') || tool(me, 'hammer'), 'ต้องมีชะแลงหรือค้อน', 9));
  else if (DOORY.has(k)) {
    if (t & ES.open) { if (!(t & ES.broken)) r.push(O('close', 'ปิด' + n, 0, true, '', k === E.shutter ? 12 : 3)); }
    else if (t & ES.locked) { r.push(O('pry', `งัด${n}`, k === E.shutter ? 6 : 4, tool(me, 'pry'), 'ล็อกอยู่ ต้องมีชะแลง', 9)); if (k !== E.shutter && k !== E.gate) r.push(O('kick', `ถีบ${n}`, 1, true, '', 17)); }
    else r.push(O('open', 'เปิด' + n, 0, true, '', k === E.shutter ? 12 : 3));
  } else if (k === E.window) {
    if (t & (ES.open | ES.broken)) { r.push(O('climb', 'ปีนหน้าต่าง', 1.1)); if (!(t & ES.broken)) r.push(O('close', 'ปิดหน้าต่าง')); }
    else { r.push(t & ES.locked ? O('smash', 'ทุบกระจก', .6, true, '', 13) : O('open', 'เปิดหน้าต่าง')); if (!(t & ES.locked)) r.push(O('smash', 'ทุบกระจก', .6, true, '', 13)); }
  } else if (k === E.glass) { if (!(t & ES.broken)) r.push(O('smash', 'ทุบกระจก', .6, true, '', 18)); }
  else if (k === E.lowfence || k === E.rail) r.push(O('climb', 'ข้าม' + n, .9));
  else if (k === E.blockwall || k === E.mesh) r.push(O('climb', 'ปีน' + n, 2, true, '', 5));
  if (canPlank(k) && p < 4 && !(DOORY.has(k) && t & ES.open && !(t & ES.broken))) { const ok = tool(me, 'hammer') && BARRICADE.every(b => count(me.inv, b[0]) >= b[1]); r.push(O('plank', `ตอกไม้กั้น (${p}/4)`, fast(me, 'build', 3), ok, tool(me, 'hammer') ? 'ต้องมีไม้กระดาน 1 ตะปู 2' : 'ต้องมีค้อน', 12)); }
  if (k === E.pwall || k === E.pdoor || (k === E.lowfence && t & ES.locked)) r.push(O('undo', 'รื้อ' + n, 3, tool(me, 'hammer') || tool(me, 'pry'), 'ต้องมีค้อนหรือชะแลง', 8));
  return r;
}

/** ริมคลอง */
export function waterOps(me: Actor): Op[] {
  return [O('fish', 'ตกปลา', 14, tool(me, 'fishing'), 'ต้องมีคันเบ็ด'), O('fillc', 'ตักน้ำคลอง (ต้องต้มก่อนดื่ม)', 1.6, me.inv.some(i => i.t === T('water') && (i.c ?? 0) <= 0), 'ต้องมีขวดเปล่า')];
}
export const waterNear = (w: World, x: number, z: number): boolean => { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, tx = Math.floor(x + Math.sin(a) * 1.1), tz = Math.floor(z + Math.cos(a) * 1.1); if (inMap(tx, tz) && w.floor[idx(tx, tz)] === FL.water) return true; } return false; };

/** รถคันข้าง ๆ ที่พ่วงแบตได้ */
export function donorFor<T extends { id: number; k: number; x: number; z: number; bat: number }>(v: { id: number; k: number; x: number; z: number }, all: Iterable<T>): T | undefined { for (const o of all) if (o.id !== v.id && o.bat >= 40 && VEHS[o.k].id !== 'moto' && Math.hypot(o.x - v.x, o.z - v.z) < VEHS[o.k].hl + VEHS[v.k].hl + 3.2) return o; return undefined; }
/** ศพ: ค้น ลาก ฝัง เผา */
export function corpseOps(s: State, me: Actor, c: Pick<CorpseS, 'x' | 'z'>): Op[] {
  const x = Math.floor(c.x), z = Math.floor(c.z), i = idx(x, z), f = s.w.floor[i], soil = inMap(x, z) && (f === FL.grass || f === FL.dirt) && !s.w.bld[i] && !s.w.at[i], dig = tool(me, 'dig'), fire = tool(me, 'fire'), fuel = has(me, 'gascan') || has(me, 'stick') || has(me, 'plank') || has(me, 'bamboo');
  return [O('cont', 'ค้นศพ'), O('drag', 'ลากศพ', .6), O('bury', 'ฝังศพ', fast(me, 'fit', 7), dig && soil, dig ? 'ต้องลากไปฝังบนพื้นดินหรือหญ้า' : 'ต้องมีจอบหรือพลั่ว', 6), O('burn', 'เผาศพ', 2.5, fire && fuel, fire ? 'ต้องมีน้ำมันหรือไม้เป็นเชื้อเพลิง' : 'ต้องมีไฟแช็ก')];
}
export function vehOps(me: Actor, v: VehS, seat: number, donor = false): Op[] {
  const d = VEHS[v.k], r: Op[] = [];
  if (seat >= 0) r.push(O('seat:' + seat, seat ? 'นั่ง' + d.n : 'ขับ' + d.n, .5)); else r.push(O('seat', 'ขึ้น' + d.n, 0, false, 'ที่นั่งเต็ม'));
  r.push(O('cont', d.id === 'moto' ? 'เปิดใต้เบาะ' : 'เปิดท้ายรถ'));
  r.push(O('vgas', `เติมน้ำมัน (${Math.floor(v.fuel)}/${d.tank} ลิตร)`, 3, has(me, 'gascan') && v.fuel < d.tank - 1, v.fuel >= d.tank - 1 ? 'ถังเต็มแล้ว' : 'ไม่มีน้ำมัน'));
  if (v.hp < d.hp) r.push(O('vfix', `ซ่อมรถ (${Math.floor(v.hp / d.hp * 100)}%)`, fast(me, 'mech', 6), tool(me, 'wrench') && has(me, 'scrap'), 'ต้องมีประแจกับเศษเหล็ก', 8));
  if (v.flat) r.push(O('vtire', 'เปลี่ยนยางที่แบน', fast(me, 'mech', 7), tool(me, 'wrench') && has(me, 'tire'), 'ต้องมีประแจกับยางรถ', 7));
  if (v.bat < 25 && d.id !== 'moto') { r.push(O('vjump', `พ่วงแบต (ไฟเหลือ ${Math.floor(v.bat)}%)`, 4, has(me, 'wire') && donor, has(me, 'wire') ? 'ต้องมีรถที่แบตยังดีจอดใกล้ ๆ' : 'ต้องมีสายไฟ')); r.push(O('vbat', 'เปลี่ยนแบตเตอรี่', fast(me, 'mech', 5), tool(me, 'wrench') && has(me, 'carbatt'), 'ต้องมีประแจกับแบตเตอรี่รถยนต์')); }
  if (v.fuel >= 1) r.push(O('vsip', `ดูดน้ำมันออก (${Math.floor(v.fuel)} ลิตร)`, 3.5, me.inv.some(i => i.t === T('gascan') && (i.c ?? 0) < 20), 'ต้องมีแกลลอนที่ยังไม่เต็ม'));
  return r;
}

/** สัตว์: ให้อาหาร จับ สั่งหมา */
export const DOG_FOOD = ['dogfood', 'grillpork', 'grillchicken', 'grillduck', 'grillfish', 'cannedfish', 'pork', 'chicken', 'duckm', 'fish', 'ricecook'];
export function beastOps(me: Actor, k: number, own: number, pid: number, stay: boolean): Op[] {
  const id = BEAST[k], r: Op[] = [], food = DOG_FOOD.some(f => has(me, f));
  if (id === 'dog') {
    if (!own) r.push(O('feed', 'ให้อาหารหมา', 1.5, food, 'ต้องมีเนื้อ ปลา หรืออาหารหมา')); else r.push(O('feed', 'ให้อาหาร', 1.5, food, 'ไม่มีอาหารให้'));
    if (own === pid) r.push(O(stay ? 'follow' : 'stay', stay ? 'เรียกให้ตามมา' : 'สั่งให้เฝ้าตรงนี้')); if (own) r.push(O('pet', 'ลูบหัว', 1.2));
  } else if (id === 'cat') r.push(O('pet', 'ลูบแมว', 1.2));
  else if (id !== 'buffalo') r.push(O('catch', 'จับ' + (id === 'duck' ? 'เป็ด' : 'ไก่'), .6));
  return r;
}

/** วางสิ่งก่อสร้างตรงนี้ได้ไหม คืนเหตุผลถ้าไม่ได้ (x,z ช่อง; สำหรับขอบส่ง e) */
export const buildOf = (id: string): Build | undefined => BUILDS.find(b => b.id === id);
export function buildWhy(s: State, me: Actor, b: Build, x: number, z: number, r: number, e: number, px: number, pz: number): string {
  for (const t of b.tools ?? []) if (!hasTool(me.inv, t)) return 'ต้องมี' + TOOL_N[t];
  if (!needsMet(me.inv, b.need)) return 'วัสดุไม่พอ'; const w = s.w;
  if (b.on === 'edge') {
    const [mx, mz] = w.edgeMid(e), i = e >> 1; if (!(e >= 0) || i >= w.floor.length || Math.hypot(mx - px, mz - pz) > 2.7) return 'ไกลเกินไป'; const k = w.getK(e);
    if (k !== E.none && k !== E.opening) return 'มีของกั้นอยู่แล้ว'; const j = e & 1 ? i - 1 : i - 256; if (j < 0 || w.floor[i] === FL.water || w.floor[j] === FL.water) return 'สร้างในน้ำไม่ได้'; return '';
  }
  const d = OBJS[OT(b.out)], [fw, fd] = footprint(d, r); if (Math.hypot(x + fw / 2 - px, z + fd / 2 - pz) > 3) return 'ไกลเกินไป';
  for (let q = z; q < z + fd; q++) for (let c = x; c < x + fw; c++) {
    if (!inMap(c, q)) return 'นอกแผนที่'; const i = idx(c, q), f = w.floor[i]; if (w.at[i]) return 'มีของวางอยู่แล้ว'; if (f === FL.water || f === FL.paddy) return 'วางในน้ำไม่ได้';
    if (b.id === 'plot' && ((f !== FL.grass && f !== FL.dirt) || w.bld[i])) return 'ต้องเป็นพื้นดินหรือหญ้า'; if (b.id === 'jar' && w.bld[i]) return 'ต้องวางกลางแจ้งให้รับฝนได้'; if (b.id === 'gen' && w.bld[i]) return 'ต้องวางนอกบ้าน ควันพิษอันตราย'; if (b.out === 'campfire' && w.bld[i]) return 'ควันจะเต็มบ้าน ต้องก่อไฟข้างนอก';
    if (d.solid && Math.abs(c + .5 - px) < .75 && Math.abs(q + .5 - pz) < .75) return 'ยืนขวางอยู่';
  }
  return w.ray(px, pz, x + fw / 2, z + fd / 2, edgeSolid) >= 0 ? 'มีกำแพงกั้น' : '';
}
