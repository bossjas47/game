// Sculpted pieces: unpacked once, then dressed with any colours. MDL (js/mdl.js) holds them; every body in the game is put together here.
const PCS={},SMO=new Set(['#8a5a4a','#c98f86','#efa9a0','#d98a86']);
{let D=null;const un=()=>{const s=atob(MDL.b),n=s.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=s.charCodeAt(i);MDL.b='';return u.buffer};
 PCS.get=function(k){let c=this['_'+k];if(c)return c;const h=MDL.h[k];if(!h)throw Error('no piece '+k);D=D||un();const[o,n,t,x,y,z,s,pal,uv]=h,p=new Float32Array(n*3),q=new Float32Array(n*3),ix=new Uint32Array(t*3);let b=o;const dv=new Int16Array(D,b,n*3);b+=n*6;
  for(let a=0;a<3;a++){let v=0;const l=[x,y,z][a];for(let i=0;i<n;i++){v=(v+dv[a*n+i])&65535;p[i*3+a]=l+v*s}}const di=new Int16Array(D,b,t*3);b+=t*6;let v=0;for(let i=0;i<t*3;i++)ix[i]=v+=di[i];const nn=new Int8Array(D,b,n*3);b+=n*3;for(let a=0;a<3;a++)for(let i=0;i<n;i++)q[i*3+a]=nn[a*n+i]/127;const ci=new Uint8Array(D,b,n);b+=n;let u=null;if(uv){b+=b%2;const r=new Uint16Array(D,b,n*2);u=new Float32Array(n*2);for(let i=0;i<n;i++){u[i*2]=r[i]/65535;u[i*2+1]=r[n+i]/65535}}
  return this['_'+k]={p,q,ix,ci,u,pal,n}}}
// a fist: one round ball, four fingers folded over it, a thumb across. It takes the place of the carved hand on everybody
{const gt=PCS.get,fist=()=>{const p=[],q=[],ix=[],ci=[],put=(d,c,r,rz=0,k=0)=>{const G_=new THREE.IcosahedronGeometry(1,d).attributes.position.array,M=new Map(),C=Math.cos(rz),S=Math.sin(rz);for(let i=0;i<G_.length;i+=3){const x=G_[i],y=G_[i+1],z=G_[i+2],h=[x,y,z].map(v=>Math.round(v*1e4)).join();let j=M.get(h);if(j===undefined){j=p.length/3;M.set(h,j);const X=x*r[0],Y=y*r[1],nx=x/r[0],ny=y/r[1],nz=z/r[2],l=Math.hypot(nx,ny,nz);p.push(c[0]+X*C-Y*S,c[1]+X*S+Y*C,c[2]+z*r[2]);q.push((nx*C-ny*S)/l,(nx*S+ny*C)/l,nz/l);ci.push(k)}ix.push(j)}};
  put(2,[0,-.272,0],[.0555,.0585,.0575]);for(let i=0;i<4;i++){const z=(i-1.5)*.0255,e=1-.10*Math.abs(i-1.3);put(1,[.0150,-.2920,z],[.0440*e,.0345*e,.0155],.55)}put(1,[.0400,-.2570,.0100],[.0200,.0165,.0370],.2);put(1,[0,-.222,0],[.0400,.0300,.0400]);
  return{p:new Float32Array(p),q:new Float32Array(q),ix:new Uint32Array(ix),ci:new Uint8Array(ci),u:null,pal:['skin','crease'],n:p.length/3}};PCS.get=function(k){return k=='hand'?this._fist||(this._fist=fist()):gt.call(this,k)}}
const CREASE={'#f3c6a4':'#cf8f70','#dc9a68':'#b06a40','#f6d2b4':'#d39b7c','#c98f66':'#9a5f3c','#8a5a4a':'#5e362c','#efa9a0':'#c47a74','#7fa3b8':'#52788f','#b8584a':'#853428','#f2e4e0':'#c9a8a8','#e8c9a6':'#c0926c'};for(const k in CREASE)SKIN_TONES.add(CREASE[k]);
const crease=s=>CREASE[s]||(()=>{const c=new THREE.Color(s).multiplyScalar(.72);const h='#'+c.getHexString();SKIN_TONES.add(h);return h})();
// put a piece into a builder: slots give the colours, side<0 turns it for the other arm
GB.prototype.pc=function(k,m={},pos,scl,rot){const P=PCS.get(k),n=P.n,M=new THREE.Matrix4(),s=scl===undefined?[1,1,1]:typeof scl=='number'?[scl,scl,scl]:scl;if(TOON.lp&&k=='hand'){const z=m.lb?1.02:1.30;pos=[(pos?pos[0]:0),(pos?pos[1]:0)+.285*(z-1)*.72,(pos?pos[2]:0)];for(let i=0;i<3;i++)s[i]*=z}M.compose(new V3(...(pos||[0,0,0])),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot||[0,0,0]))),new V3(...s));const NM=new THREE.Matrix3().getNormalMatrix(M),a=new V3(),flip=s[0]*s[1]*s[2]<0,o=this.p.length/3,C=P.pal.map(c=>{const h=c[0]=='#'?c:c=='crease'?crease(m.skin):m[c]||m.a||m.top||'#ff00ff';return c=='crease'?lin(h):lc(h)});
 if(!this.uv){this.uv=[];for(let i=0;i<o*2;i++)this.uv.push(0)}while(this.uv.length<o*2)this.uv.push(0);if(!this.ix){this.ix=[];for(let i=0;i<o;i++)this.ix.push(i)}else for(let i=this.xn;i<o;i++)this.ix.push(i);
 for(let i=0;i<n;i++){a.fromArray(P.p,i*3).applyMatrix4(M);this.p.push(a.x,a.y,a.z);a.fromArray(P.q,i*3).applyMatrix3(NM).normalize();this.q.push(a.x,a.y,a.z);const c=C[P.ci[i]];this.c.push(c.r,c.g,c.b);if(P.u)this.uv.push(P.u[i*2],P.u[i*2+1]);else this.uv.push(0,0)}
 {const hr=k[0]=='h'&&k[1]=='_',G=P.pal.map(c=>c=='skin'||c=='crease'?3:hr?(c[0]=='#'?(TOON.kind(c)||1):1):TOON.kind(c[0]=='#'?c:m[c]||m.a||m.top));for(let i=0;i<n;i++)this.g_.push(G[P.ci[i]]);if(hr&&SMO.has(P.pal[0])){const M_=P.pal.map(c=>SMO.has(c));(this.so_=this.so_||[]).push([this.g_.length-n,n,M_,P.ci])}}
 const I=P.ix;for(let i=0;i<I.length;i+=3)flip?this.ix.push(o+I[i],o+I[i+2],o+I[i+1]):this.ix.push(o+I[i],o+I[i+1],o+I[i+2]);this.xn=this.p.length/3;return this};
{const g0=GB.prototype.geo,m0=GB.prototype.mesh;GB.prototype.geo=function(){const g=g0.call(this);if(this.ix){const N=this.p.length/3;for(let i=this.xn;i<N;i++)this.ix.push(i);this.xn=N;while(this.uv.length<N*2)this.uv.push(0);g.setIndex(N>65535?new THREE.Uint32BufferAttribute(this.ix,1):new THREE.Uint16BufferAttribute(this.ix,1));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2))}if(this.fc&&TOON.lp){const N=this.g_.length,S=new Float32Array(N*3);for(let i=0;i<N;i++)if(this.g_[i]==3)for(let a=0;a<3;a++)S[i*3+a]=this.q[i*3+a];for(const[o,n,M_,ci]of this.so_||[])for(let i=0;i<n;i++)if(M_[ci[i]])for(let a=0;a<3;a++)S[(o+i)*3+a]=this.q[(o+i)*3+a];g.setAttribute('sn',new THREE.BufferAttribute(S,3))}return g};
 GB.prototype.mesh=function(mat,sh){if(this.fc){if(!mat)mat=MAT.body.clone();if(!mat.isMeshBasicMaterial){mat.map=FACE.tex(this.fc);mat.defines={...mat.defines,HEAD:''};mat.userData.sw={value:new THREE.Vector3()};mat.needsUpdate=true}}return m0.call(this,mat,sh)}}
