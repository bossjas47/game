import * as THREE from 'three';
import { MAP } from '../../shared/const';
import { SEA_GLSL } from './sea';

/** ค่าที่ทุกวัสดุใช้ร่วมกัน อัปเดตครั้งเดียวต่อเฟรม */
export const U = {
  uVis: { value: null as THREE.Texture | null }, uLit: { value: null as THREE.Texture | null },
  uLeaf: { value: null as THREE.Texture | null }, uAO: { value: null as THREE.Texture | null }, uNoise: { value: null as THREE.Texture | null }, uFloor: { value: null as THREE.Texture | null },
  uReg: { value: new THREE.Vector4(0, 0, 80, 1) },
  uPl: { value: new THREE.Vector3() }, uBld: { value: 0 }, uCut: { value: 0 }, uRect: { value: new THREE.Vector4() },
  uHole: { value: 1 }, uTime: { value: 0 }, uWet: { value: 0 }, uNight: { value: 0 }, uPower: { value: 1 }, uSee: { value: 1 },
  uUnseen: { value: new THREE.Color(.42, .45, .52) }, uSky: { value: new THREE.Color(.5, .6, .7) }, uWind: { value: 1 }, uFlash: { value: 0 },
  /** ระยะจากฝั่งทะเล และที่ตั้งประภาคาร (ดู sea.ts) */ uSea: { value: null as THREE.Texture | null }, uBeam: { value: new THREE.Vector3() },
};

/** ภาพเงาซอกมุมกว้างกี่เมตรแล้ววนซ้ำ ใส่เฉพาะชิ้นแผนที่ที่วาดอยู่ */
export const AO_W = 256;
/** มือถือใช้เชดเดอร์ที่อ่านเท็กซ์เจอร์น้อยกว่า ต้องตั้งก่อนสร้างวัสดุ */
export const LITE = { on: false };
export const lite = (m: THREE.Material): void => { const q = m as { defines?: Record<string, string> }; const d = { ...(q.defines ?? {}) }; delete d.LITE; if (LITE.on) d.LITE = ''; q.defines = d; m.needsUpdate = true; };

/** มุมของแผ่นช่อใบ → พิกัดภาพ (0 = ไม่ใช่แผ่นใบ) */
const LEAF_UV = 'vLf = vec2(0.); if (aux.x > 17.5) { float k = floor(aux.z + .5), v = floor(k / 32.), q = k - v * 32., a = floor(q / 9.), b = q - a * 9.; vLf = (vec2(mix(.015, .985, a * .5), mix(.985, .015, b / 8.)) + vec2(mod(v, 4.), floor(v / 4.))) * vec2(.25, .5); }';
export const GLSL_COMMON = /* glsl */`
uniform sampler2D uVis, uLit, uAO, uNoise, uFloor, uLeaf; varying vec2 vLf; uniform vec4 uReg; uniform vec3 uPl; uniform float uBld, uCut, uHole, uTime, uWet, uNight, uPower, uSee, uFlash;
uniform vec4 uRect; uniform vec3 uUnseen, uSky;
varying vec3 vW; varying vec3 vWN; varying vec3 vL; varying vec3 vLN; varying vec4 vAux; varying vec3 vCol;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float visAt(vec2 p){
  vec2 u=(p-uReg.xy)/uReg.z;
#ifdef LITE
  return texture2D(uVis,u).r;
#else
  float e=.17/uReg.z;
  float v=texture2D(uVis,u).r*2.+texture2D(uVis,u+vec2(e,e*.4)).r+texture2D(uVis,u+vec2(-e*.4,e)).r+texture2D(uVis,u-vec2(e,e*.4)).r+texture2D(uVis,u+vec2(e*.4,-e)).r;
  return v/6.;
#endif
}
vec3 litAt(vec2 p, vec3 n){
  vec2 u=(p-uReg.xy)/uReg.z; float e=.4/uReg.z;
  vec3 c=texture2D(uLit,u).rgb;
  if(max(c.r,max(c.g,c.b))<.002) return vec3(0.);
#ifdef LITE
  return c*(.8+.2*max(n.y,0.));
#else
  float gx=dot(texture2D(uLit,u+vec2(e,0.)).rgb-texture2D(uLit,u-vec2(e,0.)).rgb,vec3(.33)), gz=dot(texture2D(uLit,u+vec2(0.,e)).rgb-texture2D(uLit,u-vec2(0.,e)).rgb,vec3(.33));
  vec2 g=vec2(gx,gz); float l=length(g);
  float side=l>1e-4?dot(n.xz,g/l):0.;
  return c*(.72+.42*side*smoothstep(0.,.06,l)+.22*max(n.y,0.));
#endif
}
/** โปร่งใสของส่วนที่บังตัวผู้เล่นหรือบังในบ้าน */
float cutA(vec3 w, float b){
  if(b<.5) return 1.;
  vec3 d=w-cameraPosition; float dy=max(-d.y,.001), a=1.;
  if(b>253.5&&b<254.5){ // ตู้ ชั้นวาง และต้นไม้ที่บังตัวเรา
    if(uSee<.5||w.y<uPl.y+.28||dot(w.xz-uPl.xz,normalize(uPl.xz-cameraPosition.xz))>-.12) return 1.;
    float hp=uPl.y+.95; vec2 q=w.xz+d.xz*((w.y-hp)/dy); return smoothstep(.5,1.15,length(q-uPl.xz)+max(0.,w.y-2.2)*.1);
  }
  if(uCut>.001){
    if(abs(b-uBld)<.5&&w.y>2.74&&all(greaterThan(w.xz,uRect.xy-5.))&&all(lessThan(w.xz,uRect.zw+5.))) a=1.-uCut;
    if(abs(b-253.)<.5&&abs(uBld-253.)<.5) a=all(greaterThan(w.xz,uRect.xy-.6))&&all(lessThan(w.xz,uRect.zw+.6))?1.-uCut:1.;
    if(w.y>.45){
      vec2 q=w.xz+d.xz*((w.y-.45)/dy);
      vec2 lo=step(uRect.xy+.09,q), hi=step(q,uRect.zw-.09);
      a=min(a,1.-lo.x*lo.y*hi.x*hi.y*uCut);
    }
  }
  float hp=uPl.y+.95;
  if(uHole>.001&&w.y>hp){
    vec2 cd=normalize(uPl.xz-cameraPosition.xz);
    if(dot(w.xz-uPl.xz,cd)<-.12){
      vec2 q=w.xz+d.xz*((w.y-hp)/dy);
      float r=length(q-uPl.xz);
      if(uPl.x>512.&&uPl.z<380.) r*=.5; // ตัวจังหวัดตึกสูงติดกัน เปิดช่องมองกว้างเป็นสองเท่า
      a=min(a,mix(1.,smoothstep(1.3,2.7,r),uHole));
    }
  }
  return a;
}
void cutDiscard(vec3 w,float b){ float a=cutA(w,b); if(a<.999&&a<=ign(gl_FragCoord.xy)+.001) discard; }
/** รวมแสงไฟ 2 มิติ + ทำให้ส่วนที่มองไม่เห็นมืดลง */
vec3 worldLight(vec3 lit, vec3 alb, vec3 n, float keep){
  vec2 sp=vW.xz+n.xz*.24;
  lit+=alb*litAt(sp,n)*exp(-max(vW.y-2.4,0.)*.85);
  float v=visAt(sp);
  v=max(v,smoothstep(2.3,3.1,vW.y)*.8);
  v=mix(1.,max(v,keep),uSee);
  vec3 g=vec3(dot(lit,vec3(.3,.59,.11)));
  return mix(mix(g,lit,.5)*uUnseen,lit,v);
}
`;

