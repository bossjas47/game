/** ตัวเรนเดอร์หลัก: กล้อง แสงตามเวลา เงา การตัดหลังคา และรวมภาพ */
import * as THREE from 'three';
import { clamp, lerp, WALL_H } from '../../shared/const';
import type { World } from '../../shared/world';
import { cutOf } from './geo';
import { ownRect } from './home';
import { OWN } from '../../shared/home';
import { Terrain } from './terrain';
import { Fields, type Light } from './fields';
import { Post } from './post';
import { Beasts, Chars } from './chars';
import { BEASTS, type Art, type Model } from './models';
import { Fx } from './fx';
import { PLANS } from '../../shared/plans';
import { LITE, U, lite } from './mats';

export interface Quality {
  id: string; n: string; /** ความละเอียดสูงสุดต่อจุดบนจอ และต่ำสุดที่ยอมลดเมื่อเครื่องช้า */ dpr: number; min: number;
  shadow: number; /** ตัวละครทอดเงาจริง (ต้องวาดเงาใหม่ทุกเฟรม) */ dyn: boolean; samples: number; bloom: boolean; grass: number; radius: number;
  /** เชดเดอร์เบา */ lite: boolean; tex: number; /** จำนวนตัวที่ใช้โมเดลละเอียด */ near: number; /** ดวงไฟสูงสุดต่อเฟรม */ lights: number;
}
export const QUALITY: Record<string, Quality> = {
  low: { id: 'low', n: 'เบาที่สุด', dpr: 1, min: .6, shadow: 0, dyn: false, samples: 0, bloom: false, grass: 0, radius: 1.05, lite: true, tex: 512, near: 5, lights: 10 },
  phone: { id: 'phone', n: 'มือถือ', dpr: 1.6, min: .75, shadow: 1024, dyn: false, samples: 0, bloom: false, grass: .35, radius: 1.15, lite: true, tex: 512, near: 9, lights: 16 },
  medium: { id: 'medium', n: 'กลาง', dpr: 1.4, min: .75, shadow: 1536, dyn: true, samples: 2, bloom: true, grass: .6, radius: 1.5, lite: false, tex: 1024, near: 20, lights: 26 },
  high: { id: 'high', n: 'สวยที่สุด', dpr: 2, min: 1, shadow: 2048, dyn: true, samples: 4, bloom: true, grass: 1, radius: 2, lite: false, tex: 1024, near: 48, lights: 40 },
};
export interface Eye { x: number; z: number; a: number; half: number; near: number; far: number; /** อยู่บนที่สูง มองข้ามรั้วได้ */ high?: boolean }
export interface Env { hour: number; rain: number; power: boolean; flash: number }

type K = [number, number, number, number, number, number]; // ชั่วโมง, สีแสงหลัก, แรง, สีฟ้า, สีดิน, แรงแวดล้อม
const DAY: K[] = [[0, 0x92acea, 1.05, 0x4c6294, 0x262e42, 1.2], [5, 0x92acea, 1.05, 0x4c6294, 0x262e42, 1.2], [5.8, 0xc87a70, 1, 0x6a6e96, 0x2a2628, 1.25], [6.6, 0xffa060, 1.9, 0x9aa4c0, 0x4a3c34, 1.35], [8.5, 0xffdcae, 3.3, 0xa9c0d8, 0x6a5a44, 1.75], [12, 0xfff0d8, 3.9, 0xb2cade, 0x75674e, 2.0], [16, 0xffdca4, 3.5, 0xaebfd2, 0x6e5c44, 1.8], [17.6, 0xffa866, 2.5, 0xb09ab0, 0x5a4236, 1.45], [18.5, 0xd8705a, 1.2, 0x76709c, 0x32282c, 1.25], [19.3, 0x92acea, 1.05, 0x4c6294, 0x262e42, 1.2], [24, 0x92acea, 1.05, 0x4c6294, 0x262e42, 1.2]];
/** 0 กลางวัน 1 กลางคืนเต็มที่ */
const nightAt = (h: number): number => h < 5 || h > 19.3 ? 1 : h < 6.6 ? (6.6 - h) / 1.6 : h > 17.5 ? (h - 17.5) / 1.8 : 0;
const c1 = new THREE.Color(), c2 = new THREE.Color(), v3 = new THREE.Vector3();

