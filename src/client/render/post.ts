/** ภาพสุดท้าย: แสงฟุ้ง โทนสี ขอบมืด เม็ดฟิล์ม และเอฟเฟกต์ตอนเจ็บ/กลัว */
import * as THREE from 'three';

const FS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  rt: THREE.WebGLRenderTarget; private b1: THREE.WebGLRenderTarget; private b2: THREE.WebGLRenderTarget; private q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private sc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  bright: THREE.ShaderMaterial; blur: THREE.ShaderMaterial; fin: THREE.ShaderMaterial; bloom = true;
  constructor(w: number, h: number, samples: number) {
    const o = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false } as const;
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, samples }); this.b1 = new THREE.WebGLRenderTarget(w >> 2, h >> 2, { ...o, depthBuffer: false }); this.b2 = new THREE.WebGLRenderTarget(w >> 2, h >> 2, { ...o, depthBuffer: false });
    const M = (u: Record<string, THREE.IUniform>, f: string): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
    this.bright = M({ t: { value: this.rt.texture }, px: { value: new THREE.Vector2(1 / w, 1 / h) } }, 'varying vec2 u; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*px; vec3 s=min(texture2D(t,u+o).rgb,vec3(6.)); float l=max(s.r,max(s.g,s.b)); c+=s*smoothstep(.75,1.8,l); } gl_FragColor=vec4(c*.25,1.); }');
    this.blur = M({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,u).rgb*.2; for(int i=1;i<5;i++){ float w=.16-.03*float(i-1)*1.05; c+=(texture2D(t,u+d*float(i)*1.6).rgb+texture2D(t,u-d*float(i)*1.6).rgb)*w*.86; } gl_FragColor=vec4(c,1.); }');
    this.fin = M({ t: { value: this.rt.texture }, b: { value: this.b1.texture }, time: { value: 0 }, expo: { value: 1 }, hurt: { value: 0 }, panic: { value: 0 }, sick: { value: 0 }, dead: { value: 0 }, asp: { value: w / h }, tint: { value: new THREE.Vector3(1, 1, 1) }, bl: { value: 1 }, bri: { value: 1 } }, `varying vec2 u; uniform sampler2D t,b; uniform float time,expo,hurt,panic,sick,dead,asp,bl,bri; uniform vec3 tint;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      uniform float nv; vec3 tube(float l){ l*=12.; return mix(vec3(.1,1.,.28),vec3(.82,1.,.86),smoothstep(1.3,5.,l))*l; }
      void main(){ vec2 p=u; if(sick>.01){ p+=vec2(sin(u.y*9.+time*1.7),cos(u.x*8.+time*1.3))*.0045*sick; }
        vec3 c=texture2D(t,p).rgb; c+=texture2D(b,p).rgb*.55*bl; c*=expo*tint*bri;
        if(nv>.004) c=mix(c,tube(dot(c,vec3(.34,.5,.16))),nv);
        c=aces(c*.92); vec2 q=(u-.5)*vec2(min(asp,1.6)/1.6*1.1,1.05); float r=dot(q,q);
        float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.08-.55*panic*.5-dead*.85);
        c*=1.-smoothstep(.12,.62,r)*(.42+.5*panic);
        c=mix(c,vec3(g*.9,.03,.02),hurt*smoothstep(.05,.42,r)*.85); c=mix(c,c*vec3(.92,1.03,.8),sick*.5);
        if(nv>.004){ c+=(h(floor(u*vec2(asp,1.)*300.)+fract(time*11.))-.5)*.05*nv; c*=(1.-nv*.9*smoothstep(.16,.46,r))*(1.-nv*.07*step(.5,fract(u.y*170.))); }
        c=pow(c,vec3(1./2.2)); c+=(h(u*vec2(917.,653.)+fract(time)*7.)-.5)*(.022+.03*panic); gl_FragColor=vec4(c,1.); }`);
    this.fin.uniforms.nv = { value: 0 }; // กล้องมองกลางคืน 0–1
    this.q.frustumCulled = false; this.sc.add(this.q);
  }
  setSize(w: number, h: number): void { this.rt.setSize(w, h); this.b1.setSize(w >> 2, h >> 2); this.b2.setSize(w >> 2, h >> 2); this.bright.uniforms.px.value.set(1 / w, 1 / h); this.fin.uniforms.asp.value = w / h; }
  dispose(): void { for (const t of [this.rt, this.b1, this.b2]) t.dispose(); for (const m of [this.bright, this.blur, this.fin]) m.dispose(); }
  private pass(r: THREE.WebGLRenderer, m: THREE.Material, to: THREE.WebGLRenderTarget | null): void { this.q.material = m; r.setRenderTarget(to); r.render(this.sc, this.cam); }
  render(r: THREE.WebGLRenderer): void {
    if (this.bloom) {
      this.pass(r, this.bright, this.b1); const d = this.blur.uniforms, W = this.b1.width, H = this.b1.height;
      for (const k of [1, 2.2]) { d.t.value = this.b1.texture; d.d.value.set(k / W, 0); this.pass(r, this.blur, this.b2); d.t.value = this.b2.texture; d.d.value.set(0, k / H); this.pass(r, this.blur, this.b1); }
    }
    this.fin.uniforms.bl.value = this.bloom ? 1 : 0; this.pass(r, this.fin, null);
  }
}
