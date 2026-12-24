// Online rooms of two or four. The host runs the fight; guests send inputs and draw what the host reports.
const NET={on:0,host:0,guest:0,ch:null,st:null,peer:null,code:'',me:{n:'',c:'lian',s:0},P:[],si:0,tm:0,cs:new Map(),map:0,rtt:0,seq:0,ev:[],bs:0,btn:[],sn:0,vote:new Set(),pre:'bualf4-',
  get you(){return this.tm?null:this.P[1-this.si]||null},get max(){return this.tm?4:2},
  ok(){return !!window.RTCPeerConnection&&!!window.Peer&&!window.claude},
  opts(){return window.PEER_OPTS||{debug:0}},
  err(t){lobby('menu',t)},
  create(tm,o={}){this.close();if(!o.code)lobby('busy','กำลังเปิดห้อง');const bad=t=>{this.close();o.cb?o.cb(0):this.err(t)};const go=n=>{const code=o.code||String(10000+Math.floor(Math.random()*90000)),p=this.peer=new Peer(this.pre+code,this.opts());let done=0;const tmr=setTimeout(()=>{if(!done&&this.peer===p)bad('ต่อเซิร์ฟเวอร์ห้องไม่ได้ ลองใหม่อีกครั้ง')},14000);
      p.on('open',()=>{if(done)return;done=1;clearTimeout(tmr);this.host=1;this.tm=tm?1:0;this.si=0;this.P=Array(this.max).fill(null);this.P[0]=this.me;this.code=code;if(o.cb)o.cb(1);else if(tm){this.on=1;this.beat();lobby('room');netPreview()}else lobby('wait')});
      p.on('connection',c=>c.on('open',()=>{let q=this.cs.get(c.peer);if(!q){if(this.cs.size>=this.max-1||G.state!='title'&&!QM.on){c.label=='c'&&c.send({k:'full',w:G.state!='title'?1:0});setTimeout(()=>c.close(),500);return}q={id:c.peer,seat:-1,inp:{x:0,up:0},lastIn:0,sq:0,inN:-1,rtt:0,seen:performance.now()};this.cs.set(c.peer,q);setTimeout(()=>{if(q.seat<0&&this.cs.get(q.id)===q)this.drop(q)},15000)}if(c.label=='c')q.ch=c;else q.st=c;this.wire(c,q)}));
      p.on('disconnected',()=>{if(this.peer===p&&!p.destroyed&&!p.qd)setTimeout(()=>{try{this.peer===p&&!p.qd&&p.reconnect()}catch(e){}},1500)});
      p.on('error',e=>{if(this.peer!==p)return;if(o.code&&!done){clearTimeout(tmr);bad();return}if(e.type=='unavailable-id'&&n<5){clearTimeout(tmr);p.destroy();go(n+1)}else if(!done){clearTimeout(tmr);this.close();this.err('เปิดห้องไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่')}})};go(0)},
  join(code,cb,qk){code=String(code).replace(/\D/g,'');if(code.length!=5){this.err('เลขห้องมี 5 หลัก');return}this.close();this.code=code;this.jcb=cb||null;if(!qk)lobby('busy','กำลังเข้าห้อง '+code);const p=this.peer=new Peer(undefined,this.opts());const fail=t=>{if(this.peer!==p)return;clearTimeout(tm);const f=this.jcb;this.close();f?f():this.err(t)};const tm=setTimeout(()=>fail('ต่อกับเพื่อนไม่ได้ ลองสลับ Wi-Fi หรือเน็ตมือถือแล้วเข้าใหม่'),qk?9000:18000);
    p.on('open',()=>{const id=this.pre+code;const c=p.connect(id,{label:'c',reliable:true,serialization:'json'}),s=p.connect(id,{label:'s',reliable:false,serialization:'json'});let n=0;const ok=()=>{if(++n<2||this.peer!==p)return;clearTimeout(tm);this.guest=1;this.ch=c;this.st=s;this.seen=performance.now();this.send({k:'hi',n:this.me.n,c:this.me.c,s:this.me.s,u:PRO.d.uid})};c.on('open',()=>{this.wire(c);ok()});s.on('open',()=>{this.wire(s);ok()})});
    p.on('error',e=>fail(e.type=='peer-unavailable'?'ไม่เจอห้อง '+code+' เช็กเลขอีกครั้ง':'เข้าห้องไม่ได้ ลองใหม่อีกครั้ง'))},
  wire(c,q){c.on('data',d=>{if(!d||typeof d!='object')return;if(q)q.seen=performance.now();else this.seen=performance.now();try{c.label=='c'?q?this.hctl(d,q):this.gctl(d):q?this.gotIn(d,q):this.gotS(d)}catch(e){console.warn(e)}});c.on('close',()=>{if(q){if(this.cs.get(q.id)===q&&(c===q.ch||c===q.st))this.drop(q)}else if(c===this.ch||c===this.st)this.lost()})},
  to(q,d){try{q.ch&&q.ch.open&&q.ch.send(d)}catch(e){}},
  send(d){if(this.host)for(const q of this.cs.values()){if(q.seat>=0)this.to(q,d)}else try{this.ch&&this.ch.open&&this.ch.send(d)}catch(e){}},
  clean(n){return String(n||'').replace(/[<>&"'\u0000-\u001f]/g,'').trim().slice(0,12)||'ผู้เล่น'},
  pick(c){return INFO[c]?c:'lian'},sk(i){return SKINS.lian[i|0]?i|0:0},uid(u){return/^[0-9a-f]{16}$/.test(u)?u:''},
  man(d){return{n:this.clean(d.n),c:this.pick(d.c),s:this.sk(d.s),u:this.uid(d.u),...(d.b?{b:1}:{})}},
  // ---- messages that reach the host
  hctl(d,q){if(d.k!='hi'&&q.seat<0)return;switch(d.k){
    case'hi':{if(q.seat>=0)break;const i=this.P.findIndex(p=>!p);if(i<0||G.state!='title'&&!QM.on){this.to(q,{k:'full'});break}q.seat=i;this.P[i]=this.man(d);this.on=1;this.lob();if(QM.on){this.beat();QM.found();break}lobby('room');netPreview();SND.p('ok');this.beat();break}
    case'c':{const p=this.P[q.seat];if(p){p.c=this.pick(d.c);p.s=this.sk(d.s);this.lob();if(G.state=='title'){lobby('room');netPreview()}}break}
    case'seat':this.move(q,d.i|0);break;
    case'again':this.vote.add(q.id);this.tryAgain();break;
    case'lobby':if(!this.tm)this.toLobby(1);break;
    case'bye':this.drop(q);break;
    case'pk':case'rcp':RANK.net(d);break;
    case'p':this.to(q,{k:'q',t:d.t});break;case'q':{const r=performance.now()-d.t;q.rtt=lerp(q.rtt||r,r,.3);this.rtt=Math.max(...[...this.cs.values()].map(q=>q.rtt));break}}},
  gctl(d){switch(d.k){
    case'lob':this.on=1;this.tm=d.tm?1:0;this.P=(Array.isArray(d.P)?d.P:[]).slice(0,this.max).map(p=>p?this.man(p):null);while(this.P.length<this.max)this.P.push(null);this.si=clamp(d.me|0,0,this.max-1);Object.assign(this.me,{c:this.P[this.si].c,s:this.P[this.si].s});this.P[this.si]=this.me;this.hs=d.h|0;this.map=MAPS[d.m]?d.m:0;this.jcb=null;if(QM.on){this.beat();QM.found();break}if(G.state=='title'){lobby('room');netPreview()}this.beat();break;
    case'full':if(this.jcb){const f=this.jcb;this.close();f();break}this.close();this.err(d.w?'ห้องนี้กำลังสู้อยู่ รอจบยกแล้วเข้าใหม่':'ห้องนี้เต็มแล้ว');break;
    case'start':this.begin(d);break;
    case'v':if(G.state=='result')$('#endS').textContent=`กดแก้มือแล้ว ${d.a} จาก ${d.b} คน`;break;
    case'again':this.vote.add('h');this.tryAgain();break;
    case'lobby':this.toLobby(1);break;
    case'bye':this.lost(1);break;
    case'pk':case'rcp':RANK.net(d);break;
    case'p':this.send({k:'q',t:d.t});break;case'q':this.rtt=lerp(this.rtt||performance.now()-d.t,performance.now()-d.t,.3);break}},
  beat(){clearInterval(this.bt);this.bt=setInterval(()=>{this.send({k:'p',t:performance.now()});if(document.hidden||G.state=='title')return;const n=performance.now();if(this.host){for(const q of[...this.cs.values()])if(n-q.seen>20000)this.drop(q)}else if(n-this.seen>20000)this.lost()},1000)},
  lob(){for(const q of this.cs.values())if(q.seat>=0)this.to(q,{k:'lob',tm:this.tm,m:this.map,h:this.si,me:q.seat,P:this.P.map((p,i)=>p?{n:p.n,c:p.c,s:p.s,u:i==this.si?PRO.d.uid:p.u}:0)})},
  setChar(c){this.me.c=c;this.me.s=PRO.idx(c);if(!this.on)return;if(this.host)this.lob();else this.send({k:'c',c,s:this.me.s})},
  // change seats in a four-player room
  move(q,i){if(!this.tm||G.state!='title'||i<0||i>3||this.P[i])return;const a=q?q.seat:this.si;this.P[i]=this.P[a];this.P[a]=null;if(q)q.seat=i;else this.si=i;this.lob();lobby('room');netPreview()},
  seat(i){if(!this.on||!this.tm||this.P[i])return;this.host?this.move(null,i):this.send({k:'seat',i})},
  start(){if(!this.host||!this.on)return;const h=this.P.filter(Boolean).length;if(!this.tm&&h<2)return;const used=this.P.filter(Boolean).map(p=>p.c);const P=this.P.map((p,i)=>{if(p)return{n:p.n,c:p.c,s:p.s};const L=ORDER.filter(c=>!used.includes(c)),c=L[Math.floor(R(L.length))];used.push(c);return{n:'บอท '+INFO[c].n,c,s:0,b:1}});const d={k:'start',m:this.map,tm:this.tm,id:Math.random().toString(36).slice(2,12),P};for(const q of this.cs.values())if(q.seat>=0){q.sq=0;q.inN=-1;q.inp={x:0,up:0};this.to(q,{...d,me:q.seat})}this.begin({...d,me:this.si})},
  begin(d){this.vote.clear();clearTimeout(this.vt);this.ev=[];this.evIn=0;this.sn=0;this.lastN=-1;this.btn=[];this.lastS=performance.now();const P=d.P.slice(0,this.max).map(p=>{const m=this.man(p);if(p.b)m.n='บอท '+INFO[m.c].n;return m});if(this.guest)this.gan=P.map(()=>-1);G.names=P.map(p=>p.n);G.mi=clamp(d.me|0,0,this.max-1);setMap(MAPS[d.m]?d.m:0);cfg.map=map.i;this.mid=String(d.id||'').slice(0,12);RANK.hello();if(d.tm)new TeamFight(P,{net:1});else G.startMatch(P.map(p=>p.c),P.map(p=>SKINS[p.c][p.s]))},
  again(){this.vote.add(this.host?'h':'me');if(this.host&&!this.tm||this.guest)this.send({k:'again'});$('#endS').textContent='รอเพื่อนกดสู้อีกครั้ง';this.tryAgain()},
  tryAgain(){if(!this.host){if(this.vote.has('h')&&!this.vote.has('me')&&G.state=='result')$('#endS').textContent='เพื่อนอยากแก้มือ!';return}const L=[...this.cs.values()].filter(q=>q.seat>=0),n=[...this.vote].filter(v=>v=='h'||L.some(q=>q.id==v)).length,b=L.length+1;if(!this.tm&&n&&!this.vote.has('h')&&G.state=='result')$('#endS').textContent='เพื่อนอยากแก้มือ!';if(this.tm&&n&&G.state=='result'){$('#endS').textContent=`กดแก้มือแล้ว ${n} จาก ${b} คน`;this.send({k:'v',a:n,b})}if(this.vote.has('h')){if(n>=b)this.start();else if(this.tm){clearTimeout(this.vt);this.vt=setTimeout(()=>{if(this.host&&this.vote.has('h')&&G.state=='result')this.start()},8000)}}},
  toLobby(r){if(!r&&(this.host||!this.tm))this.send({k:'lobby'});clearTimeout(this.vt);G.cine=null;G.lock=true;G.ts=1;G.hs=0;G.state='title';paused=false;$('#pause').hidden=true;if(!this.tm&&this.host&&!this.P[1]){lobby('wait');return}lobby('room');netPreview();SND.music('menu');SND.duck(1)},
  drop(q){if(this.cs.get(q.id)!==q)return;this.cs.delete(q.id);for(const c of[q.ch,q.st])try{c&&c.close()}catch(e){}if(q.seat<0)return;const p=this.P[q.seat];this.P[q.seat]=null;if(!this.tm){this.lost(1);return}toast((p?p.n:'เพื่อน')+' ออกจากห้องแล้ว');if(G.state=='title'){this.lob();lobby('room');netPreview()}else{if(G.tm)G.tm.toBot(q.seat);this.tryAgain()}},
  lost(bye){if(!this.on&&!this.peer)return;if(this.jcb){const f=this.jcb;this.close();f();return}this.send({k:'bye'});this.close();G.cine=null;G.lock=true;G.ts=1;G.hs=0;paused=false;$('#pause').hidden=true;ui('net');G.mi=0;G.names=null;G.tw=G.tm=null;preview();SND.music('menu');SND.duck(1);this.err(bye?'เพื่อนออกจากห้องแล้ว':'การเชื่อมต่อหลุด')},
  leave(){this.send({k:'bye'});const p=this.peer;this.peer=null;setTimeout(()=>{try{p&&p.destroy()}catch(e){}},300);this.close()},
  close(){clearInterval(this.bt);clearTimeout(this.vt);const p=this.peer;this.on=this.host=this.guest=this.tm=this.si=0;this.ch=this.st=this.peer=null;this.P=[];this.cs=new Map();this.vote.clear();this.code='';this.jcb=null;this.qk=0;if(p)try{p.destroy()}catch(e){}},
  // ---- host side
  gotIn(d,q){if(q.seat<0||!(d.i>q.inN))return;q.inN=d.i;q.inp={x:clamp(+d.x||0,-1,1),up:d.u?1:0};q.lastIn=performance.now();for(const[n,b]of(Array.isArray(d.b)?d.b.slice(0,8):[]))if(n>q.sq){q.sq=n;const f=G.f[q.seat];if(f&&G.state=='play'&&!G.lock){if(b=='dl'||b=='dr')G.dash(f,b=='dr'?1:-1);else if(/^(a|h|s1|s2|s3|ct|u|sp)$/.test(b))f.press(b)}}},
  remote(i=1){for(const q of this.cs.values())if(q.seat==i)return performance.now()-q.lastIn>700?{x:0,up:0}:q.inp;return{x:0,up:0}},
  rec(i,a){if(!this.host||!this.on||G.state=='title')return;const E=a.map(v=>v instanceof Fighter?'@'+G.f.indexOf(v):typeof v=='number'?Math.round(v*100)/100:Array.isArray(v)?v:v&&typeof v=='object'?Object.fromEntries(Object.entries(v).map(([k,q])=>[k,k=='c'?(q===Fx.GC?'G':q&&q.h?q.h:'F'):typeof q=='number'?Math.round(q*100)/100:q])):v);this.ev.push([++this.seq,i,E,this.tm?3:4]);if(this.ev.length>90)this.ev.splice(0,this.ev.length-90)},
  snap(){if(!this.host||!this.on||G.state=='title')return;const T=[...this.cs.values()].filter(q=>q.seat>=0&&q.st&&q.st.open);const K=this.tm?100:1000,q=v=>Math.round(v*K)/K;if(T.length){const s={i:++this.sn,g:[G.state,q(G.it||0),G.first?1:0,q(G.introL||0),q(G.time),G.round,G.lock?1:0,G.fin?1:0,q(G.ts),q(Math.max(0,G.hs)),G.f.indexOf(G.koW),G.f.indexOf(G.over)],c:G.cine?[G.f.indexOf(G.cine.f),q(G.cine.t),G.f.indexOf(G.cine.f.o)]:0,f:G.f.map(f=>[q(f.x),q(f.y),q(f.vx),q(f.vy),f.face,f.hp,f.st,q(f.t),f.mn||'',f.an,q(f.pw),f.wins,f.combo,f.cdm,q(f.sk),f.sa?1:0,q(f.spx||0),f.hp_||'',q(f.stun),f.dd||1,q(f.ph),q(f.cd.s1),q(f.cd.s2),q(f.cd.s3),q(f.cd.ct),f.dead?1:0,f.fz>0?1:0,q(f.spT),q(f.slT),q(f.fro),q(f.burn),q(f.pst||0),q(f.rig.sc),G.f.indexOf(f.o)])};if(G.pj.length)s.p=G.pj.map(p=>[p.k,q(p.x),q(p.y),q(p.vx),q(p.vy)]);s.e=this.ev.map(e=>[e[0],e[1],e[2]]);for(const o of T)try{o.st.send(s)}catch(e){}}for(const e of this.ev)e[3]--;this.ev=this.ev.filter(e=>e[3]>0)},
  // ---- guest side
  press(b){this.btn.push([++this.bs,b]);if(this.btn.length>8)this.btn.shift()},
  sendIn(){if(this.st&&this.st.open){const i=G.lock?{x:0,up:0}:input();try{this.st.send({i:++this.sn,x:Math.round(i.x*100)/100,u:i.up,b:this.btn})}catch(e){}}},
  gotS(s){if(!(s.i>this.lastN)||G.state=='title'||!Array.isArray(s.f)||s.f.length!=G.f.length)return;this.lastN=s.i;this.lastS=performance.now();const g=s.g,p=G.state,pr_=G.round;G.it=g[1];G.first=!!g[2];G.introL=g[3];G.time=g[4];G.round=g[5];G.lock=!!g[6];G.fin=g[7];G.ts=g[8];G.hs=g[9];G.koW=G.f[g[10]]||null;
    s.f.forEach((a,k)=>{const f=G.f[k];const ox=f.x,oy=f.y;[f.nx,f.ny,f.vx,f.vy,f.face,f.hp,f.st,f.t]=a;f.pw=a[10];if(f.wins!==a[11]){f.wins=a[11];f.wch=1}f.combo=a[12];f.cdm=a[13];f.sk=a[14];f.sa=a[15];f.spx=a[16];f.hp_=a[17];f.stun=a[18];f.dd=a[19];f.ph=a[20];f.cd={s1:a[21],s2:a[22],s3:a[23],ct:a[24]};f.dead=a[25];f.fzz=a[26];f.spT=a[27]||0;f.slT=a[28]||0;f.fro=a[29]||0;f.burn=a[30]||0;f.pst=a[31]||0;if(a[32])f.rig.sc=a[32];if(G.f[a[33]])f.o=G.f[a[33]];
      if(a[9]!==this.gan[k]){this.gan[k]=a[9];if(a[8]&&f.M[a[8]]){f.mn=a[8];f.poseFrom(a[8])}}f.m=f.st=='atk'?f.M[a[8]]||null:null;if(f.st=='atk'&&!f.m)f.st='idle';f.ex=ox-f.nx;f.ey=oy-f.ny;if(Math.abs(f.ex)>1.1||Math.abs(f.ey)>1.1)f.ex=f.ey=0;f.x=f.nx+f.ex;f.y=f.ny+f.ey});
    G.pj=(s.p||[]).filter(p=>PJG[p[0]]||PJR&&PJR[p[0]]).map(p=>({k:p[0],x:p[1],y:p[2],vx:p[3],vy:p[4],t:0,own:G.f[0]}));if(s.c){if(!G.cine||G.cine.f!==G.f[s.c[0]])G.cine={f:G.f[s.c[0]],t:0};G.cine.t=s.c[1];if(G.f[s.c[2]])G.cine.f.o=G.f[s.c[2]]}else G.cine=null;
    if(G.round!==pr_||g[0]=='intro'&&p!='intro'){hud(1);$$('.cb').forEach(e=>e.classList.remove('on'));G.f.forEach(f=>f.rig.reset())}
    for(const[q,i,a]of s.e||[])if(q>this.evIn){this.evIn=q;this.play(i,a)}
    if(g[0]=='result'&&p!='result'){G.state='result';G.over=G.f[g[11]]||G.f[0];result(G.over);SND.music('menu')}else if(g[0]!='result')G.state=g[0]=='intro'?'intro':'play'},
  play(i,a){const r=REC[i];if(!r)return;r[0][r[2]](...a.map(v=>v===null?undefined:typeof v=='string'&&v[0]=='@'?G.f[+v.slice(1)]:v&&typeof v=='object'?{...v,...('c'in v?{c:v.c=='G'?Fx.GC:Array.isArray(v.c)?pal(String(v.c[0]),String(v.c[1])):Fx.FC}:{})}:v))},
  guestSim(dt){this.sendIn();if(performance.now()-this.lastS>1600){$('#wait').hidden=false;return}$('#wait').hidden=true;if(G.hs>0){G.hs-=dt;return}const d=dt*G.ts;for(const f of G.f){if(f.fzz)continue;f.t+=d;f.nx=clamp(f.nx+f.vx*d,-BIN,BIN);if(f.ny>0||f.vy>0){f.ny=Math.max(0,f.ny+f.vy*d)}const k=Math.exp(-dt*16);f.ex*=k;f.ey*=k;f.x=f.nx+f.ex;f.y=Math.max(0,f.ny+f.ey);if(f.st=='walk')f.ph+=d*(f.vx*f.face>0?9.5:-8)}for(const p of G.pj){p.x+=p.vx*d;p.y+=p.vy*d}if(G.cine)G.cine.t+=dt}
};
// calls that the guest repeats to see and hear the same fight
const REC=[];
function record(o,names,always){for(const n of names){const f=o[n],i=REC.length;REC.push([o,f,n]);o[n]=function(...a){if(NET.host&&!record.d&&(always||record.step))NET.rec(i,a);record.d++;try{return f.apply(o,a)}finally{record.d--}}}}record.d=0;record.step=0;
