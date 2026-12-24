/** เล่นเสียงตามตำแหน่งในโลก: เสียงใกล้ชัด เสียงไกลเบาและอู้ จำกัดจำนวนเสียงพร้อมกันเพื่อไม่ให้มือถือหน่วง */
import { FL, clamp } from '../shared/const';
import { def } from '../shared/items';
import type { S2C } from '../shared/net';
import { idx, type World } from '../shared/world';
import { SOUNDS, SR } from './synth';
import { GEAR_FX, GEAR_SOUNDS } from './gear/sounds';
import { TR, Tune } from './tunes';

interface Voice { s: AudioBufferSourceNode; g: GainNode; p?: StereoPannerNode; v: number; end: number }
interface Loop { s: AudioBufferSourceNode; g: GainNode; p?: StereoPannerNode; seen: number; vol: number }
/** เหตุการณ์จากเซิร์ฟเวอร์ → [เสียง, ความดัง, ระยะได้ยิน] */
const MAP: Record<string, [string, number, number]> = {
  nest: ['nest', .55, 32], nestb: ['fireball', .5, 60], grid: ['grid', .85, 40],
  puke: ['puke', .6, 18], jam: ['jam', .8, 12], rack: ['rack', .75, 16], burst: ['burst', .95, 50], drag: ['drag', .5, 14],
  bash: ['bash', .8, 30], bashm: ['bashm', .8, 34], plate: ['plate', .75, 30], bashv: ['bashm', .7, 30], crack: ['crack', .75, 26], glass: ['glass', .8, 32], break: ['brk', .95, 38], spike: ['slash', .6, 18], cans: ['cans', .85, 34], die: ['die', .7, 22], dieg: ['ghostgone', .8, 34], scream: ['scream', 1, 70], hiss: ['hiss', .7, 26], ghosthit: ['ghostgone', .3, 14], ghostgone: ['ghostgone', .9, 40], boom: ['boom', 1, 110], level: ['level', .55, 9], genon: ['carstart', .5, 24], genoff: ['carstop', .5, 20], powerdown: ['powerdown', .7, 999], horde: ['howl', .8, 90], howl: ['howl', .75, 110], armor: ['armor', .8, 16], down: ['stinger', .5, 60], death: ['stinger', .8, 999], thud: ['thud', .8, 18], hitb: ['thud', .95, 20], hitc: ['slash', .9, 18], hitg: ['flesh', .8, 24], snap: ['snap', .9, 14], reload: ['reload', .6, 14], click: ['click', .7, 10], molotov: ['fireball', 1, 50], bang: ['bang', .85, 70], stone: ['stone', .7, 22], pick: ['pick', .4, 9], equip: ['equip', .4, 9], switch: ['switch', .5, 9], drink: ['drink', .5, 9], eat: ['eat', .5, 9], heal: ['heal', .55, 12], hammer: ['hammer', .8, 30], built: ['built', .55, 18], splash: ['splash', .6, 16], open: ['open', .5, 14], opend: ['opend', .5, 18], openm: ['openm', .7, 28], openw: ['openw', .5, 16], closed: ['closed', .6, 22], closem: ['openm', .7, 28], closew: ['openw', .5, 16], land: ['land', .5, 12], ignite: ['ignite', .7, 16], pour: ['pour', .5, 14], saw: ['saw', .6, 22], dig: ['dig', .6, 18], chop: ['chop', .85, 34], rustle: ['rustle', .5, 14], treefall: ['treefall', 1, 60], radio: ['radio', .7, 20], tv: ['radio', .6, 16], bell: ['bell', .7, 34], whistle: ['whistle', .6, 34], love: ['love', .45, 12], eatdog: ['crunch', .5, 12], dogbite: ['growl', .7, 20], yelp: ['yelp', .6, 24], hisscat: ['hisscat', .6, 20], cluck: ['cluck', .5, 22], quack: ['quack', .55, 24], moo: ['moo', .8, 60], meow: ['meow', .5, 20], crow: ['crow', .6, 80], stampede: ['brk', .5, 34], carhit: ['thud', 1, 34], crash: ['crash', 1, 50], cardoor: ['cardoor', .6, 20], carstart: ['carstart', .75, 34], carstop: ['carstop', .6, 24], spark: ['spark', .6, 16], wrench: ['wrench', .6, 20], cooked: ['craft', .5, 14], crafted: ['craft', .5, 14], ghost: ['wail', .8, 60],
};
Object.assign(MAP, { dodge: ['dodge', .45, 14], heavy: ['heavy', .8, 34], grab: ['grab', .85, 32], tug: ['tug', .4, 14], freed: ['freed', .75, 24], legs: ['legs', .85, 26], dial: ['switch', .32, 8], digit: ['rack', .55, 10], safe: ['openm', .7, 20], knock: ['bash', .45, 16], scrape: ['growl', .5, 14] });
Object.assign(SOUNDS, GEAR_SOUNDS); Object.assign(MAP, GEAR_FX);
/** เสียงที่มีหลายแบบ สุ่มเพื่อไม่ให้ซ้ำหู */
const VAR: Record<string, string[]> = { bash: ['bash0', 'bash1'], thud: ['thud0', 'thud1'], slash: ['slash0', 'slash1'], swing: ['swing0'], die: ['die0', 'die1'], groan: ['groan0', 'groan1', 'groan2', 'groan3'], growl: ['growl0', 'growl1', 'growlf'], bark: ['bark0', 'bark1', 'bark2'], stepg: ['stepg0', 'stepg1', 'stepg2'], stepc: ['stepc0', 'stepc1', 'stepc2'], stepw: ['stepw0', 'stepw1', 'stepw2'], wade: ['wade0', 'wade1'], chirp: ['chirp0', 'chirp1'] };
const FIRST = ['tap', 'ok', 'no', 'page', 'gong', 'l_drone', 'msg'];

