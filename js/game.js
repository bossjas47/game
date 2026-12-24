// Fighters, bot, camera, match flow and interface.
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const INFO={lian:{n:'เหลียน',t:'ทายาทบัวเพลิง',c1:'#ff5a1e',c2:'#ffd27a',pal:Fx.FC,v:'l_',ult:'อวตารบัวเพลิงสามพักตร์',d:'หอกยาว คุมระยะ รุกไว'},heng:{n:'อู๋เหิง',t:'ทายาทวานร',c1:'#ffb51e',c2:'#fff2b0',pal:Fx.GC,v:'h_',ult:'ราชันวานรทลายฟ้า',d:'กระบองยืดได้ ตีหนัก ป่วนเก่ง'}};
const BIN=7.6,HP=1000;
const cfg={me:'lian',map:0,lv:1,mode:'vs'};try{Object.assign(cfg,JSON.parse(localStorage.bualf||'{}'))}catch(e){}
const save=()=>{try{localStorage.bualf=JSON.stringify(cfg)}catch(e){}};

// renderer & scene
const cv=$('#gl'),re=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});re.outputEncoding=THREE.sRGBEncoding;re.shadowMap.enabled=true;re.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.1,320);
const HL=new THREE.HemisphereLight(),KL=new THREE.DirectionalLight(),RL=new THREE.DirectionalLight();sc.add(HL,KL,KL.target,RL);KL.castShadow=true;KL.shadow.mapSize.set(1024,1024);Object.assign(KL.shadow.camera,{left:-6,right:6,top:5,bottom:-3,near:1,far:24});KL.shadow.bias=-.0025;
const dimP=new THREE.Mesh(new THREE.PlaneGeometry(260,120),new THREE.MeshBasicMaterial({color:0x05010a,transparent:true,opacity:0,depthWrite:false,fog:false}));dimP.position.set(0,10,-4.6);dimP.renderOrder=3;sc.add(dimP);
const fx=new Fx(sc);let map=null,W=1,H=1,port=false,rot=false,pr=Math.min(devicePixelRatio||1,2);
function setMap(i){if(map&&map.i==i)return;if(map){sc.remove(map.g);map.g.traverse(o=>{o.geometry&&o.geometry.dispose()})}map=MAPS[i].make();map.i=i;sc.add(map.g);sc.fog=new THREE.Fog(lin(map.fog[0]),map.fog[1],map.fog[2]);HL.color=lin(map.hemi[0]);HL.groundColor=lin(map.hemi[1]);HL.intensity=map.hemi[2];KL.color=lin(map.key[0]);KL.intensity=map.key[1];RL.color=lin(map.rim[0]);RL.intensity=map.rim[1];RL.position.set(...map.rim[2])}

