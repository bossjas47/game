/** เรือ: ลอยบนแม่น้ำ บึง และพื้นที่น้ำหลากที่ลึกพอ การบังคับและการชนตลิ่งใช้กติกาเดียวกันทั้งเซิร์ฟเวอร์และเครื่องผู้เล่น */
import { under } from './arch';
import { clamp } from './const';
import { VEHS } from './defs';
import { FLOAT, LOW, depthAt, dykeAt, heights, type Tide } from './flood';
import { count } from './inv';
import type { Actor, Op } from './state';
import { edgeSolid, idx, inMap, type World } from './world';

export interface Sea { w: World; tide?: Tide }
/** สภาพเรือที่ใช้ขยับหนึ่งก้าว */
export interface Hull { k: number; x: number; z: number; a: number; v: number; steer: number }

export const isBoat = (k: number): boolean => !!VEHS[k]?.boat;
/** น้ำตรงนี้ลึกพอให้เรือลอย */
export const floats = (s: Sea, x: number, z: number): boolean => inMap(Math.floor(x), Math.floor(z)) && (depthAt(s, x, z) >= FLOAT || under(s.w, x, z));

/** ระหว่างขยับเรือ ช่องแม่น้ำไม่ใช่กำแพง (ตามปกติคนกับรถลงแม่น้ำไม่ได้) */
let afloat = false; const known = new WeakSet<World>();
/** ดันวงกลมออกจากตลิ่ง ที่ตื้น รั้ว กำแพง และของที่ขวางอยู่ */
function shove(s: Sea, x: number, z: number, r: number): [number, number] {
  const { w } = s; if (!known.has(w)) { known.add(w); w.bridge = () => afloat; } afloat = true; try { [x, z] = w.move(x, z, 0, 0, r); } finally { afloat = false; }
  for (let k = 0; k < 4; k++) {
    let hit = false; for (let tz = Math.floor(z - r); tz <= Math.floor(z + r); tz++) for (let tx = Math.floor(x - r); tx <= Math.floor(x + r); tx++) {
      if (floats(s, tx + .5, tz + .5)) continue; const qx = clamp(x, tx, tx + 1), qz = clamp(z, tz, tz + 1), dx = x - qx, dz = z - qz, l = Math.hypot(dx, dz); if (l >= r) continue; hit = true; if (l > 1e-5) { x = qx + dx / l * r; z = qz + dz / l * r; continue; }
      // จมเข้าไปในช่องตื้นทั้งจุด ดันออกด้านที่ใกล้ที่สุดที่เป็นน้ำ
      let b = 9, ox = 0, oz = 0; for (const [ex, ez, d] of [[-1, 0, x - tx], [1, 0, tx + 1 - x], [0, -1, z - tz], [0, 1, tz + 1 - z]]) if (d < b && floats(s, tx + .5 + ex, tz + .5 + ez)) { b = d; ox = ex * (d + r); oz = ez * (d + r); } x += ox; z += oz;
    } if (!hit) break;
  } return [x, z];
}
/** ระยะของวงกลมที่ใช้ตรวจการชนตามแนวลำเรือ */
const ribs = (k: number): { r: number; o: number[] } => { const D = VEHS[k], r = D.hw * .92, L = D.hl - r; return { r, o: L > 1.6 ? [L, L * .5, 0, -L * .5, -L] : [L, 0, -L] }; };
/** วางเรือลำนี้ตรงนี้ได้พอดีไหม */
export function fits(s: Sea, k: number, x: number, z: number, a: number): boolean { if (!floats(s, x, z)) return false; const { r, o } = ribs(k), sn = Math.sin(a), cs = Math.cos(a); return o.every(d => { const X = x + sn * d, Z = z + cs * d, [px, pz] = shove(s, X, Z, r); return Math.hypot(px - X, pz - Z) < .03; }); }

