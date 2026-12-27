// One way back everywhere: a button in the top left corner of every page, and the phone's own back gesture does the same.
const BK={from:null,armed:0,
  // the hero page goes back to where it was opened from
  home(){const f=this.from;this.from=null;if(f=='setup'){ui('setup');sel();preview()}else if(f=='tower')openTower();else if(f=='west')westHome();else return false;return true},
  go(){return appBack()},
  arm(){if(this.armed||window.BualfApp)return;this.armed=1;try{history.pushState({bk:1},'')}catch(e){}}
};
{const b=document.createElement('button');b.id='bk';b.setAttribute('aria-label','ย้อนกลับ');b.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20 6 10 16l10 10"/></svg><span>กลับ</span>';$('#app').appendChild(b);b.addEventListener('click',e=>{e.stopPropagation();SND.init();SND.p('ui');BK.go()});
 const o=heroScr;heroScr=function(c,i){const s=$('#app').dataset.s;if(s!='hero')BK.from=/^(setup|tower|west)$/.test(s)?s:null;return o.call(this,c,i)};
 const a=window.appBack;window.appBack=()=>{const s=$('#app').dataset.s;if(s=='hero'&&$('#sheet').hidden&&$('#help').hidden&&BK.home())return true;
  if(s=='gc'&&$('#sheet').hidden){if(ZG.on){if(ZG.st=='show')ZG.open();else if(ZG.st=='idle')ZG.go('x');return true}if(LG.on){if(LG.st=='show'){LG.open();return true}if(LG.st=='idle'){LG.go('x');return true}return true}if(GC.st!='idle'&&GC.st!='show')return true}
  // each page already knows its own way out, so press that
  if($('#sheet').hidden&&$('#help').hidden&&G.state=='title'&&!CTL.on&&!CTR.on&&!REP.on&&s!='cut'){const v=$$('#app button').filter(q=>q.id!='bk'&&!q.disabled&&!q.hidden&&(q.offsetParent||q.classList.contains('dupb')&&q.parentElement&&q.parentElement.offsetParent)),q=v.find(q=>q.getAttribute('aria-label')=='กลับ')||v.filter(q=>q.textContent.trim()=='กลับ').pop();if(q){q.click();return true}}
  return a()};
 $('#hero').addEventListener('click',e=>{const q=e.target.closest('[data-go=hub]');if(q&&BK.home()){e.stopImmediatePropagation();SND.p('ui')}},true);
 let at=location.href;addEventListener('pointerdown',()=>{at=location.href;BK.arm()},{passive:true,capture:true});
 addEventListener('popstate',()=>{if(location.href!=at){at=location.href;return}if(!BK.armed)return;BK.armed=0;if(appBack())BK.arm();else toast('กดย้อนกลับอีกครั้งเพื่อออกจากเกม')})}