// ---------- drawn faces. Head units: .26 across, y up, 0 between the eyes
const FACE={m:{},n:512,
 tex(o){const k=JSON.stringify(o);if(this.m[k])return this.m[k];const c=document.createElement('canvas');const N=o.ex&&this.lean?256:this.n;c.width=c.height=N;const x=c.getContext('2d');x.translate(N/2,N/2);x.scale(N/.26,-N/.26);x.lineCap=x.lineJoin='round';this.x=x;this.draw(o);const t=new THREE.CanvasTexture(c);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;return this.m[k]=t},
 path(p,s=1){const x=this.x;x.beginPath();x.moveTo(p[0][0]*s,p[0][1]);for(const q of p.slice(1))q.length==2?x.lineTo(q[0]*s,q[1]):x.bezierCurveTo(q[0]*s,q[1],q[2]*s,q[3],q[4]*s,q[5])},
 fill(p,c,s=1,a=1){this.path(p,s);this.x.globalAlpha=a;this.x.fillStyle=c;this.x.fill();this.x.globalAlpha=1},line(p,w,c,s=1,a=1){this.path(p,s);this.x.globalAlpha=a;this.x.lineWidth=w;this.x.strokeStyle=c;this.x.stroke();this.x.globalAlpha=1},
 eye(s,o){const x=this.x,fem=o.fem,w=.0255,h=(fem?.0225:.0200)*(o.op??.9),ink=o.ink||'#1a0810',la=o.lash||ink;x.save();x.translate(s*(o.cx||.0465),-.0145+(o.ey||0));x.scale(s,1);x.rotate((o.ang??10)*PI/180);const z=(o.sz||1.2)*1.02;x.scale(z,z);
  // the opening: flat and heavy on top, lifted at the outer corner
  const sh=[[-w*.98,-h*.10],[-w*.80,h*.62,-w*.30,h*.98,w*.22,h*.96],[w*.66,h*.94,w*.94,h*.62,w*1.02,h*.22],[w*.92,-h*.42,w*.52,-h*.92,w*.02,-h*.94],[-w*.50,-h*.92,-w*.84,-h*.58,-w*.98,-h*.10]];
  x.save();this.path(sh);x.fillStyle=o.white||'#fbf7f8';x.fill();x.clip();const ix=(o.look||0)*s+w*.03,iy=-h*.02,rx=.0136*(o.ir||1),ry=Math.min(.0190*(o.ir||1),h*1.12),el=(a,b,p,q,c,al=1)=>{x.beginPath();x.ellipse(ix+a,iy+b,p,q,0,0,7);x.globalAlpha=al;x.fillStyle=c;x.fill();x.globalAlpha=1};
  const C=new THREE.Color(o.iris),hx=k=>'#'+k.getHexString(),lo=hx(C.clone().lerp(new THREE.Color('#fff2c8'),.42)),dk=hx(C.clone().multiplyScalar(.30)),g=x.createLinearGradient(0,iy+ry,0,iy-ry);g.addColorStop(0,dk);g.addColorStop(.40,o.iris2);g.addColorStop(.62,o.iris);g.addColorStop(1,lo);
  el(0,0,rx*1.10,ry*1.07,ink);el(0,0,rx*.96,ry*.95,g);
  if(o.slit)el(0,0,rx*.17,ry*.80,ink);else{el(0,ry*.04,rx*.46,ry*.50,ink);el(0,-ry*.02,rx*.20,ry*.22,dk,.0)}
  x.beginPath();x.ellipse(ix,iy-ry*.10,rx*.72,ry*.70,0,PI*1.12,PI*1.88);x.lineWidth=.0019;x.strokeStyle=lo;x.globalAlpha=.85;x.stroke();x.globalAlpha=1;
  // shade the lid throws
  this.path([[-w*1.2,h*.42],[-w*.5,h*.66,w*.4,h*.70,w*1.2,h*.34],[w*1.3,h*1.6],[-w*1.2,h*1.6]]);x.fillStyle='#3a1f4a';x.globalAlpha=.30;x.fill();x.globalAlpha=1;
  const hs=-s;el(hs*rx*.42,ry*.44,rx*.36,ry*.27,'#ffffff');el(-hs*rx*.44,-ry*.46,rx*.18,ry*.13,'#ffffff',.95);x.restore();
  // upper lash: thin at the nose, thick over the pupil, a blade past the corner
  this.fill([[-w*1.10,-h*.20],[-w*.86,h*.62,-w*.34,h*1.02,w*.20,h*1.00],[w*.66,h*.98,w*.92,h*.68,w*1.02,h*.14],[w*1.14,h*.44,w*1.34,h*.70,w*1.60,h*.86],[w*1.40,h*1.02,w*1.22,h*1.08,w*1.10,h*1.06],[w*.90,h*1.44,w*.46,h*1.60,w*.06,h*1.52],[-w*.50,h*1.42,-w*.98,h*.86,-w*1.10,-h*.20]],la);
  if(fem)for(const[a,b,c,d,k]of[[1.0,.72,1.72,1.34,.0032],[.84,1.10,1.42,1.80,.0028],[1.0,-.02,1.46,.10,.0020]])this.line([[w*a,h*b],[w*(a+c)/2,h*(b+d)/2-h*.10,w*c*.97,h*d*.96,w*c,h*d]],k,la);
  this.line([[w*1.02,h*.10],[w*.92,-h*.50,w*.56,-h*.98,w*.10,-h*1.02]],.0017,la,1,.95);this.line([[-w*.10,-h*1.0],[-w*.40,-h*.98,-w*.62,-h*.80,-w*.74,-h*.62]],.0010,la,1,.45);
  this.line([[-w*.62,h*1.50],[-w*.10,h*1.98,w*.56,h*2.02,w*1.12,h*1.52]],.0012,ink,1,.50);x.restore()},
 BR:{fierce:[[.0105,.0135],[.026,.0190,.050,.0370,.094,.0520],[.074,.0585,.036,.0480,.0085,.0305],[.0065,.0250,.0070,.0180,.0105,.0135]],calm:[[.0170,.0300],[.032,.0365,.056,.0430,.092,.0370],[.066,.0520,.036,.0500,.0165,.0405],[.0145,.0370,.0148,.0330,.0170,.0300]],thick:[[.0085,.0105],[.026,.0165,.050,.0375,.096,.0530],[.076,.0650,.036,.0540,.0060,.0350],[.0030,.0270,.0040,.0170,.0085,.0105]],soft:[[.0210,.0350],[.036,.0415,.056,.0445,.084,.0390],[.060,.0490,.038,.0475,.0205,.0405],[.0195,.0385,.0198,.0365,.0210,.0350]],worry:[[.0160,.0450],[.032,.0440,.058,.0370,.090,.0240],[.066,.0420,.038,.0540,.0165,.0550],[.0140,.0520,.0140,.0480,.0160,.0450]]},
 M:{smirk:(f,l)=>{f.line([[-.0150,-.0700],[-.004,-.0738,.012,-.0730,.0275,-.0605]],.0027,l);f.line([[.0262,-.0575],[.0300,-.0612]],.0018,l);f.line([[-.005,-.0815],[0,-.083,.004,-.083,.009,-.0812]],.0013,l,1,.5)},
  cocky:(f,l)=>{f.fill([[-.0130,-.0665],[-.002,-.0690,.014,-.0680,.0300,-.0575],[.0260,-.0745,.010,-.0815,-.0130,-.0665]],'#6a1418');f.fill([[-.0110,-.0668],[-.002,-.0690,.014,-.0680,.0285,-.0585],[.0230,-.0690,.006,-.0728,-.0110,-.0668]],'#ffffff');f.line([[-.0165,-.0645],[-.004,-.0692,.014,-.0684,.0325,-.0550]],.0026,l);f.line([[-.0130,-.0668],[.010,-.0815,.0260,-.0745,.0300,-.0580]],.0016,l)},
  flat:(f,l)=>{f.line([[-.0165,-.0700],[-.006,-.0716,.006,-.0712,.0170,-.0688]],.0026,l);f.line([[-.006,-.0810],[-.002,-.0824,.003,-.0824,.007,-.0810]],.0013,l,1,.45)},frown:(f,l)=>{f.line([[-.0200,-.0745],[-.009,-.0672,.009,-.0672,.0205,-.0750]],.0029,l);f.line([[-.007,-.0835],[-.003,-.085,.003,-.085,.007,-.0835]],.0014,l,1,.5)},
  grin:(f,l)=>{f.fill([[-.0300,-.0580],[-.016,-.0655,.012,-.0665,.0330,-.0550],[.0290,-.0800,.012,-.0905,.002,-.0905],[-.012,-.0905,-.0260,-.0800,-.0300,-.0580]],'#6a1418');f.fill([[-.0155,-.0852],[-.006,-.0780,.008,-.0780,.0180,-.0845],[.010,-.0915,-.007,-.0915,-.0155,-.0852]],'#e8605a');f.fill([[-.0290,-.0592],[-.016,-.0655,.012,-.0665,.0320,-.0562],[.0290,-.0670,.012,-.0742,.002,-.0742],[-.010,-.0742,-.0260,-.0690,-.0290,-.0592]],'#ffffff');for(const q of[-1,1])f.fill([[q*.0205+.001,-.0668],[q*.0185+.001,-.0800],[q*.0130+.001,-.0708]],'#ffffff');f.line([[-.0335,-.0545],[-.017,-.0655,.012,-.0668,.0365,-.0515]],.0027,l);f.line([[-.0300,-.0585],[-.0260,-.0800,-.012,-.0905,.002,-.0905],[.012,-.0905,.0290,-.0800,.0330,-.0555]],.0018,l)},
  roar:(f,l)=>{f.fill([[-.030,-.058],[-.012,-.054,.012,-.054,.030,-.058],[.030,-.093,-.030,-.093,-.030,-.058]],'#5a1014');f.fill([[-.028,-.059],[-.012,-.055,.012,-.055,.028,-.059],[.020,-.067,-.020,-.067,-.028,-.059]],'#fff8f0');for(const s of[-1,1]){f.fill([[.024,-.061],[.0195,-.079],[.013,-.063]],'#fff8f0',s);f.fill([[.020,-.0855],[.016,-.073],[.011,-.0875]],'#fff8f0',s)}f.line([[-.030,-.058],[-.012,-.054,.012,-.054,.030,-.058],[.030,-.093,-.030,-.093,-.030,-.058]],.0022,l)},
  lips:(f,l,o)=>{const c=o.lip||'#d8485a';f.fill([[-.0125,-.0692],[-.007,-.0645,-.003,-.0638,0,-.0655],[.003,-.0638,.007,-.0645,.0125,-.0692],[.006,-.0700,-.006,-.0700,-.0125,-.0692]],c);f.fill([[-.0095,-.0702],[-.005,-.0782,.005,-.0782,.0095,-.0702]],c,1,.80);f.line([[-.0150,-.0680],[-.006,-.0706,.006,-.0706,.0160,-.0668]],.0017,l);f.fill([[-.003,-.0738],[-.001,-.0728,.003,-.0728,.005,-.0738],[.003,-.0755,-.001,-.0755,-.003,-.0738]],'#fff',1,.55)},none:()=>{}},
 draw(o){const x=this.x,l=o.mc||'#4a141c';if(o.under)o.under(this);{const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,o.bl2||'rgba(232,96,72,.34)');g.addColorStop(1,'rgba(232,96,72,0)');for(const s of[-1,1]){x.save();x.translate(s*.058,-.038);x.scale(.030,.017);x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()}}if(o.blush)for(const s of[-1,1]){x.save();x.globalAlpha=.28;x.fillStyle=o.blush;x.beginPath();x.ellipse(s*.058,-.040,.017,.008,0,0,7);x.fill();x.restore()}
  const Q=DRAW[o.mark];if(Q)Q(this,o);for(const s of[-1,1])if(!(o.patch&&s==o.patch))this.eye(s,o);for(const s of[-1,1])this.fill(this.BR[o.br||'calm'],o.brow||'#241a18',s);
  if(!o.nonose){this.fill([[.0035,-.0370],[.0085,-.0420,.0070,-.0470,.0005,-.0462],[.0030,-.0440,.0040,-.0410,.0035,-.0370]],o.ns||'#a8604a',1,.85)}(this.M[o.mouth||'flat']||this.M.flat)(this,l,o)}};
