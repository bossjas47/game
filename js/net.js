// Online rooms. The host runs the fight; the guest sends inputs and draws what the host reports.
const NET={on:0,host:0,guest:0,ch:null,st:null,peer:null,code:'',me:{n:'',c:'lian',s:0},you:null,map:0,rtt:0,seq:0,ev:[],bs:0,btn:[],inp:{x:0,up:0},lastIn:0,lastS:0,sn:0,vote:{},pre:'bualf3-',
  ok(){return !!window.RTCPeerConnection&&!!window.Peer&&!window.claude},
  opts(){return window.PEER_OPTS||{debug:0}},
  err(t){lobby('menu',t)},
  create(){this.close();lobby('busy','กำลังเปิดห้อง');const go=n=>{const code=String(10000+Math.floor(Math.random()*90000)),p=this.peer=new Peer(this.pre+code,this.opts());let done=0;const tm=setTimeout(()=>{if(!done&&this.peer===p){this.close();this.err('ต่อเซิร์ฟเวอร์ห้องไม่ได้ ลองใหม่อีกครั้ง')}},14000);
      p.on('open',()=>{done=1;clearTimeout(tm);this.host=1;this.code=code;lobby('wait')});
      p.on('connection',c=>{c.on('open',()=>{if(this.you&&c.peer!==this.gid||c.label=='c'&&this.ch&&this.ch.open){c.label=='c'&&c.send({k:'full'});setTimeout(()=>c.close(),400);return}if(c.label=='c'){this.ch=c;this.gid=c.peer}else this.st=c;this.wire(c)})});
      p.on('disconnected',()=>{if(this.peer===p&&!p.destroyed)setTimeout(()=>{try{this.peer===p&&p.reconnect()}catch(e){}},1500)});
      p.on('error',e=>{if(e.type=='unavailable-id'&&n<5){clearTimeout(tm);p.destroy();go(n+1)}else if(!done){clearTimeout(tm);this.close();this.err('เปิดห้องไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่')}})};go(0)},
  join(code){code=String(code).replace(/\D/g,'');if(code.length!=5){this.err('เลขห้องมี 5 หลัก');return}this.close();this.code=code;lobby('busy','กำลังเข้าห้อง '+code);const p=this.peer=new Peer(undefined,this.opts());const fail=t=>{if(this.peer!==p)return;clearTimeout(tm);this.close();this.err(t)};const tm=setTimeout(()=>fail('ต่อกับเพื่อนไม่ได้ ลองสลับ Wi-Fi หรือเน็ตมือถือแล้วเข้าใหม่'),18000);
    p.on('open',()=>{const id=this.pre+code;const c=p.connect(id,{label:'c',reliable:true,serialization:'json'}),s=p.connect(id,{label:'s',reliable:false,serialization:'json'});let n=0;const ok=()=>{if(++n<2||this.peer!==p)return;clearTimeout(tm);this.guest=1;this.ch=c;this.st=s;this.send({k:'hi',n:this.me.n,c:this.me.c,s:this.me.s,u:PRO.d.uid})};c.on('open',()=>{this.wire(c);ok()});s.on('open',()=>{this.wire(s);ok()})});
    p.on('error',e=>fail(e.type=='peer-unavailable'?'ไม่เจอห้อง '+code+' เช็กเลขอีกครั้ง':'เข้าห้องไม่ได้ ลองใหม่อีกครั้ง'))},
  wire(c){c.on('data',d=>{try{c.label=='c'?this.ctl(d):this.host?this.gotIn(d):this.gotS(d)}catch(e){console.warn(e)}});c.on('close',()=>{if(c===this.ch||c===this.st)this.lost()})},
  send(d){try{this.ch&&this.ch.open&&this.ch.send(d)}catch(e){}},
  clean(n){return String(n||'').replace(/[<>&"'\u0000-\u001f]/g,'').trim().slice(0,12)||'ผู้เล่น'},
  pick(c){return INFO[c]?c:'lian'},sk(i){return SKINS.lian[i|0]?i|0:0},uid(u){return/^[0-9a-f]{16}$/.test(u)?u:''},
  ctl(d){if(!d||typeof d!='object')return;switch(d.k){
    case'hi':if(this.host){this.you={n:this.clean(d.n),c:this.pick(d.c),s:this.sk(d.s),u:this.uid(d.u)};this.on=1;this.lob();lobby('room');SND.p('ok');this.beat()}break;
    case'lob':if(this.guest){this.on=1;this.you={n:this.clean(d.n),c:this.pick(d.c),s:this.sk(d.s),u:this.uid(d.u)};this.map=MAPS[d.m]?d.m:0;if(G.state=='title'){lobby('room');netPreview()}this.beat()}break;
    case'c':if(this.you){this.you.c=this.pick(d.c);this.you.s=this.sk(d.s);if(G.state=='title'){lobby('room');netPreview()}}break;
    case'full':this.close();this.err('ห้องนี้เต็มแล้ว');break;
    case'start':if(this.guest)this.begin(d);break;
    case'again':this.vote.you=1;this.tryAgain();break;
    case'lobby':this.toLobby(1);break;
    case'bye':this.lost(1);break;
    case'p':this.send({k:'q',t:d.t});break;case'q':this.rtt=lerp(this.rtt||performance.now()-d.t,performance.now()-d.t,.3);break}},
  beat(){clearInterval(this.bt);this.bt=setInterval(()=>this.send({k:'p',t:performance.now()}),1000)},
  lob(){this.send({k:'lob',n:this.me.n,c:this.me.c,s:this.me.s,u:PRO.d.uid,m:this.map})},
  setChar(c){this.me.c=c;this.me.s=PRO.idx(c);if(this.on)this.send({k:'c',c,s:this.me.s})},
  start(){if(!this.host||!this.on)return;const d={k:'start',m:this.map,c:[this.me.c,this.you.c],s:[this.me.s,this.you.s],id:Math.random().toString(36).slice(2,12),n:[this.me.n,this.you.n]};this.send(d);this.begin(d)},
  begin(d){this.vote={};this.ev=[];this.evIn=0;this.sn=0;this.lastN=-1;this.inp={x:0,up:0};this.btn=[];this.inN=-1;this.lastS=performance.now();this.sq=0;if(this.guest)this.gan=[-1,-1];const c=d.c.map(x=>this.pick(x));G.names=d.n.map(x=>this.clean(x));G.mi=this.host?0:1;setMap(MAPS[d.m]?d.m:0);cfg.map=map.i;this.mid=String(d.id||'').slice(0,12);G.startMatch(c,[0,1].map(i=>SKINS[c[i]][this.sk((d.s||[])[i])]))},
  again(){this.vote.me=1;this.send({k:'again'});$('#endS').textContent='รอเพื่อนกดสู้อีกครั้ง';this.tryAgain()},
  tryAgain(){if(this.vote.you&&!this.vote.me&&G.state=='result')$('#endS').textContent='เพื่อนอยากแก้มือ!';if(this.host&&this.vote.me&&this.vote.you)this.start()},
  toLobby(r){if(!r)this.send({k:'lobby'});G.cine=null;G.lock=true;G.ts=1;G.hs=0;G.state='title';paused=false;$('#pause').hidden=true;lobby('room');netPreview();SND.music('menu');SND.duck(1)},
  lost(bye){if(!this.on&&!this.you)return;const g=G.state!='title';this.close();G.cine=null;G.lock=true;G.ts=1;G.hs=0;paused=false;$('#pause').hidden=true;ui('net');G.mi=0;G.names=null;preview();SND.music('menu');SND.duck(1);this.err(bye?'เพื่อนออกจากห้องแล้ว':'การเชื่อมต่อหลุด')},
  leave(){this.send({k:'bye'});const p=this.peer;this.peer=null;setTimeout(()=>{try{p&&p.destroy()}catch(e){}},300);this.close()},
  close(){clearInterval(this.bt);const p=this.peer;this.on=this.host=this.guest=0;this.ch=this.st=this.peer=this.you=null;this.gid=null;this.code='';if(p)try{p.destroy()}catch(e){}},
  // ---- host side
  gotIn(d){if(!d||!(d.i>this.inN))return;this.inN=d.i;this.inp={x:clamp(+d.x||0,-1,1),up:d.u?1:0};this.lastIn=performance.now();for(const[q,b]of(Array.isArray(d.b)?d.b:[]))if(q>this.sq){this.sq=q;if(G.state=='play'&&!G.lock){if(b=='dl'||b=='dr')G.dash(G.f[1],b=='dr'?1:-1);else if(/^(a|h|s1|s2|s3|ct|u|sp)$/.test(b))G.f[1].press(b)}}},
  remote(){return performance.now()-this.lastIn>700?{x:0,up:0}:this.inp},
  rec(i,a){if(!this.host||!this.on||G.state=='title')return;const E=a.map(v=>v instanceof Fighter?'@'+G.f.indexOf(v):typeof v=='number'?Math.round(v*100)/100:Array.isArray(v)?v:v&&typeof v=='object'?Object.fromEntries(Object.entries(v).map(([k,q])=>[k,k=='c'?(q===Fx.GC?'G':q&&q.h?q.h:'F'):typeof q=='number'?Math.round(q*100)/100:q])):v);this.ev.push([++this.seq,i,E,4]);if(this.ev.length>90)this.ev.splice(0,this.ev.length-90)},
  snap(){if(!this.host||!this.on||!this.st||!this.st.open||G.state=='title')return;const q=v=>Math.round(v*1000)/1000;const s={i:++this.sn,g:[G.state,q(G.it||0),G.first?1:0,q(G.introL||0),q(G.time),G.round,G.lock?1:0,G.fin?1:0,q(G.ts),q(Math.max(0,G.hs)),G.f.indexOf(G.koW),G.f.indexOf(G.over)],c:G.cine?[G.f.indexOf(G.cine.f),q(G.cine.t)]:0,f:G.f.map(f=>[q(f.x),q(f.y),q(f.vx),q(f.vy),f.face,f.hp,f.st,q(f.t),f.mn||'',f.an,q(f.pw),f.wins,f.combo,f.cdm,q(f.sk),f.sa?1:0,q(f.spx||0),f.hp_||'',q(f.stun),f.dd||1,q(f.ph),q(f.cd.s1),q(f.cd.s2),q(f.cd.s3),q(f.cd.ct),f.dead?1:0,f.fz>0?1:0,q(f.spT),q(f.slT),q(f.fro),q(f.burn)])};if(G.pj.length)s.p=G.pj.map(p=>[p.k,q(p.x),q(p.y),q(p.vx),q(p.vy)]);s.e=this.ev.map(e=>[e[0],e[1],e[2]]);for(const e of this.ev)e[3]--;this.ev=this.ev.filter(e=>e[3]>0);try{this.st.send(s)}catch(e){}},
  // ---- guest side
  press(b){this.btn.push([++this.bs,b]);if(this.btn.length>8)this.btn.shift()},
  sendIn(){if(this.st&&this.st.open){const i=G.lock?{x:0,up:0}:input();try{this.st.send({i:++this.sn,x:Math.round(i.x*100)/100,u:i.up,b:this.btn})}catch(e){}}},
  gotS(s){if(!s||!(s.i>this.lastN)||G.state=='title')return;this.lastN=s.i;this.lastS=performance.now();const g=s.g,p=G.state,pr_=G.round;G.it=g[1];G.first=!!g[2];G.introL=g[3];G.time=g[4];G.round=g[5];G.lock=!!g[6];G.fin=g[7];G.ts=g[8];G.hs=g[9];G.koW=G.f[g[10]]||null;
    s.f.forEach((a,k)=>{const f=G.f[k];const ox=f.x,oy=f.y;[f.nx,f.ny,f.vx,f.vy,f.face,f.hp,f.st,f.t]=a;f.pw=a[10];if(f.wins!==a[11]){f.wins=a[11];f.wch=1}f.combo=a[12];f.cdm=a[13];f.sk=a[14];f.sa=a[15];f.spx=a[16];f.hp_=a[17];f.stun=a[18];f.dd=a[19];f.ph=a[20];f.cd={s1:a[21],s2:a[22],s3:a[23],ct:a[24]};f.dead=a[25];f.fzz=a[26];f.spT=a[27]||0;f.slT=a[28]||0;f.fro=a[29]||0;f.burn=a[30]||0;
      if(a[9]!==this.gan[k]){this.gan[k]=a[9];if(a[8]&&f.M[a[8]]){f.mn=a[8];f.poseFrom(a[8])}}f.m=f.st=='atk'?f.M[a[8]]||null:null;if(f.st=='atk'&&!f.m)f.st='idle';f.ex=ox-f.nx;f.ey=oy-f.ny;if(Math.abs(f.ex)>1.1||Math.abs(f.ey)>1.1)f.ex=f.ey=0;f.x=f.nx+f.ex;f.y=f.ny+f.ey});
    G.pj=(s.p||[]).filter(p=>PJG[p[0]]).map(p=>({k:p[0],x:p[1],y:p[2],vx:p[3],vy:p[4]}));if(s.c){if(!G.cine||G.cine.f!==G.f[s.c[0]])G.cine={f:G.f[s.c[0]],t:0};G.cine.t=s.c[1]}else G.cine=null;
    if(G.round!==pr_||g[0]=='intro'&&p!='intro'){hud(1);$$('.cb').forEach(e=>e.classList.remove('on'));G.f.forEach(f=>f.rig.reset())}
    for(const[q,i,a]of s.e||[])if(q>this.evIn){this.evIn=q;this.play(i,a)}
    if(g[0]=='result'&&p!='result'){G.state='result';G.over=G.f[g[11]]||G.f[0];result(G.over);SND.music('menu')}else if(g[0]!='result')G.state=g[0]=='intro'?'intro':'play'},
  play(i,a){const r=REC[i];if(!r)return;r[0][r[2]](...a.map(v=>v===null?undefined:typeof v=='string'&&v[0]=='@'?G.f[+v[1]]:v&&typeof v=='object'?{...v,...('c'in v?{c:v.c=='G'?Fx.GC:Array.isArray(v.c)?pal(String(v.c[0]),String(v.c[1])):Fx.FC}:{})}:v))},
  guestSim(dt){this.sendIn();if(performance.now()-this.lastS>1600){$('#wait').hidden=false;return}$('#wait').hidden=true;if(G.hs>0){G.hs-=dt;return}const d=dt*G.ts;for(const f of G.f){if(f.fzz)continue;f.t+=d;f.nx=clamp(f.nx+f.vx*d,-BIN,BIN);if(f.ny>0||f.vy>0){f.ny=Math.max(0,f.ny+f.vy*d)}const k=Math.exp(-dt*16);f.ex*=k;f.ey*=k;f.x=f.nx+f.ex;f.y=Math.max(0,f.ny+f.ey);if(f.st=='walk')f.ph+=d*(f.vx*f.face>0?9.5:-8)}for(const p of G.pj){p.x+=p.vx*d;p.y+=p.vy*d}if(G.cine)G.cine.t+=dt}
};
// calls that the guest repeats to see and hear the same fight
const REC=[];
function record(o,names,always){for(const n of names){const f=o[n],i=REC.length;REC.push([o,f,n]);o[n]=function(...a){if(NET.host&&!record.d&&(always||record.step))NET.rec(i,a);record.d++;try{return f.apply(o,a)}finally{record.d--}}}}record.d=0;record.step=0;
