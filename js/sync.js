// Accounts that work on any device: the save is encrypted with the password and kept on several public relays (Nostr, NIP-78).
// Only name + password can find it or open it; the relays see scrambled bytes. Nothing here needs a server of our own.
// Our own server. It keeps everything the game writes and turns away numbers that cannot be true (see server/rules.js).
// Empty: not opened yet, and the public relays carry the game alone.
const HOME_URL='';
const SYNC={H:window.HOME_TEST||HOME_URL,hd:0,R:window.RELAYS||['wss://relay.damus.io','wss://nos.lol','wss://relay.primal.net','wss://nostr.mom','wss://offchain.pub'],ct:0,at:0,ready:0,dirty:0,
  hex:b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join(''),un:h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16)),
  ok(){return!!(window.SCH&&window.WebSocket&&window.crypto&&crypto.subtle)},
  async keys(l,pw){const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(pw.normalize('NFKC')),'PBKDF2',false,['deriveBits']),b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('bualf-sync|'+l),iterations:400000},k,512));return{sk:this.hex(b.slice(0,32)),ek:this.hex(b.slice(32))}},
  async pipe(b,S){const s=new Blob([b]).stream().pipeThrough(S);return new Uint8Array(await new Response(s).arrayBuffer())},
  aes(k){return crypto.subtle.importKey('raw',this.un(k.ek),'AES-GCM',false,['encrypt','decrypt'])},
  async seal(k,txt){let b=new TextEncoder().encode(txt),z=0;if(window.CompressionStream){b=await this.pipe(b,new CompressionStream('gzip'));z=1}const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await this.aes(k),b)),o=new Uint8Array(13+c.length);o[0]=z;o.set(iv,1);o.set(c,13);let s='';for(let i=0;i<o.length;i+=8192)s+=String.fromCharCode(...o.subarray(i,i+8192));return btoa(s)},
  async unseal(k,s){const o=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),b=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.slice(1,13)},await this.aes(k),o.slice(13)));return new TextDecoder().decode(o[0]?await this.pipe(b,new DecompressionStream('gzip')):b)},
  pub(k){return this.hex(SCH.getPublicKey(this.un(k.sk)))},
  async event(k,content,at,d='bualf-save'){const e={pubkey:this.pub(k),created_at:at,kind:30078,tags:[['d',d]],content},id=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([0,e.pubkey,e.created_at,e.kind,e.tags,e.content]))));e.id=this.hex(id);e.sig=this.hex(SCH.sign(id,this.un(k.sk)));return e},
  // ask every relay at once; f(send, message) returns something when that relay is finished
  // With a server of our own: boards, guilds and chat are read from it alone, so nobody can slip a false record in through a public relay.
  // Saves are kept in both places. If our server cannot be reached the public relays take over until it is back.
  home(){return!!this.H&&Date.now()>this.hd},L(){return this.home()?[this.H]:this.R},
  async each(open,msg,ms=8000,all){if(!this.home())return this.many(this.R,open,msg,ms);if(all||open[0]=='EVENT'&&!/"bualf-(rk|ld|wk|wb|gw)1-/.test(JSON.stringify(open[1].tags)))return this.many([this.H,...this.R],open,msg,ms);const L=await this.many([this.H],open,msg,ms);if(!/^(net|time|ws|closed)$/.test(L[0].err||''))return L;this.hd=Date.now()+60000;return this.many(this.R,open,msg,ms)},
  many(U,open,msg,ms){let good=0;const all=[];return Promise.all(U.map(u=>new Promise(y=>{let w,dn=0;const end=v=>{if(dn)return;dn=1;clearTimeout(t);if(!v.err&&++good==3&&u!==this.H)setTimeout(()=>all.forEach(f=>f({err:'late'})),1200);try{w&&w.close()}catch(e){}y({u,...v})},t=setTimeout(()=>end({err:'time'}),ms);all.push(end);try{w=new WebSocket(u)}catch(e){end({err:'ws'});return}w.onopen=()=>w.send(JSON.stringify(open));w.onerror=()=>end({err:'net'});w.onclose=()=>end({err:'closed'});const st={};w.onmessage=m=>{let j;try{j=JSON.parse(m.data)}catch(e){return}if(j[0]=='NOW'){this.clock(+j[1]);return}const r=msg(j,st);if(r)end(r)}})))},
  // newest save, or {none:1}, or {off:1} when no relay could be reached
  async pull(k,d='bualf-save'){const id='q'+Math.random().toString(36).slice(2,8),pk=this.pub(k);const L=await this.each(['REQ',id,{kinds:[30078],authors:[pk],'#d':[d],limit:1}],(j,s)=>{if(j[0]=='EVENT'&&j[1]==id&&j[2]&&j[2].pubkey==pk)s.e=j[2];if(j[0]=='EOSE')return{e:s.e||null};if(j[0]=='CLOSED')return s.e?{e:s.e}:{err:'refused'}},8000,1);this.last=L;this.carry(L);const up=L.filter(r=>!r.err);for(const r of up.filter(r=>r.e).sort((a,b)=>b.e.created_at-a.e.created_at)){try{const sv=await this.unseal(k,r.e.content),j=JSON.parse(sv);if(j.mv)return{mv:1,at:r.e.created_at};return{sv,at:r.e.created_at}}catch(e){}}return up.length?{none:1,n:up.length}:{off:1}},
  // a wrong clock on the phone would spoil every record: take the time from the server
  clock(t){if(t>1.7e12){const d=t-Date.now();WORLD.skew=Math.abs(d)>20000?d:0}},
  // accounts made before our server opened: their newest save moves in by itself
  carry(L){const h=L.find(r=>r.u===this.H);if(!h||h.err)return;const b=L.filter(r=>r.e).sort((a,b)=>b.e.created_at-a.e.created_at)[0];if(b&&(!h.e||h.e.created_at<b.e.created_at))this.many([this.H],['EVENT',b.e],j=>j[0]=='OK'?{ok:1}:null,8000).catch(()=>{})},
  async push(k,sv,at,d){const e=await this.event(k,await this.seal(k,sv),at,d),L=await this.each(['EVENT',e],j=>j[0]=='OK'&&j[1]==e.id?(j[2]?{ok:1}:{err:String(j[3])}):null,8000,1);this.last=L;return L.filter(r=>r.ok).length},
  // ---- the signed-in account
  me(){const u=ACC.cur&&ACC.d.u[ACC.cur];return u&&u.k&&this.ok()?u:null},
  mark(at){const u=this.me();if(u){u.at=at;ACC.save()}},
  // the password was changed on another device: this one has to sign in again with the new one
  moved(){const u=this.me();if(!u)return;clearTimeout(this.tm);this.tm=0;this.dirty=0;delete u.k;delete u.h;ACC.save();toast('รหัสบัญชีถูกเปลี่ยนแล้ว เข้าสู่ระบบใหม่ด้วยรหัสใหม่');if(G.state=='title'&&!CITY.on)logScr(hub)},
  // called on every local save; uploads are spaced out
  touch(){if(!this.me())return;this.dirty=1;if(!this.tm)this.tm=setTimeout(()=>{this.tm=0;this.flush()},Math.max(6000,90000-(Date.now()-this.ct)))},
  async flush(){const u=this.me();if(!u||!this.dirty||this.busy)return 0;if(!this.ready){await this.start();if(!this.ready)return 0}this.busy=1;this.dirty=0;const at=Math.max(Math.floor(Date.now()/1000),(u.at||0)+1),sv=JSON.stringify(PRO.d);let n=0;try{n=await this.push(u.k,sv,at)}catch(e){}this.busy=0;this.ct=Date.now();if(n)this.mark(at);else{this.dirty=1;this.touch()}this.n=n;return n},
  // bring in a newer save made on another device
  async start(){const u=this.me();if(!u)return;let r;try{r=await this.pull(u.k)}catch(e){return}if(!r||r.off||this.me()!==u)return;if(r.mv){this.moved();return}if(r.sv&&r.at>(u.at||0)){const j=JSON.parse(r.sv);if((j.t||0)>(PRO.d.t||0)){localStorage[ACC.slot()]=r.sv;this.mark(r.at);PRO.load();this.ready=1;sel();if($('#app').dataset.s=='hub')hub();FR.start();return}this.mark(r.at)}this.ready=1;if(r.none||(PRO.d.t||0)/1000>r.at){this.dirty=1;this.touch()}}
};
document.addEventListener('visibilitychange',()=>{if(!SYNC.me())return;if(document.hidden){SYNC.hid=Date.now();clearTimeout(SYNC.tm);SYNC.tm=0;SYNC.flush()}else if(SYNC.dirty)SYNC.touch();else if(Date.now()-(SYNC.hid||0)>60000&&G.state=='title'&&!CITY.on)SYNC.start()});
