// Low-poly builder, fighter skeletons, cloth ropes, weapons and the two giant spirits.
const V3=THREE.Vector3,PI=Math.PI,TAU=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=t=>{t=clamp(t);return t*t*(3-2*t)};
const R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
// LXS: whose colours are being used right now (see lubu5.js)
let LXS=null,LXF=h=>h,LXK=k=>k,XXK=k=>k;const LXV={};
const lin=h=>new THREE.Color(LXS&&typeof h=='string'?LXF(h):h).convertSRGBToLinear();
let SKM=null;const lc=h=>lin(SKM?SKM(h):h);
let _s=7;const sr=()=>{_s=(_s*16807)%2147483647;return _s/2147483647};
const gr0=c=>Array.isArray(c)?c[0]:c;
class GB{
  constructor(){this.p=[];this.c=[];this.q=[];this.g_=[];this.sm=TOON.sm}
  add(g,col,pos=[0,0,0],rot=[0,0,0],scl=[1,1,1],jit=.07){
    if(typeof scl=='number')scl=[scl,scl,scl];
    g=g.index?g.toNonIndexed():g.clone();if(this.sm)jit=0;else jit*=.5;const kk=TOON.mp?1+(sr()-.5)*.12:1;
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(...pos),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),new V3(...scl)));
    const gk=TOON.mp?0:TOON.kind(gr0(col));const nn=g.attributes.normal,a=g.attributes.position,flip=scl[0]*scl[1]*scl[2]<0,gr=Array.isArray(col),c1=lc(gr?col[0]:col),c2=gr?lc(col[1]):null;
    for(let i=0;i<a.count;i+=3){const k=jit?1+(sr()-.5)*2*jit:kk;for(const o of flip?[0,2,1]:[0,1,2]){const y=a.getY(i+o);this.p.push(a.getX(i+o),y,a.getZ(i+o));this.q.push(nn.getX(i+o),nn.getY(i+o),nn.getZ(i+o));this.g_.push(gk);
      const t=gr?clamp((y-col[2])/(col[3]-col[2])):0,q=gr?c1.clone().lerp(c2,t):c1;this.c.push(q.r*k,q.g*k,q.b*k)}}
    return this}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));if(this.sm&&this.q.length==this.p.length)g.setAttribute('normal',new THREE.Float32BufferAttribute(this.q,3));else g.computeVertexNormals();const hn=TOON.hull(g.attributes.position.array,g.attributes.normal.array);if(this.pl)for(const[a,b]of this.pl)hn.fill(0,a,b);g.setAttribute('hn',new THREE.BufferAttribute(hn,3));if(this.g_.length*3==this.p.length&&!TOON.mp)g.setAttribute('gl',new THREE.BufferAttribute(new Uint8Array(this.g_),1));return g}
  // things painted on the skin: no ink line of their own
  plain(f){const a=this.p.length;f();(this.pl=this.pl||[]).push([a,this.p.length])}
  mesh(mat,sh=true){const m=new THREE.Mesh(this.geo(),mat||MAT.body);m.castShadow=sh;m.receiveShadow=true;return this.nl?m:TOON.line(m)}
}
const box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),cyl=(a,b,h,n=6,o=false)=>new THREE.CylinderGeometry(a,b,h,TOON.sm&&n>4?Math.max(Math.max(a,b)>.12?26:12,n):n,1,o),cone=(r,h,n=5)=>new THREE.ConeGeometry(r,h,TOON.sm?Math.max(8,n):n),
 ico=(r,d=0)=>{const g=new THREE.IcosahedronGeometry(r,TOON.mp?(r<.12?1:2):TOON.sm?(r<.05?1:3):d);if(TOON.sm){const p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i++)n[i]=p[i]/r}return g},oct=r=>new THREE.OctahedronGeometry(r),tor=(r,t,a=4,b=10,arc=TAU)=>new THREE.TorusGeometry(r,t,TOON.sm?Math.max(6,a):a,TOON.sm?Math.max(Math.round(26*arc/TAU)+2,b):b,arc);
const MAT={body:new THREE.MeshLambertMaterial({vertexColors:true}),glow:new THREE.MeshBasicMaterial({vertexColors:true}),cloth:null};if(TOON.lp)MAT.glow.onBeforeCompile=TOON.gem;
MAT.rope=new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide,shininess:0});
// spike from base point b to tip t
function spike(gb,b,t,r,col,n=4,flat=1){const B=new V3(...b),T=new V3(...t),d=T.clone().sub(B),L=d.length();const q=new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize()),e=new THREE.Euler().setFromQuaternion(q),m=B.add(T).multiplyScalar(.5);gb.add(cone(r,L,n),col,[m.x,m.y,m.z],[e.x,e.y,e.z],[1,1,flat])}
function tube(gb,a,b,r1,r2,col,n=6){const A=new V3(...a),B=new V3(...b),d=B.clone().sub(A),L=d.length();const q=new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize()),e=new THREE.Euler().setFromQuaternion(q),m=A.add(B).multiplyScalar(.5);gb.add(cyl(r2,r1,L,n),col,[m.x,m.y,m.z],[e.x,e.y,e.z])}

// ---------- fighters. Head faces +x. Limbs hang along -y from their joint, front is +x.
const LEG=[.45,.45],ARM=[.28,.27];
function headLian(){const g=new GB(),sk='#f3c6a4',hr=['#d42a33','#1d1320',-.12,.04];
  g.add(ico(.155,1),sk,[.012,-.005,0],[0,.3,0],[1,1.12,.94],.025);g.add(cone(.105,.15,5),sk,[.045,-.135,0],[PI,.6,0],[1,1,.95],.025);
  for(const s of[-1,1]){g.add(box(.012,.05,.052),'#fffaf2',[.147,-.012,s*.062],[0,-s*.36,0],1,0);g.add(box(.016,.05,.026),'#e2461a',[.15,-.012,s*.057],[0,-s*.36,0],1,0);g.add(box(.018,.03,.012),'#1a0508',[.152,-.012,s*.056],[0,-s*.36,0],1,0);
    g.add(box(.022,.016,.075),'#1a0a12',[.146,.022,s*.066],[s*.35,-s*.36,0],1,0);g.add(box(.02,.012,.04),'#d2202c',[.125,.006,s*.105],[s*.6,-s*.6,0],1,0);g.add(box(.026,.018,.075),'#1d1320',[.142,.06,s*.062],[s*.32,-s*.36,0],1,0)}
  g.add(cone(.016,.04,4),'#e2a988',[.166,-.05,0],[0,0,-.25],1,0);g.add(box(.012,.01,.045),'#7a2a30',[.142,-.1,0],[0,0,0],1,0);
  for(let i=-2;i<=2;i++)g.add(oct(.02),'#ff2f2f',[.15-Math.abs(i)*.004,.085+(.02-Math.abs(i)*.007),i*.02],[i*.35,0,0],[.5,1.5,.6],0);
  g.add(ico(.178,1),['#2a1624','#1d1320',-.1,.1],[-.028,.045,0],[0,0,0],[1,1,1.02],.09);
  const sp=[[.08,.15,.1,.2,.02,.13,.06],[.08,.15,-.1,.2,.02,-.13,.06],[.1,.17,.04,.215,.06,.06,.045],[.1,.17,-.04,.215,.06,-.06,.045],[.04,.08,.15,.1,-.17,.17,.055],[.04,.08,-.15,.1,-.17,-.17,.055],[-.02,.05,.16,.0,-.2,.2,.07],[-.02,.05,-.16,.0,-.2,-.2,.07],[-.13,.02,.09,-.22,-.24,.12,.09],[-.13,.02,-.09,-.22,-.24,-.12,.09],[-.15,.04,0,-.28,-.2,0,.1],[-.12,.14,.05,-.27,.12,.08,.08],[-.12,.14,-.05,-.27,.12,-.08,.08],[0,.2,.05,-.08,.32,.07,.07],[0,.2,-.05,-.08,.32,-.07,.07],[.06,.2,0,.06,.31,0,.06],[-.1,.17,0,-.24,.26,0,.08]];
  for(const s of sp)spike(g,s.slice(0,3),s.slice(3,6),s[6],hr,4);
  for(const s of[-1,1]){const x=-.03,y=.215,z=s*.135;g.add(ico(.072,1),'#241824',[x,y,z],[0,0,0],1,.12);g.add(tor(.05,.018,4,7),'#d8222e',[x,y-.045,z-s*.012],[PI/2+s*.5,0,0],1);spike(g,[x,y+.03,z],[x-.05,y+.17,z+s*.05],.04,['#241824','#d42a33',y,y+.17]);spike(g,[x,y+.02,z+s*.02],[x+.03,y+.12,z+s*.1],.03,['#241824','#d42a33',y,y+.12])}
  return g}