const SURF = /* glsl */`
vec3 surf(float m, vec3 c, vec3 p, vec3 n){
  if(m>17.5){ vec4 t=texture2D(uLeaf,vLf); if(t.a<.42) discard; return c*(t.rgb/t.a)*1.24; }
  if(vAux.z>3.5){ // สีรถ: ฝุ่นถนนเกาะช่วงล่าง
    float d=smoothstep(.95,.18,p.y);
#ifndef LITE
    d*=.35+1.1*texture2D(uNoise,vec2(p.z+p.x*.37,p.y*1.3+p.x*.53)*.31).r;
#endif
    return mix(c,vec3(.27,.215,.145),d*.27);
  }
#ifdef LITE
  if(m>6.5&&m<9.5||m>12.5&&m<13.5) return c*.95;
#endif
  vec2 uv; float vert=step(abs(n.y),.75);
  vec2 hn=length(n.xz)>.01?normalize(n.xz):vec2(0.,1.);
  uv=vert>.5?vec2(dot(p.xz,vec2(-hn.y,hn.x)),p.y):p.xz;
  float px=max(fwidth(uv.x),fwidth(uv.y));
  if(m<.5) return c*(.96+.08*texture2D(uNoise,uv*.6).g);
  if(m<1.5){ // ปูนฉาบ
    float a=texture2D(uNoise,uv*.13).r, b=texture2D(uNoise,vec2(uv.x*.9,uv.y*.09)).g;
    c*=.86+.2*a;
    float st=smoothstep(.52,.8,b)*smoothstep(.2,2.6,p.y);
    c=mix(c,c*vec3(.62,.6,.56),st*.5);
    float base=smoothstep(.75,.0,p.y)*vert; c=mix(c,vec3(.23,.19,.14)*(.5+.5*a),base*(.25+.5*texture2D(uNoise,uv*.5).g));
    return c;
  }
  if(m<2.5){ float g=texture2D(uNoise,vec2(uv.x*.25,uv.y*2.2)).g; return c*(.8+.34*g); }
  if(m<4.5){ // หลังคา
    vec2 sd=length(n.xz)>.01?normalize(n.xz):vec2(1.,0.);
    float u=dot(p.xz,vec2(-sd.y,sd.x)), s=dot(p.xz,sd)/max(n.y,.2);
    float dirt=texture2D(uNoise,p.xz*.11).r, r2=texture2D(uNoise,vec2(u*.7,s*.12)).g;
    if(m<3.5){
      float w=.5+.5*sin(u*42.), f=smoothstep(.16,.03,fwidth(u)); c*=mix(.86,.68+.36*w,f);
      float ru=smoothstep(.5,.72,dirt*.6+r2*.5); c=mix(c,vec3(.24,.1,.045)*(.7+.6*r2),ru*.75);
      c*=.92+.08*step(.03,abs(fract(s*.4)-.5));
    } else {
      float row=fract(s*3.1), f=smoothstep(.2,.05,fwidth(s*3.1)); c*=mix(.82,.62+.42*row,f);
      float cl=.5+.5*sin(u*24.); c*=mix(1.,.84+.18*cl,f);
      c*=.8+.34*dirt; c=mix(c,vec3(.05,.07,.035),smoothstep(.6,.85,r2)*.45);
    }
    return c;
  }
  if(m<5.5){ // ใบไม้: ลายใบและขอบแหว่ง
    vec2 q=vec2(p.x+p.z*.63,p.y*1.2+p.z*.47-p.x*.3); float a=texture2D(uNoise,q*.62).b, b=texture2D(uNoise,q*.21).g; float fr=abs(dot(normalize(cameraPosition-vW),normalize(vWN)));
    if(vAux.y>70.&&fr<.62*smoothstep(.3,.72,a*.6+b*.4)) discard;
    return c*(.38+.75*a+.42*b);
  }
  if(m<6.5){ vec2 q=abs(fract(uv/.3)-.5); float l=smoothstep(.47-px*2.,.5,max(q.x,q.y)); return c*(.95+.07*texture2D(uNoise,uv*.2).g)*(1.-l*.35*smoothstep(.12,.02,px)); }
  if(m<7.5){ float a=texture2D(uNoise,uv*.17).r,b=texture2D(uNoise,uv*.9).b; c*=.8+.26*a+.07*b; return c*(1.-.35*smoothstep(.9,0.,p.y)*vert*texture2D(uNoise,uv*.4).g); }
  if(m<8.5) return c*(.86+.2*texture2D(uNoise,uv*1.7).b);
  if(m<9.5) return c*(.86+.2*texture2D(uNoise,vec2(uv.x*1.3,uv.y*.2)).g);
  if(m<10.5) return c*(.66+.6*texture2D(uNoise,vec2(p.x+p.z,p.y*.3)).g);
  if(m<11.5) return c;
  if(m<12.5){ // สนิม: ฉายลายจากสามแกนแล้วผสมตามทิศผิว ลายจึงไม่บิดบนผิวโค้ง
    vec3 w=n*n; vec4 a=texture2D(uNoise,p.zy*.45)*w.x+texture2D(uNoise,p.xz*.45+.31)*w.y+texture2D(uNoise,p.xy*.45+.63)*w.z, b=texture2D(uNoise,p.zy*1.7)*w.x+texture2D(uNoise,p.xz*1.7+.31)*w.y+texture2D(uNoise,p.xy*1.7+.63)*w.z;
    float r=a.r*.6+b.g*.45+.16*smoothstep(.7,.2,p.y); c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.05,1.,.92),.35); return mix(c*(.74+.3*b.r),vec3(.135,.062,.035)*(.45+.9*b.b),smoothstep(.44,.64,r)*.94);
  }
  if(m<13.5) return c;
  if(m<14.5){ // ไม้กระดานแผ่น
    float k=uv.y/.19, id=floor(k), f=abs(fract(k)-.5), g=texture2D(uNoise,vec2(uv.x*.22+id*.37,uv.y*2.4)).g;
    c*=(.74+.4*g)*(.88+.2*fract(sin(id*12.9)*43.7)); return c*(1.-.5*smoothstep(.42,.49,f)*smoothstep(.12,.02,px));
  }
  if(m<15.5){ vec2 q=uv*5.; q=vec2(q.x+q.y,q.x-q.y); q=abs(fract(q)-.5); float e=max(q.x,q.y); float f=smoothstep(.02,.09,px*5.); if(mix(e,.5*step(.72,ign(gl_FragCoord.xy)),f)<.42) discard; return c; }
  if(m>16.5){ vec2 q=p.xz+p.y*.6; return c*(.42+.55*texture2D(uNoise,q*.37).r+.5*texture2D(uNoise,q*1.45).g); }
  { vec2 q=vec2(uv.x/.4,uv.y/.2); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q); q=abs(fract(q)-.5); float l=max(smoothstep(.46,.49,q.x),smoothstep(.42,.48,q.y)); c*=.84+.26*fract(sin(dot(id,vec2(12.9,78.2)))*43.7); c*=.82+.3*texture2D(uNoise,uv*.15).r; return mix(c,c*.6,l*smoothstep(.14,.03,px)); }
}
`;

