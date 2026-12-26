// The vault that nobody can rob, and the book of deeds: lifetime goals with medals, gold and titles.
const SAFE={get v(){return PRO.d.safe||0},all(){return PRO.d.gold+this.v},
  pay(n){const a=Math.min(PRO.d.gold,n);PRO.d.gold-=a;PRO.d.safe=this.v-(n-a)},
  move(p){const d=PRO.d,n=Math.floor(p>0?d.gold*p:this.v*-p);if(n<1)return;const s=p>0?1:-1;d.gold-=n*s;d.safe=this.v+n*s;SND.p('coin');PRO.save();if($('#app').dataset.s=='hub')$('#hG').textContent=nf(d.gold);this.sheet()},
  sheet(){const f=n=>Math.floor(n).toLocaleString('en-US'),g=PRO.d.gold,v=this.v;sheet('safe','ทองของคุณ',`<div class="sfv"><div><span>ติดตัว</span><b>${f(g)}</b></div><div class="in"><span>ในตู้เซฟ</span><b>${f(v)}</b></div></div><p class="note">ทองติดตัวโดนปล้นได้ตอนเมืองถูกบุก ทองในตู้เซฟไม่มีใครแตะได้ ซื้อสกินเทพนับรวมสองก้อน ส่วนการสร้างเมืองใช้ทองติดตัว</p><div class="go"><button class="cta gold" data-sf="1" ${g<1?'disabled':''}>ฝากทั้งหมด</button><button class="cta gold" data-sf=".5" ${g<2?'disabled':''}>ฝากครึ่งหนึ่ง</button></div><div class="go"><button class="cta alt" data-sf="-1" ${v<1?'disabled':''}>ถอนทั้งหมด</button><button class="cta alt" data-sf="-.5" ${v<2?'disabled':''}>ถอนครึ่งหนึ่ง</button></div><h3>หาทองจากไหนดี</h3><ul class="ql">${[['br','ศึกบอสยักษ์','สูงสุด 15,000 ต่อครั้ง เต็มจำนวนวันละ 5 ครั้ง'],['west','ทางสู่ตะวันตก','จบรอบได้ 5,000 ขึ้นไป บวกทองทุกด่าน'],['quest','ภารกิจ','ทำครบทุกวันได้ราว 5,000'],['tower','หอคอยสวรรค์','ชั้นใหม่ได้มากกว่าชั้นเก่าสามเท่า']].map(q=>`<li><div><b>${q[1]}</b><em>${q[2]}</em></div><button class="g2" data-go="${q[0]}">ไป</button></li>`).join('')}</ul>`);$$('#sheet [data-go]').forEach(e=>e.onclick=()=>{closeSheet();const k=e.dataset.go;if(k=='br')BR.home();else if(k=='west')westHome();else if(k=='quest')quSheet();else openTower()})}
};
$('#app').addEventListener('click',e=>{const b=e.target.closest('[data-sf]');if(!b||b.disabled)return;if(b.dataset.sf=='open'){SND.p('ui');SAFE.sheet()}else SAFE.move(+b.dataset.sf)});
// ---------- the book. id: group, name, counter, three or more steps
const st_=k=>(PRO.d.st||{})[k]||0,skN=()=>ORDER.reduce((a,c)=>a+SKINS[c].filter((_,i)=>i&&!SKINS[c][i].shop&&PRO.has(c)&&PRO.own(c,i)).length,0);
const ACG=['การต่อสู้','ผจญภัย','สะสม','เพื่อนและเมือง'];
const ACS={
 win:[0,'ชนะดวล',()=>Math.max(st_('win'),PRO.d.wins||0),[10,50,200,500],'ครั้ง'],
 ct:[0,'สวนกลับสำเร็จ',()=>st_('ct'),[20,100,400],'ครั้ง'],
 tri:[0,'ทำไตรคอมโบ',()=>st_('tri'),[10,50,200],'ครั้ง'],
 cb:[0,'คอมโบถึง 12 ฮิต',()=>st_('cb'),[5,30,120],'ครั้ง'],
 ult:[0,'ใช้อวตาร',()=>st_('ult'),[20,100,400],'ครั้ง'],
 net:[0,'ชนะดวลออนไลน์',()=>st_('net'),[1,10,50,150],'ครั้ง'],
 tm:[0,'ชนะ 2 ต่อ 2',()=>st_('tm'),[3,20,80],'ครั้ง'],
 lad:[0,'ชนะในแรงก์ตลอดซีซันนี้',()=>PRO.d.ld?PRO.d.ld.w:0,[5,20,60],'ครั้ง'],
 fl:[1,'หอคอยสวรรค์',()=>PRO.d.fl,[20,50,100,150,200],'ชั้น'],
 w1:[1,'จบเนื้อเรื่องภาค 1',()=>(PRO.d.we||{}).win||0,[1,3,8],'รอบ'],
 w2:[1,'จบเนื้อเรื่องภาค 2',()=>(PRO.d.we||{}).win2||0,[1,3,8],'รอบ'],
 w3:[1,'จบเนื้อเรื่องภาค 3',()=>(PRO.d.we||{}).win3||0,[1,3,8],'รอบ'],
 ht:[1,'ปลดล็อกภัยระดับ',()=>(PRO.d.we||{}).mx||0,[2,5,10],'ระดับ'],
 br:[1,'ล้มบอสยักษ์',()=>st_('br'),[1,10,50,150],'ตัว'],
 brt:[1,'ล้มบอสยักษ์ขั้นสูงสุด',()=>Math.max(0,...Object.values((PRO.d.br||{}).b||{0:0})),[2,3,5],'ขั้น'],
 bra:[1,'ล้มบอสยักษ์ครบทุกตัว',()=>Object.values((PRO.d.br||{}).b||{}).filter(v=>v>0).length,[3],'ตัว'],
 ch:[2,'มีตัวละคร',()=>PRO.d.ch.length,[4,8,13],'ตัว'],
 sk:[2,'มีสกิน',skN,[5,15,30],'ชุด'],
 gd:[2,'มีสกินเทพ',()=>(PRO.d.gd?1:0)+(PRO.d.gd2?1:0),[1,2],'ชุด'],
 ma:[2,'ตัวละครที่ชำนาญถึงขั้น 10',()=>ORDER.filter(c=>MA.lv(c).l>=10).length,[1,5,11],'ตัว'],
 trl:[2,'ผ่านโจทย์คอมโบ',()=>CTR.sum(),[5,25,65],'ข้อ'],
 lg:[2,'เข้าเกม',()=>(PRO.d.qu||{}).ln||0,[7,30,100],'วัน'],
 fr:[3,'มีเพื่อน',()=>Object.values(PRO.d.fr||{}).filter(r=>r.st=='ok').length,[1,5,15],'คน'],
 co:[3,'ผ่านด่านแบบไปกัน 2 คน',()=>st_('co'),[5,30,100],'ด่าน'],
 sp:[3,'ดูคนอื่นสู้สด',()=>st_('sp'),[1,10,30],'ครั้ง'],
 tn:[3,'เป็นแชมป์ทัวร์นาเมนต์',()=>(PRO.d.tnr||{}).c||0,[1,5,20],'ครั้ง'],
 hall:[3,'ท้องพระโรง',()=>PRO.d.city?lvOf(PRO.d.city,'hall'):0,[3,6,10],'ขั้น'],
 raid:[3,'บุกเมืองสำเร็จ',()=>st_('raid'),[3,20,80],'ครั้ง'],
 col:[3,'เก็บของในอาณาจักร',()=>st_('col'),[50,300,1500],'ครั้ง']};
