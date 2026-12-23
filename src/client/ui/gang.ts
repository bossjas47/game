/** หน้าจอของเรื่องกลุ่มโจร: กล่องจ่าย/ต่อรอง/ขู่ เครื่องหมายว่ากำลังโดนเล็ง ข้อความใต้นาฬิกา ป้ายในแผนที่ และช่องในหน้าภารกิจ */
import { angDiff, angTo, clamp } from '../../shared/const';
import { BAND0, FEE_H, GA, MEN, ODDS, THUGS, armed, bill, cow, fee, isBand, pcs, sway, swaps, type DealS, type Side } from '../../shared/gang';
import { T, def, type Item } from '../../shared/items';
import { PF } from '../../shared/net';
import { YARD, inYard } from '../../shared/outer';
import { ZT } from '../../shared/zombies';
import { item, ui } from '../icons';
import { store } from '../link';
import type { App } from '../main';
import type { RP, RZ, Sim } from '../world';
import { $, cls, el, esc, put } from './dom';

/** ได้ยินกันในระยะนี้: ดักบนถนน และหน้าฐาน (สั้นกว่าที่เซิร์ฟเวอร์ยอมรับเล็กน้อย) */
const EAR = 31, FAR = 43, WAIT = 30, KNOCK = 40;
const flat = (s: Sim, o: { x: number; z: number }): number => Math.hypot(o.x - s.x, o.z - s.z);
/** คนในกลุ่มที่กำลังสู้กับเราอยู่ */
export const hot = (s: Sim, id: number): boolean => isBand(id) && (s.gang.hot >> (id - BAND0) & 1) > 0;
/** โจรที่เห็นอยู่ในตอนนี้ */
function* men(s: Sim): Generator<RP> { for (const r of s.pls.values()) if (isBand(r.id)) yield r; }
/** ฝั่งเรามีอะไรให้เขาเกรงใจบ้าง คิดแบบเดียวกับเซิร์ฟเวอร์ */
function side(s: Sim, n: number): Side {
  const q: Side = { gun: false, arm: false, mates: 0, mood: s.gang.m, men: n }, see = (t: number): void => { const a = armed(t ? { t } as Item : undefined); q.gun ||= a.gun; q.arm ||= a.arm; }; see(s.held?.t ?? 0);
  for (const r of s.pls.values()) { if (r.id === s.id || isBand(r.id) || r.s.fl & (PF.down | PF.dead) || flat(s, r) > 18) continue; q.mates++; see(r.s.held); } return q;
}
const left = (h: number): string => (h >= 48 ? `${Math.floor(h / 24)} วัน` : h >= 1 ? `${Math.floor(h)} ชม.` : `${Math.max(1, Math.round(h * 60))} นาที`);
const boss = (i: number, s: Sim): string => (i ? THUGS[i]?.n : s.gang.b) ?? '';