/** สีรถและกระจก: สะท้อนฟ้าแบบเฟรเนล และแสงแดดวาบบนผิวโค้ง */
const GLOSS = /* glsl */`
{ bool gl = vAux.x > 10.5 && vAux.x < 11.5; if (gl || vAux.z > 3.5 && vAux.x < 17.) {
  vec3 V = normalize(cameraPosition - vW), N = normalize(vWN), H = reflect(-V, N); float f = (gl ? .07 : .035) + (gl ? .8 : .45) * pow(1. - max(dot(N, V), 0.), 4.5);
  f *= mix(.22, 1.7, smoothstep(-.06, .5, H.y)) * (1. - .75 * ind);
  #ifndef LITE
  f *= .45 + 1.1 * texture2D(uNoise, H.xz * .23 + vW.xz * .006).r;
  #endif
  outgoingLight += uSky * f;
  #if NUM_DIR_LIGHTS > 0
  outgoingLight += directionalLights[0].color * pow(max(dot(normal, normalize(directionalLights[0].direction + normalize(vViewPosition))), 0.), gl ? 300. : 130.) * smoothstep(0., .03, dot(reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(.02)), vec3(.33))) * (gl ? .5 : .22);
  #endif
} }
`;

const GROUND = /* glsl */`
bool nat(float f){ return f<3.5||(f>9.5&&f<10.5)||(f>11.5&&f<13.5)||f>14.5; }
vec3 ground(vec2 p, float ft, out float gloss){
  gloss=0.;
  vec4 n1=texture2D(uNoise,p*.035), n2=texture2D(uNoise,p*.17), n3=texture2D(uNoise,p*.8);
  if(nat(ft)){
    float amp=ft>1.5&&ft<3.5?.5:1.35;
    vec2 wv=(texture2D(uNoise,p*.09).rg-.5)*amp+(texture2D(uNoise,p*.41+.3).rg-.5)*.45;
    float f2=floor(texture2D(uFloor,(p+wv)/${MAP}.).r*255.+.5);
    if(nat(f2)) ft=f2;
  }
  float px=max(fwidth(p.x),fwidth(p.y));
  if(ft<.5){ // หญ้า
    vec3 c=mix(vec3(.07,.105,.032),vec3(.135,.165,.055),n1.r); c=mix(c,vec3(.22,.2,.08),smoothstep(.55,.8,n1.g)*.65);
    c*=.62+.75*n2.g; return c*(.8+.4*n3.b);
  }
  if(ft<1.5){ vec3 c=mix(vec3(.2,.125,.065),vec3(.31,.215,.12),n2.r); c*=.75+.45*n3.g; return mix(c,vec3(.34,.3,.24),step(.86,n3.b)*.5); }
  if(ft<2.5){ // ยางมะตอย
    vec3 c=vec3(.062,.064,.07)*(.75+.55*n1.r)*(.8+.42*n3.b); c=mix(c,vec3(.035),smoothstep(.62,.8,n2.r)*.5);
    float cr=smoothstep(.035,.0,abs(texture2D(uNoise,p*.06+.17).a-.5))*smoothstep(.45,.7,n1.g); return mix(c,vec3(.018),cr*.8*smoothstep(.12,.03,px));
  }
  if(ft>11.5){
    if(ft<12.5){ // ทราย: ริ้วลมบาง ๆ กับเศษเปลือกหอย
      float w=texture2D(uNoise,vec2(p.x*.09+n1.r*.3,p.y*.55)).g; vec3 c=mix(vec3(.4,.32,.2),vec3(.56,.47,.32),n1.r*.6+n2.r*.4); c*=.84+.16*w+.14*n3.g; c=mix(c,vec3(.66,.6,.5),step(.9,n3.b)*.35);
      if(p.y>640.) return beach(p,c,n1,n3,gloss);
      return mix(c,vec3(.22,.165,.1),smoothstep(-.08,-.5,vL.y)*.85);
    }
    if(ft<13.5){ // เลนชายฝั่ง: เงาเป็นแอ่ง ๆ
      vec3 c=mix(vec3(.095,.078,.058),vec3(.19,.155,.115),n2.r); c*=.75+.45*n3.g; float pud=smoothstep(.55,.72,n1.g*.6+n2.g*.4); gloss=.35+.6*pud; return mix(c,vec3(.06,.055,.045),pud*.6);
    }
    if(ft<14.5){ // นาเกลือ: ผลึกขาวแตกเป็นแผ่น
      float v=smoothstep(.05,.0,abs(texture2D(uNoise,p*.22).a-.5)); vec3 c=mix(vec3(.6,.6,.58),vec3(.78,.78,.76),n2.r); c*=.86+.16*n3.g; gloss=.55; return mix(c,vec3(.42,.4,.36),v*.45+smoothstep(.6,.85,n1.g)*.35);
    }
    // หินเปิดหน้า: ชั้นหินกับรอยแตก
    float st=texture2D(uNoise,vec2(p.x*.05+n2.r*.2,p.y*.33)).g, ck=smoothstep(.04,.0,abs(texture2D(uNoise,p*.11+.4).a-.5)); vec3 c=mix(vec3(.27,.26,.235),vec3(.42,.405,.37),n1.r*.5+st*.5); c*=.76+.36*n3.g; return mix(c,vec3(.12,.115,.1),ck*.6*smoothstep(.14,.03,px));
  }
  if(ft<3.5||ft>10.5){ vec3 c=(ft>10.5?vec3(.3,.29,.265):vec3(.31,.295,.265))*(.72+.4*n1.r+.15*n2.g); vec2 q=abs(fract(p/2.)-.5); float l=smoothstep(.485,.498,max(q.x,q.y)); c*=1.-l*.45*smoothstep(.09,.02,px); return mix(c,c*vec3(.55,.52,.46),smoothstep(.55,.8,n2.r)*.55)*(.92+.14*n3.b); }
  if(ft<4.5){ // ทางเท้าอิฐตัวหนอน
    vec2 q=p/.4; vec2 id=floor(q); float ch=mod(id.x+id.y,2.); vec2 f=abs(fract(q)-.5); float l=smoothstep(.43,.49,max(f.x,f.y));
    vec3 c=mix(vec3(.34,.31,.27),mix(vec3(.36,.2,.13),vec3(.38,.31,.16),step(.5,fract(id.x*.25+.1))),ch*.75); c*=.7+.42*n1.r+.12*fract(sin(dot(id,vec2(12.9,78.2)))*43.7); return mix(c,c*.55,l*smoothstep(.14,.03,px))*(.85+.25*n2.g);
  }
  if(ft<5.5){ vec2 q=abs(fract(p/.5)-.5); vec2 id=floor(p/.5); float l=smoothstep(.475,.495,max(q.x,q.y)); vec3 c=mix(vec3(.5,.49,.44),vec3(.43,.44,.41),fract(sin(dot(id,vec2(12.9,78.2)))*43.7)); c*=.8+.28*n2.r; gloss=.3; return mix(c,c*.55,l*smoothstep(.1,.02,px)); }
  if(ft<6.5){ float k=p.y/.17, id=floor(k); float sh=fract(sin(id*12.9)*43.7); float e=abs(fract(p.x/2.2+sh)-.5); float f=abs(fract(k)-.5); vec3 c=mix(vec3(.23,.115,.055),vec3(.34,.19,.095),fract(sin((id+floor(p.x/2.2+sh)*7.)*78.2)*43.7)); c*=.7+.5*texture2D(uNoise,vec2(p.x*.25,p.y*1.8+id*.13)).g; float l=max(smoothstep(.43,.49,f),smoothstep(.492,.499,e)); gloss=.22; return mix(c,c*.45,l*smoothstep(.1,.02,px)); }
  if(ft<7.5){ // คลอง
    if(p.y>640.){ vec4 sq=seaAt(p); float k=max(sq.g,step(.5,sq.b)); if(k>.01){ gloss=1.; vec3 sc=seaCol(p,sq,n1,n2,n3); return k>.99?sc:mix(inlet(p),sc,k); } }
    vec2 t=vec2(uTime*.02,uTime*.035); float a=texture2D(uNoise,p*.07+t).r+texture2D(uNoise,p*.19-t*1.4).g*.6; float s=pow(clamp(a*.72,0.,1.),5.);
    gloss=1.; return mix(vec3(.028,.05,.035),vec3(.07,.1,.07),a*.6)+uSky*(.1+.5*s);
  }
  if(ft<8.5){ float a=texture2D(uNoise,p*.12+uTime*.004).r; gloss=.8; return mix(vec3(.11,.1,.05),vec3(.07,.1,.06),a)+uSky*(.06+.16*smoothstep(.45,.75,a)); }
  if(ft<9.5){ vec2 q=abs(fract(p/1.)-.5); float l=smoothstep(.486,.498,max(q.x,q.y)); float v=smoothstep(.06,.0,abs(texture2D(uNoise,p*.13).a-.5)); vec3 c=mix(vec3(.52,.5,.45),vec3(.36,.34,.31),v*.5)*(.88+.2*n1.r); gloss=.45; return mix(c,c*.6,l*smoothstep(.1,.02,px)); }
  { vec3 c=mix(vec3(.2,.185,.16),vec3(.32,.3,.265),n3.b); return c*(.72+.4*n2.r); }
}
`;

