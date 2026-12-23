/** วาดผู้เล่น ซอมบี้ และสัตว์ แบบรวมชิ้นส่วนเหมือนกันไว้ในคำสั่งวาดเดียว */
import * as THREE from 'three';
import { GLSL_COMMON, U, lite } from './mats';
import { lin } from './geo';
import { B, charDepth, charMaterial } from './skin';
import type { Atlas, Clip, Model } from './models';
import { boneWorld, humanRig, newPose, solve, type Pose, type Rig } from './pose';

/** ชิ้นส่วนหนึ่งแบบ ใช้ซ้ำกี่ตัวก็วาดครั้งเดียว */
class Batch {
  mesh: THREE.Mesh; n = 0; private a: THREE.InstancedBufferAttribute; private g = new THREE.InstancedBufferGeometry(); private rows: Float32Array;
  constructor(m: Model, [start, count]: [number, number], mat: THREE.Material, dep: THREE.Material, max: number) {
    for (const k in m.attrs) this.g.setAttribute(k, m.attrs[k]); this.g.setIndex(m.index); this.g.setDrawRange(start, count); this.rows = new Float32Array(max); this.a = new THREE.InstancedBufferAttribute(this.rows, 1); this.a.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute('row', this.a); this.g.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.customDepthMaterial = dep; this.mesh.visible = false; this.mesh.matrixAutoUpdate = false;
  }
  put(r: number): void { this.rows[this.n++] = r; }
  flush(): void { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.a.clearUpdateRanges(); this.a.addUpdateRange(0, this.n); this.a.needsUpdate = true; } this.n = 0; }
}

/** ตารางข้อมูลกระดูกบน GPU + กลุ่มวาดทั้งหมด */
class Batcher {
  readonly W: number; d: Float32Array; tex: THREE.DataTexture; n = 0; group = new THREE.Group(); private mat: THREE.Material; private dep: THREE.Material; private map = new Map<string, Batch>();
  constructor(private r: THREE.WebGLRenderer, scene: THREE.Scene, atlas: Atlas, readonly bones: number, readonly max: number, beast: boolean) {
    this.W = bones * 3 + 10; this.d = new Float32Array(this.W * max * 4); this.tex = new THREE.DataTexture(this.d, this.W, max, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.needsUpdate = true;
    const u = { value: this.tex }, o = { bones, beast }; this.mat = charMaterial(GLSL_COMMON, U, u, { value: atlas.tex }, o); this.dep = charDepth(u, o); scene.add(this.group);
  }
  batch(m: Model, part: string, lod: number): Batch | undefined {
    const k = m.h.name + '/' + part + '/' + lod; let b = this.map.get(k); if (b) return b; const p = m.parts.get(part); if (!p) return undefined;
    b = new Batch(m, p.lod[Math.min(lod, p.lod.length - 1)], this.mat, this.dep, this.max); b.mesh.castShadow = this.shadow; this.map.set(k, b); this.group.add(b.mesh); return b;
  }
  begin(): void { this.n = 0; }
  /** ให้ตัวละครทอดเงาจริงไหม (มือถือใช้เงาวงกลมแทน) */
  cast(on: boolean): void { this.shadow = on; for (const b of this.map.values()) b.mesh.castShadow = on; }
  private shadow = true;
  lite(): void { lite(this.mat); }
  dispose(): void { this.group.removeFromParent(); for (const b of this.map.values()) b.mesh.geometry.dispose(); this.tex.dispose(); this.mat.dispose(); this.dep.dispose(); }
  /** ส่งเฉพาะแถวที่ใช้ขึ้น GPU ในครั้งเดียว (three ส่งบางส่วนได้ทีละแถวเท่านั้น จึงเรียก WebGL เอง) */
  end(): void {
    for (const b of this.map.values()) b.flush(); if (!this.n) return; const { r } = this, gl = r.getContext() as WebGL2RenderingContext, st = r.state; type P = { __webglTexture?: WebGLTexture };
    if (!(r.properties.get(this.tex) as P).__webglTexture) { r.initTexture(this.tex); return; }
    st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D, (r.properties.get(this.tex) as P).__webglTexture!); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 4]] as [number, number | boolean][]) (st as unknown as { pixelStorei(k: number, v: number | boolean): void }).pixelStorei(k, v);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.n, gl.RGBA, gl.FLOAT, this.d);
  }
}

