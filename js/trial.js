// Combo exams: five strings for every fighter, from three hits to the long ones. Every string was found and checked by simulation.
const TRD={
 lian:['l1 l2 hv', 'l1 l2 l3 s1', 'l1 l2 hv s1 s3', 'l1 l2 s1 hv l1 s2 s3', 'l1 l2 l3 s1 s3 s2 l1 hv'],
 heng:['l1 l2 hv', 'l1 l2 s2 hv', 'l1 l2 hv s2 s1', 'l1 l2 hv s1 s3 s2', 'l1 l2 l3 hv l1 s1 s2 s3'],
 tang:['l1 l2 hv', 'l1 l2 l3 s2', 'l1 l2 s2 hv s3', 'l1 l2 l3 s2 hv s1 s3', 'l1 s1 hv l1 l2 l3 l4 s3 s2'],
 bajie:['l1 l2 l3', 'l1 l2 l3 s2', 'l1 l2 hv s1 s3', 'l1 s1 l1 l2 hv s2 s3', 'l1 l2 hv s1 l1 l2 hv s3 s2'],
 wujing:['hv l1 l2', 'l1 l2 l3 s2', 'l1 l2 hv s1 s3', 'l1 s2 s3 s1 l1 l2 hv', 'l1 l2 l3 l4 s1 s2 l1 s3 l1'],
 aobing:['l1 l2 hv', 'l1 l2 l3 s2', 'l1 l2 l3 s2 s1', 'l1 l2 l3 s1 s2 s3', 'l1 s2 l1 s3 s1 l1 l2 hv'],
 erlang:['l1 l2 hv', 'l1 l2 l3 s2', 'l1 l2 l3 s2 s1', 'l1 l2 l3 s2 s3 s1', 'l1 l2 l3 s1 hv l1 s2 s3'],
 houyi:['l1 l2 l3', 'l1 l2 l3 s3', 'l1 l2 l3 s2 s3', 'l1 hv s2 s3 s1', 'l1 l2 l3 l4 s2 s3 s1'],
 change:['l1 l2 hv', 'l1 l2 l3 s2', 'l1 l2 s1 s2 hv', 'l1 l2 l3 s1 s2 s3', 'l1 l2 l3 s1 l1 hv s2 s3'],
 baishe:['l1 l2 hv', 'l1 l2 hv s2', 'l1 l2 s1 hv s3', 'l1 l2 l3 s1 hv s2 s3', 'l1 s1 s2 hv l1 l2 l3 l4 s3'],
 niumo:['l1 l2 hv', 'l1 l2 l3 s1', 'l1 l2 l3 s1 s3', 'l1 l2 l3 s1 s3 s2', 'l1 l2 l3 s1 s3 s2 l1 l2'],
 zhong:['l1 l2 hv', 'l1 l2 l3 s1', 'l1 l2 l3 s2 s3', 'l1 l2 l3 l4 s2 s1 s3', 'l1 hv l1 l2 hv s2 s1 s3'],
 lubu:['l1 l2 hv', 'l1 l2 l3 s2', 'l1 l2 hv s1 s3', 'l1 l2 l3 s1 s2 s3', 'l1 hv l1 l2 s1 hv s2 s3'],
 hua:['l1 l2 hv', 'l1 l2 hv s1', 'l1 l2 hv s2 s3', 'l1 hv s2 s3 s1 l1 l2', 'l1 hv s1 l1 l2 hv s2 s3']};
