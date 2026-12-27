// Zhao Yun, the general who went in seven times and came out seven times. Two bodies: the young man in silver, and the one the silver dragon stands behind.
// Everything he throws is written in the reds and golds of the dragon general and painted by the same machine (lubu5.js): sets 9-13 are his five coats, 14-18 the dragon that goes with each.
Object.assign(LXT,{9:{r:'#1c74f0',g:'#eaf4ff'},10:{r:'#e0334a',g:'#fff0e4'},11:{r:'#12a878',g:'#eefff4'},12:{r:'#8a4cf0',g:'#f2e8ff'},13:{r:'#ffae1c',g:'#fff6cc'},
 14:{r:'#aebfd8',g:'#4ab4ff'},15:{r:'#f0b8bc',g:'#ff3a4a'},16:{r:'#a8dcc4',g:'#2ee09a'},17:{r:'#c4b0ea',g:'#a86aff'},18:{r:'#f4dc9a',g:'#ffb020'}});
const ZKi=s=>{const i=s&&SKINS.zhao?SKINS.zhao.indexOf(s):0;return i>0&&i<5?9+i:9},ZDi=id=>(id>=9&&id<14?id:9)+5;
const ZSK='#f6d2b4',ZSV='#a9b2bf',ZSV2='#d9e0e8',ZST='#7c8696',ZSD='#525c6c',ZBL='#2458b4',ZBL2='#173c86',ZBL3='#4a8ae0',ZWH='#f7f9fd',ZHR='#3a2721',ZHR2='#6e4b3c',ZLT='#3a2c28',ZTQ='#2fa6b8';
// what is added inside counts as hair: it shines like hair and swings with the head
const zHair=(g,f)=>{const a=g.g_.length;f();for(let i=a;i<g.g_.length;i++)g.g_[i]=1};
// a small dragon mask looking along +x (or along d), for the chest, the belt, the shoulders and the spear
const zMask=(g,l,p,s,c=[ZST,ZSV2],ry=0,rz=0,eye='#3aa4ff')=>{const M=new THREE.Matrix4().compose(new V3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,rz,'YXZ')),new V3(s,s,s)),P=q=>new V3(...q).applyMatrix4(M).toArray(),sp=(b,t,r,k,n=4,f=.6)=>spike(g,P(b),P(t),r*s,k||[c[0],c[1],p[1]-s*.8,p[1]+s*.9],n,f),cc=[c[0],c[1],p[1]-s*.7,p[1]+s*.7];
 g.add(ico(.40*s,1),cc,P([.02,.12,0]),[0,ry,rz],[.62,.80,1.12],.1);g.add(box(.40*s,.26*s,.42*s),cc,P([.20,-.16,0]),[0,ry,rz-.3],1,.1);g.add(box(.20*s,.12*s,.34*s),c[1],P([.36,-.10,0]),[0,ry,rz-.3],1,.08);
 for(const q of[-1,1]){sp([.05,.34,q*.18],[-.10,1.02,q*.62],.13,0,5,.8);sp([.0,.72,q*.42],[.10,1.02,q*.30],.07);sp([.02,.10,q*.34],[-.12,.36,q*.86],.13);sp([.02,-.10,q*.32],[-.10,-.12,q*.80],.12);sp([.08,-.28,q*.26],[.0,-.58,q*.56],.11);sp([.30,-.24,q*.14],[.36,-.50,q*.13],.045,ZWH);sp([.20,.20,q*.10],[.24,.34,q*.46],.075,c[0]);if(l)l.add(oct(.075*s),eye,P([.27,.09,q*.20]),[0,ry,rz],[.6,.7,1.3],0)}
 sp([.22,.18,0],[.16,.62,0],.10)};
