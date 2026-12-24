/** ตัวช่วยเล็ก ๆ สำหรับหน้าจอ */
import { def, freshness, maxC, type Item } from '../../shared/items';

export const esc = (s: string): string => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const $ = <T extends HTMLElement = HTMLElement>(q: string, r: ParentNode = document): T => r.querySelector<T>(q)!;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
/** เปลี่ยน HTML เฉพาะเมื่อข้อความเปลี่ยนจริง */
const seen = new WeakMap<Element, string>();
export function put(e: Element, html: string): boolean { if (seen.get(e) === html) return false; seen.set(e, html); e.innerHTML = html; return true; }
/** แตะด้วยนิ้วให้ติดทุกครั้ง: เบราว์เซอร์ไม่ส่ง click ให้นิ้วที่สอง (เช่นนิ้วซ้ายคาจอยเดินอยู่) และ iPhone ทิ้ง click ของนิ้วที่สั่นนิดเดียว จึงนับการแตะเองแล้วส่ง click ให้ */
export function taps(root: HTMLElement): void {
  const on = new Map<number, { e: HTMLElement; x: number; y: number; m: number }>(); let roll = -1e9, n = 0;
  root.addEventListener('scroll', () => { const t = performance.now(); n = t - roll < 100 ? n + 1 : 1; roll = t; for (const [i, q] of on) if (q.m > 6) on.delete(i); }, { capture: true, passive: true });
  root.addEventListener('touchstart', ev => {
    if (n > 2 && performance.now() - roll < 100) return; // แตะเพื่อหยุดรายการที่กำลังไหล ไม่ใช่เลือกของ
    for (const t of ev.changedTouches) { let h = t.target as Element | null; if (!h?.closest('button,label,canvas') || h.matches('input:not([type=checkbox]),textarea')) continue; while (h && !(h instanceof HTMLElement)) h = h.parentElement; if (h) on.set(t.identifier, { e: h, x: t.clientX, y: t.clientY, m: 0 }); }
  }, { passive: true });
  root.addEventListener('touchmove', ev => { for (const t of ev.changedTouches) { const q = on.get(t.identifier); if (q && (q.m = Math.max(q.m, Math.hypot(t.clientX - q.x, t.clientY - q.y))) > 14) on.delete(t.identifier); } }, { passive: true });
  root.addEventListener('touchcancel', ev => { for (const t of ev.changedTouches) on.delete(t.identifier); });
  root.addEventListener('touchend', ev => {
    for (const t of ev.changedTouches) {
      const q = on.get(t.identifier); if (!q) continue; on.delete(t.identifier); if (ev.cancelable) ev.preventDefault(); if (q.e.closest('button')?.disabled) continue;
      const f = document.activeElement; if (f instanceof HTMLInputElement && f !== q.e && !f.form?.contains(q.e)) f.blur(); q.e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, detail: 1, clientX: t.clientX, clientY: t.clientY }));
    }
  });
}
export const cls = (e: Element, c: string, on: boolean): void => { if (e.classList.contains(c) !== on) e.classList.toggle(c, on); };
export const kg = (w: number): string => (w < 10 ? w.toFixed(1) : Math.round(w).toString());
export const clock = (h: number): string => { const m = Math.floor(((h % 24) + 24) % 24 * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** สภาพของ: สัดส่วน 0–1 หรือ -1 ถ้าไม่มี */
export function wear(i: Item): number { const d = def(i.t), m = d.gun ? d.gun.mag : maxC(d); return m ? Math.max(0, Math.min(1, (i.c ?? m) / m)) : -1; }
export function wearText(i: Item, hour: number): string {
  const d = def(i.t), r: string[] = []; if (d.gun) { r.push(`กระสุน ${i.c ?? 0}/${d.gun.mag}`); if (i.j) r.push('ขัดลำอยู่'); if (d.id !== 'slingshot' && !d.gun.bow) r.push((i.d ?? 0) < .2 ? 'ลำกล้องสะอาด' : (i.d ?? 0) < .5 ? 'มีเขม่า ควรล้าง' : 'เขม่าหนา ขัดลำง่าย'); } else if (d.uses) r.push(`เหลือ ${Math.floor(i.c ?? 0)}/${d.uses} ${d.unit ?? 'ครั้ง'}`); else if (d.melee?.cond) r.push(`ความทน ${Math.round((i.c ?? d.melee.cond) / d.melee.cond * 100)}%`); if (d.id === 'water' && i.f === -1) r.push('น้ำยังไม่ได้ต้ม');
  if (d.spoil) { const f = freshness(i, hour); r.push(f <= 0 ? 'เน่าแล้ว' : f < .35 ? 'ใกล้เสีย' : 'ยังสด'); } return r.join(' · ');
}
/** คำอธิบายความสามารถของชิ้นนี้ */
export function stats(t: number): string {
  const d = def(t), r: string[] = []; const s = (n: string, v: number | undefined, u = ''): void => { if (v) r.push(`${n} ${v > 0 && u !== ' ' ? '+' : ''}${v}${u}`); };
  if (d.melee && d.id !== 'fist') r.push(`แรงตี ${d.melee.dmg}`, `ระยะ ${d.melee.range.toFixed(1)} ม.`, d.melee.time < .56 ? 'เหวี่ยงไว' : d.melee.time > .85 ? 'เหวี่ยงช้า' : 'เหวี่ยงปานกลาง'); if (d.gun) r.push(`แรงยิง ${d.gun.dmg}${d.gun.pellets ? '×' + d.gun.pellets : ''}`, `ระยะ ${d.gun.range} ม.`, d.gun.noise > 20 ? 'เสียงดังมาก' : 'เงียบ');
  if (d.eat) { s('อิ่ม', d.eat.h); s('น้ำ', d.eat.t); s('พักผ่อน', d.eat.rest); s('แรง', d.eat.stam); if (d.eat.sick) r.push('เสี่ยงท้องเสีย'); } if (d.armor) r.push(`กันบาดเจ็บ ${Math.round(d.armor.def * 100)}%`, `กันกัด ${Math.round(d.armor.bite * 100)}%`); if (d.bag) r.push(`แบกเพิ่ม ${d.bag} กก.`); if (d.warm) r.push(`อุ่นขึ้น ${d.warm}°`); if (d.dry) r.push(`กันฝน ${Math.round(d.dry * 100)}%`);
  const M = d.med; if (M) { if (M.pain) r.push('ลดปวด 6 ชม.'); if (M.gut) r.push('แก้ท้องเสีย'); if (M.flu) r.push('แก้หวัด'); if (M.cureSick) r.push('ลดการติดเชื้อ'); if (M.blood) r.push(`เติมเลือด ${M.blood}%`); s('น้ำ', M.th); } return r.join(' · ');
}
export const CATN: Record<string, string> = { weapon: 'อาวุธ', gun: 'ปืน', ammo: 'กระสุน', food: 'อาหาร', drink: 'เครื่องดื่ม', med: 'ยา', tool: 'เครื่องมือ', mat: 'วัสดุ', wear: 'เครื่องสวมใส่', seed: 'เมล็ดพันธุ์', quest: 'ชิ้นส่วนวิทยุ' };
export const CATO = ['quest', 'weapon', 'gun', 'ammo', 'med', 'food', 'drink', 'tool', 'wear', 'mat', 'seed'];