export class Sound {
  private ctx?: AudioContext; private out?: GainNode; private far?: BiquadFilterNode; private ear?: BiquadFilterNode; private bufs = new Map<string, AudioBuffer>(); private vs: Voice[] = []; private loops = new Map<string, Loop>(); private queue: string[] = []; private busy = false;
  /** ผู้ฟัง */ x = 0; z = 0; yaw = 0; private _vol = 1; muted = false; private last = new Map<string, number>(); private beat = 0; private amb = 0; private drumT = 0;
  constructor() { this.queue = [...FIRST, ...Object.keys(SOUNDS).filter(k => !FIRST.includes(k))]; }
  /** ต้องเรียกจากการแตะหน้าจอครั้งแรก (ข้อบังคับของ iPhone) */
  unlock(): void {
    if (!this.ctx) { const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return; try { this.ctx = new C({ latencyHint: 'interactive' }); } catch { return; } const c = this.ctx, comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16; this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : this._vol; this.ear = c.createBiquadFilter(); this.ear.type = 'lowpass'; this.ear.frequency.value = 20000; this.out.connect(this.ear); this.ear.connect(comp); comp.connect(c.destination); this.far = c.createBiquadFilter(); this.far.type = 'lowpass'; this.far.frequency.value = 900; this.far.connect(this.out); this.pump(); }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => undefined);
  }
  set vol(v: number) { this._vol = v; if (this.out && this.ctx) this.out.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, .05); }
  get vol(): number { return this._vol; }
  /** ตัวผสมเสียงของเบราว์เซอร์ ใช้ร่วมกับเสียงคุย */
  get audio(): AudioContext | undefined { return this.ctx; }
  suspend(on: boolean): void { if (!this.ctx) return; if (on) void this.ctx.suspend().catch(() => undefined); else void this.ctx.resume().catch(() => undefined); }
  get ready(): number { return this.bufs.size / Object.keys(SOUNDS).length; }
  /** สร้างเสียงทีละอันตอนเครื่องว่าง */
  private pump(): void {
    if (this.busy || !this.ctx) return; this.busy = true; const go = (): void => { const t = performance.now(); while (this.queue.length && performance.now() - t < 7) { const k = this.queue.shift()!; this.make(k); } if (this.queue.length) setTimeout(go, 24); else this.busy = false; }; setTimeout(go, 0);
  }
  private make(k: string): AudioBuffer | undefined { const o = this.bufs.get(k); if (o) return o; const f = SOUNDS[k]; if (!f || !this.ctx) return undefined; const d = f(), b = this.ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); this.bufs.set(k, b); return b; }
  pan(x: number, z: number): number { const dx = x - this.x, dz = z - this.z; return clamp((dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw)) / 13, -.85, .85); }
  /** เล่นหนึ่งครั้ง */
  play(name: string, vol = 1, pan = 0, delay = 0, rate = 1, far = false): void {
    const c = this.ctx; if (!c || c.state !== 'running' || this.muted || vol < .012) return; const v = VAR[name], k = v ? v[Math.floor(Math.random() * v.length)] : name, b = this.bufs.get(k); if (!b) return; const now = c.currentTime; this.vs = this.vs.filter(q => q.end > now);
    if (this.vs.length > 22) { let m = this.vs[0]; for (const q of this.vs) if (q.v < m.v) m = q; if (m.v > vol) return; try { m.s.stop(); } catch { /* หยุดไปแล้ว */ } this.vs.splice(this.vs.indexOf(m), 1); }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); let p: StereoPannerNode | undefined; const out = far ? this.far! : this.out!; if (pan && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); s.start(now + delay); this.vs.push({ s, g, p, v: vol, end: now + delay + b.duration / rate }); s.onended = () => { s.disconnect(); g.disconnect(); p?.disconnect(); };
  }
  /** เล่นที่ตำแหน่งในโลก */
  at(name: string, x: number, z: number, vol = 1, range = 24, rate = 1): void { const d = Math.hypot(x - this.x, z - this.z); if (d > range) return; const k = (1 - d / range) ** 1.6; this.play(name, vol * k, d > .6 ? this.pan(x, z) : 0, 0, rate * (.95 + Math.random() * .1), d > 24); }
  private every(k: string, s: number): boolean { const n = performance.now(), l = this.last.get(k) ?? 0; if (n - l < s * 1000) return false; this.last.set(k, n); return true; }

  /** หูอื้อหลังเสียงดังใกล้หู: เสียงรอบตัวทึบลงแล้วค่อย ๆ กลับมา k 0–1 */
  private deafen(k: number): void { const c = this.ctx, e = this.ear; if (!c || !e || c.state !== 'running' || k < .15) return; const t = c.currentTime, f = e.frequency, low = 5200 - k * 4400, dur = .7 + k * 2.6; f.cancelScheduledValues(t); f.setValueAtTime(Math.min(f.value, low), t); f.setValueAtTime(low, t + dur * .3); f.exponentialRampToValueAtTime(20000, t + dur); if (k > .55 && this.every('ring', 1.2)) this.play('ring', .05 + k * .07); }

  fx(m: Extract<S2C, { k: 'fx' }>, me: boolean, fem = false, room = false): void {
    if (me && (m.t === 'dodge' || m.t === 'tug')) return; /* ของตัวเราเล่นไปแล้วตอนกด */
    const { t, x, z } = m, D = Math.hypot(x - this.x, z - this.z); switch (t) {
      case 'shot': { const g = def(m.i ?? 0).id; if (def(m.i ?? 0).gun?.bow) { this.at(SOUNDS.bow ? 'bow' : 'sling', x, z, .6, 18); return; } this.at(g === 'pistol' ? 'shot9' : g === 'shotgun' ? 'shotg' : g === 'slingshot' ? 'sling' : 'shotr', x, z, g === 'slingshot' ? .5 : 1, g === 'slingshot' ? 16 : 120); if (g !== 'slingshot') this.deafen(clamp((g === 'pistol' ? .42 : .62) * (room ? 1.5 : 1) * (1 - D / 9), 0, 1)); return; } case 'boom': this.at('boom', x, z, 1, 110); this.deafen(clamp(1.3 - D / 16, 0, 1)); return;
      case 'herd': this.at('mob', x, z, clamp(.35 + (m.i ?? 0) * .012, .35, 1), 135); return;
      case 'cough': { const w = fem || m.b ? 'coughf' : 'coughm'; this.at(w, x, z, .6, 22, .95 + Math.random() * .1); return; }
      case 'crank': { const b = m.b ?? 0; if (!b) { this.at('click', x, z, .8, 12, .7); this.at('click', x, z, .5, 12, .6); return; } if (D < 32) for (let q = 0; q < b - .1; q += m.i ? .45 : .5) this.play(m.i ? 'kick' : 'crank', .6 * (1 - D / 32) ** 1.4, D > .6 ? this.pan(x, z) : 0, q, .95 + Math.random() * .08); return; }
      case 'swing': if (!me) this.at(m.b ? 'swing1' : 'swing0', x, z, .5, 14); return; case 'hurt': if (me || this.every('hurt' + m.p, .25)) { this.at('flesh', x, z, .6, 18); this.at(fem ? 'hurtf' : 'hurtm', x, z, .55, 26); } return;
      case 'groan': if (this.every('groan', .3)) this.at(m.i === 11 ? 'growl' : m.i === 10 ? 'brute' : 'groan', x, z, .62, 26, .9 + Math.random() * .2); return; case 'bash': if (this.every('bash', .06)) this.at('bash', x, z, .8, 34); return; case 'wail': this.at(m.i === 14 ? 'whistle2' : 'wail', x, z, .85, 70); return; case 'bark': this.at('bark', x, z, .7, 46, 1.12 - (m.i ?? 0) * .07); return; case 'smoke': case 'drip': case 'throw': if (t === 'throw') this.at('swing1', x, z, .4, 12); return; case 'crash': this.at('crash', x, z, clamp(.3 + (m.b ?? 6) * .07, .3, 1), 50); return; case 'die': this.at('die', x, z, .65, 24); this.at('land', x, z, .5, 14); return;
    }
    const q = MAP[t]; if (q) this.at(q[0], x, z, q[1], q[2]);
  }
  step(w: World, x: number, z: number, sp: number, sneak: boolean, me: boolean): void {
    if (sneak && !me) return; const f = w.floor[idx(Math.floor(x), Math.floor(z))], n = f === FL.water || f === FL.paddy || f === FL.mud || f === FL.salt ? 'wade' : f === FL.wood ? 'stepw' : f === FL.grass || f === FL.dirt || f === FL.gravel || f === FL.sand ? 'stepg' : 'stepc'; this.at(n, x, z, (sneak ? .07 : sp > 3.2 ? .34 : .19) * (me ? 1 : .8), 14, .92 + Math.random() * .16);
  }
  /** เสียงวนที่ผูกกับสิ่งของ ต้องเรียกทุกเฟรม ถ้าหยุดเรียกเสียงจะค่อย ๆ หาย */
  loop(name: string, key: string, x: number, z: number, vol: number, rate = 1, range = 22): void { const r = name === 'heli' ? 110 : name === 'gen' ? 26 : range, d = Math.hypot(x - this.x, z - this.z), k = d > r ? 0 : vol * (1 - d / r) ** 1.5; this.hold(key, 'l_' + name, k, this.pan(x, z), rate); }
  private hold(key: string, name: string, vol: number, pan: number, rate: number): void {
    const c = this.ctx; if (!c || c.state !== 'running') return; let l = this.loops.get(key); if (!l) { if (vol < .01) return; const b = this.bufs.get(name); if (!b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); let p: StereoPannerNode | undefined; if (c.createStereoPanner) { p = c.createStereoPanner(); g.connect(p); p.connect(this.out!); } else g.connect(this.out!); s.start(0, Math.random() * b.duration); l = { s, g, p, seen: 0, vol: 0 }; this.loops.set(key, l); }
    l.seen = performance.now(); if (Math.abs(l.vol - vol) > .004) { l.vol = vol; l.g.gain.setTargetAtTime(this.muted ? 0 : vol, c.currentTime, .12); } if (l.p) l.p.pan.value = pan; if (Math.abs(l.s.playbackRate.value - rate) > .01) l.s.playbackRate.setTargetAtTime(rate, c.currentTime, .08);
  }
  engine(id: number, on: boolean, x: number, z: number, k: number, kind: string): void { if (!on) return; const b = kind === 'moto' ? 1.35 : kind === 'tuktuk' ? 1.15 : .8; this.loop('eng', 'car' + id, x, z, .34 + k * .3, b * (.85 + Math.min(1.1, k) * 1.25), 40); }
  horn(id: number, x: number, z: number, kind: string): void { this.loop('horn', 'horn' + id, x, z, .5, kind === 'moto' ? 1.4 : 1, 60); }
  private tunes: Tune[] = [];
  /** เพลงยาว แต่งโน้ตทีละนิดตอนเปิดครั้งแรก เรียกทุกเฟรมเหมือน loop */
  song(k: number, key: string, x: number, z: number, vol: number, range: number): void { const c = this.ctx, n = 'l_tune' + k; if (!c || Math.hypot(x - this.x, z - this.z) > range + 8) return; if (!this.bufs.has(n)) { const t = (this.tunes[k] ??= new Tune(k)); if (!t.step(3)) return; const b = c.createBuffer(1, t.data.length, TR); b.getChannelData(0).set(t.data); this.bufs.set(n, b); delete this.tunes[k]; } this.loop('tune' + k, key, x, z, vol, 1, range); }
  stop(key: string): void { const l = this.loops.get(key); if (l) l.seen = 0; }
  quiet(): void { for (const l of this.loops.values()) l.seen = 0; }

  /** บรรยากาศรอบตัว หัวใจเต้น และกลองเตือนเมื่อโดนไล่ */
  tick(dt: number, e: { title: boolean; night: number; rain: number; indoor: boolean; hour: number; panic: number; hp: number; threat: number; play: boolean }): void {
    if (!this.ctx || this.ctx.state !== 'running') return; const in2 = e.indoor ? .35 : 1; if (e.title) this.hold('drone', 'l_drone', .3, 0, 1); else if (e.play) this.hold('drone', 'l_drone', clamp((e.night - .5) * .12 + e.panic * .0012, 0, .16), 0, .84);
    this.hold('wind', 'l_wind', (.045 + e.rain * .1) * in2, 0, 1); this.hold('rain', 'l_rain', clamp(e.rain * .42, 0, .4) * (e.indoor ? .5 : 1), 0, e.indoor ? .8 : 1); this.hold('night', 'l_night', clamp(e.night, 0, 1) * (1 - clamp(e.rain * 1.6, 0, 1)) * .075 * in2, 0, 1);
    if (e.play || e.title) { this.amb -= dt; if (this.amb < 0) { this.amb = 3 + Math.random() * 9; const p = Math.random() * 1.6 - .8, r = Math.random(); if (e.rain > .3) { if (r < .7) this.play('frog', .1 + Math.random() * .08, p, 0, .85 + Math.random() * .4); } else if (e.night > .5) { if (r < .12) this.play('gecko', .16, p); else if (r < .35) this.play('frog', .07, p, 0, .9 + Math.random() * .3); else if (r < .4) this.play('bark', .05, p, 0, .9, true); } else if (r < .55) this.play('chirp', .05 + Math.random() * .05, p, 0, .9 + Math.random() * .25); else if (r < .7) this.play('koel', .09, p); } }
    if (!e.play) { this.sweep(); return; } const need = e.hp < 32 || e.panic > 55; this.beat -= dt; if (need && this.beat <= 0) { const k = Math.max((32 - e.hp) / 32, (e.panic - 55) / 45); this.beat = 1.05 - k * .5; this.play('heart', .22 + k * .4); }
    this.drumT -= dt; if (e.threat > 2 && this.drumT <= 0) { this.drumT = e.threat > 7 ? .42 : .64; this.play('drum', clamp(.1 + e.threat * .02, .1, .32), 0, 0, Math.random() < .25 ? 1.3 : 1); } this.sweep();
  }
  private sweep(): void { const n = performance.now(), c = this.ctx!; for (const [k, l] of this.loops) { const a = n - l.seen; if (a > 260 && l.vol > 0) { l.vol = 0; l.g.gain.setTargetAtTime(0, c.currentTime, .12); } if (a > 1600) { try { l.s.stop(); } catch { /* หยุดไปแล้ว */ } l.s.disconnect(); l.g.disconnect(); l.p?.disconnect(); this.loops.delete(k); } } }
}
