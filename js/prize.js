// Board prizes (coins and free pulls instead of a costume), and the smaller wardrobe: every hero keeps the original, four of its own, and the god forms.
const SKG=(c,i)=>{const s=SKINS[c]&&SKINS[c][i];return!s||!!s.rank&&!s.kit};
const PRZ={gold:100000,n:10,Q:[],
  // which machine the free pulls go to is luck too: [name, where, give]
  M:[['วงล้อเพลิง','open0',n=>GC.d.f+=n],['หีบมังกร','open1',n=>GC.d.k+=n],['กาชามังกรแดง','lb',n=>LG.d.f=(LG.d.f|0)+n]],
  give(g,n,why){PRO.d.gold+=g;const m=this.M[Math.floor(R(3))];if(n)m[2](n);PRO.save();const r={g,n,m,why};if(why){this.Q.push(r);clearTimeout(this.t);this.t=setTimeout(()=>this.show(),700)}return r},
  tx(r){return`ทอง ${r.g.toLocaleString('en-US')}${r.n?` และสุ่มฟรี ${r.n} ครั้งใน${r.m[0]}`:''}`},
  board(k){return this.give(this.gold,this.n,k)},
  // shown on a quiet screen, never over a fight
  show(){if(!this.Q.length)return;if(G.state!='title'||MV.on||CUT.on||!$('#sheet').hidden||!/hub|rank|lad|wo|ev/.test($('#app').dataset.s||'')){clearTimeout(this.t);this.t=setTimeout(()=>this.show(),1500);return}const L=this.Q.splice(0);SND.p('gong');SND.p('coin');G.flash('#fff0c8',.5);sheet('prz','รางวัลอันดับ',`<ul class="ql">${L.map(r=>`<li><div><b>${r.why}</b><span>${this.tx(r)}</span></div></li>`).join('')}</ul><div class="go">${[...new Map(L.filter(r=>r.n).map(r=>[r.m[1],r.m])).values()].map(m=>`<button class="cta gold" ${m[1]=='lb'?'data-lg="open"':`data-gc="${m[1]}"`}>ไป${m[0]}</button>`).join('')}</div>`)},
  // costumes that left the game are paid back once
  fix(){const d=PRO.d;if(!d||d.sk5)return;const n=(d.rk||[]).filter(k=>RANKSK[k]).length+Object.values(d.tr||{}).filter(v=>v>4).length;d.sk5=1;for(const c in d.use)if(SKG(c,d.use[c]))d.use[c]=0;if(n){const g=n*this.back;d.gold+=g;PRO.save();setTimeout(()=>sheet('sk5','ปรับสกินใหม่',`<p class="note">แต่ละตัวเหลือสกินของตัวเอง 5 ชุด สกินเทพของเหลียนกับอู๋เหิงยังอยู่ครบ สกินรางวัลที่ใส่ร่วมกันทุกตัวถูกเอาออก คุณมีอยู่ ${n} ชุด คืนให้ชุดละ ${this.back.toLocaleString('en-US')}</p><ul class="ql"><li><div><b>ทอง ${g.toLocaleString('en-US')}</b></div></li></ul>`),900)}else{PRO.later()}},back:30000
};
{const o=PRO.own;PRO.own=function(c,i){return SKG(c,i)?false:o.call(this,c,i)};
 const s=NET.sk;NET.sk=function(i,c){i=s.call(this,i,c);return SKG(this.pick(c),i)?0:i};
 const h=heroScr;heroScr=function(c=cfg.me,i){if(i!=null&&SKG(c,i))i=0;h(c,i)};
 const u=hub;hub=function(){PRZ.fix();u();const d=PRO.d;if(!d.nmE){d.nmE=1;PRO.later();if(d.wins>2)setTimeout(()=>toast('บัวเพลิงล้างฟ้า เปลี่ยนชื่อเป็น LOTUS HAVOC แล้ว ข้อมูลเดิมอยู่ครบ'),1200)}};
 // ten free spins can be used in one go
 const c=GC.cost,p=GC.play;GC.cost=function(n){const d=this.d;return!this.tab&&n>1&&d.f>=n?{t:`หมุนฟรี เหลือ ${d.f}`,ok:1,fr:n}:c.call(this,n)};
 GC.play=function(n){const q=this.st=='idle'&&this.cost(n);p.call(this,n);if(q&&q.fr>1){this.d.f-=q.fr-1;PRO.save()}}}
