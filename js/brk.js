// Things that break. Pots and lanterns shatter when somebody is thrown through them, the wall at each end cracks, then goes, and four arenas have a place underneath.
const BRKP={ // each: [solid, light] builders at the origin, height, colours of the pieces
 pot:c=>[g=>{g.add(cyl(.20,.12,.10,9),c[1],[0,.05,0]);g.add(cyl(.30,.18,.26,9),[c[1],c[0],.05,.4],[0,.22,0]);g.add(cyl(.19,.30,.20,9),c[0],[0,.45,0]);g.add(tor(.17,.035,5,10),c[2],[0,.56,0],[PI/2,0,0]);g.add(tor(.285,.014,4,12),c[2],[0,.34,0],[PI/2,0,0])},0,.7],
 lamp:c=>[g=>{g.add(box(.44,.10,.44),c[1],[0,.05,0]);g.add(cyl(.10,.13,.62,6),c[0],[0,.40,0]);g.add(box(.42,.08,.42),c[0],[0,.74,0]);for(const a of[-1,1])for(const b of[-1,1])g.add(box(.05,.26,.05),c[1],[a*.14,.90,b*.14]);g.add(cone(.40,.24,4),[c[1],c[0],1,1.3],[0,1.15,0],[0,PI/4,0]);g.add(ico(.06),c[1],[0,1.30,0])},l=>l.add(box(.22,.22,.22),c[3]||'#ffc860',[0,.90,0]),1.3],
 crate:c=>[g=>{for(const[x,y,s,r]of[[-.16,.24,.46,.1],[.30,.19,.37,-.2],[.02,.66,.38,.35]]){g.add(box(s,s,s),c[0],[x,y,0],[0,r,0],1,.05);for(const q of[-1,1])g.add(box(s*1.05,s*.13,s*1.05),c[1],[x,y+q*s*.42,0],[0,r,0]);}},0,.9],
 pillar:c=>[g=>{g.add(cyl(.30,.34,.16,8),c[1],[0,.08,0]);g.add(cyl(.19,.22,1.7,8),[c[1],c[0],.1,1.8],[0,1.0,0],[0,0,0],1,.06);g.add(tor(.215,.03,4,10),c[2],[0,.32,0],[PI/2,0,0]);g.add(tor(.20,.03,4,10),c[2],[0,1.66,0],[PI/2,0,0]);g.add(cyl(.31,.22,.18,8),c[1],[0,1.92,0])},0,2],
 gem:c=>[g=>{g.add(ico(.26),c[1],[0,.06,0],[0,0,0],[1.4,.5,1])},l=>{for(const[x,h,r,a]of[[0,1.05,.16,.05],[-.22,.72,.12,.35],[.22,.62,.12,-.38],[.08,.5,.1,-.15]]){spike(l,[x*.6,0,.02],[x*1.3-a*.3,h,0],r,[c[0],c[2],0,h],5)}},1],
 drum:c=>[g=>{for(const s of[-1,1])tube(g,[s*.34,0,.16],[-s*.30,.5,-.05],.04,.035,c[1],5);g.add(cyl(.40,.40,.44,12),c[0],[0,.80,0],[PI/2,0,0],1,.03);for(const z of[-.23,.23]){g.add(cyl(.36,.36,.03,12),'#f4e4c4',[0,.80,z],[PI/2,0,0]);g.add(tor(.385,.035,5,14),c[2],[0,.80,z*.95])}},0,1.2],
 tree:c=>[g=>{g.add(box(.62,.24,.40),c[1],[0,.14,0]);tube(g,[0,.24,0],[.10,.62,0],.07,.05,'#6a4030',5);tube(g,[.10,.62,0],[-.16,.94,0],.05,.03,'#6a4030',5);for(const[x,y,s]of[[-.20,1.02,.26],[.18,.86,.24],[.02,1.16,.20],[.30,.70,.16]])g.add(ico(s),[c[0],c[2],y-.2,y+.2],[x,y,0],[0,x*4,0],[1,.72,1],.12)},0,1.2],
 tomb:c=>[g=>{g.add(box(.60,.14,.34),c[1],[0,.07,0]);g.add(box(.44,.92,.16),[c[1],c[0],0,1],[0,.58,0],[0,0,.04]);g.add(cyl(.22,.22,.16,10),c[0],[-.03,1.03,0],[PI/2,0,0]);for(let i=0;i<3;i++)g.add(box(.05,.13,.02),c[2],[-.01,.86-i*.20,.09])},0,1.2],
 clam:c=>[g=>{for(const s of[-1,1])for(let i=0;i<7;i++){const a=(i-3)*.30;g.add(cone(.085,.60,4),i%2?c[0]:c[2],[Math.sin(a)*.26,.18+(s>0?.20:.0)+Math.cos(a)*.10,s>0?-.06:.08],[s>0?-.75:-1.75,0,-a],[1,1,.5])}},l=>l.add(ico(.13,1),'#ffffff',[0,.24,.10],[0,0,0],1,0),.8],
 book:c=>[g=>{for(let i=0;i<7;i++)g.add(box(.52-.02*(i%3),.10,.38),i%2?c[0]:c[1],[(i%3-1)*.04,.06+i*.105,0],[0,(i%4-1.5)*.16,0]);for(let i=0;i<7;i++)g.add(box(.49-.02*(i%3),.07,.385),'#fff4dc',[(i%3-1)*.04+.02,.06+i*.105,0],[0,(i%4-1.5)*.16,0])},0,.85]};
