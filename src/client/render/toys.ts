/** ของเล่นที่ขยับได้: ลูกบอล ป้ายเส้นชัย ตัวโน้ตจากลำโพง และพลุ */
import * as THREE from 'three';
import { angTo } from '../../shared/const';
import type { S2C } from '../../shared/net';
import { BALL, BALLS } from '../../shared/play';
import type { Sound } from '../sound';
import type { Sim } from '../world';
import { GLOW, Geo, M } from './geo';
import type { View } from './view';

type V3 = [number, number, number];
/** สีพลุ: แดง ทอง เขียว ฟ้า ม่วง */
const HUE: V3[] = [[4.2, .8, .7], [4, 2.7, .7], [.8, 3.6, 1.2], [.8, 1.9, 4.4], [3, .9, 4]], WEB = ['255,96,80', '255,206,96', '120,255,150', '120,180,255', '230,130,255'];
const Q = new THREE.Quaternion(), AX = new THREE.Vector3();
/** ลูกหนังขาวดำเก่า ๆ */
function ballGeo(): THREE.BufferGeometry { const g = new Geo(); g.mat = M.plain; g.ball(0, -.13, 0, .13, 0xf0ece0, 1, 14, 10, .95); const P = (1 + Math.sqrt(5)) / 2; for (const [x, y, z] of [[0, 1, P], [0, -1, P], [0, 1, -P], [0, -1, -P], [1, P, 0], [-1, P, 0], [1, -P, 0], [-1, -P, 0], [P, 0, 1], [-P, 0, 1], [P, 0, -1], [-P, 0, -1]]) { const l = Math.hypot(x, y, z); g.push().rotY(Math.atan2(x, z)).rotX(Math.acos(y / l)); g.cyl(0, .118, 0, .046, .016, 0x25282b, 5, .038); g.pop(); } return g.build(); }
/** ซุ้มเส้นชัย ธงตาหมากรุก */
function gate(): THREE.BufferGeometry { const g = new Geo(); g.mat = M.plain; for (const s of [-1, 1]) { g.cyl(s * 2.2, 0, 0, .06, 2.7, 0xe8e4da, 7); g.cyl(s * 2.2, 0, 0, .22, .08, 0x3a3f43, 9); g.glow = GLOW.always; g.ball(s * 2.2, 2.7, 0, .09, 0xffd24a, 1, 8, 6); g.glow = GLOW.none; } for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) g.box(-2.2 + (i + .5) * 4.4 / 14, 2.05 + j * .3, 0, 4.4 / 14, .3, .03, (i + j) & 1 ? 0x1d2022 : 0xf4f2ea, { lo: 1, bottom: true }); return g.build(); }

