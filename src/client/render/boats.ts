/** เรือบนจอ: ลอยตามผิวน้ำ โคลงเบา ๆ พายหรือหางเรือขยับตามการบังคับ มีฟองท้ายเรือ */
import * as THREE from 'three';
import { floats, isBoat, surface } from '../../shared/boat';
import { TAU } from '../../shared/const';
import { VEHS } from '../../shared/defs';
import { VF } from '../../shared/net';
import type { Sound } from '../sound';
import type { RP, RV, Sim } from '../world';
import { Geo, M, shade } from './geo';
import { boatHull } from './props2';
import type { View } from './view';

const PAINT = [0x3f7a9a, 0x7a4a2c, 0x4a7a56, 0xa8503a, 0x6a5a3a, 0x2f6a8f, 0x8a6a3a, 0x3f6a4a];
/** กระดานปูท้องเรือ อยู่เหนือผิวน้ำเสมอ ไม่งั้นจะเห็นน้ำเต็มท้องเรือ */
function deck(g: Geo, L: number, W: number, H: number, hex: number): void { g.mat = M.plank; for (let i = 0; i < 9; i++) { const t0 = i / 9 * 1.8 - .94, t1 = (i + .94) / 9 * 1.8 - .94, X = (t: number): number => W / 2 * (1 - Math.abs(t) ** 2.6 * (t > 0 ? .97 : .66)) * .66, y = (t: number): number => .115 + (t > 0 ? H * .85 * t ** 5 : 0), k = i & 1 ? .92 : 1; g.quad([-X(t0), y(t0), t0 * L / 2], [X(t0), y(t0), t0 * L / 2], [X(t1), y(t1), t1 * L / 2], [-X(t1), y(t1), t1 * L / 2], shade(hex, k), [.8, .8, .8, .8], true); } }
function rowboat(c: number): Geo { const g = new Geo(); boatHull(g, 3.7, 1.16, .46, PAINT[c % 8], 0x9a7a52, 0xc9a46a); deck(g, 3.7, 1.16, .46, 0xb08a5c); return g; }
/** หัวเรือผูกผ้าสามสีแบบเรือหางยาว */
function longtail(c: number): Geo { const g = new Geo(); boatHull(g, 6.1, 1.32, .52, PAINT[(c + 5) % 8], 0xa07a4a, 0xe0b23a); deck(g, 6.1, 1.32, .52, 0xa8804f); g.mat = M.fabric; [0xd8322c, 0xf0c23a, 0x2f9a56].forEach((k, i) => { g.box(0, .86 - i * .07, 2.86 - i * .05, .13, .08, .1, k); g.push().move((i - 1) * .06, .52, 2.98).rotX(.12).box(0, 0, 0, .05, .3, .015, shade(k, .95)).pop(); }); g.mat = M.plank; g.box(0, .3, -2.1, .86, .05, .5, 0x8a6a42, { bottom: true }); return g; }
/** พายไม้ ปลายใบพายชี้ลง จุดหมุนอยู่ที่มือบน */
function paddle(): Geo { const g = new Geo(); g.mat = M.wood; g.rod([0, .1, 0], [0, -1.05, 0], .02, 0xb98a55, 6); g.box(0, -1.5, 0, .15, .48, .025, 0xc99a62, { tx: .7 }); g.box(0, .08, 0, .1, .05, .04, 0xa87a48); return g; }
/** เครื่องยนต์บนขาตั้งท้ายเรือ หางเหล็กยาวจุ่มน้ำ ด้ามคัดท้ายยื่นมาหน้า */
function tail(): Geo { const g = new Geo(); g.mat = M.metal; g.rod([0, -.32, 0], [0, .02, 0], .045, 0x5a6066, 6); g.box(0, 0, -.02, .32, .3, .46, 0xc8452c); g.box(0, .3, -.06, .24, .1, .3, 0x3a3f44); g.box(.2, .06, .02, .1, .2, .24, 0x8a9094); g.rod([0, .1, -.24], [0, -.78, -1.9], .026, 0x9aa2a6, 6); g.rod([0, .16, .2], [0, .24, .95], .02, 0x9aa2a6, 5); g.box(0, .21, .93, .05, .05, .16, 0x22262a); g.push().move(0, -.8, -1.93).rotX(-.48).box(0, -.1, 0, .05, .2, .02, 0xb8a05a).box(0, -.02, 0, .2, .05, .02, 0xb8a05a).pop(); return g; }