class Fighter{
  constructor(id,side,alt){this.id=id;this.i=INFO[id];this.side=side;this.rig=new Rig(sc,id);if(alt){this.rig.mat.color=lin('#a9b8ff');this.rig.ropes.forEach(q=>{q.m.material=q.m.material.clone();q.m.material.color=lin('#8fa6ff')})}this.M=mvs(this.rig.base,id);this.trail=new Trail(sc,this.i.c1,this.i.c2);this.pose={...this.rig.base};this.tgt={...this.rig.base};this.spirit=new Spirit(sc,id);this.sk=0;this.pw=0;this.wins=0;this.reset()}
  reset(){this.x=this.side*2.1;this.y=0;this.nx=this.x;this.ny=this.ex=this.ey=0;this.vx=0;this.vy=0;this.face=-this.side;this.hp=HP;this.hpv=HP;this.st='idle';this.t=0;this.m=null;this.cd={s1:0,s2:0,s3:0,ct:0};this.inv=0;this.buf=[];this.ph=0;this.combo=0;this.cdm=0;this.chain=[];this.ctT=0;this.bo=0;this.an=this.an||0;this.stun=0;this.fz=0;this.sk=0;Object.assign(this.pose,this.rig.base);this.rig.reset();this.rig.em=null;this.key=null;this.jh=0;this.tri=0}
  get air(){return this.y>.02||this.vy>0}
  get free(){return this.st=='idle'||this.st=='walk'||this.st=='jump'||this.st=='block'||(this.st=='dash'&&this.t>.08)}
  press(b){if(this.buf.length&&this.buf[this.buf.length-1].b==b)return;this.buf.push({b,t:/^s|u/.test(b)?.5:.28})}
  go(st){this.st=st;this.t=0;this.m=null}
  start(n){const M=this.M[n];this.st='atk';this.mn=n;this.m=M;this.t=0;this.hi=0;this.ei=0;this.done={};this.con=0;this.an++;this.poseFrom(n);if(M.cd)this.cd[n]=G.train?Math.min(1.2,M.cd):M.cd;if(M.inv)this.inv=Math.max(this.inv,M.inv);SND.p(M.s||'sw');const o=this.o;if(!this.air||n!='ja')this.face=o.x>=this.x?1:-1;this.jd=0;
    if(M.home){const d=Math.abs(o.x-this.x);this.hv=clamp((d-1.05)/.12,0,13)}
    if(M.dive){this.tx=clamp(o.x-this.face*(this.id=='lian'?.45:1.9),-BIN,BIN);this.sx=this.x;this.sy=this.y;this.py=Math.max(1.9,o.air?o.y+1.1:1.9)}
    if(M.n&&n!='cs')G.call(this,M.n);if(/^l[1-4]|hv|ja/.test(n)&&R()<.33)SND.voice(this.i.v+'a'+(1+Math.floor(R(n=='hv'||n=='l4'?1:2))+(n=='hv'||n=='l4'?2:0)),this.id)}
  poseFrom(n){this.from={...this.pose};this.from.sp%=TAU;this.from.fl=Math.abs(this.from.fl)>PI?0:this.from.fl;this.pose.sp=this.from.sp;this.pose.fl=this.from.fl;if(n=='l3'&&this.id=='heng')this.from.wa=2.4}
  tryAct(){const c=this.st=='atk',M=this.m;if(!this.buf.length||G.lock)return;const b=this.buf[0].b;let n=null;const past=c&&this.t>=(M.cn||9)&&this.mn!='ult'&&this.mn!='ct';const lt=c&&/^l[1-4]$/.test(this.mn);
    const okS=this.free||(past&&(this.con||lt&&this.t>M.dur*.7));
    if(b=='a'){if(this.free&&this.air)n='ja';else if(this.free)n='l1';else if(past&&lt&&this.mn!='l4')n='l'+(+this.mn[1]+1);else if(past&&this.mn=='s1'&&this.con)n='l1'}
    else if(b=='h'){if(this.free&&!this.air)n='hv';else if(this.free)n='ja';else if(past&&lt)n='hv'}
    else if(b=='s1'||b=='s2'){if(okS&&!this.cd[b]&&!(c&&this.mn==b)&&(!this.air||c))n=b}
    else if(b=='s3'){if(okS&&!this.cd.s3&&this.mn!='s3')n=b;else if(okS&&!this.cd.s3&&!c)n=b}
    else if(b=='ct'){if((this.free&&!this.air||past&&lt)&&!this.cd.ct)n='ct'}
    else if(b=='u'){if(this.pw>=100&&!this.air&&(this.free||past&&this.con))n='ult'}
    if(n=='s3'&&c==0)this.mn='';if(n){this.buf.shift();if(c&&/^s[123]$/.test(n)&&this.o.hurt())this.chain.push(n);else if(/^s[123]$/.test(n))this.chain=[n];this.start(n);if(n=='ult')G.ult(this)}}
  hurt(){return this.st=='hurt'||this.st=='air'}
  update(dt,inp){const o=this.o,M=this.m;this.buf=this.buf.filter(b=>(b.t-=dt)>0);for(const k in this.cd)this.cd[k]=Math.max(0,this.cd[k]-dt);this.inv=Math.max(0,this.inv-dt);this.ctT=Math.max(0,this.ctT-dt);if(!o.hurt()&&this.combo){this.cT=(this.cT||0)+dt;if(this.cT>.1){G.comboEnd(this);this.combo=0;this.cdm=0;this.chain=[]}}else this.cT=0;
    if(this.fz>0){this.fz-=dt;return}this.t+=dt;const away=inp&&inp.x*(o.x-this.x)<-.25,tow=inp&&inp.x*(o.x-this.x)>.25;const threat=o.st=='atk'&&o.m.h&&o.m.h.length&&Math.abs(o.x-this.x)<4.6&&o.t<(o.m.h[o.m.h.length-1].t+.12);
    this.blocking=!G.lock&&away&&!this.air&&(this.st=='idle'||this.st=='walk'||this.st=='block');
    if(this.free&&!this.air&&this.st!='dash'){if(this.st!='jump')this.face=o.x>=this.x?1:-1}
    this.tryAct();
    switch(this.st){
     case'idle':case'walk':case'block':{if(this.st=='block'&&this.t<this.bs){this.vx*=Math.exp(-dt*8);break}
       if(this.blocking&&threat){if(this.st!='block'){this.go('block');this.bs=.1}this.vx=0;break}
       const x=G.lock?0:inp.x;if(!G.lock&&inp.up&&!this.jh){this.go('jump');this.vy=7.9;this.vx=x*3.6;SND.p('dash');fx.smoke(this.x,.05,4,.3,'#d8c8d0',1.6);break}
       if(Math.abs(x)>.25){if(this.st!='walk')this.go('walk');const s=x*this.face>0?3.3:-2.5;this.vx=lerp(this.vx,s*this.face*Math.min(1,Math.abs(x)*1.2),1-Math.exp(-dt*16));this.ph+=dt*(x*this.face>0?9.5:-8)}else{if(this.st!='idle')this.go('idle');this.vx*=Math.exp(-dt*16)}break}
     case'jump':this.vx+=inp.x*7*dt;this.vx=clamp(this.vx,-4.4,4.4);if(this.y<=0&&this.vy<=0&&this.t>.05){this.go('idle');SND.p('land');fx.smoke(this.x,.05,4,.28,'#d8c8d0',1.6)}break;
     case'dash':this.vx=this.dd*lerp(this.dd==this.face?10.5:9,2,sm(this.t/.24));if(this.t>.24)this.go('idle');if(R()<.6)fx.flame(this.x,.12,0,1,.22,{c:this.i.pal,vy:.6});break;
     case'atk':this.attack(dt);break;
     case'hurt':this.vx*=Math.exp(-dt*5.5);if(this.t>this.stun){this.go('idle');this.inv=.06}break;
     case'air':this.vx*=Math.exp(-dt*.7);if(this.y<=0&&this.vy<0)this.landHurt();break;
     case'down':this.vx*=Math.exp(-dt*7);if(this.t>(this.dead?99:.55)&&!this.dead){this.go('up');this.inv=.75}break;
     case'up':this.vx=0;if(this.t>.34)this.go('idle');break;
     case'ko':this.vx*=Math.exp(-dt*4);break}
    this.jh=inp&&inp.up;
    // gravity
    const div=this.st=='atk'&&this.m&&this.m.dive&&this.t<this.m.dive+.13;if((this.y>0||this.vy>0)&&!div){this.vy-=(this.st=='air'?19+Math.min(9,o.combo*.55):22)*dt;this.y+=this.vy*dt;if(this.y<0){this.y=0;if(this.st=='air')this.landHurt();else this.vy=0}}
    this.x+=this.vx*dt;const lim=BIN;if(Math.abs(this.x)>lim){this.x=Math.sign(this.x)*lim;if(this.hurt()&&Math.abs(this.vx)>4.2){this.vx*=-.45;G.shake(.22);fx.smoke(this.x,1+this.y,8,.5);fx.ring(this.x,1+this.y,0,1.6,'#ffffff',.3);SND.p('hvy')}else this.vx=0}
  }
  landHurt(){this.y=0;if(this.bn){this.bn=0;this.vy=6.4;this.vx*=.7;G.shake(.3);fx.smoke(this.x,.1,10,.55);fx.debris(this.x,.1,8,map.fog[0]);fx.ring(this.x,.06,0,2.2,this.o.i.c2,.35,true);SND.p('hvy');return}this.vy=0;this.go('down');fx.smoke(this.x,.08,6,.4);SND.p('land');G.shake(.08);if(this.hp<=0)this.dead=1}
  attack(dt){const M=this.m,t=this.t,o=this.o,f=this.face;
    let v=0,on=0;for(const w of M.v||[])if(t>=w[0]&&t<w[1]){v=w[2];on=1}
    if(M.home&&t<.14){v=this.hv;on=1}
    if(on){const d=(o.x-this.x)*f;if(d<.95&&Math.abs(o.y-this.y)<1.4&&!(this.mn=='cs'))v=Math.min(v,.4);this.vx=v*f}else this.vx*=Math.exp(-dt*(this.y>0?2:13));
    if(M.jp&&t>=M.jp[0]&&!this.jd){this.jd=1;this.vy=M.jp[1]}
    if(M.dive&&t<M.dive+.13){const u=clamp(t/M.dive);this.vx=0;if(t<M.dive){const tx=clamp(o.x-f*(this.id=='lian'?.45:1.9),-BIN,BIN);this.tx=lerp(this.tx,tx,.2);this.x=lerp(this.sx,this.tx,sm(u));this.y=lerp(this.sy,this.py,ez.o(u))}else{const w=clamp((t-M.dive)/.12);this.y=this.py*(1-w*w);this.vy=0;if(w>=1)this.y=0}}
    while(M.e&&this.ei<M.e.length&&t>=M.e[this.ei][0])this.ev(M.e[this.ei++][1]);
    (M.h||[]).forEach((h,i)=>{if(this.done[i]||t<h.t||t>h.t+h.d)return;if(h.air&&!o.air)return;const d=(o.x-this.x)*f,dy=o.y-this.y;if(d>-(h.b??.45)&&d<h.r&&dy<(h.hh||1.75)&&dy>-(h.hh||1.5)-.4){if(this.strike(o,h))this.done[i]=1}});
    if(M.air&&this.y<=0&&t>.06){this.go('idle');SND.p('land');return}
    if(t>=M.dur){if(this.y>0){this.go('jump');this.t=.1}else this.go('idle')}}
  // returns true when the hit connected in any way
  strike(o,h){if(o.inv>0||o.dead&&o.st=='down'||o.st=='down'||o.st=='up'||o.st=='ko')return false;
    const hx=lerp(this.x,o.x,.78),hy=o.y+1.15+R(-.12,.12);this.con=1;
    if(o.st=='atk'&&o.mn=='ct'&&!h.unb){const c=o.M.ct.ctr;if(o.t>=c[0]&&o.t<=c[1]){G.counter(o,this);return true}}
    const blk=o.blocking||o.st=='block';
    if(blk&&!h.brk){o.go('block');o.bs=h.p>1.2?.34:.2;o.vx=this.face*(1.8+h.p*1.6);const c=Math.round(h.dmg*(this.mn=='ult'?.22:.08));o.dmg(c,1);o.pw=Math.min(100,o.pw+h.dmg*.05);this.pw=Math.min(100,this.pw+h.dmg*.035);fx.star(hx,hy,.8,'#bcd6ff');fx.sparks(hx,hy,8,'#ffffff','#9ec2ff',6,this.face);SND.p('clang');G.stop(.05+h.p*.015);G.shake(.05+h.p*.05);return true}
    const cont=o.hurt();this.combo=cont?this.combo+1:1;if(!cont){this.cdm=0;if(!/^s/.test(this.mn))this.chain=[]}
    let s=Math.max(.34,1-Math.max(0,this.combo-3)*.055);const tri=h.slam&&this.chain.join()=='s1,s2,s3';if(tri)s=Math.max(s,.8)*1.35;let d=Math.round(h.dmg*s*(this.lvd||1));this.cdm+=d;o.dmg(d);
    this.pw=Math.min(100,this.pw+h.dmg*.115);o.pw=Math.min(100,o.pw+h.dmg*.07);
    const dir=this.face;o.face=-dir;const up=h.ky||(o.air?Math.max(2.6,4.6-this.combo*.09):0);
    if(up||o.hp<=0){o.go('air');o.vy=o.hp<=0&&!h.ky?6:up;o.vx=dir*(h.kx||1)*(o.hp<=0?1.6:1);o.bn=h.ky<-5?1:0;if(o.y<=0&&o.vy<0){o.vy=5;o.bn=0}if(o.vy>0)o.y=Math.max(o.y,.03)}else{o.go('hurt');o.stun=h.st;o.vx=dir*h.kx*1.5;o.hp_=h.crum?'crum':(this.combo%2?'hit1':'hit2')}
    o.buf=[];o.m=null;G.hitFlash(o);const p=h.p;fx.hit(hx,hy,p,this.i.c1,this.i.c2,dir);if(this.m&&this.m.fire)fx.flame(hx,hy,.1,5+p*5,.34,{vx:dir*3,w:.3,h:.4});if(p>1)fx.smoke(hx,hy,4,.4);SND.p(p>1?'hvy':'hit');if(this.mn!='ult'||p>2)G.stop(.045+p*.034);G.shake(.06+p*.12);if(p>1.5)G.punch=.12+p*.05;
    G.num(o,d,p,hx,hy);if(R()<.3+p*.2)SND.voice(o.i.v+(R()<.5?'h1':'h2'),o.id);if(tri)G.tri(this);G.comboUp(this);if(o.hp<=0)G.ko(this,o);return true}
  dmg(d,chip){if(G.train&&this.hp-d<=60){this.hp=HP;this.hpv=HP;return}this.hp=Math.max(chip?1:0,this.hp-d);this.ht=.5}
  ev(e){const f=this.face,t=this.rig.tipW,x=this.x,P=this.i.pal,v=this.i.v;switch(e){
    case'vs1':SND.voice(v+'s1',this.id);break;case'vs2':SND.voice(v+'s2',this.id);break;case'vs3':SND.voice(v+'s3',this.id);break;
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
    case'ctr':SND.p('ui');fx.ring(x,1.15,.2,1.3,this.i.c2,.4);fx.glow(x+f*.3,1.2,.4,2.6,this.i.c2,.4,.7);break}}
  // choose the target pose for this frame
  animate(dt,rt){const P=this.M.P,T=this.tgt,b=this.rig.base;let rate=20;const s=this.st,t=this.t;
    if(s=='atk'){const k=this.m.k;let a=this.from,ta=0,i=0;while(i<k.length&&t>k[i][0]){a=k[i][1];ta=k[i][0];i++}if(i>=k.length)mixP(T,k[k.length-1][1],k[k.length-1][1],0);else mixP(T,a,k[i][1],(ez[k[i][2]]||ez.l)(clamp((t-ta)/(k[i][0]-ta))));rate=60}
    else{const c=(p)=>Object.assign(T,p);
      if(s=='idle'){c(G.over==this?P.win:G.lowhp&&this.hp<150?mixP({},b,P.dizzy,.25):b);const w=Math.sin(rt*2.6+this.side);T.hy+=w*.013;T.ln+=w*.018;T.ay+=w*.012;T.by+=w*.012;T.wa+=w*.02;if(this.intro)rate=9}
      else if(s=='walk'){c(b);const p=this.ph;T.fax=-.02+Math.cos(p)*.36;T.fay=Math.max(0,Math.sin(p))*.15;T.fbx=-.02-Math.cos(p)*.36;T.fby=Math.max(0,-Math.sin(p))*.15;T.hy=.85+Math.abs(Math.sin(p))*.03;T.ln=this.vx*this.face>0?.26:.02;rate=26}
      else if(s=='block'){c(P.block);rate=36;if(t<.12)T.hx=-.06}
      else if(s=='jump'){c(this.vy>0?P.jump:P.fall);rate=16}
      else if(s=='dash'){c(this.dd==this.face?P.dash:P.bdash);rate=26}
      else if(s=='hurt'){c(P[this.hp_||'hit1']);rate=t<.12?48:14;if(t>this.stun*.7){mixP(T,P[this.hp_],b,.5)}}
      else if(s=='air'){c(this.vy>1?P.air:P.air2);rate=15}else if(s=='down'){c(P.down);rate=20}else if(s=='up'){c(P.up);rate=15}else if(s=='ko')c(P.down)
      // unwind spins without a full extra turn
      if(Math.abs(this.pose.sp)>PI)this.pose.sp%=TAU;if(Math.abs(this.pose.sp)>PI)this.pose.sp-=Math.sign(this.pose.sp)*TAU;if(Math.abs(this.pose.fl)>PI)this.pose.fl%=TAU;if(Math.abs(this.pose.fl)>PI)this.pose.fl-=Math.sign(this.pose.fl)*TAU;if(Math.abs(this.pose.wa-T.wa)>PI)this.pose.wa+=Math.round((T.wa-this.pose.wa)/TAU)*TAU}
    const k=1-Math.exp(-dt*rate);if(dt>0)mixP(this.pose,this.pose,T,k)}
  draw(dt,rt){const r=this.rig,M=this.m,a=this.st=='atk';this.animate(G.hs>0?0:dt,rt);const jx=G.hs>0&&this.hurt()?Math.sin(rt*150)*.035:0;
    r.wheels=lerp(r.wheels,(a&&M.wh&&this.t>M.wh[0]&&this.t<M.wh[1])||this.st=='dash'?1:0,1-Math.exp(-dt*18));if(r.mid){const b=a&&M.big&&this.t>M.big[0]&&this.t<M.big[1]?3.6:1;r.thick=lerp(r.thick,b,1-Math.exp(-dt*16));r.off=r.len*(1+this.pose.wl)*.75-.75}
    r.apply(this.pose,this.x+jx,this.y,this.face,dt,{air:this.y>.3,wx:map.wx-this.vx*2.2});
    const on=a&&M.tr&&this.t>=M.tr[0]&&this.t<=M.tr[1]&&G.hs<=0;this.trail.push(r.tipW,r.midW,G.hs>0?0:dt,on);
    if(a&&M.fire&&G.hs<=0&&this.t<M.dur*.75)fx.flame(r.tipW.x,r.tipW.y,r.tipW.z,2,.26);if(r.wheels>.4&&G.hs<=0){const q=r.root;fx.flame(this.x-this.face*.1,this.y+.15,.1,1,.24)}
    if(a&&M.gold&&G.hs<=0&&this.t<M.dur*.7&&R()<.7)fx.flame(r.tipW.x,r.tipW.y,r.tipW.z,1,.2,{c:Fx.GC,vy:.4});
    if(this.pw>=100&&R()<.25&&this.st!='down')fx.flame(this.x+R(-.3,.3),this.y+R(1.4),R(-.2,.2),1,.2,{c:this.i.pal,vy:2});
    this.spirit.update(dt,this.spx??this.x-this.face*1.3,-2.3,this.face,this.sk,this.sa)}
  kill(){this.rig.kill();this.trail.kill();sc.remove(this.spirit.g)}
}

