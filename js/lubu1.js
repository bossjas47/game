// Lu Bu, god of war: two bodies. The man with two halberds, and the thing that stands behind him.
Object.assign(GPL,{blood:['#2a0208','#8a0614','#e0101e','#ff4a34','#ffe0c0'],bdeep:['#120106','#3c020c','#7c0614','#c81022','#ff4a3a'],bdusk:['#070103','#180208','#3a040e','#74091a','#c81a26'],bink:['#080104','#22020a','#7a0412','#ff2030','#ffd0a0']});
const LBM={fire:'blood',deep:'bdeep',dusk:'bdusk',ink:'bink'},lbB=f=>{const m=GY.m,o=GY.on;GY.m=LBM;GY.on=1;try{return f()}finally{GY.on=o;GY.m=m}};
const LSK='#ffc9a2',LBK='#15111b',LBK2='#2b2534',LCR='#d00f1e',LDR='#7a0814',LGD='#ffc04a',LG2=['#b8701a','#ffe6a0'];
// a many-pointed golden thorn, used on crowns, buckles and collars
const thorn=(g,b,t,r,z=.5)=>spike(g,b,t,r,LGD,4,z);
function lbHead(k){const g=new GB(),l=new GB(),hr=['#8e1020','#17101a',-.2,-.07],h2=['#17101a','#8a0e1a',.2,.44],h3=['#120c14','#241a26',-.1,.2];
  g.add(ico(.155,1),LSK,[.012,-.005,0],[0,.3,0],[1,1.12,.93],.02);g.add(cone(.103,.16,5),LSK,[.048,-.138,0],[PI,.6,0],[1,1,.9],.02);
  for(const s of[-1,1]){g.add(box(.012,.05,.058),'#fff4ea',[.147,-.016,s*.063],[0,-s*.36,0],1,0);l.add(box(.017,.05,.036),k?'#ff1426':'#f02a1c',[.15,-.016,s*.058],[0,-s*.36,0],1,0);l.add(box(.02,.018,.014),'#ffd07a',[.153,-.022,s*.057],[0,-s*.36,0],1,0);g.add(box(.026,.02,.088),'#12060c',[.146,.018,s*.069],[s*.5,-s*.36,0],1,0);g.add(box(.028,.022,.086),'#160a10',[.143,.052,s*.065],[s*.62,-s*.36,0],1,0);
    g.add(ico(.03),LSK,[-.0,-.02,s*.152],[0,0,0],[.7,1.2,.5]);g.add(cyl(.005,.005,.08,4),LGD,[-.0,-.09,s*.158]);g.add(cone(.022,.14,5),LCR,[-.0,-.19,s*.158])}
  g.add(cone(.015,.04,4),'#e0aa92',[.166,-.054,0],[0,0,-.25],1,0);g.add(box(.012,.008,.042),'#8a2a34',[.143,-.105,0],[0,0,0],1,0);
  g.add(ico(.182,1),h3,[-.028,.048,0],[0,0,0],[1,1,1.03],.1);
  // short, messy, falling over the brow
  for(const s of[[.1,.17,.03,.215,-.01,.035,.058],[.1,.17,-.02,.215,.02,-.06,.056],[.1,.16,.07,.205,-.04,.1,.056],[.09,.16,-.08,.2,-.03,-.115,.056],[.06,.13,.12,.17,-.09,.155,.052],[.06,.13,-.12,.17,-.09,-.155,.052],[.03,.09,.16,.07,-.15,.19,.055],[.03,.09,-.16,.07,-.15,-.19,.055],[-.05,.06,.15,-.08,-.17,.21,.07],[-.05,.06,-.15,-.08,-.17,-.21,.07],[-.13,.02,.09,-.24,-.13,.14,.08],[-.13,.02,-.09,-.24,-.13,-.14,.08],[-.15,.03,0,-.3,-.09,0,.09],[-.1,.1,.12,-.2,.04,.24,.06],[-.1,.1,-.12,-.2,.04,-.24,.06],[.0,.17,.1,.05,.24,.2,.045],[.0,.17,-.1,.05,.24,-.2,.045]])spike(g,s.slice(0,3),s.slice(3,6),s[6],hr,4);
  // the root of the great tail
  for(const s of[[-.06,.18,.06,-.2,.36,.14,.075],[-.06,.18,-.06,-.2,.36,-.14,.075],[-.08,.19,0,-.2,.46,.02,.09],[-.12,.15,.04,-.34,.34,.08,.085],[-.12,.15,-.04,-.34,.34,-.08,.085]])spike(g,s.slice(0,3),s.slice(3,6),s[6],h2,4);
  // crown: small and wild on the man, wide and spread on the god
  const R_=k?.15:.115,cy=k?.17:.2,cx=k?-.02:-.07,n=k?11:9;g.add(cyl(R_,R_*.9,.05,10),LG2.concat([cy-.05,cy+.05]),[cx,cy,0],[0,0,k?.08:.36],1,.1);
  for(let i=0;i<n;i++){const u=i-(n-1)/2,a=u*(k?.4:.37),c=Math.cos(a),s=Math.sin(a),h=k?[.1,.13,.11,.17,.15,.27,.15,.17,.11,.13,.1][i]:[.08,.12,.1,.17,.22,.17,.1,.12,.08][i];spike(g,[cx+c*R_*.85,cy+.01+(k?.0:c*.035),s*R_*.95],[cx+c*(R_+.055),cy+h+(k?.02:c*.05),s*(R_+.075)],.034,['#d8861a','#fff2c0',cy,cy+h],4,.5);if(k&&i%2)thorn(g,[cx+c*R_,cy,s*R_],[cx+c*(R_+.1),cy+.03,s*(R_+.13)],.022)}
  l.add(oct(k?.04:.03),'#ff1c30',[cx+R_+.02,cy+(k?.05:.075),0],[0,0,-.3],[.6,1.5,1],0);for(const s of[-1,1])l.add(oct(.018),'#ff1c30',[cx+R_*.75,cy+.04,s*R_*.7],[0,0,-.3],[.6,1.3,1],0);
  return{g,l}}
