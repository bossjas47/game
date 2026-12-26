// Two against two: everyone is on the field at once. Same Fighter and G as duels.
class TeamFight{
  constructor(P,o={}){if(o.raid)return;this.P=P;this.net=!!o.net;if(!o.net){G.mi=0;G.names=null}G.f&&G.f.forEach(f=>f.kill());G.pj=[];G.pv=[];G.tw=null;G.tm=this;G.train=false;G.solo=false;if(!o.net)setMap(cfg.map);
    G.f=P.map((p,i)=>{const S=SKINS[p.c][p.s||0],f=new Fighter(p.c,i%2?1:-1,S,{hp:1.2,alt:P.slice(0,i).some(q=>q.c==p.c&&(q.s||0)==(p.s||0))});f.nm=p.n||INFO[p.c].s||INFO[p.c].n;f.z=i<2?0:-.6;f.bot=p.b?this.mk(f):null;return f});if(!NET.on)MA.wear(G.f[G.mi],MA.eq(G.f[G.mi].id));this.aim();
    G.rule=RULE[G.nr]?G.nr:'';G.nr='';if(G.rule){G.f.forEach(WRL.wear);WRL.tell()}$('#ping').hidden=!o.net;$('#dum').hidden=true;$('#ehp').innerHTML='';$('#wv').textContent='';G.koW=G.over=null;G.round=1;G.best=0;G.bot=null;ui('fight');SND.music(MAPS[map.i].music);SND.duck(1);
    $('#tags').innerHTML=G.f.map((f,i)=>`<div class="${f.team==G.me.team?'al':'en'}${i==G.mi?' me':''}"><b>${i==G.mi&&!TN.spec?'คุณ':f.nm}</b><i><u></u></i></div>`).join('');this.tg=[...$('#tags').children];this.round(1)}
  mk(f){const b=new Bot(f,cfg.lv);f.lvd=LV[cfg.lv].d*.92;return b}
  toBot(i){const f=G.f[i];if(f&&!f.bot){f.bot=this.mk(f);f.nm='บอท '+f.i.n;G.names[i]=f.nm;const e=this.tg[i];if(e)e.firstChild.textContent=f.nm}}
  round(first){WRL.reset();G.pj=[];G.f.forEach((f,i)=>{const pw=first?0:f.pw;f.reset();f.pw=pw;f.dead=0;f.tk=0;f.x=f.side*(i<2?1.9:3.5)});G.time=90;G.fin=0;G.cine=null;G.lock=true;G.over=null;G.ts=1;G.hs=0;G.state='intro';G.it=0;G.first=false;G.introL=first?1.1:.1;if(first)SND.voice(G.f[0].i.v+'intro','A');this.aim();hud(1);$$('.cb').forEach(e=>e.classList.remove('on'))}
  live(t){return G.f.filter(f=>f.team==t&&!f.dead)}
  aim(){for(const f of G.f){const L=G.f.filter(e=>e.team!==f.team&&!e.dead);if(!L.length){f.o=f.o||G.f.find(e=>e.team!==f.team);continue}const cur=L.includes(f.o)?f.o:null;if(cur&&f.st=='atk')continue;const s=e=>Math.abs(e.x-f.x)+(e.st=='down'?1.3:0)-(e===cur?.8:0)-(Math.sign(e.x-f.x)==f.face?.4:0);f.o=L.reduce((a,b)=>s(b)<s(a)?b:a)}}
  think(f,dt){const o=f.o;
    // leave a rival alone while a partner is mid-combo, so nobody is juggled forever
    if(o&&o.hurt()&&o.tk>5&&!f.combo&&f.free){f.buf=[];return{x:Math.abs(o.x-f.x)<2?-(Math.sign(o.x-f.x)||1)*.6:0,up:0}}return f.bot.think(dt)}
  step(dt){const Z={x:0,up:0};
    if(G.state=='intro'){const p=G.it;G.it+=dt;const L=G.introL,c=t=>p<t&&G.it>=t;if(c(L)){G.say(G.round==3?'ยกตัดสิน':'ยกที่ '+G.round,'',900);SND.voice('n_r'+Math.min(3,G.round));SND.p('th')}if(c(L+1.05)){G.say('สู้!','go',650);SND.voice('n_go');SND.p('gong');G.state='play';G.lock=false}}
    if(G.state=='play'&&!G.fin&&!G.cine){G.time-=dt;if(G.time<=0){G.time=0;this.timeUp()}}
    if(G.fin){G.after-=dt/Math.max(.3,G.ts);if(G.after<=0&&G.state=='play'&&!G.cine&&G.f.every(f=>f.st!='air')){this.next();return}}
    this.aim();const me=G.me,inp=f=>G.lock||f.dead?Z:f.bot?this.think(f,dt):f===me?paused&&this.net?Z:G.auto?G.auto.think(dt):input():NET.remote(G.f.indexOf(f));
    if(G.cine){const f=G.cine.f;f.update(dt,Z);for(const e of G.f)if(e!==f&&e.team!==f.team&&(G.cine&&G.cine.t>1.15||e.air)){const i=inp(e);e.buf=[];e.update(dt,{x:e.free&&i.x*(e.o.x-e.x)<0?i.x:0,up:0})}if(G.cine)G.ultStep(dt)}
    else for(const f of G.f){f.update(dt,inp(f));if(!f.hurt()&&f.st!='down')f.tk=0;if(G.cine)break}
    const L=G.f.filter(f=>!f.dead&&f.st!='down');for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j],al=a.team==b.team,m=al?.5:GAP(a,b),d=b.x-a.x,ad=Math.abs(d);if(ad<m&&Math.abs(a.y-b.y)<1.25){const s=(d>=0?1:-1)*(m-ad)*(al?.06:.5);a.x=clamp(a.x-s,-BIN,BIN);b.x=clamp(b.x+s,-BIN,BIN)}}}
  ko(w,l){if(l.dead)return;l.dead=1;l.hp=0;SND.voice(l.i.v+'ko',l.id);G.koW=w;w.o=l;if(this.live(l.team).length){G.slow(.35,.6);G.stop(.14);G.flash('#ffffff',.3);SND.p('gong');G.say(l.nm+' ล้ม!','ctr '+(l.side<0?'r':'l'),1100);w.pw=Math.min(100,w.pw+20);const p=this.live(l.team)[0];p.pw=Math.min(100,p.pw+25);return}
    if(G.fin)return;G.fin=1;G.slow(.22,1.5);G.stop(.22);G.flash('#ffffff',.5);SND.p('gong');G.say('K.O.','ko',1700);setTimeout(()=>SND.voice('n_ko'),700);G.lock=true;this.win(w.team);G.after=2.8}
  win(t){this.wt=t;G.f.forEach(f=>{if(f.team==t)f.wins++})}
  timeUp(){G.fin=1;G.lock=true;const s=t=>G.f.filter(f=>f.team==t).reduce((a,f)=>a+f.hp/f.max,0),a=s(-1),b=s(1),w=Math.abs(a-b)<.001?0:a>b?-1:1;G.say(w?'หมดเวลา':'เสมอ','',1500);SND.p('gong');if(w)this.win(w);else this.wt=0;G.koW=null;G.after=1.9}
  next(){if(this.wt&&G.f.some(f=>f.wins>=2)){G.state='result';const L=G.f.filter(f=>f.team==this.wt),w=G.over=L.includes(G.me)&&!G.me.dead?G.me:L.find(f=>!f.dead)||L[0];w.dead=0;w.go('idle');SND.voice(w.i.v+'win',w.id);SND.music('menu');result(w)}else{G.round++;this.round()}}
  // whose bars go on top: mine on my side, my target on the other
  duo(){const m=G.me;return m.side<0?[m,m.o]:[m.o,m]}
  mates(){const[a,b]=this.duo(),o=f=>G.f.find(e=>e!==f&&e.team==f.team);return[o(a),o(b)]}
  cam(){const me=G.me,c=!me.dead?me:this.live(me.team)[0]||this.live(-me.team)[0]||me,r=port?3.1:6;let lo=c.x,hi=c.x,y=c.y;for(const f of G.f){if(f.dead&&!G.fin)continue;const d=clamp(f.x-c.x,-r,r);if(f===c.o||Math.abs(f.x-c.x)<r+.8){lo=Math.min(lo,c.x+d);hi=Math.max(hi,c.x+d);if(Math.abs(f.x-c.x)<r)y=Math.max(y,f.y)}}return[{x:lo,y,face:1},{x:Math.max(hi,lo+.01),y:0,face:-1}]}
  hud(){if(NET.guest)this.aimG();const M=this.mates();[['#mnL',0],['#mnR',1]].forEach(([q,i])=>{const f=M[i],e=$(q);if(e.f!==f){e.f=f;e.innerHTML=`<img src="${porOf(f.id,f.sk_)}" alt=""><i><u></u></i>`}e.querySelector('u').style.transform=`scaleX(${f.hp/f.max})`;e.classList.toggle('dd',!!f.dead)});
    G.f.forEach((f,i)=>{const e=this.tg[i],v=G.state=='play'&&!f.dead&&!G.cine;e.hidden=!v;if(!v)return;_v.set(f.x,f.y+2.2*f.rig.sc,f.z||0).project(cam);const x=_v.x*.5+.5,off=x<.05||x>.95;e.classList.toggle('off',off);e.classList.toggle('lf',x<.05);e.style.transform=`translate(${clamp(x,.07,.93)*W}px,${clamp(-_v.y*.5+.5,port?.2:.3,.8)*H}px) translate(-50%,-100%)`;e.querySelector('u').style.transform=`scaleX(${f.hp/f.max})`});
    $('#wv').textContent=G.me.dead&&G.state=='play'&&!G.fin?'คุณล้มแล้ว ลุ้นเพื่อนต่อ':''}
  aimG(){}
}
// ---------- choosing the four fighters against bots
let slot=0;
function t2Draw(){const v=cfg.tm;$('#t2').hidden=!v;$$('[data-tm]').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.tm==(v?1:0)));if(!v){slot=0;return}const L=[cfg.me,...cfg.t2];$('#t2').innerHTML=[0,1,2,3].map(i=>`${i==2?'<span>VS</span>':''}<button data-t2="${i}" aria-pressed="${i==slot}" class="${i<2?'al':'en'}">${L[i]?`<img src="${porOf(L[i],i?SKINS[L[i]][0]:PRO.skinOf(L[i]))}" alt="">`:'<em>สุ่ม</em>'}<b>${i?L[i]?INFO[L[i]].s||INFO[L[i]].n:i==1?'เพื่อน':'ศัตรู':'คุณ'}</b></button>`).join('')}
function t2Go(){const L=[cfg.me,...cfg.t2],u=L.filter(Boolean),F=L.map(c=>{if(c)return c;const A=ORDER.filter(x=>x!='lubu'&&x!='xaixu'&&!u.includes(x)),r=A[Math.floor(R(A.length))];u.push(r);return r});save();new TeamFight([0,2,1,3].map(i=>({c:F[i],s:i?0:PRO.idx(cfg.me),b:i?1:0})))}
