// Pooled particles, shock rings, weapon trails, floating numbers.
class Fx{
  constructor(scene){this.s=scene;this.o=new THREE.Object3D();
    const pool=(geo,mat,n)=>{const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.setColorAt(0,lin('#fff'));for(let i=0;i<n;i++){this.o.scale.setScalar(0);this.o.updateMatrix();m.setMatrixAt(i,this.o.matrix)}scene.add(m);return{m,n,i:0,a:[]}};
    this.spark=pool(new THREE.OctahedronGeometry(.5),new THREE.MeshBasicMaterial({blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}),170);
    this.fire=pool(new THREE.IcosahedronGeometry(.5,0),new THREE.MeshBasicMaterial({}),190);
    this.puff=pool(flat(new THREE.IcosahedronGeometry(.5,0)),new THREE.MeshLambertMaterial({}),70);
    this.rock=pool(flat(new THREE.IcosahedronGeometry(.5,0)),new THREE.MeshLambertMaterial({}),60);
    this.rings=[];for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.RingGeometry(.82,1,20),new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.visible=false;scene.add(m);this.rings.push({m,t:9,d:1})}
    this.glows=[];for(let i=0;i<8;i++){const m=glowSp('#ffffff',1,0);m.visible=false;scene.add(m);this.glows.push({m,t:9,d:1})}
    this.stars=[];for(let i=0;i<6;i++){const p=[];for(let j=0;j<16;j++){const a=j/16*TAU,b=(j+1)/16*TAU,r=j%2?.32:1,q=j%2?1:.32;p.push(0,0,0,Math.cos(a)*r,Math.sin(a)*r,0,Math.cos(b)*q,Math.sin(b)*q,0)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));m.visible=false;m.renderOrder=6;scene.add(m);this.stars.push({m,t:9,d:1})}
    this.light=new THREE.PointLight(0xffffff,0,9,2);scene.add(this.light);this.petals=[]}
  em(p,o){const i=p.i;p.i=(i+1)%p.n;p.a[i]={x:o.x,y:o.y,z:o.z||0,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,g:o.g||0,dr:o.dr||0,t:0,d:o.d,s:o.s,l:o.l||1,r:R(TAU),w:R(-6,6),b:o.b,e:o.e,c:o.c,al:o.al};p.m.setColorAt(i,o.c);p.m.instanceColor.needsUpdate=true}
  run(p,dt){const o=this.o;for(let i=0;i<p.n;i++){const a=p.a[i];if(!a)continue;a.t+=dt;if(a.t>=a.d){p.a[i]=null;o.scale.setScalar(0);o.updateMatrix();p.m.setMatrixAt(i,o.matrix);continue}const k=Math.exp(-a.dr*dt);a.vx*=k;a.vy*=k;a.vz*=k;a.vy-=a.g*dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;if(a.b&&a.y<a.s*.4&&a.vy<0){a.y=a.s*.4;a.vy*=-.35;a.vx*=.6;a.vz*=.6}
      const u=a.t/a.d,s=a.s*(a.e?Math.sin(Math.min(1,u*3+.25)*PI/2)*(1-u*u):1-u*u);o.position.set(a.x,a.y,a.z);if(a.al){o.rotation.set(0,0,Math.atan2(a.vy,a.vx));const v=Math.hypot(a.vx,a.vy);o.scale.set(s*(1+v*.35),s*.42,s*.42)}else{o.rotation.set(a.r+a.w*a.t,a.r,a.w*a.t);o.scale.setScalar(s)}o.updateMatrix();p.m.setMatrixAt(i,o.matrix)}p.m.instanceMatrix.needsUpdate=true}
  ring(x,y,z,r,c,d=.35,flatten=false,o=.6){const q=this.rings.find(a=>a.t>=a.d)||this.rings[0];Object.assign(q,{t:0,d,r,o});q.m.position.set(x,y,z);q.m.rotation.set(flatten?-PI/2:0,0,R(3));q.m.material.color.copy(lin(c));q.m.visible=true}
  glow(x,y,z,s,c,d=.25,o=1){const q=this.glows.find(a=>a.t>=a.d)||this.glows[0];Object.assign(q,{t:0,d,s,o});q.m.position.set(x,y,z);q.m.material.color.copy(lin(c));q.m.visible=true}
  star(x,y,s,c,d=.16){const q=this.stars.find(a=>a.t>=a.d)||this.stars[0];Object.assign(q,{t:0,d,s});q.m.position.set(x,y,.5);q.m.rotation.z=R(3);q.m.material.color.copy(lin(c));q.m.visible=true}
  sparks(x,y,n,c1,c2,v=8,dir=0,up=0){for(let i=0;i<n;i++){const a=R(TAU),k=v*R(.3,1);this.em(this.spark,{x,y,z:R(-.1,.3),vx:Math.cos(a)*k+dir*v*.6,vy:Math.sin(a)*k+up,vz:R(-2,2),g:9,dr:3,d:R(.18,.45),s:R(.05,.13),c:lin(i%3?c1:c2),al:1})}}
  flame(x,y,z,n,s=.3,o={}){const C=o.c||Fx.FC;for(let i=0;i<n;i++)this.em(this.fire,{x:x+R(-1,1)*(o.w||.12),y:y+R(-.5,.5)*(o.h||.12),z:z+R(-.12,.12),vx:(o.vx||0)+R(-.8,.8),vy:(o.vy??1.6)*R(.5,1.3),vz:R(-.4,.4),dr:2,d:R(.18,.42)*(o.d||1),s:s*R(.5,1.15),c:C[Math.floor(R(C.length))],e:1})}
  smoke(x,y,n,s=.5,c='#e9dcc8',v=2){for(let i=0;i<n;i++){const a=R(TAU);this.em(this.puff,{x:x+Math.cos(a)*.15,y:y+R(.3),z:R(-.4,.4),vx:Math.cos(a)*v*R(.4,1.2),vy:R(.2,1)*v*.6,vz:Math.sin(a)*v*.5,dr:3.5,d:R(.35,.75),s:s*R(.5,1.1),c:lin(c),e:1})}}
  debris(x,y,n,c,v=6,s=.22){for(let i=0;i<n;i++)this.em(this.rock,{x:x+R(-.5,.5),y:y+.1,z:R(-.6,.6),vx:R(-1,1)*v*.7,vy:R(.5,1.25)*v,vz:R(-1,1)*v*.4,g:20,d:R(.7,1.2),s:s*R(.4,1.2),c:lin(c),b:1})}
  hit(x,y,pw,c1,c2,dir){pw=Math.min(pw,2.4);this.star(x,y,.32+pw*.17,'#ffffff',.08+pw*.015);this.star(x,y,.6+pw*.3,c1,.12+pw*.025);this.glow(x,y,.4,1.5+pw*.8,c1,.18+pw*.04,.6);this.sparks(x,y,8+pw*9,c1,c2,6+pw*3.5,dir);if(pw>1)this.ring(x,y,.2,1+pw*.8,c2,.28);this.lt(x,y,c1,2+pw*2)}
  lt(x,y,c,i){this.light.position.set(x,y,1.2);this.light.color.copy(lin(c));this.light.intensity=i}
  lotus(x,r=1.4){for(let j=0;j<2;j++)for(let i=0;i<9;i++){const a=i/9*TAU+j*.35,L=r*(j?.75:1.1);const m=new THREE.Mesh(Fx.pg||(Fx.pg=flat(new THREE.ConeGeometry(.24,1,4).translate(0,.5,0))),new THREE.MeshBasicMaterial({color:lin(j?'#ffd06a':'#ff4a2a'),transparent:true}));m.position.set(x,.02,0);m.rotation.set(0,-a,0);m.rotation.set(0,-a,-(j?.45:1.0),'YXZ');m.scale.set(.05,.05,.05);this.s.add(m);this.petals.push({m,t:-j*.03,L})}}
  update(dt){this.run(this.spark,dt);this.run(this.fire,dt);this.run(this.puff,dt);this.run(this.rock,dt);
    for(const q of this.rings)if(q.t<q.d){q.t+=dt;const u=clamp(q.t/q.d);q.m.scale.setScalar(q.r*(.2+.8*ez.o(u)));q.m.material.opacity=(1-u)*q.o;q.m.visible=u<1}
    for(const q of this.glows)if(q.t<q.d){q.t+=dt;const u=clamp(q.t/q.d);q.m.scale.setScalar(q.s*(.7+.5*u));q.m.material.opacity=(1-u)*q.o;q.m.visible=u<1}
    for(const q of this.stars)if(q.t<q.d){q.t+=dt;const u=clamp(q.t/q.d);q.m.scale.setScalar(q.s*(.55+.6*ez.o(u))*(1-u*u*.7));q.m.material.opacity=1-u*u;q.m.visible=u<1}
    this.petals=this.petals.filter(p=>{p.t+=dt;const u=clamp(p.t/.62),k=ez.o(clamp(u*2.4))*(1-inv(u,.6,1));p.m.scale.set(k*p.L*1.1+.01,k*p.L+.01,(k*p.L+.01)*.5);p.m.material.opacity=1-inv(u,.55,1);if(u>=1){this.s.remove(p.m);p.m.material.dispose();return false}return true});
    this.light.intensity*=Math.exp(-dt*11)}
}
const inv=(t,a,b)=>clamp((t-a)/(b-a));
Fx.FC=['#ff3a10','#ff7a18','#ffb02e','#ffe27a'].map(lin);Fx.GC=['#c97a10','#ffb51e','#ffe06a','#fff6c8'].map(lin);
class Trail{
  constructor(scene,c1,c2){this.N=16;this.S=5;const n=(this.N-1)*this.S+1;this.n=n;const g=this.g=new THREE.BufferGeometry();this.p=new Float32Array(n*6);this.c=new Float32Array(n*6);g.setAttribute('position',new THREE.BufferAttribute(this.p,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(this.c,3).setUsage(THREE.DynamicDrawUsage));const ix=[];for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(ix);this.m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));this.m.frustumCulled=false;scene.add(this.m);this.a=[];this.c1=lin(c1);this.c2=lin(c2);this.on=0}
  push(a,b,dt,on){this.on=on;for(const q of this.a)q.l-=dt*5.2;if(on)this.a.unshift({a:a.clone(),b:b.clone(),l:1});while(this.a.length>this.N||(this.a.length&&this.a[this.a.length-1].l<=0))this.a.pop();
    const A=this.a,L=A.length;this.m.visible=L>2;if(L<3)return;const cr=(k,i,u)=>{const p=[A[Math.max(0,i-1)][k],A[i][k],A[Math.min(L-1,i+1)][k],A[Math.min(L-1,i+2)][k]];const u2=u*u,u3=u2*u;const f=c=>.5*((2*p[1][c])+(-p[0][c]+p[2][c])*u+(2*p[0][c]-5*p[1][c]+4*p[2][c]-p[3][c])*u2+(-p[0][c]+3*p[1][c]-3*p[2][c]+p[3][c])*u3);return[f('x'),f('y'),f('z')]};
    let j=0;const tot=(L-1)*this.S;for(let i=0;i<this.n;i++){const w=Math.min(tot-1e-3,i),s=Math.floor(w/this.S),u=w/this.S-s,P=cr('a',s,u),Q=cr('b',s,u),o=i*6,l=i>tot?0:Math.max(0,lerp(A[s].l,A[s+1].l,u))*(1-i/tot);this.p.set(P,o);this.p.set(Q,o+3);const k=l*1.25;this.c[o]=this.c1.r*k;this.c[o+1]=this.c1.g*k;this.c[o+2]=this.c1.b*k;this.c[o+3]=this.c2.r*k*.35;this.c[o+4]=this.c2.g*k*.35;this.c[o+5]=this.c2.b*k*.35}
    this.g.attributes.position.needsUpdate=true;this.g.attributes.color.needsUpdate=true}
  kill(){this.m.parent.remove(this.m);this.g.dispose()}
}
