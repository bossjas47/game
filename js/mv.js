// The cover: a colossal lotus asleep on black water, thirteen legendary weapons planted round it, one red thread through them all.
// It opens as the game loads, beats with the music, and answers the finger. Lives in a scene of its own; nothing of the fight is drawn.
const MVL=44.8,MVB=.4;
const MV={on:0,mc:{},sl:0,t:0,p:1,o:0,yaw:.36,yb:.36,yv:0,rp:[],hv:0,bt:0,
  free(m){m.g.traverse(o=>{o.geometry&&o.geometry.dispose();if(o.userData.rt){o.userData.rt.dispose();o.material.dispose()}})},
  U:{t:{value:0},pw:{value:1},mr:{value:1},op:{value:new THREE.Vector4()},bk:{value:0},rp:{value:Array.from({length:6},()=>new THREE.Vector4(0,0,99,0))}},
  // one light for everything: a cold moon from behind, and the heart of the flower
  LT:`uniform float pw,mr;varying vec3 vC;
const vec3 CORE=vec3(0.,1.15,0.),MOON=normalize(vec3(-.55,.62,-.56)),MC=vec3(.34,.42,.86),HC=vec3(2.9,1.05,.34),FOG=vec3(.060,.012,.040);
vec3 enc(vec3 c){c=clamp(c,0.,1.);return mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
vec3 lit(vec3 c,vec3 w,vec3 n,vec3 eye,float gl){vec3 v=normalize(eye-w);if(dot(n,v)<0.)n=-n;vec3 L=mix(vec3(.10,.035,.06),vec3(.13,.12,.26),.5+.5*n.y)+MC*max(dot(n,MOON),0.);vec3 d=CORE-w;float q=length(d);L+=HC*pw*(max(dot(n,d/q),0.)*.8+.2)/(1.+q*q*.13);
 float r=pow(1.-abs(dot(n,v)),3.);vec3 o=c*L+c*gl*pw+(MC*.7*max(dot(n,MOON)+.3,0.)+HC*.10*pw/(1.+q*.4))*r*.5;return mix(FOG,o,exp(-max(length(eye-w)-9.,0.)*.030));}`,
  mat(d,mr){const U=this.U;return new THREE.ShaderMaterial({vertexColors:true,side:THREE.DoubleSide,defines:d||{},uniforms:{t:U.t,pw:U.pw,op:U.op,bk:U.bk,mr:{value:mr}},
   vertexShader:this.LT+`
uniform float t,bk;uniform vec4 op;
#ifdef PETAL
attribute vec4 pa;
#endif
#ifdef GLOW
attribute float gw;
#else
const float gw=0.;
#endif
void main(){vec3 p=position,n=normal;
#ifdef PETAL
 float r=pa.x,o=r<.5?op.x:r<1.5?op.y:r<2.5?op.z:op.w,y=p.y,v=y/pa.w;float br=.05*sin(t*1.3+pa.y*3.+r)*o+bk*.10*(1.-r*.2);
 // asleep: every petal wraps the bud, a belly below and one point on top
 float R0=(.98-.13*r)*pow(max(sin(3.1416*(.13+.85*v)),.02),.85),ph=clamp(p.x/max(R0,.16),-1.15,1.15);vec3 q=vec3(R0*sin(ph),.12+v*(3.05-.10*r)+.05*sin(t*1.1+v*3.),R0*cos(ph)),qn=normalize(vec3(sin(ph),.75*(v-.38),cos(ph)));
 // awake: it falls back from the hinge and curls outwards at the tip
 float cu=(.16+.05*r)*y*y*.42;p.z+=cu;n=normalize(vec3(n.x,n.y-n.z*2.*cu/max(y,.2),n.z));
 float a=mix(.10,mix(1.14,.36,r/3.),o)+br,ca=cos(a),sa=sin(a);p.yz=vec2(ca*p.y-sa*p.z,sa*p.y+ca*p.z);n.yz=vec2(ca*n.y-sa*n.z,sa*n.y+ca*n.z);p.z+=pa.z;p.y+=.10+.10*r;
 float m=smoothstep(0.,.72,o);p=mix(q,p,m);n=normalize(mix(qn,n,m));float c=cos(pa.y),s=sin(pa.y);p.xz=vec2(c*p.x+s*p.z,-s*p.x+c*p.z);n.xz=vec2(c*n.x+s*n.z,-s*n.x+c*n.z);
#endif
 vec4 w=modelMatrix*vec4(p,1.);n=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;vec3 e=cameraPosition;w.y*=mr;n.y*=mr;e.y*=mr;vC=enc(lit(color,w.xyz,n,e,gw));}`,fragmentShader:'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}'})},
  petals(){const P=[],N=[],C=[],A=[],G=[],nu=4,nv=6,add=(ring,ang,hr,W,Ln,c0,c1,c2)=>{const q=(i,j)=>{const v=j/nv,u=i/nu*2-1,w=W*Math.pow(Math.sin(Math.PI*Math.min(1,v*.80+.12)),.85)*(1-Math.pow(v,5));return[u*w,v*Ln,.32*W*(1-u*u)*Math.sin(v*2.6)*.9-.10*Math.abs(u)*v]},K=[c0,c1,c2].map(h=>new THREE.Color(h).convertSRGBToLinear()),cc=(v,u)=>{const c=v<.5?K[0].clone().lerp(K[1],v*2):K[1].clone().lerp(K[2],(v-.5)*2);return c.multiplyScalar(.86+.22*sr())};
     for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=q(i,j),b=q(i+1,j),c=q(i,j+1),d=q(i+1,j+1),T=(i+j)%2?[[a,b,d],[a,d,c]]:[[a,b,c],[b,d,c]];for(const t of T){const e1=new V3(...t[1]).sub(new V3(...t[0])),e2=new V3(...t[2]).sub(new V3(...t[0])),n=e1.cross(e2).normalize(),v=(t[0][1]+t[1][1]+t[2][1])/3/Ln,k=cc(v,0);for(const x of t){P.push(...x);N.push(n.x,n.y,n.z);C.push(k.r,k.g,k.b);A.push(ring,ang,hr,Ln);G.push((v<.2?.5*(1-v*5):0)+(Math.abs(x[0])>W*.72||v>.86?.16:0))}}}};
    const R=[[9,.50,.98,2.95,'#5a0a1c','#a81228','#ff5a2a'],[8,.40,.90,2.70,'#8a1020','#d81e2c','#ff8a3a'],[7,.28,.76,2.3,'#c8281e','#ff4a2a','#ffc24a'],[5,.16,.56,1.75,'#ff7a1e','#ffae3a','#fff0a8']];
    R.forEach(([n,hr,W,Ln,a,b,c],r)=>{for(let i=0;i<n;i++)add(r,(i+r*.5)/n*TAU+.13*r,hr,W,Ln*(.95+.1*sr()),a,b,c)});const g=new THREE.BufferGeometry(),F=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));F('position',P,3);F('normal',N,3);F('color',C,3);F('pa',A,4);F('gw',G,1);return g},
  flat(gb,gl=0){const g=gb.geo();if(gl){const n=g.attributes.position.count;g.setAttribute('gw',new THREE.BufferAttribute(new Float32Array(n).fill(gl),1))}return g},
  // the thirteen, each as its owner holds it, blade to the sky
  arms(){const w=id=>{const D=CH[id];if(id=='lian')return[spearGB(),1.36];if(id=='heng'){const g=staffMid(),h=(x,s)=>{const e=staffEnd();const G=e.geo();G.scale(s,1,1).translate(x,0,0);return G};return[[g.geo(),h(.75,1),h(-.75,-1)],1]}if(id=='lubu'){const h=lbHalb(0,1);return[[h.g.geo(),h.l.geo()],1.76]}const W=id=='houyi'?D.weapon2:D.weapon;return[W(),D.tip||1]};
    return['lian','erlang','tang','niumo','change','wujing','heng','zhong','houyi','baishe','bajie','aobing','lubu'].map(id=>{const sk=SKM;SKM=null;LXS=0;try{let[g]=w(id);const L=(Array.isArray(g)?g:[g.geo()]).map(q=>q.index?q.toNonIndexed():q),P=[],N=[],C=[];for(const q of L){q.computeVertexNormals();P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array);C.push(...q.attributes.color.array)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G.computeBoundingBox();const b=G.boundingBox,x0=b.min.x,l=b.max.x-x0;G.translate(-x0,-(b.min.y+b.max.y)/2,-(b.min.z+b.max.z)/2);const s=2.5/l*(id=='houyi'||id=='change'?.8:1);G.scale(s,s,s);G.rotateZ(PI/2);return{id,g:G,c:lin(INFO[id].c1||'#ff8a3a')}}finally{SKM=sk;LXS=null}})},
  build(){if(this.S)return;_s=7;const S=this.S=new THREE.Scene(),C=this.C=new THREE.PerspectiveCamera(38,1,.1,320),A=this.mat({},1),B=this.mat({},-1),two=(g,a,b,p)=>{const m=new THREE.Mesh(g,a),n=new THREE.Mesh(g,b);m.frustumCulled=n.frustumCulled=false;n.matrixAutoUpdate=false;n.renderOrder=1;m.renderOrder=3;(p||S).add(m);S.add(n);this.M.push([m,n]);return m};this.M=[];
    S.add(skyDome(['#0b0720','#2a0a34','#7a1638','#ff6a3a'],1));
    // what the deep water gives back of that sky
    {const g=new THREE.SphereGeometry(132,24,10,0,TAU,PI/2,PI/2).toNonIndexed(),q=g.attributes.position,c=[],a=new THREE.Color('#5a1430'),b=new THREE.Color('#0a0410');for(let i=0;i<q.count;i++){const k=clamp(-q.getY(i)/132*3.4),o=a.clone().lerp(b,k);c.push(o.r,o.g,o.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));m.renderOrder=22;S.add(m)}
    // the moon, cracked by whatever fell
    {const g=new GB();g.add(new THREE.IcosahedronGeometry(11,3),['#ffa890','#fff2e0',-9,8],[0,0,0],[0,.4,0],[1,1,.12],.10);const m=new THREE.Mesh(g.geo(),new THREE.MeshBasicMaterial({vertexColors:true,fog:false}));m.position.set(-30,27,-86);m.lookAt(0,8,0);m.renderOrder=21;S.add(m);const q=glowSp('#ff5a4a',78,.42);q.position.set(-30,27,-88);q.renderOrder=21;S.add(q);this.gM=q}
    const D=new GB();for(let i=0;i<26;i++){const a=i/26*TAU+sr()*.2,r=46+sr()*22,h=5+sr()*9*(1.2+Math.abs(Math.sin(a*1.5+.3)));D.add(peakGeo(sr()*9),['#1c0a2a','#4a1838',0,h],[Math.cos(a)*r,-1.2,Math.sin(a)*r],[0,sr()*6,0],[h*.62,h,h*.62],0)}
    for(let i=0;i<40;i++){const a=sr()*TAU,r=i<16?4.3+sr()*3.2:24+sr()*14,s=i<16?.10+sr()*.18:.8+sr()*2.4;D.add(ico(s,0),['#2a1436','#7a4460',-.3,s],[Math.cos(a)*r,-s*.3,Math.sin(a)*r],[sr()*3,sr()*3,0],[1.2,.8+sr(),1])}
    two(this.flat(D),A,B);
    // flower, heart and stamens
    this.pt=two(this.petals(),this.mat({PETAL:1,GLOW:1},1),this.mat({PETAL:1,GLOW:1},-1));
    const H=new GB();for(let i=0;i<22;i++){const a=i/22*TAU,r=.30+.16*(i%3)/2,h=.72+.22*(i%2);tube(H,[Math.cos(a)*.16,.25,Math.sin(a)*.16],[Math.cos(a)*r,h,Math.sin(a)*r],.014,.010,'#ffae3a',4);H.add(oct(.045),'#fff0a8',[Math.cos(a)*r,h+.03,Math.sin(a)*r],[0,0,0],1,0)}this.st=two(this.flat(H,1.4),this.mat({GLOW:1},1),this.mat({GLOW:1},-1));
    const K=new GB();K.add(ico(.34,1),['#ff6a1a','#fff6c8',-.3,.34],[0,0,0],[0,0,0],[1,1.35,1],.16);this.hr=two(this.flat(K,2.2),this.mat({GLOW:1},1),this.mat({GLOW:1},-1));this.g1=glowSp('#ff6a1e',7,.7);this.g1.position.set(0,1.2,0);this.g1.renderOrder=6;S.add(this.g1);this.g2=glowSp('#ffd88a',2.4,.8);this.g2.position.copy(this.g1.position);this.g2.renderOrder=6;S.add(this.g2);
    // a column of light, only when the flower is open
    {const m=this.bm=new THREE.Mesh(new THREE.PlaneGeometry(1,1).translate(0,.5,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{t:this.U.t,k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t,k;void main(){float x=abs(u.x*2.-1.),w=.16+.55*u.y;float a=smoothstep(w,w*.15,x)*(1.-u.y)*(1.-u.y)*smoothstep(0.,.05,u.y);float s=step(.55,fract(u.y*7.-t*.9+floor(x*5.)*.37))*.25+.75;gl_FragColor=vec4(mix(vec3(1.,.32,.08),vec3(1.,.86,.55),smoothstep(w*.5,0.,x)),a*s*k);}'}));m.position.y=.9;m.renderOrder=7;S.add(m)}
    // weapons and the thread
    this.W=this.arms().map((w,i)=>{const a=(i+.5)/13*TAU+.25,r=5.15+(i%3)*.52,m=two(w.g,A,B);m.position.set(Math.cos(a)*r,-.22,Math.sin(a)*r);m.rotation.set((sr()-.5)*.34,sr()*6,(sr()-.5)*.34);const g=glowSp('#ffffff',1.6,0);g.material.color.copy(w.c);g.renderOrder=6;g.position.set(m.position.x,.8,m.position.z);S.add(g);return{...w,m,gl:g,x:m.position.x,z:m.position.z,r0:m.rotation.clone(),h:0,v:0,s:0,k:0}});
    const T=new GB(),P=[];this.W.forEach((w,i)=>{const n=this.W[(i+1)%13],a=new V3(w.x,1.28+.18*(i%2),w.z),b=new V3(n.x,1.28+.18*((i+1)%2),n.z);for(let j=0;j<7;j++){const u=j/7,p=a.clone().lerp(b,u);p.y-=Math.sin(u*PI)*.55;P.push(p)}for(let j=0;j<3;j++)T.add(tor(.10,.03,4,7),'#ff2a3a',[w.x,a.y+.04*(j-1),w.z],[PI/2,0,0],1,0)});P.forEach((p,i)=>{const q=P[(i+1)%P.length];tube(T,[p.x,p.y,p.z],[q.x,q.y,q.z],.022,.022,'#ff2434',4)});two(this.flat(T,.75),this.mat({GLOW:1},1),this.mat({GLOW:1},-1));
    // water: every wave is a facet
    {const V=[],nr=GFX.lo>1||GFX.q==0?20:27,ns=GFX.lo>1||GFX.q==0?40:56,q=(i,j)=>{const r=i?.35*Math.pow(1.205,i):0,a=(j+(i%2)*.5)/ns*TAU;return[Math.cos(a)*r,0,Math.sin(a)*r]};for(let i=0;i<nr;i++)for(let j=0;j<ns;j++){const a=q(i,j),b=q(i,j+1),c=q(i+1,j),d=q(i+1,j+1);if(i%2)V.push(...a,...d,...b,...a,...c,...d);else V.push(...a,...c,...b,...b,...c,...d)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));
     const m=this.wt=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,extensions:{derivatives:true},uniforms:{t:this.U.t,pw:this.U.pw,rp:this.U.rp},vertexShader:`uniform float t;uniform vec4 rp[6];varying vec3 w;varying float vr;void main(){vec3 p=position;float r=length(p.xz),h=.045*sin(p.x*1.7+t*1.1)+.04*sin(p.z*2.1-t*.9+p.x*.6)+.03*sin((p.x+p.z)*3.1+t*1.7);h*=1.-smoothstep(14.,40.,r)*.7;vr=0.;for(int i=0;i<6;i++){float d=distance(p.xz,rp[i].xy),a=rp[i].z,q=d-a*4.6,e=rp[i].w*exp(-abs(q)*1.5)*exp(-a*.9);h+=.20*e*sin(q*3.6);vr+=e*smoothstep(1.,0.,abs(q));}p.y+=h;w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:`uniform float pw;varying vec3 w;varying float vr;vec3 enc(vec3 c){c=clamp(c,0.,1.);return mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w)));if(n.y<0.)n=-n;vec3 v=normalize(cameraPosition-w),r=reflect(-v,n);float f=pow(1.-max(dot(n,v),0.),3.);vec3 c=mix(vec3(.012,.006,.036),mix(vec3(.26,.028,.075),vec3(.045,.012,.10),clamp(r.y*2.2,0.,1.)),f);vec3 d=vec3(0.,1.1,0.)-w;float q=length(d);c+=vec3(1.5,.36,.09)*pw*(pow(max(dot(r,d/q),0.),9.)*.55+.05/(1.+q*q*.2));c+=vec3(.95,.42,.40)*pow(max(dot(r,normalize(vec3(-30.,25.,-86.))),0.),150.)*.55;c+=vec3(1.4,.62,.24)*vr*.42;float g=exp(-max(length(cameraPosition-w)-10.,0.)*.034);c=mix(vec3(.17,.028,.055),c,g);gl_FragColor=vec4(enc(c),mix(.62,.97,max(f,1.-g)));}`}));m.frustumCulled=false;m.renderOrder=2;S.add(m)}
    // embers and loose petals, moved by the graphics chip alone
    {const n=GFX.lo>1||GFX.q==0?46:96,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,.12,-.5,0,0,0,1,.12,-.62,.62,-.1],3));const s=new Float32Array(n*4);for(let i=0;i<s.length;i++)s[i]=Math.random();g.setAttribute('sd',new THREE.InstancedBufferAttribute(s,4));g.instanceCount=n;const m=this.em=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{t:this.U.t,k:{value:0},hv:this.U.bk},vertexShader:`attribute vec4 sd;uniform float t,k,hv;varying vec4 c;void main(){float L=5.+sd.x*6.,u=fract(t/L+sd.y),a=sd.z*6.283+u*(2.+3.*sd.w)*(sd.x>.5?1.:-1.),r=(.5+4.6*sd.w)*(.25+u*1.15)+hv*2.;vec3 p=vec3(cos(a)*r,.5+u*(3.2+4.*sd.x),sin(a)*r);float z=step(.62,sd.y);float s=mix(.035+.05*sd.x,.12+.12*sd.x,z);float q=t*(1.2+2.*sd.w)+sd.z*9.;vec3 v=position*s;v.xy=mat2(cos(q),-sin(q),sin(q),cos(q))*v.xy;v.yz=mat2(cos(q*.7),-sin(q*.7),sin(q*.7),cos(q*.7))*v.yz;c=vec4(mix(vec3(1.,.66+.3*sd.w,.30),vec3(.93,.16+.3*sd.w,.20),z),k*smoothstep(0.,.12,u)*smoothstep(1.,.72,u));gl_Position=projectionMatrix*viewMatrix*vec4(p+v,1.);}`,fragmentShader:'varying vec4 c;void main(){gl_FragColor=c;}'}));m.frustumCulled=false;m.renderOrder=8;S.add(m)}
    try{re.compile(S,C)}catch(e){}},
  start(){if(this.on||G.state!='title')return;clearTimeout(this.dt_);this.build();this.on=1;this.t=0;this.dv=0;this.o=0;SND.hush=1;$('#app').classList.add('mv');for(const f of G.f||[])f.rig.show(false);this.mc[map.i]=map;if(APP.on)SND.init();SND.want='x';SND.music('mv');size();this.tick(.001)},
  stop(){if(!this.on)return;this.on=0;this.dv=0;SND.hush=0;if(SND.ctx){SND.want='x';SND.music('menu')}this.mc={};dimK=0;$('#app').classList.remove('mv','blm');cam.clearViewOffset();size();clearTimeout(this.dt_);this.dt_=setTimeout(()=>this.drop(),2500)},
  // the lake is given back once the game has begun
  drop(){if(this.on||!this.S)return;this.free({g:this.S});this.S.traverse(o=>{const m=o.material;if(m&&m!==MAT.glow&&m!==MAT.body)m.dispose()});this.S=this.C=null;this.M=[];this.W=[]},
  sound(){if(!this.on)return;const h=!SND.ctx;SND.init();if(h||!SND.cur||SND.cur.k!='mv'){SND.want='x';SND.music('mv')}},
  // beats: from the music when it plays, from a clock when it does not
  beat(){const c=SND.cur;return c&&c.k=='mv'&&SND.ctx&&SND.ctx.state=='running'?((SND.ctx.currentTime-c.t0)%MVL)/MVB:this.t/MVB},
  ripple(x,z,a=1){const R_=this.U.rp.value,q=R_.reduce((m,r)=>r.z>m.z?r:m);q.set(x,z,0,a)},
  // the finger: on a weapon it leaps out of the water, anywhere else the water rings
  tap(px,py){if(!this.on||this.dv||this.o<.5)return;const v=new V3((px/W)*2-1,1-(py/H)*2,.5).unproject(this.C),o=this.C.position,d=v.sub(o).normalize();let b=null,bd=.62;for(const w of this.W){const p=new V3(w.x,w.m.position.y+1.2,w.z),t=p.clone().sub(o).dot(d);if(t<0)continue;const c=o.clone().addScaledVector(d,t),dx=Math.hypot(c.x-p.x,c.z-p.z),dy=Math.abs(c.y-p.y);if(dy<1.5&&dx<bd){bd=dx;b=w}}
    if(b){if(b.h<=.01){b.v=6.4;b.s=1;b.k=1;this.ripple(b.x,b.z,.8);SND.p('ctr');SND.p('sw')}return}
    const c=new V3(0,1.3,0).sub(o),t=c.dot(d),e=o.clone().addScaledVector(d,t);if(e.distanceTo(new V3(0,1.3,0))<1.5){this.hv=1;this.ripple(0,0,1.6);SND.p('boom');SND.p('fire');return}
    if(d.y<-.01){const k=-o.y/d.y,x=o.x+d.x*k,z=o.z+d.z*k;if(Math.hypot(x,z)<30){this.ripple(x,z,1);SND.p('bell')}}},
  // through the heart of the flower and into the game
  dive(cb){if(!this.on||RM){cb();return}if(this.dv)return;this.dv=.001;this.cb=cb;this.hv=1;SND.p('rise');SND.p('gong');$('#app').classList.add('dvg')},
  tick(dt){if(!this.on)return;if($('#app').dataset.s!='title'){this.stop();preview();return}const q=RM?dt*.12:dt;this.t+=q;const U=this.U,t=this.t;U.t.value=t%3600;
    this.o+=(this.p-this.o)*(1-Math.exp(-dt*(this.p>=1?2.4:5)));const o=this.o,b=this.beat(),fb=RM?0:Math.exp(-(b%1)*4.2)*(Math.floor(b)%4==0?1:.45),st=(a,z)=>sm((o-a)/(z-a));U.op.value.set(st(0,.62),st(.16,.76),st(.34,.90),st(.5,1));
    // every eighth bar the whole lake jumps
    const B8=Math.floor(b/32);if(this.b8!==B8){if(this.b8!==undefined&&o>.95&&!RM){this.hv=1;this.ripple(0,0,1.5);this.W.forEach((w,i)=>{w.v=2.2+1.2*sr();w.s=.35;w.k=.6})}this.b8=B8}
    this.hv*=Math.exp(-dt*2.2);U.bk.value=this.hv;const pw=.16+.84*o+fb*.34*o+this.hv*.9;U.pw.value=pw;
    this.hr.position.set(0,.55+.62*o+.05*Math.sin(t*1.6),0);this.hr.rotation.y=t*.8;this.hr.scale.setScalar((.5+.5*o)*(1+fb*.16+this.hv*.4));this.g1.position.y=this.g2.position.y=this.hr.position.y;this.g1.material.opacity=.25+.4*o+fb*.2+this.hv*.3;this.g1.scale.setScalar(4+4*o+fb*1.1+this.hv*5);this.g2.material.opacity=.35+.4*o+fb*.25;this.st.scale.set(1,.3+.7*o,1);this.st.visible=o>.3;this.gM.material.opacity=.36+.08*fb;
    this.em.material.uniforms.k.value=clamp((o-.25)*1.6);this.bm.material.uniforms.k.value=clamp((o-.7)*3)*(.20+.16*fb+.5*this.hv);
    for(const r of U.rp.value)r.z+=dt;if((this.dr=(this.dr||0)-dt)<0&&!RM){this.dr=1.3+Math.random()*1.6;const a=Math.random()*TAU,r=3+Math.random()*6;this.ripple(Math.cos(a)*r,Math.sin(a)*r,.4)}
    for(const w of this.W){if(w.v||w.h>0){w.v-=13*dt;w.h+=w.v*dt;if(w.h<=0){if(w.s>.5)this.ripple(w.x,w.z,1.2),SND.p('land');w.h=0;w.v=0}}w.k*=Math.exp(-dt*1.3);const m=w.m,a=w.h>0?w.s*w.h:0;m.position.y=-.22+w.h;m.rotation.set(w.r0.x*(1-Math.min(1,a)),w.r0.y+a*7,w.r0.z*(1-Math.min(1,a)));w.gl.position.y=.9+w.h;w.gl.material.opacity=w.k*.8;w.gl.scale.setScalar(1.6+2*w.k)}
    for(const[m,n]of this.M){m.updateMatrix();n.matrix.makeScale(1,-1,1).multiply(m.matrix);n.visible=m.visible}
    // the camera walks round slowly and lets itself be pulled
    if(!this.hold){this.yaw+=this.yv*dt;const w=.36+(RM?0:.30*Math.sin(t*.13)),d=((w-this.yaw)%TAU+TAU*1.5)%TAU-PI;this.yaw+=d*(1-Math.exp(-dt*(Math.abs(this.yv)>.05?0:.22)))}this.yv*=Math.exp(-dt*2.4);const C=this.C,pr=port&&!rot,a=this.yaw,dv=this.dv?Math.min(1,(this.dv+=dt)/.95):0,e=dv*dv*dv,R_=lerp((pr?16.4:13.2)+1.6*(1-o),.4,e),y=lerp(3.1+.35*Math.sin(t*.23)+.7*(1-o),1.5,e);C.fov=pr?44:33;C.aspect=W/H;C.position.set(Math.sin(a)*R_,y,Math.cos(a)*R_);C.lookAt(0,lerp(pr?1.9:1.35,1.4,e),0);const s=this.hv*.05;C.position.x+=Math.sin(rt*61)*s;C.position.y+=Math.sin(rt*73)*s;C.updateProjectionMatrix();if(!pr)C.setViewOffset(W,H,-W*.20*(1-e),0,W,H);else C.setViewOffset(W,H,0,-H*.035*(1-e),W,H);this.bm.rotation.y=a;this.bm.scale.set(3.4,11,1);
    if(dv>=1){const f=this.cb;this.dv=0;this.cb=0;setTimeout(()=>$('#app').classList.remove('dvg'),260);f&&f()}},
  cam(){}
};
{const t0=tick;tick=function(raw){if(!MV.on||$('#app').dataset.s!='title'||CITY.on){t0(raw);return}const dt=Math.min(.05,raw);PLAY.tick(raw);rt+=dt;MV.tick(dt);if(!MV.on)return;GFX.render(MV.S,MV.C,1.1);if(DOOR.done)AUTO.tick(raw)};
 // finger on the cover
 const e=$('#title');let id=null,x0=0,y0=0,lx=0,mv=0;const xy=v=>rot?[v.clientY,innerWidth-v.clientX]:[v.clientX,v.clientY];
 e.addEventListener('pointerdown',v=>{if(!MV.on||v.target.closest('button,a'))return;MV.sound();id=v.pointerId;[x0,y0]=xy(v);lx=x0;mv=0;MV.hold=1;MV.yv=0});
 addEventListener('pointermove',v=>{if(v.pointerId!==id)return;const[x]=xy(v),d=x-lx;lx=x;mv+=Math.abs(d);MV.yaw-=d*.006;MV.yv=lerp(MV.yv,-d*.36,.4)});
 const up=v=>{if(v.pointerId!==id)return;id=null;MV.hold=0;if(mv<9){MV.yv=0;MV.tap(x0,y0)}};addEventListener('pointerup',up);addEventListener('pointercancel',up)}
