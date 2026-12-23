/** ผิวน้ำหลาก: ตาข่ายผืนเดียวรอบกล้อง แต่ละจุดยกขึ้นเท่ากับระดับน้ำลบความสูงพื้นตรงนั้น วาดครั้งเดียวต่อเฟรม
 *  พื้นที่สูงกว่าน้ำบังตัวมันเองด้วยความลึกของภาพ จึงใช้ได้ทั้งนอกบ้านและในบ้านโดยไม่ทับคนที่ยืนบนที่แห้ง */
import * as THREE from 'three';
import { BASE_R, FLOOR_Y, MAP } from '../../shared/const';
import { LOW, heights, type Tide } from '../../shared/flood';
import type { World } from '../../shared/world';
import { AO_W, LITE, U } from './mats';

/** จำนวนวงคลื่นรอบคนและเรือที่วาดพร้อมกัน */
const RIP = 6;
const VERT = /* glsl */`uniform vec2 uC; uniform float uLv; uniform vec4 uDk; uniform sampler2D uHgt; varying vec3 w;
float dyke(vec2 p){ return uDk.w*clamp((uDk.z-distance(p,uDk.xy))*.5,0.,1.); }
void main(){ vec2 p=position.xz+uC; float h=texture2D(uHgt,p/${MAP}.).r*255.; w=vec3(p.x,(uLv-dyke(p)-h)*.01,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const FRAG = /* glsl */`uniform float uLv,uTime,uSee,uRain; uniform vec4 uDk,uReg; uniform sampler2D uHgt,uNoise,uVis,uLit,uAO; uniform vec3 amb,uSky,uUnseen; uniform vec4 uRip[${RIP}]; varying vec3 w;
float dyke(vec2 p){ return uDk.w*clamp((uDk.z-distance(p,uDk.xy))*.5,0.,1.); }
void main(){
  vec2 p=w.xz, h=texture2D(uHgt,p/${MAP}.).rg*255.; float dep=(uLv-dyke(p)-h.x-h.y+60.)*.01; if(dep<.004) discard;
  // ระลอกน้ำไหลลงใต้ตามแม่น้ำ: ด้านที่หันรับฟ้าสว่าง อีกด้านเป็นสีโคลนเข้ม
  vec2 t=vec2(uTime*.014,-uTime*.04), k1=vec2(.075,.14), k2=vec2(.19,.27), o=vec2(.16,.3); float n1=texture2D(uNoise,p*.03+t*.4).r, h0=texture2D(uNoise,p*k1+t).g+texture2D(uNoise,p*k2-t*1.2).g*.45, h1=texture2D(uNoise,(p+o)*k1+t).g+texture2D(uNoise,(p+o)*k2-t*1.2).g*.45, sl=(h1-h0)*3.;
  float up=smoothstep(0.,1.1,sl)*smoothstep(.02,.2,dep), dn=smoothstep(0.,1.1,-sl), rp=0.; for(int i=0;i<${RIP};i++){ vec4 q=uRip[i]; if(q.w>0.){ float d=distance(p,q.xy); rp+=q.w*smoothstep(q.z,q.z*.2,d)*smoothstep(.2,1.,sin(d*(11./q.z)-uTime*8.)); } }
  if(uRain>.05){ vec2 c=p*1.7, g=floor(c); vec2 r=fract(sin(vec2(dot(g,vec2(12.9,78.2)),dot(g,vec2(39.3,11.1))))*43758.5); float T=uTime*1.5+r.x*7., k=fract(T); vec2 o=fract(r+floor(T)*vec2(.618,.371))*.6+.2; float d=length(fract(c)-o); rp+=smoothstep(.07,0.,abs(d-k*.42))*(1.-k)*step(r.y,uRain*1.3)*.9; }
  float ind=texture2D(uAO,p/${AO_W}.).g, deep=smoothstep(.05,.8,dep), sky=1.-.7*ind;
  vec3 mud=mix(vec3(.2,.142,.078),vec3(.142,.104,.058),deep)*(.8+.4*n1)*(1.-.2*dn);
  vec2 u=(p-uReg.xy)/uReg.z; vec3 L=texture2D(uLit,u).rgb, sk=uSky*sky+L*.3, c=mud*(amb*1.35*(1.-.25*ind)+L); c=mix(c,sk,clamp(.1+.24*up*sky+.2*rp,0.,.7))+sk*smoothstep(.05,.0,dep)*.14;
  float v=mix(1.,texture2D(uVis,u).r,uSee); vec3 gr=vec3(dot(c,vec3(.3,.59,.11))); c=mix(mix(gr,c,.5)*uUnseen,c,v);
  gl_FragColor=vec4(c,smoothstep(0.,.035,dep)*mix(.55,.96,smoothstep(.02,.34,dep)));
}`;

export class Water {
  mesh?: THREE.Mesh; /** ระดับที่วาดอยู่ ไล่ตามค่าจริงช้า ๆ ไม่กระโดดเป็นขั้น */ lv = LOW; private w?: World; private lt = false; private tex?: THREE.DataTexture;
  private u = { uC: { value: new THREE.Vector2() }, uLv: { value: LOW }, uDk: { value: new THREE.Vector4(0, 0, BASE_R + .5, 0) }, uHgt: { value: null as THREE.Texture | null }, uRain: { value: 0 }, uRip: { value: Array.from({ length: RIP }, () => new THREE.Vector4()) } }; private nr = 0;
  constructor(private scene: THREE.Scene, private amb: { value: THREE.Color }) {}
  /** วงคลื่นที่จุดนี้ในเฟรมนี้: r รัศมี k ความแรง 0–1 */
  ripple(x: number, z: number, r: number, k: number): void { if (this.nr < RIP) this.u.uRip.value[this.nr++].set(x, z, r, k); }
  hide(): void { if (this.mesh) this.mesh.visible = false; }
  private make(w: World): void {
    if (this.w !== w) { this.w = w; const d = new Uint8Array(MAP * MAP * 2), h = heights(w); for (let i = 0; i < h.length; i++) { d[i * 2] = h[i]; d[i * 2 + 1] = Math.round(FLOOR_Y[w.floor[i]] * 100) + 60; } this.tex?.dispose(); const t = new THREE.DataTexture(d, MAP, MAP, THREE.RGFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; this.tex = t; this.u.uHgt.value = t; }
    if (this.mesh && this.lt === LITE.on) return; this.lt = LITE.on; if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
    // ช่องละหนึ่งเมตรตรงกับช่องของแผนที่ มือถือใช้ผืนเล็กกว่า
    const n = LITE.on ? 88 : 136, g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) ** 2 * 3), ix = new Uint32Array(n * n * 6); for (let z = 0, i = 0; z <= n; z++) for (let x = 0; x <= n; x++) { pos[i++] = x - n / 2; pos[i++] = 0; pos[i++] = z - n / 2; }
    for (let z = 0, i = 0; z < n; z++) for (let x = 0; x < n; x++) { const a = z * (n + 1) + x, b = a + n + 1; ix[i++] = a; ix[i++] = b; ix[i++] = a + 1; ix[i++] = b; ix[i++] = b + 1; ix[i++] = a + 1; } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, defines: LITE.on ? { LITE: '' } : {}, uniforms: { ...U, ...this.u, amb: this.amb }, vertexShader: VERT, fragmentShader: FRAG }); this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 4; this.scene.add(this.mesh);
  }
  /** เรียกทุกเฟรมก่อนวาด x z คือจุดที่กล้องมอง */
  update(w: World, t: Tide | undefined, x: number, z: number, rain: number, dt: number, snap: boolean): void {
    const to = t?.l ?? LOW, u = this.u; this.lv = snap || Math.abs(to - this.lv) > 25 ? to : this.lv + (to - this.lv) * Math.min(1, dt * .7); for (let i = this.nr; i < RIP; i++) u.uRip.value[i].w = 0; this.nr = 0; if (this.lv < LOW + 1.5) { this.hide(); return; }
    this.make(w); this.mesh!.visible = true; u.uC.value.set(Math.round(x), Math.round(z)); u.uLv.value = this.lv; u.uRain.value = rain; if (t) u.uDk.value.set(t.x, t.z, BASE_R + .5, u.uDk.value.w + (t.d - u.uDk.value.w) * Math.min(1, dt * 1.5));
  }
}
