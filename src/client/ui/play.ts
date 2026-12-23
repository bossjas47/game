/** กิจกรรมกับเพื่อนฝั่งเครื่องเรา: หน้าเลือกกิจกรรม กล่องรับคำท้า แถบแรงตอนประลอง อันดับตอนแข่ง และเพลงจากลำโพง */
import { ACT, FL, angDiff, angTo } from '../../shared/const';
import { OT } from '../../shared/defs';
import { count } from '../../shared/inv';
import { T } from '../../shared/items';
import { PF } from '../../shared/net';
import type { Op } from '../../shared/state';
import { BALL, BALLS, DUEL_R, JOIN_R, KICK_R, RACE_N, lap, score, type DuelS, type RaceS } from '../../shared/play';
import { NPC0 } from '../../shared/story';
import { ZT } from '../../shared/zombies';
import { idx, inMap, type World } from '../../shared/world';
import { item, ui } from '../icons';
import type { App } from '../main';
import type { Target } from '../near';
import type { RP, RZ, Sim } from '../world';
import { cls, el, esc, put } from './dom';

const SPOT = OT('kickoff'), ROAD = new Set<number>([FL.asphalt, FL.dirt, FL.concrete, FL.gravel, FL.sidewalk]), RI = ['run', 'car', 'boat'];
const far = (s: Sim, q: { x: number; z: number }): number => Math.hypot(q.x - s.x, q.z - s.z), mtr = (d: number): string => (d < 950 ? `${Math.round(d / 5) * 5} ม.` : `${(d / 1000).toFixed(1)} กม.`);
/** ลูกบอลใช้ช่องเดียวกับสัตว์: เอาปุ่มจับสัตว์ออก ใส่ปุ่มเตะแทน */
export function funTarget(s: Sim, out: Target[]): void {
  for (let i = out.length; i--;) { const t = out[i]; if (t.kind === 'beast' && t.id >= BALL) out.splice(i, 1); else if (t.kind === 'obj' && s.w.objs.get(t.id)?.t === SPOT && far(s, t) > KICK_R && [...s.beasts.values()].some(b => b.id >= BALL && Math.hypot(b.x - t.x, b.z - t.z) < 1)) out.splice(i, 1); /* บอลอยู่ที่จุดเขี่ยแล้ว ไม่ต้องขึ้นปุ่มเรียกกลับ */ } const kick: Op = { op: 'kick', n: 'เตะบอล', t: 0, ok: true }; for (let i = 0; i < BALLS; i++) { const b = s.beasts.get(BALL + i); if (b && far(s, b) < KICK_R + .3 && !s.up && !s.car) out.push({ kind: 'beast', id: b.id, n: 'ลูกบอล', x: b.x, y: .5, z: b.z, d: far(s, b), ops: [kick], score: far(s, b) - 3 }); }
}
export function funMarks(s: Sim, L: (x: number, z: number, k: string, n: string) => void): void { const r = s.fun.r; if (r && r.st < 3) { L(r.x, r.z, 'pl fin', `${ui('flag')}เส้นชัย`); if (r.st === 0) L(r.sx, r.sz, 'pl fin', `${ui('run')}จุดเริ่ม`); } }
/** จุดจบที่ไปถึงได้ใกล้สถานที่นั้น: วิ่ง = ที่โล่งนอกอาคาร รถ = บนถนน เรือ = ในน้ำ */
function finish(w: World, x: number, z: number, k: number): [number, number] | null {
  const ok = (a: number, b: number): boolean => { if (!inMap(a, b)) return false; const i = idx(a, b), f = w.floor[i]; if (k === 2) return f === FL.water; if (w.block[i] || w.post[i] || w.bld[i] || f === FL.water || f === FL.paddy) return false; return k ? ROAD.has(f) : true; }, free = (a: number, b: number): boolean => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!ok(a + i, b + j)) return false; return true; }, X = Math.floor(x), Z = Math.floor(z);
  for (let r = 0; r < (k === 2 ? 34 : 26); r++) for (let i = -r; i <= r; i++) for (const [a, b] of [[X + i, Z + r], [X + i, Z - r], [X + r, Z + i], [X - r, Z + i]]) if (free(a, b)) return [a + .5, b + .5]; return null;
}

