/** จุดรวมของเกมฝั่งผู้เล่น: ต่อห้อง โหลดภาพ อ่านปุ่ม และวาดทุกเฟรม */
import { kickOf } from '../shared/aim';
import { armBad } from '../shared/body';
import { ACT, MAP, angDiff, angTo, clamp } from '../shared/const';
import { OBJS, OT, footprint } from '../shared/defs';
import { count } from '../shared/inv';
import { T, def, type Gun, type Item, type Melee } from '../shared/items';
import { VF, type S2C } from '../shared/net';
import { mul } from '../shared/perks';
import { PROFS, type Build } from '../shared/recipes';
import { SIG } from '../shared/sig';
import { buildOf, buildWhy } from '../shared/state';
import { NPC0 } from '../shared/story';
import { edgeKey } from '../shared/world';
import { lookOf } from '../shared/farm';
import { ZS, ZT } from '../shared/zombies';
import { makeIcons, ui } from './icons';
import { Input, type Aim } from './input';
import { offline, online, store, type Ev, type Link } from './link';
import { HomeUi } from './home';
import { MovesUi } from './ui/moves';
import { GearUi } from './gear/ui';
import { emptied, perform, primary, type Target } from './near';
import { loadArt, type Art } from './render/models';
import { QUALITY, View, type Quality } from './render/view';
import { surf } from './render/sea';
import { Scene } from './scene';
import { Sound } from './sound';
import { Voice } from './voice';
import { $, clock, cls, el, esc } from './ui/dom';
import { BookUi } from './ui/book';
import { GangUi, nearest } from './ui/gang';
import { ShopUi } from './ui/shop';
import { FunUi } from './ui/play';
import { Hud } from './ui/hud';
import { Menu, code } from './ui/menu';
import { Panels } from './ui/panels';
import { Photo } from './ui/photo';
import { Zones } from './ui/zone';
import { Sim, type RZ } from './world';

export interface Settings { gfx: string; fps: number; vol: number; sens: number; ui: number; /** ความสว่าง */ lum: number; swap: boolean; vib: boolean; /** ความดังเสียงเพื่อนที่คุยผ่านไมค์ */ talk: number; /** ฟังเสียงเพื่อน */ hear: boolean }
export interface Placing { b: Build; r: number; at: [number, number] | null; x: number; z: number; e: number; why: string; /** วางไปแล้วอย่างน้อยหนึ่งชิ้น */ done?: boolean }
/** งานแต่งบ้าน: ชิ้นที่กำลังย้าย ของในกระเป๋าที่จะวาง ลายหรือด้านของสิ่งที่ทำ และช่องหรือผนังที่จะโดน */
export interface Placing { mv?: number; u?: number; v?: number; l?: number[] }
type Cont = Extract<S2C, { k: 'cont' }>;
/** รัศมีของวงที่โชว์ตอนเล็งขว้าง */ const RING: Record<string, number> = { fire: 2.4, blast: 5 };
const FIST = def(T('fist')).melee!, TIERS = ['low', 'phone', 'medium', 'high'];
/** ของใหม่เรียงตามเวลา เติมต่อท้ายเท่านั้น */
const NEWS = ['ปรับกติกาเมืองเองได้แล้ว ที่หน้า ทีม', 'ตั้งเป้าหมายของทีมเอง แตะบรรทัดใต้นาฬิกา', 'ถ่ายรูปกับเพื่อนได้ ที่หน้า ทีม', 'ย้ายเครื่องเรือน มุงหลังคา ทาสีบ้านได้ ที่หน้า ก่อสร้าง', 'ทำนา เลี้ยงไก่ ตากปลา ดองผักได้แล้ว', 'รถพุ่มพวงแวะมาทุกสองวัน ฟังเสียงเพลงไว้', 'ประลอง แข่งรถ เตะบอลกับเพื่อน ที่หน้า ทีม'];
NEWS.push('หลบได้แล้ว กดปุ่มตีค้างเพื่อตีหนัก โดนจับให้ดิ้นรัว ๆ', 'ทางหลวงฝั่งตะวันออกเปิดแล้ว ไปต่อถึงตัวจังหวัดได้', 'ยึดเมืองคืนทีละย่านได้ เผารังแล้วปิดทางเข้า ดูที่หน้า เป้าหมาย', 'เลือกความสามารถพิเศษได้ที่หน้า ร่างกาย และมีตู้เซฟกับห้องล็อกให้ลองเปิด',
  'ขับรถลงใต้ถึงทะเลได้แล้ว มีรีสอร์ต หมู่บ้านประมง และเรือจอดที่ท่า', 'แล่นเรือไปได้สามเกาะ เกาะดง เกาะประภาคาร และเกาะร้าง', 'รอบตัวจังหวัดมีเหมืองหิน ถ้ำ หมู่บ้านกลางทุ่ง และสนามบินร้างให้ค้น');
NEWS.push('มีจักรยานและรถเข็นจอดอยู่ในเมือง ขี่หรือเข็นไปขนของได้เลย', 'ของใช้ใหม่ 16 อย่าง หาได้ตามตู้ ดูวิธีใช้ที่หน้า วิธีเล่น', 'เพื่อนล้มกลางวง ใช้เปลหามพาออกมาก่อนได้แล้ว', 'เจอลายแทงแล้วพกจอบหรือพลั่วไปขุดหาของได้');
const params = new URLSearchParams(location.search), dev = params.has('dev');

