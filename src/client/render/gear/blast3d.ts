/** สิ่งที่กลุ่ม blast วาดเองในฉาก: นาฬิกาปลุก */
import * as THREE from 'three';
import { bellAt } from '../../../shared/gear/blast';
import { T } from '../../../shared/items';
import type { Scene } from '../../scene';
import type { RP } from '../../world';
import { Geo } from '../geo';
import { clockBody } from './blastshapes';
import type { Doll, Fx, Part3 } from './index';

/** นาฬิกาที่วางไว้ขยายให้เห็นชัดบนจอมือถือ */
const CLOCK_K = 2;
export class Blast3 implements Part3 {
  private pool: THREE.Mesh[] = []; private beat = 0; private wave = 0; /** คนที่กำลังใช้คีม → วาดคีมในมือถึงเวลาไหน */ private snips = new Map<number, number>();
  constructor(private sc: Scene) {}
  draw(dt: number): void { this.clocks(dt); }
  reset(): void { for (const m of this.pool) m.removeFromParent(); this.pool = []; this.snips.clear(); }
  doll(r: RP, _me: boolean, _act: number, d: Doll): void { const t = this.snips.get(r.id); if (t === undefined) return; if (t > this.sc.s.now) d.hold = T('cutter'); else this.snips.delete(r.id); }
  event(m: Fx): boolean {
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
}
