/** ซอมบี้และผี: การมองเห็น ได้ยิน เดินหาเหยื่อ พังประตู โจมตี */
import { bleeding } from '../shared/body';
import { BITE } from '../shared/combat';
import { OBJS, VEHS, carPush } from '../shared/defs';
import { E, FL, MAP, TAU, angDiff, angTo, clamp } from '../shared/const';
import { edgeClimb, edgeSolid, idx, inMap, type Building } from '../shared/world';
import { VF } from '../shared/net';
import { can } from '../shared/perks';
import { ZKINDS, ZPLACE, ZS, ZT, placeOf, isGhost } from '../shared/zombies';
import { FAR, Flows, WAY } from './flow';
import { WILD, beyond, fill, inTown, share } from './spread';
import type { Game } from './game';
import type { Pl, Zed } from './types';
import { tough } from '../shared/home';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
export const HARD = { hp: [.8, 1, 1.25], dmg: [.65, 1, 1.4], run: [.10, .24, .42], n: [.65, 1, 1.35], sight: [.85, 1, 1.15] };
const GH = MAP; // ตารางช่องละ 1 เมตรไว้หาเพื่อนบ้าน
/** ไกลทุกคนเกินนี้ (เมตร) และไม่ได้กำลังไปไหน ไม่ต้องคิดอะไรเลย */
const AWAKE = 120;

