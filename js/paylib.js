// Paying by QR, shared by the game and the keeper's page. The buyer's note can be read only by the keeper;
// an approval counts only when it carries the keeper's signature.
const PL={OWNER:'1a04a6fe349ded5543e5e1fb1d2a31d544155bb2de49266f4ef6343ac1d481d9',CF:'lotushavoc-pc1',OR:'bualf-py1',DC:'lotushavoc-pa1-',LG:'lotushavoc-pl1',
 // baht, diamonds
 K:[[35,35],[79,85],[159,180],[349,410],[699,850]],WHY:['','ไม่พบยอดโอนเข้า','ยอดเงินไม่ตรง','แจ้งซ้ำ รายการนี้ตรวจไปแล้ว'],
 hex:b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join(''),un:h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16)),
 async sha(s){return this.hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))))},
 pub(sk){return this.hex(SCH.getPublicKey(this.un(sk)))},
 b64(u){let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},ub(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))},
 // one secret both sides can work out: my private half with the other's public half
 async both(sk,pk){let d=BigInt('0x'+sk);const P=SCH.utils.lift_x(BigInt('0x'+pk)).multiply(d).toAffine();return crypto.subtle.importKey('raw',this.un(await this.sha('lotushavoc-pay|'+P.x.toString(16).padStart(64,'0'))),'AES-GCM',false,['encrypt','decrypt'])},
 async seal(sk,pk,o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await this.both(sk,pk),new TextEncoder().encode(JSON.stringify(o)))),u=new Uint8Array(12+c.length);u.set(iv);u.set(c,12);return this.b64(u)},
 async open(sk,pk,s){const u=this.ub(s);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},await this.both(sk,pk),u.slice(12))))},
 async note(sk,d,o,days,at){const e={pubkey:this.pub(sk),created_at:Math.max(Math.floor(Date.now()/1000),at||0),kind:30078,tags:[['d',d],['expiration',String(Math.floor(Date.now()/1000)+days*86400)]],content:JSON.stringify(o)};e.id=await this.sha(JSON.stringify([0,e.pubkey,e.created_at,e.kind,e.tags,e.content]));e.sig=this.hex(SCH.sign(this.un(e.id),this.un(sk)));return e},
 async good(e){try{if(!e||e.kind!=30078||typeof e.content!='string'||!/^[0-9a-f]{64}$/.test(e.pubkey)||!/^[0-9a-f]{128}$/.test(e.sig))return null;const id=await this.sha(JSON.stringify([0,e.pubkey,e.created_at,e.kind,e.tags,e.content]));if(id!==e.id||!SCH.verify(this.un(e.sig),this.un(id),this.un(e.pubkey)))return null;return{pk:e.pubkey,at:e.created_at,d:(e.tags.find(q=>q&&q[0]=='d')||[])[1],c:JSON.parse(e.content)}}catch(x){return null}},
 // newest note per writer and tag from a list of raw events
 async pick(L){const by={};for(const e of L){if(!e||!Array.isArray(e.tags))continue;const k=e.pubkey+(e.tags.find(q=>q&&q[0]=='d')||[])[1];if(!by[k]||by[k].created_at<e.created_at)by[k]=e}const A=[];for(const e of Object.values(by)){const q=await this.good(e);if(q)A.push(q)}return A},
 // ---- Thai QR
 crc(s){let c=65535;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=c&32768?(c<<1^4129)&65535:c<<1&65535}return c.toString(16).toUpperCase().padStart(4,'0')},
 tlv:(t,v)=>t+String(v.length).padStart(2,'0')+v,
 read(s){const L=[];let i=0;while(i+4<=s.length){const t=s.slice(i,i+2),n=+s.slice(i+2,i+4);if(!/^\d\d$/.test(t)||!(n>=0)||i+4+n>s.length)return null;L.push([t,s.slice(i+4,i+4+n)]);i+=4+n}return i==s.length?L:null},
 // a phone number or a 15-digit e-wallet. Never a citizen number: whoever pays could read it
 id(v){const d=String(v||'').replace(/\D/g,'');return/^0[689]\d{8}$/.test(d)?this.tlv('01','0066'+d.slice(1)):/^\d{15}$/.test(d)?this.tlv('03',d):''},
 // the picture a bank gave the shop: keep who gets paid, drop the amount
 shop(s){s=String(s||'').trim();if(s.length>260||this.crc(s.slice(0,-4))!==s.slice(-4).toUpperCase())return null;const L=this.read(s);if(!L||!L.some(q=>q[0]=='58'&&q[1]=='TH')||!L.some(q=>+q[0]>=26&&+q[0]<=51))return null;return L.filter(q=>!/^(00|01|53|54|58|63)$/.test(q[0])).map(q=>this.tlv(...q)).join('')},
 pay(cf,satang){const T=this.tlv,who=cf.ty=='q'?cf.pp:T('29',T('00','A000000677010111')+this.id(cf.pp));if(!who||cf.ty!='q'&&!this.id(cf.pp))return'';const M=(cf.ty=='q'?this.read(cf.pp):this.read(who))||[],lo=M.filter(q=>+q[0]<53),hi=M.filter(q=>+q[0]>54),s=T('00','01')+T('01','12')+lo.map(q=>T(...q)).join('')+T('53','764')+T('54',(satang/100).toFixed(2))+T('58','TH')+hi.map(q=>T(...q)).join('')+'6304';return s+this.crc(s)},
 valid(cf){return!!cf&&(cf.ty=='q'?typeof cf.pp=='string'&&!!this.read(cf.pp):!!this.id(cf.pp))},
 // ---- QR code, byte mode, level M, versions 1 to 10
 qr(txt){const B=new TextEncoder().encode(txt),V=[0,[10,1,16],[16,1,28],[26,1,44],[18,2,32],[24,2,43],[16,4,27],[18,4,31],[22,2,38,2],[22,3,36,2],[26,4,43,1]],AL=[0,[],[18],[22],[26],[30],[34],[22,38],[24,42],[26,46],[28,50]];let v=1,cap=0;for(;v<=10;v++){const[,n,d,x=0]=V[v];cap=n*d+x*(d+1);if(B.length+(v>9?3:2)<=cap)break}if(v>10)return null;
  const bits=[],put=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push(x>>i&1)};put(4,4);put(B.length,v>9?16:8);for(const b of B)put(b,8);for(let i=0;i<4&&bits.length<cap*8;i++)bits.push(0);while(bits.length%8)bits.push(0);const D=[];for(let i=0;i<bits.length;i+=8)D.push(parseInt(bits.slice(i,i+8).join(''),2));for(let i=0;D.length<cap;i++)D.push(i%2?17:236);
  const E=[],Lg=[];let x=1;for(let i=0;i<255;i++){E[i]=x;Lg[x]=i;x<<=1;if(x>255)x^=285}const mul=(a,b)=>a&&b?E[(Lg[a]+Lg[b])%255]:0,[ec,n,d,xb=0]=V[v];let g=[1];for(let i=0;i<ec;i++){const h=Array(g.length+1).fill(0);g.forEach((c,j)=>{h[j]^=c;h[j+1]^=mul(c,E[i])});g=h}
  const bl=[],eb=[];let p=0;for(let i=0;i<n+xb;i++){const m=i<n?d:d+1,q=D.slice(p,p+m);p+=m;bl.push(q);const r=q.concat(Array(ec).fill(0));for(let j=0;j<m;j++){const c=r[j];if(c)for(let k=0;k<=ec;k++)r[j+k]^=mul(g[k],c)}eb.push(r.slice(m))}
  const out=[];for(let i=0;i<=d;i++)for(const q of bl)if(i<q.length)out.push(q[i]);for(let i=0;i<ec;i++)for(const q of eb)out.push(q[i]);
  const S=17+4*v,M=Array.from({length:S},()=>Array(S).fill(null)),F=Array.from({length:S},()=>Array(S).fill(0)),set=(r,c,b)=>{if(r>=0&&c>=0&&r<S&&c<S){M[r][c]=b?1:0;F[r][c]=1}};
  for(const[r,c]of[[0,0],[0,S-7],[S-7,0]])for(let i=-1;i<8;i++)for(let j=-1;j<8;j++)set(r+i,c+j,i>=0&&i<7&&j>=0&&j<7&&(i==0||i==6||j==0||j==6||i>1&&i<5&&j>1&&j<5));
  const A=v>1?[6,...AL[v]]:[];for(const r of A)for(const c of A){if(F[r][c])continue;for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)set(r+i,c+j,Math.max(Math.abs(i),Math.abs(j))!=1)}for(let i=8;i<S-8;i++){if(!F[6][i])set(6,i,i%2==0);if(!F[i][6])set(i,6,i%2==0)}
  for(let i=0;i<9;i++){if(!F[8][i])set(8,i,0);if(!F[i][8])set(i,8,0)}for(let i=0;i<8;i++){set(8,S-1-i,0);set(S-1-i,8,0)}set(S-8,8,1);
  if(v>6){let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>11)*7973;const q=v<<12|r;for(let i=0;i<18;i++){const b=q>>i&1,a=S-11+i%3,c=Math.floor(i/3);set(a,c,b);set(c,a,b)}}
  let k=0,up=1;for(let c=S-1;c>0;c-=2){if(c==6)c--;for(let i=0;i<S;i++){const r=up?S-1-i:i;for(const cc of[c,c-1])if(!F[r][cc]){M[r][cc]=k<out.length*8?out[k>>3]>>7-(k&7)&1:0;k++}}up=!up}
  const MK=[(r,c)=>(r+c)%2,(r,c)=>r%2,(r,c)=>c%3,(r,c)=>(r+c)%3,(r,c)=>(Math.floor(r/2)+Math.floor(c/3))%2,(r,c)=>r*c%2+r*c%3,(r,c)=>(r*c%2+r*c%3)%2,(r,c)=>((r+c)%2+r*c%3)%2];let best=null,bs=1e9;
  for(let m=0;m<8;m++){const Q=M.map((R,r)=>R.map((b,c)=>F[r][c]?b:b^(MK[m](r,c)==0?1:0)));let f=m,r=f;for(let i=0;i<10;i++)r=r<<1^(r>>9)*1335;f=(f<<10|r)^21522;for(let i=0;i<15;i++){const b=f>>i&1;if(i<6)Q[i][8]=b;else if(i<8)Q[i+1][8]=b;else Q[S-15+i][8]=b;if(i<8)Q[8][S-1-i]=b;else if(i<9)Q[8][7]=b;else Q[8][14-i]=b}Q[S-8][8]=1;
   let s=0,dk=0;for(let t=0;t<2;t++)for(let i=0;i<S;i++){let n=0,l=-1,h='';for(let j=0;j<S;j++){const b=t?Q[j][i]:Q[i][j];if(!t)dk+=b;h+=b;if(b==l){n++;if(n==5)s+=3;else if(n>5)s++}else{l=b;n=1}}s+=40*((h.match(/(?=10111010000)/g)||[]).length+(h.match(/(?=00001011101)/g)||[]).length)}for(let i=0;i<S-1;i++)for(let j=0;j<S-1;j++)if(Q[i][j]==Q[i][j+1]&&Q[i][j]==Q[i+1][j]&&Q[i][j]==Q[i+1][j+1])s+=3;s+=10*Math.floor(Math.abs(dk/S/S-.5)*20);if(s<bs){bs=s;best=Q}}return best},
 // a card ready to be saved and opened from the bank's app
 draw(cv,txt,o={}){const Q=this.qr(txt);if(!Q)return 0;const n=Q.length,W=o.w||720,q=Math.floor((W*.78)/(n+0)),L=q*n,top=o.t?W*.20:W*.11,H=Math.round(o.t?top+L+W*.24:W);cv.width=W;cv.height=H;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);const X=Math.round((W-L)/2);x.fillStyle='#000';Q.forEach((R,r)=>R.forEach((b,c)=>{if(b)x.fillRect(X+c*q,Math.round(top)+r*q,q,q)}));if(o.t){const F=(s,w=700)=>`${w} ${Math.round(W*s)}px Kanit,'Noto Sans Thai',sans-serif`;x.fillStyle='#0b3a6e';x.fillRect(0,0,W,W*.135);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font=F(.050);x.fillText(o.t,W/2,W*.07);x.fillStyle='#111';x.font=F(.085,800);x.fillText(o.a||'',W/2,top+L+W*.085);x.font=F(.036,500);x.fillStyle='#444';x.fillText(o.s||'',W/2,top+L+W*.165)}return 1}
};
