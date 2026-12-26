// Everything heavy is finished before the picture moves: shaders and effects behind the first door,
// the fighters' own giants, faces and the place under the arena behind a short "VS" curtain.
const WARM={on:0,seen:new WeakSet(),J:[],
 key:o=>o.material&&!Array.isArray(o.material)?o.material:o,
 // meshes that never reached the graphics chip
 fresh(root){const L=[];root.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&o.material&&o.geometry&&!(this.seen.has(o.geometry)&&this.seen.has(this.key(o))))L.push(o)});return L},
 // draw just these into a tiny unseen picture, lit like the real thing, so shaders, shapes and pictures are all on the chip
 paint(L){if(!L.length)return;const rt=this.rt||(this.rt=new THREE.WebGLRenderTarget(32,32));rt.texture.encoding=THREE.sRGBEncoding;const c=this.c||(this.c=new THREE.PerspectiveCamera(50,1,.1,200));c.layers.set(5);c.position.set(0,2,9);c.lookAt(0,1,0);
  const B=[],vis=new Map(),li=[];sc.traverse(o=>{if(o.isLight){o.layers.enable(5);li.push(o)}});
  for(const o of L){B.push([o,o.frustumCulled]);o.frustumCulled=false;o.layers.enable(5);for(let p=o;p&&p!==sc;p=p.parent)if(!vis.has(p)){vis.set(p,p.visible);p.visible=true}this.seen.add(o.geometry);this.seen.add(this.key(o))}
  const au=re.shadowMap.autoUpdate,nu=re.shadowMap.needsUpdate,t=re.getRenderTarget();re.shadowMap.autoUpdate=false;re.shadowMap.needsUpdate=false;
  try{re.setRenderTarget(rt);re.render(sc,c)}catch(e){}finally{re.setRenderTarget(t);re.shadowMap.autoUpdate=au;re.shadowMap.needsUpdate=nu;for(const[o,f]of B){o.frustumCulled=f;o.layers.disable(5)}for(const[o,v]of vis)o.visible=v;for(const o of li)o.layers.disable(5)}},
 // effects nobody is using wait outside the scene, so they cost nothing per picture
 park(){for(const k in GXP)for(const e of GXP[k])if(!e.p&&e.o.parent===sc)sc.remove(e.o)},
 bring(ok){for(const k in GXP)if(ok(k))for(const e of GXP[k])if(!e.o.parent)sc.add(e.o)},
 // ---- first door: the effects everybody shares, a handful at a time
 async door(st){const K=Object.keys(GX).filter(k=>!/^[ux]_/.test(k)&&!k.includes('~')),N=8;for(let i=0;i<K.length;i+=N){const S=new Set(K.slice(i,i+N));GOD.pre(k=>S.has(k));this.bring(k=>S.has(k));for(const k of S)for(const e of GXP[k]||[])this.paint(this.fresh(e.o));this.park();await st(i/K.length)}
  UXA.arena();this.paint(this.fresh(sc));await st(1)},
 // ---- the curtain before a fight
 need(){return G.state=='intro'&&!CUT.on&&!MV.on&&!REP.on&&!CITY.on&&G.f&&G.f.length&&G.f.some(f=>f.rig&&!f.rig.wm_)&&$('#app').dataset.s=='fight'},
 begin(){const F=G.f;F.forEach(f=>f.rig&&(f.rig.wm_=1));this.on=1;this.t=0;this.net=NET.on;AUTO.hold=9;AUTO.W=[];
  const J=this.J=[],ids=[...new Set(F.filter(f=>UXD[f.id]&&!f.god&&!f.lb&&!f.foe_).map(f=>f.id))].slice(0,4);
  for(const id of ids){J.push(()=>UX.get(id));const ks=Object.keys(GX).filter(k=>k.startsWith(`u_${id}_`));for(let i=0;i<ks.length;i+=4){const S=ks.slice(i,i+4);J.push(()=>GOD.pre(k=>S.includes(k)))}}
  J.push(()=>UXA.arena());J.push(()=>BRK.make());
  for(const q of MOOD.q.filter(q=>F.some(f=>f.rig===q.r)))J.push(()=>MOOD.one(q));
  J.push(()=>{this.bring(k=>ids.some(id=>k.startsWith(`u_${id}_`))||GXP[k].some(e=>!this.seen.has(e.o)));const P=BRK.pre&&BRK.pre.m&&BRK.pre.m.g;if(P&&!P.parent){sc.add(P);this.P=P}const L=this.fresh(sc);for(let i=0;i<L.length;i+=14){const S=L.slice(i,i+14);J.push(()=>this.paint(S))}J.push(()=>{if(this.P){if(this.P.parent===sc&&map.g!==this.P)sc.remove(this.P);this.P=null}for(const k in GXP)for(const e of GXP[k])this.seen.add(e.o);this.park()})});
  this.n=0;const e=$('#wrm'),nm=s=>s.textContent.trim();e.className='on';$('#wrA').src=$('#ptL').src;$('#wrB').src=$('#ptR').src;$('#wrA+b').textContent=nm($('#nmL'));$('#wrB+b').textContent=nm($('#nmR'));this.bar(0)},
 bar(v){$('#wrm u').style.transform=`scaleX(${v.toFixed(3)})`},
 end(q){this.on=0;AUTO.hold=1.5;AUTO.W=[];const e=$('#wrm');e.className=q?'':'bye';if(this.P){sc.remove(this.P);this.P=null}this.J=[];this.park()},
 step(){const t=performance.now();while(this.J.length&&performance.now()-t<22){const j=this.J.shift();try{j()}catch(e){}this.n++}this.bar(this.n/(this.n+this.J.length))},
 tick(raw,go){if(!this.on){if(!this.need()){go(raw);return}this.begin()}
  if(G.state!='intro'||CUT.on||REP.on||CITY.on){this.end(1);go(raw);return}
  this.step();this.t+=Math.min(raw,.1);const done=!this.J.length&&this.t>Math.max(this.net?.3:.52,typeof DU=='undefined'?0:DU.vt||0);
  // online the clock belongs to everybody and keeps running; alone it waits until the stage is set
  if(this.net||done){go(raw)}if(done)this.end()}
};
{const t=tick;tick=raw=>WARM.tick(raw,t)}
UX.warm=function(){};BRK.warm=function(){};
BRK.make=function(){const L=this.low();if(!L||this.pre&&this.pre.k===L||G.tw||G.tm)return;if(this.pre)MV.free(this.pre.m);TOON.mp=1;try{this.pre={k:L,m:MAPS[L].make()}}finally{TOON.mp=0}};