// ---------- bot
const LV=[{n:'ง่าย',re:.5,bl:.22,ct:.03,ag:.5,cb:.3,d:.7},{n:'กลาง',re:.28,bl:.5,ct:.13,ag:.75,cb:.68,d:.9},{n:'โหด',re:.15,bl:.76,ct:.3,ag:.95,cb:.95,d:1.05}];
class Bot{constructor(f,l){this.f=f;this.l=LV[l];this.inp={x:0,up:0};this.t=0;this.q=[];this.seen=null}
  think(dt){const f=this.f,o=f.o,L=this.l,I=this.inp,d=Math.abs(o.x-f.x),dir=Math.sign(o.x-f.x)||1;I.up=0;if(G.train&&G.dummy==0){I.x=0;return I}if(G.train&&G.dummy==1){I.x=-dir*.6*(o.st=='atk');return I}
    this.t-=dt;this.hold=(this.hold||0)-dt;
    if(o.st=='atk'&&o.m!==this.seen&&d<(o.mn=='s1'&&o.id=='heng'?4.6:3.1)&&f.free&&!f.air){this.seen=o.m;const r=R();if(r<L.ct&&!f.cd.ct&&o.t<.1&&o.mn!='l1'){f.press('ct')}else if(r<L.ct+L.bl){this.hold=.35+R(.25);I.x=-dir}else if(r<L.ct+L.bl+.08){I.up=1}}
    if(o.st!='atk')this.seen=null;if(this.hold>0){I.x=-dir;return I}
    // carry on a combo that is landing
    if(f.st=='atk'&&f.con&&o.hurt()){if(!this.done||this.done!=f.m){if(f.t>=(f.m.cn||9)-.05){this.done=f.m;if(R()<L.cb){const mn=f.mn;if(f.pw>=100&&R()<.5&&!f.air)f.press('u');else if(/^l[123]$/.test(mn))f.press(mn=='l3'&&!f.cd.s1&&R()<.6?'s1':'a');else if(mn=='l4'||mn=='hv')f.press(!f.cd.s1?'s1':'s2');else if(mn=='s1')f.press(!f.cd.s2?'s2':'a');else if(mn=='s2')f.press('s3');else if(mn=='cs')f.press('s3')}}}return I}
    if(f.st=='atk'&&!f.con&&/^l[12]$/.test(f.mn)&&f.t>.16&&R()<L.ag*.2)f.press('a');
    if(!f.free||this.t>0)return I;this.t=L.re*R(.6,1.5);const r=R();if(o.st=='down'||o.st=='up'){I.x=d<2?-dir*.7:0;return I}
    if(f.pw>=100&&d<5&&r<.4*L.ag)f.press('u');else if(d>3.4){if(r<.2*L.ag&&!f.cd.s3)f.press('s3');else if(r<.35)G.dash(f,dir);else if(f.id=='heng'&&r<.6&&!f.cd.s1&&d<4.2)f.press('s1');else I.x=dir;this.t*=.8}
    else if(d>2){if(r<.3*L.ag&&!f.cd.s1)f.press('s1');else if(r<.45){I.up=R()<.4;I.x=dir}else if(r<.86)I.x=dir;else I.x=-dir*.8}
    else{if(r<L.ag*.72){f.press('a');I.x=0}else if(r<L.ag*.86)f.press('h');else if(r<.92&&!f.cd.s2)f.press('s2');else I.x=-dir;}return I}}

