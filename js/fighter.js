// One fighter: input buffer, states, hits, special states, drawing. Used by heroes and tower soldiers alike.
class Fighter{
  constructor(id,side,skin,o={}){this.id=id;this.uid=Fighter.n=(Fighter.n||0)+1;this.D=defOf(id);const S=skin||(CH[id]?SKINS[id][0]:null),I=INFO[id]||{n:this.D.n,c1:'#ff6a4a',c2:'#ffe0b0',pal:Fx.FC,v:'h_'};this.sk_=S;this.god=S&&S.kit?+S.kit:0;this.i={...I};if(S&&S.c1){this.i.c1=S.c1;this.i.c2=S.c2;this.i.pal=pal(S.c1,S.c2)}
    this.side=side;this.foe=!!this.D.foe;this.max=Math.round((o.hp||1)*(this.D.hp||HP));this.K=(o.dmg||1)*(this.D.pm||1);this.rig=new Rig(sc,id,S);if(o.alt){this.rig.mat.color=lin('#a9b8ff')}this.M=movesOf(id,this.rig.base,null,this.god);this.trail=new Trail(sc,this.i.c1,this.i.c2);this.pose={...this.rig.base};this.tgt={...this.rig.base};this.spirit=this.foe?null:LazySpirit(sc,id,this.i.pal);this.team=o.team??(this.foe?1:side);this.sc0=this.rig.sc;this.sk=0;this.pw=0;this.wins=0;this.spd=this.D.spd||1;this.reset();if(this.god)GOD.init(this)}
  reset(){this.x=this.side*2.1;this.y=0;this.nx=this.x;this.ny=this.ex=this.ey=0;this.vx=0;this.vy=0;this.face=-this.side;this.hp=this.max;this.hpv=this.max;this.spT=this.slT=this.burn=this.armT=this.chl=this.hide=this.psn=this.pst=this.lgt=this.mkd=0;this.mkt=null;this.lx=0;this.q=[];this.sinkY=0;this.st='idle';this.t=0;this.m=null;this.cd={s1:0,s2:0,s3:0,ct:0};this.inv=0;this.buf=[];this.ph=0;this.combo=0;this.cdm=0;this.chain=[];this.ctT=0;this.bo=0;this.an=this.an||0;this.stun=0;this.fz=0;this.sk=0;Object.assign(this.pose,this.rig.base);this.rig.reset();this.rig.em=null;this.key=null;this.jh=0;this.tri=0}
  // everyone this fighter can hit
  foes(){return G.tw||G.tm?G.f.filter(f=>f.team!==this.team&&!f.dead):[this.o]}
  get air(){return this.y>.02||this.vy>0}
  get free(){return this.st=='idle'||this.st=='walk'||this.st=='jump'||this.st=='block'||(this.st=='dash'&&this.t>.08)}
  press(b){if(this.fro>0)return;if(this.buf.length&&this.buf[this.buf.length-1].b==b)return;this.buf.push({b,t:/^s|u/.test(b)?.5:.28})}
  go(st){this.st=st;this.t=0;this.m=null}
  start(n){const M=this.M[n];this.st='atk';this.mn=n;this.m=M;this.t=0;this.hi=0;this.ei=0;this.done={};this.con=0;this.lx=this.o.x;this.vis=1;this.an++;this.poseFrom(n);if(M.cd)this.cd[n]=G.train?Math.min(1.2,M.cd):M.cd;if(n=='sp')this.pw-=50;if(M.inv)this.inv=Math.max(this.inv,M.inv);SND.p(M.s||'sw');const o=this.o;if(!this.air||n!='ja')this.face=o.x>=this.x?1:-1;this.jd=0;
    if(this.spT>0&&this.id=='houyi'&&/^(l[1-4]|hv)$/.test(n))this.q.push({t:.12,f:()=>{G.shoot(this,{k:'farrow',x:this.x+this.face*.7,y:1.25,vx:this.face*17,life:.5,r:.4,h:{dmg:24,st:.4,kx:1.2,p:.5,brn:1}});SND.p('fire')}});
    if(M.home){const d=Math.abs(o.x-this.x);this.hv=clamp((d-1.05)/.12,0,13)}
    if(M.dive){this.tx=clamp(o.x-this.face*(M.dx??(this.id=='lian'?.45:1.9)),-BIN,BIN);this.sx=this.x;this.sy=this.y;this.py=Math.max(1.9,o.air?o.y+1.1:1.9)}
    if(M.n&&n!='cs')G.call(this,M.n);if(!this.foe&&/^l[1-4]|hv|ja/.test(n)&&R()<.33)SND.voice(this.i.v+'a'+(1+Math.floor(R(n=='hv'||n=='l4'?1:2))+(n=='hv'||n=='l4'?2:0)),this.id)}
  poseFrom(n){this.from={...this.pose};this.from.sp%=TAU;this.from.fl=Math.abs(this.from.fl)>PI?0:this.from.fl;this.pose.sp=this.from.sp;this.pose.fl=this.from.fl;if(n=='l3'&&this.id=='heng'&&!this.god)this.from.wa=2.4}
  tryAct(){const c=this.st=='atk',M=this.m;if(!this.buf.length||G.lock)return;const b=this.buf[0].b;let n=null;const past=c&&this.t>=(M.cn||9)&&this.mn!='ult'&&this.mn!='ct'&&this.mn!='sp';const lt=c&&/^l[1-4]$/.test(this.mn);
    const okS=this.free||(past&&(this.con||M.pjm&&this.o.hurt()||lt&&this.t>M.dur*.7));
    if(b=='a'){if(this.free&&this.air)n='ja';else if(this.free)n='l1';else if(past&&lt&&this.mn!='l4')n='l'+(+this.mn[1]+1);else if(past&&(this.mn=='s1'||this.mn=='cs')&&this.con)n='l1'}
    else if(b=='h'){if(this.free&&!this.air)n='hv';else if(this.free)n='ja';else if(past&&lt)n='hv'}
    else if(b=='s1'||b=='s2'){if(okS&&!this.cd[b]&&!(c&&this.mn==b)&&(!this.air||c))n=b}
    else if(b=='s3'){if(okS&&!this.cd.s3&&this.mn!='s3')n=b;else if(okS&&!this.cd.s3&&!c)n=b}
    else if(b=='ct'){if((this.free&&!this.air||past&&lt)&&!this.cd.ct)n='ct'}
    else if(b=='sp'){if(this.pw>=50&&this.spT<=0&&!this.air&&(this.free||past&&this.con))n='sp'}
    else if(b=='u'){if(this.pw>=100&&!this.air&&!(this.cd.u>0||this.gdT>0)&&(this.free||past&&this.con))n='ult'}
    if(n&&!this.M[n]){this.buf.shift();n=null}if(n=='s3'&&c==0)this.mn='';if(n){this.buf.shift();if(c&&/^s[123]$/.test(n)&&this.o.hurt())this.chain.push(n);else if(/^s[123]$/.test(n))this.chain=[n];this.start(n);if(n=='ult')G.ult(this)}}
  hurt(){return this.st=='hurt'||this.st=='air'}
  update(dt,inp){const o=this.o,M=this.m;this.buf=this.buf.filter(b=>(b.t-=dt)>0);const cdk=this.slT>0&&!this.foe?.7:1;for(const k in this.cd)this.cd[k]=Math.max(0,this.cd[k]-dt*cdk);this.tick(dt);this.inv=Math.max(0,this.inv-dt);this.ctT=Math.max(0,this.ctT-dt);if(this.combo&&!((G.tw||G.tm)?this.foes().some(f=>f.hurt()):o.hurt())){this.cT=(this.cT||0)+dt;if(this.cT>.1){G.comboEnd(this);this.combo=0;this.cdm=0;this.chain=[]}}else this.cT=0;
    if(this.fro>0){this.fro-=dt;this.vx=0;if(R()<.3)fx.em(fx.spark,{x:this.x+R(-.3,.3),y:this.y+R(1.6),z:.2,vy:.6,d:.4,s:.08,c:lin('#bfeaff')});if(this.fro<=0){fx.sparks(this.x,this.y+1,12,'#bfeaff','#ffffff',6);SND.p('ice')}else if(this.y<=0)return}
    if(this.fz>0){this.fz-=dt;return}this.t+=dt;const away=inp&&inp.x*(o.x-this.x)<-.25,tow=inp&&inp.x*(o.x-this.x)>.25;const thr=o=>o.st=='atk'&&o.m&&(o.m.pjm||o.m.h&&o.m.h.length&&Math.abs(o.x-this.x)<4.6&&o.t<(o.m.h[o.m.h.length-1].t+.12));const threat=((G.tw||G.tm)?this.foes().some(thr):thr(o))||G.pj.some(p=>p.own.team!==this.team&&Math.abs(p.x-this.x)<2.6);
    this.blocking=!G.lock&&away&&!this.air&&(this.st=='idle'||this.st=='walk'||this.st=='block');
    if(this.free&&!this.air&&this.st!='dash'){if(this.st!='jump')this.face=o.x>=this.x?1:-1}
    this.tryAct();
    switch(this.st){
     case'idle':case'walk':case'block':{if(this.st=='block'&&this.t<this.bs){this.vx*=Math.exp(-dt*8);break}
       if(this.blocking&&threat){if(this.st!='block'){this.go('block');this.bs=.1}this.vx=0;break}
       const x=G.lock?0:inp.x;if(!G.lock&&inp.up&&!this.jh){this.go('jump');this.vy=7.9;this.vx=x*3.6;SND.p('dash');fx.smoke(this.x,.05,4,.3,'#d8c8d0',1.6);break}
       if(Math.abs(x)>.25){if(this.st!='walk')this.go('walk');const s=(x*this.face>0?3.3:-2.5)*this.spd*(this.slT>0?.62:1);this.vx=lerp(this.vx,s*this.face*Math.min(1,Math.abs(x)*1.2),1-Math.exp(-dt*16));this.ph+=dt*(x*this.face>0?9.5:-8)}else{if(this.st!='idle')this.go('idle');this.vx*=Math.exp(-dt*16)}break}
     case'jump':this.vx+=inp.x*7*dt;this.vx=clamp(this.vx,-4.4,4.4);if(this.y<=0&&this.vy<=0&&this.t>.05){this.go('idle');SND.p('land');fx.smoke(this.x,.05,4,.28,'#d8c8d0',1.6)}break;
     case'dash':this.vx=this.dd*lerp(this.dd==this.face?10.5:9,2,sm(this.t/.24))*(this.slT>0?.75:1);if(this.t>.24)this.go('idle');if(R()<.6)fx.flame(this.x,.12,0,1,.22,{c:this.i.pal,vy:.6});break;
     case'atk':this.attack(dt);break;
     case'hurt':this.vx*=Math.exp(-dt*5.5);if(this.t>this.stun){this.go('idle');this.inv=.06}break;
     case'air':this.vx*=Math.exp(-dt*.7);if(this.y<=0&&this.vy<0)this.landHurt();break;
     case'down':this.vx*=Math.exp(-dt*7);if(this.t>(this.dead?99:.55)&&!this.dead){this.go('up');this.inv=.75}break;
     case'up':this.vx=0;if(this.t>.34)this.go('idle');break;
     case'ko':this.vx*=Math.exp(-dt*4);break}
    this.jh=inp&&inp.up;
    // gravity
    const div=this.st=='atk'&&this.m&&this.m.dive&&this.t<this.m.dive+.13;if((this.y>0||this.vy>0)&&!div){this.vy-=(this.st=='air'?19+Math.min(9,o.combo*.55):22)*dt;this.y+=this.vy*dt;if(this.y<0){this.y=0;if(this.st=='air')this.landHurt();else this.vy=0}}
    this.x+=this.vx*dt;const lim=BIN;if(Math.abs(this.x)>lim){this.x=Math.sign(this.x)*lim;if(this.hurt()&&Math.abs(this.vx)>2.4)BRK.wall(this);if(BRK.c){}else if(this.hurt()&&Math.abs(this.vx)>4.2){this.vx*=-.45;G.shake(.22);fx.smoke(this.x,1+this.y,8,.5);fx.ring(this.x,1+this.y,0,1.6,'#ffffff',.3);SND.p('hvy')}else this.vx=0}
  }
  landHurt(){this.y=0;if(this.bn){this.bn=0;this.vy=6.4;this.vx*=.7;G.shake(.3);fx.smoke(this.x,.1,10,.55);fx.debris(this.x,.1,8,map.fog[0]);fx.ring(this.x,.06,0,2.2,this.o.i.c2,.35,true);SND.p('hvy');return}this.vy=0;this.go('down');fx.smoke(this.x,.08,6,.4);SND.p('land');G.shake(.08);if(this.hp<=0)this.dead=1}
  // running effects: burn, slow, storms, delayed echo hits
  tick(dt){if(this.spT>0){this.spT-=dt;const id=this.id,o=this.o;if(id=='tang'&&this.hp>0)this.hp=Math.min(this.max,this.hp+this.max*.012*dt);if(id=='wujing'){for(const f of this.foes())if(f.id!='lian')f.slT=Math.max(f.slT,.15);if(R()<.35)fx.smoke(o.x+R(-1.2,1.2),R(1.4),1,.4,'#e8c888',2)}if(id=='bajie')this.armT=Math.max(this.armT,.05);if(id=='erlang'){this.dgt=(this.dgt||0)-dt;if(this.dgt<=0&&this.o){this.dgt=1.5;const f=Math.sign(this.o.x-this.x)||1;G.shoot(this,{k:'hound',x:this.x-f*.6,y:.6,vx:f*11,life:1,r:.55,hh:1.6,h:{dmg:30,st:.45,kx:.6,p:.8,echo:1}})}}if(this.spT<=0){G.shake(.02);if(id=='zhong'&&this.mkt&&!this.mkt.dead&&this.mkt.hp>0&&this.mkd>0){const o=this.mkt,d=Math.min(150,Math.round(this.mkd*.3));fx.ring(o.x,o.y+1.1,0,3,this.i.c1,.45);fx.flame(o.x,o.y+1,0,24,.6,{c:this.i.pal,vy:5});fx.crack(o.x,1.6,this.i.c1);SND.p('gong');this.strike(o,{dmg:d,st:.9,kx:1,ky:6,p:2.2,echo:1,unb:1,fix:1})}this.mkt=null;this.mkd=0}}
    const big=this.id=='niumo'&&this.spT>0?1.24:1;if(Math.abs(this.rig.sc-this.sc0*big)>.001)this.rig.sc=lerp(this.rig.sc,this.sc0*big,1-Math.exp(-dt*9));
    if(this.pst>0){this.pst-=dt;this.pt_=(this.pt_||0)+dt;if(this.pt_>.5){this.pt_=0;if(this.hp>this.psn*3+1&&!this.dead){const d=Math.round(this.psn*2.6);this.dmg(d,1);G.num(this,d,0,this.x,this.y+1.3)}}if(R()<.3)fx.em(fx.fire,{x:this.x+R(-.3,.3),y:this.y+R(.3,1.5),z:.1,vy:1.2,d:.5,s:.13,c:lin(R()<.5?'#6affa0':'#2a9a5a'),e:1});if(this.pst<=0)this.psn=0}
    this.slT=Math.max(0,this.slT-dt);this.armT=Math.max(0,this.armT-dt);if(this.burn>0){this.burn-=dt;this.bt=(this.bt||0)+dt;if(this.bt>.5){this.bt=0;if(this.hp>9&&!this.dead){this.dmg(8,1);G.num(this,8,0,this.x,this.y+1.3)}}if(R()<.35)fx.flame(this.x+R(-.25,.25),this.y+R(.3,1.5),.1,1,.22)}
    for(const q of this.q)q.t-=dt;const go=this.q.filter(q=>q.t<=0);if(go.length){this.q=this.q.filter(q=>q.t>0);go.forEach(q=>q.f())}}
  attack(dt){const M=this.m,t=this.t,o=this.o,f=this.face;
    let v=0,on=0;for(const w of M.v||[])if(t>=w[0]&&t<w[1]){v=w[2];on=1}
    if(M.home&&t<.14){v=this.hv;on=1}
    if(on){const d=(o.x-this.x)*f;if(d<.95&&d>-.5&&Math.abs(o.y-this.y)<1.4&&!(this.mn=='cs')&&!M.thru&&v>0)v=Math.min(v,.4);this.vx=v*f}else this.vx*=Math.exp(-dt*(this.y>0?2:13));
    if(M.jp&&t>=M.jp[0]&&!this.jd){this.jd=1;this.vy=M.jp[1]}
    if(M.dive&&t<M.dive+.13){const u=clamp(t/M.dive);this.vx=0;if(t<M.dive){const tx=clamp(o.x-f*(M.dx??(this.id=='lian'?.45:1.9)),-BIN,BIN);this.tx=lerp(this.tx,tx,.2);this.x=lerp(this.sx,this.tx,sm(u));this.y=lerp(this.sy,this.py,ez.o(u))}else{const w=clamp((t-M.dive)/.12);this.y=this.py*(1-w*w);this.vy=0;if(w>=1)this.y=0}}
    while(M.e&&this.ei<M.e.length&&t>=M.e[this.ei][0])this.ev(M.e[this.ei++][1]);
    if(M.sink)this.sinkY=t<M.sink[0]?0:t<M.sink[1]?-2.2*sm((t-M.sink[0])/.18):0;
    (M.h||[]).forEach((h,i)=>{if(t<h.t||t>h.t+h.d)return;for(const o of this.foes()){const key=i+'_'+o.uid;if(this.done[key]||h.air&&!o.air)continue;const X=h.lk?this.lx:this.x,d=h.lk?Math.abs(o.x-X):(o.x-X)*f,dy=o.y-(h.lk?0:this.y);if(d>(h.lk?-1:-(h.b??.45))&&d<h.r+(o.rig.sc-1)*.5&&dy<(h.hh||1.75)&&dy>-(h.hh||1.5)-.4){if(this.strike(o,h))this.done[key]=1}}});
    if(M.air&&this.y<=0&&t>.06){this.go('idle');SND.p('land');return}
    if(t>=M.dur){if(this.y>0){this.go('jump');this.t=.1}else this.go('idle')}}
  // returns true when the hit connected in any way
  strike(o,h){if(o.inv>0||o.dead||o.st=='down'||o.st=='up'||o.st=='ko'||o.hp<=0)return false;const dir=h.dir||(h.lk||h.b>1?Math.sign(o.x-this.x)||this.face:this.face);
    const hx=h.pj?o.x-dir*.25:lerp(this.x,o.x,.78),hy=o.y+1.15*o.rig.sc+R(-.12,.12);if(!h.echo)this.con=1;const U=(this.mn=='ult'||this.mn=='duo')&&h.unb;
    if(o.st=='atk'&&o.mn=='ct'&&!h.unb){const c=o.M.ct.ctr;if(o.t>=c[0]&&o.t<=c[1]){if(h.pj&&Math.abs(this.x-o.x)>3.4){fx.ring(o.x,1.1,.2,1.8,o.i.c2,.35);SND.p('ctr');o.pw=Math.min(100,o.pw+10);G.reflect(o,h.pj);return true}G.counter(o,this);return true}}
    const blk=o.blocking||o.st=='block';
    if(blk&&!h.brk){o.go('block');o.bs=h.p>1.2?.34:.2;o.vx=dir*(1.8+h.p*1.6);const c=Math.round(h.dmg*this.K*(U?.22:.08));o.dmg(c,1);o.pw=Math.min(100,o.pw+h.dmg*.05);this.pw=Math.min(100,this.pw+h.dmg*.035);fx.star(hx,hy,.8,'#bcd6ff');fx.sparks(hx,hy,8,'#ffffff','#9ec2ff',6,dir);SND.p('clang');G.stop(.05+h.p*.015);G.shake(.05+h.p*.05);return true}
    // armour: takes the hit without flinching
    const am=o.id=='niumo'&&o.spT>0&&h.p<.75||o.m&&o.st=='atk'&&o.m.arm&&o.t>=o.m.arm[0]&&o.t<=o.m.arm[1];if((am||o.armT>0)&&!U&&h.p<2.4&&!h.fix&&!(this.id=='lian'&&this.m&&(this.m.fire||this.spT>0))){const d=Math.round(h.dmg*this.K*(this.id=='heng'?.62:.75)*this.def(o));if(o.hp-d>0){o.dmg(d);G.hitFlash(o);fx.star(hx,hy,.7,'#ffd9a0');fx.sparks(hx,hy,7,'#ffd9a0','#ffffff',6,dir);SND.p('hit');G.stop(.04);G.num(o,d,0,hx,hy);this.pw=Math.min(100,this.pw+h.dmg*.07);return true}}
    const cont=o.hurt();o.tk=cont?(o.tk||0)+1:1;this.combo=cont||(G.tw||G.tm)&&this.combo&&!h.echo?this.combo+1:1;if(!cont&&!((G.tw||G.tm)&&this.combo>1)){this.cdm=0;if(!/^s/.test(this.mn))this.chain=[]}
    let s=Math.max(.34,1-Math.max(0,(G.tm?Math.max(this.combo,o.tk):this.combo)-3)*.055);const tri=h.slam&&this.chain.join()=='s1,s2,s3';if(tri)s=Math.max(s,.8)*1.35;let d=Math.max(1,Math.round(h.dmg*s*this.K*(this.lvd||1)*this.def(o)*(this.id=='niumo'&&this.spT>0?1.12:1)));if(h.fix)d=h.dmg;this.cdm+=d;o.dmg(d);
    this.pw=Math.min(100,this.pw+h.dmg*.115);o.pw=Math.min(100,o.pw+h.dmg*.07);
    o.face=-dir;const up=h.ky||(o.air?Math.max(2.6,4.6-this.combo*.09):0);
    if(up||o.hp<=0){o.go('air');o.vy=o.hp<=0&&!h.ky?6:up;o.vx=dir*(h.kx??1)*(o.hp<=0?1.6:1);o.bn=h.ky<-5?1:0;if(o.y<=0&&o.vy<0){o.vy=5;o.bn=0}if(o.vy>0)o.y=Math.max(o.y,.03)}else{o.go('hurt');o.stun=h.st;o.vx=dir*(h.kx??1)*1.5;o.hp_=h.crum?'crum':(this.combo%2?'hit1':'hit2')}
    if((G.tm&&o.tk>=16||o.grd&&o.tk>=13||!G.tm&&!G.tw&&o.tk>=18)&&!U){o.go('air');o.vy=6.5;o.vx=dir*5;o.y=Math.max(o.y,.03);o.inv=1.1}o.buf=[];o.m=null;o.vis=1;o.sinkY=0;G.hitFlash(o);const p=h.p;fx.el=FXI.EL[this.id]||0;fx.hit(hx,hy,p,this.i.c1,this.i.c2,dir);if(this.m&&this.m.fire)fx.flame(hx,hy,.1,5+p*5,.34,{vx:dir*3,w:.3,h:.4,c:this.i.pal});if(this.m&&this.m.ice||this.id=='aobing'&&p>1){fx.debris(hx,hy,5+p*3,'#bfeaff',5,.12);SND.p('ice')}if(p>1)fx.smoke(hx,hy,4,.4);if(p>.9&&this.sk_&&this.sk_.fx)G.prize(this.sk_.fx,hx,hy,p);SND.p(p>1?'hvy':'hit');if(!U||p>2)G.stop((G.tw&&!o.D.boss||G.tm?.6:1)*(.045+p*.034));G.shake(.06+p*.12);if(p>1.5)G.punch=.12+p*.05;
    G.num(o,d,p,hx,hy);if(!o.foe&&R()<.3+p*.2)SND.voice(o.i.v+(R()<.5?'h1':'h2'),o.id);
    if(this.gdT>0&&!h.echo&&this.god==1)o.burn=2.6;if(this.god==2)YG.onHit(this,o,h);if(this.spT>0&&!h.echo){if(this.id=='lian'&&!this.god)o.burn=2.6;if(this.id=='heng'&&!this.god&&!U&&o.hp>0)this.q.push({t:.17,f:()=>{if(o.hp>0&&Math.abs(o.x-this.x)<4){fx.ring(o.x,o.y+1.1,.1,1.1,this.i.c2,.2);this.strike(o,{dmg:h.dmg*.24,st:.3,kx:.5,p:.3,echo:1,ky:o.air?2.6:0})}}});if(this.id=='aobing'&&o.id!='heng'){o.slT=1.6;o.chl++;if(o.chl>=6&&!U&&!o.air&&o.hp>0){o.chl=0;o.fro=.7;fx.ring(o.x,1,.1,1.6,'#bfeaff',.4);SND.p('ice')}}}
    if(h.brn)o.burn=Math.max(o.burn,1.6);if(h.psn){o.psn=Math.min(6,o.psn+h.psn);o.pst=3}if(this.spT>0&&!h.echo){if(this.id=='baishe'){o.psn=Math.min(6,o.psn+1);o.pst=4}if(this.id=='change'&&!U&&o.hp>0){o.lgt++;if(o.lgt>=3&&!o.air){o.lgt=0;o.go('air');o.vy=5.4;o.vx*=.3;o.y=.03;fx.ring(o.x,.06,0,2,this.i.c1,.35,true)}}if(this.id=='zhong'){this.mkt=o;this.mkd+=d}}
    this.edgeOf(o,h);if(tri)G.tri(this);G.comboUp(this);if(o.hp<=0)G.ko(this,o);return true}
  // elemental quirks that make some match-ups lean one way
  edgeOf(o,h){if(this.id=='heng'&&o.id=='tang')o.spT=Math.max(0,o.spT-1);if(this.id=='aobing'&&o.id=='lian'){o.spT=Math.max(0,o.spT-.7);this.burn=0}if(this.id=='wujing'&&o.id=='aobing'&&o.slT<1)o.slT=1;if(this.id=='wujing'&&o.id=='bajie'&&o.st=='hurt'){o.stun*=.7;if(h.pj)o.vx=0}if(this.id=='lian'&&o.id=='aobing')o.burn=Math.min(o.burn,1.2)}
  def(o){return(this.id=='heng'&&o.id=='tang'?1.1:this.id=='lian'&&o.id=='bajie'?.9:1)*(o.spT>0?({tang:.78,bajie:.85})[o.id]||1:1)}
  dmg(d,chip){if(G.train&&this.hp-d<=60){this.hp=this.max;this.hpv=this.max;return}this.hp=Math.max(chip?1:0,this.hp-d);this.ht=.5}
  ev(e){const f=this.face,t=this.rig.tipW,x=this.x,P=this.i.pal,v=this.i.v;switch(e){
    case'vs1':fx.aura(x,this.y,this.i.c1,this.i.c2);SND.voice(v+'s1',this.id);break;case'vs2':fx.aura(x,this.y,this.i.c1,this.i.c2);SND.voice(v+'s2',this.id);break;case'vs3':fx.aura(x,this.y,this.i.c1,this.i.c2);SND.voice(v+'s3',this.id);break;
    case'fire':SND.p('fire');break;
    case'jet':fx.flame(x+f*1.5,this.y+1.05,.1,12,.42,{vx:f*7,vy:.6,w:.5});fx.ring(x+f*1.9,this.y+1.1,0,.8,'#ffb040',.2);SND.p('sw');break;
    case'jetb':fx.flame(x+f*1.7,this.y+1.05,.1,26,.6,{vx:f*9,vy:1,w:.7,h:.3});fx.ring(x+f*2.1,this.y+1.1,0,1.8,'#ff7a20',.32);SND.p('fire');break;
    case'kickfire':fx.flame(x+f*.9,this.y+1.2,.1,14,.4,{vx:f*3,vy:1,w:.4,h:.3});SND.p('fire');break;
    case'wheelfx':fx.ring(x+f*.4,this.y+1.0,0,1.7,'#ff8a24',.35);fx.flame(x+f*.6,this.y+.5,0,14,.5,{w:.6,vy:4});break;
    case'pillar':for(let i=0;i<4;i++)fx.flame(x+f*.8,this.y+.3+i*.6,0,9,.6,{w:.4,vy:7});fx.ring(x+f*.8,.06,0,2.4,'#ff8a24',.4,true);G.shake(.2);SND.p('boom');break;
    case'lotus':fx.lotus(x+f*.5,2.5);fx.flame(x+f*.5,.3,0,38,.75,{w:1.5,vy:5.5,h:.3});fx.ring(x+f*.5,.06,0,4.6,'#ff7a20',.5,true);fx.ring(x+f*.5,.08,0,3,'#ffe08a',.4,true);fx.debris(x+f*.5,.1,14,map.fog[0]);fx.smoke(x+f*.5,.1,12,.8);fx.glow(x+f*.5,.9,.4,8,'#ff6a1a',.45);fx.lt(x,1,'#ff7a20',8);G.shake(.5);SND.p('boom');break;
    case'thump':fx.ring(t.x,.06,0,1.6,this.i.c2,.3,true);fx.smoke(t.x,.06,5,.35);fx.debris(t.x,.06,5,map.fog[0],4,.14);G.shake(.12);SND.p('land');break;
    case'pole':fx.ring(x+f*2.4,this.y+1.1,0,.7,'#ffe08a',.18);SND.p('sw');break;
    case'poleb':for(let i=0;i<9;i++)fx.sparks(x+f*(1+i*.4),this.y+1.1,2,'#ffd047','#fffbe0',3,f);fx.ring(x+f*3.9,this.y+1.15,0,1.5,'#ffd047',.3);fx.smoke(x-f*.3,.08,6,.4);SND.p('hvy');break;
    case'wind':fx.ring(x,this.y+1.2,0,2.1,'#ffe08a',.24,true);fx.smoke(x,.1,3,.35,'#f6e8c8',3);SND.p('sw');break;
    case'tornado':for(let i=0;i<5;i++)fx.ring(x+f*.5,.2+i*.6,0,1.1+i*.35,i%2?'#ffd047':'#fff6c8',.4+i*.04,true);for(let i=0;i<14;i++)fx.flame(x+f*.6,.3+i*.2,0,1,.35,{c:P,vy:6,w:.7});G.shake(.2);SND.p('boom');break;
    case'grow':SND.p('rise');fx.glow(this.rig.tipW.x,this.rig.tipW.y,0,4,'#ffd047',.3);break;
    case'quake':for(let i=0;i<5;i++){fx.smoke(x+f*(.9+i*.6),.08,4,.6);fx.debris(x+f*(.9+i*.6),.08,5,map.fog[0],7)}fx.ring(x+f*2,.06,0,4.4,'#ffd047',.5,true);fx.ring(x+f*2,.08,0,2.8,'#fff6c8',.4,true);fx.glow(x+f*2,.8,.4,7,'#ffc030',.4);G.shake(.55);SND.p('boom');break;
    case'cut':fx.ring(x+f*.8,1.1,0,2.4,'#ff3a2a',.35);fx.flame(x+f*1.0,1.1,0,22,.5,{vx:f*8,w:1.1});break;
    case'ctr':SND.p('ui');fx.ring(x,1.15,.2,1.3,this.i.c2,.4);fx.glow(x+f*.3,1.2,.4,2.6,this.i.c2,.4,.7);break;
    default:FXE[e]&&FXE[e].call(this,x,f)}}
  // choose the target pose for this frame
  animate(dt,rt){const P=this.M.P,T=this.tgt,b=this.rig.base;let rate=20;const s=this.st,t=this.t;
    if(s=='atk'){const k=this.m.k;let a=this.from,ta=0,i=0;while(i<k.length&&t>k[i][0]){a=k[i][1];ta=k[i][0];i++}if(i>=k.length)mixP(T,k[k.length-1][1],k[k.length-1][1],0);else mixP(T,a,k[i][1],(ez[k[i][2]]||ez.l)(clamp((t-ta)/(k[i][0]-ta))));rate=60}
    else{const c=(p)=>Object.assign(T,p);
      if(this.fro>0){return}if(s=='idle'){c(b);if(G.over==this)c(this.wp||P.win);const w=Math.sin(rt*2.6+this.side);T.hy+=w*.013;T.ln+=w*.018;T.ay+=w*.012;T.by+=w*.012;T.wa+=w*.02;if(this.intro)rate=9}
      else if(s=='walk'){c(b);const p=this.ph;T.fax=-.02+Math.cos(p)*.36;T.fay=Math.max(0,Math.sin(p))*.15;T.fbx=-.02-Math.cos(p)*.36;T.fby=Math.max(0,-Math.sin(p))*.15;T.hy=.85+Math.abs(Math.sin(p))*.03;T.ln=this.vx*this.face>0?.26:.02;rate=26}
      else if(s=='block'){c(P.block);rate=36;if(t<.12)T.hx=-.06}
      else if(s=='jump'){c(this.vy>0?P.jump:P.fall);rate=16}
      else if(s=='dash'){c(this.dd==this.face?P.dash:P.bdash);rate=26}
      else if(s=='hurt'){c(P[this.hp_||'hit1']);rate=t<.12?48:14;if(t>this.stun*.7){mixP(T,P[this.hp_],b,.5)}}
      else if(s=='air'){c(this.vy>1?P.air:P.air2);rate=15}else if(s=='down'){c(P.down);rate=20}else if(s=='up'){c(P.up);rate=15}else if(s=='ko')c(P.down)
      // unwind spins without a full extra turn
      if(Math.abs(this.pose.sp)>PI)this.pose.sp%=TAU;if(Math.abs(this.pose.sp)>PI)this.pose.sp-=Math.sign(this.pose.sp)*TAU;if(Math.abs(this.pose.fl)>PI)this.pose.fl%=TAU;if(Math.abs(this.pose.fl)>PI)this.pose.fl-=Math.sign(this.pose.fl)*TAU;if(Math.abs(this.pose.wa-T.wa)>PI)this.pose.wa+=Math.round((T.wa-this.pose.wa)/TAU)*TAU}
    if((this.lb||this.xx)&&this.form)rate=LB.hover(this,T,s,rt,rate,dt);else this.fh=0;
    const k=1-Math.exp(-dt*rate);if(dt>0)mixP(this.pose,this.pose,T,k)}
  draw(dt,rt){if(GFX.q==0||(GFX.lo|0)>2||TOON.lp){if(!this.bl){this.bl=new THREE.Mesh(Fighter.bg||(Fighter.bg=(()=>{const P=[];for(const r of[.5,.33])for(let i=0;i<9;i++){const a=i/9*TAU,b=(i+1)/9*TAU;P.push(0,0,0,Math.cos(b)*r,0,Math.sin(b)*r,Math.cos(a)*r,0,Math.sin(a)*r)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));return g})()),new THREE.MeshBasicMaterial({color:0x14040c,transparent:true,opacity:.26,depthWrite:false,side:THREE.DoubleSide}));this.bl.userData.ng=1;this.bl.renderOrder=1;sc.add(this.bl)}const k=1/(1+this.y*.5);this.bl.position.set(this.x,.03,this.z||0);{const w=this.rig.sc*(this.rig.so?1+(this.rig.so.rt-.13)*2.2:1);this.bl.scale.set(1.55*k*w,1,.78*k*w)};this.bl.visible=this.rig.root.visible}else if(this.bl)this.bl.visible=false;if(GFX.q>1){GFX.ghosts(this,dt);const fast=this.st=='dash'||this.st=='atk'&&/^(s[123]|cs|l4|hv|ja)$/.test(this.mn)&&this.t<this.m.dur*.72;if(fast&&G.hs<=0&&!this.foe){this.gt=(this.gt||0)-dt;if(this.gt<=0){this.gt=.05;GFX.ghost(this)}}}const r=this.rig,M=this.m,a=this.st=='atk';this.animate(G.hs>0?0:dt,rt);const jx=G.hs>0&&this.hurt()?Math.sin(rt*150)*.035:0;
    r.wheels=lerp(r.wheels,(a&&M.wh&&this.t>M.wh[0]&&this.t<M.wh[1])||this.st=='dash'?1:0,1-Math.exp(-dt*18));if(r.mid){const b=a&&M.big&&this.t>M.big[0]&&this.t<M.big[1]?3.6:1;r.thick=lerp(r.thick,b,1-Math.exp(-dt*16));r.off=r.len*(1+this.pose.wl)*.75-.75}
    let sk=0;if(a&&M.sink){const u=this.t;sk=u<M.sink[0]||u>M.sink[1]?0:-2.2*sm((u-M.sink[0])/.18)}const al=G.hs>0||NET.guest?0:clamp(acc,0,1/60);r.apply(this.pose,this.x+jx+this.vx*al*(this.fz>0||this.fro>0?0:1),this.y+sk+(this.fh||0)+(this.y>0?this.vy*al:0),this.face,dt,{air:this.y>.3,wx:map.wx-this.vx*2.2,z:this.z||0});const hd=a&&M.hide&&this.t>M.hide[0]&&this.t<M.hide[1];r.w.visible=!hd;if(this.fro>0)r.mat.emissive.set(0x2a6a9a);else if(this.slT>.3&&this.slT<9)r.mat.emissive.set(0x10304a);
    const on=a&&M.tr&&this.t>=M.tr[0]&&this.t<=M.tr[1]&&G.hs<=0;this.trail.push(r.tipW,r.midW,G.hs>0?0:dt,on);
    if(a&&!this.god&&(M.fire||this.id=='lian'&&this.spT>0)&&G.hs<=0&&this.t<M.dur*.75)fx.flame(r.tipW.x,r.tipW.y,r.tipW.z,2,.26,{c:this.i.pal});if(a&&M.ice&&G.hs<=0&&R()<.6)fx.em(fx.spark,{x:r.tipW.x,y:r.tipW.y,z:r.tipW.z,vy:-.5,vx:R(-1,1),d:.4,s:.09,c:lin(this.i.c2)});if(this.spT>0&&G.hs<=0&&R()<.4)fx.flame(this.x+R(-.35,.35),this.y+R(1.6),R(-.2,.2),1,.22,{c:this.i.pal,vy:1.5});if(this.sk_&&this.sk_.fx&&G.hs<=0&&R()<.22)G.prizeAmb(this);if(r.wheels>.4&&G.hs<=0){const q=r.root;fx.flame(this.x-this.face*.1,this.y+.15,.1,1,.24)}
    if(a&&M.gold&&G.hs<=0&&this.t<M.dur*.7&&R()<.7)fx.flame(r.tipW.x,r.tipW.y,r.tipW.z,1,.2,{c:this.i.pal,vy:.4});
    if(this.pw>=100&&!this.god&&R()<.25&&this.st!='down')fx.flame(this.x+R(-.3,.3),this.y+R(1.4),R(-.2,.2),1,.2,{c:this.i.pal,vy:2});
    if(this.spirit)this.spirit.update(dt,this.spx??this.x-this.face*1.3,-2.3,this.face,this.sk,this.sa,{ox:this.o?this.o.x:0,t:G.cine?G.cine.t:3.4,u:this.D.ult&&{iv:this.D.ult.iv,t0:1.3}})}
  kill(){if(this.bl)sc.remove(this.bl);if(this.gh)for(const q of this.gh){sc.remove(q.g);q.m.dispose()}this.rig.kill();this.trail.kill();this.spirit&&this.spirit.kill()}
}

