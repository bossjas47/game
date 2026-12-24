/** สมุดสถิติ: นับสิ่งที่แต่ละคนทำ ปิดยอดทุกเช้า 06:00 แจกฉายาคนละหนึ่ง และเก็บสถิติของห้อง */
import { GROUP, MAIN, STATS, STAT_KEYS, TITLES, pack, pickTitles, trim, type BookS, type Count, type Day, type MornP, type MornS, type Rec, type RecS, type Stat } from '../shared/book';
import { ACT, BASE_R, ES, metalOf, planksOf } from '../shared/const';
import { totalW } from '../shared/inv';
import { def, type ItemDef } from '../shared/items';
import { PF } from '../shared/net';
import { hash } from '../shared/rng';
import { inCore } from '../shared/outer';
import { isBoat } from '../shared/boat';
import { NPC0 } from '../shared/story';
import { ZS } from '../shared/zombies';
import type { Man } from './folk';
import type { Game } from './game';
import type { Pl, Veh, Zed } from './types';

/** เก็บย้อนหลังกี่เช้า จำที่เก็บของกับกับดักได้กี่จุด */
const KEEP = 10, MINE = 240, TRAPS = 120;
const KITCHEN = new Set(['pan', 'pestle', 'knife', 'cleaver']), SPECIAL = new Set<number>([ZS.brute, ZS.screamer, ZS.crawler]);
/** เหตุการณ์ที่เกมส่งเสียงพร้อมชื่อคนทำอยู่แล้ว */
const SEEN: Record<string, Stat> = { drink: 'drink', puke: 'puke', cough: 'cough', level: 'level', cooked: 'cook', crafted: 'craft' };
/** 06:00 ครั้งถัดไปหลังชั่วโมง h */
const dawn = (h: number): number => (Math.floor((h - 6) / 24) + 1) * 24 + 6;
const num = (v: unknown): number => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; }, list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? v as Record<string, unknown> : {});
const counts = (v: unknown): Count => { const o: Count = {}, q = obj(v); for (const k of STAT_KEYS) { const n = num(q[k]); if (n) o[k] = n; } return o; };
/** ปัดเศษก่อนเก็บ เวลาเก็บละเอียดกว่าที่โชว์ เพราะบันทึกบ่อยแล้วเศษจะหายสะสม */
const slim = (m: Map<number, Count>): [number, Count][] => [...m].map(([id, c]) => [id, Object.fromEntries(Object.entries(c).map(([k, n]) => [k, +n.toFixed(3)])) as Count]);

export class Book {
  private day = new Map<number, Count>(); private all = new Map<number, Count>(); private rec: RecS = {}; private old: MornS[] = [];
  /** ชั่วโมงเกมที่จะปิดยอดครั้งต่อไป และผ่านคืนบุกใหญ่มาแล้วกี่คืนตอนปิดยอดครั้งก่อน */ private next = dawn(0); private sn = 0;
  /** ที่เก็บของที่มีคนเอาของไปใส่แล้ว หยิบคืนไม่นับว่าค้นเจอ */ private mine = new Set<string>();
  /** กับดักหนาม: ใครวางไว้ที่ไหน */ private traps = new Map<number, [number, number, number]>(); /** ไฟที่ใครขว้าง */ private flames: { p: number; x: number; z: number; t: number }[] = [];
  /** ท่าทางและเวลาพิมพ์ที่เห็นครั้งก่อน เปิดสมุดได้อีกเมื่อ */ private eyes = new Map<number, { a: number; n: number; talk: number; ask: number }>();
  constructor(private g: Game) {}

  // ───────── นับ ─────────
  private row(p: Pl): Count { let c = this.day.get(p.id); if (!c) this.day.set(p.id, c = {}); return c; }
  /** ยอดรวม คนที่เล่นมาก่อนมีสมุดเริ่มจากจำนวนที่เคยจัดการไว้ */
  private total(p: Pl): Count { let c = this.all.get(p.id); if (!c) this.all.set(p.id, c = p.kills > 0 ? { kill: p.kills } : {}); return c; }
  add(p: Pl, k: Stat, n = 1): void { if (p.id >= NPC0 || !(n > 0)) return; const a = this.row(p), b = this.total(p); a[k] = (a[k] ?? 0) + n; b[k] = (b[k] ?? 0) + n; }
  /** ค่าที่จำเฉพาะครั้งที่มากที่สุด */
  private most(p: Pl, k: Stat, n: number): void { const a = this.row(p), b = this.total(p); if (n > (a[k] ?? 0)) a[k] = n; if (n > (b[k] ?? 0)) b[k] = n; }
  of(p: Pl, all = false): Count { return (all ? this.all : this.day).get(p.id) ?? {}; }

