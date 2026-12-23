/** ฝูงเร่ร่อน: เดินตามถนนจากที่หนึ่งไปอีกที่หนึ่งทั้งวันทั้งคืน
 *  ไกลทุกคนเป็นแค่จุดกับจำนวน พอมีคนเข้าใกล้จึงกลายเป็นซอมบี้จริง เดินห่างไปแล้วกลับเป็นจุดเหมือนเดิม แผนที่กว้างจึงไม่กินแรงเครื่อง */
import { DIR_N, FL, MAP, shut } from '../shared/const';
import { HEAR, herdSize, type HerdS } from '../shared/roam';
import { turfAt } from '../shared/turf';
import { edgeSolid, idx } from '../shared/world';
import { ZT } from '../shared/zombies';
import type { Game } from './game';
import type { Pl, Zed } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
/** ช่องหยาบสำหรับหาทาง ช่องละ 4 เมตร */
const S = 4, G = MAP / S;
/** ใกล้คนกว่านี้เป็นตัวจริง ไกลทุกคนเกินนี้กลับเป็นจุด (เมตร) */
const NEAR = 112, GONE = 158, SEE = 72;
/** กดดันด่านนานกี่วินาที */
const PRESS = 60;
interface Herd {
  id: number; x: number; z: number; /** จำนวนตัว */ n: number; /** จุดที่จะผ่าน ช่องหยาบ z * G + x */ path: number[]; /** หยุดพักถึงเวลานี้ */ rest: number;
  /** กำลังตามเสียงถึงเวลานี้ และจุดที่ได้ยิน */ lure: number; lx: number; lz: number; again: number; /** ด่านที่กำลังไปพัง: ลำดับด่าน และเวลาที่เริ่มกดดัน */ gate?: [number, number];
  /** เลขตัวจริง ว่าง = ยังเป็นจุด */ real: number[]; steer: number; /** ที่เห็นล่าสุด */ sight?: HerdS; told: number; hum: number;
}
export type RoamSave = { h: [id: number, x: number, z: number, n: number, sight?: HerdS][]; at: number; press: number; next: number };

export class Roam {
  list: Herd[] = []; /** ฝูงใหม่มาได้ตั้งแต่ชั่วโมงนี้ */ at = 0; /** แห่ไปกดดันด่านได้อีกเมื่อ */ press = 0; private next = 1; private t = 0; private sent = ''; private cost?: Uint8Array; private roads: number[] = []; private walls = new Set<number>(); private costRev = 0;
  constructor(private g: Game, d?: RoamSave) {
    if (d?.h) { this.at = d.at; this.press = d.press; this.next = d.next; for (const [id, x, z, n, sight] of d.h) this.list.push(this.herd(id, x, z, n, sight)); } else { this.at = Math.max(26, g.hour + 5); this.press = g.hour + 40; }
  }
  private herd(id: number, x: number, z: number, n: number, sight?: HerdS): Herd { return { id, x, z, n, path: [], rest: 0, lure: 0, lx: 0, lz: 0, again: 0, real: [], steer: 0, sight, told: -1e9, hum: 0 }; }
  get on(): boolean { return this.g.opt.roam && this.g.opt.zed > 0; }
  /** วันนี้ควรมีกี่ฝูง */
  get want(): number { const d = this.g.day; return d < 2 ? 0 : d < 5 ? 1 : d < 9 ? 2 : 3; }