// the headband: a plate of silver with a dragon's brow
const zBand=(g,l,k)=>{const c=[ZST,ZSV2,.05,.17];for(let i=0;i<13;i++){const a=(i-6)*.235,C=Math.cos(a),S=Math.sin(a),w=Math.abs(i-6);g.add(box(.020,.038+.014*(w<2),.050),c,[-.010+C*.187,.096+.004*w*.3,S*.187],[0,-a,0],1,.05);g.add(box(.026,.009,.053),ZSV2,[-.010+C*.189,.117+.007*(w<2),S*.189],[0,-a,0],1,0);g.add(box(.026,.009,.053),ZST,[-.010+C*.189,.075-.007*(w<2),S*.189],[0,-a,0],1,0)}
 for(const s of[-1,1]){spike(g,[.196,.105,s*.018],[.190,.185,s*.062],.022,c,4,.5);spike(g,[.194,.100,s*.040],[.168,.160,s*.112],.020,c,4,.5);spike(g,[.196,.085,s*.012],[.186,.040,s*.040],.015,ZST,4,.5)}
 g.add(oct(.036),ZSV2,[.198,.100,0],[0,0,0],[.45,1.25,.85],0);l.add(oct(.021),k?'#5ad0ff':'#2f8cff',[.214,.100,0],[0,0,0],[.5,1.3,.9],0)};
function zHead(k){const g=new GB(),l=new GB(),A=k?'#8fa6c8':ZHR,B=k?'#f6faff':ZHR2,h=(a,b)=>[A,B,a,b];
 face(g,{skin:ZSK,s:1.18,es:'h_zhao',iris:k?'#2f9cff':'#6e3a1c',brow:k?'#6f86aa':'#2c1c18',br:'fierce',ang:9,op:.94,mouth:k?'flat':'cocky',ink:'#24120e',ns:'#c98f74',mc:'#7a2c2a',ears:1});
 zHair(g,()=>{g.add(ico(.176,1),h(-.1,.24),[-.036,.052,0],[0,0,0],[1,1.0,1.03],.08);
  // parted over the brow, long at the temples
  for(const s of[[.085,.175,.020,.212,.060,.085,.052],[.085,.175,-.010,.216,.045,-.045,.050],[.090,.175,.055,.196,.030,.135,.052],[.090,.175,-.050,.196,.030,-.125,.052],[.05,.165,.110,.130,-.02,.186,.054],[.05,.165,-.105,.130,-.02,-.182,.054],[.02,.10,.155,.095,-.185,.176,.044],[.02,.10,-.155,.095,-.185,-.174,.044],[-.02,.08,.160,.030,-.150,.200,.050],[-.02,.08,-.160,.030,-.150,-.198,.050],
   [-.08,.04,.140,-.120,-.120,.180,.070],[-.08,.04,-.140,-.120,-.120,-.180,.070],[-.13,.03,.06,-.215,-.130,.08,.082],[-.13,.03,-.06,-.215,-.130,-.08,.082],[-.14,.10,0,-.260,-.03,0,.080],[.06,.19,.0,.115,.275,.050,.045],[.02,.20,-.03,.060,.300,-.075,.045]])spike(g,s.slice(0,3),s.slice(3,6),s[6],h(-.12,.22),4);
  // drawn up to the knot
  for(let i=0;i<9;i++){const a=i/9*TAU,c=Math.cos(a),s=Math.sin(a);spike(g,[-.05+c*.13,.12+.02*c,s*.135],[-.105+c*.02,.285,s*.02],.052,h(.08,.28),4,.7)}
  // the tail itself starts here, the rest is a rope of hair
  for(const s of[[-.10,.27,0,-.17,.44,.05,.085],[-.10,.27,0,-.23,.45,-.05,.085],[-.10,.27,.02,-.32,.36,.075,.082],[-.10,.27,-.02,-.33,.34,-.07,.082],[-.11,.27,0,-.29,.43,0,.095],[-.09,.28,0,-.08,.40,0,.055]])spike(g,s.slice(0,3),s.slice(3,6),s[6],k?['#c8d8ee','#ffffff',.28,.46]:[ZHR,ZHR2,.28,.46],4)});
 // the ring round the knot, a blue jewel in it
 g.add(cyl(.058,.066,.052,10),[ZST,ZSV2,.23,.30],[-.105,.275,0],[0,0,.42],1,.04);g.add(tor(.064,.012,4,12),ZBL,[-.094,.250,0],[PI/2,-.42,0],1,.03);g.add(tor(.056,.010,4,12),ZSV2,[-.118,.302,0],[PI/2,-.42,0],1,.03);spike(g,[-.052,.280,0],[-.028,.350,0],.022,ZSV2,4,.5);l.add(oct(.020),k?'#5ad0ff':'#2f8cff',[-.044,.288,0],[0,0,.4],[.6,1.3,1],0);
 zBand(g,l,k);
 // the band is tied behind
 g.add(tor(.184,.020,4,18),[ZBL2,ZBL3,.04,.16],[-.02,.095,0],[PI/2,.05,0],[1,1,1],.04);g.add(ico(.034),ZWH,[-.205,.090,0],[0,0,0],[1,.9,1.2],.05);for(const s of[-1,1])g.add(cone(.030,.075,4),ZWH,[-.212,.098,s*.045],[s*1.35,0,0],[.6,1,1],.05);
 if(k){for(const s of[-1,1])for(const[a,b,r]of[[[.02,.16,s*.13],[-.20,.42,s*.27],.034],[[-.10,.30,s*.205],[-.09,.47,s*.31],.022],[[-.05,.235,s*.170],[-.27,.27,s*.33],.021],[[.05,.12,s*.17],[-.06,.21,s*.28],.020]])spike(l,a,b,r,['#2f9cff','#f0fbff',.12,.42],5,.7);
  for(const s of[-1,1]){spike(l,[.150,-.030,s*.118],[.110,-.052,s*.152],.010,'#5ad0ff',4,.4);spike(l,[.146,-.050,s*.112],[.104,-.080,s*.142],.008,'#5ad0ff',4,.4)}}
 return{g,l}}
