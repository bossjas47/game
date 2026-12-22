/** วาดผู้เล่นและซอมบี้ทั้งหมดในคำสั่งวาดเดียว */
import * as THREE from 'three';
import { BONES, ROW, bodyGeometry, charDepth, charMaterial } from './body';
import { GLSL_COMMON, U } from './mats';
import { lin } from './geo';
import type { Look } from './looks';
import { boneWorld, newPose, solve, type Pose } from './pose';

export interface CharState { alpha: number; flash: number; zombie: number; dirt: number; blood: number; seed: number }
export class Chars {
  readonly max: number; mesh: THREE.Mesh; private tex: THREE.DataTexture; private d: Float32Array; private u: THREE.IUniform; private geo: THREE.InstancedBufferGeometry; n = 0; pose: Pose = newPose();
  constructor(scene: THREE.Scene, max = 220) {
    this.max = max; this.d = new Float32Array(ROW * max * 4); this.tex = new THREE.DataTexture(this.d, ROW, max, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.needsUpdate = true;
    this.u = { value: this.tex }; this.geo = bodyGeometry(); this.mesh = new THREE.Mesh(this.geo, charMaterial(GLSL_COMMON, U, this.u)); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.customDepthMaterial = charDepth(this.u); scene.add(this.mesh);
  }
  begin(): void { this.n = 0; }
  /** ใส่ตัวละครหนึ่งตัวจากท่าใน this.pose */
  add(l: Look, x: number, y: number, z: number, a: number, s: CharState, bones?: [number, THREE.Matrix4][]): void {
    if (this.n >= this.max) return; const o = this.n * ROW * 4, { d } = this;
    solve(this.pose, x, y, z, a, l.scale, l.fat, d, o); if (bones) for (const [b, m] of bones) boneWorld(b, m);
    for (let i = 0; i < 8; i++) { const c = lin(l.pal[i]), q = o + (BONES * 3 + i) * 4; d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; d[q + 3] = l.pat[i]; }
    const f = o + 56 * 4; d[f] = l.mask & 4095; d[f + 1] = (l.mask >>> 12) & 4095; d[f + 2] = s.blood; d[f + 3] = (s.seed * .137) % 1; d[f + 4] = s.alpha; d[f + 5] = s.flash; d[f + 6] = s.zombie; d[f + 7] = s.dirt; this.n++;
  }
  end(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (!this.n) return; this.tex.needsUpdate = true; }
}
