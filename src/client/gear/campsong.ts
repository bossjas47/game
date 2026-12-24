/** เพลงกีตาร์สี่เพลง แต่งเองทั้งหมดบนบันไดเสียงห้าเสียง และตัวตั้งจังหวะที่ทำให้ทุกเครื่องได้ยินโน้ตเดียวกันพร้อมกัน ไฟล์นี้ไม่แตะหน้าจอ เทสต์รันใน Node ได้ */
import { hash01 } from '../../shared/rng';
import type { Tuned } from './campkit';

/** q = หนึ่งช่องกี่วินาที sw = หน่วงช่องคู่กี่ส่วนของช่อง (จังหวะกระโดด) bar = ห้องละกี่ช่อง root = เสียงของเลข 1 (หมายเลขเสียงแบบ MIDI) low = บันไดเสียงเศร้า
 *  ch = คอร์ดของแต่ละห้อง · pick = เกาหนึ่งห้องอย่างไร (b เบส f เบสคู่ห้า 1 2 3 เสียงในคอร์ดจากต่ำไปสูง s กวาดทั้งคอร์ด . เว้น) · too = คนที่มาเล่นคลอเกาอย่างไร อยู่สูงขึ้นไปอีกช่วงเสียง
 *  m = ทำนอง เลข = ขั้นในบันไดเสียงห้าเสียง d e = สองขั้นที่อยู่ใต้เลข 1 - ลากต่อ . เงียบ */
interface Air { q: number; sw: number; bar: number; root: number; low?: boolean; ch: string; pick: string; too: string; m: string }
export const AIR_N = ['ลมปลายนา', 'กองไฟกองน้อย', 'ฝนเพิ่งซา', 'พรุ่งนี้เช้า'];
const AIRS: Air[] = [
  // ช้าสบาย ๆ เหมือนลมพัดรวงข้าว
  { q: .27, sw: 0, bar: 8, root: 62, ch: '1625164142641451', pick: 'b.2.f.3.', too: 's..2.31.', m: '4-5-6--- 5-4-3--- 2-3-5--- 4---7-6- 6-5-4-3- 5---4-3- 2-3-2-e- 1------- 5-5-6-5- 4-3-4--- 2-2-3-2- e---1--- 5-5-6-7- 6-4-3--- 2-3-2-e- 1-------' },
  // กระโดดเบา ๆ ล้อมวงคุยกัน
  { q: .19, sw: .22, bar: 8, root: 60, ch: '1141625141416251', pick: 'b.2.f.2.', too: 's.....31', m: '3.3.4.3. 1.2.3--- 5.5.6.5. 4.3.4--- 6.5.4.5. 4.3.2--- d.e.1.2. 1---..34 6.6.7.6. 5.4.3--- 6.7.6.4. 7.6.4--- 5.6.5.4. 2.4.2--- 3.2.e.d. 1---....' },
  // สามจังหวะ เหงาแต่อบอุ่น
  { q: .29, sw: 0, bar: 6, root: 57, low: true, ch: '1167114537614151', pick: 'b.2.3.', too: 's..3.2', m: '6---54 4----- 6-7-6- 5----- 6---54 4-3-2- 3---26 4----- 7---65 5-3-5- 6---32 4----- 3-4-6- 4-2-1- 5-3-4- 1-----' },
  // กวาดสายสดใส ปลุกใจให้ลุกขึ้น
  { q: .165, sw: 0, bar: 8, root: 64, ch: '1564154564156451', pick: 'b..2s..2', too: '1.3.2.3.', m: '1-34-4-- 5-4--3-- 4-56-5-- 4-3--2-- 1-34-6-- 5-4--5-- 4-3-2-3- 2------- 5-5-6-5- 4-3--1-- 4-4-5-4- 3-2----- 5-5-6-7- 6-5--4-- 3-4-3-2- 1-------' },
];
const PENTA = [0, 2, 4, 7, 9], LOW = [0, 3, 5, 7, 10];
const TRI: Record<string, number[]> = { 1: [0, 4, 7], 2: [2, 5, 9], 3: [4, 7, 11], 4: [5, 9, 12], 5: [7, 11, 14], 6: [9, 12, 16] }, TRI_LOW: Record<string, number[]> = { 1: [0, 3, 7], 3: [3, 7, 10], 4: [5, 8, 12], 5: [7, 10, 14], 6: [8, 12, 15], 7: [10, 14, 17] };
/** โน้ตหนึ่งตัว: at = วินาทีที่เท่าไรของเพลง k = เสียง (MIDI) v = ความดัง lead = ทำนอง */
export interface Note { at: number; k: number; v: number; lead: boolean }
/** ยกหรือลดทีละช่วงเสียงให้อยู่ใน lo ถึง lo+11 */
const into = (k: number, lo: number): number => lo + (((k - lo) % 12) + 12) % 12;
const made = new Map<string, { len: number; notes: Note[] }>();
/** โน้ตทั้งเพลงหนึ่งรอบ part 0 = ทำนองพร้อมเกาคลอเอง 1 ขึ้นไป = เล่นคลอให้คนอื่น คนที่สามเป็นต้นไปเล่นบางลง */
export function score(n: number, part: number): { len: number; notes: Note[] } {
  const P = Math.min(2, part), key = n + '/' + P, old = made.get(key); if (old) return old; const A = AIRS[n % AIRS.length], notes: Note[] = [], m = A.m.replace(/ /g, ''), S = A.low ? LOW : PENTA, at = (i: number): number => (i + (i & 1 ? A.sw : 0)) * A.q, soft = (i: number): number => .9 + hash01(i * 31 + n) * .2;
  if (!P) for (let i = 0; i < m.length; i++) { const c = m[i]; if (c === '-' || c === '.') continue; const d = c >= 'd' ? c.charCodeAt(0) - 102 : +c - 1; notes.push({ at: at(i), k: A.root + S[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5), v: (i % A.bar ? .82 : 1) * soft(i), lead: true }); }
  for (let i = 0; i < m.length; i++) {
    const c = (P ? A.too : A.pick)[i % A.bar]; if (c === '.' || (P === 2 && i % A.bar > 3)) continue; const T = (A.low ? TRI_LOW : TRI)[A.ch[Math.floor(i / A.bar)]], L = T.map(k => into(A.root + k, P ? 67 : 55)).sort((a, b) => a - b), t = at(i), v = soft(i + 99);
    if (c === 'b' || c === 'f') notes.push({ at: t, k: into(A.root + T[c === 'b' ? 0 : 2], 43), v: .72 * v, lead: false }); else if (c === 's') L.forEach((k, j) => notes.push({ at: t + j * .016, k, v: .3 * v, lead: false })); else notes.push({ at: t, k: L[+c - 1], v: (P ? .42 : .36) * v, lead: false });
  }
  notes.sort((a, b) => a.at - b.at); const r = { len: m.length * A.q, notes }; made.set(key, r); return r;
}

