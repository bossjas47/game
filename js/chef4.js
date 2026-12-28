// The cook after his own green soup: bare arms, a red face, and a steel bomb where the pantry used to be.
const CG1='#5aff3a',CG2='#d8ffb0',CGK='#e8a878',CGH='#d8604a',CGD='#8a4a26';
// ---------- the big bomb. p = middle, r = size; l takes everything that shines, F the places that spark
// three tastes, one face each. a,b = what shines, k,h = skin and blush, sc = size, K = how hard, sp = how fast
const FPS=[0,{a:CG1,b:CG2,k:CGK,h:CGH,d:'#2ac81e',n:'รสเขียว',t:'ตัวยักษ์',sc:1.42,hs:1.06,K:1.62,sp:1.08,pt:'#38342f',id:'chef2'},{a:'#ff5a1e',b:'#ffe08a',k:'#e88862',h:'#d02e1c',d:'#c81a0a',n:'รสแดง',t:'หมัดติดไฟ',sc:1.18,hs:1.10,K:1.50,sp:1.18,pt:'#4a1a16',id:'chef3'},{a:'#c05aff',b:'#f4d0ff',k:'#e0a098',h:'#a84ab8',d:'#7a1ed0',n:'รสม่วง',t:'ตัวจิ๋ววิ่งไว',sc:.78,hs:1.92,K:1.22,sp:1.95,pt:'#3a2a5a',id:'chef4'}];
let FP=FPS[1];const FPN=['chef','chef2','chef3','chef4'],fpOf=f=>FPS[f&&f.form]||FPS[1];
const cgBomb=(g,l,p,r,F,o={})=>{const at=(x,y,z,k=1)=>{const L=Math.hypot(x,y,z)||1;return[p[0]+x/L*r*k,p[1]+y/L*r*k,p[2]+z/L*r*k]};
 g.add(new THREE.IcosahedronGeometry(r,3),['#3a3f48','#8a919c',p[1]-r,p[1]+r],p,[0,0,0],1,.05);
 // seams and rivets
 const seam=(rx,ry,rz)=>{const E=new THREE.Euler(rx,ry,rz);g.add(tor(r*1.004,r*.022,4,28),'#2c3038',p,[rx,ry,rz],1,.03);for(let i=0;i<12;i++){const a=i/12*TAU,v=new V3(Math.cos(a),Math.sin(a),0).applyEuler(E),w=at(v.x,v.y,v.z,1.02),q=new V3(0,0,r*.10).applyEuler(E);g.add(ico(r*.038),'#a8b0ba',[w[0]+q.x,w[1]+q.y,w[2]+q.z],[0,0,0],1,.03)}};
 seam(PI/2,0,0);seam(0,.35,0);seam(0,PI/2+.35,0);
 // the neck, a lid, a rope that is already burning
 const cap=(x,y,z,s,L=.30)=>{const n=new V3(x,y,z).normalize(),E=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(YA,n)),e=[E.x,E.y,E.z],a=at(x,y,z,1.03),b=at(x,y,z,1.13);g.add(cyl(r*.34*s,r*.40*s,r*.16*s,10),['#4a505a','#9aa2ae',a[1]-.05,a[1]+.05],a,e,1,.04);g.add(cyl(r*.24*s,r*.26*s,r*.14*s,10),'#5a606c',b,e,1,.04);for(let i=0;i<6;i++){const q=i/6*TAU,v=new V3(Math.cos(q)*r*.31*s,r*.09*s,Math.sin(q)*r*.31*s).applyEuler(E);g.add(ico(r*.035*s),'#c0c8d2',[a[0]+v.x,a[1]+v.y,a[2]+v.z],[0,0,0],1,.02)}cfFuse(g,l,at(x,y,z,1.18),[n.x*L*s,n.y*L*s,n.z*L*s+.02],F)};
 for(const c of o.caps||[[0,1,0,1]])cap(...c);
 // a window, and what is behind it getting out
 const w=o.win||[-.25,-.05,.95];{const n=new V3(...w).normalize(),q=new THREE.Quaternion().setFromUnitVectors(ZA,n),E=new THREE.Euler().setFromQuaternion(q),e=[E.x,E.y,E.z],a=at(...w,1.0),b=at(...w,1.035);g.add(tor(r*.27,r*.065,6,16),['#6a727e','#c0c8d2',a[1]-.1,a[1]+.1],b,e,1,.04);for(let i=0;i<8;i++){const t=i/8*TAU,v=new V3(Math.cos(t)*r*.27,Math.sin(t)*r*.27,r*.05).applyQuaternion(q);g.add(ico(r*.034),'#d8dee6',[b[0]+v.x,b[1]+v.y,b[2]+v.z],[0,0,0],1,.02)}
  l.add(cyl(r*.25,r*.25,r*.05,14).rotateX(PI/2),FP.a,b,e,1,.02);const u=(dx,dy,k)=>{const v=new V3(dx*r,0,r*k).applyQuaternion(q);return[b[0]+v.x,b[1]+dy*r,b[2]+v.z]};
  for(const[dx,L,s]of[[-.12,.62,.07],[.03,.95,.09],[.15,.45,.055]]){tube(l,u(dx,-.10,.05),u(dx,-.10-L*.7,.10),r*s,r*s*.85,FP.a,6);l.add(ico(r*s*1.35,1),FP.b,u(dx,-.10-L*.72,.10),[0,0,0],[1,1.35,1],.02)}l.add(ico(r*.07,1),FP.b,u(-.05,.05,.10),[0,0,0],1,0)}
 // cracks where the heat shows
 for(const[x,y,z]of o.crk||[]){const c=at(x,y,z,1.02);for(let i=0;i<4;i++){const t=i*1.7;spike(l,c,[c[0]+Math.cos(t)*r*.16,c[1]+Math.sin(t)*r*.18,c[2]+.02*(i%2?1:-1)],r*.035,i%2?'#ffd86a':'#ff7a1e',3,.5)}}};
