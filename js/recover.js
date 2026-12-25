// A way back in. The recovery code opens one small encrypted note that holds the keys of the save, nothing else:
// name + code finds the save, a new password locks it again, and the place the old password pointed to is closed.
const RCD='bualf-rc1',RCV_=window.RCV_={
 A:'23456789ABCDEFGHJKLMNPQRSTUVWXYZ',
 mk(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>this.A[b&31]).join('')},
 show_:c=>c.match(/.{4}/g).join('-'),norm:s=>String(s).toUpperCase().replace(/O/g,'').replace(/[^2-9A-Z]/g,''),
 keys(l,c){return SYNC.keys(l+'|rc',c)},ts:()=>Math.floor(Date.now()/1000),
 ok(){return!!SYNC.me()&&!WORLD.url},get d(){return PRO.d.rv},
 // signed in, played a little, and no code yet
 ask(){return this.ok()&&!(this.d&&this.d.s)&&HUBX.pts()>2},
 // write the note for the signed-in account; true when some relay kept it
 async put(){const u=SYNC.me(),v=this.d;if(!u||!v||this.bz)return 0;this.bz=1;let n=0;try{const rk=await this.keys(ACC.cur,v.c),at=Math.max(this.ts(),(v.at||0)+1);n=await SYNC.push(rk,JSON.stringify({k:u.k,n:u.n}),at,RCD);if(n){v.s=1;v.at=at;if(v.old)await this.shut();PRO.save();SYNC.dirty=1;SYNC.touch()}}catch(e){}this.bz=0;return n},
 // leave a marker where the old password looked, so it stops working everywhere
 close(k,at){return SYNC.push(k,JSON.stringify({mv:1}),Math.max(this.ts()+2,(at||0)+1))},
 // another device may still be saving there for a while, so the marker is renewed for a week
 async shut(){const v=this.d;if(!v||!v.old)return;v.oe=v.oe||this.ts()+7*86400;if(await this.close(v.old,v.oa)&&this.ts()>v.oe){delete v.old;delete v.oe;delete v.oa;PRO.later()}},
 // after signing in: finish what a lost connection interrupted, and refresh the note now and then
 async tend(){const v=this.d;if(!this.ok()||!v)return;if(!v.s||this.ts()-(v.at||0)>14*86400)await this.put();else if(v.old)await this.shut()},
 async show(nw){if(!this.ok()){toast('ต้องล็อกอินและต่ออินเทอร์เน็ตก่อน');return}const v=this.d;if(v&&v.s&&!nw){this.card();return}
  sheet('rc','รหัสกู้บัญชี','<p class="note" role="status">กำลังสร้างรหัส</p>');const old=v&&v.s?v:null;if(!v||v.s)PRO.d.rv={...(v||{}),c:this.mk(),s:0,at:0};const n=await this.put();
  if(!n){if(!v)delete PRO.d.rv;else PRO.d.rv=v;PRO.save();if(CITY.sheet=='rc')sheet('rc','รหัสกู้บัญชี','<p>ยังสร้างไม่ได้ ต่อเซิร์ฟเวอร์ไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่</p><button class="cta" data-rcv="nw">ลองใหม่</button>');return}
  if(old)try{const k=await this.keys(ACC.cur,old.c);await SYNC.push(k,JSON.stringify({x:1}),Math.max(this.ts(),old.at+1),RCD)}catch(e){}
  if(CITY.sheet=='rc')this.card()},
 card(){const c=this.show_(this.d.c);sheet('rc','รหัสกู้บัญชี',`<p>ถ้าลืมรหัสผ่าน ใช้ชื่อกับรหัสนี้ตั้งรหัสใหม่ได้ ถ่ายรูปหรือจดเก็บไว้นอกเครื่องนี้</p><div class="rcc"><small>${ACC.name}</small><b>${c}</b></div><p class="note">ใครมีรหัสนี้ก็เข้าบัญชีคุณได้ อย่าส่งให้ใคร รวมถึงคนที่อ้างว่าเป็นทีมงาน</p><div class="go"><button class="cta gold" data-rcv="cp">คัดลอก</button><button class="cta" data-rcv="ok">เก็บแล้ว</button></div><button class="cta alt" data-rcv="nw2">เปลี่ยนเป็นรหัสใหม่</button>`)},
 // ---- forgot the password
 form(){sheet('rf','ลืมรหัส',`<form id="rfF" onsubmit="return false"><div><label for="rfN">ชื่อ</label><input id="rfN" maxlength="12" autocomplete="username" enterkeyhint="next"></div><div><label for="rfC">รหัสกู้บัญชี 16 ตัว</label><input id="rfC" maxlength="24" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" enterkeyhint="next"></div><div><label for="rfP">รหัสใหม่ อย่างน้อย 6 ตัว</label><input id="rfP" type="password" maxlength="40" autocomplete="new-password" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></div><p class="em1" id="rfM" role="status"></p><button type="button" class="cta" data-rcv="set">ตั้งรหัสใหม่</button></form><p class="note">ไม่มีรหัสกู้? ถ้ายังมีเครื่องที่ล็อกอินค้างอยู่ เปิดเกมในเครื่องนั้น แตะชื่อตัวเองมุมบนซ้าย แล้วกดรหัสกู้บัญชี</p>`);$('#rfN').value=$('#lgN').value;$('#rfF').addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Enter'&&e.target.id=='rfP')this.reset()})},
 async reset(){const M=$('#rfM'),b=$('#rfF [data-rcv]');if(!b||b.disabled)return;b.disabled=true;M.textContent='กำลังค้นหาบัญชี';let m;try{m=await this.reset_($('#rfN').value,$('#rfC').value,$('#rfP').value,t=>M.textContent=t)}catch(e){m='ทำไม่สำเร็จ ลองใหม่อีกครั้ง'}b.disabled=false;M.textContent=m;if(m)return;closeSheet();sel();WORLD.start();FR.start();toast('ตั้งรหัสใหม่แล้ว ยินดีต้อนรับกลับ '+ACC.name);after?after():hub()},
 async reset_(n,c,raw,say){n=NET.clean(ACC.fix(n));const l=ACC.lc(n),w=ACC.pw(raw);c=this.norm(c);if(!l)return'ใส่ชื่อบัญชี';if(c.length!=16)return'รหัสกู้มี 16 ตัว ตรวจดูอีกครั้ง';if(w.length<6)return'รหัสใหม่ต้องยาวอย่างน้อย 6 ตัว';if(!SYNC.ok())return'เบราว์เซอร์นี้ใช้ไม่ได้ ลองเปิดด้วย Chrome หรือ Safari';
  const rk=await this.keys(l,c),r=await SYNC.pull(rk,RCD);if(r.off)return'ต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้ง';let q;try{q=JSON.parse(r.sv)}catch(e){}if(!q||!q.k||!/^[0-9a-f]{64}$/.test(q.k.sk)||!/^[0-9a-f]{64}$/.test(q.k.ek))return'ชื่อหรือรหัสกู้ไม่ถูกต้อง';
  say('เจอบัญชีแล้ว กำลังย้ายข้อมูล');const s=await SYNC.pull(q.k),nk=await SYNC.keys(l,w);if(s.off)return'ต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้ง';let sv=s.sv,at=s.at||0;
  // the same password as before: nothing to move, just sign in
  if(nk.sk==q.k.sk&&sv){ACC.open(q.n||n,await ACC.hash(l,w),{sv,k:nk,at});return''}
  if(!sv){const t=await SYNC.pull(nk);if(t.sv){ACC.open(q.n||n,await ACC.hash(l,w),{sv:t.sv,k:nk,at:t.at});if(this.d){this.d.s=0;await this.put()}return''}return'เจอบัญชี แต่โหลดข้อมูลไม่ได้ ลองใหม่อีกครั้ง'}
  const j=JSON.parse(sv);j.rv={c,s:0,at:r.at,old:q.k,oa:at};sv=JSON.stringify(j);const t2=Math.max(this.ts(),at+1);if(!await SYNC.push(nk,sv,t2))return'บันทึกรหัสใหม่ไม่สำเร็จ ลองใหม่อีกครั้ง';
  ACC.open(q.n||n,await ACC.hash(l,w),{sv,k:nk,at:t2});await this.put();return''}
};
{const st=SYNC.start;SYNC.start=async function(){await st.call(this);if(this.ready)RCV_.tend()};
 // a new account gets its code right away
 const rg=ACC.reg;ACC.reg=async function(n,w){const m=await rg.call(this,n,w);if(!m&&SYNC.me()&&!RCV_.d)RCV_.nw=1;return m};
 const lg=logGo;logGo=async function(nw){RCV_.nw=0;await lg(nw);if(RCV_.nw){RCV_.nw=0;RCV_.th=CITY.sheet=='ask';closeSheet();RCV_.show()}};
 // the first lesson was about to be offered: it waits until the code has been seen
 const cs=closeSheet;closeSheet=function(){const k=CITY.sheet;cs();if(k=='rc'&&RCV_.th){RCV_.th=0;if(G.state=='title')TUT.ask()}};
 const a=accSheet;accSheet=function(){a();if(!ACC.cur||CITY.sheet!='acc'||WORLD.url)return;const o=$('#acO');if(!o)return;o.insertAdjacentHTML('beforebegin',`<button class="cta gold" data-rcv="sh">${RCV_.d&&RCV_.d.s?'ดูรหัสกู้บัญชี':'สร้างรหัสกู้บัญชี'}</button>`);o.classList.add('alt')};
 $('#lgG').insertAdjacentHTML('beforebegin','<button type="button" id="lgF" data-rcv="fg">ลืมรหัส</button>')}
$('#app').addEventListener('click',e=>{const b=e.target.closest('[data-rcv]');if(!b||b.disabled)return;SND.init();SND.p('ui');const k=b.dataset.rcv;if(k=='fg')RCV_.form();else if(k=='sh')RCV_.show();else if(k=='nw')RCV_.show();else if(k=='nw2'){if(b.dataset.y)RCV_.show(1);else{b.dataset.y=1;b.textContent='รหัสเดิมจะใช้ไม่ได้ แตะอีกครั้งเพื่อเปลี่ยน'}}else if(k=='ok')closeSheet();else if(k=='cp')navigator.clipboard.writeText(`บัวเพลิงล้างฟ้า รหัสกู้บัญชี ${ACC.name}: ${RCV_.show_(RCV_.d.c)}`).then(()=>toast('คัดลอกแล้ว เก็บไว้ที่ปลอดภัย')).catch(()=>toast('คัดลอกไม่ได้ จดหรือถ่ายรูปแทน'));else if(k=='set')RCV_.reset()});