// layered plates of black iron edged in gold; o: centre, z: which side
const pauld=(g,o,z,s,n=3)=>{const[x,y,q]=o;for(let i=0;i<n;i++){const u=i/n,r=s*(1-.1*i),yy=y+.05*s/.14-i*.052*s/.14,zz=q+z*(.012+i*.03)*s/.14;g.add(cyl(r*.62,r,.075*s/.14,8),['#1b1622','#3e3648',yy-.05,yy+.05],[x,yy,zz],[z*(.5+u*.5),0,0],[1.02,1,.92],.12);for(let j=0;j<5;j++){const a=(j-2)*.42,c=Math.sin(a),d=Math.cos(a);spike(g,[x+c*r*.94,yy-.03*s/.14,zz+z*d*r*.72],[x+c*r*1.2,yy-.085*s/.14+(j%2?.02:0),zz+z*d*r*1.02],.028*s/.14,LG2.concat([yy-.1,yy]),4,.42)}g.add(tor(r*.95,.0105,4,14),LGD,[x,yy-.034*s/.14,zz],[PI/2+z*(.5+u*.5),0,0],[1.02,.92,1],.08)}
  thorn(g,[x-.02,y+.07*s/.14,q],[x-.1,y+.26*s/.14,q+z*.1],.04*s/.14);thorn(g,[x+.05,y+.06*s/.14,q],[x+.05,y+.2*s/.14,q+z*.12],.03*s/.14)};