/** ปุ่มจ่าย ต่อรอง ขู่ และเครื่องหมายเตือนระหว่างสู้ */
export class GangUi {
  private box = el('div', 'deal'); private was = false; /** เตือนช่วงสิบวินาทีสุดท้ายไปแล้ว: ปิดแผงที่บังกล่องอยู่ */ private last = false; private lock = 0; private t = 0; private marks = new Map<number, HTMLElement>();
  constructor(private app: App) { this.box.innerHTML = '<u></u><div class="dh"></div><div class="dc3"></div>'; }
  /** ข้อเสนอที่เราตอบได้จากตรงนี้ */
  get deal(): DealS | undefined { const s = this.app.sim, d = s.gang.deal; return d && !s.dead && !s.down && flat(s, d) < (d.r ? FAR : EAR) && d.e - s.server > -1200 ? d : undefined; }
  answer(o: string): void { const s = this.app.sim; if (!this.deal || s.now < this.lock) return; this.lock = s.now + .8; this.app.snd.play('tap', .5); s.cmd({ k: 'deal', o: o as 'pay' | 'haggle' | 'fight' }); }
  /** ข้อเสนอใหม่: ปิดแผงที่เปิดค้าง สั่น และเล่นเสียง จะได้ไม่พลาดเวลา */
  private hail(d: DealS): void {
    const { app } = this; if (app.panels.cur) app.panels.close(); if (app.placing) app.press('unplace'); app.snd.play('stinger', .5); if (app.set.vib) navigator.vibrate?.([50, 60, 50]);
    if (!store.get('seen.deal', 0)) { store.set('seen.deal', 1); app.hud.say(d.r ? 'จ่ายให้แล้วเขาจะไม่มาอีกสองสามวัน ถ้าไม่ตอบถือว่าไม่จ่าย' : 'จ่ายแล้วเขาจะไม่กวนไปหนึ่งวัน จะหนีก็ได้ แต่โดนไล่ยิงสักพัก', 'tip'); }
  }
  frame(dt: number): void {
    const { app } = this, s = app.sim, d = this.deal; if (!this.box.isConnected) app.hud.root.append(this.box); if (!!d !== this.was) { this.was = !!d; cls(this.box, 'on', !!d); cls(app.hud.root, 'dealing', !!d); if (d) { this.t = 0; this.hail(d); this.spin(d); } else app.shift(); } this.aims(); this.look(d, dt);
    if (!d) return; const t = Math.max(0, (d.e - s.server) / 1000); ($('u', this.box)).style.transform = `scaleX(${Math.min(1, t / (d.r ? KNOCK : WAIT)).toFixed(3)})`; cls(this.box, 'late', t < 8); if (t > 10) this.last = false; else if (!this.last) { this.last = true; if (app.panels.cur) { app.panels.close(); app.snd.play('stinger', .35); } } this.t -= dt; if (this.t > 0) return; this.t = .2;
    const H = innerHeight, q = side(s, d.n), c = cow(q), who = d.to === s.id || d.r ? '' : s.pubs.get(d.to)?.name ?? '', more = d.n - 1, /** เพื่อนโดนเรียก เราจ่ายแทนได้เมื่อมีของครบอยู่กับตัว */ pays = !who || d.p.every(([i, n]) => pcs(s.inv, i) >= n);
    put($('.dh', this.box), `${ui('mask')}<p><b>${esc(boss(d.by, s))}</b>${more > 0 ? `<span>กับอีก ${more} คน</span> ` : ''}<span>${d.r ? 'ขอของในฐาน' : who ? `ขอจาก${esc(who)}` : 'ขอค่าผ่าน'}</span></p><ul style="--n:${d.p.length || 2}"${d.p.length > 3 ? ' class="n4"' : ''}>${d.p.map(([i, n]) => `<li><p>${item(i)}<b>×${n}</b></p><small>${esc(def(i).n)}</small></li>`).join('') || '<li><small>กำลังดูของ…</small></li>'}</ul><time>${Math.ceil(t)}</time>`);
    put($('.dc3', this.box), `<button class="${pays ? 'go' : 'no'}" data-a="${pays ? 'deal:pay' : ''}">${ui('give')}<b>จ่าย<small>${d.r ? 'จากลังที่ฐาน' : !who ? 'แล้วผ่านไปได้' : pays ? `ออกให้${esc(who)}` : `ของอยู่กับ${esc(who)}`}</small></b></button><button class="${d.h ? '' : 'no'}" data-a="${d.h ? 'deal:haggle' : ''}">${ui('chat')}<b>ต่อรอง<small>${d.h ? ODDS(sway(q)) : 'ต่อไปแล้ว'}</small></b></button><button class="bad" data-a="deal:fight">${ui('push')}<b>${c > 0 ? 'ขู่กลับ' : 'ไม่จ่าย'}<small>${c > 0 ? ODDS(c) : 'ต้องสู้กัน'}</small></b></button>`); this.top = this.box.offsetTop || H;
  }
  /** มุมกล้องเดิมก่อนโดนเรียก มุมที่หันไป และค่าที่เราตั้งไว้ล่าสุด (ผู้เล่นหมุนเองเมื่อไรก็เลิกยุ่ง) */
  private eye: { was: number; to: number; last: number } | null = null; private rest = 0; /** ขอบบนของกล่อง (พิกเซล) */ private top = 999;
  /** หมุนให้คนที่เรียกอยู่ด้านข้างบนจอนอน หรือด้านบนค่อนซ้ายบนจอตั้ง กล่องกับนาฬิกาจะได้ไม่บังใคร */
  private spin(d: DealS): void {
    const { app } = this, s = app.sim, v = app.view; if (!v) return; const a = angTo(d.x - s.x, d.z - s.z), Q = Math.PI / 2; let b = 9; for (const o of innerHeight > innerWidth ? [a + Math.PI - .2] : [a - Q - .16, a + Q + .16]) { const q = angDiff(v.yawTo, o); if (Math.abs(q) < Math.abs(b)) b = q; }
    if (Math.abs(b) > .3) this.eye = { was: this.eye?.was ?? v.yawTo, to: v.yawTo + b, last: v.yawTo };
  }
  /** ระหว่างเจรจากล้องขยับและถอยให้เห็นทั้งเราและเขา จบเรื่องแล้วกลับมุมเดิม */
  private look(d: DealS | undefined, dt: number): void {
    const { app } = this, s = app.sim, L = app.scene?.lure, v = app.view; if (!L || !v) return; const H = innerHeight, tall = H > innerWidth, f = 1 - Math.exp(-dt * 2.8); let x = 0, z = 0, k = 0;
    if (d) { const dx = d.x - s.x, dz = d.z - s.z, l = Math.hypot(dx, dz) || 1, g = tall ? 0 : Math.min(13, l * .46), r = v.cam.aspect; x = dx / l * g; z = dz / l * g; k = (tall ? clamp(l * .855 * H / (v.zoom * Math.max(60, this.top - 100)), 1, 2.2) : clamp((l - g + 1.5) / (v.zoom * .23 * r), 1, 1.7)) - 1; if (!app.panels.cur) v.offY = clamp((H / 2 + 44 - this.top) / H, 0, .28); }
    if (d || L.on) { L.x += (x - L.x) * f; L.z += (z - L.z) * f; L.k += (k - L.k) * f; L.on = !!d || Math.hypot(L.x, L.z) + L.k > .05; }
    const E = this.eye; if (!E) return; if (Math.abs(v.yawTo - E.last) > .001) { this.eye = null; return; } if (d || s.gang.hot) this.rest = 0; else if ((this.rest += dt) > 3) E.to = E.was;
    v.yawTo = E.last = v.yawTo + (E.to - v.yawTo) * (1 - Math.exp(-dt * 3.4)); if (E.to === E.was && Math.abs(E.to - v.yawTo) < .004) { v.yawTo = E.was; this.eye = null; }
  }
  /** คนที่ยกปืนเล็งอยู่มีเครื่องหมายแดงกะพริบบนหัว อยู่นอกจอก็ชี้ที่ขอบจอ */
  private aims(): void {
    const { app, marks } = this, s = app.sim, v = app.view, on = new Set<number>(); if (v && s.gang.hot && !s.dead) for (const r of men(s)) {
      if (!(r.s.fl & PF.aim) || !hot(s, r.id) || flat(s, r) > 24) continue; on.add(r.id); let e = marks.get(r.id); if (!e) { e = el('div', 'aimed', '<i></i>'); $('.world', app.hud.root).append(e); marks.set(r.id, e); if (app.set.vib) navigator.vibrate?.(20); }
      const [px, py] = v.project(r.x, 2.45, r.z), m = 22, out = px < m || py < m || px > v.width - m || py > v.height - m, [x, y] = out ? app.hud.edge(px, py, v.width, v.height, 40) : [px, py]; cls(e, 'out', out); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    } for (const [id, e] of marks) if (!on.has(id)) { e.remove(); marks.delete(id); }
  }
  /** แตะที่ตัวโจรที่กำลังสู้อยู่ = โจมตีคนนั้น */
  at(x: number, y: number): RZ | undefined { const { app } = this, s = app.sim, v = app.view; if (!v || app.panels.cur || app.placing || s.dead || s.car || !s.gang.hot) return undefined; let b: RP | undefined, k = 46; for (const r of men(s)) { if (!hot(s, r.id)) continue; const [px, py] = v.project(r.x, .95, r.z), d = Math.hypot(px - x, py - y); if (d < k) { k = d; b = r; } } return b && foe(b); }
}
/** โจรในรูปแบบเดียวกับเป้าซอมบี้ ปุ่มโจมตีจะได้ใช้ทางเดียวกัน */
const foe = (r: RP): RZ => ({ x: r.x, z: r.z, st: ZT.run, s: { kind: 0 } }) as unknown as RZ;
/** ปุ่มโจมตีเล็งให้เอง: เลือกระหว่างซอมบี้ที่เลือกไว้กับโจรที่กำลังสู้กับเรา คนที่ยังไม่มีเรื่องหรือกำลังหนีไม่ถูกเล็งเอง */
export function nearest(s: Sim, R: number, z: RZ | undefined): RZ | undefined {
  if (!s.gang.hot) return z; const cost = (q: { x: number; z: number }): number => flat(s, q) + Math.abs(angDiff(s.a, angTo(q.x - s.x, q.z - s.z))) * .55; let b = z, top = z ? cost(z) + (z.st === ZT.down ? 1.1 : 0) : 1e9;
  for (const r of men(s)) { if (!hot(s, r.id) || flat(s, r) > R || !s.w.los(s.x, s.z, r.x, r.z)) continue; const c = cost(r); if (c < top) { top = c; b = foe(r); } } return b;
}
/** เสียงกลองดังขึ้นตอนมีโจรสู้อยู่ใกล้ ๆ */
export function menace(s: Sim): number { let n = 0; if (s.gang.hot) for (const r of men(s)) if (hot(s, r.id) && flat(s, r) < 18) n++; return n; }

