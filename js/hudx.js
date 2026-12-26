// The fight screen's own look: bars in gilded frames, buttons cut like stones. The three legends wear buttons of their own.
const HX={C:{},
 mix(a,b,t){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.max(0,Math.min(255,Math.round(v+(B[i]-v)*t))).toString(16).padStart(2,'0')).join('')},
 pt:(r,a)=>[50+r*Math.cos(a),50+r*Math.sin(a)],
 P:L=>L.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('')+'Z',
 uri:s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`,
 // outline of each cut, as [angle, radius]
 SH:{oct:()=>Array.from({length:8},(_,i)=>[(i+.5)*Math.PI/4,46]),hex:()=>Array.from({length:6},(_,i)=>[(i+.5)*Math.PI/3,47]),big:()=>Array.from({length:12},(_,i)=>[(i+.5)*Math.PI/6,47]),
  // a lotus seen from above
  lotus:()=>{const L=[];for(let i=0;i<8;i++)for(const[u,r]of[[-.5,37.5],[-.34,43],[-.16,46.5],[0,50],[.16,46.5],[.34,43]])L.push([(i+u)*Math.PI/4-Math.PI/2,r]);return L},
  // legends: a wheel of flame, a gold cloud with the fillet's curls, black iron with horns
  flame:()=>Array.from({length:20},(_,i)=>[i*Math.PI/10-Math.PI/2+(i%2?-.09:.10),i%2?38.5:49.5]),
  cloud:()=>{const L=[];for(let i=0;i<8;i++)for(let j=0;j<5;j++){const u=(j-2)/2.6,a=(i+.5+u*.5)*Math.PI/4;L.push([a,41.5+7*Math.sqrt(Math.max(0,1-u*u))])}return L},
  horn:()=>{const d=Math.PI/180;return[[-90,37],[-72,42],[-56,50],[-44,41],[-18,45],[-6,49.5],[8,42],[38,46],[52,42],[78,43],[90,50],[102,43],[128,42],[142,46],[172,42],[186,49.5],[198,45],[224,41],[236,50],[252,42]].map(([a,r])=>[a*d,r])}},
 gem(shape,c,rim,o={}){const k=[shape,c,rim,o.g|0].join();if(this.C[k])return this.C[k];const S=this.SH[shape](),out=S.map(([a,r])=>this.pt(r,a)),kf=o.k||.86,n=shape=='big'?12:8,F=Array.from({length:n},(_,i)=>(i+.5)*2*Math.PI/n),rf=shape=='big'||shape=='oct'||shape=='hex'?0:36.5;
  const face=rf?F.map(a=>this.pt(rf,a)):S.map(([a,r])=>this.pt(r*kf,a)),A=rf?F:S.map(q=>q[0]),R_=rf?F.map(()=>rf):S.map(q=>q[1]*kf),tab=A.map((a,i)=>this.pt(R_[i]*.66,a)),m=face.length;let f='';
  for(let i=0;i<m;i++){const j=(i+1)%m,a=(A[i]+A[j]+(A[j]<A[i]?2*Math.PI:0))/2,l=Math.cos(a+2.1);f+=`<path d="${this.P([face[i],face[j],tab[j],tab[i]])}" fill="${l>0?this.mix(c[1],c[0],l):this.mix(c[1],c[2],-l)}"/>`}
  const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="r" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${rim[0]}"/><stop offset=".45" stop-color="${rim[1]}"/><stop offset="1" stop-color="${rim[2]}"/></linearGradient><linearGradient id="t" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${this.mix(c[0],c[1],.35)}"/><stop offset="1" stop-color="${this.mix(c[1],c[2],.45)}"/></linearGradient></defs><path d="${this.P(out)}" fill="url(#r)" stroke="#1a060c" stroke-width="2.4" stroke-linejoin="round"/><path d="${this.P(face)}" fill="#1a060c" stroke="#1a060c" stroke-width="3.4" stroke-linejoin="round"/>${f}<path d="${this.P(tab)}" fill="url(#t)"/><path d="${this.P([tab[Math.floor(m*.55)%m],tab[Math.floor(m*.68)%m],tab[Math.floor(m*.8)%m],[50,50]])}" fill="#fff" opacity=".16"/>${o.x||''}</svg>`;
  return this.C[k]=this.uri(s)},
 // the ring round a portrait, open in the middle
 ring(shape,rim,gem){const k=['ring',shape,rim,gem].join();if(this.C[k])return this.C[k];const S=this.SH[shape](),a=S.map(([a,r])=>this.pt(r,a)),b=Array.from({length:8},(_,i)=>this.pt(37.5,(7.5-i)*Math.PI/4)),c=Array.from({length:8},(_,i)=>this.pt(40,(i+.5)*Math.PI/4));
  return this.C[k]=this.uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="r" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${rim[0]}"/><stop offset=".5" stop-color="${rim[1]}"/><stop offset="1" stop-color="${rim[2]}"/></linearGradient></defs><path fill-rule="evenodd" d="${this.P(a)}${this.P(b)}" fill="url(#r)" stroke="#1a060c" stroke-width="2.2" stroke-linejoin="round"/><path d="${this.P(c)}" fill="none" stroke="#fff4d0" stroke-opacity=".55" stroke-width="1.1"/><path d="M50 79 59 88 50 98 41 88Z" fill="${gem}" stroke="#1a060c" stroke-width="2"/><path d="M50 79 41 88 50 88Z" fill="#fff" opacity=".5"/></svg>`)},
 G:['#fff3c4','#e8a83a','#8a4a14'],
 T:{base:{r:['#fff3c4','#e8a83a','#8a4a14'],s:'oct',p:'oct'},
  nz:{r:['#ffe9a0','#ff7a1e','#a80c14'],s:'flame',p:'flame',k:['#ff9a4a','#e01a1a','#6a0612'],a:['#fff6dc','#ffcf7a','#e2741c'],u:['#ffe08a','#ff5a14','#a80812'],h:'#ff5a14',b:['#ffd06a','#ff3a14','#8a0610']},
  wk:{r:['#fffbe0','#ffc22e','#a86208'],s:'cloud',p:'cloud',k:['#ffe58a','#e09a12','#7a4206'],a:['#ffffff','#fff0b8','#e0a83a'],u:['#fffbe0','#ffc22e','#b86a06'],h:'#ffc22e',b:['#fff6c0','#ffb81e','#a86008']},
  lb:{r:['#a89ab0','#4a3e56','#14101a'],s:'horn',p:'horn',k:['#ff6a4a','#b80a1c','#3a0410'],a:['#ffe9d8','#e8a08a','#a02a2a'],u:['#ff8a5a','#d8101e','#4a0410'],h:'#ff1a30',b:['#ff8a5a','#e01020','#5a0410']}},
 // which set a fighter wears
 of(f){return!f?'base':f.god==2?'wk':f.god?'nz':f.lb?'lb':'base'},
 col(f){const c=f&&f.sk_&&f.sk_.c1&&f.sk_!==SKINS[f.id][0]?f.sk_.c1:f&&f.i&&f.i.c1;return/^#[0-9a-f]{6}$/i.test(c||'')?c:'#e3242f'},
 lx(f,a){return f.lb&&f.lsk?LXr(f.lsk,()=>a.map(h=>LXF(h))):a},
 side(e,f){const n=this.of(f),k=n+(f.lsk|0)+f.id;if(e.hx===k)return;e.hx=k;const T=this.T[n],b=T.b&&this.lx(f,T.b),r=n=='base';e.dataset.th=n;e.style.setProperty('--fr',this.ring(T.p,this.lx(f,T.r),b?b[1]:e.classList.contains('r')?'#ffb03a':'#ff3a3a'));for(let i=0;i<3;i++)b?e.style.setProperty('--f'+(i+1),b[i]):e.style.removeProperty('--f'+(i+1));if(r)for(const q of['--g1','--g2','--g3'])e.style.removeProperty(q);else this.lx(f,T.r).forEach((h,i)=>e.style.setProperty('--g'+(i+1),h))},
 btns(f){const n=this.of(f),c0=this.col(f),k=[n,c0,f.lsk|0,f.form|0].join();if(this.bk===k)return;this.bk=k;const T=this.T[n],E=$('#hud'),L=a=>this.lx(f,a),r=L(T.r),kk=T.k?L(T.k):[this.mix(c0,'#ffffff',.42),c0,this.mix(c0,'#12020a',.62)],S=(v,x)=>E.style.setProperty(v,x);E.dataset.th=n;E.dataset.fm=f.form|0;
  S('--gK',this.gem(T.s,kk,r));S('--gA',this.gem(n=='base'?'big':T.s,T.a?L(T.a):['#ffffff','#ffeccb','#d8a86a'],r));S('--gH',this.gem(n=='base'?'oct':T.s,n=='lb'?L(['#6a5a78','#2e2438','#0c0812']):['#8a5a8a','#4a2450','#1c0a22'],r));S('--gC',this.gem('hex',['#8ae0ff','#1f86d8','#0c2f6a'],r));
  S('--gU',this.gem(n=='base'?'lotus':T.s,['#7a5a6a','#4a2a3a','#1e0c16'],['#b8a890','#7a6450','#3a281c']));S('--gUr',this.gem(n=='base'?'lotus':T.s,T.u?L(T.u):['#fff0a8','#ff9a1e','#c0201a'],r));S('--gS',this.gem('hex',['#d8a0ff','#8a3ae0','#2e0c6a'],r));S('--gD',this.ring('oct',r,'#ff6a8a'));S('--hl',T.h?L([T.h])[0]:'#ffb03a')}
};
{const N='http://www.w3.org/2000/svg',R=(...L)=>HX.uri(`<svg xmlns="${N}" viewBox="0 0 100 100">${L.join('')}</svg>`),o=(n,r,a0=.5)=>HX.P(Array.from({length:n},(_,i)=>HX.pt(r,(i+a0)*2*Math.PI/n))),st=document.documentElement.style,DF=`<defs><linearGradient id="r" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#e8a83a"/><stop offset="1" stop-color="#8a4a14"/></linearGradient></defs>`;
 // the clock's medal, the marks for a won round, the stick
 st.setProperty('--tm',HX.uri(`<svg xmlns="${N}" viewBox="0 0 100 92" preserveAspectRatio="none">${DF}<path d="M14 2H86L98 30 72 78 50 90 28 78 2 30Z" fill="url(#r)" stroke="#1a060c" stroke-width="2.4"/><path d="M18 7H82L92 30 69 74 50 84 31 74 8 30Z" fill="#23091a"/><path d="M18 7H82L50 46Z" fill="#4a1630"/><path d="M8 30 18 7 50 46 31 74Z" fill="#35102a"/><path d="M50 46 69 74 50 84 31 74Z" fill="#180512"/></svg>`));
 const lot=(f,s)=>R(`<g fill="${f}" stroke="${s}" stroke-width="5" stroke-linejoin="round"><path d="M50 88C20 88 6 66 4 40c16 0 26 6 32 14M50 88C80 88 94 66 96 40 80 40 70 46 64 54"/><path d="M50 88C32 70 32 34 50 8 68 34 68 70 50 88Z"/></g>`);st.setProperty('--lo0',lot('#23091a','#a8845a'));st.setProperty('--lo1',lot('#ff4a5a','#ffe08a'));
 st.setProperty('--jo',R(DF,`<path fill-rule="evenodd" d="${o(8,48)}${HX.P(Array.from({length:8},(_,i)=>HX.pt(43,(7.5-i)*Math.PI/4)))}" fill="url(#r)" fill-opacity=".72"/><path d="${o(8,43)}" fill="#14040e" fill-opacity=".38"/>`,[0,1,2,3].map(i=>`<path transform="rotate(${i*90} 50 50)" d="M50 11 57 21H43Z" fill="#ffe08a" fill-opacity=".85"/>`).join('')));
 st.setProperty('--pz',HX.gem('oct',['#7a3a5a','#421a34','#1a0814'],HX.G));st.setProperty('--jn',HX.gem('oct',['#ffffff','#ffe6bc','#c8863a'],HX.G));
 // the numbers on a skill that is still resting
 const h=hud;hud=function(full){h(full);const me=G.me;if(!me||!me.M)return;if(full||HX.fk!==(me.form|0)+me.uid*9||HX.sd0!==me.sk_){HX.fk=(me.form|0)+me.uid*9;HX.sd0=me.sk_;HX.btns(me)}const[a,b]=G.duo(),D=HX.D||(HX.D=$$('#top .sd'));HX.side(D[0],a);HX.side(D[1],b);
  for(const k of['s1','s2','s3','ct']){const e=btn[k],c=me.cd[k],v=c>.05?c<1?'1':String(Math.ceil(c)):'';if(e.hn!==v)e.dataset.n=e.hn=v}const lt=(GFX.lo|0)>1||GFX.q==0;if(HX.lt!==lt){HX.lt=lt;$('#hud').classList.toggle('lite',lt)}}}
