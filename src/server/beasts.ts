/** สัตว์: หมา แมว ไก่ เป็ด ควาย */
import { CORE, CX, E, FL, MAP, OPEN, TAU, angDiff, angTo, clamp } from '../shared/const';
import { T } from '../shared/items';
import { edgeSolid, idx, inMap } from '../shared/world';
import { BA, BEAST, BEAST_N, ZS, isGhost } from '../shared/zombies';
import { animals, stray } from './spread';
import type { Game } from './game';
import type { Beast, Pl, Zed } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
const DOG = 0, CAT = 1, HEN = 2, ROOSTER = 3, DUCK = 4, BUFFALO = 5;
/** เลือด, เดิน, วิ่ง, รัศมีเที่ยวเล่น, จำนวนสีขน (ตรงกับไฟล์โมเดล) */
const D = [[70, 1.15, 5.2, 14, 4], [30, .9, 5.6, 9, 4], [16, .55, 2.9, 6, 2], [18, .6, 3, 7, 2], [18, .5, 2.4, 6, 2], [420, .7, 6.8, 5, 2]];
const DOGN = ['ไอ้ด่าง', 'ไอ้ดำ', 'ทองแดง', 'น้ำตาล', 'บุญมี', 'ถุงเงิน'];

export class Beasts {
  list: Beast[] = []; by = new Map<number, Beast>(); private n = 0;
  constructor(private g: Game) {}
  add(k: number, x: number, z: number): Beast | null {
    if (this.list.length >= 200) return null; let id = 1; while (this.by.has(id)) id++; const b: Beast = { id, k, v: Math.floor(R() * D[k][4]), x, z, a: rnd(0, TAU), hx: x, hz: z, st: BA.idle, t: rnd(0, 3), d: rnd(2, 6), own: 0, hp: D[k][0], wx: x, wz: z, sp: 0, cd: 0, egg: rnd(2, 14), hun: 0, stay: false, dead: 0, ch: 0, stuck: 0 }; this.list.push(b); this.by.set(id, b); return b;
  }
  private free(x: number, z: number, water = false): boolean { const tx = Math.floor(x), tz = Math.floor(z); if (!inMap(tx, tz)) return false; const i = idx(tx, tz), f = this.g.w.floor[i]; return !this.g.w.block[i] && (water || f !== FL.water); }
  /** กระจายสัตว์ตามบ้าน ทุ่งนา และถนน */
  populate(): void {
    animals(this.g); for (let k = 0; k < OPEN; k++) stray(this.g, k);
    const w = this.g.w, homes = w.buildings.slice(0, w.core.b).filter(b => b.kind.startsWith('house') || b.kind === 'shack').sort(() => R() - .5), yard = (b: (typeof homes)[number]): [number, number] | null => { for (let t = 0; t < 30; t++) { const x = rnd(b.x - 4, b.x + b.w + 4), z = rnd(b.z - 4, b.z + b.d + 4); if (inMap(Math.floor(x), Math.floor(z)) && this.free(x, z) && !w.indoor(x, z) && w.floor[idx(Math.floor(x), Math.floor(z))] !== FL.asphalt) return [x, z]; } return null; };
    homes.slice(0, 7).forEach((b, i) => { const q = yard(b); if (!q) return; if (i < 4) this.add(ROOSTER, q[0], q[1]); for (let n = 0; n < 2 + (i & 1); n++) { const c = yard(b); if (c) this.add(HEN, c[0], c[1]); } }); homes.slice(7, 15).forEach(b => { const q = yard(b); if (q) this.add(CAT, q[0], q[1]); });
    const s = w.spawn; for (let t = 0, n = 0; t < 400 && n < 9; t++) { const near = n < 2, x = near ? s.x + rnd(-22, 22) : CX + rnd(40, 215), z = near ? s.z + rnd(-22, 22) : CX + rnd(24, 232); if (!inMap(Math.floor(x), Math.floor(z))) continue; const f = w.floor[idx(Math.floor(x), Math.floor(z))]; if ((f === FL.asphalt || f === FL.sidewalk || f === FL.concrete || f === FL.dirt) && this.free(x, z) && !w.indoor(x, z)) { this.add(DOG, x, z); n++; } }
    const pad: [number, number][] = []; for (let z = CX + 6; z < CX + CORE - 6; z += 2) for (let x = CX + 6; x < CX + CORE - 6; x += 2) if (w.floor[idx(x, z)] === FL.paddy && w.floor[idx(x + 2, z)] === FL.paddy && w.floor[idx(x, z + 2)] === FL.paddy) pad.push([x + .5, z + .5]); if (!pad.length) return; const far = (l: [number, number][], q: [number, number], d: number): boolean => l.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) > d), herd: [number, number][] = [];
    for (let t = 0; t < 200 && herd.length < 4; t++) { const q = pad[Math.floor(R() * pad.length)]; if (!far(herd, q, 24)) continue; herd.push(q); this.add(BUFFALO, q[0], q[1]); if (R() < .6) this.add(BUFFALO, q[0] + 1.6, q[1] + 1.2); } const flock: [number, number][] = []; for (let t = 0; t < 200 && flock.length < 3; t++) { const q = pad[Math.floor(R() * pad.length)]; if (!far(flock, q, 20) || !far(herd, q, 7)) continue; flock.push(q); for (let n = 0; n < 4; n++) this.add(DUCK, q[0] + rnd(-1.5, 1.5), q[1] + rnd(-1.5, 1.5)); }
  }
  /** เหยื่อที่ซอมบี้สนใจ */
  nearest(x: number, z: number, r: number): Beast | undefined { let o: Beast | undefined, d = r * r; for (const b of this.list) { if (b.dead || b.k === BUFFALO || b.k === CAT) continue; const q = (b.x - x) ** 2 + (b.z - z) ** 2; if (q < d) { d = q; o = b; } } return o; }
  noise(x: number, z: number, r: number): void {
    for (const b of this.list) { if (b.dead) continue; const d = Math.hypot(b.x - x, b.z - z); if (d > r) continue; if (b.k === BUFFALO) { if (r >= 24 && d < r * .8 && b.ch <= 0 && b.cd <= 0) this.charge(b, x, z); } else if (b.k !== DOG && r > 24 && d < r * .5) this.flee(b, x, z); else if (b.k === DOG && !b.own && r > 40 && d < 22) this.flee(b, x, z); }
  }
  watch(_x: number, _z: number): void { /* เสียงทุบประตู: หมาที่เฝ้าบ้านเห่าอยู่แล้วเมื่อเห็นซอมบี้ */ }
  /** ควายตื่น: พุ่งไปทางที่ซอมบี้หนาแน่น ถ้าไม่มีก็หนีจากเสียง */
  private charge(b: Beast, x: number, z: number): void {
    let bx = 0, bz = 0, n = 0; for (const q of this.g.zeds.list) { const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < 24 && !isGhost(q.kind)) { bx += q.x - b.x; bz += q.z - b.z; n++; } } const a = n ? angTo(bx, bz) + rnd(-.2, .2) : angTo(b.x - x, b.z - z) + rnd(-.5, .5); b.a = a; b.ch = rnd(4.5, 7); b.wx = b.x + Math.sin(a) * 40; b.wz = b.z + Math.cos(a) * 40; b.st = BA.run; this.g.fx('moo', b.x, b.z, { r: 70 }); this.g.fx('stampede', b.x, b.z, { r: 40 });
  }
  private flee(b: Beast, x: number, z: number): void { const a = angTo(b.x - x, b.z - z) + rnd(-.7, .7), d = rnd(4, 8); b.wx = clamp(b.x + Math.sin(a) * d, 3, MAP - 3); b.wz = clamp(b.z + Math.cos(a) * d, 3, MAP - 3); b.sp = D[b.k][2]; b.d = 2.2; b.t = 0; if (b.st !== BA.run && R() < .6) this.g.fx(['yelp', 'hisscat', 'cluck', 'cluck', 'quack', 'moo'][b.k], b.x, b.z, { r: 26 }); }
  hurt(b: Beast, dmg: number, by: Pl | null): void {
    if (!b.dead && b.hp <= dmg) this.g.farm.died(b, by);
    if (b.dead) return; b.hp -= dmg; this.g.fx(['yelp', 'hisscat', 'cluck', 'cluck', 'quack', 'moo'][b.k], b.x, b.z, { r: 30 }); if (b.hp > 0) { if (by) this.flee(b, by.x, by.z); return; } b.dead = 1; b.st = BA.die; b.t = 0; const g = this.g; if (b.k === HEN || b.k === ROOSTER) g.dropItem(g.item('chicken'), b.x, b.z); if (b.k === DUCK) g.dropItem(g.item('duckm'), b.x, b.z); if (b.k === BUFFALO) g.dropItem(g.item('pork', 3), b.x, b.z); if (b.own) { const p = g.pls.get(b.own); if (p) { g.tell(p, 'หมาของคุณตายแล้ว…', 'bad'); p.s.pa = Math.min(100, p.s.pa + 40); } }
  }
  private drop(b: Beast): void { const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); this.by.delete(b.id); }
  /** จับไก่/เป็ด */
  grab(b: Beast, p: Pl): void { const g = this.g; if (b.dead || !this.by.has(b.id) || Math.hypot(b.x - p.x, b.z - p.z) > 1.7 || R() > .5 + (p.fl & 2 ? .3 : 0) + g.lv(p, 'sneak') * .04 + (b.st === BA.sleep ? .4 : 0)) { this.flee(b, p.x, p.z); g.tell(p, 'หลุดมือไปแล้ว ลองย่องเข้าไปใกล้ ๆ', 'warn'); return; } this.drop(b); g.give(p, g.item(b.k === DUCK ? 'duckm' : 'chicken')); g.fx(b.k === DUCK ? 'quack' : 'cluck', p.x, p.z); g.tell(p, `จับ${BEAST_N[b.k]}ได้แล้ว`, 'good'); g.book.add(p, 'hen'); g.xp(p, 'sneak', 5); }
  feed(b: Beast, p: Pl, item: string): void {
    const g = this.g; b.st = BA.eat; b.t = 0; b.d = 3; b.hun = 0; b.hp = Math.min(D[0][0], b.hp + 30); g.fx('eatdog', b.x, b.z, { r: 14 }); if (b.own) { g.tell(p, 'หมากินอย่างเอร็ดอร่อย', 'good'); return; } if (this.list.filter(q => q.own === p.id && !q.dead).length >= 2) { g.tell(p, 'คุณมีหมาตามอยู่ 2 ตัวแล้ว', 'warn'); return; }
    if (item === 'dogfood' || R() < .7) { b.own = p.id; b.stay = false; g.book.add(p, 'dog'); g.say(`${p.name} ได้ “${DOGN[b.id % DOGN.length]}” มาเป็นเพื่อน`, 'good'); g.fx('love', b.x, b.z, { i: 0 }); } else g.tell(p, 'มันกินแล้ว แต่ยังไม่ไว้ใจ ให้อีกสักครั้ง', 'info');
  }
  update(dt: number): void {
    this.n++; const g = this.g, ps = g.live; for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i]; b.t += dt; if (b.dead) { b.dead += dt; if (b.dead > 25) this.drop(b); continue; } let nd = 1e9, near: Pl | undefined; for (const p of ps) { const d = (p.x - b.x) ** 2 + (p.z - b.z) ** 2; if (d < nd) { nd = d; near = p; } } if (nd > 3600 && !b.own && b.ch <= 0) { if ((this.n + b.id) % 20) continue; this.step(b, dt * 20, near, Math.sqrt(nd), true); } else this.step(b, dt, near, Math.sqrt(nd), false);
    }
  }
  private step(b: Beast, dt: number, near: Pl | undefined, nd: number, far: boolean): void {
    const g = this.g, w = g.w, [, walk, run, roam] = D[b.k]; b.cd -= dt; const think = far || (this.n + b.id) % 4 === 0;
    if (g.farm.step(b, dt, think)) return;
    if (b.k === BUFFALO && b.ch > 0) { b.ch -= dt; if (b.ch <= 0) { b.cd = 12; b.wx = b.x; b.wz = b.z; b.hx = b.x; b.hz = b.z; b.st = BA.idle; } this.go(b, run, dt); this.trample(b); return; }
    let z: Zed | undefined, zd = 11; if (think) { for (const q of g.zeds.list) { const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < zd && q.st !== 5) { zd = d; z = q; } } if (z && !w.los(b.x, b.z, z.x, z.z)) z = undefined; }
    if (b.k === DOG) { if (this.dog(b, dt, think, near, nd, z, zd)) return; }
    else if (think && b.k !== BUFFALO) { const scare = near && nd < (near.fl & 2 ? .7 : near.run ? 4 : b.k === CAT ? 2.4 : 1.7) && (near.mv > 0 || near.run || nd < 1); if (z && zd < 3.4) this.flee(b, z.x, z.z); else if (scare && near && b.sp <= walk) this.flee(b, near.x, near.z); }
    // ไข่ และเสียงขันยามเช้า
    if (b.k === HEN || b.k === DUCK) { b.egg -= g.rate * dt * g.opt.grow; if (b.egg <= 0) { b.egg = rnd(9, 15); let n = 0; for (const i of g.items.values()) if (i.t === EGG && Math.hypot(i.x - b.x, i.z - b.z) < 8) n++; if (n < 3) { g.dropItem(g.item('egg'), b.x, b.z); if (nd < 20) g.fx('cluck', b.x, b.z); } } } if (b.k === ROOSTER && think && g.hod > 5.2 && g.hod < 7 && b.cd <= 0) { b.cd = 16; b.st = BA.call; b.t = 0; b.d = 2.4; g.fx('crow', b.x, b.z, { r: 60 }); }
    const night = g.isNight, rest = night && b.k !== DOG && b.sp <= walk; if (rest && b.st !== BA.sleep && !z && nd > 2.5 && Math.hypot(b.x - b.hx, b.z - b.hz) < 3 && b.t > 4) { b.st = BA.sleep; b.t = 0; } if (b.st === BA.sleep) { if (!night || b.sp > walk) { b.st = BA.idle; b.t = 0; } else return; }
    if (b.t > b.d) { b.t = 0; b.d = rnd(2, 6); b.sp = walk; const q = R(); if (q < .45) { const a = rnd(0, TAU), d = rnd(1, 3.5), c = Math.hypot(b.x - b.hx, b.z - b.hz) > roam ? angTo(b.hx - b.x, b.hz - b.z) : a; b.wx = b.x + Math.sin(c) * d; b.wz = b.z + Math.cos(c) * d; } else { b.wx = b.x; b.wz = b.z; b.st = q < .8 ? BA.eat : b.k === CAT ? BA.sit : BA.idle; if (b.k !== CAT && nd < 24 && R() < .16) g.fx(['', '', 'cluck', 'cluck', 'quack', 'moo'][b.k], b.x, b.z, { r: 26 }); else if (b.k === CAT && nd < 12 && R() < .2) g.fx('meow', b.x, b.z, { r: 20 }); } } this.go(b, b.sp || walk, dt);
  }
  /** หมา: คืน true ถ้าจัดการท่าทางเองแล้ว */
  private dog(b: Beast, dt: number, think: boolean, near: Pl | undefined, nd: number, z: Zed | undefined, zd: number): boolean {
    const g = this.g, w = g.w, own = b.own ? g.pls.get(b.own) : undefined, [, walk, run] = D[0]; b.hun += g.rate * dt;
    if (z && b.cd <= 0) { const ghost = isGhost(z.kind); b.cd = ghost ? 7 : rnd(1.6, 3); b.st = BA.call; b.t = 0; b.d = .9; b.a = angTo(z.x - b.x, z.z - b.z); g.fx(ghost ? 'howl' : 'bark', b.x, b.z, { r: 44, i: b.v }); if (!b.own) g.zeds.noise(b.x, b.z, 9); else if (own) { own.s.pa = Math.max(0, own.s.pa - 2); if (g.hour > (own.buff.dogw ?? 0)) { own.buff.dogw = g.hour + .3; g.tell(own, 'หมาเห่าเตือน มีบางอย่างเข้ามาใกล้', 'warn'); } } }
    if (own && !own.dead && own.conn) {
      const d = Math.hypot(own.x - b.x, own.z - b.z); if (z && zd < 1.3 && b.ch <= 0 && !isGhost(z.kind)) { b.ch = 1.8; g.zeds.damage(z, 14, own, { kd: .4, push: 1.2, ax: z.x - b.x, az: z.z - b.z }); g.fx('dogbite', z.x, z.z); } b.ch -= dt; if (b.st === BA.call && b.t < .8) return true; if (b.st === BA.eat && b.t < 3) return true;
      if (b.stay) { b.wx = b.hx; b.wz = b.hz; if (Math.hypot(b.x - b.hx, b.z - b.hz) < .6) { b.st = BA.sit; return true; } this.go(b, walk * 1.5, dt); return true; }
      if (own.veh) { const v = g.vehs.get(own.veh); if (v && d < 8 && Math.abs(v.v) < 2) { b.x = v.x; b.z = v.z; } if (d > 3) { b.x = own.x; b.z = own.z; } b.st = BA.sit; return true; }
      if (d > 26 || (d > 9 && b.stuck > 3)) { for (let t = 0; t < 12; t++) { const a = rnd(0, TAU), x = own.x + Math.sin(a) * 1.5, q = own.z + Math.cos(a) * 1.5; if (this.free(x, q) && w.clear(own.x, own.z, x, q)) { b.x = x; b.z = q; b.stuck = 0; break; } } return true; }
      const prey = z && zd < 6 && own.s.hp > 0 && !isGhost(z.kind) && z.tgt === own.id && d < 7; if (think) { if (prey && z) { b.wx = z.x; b.wz = z.z; } else if (d > 2.4) { if (w.clear(b.x, b.z, own.x, own.z)) { b.wx = own.x; b.wz = own.z; } else { const f = g.zeds.flows.to(own.x, own.z, g.time), x = Math.floor(b.x), q = Math.floor(b.z); let c = f.at(x, q), tx = own.x, tz = own.z; for (const [ax, az] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const n = f.peek(x + ax, q + az); if (n < c && w.ray(x + .5, q + .5, x + ax + .5, q + az + .5, edgeSolid) < 0) { c = n; tx = x + ax + .5; tz = q + az + .5; } } b.wx = tx; b.wz = tz; } } else { b.wx = b.x; b.wz = b.z; } }
      const m = Math.hypot(b.wx - b.x, b.wz - b.z); if (m < .3) { b.stuck = 0; if (b.st !== BA.sit && b.t > 3) { b.st = BA.sit; b.t = 0; } else if (b.st !== BA.sit) b.st = BA.idle; return true; } const x = b.x, q = b.z; this.go(b, prey || d > 6 || own.run ? run : Math.max(walk, 2.4), dt); if (Math.hypot(b.x - x, b.z - q) < .01) b.stuck += dt; else b.stuck = Math.max(0, b.stuck - dt * .5); return true;
    }
    if (z && zd < 4.5) { this.flee(b, z.x, z.z); return false; } if (b.st === BA.call && b.t < .8) return true; if (near && nd < 5 && !near.run && b.sp <= walk && think && R() < .05) { b.st = BA.sit; b.t = 0; b.d = 3; b.wx = b.x; b.wz = b.z; b.a = angTo(near.x - b.x, near.z - b.z); } return false;
  }
  private trample(b: Beast): void {
    const g = this.g; if (this.n % 2) return; for (const q of [...g.zeds.list]) if (!isGhost(q.kind) && Math.hypot(q.x - b.x - Math.sin(b.a) * .6, q.z - b.z - Math.cos(b.a) * .6) < 1.15 && q.cd < 50) { g.zeds.damage(q, 46, null, { kd: 1, push: 6, ax: q.x - b.x, az: q.z - b.z }); g.fx('carhit', q.x, q.z, { b: 6 }); }
    for (const p of g.live) if (!p.veh && Math.hypot(p.x - b.x - Math.sin(b.a) * .6, p.z - b.z - Math.cos(b.a) * .6) < .95 && g.time > p.prot) { g.hurt(p, 16, 'veh', 'ควายชน', b.x, b.z); p.prot = g.time + 1.2; }
  }
  /** เดินไปยังจุดหมาย */
  private go(b: Beast, sp: number, dt: number): void {
    const w = this.g.w, dx = b.wx - b.x, dz = b.wz - b.z, d = Math.hypot(dx, dz), pose = b.st === BA.sit || b.st === BA.eat || b.st === BA.call || b.st === BA.sleep; if (d < .15) { if (!pose) b.st = BA.idle; if (b.sp > D[b.k][1]) { b.sp = D[b.k][1]; b.hx = (b.hx * 3 + b.x) / 4; b.hz = (b.hz * 3 + b.z) / 4; } this.float(b); return; }
    const s = Math.min(d, sp * dt), nx = b.x + dx / d * s, nz = b.z + dz / d * s, ox = b.x, oz = b.z; b.a += clamp(angDiff(b.a, angTo(dx, dz)), -9 * dt, 9 * dt);
    if (b.k === DUCK) { if (this.free(nx, nz, true) && w.ray(b.x, b.z, nx, nz, edgeSolid) < 0) { b.x = nx; b.z = nz; } } else [b.x, b.z] = w.move(b.x, b.z, nx - b.x, nz - b.z, b.k === BUFFALO ? .5 : .22); if (Math.hypot(b.x - ox, b.z - oz) < s * .2) { if (b.ch > 0 && b.k === BUFFALO) { b.a += rnd(-1.4, 1.4); b.wx = b.x + Math.sin(b.a) * 30; b.wz = b.z + Math.cos(b.a) * 30; } else { b.wx = b.x; b.wz = b.z; } } b.st = sp > D[b.k][1] * 1.7 ? BA.run : BA.walk; this.float(b);
  }
  private float(b: Beast): void { if (b.k !== DUCK) return; const f = this.g.w.floor[idx(Math.floor(b.x), Math.floor(b.z))]; if ((f === FL.water || f === FL.paddy) && b.st !== BA.sleep && b.st !== BA.eat) b.st = BA.swim; }
}
const EGG = T('egg'); export { BEAST, E };