function lbParts(k=0){const P={},H=lbHead(k),L={head:H.l};P.head=H.g;let g,l;
  g=P.chest=new GB();l=L.chest=new GB();
  g.add(cyl(.172,.128,.25,10),['#15111b','#332c3c',-.27,-.03],[0,-.14,0],[0,.2,0],[.86,1,1.17],.1);g.add(cyl(.126,.112,.17,10),LBK,[0,-.335,0],[0,.2,0],[.85,1,1.12],.08);g.add(cyl(.05,.062,.12,7),LSK,[0,.03,0],[0,0,0],1,.02);
  // scales down the breast, each with a golden lip
  for(let i=0;i<5;i++){const y=-.075-i*.066,w=.115-.013*i;for(const s of[-1,1]){g.add(box(.03,.062,w),['#221c2a','#4c4458',y-.03,y+.03],[.128-.007*i,y,s*w*.46],[s*.5,-s*.42,-.1],1,.1);g.add(box(.034,.011,w),LGD,[.131-.007*i,y-.034,s*w*.46],[s*.5,-s*.42,-.1],1,.06)}if(i%2==0)l.add(oct(.017),'#ff2234',[.15-.006*i,y-.028,0],[0,0,0],[.5,1.5,.9],0)}
  for(const s of[-1,1]){g.add(box(.014,.3,.014),LGD,[.105,-.17,s*.115],[s*.16,-s*.7,-.08],1,.05);g.add(ico(.082),LBK2,[0,-.055,s*.19],[0,0,0],1,.1)}
  // red scarf
  g.add(tor(.1,.048,5,9),[LDR,LCR,-.02,.08],[.012,.03,0],[PI/2,.1,0],[1,1.02,1],.12);g.add(tor(.108,.034,5,8),['#5a0610','#b00c1a',-.06,.02],[.03,-.015,0],[PI/2,.3,0],[1,1.05,1],.1);spike(g,[.12,.0,.03],[.15,-.17,.06],.045,LCR,4,.4);spike(g,[.12,.0,-.02],[.14,-.12,-.06],.036,'#a00c18',4,.4);
  if(k){pauld(g,[-.0,.0,.235],1,.165,3);pauld(g,[-.0,.0,-.235],-1,.165,3);
    // gold ribs that hug the god's chest
    for(const s of[-1,1])for(let i=0;i<3;i++)tube(g,[.135-.01*i,-.1-.075*i,s*.02],[.05,-.055-.075*i,s*(.16-.02*i)],.013,.006,LGD,4);l.add(oct(.036),'#ff1c30',[.155,-.075,0],[0,0,0],[.5,1.4,1],0);for(const s of[-1,1])thorn(g,[.14,-.075,s*.03],[.13,-.02,s*.12],.022)}
  else{pauld(g,[-.0,.005,.24],1,.17,3);pauld(g,[-.0,-.02,-.215],-1,.105,2)}
  g=P.hips=new GB();l=L.hips=new GB();g.add(cyl(.12,.142,.18,9),LBK,[0,-.01,0],[0,.2,0],[.88,1,1.08],.08);g.add(tor(.13,.036,5,11),[LDR,LCR,.03,.11],[0,.085,0],[PI/2,0,0],[.95,1.12,1],.1);g.add(tor(.137,.022,5,14),LGD,[0,.03,0],[PI/2,0,0],[.96,1.13,1],.12);
  const bx=.145;l.add(oct(.046),'#ff1c30',[bx+.02,.03,0],[0,0,0],[.5,1.3,.9],0);g.add(oct(.078),LGD,[bx,.03,0],[0,0,0],[.36,1.2,1.1],.12);for(const s of[-1,1]){for(const[a,b,c,d,r]of[[.055,.04,.15,.17,.036],[.03,.05,.05,.25,.034],[.0,.05,-.05,.22,.032],[-.01,.03,-.17,.1,.034],[-.01,.05,-.12,.17,.026]])spike(g,[bx,a,s*b],[bx-.012-.18*d,c,s*d],r,LG2.concat([-.15,.12]),4,.5);l.add(oct(.022),'#ff1c30',[bx-.012,.03,s*.115],[0,0,0],[.5,1.3,1],0)}thorn(g,[bx,0,0],[bx+.012,-.25,0],.042);
  if(!k){// torn coat: black outside, red within; open in front
    for(let j=0;j<2;j++)for(let i=0;i<9;i++){const a=(i+j*.5)/9*TAU+.12,c=Math.cos(a),s=Math.sin(a),q=c<.2?1.25:.8,L_=(j?.42:.56+.12*(i%2))*q,r=j?.172:.152;if(c>.72&&!j)continue;g.add(cone(j?.082:.115,L_,4),j?['#ff2a34','#8a0a16',-.42,-.02]:['#b00c1a',LBK,-.62,-.16],[c*(r+.03),-.02-L_/2,s*(r+.055)],[s*.26+PI,-a,-c*.26],[1,1,.24],.07)}
    for(const s of[-1,1])for(let i=0;i<3;i++)spike(g,[.12-.05*i,-.03,s*(.1+.035*i)],[.15-.05*i,-.25-.05*i,s*(.15+.04*i)],.03,LG2.concat([-.3,0]),4,.35)}
  // arms in dark sleeves with golden cuffs
  P.uaA=limb(ARM[0],.064,.052,['#1f1a26','#3a3244',-.28,0],g=>{for(const y of[-.17,-.235])g.add(tor(.056,.011,4,9),LGD,[0,y,0],[PI/2+.25,0,0],1,.06)});P.uaB=limb(ARM[0],.06,.049,['#1f1a26','#3a3244',-.28,0],g=>g.add(tor(.054,.01,4,9),LGD,[0,-.2,0],[PI/2-.25,0,0],1,.06));
  const fa=()=>limb(ARM[1],.055,.042,LBK2,g=>{g.add(cyl(.068,.05,.19,8),['#1b1622','#3e3648',-.22,-.03],[0,-.125,0],[0,0,0],1,.1);g.add(tor(.066,.012,4,10),LGD,[0,-.035,0],[PI/2+.2,0,0],1,.06);g.add(tor(.052,.011,4,10),LGD,[0,-.215,0],[PI/2-.15,0,0],1,.06);for(let i=0;i<3;i++)spike(g,[.04-.03*i,-.07-.02*i,.05],[.035-.05*i,.05,.095],.024,LG2.concat([-.07,.05]),4,.5);g.add(ico(.052),LSK,[0,-ARM[1]-.01,0],[0,0,0],[1,1.1,.8],.02);g.add(box(.056,.036,.075),LBK,[0,-ARM[1]+.028,0])});P.faA=fa();P.faB=fa();
  if(k){const no=()=>{const g=new GB();g.add(ico(.02),LBK,[0,0,0]);return g};P.thA=no();P.thB=no();P.shA=no();P.shB=no();P.ftA=no();P.ftB=no();
    // the robe falls and never reaches the ground
    const h=P.hips;for(let j=0;j<3;j++)for(let i=0;i<11;i++){const a=(i+j*.5)/11*TAU+.1,c=Math.cos(a),s=Math.sin(a),L_=[1.0,.78,.5][j]*(1+.16*(i%3)/2)*(c<0?1.12:.94),r=[.15,.18,.2][j],w=[.27,.33,.36][j];h.add(cone([.125,.1,.085][j],L_,4),j==1?['#ff1e2c','#5a0610',-.75,-.05]:j?['#ff3a30','#a00c18',-.5,-.02]:['#a80c1a','#1c0c14',-.95,-.15],[c*(r+L_*.12*w*3),-.02-L_/2,s*(r+.02+L_*.12*w*3)],[s*w+PI,-a,-c*w],[1,1,.26],.07)}
    for(const s of[-1,1])for(let i=0;i<4;i++)spike(h,[.14-.055*i,-.03,s*(.05+.045*i)],[.24-.08*i,-.4-.05*(i%2),s*(.1+.07*i)],.034,LG2.concat([-.45,0]),4,.3)}
  else{const th=()=>limb(LEG[0],.108,.118,LBK,g=>{for(const s of[-1,1])spike(g,[.05,-.06,s*.09],[.09,-LEG[0]+.06,s*.105],.026,[LCR,'#5a0610',-.4,-.1],4,.4)});P.thA=th();P.thB=th();
  const shin=()=>{const g=new GB();g.add(ico(.12),LBK,[0,0,0],[0,0,0],[1,.75,1]);g.add(cyl(.12,.084,.15,8),LBK,[0,-.07,0],[0,0,0],1,.08);g.add(cyl(.082,.055,.28,7),['#15111b','#332c3c',-.45,-.15],[0,-.3,0],[0,0,0],1,.1);g.add(tor(.088,.013,4,10),LGD,[0,-.16,0],[PI/2+.2,0,0],1,.08);g.add(tor(.064,.011,4,10),LGD,[0,-.4,0],[PI/2-.2,0,0],1,.08);spike(g,[.075,-.17,0],[.13,.03,0],.04,LG2.concat([-.17,.03]),4,.5);for(const s of[-1,1])spike(g,[.05,-.17,s*.05],[.07,-.03,s*.12],.026,LGD,4,.5);tube(g,[.08,-.2,0],[.056,-.38,0],.012,.008,LGD,4);return g};P.shA=shin();P.shB=shin();
  const foot=()=>{const g=new GB();g.add(box(.24,.085,.108),LBK,[.055,-.018,0]);g.add(cone(.054,.13,4),LBK2,[.215,-.016,0],[0,0,-PI/2],[.8,1,1]);g.add(box(.26,.022,.115),LDR,[.06,-.06,0]);g.add(box(.05,.03,.116),LGD,[.12,.022,0]);for(const s of[-1,1])thorn(g,[-.02,.01,s*.055],[-.11,.1,s*.08],.022);return g};P.ftA=foot();P.ftB=foot()}
  Object.defineProperty(P,'_l',{value:L});return P}
