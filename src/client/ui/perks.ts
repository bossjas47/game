/** หน้าเลือกความสามารถพิเศษ: แต่ละสายกางดูได้ มีสามขั้น ขั้นละสองอย่างให้เลือกหนึ่ง */
import { STEPS, chosen, openSteps, optionsOf } from '../../shared/perks';
import { SKILLS, SKILL_KEYS, levelOf, xpFor, type Skill } from '../../shared/recipes';
import { ui } from '../icons';
import type { Sim } from '../world';

/** สายที่ผู้เล่นกดกางหรือพับเอง */
const folds = new Map<string, boolean>();
/** กดหัวข้อของสาย คืน true ถ้าใช่ */
export function foldSkill(e: HTMLElement): boolean { const d = e.closest('.pks > summary')?.parentElement as HTMLDetailsElement | null | undefined; if (!d) return false; folds.set(d.dataset.sk!, !d.open); return true; }
/** ขั้นที่เลือกได้แล้วแต่ยังไม่ได้เลือก */
export const waiting = (s: Sim): number => openSteps(s.xp, s.pk).length;

/** จุดสามจุดข้างชื่อสาย: ว่าง เลือกได้ เลือกแล้ว */
export const dots = (s: Sim, k: Skill, lv: number): string => `<s>${STEPS.map((at, t) => `<i class="${chosen(s.pk, k, t) ? 'on' : lv >= at ? 'new' : ''}"></i>`).join('')}</s>`;
/** ปุ่มเข้าหน้านี้ในแท็บร่างกาย */
export function perkButton(s: Sim): string { const n = waiting(s); return `<button class="wide pkb${n ? ' pri' : ''}" data-pkon="1">${ui('level')}<span>${n ? `เลือกความสามารถพิเศษได้ ${n} อย่าง` : 'ความสามารถพิเศษ'}</span></button>`; }

export function perkPage(s: Sim): string {
  const open = openSteps(s.xp, s.pk), need = (k: Skill): number => open.filter(o => o[0] === k).length, L = SKILL_KEYS.map(k => ({ k, lv: levelOf(s.xp[k] ?? 0), n: need(k) })).sort((a, b) => +!!b.n - +!!a.n || b.lv - a.lv);
  return `<div class="pkp"><header class="hd rd"><button class="mini" data-pkon="0">${ui('back')}ร่างกาย</button><b>ความสามารถพิเศษ</b></header><div class="scroll"><p class="tip">ทุกสายเลือกได้หนึ่งอย่างที่ระดับ 3, 6 และ 9 ${s.opt.free ? 'เปลี่ยนใจได้ตลอด' : 'เปลี่ยนใจได้วันละครั้ง'}</p>${L.map(({ k, lv, n }) => `<details class="pks" data-sk="${k}"${folds.get(k) ?? n > 0 ? ' open' : ''}><summary><b>${SKILLS[k]}</b>${n ? `<em>เลือกได้ ${n}</em>` : ''}<span>ระดับ ${lv}</span>${dots(s, k, lv)}</summary>${STEPS.map((at, t) => step(s, k, lv, at, t)).join('')}</details>`).join('')}</div></div>`;
}
function step(s: Sim, k: Skill, lv: number, at: number, t: number): string {
  const has = chosen(s.pk, k, t), ok = lv >= at, x = s.xp[k] ?? 0, a = xpFor(lv), b = xpFor(lv + 1), part = ok ? 0 : (lv + Math.max(0, Math.min(1, (x - a) / (b - a)))) / at;
  return `<div class="pkr${ok ? '' : ' off'}"><h5>ระดับ ${at}${ok ? '' : `<i style="--v:${part.toFixed(2)}"></i>`}</h5>${optionsOf(k, t).map(p => `<button data-perk="${p.i}" class="${has === p ? 'act' : ''}"${ok ? '' : ' disabled'}><b>${has === p ? ui('check') : ok ? '' : ui('lock')}${p.n}</b><small>${p.d}</small></button>`).join('')}</div>`;
}
