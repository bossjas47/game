/** โจรทีละคน: เดิน เล็ง ยิง ฟัน ขนของ เจ็บ ถอย ยอมแพ้ และตาย
 *  ส่วนจะดักใคร ปล้นเมื่อไร และเฝ้าค่ายอย่างไรอยู่ใน gang.ts */
import { ACT, E, FL, PLAYER_R, TAU, angDiff, angTo, clamp } from '../shared/const';
import { BAND0, SAY, THUGS, worth } from '../shared/gang';
import { itemWeight, T, def, type Item, type Melee } from '../shared/items';
import { PF } from '../shared/net';
import { NPC0 } from '../shared/story';
import { edgeOpaque, edgeReach, edgeSolid, idx, inMap } from '../shared/world';
import { ZT, isGhost } from '../shared/zombies';
import { FAR, MAN, WAY } from './flow';
import type { Man } from './folk';
import type { Game } from './game';
import type { Gang } from './gang';
import type { Corpse, Pl, Veh, Zed } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a), any = <X>(l: readonly X[]): X => l[Math.floor(R() * l.length)];
/** ตามระดับความยาก: เลือด ความแรง ความแม่น วินาทีที่เล็งก่อนยิง วินาทีที่ง้างก่อนฟัน รุมคนเดียวพร้อมกันได้กี่คน พักระหว่างลงมือ และหลังเสียหลักแล้วทนได้กี่วินาที */
const HARD = { hp: [.8, 1.15, 1.35], dmg: [.65, 1, 1.3], hit: [.6, .85, 1.05], aim: [1.4, 1.1, .9], wind: [.65, .47, .4], mob: [1, 2, 3], rest: [1.35, 1, .8], poise: [1, 2.6, 4] };
/** ค้นลังหนึ่งใบกี่วินาที นานพอให้คนที่อยู่บ้านเข้าไปขัดจังหวะ โดนตีระหว่างค้นแล้วเขาจะหันมาสู้ */
const SEARCH = 7;
/** กำลังทำอะไร: ยืนประจำที่ เดินเข้าฐาน สู้ ขนของ ถอยกลับ ยอมแพ้ */
export const B = { stand: 0, come: 1, fight: 2, loot: 3, flee: 4, give: 5 } as const;
const PISTOL = T('pistol'), SHOTGUN = T('shotgun'), MACHETE = T('machete'), BULLET = (k: number, s: number): boolean => edgeOpaque(k, s) || k === E.blockwall;
export const how = { gun: 'gun', blade: 'blade', club: 'club', car: 'car', fire: 'fire', zed: 'zed' } as const;
export type How = keyof typeof how;

export interface Bad extends Man {
  /** ลำดับใน THUGS */ i: number; st: number; /** เข้าสถานะนี้เมื่อ */ T: number; /** จุดที่ยืนประจำ และจุดที่หันไปมอง */ px: number; pz: number; fx: number; fz: number;
  /** เลือดเต็ม */ max: number; /** กระสุนสำรอง */ am: number; bag: Item[]; /** อยู่ในค่าย ไม่ได้ออกมาปล้น */ home: boolean; /** ถอยแบบไม่รีบ */ calm: boolean;
  foe: number; foeT: number; /** คนที่เพิ่งทำร้ายเรา */ mad: number; /** เห็นเป้าครั้งสุดท้ายเมื่อไร ที่ไหน */ seen: number; lx: number; lz: number;
  /** กำลังเล็ง/ง้างอยู่ จะลงมือเมื่อ */ aimT: number; windT: number; /** เสียหลักอยู่ถึงเมื่อ และเสียหลักซ้ำได้อีกเมื่อ */ off: number; poise: number; /** ใจเสียไปแล้ว ไม่ต้องสุ่มซ้ำ */ sunk: boolean;
  /** ลังที่กำลังไปค้น และค้นเสร็จเมื่อ */ goal: string; look: number; dgT: number; dvx: number; dvz: number; sg: number; sT: number; /** จุดที่จะถอยไป */ ox: number; oz: number; ot: number;
}