// one blade, pointing along +x from the collar at 0: black iron spine, blood red body, pale burning rim, a side crescent
const lbBlade=(g,l,x0,d=1,s=1)=>{const X=v=>x0+d*v*s,Y=v=>v*s;
  g.add(cyl(.05*s,.03*s,.16*s,7),LGD,[X(-.02),0,0],[0,0,-d*PI/2],1,.12);g.add(oct(.062*s),'#3a0610',[X(.08),0,0],[0,0,0],[1.4,1,1]);l.add(oct(.03*s),'#ff1c30',[X(.08),0,.05*s],[0,0,0],[1.4,1,.6],0);
  for(const q of[-1,1]){for(const[a,b,c,e,r]of[[-.04,.03,-.24,.1,.032],[.0,.04,.2,.15,.044],[.1,.04,.36,.125,.036],[-.08,.02,-.3,.05,.026],[.02,.03,-.13,.15,.032]])spike(g,[X(a),Y(q*b),0],[X(c),Y(q*e),0],r*s,LG2.concat([-.2,.2]),4,.4);for(const z of[-1,1])spike(g,[X(.0),Y(q*.02),z*.02],[X(-.16),Y(q*.05),z*.09*s],.028*s,LGD,4,.6)}
  spike(l,[X(.1),0,0],[X(1.08),0,0],.142*s,'#ffd9b0',4,.15);spike(g,[X(.1),0,0],[X(1.0),0,0],.116*s,['#6a0612','#f01626',-.1*s,.1*s],4,.32);spike(g,[X(.08),0,0],[X(.78),0,0],.066*s,'#1e070e',4,.8);
  for(const q of[-1,1]){spike(l,[X(.2),Y(q*.05),0],[X(.52),Y(q*.25),0],.064*s,'#ffcf9a',4,.16);spike(g,[X(.2),Y(q*.05),0],[X(.49),Y(q*.225),0],.054*s,['#a00c18','#ff2a34',.02,.2],4,.32);spike(g,[X(.24),Y(q*.05),0],[X(.02),Y(q*.26),0],.044*s,['#5a0610','#d8121f',0,.26],4,.32)}
  for(const z of[-1,1])tube(l,[X(.16),0,z*.055*s],[X(.66),0,z*.026*s],.012*s,.003,'#ff3a34',4)};
