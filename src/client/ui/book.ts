/** สมุดสถิติ: แถบสรุปตอนเช้า ใบสรุปของแต่ละเช้า ตารางของทุกคน และฉายาที่โชว์ใต้ชื่อ */
import { RECS, REC_KEYS, STATS, STAT_KEYS, far, hours, nice, show, titleOf, whyOf, type BookS, type Count, type MornP, type MornS, type Stat } from '../../shared/book';
import type { S2C } from '../../shared/net';
import { ui } from '../icons';
import type { App } from '../main';
import { cls, el, esc, put } from './dom';

/** คอลัมน์ในตาราง: ชื่อ หน่วย ค่า และตัวเลขที่โชว์ */
interface Col { n: string; u: string; v: (c: Count) => number; t: (n: number) => string }
const add = (c: Count, ...k: Stat[]): number => k.reduce((a, q) => a + (c[q] ?? 0), 0), one = (n: number): string => (n < 9.95 ? n.toFixed(1) : nice(n));
const N = (n: string, u: string, ...k: Stat[]): Col => ({ n, u, v: c => add(c, ...k), t: nice }), KM = (n: string, k: Stat): Col => ({ n, u: 'กม.', v: c => add(c, k) / 1000, t: one }), HR = (n: string, k: Stat): Col => ({ n, u: 'ชม.', v: c => add(c, k), t: one });
const TABLE: [string, Col[]][] = [
  ['สู้', [N('ซอมบี้', 'ตัว', 'kill'), N('ประชิด', 'ตัว', 'melee', 'fist', 'stomp', 'push'), N('ปืน', 'ตัว', 'gun', 'sling'), { n: 'แม่น', u: '%', v: c => (c.shot ? (c.hit ?? 0) / c.shot * 100 : 0), t: nice }, N('ไฟ กับดัก', 'ตัว', 'fire', 'trap')]],
  ['รอด', [N('ตาย', 'ครั้ง', 'death'), N('ล้ม', 'ครั้ง', 'down'), N('โดนกัด', 'แผล', 'bite'), N('ช่วยเพื่อน', 'ครั้ง', 'rev', 'heal'), HR('รอดนานสุด', 'life')]],
  ['เดินทาง', [KM('เดิน', 'walk'), KM('วิ่ง', 'run'), KM('ขับรถ', 'drive'), KM('นั่งรถ', 'ride'), HR('นอกเมือง', 'away')]],
  ['กินอยู่', [N('ค้นของ', 'อย่าง', 'loot'), N('กิน', 'ครั้ง', 'eat'), N('ดื่ม', 'ครั้ง', 'drink'), HR('นอน', 'sleep'), { n: 'คุยไมค์', u: 'นาที', v: c => (c.talk ?? 0) / 60, t: one }]],
  ['ฐาน', [HR('เฝ้าฐาน', 'home'), N('สร้าง', 'ชิ้น', 'build'), N('ตอกไม้', 'แผ่น', 'plank'), N('จดหมาย', 'ฉบับ', 'letter'), N('พาคนกลับ', 'คน', 'saved')]],
  ['ยึดย่าน', [N('เผารัง', 'รัง', 'nest'), N('ตั้งด่าน', 'ทาง', 'gate'), N('ล้มฝูง', 'ฝูง', 'herd')]],
];
/** หัวข้อในหน้าของแต่ละคน เริ่มที่ตัวเลขนี้ */
const PART: Partial<Record<Stat, string>> = { kill: 'สู้', death: 'เอาตัวรอด', walk: 'เดินทาง', loot: 'กินอยู่', home: 'ฐานและเมือง', thug: 'โจรและหน้าน้ำ', nest: 'ยึดเมืองคืน', safe: 'ของดีในที่อันตราย' };
const sum = (m: MornS): number => add(m.g, 'kill', 'fire', 'trap'), amount = (k: Stat, n: number): string => (k === 'kill' ? `${nice(n)} ตัว` : k === 'loot' ? `${nice(n)} อย่าง` : show(k, n));