// medals needed, title
const ACHT=[[8,'ผู้เริ่มตำนาน'],[25,'นักล่าเหรียญทอง'],[45,'ตำนานที่ยังหายใจ'],[70,'เหนือสามภพ']],ACW=[[500,3,1],[1500,5,3],[4000,8,5],[9000,12,8],[20000,20,15]];
const ACH={t:0,
  get d(){return PRO.d.ach||(PRO.d.ach={})},pts(){return Object.values(this.d).reduce((a,b)=>a+b,0)},
  max(){return Object.values(ACS).reduce((a,q)=>a+q[3].length,0)},
  // how many steps are reached, and how many were paid out
  up(k){const q=ACS[k],v=q[2]();return q[3].filter(n=>v>=n).length},
  ready(){let n=0;for(const k in ACS)n+=Math.max(0,this.up(k)-(this.d[k]||0));return n},
  rw(k,i){const q=ACS[k],o=q[3].length;return ACW[Math.min(4,i+(o<3?2:0))]},
  take(k,quiet){let g=0,j=0,s=0;const u=this.up(k);while((this.d[k]||0)<u){const i=this.d[k]||0,r=this.rw(k,i);g+=r[0];j+=r[1];s+=r[2];this.d[k]=i+1}return[g,j,s]},
  claim(k){const b=this.pts(),S=[0,0,0];for(const q of k=='*'?Object.keys(ACS):[k])this.take(q).forEach((v,i)=>S[i]+=v);if(!S[0])return;PRO.d.gold+=S[0];PRO.d.jade+=S[1];PRO.d.silk=(PRO.d.silk||0)+S[2];PRO.save();SND.p('coin');SND.p('lv');const a=this.pts(),t=ACHT.filter(q=>b<q[0]&&a>=q[0]).pop();toast(t?`ได้ฉายา "${t[1]}" ใส่ได้ทุกตัวละคร`:`ได้ทอง ${S[0].toLocaleString('en-US')} หยก ${S[1]} ไหม ${S[2]}`);achScr(1)}
};
function achScr(k){if(CITY.on)CITY.leave();const o=k?$('#evB').scrollTop:0;ui('ev');if(!k)preview({solo:1,map:cfg.map});SND.music('menu');const p=ACH.pts(),m=ACH.max(),nt=ACHT.find(q=>p<q[0]),rd=ACH.ready(),nT=[0,1,2,3].map(g=>Object.keys(ACS).filter(q=>ACS[q][0]==g&&ACH.up(q)>(ACH.d[q]||0)).length);
  $('#evB').innerHTML=`<div class="wt"><h2>ความสำเร็จ</h2><p>เหรียญ ${p} จาก ${m}${nt?` · อีก ${nt[0]-p} ได้ฉายา "${nt[1]}"`:' · ได้ฉายาครบแล้ว'}</p></div>${rd>1?`<button class="cta gold" data-ac="*">รับทั้งหมด ${rd} อย่าง</button>`:''}<div class="tb a4">${ACG.map((n,i)=>`<button data-ag="${i}" aria-pressed="${i==ACH.t}" class="${nT[i]?'dt':''}">${n}</button>`).join('')}</div><ul class="ql aq">${Object.keys(ACS).filter(q=>ACS[q][0]==ACH.t).map(q=>{const[,n,f,S,u]=ACS[q],c=ACH.d[q]||0,v=f(),i=Math.min(c,S.length-1),done=c>=S.length,ok=!done&&v>=S[i],r=ACH.rw(q,i),w=/^w[123]$|^fl$|^brt$|^hall$|^ht$/.test(q);return`<li class="${done?'cl':ok?'rd':''}"><div><b>${n} ${S[i]} ${u}</b><i class="pb"><u style="transform:scaleX(${Math.min(1,v/S[i])})"></u></i><em><i class="sr">${S.map((_,j)=>`<s class="${j<c?'y':''}"></s>`).join('')}</i><span class="gd">${r[0].toLocaleString('en-US')}</span> หยก ${r[1]} ไหม ${r[2]}</em></div>${done?'<span>ครบแล้ว</span>':ok?`<button data-ac="${q}">รับ</button>`:`<span class="note">${Math.min(v,S[i])}/${S[i]}</span>`}</li>`}).join('')}</ul><p class="note">ฉายาใส่ได้ที่หน้าตัวละคร ปุ่มความชำนาญ</p><button class="cta alt dupb" data-go2="hub">กลับ</button>`;$('#evB').scrollTop=o}