const lbHalb=(k,two)=>{const g=new GB(),l=new GB(),a=two?-.66:-.98,b=.72,s=k?1.16:1.05;g.add(cyl(.024,.024,b-a,7),['#4a0a14','#7a1220',-.02,.02],[(a+b)/2,0,0],[0,0,PI/2],1,.06);for(let i=0;i<8;i++)g.add(tor(.026,.0055,4,7),'#2a060c',[a+.12+i*(b-a-.2)/7,0,0],[0,PI/2,.5],1,0);for(const x of[-.2,.24])g.add(cyl(.035,.035,.055,7),LGD,[x,0,0],[0,0,PI/2],1,.1);lbBlade(g,l,b+.04,1,s);if(two)lbBlade(g,l,a-.04,-1,s*.92);else{thorn(g,[a,0,0],[a-.26,0,0],.05);for(const q of[-1,1])thorn(g,[a,0,0],[a-.05,q*.13,0],.03)}return{g,l}};
// fire that clings to a mesh of the rig
const lbF=(r,g,m,to,o=3)=>{const q=new THREE.Mesh(g,m);q.userData.ng=1;q.frustumCulled=false;q.renderOrder=o;(to||r.piv).add(q);return q};
function lbBuild(r,k){const p=r.gp._l;r.gl=MAT.glow.clone();for(const q in p){const m=p[q].mesh(r.gl,false);m.receiveShadow=false;r.n[q].add(m)}
  const W=(two)=>{const S=lbHalb(k,two),q=new THREE.Group();q.add(S.g.mesh(r.mat));const m=S.l.mesh(r.gl,false);m.receiveShadow=false;q.add(m);return q};r.w.add(W(1));r.w2=new THREE.Group();r.piv.add(r.w2);r.w2.add(W(0));r.tip=k?1.86:1.76;r.mk=.72;
  lbB(()=>{const T='float x=1.-u.x;float q=1.-abs(u.y*2.-1.);b=(q*1.3-.12)*smoothstep(.0,.25,u.x)*(1.-x*.85)*k;',B=(to,x,L_)=>[0,1].map(i=>{const g=gq(L_,.52);g.rotateX(i*PI/2);const q=lbF(r,g,flM(T,{sc:[1.5,.9],sp:[-1.4,0],am:1.25}),to);q.position.x=x;return q});r.gB=[...B(r.w,.92,1.05),...B(r.w2,.92,1.05)];
    // ribbons of blood light around the body
    r.gS=(k?[[.95,.19,.85,.32,.2],[1.2,.17,.2,-.26,-.2],[.72,.12,1.5,.1,.3]]:[[.72,.24,.3,.36,.22],[.98,.16,.08,-.12,-.18]]).map(([R_,H_,y,a,b],i)=>{const q=lbF(r,new THREE.CylinderGeometry(R_,R_*(i%2?1.12:.9),H_,34,1,true),flM(S_.streak,{sc:[3,.6],sp:[-.6,0],am:.9}));q.userData.r=[y,a,b,i];return q});
    if(k){r.gM=[0,1].map(i=>{const q=lbF(r,gcy([.3,.42][i],[.72,1.0][i],1.25,26),flM('float e=u.y;b=(e*.75+.28)*smoothstep(0.,.42,u.y)*(1.-smoothstep(.86,1.,u.y)*.6)*k;',{p:i?'deep':'fire',sc:[4,.8],sp:[.15,.7],am:1.3,op:i?.8:.62}),null,2+i);return q})}});
  if(k){const h=r.gH=new THREE.Group();r.piv.add(h);const R0=new GB(),q=.42;R0.add(tor(q,.026,5,30),['#ff9a2a','#fff0b0',-.4,.4],[0,0,0],[PI/2,0,0],1,.12);R0.add(tor(q-.05,.009,4,30),'#ffe6a0',[0,.012,0],[PI/2,0,0],1,0);for(let i=0;i<18;i++){const a=i/18*TAU,c=Math.cos(a),s=Math.sin(a),L_=i%3==0?.17:.09;spike(R0,[c*q,0,s*q],[Math.cos(a+.16)*(q+L_),i%3==0?.07:.02,Math.sin(a+.16)*(q+L_)],.036,['#ff5a24','#fff0b0',-.05,.09],4,.5)}// the tall flame at the front
    spike(R0,[q,0,0],[q+.04,.36,0],.06,['#ffa62a','#fff6d0',0,.34],4,.6);for(const s of[-1,1]){spike(R0,[q,0,s*.03],[q+.02,.2,s*.12],.04,'#ffd470',4,.6);spike(R0,[q-.02,0,s*.1],[q+.0,.12,s*.21],.03,'#ffb23a',4,.6)}spike(R0,[q,0,0],[q+.02,-.14,0],.04,'#ffd470',4,.6);const m=R0.mesh(r.gl,false);m.userData.ng=1;h.add(m);r.dg=new LDrag(30);r.dg.g.userData.ng=1;sc.add(r.dg.g)}
  r.wh=null;r.ak=0;r.lk=k;r.orb=(q,dt)=>lbPose(q,dt)}