export class App {
  state: 'title' | 'lobby' | 'play' = 'title'; room = ''; demo = !!document.querySelector('meta[name=demo]'); set: Settings; snd = new Sound(); sim: Sim; view?: View; scene?: Scene; input: Input; hud: Hud; panels: Panels; menu: Menu; voice: Voice; link?: Link; zones = new Zones();
  cont: Cont | null = null; placing: Placing | null = null; lastCool = 1; watch = false; private art?: Art; private artP?: Promise<Art>; private artK = 0; private canvas = $<HTMLCanvasElement>('#c'); private aim = { on: false, a: 0, gun: false }; private stay = 0; private stayT = 0; private free = true; private pushT = 0; private was: Sim['job'] = null; private chase = 0; private snap = true; private grow = 0; private last = 0; private tries = 0; private retry = 0; private pingT = 0; private info?: Extract<S2C, { k: 'room' }>; private icons = false; private serial = 0; private dry = 0; private wake?: { release(): Promise<void> };
  /** สมุดสถิติ */ book = new BookUi(this);
  /** กลุ่มโจร */ gang = new GangUi(this);
  /** ถ่ายรูป */ photo: Photo;
  /** รถพุ่มพวง */ shop = new ShopUi(this);
  /** กิจกรรมกับเพื่อน */ fun = new FunUi(this);
  /** แต่งบ้าน */ deco = new HomeUi(this);
  /** หลบ ง้างตีหนัก และดิ้นหลุด */ moves = new MovesUi(this, { arm: () => this.arm, target: r => this.target(r), attack: (a, z) => this.attack(a, z), busy: t => this.busyCool(t), chase: t => { this.chase = t; } });
  /** ไอเทมใช้งาน 16 อย่าง */ gear = new GearUi(this);
  constructor() {
    const d: Settings = { gfx: 'auto', fps: 0, vol: .8, sens: 1, ui: 1, lum: 1, swap: false, vib: true, talk: 1, hear: true }; this.set = { ...d, ...store.get<Partial<Settings>>('set', {}) }; if (params.get('q')) this.set.gfx = params.get('q')!;
    this.sim = new Sim(q => this.link?.send(q), { msg: m => this.msg(m), ready: f => this.ready(f), world: () => { if (this.view) { this.view.setWorld(this.sim.w); this.scene!.reset(); } }, item: () => { if (this.scene) this.scene.itemsDirty = true; }, obj: (x, z) => this.view?.terrain.dirtyObj(x, z), crop: id => this.crop(id), edge: (e, from, to, k) => { const o = this.view?.terrain; if (!o) return; const kind = this.sim.w.getK(e); o.dirtyEdge(e, Sim.open(kind, from), Sim.open(kind, to)); if (k !== kind) { const i = e >> 1; o.dirtyObj(i % MAP, Math.floor(i / MAP)); } } });
    this.sim.onHome = (m, r) => this.view?.terrain.redo(r, m.k === 'home' || m.k === 'note' || (m.k === 'objm' && this.sim.w.notes.has(m.o[0])));
    this.voice = new Voice(this); const h = $('#ui'); this.hud = new Hud(this, h); this.panels = new Panels(this, h); this.menu = new Menu(this, h); this.input = new Input(this.hud.pad, { active: () => this.state === 'play' && !this.menu.page, down: k => this.key(k), up: k => { if (k === 'KeyH') this.input.horn = false; }, fire: a => this.release(a), tap: (x, y) => { if (!this.photo.on) this.tap(x, y); }, hold: (x, y) => { if (!this.photo.on) this.mark(x, y); } }, () => this.view); this.input.bindAttack(this.hud.atk); this.photo = new Photo(this, h); this.apply();
    addEventListener('resize', () => this.size()); visualViewport?.addEventListener('resize', () => this.size()); document.addEventListener('visibilitychange', () => this.visible()); for (const n of ['pointerdown', 'touchend', 'click']) addEventListener(n, () => this.snd.unlock(), { passive: true }); addEventListener('pageshow', () => this.size()); addEventListener('focusout', () => setTimeout(() => { scrollTo(0, 0); h.scrollTop = 0; }, 80)); // แป้นพิมพ์บนจอดันหน้าเลื่อน ปิดแล้วต้องกลับที่เดิม
    this.menu.go('title'); this.load().catch(() => undefined); const c = code(params.get('room') ?? ''); if (c && !this.demo) void this.enter(c); else if (params.has('solo')) void this.solo(); requestAnimationFrame(this.loop);
  }

