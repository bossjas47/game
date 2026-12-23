/** เลือกความสามารถพิเศษ: ตรวจระดับ เปลี่ยนใจ และบอกผู้เล่นเมื่อถึงขั้นใหม่ ผลของแต่ละอย่างอยู่ที่ระบบนั้น ๆ เอง (หา can(p, …)) */
import { PERKS, STEPS, SWAP_H, can, chosen } from '../shared/perks';
import { SKILLS, type Skill } from '../shared/recipes';
import type { Game } from './game';
import type { Pl } from './types';

const R = Math.random;
/** ผู้เล่นเลือกอย่างที่ i */
export function choose(g: Game, p: Pl, i: number): void {
  const k = PERKS[i]; if (!k || p.dead) return; if (g.lv(p, k.s) < STEPS[k.t]) { g.tell(p, `ต้องมี${SKILLS[k.s]}ระดับ ${STEPS[k.t]} ก่อน`, 'warn'); return; }
  const old = chosen(p.pk, k.s, k.t); if (old === k) return; const wait = (p.note.swap ?? 0) - g.hour;
  if (old && !g.opt.free && wait > 0) { g.tell(p, `เพิ่งเปลี่ยนไป เปลี่ยนได้อีกครั้งใน ${Math.ceil(wait)} ชั่วโมงเกม`, 'warn'); return; }
  p.pk = [...p.pk.filter(q => q !== old?.i), k.i]; if (old) p.note.swap = g.hour + SWAP_H; p.dInv = true; g.dirty = true; g.fx('level', p.x, p.z, { p: p.id }); g.tell(p, `${old ? 'เปลี่ยนเป็น' : 'ได้ความสามารถ'} “${k.n}” ${k.d}`, 'good');
}
/** ระดับเพิ่งขึ้นถึงขั้นที่เลือกได้ */
export function reached(g: Game, p: Pl, s: Skill, was: number, now: number): void { if (STEPS.some((at, t) => was < at && now >= at && !chosen(p.pk, s, t))) g.tell(p, `${SKILLS[s]}ถึงระดับ ${now} เลือกความสามารถพิเศษได้แล้วที่หน้าร่างกาย`, 'good'); }

/** โอกาสหนึ่งใน n */
export const oneIn = (n: number): boolean => R() < 1 / n;
/** ฮึดสุดท้าย: วันละครั้ง คืน true = ยังไม่ล้ม */
export function grit(g: Game, p: Pl): boolean {
  if (!can(p, 'grit') || g.hour < (p.note.grit ?? 0)) return false; p.note.grit = g.hour + 24; p.s.hp = 22; p.s.st = Math.max(p.s.st, 60); p.prot = g.time + 2.5; p.meKey = ''; g.tell(p, 'ฮึดสุดท้าย! ยังไม่ล้ม รีบถอยออกมา', 'good'); g.fx('heal', p.x, p.z, { p: p.id }); return true;
}
/** หมอประจำทีมอยู่ใกล้ ๆ */
export const nursed = (g: Game, p: Pl): boolean => g.live.some(q => can(q, 'medic') && !q.sleep && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 100);
/** กลิ่นอาหารมื้อใหญ่: แรงฟื้นเร็วขึ้นทั้งวง */
export function feast(g: Game, p: Pl): void { if (!can(p, 'feast')) return; for (const q of g.live) if (Math.hypot(q.x - p.x, q.z - p.z) < 10) { q.buff.energy = Math.max(q.buff.energy ?? 0, g.hour + 2); q.meKey = ''; } }