// the great shoulder: dragon's brow, a turquoise lining, three plates falling
const zPad=(g,l,z,k)=>{const q=k?1.14:1,c=[ZST,ZSV2,-.09,.10];g.add(ico(.108*q,1),c,[0,.018,z*.022],[z*.25,0,0],[1.10,.74,1.02],.08);
 for(let i=0;i<3;i++){const y=-.045-.040*i,r=(.112+.008*i)*q;g.add(cyl(r*.88,r,.044,9),i==1?[ZTQ,'#8ae0e8',y-.02,y+.02]:[ZST,ZSV,y-.02,y+.02],[0,y,z*(.014+.012*i)],[z*.30,0,0],[1.02,1,.92],.08);g.add(tor(r*.99,.0085,4,14),ZSV2,[0,y-.020,z*(.017+.012*i)],[PI/2+z*.30,0,0],[1.02,.92,1],.04)}
 zMask(g,l,[.012,.050*q,z*.086*q],.105*q,[ZST,ZSV2],-z*PI/2,.12);
 for(const[a,b,r]of[[-.07,.07,.030],[-.02,.10,.034],[.06,.07,.028]])spike(g,[a,.06*q,z*.02],[a-.05,(.06+b+(k?.05:0))*q,z*(.09+.02*q)],r,c,4,.5)};
