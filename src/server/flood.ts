/** ฤดูฝนและน้ำหลาก: ปฏิทินน้ำ ประกาศเตือน และผลต่อคน ซอมบี้ รถ
 *  งานทั้งหมดทำทุกครึ่งวินาทีหรือทุกชั่วโมงเกม และดูเฉพาะรอบตัวคนกับของที่เปิดแล้ว ใน tick หลักมีแค่ความลึกตรงเท้าของแต่ละคน */
import { PF, VF } from '../shared/net';
import { BASE_R } from '../shared/const';
import { BAG_MAX, FALL, LOW, PEAK, PH, POST, PRE, RISE, SOAK, STALL, clash, depthAt, dyke, levelAt, phaseAt, pickStart, soakIf, soaks, wade, type Tide } from '../shared/flood';
import { OBJS, VEHS } from '../shared/defs';
import { def } from '../shared/items';
import { ashore, launch } from './boats';
import { seaBoats } from './coastboats';
import type { Game } from './game';
import type { Pl, Veh } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
/** ส่วนที่บันทึก: อยากให้น้ำล้นตลิ่งไม่เร็วกว่า want, เวลาที่ล้นจริง t0 (0 = ยังไม่กำหนด), ระดับสูงสุด, ท่วมมาแล้วกี่ครั้ง, ประกาศไปถึงขั้นไหน, วางเรือไว้แล้วกี่ลำ */
export interface FloodSave { want: number; t0: number; pk: number; n: number; said: number; boats?: number; /** เรือทะเลที่วางไว้แล้ว */ sea?: number }

export class Flood {
  s: FloodSave; tide: Tide = { l: LOW, d: 0, x: 0, z: 0, p: PH.dry, at: 0, m: 0 }; /** มีพื้นดินบางส่วนจมน้ำอยู่ */ wet = false; private t = 0; private sent = ''; private hr = 0; private slowT = 0;
  /** ของที่เสียไปแล้วแต่ยังไม่ได้บอกใคร และชั่วโมงที่จะบอกครั้งถัดไป */ private lost = new Map<string, number>(); private tellAt = 0; private floatT = new Map<number, number>();
  /** d: ค่าจากเซฟ, null = เซฟเก่าที่ยังไม่มีน้ำหลาก ให้เวลาเตรียมตัวก่อนน้ำมาครั้งแรก, ไม่ส่ง = เมืองใหม่ */
  constructor(private g: Game, d?: Partial<FloodSave> | null) {
    const h = g.s.hour; this.s = { want: d === undefined ? 101 + R() * 4 : h + 50 + PRE + R() * 20, t0: 0, pk: 88, n: 0, said: 0, ...d }; g.s.tide = this.tide; this.step();
    if (!this.s.boats) this.s.boats = launch(g); if (d !== undefined) ashore(g);
    if (!this.s.sea) this.s.sea = seaBoats(g);
  }
  save(): FloodSave { return this.s; }

  /** ทุก tick: ความลึกตรงเท้ามีผลกับความเร็วและเสียงก้าว */
  feet(p: Pl, dt: number): void {
    const d = this.wet && !p.veh && !p.up ? depthAt(this.g.s, p.x, p.z) : 0; p.s.wd = d > 8 ? wade(d) : 1; if (d > 10 && p.ghostT <= dt && p.mv > .3 * dt) this.g.zeds.noise(p.x, p.z, (p.fl & PF.sneak) > 0 ? 3 : 6.5);
  }
  /** ซอมบี้และคนในเรื่องลุยน้ำช้าลงเท่ากัน */
  slow(x: number, z: number): number { return this.wet ? wade(depthAt(this.g.s, x, z)) : 1; }
  /** รถคันนี้จอดแช่น้ำจนสตาร์ทไม่ได้ */
  sunk(v: Veh): boolean { return this.wet && !VEHS[v.k].boat && depthAt(this.g.s, v.x, v.z) > STALL; }
  /** กดสตาร์ท: รถที่แช่น้ำลึกสตาร์ทไม่ติด คืน true ถ้าจัดการให้แล้ว */
  start(p: Pl): boolean { const { g } = this, v = g.vehs.get(p.veh); if (!v || !this.sunk(v)) return false; g.fx('crank', v.x, v.z, { b: 0, r: 16 }); g.tell(p, 'น้ำท่วมเครื่องอยู่ สตาร์ทไม่ติด ต้องรอน้ำลด', 'bad'); return true; }
  update(dt: number): void { this.t += dt; if (this.t < .499 || !this.g.live.length) return; this.t = 0; this.calendar(); this.step(); const h = Math.floor(this.g.s.hour), n = h - this.hr; this.hr = h; if (!this.wet) return; this.soak(); if (n > 0) this.rot(); if ((this.slowT += .5) >= 10) { this.slowT = 0; this.drift(); } }

