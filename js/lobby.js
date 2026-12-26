// The lobby: the hero has the whole stage, everything else sits round the edge. The old menu buttons stay in the page unseen:
// every new button presses its old one, so each mode keeps its own badge, its own line of news and its own lock.
const LOB={yaw:0,yv:0,
 // two-tone icons cut like the models: a = lit faces, b = faces in shade
 I:{duel:['M4 3 20 15 17 18 4 6zM28 3 19 10 22 13 28 6zM8 21l4 4-6 5-3-3z','M20 15 25 20 22 24 17 18zM13 16l3 3-6 6-3-3zM24 21l4 5-3 3-5-4z'],
  west:['M2 27 12 8l5 9-4 10z','M12 8l5 9-4 10h8l-1-6zM20 14l10 13h-9l-3-9z'],tower:['M16 1 24 7H8zM10 9h12v3H10zM7 13h18l-2 3H9zM10 18h12v3H10zM5 22h22l-2 3H7zM9 27h14v3H9z','M16 1 24 7h-8zM16 9h6v3h-6zM16 13h9l-2 3h-7zM16 18h6v3h-6zM16 22h11l-2 3h-9zM16 27h7v3h-7z'],
  all:['M4 4h10v10H4zM18 18h10v10H18z','M18 4h10v10H18zM4 18h10v10H4z'],hero:['M16 2 24 7v7l-3 5h-10l-3-5V7zM4 30l4-9 8 3v6z','M16 2l8 5v7l-3 5h-5zM16 24l8-3 4 9H16z'],
  pt:['M16 15c5 0 9 5 9 9 0 5-5 4-9 4z M20 4l3 1 1 5-3 3-3-3zM27 11l3 2-1 5-3 1-2-3z','M16 15c-5 0-9 5-9 9 0 5 5 4 9 4zM12 4 9 5 8 10l3 3 3-3zM5 11l-3 2 1 5 3 1 2-3z'],
  city:['M2 12 16 4v5L5 14zM5 15h11v13H5z','M16 4l14 8-3 2-11-5zM16 15h11v13h-7v-7h-4z'],ach:['M8 3h8v18l-5-4-3-6zM11 26h5v4h-7z','M16 3h8v8l-3 6-5 4zM16 26h5l2 4h-7zM25 5h5l-2 7-4 1zM7 5H2l2 7 4 1z'],
  rank:['M12 6h8v23h-8z','M3 14h8v15H3zM21 18h8v11h-8z'],gc:['M3 14h26v14H3z','M6 5h20l3 8H3zM13 12h6v7h-6z'],quest:['M7 3h15l4 5v21H7z','M22 3v5h4zM11 12h11v2.500H11zM11 17h11v2.500H11zM11 22h7v2.500h-7z'],
  ps:['M16 2 29 10v12L16 30 3 22V10z','M16 7l3 6 6 1-4.500 4 1 6-5.500-3-5.500 3 1-6L7 14l6-1z'],fr:['M11 4l5 3v5l-5 4-5-4V7zM2 27l3-8 6-1 6 1 3 8z','M22 8l4 2v4l-4 3-4-3v-4zM19 19l4-1 5 1 2 7h-8z'],wo:['M3 5h26v17H15l-7 7v-7H3z','M8 10h16v2.500H8zM8 15h11v2.500H8z'],
  br:['M16 9c6 0 10 4 10 10l-4 9h-6zM22 9l6-7 1 9-4 3z','M16 9c-6 0-10 4-10 10l4 9h6zM10 9 4 2 3 11l4 3zM11 17l4 3-4 1zM21 17l-4 3 4 1z'],ev:['M16 2l4 9 9 1-7 6 2 10-8-5z','M16 2l-4 9-9 1 7 6-2 10 8-5z'],lad:['M16 3l5 8-5 18-5-18z','M3 13l8 2 5 14zM29 13l-8 2-5 14z'],
  p2:['M3 9h12v14H3zM7 14h4v4H7z','M17 9h12v14H17zM21 14h4v4h-4z'],np:['M4 6h24v5H4zM4 13h10v14H4z','M16 13h12v14H16zM9 2h3v6H9zM20 2h3v6h-3z'],iv:['M3 13h12v15H3zM3 7h12v5H3z','M17 13h12v15H17zM17 7h12v5H17zM16 7c-6 0-8-5-4-5 3 0 4 5 4 5zM16 7c6 0 8-5 4-5-3 0-4 5-4 5z']},
 ic(k){const p=this.I[k]||this.I.ev;return`<svg class="fi" viewBox="0 0 32 32" aria-hidden="true"><path class="s" d="${p[1]}"/><path d="${p[0]}"/></svg>`},
 old(k){return $(`#hub .mn [data-go=${k}],#hub .mn [data-k=${k}]`)},
 N:{west:'ทางสู่ตะวันตก',tower:'หอคอยสวรรค์',hero:'ตัวละคร',pt:'สัตว์คู่ใจ',city:'อาณาจักร',ach:'ความสำเร็จ',rank:'อันดับ',gc:'กาชา',quest:'ภารกิจ',ps:'บัตรผ่านซีซัน',fr:'เพื่อน',wo:'โลก',br:'ศึกบอสยักษ์',ev:'สนามพิเศษ',lad:'แรงก์',p2:'2 คน เครื่องเดียว',np:'เส้นทาง 7 วัน',iv:'ชวนเพื่อน',duel:'ดวล'},
 st(k){const e=this.old(k);if(!e)return{h:1};const s=e.querySelector('span:not([class])')||e.querySelector('span');return{h:e.hidden,d:e.classList.contains('dot')||e.classList.contains('nw')||!!e.querySelector('.bad'),t:s?s.textContent:''}},
 // ---- the big button: a long cut stone in a gilded frame, a lotus opening behind it
 bar(){const g=(d,c)=>`<path d="${d}" fill="${c}"/>`;return`<svg class="stn" viewBox="0 0 300 92" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="lbr" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fff6d0"/><stop offset=".45" stop-color="#e8a83a"/><stop offset="1" stop-color="#7a3a0c"/></linearGradient></defs>${g('M0 46 30 4H270L300 46 270 88H30Z','#1a060c')}${g('M4 46 32 7H268L296 46 268 85H32Z','url(#lbr)')}${g('M13 46 37 13H263L287 46 263 79H37Z','#4a0610')}${g('M15 46 38 15 62 26 56 46Z','#ff8a4a')}${g('M15 46 56 46 62 66 38 77Z','#b0101c')}${g('M38 15H262L238 26H62Z','#ff5a34')}${g('M62 26H238L244 46H56Z','#ee2c26')}${g('M56 46H244L238 66H62Z','#cf1620')}${g('M62 66H238L262 77H38Z','#7c0815')}${g('M285 46 262 15 238 26 244 46Z','#f0402a')}${g('M285 46 244 46 238 66 262 77Z','#900a18')}</svg>`},
 dia(c){return HX.gem('dia',c,HX.G,{k:.80})},
 // the same red thread that ties the eleven weapons on the cover
 thread:'<svg class="thr" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path class="u" d="M0 3Q13 9 26 4T52 4T78 4T100 3"/><path d="M0 3Q13 9 26 4T52 4T78 4T100 3"/></svg>',
 init(){HX.SH.dia=()=>[0,1,2,3].map(i=>[i*Math.PI/2,49]);const e=this.e=document.createElement('div');e.id='lob';const dm=(k,n)=>`<button class="dm" data-lb="${k}"><i></i>${this.ic(k)}<b>${n}</b></button>`,nv=k=>`<button data-lb="${k}">${this.ic(k)}<b>${this.N[k]}</b></button>`,ti=k=>`<button class="ic" data-lb="${k}" aria-label="${this.N[k]}">${this.ic(k)}</button>`;
  e.innerHTML=`<div class="sh" aria-hidden="true"></div>
<button class="me" data-lb="acc"><i class="fr_"><img id="lbP" alt=""></i><span><b id="lbN"></b><small id="lbS"></small></span></button>
<div class="cu_"><button class="gd" data-lb="gold" id="lbG" aria-label="ทองและตู้เซฟ"></button><span class="jd" id="lbJ"></span><span class="sk_" id="lbK"></span></div>
<div class="tpi">${ti('quest')}${ti('ach')}${ti('rank')}</div>
<div class="rl"><button class="rh" data-lb="fr">${this.ic('fr')}<b>เพื่อน</b></button><div id="lbF"></div></div>
<div class="orb" id="lbO"></div>
<div class="rc_"><button class="ban" id="lbB" data-lb="ban"></button><button class="ps_" data-lb="ps"><i id="lbQ"></i><b>บัตรผ่านซีซัน</b></button><div class="tw_"><button data-lb="gc">${this.ic('gc')}<b>กาชา</b></button><button data-lb="wo">${this.ic('wo')}<b>กิลด์</b></button></div></div>
<button class="tk" data-lb="nx"><span id="lbT"></span><i id="lbU"></i></button>
<div class="ft"><div class="nv">${this.thread}${['hero','pt','city'].map(nv).join('')}</div><div class="dms">${dm('west','เนื้อเรื่อง')}${dm('tower','หอคอย')}${dm('all','โหมดอื่น')}</div>
<div class="go_"><button class="rk_" data-lb="lad"><i id="lbE"></i><span><b id="lbR"></b><small id="lbW"></small></span></button><button class="big" data-lb="duel">${this.bar()}<b>เข้าสู้</b><small>ดวลบอทหรือออนไลน์</small><i class="sw_"></i></button></div></div>`;
  $('#hub').appendChild(e);e.querySelector('.fr_').style.setProperty('--fr',HX.ring('oct',HX.G,'#ff3a3a'));const c=[['#ff9a5a','#c8202a','#4a0614'],['#8ab0ff','#3a4ac0','#141450'],['#c8a0ff','#6a3ab8','#220a4a']];$$('#lob .dm>i').forEach((i,k)=>i.style.backgroundImage=this.dia(c[k]));
  new MutationObserver(()=>this.cash()).observe($('#hG'),{childList:true,characterData:true,subtree:true});this.hand()},
 cash(){const d=PRO.d;$('#lbG').textContent=$('#hG').textContent;$('#lbJ').textContent=nf(d.jade||0);$('#lbK').textContent=nf(d.silk||0)},
 mark(q,k){const s=this.st(k);q.hidden=!!s.h;q.classList.toggle('dot',!!s.d);return s},
 fit(){const c=this.e.classList,l=!port;c.toggle('s',l&&H<380);c.toggle('xs',l&&H<352);c.toggle('l',l&&H>=560&&W>=900);c.toggle('n',l&&W<760);c.toggle('m',l&&W<920);c.toggle('q',!l&&H<720);c.toggle('en',!!LANG.on);const d=$('#du');if(d){d.classList.toggle('n',l&&W<800);d.classList.toggle('s',l&&H<380)}},
 draw(){if(!this.e)return;this.fit();const d=PRO.d,c=PRO.has(cfg.me)?cfg.me:'lian';this.cash();$('#lbP').src=porOf(c,PRO.skinOf(c));$('#lbN').textContent=ACC.name||'ผู้มาเยือน';$('#lbS').textContent=ACC.cur?INFO[c].s||INFO[c].n:'เข้าสู่ระบบ';
  for(const q of $$('#lob [data-lb]')){const k=q.dataset.lb;if(this.I[k]&&k!='all'&&k!='duel')this.mark(q,k)}
  // everything that has no place of its own on this page
  const oth=['p2','lad','ev','br','iv','np'];$('#lob [data-lb=all]').classList.toggle('dot',oth.some(k=>{const s=this.st(k);return!s.h&&s.d&&!(k=='np'||k=='iv')}));
  $('#lob .tw_').hidden=!$$('#lob .tw_ button').some(b=>!b.hidden);
  $('#lbE').innerHTML=emb(LD.d.rp,0);$('#lbR').textContent=rkN(LD.d.rp);$('#lbW').textContent=LD.d.w+LD.d.l?`ชนะ ${LD.d.w} แพ้ ${LD.d.l}`:'ยังไม่ได้ลงแรงก์';
  {const L=SPS.lvl(SPS.d.p),k=L>49?1:SPS.d.p%PSN/PSN;$('#lbQ').innerHTML=`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16"/><circle class="v" cx="20" cy="20" r="16" pathLength="100" stroke-dasharray="${(k*100).toFixed(0)} 100"/></svg><u>${L}</u>`}
  this.ban();this.side();this.fr();const n=HM.nx;if(n){$('#lbT').innerHTML=`<b>${n.t}</b> <small>${n.s}</small>`;$('#lbU').textContent=n.c?'รับ':'ไป';$('#lob .tk').classList.toggle('gt',!!n.c)}},
 // the card on top: the festival when there is one, otherwise the season
 ban(){const b=$('#lbB'),n=FE.now();if(n){const f=n.f,w=FE.gifts().length;b.style.cssText=`--a:${f.c[0]};--b:${f.c[1]};--c:${f.c[2]}`;b.innerHTML=`${FE.ic(f,64)}<span><b>${f.n}</b><small>${w?'มีของขวัญรออยู่':`เหลือ ${FE.left()} วัน`}</small></span>`;b.classList.toggle('dot',!!w);this.bk='fe'}
  else{const S=LD.sea(LD.d.s);b.style.cssText=`--a:${S.c1||'#5a1a4a'};--b:#2a0a24;--c:#ffd27a`;b.innerHTML=`<svg class="fi" viewBox="0 0 32 32" aria-hidden="true"><path class="s" d="${this.I.lad[1]}"/><path d="${this.I.lad[0]}"/></svg><span><b>ฤดู${S.n}</b><small>เหลือ ${Math.max(1,Math.ceil((LD.end_()-now())/864e5))} วัน</small></span>`;b.classList.remove('dot');this.bk='lad'}},
 // round tokens: only things that are worth a look today
 side(){const L=[];{const s=this.st('np');if(!s.h)L.push(['np','7 วัน',this.ic('np'),s.d])}{const n=3-WBO.d.n,s=this.st('wo');if(!s.h&&n>0)L.push(['boss','บอสโลก',this.ic('br'),0,n])}{const s=this.st('iv');if(!s.h)L.push(['iv','ชวนเพื่อน',this.ic('iv'),s.d])}$('#lbO').innerHTML=L.map(([k,n,i,d,x])=>`<button data-lb="${k}" class="${d?'dot':''}"><i>${i}${x?`<u>${x}</u>`:''}</i><b>${n}</b></button>`).join('')},
 fr(){const L=FR.L(),K=Object.keys(L).filter(f=>L[f].st=='ok').sort((a,b)=>FR.on(b)-FR.on(a)).slice(0,4);const h=K.map(f=>{const r=L[f],on=FR.on(f),c=NET.pick(r.ch);return`<button data-lb="p${f}" class="fp${on?' on':''}" aria-label="${r.n}"><img src="${porOf(c,SKINS[c][NET.sk(r.s,c)]||SKINS[c][0])}" alt=""><b>${r.n}</b></button>`}).join('')+(K.length<3?'<button data-lb="fr" class="fp add" aria-label="เพิ่มเพื่อน"><i>+</i></button>':'');if(h!==this.fh){this.fh=h;$('#lbF').innerHTML=h}},
 // ---- every mode on one sheet
 modes(){const K=['duel','lad','west','tower','br','ev','city','p2','wo','rank'],row=k=>{const s=k=='duel'?{t:'สู้บอท หรือชวนเพื่อนออนไลน์'}:this.st(k);return s.h?'':`<button data-lb="${k}" class="${s.d?'dot':''}">${this.ic(k)}<span><b>${this.N[k]}</b><small>${s.t}</small></span></button>`},more=!$('#hAll').hidden;sheet('md','โหมดทั้งหมด',`<div class="mds">${K.map(row).join('')}</div>${more?'<button class="cta alt" data-cx="all">แสดงทุกเมนู</button><p class="note">เมนูที่เหลือจะเปิดเองเมื่อเล่นไปเรื่อยๆ หรือกดเปิดทั้งหมดตอนนี้ก็ได้</p>':''}`)},
 press(k){if(k=='acc')$('#hU').click();else if(k=='gold')SAFE.sheet();else if(k=='all')this.modes();else if(k=='nx')(HM.nx||NEXT.pick()).f();else if(k=='ban'){if(this.bk=='fe')FE.home();else ladScr()}else if(k=='boss')WO.open('boss');else{closeSheet();const e=this.old(k);if(e){e.click();return}}},
 // ---- the hero answers to a touch: drag turns him, a tap makes him show off
 hand(){const h=$('#hub');let id=null,x0,y0,lx,mv;const xy=v=>rot?[v.clientY,innerWidth-v.clientX]:[v.clientX,v.clientY];h.addEventListener('pointerdown',v=>{if(v.target.closest('button'))return;id=v.pointerId;[x0,y0]=xy(v);lx=x0;mv=0;this.yv=0});
  addEventListener('pointermove',v=>{if(v.pointerId!==id)return;const[x]=xy(v),d=x-lx;lx=x;mv+=Math.abs(d);this.yaw-=d*.009;this.yv=-d*.4});const up=v=>{if(v.pointerId!==id)return;id=null;if(mv<9)this.pose()};addEventListener('pointerup',up);addEventListener('pointercancel',()=>id=null);
  Object.defineProperty(this,'held',{get:()=>id!==null})},
 pose(){const f=G.f&&G.f[0];if(!f||G.state!='title'||this.pt>0)return;SND.init();this.pt=2.6;G.over=f;SND.voice(f.i.v+(R()<.5?'win':'intro'),'x');SND.p('sw2');fx.ring(f.x,.06,0,2.4,f.i.c1,.5,true);fx.sparks(f.x,.4,14,f.i.c1,f.i.c2,6)},
 on(){return G.state=='title'&&$('#app').dataset.s=='hub'&&!CUT.on&&!MV.on&&!CITY.on&&G.f&&G.f[0]},
 cam(dt){if(this.pt>0&&(this.pt-=dt)<=0&&G.over===G.f[0])G.over=null;if(!this.held){this.yaw+=this.yv*dt;this.yv*=Math.exp(-dt*3);if(Math.abs(this.yv)<.05)this.yaw*=Math.exp(-dt*.5)}
  const p=port,g=G.f[0].god||G.f[0].form||G.f[0].id=='lubu'?1.16:1,q=this.yaw+.10+Math.sin(rt*.21)*.16,d=(p?5.7:4.35)*g,s=this.c?1-Math.exp(-dt*6):1;this.c=1;_t1.set(Math.sin(q)*d,p?1.35:1.12+.05*Math.sin(rt*.3),Math.cos(q)*d);_t2.set(0,(p?1.12:1.06)*g,0);cp.lerp(_t1,s);cl.lerp(_t2,s);G.sh=0;cam.position.copy(cp);cam.up.set(0,1,0);cam.lookAt(cl);cam.setViewOffset(W,H,p?0:W*.045,p?H*.055:0,W,H);
  // sparks of his own colour drift through the picture
  if(!(GFX.lo>2)&&!RM&&R()<dt*7){const f=G.f[0];fx.em(fx.spark,{x:R(-3.4,3.4),y:R(.1,.5),z:R(-1.6,1),vx:R(-.2,.4),vy:R(.4,1.1),d:R(1.6,3),s:R(.03,.08),c:lin(R()<.6?f.i.c1:f.i.c2),al:.9})}}
};
LOB.init();{const z=size;size=function(){z.apply(this,arguments);LOB.fit()}}
{const h=hub;hub=function(){LOB.yaw=LOB.yv=0;h();LOB.draw()};const d=HM.draw;HM.draw=function(){d.call(this);LOB.draw()};const f=FR.draw;FR.draw=function(){f.apply(this,arguments);if($('#app').dataset.s=='hub')LOB.fr()};
 const c=camera;camera=function(dt){if(LOB.on()){LOB.cam(dt);return}if(LOB.c){LOB.c=0;LOB.pt=0;if(G.over===G.f?.[0]&&G.state=='title')G.over=null;cam.clearViewOffset()}c(dt)};
 $('#app').addEventListener('click',e=>{const b=e.target.closest('[data-lb]');if(!b||b.disabled)return;SND.init();const k=b.dataset.lb;if(/acc|gold|all|ban|boss|nx/.test(k))SND.p(k=='nx'?'ok':'ui');LOB.press(k)})}