export class BookUi {
  /** เช้าล่าสุด */ last?: MornS; /** หน้าที่เปิดอยู่: list ตาราง, m3 ใบสรุปวันที่ 3, p2 ตัวเลขของคนที่ 2 */ view = 'list';
  private data?: BookS; private old?: MornS[]; private all = false; private tab = 0; private by = 0; private ask = 0;
  private tip?: HTMLElement; private due?: MornS; private left = 0; private calm = 0; private late = 0; private t = 0;
  constructor(private app: App) {}
  /** เข้าเมืองใหม่หรือต่อกลับมา เซิร์ฟเวอร์จะส่งของล่าสุดมาให้เอง */
  reset(): void { this.last = this.data = this.old = this.due = undefined; this.view = 'list'; this.ask = 0; this.hide(); }
  msg(m: Extract<S2C, { k: 'morn' | 'book' }>): void {
    if (m.k === 'book') { this.data = m.b; if (m.b.old) this.old = m.b.old; }
    else { this.last = m.m; if (this.old && !this.old.some(o => o.d === m.m.d)) this.old = [...this.old, m.m].slice(-10); if (!m.old) { this.due = m.m; this.left = 14; this.late = 240; this.calm = 0; this.ask = 0; } }
    if (this.app.panels.cur) this.app.panels.dirty();
  }
  /** ฉายาล่าสุดใต้ชื่อในรายชื่อ */
  tag(id: number): string { const p = this.last?.ps.find(q => q.id === id), t = p ? titleOf(p.t) : ''; return t ? `<small class="tt">“${t}”</small>` : ''; }
  /** หน้าจบเกมรู้แค่ชื่อ */
  tagOf(name: string): string { const l = this.last?.ps.filter(p => p.n === name) ?? []; return l.length === 1 ? this.tag(l[0].id) : ''; }

  // ───────── แถบตอนเช้า ─────────
  /** ขึ้นเฉพาะตอนว่าง: มีซอมบี้ตามอยู่ เปิดหน้าต่างอื่นค้างไว้ หรือมีข้อความใหญ่ ก็รอก่อน แล้วหายไปเอง */
  frame(dt: number): void {
    const { app } = this; if (app.panels.cur === 'book') { this.ask -= dt; if (this.ask <= 0 && this.view[0] !== 'm') { this.ask = 8; app.sim.cmd(this.old ? { k: 'book' } : { k: 'book', o: 1 }); } } else this.ask = 0;
    const m = this.due; if (!m || (this.t -= dt) > 0) return; const step = .15 - this.t; this.t = .15; this.late -= step; const on = !!this.tip?.classList.contains('on'), busy = app.sim.dead || !!app.panels.cur || !!app.menu.page || app.hud.threat() >= 1 || !!app.hud.root.querySelector('.big.on');
    if (busy) { this.calm = 0; if (on) { this.left = Math.max(5, this.left); this.hide(); } if (this.late < 0) this.due = undefined; return; }
    this.calm += step; if (on) { this.left -= step; if (this.left <= 0) { this.due = undefined; this.hide(); } } else if (this.calm > 1.2) this.banner(m);
  }
  private banner(m: MornS): void {
    const { app } = this, me = m.ps.find(p => p.id === app.sim.id), b = this.tip ??= app.hud.root.appendChild(el('button', 'morn')); b.dataset.a = 'book'; const n = sum(m);
    put(b, `${ui('sun')}<span><small>สรุปวันที่ ${m.d}${n ? `<i> · ซอมบี้ ${nice(n)} ตัว</i>` : ''}</small><b>${me ? titleOf(me.t) : 'ใครได้ฉายาอะไรบ้าง'}</b></span><em><i>เปิดดู</i>${ui('back')}</em>`); cls(b, 'on', true); cls(app.hud.root, 'mo', true); app.snd.play('gong', .3);
  }
  private hide(): void { if (this.tip) cls(this.tip, 'on', false); cls(this.app.hud.root, 'mo', false); }
  /** แตะแถบตอนเช้า เปิดใบสรุปล่าสุด */
  open(): void { const m = this.due ?? this.last; this.due = undefined; this.hide(); this.view = m ? 'm' + m.d : 'list'; if (this.app.panels.cur !== 'book') this.app.panels.open('book'); }