export class FunUi {
  view = ''; private kind = 0; private box: HTMLElement; private songs: { id: number; x: number; z: number; t: number }[] = []; private t = 0; private cd = 0; private seen = 0; private tall = ''; /** หมุดที่ปักล่าสุด จำไว้เผื่อเอาไปตั้งเป็นเส้นชัย (หมุดบนจอหายเร็ว) */ private pin: { x: number; z: number; t: number } | null = null; /** บอลขยับครั้งล่าสุดเมื่อไร สนามที่ไม่มีใครเตะไม่ต้องโชว์คะแนนค้างไว้ */ private live = -99; private roll = new Map<number, [number, number]>();
  constructor(private app: App) { this.box = el('div', 'fun'); }
  /** ปุ่มในหน้าทีม */
  card(): string { return `<button class="dc bkb" data-tab="play">${ui('ball')}<span><b>กิจกรรม</b><small>ประลอง แข่งความเร็ว เตะบอล เปิดเพลง จุดพลุ</small></span></button>`; }
  msg(): void { const p = this.app.panels; if (p.cur === 'play' || p.cur === 'map') p.dirty(); }
  press(a: string): void { const [, o, id] = a.split(':'); this.app.snd.play('tap', .4); this.app.sim.cmd({ k: 'fun', o, ...(id ? { id: +id } : {}) }); }
  private name(id: number): string { return id === this.app.sim.id ? 'คุณ' : esc(this.app.sim.pubs.get(id)?.name ?? 'เพื่อน'); }
  /** การประลองของเรา */
  private get mine(): DuelS | undefined { const s = this.app.sim; return s.fun.d.find(d => d.st > 0 && (d.a === s.id || d.b === s.id)); }
  /** คู่ประลองเป็นเป้าให้ปุ่มโจมตีหันไปหาเอง */
  rival(R: number): RZ | undefined { const s = this.app.sim, d = this.mine; if (!d || d.st !== 2) return undefined; const r: RP | undefined = s.pls.get(d.a === s.id ? d.b : d.a); return r && far(s, r) < R + 1 ? ({ x: r.x, z: r.z, st: ZT.run, s: { kind: 0 } }) as unknown as RZ : undefined; }
  /** ห้องที่ทำร้ายกันเองได้: ไม่มีซอมบี้ให้ตีแล้วค่อยหันหาคนที่อยู่ตรงหน้า */
  foe(R: number): RZ | undefined { const s = this.app.sim; if (!s.opt.pvp) return undefined; let best: RP | undefined; for (const r of s.pls.values()) if (r.id !== s.id && r.id < NPC0 && !(r.s.fl & (PF.dead | PF.down)) && far(s, r) < Math.min(R + .4, best ? far(s, best) : 1e9) && Math.abs(angDiff(s.a, angTo(r.x - s.x, r.z - s.z))) < 1.1) best = r; return best && ({ x: best.x, z: best.z, st: ZT.run, s: { kind: 0 } }) as unknown as RZ; }
  /** ป้ายชี้ทางไปเส้นชัยระหว่างแข่ง */
  way(): [string, string, number, number, string] | null { const s = this.app.sim, r = s.fun.r; return r && r.st < 3 && r.ps.some(p => p.id === s.id && !p.t && !p.out) ? ['fin', 'flag', r.x, r.z, 'เส้นชัย'] : null; }