function headHeng(){const g=new GB(),sk='#dc9a68',hr=['#5a2412','#c0672e',-.12,.2];
  g.add(ico(.155,1),sk,[.012,-.005,0],[0,.3,0],[1,1.1,.98],.025);g.add(cone(.115,.15,5),sk,[.04,-.13,0],[PI,.6,0],[1,1,1],.025);
  for(const s of[-1,1]){g.add(box(.012,.044,.05),'#fff8e8',[.147,-.012,s*.062],[0,-s*.36,0],1,0);g.add(box(.016,.044,.026),'#ffb81c',[.15,-.012,s*.057],[0,-s*.36,0],1,0);g.add(box(.018,.036,.009),'#1a0a04',[.152,-.012,s*.056],[0,-s*.36,0],1,0);
    g.add(box(.022,.016,.075),'#241008',[.146,.018,s*.066],[s*.3,-s*.36,0],1,0);g.add(box(.026,.018,.078),'#6a2c14',[.143,.055,s*.064],[s*.34,-s*.36,0],1,0);g.add(box(.012,.012,.045),'#b0381c',[.13,-.055,s*.085],[0,-s*.5,0],1,0);
    g.add(cone(.04,.09,4),sk,[-.01,0,s*.165],[s*1.2,0,0],[1,1,.5]);
    spike(g,[0,.0,s*.15],[.02,-.2,s*.19],.06,hr);spike(g,[-.06,.02,s*.14],[-.12,-.22,s*.17],.07,hr);g.add(cone(.006,.02,3),'#fff',[.147,-.108,s*.02],[PI,0,0],1,0)}
  g.add(cone(.018,.035,4),'#c07e50',[.166,-.05,0],[0,0,-.2],1,0);g.add(box(.012,.01,.06),'#6a2420',[.142,-.098,.005],[.18,0,0],1,0);
  g.add(ico(.17,1),['#7a3416','#9a4a20',-.1,.12],[-.035,.05,0],[0,0,0],[1,1,1.02],.1);
  const sp=[[.08,.12,.06,.04,.36,.07,.075],[.08,.12,-.06,.04,.36,-.07,.075],[.09,.13,0,.1,.38,0,.07],[0,.17,.08,-.12,.4,.1,.085],[0,.17,-.08,-.12,.4,-.1,.085],[-.04,.18,0,-.18,.43,0,.09],[-.1,.12,.08,-.32,.3,.14,.09],[-.1,.12,-.08,-.32,.3,-.14,.09],[-.14,.08,0,-.4,.22,0,.1],[-.13,.02,.08,-.38,.06,.15,.09],[-.13,.02,-.08,-.38,.06,-.15,.09],[-.14,-.03,0,-.36,-.12,0,.1],[-.1,-.04,.1,-.27,-.2,.13,.08],[-.1,-.04,-.1,-.27,-.2,-.13,.08],[.05,.12,.12,0,.3,.19,.07],[.05,.12,-.12,0,.3,-.19,.07]];
  for(const s of sp)spike(g,s.slice(0,3),s.slice(3,6),s[6],hr,4);
  spike(g,[.07,.16,.03],[-.02,.41,.05],.04,'#f6e6cc');spike(g,[.07,.16,-.03],[-.02,.41,-.05],.04,'#f6e6cc');
  g.add(tor(.168,.016,4,14),'#ffc93c',[-.008,.088,0],[PI/2,.12,0],[1,1,1],.12);g.add(oct(.035),'#fff0a8',[.165,.1,0],[0,0,0],[.5,1.2,.8],0);
  return g}
