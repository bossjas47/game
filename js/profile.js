// What the player owns. Kept in this browser; the world server keeps a copy when it is open.
// Accounts on this device. The password itself is never kept, only a slow one-way hash of it.
const ACC={d:{cur:'',u:{}},guest:0,load(){try{const j=JSON.parse(localStorage.bualf_acc||'null');if(j&&j.u)this.d=j}catch(e){}if(!this.d.u[this.d.cur])this.d.cur=''},save(){try{localStorage.bualf_acc=JSON.stringify(this.d);return 1}catch(e){return 0}},
  get cur(){return this.d.cur},get name(){return this.cur?this.d.u[this.cur].n:''},slot(l=this.cur){return l?'bualf_p:'+l:'bualf_p'},lc(n){return n.toLowerCase().replace(/\s+/g,'')},
  async hash(n,pw){const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(pw),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('bualf|'+this.lc(n)),iterations:120000},k,256);return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')},
  // progress made before signing up moves into the new account
  open(n,h,sv){const l=this.lc(n);PRO.save();const had=!!localStorage['bualf_p:'+l];if(sv)localStorage['bualf_p:'+l]=sv;else if(!had&&!this.cur){localStorage['bualf_p:'+l]=JSON.stringify(PRO.d);localStorage.removeItem('bualf_p')}this.d.u[l]={n,h};this.d.cur=l;const ok=this.save();cfg.nick=n;save();PRO.load();return ok},
  async reg(n,pw){n=NET.clean(n);const l=this.lc(n);if(l.length<2)return'ชื่อต้องยาวอย่างน้อย 2 ตัว';if(String(pw).length<4)return'รหัสต้องยาวอย่างน้อย 4 ตัว';if(this.d.u[l])return'ชื่อนี้มีในเครื่องแล้ว กดเข้าสู่ระบบได้เลย';const h=await this.hash(n,pw);if(WORLD.url){const j=await WORLD.raw('reg',{n,h,uid:PRO.d.uid,key:PRO.d.key,sv:JSON.stringify(PRO.d)});if(!j)return'ต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง';if(j.err)return j.err=='taken'?'ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่น':'สมัครไม่สำเร็จ ลองใหม่อีกครั้ง'}this.open(n,h);return''},
  async login(n,pw){n=NET.clean(n);const l=this.lc(n),u=this.d.u[l],h=await this.hash(n,pw);if(WORLD.url){const j=await WORLD.raw('login',{n,h});if(j&&j.sv){this.open(j.n,h,j.sv);return''}if(j&&j.err=='pass')return'รหัสไม่ถูกต้อง';if(j&&j.err=='slow')return'ลองผิดหลายครั้งเกินไป รอสัก 10 นาที';if(j&&j.err=='none'&&u&&u.h==h){let sv={};try{sv=JSON.parse(localStorage['bualf_p:'+l])}catch(e){}await WORLD.raw('reg',{n:u.n,h,uid:sv.uid,key:sv.key,sv:JSON.stringify(sv)})}}if(!u)return WORLD.url?'ไม่พบชื่อนี้ สมัครใหม่ได้เลย':'ไม่พบชื่อนี้ในเครื่องนี้ สมัครใหม่ได้เลย';if(u.h!=h)return'รหัสไม่ถูกต้อง';this.open(u.n,h);return''},
  out(){PRO.save();WORLD.cloud(1);PRO.save=PRO.later=()=>{};this.d.cur='';this.save();FR.stop();location.href=location.pathname}
};ACC.load();
const PRO={d:null,def(){return{v:1,uid:'',key:'',ch:['lian','heng'],sk:{},use:{},rk:[],fl:0,star:{},gold:600,rice:600,jade:10,fr:{},wins:0,sec:0,city:null,seen:{}}},
  load(){let d=null;try{d=JSON.parse(localStorage[ACC.slot()]||'null')}catch(e){}this.d=Object.assign(this.def(),d&&d.v?d:{});const h=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');if(!this.d.uid){this.d.uid=h(8);this.d.key=h(16);this.save()}if(!this.has(cfg.me))cfg.me='lian'},
  save(){clearTimeout(this.sv);this.sv=0;this.d.t=Date.now();try{localStorage[ACC.slot()]=JSON.stringify(this.d)}catch(e){}if(this.rdy)WORLD.cloud()},later(){if(!this.sv)this.sv=setTimeout(()=>this.save(),1500)},
  has(c){return this.d.ch.includes(c)},
  own(c,i){return i==0||i<5&&(this.d.sk[c]||[]).includes(i)||i>=5&&this.d.rk.includes(['win','city','time'][i-5])},
  idx(c){const i=this.d.use[c]||0;return this.own(c,i)?i:0},skinOf(c){return SKINS[c][this.idx(c)]},
  wear(c,i){if(this.own(c,i)){this.d.use[c]=i;this.save()}},
  // returns what is new, for the reward card
  unlock(F){const o=[];if(F.ch&&!this.has(F.ch)){this.d.ch.push(F.ch);o.push({t:'ch',c:F.ch,n:INFO[F.ch].n,s:'ตัวละครใหม่'})}if(F.sk&&!this.own(...F.sk)){(this.d.sk[F.sk[0]]=this.d.sk[F.sk[0]]||[]).push(F.sk[1]);o.push({t:'sk',c:F.sk[0],i:F.sk[1],n:SKINS[F.sk[0]][F.sk[1]].n,s:'สกินใหม่ของ'+INFO[F.sk[0]].n})}this.save();return o},
  rank(k){if(!this.d.rk.includes(k)){this.d.rk.push(k);this.save();return 1}return 0},
  // tower-only strength from the shrine; duels never use it
  boost(){const l=this.d.city&&this.d.city.b?Math.max(0,...this.d.city.b.filter(b=>b.t=='shrine').map(b=>b.l)):0;return{hp:1+l*.06,dmg:1+l*.05,l}}
};
const floorFor=c=>+Object.keys(UNLOCK_CH).find(k=>UNLOCK_CH[k]==c),floorSk=(c,i)=>+Object.keys(UNLOCK_SK).find(k=>UNLOCK_SK[k][0]==c&&UNLOCK_SK[k][1]==i);
const foePick=()=>{const l=ORDER.filter(c=>c!=cfg.me);return cfg.foe&&cfg.foe!=cfg.me&&INFO[cfg.foe]?cfg.foe:l[Math.floor(R(l.length))]};
const nf=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e4?(n/1e3).toFixed(1)+'K':String(Math.floor(n));
const dur=s=>{s=Math.max(0,Math.ceil(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h} ชม. ${m} น.`:m?`${m} น. ${s%60} วิ`:`${s} วิ`};
