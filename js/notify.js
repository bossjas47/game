// A tap on the shoulder: a friend calls, the opponent is back, tomorrow's boss has come. Three ways, whichever this device has:
// the page itself while it sleeps in the background, the Android app's own clock, and the game's server when it is open.
const NTF={
 get c(){const c=cfg.nt||(cfg.nt={on:0,inv:1,gf:1,boss:1,day:1});return c},
 K:[['inv','เพื่อนชวนสู้และเจอคู่','ตอนเพื่อนกดดวล หรือหาคู่เจอแล้ว'],['gf','ของขวัญและคำขอเป็นเพื่อน','ตอนมีของส่งมาถึง'],['boss','บอสโลกตัวใหม่','ทุกวัน 1 ทุ่ม'],['day','เตือนรับของรายวัน','ทุกวันเที่ยง เฉพาะวันที่ยังไม่ได้เข้าเกม']],
 apk(){return!!window.BualfApp&&!!BualfApp.notify},web(){return!window.BualfApp&&'Notification'in window&&'serviceWorker'in navigator&&!window.claude},
 can(){return this.apk()||this.web()},ok(){return this.c.on&&(this.apk()?BualfApp.canNotify():this.web()&&Notification.permission=='granted')},
 // ios lets only an installed page ask
 why(){if(window.BualfApp&&!BualfApp.notify)return'แอปรุ่นนี้ยังแจ้งเตือนไม่ได้ โหลดไฟล์แอปใหม่จากหน้าเว็บแล้วติดตั้งทับ ข้อมูลเดิมอยู่ครบ';if(APP.ios&&!APP.on)return'บน iPhone ต้องเพิ่มเกมไปที่หน้าจอโฮมก่อน แล้วเปิดจากไอคอนนั้น ถึงจะแจ้งเตือนได้';if(!this.can())return'เบราว์เซอร์นี้แจ้งเตือนไม่ได้ ลองเปิดด้วย Chrome หรือใช้แอป';if(this.web()&&Notification.permission=='denied')return'เครื่องบล็อกการแจ้งเตือนของเว็บนี้ไว้ เปิดได้จากการตั้งค่าเว็บไซต์ของเบราว์เซอร์';return''},
 T:{inv:/^(inv|qm|rj)$/,gf:/^(gf|fr)$/},
 say(t,b,k){const c=this.c;if(!document.hidden||!this.ok())return;if(this.T.inv.test(k)&&!c.inv||this.T.gf.test(k)&&!c.gf)return;const L=x=>LANG.on?LANG.tr(x):x;t=L(t);b=L(b);try{if(this.apk())BualfApp.notify(String(k),String(t),String(b));else navigator.serviceWorker.ready.then(r=>r.showNotification(t,{body:b,tag:'lh-'+k,icon:'icon-192.png',badge:'icon-192.png',vibrate:[80,40,80],data:{u:'./'}})).catch(()=>{})}catch(e){}},
 async ask(){if(this.apk()){this.c.on=1;BualfApp.askNotify();save();this.plan();return''}const w=this.why();if(w)return w;let p='default';try{p=await Notification.requestPermission()}catch(e){}if(p!='granted')return'ยังไม่ได้อนุญาต กดเปิดอีกครั้งได้ทุกเมื่อ';this.c.on=1;save();this.plan();this.sub();return''},
 // ---- the app sets its own alarms for the next days; they are laid out anew each time the game is seen
 plan(){if(!this.apk())return;const L=[],c=this.c;if(c.on){const d0=WO.T(),at=(d,h)=>(d*24-7+h)*36e5,tx=x=>LANG.on?LANG.tr(x):x;for(let i=0;i<4;i++){const d=d0+i;if(c.boss&&at(d,19)>now()+6e4)L.push({i:10+i,a:Math.round(at(d,19)-now()),t:tx('บอสโลกวันนี้')+': '+tx(RBN[d%3][0]),b:tx('ทุกคนช่วยกันตี ยิ่งแรงยิ่งได้ทอง')});if(c.day&&i&&at(d,12)>now()+6e4)L.push({i:20+i,a:Math.round(at(d,12)-now()),t:'LOTUS HAVOC',b:tx(i==1?'ภารกิจวันใหม่มาแล้ว แวะมารับทองหน่อย':i==2?'สองวันแล้วนะ ของรายวันรออยู่':'คิดถึงเลย ลานประลองเงียบไปเยอะ')})}}try{BualfApp.remind(JSON.stringify(L))}catch(e){}},
 // ---- the server, once there is one
 b64:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),
 sw(){return Promise.race([navigator.serviceWorker.ready,new Promise((_,n)=>setTimeout(()=>n(Error('sw')),4000))])},
 url(p){return SYNC.H.replace(/^ws/,'http').replace(/\/$/,'')+p},
 async post(p,o){const e=await WO.put('bualf-ps1',o,1),r=await fetch(this.url(p),{method:'POST',body:JSON.stringify(e)});return r.ok},
 door(tok,to){return RANK.h('push|'+tok+'|'+to).then(h=>h.slice(0,32))},
 async sub(){if(!SYNC.H||!this.web()||!('PushManager'in window)||!this.c.on||Notification.permission!='granted'||!ACC.cur)return 0;try{const r=await this.sw(),k=(await(await fetch(this.url('/push/key'))).json()).k;let s=await r.pushManager.getSubscription();if(s&&cfg.pk_!==k){await s.unsubscribe();s=null}if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:this.b64(k)});cfg.pk_=k;save();const L=FR.L(),h=[];for(const f in L)if(L[f].st=='ok'&&h.length<60)h.push(await this.door(L[f].tok,FR.code()));const c=this.c,o={s:s.toJSON(),h,o:[c.inv?1:0,c.gf?1:0,c.boss?1:0,c.day?1:0],l:LANG.on?'en':'th'},q=JSON.stringify(o);if(q==this.lq&&Date.now()-(this.la||0)<72e5)return 1;if(await this.post('/push/sub',o)){this.lq=q;this.la=Date.now();return 1}}catch(e){}return 0},
 async off(){this.c.on=0;save();this.plan();if(!SYNC.H||!this.web())return;try{const s=await(await this.sw()).pushManager.getSubscription();if(s){await this.post('/push/sub',{x:1});await s.unsubscribe()}}catch(e){}},
 async push(f,k){const r=FR.L()[f];if(!SYNC.H||!r||r.st!='ok'||!RANK.ok())return;try{await this.post('/push/send',{h:await this.door(r.tok,f),k,n:NET.clean(ACC.name)})}catch(e){}},
 // ---- settings
 open(m=''){const c=this.c,on=this.ok(),w=on?'':this.why();sheet('nt','แจ้งเตือน',`<div class="tb"><button data-nt_="0" aria-pressed="${!on}">ปิด</button><button data-nt_="1" aria-pressed="${!!on}" ${w&&!on?'disabled':''}>เปิด</button></div>${w||m?`<p class="note">${m||w}</p>`:''}${on?`<ul class="ntl">${this.K.filter(q=>this.apk()||q[0]=='inv'||q[0]=='gf'||SYNC.H).map(([k,n,d])=>`<li><button data-nt_="${k}" role="switch" aria-checked="${!!c[k]}"><span><b>${n}</b><small>${d}</small></span><i></i></button></li>`).join('')}</ul><p class="note">${this.apk()?'บอสโลกกับของรายวันเตือนได้แม้ปิดแอป ส่วนเพื่อนชวนสู้เตือนได้เฉพาะช่วงที่แอปยังค้างอยู่เบื้องหลัง':SYNC.H?'เตือนได้แม้ปิดเกมไปแล้ว':'ตอนนี้เตือนได้ขณะที่เปิดหน้าเกมค้างไว้เบื้องหลัง ถ้าปิดหน้าเกมจะไม่เตือน'}</p>`:''}`)},
 async do_(k){SND.p('ui');if(k=='o'){this.open();return}if(k=='1'){const m=await this.ask();this.open(m);if(this.apk())setTimeout(()=>{if(CITY.sheet=='nt'&&!$('#sheet').hidden)this.open()},1500);return}if(k=='0'){this.off();this.open();return}this.c[k]=this.c[k]?0:1;save();this.plan();this.lq='';this.sub();this.open()}
};
function PUSH_(f,k){NTF.push(f,k)}
{const s=GFX.sheet;GFX.sheet=function(){s.call(this);const e=$('#sheet [data-cx=bug]');if(e)e.insertAdjacentHTML('beforebegin','<button class="cta alt" data-nt_="o">แจ้งเตือน</button>')};
 const gt=FR.got;FR.got=function(f,d,au,q){const r=gt.apply(this,arguments);if(document.hidden){const n=(FR.L()[f]||{}).n||NET.clean(d.n);if(d.k=='inv'&&this.inv&&this.inv.f==f)NTF.say(n+' ชวนดวล','แตะเพื่อเข้าห้อง','inv');else if(d.k=='req')NTF.say(n+' ขอเป็นเพื่อน','เปิดเกมเพื่อตอบรับ','fr')}return r};
 const dl=FR.duel;FR.duel=function(f){dl.call(this,f);PUSH_(f,'inv')};
 // calling somebody who is away only makes sense when the server can reach them
 const h=hub;hub=function(){h();clearTimeout(NTF.tm);NTF.tm=setTimeout(()=>{NTF.plan();NTF.sub()},4000)};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)NTF.plan();else if(NTF.web()&&'serviceWorker'in navigator)navigator.serviceWorker.ready.then(r=>r.getNotifications&&r.getNotifications().then(L=>L.forEach(n=>n.close()))).catch(()=>{})});
 $('#app').addEventListener('click',e=>{const b=e.target.closest('[data-nt_]');if(!b||b.disabled)return;SND.init();NTF.do_(b.dataset.nt_)})}
