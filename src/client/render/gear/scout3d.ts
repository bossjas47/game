/** โดรนที่บินอยู่ กล้องในมือ เสื้อคลุมบนตัว และภาพกล้องมองกลางคืน */
import * as THREE from 'three';
import { ACT3 } from '../../../shared/gear/acts';
import { T } from '../../../shared/items';
import { NPC0 } from '../../../shared/story';
import type { Scene } from '../../scene';
import type { RP } from '../../world';
import { itemGeo } from '../items3d';
import type { Doll, Part3 } from './index';

const HID = -120;
export class Scout3 implements Part3 {
  /** ของที่ถืออยู่หน้าตัวละคร (กล้อง รีโมต) ใช้ซ้ำทุกเฟรม */ private held: THREE.Mesh[] = []; private n = 0;
  constructor(private sc: Scene) {}
  private put(key: string, make: () => ReturnType<typeof itemGeo>, x: number, y: number, z: number): THREE.Mesh {
    const { sc } = this; let m = this.held[this.n++]; if (!m) { m = new THREE.Mesh(); m.rotation.order = 'YXZ'; sc.root.add(m); this.held.push(m); } m.geometry = sc.geo(key, make); m.material = sc.v.terrain.mMain; m.castShadow = sc.v.q.dyn; m.visible = true; m.position.set(x, y, z); return m;
  }
  draw(): void { for (const m of this.held) m.visible = false; this.n = 0; }
  doll(r: RP, me: boolean, act: number, d: Doll): void {
    const { sc } = this, s = sc.s; if (act === ACT3.look) { const t = T('binocs'), k = s.pubOf(r.id)?.look.style ?? 0, h = (k & 7) > 3 ? 1.5 : 1.57; this.put('i' + t, () => itemGeo(t), d.x + Math.sin(d.a) * .2, d.y + h, d.z + Math.cos(d.a) * .2).rotation.set(Math.PI / 2, d.a, 0); return; }
    if (!me && r.id >= NPC0 && s.kit.scout.look && !s.w.los(s.x, s.z, d.x, d.z)) { d.y = HID; d.shade = 0; }
  }
  reset(): void { for (const m of this.held) m.removeFromParent(); this.held.length = 0; this.n = 0; }
}