/** ตั้งเวลาโน้ตล่วงหน้าทีละช่วงสั้น ๆ: จังหวะแน่นแม้เฟรมกระตุก และหยุดเล่นแล้วเงียบเกือบทันที */
const AHEAD = .08, CHUNK = .2, LATE = .12;
export class Fingers {
  private of = new Map<number, { t: number; n: number; to: number }>();
  clear(): void { this.of.clear(); }
  /** now = นาฬิกาเซิร์ฟเวอร์ (มิลลิวินาที) เรียก play ให้โน้ตทุกตัวที่ถึงเวลา wait = อีกกี่วินาที */
  step(songs: ReadonlyMap<number, Tuned>, now: number, play: (id: number, q: Note, wait: number) => void): void {
    for (const id of this.of.keys()) if (!songs.has(id)) this.of.delete(id);
    for (const [id, s] of songs) {
      const pos = (now - s.t) / 1000; let q = this.of.get(id); if (!q || q.t !== s.t || q.n !== s.n) this.of.set(id, q = { t: s.t, n: s.n, to: Math.max(0, pos) }); if (pos + AHEAD < q.to) continue;
      const from = Math.max(q.to, pos - LATE), to = pos + AHEAD + CHUNK, { len, notes } = score(s.n, s.part); q.to = to; if (to <= from) continue; for (let k = Math.floor(from / len); k * len < to; k++) for (const e of notes) { const a = k * len + e.at; if (a >= from && a < to) play(id, e, Math.max(0, a - pos)); }
    }
  }
}
