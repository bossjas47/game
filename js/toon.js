// The drawn look: flat steps of light instead of smooth shading, and an ink line round every shape.
const TOON={on:1,sm:1};
{const px=(...a)=>{const t=new THREE.DataTexture(new Uint8Array(a),a.length,1,THREE.LuminanceFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
 // dark half, a narrow middle step, full light
 TOON.g=px(0,0,0,0,0,0,0,0,40,205,255,255,255,255,255,255);
 TOON.tx=new THREE.DataTexture(new Uint8Array(4),1,1,THREE.RGBAFormat);TOON.tx.needsUpdate=true;
 // the paint. gl per corner says what a surface is: 0 cloth, 1 hair, 2 gold and steel, 3 skin
 const Z3=new THREE.Vector3();
 TOON.sway='#ifdef HEAD\n{vec3 hq=transformed-vec3(-.02,.04,0.);float hl=length(hq);float hw=(abs(gl-1.)<.3)?smoothstep(.115,.36,hl):0.;hw*=hw;transformed+=(uSw+vec3(.012*sin(uTm*2.3+position.y*17.),0.,.016*sin(uTm*1.9+position.y*13.+position.x*9.)))*hw;}\n#endif\n';
 TOON.patch=function(s){const U=this.userData;if(this.defines&&this.defines.HEAD!==undefined){s.uniforms.uSw=U.sw||(U.sw={value:new THREE.Vector3()});s.uniforms.uTm=TOON.tm}
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float gl;varying float vGl;varying vec3 vOp;\n#ifdef HEAD\nuniform vec3 uSw;uniform float uTm;\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\nvGl=gl;vOp=position;\n'+TOON.sway);
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vGl;varying vec3 vOp;').replace('#include <map_fragment>','#ifdef USE_MAP\n vec4 dcl=texture2D(map,vUv);dcl.rgb=dcl.rgb*dcl.rgb*(dcl.rgb*.3+.7);\n#endif')
   .replace('#include <color_fragment>','#ifdef USE_COLOR\n diffuseColor.rgb*=vColor;\n#endif\n#ifdef HEAD\n if(abs(vGl-1.)<.3){float hl=length(vOp-vec3(-.02,.04,0.));diffuseColor.rgb*=mix(.62,1.12,smoothstep(.10,.30,hl));}\n#endif\n#ifdef USE_MAP\n diffuseColor.rgb=mix(diffuseColor.rgb,dcl.rgb,dcl.a);\n#endif')
   // shadows end in a line, not a blur
   .replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= all\( bvec2\( directLight\.visible, receiveShadow \) \) \? (getShadow\([^;]*\)) : 1\.0;/g,'directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? smoothstep(.35,.6,$1) : 1.0;'))
   .replace('#include <output_fragment>','').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`{
 vec3 D=max(diffuseColor.rgb,vec3(.0015)),V=normalize(vViewPosition),N=normal,L=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/D;float face=0.;
#if NUM_DIR_LIGHTS>0
 vec3 K=directionalLights[0].direction,Kc=directionalLights[0].color,amb=irradiance*RECIPROCAL_PI,sky=ambientLightColor;
#if NUM_HEMI_LIGHTS>0
 sky+=hemisphereLights[0].skyColor*.9;
#endif
#ifdef USE_MAP
 if(vUv.x+vUv.y>.002){face=1.;L=amb+Kc*(.40+.60*smoothstep(-.02,.02,dot(N,K)+.24));}
#endif
 float top=max(max(sky.r+Kc.r,sky.g+Kc.g),max(sky.b+Kc.b,.2));
#else
 vec3 K=vec3(0.,1.,0.);float top=1.;
#endif
 // full light shows the colour as it was picked; shade goes deeper and richer, never grey
 float m=max(L.r,max(L.g,L.b)),q=clamp(m/top,0.,1.15);vec3 hue=mix(vec3(1.),L/max(m,.001),.30);float lit=smoothstep(.60,.72,q);float pk=max(D.r,max(D.g,D.b));vec3 rich=D*mix(vec3(1.),D/pk,.55);
 vec3 base=mix(rich*(q*.80+.14),D*min(q,1.04),lit)*hue*min(top,1.)*1.03;
 vec3 H=normalize(K+V);float s=dot(N,H);
#if defined(USE_COLOR)&&!defined(SCN)
 if(vGl>.6&&vGl<1.4){float w=.030*sin(vOp.x*95.+vOp.y*60.)+.022*sin(vOp.z*120.-vOp.y*45.);float b=smoothstep(0.,.012,s+w-.895);base+=b*(.3+.7*lit)*(D*.95+vec3(.055,.05,.075))*hue;b=smoothstep(0.,.012,s+w-.962);base+=b*lit*(D*.7+.10);}
 else if(vGl>1.4&&vGl<2.4){float r=N.y*.75+N.x*.35;base*=mix(.50,1.,smoothstep(-.42,-.38,r));base=mix(base,base*1.5+vec3(.13,.11,.05),smoothstep(.70,.72,s)*.75);base=mix(base,vec3(1.,.97,.86)*min(top,1.),smoothstep(.93,.94,s)*.9);base*=1.-.35*smoothstep(.02,.0,abs(r-.08)-.045);}
 else if(vGl<.6)base+=smoothstep(.90,.91,s)*lit*(D*.32+.012)*hue;
 else base=base*1.15+(1.-lit)*vec3(.035,.004,.0)*(1.-face)*step(.1,D.r);
#endif
 
#ifndef SCN
 float fr=1.-max(0.,dot(N,V));float rm=smoothstep(.62,.67,fr)*smoothstep(.05,.2,N.y*.5+abs(N.x)*.55)*(1.-face*.6);base+=rm*(D*.55+.04)*.5*hue*min(top,1.);
#endif
 outgoingLight=base+totalEmissiveRadiance;}
 gl_FragColor=vec4(outgoingLight,diffuseColor.a);`);
 };
 TOON.tm={value:0};
 // gold and steel by colour, skin by the list of skin tones
 const KD={},hs={};TOON.kind=function(c){if(typeof c!='string')return 0;let k=KD[c];if(k!==undefined)return k;if(typeof SKIN_TONES!='undefined'&&SKIN_TONES.has(c))return KD[c]=3;new THREE.Color(c).getHSL(hs);return KD[c]=(hs.h>.095&&hs.h<.16&&hs.s>.55&&hs.l>.38&&hs.l<.80)?2:0};
 THREE.ShaderChunk.gradientmap_pars_fragment='vec3 getGradientIrradiance(vec3 normal,vec3 lightDirection){float d=dot(normal,lightDirection);return vec3(.16*step(.0,d)+.64*smoothstep(.105,.135,d)+.20*smoothstep(.235,.265,d));}';
 {let q=THREE.ShaderChunk.shadowmap_pars_fragment;const a=q.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'),b=q.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',a);if(a>0&&b>a)THREE.ShaderChunk.shadowmap_pars_fragment=q.slice(0,a)+'#if defined( SHADOWMAP_TYPE_PCF )\nvec2 ts=vec2(1.0)/shadowMapSize;shadow=(texture2DCompare(shadowMap,shadowCoord.xy+ts*vec2(-.9,-.35),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+ts*vec2(.35,-.9),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+ts*vec2(.9,.35),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+ts*vec2(-.35,.9),shadowCoord.z))*.25;\n'+q.slice(b);else console.warn('shadow chunk')}
 const L=THREE.MeshToonMaterial;class Toon extends L{constructor(p={}){const q={...p};delete q.flatShading;delete q.shininess;delete q.specular;super(q);this.onBeforeCompile=TOON.patch}customProgramCacheKey(){return'toon9'}}
 THREE.MeshLambertMaterial=Toon;THREE.MeshPhongMaterial=Toon;
 // the ink line: the same shape a little larger, seen from inside
 TOON.ink=new THREE.ShaderMaterial({side:THREE.BackSide,fog:true,transparent:false,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{w:{value:.0026},c:{value:new THREE.Color(.012,.004,.014)},o:{value:1},uSw:{value:Z3},uTm:{value:0}}]),
  vertexShader:'attribute vec3 hn;attribute float gl;uniform float w;uniform vec3 uSw;uniform float uTm;\n#include <common>\n#include <fog_pars_vertex>\nvoid main(){vec3 transformed=position;\n'+TOON.sway+'\n#ifdef USE_INSTANCING\nvec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(transformed,1.);vec3 n=normalMatrix*(mat3(instanceMatrix)*hn);\n#else\nvec4 mvPosition=modelViewMatrix*vec4(transformed,1.);vec3 n=normalMatrix*hn;\n#endif\nfloat l=length(n);if(l>0.)n/=l;float d=clamp(-mvPosition.z,1.2,26.)*clamp(2.4/projectionMatrix[1][1],.35,1.25);mvPosition.xyz+=n*w*d;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader:'uniform vec3 c;uniform float o;\n#include <common>\n#include <fog_pars_fragment>\nvoid main(){if(o<.02)discard;gl_FragColor=vec4(c,o);\n#include <fog_fragment>\n}'});
 TOON.inkT=TOON.ink.clone();TOON.inkT.transparent=true;TOON.inkT.depthWrite=false;
 // anything built by hand from the same shapes gets its line too
 const Me=THREE.Mesh;class Mesh extends Me{constructor(g,m){super(g,m);if(g&&g.attributes&&g.attributes.hn&&m&&m.isMeshToonMaterial)TOON.line(this)}
  copy(o,r){super.copy(o,false);if(o.userData.lk)this.userData={...o.userData,lk:this.children.find(c=>c.userData.ink)};if(r!==false)for(const c of o.children)if(!c.userData.ink)this.add(c.clone());return this}}
 THREE.Mesh=Mesh;
 const am=THREE.BufferGeometry.prototype.applyMatrix4;THREE.BufferGeometry.prototype.applyMatrix4=function(m){am.call(this,m);const h=this.attributes.hn;if(h){const n=new THREE.Matrix3().getNormalMatrix(m);h.applyNormalMatrix(n);h.needsUpdate=true}return this};
 const pre=function(r,s,c,g,m){const M=this.parent.material,o=M.isMeshBasicMaterial||M.blending==THREE.AdditiveBlending?0:M.transparent?(M.opacity<.85?0:M.opacity):1;if(m.uniforms.o.value!==o){m.uniforms.o.value=o;m.uniformsNeedUpdate=true}};
 TOON.line=function(m){if(!TOON.on||TOON.no||!m.geometry.attributes.hn)return m;const M=m.material;if(!M||M.isMeshBasicMaterial||M.depthWrite===false)return m;if(m.userData.lk||m.isInstancedMesh)return m;let I=M.transparent?TOON.inkT:TOON.ink;if(M.defines&&M.defines.HEAD!==undefined){I=M.userData.ik;if(!I||!I.isMaterial){I=M.userData.ik=TOON.ink.clone();I.defines={HEAD:''};if(!(M.userData.sw&&M.userData.sw.value.isVector3))M.userData.sw={value:new THREE.Vector3()};I.uniforms.uSw=M.userData.sw;I.uniforms.uTm=TOON.tm}}const q=new Me(m.geometry,I);q.userData.ng=1;q.userData.ink=1;q.castShadow=q.receiveShadow=false;q.onBeforeRender=pre;q.frustumCulled=m.frustumCulled;q.raycast=()=>{};q.visible=!(typeof GFX!='undefined'&&(GFX.lo|0)>2);m.add(q);m.userData.lk=q;return m};
 // weak phones keep the line on the fighters and drop it from the scenery
 TOON.scn=function(g){const M=MAT.scn||(MAT.scn=(()=>{const m=MAT.body.clone();m.defines={...m.defines,SCN:''};return m})());g.traverse(o=>{if(o.isMesh&&o.material===MAT.body)o.material=M})};
 TOON.far=function(){try{if(!map||!map.g)return;const v=GFX.q>0&&!((GFX.lo|0)>1);map.g.traverse(o=>{if(o.userData.ink)o.visible=v});const w=!((GFX.lo|0)>2);for(const f of G.f||[])f.rig.root.traverse(o=>{if(o.userData.ink)o.visible=w})}catch(e){}};
 // the same line round a whole row of copies
 TOON.lineI=function(m){if(!TOON.on||!m.geometry.attributes.hn||m.userData.lk)return m;const q=new THREE.InstancedMesh(m.geometry,TOON.ink,m.count);q.instanceMatrix=m.instanceMatrix;q.userData.ng=1;q.userData.ink=1;q.frustumCulled=false;q.castShadow=q.receiveShadow=false;q.raycast=()=>{};m.add(q);m.userData.lk=q;return m};
 // one normal per place, so the line never tears at a hard edge
 TOON.hull=function(p,n){const N=p.length/3,H=new Map(),o=new Float32Array(N*3),id=new Int32Array(N);let k=0;for(let i=0;i<N;i++){const s=Math.round(p[i*3]*2e3)*73856093^Math.round(p[i*3+1]*2e3)*19349663^Math.round(p[i*3+2]*2e3)*83492791;let j=H.get(s);if(j===undefined){j=k++;H.set(s,j)}id[i]=j}
  const a=new Float32Array(k*3);for(let i=0;i<N;i++){const j=id[i]*3;a[j]+=n[i*3];a[j+1]+=n[i*3+1];a[j+2]+=n[i*3+2]}for(let i=0;i<N;i++){const j=id[i]*3,l=Math.hypot(a[j],a[j+1],a[j+2])||1;o[i*3]=a[j]/l;o[i*3+1]=a[j+1]/l;o[i*3+2]=a[j+2]/l}return o};
}
// The other look: solid facets, warm light from below and two fires behind, no ink. It is the default; settings can bring the drawn look back.
{let a=1;try{const c=JSON.parse(localStorage.bualf||'{}');if(c.art===0)a=0}catch(e){}TOON.lp=a;
 if(a){TOON.sm=0;TOON.on=0;
  THREE.ShaderChunk.gradientmap_pars_fragment='vec3 getGradientIrradiance(vec3 normal,vec3 lightDirection){return vec3(smoothstep(-.36,.92,dot(normal,lightDirection)));}';
  const P0=TOON.patch,LP=`
 float m=max(L.r,max(L.g,L.b)),q=clamp(m/top,0.,1.15);vec3 hue=mix(vec3(1.),L/max(m,.001),.34);float pk=max(D.r,max(D.g,D.b));vec3 rich=D*mix(vec3(1.),D/pk,.50);
 vec3 on=cross(dFdx(vOp),dFdy(vOp));on/=max(length(on),1e-9);float fv=1.+.055*sin(dot(on,vec3(9.3,14.1,7.7)));vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
#ifdef HEAD
 if(vSn2>.5)fv=1.;
#endif
 float lt=smoothstep(.20,.98,q);
#ifdef SCN
 vec3 base=mix(rich*vec3(.40,.28,.33),D*vec3(1.08,1.02,.96),lt)*hue*min(top,1.)*fv;
#else
 vec3 base=mix(rich*vec3(.30,.17,.20),D*vec3(1.26,1.14,1.0),lt*lt*(.4+.6*lt)+.10*lt)*mix(vec3(1.),hue,.7)*min(top,1.)*fv;
#endif
 base+=D*vec3(.95,.46,.22)*max(0.,.12-dot(N,up)*.7)*.30;
#ifndef SCN
 vec3 r1=(viewMatrix*vec4(-.84,.30,-.46,0.)).xyz,r2=(viewMatrix*vec4(.80,.42,-.50,0.)).xyz;vec3 rc=vec3(1.35,.70,.27);
#if NUM_DIR_LIGHTS>1
 rc=mix(rc,directionalLights[1].color*.8,.42);
#endif
 float fr=pow(1.-max(dot(N,V),0.),2.);float rm=smoothstep(.10,.80,dot(N,r1))+smoothstep(.10,.80,dot(N,r2));base+=(D*.75+.07)*rc*rm*(.34+1.0*fr)*(1.-face*.5);
#if defined(USE_COLOR)
 vec3 H=normalize(K+V);if(vGl>1.4&&vGl<2.4){float s=max(dot(N,H),0.);base+=vec3(1.,.86,.52)*(pow(s,14.)*.55)*min(top,1.);}
#endif
#endif
#ifdef USE_MAP
 base=mix(base,dcl.rgb*min(top,1.)*1.12,dcl.a*.92);
#endif
 outgoingLight=base+totalEmissiveRadiance;}`;
  // Scenery is lit once per facet, in the vertex stage: the same colours, and the screen has nothing left to work out
  const VLV=`#include <common>
#include <fog_pars_vertex>
#include <lights_pars_begin>
uniform vec3 diffuse,emissive;varying vec3 vC;
vec3 enc(vec3 c){c=clamp(c,0.,1.);return mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
void main(){
#include <begin_vertex>
 vec3 n0=normal;
#ifdef USE_INSTANCING
 mat3 im=mat3(instanceMatrix);n0/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));n0=im*n0;
#endif
 vec3 N=normalMatrix*n0;N/=max(length(N),1e-6);
#include <project_vertex>
#include <fog_vertex>
#ifdef DOUBLE_SIDED
 if(dot(N,mvPosition.xyz)>0.)N=-N;
#endif
 vec3 D=diffuse;
#ifdef USE_COLOR
 D*=color;
#endif
#ifdef USE_INSTANCING_COLOR
 D*=instanceColor;
#endif
 D=max(D,vec3(.0015));vec3 L=ambientLightColor,sky=ambientLightColor,Kc=vec3(0.);
#if NUM_HEMI_LIGHTS>0
 L+=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.5*dot(N,hemisphereLights[0].direction)+.5);sky+=hemisphereLights[0].skyColor*.9;
#endif
#if NUM_DIR_LIGHTS>0
 Kc=directionalLights[0].color;for(int i=0;i<NUM_DIR_LIGHTS;i++)L+=directionalLights[i].color*smoothstep(-.36,.92,dot(N,directionalLights[i].direction));
#endif
 float top=max(max(sky.r+Kc.r,sky.g+Kc.g),max(sky.b+Kc.b,.2)),m=max(L.r,max(L.g,L.b)),q=clamp(m/top,0.,1.15);vec3 hue=mix(vec3(1.),L/max(m,.001),.34);float pk=max(D.r,max(D.g,D.b));vec3 rich=D*mix(vec3(1.),D/pk,.50);
 vec3 on=normal/max(length(normal),1e-6);float fv=1.+.055*sin(dot(on,vec3(9.3,14.1,7.7)));vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;float lt=smoothstep(.20,.98,q);
 vec3 base=mix(rich*vec3(.40,.28,.33),D*vec3(1.08,1.02,.96),lt)*hue*min(top,1.)*fv;base+=D*vec3(.95,.46,.22)*max(0.,.12-dot(N,up)*.7)*.30;
 vC=enc(base+emissive);}`,VLF=`uniform float opacity;varying vec3 vC;
#include <common>
#include <fog_pars_fragment>
void main(){gl_FragColor=vec4(vC,opacity);
#include <fog_fragment>
}`;
  const sn=TOON.scn;TOON.scn=function(g){sn.call(this,g);const v=m=>{if(m&&m.isMeshToonMaterial&&!m.map&&m!==MAT.body&&m!==MAT.rope&&!(m.defines&&(m.defines.CK!==undefined||m.defines.HEAD!==undefined||m.defines.VL!==undefined))){m.defines={...m.defines,VL:''};m.needsUpdate=true}};g.traverse(o=>{if(o.isMesh&&o.geometry.attributes.normal)Array.isArray(o.material)?o.material.forEach(v):v(o.material)})};
  TOON.patch=function(s){if(this.defines&&this.defines.VL!==undefined&&!TOON.novl){s.vertexShader=VLV;s.fragmentShader=VLF;return}P0.call(this,s);
   // a face is skin, not stone: it keeps soft light while everything round it stays cut in facets
   if(this.defines&&this.defines.HEAD!==undefined){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 sn;varying vec3 vSn;varying float vSn2;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSn=normalMatrix*sn;vSn2=dot(sn,sn);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSn;varying float vSn2;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(vSn2>.5)normal=normalize(vSn);').replace('L=amb+Kc*(.40+.60*smoothstep(-.02,.02,dot(N,K)+.24));','L=amb+Kc*(.52+.48*smoothstep(-.62,.40,dot(N,K)));')}
   if(this.defines&&this.defines.CK!==undefined){const U=this.userData;if(!(U.ca&&U.ca[0]&&U.ca[0].isVector4))U.ca=Array.from({length:12},()=>new THREE.Vector4());s.uniforms.uCa={value:U.ca};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ck;uniform vec4 uCa[12];vec3 ckp(vec3 p,vec3 o,vec4 A,vec3 B){float r=A.w;if(r<=0.)return vec3(0.);vec3 ax=B-A.xyz;float L=max(length(ax),1e-4);ax/=L;vec3 d=p-A.xyz;float s=dot(d,ax);if(s<-r||s>L+r)return vec3(0.);vec3 dp=d-ax*clamp(s,0.,L);float f=smoothstep(-r,0.,s)*(1.-smoothstep(L,L+r,s));vec3 op=o-ax*dot(o,ax);float oo=dot(op,op),b=dot(dp,op),c=dot(dp,dp)-r*r,D=b*b-oo*c;float w=smoothstep(.12,.5,oo);vec3 R=vec3(0.);if(c<0.){float l=sqrt(dot(dp,dp));R=(l>1e-3?dp/l:o)*(r-l);}vec3 Q=vec3(0.);if(D>0.&&oo>.1){float t=(-b+sqrt(D))/oo;if(t>0.)Q=o*min(t,.30)*smoothstep(0.,.3*r*r*oo,D);}return mix(R,Q,w)*f;}').replace('#include <project_vertex>','vec4 wP=modelMatrix*vec4(transformed,1.);if(ck!=0.){vec3 o=mat3(modelMatrix)*vec3(position.x,0.,position.z);o/=max(length(o),1e-4);vec3 a=vec3(0.);float k=abs(ck);if(ck>0.){a=ckp(wP.xyz,o,uCa[0],uCa[1].xyz);wP.xyz+=a*k;a=ckp(wP.xyz,o,uCa[2],uCa[3].xyz);wP.xyz+=a*k;a=ckp(wP.xyz,o,uCa[4],uCa[5].xyz);wP.xyz+=a*k;a=ckp(wP.xyz,o,uCa[6],uCa[7].xyz);wP.xyz+=a*k;}else{a=ckp(wP.xyz,o,uCa[8],uCa[9].xyz);wP.xyz+=a*k;a=ckp(wP.xyz,o,uCa[10],uCa[11].xyz);wP.xyz+=a*k;}}\nvec4 mvPosition=viewMatrix*wP;gl_Position=projectionMatrix*mvPosition;')}s.fragmentShader=s.fragmentShader.replace(/ \/\/ full light shows[\s\S]*?outgoingLight=base\+totalEmissiveRadiance;\}/,()=>LP);if(s.extensions)s.extensions.derivatives=true};
  const T0=THREE.MeshLambertMaterial;class Facet extends T0{constructor(p={}){super(p);this.flatShading=true;this.onBeforeCompile=TOON.patch}customProgramCacheKey(){return'lp1'}}THREE.MeshLambertMaterial=THREE.MeshPhongMaterial=Facet;
  // light that is still a solid thing
  TOON.gem=function(s){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGp;').replace('#include <project_vertex>','#include <project_vertex>\nvGp=mvPosition.xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGp;').replace('#include <color_fragment>','#include <color_fragment>\n{vec3 n=cross(dFdx(vGp),dFdy(vGp));n/=max(length(n),1e-9);float f=dot(n,normalize(vec3(.35,.75,.55)));diffuseColor.rgb*=.80+.34*smoothstep(-.6,1.,f);}')}}
 document.write('<script src="js/'+(a?'mdl_lp':'mdl')+'.js'+((document.currentScript.src.match(/\?v=\d+$/)||[''])[0])+'"><\/script>')}