// ---------- match
const G=window.G={hs:0,ts:1,sh:0,shd:0,punch:0,state:'title',lock:true,train:false,dummy:0,cine:null,time:60,round:1,
  stop(t){this.hs=Math.max(this.hs,t)},shake(a){this.sh=Math.min(.75,Math.max(this.sh,a*(RM?.25:1)))},
  dash(f,d){if(!f.free||f.air||G.lock)return;f.go('dash');f.dd=d;if(d!=f.face)f.inv=.16;SND.p('dash');fx.smoke(f.x-d*.3,.06,5,.35)},
  get me(){return this.f[this.mi]},mi:0,names:null,hitFlash(o){o.rig.flash=.11},
  spawn(c){this.f&&this.f.forEach(f=>f.kill());const a=c?c[0]:cfg.me,b=c?c[1]:a=='lian'?'heng':'lian';this.f=[new Fighter(a,-1),new Fighter(b,1,a==b)];this.f[0].o=this.f[1];this.f[1].o=this.f[0]},
  call(f,n){const e=$(f.side<0?'#callL':'#callR');e.textContent=n;e.className='call '+(f.side<0?'l':'r');void e.offsetWidth;e.classList.add('on')},
  num(o,d,p,x,y){const e=nums[ni=(ni+1)%nums.length];_v.set(x+R(-.2,.2),y+.45+R(.25),0).project(cam);e.textContent=d;e.style.left=(_v.x*.5+.5)*W+'px';e.style.top=(-_v.y*.5+.5)*H+'px';e.className='num'+(p>1.5?' big':'')+(o===this.me?' me':'');void e.offsetWidth;e.classList.add('on')},
  comboUp(f){if(f.combo<2)return;if(f===this.me)this.best=Math.max(this.best||0,f.combo);const e=$(f.side<0?'#cbL':'#cbR');e.innerHTML=`<b>${f.combo}</b><i>คอมโบ</i><span>${f.cdm}</span>`;e.classList.remove('on','end');void e.offsetWidth;e.classList.add('on')},
  comboEnd(f){const e=$(f.side<0?'#cbL':'#cbR');e.classList.add('end');if(f===this.me&&f.combo>(this.best||1))this.best=f.combo},
  tri(f){this.flash('#fff3c8',.5);const e=$('#mid');this.say('ไตรคอมโบ!','tri',900);f.pw=Math.min(100,f.pw+15);fx.ring(f.o.x,.08,0,6.5,f.i.c1,.6,true);this.stop(.16);this.shake(.7)},
  flash(c,o){const e=$('#flash');e.style.transition='none';e.style.background=c;e.style.opacity=RM?o*.4:o;void e.offsetWidth;e.style.transition='opacity .24s';e.style.opacity=0},
  say(t,c='',ms=1100){const e=$('#mid');e.textContent=t;e.className=c;void e.offsetWidth;e.classList.add('on');clearTimeout(this.sayT);if(ms)this.sayT=setTimeout(()=>e.classList.remove('on'),ms)},
  counter(d,a){SND.p('ctr');SND.voice(d.i.v+(R()<.5?'c1':'c2'),d.id);this.call(d,d.M.cs.n);this.say('เคาน์เตอร์!','ctr '+(d.side<0?'l':'r'),800);this.flash(d.id=='lian'?'#ff5a3a':'#ffe08a',.45);a.go('hurt');a.stun=1.0;a.hp_='crum';a.vx=0;a.fz=.24;a.buf=[];const ox=d.x,s=a.face;fx.ring(d.x,1.1,0,2.4,d.i.c2,.4);
    if(d.id=='heng'){for(let i=0;i<3;i++)fx.smoke(ox,.5+i*.5,7,.65,'#fff4dc',2.4);SND.p('poof');d.y=1.9;d.vy=0;d.x=clamp(a.x-s*1.3,-BIN,BIN)}else{fx.flame(ox,1,0,26,.5,{w:.4,h:1.6});d.x=clamp(a.x-s*1.7,-BIN,BIN)}
    d.start('cs');d.face=Math.sign(a.x-d.x)||1;if(d.id=='heng')d.vy=-1;d.pw=Math.min(100,d.pw+12);this.slow(.35,.42);this.stop(.12);d.rig.reset()},
  slow(k,t){this.ts=k;this.tsT=t},
  ult(f){f.pw=0;this.cine={f,t:0,n:0};this.lock2=1;SND.duck(.35);SND.p('rise');SND.voice(f.i.v+'ult',f.id);this.banner(f);this.flash(f.i.c1,.38);f.spx=null},
  banner(f){const e=$('#ult');e.querySelector('b').textContent=f.i.ult;e.className=f.id+' on'+(f.side<0?'':' r');setTimeout(()=>e.classList.remove('on'),1500)},
  ultStep(dt){const c=this.cine,f=c.f,o=f.o;c.t+=dt;const t=c.t;f.sk=clamp(t<2.95?(t-.25)/.55:1-(t-2.95)/.4);f.sk=t<2.95?ez.o(f.sk):f.sk;f.sa=t>1.25&&t<2.85?1:0;const near=clamp(lerp(f.x,o.x,.45),-6,6);f.spx=lerp(f.spx??f.x-f.face*1.2,t>1.15?near-f.face*2.2:f.x-f.face*1.2,1-Math.exp(-dt*7));
    if(t>.3&&t<1.2&&R()<.8){fx.flame(f.x+R(-.6,.6),R(.3),R(-.5,.3),2,.45,{c:f.i.pal,vy:5})}if(!c.g&&t>.55){c.g=1;SND.p('gong');SND.p('boom');this.shake(.45);fx.ring(f.x,.06,0,6,f.i.c1,.6,true);fx.ring(f.x,2.5,-1.5,6,f.i.c2,.5)}
    const inR=Math.abs(o.x-f.x)<6.4;if(t>1.3&&c.n<13&&t>1.3+c.n*.105){c.n++;const x=o.x+R(-.3,.3),y=o.y+R(.5,1.7);fx.glow(x,y,.3,2.6,f.i.c1,.2);fx.ring(x,y,0,1.4,f.i.c2,.22);fx.sparks(x,y,7,f.i.c1,f.i.c2,9,f.face);if(inR){f.cT=0;f.strike(o,{t:0,d:1,r:9,dmg:21,st:.5,kx:.25,ky:o.air?2.2:0,p:.6,unb:1})}SND.p(c.n%2?'hit':'hvy');this.shake(.2)}
    if(!c.f1&&t>2.78){c.f1=1;const x=o.x;SND.p('boom');SND.p('fire');this.flash('#ffffff',.42);if(f.id=='lian')fx.lotus(x,3.2);fx.flame(x,.4,0,45,1,{c:f.i.pal,w:1.6,vy:8,h:.5});fx.ring(x,.06,0,7,f.i.c1,.6,true);fx.ring(x,1.2,0,4,f.i.c2,.4);fx.debris(x,.1,20,map.fog[0],9);fx.smoke(x,.1,14,.9);if(inR)f.strike(o,{t:0,d:1,r:9,dmg:150,st:1,kx:5.5,ky:8.5,p:3,unb:1});this.shake(.75)}
    if(t>3.4){f.sk=0;f.sa=0;this.cine=null;this.lock2=0;SND.duck(1)}},
  ko(w,l){if(this.fin||this.train)return;this.fin=1;l.dead=1;l.hp=0;this.slow(.22,1.5);this.stop(.22);this.flash('#ffffff',.5);SND.p('gong');SND.voice(l.i.v+'ko',l.id);this.say('K.O.','ko',1700);setTimeout(()=>SND.voice('n_ko'),700);this.lock=true;this.kt=0;w.wins++;this.koW=w;this.after=2.6},
  timeUp(){this.fin=1;this.lock=true;const[a,b]=this.f;const w=a.hp==b.hp?null:a.hp>b.hp?a:b;this.say(w?'หมดเวลา':'เสมอ','',1500);SND.p('gong');if(w)w.wins++;this.koW=w;this.after=1.9},
  startMatch(net){if(!net){save();this.mi=0;this.names=null}this.train=!net&&cfg.mode=='train';this.lv=cfg.lv;this.spawn(net);this.bot=net?{think:()=>NET.remote()}:new Bot(this.f[1],cfg.lv);if(!net)this.f[1].lvd=LV[cfg.lv].d;$('#ping').hidden=!net;this.koW=this.over=null;this.round=1;this.best=0;ui('fight');SND.music(MAPS[cfg.map].music);SND.duck(1);$('#dum').hidden=!this.train;this.startRound(true)},
  startRound(first){this.f.forEach(f=>{f.reset();f.dead=0});this.f[0].pw=this.f[0].pw||0;this.time=60;this.fin=0;this.cine=null;this.lock=true;this.over=null;this.ts=1;this.hs=0;this.state='intro';this.it=0;this.first=first;hud(1);$$('.cb').forEach(e=>e.classList.remove('on'));if(this.train)this.f.forEach(f=>f.pw=100);
    if(first&&!this.train){this.introL=2.5;if(!NET.on){SND.voice(this.f[0].i.v+'intro',this.f[0].id);setTimeout(()=>SND.voice(this.f[1].i.v+'intro',this.f[1].id),1250)}}else this.introL=.1},
  next(){const w=this.koW;if(this.f.some(f=>f.wins>=2)){this.state='result';this.over=w;w.go('idle');SND.voice(w.i.v+'win',w.id);SND.music('menu');result(w)}else{this.round++;this.startRound()}},
  step(dt){const[a,b]=this.f;
    if(this.state=='intro'){const p=this.it;this.it+=dt;const L=this.introL,c=(t)=>p<t&&this.it>=t;if(NET.on&&this.first){if(c(.03))SND.voice(a.i.v+'intro','A');if(c(1.25))SND.voice(b.i.v+'intro','B')}if(c(L)&&!this.train){this.say(this.round==3?'ยกตัดสิน':'ยกที่ '+this.round,'',900);SND.voice('n_r'+Math.min(3,this.round));SND.p('th')}if(c(L+(this.train?.2:1.05))){this.say(this.train?'ฝึกซ้อม':'สู้!','go',650);SND.voice('n_go');SND.p('gong');this.state='play';this.lock=false}}
    if(this.state=='play'&&!this.fin&&!this.train&&!this.cine){this.time-=dt;if(this.time<=0){this.time=0;this.timeUp()}}
    if(this.fin){this.after-=dt/Math.max(.3,this.ts);if(this.after<=0&&this.state=='play'){if(b.st!='air'&&a.st!='air')this.next()}}
    const ia=this.lock||(NET.on&&paused)?{x:0,up:0}:input(),ib=this.lock?{x:0,up:0}:this.bot.think(dt);
    if(this.cine){const f=this.cine.f,o=f.o;f.update(dt,{x:0,up:0});if(this.cine&&this.cine.t>1.15||o.air)o.update(dt,o===a?ia:{x:R()<.5&&o.blocking?-(f.x-o.x):o.blocking?-(f.x-o.x):0,up:0});this.ultStep(dt)}else{a.update(dt,ia);b.update(dt,ib)}
    // keep bodies apart
    const d=b.x-a.x,ad=Math.abs(d);if(ad<.74&&Math.abs(a.y-b.y)<1.25&&a.st!='down'&&b.st!='down'){const s=(d>=0?1:-1)*(.74-ad)*.5;a.x-=s;b.x+=s;for(const f of this.f)f.x=clamp(f.x,-BIN,BIN)}
    const mx=port?5.6:8.6,D=b.x-a.x;if(Math.abs(D)>mx){const e=(Math.abs(D)-mx)/2*Math.sign(D);a.x+=e;b.x-=e}}
};
const nums=[];let ni=0;for(let i=0;i<12;i++){const e=document.createElement('div');e.className='num';$('#ov').append(e);nums.push(e)}

