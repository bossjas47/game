/** จดหมายตามบ้าน: วางไว้ที่ไหน ใครเจอแล้วบ้าง กล่องที่ซ่อนไว้ และที่อยู่ของฉบับถัดไป */
import { FL, OPEN } from '../shared/const';
import { OT } from '../shared/defs';
import { put } from '../shared/inv';
import { T, def, type Item } from '../shared/items';
import { inYard } from '../shared/outer';
import { Rng, hash } from '../shared/rng';
import { DOCS, MK, PAGES, docAt, pages, proofs, type StoryS } from '../shared/story';
import { idx, inMap, type Building, type Obj } from '../shared/world';
import { MAN } from './flow';
import type { Game } from './game';
import type { Pl } from './types';

export const NOTE = OT('note'), STASH = OT('stash');
/** ชนิดอาคารตรงกันไหม ร้านที่มีหลายแบบลงท้ายด้วยเลขหลักเดียว */
export const isKind = (kind: string, a: string): boolean => kind === a || (kind.startsWith(a) && /^\d$/.test(kind.slice(a.length)));
/** ของหลายชิ้นในกองเดียว ของที่นับเป็นครั้งต้องแยกชิ้น */
export function pile(g: Game, l: readonly (readonly [string, number])[]): Item[] { const out: Item[] = []; for (const [i, n] of l) if (def(T(i)).st) put(out, g.item(i, n)); else for (let k = 0; k < n; k++) out.push(g.item(i)); return out; }

export class Story {
  docs: StoryS['docs'] = []; marks: StoryS['marks'] = []; private sent = '';
  constructor(private g: Game) {}
  get proofs(): number { return proofs(this.state()); } get pages(): number { return pages(this.state()); }
  state(): StoryS { return { docs: this.docs, marks: this.marks, ppl: this.g.folk.state(), call: this.g.folk.call }; }
  /** บอกทุกคนเมื่อมีอะไรเปลี่ยน */
  push(): void { const s = this.state(), k = JSON.stringify(s); if (k === this.sent) return; this.sent = k; this.g.all({ k: 'st', s }); }

