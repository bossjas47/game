/** โลกของเกม: เดินเวลา รับคำสั่ง ส่งสถานะ ใช้ได้ทั้ง Node, Cloudflare และในเบราว์เซอร์ */
import { ACT, E, ES, FL, HOLD, MAP, MAX_PLAYERS, OPEN, SNAP_EVERY, SPEED, STEEL, TICK_MS, VIEW_R, angDiff, angTo, clamp, isSteel, isWin, metalOf, planksOf, shut } from '../shared/const';
import { OBJS, OT, VEHS, type VehDef } from '../shared/defs';
import { generate } from '../shared/outer';
import { capOf, fresh, moveSpeed, put, totalW } from '../shared/inv';
import { LOOT, T, def, type Item } from '../shared/items';
import { newSteady, stepSteady } from '../shared/aim';
import { BODY0, needOf, stamCap } from '../shared/body';
import { DEFAULTS, PF, VF, VO, decodeUp, encodeSnap, type C2S, type Ice, type FireS, type GItem, type Options, type PubP, type S2C, type SnapA, type SnapP, type SnapV, type SnapZ, type VehS } from '../shared/net';
import { CROPS, PROFS, SKILLS, SKILL_KEYS, levelOf, type Skill } from '../shared/recipes';
import { fixOpt, oldOpt } from '../shared/rules';
import { Rng, hash, hash01 } from '../shared/rng';
import { SIG } from '../shared/sig';
import { BAND0 } from '../shared/gang';
import { NPC0 } from '../shared/story';
import { EDGE_HP, EDGE_N, QPARTS, canPlank, jarOf, layerHp, powered, type ObjState, type State } from '../shared/state';
import { edgeSolid, idx, inMap, type Obj, type World } from '../shared/world';
import { ZKINDS, ZS, ZT, isGhost } from '../shared/zombies';
import { act } from './acts';
import { Base, SPOT, TOWER, FLAG, firstSiege, type SiegePlan } from './base';
import { Beasts } from './beasts';
import { Folk } from './folk';
import { Gang } from './gang';
import { Shop } from './shop';
import { Play } from './play';
import { Home } from './home';
import { Farm } from './farm';
import { tough } from '../shared/home';
import { Story } from './story';
import { dragStep, letGo, survive } from './body';
import { Gear } from './gear';
import { isGearAct } from '../shared/gear/acts';
import { fight, fires, hurt } from './fight';
import type { Beast, Conn, Corpse, Pl, Veh, Zed } from './types';
import { Zeds } from './zeds';
import { cars, drive } from './cars';
import { Flood } from './flood';
import { land } from './boats';
import { isBoat } from '../shared/boat';
import { NEWS, grow, open, settle } from './grow';
import { Board } from './board';
import { setRules } from './rules';
import { startAt } from '../shared/start';
import { openHome, tidy } from './tidy';
import { dropAt, landOf, refill } from './spread';
import { Book } from './book';
import { GRID, Turf } from './turf';
import { Roam } from './roam';
import { Haul } from './haul';
import { SAFE, type Boost } from '../shared/haul';
import { choose, reached } from './perks';
import { fitPerks, mul } from '../shared/perks';
import { Combat } from './combat';
import { isHeld } from '../shared/combat';