const TRB={l1:'a',l2:'a',l3:'a',l4:'a',hv:'h',s1:'s1',s2:'s2',s3:'s3'},TRL=['พื้นฐาน','ต่อสกิล','สองสกิล','ครบสามสกิล','ยอดฝีมือ'];
const CTR={on:0,c:'lian',i:0,p:0,demo:0,w:0,
  n(c){return Math.min(5,(PRO.d.tr||{})[c]||0)},sum(){return ORDER.reduce((a,c)=>a+this.n(c),0)},seq(){return TRD[this.c][this.i].split(' ')},
  scr(){ui('ev');preview({solo:1,map:cfg.map});const f=ORDER.filter(c=>this.n(c)>4).length;$('#evB').innerHTML=`<h2>โจทย์คอมโบ</h2><p class="note">ตัวละ 5 ข้อ ทำครบได้สกิน <b style="color:${RANKSK.combo.c1}">${RANKSK.combo.n}</b> ของตัวนั้น ตัวที่ยังไม่ปลดล็อกก็ลองได้${f?` · ครบแล้ว ${f} ตัว`:''}</p><div class="trg">${ORDER.map(c=>{const n=this.n(c);return`<button data-tr2="${c}" class="${n>4?'ok':''}"><img src="${porOf(c,SKINS[c][0])}" alt=""><b>${INFO[c].s||INFO[c].n}</b><span class="tp">${[0,1,2,3,4].map(i=>`<i class="${i<n?'ok':''}"></i>`).join('')}</span></button>`}).join('')}</div><button class="cta alt" data-ev="ev">กลับ</button>`},
  start(c,i){this.c=c;const n=this.n(c);this.i=i??(n>4?0:n);const o=[cfg.mode,cfg.tm,cfg.me,cfg.map,cfg.foe];cfg.mode='train';cfg.tm=0;cfg.me=c;cfg.foe=c=='heng'?'lian':'heng';G.mi=0;G.names=null;G.dummy=0;G.startMatch();[cfg.mode,cfg.tm,cfg.me,cfg.map,cfg.foe]=o;save();sel();this.on=1;G.bot={think:()=>({x:0,up:0})};$('#dum').hidden=true;$('#hud').classList.add('trl');$('#tut').hidden=false;this.set()},
  set(){const[a,b]=G.f;G.auto=null;for(const f of G.f){f.reset();f.dead=0}a.x=-.65;b.x=.65;a.face=1;b.face=-1;a.pw=b.pw=0;G.pj=[];this.p=0;this.cur=-1;this.w=0;this.lo=0;this.demo=0;this.draw()},
  ic(m){const c=this.c,k=TRB[m];return`<svg viewBox="0 0 32 32">${(ICON[c]||{})[k]||ICON.x[k]||''}</svg>`},
  draw(){const S=this.seq(),n=this.n(this.c),e=$('#tut');e.innerHTML=`<div class="th"><b>${INFO[this.c].s||INFO[this.c].n} ข้อ ${this.i+1} ${TRL[this.i]}${this.i<n?' (ผ่านแล้ว)':''}</b><button data-tr3="x">ออก</button></div><div class="trs">${S.map((m,i)=>`<i class="${i<this.p?'ok':i==this.p?'nx':''} k${TRB[m]}">${this.ic(m)}</i>`).join('')}</div><div class="trb"><button data-tr3="p" ${this.i?'':'disabled'} aria-label="ข้อก่อน">ก่อนหน้า</button><button data-tr3="d">${this.demo?'หยุดดู':'ดูตัวอย่าง'}</button><button data-tr3="n" ${this.i<4&&this.i<n?'':'disabled'} aria-label="ข้อถัดไป">ถัดไป</button></div>`;$$('#hud .tip').forEach(q=>q.classList.remove('tip'));const nx=S[this.p];if(nx&&!this.demo&&!this.w){const q=$(`[data-b=${TRB[nx]}]`);q&&q.classList.add('tip')}},
  // ---- called by the fighter
  mv(f,n){if(f!==G.f[0]||this.w)return;const S=this.seq();if(n==S[this.p]&&(this.p==0||G.f[1].hurt()))this.cur=f.an;else{if(this.p||this.cur>=0)this.lost();if(n==S[0]){this.p=0;this.cur=f.an}else this.cur=-1;this.draw()}},
  hit(f){if(f!==G.f[0]||this.w||this.cur!==f.an)return;this.cur=-1;this.p++;SND.p('coin');if(this.p>=this.seq().length)this.pass();else this.draw()},
  lost(){if(this.p>1&&!this.demo){const e=$('#tut');e.classList.remove('sh');void e.offsetWidth;e.classList.add('sh')}this.p=0},
  pass(){this.w=1;this.tw=1.7;this.draw();if(this.demo)return;const c=this.c,P=PRO.d.tr||(PRO.d.tr={}),nw=this.i>=this.n(c);G.say('สำเร็จ!','tri',1100);SND.p('lv');G.slow(.35,.5);if(nw){P[c]=this.i+1;PRO.d.gold+=300+this.i*150;PRO.d.jade+=1;if(P[c]>4){PRO.d.silk=(PRO.d.silk||0)+3;setTimeout(()=>{toast('ได้สกิน '+RANKSK.combo.n+' ของ'+INFO[c].n);SND.voice('n_tr1','bark')},900)}else toast(`ได้ทอง ${100+this.i*50} หยก 1`);PRO.save()}},
  tick(dt){if(!this.on)return;if(G.state=='title'){this.stop();return}if(G.state!='play'||paused)return;const[a,b]=G.f;G.time=99;G.dummy=0;if(this.w){this.tw-=dt;if(this.tw<=0){if(!this.demo&&this.i<4)this.i++;this.set()}return}
    if(this.p&&!b.hurt()&&!(a.st=='atk'&&a.an===this.cur)){this.lo+=dt;if(this.lo>.12){this.lost();this.cur=-1;this.draw()}}else this.lo=0;
    // walk both back to the middle when nothing happens
    if(a.free&&b.free&&!a.air&&!this.p){this.id_=(this.id_||0)+dt;const x=input().x;if(this.id_>1.1&&!x&&(Math.abs(b.x-a.x)>2.4||Math.abs(a.x)>4||Math.abs(b.x)>4.2)){this.id_=0;fx.smoke(a.x,.4,6,.5);fx.smoke(b.x,.4,6,.5);const d=this.demo;this.set();if(d)this.show()}}else this.id_=0;
    a.pw=0;b.pw=0},
  // ---- the game shows how it is done
  show(){this.set();this.demo=1;this.dd=.5;this.pr=-1;G.auto={think:dt=>{const a=G.f[0],b=G.f[1],S=this.seq(),I={x:0,up:0};this.dd-=dt;if(this.dd>0||this.w)return I;const n=S[this.p+(this.cur>=0?1:0)];if(!n||this.pr===a.an&&a.st=='atk')return I;if(a.st=='atk'){if(a.con&&b.hurt()&&a.t>=(a.m.cn||9)-.04){this.pr=a.an;a.press(TRB[n])}}else if(a.free&&(this.p==0||b.hurt())&&this.pf!==this.p){a.press(TRB[n]);this.pf=this.p;setTimeout(()=>this.pf=-1,300)}return I}};this.pf=-1;this.draw()},
  stop(){if(!this.on)return;this.on=0;G.auto=null;G.train=false;$('#tut').hidden=true;$('#tut').classList.remove('sh');$('#hud').classList.remove('trl');$$('#hud .tip').forEach(q=>q.classList.remove('tip'))},
  out(){this.stop();G.cine=null;G.lock=true;G.ts=1;G.hs=0;G.state='title';paused=false;$('#pause').hidden=true;SND.duck(1);SND.music('menu');this.scr()}
};
{const F=Fighter.prototype,s=F.start,k=F.strike;F.start=function(n){s.call(this,n);if(CTR.on)CTR.mv(this,n)};F.strike=function(o,h){const r=k.call(this,o,h);if(CTR.on&&r&&!h.echo&&o.hurt())CTR.hit(this);return r}}
$('#app').addEventListener('click',e=>{const b=e.target.closest('[data-tr2],[data-tr3]');if(!b||b.disabled)return;SND.init();const d=b.dataset;if(d.tr2){SND.p('ok');CTR.start(d.tr2);return}SND.p('ui');const k=d.tr3;if(k=='x')CTR.out();else if(k=='d'){CTR.demo?CTR.set():CTR.show()}else{CTR.i=clamp(CTR.i+(k=='n'?1:-1),0,4);CTR.set()}});