// ---------- input
const K={},T={x:0,y:0,on:0};let lastTap={d:0,t:0};
function input(){let x=(K.d||K.ArrowRight?1:0)-(K.a||K.ArrowLeft?1:0),up=K.w||K.ArrowUp||K[' ']?1:0;if(T.on){if(Math.abs(T.x)>.28)x=clamp(T.x*1.35,-1,1);if(T.y<-.55)up=1}return{x,up}}
const flick=d=>{const n=performance.now();if(lastTap.d==d&&n-lastTap.t<290){if(NET.guest)NET.press(d>0?'dr':'dl');else G.dash(G.me,d);lastTap.t=0}else lastTap={d,t:n}};
const act=b=>{if(G.state=='play'&&!G.lock&&!paused){if(NET.guest)NET.press(b);else if(NET.host)setTimeout(()=>G.state=='play'&&G.me.press(b),Math.min(55,NET.rtt/2));else G.me.press(b)}};
const KM={j:'a',k:'h',u:'s1',i:'s2',o:'s3',l:'ct',p:'u'},CM={KeyJ:'j',KeyK:'k',KeyU:'u',KeyI:'i',KeyO:'o',KeyL:'l',KeyP:'p',KeyA:'a',KeyD:'d',KeyW:'w',KeyS:'s'};
addEventListener('keydown',e=>{const k=CM[e.code]||e.key;if(e.repeat)return;SND.init();if(G.state!='title'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(k))e.preventDefault();K[k]=1;if(KM[k]){act(KM[k]);tapFx(KM[k])}if(G.state=='play'){if(k=='a'||k=='ArrowLeft')flick(-1);if(k=='d'||k=='ArrowRight')flick(1);if(k=='Escape')pause(!paused)}});
addEventListener('keyup',e=>{K[CM[e.code]||e.key]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0});
const tapFx=b=>{const e=$(`[data-b=${b}]`);if(e){e.classList.add('dn');setTimeout(()=>e.classList.remove('dn'),110)}};
const loc=(dx,dy)=>rot?[dy,-dx]:[dx,dy];
{const z=$('#joy'),s=$('#stick'),n=$('#nub');let id=null,ox,oy,was=0;
 const mv=e=>{if(e.pointerId!==id)return;const r=Math.max(34,Math.min(W,H)*.11);let[dx,dy]=loc(e.clientX-ox,e.clientY-oy);const l=Math.hypot(dx,dy);if(l>r){dx*=r/l;dy*=r/l}T.x=dx/r;T.y=dy/r;n.style.transform=`translate(${dx}px,${dy}px)`;const d=T.x>.6?1:T.x<-.6?-1:0;if(d&&d!=was)flick(d);if(Math.abs(T.x)<.3)was=0;else if(d)was=d};
 z.addEventListener('pointerdown',e=>{e.preventDefault();if(id!==null)return;id=e.pointerId;try{z.setPointerCapture(id)}catch(x){}const b=s.getBoundingClientRect();ox=b.left+b.width/2;oy=b.top+b.height/2;const r=Math.max(34,Math.min(W,H)*.11);if(Math.hypot(e.clientX-ox,e.clientY-oy)>r*1.5){ox=e.clientX;oy=e.clientY}T.on=1;T.x=T.y=0;mv(e)});
 z.addEventListener('pointermove',mv);const up=e=>{if(e.pointerId!==id)return;id=null;T.on=0;T.x=T.y=0;was=0;n.style.transform=''};z.addEventListener('pointerup',up);z.addEventListener('pointercancel',up)}
