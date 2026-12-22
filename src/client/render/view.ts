/** ตัวเรนเดอร์หลัก: กล้อง แสงตามเวลา เงา การตัดหลังคา และรวมภาพ */
import * as THREE from 'three';
import { clamp, lerp, WALL_H } from '../../shared/const';
import type { World } from '../../shared/world';
import { Terrain } from './terrain';
import { Fields, type Light } from './fields';
import { Post } from './post';
import { Beasts, Chars } from './chars';
import { BEASTS, type Art } from './models';
import { Fx } from './fx';
import { U } from './mats';

export interface Quality { scale: number; shadow: number; samples: number; bloom: boolean; grass: number; radius: number }
export const QUALITY: Record<string, Quality> = {
  low: { scale: .8, shadow: 0, samples: 0, bloom: false, grass: 0, radius: 1.4 },
  medium: { scale: 1, shadow: 1024, samples: 2, bloom: true, grass: .5, radius: 1.6 },
  high: { scale: 1.5, shadow: 2048, samples: 4, bloom: true, grass: 1, radius: 2 },
};
export interface Eye { x: number; z: number; a: number; half: number; near: number; far: number }
export interface Env { hour: number; rain: number; power: boolean; flash: number }

type K = [number, number, number, number, number, number]; // ชั่วโมง, สีแสงหลัก, แรง, สีฟ้า, สีดิน, แรงแวดล้อม
const DAY: K[] = [[0, 0x7f9ad8, .42, 0x3a4c74, 0x1a2030, .62], [5, 0x7f9ad8, .42, 0x3a4c74, 0x1a2030, .62], [5.8, 0xc87a70, .5, 0x6a6e96, 0x2a2628, .9], [6.6, 0xffa060, 1.9, 0x9aa4c0, 0x4a3c34, 1.35], [8.5, 0xffdcae, 3.3, 0xa9c0d8, 0x6a5a44, 1.75], [12, 0xfff0d8, 3.9, 0xb2cade, 0x75674e, 2.0], [16, 0xffdca4, 3.5, 0xaebfd2, 0x6e5c44, 1.8], [17.6, 0xffa866, 2.5, 0xb09ab0, 0x5a4236, 1.45], [18.5, 0xd8705a, .95, 0x76709c, 0x32282c, 1.0], [19.3, 0x7f9ad8, .42, 0x3a4c74, 0x1a2030, .64], [24, 0x7f9ad8, .42, 0x3a4c74, 0x1a2030, .62]];
const c1 = new THREE.Color(), c2 = new THREE.Color(), v3 = new THREE.Vector3();

