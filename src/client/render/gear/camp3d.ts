/** สิ่งที่กลุ่ม camp วาดเองในฉาก: ตัวจมน้ำครึ่งตัวกับวงคลื่นตอนว่าย รอยเท้าเปียก กีตาร์บนตัก ตัวโน้ต และเสียงกีตาร์ของทุกคนที่อยู่ใกล้ */
import * as THREE from 'three';
import { surface } from '../../../shared/boat';
import { ACT3 } from '../../../shared/gear/acts';
import { GUITAR, SONG, deep, tentAt } from '../../../shared/gear/camp';
import { PF } from '../../../shared/net';
import { stringOf } from '../../gear/campsnd';
import { Fingers } from '../../gear/campsong';
import type { Scene } from '../../scene';
import type { RP } from '../../world';
import { PT } from '../fx';
import { itemGeo } from '../items3d';
import { STROKE_T } from './camppose';
import type { Doll, Part3 } from './index';

const R = Math.random;
/** ผิวน้ำอยู่เหนือปลายเท้ากี่เมตรเมื่อลอยตัว */
const SINK = 1.24;
/** คนหนึ่งคนในน้ำ: y = ความสูงที่วาดอยู่ in = อยู่ในน้ำ wet = เหลือรอยเท้าเปียกอีกกี่วินาที foot = ก้าวล่าสุด arm = รอบแขนล่าสุด ring = อีกกี่วินาทีมีวงคลื่น */
interface Swimmer { y: number; in: boolean; wet: number; foot: number; arm: number; ring: number; seen: number }
/** กีตาร์บนตักเทียบกับตัวคนที่นั่งขัดสมาธิ (คู่กับมุมแขนใน camppose.ts) และสีของตัวโน้ต */
const LAP = new THREE.Matrix4().set(.3344, .9188, -.2097, .165, -.8811, .3838, .2764, .445, .3344, .0924, .9379, .25, 0, 0, 0, 1), HUE = [[1, .72, .3], [1, .5, .38], [.62, .88, .5], [.5, .78, .95]];

export class Camp3 implements Part3 {
  private wet = new Map<number, Swimmer>(); private dt = 0; private n = 0; private fingers = new Fingers(); private lutes: THREE.Mesh[] = []; private used = 0; /** ตัวโน้ตที่รอลอยขึ้นให้ตรงกับเสียง [อีกกี่วินาที, คนเล่น, สี] */ private soon: [number, number, number][] = [];
  constructor(private sc: Scene) {}
  reset(): void { this.wet.clear(); this.fingers.clear(); this.soon.length = 0; for (const m of this.lutes) m.removeFromParent(); this.lutes.length = this.used = 0; }
  draw(dt: number): void { this.dt = dt; this.n++; for (const m of this.lutes) m.visible = false; this.used = 0; this.music(dt); if (this.n % 64 === 0) for (const [k, q] of this.wet) if (this.n - q.seen > 200) this.wet.delete(k); }
  doll(r: RP, me: boolean, act: number, d: Doll): void { if (r.s.veh) return; if (act === ACT3.strum) this.lap(d); if (r.s.up) return; if (r.s.fl & PF.sleep) this.nap(r, d); else this.float(r, me, d); }
  /** หลับในเต็นท์: นอนบนที่นอนข้างใน ไม่ใช่บนหลังคา */
  private nap(r: RP, d: Doll): void { if (!tentAt(this.sc.v.w, r.s.x, r.s.z)) return; d.x = r.s.x; d.z = r.s.z; d.a = r.s.a; d.y = .1; d.shade = 0; }

  // ───────── กีตาร์ ─────────
  private lap(d: Doll): void {
    const { sc } = this; let m = this.lutes[this.used]; if (!m) { m = new THREE.Mesh(sc.geo('i' + GUITAR, () => itemGeo(GUITAR)), sc.v.terrain.mMain); m.matrixAutoUpdate = false; m.receiveShadow = true; sc.root.add(m); this.lutes.push(m); } this.used++; d.hold = 0; d.speed = 0; m.visible = true; m.material = sc.v.terrain.mMain; m.castShadow = sc.v.q.dyn; m.matrix.makeRotationY(d.a).setPosition(d.x, d.y, d.z).multiply(LAP); m.matrixWorldNeedsUpdate = true;
  }
  private at(id: number): { x: number; z: number; a: number } | undefined { const { s } = this.sc; return id === s.id ? s : s.pls.get(id); }
  private music(dt: number): void {
    const { sc } = this, s = sc.s, S = sc.snd, songs = s.kit.camp.songs; if (!songs.size) { if (this.soon.length) this.soon.length = 0; return; }
    this.fingers.step(songs, s.server, (id, q, wait) => { const p = this.at(id); if (!p) return; const D = Math.hypot(p.x - S.x, p.z - S.z); if (D > SONG.hear) return; const [n, rate] = stringOf(q.k); S.play(n, q.v * .56 * (1 - D / SONG.hear) ** 1.35, D > .6 ? S.pan(p.x, p.z) : 0, wait, rate); if (q.lead && this.soon.length < 24) this.soon.push([wait, id, q.k & 3]); });
    for (let i = this.soon.length - 1; i >= 0; i--) { const q = this.soon[i]; if ((q[0] -= dt) > 0) continue; this.soon.splice(i, 1); const p = this.at(q[1]); if (!p) continue; const c = HUE[q[2]], sn = Math.sin(p.a), cs = Math.cos(p.a), k = (R() - .5) * .5; sc.v.fx.spawn({ x: p.x + sn * .3 + cs * k, y: sc.v.w.groundY(p.x, p.z) + .55, z: p.z + cs * .3 - sn * k, vx: cs * k * .8 + (R() - .5) * .2, vy: .75 + R() * .3, vz: -sn * k * .8 + (R() - .5) * .2, s0: .13, s1: .05, life: 1.6, r: c[0] * .85, gg: c[1] * .85, b: c[2] * .85, a: .95, add: 1 }); }
  }

