// two heroes left the game. Anything old that still names them (saves, other players' records) gets a stand-in
const GONE={houyi:'erlang',change:'baishe'};
// What the player owns. Kept in this browser; the world server keeps a copy when it is open.
// Accounts on this device. The password itself is never kept, only a slow one-way hash of it.
const ACC={d:{cur:'',u:{}},guest:0,
  read(){try{const j=JSON.parse(localStorage.bualf_acc||'null');if(j&&j.u)return j}catch(e){}return{cur:'',u:{}}},
  // the same Thai word can be typed as different characters (sara am, tone order, two sara e), so names are put in one form first
  fix(s){return String(s||'').normalize('NFC').replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g,'').replace(/\u0e4d([\u0e48-\u0e4b])/g,'$1\u0e4d').replace(/\u0e4d\u0e32/g,'\u0e33').replace(/\u0e40\u0e40/g,'\u0e41')},
  lc(n){return this.fix(n).toLowerCase().replace(/\s+/g,'')},
  load(){this.d=this.read();let ch=0;for(const o of Object.keys(this.d.u)){const u=this.d.u[o],l=this.lc(u.n);if(l==o)continue;ch=1;u.sl=u.sl||o;if(!this.d.u[l]){this.d.u[l]=u;try{const s=localStorage['bualf_p:'+o];if(s){localStorage['bualf_p:'+l]=s;localStorage.removeItem('bualf_p:'+o)}}catch(e){}}delete this.d.u[o];if(this.d.cur==o)this.d.cur=l}if(!this.d.u[this.d.cur])this.d.cur='';if(ch)try{localStorage.bualf_acc=JSON.stringify(this.d)}catch(e){}},
  // another open tab may have added accounts: keep them
  save(){const s=this.read(),c=this.d.cur;this.d.u={...this.d.u,...s.u,...(c?{[c]:this.d.u[c]}:{})};try{localStorage.bualf_acc=JSON.stringify(this.d);return 1}catch(e){return 0}},
  get cur(){return this.d.cur},get name(){return this.cur?this.d.u[this.cur].n:''},slot(l=this.cur){return l?'bualf_p:'+l:'bualf_p'},
  async hash(sl,pw){const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(pw),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('bualf|'+sl),iterations:120000},k,256);return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')},
  pw(s){return this.fix(s).trim()},
  async match(l,u,raw){const s=u.sl||l;for(const w of new Set([this.pw(raw),raw]))if(await this.hash(s,w)==u.h)return true;return false},
  // progress made before signing up moves into the new account
  open(n,h,o={}){const l=this.lc(n),old=this.d.u[l]||{};PRO.save();const had=!!localStorage['bualf_p:'+l];if(o.sv)localStorage['bualf_p:'+l]=o.sv;else if(!had&&!this.cur){localStorage['bualf_p:'+l]=JSON.stringify(PRO.d);localStorage.removeItem('bualf_p')}this.d.u[l]={...old,n:old.n||n,h:h||old.h,...(o.k?{k:o.k}:{}),...(o.at?{at:o.at}:{})};if(h)delete this.d.u[l].sl;this.d.cur=l;SYNC.ready=o.at?1:0;const ok=this.save();cfg.nick=this.name;save();PRO.load();return ok},
  async reg(n,raw){n=NET.clean(this.fix(n));const l=this.lc(n),w=this.pw(raw);if(l.length<2)return'ชื่อต้องยาวอย่างน้อย 2 ตัว';this.d.u={...this.d.u,...this.read().u};const u=this.d.u[l];if(u)return await this.match(l,u,raw)?this.login(n,raw):'ชื่อนี้สมัครไว้แล้วในเครื่องนี้ แต่รหัสไม่ตรง';if(w.length<6)return'รหัสต้องยาวอย่างน้อย 6 ตัว';const h=await this.hash(l,w);
    if(WORLD.url){const j=await WORLD.raw('reg',{n,h,uid:PRO.d.uid,key:PRO.d.key,sv:JSON.stringify(PRO.d)});if(!j)return'ต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง';if(j.err)return j.err=='taken'?'ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่น':'สมัครไม่สำเร็จ ลองใหม่อีกครั้ง';this.open(n,h);return''}
    if(!SYNC.ok()){this.open(n,h);return''}const k=await SYNC.keys(l,w),r=await SYNC.pull(k);if(r.mv)return'ชื่อกับรหัสคู่นี้เคยใช้แล้ว ลองรหัสอื่น';if(r.sv){this.open(n,h,{sv:r.sv,k,at:r.at});return''}this.open(n,h,{k});SYNC.ready=r.none?1:0;SYNC.dirty=1;const c=await SYNC.flush();if(!c)setTimeout(()=>toast('สมัครแล้ว แต่ยังบันทึกออนไลน์ไม่ได้ เกมจะลองใหม่เอง'),2800);return''},
  async login(n,raw){n=NET.clean(this.fix(n));const l=this.lc(n),w=this.pw(raw);if(!l||!w)return'ใส่ชื่อกับรหัสก่อน';this.d.u={...this.d.u,...this.read().u};const u=this.d.u[l],good=!!u&&await this.match(l,u,raw);
    if(WORLD.url){const h=await this.hash(l,w),j=await WORLD.raw('login',{n,h});if(j&&j.sv){this.open(j.n,h,{sv:j.sv});return''}if(j&&j.err=='pass')return'รหัสไม่ถูกต้อง';if(j&&j.err=='slow')return'ลองผิดหลายครั้งเกินไป รอสัก 10 นาที';if(!good)return j?'ไม่พบชื่อนี้ สมัครใหม่ได้เลย':'ต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง';let sv={};try{sv=JSON.parse(localStorage['bualf_p:'+l])}catch(e){}if(j)await WORLD.raw('reg',{n:u.n,h,uid:sv.uid,key:sv.key,sv:JSON.stringify(sv)});this.open(u.n);return''}
    if(!SYNC.ok()){if(!u)return'ไม่พบชื่อนี้ในเครื่องนี้';if(!good)return'รหัสไม่ถูกต้อง';this.open(u.n);return''}
    const k=await SYNC.keys(l,w);if(good){const r=await Promise.race([SYNC.pull(k),new Promise(y=>setTimeout(y,3500))]).catch(()=>0);if(r&&r.mv)return'รหัสนี้ถูกเปลี่ยนไปแล้ว ใช้รหัสใหม่';this.open(u.n,'',{k});await Promise.race([SYNC.start(),new Promise(y=>setTimeout(y,3500))]);return''}
    const r=await SYNC.pull(k);if(r.mv)return'รหัสนี้ถูกเปลี่ยนไปแล้ว ใช้รหัสใหม่';if(r.sv){this.open(n,await this.hash(l,w),{sv:r.sv,k,at:r.at});return''}if(u)return'รหัสไม่ถูกต้อง';if(r.off)return'ต่ออินเทอร์เน็ตไม่ได้ เลยหาบัญชีไม่เจอ ลองใหม่อีกครั้ง';return'ไม่เจอบัญชีนี้ ชื่อหรือรหัสอาจไม่ตรง ถ้าสมัครไว้ก่อนวันนี้ ให้เปิดเกมในแอปหรือเบราว์เซอร์ที่สมัคร แล้วล็อกอินที่นั่นหนึ่งครั้งก่อน'},
  async out(){PRO.save();WORLD.cloud(1);if(SYNC.me()&&SYNC.dirty)await Promise.race([SYNC.flush(),new Promise(y=>setTimeout(y,5000))]);PRO.save=PRO.later=()=>{};this.d.cur='';this.save();FR.stop();location.href=location.pathname}
};ACC.load();
const PRO={d:null,def(){return{v:1,uid:'',key:'',ch:['lian','heng'],sk:{},use:{},rk:[],fl:0,star:{},gold:600,rice:600,jade:10,fr:{},wins:0,sec:0,city:null,seen:{}}},
  load(){let d=null;try{d=JSON.parse(localStorage[ACC.slot()]||'null')}catch(e){}this.d=Object.assign(this.def(),d&&d.v?d:{});this.gd={};if(d&&d.v&&d.gold===null){this.d.gold=100000;setTimeout(()=>toast('ทองที่หายเพราะบั๊กโหมด 2v2 คืนให้ 100,000 แล้ว'),6000)}this.pure();this.d.ch=this.d.ch.filter(c=>!GONE[c]);if(GONE[cfg.foe])cfg.foe='';if(cfg.t2)cfg.t2=cfg.t2.map(c=>GONE[c]?'':c);const h=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');this.sg=this.sig();if(!this.d.uid){this.d.uid=h(8);this.d.key=h(16);this.save()}if(!this.has(cfg.me))cfg.me='lian'},
  sig(){const{t,sec,day,...o}=this.d;return JSON.stringify(o)},
  // a purse is always a number: a bad sum falls back to the last good one
  pure(){const d=this.d,o=this.gd||(this.gd={});for(const k of['gold','rice','jade'])if(Number.isFinite(d[k]))o[k]=d[k];else d[k]=o[k]||0},
  save(){clearTimeout(this.sv);this.sv=0;this.pure();const s=this.sig(),ch=s!==this.sg;if(ch){this.sg=s;this.d.t=Date.now()}try{localStorage[ACC.slot()]=JSON.stringify(this.d)}catch(e){}if(this.rdy){WORLD.cloud();if(ch)SYNC.touch()}},later(){if(!this.sv)this.sv=setTimeout(()=>this.save(),1500)},
  has(c){return this.d.ch.includes(c)},
  own(c,i){return i==0||i<5&&(this.d.sk[c]||[]).includes(i)||i==13&&((this.d.tr||{})[c]||0)>4||i>=5&&this.d.rk.includes(['win','city','time','story','s1','s2','s3','week'][i-5])},
  idx(c){const i=this.d.use[c]||0;return this.own(c,i)?i:0},skinOf(c){return SKINS[c][this.idx(c)]},
  wear(c,i){if(this.own(c,i)){this.d.use[c]=i;this.save()}},
  // returns what is new, for the reward card
  unlock(F){const o=[];if(F.ch&&!this.has(F.ch)){this.d.ch.push(F.ch);o.push({t:'ch',c:F.ch,n:INFO[F.ch].n,s:'ตัวละครใหม่'})}if(F.sk&&!this.own(...F.sk)){(this.d.sk[F.sk[0]]=this.d.sk[F.sk[0]]||[]).push(F.sk[1]);o.push({t:'sk',c:F.sk[0],i:F.sk[1],n:SKINS[F.sk[0]][F.sk[1]].n,s:'สกินใหม่ของ'+INFO[F.sk[0]].n})}this.save();return o},
  rank(k){if(!this.d.rk.includes(k)){this.d.rk.push(k);this.save();return 1}return 0},
  // tower-only strength from the shrine; duels never use it
  boost(){const l=this.d.city&&this.d.city.b?Math.max(0,...this.d.city.b.filter(b=>b.t=='shrine').map(b=>b.l)):0;return{hp:1+l*.06,dmg:1+l*.05,l}}
};
const floorFor=c=>+Object.keys(UNLOCK_CH).find(k=>UNLOCK_CH[k]==c),floorSk=(c,i)=>+Object.keys(UNLOCK_SK).find(k=>UNLOCK_SK[k][0]==c&&UNLOCK_SK[k][1]==i);
const foePick=()=>{const l=ORDER.filter(c=>c!=cfg.me&&(!SOLO_[c]&&(c!='hua'&&c!='lubu'&&c!='zhao'||PRO.has(c))));return cfg.foe&&cfg.foe!=cfg.me&&INFO[cfg.foe]?cfg.foe:l[Math.floor(R(l.length))]};
const nf=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e4?(n/1e3).toFixed(1)+'K':String(Math.floor(n));
const dur=s=>{s=Math.max(0,Math.ceil(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h} ชม. ${m} น.`:m?`${m} น. ${s%60} วิ`:`${s} วิ`};
