/** รถพุ่มพวงฝั่งเครื่องเรา: หน้าซื้อ ขาย สั่งของ หมุดในแผนที่ และเพลงจากรถ */
import { count } from '../../shared/inv';
import { T, def, type Item } from '../../shared/items';
import { CATALOG, DRIVER, ORDERS, SH, TRUCK, baht, buyAt, deposit, priceOf, quality, sellFor, sellWhy } from '../../shared/shop';
import type { S2C } from '../../shared/net';
import type { Op } from '../../shared/state';
import { item, ui } from '../icons';
import type { App } from '../main';
import type { Target } from '../near';
import type { Sim } from '../world';
import { esc } from './dom';

const op = (o: string, n: string): Op => ({ op: o, n, t: 0, ok: true });
const ROWS = ['food', 'drink', 'med', 'seed', 'mat', 'tool', 'ammo', 'weapon', 'gun', 'wear'];
const by = (a: number, b: number): number => ROWS.indexOf(def(a).cat) - ROWS.indexOf(def(b).cat) || a - b;
/** บอกว่าราคาชิ้นนี้ลดลงเพราะอะไร */
const shape = (i: Item, h: number): string => { const q = quality(i, h), d = def(i.t); return `ราคาเต็มชิ้นละ ${Math.max(1, Math.round(priceOf(i.t) / 2)).toLocaleString('en-US')}${q < .95 ? ` · ${d.spoil ? 'ความสด' : 'สภาพ'} ${Math.round(q * 100)}%` : ''}`; };
/** คนขับเป็นเป้าให้กดคุยและซื้อขาย ส่วนตัวรถกดอะไรไม่ได้ */
export function shopTarget(s: Sim, out: Target[]): void {
  for (let i = out.length; i--;) if (out[i].kind === 'veh' && out[i].id === TRUCK) out.splice(i, 1); const v = s.vehs.get(TRUCK), p = s.pls.get(DRIVER); if (!v || !p || s.shop.st !== SH.open || s.shop.shut) return;
  const d = Math.min(Math.hypot(p.x - s.x, p.z - s.z), Math.hypot(v.x - s.x, v.z - s.z) - 1.2); if (d < 2.6) out.push({ kind: 'npc', id: DRIVER, n: 'รถพุ่มพวง', x: p.x, y: 1.35, z: p.z, d, ops: [op('trade', 'ซื้อขายของ'), op('talk', 'คุยกับน้าโก๋')], score: d * .5 - 2.2 });
}
export function shopMarks(s: Sim, L: (x: number, z: number, k: string, n: string) => void): void { const v = s.vehs.get(TRUCK), q = s.shop; if (q.st === SH.away || q.st === SH.go) return; L(q.st === SH.open || !v ? q.x : v.x, q.st === SH.open || !v ? q.z : v.z, 'pl trk', `${ui('truck')}รถพุ่มพวง${q.st === SH.open ? ` ถึง ${Math.round(q.to % 24)} โมง` : ''}`); }

