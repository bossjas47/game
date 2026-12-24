/** สิ่งที่กลุ่ม hunt วาดเองในฉาก */
import * as THREE from 'three';
import { ACT, TOWER_H, clamp } from '../../../shared/const';
import { ACT3 } from '../../../shared/gear/acts';
import { BOLT, SPRAY } from '../../../shared/gear/hunt';
import { T, def } from '../../../shared/items';
import type { Scene } from '../../scene';
import type { RP } from '../../world';
import { Geo } from '../geo';
import { TANK_H, boltGeo, bowGeo, spotGeo, tankGeo } from './huntshapes';
import type { Doll, Fx, Part3 } from './index';

const XB = T('crossbow'), BT = T('bolt'), EX = T('exting'), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** ลูกหน้าไม้ที่กำลังบิน */
interface Dart { m: THREE.Mesh; x: number; y: number; z: number; dx: number; dy: number; dz: number; t: number; d: number; wall: boolean }

/** คนที่กำลังพ่นถังดับเพลิง: ปากพ่น ทิศ และระยะที่ผงไปได้ก่อนชนกำแพง */
interface Jet { x: number; y: number; z: number; a: number; t: number; far: number; farT: number; n: number; low: number }

export class Hunt3 implements Part3 {
  private jets = new Map<number, Jet>(); private ang = 0; private act = 0; /** กำลังเหวี่ยงถังทุบ */ private swing = false;
  private darts: Dart[] = []; private spare: THREE.Mesh[] = []; /** หน้าไม้ของคนอื่นที่ยิงไปแล้ว: เริ่มขึ้นสายเมื่อไร (0 = ยังไม่เริ่ม) */ private empty = new Map<number, number>(); /** คนที่กำลังจะวาดของในมือให้ */ private who = 0; private mine = false; private lie: [number, number, number][] = []; private lieT = 0;
  constructor(private sc: Scene) {}

  // ───────── หน้าไม้ ─────────
  private bolt(): THREE.BufferGeometry { return this.sc.geo('xbolt', () => { const g = new Geo(); boltGeo(g, 1.7); return g; }); }
  /** รูปหน้าไม้: 0 สายหย่อน 1 ดึงครึ่งทาง 2 ขึ้นสายแล้ว 3 มีลูกวางอยู่ */
  private bow(k: number): THREE.BufferGeometry { return this.sc.geo('xbow' + k, () => { const g = new Geo(), m = def(XB).m; bowGeo(g, m[1] as number, m[2] as number, [0, .5, 1, 1][k], k === 3); return g; }); }
  /** ขึ้นสายไปถึงไหนแล้ว q = 0–1 */
  private stage(q: number): number { return q < .22 ? 0 : q < .5 ? 1 : q < .82 ? 2 : 3; }
  doll(r: RP, me: boolean, act: number, d: Doll): void {
    const s = this.sc.s; this.who = r.id; this.mine = me; this.act = act; if (d.hold === EX) { this.ang = d.a; this.swing = me ? s.act === ACT.swing2 : r.act === ACT.swing2 && s.now - r.actT < r.actD; }
    if (act !== ACT3.spray) return; let j = this.jets.get(r.id); if (!j) this.jets.set(r.id, j = { x: 0, y: 0, z: 0, a: 0, t: 0, far: 1, farT: 0, n: 0, low: 0 }); j.a = d.a; j.t = s.now; j.x = d.x + Math.sin(d.a) * .6; j.z = d.z + Math.cos(d.a) * .6; j.y = d.y + .95;
  }
  grip(m: THREE.Mesh, t: number): void {
    if (t === EX) { this.tank(m); return; } if (t !== XB) return; const s = this.sc.s, now = s.now; let k = 3; if (this.mine) { if (!(s.held?.c ?? 0)) k = s.act === ACT.reload ? this.stage((now - s.actT) / s.actD) : 0; } else { const e = this.empty.get(this.who); if (e !== undefined) { k = e ? this.stage((now - e) / 1.9) : 0; if (k === 3) this.empty.delete(this.who); } } m.geometry = this.bow(k);
  }
  /** ลูกบินจากหน้าไม้ไปจุดที่หยุด */
  private loose(m: Fx): void {
    const { sc } = this, { s, v } = sc, me = m.p === s.id, r = s.pls.get(m.p ?? 0), a = m.a ?? 0, X = me ? s.x : r?.x ?? m.x, Z = me ? s.z : r?.z ?? m.z, up = me ? s.up > 0 : !!r?.s.up, L = m.l ?? []; if (L.length < 2) return; const x = X + Math.sin(a) * .7, z = Z + Math.cos(a) * .7, y = v.w.groundY(X, Z) + 1.36 + (up ? TOWER_H : 0), dx = L[0] - x, dz = L[1] - z, n = Math.hypot(dx, dz) || .01, far = n > def(XB).gun!.range * .93, y1 = v.w.groundY(L[0], L[1]) + (far ? .06 : 1.05);
    let q = this.spare.pop(); if (!q) { q = new THREE.Mesh(this.bolt(), v.terrain.mMain); q.frustumCulled = false; } q.material = v.terrain.mMain; q.quaternion.setFromUnitVectors(UP, V.set(dx, y1 - y, dz).normalize()); q.position.set(x, y, z); sc.root.add(q); this.darts.push({ m: q, x, y, z, dx, dy: y1 - y, dz, t: 0, d: Math.max(.04, n / BOLT.v), wall: !far });
  }
  private fly(dt: number): void {
    const F = this.sc.v.fx; for (let i = this.darts.length - 1; i >= 0; i--) {
      const q = this.darts[i], a = q.t / q.d; q.t += dt; const b = Math.min(1, q.t / q.d), n = Math.min(9, Math.ceil((b - a) * q.d * BOLT.v / .26)); for (let j = 0; j < n; j++) { const k = a + (b - a) * (j + .5) / n; F.spawn({ x: q.x + q.dx * k, y: q.y + q.dy * k, z: q.z + q.dz * k, s0: .05, s1: .015, life: .15, r: .95, gg: .92, b: .84, a: .42, type: 1 }); }
      if (b >= 1) { q.m.removeFromParent(); this.spare.push(q.m); this.darts.splice(i, 1); const x = q.x + q.dx, z = q.z + q.dz; this.sc.snd.at('boltin', x, z, q.wall ? .5 : .3, 20, q.wall ? 1 : .8); F.puff(x, q.y + q.dy, z, [.52, .46, .36], 2, .2); continue; } q.m.position.set(q.x + q.dx * b, q.y + q.dy * b, q.z + q.dz * b);
    }
  }
  /** ถือหน้าไม้อยู่ ลูกที่ตกแถวนี้มีประกายจาง ๆ ให้เดินไปเก็บถูก */
  private glint(dt: number): void {
    const { s, v } = this.sc; if (s.dead || s.held?.t !== XB) return; this.lieT -= dt; if (this.lieT < 0) { this.lieT = .4; this.lie.length = 0; for (const i of s.items.values()) if (i.t === BT && Math.abs(i.x - s.x) < 16 && Math.abs(i.z - s.z) < 16 && this.lie.length < 10) this.lie.push([i.x, i.z, i.u]); }
    for (const [x, z, u] of this.lie) { const k = (.5 + .5 * Math.sin(s.now * 3 + u)) ** 2 * clamp((16 - Math.hypot(x - s.x, z - s.z)) / 5, 0, 1); v.fx.glow(x, v.w.groundY(x, z) + .3, z, .42, [1.4, .75, .4], .08 + k * .2); }
  }