  // ───────── แผนที่หยาบ ─────────
  private grid(): Uint8Array {
    if (this.cost && this.g.time < this.costRev) return this.cost; const { w } = this.g, C = this.cost ?? new Uint8Array(G * G); this.costRev = this.g.time + 900; this.roads = []; this.walls.clear();
    for (let z = 0; z < G; z++) for (let x = 0; x < G; x++) {
      const X = x * S, Z = z * S; let c = 0; if (x > 0 && z > 0 && x < G - 1 && z < G - 1 && !shut(X, Z) && !shut(X + S, Z + S)) { c = 2; for (const [a, b] of [[1, 1], [2, 1], [1, 2], [2, 2]]) { const i = idx(X + a, Z + b), f = w.floor[i]; if (w.block[i] || w.bld[i] || f === FL.water) { c = 0; break; } c = Math.max(c, f === FL.asphalt ? 2 : f === FL.paddy || f === FL.mud ? 10 : f === FL.grass ? 7 : 5); } }
      C[z * G + x] = c;
    }
    /* ผืนใหญ่สุดที่เดินถึงกัน ช่องที่โดนรถหรือตึกล้อมไว้ไม่นับ */
    const id = new Uint16Array(G * G), Q: number[] = []; let n = 0, best = 0, big = 0; for (let i = 0; i < G * G; i++) { if (!C[i] || id[i]) continue; id[i] = ++n; Q.length = 0; Q.push(i); for (let k = 0; k < Q.length; k++) for (const j of [Q[k] - 1, Q[k] + 1, Q[k] - G, Q[k] + G]) if (C[j] && !id[j]) { id[j] = n; Q.push(j); } if (Q.length > big) { big = Q.length; best = n; } }
    for (let i = 0; i < G * G; i++) if (C[i] && id[i] !== best) C[i] = 0; else if (C[i] === 2) this.roads.push(i); return this.cost = C;
  }
  /** ช่องที่เดินได้ใกล้จุดนี้ เอาบนถนนก่อน และต้องไม่มีกำแพงคั่น */
  private near(x: number, z: number): number { const C = this.grid(), cx = Math.floor(x / S), cz = Math.floor(z / S); let best = -1, bs = 1e9; for (let r = 0; r < 7 && bs > r * 3; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const X = cx + a, Z = cz + b, c = X > 0 && Z > 0 && X < G && Z < G ? C[Z * G + X] : 0; if (!c) continue; const s = c + r * 3 + (this.g.w.ray(x, z, X * S + 2, Z * S + 2, edgeSolid) < 0 ? 0 : 60); if (s < bs) { bs = s; best = Z * G + X; } } return best; }
  /** เส้นทางจากช่อง a ไป b เลือกถนนก่อน free = ไม่ต้องเลี่ยงย่านที่สงบกับฐาน */
  private route(a: number, b: number, free: boolean): number[] {
    const C = this.grid(), f = this.g.base.at(), turf = this.g.turf, pen = new Map<number, number>(), extra = (i: number): number => { if (free) return 0; const x = i % G * S + 2, z = ((i / G) | 0) * S + 2, t = turfAt(x, z); let p = t < 0 ? 0 : pen.get(t) ?? -1; if (p < 0) pen.set(t, p = turf.calm(x, z) ? 60 : 0); return p + (f && Math.hypot(f[0] - x, f[1] - z) < 44 ? 60 : 0); };
    for (let tries = 0; tries < 5; tries++) {
      const D = new Float32Array(G * G).fill(1e9), from = new Int32Array(G * G).fill(-1), H: [number, number][] = [[0, a]], bx = b % G, bz = (b / G) | 0, up = (v: [number, number]): void => { let i = H.push(v) - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= v[0]) break; H[i] = H[p]; i = p; } H[i] = v; }, pop = (): [number, number] => { const r = H[0], v = H.pop()!; if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= v[0]) break; H[i] = H[c]; i = c; } H[i] = v; } return r; };
      D[a] = 0; let n = 0; while (H.length && n < 24000) { const [, i] = pop(); if (i === b) break; n++; const d = D[i]; for (const j of [i - 1, i + 1, i - G, i + G]) { const c = C[j]; if (!c || this.walls.has(i < j ? i * 2 + (j - i > 1 ? 1 : 0) : j * 2 + (i - j > 1 ? 1 : 0))) continue; const v = d + c + extra(j); if (v < D[j]) { D[j] = v; from[j] = i; up([v + 2 * (Math.abs(j % G - bx) + Math.abs(((j / G) | 0) - bz)), j]); } } }
      if (from[b] < 0) return []; const P = [b]; for (let i = b; from[i] >= 0;) P.push(i = from[i]); P.reverse(); let bad = 0; for (let k = 1; k < P.length; k++) { const i = P[k - 1], j = P[k], hit = this.g.w.ray(i % G * S + 2, ((i / G) | 0) * S + 2, j % G * S + 2, ((j / G) | 0) * S + 2, edgeSolid); if (hit < 0) continue; bad++; this.walls.add(Math.min(i, j) * 2 + (Math.abs(i - j) > 1 ? 1 : 0)); } if (!bad || tries === 4) return P.slice(1);
    } return [];
  }
  private go(h: Herd, x: number, z: number, free = false): boolean { const a = this.near(h.x, h.z), b = this.near(x, z); if (a < 0 || b < 0 || a === b) return false; h.path = this.route(a, b, free); return h.path.length > 0; }

  // ───────── เกิดและเดิน ─────────
  private spawn(): void {
    const { g } = this; this.grid(); if (!this.roads.length) return; for (let t = 0; t < 60; t++) { const c = this.roads[Math.floor(R() * this.roads.length)], x = c % G * S + 2, z = ((c / G) | 0) * S + 2; if (g.live.some(p => Math.hypot(p.x - x, p.z - z) < 170) || g.turf.calm(x, z) || this.list.some(h => Math.hypot(h.x - x, h.z - z) < 150)) continue; this.list.push(this.herd(this.next++, x, z, Math.max(8, Math.round(herdSize(g.day, g.opt.diff, g.live.length) * Math.min(1.2, .4 + .6 * g.opt.zed) * rnd(.85, 1.15))))); g.dirty = true; return; }
  }
  /** จุดหมายต่อไป: ครึ่งหนึ่งผ่านแถวที่มีคนอยู่ ที่เหลือไปเรื่อย ๆ */
  private aim(h: Herd): void {
    const { g } = this, by = R() < .5 ? g.live[Math.floor(R() * g.live.length)] : undefined, base = g.base.at(); h.gate = undefined; if (g.hour > this.press && this.raid(h)) return;
    for (let t = 0, tries = 0; t < 80 && tries < 3; t++) { const c = this.roads[Math.floor(R() * this.roads.length)], x = c % G * S + 2, z = ((c / G) | 0) * S + 2, d = Math.hypot(x - h.x, z - h.z); if (d < 70 || d > 420 || g.turf.calm(x, z) || (base && Math.hypot(base[0] - x, base[1] - z) < 60)) continue; if (by) { const q = Math.hypot(by.x - x, by.z - z); if (q < 34 || q > 110) continue; } tries++; if (this.go(h, x, z)) return; } h.rest = g.time + rnd(15, 40);
  }
  /** แห่ไปกดดันด่านของย่านที่สงบแล้ว */
  private raid(h: Herd): boolean {
    const { g } = this, L = g.turf.gates.map((q, k) => ({ q, k, at: g.turf.mid(q) })).filter(({ q }) => q.hp > 0 && q.of.some(r => r.s === 2) && (q.of.length < 2 || q.of.some(r => r.s < 2))).filter(q => Math.hypot(q.at[0] - h.x, q.at[1] - h.z) < 520 && this.near(q.at[0], q.at[1]) >= 0); /* ด่านบนเกาะเดินไปไม่ถึง */ if (!g.turf.on || !L.length) return false; const q = L[Math.floor(R() * L.length)]; this.press = g.hour + rnd(40, 64); if (!this.go(h, q.at[0], q.at[1])) return false;
    h.gate = [q.k, 0]; g.say(`ฝูงเร่ร่อนราว ${about(h.n)} ตัวกำลังมุ่งไปที่ด่าน${g.turf.who(q.q)} อีกราว ${Math.max(1, Math.round(h.path.length * S / .84 / 60))} นาทีถึง ไปยันไว้ หรือบีบแตรล่อให้เลี้ยว`, 'warn'); this.spot(h); return true;
  }
  /** เสียงดังมาก ๆ เช่น แตรรถ ปืน ระเบิด: ทั้งฝูงหันตาม */
  hear(x: number, z: number, r: number): void {
    if (r < 40 || !this.on) return; const { g } = this; for (const h of this.list) {
      const d = Math.hypot(h.x - x, h.z - z); if (d > r * HEAR || d < 6) continue; h.lure = g.time + 14; h.rest = 0; h.gate = undefined; if (g.time < h.again || (h.path.length && Math.hypot(h.lx - x, h.lz - z) < 9)) continue; h.again = g.time + 2; h.lx = x; h.lz = z; this.go(h, x, z, true);
    }
  }
  update(dt: number): void {
    if (!this.on || (this.t += dt) < .5) return; const d = this.t, { g } = this; this.t = 0; if (!g.live.length) return;
    if (this.list.length < this.want && g.hour > this.at) { this.at = g.hour + rnd(5, 11); this.spawn(); } for (const h of [...this.list]) this.step(h, d); this.publish();
  }
  private step(h: Herd, dt: number): void {
    const { g } = this, now = g.time; let D = 1e9; for (const p of g.live) D = Math.min(D, Math.hypot(p.x - h.x, p.z - h.z)); let gap = 0, mob = 0;
    if (h.real.length) { const M = this.members(h); h.n = M.length; if (h.n < 4) { this.broken(h, M); return; } for (const z of M) gap += Math.min(40, Math.hypot(z.x - h.x, z.z - h.z)); gap /= M.length; if (D > GONE && M.every(z => g.live.every(p => Math.hypot(p.x - z.x, p.z - z.z) > 95))) this.fold(h, M); else this.lead(h, M, dt); if (h.gate?.[1]) { const q = g.turf.gates[h.gate[0]]; if (q) { const [x, z] = g.turf.mid(q); mob = M.filter(k => Math.hypot(k.x - x, k.z - z) < 7).length; } } }
    else if (D < NEAR) { if (D < 48) { const C = this.roads.filter(c => { const x = c % G * S, z = ((c / G) | 0) * S; return g.live.every(p => { const q = Math.hypot(p.x - x, p.z - z); return q > 130; }) && Math.hypot(x - h.x, z - h.z) < 320; }); if (C.length) { const c = C[Math.floor(R() * C.length)]; h.x = c % G * S + 2; h.z = ((c / G) | 0) * S + 2; h.path = []; } return; } this.unfold(h); } else mob = h.n;
    if (D < SEE || g.live.some(p => p.up && Math.hypot(p.x - h.x, p.z - h.z) < 130)) { if (!h.sight || g.hour - h.sight.t > 3) for (const p of g.live) if (Math.hypot(p.x - h.x, p.z - h.z) < 130) g.tell(p, `ฝูงเร่ร่อนราว ${about(h.n)} ตัว กำลังเดินไปทางทิศ${DIR_N[this.dir(h)]} อย่าให้มันเห็น`, 'warn'); this.spot(h); }
    else if (D < 125 && now > h.told) { h.told = now + 150; for (const p of g.live) if (Math.hypot(p.x - h.x, p.z - h.z) < 125) { const a = (Math.round(Math.atan2(h.x - p.x, h.z - p.z) / (Math.PI / 4)) + 8) & 7; g.tell(p, `ได้ยินเสียงครางเป็นร้อยดังมาทางทิศ${DIR_N[a]}`, 'warn'); } }
    if (h.real.length && (h.hum -= dt) <= 0) { h.hum = rnd(5, 8); g.fx('herd', h.x, h.z, { i: h.n, r: 135 }); }
    // กดดันด่าน
    if (h.gate?.[1]) { const [k, t0] = h.gate, q = g.turf.gates[k]; if (!q || q.hp <= 0 || now > t0 + PRESS) { h.gate = undefined; h.rest = 0; h.path = []; } else { if (mob) g.turf.wear(q, Math.min(60, mob) * 1.5 * dt / PRESS); return; } }
    if (now < h.rest) return; if (!h.path.length) { if (h.gate) { h.gate[1] = now; return; } if (h.lure > now) return; this.aim(h); return; }
    if (gap > 15) return; // รอให้ตามกันทัน
    let left = (h.lure > now ? 1.15 : .84) * dt; while (left > 0 && h.path.length) { const c = h.path[0], x = c % G * S + 2, z = ((c / G) | 0) * S + 2, d = Math.hypot(x - h.x, z - h.z); if (d <= left) { h.x = x; h.z = z; left -= d; h.path.shift(); } else { h.x += (x - h.x) / d * left; h.z += (z - h.z) / d * left; left = 0; } } if (!h.path.length && !h.gate) h.rest = now + (h.lure > now ? 6 : rnd(8, 35));
  }
  private dir(h: Herd): number { const c = h.path[Math.min(6, h.path.length - 1)]; if (c === undefined) return h.sight?.d ?? 0; return (Math.round(Math.atan2(c % G * S + 2 - h.x, ((c / G) | 0) * S + 2 - h.z) / (Math.PI / 4)) + 8) & 7; }
  private spot(h: Herd): void { h.sight = { id: h.id, x: Math.round(h.x), z: Math.round(h.z), d: this.dir(h), n: about(h.n), t: +this.g.hour.toFixed(1) }; }

  // ───────── ตัวจริง ─────────
  private members(h: Herd): Zed[] { const M: Zed[] = []; for (const id of h.real) { const z = this.g.zeds.by.get(id); if (z && z.hd === h.id) M.push(z); } h.real = M.map(z => z.id); return M; }
  private unfold(h: Herd): void {
    const { g } = this, q = g.zeds, w = g.w, far = Math.sqrt(h.n) * .95 + 2; for (let t = 0; t < h.n * 12 && h.real.length < h.n; t++) { const a = rnd(0, 6.283), d = Math.sqrt(R()) * (far + t * .01), x = Math.floor(h.x + Math.sin(a) * d), z = Math.floor(h.z + Math.cos(a) * d); if (!q.open(x, z) || w.bld[idx(x, z)] || !w.reach(h.x, h.z, x + .5, z + .5)) continue; h.real.push(q.add(q.pickKind('street'), x + rnd(.2, .8), z + rnd(.2, .8), { hd: h.id, sp: rnd(.98, 1.3), st: ZT.walk }).id); } h.steer = 0;
  }
  /** กลับเป็นจุด */
  private fold(h: Herd, M: Zed[]): void { const q = this.g.zeds, out = new Set(M.map(z => z.id)); for (const z of M) if (z.loot?.length || z.who) { out.delete(z.id); z.hd = undefined; } q.list = q.list.filter(z => !out.has(z.id)); for (const id of out) q.by.delete(id); h.n = out.size; h.real = []; }
  /** พาทั้งฝูงไปทางเดียวกัน ตัวที่เห็นคนหรือกำลังไปหาเสียงอื่นปล่อยไปก่อน */
  private lead(h: Herd, M: Zed[], dt: number): void {
    if ((h.steer -= dt) > 0) return; h.steer = 1.6; const c = h.path[Math.min(1, h.path.length - 1)], x = c === undefined ? h.x : c % G * S + 2, z = c === undefined ? h.z : ((c / G) | 0) * S + 2;
    for (const q of M) { if (q.tgt || q.fire > 0) continue; if (q.mem > 0 && q.hx !== q.gx) continue; if (Math.hypot(q.x - x, q.z - z) < 3.2 && !h.path.length) continue; q.gx = x; q.gz = z; q.hx = x; q.mem = Math.max(q.mem, 4); if (q.st === ZT.sit || q.st === ZT.idle) q.st = ZT.walk; }
  }
  private broken(h: Herd, M: Zed[]): void {
    const { g } = this; for (const z of M) z.hd = undefined; this.list = this.list.filter(q => q !== h); this.at = g.hour + rnd(12, 22); g.dirty = true; const L = g.live.filter(p => Math.hypot(p.x - h.x, p.z - h.z) < 90); if (!L.length) return; g.big('ฝูงเร่ร่อนแตกแล้ว', L.length > 1 ? 'ช่วยกันจัดการจนหมดฝูง' : `${L[0].name} จัดการจนหมดฝูง`, 'good'); for (const p of L) { g.xp(p, 'melee', 30); g.book.add(p, 'herd'); }
  }

  // ───────── ส่งให้ทุกคน ─────────
  state(): HerdS[] { return this.on ? this.list.flatMap(h => (h.sight && this.g.hour - h.sight.t < 8 ? [h.sight] : [])) : []; }
  private publish(): void { const s = this.state(), k = JSON.stringify(s); if (k === this.sent) return; this.sent = k; this.g.all({ k: 'roam', s }); }
  hello(p: Pl): void { this.g.to(p, { k: 'roam', s: this.state() }); }
  shift(): void { if (!this.on) { for (const h of this.list) if (h.real.length) this.fold(h, this.members(h)); this.list = []; this.at = this.g.hour + 6; } this.publish(); }
  save(): RoamSave { return { h: this.list.map(h => [h.id, Math.round(h.x), Math.round(h.z), h.n, h.sight]), at: +this.at.toFixed(1), press: +this.press.toFixed(1), next: this.next }; }
}
/** บอกจำนวนคร่าว ๆ */
export const about = (n: number): number => (n < 10 ? n : Math.round(n / 5) * 5);
