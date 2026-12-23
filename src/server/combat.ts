/** การสู้แบบมีจังหวะฝั่งเซิร์ฟเวอร์: หลบ ง้างตีหนัก ตีขา ซอมบี้เข้ามาจับ ดิ้นหลุด และเพื่อนมาช่วยดึง
 *  สถานะทั้งหมดอยู่ได้ไม่กี่วินาทีจึงไม่เก็บลงเซฟ มีแต่ซอมบี้ขาหัก (Zed.lame) ที่จำไว้ตลอดชีวิตมัน */
import { armBad } from '../shared/body';
import { ACT2, BITE, DODGE, GRAB, HEAVY, LEGS, RUSH, WIND, dodgeOf, isHeld, windOf } from '../shared/combat';
import { angDiff, angTo } from '../shared/const';
import { totalW } from '../shared/inv';
import { T, def, type Item } from '../shared/items';
import { PF, type C2S } from '../shared/net';
import { can, mul } from '../shared/perks';
import { PROFS } from '../shared/recipes';
import { NPC0 } from '../shared/story';
import { ZKINDS, ZS, ZT, isGhost } from '../shared/zombies';
import { letGo } from './body';
import { strike } from './fight';
import type { Game } from './game';
import type { Pl, Zed } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), FIST = def(T('fist')).melee!;
/** การโจมตีที่หลบพ้นได้ กระสุน ไฟ รถ และการตกหลบไม่ได้ */
const NEAR = new Set(['zed', 'legs', 'brute', 'ghost', 'pret', 'blade', 'club']);
/** สั่งได้ทั้งที่โดนจับอยู่ นอกนั้นต้องดิ้นให้หลุดก่อน */
const TALK = new Set(['chat', 'ping', 'mic', 'vox', 'rtc', 'ice', 'respawn', 'watch', 'again', 'stay', 'book', 'deal', 'rule', 'goal', 'pin', 'close', 'cancel', 'light', 'eq']);
const HARD = { hp: [.8, 1, 1.25], dmg: [.65, 1, 1.4], need: [-1, 0, 1] };

/** คนหนึ่งคนที่กำลังโดนจับ */
export interface Hold { p: Pl; z: Zed[]; t0: number; /** แรงดิ้นที่ทำได้แล้ว */ n: number; /** กัดครั้งต่อไปเมื่อ */ bite: number; /** ตัวไหนกัด วนกันไป */ k: number; x: number; y: number; tap: number; tp: number; /** ส่งแถบไปแล้วเท่าไร */ sent: number; snd: number; /** โดนดึงขาจนล้ม */ leg: boolean }

export class Combat {
  private safe = new WeakMap<Pl, number>(); private next = new WeakMap<Pl, number>(); private wind = new WeakMap<Pl, number>(); private calm = new WeakMap<Pl, number>(); private cry = new WeakMap<Pl, number>(); private limb = new WeakMap<Zed, number>(); private hot = new WeakMap<Pl, number>();
  holds = new Map<number, Hold>(); /** ลูกเต๋าของโอกาสโดนจับ บททดสอบเปลี่ยนได้ */ dice: () => number = R;
  constructor(private g: Game) {}
  reset(): void { this.holds.clear(); }

  /** ข้อความจากผู้เล่น คืน true = จัดการแล้ว ไม่ต้องส่งต่อ */
  hear(p: Pl, m: C2S): boolean {
    switch (m.k) {
      case 'dodge': this.dodge(p, Number(m.a)); return true;
      case 'wind': this.windUp(p, !!m.x); return true;
      case 'free': this.tug(p); return true;
      case 'pull': this.pull(p, Math.floor(Number(m.id))); return true;
    }
    const h = this.holds.get(p.id); if (!h || TALK.has(m.k)) return false; const it = p.inv.find(i => i.u === p.eq.main), d = it && def(it.t), z = h.z[0];
    // โดนจับอยู่ อาวุธมือเดียวกับปืนสั้นยังใช้กับตัวที่จับได้ ของสองมือเหวี่ยงไม่ออก นับเป็นการดิ้นแทน
    if (m.k === 'atk' || m.k === 'shoot' || m.k === 'shove') { this.tug(p); if (m.k !== 'shove' && z && !d?.throws && !(d?.gun ? d.gun.two : d?.melee?.two)) { m.a = angTo(z.x - p.x, z.z - p.z); m.h = 0; return this.holds.get(p.id) !== h; } }
    return true;
  }

