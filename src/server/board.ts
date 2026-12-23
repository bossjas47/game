/** กระดานของทีม: เป้าหมายที่ตั้งกันเอง และหมุดที่ปักไว้บนแผนที่ ทุกคนในห้องเพิ่ม แก้ และลบได้ */
import { DONE, GOALS, GOAL_N, PINS, PIN_K, PIN_N, type BoardS, type GoalS, type PinS } from '../shared/board';
import type { C2S } from '../shared/net';
import { MAP } from '../shared/const';
import { text, type Game } from './game';
import type { Pl } from './types';

const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v), inside = (v: number): number => +Math.max(1, Math.min(MAP - 1, v)).toFixed(1);

export class Board {
  goals: GoalS[] = []; pins: PinS[] = []; private nid = 1; private last = new Map<number, number>();
  constructor(private g: Game, d?: unknown) { if (d && typeof d === 'object') this.load(d as Record<string, unknown>); }
  state(): BoardS { return { g: this.goals, p: this.pins }; }
  hello(p: Pl): void { this.g.to(p, { k: 'board', s: this.state() }); }
  private push(): void { this.g.all({ k: 'board', s: this.state() }); this.g.dirty = true; }
  /** กันกดรัว */
  private turn(p: Pl): boolean { const t = this.g.time; if (t < (this.last.get(p.id) ?? 0)) return false; this.last.set(p.id, t + .15); return true; }

  goal(p: Pl, m: C2S): void {
    if (!this.turn(p)) return; const { g } = this, i = this.goals.findIndex(k => k.id === Number(m.id)), q = this.goals[i];
    if (m.a === 'add') {
      const t = text(m.t, GOAL_N), open = this.goals.filter(k => !k.done); if (!t) return; if (open.some(k => k.t === t)) { g.tell(p, 'มีเป้าหมายนี้อยู่แล้ว', 'warn'); return; } if (open.length >= GOALS) { g.tell(p, `ตั้งได้ครั้งละ ${GOALS} ข้อ ทำให้เสร็จหรือลบบางข้อก่อน`, 'warn'); return; }
      this.goals.push({ id: this.nid++, t, by: p.name }); g.say(`${p.name} ตั้งเป้าหมาย “${t}”`, 'info');
    } else if (!q) return; else if (m.a === 'done') {
      if (q.done) return; q.done = p.name; q.day = g.day; const n = this.goals.filter(k => !k.done).length, old = this.goals.filter(k => k.done); if (old.length > DONE) this.goals.splice(this.goals.indexOf(old[0]), 1);
      g.big(`สำเร็จ: ${q.t}`, n ? `เหลืออีก ${n} เป้าหมาย` : 'ครบทุกเป้าหมายที่ตั้งไว้แล้ว', 'good');
    } else if (m.a === 'undo') { if (!q.done) return; delete q.done; delete q.day; if (this.goals.filter(k => !k.done).length > GOALS) { this.goals.splice(i, 1); } }
    else if (m.a === 'top') { if (q.done) return; this.goals.splice(i, 1); this.goals.unshift(q); }
    else if (m.a === 'del') this.goals.splice(i, 1); else return; this.push();
  }
  pin(p: Pl, m: C2S): void {
    if (!this.turn(p)) return; const { g } = this, i = this.pins.findIndex(k => k.id === Number(m.id)), q = this.pins[i], kind = (v: unknown, d: number): number => (Number.isInteger(v) && PIN_K[v as number] ? v as number : d);
    if (m.a === 'add') {
      if (!fin(m.x) || !fin(m.z)) return; if (this.pins.length >= PINS) { g.tell(p, `ปักได้ไม่เกิน ${PINS} หมุด ลบอันเก่าก่อน`, 'warn'); return; } const k = kind(m.i, 0), n = text(m.n, PIN_N) || PIN_K[k][1]; this.pins.push({ id: this.nid++, x: inside(m.x), z: inside(m.z), i: k, n, by: p.name }); g.say(`${p.name} ปักหมุด “${n}” ไว้ในแผนที่`, 'info');
    } else if (!q) return; else if (m.a === 'set') { const k = kind(m.i, q.i), n = text(m.n ?? q.n, PIN_N) || PIN_K[k][1]; if (k === q.i && n === q.n) return; q.i = k; q.n = n; } else if (m.a === 'del') this.pins.splice(i, 1); else return; this.push();
  }

  save(): object | undefined { return this.goals.length || this.pins.length ? { n: this.nid, g: this.goals, p: this.pins } : undefined; }
  /** เซฟเก่าไม่มีส่วนนี้ แถวที่อ่านไม่ออกข้ามไป */
  private load(d: Record<string, unknown>): void {
    const l = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter(q => q && typeof q === 'object') : []), ok = (q: Record<string, unknown>): boolean => Number.isInteger(q.id) && (q.id as number) > 0;
    this.goals = l(d.g).filter(q => ok(q) && typeof q.t === 'string').map(q => ({ id: q.id as number, t: text(q.t, GOAL_N), by: text(q.by, 16), ...(q.done ? { done: text(q.done, 16), day: Number(q.day) || 1 } : {}) }));
    this.pins = l(d.p).filter(q => ok(q) && fin(q.x) && fin(q.z)).slice(0, PINS).map(q => ({ id: q.id as number, x: inside(q.x as number), z: inside(q.z as number), i: PIN_K[q.i as number] ? q.i as number : 0, n: text(q.n, PIN_N), by: text(q.by, 16) }));
    this.nid = Math.max(1, Number(d.n) || 1, ...[...this.goals, ...this.pins].map(q => q.id + 1));
  }
}