  // ───────── คุณภาพภาพ ─────────
  /** ระดับภาพที่เหมาะกับเครื่องนี้ */
  private guess(): string {
    const n = navigator as Navigator & { deviceMemory?: number }, t = matchMedia('(pointer: coarse)').matches || n.maxTouchPoints > 1, small = Math.min(screen.width, screen.height) < 600, apple = /iPhone|iPad|Macintosh/.test(n.userAgent); const old = store.get('tier', ''); if (TIERS.includes(old)) return old; if (t && small) return !apple && ((n.deviceMemory ?? 8) <= 3 || (n.hardwareConcurrency ?? 8) <= 4) ? 'low' : 'phone'; return t && !apple ? 'phone' : 'medium';
  }
  tier = ''; get q(): Quality { this.tier ||= this.set.gfx === 'auto' ? this.guess() : TIERS.includes(this.set.gfx) ? this.set.gfx : 'phone'; return QUALITY[this.tier]; }
  private load(): Promise<Art> { return (this.artP ??= loadArt(this.q.tex, this.q.lite ? 2 : 4, (d, n) => { this.artK = d / n; this.menu.progress(this.artK); }).then(a => (this.art = a), e => { this.artP = undefined; throw e; })); }
  private mount(): void {
    if (this.view) return; this.view = new View(this.canvas, this.sim.w, this.q, this.art!); this.scene = new Scene(this.view, this.sim, this.snd); this.size(); if (!this.icons) { this.icons = true; makeIcons(this.view.r); } if (this.input.touch) this.view.zoom = this.view.zoomTo = 19; this.view.bright = this.set.lum;
  }
  private size(): void { const r = document.documentElement.style; r.setProperty('--vh', innerHeight + 'px'); this.view?.resize(); this.shift(); if (this.panels.cur === 'map') this.panels.dirty(); }
  /** เลื่อนกล้องให้ตัวละครอยู่กลางพื้นที่ว่างข้างแผงเมนู */
  shift(): void { const v = this.view, p = this.menu?.page, open = !!this.panels?.cur || p === 'lobby'; if (this.hud) cls(this.hud.root, 'pan', !!this.panels?.cur); if (!v) return; const wide = innerWidth > innerHeight; v.offX = open && wide ? .29 : 0; v.offY = open && !wide ? .3 : 0; if (p === 'lobby') { v.offX = wide ? .28 : 0; v.offY = wide ? -.02 : .3; }  }
  private apply(): void { const r = document.documentElement; r.style.setProperty('--k', String(this.set.ui)); cls(r, 'swap', this.set.swap); cls(r, 'touch', this.input.touch); this.input.swap = this.set.swap; this.input.sens = this.set.sens; this.snd.vol = this.set.vol; if (this.view) this.view.bright = this.set.lum; }
  private quality(t: string): void { if (t === this.tier) return; this.tier = t; if (this.view) this.view.setQuality(QUALITY[t]); this.ceil = 1; this.settle = 2; }
  setInput(i: HTMLInputElement): void { const S = this.set as unknown as Record<string, unknown>; if (i.dataset.r) S[i.dataset.r] = +i.value; else if (i.dataset.k) S[i.dataset.k] = i.checked; else return; store.set('set', this.set); this.apply(); if (i.dataset.r === 'vol') this.snd.play('tap', .5); if (i.dataset.k === 'hear') this.voice.tuneIn(); }
  /** ปุ่มในหน้าตั้งค่า คืน true ถ้าต้องวาดหน้าใหม่ */
  setClick(g: HTMLElement): boolean {
    const b = g.closest<HTMLElement>('[data-s]'); if (b) { const k = b.dataset.s!; (this.set as unknown as Record<string, unknown>)[k] = JSON.parse(b.dataset.v!); store.set('set', this.set); if (k === 'gfx') { store.del('tier'); this.quality(this.set.gfx === 'auto' ? this.guess() : this.set.gfx); if (this.view) { this.view.adapt = 1; this.view.resize(); } } if (k === 'fps') this.half = this.set.fps === 30; this.apply(); return true; }
    if (g.closest('[data-full]')) { this.full(true); return false; } if (g.closest('[data-how]')) { this.panels.close(); this.menu.help(); return false; } const l = g.closest<HTMLElement>('[data-leave]'); if (l) { if (l.dataset.sure) this.home(); else { l.dataset.sure = '1'; l.lastChild!.textContent = ' แตะอีกครั้งเพื่อออก'; } } return false;
  }
  full(toggle = false): void { const d = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void }, r = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }; try { if (d.fullscreenElement ?? d.webkitFullscreenElement) { if (toggle) void (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.()); return; } if (r.requestFullscreen) r.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined); else if (r.webkitRequestFullscreen) r.webkitRequestFullscreen(); else if (toggle) this.hud.say('iPhone: กดแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม” จะเปิดแบบเต็มจอ', 'info'); } catch { /* บางเครื่องไม่รองรับ */ } }
  stat(): string { const v = this.view; return `${Math.round(this.fps)} เฟรม/วินาที · ภาพ${this.q.n} ${v ? Math.round(v.r.getPixelRatio() * 100) + '%' : ''}${this.local ? '' : ` · ปิง ${this.sim.ping} ms`}`; }

  // ───────── เข้าและออกห้อง ─────────
  get local(): boolean { return !!this.link?.local || this.room === 'SOLO'; }
  get panel(): string { return this.panels.cur ?? ''; }
  token(): { id: number; name: string; token: string } | null { return store.get('tok.' + this.room, null); }
  async enter(c: string): Promise<void> { this.drop(); this.room = c; this.state = 'lobby'; this.menu.go('load', `กำลังเข้าห้อง ${c}`); this.menu.progress(this.artK); try { history.replaceState(null, '', '?room=' + c); } catch { /* */ } this.connect(); }
  async solo(fresh = false): Promise<void> {
    this.drop(); if (fresh) { store.del('read.SOLO'); store.del('solo'); store.del('tok.SOLO'); store.del('soloseed'); } this.room = 'SOLO'; this.state = 'lobby'; this.menu.go('load', 'กำลังสร้างเมือง'); this.menu.progress(this.artK); const n = this.serial; await new Promise(r => setTimeout(r, 60)); if (n !== this.serial) return; let seed = store.get('soloseed', 0); if (!seed) { seed = 1 + Math.floor(Math.random() * 1e6); store.set('soloseed', seed); } this.link = offline(this.ev(), seed, 'solo');
  }
  private ev(): Ev { const n = this.serial; return { open: () => undefined, msg: m => { if (n === this.serial) this.sim.msg(m); }, snap: s => { if (n === this.serial) this.sim.snap(s); }, close: () => { if (n === this.serial) this.lost(); } }; }
  private connect(): void { this.serial++; clearTimeout(this.retry); this.link?.close(); this.link = online(this.room, this.ev()); }
  private lost(): void {
    this.link = undefined; if (this.state === 'title') return; if (!this.info && this.tries > 1) { this.tries = 0; this.drop(); this.state = 'title'; this.menu.go('title', 'ต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); return; }
    this.hud.net('สัญญาณหลุด กำลังต่อใหม่…'); this.input.clear(); const w = Math.min(8000, 500 * 2 ** this.tries++); clearTimeout(this.retry); this.retry = window.setTimeout(() => this.connect(), w);
  }
  private drop(): void { this.photo.close(); this.gear.clear(); this.sim.kit.clear(); this.serial++; clearTimeout(this.retry); this.link?.close(); this.link = undefined; this.tries = 0; this.info = undefined; this.cont = null; this.placing = null; this.watch = false; this.sim.on = false; this.sim.dead = false; this.sim.pls.clear(); this.sim.zeds.clear(); this.sim.job = null; this.panels.close(); this.panels.chat = []; this.hud.clear(); this.hud.net(''); this.hud.show(false); emptied.clear(); this.snd.quiet(); this.scene?.ghost(null); this.scene?.guide(null); this.voice.leave(); }
  home(): void { this.drop(); this.state = 'title'; try { history.replaceState(null, '', location.pathname); } catch { /* */ } this.menu.go('title'); void this.wake?.release().catch(() => undefined); }
  join(take = 0): void { const t = this.token(), m = this.menu; this.full(); this.link?.send(JSON.stringify({ k: 'join', v: SIG, token: take ? undefined : t?.token, take, name: m.me.name, prof: m.me.prof, look: m.me.look, opts: m.opts })); this.snd.play('ok', .5); }
  /** openExternalBrowser ทำให้ลิงก์ที่ส่งในไลน์เปิดในเบราว์เซอร์จริง (เต็มจอได้ และจำตัวละครเดิม) แอปอื่นไม่สนใจค่านี้ */
  async invite(): Promise<void> { const u = new URL(location.href); u.search = `?room=${this.room}&openExternalBrowser=1`; u.hash = ''; const say = (t: string): void => { if (this.state === 'play') this.hud.say(t, 'good'); else this.menu.say(t); }; try { if (navigator.share && this.input.touch) { await navigator.share({ title: 'อำเภอร้าง', text: `มาเอาชีวิตรอดด้วยกัน ห้อง ${this.room}`, url: u.href }); return; } } catch (e) { if ((e as Error).name === 'AbortError') return; } try { await navigator.clipboard.writeText(u.href); say('คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย'); } catch { say('ลิงก์ห้อง: ' + u.href); } }
  private crop(id: number): void { const t = this.view?.terrain, o = this.sim.w.objs.get(id), c = lookOf(this.sim.os.get(id)), had = t?.crops.get(id); if (!t) return; if (!c || !o) { if (t.crops.delete(id) && o) t.dirtyObj(o.x, o.z); return; } const g = c.g; if (had && had.k === c.k && had.g === g) return; t.crops.set(id, { k: c.k, g }); t.dirtyObj(o.x, o.z); }
  /** เข้าเมืองสำเร็จ */
  private ready(first: boolean): void {
    if (first) this.zones.reset();
    this.book.reset(); this.gear.clear();
    const s = this.sim, v = this.view!; store.set('tok.' + this.room, { id: s.id, name: s.pub?.name ?? '', token: s.token }); if (!this.local) store.set('rooms', [this.room, ...store.get<string[]>('rooms', []).filter(q => q !== this.room)].slice(0, 6)); this.tries = 0; this.hud.net(''); v.terrain.crops.clear(); for (const [id, o] of s.os) if (o.crop) v.terrain.crops.set(id, { k: o.crop.k, g: o.crop.g >= 1 ? 1 : Math.floor(o.crop.g * 5) / 5 }); v.terrain.refresh(); this.scene!.reset(); this.snap = true; this.state = 'play'; this.settle = 3; this.hud.show(true); emptied.clear(); this.voice.enter();
    if (first) { this.input.clear(); this.input.sneak = false; v.pitch = .93; v.yaw = v.yawTo = Math.PI / 4; v.zoom = v.zoomTo = this.input.touch ? 19 : 26; this.menu.go(s.dead ? 'dead' : ''); void this.art?.rest(); this.awake(); if (!store.get('seen', 0)) { store.set('seen', 1); this.tips(); } else if (store.get('news', 0) < NEWS.length) this.news(); store.set('news', NEWS.length); }
    for (const k of s.os.keys()) this.crop(k);
  }
  /** ของใหม่ตั้งแต่ครั้งก่อนที่เล่น ขึ้นทีละบรรทัด ไม่เกินสี่เรื่องล่าสุด */
  private news(): void { NEWS.slice(Math.max(store.get('news', 0), NEWS.length - 4)).forEach((t, i) => setTimeout(() => { if (this.state === 'play' && !this.sim.dead) this.hud.say('ใหม่: ' + t, 'good'); }, 2500 + i * 5500)); }
  private tips(): void { const tale = this.sim.opt.story, L = this.input.touch ? ['ลากนิ้วซ้ายเพื่อเดิน ลากจนสุดวงเพื่อวิ่ง', 'เข้าใกล้ตู้ ประตู หรือของ แล้วแตะปุ่มที่ขึ้นมา', 'แตะปุ่มใหญ่ทางขวาเพื่อตี ลากเพื่อเล็งเอง', 'กดปุ่มตีค้างจนวงเต็มคือตีหนัก ซอมบี้เงื้อแขนให้แตะ หลบ', tale ? 'ประกายจาง ๆ บนพื้นคือจดหมาย แตะเป้าหมายใต้นาฬิกาเพื่อดูภารกิจ' : 'อยากทำอะไรก็ได้ ปรับกติกาเมืองได้ที่หน้า ทีม'] : ['WASD เดิน · Shift วิ่ง · E โต้ตอบ', 'คลิกซ้ายตี · Space ผลัก · Tab เปิดกระเป๋า', 'X หลบ · คลิกซ้ายค้างจนวงเต็มคือตีหนัก', tale ? 'ประกายจาง ๆ บนพื้นคือจดหมาย · L เปิดภารกิจ' : 'เมืองนี้อยากทำอะไรก็ได้ · L ตั้งเป้าหมาย · ปรับกติกาเมืองได้ที่หน้า ทีม']; L.forEach((t, i) => setTimeout(() => { if (this.state === 'play') this.hud.say(t, 'tip'); }, 1500 + i * 5200)); }
  private awake(): void { const w = (navigator as Navigator & { wakeLock?: { request(t: string): Promise<{ release(): Promise<void> }> } }).wakeLock; if (w && !document.hidden) w.request('screen').then(l => { this.wake = l; }, () => undefined); }
  private visible(): void { const h = document.hidden; this.snd.suspend(h); this.input.clear(); this.last = 0; if (h || this.state === 'title') return; this.settle = 2; this.awake(); if (!this.local && (!this.link || performance.now() - this.link.last > 4000)) { this.tries = 0; this.connect(); } }

  /** เซิร์ฟเวอร์เป็นรุ่นใหม่กว่าหน้านี้ (อัปเดตเกมตอนเปิดค้างอยู่): โหลดหน้าใหม่ให้เอง แล้วพากลับเข้าเมืองเดิม */
  private stale(v?: number): boolean {
    const k = 'dr.reload', S = sessionStorage; let n = 0; try { const o = JSON.parse(S.getItem(k) ?? '[0,0]') as [number, number]; n = Date.now() - o[1] < 90_000 ? o[0] : 0; } catch { /* เริ่มนับใหม่ */ } if (v === undefined || v === SIG || this.local) return false; const play = this.state === 'play'; this.drop(); this.state = 'title'; if (n >= 8) { this.menu.go('title', 'เกมอัปเดตแล้ว ปิดหน้านี้แล้วเปิดลิงก์ใหม่'); return true; }
    this.menu.go('load', 'เกมมีรุ่นใหม่ กำลังอัปเดต…'); try { S.setItem(k, JSON.stringify([n + 1, Date.now()])); if (play) S.setItem('dr.auto', this.room); } catch { /* โหมดส่วนตัว */ } setTimeout(() => location.reload(), n ? 5000 : 400); return true;
  }
  // ───────── ข้อความจากเซิร์ฟเวอร์ ─────────
  private msg(m: S2C): void {
    this.moves.msg(m); this.gear.msg(m);
    const { hud, snd, panels, menu, sim } = this; switch (m.k) {
      case 'room': if (this.stale(m.v)) return; this.info = m; if (m.again) { panels.forget(); this.voice.leave(); this.state = 'lobby'; hud.show(false); panels.close(); hud.clear(); store.del('tok.' + this.room); } if (this.state === 'play') { const t = this.token(); if (t) this.link?.send(JSON.stringify({ k: 'join', v: SIG, token: t.token, name: menu.me.name, prof: menu.me.prof, look: menu.me.look })); else this.state = 'lobby'; return; } void this.lobby(m); break;
      case 'out': this.drop(); this.state = 'title'; menu.go('title', 'ตัวละครนี้กำลังเล่นอยู่อีกหน้าหนึ่งหรืออีกเครื่อง ถ้าจะเล่นที่หน้านี้ แตะห้องเดิมแล้วเข้าเมือง'); break;
      case 'err': if (this.state === 'play') hud.say(m.m, 'bad'); else menu.fail(m.m); break; case 'fx': this.scene?.event(m); if (m.t === 'hurt' && m.p === sim.id && this.set.vib) navigator.vibrate?.(60); break; case 'heli': this.scene?.helicopter(m); break;
      case 'chat': if (m.id >= NPC0 && !m.sys) { if (!hud.speak(m.id, m.m)) hud.say(m.m, 'chat', m.n); snd.play('msg', .16); break; } hud.say(m.m, m.sys ?? 'chat', m.n); panels.chat.push({ n: m.n, m: m.m, id: m.id }); if (panels.chat.length > 60) panels.chat.shift(); snd.play('msg', .35); panels.dirty(); break; case 'ping': hud.ping(m.id, m.x, m.z, m.t); if (m.t < 10) snd.play('ping', .5); if (m.t < 8 && m.id !== sim.id) hud.say('ปักหมุดไว้', 'dim', sim.pubs.get(m.id)?.name ?? ''); break; case 'doc': panels.read(m.i); snd.play('page', .5); break;
      case 'msg': hud.say(m.m, m.c ?? 'info'); if (m.c === 'bad') snd.play('no', .3); break; case 'big': hud.big(m.m, m.s, m.c ?? ''); snd.play(m.c === 'bad' ? 'stinger' : 'gong', .6); break; case 'mk': hud.hit(m.b); if (m.b === 2) this.sim.heat(); break;
      case 'fresh': for (const id of m.o) emptied.delete('o' + id); break;
      case 'cont': if (!m.items) { this.cont = null; if (panels.cur === 'bag') panels.close(); break; } { const same = this.cont?.c === m.c; this.cont = m; const k = m.c; if (m.items.length) emptied.delete(k); else emptied.add(k); if (!same) panels.open('bag'); else panels.dirty(); } break;
      case 'dead': panels.close(); this.placing = null; this.input.clear(); this.watch = false; setTimeout(() => { if (sim.dead) menu.die(m); }, 1600); break; case 'end': panels.close(); setTimeout(() => { if (sim.q.done && this.state === 'play') menu.end(m); }, 2500); break; case 'tp': this.snap = true; this.watch = false; if (menu.page === 'dead') menu.go(''); break;
      case 'p': this.voice.sync(); if (panels.cur) panels.dirty(); break; case 'rtc': this.voice.signal(m.from, m.d); break; case 'ice': this.voice.servers(m.s); break;
      case 'morn': case 'book': this.book.msg(m); break; case 'opt': panels.ruled(); break; case 'board': panels.boarded(); break;
      case 'shop': this.shop.msg(m); break;
      case 'fun': this.fun.msg(); break;
      case 'act0': if (m.ok) snd.play('ok', .22); break; case 'q': panels.dirty(); if (!m.q.done && menu.page === 'end') { this.input.clear(); menu.go(''); } break; default: if (panels.cur) panels.dirty();
    }
  }
  private async lobby(m: Extract<S2C, { k: 'room' }>): Promise<void> {
    const n = this.serial; try { await this.load(); } catch { if (n === this.serial) { this.drop(); this.state = 'title'; this.menu.go('title', 'โหลดโมเดลไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); } return; } if (n !== this.serial || this.state !== 'lobby') return; try { this.mount(); } catch (e) { console.error(e); this.drop(); this.state = 'title'; this.menu.go('title', 'เบราว์เซอร์นี้เปิดกราฟิก WebGL2 ไม่ได้ ลองอัปเดตเบราว์เซอร์'); return; }
    this.hud.net(''); this.tries = 0; this.menu.room(m); if (this.menu.page !== 'lobby') { this.snap = true; this.menu.go('lobby'); } try { if (sessionStorage.getItem('dr.auto') === this.room) { sessionStorage.removeItem('dr.auto'); if (this.token()) this.join(); } } catch { /* โหมดส่วนตัว */ }
  }

  // ───────── คำสั่งจากปุ่ม ─────────
  press(a: string): void {
    if (a.startsWith('fun:')) { this.fun.press(a); return; }
    if (this.deco.press(a)) return;
    if (this.gear.press(a) || this.moves.press(a)) return;
    const { sim: s, panels: p, snd } = this; switch (a) {
      case 'map': case 'team': case 'set': case 'bag': case 'craft': case 'body': case 'build': case 'quest': case 'more': p.toggle(a); return; case 'cancel': s.cmd({ k: 'cancel' }); s.job = null; return; case 'wake': s.cmd({ k: 'wake' }); return; case 'swap': this.hud.swap(); return; case 'respawn': this.menu.go('dead'); return; case 'next': this.next(); return;
      case 'book': this.book.open(); return; case 'photo': this.photo.open(); return;
      case 'mic': void this.voice.toggle(); return; case 'air': void this.voice.air(); return;
      case 'kick': this.shove(); return; case 'reload': this.reload(); return; case 'sneak': this.input.sneak = !this.input.sneak; snd.play('switch', .2); return; case 'light': s.cmd({ k: 'light' }); return; case 'exit': s.cmd({ k: 'leave' }); return; case 'engine': s.cmd({ k: 'engine' }); return; case 'lights': { const c = s.car; if (c) c.s.fl ^= VF.lights; snd.play('switch', .4); return; }
      case 'deal:pay': case 'deal:haggle': case 'deal:fight': this.gang.answer(a.slice(5)); return;
      case 'rot': if (this.placing) { this.placing.r = (this.placing.r + 1) & 3; snd.play('tap', .3); } return; case 'unplace': this.placing = null; this.scene?.ghost(null); return; case 'place': this.build(); return;
    }
  }
  held(k: string, on: boolean): void { if (k === 'horn') this.input.horn = on; else if (k === 'brake') this.input.brake = on; }
  private key(k: string): void {
    const { sim: s, panels: p } = this; if (this.state !== 'play') return; if (this.photo.on) { if (k === 'Escape' || k === 'KeyP') this.photo.close(); return; } if (k === 'KeyP') { this.photo.open(); return; } if (k === 'Escape') { if (this.placing) this.press('unplace'); else if (p.cur) p.close(); else if (s.job) this.press('cancel'); else if (!this.menu.page) p.open('set'); return; } if (this.menu.page) return;
    if (this.gear.key(k) || this.moves.key(k)) return;
    const c = s.car, drive = c && s.seat === 0; switch (k) {
      case 'Tab': case 'KeyI': p.toggle('bag'); return; case 'KeyB': p.toggle('build'); return; case 'KeyK': p.toggle('craft'); return; case 'KeyM': p.toggle('map'); return; case 'KeyL': p.toggle('quest'); return; case 'KeyT': case 'Enter': p.toggle('team'); if (p.cur) setTimeout(() => $<HTMLInputElement>('.cht input', p.root)?.focus(), 60); return;
      case 'KeyH': if (drive) this.input.horn = true; else p.toggle('body'); return; case 'KeyE': if (s.me.sl) this.press('wake'); else if (this.placing) this.build(); else if (c) this.press('exit'); else { this.hud.refresh(); const t = this.hud.best; if (t) this.interact(t, primary(t).op); } return; case 'KeyG': p.toggle('more'); return; case 'KeyN': this.press('mic'); return; case 'KeyJ': this.press('air'); return;
      case 'KeyR': if (this.placing) this.press('rot'); else this.reload(); return; case 'KeyF': if (drive) this.press('lights'); else this.press('light'); return; case 'KeyX': if (drive) this.press('engine'); return; case 'KeyQ': this.hud.swap(); return; case 'KeyC': case 'ControlLeft': this.press('sneak'); return; case 'Space': if (!drive) this.shove(); return; case 'KeyZ': if (this.view) this.view.yawTo += Math.PI / 4; return; case 'KeyV': if (this.view) this.view.yawTo -= Math.PI / 4; return;
    }
  }
  interact(t: Target, op: string): void {
    if (op === 'trade') { this.snd.play('tap', .35); this.panels.open('shop'); return; }
    if (this.deco.tap(t, op) || this.gear.tap(t, op)) return;
    const s = this.sim; this.snd.play('tap', .35); if (op === 'cook') { this.panels.open('cook'); return; } const o = t.ops.find(q => q.op === op); if (o && !o.ok) { this.hud.say(o.why || 'ทำไม่ได้ตอนนี้', 'warn'); this.snd.play('no', .35); return; } if (t.d > .3 && !s.car) s.face(angTo(t.x - s.x, t.z - s.z)); if (t.kind === 'mate' || op === 'cont' || op === 'sleep' || o?.t) { this.stay = op === 'cont' ? 2 : 1; this.stayT = s.now + .7; this.free = Math.hypot(this.input.mx, this.input.mz) < .15; this.pushT = 0; } perform(s, t, op);
  }
  /** จอยที่ดันค้างอยู่ตอนกดปุ่มต้องไม่ยกเลิกสิ่งที่เพิ่งสั่ง: งานสั้นทำจนจบ งานยาวหรือการนอนต้องปล่อยจอยแล้วดันใหม่จึงเลิก เปิดตู้แล้วก็ยังไม่เดินหนีจนกว่าจะปล่อยจอย คืน true ถ้าต้องยืนอยู่กับที่ */
  private still(dt: number, push: number): boolean {
    const s = this.sim, j = s.job; if (j !== this.was) { this.was = j; this.free = push < .15; this.pushT = 0; } if (push < .15) { this.free = true; this.pushT = 0; } else if (this.free) this.pushT += dt;
    if (j) { if (j.d > 1.2 && this.pushT > .25) { s.cmd({ k: 'cancel' }); s.job = null; this.stay = 0; this.hud.say('หยุดทำแล้ว'); return false; } this.stayT = s.now + (this.stay > 1 ? .5 : 0); return true; }
    if (s.me.sl) { if (this.pushT < .2) return true; s.cmd({ k: 'wake' }); s.me.sl = false; this.stay = 0; return false; }
    if (this.stay > 1 && this.cont ? this.free : s.now > this.stayT) this.stay = 0; return this.stay > 0;
  }
  /** แตะที่ตัวโลก: ของใกล้มือ → ใช้ ซอมบี้ → ตี */
  private tap(x: number, y: number): void {
    const q = this.gang.at(x, y); if (q) { this.attack(angTo(q.x - this.sim.x, q.z - this.sim.z), q); return; }
    const v = this.view!, s = this.sim; if (this.panels.cur) { this.panels.close(); return; } if (this.placing) { this.placing.at = v.pick(x, y); return; } if (s.dead || s.car) return; let best: Target | undefined, d = 50; for (const t of this.hud.near) { const [px, py] = v.project(t.x, t.y * .6, t.z), k = Math.hypot(px - x, py - y); if (k < d) { d = k; best = t; } } let z: RZ | undefined, dz = 46; for (const q of s.zeds.values()) { if (!q.vis) continue; const [px, py] = v.project(q.x, .9, q.z), k = Math.hypot(px - x, py - y); if (k < dz) { dz = k; z = q; } } if (z && dz < d) { this.attack(angTo(z.x - s.x, z.z - s.z), z); return; } if (best) this.interact(best, primary(best).op);
  }
  private mark(x: number, y: number): void { if (!this.sim.on) return; const [a, b] = this.view!.pick(x, y); this.sim.cmd({ k: 'ping', x: +a.toFixed(1), z: +b.toFixed(1), t: 0 }); if (this.set.vib) navigator.vibrate?.(18); }
  /** เปลี่ยนคนที่ดูอยู่ตอนตาย */
  private who = 0; private next(): void { const L = [...this.sim.pls.values()].filter(p => p.id !== this.sim.id && p.id < NPC0); if (!L.length) return; this.who = L[(L.findIndex(p => p.id === this.who) + 1) % L.length].id; this.sim.cmd({ k: 'watch', id: this.who }); this.snap = true; }

  // ───────── ก่อสร้าง ─────────
  place(id: string): void { const b = buildOf(id); if (!b) return; if (this.sim.up) { this.hud.say('ลงจากหอคอยก่อน', 'warn'); return; } this.panels.close(); this.placing = { b, r: 0, at: null, x: 0, z: 0, e: 0, why: '' }; this.snd.play('tap', .4); }
  placeBar(): string { const p = this.placing!, h = this.deco.bar(p); if (h) return h; return `<div class="pl"><b>${esc(p.b.n)}</b><small class="${p.why ? 'bad' : ''}">${esc(p.why || 'แตะพื้นเพื่อย้าย')}</small></div><button data-a="unplace">${ui('x')}<b>ยกเลิก</b></button>${p.b.on === 'edge' ? '' : `<button data-a="rot">${ui('rot')}<b>หมุน</b></button>`}<button class="go${p.why ? ' no' : ''}" data-a="place">${ui('check')}<b>วาง</b></button>`; }
  private ghost(): void {
    const p = this.placing, s = this.sim; if (!p) return; if (!s.ghostOk() || s.car || s.job) { this.scene!.ghost(null); if (!s.ghostOk() || s.car) this.placing = null; return; } if (!this.input.touch) p.at = this.view!.pick(this.input.mouse.x, this.input.mouse.y); const [x, z] = p.at && Math.hypot(p.at[0] - s.x, p.at[1] - s.z) < 4 ? p.at : [s.x + Math.sin(s.a) * 1.35, s.z + Math.cos(s.a) * 1.35], tx = Math.floor(x), tz = Math.floor(z);
    if (this.deco.ghost(p, x, z)) return;
    if (p.b.on === 'edge') { const fx = x - tx, fz = z - tz, o: [number, number, number, boolean][] = [[fz, tx, tz, false], [1 - fz, tx, tz + 1, false], [fx, tx, tz, true], [1 - fx, tx + 1, tz, true]]; o.sort((a, b) => a[0] - b[0]); const [, ex, ez, west] = o[0]; p.e = edgeKey(ex, ez, west); p.why = buildWhy(s, s.actor, p.b, tx, tz, 0, p.e, s.x, s.z); const [mx, mz] = s.w.edgeMid(p.e); this.scene!.ghost({ id: p.b.id, edge: true, h: p.b.id === 'fence' ? 1 : p.b.id === 'door' ? 2.1 : 2.5, x: mx, z: mz, w: 1, d: 1, r: 0, west, ok: !p.why }); }
    else { const D = OBJS[OT(p.b.out)], [fw, fd] = footprint(D, p.r); p.x = Math.floor(x - (fw - 1) / 2); p.z = Math.floor(z - (fd - 1) / 2); p.why = buildWhy(s, s.actor, p.b, p.x, p.z, p.r, 0, s.x, s.z); this.scene!.ghost({ id: D.id, edge: false, h: 0, x: p.x + fw / 2, z: p.z + fd / 2, w: fw, d: fd, r: p.r, west: false, ok: !p.why }); }
    if (p.done && p.why.startsWith('วัสดุ')) this.press('unplace'); // ของหมดแล้ว เลิกวางเอง
  }
  private build(): void { const p = this.placing, s = this.sim; if (!p) return; if (p.why) { this.hud.say(p.why, 'warn'); this.snd.play('no', .4); return; } if (this.deco.send(p)) return; s.cmd({ k: 'build', id: p.b.id, x: p.x, z: p.z, r: p.r, e: p.e }); this.snd.play('ok', .3); p.at = null; p.done = true; if (p.b.one) { this.placing = null; this.scene!.ghost(null); } }

  // ───────── ต่อสู้ ─────────
  private get arm(): { it?: Item; gun?: Gun; thr: boolean; m: Melee } { const it = this.sim.held, d = it && def(it.t); return { it, gun: d?.gun, thr: !!d?.throws, m: d?.melee ?? FIST }; }
  /** ซอมบี้ที่ควรตีที่สุดในระยะ */
  private target(R: number): RZ | undefined { return this.fun.rival(R) ?? nearest(this.sim, R, this.zed(R)) ?? this.fun.foe(R); }
  private zed(R: number): RZ | undefined { const s = this.sim; let b: RZ | undefined, top = 1e9; for (const z of s.zeds.values()) { if (z.st === ZT.dead || !z.vis) continue; const dx = z.x - s.x, dz = z.z - s.z, d = Math.hypot(dx, dz); if (d > R) continue; const sc = d + Math.abs(angDiff(s.a, angTo(dx, dz))) * .55 + (z.st === ZT.down ? 1.1 : 0); if (sc < top) { top = sc; b = z; } } return b; }
  /** ระยะที่เล็งปืนให้เองได้ บนหอคอยไกลกว่า */
  private far(G: Gun): number { const up = this.sim.up; return Math.min(G.range * (up ? 1.2 : 1), up ? 26 : 20); }
  /** บนหอคอยตีหรือผลักไม่ถึง */
  private high(): boolean { const s = this.sim; if (!s.up) return false; if (s.now > this.dry) { this.dry = s.now + 1.5; this.hud.say('อยู่บนหอคอย ใช้ปืนหรือขว้างของแทน', 'warn'); } this.busyCool(.4); return true; }
  private busyCool(t: number): void { this.sim.cool = this.sim.now + t; this.lastCool = t; }
  private attack(a: number, z?: RZ, at?: [number, number]): void {
    const s = this.sim, k = this.arm; if (s.now < s.cool || !s.ghostOk()) return; const car = s.car; if (car && s.seat === 0) return; if (s.job) s.job = null; s.face(a);
    if (k.gun) { const c = k.it!.c ?? 0; if (k.it!.j) { this.unjam(a); return; } if (c <= 0) { this.reload(true); return; } s.cmd({ k: 'shoot', a: +a.toFixed(3) }); k.it!.c = c - 1; this.busyCool(k.gun.time); s.play(ACT.shoot, .22); s.steady.kick = Math.min(1.6, s.steady.kick + (def(k.it!.t).id === 'slingshot' || k.gun.bow ? .1 : kickOf(k.gun.two) * (1 + armBad(s.me)))); s.steady.t *= .55; const r = s.pls.get(s.id); if (r) r.rec = 1; return; }
    if (k.thr && (at || s.up || def(k.it!.t).id !== 'stone')) { const [x, y] = at ?? (z ? [z.x, z.z] : [s.x + Math.sin(a) * 6, s.z + Math.cos(a) * 6]); s.cmd({ k: 'throw', x: +x.toFixed(1), z: +y.toFixed(1) }); this.busyCool(.84); s.play(ACT.throw, .7); return; } if (car || this.high()) return;
    const M = k.m, fist = M === FIST, t = M.time * (s.me.st < M.stam ? 1.35 : 1) * (1 + armBad(s.me) * .7) / (1 + s.lv('melee') * .025) / s.pace; let low = false, up = false; for (const q of s.zeds.values()) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (q.st === ZT.down && d < 1.3) low = true; else if (q.st !== ZT.down && q.st !== ZT.dead && d < M.range + .3) up = true; }
    s.cmd({ k: 'atk', a: +a.toFixed(3) }); this.busyCool(t * .98); s.play(low && !up ? ACT.stomp : fist ? ACT.punch : M.kind === 'stab' ? ACT.stab : M.two ? ACT.swing2 : ACT.swing, t); this.snd.play(M.two ? 'swing1' : 'swing', .34, 0, t * .24, .95 + Math.random() * .1); this.chase = .5;
    this.moves.low(z);
  }
  private shove(): void { const s = this.sim; if (s.now < s.cool || !s.ghostOk() || s.car || this.high() || s.kit.let()) return; const z = this.input.touch ? this.target(2.2) : undefined, a = z ? angTo(z.x - s.x, z.z - s.z) : s.a; s.face(a); s.job = null; s.cmd({ k: 'shove', a: +a.toFixed(3) }); this.busyCool(.65); s.play(PROFS[s.prof].id === 'boxer' ? ACT.muay : ACT.shove, .55); this.snd.play('swing', .24, 0, .06, .8); }
  /** ปืนขัดลำ: กระชากลำเลื่อน */
  private unjam(a?: number): void { const s = this.sim, t = 1.15 * (1 - s.lv('guns') * .05) * (1 + armBad(s.me) * .6) * mul(s, 'load', .67); s.cmd(a === undefined ? { k: 'reload' } : { k: 'shoot', a: +a.toFixed(3) }); this.busyCool(t + .15); s.play(ACT.reload, t); }
  private reload(auto = false): void { const s = this.sim, k = this.arm; if (!k.gun || s.now < s.cool || !s.ghostOk()) return; if (k.it!.j) { this.unjam(); return; } const need = k.gun.mag - (k.it!.c ?? 0); if (need <= 0) return; if (!count(s.inv, k.gun.ammo)) { if (s.now > this.dry) { this.dry = s.now + 1.5; this.hud.say(`ไม่มี${def(T(k.gun.ammo)).n}แล้ว`, 'warn'); this.snd.play('click', .5); } this.busyCool(.35); return; } s.cmd({ k: 'reload' }); const t = k.gun.reload * (1 - s.lv('guns') * .045) * (1 + armBad(s.me)) * (s.me.pa > 70 ? 1.2 : 1) * mul(s, 'load', .67); this.busyCool(t); s.play(ACT.reload, t); void auto; }
  /** ปล่อยนิ้วจากปุ่มโจมตี */
  private release(A: Aim): void {
    if (this.state === 'play' && (this.gear.loose(A) || this.moves.loose(A))) return;
    const s = this.sim, k = this.arm; if (this.state !== 'play' || A.cancel) return; const ranged = !!k.gun || k.thr; if (A.man) { if (ranged) { const d = this.reach(A.a, 2 + A.d * 13); this.attack(A.a, undefined, k.thr ? [s.x + Math.sin(A.a) * d, s.z + Math.cos(A.a) * d] : undefined); } return; } if (this.grow) return; const z = this.target(k.gun ? this.far(k.gun) : k.thr && (s.up || def(k.it!.t).id !== 'stone') ? (s.up ? 17 : 13) : k.m.range + 2.4); this.attack(z ? angTo(z.x - s.x, z.z - s.z) : s.a, z);
  }
  private reach(a: number, d: number): number { const s = this.sim, dx = Math.sin(a), dz = Math.cos(a); for (let q = .5; q < d; q += .5) if (s.up ? s.w.ray(s.x, s.z, s.x + dx * q, s.z + dz * q, s.w.high) >= 0 : !s.w.los(s.x, s.z, s.x + dx * q, s.z + dz * q)) return Math.max(.5, q - .5); return d; }
  /** ตัดสินใจทิศหันหน้าและโจมตีจากปุ่มของเฟรมนี้ */
  private combat(dt: number): { face: number | null; aim: boolean; dir?: [number, number] } {
    const s = this.sim, I = this.input, v = this.view!, k = this.arm, ranged = !!k.gun || (k.thr && (s.up > 0 || def(k.it!.t).id !== 'stone')); this.aim.on = false; this.chase = Math.max(0, this.chase - dt); if (!s.ghostOk() || (s.car && s.seat === 0)) { this.scene!.guide(null); return { face: null, aim: false }; }
    const rhythm = this.gear.combat(dt) ?? this.moves.combat(); if (rhythm) { this.scene!.guide(null); return rhythm; }
    if (!I.touch) {
      const [x, z] = v.pick(I.mouse.x, I.mouse.y, k.gun ? 1.1 : .2), a = angTo(x - s.x, z - s.z), d = Math.hypot(x - s.x, z - s.z), hot = !this.panels.cur && !this.placing, aim = hot && (I.mouse.r || (I.mouse.l && !!k.gun)); if (this.placing && I.mouse.l && s.now > s.cool) { I.mouse.l = false; this.build(); } if (hot && I.mouse.l) { if (k.thr) { I.mouse.l = false; this.attack(a, undefined, [s.x + Math.sin(a) * Math.min(d, 15), s.z + Math.cos(a) * Math.min(d, 15)]); } else this.attack(a); }
      this.aim.on = aim; this.aim.a = a; this.aim.gun = ranged; if (aim && k.gun) this.scene!.guide({ a, d: this.reach(a, Math.min(k.gun.range, 16)), r: 0 }); else if (aim && k.thr) this.scene!.guide({ a, d: this.reach(a, Math.min(d, 15)), r: RING[def(k.it!.t).throws ?? ''] ?? .6 }); else this.scene!.guide(null); return { face: I.run && Math.hypot(I.mx, I.mz) > .1 && !aim ? null : hot || I.mouse.r ? a : null, aim };
    }
    const A = I.atk; this.grow = A && !A.man ? this.grow : 0; if (!A) { this.scene!.guide(null); if (this.chase > 0 && !ranged) { const z = this.target(k.m.range + 1.4); if (z) return { face: angTo(z.x - s.x, z.z - s.z), aim: false, dir: this.close(z, k.m.range) }; } return { face: null, aim: false }; }
    if (A.man) { const far = !!k.gun || k.thr; if (far) { const d = k.gun ? this.reach(A.a, Math.min(k.gun.range, 15)) : this.reach(A.a, 2 + A.d * 13); this.scene!.guide({ a: A.a, d, r: k.gun ? 0 : RING[def(k.it!.t).throws ?? ''] ?? .6, bad: A.cancel }); this.aim.on = !A.cancel; this.aim.a = A.a; this.aim.gun = true; } else if (!A.cancel) { this.attack(A.a); this.aim.on = true; this.aim.a = A.a; this.aim.gun = false; } return { face: A.cancel ? null : A.a, aim: far }; }
    const held = performance.now() - I.atkT; if (held < (ranged ? 210 : 90)) return { face: null, aim: false }; const z = this.target(k.gun ? this.far(k.gun) : ranged ? (s.up ? 17 : 13) : k.m.range + 2.4); if (k.gun) { if (z) { const a = angTo(z.x - s.x, z.z - s.z); this.scene!.guide({ a, d: Math.hypot(z.x - s.x, z.z - s.z), r: 0 }); this.aim.on = true; this.aim.a = a; this.aim.gun = true; if (held > 420 && (s.steady.t > .5 || held > 1100 || Math.hypot(z.x - s.x, z.z - s.z) < 4.5)) { this.grow = 1; this.attack(a, z); } return { face: a, aim: true }; } return { face: null, aim: true }; } if (ranged) return { face: null, aim: true };
    const d = z ? Math.hypot(z.x - s.x, z.z - s.z) : 0, a = z ? angTo(z.x - s.x, z.z - s.z) : s.a; if (!z || d < k.m.range + .35 || held < 260) { this.grow = 1; this.attack(a, z); } return { face: z ? a : null, aim: false, dir: z ? this.close(z, k.m.range) : undefined };
  }
  /** ก้าวเข้าหาเป้าเล็กน้อยเมื่อไม่ได้โยกจอยอยู่ */
  private close(z: RZ, r: number): [number, number] | undefined { const s = this.sim, dx = z.x - s.x, dz = z.z - s.z, d = Math.hypot(dx, dz), big = z.s.kind === ZS.brute ? .2 : 0; if (s.up || Math.hypot(this.input.sx, this.input.sy) > .15 || d < r * .8 + big || d > r + 2.4) return undefined; return [dx / d, dz / d]; }

  // ───────── หนึ่งเฟรม ─────────
  private play(dt: number): void {
    const s = this.sim, I = this.input, v = this.view!; I.read(); s.frame(dt); const car = s.car, pic = this.photo.on, busy = !!this.menu.page || pic; if (busy) { I.mx = I.mz = 0; I.gas = I.steer = 0; }
    if (s.dead) { if (this.watch) { const r = s.pls.get(this.who) ?? [...s.pls.values()].find(p => p.id !== s.id && p.id < NPC0); if (r) { if (this.who !== r.id) { this.who = r.id; s.cmd({ k: 'watch', id: r.id }); } s.x = r.x; s.z = r.z; } } }
    else if (car && s.seat === 0) {
      let g = I.gas, st = -I.steer; if (I.touch) { const m = Math.hypot(I.mx, I.mz); g = 0; st = 0; if (m > .12) { const q = angDiff(car.a, angTo(I.mx, I.mz)), rev = Math.abs(q) > 2.35 && car.s.v < 2.5; if (rev) { g = -m; st = clamp(-angDiff(car.a, angTo(-I.mx, -I.mz)) * 1.8, -1, 1); } else { g = m * (Math.abs(q) > 1.2 && car.s.v > 5 ? .35 : 1); st = clamp(q * 1.7, -1, 1); } } } if (!pic) this.combat(dt); s.drive(dt, busy ? 0 : g, busy ? 0 : st, { brake: pic || I.brake || I.keys.has('Space'), horn: I.horn });
    } else {
      const c: ReturnType<App['combat']> = pic ? { face: null, aim: false } : this.combat(dt); if (car) { s.x = car.x; s.z = car.z; if (c.face !== null) s.a = c.face; else s.a = car.a; } else { let mx = I.mx, mz = I.mz; if (c.dir && !(Math.hypot(mx, mz) > .1)) [mx, mz] = c.dir; if (this.still(dt, Math.hypot(I.mx, I.mz))) s.walk(dt, 0, 0, { run: false, sneak: I.sneak, aim: false, face: null }); else s.walk(dt, mx, mz, { run: I.run && !c.aim, sneak: I.sneak, aim: c.aim, face: c.face }); }
    }
    this.ghost(); this.snd.x = s.x; this.snd.z = s.z; this.snd.yaw = v.yaw; this.photo.before(); this.scene!.draw(dt, this.snap, this.aim); if (this.photo.on) { this.photo.after(); if (this.settle < 1) this.settle = 1; } this.snap = false; this.hud.frame(dt); this.panels.frame(dt); const w = s.w; this.snd.tick(dt, { title: false, night: v.isNight, rain: s.rain, indoor: w.indoor(s.x, s.z) > 0, hour: s.hour, panic: s.me.pa, hp: s.me.hp, threat: this.hud.threat(), play: s.on && !s.dead });
    surf(this.snd, s.x, s.z, w.indoor(s.x, s.z) > 0);
    this.deco.frame(dt);
    this.book.frame(dt);
    this.gang.frame(dt);
    this.shop.frame();
    this.fun.frame(dt);
    this.moves.frame(); this.gear.frame(dt);
    // ชื่อเขตตอนเข้าพื้นที่ใหม่
    if (s.on && !s.dead) { const a = this.zones.tick(w, s.x, s.z, performance.now(), () => !!document.querySelector('.big.on,.morn.on'), s.turf); if (a) this.hud.big(a[0], a[1], 'zone'); }
    this.pingT -= dt; if (this.pingT < 0) { this.pingT = 5; s.cmd({ k: 'ping0', t: Math.round(performance.now()) }); const l = this.link; if (l && !l.local && performance.now() - l.last > 8500) { l.close(); this.lost(); } }
  }
  private loop = (t: number): void => {
    requestAnimationFrame(this.loop); this.hertz(t); if (this.skip > 1 && ++this.nth % this.skip) return; const el = this.last ? (t - this.last) / 1000 : .016; this.last = t; const dt = clamp(el, .001, .1);
    try { if (this.state === 'play' && this.view && !this.view.lost) this.play(dt); else if (this.state === 'lobby' && this.view && this.menu.page === 'lobby') { this.scene!.lobby(dt, this.snap, this.menu.me, (this.info?.ps ?? []).filter(p => p.on)); this.snap = false; } if (this.state !== 'play') this.snd.tick(dt, { title: true, night: .4, rain: 0, indoor: false, hour: 19, panic: 0, hp: 100, threat: 0, play: false }); } catch (e) { console.error(e); if (dev) throw e; }
    if (this.state === 'play') this.pace(el);
  };

  // ───────── คุมความลื่นเอง ─────────
  /** อัตรารีเฟรชของจอ วัดจากช่วงที่เครื่องว่าง */ private hz = 60; private iv: number[] = []; private rt = 0; private nth = 0; half = false; fps = 60; private acc = 0; private cnt = 0; private good = 0; private ceil = 1; private settle = 2; private upAt = -99; private clk = 0;
  private hertz(t: number): void { const d = t - this.rt; this.rt = t; if (d > 2 && d < 60) this.iv.push(d); if (this.iv.length >= 60) { const s = this.iv.sort((a, b) => a - b), q = 1000 / s[15]; this.hz = this.state === 'play' ? Math.max(this.hz, Math.min(144, q)) : clamp(q, 30, 144); this.iv = []; } }
  private get skip(): number { return Math.max(1, Math.floor(this.hz / (this.set.fps === 30 || this.half ? 30 : 60) + .3)); }
  private pace(el: number): void {
    if (this.settle > 0) { this.settle -= el; this.acc = this.cnt = 0; return; } if (el > .35) return; this.clk += el; this.acc += el; this.cnt++; if (this.acc < 1.5) return; this.fps = this.cnt / this.acc; const want = this.hz / this.skip, v = this.view!, r = this.fps / want; this.acc = this.cnt = 0; if (params.has('q')) return;
    if (r < .84) { this.good = 0; if (this.clk - this.upAt < 6) this.ceil = Math.min(this.ceil, v.adapt * .9); const at = v.r.getPixelRatio(), base = Math.min(devicePixelRatio || 1, v.q.dpr); if (at > v.q.min + .02 && v.adapt > .5) { v.adapt = Math.max(v.q.min / base, v.adapt * (r < .6 ? .78 : .88)); v.resize(); this.settle = .4; return; } const i = TIERS.indexOf(this.tier); if (this.set.gfx === 'auto' && i > 0) { this.quality(TIERS[i - 1]); store.set('tier', TIERS[i - 1]); return; } if (!this.half && this.set.fps === 0 && this.fps < 50) { this.half = true; this.settle = 1; } return; }
    if (r > .96 && v.adapt < this.ceil - .01) { this.good += 1.5; if (this.good > 8) { this.good = 0; v.adapt = Math.min(this.ceil, v.adapt * 1.12); v.resize(); this.upAt = this.clk; } } else this.good = 0;
  }
}
const app = new App(); if (dev) Object.assign(window, { app, clock, el });
if (!app.demo && location.protocol === 'https:' && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => setTimeout(() => r.active?.postMessage('fill'), 15000)).catch(() => undefined); });