// marks painted on the skin
const DRAW={
 old(f){for(const s of[-1,1]){f.line([[.030,-.036],[.042,-.043,.056,-.042,.068,-.034]],.0014,'#8a5a40',s,.8);f.line([[.020,-.046],[.030,-.056,.032,-.066,.030,-.076]],.0016,'#8a5a40',s,.8);f.line([[.084,-.004],[.092,.002]],.0013,'#8a5a40',s,.8);f.line([[.084,-.012],[.093,-.012]],.0013,'#8a5a40',s,.8)}f.line([[-.030,.050],[-.010,.054,.010,.054,.030,.050]],.0013,'#8a5a40',1,.7)},
 lian(f){for(const[a,l]of[[90,.026],[52,.021],[128,.021]]){const c=Math.cos(a*PI/180),s=Math.sin(a*PI/180),p=(u,v)=>[c*l*u-s*v,.036+s*l*u+c*v];f.fill([p(0,0),[...p(.4,.0062),...p(.7,.005),...p(1,0)],[...p(.7,-.005),...p(.4,-.0062),...p(0,0)]],'#d81e2c')}for(const s of[-1,1])f.fill([[.036,-.036],[.050,-.035,.062,-.031,.076,-.022],[.066,-.036,.052,-.043,.036,-.036]],'#d81e2c',s)},
 heng(f){for(const s of[-1,1]){f.fill([[.050,-.042],[.060,-.040,.072,-.036,.088,-.024],[.078,-.042,.066,-.049,.050,-.042]],'#d8262c',s);f.fill([[.054,-.055],[.062,-.053,.072,-.050,.082,-.042],[.074,-.055,.066,-.060,.054,-.055]],'#d8262c',s)}},
 third(f){f.fill([[0,.080],[.0105,.070,.0105,.048,0,.034],[-.0105,.048,-.0105,.070,0,.080]],'#7a2a30');f.fill([[0,.075],[.0075,.068,.0075,.050,0,.040],[-.0075,.050,-.0075,.068,0,.075]],'#fff6d8');f.fill([[0,.067],[.0042,.062,.0042,.053,0,.048],[-.0042,.053,-.0042,.062,0,.067]],'#ffb020');f.fill([[0,.062],[.0018,.059,.0018,.055,0,.052],[-.0018,.055,-.0018,.059,0,.062]],'#1a0a08')},
 stripe(f,o){for(const s of[-1,1]){f.fill([[.040,-.040],[.090,-.030],[.091,-.037],[.041,-.047]],o.mk||'#c8302a',s);f.fill([[.044,-.053],[.084,-.045],[.084,-.051],[.045,-.059]],o.mk||'#c8302a',s)}},
 petal(f,o){for(let i=0;i<5;i++){const a=PI/2+i*TAU/5,c=Math.cos(a),s=Math.sin(a);f.fill([[0,.052],[c*.006-s*.006,.052+s*.006+c*.006,c*.012-s*.004,.052+s*.012+c*.004,c*.014,.052+s*.014],[c*.012+s*.004,.052+s*.012-c*.004,c*.006+s*.006,.052+s*.006-c*.006,0,.052]],o.mk||'#e0405a')}},
 drop(f,o){f.fill([[0,.072],[.007,.060,.007,.050,0,.046],[-.007,.050,-.007,.060,0,.072]],o.mk||'#1fc08a')},
 scale(f,o){for(const s of[-1,1])for(const[x,y]of[[.074,-.024],[.082,-.034],[.068,-.036],[.077,-.046]])f.fill([[x,y+.005],[x+.004,y],[x,y-.005],[x-.004,y]],o.mk||'#9fe4ff',s,.9)},
 liner(f,o){for(const s of[-1,1])f.fill([[.060,.004],[.076,.010,.086,.018,.092,.028],[.082,.004,.072,-.002,.060,.004]],o.mk||'#e0405a',s,.85)},
 judge(f){for(const s of[-1,1]){f.fill([[.006,.012],[.016,.030,.030,.040,.044,.046],[.030,.052,.012,.044,.002,.022]],'#4a1410',s,.75);f.line([[.026,-.044],[.034,-.054,.036,-.060,.036,-.070]],.0030,'#6a201a',s,.8)}},
 scar(f){f.line([[.030,.040],[.046,-.040]],.0040,'#b0503c',1,.9)}
};
// the plain old description of a face becomes a drawn one
face=function(g,o){const fem=o.fem??((o.w||1)<.96),c=new THREE.Color(o.iris),d=c.clone().multiplyScalar(.52),l=c.clone().lerp(new THREE.Color('#ffffff'),.12);const S=o.s||1.18;g.pc(fem?'headF':'headM',{skin:o.skin},[S>1.05?-.012:0,S>1.05?-.008:0,0],[S,S*(o.long||1),S*(o.w&&!fem?o.w:1)]);if(o.ears)g.pc('earP',{skin:o.skin},[0,0,0],S);
 g.fc={iris:'#'+l.getHexString(),iris2:'#'+d.getHexString(),brow:o.brow,lash:o.lash,br:o.br||((o.bs??.3)<0?'worry':(o.bs??.3)<.2?(fem?'soft':'calm'):(o.bs??.3)>.38?'thick':'fierce'),ang:o.ang??(o.sl??.3)*32,op:o.op??(fem?1.02:.86)*Math.min(1.1,o.eh||1),sz:o.sz||(fem?1.28:1.2),fem:fem?1:0,es:o.es,mouth:o.nomouth?'none':o.mouth||(fem?'lips':'flat'),lip:o.lip,mark:o.mark,mk:o.mk,white:o.ew&&o.ew!='#fffaf2'&&o.ew!='#fff8e8'?o.ew:undefined,slit:o.slit?1:0,blush:o.blush||(fem?'#ff7a7a':undefined),ns:o.ns,look:o.look,skn:o.skin,mc:o.mc,ink:o.ink}};