  /** ช่องว่างในอาคารที่เดินไปถึงได้จากข้างนอก */
  spot(b: number, r: Rng, ok: (x: number, z: number) => boolean = () => true): [number, number] | null {
    const w = this.g.w, B = w.buildings[b], all: [number, number][] = []; if (!B) return null; const free = (x: number, z: number): boolean => { const i = idx(x, z); return inMap(x, z) && !w.block[i] && w.floor[i] !== FL.water && !w.pinch(x, z); };
    for (let z = B.z; z < B.z + B.d; z++) for (let x = B.x; x < B.x + B.w; x++) if (free(x, z) && w.bld[idx(x, z)] === b + 1 && !w.at[idx(x, z)] && ok(x, z)) all.push([x, z]);
    const out = (s: [number, number]): boolean => { const seen = new Set([idx(...s)]), q = [s]; for (let n = 0; n < q.length && n < 900; n++) { const [x, z] = q[n]; if (w.bld[idx(x, z)] !== b + 1) return true; for (const [nx, nz, e] of [[x - 1, z, idx(x, z) * 2 + 1], [x + 1, z, idx(x + 1, z) * 2 + 1], [x, z - 1, idx(x, z) * 2], [x, z + 1, idx(x, z + 1) * 2]] as const) if (free(nx, nz) && !seen.has(idx(nx, nz)) && MAN[w.getK(e) << 8 | w.getS(e)] >= 0) { seen.add(idx(nx, nz)); q.push([nx, nz]); } } return false; };
    for (const s of r.shuffle(all)) if (out(s)) return s; return null;
  }
  /** อาคารแบบนี้ทั้งหมด หลังที่ยังไม่ได้ใช้มาก่อน จดหมายวางเฉพาะแผ่นเดิม (used) ส่วนคนที่มาหลบไปได้ทุกที่ที่เปิดแล้ว */
  houses(kinds: readonly string[], r: Rng, used?: Set<number>): number[] {
    const { w } = this.g, end = used ? w.lands[0].b : w.lands[OPEN]?.b ?? w.buildings.length, home = w.bld[idx(Math.floor(w.spawn.x), Math.floor(w.spawn.z))] - 1, out: number[] = [];
    for (const a of kinds) { if (a === 'spawn') { if (home >= 0) out.push(home); continue; } const l = r.shuffle(w.buildings.flatMap((b: Building, i) => (i < end && isKind(b.kind, a) && i !== home && !out.includes(i) && !inYard(b) ? [i] : []))); out.push(...l.filter(i => !used?.has(i)), ...l.filter(i => used?.has(i))); } return out;
  }
  /** วางจดหมายทุกฉบับ เมืองเดียวกันได้ที่เดิมทุกครั้ง */
  place(): void {
    if (!this.g.opt.story) return; const { g } = this, r = new Rng(hash(g.seed ^ 0x57a7)), used = new Set<number>();
    DOCS.forEach((d, i) => { for (const b of d.at.length ? this.houses(d.at, r, used) : []) { const t = this.spot(b, r); if (!t) continue; used.add(b); g.addObj(NOTE, t[0], t[1], r.int(0, 3), i); return; } });
  }
  /** จดหมายที่เพิ่มเข้าเกมหลังห้องนี้เริ่มเล่น: ฉบับที่ยังไม่มีใครอ่านและไม่ได้วางอยู่ที่ไหน วางให้ตอนโหลด */
  late(): void {
    if (!this.g.opt.story) return; const { g } = this, has = new Set(this.docs.map(q => q[0])), used = new Set<number>(); for (const o of g.added.values()) if (o.t === NOTE) { has.add(o.v); used.add(g.w.bld[idx(o.x, o.z)] - 1); }
    DOCS.forEach((d, i) => { if (!d.at.length || has.has(i)) return; const r = new Rng(hash(g.seed ^ (i + 1) * 104729)); for (const b of this.houses(d.at, r, used)) { const t = this.spot(b, r); if (!t) continue; used.add(b); g.addObj(NOTE, t[0], t[1], r.int(0, 3), i); g.dirty = true; return; } });
  }
  /** ห้องปิดเนื้อเรื่อง: เก็บฉบับที่ยังไม่มีใครอ่านออกจากเมือง สิ่งที่รู้แล้วยังอยู่ เปิดอีกครั้ง late() วางคืนให้ */
  off(): void { for (const o of [...this.g.added.values()]) if (o.t === NOTE) this.g.delObj(o.id); }
  /** เปิดเนื้อเรื่องกลางเกม: วางจดหมายที่ยังไม่มีใครอ่าน แล้วขยับหมุดที่รู้ที่อยู่แล้วไปหาฉบับที่วางใหม่ */
  back(): void { this.late(); this.marks = this.marks.flatMap(m => { if (m[0] !== MK.clue) return [m]; const o = this.find(m[3]); return o ? [[MK.clue, o.x, o.z, m[3]] as typeof m] : []; }); this.push(); }
  /** ฉบับที่ยังวางอยู่ในเมือง */
  private find(i: number): Obj | undefined { for (const o of this.g.w.objs.values()) if (o.t === NOTE && o.v === i) return o; return undefined; }
  read(p: Pl, o: Obj): void { const { g } = this, i = o.v, fresh = !this.docs.some(q => q[0] === i); g.delObj(o.id); if (!DOCS[i]) return; if (fresh) g.book.add(p, 'letter'); this.learn(i, p.name, o); g.to(p, { k: 'doc', i }); p.s.pa = Math.max(0, p.s.pa - 8); p.meKey = ''; if (fresh) for (const q of g.live) if (q !== p) g.tell(q, `${p.name} เจอ “${DOCS[i].t}” อ่านได้ในแท็บภารกิจ`, 'good'); }
  /** ทุกคนในเมืองได้รู้เรื่องนี้แล้ว */
  learn(i: number, by: string, from?: Obj): void {
    const { g } = this, d = DOCS[i]; if (!d || this.docs.some(q => q[0] === i)) return; const was = this.pages; this.docs.push([i, +g.hour.toFixed(1), by]); this.marks = this.marks.filter(m => m[0] !== MK.clue || m[3] !== i);
    if (d.box) this.hide(i, from); for (const t of d.to ?? []) { const j = docAt(t), o = this.find(j); if (o && !this.docs.some(q => q[0] === j)) this.marks.push([MK.clue, o.x, o.z, j]); }
    if (d.radio && !g.s.q.at) { g.s.q.at = g.partPlaces(); g.all({ k: 'q', q: g.s.q }); g.say('รู้ที่อยู่ของชิ้นส่วนวิทยุแล้ว ดูจุดสีเหลืองในแผนที่', 'good'); }
    if (was < PAGES && this.pages >= PAGES) g.big('สูตรเซรั่มครบแล้ว', 'พาหมออรุณกลับมาที่ฐาน แล้วเขาจะทำให้ได้', 'good'); this.push(); g.dirty = true;
  }
  /** วางกล่องที่จดหมายพูดถึง */
  private hide(i: number, from?: Obj): void {
    const { g } = this, w = g.w, B = DOCS[i].box!, r = new Rng(hash(g.seed ^ (i + 1) * 7919)), own = from ? w.bld[idx(from.x, from.z)] - 1 : -1, l = [...(own >= 0 && !B.at.length ? [own] : []), ...this.houses(B.at.length ? B.at : ['house'], r)];
    for (const b of l) { const t = this.spot(b, r); if (!t) continue; const o = g.addObj(STASH, t[0], t[1], r.int(0, 3), 0); g.conts.set('o' + o.id, pile(g, B.i)); this.marks.push([MK.box, o.x, o.z, i]); return; }
  }
  /** มีคนเปิดกล่องแล้ว เอาหมุดออก */
  opened(o: Obj): void { if (o.t !== STASH) return; const n = this.marks.length; this.marks = this.marks.filter(m => m[0] !== MK.box || m[1] !== o.x || m[2] !== o.z); if (this.marks.length !== n) { this.push(); this.g.dirty = true; } }
  save(): object { return { docs: this.docs, marks: this.marks }; }
  load(d: { docs?: StoryS['docs']; marks?: StoryS['marks'] }): void { this.docs = d.docs ?? []; this.marks = d.marks ?? []; this.late(); }
}