// ---------- his head: the same man, cooked
function cgHead(ck,v){const g=new GB();face(g,{skin:FP.k,iris:'#3a2a1a',brow:'#1c1410',bs:.1,sl:.10,eh:.9,w:1.0,long:1.10,mouth:'cheese',ears:1,nonose:1,fem:false});
 // the blush of a man who should have stopped at one spoon
 for(const[x,y,z,a,b,c]of[[.112,.066,0,.074,.050,.108],[.120,-.030,.080,.052,.040,.050],[.120,-.030,-.080,.052,.040,.050]])g.add(ico(1,2),[FP.h,'#e8745a',y-b,y+b],[x,y,z],[0,0,0],[a,b,c],.03);
 g.add(cone(.030,.088,5),[FP.h,'#c84a3a',-.07,.02],[.186,-.022,0],[0,0,-.20],[1,1,.95],.04);g.add(ico(.025,1),'#e8705a',[.198,-.056,0],[0,0,0],[1,.8,1.2],.03);
 for(const s of[-1,1]){g.add(cyl(.062,.062,.016,16),'#17151d',[.186,.006,s*.068],[0,s*-.16,PI/2],1,0);g.add(cyl(.053,.053,.024,16),['#1c8ae8','#8ae4ff',-.045,.05],[.188,.006,s*.068],[0,s*-.16,PI/2],1,0);g.plain(()=>{g.add(box(.004,.054,.011),'#f4fdff',[.204,.018,s*.068-.014],[.62,0,0],1,0);g.add(box(.004,.026,.007),'#f4fdff',[.204,.004,s*.068+.012],[.62,0,0],1,0)});tube(g,[.172,.012,s*.124],[.02,.020,s*.186],.0065,.0065,'#17151d',4);
  spike(g,[.196,-.079,s*.004],[.166,-.074,s*.080],.0135,'#1c1410',5,.8);spike(g,[.168,-.074,s*.072],[.152,-.056,s*.108],.0075,'#1c1410',4,.8);g.add(ico(.029,1),FP.h,[.02,-.02,s*.188],[0,0,0],[.6,1.35,.7],.03);spike(g,[.05,.07,s*.166],[.06,-.04,s*.176],.032,'#1c1410',4,.6);
  spike(g,[.186,.060,s*.030],[.172,.094,s*.108],.014,'#140e0c',4,.7)}
 tube(g,[.194,.012,-.016],[.194,.012,.016],.0075,.0075,'#17151d',4);spike(g,[.158,-.146,0],[.170,-.232,0],.034,'#1c1410',5,.8);g.add(ico(.172,2),'#1c1410',[-.052,.026,0],[0,0,0],[.98,1.0,1.04],.05);
 for(const[x,y,z]of[[.150,.085,.075],[.168,.052,-.112],[.120,-.09,.128]])g.add(ico(.013,1),'#d8f4ff',[x,y,z],[0,0,0],[1,1.6,1],0);
 if(v==2)for(let i=0;i<9;i++){const a=i*2.4,q=.05+.07*((i*.618)%1);spike(g,[-.02+Math.cos(a)*q,.30,Math.sin(a)*q],[-.05+Math.cos(a)*q*1.5,.50+.10*(i%3),Math.sin(a)*q*1.5],.060,['#fff0a0','#ffb02a','#ff6a1e','#ff3a10'][i%4],4,.6)}
 if(ck){CKH[ck](g);return g}
 // the hat survived. the band did better
 g.add(cyl(.200,.196,.056,14),[CFR,'#e8404a',.10,.15],[-.006,.128,0],[0,0,.07],1,.04);g.add(cyl(.196,.198,.036,14),['#f0e6da','#ffffff',.14,.20],[-.008,.168,0],[0,0,.07],1,.03);
 for(let i=0;i<8;i++){const a=i/8*TAU;g.add(ico(.102,1),['#ddd2cc',CFW,.18,.34],[-.012+Math.cos(a)*.128,.240+.012*Math.sin(i*2.2),Math.sin(a)*.134],[i,i*.7,0],[1,.88,1],.07)}g.add(ico(.158,1),['#e8ded6','#ffffff',.22,.42],[-.016,.272,0],[0,.4,0],[1.05,.72,1.05],.07);
 spike(g,[-.190,.128,.05],[-.330,.165,.130],.046,CFR,4,.4);spike(g,[-.190,.122,.05],[-.330,.058,.120],.042,'#a81c24',4,.4);g.add(ico(.030),CFR,[-.194,.126,.052],[0,0,0],1,.06);return g}
