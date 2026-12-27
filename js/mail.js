// The letter box: news and gifts wait here instead of standing in the doorway. And the page that says who a player is.
const MAIL={
 // letters everybody gets once; `if` decides who
 N:[{id:'ui8',t:'หน้าตาใหม่ทั้งเกม',b:['ล็อบบี้ หน้าเลือกตัวละคร หน้าเปิดศึก และหน้าสรุปผลทำใหม่หมด จบทุกแมตช์มีเกรดบอกฝีมือ ไล่เก็บ S กันได้เลย','ประกาศกับของแจกจะมารวมกันที่กล่องนี้ ไม่เด้งขวางตอนเข้าเกมแล้ว'],g:{gold:5000,jade:5},a:['ดูโปรไฟล์','pf']}],
 K:/^(new|gx|sk5)$/,
 get L(){const d=PRO.d;return d.mb||(d.mb=[])},
 // [id, title, lines, gift, action, time, state] state: 0 new, 1 read, 2 taken
 put(t,b,g,a,id){const L=this.L;if(id&&(PRO.d.mbs||(PRO.d.mbs=[])).includes(id))return;if(id)PRO.d.mbs.push(id);L.unshift({i:(PRO.d.mbn=(PRO.d.mbn|0)+1),t:String(t).slice(0,80),b:b.slice(0,8).map(x=>String(x).slice(0,300)),g:g||0,a:a||0,d:now(),s:0});for(let i=L.length-1;i>=0&&L.length>40;i--)if(!(L[i].g&&L[i].s<2))L.splice(i,1);PRO.save();if($('#app').dataset.s=='hub')LOB.draw()},
 news(){if(!PRO.d||!(PRO.d.wins||PRO.d.fl>0))return;for(const n of this.N)this.put(n.t,n.b,n.g,n.a,n.id)},
 // a sheet that would have popped up by itself becomes a letter: only its words are kept, and where its buttons led
 from(t,h){const d=document.createElement('template');d.innerHTML=h;const b=[],A=[];for(const e of d.content.querySelectorAll('[hidden]'))e.remove();for(const e of d.content.querySelectorAll('li,p,.sfv>div')){if(e.closest('li')&&e.tagName!='LI')continue;const x=e.querySelector('b'),y=e.querySelector('span')||e;const s=e.tagName=='LI'||e.tagName=='DIV'?[x&&x.textContent.trim(),y!==e&&y.textContent.trim()].filter(Boolean).join(': '):e.innerHTML.replace(/<br\s*\/?>/g,' ').replace(/<[^>]*>/g,'').trim();if(s)b.push(s)}
  for(const e of d.content.querySelectorAll('button')){const at=[...e.attributes].find(q=>/^data-[a-z]+$/.test(q.name));if(at)A.push([e.textContent.trim(),at.name.slice(5),at.value])}this.put(t,b,0,A.length==1&&/^(lg|xa)$/.test(A[0][1])?A[0]:0,'s:'+t)},
 wait(){const L=this.L;return L.filter(m=>!m.s||m.g&&m.s<2).length},
 gift(g){return[['gold',g.gold],['jade',g.jade],['silk',g.silk],['spin',g.spin]].filter(q=>q[1])},
 take(m){if(!m.g||m.s>1)return 0;m.s=2;const g=m.g,P=PRO.d;P.gold+=g.gold|0;P.jade+=g.jade|0;if(g.silk)P.silk=(P.silk||0)+g.silk;if(g.spin)PRZ.M[g.m|0][2](g.spin);return 1},
 all(){let n=0;for(const m of this.L)n+=this.take(m);for(const m of this.L)if(!m.s)m.s=1;if(n){SND.p('coin');SND.p('lv');toast(`รับของจากจดหมาย ${n} ฉบับแล้ว`)}PRO.save();this.open();LOB.draw()},
 ago(t){const s=Math.max(0,(now()-t)/1000);return s<3600?'เมื่อสักครู่':s<86400?`${Math.floor(s/3600)} ชม. ที่แล้ว`:`${Math.floor(s/86400)} วันที่แล้ว`},
 E:s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
 env:(o)=>`<svg class="fi" viewBox="0 0 32 32" aria-hidden="true">${o?'<path class="s" d="M3 13 16 4l13 9v15H3z"/><path d="M7 11h18v9l-9 6-9-6z"/><path class="s" d="M3 28l10-8h6l10 8z"/>':'<path d="M3 7h26v19H3z"/><path class="s" d="M3 7h26L16 18zM3 26l9-9 4 3 4-3 9 9z"/>'}</svg>`,
 open(){const L=this.L,n=L.filter(m=>m.g&&m.s<2).length;sheet('mb','กล่องจดหมาย',(n>1?`<button class="cta gold" data-mb="*">รับทั้งหมด ${n} ฉบับ</button>`:'')+(L.length?`<ul class="mbl">${L.map(m=>`<li><button data-mb="${m.i}" class="${m.s?'':'un'}">${m.g&&m.s<2?gzI(this.gift(m.g)[0][0],30):this.env(m.s)}<span><b>${this.E(m.t)}</b><small>${this.ago(m.d)}${m.g?m.s<2?' · มีของแนบมา':' · รับแล้ว':''}</small></span></button></li>`).join('')}</ul>`:`<div class="mbe">${this.env(1)}<p>ยังไม่มีจดหมาย ประกาศกับของแจกจะมาอยู่ที่นี่</p></div>`))},
 see(i){const m=this.L.find(q=>q.i==i);if(!m)return this.open();if(!m.s){m.s=1;PRO.save();LOB.draw()}const g=m.g?this.gift(m.g):[];sheet('mb1',m.t,`${m.b.map(x=>`<p>${this.E(x)}</p>`).join('')}${g.length?`<ul class="mbg">${g.map(([k,v])=>`<li>${gzI(k,34)}<b>${v.toLocaleString('en-US')}</b><span>${k=='spin'?'สุ่มฟรีใน'+PRZ.M[m.g.m|0][0]:GZI[k][0]}</span></li>`).join('')}</ul>`:''}<div class="go">${g.length&&m.s<2?`<button class="cta gold" data-mb="+${m.i}">รับของ</button>`:m.a?`<button class="cta gold" data-${m.a.length>2?m.a[1]:'mb'}="${m.a.length>2?this.E(m.a[2]):'@'+m.a[1]}">${this.E(m.a[0])}</button>`:''}<button class="cta alt" data-mb="-${m.i}">ลบ</button></div><button class="lkb" data-mb="<">กลับไปกล่องจดหมาย</button>`)},
 do_(k){if(k=='*')this.all();else if(k=='<')this.open();else if(k=='@pf')PF.open();else if(k[0]=='+'){const m=this.L.find(q=>q.i==+k.slice(1));if(m&&this.take(m)){SND.p('coin');SND.p('lv');toast('รับของแล้ว');PRO.save();LOB.draw();this.see(m.i)}}else if(k[0]=='-'){const i=this.L.findIndex(q=>q.i==+k.slice(1)),m=this.L[i];if(!m)return this.open();if(m.g&&m.s<2){toast('รับของก่อนค่อยลบ');return}this.L.splice(i,1);PRO.save();LOB.draw();this.open()}else{SND.p('ui');this.see(+k)}}
};
// ---------- who a player is
const FRM=[{n:'ไม้แดง',r:['#fff3c4','#e8a83a','#8a4a14'],g:'#ff3a3a',ok:()=>1,h:''},
 ...[1,2,3,4].map(t=>({n:'แรงก์'+TIER[t].n,r:t==4?['#ffe49a','#ff4a2a','#6a0c24']:[TIER[t].c[2],TIER[t].c[0],TIER[t].c[1]],s:t>2?'lotus':'oct',g:TIER[t].c[0],ok:()=>Math.max(PF.pk(),0)>=t*300,h:'ไต่แรงก์ถึงขั้น'+TIER[t].n})),
 {n:'ผู้พิชิตหอคอย',r:['#d8f0ff','#4a8ad8','#143058'],s:'cloud',g:'#8ad8ff',ok:()=>PRO.d.fl>=100,h:'ขึ้นหอคอยถึงชั้น 100'},
 {n:'นักล่าเหรียญ',r:['#ffd8f4','#c84a9a','#4a1040'],s:'lotus',g:'#ffc0f0',ok:()=>ACH.pts()>=45,h:'เก็บเหรียญความสำเร็จ 45 เหรียญ'},
 {n:'มือ S',r:['#ffe9a0','#ff7a1e','#a80c14'],s:'flame',g:'#ffe08a',ok:()=>PF.s.s>=30,h:'ได้เกรด S ครบ 30 แมตช์'}];
