/** สำเนาของโลกฝั่งผู้เล่น: รับข้อมูลจากเซิร์ฟเวอร์ เดินล่วงหน้า และเกลี่ยการเคลื่อนไหวของคนอื่น */
import { newSteady, stepSteady } from '../shared/aim';
import { BODY0, noRun } from '../shared/body';
import { ACT, E, ES, MAP, PLAYER_R, TAU, angDiff, angTo, clamp, isWin, lerp } from '../shared/const';
import { OBJS, VEHS, carPush } from '../shared/defs';
import { generate } from '../shared/outer';
import { BAND0, NO_GANG, THUGS, type GangS } from '../shared/gang';
import { DRIVER, NO_SHOP, SELLER, type ShopS } from '../shared/shop';
import { NO_FUN, type FunS } from '../shared/play';
import { RUSH } from '../shared/combat';
import { can, mul } from '../shared/perks';
import { capOf, moveSpeed, totalW } from '../shared/inv';
import { def, type Item } from '../shared/items';
import { DEFAULTS, PF, VF, encodeDrive, encodeMove, type C2S, type CorpseS, type Eq, type FireS, type GItem, type MeS, type Options, type PubP, type S2C, type SiegeS, type Snap, type SnapA, type SnapP, type SnapV, type SnapZ, type VehS } from '../shared/net';
import { PROFS, SKILL_KEYS, levelOf, type Skill } from '../shared/recipes';
import { startAt } from '../shared/start';
import type { Actor, ObjState, Quest, State } from '../shared/state';
import { NO_BOARD, type BoardS } from '../shared/board';
import { NO_STORY, NPC0, WHO, chapters, type Chapter, type FolkS, type StoryS } from '../shared/story';
import { edgeSolid, idx, inMap, World, type Obj } from '../shared/world';
import { ZT, isGhost } from '../shared/zombies';
import { depthAt, wade, type Tide } from '../shared/flood';
import { boatDrive } from './boat';
import { ACT2, WIND } from '../shared/combat';
import { Dash } from './dash';
import { Kit } from './gear/kit';
import { pedal } from './gear/wheelskit';
import { isGearAct } from '../shared/gear/acts';
import { applyHome, type HomeMsg, type Redraw } from '../shared/home';
import type { Keep, Look } from './render/chars';

/** ตำแหน่งที่เกลี่ยแล้ว จากสแนปช็อต 10 ครั้ง/วินาที */
export class Track {
  x = 0; z = 0; a = 0; v = 0; vx = 0; vz = 0; ph = 0; seen = 0; private b: number[] = [];
  push(t: number, x: number, z: number, a: number): void { const b = this.b, n = b.length; if (!n) { this.x = x; this.z = z; this.a = a; } else if (t <= b[n - 4]) return; else if (Math.hypot(x - b[n - 3], z - b[n - 2]) > 6) { b.length = 0; this.x = x; this.z = z; } b.push(t, x, z, a); if (b.length > 20) b.splice(0, 4); }
  at(t: number, dt: number): void {
    const b = this.b, n = b.length; if (!n) return; let i = n - 4; while (i > 0 && b[i] > t) i -= 4; let x: number, z: number, a: number;
    if (i >= n - 4) { const o = n - 4, p = n - 8, k = p >= 0 ? clamp((t - b[o]) / Math.max(30, b[o] - b[p]), 0, .9) : 0; x = b[o + 1] + (p >= 0 ? (b[o + 1] - b[p + 1]) * k : 0); z = b[o + 2] + (p >= 0 ? (b[o + 2] - b[p + 2]) * k : 0); a = b[o + 3]; }
    else { const j = i + 4, k = clamp((t - b[i]) / (b[j] - b[i]), 0, 1); x = lerp(b[i + 1], b[j + 1], k); z = lerp(b[i + 2], b[j + 2], k); a = b[i + 3] + angDiff(b[i + 3], b[j + 3]) * k; }
    if (dt > 0) { const vx = (x - this.x) / dt, vz = (z - this.z) / dt, f = 1 - Math.exp(-dt * 10); this.vx += (vx - this.vx) * f; this.vz += (vz - this.vz) * f; this.v = Math.hypot(this.vx, this.vz); } this.x = x; this.z = z; this.a = a;
  }
}
export interface RP extends Track { id: number; s: SnapP; act: number; actN: number; actT: number; actD: number; look?: Look; lk: string; aim: number; rec: number; /** ย่อ 0–1 และแฟลชตอนโดนตี */ sn: number; fl2: number }
export interface RZ extends Track { id: number; s: SnapZ; st: number; stT: number; look?: Look; /** ใช้โมเดลเฉพาะตัวแล้ว */ own?: boolean; alpha: number; flash: number; vis: boolean; chk: number }
export interface RA extends Track { id: number; s: SnapA; c0: number; t0: number; c1: number; t1: number; w: number; fl2: number }
export interface RV extends Track { id: number; d: VehS; s: SnapV; roll: number }
export interface RC { c: CorpseS; look?: Look; keep: Keep; t: number; /** กำลังถูกลากไปที่ [x, z, มุม] */ to?: [number, number, number]; /** เน่าแล้ว */ old?: boolean }
const mk = <T extends Track>(o: object): T => Object.assign(new Track(), o) as T;
/** คนในเรื่อง เขียนรูปแบบเดียวกับข้อมูลผู้เล่น จะได้ใช้ป้ายชื่อและตัวละครชุดเดียวกัน */
const FOLK: PubP[] = WHO.map((w, i) => ({ id: NPC0 + i, name: w.n, prof: w.prof, look: w.look, head: 0, body: 0, bag: 0, on: true, dead: false, kills: 0 }));
/** กลุ่มโจร ชื่อหัวหน้าเปลี่ยนตามกลุ่มที่ย้ายเข้ามา */
const BAND: PubP[] = THUGS.map((w, i) => ({ id: BAND0 + i, name: w.n, prof: 0, look: w.look, head: 0, body: 0, bag: 0, on: true, dead: false, kills: 0 }));

