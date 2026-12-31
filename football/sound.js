// เสียงทั้งหมดสังเคราะห์สดด้วย Web Audio ไม่มีไฟล์เสียงและไม่มีเพลงของใคร
const SND = (() => {
  const KEY = 'career-snd', st = { on: 1, fx: 80, cr: 65, mu: 35, hl: 1, sp: 1 };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
  let C = null, out, fx, cr, mu, nz, bed, bedG, tmr = 0, nextT = 0, beat = 0, tune = 'menu', lastTap = 0;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } };
  function levels() { if (!C) return; const t = C.currentTime; out.gain.setTargetAtTime(st.on ? .9 : 0, t, .03); fx.gain.setTargetAtTime((st.fx / 100) ** 1.5, t, .03); cr.gain.setTargetAtTime((st.cr / 100) ** 1.5, t, .05); mu.gain.setTargetAtTime((st.mu / 100) ** 1.5 * 1.15, t, .08); }
  function init() { // เรียกจากการแตะเท่านั้น เบราว์เซอร์ถึงยอมให้มีเสียง
    if (C) { if (C.state !== 'running' && !document.hidden) C.resume().catch(() => { }); return; }
    const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
    try { C = new X(); } catch { C = null; return; }
    const cp = C.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(C.destination);
    out = C.createGain(); out.gain.value = 0; out.connect(cp); [fx, cr, mu] = [0, 0, 0].map(() => { const g = C.createGain(); g.gain.value = 0; g.connect(out); return g; });
    nz = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // เสียงคนดูคลอเบา ๆ
    bed = C.createBufferSource(); bed.buffer = nz; bed.loop = true; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .6; bedG = C.createGain(); bedG.gain.value = 0; const lf = C.createOscillator(), lg = C.createGain(); lf.frequency.value = .23; lg.gain.value = 130; lf.connect(lg).connect(f.frequency); lf.start(); bed.connect(f).connect(bedG).connect(cr); bed.start();
    levels(); nextT = C.currentTime + .15; clearInterval(tmr); tmr = setInterval(sched, 90); C.resume().catch(() => { });
  }
  const ok = () => C && st.on && C.state === 'running';
  function tone(f, t, d, v, type = 'sine', to = 0, bus = fx, a = .006) { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d + .03); }
  function noise(t, d, v, type, f, q = 1, to = 0, bus = fx, a = .004) { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = nz; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + d + .03); }
  const whis = (t, d) => { for (const f of [2750, 2920]) { const o = C.createOscillator(), g = C.createGain(), l = C.createOscillator(), m = C.createGain(); o.type = 'square'; o.frequency.value = f; l.frequency.value = 34; m.gain.value = 70; l.connect(m).connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .015); g.gain.setValueAtTime(.12, t + d - .04); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(fx); o.start(t); l.start(t); o.stop(t + d + .02); l.stop(t + d + .02); } noise(t, d, .03, 'highpass', 5000); };
  const roar = (t, d, v, up) => { noise(t, d, v, 'bandpass', up ? 620 : 520, .7, up ? 1150 : 260, cr, up ? .16 : .1); noise(t + .03, d * .9, v * .55, 'bandpass', up ? 1500 : 800, .9, up ? 2100 : 420, cr, .2); for (let i = 0; i < 9; i++) { const f = 190 + Math.random() * 260; tone(f, t + Math.random() * .25, d * (.5 + Math.random() * .4), v * .035, 'sawtooth', up ? f * 1.25 : f * .62, cr, .15); } };
  const chord = (t, fs, d, v, ty = 'triangle', bus = fx) => fs.forEach(f => tone(f, t, d, v, ty, 0, bus, .015));
  const F = {
    tap: t => tone(620, t, .05, .12, 'triangle', 420), sel: t => { tone(520, t, .06, .13, 'triangle'); tone(780, t + .05, .08, .12, 'triangle'); },
    step: t => noise(t, .06, .45, 'lowpass', 420), kick: t => { tone(170, t, .13, .75, 'sine', 48); noise(t, .035, .4, 'bandpass', 1500, .8); }, pass: t => { tone(150, t, .09, .42, 'sine', 60); noise(t, .025, .2, 'bandpass', 1300); },
    save: t => { noise(t, .07, .6, 'bandpass', 900, .8, 400); tone(120, t, .1, .4, 'sine', 60); }, net: t => { noise(t, .32, .3, 'highpass', 3200, .7, 6500); }, post: t => { tone(930, t, .7, .28, 'triangle', 900); tone(2210, t, .4, .1); }, tackle: t => { noise(t, .22, .32, 'lowpass', 1100, .7, 260); tone(110, t + .05, .12, .4, 'sine', 50); },
    whistle: t => whis(t, .28), foul: t => { whis(t, .16); whis(t + .22, .34); }, end: t => { whis(t, .22); whis(t + .32, .22); whis(t + .64, .75); },
    cheer: t => roar(t, 3.1, .95, 1), clap: t => { for (let i = 0; i < 34; i++) noise(t + Math.random() * 1.5, .035, .5, 'bandpass', 1200 + Math.random() * 1600, 1.2, 0, cr); }, ooh: t => roar(t, 1.3, .75, 0), groan: t => roar(t, 1.7, .9, 0), boo: t => { for (let i = 0; i < 8; i++) tone(125 + Math.random() * 55, t + Math.random() * .2, 1.3, .06, 'sawtooth', 100, cr, .2); noise(t, 1.4, .3, 'lowpass', 420, .6, 0, cr, .2); },
    good: t => { [523, 659, 784].forEach((f, i) => tone(f, t + i * .08, .2, .16, 'triangle')); }, bad: t => { tone(330, t, .2, .16, 'triangle'); tone(247, t + .15, .34, .16, 'triangle'); }, ev: t => { tone(440, t, .14, .13, 'triangle'); tone(587, t + .11, .22, .13, 'triangle'); },
    ach: t => { [659, 784, 988, 1319].forEach((f, i) => tone(f, t + i * .07, .3, .14, 'square', 0, fx, .01)); }, cash: t => { [1568, 2093].forEach((f, i) => tone(f, t + i * .06, .22, .1, 'square')); noise(t, .05, .12, 'highpass', 6000); },
    sign: t => { noise(t, .3, .1, 'bandpass', 3800, 2, 5200); [[392, 494, 587], [523, 659, 784]].forEach((c, i) => chord(t + .32 + i * .2, c, .55, .1)); }, tick: t => tone(980, t, .03, .1, 'square'), beep: t => tone(880, t, .11, .2, 'square'), go: t => tone(1320, t, .3, .22, 'square'),
    drum: t => { for (let i = 0; i < 4; i++) { tone(105, t + [0, .3, .6, .75][i], .16, .6, 'sine', 52, cr); } }, heart: t => { tone(62, t, .13, .7, 'sine', 42); tone(58, t + .2, .15, .5, 'sine', 40); }, card: t => { noise(t, .04, .35, 'highpass', 2500); whis(t + .05, .3); },
    fanfare: t => { [[392, 523, 659], [392, 523, 659], [440, 587, 698], [523, 659, 784, 1047]].forEach((c, i) => chord(t + [0, .2, .4, .66][i], c, i === 3 ? 1.5 : .22, .12, 'sawtooth')); roar(t + .5, 3.2, .8, 1); }, retire: t => { [523, 494, 440, 392, 440, 523].forEach((f, i) => tone(f, t + i * .34, .6, .13, 'triangle')); F.clap(t + .6); F.clap(t + 1.6); }
  };
  const play = (n, dl = 0) => { if (!ok() || !F[n]) return; if (n === 'tap') { const z = performance.now(); if (z - lastTap < 40) return; lastTap = z; } try { F[n](C.currentTime + .005 + dl); } catch { } };
  // เพลงพื้นหลังแต่งเอง: เมนูจังหวะเร็ว ระหว่างอาชีพจังหวะนุ่ม
  const N = m => 440 * 2 ** ((m - 69) / 12), T = {
    menu: { b: 112, ch: [[50, 57, 62, 65], [46, 53, 58, 62], [53, 60, 65, 69], [48, 55, 60, 64]], ar: [0, 2, 3, 2, 1, 3, 2, 3], dr: 1, ld: [74, 0, 77, 76, 0, 74, 72, 0, 70, 0, 74, 72, 0, 70, 69, 0, 72, 0, 77, 76, 0, 77, 81, 0, 79, 0, 76, 72, 0, 74, 76, 0] },
    calm: { b: 84, ch: [[45, 52, 60, 64], [50, 57, 60, 65], [43, 50, 59, 62], [48, 55, 59, 64]], ar: [0, 1, 2, 3, 2, 1, 3, 2], dr: 0, ld: [76, 0, 0, 72, 0, 0, 74, 0, 77, 0, 0, 74, 0, 72, 0, 0, 74, 0, 0, 71, 0, 0, 67, 0, 72, 0, 71, 0, 0, 67, 0, 0] }
  };
  function sched() {
    if (!C || C.state !== 'running') return; const t = C.currentTime; if (nextT < t - .3) nextT = t + .05;
    while (nextT < t + .28) {
      const S = T[tune], d = 30 / (S ? S.b : 100);
      if (S && st.on && st.mu > 0) {
        const i = beat % 32, c = S.ch[i >> 3], q = i % 8, bar = Math.floor(beat / 32);
        tone(N(c[S.ar[q]] + 12), nextT, d * 1.7, .1, 'triangle', 0, mu); if (q % 4 === 0) tone(N(c[0] - (q ? 0 : 12)), nextT, d * 3.2, .26, 'sine', 0, mu, .02);
        if (q === 0) c.slice(1).forEach(n => tone(N(n), nextT, d * 7.6, .035, 'sawtooth', 0, mu, .25));
        if (bar % 2 && S.ld[i]) tone(N(S.ld[i]), nextT, d * 1.9, .07, S.dr ? 'square' : 'sine', 0, mu, .02);
        if (S.dr) { if (q % 4 === 0) tone(130, nextT, .13, .5, 'sine', 46, mu); if (q % 4 === 2) noise(nextT, .11, .18, 'bandpass', 1900, .8, 0, mu); noise(nextT, .03, q % 2 ? .1 : .05, 'highpass', 7500, 1, 0, mu); } else if (q % 4 === 2) noise(nextT, .05, .05, 'highpass', 6500, 1, 0, mu);
      }
      nextT += d; beat++;
    }
  }
  function crowd(v) { if (!C) return; bedG.gain.cancelScheduledValues(C.currentTime); bedG.gain.setTargetAtTime(v, C.currentTime, .5); }
  const music = n => { if (n !== tune) { tune = n; beat = 0; } };
  const set = (k, v) => { st[k] = v; save(); levels(); };
  for (const e of ['pointerdown', 'keydown', 'touchend']) document.addEventListener(e, init, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (C) document.hidden ? C.suspend().catch(() => { }) : C.resume().catch(() => { }); });
  return { st, set, play, crowd, music, get ctx() { return C; }, get names() { return Object.keys(F); } };
})();