export interface UberOpts { ground?: boolean; char?: boolean; map?: THREE.Texture; transparent?: boolean; keep?: number }

/** ใส่ระบบแสง/การมองเห็น/ลวดลายลงในวัสดุ Lambert ของ three.js */
export function uber(o: UberOpts = {}): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: !!o.transparent, map: o.map ?? null });
  if (o.transparent) m.depthWrite = false;
  m.customProgramCacheKey = () => `uber${o.ground ? 'g' : ''}${o.map ? 'm' : ''}${o.transparent ? 't' : ''}${o.keep ?? 0}`;
  if (LITE.on) (m as { defines?: Record<string, string> }).defines = { LITE: '' };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 col; attribute vec4 aux; uniform float uTime, uWind; varying vec3 vW; varying vec3 vWN; varying vec3 vL; varying vec3 vLN; varying vec4 vAux; varying vec3 vCol; varying vec2 vLf;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;
vL = position; vLN = objectNormal; vAux = aux; vCol = col.rgb * col.rgb; ${LEAF_UV} if (aux.x > 17.5) vAux.z = 0.;
{ float sw = aux.y / 255.; if (sw > 0.) { vec3 wp = (modelMatrix * vec4(position, 1.)).xyz; float t = uTime * 1.3 + wp.x * .35 + wp.z * .28;
  transformed.x += (sin(t) + .4 * sin(t * 2.7 + wp.y)) * sw * .16 * uWind; transformed.z += (cos(t * .83) + .4 * sin(t * 3.1)) * sw * .12 * uWind; } }`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
{ vec4 wq = vec4(transformed, 1.); vec3 wn = objectNormal;
#ifdef USE_INSTANCING
wq = instanceMatrix * wq; wn = mat3(instanceMatrix) * wn;
#endif
vW = (modelMatrix * wq).xyz; vWN = normalize(mat3(modelMatrix) * wn); }`);
    let f = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_COMMON + (o.ground ? SEA_GLSL + GROUND : SURF))
      .replace('#include <clipping_planes_fragment>', 'cutDiscard(vW, vAux.w);');
    if (o.ground) {
      f = f.replace('#include <color_fragment>', `float gloss; float ft = floor(vAux.x + .5);
vec3 gc = vAux.z > .5 ? vCol * (.7 + .5 * texture2D(uNoise, vec2(vL.x + vL.z, vL.y) * .4).g) : ground(vL.xz, ft, gloss);
vec4 aoT = texture2D(uAO, vW.xz / ${AO_W}.); if (any(lessThan(vW.xz, vec2(0.))) || any(greaterThan(vW.xz, vec2(${MAP}.)))) aoT = vec4(1., 0., 0., 1.); float ind = aoT.g;
gc *= mix(1., .62, uWet * (1. - ind)); diffuseColor.rgb = gc;`)
        .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= aoT.r * mix(1., .8, ind); reflectedLight.directDiffuse *= mix(1., aoT.r, .5);`)
        .replace('#include <opaque_fragment>', `{ float wet = max(gloss * .5, uWet * (1. - ind) * .8 * smoothstep(.35, .7, texture2D(uNoise, vL.xz * .08).r)); outgoingLight += uSky * wet * .16 * (1. - ind * .6); }
outgoingLight = worldLight(outgoingLight, diffuseColor.rgb, vWN, 0.); #include <opaque_fragment>`.replace('; #include', ';\n#include'));
    } else {
      f = f.replace('#include <color_fragment>', `${o.map ? '' : 'diffuseColor.rgb = surf(vAux.x, vCol, vL, normalize(vLN));'}
#ifdef USE_INSTANCING_COLOR
diffuseColor.rgb *= vColor;
#endif
float ind = texture2D(uAO, (vW.xz + vWN.xz * .25) / ${AO_W}.).g; if (vW.y > 2.72) ind = 0.;
diffuseColor.rgb *= mix(1., .72, uWet * (1. - ind) * step(.3, vWN.y));
{ float g = vAux.z; float k = g < .5 || g > 3.5 ? 0. : g < 1.5 ? 1. : g < 2.5 ? uNight * uPower : uPower; totalEmissiveRadiance += diffuseColor.rgb * k * (g > 2.5 ? .9 : 2.4); }`)
        .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= mix(1., .82, ind);${o.transparent ? '' : ' if (vAux.x > 4.5 && vAux.x < 5.5 || vAux.x > 17.5) reflectedLight.directDiffuse += diffuseColor.rgb * .035;'}`)
        .replace('#include <opaque_fragment>', `${o.map ? '' : GLOSS}outgoingLight = worldLight(outgoingLight, diffuseColor.rgb, normalize(vWN), ${(o.keep ?? 0).toFixed(2)});\n#include <opaque_fragment>`);
    }
    sh.fragmentShader = f;
  };
  return m;
}

