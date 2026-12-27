// When his blood runs out: a spark in the pantry on his back that he did not light himself. He smells it, he looks, he runs,
// he throws his arms round whoever beat him, and the whole crate takes them both up like a rocket. Ten seconds, and nobody walks away:
// his last round is a draw. With a partner still standing he takes one rival with him and the bout goes on.
// (The bang he chooses is in chef2.js. That one is a fire on the ground; this one happens in the sky.)
// Everything here follows one clock on each side of a line, so a guest sees the same thing without being told.
const CHD={on:0,L:10,BY:9.9,BZ:-12,
 // wait for the body to land, then begin. mid = a partner still fights: everything holds its breath, then goes on
 watch(dt){if(REP.on||G.state!='play'||CHF.on||G.dk&&!this.on||G.train){this.pd=null;return}
  if(this.pd){const f=this.pd;if(!G.f.includes(f)||f.hp>0){this.pd=null;this.free();return}this.w+=dt;this.hold();if(this.w>1.2&&(f.y<=.01&&f.st!='air')||this.w>3.2){this.pd=null;this.go(f)}return}
  if(this.on)return;const f=G.f.find(f=>f.id=='chef'&&f.hp<=0&&!f.cdd&&(f.dead||NET.guest)&&(G.fin||G.tm&&!G.tm.raid&&f.dead));if(f){f.cdd=1;this.pd=f;this.w=0;this.mid=!G.fin&&!NET.guest?1:0;this.gt=G.time;this.hold()}},
 hold(){if(NET.guest||G.state!='play')return;if(G.fin)G.after=Math.max(G.after,.4);if(this.mid&&!G.fin){G.lock=true;G.time=this.gt;G.pj=[]}for(const o of G.f)o.burn=o.psn=0},
 free(){if(this.mid&&!NET.guest&&!G.fin&&G.state=='play'){G.lock=false;G.time=this.gt}this.mid=0},
 go(f){this.make();this.f=f;this.t=0;this.e={};this.on=2;const L=(G.f||[]).filter(q=>q.team!==f.team&&!q.dead&&q.hp>0).sort((a,b)=>Math.abs(a.x-f.x)-Math.abs(b.x-f.x)),V=this.V=G.fin?L:L.slice(0,1),o=this.o=V[0]||null;
  const X0=this.X0=clamp(f.x,-6.6,6.6),D=this.D=o?Math.sign(o.x-X0)||-f.face:f.face,gap=o&&o.giant?1.5:.60;this.X1=o?clamp(o.x-D*gap,-6.2,6.2):clamp(X0,-4,4);this.gp=gap;V.forEach((v,i)=>{v.cdv=1+i;v.cdx=v.x;v.cdP={...v.pose};v.cdy=0;const n=i*1.15+1.45;v.cdl=clamp(this.X1+D*n*(Math.abs(this.X1+D*n)>7?-1:1),-7.2,7.2)});this.P={...f.pose};SND.duck(.25);this.g.visible=true;this.gr.visible=false;this.I.forEach(q=>q.m.visible=false);this.W.visible=false},
 // the blast is over: on the side that keeps the score, it counts
 kill(){const f=this.f,V=this.V||[];for(const v of V){const c=v.rig.mat.color;if(!v.rig.c0_)v.rig.c0_=c.clone();c.set(0x2c262c)}if(NET.guest||G.state!='play')return;const lay=o=>{o.hp=0;o.burn=o.psn=0;o.fro=0;o.buf=[];o.m=null;o.y=0;o.vx=o.vy=0;o.st='idle';o.go('ko')};f.x=this.X1;
  if(G.fin){const T=G.tw,m=G.tm;for(const v of V){lay(v);v.x=v.cdl;if(T)CHF.mute(()=>T.ko(f,v));v.dead=1}if(T||m&&m.raid){G.koW=null;return}if(!V.length)return;
   const n=G.need||2;G.dkw=G.f.length==2?V[0]:0;G.f.forEach(o=>{o.dead=1;o.hp=0;o.wins=n});G.koW=f;G.dk=1;if(m)m.wt=0;return}
  for(const v of V){v.hp=0;CHF.mute(()=>G.tm.ko(f,v));lay(v);v.dead=1;v.x=v.cdl}G.ts=1},
 // ---------- where he is and how he holds himself
 at(t,q){const X0=this.X0,X1=this.X1,D=this.D;q.y=0;q.z=0;q.f=D;q.x=X0;q.u=0;
  // two turns on the spot he calls running away, then straight at the other one
  if(t<2.3)return q;if(t<4.1){const pt=t=>{const u=(t-2.3)/1.8,s=clamp(u/.62),k=ez.i(clamp((u-.56)/.44));return lerp(X0+Math.sin(s*TAU)*-1.15*D*(1-k*.5),X1,k)};q.x=clamp(pt(t),-7,7);q.f=pt(Math.min(4.1,t+.03))>=pt(t-.01)?1:-1;if(t>3.35)q.f=D;q.z=.35*Math.sin((t-2.3)*5)*(t<3.4?1:Math.max(0,1-(t-3.4)*4));q.y=.09*Math.abs(Math.sin(t*15));return q}
  q.x=X1;if(t>=4.95){const u=clamp((t-4.95)/1.75);q.y=this.up(u);q.z=-24*u*u;q.x=X1+Math.sin(u*13)*1.0*u;q.u=u}return q},
 up(u){return 17.5*Math.pow(u,1.75)},
 K(){const f=this.f,b=f.rig.base,m=o=>({...b,sp:0,fl:0,...o}),dn=f.M.P.down,st={hy:.84,ln:.10,hd:0,tw:.45,ax:.14,ay:-.34,az:.32,bx:.20,by:-.32,bz:-.26,wa:-.8,wb:.8,fax:-.22,fbx:.26,g:0},bk={...st,ln:-.08,hd:.10,sp:-1.25,tw:.1};
  return this.k_||(this.k_=[[0,{...dn}],[1.0,{...dn}],[1.35,m({hy:.44,ln:.62,hd:.30,ax:.32,ay:-.42,az:.24,bx:.30,by:-.42,bz:-.22,wa:-.2,wb:-.2,fax:-.40,fbx:.22,g:0})],[1.75,m(st)],[1.95,m({...bk,sp:-.5})],[2.12,m(bk)],[2.25,m({...bk,hy:.98,fay:.12,fby:.10,ay:.12,by:.12})],[2.32,m({...bk,hy:.9})]])},
 pose(t,dt){const m=o=>({...this.f.rig.base,sp:0,fl:0,...o}),K=this.K();if(t<2.32){let i=1;while(i<K.length-1&&t>K[i][0])i++;const a=K[i-1],b=K[i];return mixP({},a[1],b[1],ez.s(clamp((t-a[0])/(b[0]-a[0]))))}
  if(t<4.1){const p=t*17,w=Math.sin(t*23);return m({hy:.82+.03*Math.abs(Math.sin(p)),ln:.34,hd:-.34,tw:.3*Math.sin(p),ax:.02,ay:.42+.10*w,az:.36,bx:-.06,by:.42-.10*w,bz:-.36,wa:1.9+.5*w,wb:1.5-.5*w,g:0,fax:-.05+Math.cos(p)*.44,fay:Math.max(0,Math.sin(p))*.26,fbx:-.05-Math.cos(p)*.44,fby:Math.max(0,-Math.sin(p))*.26})}
  if(t<4.95){const u=(t-4.1)/.85,j=.03*Math.sin(t*70)*u,s=ez.o(clamp(u*3));return m({hy:lerp(.8,.60,clamp((u-.55)*3))+j,ln:.03+j,hd:-.05,tw:.1,sp:-.42*s,ax:lerp(.1,.56,s),ay:lerp(.3,-.02,s),az:.20,wa:lerp(1.9,.5,s),wy:.9*s,bx:lerp(0,.54,s),by:lerp(.3,-.12,s),bz:-.20,wb:.4,g:0,fax:-.22,fbx:.22,faz:.18,fbz:-.18})}
  const u=clamp((t-4.95)/1.75),w=Math.sin(t*31);return m({hy:.92,ln:-.12,hd:-.22,tw:.1,sp:-.42+u*u*13,fl:0,ax:.56,ay:-.02,az:.20,wa:.5,wy:.9,bx:.54,by:-.12,bz:-.20,wb:.4,g:0,fax:-.16+.16*Math.sin(t*22),fay:-.02,fbx:.16-.16*Math.sin(t*22),fby:-.06})},
 // in place of their own drawing while the scene has them
 body(f,dt){const t=this.t,r=f.rig;if(!this.on){if(f.cdh){if(r.root.visible)r.show(false);if(f.bl)f.bl.visible=false}return!!f.cdh}if(t>=6.7){f.cdh=1;r.show(false);if(f.bl)f.bl.visible=false;return true}
  const q=this.at(t,this.q||(this.q={})),P=this.pose(t,dt);mixP(this.P,this.P,P,1-Math.exp(-dt*(t>2.3?34:22)));if(t>4.95)this.P.sp=P.sp;
  r.hot=t<1?.02:clamp(.15+(t-1)*.22);r.ex=t<1.1?'h':t<2.05?'n':t<4.1?'a':t<4.95?'w':'a';r.apply(this.P,q.x,q.y,q.f,dt,{air:q.y>.3,z:q.z,wx:0});if(f.trail)f.trail.push(r.tipW,r.midW,dt,false);this.shade(f,q);return true},
 shade(f,q){if(!f.bl)return;const k=1/(1+q.y*.6);f.bl.position.set(q.x,.03,q.z||0);f.bl.scale.set(1.5*k,1,.8*k);f.bl.visible=q.y<5},
 // the other one: held, carried off, gone in the light, back as charcoal
 vic(f,dt,rt){const t=this.t,i=f.cdv-1,D=this.D,r=f.rig,B=f.M&&f.M.P;if(!this.on||t<4.06||!B)return false;const L=8.22+i*.2,q=f.cdq||(f.cdq={});if(t>L+.45)return false;let P=B.hit1,h=true;const j=.03*Math.sin(t*64+i);q.f=-D;q.z=0;q.y=0;
  if(t<4.95){const u=ez.o(clamp((t-4.06)/.22)),near=this.X1+D*(this.gp+i*.75);q.x=lerp(f.cdx,near,u)+j;P={...B[Math.sin(t*19)>0?'hit1':'crum'],sp:0,fl:0}}
  else if(t<6.7){const p=this.at(Math.max(4.95,t-i*.14),{}),u=p.u;q.x=p.x+Math.cos(u*u*13)*D*this.gp+j;q.z=p.z-Math.sin(u*u*13)*this.gp;q.y=p.y-(i?.9*i*Math.min(1,u*5):0);if(q.y<0)q.y=0;P={...B.air,sp:u*u*13,fl:.35*Math.sin(t*9+i)}}
  else if(t<L-.62)h=false;else{const u=clamp((t-L)/.0001),s=clamp((L-t)/.62);q.x=f.cdl;q.y=s>0?10*s*(2-s):.45*4*clamp((t-L)/.3)*(1-clamp((t-L)/.3));q.f=f.face;P=s>0?{...B.air2,fl:1.2+s*7,sp:0}:{...B.down,sp:0}}
  if(!h){r.show(false);if(f.bl)f.bl.visible=false;return true}if(!r.root.visible)r.show(true);
  if(f.giant){f.D0.call(f,dt,rt);const o=r.root.position,k=t<4.95?1:.72;r.ropes.forEach(z=>z.m.visible=t<4.95&&false);o.x=q.x;o.y=q.y;o.z=q.z+(t<4.95?-.6:0);r.root.scale.multiplyScalar(k);r.root.updateMatrixWorld(true);this.shade(f,q);return true}
  mixP(f.cdP,f.cdP,P,1-Math.exp(-dt*26));if(t>4.95){f.cdP.sp=P.sp;f.cdP.fl=P.fl}r.ex=t<6.7?'a':'h';r.apply(f.cdP,q.x,q.y,q.f,dt,{air:q.y>.3,z:q.z,wx:0});if(f.trail)f.trail.push(r.tipW,r.midW,dt,false);if(f.am)f.am.visible=false;if(f.rigs)for(const g of f.rigs)if(g&&g.dg&&g.dg.g)g.dg.g.visible=false;this.shade(f,q);return true},
 // ---------- things that happen once, and things that go on
 tick(dt){this.watch(dt);if(G.state=='intro'||G.state=='title'){if(this.g&&this.g.visible)this.off();return}if(REP.on){if(this.g&&this.g.visible){this.g.visible=false;this.hid=1}return}else if(this.hid){this.hid=0;this.g.visible=true}
  if(!this.g||!this.g.visible)return;const t=this.t+=dt,f=this.f,E=this.e,X=this.X1,at=(T,fn)=>{if(t>=T&&!E[T]){E[T]=1;fn()}},cw=f.rig.chestW;
  if(this.on){if(t<this.L)this.hold();else if(G.fin&&!NET.guest&&G.state=='play')G.after=Math.min(G.after,.02);
   at(.30,()=>SND.voice('cf_d1',f.id));at(.75,()=>SND.p('cfk'));at(1.2,()=>SND.p('cfk'));at(1.55,()=>SND.p('cfk'));
   at(2.14,()=>{this.say(f,'!!');SND.p('xmc')});at(2.28,()=>SND.voice('cf_d2',f.id));at(2.32,()=>SND.p('fire'));at(3.2,()=>SND.p('fire'));
   at(3.36,()=>{SND.p('dash');SND.p('cdr')});at(4.10,()=>{SND.p('hvy');SND.p('land');G.shake(.25);fx.smoke(X,.08,8,.5,'#d8c8b8',3);if(this.o)this.say(this.o,'หมับ!')});at(4.2,()=>SND.p('cdr'));at(4.80,()=>SND.voice('cf_d3',f.id));
   at(4.95,()=>{SND.p('cdw');SND.p('hvy');G.shake(.6);fx.ring(X,.06,0,4.2,CF2,.45,true);fx.crack(X,2.2,CF1);fx.lt(X,.6,'#ffb45a',14);for(let i=0;i<26;i++){const a=i/26*TAU;fx.em(fx.puff,{x:X,y:.15,z:0,vx:Math.cos(a)*R(4,8),vy:R(.4,1.8),vz:Math.sin(a)*R(2,4),dr:2.4,d:R(.7,1.3),s:R(.4,.9),c:lin(i%2?'#e8dccc':'#b8a89c'),e:1})}});
   at(6.62,()=>SND.p('cdt'));at(7.0,()=>{SND.p('cdp');G.shake(.75);if(!RM)G.flash('#fff6d8',.55);this.kill();const p=this.B_;fx.glow(p.x,p.y,p.z,26,'#fff0b8',.35);fx.glow(p.x,p.y,p.z,17,'#ffd27a',.5);fx.ring(p.x,p.y,p.z,11,'#fff4d0',.7);fx.ring(p.x,p.y,p.z+.2,7,CF1,.5);{const n=GFX.lo>2?24:54;for(let i=0;i<n;i++){const a=i*2.4,k=R(3,15);fx.em(fx.fire,{x:p.x,y:p.y,z:p.z,vx:Math.cos(a)*k,vy:Math.sin(a)*k,vz:R(-2,2),g:1.5,dr:2.6,d:R(.5,1.0),s:R(.9,2.1),c:lin(['#fff6c8','#ffc23a','#ff7a1e','#ff4a14'][i%4]),e:1})}for(let i=0;i<20;i++){const a=i/20*TAU;fx.em(fx.rock,{x:p.x,y:p.y,z:p.z,vx:Math.cos(a)*R(6,13),vy:Math.sin(a)*R(4,11)+3,vz:R(0,5),g:13,d:R(1,1.6),s:R(.25,.5),c:lin(i%2?'#5a3a24':'#2a2630'),b:1})}}fx.lt(X,3,'#ffe0a0',12)});at(7.62,()=>SND.voice('cf_ko',f.id));
   [[7.36,'#8affc8'],[7.62,'#ff9ab0'],[7.9,'#8ac8ff']].forEach(([T,c],i)=>at(T,()=>{SND.p('cdq');fx.lt(X+(i-1)*3,3,c,8)}));
   (this.V||[]).forEach((v,i)=>at(8.22+i*.2,()=>{SND.p('land');SND.p('boom');G.shake(.35);fx.smoke(v.cdl,.08,9,.45,'#4a4042',3);for(let j=0;j<3;j++)G.num(v,'999+',3,v.cdl+R(-.5,.5),.7+j*.5)}));at(7.95,()=>{if(G.fin&&!G.tw&&!(G.tm&&G.tm.raid)&&this.o)G.say('ตายคู่!','ko',1000)})}
  // smoke from the pantry
  if(t<4.95&&dt>0&&this.on){const h=clamp((t-.2)/2.2);if(R()<dt*(8+26*h))fx.em(fx.puff,{x:cw.x-f.rig.face*.25,y:cw.y+.1,z:cw.z,vx:R(-.4,.4),vy:R(.8,1.9),dr:1,d:R(.6,1.1),s:R(.12,.30)*(1+h),c:lin(R()<.5?'#6a5c5e':'#3a3236'),al:.6});if(t>1.9&&R()<dt*46)fx.em(fx.fire,{x:cw.x-f.rig.face*.3+R(-.12,.12),y:cw.y+R(0,.3),z:cw.z+R(-.15,.15),vx:R(-.5,.5),vy:R(1.4,3),dr:1.4,d:R(.2,.42),s:R(.12,.28),c:lin(['#fff0a0','#ff9a1e','#ff4a14'][Math.floor(R(3))]),e:1});if(t>4.15&&R()<dt*70)fx.em(fx.puff,{x:X+R(-.3,.3),y:.1,z:R(-.2,.2),vx:R(-3.5,3.5),vy:R(.2,1),vz:R(-1,1),dr:2,d:R(.4,.8),s:R(.2,.5),c:lin('#e8dccc'),e:1})}
  // the tail he leaves
  if(t>=4.95&&t<6.62&&dt>0&&this.on){const q=this.at(t,{}),n=GFX.lo>2?2:4;for(let i=0;i<n;i++){const v=this.at(t-dt*i/n,{}),k=1+q.u*2.4;fx.em(fx.fire,{x:v.x+R(-.12,.12),y:v.y+.25,z:v.z+R(-.12,.12),vx:R(-.8,.8),vy:R(-6,-2.5),d:R(.22,.42),s:R(.24,.46)*k,c:lin(['#fff6c8','#ffb02a','#ff5a14'][i%3]),e:1});if(i%2)fx.em(fx.puff,{x:v.x+R(-.15,.15),y:v.y,z:v.z,vx:R(-.4,.4),vy:R(-1.6,-.4),dr:1,d:R(1.0,1.7),s:R(.3,.55)*k,c:lin(i%4==1?'#f4e8da':'#c8b8ae'),e:1})}}
  this.star(t);this.show(t);this.rain(t,dt);if(this.on&&t>=this.L){this.on=0;SND.duck(1);this.free()}},
 say(o,s){G.num(o,s,3,o===this.f?this.q?this.q.x:o.x:this.t>7?o.cdl:o.x,this.t>7?.6:1.5)},
 off(){this.on=0;this.mid=0;for(const v of this.V||[]){v.cdv=0}this.V=null;if(this.g)this.g.visible=false;if(this.f)this.f=null;this.k_=null;SND.duck(1)},
 // ---------- a twinkle where he was
 star(t){const w=this.W,u=(t-6.60)/.42;w.visible=u>0&&u<1;if(!w.visible)return;const k=Math.sin(u*PI);w.position.set(this.B_.x,17.4,-24);w.scale.setScalar(.2+3.0*k);w.rotation.z=u*1.6;w.quaternion.premultiply(this.cq.copy(cam.quaternion))},
 // ---------- the firework: his own face, laughing, in lights
 face(){const L=[],p=(x,y,c)=>L.push([x,y,c]),arc=(x,y,r,a,b,n,c,k=1)=>{for(let i=0;i<n;i++){const q=(a+(b-a)*(n>1?i/(n-1):0))*PI;p(x+Math.cos(q)*r,y+Math.sin(q)*r*k,c)}},ln=(x,y,X,Y,n,c)=>{for(let i=0;i<n;i++){const u=n>1?i/(n-1):0;p(x+(X-x)*u,y+(Y-y)*u,c)}},w='#ffffff',r='#ff3a3a',g='#ffc84a',b='#5ad0ff',o='#ff8a2a';
  arc(-.44,.70,.28,1.42,.42,13,w);arc(0,.86,.34,.90,.10,13,w);arc(.44,.70,.28,.58,-.42,13,w);ln(-.50,.44,-.50,.34,2,w);ln(.50,.44,.50,.34,2,w);ln(-.52,.27,.52,.27,14,r);ln(-.52,.16,.52,.16,14,r);
  arc(0,-.10,.60,1.10,1.90,30,g,1.12);arc(-.25,-.06,.185,0,1.88,16,b);arc(.25,-.06,.185,0,1.88,16,b);ln(-.05,-.05,.05,-.05,2,b);p(-.25,-.06,w);p(.25,-.06,w);
  for(const s of[-1,1]){ln(s*.05,-.30,s*.30,-.27,6,o);ln(s*.30,-.27,s*.44,-.18,4,o);ln(s*.06,-.36,s*.26,-.34,4,o)}arc(0,-.42,.24,1.0,2.0,11,w,.85);ln(-.22,-.42,.22,-.42,9,w);return L},
 make(){if(this.g)return;const g=this.g=new THREE.Group();g.visible=false;sc.add(g);this.B_=new V3();this.cq=new THREE.Quaternion();
  const F=this.face(),S=this.S=[],R0=5.3;for(const[x,y,c]of F)S.push({x:x*R0,y:y*R0,z:0,c,t:0,l:.05*((S.length*.618)%1),s:1,f:1});
  for(const[t,ox,oy,r,c]of[[.36,-7.4,1.4,2.7,['#8affc8','#ffffff','#2ae08a']],[.62,7.2,2.6,3.0,['#ff9ab0','#ffffff','#ff3a7a']],[.90,-5.0,6.0,2.4,['#8ac8ff','#ffffff','#3a7aff']]])for(let i=0;i<54;i++){const a=i*2.39996,h=1-2*(i+.5)/54,q=Math.sqrt(1-h*h),k=i%3==0?.55:1;S.push({x:Math.cos(a)*q*r*k,y:h*r*k,z:Math.sin(a)*q*r*k,ox,oy,t,l:0,c:c[i%3],s:.8,f:0})}
  const m=this.M=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.215,0),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthTest:false,fog:false}),S.length);m.frustumCulled=false;m.renderOrder=6;m.userData.ng=1;S.forEach((s,i)=>m.setColorAt(i,lin(s.c)));m.visible=false;g.add(m);this.ob=new THREE.Object3D();
  {const G_=new THREE.BufferGeometry(),p=[];for(let i=0;i<4;i++){const a=i*PI/2,c=Math.cos,s=Math.sin;p.push(c(a),s(a),0,c(a+.785)*.13,s(a+.785)*.13,0,c(a-.785)*.13,s(a-.785)*.13,0,0,0,0,c(a-.785)*.13,s(a-.785)*.13,0,c(a+.785)*.13,s(a+.785)*.13,0)}G_.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const w=this.W=new THREE.Mesh(G_,new THREE.MeshBasicMaterial({color:lin('#fffbe0'),side:THREE.DoubleSide,depthTest:false,transparent:true,fog:false}));w.renderOrder=7;w.frustumCulled=false;w.userData.ng=1;g.add(w)}
  // what comes down again: when, where beside him, how big, how it bounces, what it sounds like
  const mk=fn=>{const b=new GB();fn(b);const m=b.mesh(MAT.body);m.userData.ng=1;g.add(m);return m},chi=b=>{tube(b,[-.20,0,0],[.02,.05,0],.028,.052,'#e8203a',6);tube(b,[.02,.05,0],[.17,.02,0],.052,.045,'#ff4a4a',6);tube(b,[.17,.02,0],[.26,.07,0],.018,.012,'#3a8a3a',5)};
  this.I=[
   {t:8.02,x:-1.9,z:-.7,s:'cdh',b:.35,r:[0,.4,0],m:mk(b=>{b.add(cyl(.30,.26,.30,12),['#5a5e6c','#c8ccd8',-.15,.15],[0,.15,0],[0,0,0],1,.05);b.add(tor(.30,.022,5,14),'#e8ecf4',[0,.30,0],[PI/2,0,0],1,.02);b.add(cyl(.27,.27,.02,12),'#2a2228',[0,.285,0],[0,0,0],1,0);for(const s of[-1,1])b.add(tor(.075,.018,4,8),'#3a3440',[s*.36,.22,0],[0,0,0],1,0)})},
   {t:8.74,o:1,s:'cdb',b:1.0,m:mk(b=>{b.add(cyl(.30,.25,.075,14),['#2a2630','#5a5664',-.04,.04],[0,.04,0],[0,0,0],1,.05);b.add(tor(.30,.018,4,16),'#8a8694',[0,.075,0],[PI/2,0,0],1,.02);tube(b,[.28,.06,0],[.74,.13,0],.026,.034,'#7a4a26',6)})},
   {t:8.14,x:1.7,z:.9,s:'land',b:.5,r:[0,1.2,0],m:mk(b=>{b.add(ico(.22,1),['#a85a1e','#f0a84a',-.1,.24],[0,.17,0],[0,0,0],[1.25,.85,1],.07);for(const s of[-1,1]){b.add(ico(.105,1),['#a85a1e','#e89a3e',-.1,.1],[-.20,.18,s*.14],[0,0,.5],[1.5,.9,.9],.06);tube(b,[-.30,.24,s*.15],[-.43,.31,s*.17],.022,.020,'#f8ecd8',5);b.add(ico(.034),'#fff6e6',[-.45,.32,s*.17],[0,0,0],1,.05);b.add(ico(.075,1),'#c87a2e',[.08,.20,s*.20],[0,0,0],[1.5,.7,.6],.06)}})},
   {t:8.46,x:.9,z:-1.0,s:'clang',b:.7,r:[0,0,0],sp:1,m:mk(b=>{b.add(cyl(.10,.31,.07,14),['#8a8e9c','#e8ecf4',-.03,.06],[0,.05,0],[0,0,0],1,.04);b.add(ico(.05,1),'#2a2228',[0,.12,0],[0,0,0],1,.04)})},
   {t:8.40,x:-.95,z:.95,b:.45,r:[0,.7,0],m:mk(chi)},{t:8.62,x:.75,z:1.1,b:.4,r:[0,2.4,0],m:mk(chi)},{t:8.76,x:2.5,z:-.3,b:.4,r:[0,4,0],m:mk(chi)},
   {t:8.24,x:-2.7,z:.5,b:.4,r:[0,1,0],m:mk(b=>{b.add(cone(.075,.46,7),['#e8641a','#ffa03a',-.2,.2],[0,.06,0],[0,0,PI/2+.05],1,.05);for(let i=0;i<4;i++)spike(b,[.22,.07,0],[.38,.10+.05*(i%2),(i-1.5)*.07],.03,'#3a9a3a',4,.5)})},
   {t:8.56,x:-1.15,z:-1.1,b:.3,r:[0,0,0],m:mk(b=>{b.add(ico(.13,1),['#c81a2a','#ff5a4a',-.05,.2],[0,.11,0],[0,0,0],[1.1,.92,1.1],.05);for(let i=0;i<5;i++)spike(b,[0,.215,0],[Math.cos(i*1.257)*.10,.225,Math.sin(i*1.257)*.10],.03,'#3a9a3a',4,.3)})}];
  // and what stays: a ladle for a headstone, a hat to put on it
  const gr=this.gr=new THREE.Group();g.add(gr);const ld=cfLadle();this.ld=ld.mesh(MAT.body);this.ld.userData.ng=1;gr.add(this.ld);this.H=cfHat().mesh(MAT.body);this.H.userData.ng=1;gr.add(this.H);const mo=new GB();mo.add(ico(.34,1),['#2e2428','#6a5248',-.2,.2],[0,-.04,0],[0,0,0],[1.35,.42,1.1],.10);for(let i=0;i<7;i++)mo.add(ico(.07+.03*(i%3),0),i%2?'#4a3a38':'#6a5248',[Math.cos(i*.9)*.46,.04,Math.sin(i*.9)*.36],[i,i,0],1,.1);this.mo=mo.mesh(MAT.body);this.mo.userData.ng=1;gr.add(this.mo)},
 show(t){const m=this.M,T=t-7.0;m.visible=T>0&&T<2.35;if(!m.visible)return;const B=this.B_,O=this.ob;this.S.forEach((s,i)=>{const u=T-s.t-s.l;if(u<=0){O.scale.setScalar(0);O.position.set(B.x,-9,B.z);O.updateMatrix();m.setMatrixAt(i,O.matrix);return}const life=s.f?1.75:1.15,k=ez.o(clamp(u/(s.f?.50:.62))),fall=Math.max(0,u-(s.f?1.0:.45)),e=clamp((life-u)/(s.f?.55:.6)),tw=.82+.30*Math.sin(u*26+i*2.1);
   O.position.set(B.x+(s.ox||0)+s.x*k,B.y+(s.oy||0)+s.y*k-1.7*fall*fall-(s.f?0:.5*u*u),B.z+s.z*k);O.rotation.set(u*3+i,u*2,i);O.scale.setScalar(Math.max(0,s.s*(1.35-.35*k)*tw*e));O.updateMatrix();m.setMatrixAt(i,O.matrix)});m.instanceMatrix.needsUpdate=true},
 rain(t,dt){const X=this.X1,o=this.o,E=this.e;this.I.forEach((q,i)=>{const T0=q.t-.62,v=q.m;if(t<T0||q.o&&!o){v.visible=false;return}v.visible=true;let x,z,y,h=0;const u=t-q.t;if(q.o){const hy=.42*(o.rig.sc||1),ox=o.cdl;if(u<0){x=ox;z=.02;y=hy+9*(-u/.62)*(1+ -u);v.rotation.set(-u*8,0,.1-u*6)}else{const d=this.D,w=.62,s=clamp(u/w);x=ox+(Math.abs(ox+d*.95)>7.4?-1:1)*d*.95*s;z=.75*s;y=Math.max(.02,hy*(1-s*s)+q.b*4*s*(1-s)*.8);v.rotation.set(s<1?s*9:0,s*3,s<1?s*4:0);if(u>w&&!E['q'+i]){E['q'+i]=1;SND.p('clang')}}}
    else{x=X+q.x;z=q.z;const r=q.r||[0,0,0];if(u<0){y=9*(-u/.62)*(1-u);v.rotation.set(r[0]-u*9,r[1]-u*4,r[2]-u*7)}else{const T1=.34,T2=.20;h=u<T1?q.b*4*(u/T1)*(1-u/T1):u<T1+T2?q.b*.3*4*((u-T1)/T2)*(1-(u-T1)/T2):0;x+=(q.x>0?.35:-.35)*clamp(u/(T1+T2))-(q.x>0?.35:-.35);y=h;const w=q.sp?Math.exp(-u*2.6)*.5:0;v.rotation.set(r[0]+w*Math.sin(u*34),r[1]+u*(q.sp?6*Math.exp(-u*2):0),r[2]+w*Math.cos(u*34)+(u<T1?(1-u/T1)*2:0))}}
    v.position.set(x,Math.max(.02,y),z);if(u>=0&&!E['i'+i]){E['i'+i]=1;if(q.s)SND.p(q.s);if(q.o){this.say(o,'โป๊ก!');fx.ring(o.cdl,.5,.2,.9,CF2,.3);fx.sparks(o.cdl,.5,8,CF2,'#ffffff',4);G.shake(.15);if(o.rig&&!o.giant)o.rig.flash=.12}else fx.smoke(x,.06,3,.24,'#d8c8b8',1.4)}});
  // the ladle comes down like a spear; the hat takes its time
  const g=this.gr,T=8.86;g.visible=t>T-.4;if(!g.visible)return;g.position.set(X,0,0);const u=t-T,s=clamp(-u/.4);this.mo.visible=u>=0;this.ld.position.set(0,.23+11*s,0);const w=u>0?.16*Math.sin(u*38)*Math.exp(-u*5):0;this.ld.rotation.set(0,.5,PI/2+w+.05);
  if(u>=0&&!E.ld){E.ld=1;SND.p('cdh');SND.p('hvy');G.shake(.3);fx.smoke(X,.1,10,.45,'#c8b4a4',3);fx.ring(X,.06,0,1.7,CF2,.3,true);fx.debris(X,.08,8,'#5a463e',5,.15)}
  const hT=9.42,h=this.H,v=clamp((t-8.46)/(hT-8.46)),n=1-v;h.visible=t>8.46;h.position.set(.10+1.1*Math.sin(v*8.5)*n,1.16+5.2*n*(1-.25*Math.sin(v*17)*n)+(t>hT?.05*Math.sin((t-hT)*30)*Math.exp(-(t-hT)*8):0),.05+.4*Math.cos(v*8.5)*n);h.rotation.set(.35*Math.cos(v*8.5)*n,v*5+.4,.5*Math.sin(v*8.5+.6)*n+.14);if(t>hT&&!E.ht){E.ht=1;SND.p('cdg');fx.smoke(X,1.25,4,.2,'#f4ece2',1)}},
 // ---------- the camera
 cam(dt){if(this.on<2||G.state!='play'||REP.on)return false;const f=this.f,t=this.t,D=this.D,X=this.X1,X0=this.X0,q=this.at(t,this.cp_||(this.cp_={})),w=port?1.36:1;let S,k,r=7;
  if(t<1.12){const u=t/1.12;S=[X0-D*(1.0-.2*u),.72,(3.3-.5*u)*w,X0-D*.1,.42];k=1}
  else if(t<2.28){const u=(t-1.12)/1.16;S=[X0-D*(1.35-.25*u),1.40,(3.1-.7*u)*w,X0-D*.05,1.15];k=2}
  else if(t<4.12){const u=clamp((t-3.3)/.7);S=[lerp(lerp(X0,q.x,.4),X,u)+D*.2,1.45,lerp(5.2,4.2,u)*w,lerp(lerp(X0,q.x,.5),X+D*.3,u),1.08];k=3;r=6}
  else if(t<4.95){const u=(t-4.12)/.83;S=[X+D*(.55-.2*u),1.0-.35*u,(3.7-.45*u)*w,X+D*this.gp*.45,1.10];k=4}
  else if(t<7.0){const u=clamp((t-4.95)/1.75),a=ez.o(clamp((t-4.95)/.5));S=[X+D*.9*(1-u),.62,(3.4+4.6*a)*w,lerp(q.x,X,u),q.y+.9,q.z];k=4;r=t<5.2?10:16;this.sl=1}
  else if(t<7.92){const u=clamp((t-7.0)/.9);S=[X,1.3+.2*u,(9.6+.5*u)*(port?1.12:1),X,lerp(6.2,5.7,u),-4];k=6}
  else if(t<9.02){const u=ez.s(clamp((t-7.92)/.45)),o=this.o,mx=o?lerp(X,o.cdl,.5):X;S=[lerp(X,mx,u),1.75,lerp(10,port?8.6:6.6,u),lerp(X,mx,u),lerp(5.7,1.5,u),lerp(-4,0,u)];k=6;r=10}
  else{const u=clamp((t-9.02)/.98);S=[X+D*(.8-.4*u),.95+.10*u,(3.7-.8*u)*w,X,.86];k=7}
  const cut=this.ks!==k||t<.03;this.ks=k;_t1.set(S[0],S[1],S[2]);_t2.set(S[3],S[4],S[5]||0);const e=cut?1:1-Math.exp(-dt*r);cp.lerp(_t1,e);cl.lerp(_t2,e);if(k==4&&t>4.95)cl.lerp(_t2,1-Math.exp(-dt*12));
  if(t<7)this.B_.set(X,this.BY,this.BZ);G.sh*=Math.exp(-dt*3.2);const s=Math.min(1,G.sh)*.28+(t>4.2&&t<5.5?.025:0);cam.position.set(cp.x+Math.sin(rt*61)*s,Math.max(.25,cp.y+Math.sin(rt*73+1)*s),cp.z);cam.up.set(0,1,0);cam.lookAt(cl);cam.clearViewOffset();return true}
};
{const F=Fighter.prototype,d=F.draw;F.D0=d;F.draw=function(dt,rt){if(!REP.on&&(this.cdv&&CHD.V&&CHD.V.includes(this)&&CHD.vic(this,dt,rt)||this.id=='chef'&&this.cdd&&CHD.f===this&&CHD.body(this,dt)))return;if(this.cdh&&REP.on)this.rig.show(true);d.call(this,dt,rt)};
 const rs=F.reset;F.reset=function(){rs.call(this);this.cdd=this.cdv=0;if(this.cdh){this.cdh=0;this.rig.show(true)}};
 // nobody moves while he is on his way
 const ud=F.update;F.update=function(dt,inp){if(CHD.mid&&(CHD.pd||CHD.on)&&!G.fin){G.time=CHD.gt;G.lock=true;this.buf=[];if(this.st=='atk')this.go('idle');inp={x:0,up:0};this.vx=0}return ud.call(this,dt,inp)};
 const c=camera;camera=function(dt){if(!CITY.on){const x=CHD.on>1&&G.state=='play'&&!REP.on&&CHD.t>1;if(x!==!!CHD.hx){CHD.hx=x;$('#app').classList.toggle('cdx',x)}CHD.tick(dt);if(CHD.on&&!CHD.B_.lengthSq())CHD.B_.set(CHD.X1,CHD.BY,CHD.BZ);if(!CUT.on&&!MV.on&&!HV.on&&!UNL.on&&G.f&&CHD.cam(dt)){CHF.tick(dt);DU.dt=dt;DU.watch();return}}c(dt)};
 // built while the bout is being announced, so nothing stalls when he falls
 const sm=G.startRound;G.startRound=function(){const r=sm.apply(this,arguments);if((this.f||[]).some(f=>f.id=='chef'))setTimeout(()=>CHD.make(),300);return r};
 // his last words have to wait until he is out of the picture
 const v=SND.voice;SND.voice=function(k,ch){if(k=='cf_ko'&&!CHF.on&&!(CHD.on&&CHD.t>7)&&(CHD.on||G.f&&G.f.some(f=>f.id=='chef'&&f.hp<=0)&&G.state=='play'))return 0;return v.apply(this,arguments)};
 const p=SND.p;SND.p=function(k){if(!/^cd[a-z]$/.test(k||''))return p.apply(this,arguments);if(this.hush||!this.ctx)return;
  if(k=='cdr'){this.noise(.9,220,900,.6,.55,'lowpass');for(let i=0;i<9;i++)this.noise(.05,3600,2200,2,.16,'bandpass',i*.085)}
  else if(k=='cdw'){this.noise(.5,2400,300,.5,1.1);this.tone(1.75,240,2900,.20,'triangle');this.tone(1.75,245,2960,.08,'square');this.noise(1.7,700,3800,.8,.42,'bandpass');this.tone(.5,110,40,.7)}
  else if(k=='cdt'){this.tone(.5,3136,3130,.16,'sine');this.tone(.4,4186,4180,.09,'sine',.05);this.tone(.35,6272,6260,.05,'sine',.08)}
  else if(k=='cdp'){this.tone(1.1,130,34,1.1);this.noise(.12,6000,1600,.5,.9);this.noise(1.2,900,90,.5,.8,'lowpass');for(let i=0;i<22;i++)this.noise(.035,7200-120*i,4200,2.4,.26*(1-i/28),'bandpass',.38+i*.052+(i%3)*.012);[523,659,784,1047].forEach((f,i)=>{this.tone(.9,f,f,.12,'triangle',.10+i*.09)})}
  else if(k=='cdq'){this.tone(.6,170,50,.55);this.noise(.5,2200,300,.6,.45);for(let i=0;i<9;i++)this.noise(.03,6800,4200,2.4,.15,'bandpass',.26+i*.05)}
  else if(k=='cdh'){for(const[f,q]of[[620,.26],[1330,.2],[2210,.12]])this.tone(.7,f,f*.985,q,'triangle');this.noise(.08,3200,1500,.8,.5)}
  else if(k=='cdb'){for(const[f,q]of[[392,.42],[784,.26],[1176,.16],[2093,.08]])this.tone(.95,f,f*.992,q,'triangle');this.noise(.05,2600,1200,.9,.5)}
  else if(k=='cdg'){this.tone(1.2,1568,1566,.17,'sine');this.tone(.9,3136,3130,.07,'sine',.01)}}}
