// The red soup ends the way every dare does. The fire in his fists goes out, so he looks for some more of it: one chili, whole.
// Then he needs water, and somebody kind hands him a bucket. Nobody has read the label. After that there is a volcano where the
// two of them stood, and one of them is the special of the day. Clock, score and waiting are chef3.js's; stones and ruin chef7.js's.
const CGR=Object.assign(Object.create(CGZ),{g:null,L:null,j:null,rk:0,dm_:0,sm:null,U:null,pu:null,BT:9.30,TN:2,MD:0,HC:()=>0,
 EV:[[9.30,0,.8,.4,1.7],[9.36,-3.4,.9,-1.6,1.7],[9.40,3.5,1.0,-1.6,1.8],[9.62,-2.6,5.6,-3.4,1.9],[9.78,2.8,6.6,-3.6,2.0],[9.95,-4.8,1.2,-2,2.4],[10.15,5.0,1.3,-2,2.5],[10.4,.3,9.2,-3,2.2],[10.75,-7.5,1.4,-5,2.5],[10.95,7.8,1.6,-6,2.8],[11.05,-12,2,-11,3.4],[11.20,3.8,1.5,-9,2.4],[11.36,13.5,2.4,-13,3.8],[11.50,-5.5,1.6,-14,3.0],[11.66,-17,3,-20,4.6],[11.82,9.5,2.6,-19,4.0],[11.95,-9.5,1.2,-6,2.6],[12.08,-6.5,1.6,-9,2.9],[12.20,-1.8,1.4,-12,2.6]],
 // he stays put, the other one stands a little way off, and the mountain comes up between them
 lay(c){const D=c.D;c.XS=c.X1;c.XF=c.X1+D*2.4;c.X1=c.XF-D*.55;(c.V||[]).forEach((v,i)=>{v.cdl=i?c.X1+D*(1.1+i*1.15):v.giant?c.X1+D*2.2:c.X1;if(Math.abs(v.cdl)>7.2)v.cdl=c.X1-D*(1.1+i*1.15)});this.hp0=null},
 begin(c){this.H.geometry=cgHat(ckOf(c.f))},
 at(c,t,q){const D=c.D;q.y=0;q.z=0;q.f=D;q.x=lerp(c.X0,c.XS,ez.s(clamp((t-1)/.5)));
  if(t>4.2){const p=t=>{const u=clamp((t-4.2)/1.8),a=PI+ez.s(u)*TAU*2,r=lerp(2.4,1.42,clamp(u*5))-.34*clamp((u-.85)/.15);return[c.XF+D*Math.cos(a)*r,Math.sin(a)*r*.85]},A=p(t),B=p(Math.min(6,t+.04));q.x=A[0];q.z=A[1];q.f=t>5.9?D:B[0]>=A[0]?1:-1;q.y=t<6?.10*Math.abs(Math.sin(t*16)):0}
  if(t>8.55){q.x+=.03*Math.sin(t*75);q.y=.5*ez.i(clamp((t-8.7)/.6))}return q},
 K(f){const b=f.rig.base,m=o=>({...b,sp:0,fl:0,...o}),dn=f.M.P.down,st={hy:.84,ln:.06,hd:0,tw:.2,sp:-.5,ax:.16,ay:-.34,az:.34,bx:.16,by:-.34,bz:-.34,fax:-.24,fbx:.26,g:0},hold={...st,sp:-.8,ln:-.06,hd:.10,ax:.40,ay:.06,az:.10,bx:.06,by:-.40,bz:-.34};
  return[[0,dn],[1.0,dn],[1.3,m({hy:.46,ln:.60,hd:.2,ax:.32,ay:-.42,az:.24,bx:.32,by:-.42,bz:-.24,fax:-.40,fbx:.22,g:0})],[1.55,m({...st,ax:.34,ay:-.10,bx:.34,by:-.10,hd:.36,ln:.14})],[1.80,m({...st,ax:.34,ay:-.06,bx:.34,by:-.06,hd:.36,ln:.12,sp:-.8})],[1.98,m({...st,tw:-.4,ax:-.22,ay:.02,az:.30,hd:-.1,sp:-.7})],[2.20,m({...hold,ay:.34,hd:-.20,ax:.34})],[2.50,m({...hold,ay:.36,hd:-.24,ax:.32})],[2.68,m({...hold,ln:-.22,hd:-.50,ax:.24,ay:.30,az:.06})],[2.86,m({...hold,ln:-.02,hd:.02,ax:.20,ay:-.10,az:.26})],[3.2,m({...st,sp:-.9})],[4.2,m({...st,sp:-.9})]]},
 pose(c,t){const f=c.f,m=o=>({...f.rig.base,sp:0,fl:0,...o}),K=c.k_||(c.k_=this.K(f));
  if(t<3.2){let i=1;while(i<K.length-1&&t>K[i][0])i++;const a=K[i-1],b=K[i];return mixP({},a[1],b[1],ez.s(clamp((t-a[0])/(b[0]-a[0]))))}
  // it arrives
  if(t<4.2){const u=clamp((t-3.2)/.35),j=.04*Math.sin(t*66)*u,e=ez.b(clamp((t-3.55)/.18));return m({hy:lerp(.78,.96,e)+j*.5,ln:-.06-.20*e+j,hd:lerp(.10,-.42,e)+j,tw:0,sp:-.95,ax:lerp(.16,.0,e),ay:lerp(-.34,.12,e),az:lerp(.34,.58,e)+j,bx:lerp(.16,.0,e),by:lerp(-.34,.12,e),bz:lerp(-.34,-.58,e)-j,g:0,fax:-.24,fbx:.26,faz:.20,fbz:-.20})}
  if(t<6.0){const p=t*18,w=Math.sin(t*25);return m({hy:.82+.03*Math.abs(Math.sin(p)),ln:.30,hd:-.30,tw:.3*Math.sin(p),ax:.02,ay:.42+.10*w,az:.36,bx:-.06,by:.42-.10*w,bz:-.36,g:0,fax:-.05+Math.cos(p)*.44,fay:Math.max(0,Math.sin(p))*.26,fbx:-.05-Math.cos(p)*.44,fby:Math.max(0,-Math.sin(p))*.26})}
  const ho={hy:.86,ln:.04,hd:0,tw:0,sp:-.55,ax:.40,ay:-.14,az:.20,bx:.40,by:-.14,bz:-.20,g:0,fax:-.26,fbx:.26,faz:.16,fbz:-.16};
  if(t<6.35)return m({...ho,ln:.16});if(t<7.3){const g=.05*Math.sin(t*17);return m({...ho,sp:-.75,ln:-.26,hd:-.44+g,ax:.28,ay:.30,az:.17,bx:.28,by:.30,bz:-.17})}
  if(t<7.95)return m({...ho,sp:-.8,ln:-.06,hd:-.14,ay:-.24,by:-.24});if(t<8.55)return m({...ho,sp:-.75,ln:.12,hd:.34,ay:-.02,by:-.02});
  const j=.05*Math.sin(t*80);return m({...ho,sp:-1.15,hy:.80+j*.4,ln:j,hd:-.06+j,ax:.05,ay:.30,az:.46,bx:.05,by:.30,bz:-.46})},
 hot(t){return t<1.4?0:t<3.2?.05:t<3.6?lerp(.1,1,(t-3.2)/.4):t<6.4?.85+.15*Math.sin(t*30):t<7.2?lerp(.9,.0,(t-6.4)/.8):t<8.6?0:clamp((t-8.6)/.35)*(.8+.2*Math.sin(t*60))},
 body(c,f,dt){const t=c.t,r=f.rig;if(t>=this.BT+.04){f.cdh=1;r.show(false);if(f.bl)f.bl.visible=false;return true}const q=this.at(c,t,c.q||(c.q={})),P=this.pose(c,t);mixP(c.P,c.P,P,1-Math.exp(-dt*(t>4.2&&t<6?34:24)));
  r.hot=this.hot(t);r.nof=t>.45&&t<3.5||t>6.9&&t<8.6;{const h=clamp(t>4.2&&t<6.4?1:r.hot),m=r.mat.color;if(!r.c1_)r.c1_=m.clone();m.copy(r.c1_);m.r*=1+.35*h;m.g*=1-.50*h;m.b*=1-.62*h}r.ex=t<1.1?'h':t<2.0?'n':t<2.55?'w':t<2.8?'a':t<3.2?'w':t<6.3?'a':t<7.3?'n':t<7.95?'w':t<8.55?'n':'a';r.apply(c.P,q.x,q.y,q.f,dt,{air:q.y>.3,z:q.z,wx:0});
  // cheeks: a chili, then half a bucket
  const m=r.n.head,s=m.s0_||(m.s0_=m.scale.clone()),w=t>2.74&&t<3.3?1:t>6.4&&t<7.3?.7:0,g=t>3.2&&t<4.2?.10*clamp((t-3.2)/.4)*(1+.4*Math.sin(t*50)):t>8.6?.16*clamp((t-8.6)/.6):0;m.scale.set(s.x*(1+.10*w+g),s.y*(1+g),s.z*(1+.24*w*(1+.3*Math.sin(t*30))+g));r.root.updateMatrixWorld(true);r.headW.set(0,0,0).applyMatrix4(m.matrixWorld);c.shade(f,q);return true},
 // ---------- the kind one
 vic(c,f,dt,rt){const t=c.t,i=f.cdv-1,D=c.D,r=f.rig,B=f.M&&f.M.P;if(REP.on||!B||t<1.5||!c.on&&(i||f.giant||f.hp>0))return false;const L=12.62+i*.2,q=f.cdq||(f.cdq={}),o=B.o||r.base,Z=v=>({...v,sp:0,fl:0}),far=c.XF+D*(i*1.15+(f.giant?1.6:0)),cq=c.q||{x:c.XS,z:0};let P=o,h=true,ex='n',z=26;q.f=-D;q.z=0;q.y=0;
  if(t<this.BT){q.x=lerp(f.cdx,far,ez.s(clamp((t-1.5)/.9)));if(t>4.3&&t<5.9&&!i)q.f=cq.x>q.x?1:-1;
   if(t>3.55&&t<4.1){P={...Z(o),ln:-.20,hd:-.1,ax:.10,ay:.30,az:.28,bx:.10,by:.30,bz:-.28};ex='h';q.x+=.02*Math.sin(t*70)}
   else if(t<5.15)P=Z(o);else if(t<6.12&&!i&&!f.giant){P={...Z(o),ln:.10,hd:0,tw:0,ax:.46,ay:-.06,az:.12,bx:.44,by:-.06,bz:-.12,g:0,wa:-1.2};ex='w'}
   else if(t<7.95){P={...Z(o),g:0};ex=t>6.5?'w':'n'}else if(t<8.6)P={...Z(o),ln:.30,hd:.12,ax:.10,ay:-.30};
   else{const j=.03*Math.sin(t*70);P={...Z(o),hy:(o.hy||.8)*.92,ln:-.10+j,hd:-.12,ax:.14,ay:.44,az:.24,bx:.14,by:.44,bz:-.24,g:0};ex='h';q.x+=j;q.y=.45*ez.i(clamp((t-8.75)/.55))}}
  else if(f.giant)h=t>12.4;
  // up on the fountain, like a ball at the fair
  else if(t<10.95){const T=t-this.BT;if(i){h=T<.7;q.x=far+D*7*T;q.y=9*T;P={...Z(B.air),sp:T*9,fl:T*6}}else{q.x=lerp(far,c.X1,clamp(T*4))+.35*Math.sin(t*5);q.z=-.6;q.y=(3.2+4.6*ez.o(clamp(T/.55)))*clamp(T*6)+.45*Math.sin(t*9);P={...Z(B.air),sp:T*9,fl:.5*Math.sin(t*7)}}ex='h';z=60}
  else if(t<L-.36||i==0&&t<12.4)h=false;
  // today's special
  else if(!i){const a=t*2.1;q.x=c.X1-D*.12;q.f=D;q.y=.52;q.z=.15;P={...Z(o),hy:.86,ln:0,hd:0,tw:0,fl:-PI/2,sp:a,ax:.06,ay:-.42,az:.20,bx:.06,by:-.42,bz:-.20,wa:-1.5,g:0,fax:0,fbx:0,faz:.09,fbz:-.09,fay:0,fby:0};ex=(t%2.6)<1.3?'h':'n';z=99}
  else{const s=clamp((L-t)/.36);q.x=f.cdl;q.f=f.face;q.y=s>0?7*s*(1.6-.6*s):0;P=s>0?{...Z(B.air2),fl:1.2+s*6}:{...B.down,sp:0};ex='h'}
  if(!h){r.show(false);if(f.bl)f.bl.visible=false;return true}if(!r.root.visible)r.show(true);
  if(f.giant){f.D0.call(f,dt,rt);const p=r.root.position,k=t<this.BT?1:.72;if(r.ropes)r.ropes.forEach(z=>z.m.visible=false);p.x=t<this.BT?q.x:f.cdl;p.y=0;p.z=t<this.BT?-.6:0;r.root.scale.multiplyScalar(k);r.root.updateMatrixWorld(true);return true}
  if(r.c0_)r.mat.color.copy(t<10.95?r.c0_:SOOT_);mixP(f.cdP,f.cdP,P,1-Math.exp(-dt*z));if(t>this.BT){f.cdP.sp=P.sp;f.cdP.fl=P.fl}r.ex=ex;r.apply(f.cdP,q.x,q.y,q.f,dt,{air:q.y>.3&&t>this.BT&&t<12,z:q.z,wx:0});if(f.trail)f.trail.push(r.tipW,r.midW,dt,false);if(f.am)f.am.visible=false;if(f.rigs)for(const g of f.rigs)if(g&&g.dg&&g.dg.g)g.dg.g.visible=false;c.shade(f,q);if(t>this.BT&&(t<L-.36||!i)&&f.bl)f.bl.visible=false;return true},
 // ---------- things
 make(c){if(this.g)return;const g=this.g=new THREE.Group(),M=(q,m,p=g)=>{const o=new THREE.Mesh(q,m);o.userData.ng=1;o.frustumCulled=false;p.add(o);return o},G_=(fn,m=MAT.body,p=g)=>{const b=new GB();fn(b);return M(b.geo(),m,p)},LV=['#ff3a0a','#ff7a14','#ffb42a','#fff0a0'];g.visible=false;c.g.add(g);
  this.ch=G_(b=>{tube(b,[-.30,0,0],[.00,.07,0],.045,.090,'#d81420',7);tube(b,[0,.07,0],[.26,.03,0],.090,.080,'#ff3a34',7);tube(b,[-.30,0,0],[-.46,-.10,0],.045,.010,'#a80c18',6);tube(b,[.26,.03,0],[.30,.04,0],.085,.060,'#3a8a3a',7);tube(b,[.30,.04,0],[.44,.13,0],.026,.018,'#2a6a2a',5);b.add(box(.18,.02,.03),'#ffb0a0',[.06,.13,.05],[0,0,-.1],1,0)});
  // the bucket, and what it says on it
  {const b=this.bk=new THREE.Group();g.add(b);G_(k=>{k.add(new THREE.CylinderGeometry(.30,.23,.46,14,1,true),['#5a7a98','#b8d0e4',-.23,.23],[0,0,0],[0,0,0],1,.03);k.add(cyl(.23,.23,.02,14),'#48647e',[0,-.22,0],[0,0,0],1,.02);k.add(new THREE.TorusGeometry(.30,.020,5,18).rotateX(PI/2),'#dce8f2',[0,.23,0],[0,0,0],1,0);k.add(new THREE.TorusGeometry(.262,.014,4,18).rotateX(PI/2),'#8aa4ba',[0,-.02,0],[0,0,0],1,0);for(let i=0;i<8;i++){const a=(i+.5)/8*PI,A=i/8*PI,B=(i+1)/8*PI;tube(k,[Math.cos(A)*.30,.22+Math.sin(A)*.26,0],[Math.cos(B)*.30,.22+Math.sin(B)*.26,0],.012,.012,'#e8eef4',4)}},(()=>{const m=MAT.body.clone();m.side=THREE.DoubleSide;if(MAT.body.onBeforeCompile)m.onBeforeCompile=MAT.body.onBeforeCompile;m.customProgramCacheKey=MAT.body.customProgramCacheKey;return m})(),b);
   this.lq=G_(k=>k.add(cyl(.275,.275,.02,14),['#d89a1a','#ffd86a',-.01,.01],[0,.12,0],[0,0,0],1,0),MAT.body,b);
   const k=document.createElement('canvas');k.width=512;k.height=256;const x=k.getContext('2d');x.fillStyle='#fff6d8';x.fillRect(0,0,512,256);x.fillStyle='#d8201a';x.fillRect(0,0,512,34);x.fillRect(0,222,512,34);x.textAlign='center';x.fillStyle='#1c1410';x.font='900 118px sans-serif';x.fillText(LANG.on?'OIL':'น้ำมัน',310,172);
   for(const[s,C]of[[1,'#ff4a14'],[.58,'#ffc42a']]){x.fillStyle=C;x.beginPath();x.moveTo(78,190);x.bezierCurveTo(78-70*s,190,78-52*s,190-70*s,78-14*s,190-128*s);x.bezierCurveTo(78-4*s,190-92*s,78+26*s,190-100*s,78+30*s,190-72*s);x.bezierCurveTo(78+66*s,190-30*s,78+44*s,190,78,190);x.fill()}
   const T=new THREE.CanvasTexture(k);T.anisotropy=4;T.encoding=THREE.sRGBEncoding;const m=M(new THREE.CylinderGeometry(.300,.262,.25,12,1,true,-.78,1.56),new THREE.MeshBasicMaterial({map:T,side:THREE.DoubleSide,fog:false}),b);m.position.y=.045}
  // the mountain
  {const v=this.vo=new THREE.Group();g.add(v);const q=new THREE.CylinderGeometry(.92,3.7,3.4,18,6,true),p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i)+1.7,z=p.getZ(i),a=Math.atan2(z,x),u=y/3.4,k=(1-.42*Math.sin(u*PI)*.75)*(1+.09*Math.sin(a*5+u*3)+.06*Math.sin(a*9-u*7));p.setXYZ(i,x*k,y+(u>.98?.16*Math.sin(a*4+1):0),z*k)}G_(b=>{b.add(q,['#2a1c22','#6a4038',0,3.4],[0,0,0],[0,0,0],1,.22);for(let i=0;i<22;i++){const a=i*2.4,r=3.3+.7*((i*.618)%1);b.add(ico(.30+.22*(i%3)*.5,0),['#2c2026','#5a3e3a',-.3,.4],[Math.cos(a)*r,.10,Math.sin(a)*r*.9],[i,i*.7,i*.3],[1.3,.9,1],.14)}for(let i=0;i<11;i++){const a=i/11*TAU;b.add(ico(.26,0),['#3a2426','#8a4a34',-.2,.3],[Math.cos(a)*.95,3.38+.10*Math.sin(i*2),Math.sin(a)*.95],[i,i*.5,0],[1.2,.9,1],.12)}},(()=>{const m=MAT.body.clone();m.side=THREE.DoubleSide;m.onBeforeCompile=MAT.body.onBeforeCompile;m.customProgramCacheKey=MAT.body.customProgramCacheKey;return m})(),v);
   const rr=u=>(3.7+(.92-3.7)*u)*(1-.32*Math.sin(u*PI));this.la=G_(b=>{b.add(cyl(.94,.94,.10,18),['#ff8a1e','#ffe86a',-.05,.05],[0,3.24,0],[0,0,0],1,.02);for(let i=0;i<8;i++){const a=.35+i/8*TAU+.2*Math.sin(i*4),n=6;let y=3.40;for(let j=0;j<n;j++){const u0=1-j/n*(.72+.28*((i*.618)%1)),u1=1-(j+1)/n*(.72+.28*((i*.618)%1)),A=a+.13*Math.sin(j*1.3+i),B=a+.13*Math.sin((j+1)*1.3+i),w=.14+.05*j*.7;tube(b,[Math.cos(A)*(rr(u0)+.02),u0*3.4+(j?0:.06),Math.sin(A)*(rr(u0)+.02)],[Math.cos(B)*(rr(u1)+.02),u1*3.4,Math.sin(B)*(rr(u1)+.02)],w,w*1.08,LV[(j+i)%3===0?2:j<2?2:j<4?1:0],6);if(j==n-1)b.add(ico(w*1.5,1),LV[0],[Math.cos(B)*rr(u1),u1*3.4,Math.sin(B)*rr(u1)],[0,0,0],[1.1,.7,1.1],.05)}}},MAT.glow,v)}
  // what comes out of it
  {const f=this.fo=new THREE.Group();g.add(f);this.f1=G_(b=>{for(let i=0;i<26;i++){const u=i/26,r=(.62+.30*Math.sin(i*2.7))*(1-.35*u)+.55*Math.max(0,u-.75);b.add(ico(r,1),LV[(i*7)%4],[.30*Math.sin(i*2.1)*(1+u),u*6.4,.30*Math.cos(i*1.7)*(1+u)],[i,i*.6,0],[1,1.45,1],.16)}},MAT.glow,f);
   const arc=(n,R_,H_,C,w)=>b=>{for(let i=0;i<n;i++){const a=i/n*TAU+.2*Math.sin(i*5),k=.75+.5*((i*.618)%1),p=u=>[Math.cos(a)*R_*k*u,6.0+H_*(u*1.6-u*u*2.6),Math.sin(a)*R_*k*u*.8],m=7;for(let j=0;j<m;j++){const s=w*(1-.55*j/m);if(j%2==0||j<4)tube(b,p(j/m),p((j+1)/m),s,s*.88,C[(i+j)%C.length],5)}b.add(ico(w*1.0,1),C[(i+1)%C.length],p(1.05),[i,0,i],[1,1.3,1],.1)}};this.f2=G_(arc(9,4.4,3.2,LV,.26),MAT.glow,f);this.f3=G_(arc(7,2.6,4.2,[LV[2],LV[3],LV[1]],.20),MAT.glow,f)}
  this.dm=M(new THREE.IcosahedronGeometry(1,2),new THREE.MeshBasicMaterial({color:lin('#fff0c0'),transparent:true,fog:false,depthWrite:false}));this.dm.renderOrder=6;
  // smoke standing over it
  this.sk=G_(b=>{for(let i=0;i<22;i++){const u=i/22,a=i*2.4,r=.5+2.7*u;b.add(ico(.95+.85*u,1),['#2a2024',u<.35?'#a8482a':'#6a5452',-1,1.2],[Math.cos(a)*r*.55+1.2*u*u,u*6.2,Math.sin(a)*r*.4],[i,i*.4,0],[1.1,.9,1],.16)}});
  // the kitchen
  this.gr=G_(b=>{for(const s of[-1,1]){tube(b,[s*1.55,0,.15],[s*1.45,1.42,.15],.070,.055,['#5a3a22','#9a6a3a'],6);tube(b,[s*1.45,1.36,.15],[s*1.62,1.72,.15],.050,.040,'#8a5a32',5);tube(b,[s*1.45,1.36,.15],[s*1.30,1.72,.15],.050,.040,'#8a5a32',5)}});
  this.sp=G_(b=>{tube(b,[-2.0,0,0],[2.0,0,0],.036,.036,'#c8ccd4',7);spike(b,[2.0,0,0],[2.32,0,0],.05,'#e8ecf4',5,1);tube(b,[-2.0,0,0],[-2.0,.34,0],.03,.03,'#a8acb8',5);tube(b,[-2.0,.34,0],[-2.26,.34,0],.045,.045,'#8a5a32',6);for(const[x,C]of[[1.12,'#d81420'],[1.36,'#3aa03a'],[-1.15,'#f4e4c0'],[-1.40,'#d81420']])b.add(ico(.15,1),C,[x,0,0],[.3,x,0],[.75,1,1],.06)});
  this.H=cfHat().mesh(MAT.body);this.H.userData.ng=1;g.add(this.H);
  // one arm, one shaker
  this.am=G_(b=>{tube(b,[0,-.60,0],[0,.02,0],.115,.088,'#5a3a34',9);b.add(ico(.145,1),['#5a3a34','#8a5a48',-.05,.35],[0,.14,0],[0,0,0],[1,.95,1.05],.03);b.add(cyl(.085,.10,.28,9),['#e8f0f8','#ffffff',.2,.5],[.12,.28,0],[0,0,-.5],1,.02);b.add(cyl(.09,.09,.07,9),'#a8b0ba',[.20,.42,0],[0,0,-.5],1,.02);for(let i=0;i<4;i++)b.add(ico(.052,1),'#8a5a48',[.16,.10+i*.055,.08],[0,0,0],[1.1,.62,1.5],.02)});this.pufs()},
 // ---------- one clock
 run(c,dt){const t=c.t,f=c.f,E=c.e,X=c.X1,D=c.D,o=c.o,kin=o&&!o.giant,at=(T,fn)=>{if(t>=T&&!E[T]){E[T]=1;fn()}},hw=f.rig&&f.rig.headW,g=this.g;g.visible=true;this.dt_=dt;if(this.j&&t>1.2&&t<this.BT)this.step();
  if(c.on){if(t<c.L)c.hold();else if(G.fin&&!NET.guest&&G.state=='play')G.after=Math.min(G.after,.02);const pf=(n,C,x,y,z,o={})=>{for(let i=0;i<n;i++)fx.em(fx.puff,{x:x+R(-.1,.1),y:y+R(-.1,.1),z:z+R(-.1,.1),vx:R(-.5,.5),vy:R(.5,1.6),dr:1.2,d:R(.5,1),s:R(.10,.24),c:lin(C[i%C.length]),al:.7,...o})},hd=(k,q)=>{const n=f.rig.n;return _v3.set(0,-.34,0).applyMatrix4(n['fa'+k].matrixWorld)};
   at(.20,()=>SND.p('cfk'));at(.45,()=>{SND.p('cer');for(const k of['A','B']){const h=hd(k);pf(5,['#8a7c7c','#d8ccc8'],h.x,h.y,h.z)}});at(1.30,()=>SND.p('hvy'));at(1.62,()=>{SND.p('cer');c.say(f,'ไฟดับ!?');for(const k of['A','B']){const h=hd(k);pf(4,['#8a7c7c','#d8ccc8'],h.x,h.y+.1,h.z)}});
   at(2.02,()=>{SND.p('rise');SND.voice('cg_r1',f.id)});at(2.74,()=>{SND.p('cem');if(hw)G.num(f,'หม่ำ!',3,hw.x+D*.7,hw.y+.1)});at(3.0,()=>SND.p('cem'));at(3.22,()=>{SND.p('cei')});at(3.55,()=>{SND.p('cRw');SND.p('fire');SND.voice('cg_r2',f.id);G.shake(.5);if(o)c.say(o,'!!');if(hw)fx.ring(hw.x,hw.y,.2,1.4,'#ff5a1e',.4)});at(3.85,()=>SND.p('cRw'));
   for(const T of[4.2,4.7,5.2,5.6])at(T,()=>SND.p(T==4.2?'dash':'fire'));at(4.32,()=>SND.voice('cg_r3',f.id));at(5.16,()=>{SND.p('cgp');if(kin)c.say(o,'น้ำมาแล้ว!')});at(6.05,()=>{SND.p('hvy');fx.smoke(this.at(c,6.05,{}).x,.08,6,.4,'#d8c8b8',2.6)});for(const T of[6.45,6.66,6.87,7.08])at(T,()=>{SND.p('cgg');G.shake(.08)});at(7.30,()=>SND.p('cgu'));at(7.36,()=>SND.voice('cg_r4',f.id));
   at(7.97,()=>SND.p('cep'));at(8.10,()=>SND.voice('cg_r5',f.id));at(8.58,()=>{SND.p('hvy');SND.p('ceq');G.shake(.5);if(o)c.say(o,'!!!')});at(8.72,()=>SND.p('cez'));for(const T of[8.75,8.88,9.0,9.1,9.2])at(T,()=>{G.shake(.3);fx.crack(X+R(-1,1),1.6,'#ff7a1e');fx.debris(X+R(-2,2),.1,5,'#5a4038',6)});
   if(dt>0&&hw){if(t>3.55&&t<6.1){// ears and mouth
     if(R()<dt*70)for(const s of[-1,1])fx.em(fx.puff,{x:hw.x,y:hw.y+.05,z:hw.z+s*.28,vx:t<4.2?s*D*1.4*R(.5,1):R(-.5,.5),vy:R(1.4,3),vz:s*R(1,2.4),dr:1.4,d:R(.4,.8),s:R(.10,.24),c:lin('#ffffff'),al:.7});if(R()<dt*80)fx.em(fx.fire,{x:hw.x+f.rig.face*.2,y:hw.y-.06,z:hw.z+.12,vx:f.rig.face*R(2,5)*(t<4.2?1:.6),vy:R(.4,2.6),vz:R(-.4,1),dr:1.6,d:R(.25,.5),s:R(.18,.42),c:lin(['#fff0a0','#ff9a1e','#ff3a10'][Math.floor(R(3))]),e:1})}
    if(t>7.3&&t<7.9&&R()<dt*16)pf(1,['#ffffff'],hw.x+D*.2,hw.y,hw.z+.2);if(t>8.6&&t<this.BT&&R()<dt*60)fx.em(fx.fire,{x:X+R(-2.4,2.4),y:.05,z:R(-1,1),vx:R(-.5,.5),vy:R(3,7),g:6,d:R(.4,.8),s:R(.12,.34),c:lin(LVC[Math.floor(R(3))]),e:1})}
   this.boomR(c,at)}
  this.show(c,t,dt);this.puff(c,t);const T=t-this.BT;if(T>0)this.rub(c,T<1.6?Math.max(0,T-.12)*.44:.65+(T-1.6)*.95)},
 boomR(c,at){const X=c.X1,D=c.D,f=c.f,B=this.BT;at(B+.001,()=>{SND.p('cfb');SND.p('cgB');SND.p('cRv');if(!RM)G.flash('#fff0c0',1);G.shake(1.3);c.kill();const n=GFX.lo>2?24:60;fx.ring(X,.06,0,16,'#ff7a1e',1.1,true);fx.ring(X,.08,0,11,'#ffd86a',.9,true);fx.lt(X,2.4,'#ffb45a',16);for(let i=0;i<n;i++){const a=i*2.4,k=R(1,8);fx.em(i%3?fx.spark:fx.rock,{x:X,y:2,z:-.6,vx:Math.cos(a)*k,vy:R(9,20),vz:Math.sin(a)*k*.6,g:12,d:R(1.4,2.6),s:R(.14,.42),c:lin(LVC[i%4]),b:i%3?0:1})}});
  at(B+.10,()=>this.wreck(c));for(const T of[9.75,10.2,10.65])at(T,()=>{SND.p('cgB');SND.p('ceq');G.shake(.55)});at(10.95,()=>{SND.p('cew');SND.p('ceq');if(!RM)G.flash('#ffb45a',.7);G.shake(.7)});
  this.EV.forEach(([T,x,y,z,r],i)=>{if(T>10.7)at(T,()=>{SND.p(r>2.6?'cgB':'cgb');G.shake(.16*r);fx.lt(X+x*D,2,'#ffb45a',7);const n=GFX.lo>2?4:9;for(let j=0;j<n;j++)fx.em(fx.rock,{x:X+x*D,y:.6,z,vx:R(-6,6),vy:R(6,13),vz:R(-2,5),g:13,d:R(1,1.7),s:R(.15,.45)*Math.sqrt(r),c:lin(j%2?'#4a3a40':'#ff8a2a'),b:1})})});
  at(12.52,()=>{SND.p('cRg');if(G.fin&&!G.tw&&!(G.tm&&G.tm.raid)&&c.o)G.say('ตายคู่!','ko',1300)});(c.V||[]).forEach((v,i)=>at(12.66+i*.2,()=>{SND.p('land');G.shake(.25);for(let j=0;j<3;j++)G.num(v,'999+',3,v.cdl+R(-.6,.6),1.5+j*.5)}));at(13.30,()=>SND.p('cRg'));at(13.72,()=>SND.p('cew'));for(const T of[14.0,14.2,14.4,14.6])at(T,()=>SND.p('cRs'));at(14.12,()=>SND.voice('cg_ko',f.id))},
 show(c,t,dt){const X=c.X1,D=c.D,T=t-this.BT,o=c.o,f=c.f,kin=o&&!o.giant&&(t<this.BT||G.f.includes(o)),n=f.rig&&f.rig.n,hw=f.rig&&f.rig.headW;this.g.position.set(0,0,0);
  // the chili
  {const m=this.ch;m.visible=t>1.94&&t<2.78&&!!n&&!!c.on;if(m.visible){const h=_v3.set(0,-.36,0).applyMatrix4(n.faA.matrixWorld),u=ez.i(clamp((t-2.52)/.24)),k=ez.b(clamp((t-1.94)/.18))*(1-.75*u);m.position.set(lerp(h.x,hw.x+D*.2,u),lerp(h.y+.16,hw.y,u)+.5*Math.sin(u*PI),lerp(h.z+.05,hw.z+.2,u));m.rotation.set(0,D>0?0:PI,1.15+u*1.2);m.scale.setScalar(1.15*Math.max(.01,k))}}
  // the bucket goes from hand to hand
  {const b=this.bk;b.visible=t>5.12&&t<this.BT&&!!n&&!!c.on;if(b.visible){const mid=r=>_v3.set(0,-.34,0).applyMatrix4(r.n.faA.matrixWorld).clone().add(_t1.set(0,-.34,0).applyMatrix4(r.n.faB.matrixWorld)).multiplyScalar(.5),A=mid(f.rig),u=ez.s(clamp((t-6.0)/.28));let p;if(kin){const h=mid(o.rig);h.y+=.02;p=h.lerp(A,u)}else{p=A.clone();p.y+=9*Math.pow(1-clamp((t-5.3)/.75),1)}
    const g=ez.s(clamp((t-6.32)/.2))*(1-ez.s(clamp((t-7.28)/.18))),s=ez.b(clamp((t-5.12)/.2));if(g>0){p.x=lerp(p.x,hw.x+D*.24,g);p.y=lerp(p.y,hw.y+.10,g);p.z=lerp(p.z,hw.z+.12,g)}const v=ez.s(clamp((t-7.90)/.24));p.z+=.30*v;p.y+=.10*v;b.position.copy(p);const V_=v,tr=t>8.55?.12*Math.sin(t*80):0;b.rotation.set(-.12*v+tr,lerp(PI,D*-.02,v),D*(1.75*g+.06*Math.sin(t*20)*g)+tr);b.scale.setScalar(Math.max(.01,s*(kin||1?.98:1)));this.lq.visible=t<6.9}}
  const w=T>0&&t<12.45;
  // up with the mountain; by the time we look again it has shrunk to a hearth
  {const v=this.vo;v.visible=T>-.55;const u=ez.o(clamp(T/.42)),sm=t>12.3;v.position.set(X,0,sm?.15:-.6);if(T<0){const k=ez.i(clamp((T+.55)/.55));v.scale.set(.72,.13*k,.62);this.la.visible=k>.5}else if(sm){v.scale.set(.42,.17+.004*Math.sin(t*9),.34);this.la.visible=true}else{const k=.13+.95*u+.05*Math.sin(T*22)*Math.exp(-T*3);v.scale.set(.72+.36*u,k,.62+.38*u);this.la.visible=true}}
  {const q=this.fo;q.visible=w;if(w){const k=ez.o(clamp((T-.04)/.35)),d=1-ez.i(clamp((t-11.9)/.5));q.position.set(X,3.4*Math.min(1,.13+.95*ez.o(clamp(T/.42))),-.6);const j=1+.10*Math.sin(t*23);this.f1.scale.set(j*(.85+.15*Math.sin(t*9)),Math.max(.01,k*d*(1+.10*Math.sin(t*13))),j);this.f1.rotation.y=t*5;for(const[m,a,b]of[[this.f2,1.05,0],[this.f3,.8,.4]]){const u=((T+b)/a)%1,s=clamp(T*2);m.visible=T>.18;m.scale.set(s*(.55+.75*u),s*(1-.10*u)*d,s*(.55+.75*u));m.position.y=-1.4*u*u;m.rotation.y=Math.floor((T+b)/a)*1.9}}}
  {const s=this.sk,u=ez.o(clamp((T-.35)/2.2));s.visible=T>.35&&t<12.45;s.position.set(X,6.6+2.2*u,-2.2);s.scale.set(.5+1.0*u,.2+1.0*u,.5+.8*u);s.rotation.y=.16*t}
  const d=clamp(T/.8);this.dm.visible=T>0&&d<1;if(this.dm.visible){this.dm.position.set(X,.6,-.4);this.dm.scale.setScalar(.8+13*ez.o(d));this.dm.material.opacity=.85*(1-d)*(1-d)}
  // the hearth
  const e=t>12.3;this.gr.visible=this.sp.visible=e&&!!kin;if(e){this.gr.position.set(X,0,0);this.sp.position.set(X,1.44,.15);this.sp.rotation.set(-t*2.1*1,0,0);if(D<0)this.sp.rotation.y=PI;
   if(dt>0&&R()<dt*26)fx.em(fx.fire,{x:X+R(-.45,.45),y:.55,z:.15+R(-.3,.3),vx:R(-.3,.3),vy:R(1.2,2.8),dr:1,d:R(.3,.6),s:R(.14,.34),c:lin(LVC[Math.floor(R(4))]),e:1});if(dt>0&&R()<dt*7)fx.em(fx.puff,{x:X+R(-.7,.7),y:1.7,z:.1,vx:R(-.2,.2),vy:R(.6,1.4),dr:.8,d:R(.8,1.4),s:R(.12,.3),c:lin('#d8ccc8'),al:.5})}
  {const H=this.H,q=clamp((t-12.6)/.9),n=1-q;H.visible=t>12.6;const y=kin?1.72:.72;H.position.set(X+D*(kin?1.02:0)-D*.9*Math.sin(q*7)*n,y+5*n*(1-.2*Math.sin(q*16)*n),.15+.3*Math.cos(q*7)*n*n);H.rotation.set(.5*Math.cos(q*7)*n,q*4,.5*Math.sin(q*7)*n+D*.10+.03*Math.sin(t*4.2));H.scale.setScalar(1.25)}
  // and somebody has to season it
  {const A=this.am,a=ez.b(clamp((t-13.66)/.26)),b=ez.i(clamp((t-14.72)/.3)),s=t>13.95&&t<14.7?Math.sin((t-13.95)*31):0;A.visible=t>13.66&&t<15.02;A.position.set(X-D*1.02,-.55+1.85*a-1.8*b+.05*s,.72);A.rotation.set(0,D>0?0:PI,-(1.1*ez.s(clamp((t-13.85)/.15)))*(1-b)+.16*s);A.scale.setScalar(1.35);if(A.visible&&s>.6&&dt>0)for(let i=0;i<2;i++)fx.em(fx.spark,{x:X-D*.40+R(-.1,.1),y:1.85,z:.5+R(-.1,.1),vx:D*R(.1,1),vy:R(-.8,0),g:5,d:.5,s:R(.04,.08),c:lin(i?'#ffffff':'#ff5a3a')})}},
 // ---------- the camera
 cam(c,dt){const t=c.t,D=c.D,X=c.X1,S0=c.XS,F=c.XF,w=port?1.45:1,hw=c.f.rig&&c.f.rig.headW,q=c.q||{x:S0};let S,k,r=8;
  if(t<1.1)S=[c.X0-D*(1.6-.3*t),.75,(3.7-.6*t)*(port?2.1:1),c.X0-D*.2,.6],k=1;else if(t<2.0){const u=(t-1.1)/.9;S=[S0+D*(.9-.4*u),1.25,(4.4-.4*u)*w,S0+D*.1,1.10];k=2}
  else if(t<3.2){const u=(t-2)/1.2;S=[S0+D*(.8-.2*u),1.45,(3.3-.5*u)*w,S0+D*.12,1.42];k=3}
  else if(t<4.2){const u=(t-3.2)/1;S=[S0+D*(.25+.1*u),1.45,(t<3.55?2.5:3.3+.5*u)*w,S0+D*(t<3.55?.04:.35),1.38+(t<3.55?0:.12)];k=t<3.55?4:5}
  else if(t<6.02){const u=(t-4.2)/1.8;S=[F-D*(.6-.3*u),2.0-.3*u,(7.6-1.4*u)*w,F-D*.25,1.0];k=6}
  else if(t<7.28){const u=(t-6.02)/1.26;S=[F-D*(.9-.2*u),1.35,(4.7-.5*u)*w,F-D*.55,1.22];k=7}
  else if(t<7.90)S=[F-D*(.62),1.45,(2.9-.4*(t-7.28))*w,F-D*.92,1.40],k=8;
  // read it with them
  else if(t<8.56&&this.bk.visible){const b=this.bk.position,u=(t-7.9)/.66;S=[b.x+D*.05,b.y+.14,(2.05-.25*u)*w+b.z,b.x+D*.02,b.y+.17];k=9;r=14}
  else if(t<this.BT){const u=(t-8.56)/(this.BT-8.56);S=[X,.55+.2*u,(6.2+2.2*u)*w,X,1.35+.35*u];k=10}
  else if(t<10.95){const u=ez.o(clamp((t-this.BT)/1.65));S=[X+D*(1.6-3.0*u),1.0+1.6*u,lerp(port?15.5:12.5,port?20:16.5,u),X,3.6+1.5*u,-1];k=10;r=11}
  else if(t<12.45){const u=(t-10.95)/1.5;S=[X-D*(6.6-1.9*u),1.7+1.0*u,port?10:7.4,X+D*(3.2-1.2*u),4.2+.9*u,-12];k=11}
  else if(t<13.62){const u=(t-12.45)/1.17;S=[X+D*(1.3-.4*u),2.1-.3*u,(6.2-.7*u)*(port?1.6:1),X,1.05];k=12}
  else{const u=clamp((t-13.62)/1.38);S=[X-D*(.5-.2*u),1.65,(4.9-.6*u)*(port?1.6:1),X-D*.05,1.20];k=13}
  const cut=c.ks!==k||t<.03;c.ks=k;_t1.set(S[0],S[1],S[2]);_t2.set(S[3],S[4],S[5]||0);const e=cut?1:1-Math.exp(-dt*r);cp.lerp(_t1,e);cl.lerp(_t2,e);G.sh*=Math.exp(-dt*3.2);const s=Math.min(1,G.sh)*(k==9?.03:.22);cam.position.set(cp.x+Math.sin(rt*61)*s,Math.max(.25,cp.y+Math.sin(rt*73+1)*s),cp.z);cam.up.set(0,1,0);cam.lookAt(cl);cam.clearViewOffset();return true}
});
const LVC=['#fff0a0','#ffb42a','#ff7a14','#ff3a0a'];
{const p=SND.p;SND.p=function(k){if(!/^cR[a-z]$/.test(k||''))return p.apply(this,arguments);if(this.hush||!this.ctx)return;
 if(k=='cRw'){this.tone(.55,1250,1720,.18,'square');this.tone(.55,1580,2150,.12,'square');this.noise(.6,5200,3600,1.2,.5,'bandpass')}
 else if(k=='cRv'){this.noise(2.4,900,120,.6,1,'lowpass');this.tone(1.8,70,34,.8,'sawtooth');for(let i=0;i<10;i++)this.noise(.14,1400+200*(i%4),240,.9,.30,'bandpass',.15+i*.17)}
 else if(k=='cRg'){this.noise(.9,6200,4200,1.1,.34,'bandpass');for(let i=0;i<8;i++)this.noise(.03,8000,5200,3,.20,'bandpass',.05+i*.10+(i%3)*.02)}
 else if(k=='cRs'){this.noise(.06,7200,5200,2,.4,'bandpass');this.noise(.05,7800,5600,2,.3,'bandpass',.08)}
 else if(k=='cRh'){this.tone(2.8,46,150,.55,'sawtooth');this.tone(2.8,49,166,.4,'triangle');this.noise(2.8,200,3200,.9,.55,'bandpass')}
 else if(k=='cRi'){this.tone(.09,520,980,.34,'triangle');this.tone(.10,980,340,.26,'triangle',.08)}
 else if(k=='cRq'){this.tone(.10,700,1500,.24,'sine');this.noise(.05,3000,1500,2,.3,'bandpass')}}}