  // ───────── ปฏิทิน ─────────
  private calendar(): void {
    const { g, s } = this, P = g.plan, h = g.s.hour;
    if (!s.t0 && !g.opt.flood) { s.want = Math.max(s.want, h + PRE + 30); return; }
    if (!s.t0) { if (h > s.want - PRE - 2 && !P.sw) { const w = Math.max(s.want, h + 20), t = pickStart(w, P.siege, R()); if (t) { s.t0 = +t.toFixed(2); s.said = 0; g.dirty = true; } } return; }
    // คืนบุกใหญ่ที่ถูกเลื่อนมาชนช่วงน้ำสูง: ฝูงข้ามน้ำมาไม่ได้ เลื่อนออกไปทีละวัน
    if (!P.sw && !P.warn && h > P.siege - 15 && clash(P.siege, s.t0, s.pk)) { P.siege += 24; g.dirty = true; }
    this.wetSeason(h); this.news(h); if (h > s.t0 + RISE + PEAK + FALL + POST) { s.want = s.t0 + rnd(264, 288); s.t0 = 0; s.said = 0; s.n++; s.pk = Math.round(rnd(78, 95)); g.dirty = true; }
  }
  /** ห้องปิดน้ำหลาก: ที่ยังไม่ล้นตลิ่งก็ยกเลิก ที่ท่วมอยู่เริ่มลดตั้งแต่ตอนนี้ */
  ebb(): void {
    const { g, s } = this, h = g.s.hour, t = h - s.t0; if (!s.t0) return; if (t < 0) { s.t0 = 0; s.said = 0; s.want = h + 240; }
    else if (t < RISE + PEAK) { s.pk = Math.round(levelAt(h, s.t0, s.pk)); s.t0 = +(h - RISE - PEAK - .01).toFixed(2); s.said = 4; } this.step(); g.dirty = true;
  }
  /** เปิดน้ำหลากอีกครั้ง มาเร็วสุดในสามวัน */
  again(): void { if (!this.s.t0) this.s.want = this.g.s.hour + PRE + rnd(36, 90); this.g.dirty = true; }
  /** ฝนถี่และหนักขึ้นตั้งแต่น้ำเริ่มขึ้นจนน้ำเริ่มลด */
  private wetSeason(h: number): void {
    const { g, s } = this, P = g.plan, t = h - s.t0; if (t < -PRE || t > RISE + PEAK) return; if (g['rainTo'] > 0) { if (g['rainTo'] < .6) g['rainTo'] = rnd(.6, 1); } else if (P.rainAt > h + 8) P.rainAt = h + rnd(2, 7);
  }
  /** วิทยุและเสียงตามสายแจ้งข่าวน้ำ ข้ามขั้นที่เลยมาแล้ว */
  private news(h: number): void {
    const { g, s } = this, t = h - s.t0, hod = h % 24, day = hod > 6 && hod < 21, n = t >= RISE + PEAK + FALL ? 6 : t >= RISE + PEAK ? 5 : t >= RISE ? 4 : t >= 0 ? 3 : t > -8 ? 2 : t > -16 || (t > -PRE + 1 && day) ? 1 : 0; if (n <= s.said) return; s.said = n; g.dirty = true;
    const left = Math.max(1, Math.round(-t)); if (n === 1) { g.big('น้ำเหนือกำลังมา', `วิทยุเตือน อีกราว ${left} ชั่วโมงน้ำจะล้นตลิ่ง ขนของในบ้านริมน้ำขึ้นที่สูง`, 'bad'); g.say(`วิทยุ: “น้ำเหนือกำลังมา บ้านริมคลองและท่าเรือให้ยกของขึ้นที่สูง อีกราว ${left} ชั่วโมงน้ำจะล้นตลิ่ง”`, 'warn'); }
    else if (n === 2) g.say(`น้ำขึ้นมาเกือบปริ่มตลิ่งแล้ว อีกราว ${left} ชั่วโมงจะเริ่มท่วม`, 'warn'); else if (n === 3) g.big('น้ำล้นตลิ่งแล้ว', 'จะขึ้นเรื่อย ๆ ราวหนึ่งวัน อาหารกับยาในตู้ที่จมน้ำจะเสีย', 'bad');
    else if (n === 4) g.big('น้ำขึ้นสูงสุดแล้ว', 'จะทรงตัวอยู่ราวหนึ่งวัน ใช้เรือไปมาแทนรถได้', 'bad'); else if (n === 5) g.big('น้ำเริ่มลดแล้ว', 'อีกราวหนึ่งวันถนนริมน้ำจะแห้ง', 'good'); else g.say('น้ำกลับลงแม่น้ำหมดแล้ว เหลือแต่โคลน', 'good');
  }
  /** คิดระดับน้ำใหม่ ส่งให้ทุกคนเฉพาะเมื่อเปลี่ยนถึงหนึ่งเซนติเมตร */
  step(): void {
    const { g, s, tide: T } = this, h = g.s.hour, at = g.base?.at() ?? null; T.l = Math.round(levelAt(h, s.t0, s.pk)); [T.p, T.at] = phaseAt(h, s.t0); T.at = +T.at.toFixed(1); T.m = T.p && T.p < PH.fall ? s.pk : 0; const was = T.d, same = at && T.x === at[0] && T.z === at[1]; T.d = at ? dyke(g.added.values(), at[0], at[1]) : 0; T.x = at ? at[0] : 0; T.z = at ? at[1] : 0; this.wet = T.l > -12;
    const k = JSON.stringify(T); if (k !== this.sent) { this.sent = k; g.all({ k: 'tide', s: T }); }
    if (same && T.d > was) for (const p of g.live) if (Math.hypot(p.x - T.x, p.z - T.z) < BASE_R + 3) g.tell(p, T.d >= BAG_MAX ? `กระสอบทรายกันน้ำเข้าฐานได้ ${T.d} ซม. เต็มที่แล้ว` : `กระสอบทรายกันน้ำเข้าฐานได้ ${T.d} ซม.`, 'good');
  }
  /** คนที่เพิ่งเข้าห้อง */
  hello(p: Pl): void { this.g.to(p, { k: 'tide', s: this.tide }); }

