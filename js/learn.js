// The first lesson: the rival teaches every control, one at a time, then a short real bout.
const TCH=()=>matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const TS=[
 {v:'t0',s:'ฝีมือแค่นี้จะไปตะวันตกเหรอ มา เดี๋ยวฝึกให้',n:'เดิน',d:['ดันคันโยกซ้าย เดินไปที่วงแสง','กด A กับ D เดินไปที่วงแสง'],ok:'',g:3,tip:['joy']},
 {v:'t2',s:'ช้าไป พุ่งเข้ามา!',n:'พุ่ง',d:['สะบัดคันโยกไปทางเดิมสองครั้งเร็วๆ','กด D สองครั้งเร็วๆ'],ok:'',g:2,tip:['joy']},
 {s:'หลบพื้นให้เป็นด้วย',n:'กระโดด',d:['ดันคันโยกขึ้น','กด W'],ok:'',g:2,tip:['joy']},
 {v:'t3',s:'ซัดมา อย่าหยุดมือ!',n:'โจมตี',d:['กดปุ่มดาบรัวๆ ให้ติดกัน 3 ฮิต','กด J รัวๆ ให้ติดกัน 3 ฮิต'],ok:'a',g:2,tip:['a']},
 {v:'t4',s:'ต่อท่าให้เป็น',n:'ไตรคอมโบ',d:['กดสกิลตามปุ่มที่กะพริบ 1 แล้ว 2 แล้ว 3 ให้ติดกันหมด','กดตามปุ่มที่กะพริบ U แล้ว I แล้ว O ให้ติดกันหมด'],ok:'a s1 s2 s3',g:1,tip:['s1']},
 {v:'t5',s:'ตาฉันบ้าง ถอยแล้วรับ',n:'กัน',d:['ดันคันโยกถอยหลังค้างไว้ตอนโดนตี','กด A ค้างไว้ตอนโดนตี'],ok:'',g:3,tip:['joy']},
 {v:'t6',s:'อ่านให้ออก จังหวะก่อนโดน',n:'สวนกลับ',d:['พอเขาเหวี่ยงมา เวลาจะช้าลง กดปุ่มตาสีฟ้าทันที','พอเขาเหวี่ยงมา เวลาจะช้าลง กด L ทันที'],ok:'ct',g:2,tip:['ct']},
 {v:'t7',s:'ปลดพลังออกมา!',n:'สกิลพิเศษ',d:['เกจถึงครึ่งแล้ว กดปุ่มสีม่วง','เกจถึงครึ่งแล้ว กด N'],ok:'sp',g:1,tip:['sp']},
 {v:'t8',s:'เรียกเทพในตัวแกออกมา',n:'อวตาร',d:['เกจเต็มแล้ว กดปุ่มดอกบัว','เกจเต็มแล้ว กด P'],ok:'u',g:1,tip:['u']},
 {v:'t9',s:'บทสุดท้าย เอาจริงมาเลย',n:'สู้จริง',d:['ใช้ทุกอย่างที่เรียนมา ล้มอู๋เหิงให้ได้','ใช้ทุกอย่างที่เรียนมา ล้มอู๋เหิงให้ได้'],ok:'*',g:1,tip:[]}];