// ---------- bodies
hum=function(o){const P={},f=o.fat||1,sk=o.skin,fem=o.fem??f<.95,K=o.build||(f>=1.35?'H':fem?'F':'M'),cr={skin:sk},ss=(g,k,m,p,s,r)=>g.pc(k,m,p,s,r),bare=o.sleeve==sk,tr=o.trim||(o.belt==o.top?o.top2:o.belt);
 const S=K=='B'?[1.0,1,1.0]:K=='H'?[1,1,1]:[Math.sqrt(f),1,Math.sqrt(f)];let g=P.chest=new GB();
 const wear=o.wear||[[o.wide||fem?'robe':o.knee?'plate':'robe',{top:o.top,trim:o.top2}]];const cov=wear.some(w=>w[0]=='robe'||w[0]=='plate')?.95:1;if(!o.shut)ss(g,'tor'+K,cr,undefined,[S[0]*cov,1,S[2]*cov]);
 for(const[k,m,p,s,r]of wear)ss(g,(k=='robe'||k=='plate')&&fem?k+'F':k,{top:o.top,trim:o.top2,...m},p,s||(K=='H'||K=='B'?[1.35,1,1.22]:S),r);
 if(o.chest)o.chest(g);
 g=P.hips=new GB();ss(g,'hipP',{pant:o.pant},undefined,[Math.sqrt(f)*1.02,1,Math.sqrt(f)]);const BS_=K=='H'?[1.42,1.05,1.36]:K=='B'?[1.22,1.1,1.25]:S;ss(g,'belt',{a:o.belt,b:o.belt2||o.belt},undefined,BS_);
 const bk=(k,m)=>ss(g,k,m,[(BS_[0]-1)*.13,0,0]);if(o.buckle)bk(o.buckle[0],o.buckle[1]);
 for(const[k,m,s]of o.skirts||(o.skirt?(()=>{const[n,c1,c2,L]=o.skirt;return L>=.42?[['robeS',{a:c2,b:c1},[1,L/.56,1]]]:[['leather',{a:c1,b:c2,c:c2},[1,L/.3,1]]]})():[]))ss(g,k,m,undefined,[(s?s[0]:1)*BS_[0],s?s[1]:1,(s?s[2]:1)*BS_[2]]);
 if(o.hips)o.hips(g);
 const aw=o.aw||1,aS=[aw,1,aw],pad=o.pad||(o.sh&&o.sh!=o.top&&!fem&&!o.wide?['pauld',{a:o.sh,trim:tr,gem:o.top}]:null);
 const ua=s=>{const g=new GB();if(bare||o.arms=='bare')ss(g,'ua',cr,undefined,aS);else ss(g,'slv',{sleeve:o.sleeve||o.top},undefined,aS);if(pad&&(!pad[2]||pad[2]==s))ss(g,pad[0],pad[1],undefined,[aw*(pad[3]||1),pad[3]||1,(s>0?-1:1)*aw*(pad[3]||1)]);if(o.up)o.up(g,s);return g};
 const fa=s=>{const g=new GB();if((o.arm&&o.arm!=sk&&!bare)||(o.wide&&!fem&&o.arm!=sk))ss(g,'slvf',{arm:o.arm||o.sleeve||o.top},undefined,aS);else ss(g,'fa',cr,undefined,aS);if(o.brace)ss(g,'bracer',{a:o.brace,b:o.brace2||tr},undefined,aS);if(o.wrap)ss(g,'wrap',{a:o.wrap},undefined,aS);if(o.wide)ss(g,'bell',{a:o.wide,b:o.wide2||tr},undefined,[1.05,1,1.05]);ss(g,'hand',{skin:o.hand||sk},[0,.3575*((o.hz||1)-1),0],o.hz?[o.hz,o.hz,o.hz]:[aw*.98,Math.min(1.12,Math.max(1,aw*.98)),aw*.98]);if(o.fore)o.fore(g,s);return g};
 P.uaA=ua(1);P.uaB=ua(-1);P.faA=fa(1);P.faB=fa(-1);const lw=o.lw||1,lS=[lw,1,lw],th=()=>new GB().pc('th',{pant:o.pant},undefined,lS);P.thA=th();P.thB=th();
 const sh=()=>{const g=new GB();if(o.flame)g.pc('shfl',{pant:o.pant,flame:o.flame},undefined,lS);else g.pc('sh',{pant:o.pant},undefined,lS);if(o.lwrap){g.pc('lwrap',{shin:o.lwrap},undefined,lS);g.pc('band',{a:o.band||tr},undefined,lS)}else g.pc('boot',{shin:o.shin,trim:o.shin2||tr},undefined,lS);if(o.greave)g.pc('greave',o.greave,undefined,lS);if(o.knee)g.pc('knee',{a:o.knee},undefined,lS);return g};P.shA=sh();P.shB=sh();
 const ft=()=>{const g=new GB();g.pc('foot',{foot:o.foot,toe:o.toe||tr},undefined,[1.05,1,1.0*Math.sqrt(lw)]);if(o.wing)g.pc('wing',o.wing);return g};P.ftA=ft();P.ftB=ft();return P};