function limb(L,r1,r2,c1,ex){const g=new GB();g.add(cyl(r1,r2,L,6),c1,[0,-L/2,0]);g.add(ico(r1*1.02),c1,[0,0,0]);ex&&ex(g);return g}
function partsLH(id){const li=id=='lian',P={};let g;
  P.head=li?headLian():headHeng();
  g=P.chest=new GB(); // origin at neck base, hangs down
  const c=li?'#4a1826':'#2b4480',d=li?'#2a0f1a':'#1c2c58',au='#eab03a',sk=li?'#f3c6a4':'#dc9a68';
  g.add(cyl(.17,.13,.24,7),c,[0,-.14,0],[0,.2,0],[.82,1,1.18]);g.add(cyl(.13,.115,.16,7),d,[0,-.33,0],[0,.2,0],[.85,1,1.1]);
  g.add(cyl(.05,.06,.12,6),sk,[0,.03,0]);
  for(const s of[-1,1]){g.add(box(.02,.3,.028),au,[.128,-.16,s*.05],[s*.28,0,-.1],1);g.add(ico(li?.085:.1),c,[0,-.055,s*.185],[0,0,0],[1,1,.95])}
  g.add(cone(.055,.16,3),sk,[.118,-.1,0],[PI,PI/2,.1],[.6,1,1],0);
  if(li){g.add(tor(.105,.05,5,9),'#dd2430',[.0,.035,0],[PI/2,0,0],[1,1,.95],.12);g.add(tor(.09,.035,5,8),'#a81523',[.03,-.0,0],[PI/2,.35,0]);g.add(oct(.04),au,[.145,-.2,0],[0,0,0],[.5,1.3,1])}
  else{for(let i=0;i<13;i++){const a=i/13*TAU;spike(g,[Math.cos(a)*.1,.0,Math.sin(a)*.13],[Math.cos(a)*.23,.05-.05*(i%2),Math.sin(a)*.3],.075,['#d8b48e','#fff3dc',-.04,.08],4)}
    for(const s of[-1,1]){g.add(cone(.13,.13,5),au,[0,-.01,s*.235],[s*1.0,0,0],[1,1,1]);g.add(oct(.035),'#c93020',[.06,-.02,s*.26])}}
  g=P.hips=new GB();g.add(cyl(.125,.135,.16,7),li?'#2c2033':'#1d2848',[0,0,0],[0,.2,0],[.88,1,1.08]);g.add(tor(.128,.034,4,9),li?'#dd2430':'#ffc23a',[0,.07,0],[PI/2,0,0],[.95,1.12,1]);
  if(li)for(let i=0;i<7;i++){const a=i/7*TAU+.2;g.add(cone(.085,.3,4),['#ff9a56','#c81d2b',-.22,0],[Math.cos(a)*.15,-.1,Math.sin(a)*.17],[Math.sin(a)*.32+PI,-a,-Math.cos(a)*.32],[1,1,.35])}
  else{for(let i=0;i<9;i++){const a=i/9*TAU;g.add(cone(.07,.3,3),i%2?'#ef9226':'#d97a16',[Math.cos(a)*.145,-.1,Math.sin(a)*.17],[Math.sin(a)*.3+PI,-a,-Math.cos(a)*.3],[1,1,.4]);g.add(box(.012,.025,.07),'#3a1808',[Math.cos(a)*.165,-.07,Math.sin(a)*.19],[Math.sin(a)*.3,-a,-Math.cos(a)*.3],1,0)}}
  // arms: A = weapon arm on the camera side
  const por='#f5f1ea',cr='#f0a51e';
  P.uaA=limb(ARM[0],.058,.046,li?por:'#2b4480',g=>{if(li){g.add(box(.012,.1,.014),cr,[.045,-.1,.03],[0,0,.5],1,0);g.add(box(.012,.08,.014),cr,[.03,-.18,.04],[0,0,-.6],1,0)}});
  P.uaB=limb(ARM[0],.056,.045,li?sk:'#2b4480');
  P.faA=limb(ARM[1],.048,.036,li?por:sk,g=>{if(li){g.add(box(.012,.12,.014),cr,[.036,-.09,.02],[0,0,-.45],1,0);g.add(box(.012,.07,.014),cr,[.02,-.17,.032],[0,0,.7],1,0)}else g.add(cyl(.058,.046,.14,6),au,[0,-.15,0]);g.add(ico(.052),li?por:sk,[0,-ARM[1]-.01,0],[0,0,0],[1,1.1,.8])});
  P.faB=limb(ARM[1],.047,.036,sk,g=>{g.add(cyl(.056,.044,.15,6),li?'#c81d2b':au,[0,-.15,0]);if(li)g.add(tor(.05,.008,3,6),au,[0,-.08,0],[PI/2,0,0]);g.add(ico(.05),sk,[0,-ARM[1]-.01,0],[0,0,0],[1,1.1,.8])});
  const pt=li?'#352740':'#223262';P.thA=limb(LEG[0],.1,.082,pt);P.thB=limb(LEG[0],.1,.082,pt);
  const shin=()=>{const g=new GB();g.add(cyl(.09,.072,.2,6),pt,[0,-.09,0]);g.add(ico(.088),pt);g.add(cyl(.056,.044,.27,6),li?'#e9e0e6':'#eab03a',[0,-.3,0]);if(li)for(let i=0;i<3;i++)g.add(tor(.052,.008,3,6),'#a79bb0',[0,-.21-i*.075,0],[PI/2,.2,0]);else g.add(cone(.05,.12,4),'#c93020',[.045,-.24,0],[0,0,-.15],[.5,1,1]);return g};P.shA=shin();P.shB=shin();
  const foot=()=>{const g=new GB();g.add(box(.23,.075,.1),li?'#dca63e':'#d99a22',[.055,-.02,0]);g.add(cone(.05,.1,4),li?'#dca63e':'#d99a22',[.2,-.012,0],[0,0,-PI/2],[.8,1,1]);g.add(box(.25,.022,.108),'#5a3412',[.06,-.058,0]);return g};P.ftA=foot();P.ftB=foot();
  return P}
function spearGB(){const g=new GB();g.add(cyl(.017,.017,1.75,6),'#7a1826',[.05,0,0],[0,0,PI/2]);for(const x of[-.8,-.3,.35,.86])g.add(cyl(.026,.026,.05,6),'#eab03a',[x,0,0],[0,0,PI/2]);
  g.add(cone(.055,.42,4),['#ff9a3a','#fff4d6',-.03,.05],[1.16,0,0],[0,0,-PI/2],[1,1,.3]);g.add(cone(.05,.16,4),'#ffcf6a',[.97,.06,0],[0,0,-.9],[1,1,.35]);g.add(cone(.05,.16,4),'#ffcf6a',[.97,-.06,0],[0,0,PI+.9],[1,1,.35]);
  for(let i=0;i<6;i++){const a=i/6*TAU;spike(g,[.9,0,0],[.8,-.16+.03*Math.cos(a),.05*Math.sin(a)],.02,'#e0232f',3)}return g}
