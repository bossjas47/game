// The special arena: a rule that changes every Monday, one challenge that is the same for everybody, and the screen that holds the extra modes.
const WK={no:(t=now())=>Math.floor((Math.floor((t+7*36e5)/864e5)+3)/7),end:w=>((w+1)*7-3)*864e5-7*36e5,left(){return dur((this.end(this.no())-now())/1000).replace(/ \d+ วิ$/,'')},day:()=>{const s=(WK.end(WK.no())-now())/864e5;return s>1?Math.floor(s)+' วัน':WK.left()}};
// ---------- rules. Each one bends the same fight in a different way and applies to both sides alike
const RULE={
 moon:{n:'แรงดึงดูดหาย',d:'กระโดดสูงลิ่ว ตกช้า ใครโดนเสยลอยนานกว่าเดิม',c:'#a8b8ff',i:'<path d="M22 20A11 11 0 1 1 13 5a9 9 0 0 0 9 15zM25 13V4M21 8l4-4 4 4"/>'},
 rapid:{n:'สกิลไม่มีพัก',d:'คูลดาวน์ทุกสกิลเร็วขึ้นสี่เท่า ซัดได้ไม่หยุด',c:'#5ad8ff',i:'<path d="M16 5a11 11 0 1 1-9 5M7 4v6h6M16 10v7l5 3"/>'},
 rage:{n:'เกจเดือด',d:'เกจขึ้นเองตลอด อวตารออกได้ทุกยก',c:'#ff8a2a',i:'<path d="M10 28c-5-4-5-10 0-15 1 3 2 3 3 1-1-5 1-8 4-11 0 5 7 8 7 15 0 5-3 8-6 10 1-4-1-6-3-8-1 3-5 4-5 8z"/>'},
 glass:{n:'กายแก้ว',d:'ทุกหมัดแรงขึ้นสองเท่า พลาดทีเดียวอาจจบ',c:'#c8f0ff',i:'<path d="M7 5h18l-7 12v9M11 27h12M7 5l9 6 9-6M13 17l5-3"/>'},
 giant:{n:'ศึกยักษ์',d:'ตัวใหญ่ เลือดเยอะ เดินช้า ตีโดนง่ายทั้งคู่',c:'#e0a05a',i:'<path d="M16 4v24M16 4l-6 6M16 4l6 6M4 28h24M8 22h4M20 22h4"/>'},
 mini:{n:'จิ๋วแต่แจ๋ว',d:'ตัวเล็กลงครึ่งหนึ่ง วิ่งไวปรี๊ด ตีโดนยาก',c:'#7af0a0',i:'<path d="M4 16h8M8 12l4 4-4 4M28 16h-8M24 12l-4 4 4 4M16 12v8"/>'},
 blood:{n:'กระหายเลือด',d:'เลือดไหลตลอดเวลา ตีโดนเท่านั้นถึงจะฟื้น',c:'#ff4a5a',i:'<path d="M16 4c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15zM12 20a4 4 0 0 0 4 4"/>'},
 meteor:{n:'ฝนดาวตก',d:'หินไฟร่วงจากฟ้า ดูวงแดงที่พื้นแล้วหลบให้ทัน',c:'#ff6a2a',i:'<circle cx="11" cy="21" r="6"/><path d="M16 16 28 4M10 12l7-8M20 22l8-7"/>'},
 ice:{n:'พื้นน้ำแข็ง',d:'ลื่นทั้งสนาม เบรกไม่อยู่ กะระยะให้ดี',c:'#8ae0ff',i:'<path d="M16 3v26M5 9l22 14M27 9 5 23M12 5l4 4 4-4M12 27l4-4 4 4"/>'},
 echo:{n:'เงาซ้ำ',d:'ทุกหมัดที่โดน มีเงาตีตามอีกหนึ่งครั้ง',c:'#d08aff',i:'<path d="M4 22V12h7l4-5 3 2-2 5h9l-1 8zM22 4c4 1 6 4 6 8"/>'},
 quake:{n:'แผ่นดินเดือด',d:'พื้นถล่มทุก 6 วินาที เห็นวงแดงแล้วกระโดด',c:'#d8b04a',i:'<path d="M3 22h7l3-6 4 11 4-14 3 9h5M16 3v6M12 6l4 4 4-4"/>'}};