const TUT={i:0,c:0,
  ask(){PRO.d.tu=PRO.d.tu||2;PRO.save();sheet('ask','มาใหม่ใช่ไหม',`<p>อู๋เหิงจะพาฝึกทีละท่า ใช้เวลาราว 2 นาที จบแล้วได้ทอง 500 หยก 5 และไหมสวรรค์ 3</p><div class="go"><button class="cta" data-tu="go">เริ่มฝึก</button><button class="cta alt" data-tu="no">ไว้ก่อน</button></div>`)},
  start(){closeSheet();$('#help').hidden=true;if(QM.on)QM.cancel();if(CITY.on)CITY.leave();const o=[cfg.mode,cfg.tm,cfg.me,cfg.map,cfg.foe];cfg.mode='train';cfg.tm=0;cfg.map=0;cfg.foe='heng';cfg.me='lian';G.mi=0;G.startMatch();[cfg.mode,cfg.tm,cfg.me,cfg.map,cfg.foe]=o;save();sel();G.tut=1;$('#dum').hidden=true;$('#rst').hidden=true;G.bot=this;this.inp={x:0,up:0};this.i=-1;this.w=0;this.on=0;$('#hud').classList.add('tut');G.f[0].pw=G.f[1].pw=0;$('#tut').hidden=false;this.next()},
  next(){this.i++;this.c=0;this.w=0;this.t=0;this.mk=null;this.la=-1;this.rdy=.9;const S=TS[this.i];if(!S){this.finish();return}const[a,b]=G.f;if(this.i>=5&&this.i<9||this.i==9){for(const f of G.f){f.reset();f.x=f.side*1.5}}a.pw=b.pw=0;if(this.i==7)a.pw=50;if(this.i==8){a.pw=100;b.x=2.2}if(this.i==9)this.bout();if(S.v)SND.voice(S.v,'bark');this.draw();this.tips(S.tip)},
  bout(){const[a,b]=G.f;G.train=false;a.pw=30;b.max=Math.round(b.max*.45);b.hp=b.hpv=b.max;b.lvd=.55;this.b=new Bot(b,0);G.fin=0;G.lock=false;G.time=99;hud(1);G.say('สู้!','go',650);SND.p('gong')},
  draw(){const S=TS[this.i];$('#tut').innerHTML=`<div class="th"><b>${this.i+1}/${TS.length} ${S.n}</b><button data-tu="x">ข้าม</button></div><p>${S.d[TCH()?0:1]}</p><p class="tq">"${S.s}"</p><div class="tp">${Array.from({length:S.g},(_,i)=>`<i class="${i<this.c?'ok':''}"></i>`).join('')}</div>`},
  tips(L){$$('#hud .tip,#hud .now').forEach(e=>e.classList.remove('tip','now'));$('#hud').classList.toggle('free',(TS[this.i]||{}).ok=='*');for(const k of L){const e=k=='joy'?$('#stick'):$(`[data-b=${k}]`);e&&e.classList.add('tip')}},
  ok(b){const S=TS[this.i];return this.rdy<=0&&S&&(S.ok=='*'||S.ok.split(' ').includes(b))},
  hit(){if(this.w)return;this.c++;SND.p('coin');const S=TS[this.i];if(this.c>=S.g){this.w=1;this.tw=this.i==8?.5:1.1;this.tips([]);G.say('ดีมาก!','tri',800);SND.p('lv');if(R()<.6&&this.i<9)setTimeout(()=>G.tut&&SND.voice(R()<.5?'tg1':'tg3','bark'),150)}this.draw()},
  // the teacher's own moves
  think(dt){const I=this.inp,[a,b]=G.f,k=this.i,d=a.x-b.x,ad=Math.abs(d),dir=Math.sign(d)||-1;I.x=0;I.up=0;if(k==9)return this.w?I:this.b.think(dt);if(this.w||this.rdy>0)return I;
    if(k==3||k==4){if(ad>4.6&&b.free)I.x=dir}
    if(k==5||k==6){this.at=(this.at??1)-dt;if(ad>(k==5?1.5:1.7)&&b.free)I.x=dir;else if(this.at<=0&&b.free&&(a.free||a.st=='block')){b.press(k==5?'a':'h');this.at=k==5?1.5:2.4}}return I},
  tick(dt){if(!G.tut)return;if(G.state=='title'){this.stop();return}if(G.state!='play'||paused)return;this.t+=dt;if(this.rdy>0)this.rdy-=dt;const[a,b]=G.f,k=this.i;G.time=99;if(k<9)G.train=true;if(this.w){if(k==8&&G.cine)return;this.tw-=dt;if(this.tw<=0)this.next();return}
    a.cd.ct=Math.min(a.cd.ct,.3);if(k!=7&&k!=8&&k!=9)a.pw=Math.min(a.pw,40);if(k<9)b.pw=0;
    if(k==0){if(this.mk===null)this.mk=[-.4,-4.2,.2][this.c];this.rt=(this.rt||0)-dt;if(this.rt<=0){this.rt=.45;fx.ring(this.mk,.06,0,1.1,'#ffd27a',.7,true)}if(Math.abs(a.x-this.mk)<.45){fx.ring(this.mk,.06,0,2.4,'#ffffff',.4,true);this.mk=null;this.hit()}}
    else if(k==1){if(a.st=='dash'&&!this.ds)this.hit();this.ds=a.st=='dash'}
    else if(k==2){if(a.st=='jump'&&!this.ds)this.hit();this.ds=a.st=='jump'}
    else if(k==3){const q=Math.floor(a.combo/3);if(!q)this.la=0;else if(q>Math.max(0,this.la)){this.la=q;this.hit()}}
    else if(k==4){const c=a.chain,n=b.hurt()&&c.length?c.join()=='s1'?'s2':c.join()=='s1,s2'?'s3':'s1':'s1';if(n!=this.la){this.la=n;this.tips([n]);if(n!='s1')G.slow(.38,.5)}if(!b.hurt()&&this.t>16&&R()<dt*.12)SND.voice('tg2','bark')}
    else if(k==5){if(a.st=='block'&&a.bs>=.2&&b.st=='atk'&&this.la!==b.an){this.la=b.an;this.hit()}}
    else if(k==6){if(b.st=='atk'&&b.mn=='hv'&&this.la!==b.an&&b.t>.03){this.la=b.an;G.slow(.2,.85);fx.star(b.x+b.face*.5,1.6,1.2,'#8ad8ff');SND.p('bell');$('#hud [data-b=ct]').classList.add('now');setTimeout(()=>$('#hud [data-b=ct]').classList.remove('now'),900)}}
    else if(k==7){if(a.spT>0)this.hit();else a.pw=Math.max(a.pw,50)}
    else if(k==8){if(G.cine){this.hit()}else a.pw=100}},
  tri(){if(this.i==4)this.hit()},ctr(f){if(this.i==6&&f===G.f[0])this.hit()},
  ko(l){if(this.i!=9||this.w)return;const a=G.f[0];if(l===a){G.say('ลองอีกที','ko',1200);SND.voice('tg2','bark');for(const f of G.f){f.reset();f.x=f.side*1.6}a.dead=G.f[1].dead=0;a.pw=40;hud(1);return}l.dead=1;l.hp=0;G.slow(.22,1.5);G.stop(.2);G.flash('#ffffff',.5);SND.p('gong');SND.voice(l.i.v+'ko',l.id);G.say('K.O.','ko',1500);this.c=1;this.w=1;this.tw=3.2;G.lock=true;this.draw()},
  finish(){const first=PRO.d.tu!=1;this.stop();PRO.d.tu=1;if(first){PRO.d.gold+=500;PRO.d.jade+=5;PRO.d.silk=(PRO.d.silk||0)+3;MA.add('lian',60)}MA.up=null;PRO.save();G.state='title';G.lock=true;SND.music('menu');ui('lad');cfg.me='lian';sel();preview({solo:1,map:0});MA.wear(G.f[0],[0,1,0]);G.over=G.f[0];SND.voice('t10','bark');
    $('#ldB').innerHTML=`<h2>จบบทเรียนแล้ว</h2><p class="note">"หึ ค่อยดูได้หน่อย" อู๋เหิงว่าไว้แบบนั้น</p>${first?'<p class="rs"><span class="gd">+500 ทอง</span><span>+5 หยก</span><span>+3 ไหมสวรรค์</span></p>':''}<ul class="tl"><li><b>ดาบ 3 ที แล้วสกิล 1 2 3</b> คือคอมโบที่คุ้มที่สุด</li><li><b>ถอยหลังค้าง</b> กันได้เกือบทุกท่า</li><li><b>ปุ่มตาสีฟ้า</b> เปลี่ยนจังหวะโดนตีเป็นจังหวะสวน</li></ul><div class="go"><button class="cta" data-go="west">ไปทางสู่ตะวันตก</button><button class="cta alt" data-go="lad">ลงแรงก์</button></div><button class="cta alt" data-go="hub">หน้าหลัก</button>`;$$('#ldB [data-go]').forEach(e=>e.addEventListener('click',()=>{SND.p('ok');G.over=null;const k=e.dataset.go;k=='west'?westHome():k=='lad'?ladScr():hub()}))},
  stop(){if(!G.tut)return;G.tut=0;G.train=false;$('#tut').hidden=true;$('#hud').classList.remove('tut');this.tips([])}
};
$('#app').addEventListener('click',e=>{const b=e.target.closest('[data-tu]');if(!b)return;SND.init();const k=b.dataset.tu;if(k=='go'){SND.p('ok');TUT.start()}else if(k=='no'){SND.p('ui');closeSheet()}else{SND.p('ui');TUT.stop();G.cine=null;G.lock=true;G.ts=1;G.hs=0;G.state='title';hub()}});
{const t=G.tri,c=G.counter,k=G.ko;G.tri=function(f){t.call(G,f);if(G.tut)TUT.tri()};G.counter=function(d,a){c.call(G,d,a);if(G.tut)TUT.ctr(d)};G.ko=function(w,l){if(G.tut){TUT.ko(l);return}k.call(G,w,l)}}
