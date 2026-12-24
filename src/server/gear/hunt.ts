/** หน้าไม้ ถังดับเพลิง และลายแทง: ฝั่งเซิร์ฟเวอร์ */
import { armBad } from '../../shared/body';
import { ACT, E, ES, FL, MAP, angDiff, angTo, planksOf, shut } from '../../shared/const';
import { OT } from '../../shared/defs';
import { ACT3 } from '../../shared/gear/acts';
import { BOLT, DIG, SHUN, SHUN_R, SOFT, SPRAY, TANK, sight } from '../../shared/gear/hunt';
import { T, hasTool, type Item, type ItemDef } from '../../shared/items';
import type { C2S, GItem, S2C } from '../../shared/net';
import { Rng } from '../../shared/rng';
import { edgeClimb, edgeReach, edgeSolid, idx, inMap } from '../../shared/world';
import { ZS, ZT, isGhost } from '../../shared/zombies';
import { letGo } from '../body';
import { strike } from '../fight';
import type { Game } from '../game';
import type { Pl, Zed } from '../types';
import type { Part } from './part';

const R = Math.random, BOLT_T = T('bolt'), TANK_T = T('exting'), MAP_T = T('tmap'), CHEST = OT('stash'), DIG_N = 'ขุดตามลายแทง';
/** จุดในลายแทง: x,z = ช่อง */
interface Spot { id: number; x: number; z: number }
/** คนผ่านขอบนี้ไปได้ไหม ประตูที่ไม่ได้ล็อกเปิดเองได้ รั้วเตี้ยปีนได้ */
const pass = (k: number, s: number): boolean => !k || !edgeSolid(k, s) || edgeClimb(k, s) || ((k === E.door || k === E.gate || k === E.shutter || k === E.pdoor) && !(s & ES.locked) && !planksOf(s));

export class Hunt implements Part {
  /** พ่นถังอยู่ถึงเมื่อไร (เลขผู้เล่น → เวลา) */ private jet = new Map<number, number>(); /** ซอมบี้ที่ผงเข้าตา มองไม่เห็นถึงเมื่อไร */ private blind = new WeakMap<Zed, number>();
  /** จุดที่กางลายแทงแล้วแต่ยังไม่มีใครขุด เป็นของทั้งห้อง คนกางออกไปแล้วเพื่อนก็ยังขุดได้ */ readonly spots: Spot[] = []; private nid = 1; /** กางลายแทงได้อีกทีเมื่อไร */ private rest = new WeakMap<Pl, number>(); /** กล่องที่ขุดขึ้นมาแล้ว หยิบของหมดเมื่อไรก็หายไป */ private boxes: number[] = []; private tidyT = 0;
  constructor(private g: Game, d?: unknown) {
    const L = (d as { s?: unknown } | null | undefined)?.s; if (Array.isArray(L)) for (const q of L) { if (!Array.isArray(q) || this.spots.length >= DIG.max) continue; const [id, x, z] = q as unknown[]; if (Number.isInteger(id) && (id as number) > 0 && Number.isInteger(x) && Number.isInteger(z) && inMap(x as number, z as number) && !this.spots.some(o => o.id === id)) this.spots.push({ id: id as number, x: x as number, z: z as number }); } this.nid = Math.max(0, ...this.spots.map(q => q.id)) + 1; const C = (d as { c?: unknown } | null | undefined)?.c; if (Array.isArray(C)) this.boxes = C.filter((q): q is number => Number.isInteger(q) && g.w.objs.get(q as number)?.t === CHEST);
  }
  save(): unknown { return this.spots.length || this.boxes.length ? { s: this.spots.map(q => [q.id, q.x, q.z]), ...(this.boxes.length ? { c: this.boxes } : {}) } : undefined; }
  /** เก็บกล่องเปล่าที่ไม่มีใครเปิดดูอยู่ เมืองจะได้ไม่มีกล่องค้างไปตลอด */
  update(): void { const { g } = this; if (!this.boxes.length || g.time < this.tidyT) return; this.tidyT = g.time + 2; this.boxes = this.boxes.filter(id => { const o = g.w.objs.get(id), k = 'o' + id; if (!o || o.t !== CHEST) return false; const c = g.conts.get(k); if (!c || c.length || g.live.some(p => p.cont === k && Math.hypot(p.x - o.x - .5, p.z - o.z - .5) < 4)) return true; g.delObj(id); g.dirty = true; return false; }); }
  hello(p: Pl): void { if (this.spots.length) this.g.to(p, this.digs()); }
  drop(p: Pl): void { this.jet.delete(p.id); }
  act(p: Pl): number { const t = this.jet.get(p.id); if (t === undefined) return 0; if (t > this.g.time) return ACT3.spray; this.jet.delete(p.id); return 0; }
  hide(_p: Pl, z: Zed): boolean { return (this.blind.get(z) ?? 0) > this.g.time; }
  fight(p: Pl, m: C2S, it?: Item): boolean { return it?.t === TANK_T && m.k === 'atk' ? this.spray(p, it, Number(m.a)) : false; }

