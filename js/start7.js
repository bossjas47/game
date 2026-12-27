// Seven days, seven goals: each day opens one more part of the game. Missing a day never resets it. The seventh gives a hero to choose.
const NPD=[ // what counts, how many, text, why it matters, menu to open, gold, jade, silk
 ['win',1,'ชนะดวล 1 ครั้ง','เริ่มจากสู้บอทระดับง่าย กดโจมตีต่อกันให้เป็นคอมโบ','duel',2000,5,0],
 ['west',3,'ผ่าน 3 ด่านในทางสู่ตะวันตก','เนื้อเรื่องของเกม เลือกพรเพิ่มพลังระหว่างทาง','west',2000,5,10],
 ['floor',3,'ขึ้นหอคอย 3 ชั้น','200 ชั้น ยิ่งสูงยิ่งได้ตัวละครกับสกินใหม่','tower',3000,8,0],
 ['col',1,'สร้างเมือง แล้วเก็บของ 1 ครั้ง','แตะฟองเหนืออาคารเพื่อเก็บทองกับข้าว','city',6000,8,0],
 ['gc',1,'หมุนกาชา 1 ครั้ง','ใช้ทองในเกมเท่านั้น ดูโอกาสได้ของทุกอย่างในหน้านั้น','gc',4000,10,15],
 ['brj',1,'ลงศึกบอสยักษ์ 1 ครั้ง','รุมบอส 4 คน แพ้ก็นับ','br',5000,15,10],
 ['lad',1,'ลงแรงก์ 1 ครั้ง','เจอคนจริง หรือบอทถ้ายังไม่มีคู่ แพ้ก็นับ','lad',8000,20,20]];
