/** สิ่งที่กลุ่ม hunt วาดเองในฉาก */
import * as THREE from 'three';
import { ACT, TOWER_H, clamp } from '../../../shared/const';
import { BOLT } from '../../../shared/gear/hunt';
import { T, def } from '../../../shared/items';
import type { Scene } from '../../scene';
import type { RP } from '../../world';
import { Geo } from '../geo';
import { boltGeo, bowGeo } from './huntshapes';
import type { Doll, Fx, Part3 } from './index';

const XB = T('crossbow'), BT = T('bolt'), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** ลูกหน้าไม้ที่กำลังบิน */
interface Dart { m: THREE.Mesh; x: number; y: number; z: number; dx: number; dy: number; dz: number; t: number; d: number; wall: boolean }

export class Hunt3 implements Part3 {
  private darts: Dart[] = []; private spare: THREE.Mesh[] = []; /** หน้าไม้ของคนอื่นที่ยิงไปแล้ว: เริ่มขึ้นสายเมื่อไร (0 = ยังไม่เริ่ม) */ private empty = new Map<number, number>(); /** คนที่กำลังจะวาดของในมือให้ */ private who = 0; private mine = false; private lie: [number, number, number][] = []; private lieT = 0;
  constructor(private sc: Scene) {}

  // ───────── หน้าไม้ ─────────
  private bolt(): THREE.BufferGeometry { return this.sc.geo('xbolt', () => { const g = new Geo(); boltGeo(g, 1.7); return g; }); }
  /** รูปหน้าไม้: 0 สายหย่อน 1 ดึงครึ่งทาง 2 ขึ้นสายแล้ว 3 มีลูกวางอยู่ */
  private bow(k: number): THREE.BufferGeometry { return this.sc.geo('xbow' + k, () => { const g = new Geo(), m = def(XB).m; bowGeo(g, m[1] as number, m[2] as number, [0, .5, 1, 1][k], k === 3); return g; }); }
  /** ขึ้นสายไปถึงไหนแล้ว q = 0–1 */
  private stage(q: number): number { return q < .22 ? 0 : q < .5 ? 1 : q < .82 ? 2 : 3; }
  doll(r: RP, me: boolean, _act: number, _d: Doll): void { this.who = r.id; this.mine = me; }
  grip(m: THREE.Mesh, t: number): void {
    if (t !== XB) return; const s = this.sc.s, now = s.now; let k = 3; if (this.mine) { if (!(s.held?.c ?? 0)) k = s.act === ACT.reload ? this.stage((now - s.actT) / s.actD) : 0; } else { const e = this.empty.get(this.who); if (e !== undefined) { k = e ? this.stage((now - e) / 1.9) : 0; if (k === 3) this.empty.delete(this.who); } } m.geometry = this.bow(k);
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

  draw(dt: number): void { if (this.darts.length) this.fly(dt); this.glint(dt); }
  event(m: Fx): boolean {
    const { s, snd, v } = this.sc; switch (m.t) {
      case 'shot': if (m.i !== XB) return false; if (m.p !== s.id && m.p !== undefined) this.empty.set(m.p, 0); snd.at('bow', m.x, m.z, .7, 18); this.loose(m); return true;
      case 'reload': { const me = m.p === s.id; if ((me ? s.held?.t : s.pls.get(m.p ?? 0)?.s.held) !== XB) return false; if (!me) this.empty.set(m.p!, s.now); snd.at('bowload', m.x, m.z, .55, 13); return true; }
      case 'boltx': v.fx.chips(m.x, v.w.groundY(m.x, m.z) + .1, m.z, 0xb08d58, 5); return false;
    } return false;
  }
  reset(): void { for (const q of this.darts) q.m.removeFromParent(); this.darts = []; this.spare = []; this.empty.clear(); this.lie.length = 0; }
}