export class Toys {
  private balls = new Map<number, { m: THREE.Mesh; x: number; z: number; /** ที่เซิร์ฟเวอร์บอกล่าสุดกับความเร็ว */ sx: number; sz: number; vx: number; vz: number }>(); private bg?: THREE.BufferGeometry; private fin?: THREE.Mesh; private note = 0; /** ลำโพงที่กำลังเปิดเพลง */ songs: { x: number; z: number }[] = [];
  constructor(private v: View, private s: Sim, private snd: Sound, private root: THREE.Object3D) {}
  draw(dt: number): void {
    const { v, s } = this; for (const [id, b] of this.balls) if (!s.beasts.has(id)) { b.m.removeFromParent(); this.balls.delete(id); }
    for (let i = 0; i < BALLS; i++) { const r = s.beasts.get(BALL + i); if (!r) continue; let b = this.balls.get(r.id); if (!b) { b = { m: new THREE.Mesh(this.bg ??= ballGeo(), v.terrain.mMain), x: r.x, z: r.z, sx: r.x, sz: r.z, vx: 0, vz: 0 }; b.m.receiveShadow = true; this.root.add(b.m); this.balls.set(r.id, b); } const [X, Z] = this.lead(r, b, dt), dx = X - b.x, dz = Z - b.z, d = Math.hypot(dx, dz); b.x = X; b.z = Z; if (d > 1e-4 && d < 2) b.m.quaternion.premultiply(Q.setFromAxisAngle(AX.set(dz / d, 0, -dx / d), d / .13)); b.m.material = v.terrain.mMain; b.m.castShadow = v.q.dyn; const y = v.w.groundY(X, Z) * .5; b.m.position.set(X, y + .13, Z); if (!v.q.dyn) v.chars.shadows.put(X, y + .02, Z, .2); }
    const R = s.fun.r, on = R && R.st < 3 && Math.hypot(R.x - s.x, R.z - s.z) < 60; if (on) { this.fin ??= this.root.add(new THREE.Mesh(gate(), v.terrain.mMain)).children.at(-1) as THREE.Mesh; this.fin.visible = true; this.fin.material = v.terrain.mMain; this.fin.position.set(R.x, v.w.groundY(R.x, R.z) * .5, R.z); this.fin.rotation.y = angTo(R.sx - R.x, R.sz - R.z); } else if (this.fin) this.fin.visible = false;
    this.note -= dt; if (this.note < 0) { this.note = .32; for (const o of this.songs) if (Math.hypot(o.x - s.x, o.z - s.z) < 26) { const c = HUE[Math.floor(Math.random() * 5)], a = Math.random() * 6.28; v.fx.spawn({ x: o.x + Math.cos(a) * .3, y: 1.2, z: o.z + Math.sin(a) * .3, vx: Math.cos(a) * .35, vy: .9, vz: Math.sin(a) * .35, s0: .1, s1: .03, life: 1.3, r: c[0] * .5, gg: c[1] * .5, b: c[2] * .5, a: .8, add: 1 }); } }
  }
  /** ภาพของลูกบอลมาช้ากว่าตัวเราที่เดินไปแล้วราว 0.2 วินาที ตอนเลี้ยงบอลเองจึงเลื่อนลูกไปข้างหน้าตามความเร็ว และไม่ให้จมอยู่ใต้เท้า */
  private lead(r: { x: number; z: number }, b: { x: number; z: number; sx: number; sz: number; vx: number; vz: number }, dt: number): [number, number] {
    const { s } = this, k = Math.min(1, dt * 14), t = Math.max(dt, .004); b.vx += ((r.x - b.sx) / t - b.vx) * k; b.vz += ((r.z - b.sz) / t - b.vz) * k; b.sx = r.x; b.sz = r.z; if (Math.hypot(r.x - b.x, r.z - b.z) > 4) { b.vx = b.vz = 0; return [r.x, r.z]; }
    const near = s.car || s.dead ? 0 : Math.max(0, Math.min(1, (4.5 - Math.hypot(r.x - s.x, r.z - s.z)) / 2.5)), q = near * (.1 + Math.min(.12, s.ping / 2000)), l = Math.hypot(b.vx, b.vz) * q, f = l > 1.5 ? 1.5 / l * q : q, [tx, tz] = q ? s.w.move(r.x, r.z, b.vx * f, b.vz * f, .13) : [r.x, r.z], e = near ? 1 - Math.exp(-dt * 20) : 1; let x = b.x + (tx - b.x) * e, z = b.z + (tz - b.z) * e;
    const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), v = Math.hypot(s.vx, s.vz); if (near === 1 && d < .42 && v > .4) { const ax = s.vx / v * .65 + (d > .02 ? dx / d : 0) * .35, az = s.vz / v * .65 + (d > .02 ? dz / d : 0) * .35, n = Math.hypot(ax, az) || 1; [x, z] = s.w.move(s.x, s.z, ax / n * .42, az / n * .42, .13); } return [x, z];
  }
  /** เอฟเฟกต์ของกิจกรรม คืน true ถ้าเป็นของเรา */
  event(m: Extract<S2C, { k: 'fx' }>, light: (x: number, z: number, r: number, c: V3, life: number) => void, host: HTMLElement | null): boolean {
    const { v, s, snd } = this, F = v.fx, { x, z } = m, y = v.w.groundY(x, z), d = Math.hypot(x - s.x, z - s.z); switch (m.t) {
      case 'ball': snd.at((m.b ?? 0) > 1 ? 'thud' : 'stepc', x, z, (m.b ?? 0) > 1 ? .7 : .4, 26, (m.b ?? 0) > 1 ? 1.35 : 1); if (m.b === 2) F.puff(x, y + .08, z, [.5, .45, .36], 3, .3); return true;
      case 'goal': snd.at('gong', x, z, .7, 60, 1.25); snd.at('ok', x, z, .8, 60); this.sparks(x, y + 1.4, z, HUE[1], 26, 2.6, .9); return true; case 'cheer': snd.at('ok', x, z, .7, 40); this.sparks(x, y + 2, z, HUE[1], 22, 2.2, .9); this.sparks(x, y + 2, z, HUE[3], 14, 2, .9); return true;
      case 'fuse': snd.at('ignite', x, z, .7, 24); snd.at('hiss', x, z, .3, 18, 1.5); for (let i = 0; i < 40; i++) F.spawn({ x: x + (Math.random() - .5) * .1, y: y + .1 - i * .02, z: z + (Math.random() - .5) * .1, vx: (Math.random() - .5) * 1.4, vy: 1 + Math.random() * 1.6, vz: (Math.random() - .5) * 1.4, g: 5, s0: .05, s1: .02, life: .4 + i * .045, r: 4, gg: 2.4, b: .8, a: .9, add: 1 }); return true;
      case 'fwork': this.burst(x, y, z, d, m.i ?? 0, m.b ?? 0, light, host); return true;
    } return false;
  }
  private sparks(x: number, y: number, z: number, c: V3, n: number, sp: number, life: number): void { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u) * sp * (.6 + Math.random() * .5); this.v.fx.spawn({ x, y, z, vx: Math.cos(a) * q, vy: u * sp * .8 + .8, vz: Math.sin(a) * q, g: 3.2, drag: 1.1, s0: .11, s1: .02, life: life * (.7 + Math.random() * .6), r: c[0], gg: c[1], b: c[2], a: 1, add: 1 }); } }
  private burst(x: number, y: number, z: number, d: number, seed: number, n: number, light: (x: number, z: number, r: number, c: V3, life: number) => void, host: HTMLElement | null): void {
    const { v, s, snd } = this, F = v.fx, c = HUE[seed % 5], c2 = HUE[(seed + 2) % 5], a = seed * 2.4, X = x + Math.cos(a) * 1.3, Z = z + Math.sin(a) * 1.3, H = 5.6 + (seed % 3) * .9; if (d < 60) {
      snd.at('whistle2', x, z, .35, 50, 1.6); for (let i = 0; i < 12; i++) { const t = i / 12; F.spawn({ x: x + (X - x) * t, y: y + H * t, z: z + (Z - z) * t, vy: .4, s0: .13, s1: .02, life: .16 + t * .3, r: 3.6, gg: 2.2, b: .9, a: .9, add: 1 }); }
      setTimeout(() => { if (!s.on) return; const k = v.q.near > 12 ? 90 : 54, sp = 6.4; for (let i = 0; i < k; i++) { const u = 1 - 2 * (i + .5) / k, w = i * 2.39996, q = Math.sqrt(1 - u * u), e = i % 3 ? c : c2, f = sp * (.92 + Math.random() * .16) * (i % 3 ? 1 : .55); F.spawn({ x: X, y: y + H, z: Z, vx: Math.cos(w) * q * f, vy: u * f * .8 + .6, vz: Math.sin(w) * q * f, g: 1.6, drag: 1.7, s0: .24, s1: .04, life: 1.15 + Math.random() * .5, r: e[0], gg: e[1], b: e[2], a: 1, add: 1 }); } F.spawn({ x: X, y: y + H, z: Z, s0: 3.4, s1: .4, life: .22, r: 5, gg: 4.4, b: 3.6, add: 1, type: 5 }); light(X, Z, 24, [c[0] * .42, c[1] * .42, c[2] * .42], .7); snd.at('boom', x, z, .55, 90, 1.5); snd.at('spark', x, z, .5, 40); v.shake = Math.max(v.shake, d < 12 ? .12 : 0); }, 330);
    }
    // คนที่อยู่ไกล: แสงวาบที่ขอบจอทางนั้น กับเสียงตุ้มตามมาทีหลัง
    if (d > 24 && host) setTimeout(() => { if (!s.on) return; const [ox, oy] = v.project(s.x, 0, s.z), [qx, qy] = v.project(s.x + (x - s.x) / d * 6, 0, s.z + (z - s.z) / d * 6), W = v.width, h = v.height, cx = W / 2, cy = h / 2, dx = qx - ox, dy = qy - oy, k = Math.min(cx / Math.abs(dx || 1), cy / Math.abs(dy || 1)), e = document.createElement('div'); e.className = 'fwg'; e.style.cssText = `left:${(cx + dx * k).toFixed(0)}px;top:${(cy + dy * k).toFixed(0)}px;--c:${WEB[seed % 5]}`; host.append(e); setTimeout(() => e.remove(), 1200); setTimeout(() => snd.play('boom', Math.max(.05, .3 - d / 900), snd.pan(x, z), 0, 1.1, true), Math.min(1500, d * 3)); }, 330); void n;
  }
}
