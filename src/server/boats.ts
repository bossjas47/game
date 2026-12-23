/** เรือฝั่งเซิร์ฟเวอร์: ผูกเรือไว้ตามท่า ลงเรือ ขึ้นฝั่ง เข็นเรือเกยตื้น สตาร์ทเรือหางยาว */
import { ACT, FL, MAP } from '../shared/const';
import { VEHS } from '../shared/defs';
import { boatOps, fits, floats, isBoat, type Sea } from '../shared/boat';
import { depthAt } from '../shared/flood';
import { T, type Item } from '../shared/items';
import { take } from '../shared/inv';
import { VF } from '../shared/net';
import { idx, inMap } from '../shared/world';
import type { Game } from './game';
import type { Pl, Veh } from './types';

const R = Math.random, GAS = T('gascan');
/** ช่องที่คนยืนได้: ไม่ใช่แม่น้ำ และไม่มีของขวาง */
const stand = (g: Game, x: number, z: number): boolean => { if (!inMap(x, z)) return false; const i = idx(x, z); return g.w.floor[i] !== FL.water && !g.w.block[i]; };
/** ที่ยืนใกล้ข้างเรือที่สุดในระยะ d เมตรและไม่มีอะไรกั้น */
function shore(g: Game, v: Veh, d: number): [number, number] | null {
  const n = Math.ceil(VEHS[v.k].hl + d), X = Math.floor(v.x), Z = Math.floor(v.z); let best: [number, number] | null = null, b = 99; for (let z = Z - n; z <= Z + n; z++) for (let x = X - n; x <= X + n; x++) { if (!stand(g, x, z)) continue; const q = g.vehDist(v, x + .5, z + .5), k = q + (depthAt(g.s, x + .5, z + .5) > 20 ? .7 : 0); if (q <= d && k < b && g.w.reach(x + .5, z + .5, v.x, v.z)) { b = k; best = [x + .5, z + .5]; } } return best;
}
/** ตลิ่งที่ใกล้จุดนี้ที่สุด ไม่ว่าไกลแค่ไหน */
function bank(g: Game, x: number, z: number): [number, number] { const X = Math.floor(x), Z = Math.floor(z); for (let r = 0; r < MAP; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += Math.abs(j) === r ? 1 : Math.max(1, r * 2)) if (stand(g, X + i, Z + j) && !g.w.bld[idx(X + i, Z + j)]) return [X + i + .5, Z + j + .5]; return [x, z]; }
/** ตอนโหลดห้อง: คนที่ค้างอยู่กลางแม่น้ำ (ห้องปิดตอนอยู่บนเรือ) กลับขึ้นตลิ่ง และเรือเปล่ากลางน้ำกลับเข้าฝั่ง */
export function ashore(g: Game): void { for (const p of g.pls.values()) { const x = Math.floor(p.x), z = Math.floor(p.z); if (inMap(x, z) && g.w.floor[idx(x, z)] === FL.water) [p.x, p.z] = bank(g, p.x, p.z); } for (const v of g.vehs.values()) if (isBoat(v.k)) drift(g, v); }