function staffMid(){const g=new GB();g.add(cyl(.024,.024,1.5,6),'#33202e',[0,0,0],[0,0,PI/2]);for(let i=-3;i<=3;i++)g.add(box(.1,.012,.05),'#ff9d2a',[i*.19,0,0],[0,0,0],1,0);return g}
function staffEnd(){const g=new GB();g.add(cyl(.038,.038,.24,7),'#ffc93c',[.1,0,0],[0,0,PI/2],1,.12);g.add(cyl(.044,.044,.03,7),'#c93020',[-.03,0,0],[0,0,PI/2]);g.add(cyl(.044,.044,.03,7),'#fff0a8',[.21,0,0],[0,0,PI/2]);return g}
function wheel(){const g=new GB();g.add(tor(.15,.018,4,12),'#ffd968',[0,0,0],[0,0,0],1,0);for(let i=0;i<8;i++){const a=i/8*TAU;spike(g,[Math.cos(a)*.15,Math.sin(a)*.15,0],[Math.cos(a+.55)*.27,Math.sin(a+.55)*.27,0],.045,['#ff5a14','#ffb52e',-.2,.2],3,.4)}return g}
// verlet cloth / tail in world space
class Rope{
  constructor(scene,n,seg,w,c1,c2,round){this.n=n;this.seg=seg;this.w=w;this.round=round;this.pt=[];for(let i=0;i<n;i++)this.pt.push({p:new V3(),o:new V3()});const k=round?5:2;this.k=k;
    const g=this.g=new THREE.BufferGeometry(),pos=new Float32Array(n*k*3),col=new Float32Array(n*k*3),ix=[];const a=lc(c1),b=lc(c2);
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){const q=a.clone().lerp(b,round?(i%2?.5:0)+(i>n-3?.5:0):(i%3==1?.6:i/n*.7)),o=(i*k+j)*3;col[o]=q.r;col[o+1]=q.g;col[o+2]=q.b}
    for(let i=0;i<n-1;i++)for(let j=0;j<(round?k:1);j++){const a=i*k+j,b=i*k+(j+1)%k,c=a+k,d=b+k;ix.push(a,c,b,b,c,d)}
    g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));this.nr=new Float32Array(n*k*3);g.setAttribute('normal',new THREE.BufferAttribute(this.nr,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(ix);this.m=new THREE.Mesh(g,MAT.rope);this.m.frustumCulled=false;this.m.castShadow=true;scene.add(this.m);this.init=false}
  step(dt,anchor,dir,wind,side,floor=0.02){const P=this.pt;if(!this.init||P[0].p.distanceTo(anchor)>1.6){P.forEach((q,i)=>{q.p.copy(anchor).addScaledVector(dir,i*this.seg);q.o.copy(q.p)});this.init=true}
    dt=Math.min(dt,.033);const t=performance.now()*.001;
    for(let i=1;i<this.n;i++){const q=P[i],vx=(q.p.x-q.o.x)*.93,vy=(q.p.y-q.o.y)*.93,vz=(q.p.z-q.o.z)*.9;q.o.copy(q.p);const u=i/this.n,f=Math.sin(t*5.5-i*.75+this.seg*40)*2.6*u;q.p.x+=vx+(wind.x+dir.x*(this.round?7:3)*(1-u))*dt*dt*1.0;q.p.y+=vy+((this.round?-1+9*u*Math.sin(u*2.4):-4.5)+wind.y+f*1.5+dir.y*4*(1-u))*dt*dt;q.p.z+=vz+(wind.z+f)*dt*dt}
    P[0].p.copy(anchor);const d=new V3();for(let it=0;it<4;it++)for(let i=1;i<this.n;i++){d.subVectors(P[i].p,P[i-1].p);const L=d.length()||1e-4;d.multiplyScalar((L-this.seg)/L);if(i==1)P[i].p.sub(d);else{d.multiplyScalar(.5);P[i].p.sub(d);P[i-1].p.add(d)}if(this.col&&it>1&&i>1)SOLID.rope(P[i].p,this.col,this.w);if(P[i].p.y<floor)P[i].p.y=floor}
    P[0].p.copy(anchor);const A=this.g.attributes.position.array,T=new V3(),S=new V3(),U=new V3();
    for(let i=0;i<this.n;i++){T.subVectors(P[Math.min(i+1,this.n-1)].p,P[Math.max(0,i-1)].p).normalize();const u=i/(this.n-1);
      if(this.round){S.crossVectors(T,side).normalize();U.crossVectors(S,T);const r=this.w*(1-.35*u)*(i==this.n-1?.15:1);for(let j=0;j<this.k;j++){const a=j/this.k*TAU,o=(i*this.k+j)*3,c=Math.cos(a)*r,s=Math.sin(a)*r,p=P[i].p;A[o]=p.x+S.x*c+U.x*s;A[o+1]=p.y+S.y*c+U.y*s;A[o+2]=p.z+S.z*c+U.z*s}}
      else{S.set(0,1,0).addScaledVector(side,.9*Math.sin(i*.8+t*3));S.crossVectors(T,S).cross(T).normalize();const r=this.w*(.55+.45*Math.sin(u*2.6+.3))*(i==this.n-1?.5:1),p=P[i].p,o=i*6;A[o]=p.x+S.x*r;A[o+1]=p.y+S.y*r;A[o+2]=p.z+S.z*r;A[o+3]=p.x-S.x*r;A[o+4]=p.y-S.y*r;A[o+5]=p.z-S.z*r}}
    const M=this.nr,K=this.k;for(let i=0;i<this.n;i++){const p=P[i].p;if(this.round){for(let j=0;j<K;j++){const o=(i*K+j)*3,x=A[o]-p.x,y=A[o+1]-p.y,z=A[o+2]-p.z,l=Math.hypot(x,y,z)||1;M[o]=x/l;M[o+1]=y/l;M[o+2]=z/l}}else{T.subVectors(P[Math.min(i+1,this.n-1)].p,P[Math.max(0,i-1)].p);const o=i*6;S.set(A[o]-A[o+3],A[o+1]-A[o+4],A[o+2]-A[o+5]);U.crossVectors(T,S).normalize();if(U.z<0)U.negate();for(const q of[o,o+3]){M[q]=U.x;M[q+1]=U.y;M[q+2]=U.z}}}this.g.attributes.normal.needsUpdate=true;this.g.attributes.position.needsUpdate=true}
  kill(){this.m.parent&&this.m.parent.remove(this.m);this.g.dispose()}
}
// ---------- pose = flat numbers so that any two can be blended
const F=['hx','hy','ln','tw','hd','ax','ay','az','bx','by','bz','fax','fay','faz','fbx','fby','fbz','wa','wy','g','sp','fl','wl','wb'];
const pose=o=>{const r={};for(const k of F)r[k]=o[k]||0;return r};
const mk=(base,o)=>({...base,...o});
const mixP=(o,a,b,t)=>{for(const k of F)o[k]=a[k]+(b[k]-a[k])*t;return o};
const E3=(a,f,t)=>a; // reserved
const ez={o:t=>1-Math.pow(1-t,3),i:t=>t*t*t,s:sm,l:t=>t,b:t=>{t-=1;return t*t*(2.4*t+1.4)+1}};
const SL=pose({hy:.83,ln:.14,tw:.8,ax:-.16,ay:-.33,az:.24,fax:-.36,faz:.13,fbx:.33,fbz:-.09,wa:.16,wy:-.1,g:.5});
const SH=pose({hy:.8,ln:.2,tw:.85,hd:-.08,ax:-.2,ay:-.2,az:.25,bx:.34,by:-.14,bz:.1,fax:-.38,faz:.15,fbx:.34,fbz:-.09,wa:2.55,wy:.12});
class Rig{
  constructor(scene,id,skin){const lx_=LXS;LXS=0;this.skin=skin||null;this.id=id;this.scene=scene;const BD=skin&&skin.body&&window.BODY_&&BODY_[skin.body],D=BD?{...defOf(id),...BD}:defOf(id),li=id=='lian';this.D=D;SKM=skin&&skin.map?skinMap(skin.map):null;this.base=D.base;this.sc=D.sc||1;this.cur={...this.base};this.root=new THREE.Group();this.piv=new THREE.Group();this.root.add(this.piv);scene.add(this.root);
    this.mat=MAT.body.clone();if(TOON.lp){this.mat.defines={...this.mat.defines,CK:''};this.mat.userData.ca=Array.from({length:12},()=>new THREE.Vector4())}this.n={};const p=this.gp=D.parts(id,skin);for(const k in p){const m=p[k].mesh(this.mat);this.n[k]=m;this.piv.add(m)}
    this.n.head.scale.setScalar((D.hs||1.24)*(TOON.lp?/^rb/.test(id)?1.02:1.17:1));this.lq=TOON.lp?.72:1;if(TOON.lp){const n=this.n,f=D.boss?1:1;for(const k of['thA','thB','shA','shB'])if(n[k])n[k].scale.set(1.26,.75,1.26);for(const k of['faA','faB'])if(n[k])n[k].scale.set(D.la||1.12,1,D.la||1.12);for(const k of['uaA','uaB'])if(n[k])n[k].scale.set(D.la||1.06,1,D.la||1.06);for(const k of['ftA','ftB'])if(n[k])n[k].scale.set(1.34,1.2,1.42)}this.w=new THREE.Group();this.piv.add(this.w);if(TOON.lp){SOLID.init(this);if(p.head.fc)MOOD.init(this,p.head.fc)}
    if(D.build)D.build(this);
    else if(li){this.w.add(spearGB().mesh(this.mat));this.tip=1.36;this.wh=[0,1].map(()=>{const m=wheel().mesh(MAT.glow,false);m.visible=false;this.piv.add(m);return m});const rg=new GB();rg.add(tor(.36,.022,5,18,TAU*.88),'#ffcf4a',[0,0,0],[0,0,.5],1,.12);this.ring=rg.mesh(this.mat);this.piv.add(this.ring)}
    else if(id=='heng'){this.mid=staffMid().mesh(this.mat);this.e1=staffEnd().mesh(this.mat);this.e2=staffEnd().mesh(this.mat);this.w.add(this.mid,this.e1,this.e2);this.tip=.98}
    else{D.weapon&&this.w.add(D.weapon().mesh(this.mat));this.tip=D.tip||1;if(D.weapon2){this.w2=new THREE.Group();this.w2.add(D.weapon2().mesh(this.mat));this.piv.add(this.w2)}}
    if(skin&&skin.deco){const o=this.orb;DECO[skin.deco](this);const d=this.orb;if(o&&d!==o)this.orb=(q,dt)=>{o(q,dt);d(q,dt)}}
    this.len=1;this.thick=1;this.face=1;this.flash=0;this.wheels=0;
    this.rc=D.ropes||[];if(this.lsk!==undefined){SKM=null;LXS=this.lsk}this.ropes=this.rc.map(r=>r[5]=='P'||r[5]=='T'?new(r[5]=='T'?GTail:Plume)(scene,r[0],r[1],r[2],r[3],r[4],this.pm||(this.pm=new THREE.MeshLambertMaterial({}))):new Rope(scene,r[0],r[1],r[2],r[3],r[4],r[5]));SKM=null;
    this.tipW=new V3();this.midW=new V3();this.headW=new V3();this.chestW=new V3();LXS=lx_}
  bone(m,a,b,hint){const y=_a.subVectors(a,b).normalize(),z=_b.crossVectors(hint,y);if(z.lengthSq()<1e-6)z.set(0,0,1);z.normalize();const x=_c.crossVectors(y,z);_m.makeBasis(x,y,z);m.quaternion.setFromRotationMatrix(_m);m.position.copy(a)}
  ik(S,T,l1,l2,pole,E){const d=_d.subVectors(T,S);let L=d.length();const mx=(l1+l2)*.999;if(L>mx){d.multiplyScalar(mx/L);T.copy(S).add(d);L=mx}L=Math.max(L,.05);d.normalize();const a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a));const p=_e.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();E.copy(S).addScaledVector(d,a).addScaledVector(p,h)}
  apply(p,x,y,face,dt,o={}){
    const n=this.n;this.root.position.set(x,y,o.z||0);this.root.scale.set(face*this.sc,this.sc,this.sc);this.face=face;const lq=this.lq||1,py=p.hy*lq+.06;this.piv.position.set(p.hx,py,0);const wt=G.state=='title'&&!this.lt_&&!MV.on&&!HV.on&&!CUT.on&&!SKL.on&&!UNL.on?-.52:0;this.ht=lerp(this.ht||0,wt,1-Math.exp(-(dt||0)*8));this.piv.rotation.set(0,p.sp+(wt||Math.abs(this.ht)>.02?this.ht:0),p.fl,'ZYX');
    // everything below is relative to the hips
    const H=_h.set(0,0,0),cl=Math.cos(p.ln),sl=Math.sin(p.ln);const C=_ch.set(sl*.46,cl*.46,0);
    _qy.setFromAxisAngle(YA,-p.tw);_qz.setFromAxisAngle(ZA,-p.ln);n.chest.position.copy(C);n.chest.quaternion.copy(_qz).multiply(_qy);
    n.hips.quaternion.setFromAxisAngle(ZA,-p.ln*.35).multiply(_q2.setFromAxisAngle(YA,-p.tw*.55));n.hips.position.set(0,.02,0);
    n.head.position.set(C.x+sl*.17+.015,C.y+cl*(lq<1?.205:.17)+.05,0);n.head.quaternion.setFromAxisAngle(ZA,-p.ln*.45-p.hd+(lq<1?(this.lkz||0)+.022*Math.sin(performance.now()*.0011+this.sc*9):0)).multiply(_q2.setFromAxisAngle(YA,-p.tw*.42-.36+(lq<1?.035*Math.sin(performance.now()*.0007+this.sc*5):0)));
    const hh=py;const jA=_ja.set(0,-.03,.09).applyQuaternion(n.hips.quaternion),jB=_jb.set(0,-.03,-.09).applyQuaternion(n.hips.quaternion);
    const fA=_fa.set((p.fax-p.hx)*(lq<1?.88:1),p.fay+.07-hh,p.faz),fB=_fb.set((p.fbx-p.hx)*(lq<1?.88:1),p.fby+.07-hh,p.fbz);
    this.ik(jA,fA,LEG[0]*lq,LEG[1]*lq,_p1.set(1,.1,.35),_ka);this.ik(jB,fB,LEG[0]*lq,LEG[1]*lq,_p1.set(1,.1,-.15),_kb);
    this.bone(n.thA,jA,_ka,XA);this.bone(n.shA,_ka,fA,XA);this.bone(n.thB,jB,_kb,XA);this.bone(n.shB,_kb,fB,XA);
    for(const[f,k,m,fy,z]of[[fA,_ka,n.ftA,p.fay,.45],[fB,_kb,n.ftB,p.fby,.05]]){m.position.copy(f);const up=clamp(fy*2.2+(o.air?.7:0));_v.subVectors(k,f);const a=Math.atan2(_v.x,_v.y);m.rotation.set(0,-z,-a*up-(up*.35))}
    const sA=_sa.set(0,-.05,.2).applyQuaternion(n.chest.quaternion).add(C),sB=_sb.set(0,-.05,-.2).applyQuaternion(n.chest.quaternion).add(C);
    const dir=_dir.set(Math.cos(p.wa)*Math.cos(p.wy),Math.sin(p.wa),Math.cos(p.wa)*Math.sin(p.wy));
    const hA=_ha.set(C.x+p.ax,C.y+p.ay,p.az),SO=this.so;if(SO){SOLID.caps(this,C,sA,sB);SOLID.weapon(this,hA,dir,SO.lo,SO.hi,SO.pA,dt)}this.ik(sA,hA,ARM[0],ARM[1]+.02,_p1.set(-.5,-1,.35),_ea);
    const hB=_hb.set(C.x+p.bx,C.y+p.by,p.bz);if(p.g){const k=Math.min(1,Math.abs(p.g)*4);_v.copy(hA).addScaledVector(dir,p.g);hB.lerp(_v,k)}
    if(SO){SOLID.elbow(this,sA,hA,_ea,1);if(this.w2&&!p.g){_v3.set(Math.cos(p.wb),Math.sin(p.wb),0);SOLID.weapon(this,hB,_v3,SO.lo2,SO.hi2,SO.pB,dt)}else if(!p.g)SOLID.weapon(this,hB,XA,0,0,SO.pB,dt)}
    this.ik(sB,hB,ARM[0],ARM[1]+.02,_p1.set(-.3,-1,-.5),_eb);if(SO)SOLID.elbow(this,sB,hB,_eb,-1);
    this.bone(n.uaA,sA,_ea,XA);this.bone(n.faA,_ea,hA,XA);this.bone(n.uaB,sB,_eb,XA);this.bone(n.faB,_eb,hB,XA);
    this.w.position.copy(hA);_m.makeBasis(dir,_v.crossVectors(ZA,dir).normalize(),_v2.crossVectors(dir,_v));this.w.quaternion.setFromRotationMatrix(_m);
    if(this.mid){const L=this.len*(1+p.wl),T=this.thick;this.mid.scale.set(L,T,T);const off=this.off||0;this.mid.position.x=off;this.e1.position.x=.75*L+off;this.e1.scale.set(T,T,T);this.e2.position.x=-.75*L+off;this.e2.scale.set(-T,T,T);this.tip=.75*L+.22*T+off}
    if(this.w2){this.w2.position.copy(hB);const wb=p.wb;_dir.set(Math.cos(wb),Math.sin(wb),0);_m.makeBasis(_dir,_v.crossVectors(ZA,_dir).normalize(),_v2.crossVectors(_dir,_v));this.w2.quaternion.setFromRotationMatrix(_m)}
    if(this.wh){const s=this.wheels;this.wh.forEach((m,i)=>{m.visible=s>.03;m.position.copy(i?fB:fA);m.position.y-=.04;m.scale.setScalar(.2+s*.8);m.rotation.z-=dt*18});this.ring.position.copy(C).add(_v.set(-.17,-.12,-.02));this.ring.rotation.set(0,PI/2-.55,performance.now()*.0004,'YXZ')}
    if(this.flash>0){this.flash-=dt;this.mat.emissive.setRGB(1,1,1).multiplyScalar(clamp(this.flash*6,0,.26))}else this.mat.emissive.copy(this.em||BLK);
    this.root.updateMatrixWorld(true);if(this.so){SOLID.world(this);MOOD.tick(this,dt)}
    this.tipW.set(this.tip,0,0).applyMatrix4(this.w.matrixWorld);this.midW.set(this.tip*(this.mk||.68),0,0).applyMatrix4(this.w.matrixWorld);this.headW.set(0,0,0).applyMatrix4(n.head.matrixWorld);this.chestW.set(0,-.2,0).applyMatrix4(n.chest.matrixWorld);
    // hair lags behind the head and swings past it when the head stops
    {const U=this.mat.userData.sw;if(U&&dt>0){const h=this.hS||(this.hS={p:this.headW.clone(),o:new V3(),v:new V3()}),d=Math.min(dt,.04);TOON.tm.value=performance.now()*.001;_v.subVectors(this.headW,h.p);h.p.copy(this.headW);if(_v.lengthSq()>1)_v.set(0,0,0);_v.multiplyScalar(-.055/d).clampLength(0,.30);_v.x+=(o.wx||0)*.012-face*.012;h.v.addScaledVector(_v2.subVectors(_v,h.o),d*150).multiplyScalar(Math.exp(-d*9));h.o.addScaledVector(h.v,d).clampLength(0,TOON.lp?.15:.34);_q2.setFromRotationMatrix(_m.extractRotation(n.head.matrixWorld));U.value.copy(h.o).applyQuaternion(_q2.invert())}}
    // cloth
    const wd=this.wind||(this.wind=new V3());wd.set(-face*2.2+(o.wx||0),.9,.2);_side.set(0,0,1);
    const A=(m,x,y,z)=>new V3(x,y,z).applyMatrix4(m.matrixWorld);_dirw.set(-face*.9,.1,.15).normalize();
    this.rc.forEach((r,i)=>{const an=A(n[r[6]],r[7],r[8],r[9]),R_=this.ropes[i];if(r[10]=='back')R_.step(dt,an,_dirw,wd,_side);else if(r[10]=='low')R_.step(dt,an,_dirw,_v.copy(wd).setY(-.6),_side);else if(r[10]=='tail')R_.step(dt,an,_v2.set(-face,.12,.05).normalize(),_v.set(-face*.6+(o.wx||0)*.6,0,0),_side);else R_.step(dt,an,_v2.set(-face*.4,-.8,.2),wd,_side)});if(this.orb)this.orb(this,dt)
  }
  show(v){this.root.visible=v;this.ropes.forEach(r=>r.m.visible=v)}
  reset(){this.ropes.forEach(r=>r.init=false)}
  kill(){this.dead_=1;this.scene.remove(this.root);this.root.traverse(o=>{if(o.geometry&&o.isMesh&&!o.userData.ink)o.geometry.dispose()});if(this.mat){const i=this.mat.userData.ik;i&&i.dispose&&i.dispose();this.mat.dispose()}this.ropes.forEach(r=>r.kill())}
}
const _v3=new V3(),[_a,_b,_c,_d,_e,_h,_ch,_sa,_sb,_dir,_ha,_hb,_ea,_eb,_p1,_v,_v2,_ja,_jb,_fa,_fb,_ka,_kb,_side,_dirw]=Array.from({length:25},()=>new V3()),_m=new THREE.Matrix4(),_qy=new THREE.Quaternion(),_qz=new THREE.Quaternion(),_q2=new THREE.Quaternion(),XA=new V3(1,0,0),YA=new V3(0,1,0),ZA=new V3(0,0,1),BLK=new THREE.Color(0,0,0);

