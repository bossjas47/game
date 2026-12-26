// Lu Bu's colours. Whatever skin he wears, everything around him burns in it: dragon, halberds, fire, every skill, the sky of his ultimate.
// Reds go to r, golds go to g, white stays white; all shades between follow.
const LXT=[0,{r:'#1f72f2',g:'#dfeefd'},{r:'#1cae58',g:'#ffe27e'},{r:'#8a50f2',g:'#e9e2ff'},{r:'#ffb020',g:'#fff4c0'}],LXO={},LXU=new Set();
SKINS.lubu.slice(0,5).forEach(s=>{for(const h of[s.c1,s.c2,...Object.values(s.map||{})])if(h)LXU.add(h.toLowerCase())});
const LXm=id=>{if(id===undefined)id=LXS|0;const o=LXO[id]||(LXO[id]={h:{}});if(o.m)return o.m;o.m=new THREE.Matrix3();if(!id)return o.m;const L=h=>new THREE.Color(h).convertSRGBToLinear(),B=(a,b)=>new THREE.Matrix3().set(a.r,b.r,1,a.g,b.g,1,a.b,b.b,1),t=LXT[id];return o.m=B(L(t.r),L(t.g)).multiply(B(L('#e8141c'),L('#ffc04a')).invert())};
// a colour written in his code -> the same colour in the skin of the moment
const LXc=(c,id)=>{const e=LXm(id).elements,{r,g,b}=c,q=v=>v<0?0:v>1?1:v;return c.setRGB(q(e[0]*r+e[3]*g+e[6]*b),q(e[1]*r+e[4]*g+e[7]*b),q(e[2]*r+e[5]*g+e[8]*b))};
LXF=h=>{if(!LXS||h[0]!='#')return h;const o=LXO[LXS]||(LXm(),LXO[LXS]);if(o.h[h])return o.h[h];const k=h.toLowerCase();if(LXU.has(k)||SKIN_TONES.has(h))return h;const s=hsl(h),d=s.h*360;if(d>66&&d<318&&s.s>.12)return o.h[h]=h;const r='#'+LXc(new THREE.Color(h).convertSRGBToLinear()).convertLinearToSRGB().getHexString();LXU.add(r);return o.h[h]=r};
const LXi=s=>{const i=s?SKINS.lubu.indexOf(s):0;return i>0&&i<5?i:0};
// run something in his colours. null: nobody asked, 0: the original red
const LXr=(id,f)=>{const a=LXS;LXS=id|0;try{return f()}finally{LXS=a}};
const LXd=()=>{if(LG.on)return 0;const f=(G.f||[]).find(f=>f.lb&&f.lsk!==undefined);return f?f.lsk:0};
const LXg=()=>LXS!==null?LXS:LXd();
{const M={};const once=(k,f)=>{const q=k+LXS;return M[q]||(M[q]=f())};
 LXV.mt=()=>LXS?once('mt',()=>new THREE.MeshLambertMaterial({vertexColors:true,emissive:lin('#200206')})):LMT0;
 LXV.pal=()=>LXS?once('pal',()=>Object.assign(['#c80a1c','#ff2a34','#ff9a4a'].map(lin),{h:['#ff2038','#ffb06a'].map(LXF)})):LPAL0}
// every effect gets a set per colour, made when it is first needed
LXK=k=>{const id=LXg();if(!id||!GX[k])return k;const v=k+'~'+id;if(!GX[v]){const b=GX[k];GX[v]={...b,mk:()=>LXr(id,()=>b.mk())}}return v};
for(let id=1;id<5;id++)for(const k of['lbh','lba']){const v=k+'~'+id,b=PJG[k],r=PJR[k];PJG[v]=()=>LXr(id,b);Object.defineProperty(PJG[v],'m',{get:()=>k=='lba'?MAT.glow:LXr(id,()=>LMT)});PJR[v]=(...a)=>LXr(id,()=>r(...a))}
{const F=Fighter.prototype;for(const n of['tick','ev','strike','def','draw','setForm']){const o=F[n];if(o)F[n]=function(...a){return this.lb&&this.lsk!==undefined?LXr(this.lsk,()=>o.apply(this,a)):o.apply(this,a)}}
 const s=G.shoot;G.shoot=function(f,o){if(f&&f.lb&&/^lb[ah]$/.test(o.k)){const id=f.lsk|0,on=o.h&&o.h.on;o={...o,k:id?o.k+'~'+id:o.k};if(on)o.h={...o.h,on:(...a)=>LXr(id,()=>on(...a))}}return s.call(this,f,o)};
 const fl=G.flash;G.flash=function(c,o){return fl.call(this,LXS&&typeof c=='string'?LXF(c):c,o)};
 const w=(O,n,id)=>{const o=O[n];O[n]=function(...a){return LXr(id.apply(this,a),()=>o.apply(this,a))}};
 LB.warm=function(){const id=LXg(),W=this.wm||(this.wm={});if(W[id])return;W[id]=1;if(id)for(const k of Object.keys(GX))if(/^l_[a-z]+$/.test(k))LXK(k);GOD.pre(k=>/^l_/.test(k)&&(id?k.endsWith('~'+id):!k.includes('~')));this.build();try{re.compile(sc,cam)}catch(e){}};
 w(LB,'init',f=>f.lsk=LXi(f.sk_));w(LB,'step',()=>LB.cine?LB.cine.f.lsk|0:0);w(LB,'show',c=>c&&c.f?c.f.lsk|0:0);w(LB,'world',()=>LXd());
 const cn=()=>HV.f&&HV.f.lb?HV.f.lsk|0:0;for(const n of['step','fx','flair','land','sp_lb','pal','enter'])if(HV[n]){const o=HV[n];HV[n]=function(...a){const f=n=='pal'?a[0]:n=='enter'?G.f&&G.f[0]:this.f;return f&&f.lb?LXr(f.lsk|0,()=>o.apply(this,a)):o.apply(this,a)}}}
// his eyes and the great letters follow too
{const h=lbHead;lbHead=function(k){const r=h(k),c=r.g.fc;if(SKM&&c)r.g.fc={...c,iris:SKM(c.iris),iris2:SKM(c.iris2)};return r};
 const u=LB.ui,L=['#ffe9d8','#ff6a4a','#d00a20','#4a0210','#ffd9b8','#ff1a30'];LB.ui=function(c){if(c){const e=$('#lbI'),id=c.f.lsk|0;if(e.dataset.c!=id){e.dataset.c=id;LXr(id,()=>L.forEach((h,i)=>e.style.setProperty('--l'+i,LXF(h))))}}return u.call(this,c)}}
