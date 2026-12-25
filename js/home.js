// The first screen: one big button that always knows what to do next, and four drawers for everything else.
const HM={G:[['f','สู้',['duel','p2','lad','ev','br'],'<path d="M6 26 20 12M20 6l6 6M22 8 26 4M9 19l5 5M26 26 12 12"/>'],['a','ผจญภัย',['west','np','tower','city','quest'],'<path d="M3 26 12 9l6 10 4-6 7 13zM20 7h.01"/><circle cx="23" cy="7" r="2.5"/>'],['c','ตัวละคร',['hero','gc','pt','ps','ach'],'<circle cx="16" cy="9" r="5"/><path d="M5 28c1-8 5-11 11-11s10 3 11 11z"/>'],['s','สังคม',['fr','wo','iv','rank'],'<circle cx="11" cy="10" r="4"/><circle cx="22" cy="12" r="3.2"/><path d="M3 26c0-6 3-9 8-9s8 3 8 9zM21 18c5 0 8 3 8 8h-6"/>']],
 get t(){return this.G.some(g=>g[0]==cfg.hmt)?cfg.hmt:HUBX.pts()<3?'a':'f'},
 init(){const m=$('#hub .mn'),all=$('#hAll');const nb=(k,id,t,c='')=>`<button data-hm="${k}" data-k="${k}" class="${c}"><b>${t}</b><span id="${id}"></span></button>`;m.insertAdjacentHTML('beforeend',nb('p2','hP2','2 คน เครื่องเดียว','mp2')+nb('np','hNp','เส้นทาง 7 วัน','mnp')+nb('iv','hIv','ชวนเพื่อน','miv'));
  for(const[g,,K]of this.G){const d=document.createElement('div');d.className='hmg';d.dataset.g=g;d.id='hm_'+g;d.setAttribute('role','tabpanel');for(const k of K){const e=m.querySelector(`[data-go=${k}],[data-k=${k}]`);if(e)d.append(e)}m.append(d)}
  m.append(all);m.insertAdjacentHTML('afterbegin','<button id="hNx" class="nxb" data-hm="nx"></button>');m.insertAdjacentHTML('beforeend',`<div class="hmt" role="tablist">${this.G.map(([g,n,,i])=>`<button role="tab" data-hm="t${g}" aria-controls="hm_${g}"><svg viewBox="0 0 32 32" aria-hidden="true">${i}</svg>${n}</button>`).join('')}</div>`)},
 draw(){const t=this.t,m=$('#hub .mn'),f=$('#hFe');if(f)m.prepend(f);
  for(const d of $$('#hub .hmg')){d.hidden=d.dataset.g!=t;const b=$(`#hub [data-hm=t${d.dataset.g}]`),L=[...d.children];b.setAttribute('aria-selected',d.dataset.g==t);b.classList.toggle('dot',L.some(e=>!e.hidden&&(e.classList.contains('dot')||e.classList.contains('nw')||e.querySelector('.bad'))));const v=L.filter(e=>!e.hidden&&!e.classList.contains('mw'));v.forEach((e,i)=>e.classList.toggle('wd',i==0&&v.length%2==1))}
  const n=this.nx=NEXT.pick();$('#hNx').innerHTML=`<i>${n.c?'รับเลย':'ทำต่อเลย'}</i><b>${n.t}</b><span>${n.s}</span>`;$('#hNx').classList.toggle('gt',!!n.c)}
};
// what matters most right now, top to bottom; every line is one function that answers or stays quiet
const NEXT={
 go(k){const e=document.querySelector(`#hub [data-go=${k}]`);if(e)e.click()},
 L:[
  ()=>window.NP_&&NP_.next(),
  ()=>{const c=PRO.d.city;if(c&&c.cap)return{t:'กู้เมืองคืน',s:'เมืองของคุณถูกยึดอยู่ ยิ่งเร็วยิ่งดี',f:()=>NEXT.go('city')}},
  ()=>{if(!QU.d.lg)return{c:1,t:'รับของเข้าเกมวันนี้',s:`เข้าเกมวันที่ ${(QU.d.ln-1)%7+1} จาก 7`,f:()=>quSheet()}},
  ()=>{const q=QU.d,n=q.L.concat(q.W).filter(e=>e.v>=e.n&&!e.c).length+(q.L.every(e=>e.c)&&!q.bx?1:0);if(n)return{c:1,t:`รับรางวัลภารกิจ ${n} อย่าง`,s:'ทำเสร็จแล้ว เหลือแค่กดรับ',f:()=>quSheet()}},
  ()=>{if(window.RCV_&&RCV_.ask())return{t:'ทำรหัสกู้บัญชีเก็บไว้',s:'ลืมรหัสเมื่อไหร่จะได้ไม่เสียของ ใช้เวลาไม่ถึงนาที',f:()=>RCV_.show()}},
  ()=>{if(FE.now()&&FE.gifts().length)return{c:1,t:'รับของขวัญเทศกาล',s:FE.now().f.n,f:()=>FE.home()}},
  ()=>{const n=SPS.ready();if(n>0&&HUBX.pts()>1)return{c:1,t:`รับของบัตรผ่าน ${n} อย่าง`,s:`ถึงขั้น ${SPS.lvl(SPS.d.p)} แล้ว`,f:()=>SPS.open()}},
  ()=>{if((PT.d.egg|0)>0&&PT.miss().length&&HUBX.pts()>3)return{c:1,t:'มีไข่รอฟัก',s:'ฟักเป็นสัตว์คู่ใจพาไปสู้ด้วยกัน',f:()=>PT.open()}},
  ()=>{const w=PRO.d.we;if(w&&w.run)return{t:`ไปต่อทางสู่ตะวันตก ด่าน ${Math.min(12,w.run.i+1)}`,s:'ค้างไว้กลางทาง พรที่เลือกยังอยู่ครบ',f:()=>westHome()}},
  ()=>{const q=QU.d,i=q.L.findIndex(e=>!e.c);if(i>=0){const e=q.L[i];return{t:QU.name(e,0),s:`ภารกิจวันนี้ เสร็จแล้ว ${q.L.filter(e=>e.c).length} จาก ${q.L.length} · อันนี้ ${e.v}/${e.n}`,f:()=>NEXT.qgo(QU.go(e,0))}}},
  ()=>{const q=QU.d,e=q.W.find(e=>!e.c);if(e)return{t:QU.name(e,1),s:`ภารกิจวันนี้ครบแล้ว ต่อของสัปดาห์ ${e.v}/${e.n}`,f:()=>NEXT.qgo(QU.go(e,1))}},
  ()=>{if(PRO.d.fl<TOWN)return{t:`ขึ้นหอคอยชั้น ${PRO.d.fl+1}`,s:'ภารกิจครบหมดแล้ว ไต่ต่อได้เลย',f:()=>openTower()}},
  ()=>({t:'ไต่แรงก์',s:'ทำครบหมดแล้ววันนี้ เก่งมาก',f:()=>ladScr()})],
 qgo(k){if(k=='tower')openTower();else if(k=='city')CITY.enter();else if(k=='west')westHome();else if(k=='quick')ladScr();else{ui('setup');sel();preview()}},
 pick(){for(const f of this.L){let r=null;try{r=f()}catch(e){BUG.log('next '+e.message)}if(r)return r}}
};
HM.init();$('#hP2').textContent='นั่งข้างกันสู้กัน ต่อจอยได้';
{const h=hub;hub=function(){h();HM.draw()};
 // things finished on a sheet over the menu change what comes next
 const c=closeSheet;closeSheet=function(){c();if($('#app').dataset.s=='hub'&&G.state=='title'&&HM.nx)HM.draw()}}
$('#hub').addEventListener('click',e=>{const b=e.target.closest('[data-hm]');if(!b)return;SND.init();const k=b.dataset.hm;if(k=='nx'){SND.p('ok');(HM.nx||NEXT.pick()).f()}else if(k[0]=='t'&&k.length==2){SND.p('ui');cfg.hmt=k[1];save();HM.draw()}else{SND.p('ui');if(QM.on&&k=='p2')QM.cancel();k=='p2'?L2.open():k=='np'?NP_.open():IV_.open()}});