  // ───────── หลบ ─────────
  private dodge(p: Pl, a: number): void {
    const { g } = this; if (this.holds.has(p.id)) { this.tug(p); return; } if (p.dead || p.down > 0 || p.sleep || p.veh || p.up || g.s.q.done || g.time < (this.next.get(p) ?? 0) - .15) return;
    const D = dodgeOf(p.s, totalW(p.inv, p.eq), g.cap(p), g.lv(p, 'fit'), p); g.stop(p); letGo(g, p); this.wind.delete(p); p.s.st = Math.max(0, p.s.st - D.st); this.safe.set(p, g.time + D.safe); this.next.set(p, g.time + D.rest); p.cool = Math.max(p.cool, g.time + D.t * .7);
    p.budget += D.d + .4; g.animate(p, ACT2.dodge, D.t + .1); g.fx('dodge', p.x, p.z, { p: p.id, r: 18, ...(Number.isFinite(a) ? { a: +a.toFixed(2) } : {}) }); g.zeds.noise(p.x, p.z, 3.5); if (R() < .2) g.xp(p, 'fit', 1);
  }
  /** คนที่เคยกดหลบแล้วซอมบี้เงื้อนานขึ้นนิดหนึ่ง ชดเชยเวลาตอบสนองกับสายที่หน่วง */
  grace(p: Pl): number { return this.next.has(p) ? BITE.late : 0; }
  /** กำลังหลบอยู่ การโจมตีระยะประชิดไม่โดน */
  missed(p: Pl, src: string): boolean { return this.g.time < (this.safe.get(p) ?? 0) && NEAR.has(src); }

  // ───────── ง้างตีหนัก ─────────
  private windUp(p: Pl, off: boolean): void {
    const { g } = this, was = this.wind.has(p); this.wind.delete(p); if (off) { if (was && p.anim === ACT2.wind) p.anim = 0; return; } if (p.dead || p.down > 0 || p.sleep || p.veh || p.up || g.s.q.done || this.holds.has(p.id)) return;
    const it = p.inv.find(i => i.u === p.eq.main), d = it && def(it.t); if (d?.gun || (d?.throws && d.id !== 'stone') || p.s.st < 4) return; g.stop(p); letGo(g, p); this.wind.set(p, Math.max(g.time, p.cool)); if (g.time >= p.cool) g.animate(p, ACT2.wind, WIND.keep);
  }
  /** เพิ่งจัดการได้หนึ่งตัว คนที่เครื่องร้อนตีเร็วขึ้นพักหนึ่ง */
  heat(p: Pl, kill = false): void { if (!can(p, 'rush')) return; this.hot.set(p, this.g.time + RUSH.t); if (kill) p.s.st = Math.min(100, p.s.st + RUSH.st); }
  /** ตอนนี้ตีเร็วขึ้นกี่เท่า */
  pace(p: Pl): number { return this.g.time < (this.hot.get(p) ?? 0) ? RUSH.k : 1; }
  /** โดนตีหรือล้ม ที่ง้างไว้ก็เสียจังหวะ */
  jolt(p: Pl): void { if (this.wind.delete(p) && p.anim === ACT2.wind) p.anim = 0; }
  /** ปล่อยหมัดที่ง้างไว้ คืน false = ยังง้างไม่ครบเวลาหรือแรงไม่พอ ให้ตีธรรมดา */
  heavy(p: Pl, m: C2S, it: Item | undefined): boolean {
    const { g } = this, w = this.wind.get(p); this.wind.delete(p); if (!m.h || w === undefined || g.time - w < windOf(p) - WIND.lag) return false;
    const M = (it && def(it.t).melee) ?? FIST, fit = g.lv(p, 'fit'), cost = M.stam * HEAVY.stam * (1 - fit * .04) * mul(p, 'wind', .75); if (p.s.st < cost * .6) return false;
    const t = M.time * (1 + armBad(p.s) * .7) / (1 + g.lv(p, 'melee') * .025) / this.pace(p); p.cool = g.time + t * HEAVY.rest; p.s.st = Math.max(0, p.s.st - cost); g.animate(p, ACT2.heavy, t * 1.1); g.fx('swing', p.x, p.z, { p: p.id, b: 2, r: 26 }); g.after(t * HEAVY.at, () => strike(g, p, M, it, false, false, HEAVY)); return true;
  }

