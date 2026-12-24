/** สิ่งที่กลุ่ม blast วาดเองในฉาก: นาฬิกาปลุก แท่งระเบิดที่ชนวนกำลังไหม้ และแรงระเบิด */
import * as THREE from 'three';
import { clamp, lerp } from '../../../shared/const';
import { BLAST_R, FUSE, bellAt } from '../../../shared/gear/blast';
import { T, def } from '../../../shared/items';
import type { Scene } from '../../scene';
import type { RP } from '../../world';
import { Geo } from '../geo';
import { WICK, bundle, clockBody } from './blastshapes';
import type { Doll, Fx, Part3 } from './index';

/** นาฬิกาและแท่งระเบิดที่วางไว้ขยายให้เห็นชัดบนจอมือถือ */
const CLOCK_K = 2, STICK_K = 1.9, TAU = Math.PI * 2, rnd = (a: number, b: number): number => a + Math.random() * (b - a);
export class Blast3 implements Part3 {
  private pool: THREE.Mesh[] = []; private beat = 0; private wave = 0; /** คนที่กำลังใช้คีม → วาดคีมในมือถึงเวลาไหน */ private snips = new Map<number, number>();
  private poolB: THREE.Mesh[] = []; private lit = 0; private beam = 0; private warn = 0; /** แท่งที่กำลังลอยอยู่หลังขว้าง (ตัวแท่งฉากหลักวาดให้ ตรงนี้วาดประกายไฟ) */ private fly: { x0: number; z0: number; x1: number; z1: number; t: number; d: number }[] = [];
  constructor(private sc: Scene) {}
  draw(dt: number): void { this.clocks(dt); this.sticks(dt); }
  reset(): void { for (const m of [...this.pool, ...this.poolB]) m.removeFromParent(); this.pool = []; this.poolB = []; this.fly = []; this.snips.clear(); }
  doll(r: RP, _me: boolean, _act: number, d: Doll): void { const t = this.snips.get(r.id); if (t === undefined) return; if (t > this.sc.s.now) d.hold = T('cutter'); else this.snips.delete(r.id); }
  event(m: Fx): boolean {
    if (m.t === 'dyn') { this.burst(m); return true; } if (m.t === 'fuse') { this.sc.snd.at('ignite', m.x, m.z, .55, 18, 1.25); return true; } if (m.t === 'throw') { if (def(m.i ?? 0).throws === 'blast') { const L = m.l ?? [m.x, m.z]; this.fly.push({ x0: m.x, z0: m.z, x1: L[0], z1: L[1], t: 0, d: m.b ?? .6 }); } return false; }
    const { sc } = this, F = sc.v.fx, x = m.x, z = m.z, y = sc.v.w.groundY(x, z);
    if (m.t === 'aclkx') { F.chips(x, y + .2, z, 0xc8322a, 9); F.chips(x, y + .2, z, 0xd2a64a, 9); this.sparks(x, y + .2, z, 8); F.puff(x, y + .2, z, [.5, .48, .42], 3, .3); } else if (m.t === 'aclkhit') this.sparks(x, y + .25, z, 4);
    else if (m.t === 'snip') { if (m.p) this.snips.set(m.p, sc.s.now + 1); this.sparks(x, y + .5 + Math.random() * .6, z, 2); } else if (m.t === 'snipx') { F.chips(x, y + .9, z, 0x9aa3a6, 9); F.puff(x, y + .1, z, [.5, .46, .38], 3, .5); } else if (m.t === 'snipk') { F.chips(x, y + 1, z, 0xd2a64a, 4); this.sparks(x, y + 1, z, 5); }
    return false;
  }
  private sparks(x: number, y: number, z: number, n: number): void { for (let i = 0; i < n; i++) this.sc.v.fx.spawn({ x, y, z, vx: (Math.random() - .5) * 4, vy: 1 + Math.random() * 2.5, vz: (Math.random() - .5) * 4, g: 9.8, s0: .04, s1: .02, life: .45, r: 4, gg: 2.4, b: .8, add: 1, type: 1, floor: y - .2 }); }