// ---------- the rest of him
function cgParts(v=1,ck){FP=FPS[v];const F=[],GL=new GB(),BM=new GB(),R_=.40,BP=[-.435,-.225,0],P={head:cgHead(ck,v),...hum({skin:FP.k,build:'B',fat:1.2,fem:false,aw:1.56,hz:1.62,lw:1.30,wear:[],sleeve:FP.k,arms:'bare',arm:FP.k,wrap:null,pant:FP.pt,belt:'#6a2028',belt2:'#8a2c34',skirts:[],shin:FP.k,shin2:FP.k,foot:'#1c1a1c',toe:'#2c2a2c'})},c=P.chest,l=GL;
 // a belly that has tasted everything
 c.add(new THREE.IcosahedronGeometry(1,3),['#e09a6c','#f0b88a',-.50,-.22],[.082,-.375,0],[0,0,0],[.236,.190,.248],.04);c.add(ico(.016,1),'#a8603c',[.317,-.395,0],[0,0,0],[.5,1,1],0);
 for(const s of[-1,1]){c.add(new THREE.IcosahedronGeometry(1,2),['#d88a60','#ecb084',-.18,-.02],[.105,-.112,s*.098],[0,s*.1,.1],[.092,.082,.108],.04);c.add(ico(.0165,1),'#a85a40',[.196,-.140,s*.112],[0,0,0],[.5,1,1],0);
  // shoulders like two loaves, red from the heat
  c.add(ico(.122,2),['#d8785a',FP.k,-.08,.06],[.0,-.022,s*.232],[0,0,0],[1,1,1],.04)}
 // straps: over the shoulders, across to a ring, round under the arms
 const EL=[[[.082,-.375,0],[.236,.190,.248]],[[.105,-.112,.098],[.096,.084,.110]],[[.105,-.112,-.098],[.096,.084,.110]]],sf=(A,y)=>{const u=Math.cos(A),v=Math.sin(A),b=torso(A,y);let m=Math.hypot(b[0],b[2])*1.34;for(const[c,r]of EL){const a=u*u/r[0]**2+v*v/r[2]**2,B=-2*(c[0]*u/r[0]**2+c[2]*v/r[2]**2),C=(c[0]/r[0])**2+(c[2]/r[2])**2+((y-c[1])/r[1])**2-1,D=B*B-4*a*C;if(D>0)m=Math.max(m,(-B+Math.sqrt(D))/2/a)}return[u*(m+.022),y,v*(m+.022)]};
 const S=(a,b,w=.030)=>{const n=8;let q=null;for(let i=0;i<=n;i++){const u=i/n,A=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,v=sf(A,y);if(q)tube(c,q,v,w*.95,w*.95,i%2?'#6a3418':'#7a4022',5);q=v}return q};
 for(const s of[-1,1]){S([s*.95,.010],[s*.10,-.200]);S([s*.10,-.210],[s*1.15,-.300]);S([s*1.15,-.300],[s*2.2,-.28]);
  const b=sf(s*.60,-.075);c.add(box(.030,.070,.066),'#d8d2ca',b,[s*.75,-s*.60,0],1,.02);c.add(box(.036,.038,.034),'#6a3418',b,[s*.75,-s*.60,0],1,0)}
 {const b=sf(0,-.205);c.add(tor(.040,.014,6,14),['#b8b2aa','#f0eae2',-.24,-.16],[b[0]+.012,b[1],0],[0,PI/2,-.25],1,.02)}
 P.hips.add(cyl(.236,.226,.085,14),['#5a1a24','#9a303a',-.04,.05],[.016,.012,0],[0,0,0],[1,1,1.06],.05);
 // the bomb, and two belts that promise to hold it
 if(ck=='su')CKB.maki(BM,l,BP,R_,F,{rot:[0,.55,0]});else if(ck=='bq')CKB.pan(BM,l,[BP[0]-.02,BP[1]+.02,0],R_*.94,F,{rot:[0,.2,.10]});else if(v==2)CKB.gas(BM,l,BP,R_,F);else cgBomb(BM,l,BP,R_,F,{caps:[[.10,1,.12,1],[-.35,.62,.78,.50,.30],[-.20,.30,-1,.50,.30]],win:[-.42,-.10,.92],crk:[[-.7,.55,.5],[-.95,-.1,-.3],[-.2,.8,-.5]]});
 for(const s of[-1,1])BM.add(new THREE.TorusGeometry(R_*1.025,.030,4,30).scale(1,1,1.7),['#6a3418','#9a5630',-.6,.15],BP,[s*.80,0,0],1,.04);BM.add(box(.034,.115,.115),'#d8d2ca',[BP[0]-R_*1.06,BP[1],0],[.78,0,0],1,.03);BM.add(box(.040,.060,.060),'#6a3418',[BP[0]-R_*1.06,BP[1],0],[.78,0,0],1,.03);
 // veins of the soup in both arms
 for(const[k,s]of[['uaA',1],['uaB',-1]]){tube(P[k],[.075,-.05,.030*s],[.092,-.14,.010*s],.0085,.0085,'#c86a4a',4);tube(P[k],[.092,-.14,.010*s],[.070,-.22,.034*s],.0085,.006,'#c86a4a',4);P[k].add(ico(.090,2),[FP.k,'#f0b486',-.18,-.04],[.024,-.115,0],[0,0,0],[1,1.2,1],.04)}
 for(const k of['faA','faB'])P[k].add(ico(.082,2),[FP.k,'#eaae80',-.14,.0],[.006,-.075,0],[0,0,0],[1,1.35,1],.04);
 // trousers like two sacks, tied at the ankle
 for(const k of['shA','shB']){P[k].add(cyl(.118,.142,.17,9),['#2c2824','#443e38',-.22,-.02],[0,-.110,0],[0,0,0],1,.08);P[k].add(cyl(.092,.146,.10,9),['#221f1c','#38342f',-.30,-.18],[0,-.243,0],[0,0,0],1,.07);P[k].add(cyl(.098,.098,.022,9),'#7a5434',[0,-.292,0],[0,0,0],1,.04);P[k].add(cyl(.112,.098,.030,9),'#38342f',[0,-.318,0],[0,0,0],1,.08);spike(P[k],[.02,-.292,.09],[.05,-.315,.17],.016,'#7a5434',4,.6)}
 for(const k of['thA','thB'])P[k].add(ico(.120,1),['#2c2824','#48423c',-.3,.0],[0,-.16,0],[0,0,0],[1.02,1.5,1.08],.08);
 for(const[k,v]of[['_l',{chest:GL,head:new GB()}],['_f',F],['_b',BM]])Object.defineProperty(P,k,{value:v,enumerable:false});FP=FPS[1];return P}