  // ───────── ตีขา ─────────
  /** ย่ออยู่แล้วตีหรือยิงตัวที่รู้ตัวแล้ว: เจ็บน้อยลงแต่ล้มง่าย โดนซ้ำหรือโดนหนักขาหัก คืนความแรงที่เหลือ */
  low(z: Zed, by: Pl, dmg: number, o: { kd?: number; how?: string }): number {
    if (dmg < 5 || !(by.fl & PF.sneak) || !z.tgt || by.id >= NPC0 || by.up || z.lame || isGhost(z.kind) || z.kind === ZS.crawler || z.st === ZT.down || z.st === ZT.getup || z.st === ZT.hold) return dmg;
    const { g } = this, big = z.kind === ZS.brute, sure = can(by, 'legs'), n = (this.limb.get(z) ?? 0) + dmg * (sure ? 2 : 1); this.limb.set(z, n); o.kd = Math.max(big ? 1.6 : sure ? .92 : o.how === 'gun' ? LEGS.gun : LEGS.kd, (o.kd ?? 0) + .2);
    if (n >= (big ? LEGS.brute : LEGS.limb) * HARD.hp[g.opt.diff] && z.hp > dmg * LEGS.dmg) { this.lame(z); g.zeds.set(z, ZT.down); z.scared = rnd(1.3, 2.2); g.fx('legs', z.x, z.z, { r: 26 }); g.xp(by, 'melee', 3); }
    return dmg * LEGS.dmg;
  }
  /** ย่อแล้วเหวี่ยงใส่ตัวที่รู้ตัวแล้ว คนอื่นเห็นเป็นท่าเหวี่ยงต่ำ */
  duck(p: Pl, z?: Zed): void { if (z && p.fl & PF.sneak && z.tgt && !z.lame && z.st !== ZT.down && z.kind !== ZS.crawler && !isGhost(z.kind)) p.anim = ACT2.low; }
  /** ขาหัก: ลุกไม่ได้อีก ลากตัวไปช้า ๆ ตลอดชีวิต */
  lame(z: Zed): void { z.lame = true; z.sp = Math.min(z.sp, LEGS.speed); if (z.st !== ZT.down) this.g.zeds.set(z, ZT.crawl); }