$$('[data-b]').forEach(e=>e.addEventListener('pointerdown',v=>{v.preventDefault();SND.init();act(e.dataset.b);tapFx(e.dataset.b)}));
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(G.state=='play'||G.state=='intro')e.preventDefault()},{passive:false});

// ---------- interface
let paused=false;const ui=s=>{$('#app').dataset.s=s};
function pause(v){if(G.state!='play'&&G.state!='intro')return;paused=v;$('#pause').hidden=!v;$('#rst').hidden=NET.on;SND.duck(v?.3:1)}
const hudE={a:$('#hpL'),b:$('#hpR'),ag:$('#gL'),bg:$('#gR'),t:$('#time')};
function hud(full){const[a,b]=G.f;for(const[f,k,g]of[[a,hudE.a,'#pwL'],[b,hudE.b,'#pwR']]){f.ht=(f.ht||0)-.016;if(f.ht<=0||f.hp>f.hpv)f.hpv=lerp(f.hpv,f.hp,full?1:.09);k.children[0].style.transform=`scaleX(${f.hpv/HP})`;k.children[1].style.transform=`scaleX(${f.hp/HP})`;k.classList.toggle('low',f.hp<HP*.25);const p=$(g);p.style.transform=`scaleX(${f.pw/100})`;p.parentNode.classList.toggle('full',f.pw>=100)}
  if(full){$('#nmL').textContent=G.names?G.names[0]:a.i.n;$('#nmR').textContent=G.names?G.names[1]:b.i.n;$('.sd').classList.toggle('mine',!!G.names&&G.mi==0);$('.sd.r').classList.toggle('mine',!!G.names&&G.mi==1);$('#ptL').src=POR[a.id];$('#ptR').src=POR[b.id];[[a,'#wL'],[b,'#wR']].forEach(([f,q])=>$(q).innerHTML=[0,1].map(i=>`<i class="${f.wins>i?'w':''}"></i>`).join(''));$('#wL').hidden=$('#wR').hidden=G.train;$$('[data-b]').forEach(e=>{const k=e.dataset.b,s=k!='u'&&e.querySelector('svg');s&&(s.innerHTML=ICON[G.me.id][k]||ICON.x[k]||'')})}
  hudE.t.textContent=G.train?'∞':Math.ceil(G.time);hudE.t.classList.toggle('low',!G.train&&G.time<10);for(const k of['s1','s2','s3','ct']){const e=btn[k],w=G.me,c=w.cd[k],m=G.train?Math.min(1.2,w.M[k].cd):w.M[k].cd;e.classList.toggle('cd',c>0);e.style.setProperty('--c',c/m)}btn.u.classList.toggle('rdy',G.me.pw>=100);if(NET.on){$('#ping').textContent=Math.round(NET.rtt)+' ms';for(const f of G.f)if(f.wch){f.wch=0;hud(1)}}}
const btn={};$$('[data-b]').forEach(e=>btn[e.dataset.b]=e);
const ICON={x:{a:'<path d="M6 26 22 10l4-4 0 5-16 17zM8 18l7 7"/>',h:'<path d="M9 6v11l3 4h11c3 0 4 2 4 4H10c-3 0-5-2-5-5V6z"/>',ct:'<path d="M4 16c6-9 18-9 24 0-6 9-18 9-24 0zM16 11a5 5 0 1 0 .01 0M16 3v3M16 26v3"/>',u:''},
 lian:{s1:'<path d="M4 21c5-1 8-4 13-5l11-3-8-1 3-6-8 7c-4 1-8 3-11 8zM5 27c5-2 9-4 14-4"/>',s2:'<path d="M16 7a9 9 0 1 0 9 9M16 12a4 4 0 1 0 4 4M16 7c4-1 6-3 6-6 4 4 7 8 5 14M7 17c-3-3-3-7-1-10"/>',s3:'<path d="M16 28V14M16 14c-3-4-3-8 0-12 3 4 3 8 0 12zM15 17C10 16 7 12 6 7c5 1 8 4 9 10zM17 17c5-1 8-5 9-10-5 1-8 4-9 10zM5 28c3-6 8-7 11-4 3-3 8-2 11 4z"/>'},
 heng:{s1:'<path d="M3 14h22v5H3zM8 14v5M21 14v5M27 12l3 4.5-3 4.500M3 9h10M3 24h14"/>',s2:'<path d="M5 6h22M8 12h17M11 18h11M14 24h6M5 6c-2 3 1 6 3 6M27 6c2 3 0 6-2 6M11 18c-2-1-3-4-3-6M22 18c2-1 3-3 3-6"/>',s3:'<path d="m18 2 6 3-9 18-6-3zM17 5l5 2M10 18l5 3M3 28h26M6 24l-3-3M22 24l5-4M18 24l1-4"/>'}};
