// Looks after slow phones: measures every second of play and quietly takes weight off, or gives it back.
// Also decides which piece of music belongs where.
// phones: what nobody misses in a fight is off from the start
const LEAN=matchMedia('(pointer:coarse)').matches;
const AUTO={L:0,W:[],bad:0,good:0,up:{},hold:0,
  N:['เต็ม','ลดนิดหน่อย','ประหยัด','ประหยัดสุด','ประหยัดสุด'],
  get on(){return cfg.au!==0},
  // the picture stays sharp: first the sparks go (1), then the glow pass (2), then the drawn shadows (3), and only then a few pixels and a steady 30 (4)
  set(L,why){L=clamp(L,0,4);if(L==this.L)return;const o=this.L;this.L=L;cfg.al=L;save();GFX.lo=L;this.pr();TOON.far();this.sh();if(re.shadowMap)re.shadowMap.needsUpdate=true;this.hold=1.6;this.W=[];if(L>o&&why&&!this.told){this.told=1;toast('เครื่องเริ่มหน่วง ลดเอฟเฟกต์ให้แล้ว ปรับเองได้ที่ปุ่มตั้งค่า')}},
  pr(){const d=devicePixelRatio||1,b=(LEAN?[Math.min(d,1.1),Math.min(d,1.6),Math.min(d,2)]:[Math.min(d,1)*.85,Math.min(d,1.75),Math.min(d,2.25)])[GFX.q];const v=Math.max(Math.min(d,1.1),b*[1,1,.94,.88,.82][this.L]);if(Math.abs(v-pr)>.01&&!REP.on){pr=v;size()}},
  // shadows are switched off by shrinking what the lamp sees, so no shader has to be rebuilt in the middle of a fight
  sh(){const off=this.L>2,c=KL.shadow.camera,k=off?.001:1;KL.castShadow=GFX.q>0&&!TOON.lp;if(c.k_!==k){c.k_=k;c.left=-6*k;c.right=6*k;c.top=5*k;c.bottom=-3*k;c.updateProjectionMatrix();re.shadowMap.needsUpdate=true}},
  // a short heavy moment: hold back sparks at once, give them back at once, leave the picture alone
  k:1,e:0,now_(raw){const t=PACE.ms(),m=Math.min(raw*1000,t*4);this.e=lerp(this.e||t,m,.14);this.k=clamp(1-(this.e/t-1.12)*1.6,.2,1)},
  lim(){return PACE.ms()*1.3},
  tick(raw){this.now_(raw);if(!this.on||raw>.25||document.hidden||REP.on||CUT.on||paused||GFX.lo&&G.state=='title'&&!MV.on&&!CITY.on){this.W=[];return}if(this.hold>0){this.hold-=raw;return}const W=this.W;W.push(raw*1000);if(W.length<48)return;const s=W.slice().sort((a,b)=>a-b),m=s[24],w=s[42];this.W=[];const L=this.L,lim=this.lim();
    // two bad seconds in a row, not one hiccup
    if(m>lim||w>lim*1.6){this.good=0;if(++this.bad>=(m>lim*1.6?1:2)){this.bad=0;this.up[L]=(this.up[L]||0)+1;this.set(L+(m>lim*1.8&&L<2?2:1),1)}return}
    this.bad=Math.max(0,this.bad-1);
    // plenty of room for a long while, and between fights only: try the next step up. A step that failed twice is left alone
    if(L&&m<PACE.ms()*1.1&&w<PACE.ms()*1.25){if(++this.good>25&&G.state!='play'&&(this.up[L-1]||0)<2){this.good=0;this.set(L-1)}}else this.good=0},
  // every shader is prepared before it is needed, so the first blow of a fight never stutters
  comp(){try{re.compile(sc,cam)}catch(e){}},
  // a first guess from the graphics chip, so a weak phone starts light instead of stuttering its way down
  guess(){let n='';try{const g=re.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');n=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER))}catch(e){}this.gpu=n;return this.rate(n,navigator.deviceMemory||0,navigator.hardwareConcurrency||0,matchMedia('(pointer:coarse)').matches)},
  rate(n,mem,cpu,touch){if(!touch||/swiftshader|llvmpipe|softpipe/i.test(n))return 0;let L=-1,m;
    if(/apple/i.test(n))L=0;else if(m=n.match(/adreno\D*(\d{3})/i)){const v=+m[1];L=v<506?3:v<=612?2:v<630?1:v>=700&&v<=713?2:v==720||v==722?1:0}
    else if(/immortalis|xclipse/i.test(n))L=0;else if(m=n.match(/mali-g(\d+)/i)){const v=+m[1];L=v==31?3:v==51||v==52||v==57?2:v==68||v==71||v==72||v==76||v==610||v==615?1:0}else if(/mali/i.test(n))L=3;else if(/powervr/i.test(n))L=/ge8|sgx|g6\d/i.test(n)?3:2;
    if(L<0)L=mem&&mem<=3||cpu&&cpu<=4?2:mem&&mem<=4?1:0;else if(mem&&mem<=2)L=Math.max(L,2);return L},
  // the first resize needs every script in place, so a saved level waits for the page
  start(){GFX.lo=0;if(cfg.av!==4){cfg.av=4;cfg.al=this.on?this.guess():0;save()}re.debug.checkShaderErrors=false;setTimeout(()=>this.comp(),50);const l=cfg.al;if(this.on&&l)addEventListener('load',()=>{if(!this.L)this.set(l)},{once:true})}
};
{const a=GFX.apply,r=GFX.render,s=GFX.sheet,g=GFX.set;
 GFX.apply=function(q,f){a.call(this,q,f);TOON.far();AUTO.sh();if(AUTO.L)AUTO.pr()};
 let n=0,ls=null;GFX.render=function(S,c,k){const L=this.lo|0;if(KL.castShadow&&L<3&&(L||this.q<2||S!==sc)){re.shadowMap.autoUpdate=false;const e=S!==sc?4:L>1?3:2;if(++n%e==0||S!==ls)re.shadowMap.needsUpdate=true}else re.shadowMap.autoUpdate=L<3;ls=S;if(L>1){re.render(S,c);return}r.call(this,S,c,k)};
 GFX.set=function(k,v){if(k=='a'){cfg.au=v;if(!v)AUTO.set(0);AUTO.up={};save();this.sheet();return}if(k=='q'){AUTO.up={};AUTO.set(0);AUTO.told=0}g.call(this,k,v)};
 GFX.sheet=function(){s.call(this);const h=$$('#sheet h3')[1];if(!h)return;h.insertAdjacentHTML('beforebegin',`<h3>ปรับเองเมื่อเครื่องหน่วง</h3><div class="tb"><button data-gx="a,0" aria-pressed="${!AUTO.on}">ปิด</button><button data-gx="a,1" aria-pressed="${AUTO.on}">เปิด</button></div><p class="note">${AUTO.on?`ตอนนี้: ${AUTO.N[AUTO.L]}${AUTO.L?' เกมลดภาพให้เพราะเครื่องไม่ทัน พอลื่นแล้วจะคืนให้เอง':' เครื่องไหว ใช้ภาพเต็มตามที่ตั้ง'}`:'ปิดอยู่ ถ้าร่างมังกรหรืออันติทำให้กระตุก ลองเปิด'}</p>`)};
 const F=Fx.prototype,e=F.em;F.em=function(...q){const L=GFX.lo|0,p=[1,.75,.5,.36,.32][L]*AUTO.k;if(p<1&&Math.random()>p)return;e.apply(this,q)};
 // the biggest shows get a lighter version: fewer copies at once
 const x=G.gfx;G.gfx=function(k,X,y,f,s,d,R_,z){const L=GFX.lo|0;if((L>1||AUTO.k<.6)&&z<-1.2)return;if(L>2&&(k=='l_wv'||k=='wv'||k=='y_wv')&&(this.wvT||0)>performance.now()-90)return;if(/wv$/.test(k))this.wvT=performance.now();x.call(this,k,X,y,f,s,d,R_,z)};
 const fr=GFX.ghost;GFX.ghost=function(f){if((this.lo|0)>1||AUTO.k<.7)return;fr.call(this,f)};
 AUTO.start()}
// ---- music
{const M={fire:'battle4',pond:'battle3',dawn:'battle5',sea:'battle5',volcano:'battle4',peach:'battle3',moon:'battle3',hell:'battle4',heaven:'battle5'};MAPS.forEach(m=>{if(M[m.id])m.music=M[m.id]});
 const f=Fighter.prototype,s=f.setForm;f.setForm=function(k){const o=this.form;s.call(this,k);if(k&&!o&&this.form&&G.state=='play'&&!REP.on)SND.music('lubu')}}
// ---- speech for the fighters on stage is unpacked while they walk in
{const s=G.startMatch;G.startMatch=function(...a){const r=s.apply(this,a);setTimeout(()=>SND.cast(G.f||[]),120);return r};const c=CUT.next;CUT.next=function(f){if(f&&this.S&&this.S.l)SND.ready(this.S.l.map(q=>q.k).filter(Boolean).slice(0,60));return c.call(this,f)}}

if(LEAN){
 const F=Fx.prototype;
 // a lighter shadow: a smaller picture is enough at this size
 const A=GFX.apply;GFX.apply=function(q,f){A.call(this,q,f);if(q<2&&KL.shadow.mapSize.x>768){KL.shadow.mapSize.set(768,768);if(KL.shadow.map){KL.shadow.map.dispose();KL.shadow.map=null}}};
 const e=F.em;let k=0;F.em=function(p,o){if(this.q<2&&(p===this.puff||p===this.rock||p===this.spark)&&(k=(k+1)%3)==0)return;e.call(this,p,o)}}
// ---- faces follow the fight: shouting, wincing, smiling, talking; the head keeps its eyes on the other one
if(TOON.lp){const D=Fighter.prototype.draw,V=SND.voice;
 Fighter.prototype.draw=function(dt,rt){const r=this.rig;if(r){const s=this.st,o=this.o,M=this.m,now=performance.now();let e='n';
   if(CUT.on)e=this.talk?'t':0;else if(s=='hurt'||s=='air'||s=='down'||s=='ko'||this.dead||this.hp<=0)e='h';else if(G.cine&&G.cine.f===this)e=G.cine.t>.35?'a':'n';else if(s=='atk'&&M)e=/^(l1|l2|ct|cs)$/.test(this.mn)?(this.tkT||0)>now?'a':'n':this.t<M.dur*.8?'a':'n';else if((G.state=='result'||G.fin)&&(G.over===this||G.koW===this))e='w';else if((this.tkT||0)>now)e='t';
   r.ex=typeof CHF!='undefined'&&CHF.fz>2.9&&this.id!='chef'?'h':e||'n';let z=0;if(o&&G.state=='play'&&s!='down'&&s!='ko'){const dx=Math.max(.7,Math.abs(o.x-this.x));z=clamp(Math.atan2(o.y+(o.rig?o.rig.sc:1)*1.5-this.y-1.5*r.sc,dx)*.55,-.32,.42)}r.lkz=lerp(r.lkz||0,z,1-Math.exp(-(dt||0)*7))}
  D.call(this,dt,rt)};
 SND.voice=function(k,ch){const d=V.apply(this,arguments);if(d&&G.f&&typeof k=='string'&&k[0]!='n')for(const f of G.f)if(f&&f.i&&f.i.v&&k.startsWith(f.i.v)&&(ch===undefined||ch===f.id||/^[AB]$/.test(ch)||G.f.length<3)){f.tkT=performance.now()+d*1000;break}return d}}