export class ShopUi {
  view: 'buy' | 'sell' | 'order' = 'buy'; private n = 1;
  constructor(private app: App) {}
  msg(m: Extract<S2C, { k: 'shop' }>): void { const p = this.app.panels; if (p.cur === 'shop' && (m.s.st === SH.away || m.s.st === SH.go)) p.close(); else if (p.cur) p.dirty(); }
  frame(): void {
    const s = this.app.sim, q = s.shop, v = s.vehs.get(TRUCK); if (!v || q.st === SH.away || q.mute || q.shut) return; this.app.snd.song(0, 'truck', v.x, v.z, q.st === SH.open ? .5 : .62, 100);
  }
  // ───────── หน้าซื้อขาย ─────────
  page(): string {
    const s = this.app.sim, q = s.shop, V = this.view, money = count(s.inv, 'baht'); if (q.st !== SH.open) return '<div class="shp"><header><b>รถพุ่มพวง</b></header><p class="none">รถไม่ได้จอดอยู่แถวนี้แล้ว</p></div>'; const seg = (k: string, n: string, c = ''): string => `<button data-sv="${k}"${V === k ? ' class="act"' : ''}>${n}${c}</button>`, mine = q.o.filter(o => o.p === s.id);
    return `<div class="shp"><header><b>รถพุ่มพวง</b><span class="cash">${item(T('baht'))}<i>มี</i> ${baht(money)}</span></header><div class="shv"><div class="seg">${seg('buy', 'ซื้อ')}${seg('sell', 'ขาย')}${seg('order', 'สั่งของ', mine.some(o => o.ok) ? '<u></u>' : '')}</div>${V === 'order' ? '' : `<div class="seg qn">${(V === 'buy' ? [1, 5, 10] : [1, 5, 0]).map(n => `<button data-sn="${n}"${this.n === n || (!n && this.n > 5 && V === 'sell') ? ' class="act"' : ''}>${n ? '×' + n : 'หมด'}</button>`).join('')}</div>`}<button class="mu" data-sm aria-label="${q.mute ? 'เปิดเพลง' : 'ปิดเพลง'}">${ui(q.mute ? 'nomusic' : 'music')}<span>${q.mute ? 'เปิดเพลง' : 'ปิดเพลง'}</span></button></div>
<div class="scroll">${q.shut ? '<p class="shn bad">น้าโก๋ปิดผ้าใบหลบซอมบี้อยู่ ไล่มันไปให้พ้นแล้วค่อยซื้อต่อ</p>' : ''}${V === 'buy' ? this.buy(money) : V === 'sell' ? this.sell() : this.order(money)}</div></div>`;
  }
  private row(t: number, name: string, sub: string, btn: string, price: string, off: boolean, data: string, cls = ''): string { return `<li class="${cls}">${item(t)}<span><b>${esc(name)}</b><small>${sub}</small></span><button data-sb="${data}"${off ? ' class="off"' : ''}><b>${price}</b><small>${btn}</small></button></li>`; }
  private buy(money: number): string {
    const q = this.app.sim.shop, L = [...q.l].sort((a, b) => by(a[0], b[0])); return `${q.k > 1.05 ? `<p class="shn">รอบนี้ราคาแพงขึ้น ${Math.round((q.k - 1) * 100)}% เพราะรอบก่อนมีคนทำน้าโก๋ตกใจ</p>` : ''}<ul class="shl">${L.map(([t, n]) => { const at = buyAt(t, q.k), k = Math.min(this.n, Math.max(1, n), def(t).st ? 9999 : 5); return this.row(t, def(t).n, n ? `เหลือ ${n}${k > 1 ? ` · ชิ้นละ ${at.toLocaleString('en-US')}` : ''}` : 'หมดแล้ว', k > 1 ? `ซื้อ ${k}` : 'ซื้อ', baht(at * k), !n || money < at, `buy:${t}:${k}`, n ? '' : 'gone'); }).join('')}</ul>`;
  }
  private sell(): string {
    const s = this.app.sim, q = s.shop, h = s.hour, W = new Map(q.w), all = this.n > 5, L = s.inv.filter(i => i.t !== T('baht')).map(i => ({ i, w: sellWhy(i, h, s.eq), k: W.get(i.t) ?? 0 })).filter(o => !o.w || o.w.startsWith('เน่า') || o.w.startsWith('ถือ')), want = [...W].filter(w => w[1] > 0);
    const val = (i: Item, k: number): number => sellFor(i, all ? i.n : Math.min(this.n, i.n), h, k); L.sort((a, b) => +!!a.w - +!!b.w || +!!b.k - +!!a.k || val(b.i, b.k) - val(a.i, a.k));
    return `${want.length ? `<p class="shn good">วันนี้อยากได้ ให้ราคาสองเท่า: ${want.map(([t, n]) => `<b>${item(t)}${esc(def(t).n)}</b> อีก ${n}`).join(' ')}</p>` : ''}<ul class="shl">${L.map(({ i, w, k }) => { const n = all ? i.n : Math.min(this.n, i.n), v = val(i, k); return w ? this.row(i.t, def(i.t).n, w, 'ไม่รับ', '–', true, '', 'gone') : this.row(i.t, def(i.t).n + (i.n > 1 ? ` ×${i.n}` : ''), k ? `<em>อยากได้ ×2</em>` : shape(i, h), n > 1 ? `ขาย ${n}` : 'ขาย', baht(v), v < 1 || v > q.cash && n < 2, `sell:${i.u}:${n}`, k ? 'hot' : ''); }).join('') || '<li class="nil">ไม่มีของที่ขายได้ในกระเป๋า</li>'}</ul><p class="shn dim">น้าโก๋เหลือเงินรับซื้อรอบนี้ ${baht(q.cash)}</p>`;
  }
  private order(money: number): string {
    const s = this.app.sim, q = s.shop, mine = q.o.filter(o => o.p === s.id), oth = q.o.filter(o => o.p !== s.id); return `${mine.length || oth.length ? `<ul class="shl">${mine.map(o => this.row(o.t, def(o.t).n, o.ok ? 'มาถึงแล้ว จ่ายที่เหลือแล้วรับได้เลย' : `มัดจำแล้ว ${baht(o.d)} มากับรถรอบหน้า`, o.ok ? 'จ่ายและรับ' : 'รอรอบหน้า', o.ok ? baht(o.v - o.d) : '–', !o.ok || money < o.v - o.d, o.ok ? `take:${o.t}:1` : '', o.ok ? 'hot' : '')).join('')}${oth.map(o => `<li class="oth">${item(o.t)}<span><b>${esc(def(o.t).n)}</b><small>${esc(o.n)} สั่งไว้</small></span></li>`).join('')}</ul>` : ''}<p class="shn dim">ของหายากต้องสั่งก่อน จ่ายมัดจำครึ่งหนึ่ง มากับรถรอบหน้า สั่งค้างได้คนละ ${ORDERS} อย่าง</p><ul class="shl">${CATALOG.map(t => { const v = buyAt(t, q.k), d = deposit(v); return this.row(t, def(t).n, `ราคาเต็ม ${baht(v)}`, 'มัดจำ', baht(d), money < d || mine.length >= ORDERS, `order:${t}:1`); }).join('')}</ul>`;
  }
  /** ปุ่มในหน้านี้ คืน true ถ้าจัดการแล้ว */
  click(g: HTMLElement): boolean {
    const a = this.app, q = (k: string): string | undefined => g.closest<HTMLElement>(`[data-${k}]`)?.getAttribute('data-' + k) ?? undefined; let v = q('sv'); if (v) { this.view = v as ShopUi['view']; if (this.n > 5 && v === 'buy') this.n = 10; a.snd.play('tap', .3); return true; } if ((v = q('sn')) !== undefined) { this.n = +v || 9999; a.snd.play('tap', .3); return true; } if (q('sm') !== undefined) { a.sim.cmd({ k: 'shop', o: 'mute' }); a.snd.play('switch', .3); return true; }
    if ((v = q('sb')) === undefined) return false; if (!v) return true; const [o, id, n] = v.split(':'); if (g.closest('.off')) { a.snd.play('no', .35); if (o === 'buy' || o === 'take' || o === 'order') a.hud.say(o === 'order' && a.sim.shop.o.filter(e => e.p === a.sim.id).length >= ORDERS ? 'สั่งครบแล้ว รอของรอบหน้าก่อน' : o === 'buy' && !a.sim.shop.l.find(e => e[0] === +id)?.[1] ? 'ของหมดแล้ว' : 'เงินไม่พอ', 'warn'); return true; }
    a.snd.play('coin', .45); a.sim.cmd({ k: 'shop', o, ...(o === 'sell' ? { u: +id } : { t: +id }), n: +n }); return true;
  }
}
