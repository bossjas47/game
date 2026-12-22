/** เสียงคุยกันด้วยไมค์: มือถือต่อหากันตรง ๆ ด้วย WebRTC เสียงดังตามระยะในเกม กำแพงกั้นเสียงได้ และคุยข้ามเมืองได้ด้วยวิทยุสื่อสาร
 *  เซิร์ฟเวอร์เกมแค่ช่วยแนะนำให้สองเครื่องรู้จักกัน กับรับรู้ว่าพูดดังแค่ไหนเพื่อให้ซอมบี้ได้ยิน ตัวเสียงไม่ผ่านเซิร์ฟเวอร์เกม */
import { clamp } from '../shared/const';
import { PF, VO, type Ice, type PubP } from '../shared/net';
import type { App } from './main';

/** ข้อความต่อสายที่ฝากเซิร์ฟเวอร์ส่งต่อ: s หน้าเว็บผู้ส่ง y หน้าเว็บผู้รับ */
interface Sig { s: number; y: number; /** ชวนต่อ */ o?: string; /** ตอบรับ */ a?: string; /** ทางที่ต่อได้ */ c?: RTCIceCandidateInit[]; /** ขอให้ต่อใหม่ */ r?: number }
interface Peer {
  id: number; vs: number; pc: RTCPeerConnection; /** ฝ่ายเริ่มชวน (เลขผู้เล่นน้อยกว่า) */ first: boolean; tx: RTCRtpSender | null; /** กำลังส่งเสียงเราไปหาเขา */ live: boolean; ready: boolean; q: Promise<void>;
  /** ทางที่ต่อได้: รอส่ง และรอใช้ */ out: RTCIceCandidateInit[]; outT: number; wait: RTCIceCandidateInit[]; /** เวลาที่เริ่มพยายามต่อรอบนี้ */ t: number; tries: number; ok: boolean; /** ไม่มีใครใช้สายนี้ และเขาปิดการฟังไปแล้ว นับเป็นรอบ */ idle: number; deaf: number;
  stream?: MediaStream; el?: HTMLAudioElement; src?: MediaStreamAudioSourceNode; an?: AnalyserNode; buf?: Float32Array<ArrayBuffer>; near?: GainNode; lp?: BiquadFilterNode; pan?: StereoPannerNode; far?: GainNode; nodes: AudioNode[];
  /** ระดับเสียงที่เขาพูดอยู่ ความดังที่เราได้ยินตามระยะ และทางวิทยุ */ lv: number; hot: number; gain: number; wall: boolean; wallT: number; air: boolean; mute: boolean; zero: number; raw: boolean;
}
/** ระยะที่ได้ยินเสียงพูด: ปกติ และตอนย่อง (กระซิบ) */
const RANGE = 24, WHISPER = 9, FRESH = 3.5 * 3600_000;
const STUN: Ice[] = [{ urls: 'stun:stun.cloudflare.com:3478' }];
const apple = (): boolean => { const u = navigator.userAgent; return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && /Safari/.test(u) && !/Chrome|Chromium|Edg/.test(u)); };