const BRKM={ // where they stand; low = the place under this one
 roof:{z:-1.02,p:[['pot',-5.3],['lamp',-1.9],['pot',1.7],['drum',5.2]],c:['#7a5ac0','#4a3a88','#eab03a'],w:['#6a5ab8','#3a3478','#eab03a'],low:'u_roof'},
 fire:{z:-1.7,p:[['crate',-5.6],['pot',-3.6],['drum',2.6],['crate',5.4]],c:['#a8643a','#6a3420','#e8a040'],w:['#8a4a30','#4a2018','#e07030']},
 pond:{z:-1.7,p:[['lamp',-5.2],['tree',-2.6],['tree',2.4],['lamp',5.4]],c:['#8ab0a0','#4a6a68','#d8f0c8'],w:['#7aa09a','#3e5c60','#c8f0e0']},
 dawn:{z:-1.7,p:[['lamp',-5.4],['crate',-3.2],['pot',3.0],['drum',5.4]],c:['#c89060','#7a4c38','#ffd070'],w:['#b88458','#6a4030','#ffd070']},
 sea:{z:-1.9,p:[['clam',-5.2],['gem',-2.8],['pot',2.2],['clam',4.7]],c:['#ff9ab0','#2a7a8a','#ffe0ea'],w:['#3a9aa8','#1a5668','#ffd97a'],low:'u_sea'},
 volcano:{z:-1.8,p:[['gem',-5.4],['pillar',-2.8],['gem',2.6],['pillar',5.4]],c:['#ff6a1a','#3a1a16','#ffd060'],w:['#6a3426','#2a1210','#ff8a2a'],low:'u_volcano'},
 peach:{z:-1.9,p:[['tree',-5.2],['pot',-2.4],['tree',2.6],['lamp',5.2]],c:['#ff9ac0','#8a6a50','#ffe0ec'],w:['#e8d0b8','#a88a78','#ff9ac0']},
 moon:{z:-1.9,p:[['gem',-5.2],['lamp',-2.4],['gem',2.8],['tree',5.2]],c:['#b8a0f0','#6a5aa8','#f4ecff'],w:['#a89adc','#5a4e90','#fff2c0']},
 hell:{z:-1.45,p:[['tomb',-5.6],['lamp',-3.0],['tomb',2.4],['tomb',5.0]],c:['#5a7a72','#2a3e3c','#5affb0','#7affc8'],w:['#46605c','#1e302e','#5affb0']},
 heaven:{z:-1.8,p:[['pillar',-5.4],['pot',-2.8],['drum',2.6],['pillar',5.4]],c:['#fff0d0','#c8a860','#ffc93c'],w:['#fff4dc','#c8a868','#ffc93c'],low:'u_heaven'},
 page:{z:-1.7,p:[['book',-5.0],['book',-2.4],['pot',2.6],['book',5.0]],c:['#c84a4a','#4a6ab0','#ffd070'],w:['#f4e8d0','#c8b490','#c84a4a']},
 u_roof:{z:-1.9,p:[['drum',-4.8],['crate',-2.2],['pot',2.4],['drum',4.9]],c:['#a8482a','#5a2a1c','#eab03a'],w:['#a83a2a','#5a201a','#eab03a']},
 u_volcano:{z:-1.8,p:[['gem',-5.0],['tomb',-2.4],['gem',2.4],['gem',5.0]],c:['#ff7a1a','#3a1c18','#ffe07a'],w:['#5a3028','#241210','#ff8a2a']},
 u_sea:{z:-1.8,p:[['pot',-5.0],['crate',-2.6],['gem',2.4],['pot',4.9]],c:['#ffc84a','#8a5a2a','#fff0b0'],w:['#3a8a98','#1a4a5c','#ffd97a']},
 u_heaven:{z:-1.8,p:[['pillar',-4.8],['gem',-2.2],['lamp',2.4],['pillar',4.8]],c:['#d8ecff','#8ab0e0','#ffe28a'],w:['#e8f4ff','#9abce8','#ffe28a']}};