$('#app').addEventListener('click',e=>{const b=e.target.closest('[data-ac],[data-ag]');if(!b||b.disabled)return;if(b.dataset.ag){SND.p('ui');ACH.t=+b.dataset.ag;achScr(1)}else ACH.claim(b.dataset.ac)});
// lifetime counters ride on the task hook
{const h=QU.hit;QU.hit=function(k,n=1){h.call(this,k,n);if(!PRO.d||CUT.on||MV.on||G.train||TN.spec)return;if(ACS[k]||/^(br|raid|col|west)$/.test(k)){const s=PRO.d.st||(PRO.d.st={});s[k]=(s[k]||0)+n;if(k=='west'&&CO.on)s.co=(s.co||0)+n;PRO.later()}}}
{const h=hub;hub=function(){h();const d=PRO.d,n=ACH.ready(),e=$('#hC');e.textContent=n?`รับรางวัลได้ ${n} อย่าง`:`เหรียญ ${ACH.pts()} จาก ${ACH.max()}`;e.closest('button').classList.toggle('dot',n>0);$('#hB').textContent=BR.line();$('#hG').textContent=nf(d.gold)+(d.safe?` +${nf(d.safe)}`:'');
  // floors climbed before the rewards went up are paid the difference once
  if(!d.gfx1){d.gfx1=1;let g=0;for(let i=1;i<=d.fl;i++)g+=flG(i)-Math.round(60+i*9*(i%10?1:2.5));if(g>0){d.safe=(d.safe||0)+g;setTimeout(()=>{if($('#app').dataset.s=='hub'&&!TUT.on)sheet('gx','ทองย้อนหลัง',`<div class="sfv"><div class="in"><span>เข้าตู้เซฟแล้ว</span><b>+${g.toLocaleString('en-US')}</b></div></div><p class="note">รางวัลทองทุกโหมดเพิ่มขึ้นแล้ว ชั้นหอคอยที่คุณผ่านไปก่อนหน้านี้ได้ส่วนต่างคืนครบ เก็บไว้ในตู้เซฟที่ไม่มีใครปล้นได้ แตะตัวเลขทองมุมบนเพื่อเปิดตู้</p>`);SND.p('coin');hub_g()},900)}PRO.save()}}}
const hub_g=()=>{$('#hG').textContent=nf(PRO.d.gold)+(PRO.d.safe?` +${nf(PRO.d.safe)}`:'')};