/** ความดังที่ได้ยินตามระยะ 0–1: ชิดตัวเต็มเสียง แล้วค่อย ๆ เบาจนเงียบ คนพูดย่องอยู่เสียงไปไม่ไกล กำแพงกั้นเหลือครึ่งเดียว */
export const loud = (d: number, sneak = false, wall = false): number => { const R = sneak ? WHISPER : RANGE; return (d < 1.6 ? 1 : d >= R ? 0 : (1 - (d - 1.6) / (R - 1.6)) ** 1.6) * (wall ? .5 : 1); };
/** ใช้ Opus แบบประหยัด ช่วงที่เงียบแทบไม่ส่งข้อมูล */
export function tune(sdp: string): string {
  const m = /a=rtpmap:(\d+) opus\/48000[^\r\n]*/i.exec(sdp); if (!m) return sdp; const want = ['usedtx=1', 'useinbandfec=1', 'stereo=0', 'maxaveragebitrate=26000'], f = new RegExp(`a=fmtp:${m[1]} ([^\\r\\n]*)`), old = f.exec(sdp);
  if (!old) return sdp.replace(m[0], `${m[0]}\r\na=fmtp:${m[1]} ${want.join(';')}`); const keep = old[1].split(';').map(s => s.trim()).filter(s => s && !/^(usedtx|useinbandfec|stereo|maxaveragebitrate)=/.test(s)); return sdp.replace(old[0], `a=fmtp:${m[1]} ${[...keep, ...want].join(';')}`);
}
const opus = (t: RTCRtpTransceiver): void => { try { const c = RTCRtpReceiver.getCapabilities?.('audio')?.codecs.filter(q => /opus/i.test(q.mimeType)); if (c?.length) t.setCodecPreferences(c); } catch { /* เบราว์เซอร์เก่าใช้ค่าเดิมของมัน */ } };
const print = (s?: string): string => /a=fingerprint:(\S+ \S+)/.exec(s ?? '')?.[1] ?? '';
/** ปลายทางเปลี่ยนเป็นสายเส้นใหม่แล้ว (รหัสประจำสายไม่ตรงเดิม) */
const other = (p: Peer, sdp: string): boolean => { const o = print(p.pc.remoteDescription?.sdp); return !!o && o !== print(sdp); };
const rms = (a: AnalyserNode, b: Float32Array<ArrayBuffer>): number => { a.getFloatTimeDomainData(b); let s = 0; for (let i = 0; i < b.length; i++) s += b[i] * b[i]; return Math.sqrt(s / b.length); };

export class Voice {
  /** ผู้เล่นเปิดไมค์อยู่ กำลังรอสิทธิ์ใช้ไมค์ และกำลังส่งผ่านวิทยุ */ on = false; busy = false; tx = false;
  /** ความดังที่เราพูด: 0 เงียบ 1 กระซิบ 2 พูด 3 ตะโกน และค่าต่อเนื่องไว้วาดวงรอบปุ่ม */ level = 0; ring = 0;
  private sid = 1 + Math.floor(Math.random() * 65000); private peers = new Map<number, Peer>(); private muted = new Set<number>(); private told = new Set<number>();
  private mic?: MediaStream; private track?: MediaStreamTrack; private micSrc?: MediaStreamAudioSourceNode; private micAn?: AnalyserNode; private micBuf?: Float32Array<ArrayBuffer>; private offT = 0; private serial = 0;
  private ice: Ice[] = STUN; private iceAt = -Infinity; private iceWait: (() => void)[] = []; private said = -1; private bus?: GainNode; private hiss?: GainNode; private vol = 1;
  private timer = 0; private t2 = 0; private t3 = 0; private floor = .003; private usual = .07; private smooth = 0; private hold = 0; private sentT = 0; private sentL = 0; private peak = 0;
  constructor(private app: App) { document.addEventListener('visibilitychange', () => this.hide()); }

  // ───────── สถานะ ─────────
  /** ใช้ไม่ได้เพราะอะไร ว่าง = ใช้ได้ */
  get why(): string {
    if (this.app.local) return 'คุยด้วยเสียงได้เมื่อเล่นกับเพื่อน'; if (!window.isSecureContext) return 'ใช้ไมค์ได้เฉพาะลิงก์ที่ขึ้นต้นด้วย https'; return 'RTCPeerConnection' in window && typeof navigator.mediaDevices?.getUserMedia === 'function' ? '' : 'เบราว์เซอร์นี้ใช้ไมค์ไม่ได้ เปิดลิงก์นี้ใน Chrome หรือ Safari แทน';
  }
  private get hears(): boolean { return !this.app.local && this.app.set.hear && 'RTCPeerConnection' in window; }
  private get bits(): number { return (this.hears ? VO.hear : 0) | (this.on ? VO.mic : 0) | (this.on && this.tx ? VO.tx : 0); }
  /** วิทยุของเราเปิดเครื่องอยู่ */
  get radio(): boolean { return ((this.app.sim.pub?.vo ?? 0) & VO.radio) > 0; }
  /** เพื่อนคนนี้กำลังพูดและเราได้ยิน: 1 ใกล้ตัว 2 ทางวิทยุ */
  talking(id: number): number { const p = this.peers.get(id); return !p || p.hot <= 0 || p.mute ? 0 : p.air ? 2 : p.gain > .02 ? 1 : 0; }
  /** สภาพสายเสียงกับเพื่อน ใช้ในหน้าทีม */
  state(m: PubP): 'off' | 'mic' | 'wait' | 'mute' { if (!((m.vo ?? 0) & VO.mic)) return 'off'; if (this.muted.has(m.id)) return 'mute'; const p = this.peers.get(m.id); return !p || !p.ok ? 'wait' : 'mic'; }
  mute(id: number): void { if (!this.muted.delete(id)) this.muted.add(id); const p = this.peers.get(id); if (p) p.mute = this.muted.has(id); this.mix(); }