  seen(t: string, id: number): void { const k = SEEN[t], p = k ? this.g.pls.get(id) : undefined; if (p) this.add(p, k); }
  /** ซอมบี้ตาย ต้องเรียกก่อนบวก kills ของคนนั้น */
  kill(z: Zed, by: Pl | null, how: string): void {
    if (!by) { const q = this.g.pls.get(how ? this.burner(z) : this.trapper(z)); if (q) this.add(q, how ? 'fire' : 'trap'); return; } if (by.id >= NPC0) return;
    const u = by.eq.main, held = u ? by.inv.find(i => i.u === u) : undefined, id = held ? def(held.t).id : '', a = by.anim; let k: Stat = 'toss';
    if (how === 'gun') k = id === 'slingshot' || id === 'crossbow' ? 'sling' : 'gun'; else if (by.veh && by.seat === 0) k = 'car'; else if (a === ACT.stomp) k = 'stomp'; else if (a === ACT.shove || a === ACT.muay) k = 'push'; else if (a === ACT.punch) k = 'fist';
    else if (a === ACT.swing || a === ACT.swing2 || a === ACT.stab) { k = 'melee'; if (KITCHEN.has(id)) this.add(by, 'kit'); } else if (this.g.beasts.list.some(b => b.own === by.id && !b.dead && Math.hypot(b.x - z.x, b.z - z.z) < 1.8)) k = 'dogk';
    this.add(by, 'kill'); this.add(by, k); if (SPECIAL.has(z.kind)) this.add(by, 'boss');
  }
  /** ไล่กระสือไปได้ นับรวมเป็นหนึ่งตัวเหมือนที่เกมนับ */
  ghost(p: Pl): void { this.add(p, 'kill'); this.add(p, 'ghost'); }
  /** ขวดไฟของใครตกตรงนี้ ซอมบี้ที่ไหม้แล้ววิ่งไปตายไกลออกไปก็ยังนับให้ */
  flame(p: Pl, x: number, z: number): void { this.flames.push({ p: p.id, x, z, t: this.g.time }); if (this.flames.length > 8) this.flames.shift(); }
  private burner(z: Zed): number { let id = 0, m = 18; for (const f of this.flames) { const d = Math.hypot(f.x - z.x, f.z - z.z); if (d < m && this.g.time - f.t < 26) { m = d; id = f.p; } } return id; }
  private trapper(z: Zed): number { const x = Math.floor(z.x), y = Math.floor(z.z); for (const [p, a, b] of this.traps.values()) if (a === x && b === y) return p; return 0; }
  shot(p: Pl, hit: number, head: number): void { this.add(p, 'shot'); if (hit) this.add(p, 'hit'); if (head) this.add(p, 'head'); }
  hurt(p: Pl, dmg: number, bite: boolean): void { this.add(p, 'dmg', dmg); if (bite) this.add(p, 'bite'); }
  /** หยิบของออกจากที่เก็บได้ n อย่าง */
  loot(p: Pl, key: string, k: string, n: number): void {
    if (k === 'put') { this.mine.add(key); if (this.mine.size > MINE) this.mine.delete(this.mine.values().next().value!); return; }
    if (!this.mine.has(key) && !(key[0] === 'c' && this.g.corpses.get(+key.slice(1))?.p)) this.add(p, 'loot', n);
  }
  ate(p: Pl, d: ItemDef, rot: boolean): void { if (d.cat === 'med') this.add(p, 'sniff'); else if (d.cat !== 'drink') this.add(p, 'eat'); if (d.id === 'coffee' || d.id === 'energy') this.add(p, 'pep'); if (rot) this.add(p, 'rot'); }
  /** สร้างเสร็จหนึ่งชิ้น oid = เลขของชิ้นที่เพิ่งวาง */
  built(p: Pl, id: string, oid: number): void { this.add(p, id.startsWith('sandbag') ? 'bag' : 'build'); if (id === 'crate') this.mine.add('o' + oid); const o = id === 'spikes' ? this.g.w.objs.get(oid) : undefined; if (!o) return; this.traps.set(oid, [p.id, o.x, o.z]); if (this.traps.size > TRAPS) this.traps.delete(this.traps.keys().next().value!); }
  /** ผู้เล่นเปลี่ยนสภาพประตูหน้าต่าง ต้องเรียกก่อนเปลี่ยนจริง */
  edge(id: number, e: number, k: number, s: number): void { const p = this.g.pls.get(id), w = this.g.w, was = w.getS(e); if (!p || w.getK(e) !== k) return; if (s & ES.broken && !(was & ES.broken)) this.add(p, 'smash'); if (planksOf(s) > planksOf(was) || metalOf(s) > metalOf(was)) this.add(p, 'plank'); }
  drive(p: Pl, v: Veh, m: number): void { const b = isBoat(v.k); this.add(p, b ? 'boat' : 'drive', m); for (const id of v.seats) { const q = id && id !== p.id ? this.g.pls.get(id) : undefined; if (q) this.add(q, b ? 'float' : 'ride', m); } }
  walk(p: Pl): void { if (p.mv <= 0 || p.down > 0) return; this.add(p, 'walk', p.mv); if ((p.s.wd ?? 1) < 1) this.add(p, 'wade', p.mv); if (p.run) this.add(p, 'run', p.mv); else if (p.fl & PF.sneak) this.add(p, 'sneak', p.mv); }
  /** คนในเรื่องมาถึงฐานครั้งแรก นับให้คนที่พามา ถ้าไม่รู้ก็คนที่อยู่ใกล้ที่สุด */
  brought(f: Man): void { const { g } = this, d = (q: Pl): number => Math.hypot(q.x - f.p.x, q.z - f.p.z), p = g.pls.get(f.l) ?? [...g.live].sort((a, b) => d(a) - d(b)).find(q => d(q) < 40); if (p) this.add(p, 'saved'); }

