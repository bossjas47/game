// World server: shared cities, raids between players and the three daily boards.
const WORLD_URL='';
const DAYH=ms=>Math.floor((ms+7*36e5)/864e5);
const WORLD={url:(window.WORLD_TEST||WORLD_URL),ok:0,skew:0,rk:null,
  async call(op,d={}){if(!this.url)return null;const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(this.url,{method:'POST',body:JSON.stringify({op,uid:PRO.d.uid,key:PRO.d.key,...d}),signal:c.signal});if(!r.ok)throw 0;const j=await r.json();if(j.now)this.skew=j.now-Date.now();this.ok=1;return j}catch(e){this.ok=0;return null}finally{clearTimeout(t)}},
  // account calls carry their own identity and want to see error codes
  async raw(op,d){try{const r=await fetch(this.url,{method:'POST',body:JSON.stringify({op,...d})});return await r.json()}catch(e){return null}},
  cloud(nw){if(!this.url||!ACC.cur)return;clearTimeout(this.ct);const f=()=>this.call('save',{sv:JSON.stringify(PRO.d)});if(nw)f();else this.ct=setTimeout(f,15000)},
  me(){const c=PRO.d.city,hd=c?1-CITY.hide():1;return{n:ACC.name||cfg.nick||'นักสู้',ch:PRO.has(cfg.me)?cfg.me:'lian',s:PRO.idx(cfg.me),fl:PRO.d.fl,city:c?{b:c.b.map(b=>({t:b.t,x:b.x,y:b.y,l:b.l})),g:Math.floor(PRO.d.gold*hd),f:Math.floor(PRO.d.rice*hd),sh:c.sh,cap:c.cap&&!c.cap.bot?1:0}:null}},
  push(){if(!this.url)return;clearTimeout(this.pt);this.pt=setTimeout(()=>this.sync(),3000)},
  async sync(){const j=await this.call('sync',this.me());if(!j)return;this.take(j)},
  take(j){let ch=0;for(const k of j.rk||[])if(PRO.rank(k)){ch=1;toast('ติด 10 อันดับแรก ได้สกิน '+RANKSK[k].n+'!');SND.p('lv')}for(const e of j.ev||[])if(e.k=='f')FR.got(e.from,e.m,1);const c=PRO.d.city;if(c)for(const e of j.ev||[]){if(e.k=='f')continue;ch=1;if(e.k=='raid'){PRO.d.gold=Math.max(0,PRO.d.gold-e.g);PRO.d.rice=Math.max(0,PRO.d.rice-e.r);c.log.unshift({at:e.at,n:e.n,w:!e.w,g:e.g});c.log=c.log.slice(0,12);if(e.w)c.sh=Math.max(c.sh,e.at+6*36e5);toast(e.n+(e.w?' บุกเมืองของคุณสำเร็จ':' บุกมาแต่เมืองป้องกันได้'))}else if(e.k=='cap'){if(!c.cap){CITY.captured({n:e.n,ch:e.ch,s:e.s,at:e.at,id:e.id});if(CITY.on&&CITY.mode=='home')CITY.bar()}}else if(e.k=='lost'){c.hold=c.hold.filter(h=>h.id!=e.id);toast(e.n+' กู้เมืองคืนไปแล้ว')}}if(ch)PRO.save()},
  async targets(){const j=await this.call('targets');return j&&j.t||[]},
  raided(o,r){if(o.real)this.call('raid',{tid:o.id,...r}).then(j=>j&&this.take(j));this.push()},
  free(){if(this.url)this.call('free').then(()=>this.push())},
  async board(){return this.call('board')},
  start(){if(!this.url)return;this.sync();if(this.iv)return;this.iv=setInterval(()=>{if(!document.hidden)this.call('beat').then(j=>j&&this.take(j))},60000)}
};
PRO.rdy=1;
// time in the game and wins, counted per Thai day
const PLAY={a:0,day(){const d=DAYH(now()),p=PRO.d;if(!p.day||p.day.d!=d)p.day={d,s:0,w:0};return p.day},
  tick(r){if(document.hidden)return;this.a+=r;if(this.a>5){const d=this.day();d.s+=this.a;PRO.d.sec+=this.a;this.a=0;PRO.later()}},
  duel(me){const d=this.day();if(me){d.w++;PRO.d.wins++;PRO.d.gold+=G.gg=d.w<=30?600:100;PRO.save()}else{d.lo=(d.lo||0)+1;PRO.d.gold+=G.gg=d.lo<=15?150:20;PRO.save()}if(!me&&!WORLD.url)RANK.lost();if(NET.you&&NET.you.u&&NET.mid)WORLD.call('win',{mid:NET.mid,opp:NET.you.u,won:me?1:0})}
};
