/** กล้องส่องทางไกล เสื้อคลุมกลิ่นซอมบี้ กล้องมองกลางคืน และโดรน */
import { bleeding } from '../../shared/body';
import { ACT, MAP, clamp } from '../../shared/const';
import { VEHS } from '../../shared/defs';
import { depthAt } from '../../shared/flood';
import { ACT3 } from '../../shared/gear/acts';
import { FLY, LOOK, NIGHT, SMELL, cloakOf } from '../../shared/gear/scout';
import { count } from '../../shared/inv';
import { T, def, type Item } from '../../shared/items';
import { PF, VF, type C2S } from '../../shared/net';
import type { Op } from '../../shared/state';
import { ZS } from '../../shared/zombies';
import { letGo } from '../body';
import type { Game } from '../game';
import type { Corpse, Pl, Zed } from '../types';
import type { Part, Why } from './part';

const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** สั่งได้โดยไม่ต้องละตาจากกล้อง */
const QUIET = new Set(['light', 'close', 'cancel', 'book', 'goal', 'pin', 'note', 'rule']);
/** กลิ่นบนตัวคนหนึ่ง: ซอมบี้รู้ตัวถึงเวลา loud, n กับ on = ที่บอกหน้าจอไปล่าสุด, sick = เตือนเรื่องแผลเปิดแล้ว เริ่มเสี่ยงเมื่อ */
interface Smell { loud: number; n: number; on: boolean; sick: number }
/** โดรนที่บินอยู่หนึ่งลำ ของชิ้นนี้ไม่อยู่ในกระเป๋าใครจนกว่าจะลงพื้น: own = คนบังคับกำลังบังคับอยู่ ไม่งั้นบินกลับเอง, t = ได้ตำแหน่งล่าสุดเมื่อ, run = ระยะที่บินได้อีกตอนนี้, hum = ส่งเสียงครั้งต่อไปเมื่อ */
interface Fly { it: Item; x: number; z: number; a: number; own: boolean; t: number; run: number; hum: number }

export class Scout implements Part {
  /** คนที่กำลังส่องกล้อง: จุดที่มองเทียบกับตัว */ private looks = new Map<number, { dx: number; dz: number }>(); /** ตามองอยู่ที่อื่น: ซอมบี้ใกล้ตัวกี่ตัวที่บอกไปล่าสุด */ private near = new Map<number, number>(); private t = 0; private tick = 0;
  /** คนที่ใส่เสื้อคลุมที่ยังมีกลิ่น */ private smell = new Map<number, Smell>(); /** เตือนเรื่องทาเลือดทั้งที่มีแผลเปิดไปแล้วถึงเวลา */ private dare = new Map<number, number>(); /** คนที่เปิดกล้องมองกลางคืนอยู่ */ private eyes = new Set<number>(); /** ลูกเต๋าของเสื้อคลุม บททดสอบเปลี่ยนได้ */ dice: () => number = Math.random;
  /** โดรนที่บินอยู่ ตามเลขคนบังคับ */ private flies = new Map<number, Fly>(); private sky = false; private skyT = 0;
  constructor(private g: Game, d?: { fly?: [number, number, Item][] }) { if (Array.isArray(d?.fly)) for (const q of d.fly) if (Array.isArray(q) && ok(q[0]) && ok(q[1]) && q[2]?.t === T('drone')) { const [x, z] = this.land(q[0], q[1]); g.dropItem({ ...q[2], n: 1 }, x, z); } }
  /** เซฟตอนโดรนบินอยู่: โหลดกลับมาแล้ววางอยู่ข้างคนบังคับ */
  save(): unknown { return this.flies.size ? { fly: [...this.flies].map(([id, q]) => { const p = this.g.pls.get(id); return [+(p?.x ?? q.x).toFixed(1), +(p?.z ?? q.z).toFixed(1), q.it]; }) } : undefined; }

