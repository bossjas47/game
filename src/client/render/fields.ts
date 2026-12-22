/** สนามแสง 2 มิติ: (1) พื้นที่ที่ผู้เล่นมองเห็น (2) แสงจากไฟฉาย โคมไฟ กองไฟ — คำนวณบังแสงด้วยกำแพงจริงในแผนที่ */
import * as THREE from 'three';
import { MAP } from '../../shared/const';
import { World, edgeOpaque, idx } from '../../shared/world';
import { U } from './mats';

export interface Light { x: number; z: number; r: number; c: [number, number, number]; /** ทิศและครึ่งมุมของลำแสง ถ้าเป็นไฟฉาย */ a?: number; half?: number; /** ใช้คีย์เดิมจะไม่คำนวณซ้ำ */ key?: number; soft?: boolean }
export const REGION = 84;

export class Fields {
  vis: THREE.WebGLRenderTarget; lit: THREE.WebGLRenderTarget; private cam = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1);
  private vScene = new THREE.Scene(); private lScene = new THREE.Scene(); private occ: THREE.InstancedBufferGeometry; private occA: THREE.InstancedBufferAttribute; private occRev = -1; private occH = false; private occX = -99; private occZ = -99;
  private vm: THREE.ShaderMaterial; private om: THREE.ShaderMaterial; private lm: THREE.ShaderMaterial; private lg: THREE.BufferGeometry; private lb: THREE.InterleavedBuffer; private li: THREE.BufferAttribute;
  private cache = new Map<number, { rev: number; d: Float32Array; x: number; z: number; r: number }>();
  /** วงกลมของตัวละครที่บังไฟฉาย [x,z,...] */
  blockers: number[] = [];
  constructor(public w: World, visRes = 512, litRes = 336) {
    const o = { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false } as const;
    this.vis = new THREE.WebGLRenderTarget(visRes, visRes, { ...o, type: THREE.UnsignedByteType }); this.lit = new THREE.WebGLRenderTarget(litRes, litRes, { ...o, type: THREE.HalfFloatType });
    U.uVis.value = this.vis.texture; U.uLit.value = this.lit.texture;
    const reg = `uniform vec4 uReg; vec4 toClip(vec2 p){ return vec4((p-uReg.xy)/uReg.z*2.-1.,0.,1.); }`;
    const quad = new THREE.PlaneGeometry(2, 2);
    this.vm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uReg: U.uReg, eye: { value: new THREE.Vector2() }, dir: { value: new THREE.Vector2(0, 1) }, far: { value: 42 }, half: { value: 1.45 }, near: { value: 3.4 } },
      vertexShader: 'varying vec2 p; uniform vec4 uReg; void main(){ p=uReg.xy+(position.xy*.5+.5)*uReg.z; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'varying vec2 p; uniform vec2 eye,dir; uniform float far,half,near; void main(){ vec2 d=p-eye; float l=length(d); float a=acos(clamp(dot(d/max(l,1e-4),dir),-1.,1.)); float v=1.-smoothstep(half-.14,half+.2,a); v=max(v,1.-smoothstep(near,near+2.2,l)); v*=1.-smoothstep(far-9.,far,l); gl_FragColor=vec4(vec3(v),1.); }'.replace(/\bhalf\b/g, 'hf') });
    this.vm.uniforms.hf = this.vm.uniforms.half;
    const bg = new THREE.Mesh(quad, this.vm); bg.frustumCulled = false; bg.renderOrder = 0; this.vScene.add(bg);
    this.occ = new THREE.InstancedBufferGeometry(); this.occ.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); this.occ.setIndex([0, 1, 2, 0, 2, 3]);
    this.occA = new THREE.InstancedBufferAttribute(new Float32Array(4 * 6000), 4); this.occA.setUsage(THREE.DynamicDrawUsage); this.occ.setAttribute('seg', this.occA); this.occ.instanceCount = 0;
    this.om = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { uReg: U.uReg, eye: this.vm.uniforms.eye }, vertexShader: `attribute vec4 seg; uniform vec2 eye; ${reg} void main(){ vec2 a=mix(seg.xy,seg.zw,position.x); vec2 d=a-eye; a+=d/max(length(d),.02)*(position.y>.5?320.:.02); gl_Position=toClip(a); }`, fragmentShader: 'void main(){ gl_FragColor=vec4(0.,0.,0.,1.); }' });
    const om = new THREE.Mesh(this.occ, this.om); om.frustumCulled = false; om.renderOrder = 1; this.vScene.add(om);
    // แสง: เวอร์เท็กซ์ = ตำแหน่ง(2) พิกัดเทียบรัศมี(2) ทิศ(2) cosครึ่งมุม(1) จาง(1) สี(3)
    this.lg = new THREE.BufferGeometry(); this.lb = new THREE.InterleavedBuffer(new Float32Array(11 * 30000), 11); this.lb.setUsage(THREE.DynamicDrawUsage);
    this.lg.setAttribute('position', new THREE.InterleavedBufferAttribute(this.lb, 2, 0)); this.lg.setAttribute('uvw', new THREE.InterleavedBufferAttribute(this.lb, 4, 2)); this.lg.setAttribute('k', new THREE.InterleavedBufferAttribute(this.lb, 2, 6)); this.lg.setAttribute('c', new THREE.InterleavedBufferAttribute(this.lb, 3, 8));
    this.li = new THREE.BufferAttribute(new Uint32Array(90000), 1); this.li.setUsage(THREE.DynamicDrawUsage); this.lg.setIndex(this.li);
    this.lm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uReg: U.uReg },
      vertexShader: `attribute vec4 uvw; attribute vec2 k; attribute vec3 c; varying vec4 q; varying vec2 kk; varying vec3 cc; ${reg} void main(){ q=uvw; kk=k; cc=c; gl_Position=toClip(position.xy); }`,
      fragmentShader: `varying vec4 q; varying vec2 kk; varying vec3 cc; void main(){ float d=length(q.xy); float f=1.-d*d; if(f<=0.) discard; f*=f; float i;
        if(kk.x>-1.5){ float ca=dot(q.xy/max(d,1e-4),q.zw); float e=(1.-kk.x); float core=smoothstep(kk.x-e*.12,kk.x+e*.55,ca); float spill=smoothstep(kk.x-e*1.6,kk.x+e*.3,ca)*.12; i=(core+spill)*pow(f,.75)*(1.-.55*exp(-d*d*90.)); i=max(i,.32*exp(-d*d*260.)); }
        else i=f/(1.+d*d*5.)*1.25; gl_FragColor=vec4(cc*i*kk.y,1.); }` });
    const lm = new THREE.Mesh(this.lg, this.lm); lm.frustumCulled = false; this.lScene.add(lm);
  }
  setWorld(w: World): void { this.w = w; this.cache.clear(); this.occRev = -1; }
  /** ระยะจากจุดถึงกำแพงทึบตามมุม */
  cast(x: number, z: number, dx: number, dz: number, R: number): number {
    const w = this.w; let tx = Math.floor(x), tz = Math.floor(z); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ax = dx ? Math.abs(1 / dx) : 1e9, az = dz ? Math.abs(1 / dz) : 1e9;
    let mx = (dx > 0 ? tx + 1 - x : x - tx) * ax, mz = (dz > 0 ? tz + 1 - z : z - tz) * az;
    for (let n = 0; n < 80; n++) {
      if (mx < mz) { if (mx > R) return R; const cx = sx > 0 ? tx + 1 : tx; if (cx <= 0 || cx >= MAP || tz < 0 || tz >= MAP) return R; const i = tz * MAP + cx, k = w.kW[i]; if (k && edgeOpaque(k, w.sW[i])) return mx; tx += sx; mx += ax; }
      else { if (mz > R) return R; const cz = sz > 0 ? tz + 1 : tz; if (cz <= 0 || cz >= MAP || tx < 0 || tx >= MAP) return R; const i = cz * MAP + tx, k = w.kN[i]; if (k && edgeOpaque(k, w.sN[i])) return mz; tz += sz; mz += az; }
    }
    return R;
  }
  private occluders(px: number, pz: number, high: boolean): void {
    if (this.occRev === this.w.rev && this.occH === high && Math.hypot(px - this.occX, pz - this.occZ) < 5) return;
    this.occRev = this.w.rev; this.occH = high; this.occX = px; this.occZ = pz; const { w } = this, a = this.occA.array as Float32Array, R = 50; let n = 0;
    const x0 = Math.max(0, Math.floor(px - R)), x1 = Math.min(MAP - 1, Math.floor(px + R)), z0 = Math.max(0, Math.floor(pz - R)), z1 = Math.min(MAP - 1, Math.floor(pz + R));
    // รวมขอบที่ต่อกันเป็นเส้นยาวเพื่อลดจำนวน
    for (let z = z0; z <= z1; z++) { let s = -1; for (let x = x0; x <= x1 + 1; x++) { const i = idx(x, z), on = x <= x1 && w.kN[i] !== 0 && (high ? w.high(w.kN[i], w.sN[i], i * 2) : edgeOpaque(w.kN[i], w.sN[i])); if (on && s < 0) s = x; else if (!on && s >= 0) { if (n < 6000) { a.set([s, z, x, z], n * 4); n++; } s = -1; } } }
    for (let x = x0; x <= x1; x++) { let s = -1; for (let z = z0; z <= z1 + 1; z++) { const i = idx(x, z), on = z <= z1 && w.kW[i] !== 0 && (high ? w.high(w.kW[i], w.sW[i], i * 2 + 1) : edgeOpaque(w.kW[i], w.sW[i])); if (on && s < 0) s = z; else if (!on && s >= 0) { if (n < 6000) { a.set([x, s, x, z], n * 4); n++; } s = -1; } } }
    this.occ.instanceCount = n; this.occA.needsUpdate = true;
  }
  render(r: THREE.WebGLRenderer, cx: number, cz: number, eye: { x: number; z: number; a: number; half: number; near: number; far: number; high?: boolean } | null, lights: Light[]): void {
    const tx = REGION / this.vis.width * 4; U.uReg.value.set(Math.round((cx - REGION / 2) / tx) * tx, Math.round((cz - REGION / 2) / tx) * tx, REGION, 1);
    const old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setClearColor(0x000000, 1);
    if (eye) {
      const u = this.vm.uniforms; u.eye.value.set(eye.x, eye.z); u.dir.value.set(Math.sin(eye.a), Math.cos(eye.a)); u.far.value = eye.far; u.half.value = eye.half; u.near.value = eye.near; this.occluders(eye.x, eye.z, !!eye.high);
      r.setRenderTarget(this.vis); r.clear(true, false, false); r.render(this.vScene, this.cam);
    }
    this.fill(lights); r.setRenderTarget(this.lit); r.clear(true, false, false); if (this.lg.drawRange.count) r.render(this.lScene, this.cam);
    r.setRenderTarget(old); r.autoClear = ac;
  }
  private fill(lights: Light[]): void {
    const V = this.lb.array as Float32Array, I = this.li.array as Uint32Array, reg = U.uReg.value; let v = 0, q = 0;
    const put = (x: number, z: number, L: Light, dx: number, dz: number, cs: number, dim: number): number => { const o = v * 11; V[o] = x; V[o + 1] = z; V[o + 2] = (x - L.x) / L.r; V[o + 3] = (z - L.z) / L.r; V[o + 4] = dx; V[o + 5] = dz; V[o + 6] = cs; V[o + 7] = dim; V[o + 8] = L.c[0]; V[o + 9] = L.c[1]; V[o + 10] = L.c[2]; return v++; };
    for (const L of lights) {
      if (L.x + L.r < reg.x || L.z + L.r < reg.y || L.x - L.r > reg.x + reg.z || L.z - L.r > reg.y + reg.z || v > 27500) continue;
      const cone = L.half !== undefined, n = cone ? 120 : L.r > 6 ? 112 : 64, dx = cone ? Math.sin(L.a!) : 0, dz = cone ? Math.cos(L.a!) : 0, cs = cone ? Math.cos(L.half!) : -2;
      if (cone) {
        const span = Math.min(Math.PI, L.half! * 2.1), near: number[] = [];
        for (let i = 0; i < this.blockers.length; i += 2) { const bx = this.blockers[i] - L.x, bz = this.blockers[i + 1] - L.z, d = Math.hypot(bx, bz); if (d > .55 && d < L.r) near.push(bx, bz); }
        const c = put(L.x, L.z, L, dx, dz, cs, 1); let p1 = -1, p2 = -1, p3 = -1;
        for (let i = 0; i <= n; i++) {
          const a = L.a! - span + (2 * span * i) / n, ex = Math.sin(a), ez = Math.cos(a), D = Math.min(L.r, this.cast(L.x, L.z, ex, ez, L.r) + .2); let h = D;
          for (let k = 0; k < near.length; k += 2) { const t = near[k] * ex + near[k + 1] * ez; if (t <= .3 || t >= h) continue; const m = Math.abs(near[k] * ez - near[k + 1] * ex); if (m < .23) h = Math.max(.3, t + .12); }
          const a1 = put(L.x + ex * h, L.z + ez * h, L, dx, dz, cs, 1), a2 = put(L.x + ex * h, L.z + ez * h, L, dx, dz, cs, h < D ? .34 : 1), a3 = put(L.x + ex * D, L.z + ez * D, L, dx, dz, cs, h < D ? .5 : 1);
          if (i) { I[q++] = c; I[q++] = p1; I[q++] = a1; I[q++] = p2; I[q++] = p3; I[q++] = a3; I[q++] = p2; I[q++] = a3; I[q++] = a2; }
          p1 = a1; p2 = a2; p3 = a3;
        }
        continue;
      }
      let d: Float32Array | undefined; const k = L.key, hit = k !== undefined ? this.cache.get(k) : undefined;
      if (hit && hit.rev === this.w.rev && hit.x === L.x && hit.z === L.z && hit.r === L.r && hit.d.length === n) d = hit.d;
      else { d = new Float32Array(n); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + .01; d[i] = Math.min(L.r, this.cast(L.x, L.z, Math.sin(a), Math.cos(a), L.r) + .2); } if (k !== undefined) this.cache.set(k, { rev: this.w.rev, d, x: L.x, z: L.z, r: L.r }); }
      const c = put(L.x, L.z, L, 0, 0, cs, 1), b = v; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + .01; put(L.x + Math.sin(a) * d[i], L.z + Math.cos(a) * d[i], L, 0, 0, cs, 1); }
      for (let i = 0; i < n; i++) { I[q++] = c; I[q++] = b + i; I[q++] = b + (i + 1) % n; }
    }
    this.lg.setDrawRange(0, q); if (q) { this.lb.clearUpdateRanges(); this.lb.addUpdateRange(0, v * 11); this.lb.needsUpdate = true; this.li.clearUpdateRanges(); this.li.addUpdateRange(0, q); this.li.needsUpdate = true; }
  }
}