/** บรรทัดใต้นาฬิกา: เรื่องที่ต้องรู้เดี๋ยวนี้เท่านั้น */
export function gangGoal(s: Sim): string {
  const G = s.gang, n = menace(s); if (n) return `โจร ${n} คนกำลังเล่นงานเรา หนีไกลพอเขาจะเลิกตาม`; if (!G.raid) return ''; const h = G.raid[0] - s.hour; return G.deal?.r ? 'โจรรออยู่หน้าฐาน จะจ่ายหรือสู้' : h > 0 ? `โจรจะถึงฐานในอีก ${left(h)}` : 'โจรอยู่ที่ฐานแล้ว';
}
/** ป้ายชี้ทาง: คนที่ยืนขวางถนนอยู่ข้างหน้า หรือทางที่โจรกำลังมาหาฐาน */
export function gangWay(s: Sim): [string, string, number, number, string] | null {
  const G = s.gang; let b: RP | undefined, k = 42; if (G.hot || G.deal || G.a < GA.paid) for (const r of men(s)) { const d = flat(s, r); if (d < k && (hot(s, r.id) || !inYard(r))) { k = d; b = r; } } if (b) return ['gang', 'mask', b.x, b.z, G.k ? 'โจร' : 'มีคนข้างหน้า']; return G.raid ? ['gang', 'mask', G.raid[1], G.raid[2], 'โจร'] : null;
}
/** ปุ่มของคนเฝ้าประตูค่าย เห็นรูปของที่จะได้เลย */
export function swapIcon(s: Sim, op: string): string { const q = op.startsWith('swap') ? swaps(s.seed, s.day)[+op.slice(4)] : undefined; return q ? item(T(q[1][0])) : op === 'fee' ? item(T(fee(s.inv)[0])) : ui('chat'); }

