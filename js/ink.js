// Drawn effects: every spark, flame, ring and slash is a flat shape with a hot middle, a clean edge and a dark line, never a blur.
const FXI={
 noise:`float hh(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float nn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+vec2(1.,1.)),f.x),f.y);}`,
 // a material that still answers to .color and .opacity like the plain one it replaces
 mat(f,o={}){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,depthTest:o.dt!==false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{c:{value:new THREE.Color(1,1,1)},o:{value:1},t:{value:0},sd:{value:0},k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;uniform float o,t,sd,k;'+this.noise+'\nvoid main(){vec4 q=vec4(0.);'+f+'if(q.a<.02)discard;gl_FragColor=linearToOutputTexel(q);}'});m.color=m.uniforms.c.value;return m},
 sync(M){M.onBeforeRender=function(r,s,c,g,m){m.uniforms.o.value=m.opacity;m.uniforms.t.value=performance.now()*.001;m.uniformsNeedUpdate=true};return M},
 quad:new THREE.PlaneGeometry(2,2),
 // a shock ring laid down with a dry brush
 ring(){const m=this.mat(`vec2 p=u*2.-1.;float r=length(p),a=atan(p.y,p.x);float w=.10*(.45+.75*nn(vec2(a*1.3+sd,sd)))*(.35+.9*o);float e=.90-r+.035*(nn(vec2(a*5.+sd*3.,1.))-.5);float br=nn(vec2(a*2.6+sd,r*34.));
  float A=step(0.,e)*step(e,w)*step(br,.25+o*.95);float I=step(-.018,e)*step(e,w+.018)*step(br,.32+o*.95);float h=step(.25*w,e)*step(e,.62*w);
  float e2=.70-r+.02*sin(a*7.+sd);float B=step(0.,e2)*step(e2,w*.28)*step(nn(vec2(a*3.4-sd,2.)),.1+o*.75);
  q=vec4(mix(c*.12,mix(c,mix(c,vec3(1.),.78),h),A),max(A,I*.85));if(A<.5&&I<.5&&B>.5)q=vec4(mix(c,vec3(1.),.4),.9);q.a*=smoothstep(0.,.10,o);`);const M=this.sync(new THREE.Mesh(this.quad,m));m.uniforms.sd.value=Math.random()*20;return M},
 // the flash where a blow lands: uneven points, white inside, colour, then ink
 burst(i){const n=11+i%3*2,P=[],U=[],R_=[];for(let j=0;j<n*2;j++)R_.push(j%2?.24+.13*Math.sin(j*7.3+i):.42+.58*Math.pow(Math.abs(Math.sin(j*4.1+i*2.7)),1.6));for(let j=0;j<n*2;j++){const J=j=>(j+(j%2?0:.34*Math.sin(j*5.7+i)))/n/2*TAU,a=J(j),b=J((j+1)%(n*2))+(j+1==n*2?TAU:0),r=R_[j],s=R_[(j+1)%(n*2)];P.push(0,0,0,Math.cos(a)*r,Math.sin(a)*r,0,Math.cos(b)*s,Math.sin(b)*s,0);U.push(0,0,1,0,1,0)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  const m=this.mat('float r=u.x;float a=smoothstep(0.,.25,o);q=vec4(r<.50?vec3(1.):r<.62?mix(c,vec3(1.),.5):r<.90?c:c*.10,a);',{dt:false});return this.sync(new THREE.Mesh(g,m))},
 // lines that rush out from a heavy hit
 // what flies off a heavy blow, and it tells whose blow it was
 EL:{lian:1,heng:7,tang:3,bajie:5,wujing:4,aobing:2,erlang:6,houyi:1,change:3,baishe:4,niumo:5,zhong:4,lubu:8,hua:3,mengy:4,dc:3},
 rays(){const m=this.mat(`vec2 p=u*2.-1.;float r=length(p),a=atan(p.y,p.x);float A=0.;vec3 z=c;vec3 wh=vec3(1.),ink=c*.10;
  float N=e<.5?64.:e<1.5?20.:e<2.5?22.:e<3.5?14.:e<4.5?26.:e<5.5?18.:e<6.5?13.:e<7.5?20.:e<8.5?18.:36.;
  if(e>6.5&&e<8.5)a+=(e>7.5?-.55:1.15)*r*(.6+k);
  float q0=(a/6.2832+.5)*N,id=mod(floor(q0),N),f=fract(q0)-.5,h=hh(vec2(id,sd)),l=hh(vec2(id,sd+3.));
  float r0=mix(.24,.80,k)*(.55+.45*l),r1=min(1.,r0+.16+.48*h*(1.-k*.5)),v=clamp((r-r0)/max(r1-r0,.01),0.,1.),in_=step(r0,r)*step(r,r1);
  if(e<.5){float w=.24*smoothstep(0.,.35,v)*(1.-smoothstep(.35,1.,v));A=step(abs(f),w)*step(.45,h);z=h>.76?wh:c;}
  else if(e<1.5){f+=.22*sin(v*7.+h*9.-t*14.)*v;float w=.46*pow(1.-v,.75)*smoothstep(0.,.16,v),d=abs(f)/max(w,.001);A=in_*step(d,1.)*step(.2,h);z=d<.34*(1.-v)?wh:d<.62?mix(c,vec3(1.,.86,.35),.62):d<.86?c:ink;}
  else if(e<2.5){float w=.44*(1.-v)*step(.0,v),d=abs(f-.10*(l-.5))/max(w,.001);A=in_*step(d,1.)*step(.25,h);z=d>.84?ink:f>.02?mix(c,wh,.75):c;}
  else if(e<3.5){float w=.40*pow(sin(3.1416*clamp(v*.92+.04,0.,1.)),.7),d=abs(f)/max(w,.001);A=in_*step(d,1.)*step(.12,h);z=d>.86?ink:d<.12?mix(c,wh,.2):v<.45?mix(c,wh,.80):mix(c,wh,.35);}
  else if(e<4.5){float w=.30*pow(1.-v,1.6)+.10,d=abs(f+.10*sin(v*5.+h*6.))/w;float dr=length(vec2(f*6.2832*r/N,r-r1-.05*h))/.030;A=max(in_*step(d,1.)*step(nn(vec2(id*3.1,r*22.)),.80),step(dr,1.))*step(.2,h);z=d>.80&&dr>1.?ink:h>.7?mix(c,wh,.7):c;}
  else if(e<5.5){float w=.40*(1.-.35*v),d=max(abs(f)/w,abs(v-.45)/.45);A=in_*step(d+.18*nn(vec2(id*5.,r*14.+f*6.)),1.)*step(.3,h);z=d>.74?ink:f+.3*(v-.5)>0.?mix(c,wh,.5):c*.75;}
  else if(e<6.5){float zz=abs(fract(v*3.2+h)-.5)*2.-.5;f-=zz*.55*(1.-.3*v);float w=.21*(1.-v*.8),d=abs(f)/w;A=in_*step(d,1.)*step(.15,h);z=d<.45?wh:d<.8?c:ink;}
  else if(e>8.5){f+=.30*sin(v*10.+h*20.-t*12.)*v;float w=.30*(1.-v*.55)*smoothstep(0.,.1,v),d=abs(f)/max(w,.001);A=in_*step(d,1.)*step(.42,h);z=d>.74?vec3(.42,.10,.02):h>.86?c:mix(vec3(1.,.62,.22),vec3(1.,.95,.76),step(f,.03));}
  else{float w=.34*pow(sin(3.1416*pow(v,.6)),1.1),d=abs(f)/max(w,.001);A=in_*step(d,1.)*step(.18,h);z=d>.82?ink:d<.36?mix(c,wh,.88):c;}
  q=vec4(z,A*smoothstep(0.,.2,o));`,{dt:false});m.fragmentShader=m.fragmentShader.replace('uniform vec3 c;','uniform vec3 c;uniform float e;');m.uniforms.e={value:0};return this.sync(new THREE.Mesh(this.quad,m))},
 // light as printed: flat discs, then dots
 disc:(()=>{let t;return()=>{if(t)return t;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');for(const[r,a]of[[.62,.10],[.46,.16],[.30,.30],[.16,.75]]){x.fillStyle=`rgba(255,255,255,${a})`;x.beginPath();x.arc(128,128,r*128,0,7);x.fill()}x.fillStyle='rgba(255,255,255,.30)';for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){const X=(i+(j&1)*.5)*10,Y=j*8.7,r=Math.hypot(X,Y)/128;if(r<.62||r>.99)continue;x.beginPath();x.arc(128+X,128+Y,4.4*(1-(r-.62)/.37)+.3,0,7);x.fill()}return t=new THREE.CanvasTexture(c)}})(),
 // a blade's path: white edge, flat colour, streaks that tear at the tail
 slash(c1,c2){const m=this.mat(`float a=u.x,v=u.y;float st=nn(vec2(v*26.,a*2.2-t*3.))*.65+nn(vec2(v*60.,a*3.+t))*.35;float len=.34+.66*st;float body=step(a,len*(1.-.30*v));float edge=1.-pow(a,.65);float w=mix(1.,.30,a);
  float A=body*step(v,.985*w+.02);vec3 z=v<.10*edge+.015?vec3(1.):v<.26*edge+.02?mix(c,vec3(1.),.62):v<.62*w?c:d;if(st>.80&&v>.3)z=mix(z,vec3(1.),.55);float ink=step(w*.965,v)+step(len*(1.-.30*v)-.018,a);z=mix(z,d*.12,clamp(ink,0.,1.)*step(.12,v)*.8);q=vec4(z,A*o);`);m.fragmentShader=m.fragmentShader.replace('uniform vec3 c;','uniform vec3 c,d;');m.uniforms.c.value=c1.clone();m.uniforms.d={value:c2.clone().lerp(c1,.25)};return m},
 // the small flying pieces: a lit side, a shaded side, a dark rim
 bit(k){const m=new THREE.MeshBasicMaterial({});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vQ;varying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\n{mat3 im=mat3(instanceMatrix);vec3 sc=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));vec3 nq=im*(normal/max(sc,vec3(1e-6)));vQ=normalMatrix*nq;}vW=position;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vQ;varying vec3 vW;').replace('#include <output_fragment>',{
    fire:'vec3 nq=normalize(vQ);float f=abs(nq.z);vec3 C=diffuseColor.rgb;float pk=max(C.r,max(C.g,C.b));outgoingLight=f>.80?mix(C,vec3(1.,.98,.80)*max(pk,.6),.72):f>.52?C*1.08:f>.26?C*vec3(.86,.55,.50):C*.16;',
    spark:'vec3 nq=normalize(vQ);float f=abs(nq.z);outgoingLight=f>.45?mix(diffuseColor.rgb,vec3(1.),.65):diffuseColor.rgb;',
    puff:'vec3 nq=normalize(vQ);float l=dot(nq,normalize(vec3(-.35,.8,.5)));vec3 C=diffuseColor.rgb;outgoingLight=nq.z<.30?C*.14:l>.35?C*1.05:l>-.15?C*vec3(.80,.76,.84):C*vec3(.55,.50,.62);',
    rock:'vec3 nq=normalize(vQ);float l=dot(nq,normalize(vec3(-.35,.8,.5)));vec3 C=diffuseColor.rgb;outgoingLight=nq.z<.22?C*.12:l>.3?C*1.25:l>-.1?C*.85:C*.5;'}[k]+'\ngl_FragColor=vec4(outgoingLight,diffuseColor.a);')};m.customProgramCacheKey=()=>'bit_'+k;return m},
 geo(k){if(k=='spark'){const g=new THREE.OctahedronGeometry(.5);g.scale(1.25,.55,.55);return g}if(k=='fire'){const g=fireGeo().translate(0,-.38,0).rotateZ(-PI/2);g.scale(1.25,1.25,1.25);g.computeVertexNormals();return g}if(k=='puff'){const g=new THREE.IcosahedronGeometry(.5,2),a=g.attributes.position,n=g.attributes.normal;for(let i=0;i<a.count;i++){const x=a.getX(i)*2,y=a.getY(i)*2,z=a.getZ(i)*2,q=.86+.16*Math.sin(x*5+1)*Math.sin(y*5+2)*Math.sin(z*5);n.setXYZ(i,x,y,z);a.setXYZ(i,x*.5*q,y*.5*q,z*.5*q)}return g}return flat(new THREE.IcosahedronGeometry(.5,0))}
};

// the faceted look keeps the shapes and drops the ink: warm edges, soft falls, solid pieces
if(TOON.lp){const M=FXI.mat;FXI.mat=function(f,o){f=f.replace('mix(c*.12,mix(c,mix(c,vec3(1.),.78),h),A),max(A,I*.85)','mix(c,mix(c,vec3(1.,.97,.85),.7),h),A').replace('r<.90?c:c*.10','c*1.05').replace('q=vec4(z,A*smoothstep(0.,.2,o));','z=(f>0.?mix(c,vec3(1.,.95,.80),.42):c*vec3(.86,.66,.70));z=mix(z,vec3(1.,.97,.86),smoothstep(.55,.0,r)*.8);z*=.9+.2*step(.5,fract(v*2.6+h*3.+(f>0.?.35:.0)));q=vec4(z,A*smoothstep(0.,.2,o));').replace('z=mix(z,d*.12,clamp(ink,0.,1.)*step(.12,v)*.8);','z*=1.+.16*sin(v*37.+floor(a*9.)*2.3);');return M.call(this,f,o)};
 const B=FXI.bit;FXI.bit=function(k){const m=B.call(this,k),h=m.onBeforeCompile;m.onBeforeCompile=s=>{h(s);s.fragmentShader=s.fragmentShader.replace('C*.16','C*vec3(.80,.42,.34)').replace('nq.z<.30?C*.14:l>.35?C*1.05:l>-.15?C*vec3(.80,.76,.84):C*vec3(.55,.50,.62)','C*mix(vec3(.46,.34,.40),vec3(1.14,1.08,1.0),smoothstep(-.25,.95,l))').replace('nq.z<.22?C*.12:l>.3?C*1.25:l>-.1?C*.85:C*.5','C*mix(vec3(.42,.34,.38),vec3(1.28,1.2,1.1),smoothstep(-.6,.9,l))')};m.customProgramCacheKey=()=>'bitlp_'+k;return m};
 const G_=FXI.geo;FXI.geo=function(k){return k=='puff'?flat(new THREE.IcosahedronGeometry(.5,1)):k=='fire'?flat(G_.call(this,k)):G_.call(this,k)};
 {let t;FXI.disc=()=>{if(t)return t;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.62)');g.addColorStop(.5,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256);return t=new THREE.CanvasTexture(c)}}}