const NP_=window.NP_={
 // i: goals finished, v: progress today, d: the day the last one was collected, pk: a hero is waiting to be picked
 get d(){return PRO.d.np||(PRO.d.np={i:0,v:0,d:0})},
 get over(){return this.d.i>=7&&!this.d.pk},
 open_(){const d=this.d;return d.i<7&&WO.T()>d.d},
 hit(k,n=1){if(!PRO.d||CUT.on||MV.on||G.tut||TN.spec||window.L2on)return;const d=this.d;if(!this.open_())return;const g=NPD[d.i];if(g[0]!=k||d.v>=g[1])return;d.v=Math.min(g[1],d.v+n);PRO.later();if(d.v>=g[1])setTimeout(()=>{toast(`ครบเป้าหมายวันที่ ${d.i+1} แล้ว กลับหน้าหลักไปรับของ`);SND.p('lv')},G.state=='play'?300:2000)},
 next(){const d=this.d;if(d.pk)return{c:1,t:'เลือกตัวละครฟรี 1 ตัว',s:'ครบเส้นทาง 7 วันแล้ว',f:()=>this.pick()};if(!this.open_())return null;const g=NPD[d.i];return d.v>=g[1]?{c:1,t:`รับของวันที่ ${d.i+1}`,s:g[2]+' เรียบร้อย',f:()=>this.open()}:{t:g[2],s:`เส้นทาง 7 วัน วันที่ ${d.i+1}${g[1]>1?` · ${d.v}/${g[1]}`:''} · ครบแล้วเลือกตัวละครฟรี`,f:()=>NEXT.go(g[4])}},
 rw:g=>`<em><span class="gd">${nf(g[5])}</span> หยก ${g[6]}${g[7]?` ไหม ${g[7]}`:''}</em>`,
 open(){const d=this.d,op=this.open_();sheet('np','เส้นทาง 7 วัน',`<p class="note">วันละเป้าหมาย ขาดไปวันไหนก็ทำต่อได้ ไม่นับใหม่</p><ul class="ql npl">${NPD.map((g,i)=>{const dn=i<d.i,cu=i==d.i,rd=cu&&op&&d.v>=g[1];return`<li class="${dn?'cl':rd?'rd':cu?'cu':'lo'}"><i>${i+1}</i><div><b>${g[2]}</b>${cu?`<small>${g[3]}</small>`:''}${i==6?'<small class="fr">พร้อมตัวละครฟรี เลือกเอง 1 ตัว</small>':''}${this.rw(g)}</div>${dn?'<span>รับแล้ว</span>':rd?'<button data-np="c">รับ</button>':cu&&op?`<button class="g2" data-np="g">${g[1]>1&&d.v?`${d.v}/${g[1]}`:'ไป'}</button>`:cu?'<span>พรุ่งนี้</span>':''}</li>`}).join('')}</ul>${d.pk?'<button class="cta gold" data-np="p">เลือกตัวละครฟรี</button>':''}`)},
 claim(){const d=this.d;if(!this.open_()||d.v<NPD[d.i][1])return;const g=NPD[d.i];d.i++;d.v=0;d.d=WO.T();if(d.i==7)d.pk=1;QU.pay(g[5],g[6],g[7]);PRO.save();if(d.pk)this.pick();else this.open()},
 list(){return ORDER.filter(c=>c!='lubu'&&c!='zhao'&&!SOLO_[c]&&!PRO.has(c))},
 pick(c){const L=this.list();if(!L.length){this.d.pk=0;PRO.d.gold+=20000;PRO.d.silk=(PRO.d.silk||0)+60;PRO.save();SND.p('lv');toast('มีตัวละครครบแล้ว รับทอง 20,000 ไหมสวรรค์ 60 แทน');closeSheet();hub();return}
  this.c=c=L.includes(c)?c:L[0];const I=INFO[c];sheet('npk','เลือกตัวละครฟรี',`<div class="npc">${L.map(k=>`<button data-npk="${k}" aria-pressed="${k==c}"><img src="${porOf(k,SKINS[k][0])}" alt=""><b>${INFO[k].s||INFO[k].n}</b></button>`).join('')}</div><p class="npi"><b>${I.n}</b> ${I.t}<br>${I.d}<br>ได้เปรียบ ${I.win.map(k=>INFO[k].n).join(' ')} · ระวัง ${I.lose.map(k=>INFO[k].n).join(' ')}</p><button class="cta gold" data-np="ok">รับ${I.s||I.n}</button>`)},
 take(){const c=this.c;if(!this.d.pk||!this.list().includes(c))return;this.d.pk=0;PRO.unlock({ch:c});cfg.me=c;sel();save();closeSheet();SND.p('gong');SND.p('lv');heroScr(c);SND.voice(INFO[c].v+'intro','x');toast('ได้ '+INFO[c].n+' แล้ว')}
};
{const q=QU.hit;QU.hit=function(k,n=1){NP_.hit(k,n);return q.call(this,k,n)};
 const r=BR.result;BR.result=function(w){NP_.hit('brj');return r.call(this,w)};
 const e=LD.end;LD.end=function(w){if(this.live)NP_.hit('lad');return e.call(this,w)};
 // a goal opens its own door on the menu, however new the player is
 const h=hub;hub=function(){h();const d=NP_.d;for(let i=0;i<=Math.min(6,d.i);i++){const e=$(`#hub .mn [data-go=${NPD[i][4]}]`);if(e)e.hidden=false}const b=$('#hNp');if(!b)return;const c=b.closest('button'),n=NP_.next();c.hidden=NP_.over;c.classList.toggle('dot',!!(n&&n.c));b.textContent=n?n.c?'มีของให้รับ':`วันที่ ${d.i+1}: ${NPD[d.i][2]}`:`ผ่านแล้ว ${d.i} วัน พรุ่งนี้มาต่อ`}}
$('#sheet').addEventListener('click',e=>{const b=e.target.closest('[data-np],[data-npk]');if(!b)return;const k=b.dataset.np;SND.p(k?'ok':'ui');if(!k)NP_.pick(b.dataset.npk);else if(k=='c')NP_.claim();else if(k=='g'){closeSheet();NEXT.go(NPD[NP_.d.i][4])}else if(k=='p')NP_.pick();else NP_.take()});