function lbPose(r,dt){const t=GT.value,hp=r.n.head.position,k=r.lk,aw=r.ak=lerp(r.ak,r.aw||0,1-Math.exp(-dt*7));if(CITY.on)GT.value+=dt*.6;
  const c=1+.1*Math.sin(t*4)+.25*aw;r.gl.color.setRGB(c,c,c);r.gB.forEach(q=>{q.material.uniforms.k.value=(k?1.02:.72)+.35*aw;q.scale.set(1+.2*aw,(k?1.35:1)+.6*aw,(k?1.35:1)+.6*aw)});
  for(const q of r.gS){const[y,a,b,i]=q.userData.r;q.visible=!(GFX.q==0&&i);q.rotation.set(a+.08*Math.sin(t+i),0,b+.06*Math.cos(t*1.2+i));q.position.y=-r.piv.position.y+y+(k?.15:0);q.material.uniforms.g.value=t*(i%2?-1:1)*(.5+.12*i)%1+1;q.material.uniforms.k.value=(k?.7:.6)+.4*aw}
  const pm=r.ropes&&r.ropes[0]&&r.ropes[0].m.material;if(pm&&pm.emissive)pm.emissive.setRGB(k?.13:.05,.0,k?.012:.006);
  if(!k){r.em=r.gE||(r.gE=new THREE.Color(.03,.004,.008));return}
  r.em=r.gE||(r.gE=new THREE.Color(.05,.002,.008));r.gH.position.set(hp.x-.06,hp.y+.4+.018*Math.sin(t*2.2),hp.z);r.gH.rotation.set(.34,.0,-.2+.04*Math.sin(t*1.4),'XYZ');r.gH.scale.setScalar(1+.03*Math.sin(t*5));
  r.gM.forEach((q,i)=>{q.position.set(-.04,-1.16+.03*Math.sin(t*2+i),0);q.rotation.y=t*(i?-.7:1);q.material.uniforms.k.value=(i?.74:.86)+.05*Math.sin(t*3+i*2)})}
