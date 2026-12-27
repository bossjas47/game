// Every arena has a piece of its own, written for it: [title, length of the loop, KB, where the tune proper begins].
// Played with the FluidR3 GM instruments by Frank Wen (MIT licence). The scores are ours.
const TUNE={
m_roof:['ฝนบนหลังคา',63.1578912,749,6.316],
m_fire:['บ้านที่ไม่มีใครดับ',61.3953515,729,5.581],
m_pond:['กลีบบัวลอย',71.6417914,849,7.164],
m_dawn:['ไม่มีใครชนะ',64.7619048,768,7.619],
m_sea:['สายน้ำใต้วัง',82.7586168,979,8.276],
m_volcano:['หัวใจภูเขา',56.0000000,665,5.6],
m_peach:['ลิงขโมยท้อ',66.0000000,783,6.0],
m_moon:['เต้นรำในวังเปล่า',61.3636281,728,4.091],
m_hell:['รายชื่อคนตาย',64.2857143,762,4.286],
m_heaven:['ประตูทองเปิด',64.8648753,769,6.486],
m_naihe:['น้ำแกงถ้วยสุดท้าย',62.4000000,740,19.2],
m_mirror:['เศษที่จำไม่ได้',60.6896599,720,5.517],
m_heaven2:['โคมที่ยังอุ่น',66.6666667,790,6.667],
m_page:['พู่กันไม่มีหมึก',69.5652154,824,6.957],
m_yester:['เช้าวันเดิม',80.0000000,947,7.273],
m_loop:['นาฬิกาที่ไม่ตี',64.3902494,764,5.854],
m_u_roof:['โถงไม้ลั่น',57.1428571,679,5.714],
m_u_volcano:['วิ่งบนธารไฟ',58.6666667,697,2.667],
m_u_sea:['ทองของคนจม',76.5217460,906,6.957],
m_u_heaven:['เกาะที่ไม่มีพื้น',61.3953515,729,5.581]};
{for(const k in TUNE){SND.files[k]='au/'+k+'.mp3?m=1';SND.loop[k]=TUNE[k][1]}
 // two arenas share the id "heaven": the second one is the ruined one
 const seen={};MAPS.forEach(m=>{const k='m_'+m.id+(seen[m.id]?2:'');seen[m.id]=1;if(TUNE[k])m.music=k});for(const k in MAPS)if(isNaN(k)&&TUNE['m_'+k])MAPS[k].music='m_'+k;
 // scenes that used one loud piece everywhere now sound like the place they happen in
 for(const k in SC)if(SC[k].mu=='battle2'&&MAPS[SC[k].m])SC[k].mu=MAPS[SC[k].m].music;
 // falling through the floor changes the band too; a transformation or a boss keeps its own
 const to=BRK.to;BRK.to=function(k){const a=map&&MAPS[map.i]&&MAPS[map.i].music;to.call(this,k);const b=MAPS[k]&&MAPS[k].music;if(b&&SND.want===a&&a!==b)SND.music(b)};
 // its bytes are brought in quietly beforehand, unpacked only if somebody falls
 const st=G.startRound;let wt=0;G.startRound=function(...a){const r=st.apply(this,a);clearTimeout(wt);wt=setTimeout(()=>{const L=BRK.low(),k=L&&MAPS[L].music;if(!k||!TUNE[k]||SND.buf[k]||!SND.ctx||G.tw||G.tm||!/play|intro/.test(G.state))return;fetch(SND.files[k]).then(r=>r.arrayBuffer()).then(b=>{SND.pre=SND.pre||{};for(const q in SND.pre)if(/^m_u_/.test(q))delete SND.pre[q];SND.pre[k]=b}).catch(()=>{})},9000);return r};
 // choosing an arena lets you hear it, from where the tune starts
 const s=sel;sel=function(){s();const m=MAPS[cfg.map],t=m&&TUNE[m.music],e=$('#mapsub');if(t&&e)e.insertAdjacentHTML('beforeend',`<span class="tnm">เพลง ${t[0]}</span>`)};
 const hear=m=>{const t=m&&TUNE[m.music];if(!t||!SND.on)return;SND.init();if(SND.want!=m.music){SND.at=[m.music,t[3]];SND.music(m.music)}};
 $('#app').addEventListener('click',e=>{const b=e.target.closest('[data-m],[data-k]');if(!b||!b.closest('#maps,#nmaps')||NET.on&&!NET.host)return;const i=b.dataset.m??b.dataset.k;if(MAPS[i]&&/setup|net/.test($('#app').dataset.s))hear(MAPS[i])})}
// The spirit companions are gone. Their number stays at zero so rooms with older copies still line up, and what was spent comes back.
{const E=MA.eq,C=MA.clean;MA.eq=function(c){return[...E.call(this,c).slice(0,7),0]};MA.clean=function(e){return[...C.call(this,e).slice(0,7),0]};
 const h=hub;hub=function(){h();const d=PRO.d,p=d&&d.pt;if(!p)return;delete d.pt;const o=Object.values(p.own||{}),n=o.length+Math.max(0,p.egg|0);if(o.length||(p.egg|0)>1||(p.tr|0)>3){const lv=o.reduce((a,x)=>{let l=1;x=+x||0;while(l<20&&x>=30+15*l){x-=30+15*l;l++}return a+l-1},0);MAIL.put('คืนทองค่าสัตว์คู่ใจ',['เอาระบบสัตว์คู่ใจออกจากเกมแล้ว ของที่เคยลงไปคืนเป็นทองให้ทั้งหมด','สัตว์และไข่ตัวละ 30,000 ทอง บวกค่าเลี้ยงและขนมที่เหลือ'],{gold:n*30000+lv*1000+Math.min(200,p.tr|0)*500})}else PRO.save()}}
