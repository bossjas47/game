/** หน้าตาของทะเลและหาด: ภาพระยะห่างจากฝั่งหนึ่งภาพต่อแผนที่ (เล็กครึ่งหนึ่งของช่อง) ให้เชดเดอร์พื้นอ่าน
 *  แดง ระยะจากขอบน้ำ −4 ถึง 28 ม. · เขียว เป็นทะเลแค่ไหน (แม่น้ำ 0) · น้ำเงิน สระว่ายน้ำ · ทึบ ห่างทะเลกี่เมตรบนบก ใช้กับเสียงคลื่น */
import * as THREE from 'three';
import { FL, MAP } from '../../shared/const';
import { SEA_Z, sea } from '../../shared/sea';
import type { World } from '../../shared/world';

const H = MAP - SEA_Z, W2 = MAP / 2, H2 = H / 2, FAR = 72; let img: Uint8Array | undefined;
const step = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** ระยะถึงช่องที่ off เป็นจริงที่ใกล้ที่สุด กวาดไปกลับสองรอบ คลาดไม่เกินสี่ในร้อย */
function reach(off: (i: number) => boolean): Float32Array {
  const d = new Float32Array(MAP * H).fill(999), A = .962, B = 1.36; for (let i = 0; i < d.length; i++) if (off(i)) d[i] = 0;
  for (let z = 0; z < H; z++) for (let x = 0, i = z * MAP; x < MAP; x++, i++) { let v = d[i]; if (!v) continue; if (x) v = Math.min(v, d[i - 1] + A); if (z) { v = Math.min(v, d[i - MAP] + A); if (x) v = Math.min(v, d[i - MAP - 1] + B); if (x < MAP - 1) v = Math.min(v, d[i - MAP + 1] + B); } d[i] = v; }
  for (let z = H - 1; z >= 0; z--) for (let x = MAP - 1, i = z * MAP + x; x >= 0; x--, i--) { let v = d[i]; if (!v) continue; if (x < MAP - 1) v = Math.min(v, d[i + 1] + A); if (z < H - 1) { v = Math.min(v, d[i + MAP] + A); if (x) v = Math.min(v, d[i + MAP - 1] + B); if (x < MAP - 1) v = Math.min(v, d[i + MAP + 1] + B); } d[i] = v; }
  return d;
}
export function seaTexture(w: World): THREE.DataTexture {
  const { m, mouth, mx } = sea(w), o = SEA_Z * MAP, { a, w: rw } = w.river, land = reach(i => !m[i]), wet = reach(i => m[i] > 0), S = new Float32Array(W2 * H2), D = new Uint8Array(W2 * H2 * 4);
  for (let z = 0; z < H2; z++) for (let x = 0; x < W2; x++) { let v = 0; for (const i of [z * 2 * MAP + x * 2, z * 2 * MAP + x * 2 + 1, (z * 2 + 1) * MAP + x * 2, (z * 2 + 1) * MAP + x * 2 + 1]) v += m[i] ? land[i] - .5 : .5 - wet[i]; S[z * W2 + x] = v / 4; }
  for (let z = 0; z < H2; z++) for (let x = 0; x < W2; x++) {
    // เกลี่ยขอบฟันเลื่อยของตารางให้แนวฟองโค้งนุ่ม
    let v = 0, n = 0; for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const X = x + c, Z = z + b; if (X < 0 || Z < 0 || X >= W2 || Z >= H2) continue; const k = (2 - Math.abs(b)) * (2 - Math.abs(c)); v += S[Z * W2 + X] * k; n += k; }
    const q = (z * W2 + x) * 4, gx = x * 2 + 1, gz = SEA_Z + z * 2 + 1, up = gz < mouth && gx > a[gz] - 60 && gx < a[gz] + rw[gz] + 4, t = up ? .5 * step(mouth - 60, mouth, gz) : .5 + .5 * step(0, 95, Math.hypot(gx - mx, Math.max(0, gz - mouth)));
    D[q] = Math.max(0, Math.min(255, Math.round((v / n + 4) / 32 * 255))); D[q + 1] = Math.round(t * 255); D[q + 3] = Math.min(255, Math.round(wet[z * 2 * MAP + x * 2] / FAR * 255));
  }
  // สระว่ายน้ำ: แอ่งน้ำเล็กที่ล้อมด้วยพื้นกระเบื้อง ไม่ใช่บ่อดิน
  const seen = new Uint8Array(MAP * H); for (let i = 0; i < seen.length; i++) {
    if (seen[i] || m[i] || w.floor[o + i] !== FL.water) continue; const st = [i], all: number[] = []; seen[i] = 1; let deck = true;
    while (st.length) { const j = st.pop()!, x = j % MAP; all.push(j); for (const k of [x ? j - 1 : -1, x < MAP - 1 ? j + 1 : -1, j - MAP, j + MAP]) { if (k < 0 || k >= seen.length) continue; if (w.floor[o + k] !== FL.water) { if (w.floor[o + k] !== FL.tile) deck = false; continue; } if (!seen[k]) { seen[k] = 1; st.push(k); } } }
    const pool = deck && all.length < 700; for (const j of all) { const x = (j % MAP) >> 1, z = Math.floor(j / MAP) >> 1; for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const X = x + c, Z = z + b; if (X >= 0 && Z >= 0 && X < W2 && Z < H2) D[(Z * W2 + X) * 4 + (pool ? 2 : 1)] = pool ? 255 : 0; } } // บ่อดินใช้น้ำแบบคลองเดิม
  }
  img = D; const t = new THREE.DataTexture(D, W2, H2, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** ประภาคารบนเกาะ: ที่ตั้ง และมีไฟไหม ตะเกียงหมุนเองทุกคืนไม่ขึ้นกับไฟของเมือง */
export const beacon = (w: World): THREE.Vector3 => { const b = w.buildings.find(q => q.kind === 'lighthouse'); return b ? new THREE.Vector3(b.x + b.w / 2, b.z + b.d / 2, 1) : new THREE.Vector3(); };
/** ห่างจากทะเลกี่เมตร (0 = อยู่กลางน้ำ) ไกลเกินได้ยินคืน FAR */
const away = (x: number, z: number): number => (img && z >= SEA_Z ? img[(Math.min(H2 - 1, (z - SEA_Z) >> 1) * W2 + Math.max(0, Math.min(W2 - 1, x >> 1))) * 4 + 3] / 255 * FAR : FAR);
/** เสียงคลื่นดังจากทิศที่ทะเลอยู่ เรียกทุกเฟรม */
export function surf(s: { loop(n: string, k: string, x: number, z: number, v: number, r?: number, g?: number): void }, x: number, z: number, indoor: boolean): void {
  const d = away(x, z); if (d > 58) return; const gx = away(x - 6, z) - away(x + 6, z), gz = away(x, z - 6) - away(x, z + 6), l = Math.hypot(gx, gz) || 1;
  s.loop('sea', 'sea', x + gx / l * d, z + gz / l * d, indoor ? .1 : .27, 1, 60);
}

/** ต่อหน้าโค้ดพื้นใน mats.ts: ใช้เฉพาะแถว SEA_Z ลงไป คลองและบ่อเดิมจึงเหมือนเดิมทุกจุด */
export const SEA_GLSL = /* glsl */`
uniform sampler2D uSea; uniform vec3 uBeam;
vec4 seaAt(vec2 p){ return texture2D(uSea,vec2(p.x/${MAP}.,(p.y-${SEA_Z}.)/${H}.)); }
/** ลำแสงประภาคารสองข้างกวาดผ่านผิวน้ำกับหาด */
vec3 sweep(vec2 p){ vec2 d=p-uBeam.xy; float r=length(d),a=uTime*.36,c=abs(dot(d,vec2(sin(a),cos(a))))/max(r,.1); return vec3(1.,.93,.72)*uBeam.z*uNight*smoothstep(.98,.9996,c)*smoothstep(235.,60.,r)*smoothstep(12.,40.,r); }
const vec3 FOAM=vec3(.72,.76,.74);
vec3 seaCol(vec2 p,vec4 q,vec4 n1,vec4 n2,vec4 n3){
  float t=uTime,d=q.r*32.-4.;
  if(q.b>.5){ // สระว่ายน้ำ: ลายแสงเต้นบนก้นสระ
    float k=smoothstep(.1,.0,abs(texture2D(uNoise,p*.2+vec2(t*.022,t*.016)).a-.5));
    return mix(vec3(.04,.27,.31),vec3(.08,.38,.41),n2.r)+vec3(.13,.22,.2)*k+uSky*.05;
  }
  float a=texture2D(uNoise,p*.045+vec2(t*.006,-t*.013)).r,b=texture2D(uNoise,p*vec2(.075,.14)+vec2(-t*.01,-t*.026)).g;
  float e=d+(n1.r-.5)*7.*smoothstep(2.,12.,d);
  vec3 c=mix(vec3(.34,.29,.18),vec3(.15,.35,.3),smoothstep(.7,3.4,e));
  c=mix(c,vec3(.04,.215,.235),smoothstep(3.,10.,e)); c=mix(c,vec3(.014,.075,.12),smoothstep(9.,25.,e));
  float w=.5+.5*sin(p.y*.5+a*9.+t*.6),k=smoothstep(.62,1.05,b*.75+w*.42);
  c*=.78+.34*w*a+.14*b; c+=uSky*(.04+.25*k*smoothstep(1.5,6.,d));
  float h=fract(d*.19+a*1.3+t*.1),f=smoothstep(0.,.05,h)*smoothstep(.42,.05,h)*smoothstep(10.5,3.,d)*smoothstep(.36,.62,b+.24*smoothstep(8.,2.,d)); // แถวคลื่นวิ่งเข้าหาฝั่ง
  f=max(f,.9*smoothstep(.8,.1,abs(d-1.3-.5*sin(t*.62+n1.g*5.)))); // ฟองขึ้นลงที่ริมหาด
  c=mix(c,FOAM,clamp(f*(.5+.65*n3.g),0.,.92)); return c+sweep(p)*(.22+c*2.4);
}
vec3 inlet(vec2 p){ vec2 t=vec2(uTime*.02,uTime*.035); float a=texture2D(uNoise,p*.07+t).r+texture2D(uNoise,p*.19-t*1.4).g*.6; return mix(vec3(.028,.05,.035),vec3(.07,.1,.07),a*.6)+uSky*(.1+.5*pow(clamp(a*.72,0.,1.),5.)); }
/** ทรายริมทะเล: แถบเปียกเข้มกับแผ่นน้ำที่ไหลขึ้นแล้วถอย */
vec3 beach(vec2 p,vec3 c,vec4 n1,vec4 n3,inout float gloss){
  vec4 q=seaAt(p); float d=q.r*32.-4.,e=.4+.6*sin(uTime*.62+n1.g*5.),wet=smoothstep(-2.4,.2,d+(n1.r-.5)*1.6)*q.g,film=smoothstep(e-.08,e+.3,d)*q.g;
  c=mix(c,vec3(.22,.165,.1),smoothstep(-.08,-.5,vL.y)*.85*(1.-q.g)); c=mix(c,c*vec3(.6,.55,.49),wet*.8); gloss=.7*wet;
  c=mix(c,vec3(.33,.31,.22),film*.6); c=mix(c,FOAM,smoothstep(.24,.03,abs(d-e))*(.35+.7*n3.g)*q.g); return c+c*sweep(p)*3.;
}
`;