const DT = TICK_MS / 1000, R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
export const START_HOUR = 8;
const num = (v: unknown, lo: number, hi: number, d = lo): number => { const n = Number(v); return Number.isFinite(n) ? clamp(n, lo, hi) : d; };
/** ตัดอักขระควบคุมและจำกัดความยาว */
export const text = (v: unknown, n: number): string => String(v ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
/** ลมฟ้าและตารางเหตุการณ์ที่ผู้เล่นไม่รู้ล่วงหน้า */
interface Plan extends SiegePlan { powerOff: number; waterOff: number; rainAt: number; rainTo: number; horde: number; ghost: number; heli: number; wander: number; supply: number }

export class Game {
  code: string; seed = 1; opt: Options = { ...DEFAULTS }; w!: World; s!: State; zeds!: Zeds; beasts!: Beasts; base!: Base; story!: Story; folk!: Folk; plan!: Plan;
  /** รถพุ่มพวง */ shop!: Shop;
  /** กิจกรรมกับเพื่อน */ play!: Play;
  gang!: Gang; /** ของที่ย้าย พื้น หลังคา สี ป้าย */ home!: Home;
  farm!: Farm;
  /** ยึดย่าน: รัง ด่าน จุดพัก */ turf!: Turf;
  /** ฝูงเร่ร่อน */ roam!: Roam;
  /** ตู้เซฟ ห้องล็อก และของที่กลับมาเอง */ haul?: Haul;
  /** ไอเทมใช้งาน: จักรยาน โดรน เปลหาม ฯลฯ */ gear?: Gear;
  time = 0; tickN = 0; rate = 0;
  pls = new Map<number, Pl>(); conns = new Set<Conn>(); who = new Map<Conn, Pl>();
  vehs = new Map<number, Veh>(); corpses = new Map<number, Corpse>(); items = new Map<number, GItem>(); fires = new Map<number, FireS>(); conts = new Map<string, Item[]>();
  /** ที่อยู่เซิร์ฟเวอร์ช่วยต่อสายเสียงคุย โฮสต์เป็นคนใส่ให้ */ ice?: () => Promise<Ice[]>;
  /** ความเปลี่ยนแปลงจากแผนที่ต้นฉบับ */
  edges = new Map<number, [number, number]>(); added = new Map<number, Obj>(); gone = new Set<number>(); edgeHp = new Map<number, number>(); lit = new Set<number>();
  questAt = new Map<number, string>(); live: Pl[] = []; private tg: Pl[] = []; private later: { t: number; f: () => void }[] = [];
  /** ฤดูฝนและน้ำหลาก */ flood!: Flood;
  /** ผู้เล่นที่ยังไม่ได้อ่านข่าวแผนที่ขยาย ดู grow.ts */ news = new Set<number>();
  nid = 100000; uid = 1; fid = 1; private envT = 0; private hourN = 0; private rainTo = 0; private slow = 0; private waveT = 0; private leaveT = 0; heliLanded = false; dirty = false; /** ฟ้าร้องกลบเสียงถึงเวลานี้ */ boom = 0; private bolt = 0;
  /** สมุดสถิติและฉายา */ book = new Book(this);
  /** หลบ ตีหนัก ตีขา โดนจับ */ combat = new Combat(this);
  /** เป้าหมายและหมุดของทีม */ board = new Board(this); private ruleT = 0;

  constructor(code: string, seed: number, save?: string) { this.code = code; if (!save || !this.load(save)) this.reset(seed); }

  // ───────── เริ่มโลก ─────────
  reset(seed: number, opt: Options = this.opt): void {
    this.seed = seed >>> 0 || 1; this.opt = { ...opt }; this.time = 0; this.hourN = START_HOUR; this.rainTo = 0; this.heliLanded = false; this.waveT = this.leaveT = 0; this.nid = 100000; this.uid = 1;
    for (const m of [this.pls, this.who, this.vehs, this.corpses, this.items, this.fires, this.conts, this.edges, this.added, this.edgeHp, this.questAt]) m.clear(); this.gone.clear(); this.lit.clear(); this.later = []; this.live = this.tg = [];
    this.news.clear(); this.turf = this.roam = undefined!; this.gear = undefined;
    this.world(); const r = new Rng(hash(this.seed ^ 0x51ed));
    this.w.vehs.forEach((v, i) => { const d = VEHS[v.k], id = i + 1; this.vehs.set(id, { id, k: v.k, c: v.c, x: v.x, z: v.z, a: v.a, hp: Math.round(d.hp * r.range(.45, 1)), fuel: r.range(.08, .5) * d.tank, key: r.chance(.5), seats: d.seats.map(() => 0), fl: 0, bat: Math.round(r.chance(.3) ? r.range(0, 11) : r.range(30, 100)), flat: r.chance(.14), v: 0, steer: 0, budget: 0, noise: 0, smoke: 0 }); });
    const last = this.w.lands[OPEN]?.v ?? 255; for (const id of [...this.vehs.keys()]) if (id > last) this.vehs.delete(id); /* รถในผืนที่ยังปิด grow.ts เติมให้ตอนเปิดผืน ถ้าใส่ไว้ก่อนจะซ้อนกันสองคัน */
    this.w.lamps.forEach((l, i) => { if (l.kind === 'room' && r.chance(.3)) this.lit.add(i); });
    this.plan = { powerOff: r.range(2 * 24 + 10, 5 * 24 + 20), waterOff: r.range(3 * 24 + 8, 7 * 24), rainAt: START_HOUR + r.range(9, 26), rainTo: 0, horde: 24 + r.range(20, 22), ghost: 24 + r.range(21, 24), heli: 24 + r.range(11, 15), wander: START_HOUR + 5, supply: 2 * 24 + r.range(9, 15), ...firstSiege(START_HOUR) };
    this.flood = new Flood(this);
    this.hideParts(r); this.zeds = new Zeds(this); this.beasts = new Beasts(this); this.base = new Base(this); this.story = new Story(this); this.folk = new Folk(this); this.zeds.populate(this.zeds.want); this.beasts.populate(); this.story.place(); this.dirty = true;
    this.book.reset(); this.combat.reset();
    this.gang = new Gang(this);
    this.board = new Board(this); this.ruleT = 0; if (!opt.util) { this.s.power = this.s.water = false; this.plan.powerOff = this.plan.waterOff = START_HOUR; }
    this.shop = new Shop(this);
    this.play = new Play(this);
    this.home = new Home(this);
    this.farm = new Farm(this);
    this.turf = new Turf(this); this.roam = new Roam(this); this.haul = undefined; this.haul = new Haul(this);
    this.gear = new Gear(this);
    openHome(this); this.tidied = tidy(this, true);
  }
  /** ของในบ้านที่เลื่อนให้พ้นประตูไปแล้วกี่ชิ้น ไม่นับเป็นของที่ผู้เล่นสร้าง */ tidied = 0;
  private world(): void { this.w = generate(this.seed); startAt(this.w, this.opt.home, this.seed); this.s = { w: this.w, os: new Map(), eh: new Map(), hour: START_HOUR, rain: 0, power: true, water: true, q: { parts: 0, eta: 0, done: false }, opt: this.opt }; }
  /** ซ่อนชิ้นส่วนวิทยุ 4 ชิ้นไว้คนละสถานที่ */
  private hideParts(r: Rng): void {
    const plan: [string, string[], string[]][] = [['q_coil', ['workshop', 'motorshop0', 'motorshop1'], ['toolcab', 'workbench', 'hshelf', 'shelf', 'crate']], ['q_amp', ['school'], ['desk', 'drawer', 'filecab', 'locker', 'shelf', 'crate', 'boxes']], ['q_mic', ['police'], ['desk', 'filecab', 'locker', 'reception', 'drawer']], ['q_battery', ['warehouse', 'hardware'], ['crate', 'boxes', 'toolcab', 'workbench', 'hshelf', 'lumber', 'sacks']]];
    for (const [item, kinds, boxes] of plan) {
      const all = [...this.w.objs.values()].filter(o => { const d = OBJS[o.t], b = this.w.bld[idx(o.x, o.z)]; return d.cont && b && b <= this.w.lands[0].b && !this.questAt.has(o.id) && kinds.includes(this.w.buildings[b - 1].kind); }), good = all.filter(o => boxes.includes(OBJS[o.t].id));
      const any = [...this.w.objs.values()].filter(o => o.id < 30000 && OBJS[o.t].cont === 'drawer'); this.questAt.set(r.pick(good.length ? good : all.length ? all : any).id, item);
    }
  }
  /** เปิดเนื้อเรื่องกลางเกม: ตู้ที่ถูกเปิดหรือรื้อไปตอนปิดเนื้อเรื่องไม่มีชิ้นส่วนวิทยุอยู่ข้างใน ใส่คืนให้ */
  rehide(): void {
    const q = this.s.q, has = new Set<number>(), see = (l: readonly Item[]): void => { for (const i of l) has.add(i.t); }; for (const c of this.conts.values()) see(c); for (const p of this.pls.values()) see(p.inv); for (const b of this.gang.men) see(b.bag); see([...this.items.values()]);
    for (const [id, item] of [...this.questAt]) {
      const k = 'o' + id, c = this.conts.get(k), o = this.w.objs.get(id); if (q.parts & (1 << QPARTS.indexOf(item)) || has.has(T(item)) || (o && !c)) continue; if (o && c) { c.unshift(this.item(item)); continue; }
      const l = [...this.w.objs.values()].filter(b => b.id < 30000 && OBJS[b.t].cont === 'drawer' && this.w.bld[idx(b.x, b.z)] && !this.conts.has('o' + b.id) && !this.questAt.has(b.id)); if (!l.length) continue; this.questAt.delete(id); this.questAt.set(l[Math.floor(R() * l.length)].id, item);
    } if (q.at) { q.at = this.partPlaces(); this.all({ k: 'q', q }); } this.dirty = true;
  }
  /** เลิกเรียกเฮลิคอปเตอร์ ใช้ตอนห้องปิดเนื้อเรื่อง */
  callOff(): void { const q = this.s.q; if (!q.eta || q.done) return; q.eta = 0; this.heliLanded = false; this.leaveT = this.waveT = 0; this.all({ k: 'q', q }); }
  /** ส่งเวลา ฝน ไฟ น้ำ ให้ทุกคนในรอบถัดไปเลย */
  envNow(): void { this.envT = 0; }
  partPlaces(): string[] { return [...this.questAt.keys()].map(id => { const o = this.w.objs.get(id); const b = o ? this.w.bld[idx(o.x, o.z)] : 0; return b ? this.w.buildings[b - 1].name || 'บ้านคน' : ''; }); }

  // ───────── เวลา ─────────
  get hour(): number { return this.s.hour; } get rain(): number { return this.s.rain; } get day(): number { return Math.floor(this.s.hour / 24) + 1; } get hod(): number { return this.s.hour % 24; }
  /** ความมืด 0–1 */
  get night(): number { const h = this.hod; return h < 5 ? 1 : h < 6.2 ? 1 - (h - 5) / 1.2 : h < 18.3 ? 0 : h < 19.5 ? (h - 18.3) / 1.2 : 1; }
  get isNight(): boolean { return this.night > .5; }
  alive(): Pl[] { return this.live; } targets(): Pl[] { return this.tg; }
  after(t: number, f: () => void): void { this.later.push({ t: this.time + t, f }); }

  // ───────── ส่งข้อความ ─────────
  to(p: Pl, m: S2C): void { if (p.conn) p.out.push(m); }
  all(m: S2C): void { for (const p of this.pls.values()) if (p.conn) p.out.push(m); }
  tell(p: Pl, m: string, c = ''): void { this.to(p, { k: 'msg', m, c }); }
  say(m: string, c = ''): void { this.all({ k: 'msg', m, c }); }
  big(m: string, s: string, c = ''): void { this.all({ k: 'big', m, s, c }); }
  /** เสียง/ภาพเฉพาะบริเวณ */
  fx(t: string, x: number, z: number, o: { a?: number; b?: number; i?: number; p?: number; l?: number[]; r?: number } = {}): void {
    const { r = 52, ...q } = o, m = { k: 'fx' as const, t, x: +x.toFixed(2), z: +z.toFixed(2), ...q }; for (const p of this.pls.values()) if (p.conn && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r) p.out.push(m);
    if (o.p) this.book.seen(t, o.p);
  }
  noise(x: number, z: number, r: number, hold = 0): void { this.zeds.noise(x, z, r, hold); this.roam?.hear(x, z, r); if (r >= 16) this.beasts.noise(x, z, r); }

  // ───────── ผู้เล่น ─────────
  pub(p: Pl): PubP { const it = (u: number): number => p.inv.find(i => i.u === u)?.t ?? 0; return { id: p.id, name: p.name, prof: p.prof, look: p.look, head: it(p.eq.head), body: it(p.eq.body), bag: it(p.eq.bag), on: !!p.conn, dead: p.dead, kills: p.kills, vo: (p.vo & (VO.hear | VO.mic)) | (p.rd ? VO.radio | (p.vo & VO.tx) : 0), vs: p.vs }; }
  private room(again = false): S2C { return { k: 'room', code: this.code, day: this.day, opt: this.opt, ps: [...this.pls.values()].map(p => this.pub(p)), max: MAX_PLAYERS, fresh: this.pls.size === 0 && this.time < 1, v: SIG, seed: this.seed, hour: +this.s.hour.toFixed(2), ...(again ? { again } : {}) }; }
  connect(c: Conn): void { this.conns.add(c); c.send(JSON.stringify([this.room()])); }
  disconnect(c: Conn): void {
    this.conns.delete(c); const p = this.who.get(c); this.who.delete(c); if (!p || p.conn !== c) return; this.wake(p); letGo(this, p, 'gone'); p.conn = null; p.job = null; p.cont = ''; p.vo = p.vox = 0; if (p.veh) this.exitVeh(p); this.refresh(); this.all({ k: 'p', p: this.pub(p) }); this.say(`${p.name} ออกจากเกม`, 'dim'); this.dirty = true;
  }
  private join(c: Conn, m: C2S): void {
    if (this.who.has(c)) return; const err = (t: string): void => c.send(JSON.stringify([{ k: 'err', m: t }])); if (m.v !== SIG) { err('เกมอัปเดตแล้ว ปิดหน้านี้แล้วเปิดลิงก์ใหม่'); return; } const tok = text(m.token, 40); let p = tok ? [...this.pls.values()].find(q => q.token === tok) : undefined;
    if (!p && m.take) { p = this.pls.get(num(m.take, 0, 9)); if (p?.conn) { err('ตัวละครนี้มีคนเล่นอยู่'); return; } }
    const name = text(m.name, 16) || 'ผู้รอดชีวิต', prof = Math.floor(num(m.prof, 0, PROFS.length - 1)), L = (m.look ?? {}) as Record<string, unknown>, look = { skin: Math.floor(num(L.skin, 0, 7)), hair: Math.floor(num(L.hair, 0, 9)), style: Math.floor(num(L.style, 0, 7)) };
    if (p) { if (p.conn) { const old = p.conn; this.who.delete(old); this.conns.delete(old); p.conn = null; old.send(JSON.stringify([{ k: 'out' }])); old.close(); } if (m.take && p.token !== tok) p.token = this.token(); }
    else {
      if (this.pls.size >= MAX_PLAYERS) { err(`ห้องเต็มแล้ว (${MAX_PLAYERS} คน) เลือกเล่นต่อจากตัวละครที่ออฟไลน์ได้`); return; }
      if (this.pls.size === 0 && this.time < 1 && m.opts) this.reset(this.seed, fixOpt(m.opts));
      let id = 1; while (this.pls.has(id)) id++; p = this.make(id, name, prof, look); this.pls.set(id, p); this.place(p, true);
    }
    p.conn = c; this.who.set(c, p); p.out = []; p.vo = p.vox = p.iceT = 0; p.rd = !!this.radio(p); p.meKey = ''; p.prot = this.time + 5; p.dInv = true; p.budget = 6; this.refresh(); this.hello(p); for (const q of this.pls.values()) if (q !== p && q.conn) q.out.push({ k: 'p', p: this.pub(p) }); for (const q of this.pls.values()) if (q !== p) this.tell(q, `${p.name} (${PROFS[p.prof].n}) เข้ามาในเมือง`, 'good'); this.dirty = true;
    if (this.news.has(p.id)) this.after(5, () => { if (p.conn && this.news.delete(p.id)) { this.tell(p, NEWS, 'good'); this.dirty = true; } }); // รอให้โหลดภาพเสร็จก่อน
  }
  private token(): string { let s = ''; for (let i = 0; i < 24; i++) s += 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(R() * 32)]; return s; }
  make(id: number, name: string, prof: number, look: Pl['look']): Pl {
    const xp = Object.fromEntries(SKILL_KEYS.map(k => [k, 0])) as Record<Skill, number>, P = PROFS[prof]; for (const k in P.skills) { const l = P.skills[k as Skill]!; xp[k as Skill] = 60 * l * l + 40 * l; }
    const p: Pl = { id, token: this.token(), name, prof, look, conn: null, x: 0, z: 0, a: 0, fl: 0, anim: 0, animEnd: 0, animN: 0, s: { hp: 100, hu: 78, th: 72, re: 88, st: 100, pa: 0, pn: 0, si: 0, w: [], ...BODY0 }, inv: [], eq: { main: 0, head: 0, body: 0, bag: 0 }, xp, kills: 0, dead: false, down: 0, sleep: false, bed: 1, veh: 0, seat: 0, home: null, cont: '', job: null, budget: 6, cool: 0, infected: false, born: this.s.hour, buff: {}, out: [], dInv: true, mv: 0, run: false, prot: 0, light: false, downBy: '', msgs: 0, meKey: '', talk: 0, saved: false, dPub: false, ghostT: 0, back: null, ...body0() };
    this.starter(p); return p;
  }
  starter(p: Pl): void {
    for (const [i, n] of PROFS[p.prof].items) { const it = this.item(i, n); if (i === 'pistol') it.c = 12; if (i === 'gascan') it.c = 8; put(p.inv, it); } put(p.inv, this.item('noodle', 2));
    const best = p.inv.filter(i => def(i.t).gun || def(i.t).melee).sort((a, b) => this.wv(b) - this.wv(a))[0]; if (best) p.eq.main = best.u; const bag = this.item('yam', 1); p.inv.push(bag); p.eq.bag = bag.u;
  }
  private wv(i: Item): number { const d = def(i.t); return d.gun ? 60 : d.melee?.dmg ?? 0; }
  item(id: string, n = 1): Item { return fresh(T(id), this.uid++, n, this.s?.hour ?? START_HOUR); }
  /** หาที่เกิด: เสื่อที่ตั้งไว้ → ธงฐาน → ข้างเพื่อน → บ้านเริ่มต้น */
  place(p: Pl, first = false, want = 0): void {
    const free = (x: number, z: number): boolean => { const i = idx(Math.floor(x), Math.floor(z)); return inMap(Math.floor(x), Math.floor(z)) && !this.w.block[i] && this.w.floor[i] !== FL.water; }, calm = (x: number, z: number, r: number): boolean => !this.zeds.list.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < r * r);
    let at: [number, number] | null = null; const rest = want ? this.turf.haven(want) : null; if (rest) for (let k = 0; k < 24 && !at; k++) { const a = rnd(0, 6.28), d = rnd(1.5, 2.6), x = rest[0] + Math.sin(a) * d, z = rest[1] + Math.cos(a) * d; if (free(x, z) && this.w.clear(rest[0] + Math.sin(a) * 1.3, rest[1] + Math.cos(a) * 1.3, x, z)) at = [x, z]; } if (!at && p.home && !first && calm(p.home[0], p.home[1], 6)) at = p.home;
    const fl = first ? null : this.base.at(); if (!at && fl && calm(fl[0], fl[1], 8)) for (let k = 0; k < 16 && !at; k++) { const a = rnd(0, 6.28), x = fl[0] + Math.sin(a) * 1.3, z = fl[1] + Math.cos(a) * 1.3; if (free(x, z) && this.w.clear(fl[0], fl[1], x, z)) at = [x, z]; }
    if (!at) { const mates = this.live.filter(q => q !== p && !q.veh && !q.up && q.down <= 0); for (const q of mates.sort(() => R() - .5)) if (calm(q.x, q.z, 9)) { for (let k = 0; k < 12 && !at; k++) { const a = rnd(0, 6.28), x = q.x + Math.sin(a) * 1.2, z = q.z + Math.cos(a) * 1.2; if (free(x, z) && this.w.clear(q.x, q.z, x, z)) at = [x, z]; } if (at) break; } }
    if (!at) { const s = this.w.spawn; for (let k = 0; k < 30 && !at; k++) { const x = s.x + rnd(-1.6, 1.6), z = s.z + rnd(-1.6, 1.6); if (free(x, z) && this.w.clear(s.x, s.z, x, z)) at = [x, z]; } at ??= [s.x, s.z]; if (!first) for (const q of [...this.zeds.list]) if ((q.x - at[0]) ** 2 + (q.z - at[1]) ** 2 < 100) this.zeds.drop(q); }
    [p.x, p.z] = this.w.move(at[0], at[1], 0, 0, .27);
  }
  private hello(p: Pl): void {
    const s = this.s;
    this.to(p, { k: 'hi', id: p.id, token: p.token, seed: this.seed, opt: this.opt, hour: s.hour, edges: [...this.edges].map(([e, q]) => [e, q[0], q[1]]), add: [...this.added.values()].map(o => [o.id, o.t, o.x, o.z, o.r, o.v]), del: [...this.gone], os: [...s.os], items: [...this.items.values()], corpses: [...this.corpses.values()], vehs: [...this.vehs.values()].map(vehS), ps: [...this.pls.values()].map(q => this.pub(q)), q: s.q, power: s.power, water: s.water, rain: s.rain, lit: [...this.lit], x: p.x, z: p.z, up: p.up, time: Math.round(this.time * 1000), fires: [...this.fires.values()], eh: [...s.eh], siege: this.base.state(), story: this.story.state() });
    this.flood.hello(p);
    this.envMsg(p); if (s.q.done) this.to(p, this.ending()); else if (p.dead) this.to(p, { k: 'dead', why: p.downBy, day: this.day, kills: p.kills });
    this.book.hello(p);
    this.to(p, { k: 'gang', s: this.gang.state() });
    this.board.hello(p);
    this.shop.hello(p);
    this.play.hello(p);
    this.home.hello(p);
    this.turf.hello(p); this.roam.hello(p);
    this.gear?.hello(p);
  }
  respawn(p: Pl, m: C2S): void {
    if (!p.dead || this.s.q.done) return; const L = (m.look ?? p.look) as unknown as Record<string, unknown>, prof = Math.floor(num(m.prof, 0, PROFS.length - 1, p.prof)), look = { skin: Math.floor(num(L.skin, 0, 7)), hair: Math.floor(num(L.hair, 0, 9)), style: Math.floor(num(L.style, 0, 7)) }, name = text(m.name, 16) || p.name;
    const n = this.make(p.id, name, prof, look), xp = Object.fromEntries(SKILL_KEYS.map(k => [k, Math.max(n.xp[k], Math.floor(p.xp[k] * .5))])) as Record<Skill, number>;
    const own = p.inv.length ? { inv: p.inv, eq: p.eq } : {}; // ห้องที่ตายแล้วของติดตัวไป
    Object.assign(p, { ...n, ...own, token: p.token, conn: p.conn, vo: p.vo, vs: p.vs, iceT: p.iceT, out: p.out, home: p.home, kills: p.kills, xp, pk: fitPerks(xp, p.pk), prot: this.time + 8 }); this.place(p, false, Math.floor(num(m.at, 0, 1e9))); this.to(p, { k: 'tp', x: p.x, z: p.z, a: 0 }); this.refresh(); this.all({ k: 'p', p: this.pub(p) }); this.say(`${p.name} เข้ามาสมทบ`, 'good');
  }
  private refresh(): void { this.live = [...this.pls.values()].filter(p => p.conn && !p.dead); this.tg = [...this.live.filter(p => p.down <= 0 && this.time > p.prot && !p.saved), ...this.folk.targets()]; }
  /** ผู้เล่นหรือคนในเรื่อง */
  body(id: number): Pl | undefined { return id >= BAND0 ? this.gang.who(id) : id >= NPC0 ? this.folk.who(id) : this.pls.get(id); }
  xp(p: Pl, k: Skill, n: number): void { if (p.id >= NPC0) return; const a = levelOf(p.xp[k]); p.xp[k] += this.folk.lesson(p, n) * this.opt.xp; const b = levelOf(p.xp[k]); if (b > a) { this.tell(p, `${SKILLS[k]} เลื่อนเป็นระดับ ${b}`, 'good'); this.fx('level', p.x, p.z, { p: p.id }); p.dInv = true; reached(this, p, k, a, b); } }
  lv(p: Pl, k: Skill): number { return levelOf(p.xp[k]); }
  animate(p: Pl, a: number, t: number): void { p.anim = a; p.animEnd = this.time + t; p.animN = (p.animN + 1) & 3; }
  /** งานที่ต้องยืนทำ เดินแล้วยกเลิก */
  /** เริ่มทำงานที่ใช้เวลา ครึ่งวินาทีแรกยังก้าวต่อได้ เพราะเน็ตมือถือทำให้ตัวละครหยุดช้ากว่าที่กด หลังจากนั้นเดินหนีแปลว่าเลิกทำ */
  job(p: Pl, n: string, t: number, anim: number, done: () => void): void { if (p.sleep) this.wake(p); if (t <= .05) { p.job = null; done(); return; } p.job = { n, t0: this.time, end: this.time + t, x: p.x, z: p.z, done }; this.animate(p, anim, t); this.to(p, { k: 'act', n, d: t }); }
  stop(p: Pl): void { if (!p.job) return; p.job = null; p.anim = 0; this.to(p, { k: 'act0', ok: false }); }
  wake(p: Pl): void { if (!p.sleep) return; p.sleep = false; p.meKey = ''; if (p.back) { [p.x, p.z] = p.back; p.back = null; this.to(p, { k: 'tp', x: p.x, z: p.z }); } }
  hurt(p: Pl, dmg: number, src: string, why: string, x: number, z: number): void { hurt(this, p, dmg, src, why, x, z); }
  actor(p: Pl): { inv: Item[]; prof: (typeof PROFS)[number]; xp: Record<Skill, number>; pk: number[] } { return { inv: p.inv, prof: PROFS[p.prof], xp: p.xp, pk: p.pk }; }
  cap(p: Pl): number { return capOf(p.inv, p.eq, PROFS[p.prof], this.lv(p, 'fit'), p); }
  give(p: Pl, it: Item): void { if (totalW(p.inv, p.eq) + def(it.t).w * it.n > this.cap(p) * 1.5) { this.dropItem(it, p.x, p.z); this.tell(p, 'แบกไม่ไหวแล้ว ของตกอยู่ที่พื้น', 'warn'); } else put(p.inv, it); p.dInv = true; }
  dropItem(it: Item, x: number, z: number): void { const a = rnd(0, 6.28), d = rnd(.1, .55), X = +(x + Math.sin(a) * d).toFixed(2), Z = +(z + Math.cos(a) * d).toFixed(2), ok = this.w.reach(x, z, X, Z), g: GItem = { ...it, x: ok ? X : +x.toFixed(2), z: ok ? Z : +z.toFixed(2) }; if (this.items.size > 260) { const o = this.items.keys().next().value!; this.items.delete(o); this.all({ k: 'gi-', u: o }); } this.items.set(g.u, g); this.all({ k: 'gi+', i: g }); }

  // ───────── โลกเปลี่ยน ─────────
  setEdge(e: number, k: number, s: number, pl = 0): void { if (pl) this.book.edge(pl, e, k, s); this.w.setEdge(e, k, s); this.edges.set(e, [k, s]); this.all({ k: 'edge', e, t: k, s, ...(pl ? { pl } : {}) }); if (!k) this.home?.lost(e); this.haul?.edge(e); }
  addObj(t: number, x: number, z: number, r: number, v = Math.floor(R() * 256)): Obj { const o: Obj = { id: this.nid++, t, x, z, r, v }; this.w.addObj(o); this.added.set(o.id, o); this.all({ k: 'obj+', o: [o.id, t, x, z, r, v] }); return o; }
  delObj(id: number, brk = false): void { const o = this.w.removeObj(id); if (!o) return; this.base.gone(o); this.home?.gone(o); this.turf?.gone(o); if (this.added.has(id)) this.added.delete(id); else this.gone.add(id); if (this.s.os.delete(id)) this.all({ k: 'os', id, s: null }); this.spill('o' + id, ...this.w.objCenter(o)); this.all({ k: 'obj-', id, ...(brk ? { brk } : {}) }); }
  setOs(id: number, s: ObjState): void { this.s.os.set(id, s); this.all({ k: 'os', id, s }); }
  spill(key: string, x: number, z: number, keep = true): void { const c = this.conts.get(key); this.conts.delete(key); for (const p of this.pls.values()) if (p.cont === key) { p.cont = ''; this.to(p, { k: 'cont', c: key, n: '', cap: 0, items: null }); } if (c && keep) for (const i of c.slice(0, 14)) this.dropItem(i, x, z); }
  /** พลังของชั้นนอกสุด ไม่ระบุ = เต็ม บอกทุกคนเมื่อข้ามทีละ 10% */
  wear(e: number, hp = 0): void {
    const max = layerHp(this.w.getK(e), this.w.getS(e)); if (hp > 0 && hp !== max) this.edgeHp.set(e, hp); else this.edgeHp.delete(e);
    const p = hp > 0 && hp < max ? Math.ceil(hp / max * 10) * 10 : 100, was = this.s.eh.get(e) ?? 100; if (p === was) return; if (p < 100) this.s.eh.set(e, p); else this.s.eh.delete(e); this.all({ k: 'eh', e, p });
  }
  /** ทุบประตู หน้าต่าง กำแพงไม้ พังทีละชั้นจากนอกเข้าใน แผ่นเหล็กรับแรงได้ดีกว่าไม้มาก */
  hitEdge(e: number, dmg: number, heavy = false): void {
    const k = this.w.getK(e), s = this.w.getS(e); if (!EDGE_HP[k] || !edgeSolid(k, s)) return; const pl = planksOf(s), mt = metalOf(s), iron = !pl && mt > 0, [mx, mz] = this.w.edgeMid(e), hp = (this.edgeHp.get(e) ?? layerHp(k, s)) - dmg * (iron ? (heavy ? .7 : .28) : 1);
    this.fx(iron || k === E.shutter || k === E.gate ? 'bashm' : 'bash', mx, mz); this.zeds.noise(mx, mz, 9); this.beasts.watch(mx, mz); if (hp > 0) { this.wear(e, hp); return; }
    if (pl) { this.setEdge(e, k, (s & ~ES.plankMask) | ((pl - 1) << ES.plankShift)); this.wear(e); this.fx('crack', mx, mz); return; }
    if (mt && mt !== STEEL) { this.setEdge(e, k, (s & ~ES.metalMask) | ((mt - 1) << ES.metalShift)); this.wear(e); this.fx('plate', mx, mz); return; }
    this.breakEdge(e); this.wear(e);
  }
  breakEdge(e: number): void {
    const k = this.w.getK(e), s = this.w.getS(e), [mx, mz] = this.w.edgeMid(e); if (isWin(k) || k === E.glass) { this.setEdge(e, k, (s | ES.broken) & ~ES.locked); this.fx('glass', mx, mz); this.zeds.noise(mx, mz, 12); }
    else if (k === E.door || k === E.gate || k === E.shutter) { this.setEdge(e, k, (s | ES.broken | ES.open) & ~ES.locked & (isSteel(k, s) ? ~ES.metalMask : 255)); this.fx('break', mx, mz); } else { this.setEdge(e, E.none, 0); this.fx('break', mx, mz); }
    if (canPlank(k) || k === E.pwall) for (const p of this.live) if ((p.x - mx) ** 2 + (p.z - mz) ** 2 < 400) this.tell(p, `${EDGE_N[k] ?? 'กำแพง'}พังแล้ว!`, 'bad');
  }
  objHp(o: Obj, dmg: number): void { const d = { hp: tough(o.t) }; if (!d.hp) return; const st = this.s.os.get(o.id) ?? {}, was = st.hp ?? d.hp, hp = Math.min(d.hp, was - dmg); if (hp <= 0) { this.base.fall(o); return; } st.hp = hp; this.s.os.set(o.id, st); if ((o.t === FLAG || o.t === SPOT || o.t === TOWER) && Math.ceil(was / d.hp * 10) !== Math.ceil(hp / d.hp * 10)) this.all({ k: 'os', id: o.id, s: st }); }
  /** ซอมบี้เดินผ่านกับดัก */
  traps(z: Zed, dt: number): void {
    const a = this.w.at[idx(Math.floor(z.x), Math.floor(z.z))]; if (!a) return;
    for (const id of a) { const o = this.w.objs.get(id)!, t = o.t; if (t === SPIKES) { z.acc += dt; if (z.acc > .5) { z.acc = 0; this.fx('spike', z.x, z.z); this.objHp(o, 14); if (this.zeds.damage(z, 26, null, { kd: .15 })) return; } return; } if (t === CANS && z.cd < -3) { z.cd = 0; this.fx('cans', z.x, z.z, { r: 40 }); this.objHp(o, 5); this.zeds.noise(z.x, z.z, 10); return; } if (t === GRID) { this.turf.trap(z, o); return; } }
  }
  zedDead(z: Zed, by: Pl | null, how: string): void {
    this.book.kill(z, by, how);
    const c: Corpse = { id: z.id, x: +z.x.toFixed(2), z: +z.z.toFixed(2), a: z.a, kind: z.kind, seed: z.id, t: Math.round(this.time * 1000), h: +this.s.hour.toFixed(2), ...(z.who ? { p: z.who } : {}) }; this.corpses.set(z.id, c); if (z.loot) this.conts.set('c' + z.id, z.loot); this.all({ k: 'co+', c }); this.fx(how === 'gun' ? 'dieg' : 'die', z.x, z.z);
    if (by) { by.kills++; by.dPub = true; this.combat.heat(by, true); this.to(by, { k: 'mk', b: 2 }); } if (this.corpses.size > 90) for (const q of this.corpses.values()) if (!q.p) { this.corpses.delete(q.id); this.conts.delete('c' + q.id); this.all({ k: 'co-', id: q.id }); break; }
  }

  // ───────── ของในที่เก็บ ─────────
  open(key: string): Item[] | null {
    const c = this.conts.get(key); if (c) return c; const id = +key.slice(1); let table = '', r = new Rng(hash(this.seed ^ Math.imul(id, 2654435761)));
    if (key[0] === 'o') { const o = this.w.objs.get(id); if (!o) return null; table = o.loot ?? OBJS[o.t].cont ?? ''; if (!OBJS[o.t].cont) return null; } else if (key[0] === 'c') { const q = this.corpses.get(id); if (!q) return null; table = ZKINDS[q.kind]?.loot ?? ''; r = new Rng(hash(id * 977 ^ this.seed)); } else if (key[0] === 'v') { const v = this.vehs.get(id); if (!v) return null; table = VEHS[v.k].box ? '' : 'trunk'; } else return null;
    const box = key[0] === 'o' ? this.w.objs.get(id) : undefined, out = this.roll(table, r, box && this.haul?.boost(box)), q = box && this.opt.story ? this.questAt.get(id) : undefined; if (q) out.unshift(this.item(q)); this.conts.set(key, out); this.dirty = true; return out;
  }
  /** up = ของดีกว่าปกติ (ดู haul.ts) few = ได้ไม่เกินกี่อย่าง */
  roll(table: string, r: Rng, up?: Boost, few = 99): Item[] {
    const L = LOOT[table], out: Item[] = []; if (!L || r.chance(clamp(L.none * (up?.none ?? 1) / this.opt.loot, 0, .9))) return out; const n = Math.min(few, Math.round((r.int(L.rolls[0], L.rolls[1]) + (up?.n ? Math.floor(up.n + r.next()) : 0)) * (.75 + this.opt.loot * .25))), tot = L.t.reduce((a, b) => a + b[1], 0), cold = table === 'fridge' || table === 'cooler';
    for (let i = 0; i < n; i++) {
      let s = r.next() * tot, e = L.t[0]; for (const q of L.t) if ((s -= q[1]) < 0) { e = q; break; } const d = def(T(e[0])), it = this.item(e[0], r.int(e[2] ?? 1, e[3] ?? e[2] ?? 1));
      if (d.spoil) it.f = cold ? Math.min(this.s.hour, this.s.power ? this.s.hour : this.plan.powerOff) - r.range(0, d.spoil * .3) : START_HOUR - r.range(0, d.spoil * .35); if (d.gun) { it.c = r.int(0, d.gun.mag); if (d.gun.noise > 12) it.d = +r.range(.05, .55).toFixed(2); } else if (it.c !== undefined && it.c > 1) it.c = Math.max(1, Math.round(it.c * (d.id === 'water' ? 1 : r.range(.35, 1)))); put(out, it);
    }
    if (up?.p && r.chance(up.p * Math.min(1.3, this.opt.loot))) out.unshift(...this.roll(up.t, r)); return out;
  }
  contInfo(key: string): { n: string; cap: number; x: number; z: number; d: (x: number, z: number) => number } | null {
    if (key[0] === 'b') return this.farm.pack(+key.slice(1));
    const id = +key.slice(1); if (key[0] === 'o') { const o = this.w.objs.get(id); if (!o) return null; const d = OBJS[o.t], [x, z] = this.w.objCenter(o); return { n: d.n, cap: d.cap ?? 20, x, z, d: (a, b) => this.w.objDist(o, a, b) }; }
    if (key[0] === 'c') { const c = this.corpses.get(id); return c ? { n: c.p ? `ศพของ${c.p.name}` : `ศพ${ZKINDS[c.kind].n}`, cap: 80, x: c.x, z: c.z, d: (a, b) => Math.hypot(a - c.x, b - c.z) - .4 } : null; }
    const b = this.vehs.get(id); if (b && isBoat(b.k)) return { n: VEHS[b.k].n, cap: VEHS[b.k].cap, x: b.x, z: b.z, d: (x, z) => this.vehDist(b, x, z) };
    const v = this.vehs.get(id); return v ? { n: VEHS[v.k].box ?? (VEHS[v.k].id === 'moto' ? 'ใต้เบาะ' : 'ท้ายรถ'), cap: VEHS[v.k].cap, x: v.x, z: v.z, d: (a, b) => this.vehDist(v, a, b) } : null;
  }
  showCont(key: string, only?: Pl): void { const i = this.contInfo(key), items = this.open(key); for (const p of only ? [only] : this.pls.values()) if (p.cont === key || only) this.to(p, { k: 'cont', c: key, n: i?.n ?? '', cap: i?.cap ?? 0, items: i ? items : null }); }

  // ───────── รถ ─────────
  vd(v: Veh): VehDef { return VEHS[v.k]; }
  /** ระยะจากจุดถึงตัวถังรถ */
  vehDist(v: Veh, x: number, z: number): number { const d = VEHS[v.k], dx = x - v.x, dz = z - v.z, s = Math.sin(v.a), c = Math.cos(v.a), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.hypot(Math.max(0, Math.abs(lx) - d.hw), Math.max(0, Math.abs(lz) - d.hl)); }
  vehMsg(v: Veh): void { this.all({ k: 'v', v: vehS(v) }); }
  hurtVeh(v: Veh, dmg: number): void { if (isBoat(v.k)) return; if (VEHS[v.k].box) { this.gear?.wheels.bump(v, dmg); return; } const was = v.hp; v.hp = Math.max(0, v.hp - dmg); if (v.hp <= 0 && was > 0) { v.fl &= ~VF.engine; this.fx('boom', v.x, v.z, { r: 90 }); this.fire(v.x, v.z, 2.2, 16); this.noise(v.x, v.z, 40); for (const q of v.seats) { const p = this.body(q); if (p) { this.exitVeh(p); hurt(this, p, 18, 'burn', 'รถระเบิด', v.x, v.z); } } } if (Math.floor(was / 40) !== Math.floor(v.hp / 40)) this.vehMsg(v); }
  exitVeh(p: Pl): void {
    if (land(this, p)) return;
    const v = this.vehs.get(p.veh); p.veh = 0; if (!v) return; const d = VEHS[v.k], st = d.seats[p.seat] ?? d.seats[0]; v.seats[p.seat] = 0; if (p.seat === 0) { v.fl &= ~(VF.engine | VF.horn); v.v = 0; } const side = st[0] >= 0 ? 1 : -1;
    for (const s of [side, -side, 0]) { const lx = s ? s * (d.hw + .5) : 0, lz = s ? st[2] : -(d.hl + .5), c = Math.cos(v.a), q = Math.sin(v.a), x = v.x + lx * c + lz * q, z = v.z - lx * q + lz * c, i = idx(Math.floor(x), Math.floor(z)); if (inMap(Math.floor(x), Math.floor(z)) && !this.w.block[i] && this.w.floor[i] !== FL.water && this.w.ray(v.x, v.z, x, z, edgeSolid) < 0) { [p.x, p.z] = this.w.move(x, z, 0, 0, .27); break; } }
    p.budget = 4; this.to(p, { k: 'tp', x: p.x, z: p.z }); this.vehMsg(v);
  }
  fire(x: number, z: number, r: number, t: number, slow = false): void { const f: FireS = { id: this.fid++ & 0xffff, x: +x.toFixed(2), z: +z.toFixed(2), r, t: Math.round((this.time + t) * 1000) }; if (slow) f.b = Math.round(this.time * 1000); this.fires.set(f.id, f); this.all({ k: 'fire+', f }); }
  /** ไฟฉาย/คบที่ผู้เล่นถืออยู่ */
  lightOf(p: Pl): { r: number; cone: boolean } | null { if (!p.light) return null; const i = this.lamp(p); return i ? def(i.t).light! : null; }
  lamp(p: Pl): Item | undefined { const m = p.inv.find(i => i.u === p.eq.main && def(i.t).light && (i.c ?? 0) > 0); return m ?? p.inv.find(i => def(i.t).id === 'flashlight' && (i.c ?? 0) > 0); }

  /** วิทยุสื่อสารที่เปิดเครื่องอยู่และยังมีถ่าน */
  radio(p: Pl): Item | undefined { return p.inv.find(i => i.t === WALKIE && !!i.on && (i.c ?? 0) > 0); }

  // ───────── รับข้อความ ─────────
  message(c: Conn, data: string | Uint8Array): void {
    const p = this.who.get(c); if (p && ++p.msgs > 90) return;
    if (typeof data !== 'string') { if (!p || p.dead) return; const m = decodeUp(data); if (!m) return; if (m.t === 1) this.move(p, m.x, m.z, m.a, m.fl); else drive(this, p, m); return; }
    if (data.length > 6000) return; let m: C2S; try { m = JSON.parse(data) as C2S; } catch { return; } if (!m || typeof m !== 'object' || typeof m.k !== 'string') return;
    if (m.k === 'ping0') { c.send(JSON.stringify([{ k: 'pong', t: num(m.t, 0, 1e15) }])); return; } if (m.k === 'join') { this.join(c, m); return; } if (m.k === 'room') { c.send(JSON.stringify([this.room()])); return; }
    if (!p) return; this.dirty = true;
    if (this.combat.hear(p, m)) return;
    switch (m.k) {
      case 'chat': { if (this.time < p.talk) return; const t = text(m.m, 140); if (!t) return; p.talk = this.time + .5; this.all({ k: 'chat', id: p.id, n: p.name, m: t }); if (!p.dead) this.zeds.noise(p.x, p.z, 4); return; }
      case 'ping': this.all({ k: 'ping', id: p.id, x: num(m.x, 0, MAP), z: num(m.z, 0, MAP), t: Math.floor(num(m.t, 0, 9)) }); return;
      case 'mic': { const v = Math.floor(num(m.v, 0, 7)), s = Math.floor(num(m.s, 0, 65535)); if (v !== p.vo || s !== p.vs) { p.vo = v; p.vs = s; p.dPub = true; } return; }
      case 'vox': if (!p.dead && p.vo & VO.mic) { p.vox = Math.floor(num(m.l, 1, 3)); p.voxT = this.time + 1.1; } return;
      case 'rtc': { const q = this.pls.get(num(m.to, 0, 9)); if (q?.conn && q !== p && m.d && typeof m.d === 'object') this.to(q, { k: 'rtc', from: p.id, d: m.d }); return; }
      case 'ice': { if (this.time < p.iceT) return; p.iceT = this.time + 5; const put = (s: Ice[]): void => { if (p.conn === c) c.send(JSON.stringify([{ k: 'ice', s }])); }; if (this.ice) this.ice().then(put, () => put(STUN)); else put(STUN); return; }
      case 'respawn': this.respawn(p, m); return; case 'watch': p.watch = Math.floor(num(m.id, 0, 9)); return;
      case 'again': if (this.s.q.done) this.again(); return; case 'stay': if (this.s.q.done) this.stay(p); return;
      case 'book': this.book.send(p, !!m.o); return; case 'perk': choose(this, p, Math.floor(num(m.i, -1, 999))); return;
      case 'atk': case 'shoot': case 'shove': case 'reload': case 'throw': fight(this, p, m); return;
      case 'deal': this.gang.answer(p, m); return;
      case 'rule': if (this.time < this.ruleT) { this.tell(p, 'เพิ่งมีคนเปลี่ยนกติกา ลองอีกครั้ง', 'warn'); return; } this.ruleT = this.time + .4; setRules(this, p, m.o); return;
      case 'goal': this.board.goal(p, m); return; case 'pin': this.board.pin(p, m); return;
      case 'horde': if (!p.dead && p.down <= 0) this.base.call(p, Math.floor(num(m.n, 1, 3))); return;
      case 'shop': this.shop.answer(p, m); return;
      case 'fun': this.play.answer(p, m); return;
      case 'gear': if (!p.dead && p.down <= 0 && !this.s.q.done) this.gear?.hear(p, m); return;
      default: act(this, p, m);
    }
  }
  again(): void { this.reset(Math.floor(R() * 4294967295)); const m = JSON.stringify([this.room(true)]); for (const c of this.conns) c.send(m); }
  private move(p: Pl, x: number, z: number, a: number, fl: number): void {
    if (this.combat.still(p, x, z, a) || this.gear?.still(p, x, z, a)) return;
    if (p.veh) { p.a = a; return; } if (p.up) { p.a = a; p.fl = fl & (PF.aim | PF.sneak); return; } if (!Number.isFinite(x + z)) return; const d = Math.hypot(x - p.x, z - p.z); p.a = a; p.fl = fl & (PF.aim | PF.sneak | PF.run); if (p.sleep) { if (d > .25) this.wake(p); else return; } if (d < .004) return;
    if (d > p.budget + .3 || this.w.ray(p.x, p.z, x, z, edgeSolid) >= 0) { p.budget = Math.max(p.budget, 1); this.to(p, { k: 'tp', x: p.x, z: p.z }); return; }
    if (d > .03 && p.anim >= ACT.wai + HOLD && !isGearAct(p.anim)) p.anim = 0; p.budget -= d; p.mv += d; p.x = x; p.z = z; this.gear?.moved(p, d); if (p.job) { if (this.time < p.job.t0 + .5) { p.job.x = x; p.job.z = z; } else if (Math.hypot(x - p.job.x, z - p.job.z) > .6) this.stop(p); } if (p.cont) { const i = this.contInfo(p.cont); if (!i || i.d(x, z) > 2.6) { this.to(p, { k: 'cont', c: p.cont, n: '', cap: 0, items: null }); p.cont = ''; } }
  }

  // ───────── เดินเวลา ─────────
  /** มีคนเล่นอยู่ไหม ไม่มีให้หยุดโลกไว้ */
  get busy(): boolean { return this.who.size > 0; }
  tick(): void {
    this.tickN++; this.time += DT; const s = this.s; this.refresh(); const all = this.live, zz = all.length > 0 && all.every(p => p.sleep), rate = 24 / (this.opt.dayMin * 60) * (zz ? 30 : 1); if (rate !== this.rate) { this.rate = rate; this.envT = 0; }
    if (all.length) { s.hour += rate * DT; s.rain += clamp(this.rainTo - s.rain, -.02 * DT * (zz ? 30 : 1), .02 * DT * (zz ? 30 : 1)); }
    for (let i = this.later.length - 1; i >= 0; i--) if (this.later[i].t <= this.time) { const f = this.later[i].f; this.later.splice(i, 1); f(); }
    for (const p of this.pls.values()) { p.msgs = Math.max(0, p.msgs - 3); if (!p.conn || p.dead) continue; this.stepPl(p, DT); }
    this.flood.update(DT);
    this.gang.update(DT);
    this.shop.update(DT);
    this.play.update(DT);
    this.turf.update(DT); this.roam.update(DT); this.haul?.update(DT); this.gear?.update(DT);
    this.folk.update(DT); cars(this, DT); fires(this, DT); this.zeds.update(DT); this.beasts.update(DT); this.zeds.hordes(DT);
    this.combat.update();
    this.slow += DT; if (this.slow > .499) { this.slow = 0; survive(this, .5); this.events(.5); }
    if (this.tickN % 10 === 0) this.book.update(.5);
    while (this.hourN < s.hour) { this.hourN += 1; this.hourly(); }
    this.envT -= DT; if (this.envT <= 0) { this.envT = 6; for (const p of this.pls.values()) this.envMsg(p); }
    if (this.tickN % SNAP_EVERY === 0) this.snaps(); this.flush();
  }
  private envMsg(p: Pl): void { const s = this.s; this.to(p, { k: 'env', hour: +s.hour.toFixed(4), rain: +s.rain.toFixed(2), power: s.power, water: s.water, rate: this.live.length ? this.rate : 0, time: Math.round(this.time * 1000) }); }
  private stepPl(p: Pl, dt: number): void {
    this.flood.feet(p, dt);
    const s = p.s, v = p.mv / dt; p.run = (p.fl & PF.run) > 0 && !p.veh; p.spd += (Math.min(9, v) - p.spd) * .2; stepSteady(p.gunS, (p.fl & PF.aim) > 0, v, this.lv(p, 'guns'), dt); if (p.drag) dragStep(this, p); this.gear?.step(p, dt); const max = Math.max(1.2, moveSpeed({ sneak: false, run: true, aim: false, down: p.down > 0 }, s, 0, 1, this.lv(p, 'fit'))) * 1.25; p.budget = Math.min(p.budget + max * dt, max * 1.6);
    if (p.anim && this.time > p.animEnd) p.anim = 0; if (p.job && this.time >= p.job.end) { const j = p.job; p.job = null; this.to(p, { k: 'act0', ok: true }); j.done(); }
    // แรง
    const load = totalW(p.inv, p.eq) / this.cap(p), fit = this.lv(p, 'fit'); if (p.run && v > .5) { s.st = Math.max(0, s.st - 7 * dt * (load > 1 ? 1.5 : 1) * (1 - fit * .06) * mul(p, 'lungs', .67)); if (R() < dt * .5) this.xp(p, 'fit', 1); if (s.st <= 0) p.run = false; } else s.st = Math.min(Math.max(s.st - 6 * dt, stamCap(s)), s.st + (v > .3 ? 5 : 9) * dt * (1 + fit * .05) * (s.hu < 15 || s.th < 15 ? .5 : 1) * (s.bt >= 38 ? .6 : 1) * (s.co >= 35 ? .75 : 1) * (s.po > 30 ? .7 : 1) * (s.bl < 75 ? .75 : 1) * (p.buff.energy > this.s.hour ? 1.6 : 1)); if (p.drag && v > .4) s.st = Math.max(0, s.st - 6 * dt);
    this.book.walk(p); if (this.tickN % 10 === p.id % 10) this.gate(p);
    // เสียงฝีเท้า
    p.ghostT -= dt; if (v > .3 && p.ghostT <= 0) { p.ghostT = .7; const sn = (p.fl & PF.sneak) > 0; this.zeds.noise(p.x, p.z, (sn ? 1 : p.run ? 9 : 3.6) * (STEP[this.w.floor[idx(Math.floor(p.x), Math.floor(p.z))]] ?? 1) * (load > 1 ? 1.2 : 1) * (p.drag ? 1.3 : 1) * mul(p, 'soft', .67)); if (sn && this.zeds.list.some(z => (z.x - p.x) ** 2 + (z.z - p.z) ** 2 < 120 && z.tgt !== p.id)) this.xp(p, 'sneak', 1); } p.mv = 0;
    // เสียงพูดของคนจริงผ่านไมค์: ซอมบี้ได้ยินตามความดัง ย่องอยู่ถือว่ากระซิบ ส่วนวิทยุของคนที่ฟังอยู่ก็มีเสียงลอดออกมา
    if (p.vox && this.time < p.voxT) { p.voxN -= dt; if (p.voxN <= 0) { p.voxN = .8; this.noise(p.x, p.z, VOICE_R[p.vox] * ((p.fl & PF.sneak) > 0 ? .5 : 1)); if (p.rd && p.vo & VO.tx) for (const q of this.live) if (q !== p && q.rd) this.zeds.noise(q.x, q.z, 5); } } else p.vox = 0;
    if (p.rd && this.tickN % 40 === 0) { const w = this.radio(p); if (w) { w.c = Math.max(0, (w.c ?? 0) - .04 - (p.vox && p.vo & VO.tx ? .14 : 0)); if (!w.c) { this.tell(p, 'ถ่านวิทยุหมดแล้ว', 'warn'); p.dInv = true; } else if (Math.floor(w.c) % 5 === 0) p.dInv = true; } }
    if (p.sleep) { s.re = Math.min(100, s.re + 12.5 * p.bed * this.rate * dt); if (s.re >= 100 && (this.hod > 5.5 && this.hod < 18)) { this.wake(p); this.tell(p, 'ตื่นนอนแล้ว สดชื่นขึ้นมาก', 'good'); } }
    if (p.light) { const l = this.lamp(p); if (!l) { p.light = false; this.tell(p, 'ไฟดับแล้ว', 'warn'); p.meKey = ''; } else if (this.tickN % 40 === 0) { const d = def(l.t); l.c = Math.max(0, (l.c ?? 0) - (d.id === 'torch' ? .55 : .16)); if (Math.floor(l.c) % 5 === 0) p.dInv = true; if (l.c <= 0 && d.id === 'torch') { p.inv.splice(p.inv.indexOf(l), 1); if (p.eq.main === l.u) p.eq.main = 0; p.dInv = p.dPub = true; } } }
  }

  /** เดินหรือขับมาชนขอบพื้นที่ที่ยังไม่เปิด: บอกให้รู้ว่าไม่ได้ติดบั๊ก */
  private gate(p: Pl): void { if (this.time < (p.note.shut ?? 0)) return; const x = Math.floor(p.x), z = Math.floor(p.z), d = p.veh ? 4 : 1; if (![[d, 0], [-d, 0], [0, d], [0, -d]].some(([a, b]) => shut(x + a, z + b))) return; p.note.shut = this.time + 40; this.tell(p, 'ทางนี้ยังปิดอยู่ กำลังเปิดเพิ่มเร็ว ๆ นี้', 'info'); }

  /** ทุกชั่วโมงเกม */
  private hourly(): void {
    const s = this.s, h = this.hourN; if (h % 24 === 0) { const d = h / 24 + 1; this.big(`วันที่ ${d}`, d === 2 && this.opt.zed && this.opt.wave ? 'ระวังคืนนี้ให้ดี' : s.power ? '' : 'เมืองนี้มืดสนิทแล้ว'); this.dirty = true; }
    this.farm.hourly(); this.haul?.hourly(); this.gear?.hourly();
    for (const [id, o] of s.os) {
      const b = this.w.objs.get(id); if (!b) { s.os.delete(id); continue; } let ch = false;
      if (o.crop) { const c = o.crop, C = CROPS[c.k]; if (c.g < 1 && c.w > .05) { const up = this.opt.grow / C.hours * ((c.b ?? 0) & 1 ? 1.33 : 1); c.g = Math.min(1, c.g + up); ch = Math.floor(c.g * 8) !== Math.floor((c.g - up) * 8) || c.g >= 1; } c.w = clamp(c.w - ((c.b ?? 0) & 2 ? .0175 : .035) + s.rain * .5, 0, 1); }
      if (o.fire) { o.fire = Math.max(0, o.fire - 1 - s.rain * (this.w.indoor(b.x, b.z) ? 0 : 2)); ch = o.fire === 0; }
      if (o.gen?.on) { o.gen.f = Math.max(0, o.gen.f - .8 - .25 * this.base.load(b)); ch = true; if (!o.gen.f) { o.gen.on = false; this.fx('genoff', b.x, b.z); } }
      if (ch) this.setOs(id, o);
    }
    // ผ้าขาวม้าผึ่งไว้ก็แห้งใช้ใหม่ได้
    for (const p of this.pls.values()) if (p.s.wt < 50) for (const i of p.inv) if (i.t === TOWEL && (i.c ?? 0) < 4) { i.c = (i.c ?? 0) + 1; p.dInv = true; }
    if (s.rain > .2) for (const o of this.w.objs.values()) { const d = OBJS[o.t]; if (d.jar && !this.w.indoor(o.x, o.z)) { const st = s.os.get(o.id), j = jarOf(s, o); if (j < d.jar) { const n = { ...st, jar: Math.min(d.jar, j + s.rain * 14) }; s.os.set(o.id, n); this.all({ k: 'os', id: o.id, s: n }); } } }
    // ตู้เย็นที่มีไฟช่วยถนอมอาหาร
    for (const [k, c] of this.conts) if (k[0] === 'o' && c.length) { const o = this.w.objs.get(+k.slice(1)); if (o && (OBJS[o.t].id === 'fridge' || OBJS[o.t].id === 'cooler') && powered(s, o.x, o.z)) for (const i of c) if (i.f !== undefined && i.f >= 0) i.f++; }
    if (this.hod > 6 && this.hod < 7 && this.day <= 3 && s.power && this.opt.story) this.say(['', 'เสียงตามสาย: “ขอให้พี่น้องอยู่แต่ในบ้าน ปิดประตูให้มิดชิด…”', 'เสียงตามสาย: “ใครมีวิทยุสื่อสารที่ว่าการอำเภอ… ช่วยเรียกกำลังเสริมด้วย…”', 'เสียงตามสาย: “…ซ่า… พวกมันเข้ามาแล้ว… ซ่า…”'][this.day], 'info');
  }
  /** เหตุการณ์ตามแผน ตรวจทุกครึ่งวินาที */
  private events(dt: number): void {
    const s = this.s, P = this.plan, h = s.hour, n = this.live.length; if (!n) return; const pick = (): Pl => this.live[Math.floor(R() * n)];
    if (s.power && h > P.powerOff && this.opt.util < 2) { s.power = false; this.envT = 0; this.big('ไฟฟ้าดับทั้งเมือง', 'ตู้เย็นหยุดทำงาน ต้องพึ่งเครื่องปั่นไฟแล้ว', 'bad'); this.fx('powerdown', pick().x, pick().z, { r: 400 }); }
    if (s.water && h > P.waterOff && this.opt.util < 2) { s.water = false; this.envT = 0; this.big('น้ำประปาไม่ไหลแล้ว', 'ใช้น้ำฝนในโอ่ง หรือน้ำคลองต้มสุก', 'bad'); }
    if (h > P.rainAt) { if (this.rainTo > 0) { this.rainTo = 0; P.rainAt = h + rnd(10, 34); } else { this.rainTo = rnd(.35, 1); P.rainAt = h + rnd(2, 7); if (this.rainTo > .5) this.say('เมฆดำมาแล้ว ฝนกำลังจะตก', 'info'); } this.envT = 0; }
    if (s.rain > .55 && this.time > this.bolt && R() < dt * .05) { const d = rnd(.5, 2.6); this.bolt = this.time + 9; this.after(d, () => { this.boom = this.time + 2.4; }); this.fx('thunder', pick().x, pick().z, { b: +d.toFixed(2), r: 999 }); }
    if (h > P.wander) { P.wander = h + 1.5; refill(this); if (R() < .5) { const p = pick(), a = rnd(0, 6.28); this.zeds.noise(p.x + Math.sin(a) * 25, p.z + Math.cos(a) * 25, 60); } }
    this.base.update(dt); if (h > P.horde && (P.sw || Math.abs(P.horde - P.siege) < 14)) P.horde += 24; // คืนบุกใหญ่ไม่มีฝูงเล็กมาซ้ำ
    if (h > P.horde && (!this.opt.wave || !this.opt.zed)) P.horde += 24;
    if (h > P.horde) { P.horde += R() < .5 ? 24 : 48; const p = pick(), k = Math.round((8 + 4 * n + 3 * this.day) * [.6, 1, 1.35][this.opt.diff]), a = rnd(0, 6.28), g = this.zeds.spawnFar(k, p.x + Math.sin(a) * 12, p.z + Math.cos(a) * 12, 46, 60); if (g.length < k * .6) g.push(...this.zeds.spawnFar(k - g.length, p.x, p.z, 60, 115)); /* รอบตัวเป็นย่านสงบ ฝูงมาจากนอกย่าน */ for (const z of g) this.zeds.horde.add(z.id); if (g.length) { this.big('ฝูงซอมบี้กำลังมา', 'ปิดประตู ดับไฟ หรือเตรียมสู้', 'bad'); this.fx('horde', p.x + Math.sin(a) * 40, p.z + Math.cos(a) * 40, { r: 400 }); } }
    if (h > P.ghost) { P.ghost = (Math.floor(h / 24) + 1) * 24 + rnd(20.5, 24); if (this.isNight && this.opt.ghost && !P.sw && R() < .62 && this.day >= 2) { const p = pick(), kind = R() < .66 ? ZS.krasue : ZS.pret, a = rnd(0, 6.28), d = rnd(26, 36), x = clamp(p.x + Math.sin(a) * d, 8, MAP - 8), z = clamp(p.z + Math.cos(a) * d, 8, MAP - 8); if (!this.w.indoor(x, z)) { this.zeds.add(kind, x, z, { st: ZT.walk, wx: p.x, wz: p.z }); this.fx('howl', x, z, { r: 120 }); this.say('หมาหอนรับกันทั้งซอย… มีบางอย่างออกมา', 'ghost'); } } }
    if (h > P.heli) { P.heli += rnd(40, 80); if (!s.q.eta && this.opt.zed) { const p = pick(), a = rnd(0, 6.28), dx = Math.sin(a) * 170, dz = Math.cos(a) * 170; this.all({ k: 'heli', x0: p.x - dx, z0: p.z - dz, x1: p.x + dx, z1: p.z + dz, d: 34, t: Math.round(this.time * 1000) }); this.say('มีเฮลิคอปเตอร์บินผ่าน! เสียงมันจะดึงซอมบี้มา', 'warn'); for (let i = 0; i < 6; i++) this.after(6 + i * 4, () => { const k = (6 + i * 4) / 34; this.noise(p.x - dx + dx * 2 * k, p.z - dz + dz * 2 * k, 55); }); } }
    if (h > P.supply) { P.supply += rnd(50, 90); this.supply(); }
    this.finale(dt);
  }
  /** กล่องเสบียงกลางถนน */
  private supply(): void {
    const wild = R() < .25, out = this.live.filter(p => landOf(p.x, p.z) >= 0), by = out.length && R() < .3 + .6 * out.length / this.live.length ? out[Math.floor(R() * out.length)] : undefined; for (let t = 0; t < 80; t++) { const [x, z] = dropAt(this.w, wild && t < 60, t < 60 ? by : undefined), i = idx(x, z); if (this.w.floor[i] !== FL.asphalt || this.w.at[i] || this.w.bld[i] || this.live.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 1600)) continue; const o = this.addObj(OT('pcrate'), x, z, 0, 777 & 255), r = new Rng(hash(o.id * 31 ^ this.seed)); const c: Item[] = [...this.roll('guns', r), ...this.roll('med', r), ...this.roll('shop', r)]; if (r.chance(.35)) c.push(this.item('serum')); this.conts.set('o' + o.id, c); this.big('ทหารทิ้งกล่องเสบียง', 'มีควันแดงบอกตำแหน่ง ดูในแผนที่', 'good'); this.all({ k: 'ping', id: 0, x: x + .5, z: z + .5, t: 9 }); this.fx('smoke', x + .5, z + .5, { r: 400 }); this.zeds.noise(x, z, 40, 10); return; }
  }
  /** เรียก ฮ. แล้ว: นับถอยหลัง รับมือฝูง ขึ้นเครื่อง */
  private finale(dt: number): void {
    const s = this.s, q = s.q; if (!q.eta || q.done) return; const hx = this.w.quest.helix, hz = this.w.quest.heliz;
    if (!this.heliLanded) {
      this.waveT -= dt; if (this.waveT <= 0) { this.waveT = 36; const g = this.zeds.spawnFar(5 + 2 * this.live.length, hx, hz, 34, 50); for (const z of g) { z.gx = hx + rnd(-5, 5); z.gz = hz + rnd(-5, 5); z.mem = 40; this.zeds.horde.add(z.id); } this.zeds.noise(hx, hz, 70, 15); }
      const left = (q.eta - s.hour) / this.rate; if (left < 14 && !this.leaveT) { this.leaveT = 1; const a = rnd(0, 6.28); this.all({ k: 'heli', x0: hx + Math.sin(a) * 150, z0: hz + Math.cos(a) * 150, x1: hx, z1: hz, d: Math.max(6, left), land: true, t: Math.round(this.time * 1000) }); this.say('ได้ยินเสียงเฮลิคอปเตอร์แล้ว!', 'good'); }
      if (s.hour >= q.eta) { this.heliLanded = true; this.leaveT = 75; this.big('เฮลิคอปเตอร์ลงจอดแล้ว', 'รีบไปขึ้นที่สนามโรงเรียน', 'good'); this.noise(hx, hz, 70); } return;
    }
    this.leaveT -= dt; const here = this.live.filter(p => p.down <= 0 && Math.hypot(p.x - hx, p.z - hz) < 8); if (here.length === this.live.length && this.leaveT > 6) { this.leaveT = 6; this.say('ทุกคนขึ้นครบแล้ว กำลังจะออกตัว', 'good'); } if (this.leaveT === 30) this.say('เฮลิคอปเตอร์จะออกใน 30 วินาที', 'warn');
    if (this.leaveT <= 0) { const a = rnd(0, 6.28); this.all({ k: 'heli', x0: hx, z0: hz, x1: hx + Math.sin(a) * 170, z1: hz + Math.cos(a) * 170, d: 16, t: Math.round(this.time * 1000) }); if (!here.length) { q.eta = 0; this.heliLanded = false; this.leaveT = 0; this.all({ k: 'q', q }); this.big('เฮลิคอปเตอร์บินกลับไปแล้ว', 'ต้องเรียกใหม่อีกครั้ง', 'bad'); return; } for (const p of here) p.saved = true; q.done = true; this.all({ k: 'q', q }); this.all(this.ending()); this.dirty = true; }
  }
  private ending(): S2C { return { k: 'end', day: this.day, hours: Math.floor(this.s.hour - START_HOUR), ps: [...this.pls.values()].map(p => ({ name: p.name, prof: p.prof, kills: p.kills, saved: p.saved })), ppl: this.folk.alive(), ev: this.story.proofs, pg: this.story.pages }; }
  /** ส่งข่าวออกไปแล้ว แต่เลือกอยู่ต่อกับคนที่ฐาน: เมืองเดิมเดินต่อ เรียก ฮ. ได้อีกในวันถัดไป */
  private stay(by: Pl): void {
    const q = this.s.q, hx = this.w.quest.helix, hz = this.w.quest.heliz; q.done = false; q.eta = 0; q.next = +(this.s.hour + 24).toFixed(2); this.heliLanded = false; this.leaveT = this.waveT = 0; for (const p of this.pls.values()) { p.saved = false; p.prot = this.time + 12; } this.refresh();
    this.all({ k: 'q', q }); this.big('อยู่ต่อที่ดงร้าง', `${by.name} เลือกให้ทุกคนอยู่ต่อในเมืองนี้`, 'good'); for (const p of this.pls.values()) if (p.conn && p.dead) this.to(p, { k: 'dead', why: p.downBy, day: this.day, kills: p.kills });
    for (let t = 0; t < 60; t++) { const x = Math.floor(hx + rnd(-7, 7)), z = Math.floor(hz + rnd(-7, 7)), i = idx(x, z); if (!inMap(x, z) || this.w.at[i] || this.w.block[i] || this.w.bld[i]) continue; const o = this.addObj(OT('pcrate'), x, z, 0, 777 & 255), r = new Rng(hash(o.id * 53 ^ this.seed)); this.conts.set('o' + o.id, [this.item('firstaid'), this.item('antibio'), this.item('ammo9', 24), this.item('shell', 10), this.item('serum'), ...this.roll('shop', r), ...this.roll('shop', r)]); this.after(5, () => { this.say('นักบินทิ้งลังเสบียงไว้ให้ที่สนามโรงเรียน', 'good'); this.all({ k: 'ping', id: 0, x: x + .5, z: z + .5, t: 9 }); this.fx('smoke', x + .5, z + .5, { r: 400 }); }); break; } this.dirty = true;
  }

  // ───────── ส่งสถานะ ─────────
  private snaps(): void {
    const snap = (p: Pl): SnapP => { let fl = p.fl; if (p.light) fl |= PF.light; if (p.down > 0) fl |= PF.down; if (p.sleep) fl |= PF.sleep; if ((this.time < p.talk + 3 && p.talk > 0) || (p.vox && this.time < p.voxT)) fl |= PF.chat; return { id: p.id, x: p.x, z: p.z, a: p.a, fl, held: p.inv.find(i => i.u === p.eq.main)?.t ?? 0, act: (p.anim || this.gear?.act(p) || 0) | (p.animN << 6), hp: clamp(p.s.hp, 0, 255), veh: p.veh, seat: p.seat, up: p.up > 0, ail: (p.s.w.some(w => ['bandage', 'stitch', 'splint'].includes(needOf(w))) ? 1 : 0) | (p.drag ? 2 : 0) | (p.s.bt < 35.9 || p.s.co >= 35 || p.s.po > 45 || p.s.bl < 65 ? 4 : 0) | (p.s.w.some(w => w.p >= 5 && w.k > 1 && w.h < .7) ? 8 : 0) }; }, ps = this.live.map(snap), men = this.folk.seen().map(snap);
    for (const b of this.gang.men) men.push({ ...snap(b.p), hp: b.p.s.hp / b.max * 100 });
    if (this.shop.out) men.push(snap(this.shop.p));
    for (const p of this.pls.values()) {
      if (!p.conn) continue; const eye = p.dead ? this.live.find(q => q.id === p.watch) ?? this.live[0] ?? p : p, [X, Z] = this.gear?.eye(eye) ?? [eye.x, eye.z], R2 = VIEW_R * VIEW_R, vs: SnapV[] = [], as: SnapA[] = []; let zs: SnapZ[] = []; for (const v of this.vehs.values()) if (v.seats[0] || Math.abs(v.v) > .05 || (v.x - X) ** 2 + (v.z - Z) ** 2 < 900) if ((v.x - X) ** 2 + (v.z - Z) ** 2 < 14400) vs.push(v);
      if (this.shop.here && (this.shop.v.x - X) ** 2 + (this.shop.v.z - Z) ** 2 < 14400) vs.push(this.shop.v);
      for (const b of this.play.balls) if ((b.x - X) ** 2 + (b.z - Z) ** 2 < 2116) as.push(b.snap);
      const far: [number, Zed][] = []; for (const z of this.zeds.on) { const d = (z.x - X) ** 2 + (z.z - Z) ** 2; if (d < R2) far.push([d, z]); } if (far.length > 110) { far.sort((a, b) => a[0] - b[0]); far.length = 110; } zs = far.map(([, z]) => ({ id: z.id, x: z.x, z: z.z, a: z.a, st: z.st, kind: z.kind, blood: z.blood, fire: z.fire > 0, low: z.lame }));
      for (const b of this.beasts.list) if ((b.x - X) ** 2 + (b.z - Z) ** 2 < R2) as.push({ id: b.id, k: b.k, v: b.v, x: b.x, z: b.z, a: b.a, st: b.st, own: b.own }); p.conn.send(encodeSnap(this.time * 1000, men.length ? [...ps, ...men.filter(q => (q.x - X) ** 2 + (q.z - Z) ** 2 < R2)] : ps, vs, zs, as));
    }
  }
  private flush(): void {
    for (const p of this.pls.values()) {
      if (p.dPub) { p.dPub = false; this.all({ k: 'p', p: this.pub(p) }); } if (!p.conn) continue; if (p.dInv) { p.dInv = false; this.fixEq(p); const rd = !!this.radio(p); if (rd !== p.rd) { p.rd = rd; this.all({ k: 'p', p: this.pub(p) }); } p.out.push({ k: 'inv', inv: p.inv, eq: p.eq, xp: p.xp, ...(p.pk.length ? { pk: p.pk } : {}) }); }
      if (this.tickN % 5 === p.id % 5 || !p.meKey) { const s = p.s, r = Math.round, b = Object.keys(p.buff).filter(k => p.buff[k] > this.s.hour), m = { hp: r(s.hp), hu: r(s.hu), th: r(s.th), re: r(s.re), st: r(s.st), pa: r(s.pa), pn: r(s.pn), si: r(s.si), w: s.w.map(w => ({ ...w, h: +w.h.toFixed(2), i: +w.i.toFixed(1), ...(w.d === undefined ? {} : { d: +w.d.toFixed(1) }) })), bl: r(s.bl), wt: r(s.wt), bt: +s.bt.toFixed(1), co: r(s.co), po: r(s.po), ...(s.dg ? { dg: true } : {}), ...(b.length ? { buff: b } : {}), ...(p.down > 0 ? { dn: r(p.down) } : {}), ...(p.sleep ? { sl: true } : {}), ...(p.light ? { lt: true } : {}) }, k = JSON.stringify(m); if (k !== p.meKey) { p.meKey = k; p.out.push({ k: 'me', s: m }); } }
      if (p.out.length) { p.conn.send(JSON.stringify(p.out)); p.out = []; }
    }
  }
  /** ช่องสวมใส่ต้องชี้ไปที่ของที่ยังมีอยู่ */
  fixEq(p: Pl): void { let ch = false; for (const k of ['main', 'head', 'body', 'bag'] as const) if (p.eq[k] && !p.inv.some(i => i.u === p.eq[k])) { p.eq[k] = 0; ch = true; } if (ch) p.dPub = true; }

  // ───────── บันทึก/โหลด ─────────
  save(): string {
    const s = this.s; return JSON.stringify({
      map: MAP, lands: OPEN, // ไม่มี map = แผนที่ 256×256, 512 = แผนที่ 512×512, lands = เติมของในแผ่นดินใหม่แล้วกี่ผืน ดู grow.ts
      news: this.news.size ? [...this.news] : undefined,
      ver: 1, seed: this.seed, opt: this.opt, time: this.time, hour: s.hour, rain: s.rain, rainTo: this.rainTo, power: s.power, water: s.water, q: s.q, os: [...s.os], plan: this.plan, nid: this.nid, uid: this.uid, hourN: this.hourN,
      edges: [...this.edges], added: [...this.added.values()], gone: [...this.gone], edgeHp: [...this.edgeHp], lit: [...this.lit], questAt: [...this.questAt], conts: [...this.conts], items: [...this.items.values()], corpses: [...this.corpses.values()], vehs: [...this.vehs.values()].map(v => ({ ...v, seats: v.seats.map(() => 0), fl: v.fl & VF.lights, v: 0 })),
      flood: this.flood.save(),
      turf: this.turf.save(), roam: this.roam.save(), haul: this.haul?.save(), gear: this.gear?.save(),
      zeds: this.zeds.list.filter(z => !z.hd).map(z => [z.kind, +z.x.toFixed(1), +z.z.toFixed(1), Math.round(z.hp), z.id, z.who ?? 0, z.loot ?? 0, ...(z.lame ? [1] : [])]), beasts: this.beasts.list, pls: [...this.pls.values()].map(p => ({ ...p, conn: null, out: [], job: null, cont: '', veh: 0, sleep: false, meKey: '', drag: 0, vo: 0, vox: 0 })), story: this.story.save(), folk: this.folk.save(),
      book: this.book.save(),
      gang: this.gang.save(),
      board: this.board.save(),
      shop: this.shop.save(),
      play: this.play.save(),
      home: this.home.save(),
      tidy: this.tidied,
    });
  }
  private load(str: string): boolean {
    try {
      const d = JSON.parse(str); if (d.ver !== 1 || !d.seed) return false; this.seed = d.seed; this.opt = oldOpt(d.opt ?? {}); this.world(); const s = this.s; this.time = d.time; s.hour = d.hour; s.rain = d.rain; s.power = d.power; s.water = d.water; s.q = d.q; s.os = new Map(d.os); this.plan = { ...firstSiege(d.hour), ...d.plan }; this.nid = d.nid; this.uid = d.uid; this.hourN = d.hourN; this.rainTo = d.rainTo;
      const old = grow(d); this.news = new Set(d.news);
      this.edges = new Map(d.edges); for (const [e, [k, t]] of this.edges) this.w.setEdge(e, k, t); this.gone = new Set(d.gone); for (const id of this.gone) this.w.removeObj(id); for (const o of d.added as Obj[]) { this.added.set(o.id, o); this.w.addObj(o); } for (const [e, hp] of d.edgeHp as [number, number][]) this.wear(e, hp); this.lit = new Set(d.lit); this.questAt = new Map(d.questAt); this.conts = new Map(d.conts);
      this.home = new Home(this); this.home.load(d.home);
      for (const i of d.items) this.items.set(i.u, i); for (const c of d.corpses) this.corpses.set(c.id, { h: d.hour, ...c }); for (const v of d.vehs) this.vehs.set(v.id, { bat: 80, ...v }); for (const p of d.pls) this.pls.set(p.id, { ...body0(), ...p, pk: fitPerks(p.xp, p.pk), s: { ...BODY0, ...p.s, dg: undefined }, drag: 0, gunS: newSteady() }); this.zeds = new Zeds(this); for (const [kind, x, z, hp, id, who, loot, lame] of d.zeds) if (!isGhost(kind)) { const q = this.zeds.add(kind, x, z, { id, hp }); if (who) q.who = who; if (loot) q.loot = loot; if (lame) this.combat.lame(q); }
      for (const p of this.pls.values()) if (isHeld(p.anim)) p.anim = 0; // เซฟตอนโดนจับอยู่ โหลดแล้วถือว่าหลุด
      this.beasts = new Beasts(this); for (const b of d.beasts as Beast[]) { this.beasts.list.push(b); this.beasts.by.set(b.id, b); } this.base = new Base(this); for (const p of this.pls.values()) if (p.up && !this.w.objs.has(p.up)) p.up = 0;
      if (old) settle(this, d); open(this, old ? 0 : d.lands ?? 0);
      this.book.load(d.book);
      this.flood = new Flood(this, d.flood ?? null);
      this.gang = new Gang(this); this.gang.load(d.gang);
      this.board = new Board(this, d.board);
      this.shop = new Shop(this); this.shop.load(d.shop);
      this.play = new Play(this); this.play.load(d.play);
      this.farm = new Farm(this);
      this.turf = new Turf(this, d.turf); this.roam = new Roam(this, d.roam);
      this.story = new Story(this); this.folk = new Folk(this); this.folk.load(d.folk); if (d.story) this.story.load(d.story); else this.story.place(); this.haul = undefined; this.haul = new Haul(this, d.haul); this.gear = new Gear(this, d.gear); this.tidied = d.tidy ?? tidy(this, false); return true;
    } catch (e) { console.error('โหลดเซฟไม่ได้', e); for (const m of [this.pls, this.vehs, this.corpses, this.items, this.conts, this.edges, this.added, this.edgeHp, this.questAt]) m.clear(); this.gone.clear(); this.lit.clear(); return false; }
  }
}
/** ระยะที่ซอมบี้ได้ยินเสียงพูด: กระซิบ พูดปกติ ตะโกน */
const VOICE_R = [0, 2.5, 6, 16], STUN: Ice[] = [{ urls: 'stun:stun.cloudflare.com:3478' }];
const WALKIE = T('walkie'), TOWEL = T('pakaoma'), SPIKES = OT('spikes'), CANS = OT('canline');
/** เสียงฝีเท้าตามพื้น: หญ้าเบา กรวดกับน้ำดัง */
const STEP: Record<number, number> = { [FL.grass]: .8, [FL.dirt]: .85, [FL.wood]: 1.15, [FL.gravel]: 1.4, [FL.paddy]: 1.5, [FL.tile]: 1.05, [FL.sand]: .6, [FL.mud]: 1.2, [FL.salt]: 1.15, [FL.rock]: 1.05 };
const body0 = (): Pick<Pl, 'spd' | 'note' | 'stink' | 'pukeT' | 'coughT' | 'hide' | 'lit' | 'drag' | 'gunS' | 'vo' | 'vs' | 'vox' | 'voxT' | 'voxN' | 'rd' | 'iceT' | 'up' | 'pk'> => ({ up: 0, pk: [], vo: 0, vs: 0, vox: 0, voxT: 0, voxN: 0, rd: false, iceT: 0, spd: 0, note: {}, stink: 0, pukeT: 20, coughT: 15, hide: false, lit: false, drag: 0, gunS: newSteady() });
export const vehS = (v: Veh): VehS => ({ id: v.id, k: v.k, c: v.c, x: +v.x.toFixed(2), z: +v.z.toFixed(2), a: v.a, hp: Math.round(v.hp), fuel: +v.fuel.toFixed(2), key: v.key, seats: v.seats, fl: v.fl, bat: Math.round(v.bat), ...(v.flat ? { flat: true } : {}) });
export { angDiff, angTo, hash01, SPEED };