// Nothing goes through anything: the body as a few capsules (hips space), arms, weapons, cloth and hair keep outside them.
const SOLID={
  c1:new V3(),c2:new V3(),t:new V3(),u:new V3(),n:new V3(),p:new V3(),q:new V3(),
  // closest points of two segments
  seg(P,Q,A,B){const d1=this.t.subVectors(Q,P),d2=this.u.subVectors(B,A),rx=P.x-A.x,ry=P.y-A.y,rz=P.z-A.z,a=d1.lengthSq(),e=d2.lengthSq(),f=d2.x*rx+d2.y*ry+d2.z*rz;let s=0,t=0;
    if(a<1e-8)t=e<1e-8?0:clamp(f/e);else{const c=d1.x*rx+d1.y*ry+d1.z*rz;if(e<1e-8)s=clamp(-c/a);else{const b=d1.dot(d2),D=a*e-b*b;s=D>1e-7?clamp((b*f-c*e)/D):.5;t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a)}else if(t>1){t=1;s=clamp((b-c)/a)}}}
    this.c1.copy(P).addScaledVector(d1,s);this.c2.copy(A).addScaledVector(d2,t)},
  rad(m,y0,y1,q=.6){const a=m&&m.geometry.attributes.position;if(!a)return 0;const L=[];for(let i=0;i<a.count;i++){const y=a.getY(i);if(y>=y0&&y<=y1)L.push(Math.hypot(a.getX(i),a.getZ(i)))}if(!L.length)return 0;L.sort((x,y)=>x-y);return L[L.length*q|0]},
  init(r){const n=r.n,hs=n.head.scale.x,g=n.head.geometry.attributes,S=r.so={pA:new V3(),pB:new V3(),caps:[],lo:0,hi:0,lo2:0,hi2:0};
    S.rt=clamp(this.rad(n.chest,-.40,-.18,.45),.11,.24);S.rl=clamp(this.rad(n.thA,-.34,-.08)*n.thA.scale.x,.07,.17);S.rs=clamp(this.rad(n.shA,-.30,-.05)*n.shA.scale.x,.05,.15);S.rh=.165*hs;S.rf=clamp(this.rad(n.faA,-.2,-.04)*n.faA.scale.x,.035,.075);
    for(let i=0;i<9;i++)S.caps.push({a:new V3(),b:new V3(),r:0});
    // who gets out of the way of what: skirts of the legs, long hair and beards of the shoulders
    const put=(m,f)=>{const p=m.geometry.attributes.position,q=m.geometry.attributes.gl,A=new Float32Array(p.count);for(let i=0;i<p.count;i++)A[i]=f(p.getX(i),p.getY(i),p.getZ(i),q?q.getX(i):0);m.geometry.setAttribute('ck',new THREE.BufferAttribute(A,1))};
    if(n.hips)put(n.hips,(x,y)=>sm((-.03-y)/.09));put(n.head,(x,y,z,k)=>Math.abs(k-1)<.3?-sm((-.09-y)/.10):0)},
  late(r){const S=r.so,ex=(w,k)=>{let a=0,b=0;if(!w)return;const B=new THREE.Box3(),T=new THREE.Box3(),I=new THREE.Matrix4();w.updateMatrixWorld(true);I.copy(w.matrixWorld).invert();w.traverse(m=>{if(!m.isMesh||m.userData.ng||!m.material||m.material.isShaderMaterial||!m.geometry.attributes.position)return;T.setFromBufferAttribute(m.geometry.attributes.position);T.applyMatrix4(new THREE.Matrix4().multiplyMatrices(I,m.matrixWorld));B.union(T)});if(!B.isEmpty()){a=B.min.x;b=B.max.x}S['lo'+k]=clamp(a,-1.4,0);S['hi'+k]=clamp(b,0,1.9)};ex(r.w,'');ex(r.w2,2);S.ok=1},
  caps(r,C,sA,sB){const S=r.so,c=S.caps,H=r.n.head.position,k=(i,a,b,q)=>{c[i].a.copy(a);c[i].b.copy(b);c[i].r=q};if(!S.ok)this.late(r);
    k(0,_ja,_ka,S.rl);k(1,_ka,_fa,S.rs);k(2,_jb,_kb,S.rl);k(3,_kb,_fb,S.rs);this.p.set(C.x*.12,C.y*.12,0);this.q.set(C.x*.86,C.y*.86,0);k(4,this.p,this.q,S.rt);k(5,sA,sB,S.rt*.62);this.q.copy(H);this.q.y+=.01;k(6,this.q,this.q,S.rh)},
  // move a held thing (a segment through the hand) clear of head, body and thighs, always giving way toward the camera
  weapon(r,h,dir,lo,hi,P,dt){const S=r.so,c=S.caps,H=_w1.copy(h),bare=hi-lo<.2;for(let it=0;it<3;it++)for(const i of bare?_wB:_wA){const k=c[i],q=k.r+(bare?S.rf+.012:.040);_w2.copy(H).addScaledVector(dir,lo);_w3.copy(H).addScaledVector(dir,hi);this.seg(_w2,_w3,k.a,k.b);const n=this.n.subVectors(this.c1,this.c2),l=n.length();if(l>=q)continue;n.z+=.09;n.x+=.02;if(!bare)n.addScaledVector(dir,-n.dot(dir));const L=n.length();if(L<1e-3)n.set(0,0,1);else n.divideScalar(L);H.addScaledVector(n,Math.min(.2,q-l))}
    H.sub(h);if(H.lengthSq()>.0784)H.setLength(.28);P.lerp(H,dt>0?1-Math.exp(-dt*34):1);h.add(P)},
  // turn the elbow out of the ribs
  elbow(r,s,h,E,z){const S=r.so,k=S.caps[4];let w=0;for(const u of[0,.5]){_w1.copy(E).lerp(h,u);this.seg(_w1,_w1,k.a,k.b);const q=k.r+S.rf,l=_w2.subVectors(this.c1,this.c2).length();if(l<q)w=Math.max(w,(q-l)/q)}if(w>0){_w3.set(z>0?-.35:-.2,-.7,z*1.1).multiplyScalar(w*4).add(_w1.set(z>0?-.5:-.3,-1,z>0?.35:-.5));r.ik(s,h,ARM[0],ARM[1]+.02,_w3,E)}},
  world(r){const S=r.so,U=r.mat.userData.ca,M=r.piv.matrixWorld,k=r.sc;if(!S.ok)return;const col=S.col||(S.col=S.caps.slice(0,7).map(()=>({a:new V3(),b:new V3(),r:0})));for(let i=0;i<7;i++){const c=S.caps[i],w=col[i];w.a.copy(c.a).applyMatrix4(M);w.b.copy(c.b).applyMatrix4(M);w.r=c.r*k;if(i<6&&U&&U[0].isVector4){U[i*2].set(w.a.x,w.a.y,w.a.z,w.r+.016*k);U[i*2+1].set(w.b.x,w.b.y,w.b.z,0)}}for(const q of r.ropes)q.col=col},
  rope(p,col,w){for(let i=0;i<7;i++){const c=col[i];if(i==5)continue;this.seg(p,p,c.a,c.b);const n=this.n.subVectors(p,this.c2),l=n.length(),q=c.r+.02+Math.min(.05,w*.4);if(l<q){if(l<1e-3)n.set(0,0,1);else n.divideScalar(l);p.addScaledVector(n,q-l)}}}
};
const _w1=new V3(),_w2=new V3(),_w3=new V3(),_wA=[4,6,0,2],_wB=[4,6,0,2];