function result(w){const me=w===G.me,net=NET.on;setTimeout(()=>{if(G.state!='result')return;ui('end');$('#endT').textContent=me?'ชนะ':'แพ้';const nm=net&&G.names?G.names[G.f.indexOf(w)]:w.i.n;$('#endS').textContent=NET.vote.you?'เพื่อนอยากแก้มือ!':me?`${nm} ยืนเป็นคนสุดท้าย`:`${nm} เหนือกว่าในคืนนี้`;$('#endL').hidden=!net;$('#endC').textContent=G.best||0;$('#endN').hidden=net||!(me&&cfg.lv<2)},1500)}
let POR={};
function portraits(){const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(26,1,.1,10),l=new THREE.DirectionalLight(0xffffff,1.1),h=new THREE.HemisphereLight(0xffffff,0x553355,.75),r=new THREE.DirectionalLight(0xffa060,1.3);l.position.set(2,3,4);r.position.set(-3,2,-3);s.add(l,h,r);re.setPixelRatio(1);re.setSize(180,180,false);for(const k of['lian','heng']){const p=parts(k),g=new THREE.Group(),hd=p.head.mesh(),ch=p.chest.mesh();hd.position.y=.24;hd.scale.setScalar(1.24);ch.position.y=0;g.add(hd,ch);g.rotation.y=-.75;s.add(g);c.position.set(.1,.27,1.75);c.lookAt(.03,.24,0);s.background=lin(k=='lian'?'#7a1420':'#14407a');re.render(s,c);POR[k]=cv.toDataURL('image/png');s.remove(g)}$$('[data-c] img').forEach(e=>e.src=POR[e.closest('[data-c]').dataset.c])}