const RLK=['moon','meteor','rapid','giant','blood','echo','mini','quake','rage','ice','glass'];
const ruI=(k,z=30)=>`<svg viewBox="0 0 32 32" style="width:${z}px;height:${z}px;color:${RULE[k].c}">${RULE[k].i}</svg>`;
const WRL={get now(){return RLK[WK.no()%RLK.length]},q:[],
  wear(f){const k=G.rule;f.rl=k;if(k=='giant'){f.sc0*=1.38;f.max=Math.round(f.max*1.35);f.K*=1.1;f.spd*=.9}else if(k=='mini'){f.sc0*=.6;f.spd*=1.45;f.max=Math.round(f.max*.85)}else if(k=='glass')f.K*=2;else return;f.rig.sc=f.sc0;f.hp=f.hpv=f.max},
  // starts with the fight; tells the players what is different
  tell(){const k=G.rule;if(k)setTimeout(()=>{if(G.rule==k&&G.state!='title')bark('n_wk',RULE[k].n,RULE[k].d)},350)},
  reset(){this.t=2.4;this.q=[]},
  live(){return G.f.filter(f=>!f.dead&&f.hp>0)},
  hit(e,h){const o=e.o&&e.o!==e&&e.o.team!==e.team?e.o:G.f.find(f=>f.team!==e.team);if(o)return o.strike(e,{t:0,d:1,r:9,echo:1,unb:1,...h})},
  step(dt){const k=G.rule;if(!k||G.state!='play'||G.fin||G.lock||G.cine)return;
    if(k=='blood'){for(const f of this.live())if(f.hp>25)f.hp-=f.max*.014*dt}
    if(k!='meteor'&&k!='quake')return;this.t-=dt;for(const q of this.q)q.t-=dt;
    if(k=='meteor'){if(this.t<=0){this.t=R(1.1,1.9);const L=this.live(),e=L[Math.floor(R(L.length))];if(e){const x=clamp(e.x+R(-1.3,1.3),-BIN,BIN);this.q.push({x,t:.95,m:0});fx.ring(x,.06,1.5,1.35,'#ff3a1a',.95,true)}}
      for(const q of this.q){if(!q.m&&q.t<.34){q.m=1;for(let i=0;i<5;i++)fx.flame(q.x+1.3-i*.25,5-i*.9,0,5,.4,{vx:-4,vy:-9,w:.35})}if(q.t<=0){fx.flame(q.x,.4,0,26,.7,{w:.8,vy:7,h:.4});fx.ring(q.x,.06,0,3.2,'#ff8a2a',.45,true);fx.debris(q.x,.2,10,'#4a1a10',9);fx.smoke(q.x,.2,6,.7);G.shake(.28);SND.p('boom');for(const e of this.live())if(Math.abs(e.x-q.x)<1.2&&e.y<1.9)this.hit(e,{dmg:78,st:.6,ky:7,kx:(e.x>=q.x?1:-1)*0+1.4,dir:e.x>=q.x?1:-1,p:1.5})}}}
    else{if(this.t<=0){this.t=6;this.q.push({t:1});G.say('พื้นจะถล่ม!','ctr l',800);SND.p('gong');for(let i=-3;i<4;i++)fx.ring(i*2.4,.06,1.5,1.2,'#ff3a1a',1,true)}
      for(const q of this.q)if(q.t<=0){for(let i=-3;i<4;i++){fx.debris(i*2.4,.1,6,map.fog[0],8);fx.smoke(i*2.4,.1,4,.6);fx.ring(i*2.4,.06,0,2.2,'#ffb04a',.4,true)}G.shake(.6);SND.p('boom');for(const e of this.live())if(e.y<.35)this.hit(e,{dmg:86,st:.6,ky:8.4,kx:.4,p:1.6,brk:1})}}
    this.q=this.q.filter(q=>q.t>0)}
};
{const F=Fighter.prototype,u=F.update,s=F.strike,st=G.startMatch,rd=G.startRound,g=G.step;
 F.update=function(dt,inp){const k=G.rule;if(!k){u.call(this,dt,inp);return}
  if(k=='rapid')for(const c in this.cd)this.cd[c]=Math.max(0,this.cd[c]-dt*3);else if(k=='rage'&&!G.lock&&!G.cine)this.pw=Math.min(100,this.pw+dt*8);
  const vx=this.vx,y=this.y;u.call(this,dt,inp);
  if(k=='moon'&&this.y>0&&!(this.m&&this.m.dive)){const a=(this.st=='air'?19:22)*.5*dt;this.vy+=a;this.y+=a*dt}
  else if(k=='ice'&&y<=0&&this.y<=0&&/idle|walk|block|dash|atk|down/.test(this.st)){const v=lerp(vx,this.vx,1-Math.exp(-dt*(this.st=='atk'?7:2.6)));this.x=clamp(this.x+(v-this.vx)*dt,-BIN,BIN);this.vx=v}};
 F.strike=function(o,h){const k=G.rule;if(k!='blood'&&k!='echo')return s.call(this,o,h);const a=o.hp,r=s.call(this,o,h);if(r&&o.hp<a){if(k=='blood'){if(this.hp>0&&!this.dead)this.hp=Math.min(this.max,this.hp+(a-o.hp)*.55)}else if(!h.echo&&!(h.unb&&this.mn=='ult')&&o.hp>0)this.q.push({t:.2,f:()=>{if(o.hp>0&&!o.dead&&Math.abs(o.x-this.x)<5){fx.ring(o.x,o.y+1.1,.1,1,'#d08aff',.22);s.call(this,o,{dmg:h.dmg*.38,st:.32,kx:.5,p:.35,echo:1,ky:o.air?2.4:0})}}})}return r};
 // a rule is handed over in G.nr and lives for one match
 G.nr='';G.rule='';G.startMatch=function(n,k){const r=RULE[this.nr]?this.nr:'';this.nr='';this.rule=r;this.need=2;st.call(this,n,k);if(this.tm||!r)return;this.f.forEach(WRL.wear);WRL.tell()};
 G.startRound=function(f){WRL.reset();rd.call(this,f)};
 G.step=function(dt){g.call(this,dt);WRL.step(dt)}}
