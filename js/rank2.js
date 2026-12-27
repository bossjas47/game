// The ladder for two against two: its own points, its own season board. Come alone or hand in hand with a friend.
// Waiting rooms are ordinary four-seat rooms behind a few well-known numbers. Whoever finds a door shut knocks on it; whoever finds none opens one.
const LD2=Object.create(LD);let ldT=1;
{const o={F:'l2',tg:'bualf-ld2-',J:[[1,2,4,7,12],[1,2,3,4,7]],RW:[null,{j:3,k:2},{j:5,k:3},{j:8,k:6},{j:15,k:10}],live:null,out:null,last:'',at:0,ca:0,pt:0};for(const k in o)Object.defineProperty(LD2,k,{value:o[k],writable:true,configurable:true})}
const Q2={on:0,SL:4,o:{},H:[],pk:{},
 room(s){return'0500'+s},key(){return Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>b.toString(16).padStart(2,'0')).join('')},
 can(){if(NET.ok()&&navigator.onLine!==false)return true;toast('ออนไลน์ไม่ได้ตอนนี้ ลงแรงก์กับบอทไปก่อน');this.bot();return false},
 me(){const n=NET.clean(ACC.name||cfg.nick||'');NET.me.n=n=='ผู้เล่น'?'ผู้เล่น'+(10+Math.floor(R(90))):n;NET.me.c=PRO.has(cfg.me)?cfg.me:'lian';NET.me.s=PRO.idx(NET.me.c)},
 // ---- alone, or as the one who leads a pair
 solo(){if(this.on||!this.can())return;if(QM.on)QM.cancel();this.me();this.up({r:'s'});netPreview();this.scan(1)},
 up(o){this.o=o;this.on=1;this.t=0;this.t1=0;this.hosting=this.go_=this.pty=0;this.H=[];this.w=o.r=='s'?'':'กำลังพาเพื่อนไปด้วยกัน';BR.want=CO.want=0;G.names=null;clearInterval(this.iv);this.iv=setInterval(()=>this.tick(),1000);this.draw()},
 // from a room with exactly one friend in it
 pair(){const q=[...NET.cs.values()].find(q=>q.seat>=0);if(!q||!NET.host||!NET.tm||NET.r2||NET.P.filter(Boolean).length!=2)return;const tk=this.key(),me={...NET.me};NET.to(q,{k:'mv',t:tk});NET.cs.clear();setTimeout(()=>{if(!this.on||this.o.tk!=tk)return;NET.close();Object.assign(NET.me,me);this.draw()},700);this.up({r:'l',tk});
  const L=this.L=new Peer(NET.pre+'p'+tk,NET.opts());L.on('connection',c=>c.on('open',()=>{if(this.ln||!this.on){c.close();return}this.ln=c;this.wire(c);setTimeout(()=>this.on&&this.o.tk==tk&&this.scan(1),500)}));L.on('error',()=>{});this.lt=setTimeout(()=>{if(this.on&&!this.ln)this.stop('ต่อกับเพื่อนไม่ได้ ลองใหม่อีกครั้ง')},16000)},
 // the friend lets go of the old room and waits to be told where to come
 follow(tk){if(!/^[0-9a-f]{12}$/.test(tk)||G.state!='title'||!NET.guest||!NET.tm||NET.r2)return;const me={...NET.me};NET.close();Object.assign(NET.me,me);this.up({r:'f',tk});netPreview();let n=0;const L=this.L=new Peer(undefined,NET.opts()),go=()=>{if(!this.on||this.ln||this.L!==L)return;if(++n>8){this.stop('ต่อกับเพื่อนไม่ได้');return}const c=L.connect(NET.pre+'p'+tk,{label:'l',reliable:true,serialization:'json'});c.on('open',()=>{if(this.ln)return;this.ln=c;this.wire(c)})};L.on('open',go);L.on('error',e=>{if(e.type=='peer-unavailable')setTimeout(go,1500)});this.lt=setTimeout(()=>{if(this.on&&!this.ln)this.stop('ต่อกับเพื่อนไม่ได้')},18000)},
 wire(c){clearTimeout(this.lt);c.on('data',d=>{if(!d||!this.on||c!==this.ln)return;if(d.k=='x')this.stop('เพื่อนเลิกหาคู่แล้ว',1);else if(this.o.r=='f'){if(d.k=='go'&&/^0500\d$/.test(d.c)){this.go_=0;NET.join(d.c,()=>this.on&&this.say({k:'no'}),1);this.draw()}else if(d.k=='bk'){NET.close();this.draw()}}else if(d.k=='no')this.re()});c.on('close',()=>{if(this.on&&c===this.ln)this.stop('เพื่อนหลุดไปแล้ว',1)})},
 say(d){try{this.ln&&this.ln.open&&this.ln.send(d)}catch(e){}},
 // ---- find a room with people in it, or become one
 scan(s){if(!this.on||this.o.r=='f')return;const g=this.g=(this.g||0)+1,ok=()=>this.on&&g==this.g;if(s>this.SL){this.bad=(this.bad||0)+1;setTimeout(()=>ok()&&this.scan(1),2500);return}this.s=s;NET.map=Math.floor(R(MAPS.length));
  NET.create(1,{code:this.room(s),cb:o=>{if(!ok())return;if(o){NET.r2=NET.qk=1;NET.rl=0;this.hosting=1;this.H=[];this.pty=0;this.t1=this.t;this.rt=this.t+12+Math.floor(R(9));if(this.o.r=='l'){this.pty=1;this.H.push({i:2,tk:this.o.tk,t:this.t+14});this.say({k:'go',c:this.room(s)})}this.draw();return}setTimeout(()=>ok()&&NET.join(this.room(s),()=>ok()&&setTimeout(()=>ok()&&this.scan(s+1),60),1),30)}})},
 re(){if(!this.on)return;NET.close();this.hosting=this.go_=0;this.draw();if(this.o.r=='f'){this.say({k:'no'});return}this.say({k:'bk'});this.g++;const g=this.g;setTimeout(()=>this.on&&this.g==g&&this.scan(1),700+R(900))},
 hi_(){return this.on?{q2:1,...(this.o.tk?{tk:this.o.tk,ld:this.o.r=='l'?1:0}:{})}:{}},
 // the one who keeps the door decides who stands with whom: friends together, strangers across
 hi(d,q){if(q.seat>=0)return;const no=()=>{NET.to(q,{k:'full',s:0});setTimeout(()=>{if(q.seat<0&&NET.cs.get(q.id)===q)NET.drop(q)},400)};if(!this.on||!this.hosting||this.go_||!d.q2||G.state!='title'||SHUN_.has(SHUN_.of(d.u)))return no();const tk=/^[0-9a-f]{12}$/.test(d.tk)?d.tk:'',H=this.H,fr=i=>!NET.P[i]&&!H.some(h=>h.i==i);let i=-1;
  if(tk&&!d.ld){const h=H.find(h=>h.tk==tk);if(!h)return no();i=h.i;this.H=H.filter(x=>x!==h)}
  else if(tk){if(!fr(1)||!fr(3)){const L=[...NET.cs.values()].filter(q=>q.seat>=0);if(this.pty||H.length||L.length!=1||!fr(2))return no();const o=L[0];NET.P[2]=NET.P[o.seat];NET.P[o.seat]=null;o.seat=2}i=1;this.H.push({i:3,tk,t:this.t+14});this.pty=1}
  else i=[1,2,3].find(fr)??-1;
  if(i<0)return no();q.seat=i;NET.P[i]=NET.man(d);NET.on=1;this.t1=this.t;NET.lob();NET.beat();SND.p('ok');this.draw();if(NET.P.every(Boolean))this.start(1500)},
 start(w){if(this.go_)return;this.go_=1;this.draw();setTimeout(()=>{if(!this.on||!this.hosting)return;if(w&&!NET.P.every(Boolean)){this.go_=0;return}NET.start()},w)},
 n(){return NET.P.filter(Boolean).length},
 tick(){if(!this.on)return;this.t++;if(G.state!='title'){this.end();return}if(this.hosting&&!this.go_){const n=this.n(),p=this.H.length;this.H=this.H.filter(h=>h.t>this.t);if(p&&!this.H.length&&this.o.r=='l'&&n==1){this.re();return}const w=this.t-this.t1,solo=this.o.r=='s';
   if(n==1&&solo){if(this.t>=45){this.end();NET.close();toast('ยังไม่มีใครตอนนี้ ลงแรงก์กับบอทไปก่อน');this.bot();return}if(this.s>1&&this.t>=this.rt){this.hosting=0;this.scan(1);return}}
   else if(n>1&&!this.H.length&&w>=(n==2&&!solo?35:22)){this.start(0);return}}this.draw(1)},
 // ---- the waiting screen
 draw(q){if(!this.on)return;if(!q||$('#s-net').dataset.l!='q'){this.lb('q');const b=$('#nRk');if(b)b.hidden=true;$('#qBot').hidden=this.o.r!='s'}const t=this.t;$('#qT').textContent=`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;$('#qp').hidden=true;const n=this.n(),in_=NET.on||this.hosting;$('#qH').textContent=this.go_||n==4?'ครบแล้ว กำลังเข้าสนาม':in_&&n>1?`มาแล้ว ${n} จาก 4 คน${t-this.t1>8?' ถ้าไม่ครบจะเติมบอทให้':''}`:this.w&&!in_?this.w:'กำลังหาคู่แรงก์ 2v2';NET.on&&!NET.host&&n==4&&(this.t1=t)},
 end(k){const on=this.on;this.on=this.hosting=this.go_=0;this.g=(this.g||0)+1;clearInterval(this.iv);clearTimeout(this.lt);const c=this.ln,L=this.L;this.ln=this.L=null;if(on&&!k&&c)try{c.send({k:'x'})}catch(e){}setTimeout(()=>{try{L&&L.destroy()}catch(e){}},400);$('#qBot').hidden=false},
 cancel(){if(!this.on)return;this.end();NET.close()},
 stop(t,k){this.end(k);NET.close();G.names=null;G.mi=0;ladScr(2);toast(t)},
 // ---- a ranked fight begins: who stands across, and whose signature counts
 fight(d){const h=NET.host&&NET.peer;this.end(1);if(h){const p=NET.peer;p.qd=1;setTimeout(()=>{try{p.disconnect()}catch(e){}},1200)}closeSheet();const m=G.mi%2,E=[0,1,2,3].filter(i=>i%2!=m&&!d.P[i].b),r=E.map(i=>clamp(d.P[i].r|0,0,9999));LD.live=null;LD2.begin({net:1,bot:E.length?0:1,r:E.length?r.reduce((a,b)=>a+b,0)/E.length:LD2.d.rp,us:E.map(i=>(NET.P[i]||{}).u).filter(Boolean)});this.E=E;this.pk={};this.won=0;const id=NET.mid;setTimeout(()=>NET.mid==id&&this.card(1),900)},
 async card(a){if(!RANK.ok()||!NET.on||!NET.r2)return;const k=await RANK.key();NET.send({k:'r2',t:'pk',i:NET.si,p:k.pub,a})},
 async net(d,q){if(!NET.r2||!NET.tm)return;if(q){d={...d,i:q.seat};for(const z of NET.cs.values())if(z!==q&&z.seat>=0)NET.to(z,d)}const i=d.i|0;if(i<0||i>3||i==NET.si)return;if(d.t=='pk'){if(!/^[0-9a-f]{64}$/.test(d.p))return;this.pk[i]=d.p;if(d.a)this.card(0);return}
  if(d.t!='rc'||(d.o|0)!=NET.si||!this.won||!(this.E||[]).includes(i)||!this.pk[i])return;const m=NET.mid.slice(0,9)+i+NET.si,me=await RANK.key(),D=DAYH(now()),r=[m,this.pk[i],String(d.s)];if(d.m===m&&await RANK.good(r,D,me.pub)){LD2.rcp(r,D);LD2.post()}},
 // the ones who lost sign for the ones who won
 async sign(){if(!RANK.ok()||!NET.on||!NET.r2)return;const me=await RANK.key(),D=DAYH(now());for(const j of this.E||[]){const w=this.pk[j];if(!w||w==me.pub)continue;const m=NET.mid.slice(0,9)+NET.si+j;NET.send({k:'r2',t:'rc',i:NET.si,o:j,m,s:SYNC.hex(SCH.sign(SYNC.un(await RANK.msg(m,D,w,me.pub)),SYNC.un(me.sk)))})}},
 // ---- three machines to practise on; points stop short of the high tiers
 bot(){if(this.on)this.cancel();if(!PRO.has(cfg.me)){cfg.me='lian';sel()}G.nr='';G.ev=0;G.gh=null;G.mi=0;G.names=null;const l=cfg.lv,m=cfg.map,rp=LD2.d.rp,u=[cfg.me],P=[{c:cfg.me,s:PRO.idx(cfg.me)}];while(P.length<4){const A=ORDER.filter(c=>!u.includes(c)&&c!='hua'&&c!='lubu'&&c!='zhao'&&!SOLO_[c]),c=A[Math.floor(R(A.length))];u.push(c);P.push({c,s:0,b:1})}closeSheet();cfg.lv=rp<200?0:rp<600?1:2;cfg.map=Math.floor(R(MAPS.length));new TeamFight(P);G.f.forEach(f=>{if(f.team!=G.me.team)f.lvd=clamp(.62+rp/900*.38,.62,1)});cfg.lv=l;cfg.map=m;save();LD.live=null;G.rkb=2;LD2.begin({bot:1,r:rp});LD.out=null},
 // ---- bring somebody
 ask(){if(!this.can())return;const L=FR.L(),K=Object.keys(L).filter(f=>L[f].st=='ok'&&FR.on(f));sheet('q2','ลงแรงก์กับเพื่อน',`<p class="note">เข้าห้องเดียวกันก่อน แล้วกด ลงแรงก์คู่ ในห้อง</p>${K.length?`<ul class="ql">${K.map(f=>`<li><div><b>${MAIL.E(L[f].n)}</b><span>ออนไลน์อยู่</span></div><button data-la="f${f}">ชวน</button></li>`).join('')}</ul>`:''}<button class="cta" data-la="nw">เปิดห้องแล้วบอกเลขเพื่อน</button>`)},
 open(f){closeSheet();CO.want=BR.want=0;this.me();this.pf=f||'';NET.map=cfg.map;NET.create(1)}
};
{const en=LD.end,qt=LD.quit,lf=LD.left,bo=LD.boot,set=(o,k,v)=>Object.defineProperty(o,k,{value:v,writable:true,configurable:true});
 set(LD2,'end',function(w){const o=this.live;const r=en.call(this,w);if(o&&o.net&&r&&NET.on&&NET.r2){Q2.won=w?1:0;if(!w)Q2.sign().catch(()=>{})}return r});set(LD2,'quit',qt);set(LD2,'left',lf);set(LD2,'boot',bo);
 // the old calls reach whichever ladder is being climbed
 LD.end=function(w){if(!this.live){this.out=null;if(LD2.live){this.out=LD2.end(w);return this.out}}return en.call(this,w)};
 LD.quit=function(){if(!this.live&&LD2.live){LD2.quit();return}return qt.call(this)};
 LD.left=function(b){if(!this.live&&LD2.live){LD2.left(b&&(NET.hs|0)%2!=G.mi%2);return}return lf.call(this,b)};
 LD.boot=function(){bo.call(this);bo.call(LD2)};
 const sm=G.startMatch;G.startMatch=function(...a){LD2.live=null;return sm.apply(this,a)};
 const bg=NET.begin,hc=NET.hctl,gc=NET.gctl,lo=NET.lost,cl=NET.close,mo=NET.move;
 NET.begin=function(d){LD.out=null;LD2.live=null;if(d.tm)G.rkb=0;const r=this.r2&&d.tm&&!d.br&&!this.wt;bg.call(this,d);if(r)Q2.fight(d)};
 NET.hctl=function(d,q){if(d.k=='hi'&&this.r2){Q2.hi(d,q);return}if(d.k=='r2'){if(q.seat>=0)Q2.net(d,q);return}return hc.call(this,d,q)};
 NET.gctl=function(d){if(!this.wt){if(d.k=='r2'){Q2.net(d);return}if(d.k=='mv'){Q2.follow(d.t);return}}return gc.call(this,d)};
 NET.lost=function(b){if(Q2.on&&G.state=='title'&&!this.jcb&&!this.wt&&this.peer){Q2.re();return}return lo.call(this,b)};
 NET.close=function(){LD2.live=null;return cl.call(this)};
 NET.move=function(q,i){if(this.r2)return;return mo.call(this,q,i)};
 const lb=lobby;Q2.lb=(...a)=>lb(...a);lobby=function(s,m){if(Q2.on&&s!='q'){if(s=='room'&&NET.guest&&Q2.o.r=='l'&&Q2.sg!=Q2.g+NET.code){Q2.sg=Q2.g+NET.code;Q2.say({k:'go',c:NET.code})}Q2.draw();return}lb(s,m);let b=$('#nRk');if(!b){b=document.createElement('button');b.id='nRk';b.className='cta gold';b.textContent='ลงแรงก์คู่';($('#s-net .shr')||$('#nStart')).after(b);b.addEventListener('click',()=>{SND.init();SND.p('ok');Q2.pair()})}b.hidden=!(s=='room'&&NET.tm&&!NET.br&&!NET.r2&&NET.host&&NET.P.filter(Boolean).length==2);
  if(s=='room'&&Q2.pf&&NET.host&&NET.tm){const f=Q2.pf;Q2.pf='';if(FR.send(f,{k:'inv',r:NET.code}))$('#netMsg').textContent='ส่งคำชวนไปให้ '+(FR.L()[f]||{}).n+' แล้ว รอเพื่อนกดรับ'}};
 const qb=QM.bot,qs=QM.start,h=hub;QM.bot=function(){if(Q2.on||G.rkb==2){Q2.bot();return}return qb.call(this)};QM.start=function(){Q2.cancel();return qs.call(this)};hub=function(){Q2.cancel();h()}}
