/** เพลงของรถพุ่มพวงและลำโพง: แต่งเองทั้งหมดบนบันไดเสียงห้าเสียง สังเคราะห์ทีละโน้ตตอนเปิดครั้งแรก เครื่องจะได้ไม่กระตุก */
import { hash01 } from '../shared/rng';

/** อัตราสุ่มของเพลง ต่ำกว่าเสียงอื่นเพราะออกลำโพงเล็ก */
export const TR = 11025;
type Wave = 'horn' | 'reed' | 'bell' | 'pluck' | 'bass';
/** m = ทำนอง (ตัวเลขคือขั้นในบันไดเสียง - ลากต่อ . เงียบ เว้นวรรคไม่มีผล) b = เบส d = กลอง (k ทุ้ม c ฉับ t ฉิ่ง) q = ห้องละกี่วินาทีต่อหนึ่งตัว */
interface Song { q: number; root: number; scale: number[]; lead: Wave; m: string; b: string; d: string; vol?: number }
const PENTA = [0, 2, 4, 7, 9], MINOR = [0, 3, 5, 7, 10];
const SONGS: Song[] = [
  // รถพุ่มพวง: สดใส วนสั้น ๆ จำง่าย
  { q: .155, root: 67, scale: PENTA, lead: 'horn', m: '5-7-8-7-5-3-5--- 5-7-8-9-8-7-5--- 3-5-7-5-3-2-3--- 1-2-3-5-3-2-1--- 5-7-8-7-8-9-:--- 9-8-7-8-7-5-7--- 3-5-7-8-7-5-3-2- 1-3-2-1-1---....', b: '1...3...1...3... 1...3...4...3... 1...3...1...3... 1...2...3...1... 1...3...1...3... 4...3...4...3... 1...3...1...2... 1...2...1.......', d: 'k.t.c.t.k.t.c.tt' },
  // รำวง
  { q: .17, root: 62, scale: PENTA, lead: 'reed', m: '1-2-3---5-3-2--- 3-5-6---5-3-5--- 6-8-6-5-3-5-3-2- 1-2-3-2-1------- 5-6-8---6-5-6--- 8-9-8-6-5-6-5-3- 2-3-5-3-2-1-2-3- 1---1-----------', b: '1..1..3.1..1..3. 1..1..4.1..1..3. 4..4..3.1..1..2. 1..2..3.1..1..1. 4..4..3.1..1..3. 4..4..3.1..1..3. 2..2..3.2..2..3. 1..2..1.1.......', d: 'k..k..c.k..k..ct' },
  // หมอลำเร็ว
  { q: .118, root: 57, scale: MINOR, lead: 'reed', m: '6.6.8.6.5.6.5.3. 6.6.8.6.5.3.2.3. 5.5.6.5.3.5.3.2. 1.2.3.5.3.2.1... 8.8.9.8.6.8.6.5. 6.8.6.5.3.5.6... 5.6.5.3.2.3.5.3. 2.3.2.1.1.1.1...', b: '1.1.1.2.1.1.1.3. 1.1.1.2.1.1.1.3. 3.3.3.2.1.1.1.2. 1.1.1.2.3.3.1.1. 4.4.4.3.4.4.4.3. 1.1.1.2.1.1.1.3. 3.3.3.2.2.2.2.3. 2.2.2.1.1.1.1.1.', d: 'k.ctk.ctk.ctkkct' },
  // เพลงช้ากลางคืน
  { q: .25, root: 60, scale: PENTA, lead: 'bell', m: '3---5---6-5-3--- 2---3---5------- 6---8---6-5-3--- 2-3-2-1-2------- 3---5---6-8-9--- 8---6---5------- 6-5-3-2-3-5-3-2- 1---------------', b: '1.....3.....1... 2.....3.....2... 4.....3.....1... 2.....3.....2... 1.....3.....1... 4.....3.....1... 4.....3.....2... 1.....3.....1...', d: 't.......t...c...', vol: .8 },
  // เพลงมัน ๆ ให้เต้น
  { q: .125, root: 64, scale: MINOR, lead: 'pluck', m: '1.1.3.1.5.3.1.3. 1.1.3.1.5.6.5.3. 6.6.5.6.8.6.5.3. 5.3.1.3.1....... 1.3.5.6.5.3.5.6. 8.6.5.6.5.3.1.3. 6.5.3.5.3.1.3.5. 1...1...1.......', b: '1...1.3.1...1.3. 1...1.3.1...2.3. 4...4.3.4...4.3. 3...3.2.1...1.3. 1...1.3.1...1.3. 4...4.3.3...3.2. 4...4.3.3...3.2. 1...1...1.......', d: 'k...c...k.k.c.tt' },
];
export const TUNES = SONGS.length;
interface Note { at: number; n: number; f: number; w: Wave | 'k' | 'c' | 't'; g: number }
const TAU = Math.PI * 2;
function parse(s: Song): { notes: Note[]; len: number } {
  const L: Note[] = [], step = Math.round(s.q * TR), bars = s.m.replace(/ /g, ''), n = bars.length, deg = (c: string): number => c.charCodeAt(0) - 49, f = (d: number, oct: number): number => 440 * 2 ** ((s.root + oct * 12 + s.scale[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5) - 69) / 12);
  const line = (t: string, w: Wave, oct: number, g: number): void => { const q = t.replace(/ /g, ''); for (let i = 0; i < n; i++) { const c = q[i % q.length]; if (c === '-' || c === '.' || !c) continue; let k = 1; while (i + k < n && q[(i + k) % q.length] === '-') k++; L.push({ at: i * step, n: Math.round(k * step * (w === 'bass' ? 1.6 : .96)), f: f(deg(c), oct), w, g }); } };
  line(s.m, s.lead, 0, .5); line(s.b, 'bass', -2, .55); for (let i = 0; i < n; i++) { const c = s.d[i % s.d.length]; if (c !== '.') L.push({ at: i * step, n: Math.round((c === 'k' ? .16 : c === 'c' ? .11 : .2) * TR), f: 0, w: c as 'k', g: c === 'k' ? .55 : c === 'c' ? .3 : .13 }); } return { notes: L, len: n * step };
}
export class Tune {
  data: Float32Array; private L: Note[]; private i = 0;
  constructor(k: number, private vol = SONGS[k % TUNES].vol ?? 1) { const p = parse(SONGS[k % TUNES]); this.L = p.notes; this.data = new Float32Array(p.len); }
  /** แต่งต่ออีกไม่เกิน ms มิลลิวินาที คืน true เมื่อครบเพลง */
  step(ms: number): boolean {
    const t0 = performance.now(), D = this.data, N = D.length; while (this.i < this.L.length) {
      if (performance.now() - t0 > ms) return false; const q = this.L[this.i++], w = q.w; let p = 0, lp = 0; for (let i = 0; i < q.n; i++) {
        const t = i / TR, e = i / q.n; let v: number;
        if (w === 'k') { p += (150 * Math.exp(-t * 26) + 48) / TR; v = Math.sin(TAU * p) * Math.exp(-t * 19); } else if (w === 'c') { const r = hash01(i * 7 + this.i) * 2 - 1; lp += (r - lp) * .5; v = (r - lp) * Math.exp(-t * 34); } else if (w === 't') { v = (Math.sin(TAU * 3120 * t) + Math.sin(TAU * 4270 * t) * .7) * Math.exp(-t * 21); }
        else {
          p += q.f * (w === 'horn' || w === 'reed' ? 1 + .005 * Math.sin(TAU * 5.6 * t) * Math.min(1, t * 5) : 1) / TR; const x = p - Math.floor(p), S = Math.sin(TAU * x), at = Math.min(1, t / (w === 'horn' || w === 'reed' ? .022 : .006)), out = Math.min(1, (1 - e) * q.n / (TR * .03));
          v = w === 'horn' ? (S + .55 * Math.sin(TAU * 2 * x) + .32 * Math.sin(TAU * 3 * x) + .16 * Math.sin(TAU * 4 * x)) * .6 * (.72 + .28 * Math.exp(-t * 6)) : w === 'reed' ? (S * .6 + .5 * Math.sin(TAU * 3 * x) + .34 * Math.sin(TAU * 5 * x) + .2 * Math.sin(TAU * 2 * x)) * .6 * (.8 + .2 * Math.exp(-t * 9)) : w === 'bell' ? (S + .4 * Math.sin(TAU * 2 * x) * Math.exp(-t * 4)) * Math.exp(-t * 1.9) : w === 'pluck' ? (S + .5 * Math.sin(TAU * 2 * x) * Math.exp(-t * 8) + .3 * Math.sin(TAU * 3 * x) * Math.exp(-t * 14)) * Math.exp(-t * 5.5) : (S + .3 * Math.sin(TAU * 2 * x)) * Math.exp(-t * 4.2); v *= at * out;
        }
        const o = q.at + i; D[o < N ? o : o - N] += v * q.g;
      }
    }
    let m = 0; for (let i = 0; i < N; i++) { const v = Math.tanh(D[i] * 1.25); D[i] = v; if (v > m) m = v; else if (-v > m) m = -v; } const g = .8 * this.vol / (m || 1); for (let i = 0; i < N; i++) D[i] *= g; return true;
  }
}