export interface Look { /** ชื่อโมเดล */ m: string; parts: string[]; pal: number[]; pat: number[]; /** ใส่หมวกคลุมผม */ hat: boolean; scale: number; fat: number; /** ความสูงขอบบนของผ้าปิดหน้า สีผ้าใช้ช่องอุปกรณ์ */ mask?: number; b?: (Batch | undefined)[][] }
/** แถวข้อมูลของตัวที่ไม่ขยับแล้ว (ศพ) ใช้ซ้ำทุกเฟรมโดยไม่ต้องคำนวณท่าใหม่ */
export interface Keep { row?: Float32Array }
export interface CharState { alpha: number; flash: number; /** 0 คน 1 ซอมบี้ >1 เรืองแสง */ zombie: number; dirt: number; blood: number; seed: number }
export class Chars extends Batcher {
  pose: Pose = newPose(); rigs = new Map<string, Rig>(); models = new Map<string, Model>(); shadows: Blobs;
  constructor(r: THREE.WebGLRenderer, scene: THREE.Scene, atlas: Atlas, max = 160) { super(r, scene, atlas, 16, max, false); this.shadows = new Blobs(scene, max + 60); }
  model(m: Model): void { this.models.set(m.h.name, m); this.rigs.set(m.h.name, humanRig(m.bones)); }
  /** ใส่ตัวละครหนึ่งตัวจากท่าใน this.pose; bones = ขอเมทริกซ์กระดูกกลับ (ไว้แปะของในมือ) */
  add(l: Look, x: number, y: number, z: number, a: number, s: CharState, lod = 0, bones?: [number, THREE.Matrix4][]): void {
    const m = this.models.get(l.m), rig = this.rigs.get(l.m); if (this.n >= this.max || !m || !rig) return; const { W, d } = this, o = this.n * W * 4;
    solve(this.pose, rig, x, y, z, a, l.scale, l.fat, d, o); if (bones) for (const [b, q] of bones) boneWorld(b, q); if (s.alpha <= .01) return;
    for (let i = 0, q = o + 48 * 4; i < 8; i++, q += 4) { const c = lin(l.pal[i]); d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; d[q + 3] = l.pat[i]; }
    const f = o + 56 * 4; d[f] = l.hat ? rig.o[B.head * 3 + 1] + .098 : 0; d[f + 1] = l.mask ?? 0; d[f + 2] = s.blood; d[f + 3] = (s.seed * .137) % 1; d[f + 4] = s.alpha; d[f + 5] = s.flash; d[f + 6] = s.zombie; d[f + 7] = s.dirt;
    this.parts(l, m, lod);
  }
  private parts(l: Look, m: Model, lod: number): void { const bs = (l.b ??= [])[lod] ??= l.parts.map(p => this.batch(m, p, lod)); for (const b of bs) b?.put(this.n); this.n++; }
  /** จำแถวที่เพิ่งใส่ล่าสุดไว้ */
  keep(k: Keep): void { const s = this.W * 4, o = (this.n - 1) * s; k.row = this.d.slice(o, o + s); }
  /** วาดจากแถวที่จำไว้ */
  replay(l: Look, k: Keep, alpha: number, lod: number): void { const m = this.models.get(l.m); if (!k.row || !m || this.n >= this.max || alpha <= .01) return; const o = this.n * this.W * 4; this.d.set(k.row, o); this.d[o + 57 * 4] = alpha; this.parts(l, m, lod); }
}