  // ───────── โดนจับ ─────────
  /** ซอมบี้ที่กำลังจะกัด เปลี่ยนเป็นจับแทนได้ */
  grab(z: Zed, p: Pl): boolean {
    const { g } = this, now = g.time; if (!g.opt.grab || p.id >= NPC0 || !p.conn || p.dead || p.down > 0 || p.veh || p.up || p.sleep || p.saved || now < p.prot || now < (this.safe.get(p) ?? 0) || now < (this.calm.get(p) ?? 0) || z.fire > 0 || isGhost(z.kind) || g.play.rival(p)) return false;
    const h = this.holds.get(p.id); if (h && h.z.length >= GRAB.two) return false; const back = Math.abs(angDiff(p.a, angTo(z.x - p.x, z.z - p.z))) > 1.9; let n = 0; for (const q of g.zeds.on) if (q !== z && q.st !== ZT.down && Math.abs(q.x - p.x) < 2.2 && Math.abs(q.z - p.z) < 2.2 && ++n >= 4) break;
    const c = GRAB.p[g.opt.diff] * (back ? 1.8 : 1) * (p.s.st < 15 ? 1.5 : 1) * (1 + .15 * n) * (z.sg ? .4 : 1) * (z.kind === ZS.crawler ? 1.6 : z.lame ? .6 : 1) * (h ? .7 : 1); if (this.dice() >= Math.min(.6, c)) return false; this.seize(z, p); return true;
  }
  seize(z: Zed, p: Pl): void {
    const { g } = this, now = g.time; let h = this.holds.get(p.id); g.zeds.set(z, ZT.hold); z.vx = z.vz = 0; z.tgt = p.id; z.gx = p.x; z.gz = p.z; z.mem = 9;
    if (h) { if (!h.z.includes(z)) h.z.push(z); }
    else {
      const leg = z.kind === ZS.crawler || !!z.lame; h = { p, z: [z], t0: now, n: 0, bite: now + GRAB.first, k: 0, x: p.x, y: p.z, tap: 0, tp: 0, sent: -1, snd: 0, leg }; this.holds.set(p.id, h); g.stop(p); g.wake(p); letGo(g, p); this.wind.delete(p); if (p.cont) { g.to(p, { k: 'cont', c: p.cont, n: '', cap: 0, items: null }); p.cont = ''; }
      p.fl &= PF.aim; g.animate(p, leg ? ACT2.trip : ACT2.held, 9); g.tell(p, leg ? 'โดนดึงขาล้ม! กดดิ้นรัว ๆ' : 'โดนจับตัวไว้! กดดิ้นรัว ๆ', 'bad');
      if (now > (this.cry.get(p) ?? 0)) { this.cry.set(p, now + 10); for (const q of g.live) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (q !== p && d > 13 && d < 90) g.tell(q, `${p.name}โดนซอมบี้จับ! รีบไปช่วย`, 'bad'); } }
    } g.fx('grab', p.x, p.z, { p: p.id, b: h.leg ? 1 : 0, r: 32 }); this.send(h);
  }
  /** ต้องดิ้นแรงเท่าไรถึงหลุด */
  private need(h: Hold): number { return GRAB.need + (h.z.length - 1) * 3 + (h.z.some(z => z.kind === ZS.brute) ? 4 : 0) + HARD.need[this.g.opt.diff]; }
  private send(h: Hold): void { const g = Math.min(99, Math.floor(h.n / this.need(h) * 100)), k = h.z.length * 100 + g; if (k === h.sent) return; h.sent = k; this.g.to(h.p, { k: 'hold', n: h.z.length, g, ...(h.leg ? { l: 1 } : {}) }); }
  /** กดดิ้นหนึ่งที */
  tug(p: Pl): void {
    const { g } = this, h = this.holds.get(p.id); if (!h || g.time < h.tap) return; h.tap = g.time + GRAB.tap; const fit = g.lv(p, 'fit'); h.n += (1 + fit * .08 + (PROFS[p.prof].id === 'boxer' ? .25 : 0)) * (p.s.st < 6 ? .62 : 1) * (1 - armBad(p.s) * .35) * mul(p, 'slip', 1.5); p.s.st = Math.max(0, p.s.st - 1 + fit * .05);
    if (g.time >= h.snd) { h.snd = g.time + .28; g.fx('tug', p.x, p.z, { p: p.id, r: 14 }); } if (h.n >= this.need(h)) this.free(h); else this.send(h);
  }
  /** เพื่อนเข้ามาดึงตัวออก */
  private pull(p: Pl, id: number): void {
    const { g } = this, q = g.pls.get(id), h = this.holds.get(id); if (!h || !q || q === p || p.dead || p.down > 0 || p.veh || p.up || p.sleep || g.time < p.cool || this.holds.has(p.id)) return; if (Math.hypot(q.x - p.x, q.z - p.z) > 2.4 || !g.w.reach(p.x, p.z, q.x, q.z)) { g.tell(p, 'ไกลไปนิด เข้าใกล้อีกหน่อย', 'warn'); return; }
    g.stop(p); letGo(g, p); this.wind.delete(p); p.a = angTo(q.x - p.x, q.z - p.z); p.cool = g.time + .7; g.animate(p, ACT2.pull, .65); g.after(.28, () => { if (this.holds.get(id) !== h || p.dead || p.down > 0) return; this.free(h); this.thank(p, q); });
  }
  private thank(p: Pl, q: Pl): void { this.g.tell(q, `${p.name}ช่วยดึงออกมาได้แล้ว`, 'good'); this.g.xp(p, 'melee', 4); }
  /** ซอมบี้ที่จับคนอยู่โดนตีหรือโดนผลัก คืน true = คนที่โดนจับตีเอง ยังไม่หลุดแต่คลายมือลง */
  hit(z: Zed, by: Pl | null): boolean {
    const h = by && this.of(z); if (!h) return false; if (by.id === h.p.id) { h.n += 2.5; if (h.n >= this.need(h)) this.free(h); else this.send(h); return true; }
    this.free(h); if (by.id < NPC0) this.thank(by, h.p); return false;
  }
  private of(z: Zed): Hold | undefined { for (const h of this.holds.values()) if (h.z.includes(z)) return h; return undefined; }
  /** หลุดแล้ว: ผลักตัวที่จับออกไป มีจังหวะให้หนีจริง ๆ */
  free(h: Hold, push = true): void {
    const { g } = this, p = h.p; this.holds.delete(p.id); this.calm.set(p, g.time + GRAB.calm); if (isHeld(p.anim)) p.anim = 0;
    for (const z of h.z) {
      if (z.st !== ZT.hold) continue; if (!push) { g.zeds.set(z, z.kind === ZS.crawler || z.lame ? ZT.crawl : ZT.idle); z.cd = .6; continue; }
      const dx = z.x - p.x, dz = z.z - p.z, l = Math.hypot(dx, dz) || 1, big = z.kind === ZS.brute; z.vx = dx / l * (big ? 2.4 : 5); z.vz = dz / l * (big ? 2.4 : 5); z.cd = 1.1; if (!big && R() < .4) { g.zeds.set(z, ZT.down); z.scared = rnd(1.2, 2); } else g.zeds.set(z, ZT.stagger);
    } g.to(p, { k: 'hold', n: 0 }); if (push) g.fx('freed', p.x, p.z, { p: p.id, r: 24 });
  }
  /** ตัวที่จับอยู่เกาะติดไปกับคน เรียกทุกรอบแทนการเดินของมัน */
  keep(z: Zed, dt: number): void {
    const { g } = this, h = this.of(z); if (!h) { g.zeds.set(z, z.kind === ZS.crawler || z.lame ? ZT.crawl : ZT.idle); return; } const p = h.p, i = h.z.indexOf(z), want = z.kind === ZS.brute ? .82 : h.leg ? .72 : .58; let a = angTo(z.x - p.x, z.z - p.z);
    if (i > 0) { const o = angTo(h.z[0].x - p.x, h.z[0].z - p.z), d = angDiff(o, a); if (Math.abs(d) < 1.3) a = o + (d < 0 ? -1.3 : 1.3); }
    const dx = p.x + Math.sin(a) * want - z.x, dz = p.z + Math.cos(a) * want - z.z, l = Math.hypot(dx, dz), m = Math.min(l, 5.5 * dt); if (l > .02) [z.x, z.z] = g.w.move(z.x, z.z, dx / l * m, dz / l * m, .2); z.a = angTo(p.x - z.x, p.z - z.z); z.mem = 9; z.gx = p.x; z.gz = p.z;
  }
  /** ก้าวของคนที่โดนจับ: ก้าวที่ค้างมาตามสายก่อนเครื่องเขาจะรู้ตัวยังให้ผ่าน หลังจากนั้นอยู่กับที่ คืน true = ไม่ต้องเดิน */
  still(p: Pl, x: number, z: number, a: number): boolean {
    const { g } = this, h = this.holds.get(p.id); if (!h) return false; if (g.time < h.t0 + .5 && Math.hypot(x - h.x, z - h.y) < 1) return false; if (Number.isFinite(a)) p.a = a;
    if (!(Math.hypot(x - p.x, z - p.z) < .35) && g.time > h.tp) { h.tp = g.time + .5; g.to(p, { k: 'tp', x: p.x, z: p.z }); } return true;
  }
  update(): void {
    if (!this.holds.size) return; const { g } = this, now = g.time;
    for (const h of [...this.holds.values()]) {
      const p = h.p; h.z = h.z.filter(z => z.st === ZT.hold && g.zeds.by.get(z.id) === z && Math.hypot(z.x - p.x, z.z - p.z) < 2.2);
      if (!p.conn || p.dead || p.down > 0 || p.veh || p.up || p.saved || !g.opt.grab || g.pls.get(p.id) !== p) { this.free(h, false); continue; } if (!h.z.length || now > h.t0 + GRAB.max) { this.free(h); continue; }
      if (now >= h.bite) { h.bite = now + GRAB.every; const z = h.z[h.k++ % h.z.length], big = z.kind === ZS.brute; g.hurt(p, (big ? rnd(15, 22) : h.leg ? rnd(5, 9) : rnd(6, 11)) * HARD.dmg[g.opt.diff], big ? 'brute' : h.leg ? 'legs' : 'zed', ZKINDS[z.kind].n, z.x, z.z); if (p.down > 0 || p.dead) { this.free(h, false); continue; } }
      if (!p.anim) g.animate(p, h.leg ? ACT2.trip : ACT2.held, 9); this.send(h);
    }
  }
}
export { DODGE };
