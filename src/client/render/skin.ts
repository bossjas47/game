/** วัสดุของสิ่งมีชีวิต: ขยับกระดูกบน GPU + ผิวจาก Blender + ลายผ้า เลือด คราบดิน */
import * as THREE from 'three';
import { RANGE } from './models';
import { AO_W, LITE } from './mats';

/** ลำดับกระดูกของคน */
export const B = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, handL: 5, armR: 6, foreR: 7, handR: 8, thighL: 9, shinL: 10, footL: 11, thighR: 12, shinR: 13, footR: 14, jaw: 15 } as const;
/** ช่องสี: 0 ผิว 1 เสื้อ 2 กางเกง 3 ผม 4 รองเท้า 5 หมวก 6 อุปกรณ์ 7 กระเป๋า */
export const SLOT = { skin: 0, top: 1, bottom: 2, hair: 3, shoe: 4, hat: 5, gear: 6, bag: 7 } as const;

/** ผังข้อมูล 1 แถวต่อตัว: กระดูก x3 | สี 8 ช่อง | [เส้นหมวก, ขอบผ้าปิดหน้า, เลือด, สุ่ม] | [โปร่ง, แฟลช, ซอมบี้, คราบ] */
const skinGL = (bones: number): string => /* glsl */`
uniform highp sampler2D uBones; attribute vec4 bone; attribute float row;
const int PB=${bones * 3};
vec4 rowT(int x){ return texelFetch(uBones,ivec2(x,int(row+.5)),0); }
mat4 boneM(int b){ vec4 a=rowT(b*3),c=rowT(b*3+1),d=rowT(b*3+2); return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.); }
mat4 skinM(){ float w=bone.z/255.; mat4 A=boneM(int(bone.x+.5)); return w>.004?A*(1.-w)+boneM(int(bone.y+.5))*w:A; }
vec3 bindP(){ vec3 p=position*${RANGE.toFixed(1)}; if((int(bone.w+.5)&7)==3){ float h=rowT(PB+8).x; if(h>0.&&p.y>h){ float k=p.y-h; p.xz=vec2(0.,.047)+(p.xz-vec2(0.,.047))*max(.5,1.-k*2.6); p.y=h+k*.5; } } return p; }
`;

export interface SkinOpt { bones: number; beast?: boolean }
export function charMaterial(common: string, uniforms: Record<string, THREE.IUniform>, bones: THREE.IUniform, atlas: THREE.IUniform, o: SkinOpt): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff }); mat.customProgramCacheKey = () => 'skin' + o.bones + (o.beast ? 'b' : 'h'); (mat as { defines?: Record<string, string> }).defines = { ...(o.beast ? { BEAST: '' } : {}), ...(LITE.on ? { LITE: '' } : {}) };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms, { uBones: bones, uAtlas: atlas });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vWN; varying vec3 vL; varying vec3 vLN; varying vec4 vAux; varying vec3 vCol; varying vec4 vF; varying vec4 vG; varying vec3 vT;${skinGL(o.bones)}`)
      .replace('#include <beginnormal_vertex>', 'mat4 SM=skinM(); vec3 objectNormal=mat3(SM)*normal;')
      .replace('#include <begin_vertex>', `vec3 bp=bindP(); vec3 transformed=(SM*vec4(bp,1.)).xyz; vL=bp; vLN=normal; vAux=vec4(0.); int bw=int(bone.w+.5), slot=bw&7; float layer=float(bw>>3); vec4 f0=rowT(PB+8); vF=rowT(PB+9);
#ifdef BEAST
vCol=rowT(PB).rgb; layer=rowT(PB).a; vG=vec4(0.,0.,f0.z,f0.w);
#else
vec4 pc=rowT(PB+slot); vCol=pc.rgb; vAux.x=pc.a; vG=vec4(0.,float(slot),f0.z,f0.w); if(slot==0&&layer<7.5&&vF.z>.5) layer+=1.;
if(slot==0&&f0.y>0.){ vG.x=f0.y; vAux.yzw=rowT(PB+6).rgb; if(bp.y<f0.y&&bp.y>1.4&&abs(bp.x)<.115) transformed+=objectNormal*.009; }
#endif
vT=vec3(uv,layer);`)
      .replace('#include <project_vertex>', `#include <project_vertex>