const BRK={c:null,pre:null,
 cfg(m){const M=MAPS[m.i];return BRKM[M&&M.id]||BRKM.dawn},
 fit(m){const C=this.cfg(m),g=new THREE.Group(),B={g,p:[],w:[]};m.bk=B;const mesh=(f,l)=>{const o=new THREE.Group(),a=new GB();TOON.mp=1;try{f(a);const q=a.mesh(MAT.body,false);q.castShadow=false;o.add(q);if(l){const b=new GB();l(b);o.add(b.mesh(MAT.glow,false))}}finally{TOON.mp=0}return o};
  C.p.forEach(([k,x],i)=>{const[f,l,h]=BRKP[k](C.c),o=mesh(f,l),s=mesh(b=>{for(let j=0;j<6;j++){const a=j*1.1+i;b.add(ico(.07+.04*(j%3)),C.c[j%2],[Math.cos(a)*.26,.045,Math.sin(a)*.16],[a,a,0],[1.2,.7,1],.1)}});o.position.set(x,0,C.z);s.position.copy(o.position);o.rotation.y=(i%2?-1:1)*.25;s.visible=false;g.add(o,s);B.p.push({x,h,o,s,b:0,c:l&&k=='gem'?[C.c[0],C.c[2]]:C.c})});
  // the ends: posts and planks, whole, cracked, gone
  for(const s of[-1,1]){const W=C.w,X=s*8.55,z0=C.z-.55,z1=C.z<-1.3?.35:.25,D=z1-z0,mid=(z0+z1)/2,post=(b,z,h)=>{b.add(cyl(.17,.20,h,7),[W[1],W[0],0,h],[X,h/2,z],[0,0,0],1,.05);b.add(cyl(.25,.19,.13,7),W[2],[X,h+.05,z]);b.add(ico(.13),W[2],[X,h+.20,z])},pl=(b,sk)=>{for(let i=0;i<4;i++){const y=.32+i*.42;if(sk&&i==2)continue;b.add(box(.12,.33,D-.2),i%2?W[0]:W[1],[X+(sk?s*.05*(i%2):0),y,mid],[sk?(i%2?.09:-.07):0,0,sk?s*-.08*i:0],1,.05)}b.add(box(.17,.12,D),W[2],[X,1.88,mid],[sk?.07:0,0,0])};
   const a=mesh(b=>{post(b,z0,2.2);post(b,z1,2.2);pl(b)}),k=mesh(b=>{post(b,z0,2.2);post(b,z1,2.2);pl(b,1);for(let i=0;i<5;i++)tube(b,[X-s*.075,1.35,mid],[X-s*.075,1.35+Math.sin(i*1.26)*.62,mid+Math.cos(i*1.26)*.62],.030,.006,'#140a12',3)}),r=mesh(b=>{for(const z of[z0,z1]){b.add(cyl(.17,.20,.5,7),W[1],[X,.25,z],[0,0,s*.06]);spike(b,[X,.45,z],[X+s*.08,.86,z+.04],.11,W[0],4)}for(let i=0;i<7;i++)b.add(box(.14,.07,.42),W[i%2],[X+s*(.1+.12*(i%3)),.05+.03*(i%2),z0+D*(i+.5)/7],[.1*i,i*.7,.1],1,.08)});k.visible=r.visible=false;g.add(a,k,r);B.w.push({s,n:0,L:[a,k,r]})}
  if(GFX.q==0)B.p.forEach((p,i)=>{if(i%2)p.o.visible=false,p.b=2});m.g.add(g)},
 show(w){w.L.forEach((o,i)=>o.visible=i==w.n)},
 reset(){const B=map&&map.bk;if(!B)return;for(const p of B.p)if(p.b==1){p.b=0;p.o.visible=true;p.s.visible=false}for(const w of B.w){w.n=0;this.show(w)}},
 // ---- what everybody sees (host tells guests, the replay plays it back)
 pop(i,d,k){const B=map&&map.bk,p=B&&B.p[i];if(!p||p.b==2)return;p.b=1;p.o.visible=false;p.s.visible=true;const z=p.o.position.z,n=GFX.q>1?16:9;for(let j=0;j<n;j++)fx.em(fx.rock,{x:p.x+R(-.25,.25),y:R(.15,p.h),z:z+R(-.1,.2),vx:d*R(.5,4.5)*k+R(-1.4,1.4),vy:R(1.8,6.2),vz:R(-.8,1.9),g:19,d:R(.7,1.3),s:R(.10,.27),c:lin(p.c[j%p.c.length]),b:1});fx.smoke(p.x,.3,6,.5,'#e8dccc',1.8);fx.star(p.x,p.h*.5,.7,'#fff4d8');SND.p('hit');SND.p('land')},
 bash(k,n,y){const B=map&&map.bk,w=B&&B.w[k];if(!w)return;const C=this.cfg(map).w,X=w.s*8.4,big=n>1;w.n=Math.max(w.n,n);this.show(w);for(let j=0;j<(big?GFX.q>1?30:16:9);j++)fx.em(fx.rock,{x:X+R(-.2,.2),y:R(.2,big?2.2:y+.8),z:R(-1.9,.4),vx:w.s*(big?R(-1.5,7):-R(.5,3)),vy:R(1.5,big?8:4.5),vz:R(-1,1.6),g:19,d:R(.7,1.4),s:R(.12,big?.42:.24),c:lin(C[j%3]),b:1});fx.smoke(X-w.s*.4,1,big?14:7,.7,'#e8dccc',2.4);fx.ring(X-w.s*.7,1+y*.5,0,big?3.4:2,'#ffffff',.35);fx.star(X-w.s*.7,1+y*.6,big?1.6:1,'#fff4d8');SND.p('hvy');if(big){SND.p('boom');this.fl('#ffffff',.35)}},
 fl(c,o){const e=$('#flash');e.style.transition='none';e.style.background=c;e.style.opacity=RM?o*.4:o;void e.offsetWidth;e.style.transition='opacity .35s';e.style.opacity=0},
 go(k){if(map.i!==k)this.to(k);this.wipe();SND.p('rise')},
 land(x){fx.crack(x,3.6,this.cfg(map).w[2]);fx.debris(x,.1,22,this.cfg(map).w[0],9,.34);fx.smoke(x,.1,16,.9,'#e8dccc',3);fx.ring(x,.06,0,6,'#fff0d0',.55,true);SND.p('boom');SND.p('land')},
 // ----
 wipe(){let e=$('#brkw');if(!e){e=document.createElement('div');e.id='brkw';$('#ov').append(e)}e.className='';void e.offsetWidth;e.className='on'},
 to(k){const P=this.pre&&this.pre.k===k?this.pre.m:null;if(P)MV.mc[k]=P;setMap(k);if(P)delete MV.mc[k];this.pre=null;if(!map.bk)this.fit(map)},
 low(){const L=map&&typeof map.i=='number'&&this.cfg(map).low;return L&&MAPS[L]?L:''},
 can(){return!G.tw&&!G.tm&&!G.tut&&!G.fin&&!G.cine&&!CUT.on&&!MV.on&&!NET.guest&&!NET.wt&&G.state=='play'&&!G.lock&&G.f.length==2&&!this.c},
 warm(){clearTimeout(this.wt);this.wt=setTimeout(()=>{const L=this.low();if(!L||this.pre&&this.pre.k===L||G.tw||G.tm||!/play|intro/.test(G.state))return;if(this.pre)MV.free(this.pre.m);TOON.mp=1;try{this.pre={k:L,m:MAPS[L].make()}}finally{TOON.mp=0}},700)},
 // a thrown fighter meets the end of the arena
 wall(f){const B=map&&map.bk;if(!B||NET.guest||MV.on||CUT.on||REP.on||this.c)return;const k=f.x<0?0:1,w=B.w[k];if(w.cd>0)return;w.cd=.7;const L=this.low(),n=Math.min(2,w.n+(L&&B.w[1-k].n?2:1)),go=n==2&&L&&this.can()&&f.hp>1&&f.o&&f.o.hp>0&&f.o.st!='down';if(w.n==2&&!go)return;this.bash(k,n,f.y);G.shake(n>1?.6:.34);G.stop(n>1?.13:.07);const d=n>1?40:24;if(!f.D.boss&&f.hp>1){f.dmg(d,1);G.num(f,d,1.6,f.x,f.y+1)}if(f.o)f.o.pw=Math.min(100,f.o.pw+4);if(go)this.fall(f,w.s,L)},
 fall(f,s,L){const o=f.o;this.c={t:0,f,o,s,L,k:0};G.lock=true;G.pj=[];f.go('air');f.m=null;f.vx=s*8;f.vy=3.4;f.y=Math.max(f.y,.3);f.buf=[];o.go('idle');o.m=null;o.vx=0;o.y=0;o.buf=[];for(const q of[f,o]){q.q=[];q.fro=0}G.slow(.5,.3)},
 step(dt){const c=this.c;c.t+=dt;const{f,o,s}=c;f.t+=dt;o.t+=dt;const G_=26;
  if(c.k==0){f.x+=s*7.5*dt;f.vy-=G_*.55*dt;f.y+=f.vy*dt;if(f.y<-.6)f.y=-.6;if(c.t>.52){c.k=1;this.go(c.L);const X=-s*.9;f.x=X;f.y=7.6;f.vy=-3;f.vx=0;o.x=X-s*1.7;o.y=10.2;o.vy=-3;o.go('jump');o.face=Math.sign(f.x-o.x)||1;f.face=-o.face;f.rig.reset();o.rig.reset();G.say('ทะลุลงอีกชั้น!','go sm',1100);G.f.forEach(q=>{q.z=0})}}
  else{for(const q of[f,o])if(q.y>0){q.vy-=G_*dt;q.y+=q.vy*dt;if(q.y<=0){q.y=0;q.vy=0;if(q===f){q.go('down');this.land(q.x);G.shake(.75);G.stop(.12);if(q.hp>1){q.dmg(60,1);G.num(q,60,2,q.x,1)}}else{q.go('idle');fx.smoke(q.x,.05,8,.4);SND.p('land');G.shake(.2)}}}if(f.y<=0&&o.y<=0){this.c=null;if(!G.fin)G.lock=false}}},
 // who is flying through what
 tick(dt){const B=map&&map.bk;if(!B)return;for(const w of B.w)w.cd=Math.max(0,(w.cd||0)-dt);if(NET.guest||REP.on||G.state!='play')return;for(const f of G.f){if(!f.hurt()||f.y>1.7)continue;const v=Math.abs(f.vx);if(v<2.6&&!(f.st=='air'&&f.y<.25&&f.vy<-6))continue;B.p.forEach((p,i)=>{if(!p.b&&Math.abs(p.x-f.x)<.62&&f.y<p.h+.2){this.pop(i,Math.sign(f.vx)||1,clamp(v/5,.6,1.5));G.shake(.12)}})}}};
