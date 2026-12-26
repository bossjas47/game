// How the game really runs and who really wins, sent without a name, an account or anything that points at a person.
// Each visit signs with a throwaway key, so two visits cannot be tied together. Off in the settings = nothing is sent. stats.html adds it all up.
const STAT={K:'lotushavoc-st1-',f:[],m:[],e:{},h:null,last:'',at:0,n:0,
 on(){return cfg.st!==0&&SYNC.ok()&&!window.claude&&(location.hostname!='localhost'||!!window.RELAYS)},
 // which kind of machine this is, coarse on purpose
 dev(){if(this.d)return this.d;let g='';try{const x=re.getContext(),q=x.getExtension('WEBGL_debug_renderer_info');g=String(x.getParameter(q?q.UNMASKED_RENDERER_WEBGL:x.RENDERER)||'')}catch(e){}g=g.replace(/^ANGLE \((.*)\)$/,'$1').replace(/\(TM\)|\(R\)|Direct3D.*|OpenGL ES [\d.]+.*|vs_\S+.*|0x\w+/g,'').replace(/^[^,]+, /,'').replace(/[,\s]+/g,' ').trim().slice(0,40);const u=navigator.userAgent,o=APP.ios?'iOS':/Android/.test(u)?'Android '+((u.match(/Android (\d+)/)||[])[1]||''):/Windows/.test(u)?'Windows':/Mac/.test(u)?'Mac':/CrOS/.test(u)?'ChromeOS':/Linux/.test(u)?'Linux':'อื่นๆ';
  return this.d={o:o.trim(),g,r:navigator.deviceMemory||0,c:navigator.hardwareConcurrency||0,w:Math.round(Math.min(screen.width,screen.height)*(devicePixelRatio||1)/40)*40,a:APP.apk?2:APP.on?1:0}},
 mode(){return CO.on?'co':G.tw?'tw':G.tm?G.tm.raid?'rd':'tm':NET.on?'net':G.gh?'gh':G.train?'tr':'b'+(G.lv|0)},
 // frame times, only while a fight is on screen
 tick(){const n=performance.now(),d=n-(this.p||0);this.p=n;if(G.state!='play'||paused||document.hidden||d>900||!this.h&&(this.sk=(this.sk||0)+1)<20)return;const h=this.h||(this.h={n:0,t:0,b:[0,0,0,0,0]});h.n++;h.t+=d;h.b[d<18.5?0:d<26?1:d<37?2:d<70?3:4]++},
 fight(){const h=this.h;this.h=null;this.sk=0;if(!h||h.n<120)return;this.f.push([Math.round(1000*h.n/h.t),Math.round(100*(h.b[3]+h.b[4])/h.n),GFX.q,window.AUTO&&AUTO.on?AUTO.L|0:-1,cfg.fps,this.mode(),map&&MAPS[map.i]?MAPS[map.i].id:'']);if(this.f.length>30)this.f.shift()},
 res(w){try{if(!TN.run&&!NET.wt){const a=G.me,b=a&&a.o;if(a&&b&&!G.tw&&!(G.tm&&G.tm.raid)){const L=G.tm?G.f:[a,b],t=G.tm?1:0;this.m.push([this.mode(),a.id,b.id,(t?w.team==a.team:w===a)?1:0,Math.round(60-G.time),G.round|0,a.god|0,b.god|0]);if(this.m.length>60)this.m.shift()}}this.fight();this.soon()}catch(e){}},
 err(m){m=String(m).replace(/https?:\S+/g,'').slice(0,110);if(Object.keys(this.e).length<6||this.e[m])this.e[m]=(this.e[m]||0)+1},
 soon(){clearTimeout(this.tm);this.tm=setTimeout(()=>this.send(),Math.max(4000,70000-(Date.now()-this.at)))},
 async send(){if(!this.on()||this.busy||!this.f.length&&!this.m.length&&!Object.keys(this.e).length)return 0;const D=DAYH(now()),c=JSON.stringify({v:+(AV.match(/\d+/)||[0])[0],d:this.dev(),f:this.f,m:this.m,e:this.e});if(c==this.last)return 0;this.busy=1;let n=0;
  try{if(!this.k||this.kd!==D){if(this.k){this.f=[];this.m=[];this.e={}}const sk=SYNC.hex(crypto.getRandomValues(new Uint8Array(32)));this.k={sk,pub:SYNC.hex(SCH.getPublicKey(SYNC.un(sk)))};this.kd=D;if(this.last){this.last='';this.busy=0;return 0}}
   const at=Math.max(Math.floor(now()/1000),(this.ca||0)+1),e={pubkey:this.k.pub,created_at:at,kind:30078,tags:[['d',this.K+D],['expiration',String(at+35*86400)]],content:c};e.id=await RANK.h(JSON.stringify([0,e.pubkey,e.created_at,e.kind,e.tags,e.content]));e.sig=SYNC.hex(SCH.sign(SYNC.un(e.id),SYNC.un(this.k.sk)));const L=await SYNC.each(['EVENT',e],j=>j[0]=='OK'&&j[1]==e.id?(j[2]?{ok:1}:{err:1}):null);n=L.filter(r=>r.ok).length;if(n){this.last=c;this.ca=at;this.n=n}}catch(x){}this.at=Date.now();this.busy=0;return n},
 // said once, plainly
 tell(){if(cfg.stt||cfg.st===0||!this.on()||$('#app').dataset.s!='hub'||!$('#sheet').hidden)return;cfg.stt=1;save();toast('เกมเก็บความลื่นกับผลแพ้ชนะแบบไม่ระบุตัวตน ไว้ปรับสมดุล ปิดได้ในตั้งค่า')}};
{const r=result,g=GFX.render,s=GFX.sheet,h=hub;
 result=function(w){STAT.res(w);return r.apply(this,arguments)};
 GFX.render=function(...a){STAT.tick();return g.apply(this,a)};
 hub=function(...a){STAT.fight();const q=h.apply(this,a);if(STAT.f.length)STAT.soon();setTimeout(()=>STAT.tell(),2600);return q};
 GFX.sheet=function(){s.call(this);const e=$('#sheet [data-cx=bug]');if(e)e.parentNode.insertAdjacentHTML('afterend',`<h3>ช่วยพัฒนาเกม</h3><div class="tb"><button data-st="0" aria-pressed="${cfg.st===0}">ไม่ส่ง</button><button data-st="1" aria-pressed="${cfg.st!==0}">ส่ง</button></div><p class="note">ส่งรุ่นชิปภาพ ความลื่น ข้อผิดพลาด และผลแพ้ชนะของแต่ละตัวละคร ไม่มีชื่อ บัญชี หรือข้อความแชต คนอื่นอาจเห็นตัวเลขนี้ได้ แต่ไม่รู้ว่าเป็นของใคร</p>`)};
 $('#app').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;SND.p('ui');cfg.st=+b.dataset.st;save();if(!cfg.st){clearTimeout(STAT.tm);STAT.f=[];STAT.m=[];STAT.e={}}GFX.sheet()});
 addEventListener('error',e=>{if(e.message)STAT.err(e.message+' '+((e.filename||'').split('/').pop()||'').split('?')[0]+':'+(e.lineno||''))});addEventListener('unhandledrejection',e=>STAT.err('promise '+((e.reason&&(e.reason.message||e.reason))||'')));
 document.addEventListener('visibilitychange',()=>{if(document.hidden){STAT.fight();clearTimeout(STAT.tm);STAT.send()}})}