  // ───────── ว่ายน้ำ ─────────
  private float(r: RP, me: boolean, d: Doll): void {
    const { sc, dt } = this, on = deep(sc.v.w, d.x, d.z); let q = this.wet.get(r.id); if (!q) { if (!on) return; this.wet.set(r.id, q = { y: d.y, in: false, wet: 0, foot: 0, arm: 0, ring: 0, seen: 0 }); } const fresh = this.n - q.seen > 3; q.seen = this.n;
    const F = sc.v.fx, S = sc.snd, far = Math.hypot(d.x - S.x, d.z - S.z) > 40; if (on) {
      const top = surface(sc.s, d.x, d.z), t = sc.now + r.id * 1.7, sn = Math.sin(d.a), cs = Math.cos(d.a); if (!q.in) { q.in = true; if (fresh) q.y = top - SINK; else { this.drops(d.x, top, d.z, 16, 2.1, .7); this.ring(d.x, top, d.z, .3, 2.6, 1.3, .6); S.at('campdive', d.x, d.z, me ? .5 : .42, 24); } }
      q.wet = 9; q.y += (top - SINK + Math.sin(t * 1.9) * .025 - q.y) * (1 - Math.exp(-dt * 7)); d.y = q.y; d.shade = 0; if (far) return; const go = d.speed > .3; q.ring -= dt; if (q.ring <= 0) { q.ring = go ? .42 : 1.15; this.ring(d.x - sn * .1, top, d.z - cs * .1, .28, go ? 1.7 : 2, go ? 1.2 : 1.9, go ? .5 : .36); }
      const u = Math.floor(t / STROKE_T + .42); if (u !== q.arm) { q.arm = u; if (go) { for (const s of [-1, 1]) this.drops(d.x + sn * .42 + cs * s * .5, top, d.z + cs * .42 - sn * s * .5, 3, 1, .22); this.drops(d.x - sn * .95, top, d.z - cs * .95, 4, 1.2, .3); } }
      if (go && R() < dt * 12) F.spawn({ x: d.x - sn * (.3 + R() * .8) + (R() - .5) * .5, y: top + .03, z: d.z - cs * (.3 + R() * .8) + (R() - .5) * .5, vx: -sn * .25, vz: -cs * .25, drag: 1.1, s0: .07, s1: .26, life: 1.1, r: 1, gg: 1.08, b: 1.06, a: .4, type: PT.smoke }); S.loop('swim', 'swim' + r.id, d.x, d.z, go ? .3 : .13, go ? 1 : .8, 20); return;
    }
    if (q.in) { q.in = false; if (!fresh) { S.at('campout', d.x, d.z, .4, 18); this.drops(d.x, d.y + .9, d.z, 14, .5, .4); } } if (q.y < d.y - .02) { q.y += (d.y - q.y) * (1 - Math.exp(-dt * 9)); d.y = q.y; } if (q.wet <= 0 || far) return; q.wet -= dt; const w = Math.min(1, q.wet / 5);
    if (R() < dt * 16 * w) F.spawn({ x: d.x + (R() - .5) * .4, y: d.y + .3 + R() * .9, z: d.z + (R() - .5) * .4, g: 9.8, s0: .03, s1: .02, life: .35, r: .62, gg: .74, b: .8, a: .75, type: PT.dot }); const foot = Math.floor((me ? sc.s.ph : r.ph) / Math.PI);
    if (foot !== q.foot) { q.foot = foot; if (d.speed > .3) { const s = foot & 1 ? .1 : -.1; F.decal(d.x + Math.cos(d.a) * s, d.y, d.z - Math.sin(d.a) * s, .3, 2, .34 * w, d.a); S.at('campwet', d.x, d.z, .16 * w, 11); } }
  }
  /** หยดน้ำกระเซ็น n หยด สูงราว h กระจายกว้าง w */
  private drops(x: number, y: number, z: number, n: number, h: number, w: number): void { const F = this.sc.v.fx; for (let i = 0; i < n; i++) F.spawn({ x: x + (R() - .5) * w, y: y + .03, z: z + (R() - .5) * w, vx: (R() - .5) * 1.3 * w * 2, vy: h * (.6 + R() * .8), vz: (R() - .5) * 1.3 * w * 2, g: 9.8, s0: .042, s1: .022, life: .3 + h * .12, r: .7, gg: .78, b: .8, a: .85, type: PT.dot }); }
  private ring(x: number, y: number, z: number, s0: number, s1: number, life: number, a: number): void { this.sc.v.fx.spawn({ x, y: y + .025, z, s0, s1, life, r: 1.25, gg: 1.35, b: 1.35, a, type: PT.ring }); }
}