// ---------- the red dragon: a long jagged skull, jaws apart, a mane of blades
class LDrag extends GDrag{
  constructor(n=22){const sk_=SKM;SKM=null;super(n);if(!LDrag.Lh){const g=new GB(),l=new GB(),J=new GB(),c=['#6a0612','#f0182a',-.2,.2],d=['#3c0410','#b00c1c',-.2,.15];
      g.add(ico(.24,1),c,[-.02,.02,0],[0,0,0],[1.2,.82,.82],.14);g.add(box(.5,.12,.24),c,[.36,.05,0],[0,0,-.12],1,.12);g.add(box(.3,.1,.17),['#a00c1a','#ff3a34',-.1,.15],[.6,.035,0],[0,0,-.2],1,.1);spike(g,[.66,.05,0],[.8,.16,0],.06,['#d8121f','#ff8a5a',.05,.16],4,.7);
      for(const s of[-1,1]){spike(g,[.62,.06,s*.07],[.74,.15,s*.09],.03,'#ff5a4a',4);for(let i=0;i<6;i++)spike(g,[.2+i*.1,-.01-.02*i*.5,s*(.115-.006*i)],[.24+i*.1,-.13-.02*(i%2)-.01*i,s*(.105-.006*i)],.022,'#fff0dc',4);spike(g,[.72,.0,s*.06],[.78,-.14,s*.055],.024,'#fff0dc',4);
        // brow, horns, cheek blades
        spike(g,[.28,.1,s*.12],[-.02,.24,s*.2],.06,c,4,.6);spike(g,[-.05,.14,s*.12],[-.72,.42,s*.3],.075,['#a00c1a','#ff7a5a',.1,.45],4,.6);spike(g,[-.42,.3,s*.22],[-.52,.58,s*.34],.04,'#ff8a6a',4,.6);for(let i=0;i<7;i++){const a=-.9+i*.36,L_=.34+.12*(i%2);spike(g,[-.08-.02*i,.02+.1*Math.sin(a),s*(.13+.02*Math.cos(a))],[-.34-L_*.5,.0+L_*.9*Math.sin(a),s*(.22+L_*.62*Math.cos(a))],.075,i%2?d:['#8a0a18','#ff4a3a',-.3,.4],4,.42)}
        l.add(oct(.05),'#ffd070',[.2,.105,s*.155],[0,s*.35,.32],[1.7,.62,.6],0);l.add(oct(.024),'#fff8e0',[.225,.108,s*.172],[0,s*.35,.32],[1.5,.7,.6],0);let p=[.62,-.0,s*.1];for(let i=0;i<5;i++){const q=[.62-.15*(i+1),.0+.12*Math.sin(i*1.4),s*(.2+.1*i)];tube(l,p,q,.017-.003*i,.013-.0028*i,'#ff5a4a',4);p=q}}
      for(let i=0;i<5;i++)spike(g,[.1-.09*i,.17-.012*i,0],[-.16-.13*i,.42-.02*i,0],.08,i%2?d:c,4,.4);
      J.add(box(.52,.07,.2),d,[.3,-.03,0],[0,0,.02],1,.12);spike(J,[.5,-.03,0],[.66,.02,0],.07,c,4,.7);for(const s of[-1,1]){for(let i=0;i<5;i++)spike(J,[.16+i*.09,-.0,s*(.09-.005*i)],[.19+i*.09,.1+.02*(i%2),s*(.085-.005*i)],.019,'#fff0dc',4);spike(J,[.52,.0,s*.05],[.56,.14,s*.05],.022,'#fff0dc',4);for(let i=0;i<3;i++)spike(J,[.12+i*.12,-.05,s*.08],[-.04+i*.12,-.24-.03*(i%2),s*.14],.045,d,4,.5)}l.add(ico(.1,1),'#ff7a2a',[.08,-.05,0],[0,0,0],[1.5,.5,.7],0);
      LDrag.Lh=[g.geo(),l.geo(),J.geo()];const b=new GB();b.add(ico(.2,1),c,[0,0,0],[0,0,0],[1.18,.95,.95],.18);spike(b,[.04,.14,0],[-.2,.5,0],.1,['#c8101e','#ff7a5a',.14,.5],4,.42);for(const s of[-1,1]){spike(b,[.02,.03,s*.16],[-.24,.14,s*.36],.06,['#8a0a18','#ff3a34',0,.2],4,.5);spike(b,[.02,-.08,s*.13],[-.18,-.2,s*.26],.045,d,4,.5)}LDrag.Lb=b.geo();LDrag.Lm=new THREE.MeshLambertMaterial({vertexColors:true,emissive:lin('#5a0410')})}
    this.h.geometry=LDrag.Lh[0];this.l.geometry=LDrag.Lh[1];this.b.geometry=LDrag.Lb;this.h.material=this.b.material=LDrag.Lm;this.j=new THREE.Mesh(LDrag.Lh[2],LDrag.Lm);this.j.position.set(.0,-.1,0);this.j.frustumCulled=false;this.h.add(this.j);this.jaw(.25);SKM=sk_}
  jaw(u){this.j.rotation.z=-.12-u*.75}
}
// ---------- registry
const LBP=(n,seg,w,a,b,...r)=>[n,seg,w,a,b,...r];
Object.assign(FO,{lubu2:{base:null,parts:()=>lbParts(1),build:r=>lbBuild(r,1),hs:1.24,sc:1.13,v:'lb_',hp:1000,
 ropes:[[13,.15,.2,'#2a0a14','#ff1c2c','P','head',-.12,.3,0,'back'],[12,.145,.165,'#5a0814','#ff3a34','P','head',-.12,.26,.08,'back'],[11,.14,.14,'#2a0a14','#e8121f','P','head',-.12,.22,-.07,'low'],[16,.125,.14,'#e0101e','#ff3a34',0,'chest',-.12,.0,.16,'back'],[15,.125,.12,'#b00c1a','#ff2a2c',0,'chest',-.12,-.04,-.14,'back'],[13,.12,.12,'#d00f1e','#ff4a3a',0,'hips',-.1,.03,.16,'low'],[13,.12,.11,'#a00c18','#ff2a2c',0,'hips',-.1,.03,-.12,'back']]}});