// ---------- faces for the faceted look: a carved eye that burns, a brow like a blade, nothing else fussy
// an outline given by a few corners, drawn as one soft curve. only the corners named in K stay sharp
const curve=(E,K=[],m=6)=>{const n=E.length,o=[],d=(i,j)=>[E[j][0]-E[i][0],E[j][1]-E[i][1]];for(let i=0;i<n;i++){const j=(i+1)%n,h=(i+n-1)%n,k=(i+2)%n,A=K.includes(i)?d(i,j):d(h,j).map(v=>v/2),B=K.includes(j)?d(i,j):d(i,k).map(v=>v/2);for(let s=0;s<m;s++){const t=s/m,t2=t*t,t3=t2*t;o.push([0,1].map(a=>E[i][a]*(2*t3-3*t2+1)+A[a]*(t3-2*t2+t)+E[j][a]*(3*t2-2*t3)+B[a]*(t3-t2)))}}return o},tipOf=E=>E.reduce((m,q,i)=>q[0]>E[m][0]?i:m,0);
if(TOON.lp){const sc=(P,a,b)=>P.map(q=>[q[0]*a,q[1]*b]);
 FACE.eye0=function(s,o){const x=this.x,fem=o.fem,w=.0275,h=(fem?.0262:.0190)*Math.min(1.12,Math.max(.86,o.op??.95)),ink=o.ink||'#1a0810';x.save();x.translate(s*(o.cx||.0480),-.0150+(o.ey||0));x.scale(s,1);x.rotate((fem?Math.min(4,o.ang??4):Math.max(5,o.ang??8)*.42)*PI/180);const z=(o.sz||1.2)*.88;x.scale(z,z*(o.sq||1));if(!o.ne){
  const E_=fem?[[-1.0,-.30],[-.74,.62],[.06,1.06],[.86,.82],[1.10,.22],[.78,-.66],[.08,-1.0],[-.66,-.82]]:[[-1.08,-.22],[-.10,.50],[.94,.80],[1.16,.12],[.80,-.70],[.14,-1.0],[-.62,-.80]],E=curve(E_,fem?[0]:[0,2]);
  const C=new THREE.Color(o.iris),H={};C.getHSL(H);const hx=c=>'#'+c.getHexString(),mk=(l,sa)=>hx(new THREE.Color().setHSL(H.h,Math.min(1,H.s*sa),l));
  // the hollow round the eye
  if(fem)this.fill(sc([[-1.10,-.36],[-.80,.70],[.08,1.16],[.96,.92],[1.20,.24],[.84,-.72],[.08,-1.08],[-.72,-.90]],w,h),hx(new THREE.Color(ink).lerp(new THREE.Color('#c87a70'),.62)));else this.fill(sc(E,w*1.20,h*1.24),hx(new THREE.Color(o.brow||ink).lerp(new THREE.Color('#5a1210'),.35)));
  x.save();this.path(sc(E,w,h));x.clip();
  if(fem){this.fill(sc([[-2,-2],[2,-2],[2,2],[-2,2]],w,h),o.white||'#fff6f0');const g=x.createLinearGradient(0,h,0,-h);g.addColorStop(0,mk(.16,1));g.addColorStop(.45,mk(Math.max(.34,H.l*.85),1.15));g.addColorStop(1,mk(.78,1.2));const I=[[-.58,.0],[-.40,.70],[.10,1.05],[.60,.70],[.78,.0],[.56,-.72],[.10,-1.02],[-.38,-.72]];this.fill(sc(I,w,h*1.02),g);this.fill(sc([[-.14,.0],[.10,.46],[.34,.0],[.10,-.40]],w,h),mk(.10,1));this.fill(sc([[-.40*s-.0,.36],[-.16*s,.80],[.16*s,.52],[-.10*s,.20]].map(q=>[q[0]+.10,q[1]]),w,h),'#ffffff');this.fill(sc([[.30,-.42],[.44,-.24],[.56,-.44],[.42,-.62]],w,h),'#ffffff',1,.85)}
  else{const warm=H.h<.17||H.h>.93,g=x.createRadialGradient(w*.18,-h*.12,0,w*.12,-h*.05,w*1.12);g.addColorStop(0,warm?'#fffbd2':mk(.96,1));g.addColorStop(.34,warm?new THREE.Color('#ffe35a').lerp(C,.18).getStyle():mk(.80,1.2));g.addColorStop(.74,mk(Math.max(.52,H.l),1.4));g.addColorStop(1,mk(.34,1.3));x.fillStyle=g;x.fillRect(-w*1.4,-h*1.4,w*2.8,h*2.8)}
  x.restore();
  // the lid is one hard wedge
  if(fem){this.fill(sc([[-1.26,-.10],[-.84,.78],[.02,1.34],[.98,1.20],[1.86,1.52],[1.36,.70],[1.14,.18],[.86,.70],[.06,.90],[-.70,.48]],w,h),o.lash||ink)}
  }x.restore();
  // brow
  x.save();x.translate(s*(o.cx||.0480),-.0150+(o.ey||0));x.scale(s,1);x.scale(z,z);x.translate(0,o.bd||0);x.rotate(o.bt||0);const b=o.brow||'#241a18';if(fem)this.fill([[-w*.72,h*1.78],[-w*.1,h*2.22],[w*1.02,h*2.06],[w*.1,h*1.94]],b);else{const k=o.br=='worry'?-.3:o.br=='calm'?.55:1,t=o.br=='thick'?1.35:1;this.fill([[-w*1.42,h*(.10+.5*(1-k))],[-w*1.20,h*(.95*t+.3*(1-k))],[w*.55,h*(1.55+.75*k*t)],[w*1.55,h*(1.20+1.05*k)],[w*1.18,h*(.70+.85*k)],[-w*.05,h*(.60+.35*k)]],b)}x.restore()};

 // everybody has eyes of their own, with a pupil. Lian keeps the ones that burn. Units: x from the nose (-1) to the temple (1), y up
 const A_=[[-1.05,-.20],[-.45,.52],[.25,.86],[.92,.66],[1.12,.12],[.72,-.52],[.05,-.74],[-.62,-.60]];
 const EY={
  // the winter outfit: a dark round pupil and a corner that slopes down, the kindest eyes in the game
  h_xmas:{E:[[-1.10,-.12],[-.62,.50],[.12,.74],[.84,.48],[1.42,-.14],[.86,-.44],[.10,-.64],[-.62,-.46]],h:.0226,a:-3,sc:'#fff9f4',i:[.46,.80],p:'round',ps:.60,rg:1,b:[[-1.30,.86],[-.55,1.42],[.80,1.70],[1.72,1.16],[.85,1.24],[-.30,1.02]],bl:1},
  // the silver general: wide, warm, lifted at the corner
  h_zhao:{E:[[-1.06,-.26],[-.72,.48],[.0,.88],[.82,.84],[1.26,.44],[.88,-.46],[.12,-.82],[-.62,-.66]],h:.0246,a:8,sc:'#fffaf4',i:[.56,.86],p:'round',ps:.46,rg:1,b:[[-1.36,.60],[-.98,1.18],[.40,1.72],[1.78,1.92],[1.10,1.20],[-.15,.94]]},
h_xw:{E:[[-1.08,-.20],[-.70,.44],[.02,.80],[.80,.76],[1.40,.34],[.92,-.42],[.12,-.72],[-.62,-.52]],h:.0236,a:6,sc:'#fff6ec',i:[.52,.84],p:'round',ps:.46,rg:1,b:[[-1.30,.70],[-.60,1.30],[.70,1.78],[1.75,1.52],[.90,1.16],[-.25,.92]],bl:1},
  // monkey: wide open, a great gold ring
  h_heng:{E:[[-1.02,-.30],[-.80,.52],[-.10,.98],[.70,.92],[1.10,.34],[.86,-.50],[.20,-.96],[-.62,-.88]],h:.0262,a:8,sc:'#fff3d8',i:[.60,.86],p:'round',ps:.40,rg:1,b:[[-1.35,.55],[-.95,1.15],[.20,1.95],[1.05,1.70],[1.62,2.25],[1.28,1.10],[.10,1.20]]},
  h_sage:{E:[[-1.05,-.24],[-.70,.50],[.0,.94],[.85,1.02],[1.24,.60],[.86,-.40],[.20,-.90],[-.62,-.80]],h:.0250,a:12,sc:'#2a1206',i:[.60,.88],p:'cross',ps:.46,rg:1,b:[[-1.35,.50],[-.9,1.10],[.3,2.0],[1.2,1.85],[1.85,2.6],[1.35,1.15],[.1,1.18]]},
  // monk: half shut, level, kind
  h_tang:{E:[[-1.05,.04],[-.50,.38],[.30,.46],[1.05,.16],[.70,-.38],[.05,-.56],[-.60,-.42]],h:.0215,a:0,sc:'#fbf4ea',i:[.44,.66],p:'round',ps:.52,lid:.5,b:[[-.95,1.42],[-.20,1.78],[.75,1.70],[1.25,1.30],[.60,1.40],[-.20,1.46]],bl:1},
  // pig: small, round, sly
  h_bajie:{E:[[-.72,-.10],[-.52,.56],[.05,.84],[.62,.58],[.84,-.02],[.56,-.62],[.02,-.82],[-.50,-.62]],h:.0232,a:4,cx:.050,sc:'#fff4ee',i:[.52,.70],p:'round',ps:.62,lid:.7,b:[[-1.15,.95],[-.85,1.75],[.25,2.05],[1.15,1.50],[.85,1.05],[-.05,1.32]]},
  // river ogre: white, staring, a pinprick
  h_wujing:{E:[[-1.0,-.42],[-.86,.40],[-.20,.84],[.66,1.02],[1.10,.60],[1.0,-.30],[.40,-.92],[-.50,-.98]],h:.0258,a:8,sc:'#fffbe8',i:[.34,.42],p:'round',ps:.46,rim:'#7a1410',b:[[-1.55,.12],[-1.35,1.05],[.10,1.62],[1.30,2.35],[1.62,1.90],[1.10,1.12],[-.10,.92]]},
  // sea prince: long, cold, split by a slit
  h_aobing:{E:[[-1.16,-.24],[-.40,.40],[.45,.80],[1.40,.84],[1.05,.10],[.55,-.48],[-.20,-.62],[-.80,-.50]],h:.0222,a:9,sc:'#eef8ff',i:[.46,.80],p:'slit',ps:.8,b:[[-1.05,.95],[-.30,1.35],[1.50,2.10],[.80,1.45],[-.20,1.05]],bl:1},
  // heaven's judge: level, hard, a ring in the iris
  h_erlang:{E:[[-1.10,-.08],[-.55,.46],[.35,.62],[1.20,.44],[.98,-.06],[.55,-.52],[-.15,-.62],[-.75,-.44]],h:.0212,a:7,sc:'#f6f8ff',i:[.44,.72],p:'ring',ps:.44,b:[[-1.35,.62],[-1.05,1.12],[1.45,1.95],[1.75,1.75],[1.05,1.12],[-.10,.86]]},
  // archer: a hawk's corner
  // bull: ember white, a bar across
  h_niumo:{E:[[-1.0,-.30],[-.62,.42],[.10,.74],[.92,.70],[1.14,.20],[.76,-.58],[.05,-.82],[-.68,-.70]],h:.0232,a:11,sc:'#ffd9a8',i:[.60,.74],p:'bar',ps:.60,rim:'#5a0c0a',lid:.35,b:[[-1.45,.05],[-1.20,1.0],[.20,1.55],[1.35,1.75],[1.10,1.05],[-.10,.90]]},
  // ghost catcher: bulging, red at the rim
  h_zhong:{E:[[-1.0,-.12],[-.76,.62],[-.05,1.02],[.72,.82],[1.06,.10],[.74,-.70],[.0,-1.04],[-.76,-.76]],h:.0268,a:6,sc:'#fffdf2',i:[.36,.46],p:'round',ps:.60,rim:'#c02a1a',b:[[-1.55,.42],[-1.30,1.55],[-.10,1.95],[1.20,2.65],[1.65,2.45],[1.05,1.40],[-.05,1.12]]},
  // war god: night where the white should be
  h_lubu:{E:[[-1.20,-.34],[-.35,.30],[.60,.66],[1.44,.96],[1.12,.16],[.62,-.44],[-.10,-.62],[-.80,-.54]],h:.0218,a:13,sc:'#1e060c',i:[.44,.76],p:'dia',ps:.62,hot:1,b:[[-1.48,.06],[-1.15,.80],[.50,1.40],[1.85,2.20],[1.25,1.10],[-.10,.72]]},
  // ---- the women
  h_baishe:{f:1,E:[[-1.20,-.38],[-.60,.46],[.20,.84],[1.02,.90],[1.42,.92],[1.02,.02],[.42,-.66],[-.40,-.76]],h:.0232,a:9,i:[.54,.92],p:'slit',ps:.86,hl:'dot'},
  h_hua:{f:1,E:[[-.98,-.24],[-.82,.62],[-.10,1.10],[.68,.96],[1.04,.24],[.82,-.66],[.10,-1.08],[-.68,-.88]],h:.0282,a:4,i:[.72,1.0],p:'round',ps:.44,hl:'star'},
  h_mengy:{f:1,E:[[-1.10,.0],[-.50,.38],[.30,.56],[1.14,.52],[.96,-.08],[.44,-.66],[-.30,-.74]],h:.0240,a:7,i:[.52,.82],p:'round',ps:.42,lid:.6,hl:'dot'},
  h_dc:{f:1,E:[[-1.04,-.10],[-.62,.58],[.10,.90],[.90,.84],[1.26,.50],[.84,-.50],[.10,-.90],[-.62,-.76]],h:.0256,a:6,i:[.62,.94],p:'round',ps:.40,hl:'moon'},
  h_meng:{E:[[-1.0,.02],[-.35,.26],[.45,.20],[1.05,-.16],[.45,-.40],[-.40,-.36]],h:.0200,a:-3,sc:'#f4ecd8',i:[.36,.60],p:'round',ps:.5,b:[[-.95,1.15],[-.1,1.55],[1.0,1.15],[.2,1.18]],bl:1}};
 // no corner climbs to the temple: the tip stays near the middle of the eye, the brow with it
 const low=(E,mx)=>{const t=tipOf(E),d=E[t][1]-mx,X=E[t][0];return d>0?E.map(([x,y])=>{const u=clamp(x/X);return[x,y-d*u*u]}):E};
 for(const k in EY){const S=EY[k];S.a*=.42;S.E=low(S.E,S.f?.30:.22);if(S.b)S.b=low(S.b,1.62);S.t=tipOf(S.E)*6;S.E=curve(S.E,S.f?[S.t/6]:[0,S.t/6]);if(S.b)S.b=curve(S.b,[0,tipOf(S.b)],4)}
 // soldiers and lesser demons draw from these
 const FO_=[{E:A_,h:.0215,a:4,i:[.44,.68],p:'round',ps:.46},{E:[[-1.22,-.42],[-.30,.46],[.50,.74],[1.05,.46],[.96,-.10],[.45,-.56],[-.30,-.66]],h:.0215,a:5,i:[.40,.62],p:'slit',ps:.7},{E:EY.h_wujing.E,h:.0240,a:4,i:[.32,.42],p:'round',ps:.5},{E:EY.h_tang.E,h:.0225,a:2,i:[.42,.62],p:'ring',ps:.46,lid:.4},{E:EY.h_lubu.E,h:.0215,a:5,i:[.42,.70],p:'bar',ps:.6}],BD=curve([[-1.35,.30],[-1.10,1.0],[.45,1.48],[1.45,1.48],[1.05,1.02],[-.10,.88]],[0,3],4);FO_[0].E=curve(A_,[0,4]);
 FACE.eye=function(s,o){if(o.es=='h_lian'||o.es=='h_god')return this.eye0(s,o);let S=EY[o.es];if(!S){const c=(o.iris||'')+(o.brow||'');let n=0;for(let i=0;i<c.length;i++)n=(n*31+c.charCodeAt(i))>>>0;S=o.fem?EY.h_dc:FO_[n%FO_.length]}
  const x=this.x,fem=S.f,w=.0282,h=S.h,ink=o.ink||'#1a0810',z=(o.sz||1.2)*.80,cx=S.cx||o.cx||.0480,C=new THREE.Color(o.iris),H={};C.getHSL(H);const mk=(l,q=1)=>'#'+new THREE.Color().setHSL(H.h,Math.min(1,H.s*q),l).getHexString(),P=(L,a=w,b=h)=>L.map(q=>[q[0]*a,q[1]*b]);
  x.save();x.translate(s*cx,-.0150+(o.ey||0));x.scale(s,1);x.rotate(S.a*PI/180);x.scale(z,z*(o.sq||1));if(!o.ne){
  this.fill(P(S.E,w*1.13,h*1.18),S.rim||(fem?'#a85a58':ink),1,fem?.75:1);
  x.save();this.path(P(S.E));x.clip();this.fill(P([[-2,-2],[2,-2],[2,2],[-2,2]]),fem?'#fff8f4':o.white||S.sc||'#fdf6ee');
  // the lid's shade on the white
  this.fill(P([[-1.6,.34],[1.6,.50],[1.6,2],[-1.6,2]]),S.hot?'#000000':'#6a3a58',1,.26);
  const ix=.12+(o.look||0)*4,iy=S.lid?-.06:.0,rx=S.i[0],ry=S.i[1],pg=(kx,ky,n=22)=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU;return[ix+Math.cos(a)*rx*kx*1.06,iy+Math.sin(a)*ry*ky*1.06]});
  const L=Math.max(.36,Math.min(.62,H.l)),g=x.createLinearGradient(0,h*(iy+ry),0,h*(iy-ry));g.addColorStop(0,S.hot?mk(.46,1.4):mk(L*.42));g.addColorStop(.5,mk(S.hot?.58:L,1.25));g.addColorStop(1,mk(Math.min(.86,L+.28),1.3));
  this.fill(P(pg(1.12,1.10)),S.hot?mk(.30,1.4):ink);this.fill(P(pg(1,1)),g);if(S.rg)this.line(P([...pg(.74,.74),pg(.74,.74)[0]]),.0016,mk(Math.min(.92,L+.34),1.3),1,.9);
  const k=S.ps,pu=S.p=='slit'?curve([[ix,iy+ry*.98],[ix+rx*.24,iy],[ix,iy-ry*.98],[ix-rx*.24,iy]],[0,2]):S.p=='bar'?[[ix-rx*.82,iy+ry*.10],[ix-rx*.5,iy+ry*.30],[ix+rx*.5,iy+ry*.30],[ix+rx*.82,iy+ry*.10],[ix+rx*.5,iy-ry*.20],[ix-rx*.5,iy-ry*.20]]:S.p=='dia'?[[ix,iy+ry*.80],[ix+rx*.44,iy],[ix,iy-ry*.80],[ix-rx*.44,iy]]:pg(k,k,22);
  this.fill(P(pu),'#0c0408');if(S.p=='ring')this.fill(P(pg(k*.42,k*.42,16)),mk(.80,1.2));if(S.p=='cross'){for(const[a,b]of[[.16,.92],[.92,.16]])this.fill(P([[ix-rx*a,iy-ry*b],[ix+rx*a,iy-ry*b],[ix+rx*a,iy+ry*b],[ix-rx*a,iy+ry*b]]),'#0c0408')}
  // the light always comes from the same side
  const q=-s;if(S.hl=='star')for(const[a,b,r]of[[.34*q,.44,.30],[-.30*q,-.40,.16]])this.fill(P([[ix+a,iy+b+r],[ix+a+r*.28,iy+b+r*.28],[ix+a+r,iy+b],[ix+a+r*.28,iy+b-r*.28],[ix+a,iy+b-r],[ix+a-r*.28,iy+b-r*.28],[ix+a-r,iy+b],[ix+a-r*.28,iy+b+r*.28]]),'#ffffff');
  else if(S.hl=='moon'){this.fill(P([[ix+.40*q,iy+.72],[ix+.58*q,iy+.30],[ix+.36*q,iy-.02],[ix+.40*q,iy+.32],[ix+.20*q,iy+.58]]),'#ffffff');this.fill(P([[ix-.34*q,iy-.34],[ix-.22*q,iy-.46],[ix-.34*q,iy-.60],[ix-.46*q,iy-.46]]),'#ffffff',1,.9)}
  else{const r=Math.min(.24,rx*.42);this.fill(P(curve([[ix+rx*.42*q-r,iy+ry*.38],[ix+rx*.42*q,iy+ry*.38+r*1.15],[ix+rx*.42*q+r,iy+ry*.38],[ix+rx*.42*q,iy+ry*.38-r*1.15]])),'#ffffff');if(fem)this.fill(P([[ix-rx*.4*q-.09,iy-ry*.42],[ix-rx*.4*q,iy-ry*.30],[ix-rx*.4*q+.09,iy-ry*.42],[ix-rx*.4*q,iy-ry*.56]]),'#ffffff',1,.85)}
  if(S.lid){const y=1.05-S.lid;this.fill(P([[-1.8,y-.16],[1.8,y+.02],[1.8,2],[-1.8,2]]),new THREE.Color(o.skn||'#d8a088').multiplyScalar(.80).getStyle());this.fill(P([[-1.8,y-.30],[1.8,y-.12],[1.8,y+.04],[-1.8,y-.14]]),ink)}
  x.restore();
  // upper lid, cut in one piece from the shape itself
  const n=S.E.length,ti=S.E.reduce((m,q,i)=>q[0]>S.E[m][0]?i:m,0),up=S.E.slice(0,ti+1),tk=fem?.34:.24,out=up.map((q,i)=>{const r=i/(up.length-1),w_=r**5;return[q[0]*1.10+.16*w_,q[1]+tk*(.35+.65*Math.min(1,r*4))+(fem?.20:.02)*w_]});this.fill(P([...up.map(q=>[q[0]*1.0,q[1]-.02]),...out.reverse()]),fem?o.lash||ink:ink);
  if(fem)this.fill(P([[.98,.12],[1.46,.34],[1.06,.40]]),o.lash||ink);if(S.cn)this.fill(P([[.86,-.16],[1.45,-.04],[1.0,.18]]),ink,1,.85);
  }x.restore();
  x.save();x.translate(s*cx,-.0150+(o.ey||0));x.scale(s,1);x.scale(z,z);x.translate(0,o.bd||0);x.rotate(S.a*.75*PI/180+(o.bt||0));const b=o.brow||'#241a18';if(fem)this.fill(P([[-.80,1.42],[-.10,1.80],[1.05,1.70],[.10,1.58]],w,.0262),b);else this.fill(P(S.b||BD,w,Math.max(.0215,h*.92)),b);x.restore()};
 // the same face in other moods: b blink, a shout, h hurt, w glad, t talking
 {const e_=FACE.eye;FACE.eye=function(s,o){const k=o.ex;if(!k||k=='t')return e_.call(this,s,o);const lash=o.lash||o.ink||'#1a0810';
   if(k=='a')return e_.call(this,s,{...o,sq:.80,bd:-.0050,bt:.10});
   e_.call(this,s,{...o,ne:1,bd:k=='h'?.0010:k=='w'?.0050:-.0020,bt:k=='h'?-.34:k=='w'?-.10:0});
   const x=this.x,S=EY[o.es]||{},z=(o.sz||1.2)*(S.f||o.fem?1:.94),w=.0245,h=.0150;x.save();x.translate(s*(S.cx||o.cx||.0480),-.0170+(o.ey||0));x.scale(s*z,z);const P=L=>L.map(q=>[q[0]*w,q[1]*h]);
   if(k=='b'){x.rotate(.10);this.fill(P([[-1.05,.10],[-.3,-.22],[.45,-.20],[1.35,.42],[.55,-.58],[-.35,-.60]]),lash)}
   else if(k=='w'){x.rotate(.06);this.fill(P([[-1.05,-.45],[-.45,.42],[.30,.55],[1.25,-.40],[.35,.05],[-.35,-.02]]),lash)}
   else{this.fill(P([[1.15,.95],[-.95,.10],[1.05,-.85],[1.20,-.45],[-.05,.06],[1.25,.55]]),lash)}
   x.restore()};
 const pl=(L,k)=>L.map(q=>[q[0]*k,-.0705+(q[1]+.0705)*k]);
 Object.assign(FACE.M,{x_a:(f,l,o)=>{const k=o.fem?.70:1.06;f.fill(pl([[-.0290,-.0540],[-.004,-.0580],[.0310,-.0500],[.0270,-.0850],[.0050,-.0980],[-.0190,-.0900]],k),l);f.fill(pl([[-.0258,-.0566],[-.004,-.0602],[.0280,-.0536],[.0245,-.0835],[.0045,-.0950],[-.0170,-.0878]],k),'#6a1018');f.fill(pl([[-.0258,-.0566],[-.004,-.0602],[.0280,-.0536],[.0262,-.0630],[-.003,-.0684],[-.0232,-.0650]],k),'#fffaf2');f.fill(pl([[-.0120,-.0860],[.004,-.0790],[.0190,-.0850],[.0045,-.0945]],k),'#e8605a')},
  x_h:(f,l,o)=>{const k=o.fem?.72:1;f.fill(pl([[-.0270,-.0640],[.0,-.0590],[.0270,-.0640],[.0230,-.0860],[.0,-.0810],[-.0230,-.0860]],k),l);f.fill(pl([[-.0236,-.0664],[.0,-.0616],[.0236,-.0664],[.0206,-.0826],[.0,-.0780],[-.0206,-.0826]],k),'#fffaf2');for(const v of[-.0118,0,.0118])f.fill(pl([[v-.0008,-.0620],[v+.0008,-.0620],[v+.0008,-.0820],[v-.0008,-.0820]],k),l);f.fill(pl([[-.0220,-.0728],[0,-.0684],[.0220,-.0728],[.0220,-.0744],[0,-.0700],[-.0220,-.0744]],k),l)},
  x_w:(f,l,o)=>{const k=o.fem?.70:1.04;f.fill(pl([[-.0310,-.0560],[-.004,-.0640],[.0340,-.0530],[.0220,-.0830],[.0010,-.0890],[-.0200,-.0820]],k),l);f.fill(pl([[-.0268,-.0592],[-.004,-.0664],[.0300,-.0564],[.0200,-.0806],[.0010,-.0860],[-.0180,-.0796]],k),'#fffaf2');f.fill(pl([[-.0160,-.0790],[.001,-.0760],[.0190,-.0800],[.0010,-.0860]],k),'#e8605a')},
  x_t:(f,l,o)=>{const k=o.fem?.74:1;f.fill(pl([[-.0165,-.0640],[.001,-.0610],[.0180,-.0640],[.0120,-.0800],[.0,-.0835],[-.0110,-.0800]],k),l);f.fill(pl([[-.0132,-.0662],[.001,-.0636],[.0148,-.0662],[.0100,-.0784],[.0,-.0812],[-.0090,-.0784]],k),'#8a1c24');f.fill(pl([[-.0132,-.0662],[.001,-.0636],[.0148,-.0662],[.0128,-.0698],[-.0112,-.0698]],k),'#fffaf2')}})}
 const d0=FACE.draw;FACE.draw=function(o){const B=this.BR,q={};for(const k in B){q[k]=B[k];B[k]=[[0,.2],[0,.2],[0,.2]]}try{d0.call(this,{...o,nonose:1,mouth:o.ex&&o.ex!='b'&&o.mouth!='none'?'x_'+o.ex:o.mouth})}finally{Object.assign(B,q)}}}

