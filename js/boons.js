// Blessings for the road west. All of it hangs on f.B, so duels and the tower never see any of this.
const BSC={fire:{n:'บัวเพลิง',c:'#ff6a2a'},bolt:{n:'เล่ยกง',c:'#8ab8ff'},moon:{n:'ฉางเอ๋อ',c:'#d8c0ff'},ape:{n:'วานรศิลา',c:'#ffc53a'},ghost:{n:'จงขุย',c:'#3fe0a0'},bull:{n:'กระทิงภูผา',c:'#ff8a5a'},snake:{n:'งูขาว',c:'#7af0c0'},duo:{n:'พรคู่',c:'#ff7ae0'}};
const pc=v=>Math.round(v*100)+'%',it=v=>Math.round(v);
const BNS={
 f1:{s:'fire',n:'หมัดเพลิง',v:14,d:v=>`โจมตีปกติติดไฟ เผา ${it(v*2)} ต่อวินาที นาน 3 วิ`},
 f2:{s:'fire',n:'บัวระเบิด',v:70,d:v=>`ศัตรูที่ติดไฟแล้วล้ม จะระเบิดใส่ตัวใกล้ๆ ${it(v)}`},
 f3:{s:'fire',n:'รอยเท้าเพลิง',v:30,d:v=>`พุ่งแล้วทิ้งแนวไฟ เผา ${it(v*2)} ต่อวินาที`},
 f4:{s:'fire',n:'เติมเชื้อไฟ',v:.22,d:v=>`ตีศัตรูที่ติดไฟแรงขึ้น ${pc(v)}`},
 z1:{s:'bolt',n:'อสนีบาต',v:58,d:v=>`ตีโดนครบทุก 5 ครั้ง ฟ้าผ่า ${it(v)}`},
 z2:{s:'bolt',n:'โซ่สายฟ้า',v:34,d:v=>`สกิลที่โดน จะมีสายฟ้ากระโดดใส่ศัตรูทุกตัว ${it(v)}`},
 z3:{s:'bolt',n:'สวนสะท้านฟ้า',v:120,d:v=>`สวนกลับสำเร็จ ฟ้าผ่าทั้งสนาม ${it(v)}`},
 z4:{s:'bolt',n:'ประจุล้น',v:.4,d:v=>`เกจอวตารขึ้นไวขึ้น ${pc(v)}`},
 m1:{s:'moon',n:'แสงเยียวยา',v:.022,d:v=>`คอมโบครบทุก 6 ครั้ง ฟื้นเลือด ${(v*100).toFixed(1)}%`},
 m2:{s:'moon',n:'โล่จันทร์',v:.12,d:v=>`เริ่มทุกด่านด้วยโล่ ${pc(v)} ของเลือดสูงสุด`},
 m3:{s:'moon',n:'ลมหนาว',v:.28,d:v=>`ท่าหนักทำให้ช้า และมีโอกาส ${pc(Math.min(.9,v))} แช่แข็ง`},
 m4:{s:'moon',n:'คืนพักใจ',v:.07,d:v=>`จบด่านฟื้นเลือดเพิ่ม ${pc(v)}`},
 h1:{s:'ape',n:'เงาซ้ำสอง',v:.26,d:v=>`มีโอกาส ${pc(Math.min(1,v))} ที่ร่างเงาจะตีซ้ำ`},
 h2:{s:'ape',n:'ขนสามเส้น',v:.35,mx:1,r:2,d:v=>`ล้มแล้วลุกได้หนึ่งครั้งต่อเส้นทาง ด้วยเลือด ${pc(v)}`},
 h3:{s:'ape',n:'เหินเมฆ',v:.16,d:v=>`เดินไวขึ้น ${pc(v)} และพุ่งแล้วอมตะชั่วครู่`},
 h4:{s:'ape',n:'หมัดคลั่ง',v:.013,d:v=>`ยิ่งคอมโบยาวยิ่งแรง ครั้งละ ${(v*100).toFixed(1)}% สูงสุด 20 ครั้ง`},
 g1:{s:'ghost',n:'คำพิพากษา',v:.45,d:v=>`ตีศัตรูที่เลือดต่ำกว่า 30% แรงขึ้น ${pc(v)}`},
 g2:{s:'ghost',n:'เก็บวิญญาณ',v:.03,d:v=>`ล้มศัตรูแล้วฟื้นเลือด ${(v*100).toFixed(1)}% และได้เกจ`},
 g3:{s:'ghost',n:'บ้าเลือด',v:.5,d:v=>`ยิ่งเลือดเหลือน้อยยิ่งแรง สูงสุด ${pc(v)}`},
 g4:{s:'ghost',n:'ผีรับใช้',v:40,d:v=>`ทุก 3 วินาที ผีพุ่งใส่ศัตรู ${it(v)}`},
 n1:{s:'bull',n:'กำปั้นภูเขา',v:.38,d:v=>`ท่าหนักแรงขึ้น ${pc(v)}`},
 n2:{s:'bull',n:'แผ่นดินไหว',v:46,d:v=>`ท่าหนักที่โดน สะเทือนทุกตัวรอบๆ ${it(v)}`},
 n3:{s:'bull',n:'หนังหนา',v:.1,d:v=>`เสียเลือดน้อยลง ${pc(Math.min(.5,v))}`},
 n4:{s:'bull',n:'กายศิลา',v:.13,d:v=>`เลือดสูงสุดเพิ่ม ${pc(v)}`},
 p1:{s:'snake',n:'เขี้ยวพิษ',v:13,d:v=>`สกิลติดพิษ ${it(v*2)} ต่อวินาที ซ้อนได้ 3 ชั้น`},
 p2:{s:'snake',n:'เกล็ดหนาม',v:.4,d:v=>`โดนตีแล้วสะท้อนกลับ ${pc(v)} ของที่เสีย`},
 p3:{s:'snake',n:'ลอกคราบ',v:.24,d:v=>`สกิลคูลดาวน์ไวขึ้น ${pc(Math.min(.6,v))}`},
 q1:{s:'snake',n:'กระแสธาร',v:.24,d:v=>`สกิลทั้งสามแรงขึ้น ${pc(v)}`},
 u1:{s:'fire',n:'อวตารคลั่ง',v:.35,d:v=>`อวตารแรงขึ้น ${pc(v)}`},
 w1:{s:'duo',n:'อสนีเพลิง',v:1,mx:1,r:2,nd:['f1','z1'],d:()=>'ฟ้าผ่าใส่ศัตรูที่ติดไฟ จะระเบิดเป็นวงกว้าง แรงเป็นสองเท่า'},
 w2:{s:'duo',n:'จันทร์ยมทูต',v:1,mx:1,r:2,nd:['m1','g2'],d:()=>'เลือดที่ฟื้นเกินหลอด กลายเป็นโล่'},
 w3:{s:'duo',n:'ร้อยร่างพันภูผา',v:1,mx:1,r:2,nd:['h1','n2'],d:()=>'ร่างเงาที่ตีซ้ำ ทำให้พื้นสะเทือนด้วย'},
 w4:{s:'duo',n:'ไอพิษติดไฟ',v:1,mx:1,r:2,nd:['p1','f1'],d:()=>'ศัตรูที่โดนทั้งไฟและพิษ เสียเลือดเร็วขึ้นสองเท่า'}
};
const RAR=[{n:'ธรรมดา',m:1,c:'#c8b8c0'},{n:'หายาก',m:1.45,c:'#5ab8ff'},{n:'ตำนาน',m:2.1,c:'#ffb52a'}];
const bnV=(id,l,r)=>{const b=BNS[id];return b.v*(b.nd||id=='h2'?1:RAR[r].m*(1+.55*(l-1)))};
class Boons{
  constructor(run){this.r=run;this.b=run.b;this.sh=0;this.n=0;this.gt=2;this.zn=[];this.dt=0}
  v(id){const q=this.b[id];return q?bnV(id,q[0],q[1]):0}
  mul(f,o,h){let m=1;const n=f.mn,b=this.b;if(b.f4&&o.wf&&o.wf.t>0)m+=this.v('f4');if(b.h4)m+=Math.min(20,f.combo)*this.v('h4');if(b.g1&&o.hp<o.max*.3)m+=this.v('g1');if(b.g3)m+=(1-f.hp/f.max)*this.v('g3');if(b.n1&&n=='hv')m+=this.v('n1');if(b.q1&&/^s[123]$/.test(n))m+=this.v('q1');if(b.u1&&n=='ult')m+=this.v('u1');return m}
  // damage from blessings goes straight to health, never through strike(), so it cannot trigger itself
  hurt(f,o,d,c){if(o.dead||o.hp<=0||!isFinite(d))return;d=Math.max(1,Math.round(d));o.hp=Math.max(0,o.hp-d);o.ht=.5;G.num(o,d,.4,o.x,o.y+1.3);if(o.hp<=0){o.m=null;o.buf=[];o.go('air');o.vy=5;o.vx=Math.sign(o.x-f.x)*2;o.y=Math.max(o.y,.03);G.ko(f,o)}}
  bolt(f,o,d){if(o.dead)return;const x=o.x;G.pjv('bolt',x,0,1,.26,1);fx.ring(x,.06,0,1.8,'#bcd8ff',.3,true);fx.sparks(x,.6,10,'#8ab8ff','#ffffff',7);fx.lt(x,1,'#8ab8ff',7);SND.p('hvy');G.shake(.12);if(this.b.w1&&o.wf&&o.wf.t>0){fx.flame(x,.6,0,22,.6,{w:.7,vy:5});fx.ring(x,.8,0,2.8,'#ff8a2a',.35);SND.p('fire');for(const e of f.foes())if(e!==o&&Math.abs(e.x-x)<2.6)this.hurt(f,e,d);d*=2}this.hurt(f,o,d)}
  heal(f,p){const h=f.max*p,a=Math.min(h,f.max-f.hp);f.hp+=a;if(this.b.w2&&h>a)this.sh=Math.min(f.max*.3,this.sh+h-a);for(let i=0;i<5;i++)fx.em(fx.spark,{x:f.x+R(-.4,.4),y:f.y+R(1.4),z:.2,vy:1.6,d:.6,s:.1,c:lin('#a8ffd0')})}
  hit(f,o,h,d){const n=f.mn||'',b=this.b;if(b.f1&&/^(l|ja)/.test(n))o.wf={t:3,v:this.v('f1')};if(b.p1&&/^s[123]$/.test(n)){const w=o.wp||(o.wp={k:0});if(!(w.an==f.an)){w.an=f.an;w.k=Math.min(3,(w.t>0?w.k:0)+1)}w.t=4;w.v=this.v('p1')*w.k}
    if(b.z1&&n!='ult'&&++this.n%5==0)this.bolt(f,o,this.v('z1'));if(b.z2&&/^s[123]$/.test(n)&&this.zan!==f.an){this.zan=f.an;for(const e of f.foes()){fx.sparks(e.x,e.y+1,8,'#8ab8ff','#ffffff',6);this.hurt(f,e,this.v('z2'))}SND.p('ctr')}
    if(b.m1&&f.combo&&f.combo%6==0)this.heal(f,this.v('m1'));if(b.z4)f.pw=Math.min(100,f.pw+h.dmg*.115*this.v('z4'));if(b.m3&&n=='hv'){o.slT=2;if(R()<this.v('m3')&&!o.air&&o.hp>0&&!o.boss_){o.fro=1;fx.ring(o.x,1,.1,1.6,'#bfeaff',.4);SND.p('ice')}}
    if(b.n2&&n=='hv')this.quake(f,o.x,this.v('n2'));if(b.h1&&n!='ult'&&R()<this.v('h1'))f.q.push({t:.16,f:()=>{if(o.hp>0&&!o.dead&&Math.abs(o.x-f.x)<4.5){fx.ring(o.x,o.y+1.1,.1,1.2,'#ffc53a',.22);SND.p('hit');this.hurt(f,o,d*.5);if(b.w3)this.quake(f,o.x,this.v('n2')*.6)}}})}
  quake(f,x,d){fx.ring(x,.06,0,3.4,'#ff8a5a',.4,true);fx.smoke(x,.08,6,.5);fx.debris(x,.06,7,map.fog[0]);G.shake(.25);SND.p('boom');for(const e of f.foes())if(Math.abs(e.x-x)<2.7&&e.y<1.2)this.hurt(f,e,d)}
  take(f,d){d*=1-Math.min(.5,this.v('n3'));if(this.sh>0){const a=Math.min(this.sh,d);this.sh-=a;d-=a;fx.ring(f.x,1.1,.2,1.2,'#d8c0ff',.25)}d=Math.round(d);if(this.b.p2&&f.lh&&!f.lh.dead&&d>4)this.hurt(f,f.lh,d*this.v('p2'));if(f.hp-d<=0&&(this.b.h2&&!this.r.u2||this.r.rv>0)){if(this.b.h2&&!this.r.u2)this.r.u2=1;else this.r.rv--;f.hp=d+Math.round(f.max*.35);f.inv=2;fx.lotus(f.x,2.6);fx.flame(f.x,.6,0,36,.7,{w:.8,vy:6});fx.ring(f.x,.06,0,5,'#ff5a7a',.6,true);G.flash('#ffd0d8',.6);G.slow(.3,.7);SND.p('gong');G.say('ยังไม่จบ','tri',900);for(const e of f.foes())if(Math.abs(e.x-f.x)<4){e.go('hurt');e.stun=.9;e.vx=Math.sign(e.x-f.x)*7;e.m=null;e.buf=[]}}return d}
  counter(f){if(this.b.z3)f.foes().forEach((e,i)=>f.q.push({t:.12+i*.08,f:()=>this.bolt(f,e,this.v('z3'))}))}
  dash(f){if(this.b.f3){for(let i=0;i<3;i++)this.zn.push({x:f.x+f.dd*i*.8,t:2.2,k:0});SND.p('fire')}if(this.b.h3)f.inv=Math.max(f.inv,.24)}
  kill(f,o){if(this.b.f2&&o.wf&&o.wf.t>0){const x=o.x;fx.lotus(x,1.5);fx.flame(x,.8,0,26,.6,{w:.6,vy:5});fx.ring(x,.8,0,3,'#ff7a2a',.4);SND.p('boom');G.shake(.3);const v=this.v('f2');f.q.push({t:.1,f:()=>{for(const e of f.foes())if(Math.abs(e.x-x)<3.2){e.wf=e.wf&&e.wf.t>0?e.wf:{t:1.5,v:this.v('f1')||14};this.hurt(f,e,v)}}})}if(this.b.g2){this.heal(f,this.v('g2'));f.pw=Math.min(100,f.pw+10)}}
  tick(f,dt){for(const z of this.zn){z.t-=dt;if(R()<.4)fx.flame(z.x+R(-.3,.3),.1,R(-.3,.3),1,.3,{vy:2.4})}this.zn=this.zn.filter(z=>z.t>0);if(this.sh>0&&R()<.12)fx.em(fx.spark,{x:f.x+R(-.5,.5),y:f.y+R(1.8),z:.2,vy:.4,d:.5,s:.08,c:lin('#d8c0ff')});this.dt+=dt;if(this.dt>=.5){this.dt-=.5;for(const o of f.foes()){const a=o.wf&&o.wf.t>0,p=o.wp&&o.wp.t>0,k=a&&p&&this.b.w4?2:1;if(a){o.wf.t-=.5;this.hurt(f,o,o.wf.v*k);fx.flame(o.x,o.y+1,.1,3,.3)}if(p&&!o.dead){o.wp.t-=.5;this.hurt(f,o,o.wp.v*k);fx.smoke(o.x,o.y+.9,1,.3,'#5af0a0',1)}if(!o.dead&&this.b.f3&&this.zn.some(z=>Math.abs(z.x-o.x)<.7)&&o.y<.6)this.hurt(f,o,this.v('f3'))}}
    if(this.b.g4){this.gt-=dt;if(this.gt<=0&&f.foes().length&&f.o&&!f.o.dead){this.gt=3;const q=Math.sign(f.o.x-f.x)||1;G.shoot(f,{k:'ghost',x:f.x-q*.5,y:1.9,vx:q*4,home:6,sp:9,life:1.6,r:.4,bn:this.v('g4'),h:{dmg:1,st:.2,kx:.4,p:.3,echo:1}})}}}
}
PJG.bolt=()=>{const g=new GB();let x=0,y=9;for(let i=0;i<8;i++){const X=i==7?0:(i%2?.32:-.3)*(.6+sr()*.7),Y=y-9/8;tube(g,[x,y,0],[X,Y,0],.1,.09,i%2?'#ffffff':'#bcd8ff',4);if(i%3==1)tube(g,[X,Y,0],[X+.7*(i%2?1:-1),Y-.8,.1],.05,.01,'#8ab8ff',4);x=X;y=Y}return g};
PVR.bolt=(m,p,u)=>{m.position.set(p.x,0,.05);const k=(1-u)*(.7+.6*R());m.scale.set(k*1.6,1,k*1.6);m.rotation.y=Math.floor(u*5)*1.9};
// ---------- hooks
{const P=Fighter.prototype,S0=P.strike,D0=P.dmg,T0=P.start;
 P.strike=function(o,h){const B=this.B;if(o.B)o.lh=this;if(!B)return S0.call(this,o,h);if(h.pj&&h.pj.bn){if(o.inv>0||o.dead||o.st=='down')return false;SND.p('hit');fx.ring(o.x,o.y+1,0,1.2,'#3fe0a0',.25);B.hurt(this,o,h.pj.bn);return true}const hp=o.hp,m=B.mul(this,o,h),r=S0.call(this,o,m==1?h:{...h,dmg:h.dmg*m,pj:h.pj});if(r&&o.hp<hp&&!h.echo&&o.st!='block')B.hit(this,o,h,hp-o.hp);return r};
 P.dmg=function(d,c){return D0.call(this,this.B&&!G.train?this.B.take(this,d):d,c)};
 P.start=function(n){T0.call(this,n);if(this.B&&this.B.b.p3&&this.cd[n]>0)this.cd[n]*=1-Math.min(.6,this.B.v('p3'))};
 const C0=G.counter;G.counter=function(d,a){C0.call(this,d,a);if(d.B)d.B.counter(d)};const Q0=G.dash;G.dash=function(f,d){const k=f.free&&!f.air&&!G.lock;Q0.call(this,f,d);if(k&&f.B)f.B.dash(f)}}
// three different offers; what you own can come back stronger
function boonRoll(run,min=0,rnd=Math.random){const B=run.b,own=Object.keys(B),up=(PRO.d.we.up||{}).rar||0,L=[];const pool=Object.keys(BNS).filter(k=>{const q=BNS[k],mx=q.mx||3;if(B[k]&&B[k][0]>=mx)return false;if(q.nd)return q.nd.every(n=>B[n])&&!B[k];return true});const w=k=>BNS[k].nd?5:B[k]?1.5:own.some(o=>BNS[o].s==BNS[k].s)?1.35:1;
  while(L.length<3&&pool.length){let t=0;for(const k of pool)t+=w(k);let r=rnd()*t,k=pool[0];for(const q of pool){r-=w(q);if(r<=0){k=q;break}}pool.splice(pool.indexOf(k),1);const u=rnd(),p2=.05+up*.02+run.i*.006,p1=.24+up*.06+run.i*.012;let q=u<p2?2:u<p1+p2?1:0;q=Math.max(q,min,BNS[k].r||0,B[k]?B[k][1]:0);L.push([k,q])}return L}
function boonTake(run,k,q){const b=run.b[k];run.b[k]=b?[b[0]+1,Math.max(b[1],q)]:[1,q]}