export interface Handlers { msg(m: S2C): void; ready(first: boolean): void; edge(e: number, from: number, to: number, k: number): void; obj(x: number, z: number): void; item(): void; crop(id: number): void; world(): void }
/** ระยะเวลาของท่าที่เล่นครั้งเดียวจบ */
const DUR: Record<number, number> = { [ACT.swing]: .62, [ACT.swing2]: .85, [ACT.stab]: .5, [ACT.shove]: .55, [ACT.stomp]: .7, [ACT.throw]: .7, [ACT.shoot]: .22, [ACT.reload]: 1.9, [ACT.climb]: 1.1, [ACT.hit]: .35, [ACT.punch]: .46, [ACT.muay]: .55, [ACT.drink]: 1.4, [ACT.wai]: 1.6, [ACT.wave]: 2.4, [ACT.point]: 2.4, [ACT.puke]: 1.8, [ACT.cough]: .8 };
Object.assign(DUR, { [ACT2.dodge]: .42, [ACT2.wind]: WIND.keep, [ACT2.heavy]: .9, [ACT2.low]: .7, [ACT2.held]: 9, [ACT2.pull]: .65, [ACT2.trip]: 9 });
export const actDur = (a: number): number => DUR[a] ?? 1;

export class Sim implements State {
  w = new World(); seed = 0; id = 0; token = ''; opt: Options = DEFAULTS; on = false;
  os = new Map<number, ObjState>(); eh = new Map<number, number>(); /** คืนบุกใหญ่ */ siege: SiegeS = { at: 0, w: 0, d: -1, left: 0, n: 0 }; /** ยืนอยู่บนหอคอยเลขนี้ */ up = 0; hour = 8; rain = 0; power = true; water = true; q: Quest = { parts: 0, eta: 0, done: false }; /** จดหมายที่เจอแล้ว ผู้รอดชีวิต และคนที่ขอความช่วยเหลืออยู่ */ story: StoryS = NO_STORY; rate = 0; lit = new Set<number>();
  pubs = new Map<number, PubP>(); pls = new Map<number, RP>(); zeds = new Map<number, RZ>(); beasts = new Map<number, RA>(); vehs = new Map<number, RV>(); corpses = new Map<number, RC>(); items = new Map<number, GItem>(); fires = new Map<number, FireS>(); /** หน้าตาของศพผู้เล่นที่ลุกขึ้นมาเป็นซอมบี้ */ who = new Map<number, NonNullable<CorpseS['p']>>();
  /** รถพุ่มพวง */ shop: ShopS = NO_SHOP;
  /** กิจกรรมกับเพื่อน */ fun: FunS = NO_FUN;
  /** ท่าทีของกลุ่มโจร ราคาที่กำลังขอ และของที่โดนเอาไป */ gang: GangS = NO_GANG;
  inv: Item[] = []; eq: Eq = { main: 0, head: 0, body: 0, bag: 0 }; xp = Object.fromEntries(SKILL_KEYS.map(k => [k, 0])) as Record<Skill, number>; me: MeS = { hp: 100, hu: 80, th: 80, re: 90, st: 100, pa: 0, pn: 0, si: 0, w: [], ...BODY0 };
  /** น้ำหลาก */ tide?: Tide;
  /** เป้าหมายของทีมและหมุดบนแผนที่ */ board: BoardS = NO_BOARD;
  /** สภาพของแต่ละย่าน และฝูงเร่ร่อนที่มีคนเห็น */ turf: import('../shared/turf').TurfRow[] = []; roam: import('../shared/roam').HerdS[] = [];
  /** ตัวเรา (คำนวณเองทันที ไม่รอเซิร์ฟเวอร์) */
  x = 0; z = 0; a = 0; vx = 0; vz = 0; ph = 0; fl = 0; dead = false; act = 0; actT = -9; actD = 1; cool = 0; stam = 100; /** ความนิ่งของมือตอนเล็ง */ steady = newSteady(); /** เซจนถึงเวลานี้เพราะเพิ่งโดนตี */ slowT = 0;
  private off = -Infinity; private jit = 40; private sent = { t: 0, x: 0, z: 0, a: 0, fl: 0 }; private carHit = 0; now = 0; job: { n: string; t: number; d: number } | null = null; ping = 0;
  /** ก้าวหลบและตอนโดนจับ */ dodge = new Dash(this);
  /** ไอเทมใช้งาน: เข็นรถ หามเปล ว่ายน้ำ ส่องกล้อง บังคับโดรน */ kit = new Kit(this);
  /** บ้านของผู้เล่นเปลี่ยน ต้องวาดใหม่ตรงไหนบ้าง */ onHome: (m: HomeMsg, r: Redraw) => void = () => undefined;
  constructor(public send: (d: string | Uint8Array) => void, private h: Handlers) {}
  /** ส่งคำสั่ง โดยส่งตำแหน่งล่าสุดนำไปก่อน เซิร์ฟเวอร์จะได้วัดระยะจากจุดที่ยืนอยู่จริง ไม่ใช่จุดเมื่อครู่ */
  cmd(m: C2S): void { if (m.k !== 'ping0' && this.on && !this.dead && !this.car) { this.sent.t = -1; this.push(); } this.send(JSON.stringify(m)); }
  get pub(): PubP | undefined { return this.pubs.get(this.id); }
  /** ข้อมูลที่ใช้แสดงตัวของผู้เล่นหรือคนในเรื่อง */
  pubOf(id: number): PubP | undefined { return this.pubs.get(id) ?? FOLK[id - NPC0] ?? BAND[id - BAND0] ?? (id === DRIVER ? SELLER : undefined); }
  /** ตอนของเรื่องตามสถานการณ์ตอนนี้ */
  get tale(): Chapter[] { const q = this.q, n = [0, 1, 2, 3].filter(i => q.parts & (1 << i)).length; return chapters(this.story, { hour: this.hour, flag: !!this.flag, nights: this.siege.n, parts: n, at: !!q.at, eta: q.eta, out: q.done || q.next !== undefined }); }
  /** สถานะของคนในเรื่อง ไม่ใช่คนในเรื่อง = ไม่มี */
  folk(id: number): FolkS | undefined { return id < NPC0 ? undefined : this.story.ppl.find(p => p.w === id - NPC0); }
  get prof(): number { return this.pub?.prof ?? 0; }
  /** ความสามารถพิเศษที่เลือกไว้ */ pk: number[] = []; /** ตีเร็วขึ้นถึงเมื่อไร (ความสามารถเครื่องร้อน) */ hot = 0;
  /** เพิ่งจัดการได้หนึ่งตัว สั้นกว่าเวลาจริงของเซิร์ฟเวอร์นิดหนึ่งเผื่อสายหน่วง */
  heat(): void { if (can(this, 'rush')) this.hot = this.now + RUSH.t - .4; }
  /** ตอนนี้ตีเร็วขึ้นกี่เท่า */
  get pace(): number { return this.now < this.hot ? RUSH.k : 1; }
  get actor(): Actor { return { inv: this.inv, prof: PROFS[this.prof] ?? PROFS[0], xp: this.xp, pk: this.pk }; }
  lv(s: Skill): number { return levelOf(this.xp[s] ?? 0); }
  get cap(): number { return capOf(this.inv, this.eq, PROFS[this.prof] ?? PROFS[0], this.lv('fit'), this); }
  get load(): number { return totalW(this.inv, this.eq); }
  get held(): Item | undefined { return this.inv.find(i => i.u === this.eq.main); }
  get down(): boolean { return (this.me.dn ?? 0) > 0; }
  /** ข้อมูลรถที่เรานั่งอยู่ */
  get car(): RV | undefined { const v = this.pls.get(this.id)?.s.veh; return v ? this.vehs.get(v) : undefined; }
  /** หอคอยที่ยืนอยู่ */
  get post(): { x: number; z: number } | undefined { return this.up ? this.w.objs.get(this.up) : undefined; }
  get seat(): number { return this.pls.get(this.id)?.s.seat ?? 0; }
  get day(): number { return Math.floor(this.hour / 24) + 1; }
  /** เวลาของเซิร์ฟเวอร์ (มิลลิวินาที) โดยประมาณ */
  get server(): number { return performance.now() + this.off; }
  ghostOk(): boolean { return this.on && !this.dead && !this.down && !this.me.sl && !this.q.done; }

