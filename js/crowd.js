// Company for quiet hours. When nobody is waiting, one of these takes the seat across; the same names live on the boards, and move.
// Every phone works them out from the clock alone, so everybody sees the same table without a server.
// Rules: a person always comes first; they never pass what a machine can teach (BOTCAP); prizes are settled in rank.js and season.js,
// which do not know these names. The house rules (legal.js) say that they exist.
const RIV={N:88,T0:Date.UTC(2026,11,20)-7*36e5,
 A:'น้องแมว,เจ้าเข้ม,มะม่วงดอง,ปลาทูนึ่ง,ไก่ทอดน้ำปลา,หมูกรอบ99,ข้าวมันไก่,ส้มตำปูปลาร้า,เต้าหู้ไข่,กะเพราไข่ดาว,ลุงหนวด,ป้าสมศรี,พี่บิ๊ก,ไอ้ต้นปากซอย,เด็กวัด,เจ๊หมวย,น้าแดง,ตี๋น้อย,เบียร์วุ้น,โอมเพี้ยง,สายลุย,นอนน้อย,ตื่นสาย,ขอโทษมือลั่น,เน็ตหอพัก,แบตจะหมด,กดผิดปุ่ม,แพ้ไม่เป็น,แพ้ทุกวัน,ชนะบ้างเถอะ,มือใหม่ครับ,อย่าตีแรง,พ่อเรียกแล้ว,แม่ให้เลิก,โดดเรียนมา,แอบเล่นอยู่,หลับคาจอ,ฝนตกอีกแล้ว,พระจันทร์ยิ้ม,เมฆหมอก,ดาวเหนือ,ตะวันฉาย,ก้อนหิน,ใบไม้,สายฟ้าฟาด,เงาดำ,มังกรหลับ,เสือซุ่ม,หมาป่าเหงา,จิ้งจอกขาว,กระต่ายบ้า,แรดน้อย,เต่าซิ่ง,งูเห่า,นกฮูกราตรี,ปูเป้,มิ้นท์,บอส,ฟลุ๊ค,แบงค์,กันต์,ภูมิ,ปอนด์,ไอซ์,เจมส์,นนท์,ฟ้าใส,พลอย,แพรว,ใบเตย,ครีม,มายด์'.split(','),
 B:'xXKenXx,NoobMaster,Zer0,Mr.Pond,KnightTH,ByeBye,Shadow,Tonkla,PunPun,JJ_za,BankZa,MaxPro,iceZaa,Nine9,Toei,FahSai,Kaow,Best007,Arm.TH,Golf,Peach,TeeRak,Boat,NutZ,OatOat,Fluke,Mos,Ohm,Tar,Win,Earth_,Mix,Benz,Gun,Nueng,SaiMai,Moo,Kitty,Rabbit,Lazy,Sleepy,GGWP,EZ,LagLag,OneHit,Combo,Rush,Tilt,AFK,Random'.split(','),
 // small numbers from words; the same everywhere
 h(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;h=Math.imul(h,3266489917);return(h^h>>>16)>>>0},
 r(...a){return this.h(a.join('|'))/4294967296},
 get L(){if(this.l_)return this.l_;const L=[],u=new Set(),C=ORDER.filter(c=>INFO[c]&&CH[c]&&!SOLO_[c]&&c!='lubu'&&c!='zhao'&&c!='hua'),tl=['','','','1','2','7','99','007','_TH','zZ','55','64','x','YT','.exe','88','2k','จ้า','ครับ','นะ','คนเดิม'];
  for(let i=0;L.length<this.N;i++){const k=this.r('k',i),P=k<.58?this.A:this.B,w=P[Math.floor(this.r('w',i)*P.length)],z=this.r('z',i);let n;if(k>.93){n='';const V='กดบปมนสหวจชทพรล',U='าิีุูโเ';const m=3+Math.floor(z*3);for(let j=0;j<m;j++){const a=V[Math.floor(this.r('a',i,j)*V.length)],b=U[Math.floor(this.r('b',i,j)*U.length)];n+=b=='โ'||b=='เ'?b+a:a+b}}else {const e=tl[Math.floor(z*tl.length)];n=w+(w.length+e.length>12?'':e)};n=NET.clean(n);if(u.has(n))continue;u.add(n);
   const c=C[Math.floor(this.r('c',i)*C.length)],c2=C[Math.floor(this.r('d',i)*C.length)],q=this.r('q',i);L.push({i:L.length,n,c,c2:c2==c?C[(C.indexOf(c)+1)%C.length]:c2,s:this.r('s',i)<.5?0:1+Math.floor(this.r('t',i)*4),q:Math.round(120+760*Math.pow(q,.9)),v:.25+.75*this.r('v',i),g:this.r('g',i)})}return this.l_=L},
 // how awake the country is, by the hour
 W:[.35,.2,.1,.05,.03,.03,.08,.2,.25,.3,.35,.45,.6,.5,.45,.5,.65,.8,.95,1,1,1,.85,.6],
 // ---------- the ladder: every bot has really "played" its season, one match at a time
 sea(T,k){const S=T.d.s,a=S==1?this.T0:T.end_(S-1),t=now(),H=Math.floor((t-a)/36e5),key=k+S;let m=this.m_||(this.m_={});m=m[key]||(m[key]={h:0,R:this.L.map(b=>({r:Math.floor((S>1?.42*b.q:.15*b.q)*this.r('st',key,b.i)),w:0,l:0}))});
  const step=(R_,h,lim)=>{const hr=(h+Math.round((a+7*36e5)/36e5))%24,up=clamp(.42+.58*h/576,.42,1);for(const b of this.L){const s=R_[b.i],n=Math.floor(this.W[(hr+24)%24]*b.v*(k=='l'?1.5:.9)*this.r('n',key,b.i,h)*2.3);for(let g=0;g<n;g++){if(lim>=0&&this.r('m',key,b.i,h,g)>=lim)continue;const p=clamp(.5+(b.q*up-s.r)/520,.12,.88),win=this.r('p',key,b.i,h,g)<p,t0=Math.floor(s.r/300);if(win){s.r=Math.min(BOTCAP-Math.floor(b.g*60),s.r+18+Math.floor(this.r('+',key,b.i,h,g)*14));s.w++}else{const v=t0==0?0:10+Math.floor(this.r('-',key,b.i,h,g)*12);s.r=Math.max(t0*300,s.r-v);s.l++}}}};
  while(m.h<H){step(m.R,m.h,-1);m.h++}const R_=m.R.map(s=>({...s}));step(R_,H,(t-a)/36e5-H);return this.L.map(b=>({b,...R_[b.i]})).filter(s=>s.w+s.l)},
 // ---------- today
 day(k){const t=now(),D=DAYH(t),lo=(D*86400-25200)*1e3,m=(t-lo)/6e4,out=[];for(const b of this.L){if(this.r('on',D,b.i)>.35+.6*b.v)continue;let v=0;
   if(k=='city')v=Math.round(100*(1+Math.floor(b.g*b.g*6))+14+b.g*40+(D-Math.floor((this.T0/1e3+25200)/86400)+m/1440*(this.r('cz',D,b.i)<.6?1:0))*(1.2+4.2*b.v));
   else{const n=1+Math.floor(this.r('sn',D,b.i)*3.2*b.v);let mi=0;for(let j=0;j<n;j++){let h=0,x=this.r('sh',D,b.i,j)*this.W.reduce((a,c)=>a+c,0);while(h<23&&(x-=this.W[h])>0)h++;const s=h*60+this.r('sm',D,b.i,j)*60,l=8+this.r('sl',D,b.i,j)*this.r('s2',D,b.i,j)*120*b.v+10*b.v;mi+=clamp(m-s,0,Math.min(l,1440-s));
     if(k=='win'){const g=Math.floor(l/22);for(let q=0;q<g;q++)if(m>s+(q+1)*18&&this.r('dw',D,b.i,j,q)<.28+.3*b.q/900)v++}}if(k=='time')v=Math.floor(mi)}
   if(v>0)out.push({b,r:v})}return out},
 // ---------- woven into what the relays sent. People keep the higher seat on a tie
 mix(d){if(!d||d.off)return d;const put=(k,F,n,tot)=>{const real=(d[k]||[]).map(e=>({...e})),nm=new Set(real.map(e=>ACC.lc(e.n)));for(const f in FR.L())nm.add(ACC.lc((FR.L()[f]||{}).n));if(RANK.name())nm.add(ACC.lc(RANK.name()));const B=F.filter(s=>!nm.has(ACC.lc(s.b.n))).map(s=>({n:s.b.n,ch:s.b.c,v:s.r,bt:1})),all=[...real,...B].sort((a,b)=>b.v-a.v||(a.bt|0)-(b.bt|0)),i=all.findIndex(e=>e.me);d[k]=all.slice(0,n);d.my=d.my||{};if(i>=0)d.my[k]=i+1;return B.length};
  if(d.lad){const two=bk=='lad2',c=put('lad',this.sea(two?LD2:LD,two?'t':'l'),20);d.all=(d.all|0)+c}else{const a=d.all|0;let c=0;for(const k of['win','city','time'])c=Math.max(c,put(k,this.day(k),10));d.all=a+c}return d},
 // ---------- somebody sits down across from you
 pick(T,k,n,no=[]){const r=T.d.rp,F=this.sea(T,k),U=this.met||(this.met=[]),L=F.filter(s=>!no.includes(s.b.i)).map(s=>[Math.abs(s.r-r)+R(110)+(U.includes(s.b.i)?260:0),s]).sort((a,b)=>a[0]-b[0]).slice(0,n).map(a=>a[1]);for(const s of L)U.unshift(s.b.i);U.length=Math.min(U.length,14);return L.map(s=>({...s.b,r:s.r}))},
 ok(T){return T.d.rp<BOTCAP},
 sk(b){const i=b.s;return i&&SKINS[b.c][i]&&!SKINS[b.c][i].rank&&!SKINS[b.c][i].kit&&!SKINS[b.c][i].ck&&i<5?i:0},
 mine(){return NET.clean(ACC.name||cfg.nick||'')},
 // one against one
 one(){const g=this.pick(LD,'l',1)[0],me=NET.me.n||this.mine();QM.end();NET.close();LD.live=null;G.rkb=0;if(CUT.on)CUT.stop();closeSheet();G.names=null;SND.p('gong');toast('เจอคู่แล้ว!');NTF_('เจอคู่แล้ว','กลับมาที่เกมเร็ว กำลังจะเริ่ม','qm');
  BAN.bot(()=>{const c=BAN.foe||g.c,s=c==g.c?this.sk(g):0,rp=LD.d.rp,o=[cfg.lv,cfg.map,cfg.foe,cfg.tm,cfg.mode];if(!PRO.has(cfg.me)){cfg.me='lian';sel()}G.nr='';G.ev=0;G.gh=null;G.mi=0;cfg.mode='vs';cfg.tm=0;cfg.lv=g.r<200?0:g.r<600?1:2;cfg.map=Math.floor(R(MAPS.length));setMap(cfg.map);PV2=c;G.nx_=[me,g.n];G.nr_={r:g.r};try{G.startMatch(null,[PRO.skinOf(cfg.me),SKINS[c][s]])}finally{G.nx_=null}[cfg.lv,cfg.map,cfg.foe,cfg.tm,cfg.mode]=o;save();const f=G.f[1];f.lvd=clamp(.68+g.r/900*.42+(g.v-.6)*.12,.66,1.12);if(MTT[c]&&g.g>.3)MA.wear(f,[1+Math.floor(g.g*2.9),0,0]);G.rkb=1;G.gbF=G.f;LD.begin({bot:1,gb:1,r:g.r});hud(1);if(R()<.4)setTimeout(()=>G.gb&&G.f&&G.f[1]===f&&/play|intro/.test(G.state)&&EM.show(f,[0,4,0][Math.floor(R(3))]),4200+R(3500))},g)},
 // two against two: a partner and a pair, all from the same crowd
 two(){const T=LD2,P3=this.pick(T,'t',3),me=NET.me.n||this.mine();Q2.end();NET.close();closeSheet();SND.p('gong');toast('ครบแล้ว กำลังเข้าสนาม');if(!PRO.has(cfg.me)){cfg.me='lian';sel()}G.nr='';G.ev=0;G.gh=null;G.mi=0;G.names=null;const l=cfg.lv,m=cfg.map,rp=T.d.rp,u=[cfg.me],C=[...new Set(this.L.map(b=>b.c))],P=[{c:cfg.me,s:PRO.idx(cfg.me),n:me}];for(const g of P3){const c=[g.c,g.c2,...C].find(c=>!u.includes(c));u.push(c);P.push({c,s:c==g.c?this.sk(g):0,b:1,n:g.n})}cfg.lv=rp<200?0:rp<600?1:2;cfg.map=Math.floor(R(MAPS.length));new TeamFight(P);G.f.forEach(f=>{if(f.team!=G.me.team)f.lvd=clamp(.62+rp/900*.38,.62,1)});cfg.lv=l;cfg.map=m;save();G.names=P.map(p=>p.n);LD.live=null;G.rkb=2;G.gbF=G.f;const E=[1,3].map(i=>P3[i-1].r);LD2.begin({bot:1,gb:1,r:(E[0]+E[1])/2});LD.out=null;hud(1)},
 // the button on the result card looks for the next one
 next(){const two=G.rkb==2;$('.quit').click();setTimeout(()=>two?Q2.solo():QM.start(),30)}
};
Object.defineProperty(G,'gb',{get(){return!!(this.rkb&&this.gbF&&this.gbF===this.f)},configurable:true});
{// people first: the wait passes both rooms before anybody else is called in, and nobody is called in over a fight
 const t=QM.tick,s=QM.start;QM.start=function(){this.bt=17+Math.floor(R(12));return s.apply(this,arguments)};
 QM.tick=function(){t.call(this);if(!this.on||this.t<this.bt||G.state!='title'||CITY.on||CUT.on||!RIV.ok(LD)||NET.cs.size||NET.on||!this.hosting&&this.t<this.bt+6)return;RIV.one()};
 const q=Q2.tick,o=Q2.solo;Q2.solo=function(){this.bt=20+Math.floor(R(13));return o.apply(this,arguments)};
 Q2.tick=function(){if(this.on&&this.o.r=='s'&&G.state=='title'&&!this.go_&&!NET.cs.size&&this.n()<=1&&this.t+1>=this.bt&&(this.hosting||this.t>this.bt+6)&&!(NET.on&&!NET.host)&&RIV.ok(LD2)){RIV.two();return}return q.call(this)};
 // an online quest is an online quest, whoever was awake
 const r=result;result=function(w){const g=G.gb&&!TN.run&&!NET.on,me=g&&(G.tm?w.team==G.me.team:w===G.me);if(me)QU.hit('net');r.apply(this,arguments);setTimeout(()=>{if(G.state=='result')$('#again').textContent=g?'หาคู่ต่อ':'สู้อีกครั้ง'},1510)}}
