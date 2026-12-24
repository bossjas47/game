/** แปลงสถานะของโลกเป็นภาพในแต่ละเฟรม: คน ซอมบี้ สัตว์ ศพ รถ ของบนพื้น แสงไฟ และเอฟเฟกต์ */
import * as THREE from 'three';
import { mul } from '../shared/perks';
import { spreadOf } from '../shared/aim';
import { rotten } from '../shared/body';
import { ACT, FL, HOLD, MAP, SPOT_HALF, SPOT_R, TAU, TOWER_H, angDiff, angTo, clamp, lerp } from '../shared/const';
import { ACT2 } from '../shared/combat';
import { OBJS, OT, VEHS } from '../shared/defs';
import { T as OTI, def, hasTool } from '../shared/items';
import { FIRE_GROW, PF, VF, type GItem, type Look3, type S2C } from '../shared/net';
import { hash01 } from '../shared/rng';
import { PROFS } from '../shared/recipes';
import { powered } from '../shared/state';
import { NPC0, PS } from '../shared/story';
import { idx, inMap } from '../shared/world';
import { BA, BA_N, BEAST, ZKINDS, ZS, ZT, isGhost } from '../shared/zombies';
import { VB } from '../shared/farm';
import type { Light } from './render/fields';
import { Geo } from './render/geo';
import { holdStyle, isGun, itemGeo } from './render/items3d';
import { npcLook, playerLook, zombieLook } from './render/looks';
import { BEASTS } from './render/models';
import { Merge } from './render/pack';
import { prop, spotHead } from './render/props';
import { packSaddle } from './render/farm3d';
import { posePlayer, poseZombie, type PAnim, type ZAnim } from './render/pose';
import { B } from './render/skin';
import { beat, isSpecial, poseSpecial, specialLook } from './render/specials';
import { CAR_COLORS, HEADLIGHTS, TAILLIGHTS, heliBody, heliRotor, vehicleBody } from './render/vehicles';
import { BULBS, truckBody } from './render/truck';
import { Toys } from './render/toys';
import { Gear3, type Doll } from './render/gear';
import { HANDS } from '../shared/gear/acts';
import { SH, TRUCK } from '../shared/shop';
import type { Eye, View } from './render/view';
import { HomeLights } from './render/home';
import type { Sound } from './sound';
import type { RA, RP, RV, RZ, Sim } from './world';
import { Water } from './render/flood';
import { Fleet } from './render/boats';
import { depthAt } from '../shared/flood';
import { tilt } from '../shared/arch';

/** ท่าที่เล่นครั้งเดียวจบ (ของตัวเราเล่นทันทีในเครื่อง ไม่รอเซิร์ฟเวอร์) */
export const LOCAL = new Set<number>([ACT.swing, ACT.swing2, ACT.stab, ACT.shove, ACT.stomp, ACT.throw, ACT.shoot, ACT.punch, ACT.muay]);
/** ท่าที่ต้องวางอาวุธก่อน */
/** ขุดดินด้วยจอบเสมอ แม้ถืออย่างอื่นค้างไว้ */
const HOE = OTI('hoe');
const EMPTY = new Set<number>([ACT.search, ACT.craft, ACT.eat, ACT.drink, ACT.heal, ACT.revive, ACT.wai, ACT.wave, ACT.dance, ACT.sit, ACT.clap, ACT.ram, ACT.climb, ACT.puke, ACT.cough]);
for (const a of [ACT2.pull, ACT2.trip]) EMPTY.add(a);
for (const a of [ACT2.dodge, ACT2.wind, ACT2.heavy, ACT2.low, ACT2.pull]) LOCAL.add(a);
const pa: PAnim = { speed: 0, ph: 0, sneak: 0, aim: 0, hold: 0, act: 0, at: 0, down: 0, dead: 0, seat: 0, sleep: 0, time: 0, seed: 0, limp: 0, back: 0, strafe: 0, recoil: 0, drag: 0, chill: 0 };
const v3 = new THREE.Vector3(), m4 = new THREE.Matrix4();
/** จับด้าม: ของทั่วไปชี้ไปข้างหน้า ปืนและไฟฉายชี้ไปตามแขน */
const GRIP = new THREE.Matrix4().makeRotationX(Math.PI / 2 - .12).setPosition(0, -.085, .012), GUN = new THREE.Matrix4().makeRotationZ(Math.PI).setPosition(0, -.075, .02);
const lying = new Map<number, Geo>();
/** ของที่วางบนพื้น: ของยาวนอนราบ และขยายเล็กน้อยให้เห็นบนจอมือถือ */
function groundGeo(t: number): Geo {
  let g = lying.get(t); if (g) return g; const d = def(t), long = d.cat === 'weapon' || d.cat === 'gun' || ['rod', 'saw', 'torch', 'flashlight', 'syringe'].includes(d.m[0] as string); g = new Geo(); g.push().scale(long ? 1.12 : 1.4); if (long && !d.throws) g.move(0, .035, 0).rotX(Math.PI / 2).rotY(Math.PI / 2); g.add(itemGeo(t)).pop(); lying.set(t, g); return g;
}
interface Flash { x: number; z: number; r: number; c: [number, number, number]; t: number; life: number }
interface Fly { mesh: THREE.Mesh; x0: number; z0: number; x1: number; z1: number; t: number; d: number; fire: boolean; h: number }
interface Bird { x: number; z: number; y: number; hx: number; hz: number; a: number; t: number; st: number; v: number; sp: number; vis: boolean }
export interface Label { id: number; x: number; y: number; on: boolean; hp: number; down: boolean; talk: boolean; d: number }

export class Scene {
  root = new THREE.Group(); hand = new THREE.Matrix4(); lights: Light[] = []; labels: Label[] = []; now = 0;
  private held: { k: number; m: THREE.Mesh }[] = []; private nHeld = 0; private geos = new Map<string, THREE.BufferGeometry>(); private cars = new Map<number, { m: THREE.Mesh; mv: boolean }>();
  private items?: THREE.Mesh; private itemT = 0; itemsDirty = true; private itemAt = [0, 0]; private slow = 0; private lampL: Light[] = []; private spotL: Light[] = []; private heads = new Map<number, THREE.Mesh>(); private hot: { x: number; z: number; k: string; r: number }[] = [];
  private flashes: Flash[] = []; private flies: Fly[] = []; private smokes: { x: number; z: number; t: number }[] = []; private bolt = 0;
  private heli?: { m: THREE.Group; rotor: THREE.Mesh; x0: number; z0: number; x1: number; z1: number; d: number; t: number; land: boolean; idle: boolean }; private birds: Bird[] = []; private birdT = 0;
  focus = { x: 0, y: 0, z: 0 }; private lead = [0, 0]; private stepSide = new Map<number, number>(); drawn = 0;
  /** ระยะที่กล้องขยับไปหาคนที่กำลังเจรจาด้วย (คุมจาก ui/gang.ts) */ lure = { on: false, x: 0, z: 0, k: 0 };
  /** ไฟตกแต่งบ้าน */ private deco = new HomeLights();
  constructor(public v: View, public s: Sim, public snd: Sound) { v.scene.add(this.root); }
  /** ลูกบอล เส้นชัย และพลุ */ private _toys?: Toys;
  get toys(): Toys { return (this._toys ??= new Toys(this.v, this.s, this.snd, this.root)); }

  /** ไอเทมใช้งาน */ private _gear?: Gear3; private doll: Doll = { x: 0, y: 0, z: 0, a: 0, hold: 0, speed: 0, shade: 0 };
  get gear(): Gear3 { return (this._gear ??= new Gear3(this)); }

  geo(k: string, f: () => Geo): THREE.BufferGeometry { let g = this.geos.get(k); if (!g) { g = f().build(); g.computeBoundingSphere(); this.geos.set(k, g); } return g; }
  /** ของในมือ */
  private grip(t: number, scale = 1): void {
    let h = this.held[this.nHeld]; if (!h) { h = { k: -1, m: new THREE.Mesh() }; h.m.matrixAutoUpdate = false; h.m.frustumCulled = false; this.root.add(h.m); this.held.push(h); } this.nHeld++; const id = def(t).id;
    if (h.k !== t) { h.k = t; h.m.geometry = this.geo('i' + t, () => itemGeo(t)); } h.m.material = this.v.terrain.mMain; h.m.visible = true; h.m.castShadow = this.v.q.dyn; h.m.receiveShadow = true; h.m.matrix.multiplyMatrices(this.hand, isGun(t) || id === 'flashlight' ? GUN : GRIP); if (scale !== 1) h.m.matrix.scale(v3.set(scale, scale, scale)); h.m.matrixWorldNeedsUpdate = true;
    this.gear.grip(h.m, t);
  }
  /** อยู่ในจอไหม (เผื่อขอบไว้ให้ตัวละครทั้งตัว) */
  private onScreen(x: number, z: number, m = .28): boolean { v3.set(x, .8, z).project(this.v.cam); return v3.z < 1 && Math.abs(v3.x) < 1 + m && Math.abs(v3.y) < 1 + m * 1.5; }