export class Crew {
  /** ผู้เล่นคนหนึ่งโดนทำร้ายซ้ำได้อีกเมื่อ */
  private grace = new Map<number, number>();
  constructor(private g: Game, private gang: Gang) {}
  /** สร้างร่างของคนที่ i ที่ (x,z) */
  born(i: number, name: string, x: number, z: number): Bad {
    const { g } = this, W = THUGS[i], p = g.make(BAND0 + i, name, 0, W.look), it = g.item(W.held), d = def(it.t), max = W.hp * HARD.hp[g.opt.diff]; if (d.gun) it.c = d.gun.pellets ? 4 : 6;
    p.inv = [it]; p.eq = { main: it.u, head: 0, body: 0, bag: 0 }; p.x = x; p.z = z; p.a = rnd(0, TAU); p.s.hp = max; p.dInv = false;
    return {
      w: 100 + i, s: 0, p, l: 0, q: -1, qn: 0, qt: 0, hun: false, day: 0, ate: 0, t: 0, ammo: 0, met: false, out: false, came: false, nav: 0, wx: x, wz: z, ex: -1, stuck: 0, climb: 0, cx: 0, cz: 0, door: -1, idle: 0, hx: x, hz: z, cool: g.time + rnd(.4, 1), hold: 0, said: 0, aid: 0, aidT: 0, job: null, mv: false, lost: 0, step: 0, tk: 0, plan: 0,
      i, st: B.stand, T: g.time, px: x, pz: z, fx: x, fz: z, max, am: d.gun ? (d.gun.pellets ? Math.floor(rnd(3, 6)) : Math.floor(rnd(6, 13))) : 0, bag: [], home: false, calm: false, foe: 0, foeT: 0, mad: 0, seen: g.time, lx: x, lz: z, aimT: 0, windT: 0, off: 0, poise: 0, sunk: false, goal: '', look: 0, dgT: 0, dvx: 0, dvz: 0, sg: 0, sT: 0, ox: 0, oz: 0, ot: 0,
    };
  }
  set(b: Bad, st: number): void { if (b.st === st) return; b.st = st; b.T = this.g.time; b.aimT = b.windT = b.look = 0; b.nav = 0; b.ex = -1; b.ot = 0; if (st === B.fight) { b.seen = this.g.time; b.foeT = 0; } if (st !== B.fight && st !== B.loot) b.foe = 0; }
  arm(b: Bad): Item | undefined { return b.p.inv.find(i => i.u === b.p.eq.main); }
  /** ยังมีกระสุนในปืน */
  private shots(b: Bad): number { const it = this.arm(b); return it && def(it.t).gun ? it.c ?? 0 : 0; }
  say(b: Bad, m: string, gap = 0): void { const { g } = this, p = b.p; if (gap && g.time < b.said) return; b.said = g.time + gap; p.talk = g.time; for (const q of g.pls.values()) if (q.conn && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 900) g.to(q, { k: 'chat', id: p.id, n: p.name, m }); }
  free(x: number, z: number): boolean { const { w } = this.g, X = Math.floor(x), Z = Math.floor(z); if (!inMap(X, Z)) return false; const i = idx(X, Z); return !w.block[i] && w.floor[i] !== FL.water && w.floor[i] !== FL.paddy && !this.deep(x, z); }
  /** ฤดูน้ำหลาก: น้ำตรงนี้ลึกเกินกว่าที่เขาจะมายืนหรือเดินผ่าน (ไม่มีระบบน้ำ = แห้งเสมอ) */
  deep(x: number, z: number): boolean { const F = (this.g as { flood?: { wet: boolean; slow(x: number, z: number): number } }).flood; return !!F?.wet && F.slow(x, z) < .8; }
  /** ระหว่างสองจุดนี้ต้องลุยน้ำลึก */
  soaked(x: number, z: number, X: number, Z: number): boolean { for (let k = 0; k <= 12; k++) if (this.deep(x + (X - x) * k / 12, z + (Z - z) * k / 12)) return true; return false; }
  /** ผู้เล่นที่ใกล้สุด */
  near(x: number, z: number): number { let d = Infinity; for (const q of this.g.live) d = Math.min(d, Math.hypot(q.x - x, q.z - z)); return d; }
  /** มีผู้เล่นมองเห็นจุดนี้อยู่ */
  watched(x: number, z: number, r = 26): boolean { return this.g.live.some(q => Math.hypot(q.x - x, q.z - z) < r && this.g.w.los(q.x, q.z, x, z)); }
  sight(p: Pl, q: Pl): boolean { return this.g.w.ray(p.x, p.z, q.x, q.z, p.up || q.up ? this.g.w.high : BULLET) < 0; }
  private turn(p: Pl, x: number, z: number, dt: number, k: number): void { p.a += angDiff(p.a, angTo(x - p.x, z - p.z)) * Math.min(1, dt * k); }