// ---- hooks
{const s=G.startMatch,r=G.startRound,g=G.step,d=G.pjDraw,sm=setMap;
 G.startMatch=function(n,k){BRK.c=null;if(!n&&map&&typeof map.i=='string')setMap(cfg.map);const q=s.call(this,n,k);BRK.reset();BRK.warm();return q};
 G.startRound=function(...a){BRK.c=null;return r.apply(this,a)};
 G.step=function(dt){if(BRK.c){if(this.state!='play'||this.f[0].dead||this.f[1]&&this.f[1].dead)BRK.c=null;else{BRK.step(dt);return}}g.call(this,dt);BRK.tick(dt)};
 G.pjDraw=function(dt){if(map&&!map.bk&&!MV.on&&!CUT.on&&/play|intro/.test(this.state))BRK.fit(map);if(NET.guest)BRK.tick(dt);d.call(this,dt)};
 setMap=function(i){sm(i);if(map&&map.bk&&!/play|rep/.test(G.state))BRK.reset()};
 const F=Fighter.prototype,k=F.strike;F.strike=function(o,h){const r=k.call(this,o,h);if(r&&h.p>=1.5&&map&&map.bk&&!NET.guest&&!REP.on)map.bk.p.forEach((p,i)=>{if(!p.b&&Math.abs(p.x-o.x)<(h.p>2?2.2:.95))BRK.pop(i,Math.sign(p.x-this.x)||1,1)});return r};
 // the picture sent to guests says which floor we are on
 const S=NET.gotS;NET.gotS=function(a){if(a&&typeof a.m=='string'&&BRKM[a.m]&&MAPS[a.m]&&map&&map.i!==a.m&&!REP.on)BRK.to(a.m);return S.call(this,a)}}
