/** บ้านของเรา (ฝั่งหน้าจอ): ย้าย ยกมาวาง ปูพื้น มุงหลังคา ทาสี เขียนป้าย และย้อนกลับ */
import { MAP } from '../shared/const';
import { OBJS, OT, footprint } from '../shared/defs';
import { BRUSH, COLORS, HOLD, NOTE_LEN, WRITES, asBuild, isFurn, layWhy, layerOf, nameOf, paintAt, tileOf, tileWhy } from '../shared/home';
import { def, type Item, T } from '../shared/items';
import type { Build } from '../shared/recipes';
import { buildWhy } from '../shared/state';
import { edgeKey, idx, inMap, type World } from '../shared/world';
import { item, ui } from './icons';
import type { App, Placing } from './main';
import type { Target } from './near';
import { pic } from './pics';
import { Marks } from './render/home';
import { $, el, esc } from './ui/dom';
import type { Sim } from './world';

/** ชื่อของเครื่องเรือนที่ยกมา และของที่ทำได้แค่ย้าย ขึ้นปุ่มเมื่ออยู่ตรงหน้าเท่านั้น จะได้ไม่บังปุ่มอื่น ของที่เดินทับหรือลอดได้ (พรม ซุ้ม ไฟราว) ต้องแตะที่ตัวมันเอง */
export function tidy(s: Sim, out: Target[]): void { for (const t of out) if (t.kind === 'item') { const i = s.items.get(t.id); if (i?.o) { t.n = nameOf(i); t.ops[0].n = 'หยิบ' + t.n; } } else if (t.kind === 'obj' && t.ops[0]?.op === 'mv') { const k = s.w.objs.get(t.id)!.t; if (OBJS[k].solid || layerOf(k) === 2) t.score -= .9; } }
const SIZE = ['1 ช่อง', '2×2 ช่อง', '3×3 ช่อง', 'เต็มห้อง'], UNDO = 85_000, SEE = 6.5;

export class HomeUi {
  /** สีที่เลือกค้างไว้ -1 = สีเดิมของบ้าน */ private c = 7; private box?: HTMLElement; private tags = new Map<number, HTMLElement>(); private marks?: Marks; private from?: unknown; private memo = ''; private made = -1e9; private seen: number[] = []; private seenT = 0;
  constructor(private app: App) { $('#ui').addEventListener('click', e => { const q = (e.target as HTMLElement).closest<HTMLElement>('[data-hm]'); if (q) this.press('hm:' + q.dataset.hm!); }); }

  // ───────── เริ่มงาน ─────────
  /** ปุ่มบนของที่เริ่มจากหน้าจอ คืน true ถ้าจัดการแล้ว */
  tap(t: Target, op: string): boolean {
    if (t.kind !== 'obj' || (op !== 'mv' && op !== 'note')) return false; const { app } = this, o = app.sim.w.objs.get(t.id); if (!o) return true; app.snd.play('tap', .35); if (op === 'note') this.ask(o.id); else this.start(o.t, 'ย้าย', { mv: o.id, v: o.v, r: o.r }); return true;
  }
  private start(t: number, n: string, x: Partial<Placing> & { r: number }): void { const { app } = this; if (app.sim.up) { app.hud.say('ลงจากหอคอยก่อน', 'warn'); return; } app.panels.close(); app.placing = { b: { ...asBuild(t), n: n + OBJS[t].n }, at: null, x: 0, z: 0, e: 0, why: '', ...x }; }
  /** ปุ่ม "วางลง" ในกระเป๋า */
  setBtn(i: Item): string { return `<button class="pri" data-hm="put${i.u}">วางลง</button>`; }
  /** รูปในกระเป๋า: เครื่องเรือนที่ยกมาใช้รูปของตัวมันเอง */
  face(i: Item): string { return (i.o && pic(this.app.view?.r, OBJS[i.o[0]]?.id ?? '').replace('"ob"', '"it ob"')) || item(i.t); }
  /** รูปในหน้าก่อสร้าง */
  pic(b: Build): string { return b.ic[0] === '@' ? '' : pic(this.app.view?.r, b.on === 'obj' ? b.out : b.id); }
  undoBtn(): string { return performance.now() - this.made < UNDO ? `<button class="mini" data-hm="undo">${ui('back')}<b>เลิกทำชิ้นล่าสุด</b></button>` : ''; }
  press(a: string): boolean {
    if (!a.startsWith('hm:')) return false; const { app } = this, q = a.slice(3); app.snd.play('tap', .3);
    if (q === 'undo') { app.sim.cmd({ k: 'undo' }); this.made = -1e9; app.panels.dirty(); } else if (q[0] === 'c') this.c = +q.slice(1); else if (q.startsWith('put')) { const i = app.sim.inv.find(k => k.u === +q.slice(3)); if (i && isFurn(i)) this.start(i.o![0], 'วาง', { u: i.u, v: i.o![1], r: 0 }); } return true;
  }

