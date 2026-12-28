// House rules. Three flavours are for fun: when points are at stake the tube stays in his pocket.
const CGN={rk:()=>!!(LD.live||LD2.live||G.rkb),no(f){if(f!==G.me||this.t&&performance.now()-this.t<1500)return;this.t=performance.now();SND.p('ui');toast('แรงก์ห้ามใช้ยา ใช้ได้ทุกโหมดที่เหลือ')},
 SK:[[],[],[],[]],TX:['ปกติ','เขียว','แดง','ม่วง']};
{const v=CGF.vial;CGF.vial=function(){v.call(this);const b=this.bt;if(b){const k=CGN.rk();b.style.opacity=k?.34:'';b.style.filter=k?'grayscale(1)':''}};
 // the smallest one has the smallest voice
 const o=SND.voice;SND.voice=function(k,ch){const t=/^c[fg]_/.test(k)&&ch=='chef'&&(G.f||[]).some(f=>f.cx&&f.form==3);if(!t)return o.call(this,k,ch);this.vpr=1.34;try{return o.call(this,k,ch)}finally{this.vpr=0}};
 // his page: four bodies to look at, and what each can do
 const he=heroScr,kit=z=>{const L=$$('#hrS li');$('#hero').classList.toggle('c2_',!!z);(z?CGS[z].map((n,i)=>[CGIS[z][i],n]):[[CFI,'ตู้ม!'],[CGV,'ยาปรุงลับ 3 รส']]).forEach(([g,n],i)=>{if(!L[i])return;L[i].querySelector('svg').innerHTML=g;L[i].querySelector('span').textContent=n});
  let e=$('#cgK');if(!z){if(e)e.remove();return}if(!e){e=document.createElement('p');e.id='cgK';$('#hrS').after(e)}e.textContent='อันติ บุฟเฟต์ล้างแมพ, ท่าจับกิน, พุงเด้งสวนกลับ'},
  row=z=>{$$('#cgR button').forEach(b=>b.classList.toggle('on',+b.dataset.cg===z))};
 heroScr=function(c,s){he(c,s);$('#hero').classList.remove('c2_');let r=$('#cgR');if(hc!='chef'){if(r)r.remove();const e=$('#cgK');if(e)e.remove();return}if(!r){r=document.createElement('div');r.id='cgR';r.setAttribute('role','group');r.setAttribute('aria-label','ดูร่างจากยา 3 รส');r.innerHTML=CGN.TX.map((n,i)=>`<button type="button" data-cg="${i}" style="--c:${i?FPS[i].a:'#e8d8c8'}"><i></i>${n}</button>`).join('');$('#hrS').before(r)}const f=G.f&&G.f[0],z=f&&f.cx?f.form|0:0;row(z);kit(z)};
 $('#app').addEventListener('click',e=>{const b=e.target.closest('[data-cg]'),f=G.f&&G.f[0];if(!b||!f||!f.cx)return;SND.init();const z=+b.dataset.cg;if(z===(f.form|0))return;f.setForm(z);f.st='idle';SND.p(z?'cgB':'cgp');const p=FPS[z]||{a:'#fff6e0',b:'#fff6e0'};if(!RM)G.flash(p.b,.6);if(z){G.gfx('c_bl',f.x,1.2,1,1.2,.6,z==3?2:z==2?0:1);fx.ring(f.x,.06,0,4,p.a,.5,true)}CHF.vox();SND.voice(z?'cg_up':'cf_intro','chef');row(z);kit(z)});
 const ow=PRO.own;PRO.own=function(c,i){return c=='chef'?i>=0&&i<3&&XAC.mine():ow.call(this,c,i)};
 const h=hub;hub=function(){h();if(XAC.mine()&&PRO.d.tu)MAIL.put('ยาของเชฟตู้มมี 3 รสแล้ว',['กินแล้วสุ่มได้ 1 รส เขียวตัวยักษ์ แดงหมัดติดไฟ ม่วงตัวจิ๋ววิ่งไว แต่ละรสมีสกิลและฉากตายคู่ของตัวเอง','ร่างใหม่มีอันติบุฟเฟต์ล้างแมพ ท่าจับกิน และพุงเด้งสวนกลับ','ได้สกินเชฟซูชิกับเชฟหมูกระทะฟรี'],0,['ไปดูตัวละคร','cf','see'],'chef3')}}