  frame(dt: number): void {
    const { app } = this, s = app.sim; if (!this.box.isConnected) app.hud.root.append(this.box); this.t -= dt; if (this.t < 0) { this.t = 1; this.songs = []; for (let i = BALL; i < BALL + BALLS; i++) { const b = s.beasts.get(i), o = this.roll.get(i); if (!b) { this.roll.delete(i); continue; } if (o && Math.hypot(b.x - o[0], b.z - o[1]) > .2) this.live = s.now; this.roll.set(i, [b.x, b.z]); } const m = app.hud.pings.filter(q => q.t < 8).at(-1); if (m) this.pin = { x: m.x, z: m.z, t: s.now }; else if (this.pin && s.now - this.pin.t > 240) this.pin = null; for (const [id, o] of s.os) if (o.tune) { const q = s.w.objs.get(id); if (q) this.songs.push({ id, x: q.x + .5, z: q.z + .5, t: o.tune }); } if (app.scene) app.scene.toys.songs = this.songs; }
    for (const o of this.songs) app.snd.song(o.t - 1, 'spk' + o.id, o.x, o.z, .5, 48);
    const F = s.fun, ask = F.d.find(d => d.st === 0 && d.b === s.id), D = this.mine ?? F.d.find(d => d.st > 0 && [d.a, d.b].some(i => { const r = s.pls.get(i); return r && far(s, r) < 24; })), r = F.r && F.r.st > 0 && (F.r.ps.some(p => p.id === s.id) || F.r.st === 3) ? F.r : null, f = s.now - this.live < 25 ? F.f.find(q => q.g.length && far(s, q) < 26) : undefined; let h = ''; const at = D?.st === 1 && this.mine ? D.at : r?.st === 1 ? r.at : 0, n = at ? Math.ceil((at - s.server) / 1000) : 0;
    if (n > 0 && n < 5 && n !== this.cd) app.snd.play('tap', .7); else if (this.cd === 1 && n <= 0) app.snd.play('gong', .6); this.cd = Math.max(0, n); if (ask && ask.a !== this.seen) app.snd.play('msg', .5); this.seen = ask?.a ?? 0;
    if (ask && !this.mine) h += `<div class="fq"><p><b>${this.name(ask.a)}</b> ท้าประลอง</p><button class="go" data-a="fun:yes:${ask.a}">รับคำท้า</button><button data-a="fun:no:${ask.a}">ไม่เอา</button></div>`;
    if (D) { const bar = (id: number, q: number): string => `<div><b>${this.name(id)}</b><u style="--v:${q}%"></u></div>`; h += `<div class="fd">${bar(D.a, D.h[0])}<i>${D.st === 2 ? Math.max(0, Math.ceil((D.at - s.server) / 1000)) : 'VS'}</i>${bar(D.b, D.h[1])}</div>`; }
    if (r && r.st > 1) h += this.rank(r, true); if (f && !D && !r) h += `<div class="fs">${ui('ball')}${esc(score(f.g))}</div>`; if (n > 0 && n < 5) h += `<strong>${Math.min(3, n)}</strong>`; const on = !!h && !app.panels.cur && !s.dead; put(this.box, h); cls(this.box, 'on', on);
    // ข้อความแจ้งเตือนเลื่อนลงใต้กล่องของเรา จะได้ไม่ทับกัน
    const k = on ? `${n > 0 && n < 5}|${!!ask}|${!!D}|${r?.st ?? 0}|${r?.ps.length ?? 0}|${!!f}` : ''; if (k !== this.tall) { this.tall = k; app.hud.root.style.setProperty('--fh', on ? this.box.offsetHeight + 8 + 'px' : '0px'); }
  }
  private rank(r: RaceS, small: boolean): string { const L = [...r.ps].sort((a, b) => (a.out ? 2e9 : a.t ? a.t : 1e6 + a.d) - (b.out ? 2e9 : b.t ? b.t : 1e6 + b.d)), me = this.app.sim.id; return `<ol class="fr">${small && r.st === 2 ? `<li class="h">${ui(RI[r.k] === 'car' ? 'truck' : RI[r.k])}<span>${lap(Math.max(0, (this.app.sim.server - r.at) / 1000)).replace(/\.\d$/, '')}</span></li>` : ''}${L.slice(0, small ? 4 : 7).map((p, i) => `<li${p.id === me ? ' class="me"' : ''}><i>${p.out ? '–' : i + 1}</i><b>${esc(p.n)}</b><span>${p.out ? 'ออกแล้ว' : p.t ? lap(p.t) : r.st ? `อีก ${p.d} ม.` : 'พร้อม'}</span></li>`).join('')}</ol>`; }

