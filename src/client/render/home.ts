/** ภาพของบ้านที่ผู้เล่นทำเอง: หลังคาที่มุง ผนังหน้าต่าง ป้ายเขียนเอง ไฟตกแต่ง และช่องที่กำลังจะทำ */
import * as THREE from 'three';
import { CHUNK, ES, MAP } from '../../shared/const';
import { OBJS } from '../../shared/defs';
import { COLORS, OWN, WRITES } from '../../shared/home';
import { hash01 } from '../../shared/rng';
import { powered, type State } from '../../shared/state';
import { idx, inMap, type World } from '../../shared/world';
import type { Light } from './fields';
import type { Fx } from './fx';
import { Geo, M, cutOf, mixHex, shade } from './geo';

// ───────── หลังคา ─────────
const TOP = 2.56, RISE = .34, DEEP = 4, EAVE = .3;
const roofAt = (w: World, x: number, z: number): number => (inMap(x, z) ? w.roof[idx(x, z)] : 0);
/** หลังคาทรงปั้นหยา: ยิ่งลึกจากชายคายิ่งสูง ต่อช่องไหนก็ลาดรับกันเอง */
export function roofs(w: World, X: number, Z: number): Geo {
  const g = new Geo(); g.cut = cutOf(OWN); if (!w.roofs) return g; const memo = new Map<number, number>(), R = (x: number, z: number): number => roofAt(w, x, z);
  const ring = (x: number, z: number, n: number): boolean => { for (let i = -n; i < n; i++) if (!R(x + i, z - n) || !R(x + i, z + n - 1) || !R(x - n, z + i) || !R(x + n - 1, z + i)) return false; return true; };
  const H = (x: number, z: number): number => { const k = z * (MAP + 1) + x; let h = memo.get(k); if (h === undefined) { let d = 0; while (d < DEEP && ring(x, z, d + 1)) d++; h = TOP + d * RISE; memo.set(k, h); } return h; };
  for (let z = Z; z < Z + CHUNK; z++) for (let x = X; x < X + CHUNK; x++) {
    const k = R(x, z); if (!k) continue; const n = hash01(x * 31 + z * 977), c = k === 1 ? mixHex(0xa7b4b6, 0x8a5636, n > .84 ? .42 : n * .12) : k === 2 ? mixHex(0xb2583c, 0x7f3b2a, n * .5) : mixHex(0xb99c5c, 0x8f7442, n * .6); g.mat = k === 1 ? M.metalroof : k === 2 ? M.tileroof : M.bark;
    const A: [number, number, number] = [x, H(x, z), z], B: [number, number, number] = [x + 1, H(x + 1, z), z], C: [number, number, number] = [x + 1, H(x + 1, z + 1), z + 1], D: [number, number, number] = [x, H(x, z + 1), z + 1];
    if (Math.abs(A[1] - C[1]) >= Math.abs(B[1] - D[1])) { g.tri(A, D, C, c); g.tri(A, C, B, c); } else { g.tri(A, D, B, c); g.tri(D, C, B, c); }
    // ชายคายื่นออกนอกผนัง
    const lo = TOP - EAVE * RISE, e = shade(c, .82), out = (p: [number, number], q: [number, number], dx: number, dz: number): void => { g.quad([p[0], TOP, p[1]], [p[0] + dx * EAVE, lo, p[1] + dz * EAVE], [q[0] + dx * EAVE, lo, q[1] + dz * EAVE], [q[0], TOP, q[1]], c, [1, .86, .86, 1], true); g.quad([p[0] + dx * EAVE, lo - .07, p[1] + dz * EAVE], [q[0] + dx * EAVE, lo - .07, q[1] + dz * EAVE], [q[0] + dx * EAVE, lo, q[1] + dz * EAVE], [p[0] + dx * EAVE, lo, p[1] + dz * EAVE], e, [.8, .8, 1, 1], true); };
    const N = !R(x, z - 1), S = !R(x, z + 1), W = !R(x - 1, z), E = !R(x + 1, z); if (N) out([x + 1, z], [x, z], 0, -1); if (S) out([x, z + 1], [x + 1, z + 1], 0, 1); if (W) out([x, z], [x, z + 1], -1, 0); if (E) out([x + 1, z + 1], [x + 1, z], 1, 0);
    for (const [on, cx, cz, dx, dz] of [[N && W && !R(x - 1, z - 1), x, z, -1, -1], [N && E && !R(x + 1, z - 1), x + 1, z, 1, -1], [S && W && !R(x - 1, z + 1), x, z + 1, -1, 1], [S && E && !R(x + 1, z + 1), x + 1, z + 1, 1, 1]] as [boolean, number, number, number, number][]) if (on) g.quad([cx, TOP, cz], [cx + dx * EAVE, lo, cz], [cx + dx * EAVE, lo, cz + dz * EAVE], [cx, lo, cz + dz * EAVE], c, [1, .86, .8, .86], true);
  }
  return g;
}
/** กรอบของหลังคาผืนที่ยืนอยู่ข้างใต้ ใช้ตัดผนังและหลังคาที่บังออก จำผลไว้จนกว่าโลกจะเปลี่ยน */
let rk = '', rr: [number, number, number, number] = [0, 0, 0, 0];
export function ownRect(w: World, x: number, z: number, out: THREE.Vector4): void {
  const a = Math.floor(x), b = Math.floor(z), k = w.rev + ':' + w.roofs; if (roofAt(w, a, b) && (k !== rk || a < rr[0] || a >= rr[2] || b < rr[1] || b >= rr[3])) {
    rk = k; const seen = new Set([idx(a, b)]), q = [idx(a, b)]; let x0 = a, z0 = b, x1 = a + 1, z1 = b + 1; for (let n = 0; n < q.length && n < 400; n++) { const i = q[n], c = i % MAP, d = (i / MAP) | 0; x0 = Math.min(x0, c); z0 = Math.min(z0, d); x1 = Math.max(x1, c + 1); z1 = Math.max(z1, d + 1); for (const [e, f] of [[c - 1, d], [c + 1, d], [c, d - 1], [c, d + 1]]) if (roofAt(w, e, f) && !seen.has(idx(e, f))) { seen.add(idx(e, f)); q.push(idx(e, f)); } } rr = [x0, z0, x1, z1];
  }
  out.set(...rr);
}