// ---------- playing the rule of the week
const EV={get d(){const w=WK.no(),P=PRO.d,e=P.ev&&P.ev.w==w?P.ev:P.ev={w,n:0,c:0};return e},
  duel(){if(!PRO.has(cfg.me)){cfg.me='lian';sel()}const o=[cfg.mode,cfg.tm,cfg.foe,cfg.map];cfg.mode='vs';cfg.tm=0;cfg.foe='';cfg.map=Math.floor(R(MAPS.length));setMap(cfg.map);G.mi=0;G.names=null;G.nr=WRL.now;G.startMatch();[cfg.mode,cfg.tm,cfg.foe,cfg.map]=o;save();G.ev=1},
  won(){const e=this.d;if(e.n<3){e.n++;PRO.save()}},
  claim(){const e=this.d;if(e.n<3||e.c)return;e.c=1;QU.pay(600,6,4);evScr()}
};
// ---------- the challenge of the week: same hero, same blessings, same three rivals for everyone; the clock is the score
const WKC={
  cfg(w=WK.no()){if(this.k===w)return this.v;const r=QU.rnd(w*131+17);for(let i=0;i<6;i++)r();const H=ORDER.filter(c=>c!='hua'&&c!='lubu'),h=H[(w*5)%12],B=[],K=Object.keys(BNS).filter(k=>!BNS[k].nd&&!['h2','m4','g2','f2'].includes(k));while(B.length<3){const c=H[Math.floor(r()*12)];if(c!=h&&!B.includes(c))B.push(c)}const b={};while(Object.keys(b).length<4){const k=K[Math.floor(r()*K.length)];if(!Object.keys(b).some(x=>BNS[x].s==BNS[k].s))b[k]=[2,1]}this.k=w;return this.v={w,h,B,b,map:Math.floor(r()*MAPS.length)}},
  get d(){const w=WK.no(),P=PRO.d;return P.wk&&P.wk.w==w?P.wk:P.wk={w,n:0,b:0,c:0}},
  start(){const c=this.cfg();this.om=this.om||cfg.me;cfg.me=c.h;this.d.n++;PRO.save();new WeekFight({n:1,z:0,map:c.map,boss:true,hp:1,dmg:1,hd:1,waves:c.B.map((q,i)=>[[q,[.85,1,1.22][i],{b:1,lv:i?2:1,pw:i>1?50:0}]])},{ch:c.h,i:0,hp:1,pw:0,b:JSON.parse(JSON.stringify(c.b)),ht:0,k:0,wk:1},{title:'ด่านท้าสัปดาห์นี้'})},
  back(){if(this.om){cfg.me=this.om;this.om=''}boonBar({b:{}});$('#shd').style.transform='scaleX(0)';sel()},
  end(win,ms,k){const d=this.d;let nw=0,fs=0;if(win){ms=Math.round(ms);if(!d.b||ms<d.b){nw=d.b?1:2;d.b=ms}if(!d.c){d.c=1;fs=1;PRO.d.gold+=5000;PRO.d.jade+=10;PRO.d.silk=(PRO.d.silk||0)+8}else PRO.d.gold+=500;PRO.save();SND.p('lv');this.post(1).catch(()=>{})}const c=this.cfg();ui('ev');SND.music('menu');
    $('#evB').innerHTML=`<h2>${win?'ผ่านด่านท้าแล้ว!':'ยังไม่ผ่าน'}</h2>${win?`<div class="wt2"><b>${msT(ms)}</b><span>${nw?nw==1?'สถิติใหม่ของคุณ!':'บันทึกเวลาแล้ว':`ดีที่สุดของคุณ ${msT(d.b)}`}</span></div>`:`<p class="note">ล้มที่คู่ต่อสู้คนที่ ${k+1} จาก 3 คือ ${INFO[c.B[k]].n}</p><p class="note">${INFO[c.B[k]].tip}</p>`}${fs?'<p class="rs"><span class="gd">+1500 ทอง</span><span>+10 หยก</span><span>+8 ไหมสวรรค์</span></p>':''}<div class="go">${REP.btns()}</div><div class="go"><button class="cta" data-ev="wk">${win?'ทำเวลาใหม่':'ลองอีกครั้ง'}</button><button class="cta alt" data-ev="bd">อันดับสัปดาห์</button></div><button class="cta alt" data-ev="out">กลับ</button>`},
  // ---- shared board: one signed record per player and week, fastest first
  async sign(w,c){const k=await RANK.key(),at=Math.max(Math.floor(now()/1000),(this.ca||0)+1),e={pubkey:k.pub,created_at:at,kind:30078,tags:[['d','bualf-wk1-'+w],['expiration',String(Math.floor(WK.end(w)/1000)+10*86400)]],content:c};e.id=await RANK.h(JSON.stringify([0,e.pubkey,e.created_at,e.kind,e.tags,e.content]));e.sig=SYNC.hex(SCH.sign(SYNC.un(e.id),SYNC.un(k.sk)));this.ca=at;return e},
  async post(f){const d=this.d;if(!d.b||!RANK.ok()||!RANK.name())return 0;const c=JSON.stringify({n:NET.clean(RANK.name()),t:d.b});if(c+d.w==this.last)return 0;const e=await this.sign(d.w,c),L=await SYNC.each(['EVENT',e],j=>j[0]=='OK'&&j[1]==e.id?(j[2]?{ok:1}:{err:String(j[3])}):null),n=L.filter(r=>r.ok).length;if(n){this.last=c+d.w;const P=PRO.d.wkp||(PRO.d.wkp=[]);if(!P.includes(d.w)){P.push(d.w);PRO.d.wkp=P.slice(-4);PRO.save()}}return n},
  async tops(w){const dt='bualf-wk1-'+w,id='k'+Math.random().toString(36).slice(2,8),by={},hi=Math.floor(Math.min(now(),WK.end(w))/1000)+900;const L=await SYNC.each(['REQ',id,{kinds:[30078],'#d':[dt],limit:500}],j=>{if(j[0]=='EVENT'&&j[1]==id&&j[2]){const e=j[2];if(typeof e.content=='string'&&e.content.length<400&&/^[0-9a-f]{64}$/.test(e.pubkey)&&e.kind==30078&&Array.isArray(e.tags)&&e.tags.some(t=>t[0]=='d'&&t[1]==dt)&&e.created_at<=hi&&(!by[e.pubkey]||by[e.pubkey].created_at<e.created_at))by[e.pubkey]=e}else if(j[0]=='EOSE')return{ok:1};else if(j[0]=='CLOSED')return{err:'refused'}});if(!L.some(r=>r.ok))return null;
    const me=(await RANK.key()).pub,A=[],d=this.d;if(d.w==w&&d.b&&RANK.name())by[me]={own:1,pubkey:me,created_at:0,content:JSON.stringify({n:RANK.name(),t:d.b})};for(const e of Object.values(by)){let c;try{c=JSON.parse(e.content)}catch(x){continue}const t=c&&c.t|0;if(t<12000||t>300000)continue;A.push({e,id:e.pubkey,n:NET.clean(c.n),v:t,me:e.pubkey==me?1:0})}A.sort((x,y)=>x.v-y.v||x.e.created_at-y.e.created_at);const T=[];for(const a of A){if(T.length>=20)break;if(await RANK.sound(a))T.push(a)}return{L:T,all:A.length}},
  async settle(){const W_=WK.no(),P=PRO.d.wkp||[];if(!RANK.ok())return;for(const w of P.filter(w=>w<W_)){if(now()<WK.end(w)+9e5)continue;const r=w<W_-1?{L:[]}:await this.tops(w);if(!r)return;PRO.d.wkp=PRO.d.wkp.filter(x=>x!=w);const i=r.L.findIndex(a=>a.me);if(i>=0&&i<10&&PRO.rank('week')){toast('ติด 10 อันดับแรกด่านท้า ได้สกิน '+RANKSK.week.n+'!');SND.p('lv')}PRO.save()}},
  async board(){const c=this.cfg();sheet('wkb','ด่านท้าสัปดาห์นี้','<p class="note">กำลังโหลดอันดับ</p>');await this.post().catch(()=>0);const r=RANK.ok()?await this.tops(c.w).catch(()=>null):null;if(CITY.sheet!='wkb')return;$('#shB').innerHTML=r?(r.L.length?`<p class="note">มี ${r.all} คนทำเวลาแล้ว · 10 อันดับแรกได้สกิน <b style="color:${RANKSK.week.c1}">${RANKSK.week.n}</b> ตอนจบสัปดาห์</p><ul id="wkL">${r.L.map((a,i)=>`<li class="${a.me?'me':''}${i<3?' t'+i:''}"><b>${i+1}</b><span>${a.n}</span><em>${msT(a.v)}</em></li>`).join('')}</ul>`:'<p class="note">สัปดาห์นี้ยังไม่มีใครทำเวลา มาเป็นคนแรกกัน</p>'):'<p class="note">ต่อเซิร์ฟเวอร์อันดับไม่ได้ เช็กอินเทอร์เน็ตแล้วเปิดใหม่อีกครั้ง</p>';if(!RANK.name())$('#shB').insertAdjacentHTML('beforeend','<p class="note">ล็อกอินหรือตั้งชื่อก่อน เวลาของคุณถึงจะขึ้นกระดาน</p>')}
};
const msT=t=>{const s=t/1000;return`${Math.floor(s/60)}:${(s%60).toFixed(2).padStart(5,'0')}`};
class WeekFight extends WestFight{
  constructor(F,run,o){super(F,run,o);this.ck=0;G.time=300}
  arm(h,run){super.arm(h,run,{})}
  step(dt){if(G.state=='play'&&!G.fin)this.ck=(this.ck||0)+dt;super.step(dt)}
  done(){const w=this.win;this.h.go('idle');G.over=w?this.h:this.h.o;if(w)SND.voice(this.h.i.v+'win',this.h.id);setTimeout(()=>{if(G.tw===this&&G.state=='result')WKC.end(w,this.ck*1000,this.wi)},1100)}
  again(){WKC.start()}
  quit(){G.f&&G.f.forEach(f=>f.kill());G.f=null;G.tw=null;WKC.back();evScr()}
  hud(){super.hud();$('#wv').textContent=`คู่ที่ ${this.wi+1}/3 · ${msT((this.ck||0)*1000).slice(0,-1)}`}
}
// ---------- the screen
function evScr(){if(CITY.on)CITY.leave();G.ev=0;G.gh=null;if(WKC.om&&!(G.tw instanceof WeekFight))WKC.back();ui('ev');SND.music('menu');SND.duck(1);preview({solo:1,map:cfg.map});const k=WRL.now,q=RULE[k],e=EV.d,c=WKC.cfg(),d=WKC.d,tr=CTR.sum();
  $('#evB').innerHTML=`<div class="wt"><h2>สนามพิเศษ</h2><p>เปลี่ยนใหม่ทุกวันจันทร์ เหลืออีก ${WK.day()}</p></div>
  <div class="evc" style="--k:${q.c}"><div class="evh">${ruI(k,42)}<div><small>กติกาสัปดาห์นี้</small><b>${q.n}</b><span>${q.d}</span></div></div><div class="evp"><div class="tp">${[0,1,2].map(i=>`<i class="${i<e.n?'ok':''}"></i>`).join('')}</div>${e.c?'<span>รับรางวัลแล้ว</span>':e.n>2?'<button class="cta gold" data-ev="rw">รับรางวัล</button>':'<span>ชนะ 3 ครั้ง ได้หยก 6 ไหม 4</span>'}</div><div class="go"><button class="cta" data-ev="ru">สู้บอท</button><button class="cta gold" data-ev="rn">กับเพื่อน</button></div></div>
  <div class="evc" style="--k:#ffc53a"><div class="evh"><img src="${porOf(c.h,PRO.skinOf(c.h))}" alt=""><div><small>ด่านท้าสัปดาห์นี้</small><b>${INFO[c.h].n} ปะทะ 3 คนรวด</b><span>ทุกคนได้ตัวละคร พร และคู่ต่อสู้ชุดเดียวกัน ใครเร็วสุดชนะ${d.b?` · สถิติคุณ ${msT(d.b)}`:''}</span></div></div><div class="vs3">${c.B.map(b=>`<img src="${porOf(b,SKINS[b][0])}" alt="${INFO[b].n}">`).join('')}${ownB({b:c.b})}</div><div class="go"><button class="cta" data-ev="wk">ท้าเลย</button><button class="cta alt" data-ev="bd">อันดับ</button></div></div>
  <div class="ev3"><button data-ev="tn"><b>ทัวร์นาเมนต์</b><span>4 ถึง 8 คน ชิงแชมป์</span></button><button data-ev="gh"><b>สู้กับเงา</b><span>บอทที่เล่นเหมือนเพื่อน</span></button><button data-ev="tr"><b>โจทย์คอมโบ</b><span>ผ่านแล้ว ${tr} จาก ${ORDER.length*5}</span></button></div><button class="cta alt" data-go2="hub">กลับ</button>`;WKC.settle().catch(()=>{})}
$('#app').addEventListener('click',e=>{const b=e.target.closest('[data-ev]');if(!b||b.disabled)return;SND.init();const k=b.dataset.ev;SND.p(k=='ru'||k=='wk'?'ok':'ui');if(k=='ru')EV.duel();else if(k=='rw')EV.claim();else if(k=='rn'){openNet();NET.rlw=1;$('#netMsg').textContent='เปิดห้องแล้วกติกาสัปดาห์นี้จะเปิดให้เลย'}else if(k=='wk')WKC.start();else if(k=='bd')WKC.board();else if(k=='out'){G.tw&&G.tw.quit?G.tw.quit():evScr()}else if(k=='tn')TN.home();else if(k=='gh')GH.scr();else if(k=='tr')CTR.scr();else if(k=='ev')evScr()});