/** ความเร็วและแรงตอนใช้พายพาเรือหางยาวที่เครื่องดับหรือน้ำมันหมดเข้าฝั่ง */
const HAND = 1.2, PULL = .9;
/** ขยับเรือหนึ่งก้าว แก้ค่าใน b คืน true เมื่อครูดตลิ่งหรือชนของ · on = เครื่องติดอยู่ (เรือพายไม่ใช้) */
export function sail(s: Sea, b: Hull, dt: number, gas: number, steer: number, brake: boolean, on: boolean): boolean {
  const D = VEHS[b.k], hand = D.boat === 'motor' && !on, top = hand ? HAND : D.top, acc = hand ? PULL : D.acc, go = brake ? 0 : gas; if (!floats(s, b.x, b.z)) { b.v = 0; return false; } let v = b.v;
  if (go > 0) v += go * acc * Math.max(-1, 1 - Math.max(0, v) / top) * dt; else if (go < 0) v += go * acc * .7 * Math.max(-1, 1 + Math.min(0, v) / (top * .4)) * dt; const drag = (brake ? 2.6 : go ? .08 : .5) * dt; v = Math.abs(v) < drag ? 0 : clamp(v - Math.sign(v) * drag, -D.top * .4, D.top);
  // หันได้แม้แทบไม่เคลื่อนที่ เพราะคัดท้ายด้วยพายหรือหางเรือ
  b.steer += clamp(steer - b.steer, -3.5 * dt, 3.5 * dt); const push = Math.max(Math.abs(go) * .5, Math.min(1, Math.abs(v) / (D.top * .4))); b.a += b.steer * D.turn * push * (v < -.15 ? -1 : 1) * dt;
  let x = b.x + Math.sin(b.a) * v * dt, z = b.z + Math.cos(b.a) * v * dt, a = b.a, hit = false; const { r, o } = ribs(b.k);
  for (let k = 0; k < 4; k++) { let bx = 0, bz = 0, bo = 0, bl = .004; for (const d of o) { const X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, [px, pz] = shove(s, X, Z, r), l = Math.hypot(px - X, pz - Z); if (l > bl) { bl = l; bx = px - X; bz = pz - Z; bo = d; } } if (!bx && !bz) break; hit = true; const m = Math.min(1, .3 / bl); bx *= m; bz *= m; x += bx * .75; z += bz * .75; if (bo) a += clamp((bx * Math.cos(a) - bz * Math.sin(a)) / bo * .5, -.08, .08); const into = -(Math.sin(a) * bx + Math.cos(a) * bz) / Math.hypot(bx, bz) * Math.sign(v || 1); v *= 1 - Math.max(0, into) * .35; }
  if (!floats(s, x, z) || s.w.ray(b.x, b.z, x, z, edgeSolid) >= 0) { b.v = 0; return true; } b.x = x; b.z = z; b.a = a; b.v = v; return hit;
}

/** ผิวน้ำตรงนี้อยู่สูงจากระดับพื้นที่วาดกี่เมตร เฉลี่ยจากช่องรอบ ๆ จะได้ไม่กระตุกตอนข้ามจากคลองขึ้นถนน */
export function surface(s: Sea, x: number, z: number): number {
  const h = heights(s.w), T = s.tide, l = T?.l ?? LOW, X = x - .5, Z = z - .5, x0 = Math.floor(X), z0 = Math.floor(Z); let sum = 0, n = 0;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const tx = x0 + i, tz = z0 + j; if (!floats(s, tx + .5, tz + .5)) continue; const k = (i ? X - x0 : 1 - X + x0) * (j ? Z - z0 : 1 - Z + z0) + 1e-4, q = idx(tx, tz), b = h[q]; sum += k * (b === 255 ? LOW : l - b - (T ? dykeAt(T, tx + .5, tz + .5) : 0)); n += k; }
  return n ? Math.max(-.55, sum / n / 100) : 0;
}

/** สิ่งที่ทำกับเรือได้: เรือเกยตื้นต้องเข็นลงน้ำก่อน */
export function boatOps(s: Sea, me: Actor, v: { k: number; fuel: number; seats: number[] }, x: number, z: number): Op[] {
  const d = VEHS[v.k], n = v.seats.indexOf(0), r: Op[] = [], O = (op: string, t: string, sec = 0, ok = true, why = ''): void => { r.push({ op, n: t, t: sec, ok, why }); };
  if (!floats(s, x, z)) O('vpush', 'เข็นเรือลงน้ำ', 4, !v.seats.some(q => q), 'มีคนนั่งอยู่ในเรือ'); else if (n < 0) O('seat', 'ลง' + d.n, 0, false, 'ที่นั่งเต็ม'); else O('seat:' + n, n ? 'นั่ง' + d.n : d.boat === 'oar' ? 'พายเรือ' : 'ขับ' + d.n, .5);
  O('cont', 'เปิดของในเรือ'); if (d.boat === 'motor') O('vgas', `เติมน้ำมัน (${Math.floor(v.fuel)}/${d.tank} ลิตร)`, 3, count(me.inv, 'gascan') > 0 && v.fuel < d.tank - 1, v.fuel >= d.tank - 1 ? 'ถังเต็มแล้ว' : 'ไม่มีน้ำมัน'); return r;
}