const PF={
 get s(){return PRO.d.st||(PRO.d.st={n:0,w:0,s:0,cb:0,ct:0,h:{}})},
 pk(){const d=LD.d;return Math.max(d.pk||0,d.rp||0,...Object.values(d.hs||{}).map(t=>t*300))},
 fr(i){const q=FRM[i]||FRM[0];return HX.ring(q.s||'oct',q.r,q.g)},
 cur(){const i=PRO.d.pfm|0;return FRM[i]&&FRM[i].ok()?i:0},
 top(){const m=PRO.d.ma||{};return Object.keys(m).filter(c=>INFO[c]&&CH[c]&&PRO.has(c)).sort((a,b)=>m[b]-m[a]).slice(0,3).map(c=>[c,MA.lv(c).l,PRO.idx(c)])},
 // what a friend is shown
 mine(){const d=LD.d,s=this.s,c=PRO.has(cfg.me)?cfg.me:'lian';return{t:MA.eq(c)[0],rp:d.rp,w:d.w,l:d.l,ac:ACH.pts(),fm:this.cur(),n:s.n,v:s.w,s:s.s,cb:s.cb,tp:this.top(),tw:PRO.d.wins}},
 clean(q){if(!q||typeof q!='object')return null;const i=(v,m=1e6)=>clamp(Math.floor(+v)||0,0,m);return{t:i(q.t,3999),rp:i(q.rp,9999),w:i(q.w),l:i(q.l),ac:i(q.ac,999),fm:i(q.fm,FRM.length-1),n:i(q.n),v:i(q.v),s:i(q.s),cb:i(q.cb,999),tw:i(q.tw),tp:(Array.isArray(q.tp)?q.tp:[]).slice(0,3).filter(t=>Array.isArray(t)&&INFO[t[0]]&&CH[t[0]]).map(t=>[t[0],i(t[1],20),NET.sk(i(t[2],20),t[0])])}},
 face:(c,s,f,z)=>`<i class="pfr" style='--fr:${f};--z:${z}px'><img src="${porOf(c,SKINS[c][s]||SKINS[c][0])}" alt=""></i>`,
 open(f){const me=!f,r=f?FR.L()[f]:0;if(f&&!r)return;const c=me?PRO.has(cfg.me)?cfg.me:'lian':NET.pick(r.ch),q=me?this.mine():r.pf||null,sk=me?PRO.idx(c):NET.sk(r.s,c),nm=me?ACC.name||'ผู้มาเยือน':r.n,fl=me?PRO.d.fl:r.fl,hl=me?PRO.d.city?lvOf(PRO.d.city,'hall'):0:r.hl,tt=q&&MA.title(c,q.t)||'',on=f&&FR.on(f),pc=(a,b)=>b?Math.round(a/b*100)+'%':'–',code=me?ACC.cur?FR.show(FR.code()):'':FR.show(f);
  const ts=[['อัตราชนะ',q?pc(q.v,q.n):'–',q&&q.n?`${q.v} จาก ${q.n} แมตช์`:'เริ่มนับแล้ว'],['เกรด S',q?q.s:'–','แมตช์'],['คอมโบสูงสุด',q?q.cb:'–','ฮิต'],['หอคอย',fl||0,'ชั้น'],['ความสำเร็จ',q?q.ac:'–','เหรียญ'],['เมือง',hl||'–',hl?'ขั้น':'ยังไม่มี']];
  sheet('pf',me?'โปรไฟล์':'โปรไฟล์เพื่อน',`<div class="pfh">${this.face(c,sk,this.fr(q?q.fm:0),92)}<div><b ${f||ACC.name?'data-nt':''}>${MAIL.E(nm)}</b>${tt?`<em>${tt}</em>`:''}<small>${me?code?'รหัสเพื่อน '+code:'ยังไม่ได้เข้าสู่ระบบ':on?'ออนไลน์อยู่':'ไม่อยู่'}</small></div>${q?`<div class="pfk">${emb(q.rp,58)}<b>${rkN(q.rp)}</b><small>${q.w+q.l?`${q.w} ชนะ ${q.l} แพ้`:'ยังไม่ได้ลงแรงก์'}</small></div>`:''}</div>
  ${me&&!ACC.cur?'<div class="go"><button class="cta" data-pf="in">เข้าสู่ระบบ</button></div>':''}${f?`<div class="go pfa"><button class="cta" data-pf="d${f}" ${on?'':'disabled'}>ดวล</button><button class="cta alt" data-pf="s${f}">สู้กับเงา</button></div>`:''}
  <ul class="pft">${ts.map(([a,b,d])=>`<li><span>${a}</span><b>${b}</b><small>${d}</small></li>`).join('')}</ul>
  <h3>${me?'ตัวที่คุณถนัด':'ตัวที่ถนัด'}</h3>${q&&q.tp.length?`<ul class="pfm">${q.tp.map(([k,l,s])=>`<li><img src="${porOf(k,SKINS[k][s]||SKINS[k][0])}" alt=""><div><b>${INFO[k].n}</b><span>ชำนาญขั้น ${l}${me&&this.s.h[k]?` · ชนะ ${pc(this.s.h[k][1],this.s.h[k][0])}`:''}</span><i class="pb"><u style="transform:scaleX(${l/20})"></u></i></div></li>`).join('')}</ul>`:`<p class="note">${me?'เล่นสักแมตช์แล้วตัวที่ถนัดจะขึ้นตรงนี้':q?'ยังไม่มีข้อมูล':'จะเห็นครบเมื่อเพื่อนเปิดเกมเวอร์ชันล่าสุดพร้อมกับคุณ'}</p>`}
  ${me?`<h3>กรอบรูป</h3><div class="pff">${FRM.map((m,i)=>{const o=m.ok();return`<button data-pf="f${i}" aria-pressed="${i==q.fm}" class="${o?'':'no'}">${this.face(c,sk,this.fr(i),58)}<small>${o?m.n:m.h}</small></button>`}).join('')}</div><button class="cta alt" data-ma="${c}">เปลี่ยนฉายา</button>${ACC.cur?`<h3>บัญชี</h3><p class="note">${WORLD.url||SYNC.me()&&ACC.d.u[ACC.cur].at?'บันทึกออนไลน์แล้ว ใช้ชื่อกับรหัสเดิมเล่นต่อเครื่องไหนก็ได้':'ยังไม่ได้บันทึกออนไลน์ ข้อมูลอยู่ในเครื่องนี้เท่านั้น'}</p><div class="go"><button class="cta alt" data-pf="rc">รหัสกู้บัญชี</button><button class="cta alt" data-pf="out">ออกจากระบบ</button></div>`:''}`:''}`)},
 do_(k){const f=k.slice(1);if(k=='in'){closeSheet();logScr(hub)}else if(k=='out'){closeSheet();ACC.out()}else if(k=='rc')RCV_.show();else if(k[0]=='f'){const m=FRM[+f];if(!m)return;if(!m.ok()){toast(m.h);return}PRO.d.pfm=+f;PRO.save();SND.p('ok');const e=$('#shB'),y=e.scrollTop;this.open();e.scrollTop=y;LOB.draw()}else if(k[0]=='d'){closeSheet();FR.duel(f)}else if(k[0]=='s'){closeSheet();frScr();const b=$(`#frL [data-fs="${f}"]`);b&&b.click()}else if(k[0]=='p')this.open(f)}
};
// ---------- the season pass runs sideways, and the next great prize stands at the end of the road
const PSX={BG:i=>i%5==4||PSR[i][0]=='fr'||PSR[i][0]=='t',
 draw(j){const d=SPS.d,L=SPS.lvl(d.p),left=LD.end_()-now(),S=LD.sea(SPS.s),n=SPS.ready(),e=$('#psB'),o=e.querySelector('.psr'),x=o?o.scrollLeft:0,nx=PSR.findIndex((q,i)=>i>=L&&i%5==4),u=L>49?1:d.p%PSN/PSN;
  e.innerHTML=`<div class="psh"><small>บัตรผ่านซีซัน · ฟรีทุกขั้น</small><h2>${S.n}</h2><p>เหลือ ${left>864e5?Math.floor(left/864e5)+' วัน':dur(left/1000).replace(/ \d+ วิ$/,'')}</p></div>
  <div class="psl_"><b>${L}</b><div><i class="pb"><u style="transform:scaleX(${u})"></u></i><small>${L>49?'ครบ 50 ขั้นแล้ว':`อีก ${PSN-d.p%PSN} แต้ม ถึงขั้น ${L+1}`}</small><small>วันนี้ ${d.dp}/${PSD}${d.rs?` · แต้มสะสม ${d.rs}`:''}</small></div></div>
  ${n>0?`<button class="cta gold psg" data-ps="all">รับทั้งหมด ${n} อย่าง</button>`:'<span class="psg note">เล่นโหมดไหนก็ได้แต้ม</span>'}
  <div class="psw"><div class="psr">${PSR.map((q,i)=>`<button data-px="${i}" class="${i<d.c?'cl':i<L?'rd':''}${this.BG(i)?' bg':''}" aria-label="ขั้น ${i+1} ${SPS.name(i)}"><i>${i+1}</i>${i%5==4||i<14||Math.abs(i-L)<14?SPS.ic(i,this.BG(i)?46:38):'<svg class="gzi" width="38" height="38"></svg>'}<b>${SPS.name(i)}</b><small>${i<d.c?'รับแล้ว':i<L?'รับได้':''}</small></button>`).join('')}</div>${nx>=0?`<button class="psn" data-px="${nx}g"><small>รางวัลใหญ่ถัดไป</small>${SPS.ic(nx,54)}<b>${SPS.name(nx)}</b><i>ขั้น ${nx+1}</i></button>`:''}</div>`;
  const r=e.querySelector('.psr');r.style.setProperty('--k',(L>49?50:L+u)/50);const go=i=>{const b=r.children[i];if(b)r.scrollLeft=b.offsetLeft-r.clientWidth/2+b.offsetWidth/2};j?go(Math.max(0,Math.min(49,d.c<L?d.c:L))):r.scrollLeft=x},
 tap(k){const i=parseInt(k),d=SPS.d,L=SPS.lvl(d.p),r=$('#psB .psr'),b=r.children[i];if(/g$/.test(k)){SND.p('ui');b.scrollIntoView({behavior:RM?'auto':'smooth',inline:'center',block:'nearest'});return}if(i>=d.c&&i<L){SPS.all();return}SND.p('ui');const[t,v]=PSR[i],f=G.f&&G.f[0];if(f&&t=='w'){const p=MWP[v];f.wp=PZ[p.p];f.wnw=p.nw;G.over=f;clearTimeout(this.t);this.t=setTimeout(()=>{if(G.f&&G.f[0]===f){G.over=null;MA.wear(f,MA.eq(f.id))}},2600)}else if(f&&t=='a'){if(f.am){sc.remove(f.am);f.amt.forEach(m=>m.dispose());f.am=f.amP=null}f.cos=[...f.cos];f.cos[2]=v}
  toast(`ขั้น ${i+1} ${SPS.name(i)}${i<d.c?' รับไปแล้ว':` อีก ${((i+1)*PSN-d.p).toLocaleString('en-US')} แต้ม`}`)}
};
SPS.draw=j=>PSX.draw(j);
{const S=sheet;sheet=function(k,t,h){if(MAIL.K.test(k)&&$('#app').dataset.s=='hub'&&PRO.d){MAIL.from(t,h);return}return S(k,t,h)};
 // board prizes are handed over when the letter is opened
 const g=PRZ.give;PRZ.give=function(a,n,why){if(!why)return g.call(this,a,n);const m=Math.floor(R(3)),r={g:a,n,m:this.M[m],why};MAIL.put('รางวัลอันดับ: '+why,['ยินดีด้วย ชื่อคุณติดกระดานรอบที่ผ่านมา ของรางวัลแนบมากับจดหมายนี้'],{gold:a,spin:n||0,m},0);toast('มีรางวัลอันดับในกล่องจดหมาย');SND.p('gong');return r};
 const h=hub;hub=function(){MAIL.news();h();PRO.d.nmE=1};
 // the lobby: a letter icon, the profile behind the face, friends' profiles behind theirs
 $('#lob .mb_').innerHTML=MAIL.env(0)+'<u hidden></u>';
 const d=LOB.draw;LOB.draw=function(){d.call(this);const n=MAIL.wait(),u=$('#lob .mb_ u');u.hidden=!n;u.textContent=n>9?'9+':n;$('#lob .fr_').style.setProperty('--fr',PF.fr(PF.cur()))};
 const p=LOB.press;LOB.press=function(k){if(k=='mb'){SND.p('ui');MAIL.open()}else if(k=='acc')PF.open();else if(/^p\w{8}$/.test(k)){SND.p('ui');PF.open(k.slice(1))}else p.call(this,k)};
 const c=FR.card,q=FR.card_;FR.card=function(){const o=c.call(this);try{o.pf=PF.mine()}catch(e){}return o};FR.card_=function(v){const o=q.call(this,v),x=PF.clean(v.pf);if(x)o.pf=x;return o};
 const w=FR.draw;FR.draw=function(){w.apply(this,arguments);$$('#frL li>img').forEach(i=>{const b=i.parentNode.querySelector('[data-fs]');if(b)i.dataset.pf='p'+b.dataset.fs})};
 $('#app').addEventListener('click',e=>{const b=e.target.closest('[data-mb],[data-pf],[data-px]');if(!b||b.disabled)return;SND.init();const x=b.dataset;if(x.mb)MAIL.do_(x.mb);else if(x.pf){SND.p('ui');PF.do_(x.pf)}else PSX.tap(x.px)});
 // the hero stands in the middle of the pass page, above the road
 const cm=camera;camera=function(dt){if($('#app').dataset.s=='ps'&&G.state=='title'&&!CUT.on&&!MV.on&&!CITY.on&&G.f&&G.f[0]){const p=port,s=PSX.c?1-Math.exp(-dt*6):1,a=.12+Math.sin(rt*.3)*.3,z=p?6.6:5.2;PSX.c=1;_t1.set(Math.sin(a)*z,1.3,Math.cos(a)*z);cp.lerp(_t1,s);cl.lerp(_t2.set(0,1.05,0),s);G.sh=0;cam.position.copy(cp);cam.up.set(0,1,0);cam.lookAt(cl);cam.setViewOffset(W,H,p?0:W*-.03,H*(p?.10:.17),W,H);return}if(PSX.c){PSX.c=0;cam.clearViewOffset()}cm(dt)}}
