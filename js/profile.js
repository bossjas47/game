// What the player owns. Kept in this browser; the world server keeps a copy when it is open.
const PRO={d:null,def(){return{v:1,uid:'',key:'',ch:['lian','heng'],sk:{},use:{},rk:[],fl:0,star:{},gold:600,rice:600,wins:0,sec:0,city:null,seen:{}}},
  load(){let d=null;try{d=JSON.parse(localStorage.bualf_p||'null')}catch(e){}this.d=Object.assign(this.def(),d&&d.v?d:{});const h=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');if(!this.d.uid){this.d.uid=h(8);this.d.key=h(16);this.save()}if(!this.has(cfg.me))cfg.me='lian'},
  save(){clearTimeout(this.sv);this.sv=0;try{localStorage.bualf_p=JSON.stringify(this.d)}catch(e){}},later(){if(!this.sv)this.sv=setTimeout(()=>this.save(),1500)},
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