  /** สร้างเมืองจาก seed ถ้ายังไม่มี หรือมีการแก้ไขค้างอยู่ */
  build(seed: number, fresh = false): void { if (this.seed === seed && !fresh) return; this.seed = seed; this.w = generate(seed); this.h.world(); }
  msg(m: S2C): void {
    switch (m.k) {
      case 'room': this.pubs.clear(); for (const p of m.ps) this.pubs.set(p.id, p); this.opt = m.opt; if (!this.on || m.again) { this.build(m.seed, !!m.again); if (!this.on) this.hour = m.hour; } if (m.again) { this.on = false; this.story = NO_STORY; this.board = NO_BOARD; this.turf = []; this.roam = []; } break;
      case 'hi': {
        const back = this.on && this.seed === m.seed; if (back || this.w.rev > this.w0) this.build(m.seed, true); else this.build(m.seed); const w = this.w; this.id = m.id; this.token = m.token; this.opt = m.opt; startAt(w, m.opt.home, m.seed); this.hour = m.hour; this.q = m.q; this.story = m.story; this.power = m.power; this.water = m.water; this.rain = m.rain; this.off = -Infinity;
        for (const id of m.del) w.removeObj(id); for (const o of m.add) w.addObj({ id: o[0], t: o[1], x: o[2], z: o[3], r: o[4], v: o[5] }); for (const [e, k, s] of m.edges) w.setEdge(e, k, s); this.os = new Map(m.os); this.eh = new Map(m.eh); this.siege = m.siege; this.up = m.up; this.lit = new Set(m.lit); this.items = new Map(m.items.map(i => [i.u, i])); this.fires = new Map(m.fires.map(f => [f.id, f])); this.corpses.clear(); this.who.clear(); for (const c of m.corpses) this.corpse(c, true);
        this.vehs.clear(); for (const v of m.vehs) this.veh(v); this.pubs.clear(); for (const p of m.ps) this.pubs.set(p.id, p); this.pls.clear(); this.zeds.clear(); this.beasts.clear(); this.x = m.x; this.z = m.z; this.dead = this.pub?.dead ?? false; this.job = null; this.act = 0; this.dodge.clear(); this.kit.clear(); const first = !this.on; this.on = true; this.h.ready(first); break;
      }
      case 'p': this.pubs.set(m.p.id, m.p); { const r = this.pls.get(m.p.id); if (r) r.lk = ''; } break;
      case 'bye': this.pubs.delete(m.id); this.pls.delete(m.id); break;
      case 'inv': this.inv = m.inv; this.eq = m.eq; this.xp = m.xp; this.pk = m.pk ?? []; break;
      case 'me': this.me = m.s; if (Math.abs(m.s.st - this.stam) > 12) this.stam = m.s.st; break;
      case 'tp': this.x = m.x; this.z = m.z; if (m.a !== undefined) this.a = m.a; this.up = m.up ?? 0; this.dead = false; this.sent.x = m.x; this.sent.z = m.z; break;
      case 'home': case 'tile': case 'paint': case 'note': case 'objm': this.onHome(m, applyHome(this.w, m)); break;
      case 'edge': { const from = this.w.getS(m.e), k0 = this.w.getK(m.e); this.w.setEdge(m.e, m.t, m.s); this.h.edge(m.e, k0 === m.t ? from : m.s, m.s, k0); break; }
      case 'eh': if (m.p < 100) this.eh.set(m.e, m.p); else this.eh.delete(m.e); break; case 'siege': this.siege = m.s; break;
      case 'obj+': { const o = m.o; this.w.addObj({ id: o[0], t: o[1], x: o[2], z: o[3], r: o[4], v: o[5] }); this.h.obj(o[2], o[3]); break; }
      case 'obj-': { const o = this.w.removeObj(m.id); this.os.delete(m.id); if (o) { this.h.crop(m.id); this.h.obj(o.x, o.z); } break; }
      case 'os': if (m.s) this.os.set(m.id, m.s); else this.os.delete(m.id); this.h.crop(m.id); break;
      case 'gi+': this.items.set(m.i.u, m.i); this.h.item(); break; case 'gi-': this.items.delete(m.u); this.h.item(); break;
      case 'co+': this.corpse(m.c, false); break; case 'co-': this.corpses.delete(m.id); break; case 'cm': { const r = this.corpses.get(m.id); if (r) r.to = [m.x, m.z, m.a]; break; }
      case 'v': this.veh(m.v); break; case 'v-': this.vehs.delete(m.id); break;
      case 'env': this.hour = m.hour; this.rain = m.rain; this.power = m.power; this.water = m.water; this.rate = m.rate; break;
      case 'lit': if (m.on) this.lit.add(m.i); else this.lit.delete(m.i); break;
      case 'act': this.job = { n: m.n, t: this.now, d: m.d }; break; case 'act0': this.job = null; break;
      case 'fire+': this.fires.set(m.f.id, m.f); break; case 'fire-': this.fires.delete(m.id); break;
      case 'tide': this.tide = m.s; break;
      case 'hold': this.dodge.hold(m.n, m.g, !!m.l); break;
      case 'opt': this.opt = m.opt; break; case 'board': this.board = m.s; break;
      case 'shop': this.shop = m.s; break;
      case 'turf': this.turf = m.s; break; case 'roam': this.roam = m.s; break;
      case 'fun': this.fun = m.s; break;
      case 'gang': this.gang = m.s; BAND[0].name = m.s.b; break;
      case 'q': this.q = m.q; break; case 'st': this.story = m.s; break; case 'dead': this.dead = true; this.job = null; this.dodge.clear(); break; case 'pong': this.ping = Math.round(performance.now() - m.t); break;
      case 'fx': if (m.t === 'hurt' && m.p === this.id) { this.cool = Math.max(this.cool, this.now + .12); this.slowT = this.now + .55; } if (m.t === 'shot') { const r = this.pls.get(m.p ?? 0); if (r) r.rec = 1; } break;
    }
    this.kit.msg(m); this.h.msg(m);
  }
  /** w.rev หลังสร้างเมืองเสร็จใหม่ ๆ ใช้ดูว่ามีการแก้ไขแล้วหรือยัง */
  private get w0(): number { return this._w === this.w ? this._r : ((this._w = this.w), (this._r = this.w.rev)); }
  private _w?: World; private _r = 0;
  private corpse(c: CorpseS, old: boolean): void { if (c.p) this.who.set(c.id, c.p); this.corpses.set(c.id, { c, keep: {}, t: old ? -9 : this.now }); const z = this.zeds.get(c.id); if (z) this.zeds.delete(c.id); }
  private veh(d: VehS): void {
    const o = this.vehs.get(d.id); if (!o) { const v = mk<RV>({ id: d.id, d, s: { id: d.id, x: d.x, z: d.z, a: d.a, v: 0, steer: 0, fl: d.fl }, roll: 0 }); v.x = d.x; v.z = d.z; v.a = d.a; this.vehs.set(d.id, v); return; } const mine = (o.d.seats[0] === this.id && d.seats[0] === this.id) || this.kit.owns(d.id); o.d = d; o.s.fl = mine ? (o.s.fl & ~VF.engine) | (d.fl & VF.engine) | (d.fl & VF.lights) : d.fl; if (!mine || Math.hypot(o.x - d.x, o.z - d.z) > 3) { o.x = o.s.x = d.x; o.z = o.s.z = d.z; o.a = o.s.a = d.a; if (mine) o.s.v = 0; }
  }
  snap(s: Snap): void {
    const t = s.time, now = performance.now(), o = t - now; if (o > this.off) this.off = this.off === -Infinity ? o : o; else { this.jit += ((this.off - o) - this.jit) * .05; this.off -= .4; } const n = this.now;
    for (const p of s.ps) { let r = this.pls.get(p.id); if (!r) this.pls.set(p.id, r = mk<RP>({ id: p.id, s: p, act: 0, actN: p.act >> 6, actT: -9, actD: 1, lk: '', aim: 0, rec: 0, sn: 0, fl2: 0 })); r.push(t, p.x, p.z, p.a); const c = p.act & 63, k = p.act >> 6; if (c !== r.act || (k !== r.actN && c)) { r.act = c; r.actN = k; r.actT = n; const M = def(p.held).melee; r.actD = c <= 3 && c && M ? M.time : c === ACT.reload ? def(p.held).gun?.reload ?? 1.8 : actDur(c); } r.s = p; r.seen = t; }
    for (const z of s.zs) { let r = this.zeds.get(z.id); if (!r) { this.zeds.set(z.id, r = mk<RZ>({ id: z.id, s: z, st: z.st, stT: n - 2, alpha: 0, flash: 0, vis: false, chk: 0 })); r.ph = z.id * 1.7; if (this.corpses.has(z.id)) this.corpses.delete(z.id); } r.push(t, z.x, z.z, z.a); if (z.st !== r.st || (z.st === ZT.attack && n - r.stT > 1.1)) { r.st = z.st; r.stT = n; } r.s = z; r.seen = t; }
    for (const a of s.as) { let r = this.beasts.get(a.id); if (!r) this.beasts.set(a.id, r = mk<RA>({ id: a.id, s: a, c0: a.st, t0: a.id * .37, c1: a.st, t1: 0, w: 0, fl2: 0 })); r.push(t, a.x, a.z, a.a); if (a.st !== r.c0) { r.c1 = r.c0; r.t1 = r.t0; r.w = 1; r.c0 = a.st; r.t0 = 0; } r.s = a; r.seen = t; }
    for (const v of s.vs) { const r = this.vehs.get(v.id); if (!r) continue; if ((r.d.seats[0] === this.id && this.pls.get(this.id)?.s.veh === v.id) || this.kit.owns(v.id)) { r.seen = t; continue; } r.push(t, v.x, v.z, v.a); r.s = v; r.seen = t; }
    for (const m of [this.pls, this.zeds, this.beasts] as Map<number, Track>[]) for (const [k, r] of m) if (r.seen !== t) m.delete(k);
  }
  /** เดินเวลาและเกลี่ยตำแหน่งทุกตัวในเฟรมนี้ */
  frame(dt: number): void {
    this.now += dt; if (this.rate) this.hour += this.rate * dt; const t = this.server - 105 - clamp(this.jit * 1.6, 0, 160);
    for (const r of this.pls.values()) { r.at(t, dt); r.aim += ((r.s.fl & PF.aim ? 1 : 0) - r.aim) * Math.min(1, dt * 10); r.rec = Math.max(0, r.rec - dt * 5); r.ph += r.v * dt * TAU / (r.v > 3.2 ? 2.35 : r.s.fl & PF.sneak ? 1.05 : 1.5); }
    for (const r of this.zeds.values()) { r.at(t, dt); r.ph += r.v * dt * TAU / (r.v > 1.9 ? 2 : 1.15); r.flash = Math.max(0, r.flash - dt * 7); }
    for (const r of this.beasts.values()) { r.at(t, dt); r.w = Math.max(0, r.w - dt * 5); } stepSteady(this.steady, (this.fl & PF.aim) > 0, Math.hypot(this.vx, this.vz), this.lv('guns'), dt);
    for (const r of this.corpses.values()) { const o = r.to; if (!o) continue; const c = r.c, k = 1 - Math.exp(-dt * 9), dx = o[0] - c.x, dz = o[1] - c.z; c.x += dx * k; c.z += dz * k; c.a += angDiff(c.a, o[2]) * k; r.keep.row = undefined; if (Math.abs(dx) + Math.abs(dz) < .01) r.to = undefined; }
    for (const v of this.vehs.values()) if (!(v === this.car && this.seat === 0) && !this.kit.owns(v.id)) { v.at(t, dt); if (v.seen < t - 1500) v.v = 0; }
  }
  /** เดินตามปุ่ม: mx,mz ทิศในโลก ความแรง 0–1 */
  walk(dt: number, mx: number, mz: number, o: { run: boolean; sneak: boolean; aim: boolean; face: number | null }): void {
    this.me.wd = this.up || this.car ? 1 : wade(depthAt(this, this.x, this.z));
    if (this.dodge.step(dt)) return;
    if (this.kit.step(dt, mx, mz)) { this.vx = this.vz = 0; return; }
    const ok = this.ghostOk() || (this.down && !this.dead); let m = Math.min(1, Math.hypot(mx, mz)), v = 0; if (!ok || this.car) { this.vx = this.vz = 0; return; }
    if (this.up) { this.vx = this.vz = 0; const to = o.face ?? (m > .08 ? angTo(mx, mz) : this.a); this.a += angDiff(this.a, to) * (1 - Math.exp(-dt * (o.face !== null ? 24 : 9))); this.stam = Math.min(100, this.stam + dt * 9); this.fl = (o.aim ? PF.aim : 0) | (o.sneak ? PF.sneak : 0); this.push(); return; }
    const run = o.run && !o.sneak && !o.aim && this.me.st > 1 && this.stam > 1 && m > .5 && !noRun(this.me) && !this.kit.calm(), swim = this.kit.swim(), X0 = this.x, Z0 = this.z, my = this.pls.get(this.id), hold = (this.now < this.slowT ? .55 : 1) * (my?.act === ACT.puke && this.now - my.actT < 1.8 ? .15 : 1); if (this.act === ACT.climb && this.now - this.actT < this.actD) m = 0;
    if (m > .08) { v = moveSpeed({ sneak: o.sneak, run, aim: o.aim, down: this.down }, this.me, this.load, this.cap, this.lv('fit'), this) * (run ? 1 : Math.max(.35, m)) * hold * this.kit.pace(); const l = Math.hypot(mx, mz), x0 = this.x, z0 = this.z; let dx = mx / l * v * dt, dz = mz / l * v * dt; [dx, dz] = this.bump(dx, dz); [this.x, this.z] = this.w.move(this.x, this.z, dx, dz, PLAYER_R, swim); for (const q of this.vehs.values()) { const c = this.kit.owns(q.id) ? null : carPush({ k: q.d.k, x: q.x, z: q.z, a: q.a }, this.x, this.z, PLAYER_R); if (c) [this.x, this.z] = this.w.move(this.x, this.z, c[0] - this.x, c[1] - this.z, PLAYER_R, swim); } const f = 1 - Math.exp(-dt * 14); this.vx += ((this.x - x0) / dt - this.vx) * f; this.vz += ((this.z - z0) / dt - this.vz) * f; }
    else { const k = Math.exp(-dt * 16); this.vx *= k; this.vz *= k; } const to = o.face ?? (m > .08 ? angTo(mx, mz) : this.a); const tn = this.kit.turn() * dt; this.a += clamp(angDiff(this.a, to) * (1 - Math.exp(-dt * (o.face !== null ? 24 : 13))), -tn, tn);
    this.kit.after(dt, X0, Z0);
    const s = Math.hypot(this.vx, this.vz); this.ph += s * dt * TAU / (s > 3.2 ? 2.35 : o.sneak ? 1.05 : 1.5) * (this.back() ? -1 : 1); this.stam = clamp(run && s > 3 ? Math.min(this.stam, this.me.st + 3) - dt * 8 * mul(this, 'lungs', .67) : this.stam + dt * 9, 0, Math.min(100, this.me.st + 10)); this.fl = (o.aim ? PF.aim : 0) | (o.sneak ? PF.sneak : 0) | (run && s > 2.8 ? PF.run : 0); this.push();
  }
  back(): boolean { return this.vx * Math.sin(this.a) + this.vz * Math.cos(this.a) < -.25; }
  /** ซอมบี้ที่ยืนขวางเดินทะลุไม่ได้ */
  bump(dx: number, dz: number): [number, number] {
    for (const z of this.zeds.values()) { if (z.st === ZT.down || z.st === ZT.dead || isGhost(z.s.kind)) continue; const ex = z.x - this.x, ez = z.z - this.z, d = Math.hypot(ex, ez), R = z.s.kind === 10 ? .62 : .44; if (d >= R || d < .02) continue; const nx = ex / d, nz = ez / d, k = dx * nx + dz * nz; if (k > 0) { dx -= nx * k; dz -= nz * k; } } return [dx, dz];
  }
  /** ส่งตำแหน่งเดี๋ยวนี้ ไม่ต้องรอรอบ */ flush(): void { this.sent.t = -1; this.push(); }
  push(): void {
    const s = this.sent, now = this.now, mv = Math.hypot(this.x - s.x, this.z - s.z) > .015, turn = Math.abs(angDiff(this.a, s.a)) > .06; if (now - s.t < (mv ? .075 : .1) || !(mv || turn || this.fl !== s.fl)) return; this.send(encodeMove(this.x, this.z, this.a, this.fl)); s.t = now; s.x = this.x; s.z = this.z; s.a = this.a; s.fl = this.fl;
  }
  /** หันไปทางนี้ทันทีเพื่อให้เซิร์ฟเวอร์รู้ก่อนโจมตี */
  face(a: number): void { this.a = a; }
  play(a: number, d: number): void { this.act = a; this.actT = this.now; this.actD = d; }

