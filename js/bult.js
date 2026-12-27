// Against a boss nobody stops to watch: an ultimate lands at once, with its full damage and none of the show.
const BULT={L:[],V:2.3,SKIP:[.04,.4,.5,.55,.7,.86,1,1.02,1.1,1.18,1.3,1.5,1.62,1.72,1.74,1.8],
 on(){if(MV.on||CUT.on||SKL.on||HV.on||!G.f||G.state!='play')return false;const T=G.tm,W=G.tw;return!!(T&&T.raid||W&&(W.F&&W.F.boss||G.f.some(f=>f.foe&&!f.dead&&f.boss_)))},
 go(f,du){f.pw=0;if(f===G.me){QU.hit('ult');if(du)QU.hit('duo')}const k=f.god?1.76:f.lb||f.xx||f.zy?1.82:1.15,c={f,t:k,n:0,qk:1};if(du)Object.assign(c,{du:du.i,live:du.live,t:0,d:du.d});else for(const T of this.SKIP)if(T<k)c['e'+T]=1;f.spx=null;this.L=this.L.filter(q=>q.f!==f);this.L.push(c);SND.p('rise');SND.voice(f.i.v+'ult',f.id);G.call(f,du?du.d.n:f.i.ult);fx.ring(f.x,.06,0,3,f.i.c1,.35,true)},
 step(dt){if(!this.L.length)return;const fl=G.flash,sl=G.slow,st=G.stop,sh=G.shake,dk=SND.duck,cn=G.cine,lk=G.lock2;G.flash=G.slow=()=>{};G.stop=t=>st.call(G,Math.min(t,.05));G.shake=v=>sh.call(G,v*.45);SND.duck=()=>{};
  try{for(const c of this.L){const f=c.f;if(!G.f.includes(f)||f.dead||f.hp<=0||G.fin){c.x=1;continue}
    f.inv=Math.max(f.inv,.12);if(c.du){this.duo(c,dt);continue}
    const mn=f.mn;G.cine=c;G.ultStep(dt*this.V);if(!G.cine)c.x=1;f.sk=0;f.sa=0;if(!c.x&&f.st=='atk'&&f.mn===mn&&/^(ult|rv)$/.test(mn))f.t=Math.max(f.t,mn=='ult'?c.t:f.t+dt*(this.V-1))}}
  finally{G.flash=fl;G.slow=sl;G.stop=st;G.shake=sh;SND.duck=dk;G.cine=cn;G.lock2=lk}
  for(const c of this.L)if(c.x&&!c.f.dead&&c.f.st=='atk'&&/^(ult|rv|duo)$/.test(c.f.mn))c.f.go(c.f.y>0?'jump':'idle');this.L=this.L.filter(c=>!c.x)},
 // the pair move: the same blows, one after another where the boss stands
 duo(c,dt){const f=c.f,d=c.d,o=f.o;c.t+=dt;f.vx=0;f.t=lerp(DT.act,DT.hit,clamp(c.t/.95));const tg=f.foes().filter(e=>e.giant||Math.abs(e.x-o.x)<7.5),K=(c.live?1.08:1)*(tg.length>1?.75:1),n=d.h.length;
  while(c.n<n&&c.t>.12+c.n*.7/n){const[,dmg,ky]=d.h[c.n++];for(const e of tg){f.strike(e,{dmg:dmg*1.3*K,st:1.1,kx:0,ky:ky>1?ky*.9:0,p:1,unb:1});fx.ring(e.x,1.2,0,2.2,d.c[c.n%2],.25)}SND.p('hit')}
  if(c.t>.95&&!c.z){c.z=1;for(const e of tg)f.strike(e,{dmg:340*K,st:1.2,kx:4.5,ky:9,p:3,unb:1});fx.ring(o.x,.06,0,7,d.c[1],.5,true);fx.glow(o.x,1.4,.4,8,d.c[0],.4);fx.debris(o.x,.2,16,map.fog[0],10);G.shake(.7);SND.p('boom')}
  if(c.t>1.1)c.x=1}
};
{const U=G.ult,D=DUO.go,S=G.step,R0=G.startRound;
 G.ult=function(f){if(BULT.on()){BULT.go(f);return}return U.call(this,f)};
 DUO.go=function(f){if(!BULT.on())return D.call(this,f);const w=this.real(f);if(!w||f.dn)return false;f.dn=1;f.du=w.i;f.M.duo=this.move(w.d,f.id,f.rig.base);f.start('duo');BULT.go(f,w);return true};
 G.step=function(dt){S.call(this,dt);if(BULT.L.length)if(this.state=='play')BULT.step(dt);else BULT.L=[]};
 // what is seen: no arena change and no giant, and the shouting face
 G.startRound=function(...a){BULT.L=[];return R0.apply(this,a)}}
