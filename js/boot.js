// Start-up, after every module is in place.
record(fx,['ring','glow','star','sparks','flame','smoke','debris','hit','lt','lotus','crack','aura']);record(SND,['p','voice','duck'],1);record(G,['pjv','gfx','prize','call','num','comboUp','comboEnd','tri','flash','say','shake','banner','hitFlash']);record(BRK,['pop','bash','go','land'],1);record(G,['chf']);
chBtns();$$('[data-c] img').forEach(e=>{const c=e.closest('[data-c]').dataset.c;e.src=porOf(c,SKINS[c][0])});$$('#hrC img').forEach(e=>{const c=e.closest('button').dataset.h;e.src=porOf(c,SKINS[c][0])});GFX.apply(cfg.gq,1);$('#fps').hidden=!cfg.sf;mapBtns();on('[data-m]',e=>{cfg.map=+e.dataset.m;sel();preview()});on('[data-k]',e=>{if(NET.host){NET.map=+e.dataset.k;NET.lob();lobby('room');netPreview()}});size();sel();preview();G.dummy=0;WORLD.start();RANK.start();FR.start();SYNC.start();APP.start();addEventListener('pagehide',()=>PRO.save());
document.addEventListener('visibilitychange',()=>{if(document.hidden){PRO.save();if(SND.ctx)SND.ctx.suspend();if(G.state=='play'&&!NET.on&&!G.gb)pause(true)}else if(SND.ctx)SND.ctx.resume()});
LD.boot();setInterval(()=>{if(!document.hidden&&G.state!='play')GH.post()},60000);on('#cutX',()=>CUT.on&&CUT.end());$('#cut').addEventListener('click',e=>{if(!e.target.closest('button'))CUT.tap()});$('#app').classList.add('ready');$('#go').hidden=false;if(!window.NOLOOP)requestAnimationFrame(frame);
// What has to be here before the door opens: the sounds of the first minutes and the graphics chip's homework. The flower opens with it.
var DOOR={KB:{menu:216,mv:535,voice:281,voice2:565,voice3:525,voice6:2177,battle1:291},
 async run(){MV.p=.03;MV.start();const e=$('#ld');if(!MV.on){this.open();return}
  if(/[?&]nosplash/.test(location.search)||window.NOSPLASH){this.open();return}
  requestAnimationFrame(()=>e.classList.add('hi'));{const m=(MAPS[cfg.map]||MAPS[0]).music;if(/^m_/.test(m)&&TUNE[m])this.KB[m]=TUNE[m][2]}const L=Object.keys(this.KB),T=L.reduce((a,k)=>a+this.KB[k],0);let got=0;const mb=v=>(v/1024).toFixed(1),show=()=>{const u=got/T;LOADBAR.set(.4+.45*u,LANG.t?LANG.t('กำลังโหลดเสียงและเพลง'):'กำลังโหลดเสียงและเพลง',`${mb(got)} / ${mb(T)} MB`);MV.p=.05+.70*u};show();SND.pre={};
  const sk=new Promise(y=>{setTimeout(()=>{if(!this.done){$('#ldS').hidden=false}},7000);$('#ldS').addEventListener('click',()=>y(1))});
  const one=k=>fetch(SND.files[k]).then(async r=>{const n=this.KB[k];let c=0;if(!r.body||!r.body.getReader){SND.pre[k]=await r.arrayBuffer();got+=n;show();return}const R_=r.body.getReader(),P=[];let l=0;for(;;){const{done,value}=await R_.read();if(done)break;P.push(value);l+=value.length;const d=Math.min(n-c,value.length/1024);c+=d;got+=d;show()}got+=n-c;const o=new Uint8Array(l);let i=0;for(const p of P){o.set(p,i);i+=p.length}SND.pre[k]=o.buffer;show()}).catch(()=>{got+=this.KB[k];show()});
  const all=(async()=>{const q=L.slice();await Promise.all([0,1,2].map(async()=>{while(q.length)await one(q.shift())}))})();await Promise.race([all,sk]);$('#ldS').hidden=true;
  // music and speech are unpacked here too: doing it at the first tap would fight the game for the processor
  // one unseen picture of the fight, so the first real one does not stutter
  const st=(v,t)=>{LOADBAR.set(v,LANG.t?LANG.t(t):t,'');MV.p=.75+(v-.85)*1.5;return new Promise(r=>setTimeout(r,30))};await st(.86,'กำลังเตรียมสนามประลอง');
  try{const oc=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,44100),D=['mv','menu'].map(k=>SND.pre[k]&&new Promise(y=>{const b=SND.pre[k];oc.decodeAudioData(b,a=>{delete SND.pre[k];SND.buf[k]=a;y()},()=>{delete SND.pre[k];y()})}));await Promise.race([Promise.all(D),new Promise(y=>setTimeout(y,4000))])}catch(x){}
  const F=G.f||[],hid=v=>{if(MV.on)F.forEach(f=>f.rig.show(v))};
  try{hid(true);WARM.paint(WARM.fresh(sc));hid(false);await st(.89,'กำลังลับอาวุธ');await WARM.door(v=>st(.89+.1*v,'กำลังลับอาวุธ'))}catch(x){hid(false)}
  await st(1,'พร้อมแล้ว');setTimeout(()=>this.open(),260)},
 open(){if(this.done)return;this.done=1;AUTO.hold=3;AUTO.W=[];LOADBAR.set(1);MV.p=1;if(MV.on){MV.ripple(0,0,1.6);MV.hv=1}$('#ld').classList.add('bye');setTimeout(()=>{$('#ld').hidden=true;$('#app').classList.add('blm')},420)}};
DOOR.run();