/** ที่จอดเรือใกล้จุดนี้: ลำเรือลอยได้ทั้งลำ และมีที่ยืนข้างเรือให้ลงเรือได้ */
function moor(g: Game, s: Sea, k: number, x0: number, z0: number, far: number, land: boolean): { x: number; z: number; a: number } | null {
  for (let r = 0; r <= far; r += .5) for (let q = 0, n = Math.max(1, Math.ceil(r * 6)); q < n; q++) { const t = q / n * Math.PI * 2, x = x0 + Math.sin(t) * r, z = z0 + Math.cos(t) * r; if (!floats(s, x, z)) continue; for (const a of [0, Math.PI / 2]) if (fits(s, k, x, z, a) && (!land || (shore(g, { k, x, z, a } as Veh, .75) && ![...g.vehs.values()].some(o => isBoat(o.k) && Math.hypot(o.x - x, o.z - z) < VEHS[o.k].hl + VEHS[k].hl)))) return { x, z, a: R() < .5 ? a : a + Math.PI }; } return null;
}
/** เรือเปล่าที่ลอยอยู่ไกลฝั่งถูกน้ำพัดเข้าตลิ่งที่ใกล้ที่สุด ไม่งั้นจะไม่มีใครลงไปได้อีกเลย */
function drift(g: Game, v: Veh): void {
  if (v.seats.some(q => q) || !floats(g.s, v.x, v.z) || shore(g, v, 1.2)) return; const to = shore(g, v, 2.6);
  // อยู่ใกล้ฝั่งแล้ว: ไหลเข้าหาตรง ๆ โดยไม่หันลำ คนที่เพิ่งก้าวลงจะได้กลับลงเรือได้
  if (to) { const dx = to[0] - v.x, dz = to[1] - v.z, l = Math.hypot(dx, dz) || 1; for (let d = .15; d < 2.6; d += .15) { const x = v.x + dx / l * d, z = v.z + dz / l * d; if (!fits(g.s, v.k, x, z, v.a)) break; if (shore(g, { ...v, x, z }, 1.2)) { v.x = x; v.z = z; return; } } }
  const [x, z] = bank(g, v.x, v.z), m = moor(g, g.s, v.k, v.x, v.z, 3, true) ?? moor(g, g.s, v.k, x, z, 9, true); if (m) { v.x = m.x; v.z = m.z; v.a = m.a; }
}
export { moor };
/** คนพายไม่อยู่แล้วแต่ยังมีคนนั่งอยู่ ให้คนนั้นพายแทน จะได้ไม่ติดอยู่กลางน้ำ */
function relay(g: Game, v: Veh): void { if (v.seats[0]) return; const n = v.seats.findIndex(q => g.pls.has(q)), q = g.pls.get(v.seats[n]); if (!q) return; v.seats[n] = 0; v.seats[0] = q.id; q.seat = 0; g.stop(q); g.tell(q, 'ไม่มีคนบังคับเรือแล้ว คุณบังคับแทนได้เลย', 'warn'); }
/** เรือแปดลำของอำเภอ: ท่าเรือ ชาวประมงฝั่งตะวันตก บึงด้านตะวันตก และริมคลองในเมือง ใช้เลขรถที่ว่างจากท้ายช่วงหนึ่งไบต์ คืนจำนวนที่วางได้ */
export function launch(g: Game): number {
  const had = [...g.vehs.values()].filter(v => isBoat(v.k)).length; if (had) return had;
  const { a, w } = g.w.river, pond = g.w.places.find(p => p.k === 'pond'), oar = VEHS.findIndex(d => d.boat === 'oar'), tail = VEHS.findIndex(d => d.boat === 'motor'), L: [number, number, number][] = [[oar, a[407] + w[407] - 5, 406], [tail, a[452] + w[452] - 5, 456], [oar, a[400] + 1, 400], [tail, a[474] + 1, 474], [oar, pond ? pond.x - 12 : 90, pond ? pond.z : 344], [oar, a[168] + 1, 168], [oar, a[216] + 1, 216], [oar, a[306] + 1, 306]]; let n = 0, id = 240;
  for (const [k, x, z] of L) { const m = moor(g, { w: g.w }, k, x, z, 16, true); if (!m) continue; while (g.vehs.has(id)) id--; const d = VEHS[k];
    g.vehs.set(id, { id, k, c: n, x: +m.x.toFixed(2), z: +m.z.toFixed(2), a: m.a, hp: d.hp, fuel: k === tail ? 5 + R() * 6 : 0, key: false, seats: d.seats.map(() => 0), fl: 0, bat: 0, flat: false, v: 0, steer: 0, budget: 0, noise: 0, smoke: 0 }); n++; } return n;
}
/** ของที่ติดเรือมา สุ่มตอนเปิดดูครั้งแรก */
function stuff(g: Game, v: Veh): Item[] { const L = [g.item('rope', 1)]; if (VEHS[v.k].boat === 'motor') { const c = g.item('gascan', 1); c.c = 6; L.push(c); } else if (R() < .4) L.push(g.item('rod', 1)); return L; }