  // ───────── คนและรถในน้ำ ─────────
  private soak(): void {
    const { g } = this; for (const p of g.live) { if (p.veh || p.up) continue; const d = depthAt(g.s, p.x, p.z); if (d < 5) continue; const to = d > 45 ? 68 : d > 20 ? 46 : 26; if (p.s.wt < to) p.s.wt = Math.min(to, p.s.wt + 5); if (p.sleep && d > 18) { g.wake(p); g.tell(p, 'น้ำท่วมถึงที่นอนแล้ว', 'warn'); } }
    for (const v of g.vehs.values()) if (v.fl & VF.engine && this.sunk(v)) { v.fl &= ~VF.engine; g.fx('carstop', v.x, v.z); g.hurtVeh(v, VEHS[v.k].hp * rnd(.14, .22)); g.vehMsg(v); const p = g.pls.get(v.seats[0]); if (p) g.tell(p, 'น้ำเข้าเครื่อง รถดับและพังไปบางส่วน ต้องรอน้ำลดหรือพ้นน้ำก่อน', 'bad'); }
  }

  // ───────── ข้าวของในน้ำ ─────────
  /** ทุกชั่วโมงเกม: อาหาร ยา เมล็ดพันธุ์ และของใช้ไฟฟ้าในที่เก็บที่จมน้ำเสียไปราวแปดในร้อย ศพไม่นับ ท้ายรถนับเมื่อน้ำท่วมถึงกระบะ */
  private rot(): void {
    const { g } = this, s = g.s, at = g.base.at(), h = s.hour; let base = false; for (const [key, c] of g.conts) {
      if (key[0] === 'b') continue;
      if (!c.length || key[0] === 'c') continue; const id = +key.slice(1); let d = 0, x = 0, z = 0; if (key[0] === 'o') { const o = g.w.objs.get(id); if (!o) continue; d = soakIf(s, this.tide.l, o); [x, z] = g.w.objCenter(o); } else { const v = g.vehs.get(id); if (!v || VEHS[v.k].boat) continue; x = v.x; z = v.z; d = depthAt(s, x, z) - 32; } if (d <= SOAK) continue;
      const own = !!at && Math.hypot(x - at[0], z - at[1]) <= BASE_R, near = own || g.live.some(p => Math.hypot(p.x - x, p.z - z) < 12); let hit = false; for (let i = c.length - 1; i >= 0; i--) { const q = c[i]; if (!soaks(q.t)) continue; const e = q.n * .08, k = Math.min(q.n, Math.floor(e) + (R() < e % 1 ? 1 : 0)); if (!k) continue; hit = true; q.n -= k; if (!q.n) c.splice(i, 1); if (near) this.lost.set(def(q.t).n, (this.lost.get(def(q.t).n) ?? 0) + k); if (own) base = true; } if (hit) { g.dirty = true; g.showCont(key); }
    }
    if (!this.lost.size || h < this.tellAt) return; this.tellAt = h + 3; const L = [...this.lost].sort((a, b) => b[1] - a[1]), t = `น้ำเข้าที่เก็บของ${base ? 'ในฐาน' : 'แถวนี้'} เสียไปแล้ว ${L.slice(0, 3).map(([n, k]) => `${n} ${k}`).join(', ')}${L.length > 3 ? ' และอื่น ๆ' : ''} ย้ายขึ้นที่สูงหรือใส่ชั้นยกของ`; this.lost.clear(); if (base) g.say(t, 'warn'); else for (const p of g.live) if (depthAt(s, p.x, p.z) > 5) g.tell(p, t, 'warn');
  }
  /** ทุกสิบวินาที: ของบนพื้นค่อย ๆ ลอยหาย แปลงผักตาย กองไฟดับ เครื่องปั่นไฟดับ */
  private drift(): void {
    const { g } = this, s = g.s; let crops = 0; for (const i of [...g.items.values()]) { if (def(i.t).cat === 'quest' || depthAt(s, i.x, i.z) < 15) continue; if (R() < .14) { g.items.delete(i.u); g.all({ k: 'gi-', u: i.u }); g.dirty = true; continue; } for (const p of g.live) if (Math.hypot(p.x - i.x, p.z - i.z) < 7 && (this.floatT.get(p.id) ?? -99) < g.time - 45) { this.floatT.set(p.id, g.time); g.tell(p, 'ของที่วางบนพื้นกำลังลอยไปกับน้ำ รีบเก็บ', 'warn'); } }
    for (const [id, o] of s.os) { if (!o.crop && !(o.fire! > 0) && !o.gen?.on) continue; const b = g.w.objs.get(id); if (!b) continue; const [x, z] = g.w.objCenter(b), d = depthAt(s, x, z); if (o.crop && d > 10) { const { crop, ...rest } = o; void crop; crops++; g.setOs(id, rest); } else if (o.fire && d > 6 && OBJS[b.t].id === 'campfire') g.setOs(id, { ...o, fire: 0 }); else if (o.gen?.on && d > STALL) { o.gen.on = false; g.fx('genoff', x, z); g.setOs(id, o); for (const p of g.live) if (Math.hypot(p.x - x, p.z - z) < 24) g.tell(p, 'น้ำท่วมเครื่องปั่นไฟ เครื่องดับแล้ว', 'bad'); } }
    if (crops) g.say('น้ำท่วมแปลงผัก ต้นที่ปลูกไว้ตายหมดแล้ว', 'warn');
  }
}