CH.lubu={pm:1,base:BS({hy:.79,ln:.1,hd:-.02,tw:.72,ax:-.02,ay:-.35,az:.32,wa:-.5,wy:.16,bx:.34,by:-.3,bz:-.18,wb:-.32,fax:-.44,faz:.2,fbx:.42,fbz:-.14,g:0}),parts:()=>lbParts(0),build:r=>lbBuild(r,0),hs:1.24,sc:1.03,hp:1000,v:'lb_',tip:1.76,ult:{n:6,iv:.24,dmg:40},
 ropes:[[11,.125,.165,'#1d0c14','#d8101e','P','head',-.17,.3,0,'back'],[10,.12,.135,'#3a0a14','#ff2430','P','head',-.17,.27,.07,'back'],[9,.115,.115,'#1d0c14','#b80e1a','P','head',-.16,.24,-.06,'low'],[13,.115,.1,'#d00f1e','#ff2a2c',0,'chest',-.13,.0,.12,'back'],[11,.11,.085,'#a00c18','#e0141f',0,'chest',-.13,-.03,-.1,'low'],[12,.115,.115,'#c00e1c','#ff2a2c',0,'hips',-.12,.03,.14,'back'],[10,.11,.1,'#8a0a16','#d8121f',0,'hips',-.12,.03,-.1,'low']]};
FO.lubu2.base=pose({...CH.lubu.base,hy:1.16,ln:.03,hd:-.08,ax:-.05,ay:-.2,az:.36,wa:-.34,wy:.2,bx:.36,by:-.22,bz:-.22,wb:-.3,fax:-.1,fbx:.1,fay:.2,fby:.2});
POB.lubu='#5a0a16';