export class View {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 2, 240); terrain: Terrain; fields: Fields; post: Post; chars: Chars; beasts: Beasts; fx: Fx; sun = new THREE.DirectionalLight(0xffffff, 3); hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  /** กล้อง */
  yaw = Math.PI / 4; yawTo = Math.PI / 4; zoom = 27; zoomTo = 27; tx = 0; tz = 0; /** ความสูงของจุดที่กล้องมอง และระยะถอยเพิ่ม (หอคอย) */ lift = 0; wide = 1; private ly = 0; private wd = 1; shake = 0; pitch = .93; time = 0; private night = 0; private cutB = 0; width = 1; height = 1; expo = 1; /** ความสว่างที่ผู้เล่นตั้ง */ bright = 1; dark = 0;
  /** ลดความละเอียดเองเมื่อเครื่องวาดไม่ทัน 1 = เต็ม */
  adapt = 1; private shKey = ''; lost = false;
  /** โหมดถ่ายรูป: ไม่ทำมืดส่วนที่ตัวละครมองไม่เห็น และเห็นสีท้องฟ้า */ bare = false; private force = 0;
  /** บังคับความละเอียดชั่วคราวตอนเก็บภาพ 0 = กลับตามปกติ */ sharp(k: number): void { if (k === this.force) return; this.force = k; this.resize(); }
  /** เลื่อนจุดกลางภาพหลบแผงเมนู (สัดส่วนของจอ) */
  offX = 0; offY = 0; private ox = 0; private oy = 0; private okey = '';
  constructor(public canvas: HTMLCanvasElement, public w: World, public q: Quality, public art: Art) {
    LITE.on = q.lite; this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false, depth: false }); this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.toneMapping = THREE.NoToneMapping; this.r.info.autoReset = false;
    this.scene.background = new THREE.Color(0x0a0c0a); this.terrain = new Terrain(this.scene, w); this.terrain.density = q.grass; this.terrain.radius = q.radius; this.fields = new Fields(w, q.lite ? 384 : 512, q.lite ? 224 : 336); this.chars = new Chars(this.r, this.scene, art.people); this.beasts = new Beasts(this.r, this.scene, art.beasts); for (const [n, m] of art.models) this.addModel(n, m); art.onModel = (n, m) => this.addModel(n, m); this.fx = new Fx(this.scene);
    this.scene.add(this.hemi, this.sun, this.sun.target); this.r.shadowMap.type = THREE.PCFShadowMap; const s = this.sun.shadow; s.camera.near = 1; s.camera.far = 130; s.bias = -.0006; s.normalBias = .035; s.radius = 2.2; s.intensity = .92;
    this.post = new Post(4, 4, q.samples); this.shadows(); this.resize();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.shKey = ''; });
  }
  private addModel(n: string, m: Model): void { if (BEASTS[n]) this.beasts.model(m); else this.chars.model(m); }
  private shadows(): void {
    const q = this.q, s = this.sun.shadow, R = q.dyn ? 34 : 27, c = s.camera; this.r.shadowMap.enabled = q.shadow > 0; this.sun.castShadow = q.shadow > 0; this.r.shadowMap.autoUpdate = q.dyn; this.shKey = ''; c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix();
    if (s.mapSize.x !== (q.shadow || 512)) { s.mapSize.set(q.shadow || 512, q.shadow || 512); s.map?.dispose(); (s as { map: unknown }).map = null; } this.chars.cast(q.dyn); this.beasts.cast(q.dyn); this.post.bloom = q.bloom;
  }
  /** เปลี่ยนเมือง (เข้าห้องใหม่) โดยใช้ตัววาดเดิม */
  setWorld(w: World): void {
    this.terrain.dispose(); this.w = w; const t = new Terrain(this.scene, w); t.density = this.q.grass; t.radius = this.q.radius; this.terrain = t; this.fields.setWorld(w); this.fx.clear(); this.cutB = 0; U.uCut.value = 0; this.shKey = '';
  }
  setQuality(q: Quality): void {
    const o = this.q; this.q = q; this.adapt = 1; this.terrain.radius = q.radius; if (o.grass !== q.grass) { this.terrain.density = q.grass; this.terrain.rebuildAll(); } LITE.on = q.lite; const t = this.terrain; for (const m of [t.mGround, t.mMain, t.mGlass, t.mSign, t.mNote]) lite(m); this.chars.lite(); this.beasts.lite();
    if (o.samples !== q.samples) { const b = this.post.fin.uniforms; this.post.dispose(); this.post = new Post(4, 4, q.samples); for (const k of ['hurt', 'panic', 'sick', 'dead', 'bri']) this.post.fin.uniforms[k].value = b[k].value; } this.shadows(); this.resize();
  }
  resize(): void {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, k = this.force || Math.max(this.q.min, Math.min(devicePixelRatio || 1, this.q.dpr) * this.adapt);
    this.width = w; this.height = h; this.r.setPixelRatio(k); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * k)), H = Math.max(2, Math.floor(h * k)); this.post.setSize(W, H); if (this.fx) this.fx.px = 2 * Math.tan(this.cam.fov * Math.PI / 360) / H; this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  /** สภาพแสงตามเวลาและอากาศ */
  private env(e: Env): void {
    const h = ((e.hour % 24) + 24) % 24; let i = 0; while (i < DAY.length - 2 && h > DAY[i + 1][0]) i++; const a = DAY[i], b = DAY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), wet = e.rain;
    const mix = (k: 1 | 3 | 4): THREE.Color => c1.setHex(a[k]).lerp(c2.setHex(b[k]), t); this.night = nightAt(h); const day = 1 - this.night;
    this.sun.color.copy(mix(1)).lerp(c2.set(.7, .78, .9), wet * .6 * day); this.sun.intensity = lerp(a[2], b[2], t) * (1 - wet * .72); this.hemi.color.copy(mix(3)).lerp(c2.set(.55, .6, .66), wet * .6 * day); this.hemi.groundColor.copy(mix(4)); this.hemi.intensity = lerp(a[5], b[5], t) * (1 - wet * .18) + e.flash * 4.5; if (e.flash > .01) { this.sun.color.lerp(c2.set(.86, .92, 1), Math.min(1, e.flash * 1.4)); this.sun.intensity += e.flash * 5.5; this.hemi.color.lerp(c2.set(.72, .8, 1), Math.min(.8, e.flash)); }
    const isDay = h > 5.4 && h < 18.9, u = isDay ? (h - 5.4) / 13.5 : ((h < 12 ? h + 24 : h) - 18.9) / 10.5, el = isDay ? lerp(.3, 1.08, Math.sin(u * Math.PI)) : .95, az = (u - .5) * -2.3; v3.set(Math.sin(-az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * .62 + .16).normalize();
    this.sun.position.copy(v3).multiplyScalar(62); U.uNight.value = this.night > .35 ? 1 : 0; U.uPower.value = e.power ? 1 : 0; U.uWet.value += (Math.min(1, wet * 1.6) - U.uWet.value) * .01; U.uWind.value = 1 + wet * 1.6;
    U.uSky.value.copy(this.hemi.color).multiplyScalar(this.hemi.intensity / Math.PI); this.fx.amb.value.copy(this.hemi.color).multiplyScalar(this.hemi.intensity / Math.PI * .9).add(c2.copy(this.sun.color).multiplyScalar(this.sun.intensity * .13)); this.expo = lerp(1.38, 1.2, this.night);
    const deep = this.cutB ? this.w.buildings[this.cutB - 1] : undefined; if (deep && PLANS[deep.kind]?.dark) this.gloom(U.uCut.value);
    U.uUnseen.value.setRGB(lerp(.56, .5, this.night), lerp(.6, .56, this.night), lerp(.68, .68, this.night)); (this.scene.background as THREE.Color).copy(U.uSky.value).multiplyScalar(this.bare ? 1.05 : .12);
  }
  /** ในถ้ำมืดทั้งวัน: แดดกับแสงฟ้าหรี่ลงพร้อมหลังคาที่เปิดออก ไฟฉายกับกองไฟจึงสว่างเท่ากลางคืน */
  private gloom(k: number): void {
    this.night = Math.max(this.night, k); this.sun.intensity *= 1 - k * .94; this.hemi.color.lerp(c2.set(.3, .36, .46), k); this.hemi.intensity = lerp(this.hemi.intensity, .62, k); this.expo = lerp(this.expo, 1.2, k);
    U.uSky.value.copy(this.hemi.color).multiplyScalar(this.hemi.intensity / Math.PI); this.fx.amb.value.copy(this.hemi.color).multiplyScalar(this.hemi.intensity / Math.PI * .9);
  }
  get isNight(): number { return this.night; }
  render(dt: number, env: Env, focus: { x: number; y: number; z: number }, eye: Eye | null, lights: Light[], bld: number, snap = false): void {
    if (this.bare) eye = null; this.time += dt; U.uTime.value = this.time; this.env(env); const k = snap ? 1 : 1 - Math.exp(-dt * 9); this.tx += (focus.x - this.tx) * k; this.tz += (focus.z - this.tz) * k; let dy = this.yawTo - this.yaw; this.yaw += dy * (snap ? 1 : 1 - Math.exp(-dt * 8)); this.zoom += (this.zoomTo - this.zoom) * (snap ? 1 : 1 - Math.exp(-dt * 8)); void dy; const kl = snap ? 1 : 1 - Math.exp(-dt * 4); this.ly += (this.lift - this.ly) * kl; this.wd += (this.wide - this.wd) * kl; const ey = .9 + this.ly;
    const d = this.zoom * this.wd * (this.cam.aspect < 1 ? 1 + (1 - this.cam.aspect) * 1.4 : 1), cp = Math.cos(this.pitch), sh = this.shake * .25; this.shake *= Math.exp(-dt * 7); const jx = (Math.random() - .5) * sh, jz = (Math.random() - .5) * sh;
    this.cam.position.set(this.tx + Math.sin(this.yaw) * cp * d + jx, Math.sin(this.pitch) * d + ey, this.tz + Math.cos(this.yaw) * cp * d + jz); this.cam.lookAt(this.tx + jx, ey, this.tz + jz); this.cam.updateMatrixWorld();
    const oe = snap ? 1 : 1 - Math.exp(-dt * 10); this.ox += (this.offX - this.ox) * oe; this.oy += (this.offY - this.oy) * oe; const ok = `${this.width},${this.height},${this.ox.toFixed(3)},${this.oy.toFixed(3)}`; if (ok !== this.okey) { this.okey = ok; if (Math.abs(this.ox) + Math.abs(this.oy) < .002) this.cam.clearViewOffset(); else this.cam.setViewOffset(this.width, this.height, this.ox * this.width, this.oy * this.height, this.width, this.height); }
    // ตัดหลังคาอาคารที่อยู่ข้างใน
    const B = bld ? this.w.buildings[bld - 1] : undefined; if (bld && bld !== this.cutB) { if (this.cutB && U.uCut.value > .05 && !snap) U.uCut.value = Math.max(0, U.uCut.value - dt * 9); else { this.cutB = bld; U.uCut.value = snap ? 1 : 0; } } else U.uCut.value = clamp(U.uCut.value + (bld ? dt * 4.5 : -dt * 4.5), 0, 1); if (!bld && U.uCut.value === 0) this.cutB = 0;
    const C = this.cutB ? this.w.buildings[this.cutB - 1] : B; U.uBld.value = cutOf(this.cutB); if (C) U.uRect.value.set(C.x, C.z, C.x + C.w, C.z + C.d); U.uPl.value.set(eye?.x ?? this.tx, focus.y, eye?.z ?? this.tz); U.uHole.value += ((eye && !bld ? 1 : 0) - U.uHole.value) * Math.min(1, dt * 7); U.uSee.value = eye ? 1 : 0;
    if (this.cutB === OWN) ownRect(this.w, this.tx, this.tz, U.uRect.value);
    this.terrain.update(this.tx, this.tz, dt, snap ? 99 : 1);
    // เงาแดดตามผู้เล่น: แบบวาดทุกเฟรม หรือแบบเก็บไว้ใช้ซ้ำจนกว่าจะเดินไกลพอ (มือถือ)
    const s = this.q.dyn ? 68 / (this.q.shadow || 512) * 4 : 5, sx = Math.round(this.tx / s) * s, sz = Math.round(this.tz / s) * s, p = this.sun.position; if (!this.q.dyn && this.q.shadow) { const key = `${sx},${sz},${Math.round(p.x / 1.1)},${Math.round(p.z / 1.1)},${this.terrain.rev}`; if (key !== this.shKey) { this.shKey = key; this.r.shadowMap.needsUpdate = true; } }
    this.sun.target.position.set(sx, 0, sz); p.x += sx; p.z += sz; this.sun.target.updateMatrixWorld(); this.fields.render(this.r, this.tx, this.tz, eye, lights); this.fx.update(dt, this.tx, this.tz, env.rain);
    const f = this.post.fin.uniforms; f.time.value = this.time; f.expo.value = this.expo * this.bright; this.r.info.reset(); this.r.setRenderTarget(this.post.rt); this.r.render(this.scene, this.cam); this.post.render(this.r); this.r.setRenderTarget(null);
  }
  /** จุดบนพื้นใต้เมาส์ที่ความสูง y */
  pick(mx: number, my: number, y = 0): [number, number] { v3.set((mx / this.width) * 2 - 1, 1 - (my / this.height) * 2, .5).unproject(this.cam).sub(this.cam.position); const t = (y - this.cam.position.y) / (v3.y || -1e-4); return [this.cam.position.x + v3.x * t, this.cam.position.z + v3.z * t]; }
  project(x: number, y: number, z: number): [number, number, boolean] { v3.set(x, y, z).project(this.cam); return [(v3.x * .5 + .5) * this.width, (.5 - v3.y * .5) * this.height, v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1]; }
}
export { WALL_H };