  // ───────── ไมค์ของเรา ─────────
  async toggle(): Promise<void> {
    const { hud, snd } = this.app; if (this.busy) return; if (this.on) { this.off(); hud.say('ปิดไมค์แล้ว', 'info'); snd.play('switch', .3); return; } if (this.why) { hud.say(this.why, 'warn'); snd.play('no', .4); return; }
    this.busy = true; const n = ++this.serial; try { if (!this.track || this.track.readyState !== 'live') await this.grab(); } catch (e) { this.busy = false; if (n === this.serial) { hud.say(this.excuse(e as Error), 'bad'); snd.play('no', .4); } return; } this.busy = false; if (n !== this.serial || this.app.state !== 'play') { this.free(); return; }
    this.on = true; clearTimeout(this.offT); this.track!.enabled = !document.hidden; this.session(true); this.announce(); this.sync(); this.route(); snd.play('ok', .4); hud.say(this.app.sim.dead ? 'เปิดไมค์แล้ว แต่คนตายพูดให้ใครได้ยินไม่ได้' : 'เปิดไมค์แล้ว เพื่อนที่อยู่ใกล้จะได้ยิน ซอมบี้ก็ได้ยินด้วย', 'good');
  }
  /** สลับพูดผ่านวิทยุ ถ้าไมค์ยังปิดอยู่จะเปิดให้ก่อน */
  async air(): Promise<void> { const { hud, snd } = this.app; if (!this.radio) { hud.say('ต้องมีวิทยุสื่อสารที่เปิดเครื่องอยู่', 'warn'); return; } if (!this.on) { await this.toggle(); if (!this.on) return; this.tx = true; } else this.tx = !this.tx; this.announce(); this.route(); snd.play(this.tx ? 'sq1' : 'sq0', .5); hud.say(this.tx ? 'กำลังส่งวิทยุ ทุกคนที่เปิดวิทยุได้ยินทั้งเมือง' : 'หยุดส่งวิทยุแล้ว', 'info'); }
  private async grab(): Promise<void> {
    this.free(); this.session(true); const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); this.mic = s; this.track = s.getAudioTracks()[0]; if (!this.track) throw new Error('no track');
    this.track.onended = () => { if (this.on) { this.off(); this.app.hud.say('ไมค์ถูกปิดจากเครื่อง แตะปุ่มไมค์เพื่อเปิดใหม่', 'warn'); } }; this.app.snd.unlock(); const c = this.app.snd.audio; if (c) { this.micSrc = c.createMediaStreamSource(s); this.micAn = c.createAnalyser(); this.micAn.fftSize = 2048; this.micBuf = new Float32Array(2048); this.micSrc.connect(this.micAn); }
  }
  private excuse(e: Error): string { return e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'ยังไม่ได้อนุญาตให้ใช้ไมค์ เปิดสิทธิ์ไมโครโฟนของเว็บนี้ในเบราว์เซอร์แล้วลองใหม่' : e.name === 'NotFoundError' ? 'เครื่องนี้ไม่มีไมโครโฟน' : e.name === 'NotReadableError' ? 'ไมค์ถูกแอปอื่นใช้อยู่ ปิดแอปนั้นก่อน' : 'เปิดไมค์ไม่สำเร็จ ลองใหม่อีกครั้ง'; }
  /** ปิดเสียงทันที แล้วคืนไมค์ให้เครื่องถ้าไม่เปิดใหม่ในไม่กี่วินาที จุดแจ้งเตือนว่าใช้ไมค์อยู่บนมือถือจะได้ดับ */
  off(): void { this.serial++; this.on = this.tx = false; this.level = this.ring = 0; if (this.track) this.track.enabled = false; this.route(); this.announce(); clearTimeout(this.offT); this.offT = window.setTimeout(() => { if (!this.on) this.free(); }, 8000); }
  private free(): void { for (const p of this.peers.values()) if (p.live) { p.live = false; void p.tx?.replaceTrack(null).catch(() => undefined); } this.micSrc?.disconnect(); this.micAn?.disconnect(); this.micSrc = this.micAn = undefined; if (this.track) this.track.onended = null; for (const t of this.mic?.getTracks() ?? []) t.stop(); this.mic = this.track = undefined; this.session(false); }
  /** iPhone: ขณะเปิดไมค์ให้เสียงออกลำโพงและไม่โดนสวิตช์เงียบปิด */
  private session(on: boolean): void { const a = (navigator as Navigator & { audioSession?: { type: string } }).audioSession; if (a) try { a.type = on ? 'play-and-record' : 'auto'; } catch { /* รุ่นเก่าตั้งไม่ได้ */ } }
  /** ออกจากหน้าเกมแล้วไม่แอบฟัง */
  private hide(): void { if (this.track) this.track.enabled = this.on && !document.hidden; if (document.hidden) this.level = this.ring = 0; }

  // ───────── คุยกับเซิร์ฟเวอร์ ─────────
  private send(m: object): void { this.app.link?.send(JSON.stringify(m)); }
  private announce(force = false): void { const v = this.bits; if (this.app.local || this.app.state !== 'play' || (!force && v === this.said)) return; this.said = v; this.send({ k: 'mic', v, s: this.sid }); }
  /** เข้าเมืองแล้ว หรือเพิ่งต่อเซิร์ฟเวอร์ใหม่ */
  enter(): void { if (this.app.local) return; this.timer ||= window.setInterval(this.tick, 80); this.announce(true); this.sync(); }
  /** เปลี่ยนการตั้งค่าฟังเสียงเพื่อน */
  tuneIn(): void { if (!this.hears) for (const p of [...this.peers.values()]) this.drop(p); this.announce(); this.sync(); }
  leave(): void { this.on = this.tx = false; this.serial++; clearTimeout(this.offT); clearInterval(this.timer); this.timer = 0; this.free(); for (const p of [...this.peers.values()]) this.drop(p); this.muted.clear(); this.told.clear(); this.said = -1; this.level = this.ring = 0; }
  servers(s: Ice[]): void { if (Array.isArray(s) && s.length) { this.ice = s; this.iceAt = s.length > 1 ? performance.now() : performance.now() - FRESH + 120_000; } for (const f of this.iceWait.splice(0)) f(); }
  /** รอที่อยู่เซิร์ฟเวอร์ช่วยต่อสาย ถ้าช้าเกินไปก็ต่อด้วยเท่าที่มี */
  private hosts(): Promise<void> { if (performance.now() - this.iceAt < FRESH) return Promise.resolve(); const first = !this.iceWait.length; return new Promise(r => { const t = setTimeout(() => { this.iceWait = this.iceWait.filter(f => f !== go); r(); }, 3000), go = (): void => { clearTimeout(t); r(); }; this.iceWait.push(go); if (first) this.send({ k: 'ice' }); }); }

  // ───────── ต่อสายกับเพื่อน ─────────
  /** ต่อกับทุกคนที่ควรต่อ: ต่อเมื่อมีอย่างน้อยหนึ่งฝ่ายเปิดไมค์ ไม่มีใครใช้ก็ไม่เปลืองเน็ต */
  sync(): void {
    const { app } = this, s = app.sim; if (app.state !== 'play' || app.local) return; for (const p of [...this.peers.values()]) { const m = s.pubs.get(p.id); if (!m || (m.vs && m.vs !== p.vs)) this.drop(p); }
    for (const m of s.mates()) {
      const v = m.vo ?? 0; if (!m.on || !m.vs || !(v & VO.hear) || !this.hears) continue; if (v & VO.mic && !this.on && !this.told.has(m.id)) { this.told.add(m.id); app.hud.say(`${m.name} เปิดไมค์แล้ว แตะรูปไมค์มุมขวาบนถ้าอยากคุยด้วย`, 'tip'); }
      if (!(v & VO.mic) && !this.on) continue; if (!this.peers.has(m.id) && s.id < m.id) { const p = this.make(m.id, m.vs, true); p.q = p.q.then(() => this.invite(p)); }
    }
  }
  private make(id: number, vs: number, first: boolean): Peer { const p: Peer = { id, vs, pc: null as unknown as RTCPeerConnection, first, tx: null, live: false, ready: false, q: Promise.resolve(), out: [], outT: 0, wait: [], t: performance.now(), tries: 0, ok: false, idle: 0, deaf: 0, nodes: [], lv: 0, hot: 0, gain: 0, wall: false, wallT: 0, air: false, mute: this.muted.has(id), zero: 0, raw: false }; this.peers.set(id, p); return p; }
  private has(p: Peer): boolean { return this.peers.get(p.id) === p; }
  private open(p: Peer): void {
    const pc = p.pc = new RTCPeerConnection({ iceServers: this.ice as RTCIceServer[], bundlePolicy: 'max-bundle' }); p.ready = true;
    pc.onicecandidate = e => { if (e.candidate) { p.out.push(e.candidate.toJSON()); if (!p.outT) p.outT = window.setTimeout(() => this.flush(p), 120); } else this.flush(p); };
    pc.ontrack = e => { p.stream = e.streams[0] ?? new MediaStream([e.track]); this.wire(p); };
    const st = (): void => { const c = pc.connectionState ?? pc.iceConnectionState; if (!this.has(p)) return; if (c === 'connected') { p.ok = true; p.tries = 0; this.route(); } else if (c === 'failed') { p.ok = false; this.retry(p); } else if (c === 'disconnected') { p.ok = false; p.t = performance.now() - 6000; } }; pc.onconnectionstatechange = st; if (!('connectionState' in pc)) (pc as RTCPeerConnection).oniceconnectionstatechange = st;
  }
  private flush(p: Peer): void { clearTimeout(p.outT); p.outT = 0; if (p.out.length && this.has(p)) this.sig(p, { c: p.out.splice(0) }); }
  private sig(p: Peer, d: Partial<Sig>): void { this.send({ k: 'rtc', to: p.id, d: { s: this.sid, y: p.vs, ...d } }); }
  private async invite(p: Peer, again = false): Promise<void> {
    try {
      await this.hosts(); if (!this.has(p)) return; if (!p.ready) { this.open(p); const t = p.pc.addTransceiver('audio', { direction: 'sendrecv' }); opus(t); p.tx = t.sender; } else if (again) { if (p.pc.signalingState !== 'stable') { this.redo(p); return; } p.pc.setConfiguration({ iceServers: this.ice as RTCIceServer[], bundlePolicy: 'max-bundle' }); }
      const o = await p.pc.createOffer(again ? { iceRestart: true } : undefined); await p.pc.setLocalDescription(o); if (this.has(p)) this.sig(p, { o: p.pc.localDescription!.sdp });
    } catch (e) { console.warn('เสียงคุย: ชวนต่อไม่สำเร็จ', e); }
  }
  /** ต่อใหม่: ฝ่ายเริ่มชวนใหม่ อีกฝ่ายส่งคำขอไป ลองซ้ำห่างขึ้นเรื่อย ๆ */
  private retry(p: Peer): void { p.tries++; p.t = performance.now(); p.ok = false; if (p.tries > 2 && p.tries % 3 === 0) { this.redo(p); return; } if (p.first) p.q = p.q.then(() => this.invite(p, p.ready)); else this.sig(p, { r: 1 }); }
  /** ทิ้งสายเดิมแล้วเริ่มใหม่ทั้งเส้น */
  private redo(p: Peer): void { const n = p.tries; if (!this.has(p)) return; if (!p.first) { this.sig(p, { r: 2 }); return; } this.drop(p); const q = this.make(p.id, p.vs, true); q.tries = n; q.q = q.q.then(() => this.invite(q)); }
  /** ข้อความต่อสายจากเพื่อน */
  signal(from: number, d: unknown): void {
    const m = d as Sig; if (!m || typeof m !== 'object' || m.y !== this.sid || !this.hears || this.app.state !== 'play') return; let p = this.peers.get(from); if (p && p.vs !== m.s) { this.drop(p); p = undefined; }
    if (m.r) { if (p?.first) { if (m.r === 2) this.redo(p); else if (performance.now() - p.t > 2500) this.retry(p); } return; }
    if (typeof m.o === 'string') {
      // เขาเริ่มสายใหม่ทั้งเส้น (รหัสประจำสายเปลี่ยน) ของเก่าใช้ต่อไม่ได้
      if (p?.ready && other(p, m.o)) { this.drop(p); p = undefined; } p ??= this.make(from, m.s, false); const q = p, o = m.o; q.t = performance.now();
      q.q = q.q.then(async () => { await this.hosts(); if (!this.has(q)) return; if (!q.ready) this.open(q); await q.pc.setRemoteDescription({ type: 'offer', sdp: tune(o) }); const t = q.pc.getTransceivers()[0]; if (t && !q.tx) { t.direction = 'sendrecv'; opus(t); q.tx = t.sender; } await q.pc.setLocalDescription(await q.pc.createAnswer()); if (this.has(q)) this.sig(q, { a: q.pc.localDescription!.sdp }); await this.use(q); this.route(); }).catch(e => { console.warn('เสียงคุย: ตอบรับไม่สำเร็จ', e); }); return;
    }
    if (!p) return; const q = p; if (typeof m.a === 'string') { const a = m.a; if (q.ready && other(q, a)) { this.redo(q); return; } q.q = q.q.then(async () => { if (!this.has(q) || q.pc?.signalingState !== 'have-local-offer') return; await q.pc.setRemoteDescription({ type: 'answer', sdp: tune(a) }); await this.use(q); this.route(); }).catch(e => { console.warn('เสียงคุย: ต่อสายไม่สำเร็จ', e); }); }
    if (Array.isArray(m.c)) { q.wait.push(...m.c.slice(0, 24)); q.q = q.q.then(() => this.use(q)); }
  }
  private async use(p: Peer): Promise<void> { if (!p.ready || !p.pc.remoteDescription || !this.has(p)) return; for (const c of p.wait.splice(0)) await p.pc.addIceCandidate(c).catch(() => undefined); }
  private drop(p: Peer): void { if (this.has(p)) this.peers.delete(p.id); clearTimeout(p.outT); for (const n of p.nodes) n.disconnect(); p.nodes = []; if (p.el) { p.el.pause(); p.el.srcObject = null; } if (p.pc) { p.pc.onicecandidate = p.pc.ontrack = p.pc.onconnectionstatechange = p.pc.oniceconnectionstatechange = null; p.pc.close(); } }

  // ───────── เสียงของเพื่อน ─────────
  private out(c: AudioContext): GainNode {
    if (this.bus) return this.bus; const g = c.createGain(), k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 4; k.attack.value = .005; k.release.value = .2; g.gain.value = this.vol; g.connect(k); k.connect(c.destination);
    // เสียงซ่าเบา ๆ ตอนมีคนพูดผ่านวิทยุ
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = c.createBufferSource(), f = c.createBiquadFilter(), h = c.createGain(); n.buffer = b; n.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .7; h.gain.value = 0; n.connect(f); f.connect(h); h.connect(g); n.start(); this.hiss = h; return (this.bus = g);
  }
  private wire(p: Peer): void {
    const c = this.app.snd.audio; if (!c || c.state !== 'running' || !p.stream || p.src) return; const out = this.out(c);
    // Chrome จะไม่ส่งเสียงเข้า Web Audio จนกว่าจะมี <audio> ถือสายไว้ด้วย
    if (!apple()) { p.el = new Audio(); p.el.muted = true; p.el.srcObject = p.stream; void p.el.play().catch(() => undefined); }
    const s = p.src = c.createMediaStreamSource(p.stream), a = p.an = c.createAnalyser(); a.fftSize = 512; p.buf = new Float32Array(512); const l = p.lp = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 18000; const g = p.near = c.createGain(); g.gain.value = 0; s.connect(a); s.connect(l); l.connect(g); if (c.createStereoPanner) { p.pan = c.createStereoPanner(); g.connect(p.pan); p.pan.connect(out); } else g.connect(out);
    const h = c.createBiquadFilter(), w = c.createBiquadFilter(), k = c.createWaveShaper(), r = p.far = c.createGain(); h.type = 'highpass'; h.frequency.value = 420; w.type = 'lowpass'; w.frequency.value = 2700; const v = new Float32Array(257); for (let i = 0; i < 257; i++) v[i] = Math.tanh((i / 128 - 1) * 3.2) * .8; k.curve = v; r.gain.value = 0; s.connect(h); h.connect(w); w.connect(k); k.connect(r); r.connect(out); p.nodes = [s, a, l, g, h, w, k, r, ...(p.pan ? [p.pan] : [])]; this.mix();
  }
  /** ระดับเสียงที่ได้ยินจากแต่ละคน */
  private mix(): void {
    const { app } = this, s = app.sim, c = app.snd.audio; if (!c) return; const now = c.currentTime, car = s.car; let air = 0;
    for (const p of this.peers.values()) {
      const r = s.pls.get(p.id), m = s.pubs.get(p.id), v = m?.vo ?? 0; let g = 0, pan = 0; if (r && m && !m.dead && v & VO.mic && !p.mute) {
        const d = Math.hypot(r.x - s.x, r.z - s.z), R = r.s.fl & PF.sneak ? WHISPER : RANGE; if (performance.now() > p.wallT) { p.wallT = performance.now() + 260; p.wall = d < R && d > .8 && !(car && r.s.veh === car.id) && !s.w.los(s.x, s.z, r.x, r.z); } g = loud(d, R === WHISPER, p.wall); if (car && r.s.veh === car.id) g = 1; pan = d > .8 ? app.snd.pan(r.x, r.z) * .8 : 0;
      } const by = !!(v & VO.tx) && this.radio && !p.mute && !m?.dead && g < .35; if (by !== p.air) { p.air = by; if (p.src && c.state === 'running') app.snd.play(by ? 'sq1' : 'sq0', .4); } if (by) air = Math.max(air, p.hot > 0 ? 1 : .4); p.gain = g; if (!p.near) continue;
      p.near.gain.setTargetAtTime(by ? 0 : g, now, .07); p.lp!.frequency.setTargetAtTime(p.wall ? 850 : 18000 - Math.min(1, 1 - g) * 11000, now, .1); if (p.pan) p.pan.pan.setTargetAtTime(pan, now, .08); p.far!.gain.setTargetAtTime(by ? .85 : 0, now, .03); if (p.raw && p.el) { const k = clamp((by ? .8 : g) * this.vol, 0, 1); p.el.muted = k < .01; p.el.volume = k; }
    } this.hiss?.gain.setTargetAtTime(air * .014, now, .05); if (this.bus && this.vol !== app.set.talk) { this.vol = app.set.talk; this.bus.gain.setTargetAtTime(this.vol, now, .05); }
  }

  // ───────── ทุก 80 มิลลิวินาที (ไม่ผูกกับเฟรมภาพ เครื่องที่ภาพหน่วงเสียงจะได้ไม่สะดุด) ─────────
  private tick = (): void => {
    if (this.app.state !== 'play' || (!this.on && !this.peers.size)) return; const now = performance.now(); this.listen(); this.meter(); this.mix(); if (now > this.t2) { this.t2 = now + 400; this.route(); } if (now > this.t3) { this.t3 = now + 1500; this.check(); }
  };
  /** วัดว่าเราพูดดังแค่ไหน เทียบกับเสียงพูดปกติของตัวเอง เพราะไมค์แต่ละเครื่องไวไม่เท่ากัน */
  private listen(): void {
    const { app } = this; if (!this.on || !this.micAn || document.hidden) { this.level = this.ring = 0; return; } const r = rms(this.micAn, this.micBuf!), now = performance.now(); this.floor = r < this.floor ? r * .5 + this.floor * .5 : Math.min(.03, this.floor * 1.004 + 2e-6); this.smooth += (r - this.smooth) * (r > this.smooth ? .6 : .2);
    if (r > Math.max(.011, this.floor * 3.2)) { this.hold = now + 320; this.usual = clamp(this.usual + (r - this.usual) * .015, .025, .16); } const talk = now < this.hold, s = this.smooth; this.level = !talk ? 0 : s > .1 && s > this.usual * 1.9 ? 3 : s < this.usual * .4 ? 1 : 2; this.ring = talk ? clamp(s * 5, .12, 1) : 0; this.peak = Math.max(this.peak, this.level);
    if (this.peak && !app.sim.dead && (now - this.sentT > 850 || (this.peak > this.sentL && now - this.sentT > 250))) { this.sentT = now; this.sentL = this.peak; this.send({ k: 'vox', l: this.peak }); this.peak = 0; } else if (!talk && now - this.sentT > 850) this.sentL = this.peak = 0;
  }
  private meter(): void {
    for (const p of this.peers.values()) {
      if (!p.src) { this.wire(p); continue; } const r = rms(p.an!, p.buf!); p.lv = r; p.hot = r > .008 ? .5 : p.hot - .09;
      // บางเครื่อง Web Audio ไม่ได้เสียงจากสาย ทั้งที่สายมีเสียงจริง ให้เล่นผ่าน <audio> ตรง ๆ แทน
      if (!p.raw && p.ok) { const l = r < 1e-5 ? p.pc.getReceivers()[0]?.getSynchronizationSources?.()[0]?.audioLevel ?? 0 : 0; p.zero = l > .01 ? p.zero + 1 : r > 1e-5 ? 0 : p.zero; if (p.zero > 25) { p.raw = true; p.el ??= new Audio(); p.el.srcObject = p.stream!; p.el.muted = false; void p.el.play().catch(() => undefined); } }
    }
  }
  /** ส่งเสียงไปเฉพาะคนที่ได้ยินได้ คนที่อยู่ไกลเกินไม่ต้องเปลืองเน็ต */
  private route(): void {
    const s = this.app.sim, me = s.pls.get(s.id), R = (me && me.s.fl & PF.sneak ? WHISPER : RANGE) + 3; for (const p of this.peers.values()) {
      if (!p.tx) continue; const r = s.pls.get(p.id), m = s.pubs.get(p.id), v = m?.vo ?? 0, want = this.on && !!this.track && !s.dead && !!m?.on && ((!!r && Math.hypot(r.x - s.x, r.z - s.z) < R + (p.live ? 3 : 0)) || (this.tx && this.radio && (v & VO.radio) > 0) || !!m?.dead); if (want === p.live) continue; p.live = want; void p.tx.replaceTrack(want ? this.track! : null).catch(() => { p.live = !want; });
    }
  }
  /** สายที่ต่อไม่ติดนานเกินไปให้ลองใหม่ สายที่ไม่มีใครใช้แล้วให้วาง */
  private check(): void {
    const now = performance.now(), s = this.app.sim; this.sync(); for (const p of [...this.peers.values()]) { const m = s.pubs.get(p.id), used = !!m?.on && (this.on || ((m.vo ?? 0) & VO.mic) > 0); p.idle = used ? 0 : p.idle + 1; p.deaf = m?.on && !((m.vo ?? 0) & VO.hear) ? p.deaf + 1 : 0; if (p.idle > (m?.on ? 60 : 10) || p.deaf > 3) { this.drop(p); continue; } if (!p.ok && used && now - p.t > Math.min(40000, 11000 + p.tries * 5000)) this.retry(p); }
    if (this.tx && !this.radio) { this.tx = false; this.announce(); }
  }
}
