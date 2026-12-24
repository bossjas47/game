// Synth effects, looping music and the Japanese voice sprite.
const AV=((document.currentScript||{}).src||'').match(/\?v=\d+$|$/)[0];
const SND={on:true,ctx:null,buf:{},vm:null,
  files:{voice:'au/voice.mp3'+AV,voice2:'au/voice2.mp3'+AV,voice3:'au/voice3.mp3'+AV,battle1:'au/battle1.mp3'+AV,battle2:'au/battle2.mp3'+AV,menu:'au/menu.mp3'+AV,mv:'au/mv.mp3'+AV,voice4:'au/voice4.mp3'+AV,voice5:'au/voice5.mp3'+AV,voice6:'au/voice6.mp3'+AV,voice7:'au/voice7.mp3'+AV},loop:{mv:44.8,battle1:24,battle2:25.9459,menu:17.6},
  init(){if(this.ctx){this.ctx.resume&&this.ctx.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.ctx=new A();this.out=c.createDynamicsCompressor();this.out.threshold.value=-14;this.out.ratio.value=5;this.master=c.createGain();this.master.gain.value=this.on?1:0;this.out.connect(this.master);this.master.connect(c.destination);this.mg=c.createGain();this.mg.gain.value=.42;this.mg.connect(this.out);this.sg=c.createGain();this.sg.gain.value=.8;this.sg.connect(this.out);this.vg=c.createGain();this.vg.gain.value=1.25;this.vg.connect(this.out);
    const n=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    this.vm={};for(const[u,b]of[['au/voice.json'+AV,'voice'],['au/voice2.json'+AV,'voice2'],['au/voice3.json'+AV,'voice3'],['au/voice4.json'+AV,'voice4'],['au/voice5.json'+AV,'voice5'],['au/voice6.json'+AV,'voice6'],['au/voice7.json'+AV,'voice7']])fetch(u).then(r=>r.json()).then(j=>{for(const k in j)this.vm[k]=[...j[k],b]}).catch(()=>{});for(const k in this.files)fetch(this.files[k]).then(r=>r.arrayBuffer()).then(b=>new Promise((y,n)=>c.decodeAudioData(b,y,n))).then(b=>{this.buf[k]=b;if(this.want==k)this.music(k,1)}).catch(()=>{})},
  mute(v){this.on=!v;if(this.master)this.master.gain.value=v?0:1},
  music(k,force){if(this.want==k&&!force)return;this.want=k;const c=this.ctx;if(!c)return;if(this.cur){const o=this.cur;o.g.gain.linearRampToValueAtTime(0,c.currentTime+.5);o.s.stop(c.currentTime+.6);this.cur=null}const b=this.buf[k];if(!b)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.loop=true;s.loopStart=.25;s.loopEnd=.25+this.loop[k];g.gain.setValueAtTime(0,c.currentTime);g.gain.linearRampToValueAtTime(1,c.currentTime+.4);s.connect(g);g.connect(this.mg);s.start(0,.25);this.cur={s,g,k,t0:c.currentTime}},
  duck(v,t=.3){if(this.ctx)this.mg.gain.setTargetAtTime(v*.42,this.ctx.currentTime,t)},
  voice(k,ch){if(this.hush&&ch!='mv')return 0;const c=this.ctx;if(!c||!this.vm||!this.vm[k]||!this.buf[this.vm[k][2]])return 0;if(ch){this.vc=this.vc||{};const o=this.vc[ch];if(o){try{o.stop()}catch(e){}}}const[a,d,B]=this.vm[k],s=c.createBufferSource();s.buffer=this.buf[B];s.connect(this.vg);s.start(0,a+.02,d+.09);if(ch)this.vc[ch]=s;return d},
  noise(d,f0,f1,q,v,type='bandpass',at=0){const c=this.ctx;if(!c)return;const t=c.currentTime+at,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(g);g.connect(this.sg);s.start(t,Math.random()*1.2,d+.05)},
  tone(d,f0,f1,v,type='sine',at=0){const c=this.ctx;if(!c)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(this.sg);o.start(t);o.stop(t+d+.02)},
  p(k){if(this.hush)return;const r=R(.9,1.12);switch(k){
    case'sw':this.noise(.16,700*r,2600*r,1.4,.32);break;case'sw2':this.noise(.26,420*r,2100*r,1.2,.5);break;
    case'hit':this.noise(.1,2600*r,500,.8,.7);this.tone(.12,240*r,70,.7);break;
    case'hvy':this.noise(.18,3000*r,260,.7,.9);this.tone(.28,190*r,42,1);break;
    case'clang':for(const[f,v]of[[1180,.2],[1870,.16],[2960,.1]])this.tone(.35,f*r,f*r*.98,v,'triangle');this.noise(.07,4200,2500,.8,.45);break;
    case'boom':this.tone(.9,120,28,1.1);this.noise(.7,900,90,.5,.95,'lowpass');this.noise(.12,4000,900,.6,.6);break;
    case'fire':this.noise(.55,480,1500,.6,.5);this.noise(.4,2600,900,.9,.2);break;
    case'poof':this.noise(.22,900,260,.7,.6);this.tone(.12,320,720,.2);break;
    case'land':this.tone(.12,110,52,.45);this.noise(.1,700,240,.7,.3);break;
    case'dash':this.noise(.2,1400,460,1,.34);break;
    case'ctr':this.tone(.5,1240,1230,.28,'triangle');this.tone(.6,1860,1845,.2,'triangle',.03);this.noise(.3,6000,2600,2,.3);break;
    case'rise':this.tone(.9,70,420,.4,'sawtooth');this.noise(.95,260,4200,1.2,.5);break;
    case'gong':for(const[f,v]of[[98,.45],[147,.3],[211,.2],[415,.12]])this.tone(2.4,f,f*.985,v);this.noise(.2,2200,500,.6,.25);break;
    case'ui':this.tone(.07,660*r,880*r,.16,'triangle');break;case'ok':this.tone(.1,520,780,.2,'triangle');this.tone(.18,780,1170,.2,'triangle',.07);break;
    case'ice':for(const f of[2400,3300,4700])this.tone(.22,f*r,f*r*.7,.1,'triangle');this.noise(.18,7000,3000,1.5,.35);break;case'sand':this.noise(.6,900,240,.5,.6);break;case'bell':for(const[f,v]of[[392,.4],[588,.25],[987,.14],[1480,.08]])this.tone(1.8,f,f*.99,v);break;case'coin':this.tone(.09,1320,1320,.14,'square');this.tone(.18,1760,1760,.12,'square',.07);break;case'bld':this.noise(.12,1400,300,.8,.5);this.tone(.12,180,90,.4);break;case'lv':[523,659,784,1046].forEach((f,i)=>this.tone(.3,f,f,.16,'triangle',i*.08));break;case'th':this.noise(1.8,300,60,.4,.8,'lowpass');break}}
};