  /** ทุกครึ่งวินาที: นับเวลาและท่าทางของแต่ละคน แล้วดูว่าเช้าหรือยัง */
  update(dt: number): void {
    const { g } = this; if (!g.live.length || g.s.q.done) return; const hr = g.rate * dt, H = g.base.at(), dark = g.isNight;
    for (const p of g.pls.values()) {
      if (!p.conn) continue; this.add(p, 'on', hr); let e = this.eyes.get(p.id); if (!e) this.eyes.set(p.id, e = { a: 0, n: 0, talk: p.talk, ask: 0 }); if (p.talk > e.talk) { e.talk = p.talk; this.add(p, 'chat'); } if (p.dead) continue;
      const s = p.s, inn = !!g.w.indoor(p.x, p.z), left = p.animEnd - g.time; this.most(p, 'life', g.hour - p.born); if (p.vox && g.time < p.voxT) this.add(p, 'talk', dt); if (H && inn && Math.hypot(p.x - H[0], p.z - H[1]) < BASE_R) this.add(p, 'home', hr); if (p.sleep) { this.add(p, 'sleep', hr); continue; }
      if (p.up) this.add(p, 'tower', hr); else if (!inn && !p.veh) { if (dark) this.add(p, 'night', hr); if (g.rain > .2) this.add(p, 'rain', hr); } if (!inCore(p.x, p.z)) this.add(p, 'away', hr); if (s.pa > 70) this.add(p, 'fear', dt); if (s.hu < 15) this.add(p, 'hungry', hr); if (totalW(p.inv, p.eq) > g.cap(p)) this.add(p, 'heavy', hr);
      if (p.anim === ACT.dance) this.add(p, 'dance', dt); if (!p.anim || (p.anim === e.a && p.animN === e.n)) continue; e.a = p.anim; e.n = p.animN;
      if (e.a === ACT.shove || (e.a === ACT.muay && !p.job && left < .6)) this.add(p, 'shove'); else if (e.a === ACT.throw) this.add(p, 'throw'); else if (e.a === ACT.climb) this.add(p, 'climb'); else if (e.a === ACT.wai && !p.job) this.add(p, 'wai');
    }
    if (g.hour >= this.next && !g.base.on && !g.s.q.eta) this.morning();
  }