  // ───────── ผู้เล่น ─────────
  private seatPose(r: RP): { x: number; y: number; z: number; a: number; k: number } | null {
    const b = this.fleet.seat(this.s, r); if (b) return b;
    const v = this.s.vehs.get(r.s.veh); if (!v) return null; const d = VEHS[v.d.k], st = d.seats[r.s.seat]; if (!st) return null; const hidden = d.id === 'sedan' || (d.id === 'pickup' && r.s.seat < 2); const c = Math.cos(v.a), s = Math.sin(v.a), k = d.id === 'moto' ? 2 : d.pedal ? (r.s.seat ? 5 : 4) : r.s.seat === 0 ? 3 : 1; return { x: v.x + st[0] * c + st[2] * s, y: hidden ? -99 : st[1] - (k > 3 ? .9 : k === 2 ? .8 : .47), z: v.z - st[0] * s + st[2] * c, a: v.a + (d.id === 'pickup' && r.s.seat > 1 ? (st[0] < 0 ? 1.57 : -1.57) : 0), k };
  }
  private player(r: RP, dt: number, lod: number): void {
    const { s, v } = this, c = v.chars, me = r.id === s.id, p = s.pubOf(r.id), now = s.now; if (!p) return; const id = (t: number): string => (t ? def(t).id : ''); if (r.id >= NPC0) r.look ??= npcLook(r.id - NPC0); else { const k = `${p.prof},${p.look.skin},${p.look.hair},${p.look.style},${p.head},${p.body},${p.bag}`; if (r.lk !== k || !r.look) { r.lk = k; r.look = playerLook(p.prof, p.look, { head: id(p.head), body: id(p.body), bag: id(p.bag) }); } }
    const fl = me ? s.fl | (r.s.fl & ~(PF.aim | PF.sneak | PF.run)) : r.s.fl, vx = me ? s.vx : r.vx, vz = me ? s.vz : r.vz, a = me ? s.a : r.a; let x = me ? s.x : r.x, z = me ? s.z : r.z, act = r.act, at = clamp((now - r.actT) / r.actD, 0, 1); if (at >= 1 && (LOCAL.has(act) || act === ACT.hit || act === ACT.climb || act === ACT.puke || act === ACT.cough)) act = 0;
    if (me) { if (LOCAL.has(act) || act >= 48) act = 0; act ||= s.kit.act(); if (s.act) { const q = (now - s.actT) / s.actD; if (q < 1) { act = s.act; at = q; } else s.act = 0; } r.aim += ((fl & PF.aim ? 1 : 0) - r.aim) * Math.min(1, dt * 10); r.rec = Math.max(0, r.rec - dt * 5); }
    r.sn += ((fl & PF.sneak ? 1 : 0) - r.sn) * Math.min(1, dt * 9); let held = me ? s.held?.t ?? 0 : r.s.held; if (act === ACT.dig && !def(held)?.tool?.includes('dig')) held = (me && hasTool(s.inv, 'dig')?.t) || HOE; let sp = Math.hypot(vx, vz), fw = vx * Math.sin(a) + vz * Math.cos(a), sd = vx * Math.cos(a) - vz * Math.sin(a), seat = r.s.veh ? this.seatPose(r) : null; const up = me ? s.up > 0 : r.s.up; let y = v.w.groundY(x, z) + (up ? TOWER_H : 0), ang = a;
    if (r.s.veh && !seat) return; if (seat) { x = seat.x; y = seat.y; z = seat.z; ang = seat.a; if (y < -50) { this.label(r, p.name, x, 1.7, z, fl); return; } }
    if (fl & PF.sleep) { y = .02; const at2 = v.w.at[idx(Math.floor(x), Math.floor(z))] ?? []; for (const q of at2) { const d = OBJS[v.w.objs.get(q)!.t]; if (d.sleep) y = Math.max(y, d.h - (d.id === 'mat' ? 0 : .12)); } }
    // ลากศพ: หันหน้าเข้าหาศพแล้วเดินถอยหลัง
    let drag = 0; if ((r.s.ail & 2 || (me && s.me.dg)) && !seat) { let q = 2.4; for (const o of s.corpses.values()) { const d = Math.hypot(o.c.x - x, o.c.z - z); if (d < q && d > .05) { q = d; ang = angTo(o.c.x - x, o.c.z - z); drag = 1; } } }
    const kept = act < 48 && act >= ACT.wai + HOLD, doll = this.doll; doll.x = x; doll.y = y; doll.z = z; doll.a = ang; doll.speed = seat ? 0 : sp; doll.hold = held > 0 && !seat && !drag && !HANDS.has(act) && !EMPTY.has(kept ? act - HOLD : act) && !(fl & (PF.down | PF.sleep)) ? held : 0; doll.shade = seat ? 0 : fl & (PF.down | PF.sleep) ? .7 : .44; this.gear.doll(r, me, act >= 48 ? act : 0, doll); ({ x, y, z, a: ang, hold: held } = doll); const showItem = held > 0; Object.assign(pa, { speed: doll.speed, ph: me ? s.ph : r.ph, sneak: r.sn, aim: r.aim, hold: showItem ? holdStyle(held) : 0, act: seat ? 0 : act, at, down: fl & PF.down ? 1 : 0, dead: 0, seat: seat?.k ?? 0, sleep: fl & PF.sleep ? 1 : 0, time: now, seed: r.id * 1.7, limp: r.s.ail & 8 ? .8 : 0, back: drag || fw < -.25 ? 1 : 0, drag, chill: r.s.ail & 4 ? 1 : 0, strafe: sp > .3 ? clamp(sd / sp, -1, 1) : 0, recoil: r.rec });
    posePlayer(c.pose, pa); c.add(r.look!, x, y, z, ang, { alpha: 1, flash: r.fl2, zombie: 0, dirt: .12, blood: clamp(.75 - r.s.hp / 130, 0, .6), seed: r.id }, lod, [[B.handR, this.hand]]); r.fl2 = Math.max(0, r.fl2 - dt * 6); if (showItem) this.grip(held);
    if (doll.shade) c.shadows.put(x, y, z, doll.shade); this.label(r, p.name, x, y + (fl & (PF.down | PF.sleep) ? .9 : seat ? 1.6 : 1.95 - r.sn * .4), z, fl);
    // ไฟฉาย คบไฟ
    if (fl & PF.light) { const L = def(held).light, cone = !L || L.cone, w = this.hand.elements, hx = w[12], hz = w[14]; if (cone) this.lights.push({ x: x + Math.sin(ang) * .3, z: z + Math.cos(ang) * .3, r: 17, c: [1.9, 1.75, 1.45], a: ang, half: .42 }); else { const f = .9 + Math.sin(now * 13 + r.id) * .06 + Math.sin(now * 23) * .04; this.lights.push({ x, z, r: 9, c: [2 * f, 1.05 * f, .42 * f] }); v.fx.fire(hx, y + 1.75, hz, .42, dt); } }
    // เสียงฝีเท้า
    if (!seat && sp > .5) { const q = Math.floor((me ? s.ph : r.ph) / Math.PI); if (this.stepSide.get(r.id) !== q) { this.stepSide.set(r.id, q); this.snd.step(v.w, x, z, sp, (fl & PF.sneak) > 0, me); } }
  }
  /** คนในเรื่อง: อยู่นอกจอไม่ต้องวาด เหลือแค่ป้ายชื่อ */
  private person(r: RP, dt: number, close: boolean): void { if (!r.s.veh && !this.onScreen(r.x, r.z)) { this.label(r, '', r.x, 1.9, r.z, r.s.fl); return; } this.player(r, dt, close && (r.x - this.focus.x) ** 2 + (r.z - this.focus.z) ** 2 < 170 ? 0 : 1); }
  private label(r: RP, _n: string, x: number, y: number, z: number, fl: number): void { const [sx, sy, on] = this.v.project(x, y, z); this.labels.push({ id: r.id, x: sx, y: sy, on, hp: r.s.hp, down: (fl & PF.down) > 0, talk: (fl & PF.chat) > 0, d: Math.hypot(x - this.s.x, z - this.s.z) }); }

