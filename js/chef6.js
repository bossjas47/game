// The same man after the green soup does not go up like a rocket. The bomb falls off his back, he cannot bear to waste it, and he eats it.
// Four gulps of silence later he is a balloon. The other one is relieved, comes closer, and touches him with one finger. Nobody walks away:
// his last round is still a draw. chef3.js keeps the clock, the score and the waiting; this file only has other pictures for it.
const SOOT_=new THREE.Color(0x2c262c);
const CGZ={X:0,BP:[-.435,-.225,0],PM:[[4.10,.44],[4.40,.68],[4.70,.94],[5.00,1.20]],TL:7.34,
 // how big he is, in his own units
 rad(t){let r=.24;if(t<4.1)return 0;for(const[T,v]of this.PM)if(t>=T)r=lerp(r,v,ez.b(clamp((t-T)/.22)));if(t>5.2)r*=1+.012*Math.sin(t*5);if(t>5.35)r*=1-.07*Math.sin(clamp((t-5.35)/.7)*PI);if(t>6.78)r*=1+.16*ez.i(clamp((t-6.78)/.22))+.02*Math.sin(t*90);return r},
 at(c,t,q){q.y=0;q.z=0;q.f=c.D;q.u=0;q.x=lerp(c.X0,c.X1,ez.s(clamp((t-1)/.5)));if(t>4.1){q.x+=(t<5.15?.03:0)*Math.sin(t*60);for(const[T]of this.PM)q.y+=.16*Math.sin(clamp((t-T)/.24)*PI)}return q},
 K(f){const b=f.rig.base,m=o=>({...b,sp:0,fl:0,...o}),dn=f.M.P.down,st={hy:.80,ln:.12,hd:0,tw:.3,sp:-.35,ax:.16,ay:-.36,az:.36,bx:.16,by:-.36,bz:-.36,fax:-.30,fbx:.30,g:0},up={...st,hy:.98,ln:-.10,hd:-.10,sp:-.80,tw:0,ax:.10,ay:.60,az:.26,bx:.10,by:.60,bz:-.26};
  return[[0,dn],[1.0,dn],[1.3,m({hy:.46,ln:.66,hd:.2,ax:.34,ay:-.44,az:.26,bx:.34,by:-.44,bz:-.26,fax:-.42,fbx:.24,g:0})],[1.6,m({...st,hy:.92,ln:-.14})],[1.80,m({...st,sp:.35,hd:.25,tw:-.3,ln:.02})],[2.15,m({...st,sp:-.9,hd:.35,ln:.16})],[2.42,m({...st,sp:-.55,hd:.40,ln:.26,ax:.30,ay:-.20,bx:.30,by:-.20})],[2.60,m({...st,hy:.50,ln:.84,hd:.05,ax:.52,ay:-.46,az:.24,bx:.52,by:-.46,bz:-.24})],[2.88,m(up)],[3.05,m({...up,hy:.92})],[3.42,m({...up,hy:.94})],[3.60,m({...up,ln:-.26,hd:-.62,ax:.30,ay:.44,az:.20,bx:.30,by:.44,bz:-.20})],[3.80,m({...up,ln:-.20,hd:-.55,ax:.30,ay:.24,az:.12,bx:.30,by:.24,bz:-.12})],[3.98,m({...st,sp:-.8,hd:.12,hy:.76,ax:.34,ay:-.22,az:.20,bx:.34,by:-.22,bz:-.20})],[4.1,m({...st,sp:-.8,hd:-.05,ax:.34,ay:-.22,az:.22,bx:.34,by:-.22,bz:-.22})]]},
 pose(c,t){const f=c.f,K=c.k_||(c.k_=this.K(f));if(t>=4.1)return{...K[K.length-1][1],ln:0,hd:-.10+(t>5.3&&t<5.75?-.30:0)+.05*Math.sin(t*9),sp:-.86,tw:0};let i=1;while(i<K.length-1&&t>K[i][0])i++;const a=K[i-1],b=K[i];return mixP({},a[1],b[1],ez.s(clamp((t-a[0])/(b[0]-a[0]))))},
 // his body
 body(c,f,dt){const t=c.t,r=f.rig;if(t>=7.0){f.cdh=1;this.unball(r);r.show(false);if(f.bl)f.bl.visible=false;return true}
  const q=this.at(c,t,c.q||(c.q={})),P=this.pose(c,t);mixP(c.P,c.P,P,1-Math.exp(-dt*26));r.hot=t<1.5?.1+.3*t:t<3.8?0:clamp((t-4.0)*.3);r.ex=t<1.1?'h':t<2.3?'n':t<2.9?'a':t<3.5?'n':t<3.85?'a':t<5.2?'w':t<6.7?'n':'a';r.apply(c.P,q.x,q.y,q.f,dt,{air:false,z:q.z,wx:0});
  if(t>1.5&&r.bm)r.bm.visible=r.cfL.visible=false;this.head(r,t);if(t>=4.1)this.ball(r,this.rad(t),t);r.root.updateMatrixWorld(true);r.headW.set(0,0,0).applyMatrix4(r.n.head.matrixWorld);if(f.bl){c.shade(f,q);const k=1+Math.max(0,this.rad(t)-.4)*1.5;f.bl.scale.x*=k;f.bl.scale.z*=k}return true},
 // cheeks full of iron
 head(r,t){const m=r.n.head,s=m.s0_||(m.s0_=m.scale.clone()),u=clamp((t-3.74)/.08)*(1-ez.i(clamp((t-3.98)/.12))),w=u*(1+.10*Math.sin(t*44)),g=t>5.35&&t<5.7?.10*Math.sin((t-5.35)*9):0,k=1+.36*clamp((t-4.2)/.9);m.scale.set(s.x*k*(1+.18*w),s.y*k*(1-.06*w+g),s.z*k*(1+.34*w))},
 // the ball, and what is left sticking out of it
 mesh(r){if(r.by_)return r.by_;const o=r.by_=new THREE.Group(),b=new THREE.Mesh(CGG('zb',()=>{const g=new GB();g.add(new THREE.IcosahedronGeometry(1,3),['#d88a60','#f4c090',-1,.7],[0,0,0],[0,0,0],1,.03);g.add(tor(.05,.022,6,12),'#a8603c',[.985,-.10,0],[0,PI/2,0],1,0);g.add(ico(.036,1),'#8a4a2c',[.975,-.10,0],[0,0,0],[.4,1,1],0);for(const s of[-1,1])g.add(ico(.05,1),'#b86a4c',[.80,.42,s*.42],[0,0,0],[.5,1,1],0);
   for(const[y,z,h]of[[.30,.70,.20],[-.42,-.60,.24],[-.30,.80,.18]])spike(g,[.60,y,z],[.62,y+h,z*.86],.022,'#e87a5a',4,.6);return g.geo()}),r.mat),k=new THREE.Mesh(CGG('zs',()=>{const g=new GB();g.add(new THREE.TorusGeometry(.93,.034,4,34).rotateX(PI/2),['#6a3418','#9a5630',-1,1],[0,-.42,0],[0,0,0],1,.03);g.add(box(.05,.13,.17),'#d8d2ca',[.93,-.42,0],[0,0,0],1,.02);return g.geo()}),r.mat),
   x=new THREE.Mesh(CGG('zx',()=>{const g=new GB();g.add(ico(1,2),'#ffffff',[0,0,0],[0,0,0],1,0);g.add(cyl(.30,.36,.34,8),'#ffffff',[0,1.02,0],[0,0,0],1,0);tube(g,[0,1.1,0],[.34,1.62,0],.07,.07,'#ffffff',4);return g.geo()}),new THREE.MeshBasicMaterial({color:lin('#ff8a1e'),transparent:true,opacity:.5,depthTest:false,fog:false}));
  x.renderOrder=5;for(const m of[b,k,x]){m.userData.ng=1;m.frustumCulled=false;o.add(m)}o.k_=k;o.x_=x;o.b_=b;r.piv.add(o);return o},
 unball(r){if(r.by_)r.by_.visible=false;const m=r.n.head;if(m.s0_){m.scale.copy(m.s0_);m.s0_=0}},
 ball(r,R_,t){const o=this.mesh(r),n=r.n,w=clamp((R_-.34)/.34),cx=.05,cy=.0,V=this.v1||(this.v1=new V3()),O=this.v2||(this.v2=new V3()),Q=this.q1||(this.q1=new THREE.Quaternion()),dn=this.dn||(this.dn=new V3(0,-1,0));o.visible=true;r.piv.position.y=lerp(r.piv.position.y,R_+.10,w);o.position.set(lerp(.10,cx,w),cy,0);
  // wobble after each gulp, a dent where the finger went in
  let j=0;for(const[T]of this.PM)if(t>T)j+=.10*Math.exp(-(t-T)*7)*Math.sin((t-T)*40);const d=t>6.70?.10*Math.sin(clamp((t-6.70)/.16)*PI):0;o.scale.set(R_*(1+j-d),R_*(1-j+d*.5),R_*(1+j+d*.5));o.k_.visible=t<4.72;const e=.5+.5*Math.sin(t*(6+Math.max(0,t-4.4)*7));o.x_.position.set(.12,-.06,.1);o.x_.rotation.set(.3,t*.8,.25+.1*Math.sin(t*7));o.x_.scale.setScalar(.30/Math.max(.6,R_)*(1+.12*e));o.x_.material.opacity=(.22+.46*e)*clamp((t-4.1)*3);
  const put=(m,k,L,x)=>{V.copy(O).multiplyScalar(R_*k+L);V.x+=cx+(x||0);V.y+=cy;m.position.lerp(V,w)},turn=m=>{Q.setFromUnitVectors(dn,O);m.quaternion.slerp(Q,w)};
  for(const s of[1,-1]){const A=s>0?'A':'B',fl=t<5.15?.42*Math.sin(t*34+s):t>5.2&&t<6.7?.10*Math.sin(t*5+s):.5*Math.sin(t*70+s);O.set(.22,.16+fl,s).normalize();put(n['ua'+A],.90,-.06);turn(n['ua'+A]);put(n['fa'+A],.90,.19);turn(n['fa'+A]);O.set(.34,-.74+.05*fl,s*.62).normalize();put(n['th'+A],.78,-.34);turn(n['th'+A]);put(n['sh'+A],.78,-.02);turn(n['sh'+A]);put(n['ft'+A],.78,.32);O.set(.2,-1,s*.3).normalize();n['ft'+A].quaternion.slerp(Q.setFromAxisAngle(ZA,.5),w)}
  O.set(.12,1,0).normalize();V.set(cx+.10,cy+R_*(1-j)+.07,0);n.head.position.lerp(V,w)},
 // ---------- the other one
 vic(c,f,dt,rt){const t=c.t,i=f.cdv-1,D=c.D,r=f.rig,B=f.M&&f.M.P;if(!c.on||!B||t<1.5)return false;const L=8.30+i*.2,q=f.cdq||(f.cdq={}),o=B.o||r.base,R_=this.rad(t)*1.42,gp=i*.95+(f.giant?1.4:0),far=c.X1+D*(2.35+gp),ed=c.X1+D*(R_+.46+gp),Z=v=>({...v,sp:0,fl:0});let P=o,h=true,ex='n',z=26;q.f=-D;q.z=0;q.y=0;
  if(t<4.1){const u=ez.s(clamp((t-1.5)/.9));q.x=lerp(f.cdx,far,u);q.y=u>0&&u<1?.10*Math.abs(Math.sin(u*PI*3)):0;if(t>2.86&&t<3.56){P={...Z(o),ln:-.22,hd:-.1,ax:.10,ay:.34,az:.26,bx:.12,by:.36,bz:-.26,hy:(o.hy||.8)*.9};ex='h';q.x+=.025*Math.sin(t*70)}else P=t>3.6?{...Z(o),hd:.18,ln:.10}:Z(o)}
  else if(t<5.2){q.x=D*Math.max(far*D,ed*D);const p=q.x!==far;P=p?{...Z(B.hit1),ln:-.18}:Z(o);if(p){q.x+=.03*Math.sin(t*55);ex='h'}}
  else if(t<7){const X=D*Math.max(far*D,ed*D),u=ez.s(clamp((t-6.0)/.45)),k=ez.o(clamp((t-6.55)/.17)),b=clamp((t-6.80)/.08);q.x=X+D*(.36*(1-u)-.02)+(i?D*.25:0);P=i?{...Z(o),ln:-.08}:{...Z(o),ln:lerp(.04,.26,Math.max(u*.5,k))-.44*b,hd:lerp(.12,.0,k),tw:lerp(o.tw||0,-.35,k),ax:lerp(o.ax,lerp(.14,.60,k),u)-.3*b,ay:lerp(o.ay,.04,u)+.2*b,az:lerp(o.az,.06,u),wa:lerp(o.wa,.0,u)};if(b>0)ex='h';z=34}
  else if(f.giant)h=t>7.9;
  else if(t<L-.36){const u=clamp((t-7)/(this.TL-7)),S=this.lens(c),X=c.X1+D*(1.9+gp);if(i){h=u<1;q.x=X+D*4*u;q.y=9*u;q.z=-3*u;P={...Z(B.air),sp:u*9,fl:u*6}}
   else if(u<1){q.x=lerp(X,S[0],u);q.y=lerp(.2,S[1]-.95,u)+1.6*Math.sin(u*PI);q.z=S[2]*u*u;P={...Z(B.air),sp:-1.5+(1-u)*13,fl:(1-u)*7}}
   // flat against the glass
   else{const s=clamp((t-7.62)/.40);h=s<1;q.x=S[0];q.y=S[1]-1.05-3.2*ez.i(s)+(t<7.5?.02*Math.sin(t*90):0);q.z=S[2];P={...Z(B.air),hy:.86,ln:0,hd:-.06,tw:0,sp:-1.52,ax:.02,ay:.42+.2*s,az:.58,bx:.02,by:.42+.2*s,bz:-.58,wa:1.2,wb:1.2,g:0,fax:.0,fay:.10,faz:.34,fbx:.0,fby:.10,fbz:-.34};z=60}ex='h'}
  else{const s=clamp((L-t)/.36);q.x=f.cdl;q.f=f.face;q.y=s>0?7*s*(1.6-.6*s):(.10+.035*Math.sin(t*3.4+i)+.30*Math.sin(clamp((t-L)/.5)*PI)*Math.exp(-(t-L)*3))*clamp((c.L-t)/.3);P=s>0?{...Z(B.air2),fl:1.2+s*6}:{...B.down,sp:0};ex='h'}
  if(!h){r.show(false);if(f.bl)f.bl.visible=false;return true}if(!r.root.visible)r.show(true);
  if(f.giant){f.D0.call(f,dt,rt);const p=r.root.position,k=t<7?1:.72;if(r.ropes)r.ropes.forEach(z=>z.m.visible=false);p.x=t<7?q.x:f.cdl;p.y=0;p.z=t<7?-.6:0;r.root.scale.multiplyScalar(k);r.root.updateMatrixWorld(true);return true}
  if(r.c0_)r.mat.color.copy(t<8.02?r.c0_:SOOT_);mixP(f.cdP,f.cdP,P,1-Math.exp(-dt*z));if(t>7){f.cdP.sp=P.sp;f.cdP.fl=P.fl}r.ex=ex;r.apply(f.cdP,q.x,q.y,q.f,dt,{air:q.y>.3&&t>7,z:q.z,wx:0});if(f.trail)f.trail.push(r.tipW,r.midW,dt,false);if(f.am)f.am.visible=false;if(f.rigs)for(const g of f.rigs)if(g&&g.dg&&g.dg.g)g.dg.g.visible=false;c.shade(f,q);if(t>7&&t<L-.36&&f.bl)f.bl.visible=false;return true},
 cz:()=>port?14.5:11.5,lens(c){const Z=this.cz(),k=port?5.0:3.6;return[c.X1,1.9+.6*k/Z,Z-k]},
 // ---------- things
 make(c){if(this.g)return;const g=this.g=new THREE.Group(),M=(q,m,p=g)=>{const o=new THREE.Mesh(q,m);o.userData.ng=1;o.frustumCulled=false;p.add(o);return o},G_=(fn,m=MAT.body,p=g)=>{const b=new GB();fn(b);return M(b.geo(),m,p)};g.visible=false;c.g.add(g);
  // the bomb on its own two feet
  {const B=new GB(),L=new GB();cgBomb(B,L,[0,0,0],1,[],{caps:[[.10,1,.12,1],[-.35,.62,.78,.50,.30],[-.20,.30,-1,.50,.30]],win:[-.42,-.10,.92],crk:[[.7,.55,.5],[.6,-.3,.7],[-.7,.55,.5],[-.95,-.1,-.3],[.2,.2,.95]]});const b=this.b=new THREE.Group();M(B.geo(),MAT.body,b);this.bl=M(L.geo(),MAT.glow,b);g.add(b)}
  // a crown of soup, as from a stone dropped in a bowl; one of fire inside it
  const crown=(n,C,r0)=>b=>{for(let i=0;i<n;i++){const a=i/n*TAU+.1*Math.sin(i*7),k=.72+.5*((i*.618)%1),p=(r,y)=>[Math.cos(a)*r,y*k,Math.sin(a)*r],L=[p(r0,-.1),p(r0*1.04,.34),p(r0*1.16,.66),p(r0*1.38,.92)];for(let j=0;j<3;j++)tube(b,L[j],L[j+1],[.24,.17,.10][j],[.17,.10,.05][j],C[(i+j)%C.length],6);b.add(ico(.085,1),C[i%C.length],p(r0*1.46,1.04),[0,0,0],1,0)}b.add(cyl(r0*1.06,r0*.98,.50,22,1,true),C[0],[0,.12,0],[0,0,0],1,.05)},gl=()=>{const m=MAT.glow.clone();m.side=THREE.DoubleSide;return m};
  this.c1=G_(crown(16,[CG1,'#3adc22',CG2],1),gl());this.c2=G_(crown(11,['#ffb02a','#ff7a1e','#fff0a0'],.7),gl());
  this.dm=M(new THREE.IcosahedronGeometry(1,2),new THREE.MeshBasicMaterial({color:lin('#f4ffd0'),transparent:true,fog:false,depthWrite:false}));this.dm.renderOrder=6;
  // the glass between us and them
  {const p=[],L=[];for(let i=0;i<13;i++){const a=i/13*TAU+.18*Math.sin(i*5),l=.9+.9*((i*.618)%1),w=.022,b=a+.10*Math.sin(i*3),m=[Math.cos(a)*l*.5,Math.sin(a)*l*.5],e=[Math.cos(b)*l,Math.sin(b)*l],n=[-Math.sin(a)*w,Math.cos(a)*w];p.push(n[0]*.8,n[1]*.8,0,-n[0]*.8,-n[1]*.8,0,m[0]+n[0]*.6,m[1]+n[1]*.6,0,-n[0]*.8,-n[1]*.8,0,m[0]-n[0]*.6,m[1]-n[1]*.6,0,m[0]+n[0]*.6,m[1]+n[1]*.6,0,m[0]+n[0]*.6,m[1]+n[1]*.6,0,m[0]-n[0]*.6,m[1]-n[1]*.6,0,e[0],e[1],0);L.push([a,l])}for(let i=0;i<13;i++){const[A,l]=L[i],[B,k]=L[(i+1)%13],r=.42*Math.min(l,k)+.12*(i%3),x=Math.cos(A)*r,y=Math.sin(A)*r,X=Math.cos(B)*r*.92,Y=Math.sin(B)*r*.92;p.push(x,y,0,X,Y,0,x*1.035,y*1.035,0)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));this.ls=M(q,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,side:THREE.DoubleSide,depthTest:false,fog:false}));this.ls.renderOrder=9}
  // the last pot: a hole full of soup
  const pl=this.pl=new THREE.Group();g.add(pl);G_(b=>{for(let i=0;i<26;i++){const a=i/26*TAU,k=.8+.5*((i*.618)%1);b.add(ico(.30*k,0),i%3?['#3a3038','#6a5a60',-.1,.35]:['#4a3a30','#8a6a50',-.1,.35],[Math.cos(a)*2.45,.02+.05*(i%3),Math.sin(a)*1.38],[i,i*.7,i*.3],Math.sin(a)>.1?[.85,.62,.7]:[1.25,.85,1],.12)}},MAT.body,pl);
  G_(b=>{b.add(cyl(1,1,.02,30),'#2ec41c',[0,.035,0],[0,0,0],[2.36,1,1.30],0);for(let i=0;i<12;i++){const a=i*2.4,r=.25+.6*((i*.618)%1);b.add(cyl(.20+.10*(i%3),.20+.10*(i%3),.012,9),i%2?'#4ae832':'#7aff58',[Math.cos(a)*r*2.1,.046+.002*(i%4),Math.sin(a)*r*1.1],[0,i,0],[1.5,1,.7],0)}b.add(new THREE.TorusGeometry(1,.028,4,34).rotateX(PI/2).scale(2.30,1,1.25),'#b8ff9a',[0,.05,0],[0,0,0],1,0)},MAT.glow,pl);
  this.bu=Array.from({length:9},(_,i)=>{const m=G_(b=>b.add(ico(.13,1),['#4ae832','#d8ffb0',-.05,.12],[0,0,0],[0,0,0],1,0),MAT.glow,pl);m.p_=[Math.cos(i*2.4)*(.5+.17*i)*1.05,Math.sin(i*2.4)*(.3+.09*i),i*.37,.8+.08*(i%4)];return m});
  const chi=b=>{tube(b,[-.20,0,0],[.02,.05,0],.030,.055,'#e8203a',6);tube(b,[.02,.05,0],[.17,.02,0],.055,.048,'#ff4a4a',6);tube(b,[.17,.02,0],[.26,.07,0],.020,.012,'#3a8a3a',5)},lk=b=>{b.add(cyl(.09,.09,.10,10),['#7ad04a','#f4ffe0',-.05,.05],[0,.03,0],[0,0,0],1,.02);b.add(cyl(.05,.05,.11,8),'#f8fff0',[0,.032,0],[0,0,0],1,0)},eg=b=>{b.add(ico(.17,1),'#ffffff',[0,.02,0],[0,0,0],[1.1,.45,.85],.05);b.add(ico(.085,1),['#ff9a1e','#ffc84a',-.02,.08],[.01,.08,0],[0,0,0],[1,.8,1],.03)};
  this.F=[[8.18,-1.45,.40,b=>{b.add(cone(.085,.50,7),['#e8641a','#ffa03a',-.2,.2],[0,.04,0],[0,0,PI/2],1,.05);for(let i=0;i<4;i++)spike(b,[.24,.05,0],[.40,.10+.05*(i%2),(i-1.5)*.07],.03,'#3a9a3a',4,.5)}],[8.34,-.70,.85,eg],[8.46,.20,.72,lk],[8.56,-1.0,-.55,chi],[8.64,1.75,.45,chi],[8.72,-1.85,-.15,lk],[8.40,.15,-.80,b=>b.add(ico(.13,1),['#c81a2a','#ff5a4a',-.05,.14],[0,.05,0],[0,0,0],[1.1,.92,1.1],.05)],[8.80,.95,.95,lk]].map(([t,x,z,fn],i)=>({t,x,z,i,m:G_(fn)}));
  this.H=cfHat().mesh(MAT.body);this.H.userData.ng=1;g.add(this.H);
  // one arm, one thumb
  this.am=G_(b=>{tube(b,[0,-.60,0],[0,.02,0],.115,.088,CGK,9);b.add(ico(.145,1),[CGK,'#f0b486',-.05,.35],[0,.16,0],[0,0,0],[1,.95,1.05],.03);for(let i=0;i<4;i++)b.add(ico(.052,1),'#f0b486',[.105,.075+i*.052,.03],[0,0,0],[1.05,.62,1.75],.02);tube(b,[-.01,.24,-.01],[-.03,.42,-.01],.050,.044,'#f0b486',7);b.add(ico(.047,1),'#f4c090',[-.03,.43,-.01],[0,0,0],1,.02)})},
 // ---------- where the loose bomb is
 bomb(c,t){const b=this.b,f=c.f,D=c.D,X=c.X1;b.visible=t>1.5&&t<3.84&&!!this.s0;if(!b.visible)return;const s=this.s0,A=[X-D*1.0,.57,.45],p=b.position,n=f.rig.n;let k=1;
  if(t<1.76){const u=(t-1.5)/.26;p.set(lerp(s.x,A[0],u),lerp(s.y,A[1],u*u),lerp(s.z,A[2],u));b.rotation.set(0,0,u*1.2*D)}
  else{const u=ez.s(clamp((t-1.78)/.56));p.set(lerp(A[0],X+D*.92,u),.57+.22*Math.sin(clamp((t-1.76)/.2)*PI),.45+.75*Math.sin(u*PI)-.15*u);b.rotation.set(0,.4*Math.sin(u*PI),-D*(lerp(A[0]*D,X*D+.92,u)-A[0]*D)/.57*1+1.2*D*(1-u))}
  if(t>2.60){const h=_v3.set(0,-.30,0).applyMatrix4(n.faA.matrixWorld).clone().add(_v3.set(0,-.30,0).applyMatrix4(n.faB.matrixWorld)).multiplyScalar(.5),u=ez.s(clamp((t-2.60)/.24));h.y+=.42;p.lerp(h,u);if(t>3.42){const e=ez.i(clamp((t-3.42)/.36)),w=f.rig.headW;p.set(lerp(p.x,w.x+D*.22,e),lerp(p.y,w.y-.02,e)+.35*Math.sin(e*PI),lerp(p.z,w.z+.22,e));k=1-.86*ez.i(clamp((t-3.50)/.28));if(t>3.78)k*=1-clamp((t-3.78)/.05)}}
  b.scale.setScalar(Math.max(.001,.57*k*(1+.03*Math.sin(t*(20+t*8)))))},
 // ---------- one clock, everybody's
 run(c,dt){const t=c.t,f=c.f,E=c.e,X=c.X1,D=c.D,at=(T,fn)=>{if(t>=T&&!E[T]){E[T]=1;fn()}},hw=f.rig&&f.rig.headW,g=this.g;g.visible=true;
  if(c.on){if(t<c.L)c.hold();else if(G.fin&&!NET.guest&&G.state=='play')G.after=Math.min(G.after,.02);if(t>1.5&&f.rig.bm)f.rig.bm.visible=f.rig.cfL.visible=false;
   for(const T of[.15,.48,.76,1.0,1.2,1.34,1.44])at(T,()=>SND.p('cfk'));at(.35,()=>SND.p('cgu'));at(1.30,()=>SND.p('hvy'));
   at(1.50,()=>{const m=f.rig.n.chest.matrixWorld;this.s0=new V3(...this.BP).applyMatrix4(m);SND.p('cek');c.say(f,'แป๊ะ!');fx.debris(this.s0.x,this.s0.y,9,'#7a4022',5);fx.sparks(this.s0.x,this.s0.y,10,CG2,CG1,6)});
   at(1.76,()=>{SND.p('clang');SND.p('hvy');SND.p('land');G.shake(.35);fx.smoke(X-D*1,.08,7,.45,'#d8c8b8',2.6);fx.crack(X-D*1,1.0,CG1)});at(1.9,()=>SND.p('cer'));at(2.22,()=>SND.voice('cg_d1',f.id));at(2.62,()=>SND.p('rise'));at(2.88,()=>{SND.p('hvy');G.shake(.2);const o=c.o;if(o)c.say(o,'!!')});at(2.98,()=>SND.voice('cg_d2',f.id));
   at(3.76,()=>{SND.p('cem');G.shake(.2);if(hw)fx.sparks(hw.x+D*.3,hw.y,12,CG2,CG1,6);if(hw)G.num(f,'หม่ำ!',3,hw.x+D*.75,hw.y+.1)});at(3.86,()=>SND.p('cgg'));at(3.98,()=>{SND.p('cgg');SND.p('cgu')});
   this.PM.forEach(([T,r],i)=>at(T+.001,()=>{SND.p('cei');G.shake(.14+.06*i);fx.ring(X,.06,0,r*2.4,i%2?CG1:'#ffb45a',.35,true);if(i>1)fx.smoke(X+D*r*1.4,.08,4,.35,'#d8c8b8',2.4);if(i==2){SND.p('cek');fx.debris(X+D*.8,1.0,10,'#7a4022',7)}}));
   at(5.35,()=>{SND.p('ceb');SND.voice('cg_d3',f.id);if(hw){G.num(f,'เอิ๊ก~',3,hw.x+D*1.1,hw.y+.15);fx.ring(hw.x+D*.55,hw.y,.3,.9,CG1,.7);for(let i=0;i<9;i++)fx.em(fx.puff,{x:hw.x+D*.35,y:hw.y-.05,z:.25,vx:D*R(.6,2),vy:R(.2,.9),dr:1.3,d:R(.6,1.1),s:R(.10,.22),c:lin(i%2?'#b8ff9a':'#e8ffd8'),al:.7})}});
   at(6.05,()=>{if(c.o)c.say(c.o,'...?')});at(6.70,()=>{SND.p('cep');if(c.o)c.say(c.o,'จิ้ม')});at(6.80,()=>{SND.p('cgz');G.shake(.3)});
   at(7.0,()=>{SND.p('cgB');SND.p('boom');SND.p('cew');if(!RM)G.flash('#f4ffdc',1);G.shake(1);c.kill();const n=GFX.lo>2?26:64;G.gfx('c_bl',X,1.8,1,3.4,1.15,1,-.8);G.gfx('c_bl',X,1.4,1,2.7,.95,0,.2);G.gfx('c_st',X,2.0,1,8,.36,.3);for(const s of[-1,1])G.gfx('c_bl',X+s*3.4,.8,1,1.5,.9,s>0?1:0,-.8);fx.ring(X,.06,0,13,CG1,.8,true);fx.ring(X,.08,0,9,'#ffb45a',.6,true);fx.ring(X,2,0,9,CG2,.5);fx.crack(X,4.6,CG1);fx.lt(X,2.4,'#c8ff8a',16);
    // it rains soup afterwards
    for(let i=0;i<n;i++){const a=i*2.4,k=R(1,6.5);fx.em(fx.spark,{x:X,y:1,z:0,vx:Math.cos(a)*k,vy:R(9,17),vz:Math.sin(a)*k*.6,g:15,d:R(1.3,2.3),s:R(.12,.34),c:lin([CG1,'#3adc22',CG2,'#ffb02a'][i%4])})}for(let i=0;i<22;i++){const a=i/22*TAU;fx.em(fx.rock,{x:X,y:.4,z:0,vx:Math.cos(a)*R(4,11),vy:R(6,13),vz:Math.sin(a)*R(2,6),g:15,d:R(1,1.8),s:R(.2,.5),c:lin(i%2?'#4a3a40':'#6a5a50'),b:1})}fx.smoke(X,.3,14,1.0,'#6a7a5a',6)});
   at(this.TL,()=>{const o=c.o;if(!o||o.giant)return;SND.p('ces');SND.p('hvy');G.shake(.7)});at(7.64,()=>{if(c.o&&!c.o.giant)SND.p('cel')});at(8.02,()=>{if(G.fin&&!G.tw&&!(G.tm&&G.tm.raid)&&c.o)G.say('ตายคู่!','ko',1100)});at(8.05,()=>SND.p('cgu'));
   (c.V||[]).forEach((v,i)=>at(8.30+i*.2,()=>{SND.p('cew');SND.p('land');G.shake(.3);this.splash(v.cdl,.05,14);for(let j=0;j<3;j++)G.num(v,'999+',3,v.cdl+R(-.5,.5),.8+j*.5)}));at(8.95,()=>{SND.p('cew');this.splash(X-D*.55,.75,8)});at(9.10,()=>SND.p('cdt'));at(9.50,()=>SND.voice('cg_ko',f.id));at(9.74,()=>{SND.p('cgp');this.splash(X-D*.55,.75,5)});
   // the bomb leaks before it is eaten, he leaks after
   if(dt>0){const L=t<1.5?f.rig.chestW:t<3.6?this.b.position:null;if(L&&R()<dt*(14+10*t))fx.em(fx.puff,{x:L.x+R(-.4,.4)-(t<1.5?D*.5:0),y:L.y+R(-.1,.5),z:L.z+R(-.2,.4),vx:R(-.6,.6),vy:R(.8,2.2),dr:1,d:R(.5,1),s:R(.10,.24),c:lin(R()<.6?'#8aff6a':'#e8ffd8'),al:.6});if(L&&R()<dt*24)fx.em(fx.spark,{x:L.x+R(-.4,.4),y:L.y+.4,z:.3,vx:R(-2,2),vy:R(1,4),g:8,d:.4,s:.10,c:lin(R()<.5?'#fff0a0':'#ff8a1e')});
    if(hw&&t>4.1&&t<5.2&&R()<dt*30)for(const s of[-1,1])fx.em(fx.puff,{x:hw.x,y:hw.y,z:hw.z+s*.3,vx:s*R(.5,1.6),vy:R(.4,1),dr:1.6,d:.5,s:R(.08,.16),c:lin('#fff4ec'),al:.6})}}
  else if(dt>0&&this.pl.visible&&R()<dt*3)fx.em(fx.spark,{x:X+R(-1.8,1.8),y:.1,z:R(-.7,.9),vy:R(.6,1.6),g:3,d:.6,s:R(.06,.13),c:lin(CG1)});
  this.bomb(c,t);this.show(c,t)},
 splash(x,z,n){for(let i=0;i<n;i++)fx.em(fx.spark,{x:x+R(-.2,.2),y:.1,z:z+R(-.1,.1),vx:R(-2.4,2.4),vy:R(2,6),vz:R(-1,1.4),g:12,d:R(.5,.9),s:R(.10,.24),c:lin(i%3?CG1:CG2)});fx.ring(x,.07,0,1.5,CG2,.4,true)},
 show(c,t){const X=c.X1,D=c.D,T=t-7,o=c.o;this.g.position.set(0,0,0);
  const w=T>0&&T<1.0,u=clamp(T/1.0),h=Math.sin(Math.pow(u,.62)*PI);this.c1.visible=this.c2.visible=w;if(w){const e=ez.o(clamp(u*1.5));this.c1.position.set(X,0,0);this.c1.scale.set(.6+2.9*e,.05+4.6*h,.6+2.0*e);this.c1.rotation.y=.2*u;this.c2.position.set(X,0,0);this.c2.scale.set(.6+2.3*e,.05+5.6*h*(1-u*.5),.6+1.6*e);this.c2.rotation.y=-.5*u}
  const d=clamp(T/.55);this.dm.visible=T>0&&d<1;if(this.dm.visible){this.dm.position.set(X,.6,-.4);this.dm.scale.setScalar(.8+7*ez.o(d));this.dm.material.opacity=.85*(1-d)*(1-d)}
  const G2=o&&!o.giant&&T>this.TL-7&&t<8.02&&c.on;this.ls.visible=!!G2;if(G2){const S=this.lens(c);this.ls.position.set(S[0],S[1],S[2]+.45);this.ls.scale.setScalar((port?.95:1)*(.4+.6*ez.o(clamp((t-this.TL)/.08))));this.ls.material.opacity=.92*(1-clamp((t-7.86)/.14))}
  this.pl.visible=T>.12;if(T>.12){const k=ez.b(clamp((T-.12)/.35));this.pl.position.set(X,0,.1);this.pl.scale.set(k,1,k);this.bu.forEach(m=>{const p=m.p_,v=(t/p[3]+p[2])%1,s=v<.86?ez.o(v/.86)*(.5+p[3]*.6):0;m.visible=s>.02;m.position.set(p[0],.03+.05*v,p[1]);m.scale.set(s*1.1,s*.9,s*1.1)})}
  // what floats in it
  for(const q of this.F){const T0=q.t-.5,m=q.m;m.visible=t>T0;if(!m.visible)continue;const v=t-q.t;if(v<0){m.position.set(X+q.x*D,8*(-v/.5)*(1-v),q.z);m.rotation.set(v*8,v*5,v*9)}else{if(!c.e['f'+q.i]){c.e['f'+q.i]=1;if(c.on){SND.p('cgp');this.splash(X+q.x*D,q.z,5)}}const b=Math.exp(-v*3);m.position.set(X+q.x*D+.05*Math.sin(t*.9+q.i),.05+.03*Math.sin(t*2.6+q.i*2)+.22*b*Math.sin(v*11),q.z);m.rotation.set(.16*Math.sin(t*2.1+q.i)+b*2,t*.22+q.i,.16*Math.cos(t*1.8+q.i))}}
  {const H=this.H,q=clamp((t-8.1)/.95),n=1-q;H.visible=t>8.1;H.position.set(X-D*(1.15+.9*Math.sin(q*7)*n),.10+5*n*(1-.2*Math.sin(q*16)*n)+(n?0:.03*Math.sin(t*2.4)),.35+.3*Math.cos(q*7)*n);H.rotation.set(.5*Math.cos(q*7)*n+.05*Math.sin(t*2),q*4+t*.12,.5*Math.sin(q*7)*n+.12+.05*Math.cos(t*1.7));H.scale.setScalar(1.5)}
  // the last thing he has to say about it
  {const A=this.am,a=ez.b(clamp((t-8.92)/.26)),b=ez.i(clamp((t-9.40)/.45));A.visible=t>8.92&&t<9.9;A.position.set(X-D*.55,-1.0+1.32*a-1.4*b,.75);A.rotation.set(0,D>0?.5:-.5,.06*Math.sin(t*9)*(1-b));A.scale.setScalar(1.7)}},
 // ---------- the camera
 cam(c,dt){const t=c.t,D=c.D,X=c.X1,X0=c.X0,w=port?1.45:1,R_=this.rad(t)*1.42;let S,k,r=8;
  if(t<1.0){S=[X0-D*(1.9-.3*t),.75,(3.9-.6*t)*(port?2.1:1),X0-D*.2,.62];k=1}
  else if(t<2.30){const u=(t-1.0)/1.3;S=[X-D*(.5-.9*u),1.25,(5.3-.3*u)*w,X-D*(.1-.25*u),1.12];k=2}
  else if(t<3.44){const u=(t-2.3)/1.14;S=[X+D*(1.5-.2*u),.55+.1*u,(6.5-.2*u)*w,X+D*.95,lerp(1.05,1.90,ez.s(clamp((t-2.55)/.3)))];k=3}
  else if(t<4.1){const u=(t-3.44)/.66;S=[X+D*(.95-.15*u),2.0,(3.1-.5*u)*w,X+D*.08,1.98];k=4;r=9}
  else if(t<5.22){const u=ez.s((t-4.1)/1.12);S=[X+D*(1.1+.1*u),1.35+.55*u,(6.0+4.2*u)*w,X+D*(.6+.35*u),1.35+.80*u];k=5}
  else if(t<6.30){const u=(t-5.22)/1.08;S=[X+D*(1.5+.2*u),2.7,(9.0-.7*u)*w,X+D*.95,2.25];k=6}
  else if(t<7){const u=clamp((t-6.3)/.45);S=[X+D*(R_+.75),1.45,(3.6-.7*u)*w,X+D*(R_+.25),1.38];k=7}
  else if(t<8.02){const Z=this.cz();S=[X,1.9,Z,X,2.5];k=8}
  else if(t<8.86){const u=(t-8.02)/.84;S=[X+D*.5,2.7-.2*u,(6.9-.4*u)*(port?1.35:1),X+D*.25,.65];k=9}
  else{const u=clamp((t-8.86)/1.14);S=[X-D*(.35+.1*u),1.05,(4.5-.6*u)*(port?1.25:1),X-D*.45,.52];k=10}
  const cut=c.ks!==k||t<.03;c.ks=k;_t1.set(S[0],S[1],S[2]);_t2.set(S[3],S[4],S[5]||0);const e=cut?1:1-Math.exp(-dt*r);cp.lerp(_t1,e);cl.lerp(_t2,e);G.sh*=Math.exp(-dt*3.2);const s=Math.min(1,G.sh)*(k==8?.16:.24);cam.position.set(cp.x+Math.sin(rt*61)*s,Math.max(.25,cp.y+Math.sin(rt*73+1)*s),cp.z);cam.up.set(0,1,0);cam.lookAt(cl);cam.clearViewOffset();return true}
};
{const go=CHD.go,bo=CHD.body,vi=CHD.vic,ti=CHD.tick,ca=CHD.cam,of=CHD.off,pd=c=>c.big&&c.f&&c.f.rig;
 CHD.go=function(f){go.call(this,f);const b=this.big=!!(f.cx&&f.form);this.k_=null;if(CGZ.g)CGZ.g.visible=false;if(!b)return;CGZ.make(this);CGZ.s0=null;CGZ.b.visible=false;const D=this.D,o=this.o;this.X0=f.x;this.X1=D>0?clamp(f.x,-6.2,4.2):clamp(f.x,-4.2,6.2);(this.V||[]).forEach((v,i)=>{v.cdl=this.X1+D*(.40+i*1.0);if(Math.abs(v.cdl)>7.2)v.cdl=this.X1-D*(1.0+i*.4)});CGZ.cb(f)};
 // a blow in the middle of a gulp would leave him scaled
 CGZ.cb=f=>{for(const k in f.rig.n){const m=f.rig.n[k];if(m.s0_){m.scale.copy(m.s0_);m.s0_=0}}};
 CHD.body=function(f,dt){return this.on&&pd(this)?CGZ.body(this,f,dt):bo.call(this,f,dt)};CHD.vic=function(f,dt,rt){return pd(this)?CGZ.vic(this,f,dt,rt):vi.call(this,f,dt,rt)};
 CHD.tick=function(dt){if(!pd(this))return ti.call(this,dt);this.watch(dt);if(G.state=='intro'||G.state=='title'){this.off();return}if(REP.on){if(this.g.visible){this.g.visible=false;this.hid=1}return}if(this.hid){this.hid=0;this.g.visible=true}if(!this.g.visible||!pd(this))return;
  this.t+=dt;CGZ.run(this,dt);if(this.on&&this.t>=this.L){this.on=0;SND.duck(1);this.free()}};
 CHD.cam=function(dt){if(!pd(this))return ca.call(this,dt);if(this.on<2||G.state!='play'||REP.on)return false;return CGZ.cam(this,dt)};
 CHD.off=function(){const f=this.f;if(this.big&&f&&f.rig)CGZ.unball(f.rig);of.call(this);this.big=0;if(CGZ.g)CGZ.g.visible=false};
 // ready before it is needed
 const sf=Fighter.prototype.setForm;Fighter.prototype.setForm=function(k){sf.call(this,k);if(k&&this.cx&&!REP.on)setTimeout(()=>{if(this.rigs&&this.rigs[1]&&!CGZ.g){CHD.make();CGZ.make(CHD)}},2600)};
 const rs=Fighter.prototype.reset;Fighter.prototype.reset=function(){if(this.cx&&this.rigs)for(const r of this.rigs)if(r&&r.by_)r.by_.visible=false;rs.call(this)};
 const p=SND.p;SND.p=function(k){if(!/^ce[a-z]$/.test(k||''))return p.apply(this,arguments);if(this.hush||!this.ctx)return;
  if(k=='cek'){this.noise(.05,6200,2400,.8,.8,'bandpass');this.tone(.16,900,180,.4,'triangle')}
  else if(k=='cer')this.noise(.5,240,140,1.2,.5,'lowpass');
  else if(k=='cem'){this.noise(.10,1800,500,1,.6,'bandpass');this.tone(.14,300,90,.5,'sine');this.noise(.12,3000,900,1.4,.35,'bandpass',.14);this.noise(.10,2600,800,1.4,.3,'bandpass',.28)}
  else if(k=='cei'){this.tone(.20,140,460,.42,'triangle');this.noise(.24,700,2600,2.2,.28,'bandpass');this.tone(.10,1500,2100,.09,'sine',.10)}
  else if(k=='ceb'){for(let i=0;i<9;i++)this.tone(.075,96-4*i+14*(i%2),62-2*i,.46,'sawtooth',i*.055);this.noise(.5,500,200,1.4,.34,'bandpass')}
  else if(k=='cep'){this.tone(.09,620,1500,.34,'sine');this.tone(.14,1500,900,.2,'sine',.09)}
  else if(k=='ces'){this.noise(.09,2400,500,.6,1,'lowpass');this.tone(.12,180,60,.7);for(let i=0;i<7;i++)this.noise(.04,8200-500*i,5200,3,.24,'bandpass',.03+i*.028)}
  else if(k=='cel'){for(let i=0;i<6;i++)this.tone(.07,1250-90*i,1050-90*i,.15,'triangle',i*.06)}
  else if(k=='cew'){this.noise(.5,1600,260,.7,.7,'lowpass');for(let i=0;i<7;i++)this.tone(.07,300+110*(i%4),640+130*(i%3),.15,'sine',.10+i*.055)}}}