// ───────── ผนังหน้าต่างและสีผนัง ─────────
/** สีไม้ของผนังที่ทาสีแล้ว ไม่ได้ทา = สีเดิม */
export const paintOf = (w: World, e: number, c: number): number => { const k = w.paint.get(e); return k === undefined ? c : COLORS[k][1]; };
/** ผนังไม้มีช่องหน้าต่างบานคู่ กรอบตรงกับช่องที่มองลอดได้ */
export function windowWall(g: Geo, q: Geo, w: World, e: number, s: number, op: number, dir: number): void {
  const pc = w.paint.get(e), wood = (n: number): number => { const h = hash01(e * 11 + n); return pc === undefined ? mixHex(0xc29a62, 0x8a6238, h) : mixHex(COLORS[pc][1], shade(COLORS[pc][1], .78), h * .6); }, post = pc === undefined ? 0x7a5636 : shade(COLORS[pc][1], .62), trim = pc === undefined ? 0x6b4a2c : 0xf0ead8; g.mat = M.wood;
  for (const [n, y, h] of [[0, .02, .29], [1, .32, .29], [2, .62, .3], [3, 2.04, .22], [4, 2.27, .22]]) g.push().move(.5, y, 0).rotZ((hash01(e * 5 + n) - .5) * .02).box(0, 0, 0, 1.02, h, .06, wood(n), { lo: .9, bottom: n > 2 }).pop();
  g.box(.04, 0, 0, .1, 2.5, .13, post); g.box(.96, 0, 0, .1, 2.5, .13, post); g.box(.5, .92, 0, .86, .05, .16, trim, { bottom: true }); g.box(.5, 2, 0, .86, .05, .12, trim, { bottom: true });
  if (!(s & ES.broken)) for (const sd of [0, 1]) {
    for (const m of [g, q]) m.push().move(sd ? .9 : .1, .97, 0).rotY(op * 1.3 * dir * (sd ? -1 : 1) + (sd ? Math.PI : 0)); g.box(.2, 0, 0, .4, .05, .035, trim, { lo: 1 }); g.box(.2, .97, 0, .4, .05, .035, trim, { lo: 1 }); g.box(.02, .05, 0, .04, .92, .035, trim, { lo: 1 }); g.box(.38, .05, 0, .04, .92, .035, trim, { lo: 1 }); g.box(.2, .5, 0, .36, .03, .03, trim, { lo: 1 });
    q.mat = M.glass; q.quad([.04, .05, 0], [.36, .05, 0], [.36, .97, 0], [.04, .97, 0], 0x9fc0c8, [1, 1, 1, 1], true); for (const m of [g, q]) m.pop();
  } else { q.mat = M.glass; for (let n = 0; n < 5; n++) { const a = hash01(e * 5 + n), x = .12 + n * .16; q.tri([x, .97, 0], [x + .13, .97, 0], [x + a * .13, 1.01 + a * .34, 0], 0xb8d4da, [1, 1, 1], true); } }
  const c = g.cut; g.cut = 0; g.mat = M.plain; g.quad([0, .44, .028], [1, .44, .028], [1, .44, -.028], [0, .44, -.028], shade(wood(1), .55)); g.cut = c;
}