  // ───────── ลายแทง ─────────
  /** รายการจุดทั้งหมด id กับ p = จุดที่เพิ่งเจอและคนที่กาง */
  private digs(id = 0, p = 0): S2C { return { k: 'gear', o: 'digs', l: this.spots.flatMap(q => [q.id, q.x, q.z]), ...(id ? { id, p } : {}) }; }
  use(p: Pl, i: Item, _d: ItemDef, one: () => void): boolean {
    if (i.t !== MAP_T) return false; const { g } = this, no = (m: string): boolean => { g.tell(p, m, 'warn'); return true; }; if (p.veh) return no('ลงจากรถก่อน แล้วค่อยกางลายแทง'); if (this.spots.length >= DIG.max) return no(`ยังมีจุดที่ไม่ได้ขุดอยู่ ${DIG.max} จุด ไปขุดก่อน แล้วค่อยกางแผ่นใหม่`);
    if (g.time < (this.rest.get(p) ?? 0)) return true; this.rest.set(p, g.time + 1.2); const at = this.seek(p.x, p.z); if (!at) return no('รอบ ๆ นี้ไม่มีที่ไหนตรงกับในลายแทง ลองเดินไปกางที่อื่น');
    one(); const q: Spot = { id: this.nid++, x: at[0], z: at[1] }; this.spots.push(q); g.dirty = true; g.all(this.digs(q.id, p.id)); g.say(`${p.name} กางลายแทงแล้ว จุดขุดอยู่ในแผนที่ของทุกคน`, 'good'); return true;
  }
  /** หาที่ฝังของ: ไล่ช่องที่เดินไปถึงได้จริงจากตรงนี้ แล้วสุ่มจากดินโล่งที่ไกลพอ ข้างต้นไม้หรือก้อนหินก่อน */
  private seek(px: number, pz: number): [number, number] | null {
    const w = this.g.w, { block, post, floor, kN, kW, sN, sW } = w, B = DIG.hi + 10, S = B * 2 + 1, x0 = Math.floor(px) - B, z0 = Math.floor(pz) - B, far = new Int16Array(S * S), Q = new Int32Array(S * S); let n = 1, fall: [number, number] | null = null; Q[0] = B * S + B; far[Q[0]] = 1;
    for (let h = 0; h < n; h++) {
      const c = Q[h], d = far[c]; if (d > DIG.walk) break; const lx = c % S, lz = (c / S) | 0, i = idx(x0 + lx, z0 + lz);
      for (let k = 0; k < 4; k++) {
        const ax = k === 0 ? lx - 1 : k === 1 ? lx + 1 : lx, az = k === 2 ? lz - 1 : k === 3 ? lz + 1 : lz; if (ax < 0 || az < 0 || ax >= S || az >= S) continue; const j = az * S + ax, x = x0 + ax, z = z0 + az; if (far[j] || !inMap(x, z)) continue; const m = idx(x, z);
        if (block[m] || floor[m] === FL.water || !(k === 0 ? pass(kW[i], sW[i]) : k === 1 ? pass(kW[m], sW[m]) : k === 2 ? pass(kN[i], sN[i]) : pass(kN[m], sN[m])) || shut(x, z) || (post[m] && w.pinch(x, z))) continue; far[j] = d + 1; Q[n++] = j;
      }
    }
    for (let t = 0; t < 6000; t++) { const c = Q[Math.floor(R() * n)], x = x0 + c % S, z = z0 + ((c / S) | 0), d = Math.hypot(x + .5 - px, z + .5 - pz); if (d < DIG.lo || d > DIG.hi || R() * d > DIG.lo || !this.fit(x, z)) continue; if (sight(w, x + .5, z + .5)) return [x, z]; fall ??= [x, z]; } return fall; // R() * d: ไกลกับใกล้มีโอกาสเท่ากัน ไม่ไปกองอยู่วงนอกหมด
  }
  /** ฝังตรงนี้ได้ไหม: ดินนุ่ม โล่ง ไม่ชิดบ้านหรือน้ำ ไม่ใช่เขตหวงห้าม และไม่ใกล้จุดอื่น */
  private fit(x: number, z: number): boolean {
    const { g } = this, { w } = g; if (!inMap(x - 2, z - 2) || !inMap(x + 2, z + 2)) return false; const i = idx(x, z); if (!SOFT.has(w.floor[i]) || w.at[i]?.length || w.kN[i] || w.kW[i] || w.kN[i + MAP] || w.kW[i + 1]) return false;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const j = i + b * MAP + a; if (w.bld[j] || w.roof[j] || w.floor[j] === FL.water || (Math.abs(a) < 2 && Math.abs(b) < 2 && (w.block[j] || !SOFT.has(w.floor[j])))) return false; }
    const f = g.base.at(); if (f && Math.hypot(f[0] - x, f[1] - z) < SHUN_R) return false; if (this.spots.some(q => Math.hypot(q.x - x, q.z - z) < DIG.gap)) return false; return !w.places.some(q => { const a = SHUN[q.k]; return a && Math.abs(x - q.x) < a[0] && Math.abs(z - q.z) < a[1]; });
  }
  hear(p: Pl, m: C2S): boolean { if (m.k !== 'gear' || m.o !== 'digx') return false; this.dig(p, Number(m.id)); return true; }
  private dig(p: Pl, id: number): void {
    const { g } = this, no = (m: string): void => g.tell(p, m, 'warn'), q = this.spots.find(o => o.id === id); if (!q) { no('ตรงนี้มีคนขุดไปแล้ว'); return; } if (p.veh || p.up || p.job?.n === DIG_N) return; const x = q.x + .5, z = q.z + .5; if (Math.hypot(x - p.x, z - p.z) > DIG.r + .4 || !g.w.reach(p.x, p.z, x, z)) { no('ยืนไกลไป เข้าไปใกล้ ๆ ก่อน'); return; }
    if (!hasTool(p.inv, 'dig')) { no('ต้องมีจอบหรือพลั่วถึงจะขุดได้'); return; } if (Math.hypot(x - p.x, z - p.z) > .3) p.a = angTo(x - p.x, z - p.z); const end = (): void => this.found(p, q, x, z);
    g.job(p, DIG_N, DIG.t, ACT.dig, end); for (let t = .45; t < DIG.t; t += 1) g.after(t, () => { if (p.job?.done === end) { g.fx('dig', x, z); g.zeds.noise(x, z, 6); } });
  }
  /** ขุดเสร็จ: ลบจุดก่อนเสมอ สองคนขุดพร้อมกันก็ได้กล่องเดียว */
  private found(p: Pl, q: Spot, x: number, z: number): void {
    const { g } = this, k = this.spots.indexOf(q); if (k < 0) { g.tell(p, 'เพื่อนขุดเจอไปก่อนแล้ว', 'warn'); return; } if (!hasTool(p.inv, 'dig')) { g.tell(p, 'ไม่มีจอบหรือพลั่วแล้ว ขุดต่อไม่ได้', 'warn'); return; } this.spots.splice(k, 1); g.all(this.digs()); for (const o of g.live) if (o !== p && o.job?.n === DIG_N && Math.hypot(o.x - x, o.z - z) < DIG.r + 1) { g.stop(o); g.tell(o, `${p.name} ขุดเจอก่อนแล้ว`, 'good'); }
    const roll = (): Item[] => g.roll('buried', new Rng(Math.floor(R() * 4294967296))); let L = roll(); for (let n = 0; n < 9 && new Set(L.map(i => i.t)).size < 3; n++) L = roll(); const at = this.lay(q.x, q.z); // ขุดตั้งนานต้องได้ของอย่างน้อยสามอย่าง
    if (at) { const o = g.addObj(CHEST, at[0], at[1], Math.floor(R() * 4)); g.conts.set('o' + o.id, L); this.boxes.push(o.id); } else for (const i of L) g.dropItem(i, x, z); g.dirty = true;
    p.s.st = Math.max(0, p.s.st - 18); p.meKey = ''; g.xp(p, 'fit', 8); g.fx('dig', x, z); g.fx('open', x, z, { r: 16 }); g.say(`${p.name} ขุดเจอกล่องที่ฝังไว้แล้ว`, 'good'); if (g.opt.zed > 0 && R() < DIG.bad) this.rise(p, x, z);
  }
  /** ช่องว่างใกล้หลุมที่วางกล่องได้ ปกติคือตรงหลุมพอดี */
  private lay(x: number, z: number): [number, number] | null { const { w } = this.g; for (let r = 0; r < 3; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const X = x + a, Z = z + b, i = idx(X, Z); if (Math.max(Math.abs(a), Math.abs(b)) === r && inMap(X, Z) && !w.block[i] && !w.at[i]?.length && w.floor[i] !== FL.water && w.reach(x + .5, z + .5, X + .5, Z + .5)) return [X, Z]; } return null; }
  /** มีคนถูกฝังไว้ตรงนี้ด้วย และยังไม่ตายสนิท ลุกขึ้นอีกฝั่งของหลุม คนขุดยังตั้งตัวทัน */
  private rise(p: Pl, x: number, z: number): void {
    const { g } = this, n = R() < .5 ? 1 : 2; let c = 0; const back = angTo(x - p.x, z - p.z); for (let t = 0; t < 9 && c < n; t++) { const a = back + (t % 2 ? 1 : -1) * (.35 + t * .3 + R() * .2); const X = x + Math.sin(a) * 1.15, Z = z + Math.cos(a) * 1.15; if (!g.zeds.open(Math.floor(X), Math.floor(Z)) || !g.w.reach(x, z, X, Z)) continue; const k = g.zeds.pickKind('field'), big = k === ZS.brute || k === ZS.screamer || k === ZS.crawler || isGhost(k); g.zeds.add(big ? 0 : k, X, Z, { st: ZT.getup, t: 0, a: angTo(p.x - X, p.z - Z), tgt: p.id, gx: p.x, gz: p.z, mem: 9, cd: 1.6 }); g.fx('dig', X, Z); c++; } if (!c) return; g.fx('groan', x, z); g.say('มีอะไรบางอย่างลุกขึ้นมาจากหลุมด้วย!', 'bad');
  }

  // ───────── หน้าไม้ ─────────
  /** ลูกที่ยิงออกไป: ไม่หักก็นอนรออยู่ตรงที่มันหยุด รอให้ลูกบินถึงก่อนค่อยวาง */
  shot(p: Pl, it: Item, lines: number[]): void {
    if ((it.c ?? 0) > 0) return; // ยิงแล้วไม่เปลืองลูก (ความสามารถพิเศษ) ลูกยังอยู่บนหน้าไม้ ห้ามงอกเพิ่ม
    const { g } = this; let x = lines[0], z = lines[1]; if (!Number.isFinite(x + z)) return; let L = Math.hypot(x - p.x, z - p.z) || .01;
    if (g.opt.pvp) for (const q of g.live) { const f = q === p || q.veh || q.up ? -1 : ((q.x - p.x) * (x - p.x) + (q.z - p.z) * (z - p.z)) / L; if (f > .3 && f < L && Math.abs((q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x)) / L < .34) { x = p.x + (x - p.x) / L * f; z = p.z + (z - p.z) / L * f; L = f; } }
    const at = this.lie(p.x, p.z, x, z), ok = R() < BOLT.keep; g.after(Math.max(.05, L / BOLT.v), () => { if (!at) g.fx('splash', x, z, { r: 24 }); else if (ok) this.bolt(at[0], at[1]); else g.fx('boltx', at[0], at[1], { r: 20 }); });
  }
  /** จุดที่ลูกนอนอยู่จริง: ถอยออกจากกำแพงกับของทึบมาทางคนยิง ตกน้ำลึก = null */
  private lie(x0: number, z0: number, x: number, z: number): [number, number] | null {
    const w = this.g.w, L = Math.hypot(x0 - x, z0 - z) || .01; for (let q = Math.min(.3, L / 2); q < L; q += .35) { const a = x + (x0 - x) / L * q, b = z + (z0 - z) / L * q, tx = Math.floor(a), tz = Math.floor(b), i = idx(tx, tz); if (!inMap(tx, tz) || w.block[i]) continue; return w.floor[i] === FL.water ? null : [a, b]; } return [x0, z0];
  }
  /** วางลูกหนึ่งดอก รวมกับกองใกล้ ๆ ก่อน กองเต็มเมืองแล้วไปรวมกับกองที่ไกลออกไป พื้นจะได้ไม่รกและไม่ไปไล่ของชิ้นอื่นหาย */
  private bolt(x: number, z: number): void {
    const { g } = this; let to: GItem | undefined, d0 = BOLT.near, far: GItem | undefined, d1 = 45, n = 0;
    for (const i of g.items.values()) { if (i.t !== BOLT_T) continue; n++; if (i.n >= BOLT.st) continue; const d = Math.hypot(i.x - x, i.z - z); if (d < d0 && g.w.reach(x, z, i.x, i.z)) { d0 = d; to = i; } if (d < d1) { d1 = d; far = i; } }
    if (!to && (n >= BOLT.max || g.items.size > 240)) { if (!far) { g.fx('boltx', x, z, { r: 20 }); return; } to = far; } if (to) { to.n++; g.all({ k: 'gi+', i: to }); } else g.dropItem(g.item('bolt'), x, z);
  }

  // ───────── ถังดับเพลิง ─────────
  /** พ่นหนึ่งจังหวะ เครื่องผู้เล่นส่งมาเรื่อย ๆ ตลอดที่กดค้าง */
  private spray(p: Pl, it: Item, a: number): boolean {
    const { g } = this; if (g.time < p.cool || (p.veh && p.seat === 0)) return true; if (p.veh || p.up) { p.cool = g.time + .8; g.tell(p, p.up ? 'อยู่บนหอคอย พ่นไม่ถึงพื้น' : 'ลงจากรถก่อน แล้วค่อยพ่น', 'warn'); return true; }
    g.stop(p); letGo(g, p, 'fight'); if (Number.isFinite(a)) p.a = a; if ((it.c ?? 0) <= 0) { this.club(p, it); return true; }
    it.c = Math.max(0, it.c! - SPRAY.c); p.dInv = true; p.cool = g.time + SPRAY.t * .86; this.jet.set(p.id, g.time + SPRAY.t + .25); g.noise(p.x, p.z, SPRAY.noise);
    for (const h of [...g.combat.holds.values()]) { const L = [...h.z]; if (h.p !== p && !this.hits(p, h.p.x, h.p.z, .4) && !L.some(z => this.hits(p, z.x, z.z, .35))) continue; if (h.p === p) g.combat.free(h); else g.combat.hit(L[0], p); for (const z of L) this.daze(p, z); }
    for (const z of g.zeds.list) if (Math.abs(z.x - p.x) < 6 && Math.abs(z.z - p.z) < 6 && this.hits(p, z.x, z.z, z.kind === ZS.brute ? .5 : .3)) this.daze(p, z);
    for (const [id, f] of g.fires) { if (!this.hits(p, f.x, f.z, f.r * .8)) continue; f.r = +(f.r - SPRAY.out).toFixed(2); if (f.r > .45) { g.all({ k: 'fire+', f }); continue; } g.fires.delete(id); g.all({ k: 'fire-', id }); g.fx('fizz', f.x, f.z, { r: 32 }); if (![...g.fires.values()].some(q => Math.hypot(q.x - p.x, q.z - p.z) < 12)) g.tell(p, 'ดับไฟได้แล้ว', 'good'); }
    g.w.near(p.x, p.z, 3.4, o => { const st = g.s.os.get(o.id); if (!st || !((st.fire ?? 0) > 0)) return; const [x, z] = g.w.objCenter(o); if (Math.hypot(x - p.x, z - p.z) > 3.4 || Math.abs(angDiff(p.a, angTo(x - p.x, z - p.z))) > .3 || g.w.ray(p.x, p.z, x, z, edgeReach) >= 0) return; g.setOs(o.id, { ...st, fire: 0 }); g.fx('fizz', x, z, { r: 28 }); });
    g.gang.shoved(p, 1); if (!it.c) g.tell(p, 'ผงในถังหมดแล้ว ถังเปล่ายังใช้ทุบได้', 'warn'); return true;
  }
  /** จุดนี้โดนผงที่พ่นอยู่ไหม r = ตัวมันกว้างเท่าไร กำแพงกับประตูปิดกันไว้ได้ */
  private hits(p: Pl, x: number, z: number, r: number): boolean { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < SPRAY.r + r && (d < .4 || Math.abs(angDiff(p.a, angTo(dx, dz))) < SPRAY.half + Math.atan2(r, d)) && this.g.w.ray(p.x, p.z, x, z, edgeReach) < 0; }
  /** ผงเข้าหน้าซอมบี้: ไฟที่ติดตัวดับ ผงะถอย และมองไม่เห็นพักหนึ่ง (ยังได้ยินอยู่) */
  private daze(p: Pl, z: Zed): void {
    z.fire = 0; if (isGhost(z.kind)) return; const { g } = this, big = z.kind === ZS.brute, t = SPRAY.blind * (big ? .5 : 1), dx = z.x - p.x, dz = z.z - p.z, l = Math.hypot(dx, dz) || 1; this.blind.set(z, g.time + t); z.tgt = 0; z.mem = Math.min(z.mem, .3); z.cd = Math.max(z.cd, t); if (z.st === ZT.down || z.st === ZT.climb || z.st === ZT.hold || (big && R() < .6)) return;
    g.zeds.set(z, ZT.stagger); z.vx = dx / l * (big ? .8 : 2.2); z.vz = dz / l * (big ? .8 : 2.2);
  }
  /** ถังเปล่าหนัก ๆ เหวี่ยงทุบ */
  private club(p: Pl, it: Item): void { const { g } = this, tired = p.s.st < TANK.stam, t = TANK.time * (tired ? 1.35 : 1) * (1 + armBad(p.s) * .7); p.cool = g.time + t * .93; p.s.st = Math.max(0, p.s.st - TANK.stam); g.animate(p, ACT.swing2, t); g.fx('swing', p.x, p.z, { p: p.id, b: 1, r: 24 }); g.after(t * .42, () => strike(g, p, TANK, it, tired)); }
}