// ---------- giant spirits, about 6 m tall, face +x, origin on the ground behind their owner
class SpiritLH{
  constructor(scene,id){this.id=id;const g=this.g=new THREE.Group();this.mat=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.94,emissive:lin(id=='lian'?'#5a0c06':'#4a2a04')});this.gm=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.95});this.arms=[];
    const M=(b,m)=>{const q=b.mesh(m||this.mat,false);q.receiveShadow=false;return q};
    if(id=='lian'){const b=new GB();b.add(cyl(1.15,.72,1.5,8),['#5a0f1c','#c52a34',2,3.7],[0,3,0],[0,.2,0],[.75,1,1.15]);b.add(cyl(.7,.2,1.9,7),['#2a0510','#6a1220',.4,2.3],[0,1.35,0],[0,.2,0],[.8,1,1]);
      for(let i=0;i<9;i++){const a=i/9*TAU;b.add(cone(.42,1.4,4),['#ff9440','#b81c28',1.2,2.4],[Math.cos(a)*.7,1.75,Math.sin(a)*.85],[Math.sin(a)*.5+PI,-a,-Math.cos(a)*.5],[1,1,.35])}
      for(let i=-3;i<=3;i++)b.add(cone(.17,.62,4),'#ffe9b0',[.88,3.15-Math.abs(i)*.03,i*.13],[i*.42,0,-.12],[.4,1,.8],0);
      for(const s of[-1,1]){b.add(cone(.62,.7,5),'#f2ae3c',[0,3.75,s*1.15],[s*.95,0,0]);b.add(ico(.3),'#d8303a',[0,3.55,s*1.3])}
      const hd=(x,y,z,ry,k)=>{const q=new GB();q.add(ico(.52,1),'#f3a884',[0,0,0],[0,.3,0],[.95,1.2,.92],.04);q.add(cone(.36,.5,5),'#f3a884',[.12,-.52,0],[PI,.6,0]);for(const s of[-1,1]){q.add(box(.07,.09,.26),'#fffbe0',[.46,.03,s*.2],[s*.45,-s*.4,0],1,0);q.add(box(.1,.07,.32),'#4a0812',[.46,.15,s*.21],[s*.5,-s*.4,0],1,0);q.add(cone(.13,.7,4),'#f7c24c',[0,.75,s*.42],[s*.5,0,0])}q.add(oct(.13),'#fffbe0',[.5,.3,0],[0,0,0],[.5,1.7,.7],0);q.add(cone(.24,.85,5),['#ff6a3a','#ffe9b0',.4,1.3],[.1,.95,0]);for(let i=0;i<11;i++){const a=i/11*PI*1.3+PI*.35;spike(q,[Math.cos(a)*.35,.3,Math.sin(a)*.4],[Math.cos(a)*.95,.9+.5*sr(),Math.sin(a)*.85],.24,['#c81c1c','#ffae3a',.3,1.4])}const m=M(q);m.position.set(x,y,z);m.rotation.y=ry;m.scale.setScalar(k);g.add(m);return m};
      g.add(M(b));this.head=hd(.12,4.75,0,-.25,1);hd(-.12,4.6,.72,-1.35,.72);hd(-.12,4.6,-.72,1.35,.72);
      const h=new GB();h.add(tor(2.05,.12,5,26),'#ffc548',[0,0,0],[0,0,0],1,0);h.add(tor(1.72,.045,4,26),'#ff7a2a',[0,0,0],[0,0,0],1,0);for(let i=0;i<18;i++){const a=i/18*TAU;spike(h,[Math.cos(a)*2.1,Math.sin(a)*2.1,0],[Math.cos(a+.18)*3,Math.sin(a+.18)*3,0],.3,i%2?'#ff5a18':'#ffa030',3,.4)}this.halo=M(h,this.gm);this.halo.position.set(-.8,4.3,0);const hw=new THREE.Group();hw.position.copy(this.halo.position);hw.rotation.y=PI/2-.75;this.halo.position.set(0,0,0);hw.add(this.halo);g.add(hw);
      for(const s of[-1,1])for(let i=0;i<3;i++){const A=new THREE.Group(),up=new GB(),lo=new GB();up.add(cyl(.27,.2,1.25,6),'#c9333c',[.6,0,0],[0,0,-PI/2]);up.add(ico(.26),'#ffd05a',[1.25,0,0]);lo.add(cyl(.2,.26,1.2,6),'#f2ae3c',[.6,0,0],[0,0,-PI/2]);lo.add(ico(.34),'#e8494c',[1.35,0,0]);lo.add(box(.2,.3,.3),'#e8494c',[1.55,0,0]);const U=M(up),W=M(lo);const E=new THREE.Group();E.position.x=1.25;E.add(W);A.add(U,E);A.position.set(0,3.7-i*.5,s*1.05);g.add(A);this.arms.push({A,E,s,i})}}
    else{const b=new GB();b.add(cyl(1.75,1.1,1.7,8),['#4a2008','#9a4e14',1.9,3.7],[0,2.9,0],[0,.2,0],[.75,1,1.12]);b.add(cyl(1.05,.4,1.9,7),['#1c0b03','#5a2a0a',.2,2.1],[0,1.15,0],[0,.2,0],[.8,1,1]);
      for(const s of[-1,1]){b.add(cone(.95,.95,6),'#ffc63c',[-.05,3.75,s*1.6],[s*.8,0,0]);for(let i=0;i<4;i++)spike(b,[-.3+i*.2,3.7,s*1.8],[-.9+i*.55,4.3,s*(2.6+.2*(i%2))],.28,['#c06a1a','#ffe28a',3.6,4.4]);b.add(cyl(.75,.7,.35,6),'#ffd45a',[.55,3.3,s*.62],[0,0,PI/2-.2],[1,1,1])}
      b.add(ico(.36),'#d8371e',[1.15,3.0,0]);b.add(tor(.42,.09,4,8),'#fff0b0',[1.1,3.0,0],[0,PI/2,0]);for(let i=0;i<14;i++){const a=i/14*PI+PI/2;spike(b,[Math.cos(a)*.9,3.3,Math.sin(a)*1.4],[Math.cos(a)*1.9,3.9+.7*sr(),Math.sin(a)*2.1],.36,['#6a2c0a','#e8982a',3.2,4.5])}
      g.add(M(b));const q=new GB();q.add(ico(.72,1),'#e29a58',[0,0,0],[0,.3,0],[.95,1.08,1],.05);q.add(box(.55,.42,.72),'#ecb478',[.42,-.36,0],[0,0,-.08]);for(const s of[-1,1]){q.add(box(.1,.15,.34),'#fffbd0',[.63,.1,s*.27],[s*.42,-s*.35,0],1,0);q.add(box(.24,.16,.46),'#5a240a',[.6,.27,s*.27],[s*.45,-s*.35,0]);spike(q,[.68,-.5,s*.22],[.76,-.18,s*.25],.07,'#fff');q.add(oct(.07),'#2a0c04',[.71,-.14,s*.1])}q.add(box(.1,.12,.5),'#3a0a06',[.7,-.46,0],[0,0,0],1,0);
      for(let i=0;i<15;i++){const a=i/15*PI*1.4+PI*.3;spike(q,[Math.cos(a)*.5,0,Math.sin(a)*.6],[Math.cos(a)*1.25,.2+.5*Math.sin(i*2),Math.sin(a)*1.25],.32,['#8a3c10','#ffc04a',-.4,.8])}q.add(tor(.68,.12,4,12),'#ffd650',[0,.42,0],[PI/2,0,0]);for(let i=0;i<7;i++){const a=(i-3)*.42;spike(q,[Math.cos(a)*.65,.45,Math.sin(a)*.65],[Math.cos(a)*.72,i%2?.95:1.25,Math.sin(a)*.72],.16,'#ffe28a')}
      this.head=M(q);this.head.position.set(.35,4.55,0);this.head.rotation.y=-.35;g.add(this.head);
      for(const s of[-1,1]){const f=new GB();let p=[0,5.2,s*.35];for(let i=0;i<9;i++){const u=(i+1)/9,n=[-.4-u*2.6,5.2+Math.sin(u*2.5)*1.7,s*(.35+u*1.1)];tube(f,p,n,.1*(1-u*.7)+.02,.1*(1-u*.8)+.02,i%2?'#ffb030':'#d8371e',4);p=n}g.add(M(f))}
      for(const s of[-1,1]){const A=new THREE.Group(),up=new GB(),lo=new GB();up.add(cyl(.52,.4,1.6,7),'#a0531a',[.75,0,0],[0,0,-PI/2]);up.add(ico(.5),'#7a3a10',[1.6,0,0]);lo.add(cyl(.38,.48,1.4,7),'#ffc63c',[.75,0,0],[0,0,-PI/2]);lo.add(ico(.62),'#8a4312',[1.7,0,0]);lo.add(box(.5,.6,.7),'#9a4e18',[2.0,0,0]);const U=M(up),W=M(lo),E=new THREE.Group();E.position.x=1.6;E.add(W);A.add(U,E);A.position.set(.1,3.65,s*1.55);g.add(A);this.arms.push({A,E,s,i:0});
        if(s>0){const st=new THREE.Group(),m1=M(staffMid()),a=M(staffEnd()),b2=M(staffEnd());m1.scale.set(4.4,7,7);a.position.x=3.3;b2.position.x=-3.3;a.scale.set(5,7,7);b2.scale.set(-5,7,7);st.add(m1,a,b2);st.position.x=1.9;st.rotation.z=PI/2;E.add(st);this.st=st}}}
    const inn=new THREE.Group();while(g.children.length)inn.add(g.children[0]);inn.rotation.y=-.72;g.add(inn);g.visible=false;scene.add(g);this.t=0;this.k=0}
  update(dt,x,z,face,k,atk){const g=this.g;this.t+=dt;g.visible=k>.01;if(!g.visible)return;g.position.set(x,-3.2*(1-k)+Math.sin(this.t*2)*.06,z);g.scale.set(face*(.7+.3*k),.7+.3*k,.7+.3*k);this.mat.opacity=.94*k;this.gm.opacity=.95*k;if(this.halo)this.halo.rotation.z=this.t*.5;
    for(const a of this.arms){const t=this.t;if(this.id=='lian'){const ph=t*11+a.i*2.1+(a.s>0?0:1),p=atk?Math.pow(Math.max(0,Math.sin(ph)),2):0;a.A.rotation.set(0,-a.s*lerp(1.0-.12*a.i,.05,p),lerp(.55-a.i*.6+Math.sin(t*2+a.i)*.08,-.45+a.i*.12,p));a.E.rotation.set(0,a.s*lerp(.3,0,p),lerp(1.0-a.i*.2,0,p))}
      else{const s=a.s>0,ph=t*7.2,p=atk?(s?clamp(Math.sin(ph)*1.6,-1,1):-clamp(Math.sin(ph)*1.6,-1,1)):0;a.A.rotation.set(0,-a.s*(1.25-1.0*Math.abs(p)),(atk?p*1.0:-.35)+Math.sin(t*2)*.05);a.E.rotation.set(0,a.s*(atk?.3:.9),atk?.8-.6*Math.abs(p):1.0)}}
    this.head.rotation.z=Math.sin(this.t*2.3)*.05-(atk?.12:0)}
}