/** วัสดุเงาที่โยกตามลมเหมือนตัวจริง */
export function swayDepth(): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux; uniform float uTime, uWind; varying vec2 vLf;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; ${LEAF_UV}
{ float sw = aux.y / 255.; if (sw > 0.) { vec3 wp = (modelMatrix * vec4(position, 1.)).xyz; float t = uTime * 1.3 + wp.x * .35 + wp.z * .28;
  transformed.x += (sin(t) + .4 * sin(t * 2.7 + wp.y)) * sw * .16 * uWind; transformed.z += (cos(t * .83) + .4 * sin(t * 3.1)) * sw * .12 * uWind; } }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLeaf; varying vec2 vLf;').replace('#include <clipping_planes_fragment>', 'if (vLf.x > .001 && texture2D(uLeaf, vLf).a < .42) discard;');
  };
  return m;
}
/** ช่อใบ 8 แบบในแผ่นเดียว วาดครั้งเดียวตอนเริ่ม: สีเทาไล่ระดับ ย้อมด้วยสีของต้นไม้
 *  0 มะม่วง 1 ใบทั่วไป 2 ไผ่ 3 จามจุรี 4 ใบกล้วย 5 ทางมะพร้าว 6 กอหญ้า 7 กอข้าว */
let leafT: THREE.Texture | null = null;
export function leafTexture(): THREE.Texture {
  if (leafT) return leafT; const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const g = c.getContext('2d', { willReadFrequently: true })!; let seed = 77; const R = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const q = (v: number, y = 1): string => { const n = Math.max(0, Math.min(255, Math.round(v * 255))); return `rgb(${Math.round(n * .9 * y)},${n},${Math.round(n * .8 / y)})`; };
  /** ใบเดียว โคนเข้ม ปลายสว่าง ครึ่งใบล่างอยู่ในเงา */
  const leaf = (x: number, y: number, a: number, l: number, w: number, k: number): void => {
    const t = .94 + R() * .16; g.save(); g.translate(x, y); g.rotate(a); const gr = g.createLinearGradient(0, 0, l, 0); gr.addColorStop(0, q(k * .66, t)); gr.addColorStop(.5, q(k, t)); gr.addColorStop(1, q(k * 1.12, t)); const bend = (R() - .5) * w * 1.6;
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .22, -w + bend, l * .7, -w * .85 + bend, l, bend); g.bezierCurveTo(l * .7, w * .85 + bend, l * .22, w + bend, 0, 0); g.fill(); g.fillStyle = q(k * .8, t); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .22, w + bend, l * .7, w * .85 + bend, l, bend); g.quadraticCurveTo(l * .5, bend * 1.1, 0, 0); g.fill();
    if (w > 4) { g.strokeStyle = q(k * 1.26, t); g.lineWidth = .9; g.beginPath(); g.moveTo(l * .06, 0); g.quadraticCurveTo(l * .5, bend * 1.1, l * .92, bend); g.stroke(); } g.restore();
  };
  /** กิ่งย่อยหนึ่งกิ่งพร้อมใบ: how 0 ใบออกเป็นกระจุกปลายกิ่ง (มะม่วง ไผ่) 1 ใบเรียงสลับตลอดกิ่ง 2 ใบย่อยเป็นคู่ (จามจุรี) */
  const sprig = (x: number, y: number, a: number, len: number, n: number, L: number, W: number, how: number, k: number): void => {
    const droop = (Math.cos(a) > 0 ? 1 : -1) * (.25 + R() * .4), px = (t: number): [number, number, number] => { const b = a + droop * t * t; return [x + Math.cos(a + droop * t * .5) * len * t, y + Math.sin(a + droop * t * .5) * len * t, b]; }; g.strokeStyle = `rgb(${Math.round(120 * k + 20)},${Math.round(104 * k + 16)},${Math.round(70 * k + 10)})`; g.lineWidth = how === 2 ? 1.5 : 2.2; g.beginPath(); g.moveTo(x, y); for (let i = 1; i <= 6; i++) { const [u, v] = px(i / 6); g.lineTo(u, v); } g.stroke();
    for (let i = 0; i < n; i++) { const f = (i + R() * .5) / n, t = how === 0 ? .62 + .38 * f : .12 + .88 * f, [u, v, b] = px(t), side = i % 2 ? 1 : -1, sp = how === 0 ? 1.45 - f * 1.15 : how === 1 ? 1.05 - f * .55 : 1.25; if (how === 2) for (const e of [1, -1]) leaf(u, v, b + e * (sp + (R() - .5) * .25), L * (1 - Math.abs(f - .5) * .7), W * (.8 + R() * .4), k * (.86 + R() * .28)); else leaf(u, v, b + side * sp + (R() - .5) * .35, L * (.75 + R() * .45), W * (.8 + R() * .45), k * (.84 + R() * .32)); }
  };
  for (let v = 0; v < 4; v++) {
    g.save(); g.beginPath(); g.rect(v * S + 3, 3, S - 6, S - 6); g.clip(); g.translate(v * S + S / 2, S - 26); const [n, len, m, L, W, how] = [[13, 168, 11, 46, 7, 0], [14, 188, 14, 32, 8.2, 1], [14, 172, 7, 62, 6, 0], [16, 196, 19, 15, 4.6, 2]][v];
    // สามชั้นจากหลังมาหน้า ชั้นหลังมืดกว่า
    for (let p = 0; p < 3; p++) for (let i = 0; i < n; i++) { if (i % 3 !== p) continue; const f = (i + .5) / n * 2 - 1, up = R(); sprig(f * 26 + (R() - .5) * 20, 10 - up * 60 * (1 - Math.abs(f) * .7), -Math.PI / 2 + f * 1.2 + (R() - .5) * .26, len * (.5 + R() * .5) * (1 - Math.abs(f) * .42), m, L, W, how, [.44, .6, .76][p]); } g.restore();
  }
  const cell = (v: number, f: () => void): void => { g.save(); g.beginPath(); g.rect((v % 4) * S + 3, (v >> 2) * S + 3, S - 6, S - 6); g.clip(); g.translate((v % 4) * S + S / 2, (v >> 2) * S + S - 4); f(); g.restore(); };
  const poly = (f: string | CanvasGradient, ...p: number[]): void => { g.fillStyle = f; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
  // ใบกล้วย: ริ้วตามเส้นใบ ฉีกเป็นแฉก ขอบแห้งเป็นหย่อม
  cell(4, () => {
    const L = S - 12, H = S / 2 - 7, w = (t: number): number => H * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t) * .9 + .1))) ** .55, N = 58;
    for (const e of [-1, 1]) { let tilt = 0, gap = 0; for (let i = 0; i < N; i++) { const t = i / N, u = (i + 1.25) / N; if (R() < .15) { tilt = (R() - .3) * .075; gap = 2.5 + R() * 5; } else gap = 0; const k = .6 + R() * .13 + (e > 0 ? .1 : 0) + (i % 4 ? 0 : .07), a = e * w(t + .07), b = e * w(u + .07), dry = R() < .12, gr = g.createLinearGradient(0, 0, a || e, 0); gr.addColorStop(0, q(k * .8)); gr.addColorStop(.3, q(k)); gr.addColorStop(.86, q(k * 1.1)); gr.addColorStop(1, dry ? `rgb(${Math.round(k * 270)},${Math.round(k * 190)},${Math.round(k * 110)})` : q(k * 1.02)); poly(gr, 0, -t * L, a, -(t + .07 + tilt) * L, b, -(u + .07 + tilt) * L + gap, 0, -u * L); } }
    poly(`rgb(236,240,176)`, -3.4, 0, 3.4, 0, .8, -L * .97, -.8, -L * .97); poly(`rgb(170,180,110)`, 1.2, 0, 3.4, 0, .8, -L * .97, .2, -L * .97);
  });
  // ทางมะพร้าว: ใบย่อยเรียวยาวสองข้างก้าน
  cell(5, () => { const L = S - 14; for (let p = 0; p < 2; p++) for (let i = 0; i < 40; i++) { const t = .05 + .94 * (i + p * .5) / 40, l = S * .47 * Math.sin(Math.PI * Math.min(1, t * .78 + .2)) ** .7 * (.88 + R() * .2), a = 1.22 - t * .86; for (const e of [-1, 1]) leaf(0, -t * L, -Math.PI / 2 + e * (a + (R() - .5) * .16), l, 3.9, (p ? .76 : .52) * (.86 + R() * .28)); } poly('rgb(214,206,140)', -2.6, 0, 2.6, 0, .6, -L, -.6, -L); });
  /** ใบหญ้าหนึ่งใบ โค้งไปตามแรงเอน */
  const blade = (x: number, h: number, lean: number, w: number, k: number): void => { const tx = x + lean * h * .6, ty = -h * (1 - .16 * Math.abs(lean)), cx = x + lean * h * .1, cy = -h * .62, gr = g.createLinearGradient(0, 0, 0, ty); gr.addColorStop(0, q(k * .5)); gr.addColorStop(.55, q(k)); gr.addColorStop(1, q(k * 1.2, 1.1)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, 0); g.quadraticCurveTo(cx - w, cy, tx, ty); g.quadraticCurveTo(cx + w, cy, x + w, 0); g.fill(); };
  cell(6, () => { for (let p = 0; p < 3; p++) for (let i = 0; i < 19; i++) { const x = (R() - .5) * S * .42; blade(x, S * (.3 + R() * .56), (R() - .5) * 1.1 + x / S * 1.5, 2.3 + R() * 2.2, [.46, .64, .84][p] * (.85 + R() * .3)); } for (let i = 0; i < 4; i++) { const x = (R() - .5) * S * .3, h = S * (.72 + R() * .22), l = (R() - .5) * .35; g.strokeStyle = 'rgb(190,180,120)'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x, -h * .6, x + l * h, -h); g.stroke(); for (let j = 0; j < 13; j++) { const t = 1 - j * .018, s = j % 2 ? 1 : -1; leaf(x + l * h * t * t, -h * t, -Math.PI / 2 + s * .5, 9, 1.9, .95 + R() * .15); } } });
  cell(7, () => { for (let p = 0; p < 3; p++) for (let i = 0; i < 20; i++) { const x = (R() - .5) * S * .34; blade(x, S * (.42 + R() * .44), (R() - .5) * .8 + x / S * 1.1, 2 + R() * 1.6, [.46, .62, .8][p] * (.85 + R() * .3)); } for (let i = 0; i < 9; i++) { const x = (R() - .5) * S * .34, h = S * (.7 + R() * .2), s = i % 2 ? 1 : -1, r = S * (.09 + R() * .07); g.strokeStyle = 'rgb(214,196,120)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x, -h * 1.02, x + s * r, -h * .97); g.stroke(); for (let j = 0; j < 15; j++) { const t = j / 14; g.fillStyle = `rgb(${225 + Math.round(R() * 30)},${188 + Math.round(R() * 34)},${92 + Math.round(R() * 30)})`; g.beginPath(); g.ellipse(x + s * r * (.55 + t * 1.05) + (R() - .5) * 5, -h * (.985 - t * t * .24) + (R() - .5) * 4, 3.1, 1.9, s * .9, 0, 7); g.fill(); } } });
  // มิปแมปที่รักษาพื้นที่ใบ: มองไกลแล้วพุ่มไม่บางลง
  let W = S * 4, src = g.getImageData(0, 0, W, W / 2).data, cur = new Uint8Array(W * W * 2); for (let i = 0; i < cur.length; i += 4) { const a = src[i + 3] / 255; cur[i] = src[i] * a; cur[i + 1] = src[i + 1] * a; cur[i + 2] = src[i + 2] * a; cur[i + 3] = src[i + 3]; } const CUT = 107, over = (d: Uint8Array, w: number, v: number, k: number): number => { const s = w >> 2, x0 = (v % 4) * s, y0 = (v >> 2) * s; let n = 0; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (d[((y0 + y) * w + x0 + x) * 4 + 3] * k > CUT) n++; return n / (s * s); }, want = [0, 1, 2, 3, 4, 5, 6, 7].map(v => over(cur, W, v, 1)), mip: { data: Uint8Array; width: number; height: number }[] = [{ data: cur, width: W, height: W / 2 }];
  while (W > 1) {
    const w = W >> 1, h = Math.max(1, w >> 1), d = new Uint8Array(w * h * 4), dn = W > 2 ? W * 4 : 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let e = 0; e < 4; e++) { const o = (y * 2 * W + x * 2) * 4 + e; d[(y * w + x) * 4 + e] = (cur[o] + cur[o + 4] + cur[o + dn] + cur[o + dn + 4] + 2) >> 2; } cur = d; W = w; const out = new Uint8Array(d), s = w >> 2;
    if (s > 1) for (let v = 0; v < 8; v++) { let lo = 1, hi = 4; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (over(d, w, v, m) < want[v]) lo = m; else hi = m; } for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (((v >> 2) * s + y) * w + (v % 4) * s + x) * 4, a = d[i + 3], b = Math.min(255, a * hi), k = a ? b / a : 0; for (let e = 0; e < 3; e++) out[i + e] = Math.min(255, d[i + e] * k); out[i + 3] = b; } }
    mip.push({ data: out, width: w, height: h });
  }
  const t = new THREE.DataTexture(mip[0].data, S * 4, S * 2, THREE.RGBAFormat); t.mipmaps = mip as unknown as typeof t.mipmaps; t.generateMipmaps = false; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true; return leafT = t;
}