function zParts(k=0){const H=zHead(k),G2=[new GB(),new GB(),new GB(),new GB()],P={head:H.g,...hum({skin:ZSK,fat:1.02,aw:1.04,lw:1.0,top:ZWH,top2:ZBL,wear:[['robe',{top:ZWH,trim:ZBL}],['plate',{top:k?'#c8d2de':ZSV,trim:ZST}],['hicol',{a:ZBL,b:ZWH},[0,-.012,0],[1.02,.80,1.02]]],
  sleeve:ZWH,arm:ZWH,wide:0,brace:ZST,brace2:ZSV2,pant:'#232a3a',belt:ZLT,belt2:ZSV,skirts:[['robeS',{a:ZWH,b:ZBL},[1.0,.74,1.0]],['tasset',{a:ZSV,b:ZST},[1.03,.92,1.03]]],
  hips:g=>{g.pc('tails',{a:ZBL,b:ZWH,c:ZBL2},[.012,0,0],[1.06,.86,.80]);g.pc('tailb',{a:ZBL2,b:ZWH},[-.01,0,0],[1.0,.86,1])},
  shin:ZST,shin2:ZSV2,greave:{a:ZSV,b:ZSV2,gem:'#2f8cff'},knee:ZSV2,foot:ZSD,toe:ZSV2})},L={head:H.l,chest:G2[0],hips:G2[1],uaA:G2[2],uaB:G2[3]};
 const c=P.chest,h=P.hips;
 // breast: a dragon's face, two rivets, plates below it
 zMask(c,L.chest,[.146,-.160,0],.150,[ZSD,ZSV2]);for(const s of[-1,1]){c.add(cyl(.020,.020,.018,8),ZSV2,[.128,-.050,s*.098],[0,0,PI/2],1,0);c.add(cyl(.011,.011,.024,8),ZBL,[.130,-.050,s*.098],[0,0,PI/2],1,0);
  // whiskers of cloud engraved beside it
  for(const[a,b]of[[[.70,-.12],[1.05,-.07]],[[.62,-.20],[1.05,-.21]],[[.55,-.27],[.95,-.30]]])tube(k?L.chest:c,torso(s*a[0],a[1],1.09),torso(s*b[0],b[1],1.09),.0062,.003,k?'#4ab8ff':ZSD,4)}
 // belt: a face of silver
 zMask(h,L.hips,[.162,.030,0],.092,[ZSD,ZSV2]);for(const s of[-1,1])for(const a of[.55,.95])h.add(cyl(.017,.017,.016,7),ZSV2,[Math.cos(a)*.158,.030,s*Math.sin(a)*.170],[0,-s*a,PI/2],1,0);
 // white tongue in front with a swirl of silver
 h.add(box(.014,.26,.120),[ '#cdd9ea',ZWH,-.32,-.04],[.172,-.175,0],[0,0,.09],1,.04);spike(h,[.184,-.29,0],[.196,-.40,0],.070,ZWH,4,.2);for(const s of[-1,1]){h.add(box(.017,.25,.012),ZBL,[.176,-.175,s*.060],[0,0,.09],1,0);for(let i=0;i<5;i++){const f=u=>{const a=u*1.05;return[.187+.012*u/5,-.235-.008*u+Math.cos(a)*(.034-.004*u),s*(.020+Math.sin(a)*(.026-.003*u))]};tube(h,f(i),f(i+1),.005,.005,ZST,4)}}
 zPad(P.uaA,L.uaA,1,k);zPad(P.uaB,L.uaB,-1,k);
 // gauntlets with a fin
 for(const t of['faA','faB']){for(let i=0;i<3;i++)P[t].add(tor(.060-.004*i,.0075,4,10),i==1?ZBL:ZSV2,[0,-.075-.048*i,0],[PI/2+.12,0,0],1,.03);spike(P[t],[-.030,-.09,0],[-.115,.015,0],.034,[ZST,ZSV2,-.09,.02],4,.4)}
 if(k){// light in the seams, a taller collar, feathers of silver at the hips
  for(const t of['thA','thB'])for(const s of[-1,1])spike(P[t],[.05,-.05,s*.095],[.06,-.34,s*.118],.040,[ZST,ZSV2,-.34,-.04],4,.35);
  for(const s of[-1,1])for(let i=0;i<4;i++)spike(h,[-.03-.035*i,.02,s*(.150+.010*i)],[-.10-.07*i,-.30-.07*i,s*(.235+.02*i)],.050,i%2?[ZBL2,ZBL3,-.5,0]:['#b8c8dc','#ffffff',-.5,0],4,.32);
  for(const s of[-1,1])for(let i=0;i<3;i++)spike(c,[-.05-.02*i,.01,s*(.075+.045*i)],[-.12-.03*i,.18-.03*i,s*(.11+.07*i)],.036,[ZST,ZSV2,0,.18],4,.4);
  for(const t of['shA','shB'])spike(P[t],[.070,-.12,0],[.110,.11,0],.044,[ZST,ZSV2,-.12,.1],4,.45)}
 Object.defineProperty(P,'_l',{value:L});return P}
// ---------- the spear: a dragon holds the blade in its mouth
const zBlade=(g,l,x0,s=1)=>{const X=v=>x0+v*s;g.add(cyl(.040*s,.026*s,.13*s,8),[ZST,ZSV2,-.03,.03],[X(-.02),0,0],[0,0,-PI/2],1,.06);
 for(const q of[-1,1]){for(const[a,b,c,d,r]of[[.02,.02,-.10,.135,.030],[.05,.03,.17,.150,.036],[-.03,.02,-.17,.075,.024],[.10,.03,.27,.085,.028]])spike(g,[X(a),q*b*s,0],[X(c),q*d*s,0],r*s,[ZST,ZSV2,-.16*s,.16*s],4,.42);for(const z of[-1,1])spike(g,[X(.02),q*.02*s,z*.02*s],[X(-.12),q*.05*s,z*.075*s],.022*s,ZSV,4,.6)}
 for(const z of[-1,1])l.add(oct(.020*s),'#3aa4ff',[X(.055),0,z*.034*s],[0,0,0],[1.4,.9,.6],0);
 spike(g,[X(.06),0,0],[X(.66),0,0],.094*s,['#9fb2c8','#ffffff',-.075*s,.075*s],4,.26);spike(g,[X(.09),0,0],[X(.20),.0,0],.088*s,ZSV,4,.4);for(const q of[-1,1])spike(g,[X(.12),q*.03*s,0],[X(.30),q*.125*s,0],.040*s,['#8fa2ba','#f4f8ff',-.12*s,.12*s],4,.3);
 for(const z of[-1,1])tube(l,[X(.13),0,z*.026*s],[X(.50),0,z*.012*s],.0085*s,.003,'#4ab4ff',4)};
