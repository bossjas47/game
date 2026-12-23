/** ฤดูฝนและน้ำหลาก: ปฏิทินน้ำ ประกาศเตือน และผลต่อคน ซอมบี้ รถ
 *  งานทั้งหมดทำทุกครึ่งวินาทีหรือทุกชั่วโมงเกม และดูเฉพาะรอบตัวคนกับของที่เปิดแล้ว ใน tick หลักมีแค่ความลึกตรงเท้าของแต่ละคน */
import { PF, VF } from '../shared/net';
import { FALL, LOW, PEAK, PH, POST, PRE, RISE, STALL, clash, depthAt, dyke, levelAt, phaseAt, pickStart, wade, type Tide } from '../shared/flood';
import { VEHS } from '../shared/defs';
import type { Game } from './game';
import type { Pl, Veh } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
/** ส่วนที่บันทึก: อยากให้น้ำล้นตลิ่งไม่เร็วกว่า want, เวลาที่ล้นจริง t0 (0 = ยังไม่กำหนด), ระดับสูงสุด, ท่วมมาแล้วกี่ครั้ง, ประกาศไปถึงขั้นไหน */
export interface FloodSave { want: number; t0: number; pk: number; n: number; said: number }

export class Flood {
  s: FloodSave; tide: Tide = { l: LOW, d: 0, x: 0, z: 0, p: PH.dry, at: 0 }; /** มีพื้นดินบางส่วนจมน้ำอยู่ */ wet = false; private t = 0; private sent = '';
  /** d: ค่าจากเซฟ, null = เซฟเก่าที่ยังไม่มีน้ำหลาก ให้เวลาเตรียมตัวก่อนน้ำมาครั้งแรก, ไม่ส่ง = เมืองใหม่ */
  constructor(private g: Game, d?: Partial<FloodSave> | null) {
    const h = g.s.hour; this.s = { want: d === undefined ? 101 + R() * 4 : h + 50 + PRE + R() * 20, t0: 0, pk: 88, n: 0, said: 0, ...d }; g.s.tide = this.tide; this.step();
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
  update(dt: number): void { this.t += dt; if (this.t < .499 || !this.g.live.length) return; this.t = 0; this.calendar(); this.step(); if (this.wet) this.soak(); }

  // ───────── ปฏิทิน ─────────
  private calendar(): void {
    const { g, s } = this, P = g.plan, h = g.s.hour;
    if (!s.t0) { if (h > s.want - PRE - 2 && !P.sw) { const w = Math.max(s.want, h + 20), t = pickStart(w, P.siege, R()); if (t) { s.t0 = +t.toFixed(2); s.said = 0; g.dirty = true; } } return; }
    // คืนบุกใหญ่ที่ถูกเลื่อนมาชนช่วงน้ำสูง: ฝูงข้ามน้ำมาไม่ได้ เลื่อนออกไปทีละวัน
    if (!P.sw && !P.warn && h > P.siege - 15 && clash(P.siege, s.t0, s.pk)) { P.siege += 24; g.dirty = true; }
    this.wetSeason(h); this.news(h); if (h > s.t0 + RISE + PEAK + FALL + POST) { s.want = s.t0 + rnd(264, 288); s.t0 = 0; s.said = 0; s.n++; s.pk = Math.round(rnd(78, 95)); g.dirty = true; }
  }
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
    const { g, s, tide: T } = this, h = g.s.hour, at = g.base?.at() ?? null; T.l = Math.round(levelAt(h, s.t0, s.pk)); [T.p, T.at] = phaseAt(h, s.t0); T.at = +T.at.toFixed(1); T.d = at ? dyke(g.added.values(), at[0], at[1]) : 0; T.x = at ? at[0] : 0; T.z = at ? at[1] : 0; this.wet = T.l > -12;
    const k = JSON.stringify(T); if (k !== this.sent) { this.sent = k; g.all({ k: 'tide', s: T }); }
  }
  /** คนที่เพิ่งเข้าห้อง */
  hello(p: Pl): void { this.g.to(p, { k: 'tide', s: this.tide }); }

  // ───────── คนและรถในน้ำ ─────────
  private soak(): void {
    const { g } = this; for (const p of g.live) { if (p.veh || p.up) continue; const d = depthAt(g.s, p.x, p.z); if (d < 5) continue; const to = d > 45 ? 68 : d > 20 ? 46 : 26; if (p.s.wt < to) p.s.wt = Math.min(to, p.s.wt + 5); if (p.sleep && d > 18) { g.wake(p); g.tell(p, 'น้ำท่วมถึงที่นอนแล้ว', 'warn'); } }
    for (const v of g.vehs.values()) if (v.fl & VF.engine && this.sunk(v)) { v.fl &= ~VF.engine; g.fx('carstop', v.x, v.z); g.hurtVeh(v, VEHS[v.k].hp * rnd(.14, .22)); g.vehMsg(v); const p = g.pls.get(v.seats[0]); if (p) g.tell(p, 'น้ำเข้าเครื่อง รถดับและพังไปบางส่วน ต้องรอน้ำลดหรือพ้นน้ำก่อน', 'bad'); }
  }
}