  // ───────── ถังดับเพลิง ─────────
  /** ถังห้อยตั้งตรงจากมือ ไม่เอียงตามแขน ยกเว้นตอนเหวี่ยงทุบ */
  private tank(m: THREE.Mesh): void {
    const k = this.swing ? 2 : this.act === ACT3.spray ? 1 : 0; m.geometry = this.sc.geo('xtank' + k, () => { const g = new Geo(), d = def(EX).m; g.push(); if (k === 2) g.rotX(Math.PI); g.move(0, -TANK_H, -.03); tankGeo(g, d[1] as number, d[2] as number, k === 1); g.pop(); return g; }); if (k === 2) return;
    const e = m.matrix.elements, x = e[12], y = e[13], z = e[14]; m.matrix.makeRotationY(this.ang).setPosition(x, y, z); if (k) { const j = this.jets.get(this.who); if (j) { j.x = x + Math.sin(this.ang) * .36; j.z = z + Math.cos(this.ang) * .36; j.y = y - .06; } }
  }
  /** ผงสีขาวพุ่งออกจากปากพ่น บานออก แล้วค่อย ๆ ตกลงพื้น */
  private spray(dt: number): void {
    const { s, v, snd } = this.sc, F = v.fx, w = s.w, R = Math.random; for (const [id, j] of this.jets) {
      if (s.now - j.t > .12) { this.jets.delete(id); continue; } if (Math.hypot(j.x - s.x, j.z - s.z) > 34) continue; const dx = Math.sin(j.a), dz = Math.cos(j.a); snd.loop('spray', 'spray' + id, j.x, j.z, .6, 1, 26);
      if (s.now > j.farT) { j.farT = s.now + .1; const x = j.x - dx * .5, z = j.z - dz * .5; let q = .5; while (q < SPRAY.r + .4 && w.reach(x, z, x + dx * q, z + dz * q)) q += .5; j.far = clamp((q - .6) / SPRAY.r, .06, 1); }
      const y = v.w.groundY(j.x, j.z); j.n += dt * (v.q.dyn ? 64 : 42); while (j.n > 1) {
        j.n--; const a = j.a + (R() - R()) * SPRAY.half * .95, sp = (6.8 + R() * 3.6) * j.far, c = .84 + R() * .14, u = R() * dt, e = Math.exp(-2.1 * u), q = sp * (1 - e) / 2.1, vx = Math.sin(a), vz = Math.cos(a); // กระจายจุดเกิดตามเวลาในเฟรม เครื่องช้าภาพก็ยังต่อเนื่อง
        F.spawn({ x: j.x + vx * q, y: j.y, z: j.z + vz * q, vx: vx * sp * e, vy: (R() - .42) * 1.1, vz: vz * sp * e, drag: 2.1, g: .55, s0: .14, s1: .85 + R() * .6, t: u, life: .95 + R() * .7, r: c, gg: c * 1.01, b: c * 1.04, a: .58, type: 0, vr: R() - .5, floor: y + .08 });
      }
      if (R() < dt * 30) F.spawn({ x: j.x, y: j.y, z: j.z, vx: dx * 9 * j.far, vz: dz * 9 * j.far, drag: 3, s0: .06, s1: .34, life: .24, r: .97, gg: .98, b: 1, a: .8, type: 0 });
      j.low += dt; if (j.low > .12) { j.low = 0; const q = (1.2 + R() * 2.9) * j.far, b = j.a + (R() - .5) * .8; F.spawn({ x: j.x + Math.sin(b) * q, y: y + .14, z: j.z + Math.cos(b) * q, vx: dx * .3, vy: .04, vz: dz * .3, s0: .35, s1: 1.35, life: 2.1 + R() * .8, r: .82, gg: .83, b: .86, a: .17, type: 0, vr: .2 }); }
    }
  }