// setup screen
$('#maps').innerHTML=MAPS.map((m,i)=>`<button data-m="${i}" style="--a:${m.c[0]};--b:${m.c[1]}"><svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 40V26l14-12 12 10 16-18 15 16 13-9 14 14 16-11v24z"/></svg><b>${m.name}</b></button>`).join('');
$('#lvs').innerHTML=LV.map((l,i)=>`<button data-l="${i}">${l.n}</button>`).join('');
function sel(){$$('[data-c]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.c==cfg.me));$$('[data-m]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.m==cfg.map));$$('[data-l]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.l==cfg.lv));$('#mapsub').textContent=MAPS[cfg.map].sub;const i=INFO[cfg.me];$('#cdesc').textContent=i.d}
function netPreview(){const L=NET.host?[NET.me.c,NET.you?NET.you.c:NET.me.c]:[NET.you.c,NET.me.c];setMap(NET.map);G.mi=NET.host?0:1;if(!G.f||G.f[0].id!=L[0]||G.f[1].id!=L[1])G.spawn(L);G.f.forEach(f=>{f.reset();f.wins=0;f.x=f.side*1.15});G.state='title'}
function preview(){setMap(cfg.map);if(!G.f||G.f[0].id!=cfg.me||G.f[1].id==cfg.me)G.spawn();G.f.forEach(f=>{f.reset();f.wins=0;f.x=f.side*1.15});G.state='title'}
const on=(q,f)=>$$(q).forEach(e=>e.addEventListener('click',v=>{SND.init();SND.p(f.length>1?'ok':'ui');f(e,v)}));
on('[data-c]',e=>{cfg.me=e.dataset.c;sel();preview();SND.voice(INFO[cfg.me].v+'intro','x')});on('[data-m]',e=>{cfg.map=+e.dataset.m;sel();preview()});on('[data-l]',e=>{cfg.lv=+e.dataset.l;sel()});
on('#go',(e,v)=>{ui('setup');preview();SND.music('menu');if(inv_&&NET.ok()){openNet();$('#room').value=inv_;if(cfg.nick){setName();NET.join(inv_)}else{$('#netMsg').textContent='ตั้งชื่อแล้วกดเข้าห้อง';$('#nick').focus()}}});on('#fight',(e,v)=>{cfg.mode='vs';G.startMatch()});on('#train',(e,v)=>{cfg.mode='train';G.startMatch()});on('.how',()=>{help()});on('#helpX',()=>$('#help').hidden=true);
on('#pz',()=>pause(true));on('#res',()=>pause(false));on('#rst',(e,v)=>{pause(false);G.startMatch()});on('.quit',()=>{if(NET.on)NET.leave();G.mi=0;G.names=null;paused=false;$('#pause').hidden=true;G.cine=null;G.lock=true;G.ts=1;ui('setup');preview();SND.music('menu');SND.duck(1)});on('#again',(e,v)=>NET.on?NET.again():G.startMatch());on('#endL',()=>NET.toLobby());on('#endN',(e,v)=>{cfg.lv=Math.min(2,cfg.lv+1);sel();G.startMatch()});
on('.mute',()=>{SND.mute(SND.on);$$('.mute').forEach(e=>e.classList.toggle('off',!SND.on))});on('.rot',()=>{rotW=!rotW;size()});
on('#dum',()=>{G.dummy=(G.dummy+1)%3;$('#dum').textContent='คู่ซ้อม: '+['ยืนเฉย','กันอย่างเดียว','สู้กลับ'][G.dummy]});
// ---------- online lobby
let lobS='menu';const HOST=location.origin+location.pathname;
function lobby(s,msg=''){lobS=s;ui('net');$('#s-net').dataset.l=s;$('#netMsg').textContent=msg;$$('[data-n]').forEach(e=>e.hidden=!e.dataset.n.split(' ').includes(s));if(s=='wait'||s=='room')$('#code').textContent=NET.code;
  if(s=='room'){const L=NET.host?[NET.me,NET.you]:[NET.you,NET.me];L.forEach((p,i)=>{$('#sn'+i).textContent=p.n;$('#si'+i).src=POR[p.c]||'';$('#sc'+i).textContent=INFO[p.c].n;$('#sl'+i).classList.toggle('mine',(i==0)==!!NET.host)});$$('[data-o]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.o==NET.me.c));$$('[data-k]').forEach(e=>{e.setAttribute('aria-pressed',e.dataset.k==NET.map);e.disabled=!NET.host});$('#nStart').hidden=!NET.host;$('#nWait').hidden=!!NET.host}}
$('#nmaps').innerHTML=MAPS.map((m,i)=>`<button data-k="${i}" style="--a:${m.c[0]};--b:${m.c[1]}"><svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 40V26l14-12 12 10 16-18 15 16 13-9 14 14 16-11v24z"/></svg><b>${m.name}</b></button>`).join('');
const setName=()=>{const v=NET.clean($('#nick').value);NET.me.n=v=='ผู้เล่น'?'ผู้เล่น'+(10+Math.floor(R(90))):v;cfg.nick=$('#nick').value.trim()?v:'';save()};
const openNet=()=>{NET.me.c=cfg.me;$('#nick').value=cfg.nick||'';lobby(NET.ok()?'menu':'off')};
on('#net',()=>openNet());on('#nBack',()=>{if(NET.peer)NET.leave();G.mi=0;G.names=null;ui('setup');preview()});on('#nNew',()=>{setName();NET.map=cfg.map;NET.create()});on('#nJoin',()=>{setName();NET.join($('#room').value)});
on('[data-o]',e=>{NET.setChar(e.dataset.o);lobby('room');netPreview();SND.voice(INFO[e.dataset.o].v+'intro','x')});on('[data-k]',e=>{if(NET.host){NET.map=+e.dataset.k;NET.lob();lobby('room');netPreview()}});on('#nStart',(e,v)=>NET.start());
on('.shr',e=>{const url=HOST+'#r'+NET.code,t=`มาดวลกัน! ห้อง ${NET.code}`;const cp=()=>navigator.clipboard.writeText(t+' '+url).then(()=>{$('#netMsg').textContent='คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย'}).catch(()=>{$('#netMsg').textContent=url});if(navigator.share)navigator.share({title:document.title,text:t,url}).catch(x=>{if(x.name!='AbortError')cp()});else cp()});
$('#room').addEventListener('keydown',e=>{if(e.key=='Enter')$('#nJoin').click()});$$('#s-net input').forEach(e=>e.addEventListener('keydown',v=>v.stopPropagation()));
const inv_=(location.hash.match(/^#r(\d{5})$/)||[])[1];if(inv_){$('#go').textContent='เข้าห้อง '+inv_}
addEventListener('pagehide',()=>{if(NET.on)NET.send({k:'bye'})});
function help(){const M2=mvs(cfg.me=='lian'?SL:SH,cfg.me),ic=k=>`<svg viewBox="0 0 32 32">${ICON[cfg.me][k]||ICON.x[k]}</svg>`;$('#sk').innerHTML=[['s1',M2.s1.n,'พุ่งเข้าหา ตีหลายครั้ง ใช้เปิดคอมโบ'],['s2',M2.s2.n,'เสยคู่ต่อสู้ลอยขึ้นฟ้า'],['s3',M2.s3.n,'กระโดดตามไปทุบลงพื้น ใช้ปิดคอมโบ'],['ct',M2.cs.n,'กดก่อนโดนตี รับแล้วสวนทันที']].map(([k,n,d])=>`<li>${ic(k)}<div><b>${n}</b><span>${d}</span></div></li>`).join('');$('#help').hidden=false}
let rotW=false;
function size(){const w=innerWidth,h=innerHeight;const p=h>w*1.02;rot=p&&rotW;port=p&&!rot;W=rot?h:w;H=rot?w:h;const a=$('#app');a.className=(rot?'rot ':'')+(port?'port':'land')+(p?' tall':'');a.style.width=W+'px';a.style.height=H+'px';a.style.setProperty('--u',Math.min(W,H)/100+'px');a.style.setProperty('--w',W+'px');re.setPixelRatio(pr);re.setSize(W,H,false);cam.aspect=W/H;cam.fov=port?46:34;cam.updateProjectionMatrix()}
addEventListener('resize',size);

// ---------- camera & loop
const cp=new V3(0,2,9),cl=new V3(0,1.3,0),_t1=new V3(),_t2=new V3();let snT=0,last=0,acc=0,rt=0,dimK=0,fpsA=16,fpsN=0;
function camera(dt){const st=G.state,[a,b]=G.f,mx=(a.x+b.x)/2,sep=Math.abs(a.x-b.x),my=Math.max(a.y,b.y),tf=Math.tan(cam.fov*PI/360);let k=5.5;
  const need=Math.max(port?3.9:5.4,sep+(port?1.7:2.9),my>1?my*(port?1.4:3)+2:0),dist=Math.max(need/2/(tf*cam.aspect),port?5.5:5.6);
  _t1.set(mx*.92,1.5+my*.4+dist*.045,dist);_t2.set(mx,1.12+my*.5,0);
  if(st=='title'){const s=$('#app').dataset.s,q=rt*.12;if(s=='title'){_t1.set(Math.sin(q)*1.4,1.5,port?6.6:5.4);_t2.set(port?0:-1.0*0,port?1.35:1.25,0)}else{_t1.set(Math.sin(q)*.8,1.45,port?7.2:5.2);_t2.set(0,1.2,0)}k=2.5}
  else if(st=='intro'&&G.first&&G.it<G.introL){const w=G.it<1.25?a:b,u=(G.it%1.25)/1.25;_t1.set(w.x+w.face*(1.5-u*.3),1.35,2.5-u*.2);_t2.set(w.x+w.face*.1,1.28,0);k=G.it<.05||Math.abs(G.it-1.25)<.05?99:6}
  else if(st=='result'){const w=G.over;_t1.set(w.x+(port?w.face*1.2:-.7)+Math.sin(rt*.3)*.4,1.2,port?4.6:3.5);_t2.set(w.x-(port?0:.8),port?.85:1.1,0);k=2.5}
  else if(G.cine){const c=G.cine,f=c.f,t=c.t;if(t<1.2){const u=t/1.2;_t1.set(f.x+f.face*(2.6+u*1.2),.55+u*.25,port?5.4:4.2+u*4);_t2.set(f.x-f.face*.3,1.2+ez.o(u)*(port?1.6:1.75),-.6);k=t<.04?99:7}else{_t1.set(lerp(f.x,f.o.x,.5),1.8,port?dist*1.12+1.2:Math.max(8.6,dist*1.3));_t2.set(lerp(f.x,f.o.x,.5),port?2:2.35,-.5);k=8}}
  else if(G.fin&&G.koW&&G.ts<1){const l=G.koW.o;_t1.set(l.x+G.koW.face*-.4+Math.sin(rt)*.2,1.1+l.y*.4,port?5.2:3.9);_t2.set(l.x,1.1+l.y*.6,0);k=5}
  const e=1-Math.exp(-dt*k);cp.lerp(_t1,e);cl.lerp(_t2,e);G.sh*=Math.exp(-dt*8);G.punch*=Math.exp(-dt*9);const s=G.sh*.35;cam.position.set(cp.x+Math.sin(rt*61)*s,cp.y+Math.sin(rt*73+1)*s,cp.z*(1-G.punch*.22));cam.up.set(Math.sin(rt*47)*s*.09,1,0);cam.lookAt(cl.x+Math.sin(rt*57+2)*s*.5,cl.y+Math.sin(rt*67)*s*.5,cl.z);
  if(port&&(st=='play'||st=='intro'))cam.setViewOffset(W,H,0,H*.13,W,H);else if(port&&st=='title'&&/setup|net/.test($('#app').dataset.s))cam.setViewOffset(W,H,0,H*.27,W,H);else if(!port&&st=='title'&&/setup|net/.test($('#app').dataset.s))cam.setViewOffset(W,H,W*.23,0,W,H);else if(!port&&st=='title')cam.setViewOffset(W,H,-W*.0,-H*.06,W,H);else if(port&&st=='title')cam.setViewOffset(W,H,0,-H*.1,W,H);else cam.clearViewOffset()}
function sim(dt){if(G.hs>0){G.hs-=dt;return}if(G.tsT>0){G.tsT-=dt;if(G.tsT<=0)G.ts=1}acc+=dt*G.ts;let n=0;while(acc>=1/60&&n++<5){acc-=1/60;if(G.state!='title'&&G.state!='result'){record.step=1;G.step(1/60);record.step=0}}if(n>5)acc=0}
function frame(now){requestAnimationFrame(frame);const raw=Math.min(.1,(now-last)/1000||.016);last=now;tick(raw)}
function tick(raw){const dt=Math.min(.05,raw);if(paused&&!NET.on)return;rt+=dt;if(G.state!='title'){if(NET.guest)NET.guestSim(dt);else sim(dt)}if(NET.host&&(snT+=raw)>=.024){snT=0;NET.snap()}const d=dt*(G.hs>0?0:G.ts);G.f.forEach(f=>f.draw(d,rt));map.up(rt,dt*Math.max(.3,G.ts));fx.update(d||dt*.15);dimK=lerp(dimK,G.cine&&G.cine.t<3?1:0,1-Math.exp(-dt*7));dimP.material.opacity=dimK*.62;dimP.visible=dimK>.01;
  camera(dt);const mx=(G.f[0].x+G.f[1].x)/2;KL.position.set(mx+map.key[2][0],map.key[2][1],map.key[2][2]);KL.target.position.set(mx,0,0);re.render(sc,cam);if(G.state!='title')hud();
  if(raw<.1&&!document.hidden){fpsA=lerp(fpsA,raw*1000,.04);if(++fpsN>90&&fpsA>21&&pr>.9){pr=Math.max(.85,pr*.8);fpsN=0;size();if(pr<1.1)re.shadowMap.type=THREE.BasicShadowMap}}}
record(fx,['ring','glow','star','sparks','flame','smoke','debris','hit','lt','lotus']);record(SND,['p','voice','duck'],1);record(G,['call','num','comboUp','comboEnd','tri','flash','say','shake','banner','hitFlash']);
size();portraits();size();sel();preview();G.f.forEach(f=>f.x=f.side*1.15);G.dummy=0;
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(SND.ctx)SND.ctx.suspend();if(G.state=='play'&&!NET.on)pause(true)}else if(SND.ctx)SND.ctx.resume()});
$('#app').classList.add('ready');$('#load').hidden=true;$('#go').hidden=false;if(!window.NOLOOP)requestAnimationFrame(frame);
