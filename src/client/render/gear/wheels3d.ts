/** สิ่งที่กลุ่ม wheels วาดเองในฉาก: จักรยานกับขาจานที่หมุน รถเข็นตามของที่ใส่ และเปลใต้คนเจ็บ */
import * as THREE from 'three';
import { VEHS } from '../../../shared/defs';
import { ACT3 } from '../../../shared/gear/acts';
import { VF } from '../../../shared/net';
import { crank } from '../../gear/wheelskit';
import type { Scene } from '../../scene';
import type { RP, RV } from '../../world';
import { Geo } from '../geo';
import type { Doll, Part3 } from './index';
import { BIKE_COLORS, bike, cart, cranks, litter } from './wheelsshapes';

export class Wheels3 implements Part3 {
  /** ขาจานของคันที่มีคนขี่ */ private spin = new Map<number, { m: THREE.Mesh; r: number; ring: number }>(); private beds = new Map<number, THREE.Mesh>();
  constructor(private sc: Scene) {}
  reset(): void { for (const q of this.spin.values()) q.m.removeFromParent(); this.spin.clear(); for (const m of this.beds.values()) m.removeFromParent(); this.beds.clear(); }
  veh(r: RV, m: THREE.Mesh, dt: number): void {
    const { sc } = this, d = VEHS[r.d.k], wreck = r.d.hp <= 0, load = r.d.bat; if (d.cart) { const l = wreck ? 0 : load >= 75 ? 3 : load >= 30 ? 2 : load > 0 ? 1 : 0; m.geometry = sc.geo(`cart${l}${wreck ? 'w' : ''}`, () => cart(new Geo(), l, wreck)); if (r.v > .15) sc.snd.loop('cart', 'cart' + r.id, r.x, r.z, .16 + Math.min(.3, r.v * .14) + load * .001, .85 + Math.min(.4, r.v * .16), 24); return; }
    if (!d.pedal) return; const ride = !!r.d.seats[0] && !wreck, c = r.d.c % BIKE_COLORS.length; m.geometry = sc.geo(`bike${c}${ride ? 'r' : ''}${wreck ? 'w' : ''}${load ? 'l' : ''}`, () => bike(new Geo(), BIKE_COLORS[c], { ride, wreck, load: load > 0 })); let q = this.spin.get(r.id);
    if (!ride) { if (q) { q.m.removeFromParent(); this.spin.delete(r.id); } return; } if (!q) { q = { m: new THREE.Mesh(sc.geo('bikecrank', () => cranks(new Geo(), 0, 0, 0)), m.material), r: Math.random() * 9, ring: 0 }; q.m.position.set(0, .285, -.06); this.spin.set(r.id, q); } if (q.m.parent !== m) m.add(q.m); q.m.material = m.material;
    const me = r.d.seats[0] === sc.s.id; if (me) q.r = sc.s.kit.wheels.roll; else q.r += r.v * dt; q.m.rotation.x = crank(q.r); if (r.v > .6) sc.snd.loop('bike', 'bike' + r.id, r.x, r.z, .05 + Math.min(.16, r.v * .022), .7 + Math.min(.75, r.v * .1), 14);
    q.ring -= dt; if (r.s.fl & VF.horn && q.ring <= 0) { q.ring = .5; sc.snd.at('bell', r.x, r.z, .8, 34); }
  }
  doll(r: RP, me: boolean, act: number, d: Doll): void {
    const { sc } = this; if (r.s.veh) { const q = this.spin.get(r.s.veh); if (q && !r.s.seat) (me ? sc.s : r).ph = crank(q.r); return; } if (act === ACT3.lie) { d.shade = .8; d.speed = 0; }
  }
  draw(): void {
    const { sc, beds } = this, s = sc.s; for (const [id, m] of beds) { const r = s.pls.get(id); if (!r || !this.lying(r)) { m.removeFromParent(); beds.delete(id); } }
    for (const r of s.pls.values()) if (this.lying(r)) { const me = r.id === s.id, x = me ? s.x : r.x, z = me ? s.z : r.z; let m = beds.get(r.id); if (!m) { m = new THREE.Mesh(sc.geo('litter', () => litter(new Geo())), sc.v.terrain.mMain); m.castShadow = sc.v.q.dyn; m.receiveShadow = true; sc.root.add(m); beds.set(r.id, m); } m.material = sc.v.terrain.mMain; m.position.set(x, sc.v.w.groundY(x, z), z); m.rotation.y = (me ? s.a : r.a) + Math.PI; }
  }
  private lying(r: RP): boolean { return r.act === ACT3.lie || (r.id === this.sc.s.id && this.sc.s.kit.wheels.by > 0) || this.sc.s.kit.wheels.haul?.id === r.id; }
}