interface Hold { b: THREE.Mesh; p: THREE.Mesh; y: number; ph: number; foam: number }
export class Fleet {
  private m = new Map<number, Hold>();
  constructor(private v: View, private root: THREE.Object3D, private geo: (k: string, f: () => Geo) => THREE.BufferGeometry, private snd: Sound) {}
  reset(): void { for (const q of this.m.values()) q.b.removeFromParent(); this.m.clear(); }
  hide(): void { for (const q of this.m.values()) q.b.visible = false; }
  /** ที่นั่งบนเรือสำหรับวาดคน */
  seat(s: Sim, r: RP): { x: number; y: number; z: number; a: number; k: number } | null { const v = s.vehs.get(r.s.veh); if (!v || !isBoat(v.d.k)) return null; const st = VEHS[v.d.k].seats[r.s.seat] ?? [0, .3, 0], c = Math.cos(v.a), q = Math.sin(v.a), y = this.m.get(v.id)?.y ?? surface(s, v.x, v.z); return { x: v.x + st[0] * c + st[2] * q, y: y + st[1] - .47, z: v.z - st[0] * q + st[2] * c, a: v.a, k: r.s.seat ? 1 : 3 }; }
  /** หมาที่นั่งเรือมาด้วย: ที่ยืนบนกระดานท้องเรือของลำที่อยู่ใกล้ที่สุด */
  dog(x: number, z: number): THREE.Vector3 | undefined { let o: THREE.Vector3 | undefined, d = 4; for (const { b } of this.m.values()) { const k = (b.position.x - x) ** 2 + (b.position.z - z) ** 2; if (b.visible && k < d) { d = k; o = b.position; } } return o; }
  draw(s: Sim, r: RV, dt: number, far: number, wave: (x: number, z: number, r: number, k: number) => void): void {
    let q = this.m.get(r.id); if (far > 70) { if (q) q.b.visible = false; return; } const { v } = this, d = VEHS[r.d.k], oar = d.boat === 'oar', up = floats(s, r.x, r.z), to = up ? surface(s, r.x, r.z) - .02 + Math.min(.06, r.v * .01) : 0;
    if (!q) { const mk = (g: THREE.BufferGeometry): THREE.Mesh => { const m = new THREE.Mesh(g, v.terrain.mMain); m.receiveShadow = true; return m; }; q = { b: mk(this.geo(`b${d.id}${r.d.c}`, () => oar ? rowboat(r.d.c) : longtail(r.d.c))), p: mk(this.geo('bp' + d.id, () => oar ? paddle() : tail())), y: to, ph: 0, foam: 0 }; q.b.rotation.order = 'YXZ'; q.b.add(q.p); this.root.add(q.b); this.m.set(r.id, q); }
    const on = (r.s.fl & VF.engine) > 0, sp = r.v, man = r.d.seats[0] > 0, t = s.now, k = r.id * 1.7; q.y += (to - q.y) * Math.min(1, dt * 5); q.b.visible = true; q.b.material = q.p.material = v.terrain.mMain; q.b.castShadow = q.p.castShadow = v.q.dyn; q.b.position.set(r.x, q.y + (up ? Math.sin(t * 1.4 + k) * .012 : 0), r.z); q.b.rotation.set(up ? Math.sin(t * 1.1 + k) * .008 - Math.min(.03, sp * .006) : 0, r.a, up ? Math.sin(t * .9 + k * 2) * .022 + r.roll * .35 : .16);
    const row = oar && man && up && (sp > .12 || Math.abs(r.s.steer) > .2), old = q.ph; if (row) q.ph = (q.ph + dt * 3.6) % TAU;
    if (!oar) { q.p.position.set(0, .82, -2.72); q.p.rotation.set(up ? 0 : -.35, -r.s.steer * .5, 0, 'YXZ'); } else if (man && up) { const c = Math.sin(q.ph); q.p.position.set(.5, .78 - Math.max(0, -Math.cos(q.ph)) * .1, -.78 + c * .16); q.p.rotation.set(-c * .55, 0, .3 + Math.max(0, Math.cos(q.ph)) * .14, 'YXZ'); } else { q.p.position.set(.14, .36, .7); q.p.rotation.set(1.52, .05, 0, 'YXZ'); }
    const sn = Math.sin(r.a), cs = Math.cos(r.a), W = q.y + .04; if (row && old < 4.2 && q.ph >= 4.2) { this.snd.at('wade', r.x, r.z, .3, 20); this.drops(r.x + cs * .72 - sn * .9, W, r.z - sn * .72 - cs * .9, 4, .9); wave(r.x + cs * .8 - sn * .8, r.z - sn * .8 - cs * .8, 1.2, .8); }
    if (up && sp > .5) { wave(r.x - sn * d.hl * .7, r.z - cs * d.hl * .7, 1.3 + Math.min(2, sp * .3), Math.min(1, .3 + sp * .1)); q.foam += dt * Math.min(26, 3 + sp * 2.6); while (q.foam > 1) { q.foam -= 1; const e = Math.random() < .5 ? 1 : -1, b = Math.random() < .3 ? d.hl * .8 : -d.hl * .92, o = d.hw * (b > 0 ? .45 : .5); v.fx.spawn({ x: r.x + sn * b + cs * e * o, y: W, z: r.z + cs * b - sn * e * o, vx: cs * e * (.25 + sp * .07), vz: -sn * e * (.25 + sp * .07), drag: 1.2, s0: .07, s1: .22 + sp * .035, life: .9, r: .74, gg: .78, b: .76, a: .3, type: 0 }); } }
    if (!oar) { this.snd.engine(r.id, on, r.x, r.z, sp / d.top, 'moto'); if (on && up) { if (sp > 1 && Math.random() < dt * 30) this.drops(r.x - sn * 4.5, W, r.z - cs * 4.5, 2, 1.6); if (Math.random() < dt * 5) v.fx.spawn({ x: r.x - sn * 2.7, y: q.y + 1.1, z: r.z - cs * 2.7, vy: .4, s0: .08, s1: .4, life: 1, r: .45, gg: .45, b: .47, a: .16 }); } }
  }
  private drops(x: number, y: number, z: number, n: number, h: number): void { for (let i = 0; i < n; i++) this.v.fx.spawn({ x: x + (Math.random() - .5) * .3, y, z: z + (Math.random() - .5) * .3, vx: (Math.random() - .5) * 1.1, vy: h * (.7 + Math.random() * .8), vz: (Math.random() - .5) * 1.1, g: 9.8, s0: .035, s1: .02, life: .4, r: .7, gg: .76, b: .78, a: .8, type: 1 }); }
}