const zSpear=k=>{const g=new GB(),l=new GB(),a=-.98,b=.74,s=k?1.18:1.0;g.add(cyl(.0195,.0195,b-a,8),[ZSD,'#76879f',-.02,.02],[(a+b)/2,0,0],[0,0,PI/2],1,.04);for(const x of[-.90,-.52,-.10,.32,.66]){g.add(cyl(.028,.028,.050,8),ZSV2,[x,0,0],[0,0,PI/2],1,.04);g.add(tor(.029,.005,4,9),ZBL,[x+.030,0,0],[0,PI/2,0],1,0)}
 spike(g,[a,0,0],[a-.20,0,0],.042,[ZST,ZSV2,-.03,.03],4);zBlade(g,l,b+.03,s);return{g,l,tip:b+.03+.66*s}};
// the sword he took on the way: Qinggang, that cuts iron like mud
const zSword=()=>{const g=new GB(),l=new GB();g.add(cyl(.0165,.0165,.17,8),ZBL2,[0,0,0],[0,0,PI/2],1,.04);g.add(ico(.028),ZSV2,[-.105,0,0]);zMask(g,l,[.100,0,0],.060,[ZST,ZSV2],0,-PI/2);for(const q of[-1,1])spike(g,[.10,0,0],[.075,q*.125,0],.026,[ZST,ZSV2,-.12,.12],4,.5);g.add(box(.60,.052,.013),['#a8bcd2','#ffffff',-.02,.022],[.44,0,0],[0,0,0],1,0);spike(g,[.73,0,0],[.90,0,0],.0265,'#f4f9ff',4,.26);for(const z of[-1,1])g.plain(()=>l.add(box(.52,.010,.004),'#4ab4ff',[.42,0,z*.0085],[0,0,0],1,0));return{g,l}};
function zBuild(r,k){const p=r.gp._l;r.gl=MAT.glow.clone();for(const q in p){if(!p[q].p.length)continue;const m=p[q].mesh(r.gl,false);m.receiveShadow=false;m.userData.ng=1;r.n[q].add(m)}
 const put=(S,to)=>{to.add(S.g.mesh(r.mat));const m=S.l.mesh(r.gl,false);m.receiveShadow=false;m.userData.ng=1;to.add(m)};{const S=zSpear(k);put(S,r.w);r.tip=S.tip;r.mk=.74}
 const id=ZKi(r.skin);
 if(k){r.w2=new THREE.Group();r.piv.add(r.w2);put(zSword(),r.w2);
  // six spears of light stand behind him. With the one in his hand they are seven
  const g=new GB(),l=new GB();zBlade(g,l,0,.92);tube(l,[-.05,0,0],[-.62,0,0],.010,.003,'#4ab4ff',4);spike(g,[-.05,0,0],[-.30,0,0],.026,ZSV,4);const a=g.geo(),b=l.geo();r.gF=Array.from({length:6},(_,i)=>{const h=new THREE.Group();h.add(new THREE.Mesh(a,r.mat),new THREE.Mesh(b,r.gl));h.children.forEach(m=>{m.userData.ng=1;m.frustumCulled=false});r.piv.add(h);return h});
  LXr(id,()=>lbB(()=>{r.gS=[[.86,.12,.42,.30,.2],[1.02,.09,.10,-.2,-.16]].map(([R_,H_,y,x,z],i)=>{const q=lbF(r,new THREE.CylinderGeometry(R_,R_*(i?1.10:.92),H_,34,1,true),flM(S_.streak,{sc:[3,.6],sp:[-.6,0],am:.9}));q.userData.r=[y,x,z,i];return q})}))}
 r.wh=null;r.ak=0;r.lk=k;r.orb=(q,dt)=>zPose(q,dt)}