  /** ขับรถ: gas -1..1, steer -1..1 หรือ dir = ทิศที่อยากไป (จอยสติ๊กบนมือถือ) */
  drive(dt: number, gas: number, steer: number, o: { brake: boolean; horn: boolean }): number {
    const bt = this.car; if (bt && this.seat === 0 && VEHS[bt.d.k].boat) return boatDrive(this, bt, dt, gas, steer, o.brake);
    if (bt && this.seat === 0 && VEHS[bt.d.k].pedal) return pedal(this, bt, dt, gas, steer, o.brake, o.horn);
    const v = this.car; if (!v || this.seat !== 0) return 0; const D = VEHS[v.d.k], s = v.s, on = (s.fl & VF.engine) > 0, flat = !!v.d.flat, tune = can(this, 'tune'), top = D.top * (v.d.hp < D.hp * .25 ? .6 : 1) * (flat ? .5 : 1) * (tune ? 1.15 : 1), acc = D.acc * (tune ? 1.25 : 1); let sp = s.v; const w = this.w, fl = inMap(Math.floor(v.x), Math.floor(v.z)) ? w.floor[idx(Math.floor(v.x), Math.floor(v.z))] : 0, soft = fl === 8 ? .35 : fl === 0 || fl === 1 ? .72 : 1;
    if (on && gas) { if (gas > 0) sp += (sp < 0 ? 12 : acc * (1 - Math.max(0, sp) / (top * soft))) * gas * dt; else sp += (sp > .3 ? -13 : -D.acc * .7 * (1 + sp / 5)) * -gas * dt; } const drag = (o.brake ? 16 : on && gas ? .25 : 2.2) + (Math.abs(sp) > top * soft ? 8 : 0); sp = Math.abs(sp) < drag * dt ? 0 : sp - Math.sign(sp) * drag * dt; sp = clamp(sp, -5, top);
    s.steer += clamp(steer - s.steer, -4.5 * dt, 4.5 * dt); v.a += (s.steer * D.turn * (flat ? .75 : 1) * clamp(sp / 4.5, -1, 1) * (1 - .45 * Math.abs(sp) / D.top) + (flat ? sp * .018 : 0)) * dt; let hit = 0; const nx = v.x + Math.sin(v.a) * sp * dt, nz = v.z + Math.cos(v.a) * sp * dt, r = Math.min(D.hw, .8), L = D.hl - r * .8; let px = 0, pz = 0;
    for (const o2 of L > .5 ? [L, 0, -L] : [0]) { const cx = nx + Math.sin(v.a) * o2, cz = nz + Math.cos(v.a) * o2, [qx, qz] = w.move(cx, cz, 0, 0, r); if (Math.hypot(qx - cx, qz - cz) > .012) { px += qx - cx; pz += qz - cz; hit = 1; } } for (const q of this.vehs.values()) if (q !== v) { const d = Math.hypot(q.x - nx, q.z - nz), R = (D.hl + VEHS[q.d.k].hl) * .62; if (d < R && d > .01) { px += (nx - q.x) / d * (R - d); pz += (nz - q.z) / d * (R - d); hit = 1; } }
    if (hit) { const l = Math.hypot(px, pz) || 1, into = -(Math.sin(v.a) * px + Math.cos(v.a) * pz) / l * Math.sign(sp || 1), imp = Math.abs(sp) * Math.max(0, into); if (imp > 3 && this.now > this.carHit) { this.carHit = this.now + .4; this.cmd({ k: 'crash', v: +imp.toFixed(1) }); } else hit = 0; sp *= 1 - Math.max(0, into) * .9; const m = Math.min(1, .5 / l); px *= l > .5 ? m : 1; pz *= l > .5 ? m : 1; }
    if (!hit || w.ray(v.x, v.z, nx + px, nz + pz, edgeSolid) < 0) { v.x = nx + px; v.z = nz + pz; } s.v = sp; v.v = Math.abs(sp); v.roll += (-s.steer * sp * .006 - v.roll) * Math.min(1, dt * 6); s.x = v.x; s.z = v.z; s.a = v.a; s.fl = (s.fl & (VF.engine | VF.lights)) | (o.horn ? VF.horn : 0) | (o.brake || (gas < 0 && sp > 0) ? VF.brake : 0); this.x = v.x; this.z = v.z; this.a = v.a;
    const q = this.sent; if (this.now - q.t > .08 && (Math.abs(sp) > .02 || s.fl !== q.fl || hit)) { q.t = this.now; q.fl = s.fl; this.send(encodeDrive(s)); } return hit;
  }
  /** ประตูที่เปิดอยู่ วาดเอียง */
  static open(k: number, s: number): number { return (k === E.door || k === E.pdoor || k === E.gate || k === E.shutter || isWin(k)) && s & ES.open ? 1 : 0; }
  /** ธงฐานของเมืองนี้ */
  get flag(): Obj | undefined { this.look(); return this.fObj; }
  /** จดหมายและกล่องที่ซ่อนไว้ซึ่งยังวางอยู่ในเมือง */
  get papers(): readonly Obj[] { this.look(); return this.fPap; }
  private look(): void { if (this.fRev === this.w.rev) return; this.fRev = this.w.rev; this.fObj = undefined; this.fPap = []; for (const o of this.w.objs.values()) { const d = OBJS[o.t].id; if (d === 'baseflag') this.fObj = o; else if (d === 'note' || d === 'stash') this.fPap.push(o); } }
  private fRev = -1; private fObj?: Obj; private fPap: Obj[] = [];
  mates(): PubP[] { return [...this.pubs.values()].filter(p => p.id !== this.id); }
}
export { MAP, OBJS };