  // ───────── ลายแทง ─────────
  /** จุดขุดที่อยู่ใกล้: กองดินกับไม้ไขว้ มีได้ไม่เกินจำนวนจุดในห้อง */ private digs = new Map<number, THREE.Mesh>(); private digT = 0;
  private mounds(dt: number): void {
    const { s, v, root } = this.sc, S = s.kit.hunt.spots; if (!S.length && !this.digs.size) return; if ((this.digT -= dt) < 0) { this.digT = .4; for (const [id, m] of this.digs) if (!S.some(q => q.id === id && Math.hypot(q.x - s.x, q.z - s.z) < 52)) { m.removeFromParent(); this.digs.delete(id); } for (const q of S) { if (this.digs.has(q.id) || Math.hypot(q.x - s.x, q.z - s.z) > 46) continue; const m = new THREE.Mesh(this.sc.geo('xspot', () => { const g = new Geo(); spotGeo(g); return g; }), v.terrain.mMain); m.position.set(q.x, v.w.groundY(q.x, q.z), q.z); m.rotation.y = q.id * 1.7 % 6.28; m.receiveShadow = true; root.add(m); this.digs.set(q.id, m); } }
    for (const m of this.digs.values()) { m.material = v.terrain.mMain; m.castShadow = v.q.dyn; const d = Math.hypot(m.position.x - s.x, m.position.z - s.z); if (d > 2.4 && d < 26) v.fx.glow(m.position.x, m.position.y + .45, m.position.z, .9, [1.5, .8, .35], (.07 + .12 * (.5 + .5 * Math.sin(s.now * 2.4)) ** 2) * clamp((26 - d) / 6, 0, 1)); }
  }

  draw(dt: number): void { if (this.darts.length) this.fly(dt); if (this.jets.size) this.spray(dt); this.glint(dt); this.mounds(dt); }
  event(m: Fx): boolean {
    const { s, snd, v } = this.sc; switch (m.t) {
      case 'shot': if (m.i !== XB) return false; if (m.p !== s.id && m.p !== undefined) this.empty.set(m.p, 0); snd.at('bow', m.x, m.z, .7, 18); this.loose(m); return true;
      case 'reload': { const me = m.p === s.id; if ((me ? s.held?.t : s.pls.get(m.p ?? 0)?.s.held) !== XB) return false; if (!me) this.empty.set(m.p!, s.now); snd.at('bowload', m.x, m.z, .55, 13); return true; }
      case 'fizz': { const y = v.w.groundY(m.x, m.z); for (let i = 0; i < 9; i++) v.fx.spawn({ x: m.x + (Math.random() - .5) * 1.6, y: y + .1 + Math.random() * .3, z: m.z + (Math.random() - .5) * 1.6, vx: (Math.random() - .5) * .5, vy: .5 + Math.random() * .7, vz: (Math.random() - .5) * .5, drag: .5, s0: .3, s1: 1.2 + Math.random() * .6, life: 1.3 + Math.random() * .9, r: .74, gg: .75, b: .78, a: .3, type: 0, vr: .3 }); v.fx.decal(m.x, y + .02, m.z, 1.5, 2, .5); return false; }
      case 'boltx': v.fx.chips(m.x, v.w.groundY(m.x, m.z) + .1, m.z, 0xb08d58, 5); return false;
    } return false;
  }
  reset(): void { for (const q of this.darts) q.m.removeFromParent(); this.darts = []; this.spare = []; this.empty.clear(); this.lie.length = 0; this.jets.clear(); for (const m of this.digs.values()) m.removeFromParent(); this.digs.clear(); this.digT = 0; }
}