export class Zeds {
  list: Zed[] = []; by = new Map<number, Zed>(); flows: Flows; private head = new Int32Array(GH * GH).fill(-1); private nxt = new Int32Array(4096); private used = new Int32Array(4096); private nu = 0; private next = 1; private hordeT = 0; horde = new Set<number>(); spawnedNight = -1; private far = 0;
  /** ตัวที่ตื่นอยู่: ใกล้ใครสักคน หรือกำลังไปหาเสียง ที่เหลือยืนรอที่เดิม แผนที่กว้างเท่าไรงานต่อรอบจึงขึ้นกับจำนวนรอบตัวคนเท่านั้น */ on: Zed[] = []; private onT = 0; private onN = -1; private onL?: Zed[];
  constructor(private g: Game) { this.flows = new Flows(g.w); }
  /** จัดรายชื่อตัวที่ตื่นใหม่ ทุกวินาทีหรือเมื่อมีตัวเพิ่มหรือหายไป */
  private wake(): void { const { g } = this, ps: { x: number; z: number }[] = [...g.alive(), ...g.targets()], D = AWAKE * AWAKE; /* คนที่เพิ่งเข้าเมืองหรือล้มอยู่ ซอมบี้ยังไม่เล่นงาน แต่ต้องเห็นมันอยู่รอบตัว และรอบจุดที่ส่องกล้องหรือบินโดรนไปดูด้วย */ for (const p of g.alive()) { const e = g.gear?.eye(p); if (e) ps.push({ x: e[0], z: e[1] }); } this.onT = 1; this.onL = this.list; this.onN = this.list.length; this.on = this.list.filter(z => z.mem > 0 || z.fire > 0 || z.sg || isGhost(z.kind) || ps.some(p => (p.x - z.x) ** 2 + (p.z - z.z) ** 2 < D)); }
  /** จำนวนในตัวเมืองเมื่อมีผู้เล่น n คน และจำนวนทั้งแผนที่ */
  town(n = Math.max(1, this.g.alive().length)): number { return Math.min(675, Math.round((230 + 45 * (n - 1)) * HARD.n[this.g.opt.diff] * this.g.opt.zed)); } // เพดานเท่ากับ 7 คนระดับโหดสุด
  get want(): number { return this.town() + Math.round(this.town() * WILD) + beyond(this.town()); }
  newId(): number { for (;;) { const i = this.next++; if (this.next > 65000) this.next = 1; if (!this.by.has(i) && !this.g.corpses.has(i)) return i; } }
  pickKind(place: string): number { const day = this.g.day, sp = this.g.opt.spec ? clamp(.012 + .009 * day, 0, .09) * [.6, 1, 1.4][this.g.opt.diff] : 0; if (R() < sp) { const q = R(); return q < .34 ? ZS.brute : q < .62 ? ZS.screamer : ZS.crawler; } const t = ZPLACE[place] ?? ZPLACE.street; let s = t.reduce((a, b) => a + b[1], 0) * R(); for (const [k, w] of t) if ((s -= w) < 0) return ZKINDS.findIndex(q => q.id === k); return 0; }
  add(kind: number, x: number, z: number, o: Partial<Zed> = {}): Zed {
    const d = this.g.opt.diff, run = R() < HARD.run[d], sp = kind === ZS.brute ? 1.15 : kind === ZS.screamer ? 1.9 : kind === ZS.crawler ? rnd(2.7, 3.3) : kind === ZS.krasue ? 2.7 : kind === ZS.pret ? 1.35 : run ? rnd(1.9, 2.9) : rnd(.8, 1.25);
    const z_: Zed = { id: this.newId(), kind, x, z, a: rnd(0, TAU), hp: 62 * ZKINDS[kind].hp * rnd(.85, 1.15) * HARD.hp[d], st: kind === ZS.crawler ? ZT.crawl : R() < .1 ? ZT.sit : ZT.idle, t: 0, sp, tgt: 0, gx: 0, gz: 0, mem: 0, cd: 0, hit: false, blood: Math.floor(R() * 4), fire: 0, wx: x, wz: z, ex: -1, nav: 0, think: R() * .3, acc: 0, stuck: 0, cx: x, cz: z, prey: 0, scared: 0, vx: 0, vz: 0, ob: 0, sg: false, dz: false, ...o };
    this.list.push(z_); this.by.set(z_.id, z_); this.onN = -1; return z_;
  }
  open(x: number, z: number): boolean { if (!inMap(x, z)) return false; const i = idx(x, z), f = this.g.w.floor[i]; return !this.g.w.block[i] && f !== FL.water && f !== FL.paddy; }
  /** เกิดตรงนี้ได้: ไกลทุกคน ไม่ใช่ย่านที่สงบ และไม่ใช่ในฐานหรือบ้านที่มีคนใช้เป็นที่นอน */
  safe(x: number, z: number, r: number): boolean { if (this.g.turf?.bar(x, z)) return false; const f = this.g.base?.at(); if (f && (f[0] - x) ** 2 + (f[1] - z) ** 2 < 576) return false; for (const p of this.g.pls.values()) if ((!p.dead && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r) || (p.home && (p.home[0] - x) ** 2 + (p.home[1] - z) ** 2 < 144)) return false; const s = this.g.w.spawn; return this.g.hour > 30 || (s.x - x) ** 2 + (s.z - z) ** 2 > r * r; }
  /** เอาออกเงียบ ๆ n ตัว ไกลผู้เล่นที่สุดก่อน ตัวที่กำลังบุกฐานไม่นับ ตัวที่มีของติดอยู่กลายเป็นศพให้ค้นต่อได้ */
  thin(n: number, ok: (z: Zed) => boolean = () => true): void {
    const ps = this.g.alive(), d = (z: Zed): number => { let m = 1e9; for (const p of ps) m = Math.min(m, (p.x - z.x) ** 2 + (p.z - z.z) ** 2); return m; }, out = this.list.filter(z => !z.sg && !z.hd && !isGhost(z.kind) && ok(z)).map(z => [d(z), z] as const).sort((a, b) => b[0] - a[0]).slice(0, n), gone = new Set(out.map(q => q[1]));
    for (const z of gone) if (z.loot?.length || z.who) { gone.delete(z); this.kill(z, null, ''); } this.list = this.list.filter(z => !gone.has(z)); for (const z of gone) { this.by.delete(z.id); this.horde.delete(z.id); }
  }
  /** ประชากรเริ่มต้น กระจายตามชนิดอาคารและถนน far = เติมระหว่างเกม ต้องห่างผู้เล่นอย่างน้อยเท่านี้ */
  populate(n: number, far = 0): void {
    n = share(this.g, n, Math.max(24, far)); const wild = Math.round(n * WILD / (1 + WILD)); fill(this.g, wild, Math.max(24, far)); this.downtown(n - wild, far);
  }
  /** วาง n ตัวในตัวเมืองเดิม */
  downtown(n: number, far = 0): void {
    const w = this.g.w, bs = w.buildings.slice(0, w.core.b).map(b => ({ b, k: b.w * b.d * (b.kind.startsWith('house') ? .7 : b.kind === 'shack' ? .4 : ['clinic', 'police', 'market', 'mart'].includes(b.kind) ? 1.9 : 1.1) })), tot = bs.reduce((a, b) => a + b.k, 0);
    let made = 0; for (let t = 0; t < n * 14 && made < n; t++) {
      if (R() < .5) { let s = R() * tot, b: Building = bs[0].b; for (const q of bs) if ((s -= q.k) < 0) { b = q.b; break; } const x = Math.floor(rnd(b.x, b.x + b.w)), z = Math.floor(rnd(b.z, b.z + b.d)); if (!this.open(x, z) || !this.safe(x, z, Math.max(22, far))) continue; this.add(this.pickKind(placeOf(b.kind)), x + .5, z + .5); made++; }
      else { const x = Math.floor(inTown(24, 34)), z = Math.floor(inTown(16, 16)), i = idx(x, z); if (!this.open(x, z) || w.bld[i] || !this.safe(x, z, Math.max(24, far))) continue; const f = w.floor[i], road = f === FL.asphalt || f === FL.sidewalk || f === FL.concrete; if (!road && R() < .62) continue; const k = this.pickKind(road ? 'street' : 'field'); this.add(k, x + .5, z + .5); made++; }
    }
  }
  /** เกิดนอกสายตาผู้เล่น */
  spawnFar(n: number, cx?: number, cz?: number, r0 = 52, r1 = 74): Zed[] {
    const out: Zed[] = []; for (let t = 0; t < n * 30 && out.length < n; t++) { let x: number, z: number; if (cx === undefined) { x = inTown(4, 34); z = inTown(4, 4); } else { const a = rnd(0, TAU), d = rnd(r0, r1); x = cx + Math.sin(a) * d; z = cz! + Math.cos(a) * d; } const tx = Math.floor(x), tz = Math.floor(z); if (!this.open(tx, tz) || this.g.w.bld[idx(tx, tz)] || !this.safe(x, z, cx === undefined ? 60 : r0 * .8)) continue; out.push(this.add(this.pickKind(this.g.w.floor[idx(tx, tz)] === FL.asphalt ? 'street' : 'field'), tx + .5, tz + .5)); } return out;
  }
  /** เสียงดังที่ (x,z) ได้ยินในรัศมี r */
  noise(x: number, z: number, r: number, hold = 0): void {
    // ฝนและฟ้าร้องกลบเสียง กลางคืนเงียบเสียงเดินทางไกล กำแพงบ้านกั้นเสียงได้ส่วนหนึ่ง
    const { g } = this, loud = r >= 40, at = (a: number, b: number): number => g.w.indoor(a, b), here = at(x, z); if (!loud) r *= (g.time < g.boom ? .45 : 1) * (1 - .35 * Math.min(1, g.rain)) * (1 + .12 * g.night);
    for (const q of this.list) { if (isGhost(q.kind) || (q.sg && q.ob && !q.tgt)) continue; const d = Math.hypot(q.x - x, q.z - z); if (d > r || (at(q.x, q.z) !== here && d * (loud ? 1.15 : 1.4) > r)) continue; if (q.tgt && q.mem > 2 && d > 4) continue; if (q.st === ZT.sit && d > r * .7) continue; const e = d * .12; q.gx = x + rnd(-e, e); q.gz = z + rnd(-e, e); q.mem = Math.max(q.mem, 7 + d * 1.2 + hold); q.nav = 0; if (q.st === ZT.sit || q.st === ZT.eat) this.set(q, ZT.idle); }
  }
  set(z: Zed, st: number): void { z.st = st; z.t = 0; }
  update(dt: number): void {
    if ((this.onT -= dt) <= 0 || this.onL !== this.list || this.onN !== this.list.length) this.wake(); const { g, on: list, head, nxt } = this, ps = g.targets(), night = g.night; this.far = (this.far + 1) % 10;
    for (let i = 0; i < this.nu; i++) head[this.used[i]] = -1; this.nu = 0; for (let i = 0; i < list.length && i < nxt.length; i++) { const z = list[i], c = Math.floor(z.z) * GH + Math.floor(z.x); nxt[i] = head[c]; head[c] = i; this.used[this.nu++] = c; }
    for (let i = list.length - 1; i >= 0; i--) {
      const z = list[i]; if (this.by.get(z.id) !== z) continue; let nd = Infinity; for (const p of ps) { const d = (p.x - z.x) ** 2 + (p.z - z.z) ** 2; if (d < nd) nd = d; }
      if (nd > 3600 && z.mem <= 0 && !z.fire) { if (z.id % 10 !== this.far) continue; this.step(z, dt * 10, ps, night, true); } else this.step(z, dt, ps, night, false);
    }
  }
  private step(z: Zed, dt: number, ps: Pl[], night: number, far: boolean): void {
    const { g } = this, w = g.w; z.t += dt; z.cd -= dt;
    if (z.fire > 0) { z.fire -= dt; z.hp -= 15 * dt; if (z.hp <= 0) { this.kill(z, null, 'ไฟคลอก'); return; } }
    if (z.kind === ZS.krasue) { this.krasue(z, dt, ps); return; } if (z.kind === ZS.pret) { this.pret(z, dt, ps); return; }
    const base = z.kind === ZS.crawler || z.lame ? ZT.crawl : ZT.idle;
    if (z.st === ZT.hold) { g.combat.keep(z, dt); return; }
    if (z.vx || z.vz) { [z.x, z.z] = w.move(z.x, z.z, z.vx * dt, z.vz * dt, .27); const k = Math.exp(-dt * 6); z.vx *= k; z.vz *= k; if (Math.abs(z.vx) + Math.abs(z.vz) < .05) z.vx = z.vz = 0; }
    if (z.lame && (z.st === ZT.getup || (z.st === ZT.down && z.t > z.scared))) { this.set(z, base); return; } // ขาหักแล้วลุกไม่ได้
    switch (z.st) {
      case ZT.down: if (z.t > z.scared) this.set(z, ZT.getup); return;
      case ZT.getup: if (z.t > 1) this.set(z, base); return;
      case ZT.stagger: if (z.t > .45) this.set(z, base); return;
      case ZT.climb: if (z.t > 1.6) { z.x = z.cx; z.z = z.cz; z.nav = 0; if (z.kind !== ZS.crawler && R() < .3) { this.set(z, ZT.down); z.scared = rnd(.7, 1.5); g.fx('thud', z.x, z.z); } else this.set(z, base); } return;
      case ZT.scream: if (z.t > 1.7) { this.set(z, base); } return;
      case ZT.attack: {
        const p = g.body(z.tgt); if (p) z.a += angDiff(z.a, angTo(p.x - z.x, p.z - z.z)) * Math.min(1, dt * 8);
        if (!z.hit && z.t > BITE.at + (p ? g.combat.grace(p) : 0)) { z.hit = true; if (p) this.bite(z, p); } if (z.t > (z.kind === ZS.brute ? 1.25 : .95)) this.set(z, base); return;
      }
      case ZT.bash: if (z.t > .95) { this.set(z, base); z.nav = 0; } return;
    }
    z.think -= dt; if (z.think <= 0) { z.think = far ? 1 : .2; this.look(z, ps, night); }
    const p = z.tgt ? g.body(z.tgt) : undefined;
    // โจมตี คนบนหอคอยเอื้อมไม่ถึง ต้องทุบหอให้พัง
    if (p?.up) z.ob = p.up; else if (p && z.cd <= 0 && !p.dead && p.down <= 0) {
      const v = p.veh ? g.vehs.get(p.veh) : undefined, reach = z.kind === ZS.brute ? 1.5 : 1.12;
      if (v && !g.vd(v).open) { if (g.vehDist(v, z.x, z.z) < .75) { this.set(z, ZT.bash); z.cd = 1.1; z.a = angTo(v.x - z.x, v.z - z.z); g.hurtVeh(v, z.kind === ZS.brute ? 32 : 6); g.fx('bashv', z.x, z.z); return; } }
      else { const d = Math.hypot(p.x - z.x, p.z - z.z); if (d < reach + (v ? .5 : 0) && w.ray(z.x, z.z, p.x, p.z, edgeSolid) < 0) { this.set(z, ZT.attack); z.hit = false; z.cd = .25; return; } }
    }
    if (z.ob && z.cd <= 0 && z.mem > 0) { const o = w.objs.get(z.ob); if (!o) z.ob = 0; else if (w.objDist(o, z.x, z.z) < .62) { const [ox, oz] = w.objCenter(o); if (w.reachObj(o, z.x, z.z)) { z.a = angTo(ox - z.x, oz - z.z); this.set(z, ZT.bash); z.cd = 1; g.base.hit(o, z.kind === ZS.brute ? 30 : z.kind === ZS.crawler ? 4 : 6); return; } } }
    if (z.prey && z.cd <= 0) { const b = g.beasts.by.get(z.prey); if (!b || b.dead) z.prey = 0; else if (Math.hypot(b.x - z.x, b.z - z.z) < .9) { z.cd = 1.2; g.beasts.hurt(b, 30, null); if (b.dead) { this.set(z, ZT.eat); z.mem = 0; z.prey = 0; } return; } else { z.gx = b.x; z.gz = b.z; z.mem = Math.max(z.mem, 1); } }
    let sp = 0;
    if (z.mem > 0) {
      z.mem -= dt; z.nav -= dt; if (z.nav <= 0) { z.nav = far ? 1 : .24 + R() * .1; this.nav(z); }
      if (z.st === ZT.sit || z.st === ZT.eat) this.set(z, base);
      sp = z.sp * (p ? 1 : .82) * (1 + .12 * night); if (p && Math.hypot(p.x - z.x, p.z - z.z) < 2.6) sp = Math.max(sp * 1.3, 1.35); if (Math.hypot(z.gx - z.x, z.gz - z.z) < .5 && !p) { z.mem = 0; z.wx = z.x; z.wz = z.z; }
    } else {
      z.tgt = z.ob = 0; if (z.st === ZT.sit) return; if (z.st === ZT.eat) { if (z.t > 14) this.set(z, base); return; }
      if (z.t > 4 + (z.id % 7)) { z.t = 0; z.ex = -1; if (R() < .5) { const a = z.a + rnd(-1.6, 1.6), d = rnd(1, 5); z.wx = z.x + Math.sin(a) * d; z.wz = z.z + Math.cos(a) * d; if (!w.clear(z.x, z.z, z.wx, z.wz)) { z.wx = z.x; z.wz = z.z; } } }
      sp = z.kind === ZS.crawler ? .5 : .45;
    }
    if (z.lame) sp = Math.min(sp, .68);
    if (g.flood.wet) sp *= g.flood.slow(z.x, z.z); // ลุยน้ำช้าลงเท่ากับคน
    if (z.dz) sp *= .72; // แสงจ้าแยงตา เดินช้าลง
    // ขอบขวางทาง: ปีนหรือทุบ
    if (z.ex >= 0 && z.mem > 0) {
      const [mx, mz] = w.edgeMid(z.ex), k = w.getK(z.ex), s = w.getS(z.ex); if (!edgeSolid(k, s)) { z.ex = -1; z.nav = 0; }
      else if (Math.hypot(mx - z.x, mz - z.z) < .78) {
        z.a = angTo(z.ex & 1 ? mx - z.x : 0, z.ex & 1 ? 0 : mz - z.z);
        if (edgeClimb(k, s) && z.kind !== ZS.brute && !z.lame) { const sx = Math.sign(mx - z.x) || 1, sz = Math.sign(mz - z.z) || 1; z.cx = z.ex & 1 ? mx + sx * .45 : z.x; z.cz = z.ex & 1 ? z.z : mz + sz * .45; this.set(z, ZT.climb); return; }
        if (z.cd <= 0) { this.set(z, ZT.bash); z.cd = 1; g.hitEdge(z.ex, z.kind === ZS.brute ? 46 : z.kind === ZS.crawler ? 6 : 11, z.kind === ZS.brute); } return;
      }
    }
    const dx = z.wx - z.x, dz = z.wz - z.z, d = Math.hypot(dx, dz); let vx = 0, vz = 0;
    if (d > .12) { vx = dx / d * sp; vz = dz / d * sp; z.a += clamp(angDiff(z.a, angTo(dx, dz)), -7 * dt, 7 * dt); } else sp = 0;
    // เว้นระยะกันเอง
    if (!far) { const cx = Math.floor(z.x), cz = Math.floor(z.z); for (let tz = Math.max(0, cz - 1); tz <= cz + 1 && tz < GH; tz++) for (let tx = Math.max(0, cx - 1); tx <= cx + 1 && tx < GH; tx++) for (let j = this.head[tz * GH + tx]; j >= 0; j = this.nxt[j]) { const o = this.on[j]; if (!o || o === z || o.st === ZT.down) continue; const ax = z.x - o.x, az = z.z - o.z, q = ax * ax + az * az, m = z.kind === ZS.brute || o.kind === ZS.brute ? .8 : .56; if (q < m * m && q > 1e-6) { const l = Math.sqrt(q), f = (m - l) * 3.2; vx += ax / l * f; vz += az / l * f; } } }
    if (vx || vz) {
      const ox = z.x, oz = z.z; [z.x, z.z] = w.move(z.x, z.z, vx * dt, vz * dt, .27); if (!isGhost(z.kind)) for (const v of g.vehs.values()) { if (Math.abs(v.v) > 1.5) continue; const c = carPush(v, z.x, z.z, .3, z.id & 1 ? 1 : -1); if (c) { const k = Math.hypot(vx, vz) * dt * .8; [z.x, z.z] = w.move(z.x, z.z, c[0] - z.x + c[2] * k, c[1] - z.z + c[3] * k, .27); } } const mv = Math.hypot(z.x - ox, z.z - oz);
      if (g.shop.st && !isGhost(z.kind)) g.shop.bump(z, Math.hypot(vx, vz) * dt * .8);
      if (sp > .3 && mv < sp * dt * .25) { z.stuck += dt; if (z.stuck > 1.2) { z.stuck = 0; z.nav = 0; const a = rnd(0, TAU); z.wx = z.x + Math.sin(a); z.wz = z.z + Math.cos(a); if (z.mem > 0) z.nav = .6; if (z.sg) z.ob = this.blocker(z) || z.ob; } } else z.stuck = 0;
    }
    if (z.kind !== ZS.crawler && !z.lame) { const st = sp < .1 ? ZT.idle : sp > 1.75 ? ZT.run : ZT.walk; if (st !== z.st) { z.st = st; } }
    g.traps(z, dt);
  }
  /** ฐานถูกปิดทึบจนไม่มีทางเข้า: หาลังหรือของที่ขวางหน้าไว้ทุบ */
  private blocker(z: Zed): number { const { w } = this.g, f = this.g.base.flag; if (!f || this.flows.big(f.x + .5, f.z + .5, this.g.time).at(Math.floor(z.x), Math.floor(z.z)) !== FAR) return 0; let id = 0, bd = .62; w.near(z.x, z.z, 1, o => { const d = OBJS[o.t], q = (d.hp || (this.g.added.has(o.id) && tough(o.t))) && d.solid ? w.objDist(o, z.x, z.z) : 9; if (q < bd) { bd = q; id = o.id; } }); return id; }
  /** มองหาเหยื่อ */
  private look(z: Zed, ps: Pl[], night: number): void {
    const { g } = this, w = g.w, H = HARD.sight[g.opt.diff]; let best: Pl | undefined, bd = 1e9; z.dz = night > .3 && g.base.beam(z.x, z.z);
    for (const p of ps) {
      const d = Math.hypot(p.x - z.x, p.z - z.z); if (d > 27 || g.gear?.hide(p, z)) continue; let r = (13 - 5 * night) * H; if (night > .3) { if (p.light) r = Math.max(r, 14); if (p.lit) r = Math.max(r, 15); const v = p.veh ? g.vehs.get(p.veh) : undefined; if (v && v.fl & VF.lights) r = Math.max(r, VEHS[v.k].pedal ? 15 : 19); } if (p.fl & 2) r *= p.hide ? .3 : .55; else if (p.run) r *= 1.3; if (p.veh && !VEHS[g.vehs.get(p.veh)?.k ?? 0].pedal) r *= 1.4; if (g.rain > .3) r *= .85; if (night > .3 && can(p, 'shade')) r *= .67;
      if (Math.abs(angDiff(z.a, angTo(p.x - z.x, p.z - z.z))) > 1.25) r *= .35; if (z.tgt === p.id) r = r * 1.6 + 2; if (d < (p.fl & 2 ? 1.1 : 2.3)) r = 99; if (d < r && d < bd && (p.up ? w.ray(z.x, z.z, p.x, p.z, w.high) < 0 : w.los(z.x, z.z, p.x, p.z))) { best = p; bd = d; }
    }
    if (best) {
      const fresh = z.tgt !== best.id; z.tgt = best.id; z.gx = best.x; z.gz = best.z; z.mem = 9; z.prey = 0; if (fresh) z.nav = 0;
      if (z.kind === ZS.screamer && fresh && z.cd <= 0 && bd > 3) { this.set(z, ZT.scream); z.cd = 11; z.a = angTo(best.x - z.x, best.z - z.z); g.fx('scream', z.x, z.z); this.noise(best.x, best.z, 46, 8); for (const p of ps) if (Math.hypot(p.x - z.x, p.z - z.z) < 14) p.s.pa = Math.min(100, p.s.pa + 22); return; }
      if (fresh) { if (R() < .3) g.fx('groan', z.x, z.z); for (const o of this.on) if (o !== z && !o.tgt && !isGhost(o.kind) && Math.abs(o.x - z.x) < 6 && Math.abs(o.z - z.z) < 6 && R() < .55) { o.gx = best.x; o.gz = best.z; o.mem = Math.max(o.mem, 6); } }
    } else {
      if (z.tgt && z.mem < 8) { const q = g.pls.get(z.tgt); if (q && can(q, 'fade')) z.mem *= .5; z.tgt = 0; }
      if (!z.prey && z.mem <= 0 && R() < .3) { const b = g.beasts.nearest(z.x, z.z, 5); if (b && w.los(z.x, z.z, b.x, b.z)) { z.prey = b.id; z.mem = 4; z.gx = b.x; z.gz = b.z; } }
    }
  }
  /** จุดเดินถัดไปตามสนามทิศทาง */
  private nav(z: Zed): void {
    const w = this.g.w, d = Math.hypot(z.gx - z.x, z.gz - z.z); z.ex = -1; if (d < 15 && w.clear(z.x, z.z, z.gx, z.gz)) { z.wx = z.gx; z.wz = z.gz; return; }
    const f = z.sg && !z.tgt && this.g.base.flag?.id === z.ob ? this.flows.big(z.gx, z.gz, this.g.time) : this.flows.to(z.gx, z.gz, this.g.time, z.tgt ? (d > 10 ? 2 : 0) : 3); if (!f.step(z.x, z.z, z.gx, z.gz)) { const a = angTo(z.gx - z.x, z.gz - z.z) + rnd(-.6, .6); z.wx = z.x + Math.sin(a) * 3; z.wz = z.z + Math.cos(a) * 3; if (d < 40) z.mem -= .5; if (z.tgt && !z.sg) z.ob = this.g.home.bar(z.x, z.z) || z.ob; return; }
    z.ex = WAY.e; z.wx = WAY.x; z.wz = WAY.z;
  }
  private bite(z: Zed, p: Pl): void {
    const { g } = this, reach = z.kind === ZS.brute ? 1.9 : 1.45; if (p.dead || p.down > 0 || p.up || Math.hypot(p.x - z.x, p.z - z.z) > reach + (p.veh ? .5 : 0)) return; if (Math.abs(angDiff(z.a, angTo(p.x - z.x, p.z - z.z))) > 1.2) return;
    if (g.combat.grab(z, p)) return;
    g.hurt(p, (z.kind === ZS.brute ? rnd(17, 25) : z.kind === ZS.crawler || z.lame ? rnd(5, 9) : rnd(6, 11)) * HARD.dmg[g.opt.diff], z.kind === ZS.brute ? 'brute' : z.kind === ZS.crawler || z.lame ? 'legs' : 'zed', ZKINDS[z.kind].n, z.x, z.z);
  }
  /** ผลักหรือตี */
  damage(z: Zed, dmg: number, by: Pl | null, o: { kd?: number; push?: number; ax?: number; az?: number; how?: string; /** โอกาสชะงัก */ st?: number } = {}): boolean {
    if (by && o.push) dmg = this.g.combat.low(z, by, dmg, o);
    if (z.kind === ZS.pret) { this.g.fx('ghosthit', z.x, z.z); return false; } z.hp -= dmg; if (dmg > 12) z.blood = Math.min(7, z.blood + 1); const heavy = z.kind === ZS.brute;
    if (by && dmg > 0) { z.tgt = by.id; z.gx = by.x; z.gz = by.z; z.mem = 9; } if (z.hp <= 0) { this.kill(z, by, o.how ?? ''); return true; }
    if (z.st === ZT.hold && this.g.combat.hit(z, by)) return false;
    const jolt = R() < (o.st ?? 1); if (o.push && jolt && !heavy && z.kind !== ZS.krasue) { const l = Math.hypot(o.ax ?? 0, o.az ?? 0) || 1; z.vx = (o.ax ?? 0) / l * o.push; z.vz = (o.az ?? 0) / l * o.push; }
    if (z.kind === ZS.krasue) { z.scared = 5; return false; }
    if (z.st !== ZT.down && R() < (o.kd ?? 0) * (heavy ? .1 : 1)) { this.set(z, ZT.down); z.scared = rnd(1.6, 3); } else if (jolt && z.st !== ZT.down && z.st !== ZT.climb && (!heavy || R() < .25)) this.set(z, ZT.stagger); return false;
  }
  kill(z: Zed, by: Pl | null, how: string): void {
    if (z.kind === ZS.krasue && by) this.g.book.ghost(by);
    const i = this.list.indexOf(z); if (i >= 0) this.list.splice(i, 1); this.by.delete(z.id); this.horde.delete(z.id); if (z.kind === ZS.krasue) { this.g.fx('ghostgone', z.x, z.z); if (by) { by.kills++; this.g.xp(by, 'melee', 60); this.g.say(`${by.name} ไล่กระสือไปได้`, 'good'); } return; }
    this.g.zedDead(z, by, how);
  }
  // ───────── ผี ─────────
  private krasue(z: Zed, dt: number, ps: Pl[]): void {
    const { g } = this; if (!g.isNight) { z.t += dt; this.kill(z, null, 'เช้า'); return; } let best: Pl | undefined, bd = 34; for (const p of ps) { if (p.buff.merit > g.hour) continue; const d = Math.hypot(p.x - z.x, p.z - z.z) * (bleeding(p.s) ? .5 : 1) * (g.pls.size > 1 && ps.some(q => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 5) ? 1.3 : 1); if (d < bd) { bd = d; best = p; } }
    const lit = this.lightOn(z.x, z.z, ps); if (lit) { if (z.scared <= 0) g.fx('hiss', z.x, z.z); z.scared = 6; } z.scared -= dt; let tx = z.wx, tz = z.wz, sp = 1.1; const real = best ? Math.hypot(best.x - z.x, best.z - z.z) : 99;
    if (z.scared > 0 && best) { const a = angTo(z.x - best.x, z.z - best.z); tx = z.x + Math.sin(a) * 6; tz = z.z + Math.cos(a) * 6; sp = 4.2; z.tgt = 0; }
    else if (best) { z.tgt = best.id; const side = Math.sin(g.time * .9 + z.id) * Math.min(3, real * .4), a = angTo(best.x - z.x, best.z - z.z); tx = best.x + Math.cos(a) * side; tz = best.z - Math.sin(a) * side; sp = z.sp * (real > 8 ? 1 : 1.25); if (real < 1.25 && z.cd <= 0) { z.cd = 2.2; this.set(z, ZT.attack); g.hurt(best, rnd(8, 14) * HARD.dmg[g.opt.diff], 'ghost', 'กระสือ', z.x, z.z); best.s.pa = Math.min(100, best.s.pa + 30); z.scared = 1.6; } else if (real < 16) best.s.pa = Math.min(100, best.s.pa + dt * 3.5); }
    else if (z.t > 6) { z.t = 0; z.wx = clamp(z.x + rnd(-9, 9), 6, MAP - 6); z.wz = clamp(z.z + rnd(-9, 9), 6, MAP - 6); }
    if (z.st === ZT.attack && z.t > .7) this.set(z, ZT.walk); const dx = tx - z.x, dz = tz - z.z, d = Math.hypot(dx, dz); if (d > .2) { const nx = z.x + dx / d * sp * dt, nz = z.z + dz / d * sp * dt; const e = g.w.ray(z.x, z.z, nx, nz, (k, s) => edgeSolid(k, s) && k !== E.lowfence && k !== E.rail && k !== E.mesh && k !== E.blockwall && !edgeClimb(k, s)); if (e < 0) { z.x = clamp(nx, 2, MAP - 2); z.z = clamp(nz, 2, MAP - 2); } else if (g.w.ray(z.x, z.z, nx, z.z, edgeSolid) < 0) z.x = nx; else if (g.w.ray(z.x, z.z, z.x, nz, edgeSolid) < 0) z.z = nz; z.a += clamp(angDiff(z.a, angTo(dx, dz)), -5 * dt, 5 * dt); if (z.st !== ZT.attack) z.st = ZT.walk; }
  }
  /** มีแสงแรง (ไฟฉายส่องโดน กองไฟ คบ) ตรงนี้ไหม */
  lightOn(x: number, z: number, ps: Pl[]): boolean {
    if (this.g.base.beam(x, z)) return true;
    for (const p of ps) { if (!p.light) continue; const d = Math.hypot(x - p.x, z - p.z), l = this.g.lightOf(p); if (l && d < (l.cone ? 10 : 5) && (!l.cone || Math.abs(angDiff(p.a, angTo(x - p.x, z - p.z))) < .42) && this.g.w.los(p.x, p.z, x, z)) return true; }
    for (const [id, s] of this.g.s.os) if ((s.fire ?? 0) > 0) { const o = this.g.w.objs.get(id); if (o && Math.hypot(o.x + .5 - x, o.z + .5 - z) < 5.5) return true; } return false;
  }
  private pret(z: Zed, dt: number, ps: Pl[]): void {
    const { g } = this; if (!g.isNight) { this.drop(z); return; } let best: Pl | undefined, bd = 40; for (const p of ps) { const d = Math.hypot(p.x - z.x, p.z - z.z); if (d < bd && !g.w.indoor(p.x, p.z) && !(p.buff.merit > g.hour)) { bd = d; best = p; } }
    if (z.st === ZT.attack) { if (!z.hit && z.t > .8) { z.hit = true; for (const p of ps) if (Math.hypot(p.x - z.x, p.z - z.z) < 3.1 && Math.abs(angDiff(z.a, angTo(p.x - z.x, p.z - z.z))) < 1) { g.hurt(p, rnd(16, 24) * HARD.dmg[g.opt.diff], 'pret', 'เปรต', z.x, z.z); p.s.pa = Math.min(100, p.s.pa + 35); } } if (z.t > 2) this.set(z, ZT.idle); return; }
    if (z.st === ZT.scream) { if (z.t > 2.4) this.set(z, ZT.idle); return; } if (z.cd <= 0 && best) { z.cd = rnd(14, 24); this.set(z, ZT.scream); g.fx('wail', z.x, z.z); this.noise(z.x, z.z, 34); for (const p of ps) if (Math.hypot(p.x - z.x, p.z - z.z) < 30) p.s.pa = Math.min(100, p.s.pa + 26); return; }
    if (best) { z.wx = best.x; z.wz = best.z; if (bd < 2.7) { this.set(z, ZT.attack); z.hit = false; return; } } else if (z.t > 9) { z.t = 0; z.wx = clamp(z.x + rnd(-14, 14), 10, MAP - 10); z.wz = clamp(z.z + rnd(-14, 14), 10, MAP - 10); }
    const dx = z.wx - z.x, dz = z.wz - z.z, d = Math.hypot(dx, dz); if (d > .4) { const nx = z.x + dx / d * z.sp * dt, nz = z.z + dz / d * z.sp * dt; if (!g.w.indoor(nx, nz)) { z.x = nx; z.z = nz; } else z.wx = z.x + rnd(-6, 6); z.a += clamp(angDiff(z.a, angTo(dx, dz)), -1.8 * dt, 1.8 * dt); z.st = ZT.walk; } else z.st = ZT.idle;
  }
  drop(z: Zed): void { const i = this.list.indexOf(z); if (i >= 0) this.list.splice(i, 1); this.by.delete(z.id); this.g.fx('ghostgone', z.x, z.z); }
  /** ทำบุญอุทิศส่วนกุศล ผีในรัศมีไปผุดไปเกิด */
  bless(x: number, z: number, r: number): number { let n = 0; for (const q of [...this.list]) if (isGhost(q.kind) && Math.hypot(q.x - x, q.z - z) < r) { this.drop(q); n++; } return n; }
  /** ฝูงใหญ่กลางคืน: ป้อนเป้าหมายซ้ำจนกว่าจะเช้า */
  hordes(dt: number): void {
    if (!this.horde.size) return; this.hordeT -= dt; if (this.hordeT > 0) return; this.hordeT = 7; const ps = this.g.targets(); if (!ps.length || !this.g.isNight) { if (!this.g.isNight) this.horde.clear(); return; }
    for (const id of this.horde) { const z = this.by.get(id); if (!z) { this.horde.delete(id); continue; } if (z.tgt) continue; let b = ps[0], bd = 1e9; for (const p of ps) { const d = Math.hypot(p.x - z.x, p.z - z.z); if (d < bd) { bd = d; b = p; } } z.gx = b.x + rnd(-4, 4); z.gz = b.z + rnd(-4, 4); z.mem = Math.max(z.mem, 12); }
  }
}
