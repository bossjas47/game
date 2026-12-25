// Gamepads: fights, menus and story. Player one's pad drives the game exactly like the on-screen buttons do; a second pad only matters when two people share the screen.
const PAD={L:[],pv:{},f:null,rt:0,
 M:{2:'a',3:'h',1:'ct',4:'s1',5:'s2',6:'s3',7:'u',13:'sp',10:'du',11:'sp',8:'du'},
 get(){const o=[];try{for(const g of navigator.getGamepads?navigator.getGamepads():[])if(g&&g.connected&&g.buttons.length>=8)o.push(g)}catch(e){}return o},
 // stick and cross in one direction pair, screen sense
 ax(g){const b=i=>g.buttons[i]&&g.buttons[i].pressed?1:0;let x=b(15)-b(14),y=b(13)-b(12);if(!x&&Math.abs(g.axes[0]||0)>.32)x=clamp(g.axes[0]*1.2,-1,1);if(!y&&Math.abs(g.axes[1]||0)>.5)y=g.axes[1];return[x,y]},
 // buttons that went down since the last look
 down(g){const p=this.pv[g.index]||[],n=g.buttons.map(b=>b.pressed||b.value>.5),o=[];n.forEach((v,i)=>v&&!p[i]&&o.push(i));this.pv[g.index]=n;return o},
 inp:{x:0,up:0},was:0,
 fight(g,D){const[x,y]=this.ax(g),b=i=>g.buttons[i]&&g.buttons[i].pressed;this.inp.x=x;this.inp.up=b(0)||b(12)||y<-.6?1:0;const d=x>.6?1:x<-.6?-1:0;if(d&&d!=this.was)flick(d);if(Math.abs(x)<.3)this.was=0;else if(d)this.was=d;for(const i of D)if(this.M[i]){act(this.M[i]);tapFx(this.M[i])}},
 poll(dt){const L=this.L=this.get();this.inp.x=0;this.inp.up=0;if(!L.length){if(this.f)this.mark(null);return}
  const s=$('#app').dataset.s,play=(G.state=='play'||G.state=='intro')&&s=='fight'&&!REP.on;
  if(window.L2on&&play&&!paused){for(const g of L){const D=this.down(g);if(D.includes(9)){pause(true);return}L2.pad(g,D,L)}return}
  const g=L[0],D=this.down(g);for(const q of L.slice(1))this.down(q);
  if(play&&!paused&&$('#help').hidden&&$('#sheet').hidden){if(D.includes(9)){pause(true);return}this.fight(g,D);return}
  this.menu(g,D,dt,s)},
 // ---- menus: move a ring between the buttons on top
 top(){for(const q of['#gsk','#help','#sheet','#fv'])if($(q)&&!$(q).hidden&&$(q).offsetParent!==null)return $(q);if(paused&&!$('#pause').hidden)return $('#pause');const s=$('#app').dataset.s;return $$('.scr').find(e=>getComputedStyle(e).display!='none')||$('#app')},
 all(){const t=this.top();return[...t.querySelectorAll('button,input,textarea')].filter(e=>{if(e.disabled||e.offsetParent===null)return 0;const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&getComputedStyle(e).visibility!='hidden'})},
 mark(e){if(this.f)this.f.classList.remove('pf');this.f=e;if(e){e.classList.add('pf');e.scrollIntoView&&e.scrollIntoView({block:'center',inline:'center'})}},
 box(e){const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return rot?{x:y,y:innerWidth-x,w:r.height,h:r.width}:{x,y,w:r.width,h:r.height}},
 move(dx,dy){const A=this.all();if(!A.length)return;if(!this.f||!A.includes(this.f)){this.mark(A.find(e=>e.classList.contains('nxb')||e.classList.contains('cta'))||A[0]);return}const a=this.box(this.f);let best=null,bs=1e9;for(const e of A){if(e===this.f)continue;const b=this.box(e),ux=b.x-a.x,uy=b.y-a.y,al=dx?ux*dx:uy*dy;if(al<4)continue;
   // the gap along the way, plus how far off to the side it lies
   const sd=dx?Math.max(0,Math.abs(uy)-(a.h+b.h)/2):Math.max(0,Math.abs(ux)-(a.w+b.w)/2),gp=Math.max(0,al-(dx?(a.w+b.w)/2:(a.h+b.h)/2)),s=gp+sd*3+Math.abs(dx?uy:ux)*.15;if(s<bs){bs=s;best=e}}if(best){this.mark(best);SND.p('ui')}},
 menu(g,D,dt,s){if(D.length)SND.init();const[x,y]=this.ax(g),dx=Math.abs(x)>.6?Math.sign(x):0,dy=!dx&&Math.abs(y)>.6?Math.sign(y):0;
  if(s=='cut'){if(D.includes(0))CUT.on&&CUT.tap();if(D.includes(1)||D.includes(9))CUT.on&&CUT.end();return}
  if(dx||dy){this.rt-=dt;if(!this.hd||this.rt<=0){this.move(dx,dy);this.rt=this.hd?.13:.38;this.hd=1}}else{this.hd=0;this.rt=0}
  if(D.includes(0)){const e=this.f&&this.all().includes(this.f)?this.f:null;if(!e)this.move(0,1);else if(/INPUT|TEXTAREA/.test(e.tagName))e.focus();else{e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:99}));e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,cancelable:true,pointerId:99}));e.click()}}
  if(D.includes(9)&&paused)pause(false);else if(D.includes(1)&&window.appBack)appBack()},
 help:'<h3>จอยเกม</h3><ul class="tip"><li>ก้านซ้ายหรือปุ่มทิศทาง เดิน ดันสองครั้งเพื่อพุ่ง ดันขึ้นเพื่อกระโดด</li><li>X โจมตี · Y ท่าหนัก · A กระโดด · B สวนกลับ</li><li>LB RB LT สกิล 1 2 3 · RT อวตาร · ทิศลง สกิลพิเศษ · กดก้านซ้าย ท่าคู่</li><li>ในเมนู A เลือก B กลับ · จอย PlayStation ใช้ปุ่มตำแหน่งเดียวกัน</li></ul>'
};
{const t=tick;tick=function(raw){if(G.f)PAD.poll(Math.min(.05,raw));t(raw)};
 const i=input;input=function(){const r=i(),p=PAD.inp;if(p.x)r.x=p.x;if(p.up)r.up=1;return r};
 const h=help;help=function(){h();let e=$('#hpPad');if(!e){e=document.createElement('div');e.id='hpPad';$('#sk').after(e)}e.innerHTML=PAD.get().length?PAD.help:''}}
addEventListener('gamepadconnected',e=>{SND.init();toast(PAD.get().length>1?'ต่อจอยตัวที่ 2 แล้ว':'ต่อจอยแล้ว วิธีกดอยู่ในหน้าวิธีเล่น')});
addEventListener('gamepaddisconnected',e=>{delete PAD.pv[e.gamepad.index];toast('จอยหลุด');if(G.state=='play'&&!NET.on)pause(true)});
addEventListener('pointerdown',()=>{if(PAD.f)PAD.mark(null)});
