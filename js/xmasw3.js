// The ultimate: he packs a snowball, kicks it at the rival, runs on top of it all the way down the mountain while it swallows them,
// dresses what is left as a snowman, and swings the cane. As in xmas3.js everything seen follows the clock of the cinematic.
{
Object.assign(XW,{HT:[1.15,1.38,1.61,1.84,2.07,2.30],T1:3.45,T2:4.25,AW:2.4,
 ult(M,B,m){const pk=o=>m({hy:.62,ln:.50,hd:-.25,ax:.36,ay:-.38,az:.15,bx:.38,by:-.36,bz:-.12,wa:-1.2,g:0,tw:.7,...o}),kk=m({hy:.92,ln:-.42,fbx:.90,fby:.55,fax:-.10,ax:-.30,ay:.10,wa:2.2,bx:.22,by:.12,g:0,tw:.5}),
   bal=(i)=>m({hy:i?.80:.86,ln:.24,hd:-.12,ax:.16,ay:-.04,az:.20,wa:.05,wy:0,g:-.55,tw:.25,fax:i?.34:-.30,fay:i?.32:.0,fbx:i?-.30:.34,fby:i?.0:.32}),wd=m({hy:.72,ln:-.08,hd:-.05,tw:1.75,ax:-.36,ay:.10,az:.02,wa:2.55,wy:.1,g:.30,fax:-.52,fbx:.48,wl:.55}),hit=m({hy:.72,ln:.40,tw:-.10,ax:.42,ay:-.04,az:-.02,wa:.28,g:-.25,fax:-.60,fbx:.66,hx:.16,wl:.95}),fol=m({hy:.86,ln:-.10,tw:-.55,ax:.10,ay:.34,az:-.10,wa:1.95,g:-.2,fax:-.40,fbx:.46,hd:-.2,wl:.55});
  const K=[[.12,pk({}),'o'],[.24,pk({ax:.30,ay:-.30,bx:.42,by:-.42})],[.36,pk({hy:.66})],[.47,m({hy:.80,ln:.16,fbx:-.45,fby:.30,fax:.10,ax:.20,ay:.05,wa:2.0,bx:.25,by:-.1,g:0}),'o'],[.56,kk,'i'],[.64,kk],[.78,m({hy:.98,ln:.20,fax:.20,fay:.45,fbx:-.1,fby:.35,ax:.05,ay:.30,wa:1.6,bx:.1,by:.30,g:0}),'o'],[.96,bal(0),'i']];
  for(let i=1;i<=13;i++)K.push([.96+i*.115,bal(i%2),'l']);K.push([2.60,m({hy:1.0,ln:-.10,fl:-PI,fay:.45,fby:.55,ax:.0,ay:.2,wa:1.6,g:0}),'l'],[2.74,m({hy:.62,ln:.40,fl:-TAU,ax:-.1,ay:-.3,wa:2.4,g:0,bx:.2,by:-.3}),'l'],[2.95,m({...wd,fl:-TAU}),'o'],[3.28,m({...wd,fl:-TAU,tw:1.95,ln:-.16})],[3.45,m({...hit,fl:-TAU}),'i'],[3.56,m({...fol,fl:-TAU}),'o'],[4.05,m({...fol,fl:-TAU})],[4.35,m({fl:-TAU}),'s']);
  M.ult={...M.ult,dur:4.35,inv:4.2,hide:[.04,.94],big:[3.0,3.62],k:K,tr:[3.30,3.60]};return M},
 step(dt){const c=G.cine,f=c.f;c.t+=dt;const t=c.t,X=f.x,at=(T0,fn)=>{if(t>=T0&&!c['e'+T0]){c['e'+T0]=1;fn()}};f.sk=0;f.vx=0;
  const tg=()=>f.foes().filter(e=>!e.dead&&(e.giant||Math.abs(e.x-X)<7.2)),ox=()=>clamp(f.o?f.o.x:X+f.face*3,-7,7);
  at(.06,()=>{SND.p('xmj');SND.p('sand')});at(.24,()=>SND.p('sand'));at(.55,()=>{G.gfx('xmwave',X+f.face*.7,0,f.face,1.3,.4);SND.p('hvy');SND.p('dash');SND.p('xmj')});
  at(.96,()=>{G.flash('#e8f8ff',.55);G.gfx('xmwave',ox(),0,1,2.4,.5);SND.p('boom');SND.p('ice')});
  if(!c.h)c.h=0;while(c.h<6&&t>=this.HT[c.h]){const i=c.h++,L=tg();for(const e of L){e.inv=0;f.cT=0;f.strike(e,{t:0,d:1,r:9,dmg:46*(L.length>1?.75:1),st:1.1,kx:.05,ky:e.air?2.2:0,p:.6,unb:1});if(c.qk){G.gfx('xwic',e.x-f.face*.9,0,f.face,.8*Math.min(1.5,e.rig.sc),.42,.36);G.gfx('xmflake',e.x,1.3*e.rig.sc,1,.8,.35)}}SND.p(i%2?'land':'boom');SND.p('xmj');G.shake(c.qk?.2:.42)}
  at(2.45,()=>{G.shake(.5);SND.p('boom');G.gfx('xmwave',ox(),0,1,3.4,.6)});if(!c.qk)[2.60,2.72,2.84,2.96].forEach(T_=>at(T_,()=>{SND.p('xm1');SND.p('land')}));at(3.10,()=>SND.p('rise'));at(3.34,()=>SND.p('sw2'));
  at(this.T1,()=>{const x=ox(),L=tg();G.flash('#ffffff',.9);G.gfx('xwbst',x,c.qk?1.2:1.7,f.face,c.qk?.75:1.25,1.5);xSnow(x,5.0,3);G.gfx('xmwave',x,0,1,7.0,.9);G.gfx('xwgl',x+f.face*.6,0,f.face,1.7,.9,.62);SND.p('gong');SND.p('xmg');
   for(const e of L){e.inv=0;f.strike(e,{t:0,d:1,r:9,dmg:150*(L.length>1?.8:1),st:1,kx:5.2,ky:8.8,p:3,unb:1,end:1,dir:f.face})}G.shake(1);if(!c.qk)f.x=clamp(x-f.face*this.AW,-BIN,BIN)});
  at(3.60,()=>SND.p('xmk'));[[3.62,-1.6,4.6,1.5],[3.76,1.7,5.5,1.9],[3.92,.2,6.6,2.4]].forEach(([T_,a,y,s])=>at(T_,()=>{const x=clamp(f.x+f.face*2.4,-7,7)+a;G.gfx('xmflake',x,c.qk?y*.65:y,1,s,.8,0,-1.0);fx.glow(x,c.qk?y*.65:y,-.9,s*4,a>1?'#8affc8':a<0?'#ff9ab0':'#ffe28a',.45);SND.p('xmc');G.shake(.2)}));
  if(t>=this.T2){G.cine=null;G.lock2=0;SND.duck(1);if(f.st=='atk')f.go('idle')}},
 // ---------- the ball, what a snowman wears, and the pines that go by
 build(){if(this.g)return;const g=this.env(),o=this.o=new THREE.Group();o.visible=false;sc.add(o);
  this.ball=gm(XMS_.ball(),xwMat(),2);const b2=new GB();b2.add(ico(1,2),['#b4cfec','#ffffff',-.9,.5],[0,0,0],[0,0,0],1,.05);for(let i=0;i<9;i++){const a=i*2.4;b2.add(ico(.26,1),['#c8dcf0','#ffffff',-.2,.3],[Math.cos(a)*.86,((i%3)-1)*.35,Math.sin(a)*.86],[i,0,0],1,.05)}this.b2=gm(xwLit(b2.geo()),xwMat(),2);
  // arms, buttons, scarf, hat: each one lands on its own beat
  const part=f=>{const q=new GB();f(q);const m=gm(q.geo(),PVM,2);o.add(m);return m};o.add(this.ball,this.b2);
  this.pt=[part(q=>{for(const s of[-1,1]){tube(q,[s*.75,0,0],[s*1.75,.62,.15],.075,.05,'#6a3c1c',6);tube(q,[s*1.42,.42,.10],[s*1.55,.88,.12],.04,.025,'#6a3c1c',5);tube(q,[s*1.55,.50,.12],[s*1.98,.48,.18],.04,.025,'#6a3c1c',5);q.add(ico(.15,1),XWR[1],[s*1.72,.60,.15],[0,0,0],[1.2,1,1],.04)}}),
   part(q=>{for(let i=0;i<3;i++){const a=.42-.36*i;q.add(ico(.105,1),'#1a1420',[0,Math.sin(a)*1.03,Math.cos(a)*1.03],[0,0,0],[1,1,.6],0)}}),
   part(q=>{q.add(tor(.50,.135,7,16),['#0f5a2a','#36b45c',-.12,.12],[0,0,0],[PI/2,0,0],1,.05);q.add(box(.26,.74,.10),['#0f5a2a','#36b45c',-.8,0],[.30,-.40,.46],[-.18,0,.12],1,.04);for(let i=0;i<4;i++)q.add(box(.05,.12,.10),XMG,[.30-.09+.062*i+.05,-.80,.52],[-.18,0,.12],1,0)}),
   part(q=>{q.add(cyl(.36,.40,.52,12),['#1a1420','#3a3048',0,.6],[0,.34,0],[0,0,0],1,.04);q.add(cyl(.64,.64,.06,16),'#241c30',[0,.07,0],[0,0,0],1,.03);q.add(tor(.40,.055,5,16),XWR[1],[0,.16,0],[PI/2,0,0],1,.02);xmHolly(q,[.18,.22,.36],[.3,.1,1],2.3);xmFur(q,[[0,.62,0],[-.18,.60,.1],[.2,.59,-.05]],.13)})];
  // the carrot, for whoever is inside
  this.nz=part(q=>q.add(cone(.055,.34,7),['#ff9a2a','#e8601a',-.1,.1],[0,0,.17],[PI/2,0,0],1,.03));
  // pines standing along the way down
  const T=new GB(),tr=XMS_.tree;for(const[r,h,y]of[[.95,1.0,.75],[.72,.88,1.35],[.48,.72,1.90]]){T.add(cone(r,h,8),['#123f3a','#2f7a68',y-h/2,y+h/2],[0,y,0],[0,y,0],1,.08);T.add(cone(r*.62,h*.5,8),['#cfe2f6','#ffffff',y,y+h/2],[0,y+h*.26,0],[0,y,0],1,.04)}T.add(cyl(.12,.16,.4,6),'#4a2a18',[0,.15,0],[0,0,0],1,.05);
  this.pn=new THREE.InstancedMesh(T.geo(),PVM,16);this.pn.frustumCulled=false;this.pn.userData.ng=1;this.pn.renderOrder=1;g.add(this.pn);
  this.sl=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,.022),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,depthWrite:false,fog:false}),30);this.sl.frustumCulled=false;this.sl.userData.ng=1;this.sl.renderOrder=7;g.add(this.sl);this.ob=new THREE.Object3D()},
 // where the ball is, how big, how far it has rolled and how far down the mountain, at time t
 at(c){const f=c.f,t=c.t,D=f.face,X=f.x,ox=t<this.T1?clamp(f.o?f.o.x:X+D*3,-7,7):clamp(X+D*this.AW,-7,7),q=this.Q||(this.Q={});q.ox=ox;q.in=0;q.hop=0;
  if(t<.55){const u=clamp((t-.06)/.44);q.r=.10+.30*ez.o(u)+.012*Math.sin(t*50);q.x=X+D*.62;q.y=q.r+.16*(1-u);q.a=t*7;q.s=0}
  else if(t<.96){const u=(t-.55)/.41;q.r=lerp(.40,.98,u);q.x=lerp(X+D*.72,ox,ez.s(u));q.y=q.r+.35*Math.sin(u*PI);q.a=4+u*9;q.s=0}
  else{const u=clamp((t-.96)/1.49),k=.45*u+.55*ez.s(u);q.r=lerp(.98,1.32,ez.o(u));q.x=ox;q.in=1;let hop=0;for(const h of this.HT){const v=(t-h)/.21;if(v>0&&v<1)hop=Math.sin(v*PI)*.20}q.hop=hop;q.y=q.r+hop;q.s=26*k;
   // one turn every two beats, and upright when it stops
   const e=clamp((t-2.30)/.30);q.a=13+TAU*(Math.min(t,2.30)-.96)/.46;q.ph=PI/2-D*0+TAU*((Math.min(t,2.30)-1.15)/.46)+PI;if(e>0){const z=q.ph%TAU,go=PI/2+TAU-((z-0)%TAU);q.ph+=((go%TAU)+TAU)%TAU*ez.o(e);q.e=e}else q.e=0}
  return q},
 draw(dt){const c=this.cine,d=dt||.016;for(const h of this.H||[]){const r=h[0];r.root.rotation.set(0,0,0);r.ropes.forEach(q=>{q.m.position.set(0,0,0);if(r.root.visible)q.m.visible=true})}this.H=[];const on=c&&c.t>.03&&c.t<4.05;this.k=on?Math.min(1,this.k+d*3.6):Math.max(0,this.k-d*2.4);this.world();if(!c){if(this.o)this.o.visible=false;return}this.build();
  const f=c.f,t=c.t,D=f.face,X=f.x,o=this.o,q=this.at(c),O=this.ob,off=t>=this.T1;o.visible=!off&&t>.05;
  // the slope
  const S=D*q.s;this.sky.material.uniforms.o.value=S*.30;this.fl.material.uniforms.o.value=S;for(let i=0;i<16;i++){const w=30,x=(((i*4.7-S*(i%2?.92:.70))%w)+w)%w-w/2;O.position.set(cam.position.x*.6+q.ox*.4+x,0,i%2?-4.6:-6.6);O.rotation.set(0,i,0);O.scale.setScalar((i%2?1.05:1.6)*(.8+.3*((i*.37)%1)));O.updateMatrix();this.pn.setMatrixAt(i,O.matrix)}this.pn.instanceMatrix.needsUpdate=true;
  const fast=t>1&&t<2.42?Math.min(1,(t-1)*5,(2.42-t)*6):0;this.sl.visible=fast>0;if(fast){for(let i=0;i<30;i++){const w=16,x=(((i*3.1-S*(1.3+.5*(i%3)))%w)+w)%w-w/2;O.position.set(q.ox+x,.2+((i*.618)%1)*4.6,1.4-(i%5)*.7);O.rotation.set(0,0,0);O.scale.set(.6+1.2*((i*.37)%1),1,1);O.updateMatrix();this.sl.setMatrixAt(i,O.matrix)}this.sl.instanceMatrix.needsUpdate=true;this.sl.material.opacity=.6*fast;
   if(GFX.q>0)for(let i=0;i<3;i++)fx.em(fx.spark,{x:q.ox-D*q.r*.6,y:.15,z:R(-.7,.9),vx:-D*R(4,9),vy:R(1.5,5),g:9,d:R(.3,.6),s:R(.08,.20),c:XMF[i%3]})}
  // the ball itself
  const B=this.ball,sq=1+.10*Math.max(0,1-q.hop*9)*(q.in&&t<2.5&&t>1.1?1:0);B.position.set(q.x,q.y,0);B.scale.set(q.r*sq,q.r/sq,q.r);B.rotation.set(0,0,-D*q.a);const e=q.e||0;if(e>=1)B.rotation.z=-D*q.a;
  const H=(r,x,y)=>{const p=r.root.position,dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;r.ropes.forEach(z=>z.m.position.set(dx,dy,0));r.root.updateMatrixWorld(true);this.H.push([r])};
  // he runs on top, then jumps down behind it
  if(!off&&t>.62){const r=f.rig;let x=X,y=f.y;if(t<.98){const u=(t-.62)/.36;x=lerp(X,q.x,ez.s(u));y=lerp(f.y,q.y+q.r,ez.s(u))+Math.sin(u*PI)*1.2}else if(t<2.46){x=q.x-D*.05;y=q.y+q.r-.04}else{const u=clamp((t-2.46)/.28),tx=clamp(q.ox-D*this.AW,-BIN,BIN);x=lerp(q.x,tx,ez.s(u));y=lerp(q.r*2,0,ez.i(u))+Math.sin(u*PI)*1.4}H(r,x,y);if(f.bl)f.bl.visible=false}
  // whoever is in the ball
  const pop=(T0,a=.12)=>{const v=clamp((t-T0)/a);return v?ez.b(v):0},L=c.L||(q.in?c.L=f.foes().filter(e=>!e.dead&&e.rig&&(e.giant||Math.abs(e.x-X)<7.2)).slice(0,3):[]);let hy=0;
  if(q.in&&!off)L.forEach((en,i)=>{const r=en.rig,k=en.giant?.42:1,main=i==0,ph=-D*(q.ph-PI/2)+PI/2+(main?0:i*2.1*(1-.0)),ux=Math.cos(ph),uy=Math.sin(ph),h=1.62*(r.sc||1)*k,out=q.r+(main?lerp(.62,.80,e):.55)*(r.sc||1)*k*(uy<0?1+uy*.55:1)-h;r.root.scale.set(en.face*(r.sc||1)*k,(r.sc||1)*k,(r.sc||1)*k);r.root.rotation.set(0,0,ph-PI/2);
    const up=main?.56*pop(2.52,.14):0;r.root.position.set(q.x+ux*(out+up),q.y+uy*(out+up),main?.12*(1-e):.2);if(main){r.root.rotation.y=0;hy=q.y+out+up+h}r.root.visible=true;r.ropes.forEach(z=>z.m.visible=false);if(en.bl)en.bl.visible=false;if(en.am)en.am.visible=false;if(en.rigs&&en.rigs[1]&&en.rigs[1].dg&&en.rigs[1].dg.g)en.rigs[1].dg.g.visible=false;r.root.updateMatrixWorld(true);this.H.push([r])});
  // dressing the snowman
  const b2=pop(2.52,.14),y2=q.r*2+.26,sh=t>2.5?1+.05*Math.sin(t*40)*Math.exp(-((t-2.52)%.12)*30):1,m=this.b2;m.visible=b2>0&&!off;m.position.set(q.x,y2,0);m.scale.setScalar(Math.max(.001,.66*b2*sh));
  const put=(i,T0,x,y,z,s,fall)=>{const v=clamp((t-T0+.10)/.10),w=this.pt[i];w.visible=v>0&&!off;w.position.set(x,y+(1-ez.i(v))*(fall||0),z);w.scale.setScalar(Math.max(.001,s*(fall?1:pop(T0-.06))))};
  put(0,2.60,q.x,y2,0,.82,0);put(1,2.72,q.x,y2,0,.68,0);put(2,2.84,q.x,y2+.60,0,.92,1.6);const h1=hy?hy-.12:y2+1.3;put(3,2.96,q.x,h1,.02,1.02,3.2);const N_=this.nz,v=pop(2.90),ch=L[0]&&!L[0].giant;N_.visible=v>0&&!off&&!!ch;if(N_.visible){N_.position.copy(L[0].rig.headW);N_.position.set(q.x+L[0].face*.10,hy-.52,.20);N_.scale.setScalar(Math.max(.001,v));N_.rotation.set(0,L[0].face*.6,0)}},
 cam(dt){const c=this.cine;if(!c)return false;const f=c.f,t=c.t,D=f.face,X=f.x,q=this.at(c),ox=q.ox,W2=port?1.34:1;let S,k;
  if(t<.54){const u=t/.54;S=[X+D*(2.0-.5*u),.42+.12*u,(2.7+.5*u)*W2,X+D*.38,.62+.12*u,0,46,.10*(1-u)*D];k=0}
  else if(t<.98){const u=(t-.54)/.44;S=[lerp(X,ox,.5)-D*(.6-u),1.5,(6.0-.4*u)*W2,lerp(X,ox,.35+.5*u),1.35+.5*u,0,48,.05*D];k=1}
  else if(t<2.46){const u=(t-.98)/1.48;S=[ox+D*(3.3-1.3*u),1.1+.9*u,(6.6+1.7*u)*W2,ox+D*.25,2.25+.45*u,0,52,.17*D*Math.sin(Math.min(1,u*5,(1-u)*5)*PI/2)];k=2}
  else if(t<3.08){const u=(t-2.46)/.62;S=[ox+D*(.9-.8*u),2.0,(9.4-.9*u)*W2,ox-D*.45,2.72,0,46,0];k=3}
  else if(t<this.T1){const u=(t-3.08)/.37;S=[ox-D*(this.AW+1.0-.2*u),.70,(5.6-.4*u)*W2,ox-D*(1.05-.3*u),2.45,-.2,54,-.06*D];k=4}
  else{const u=clamp((t-this.T1)/.8),e=ez.o(u);S=[ox-D*(2.4-1.6*e),.75+1.0*e,(6.4+3.6*e)*W2,ox-D*.2,3.2+.35*e,-.8,55,-.05*D*(1-e)];k=5}
  const fv=S[6]+(port?9:-3);if(Math.abs(cam.fov-fv)>.05){cam.fov=fv;cam.updateProjectionMatrix()}GOD.cf=1;if(this.sh!==k||t<.03){this.sh=k;cp.set(S[0],S[1],S[2]);cl.set(S[3],S[4],S[5])}else{const e=1-Math.exp(-dt*14);cp.lerp(_t1.set(S[0],S[1],S[2]),e);cl.lerp(_t2.set(S[3],S[4],S[5]),e)}
  G.sh*=Math.exp(-dt*5.5);const s=Math.min(1.1,G.sh)*(k==2?.20:.34);cam.position.set(cp.x+Math.sin(rt*61)*s,Math.max(.25,cp.y+Math.sin(rt*73+1)*s),cp.z);cam.up.set(Math.sin(S[7]),Math.cos(S[7]),0);cam.lookAt(cl.x+Math.sin(rt*57+2)*s*.5,cl.y+Math.sin(rt*67)*s*.5,cl.z);cam.clearViewOffset();return true}
})}
// the snowman coming apart
GX.xwbst={n:1,mk(){const w=XMS_.lump(),L=Array.from({length:26},(_,i)=>{const q=gm(w,xwMat(),3),a=i*2.4;q.userData.v=[Math.cos(a)*R(1.2,5.2)+1.6,R(2.5,9.5),Math.sin(a)*R(.6,2.6),R(-9,9),.32+.42*((i*.37)%1),((i*.618)%1)*2.4-1.0];return q}),H=new GB();H.add(cyl(.36,.40,.52,12),['#1a1420','#3a3048',-.3,.3],[0,0,0],[0,0,0],1,.04);H.add(cyl(.64,.64,.06,16),'#241c30',[0,-.27,0],[0,0,0],1,.03);H.add(tor(.40,.055,5,16),XWR[1],[0,-.18,0],[PI/2,0,0],1,.02);const N=new GB();N.add(cone(.09,.46,7),'#ff8a2a',[0,0,0],[0,0,0],1,.03);const A=[gm(H.geo(),xmMat(),3),gm(N.geo(),xmMat(),3)];A[0].userData.v=[-1.6,11,.3,5,1.1,1.6];A[1].userData.v=[2.4,9.4,.8,13,1.1,1.0];const o=gp_(...L,...A);return{o,up(p,u){const t=p.t;o.position.set(p.x,0,p.z);for(const q of[...L,...A]){const v=q.userData.v;q.position.set((v[0]*t*1.15)*p.f,Math.max(.12,p.y+v[5]*p.s+v[1]*t-11*t*t),v[2]*t);q.rotation.set(t*v[3],t*v[3]*.7,t*v[3]*.5);q.scale.setScalar(Math.max(.001,p.s*v[4]*(1-inv(u,.80,1))))}}}}};
Object.defineProperty(XW,'cine',{get(){const c=G.cine;return c&&!c.du&&c.f&&c.f.xw&&!c.qk?c:null}});
{const U=G.ultStep,D=G.pjDraw,cm=camera,nm=G.num;
 G.ultStep=function(dt){const c=G.cine;if(c&&!c.du&&c.f.xw)XM.run(XW,XW.step,[dt]);else U.call(G,dt)};G.pjDraw=function(dt){D.call(G,dt);XW.draw(dt)};
 camera=function(dt){if(G.cine&&XW.cine&&!CUT.on&&!MV.on&&G.f&&XW.cam(dt)){if(REP.on)REP.cb=[0,0];return}cm(dt)};
 G.num=function(o,d,p,x,y){const c=XW.cine;if(c&&o!==c.f&&c.t>1&&c.t<2.5){const q=XW.at(c);x=q.ox+R(-.6,.6);y=q.y+q.r+R(.6,1.2)}return nm.call(this,o,d,p,x,y)};
 // Deck the Halls, one line of it (a carol older than anybody's rights to it)
 const p=SND.p;SND.p=function(k){if(k!='xmk')return p.apply(this,arguments);if(this.hush||!this.ctx)return;[784,698.5,659.3,587.3,523.3,587.3,659.3,523.3].forEach((f,i)=>{const at=[0,.20,.27,.40,.53,.66,.79,.92][i],d=i==7?1.4:.5;this.tone(d,f,f*.998,.24,'triangle',at);this.tone(d*.7,f*2,f*1.996,.10,'sine',at);this.tone(d*.4,f*3.01,f*3,.05,'sine',at);this.noise(.03,8000,6000,2,.08,'bandpass',at)})}}