  // ───────── กล้องส่องทางไกล ─────────
  /** on = เริ่มหรือเลิกส่อง ไม่บอก on = เลื่อนจุดที่มอง ซึ่งไม่ทำให้เริ่มส่องใหม่ถ้าเพิ่งโดนตีจนหลุดไป */
  private gaze(p: Pl, on: unknown, x: unknown, z: unknown): void {
    const g = this.g; if (on === false) { this.looks.delete(p.id); return; } let q = this.looks.get(p.id);
    if (!q) { if (!on) return; const no = !count(p.inv, 'binocs') ? 'ไม่มีกล้องส่องทางไกลในกระเป๋า' : p.veh ? 'ลงจากรถก่อนถึงจะส่องกล้องได้' : p.sleep ? 'ตื่นก่อนถึงจะส่องกล้องได้' : g.combat.holds.has(p.id) ? 'โดนจับอยู่ ดิ้นให้หลุดก่อน' : ''; if (no) { g.tell(p, no, 'warn'); g.to(p, { k: 'gear', o: 'look', on: false }); return; } g.stop(p); letGo(g, p); q = { dx: 0, dz: 0 }; this.looks.set(p.id, q); }
    if (ok(x) && ok(z)) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), k = d > LOOK.R ? LOOK.R / d : 1; q.dx = dx * k; q.dz = dz * k; }
  }
  /** ตามองอยู่ที่อื่น: บอกว่ามีซอมบี้กี่ตัวใกล้ตัวหรือกำลังพุ่งมาหา */
  private watch(p: Pl): void { let n = 0; for (const z of this.g.zeds.list) { const d = (z.x - p.x) ** 2 + (z.z - p.z) ** 2; if (d < LOOK.NEAR ** 2 || (z.tgt === p.id && d < 400)) n++; } if (n === (this.near.get(p.id) ?? 0)) return; this.near.set(p.id, n); this.g.to(p, { k: 'gear', o: 'near', n }); }

  // ───────── เสื้อคลุมกลิ่นซอมบี้ ─────────
  /** ทาเลือดจากศพ มีแผลเปิดอยู่ต้องกดซ้ำเพื่อยืนยันก่อน */
  corpse(p: Pl, c: Corpse, f: Op): boolean {
    if (f.op !== 'smear') return false; const g = this.g; if (bleeding(p.s) && g.opt.infect && g.time > (this.dare.get(p.id) ?? 0)) { this.dare.set(p.id, g.time + 9); g.tell(p, 'มีแผลเปิดอยู่ เลือดซอมบี้เข้าแผลแล้วอาจติดเชื้อ พันแผลก่อนดีกว่า ถ้าจะทาเลยให้กดอีกครั้ง', 'bad'); return true; }
    g.job(p, f.n, f.t, ACT.search, () => {
      const it = cloakOf(p.inv, p.eq.body); if (!it || !g.corpses.has(c.id)) return; it.c = 100; p.dInv = true; g.fx('smear', c.x, c.z, { p: p.id, r: 20 }); g.xp(p, 'sneak', 4);
      if (bleeding(p.s) && g.opt.infect && !p.infected && this.dice() < SMELL.CUT) { p.infected = true; g.tell(p, 'เลือดซอมบี้เข้าแผลแล้ว รู้สึกแสบร้อนแปลก ๆ', 'bad'); }
      g.tell(p, p.eq.body === it.u ? 'เหม็นได้ที่แล้ว ค่อย ๆ เดิน อย่าวิ่งและอย่าส่งเสียง' : 'ทาแล้ว ใส่เสื้อคลุมก่อนเดินเข้าไปหาฝูง', 'good'); this.wear(p, 0);
    }); return true;
  }
  /** กลิ่นจางลงเรื่อย ๆ เร็วขึ้นมากกลางฝน และหมดทันทีเมื่อลงน้ำ */
  private wear(p: Pl, sec: number): void {
    const g = this.g, it = p.eq.body ? p.inv.find(i => i.u === p.eq.body && def(i.t).smell && (i.c ?? 0) > 0) : undefined; let q = this.smell.get(p.id); if (!it) { if (q) { this.smell.delete(p.id); g.to(p, { k: 'gear', o: 'smell', n: 0 }); this.stains(); } return; }
    if (!q) { q = { loud: 0, n: -1, on: false, sick: 0 }; this.smell.set(p.id, q); this.stains(); }
    const v = p.veh ? g.vehs.get(p.veh) : undefined, wet = g.rain > .05 && !g.w.indoor(p.x, p.z) && !g.gear?.roof(p) && !(v && !VEHS[v.k].open), h = sec * g.rate, was = it.c ?? 0, sea = !v && !p.up && (g.w.isWater(p.x, p.z) || depthAt(g.s, p.x, p.z) > SMELL.WADE); let c = sea ? 0 : Math.max(0, was - (SMELL.WEAR + (wet ? SMELL.RAIN * Math.min(1, g.rain) : 0)) * h);
    if ((v && v.fl & VF.engine) || (p.vox > 1 && g.time < p.voxT)) this.stir(p); if (c < .05) c = 0; it.c = c; if (Math.ceil(c / 4) !== Math.ceil(was / 4)) p.dInv = true;
    if (!c) { g.tell(p, sea ? 'น้ำชะกลิ่นซอมบี้ออกหมดแล้ว' : wet ? 'ฝนชะกลิ่นซอมบี้ออกหมดแล้ว' : 'กลิ่นซอมบี้จางหมดแล้ว หาศพทาใหม่', 'warn'); p.dInv = true; this.wear(p, 0); return; }
    if (bleeding(p.s) && g.opt.infect && !p.infected) { if (!q.sick) { q.sick = g.time + 10; g.tell(p, 'แผลเปิดอยู่ใต้เสื้อคลุมเปื้อนเลือดซอมบี้ เสี่ยงติดเชื้อ รีบพันแผลหรือถอดออก', 'bad'); } else if (g.time > q.sick && this.dice() < SMELL.SEEP * h) { p.infected = true; g.tell(p, 'เลือดซอมบี้ซึมเข้าแผลแล้ว รู้สึกแสบร้อนแปลก ๆ', 'bad'); } } else if (q.sick && !bleeding(p.s)) q.sick = 0;
    const n = Math.ceil(c), on = g.time >= q.loud; if (n !== q.n || on !== q.on) { q.n = n; q.on = on; g.to(p, { k: 'gear', o: 'smell', n, on }); }
  }
  /** ทำอะไรที่ศพไม่ทำ: ซอมบี้รู้ตัวไปอีกพักหนึ่ง */
  private stir(p: Pl): void { const q = this.smell.get(p.id); if (!q) return; q.loud = this.g.time + SMELL.LOUD; if (q.on) { q.on = false; this.g.to(p, { k: 'gear', o: 'smell', n: q.n, on: false }); } }
  /** ใครมีเลือดซอมบี้ทาอยู่บนเสื้อคลุม ให้ทุกเครื่องวาด */
  private stains(to?: Pl): void { const m = { k: 'gear' as const, o: 'stain', l: [...this.smell.keys()] }; if (to) this.g.to(to, m); else this.g.all(m); }
  /** ตัวกรีดร้องดมออกเสมอ ตัวคลานรู้เมื่ออยู่ใกล้ ตัวที่ไล่อยู่แล้วต้องทิ้งห่างก่อน */
  hide(p: Pl, z: Zed): boolean {
    const g = this.g, q = this.smell.get(p.id); if (!q || g.time < q.loud || z.kind === ZS.screamer) return false; const d = Math.hypot(p.x - z.x, p.z - z.z); if ((z.kind === ZS.crawler && d < 2.5) || (z.tgt === p.id && d < SMELL.CHASE)) return false;
    if (d < SMELL.TOUCH && p.spd > .5 && !(p.fl & PF.sneak) && this.dice() < SMELL.SPOT * .2) { this.stir(p); g.tell(p, 'มันได้กลิ่นคนใต้เสื้อคลุมแล้ว!', 'bad'); g.fx('sniff', z.x, z.z, { r: 24 }); return false; }
    if (!z.tgt && !z.sg && z.mem > 0 && (z.gx - p.x) ** 2 + (z.gz - p.z) ** 2 < 1.5) z.mem = 0; return true;
  }
  fight(p: Pl): boolean { this.stir(p); return false; }

  // ───────── กล้องมองกลางคืน ─────────
  /** เปิดหรือปิด ยังไม่ได้สวมก็สวมให้เลย ไฟฉายดับเองเพราะไฟจ้าเกินไปสำหรับกล้อง */
  private night(p: Pl, on: boolean): void {
    const g = this.g; if (on && !this.eyes.has(p.id)) {
      const all = p.inv.filter(i => def(i.t).nv), it = all.find(i => i.u === p.eq.head) ?? all.sort((a, b) => (b.c ?? 0) - (a.c ?? 0))[0], no = !it ? 'ไม่มีกล้องมองกลางคืน' : !((it.c ?? 0) > 0) ? 'ถ่านกล้องหมดแล้ว ใส่ถ่านไฟฉายเพื่อชาร์จ' : p.sleep ? 'ตื่นก่อนถึงจะเปิดกล้องได้' : ''; if (!it || no) { g.tell(p, no, 'warn'); this.dark(p, false); return; }
      if (p.eq.head !== it.u) { p.eq.head = it.u; p.dInv = p.dPub = true; } if (p.light) { p.light = false; p.meKey = ''; } this.eyes.add(p.id); g.fx('nvon', p.x, p.z, { p: p.id, r: 10 }); this.dark(p, true);
    } else if (!on) this.shut(p);
  }
  private shut(p: Pl): void { if (!this.eyes.delete(p.id)) return; this.g.fx('nvoff', p.x, p.z, { p: p.id, r: 10 }); this.dark(p, false); }
  /** บอกเจ้าตัวว่ากล้องเปิดอยู่ไหม และบอกทุกคนว่าใครเปิดอยู่ */
  private dark(p: Pl, on: boolean): void { this.g.to(p, { k: 'gear', o: 'nv', on }); this.g.all({ k: 'gear', o: 'nvs', l: [...this.eyes] }); }
  private burn(p: Pl, sec: number): void {
    const g = this.g, it = p.inv.find(i => i.u === p.eq.head && def(i.t).nv); if (!it || p.sleep) { this.shut(p); return; } const was = it.c ?? 0, c = it.c = Math.max(0, was - NIGHT.USE * sec * g.rate); if (Math.ceil(c) !== Math.ceil(was)) p.dInv = true; if (was > NIGHT.LOW && c <= NIGHT.LOW) g.tell(p, 'ถ่านกล้องมองกลางคืนใกล้หมด', 'warn');
    if (!c) { g.tell(p, 'ถ่านกล้องหมดแล้ว ใส่ถ่านไฟฉายเพื่อชาร์จ', 'warn'); this.shut(p); }
  }

  // ───────── โดรน ─────────
  /** ปล่อยขึ้นบิน หรือกลับมาบังคับลำที่กำลังบินกลับ */
  private launch(p: Pl, u: unknown): void {
    const g = this.g, old = this.flies.get(p.id); if (old?.own) return; const all = p.inv.filter(i => i.t === T('drone')), it = all.find(i => i.u === u) ?? all.sort((a, b) => (b.c ?? 0) - (a.c ?? 0))[0];
    const no = p.sleep ? 'ตื่นก่อนถึงจะบังคับโดรนได้' : p.veh ? 'ลงจากรถก่อนถึงจะบังคับโดรนได้' : g.combat.holds.has(p.id) ? 'โดนจับอยู่ ดิ้นให้หลุดก่อน' : old ? '' : !it ? 'ไม่มีโดรนในกระเป๋า' : (it.c ?? 0) < FLY.MIN ? 'ถ่านโดรนเหลือน้อยเกินไป ใส่ถ่านไฟฉายเพื่อชาร์จ' : g.w.indoor(p.x, p.z) || g.gear?.roof(p) ? 'ออกไปกลางแจ้งก่อนถึงจะปล่อยโดรนได้' : ''; if (no) { g.tell(p, no, 'warn'); g.to(p, { k: 'gear', o: 'drone', on: false }); return; }
    g.stop(p); letGo(g, p); if (old) { old.own = true; old.t = g.time; } else { p.inv.splice(p.inv.indexOf(it), 1); if (p.eq.main === it.u) { p.eq.main = 0; p.dPub = true; } p.dInv = true; this.flies.set(p.id, { it, x: p.x, z: p.z, a: p.a, own: true, t: g.time, run: 2, hum: 0 }); g.fx('drup', p.x, p.z, { p: p.id, r: 34 }); }
    const q = this.flies.get(p.id)!; this.skyT = 0; g.to(p, { k: 'gear', o: 'drone', on: true, x: +q.x.toFixed(1), z: +q.z.toFixed(1) });
  }
  /** ตำแหน่งจากเครื่องคนบังคับ: ไปได้ไม่เร็วและไม่ไกลเกินที่โดรนทำได้ */
  private steer(p: Pl, x: unknown, z: unknown, a: unknown): void {
    const q = this.flies.get(p.id), t = this.g.time; if (!q?.own || !ok(x) || !ok(z)) return; q.run = Math.min(FLY.V, q.run + FLY.V * 1.2 * (t - q.t)); q.t = t; const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), k = d > q.run ? q.run / d : 1; q.run -= d * k; let X = q.x + dx * k, Z = q.z + dz * k; const r = Math.hypot(X - p.x, Z - p.z); if (r > FLY.R) { X = p.x + (X - p.x) * FLY.R / r; Z = p.z + (Z - p.z) * FLY.R / r; } q.x = clamp(X, 2, MAP - 2); q.z = clamp(Z, 2, MAP - 2); if (ok(a)) q.a = a % 6.2832;
  }
  /** ปล่อยรีโมต โดรนบินกลับมาหาเอง */
  private recall(p: Pl): void { const q = this.flies.get(p.id); if (!q?.own) return; q.own = false; this.skyT = 0; this.g.to(p, { k: 'gear', o: 'drone', on: false }); }
  /** ถึงมือแล้ว เก็บลงกระเป๋า force = ใส่กระเป๋าแม้จะหนักเกิน (หลุดจากเกมหรือตาย ของต้องไม่หาย) */
  private stow(p: Pl, force: boolean): void { const g = this.g, q = this.flies.get(p.id); if (!q) return; this.flies.delete(p.id); this.skyT = 0; if (force) { p.inv.push(q.it); p.dInv = true; } else { g.give(p, q.it); g.fx('drdown', p.x, p.z, { p: p.id, r: 20 }); } g.to(p, { k: 'gear', o: 'drone', on: false }); }
  /** พื้นที่เดินถึงได้ใกล้จุดนี้ที่สุด ไม่ลงบนหลังคาหรือในน้ำ */
  private land(x: number, z: number): [number, number] { const w = this.g.w, free = (a: number, b: number): boolean => { const i = Math.floor(b) * MAP + Math.floor(a); return a > 1 && b > 1 && a < MAP - 1 && b < MAP - 1 && !w.indoor(a, b) && !w.block[i] && !w.isWater(a, b); }; if (free(x, z)) return [x, z]; for (let r = 1; r < 26; r++) for (let k = 0; k < r * 6; k++) { const t = k / (r * 6) * Math.PI * 2, a = Math.floor(x + Math.sin(t) * r) + .5, b = Math.floor(z + Math.cos(t) * r) + .5; if (free(a, b)) return [a, b]; } return [x, z]; }
  private fly(dt: number): void {
    const g = this.g; for (const [id, q] of this.flies) {
      const p = g.pls.get(id); if (!p || !p.conn || p.dead) { if (p) this.stow(p, true); else { this.flies.delete(id); const [x, z] = this.land(q.x, q.z); g.dropItem(q.it, x, z); } continue; }
      if (!q.own) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz), m = FLY.BACK * dt; if (d <= m + .3) { this.stow(p, false); continue; } q.x += dx / d * m; q.z += dz / d * m; q.a = Math.atan2(dx, dz); }
      const was = q.it.c ?? 0, c = q.it.c = Math.max(0, was - FLY.USE * (1 + FLY.WET * Math.min(1, g.rain)) * dt); if (was > FLY.LOW && c <= FLY.LOW) { g.tell(p, 'ถ่านโดรนใกล้หมด เรียกกลับได้แล้ว', 'warn'); g.fx('drlow', p.x, p.z, { p: p.id, r: 6 }); }
      if (!c) { this.flies.delete(id); this.skyT = 0; const [x, z] = this.land(q.x, q.z); g.dropItem(q.it, x, z); g.fx('drdown', x, z, { b: 1, r: 40 }); g.noise(x, z, 9); g.tell(p, `ถ่านโดรนหมด ลงจอดห่างไป ${Math.round(Math.hypot(x - p.x, z - p.z))} เมตร ตามลูกศรไปเก็บ`, 'bad'); g.to(p, { k: 'gear', o: 'drone', on: false }); g.to(p, { k: 'gear', o: 'drfell', id: q.it.u, x: +x.toFixed(1), z: +z.toFixed(1) }); continue; }
      if (g.time >= q.hum) { q.hum = g.time + FLY.EVERY; g.noise(q.x, q.z, FLY.NOISE); }
    }
    if ((this.skyT -= dt) > 0 || (!this.flies.size && !this.sky)) return; this.skyT = .2; this.sky = this.flies.size > 0; const l: number[] = []; for (const [id, q] of this.flies) l.push(id, +q.x.toFixed(1), +q.z.toFixed(1), +q.a.toFixed(2), Math.ceil(q.it.c ?? 0), +q.own); g.all({ k: 'gear', o: 'dr', l });
  }

  // ───────── จุดต่อ ─────────
  hello(p: Pl): void { this.drop(p, 'gone'); if (this.smell.size) this.stains(p); if (this.eyes.size) this.g.to(p, { k: 'gear', o: 'nvs', l: [...this.eyes] }); }
  drop(p: Pl, why: Why): void { if (why === 'hurt') this.stir(p); if (why === 'die' || why === 'gone') { if (this.smell.delete(p.id)) this.stains(); this.dare.delete(p.id); } if (why === 'down' || why === 'die' || why === 'gone') this.shut(p); this.near.delete(p.id); if (this.looks.delete(p.id)) this.g.to(p, { k: 'gear', o: 'look', on: false }); if (why === 'gone' || why === 'die') this.stow(p, true); else this.recall(p); }
  hear(p: Pl, m: C2S): boolean {
    if (m.k !== 'gear') return false;
    if (m.o === 'look') { this.gaze(p, m.on, m.x, m.z); return true; }
    if (m.o === 'nv') { this.night(p, m.on === true); return true; }
    if (m.o === 'drup') { this.launch(p, m.id); return true; } if (m.o === 'drpos') { this.steer(p, m.x, m.z, m.a); return true; } if (m.o === 'drhome') { this.recall(p); return true; } return false;
  }
  /** ตากับมือไม่ว่าง: ส่องกล้องหรือบังคับโดรนอยู่ */
  private away(p: Pl): boolean { return this.looks.has(p.id) || !!this.flies.get(p.id)?.own; }
  bar(p: Pl, m: C2S): boolean { if (this.away(p) && !QUIET.has(m.k)) this.drop(p, ''); return false; }
  still(p: Pl, x: number, z: number, a: number): boolean { void x; void z; if (!this.away(p)) return false; p.a = a; return true; }
  act(p: Pl): number { return this.looks.has(p.id) ? ACT3.look : this.flies.get(p.id)?.own ? ACT3.pilot : 0; }
  /** ส่งสิ่งมีชีวิตรอบจุดกึ่งกลางระหว่างตัวกับที่มอง จึงเห็นทั้งฝูงข้างหน้าและตัวที่เดินเข้ามาข้างหลัง */
  eye(p: Pl): [number, number] | undefined { const q = this.looks.get(p.id), d = q ? undefined : this.flies.get(p.id); return q ? [p.x + q.dx / 2, p.z + q.dz / 2] : d?.own ? [d.x, d.z] : undefined; }
  step(p: Pl): void { if (p.run && p.spd > 2.6) this.stir(p); if ((this.tick + p.id) % 10 === 0) { this.wear(p, .5); if (this.eyes.has(p.id)) this.burn(p, .5); } }
  update(dt: number): void {
    this.tick++; this.fly(dt); if ((this.t -= dt) > 0) return; this.t = .5; const g = this.g;
    for (const id of this.looks.keys()) { const p = g.pls.get(id); if (p) this.watch(p); } for (const [id, q] of this.flies) { const p = q.own && g.pls.get(id); if (p) this.watch(p); }
  }
}