  // ───────── หน้ากิจกรรม ─────────
  page(): string {
    const { app } = this, s = app.sim, F = s.fun, row = (ic: string, n: string, sub: string, btn: string, data: string, off = false, c = ''): string => `<li class="${c}">${ic}<span><b>${n}</b><small>${sub}</small></span>${btn ? `<button ${data}${off ? ' class="off"' : ''}><b>${btn}</b></button>` : ''}</li>`, sec = (ic: string, n: string, d: string, h: string): string => `<section><h4>${ui(ic)}${n}</h4><p>${d}</p>${h}</section>`;
    const mates = [...s.pls.values()].filter(p => p.id !== s.id && p.id < NPC0 && s.pubs.get(p.id)?.on && !(p.s.fl & PF.dead)).sort((a, b) => far(s, a) - far(s, b)), wins = new Map(F.w), my = this.mine, sent = F.d.find(d => d.st === 0 && d.a === s.id);
    const duel = my ? `<ul class="shl">${row(ui('duel'), 'กำลังประลอง', `กับ${this.name(my.a === s.id ? my.b : my.a)}`, 'ยอมแพ้', 'data-fa="fun:give"')}</ul>` : `<ul class="shl">${mates.map(p => { const ask = F.d.some(d => d.st === 0 && d.a === p.id && d.b === s.id), d = far(s, p); return row(ui('folk'), esc(s.pubs.get(p.id)!.name), `${ask ? 'ท้าเราอยู่' : d < DUEL_R ? 'อยู่ใกล้ ๆ' : `ห่าง ${mtr(d)} ต้องเข้าไปใกล้`}${wins.get(p.id) ? ` · ชนะมาแล้ว ${wins.get(p.id)} ครั้ง` : ''}`, ask ? 'รับคำท้า' : sent?.b === p.id ? 'รอเขารับ' : 'ท้า', `data-fa="fun:${ask ? 'yes' : 'duel'}:${p.id}"`, d >= DUEL_R || sent?.b === p.id, ask ? 'hot' : ''); }).join('') || '<li class="nil">ยังไม่มีเพื่อนอยู่แถวนี้</li>'}</ul>`;
    /* กำลังมีแข่งอยู่ เอาส่วนนั้นขึ้นก่อน จะได้กดปล่อยตัวหรือเข้าร่วมได้เลย */ const fight = sec('duel', 'ประลอง', 'สู้กันสองคนด้วยมือเปล่าหรืออาวุธประชิด แรงในการประลองแยกจากเลือดจริง จบแล้วไม่มีใครเจ็บ', duel), race = sec('flag', 'แข่งความเร็ว', F.r && F.r.st < 3 ? 'คนที่ยืนอยู่ใกล้จุดเริ่มกดเข้าร่วมได้ คนตั้งเป็นคนปล่อยตัว' : 'เลือกเส้นชัยแล้วชวนคนที่ยืนอยู่ใกล้จุดเริ่ม หรือปักหมุดในแผนที่แล้วเลือกหมุดนั้นเป็นเส้นชัย', this.race(row));
    const kit = count(s.inv, 'firework'), P = F.f.filter(q => far(s, q) < 80); return `<div class="shp fnp"><header><b>กิจกรรม</b><span>ชวนกันเล่นเมื่อไรก็ได้ ไม่เล่นก็ไม่เป็นไร</span></header><div class="scroll">
${F.r && F.r.st < 3 && !my ? race + fight : fight + race}${sec('ball', 'ฟุตบอล', 'เดินชนเพื่อเลี้ยง กดเตะเพื่อยิง วิ่งเตะแรงกว่า ย่องเตะเบากว่า', `<ul class="shl">${P.map(q => row(ui('ball'), q.g.length ? esc(score(q.g)) : 'ยังไม่มีประตู', q.g.length > 1 ? 'ชื่อฝั่งคือทิศของประตูที่ฝั่งนั้นเฝ้า' : 'วางประตูห่างจากจุดเขี่ยไม่เกิน 40 ม.', '', '')).join('')}${row(ui('build'), 'สร้างจุดเขี่ยบอลและประตู', 'อยู่ในหน้าก่อสร้าง หมวดเล่นกัน', 'ไปสร้าง', 'data-fb')}</ul>`)}${sec('music', 'เพลงและพลุ', 'เต้นข้างลำโพงแล้วหายเครียด เสียงเพลงและพลุเรียกซอมบี้มาด้วย ใช้ล่อมันไปที่อื่นก็ได้', `<ul class="shl">${row(ui('music'), 'เต้น', this.songs.some(o => far(s, o) < 8) ? 'มีเพลงอยู่ใกล้ ๆ เต้นเลย' : 'ยังไม่มีเพลงแถวนี้ ลำโพงอยู่ในหมวดเล่นกัน', 'เต้น', 'data-fe')}${row(item(T('firework')), `พลุไฟ ${kit ? `×${kit}` : ''}`, kit ? 'จุดกลางแจ้ง ต้องมีไฟแช็ก เห็นได้ทั้งเมือง' : 'ทำได้ในหน้าประดิษฐ์ หรือซื้อจากรถพุ่มพวงบางรอบ', kit ? 'จุดพลุ' : '', 'data-fw')}</ul>`)}</div></div>`;
  }
  private race(row: (ic: string, n: string, sub: string, btn: string, data: string, off?: boolean, c?: string) => string): string {
    const s = this.app.sim, r = s.fun.r, ic = (k: number): string => ui(['run', 'truck', 'boat'][k]); if (r && r.st < 3) { const inn = r.ps.some(p => p.id === s.id && !p.out), d = Math.hypot(r.sx - s.x, r.sz - s.z), host = r.by === s.id; return `<ul class="shl">${row(ic(r.k), `${RACE_N[r.k]}ไป${esc(r.n)}`, `${mtr(Math.hypot(r.x - r.sx, r.z - r.sz))} · ${r.st ? 'กำลังแข่ง' : `${this.name(r.by)}เป็นคนตั้ง`}${r.best ? ` · สถิติ ${lap(r.best.t)} ${esc(r.best.w)}` : ''}`, '', '')}</ul>${this.rank(r, false)}<div class="fb">${r.st === 0 && host ? `<button class="go" data-fa="fun:go">ปล่อยตัว</button>` : r.st === 0 && !inn ? `<button class="go${d < JOIN_R ? '' : ' off'}" data-fa="fun:join">${d < JOIN_R ? 'เข้าร่วม' : `จุดเริ่มห่าง ${mtr(d)}`}</button>` : ''}${inn ? `<button data-fa="fun:quit">${r.st === 0 && host ? 'ยกเลิก' : 'ออกจากการแข่ง'}</button>` : ''}</div>`; }
    const k = this.kind, L: { n: string; sub: string; x: number; z: number; d: number }[] = [], add = (n: string, x: number, z: number, sub = '', raw = false): void => { const e = raw ? [x, z] : finish(s.w, x, z, k); if (!e) return; const d = Math.hypot(e[0] - s.x, e[1] - s.z); if (d > 30 && !L.some(q => q.n === n || Math.hypot(q.x - e[0], q.z - e[1]) < 12)) L.push({ n, sub, x: e[0], z: e[1], d }); };
    for (const c of s.fun.c) if (c.k === k && Math.hypot(c.sx - s.x, c.sz - s.z) < 10) add(c.n, c.x, c.z, `สถิติ ${lap(c.t)} ${c.w}`, true); const pin = this.app.hud.pings.filter(p => p.t < 8).at(-1) ?? this.pin; if (pin && inMap(Math.floor(pin.x), Math.floor(pin.z))) add('หมุดล่าสุด', pin.x, pin.z, 'จากแผนที่'); for (const q of s.board.p) add(q.n, q.x, q.z, 'หมุดของทีม'); if (s.flag) add('ฐานของเรา', s.flag.x + .5, s.flag.z + .5); for (const p of [...s.w.places].sort((a, b) => far(s, a) - far(s, b)).slice(0, 14)) if (L.length < 8) add(p.n, p.x, p.z);
    const old = s.fun.c.filter(c => Math.hypot(c.sx - s.x, c.sz - s.z) >= 10).sort((a, b) => Math.hypot(a.sx - s.x, a.sz - s.z) - Math.hypot(b.sx - s.x, b.sz - s.z)).slice(0, 4); return `<div class="seg">${RACE_N.map((n, i) => `<button data-fk="${i}"${i === k ? ' class="act"' : ''}>${n}</button>`).join('')}</div><ul class="shl">${L.map(q => row(ic(k), esc(q.n), `${mtr(q.d)}${q.sub ? ' · ' + esc(q.sub) : ''}`, 'ตั้งแข่ง', `data-fr="${q.x.toFixed(1)}|${q.z.toFixed(1)}|${esc(q.n)}"`)).join('') || '<li class="nil">ไม่มีเส้นชัยที่ไปถึงได้แถวนี้ ลองปักหมุดในแผนที่</li>'}${old.map(c => row(ic(c.k), `${RACE_N[c.k]}ไป${esc(c.n)}`, `สถิติ ${lap(c.t)} ${esc(c.w)} · จุดเริ่มห่าง ${mtr(Math.hypot(c.sx - s.x, c.sz - s.z))}`, 'ดูจุดเริ่ม', `data-m="${c.sx},${c.sz}"`)).join('')}</ul>`;
  }
  /** ปุ่มในหน้านี้ คืน true ถ้าจัดการแล้ว */
  click(g: HTMLElement): boolean {
    const a = this.app, s = a.sim, q = (k: string): string | undefined => g.closest<HTMLElement>(`[data-${k}]`)?.getAttribute('data-' + k) ?? undefined; let v = q('fa'); if (v) { if (g.closest('.off')) { a.snd.play('no', .35); a.hud.say(v.includes('duel') ? 'เดินเข้าไปใกล้เพื่อนก่อน' : 'ไปที่จุดเริ่มก่อน', 'warn'); return true; } this.press(v); if (/yes|go|give|duel/.test(v)) a.panels.close(); return true; } if ((v = q('fk'))) { this.kind = +v; a.snd.play('tap', .3); return true; }
    if ((v = q('fr'))) { const [x, z, n] = v.split('|'); a.snd.play('ok', .4); s.cmd({ k: 'fun', o: 'race', x: +x, z: +z, m: this.kind, n }); return true; } if (q('fb') !== undefined) { a.panels.open('build'); a.panels.root.querySelector<HTMLElement>('[data-bk=play]')?.click(); return true; } if (q('fe') !== undefined) { s.cmd({ k: 'emote', n: ACT.dance }); a.panels.close(); return true; } if (q('fw') !== undefined) { const i = s.inv.find(e => e.t === T('firework')); if (i) s.cmd({ k: 'use', u: i.u }); a.panels.close(); return true; } return false;
  }
}