  // ───────── เช้า ─────────
  /** ปิดยอดของวัน แจกฉายา แล้วบอกทุกคน วันที่ไม่มีอะไรเกิดขึ้นเลยผ่านไปเงียบ ๆ */
  private morning(): void {
    const { g } = this, d = Math.floor(this.next / 24), who = [...this.day].filter(([id, c]) => c.on && g.pls.has(id)).sort((a, b) => a[0] - b[0]), sg = g.plan.sn > this.sn; this.next = dawn(g.hour); this.sn = g.plan.sn;
    if (who.some(([, c]) => STAT_KEYS.some(k => STATS[k][1] === 'n' && c[k]) || (c.walk ?? 0) > 40 || (c.sleep ?? 0) > 1 || (c.talk ?? 0) > 20)) {
      const was = this.old.slice(-3).reverse(), T = pickTitles(who.map(([id, c]): Day => ({ id, c, was: was.map(m => m.ps.find(q => q.id === id)?.t ?? -1) })), hash(g.seed ^ Math.imul(d, 7919))), sum: Count = {}; for (const k of GROUP) sum[k] = who.reduce((a, [, c]) => a + (c[k] ?? 0), 0);
      const m: MornS = { d, g: pack(sum), ...(sg ? { sg: 1 } : {}), ps: who.map(([id, c]): MornP => { const t = T.get(id)!; return { id, n: g.pls.get(id)!.name, t, v: TITLES[t].v(c), c: MAIN.map(k => trim(k, c[k] ?? 0)) }; }) };
      this.tally(d); this.old.push(m); if (this.old.length > KEEP) this.old.shift(); g.all({ k: 'morn', m }); g.dirty = true;
    }
    this.day.clear();
  }
  /** สถิติของห้อง นับจากวันที่กำลังเดินอยู่ด้วย เรียกซ้ำได้ */
  private tally(d: number): void {
    const best = (k: Rec, n: number, name: string): void => { const r = this.rec[k]; if (n > 0 && (!r || n > r[0])) this.rec[k] = [n, name, d]; }; let team = 0;
    for (const [id, c] of this.day) { const n = this.g.pls.get(id)?.name; if (n === undefined) continue; team += (c.kill ?? 0) + (c.fire ?? 0) + (c.trap ?? 0); for (const k of ['kill', 'life', 'loot', 'walk'] as const) best(k, trim(k, c[k] ?? 0), n); } best('team', team, '');
  }
  /** คนเพิ่งเข้ามา: บอกฉายาล่าสุดของทุกคน */
  hello(p: Pl): void { const m = this.old.at(-1); if (m) this.g.to(p, { k: 'morn', m, old: 1 }); }
  state(): BookS { const d = Math.floor(this.next / 24), rows = (m: Map<number, Count>): [number, Count][] => [...m].map(([id, c]) => [id, pack(c)]); this.tally(d); return { d, now: rows(this.day), all: rows(this.all), rec: this.rec, old: this.old }; }
  /** มีคนเปิดสมุดดู ถามถี่เกินไปไม่ตอบ all = ขอเช้าที่ผ่านมาด้วย */
  send(p: Pl, all: boolean): void { const { g } = this, e = this.eyes.get(p.id); if (e) { if (g.time < e.ask) return; e.ask = g.time + .8; } const b = this.state(); if (!all) delete b.old; g.to(p, { k: 'book', b }); }

  // ───────── บันทึก/โหลด ─────────
  reset(): void { for (const m of [this.day, this.all, this.mine, this.traps, this.eyes]) m.clear(); this.rec = {}; this.old = []; this.flames = []; this.next = dawn(this.g.hour); this.sn = this.g.plan.sn; }
  save(): object { const { g } = this; return { next: this.next, sn: this.sn, day: slim(this.day), all: slim(this.all), rec: this.rec, old: this.old, mine: [...this.mine].filter(k => g.conts.has(k)), traps: [...this.traps].filter(([id]) => g.w.objs.has(id)) }; }
  /** เซฟที่ยังไม่มีสมุดหรือข้อมูลเพี้ยน เริ่มนับใหม่โดยไม่กระทบส่วนอื่นของเมือง */
  load(v: unknown): void {
    this.reset(); const { g } = this, d = obj(v), h = num(d.next); try {
      for (const [m, l] of [[this.day, d.day], [this.all, d.all]] as const) for (const r of list(l)) { const [id, c] = list(r); if (g.pls.has(num(id))) m.set(num(id), counts(c)); } if (h > 0 && h <= dawn(g.hour)) this.next = h; if (d.sn !== undefined) this.sn = num(d.sn);
      for (const k of ['team', 'kill', 'life', 'loot', 'walk'] as const) { const r = list(obj(d.rec)[k]); if (num(r[0])) this.rec[k] = [num(r[0]), String(r[1] ?? ''), num(r[2])]; }
      for (const q of list(d.old).slice(-KEEP).map(obj)) if (num(q.d)) this.old.push({ d: num(q.d), g: counts(q.g), ...(q.sg ? { sg: 1 as const } : {}), ps: list(q.ps).map(obj).map(p => ({ id: num(p.id), n: String(p.n ?? ''), t: num(p.t), v: list(p.v).map(num), c: list(p.c).map(num) })) });
      for (const k of list(d.mine)) this.mine.add(String(k)); for (const r of list(d.traps)) { const [id, q] = list(r), t = list(q).map(num); if (num(id) && t.length === 3) this.traps.set(num(id), t as [number, number, number]); }
    } catch (e) { console.error('อ่านสมุดสถิติไม่ได้ เริ่มนับใหม่', e); this.reset(); }
    for (const p of g.pls.values()) { const c = this.total(p); if (p.kills > (c.kill ?? 0)) c.kill = p.kills; }
  }
}
