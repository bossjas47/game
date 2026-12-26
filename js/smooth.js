// Smooth mode: sixty pictures a second comes first. On for phones, and a switch in the settings.
// The scenery is painted once instead of being lit sixty times a second, what sits behind the camera is not sent at all,
// and everything that can wait until the fight is over waits.
const FL={get on(){return (cfg.sm??(LEAN?1:0))===1},busy(){return this.on&&(G.state=='play'||G.state=='intro')&&!CITY.on},hz(){return PACE.hz>=112?60:PACE.hz},
  // where the camera can stand in a fight. Outside of this box the untouched map is shown
  box:[-15,15,.1,10,1.1,19],
  V:`#include <common>
#include <fog_pars_vertex>
attribute vec4 bc;uniform vec3 uk;varying vec3 vC;
void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;vC=bc.rgb*uk;
#include <fog_vertex>
}`,F:`varying vec3 vC;
#include <common>
#include <fog_pars_fragment>
void main(){gl_FragColor=vec4(vC,1.);
#include <fog_fragment>
}`,uk:{value:new THREE.Vector3(1,1,1)},ms:{},
  mat(side,fog){const k=side+'/'+fog;return this.ms[k]||(this.ms[k]=(()=>{const m=new THREE.ShaderMaterial({vertexShader:this.V,fragmentShader:this.F,side,fog,uniforms:fog?THREE.UniformsUtils.clone(THREE.UniformsLib.fog):{}});m.uniforms.uk=this.uk;return m})())},
  // the same sum the scenery shader does, for one facet
  lamp(){const c=(q,i)=>[q.r*i,q.g*i,q.b*i],d=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};return{s:c(HL.color,HL.intensity),g:c(HL.groundColor,HL.intensity),D:[[c(KL.color,KL.intensity),d(map.key[2])],[c(RL.color,RL.intensity),d(map.rim[2])]]}},
  lit(A,r,g,b,nx,ny,nz,o){const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};r=Math.max(r,.0015);g=Math.max(g,.0015);b=Math.max(b,.0015);const h=.5*ny+.5;let L0=A.g[0]+(A.s[0]-A.g[0])*h,L1=A.g[1]+(A.s[1]-A.g[1])*h,L2=A.g[2]+(A.s[2]-A.g[2])*h;for(const[c,d]of A.D){const k=ss(-.36,.92,nx*d[0]+ny*d[1]+nz*d[2]);L0+=c[0]*k;L1+=c[1]*k;L2+=c[2]*k}
    const K=A.D[0][0],top=Math.max(A.s[0]*.9+K[0],A.s[1]*.9+K[1],A.s[2]*.9+K[2],.2),m=Math.max(L0,L1,L2),q=Math.min(1.15,m/top),im=.34/Math.max(m,.001),pk=1/Math.max(r,g,b),lt=ss(.20,.98,q),fv=(1+.055*Math.sin(nx*9.3+ny*14.1+nz*7.7))*Math.min(top,1),w=Math.max(0,.12-ny*.7)*.30;
    const f=(c,L,a,z,e)=>{const rich=c*(.5+.5*c*pk);let v=(rich*a+(c*z-rich*a)*lt)*(.66+L*im)*fv+c*e*w;v=v<0?0:v>1?1:v;return v<=.0031308?v*12.92:Math.pow(v,.41666)*1.055-.055};o[0]=f(r,L0,.40,1.08,.95);o[1]=f(g,L1,.28,1.02,.46);o[2]=f(b,L2,.33,.96,.22);return o},
  // one mesh, painted, cut into wedges seen from the camera, nearest stones first
  *paint(m,A,cull){const g=m.geometry,P=g.attributes.position.array,Nn=g.attributes.normal.array,Ca=g.attributes.color,C=Ca&&Ca.array,cs=Ca?Ca.itemSize:0,n=P.length/3|0,M=m.material,mc=M.color,em=M.emissive||{r:0,g:0,b:0},ei=M.emissiveIntensity??1,ds=M.side==THREE.DoubleSide,B=this.box,o=[0,0,0];m.updateMatrixWorld(true);const E=m.matrixWorld.elements,nm=new THREE.Matrix3().getNormalMatrix(m.matrixWorld).elements,T=[],W=7,enc=v=>v<=.0031308?v*12.92:Math.pow(v,.41666)*1.055-.055,big=n>9000;
    const col=new Uint8Array(n/3*3|0),bk=[];let q=0;
    for(let i=0;i+2<n;i+=3){if(++q%1200==0)yield 0;const a=i*3,wx=(x,y,z)=>E[0]*x+E[4]*y+E[8]*z+E[12],wy=(x,y,z)=>E[1]*x+E[5]*y+E[9]*z+E[13],wz=(x,y,z)=>E[2]*x+E[6]*y+E[10]*z+E[14];const x0=wx(P[a],P[a+1],P[a+2]),y0=wy(P[a],P[a+1],P[a+2]),z0=wz(P[a],P[a+1],P[a+2]),x1=wx(P[a+3],P[a+4],P[a+5]),y1=wy(P[a+3],P[a+4],P[a+5]),z1=wz(P[a+3],P[a+4],P[a+5]),x2=wx(P[a+6],P[a+7],P[a+8]),y2=wy(P[a+6],P[a+7],P[a+8]),z2=wz(P[a+6],P[a+7],P[a+8]);
      let fx=(y1-y0)*(z2-z0)-(z1-z0)*(y2-y0),fy=(z1-z0)*(x2-x0)-(x1-x0)*(z2-z0),fz=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);const fl=Math.hypot(fx,fy,fz);if(fl<1e-9)continue;const d=fx*x0+fy*y0+fz*z0;
      // turned away from every place the camera can be
      if(cull){if(!ds&&fx*(fx>0?B[1]:B[0])+fy*(fy>0?B[3]:B[2])+fz*(fz>0?B[5]:B[4])<=d)continue;if(z0>B[5]-1&&z1>B[5]-1&&z2>B[5]-1)continue}
      let nx=Nn[a],ny=Nn[a+1],nz=Nn[a+2];const NX=nm[0]*nx+nm[3]*ny+nm[6]*nz,NY=nm[1]*nx+nm[4]*ny+nm[7]*nz,NZ=nm[2]*nx+nm[5]*ny+nm[8]*nz,l=Math.hypot(NX,NY,NZ)||1;let s=1/l;if(ds&&NX*x0+NY*(y0-2)+NZ*(z0-9)>0)s=-s;
      const cx=(x0+x1+x2)/3,cz=(z0+z1+z2)/3,ds2=11-cz;let w=big?Math.floor((Math.atan2(cx,Math.max(.5,ds2))/1.45+.5)*W):0;w=w<0?0:w>=W?W-1:w;T.push(i,w*1e4+Math.min(9999,Math.max(0,ds2*40)));
      const D=mc,r=(C?C[i*cs]:1)*D.r,gg=(C?C[i*cs+1]:1)*D.g,b=(C?C[i*cs+2]:1)*D.b;this.lit(A,r,gg,b,NX*s,NY*s,NZ*s,o);if(em.r+em.g+em.b>0&&ei>0){const lin_=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);o[0]=enc(Math.min(1,lin_(o[0])+em.r*ei));o[1]=enc(Math.min(1,lin_(o[1])+em.g*ei));o[2]=enc(Math.min(1,lin_(o[2])+em.b*ei))}
      col[i]=o[0]*255+.5;col[i+1]=o[1]*255+.5;col[i+2]=o[2]*255+.5}
    yield 0;const k=T.length/2,ix=Array.from({length:k},(_,i)=>i).sort((a,b)=>T[a*2+1]-T[b*2+1]);yield 0;const G_=new THREE.Group();let s=0;while(s<k){const w=Math.floor(T[ix[s]*2+1]/1e4);let e=s;while(e<k&&Math.floor(T[ix[e]*2+1]/1e4)==w)e++;const N=(e-s)*3,p=new Float32Array(N*3),c=new Uint8Array(N*4);for(let j=s;j<e;j++){const i=T[ix[j]*2],u=(j-s)*9,v=(j-s)*12;for(let t=0;t<9;t++)p[u+t]=P[i*3+t];for(let t=0;t<3;t++){c[v+t*4]=col[i];c[v+t*4+1]=col[i+1];c[v+t*4+2]=col[i+2];c[v+t*4+3]=255}}
      const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.BufferAttribute(p,3));g2.setAttribute('bc',new THREE.BufferAttribute(c,4,true));g2.computeBoundingSphere();const x=new THREE.Mesh(g2,this.mat(M.side,M.fog!==false));x.userData.bk=1;x.matrixAutoUpdate=false;x.castShadow=x.receiveShadow=false;x.renderOrder=m.renderOrder;G_.add(x);s=e}G_.userData.bk=1;return G_},
  // ---- the map in play
  *job(M){const L=[],A=this.lamp(),seen=new Map();M.g.traverse(o=>{if(o.isMesh)seen.set(o.geometry,(seen.get(o.geometry)||0)+1)});M.g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.userData.bk||o.userData.ink)return;const g=o.geometry,m=o.material;if(!m||Array.isArray(m)||!m.isMeshToonMaterial||m.transparent||m.map||!(m.defines&&m.defines.VL!==undefined)||g.index||!g.attributes.normal||seen.get(g)>1||g.attributes.position.count<240||o.geometry.attributes.position.version>o.userData.v0)return;L.push(o)});
    const R_=[];for(const o of L){const big=o.geometry.attributes.position.count>9000&&!o.position.lengthSq();R_.push([o,yield*this.paint(o,A,big)])}for(const[o,b]of R_){o.add(b);b.visible=false}M.pnt=R_;M.pla=this.sum();this.st=-1},
  sum(){return[0,1,2].map(i=>{const k='rgb'[i];return Math.max(.02,(HL.color[k]*.6+HL.groundColor[k]*.25)*HL.intensity+KL.color[k]*KL.intensity*.7)})},
  // which of the two pictures is up, and whatever only decorates
  show(v){const M=map;if(this.st===v&&this.sm===M)return;this.st=v;this.sm=M;for(const[o,b]of M.pnt||[]){b.visible=!!v;o.layers.mask=v?0:1}},
  deco(){const M=map,L=GFX.lo|0,k=(this.on?1:0)+(L>1?2:0);if(M.dko===k)return;M.dko=k;M.g.children.forEach(c=>{if(c.isPoints||c.isLine)c.layers.mask=this.on?0:1});M.g.traverse(o=>{if(o.isSprite)o.layers.mask=this.on&&L>1?0:1})},
  tick(){const M=map;if(!M||!M.g)return;this.deco();if(!this.on||!TOON.lp){if(M.pnt)this.show(0);return}
    if(!M.pnt){if(this.jm!==M){if(!M.pv0){M.pv0=1;M.g.traverse(o=>{if(o.isMesh)o.userData.v0=o.geometry.attributes.position.version});this.wt=0}if(++this.wt<3||RU.on)return;this.jm=M;this.j=this.job(M)}const t0=performance.now(),mx=WARM.on?30:G.state=='play'?3:8;while(this.j&&performance.now()-t0<mx)if(this.j.next().done)this.j=null;if(!M.pnt)return}
    const B=this.box,p=cam.position,v=p.x>B[0]&&p.x<B[1]&&p.y>B[2]&&p.y<B[3]&&p.z>B[4]&&p.z<B[5]&&!CUT.on&&!MV.on;this.show(v?1:0);if(v){const s=this.sum(),a=M.pla,u=this.uk.value;u.set(clamp(s[0]/a[0],.1,1.6),clamp(s[1]/a[1],.1,1.6),clamp(s[2]/a[2],.1,1.6))}},
  page(){const a=$('#app');if(this.pg!==this.on){this.pg=this.on;a.classList.toggle('smo',this.on)}}
};
{// ---- an even beat, never held down to thirty
 PACE.go=function(now,cap){const d=now-this.p;this.p=now;if(d>2&&d<60){const L=this.L;L.push(d);if(L.length>=70){L.sort((a,b)=>a-b);const h=1000/L[8];this.hz=[60,72,75,90,100,120,144,165].reduce((a,b)=>Math.abs(b-h)<Math.abs(a-h)?b:a);this.L=[]}}
  let n=1;const c=FL.on&&cfg.fps!==30&&cap?60:cap;if(c){n=Math.max(1,Math.round(this.hz/c));if(c==60&&this.hz<112)n=1}this.n=n;const v=1000/this.hz;if(n>1&&now-this.r<(n-.5)*v)return false;this.r=now;return true};
 // sixty is the target, whatever the screen could show
 const ms=PACE.ms;PACE.ms=function(){return FL.on&&cfg.fps!==30?Math.max(ms.call(this),1000/60):ms.call(this)};
 const pr0=AUTO.pr;AUTO.pr=function(){if(!FL.on)return pr0.call(this);const d=devicePixelRatio||1,v=Math.min(d,(GFX.q?GFX.q>1?1.55:1.4:1.1)*[1,.93,.86,.78,.70][this.L]);if(Math.abs(v-pr)>.01&&!REP.on){pr=v;size()}};
 const ap=GFX.apply;GFX.apply=function(q,f){ap.call(this,q,f);if(FL.on)AUTO.pr()};
 // the glow pass costs as much as the whole fight on a phone
 const rn=GFX.render;GFX.render=function(S,c,k){if(S===sc)FL.tick();if(FL.on&&this.q>1&&this.rt)this.drop();if(FL.on&&!CITY.on){re.render(S,c);return}rn.call(this,S,c,k)};
 // echoes behind a fast fighter
 const gh=GFX.ghost;GFX.ghost=function(f){if(!FL.on)gh.call(this,f)};
 // moving scenery at half the beat
 const sm=setMap;setMap=function(i){sm(i);if(map&&!map.up_){map.up_=map.up;let a=0,k=0;const M=map;M.up=function(t,dt){a+=dt;if(FL.on&&FL.busy()&&(++k&1))return;M.up_(t,a);a=0}}};
 // the replay remembers half as many pictures
 const gr=REP.grab;let gk=0;REP.grab=function(d){if(FL.on&&FL.busy()){this.gd=(this.gd||0)+d;if(++gk%3)return;d=this.gd;this.gd=0}gr.call(this,d)};
 // letters to the outside world wait for the end of the fight
 const hold=(o,k)=>{const f=o[k];if(!f)return;o[k]=function(...a){if(FL.busy()&&!NET.on)return Promise.resolve(0);return f.apply(this,a)}};hold(RANK,'post');hold(GUI,'post');hold(GH,'post');hold(FR,'scan');
 const wc=WORLD.call;WORLD.call=function(k,...a){if(k=='beat'&&FL.busy())return Promise.resolve(0);return wc.call(this,k,...a)};
 // new faces are painted while nobody is swinging
 const nx=MOOD.next;MOOD.next=function(){if(FL.on&&G.state=='play'&&!G.lock){setTimeout(MOOD.next,700);if(!G.cine&&AUTO.k>.95&&MOOD.q.length)MOOD.one(MOOD.q[0]);return}nx()};
 // fewer numbers in the air at once
 const nu=G.num;let nl=0;G.num=function(o,d,p,x,y){if(FL.on&&p<1.5){const n=performance.now();if(n-nl<90)return;nl=n}return nu.call(this,o,d,p,x,y)};
 const sh=GFX.sheet;GFX.sheet=function(){sh.call(this);const h=$('#sheet h3');if(h)h.insertAdjacentHTML('beforebegin',`<h3>โหมดลื่น 60 FPS</h3><div class="tb"><button data-gx="m,0" aria-pressed="${!FL.on}">ปิด</button><button data-gx="m,1" aria-pressed="${FL.on}">เปิด</button></div><p class="note">${FL.on?'ลดความละเอียดภาพ ปิดฝน แสงฟุ้ง ภาพเงา และงานเบื้องหลังระหว่างสู้':'ภาพเต็ม กินเครื่องกว่า'}</p><p class="note">เครื่องนี้: ${String(AUTO.gpu||'').replace(/ANGLE \(|\)$|, OpenGL.*/g,'').slice(0,48).replace(/[<>&]/g,'')||'ไม่ทราบชิป'} · จอ ${PACE.hz}Hz · ระดับ ${AUTO.L} · ภาพ ${pr.toFixed(2)}</p>`)};
 const st=GFX.set;GFX.set=function(k,v){if(k=='m'){cfg.sm=v;AUTO.up={};this.apply(this.q);AUTO.set(0);FL.page();if(map)map.dko=-1;save();this.sheet();return}st.call(this,k,v)};
 if(!AUTO.gpu)try{AUTO.guess()}catch(e){}
 FL.page();const sz=size;size=function(){sz();FL.pg=null;FL.page()};addEventListener('load',()=>{AUTO.pr();FL.page()})}
