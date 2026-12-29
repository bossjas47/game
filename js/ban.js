// Before a ranked fight each side strikes one hero off the other's list. Nobody sees who the other one holds until both have chosen.
const BAN={st:'',T:14,T2:10,my:'',op:'',pk:'',
 L(){return ORDER.filter(c=>INFO[c]&&CH[c]&&!SOLO_[c])},own(){return[...this.L(),...Object.keys(SOLO_)].filter(c=>PRO.has(c)&&c!=this.op)},
 // a pair from the queue: both phones run the same small dance, the host starts the fight when both are done
 net(){this.g=null;this.open(0);this.rd=this.ord=0},
 bot(f,g){this.f=f;this.g=g||null;const A=this.L(),o=PRO.has(cfg.me)&&!SOLO_[cfg.me]?cfg.me:'';this.nx=R()<.35&&o?o:A[Math.floor(R(A.length))];this.open(1);if(g){clearTimeout(this.gt);const f=this.f;this.gt=setTimeout(()=>{if(this.st!='b'||this.f!==f||this.ok_)return;this.op=R()<.1?'':this.nx;this.ok_=1;this.both()},2600+R(7200))}},
 open(b){this.b=b;this.my=this.op='';this.sel='';this.mk=this.ok_=0;this.st='b';this.t0=performance.now();this.ui();clearInterval(this.iv);this.iv=setInterval(()=>this.tick(),120)},
 end(){clearInterval(this.iv);clearTimeout(this.sf);this.st='';if(this.e)this.e.hidden=true},
 gone(){return!this.b&&(!NET.on||!NET.peer||G.state!='title')},
 pick(c){if(this.mk)return;this.my=c||'';this.mk=1;SND.p(c?'hvy':'ui');if(!this.b)NET.send({k:'bn',c:this.my});else if(!this.g){this.op=this.nx;this.ok_=1}this.ui();this.both()},
 msg(d){if(!d)return;if(d.k=='bk'){this.ord=1;this.fire();return}if(this.ok_)return;this.op=this.L().includes(d.c)?d.c:'';this.ok_=1;this.both()},
 // both struck: now the names come out, and whoever lost his hero takes another
 both(){if(this.st!='b'||!this.mk||!this.ok_)return;this.st='s';this.t0=performance.now();const c=this.b?cfg.me:NET.me.c;this.pk=c;this.nd=0;if(c==this.op){this.nd=1;this.pk=this.own()[0]||'lian'}this.ui();SND.p('gong')},
 take(c){if(this.st!='s'||!this.own().includes(c))return;this.pk=c;SND.p('ui');this.ui()},
 done(){if(this.st!='s')return;const c=this.pk;if(this.b){const f=this.f,m=cfg.me;this.end();cfg.me=c;sel();this.foe='';const A=this.L().filter(x=>x!=this.my&&x!='hua'&&x!='lubu'&&x!='zhao'&&x!=c);this.foe=this.g&&[this.g.c,this.g.c2].find(x=>A.includes(x))||A[Math.floor(R(A.length))];f();this.foe='';if(c!=m){cfg.me=m;sel()}return}
  this.st='w';NET.setChar(c);this.rd=1;NET.send({k:'bk'});this.ui();this.fire()},
 fire(){if(!NET.host||!this.rd||!this.ord||this.st!='w')return;this.start()},
 // a hero that was struck off does not get in, whatever the other phone says
 start(){const p=NET.P[1-NET.si];this.end();if(!NET.on||!p||G.state!='title')return;if(this.my&&p.c==this.my){p.c=this.my=='lian'?'heng':'lian';p.s=0;p.e=[0,0,0]}setTimeout(()=>{if(NET.on&&NET.P[1]&&G.state=='title')NET.start()},500)},
 tick(){if(!this.st)return;if(this.gone()){this.end();return}const T=this.st=='b'?this.T:this.nd?this.T2:this.b&&!this.g?2.2:4,l=T-(performance.now()-this.t0)/1000,e=this.e,u=e&&e.querySelector('.bt u');if(u&&this.st!='w')u.style.transform=`scaleX(${clamp(l/T)})`;
  if(l<=0){if(this.st=='b'){if(!this.mk)this.pick(this.sel);else if(l<-4&&!this.ok_){this.ok_=1;this.both()}}else if(this.st=='s')this.done();else if(l<-9&&NET.host)this.start();else if(l<-22){this.end();NET.lost(1)}}},
 img(c){return`<img src="${porOf(c,SKINS[c][0])}" alt="">`},nm(c){return INFO[c].s||INFO[c].n},
 ui(){let e=this.e;if(!e){e=this.e=document.createElement('div');e.id='ban';$('#app').appendChild(e);e.addEventListener('click',v=>{const b=v.target.closest('[data-bn]');if(!b||b.disabled)return;v.stopPropagation();SND.init();const k=b.dataset.bn;if(k=='ok')this.pick(this.sel);else if(k=='no')this.pick('');else if(k=='go')this.done();else if(this.st=='b'){this.sel=this.sel==k?'':k;SND.p('ui');this.ui()}else this.take(k)})}
  e.hidden=!this.st;if(!this.st)return;const p=this.b?null:NET.P[1-NET.si],n=this.g?`${MAIL.E(this.g.n)} · ${rkN(this.g.r)}`:this.b?'บอท':p?`${MAIL.E(p.n)} · ${rkN(p.r|0)}`:'';
  if(this.st=='b')e.innerHTML=`<div class="bx"><h2>${this.mk?'รออีกฝ่ายแบน':'แบน 1 ตัว'}</h2><p class="note">${this.mk?(this.my?`คุณแบน ${this.nm(this.my)} แล้ว`:'คุณไม่ได้แบนใคร'):'อีกฝ่ายจะใช้ตัวที่คุณแบนไม่ได้ในแมตช์นี้'}</p><p class="vs">คู่แข่ง ${n}</p><i class="bt"><u></u></i><div class="hg">${this.L().map(c=>`<button data-bn="${c}" class="${(this.mk?this.my:this.sel)==c?'on':''}" ${this.mk?'disabled':''}>${this.img(c)}<b>${this.nm(c)}</b></button>`).join('')}</div>${this.mk?'':`<div class="go"><button class="cta" data-bn="ok" ${this.sel?'':'disabled'}>${this.sel?`แบน ${this.nm(this.sel)}`:'เลือกตัวที่จะแบน'}</button><button class="cta alt" data-bn="no">ไม่แบน</button></div>`}</div>`;
  else{const c=(t,k)=>`<div><small>${t}</small>${k?`<span class="on">${this.img(k)}</span><b>${this.nm(k)}</b>`:'<span></span><b>ไม่แบน</b>'}</div>`;e.innerHTML=`<div class="bx"><h2>${this.st=='w'?'กำลังเข้าสนาม':this.nd?'ตัวของคุณถูกแบน':'ผลการแบน'}</h2><div class="rs">${c('คุณแบน',this.my)}${c('อีกฝ่ายแบน',this.op)}</div>${this.st=='w'?'':`<i class="bt"><u></u></i><p class="note">${this.nd?'เลือกตัวใหม่ลงสู้':'เปลี่ยนตัวได้ก่อนเข้าสนาม'}</p><div class="hg">${this.own().map(k=>`<button data-bn="${k}" class="${this.pk==k?"pki":""}">${this.img(k)}<b>${this.nm(k)}</b></button>`).join('')}</div><button class="cta gold" data-bn="go">ใช้ ${this.nm(this.pk)}</button>`}</div>`}
  // a touch on a hero keeps the clock running; a change of mind on the second page gives a little more time
 }
};
{const hc=NET.hctl,gc=NET.gctl,cl=NET.close;NET.hctl=function(d,q){if((d.k=='bn'||d.k=='bk')&&q.seat>=0){BAN.msg(d);return}return hc.call(this,d,q)};NET.gctl=function(d){if((d.k=='bn'||d.k=='bk')&&!this.wt){BAN.msg(d);return}return gc.call(this,d)};NET.close=function(){if(BAN.st&&!BAN.b)BAN.end();return cl.call(this)}}