  // ───────── ภาพร่างก่อนลงมือ ─────────
  private get paper(): Marks { const s = this.app.scene!; if (!this.marks || this.from !== s) { this.from = s; this.marks = new Marks(s.root); } return this.marks; }
  hide(): void { this.marks?.hide(); }
  /** คืน true ถ้าวาดเอง (ย้าย วางลง ปูพื้น มุงหลังคา ทาสี) */
  ghost(p: Placing, x: number, z: number): boolean {
    const { app } = this, s = app.sim, w = s.w, on = p.b.on, now = performance.now(); if (on === 'edge') return false;
    if (on === 'tile' || on === 'paint') {
      app.scene!.ghost(null); const tx = Math.floor(x), tz = Math.floor(z), k = `${p.b.id},${p.r},${x.toFixed(1)},${z.toFixed(1)},${s.x.toFixed(1)},${s.z.toFixed(1)},${w.rev},${s.inv.length},${Math.floor(now / 300)}`; if (k !== this.memo) {
        this.memo = k; if (on === 'tile') { const q = tileWhy(s, s.actor, p.b, tx, tz, p.r, s.x, s.z), n = BRUSH[p.r & 3] || 1, o = (n - 1) >> 1; p.x = tx; p.z = tz; p.why = q.why; p.l = q.l; if (q.why) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (inMap(tx - o + i, tz - o + j)) p.l.push(idx(tx - o + i, tz - o + j)); }
        else { let d = 2.6; p.e = -1; p.why = 'แตะผนังที่จะทา'; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) for (const west of [false, true]) { if (!inMap(tx + i, tz + j)) continue; const e = edgeKey(tx + i, tz + j, west); if (!w.getK(e)) continue; const [mx, mz] = w.edgeMid(e), q = Math.hypot(mx - x, mz - z); if (q < d && w.reachEdge(e, s.x, s.z) && !paintAt(w, e, s.x, s.z, true).why) { d = q; p.e = e; } } const a = p.e < 0 ? undefined : paintAt(w, p.e, s.x, s.z, !!(p.r & 1)); p.v = a?.b === undefined ? undefined : a.inn ? 1 : 0; if (a && !a.why) { p.why = ''; p.l = a.e ?? this.front(w, a.b!, p.e); } else p.l = []; }
      }
      const M = this.paper; if (on === 'tile') M.tiles(w, p.l ?? [], !p.why); else M.edges(w, p.l ?? [], !p.why, this.c < 0 ? 0xffffff : COLORS[this.c][1]); if (p.done && p.why.startsWith('วัสดุ')) app.press('unplace'); return true;
    }
    const t = p.mv || p.u ? OT(p.b.out) : -1; if (layerOf(OT(p.b.out)) === 2) this.turn(p, x, z); if (t < 0) return false;
    const [fw, fd] = footprint(OBJS[t], p.r), o = p.mv ? w.objs.get(p.mv) : undefined; if (p.mv ? !o : !s.inv.some(i => i.u === p.u)) { app.press('unplace'); return true; } p.x = Math.floor(x - (fw - 1) / 2); p.z = Math.floor(z - (fd - 1) / 2);
    HOLD.id = p.mv ?? 0; try { p.why = o && w.objDist(o, s.x, s.z) > 3.2 ? 'ไกลของที่จะย้ายเกินไป' : buildWhy(s, s.actor, p.b, p.x, p.z, p.r, 0, s.x, s.z); } finally { HOLD.id = 0; } app.scene!.ghost({ id: OBJS[t].id, edge: false, h: 0, x: p.x + fw / 2, z: p.z + fd / 2, w: fw, d: fd, r: p.r, west: false, ok: !p.why }); return true;
  }
  /** ผนังด้านเดียวกับที่แตะ ใช้โชว์ว่าจะทาหลังไหน */
  private front(w: World, b: number, e: number): number[] { const B = w.buildings[b], i = e >> 1, x = i % MAP, z = (i / MAP) | 0, out: number[] = []; if (e & 1) { for (let q = B.z; q < B.z + B.d; q++) if (w.getK(edgeKey(x, q, true))) out.push(edgeKey(x, q, true)); } else for (let c = B.x; c < B.x + B.w; c++) if (w.getK(edgeKey(c, z, false))) out.push(edgeKey(c, z, false)); return out; }
  /** ของแขวนผนังหันหลังชนผนังให้เอง กดหมุนเพื่อเลือกผนังด้านอื่น */
  private turn(p: Placing, x: number, z: number): void { const w = this.app.sim.w, t = OT(p.b.out), a = Math.floor(x), b = Math.floor(z); if (!inMap(a, b)) return; for (let i = 0; i < 4; i++) if (!layWhy(w, t, a, b, (p.r + i) & 3)) { p.r = (p.r + i) & 3; return; } }
  /** ส่งคำสั่ง คืน true ถ้าไม่ใช่การสร้างแบบปกติ */
  send(p: Placing): boolean {
    const { app } = this, s = app.sim; if (!p.mv && !p.u) this.made = performance.now(); if (p.mv) s.cmd({ k: 'mv', id: p.mv, x: p.x, z: p.z, r: p.r }); else if (p.u) s.cmd({ k: 'setf', u: p.u, x: p.x, z: p.z, r: p.r }); else if (p.b.on === 'paint') { s.cmd({ k: 'build', id: 'paint', e: p.e, c: this.c, r: p.r & 1 }); this.made = -1e9; } else return false;
    app.snd.play('ok', .3); if (p.mv || p.u) { app.placing = null; app.scene!.ghost(null); } return true;
  }
  /** แถบปุ่มของงานปูพื้น มุงหลังคา ทาสี */
  bar(p: Placing): string {
    const { app } = this, on = p.b.on, no = `<button data-a="unplace">${ui('x')}<b>${p.done ? 'เสร็จแล้ว' : 'ยกเลิก'}</b></button>`, go = (n: string): string => `<button class="go${p.why ? ' no' : ''}" data-a="place">${ui('check')}<b>${n}</b></button>`, top = (t: string, x = ''): string => `<div class="pl"><b>${esc(p.b.n)}</b><small class="${p.why ? 'bad' : ''}">${esc(p.why || t)}</small>${x}</div>`;
    if (on === 'tile') { const n = p.l?.length ?? 0, k = tileOf(p.b), free = app.sim.opt.free; return top(`${n} ช่อง${free || !p.b.need.length ? '' : ' ใช้' + p.b.need.map(([i, c]) => def(T(i)).n + ' ' + c * n).join(' ')}`) + '<span class="rw">' + no + `<button data-a="rot">${ui('full')}<b>${SIZE[p.r & 3]}</b></button>` + go(k.k <= 0 ? 'รื้อ' : k.roof ? 'มุง' : 'ปู') + '</span>'; }
    if (on === 'paint') return top(p.v === undefined ? (p.r & 1 ? 'ผนังแผ่นเดียว' : 'ผนังทั้งแนว') : p.v ? 'ข้างในทั้งหลัง' : 'ข้างนอกทั้งหลัง', `<span class="cws">${COLORS.map(([n, c], i) => `<button class="cw${i === this.c ? ' act' : ''}" data-a="hm:c${i}" style="background:#${c.toString(16).padStart(6, '0')}" aria-label="${n}"></button>`).join('')}<button class="cw un${this.c < 0 ? ' act' : ''}" data-a="hm:c-1" aria-label="สีเดิม">${ui('back')}</button></span>`) + '<span class="rw">' + no + (p.v === undefined ? `<button data-a="rot">${ui('full')}<b>${p.r & 1 ? 'แผ่นเดียว' : 'ทั้งแนว'}</b></button>` : '') + go('ทา') + '</span>';
    return '';
  }

  // ───────── ป้ายเขียนเอง ─────────
  private ask(id: number): void {
    const { app } = this, w = app.sim.w, o = w.objs.get(id)!; this.box?.remove(); const b = (this.box = el('form', 'ask', `<b>${OBJS[o.t].id === 'nboard' ? 'ข้อความบนกระดาน' : 'ข้อความบนป้าย'}</b><input maxlength="${NOTE_LEN}" value="${esc(w.notes.get(id) ?? '')}" placeholder="ไม่เกิน ${NOTE_LEN} ตัวอักษร" enterkeyhint="done" autocomplete="off"><div><button type="button">ยกเลิก</button><button class="go">เขียน</button></div>`)), i = $<HTMLInputElement>('input', b), end = (): void => { i.blur(); b.remove(); if (this.box === b) this.box = undefined; };
    b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('submit', e => { e.preventDefault(); app.sim.cmd({ k: 'note', id, t: i.value.trim() }); app.snd.play('ok', .3); end(); }); $('button', b).addEventListener('click', end); i.addEventListener('keydown', e => { if (e.key === 'Escape') end(); }); $('#ui').append(b); app.input.clear(); i.focus(); i.select();
  }
  /** ข้อความของป้ายที่อยู่ใกล้ ลอยเหนือป้ายให้อ่านออกทุกระยะซูม */
  frame(dt: number): void {
    const { app } = this, s = app.sim, w = s.w, v = app.view!; if (!app.placing) this.hide(); if (this.box && (s.dead || s.down)) { this.box.remove(); this.box = undefined; } this.seenT -= dt; if (this.seenT <= 0) { this.seenT = .4; this.seen = []; if (w.notes.size && s.on && !app.panels.cur) for (const id of w.notes.keys()) { const o = w.objs.get(id); if (!o || !WRITES.has(OBJS[o.t].id)) continue; const [x, z] = w.objCenter(o); if (Math.hypot(x - s.x, z - s.z) < SEE && w.los(s.x, s.z, x, z)) this.seen.push(id); } this.seen.length = Math.min(4, this.seen.length); }
    for (const [id, e] of this.tags) if (!this.seen.includes(id) || !w.notes.has(id)) { e.remove(); this.tags.delete(id); }
    for (const id of this.seen) { const o = w.objs.get(id), t = w.notes.get(id); if (!o || !t) continue; let e = this.tags.get(id); if (!e) { e = el('div', 'tag'); $('.world', app.hud.root).append(e); this.tags.set(id, e); } if (e.textContent !== t) e.textContent = t; const [cx, cz] = w.objCenter(o), [x, y, ok] = v.project(cx, w.groundY(cx, cz) + (OBJS[o.t].id === 'nboard' ? 1.95 : 1.65), cz); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; e.style.opacity = ok ? '1' : '0'; }
  }
}
