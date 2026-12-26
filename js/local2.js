// Two people, one screen. Split touch controls on a phone or tablet, two halves of one keyboard, or pads; any mix works. Nothing here pays or counts: it is only for fun.
window.L2on=0;
const L2={k:[{},{}],t:[{x:0,y:0},{x:0,y:0}],p:[{x:0,up:0},{x:0,up:0}],was:[0,0],pw:[0,0],tap:[{d:0,t:0},{d:0,t:0}],sc:[0,0],
 KB:[{KeyA:'<',KeyD:'>',KeyW:'^',KeyF:'a',KeyG:'h',KeyR:'s1',KeyT:'s2',KeyY:'s3',KeyH:'ct',KeyV:'u',KeyC:'sp',KeyX:'du'},
  {ArrowLeft:'<',ArrowRight:'>',ArrowUp:'^',KeyJ:'a',KeyK:'h',KeyU:'s1',KeyI:'s2',KeyO:'s3',KeyL:'ct',KeyP:'u',KeyN:'sp',KeyM:'du',Numpad1:'a',Numpad2:'h',Numpad3:'ct',Numpad4:'s1',Numpad5:'s2',Numpad6:'s3',Numpad0:'u',Numpad7:'sp',Numpad8:'du'}],
 get c(){const c=cfg.p2||(cfg.p2={a:'lian',b:'heng',m:0});for(const k of['a','b'])if(!PRO.has(c[k]))c[k]=k=='a'?'lian':'heng';if(!MAPS[c.m])c.m=0;return c},
 touch(){return matchMedia('(any-pointer:coarse)').matches||this.ft},
 // ---- choosing
 open(){if(CITY.on)CITY.leave();if(QM.on)QM.cancel();if(window.L2on)this.off();this.sc=[0,0];ui('l2');SND.music('menu');SND.duck(1);this.draw();this.look()},
 look(){const c=this.c;CUT.stop();MV.stop();G.over=null;G.rule='';G.tw=G.tm=null;setMap(c.m);G.spawn([c.a,c.b],[PRO.skinOf(c.a),PRO.skinOf(c.b)]);G.f.forEach(f=>{f.reset();f.wins=0;f.x=f.side*1.15});G.state='title'},
 how(){const n=PAD.get().length,t=this.touch(),kb=!matchMedia('(pointer:coarse)').matches;const K1='A D เดิน W กระโดด · F G โจมตี · R T Y สกิล · H สวน · V อวตาร · C พิเศษ',K2='ลูกศรเดินและกระโดด · J K โจมตี · U I O สกิล · L สวน · P อวตาร · N พิเศษ (หรือแป้นตัวเลข)';
  return n>1?['จอยตัวที่ 1','จอยตัวที่ 2']:n==1?[t&&!kb?'ปุ่มบนจอ':K1,'จอย']:t&&!kb?['ปุ่มครึ่งซ้ายของจอ','ปุ่มครึ่งขวาของจอ']:[K1,K2]},
 draw(){const c=this.c,H=this.how(),A=ORDER.filter(k=>PRO.has(k)),sL=[...$$('#l2B .l2c')].map(e=>e.scrollLeft);$('#l2B').innerHTML=[['a',0],['b',1]].map(([k,i])=>`<div class="l2p p${i}"><h3>ผู้เล่น ${i+1} <b>${INFO[c[k]].n}</b></h3><div class="l2c">${A.map(q=>`<button data-l2c="${k}${q}" aria-pressed="${q==c[k]}" aria-label="ผู้เล่น ${i+1} ${INFO[q].n}"><img src="${porOf(q,PRO.skinOf(q))}" alt=""></button>`).join('')}</div><p>${H[i]}</p></div>`).join('')+`<div class="l2m">${MAPS.map((m,i)=>`<button data-l2m="${i}" aria-pressed="${i==c.m}" style="--a:${m.c[0]};--b:${m.c[1]}">${m.name}</button>`).join('')}</div>`;$$('#l2B .l2c').forEach((e,i)=>e.scrollLeft=sL[i]||0)},
 // ---- the match
 start(){const c=this.c,A=PRO.skinOf(c.a),B=PRO.skinOf(c.b),o=[cfg.mode,cfg.tm,cfg.me,cfg.map,cfg.foe,cfg.lv];if(NET.on||NET.peer)NET.leave();closeSheet();G.ev=0;G.gh=null;G.rkb=0;G.tut=0;G.auto=null;
  if(!window.L2on){this.rw=rotW;if(port&&this.pads()){rotW=true}}window.L2on=1;$('#app').dataset.l2=1;size();cfg.mode='vs';cfg.tm=0;cfg.me=c.a;cfg.foe=c.b;cfg.map=c.m;cfg.lv=2;PV2=c.b;setMap(c.m);G.startMatch(null,[A,B]);[cfg.mode,cfg.tm,cfg.me,cfg.map,cfg.foe,cfg.lv]=o;save();
  const f=G.f[1];f.lvd=G.f[0].lvd||1;MA.wear(f,MA.eq(c.b));G.names=['ผู้เล่น 1','ผู้เล่น 2'];G.bot={think:()=>this.read(1)};this.clear();hud(1);this.ui()},
 clear(){this.k=[{},{}];this.t.forEach(t=>{t.x=t.y=0});this.p.forEach(p=>{p.x=p.up=0});this.was=[0,0];this.pw=[0,0]},
 pads(){return this.touch()&&PAD.get().length<2},
 // which halves of the screen need buttons
 ui(){const n=PAD.get().length,t=this.touch();$('#app').dataset.l2=t&&n==1?'1':t&&!n?'2':'0';for(const i of[0,1]){const f=G.f[i];$$(`#l2T${i} [data-l2b]`).forEach(b=>{const k=b.dataset.l2b.slice(1),q=/^s\d/.test(k)&&f.lo&&SKX[f.id]?LO.ic(f.id,f.lo[+k[1]-1],f.god):(ICON[f.id]||{})[k]||ICON.x[k];b.querySelector('svg').innerHTML=k=='u'?'<path d="M16 28c-7 0-12-4-13-11 4 0 6 1 8 3-2-5-1-11 5-17 6 6 7 12 5 17 2-2 4-3 8-3-1 7-6 11-13 11z"/>':q||''})}},
 read(i){const k=this.k[i],t=this.t[i],p=this.p[i];let x=(k['>']?1:0)-(k['<']?1:0),up=k['^']?1:0;if(Math.abs(t.x)>.28)x=clamp(t.x*1.35,-1,1);if(t.y<-.55)up=1;if(p.x)x=p.x;if(p.up)up=1;return{x,up}},
 free(){return G.state=='play'&&!G.lock&&!paused},
 hit(i,b){if(this.free()&&G.f[i])G.f[i].press(b)},
 flick(i,d){const n=performance.now(),l=this.tap[i];if(!this.free())return;if(l.d==d&&n-l.t<290){G.dash(G.f[i],d);l.t=0}else this.tap[i]={d,t:n}},
 key(e,dn){for(const i of[0,1]){const b=this.KB[i][e.code];if(!b)continue;if(/[<>^]/.test(b)){this.k[i][b]=dn;if(dn&&b!='^')this.flick(i,b=='>'?1:-1)}else if(dn)this.hit(i,b);return 1}if(dn&&e.code=='Escape'){pause(!paused);return 1}return e.code=='Space'},
 pad(g,D,L){const i=L.length>1?L.indexOf(g):1;if(i>1)return;const[x,y]=PAD.ax(g),b=j=>g.buttons[j]&&g.buttons[j].pressed,p=this.p[i];p.x=x;p.up=b(0)||b(12)||y<-.6?1:0;const d=x>.6?1:x<-.6?-1:0;if(d&&d!=this.pw[i])this.flick(i,d);if(Math.abs(x)<.3)this.pw[i]=0;else if(d)this.pw[i]=d;for(const j of D)if(PAD.M[j])this.hit(i,PAD.M[j])},
 hud(){for(const i of[0,1]){const f=G.f[i];if(!f||!f.cd)continue;for(const k of['s1','s2','s3','ct']){const e=this.B[i][k],c=f.cd[k];e.classList.toggle('cd',c>0);e.style.setProperty('--c',c/f.M[k].cd)}this.B[i].u.classList.toggle('rdy',f.pw>=100&&!(f.cd.u>0));this.B[i].sp.classList.toggle('rdy',f.pw>=50&&f.spT<=0)}},
 over(w){const i=G.f.indexOf(w);this.sc[i]++;setTimeout(()=>{if(G.state!='result'||!window.L2on)return;ui('end');$('#endT').textContent=`ผู้เล่น ${i+1} ชนะ`;$('#endS').textContent=`รวม ${this.sc[0]} ต่อ ${this.sc[1]} · ${w.i.n} ยืนเป็นคนสุดท้าย`;$('#endC').textContent=G.best||0;$('#endR').innerHTML='';$('#endV').innerHTML=REP.btns();$('#endL').hidden=true;$('#endN').hidden=true},1500)},
 off(){if(!window.L2on)return;window.L2on=0;delete $('#app').dataset.l2;if(this.rw!==undefined){rotW=this.rw;this.rw=undefined}G.names=null;paused=false;$('#pause').hidden=true;G.cine=null;G.lock=true;G.ts=1;G.hs=0;G.state='title';this.clear();size()},
 init(){const s=document.createElement('section');s.className='scr';s.id='l2';s.innerHTML='<div class="pn"><h2>2 คน เครื่องเดียว</h2><div id="l2B"></div><div class="go"><button class="cta" data-l2="go">เริ่มสู้</button><button class="cta alt dupb" data-l2="x">กลับ</button></div></div>';$('#ps').after(s);
  this.B=[0,1].map(i=>{const d=document.createElement('div');d.id='l2T'+i;d.className='l2t';d.innerHTML=`<div class="l2j"><div class="l2s"><i></i></div></div><div class="l2g">${['s1','s2','s3','u','sp','ct','h','a'].map(k=>`<button class="l2k ${/^s\d/.test(k)?'k':k=='ct'?'g':k}" data-l2b="${i}${k}" aria-label="ผู้เล่น ${i+1} ${{s1:'สกิล 1',s2:'สกิล 2',s3:'สกิล 3',u:'อวตาร',sp:'สกิลพิเศษ',ct:'เคาน์เตอร์',h:'ท่าหนัก',a:'โจมตี'}[k]}"><svg viewBox="0 0 32 32"></svg></button>`).join('')}</div>`;$('#hud').append(d);
   const z=d.querySelector('.l2j'),st=d.querySelector('.l2s'),n=d.querySelector('i'),T=this.t[i];let id=null,ox,oy;const mv=e=>{if(e.pointerId!==id)return;const r=Math.max(30,Math.min(W,H)*.1);let[dx,dy]=loc(e.clientX-ox,e.clientY-oy);const l=Math.hypot(dx,dy);if(l>r){dx*=r/l;dy*=r/l}T.x=dx/r;T.y=dy/r;n.style.transform=`translate(${dx}px,${dy}px)`;const q=T.x>.6?1:T.x<-.6?-1:0;if(q&&q!=this.was[i])this.flick(i,q);if(Math.abs(T.x)<.3)this.was[i]=0;else if(q)this.was[i]=q};
   z.addEventListener('pointerdown',e=>{e.preventDefault();if(id!==null)return;id=e.pointerId;try{z.setPointerCapture(id)}catch(x){}const b=st.getBoundingClientRect(),r=Math.max(30,Math.min(W,H)*.1);ox=b.left+b.width/2;oy=b.top+b.height/2;if(Math.hypot(e.clientX-ox,e.clientY-oy)>r*1.5){ox=e.clientX;oy=e.clientY}T.x=T.y=0;mv(e)});z.addEventListener('pointermove',mv);const up=e=>{if(e.pointerId!==id)return;id=null;T.x=T.y=0;this.was[i]=0;n.style.transform=''};z.addEventListener('pointerup',up);z.addEventListener('pointercancel',up);
   const o={};d.querySelectorAll('[data-l2b]').forEach(b=>{const k=b.dataset.l2b.slice(1);o[k]=b;b.addEventListener('pointerdown',e=>{e.preventDefault();SND.init();this.hit(i,k);b.classList.add('dn');setTimeout(()=>b.classList.remove('dn'),110)})});return o})}
};
L2.init();
{const inp=input;input=function(){return window.L2on?L2.read(0):inp()};
 const q=QU.hit;QU.hit=function(k,n=1){if(!window.L2on)return q.call(this,k,n)};
 const r=result;result=function(w){window.L2on?L2.over(w):r(w)};
 const h=hud;hud=function(f){h(f);if(window.L2on)L2.hud()};
 const g=GH.ok;GH.ok=function(){return!window.L2on&&g.call(this)};const m=EM.can;EM.can=function(){return!window.L2on&&m.call(this)};
 const hb=hub;hub=function(){L2.off();hb()};
 // the same end and pause buttons, meaning this mode
 $('#app').addEventListener('click',e=>{if(!window.L2on)return;const b=e.target.closest('#again,#rst,.quit');if(!b)return;e.stopPropagation();SND.p('ok');paused=false;$('#pause').hidden=true;if(b.matches('.quit'))L2.open();else L2.start()},true)}
$('#l2').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;SND.init();const d=b.dataset,c=L2.c;if(d.l2=='go'){SND.p('ok');L2.start()}else if(d.l2=='x'){SND.p('ui');hub()}else if(d.l2c){SND.p('ui');const k=d.l2c[0],v=d.l2c.slice(1);c[k]=v;save();L2.draw();L2.look();SND.voice(INFO[v].v+'intro','x')}else if(d.l2m){SND.p('ui');c.m=+d.l2m;save();L2.draw();L2.look()}});
addEventListener('gamepadconnected',()=>{if(window.L2on)L2.ui();else if($('#app').dataset.s=='l2')L2.draw()});addEventListener('gamepaddisconnected',()=>{if(window.L2on)L2.ui();else if($('#app').dataset.s=='l2')L2.draw()});