export class View {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 2, 240); terrain: Terrain; fields: Fields; post: Post; chars: Chars; beasts: Beasts; fx: Fx; sun = new THREE.DirectionalLight(0xffffff, 3); hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  /** กล้อง */
  yaw = Math.PI / 4; yawTo = Math.PI / 4; zoom = 27; zoomTo = 27; tx = 0; tz = 0; shake = 0; pitch = .93; time = 0; private night = 0; private cutB = 0; width = 1; height = 1; expo = 1; dark = 0;
  constructor(public canvas: HTMLCanvasElement, public w: World, public q: Quality, public art: Art) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false }); this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.toneMapping = THREE.NoToneMapping; this.r.info.autoReset = false;
    this.scene.background = new THREE.Color(0x0a0c0a); this.terrain = new Terrain(this.scene, w); this.terrain.density = q.grass; this.terrain.radius = q.radius; this.fields = new Fields(w); this.chars = new Chars(this.r, this.scene, art.people); this.beasts = new Beasts(this.r, this.scene, art.beasts); for (const [n, m] of art.models) if (BEASTS[n]) this.beasts.model(m); else this.chars.model(m); this.fx = new Fx(this.scene);
    this.scene.add(this.hemi, this.sun, this.sun.target); this.r.shadowMap.enabled = q.shadow > 0; this.r.shadowMap.type = THREE.PCFShadowMap; this.sun.castShadow = q.shadow > 0; const s = this.sun.shadow; s.mapSize.set(q.shadow || 512, q.shadow || 512); s.camera.near = 1; s.camera.far = 130; s.camera.left = s.camera.bottom = -34; s.camera.right = s.camera.top = 34; s.bias = -.0006; s.normalBias = .035; s.radius = 2.2; s.intensity = .92;
    this.post = new Post(4, 4, q.samples); this.post.bloom = q.bloom; this.resize();
  }
  setQuality(q: Quality): void {
    const o = this.q; this.q = q; this.terrain.radius = q.radius; if (o.grass !== q.grass) { this.terrain.density = q.grass; this.terrain.rebuildAll(); }
    this.r.shadowMap.enabled = q.shadow > 0; this.sun.castShadow = q.shadow > 0; if (q.shadow && q.shadow !== o.shadow) { this.sun.shadow.mapSize.set(q.shadow, q.shadow); this.sun.shadow.map?.dispose(); (this.sun.shadow as { map: unknown }).map = null; }
    if (o.samples !== q.samples) { const b = this.post.fin.uniforms; this.post = new Post(4, 4, q.samples); for (const k of ['hurt', 'panic', 'sick', 'dead', 'bri']) this.post.fin.uniforms[k].value = b[k].value; } this.post.bloom = q.bloom; this.scene.traverse(m => { const k = (m as THREE.Mesh).material as THREE.Material | undefined; if (k) k.needsUpdate = true; }); this.resize();
  }
  resize(): void {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, p = Math.min(devicePixelRatio || 1, 2) * (this.q.scale > 1 ? 1 : this.q.scale), k = Math.min(p, this.q.scale > 1 ? 1.75 : 1.25);
    this.width = w; this.height = h; this.r.setPixelRatio(k); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * k)), H = Math.max(2, Math.floor(h * k)); this.post.setSize(W, H); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  /** สภาพแสงตามเวลาและอากาศ */
  private env(e: Env): void {
    const h = ((e.hour % 24) + 24) % 24; let i = 0; while (i < DAY.length - 2 && h > DAY[i + 1][0]) i++; const a = DAY[i], b = DAY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), wet = e.rain;
    const mix = (k: 1 | 3 | 4): THREE.Color => c1.setHex(a[k]).lerp(c2.setHex(b[k]), t); const day = clamp((lerp(a[2], b[2], t) - .42) / 2.4, 0, 1); this.night = 1 - clamp((lerp(a[5], b[5], t) - .62) / .6, 0, 1);
    this.sun.color.copy(mix(1)).lerp(c2.set(.7, .78, .9), wet * .6 * day); this.sun.intensity = lerp(a[2], b[2], t) * (1 - wet * .72); this.hemi.color.copy(mix(3)).lerp(c2.set(.55, .6, .66), wet * .6 * day); this.hemi.groundColor.copy(mix(4)); this.hemi.intensity = lerp(a[5], b[5], t) * (1 - wet * .18) + e.flash * 5;
    const isDay = h > 5.4 && h < 18.9, u = isDay ? (h - 5.4) / 13.5 : ((h < 12 ? h + 24 : h) - 18.9) / 10.5, el = isDay ? lerp(.3, 1.08, Math.sin(u * Math.PI)) : .95, az = (u - .5) * -2.3; v3.set(Math.sin(-az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * .62 + .16).normalize();
    this.sun.position.copy(v3).multiplyScalar(62); U.uNight.value = this.night > .35 ? 1 : 0; U.uPower.value = e.power ? 1 : 0; U.uWet.value += (Math.min(1, wet * 1.6) - U.uWet.value) * .01; U.uWind.value = 1 + wet * 1.6;
    U.uSky.value.copy(this.hemi.color).multiplyScalar(this.hemi.intensity / Math.PI); this.fx.amb.value.copy(this.hemi.color).multiplyScalar(this.hemi.intensity / Math.PI * .9).add(c2.copy(this.sun.color).multiplyScalar(this.sun.intensity * .13)); this.expo = lerp(1.38, 1.2, this.night);
    U.uUnseen.value.setRGB(lerp(.56, .5, this.night), lerp(.6, .56, this.night), lerp(.68, .68, this.night)); (this.scene.background as THREE.Color).copy(U.uSky.value).multiplyScalar(.12);
  }
  get isNight(): number { return this.night; }
  render(dt: number, env: Env, focus: { x: number; y: number; z: number }, eye: Eye | null, lights: Light[], bld: number, snap = false): void {
    this.time += dt; U.uTime.value = this.time; this.env(env); const k = snap ? 1 : 1 - Math.exp(-dt * 9); this.tx += (focus.x - this.tx) * k; this.tz += (focus.z - this.tz) * k; let dy = this.yawTo - this.yaw; this.yaw += dy * (snap ? 1 : 1 - Math.exp(-dt * 8)); this.zoom += (this.zoomTo - this.zoom) * (snap ? 1 : 1 - Math.exp(-dt * 8)); void dy;
    const d = this.zoom * (this.cam.aspect < 1 ? lerp(1, 1.5, 1 - this.cam.aspect) : 1), cp = Math.cos(this.pitch), sh = this.shake * .25; this.shake *= Math.exp(-dt * 7); const jx = (Math.random() - .5) * sh, jz = (Math.random() - .5) * sh;
    this.cam.position.set(this.tx + Math.sin(this.yaw) * cp * d + jx, Math.sin(this.pitch) * d + .9, this.tz + Math.cos(this.yaw) * cp * d + jz); this.cam.lookAt(this.tx + jx, .9, this.tz + jz); this.cam.updateMatrixWorld();
    // ตัดหลังคาอาคารที่อยู่ข้างใน
    const B = bld ? this.w.buildings[bld - 1] : undefined; if (bld && bld !== this.cutB) { if (this.cutB && U.uCut.value > .05 && !snap) U.uCut.value = Math.max(0, U.uCut.value - dt * 9); else { this.cutB = bld; U.uCut.value = snap ? 1 : 0; } } else U.uCut.value = clamp(U.uCut.value + (bld ? dt * 4.5 : -dt * 4.5), 0, 1); if (!bld && U.uCut.value === 0) this.cutB = 0;
    const C = this.cutB ? this.w.buildings[this.cutB - 1] : B; U.uBld.value = this.cutB; if (C) U.uRect.value.set(C.x, C.z, C.x + C.w, C.z + C.d); U.uPl.value.set(eye?.x ?? this.tx, focus.y, eye?.z ?? this.tz); U.uHole.value += ((eye && !bld ? 1 : 0) - U.uHole.value) * Math.min(1, dt * 7); U.uSee.value = eye ? 1 : 0;
    // เงาแดดตามผู้เล่น
    const s = 68 / (this.q.shadow || 512) * 4, sx = Math.round(this.tx / s) * s, sz = Math.round(this.tz / s) * s; this.sun.target.position.set(sx, 0, sz); this.sun.position.x += sx; this.sun.position.z += sz; this.sun.target.updateMatrixWorld();
    this.terrain.update(this.tx, this.tz, dt, snap ? 99 : 1); this.fields.render(this.r, this.tx, this.tz, eye, lights); this.fx.update(dt, this.tx, this.tz, env.rain);
    const f = this.post.fin.uniforms; f.time.value = this.time; f.expo.value = this.expo; this.r.info.reset(); this.r.setRenderTarget(this.post.rt); this.r.render(this.scene, this.cam); this.post.render(this.r); this.r.setRenderTarget(null);
  }
  /** จุดบนพื้นใต้เมาส์ที่ความสูง y */
  pick(mx: number, my: number, y = 0): [number, number] { v3.set((mx / this.width) * 2 - 1, 1 - (my / this.height) * 2, .5).unproject(this.cam).sub(this.cam.position); const t = (y - this.cam.position.y) / (v3.y || -1e-4); return [this.cam.position.x + v3.x * t, this.cam.position.z + v3.z * t]; }
  project(x: number, y: number, z: number): [number, number, boolean] { v3.set(x, y, z).project(this.cam); return [(v3.x * .5 + .5) * this.width, (.5 - v3.y * .5) * this.height, v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1]; }
}
export { WALL_H };