// ───────── สัตว์: เล่นท่าจากไฟล์ที่ทำใน Blender ─────────
export const BEAST_BONES = 32;
const Q = new Float32Array(BEAST_BONES * 4), P = new Float32Array(BEAST_BONES * 12), Rt = new Float32Array(3);
/** อ่านท่าที่เวลา t ผสมเข้ากับ Q ด้วยน้ำหนัก w */
function sample(m: Model, c: Clip, t: number, w: number): void {
  const n = m.bones.length, st = 3 + n * 4, A = m.anim!, fr = c.loop ? ((t * c.fps) % c.f + c.f) % c.f : Math.min(c.f - 1, Math.max(0, t * c.fps)), i0 = Math.floor(fr), i1 = c.loop ? (i0 + 1) % c.f : Math.min(c.f - 1, i0 + 1), k = fr - i0, a = (c.o + i0) * st, b = (c.o + i1) * st;
  for (let j = 0; j < 3; j++) Rt[j] += (A[a + j] * (1 - k) + A[b + j] * k) / 4000 * w;
  for (let i = 0; i < n; i++) { const p = a + 3 + i * 4, q = b + 3 + i * 4, o = i * 4; let s = 0; for (let j = 0; j < 4; j++) s += A[p + j] * A[q + j]; const g = s < 0 ? -k : k; let r = 0; const v = [0, 0, 0, 0]; for (let j = 0; j < 4; j++) { v[j] = (A[p + j] * (1 - k) + A[q + j] * g) / 32767; r += v[j] * Q[o + j]; } const e = r < 0 ? -w : w; for (let j = 0; j < 4; j++) Q[o + j] += v[j] * e; }
}
export class Beasts extends Batcher {
  models = new Map<string, Model>();
  constructor(r: THREE.WebGLRenderer, scene: THREE.Scene, atlas: Atlas, max = 60) { super(r, scene, atlas, BEAST_BONES, max, true); }
  model(m: Model): void { this.models.set(m.h.name, m); }
  /** c0/t0 ท่าหลัก, c1/t1/w ท่าที่กำลังเปลี่ยนไป */
  add(name: string, layer: number, x: number, y: number, z: number, a: number, sc: number, c0: string, t0: number, c1: string, t1: number, w: number, s: CharState, lod = 0, pitch = 0): void {
    const m = this.models.get(name); if (!m || this.n >= this.max || s.alpha <= .01) return; const n = m.bones.length, A = m.clips.get(c0) ?? m.clips.values().next().value!, C = m.clips.get(c1); Q.fill(0); Rt.fill(0); sample(m, A, t0, C ? 1 - w : 1); if (C && w > 0) sample(m, C, t1, w);
    const { W, d } = this, o = this.n * W * 4, ca = Math.cos(a) * sc, sa = Math.sin(a) * sc, cp = Math.cos(pitch), sp = Math.sin(pitch);
    for (let i = 0; i < n; i++) {
      const q = i * 4, l = Math.hypot(Q[q], Q[q + 1], Q[q + 2], Q[q + 3]) || 1, X = Q[q] / l, Y = Q[q + 1] / l, Z = Q[q + 2] / l, w_ = Q[q + 3] / l, L = [1 - 2 * (Y * Y + Z * Z), 2 * (X * Y - Z * w_), 2 * (X * Z + Y * w_), 2 * (X * Y + Z * w_), 1 - 2 * (X * X + Z * Z), 2 * (Y * Z - X * w_), 2 * (X * Z - Y * w_), 2 * (Y * Z + X * w_), 1 - 2 * (X * X + Y * Y)], b = m.bones[i], e = i * 12;
      if (b.p < 0) { // ราก: ใส่ทิศ ขนาด และตำแหน่งในโลก
        const R = [ca, sa * sp, sa * cp, 0, cp * sc, -sp * sc, -sa, ca * sp, ca * cp], px = b.o[0] + Rt[0], py = b.o[1] + Rt[1], pz = b.o[2] + Rt[2];
        for (let r = 0; r < 3; r++) { for (let k = 0; k < 3; k++) P[e + r * 4 + k] = R[r * 3] * L[k] + R[r * 3 + 1] * L[3 + k] + R[r * 3 + 2] * L[6 + k]; P[e + r * 4 + 3] = R[r * 3] * px + R[r * 3 + 1] * py + R[r * 3 + 2] * pz + (r === 0 ? x : r === 1 ? y : z); }
      } else { const g = b.p * 12, po = m.bones[b.p].o, dx = b.o[0] - po[0], dy = b.o[1] - po[1], dz = b.o[2] - po[2]; for (let r = 0; r < 12; r += 4) { for (let k = 0; k < 3; k++) P[e + r + k] = P[g + r] * L[k] + P[g + r + 1] * L[3 + k] + P[g + r + 2] * L[6 + k]; P[e + r + 3] = P[g + r] * dx + P[g + r + 1] * dy + P[g + r + 2] * dz + P[g + r + 3]; } }
      for (let r = 0; r < 12; r += 4) { const f = o + e + r; d[f] = P[e + r]; d[f + 1] = P[e + r + 1]; d[f + 2] = P[e + r + 2]; d[f + 3] = P[e + r + 3] - P[e + r] * b.o[0] - P[e + r + 1] * b.o[1] - P[e + r + 2] * b.o[2]; }
    }
    let f = o + BEAST_BONES * 12; d[f] = d[f + 1] = d[f + 2] = 1; d[f + 3] = layer; f += 32; d[f] = 0; d[f + 1] = 0; d[f + 2] = s.blood; d[f + 3] = (s.seed * .137) % 1; d[f + 4] = s.alpha; d[f + 5] = s.flash; d[f + 6] = 0; d[f + 7] = s.dirt;
    for (const p of m.parts.keys()) this.batch(m, p, lod)?.put(this.n); this.n++;
  }
}

/** เงาวงกลมใต้ตัว ใช้แทนเงาจริงบนมือถือ */
export class Blobs {
  mesh: THREE.Mesh; n = 0; private d: Float32Array; private a: THREE.InstancedBufferAttribute; private g = new THREE.InstancedBufferGeometry();
  constructor(scene: THREE.Scene, readonly max: number) {
    this.d = new Float32Array(max * 4); this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); this.g.setIndex([0, 2, 1, 0, 3, 2]); this.a = new THREE.InstancedBufferAttribute(this.d, 4); this.a.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute('at', this.a); this.g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec4 at; varying vec2 vP; varying float vA; void main(){ vP=position.xz; float s=abs(at.w); vA=at.w<0.?.62:.5; gl_Position=projectionMatrix*viewMatrix*vec4(at.x+position.x*s,at.y+.025,at.z+position.z*s,1.); }', fragmentShader: 'varying vec2 vP; varying float vA; void main(){ float r=dot(vP,vP); if(r>1.) discard; float k=1.-r; gl_FragColor=vec4(0.,0.,0.,k*k*vA); }' });
    this.mesh = new THREE.Mesh(this.g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; scene.add(this.mesh);
  }
  put(x: number, y: number, z: number, r: number): void { if (this.n >= this.max) return; const o = this.n++ * 4; this.d[o] = x; this.d[o + 1] = y; this.d[o + 2] = z; this.d[o + 3] = r; }
  flush(on: boolean): void { this.g.instanceCount = on ? this.n : 0; this.mesh.visible = on && this.n > 0; if (on && this.n) { this.a.clearUpdateRanges(); this.a.addUpdateRange(0, this.n * 4); this.a.needsUpdate = true; } this.n = 0; }
}