  // ───────── เดิน ─────────
  /** เดินไปที่หมาย เปิดประตูปีนรั้วได้เหมือนคนทั่วไป ไกลเกินสนามทางเดินก็ไปทีละช่วง */
  walk(b: Bad, x: number, z: number, sp: number, dt: number, near = .4): boolean {
    const p = b.p, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > 37) { x = Math.round((p.x + dx / d * 28) / 6) * 6 + .5; z = Math.round((p.z + dz / d * 28) / 6) * 6 + .5; } if (b.stuck > 4.5) { b.stuck = 0; b.nav = 0; } return this.g.folk.go(b, x, z, sp, dt, near);
  }
  /** บุกเข้าไป: ใช้ทางเดียวกับซอมบี้ ประตูที่เปิดได้ก็เปิด ที่ตอกไม้ปิดไว้ก็พัง */
  storm(b: Bad, x: number, z: number, sp: number, dt: number, near = .5): boolean {
    const { g } = this, w = g.w, p = b.p; if (Math.hypot(x - p.x, z - p.z) > 37) return this.walk(b, x, z, sp, dt, near); if (b.nav <= dt * 1.5) { b.ex = -1; b.nav = .25 + R() * .05; if (g.zeds.flows.to(x, z, g.time).step(p.x, p.z, x, z)) { b.wx = WAY.x; b.wz = WAY.z; b.ex = WAY.e; } else { b.wx = p.x; b.wz = p.z; } }
    if (b.ex >= 0) { const k = w.getK(b.ex), s = w.getS(b.ex); if (edgeSolid(k, s) && MAN[k << 8 | s] < 0) { const [mx, mz] = w.edgeMid(b.ex); if (Math.hypot(mx - p.x, mz - p.z) < 1) { this.turn(p, mx, mz, dt, 9); if (g.time >= b.cool) { b.cool = g.time + 1.15; b.hold = g.time + .5; g.animate(p, ACT.swing, .8); g.hitEdge(b.ex, 20); b.nav = 0; } return false; } } }
    if (b.stuck > 4.5) { b.stuck = 0; b.nav = 0; } return g.folk.go(b, x, z, sp, dt, near);
  }
  /** เดินถึงที่ได้ไหมถ้าต้องพังของเข้าไป */
  can(b: Bad, x: number, z: number): boolean { const p = b.p; return Math.hypot(x - p.x, z - p.z) < 36 && this.g.zeds.flows.to(x, z, this.g.time).at(Math.floor(p.x), Math.floor(p.z)) !== FAR; }
  /** รถพุ่งมาทางนี้ กระโดดหลบ */
  private dodge(b: Bad, dt: number): boolean {
    const { g } = this, p = b.p; if (g.time < b.dgT) { [p.x, p.z] = g.w.move(p.x, p.z, b.dvx * dt, b.dvz * dt, PLAYER_R); p.run = true; p.fl |= PF.run; return true; } if ((g.tickN + b.i) % 2) return false;
    for (const v of g.vehs.values()) { if (!v.seats[0] || Math.abs(v.v) < 4) continue; const dx = p.x - v.x, dz = p.z - v.z; if (dx * dx + dz * dz > 200) continue; const a = v.v < 0 ? v.a + Math.PI : v.a, s = Math.sin(a), c = Math.cos(a), f = dx * s + dz * c, l = dx * c - dz * s; if (f < -.5 || f > Math.abs(v.v) * .9 + 2 || Math.abs(l) > 1.9) continue; const k = l >= 0 ? 4.8 : -4.8; b.dvx = c * k; b.dvz = -s * k; b.dgT = g.time + .5; b.aimT = b.windT = 0; return true; } return false;
  }

  // ───────── ทุก tick ─────────
  step(b: Bad, dt: number): void {
    const { g } = this, p = b.p, now = g.time; if (p.anim && now > p.animEnd) p.anim = 0; p.run = false; p.fl &= ~(PF.run | PF.aim);
    if (b.climb > 0) { b.climb -= dt; if (b.climb <= 0) { [p.x, p.z] = g.w.move(b.cx, b.cz, 0, 0, PLAYER_R); p.anim = 0; b.nav = 0; b.ex = -1; } return; }
    if (now < b.off || this.dodge(b, dt) || (now < b.hold && !b.aimT)) return;
    if (b.st === B.stand) { if (!this.shoo(b)) this.post(b, dt); } else if (b.st === B.come) { if (!this.shoo(b)) this.gang.march(b, dt); } else if (b.st === B.fight) this.fight(b, dt); else if (b.st === B.loot) this.loot(b, dt); else if (b.st === B.flee) this.flee(b, dt); else this.give(b);
  }
  /** ยืนประจำที่ */
  private post(b: Bad, dt: number): void { const p = b.p, d = Math.hypot(b.px - p.x, b.pz - p.z); if (d > .5) { this.walk(b, b.px, b.pz, d > 5 && !b.home ? 3.8 : 2.3, dt); return; } this.turn(p, b.fx, b.fz, dt, 5); }
  /** ซอมบี้เข้ามาใกล้: ตีไล่หรือยิง คืน true ถ้าลงมือไปแล้ว */
  private shoo(b: Bad): boolean {
    const { g } = this, w = g.w, p = b.p; if (g.time < b.cool || (g.tickN + b.i) % 3) return false; const gun = this.shots(b) > 0; let a: Zed | undefined, ad = 1.5, c: Zed | undefined, cd = 8;
    for (const z of g.zeds.list) { const dx = z.x - p.x, dz = z.z - p.z; if (dx > 8 || dx < -8 || dz > 8 || dz < -8 || isGhost(z.kind) || z.st === ZT.down) continue; const d = Math.hypot(dx, dz); if (d < ad && (z.tgt || z.mem > 0 || d < .9) && w.ray(p.x, p.z, z.x, z.z, edgeReach) < 0) { a = z; ad = d; } if (gun && d < cd && z.tgt && w.ray(p.x, p.z, z.x, z.z, BULLET) < 0) { c = z; cd = d; } }
    if (a) { const z = a, ax = z.x - p.x, az = z.z - p.z; p.a = angTo(ax, az); b.cool = g.time + rnd(1, 1.4); b.hold = g.time + .4; g.animate(p, ACT.swing, .6); g.fx('swing', p.x, p.z, { p: p.id, b: 0, r: 24 }); g.after(.24, () => { if (!this.gang.men.includes(b) || !g.zeds.by.has(z.id) || Math.hypot(z.x - p.x, z.z - p.z) > 1.9) return; g.zeds.damage(z, rnd(18, 30), p, { kd: .35, push: 3.4, ax, az }); g.fx('hitb', z.x, z.z, { a: +angTo(ax, az).toFixed(2) }); }); return true; }
    if (!c) return false; const z = c, a0 = angTo(z.x - p.x, z.z - p.z); this.arm(b)!.c!--; p.a = a0; p.fl |= PF.aim; b.cool = g.time + rnd(1.1, 1.7); b.hold = g.time + .4; this.bang(b, z.x, z.z); if (R() < clamp(1.05 - cd * .06, .35, .9)) { g.fx('hitg', z.x, z.z, { a: +a0.toFixed(2) }); g.zeds.damage(z, rnd(40, 60), p, { kd: .3, push: 2, ax: z.x - p.x, az: z.z - p.z, how: 'gun' }); } return true;
  }
  /** เสียงและแสงปืน */
  private bang(b: Bad, x: number, z: number): void { const { g } = this, p = b.p, t = this.arm(b)?.t ?? PISTOL; g.animate(p, ACT.shoot, .22); g.fx('shot', p.x, p.z, { a: +p.a.toFixed(2), i: t, p: p.id, l: [+x.toFixed(1), +z.toFixed(1)], r: 60 }); g.noise(p.x, p.z, t === SHOTGUN ? 44 : 34); }

  // ───────── สู้กับคน ─────────
  /** เลือกคนที่จะสู้ด้วย คนที่ล้มอยู่ไม่ถูกซ้ำ */
  private pick(b: Bad): number {
    const { g } = this, p = b.p, gun = this.shots(b) > 0; let id = 0, best = 36;
    for (const q of g.live) { if (q.down > 0 || q.saved || g.time < q.prot || (q.up && !gun)) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 34) continue; const c = d + (this.sight(p, q) ? 0 : 8) - (q.id === b.foe ? 2 : 0) - (q.id === b.mad ? 4 : 0); if (c < best) { best = c; id = q.id; } }
    for (const f of g.folk.around) { const q = f.p, d = Math.hypot(q.x - p.x, q.z - p.z); if (q.down > 0 || q.veh || g.time < q.prot || (q.up && !gun) || d > (b.mad === q.id ? 13 : 2.6)) continue; if (d + 3 < best) { best = d + 3; id = q.id; } } return id;
  }
  /** มีเพื่อนโจรกำลังรุมคนนี้อยู่กี่คน */
  private mob(b: Bad, id: number, gun: boolean): number { let n = 0; for (const o of this.gang.men) if (o !== b && o.foe === id && o.st === B.fight && (gun ? o.aimT > 0 : o.windT > 0 || (!this.shots(o) && Math.hypot(o.p.x - o.lx, o.p.z - o.lz) < 1.9))) n++; return n; }
  private fight(b: Bad, dt: number): void {
    const { g } = this, w = g.w, p = b.p, now = g.time, lv = g.opt.diff, it = this.arm(b), G = it && def(it.t).gun, wide = it?.t === SHOTGUN; if (!b.aimT && !b.windT && this.shoo(b)) return;
    if (now >= b.foeT) { b.foeT = now + rnd(.4, .7); b.foe = this.pick(b); } const q = b.foe ? g.body(b.foe) : undefined; if (!q || q.down > 0 || q.dead) { b.aimT = b.windT = 0; b.foeT = Math.min(b.foeT, now + .2); this.gang.idle(b); return; }
    const d = Math.hypot(q.x - p.x, q.z - p.z), see = d < 28 && this.sight(p, q), v = q.veh ? g.vehs.get(q.veh) : undefined; if (see) { b.seen = now; b.lx = q.x; b.lz = q.z; }
    // ยกปืนเล็งให้เห็นก่อนยิงเสมอ หลบหลังของแข็งทันก็ไม่ยิง
    if (b.aimT) { this.turn(p, q.x, q.z, dt, 10); p.fl |= PF.aim; if (!see && now > b.aimT - .3) { b.aimT = 0; b.cool = now + .5; } else if (now >= b.aimT) this.fire(b, q, d, v); return; }
    if (b.windT) { if (now < b.windT) { this.turn(p, q.x, q.z, dt, 6); return; } b.windT = 0; b.cool = now + rnd(.95, 1.55) * HARD.rest[lv]; b.hold = now + .35; g.fx('swing', p.x, p.z, { p: p.id, b: 0, r: 24 }); this.cut(b, q, v); return; }
    if (now - b.seen > 7) { this.gang.idle(b); return; } const go = (x: number, z: number, sp: number, near = .5): boolean => (this.gang.raiding(b) ? this.storm(b, x, z, sp, dt, near) : this.walk(b, x, z, sp, dt, near));
    if (G && it && (it.c ?? 0) <= 0 && b.am > 0 && now >= b.cool) { const n = Math.min(b.am, G.pellets ? 4 : 6); b.am -= n; it.c = n; b.cool = now + 2.4; g.animate(p, ACT.reload, 2.2); g.fx('reload', p.x, p.z, { p: p.id, r: 14 }); }
    if (G && it && (it.c ?? 0) > 0) {
      if (see && d < (wide ? 11 : 16) && now >= b.cool && this.mob(b, q.id, true) < HARD.mob[lv]) { b.aimT = now + HARD.aim[lv] * rnd(.95, 1.2); this.turn(p, q.x, q.z, dt, 10); p.fl |= PF.aim; return; }
      if (!see) { if (go(b.lx, b.lz, 3.7)) b.seen -= dt * 3; } else if (d > (wide ? 7 : 11)) go(q.x, q.z, 3.6, 6); else if (d < 3.2) { const k = 3 / (d || 1), x = p.x + (p.x - q.x) * k, z = p.z + (p.z - q.z) * k; if (this.free(x, z)) go(x, z, 2.6); else this.sway(b, q, dt); } else this.sway(b, q, dt); return;
    }
    const car = v && !g.vd(v).open, hit = car ? g.vehDist(v, p.x, p.z) < .85 : d < 1.35 && w.ray(p.x, p.z, q.x, q.z, edgeReach) < 0;
    if (hit) { this.turn(p, q.x, q.z, dt, 9); if (now >= b.cool && this.mob(b, q.id, false) < HARD.mob[lv]) { b.windT = now + HARD.wind[lv]; g.animate(p, it && def(it.t).melee?.two ? ACT.swing2 : it ? ACT.swing : ACT.punch, HARD.wind[lv] / .42); } return; }
    if (!see) { if (go(b.lx, b.lz, 3.8)) b.seen -= dt * 3; } else if (d < 3.4 && this.mob(b, q.id, false) >= HARD.mob[lv]) this.sway(b, q, dt); else go(q.x, q.z, q.veh ? 4 : 3.9, .9);
  }
  /** ขยับข้างไปมา หันหน้าหาเป้า */
  private sway(b: Bad, q: Pl, dt: number): void { const { g } = this, p = b.p; if (g.time > b.sT) { b.sT = g.time + rnd(.7, 1.8); b.sg = [-1, 0, 1][Math.floor(R() * 3)]; } const a = angTo(q.x - p.x, q.z - p.z) + Math.PI / 2; if (b.sg) [p.x, p.z] = g.w.move(p.x, p.z, Math.sin(a) * 1.2 * b.sg * dt, Math.cos(a) * 1.2 * b.sg * dt, PLAYER_R); this.turn(p, q.x, q.z, dt, 8); }
  /** ลั่นไก: ไกล วิ่งอยู่ อยู่ในรถ หรือมีของบังตัว ยิงพลาดบ่อย */
  private fire(b: Bad, q: Pl, d: number, v: Veh | undefined): void {
    const { g } = this, w = g.w, p = b.p, lv = g.opt.diff, it = this.arm(b)!, wide = it.t === SHOTGUN; b.aimT = 0; it.c = (it.c ?? 1) - 1; b.cool = g.time + rnd(1.5, 2.4) * HARD.rest[lv]; b.hold = g.time + .4; p.fl |= PF.aim; p.a = angTo(q.x - p.x, q.z - p.z);
    const c = clamp(1.02 - d * .055, .08, .85) * (v ? (Math.abs(v.v) > 3 ? .3 : .45) : q.spd > 3.2 ? .45 : q.spd > 1 ? .7 : 1) * (!v && !w.clear(p.x, p.z, q.x, q.z) ? .5 : 1) * (q.fl & PF.sneak ? .8 : 1) * (1 - .35 * g.night) * HARD.hit[lv], hit = R() < c, k = hit ? 1 : 1 + rnd(1, 4) / Math.max(d, 1), o = hit ? 0 : (R() < .5 ? -1 : 1) * rnd(.5, 1.6), s = Math.sin(p.a), C = Math.cos(p.a); this.bang(b, p.x + (q.x - p.x) * k + C * o, p.z + (q.z - p.z) * k - s * o);
    if (!hit) return; const dmg = wide ? (d < 4 ? rnd(28, 36) : d < 8 ? rnd(17, 25) : rnd(6, 12)) : rnd(14, 21); if (v && !g.vd(v).open && R() < .6) { g.hurtVeh(v, 7); g.fx('spark', v.x, v.z); return; } this.harm(b, q, dmg, 'gun');
  }
  /** ฟันลง: เป้าถอยทันก็พลาด */
  private cut(b: Bad, q: Pl, v: Veh | undefined): void {
    const { g } = this, p = b.p, t = this.arm(b)?.t ?? 0; if (v && !g.vd(v).open) { if (g.vehDist(v, p.x, p.z) < 1.1) { g.hurtVeh(v, 5); g.fx('bashv', p.x, p.z); } return; } const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 1.75 || q.up || g.w.ray(p.x, p.z, q.x, q.z, edgeReach) >= 0) return;
    if (g.combat.missed(q, 'club')) return;
    const M = def(t).melee; this.harm(b, q, t === MACHETE ? rnd(12, 18) : def(t).gun ? rnd(6, 10) : t ? rnd(M && M.dmg > 36 ? 10 : 8, 15) : rnd(4, 7), t === MACHETE ? 'blade' : 'club');
  }
  private harm(b: Bad, q: Pl, dmg: number, src: 'gun' | 'blade' | 'club'): void {
    const { g } = this, p = b.p, why = src === 'gun' ? 'โดนโจรยิง' : 'โดนโจรทำร้าย'; let n = dmg * HARD.dmg[g.opt.diff]; if (q.id >= NPC0) { if (q.id < BAND0) g.folk.hurt(q, n * .5, why, p.x, p.z); return; }
    if (g.time < (this.grace.get(q.id) ?? 0) || g.time < q.prot) return; this.grace.set(q.id, g.time + [1, .7, .45][g.opt.diff]); b.seen = g.time;
    if (q.s.hp - n < 5 && this.gang.mercy(q)) { n = Math.max(1, q.s.hp - 9); g.hurt(q, n, 'none', why, p.x, p.z); this.gang.spare(q, b); return; } g.hurt(q, n, src, why, p.x, p.z);
  }

  // ───────── ขนของ ถอย ยอมแพ้ ─────────
  private loot(b: Bad, dt: number): void {
    const { g } = this, p = b.p, o = g.w.objs.get(Number(b.goal.slice(1))), c = g.conts.get(b.goal); if (!o || !c || g.time > b.T + 45) { this.gang.idle(b); return; } if (!b.look && this.shoo(b)) return;
    if (b.look) {
      if (g.time < b.look) return; b.look = 0; let left = 3; const l = c.filter(i => worth(i.t) > 0 && (!def(i.t).uses || (i.c ?? 1) > 0)).sort((x, y) => worth(y.t) * y.n - worth(x.t) * x.n); let kg = 0;
      for (const i of l) { if (left <= 0 || kg > 9 || !this.gang.haul()) break; const n = i.n > 1 ? Math.max(1, Math.round(i.n * rnd(.35, .6))) : 1, t = i.n > n ? { ...i, u: g.uid++, n } : i; if (kg + itemWeight(t) > 14 && kg) continue; if (t === i) c.splice(c.indexOf(i), 1); else i.n -= n; b.bag.push(t); this.gang.haul(t); kg += itemWeight(t); left--; }
      g.showCont(b.goal); g.dirty = true; b.goal = ''; if (b.bag.length) this.say(b, any(SAY.gone)); this.gang.done(b); return;
    }
    const [x, z] = g.w.objCenter(o); if (g.w.objDist(o, p.x, p.z) < .95 && g.w.reachObj(o, p.x, p.z)) { p.a = angTo(x - p.x, z - p.z); b.look = g.time + SEARCH; g.animate(p, ACT.search, SEARCH); this.say(b, any(SAY.loot), 25); return; } this.storm(b, x, z, 3.6, dt, .3);
  }
  /** วิ่งหรือเดินกลับ พ้นสายตาแล้วหายไป */
  private flee(b: Bad, dt: number): void {
    const { g } = this, p = b.p, now = g.time, d = this.near(p.x, p.z); if ((d > 27 && (d > 36 || !this.watched(p.x, p.z, 36))) || (now > b.T + 60 && d > 15)) { this.gang.left(b); return; } if (d < 3 && !b.calm && this.shoo(b)) return;
    if (now > b.ot || Math.hypot(b.ox - p.x, b.oz - p.z) < 2) { b.ot = now + 14; const e = this.gang.exit(b); b.ox = e[0]; b.oz = e[1]; } this.walk(b, b.ox, b.oz, b.calm ? (d > 15 ? 3.6 : 2.35) : p.s.hp < b.max * .3 ? 3.9 : 4.5, dt, 1.5);
  }
  /** ยกมือยอมแพ้สักพักแล้วเดินจากไปมือเปล่า */
  private give(b: Bad): void { const { g } = this, p = b.p; if (g.time > b.T + 6) { this.set(b, B.flee); b.calm = false; return; } if (!p.anim) g.animate(p, ACT.wai, 2.4); }
  yield(b: Bad): void {
    const { g } = this, p = b.p; if (b.st === B.give) return; this.set(b, B.give); b.calm = true; g.animate(p, ACT.wai, 2.4); this.say(b, any(SAY.yield)); for (const i of this.goods(b)) g.dropItem(i, p.x, p.z); p.inv = []; p.eq.main = 0; b.am = 0; this.gang.fell(b, false);
  }
  /** ของทั้งหมดที่ตกอยู่กับคนคนนี้: อาวุธ กระสุนที่เหลือ ของที่ขนมา และของกินติดตัว */
  private goods(b: Bad): Item[] {
    const { g } = this, out: Item[] = []; for (const i of b.p.inv) { const d = def(i.t); if (d.melee?.cond) i.c = Math.max(2, Math.round(d.melee.cond * rnd(.25, .6))); if (d.gun) { i.d = +rnd(.2, .5).toFixed(2); const n = Math.min(b.am, 8); if (n > 0) out.push(g.item(d.gun.ammo, n)); } out.push(i); }
    out.push(...b.bag); b.bag = []; const x = [['noodle', 2], ['cannedfish', 1], ['water', 1], ['energy', 1], ['bandage', 1], ['cracker_s', 1]] as const, a = any(x), c = any(x); out.push(g.item(a[0], a[1])); if (c !== a && R() < .5) out.push(g.item(c[0], c[1])); if (b.i === 0) out.push(g.item('takrut'), g.item('shell', 4)); return out;
  }

  // ───────── เจ็บและตาย ─────────
  /** โดนทำร้าย คืน true ถ้าล้มลงไปเลย */
  hit(b: Bad, dmg: number, by: Pl | null, src: How, ax = 0, az = 0, push = 0): boolean {
    const { g } = this, p = b.p, l = Math.hypot(ax, az) || 1; if (!this.gang.men.includes(b)) return false; p.s.hp -= dmg; if (push) [p.x, p.z] = g.w.move(p.x, p.z, ax / l * push * .16, az / l * push * .16, PLAYER_R);
    if (src !== 'fire') { g.fx(src === 'gun' ? 'hitg' : src === 'blade' ? 'hitc' : src === 'car' ? 'carhit' : 'hitb', p.x, p.z, { a: +angTo(ax, az).toFixed(2), b: Math.round(dmg) }); g.fx('hurt', p.x, p.z, { p: p.id, a: +angTo(ax, az).toFixed(2), b: 1 }); if (dmg > 8 && R() < (src === 'gun' ? .55 : .7)) this.stun(b, .5); }
    if (by && b.st !== B.give) { b.mad = by.id; this.gang.provoked(b, by); if (b.st === B.loot) this.set(b, B.fight); } if (p.s.hp <= 0) { this.die(b, by); return true; } if (p.s.hp < b.max * (b.i ? .36 : .2) && !b.sunk && b.st !== B.give) { b.sunk = true; const r = this.gang.luck(); if (r < .42 && by && by.id < NPC0 && Math.hypot(by.x - p.x, by.z - p.z) < 10) { g.book.add(by, 'thug'); this.yield(b); } else if (r < .85) { this.say(b, any(SAY.flee), 3); const f = b.st === B.fight || b.st === B.loot || b.st === B.stand || b.st === B.come; this.set(b, B.flee); b.calm = false; if (f) this.gang.fell(b, false); } } return false;
  }
  /** เสียจังหวะ ที่เล็งหรือง้างอยู่หลุดไป */
  stun(b: Bad, t: number): void { const { g } = this; if (b.st === B.give || g.time < b.poise) return; b.poise = g.time + t + HARD.poise[g.opt.diff]; b.aimT = b.windT = b.look = 0; b.off = Math.max(b.off, g.time + t); b.cool = Math.max(b.cool, g.time + t + .35); g.animate(b.p, ACT.hit, Math.min(t, .6)); }
  private die(b: Bad, by: Pl | null): void {
    const { g } = this, p = b.p, id = g.zeds.newId(), gave = b.st === B.give || b.st === B.flee, c: Corpse = { id, x: +p.x.toFixed(2), z: +p.z.toFixed(2), a: p.a, kind: 0, seed: p.id, t: Math.round(g.time * 1000), h: +g.hour.toFixed(2), p: { name: p.name, prof: p.prof, look: p.look, c: BAND0 - NPC0 + b.i } }; g.corpses.set(id, c); g.conts.set('c' + id, this.goods(b)); p.inv = []; g.all({ k: 'co+', c: { ...c } }); if (R() < .35) c.rise = g.time + rnd(50, 90);
    g.fx('die', p.x, p.z); p.dead = true; if (by && by.id < NPC0) { g.xp(by, 'melee', 10); if (b.st !== B.give) g.book.add(by, 'thug'); } this.gang.remove(b); this.gang.dead(b); if (!gave) this.gang.fell(b, true); g.dirty = true;
  }

  // ───────── อาวุธของผู้เล่น ─────────
  /** โดนของมีคมหรือของแข็งในมือผู้เล่น คืนเครื่องหมายบนจอ (0 = ไม่โดน) */
  struck(p: Pl, M: Melee, k: number, crit: number, busy: number, max: number): number {
    const { g } = this; let best = 0, n = busy; for (const b of [...this.gang.men]) {
      const q = b.p, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), foe = this.gang.foe(b); if (n >= max && busy) break; if ((busy && !foe) || d > M.range + .3 || (d > .45 && Math.abs(angDiff(p.a, angTo(dx, dz))) > clamp(M.arc * .66, .45, 1.1)) || g.w.ray(p.x, p.z, q.x, q.z, edgeReach) >= 0) continue; if (n++ >= Math.max(1, max)) break;
      const back = !foe && (p.fl & PF.sneak) > 0 && Math.abs(angDiff(q.a, angTo(dx, dz))) < 1.2, c = back || R() < crit, dead = this.hit(b, M.dmg * rnd(.85, 1.15) * k * (c ? 1.9 : 1), p, M.kind === 'blunt' ? 'club' : 'blade', dx, dz, M.kind === 'stab' ? 1.2 : 2.6); if (!dead && R() < M.kd * .8) this.stun(b, .9); g.xp(p, 'melee', dead ? 9 : 3); best = Math.max(best, dead ? 2 : c ? 3 : 1);
    } return best;
  }
  /** กระสุนผู้เล่น: lines คือปลายทางของแต่ละเม็ดหลังโดนกำแพงและซอมบี้แล้ว */
  shot(p: Pl, lines: number[], dmg: number, range: number, weak: boolean, busy: boolean): number {
    const { g } = this, sum = new Map<Bad, number>(); for (let i = 0; i < lines.length; i += 2) {
      const dx = lines[i] - p.x, dz = lines[i + 1] - p.z, L = Math.hypot(dx, dz) || 1, s = dx / L, c = dz / L; let to: Bad | undefined, bf = L; for (const b of this.gang.men) { if (b.st === B.give || (busy && !this.gang.foe(b))) continue; const ex = b.p.x - p.x, ez = b.p.z - p.z, f = ex * s + ez * c; if (f > .2 && f < bf && Math.abs(ex * c - ez * s) < .38) { bf = f; to = b; } }
      if (to) { sum.set(to, (sum.get(to) ?? 0) + dmg * rnd(.85, 1.15) * (bf > range * .6 ? Math.max(.3, 1 - (bf / range - .6)) : 1)); lines[i] = +(p.x + s * bf).toFixed(1); lines[i + 1] = +(p.z + c * bf).toFixed(1); }
    }
    let best = 0; for (const [b, n] of sum) { const c = R() < .1, dead = this.hit(b, n * (c ? 2 : 1), p, 'gun', b.p.x - p.x, b.p.z - p.z, weak ? .5 : 2); g.xp(p, 'guns', dead ? 12 : 4); best = Math.max(best, dead ? 2 : c ? 3 : 1); } return best;
  }
  /** โดนผลักหรือถีบ */
  shoved(p: Pl, dmg: number): boolean {
    const { g } = this; let n = 0; for (const b of [...this.gang.men]) { const q = b.p, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > 1.65 || (d > .45 && Math.abs(angDiff(p.a, angTo(dx, dz))) > .95) || g.w.ray(p.x, p.z, q.x, q.z, edgeReach) >= 0) continue; if (n++ >= 2) break; g.fx('thud', q.x, q.z); if (!this.hit(b, dmg, p, 'club', dx, dz, 5)) this.stun(b, dmg > 5 ? 1.2 : .9); } return n > 0;
  }
}
