// The opening: a music video played live by the game's own fighters, cut to a 150 bpm track (one bar = 1.6 s, 28 bars).
const BAR=1.6,MVL=28*BAR;
const STUB=(x,y=0)=>({x,y,z:0,hp:9,max:9,inv:9,st:'idle',mn:'',m:null,M:{},id:'x',spT:0,slT:0,combo:0,t:0,buf:[],face:-1,dead:0,uid:-1,rig:{sc:1},i:{c1:'#fff',c2:'#fff'},hurt:()=>false,go(){},air:false});
const MV={on:0,mc:{},sl:0,t:0,sh_:-1,A:{},
  free(m){m.g.traverse(o=>{o.geometry&&o.geometry.dispose();if(o.userData.rt){o.userData.rt.dispose();o.material.dispose()}})},
  start(){if(this.on||RM||G.state!='title')return;this.on=1;this.t=0;this.lt=-1;this.i=-1;this.vi=0;this.A={};this.mc={[map.i]:map};G.f.forEach(f=>f.kill());G.f=[];G.tw=G.tm=null;G.lock=false;SND.hush=1;$('#app').classList.add('mv');this.q=[[0,7],[0,5],[0,9],[0,8],[0,4],[1,'erlang'],[1,'niumo'],[1,'houyi'],[1,'change'],[1,'zhong'],[1,'baishe'],[1,'bajie'],[1,'aobing'],[1,'tang'],[1,'wujing']];if(APP.on)SND.init();SND.want='x';SND.music('mv');this.tick(.001)},
  stop(){if(!this.on)return;this.on=0;SND.hush=0;if(SND.ctx){SND.want='x';SND.music('menu')}this.sl=0;for(const k in this.A)this.A[k].kill();this.A={};G.f=[];G.cine=null;G.pj=[];G.pv=[];G.lock=true;G.ts=1;G.hs=0;if(this.mir){sc.remove(this.mir);this.mir=null}for(const k in this.mc)if(this.mc[k]!==map)this.free(this.mc[k]);this.mc={};dimK=0;$('#app').classList.remove('mv');$('#mvt').className='';$('#mvs').textContent='';cam.clearViewOffset();size()},
  sound(){if(!this.on)return;const h=!SND.ctx;SND.init();if(h||!SND.cur||SND.cur.k!='mv'){SND.want='x';SND.music('mv')}$('#mvh').hidden=true},
  clock(dt){const c=SND.cur;if(c&&c.k=='mv'&&SND.ctx&&SND.ctx.state=='running'){if(!this.sy){this.sy=1;$('#mvh').hidden=true}return(SND.ctx.currentTime-c.t0)%MVL}return(this.t+dt)%MVL},
  get(k){if(this.A[k])return this.A[k];const[id,m]=k.split('*');let f;if(m=='p')f=castOne(id,SKINS[id][0],0,1,'stand');else f=new Fighter(id,-1,m=='six'?SIX:SKINS[id][0]);f.rig.show(false);if(f.spirit)f.spirit.g.visible=false;return this.A[k]=f},
  // put fighters on their marks
  set(m,L){if(!this.mc[m]&&map.i!=m){TOON.mp=1;try{this.mc[m]=MAPS[m].make()}finally{TOON.mp=0}}setMap(m);this.mc[m]=map;for(const f of G.f){f.rig.show(false);if(f.bl)f.bl.visible=false;f.trail.a=[];f.trail.m.visible=false;if(f.gh)f.gh.forEach(q=>q.g.visible=false);if(f.spirit)f.spirit.update(0,0,0,1,0,0,{})}G.pj=[];G.pv=[];G.cine=null;G.hs=0;G.ts=1;G.mi=0;G.f=L.map(([k,x,face,z])=>{const f=this.get(k);f.reset();f.x=x;f.face=face;f.z=z||0;f.max=f.hp=9000;f.pw=0;f.rig.show(true);f.rig.reset();f.rig.sc=f.sc0;f.act&&Object.assign(f.pose,f.rig.base,f.act);f.wv=0;f.walk=0;return f});G.f.forEach((f,i)=>{f.o=G.f.find((q,j)=>j!=i&&q.face!=f.face)||STUB(f.x+f.face*2.4)});return G.f},
  go(f,m,pre=.02){if(m=='ult'){f.start('ult');G.ult(f)}else{f.start(m);f.t=pre}return f},
  tick(dt){if(!this.on)return;if($('#app').dataset.s!='title'){this.stop();preview();return}const t=this.t=this.clock(dt),back=t<this.lt-1;if(back){this.vi=0;this.i=-1}this.lt=t;
    // build upcoming sets and fighters a little at a time while the pictures are quiet
    this.pt=(this.pt||0)+dt;if(this.q.length&&this.pt>.16){this.pt=0;const[k,v]=this.q.shift();if(k)this.get(v);else if(!this.mc[v])this.mc[v]=MAPS[v].make()}
    let i=MVS.length-1;while(i>0&&t<MVS[i].b*BAR)i--;if(i!=this.i){this.i=i;const S=this.S=MVS[i];this.st=t;this.sl=S.sl||0;S.s&&S.s(this);S.done=0;const e=$('#mvt');e.className='';if(S.tx){e.innerHTML=S.tx.map((x,j)=>j?`<small>${x}</small>`:`<b>${x}</b>`).join('');void e.offsetWidth;e.className='on '+(S.ty||'')}if(S.fl)G.flash2(S.fl)}
    const S=this.S,u=t-S.b*BAR;if(S.u)S.u(this,u,dt);while(this.vi<MVV.length&&t>=MVV[this.vi][0]*BAR){const v=MVV[this.vi++];if(t-v[0]*BAR<1){SND.voice(v[1],'mv');const e=$('#mvs');e.textContent=v[2]||'';e.classList.remove('on');void e.offsetWidth;if(v[2])e.classList.add('on')}}
    $('#title').classList.toggle('lgon',t<2.7||t>26*BAR);
    // a small simulation: no health, no rounds
    if(G.hs>0){G.hs-=dt;return}if(G.tsT>0){G.tsT-=dt;if(G.tsT<=0)G.ts=1}const d=dt*G.ts;G.lock=false;G.pjStep(d);if(G.cine){const f=G.cine.f;f.update(d,{x:0,up:0});for(const e of G.f)if(e!==f&&(G.cine&&G.cine.t>1.15||e.air))e.update(d,{x:0,up:0});if(G.cine)G.ultStep(d)}else for(const f of G.f)if(!f.act)f.update(d,{x:S.wk&&S.wk[f.id]||0,up:0});for(const f of G.f)f.hp=9000},
  cam(dt){const S=this.S;if(!S)return;const n=MVS[this.i+1],L=(n?n.b:28)*BAR-S.b*BAR,u=clamp((this.t-S.b*BAR)/L),D=port?1.28:1,q=S.c(u,D,this.t-S.b*BAR);G.sh*=Math.exp(-dt*8);G.punch*=Math.exp(-dt*9);const s=G.sh*.3;const fv=(q[6]||0)+(port?46:34);if(cam.fov!=fv){cam.fov=fv;cam.updateProjectionMatrix()}cam.position.set(q[0]+Math.sin(rt*61)*s,q[1]+Math.sin(rt*73)*s,q[2]*(1-G.punch*.2));cam.up.set(q[7]||0,1,0);cam.lookAt(q[3],q[4],q[5]);cam.setViewOffset(W,H,0,port?H*.04:H*.05,W,H)}
};
G.flash2=c=>{const e=$('#mvf');e.style.transition='none';e.style.background=c;e.style.opacity=.85;void e.offsetWidth;e.style.transition='opacity .3s';e.style.opacity=0};
const orb=(x,y,z,r,a,h)=>[x+Math.sin(a)*r,h,z+Math.cos(a)*r,x,y,z];
const face_=(f,r,a,dy=0,ly=0)=>{const h=1.55*f.rig.sc;return[f.x+f.face*Math.cos(a)*r,f.y+h+dy,(f.z||0)+Math.sin(a)*r,f.x+f.face*.03,f.y+h-.04+ly,f.z||0]};
const pairs=(b,m,a,ax,B,s1,s2,n1,n2,cam1,cam2)=>[{b,s:v=>{const F=v.set(m,[[a,-ax,1],[B,ax,-1]]);v.go(F[0],s1,.06)},c:cam1,tx:[INFO[a].s||INFO[a].n,INFO[a].t],ty:'nl',sl:.35},{b:b+.5,s:v=>{const F=v.set(m,[[a,-ax,1],[B,ax,-1]]);v.go(F[1],s2,.06)},c:cam2,tx:[INFO[B].s||INFO[B].n,INFO[B].t],ty:'nr',sl:.35}];
let MVS=[],MVV=[];
const mvInit=()=>{const w=()=>port?1.42:1,c1=(u,D)=>orb(-.1,1.15,0,(4.3-u*.6)*D*w(),-.45*w()+u*.4,.9),c2=(u,D)=>orb(.1,1.2,0,(4.4-u*.6)*D*w(),.5*w()-u*.4,.55),c3=(u,D)=>[-.4+u*.8,2.6-u*.4,(4.6-u*.5)*D*w(),0,1.0,0],c4=(u,D)=>[1.2-u*.5,.4,(3.9-u*.3)*D*w(),0,1.3,0];
 MVS=[
  {b:0,s:v=>v.set(0,[['lian',-1.15,1],['heng',1.15,-1]]),c:(u,D)=>[0,3.0-u*1.2,(9-u*3.4)*D,0,3.6-u*1.7,0]},
  {b:2,s:v=>{v.set(1,[['hua*p',0,1]]);const f=G.f[0];f.act=PZ.offer},c:(u,D)=>face_(G.f[0],(2.6-u*1.0)*D,.75,.05,-.1),fl:'#000000',u:(v,t)=>{if(R()<.5)fx.flame(R(-2,2),.1,-1.5,1,.5,{vy:4})}},
  {b:3,s:v=>{v.set(1,[['lian*p',0,1]]);G.f[0].act=PZ.hand},c:(u,D)=>{const f=G.f[0];return[f.x+.95,1.25,1.05*D-u*.25,.26,1.05,-.1]},fl:'#ff5a1e'},
  {b:4,s:v=>v.set(0,[['lian',-1.3,1],['heng',1.3,-1]]),c:(u,D)=>face_(G.f[0],1.05*D-u*.15,.62),sl:.2,fl:'#ffffff'},
  {b:4.5,c:(u,D)=>face_(G.f[1],1.05*D-u*.15,.62),sl:.2},
  {b:5,c:(u,D)=>{const f=G.f[0];return[f.x+1.3,.5,1.5*D,f.x+.4,1.0,.1]},sl:.4},{b:5.25,c:(u,D)=>{const f=G.f[1];return[f.x-1.3,.5,1.5*D,f.x-.3,1.5,.1]},sl:.4},
  {b:5.5,wk:{lian:1,heng:-1},s:v=>v.set(0,port?[['lian',-2.5,1],['heng',2.5,-1]]:[['lian',-4.2,1],['heng',4.2,-1]]),c:(u,D)=>[0,.45,(5.6-u*1.4)*D*w(),0,1.2,0],sl:.7},
  {b:5.8,wk:{lian:1,heng:-1},c:(u,D)=>face_(G.f[0],.8*D,.35),sl:.9},{b:5.9,c:(u,D)=>face_(G.f[1],.8*D,.35),sl:.9},
  {b:6,s:v=>{const F=v.set(0,[['lian',-1.0,1],['heng',1.0,-1]]);v.go(F[0],'s1');fx.ring(0,1.2,.2,4,'#ffd27a',.4);G.shake(.5)},c:(u,D)=>orb(0,1.2,0,(3.9-u*.4)*D*w(),-.9+u*1.5,1.1-u*.4),fl:'#ffffff',sl:.3},
  {b:7,s:v=>{const F=v.set(5,[['lian',-1.0,1],['heng',.6,-1]]);v.go(F[0],'s2')},c:(u,D)=>[-1.4+u*.6,.3,(4.4)*D,0,1.5+u*.5,0],fl:'#ff7a1a',sl:.2},
  {b:8,s:v=>{const F=v.set(9,[['lian',-1.2,1],['heng',1.4,-1]]);v.go(F[1],'s3')},c:(u,D)=>[.6-u*.6,3.6-u*2.6,(5.2-u*.6)*D*w(),0,1.5-u*.4,0],fl:'#ffffff'},
  ...pairs(9,1,'erlang',1.5,'niumo','s1','s3','','',c1,c4),...pairs(10,7,'change',1.6,'houyi','s2','s3','','',c2,c3),...pairs(11,8,'zhong',1.5,'baishe','s3','s2','','',c4,c1),...pairs(12,4,'aobing',1.3,'bajie','s2','s1','','',c3,c2),...pairs(13,6,'tang',1.6,'wujing','s2','s3','','',c1,c4),
  {b:14,s:v=>{v.set(7,[['hua*p',.35,1],['lian*p',-2.6,1,-.2]]);const[h,l]=G.f;h.act=PZ.hold;h.face=1;l.act=PZ.stand;l.walk=.42;v.mr(1.15,1.36)},c:(u,D)=>[-1.6+u*.3,1.75,(4.0-u*.4)*D*w(),-.3,1.2,0],fl:'#000000'},
  {b:15.5,c:(u,D)=>face_(G.f[0],1.25*D-u*.15,.8,0,-.04),u:(v)=>{if(R()<.12)tears({A:{hua:G.f[0]}},.2)}},
  {b:16.25,s:v=>{v.mr();v.set(3,[['lian*p',-.62,1],['hua*p',.62,-1]]);G.f[0].act=PZ.kneelh;G.f[1].act=PZ.offer;G.f.forEach(f=>Object.assign(f.pose,f.rig.base,f.act))},c:(u,D)=>[-.1+u*.2,1.25,(3.2-u*.5)*D,0,1.12,0]},
  {b:17,s:v=>{v.set(0,[['lian*p',-.5,1,.15],['heng*p',.55,-1,-.15]]);G.f[0].act={...PZ.kneel};G.f[1].act={...PZ.kneel};G.f.forEach(f=>Object.assign(f.pose,f.rig.base,f.act))},c:(u,D)=>[-1.0+u*.2,1.0,(2.5-u*.3)*D,-.35,.85,0],fl:'#000000'},
  {b:17.5,c:(u,D)=>[1.05-u*.2,1.0,(2.4-u*.3)*D,.4,.85,0]},
  {b:18,s:v=>{const F=v.set(5,[['lian',-1.4,1],['heng*six',1.6,-1]]);v.go(F[0],'ult')},c:(u,D,t)=>t<1.2?[-1.4+2.7-t*.4,.5,(4.6-t)*D,-1.6,1.4+t*1.1,-.6]:orb(.4,2.0,-.6,(8.4-t*.4)*D*w(),-.5+t*.28,1.2),fl:'#ff5a1e',u:v=>{v.sl=G.cine?.4:0}},
  {b:20.1,s:v=>{const F=v.set(9,[['lian*six',-1.6,1],['heng',1.4,-1]]);v.go(F[1],'ult')},c:(u,D,t)=>t<1.2?[1.4-2.7+t*.4,.5,(4.6-t)*D,1.6,1.4+t*1.1,-.6]:orb(-.4,2.2,-.6,(8.6-t*.4)*D*w(),.5-t*.28,1.2),fl:'#ffc53a',u:v=>{v.sl=G.cine?.4:0}},
  {b:22.2,s:v=>{const F=v.set(8,[['heng*six',1.0,-1],['lian',-1.1,1]]);v.go(F[0],'s1')},c:(u,D)=>face_(G.f[0],(1.5+u*2.2)*D,.55,-.2),tx:['???','ใครอยู่หลังใบหน้านี้'],ty:'nr ev',fl:'#8a2aff',sl:.5},
  {b:23,s:v=>{const F=v.set(0,[['lian',-1.2,1],['erlang',1.3,-1],['change',-2.4,1,-.6],['niumo',2.6,-1,-.6]]);F[2].o=F[3];F[3].o=F[2];F.forEach((f,i)=>v.go(f,['s1','ct','s2','s3'][i],.03*i))},c:(u,D)=>orb(0,1.2,-.2,(6.4-u*.8)*D*w(),-.6+u*.9,1.9-u*.8),tx:['2 ต่อ 2','ลุยพร้อมกันทั้งสี่คน'],ty:'nl',fl:'#ffffff',sl:.3},
  {b:23.75,s:v=>{const F=v.set(4,[['aobing',-1.4,1],['bajie',1.4,-1]]);v.go(F[0],'s3',.2)},c:c4,sl:.5},{b:24,s:v=>{const F=v.set(7,[['houyi',-1.8,1],['baishe',1.6,-1]]);v.go(F[1],'s3',.25)},c:c2,sl:.5},{b:24.25,s:v=>{const F=v.set(8,[['zhong',-1.4,1],['wujing',1.4,-1]]);v.go(F[0],'s2',.2)},c:c1,sl:.5},{b:24.5,s:v=>{const F=v.set(9,[['erlang',-1.6,1],['tang',1.6,-1]]);v.go(F[0],'s3',.35)},c:c4,sl:.5},{b:24.75,s:v=>{const F=v.set(5,[['niumo',-1.4,1],['houyi',1.6,-1]]);v.go(F[0],'s2',.15)},c:c3,sl:.5},
  {b:25,s:v=>{const F=v.set(0,[['lian',-.42,-1,.1],['heng',.42,1,-.1]]);F.forEach(f=>{f.pw=100;f.spT=9;f.o=STUB(f.x+f.face*3)})},c:(u,D)=>orb(0,1.35,0,(3.0-u*.7)*D,-.5+u*.8,.7+u*.4),fl:'#ffffff',sl:.6},
  {b:26,s:v=>{v.set(0,[['lian',-1.35,1],['heng',1.35,-1]]);fx.ring(0,.06,0,7,'#ff5a1e',.8,true);fx.lotus(0,3.2);G.shake(.7)},c:(u,D)=>[Math.sin(u*2)*.4,1.5,(4.6+ez.o(clamp(u*2.5))*1.5)*(port?1.45:1),0,port?1.5:1.35,0],fl:'#ffffff'}
 ];
 MVV=[[.45,'m1','ห้าร้อยปีก่อน… ฟ้าแตกเป็นสอง'],[2.1,'m6','พี่…'],[7,'m2','ลุกไหม้!'],[8.35,'m3','แหลกไป!'],[14.6,'d1','อีกครั้งนะ… พี่'],[16.3,'e6','ต่อให้สุดขอบฟ้า…'],[17.02,'m4','จะตายกี่ครั้ง'],[17.5,'m5','ก็จะลุกกี่ครั้ง'],[18.15,'m7','ผ่าฟ้า!'],[26.15,'m8','']]};
MV.mr=function(x,y){if(this.mir){sc.remove(this.mir);this.mir=null}if(x!==undefined){this.mir=MIRROR();this.mir.position.set(x,y,0);sc.add(this.mir)}};