/** ป้ายในแผนที่: ค่าย ของที่โดนเอาไป คนที่กำลังมาปล้น และจุดที่เพื่อนโดนดัก */
export function gangMarks(s: Sim, L: (x: number, z: number, k: string, n: string) => void): void {
  const G = s.gang; for (const r of men(s)) L(r.x, r.z, 'pp th', '<i></i>'); if (!G.k) return; const n = G.a === GA.out ? 'กลุ่มโจรแตกแล้ว' : G.a === GA.hate ? 'โจร เป็นศัตรู' : G.a === GA.paid ? 'โจร จ่ายแล้ว' : 'โจร';
  if (G.at && G.loot.length) L(G.at[0], G.at[1], 'pl gt', `${ui('box')}ของที่โดนปล้น`); else L((YARD.x0 + YARD.x1) / 2, (YARD.z0 + YARD.z1) / 2, 'pl gt', ui('mask') + n);
  if (G.deal && !G.deal.r) L(G.deal.x, G.deal.z, 'pl gh', `${ui('mask')}โจรดักทาง`); if (G.raid) L(G.raid[1], G.raid[2], 'pl gh', `${ui('mask')}โจรมาปล้น`);
}
/** ช่องในหน้าภารกิจ: ท่าที จำนวนคน การปล้นที่กำลังจะมา และของที่โดนเอาไป */
export function gangBlock(s: Sim, way: (s: Sim, x: number, z: number) => string): string {
  const G = s.gang; if (!G.k) return ''; const h = G.to - s.hour, li = (n: string, v: string, c = ''): string => `<li class="${c}"><span>${n}</span><b>${v}</b></li>`, x = (YARD.x0 + YARD.x1) / 2, z = (YARD.z0 + YARD.z1) / 2, at = G.at && G.loot.length ? G.at : null;
  const say = G.a === GA.out ? 'กลุ่มแตกไปแล้ว ถนนนอกเมืองปลอดภัยชั่วคราว' : G.a === GA.paid ? 'จ่ายกันแล้ว ช่วงนี้เขาไม่กวน' : G.a === GA.hate ? 'เคยมีเรื่องกัน เจอเมื่อไรก็ลงมือเมื่อนั้น' : 'ดักเก็บของบนถนนนอกเมือง และหาจังหวะมาที่ฐาน';
  return `<div class="sos thg"><h4>${ui('mask')}กลุ่มโจรของ${esc(G.b)}</h4><p>${say}</p><ul>${G.a === GA.out ? li('กลุ่มใหม่อาจมาในอีก', left(h)) : li('ท่าที', G.a === GA.paid ? `ไม่กวนอีก ${left(h)}` : G.a === GA.hate ? `เป็นศัตรูอีก ${left(h)}` : 'ยังไม่มีเรื่องกัน', G.a === GA.hate ? 'bad' : '') + li('จำนวน', `ราว ${G.n} จาก ${MEN} คน`)}${G.raid ? li('มาที่ฐาน', G.raid[0] > s.hour ? `ในอีก ${left(G.raid[0] - s.hour)}` : 'ถึงแล้ว', 'bad') : ''}${G.loot.length ? li('ของที่โดนเอาไป', esc(bill(G.loot))) : ''}${li(at ? 'เก็บไว้ที่ค่าย' : 'ค่ายอยู่', way(s, at?.[0] ?? x, at?.[1] ?? z))}</ul>${G.a === GA.calm || G.a === GA.hate ? `<p class="tp">${G.a === GA.calm ? `ไปแลกของหรือจ่ายค่าคุ้มครอง ${FEE_H / 24} วันได้ที่ประตูค่าย` : 'จ่ายตอนเขาเรียก หรือรอให้หายโกรธ จึงคุยที่ค่ายได้อีก'}</p>` : ''}<button class="mini" data-m="${(at?.[0] ?? x).toFixed(1)},${(at?.[1] ?? z).toFixed(1)}">${ui('map')}ดูในแผนที่</button></div>`;
}
