// A duel survives a lost line. The fight stands still while the other one finds the way back: a tunnel, a phone call, even a reloaded page.
// Whoever runs the fight opens a side door named after a secret the two share; the guest keeps knocking until the time is up.
const RJ={st:'',T:75,ID:'bualfrj15-',KEY:'bualf_rj',k:'',mid:'',brb:0,fr:0,sv:null,iv:0,
 now:()=>performance.now(),key(){return Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')},
 plain(){return!!NET.on&&!NET.tm&&!NET.tn&&!NET.co&&!NET.br&&!NET.wt&&!TN.run&&!CO.on},
 live(){return this.plain()&&!!this.k&&!!G.f&&G.f.length==2&&!G.tw&&!G.tm&&/^(play|intro)$/.test(G.state)&&!this.last()},
 // the deciding blow has landed: nothing left to wait for
 last(){return!!G.fin&&!!G.f&&G.f.some(f=>f.wins>=(G.need||2))},
 left(){return Math.max(0,this.T-(this.now()-this.t0)/1000)},
 foe(){const p=NET.P[1-NET.si];return p?p.n:'คู่ต่อสู้'},
 // ---- the secret, handed over when a fight begins
 arm(d){this.reset();if(!this.plain()||d.tm)return;this.mid=NET.mid;this.sd=d;if(NET.host){this.k=this.key();for(const q of NET.cs.values())if(q.seat>=0)NET.to(q,{k:'rk',v:this.k})}this.keep()},
 reset(){this.st='';this.brb=0;this.k='';this.fr=0;this.soft=0;clearTimeout(this.ct);this.shut();this.draw()},
 shut(){const p=this.P;this.P=null;if(p&&p!==NET.peer)try{p.destroy()}catch(e){}},
 forget(){try{localStorage.removeItem(this.KEY)}catch(e){}},
 // a few numbers on this phone, so a reloaded page knows where it was
 keep(){if(!this.k||!this.plain())return;const o={r:NET.host?'h':'g',k:this.k,m:this.mid,t:Date.now(),qk:NET.qk?1:0,code:NET.code,mp:NET.map,P:NET.P.map((p,i)=>({n:p.n,c:p.c,s:p.s,u:i==NET.si?PRO.d.uid:p.u,e:i==NET.si?MA.eq(p.c):p.e,r:i==NET.si?LD.d.rp:p.r})),a:ACC.cur};
  if(NET.host){o.sd=this.sd;if(G.f&&G.f.length==2)o.g={rd:G.round,tm:G.time,f:G.f.map(f=>[f.wins,f.hp,Math.round(f.pw),f.form|0,G.fin?0:Math.round(f.x*100)/100]),fin:G.fin?1:0}}
  try{localStorage[this.KEY]=JSON.stringify(o)}catch(e){}},
 saved(){try{const o=JSON.parse(localStorage[this.KEY]||'null');return o&&o.k&&Date.now()-o.t<(this.T-12)*1000&&o.a===ACC.cur&&Array.isArray(o.P)&&o.P.length==2?o:null}catch(e){return null}},
 // ---- the one who runs the fight: stand still and hold the door
 hold(quiet){if(this.st=='h'||this.st=='c')return;if(!quiet){this.st='h';this.t0=this.now();SND.p('ui');this.draw()}this.door()},
 door(){if(this.P||!this.k)return;const p=this.P=new Peer(this.ID+this.k,NET.opts());p.on('connection',c=>c.on('open',()=>{c.on('data',d=>{if(d&&d.k=='rj'&&c.label=='c'&&d.m===this.mid){c.rj=d;this.meet(c.peer)}});(p.L||(p.L={}))[c.peer+c.label]=c;this.meet(c.peer)}));
  p.on('disconnected',()=>setTimeout(()=>{try{this.P===p&&!p.destroyed&&p.reconnect()}catch(e){}},1200));p.on('error',()=>{if(this.P!==p||p.open)return;this.P=null;try{p.destroy()}catch(e){}setTimeout(()=>{if(this.st=='h')this.door()},2000)})},
 meet(id){const L=this.P&&this.P.L,c=L&&L[id+'c'],s=L&&L[id+'s'];if(!c||!s||!c.rj||c.in||!this.k)return;c.in=1;for(const q of[...NET.cs.values()]){NET.cs.delete(q.id);for(const z of[q.ch,q.st])try{z&&z.close()}catch(e){}}
  const q={id,seat:1-NET.si,ch:c,st:s,inp:{x:0,up:0},lastIn:0,sq:c.rj.f?0:c.rj.b|0,inN:-1,rtt:0,seen:this.now()};NET.cs.set(id,q);NET.wire(c,q);NET.wire(s,q);const fresh=G.state=='title';
  NET.to(q,{k:'rjok',me:q.seat,...(c.rj.f?{d:this.sd,P:NET.P.map((p,i)=>({n:p.n,c:p.c,s:p.s,u:i==NET.si?PRO.d.uid:p.u,e:i==NET.si?MA.eq(p.c):p.e,r:i==NET.si?LD.d.rp:p.r}))}:{})});if(fresh)this.stage();this.card();this.go()},
 // the reloaded host puts the fight back on its feet: same round, same wounds
 stage(){const g=this.sv&&this.sv.g;this.hs=1;try{NET.begin({...this.sd,me:NET.si})}finally{this.hs=0}if(!g||!G.f||G.f.length!=2)return;let W=g.f.map(f=>clamp(f[0]|0,0,1));G.round=clamp(g.rd|0,1,3)+(g.fin?1:0);G.f.forEach((f,i)=>{f.wins=W[i];const q=g.f[i];if((f.lb||f.xx)&&q[3]&&!g.fin)f.setForm(q[3]|0)});G.startRound(false);if(!g.fin){G.f.forEach((f,i)=>{const q=g.f[i];f.hp=clamp(q[1]|0,1,f.max);f.pw=clamp(q[2]|0,0,100)});G.time=clamp(+g.tm||60,3,60)}hud(1)},
 // both show their card again, so the winner's receipt still works after a reload
 card(){if(RANK.ok())RANK.key().then(k=>NET.send({k:'pk',p:k.pub})).catch(()=>{})},
 // three seconds to find your thumbs
 go(){if(!this.k)return;this.brb=0;this.st=this.last()?'':'c';this.t0=this.now();this.draw();clearTimeout(this.ct);if(this.st)SND.p('ok');this.ct=setTimeout(()=>{if(this.st=='c'){this.st='';this.draw();SND.p('gong')}},3000);NTF_('กลับมาครบแล้ว','แมตช์กำลังเริ่มต่อ','rj')},
 // ---- the guest: knock until somebody opens
 back(){if(this.st=='g')return;const p=NET.peer;NET.ch=NET.st=null;NET.peer=null;if(p)try{p.destroy()}catch(e){}this.st='g';this.t0=this.now();this.draw();this.knock()},
 knock(){if(this.st!='g')return;if(this.left()<=0){this.fail();return}let dn=0;const p=this.P=new Peer(undefined,NET.opts()),again=()=>{if(dn)return;dn=1;clearTimeout(tm);if(NET.peer===p){NET.peer=NET.ch=NET.st=null}if(this.P===p)this.P=null;try{p.destroy()}catch(e){}setTimeout(()=>this.knock(),1400)};const tm=setTimeout(again,9000);
  p.on('error',again);p.on('open',()=>{const id=this.ID+this.k,c=p.connect(id,{label:'c',reliable:true,serialization:'json'}),s=p.connect(id,{label:'s',reliable:false,serialization:'json'});let n=0;const ok=()=>{if(++n<2||dn||this.st!='g')return;NET.peer=p;NET.ch=c;NET.st=s;NET.seen=this.now();NET.wire(c);NET.wire(s);this.sure=()=>{dn=1;clearTimeout(tm)};c.send({k:'rj',m:this.mid,f:this.fr,b:NET.bs})};c.on('open',ok);s.on('open',ok)})},
 ok_(d){if(this.st!='g')return;this.sure&&this.sure();this.P=null;NET.lastN=-1;NET.evIn=0;NET.lastS=NET.seen=this.now();if(this.fr&&d.d){this.fr=0;if(Array.isArray(d.P))NET.P=d.P.slice(0,2).map(p=>NET.man(p));NET.si=clamp(d.me|0,0,1);NET.P[NET.si]=NET.me;this.hs=1;try{NET.begin({...d.d,me:NET.si})}finally{this.hs=0}this.sd=d.d}NET.beat();this.card();this.go()},
 // ---- the time is up, or nobody wants to wait
 fail(){const w=this.brb&&this.now()-this.t0>19000?1:0,sv=this.sv,t=G.state=='title';this.forget();const boot=this.boot;this.sv=null;this.boot=0;this.reset();if(t){NET.close();if(boot)boot();toast('คู่ต่อสู้ไม่อยู่แล้ว');hub();return}NET.byd=w;this.end=1;try{NET.lost(1)}finally{this.end=0}if(!w)$('#netMsg').textContent='การเชื่อมต่อหลุด กลับมาไม่ทัน'},
 // ---- after a reload
 offer(){const o=this.saved();if(!o){this.forget();return false}this.sv=o;this.st='r';this.t0=this.now()-(Date.now()-o.t);this.draw();return true},
 resume(){const o=this.sv;if(!o||this.st!='r')return;const go=()=>{SND.init();if(MV.on)MV.stop();closeSheet();hub();const sv=this.sv;NET.close();this.sv=sv;this.k=o.k;this.mid=o.m;const h=o.r=='h';Object.assign(NET,{on:1,host:h?1:0,guest:h?0:1,si:h?0:1,qk:o.qk,code:String(o.code||''),map:MAPS[o.mp]?o.mp:0});NET.P=o.P.map(p=>NET.man(p));const m=NET.P[NET.si];Object.assign(NET.me,{n:m.n,c:PRO.has(m.c)?m.c:'lian',s:m.s});NET.P[NET.si]=NET.me;this.sd=o.sd;if(h){this.st='h';this.draw();this.door()}else{this.st='g';this.fr=1;this.draw();this.knock()}};if(DOOR.done)go();else{this.wt=1;$('#ldS').click();const iv=setInterval(()=>{if(DOOR.done){clearInterval(iv);if(this.st=='r')setTimeout(go,500)}},150);this.draw()}},
 quit(){if(this.st=='r'){const b=this.boot;this.boot=0;this.sv=null;this.st='';this.forget();this.draw();if(b)b();return}this.fail()},
 // ---- what is on the screen meanwhile
 draw(){let e=this.e;if(!e){if(!this.st)return;e=this.e=document.createElement('div');e.id='rjB';e.innerHTML='<div><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="v" cx="50" cy="50" r="44" pathLength="100"/></svg><b class="n"></b><h2></h2><p role="status"></p><div class="go"><button class="cta gold" data-rj="y">กลับเข้าสู้ต่อ</button><button class="cta alt" data-rj="n"></button></div></div>';$('#app').appendChild(e);e.addEventListener('click',v=>{const b=v.target.closest('[data-rj]');if(!b||b.disabled)return;v.stopPropagation();if(b.dataset.rj=='y'){SND.init();this.resume()}else this.quit()})}
  const s=this.st;e.hidden=!s;if(!s){clearInterval(this.pi);this.pi=0;return}e.className=s;const n=NET.P.length?this.foe():this.sv?NET.clean((this.sv.P[this.sv.r=='h'?1:0]||{}).n):'';e.querySelector('h2').textContent=s=='h'?`รอ ${n} กลับเข้ามา`:s=='g'?'สัญญาณหลุด กำลังต่อใหม่':s=='r'?'แมตช์ยังไม่จบ':'พร้อมนะ';e.querySelector('p').textContent=s=='h'?'หยุดเวลาไว้ให้แล้ว เลือดและยกเท่าเดิม':s=='g'?'ไม่ต้องกดอะไร กลับไปสู้ต่อจากจุดเดิม':s=='r'?`${n} ยังรออยู่ กลับเข้าไปสู้ต่อจากเดิมได้`:'';
  const y=e.querySelector('[data-rj=y]'),x=e.querySelector('[data-rj=n]');y.hidden=s!='r';y.disabled=!!this.wt&&s=='r';y.textContent=this.wt&&s=='r'?'กำลังเปิดเกม':'กลับเข้าสู้ต่อ';x.hidden=s=='c';x.textContent=s=='r'?'ไม่กลับแล้ว':'เลิกรอ';this.beat();if(!this.pi)this.pi=setInterval(()=>this.beat(),200)},
 beat(){const e=this.e,s=this.st;if(!e||!s)return;const c=s=='c',l=c?Math.max(0,3-(this.now()-this.t0)/1000):this.left();e.querySelector('.n').textContent=c?Math.max(1,Math.ceil(l)):Math.ceil(l);e.querySelector('.v').style.strokeDashoffset=100-100*l/(c?3:this.T);if(s=='h'&&this.brb&&this.now()-this.t0>19000){const x=e.querySelector('[data-rj=n]');x.textContent='รับชัยชนะ'}if(l<=0){if(s=='h')this.fail();else if(s=='r')this.quit()}},
 // ---- once in a while: is anybody still there?
 tick(){if(this.st=='h'&&NET.host&&G.state!='title'){const q=[...NET.cs.values()].find(q=>q.seat>=0);if(q&&this.now()-q.seen<1200&&(!this.brb||this.now()-this.t0>2500)){this.shut();this.go()}return}if(this.st)return;if(this.plain()&&this.k&&G.state=='result'){this.forget();if(NET.host&&!NET.cs.size&&this.now()-(this.gone||0)>30000){this.reset();NET.close();G.names=null}return}if(!this.live())return;if(++this.n%2==0)this.keep();
  if(NET.host){const q=[...NET.cs.values()].find(q=>q.seat>=0);if(!q||this.now()-q.seen>7000)this.hold()}else if(this.now()-NET.seen>7000)this.back()},n:0
};
// other files call this; the notice itself lives in notify.js
function NTF_(t,b,k){if(typeof NTF!='undefined')NTF.say(t,b,k)}
{const bg=NET.begin,dr=NET.drop,lo=NET.lost,hc=NET.hctl,gc=NET.gctl,cl=NET.close,gs=NET.guestSim,sm=sim,lv=NET.leave;
 NET.begin=function(d){const h=RJ.hs;if(!h)RJ.reset();bg.call(this,d);if(!h)RJ.arm(d);else RJ.mid=this.mid};
 NET.drop=function(q){if(q.seat>=0&&!this.byd&&this.cs.get(q.id)===q&&this.host&&RJ.plain()&&RJ.k&&(RJ.live()||RJ.last())){this.cs.delete(q.id);for(const c of[q.ch,q.st])try{c&&c.close()}catch(e){}if(RJ.last()){RJ.gone=RJ.now();RJ.hold(1)}else RJ.hold();return}return dr.call(this,q)};
 NET.lost=function(bye){if(!RJ.end){if(RJ.st=='g')return;if(!bye&&this.guest&&RJ.plain()&&RJ.k&&(RJ.live()||RJ.last()&&G.state!='result')){RJ.back();return}}RJ.forget();return lo.call(this,bye)};
 NET.hctl=function(d,q){if(d.k=='brb'){if(q.seat>=0&&RJ.live()){RJ.brb=1;RJ.hold()}return}return hc.call(this,d,q)};
 NET.gctl=function(d){if(!this.wt)switch(d.k){case'rk':if(/^[0-9a-f]{24}$/.test(d.v)&&RJ.plain()){RJ.k=d.v;RJ.keep()}return;case'rjok':RJ.ok_(d);return;case'brb':RJ.brb=1;if(RJ.live())RJ.back();return}return gc.call(this,d)};
 NET.close=function(){if(RJ.k||RJ.st){RJ.reset();if(!RJ.sv)RJ.forget()}return cl.call(this)};
 NET.leave=function(){RJ.forget();return lv.call(this)};
 NET.guestSim=function(dt){if(RJ.st){$('#wait').hidden=true;if(RJ.st=='c')this.sendIn();return}return gs.call(this,dt)};
 sim=function(dt){if(RJ.st)return;sm(dt)};
 // losing the page on a ranked match is only a loss if nobody comes back to it
 const bt=LD.boot;LD.boot=function(){if(RJ.offer()){RJ.boot=()=>bt.call(LD);return}return bt.call(this)};
 RJ.iv=setInterval(()=>RJ.tick(),500)}
