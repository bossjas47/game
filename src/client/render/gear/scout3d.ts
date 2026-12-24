/** โดรนที่บินอยู่ กล้องในมือ เสื้อคลุมบนตัว และภาพกล้องมองกลางคืน */
import * as THREE from 'three';
import { angDiff } from '../../../shared/const';
import { ACT3 } from '../../../shared/gear/acts';
import { FLY } from '../../../shared/gear/scout';
import { T, def } from '../../../shared/items';
import { NPC0 } from '../../../shared/story';
import { ZS, ZT } from '../../../shared/zombies';
import type { Scene } from '../../scene';
import type { RP } from '../../world';
import { itemGeo } from '../items3d';
import { Geo, mixHex } from '../geo';
import type { Look } from '../chars';
import type { Doll, Fx, Part3 } from './index';
import { ROTORS, cloak, drone, goggles, remote, rotor } from './scoutshapes';

const HID = -120, BIG = 1.9;
/** โดรนหนึ่งลำในฉาก: ตัวเครื่องกับใบพัดสี่ตัว */
interface Bird { g: THREE.Group; r: THREE.Mesh[]; body: THREE.Mesh }
export class Scout3 implements Part3 {
  /** ของที่ติดอยู่กับตัวละคร (กล้อง รีโมต เสื้อคลุม) ใช้ซ้ำทุกเฟรม */ private held: THREE.Mesh[] = []; private n = 0; /** หน้าตาตอนเปื้อนเลือด คู่กับหน้าตาปกติ */ private gory = new WeakMap<Look, Look>(); private clean = new WeakMap<Look, Look>();
  private birds = new Map<number, Bird>();
  constructor(private sc: Scene) {}
  private put(key: string, make: () => ReturnType<typeof itemGeo>, x: number, y: number, z: number): THREE.Mesh {
    const { sc } = this; let m = this.held[this.n++]; if (!m) { m = new THREE.Mesh(); m.rotation.order = 'YXZ'; sc.root.add(m); this.held.push(m); } m.geometry = sc.geo(key, make); m.material = sc.v.terrain.mMain; m.castShadow = sc.v.q.dyn; m.visible = true; m.position.set(x, y, z); m.scale.setScalar(1); return m;
  }
  /** เปื้อนเลือดซอมบี้ทั้งตัว หรือกลับเป็นปกติ */
  private dirty(r: RP, on: boolean): void { const l = r.look!, base = this.clean.get(l) ?? l; if (!on) { r.look = base; return; } let q = this.gory.get(base); if (!q) { q = { ...base, pal: base.pal.map((c, i) => (i === 1 ? mixHex(c, 0x5a1c14, .5) : i === 2 || i === 4 ? mixHex(c, 0x4a1a14, .28) : c)) }; this.gory.set(base, q); this.clean.set(q, base); } r.look = q; }
  /** โดรนทุกลำ: ของเราขยับทันทีตามจอย ของเพื่อนไล่ตามจุดที่เซิร์ฟเวอร์บอก เอียงตามทิศที่บิน มีไฟกะพริบและเงาบนพื้น */
  private sky(dt: number): void {
    const { s, v, snd } = this.sc, K = s.kit.scout; for (const [id, b] of this.birds) if (!K.drones.has(id)) { b.g.removeFromParent(); this.birds.delete(id); }
    for (const d of K.drones.values()) {
      const mine = d.id === s.id, own = mine && K.fly, q = 1 - Math.exp(-dt * (own ? 30 : 7)), X = own ? K.fx : d.tx, Z = own ? K.fz : d.tz, x0 = d.x, z0 = d.z; d.x += (X - d.x) * q; d.z += (Z - d.z) * q; d.a += angDiff(d.a, own ? K.fa : d.ta) * q; const e = 1 - Math.exp(-dt * 5), t = Math.max(dt, .004); d.vx += ((d.x - x0) / t - d.vx) * e; d.vz += ((d.z - z0) / t - d.vz) * e;
      const p = mine ? s : s.pls.get(d.id), low = !d.own && !own && p && (p.x - d.x) ** 2 + (p.z - d.z) ** 2 < 16; d.y += ((low ? 1.5 : FLY.UP) - d.y) * (1 - Math.exp(-dt * 2)); let b = this.birds.get(d.id);
      if (!b) { const g = new THREE.Group(), body = new THREE.Mesh(), [, a, c] = def(T('drone')).m as [string, number, number]; body.geometry = this.sc.geo('dronefly', () => { const o = new Geo(); drone(o, a, c, false); return o; }); const R = this.sc.geo('dronerot', () => { const o = new Geo(); rotor(o, c); return o; }), r = ROTORS.map(([x, y, z]) => { const m = new THREE.Mesh(R); m.position.set(x, y, z); return m; }); g.add(body, ...r); g.rotation.order = 'YXZ'; g.scale.setScalar(BIG); this.sc.root.add(g); this.birds.set(d.id, (b = { g, r, body })); }
      const wind = Math.min(1, s.rain), sn = Math.sin(d.a), cs = Math.cos(d.a), y0 = v.w.groundY(d.x, d.z), y = y0 + d.y + Math.sin(s.now * 2.1 + d.id) * (.08 + wind * .16); b.g.position.set(d.x, y, d.z); b.g.rotation.set((d.vx * sn + d.vz * cs) * .035 + Math.sin(s.now * 9) * .05 * wind, d.a, -(d.vx * cs - d.vz * sn) * .035 + Math.sin(s.now * 7.3) * .06 * wind); b.body.material = v.terrain.mMain; b.body.castShadow = v.q.dyn; b.r.forEach((m, i) => { m.material = v.terrain.mMain; m.rotation.y = (s.now * 47 + i) * (i % 3 ? 1 : -1); });
      if (!v.q.dyn) v.chars.shadows.put(d.x, y0, d.z, .42); const blink = (s.now * 1.4 + d.id * .37) % 1; if (blink < .16) v.fx.glow(d.x - sn * .16, y, d.z - cs * .16, .5, d.c <= FLY.LOW ? [3, .5, .3] : [.5, 2.6, .9], .9); if (v.isNight > .15) this.sc.lights.push({ x: d.x, z: d.z, r: 7, c: [.34, .42, .5] });
      const sp = Math.min(1, Math.hypot(d.vx, d.vz) / FLY.V); if (own) snd.loop('drone', 'drone' + d.id, s.x, s.z, .17, .94 + sp * .22, 40); else snd.loop('drone', 'drone' + d.id, d.x, d.z, .5, .94 + sp * .22, 38);
    }
    // มองลงมาจากโดรน: เห็นทุกตัวที่ไม่ได้อยู่ใต้หลังคา
    if (K.fly) for (const z of s.zeds.values()) { z.chk = s.now + .3; z.vis = !s.w.indoor(z.x, z.z); }
  }
  draw(dt: number): void {
    this.sky(dt); for (const m of this.held) m.visible = false; this.n = 0; const { s, v } = this.sc;
    // ตาซอมบี้สะท้อนแสงเขียวในกล้องมองกลางคืน เห็นเด่นจากพื้น
    if (s.kit.scout.nv && v.isNight > .2) for (const z of s.zeds.values()) if (z.alpha > .5 && z.st !== ZT.down && z.st !== ZT.dead && (z.x - this.sc.focus.x) ** 2 + (z.z - this.sc.focus.z) ** 2 < 500) { const low = z.s.kind === ZS.crawler || z.st === ZT.crawl, f = low ? .5 : .1; v.fx.glow(z.x + Math.sin(z.a) * f, v.w.groundY(z.x, z.z) + (low ? .35 : z.st === ZT.sit || z.st === ZT.eat ? .85 : 1.56), z.z + Math.cos(z.a) * f, .17, [.9, 1.2, .9], .8 * z.alpha); }
  }
  doll(r: RP, me: boolean, act: number, d: Doll): void {
    const { sc } = this, s = sc.s, pub = s.pubOf(r.id); if (r.id < NPC0 && r.look && pub) {
      const worn = !!pub.body && def(pub.body).smell, wet = !!worn && s.kit.scout.stains.has(r.id); this.dirty(r, wet); if (worn && d.shade === .44) { const [, a, b] = def(pub.body).m as [string, number, number], m = this.put(wet ? 'cloak1' : 'cloak0', () => { const g = new Geo(); cloak(g, a, b, wet); return g; }, d.x - Math.sin(d.a) * .17 * r.sn, d.y - .2 * r.sn, d.z - Math.cos(d.a) * .17 * r.sn), w = Math.min(1, d.speed / 4); m.rotation.set(.05 * w + .3 * r.sn, d.a + Math.sin(s.now * 5 + r.id) * .03 * w, Math.sin(s.now * 7 + r.id) * .02 * w); m.scale.z = 1 + .22 * r.sn; }
      if (pub.head && def(pub.head).nv && d.shade === .44) { const on = me ? s.kit.scout.nv : s.kit.scout.nvs.has(r.id), [, a, b] = def(pub.head).m as [string, number, number], h = ((pub.look.style & 7) > 3 ? 1.5 : 1.57) - .24 * r.sn, f = .015 + .16 * r.sn + .012 * d.speed, x = d.x + Math.sin(d.a) * f, z = d.z + Math.cos(d.a) * f; this.put(on ? 'nvg1' : 'nvg0', () => { const g = new Geo(); goggles(g, a, b, on); return g; }, x, d.y + h + (on ? 0 : .06), z).rotation.set(on ? .04 : -.95, d.a, 0); if (on && sc.v.isNight > .3) sc.v.fx.glow(x + Math.sin(d.a) * .22, d.y + h, z + Math.cos(d.a) * .22, .16, [.25, 1.1, .4], .45); }
    }
    if (act === ACT3.pilot) { this.put('remote', () => { const g = new Geo(); remote(g); return g; }, d.x + Math.sin(d.a) * .45, d.y + 1.12, d.z + Math.cos(d.a) * .45).rotation.set(-.2, d.a, 0); return; }
    if (act === ACT3.look) { const t = T('binocs'), k = pub?.look.style ?? 0, h = (k & 7) > 3 ? 1.5 : 1.57; this.put('i' + t, () => itemGeo(t), d.x + Math.sin(d.a) * .2, d.y + h, d.z + Math.cos(d.a) * .2).rotation.set(Math.PI / 2, d.a, 0); return; }
    if (!me && r.id >= NPC0 && s.kit.scout.look && !s.w.los(s.x, s.z, d.x, d.z)) { d.y = HID; d.shade = 0; }
  }
  event(m: Fx): boolean { if (m.t === 'smear') { const F = this.sc.v.fx, y = this.sc.v.w.groundY(m.x, m.z); F.puff(m.x, y + .35, m.z, [.32, .03, .02], 7, .35); } return false; }
  reset(): void { for (const b of this.birds.values()) b.g.removeFromParent(); this.birds.clear(); for (const m of this.held) m.removeFromParent(); this.held.length = 0; this.n = 0; }
}