// ───────── ป้ายเขียนเอง ─────────
const CW = 256, CH = 128, COLS = 4;
/** ตัดข้อความเป็นไม่เกินสองบรรทัด แยกตรงรอยต่อคำ */
function lines(t: string, wide: (s: string) => number, max: number): string[] {
  if (wide(t) <= max) return [t]; const I = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter, parts = I ? [...new I('th', { granularity: 'word' }).segment(t)].map(q => q.segment) : t.includes(' ') ? t.split(/(?<= )/) : [t.slice(0, t.length >> 1), t.slice(t.length >> 1)]; let best: string[] = [t], bw = 1e9;
  for (let n = 1; n < parts.length; n++) { const a = parts.slice(0, n).join('').trim(), b = parts.slice(n).join('').trim(), k = Math.max(wide(a), wide(b)); if (a && b && k < bw) { bw = k; best = [a, b]; } } return best;
}
/** ภาพรวมของข้อความทุกป้าย วาดใหม่เมื่อมีคนแก้ */
export class NoteAtlas {
  tex: THREE.CanvasTexture; private cell = new Map<number, number>(); private rows = 4; private cv = document.createElement('canvas');
  constructor() { this.cv.width = CW * COLS; this.cv.height = CH * this.rows; this.tex = this.make(); }
  private make(): THREE.CanvasTexture { const t = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
  /** คืนภาพใหม่ถ้าต้องขยายแผ่น */
  sync(w: World): boolean {
    const L = [...w.notes].filter(([id]) => w.objs.has(id)), rows = Math.max(4, Math.ceil(L.length / COLS / 4) * 4), grow = rows !== this.rows; if (grow) { this.rows = rows; this.cv = document.createElement('canvas'); this.cv.width = CW * COLS; this.cv.height = CH * rows; } const g = this.cv.getContext('2d')!; this.cell.clear(); g.textAlign = 'center'; g.textBaseline = 'middle';
    L.forEach(([id, t], i) => {
      const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH, cork = OBJS[w.objs.get(id)!.t].id === 'nboard'; this.cell.set(id, i); g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip(); g.fillStyle = cork ? '#f6efdc' : '#efe6cf'; g.fillRect(x, y, CW, CH); g.strokeStyle = cork ? '#b98a56' : '#2f5a44'; g.lineWidth = 5; g.strokeRect(x + 7, y + 7, CW - 14, CH - 14);
      const f = (n: number): string => `700 ${n}px "Chakra Petch", sans-serif`; g.font = f(46); const two = lines(t, s => g.measureText(s).width, CW - 34), k = Math.min(1, (CW - 34) / Math.max(...two.map(s => g.measureText(s).width))), n = Math.floor(46 * k); g.font = f(n); g.fillStyle = cork ? '#3a2c1c' : '#1f3a2c'; two.forEach((s, j) => g.fillText(s, x + CW / 2, y + CH / 2 + 3 + (j - (two.length - 1) / 2) * n * 1.12)); g.restore();
    });
    if (grow) { this.tex.dispose(); this.tex = this.make(); } this.tex.needsUpdate = true; return grow;
  }
  /** แผ่นข้อความของป้ายในชิ้นแผนที่นี้ */
  geo(w: World, X: number, Z: number): THREE.BufferGeometry | null {
    const P: number[] = [], N: number[] = [], V: number[] = [], A: number[] = [], I: number[] = []; for (const [id, i] of this.cell) {
      const o = w.objs.get(id); if (!o || o.x < X || o.z < Z || o.x >= X + CHUNK || o.z >= Z + CHUNK || !WRITES.has(OBJS[o.t].id)) continue; const cork = OBJS[o.t].id === 'nboard', rot = -o.r * Math.PI / 2, c = Math.cos(rot), s = Math.sin(rot), [cx, cz] = w.objCenter(o), y = w.groundY(cx, cz) + (cork ? 1.4 : 1.02), off = cork ? -.395 : .055, W = cork ? .8 : 1.08, H = cork ? .4 : .5, b = P.length / 3, u0 = (i % COLS) / COLS, u1 = u0 + 1 / COLS, r = Math.floor(i / COLS), v1 = 1 - r / this.rows, v0 = 1 - (r + 1) / this.rows;
      for (const [a, d, u, v] of [[-.5, -.5, u0, v0], [.5, -.5, u1, v0], [.5, .5, u1, v1], [-.5, .5, u0, v1]]) { P.push(cx + a * W * c + s * off, y + d * H, cz - a * W * s + c * off); N.push(s, 0, c); V.push(u, v); A.push(0, 0, 0, 0); } I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('col', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 4).fill(1), 4)); g.setAttribute('aux', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
}

// ───────── ไฟตกแต่ง ─────────
const BULB: [number, number, number][] = [[1.6, .5, .35], [1.5, 1.25, .5], [.5, 1.35, .6], [.5, .8, 1.6], [1.5, .6, 1.3]];
export class HomeLights {
  private on: { x: number; y: number; z: number; s: number; c: [number, number, number]; a: number }[] = [];
  /** หาไฟที่ติดอยู่รอบตัว: ไฟราว โคมตั้งพื้น ตู้ปลา ต้องมีไฟฟ้า โคมกระดาษใช้เทียน */
  scan(s: State & { power?: boolean }, X: number, Z: number, dark: boolean): [number, Light][] {
    this.on = []; const out: [number, Light][] = []; if (!dark) return out; const w = s.w;
    w.near(X, Z, 30, o => {
      const id = OBJS[o.t].id; if (id !== 'lights' && id !== 'flamp' && id !== 'lantern' && id !== 'aqua') return; const [x, z] = w.objCenter(o); if (id !== 'lantern' && !s.power && !powered(s, x, z)) return; const y = w.groundY(x, z), rot = -o.r * Math.PI / 2, d = Math.hypot(x - X, z - Z), add = (r: number, c: [number, number, number]): void => { out.push([d, { x, z, r, c, key: 5000 + o.id % 100000 }]); };
      if (id === 'lights') { add(5.5, [.95, .74, .46]); for (let i = 0; i < 9; i++) { const k = -1.28 + i * .32, dip = .26 * (1 - (k / 1.42) ** 2); this.on.push({ x: x + k * Math.cos(rot), y: y + 2.18 - dip, z: z - k * Math.sin(rot), s: .3, c: BULB[(i + o.v) % 5], a: .7 }); } }
      else if (id === 'flamp') { add(6, [1.05, .8, .5]); this.on.push({ x, y: y + 1.36, z, s: .85, c: [1.5, 1.15, .7], a: .5 }); }
      else if (id === 'aqua') { add(3, [.3, .55, .62]); this.on.push({ x: x + Math.sin(rot) * .1, y: y + .85, z: z + Math.cos(rot) * .1, s: .8, c: [.4, .9, 1.1], a: .3 }); }
      else { add(4.5, [1, .56, .28]); this.on.push({ x, y: y + 2.02, z, s: .7, c: [1.5, .8, .4], a: .55 }); }
    });
    return out;
  }
  draw(fx: Fx): void { for (const q of this.on) fx.glow(q.x, q.y, q.z, q.s, q.c, q.a); }
}

// ───────── ช่องและผนังที่กำลังจะทำ ─────────
export class Marks {
  private m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: .4, depthWrite: false, side: THREE.DoubleSide })); private k = '';
  constructor(root: THREE.Object3D) { this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; root.add(this.m); }
  hide(): void { this.m.visible = false; }
  private set(k: string, P: () => number[], c: number, a: number): void { if (k !== this.k) { this.k = k; this.m.geometry.dispose(); const p = P(), g = new THREE.BufferGeometry(), I: number[] = []; for (let i = 0; i < p.length / 3; i += 4) I.push(i, i + 1, i + 2, i, i + 2, i + 3); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); this.m.geometry = g; } const q = this.m.material as THREE.MeshBasicMaterial; q.color.setHex(c); q.opacity = a; this.m.visible = true; }
  tiles(w: World, l: number[], ok: boolean): void { this.set('t' + l.join(), () => l.flatMap(i => { const x = i % MAP, z = (i / MAP) | 0, y = w.groundY(x + .5, z + .5) + .06, a = .04, b = .96; return [x + a, y, z + a, x + a, y, z + b, x + b, y, z + b, x + b, y, z + a]; }), ok ? 0x4fe07a : 0xff4a30, .42); }
  edges(w: World, l: number[], ok: boolean, c: number): void { this.set('e' + l.join(), () => l.flatMap(e => { const i = e >> 1, x = i % MAP, z = (i / MAP) | 0, west = e & 1, y = w.groundY(x + .5, z + .5), t = y + 2.5; return [-.09, .09].flatMap(o => (west ? [x + o, y, z, x + o, y, z + 1, x + o, t, z + 1, x + o, t, z] : [x, y, z + o, x + 1, y, z + o, x + 1, t, z + o, x, t, z + o])); }), ok ? c : 0xff4a30, ok ? .62 : .3); }
}
