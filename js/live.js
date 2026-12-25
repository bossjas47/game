// Watching a friend's fight as it happens. A watcher takes no seat: the host sends the same frames to one more phone.
const LIVE={W:new Map(),max:4,cd:'',sd:null,n:0,
  // ---- host
  can(){return NET.host&&!NET.co&&!NET.tn&&!QM.on&&!NET.qk&&cfg.lv!==0&&this.W.size<this.max},
  add(c){let w=this.W.get(c.peer);if(!w){if(!this.can()){c.label=='c'&&c.send({k:'full',w:1});setTimeout(()=>c.close(),500);return}w={id:c.peer,seen:performance.now(),n:'ผู้ชม'};this.W.set(c.peer,w)}if(c.label=='c')w.ch=c;else w.st=c;
    c.on('data',d=>{if(!d||typeof d!='object')return;w.seen=performance.now();if(c.label!='c')return;if(d.k=='wt'&&!w.in){w.in=1;w.n=NET.clean(d.n);this.lob1(w);if(G.state!='title'&&this.sd)this.to(w,{...this.sd,me:0});this.tell();toast(w.n+' เข้ามาดูสด')}else if(d.k=='em'&&w.in&&EMS[d.i|0]){const n=performance.now();if(n-(w.ea||-9e9)<900)return;w.ea=n;EM.crowd(w.n,d.i|0);for(const q of NET.cs.values())if(q.seat>=0)NET.to(q,{k:'em',i:d.i|0,f:-1,n:w.n});for(const z of this.W.values())if(z!==w)this.to(z,{k:'em',i:d.i|0,f:-1,n:w.n})}else if(d.k=='bye')this.drop(w)});
    c.on('close',()=>this.drop(w))},
  drop(w){if(this.W.get(w.id)!==w)return;this.W.delete(w.id);for(const c of[w.ch,w.st])try{c&&c.close()}catch(e){}if(w.in)this.tell()},
  to(w,d){try{w.ch&&w.ch.open&&w.ch.send(d)}catch(e){}},
  send(d){if(!this.W.size||/^(pk|rcp|again|v|co|tn)$/.test(d.k))return;const n=performance.now();for(const w of[...this.W.values()]){if(d.k=='p'&&n-w.seen>20000){this.drop(w);continue}if(w.in)this.to(w,d)}},
  chs(){const L=[];if(this.W.size)for(const w of this.W.values())if(w.in&&w.st&&w.st.open)L.push(w);return L},
  lob1(w){this.to(w,{k:'lob',tm:NET.tm,...(NET.br?{br:[BR.b,BR.t]}:{}),m:NET.map,h:NET.si,P:NET.P.map(p=>p?{n:p.n,c:p.c,s:p.s}:0)})},
  lob(){for(const w of this.W.values())if(w.in)this.lob1(w)},
  tell(){const n=this.chs().length;this.eye(n);NET.send({k:'wn',n})},
  eye(n){this.n=n|0;const e=$('#eye');e.hidden=!this.n;e.lastChild.textContent=this.n},
  // ---- the watcher
  go(code){closeSheet();if(!NET.ok()){toast('ตอนนี้ออนไลน์ไม่ได้');return}if(NET.peer)NET.leave();CO.want=BR.want=0;setName();SND.p('ok');NET.join(code,0,0,1)},
  offer(code,w){sheet('lv',w?'ห้องนี้กำลังสู้อยู่':'ห้องนี้เต็มแล้ว',`<p class="note">เข้าไปดูสดได้เลย เห็นทุกท่าพร้อมคนในห้อง และส่งอีโมตเชียร์ได้</p><button class="cta gold" data-lw="${code}">ดูสด</button>`)},
  msg(d){switch(d.k){
    case'lob':NET.on=1;NET.tm=d.tm?1:0;NET.br=Array.isArray(d.br)?1:0;if(NET.br){BR.b=clamp(d.br[0]|0,0,2);BR.t=clamp(d.br[1]|0,0,4)}NET.P=(Array.isArray(d.P)?d.P:[]).slice(0,NET.max).map(p=>p?NET.man(p):null);NET.si=0;NET.hs=d.h|0;NET.map=MAPS[d.m]?d.m:0;NET.beat();if(G.state=='title')this.room();return 1;
    case'start':TN.spec=1;closeSheet();NET.begin({...d,me:0});$('#app').classList.add('spec','lvw');this.name();return 1;
    case'lobby':this.idle();this.room();return 1;
    case'full':NET.close();NET.wt=0;NET.err('ห้องนี้เปิดให้ดูไม่ได้ หรือมีคนดูเต็มแล้ว');return 1;
    case'again':case'v':return 1;case'wn':this.eye(d.n);return 1}return 0},
  name(){$('#spT').textContent=`ดูสด ${G.tm?'ห้อง '+NET.code:G.f[0].nm||NET.P.map(p=>p?p.n:'?').join(' ปะทะ ')}`;$('#spX').hidden=false;$('#spN').hidden=!G.tm},
  next(){const n=G.tm&&G.tm.raid?4:G.f.length;for(let i=1;i<=n;i++){const k=(G.mi+i)%n;if(!G.f[k].dead||i==n){G.mi=k;break}}G.tm&&(G.tm.br=0);$('#mnL').br=null;$('#mnL').f=null;hud(1);G.f.forEach((f,i)=>G.tm.tg[i]&&G.tm.tg[i].classList.toggle('me',i==G.mi))},
  idle(){G.cine=null;G.lock=true;G.ts=1;G.hs=0;G.state='title';G.over=null;G.mi=0;$('#app').classList.remove('spec','lvw');$('#mnL').classList.remove('m3');$('#hud').classList.remove('bf');$('#mnL').br=null;$('#mnR').hidden=false;$('#tags').innerHTML='';G.tm=null;SND.duck(1);SND.music('menu')},
  room(t='รอเจ้าของห้องเริ่มสู้'){ui('ev');const P=NET.P.filter(Boolean);if(P[0]){const a=P[0];preview({solo:1,skin:0,map:NET.map})}$('#evB').innerHTML=`<div class="wt"><h2>ดูสด</h2><p>ห้อง ${NET.code} · ${t}</p></div><ul class="ql dmgl">${P.map(p=>`<li><img src="${porOf(p.c,SKINS[p.c][p.s||0])}" alt=""><div><b>${p.n}</b><em>${INFO[p.c].n}</em></div><span></span></li>`).join('')}</ul><button class="cta alt" data-lw="x">เลิกดู</button>`},
  end(w){const s=PRO.d.st||(PRO.d.st={});s.sp=(s.sp||0)+1;PRO.later();const T=G.tm,W=T&&T.raid?(w===T.B?'บอสชนะ':'ล้มบอสสำเร็จ'):T?'ทีม'+G.f.filter(f=>f.team==w.team).map(f=>f.nm).join(' กับ ')+' ชนะ':(G.names?G.names[G.f.indexOf(w)]:w.i.n)+' ชนะ';setTimeout(()=>{if(G.state!='result'||!NET.wt)return;$('#app').classList.remove('spec','lvw');$('#tags').innerHTML='';ui('ev');$('#evB').innerHTML=`<div class="wt"><h2>${W}</h2><p>รอดูยกต่อไปได้เลย ภาพจะมาเองเมื่อห้องเริ่มสู้ใหม่</p></div><button class="cta alt" data-lw="x">เลิกดู</button>`},1500)},
  quit(m){const c=NET.code;if(NET.wt)NET.send({k:'bye'});NET.wt=0;TN.spec=0;const p=NET.peer;NET.peer=null;setTimeout(()=>{try{p&&p.destroy()}catch(e){}},300);NET.close();G.names=null;paused=false;$('#pause').hidden=true;this.idle();this.eye(0);if(this.fr){this.fr=0;frScr();if(m)toast(m)}else{openNet();if(m)$('#netMsg').textContent=m;$('#room').value=c||''}},
  // ---- friends see that a friend is fighting
  rm(c){this.cd=c;for(const f in FR.C)this.rm1(f)},
  rm1(f){const q=FR.C[f],r=FR.L()[f];if(q&&q.open&&r&&r.st=='ok')try{q.c.send({k:'rm',r:cfg.lv===0?'':this.cd})}catch(e){}}
};
$('#app').addEventListener('click',e=>{const b=e.target.closest('[data-lw]');if(!b)return;const k=b.dataset.lw;if(k=='x'){SND.p('ui');LIVE.quit()}else if(k=='n'){SND.p('ui');LIVE.next()}else if(k=='set'){cfg.lv=cfg.lv===0?1:0;save();SND.p('ui');if(LIVE.cd)LIVE.rm(LIVE.cd);GFX.sheet()}else if(k=='rm'){const v=String($('#room').value).replace(/\D/g,'');if(v.length!=5){$('#netMsg').textContent='ใส่เลขห้อง 5 หลักก่อน แล้วกดดูสด';return}LIVE.fr=0;LIVE.go(v)}else{LIVE.fr=$('#app').dataset.s=='fr';LIVE.go(k)}});
{const r=result;result=function(w){if(NET.wt){LIVE.end(w);return}r(w)};
 const g=FR.got;FR.got=async function(f,d,au,q){if(d.k=='rm'){const r=this.L()[f];if(q&&r&&r.st=='ok'&&/^(\d{5})?$/.test(d.r)){q.rm=d.r;this.draw()}return}await g.call(this,f,d,au,q);if(d.k=='au'&&q&&q.au&&LIVE.cd)LIVE.rm1(f)};
 const w=FR.draw;FR.draw=function(){w.call(this);if($('#app').dataset.s!='fr')return;for(const f in this.C){const q=this.C[f];if(!q.open||!q.au||!q.rm)continue;const b=$(`#frL [data-fw="${f}"]`);if(!b)continue;const l=b.closest('li');l.querySelector('span').textContent='กำลังสู้อยู่ตอนนี้';b.insertAdjacentHTML('beforebegin',`<button class="y" data-lw="${q.rm}">ดูสด</button>`);b.classList.remove('y')}};
 const s=GFX.sheet;GFX.sheet=function(){s.call(this);const b=$('#sheet [data-cx=emo]');if(b)b.insertAdjacentHTML('afterend',`<button class="${b.className}" data-lw="set" ${b.hasAttribute('aria-pressed')?`aria-pressed="${cfg.lv!==0}"`:''}>ให้ดูสด: ${cfg.lv===0?'ปิด':'เปิด'}</button>`)};
 const b=BR.net;BR.net=function(d){b.call(this,d)}}