#ifndef BEAST
{ float bi=slot==0?-.006:slot==3?.006:slot==4?(bp.y>.066?-.03:0.):slot==6?.02:slot>4?.014:0.; vec4 qb=projectionMatrix*(mvPosition+vec4(0.,0.,bi,0.)); gl_Position.z=qb.z/qb.w*gl_Position.w; }
#endif`)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW=transformed; vWN=normalize(objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + common + `varying vec4 vF; varying vec4 vG; varying vec3 vT; uniform mediump sampler2DArray uAtlas;
vec3 charCol(){ vec4 t=texture(uAtlas,vec3(vT.xy,floor(vT.z+.5))); vec3 p=vL; float sd=vG.w;
#ifdef BEAST
  vec3 c=t.rgb;
#else
  float pi=floor(vG.y+.5), pat=floor(vAux.x+.5); vec3 k=vCol;
  if(pat>.5&&pi>.5&&pi<2.5){ bool sl=abs(p.x)>.2&&p.y>.95; vec2 q=sl?vec2(p.z*9.,(abs(p.x)-p.y)*9.):vec2(atan(p.x,p.z)*2.2,p.y*9.);
    if(pat<1.5){ float a=step(.5,fract(q.x*1.1)),b=step(.5,fract(q.y*1.1)); k*=.55+.3*a+.3*b; }
    else if(pat<2.5) k=mix(k,vec3(.8,.78,.7),step(.6,fract(q.y*1.5))*.75);
    else if(pat<3.5){ q*=2.; q.x+=.5*mod(floor(q.y),2.); float d=length(fract(q)-.5); k=mix(k,vec3(.85,.75,.3),1.-smoothstep(.15,.26,d)); }
    else if(pat<4.5&&p.z>0.&&p.y>1.12&&p.y<1.26&&abs(p.x)<.09) k=mix(k,vec3(.85),.8); }
  vec3 c=t.rgb*mix(vec3(1.),k*1.14,t.a);
  if(vG.x>.5&&p.y>1.39&&abs(p.x)<.13){ float e=vG.x-p.y-.012*sin(atan(p.x,p.z)*3.+1.5)-.05*smoothstep(.06,-.05,p.z); if(e>0.){ vec2 q=vec2(atan(p.x,p.z)*3.4,p.y*15.); float w=.5+.22*step(.5,fract(q.x))+.22*step(.5,fract(q.y)); c=vAux.yzw*w*(.8+.2*sin(p.y*95.+abs(p.x)*60.))*(e<.008?.6:1.); } }
#endif
  float bl=vG.z, dirt=vF.w;
  if(bl+dirt>.01){ vec4 n=texture2D(uNoise,vec2(p.x+p.z*.7,p.y)*1.1+sd);
    c=mix(c,vec3(.13,.09,.055),dirt*smoothstep(.42,.72,n.r+.25*(1.-smoothstep(0.,.7,p.y)))*.7);
    if(bl>.01){ float m=texture2D(uNoise,vec2(atan(p.x,p.z)*.35,p.y)*2.3+sd*1.7).g*.7+n.r*.5+.14*(1.-smoothstep(0.,.3,abs(p.y-1.2)))*step(0.,p.z); c=mix(c,vec3(.115,.01,.008)*(.5+.9*n.b),smoothstep(1.12-bl*.6,1.2-bl*.53,m)*.92); } }
  return c; }`)
      .replace('#include <clipping_planes_fragment>', 'if(vF.x<.99&&vF.x<=ign(gl_FragCoord.xy)+.001) discard;')
      .replace('#include <color_fragment>', `diffuseColor.rgb=charCol(); float ind=texture2D(uAO,vW.xz/${AO_W}.).g;`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(1.,.82,ind)*mix(.7,1.,smoothstep(0.,.5,vL.y));')
      .replace('#include <opaque_fragment>', `outgoingLight=worldLight(outgoingLight,diffuseColor.rgb,normalize(vWN),1.);
{ vec3 V=normalize(cameraPosition-vW); float rim=pow(1.-max(dot(V,normalize(vWN)),0.),2.5);
#ifdef LITE
outgoingLight+=(diffuseColor.rgb*.7+.03)*rim*.2*uSky;
#else
outgoingLight+=(diffuseColor.rgb*.7+.03)*rim*(.16*uSky+litAt(vW.xz-V.xz*.4,vec3(0.,1.,0.))*.55);
#endif
outgoingLight+=(diffuseColor.rgb*.55*(uSky+.25)+vec3(.11,.022,.014))*vF.y;
#ifndef BEAST
if(vF.z>1.5) outgoingLight+=diffuseColor.rgb*(vF.z-1.)*(1.-texture(uAtlas,vec3(vT.xy,floor(vT.z+.5))).a);
#endif
}
#include <opaque_fragment>`);
  };
  return mat;
}
export function charDepth(bones: THREE.IUniform, o: SkinOpt): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial(); m.customProgramCacheKey = () => 'skinD' + o.bones;
  m.onBeforeCompile = sh => { sh.uniforms.uBones = bones; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + skinGL(o.bones)).replace('#include <begin_vertex>', 'vec3 transformed=(skinM()*vec4(bindP(),1.)).xyz;').replace('#include <project_vertex>', `#include <project_vertex>\nif(rowT(PB+9).x<.5) gl_Position=vec4(2.,2.,2.,1.);`); };
  return m;
}