/** เท็กซ์เจอร์นอยซ์ต่อขอบได้ 4 ช่อง: หยาบ กลาง ละเอียด และเส้นแตก */
export function noiseTexture(): THREE.DataTexture {
  const S = 256, d = new Uint8Array(S * S * 4);
  let seed = 1234567;
  const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const layer = (cells: number): Float32Array => {
    const g = new Float32Array(cells * cells), out = new Float32Array(S * S);
    for (let i = 0; i < g.length; i++) g[i] = rnd();
    for (let y = 0; y < S; y++) {
      const fy = (y / S) * cells, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), ya = (y0 % cells) * cells, yb = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < S; x++) {
        const fx = (x / S) * cells, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), xa = x0 % cells, xb = (x0 + 1) % cells;
        out[y * S + x] = (g[ya + xa] * (1 - sx) + g[ya + xb] * sx) * (1 - sy) + (g[yb + xa] * (1 - sx) + g[yb + xb] * sx) * sy;
      }
    }
    return out;
  };
  const mixl = (cs: [number, number][]): Float32Array => {
    const o = new Float32Array(S * S); let w = 0;
    for (const [c, k] of cs) { const l = layer(c); w += k; for (let i = 0; i < o.length; i++) o[i] += l[i] * k; }
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < o.length; i++) { o[i] /= w; lo = Math.min(lo, o[i]); hi = Math.max(hi, o[i]); }
    for (let i = 0; i < o.length; i++) o[i] = (o[i] - lo) / (hi - lo);
    return o;
  };
  const a = mixl([[6, 1], [13, .55], [29, .3], [64, .15]]), b = mixl([[16, 1], [37, .7], [80, .5], [128, .35]]), c = mixl([[128, 1], [64, .3]]), e = mixl([[9, 1], [21, .5], [45, .25]]);
  for (let i = 0; i < S * S; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = e[i] * 255; }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
