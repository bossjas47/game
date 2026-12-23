/** หน้ากติกาเมือง: เลือกแบบเมืองหรือปรับทีละข้อ ใช้ทั้งตอนเปิดห้องใหม่และระหว่างเล่น */
import type { Options } from '../../shared/net';
import { PRESETS, RULE, RULES, changed, presetOf, presetOpt, ruleText, type Rule } from '../../shared/rules';
import { STARTS } from '../../shared/start';
import { ui } from '../icons';

/** ข้อที่ไม่มีผลเมื่อเมืองไม่มีซอมบี้ */
const MOOT = new Set<string>(['diff', 'spec', 'wave', 'infect']);
const row = (r: Rule, o: Options): string => `<div class="rl"><p><b>${r.n}</b>${r.d ? `<small>${r.d}</small>` : ''}</p><span class="seg">${r.o.map(([v, n], i) => `<button data-rk="${r.k}" data-ri="${i}" class="${v === o[r.k] ? 'act' : ''}">${n}</button>`).join('')}</span></div>`;
const rows = (o: Options): string => RULES.map(g => { const L = g.l.filter(r => o.zed || !MOOT.has(r.k)); return L.length ? `<h4>${g.n}</h4>${L.map(r => row(r, o)).join('')}` : ''; }).join('');
export const townName = (o: Options): string => presetOf(o)?.n ?? 'ปรับเอง';

/** กดแบบเมืองหรือตัวเลือก คืนกติกาชุดใหม่ ไม่ได้กดอะไรในหน้านี้คืน undefined */
export function pickRule(g: HTMLElement, o: Options): Options | undefined {
  const p = g.closest<HTMLElement>('[data-ps]')?.dataset.ps, r = g.closest<HTMLElement>('[data-rk]'); if (p) { const q = PRESETS.find(k => k.id === p); return q && { ...presetOpt(q, o.dayMin), home: o.home }; }
  const h = g.closest<HTMLElement>('[data-home]')?.dataset.home; if (h) return { ...o, home: +h }; const R = r && RULE.get(r.dataset.rk as keyof Options), v = R?.o[Number(r!.dataset.ri)]; return R && v ? { ...o, [R.k]: v[0] } : undefined;
}
/** ตอนเปิดห้องใหม่ lv 0 = แถวสรุป 1 = เลือกแบบเมืองกับจุดเริ่ม 2 = กางกติกาทุกข้อ */
export function townPick(o: Options, lv: number): string {
  const p = presetOf(o), d = p ? p.d : 'ปรับเองแล้วหลายข้อ แตะแบบเมืองเพื่อกลับไปค่าของแบบนั้น'; if (!lv) return `<button class="dc tsum" data-rall="1">${ui(p?.ic ?? 'gear')}<span><b>เมืองแบบ “${townName(o)}” เริ่มที่${STARTS[o.home].n}</b><small>${d}</small></span><em>เปลี่ยน</em></button>`;
  return `<section class="town"><h3>เมืองแบบไหน <small>เปลี่ยนทีหลังได้ตลอด</small></h3><div class="chips">${PRESETS.map(q => `<button data-ps="${q.id}" class="${q === p ? 'act' : ''}">${ui(q.ic)}${q.n}</button>`).join('')}</div><p>${d}</p><div class="rl"><p><b>เริ่มที่ไหน</b><small>${STARTS[o.home].d}</small></p><span class="seg st">${STARTS.map((s, i) => `<button data-home="${i}" class="${i === o.home ? 'act' : ''}">${s.n}</button>`).join('')}</span></div>${lv > 1 ? `<div class="rules">${rows(o)}</div>` : ''}<div class="tb"><button class="more" data-rall="${lv > 1 ? 1 : 2}">${ui('gear')}${lv > 1 ? 'ซ่อนกติกา' : 'ปรับทีละข้อ'}</button><button class="more" data-rall="0">${ui('check')}ใช้แบบนี้</button></div></section>`;
}
/** ระหว่างเล่น: o = ที่กำลังเลือกไว้ now = ที่ใช้อยู่จริง */
export function townPage(o: Options, now: Options, busy: boolean): string {
  const p = presetOf(o), ch = changed(now, o).filter(k => RULE.has(k)), bar = ch.length ? `<footer class="rbar"><p><b>เปลี่ยน ${ch.length} ข้อ</b><small>${ch.slice(0, 2).map(k => ruleText(k, o)).join(' · ')}${ch.length > 2 ? ' …' : ''}</small></p><button data-rno>ยกเลิก</button><button class="pri" data-ryes ${busy ? 'disabled' : ''}>${busy ? 'กำลังเปลี่ยน' : 'ใช้กติกานี้'}</button></footer>` : '';
  return `<header class="hd"><b>กติกาเมือง</b><span>ทุกคนในห้องปรับได้ มีผลทันที</span></header><div class="scroll rules"><div class="pz">${PRESETS.map(q => `<button data-ps="${q.id}" class="${q === p ? 'act' : ''}">${ui(q.ic)}<span><b>${q.n}</b><small>${q.d}</small></span></button>`).join('')}</div>${rows(o)}</div>${bar}`;
}
