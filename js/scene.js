// How a fighter arrives and how one goes: the stage work. What each of them does is written in scene2.js (everybody) and scene3.js (the legends).
// Both sides of a line run the same scene by the same clock; nothing here touches who wins.
//   SCS.i[id] = the way in, SCS.o[id] = the way out:  {T:seconds, cam:[[t0,t1,[angle,height,distance,lookY,x?],[same at t1]]..], step(S,t,dt)}
const SCS={i:{},o:{},
 key(f){if(f.xx)return'xaixu';if(f.lb)return'lubu';if(f.zy)return'zhao';if(f.god==2)return'heng_g';if(f.god==1)return'lian_g';if(f.xw)return'heng_x';if(f.xm)return'lian_x';return f.id},
 big:k=>/_|^lubu$|^xaixu$|^zhao$/.test(k)};
// ---------- pieces a body can be made of, or fall into
const SHS={
 petal:()=>{const g=new THREE.BufferGeometry(),p=[0,0,0, -.5,.55,.16, 0,1.1,.0, 0,0,0, 0,1.1,0, .5,.55,.16];g.setAttribute('position',new THREE.Float32BufferAttribute(p.map((v,i)=>i%3==1?v-.5:v),3));g.computeVertexNormals();return g},
 shard:()=>new THREE.TetrahedronGeometry(.62,0),
 leaf:()=>{const g=new THREE.PlaneGeometry(1.0,1.5).toNonIndexed();g.computeVertexNormals();return g},
 grain:()=>new THREE.OctahedronGeometry(.45,0),
 stone:()=>new THREE.IcosahedronGeometry(.58,0),
 star:()=>{const p=[];for(let i=0;i<4;i++){const a=i*PI/2,c=Math.cos,s=Math.sin;p.push(0,0,.1,c(a-.785)*.2,s(a-.785)*.2,0,c(a)*.8,s(a)*.8,0,0,0,.1,c(a)*.8,s(a)*.8,0,c(a+.785)*.2,s(a+.785)*.2,0)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g}};
const SBT={L:[],N:230,ob:new THREE.Object3D(),c:new THREE.Color(),
 get(sh,glow){let e=this.L.find(e=>!e.on&&e.sh==sh&&e.gl==!!glow);if(!e){const M=glow?new THREE.MeshBasicMaterial({side:THREE.DoubleSide,fog:false}):new THREE.MeshLambertMaterial({side:THREE.DoubleSide,flatShading:true,emissive:0x1c1218});const m=new THREE.InstancedMesh(SHS[sh](),M,this.N);m.frustumCulled=false;m.userData.ng=1;m.castShadow=false;sc.add(m);m.setColorAt(0,this.c);e={sh,gl:!!glow,m};this.L.push(e)}e.on=1;e.t=0;e.m.visible=true;return e},
 // points on the skin of a body, or of a few of its parts
 skin(r,n,parts){const M=[];r.piv.updateMatrixWorld(true);for(const k in r.n)if(!parts||parts.includes(k))r.n[k].traverse(o=>{if(o.isMesh&&o.geometry.attributes.color&&(o.material===r.mat||o.userData.sm0))M.push(o)});if(!parts||parts.includes('w'))r.w.traverse(o=>{if(o.isMesh&&o.geometry.attributes.color)M.push(o)});const W=M.map(o=>Math.sqrt(o.geometry.attributes.position.count)),S=W.reduce((a,b)=>a+b,0),L=[];if(!S)return L;
  for(let i=0;i<n;i++){let q=(i+.5)/n*S,j=0;while(j<M.length-1&&q>W[j]){q-=W[j];j++}const o=M[j],g=o.geometry.attributes,k=Math.floor(R(g.position.count)),v=new V3(g.position.getX(k),g.position.getY(k),g.position.getZ(k)).applyMatrix4(o.matrixWorld);L.push({p:v,c:[g.color.getX(k),g.color.getY(k),g.color.getZ(k)]})}return L},
 // P: points. o: {mode, shape, d, s, cols, glow, dir}
 go(P,o){const n=Math.min(P.length,GFX.lo>2?90:GFX.q?this.N:140);if(!n)return null;const e=this.get(o.shape||'shard',o.glow);e.o=o;e.n=n;e.d=o.d||1.4;e.Q=[];let lo=1e9,hi=-1e9;for(const q of P){lo=Math.min(lo,q.p.y);hi=Math.max(hi,q.p.y)}const step=P.length/n;
  for(let i=0;i<n;i++){const q=P[Math.floor(i*step)],h=clamp((q.p.y-lo)/Math.max(.01,hi-lo)),a=R(TAU);e.Q.push({p:q.p,h,a,r:R(),s:(o.s||.09)*R(.6,1.35),w:R(-7,7),v:o.mode=='burst'?[Math.cos(a)*R(.5,1)*(o.v||4),R(.2,1)*(o.vy??5),Math.sin(a)*R(.3,.8)*(o.v||4)*.7]:null,o0:(o.order=='up'?h:o.order=='down'?1-h:o.order=='x'?clamp(.5+(q.p.x-P[0].p.x)*.5*(o.dir||1)):R())*(o.lag??.5)});const C=o.cols?lin(o.cols[i%o.cols.length]):this.c.setRGB(...q.c);e.m.setColorAt(i,C)}
  e.m.instanceColor.needsUpdate=true;e.m.count=n;this.up(e,0);return e},
 up(e,dt){const t=e.t+=dt,o=e.o,O=this.ob,md=o.mode,D=o.dir||1,m=e.m;let live=0;for(let i=0;i<e.n;i++){const q=e.Q[i],p=q.p,L=e.d*(1-(o.lag??.5));let u=clamp((t-q.o0*e.d)/L),x=p.x,y=p.y,z=p.z,s=q.s,rx=q.a+t*q.w,ry=q.a*2+t*q.w*.7,rz=0;
   if(md=='gather'){const k=1-ez.s(u),a=q.a+k*(o.turn??5)*D;x+=Math.cos(a)*k*(o.r||2.6)*(.6+q.r*.7);z+=Math.sin(a)*k*(o.r||2.6)*.8;y+=k*((o.up??1.2)*(q.r-.2)+(o.from||0));s*=Math.min(1,u*6)*(u>.94?Math.max(0,(1-u)/.06):1)}
   else if(md=='burst'){const g=o.g??13;let vy=q.v[1],T=t-q.o0*e.d;if(T<0){s=0}else{x+=q.v[0]*T*(o.drag?1/(1+T*o.drag):1);z+=q.v[2]*T*(o.drag?1/(1+T*o.drag):1);y+=vy*T-.5*g*T*T;const f=q.s*.35;if(y<f&&g>0){const tl=(vy+Math.sqrt(Math.max(0,vy*vy+2*g*(p.y-f))))/g;y=f+Math.max(0,Math.sin(Math.min(1,(T-tl)/.28)*PI))*.10*(1-q.r);const x1=q.v[0]*tl,z1=q.v[2]*tl;x=p.x+x1+(x-p.x-x1)*.15;z=p.z+z1+(z-p.z-z1)*.15;rx=q.a;ry=q.a*2}s*=1-ez.i(clamp((t-(o.stay??e.d-.4))/.4))}}
   else if(md=='wind'){const k=u*u;x+=D*k*(o.w||7)*(.7+q.r*.6)+Math.sin(u*9+q.a)*.35*u;y+=k*(o.up??1.6)*(q.r*1.6-.3)+Math.sin(u*7+q.a*2)*.25*u;z+=Math.cos(q.a)*k*1.4;s*=u<=0?(o.pre?1:0):(1-ez.i(u))*Math.min(1,.5+u*5)}
   else if(md=='rise'){const a=q.a+u*(o.turn??4),k=ez.s(u);x+=Math.cos(a)*u*(o.r??.7);z+=Math.sin(a)*u*(o.r??.7);y+=k*(o.up??3.4)*(.6+q.r*.7);s*=u<=0?0:(1-ez.i(u))*Math.min(1,u*8)}
   else if(md=='pour'){const k=ez.i(u),R_=(o.r??.75)*Math.sqrt(q.r),fy=(o.pile??.34)*(1-Math.sqrt(q.r))+.03;x=lerp(p.x,(o.X??p.x)+Math.cos(q.a)*R_,ez.o(u));z=lerp(p.z,Math.sin(q.a)*R_*.8,ez.o(u));y=lerp(p.y,fy,k);if(u<=0)s=0;else if(u<1)s*=1;else{rx=q.a;ry=q.a}s*=1-ez.i(clamp((t-(o.stay??99))/.5))}
   else if(md=='orbit'){const a=q.a+t*(o.w||2.2)*D,k=Math.min(1,t*2.5)*clamp((e.d-t)/.45),rr=(o.r||1.1)*(.75+q.r*.6)*(2-Math.min(1,t*2.2));x=(o.X??p.x)+Math.cos(a)*rr;z=Math.sin(a)*rr*.85;y=(o.y||0)+.2+q.h*(o.h||2.0)+Math.sin(t*2+q.a)*.1;s*=k;ry=-a+PI/2;rx=.25*Math.sin(t*3+q.a);u=t<e.d?.5:1}
   if(u<1||md=='pour'||md=='burst')live=1;O.position.set(x,y,z);O.rotation.set(rx,ry,rz);O.scale.setScalar(Math.max(0,s));O.updateMatrix();m.setMatrixAt(i,O.matrix)}m.instanceMatrix.needsUpdate=true;if(t>=(o.keep||e.d)){this.off(e)}return live},
 off(e){e.on=0;e.m.visible=false},step(dt){for(const e of this.L)if(e.on)this.up(e,dt)},clear(){for(const e of this.L)if(e.on)this.off(e)}};
// ---------- other skins for a body: stone, ice and so on, worn part by part
const SMT={C:{},get(k){return this.C[k]||(this.C[k]=({stone:()=>new THREE.MeshLambertMaterial({color:0x8d8690,flatShading:true}),ice:()=>new THREE.MeshLambertMaterial({color:0xa8e4ff,emissive:0x1c5a86,flatShading:true}),gold:()=>new THREE.MeshPhongMaterial({color:0xffc23a,emissive:0x5a2c00,specular:0xfff0b0,shininess:40,flatShading:true}),ash:()=>new THREE.MeshLambertMaterial({color:0x2c262c,emissive:0x120808,flatShading:true}),ember:()=>new THREE.MeshLambertMaterial({color:0x5a1408,emissive:0xd83a08,flatShading:true}),snow:()=>new THREE.MeshLambertMaterial({color:0xf4faff,emissive:0x4a5a78,flatShading:true})})[k]())}};
const PTS=['ftA','ftB','shA','shB','thA','thB','hips','chest','uaA','uaB','faA','faB','w','head'];
// ---------- one fighter's part in a scene
class SAct{
 constructor(f,k,out){this.f=f;this.k=k;this.out=out;this.def=SCS[out?'o':'i'][k]||SCS[out?'o':'i'][f.id];this.T=this.def.T;this.X=f.x;this.D=f.face||1;this.t=0;this.e={};this.x=this.y=this.z=0;this.fc=1;this.sc=1;this.vis=!!out;this.wv=true;this.P={...f.pose};this.G={...f.rig.base,sp:0,fl:0};this.rate=22;this.pr=[];this.sh=1;this.pl=GPL_(f);const B=f.rig.base,m=this.m=o=>({...B,sp:0,fl:0,...o});this.B=B;this.W=f.M.P.win;this.dn=f.M.P.down;
  this.kn=m({hy:.50,ln:.30,hd:.12,g:0,ax:.22,ay:-.30,az:.22,bx:.20,by:-.36,bz:-.18,wa:-.3,fax:-.42,fbx:.34});this.pt=m({hy:.50,ln:.22,hd:.12,g:0,ax:.44,ay:-.02,az:.14,wa:1.57,wy:0,bx:.40,by:-.10,bz:-.04,fax:-.42,fbx:.30});this.sit=m({hy:.20,ln:0,hd:0,tw:0,g:0,fax:.20,fay:-.04,faz:.24,fbx:.20,fby:-.04,fbz:-.24,ax:.24,ay:-.30,az:.16,bx:.24,by:-.30,bz:-.16});this.pray=m({...this.sit,ax:.30,ay:-.06,az:.035,bx:.30,by:-.06,bz:-.035})}
 at(T,fn){if(this.t>=T&&!this.e[T]){this.e[T]=1;fn()}}
 // follow a row of poses: [[time, pose, ease?]..]
 keys(K){const t=this.t;let i=1;while(i<K.length-1&&t>K[i][0])i++;const a=K[i-1],b=K[i]||a;mixP(this.G,a[1],b[1],(ez[b[2]||'s'])(clamp((t-a[0])/Math.max(.001,b[0]-a[0]))));this.rate=60}
 pose(o,r=16){this.G={...o};this.rate=r}
 set(o){this.G={...o};this.P={...o}}
 get wx(){return this.X+this.D*this.x}
 fx(k,ox,y,s,d,r,z){G.gfx(this.pf+k,this.wx+ox*this.D,y,this.D,s,d,r||0,z||0)}
 get pf(){const f=this.f;return f.lb||f.zy?'l_':f.xx?'x_':f.god==2?'y_':f.god==1?'':UXD[f.id]?`u_${f.id}_`:''}
 s(...a){a.forEach(k=>SND.p(k))}
 vo(k='intro'){SND.voice(this.f.i.v+k,this.out?this.f.id:'sc'+(this.f.side<0?0:1))}
 land(k=1,c){fx.crack(this.wx,1.4*k,c||this.pl[2]);fx.smoke(this.wx,.08,Math.round(7*k),.55);fx.ring(this.wx,.06,0,2.4*k,this.pl[3],.35,true);G.shake(.28*k);SND.p(k>1.2?'boom':'land');SND.p('hvy')}
 // shards off the skin, or onto it
 shed(o,parts,n){return SBT.go(SBT.skin(this.f.rig,n||200,parts),{dir:this.D,...o})}
 // points in a cloud round the middle of the body
 cloud(n,r,h,y0=0){return Array.from({length:n},()=>{const a=R(TAU),q=Math.sqrt(R());return{p:new V3(this.wx+Math.cos(a)*q*r,y0+R(h),Math.sin(a)*q*r*.8),c:[1,1,1]}})}
 part(k,v){const r=this.f.rig;if(k=='w'){r.w.visible=v;if(r.w2)r.w2.visible=v;this.wv=v}else if(r.n[k])r.n[k].visible=v}
 all(v){for(const k of PTS)this.part(k,v);this.rope=v;if(this.out&&!v)this.vis=false}
 // parts leave (or arrive) one after another between t0 and t1
 peel(t0,t1,order,fn,show){const L=order||PTS;L.forEach((k,i)=>this.at(t0+(t1-t0)*i/L.length+i*1e-5,()=>{if(fn)fn(k);this.part(k,!!show)}));if(!show)this.at(t1+.02,()=>{this.vis=false})}
 // dress parts in another skin
 wear(k,parts){const M=k&&SMT.get(k),r=this.f.rig,go=o=>{if(!o.isMesh)return;if(M){if(!o.userData.sm0)o.userData.sm0=o.material;o.material=M}else if(o.userData.sm0){o.material=o.userData.sm0;delete o.userData.sm0}};for(const q in r.n)if(!parts||parts.includes(q))r.n[q].traverse(go);if(!parts||parts.includes('w')){r.w.traverse(go);if(r.w2)r.w2.traverse(go)}}
 prop(k,mk){const id=(this.f.side<0?0:1)+k,g=SCN.pr[id]||(SCN.pr[id]=(()=>{const g=mk();g.traverse(o=>{o.userData.ng=1;o.frustumCulled=false});sc.add(g);return g})());g.visible=true;if(!this.pr.includes(g)){this.pr.push(g);g.position.set(this.wx,0,0);g.rotation.set(0,0,0);g.scale.set(this.D,1,1)}return g}
 // the weapon stays behind on its own
 leave(){const r=this.f.rig,g=new THREE.Group();r.piv.updateMatrixWorld(true);for(const w of[r.w,r.w2])if(w){const c=w.clone(true);w.matrixWorld.decompose(c.position,c.quaternion,c.scale);c.visible=true;c.traverse(o=>{o.visible=true;o.userData={ng:1}});g.add(c)}sc.add(g);SCN.lf.push(g);this.part('w',false);return g}
 draw(dt){const f=this.f,r=f.rig;if(this.gone||!this.vis){if(r.root.visible)r.show(false);if(f.bl)f.bl.visible=false;return}if(!r.root.visible){r.show(true);r.ropes.forEach(q=>q.init=false)}
  mixP(this.P,this.P,this.G,1-Math.exp(-(dt||0)*this.rate));if(this.rate>=60){this.P.sp=this.G.sp;this.P.fl=this.G.fl}r.ex=this.ex||(this.out?'h':'n');const wv=this.wv;r.apply(this.P,this.wx,this.y,this.D*this.fc,dt||0,{air:this.y>.3,z:this.z,wx:map.wx});if(this.sc!==1||this.sq){r.root.scale.multiplyScalar(this.sc);if(this.sq){r.root.scale.y*=1-this.sq;r.root.scale.x*=1+this.sq*.35;r.root.scale.z*=1+this.sq*.35}r.root.updateMatrixWorld(true)}if(r.w)r.w.visible=wv;if(r.w2)r.w2.visible=wv;if(this.rope===false)r.ropes.forEach(q=>q.m.visible=false);
  if(f.trail)f.trail.push(r.tipW,r.midW,dt||0,!!this.tr);if(f.rigs)for(const g of f.rigs)if(g&&g.dg&&g.dg.g)g.dg.g.visible=!!this.dg;if(f.bl){const k=1/(1+Math.max(0,this.y)*.6);f.bl.position.set(this.wx,.03,this.z);f.bl.scale.set(1.5*k,1,.8*k);f.bl.visible=this.y>-.5&&this.y<5&&Math.abs(this.z)<4}}
 end(){const r=this.f.rig;this.wear(null);this.all(true);r.ex=null;for(const g of this.pr)g.visible=false;this.pr=[];if(!this.out){r.show(true);r.ropes.forEach(q=>q.init=false);Object.assign(this.f.pose,this.P);this.f.pose.sp=this.f.pose.fl=0}}
}
const GPL_=f=>f.lb?GPL.blood.map(LXF):f.zy?LXr(f.lsk,()=>GPL.blood.map(LXF)):f.xx?['#2a0408','#8a1420','#ff5a1e','#ffb84a','#fff4dc']:f.god==1?GPL.fire:f.god==2?GPL.gold:f.xm?['#1a3a5a','#c81a2a','#ff4a55','#bfeaff','#ffffff']:UXD[f.id]&&(!f.sk_||f.sk_===SKINS[f.id][0])?UXD[f.id].p:(()=>{const S=f.sk_||{},a=S.c1||f.i.c1||'#c8402a',b=S.c2||f.i.c2||'#ffd27a';return[mxc(a,'#000000',.78),mxc(a,'#000000',.4),a,mxc(a,b,.6),mxc(b,'#ffffff',.55)]})();
// ---------- who is on, when, and what the camera sees
const SCN={pr:{},lf:[],A:[],m:'',k:0,
 // the way in: one after the other; in a team fight each side together
 plan(){const F=G.f||[];if(!F.length)return null;const g=G.tm?[F.filter(f=>f.side<0),F.filter(f=>f.side>0)]:F.length==2?[[F[0]],[F[1]]]:null;if(!g||F.some(f=>f.giant||f.foe_||!SCS.i[SCS.key(f)]&&!SCS.i[f.id]))return null;let t=NET.on?1.5:0;return g.map(L=>{const T=Math.max(...L.map(f=>(SCS.i[SCS.key(f)]||SCS.i[f.id]).T)),q={L,a:t,b:t+T};t+=T;return q})},
 total(){const p=this.plan();return p?p[p.length-1].b:0},
 want(){return G.state=='intro'&&!G.train&&!G.tw&&!REP.on&&!CUT.on&&!MV.on&&(G.first||G.tm&&!G.tm.raid&&G.round==1)&&G.it<G.introL&&G.introL>2.55},
 un_(){if(!this.hw)return;for(const f of this.hw)if(!f.rig.dead_)f.rig.show(true);this.hw=null},
 start(){this.clear();const p=this.plan();if(!p)return;this.m='in';this.pn=p;this.t=G.it;this.cur=-1;this.fs=G.f;for(const f of G.f)f.scA=null;this.vs=G.f.map(f=>f)},
 clear(){for(const a of this.A){a.end();a.f.scA=null}if(this.m=='in')for(const f of this.fs||[])if(!f.rig.dead_&&!f.rig.root.visible)f.rig.show(true);this.A=[];this.m='';this.pn=null;this.un_();for(const g of this.lf)sc.remove(g);this.lf=[];for(const k in this.pr)this.pr[k].visible=false;SBT.clear();this.title(null);this.dim=0},
 title(a){const e=this.el||(this.el=(()=>{const d=document.createElement('div');d.id='scT';$('#app').appendChild(d);return d})());if(!a){e.className='';return}e.innerHTML=`<b>${a[0]}</b><span>${a[1]}</span>`;e.style.setProperty('--a',a[2]);e.style.setProperty('--b',a[3]);e.className='';void e.offsetWidth;e.className='on'+(a[4]?' '+a[4]:'')},
 tick(dt){const hub=G.state=='title'||CITY.on;if(REP.on&&this.m=='out')this.clear();
  if(this.want()){if(this.m!='in'||this.fs!==G.f)this.start()}else if(this.m=='in'){this.clear()}
  if(this.m=='in'){this.t+=dt;if(Math.abs(this.t-G.it)>.18||!NET.guest)this.t=G.it;const i=this.pn.findIndex(q=>this.t<q.b);if(i>=0&&i!==this.cur){this.cur=i;this.A.forEach(a=>{if(a.t<a.T)a.t=a.T;});for(const f of this.pn[i].L){const a=new SAct(f,SCS.key(f));f.scA=a;this.A.push(a)}this.nm=0;SND.duck(.45)}const q=this.pn[Math.max(0,this.cur)],lt=Math.max(0,this.t-q.a);for(const a of this.A)if(q.L.includes(a.f)){a.t=Math.min(lt,a.T);a.def.step(a,a.t,dt)}else if(!a.dn_){a.dn_=1;a.end();a.vis=true;a.x=a.y=a.z=0;a.fc=1;a.sc=1}
   const w=q.L.length==1&&SCS.big(SCS.key(q.L[0]));this.dw=w?.72:.30;this.cr=q;this.lt=lt}
  else if(this.m=='out'){const a=this.A[0];a.t+=dt;if(!a.fin){a.def.step(a,Math.min(a.t,a.T),dt);this.dw=SCS.big(a.k)?.72:.42;const h=G.state=='play'&&a.t>=(a.def.cam&&a.def.cam[1]?a.def.cam[1][0]:9)&&a.t<a.T;if(h){if(!this.hw)this.hw=(G.f||[]).filter(o=>o!==a.f&&o.rig)}else this.un_();if(a.t>=a.T){a.fin=1;this.dw=0;SND.duck(1);if(a.def.stay)a.hold=1;else a.gone=1;this.title(null)}}this.hold(a);if(hub||G.state=='intro'||!(G.f||[]).includes(a.f))this.clear()}
  this.watch(dt);SBT.step(REP.on?0:dt);const k=this.dw_=lerp(this.dw_||0,this.m&&!REP.on&&!(this.m=='out'&&this.A[0].fin)?this.dw||0:0,1-Math.exp(-dt*7));if(k>.01){dimP.material.opacity=Math.max(dimP.material.opacity,k);dimP.visible=true}
  const x=this.m=='in'||this.m=='out'&&!this.A[0].fin&&G.state=='play'&&!REP.on;if(x!==!!this.cx){this.cx=x;$('#app').classList.toggle('scx',x);this.tip(x&&!NET.on)}},
 tip(v){let e=this.sk;if(!e){e=this.sk=document.createElement('button');e.id='scK';e.textContent='ข้าม';e.addEventListener('pointerdown',v=>{v.preventDefault();v.stopPropagation();this.skip()});$('#app').appendChild(e)}e.hidden=!v},
 skip(){if(NET.on)return;if(this.m=='in'){SND.p('ui');const q=this.pn[this.cur];G.it=q?Math.max(G.it,q.b-.001):G.introL;if(this.cur>=this.pn.length-1)G.it=G.introL-.0005}else if(this.m=='out'&&!this.A[0].fin){SND.p('ui');const a=this.A[0];a.t=a.T;}},
 // ---- the way out: only for the blow that ends the match
 watch(dt){const F=G.f||[];for(const f of F){if(f.hp>0)f.scH=0;else if(!f.scH){f.scH=1;this.last=f}}if(G.state!='play'||REP.on||!G.fin||CHF.on||G.dk||G.train||this.m||CHD.pd||CHD.on){if(this.pd&&(G.state!='play'||REP.on))this.pd=null;return}
  if(this.pd){const f=this.pd;if(!F.includes(f)||f.hp>0){this.pd=null;return}this.w+=dt;this.hold();if(this.w>1.0&&f.y<=.01&&f.st!='air'||this.w>3){this.pd=null;this.out(f)}return}
  const l=this.last;if(!l||!F.includes(l)||l.scd||l.hp>0||l.giant||l.id=='chef'||!(SCS.o[SCS.key(l)]||SCS.o[l.id]))return;let ok=0;if(G.tw)ok=!l.foe&&G.tw.H&&G.tw.H.includes(l)&&G.tw.H.every(h=>h.hp<=0);else if(G.tm)ok=!G.tm.raid&&F.some(f=>f.team!=l.team&&f.wins>=2)&&F.every(f=>f.team!=l.team||f.hp<=0);else ok=F.length==2&&F.some(f=>f!==l&&f.hp>0&&!f.xx&&f.wins>=(G.need||2));if(ok){l.scd=1;this.pd=l;this.w=0;this.hold()}else l.scd=1},
 hold(a){if(NET.guest||G.state!='play'||!G.fin)return;if(!a||!a.fin)G.after=Math.max(G.after,.4);else if(!a.rel){a.rel=1;G.after=Math.min(G.after,.05)}},
 out(f){this.clear();const a=new SAct(f,SCS.key(f),1);f.scA=a;this.A=[a];this.m='out';a.X=f.x=clamp(f.x,-6.4,6.4);const o=G.koW&&G.koW!==f?G.koW:f.o;a.o=o;a.D=f.face;a.set({...a.dn,fl:a.dn.fl});SND.duck(.3)},
 // ---- the camera
 cam(dt){if(!this.cx||this.m=='in'&&!this.cr)return false;let a,t,k=0,X;if(this.m=='in'){const q=this.cr;a=this.A.find(a=>a.f===q.L[0]);t=this.lt;X=q.L.reduce((s,f)=>s+f.x,0)/q.L.length;k=q.L.length>1?1:0}else{a=this.A[0];t=a.t;X=a.X}if(!a)return false;const C=a.def.cam||[[0,9,[.6,1.3,3.4,1.1],[.5,1.3,3.0,1.1]]];let i=C.length-1;while(i>0&&t<C[i][0])i--;const c=C[i],u=ez.s(clamp((t-c[0])/Math.max(.01,Math.min(c[1],a.T)-c[0]))),p=[0,1,2,3,4].map(j=>lerp(c[2][j]||0,(c[3]||c[2])[j]||0,u)),w=(port?1.42:1)*(k?1.35:1);let x=X+a.D*(p[4]);
  if(a.def.trk&&t<a.def.trk)x=lerp(x,a.wx,.75);_t1.set(x+a.D*Math.sin(p[0])*p[2]*w,p[1],Math.cos(p[0])*p[2]*w);_t2.set(x,p[3],0);const key=this.m+this.cur+'/'+i;const cut=this.ck!==key;this.ck=key;const e=cut?1:1-Math.exp(-dt*14);cp.lerp(_t1,e);cl.lerp(_t2,e);G.sh*=Math.exp(-dt*5);const s=Math.min(1,G.sh)*.24;cam.position.set(cp.x+Math.sin(rt*61)*s,Math.max(.22,cp.y+Math.sin(rt*73+1)*s),cp.z);cam.up.set(0,1,0);cam.lookAt(cl);if(port)cam.setViewOffset(W,H,0,H*.03,W,H);else cam.clearViewOffset();return true},
 // things a scene will need, built before it is needed
 warm(){for(const f of G.f||[]){if(f.giant)continue;const k=SCS.key(f);for(const d of[SCS.i[k]||SCS.i[f.id],SCS.o[k]||SCS.o[f.id]])if(d&&d.pre)for(const n in d.pre){const id=(f.side<0?0:1)+n;if(!this.pr[id])try{const g=d.pre[n]();g.traverse(o=>{o.userData.ng=1;o.frustumCulled=false});g.visible=false;sc.add(g);this.pr[id]=g}catch(e){BUG.log('scene '+e.message)}}}}
};
{const F=Fighter.prototype,d=F.draw;F.draw=function(dt,rt){const a=this.scA;if(a&&!REP.on&&SCN.m){a.draw(dt===0?1e-4:Math.max(dt,SCN.dt||0));return}if(SCN.m=='in'&&!REP.on&&!a&&SCN.fs&&SCN.fs.includes(this)){if(this.rig.root.visible)this.rig.show(false);if(this.bl)this.bl.visible=false;return}if(REP.on&&!this.rig.root.visible&&a)this.rig.show(true);d.call(this,dt,rt);if(SCN.hw&&SCN.hw.includes(this)&&!REP.on){this.rig.show(false);if(this.bl)this.bl.visible=false;if(this.rigs)for(const g of this.rigs)if(g&&g.dg&&g.dg.g)g.dg.g.visible=false}};
 const rs=F.reset;F.reset=function(){rs.call(this);this.scd=0;const a=this.scA;if(a){a.end();this.scA=null;this.rig.show(true)}};
 const c=camera;camera=function(dt){SCN.dt=dt;if(!CITY.on)SCN.tick(dt);if(!CUT.on&&!MV.on&&!REP.on&&G.f&&SCN.cam(dt)){DU.dt=dt;DU.watch();return}c(dt)};
 // room for the way in
 const sr=G.startRound;G.startRound=function(first){const r=sr.apply(this,arguments);if(first&&!this.train&&!this.tw&&!this.tm){const T=SCN.total();if(T)this.introL=T}SCN.last=null;SCN.pd=null;return r};
 const wb=WARM.begin;WARM.begin=function(){const r=wb.call(this);this.J.unshift(()=>SCN.warm());return r};
 const tr=TeamFight.prototype.round;TeamFight.prototype.round=function(first){const r=tr.apply(this,arguments);if(first){const T=SCN.total();if(T)G.introL=T}SCN.last=null;SCN.pd=null;return r};
 // last words belong to the scene
 const v=SND.voice;SND.voice=function(k,ch){if(!SCN.sp&&G.state=='play'&&/_ko$/.test(k||'')&&!CHF.on&&(G.f||[]).some(f=>f.i&&f.i.v+'ko'===k&&f.scd&&(SCN.pd===f||SCN.m=='out')))return 0;return v.apply(this,arguments)}}
$('#app').addEventListener('pointerdown',e=>{if(SCN.cx&&!NET.on&&e.target.tagName=='CANVAS')SCN.skip()});
addEventListener('keydown',e=>{if(SCN.cx&&!NET.on&&(e.code=='Space'||e.code=='Enter'||e.code=='Escape')){SCN.skip()}},true);
// sounds of things breaking and blowing away
{const p=SND.p;SND.p=function(k){if(!/^sc[a-z]$/.test(k||''))return p.apply(this,arguments);if(this.hush||!this.ctx)return;
 if(k=='sca'){for(let i=0;i<9;i++)this.noise(.09,900-60*i,300,1.2,.4*(1-i/12),'bandpass',i*.055);this.noise(.7,420,80,.6,.5,'lowpass')}
 else if(k=='scw'){this.noise(1.5,500,2400,.7,.34);this.noise(1.2,2600,700,.8,.2,'bandpass',.5)}
 else if(k=='scb'){this.noise(.06,5200,2200,1.4,.8);this.noise(.05,3400,1500,1.4,.6,'bandpass',.07);this.tone(.12,900,300,.3,'square')}
 else if(k=='scp'){this.tone(.10,420,1200,.4,'sine');this.noise(.04,3000,1500,1,.3)}
 else if(k=='scg'){this.tone(1.3,240,520,.16,'sine');this.tone(1.3,247,505,.12,'sine',.03);this.noise(1.2,700,1600,3,.14)}
 else if(k=='scs'){this.noise(1.3,3400,1800,.7,.30);this.noise(.9,2200,900,.6,.2,'bandpass',.4)}
 else if(k=='sct'){this.noise(.10,9000,3000,.4,1.0);this.noise(1.2,1600,90,.4,.9,'lowpass',.03);this.tone(.7,120,32,.9)}
 else if(k=='sch'){[0,.12,.24].forEach((a,i)=>this.tone(.8,[1046,1318,1568][i],[1046,1318,1568][i],.13,'triangle',a))}
 else if(k=='scd'){this.tone(.22,150,46,1.0);this.noise(.05,1200,300,.8,.4)}
 else if(k=='scr'){[2300,1700,2300,1700].forEach((f,i)=>this.tone(.16,f,f*.99,.10,'triangle',i*.11+(i>1?.06:0)))}}}