  // ───────── นาฬิกาปลุก ─────────
  /** เดินติ๊กเบา ๆ ให้ได้ยินใกล้ตัว ตอนดังตัวเรือนสั่นและมีวงคลื่นเสียงที่พื้น */
  private clocks(dt: number): void {
    const { sc } = this, { s, v, snd } = sc, now = s.server, t = Math.floor(now / 500), tick = t !== this.beat, wave = (this.wave -= dt) <= 0; this.beat = t; if (wave) this.wave = .42; let n = 0;
    for (const c of s.kit.blast.clocks()) {
      const b = bellAt(c.bell, now), d = Math.hypot(c.x - sc.focus.x, c.z - sc.focus.z), y = v.w.groundY(c.x, c.z); if (b === 2) snd.loop('aclock', 'ak' + c.id, c.x, c.z, .95, 1, 46); else if (b === 1 && tick) snd.at('aclktick', c.x, c.z, .32, 7, t & 1 ? 1 : .84); if (d > 38) continue;
      let m = this.pool[n]; if (!m) { m = new THREE.Mesh(); m.receiveShadow = true; m.scale.setScalar(CLOCK_K); sc.root.add(m); this.pool.push(m); } n++; m.geometry = sc.geo('aclock', () => { const g = new Geo(); clockBody(g, 0xc8322a, 0xf2ead8); return g; }); m.material = v.terrain.mMain; m.castShadow = v.q.dyn; m.visible = true;
      const q = -c.r * Math.PI / 2; if (b !== 2) { m.position.set(c.x, y, c.z); m.rotation.set(0, q, 0); continue; } const k = s.now * 47 + c.id; m.position.set(c.x + Math.sin(k) * .016, y + Math.abs(Math.sin(k * .63)) * .05, c.z + Math.cos(k * 1.31) * .016); m.rotation.set(0, q + Math.sin(k * .9) * .16, Math.sin(k) * .15);
      if (wave) v.fx.spawn({ x: c.x, y: y + .07, z: c.z, s0: .3, s1: 3.4, life: .8, r: 1.9, gg: .75, b: .35, add: 1, type: 4, a: .5 });
    }
    for (let i = n; i < this.pool.length; i++) this.pool[i].visible = false;
  }