  // ───────── ซอมบี้ ─────────
  eye(): Eye | null { const s = this.s; if (!s.on || s.dead) return null; const spy = s.kit.spy(); if (spy) return spy; if (s.up) return { x: s.x, z: s.z, a: s.a, half: Math.PI, near: 33, far: 42, high: true }; const car = s.car; return { x: s.x, z: s.z, a: car ? car.a : s.a, half: car ? 1.9 : this.half, near: s.me.sl ? 1.5 : car ? 5 : 3.6, far: s.me.sl ? 3 : 42 }; }
  /** ครึ่งมุมมอง (มือถือกว้างกว่าเพราะหันยากกว่าเมาส์) */
  half = 1.45;
  private sees(e: Eye | null, x: number, z: number, glow: boolean): boolean { if (!e) return true; const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d > e.far) return false; if (!glow && d > e.near + .8 && Math.abs(angDiff(e.a, angTo(dx, dz))) > e.half + .12) return false; return d < .8 || (e.high ? this.v.w.ray(e.x, e.z, x, z, this.v.w.high) < 0 : this.v.w.los(e.x, e.z, x, z)); }
  private zombie(z: RZ, dt: number, lod: number): void {
    const { s, v } = this, c = v.chars, k = z.s.kind, who = s.who.get(z.id), sp = !who && isSpecial(k) && c.models.has(ZKINDS[k].id), t = s.now - z.stT, y = v.w.groundY(z.x, z.z); if (sp && !z.own) { z.own = true; z.look = undefined; }
    const look = (z.look ??= who ? (who.c !== undefined ? npcLook(who.c) : playerLook(who.prof, who.look, {})) : sp ? specialLook(k, z.id) : zombieLook(k, z.id)), an = { st: z.st, t, low: z.s.low || (k === ZS.crawler && !sp), speed: z.v, ph: z.ph, time: s.now + z.id * .7, seed: z.id + .37 }, hb = k === ZS.krasue ? beat(an.time) : 0; if (sp) { poseSpecial(c.pose, k, an); if (hb) look.fat = 1 + hb * .05; } else poseZombie(c.pose, an);
    c.add(look, z.x, y, z.z, z.a, { alpha: z.alpha, flash: z.flash, zombie: k === ZS.krasue ? 1.6 + hb * .5 : sp && k === ZS.pret ? 2.2 : 1, dirt: sp ? .1 : .35 + (z.id % 7) * .07, blood: clamp((sp ? 0 : .16) + z.s.blood * .12, 0, isGhost(k) ? 0 : 1), seed: z.id }, lod); if (z.alpha > .5) c.shadows.put(z.x, y, z.z, k === ZS.brute || k === ZS.crawler ? .75 : k === ZS.pret ? .6 : z.st === ZT.down ? .7 : .44);
    if (z.s.fire) { v.fx.fire(z.x, y + .35, z.z, 1, dt, z.id, 4); if (this.lights.length < v.q.lights) this.glow(z.x, z.z, 5, 1.8, .85, .3); } if (k === ZS.krasue) this.lights.push({ x: z.x, z: z.z, r: 6.5 + hb * .6, c: [.95 + hb * .4, .14, .09] });
  }
  /** ศพ: คำนวณท่าครั้งเดียวแล้ววาดซ้ำจากที่จำไว้ */
  private corpses(near: number, dt: number): void {
    const { s, v } = this, c = v.chars; let buzz = 0; for (const r of s.corpses.values()) {
      const q = r.c, d = Math.hypot(q.x - this.focus.x, q.z - this.focus.z); if (d > 34 || !this.onScreen(q.x, q.z, .35)) continue; const look = (r.look ??= q.p ? (q.p.c !== undefined ? npcLook(q.p.c) : playerLook(q.p.prof, q.p.look, {})) : isSpecial(q.kind) && c.models.has(ZKINDS[q.kind].id) ? specialLook(q.kind, q.id) : zombieLook(q.kind, q.id)), t = s.now - r.t, lod = d < near * .6 ? 0 : 1, y = v.w.groundY(q.x, q.z), old = rotten(q.h, s.hour); if (old && !r.old) { r.old = true; r.keep.row = undefined; }
      if (old && d < 15 && buzz < 4) { buzz++; this.snd.loop('flies', 'fly' + q.id, q.x, q.z, .13, 1, 8); if (Math.random() < dt * 7) v.fx.spawn({ x: q.x + (Math.random() - .5) * 1.1, y: y + .2 + Math.random() * .6, z: q.z + (Math.random() - .5) * 1.1, vx: (Math.random() - .5) * 2, vy: (Math.random() - .4) * .9, vz: (Math.random() - .5) * 2, s0: .03, s1: .03, life: .5 + Math.random() * .6, r: .015, gg: .015, b: .015, a: 1, type: 1 }); }
      if (r.keep.row) { c.replay(look, r.keep, 1, lod); c.shadows.put(q.x, y, q.z, .72); continue; }
      if (q.p) { Object.assign(pa, { dead: clamp(t / .6, .02, 1), seed: q.id + .37, time: 0, act: 0, seat: 0, sleep: 0, down: 0 }); posePlayer(c.pose, pa); } else (isSpecial(q.kind) && look.m === ZKINDS[q.kind].id ? (p: typeof c.pose, a: ZAnim): void => poseSpecial(p, q.kind, a) : poseZombie)(c.pose, { st: ZT.dead, t, speed: 0, ph: 0, time: 0, seed: q.id + .37 });
      c.add(look, q.x, y, q.z, q.a, { alpha: 1, flash: 0, zombie: q.p ? 0 : 1, dirt: old ? .95 : .5, blood: old ? .55 : .8, seed: q.id }, lod); c.shadows.put(q.x, y, q.z, .72); if (t > .75) c.keep(r.keep);
    }
  }

  // ───────── สัตว์ ─────────
  private beast(b: RA, dt: number, near: boolean): void {
    const { v, s } = this, n = BEAST[b.s.k], m = v.beasts.models.get(n); if (!m) return; const adv = (c: number): number => { const q = m.clips.get(BA_N[c]); return q && q.spd > .01 && (c === 1 || c === 2) ? clamp(b.v / q.spd, .4, 1.8) : 1; }; b.t0 += dt * adv(b.c0); b.t1 += dt * adv(b.c1); const boat = b.c0 === BA.sit || b.c1 === BA.sit ? this.boats?.dog(b.x, b.z) : undefined, X = boat?.x ?? b.x, Z = boat?.z ?? b.z, y = boat ? boat.y + .13 : v.w.groundY(b.x, b.z);
    if (n === 'buffalo' && b.s.v & VB.tame && b.c0 !== BA.die) this.saddle(X, y, Z, b.a);
    v.beasts.add(n, (v.art.layer.get(n) ?? 0) + b.s.v % BEASTS[n], X, y, Z, b.a, n === 'buffalo' ? 1 : (.94 + (b.id % 5) * .03) * (b.s.v & VB.young ? .5 : 1), BA_N[b.c0], b.t0, BA_N[b.c1], b.t1, b.w, { alpha: 1, flash: b.fl2, zombie: 0, dirt: n === 'buffalo' ? .5 : .15, blood: b.c0 === 7 ? .5 : 0, seed: b.id }, near ? 0 : 1); b.fl2 = Math.max(0, b.fl2 - dt * 6); v.chars.shadows.put(X, y, Z, n === 'buffalo' ? 1.15 : n === 'dog' ? .42 : .22); void s;
  }
  /** ตะกร้าบนหลังควายของเรา ใช้ช่องวาดเดียวกับของในมือ */
  private saddle(x: number, y: number, z: number, a: number): void {
    let h = this.held[this.nHeld]; if (!h) { h = { k: -1, m: new THREE.Mesh() }; h.m.matrixAutoUpdate = false; h.m.frustumCulled = false; this.root.add(h.m); this.held.push(h); } this.nHeld++; if (h.k !== -2) { h.k = -2; h.m.geometry = this.geo('saddle', packSaddle); }
    h.m.material = this.v.terrain.mMain; h.m.visible = true; h.m.castShadow = this.v.q.dyn; h.m.receiveShadow = true; h.m.matrix.makeRotationY(a).setPosition(x, y, z); h.m.matrixWorldNeedsUpdate = true;
  }
  /** นกเป็นบรรยากาศ อยู่เฉพาะในเครื่อง บินหนีเมื่อมีใครเข้าใกล้ */
  private flock(dt: number): void {
    const { v, s } = this, m = v.beasts.models.get('bird'); if (!m || s.rain > .4) return; const h = s.hour % 24, day = h > 5.6 && h < 18.6; this.birdT -= dt;
    if (this.birdT <= 0 && day && this.birds.length < 14) { this.birdT = 2.5; for (let k = 0; k < 12; k++) { const a = Math.random() * TAU, d = 13 + Math.random() * 12, x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d, i = idx(Math.floor(x), Math.floor(z)); if (x < 4 || z < 4 || x > MAP - 4 || z > MAP - 4 || v.w.bld[i] || v.w.block[i] || v.w.floor[i] === 7) continue; const kind = Math.random() < .6 ? 0 : 1, n = 1 + Math.floor(Math.random() * 4); for (let j = 0; j < n; j++) { const bx = x + (Math.random() - .5) * 2.4, bz = z + (Math.random() - .5) * 2.4; this.birds.push({ x: bx, z: bz, y: 0, hx: bx, hz: bz, a: Math.random() * TAU, t: Math.random() * 3, st: 0, v: kind, sp: 0, vis: true }); } break; } }
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i]; b.t += dt; const d = Math.hypot(b.x - s.x, b.z - s.z); if (d > 40 || b.y > 15 || (!day && b.st < 3)) { if (d > 40 || b.y > 15) { this.birds.splice(i, 1); continue; } b.st = 3; }
      if (b.st < 3) { let scare = d < (s.fl & PF.sneak ? 2.4 : s.fl & PF.run ? 7 : 4.6); if (!scare) for (const z of s.zeds.values()) if (Math.abs(z.x - b.x) < 3 && Math.abs(z.z - b.z) < 3) { scare = true; break; } if (scare) { b.st = 3; b.t = 0; b.a = angTo(b.x - s.x, b.z - s.z) + (Math.random() - .5); b.sp = 2; this.snd.at('flap', b.x, b.z, .5); } else if (b.t > 1.6 && Math.random() < dt * .8) { b.t = 0; b.st = b.st ? 0 : Math.random() < .55 ? 2 : 1; b.a += (Math.random() - .5) * 2; } if (b.st === 1) { const nx = b.x + Math.sin(b.a) * .4 * dt, nz = b.z + Math.cos(b.a) * .4 * dt; if (Math.hypot(nx - b.hx, nz - b.hz) < 1.6) { b.x = nx; b.z = nz; } } }
      else { b.sp = Math.min(7, b.sp + dt * 6); b.x += Math.sin(b.a) * b.sp * dt; b.z += Math.cos(b.a) * b.sp * dt; b.y += dt * (1.2 + b.sp * .35); b.a += Math.sin(b.t * 1.3 + i) * dt * .5; } if (!this.onScreen(b.x, b.z, .5)) continue; v.beasts.add('bird', (v.art.layer.get('bird') ?? 0) + b.v % BEASTS.bird, b.x, v.w.groundY(b.x, b.z) + b.y, b.z, b.a, 1, ['idle', 'walk', 'eat', 'fly'][b.st], b.t, 'idle', 0, 0, { alpha: 1, flash: 0, zombie: 0, dirt: 0, blood: 0, seed: i }, 1); if (b.y < 1) v.chars.shadows.put(b.x, v.w.groundY(b.x, b.z), b.z, .1);
    }
  }

  // ───────── รถ ─────────
  /** ดวงไฟรถที่ติดอยู่: สว่างฟุ้งเมื่อหันมาทางกล้อง */
  private lamp(r: RV, P: [number, number, number][], dir: number, s: number, c: [number, number, number], k: number): void {
    const S = Math.sin(r.a), C = Math.cos(r.a), q = this.v.cam.position, y0 = this.v.w.groundY(r.x, r.z, .5);
    for (const [lx, ly, l] of P) { const lz = l + dir * .06, x = r.x + C * lx + S * lz, z = r.z - S * lx + C * lz, y = y0 + ly, dx = q.x - x, dy = q.y - y, dz = q.z - z, f = clamp((dx * S + dz * C) * dir / Math.hypot(dx, dy, dz) * 1.8 + .3, 0, 1) * k; if (f > .01) { this.v.fx.glow(x, y, z, s * .45, c, f); this.v.fx.glow(x, y, z, s * 1.5, c, f * .3); } }
  }
  /** รถพุ่มพวง: หลังคาผ้าใบ เปิดร้านตอนจอด ไฟราวตอนเย็น */
  private stall(m: THREE.Mesh, r: RV, night: number): void {
    const S = this.s.shop, shut = S.st !== SH.open || S.shut, lit = !shut && (r.s.fl & VF.lights) > 0; m.geometry = this.geo(`truck${shut ? 's' : ''}${lit ? 'l' : ''}`, () => truckBody(0x2f7f74, shut, lit)); if (!lit) return; const c = Math.cos(r.a), s = Math.sin(r.a), y0 = this.v.w.groundY(r.x, r.z, .5); this.lights.push({ x: r.x + Math.sin(r.a) * -1.4, z: r.z + Math.cos(r.a) * -1.4, r: 9, c: [1.9, 1.45, .8] }); for (const [x, y, z] of BULBS) this.v.fx.glow(r.x + x * c + z * s, y0 + y - .03, r.z - x * s + z * c, .22, [1.5, 1.1, .5], .35 + .4 * night);
  }
  private vehicles(dt: number): void {
    const { s, v } = this, night = v.isNight; for (const [id, q] of this.cars) if (!s.vehs.has(id)) { q.m.removeFromParent(); this.cars.delete(id); }
    for (const [id, r] of s.vehs) {
      if (VEHS[r.d.k].boat) { this.fleet.draw(s, r, dt, Math.hypot(r.x - this.focus.x, r.z - this.focus.z), (x, z, q, k) => this.sea?.ripple(x, z, q, k)); continue; }
      let q = this.cars.get(id); const d = VEHS[r.d.k], far = Math.hypot(r.x - this.focus.x, r.z - this.focus.z); if (far > 70) { if (q) q.m.visible = false; continue; } const wreck = r.d.hp <= 0, mv = r.v > .08; if (!q) { q = { m: new THREE.Mesh(), mv: false }; q.m.receiveShadow = true; this.root.add(q.m); this.cars.set(id, q); v.terrain.rev++; }
      q.m.visible = true; if (!d.box) q.m.geometry = this.geo(`v${d.id}${r.d.c}${wreck ? 'w' : ''}`, () => vehicleBody(d.id, CAR_COLORS[r.d.c % CAR_COLORS.length], wreck)); q.m.material = v.terrain.mMain; if (q.mv !== mv) { q.mv = mv; v.terrain.rev++; } q.m.castShadow = v.q.dyn || !mv; const two = d.id === 'moto' || d.pedal, lean = two ? r.roll * (d.pedal ? 3 : 5) : r.roll, park = two && !r.d.seats[0] ? .13 : 0; q.m.position.set(r.x, v.w.groundY(r.x, r.z, .5) + (mv ? Math.sin(s.now * 31 + id) * .004 : 0), r.z); q.m.rotation.set(tilt(v.w, r.x, r.z, r.a, d.hl * .8), r.a, lean + park, 'YXZ'); if (d.box) this.gear.veh(r, q.m, dt); if (!v.q.dyn && mv) { const n = d.hl > 1.2 ? 3 : 1; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * d.hl * .85; v.chars.shadows.put(r.x + Math.sin(r.a) * o, .02, r.z + Math.cos(r.a) * o, d.hw * 1.35); } }
      if (id === TRUCK) this.stall(q.m, r, night);
      const on = (r.s.fl & VF.engine) > 0, L = HEADLIGHTS[d.id]; if (r.s.fl & VF.lights && L && !wreck) { const l = L[0], z = l[2]; this.lights.push({ x: r.x + Math.sin(r.a) * z, z: r.z + Math.cos(r.a) * z, r: d.pedal ? 15 : 26, c: [2.3, 2.15, 1.75], a: r.a, half: .5 }); const k = .4 + .6 * night; this.lamp(r, L, 1, 1.15, [1.5, 1.35, 1.05], k); this.lamp(r, TAILLIGHTS[d.id], -1, .6, [1.3, .06, .04], k * .7); } if (r.s.fl & VF.brake && !wreck) this.lamp(r, TAILLIGHTS[d.id], -1, .8, [1.6, .08, .05], 1); if (r.s.fl & VF.brake && night > .2) this.lights.push({ x: r.x - Math.sin(r.a) * d.hl, z: r.z - Math.cos(r.a) * d.hl, r: 3.5, c: [1.1, .08, .06] });
      if (r.d.hp < d.hp * .3 && r.d.hp > 0 && on && Math.random() < dt * 7) v.fx.spawn({ x: r.x + Math.sin(r.a) * d.hl * .7, y: 1, z: r.z + Math.cos(r.a) * d.hl * .7, vy: .9, s0: .2, s1: .9, life: 1.6, r: .2, gg: .2, b: .2, a: .35 }); if (on && Math.random() < dt * 5) v.fx.spawn({ x: r.x - Math.sin(r.a) * d.hl, y: .3, z: r.z - Math.cos(r.a) * d.hl, vy: .3, s0: .08, s1: .35, life: .9, r: .5, gg: .5, b: .52, a: .14 }); if (r.s.fl & VF.horn && !d.box) this.snd.horn(id, r.x, r.z, d.id); if (mv && r.v > 9 && Math.random() < dt * 10 && v.w.floor[Math.floor(r.z) * MAP + Math.floor(r.x)] < 2) v.fx.puff(r.x - Math.sin(r.a) * d.hl, .15, r.z - Math.cos(r.a) * d.hl, [.42, .34, .24], 1, .7); this.snd.engine(id, on, r.x, r.z, r.v / d.top, d.id);
    }
  }
  private ground(dt: number): void {
    this.itemT -= dt; const { s, v } = this, mv = Math.hypot(s.x - this.itemAt[0], s.z - this.itemAt[1]) > 11; if (!(this.itemsDirty || mv) || this.itemT > 0) return; this.itemT = .18; this.itemsDirty = false; this.itemAt = [s.x, s.z]; const m = new Merge(); for (const i of s.items.values()) if (Math.abs(i.x - s.x) < 36 && Math.abs(i.z - s.z) < 36) m.add(groundGeo(i.t), i.x, v.w.groundY(i.x, i.z) + .01, i.z, hash01(i.u) * TAU);
    const g = m.build(); if (this.items) { this.items.geometry.dispose(); if (!g) { this.items.removeFromParent(); this.items = undefined; } } if (!g) return; if (!this.items) { this.items = new THREE.Mesh(g, v.terrain.mMain); this.items.matrixAutoUpdate = false; this.items.receiveShadow = true; this.root.add(this.items); } else this.items.geometry = g; this.items.material = v.terrain.mMain; this.items.castShadow = false;
  }

  /** จดหมายและกล่องที่ซ่อนไว้มีประกายจาง ๆ ให้สังเกตเห็นในห้องมืด */
  private papers(): void {
    const { s, v } = this; if (s.dead) return; for (const o of s.papers) { const x = o.x + .5, z = o.z + .5, d = Math.hypot(x - s.x, z - s.z); if (d > 12 || !this.onScreen(x, z, 0) || !v.w.los(s.x, s.z, x, z)) continue; const k = (.5 + .5 * Math.sin(s.now * 2.6 + o.id)) ** 2 * clamp((12 - d) / 4, 0, 1); v.fx.glow(x, v.w.groundY(x, z) + .22, z, .5, [1.25, 1, .55], .1 + k * .26); v.fx.glow(x, v.w.groundY(x, z) + .3, z, .16, [1.4, 1.25, .9], k * .6); }
  }

  // ───────── แสง ─────────
  /** หาโคมและกองไฟรอบตัว ทำทุก 0.3 วินาทีก็พอ */
  private scan(): void {
    const { s, v } = this, w = v.w, X = this.focus.x, Z = this.focus.z, l: [number, Light][] = [], night = v.isNight > .35; w.lamps.forEach((q, i) => { const d = Math.hypot(q.x - X, q.z - Z); if (d > 38) return; const on = q.kind === 'street' ? night && s.power : s.lit.has(i) && (s.power || powered(s, q.x, q.z)); if (!on) return; l.push([d, { x: q.x, z: q.z, r: q.r, c: [((q.c >> 16) & 255) / 255 * 1.1, ((q.c >> 8) & 255) / 255, (q.c & 255) / 255 * .9], key: i + 1 }]); }); l.sort((a, b) => a[0] - b[0]); this.lampL = l.slice(0, v.q.lights).map(q => q[1]);
    const own = this.deco.scan(s, X, Z, night); if (own.length) this.lampL = [...l, ...own].sort((a, b) => a[0] - b[0]).slice(0, v.q.lights).map(q => q[1]);
    const on = new Set<number>(); this.spotL.length = 0;
    for (const [id, o] of s.os) if (o.spot) {
      const q = w.objs.get(id), d = q ? Math.hypot(q.x - X, q.z - Z) : 99; if (!q || d > 52) continue; on.add(id); const lit = o.spot.on && powered(s, q.x, q.z), a = o.spot.a * Math.PI / 4; let m = this.heads.get(id); if (!m) { m = new THREE.Mesh(); m.receiveShadow = true; this.root.add(m); this.heads.set(id, m); }
      m.geometry = this.geo(lit ? 'spot1' : 'spot0', () => spotHead(lit)); m.material = v.terrain.mMain; m.position.set(q.x + .5, w.groundY(q.x + .5, q.z + .5) + 1.4, q.z + .5); m.rotation.y = a; if (lit) this.spotL.push({ x: q.x + .5, z: q.z + .5, r: SPOT_R, c: [2.5, 2.4, 2.1], a, half: SPOT_HALF });
    }
    for (const [id, m] of this.heads) if (!on.has(id)) { m.removeFromParent(); this.heads.delete(id); }
    this.hot.length = 0; for (const [id, o] of s.os) { if (!((o.fire ?? 0) > 0) && !o.gen?.on) continue; const q = w.objs.get(id); if (!q || Math.hypot(q.x - X, q.z - Z) > 40) continue; this.hot.push({ x: q.x + .5, z: q.z + .5, k: o.gen ? 'gen' : OBJS[q.t].id, r: id }); }
  }
  private fires(dt: number): void {
    const { s, v } = this, fk = (n: number): number => .88 + Math.sin(s.now * 11 + n) * .07 + Math.sin(s.now * 27 + n * 3) * .05; for (const h of this.hot) { if (h.k === 'gen') { if (Math.random() < dt * 4) v.fx.spawn({ x: h.x + .3, y: .8, z: h.z, vy: .8, vx: .2, s0: .1, s1: .5, life: 1.2, r: .3, gg: .3, b: .3, a: .2 }); this.snd.loop('gen', 'gen' + h.r, h.x, h.z, .5); continue; } const f = fk(h.r), t = h.k === 'torchstand'; v.fx.fire(h.x, t ? 1.42 : .1, h.z, t ? .42 : .8, dt, h.r, t ? 2 : 3); this.glow(h.x, h.z, t ? 8 : 9, 2.1 * f, 1.02 * f, .38 * f); this.snd.loop('fire', 'f' + h.r, h.x, h.z, t ? .25 : .5); }
    for (const q of s.fires.values()) { if (q.t < s.server) continue; const g = clamp(Math.min((q.t - s.server) / 2500, q.b ? (s.server - q.b) / FIRE_GROW : 1), .12, 1), f = fk(q.id) * g, n = Math.round(clamp(q.r * 3 + 3, 4, 10)); for (let i = 0; i < n; i++) { const a = i * 2.4 + q.id, r = q.r * .8 * g * Math.sqrt((i + .15) / n); v.fx.fire(q.x + Math.sin(a) * r, .03, q.z + Math.cos(a) * r, .8 + (i % 3) * .16, dt * .7, q.id * 9 + i, 2, g); } this.glow(q.x, q.z, 9.5, 2.4 * f, 1.1 * f, .36 * f); this.snd.loop('fire', 'm' + q.id, q.x, q.z, .8 * g); }
    for (let i = this.flashes.length - 1; i >= 0; i--) { const f = this.flashes[i]; f.t += dt; if (f.t > f.life) { this.flashes.splice(i, 1); continue; } const k = 1 - f.t / f.life; this.lights.push({ x: f.x, z: f.z, r: f.r, c: [f.c[0] * k, f.c[1] * k, f.c[2] * k] }); }
    for (let i = this.smokes.length - 1; i >= 0; i--) { const q = this.smokes[i]; q.t -= dt; if (q.t < 0) { this.smokes.splice(i, 1); continue; } if (Math.random() < dt * 14) v.fx.spawn({ x: q.x, y: .8, z: q.z, vx: .5 + Math.random() * .4, vy: 1.7 + Math.random(), vz: .2, s0: .3, s1: 2.6, life: 4.5, r: .9, gg: .12, b: .08, a: .5, vr: .5 }); }
  }
  /** แสงจากเปลวไฟ: กลางวันแดดกลบเกือบหมด กลางคืนสว่างเต็มที่ */
  private glow(x: number, z: number, r: number, R: number, G: number, B: number): void { const k = lerp(.22, 1, this.v.isNight); this.lights.push({ x, z, r, c: [R * k, G * k, B * k] }); }
  private flying(dt: number): void {
    const { v } = this; for (let i = this.flies.length - 1; i >= 0; i--) { const f = this.flies[i]; f.t += dt; const k = f.t / f.d; if (k >= 1) { f.mesh.removeFromParent(); this.flies.splice(i, 1); continue; } const x = lerp(f.x0, f.x1, k), z = lerp(f.z0, f.z1, k), y = (1.5 + f.h) * (1 - k) + Math.sin(k * Math.PI) * (1 + f.d); f.mesh.position.set(x, y, z); f.mesh.rotation.set(f.t * 11, 0, f.t * 5); if (f.fire) { v.fx.fire(x, y, z, .3, dt, i, 1); this.glow(x, z, 5, 1.6, .8, .3); } }
    const h = this.heli; if (!h) return; const t = (this.s.server - h.t) / 1000 / h.d; if (t > 1.02 && !h.land) { h.m.removeFromParent(); this.heli = undefined; this.snd.stop('heli'); return; } const k = clamp(t, 0, 1), e = h.land ? 1 - (1 - k) ** 2.2 : k, x = lerp(h.x0, h.x1, e), z = lerp(h.z0, h.z1, e), y = h.land ? lerp(20, .35, clamp((k - .55) / .45, 0, 1) ** .8) : h.idle ? lerp(.35, 20, clamp(k * 2.2, 0, 1)) : 16, want = angTo(h.x1 - h.x0, h.z1 - h.z0);
    h.m.position.set(x, y + Math.sin(this.s.now * 1.7) * .12, z); h.m.rotation.set(h.land && k < .8 ? .12 : k > .98 ? 0 : .16, want, Math.sin(this.s.now * .9) * .03, 'YXZ'); h.rotor.rotation.y += dt * 26; this.snd.loop('heli', 'heli', x, z, 1.6); if (y < 7 && Math.random() < dt * 40) { const a = Math.random() * TAU; v.fx.spawn({ x: x + Math.sin(a) * 2, y: .15, z: z + Math.cos(a) * 2, vx: Math.sin(a) * 7, vz: Math.cos(a) * 7, drag: 1.5, s0: .4, s1: 1.6, life: 1.1, r: .45, gg: .4, b: .3, a: .3 }); } if (h.land && k >= 1) this.v.shake = Math.max(this.v.shake, .05);
  }

  // ───────── เหตุการณ์จากเซิร์ฟเวอร์ ─────────
  private near(x: number, z: number, r = 1.2): RZ | undefined { let o: RZ | undefined, d = r; for (const q of this.s.zeds.values()) { const k = Math.hypot(q.x - x, q.z - z); if (k < d) { d = k; o = q; } } return o; }
  light(x: number, z: number, r: number, c: [number, number, number], life: number): void { this.flashes.push({ x, z, r, c, t: 0, life }); }
  event(m: Extract<S2C, { k: 'fx' }>): void {
    if (this.toys.event(m, (x, z, r, c, t) => this.light(x, z, r, c, t), document.querySelector('.hud'))) return;
    if (this.gear.event(m)) return;
    const { v, s } = this, F = v.fx, x = m.x, z = m.z, y = v.w.groundY(x, z), a = m.a ?? 0, me = m.p === s.id, d = Math.hypot(x - s.x, z - s.z), dx = Math.sin(a), dz = Math.cos(a), hit = (n: number, big: number): void => { const q = this.near(x, z); if (q) q.flash = 1; F.blood(x, y + 1.15, z, dx, dz, n); if (Math.random() < big) F.decal(x + dx * .5 + (Math.random() - .5) * .5, y, z + dz * .5 + (Math.random() - .5) * .5, .4 + Math.random() * .7, 1); };
    switch (m.t) {
      case 'hitb': hit(7, .5); break; case 'hitc': hit(11, .8); break; case 'hitg': hit(13, .9); break; case 'ghosthit': { const q = this.near(x, z, 1.8); if (q) q.flash = 1; F.puff(x, y + 1.6, z, [.4, .5, .6], 5, .6); break; } case 'ghostgone': F.puff(x, y + 1.2, z, [.5, .6, .8], 18, 1.4); this.light(x, z, 9, [1, 1.6, 2.2], .5); break;
      case 'die': case 'dieg': F.blood(x, y + .9, z, 0, 0, 12); F.decal(x, y, z, 1.1 + Math.random() * .7, 0); F.decal(x + (Math.random() - .5), y, z + (Math.random() - .5), .8, 1); break; case 'thud': { const q = this.near(x, z); if (q) q.flash = .4; F.puff(x, y + .9, z, [.5, .48, .42], 2, .3); break; }
      case 'hurt': { const r = s.pls.get(m.p ?? 0); if (r) r.fl2 = 1; F.blood(x, y + 1.2, z, dx, dz, 6); if ((m.b ?? 0) > 4) F.decal(x, y, z, .5, 1); if (me) v.shake = Math.max(v.shake, Math.min(1.1, .3 + (m.b ?? 0) * .04)); break; } case 'drip': F.decal(x, y, z, .16 + Math.random() * .16, 0); break; case 'spike': F.blood(x, y + .4, z, 0, 0, 6); F.decal(x, y, z, .5, 1); break;
      case 'shot': { const r = s.pls.get(m.p ?? 0), X = me ? s.x : r?.x ?? x, Z = me ? s.z : r?.z ?? z, sling = def(m.i ?? 0).id === 'slingshot' || !!def(m.i ?? 0).gun?.bow, x0 = X + dx * .75, z0 = Z + dz * .75, h = (me ? s.up > 0 : !!r?.s.up) ? TOWER_H : 0; if (!sling) { F.muzzle(x0, y + 1.38 + h, z0, a, 1); this.light(x0, z0, 11, [3.4, 2.5, 1.3], .09); if (me) v.shake = Math.max(v.shake, .35); F.spawn({ x: X + dx * .3, y: y + 1.4 + h, z: Z + dz * .3, vx: dz * 1.6, vy: 1.8, vz: -dx * 1.6, g: 9.8, s0: .035, s1: .035, life: .9, r: 1.6, gg: 1.1, b: .4, type: 3, vr: 14, floor: y + .02 }); }
        const L = m.l ?? []; for (let i = 0; i < L.length; i += 2) { const ex = L[i] - x0, ez = L[i + 1] - z0, n = Math.hypot(ex, ez) || 1, sp = sling ? 26 : 95; F.spawn({ x: x0, y: y + 1.36 + h, z: z0, vx: ex / n * sp, vy: h ? -h / n * sp : 0, vz: ez / n * sp, s0: sling ? .06 : .075, s1: .05, life: Math.min(.3, n / sp), r: sling ? .5 : 4.5, gg: sling ? .5 : 3, b: sling ? .5 : 1.4, a: 1, add: sling ? 0 : 1, type: 1 }); if (!sling) { F.puff(L[i], y + 1.1, L[i + 1], [.55, .52, .46], 2, .2); } } break; }
      case 'throw': { const L = m.l ?? [x, z], g = this.geo('i' + m.i, () => itemGeo(m.i ?? 0)), q = new THREE.Mesh(g, v.terrain.mMain); this.root.add(q); this.flies.push({ mesh: q, x0: x, z0: z, x1: L[0], z1: L[1], t: 0, d: m.b ?? .6, fire: def(m.i ?? 0).throws === 'fire', h: (Math.hypot(s.x - x, s.z - z) < .6 && s.up) || [...s.pls.values()].some(r => r.s.up && Math.hypot(r.x - x, r.z - z) < .6) ? TOWER_H : 0 }); break; }
      case 'molotov': case 'boom': { const big = m.t === 'boom' ? 1.6 : 1; for (let i = 0; i < 26 * big; i++) { const q = Math.random() * TAU, w = 1 + Math.random() * 4 * big; F.spawn({ x, y: y + .3, z, vx: Math.sin(q) * w, vy: 1 + Math.random() * 4 * big, vz: Math.cos(q) * w, drag: 2.6, s0: .7 * big, s1: .15, life: .45 + Math.random() * .4, r: 3, gg: 1.3, b: .3, a: .8, add: 1, type: 2, vr: 3 }); } for (let i = 0; i < 9 * big; i++) F.spawn({ x: x + (Math.random() - .5) * 2, y: y + .6, z: z + (Math.random() - .5) * 2, vy: 1.3 + Math.random(), s0: .6, s1: 2.6 * big, life: 2.4, r: .14, gg: .13, b: .12, a: .5, vr: .4 }); F.decal(x, y, z, 3.4 * big, 2); this.light(x, z, 15 * big, [4, 2.2, .8], .5); v.shake = Math.max(v.shake, clamp(1.6 * big - d * .05, 0, 1.6)); break; }
      case 'bang': F.spawn({ x, y: y + .15, z, s0: .7, s1: .2, life: .09, r: 5, gg: 3.6, b: 1.6, add: 1, type: 5 }); F.puff(x, y + .2, z, [.6, .58, .55], 2, .4); F.chips(x, y + .1, z, 0xd22c22, 5); this.light(x, z, 6, [3, 2.2, 1.2], .08); break; case 'stone': F.chips(x, y + .1, z, 0x9a9a92, 5); break;
      case 'glass': F.chips(x, y + 1.1, z, 0xcfeaf4, 16); break; case 'break': F.chips(x, y + .9, z, 0x8a6a44, 14); F.puff(x, y + .5, z, [.45, .4, .32], 5, .8); break; case 'crack': case 'bash': F.chips(x, y + 1, z, 0x9a7a50, m.t === 'crack' ? 8 : 3); break; case 'bashm': case 'spark': case 'plate': case 'crash': for (let i = 0; i < (m.t === 'crash' ? 16 : 6); i++) F.spawn({ x, y: y + .9, z, vx: (Math.random() - .5) * 6, vy: Math.random() * 3, vz: (Math.random() - .5) * 6, g: 9.8, s0: .04, s1: .02, life: .5, r: 4, gg: 2.4, b: .8, add: 1, type: 1, floor: y + .02 }); if (m.t === 'crash') { v.shake = Math.max(v.shake, clamp(.2 + (m.b ?? 4) * .07 - d * .05, 0, 1.4)); F.chips(x, y + .5, z, 0x9aa0a4, 6); } break;
      case 'puke': { const r = s.pls.get(m.p ?? 0); setTimeout(() => { const X = (me ? s.x : r?.x ?? x) + dx * .4, Z = (me ? s.z : r?.z ?? z) + dz * .4; for (let i = 0; i < 16; i++) { const w = .5 + Math.random() * 1.1; F.spawn({ x: X, y: y + 1.05, z: Z, vx: dx * w + (Math.random() - .5) * .35, vy: Math.random() * .5, vz: dz * w + (Math.random() - .5) * .35, g: 9.8, s0: .04 + Math.random() * .05, s1: .03, life: .55 + Math.random() * .3, r: .42, gg: .36, b: .13, a: .95, type: 1, floor: y + .02 }); } F.decal(X + dx * .35, y, Z + dz * .35, .85, 4, .85); }, 480); break; }
      case 'cough': { const r = s.pls.get(m.p ?? 0), w = me ? s.a : r?.a ?? 0; F.puff((me ? s.x : r?.x ?? x) + Math.sin(w) * .35, y + 1.5, (me ? s.z : r?.z ?? z) + Math.cos(w) * .35, [.7, .73, .72], 2, .12); break; }
      case 'nest': for (let i = 0; i < 9; i++) F.spawn({ x: x + (Math.random() - .5) * 1.6, y: y + .7 + Math.random() * .8, z: z + (Math.random() - .5) * 1.6, vx: (Math.random() - .5) * 1.6, vy: (Math.random() - .4) * .7, vz: (Math.random() - .5) * 1.6, s0: .035, s1: .035, life: 1.4 + Math.random(), r: .015, gg: .015, b: .015, a: 1, type: 1 }); break;
      case 'nestb': for (let i = 0; i < 14; i++) F.spawn({ x: x + (Math.random() - .5) * 1.8, y: y + .5 + Math.random() * .6, z: z + (Math.random() - .5) * 1.8, vx: (Math.random() - .5) * 1.4, vy: 1.6 + Math.random() * 2.2, vz: (Math.random() - .5) * 1.4, drag: .6, s0: .06, s1: .02, life: 1.1 + Math.random(), r: 4, gg: 1.9, b: .4, add: 1, type: 1 }); F.puff(x, y + 1.4, z, [.1, .09, .08], 5, 1.5); this.light(x, z, 11, [2.6, 1.3, .5], .6); break;
      case 'grid': for (let i = 0; i < 5; i++) F.spawn({ x, y: y + .15, z, vx: (Math.random() - .5) * 4, vy: 1 + Math.random() * 2, vz: (Math.random() - .5) * 4, g: 9.8, s0: .035, s1: .02, life: .4, r: 4, gg: 2.4, b: .8, add: 1, type: 1, floor: y + .02 }); F.puff(x, y + .1, z, [.42, .38, .32], 3, .5); break;
      case 'burst': F.puff(x, y + .3, z, [.5, .5, .5], 7, .8); F.chips(x, y + .3, z, 0x1c1d1f, 8); v.shake = Math.max(v.shake, clamp(.7 - d * .05, 0, .7)); break; case 'drag': F.puff(x, y + .08, z, [.42, .36, .28], 3, .6); break; case 'scorch': F.decal(x, y, z, 2.5, 2); this.smokes.push({ x, z, t: 9 }); break;
      case 'thunder': this.bolt = 1; this.snd.play('thunder', clamp(1.05 - (m.b ?? 1) * .16, .22, 1), 0, m.b ?? 1, 1, (m.b ?? 1) > 3); break;
      case 'splash': case 'pour': for (let i = 0; i < 9; i++) F.spawn({ x: x + (Math.random() - .5) * .3, y: y + .3, z: z + (Math.random() - .5) * .3, vx: (Math.random() - .5) * 1.6, vy: 1 + Math.random() * 1.4, vz: (Math.random() - .5) * 1.6, g: 9.8, s0: .045, s1: .03, life: .5, r: .6, gg: .75, b: .85, a: .8, type: 1 }); break;
      case 'chop': case 'rustle': case 'treefall': F.chips(x, y + (m.t === 'chop' ? 1 : 2.4), z, m.t === 'chop' ? 0xc29a62 : 0x4a7a34, m.t === 'treefall' ? 34 : 7); if (m.t === 'treefall') v.shake = Math.max(v.shake, clamp(.6 - d * .03, 0, .6)); break; case 'dig': F.chips(x, y + .1, z, 0x5a4028, 6); break; case 'saw': F.chips(x, y + .7, z, 0xd8bc86, 3); break; case 'hammer': F.puff(x, y + .9, z, [.6, .55, .45], 1, .2); break;
      case 'love': for (let i = 0; i < 5; i++) F.spawn({ x: x + (Math.random() - .5) * .5, y: y + .6, z: z + (Math.random() - .5) * .4, vy: .7, s0: .14, s1: .03, life: 1.1, r: 1.8, gg: .4, b: .7, add: 1, type: 5 }); break; case 'heal': for (let i = 0; i < 8; i++) F.spawn({ x: x + (Math.random() - .5) * .6, y: y + .5 + Math.random(), z: z + (Math.random() - .5) * .6, vy: .6, s0: .1, s1: .02, life: 1, r: .5, gg: 1.7, b: .9, add: 1, type: 5 }); break; case 'level': F.spawn({ x, y: y + .06, z, s0: .4, s1: 2.6, life: .7, r: 1.8, gg: 1.5, b: .5, add: 1, type: 4, a: .7 }); break;
      case 'carhit': F.blood(x, y + .8, z, dx, dz, 14); F.decal(x, y, z, 1.2, 1); v.shake = Math.max(v.shake, clamp(.5 - d * .05, 0, .5)); break; case 'smoke': this.smokes.push({ x, z, t: 90 }); break; case 'ignite': this.light(x, z, 7, [2, 1, .4], .4); break; case 'armor': F.puff(x, y + 1.2, z, [.6, .6, .62], 3, .3); break; case 'yelp': case 'cluck': case 'quack': case 'hisscat': case 'moo': { for (const b of s.beasts.values()) if (Math.hypot(b.x - x, b.z - z) < .8) b.fl2 = m.t === 'moo' ? 0 : .5; if (m.t === 'cluck' || m.t === 'quack') F.chips(x, y + .3, z, 0xe8e0d0, 4); break; } case 'stampede': F.puff(x, y + .3, z, [.42, .34, .24], 8, 1.4); break;
    }
    this.snd.fx(m, me, ((s.pubOf(m.p ?? 0)?.look.style ?? 0) & 7) > 3, v.w.indoor(s.x, s.z) > 0);
  }
  helicopter(m: Extract<S2C, { k: 'heli' }>): void {
    if (this.heli) this.heli.m.removeFromParent(); const g = new THREE.Group(), b = new THREE.Mesh(this.geo('heli', heliBody), this.v.terrain.mMain), r = new THREE.Mesh(this.geo('rotor', heliRotor), this.v.terrain.mMain); r.position.set(0, 2.62, .1); g.add(b, r); b.castShadow = this.v.q.dyn; this.root.add(g); this.heli = { m: g, rotor: r, x0: m.x0, z0: m.z0, x1: m.x1, z1: m.z1, d: m.d, t: m.t, land: !!m.land, idle: m.d < 20 && !m.land };
  }
  /** ล้างสิ่งที่ค้างจากโลกเดิม */
  reset(): void { this.boats?.reset(); this._gear?.reset(); for (const q of this.cars.values()) q.m.removeFromParent(); this.cars.clear(); for (const f of this.flies) f.mesh.removeFromParent(); this.flies = []; this.flashes = []; this.smokes = []; this.birds = []; if (this.heli) { this.heli.m.removeFromParent(); this.heli = undefined; } for (const m of this.heads.values()) m.removeFromParent(); this.heads.clear(); this.spotL = []; this.itemsDirty = true; this.lampL = []; this.hot = []; this.slow = 0; this.v.fx.clear(); this.snd.quiet(); }

  // ───────── น้ำหลาก ─────────
  private sea?: Water; private wadeT = new Map<object, number>(); private boats?: Fleet;
  private get fleet(): Fleet { return (this.boats ??= new Fleet(this.v, this.root, (k, f) => this.geo(k, f), this.snd)); }
  /** ผิวน้ำ วงคลื่นและหยดน้ำรอบตัวที่กำลังลุยน้ำ */
  private flood(dt: number, snap: boolean): void {
    const { s, v } = this, sea = (this.sea ??= new Water(v.scene, v.fx.amb)), L = sea.lv; if (L > -12) {
      const wet = (k: object, x: number, z: number, sp: number, r: number): void => {
        if (Math.abs(x - this.focus.x) > 22 || Math.abs(z - this.focus.z) > 22) return; const d = depthAt(s, x, z); if (d < 6 || d > 200) return; sea.ripple(x, z, r + Math.min(1, sp * .25), Math.min(1, .25 + sp * .4)); if (sp < .4) return;
        const t = (this.wadeT.get(k) ?? 0) + sp * dt; if (t < .75) { this.wadeT.set(k, t); return; } this.wadeT.set(k, 0); this.snd.at('wade', x, z, d > 25 ? .3 : .2, 14); const y = v.w.groundY(x, z) + d / 100; for (let i = 0; i < 3; i++) v.fx.spawn({ x: x + (Math.random() - .5) * .5, y: y + .03, z: z + (Math.random() - .5) * .5, vx: (Math.random() - .5) * 1.2, vy: .7 + Math.random() * 1.1, vz: (Math.random() - .5) * 1.2, g: 9.8, s0: .035, s1: .02, life: .35, r: .5, gg: .47, b: .4, a: .75, type: 1 });
      }; for (const r of s.pls.values()) if (!r.s.veh && !r.s.up) { const me = r.id === s.id; wet(r, me ? s.x : r.x, me ? s.z : r.z, me ? Math.hypot(s.vx, s.vz) : r.v, .9); } for (const z of s.zeds.values()) if (z.alpha > .3 && !isGhost(z.s.kind)) wet(z, z.x, z.z, z.v, .8);
    } sea.update(v.w, s.tide, this.focus.x, this.focus.z, s.rain, dt, snap);
  }

  // ───────── หนึ่งเฟรม ─────────
  draw(dt: number, snap: boolean, aim: { on: boolean; a: number; gun: boolean }): void {
    const { s, v } = this, c = v.chars, q = v.q; this.now += dt; this.nHeld = 0; this.lights.length = 0; this.labels.length = 0; c.begin(); v.beasts.begin(); this.slow -= dt; const my = s.pls.get(s.id), car = s.car;
    // จุดที่กล้องมอง: นำหน้าตามทิศที่เล็งหรือเดิน
    let lx = 0, lz = 0; if (s.on && !s.dead) { if (car) { lx = Math.sin(car.a) * car.s.v * .32; lz = Math.cos(car.a) * car.s.v * .32; } else if (aim.on) { const k = aim.gun ? 3.2 : 1.3; lx = Math.sin(aim.a) * k; lz = Math.cos(aim.a) * k; } else { lx = s.vx * .28; lz = s.vz * .28; } } const f = 1 - Math.exp(-dt * 3.2); this.lead[0] += (lx - this.lead[0]) * f; this.lead[1] += (lz - this.lead[1]) * f; this.focus.x = s.x + this.lead[0]; this.focus.z = s.z + this.lead[1]; const up = s.on && !s.dead && s.up > 0; this.focus.y = v.w.groundY(s.x, s.z) + (up ? TOWER_H : 0); v.lift = up ? 1.5 : 0; v.wide = up ? 1.32 : 1;
    // โจรยืนขวางทางอยู่: ขยับกล้องไปทางเขา ถอยออกนิดหนึ่ง จะได้เห็นทั้งสองฝั่ง
    if (this.lure.on) { this.focus.x += this.lure.x; this.focus.z += this.lure.z; v.wide *= 1 + this.lure.k; }
    const spot = s.on && !s.dead ? s.kit.view() : null; if (spot) { this.focus.x = spot.x; this.focus.z = spot.z; this.focus.y = v.w.groundY(spot.x, spot.z); v.wide *= spot.wide ?? 1; v.lift += spot.up ?? 0; }
    if (this.slow <= 0) { this.slow = .3; this.scan(); } const eye = this.eye(); this.vehicles(dt); this.ground(dt); this.gear.draw(dt);
    // ใกล้กล้องใช้โมเดลละเอียด ที่เหลือใช้โมเดลเบา
    const seen: [number, RZ][] = []; for (const z of s.zeds.values()) { if (s.now > z.chk) { z.chk = s.now + .1 + Math.random() * .08; z.vis = this.sees(eye, z.x, z.z, isGhost(z.s.kind) || z.s.fire); } z.alpha = clamp(z.alpha + (z.vis ? dt : -dt) * 6, 0, 1); if (z.alpha <= .01 || !this.onScreen(z.x, z.z)) continue; seen.push([(z.x - this.focus.x) ** 2 + (z.z - this.focus.z) ** 2, z]); }
    seen.sort((a, b) => a[0] - b[0]); const close = v.zoom < 24; if (my && !s.dead) this.player(my, dt, 0); for (const r of s.pls.values()) if (r.id >= NPC0) this.person(r, dt, close); else if (r !== my) this.player(r, dt, 0); this.papers(); seen.forEach(([, z], i) => this.zombie(z, dt, i < q.near && close ? 0 : 1)); this.corpses(q.near > 12 ? 20 : 8, dt); this.drawn = seen.length;
    this.toys.draw(dt);
    for (const b of s.beasts.values()) if (this.onScreen(b.x, b.z, .4)) this.beast(b, dt, Math.hypot(b.x - this.focus.x, b.z - this.focus.z) < (q.near > 12 ? 16 : 8)); this.flock(dt); for (let i = this.nHeld; i < this.held.length; i++) this.held[i].m.visible = false; this.fires(dt); this.flying(dt); for (const l of this.spotL) { this.lights.push(l); if (v.isNight > .15) v.fx.glow(l.x + Math.sin(l.a!) * .2, v.w.groundY(l.x, l.z) + 1.6, l.z + Math.cos(l.a!) * .2, .85, [1.5, 1.42, 1.2], .55); } for (const l of this.lampL) this.lights.push(l); if (this.lights.length > q.lights + 8) this.lights.length = q.lights + 8;
    // ตัวละครบังลำแสงไฟฉาย
    const bl = v.fields.blockers; bl.length = 0; if (this.lights.some(l => l.half !== undefined)) { for (const [d, z] of seen) { if (d > 260 || bl.length > (q.lite ? 24 : 70)) break; if (z.st !== ZT.down) bl.push(z.x, z.z); } if (!q.lite) for (const r of s.pls.values()) if (r !== my) bl.push(r.x, r.z); }
    this.bolt = Math.max(0, this.bolt - dt * 4.5);
    this.flood(dt, snap);
    if (v.isNight > .15) this.deco.draw(v.fx);
    c.end(); v.beasts.end(); c.shadows.flush(!q.dyn); v.render(dt, { hour: s.hour, rain: s.rain, power: s.power, flash: this.bolt * (.6 + .4 * Math.sin(this.now * 60)) }, this.focus, spot && s.kit.spy()?.free ? null : eye, this.lights, spot ? 0 : v.w.indoor(s.x, s.z), snap);
  }
  // ───────── เส้นเล็งและเงาสิ่งก่อสร้าง ─────────
  private line?: THREE.Mesh; private ring?: THREE.Mesh; private cone?: THREE.Mesh; private gho?: { k: string; g: THREE.Group; mesh: THREE.Mesh; pad: THREE.Mesh };
  private flat(kind: number): THREE.Mesh { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { c: { value: new THREE.Color(1, 1, 1) }, len: { value: 1 }, t: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: kind === 2 ? 'uniform vec3 c; uniform float len,t; varying vec2 q; void main(){ float x=abs(q.x-.5),h=q.y*.49,p=fwidth(x)*1.6; float e=smoothstep(p,0.,abs(x-h+p)),f=step(x,h); float a=(e*.8+f*.11)*smoothstep(.3,1.4,q.y*len)*(1.-q.y*.55); if(a<.01) discard; gl_FragColor=vec4(c,a); }' : kind ? 'uniform vec3 c; uniform float t; varying vec2 q; void main(){ vec2 p=q*2.-1.; float d=length(p); float a=smoothstep(1.,.96,d)*(smoothstep(.86,.9,d)*.95+.16); a+=smoothstep(.09,.05,d)*.8; if(a<.01) discard; gl_FragColor=vec4(c,a); }' : 'uniform vec3 c; uniform float len,t; varying vec2 q; void main(){ float y=q.y*len; float a=step(.42,fract(y*1.6-t*2.))*smoothstep(0.,.8,y)*(1.-q.y*.75); a*=smoothstep(.5,.2,abs(q.x-.5)); gl_FragColor=vec4(c,a*.85); }' })); m.renderOrder = 8; m.frustumCulled = false; this.root.add(m); return m; }
  /** เส้นเล็งปืน (r=0) พร้อมกรวยที่แคบลงเมื่อเล็งนิ่ง หรือจุดตกของที่จะโยน (r=รัศมี) */
  guide(o: { a: number; d: number; r: number; bad?: boolean } | null): void {
    if (this.line) this.line.visible = false; if (this.ring) this.ring.visible = false; if (this.cone) this.cone.visible = false; if (!o) return; const { s, v } = this, y = v.w.groundY(s.x, s.z) + .06, l = (this.line ??= this.flat(0)), lu = (l.material as THREE.ShaderMaterial).uniforms, dx = Math.sin(o.a), dz = Math.cos(o.a), len = Math.max(.2, o.d - .5); l.visible = true; l.position.set(s.x + dx * (.5 + len / 2), y, s.z + dz * (.5 + len / 2)); l.rotation.y = o.a + Math.PI; l.scale.set(.13, 1, len); lu.len.value = len; lu.t.value = s.now; (lu.c.value as THREE.Color).setRGB(o.bad ? 1.6 : 1.5, o.bad ? .2 : 1.3, o.bad ? .15 : .7);
    const G = !o.r && s.held && def(s.held.t).gun; if (G) { const h = Math.min(.7, spreadOf(G.spread, s.steady, true, s.lv('guns'), s.me, !!s.car, !!s.me.buff?.includes('drunk')) * mul(s, 'calm', .75) * 1.35), g = (this.cone ??= this.flat(2)), u = (g.material as THREE.ShaderMaterial).uniforms; g.visible = true; g.position.set(s.x + dx * o.d / 2, y, s.z + dz * o.d / 2); g.rotation.y = o.a + Math.PI; g.scale.set(Math.max(.1, 2 * o.d * Math.tan(h)), 1, o.d); u.len.value = o.d; const k = 1 - s.steady.t; (u.c.value as THREE.Color).setRGB(o.bad ? 1.6 : 1.1 + k * .5, o.bad ? .2 : 1.35 - k * .35, o.bad ? .15 : .75 - k * .4); }
    if (o.r) { const g = (this.ring ??= this.flat(1)), u = (g.material as THREE.ShaderMaterial).uniforms; g.visible = true; g.position.set(s.x + dx * o.d, y, s.z + dz * o.d); g.scale.set(o.r * 2, 1, o.r * 2); (u.c.value as THREE.Color).copy(lu.c.value as THREE.Color); }
  }
  /** สิ่งก่อสร้างที่กำลังจะวาง: เขียว = วางได้ แดง = วางไม่ได้ */
  ghost(o: { id: string; edge: boolean; h: number; x: number; z: number; w: number; d: number; r: number; west: boolean; ok: boolean } | null): void {
    if (!o) { if (this.gho) this.gho.g.visible = false; return; } const G = (this.gho ??= ((): { k: string; g: THREE.Group; mesh: THREE.Mesh; pad: THREE.Mesh } => { const g = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() } }, vertexShader: 'attribute vec4 col; varying vec3 n; varying vec3 k; void main(){ n=mat3(modelMatrix)*normal; k=col.rgb*col.rgb; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; varying vec3 n; varying vec3 k; void main(){ float l=.55+.45*max(0.,dot(normalize(n),normalize(vec3(.4,.8,.3)))); gl_FragColor=vec4(mix(k*2.2,c,.6)*l,.82); }' })), pad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .34, depthWrite: false })); mesh.frustumCulled = false; mesh.renderOrder = 6; pad.renderOrder = 5; g.add(mesh, pad); this.root.add(g); return { k: '', g, mesh, pad }; })());
    if (G.k !== o.id) { G.k = o.id; G.mesh.geometry.dispose(); if (o.edge) { const b = new Geo(); b.box(0, 0, 0, 1, o.h, .1, 0xc29a62); const m = new Merge(); m.add(b); G.mesh.geometry = m.build()!; } else { const m = new Merge(); m.add(prop(o.id, 0)); G.mesh.geometry = m.build() ?? new THREE.BufferGeometry(); } }
    G.g.visible = true; const y = this.v.w.groundY(o.x, o.z); G.g.position.set(o.x, y, o.z); G.mesh.rotation.y = o.edge ? (o.west ? Math.PI / 2 : 0) : -o.r * Math.PI / 2; G.pad.position.y = .05; G.pad.scale.set(o.edge ? (o.west ? .24 : 1) : o.w, 1, o.edge ? (o.west ? 1 : .24) : o.d); const c = (G.mesh.material as THREE.ShaderMaterial).uniforms.c.value as THREE.Color; c.setRGB(o.ok ? .25 : 1.5, o.ok ? 1.3 : .16, o.ok ? .4 : .12); (G.pad.material as THREE.MeshBasicMaterial).color.copy(c);
  }

  // ───────── หน้าเลือกตัวละคร ─────────
  private stg?: { w: unknown; x: number; z: number; yaw: number };
  /** หาที่โล่งใกล้จุดเริ่มที่มีบ้านเป็นฉากหลังและไม่มีอะไรบังกล้อง */
  private stage(): { x: number; z: number; yaw: number } {
    const w = this.v.w; if (this.stg?.w === w) return this.stg; const free = (x: number, z: number): boolean => { const i = idx(Math.floor(x), Math.floor(z)); return x > 3 && z > 3 && x < MAP - 3 && z < MAP - 3 && !w.bld[i] && !(w.at[i]?.length) && w.floor[i] !== FL.water && w.floor[i] !== FL.paddy && !w.kN[i] && !w.kW[i]; }; let best = { w, x: w.spawn.x, z: w.spawn.z, yaw: Math.PI / 4 }, top = -1e9;
    for (let r = 0; r < 46; r += 3) for (let k = 0; k < Math.max(1, r); k += 2) { const q = k / Math.max(1, r) * TAU, x = Math.floor(w.spawn.x + Math.sin(q) * r) + .5, z = Math.floor(w.spawn.z + Math.cos(q) * r) + .5; let ok = true; for (let j = -2; j <= 2 && ok; j++) for (let i = -2; i <= 2; i++) if (!free(x + i, z + j)) { ok = false; break; } if (!ok) continue;
      for (let y = 0; y < 8; y++) { const a = y * Math.PI / 4, dx = Math.sin(a), dz = Math.cos(a); let n = 0; for (let d = 1; d < 11 && n >= 0; d++) for (const o of [-1.6, 0, 1.6]) if (!free(x + dx * d + dz * o, z + dz * d - dx * o)) { n = -1; break; } if (n < 0) continue; let sc = 0; for (let d = 5; d < 22; d++) for (const o of [-7, -4, 0, 4, 7]) { const X = Math.floor(x - dx * d + dz * o), Z = Math.floor(z - dz * d - dx * o); if (!inMap(X, Z)) { sc -= 3; continue; } if (w.bld[idx(X, Z)]) sc += d < 7 ? .3 : 1; else if (w.at[idx(X, Z)]?.length) sc += .8; } const f = w.floor[idx(Math.floor(x), Math.floor(z))]; sc += f === FL.asphalt || f === FL.sidewalk ? 6 : 0; sc -= r * .25 - (y & 1 ? 2 : 0); if (sc > top) { top = sc; best = { w, x, z, yaw: a }; } } }
    return (this.stg = best);
  }
  lobby(dt: number, snap: boolean, me: { prof: number; look: Look3 } | null, ps: { prof: number; look: Look3 }[]): void {
    this.sea?.hide(); this.boats?.hide();
    this.v.lift = 0; this.v.wide = 1; const { v } = this, c = v.chars, g = this.stage(), tall = v.cam.aspect < 1; this.now += dt; this.nHeld = 0; this.lights.length = 0; this.labels.length = 0; c.begin(); v.beasts.begin(); v.yaw = v.yawTo = g.yaw + Math.sin(this.now * .11) * .07; v.pitch = .16; v.zoom = v.zoomTo = tall ? 7.2 : 7.4; const cy = Math.cos(g.yaw), sy = Math.sin(g.yaw), all = me ? [me, ...ps.slice(0, 6)] : ps.slice(0, 7);
    all.forEach((p, i) => { const k = i ? Math.ceil(i / 2) * (i & 1 ? -1 : 1) : 0, ox = k * .95, oz = -Math.abs(k) * .75 - (i ? .25 : 0), x = g.x + cy * ox + sy * oz, z = g.z - sy * ox + cy * oz; Object.assign(pa, { speed: 0, ph: 0, sneak: 0, aim: 0, hold: 0, act: 0, at: 0, down: 0, dead: 0, seat: 0, sleep: 0, time: this.now + i * 2.1, seed: i * 1.7 + 1, limp: 0, back: 0, strafe: 0, recoil: 0, drag: 0, chill: 0 }); const start = PROFS[p.prof].items.map(q => q[0]), wear = { head: start.find(q => def(OTI(q)).armor?.slot === 'head'), body: start.find(q => def(OTI(q)).armor?.slot === 'body'), bag: start.find(q => def(OTI(q)).bag) }; posePlayer(c.pose, pa); c.add(playerLook(p.prof, p.look, wear), x, v.w.groundY(x, z), z, g.yaw + .28 - k * .12, { alpha: 1, flash: 0, zombie: 0, dirt: .06, blood: 0, seed: i }, 0); c.shadows.put(x, v.w.groundY(x, z), z, .44); });
    this.focus.x = g.x; this.focus.z = g.z; this.focus.y = 0; for (let i = 0; i < this.held.length; i++) this.held[i].m.visible = false; c.end(); v.beasts.end(); c.shadows.flush(true); v.render(dt, { hour: 7.4, rain: 0, power: true, flash: 0 }, this.focus, null, this.lights, 0, snap);
  }
}
export type { GItem, RV };
export { OT };