function cgBuild(r){const fp=r.fp=FPS[FPN.indexOf(r.id)]||FPS[1],v=FPS.indexOf(fp);r.gl=MAT.glow.clone();const m=r.gp._l.chest.mesh(r.gl,false);m.userData.ng=1;r.n.chest.add(m);r.cfL=m;r.bm=r.gp._b.mesh(r.mat);r.n.chest.add(r.bm);r.cfF=r.gp._f;r.tip=.30;r.mk=.3;r.w2=new THREE.Group();r.piv.add(r.w2);
 // two fists: a shell of heat round each, only as big as it needs to be
 r.fs=[0,1].map(i=>{const q=new THREE.Mesh(CGG('fst',()=>{const g=new GB();for(let i=0;i<11;i++){const a=i*2.4,y=-.06+.16*((i*.618)%1);spike(g,[Math.cos(a)*.05,y*.4,Math.sin(a)*.05],[Math.cos(a)*.10,y+.16,Math.sin(a)*.10],.052,['#fff0a0','#ffb02a','#ff6a1e'][i%3],4,.7)}g.add(ico(.10,1),'#ff8a1e',[0,0,0],[0,0,0],1,.1);return g.geo()}),r.gl);q.userData.ng=1;q.visible=false;r.piv.add(q);return q});
 r.orb=(q,dt)=>{const T=performance.now()*.001,h=q.hot||0,z=q.fh_||[.0,0];q.gl.color.setScalar(.92+.22*Math.abs(Math.sin(T*(5+h*30)))+h*.6);q.fs.forEach((m,i)=>{const n=q.n[i?'faB':'faA'],k=Math.max(z[i]||0,i?0:q.fst_||0,v==2&&!q.nof?1.25:0);m.visible=k>.03;if(!m.visible)return;m.position.set(0,-.30,0).applyQuaternion(n.quaternion).add(n.position);m.rotation.set(0,T*9+i,0);m.scale.setScalar(k*(1.0+.14*Math.sin(T*34+i*2)))});
  if(dt>0&&q.root.visible){if(R()<dt*(9+h*90)){const F=q.cfF[Math.floor(R(q.cfF.length))],v=_v3.set(...F).applyMatrix4(q.n.chest.matrixWorld);fx.em(fx.spark,{x:v.x,y:v.y,z:v.z,vx:R(-1,1)*(1+h*2),vy:R(.6,2.2)*(1+h),vz:R(-.6,.6),g:4,d:R(.25,.5),s:R(.05,.10),c:lin(R()<.5?'#fff0a0':'#ff8a1e')})}
   // it drips, and he steams
   if(R()<dt*3.2){const v=_v3.set(-.56,-.52,.36).applyMatrix4(q.n.chest.matrixWorld);fx.em(fx.spark,{x:v.x,y:v.y,z:v.z,vy:-.2,g:9,d:.55,s:.09,c:lin(fp.a)})}if(R()<dt*2.6){const v=_v3.set(-.02,.0,(R()<.5?1:-1)*.22).applyMatrix4(q.n.head.matrixWorld);fx.em(fx.puff,{x:v.x,y:v.y,z:v.z,vx:R(-.5,.5),vy:R(.4,1),dr:1.4,d:R(.5,.9),s:R(.08,.17),c:lin('#fff4ec'),al:.45})}}}}
const CGC={},CGG=(k,f)=>CGC[k]||(CGC[k]=f());
for(let v=1;v<4;v++){const p=FPS[v];FO[p.id]={base:null,parts:(id,sk)=>cgParts(v,sk&&sk.ck),build:cgBuild,hs:p.hs,sc:p.sc,la:1.0,v:'cg_',hp:1000,tip:.3,ropes:[]};POB[p.id]=p.d;FO[p.id].base=pose({...CH.chef.base,hy:.82,ln:.24,hd:-.06,tw:.55,ax:.40,ay:-.18,az:.24,wa:.4,wy:0,bx:.22,by:-.34,bz:-.40,wb:0,fax:-.44,faz:.22,fbx:.36,fbz:-.18,g:0})}

