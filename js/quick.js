// Random opponents. Waiting players sit in a few well-known rooms; a newcomer knocks on each door, then waits in the first empty one.
const QM={on:0,s:1,SL:3,
  start(){if(!NET.ok()||navigator.onLine===false){toast('ออนไลน์ไม่ได้ตอนนี้ ลงแรงก์กับบอทไปก่อน');this.bot();return}if(this.on)return;NET.me.n=NET.clean(ACC.name||cfg.nick||'')=='ผู้เล่น'?'ผู้เล่น'+(10+Math.floor(R(90))):NET.clean(ACC.name||cfg.nick);NET.me.c=PRO.has(cfg.me)?cfg.me:'lian';NET.me.s=PRO.idx(NET.me.c);this.on=1;this.t=0;this.bad=0;this.hosting=0;this.ph=0;lobby('q');G.names=null;netPreview();clearInterval(this.iv);this.iv=setInterval(()=>this.tick(),1000);this.tick();this.scan(1)},
  tick(){if(!this.on){clearInterval(this.iv);return}this.t++;const m=`${Math.floor(this.t/60)}:${String(this.t%60).padStart(2,'0')}`;$('#qT').textContent=m;$('#qpT').textContent='กำลังหาคู่ '+m;$('#qp').hidden=$('#app').dataset.s=='net'||$('#app').dataset.s=='cut';$('#qH').textContent=this.t<8?`กำลังหาคนขั้นใกล้ ${rkN(LD.d.rp)}`:this.ph?'ขยายไปหาทุกขั้นแล้ว เจอคนเมื่อไหร่เริ่มทันที':'เปิดห้องรอไว้แล้ว เจอคนเมื่อไหร่เริ่มทันที';if(!this.ph&&this.t>=12&&this.hosting&&!NET.cs.size){this.ph=1;this.hosting=0;this.scan(1);return}if(this.hosting&&this.ph&&this.s>1&&this.t>=this.re&&!NET.cs.size){this.hosting=0;this.scan(1)}},
  // the server refuses a taken room name at once, so trying to open a door is the quickest way to learn that somebody waits behind it
  // first the room of your own tier, after 12 seconds the room that everybody ends up in
  room(s){return(this.ph?'0000':`0${LD.band()}00`)+s},
  scan(s){if(!this.on)return;const g=this.g=(this.g||0)+1,ok=()=>this.on&&g==this.g;if(!this.ph&&s>1){this.ph=1;s=1}if(s>this.SL){this.bad=(this.bad||0)+1;if(this.bad==2)$('#netMsg').textContent='เชื่อมต่อไม่ค่อยได้ กำลังลองต่อให้เรื่อยๆ';setTimeout(()=>ok()&&this.scan(1),2500);return}this.s=s;NET.map=Math.floor(R(MAPS.length));
    NET.create(0,{code:this.room(s),cb:o=>{if(!ok())return;if(o){this.bad=0;this.hosting=1;this.re=this.t+10+Math.floor(R(8));return}setTimeout(()=>ok()&&NET.join(this.room(s),()=>ok()&&setTimeout(()=>ok()&&this.scan(s+1),50),1),30)}})},
  // both sides land here
  found(){if(!this.on)return;this.end();NET.qk=1;const p=NET.peer;if(p){p.qd=1;setTimeout(()=>{try{p.disconnect()}catch(e){}},1200)}LD.live=null;G.rkb=0;if(CUT.on)CUT.stop();closeSheet();if(G.state!='title'){toast('เจอคู่แล้ว!');NET.toLobby(1)}else{lobby('room');netPreview()}SND.p('gong');$('#netMsg').textContent='เจอคู่แล้ว!';NTF_('เจอคู่แล้ว','กลับมาที่เกมเร็ว กำลังจะเริ่ม','qm');BAN.net()},
  end(){this.on=0;this.hosting=0;clearInterval(this.iv);$('#qp').hidden=true},
  cancel(){if(!this.on)return;this.end();NET.close()},
  bot(){BAN.bot(()=>this.bot_())},
  bot_(){G.nr='';G.ev=0;G.gh=null;cfg.mode='vs';const t=cfg.tm;cfg.tm=0;G.mi=0;G.names=null;const l=cfg.lv,m=cfg.map,f=cfg.foe,rp=LD.d.rp,_=0;if(!PRO.has(cfg.me)){cfg.me='lian';sel()}cfg.lv=rp<200?0:rp<600?1:2;cfg.map=Math.floor(R(MAPS.length));cfg.foe=BAN.foe||'';setMap(cfg.map);G.startMatch();G.f[1].lvd=clamp(.68+rp/900*.42,.68,1.12);cfg.lv=l;cfg.map=m;cfg.foe=f;cfg.tm=t;save();G.rkb=1;LD.begin({bot:1,r:rp})}
};
on('#qBot',()=>QM.bot());on('#qp',()=>{QM.cancel();toast('เลิกหาคู่แล้ว')});on('#qX',()=>{QM.cancel();hub()});on('#qk1',()=>QM.start());