  // ───────── แท่งระเบิด ─────────
  /** ประกายไฟที่ปลายชนวน */
  private wick(x: number, y: number, z: number, n: number): void {
    const F = this.sc.v.fx; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, w = rnd(.5, 2.2); F.spawn({ x, y, z, vx: Math.sin(a) * w, vy: rnd(.8, 2.8), vz: Math.cos(a) * w, g: 7, s0: rnd(.035, .07), s1: .01, life: rnd(.18, .42), r: 5.4, gg: rnd(2.6, 4), b: 1, add: 1, type: 1, floor: y - .15 }); }
    if (Math.random() < n * .16) F.spawn({ x, y: y + .05, z, vx: .12, vy: .55, vz: .04, s0: .08, s1: .5, life: 1.1, r: .5, gg: .49, b: .47, a: .3, vr: .5 });
  }
  /** แท่งที่ตกแล้วกลิ้งไปหยุด ชนวนไหม้ วงแดงที่พื้นบอกระยะอันตราย กะพริบถี่ขึ้นเมื่อใกล้ระเบิด */
  private sticks(dt: number): void {
    const { sc } = this, { s, v, snd } = sc, L = s.kit.blast.fuses; if (!L.size && !this.fly.length) { if (this.poolB.length && this.poolB[0].visible) for (const m of this.poolB) m.visible = false; return; }
    this.lit += dt * 42; const n = Math.floor(this.lit); this.lit -= n; const light = (this.beam -= dt) <= 0, warn = (this.warn -= dt) <= 0; if (light) this.beam = .11; let i = 0, soon = 9;
    for (let j = this.fly.length - 1; j >= 0; j--) { const f = this.fly[j]; f.t += dt; const e = f.t / f.d; if (e >= 1) { this.fly.splice(j, 1); continue; } const x = lerp(f.x0, f.x1, e), z = lerp(f.z0, f.z1, e); this.wick(x, 1.5 * (1 - e) + Math.sin(e * Math.PI) * (1 + f.d) + .15, z, n); if (light) sc.light(x, z, 4.5, [1.5, .75, .3], .16); }
    for (const f of L.values()) {
      const left = f.end - s.now; if (left < -1.5) { L.delete(f.id); continue; } const e = clamp((s.now - f.t) / .65, 0, 1), o = 1 - (1 - e) ** 2, x = lerp(f.x0, f.x, o), z = lerp(f.z0, f.z, o), far = Math.hypot(x - sc.focus.x, z - sc.focus.z), dx = f.x - f.x0, dz = f.z - f.z0, D = Math.hypot(dx, dz), y = v.w.groundY(x, z) + .1 + Math.abs(Math.sin(e * TAU)) * .24 * (1 - e) * Math.min(1, D * 3), a = D > .05 ? Math.atan2(dx, dz) : f.id * 2.4;
      snd.loop('fuse', 'dy' + f.id, x, z, .9, 1 + .28 * (1 - clamp(left / FUSE, 0, 1)), 26); soon = Math.min(soon, left); if (far > 40) continue;
      let m = this.poolB[i]; if (!m) { m = new THREE.Mesh(); m.receiveShadow = true; m.scale.setScalar(STICK_K); m.rotation.order = 'YXZ'; sc.root.add(m); this.poolB.push(m); } i++; m.geometry = sc.geo('dynlit', () => { const g = new Geo(); bundle(g, 0xb8322a, 0xd8c8a0); return g; }); m.material = v.terrain.mMain; m.castShadow = v.q.dyn; m.visible = true; m.position.set(x, y, z); m.rotation.set((1 - o) * D * -9, a, Math.PI / 2);
      const w = WICK * STICK_K, tx = x - Math.cos(a) * w, tz = z + Math.sin(a) * w; this.wick(tx, y + .03, tz, n); v.fx.glow(tx, y + .05, tz, rnd(.5, .75), [2.4, 1.3, .45], .75); if (light) sc.light(tx, tz, 5.5, [1.9, .95, .35], .17);
      if (warn) v.fx.spawn({ x: f.x, y: v.w.groundY(f.x, f.z) + .07, z: f.z, s0: BLAST_R * 2.5, s1: BLAST_R * 2.5, life: .5, r: 2.6, gg: .2, b: .1, a: .55, type: 4 });
    }
    if (warn) this.warn = soon < 1.2 ? .2 : soon < 2.5 ? .38 : .62; for (let q = i; q < this.poolB.length; q++) this.poolB[q].visible = false;
  }
  /** แรงระเบิด: ลูกไฟกับเสียงใกล้ใช้ของเดิม เพิ่มแสงวาบ วงฝุ่น เศษดินเศษปูน ควันลอยสูง และเสียงไกลที่มาช้ากว่าภาพ */
  private burst(m: Fx): void {
    const { sc } = this, { v, snd } = sc, F = v.fx, { x, z } = m, y = v.w.groundY(x, z), far = Math.hypot(x - sc.focus.x, z - sc.focus.z), pan = snd.pan(x, z), q = v.q.near > 12 ? 1 : .6; if (far < 110) sc.event({ k: 'fx', t: 'boom', x, z });
    if (far < 60) snd.play('blastn', (1 - far / 60) ** 1.3, pan, far / 340); if (far > 22) snd.play('blastf', .95 * Math.min(1, (far - 22) / 26) * (1 - far / 230) ** 1.2, pan, far / 340, 1, true); if (far > 60) return;
    sc.light(x, z, 30, [7, 4.4, 2.2], .34); F.spawn({ x, y: y + .7, z, s0: 10, s1: 2, life: .15, r: 7, gg: 5.4, b: 3.6, add: 1, type: 5 }); F.spawn({ x, y: y + .08, z, s0: 1.5, s1: 17, life: .34, r: 2.6, gg: 2.2, b: 1.7, a: .6, add: 1, type: 4 }); F.decal(x, y, z, 2.7, 2, 1);
    for (let i = 0; i < 26 * q; i++) { const a = Math.random() * TAU, w = rnd(5, 10); F.spawn({ x: x + Math.sin(a) * .5, y: y + rnd(.15, .5), z: z + Math.cos(a) * .5, vx: Math.sin(a) * w, vy: rnd(.1, .9), vz: Math.cos(a) * w, drag: 3, s0: rnd(.4, .8), s1: rnd(1.7, 2.8), life: rnd(1.1, 2.2), r: .5, gg: .45, b: .37, a: .5, vr: rnd(-.6, .6) }); }
    for (let i = 0; i < 26 * q; i++) { const a = Math.random() * TAU, w = rnd(1.5, 6), c = rnd(.1, .36); F.spawn({ x, y: y + .3, z, vx: Math.sin(a) * w, vy: rnd(3.5, 9.5), vz: Math.cos(a) * w, g: 9.8, s0: rnd(.07, .19), s1: .07, life: rnd(1.1, 2), r: c * 1.12, gg: c, b: c * .84, type: 3, vr: 9, floor: y + .03 }); }
    for (let i = 0; i < 24 * q; i++) { const a = Math.random() * TAU, w = rnd(4, 11); F.spawn({ x, y: y + .5, z, vx: Math.sin(a) * w, vy: rnd(1, 8), vz: Math.cos(a) * w, g: 8, drag: .8, s0: .07, s1: .01, life: rnd(.4, 1), r: 5, gg: 2.2, b: .5, add: 1, type: 1, floor: y + .02 }); }
    for (let i = 0; i < 9 * q; i++) F.spawn({ x: x + rnd(-.8, .8), y: y + .7 + i * .22, z: z + rnd(-.8, .8), vx: .25, vy: rnd(1.2, 2.7), vz: .1, drag: .35, s0: 1, s1: rnd(3.2, 4.6), life: rnd(3, 5), r: .2, gg: .19, b: .175, a: .42, vr: rnd(-.3, .3) });
    const H = m.l ?? []; for (let i = 0; i + 1 < H.length; i += 2) for (const h of [.4, 1.1, 1.8]) { F.puff(H[i], y + h, H[i + 1], [.62, .56, .48], Math.round(5 * q), 1.1); F.chips(H[i], y + h, H[i + 1], h > 1 ? 0xa85a40 : 0xb9b1a2, Math.round(7 * q)); }
  }
}