function zPose(r,dt){const t=GT.value,k=r.lk,aw=r.ak=lerp(r.ak,r.aw||0,1-Math.exp(-dt*7)),c=1+.12*Math.sin(t*3.4)+.4*aw;if(CITY.on)GT.value+=dt*.6;r.gl.color.setRGB(c,c,c);if(!k)return;const h=r.n.chest.position;r.em=r.gE||(r.gE=new THREE.Color(.012,.022,.040));
 r.gF.forEach((q,i)=>{const s=i%2?-1:1,j=i>>1,a=PI/2+.30+j*.44+.05*Math.sin(t*1.7+i)-.18*aw,R_=.60+.05*j+.10*aw;q.position.set(h.x-.22+Math.cos(a)*R_*.62,h.y+.06+Math.sin(a)*R_+.03*Math.sin(t*2+i*1.3),s*(.24+.20*j+.05*aw));q.rotation.set(0,s*(.34+.16*j),a,'YXZ');q.scale.setScalar(.92-.06*j+.10*aw)});
 for(const q of r.gS){const[y,a,b,i]=q.userData.r;q.visible=!(GFX.q==0&&i);q.rotation.set(a+.08*Math.sin(t+i),0,b+.06*Math.cos(t*1.2+i));q.position.y=-r.piv.position.y+y+.08;q.material.uniforms.g.value=t*(i?-1:1)*(.5+.12*i)%1+1;q.material.uniforms.k.value=.55+.5*aw}}
// ---------- registry
{const B=BS({hy:.84,ln:.12,hd:-.02,tw:.78,ax:-.12,ay:-.31,az:.26,wa:.62,wy:.10,g:.42,fax:-.38,faz:.14,fbx:.36,fbz:-.11});
CH.zhao={pm:1,la:1.0,base:B,parts:()=>zParts(0),build:r=>zBuild(r,0),hs:1.22,sc:1.0,hp:1000,v:'zy_',tip:1.44,ult:{n:7,iv:.2,dmg:34},
 ropes:[[11,.10,.105,ZHR,ZHR2,'P','head',-.20,.36,.02,'back'],[9,.10,.085,'#2c1d19',ZHR2,'P','head',-.21,.32,-.04,'low'],[12,.095,.048,ZWH,'#cfe0f6',0,'head',-.23,.08,.03,'back'],[11,.095,.044,ZBL,ZBL3,0,'head',-.23,.08,-.04,'low'],[12,.115,.185,ZBL,ZBL2,0,'chest',-.14,.0,.09,'low'],[12,.115,.175,ZBL2,ZBL,0,'chest',-.14,-.01,-.09,'low'],[12,.115,.060,ZWH,'#dbe6f4',0,'chest',-.15,.0,.20,'back']]};
FO.zhao2={base:pose({...B,hy:.88,ln:.08,hd:-.04,ax:-.10,ay:-.26,az:.32,wa:.55,g:0,bx:.24,by:-.30,bz:-.26,wb:-.55}),parts:()=>zParts(1),build:r=>zBuild(r,1),hs:1.22,sc:1.09,v:'zy_',hp:1000,
 ropes:[[15,.105,.115,'#b8c8e0','#ffffff','P','head',-.20,.36,.02,'back'],[12,.10,.09,'#9fb4d4','#f4f9ff','P','head',-.21,.32,-.05,'back'],[14,.10,.052,ZWH,'#9fd4ff',0,'head',-.23,.08,.03,'back'],[13,.10,.048,ZBL,'#6ac0ff',0,'head',-.23,.08,-.04,'back'],[16,.118,.200,ZBL,'#5aa8f4',0,'chest',-.14,.0,.10,'back'],[16,.118,.190,ZBL2,ZBL3,0,'chest',-.14,-.01,-.10,'back'],[15,.115,.080,ZWH,'#cfe6ff',0,'chest',-.15,.0,.22,'back'],[14,.115,.075,ZWH,'#cfe6ff',0,'chest',-.15,.0,-.22,'low']]};
POB.zhao='#1c4a86';POB.zhao2='#123a78'}