  // ───────── หน้าในสมุด ─────────
  page(): string {
    const v = this.view, n = +v.slice(1), m = v[0] === 'm' ? [...(this.old ?? []), ...(this.last ? [this.last] : [])].find(o => o.d === n) : undefined; if (m) return this.card(m); return v[0] === 'p' && this.data ? this.person(n) : this.list();
  }
  private name(id: number): string { return esc(this.app.sim.pubs.get(id)?.name ?? this.last?.ps.find(p => p.id === id)?.n ?? 'ผู้รอดชีวิต'); }
  private card(m: MornS): string {
    const me = this.app.sim.id, L = [...m.ps].sort((a, b) => +(b.id === me) - +(a.id === me) || b.c[0] - a.c[0] || a.id - b.id), top = [0, 1, 2, 3].map(i => Math.max(0, ...m.ps.map(p => p.c[i] ?? 0))), many = m.ps.length > 1, who = (i: number): MornP | undefined => (many && top[i] ? L.find(p => p.c[i] === top[i]) : undefined), n = sum(m), g = m.g;
    const it = (ic: string, t: string): string => `<li>${ui(ic)}${t}</li>`, k = who(0), d = who(1), best = [k ? `จัดการมากสุด ${esc(k.n)} ${nice(top[0])} ตัว` : '', d ? `ตายบ่อยสุด ${esc(d.n)} ${nice(top[1])} ครั้ง` : ''].filter(Boolean).join(' · '), num = (p: MornP, i: number, t: string): string => `<i class="${many && top[i] && p.c[i] === top[i] ? 'mx' : ''}">${t}</i>`;
    return `<header class="hd rd"><button class="mini" data-bk="list">${ui('back')}สมุดสถิติ</button></header><div class="scroll read"><article class="paper bkm"><time>เช้าวันที่ ${m.d + 1}</time><h3>สรุปวันที่ ${m.d}</h3><ul class="g">${it('skull', n ? `จัดการซอมบี้ ${nice(n)} ตัว` : 'ไม่ได้จัดการซอมบี้เลย')}${it('body', g.death ? `ตาย ${nice(g.death)} ครั้ง` : many ? 'ไม่มีใครตาย' : 'ไม่ตายเลย')}${g.letter ? it('letter', `เจอจดหมาย ${g.letter} ฉบับ`) : ''}${g.saved ? it('folk', `พาคนกลับฐาน ${g.saved} คน`) : ''}${g.thug ? it('shield', `จัดการโจร ${g.thug} คน`) : ''}${m.sg ? it('shield', 'ผ่านคืนบุกใหญ่มาได้') : ''}</ul>${best ? `<p class="g2">${best}</p>` : ''}<ul class="bkw">${L.map(p => `<li class="${p.id === me ? 'me' : ''}"><b>${esc(p.n)}</b><strong>${titleOf(p.t) || 'ผู้รอดชีวิต'}</strong><p>${whyOf(p.t, p.v)}</p><span>${num(p, 0, `ซอมบี้ ${nice(p.c[0])}`)}${num(p, 1, `ตาย ${nice(p.c[1])}`)}${num(p, 2, `ค้น ${nice(p.c[2])}`)}${num(p, 3, `เดิน ${far(p.c[3])}`)}</span></li>`).join('')}</ul></article></div>`;
  }
  private list(): string {
    const D = this.data, seg = `<span class="seg">${[['วันนี้', false], ['ทั้งหมด', true]].map(([n, a]) => `<button data-bk="${a ? 'all' : 'now'}" class="${this.all === a ? 'act' : ''}">${n}</button>`).join('')}</span>`, head = `<header class="hd rd bkh"><button class="mini" data-tab="team">${ui('back')}ทีม</button><b>สมุดสถิติ</b>${seg}</header>`; if (!D) return `${head}<p class="none">กำลังเปิดสมุด…</p>`;
    const cols = TABLE[this.tab][1], src = new Map(this.all ? D.all : D.now), pubs = [...this.app.sim.pubs.values()].filter(p => src.has(p.id) || p.on || p.id === this.app.sim.id), rows = pubs.map(p => ({ p, v: cols.map(c => c.v(src.get(p.id) ?? {})) })).sort((a, b) => b.v[this.by] - a.v[this.by] || a.p.id - b.p.id), best = cols.map((_, i) => Math.max(...rows.map(r => r.v[i])));
    const table = `<div class="seg bkg">${TABLE.map(([n], i) => `<button data-bk="g${i}" class="${i === this.tab ? 'act' : ''}">${n}</button>`).join('')}</div><div class="bkt"><div class="h"><span>${this.all ? 'ตั้งแต่วันแรก' : `วันที่ ${D.d} ถึงตอนนี้`}</span>${cols.map((c, i) => `<button data-bk="s${i}" class="${i === this.by ? 'act' : ''}"><b>${c.n}</b><small>${c.u}</small></button>`).join('')}</div>${rows.map(({ p, v }) => `<button class="r${p.id === this.app.sim.id ? ' me' : ''}" data-bk="p${p.id}"><span>${esc(p.name)}</span>${v.map((n, i) => `<i class="${n > 0 ? (rows.length > 1 && cols[i].t(n) === cols[i].t(best[i]) ? 'mx' : '') : 'nil'}">${n > 0 ? cols[i].t(n) : '–'}</i>`).join('')}</button>`).join('')}</div>`;
    const rec = REC_KEYS.flatMap(k => { const r = D.rec[k]; return r && (k !== 'life' || r[0] >= 1) ? [`<li><span>${RECS[k][0]}</span><b>${r[1] ? `${esc(r[1])} · ` : ''}${amount(RECS[k][1], r[0])} · วันที่ ${r[2]}</b></li>`] : []; }), old = [...(this.old ?? [])].reverse(), mine = (m: MornS): string => { const p = m.ps.find(q => q.id === this.app.sim.id); return p ? `คุณคือ “${titleOf(p.t)}”` : 'วันนั้นคุณไม่ได้เข้ามา'; };
    return `${head}<div class="scroll bkl">${table}<div class="bk2"><section>${rec.length ? `<h4>สถิติของห้อง</h4><ul class="bkr">${rec.join('')}</ul>` : ''}</section><section><h4>เช้าที่ผ่านมา</h4>${old.map(m => `<button class="dc" data-bk="m${m.d}">${ui('sun')}<span><b>วันที่ ${m.d}${sum(m) ? `<i>ซอมบี้ ${nice(sum(m))} ตัว</i>` : ''}</b><small>${mine(m)}</small></span></button>`).join('') || '<p class="none">สรุปครั้งแรกมาตอนหกโมงเช้า พร้อมฉายาของทุกคน</p>'}</section></div></div>`;
  }
  private person(id: number): string {
    const D = this.data!, a = new Map(D.now).get(id) ?? {}, b = new Map(D.all).get(id) ?? {}, p = this.last?.ps.find(q => q.id === id), box: string[] = []; let li: string[] = [], at = ''; const flush = (): void => { if (li.length) box.push(`<section><h4>${at}</h4><ul>${li.join('')}</ul></section>`); li = []; };
    for (const k of STAT_KEYS) { if (PART[k]) { flush(); at = PART[k]!; } if (a[k] || b[k]) li.push(`<li><span>${STATS[k][0]}</span><i>${a[k] ? this.cell(k, a[k]!) : '–'}</i><b>${b[k] ? this.cell(k, b[k]!) : '–'}</b></li>`); } flush();
    return `<header class="hd rd bkh"><button class="mini" data-bk="list">${ui('back')}ทุกคน</button><b>${this.name(id)}</b></header><div class="scroll bkp">${p ? `<p class="bkn"><strong>${titleOf(p.t)}</strong>${whyOf(p.t, p.v)}</p>` : ''}<div class="lg"><i>วันนี้</i><b>ทั้งหมด</b></div><div class="sec">${box.join('') || '<p class="none">ยังไม่มีอะไรให้จด</p>'}</div></div>`;
  }
  private cell(k: Stat, n: number): string { const u = STATS[k][1]; return u === 'm' ? far(n) : u === 's' ? (n < 90 ? `${Math.round(n)} วิ` : `${nice(n / 60)} นาที`) : u === 'h' ? (n < 1 ? hours(n) : `${one(n)} ชม.`) : nice(n); }
  /** ปุ่มในสมุด คืน true เมื่อต้องวาดใหม่ */
  click(g: HTMLElement): boolean {
    const k = g.closest<HTMLElement>('[data-bk]')?.dataset.bk; if (!k) return false; const n = +k.slice(1); if (k === 'now' || k === 'all') this.all = k === 'all'; else if (k === 'list') { this.view = 'list'; this.ask = 0; } else if (k[0] === 'g') { this.tab = n; this.by = 0; } else if (k[0] === 's') this.by = n; else this.view = k; this.app.snd.play(k === 'list' || k[0] === 'm' || k[0] === 'p' ? 'page' : 'tap', .3); return true;
  }
}