/** คนขับบอกว่าเรือไปถึงจุดนี้ ยอมเฉพาะที่น้ำลึกพอ */
export function sailTo(g: Game, v: Veh, x: number, z: number): boolean { if (floats(g.s, x, z)) return true; g.vehMsg(v); return false; }
/** ลงจากเรือ คืน false ถ้าไม่ได้อยู่บนเรือ อยู่กลางน้ำแล้วต้องออก (ล้ม หลุดจากเกม) จะไปโผล่ที่ตลิ่งใกล้ที่สุด */
export function land(g: Game, p: Pl): boolean {
  const v = g.vehs.get(p.veh); if (!v || !isBoat(v.k)) return false; const at = shore(g, v, 2.2) ?? bank(g, v.x, v.z); v.seats[p.seat] = 0; if (p.seat === 0) { v.fl &= ~(VF.engine | VF.horn); v.v = 0; } p.veh = 0; [p.x, p.z] = g.w.move(at[0], at[1], 0, 0, .27); p.budget = 4; g.to(p, { k: 'tp', x: p.x, z: p.z }); relay(g, v); drift(g, v); g.vehMsg(v); return true;
}
/** กดขึ้นฝั่ง คืน false ถ้าไม่ได้อยู่บนเรือ อยู่กลางน้ำหรือเรือยังแล่นเร็วจะยังไม่ให้ลง */
export function disembark(g: Game, p: Pl): boolean { const v = g.vehs.get(p.veh); if (!v || !isBoat(v.k)) return false; if (Math.abs(v.v) > 4) g.tell(p, 'เรือยังแล่นเร็วอยู่', 'warn'); else if (!shore(g, v, 2.2)) g.tell(p, 'อยู่กลางน้ำ เทียบฝั่งหรือท่าน้ำก่อน', 'warn'); else { g.fx('splash', v.x, v.z, { r: 14 }); land(g, p); } return true; }
/** ดึงเชือกสตาร์ทเรือหางยาว ไม่ต้องใช้กุญแจหรือแบตเตอรี่ คืน true ถ้าจัดการให้แล้ว */
export function pull(g: Game, p: Pl): boolean {
  const v = g.vehs.get(p.veh); if (!v || !isBoat(v.k) || v.fl & VF.engine) return false; if (VEHS[v.k].boat === 'oar') return true; if (v.fuel <= 0) { g.tell(p, 'น้ำมันหมด ใช้พายค่อย ๆ เข้าฝั่งได้', 'bad'); return true; }
  g.fx('crank', v.x, v.z, { b: .9, i: 1, r: 30 }); g.job(p, 'ดึงเชือกสตาร์ท', .9, 0, () => { if (p.veh !== v.id || p.seat !== 0) return; g.zeds.noise(v.x, v.z, 12); if (R() < .75 + g.lv(p, 'mech') * .04) { v.fl |= VF.engine; g.fx('carstart', v.x, v.z); g.vehMsg(v); } else g.tell(p, 'เครื่องยังไม่ติด ดึงอีกที', 'warn'); }); return true;
}
/** สั่งทำอะไรกับเรือจากบนฝั่ง คืน false ถ้าไม่ใช่เรือ */
export function boatOp(g: Game, p: Pl, id: number, name: string): boolean {
  const v = g.vehs.get(id); if (!v || !isBoat(v.k)) return false; if (g.vehDist(v, p.x, p.z) > 2.1 || !g.w.reach(p.x, p.z, v.x, v.z)) { g.tell(p, 'ไกลเกินไป', 'warn'); return true; } const f = boatOps(g.s, g.actor(p), v, v.x, v.z).find(q => q.op === name || (name.startsWith('seat') && q.op.startsWith('seat'))), d = VEHS[v.k]; if (!f) return true; if (!f.ok) { g.tell(p, f.why ?? '', 'warn'); return true; }
  if (f.op === 'cont') { p.cont = 'v' + id; if (!g.conts.has(p.cont)) g.conts.set(p.cont, stuff(g, v)); g.showCont(p.cont, p); g.fx('open', v.x, v.z, { r: 14 }); return true; }
  if (f.op === 'vgas') { g.job(p, 'เติมน้ำมัน', f.t, ACT.search, () => { const c = p.inv.filter(i => i.t === GAS).reduce((s, i) => s + (i.c ?? 0), 0), n = Math.floor(Math.min(d.tank - v.fuel, c)); if (n > 0 && take(p.inv, 'gascan', n)) { v.fuel += n; p.dInv = true; g.vehMsg(v); } }); return true; }
  if (f.op === 'vpush') { const m = moor(g, g.s, v.k, v.x, v.z, 32, false); if (!m) { g.tell(p, 'ไกลน้ำเกินไป ต้องรอหน้าน้ำคราวหน้า', 'warn'); return true; } g.job(p, f.n, 3 + Math.hypot(m.x - v.x, m.z - v.z) * .3, ACT.craft, () => { if (v.seats.some(q => q) || floats(g.s, v.x, v.z)) return; v.x = m.x; v.z = m.z; v.a = m.a; g.vehMsg(v); g.fx('splash', v.x, v.z, { r: 22 }); const s = shore(g, v, 2.2) ?? bank(g, v.x, v.z); [p.x, p.z] = s; p.budget = 4; g.to(p, { k: 'tp', x: p.x, z: p.z }); g.tell(p, 'เรือลงน้ำแล้ว', 'good'); }); return true; }
  const n = Number(f.op.slice(5)); g.job(p, 'ลงเรือ', f.t, ACT.search, () => { if (v.seats[n] || p.veh || Math.abs(v.v) > 2 || !floats(g.s, v.x, v.z)) return; v.seats[n] = p.id; p.veh = v.id; p.seat = n; p.x = v.x; p.z = v.z; g.vehMsg(v); g.fx('splash', v.x, v.z, { r: 14 }); if (!n) g.tell(p, d.boat === 'oar' ? 'พายเหมือนขับรถ เทียบฝั่งแล้วกดขึ้นฝั่ง' : 'กดสตาร์ทเพื่อดึงเชือกติดเครื่อง เสียงดังมาก', 'info'); }); return true;
}
