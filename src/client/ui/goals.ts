/** เป้าหมายที่ทีมตั้งเอง และหมุดที่ปักไว้บนแผนที่ */
import { GOAL_N, IDEAS, PINS, PIN_K, PIN_N, type PinS } from '../../shared/board';
import { ui } from '../icons';
import type { Sim } from '../world';
import { esc } from './dom';

/** เป้าหมายข้อแรกที่ยังไม่เสร็จ ขึ้นใต้นาฬิกา */
export const topGoal = (s: Sim): string => s.board.g.find(g => !g.done)?.t ?? '';
/** รายการเป้าหมาย ช่องพิมพ์ตั้งใหม่ และตัวอย่างให้แตะไม่เกิน k ข้อ */
export function goalList(s: Sim, k = 6): string {
  const G = s.board.g, open = G.filter(g => !g.done), done = G.filter(g => g.done).reverse(), near = new Set(G.map(g => g.t)), ideas = IDEAS.filter(t => !near.has(t)).slice(0, k);
  return `<ul class="gl">${open.map((g, i) => `<li><button class="ck" data-gd="${g.id}" aria-label="ทำเสร็จแล้ว"></button><p><b>${esc(g.t)}</b><small>${i ? '' : 'แสดงอยู่ใต้นาฬิกา · '}${esc(g.by)}</small></p>${i ? `<button class="ib" data-gt="${g.id}" aria-label="ยกขึ้นก่อน">${ui('up')}</button>` : ''}<button class="ib" data-gx="${g.id}" aria-label="ลบ">${ui('x')}</button></li>`).join('')}</ul>${open.length || k < 6 ? '' : '<p class="none">ยังไม่ได้ตั้งเป้าหมาย <span class="nb">เมืองนี้อยากทำอะไรก็ได้</span></p>'}<form data-goal><input maxlength="${GOAL_N}" placeholder="อยากทำอะไรกันดี" enterkeyhint="done" autocomplete="off"><button class="pri">ตั้ง</button></form>${ideas.length ? `<div class="ideas">${ideas.map(t => `<button data-gi="${t}">${t}</button>`).join('')}</div>` : ''}${done.length ? `<h4>ทำสำเร็จแล้ว ${done.length}</h4><ul class="gl dn">${done.map(g => `<li><button class="ck on" data-gu="${g.id}" aria-label="ยังไม่เสร็จ">${ui('check')}</button><p><b>${esc(g.t)}</b><small>${esc(g.done!)} · วันที่ ${g.day}</small></p><button class="ib" data-gx="${g.id}" aria-label="ลบ">${ui('x')}</button></li>`).join('')}</ul>` : ''}`;
}
/** รายการหมุดเรียงจากใกล้ไปไกล */
export function pinList(s: Sim, way: (s: Sim, x: number, z: number) => string, nav: number): string {
  const L = [...s.board.p].sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z)); if (!L.length) return '<p class="none">ยังไม่มีหมุด เปิดแผนที่แล้วกด <span class="nb">“ปักหมุด”</span></p>';
  return L.map(p => `<div class="pnr"><button data-m="${p.x},${p.z}" data-ps1="${p.id}">${ui(PIN_K[p.i][0])}<span><b>${esc(p.n)}</b><small>${way(s, p.x, p.z)}</small></span></button><button class="mini${nav === p.id ? ' on' : ''}" data-nav="${p.id}">${nav === p.id ? 'เลิกนำทาง' : 'นำทาง'}</button></div>`).join('');
}
/** แถบล่างของแผนที่: ปกติ กำลังเลือกจุดปัก หรือแก้หมุดที่เลือก */
export function mapBar(s: Sim, sel: PinS | undefined, on: boolean, nav: number): string {
  if (sel) return `<form class="pc" data-pin="${sel.id}"><div class="pk">${PIN_K.map(([ic, n], i) => `<button type="button" data-pk="${i}" class="${i === sel.i ? 'act' : ''}" aria-label="${n}">${ui(ic)}</button>`).join('')}</div><input maxlength="${PIN_N}" value="${esc(sel.n)}" placeholder="${PIN_K[sel.i][1]}" enterkeyhint="done" autocomplete="off"><div class="pb"><button type="button" data-nav="${sel.id}">${nav === sel.id ? 'เลิกนำทาง' : 'นำทาง'}</button><button type="button" class="del" data-pdel="${sel.id}">ลบ</button><button class="pri">เสร็จ</button></div></form>`;
  if (on) return '<p>แตะจุดที่อยากปัก</p><button data-phere>ตรงที่ยืนอยู่</button><button data-pmode>ยกเลิก</button>';
  return `<p>แตะแผนที่เพื่อชี้ให้เพื่อนเห็น</p>${s.board.p.length < PINS ? `<button class="pri" data-pmode>${ui('flag')}ปักหมุด</button>` : ''}`;
}
