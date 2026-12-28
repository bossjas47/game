// The purple soup is the smallest spoonful and the longest story: he hiccups, and there are two of him. Then four. When the whole kitchen
// staff has turned up they carry the other one shoulder high, stand on each other's heads, wave good-bye, and light everything at once.
// A bang that big has nothing left to push against, so it goes the other way, and takes the map with it.
// What is left fits in a lunch box.
const CGP=Object.assign(Object.create(CGZ),{g:null,L:null,j:null,rk:0,dm_:0,sm:null,U:null,pu:null,BT:8.0,TN:3,MD:1,HC:()=>2,H0:8.62,H1:12.02,OY:3.4,OZ:-2.5,
 EV:[[8.00,-.9,.35,.4,1.0],[8.06,.9,.4,.4,1.0],[8.13,-.5,1.0,.3,1.05],[8.19,.6,1.1,.3,1.1],[8.27,-.2,1.7,.2,1.15],[8.34,.3,2.3,.2,1.2],[8.42,0,2.9,0,1.4],[8.54,0,3.4,-3.5,2.2],[9.7,-5.5,1.6,-9,1.7],[10.0,6.5,1.5,-10,1.8],[10.35,-9.5,2,-13,2.2],[10.7,9.5,2,-14,2.2],[11.05,-3.5,1.5,-8,1.5],[11.3,4.0,1.5,-8,1.5],[12.05,0,3.4,-2.5,1.5]],
 LY:[13,10,7,5,3],GN:[[1.42,1],[1.95,2],[2.42,4],[2.84,8],[3.18,16],[3.46,32]],S:.60,
 lay(c){(c.V||[]).forEach((v,i)=>{v.cdl=i||v.giant?c.X1+c.D*(1.5+i*1.0+(v.giant?.8:0)):c.X1+c.D*.16;if(Math.abs(v.cdl)>7.2)v.cdl=c.X1-c.D*(1.5+i)})},
 begin(c){const k=ckOf(c.f);this.H.geometry=cgHat(k);this.im.geometry=cgMini(3,k);this.me.geometry=cgMini(3,k)},
 at(c,t,q){const D=c.D;q.y=0;q.z=0;q.f=D;q.x=lerp(c.X0,c.X1,ez.s(clamp((t-1)/.4)));for(const[T]of this.GN)q.y+=.30*Math.sin(clamp((t-T)/.26)*PI);if(t>3.8&&t<5.4)q.y+=.16*Math.abs(Math.sin(t*13));if(t>5.4){const u=clamp((t-6.25)/.4);q.y=lerp(0,this.ty(5),ez.o(u))+(u>0&&u<1?.9*Math.sin(u*PI):0);q.x=c.X1-D*.20*ez.s(u);if(u>=1)q.y+=.03*Math.sin(t*9)}return q},
 ty(k){return k*this.S*.98},
 pose(c,t){const f=c.f,m=o=>({...f.rig.base,sp:0,fl:0,...o}),dn=f.M.P.down,st={hy:.84,ln:.04,hd:0,tw:.1,sp:-.6,ax:.16,ay:-.32,az:.34,bx:.16,by:-.32,bz:-.34,fax:-.22,fbx:.24,g:0};if(t<1)return dn;if(t<1.25)return m({hy:.50,ln:.5,ax:.3,ay:-.4,bx:.3,by:-.4,g:0,fax:-.3,fbx:.2});
  let h=0;for(const[T]of this.GN)h+=Math.sin(clamp((t-T+.05)/.28)*PI);if(t<3.8)return m({...st,sp:-.8,hy:.84+.10*h,ln:.04-.24*h,hd:-.30*h,ay:-.32+.50*h,by:-.32+.50*h,az:.34+.16*h,bz:-.34-.16*h});
  if(t<5.4){const p=t*13,a=Math.sin(p);return m({...st,sp:-.5,ay:.40+.14*a,by:.40-.14*a,ax:.14,bx:.14,hy:.84+.04*Math.abs(a),ln:-.06})}
  if(t<6.25)return m({...st,hy:lerp(.84,.56,clamp((t-5.9)/.3)),ln:.24});if(t<6.65)return m({...st,ay:.44,by:.44,ln:-.10,hy:.98});
  // bye bye
  const w=Math.sin(t*17);return m({...st,sp:-1.35,ln:-.04,hd:.06,tw:0,ax:.12,ay:.46,az:.34+.20*w,bx:.20,by:-.12,bz:-.30})},
 body(c,f,dt){const t=c.t,r=f.rig;if(t>=8.44){f.cdh=1;r.show(false);if(f.bl)f.bl.visible=false;return true}const q=this.at(c,t,c.q||(c.q={})),P=this.pose(c,t);mixP(c.P,c.P,P,1-Math.exp(-dt*26));let h=0;for(const[T]of this.GN)h+=t>T&&t<T+.24?1:0;
  r.hot=t<1.2?.1:t<7.4?.10+.3*h:clamp((t-7.4)/.5);r.ex=t<1.1?'h':h?'a':t<3.8?'n':t<8?'w':'a';r.apply(c.P,q.x,q.y,q.f,dt,{air:q.y>.3&&t<6.6,z:q.z,wx:0});const m=r.n.head,s=m.s0_||(m.s0_=m.scale.clone()),k=h?.20*Math.sin(t*70):0;m.scale.set(s.x*(1+k),s.y*(1-k*.6),s.z*(1+k));r.root.updateMatrixWorld(true);r.headW.set(0,0,0).applyMatrix4(m.matrixWorld);c.shade(f,q);if(t>5.4&&f.bl)f.bl.visible=false;return true},
 // ---------- the other one
 vic(c,f,dt,rt){const t=c.t,i=f.cdv-1,D=c.D,r=f.rig,B=f.M&&f.M.P;if(REP.on||!B||t<1.5||!c.on&&(i||f.giant||f.hp>0))return false;const L=12.95+i*.2,q=f.cdq||(f.cdq={}),o=B.o||r.base,Z=v=>({...v,sp:0,fl:0}),far=c.X1+D*(2.7+i*1.0+(f.giant?1.6:0)),up=c.X1+D*(1.75),main=!i&&!f.giant;let P=o,h=true,ex='n',z=26,k=1,tiny=false;q.f=-D;q.z=0;q.y=0;
  if(t<3.7){q.x=lerp(f.cdx,far,ez.s(clamp((t-1.5)/.9)));for(const[T]of this.GN.slice(0,3))q.y+=.10*Math.sin(clamp((t-T-.06)/.2)*PI);if(t>2.9){P={...Z(o),ln:-.14,ax:.10,ay:.20,az:.28,bx:.10,by:.20,bz:-.28,g:0};ex='h'}}
  else if(t<8.6){if(main){// shoulder high
    const T=t-3.95,a=ez.s(clamp(T/.35)),u=ez.s(clamp((t-4.5)/.9)),v=clamp((t-6.0)/.42),w=Math.sin(t*13);q.x=lerp(far,up,u);q.y=a*(.78+.12*Math.abs(w));P=T>0?{...Z(B.air2||B.air),hy:.60,ln:.1,hd:-.3,fl:1.35+.10*w,sp:0,ax:.2+.2*w,ay:.36,az:.40,bx:.2-.2*w,by:.36,bz:-.40,fax:-.2+.2*w,fbx:.2-.2*w,g:0}:Z(o);if(v>0){q.x=lerp(up,c.X1+D*.42,ez.s(v));q.y=lerp(q.y,this.ty(5),ez.o(v))+(v<1?1.1*Math.sin(v*PI):0);if(v>.7){const j=.03*Math.sin(t*50);P={...Z(o),hy:.58,ln:.42+j,hd:-.30,tw:0,sp:-.75,ax:.26,ay:-.34,az:.26,bx:.26,by:-.34,bz:-.26,g:0,fax:-.16,fbx:.20}}}if(t>8.44){q.y+=6*(t-8.44);P={...Z(B.air),fl:(t-8.44)*12}}ex='h';z=t>3.95&&t<4.6?40:26}
   else{q.x=far;P=t>7?{...Z(o),ln:-.2,ay:.36,by:.36,ax:.1,bx:.1,g:0}:Z(o);ex='h'}}
  // swims for it. does not get far
  else if(t<11.1){const T=t-8.6;if(f.giant)h=true,q.x=far;else{const u=ez.i(clamp((t-10.35)/.7)),b=lerp(c.X1+D*(2.4+i),c.X1+D*(3.1+i),ez.s(clamp(T/.6)))-D*.35*Math.sin(T*5)*.5;q.x=lerp(b,c.X1,u);q.y=lerp(1.35+.25*Math.sin(T*7+i),this.OY-.6,u);q.z=lerp(2.0-i,this.OZ,u);k=1-.92*u;q.f=D;const s=T*15;P={...Z(B.air),hy:.86,ln:.1,hd:-.45,fl:-1.12,sp:u*20,ax:.16+.34*Math.cos(s),ay:.10+.40*Math.sin(s),az:.30,bx:.16-.34*Math.cos(s),by:.10-.40*Math.sin(s),bz:-.30,g:0,fax:-.12+.2*Math.sin(s*1.3),fbx:-.12-.2*Math.sin(s*1.3),fay:-.02,fby:-.02};ex='a';z=50;h=k>.1}}
  else if(f.giant)h=t>12.6;
  // home
  else if(main){tiny=true;const T=t-this.LD;h=T>.12;k=.36*ez.b(clamp((T-.12)/.2));q.x=c.X1+D*.16;q.y=.20;q.z=.36;q.f=D;const j=.02*Math.sin(t*22);P={...Z(o),hy:.40,ln:.18+j,hd:.10+j,tw:0,sp:-.95,ax:.24,ay:-.20,az:.12,bx:.24,by:-.20,bz:-.12,g:0,fax:.34,fbx:.34,faz:.12,fbz:-.12};ex=t%3<2?'h':'n';z=99}
  else{const s=clamp((L-t)/.36);h=t>L-.36;q.x=f.cdl;q.f=f.face;q.y=s>0?7*s*(1.6-.6*s):0;P=s>0?{...Z(B.air2),fl:1.2+s*6}:{...B.down,sp:0};ex='h'}
  if(!h){r.show(false);if(f.bl)f.bl.visible=false;return true}if(!r.root.visible)r.show(true);
  if(f.giant){f.D0.call(f,dt,rt);const p=r.root.position,k=t<11?1:.72;if(r.ropes)r.ropes.forEach(z=>z.m.visible=false);p.x=t<11?q.x:f.cdl;p.y=0;p.z=t<11?-.6:0;r.root.scale.multiplyScalar(k);r.root.updateMatrixWorld(true);return true}
  if(r.c0_)r.mat.color.copy(t<8.6||tiny?r.c0_:SOOT_);mixP(f.cdP,f.cdP,P,1-Math.exp(-dt*z));if(t>8.6){f.cdP.sp=P.sp;f.cdP.fl=P.fl}r.ex=ex;r.apply(f.cdP,q.x,q.y,q.f,dt,{air:q.y>.5&&!tiny&&t<12,z:q.z,wx:0});if(k!==1){r.root.scale.multiplyScalar(k);r.root.updateMatrixWorld(true)}for(const z of r.ropes||[])z.m.visible=k>.8;if(f.trail)f.trail.push(r.tipW,r.midW,dt,false);if(f.am)f.am.visible=false;if(f.rigs)for(const g of f.rigs)if(g&&g.dg&&g.dg.g)g.dg.g.visible=false;c.shade(f,q);if((t>3.95&&main||t>8.6&&t<L)&&f.bl)f.bl.visible=false;return true},
 LD:12.62,
 // ---------- things
 make(c){if(this.g)return;const g=this.g=new THREE.Group(),M=(q,m,p=g)=>{const o=new THREE.Mesh(q,m);o.userData.ng=1;o.frustumCulled=false;p.add(o);return o},G_=(fn,m=MAT.body,p=g)=>{const b=new GB();fn(b);return M(b.geo(),m,p)};g.visible=false;c.g.add(g);
  const N=this.N=GFX.lo>2?40:56;this.im=new THREE.InstancedMesh(cgMini(3,''),MAT.body.clone(),N);this.im.frustumCulled=false;this.im.userData.ng=1;g.add(this.im);this.O=new THREE.Object3D();
  // who stands where: on the floor in a crowd, under the guest of honour, then on each other
  this.W=Array.from({length:N},(_,i)=>{const j=i+1,g=Math.floor(Math.log2(j)),p=j-(1<<g),a=i*2.39996,r=.42+.235*Math.sqrt(i+1);let k=0,n=i;while(k<this.LY.length&&n>=this.LY[k]){n-=this.LY[k];k++}const top=k>=this.LY.length,m=top?0:this.LY[k],R_=top?0:[1.12,.90,.66,.44,.24][k],b=top?0:n/m*TAU+k*.4;
   return{b:this.GN[Math.min(g,5)][0]+.012*(i%7),p:p-1,x:Math.cos(a)*r,z:Math.sin(a)*r*.72+.1,cx:((i*.7549)%1-.5)*2.0,cz:((i*.5698)%1-.5)*1.25,k:top?-1:k,tx:top?(i%2?1:-1)*(1.75+.40*((i*.37)%1)*2+.32*((i-38)%4)):Math.cos(b)*R_,tz:top?.5*Math.sin(i*3):Math.sin(b)*R_*.80,ph:i*1.7}});
  // fire on a string, one for each
  this.fi=new THREE.InstancedMesh((()=>{const b=new GB();b.add(ico(.11,0),'#fff0a0',[0,0,0],[0,0,0],1,0);for(let i=0;i<5;i++){const a=i/5*TAU;spike(b,[0,0,0],[Math.cos(a)*.24,Math.sin(a)*.24,0],.05,'#ff9a1e',3,1)}return b.geo()})(),MAT.glow,N);this.fi.frustumCulled=false;this.fi.userData.ng=1;g.add(this.fi);
  // a piece of nothing, and what goes round it
  const h=this.ho=new THREE.Group();g.add(h);this.co=M(new THREE.IcosahedronGeometry(1,3),new THREE.MeshBasicMaterial({color:0x05010c,fog:false}),h);this.co.renderOrder=3;
  const rg=(R0,R1,C,n,tw)=>{const p=[],col=[],K=C.map(x=>lin(x).clone());for(let a=0;a<n;a++)for(let j=0;j<4;j++){const P=(i,j)=>{const u=j/4,q=i/n*TAU+u*tw,r=lerp(R0,R1,u)*(1+.05*Math.sin(i*7+j));return[Math.cos(q)*r,.05*Math.sin(i*3+j*2),Math.sin(q)*r]},A=P(a,j),B=P(a+.86-.5*(j/4)*((a*.618)%1),j),E_=P(a,j+1),F_=P(a+.86-.5*((j+1)/4)*((a*.618)%1),j+1),c=K[(j+(a%3?0:1))%K.length];p.push(...A,...E_,...B,...B,...E_,...F_);for(let z=0;z<6;z++)col.push(c.r,c.g,c.b)}const G_=new THREE.BufferGeometry();G_.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G_.setAttribute('color',new THREE.Float32BufferAttribute(col,3));G_.computeVertexNormals();const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false});return M(G_,m,h)};
  this.r1=rg(1.12,1.95,['#fff4ff','#ffb4f4','#c05aff','#5a1ed0'],34,.9);this.r2=rg(1.75,3.5,['#ff8ae0','#8a2ae8','#4a12a8','#1c0850'],26,1.6);this.r3=rg(1.03,1.20,['#ffffff','#fff0ff','#ffd0ff','#ff9af0'],40,.2);
  this.dm=M(new THREE.IcosahedronGeometry(1,2),new THREE.MeshBasicMaterial({color:lin('#f0d0ff'),transparent:true,fog:false,depthWrite:false}));this.dm.renderOrder=6;
  const d=this.dk=M(new THREE.PlaneGeometry(200,120),new THREE.MeshBasicMaterial({color:0x07030f,transparent:true,opacity:0,depthWrite:false,fog:false}));d.renderOrder=-1;
  // lunch: lacquer outside, a town inside
  const b=this.bx=new THREE.Group();g.add(b);const fr=(k,w,d_,h_,t_,C,y=0)=>{for(const s of[-1,1]){k.add(box(w,h_,t_),C,[0,y+h_/2,s*(d_/2-t_/2)],[0,0,0],1,.03);k.add(box(t_,h_,d_),C,[s*(w/2-t_/2),y+h_/2,0],[0,0,0],1,.03)}};
  G_(k=>{k.add(box(2.5,.10,1.6),'#1c0f18',[0,.05,0],[0,0,0],1,.02);fr(k,2.5,1.6,.44,.09,['#7a1420','#c82a34',0,.44]);fr(k,2.52,1.62,.05,.11,'#e8b04a',.42);k.add(box(.05,.34,1.44),['#7a1420','#c82a34',0,.4],[-.30,.20,0],[0,0,0],1,.03);k.add(box(.86,.34,.05),['#7a1420','#c82a34',0,.4],[-.74,.20,.05],[0,0,0],1,.03)},MAT.body,b);
  // left: what is left of dinner. right: what is left of everything else
  const ct=this.ct=new THREE.Group();b.add(ct);G_(k=>{for(let i=0;i<70;i++){const a=i*2.4,r=.030*Math.sqrt(i);k.add(ico(.045,0),['#e8e0d4','#ffffff',.1,.3],[-.75+Math.cos(a)*r*1.35,.17+.05*Math.cos(r*4),.42+Math.sin(a)*r*.85],[i,i,0],[1.4,.8,.9],.04)}k.add(ico(.085,1),['#c81a2a','#ff5a4a',.2,.36],[-.75,.27,.42],[0,0,0],1,.03);
   for(let i=0;i<4;i++){k.add(cyl(.13,.13,.10,12),['#f0d8a0','#fff0c8',.1,.3],[-.98+.16*i,.22,-.32],[PI/2-.35,0,.1*i],1,.03);k.add(cyl(.065,.065,.104,10),'#ff9a2a',[-.98+.16*i,.22,-.318],[PI/2-.35,0,.1*i],1,0)}for(let i=0;i<3;i++){const x=-.92+.18*i;tube(k,[x,.20,-.60],[x,.34,-.56],.055,.060,'#d8341e',6);for(let j=0;j<4;j++)spike(k,[x,.21,-.60],[x+.09*Math.cos(j*1.6),.13,-.60+.09*Math.sin(j*1.6)],.022,'#b8241a',3,.6)}
   k.add(box(1.42,.10,1.40),['#4a7a3a','#7ab85a',.1,.2],[.46,.14,0],[0,0,0],1,.06);for(let i=0;i<13;i++)k.add(box(.17,.02,.10),i%2?'#b8a890':'#d8c8ac',[.0+.5*Math.sin(i*.45)+.32,.196,-.6+i*.10],[0,.3*Math.cos(i*.45),0],1,.05);
   const pg=(x,z,s,n)=>{let y=.19;for(let i=0;i<n;i++){const w=(.30-.05*i)*s;k.add(box(w*.72,.13*s,w*.72),['#8a2430','#c84a44',y,y+.13*s],[x,y+.065*s,z],[0,0,0],1,.03);k.add(box(w*.2,.07*s,.01),'#ffd86a',[x,y+.05*s,z+w*.37],[0,0,0],1,0);k.add(new THREE.CylinderGeometry(w*.30,w*.98,.10*s,4).rotateY(PI/4),['#2a2f5a','#5a62a8',y+.1*s,y+.24*s],[x,y+.18*s,z],[0,0,0],1,.04);y+=.21*s}spike(k,[x,y,z],[x,y+.16*s,z],.02,'#ffd86a',4,1)};pg(-.02,-.42,1.15,4);pg(.98,-.40,.95,3);pg(.99,.42,.62,2);
   for(const[x,z,s]of[[.42,-.55,1],[.68,-.50,.8],[-.06,.10,.7],[1.04,.05,.8],[.02,.55,.75]]){tube(k,[x,.18,z],[x,.32*s+.05,z],.022,.018,'#5a3a24',4);for(let i=0;i<4;i++)k.add(ico(.095*s,0),i%2?['#ff8ab0','#ffd0e0',.2,.5]:['#e86a9a','#ffb0d0',.2,.5],[x+.07*Math.cos(i*1.6),.34*s+.08+.04*(i%2),z+.07*Math.sin(i*1.6)],[i,i,0],1,.06)}},MAT.body,ct);
  // his flag
  const m=this.me=new THREE.Mesh(cgMini(3,''),MAT.body);m.userData.ng=1;m.frustumCulled=false;ct.add(m);m.scale.setScalar(.36);m.position.set(.72,.19,.42);
  this.fl=new THREE.Group();ct.add(this.fl);G_(k=>{tube(k,[0,-.06,0],[0,.50,0],.014,.012,'#c89a5a',5);for(let i=0;i<4;i++)k.add(box(.10,.20,.012),i%2?'#ffffff':'#ece4f4',[.055+i*.095,.39+.012*Math.sin(i*1.8),.016*Math.sin(i*1.8)],[0,.18*Math.cos(i*1.8),0],1,.02)},MAT.body,this.fl);
  this.li=new THREE.Group();g.add(this.li);G_(k=>{k.add(box(2.6,.10,1.7),['#8a1824','#d8343e',-.05,.05],[0,0,0],[0,0,0],1,.03);k.add(box(2.62,.03,1.72),'#e8b04a',[0,-.05,0],[0,0,0],1,.02);k.add(cyl(.34,.34,.02,16),'#e8b04a',[0,.055,0],[0,0,0],1,0);k.add(cyl(.27,.27,.022,16),'#8a1824',[0,.057,0],[0,0,0],1,0);k.add(ico(.13,1),'#fff0c8',[0,.06,0],[0,0,0],[1,.25,1],0);k.add(box(.05,.022,.09),'#fff0c8',[.10,.062,-.13],[0,-.6,0],1,0);k.add(cyl(.028,.028,.022,6),'#ff9a1e',[.15,.062,-.19],[0,0,0],1,0)},MAT.body,this.li);
  this.H=cfHat().mesh(MAT.body);this.H.userData.ng=1;g.add(this.H);this.pufs()},
 // ---------- everybody
 crowd(c,t){const O=this.O,D=c.D,X=c.X1,S=this.S,o=c.o,kin=o&&!o.giant,L=this.LY.length,on=!!c.on;let n=0,m=0;const P=(e,t,q)=>{// in the crowd
   const a=c.q0||(c.q0={});this.at(c,Math.min(t,3.8),a);const u=clamp((t-e.b)/.30),pr=e.p>=0?this.W[e.p]:null,sx=pr?pr.x:0,sz=pr?pr.z:0,k=ez.b(u);let x=X+D*lerp(sx,e.x,k),z=lerp(sz,e.z,k),y=.75*Math.sin(clamp((t-e.b)/.34)*PI);for(const[T]of this.GN)if(T>e.b)y+=.20*Math.sin(clamp((t-T-.02*(e.ph%4))/.24)*PI);q.r=0;q.f=0;
   // run and lift
   if(t>3.7){const far=kin?X+D*2.7:X+D*.3,up=kin?X+D*1.75:X,v=ez.s(clamp((t-3.7-.004*(e.ph%40))/.34)),w=ez.s(clamp((t-4.5)/.9)),hx=lerp(far,up,w)+D*e.cx,hz=e.cz;x=lerp(x,hx,v);z=lerp(z,hz,v);y+=.20*Math.abs(Math.sin(t*13+(v<1?e.ph:0)))+(v<1?.25*Math.sin(v*PI):0);q.r=.12*Math.sin(t*13+e.ph)}
   // up
   if(t>5.4){const T=e.k<0?5.45+.01*(e.ph%20):5.42+e.k*.15+.012*(e.ph%9),v=clamp((t-T)/.32),s=ez.s(v);x=lerp(x,X+D*e.tx,s);z=lerp(z,e.tz,s);y=lerp(y,e.k<0?0:this.ty(e.k),s)+(v<1&&v>0?1.0*Math.sin(v*PI):0);if(v>=1){q.r=.05*Math.sin(t*(t>6.7?17:7)+e.ph*.3);if(e.k<0)y+=.24*Math.abs(Math.sin(t*11+e.ph))}q.f=1-s*.0}
   q.x=x;q.y=y;q.z=z},q=this.q0||(this.q0={});
  for(const e of this.W){let s=t<e.b?0:Math.min(1,.2+(t-e.b)*5),rx=0,ry=0;if(on&&t<this.H1&&s>0){P(e,Math.min(t,this.BT),q);ry=(D>0?0:PI)+(t>3.7&&t<5.6?.3*Math.sin(e.ph):0);if(t>6.6)ry=-PI/2+.25*Math.sin(e.ph);else if(t>5.7)ry=lerp(ry,-PI/2,clamp((t-5.9)/.5));if(t<3.7)ry+=-D*.6+.3*Math.sin(e.ph);
    // his turn
    const T=e.k<0?8.30+.012*(e.ph%14):this.BT+.085*e.k+.004*(e.ph%9),v=t-T;if(v>0){// up, round, and in
     const a=e.ph*1.3,hz=t-this.H0-.1*(e.ph%3)*.6,u=ez.i(clamp(hz/1.5)),bl=Math.min(v,.8),px=q.x+Math.cos(a)*2.6*(1-Math.exp(-bl*2.4)),py=q.y+3.0*bl-2.2*bl*bl+.8*Math.abs(Math.sin(a)),pz=q.z+Math.sin(a)*1.8*(1-Math.exp(-bl*2.4))+.5,r=1-u,A=u*7,dx=px-X,dz=pz-this.OZ;q.x=X+(dx*Math.cos(A)-dz*Math.sin(A))*r;q.z=this.OZ+(dx*Math.sin(A)+dz*Math.cos(A))*r;q.y=lerp(py,this.OY,u);rx=v*9+a;ry+=v*6;s=r>.03?.35+.65*r:0}
    else if(t>7.4)s*=1+.10*clamp((t-7.4)/.5)*Math.sin(t*60+e.ph)}else s=0;
   if(s<=0)continue;O.position.set(q.x,q.y+(rx?.45:0),q.z);O.rotation.set(rx,ry,q.r||0);O.scale.setScalar(S*s);O.updateMatrix();this.im.setMatrixAt(n++,O.matrix);
   // the string burns from the ground up
   const F=6.95+(e.k<0?0:e.k*.10);if(t>F&&t<(e.k<0?8.3:this.BT+.085*e.k)){O.position.set(q.x-.10*Math.cos(e.ph),q.y+.98*S+.14,q.z+.14);O.rotation.set(0,0,t*22+e.ph);O.scale.setScalar(.65+.35*Math.sin(t*40+e.ph));O.updateMatrix();this.fi.setMatrixAt(m++,O.matrix)}}
  this.im.count=n;this.im.visible=n>0;this.im.instanceMatrix.needsUpdate=true;this.fi.count=m;this.fi.visible=m>0;this.fi.instanceMatrix.needsUpdate=true},
 // ---------- one clock
 run(c,dt){const t=c.t,f=c.f,E=c.e,X=c.X1,D=c.D,o=c.o,at=(T,fn)=>{if(t>=T&&!E[T]){E[T]=1;fn()}},hw=f.rig&&f.rig.headW,g=this.g,B=this.BT;g.visible=true;this.dt_=dt;if(this.j&&t>1.2&&t<B)this.step();
  if(c.on){if(t<c.L)c.hold();else if(G.fin&&!NET.guest&&G.state=='play')G.after=Math.min(G.after,.02);at(.4,()=>SND.p('cfk'));at(1.05,()=>SND.p('cgp'));
   this.GN.forEach(([T,n],i)=>at(T+.0003*i,()=>{SND.p('cRi');G.shake(.12+.05*i);if(i<3){for(let j=0;j<2;j++)SND.p('cRq');if(hw)G.num(f,'ฮึก!',3,hw.x-D*.7,hw.y+.35)}else SND.p('cRq');fx.ring(X,.06,0,.8+.35*i,i%2?'#c05aff':'#f4d0ff',.35,true);const k=Math.min(n,8);for(let j=0;j<k*2;j++){const e=this.W[Math.min(this.N-1,n-1+(j%n))];fx.em(fx.puff,{x:X+D*e.x+R(-.1,.1),y:R(.2,.7),z:e.z+.1,vx:R(-1,1),vy:R(.4,1.4),dr:1.6,d:R(.3,.6),s:R(.10,.22),c:lin(j%2?'#e0b0ff':'#ffffff'),al:.8})}}));
   at(1.55,()=>{if(o)c.say(o,'?')});at(2.55,()=>{if(o)c.say(o,'??')});at(3.5,()=>{if(o)c.say(o,'!!!')});at(3.72,()=>SND.p('dash'));at(3.96,()=>{SND.p('hvy');G.shake(.2);if(hw)G.num(f,'เฮ้!',3,X+D*1.7,2.1)});at(4.0,()=>SND.voice('cg_p1',f.id));for(let i=0;i<5;i++)at(4.12+i*.2417,()=>{SND.p('land');G.shake(.10)});for(let i=0;i<5;i++)at(5.44+i*.15,()=>SND.p('cep'));at(6.02,()=>SND.p('rise'));at(6.42,()=>SND.p('land'));at(6.64,()=>{SND.p('land');G.shake(.15)});at(6.86,()=>SND.voice('cg_p2',f.id));
   at(6.95,()=>SND.p('cfk'));at(7.1,()=>SND.p('cfk'));at(7.3,()=>SND.p('fire'));at(7.24,()=>SND.p('cez'));at(7.5,()=>{if(o)c.say(o,'!!!')});
   // from the bottom up
   this.LY.forEach((n,k)=>at(B+.085*k+.0001,()=>{SND.p('cgb');G.shake(.4);fx.lt(X,1,'#e0a0ff',9);fx.ring(X,this.ty(k)+.3,.2,2.6,k%2?'#c05aff':'#ffd0ff',.4);if(!k){c.kill();fx.crack(X,2.6,'#c05aff')}for(let i=0;i<(GFX.lo>2?6:12);i++){const a=i*2.4;fx.em(fx.spark,{x:X+Math.cos(a),y:this.ty(k)+.4,z:.4,vx:Math.cos(a)*R(3,8),vy:R(1,6),vz:Math.sin(a)*3,g:9,d:R(.5,1),s:R(.1,.26),c:lin(i%3?'#e08aff':'#fff0a0')})}}));
   at(8.52,()=>{SND.p('cfb');SND.p('cgB');SND.p('cew');if(!RM)G.flash('#f0d8ff',1);G.shake(1.2);fx.ring(X,.08,0,13,'#c05aff',.9,true)});at(this.H0-.02,()=>this.wreck(c));at(this.H0+.05,()=>SND.p('cRh'));at(9.6,()=>SND.p('ceq'));at(10.2,()=>{SND.p('ceq');if(o&&!o.giant)SND.p('cel')});at(10.9,()=>SND.p('cRh'));
   at(this.H1,()=>{SND.p('cgp');SND.p('cep');if(!RM)G.flash('#ffffff',.9);fx.ring(X,this.OY,this.OZ,3,'#f0d0ff',.5)});at(12.40,()=>{SND.p('land');SND.p('clang');G.shake(.45);fx.smoke(X,.08,10,.5,'#b8a8c8',3)});at(12.56,()=>SND.p('land'));at(this.LD,()=>{SND.p('cep');SND.p('cgp');fx.sparks(X,.6,12,'#ffd86a','#ffffff',5)});
   at(12.84,()=>{SND.p('gong');if(G.fin&&!G.tw&&!(G.tm&&G.tm.raid)&&c.o)G.say('ตายคู่!','ko',1300)});(c.V||[]).forEach((v,i)=>at(13.0+i*.2,()=>{SND.p('land');for(let j=0;j<3;j++)G.num(v,'999+',3,v.cdl+R(-.5,.5),1.3+j*.45)}));at(13.5,()=>SND.p('cRq'));at(13.62,()=>SND.voice('cg_ko',f.id));at(14.62,()=>{SND.p('cRi');G.shake(.12)});
   if(dt>0&&t>this.H0+.2&&t<this.H1-.1&&R()<dt*(GFX.lo>2?20:46)){const a=R(0,TAU),r=R(4,11);fx.em(fx.puff,{x:X+Math.cos(a)*r,y:this.OY+Math.sin(a)*r*.5,z:this.OZ+R(0,3),vx:-Math.cos(a)*r*1.5-Math.sin(a)*3,vy:-Math.sin(a)*r*.75+Math.cos(a)*2,dr:.2,d:.62,s:R(.10,.30),c:lin(['#c05aff','#f0d0ff','#5a4a68'][Math.floor(R(3))]),al:.7})}}
  this.crowd(c,t);this.show(c,t,dt);this.puff(c,t);if(t>this.H0)this.rub(c,(t-this.H0)*1.55,5.3)},
 show(c,t,dt){const X=c.X1,D=c.D;this.g.position.set(0,0,0);
  // the hole
  {const h=this.ho,T=t-this.H0,u=clamp(T/.45),e=clamp((t-this.H1+.34)/.34),s=T>0&&t<this.H1?(ez.b(u)*(1+.42*clamp(T/2.6)))*(1-ez.i(e))*(1+.03*Math.sin(t*31)):0;h.visible=s>.01;h.position.set(X,this.OY,this.OZ);h.scale.setScalar(Math.max(.01,s*1.05));h.rotation.set(.42+.05*Math.sin(t),0,.30*D+.05*Math.sin(t*1.3));this.r1.rotation.y=t*5.5;this.r2.rotation.y=t*3.1;this.r3.rotation.set(PI/2-.42,0,0);this.r3.rotation.z=t*4;
   const k=T>0&&t<this.H1?.34*clamp(T/.6):0;this.dk.visible=k>0;this.dk.position.set(X,6,-60);this.dk.material.opacity=k}
  const d=clamp((t-8.52)/.6);this.dm.visible=d>0&&d<1;if(this.dm.visible){this.dm.position.set(X,3,-.6);this.dm.scale.setScalar(.6+11*ez.o(d));this.dm.material.opacity=.8*(1-d)*(1-d)}
  // the box: falls, bounces, thinks, opens
  {const b=this.bx,l=this.li,T=t-12.06,on=T>0;b.visible=l.visible=on;if(on){const y=T<.34?3.3*(1-(T/.34)**2):T<.50?.55*Math.sin((T-.34)/.16*PI):0,s=T<.34?ez.b(clamp(T/.12)):1,q=T>.34&&T<.5?.08*Math.sin((T-.34)/.16*PI):0;b.position.set(X,y,.2);b.rotation.set(0,D>0?0:0,q);b.scale.set(s,s,s);const u=clamp((t-this.LD)/.55),e=ez.o(u);l.position.set(X-D*2.35*e*1.0,y+.52+1.6*Math.sin(u*PI)-.50*e*(u>=1?1:e),.2-.55*e);l.rotation.set(0,0,q+D*(e*TAU*1.0+(u>=1?-.10:0)));l.scale.setScalar(s);this.ct.scale.y=lerp(.42,1,ez.b(clamp((t-this.LD-.10)/.24)));const w=Math.sin(t*6.5),h=t>14.6&&t<14.85?.12*Math.sin((t-14.6)/.25*PI):0;this.me.position.y=.19+h+.012*Math.abs(Math.sin(t*6.5));this.me.rotation.set(0,-PI/2+.35*-1*1,.05*w);this.fl.position.set(.86,.40+h,.50);this.fl.rotation.set(0,0,-.10+.34*w)}}
  {const H=this.H,q=clamp((t-13.05)/.9),n=1-q;H.visible=t>13.05;H.position.set(X+D*(1.75+.9*Math.sin(q*7)*n),.08+5*n*(1-.2*Math.sin(q*16)*n),.65+.3*Math.cos(q*7)*n);H.rotation.set(.5*Math.cos(q*7)*n,q*4,.5*Math.sin(q*7)*n+.16);H.scale.setScalar(1.25)}},
 // ---------- the camera
 cam(c,dt){const t=c.t,D=c.D,X=c.X1,w=port?1.45:1;let S,k,r=8;
  if(t<1.0)S=[c.X0-D*(1.3-.3*t),.6,(2.9-.5*t)*(port?2.1:1),c.X0-D*.1,.42],k=1;else if(t<1.92){const u=(t-1)/.92;S=[X+D*(.8-.2*u),.95,(3.3-.3*u)*w,X+D*.10,.72];k=2}
  else if(t<3.72){const u=ez.s((t-1.92)/1.8);S=[X+D*(1.0+.3*u),1.2+1.1*u,(4.2+2.8*u)*w,X+D*(.5+.4*u),.80];k=3}
  else if(t<5.42){const u=(t-3.72)/1.7;S=[X+D*(2.6-.9*u),1.0+.3*u,(5.6-.2*u)*w,X+D*(2.3-.7*u),1.10];k=4}
  else if(t<6.80){const u=ez.s(clamp((t-5.42)/1.2));S=[X+D*(1.6-.6*u),.8+1.4*u,(6.2+1.7*u)*w,X+D*.1,1.0+1.25*u];k=5}
  else if(t<7.45){const u=(t-6.8)/.65;S=[X+D*.25,3.75,(3.0-.25*u)*w,X+D*.10,3.72];k=6}
  else if(t<8.62){const u=(t-7.45)/1.17;S=[X-D*(.8-.4*u),1.5,(10.2-1.0*u)*w,X,2.3];k=7}
  else if(t<9.25){const u=(t-8.62)/.63;S=[X-D*1.6,2.3,(port?15:11.5)+1.4*u,X,2.9];k=7;r=6}
  // somebody swims
  else if(t<10.45&&c.o&&!c.o.giant){const u=(t-9.25)/1.2;S=[X+D*(3.6+.2*u),1.95,(port?8.8:6.6)-.3*u,X+D*((port?3.0:2.35)-.2*u),2.15];k=8}
  else if(t<this.H1+.06){const u=clamp((t-10.45)/1.5);S=[X-D*(2.2-1.4*u),1.6+.7*u,(port?20:17)-1.8*u,X,3.5];k=9}
  else if(t<13.45){const u=clamp((t-12.08)/1.3);S=[X+D*.5,2.5-.1*u,(6.4-1.0*u)*(port?1.35:1),X+D*.08,.62];k=10}
  else{const u=ez.s(clamp((t-13.45)/1.2));S=[X+D*(.55-.05*u),lerp(1.95,1.62,u),(3.9-.7*u)*(port?1.42:1),X+D*.30,.52];k=11}
  const cut=c.ks!==k||t<.03;c.ks=k;_t1.set(S[0],S[1],S[2]);_t2.set(S[3],S[4],0);const e=cut?1:1-Math.exp(-dt*r);cp.lerp(_t1,e);cl.lerp(_t2,e);G.sh*=Math.exp(-dt*3.2);const s=Math.min(1,G.sh)*(k==6?.08:.22);cam.position.set(cp.x+Math.sin(rt*61)*s,Math.max(.25,cp.y+Math.sin(rt*73+1)*s),cp.z);cam.up.set(0,1,0);cam.lookAt(cl);cam.clearViewOffset();return true}
});
