// Start-up, after every module is in place.
record(fx,['ring','glow','star','sparks','flame','smoke','debris','hit','lt','lotus']);record(SND,['p','voice','duck'],1);record(G,['pjv','prize','call','num','comboUp','comboEnd','tri','flash','say','shake','banner','hitFlash']);
$$('[data-c] img').forEach(e=>{const c=e.closest('[data-c]').dataset.c;e.src=porOf(c,SKINS[c][0])});$$('#hrC img').forEach(e=>{const c=e.closest('button').dataset.h;e.src=porOf(c,SKINS[c][0])});size();sel();preview();G.dummy=0;WORLD.start();FR.start();SYNC.start();addEventListener('pagehide',()=>PRO.save());
document.addEventListener('visibilitychange',()=>{if(document.hidden){PRO.save();if(SND.ctx)SND.ctx.suspend();if(G.state=='play'&&!NET.on)pause(true)}else if(SND.ctx)SND.ctx.resume()});
$('#app').classList.add('ready');$('#load').hidden=true;$('#go').hidden=false;if(!window.NOLOOP)requestAnimationFrame(frame);