// ---------- faces that move: the other moods are drawn one at a time in the quiet moments, then only swapped
FACE.lean=matchMedia('(pointer:coarse)').matches;
const MOOD={q:[],on:0,
  one(j){const i=MOOD.q.indexOf(j);if(i<0)return;MOOD.q.splice(i,1);if(!j.r.dead_){const t=FACE.tex({...j.r.fcx,ex:j.k});try{re.initTexture(t)}catch(e){}j.r.md[j.k]=t}},
  next(){const j=MOOD.q[0];if(!j){MOOD.on=0;return}MOOD.one(j);setTimeout(MOOD.next,40)},
  init(r,fc){r.fcx=fc;r.md={n:r.mat.map};r.bl=1+Math.random()*3;for(const k of['b','a','h','t','w'])this.q.push({r,k});if(!this.on){this.on=1;setTimeout(MOOD.next,120)}},
  tick(r,dt){if(!r.md)return;let k=r.ex||'n';if(k=='t'&&(performance.now()/115|0)%3==0)k='n';if(k=='n'||k=='t'){r.bl-=dt||0;if(r.bl<0){k='b';if(r.bl<-.13)r.bl=Math.random()<.2?.14:1.8+Math.random()*3}}const t=r.md[k]||r.md.n;if(r.mat.map!==t)r.mat.map=t}};
