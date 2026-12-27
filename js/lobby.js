// The lobby: the hero has the whole stage. One button to fight, five places to go, one line that says what is worth doing next;
// whatever else the game has sits one touch away, sorted, in the sheets those open. The old menu buttons stay in the page unseen:
// every new button presses its old one, so each mode keeps its own badge, its own line of news and its own lock.
const LOB={yaw:0,yv:0,
 // two-tone icons cut like the models: a = lit faces, b = faces in shade
 I:{sh:['M4 11h24l-2 18H6z','M16 11h12l-2 18H16zM10 11c0-10 12-10 12 0h-3c0-6-6-6-6 0z'],gift:['M3 13h12v15H3zM3 7h12v5H3z','M17 13h12v15H17zM17 7h12v5H17zM16 7c-6 0-8-5-4-5 3 0 4 5 4 5zM16 7c6 0 8-5 4-5-3 0-4 5-4 5z'],
  soc:['M11 4l5 3v5l-5 4-5-4V7zM2 27l3-8 6-1 6 1 3 8z','M22 8l4 2v4l-4 3-4-3v-4zM19 19l4-1 5 1 2 7h-8z'],duel:['M4 3 20 15 17 18 4 6zM28 3 19 10 22 13 28 6zM8 21l4 4-6 5-3-3z','M20 15 25 20 22 24 17 18zM13 16l3 3-6 6-3-3zM24 21l4 5-3 3-5-4z'],
  west:['M2 27 12 8l5 9-4 10z','M12 8l5 9-4 10h8l-1-6zM20 14l10 13h-9l-3-9z'],tower:['M16 1 24 7H8zM10 9h12v3H10zM7 13h18l-2 3H9zM10 18h12v3H10zM5 22h22l-2 3H7zM9 27h14v3H9z','M16 1 24 7h-8zM16 9h6v3h-6zM16 13h9l-2 3h-7zM16 18h6v3h-6zM16 22h11l-2 3h-9zM16 27h7v3h-7z'],
  all:['M4 4h10v10H4zM18 18h10v10H18z','M18 4h10v10H18zM4 18h10v10H4z'],hero:['M16 2 24 7v7l-3 5h-10l-3-5V7zM4 30l4-9 8 3v6z','M16 2l8 5v7l-3 5h-5zM16 24l8-3 4 9H16z'],
  city:['M2 12 16 4v5L5 14zM5 15h11v13H5z','M16 4l14 8-3 2-11-5zM16 15h11v13h-7v-7h-4z'],ach:['M8 3h8v18l-5-4-3-6zM11 26h5v4h-7z','M16 3h8v8l-3 6-5 4zM16 26h5l2 4h-7zM25 5h5l-2 7-4 1zM7 5H2l2 7 4 1z'],
  rank:['M12 6h8v23h-8z','M3 14h8v15H3zM21 18h8v11h-8z'],gc:['M3 14h26v14H3z','M6 5h20l3 8H3zM13 12h6v7h-6z'],quest:['M7 3h15l4 5v21H7z','M22 3v5h4zM11 12h11v2.500H11zM11 17h11v2.500H11zM11 22h7v2.500h-7z'],
  ps:['M16 2 29 10v12L16 30 3 22V10z','M16 7l3 6 6 1-4.500 4 1 6-5.500-3-5.500 3 1-6L7 14l6-1z'],fr:['M11 4l5 3v5l-5 4-5-4V7zM2 27l3-8 6-1 6 1 3 8z','M22 8l4 2v4l-4 3-4-3v-4zM19 19l4-1 5 1 2 7h-8z'],wo:['M3 5h26v17H15l-7 7v-7H3z','M8 10h16v2.500H8zM8 15h11v2.500H8z'],
  br:['M16 9c6 0 10 4 10 10l-4 9h-6zM22 9l6-7 1 9-4 3z','M16 9c-6 0-10 4-10 10l4 9h6zM10 9 4 2 3 11l4 3zM11 17l4 3-4 1zM21 17l-4 3 4 1z'],ev:['M16 2l4 9 9 1-7 6 2 10-8-5z','M16 2l-4 9-9 1 7 6-2 10 8-5z'],lad:['M16 3l5 8-5 18-5-18z','M3 13l8 2 5 14zM29 13l-8 2-5 14z'],
  p2:['M3 9h12v14H3zM7 14h4v4H7z','M17 9h12v14H17zM21 14h4v4h-4z'],np:['M4 6h24v5H4zM4 13h10v14H4z','M16 13h12v14H16zM9 2h3v6H9zM20 2h3v6h-3z'],iv:['M3 13h12v15H3zM3 7h12v5H3z','M17 13h12v15H17zM17 7h12v5H17zM16 7c-6 0-8-5-4-5 3 0 4 5 4 5zM16 7c6 0 8-5 4-5-3 0-4 5-4 5z']},
 ic(k){const p=this.I[k]||this.I.ev;return`<svg class="fi" viewBox="0 0 32 32" aria-hidden="true"><path class="s" d="${p[1]}"/><path d="${p[0]}"/></svg>`},
 old(k){return $(`#hub .mn [data-go=${k}],#hub .mn [data-k=${k}]`)},
 N:{west:'ทางสู่ตะวันตก',tower:'หอคอยสวรรค์',hero:'ตัวละคร',city:'อาณาจักร',ach:'ความสำเร็จ',rank:'อันดับ',gc:'กาชา',quest:'ภารกิจ',ps:'บัตรผ่านซีซัน',fr:'เพื่อน',wo:'โลก',br:'ศึกบอสยักษ์',ev:'สนามพิเศษ',lad:'แรงก์',p2:'2 คน เครื่องเดียว',np:'เส้นทาง 7 วัน',iv:'ชวนเพื่อน',duel:'ดวล'},
 st(k){const e=this.old(k);if(!e)return{h:1};const s=e.querySelector('span:not([class])')||e.querySelector('span');return{h:e.hidden,d:e.classList.contains('dot')||!!e.querySelector('.bad'),t:s?s.textContent:''}},
 // ---- the big button: a long cut stone in a gilded frame, a lotus opening behind it
 bar(){const g=(d,c)=>`<path d="${d}" fill="${c}"/>`;return`<svg class="stn" viewBox="0 0 300 92" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="lbr" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fff6d0"/><stop offset=".45" stop-color="#e8a83a"/><stop offset="1" stop-color="#7a3a0c"/></linearGradient></defs>${g('M0 46 30 4H270L300 46 270 88H30Z','#1a060c')}${g('M4 46 32 7H268L296 46 268 85H32Z','url(#lbr)')}${g('M13 46 37 13H263L287 46 263 79H37Z','#4a0610')}${g('M15 46 38 15 62 26 56 46Z','#ff8a4a')}${g('M15 46 56 46 62 66 38 77Z','#b0101c')}${g('M38 15H262L238 26H62Z','#ff5a34')}${g('M62 26H238L244 46H56Z','#ee2c26')}${g('M56 46H244L238 66H62Z','#cf1620')}${g('M62 66H238L262 77H38Z','#7c0815')}${g('M285 46 262 15 238 26 244 46Z','#f0402a')}${g('M285 46 244 46 238 66 262 77Z','#900a18')}</svg>`},
 dia(c){return HX.gem('dia',c,HX.G,{k:.80})},
 E:'<path d="M5 9h22M5 16h22M5 23h22"/>',
 init(){HX.SH.dia=()=>[0,1,2,3].map(i=>[i*Math.PI/2,49]);const e=this.e=document.createElement('div');e.id='lob';const nv=(k,n)=>`<button data-lb="${k}"><span class="nm_"></span>${this.ic(k)}<b>${n}</b></button>`;
  e.innerHTML=`<div class="sh" aria-hidden="true"></div>
<button class="me" data-lb="acc"><i class="fr_"><img id="lbP" alt=""></i><span><b id="lbN"></b><small id="lbS"></small></span></button>
<div class="tpr"><button class="gd" data-lb="gold" id="lbG" aria-label="ทองและตู้เซฟ"></button><button class="ic mb_" data-lb="mb" aria-label="กล่องจดหมาย"></button><button class="ic" data-lb="mn" aria-label="เมนู"><svg viewBox="0 0 32 32">${this.E}</svg></button></div>
<div class="ft"><div class="nv">${nv('hero','ตัวละคร')}${nv('gc','กาชา')}${nv('sh','ร้านค้า')}${nv('gift','รางวัล')}${nv('soc','เพื่อน')}</div>
<div class="go_"><button class="tk" data-lb="nx"><span id="lbT"></span><i id="lbU"></i></button><div class="g2"><button class="oth" data-lb="all">${this.ic('all')}<b>โหมดอื่น</b></button><button class="big" data-lb="duel">${this.bar()}<b>เข้าสู้</b><i class="sw_"></i></button></div></div></div>`;
  $('#hub').appendChild(e);e.querySelector('.fr_').style.setProperty('--fr',HX.ring('oct',HX.G,'#ff3a3a'));
  new MutationObserver(()=>this.cash()).observe($('#hG'),{childList:true,characterData:true,subtree:true});this.hand()},
 cash(){$('#lbG').textContent=$('#hG').textContent},
 mark(q,k){const s=this.st(k);q.hidden=!!s.h;q.classList.toggle('dot',!!s.d);return s},
 fit(){const c=this.e.classList,l=!port;c.toggle('l',l&&H>=560&&W>=900);c.toggle('n',l&&W<760);c.toggle('q',!l&&H<620);c.toggle('en',!!LANG.on);const d=$('#du');if(d){d.classList.toggle('n',l&&W<800);d.classList.toggle('s',l&&H<380)}},
 draw(){if(!this.e)return;this.fit();const d=PRO.d,c=PRO.has(cfg.me)?cfg.me:'lian';this.cash();$('#lbP').src=porOf(c,PRO.skinOf(c));$('#lbN').textContent=ACC.name||'ผู้มาเยือน';$('#lbS').textContent=ACC.cur?rkN(LD.d.rp):'เข้าสู่ระบบ';
  for(const k of['hero','gc','sh'])this.mark($(`#lob .nv [data-lb=${k}]`),k);$('#lob .nv [data-lb=gift]').classList.toggle('dot',this.gifts().some(r=>r[4]));this.fr();
  $('#lob .oth').classList.toggle('dot',['west','tower','city','lad','ev','br'].some(k=>{const s=this.st(k);return!s.h&&s.d}));
  const n=HM.nx,t=$('#lob .tk');t.hidden=!n;if(n){$('#lbT').textContent=n.t;$('#lbU').textContent=n.c?'รับ':'ไป';t.classList.toggle('gt',!!n.c)}},
 // friends who are playing right now, as a number on their door
 fr(){const L=FR.L(),n=Object.keys(L).filter(f=>L[f].st=='ok'&&FR.on(f)).length,b=$('#lob .nv [data-lb=soc]');if(!b)return;const u=b.querySelector('.nm_');u.textContent=n||'';b.classList.toggle('dot',!n&&this.st('fr').d)},
 // ---- the sheets: one plain row for each thing, a dot only where something waits to be taken
 rows(L){return`<div class="gl">${L.map(([k,i,n,t,d])=>`<button ${k[0]=='@'?`data-cb="${k.slice(1)}"`:`data-lb="${k}"`} class="${d?'dot':''}">${i}<span><b>${n}</b>${t?`<small>${t}</small>`:''}</span></button>`).join('')}</div>`},
 row(k,d){const s=this.st(k);return s.h?null:[k,this.ic(k),this.N[k],s.t,d===undefined?s.d:d]},
 gifts(){const L=[],f=FE.now();if(typeof CB!='undefined'&&CB.live()){const n=CB.n();L.push(['@o',this.ic('iv'),'กลับมาแล้ว',n?`รับได้ ${n} อย่าง`:'ภารกิจต้อนรับกลับ',n])}if(f){const n=FE.gifts().length;L.push(['fe',FE.ic(f.f,30),f.f.n,n?'มีของขวัญรออยู่':`เหลือ ${FE.left()} วัน`,n])}
  const p=window.NP_&&!this.st('np').h?NP_.next():0;return L.concat([this.row('quest'),this.row('ps',SPS.ready()>0),this.row('np',!!(p&&p.c)),this.row('ach')].filter(Boolean))},
 gift(){sheet('gl','รางวัล',this.rows(this.gifts()))},
 soc(){sheet('gl','เพื่อน',this.rows([this.row('fr'),(w=>w&&(w[2]='กิลด์และแชต',w))(this.row('wo')),this.row('rank',0),this.row('iv',0)].filter(Boolean)))},
 menu(){const g=(p)=>`<svg class="ln" viewBox="0 0 32 32" aria-hidden="true">${p}</svg>`;sheet('gl','เมนู',`<div class="gl">${[['m1',g('<path d="M5 12v8h5l7 6V6l-7 6z"/>'+(SND.on?'<path d="M22 11c3 3 3 7 0 10M26 7c5 5 5 13 0 18"/>':'<path d="M22 12l7 8M29 12l-7 8"/>')),SND.on?'ปิดเสียง':'เปิดเสียง'],['m2',g('<path d="M5 9h12M23 9h4M5 23h4M15 23h12"/><circle cx="20" cy="9" r="3"/><circle cx="12" cy="23" r="3"/>'),'ตั้งค่า'],['m3',g('<path d="M10 12a6 6 0 1 1 9 5c-2 1-3 2-3 4M16 27v.1"/>'),'วิธีเล่น'],...(innerHeight>innerWidth*1.02?[['m4',g('<rect x="4" y="12" width="24" height="15" rx="2"/><path d="M9 7a10 10 0 0 1 13 0M22 3v4h-4"/>'),rotW?'หมุนกลับแนวตั้ง':'หมุนเป็นแนวนอน']]:[])].map(([k,i,n])=>`<button data-lb="${k}">${i}<span><b>${n}</b></span></button>`).join('')}</div>`)},
 // ---- every mode on one sheet
 modes(){const c=[['#ff9a5a','#c8202a','#4a0614'],['#ffd88a','#c07a18','#4a2406'],['#c8a0ff','#6a3ab8','#220a4a'],['#8ab0ff','#3a4ac0','#141450']],sm=(k,n)=>`<button data-lb="${k}">${this.ic(k)}<b>${n||this.N[k]}</b></button>`;
  const B=[['duel','ดวล','บอทหรือเพื่อน'],['lad'],['west','เนื้อเรื่อง','ผจญภัย 12 ด่าน'],['tower','หอคอย',`ชั้น ${PRO.d.fl|0} จาก 200`]].map(([k,n,t],i)=>{const s=k=='duel'?{}:this.st(k);return s.h?'':`<button data-lb="${k}" class="${s.d?'dot':''}"><i style="background-image:${this.dia(c[i]).replace(/"/g,"'")}">${this.ic(k)}</i><span><b>${n||this.N[k]}</b><small>${t||s.t}</small></span></button>`}).join('');
  const S=['br','ev','city','p2'].filter(k=>!this.st(k).h).map(k=>sm(k)).join('')+(this.I.mk?sm('mk')+sm('mg'):'');
  sheet('md','เลือกโหมด',`<div class="mdb">${B}</div><div class="mdr">${S}</div>${$('#hAll').hidden?'':'<button class="lkb" data-cx="all">แสดงทุกเมนู</button>'}`)},
 press(k){if(k=='acc')$('#hU').click();else if(k=='gold')this.purse();else if(k=='all')this.modes();else if(k=='gift')this.gift();else if(k=='soc')this.soc();else if(k=='mn')this.menu();else if(k=='nx')(HM.nx||NEXT.pick()).f();else if(k=='fe'){closeSheet();FE.home()}else if(k=='m1'){$('.tr .mute').click();this.menu()}else if(k=='m2'){closeSheet();GFX.sheet()}else if(k=='m3'){closeSheet();help()}else if(k=='m4'){closeSheet();$('.tr .rot').click()}else{closeSheet();const e=this.old(k);if(e){e.click();return}}},
 // everything he owns in one place; the page itself only shows gold
 purse(){SAFE.sheet();const d=PRO.d;$('#shB').insertAdjacentHTML('afterbegin',`<p class="own_"><span class="jd">${nf(d.jade||0)}</span> หยก<span class="sk_">${nf(d.silk||0)}</span> ไหม</p>`)},
 // ---- the hero answers to a touch: drag turns him, a tap makes him show off
 hand(){const h=$('#hub');let id=null,x0,y0,lx,mv;const xy=v=>rot?[v.clientY,innerWidth-v.clientX]:[v.clientX,v.clientY];h.addEventListener('pointerdown',v=>{if(v.target.closest('button'))return;id=v.pointerId;[x0,y0]=xy(v);lx=x0;mv=0;this.yv=0});
  addEventListener('pointermove',v=>{if(v.pointerId!==id)return;const[x]=xy(v),d=x-lx;lx=x;mv+=Math.abs(d);this.yaw-=d*.009;this.yv=-d*.4});const up=v=>{if(v.pointerId!==id)return;id=null;if(mv<9)this.pose()};addEventListener('pointerup',up);addEventListener('pointercancel',()=>id=null);
  Object.defineProperty(this,'held',{get:()=>id!==null})},
 pose(){const f=G.f&&G.f[0];if(!f||G.state!='title'||this.pt>0)return;SND.init();this.pt=2.6;G.over=f;SND.voice(f.i.v+(R()<.5?'win':'intro'),'x');SND.p('sw2');fx.ring(f.x,.06,0,2.4,f.i.c1,.5,true);fx.sparks(f.x,.4,14,f.i.c1,f.i.c2,6)},
 on(){return G.state=='title'&&$('#app').dataset.s=='hub'&&!CUT.on&&!MV.on&&!CITY.on&&G.f&&G.f[0]},
 cam(dt){if(this.pt>0&&(this.pt-=dt)<=0&&G.over===G.f[0])G.over=null;if(!this.held){this.yaw+=this.yv*dt;this.yv*=Math.exp(-dt*3);if(Math.abs(this.yv)<.05)this.yaw*=Math.exp(-dt*.5)}
  const p=port,g=G.f[0].god||G.f[0].form||G.f[0].id=='lubu'?1.16:1,q=this.yaw+.10+Math.sin(rt*.21)*.16,d=(p?5.7:4.35)*g,s=this.c?1-Math.exp(-dt*6):1;this.c=1;_t1.set(Math.sin(q)*d,p?1.35:1.12+.05*Math.sin(rt*.3),Math.cos(q)*d);_t2.set(0,(p?1.12:1.06)*g,0);cp.lerp(_t1,s);cl.lerp(_t2,s);G.sh=0;cam.position.copy(cp);cam.up.set(0,1,0);cam.lookAt(cl);const so=$('#sheet').hidden?0:1,sx=p?0:W*.29*so,sy=H*(p?.075+.19*so:.04);this.sx=s==1?sx:lerp(this.sx||0,sx,s);this.sy=s==1?sy:lerp(this.sy||0,sy,s);cam.setViewOffset(W,H,this.sx,this.sy,W,H);
  // sparks of his own colour drift through the picture
  if(!(GFX.lo>2)&&!RM&&R()<dt*7){const f=G.f[0];fx.em(fx.spark,{x:R(-3.4,3.4),y:R(.1,.5),z:R(-1.6,1),vx:R(-.2,.4),vy:R(.4,1.1),d:R(1.6,3),s:R(.03,.08),c:lin(R()<.6?f.i.c1:f.i.c2),al:.9})}}
};
LOB.init();{const z=size;size=function(){z.apply(this,arguments);LOB.fit()}}
{const h=hub;hub=function(){LOB.yaw=LOB.yv=0;h();LOB.draw()};const d=HM.draw;HM.draw=function(){d.call(this);LOB.draw()};const f=FR.draw;FR.draw=function(){f.apply(this,arguments);if($('#app').dataset.s=='hub')LOB.fr()};
 const c=camera;camera=function(dt){if(LOB.on()){if(HV.on)HV.tick(dt);LOB.cam(dt);return}if(LOB.c){LOB.c=0;LOB.pt=0;if(G.over===G.f?.[0]&&G.state=='title')G.over=null;cam.clearViewOffset()}c(dt)};
 $('#app').addEventListener('click',e=>{const b=e.target.closest('[data-lb]');if(!b||b.disabled)return;SND.init();const k=b.dataset.lb;if(/^(acc|gold|all|fe|nx|gift|soc|mn|m\d)$/.test(k))SND.p(k=='nx'?'ok':'ui');LOB.press(k)})}
