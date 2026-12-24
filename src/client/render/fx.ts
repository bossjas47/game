/** อนุภาค เปลวไฟ ควัน ฝน รอยเลือด และแสงปืน */
import * as THREE from 'three';
import { AO_W, U } from './mats';

export const PT = { smoke: 0, dot: 1, flame: 2, leaf: 3, ring: 4, star: 5, glow: 6 } as const;
interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; drag: number; s0: number; s1: number; t: number; life: number; r: number; gg: number; b: number; a: number; add: number; type: number; rot: number; vr: number; floor: number }
const MAXP = 1400, MAXF = 180;

export class Fx {
  private fGeo = new THREE.InstancedBufferGeometry(); private fA: THREE.InstancedBufferAttribute; private fB: THREE.InstancedBufferAttribute; private fn = 0;
  private ps: P[] = []; private geo = new THREE.InstancedBufferGeometry(); private A: THREE.InstancedBufferAttribute; private B: THREE.InstancedBufferAttribute; private C: THREE.InstancedBufferAttribute; amb = { value: new THREE.Color(1, 1, 1) };
  private dGeo = new THREE.InstancedBufferGeometry(); private dA: THREE.InstancedBufferAttribute; private dn = 0; private di = 0; rain: THREE.Mesh; private rainM: THREE.ShaderMaterial; private splM: THREE.ShaderMaterial; splash: THREE.Mesh;
  constructor(scene: THREE.Scene) {
    const quad = new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]);
    const mk = (g: THREE.InstancedBufferGeometry): void => { g.setAttribute('position', new THREE.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); }; mk(this.geo); mk(this.dGeo);
    const at = (g: THREE.InstancedBufferGeometry, n: string, max: number): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.A = at(this.geo, 'pa', MAXP); this.B = at(this.geo, 'pb', MAXP); this.C = at(this.geo, 'pc', MAXP); this.geo.instanceCount = 0;
    const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, amb: this.amb },
      vertexShader: 'attribute vec4 pa,pb,pc; varying vec2 q; varying vec4 c; varying vec2 k; varying vec3 w; void main(){ q=position.xy*2.; c=pb; k=pc.xy; float s=sin(pc.z),o=cos(pc.z); vec2 p=mat2(o,s,-s,o)*position.xy*pa.w; if(pc.y>3.5&&pc.y<4.5){ w=pa.xyz+vec3(p.x,.0,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); } else { vec4 m=viewMatrix*vec4(pa.xyz,1.); m.xy+=p; w=pa.xyz; gl_Position=projectionMatrix*m; } }',
      fragmentShader: `varying vec2 q; varying vec4 c; varying vec2 k; varying vec3 w; uniform vec3 amb; uniform sampler2D uNoise,uVis,uLit; uniform vec4 uReg; void main(){ float d=length(q),a; float t=k.y;
        if(t<.5) a=smoothstep(1.,.15,d)*(.55+.6*texture2D(uNoise,q*.18+w.xz*.05).g); else if(t<1.5) a=smoothstep(1.,.6,d); else if(t<2.5){ a=smoothstep(1.,.1,d+.25*texture2D(uNoise,q*.2+w.xy*.3).g); } else if(t<3.5) a=step(abs(q.x)*.8+abs(q.y)*1.6,1.); else if(t<4.5) a=smoothstep(.16,.0,abs(d-.8)); else if(t<5.5) a=max(0.,1.-abs(q.x*q.y)*9.)*smoothstep(1.,.0,d); else { a=max(0.,1.-d); a*=a*a; }
        vec2 u=(w.xz-uReg.xy)/uReg.z; vec3 L=mix(amb+texture2D(uLit,u).rgb*.6,vec3(1.),k.x); float al=a*c.a; if(al<(t>5.5?.0003:.004)) discard; gl_FragColor=vec4(c.rgb*L*al,al*(1.-k.x)); }` });
    pm.side = THREE.DoubleSide; // วงแบนที่พื้น (PT.ring) หงายหลังให้กล้อง
    const m = new THREE.Mesh(this.geo, pm); m.frustumCulled = false; m.renderOrder = 20; scene.add(m);
    // เปลวไฟ: แผ่นตั้งหันหาคนดู รูปลิ้นไฟมาจากนอยซ์ที่ไหลขึ้น
    mk(this.fGeo); this.fA = at(this.fGeo, 'fa', MAXF); this.fB = at(this.fGeo, 'fb', MAXF); this.fGeo.instanceCount = 0;
    const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U },
      vertexShader: 'attribute vec4 fa,fb; varying vec2 q; varying vec2 k; void main(){ q=vec2(position.x*2.,position.y+.5); k=fb.yz; vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),T=normalize(vec3(0.,1.,0.)+.45*vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])); gl_Position=projectionMatrix*viewMatrix*vec4(fa.xyz+R*position.x*fa.w+T*(q.y-.05)*fb.x,1.); }',
      fragmentShader: `varying vec2 q; varying vec2 k; uniform sampler2D uNoise; uniform float uTime; void main(){ float y=q.y,t=uTime+k.x*13.;
        float n1=texture2D(uNoise,vec2(q.x*.15+k.x,y*.2-t*.42)).r,n2=texture2D(uNoise,vec2(q.x*.3+k.x*1.7,y*.36-t*.8)).g; float x=q.x+((n1-.5)*1.5+(n2-.5)*.6)*y;
        float w=mix(.8,.1,pow(y,.75))*sqrt(clamp(y*5.5,0.,1.))+.001; float a=smoothstep(1.,.25,abs(x)/w)*smoothstep(.02,.34,(1.-y)*1.15+(n1-.62)*1.25+(n2-.5)*.5)*k.y; if(a<.01) discard;
        float h=a*(1.15-y*.75)*(.72+.56*n2); vec3 c=mix(vec3(1.15,.16,.02),vec3(2.5,.78,.09),smoothstep(.18,.62,h)); c=mix(c,vec3(3.1,1.95,.72),smoothstep(.62,1.02,h)); gl_FragColor=vec4(c*a,a*.55); }` });
    const fmesh = new THREE.Mesh(this.fGeo, fm); fmesh.frustumCulled = false; fmesh.renderOrder = 19; scene.add(fmesh);
    // รอยเลือด/คราบบนพื้น: คูณสีพื้นเดิม
    this.dA = at(this.dGeo, 'da', 700); const dB = at(this.dGeo, 'db', 700); this.dB = dB; this.dGeo.instanceCount = 0;
    const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...U },
      vertexShader: 'attribute vec4 da,db; varying vec2 q; varying vec3 k; void main(){ q=position.xy*2.; k=db.yzw; float s=sin(db.x),o=cos(db.x); vec2 p=mat2(o,s,-s,o)*position.xy*da.w; gl_Position=projectionMatrix*viewMatrix*vec4(da.x+p.x,da.y,da.z-p.y,1.); }',
      fragmentShader: 'varying vec2 q; varying vec3 k; uniform sampler2D uNoise; void main(){ float d=length(q); float n=texture2D(uNoise,q*.16+k.y*.37).g,m=texture2D(uNoise,q*.42+k.y*.61).r; float a; if(k.z<.5||k.z>3.5) a=smoothstep(.52,.44,d*.8+(n-.5)*.75+(m-.5)*.25); else if(k.z<1.5) a=smoothstep(.62,.7,m*.7+n*.4-d*.32); else if(k.z<2.5) a=smoothstep(1.,.2,d)*.9*(.6+.5*n); else a=smoothstep(.8,.6,abs(q.x))*smoothstep(1.,.8,abs(q.y))*(.5+.6*n); a*=k.x; vec3 c=k.z>3.5?vec3(.62,.56,.27):k.z>1.5?vec3(.16,.14,.13):vec3(.3,.028,.022); gl_FragColor=vec4(mix(vec3(1.),c,clamp(a,0.,.93)),1.); }' });
    const dmesh = new THREE.Mesh(this.dGeo, dm); dmesh.frustumCulled = false; dmesh.renderOrder = 2; scene.add(dmesh);
    // ฝน
    const RN = 1600, seeds = new Float32Array(RN * 4); for (let i = 0; i < RN * 4; i++) seeds[i] = (Math.sin(i * 127.1) * 43758.5453) % 1; for (let i = 0; i < seeds.length; i++) if (seeds[i] < 0) seeds[i] += 1;
    const rg = new THREE.InstancedBufferGeometry(); mk(rg); rg.setAttribute('sd', new THREE.InstancedBufferAttribute(seeds, 4)); rg.instanceCount = RN; const amount = { value: 0 }, center = { value: new THREE.Vector3() }; this.rainU = { amount, center, px: { value: .001 } };
    this.rainM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, amount, center, px: this.rainU.px, amb: this.amb }, vertexShader: `attribute vec4 sd; uniform vec3 center; uniform float uTime,amount,px; uniform sampler2D uAO; varying float a; varying vec2 q; varying vec3 w; void main(){ q=position.xy*2.; vec2 b=sd.xy*44.; vec2 c=mod(b-center.xz,44.)-22.+center.xz; float h=fract(sd.z-uTime*(1.5+sd.w*.5)); float y=h*13.; vec2 p=c+vec2(.12,.05)*y; float ind=texture2D(uAO,p/${AO_W}.).g; a=step(sd.w,amount)*(1.-step(.5,ind)*step(y,3.2)); w=vec3(p.x,y,p.y); vec4 m=viewMatrix*vec4(w,1.); vec4 m2=viewMatrix*vec4(w+vec3(.06,.75,.025),1.); vec2 d=normalize(m2.xy-m.xy+1e-5); m.xy+=(position.y+.5)*(m2.xy-m.xy)+vec2(d.y,-d.x)*position.x*max(.022,-m.z*px*2.2); gl_Position=a<.5?vec4(2.):projectionMatrix*m; }`,
      fragmentShader: 'varying float a; varying vec2 q; varying vec3 w; uniform vec3 amb; uniform sampler2D uLit; uniform vec4 uReg; void main(){ vec3 L=amb*1.3+texture2D(uLit,(w.xz-uReg.xy)/uReg.z).rgb*.9; gl_FragColor=vec4(vec3(.72,.8,.88)*L+.03,.46*(1.-abs(q.x))*(.35+.65*smoothstep(-1.,.6,q.y))); }' });
    this.rain = new THREE.Mesh(rg, this.rainM); this.rain.frustumCulled = false; this.rain.renderOrder = 21; this.rain.visible = false; scene.add(this.rain);
    this.splM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, amount, center, amb: this.amb }, vertexShader: `attribute vec4 sd; uniform vec3 center; uniform float uTime,amount; uniform sampler2D uAO; varying vec2 q; varying float t; void main(){ q=position.xy*2.; float T=uTime*2.2+sd.z*9.; float k=floor(T); t=fract(T); vec2 b=fract(sd.xy+k*vec2(.618,.371))*36.; vec2 c=mod(b-center.xz,36.)-18.+center.xz; float ind=texture2D(uAO,c/${AO_W}.).g; float s=.07+.22*t; vec3 w=vec3(c.x+position.x*s,.03,c.y-position.y*s); gl_Position=(ind>.4||sd.w>amount)?vec4(2.):projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'varying vec2 q; varying float t; uniform vec3 amb; void main(){ float d=length(q); float a=smoothstep(.3,0.,abs(d-.72))*(1.-t)*.4; if(a<.01) discard; gl_FragColor=vec4(vec3(.75,.82,.9)*(amb*1.4+.03),a); }' });
    this.splash = new THREE.Mesh(rg, this.splM); this.splash.frustumCulled = false; this.splash.renderOrder = 3; this.splash.visible = false; scene.add(this.splash);
  }
  clear(): void { this.ps.length = 0; this.dn = this.di = 0; this.dGeo.instanceCount = 0; }
  private dB: THREE.InstancedBufferAttribute; private rainU: { amount: { value: number }; center: { value: THREE.Vector3 }; px: { value: number } };
  /** ขนาดหนึ่งพิกเซลต่อระยะลึกหนึ่งเมตร ใช้ให้เส้นฝนไม่บางกว่าหนึ่งจุด */
  set px(v: number) { this.rainU.px.value = v; }
  spawn(o: Partial<P>): void { if (this.ps.length >= MAXP) this.ps.shift(); this.ps.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, s0: .1, s1: .1, t: 0, life: 1, r: 1, gg: 1, b: 1, a: 1, add: 0, type: 0, rot: Math.random() * 6.28, vr: 0, floor: -9, ...o }); }
  /** รอยบนพื้น: kind 0 แอ่งเลือด 1 เลือดกระเซ็น 2 เขม่า 3 รอยยาง 4 อาเจียน */
  decal(x: number, y: number, z: number, size: number, kind: number, a = 1, rot = Math.random() * 6.28): void { const i = this.di; this.di = (this.di + 1) % 700; this.dn = Math.min(700, this.dn + 1); this.dA.setXYZW(i, x, y + .02 + (i % 9) * .0008, z, size); this.dB.setXYZW(i, rot, a, Math.random() * 10, kind); this.dGeo.instanceCount = this.dn; this.dA.needsUpdate = this.dB.needsUpdate = true; }
  blood(x: number, y: number, z: number, dx: number, dz: number, n: number): void { for (let i = 0; i < n; i++) { const v = 1 + Math.random() * 3; this.spawn({ x, y, z, vx: dx * v + (Math.random() - .5) * 2, vy: .6 + Math.random() * 2, vz: dz * v + (Math.random() - .5) * 2, g: 9.8, s0: .05 + Math.random() * .06, s1: .03, life: .5 + Math.random() * .4, r: .2, gg: .012, b: .01, a: .95, type: PT.dot, floor: .02 }); } }
  /** ลิ้นไฟหนึ่งลิ้น อยู่แค่เฟรมนี้ */
  private flame(x: number, y: number, z: number, w: number, h: number, seed: number, k: number): void { const i = this.fn; if (i >= MAXF) return; this.fn++; this.fA.setXYZW(i, x, y, z, w); this.fB.setXYZW(i, h, seed % 1, k, 0); }
  /** กองไฟขนาด s เมตร เรียกทุกเฟรม; id ทำให้แต่ละกองไหวไม่เหมือนกัน k คือความแรง 0–1 */
  fire(x: number, y: number, z: number, s: number, dt: number, id = 0, n = 3, k = 1): void {
    for (let i = 0; i < n; i++) { const a = id * 1.7 + i * 2.4, r = i ? .2 * s : 0; this.flame(x + Math.sin(a) * r, y, z + Math.cos(a) * r, (.8 - i * .1) * s * (.55 + .45 * k), (1.25 - i * .24) * s * k, id * .371 + i * .293, Math.min(1, k * 1.6)); } dt *= k;
    if (Math.random() < dt * 5) this.spawn({ x, y: y + .7 * s, z, vx: .15, vy: .7, vz: .05, s0: .25 * s, s1: 1.1 * s, life: 2, r: .22, gg: .21, b: .2, a: .24, type: PT.smoke, vr: .4 });
    if (Math.random() < dt * 4) this.spawn({ x: x + (Math.random() - .5) * .3, y: y + .3, z: z + (Math.random() - .5) * .3, vx: (Math.random() - .5) * .8, vy: 1.4 + Math.random(), vz: (Math.random() - .5) * .8, drag: .6, s0: .035, s1: .01, life: 1.1, r: 3, gg: 1.2, b: .3, a: 1, add: 1, type: PT.dot });
  }
  muzzle(x: number, y: number, z: number, a: number, len: number): void {
    const dx = Math.sin(a), dz = Math.cos(a); for (let i = 0; i < 3; i++) this.spawn({ x: x + dx * .1 * i, y, z: z + dz * .1 * i, vx: dx, vz: dz, s0: .5 - i * .1, s1: .2, life: .06, r: 5, gg: 3, b: 1.2, a: 1, add: 1, type: i ? PT.flame : PT.star });
    for (let i = 0; i < 4; i++) this.spawn({ x: x + dx * .2, y, z: z + dz * .2, vx: dx * (1 + Math.random()), vy: .3, vz: dz * (1 + Math.random()), drag: 2, s0: .12, s1: .5, life: .8, r: .5, gg: .5, b: .5, a: .22, type: PT.smoke }); void len;
  }
  puff(x: number, y: number, z: number, c: [number, number, number], n: number, s = .4): void { for (let i = 0; i < n; i++) this.spawn({ x: x + (Math.random() - .5) * s, y, z: z + (Math.random() - .5) * s, vx: (Math.random() - .5) * 1.4, vy: .3 + Math.random() * .6, vz: (Math.random() - .5) * 1.4, drag: 2.2, s0: .12, s1: .55 * s + .2, life: .6 + Math.random() * .5, r: c[0], gg: c[1], b: c[2], a: .4, type: PT.smoke }); }
  chips(x: number, y: number, z: number, hex: number, n: number): void { const c = new THREE.Color(hex); for (let i = 0; i < n; i++) this.spawn({ x, y: y + Math.random() * .4, z, vx: (Math.random() - .5) * 4, vy: 1 + Math.random() * 2.5, vz: (Math.random() - .5) * 4, g: 9.8, s0: .05 + Math.random() * .07, s1: .04, life: .7 + Math.random() * .4, r: c.r, gg: c.g, b: c.b, a: 1, type: PT.leaf, vr: 9, floor: .03 }); }
  private gl: number[][] = [];
  /** แสงฟุ้งที่ดวงไฟ วาดเฉพาะเฟรมนี้ */
  glow(x: number, y: number, z: number, s: number, c: [number, number, number], a: number): void { this.gl.push([x, y, z, s, c[0], c[1], c[2], a]); }
  update(dt: number, cx: number, cz: number, rain: number): void {
    let n = 0; const { A, B, C } = this, ps = this.ps; let w = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i]; p.t += dt; if (p.t >= p.life) continue; ps[w++] = p; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; if (p.y < p.floor) { p.y = p.floor; p.vx = p.vz = p.vy = 0; p.vr = 0; }
      const k = p.t / p.life; A.setXYZW(n, p.x, p.y, p.z, p.s0 + (p.s1 - p.s0) * k); B.setXYZW(n, p.r, p.gg, p.b, p.a * (p.type === PT.dot || p.type === PT.leaf ? Math.min(1, (1 - k) * 4) : (1 - k) * Math.min(1, k * 8 + (p.add ? 1 : 0)))); C.setXYZW(n, p.add, p.type, p.rot, 0); n++;
    }
    for (const q of this.gl) { if (n >= MAXP) break; A.setXYZW(n, q[0], q[1], q[2], q[3]); B.setXYZW(n, q[4], q[5], q[6], q[7]); C.setXYZW(n, 1, PT.glow, 0, 0); n++; } this.gl.length = 0;
    ps.length = w; this.geo.instanceCount = n; if (n) { for (const a of [A, B, C]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
    this.fGeo.instanceCount = this.fn; if (this.fn) for (const a of [this.fA, this.fB]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.fn * 4); a.needsUpdate = true; } this.fn = 0;
    this.rainU.amount.value = rain; this.rainU.center.value.set(cx, 0, cz); this.rain.visible = this.splash.visible = rain > .02;
  }
}
