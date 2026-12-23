/** กติกาเมืองมีผลกับโลกอย่างไร: คนในห้องปรับได้ตลอดเวลา ปิดระบบไหนก็เก็บข้อมูลไว้ เปิดใหม่แล้วเดินต่อ */
import type { Options } from '../shared/net';
import { RULE, changed, fixOpt, presetOf, ruleText } from '../shared/rules';
import { ZS, isGhost } from '../shared/zombies';
import type { Game } from './game';
import type { Pl } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
const SPECIAL = new Set<number>([ZS.brute, ZS.screamer, ZS.crawler]);

/** ผู้เล่นส่งกติกาชุดใหม่มา ส่งเฉพาะข้อที่เปลี่ยนก็ได้ */
export function setRules(g: Game, p: Pl, v: unknown): void {
  const was = { ...g.opt }, now = { ...fixOpt(v, was), home: was.home }, ch = changed(was, now); if (!ch.length) return;
  Object.assign(g.opt, now); g.dirty = true; g.all({ k: 'opt', opt: g.opt }); shift(g, was);
  const a = presetOf(was), b = presetOf(now), L = ch.filter(k => RULE.has(k));
  if (b && b !== a) g.big(`เมืองแบบ “${b.n}”`, `${p.name} เปลี่ยนกติกาเมือง`, 'good');
  else if (L.length) g.say(`${p.name} เปลี่ยนกติกาเมือง · ${L.slice(0, 3).map(k => ruleText(k, now)).join(' · ')}${L.length > 3 ? ` และอีก ${L.length - 3} ข้อ` : ''}`, 'info');
}

/** ปรับโลกให้ตรงกับกติกาใหม่ was = กติกาก่อนเปลี่ยน */
function shift(g: Game, was: Options): void {
  const o = g.opt, P = g.plan, s = g.s, h = s.hour, turn = (k: keyof Options): boolean => was[k] !== o[k];
  if (turn('util')) {
    if (o.util === 0) { P.powerOff = Math.min(P.powerOff, h); P.waterOff = Math.min(P.waterOff, h); }
    else { if (!s.power || !s.water) g.big('ไฟฟ้าและน้ำประปากลับมาแล้ว', '', 'good'); s.power = s.water = true; P.powerOff = Math.max(P.powerOff, h + rnd(24, 72)); P.waterOff = Math.max(P.waterOff, h + rnd(36, 96)); }
    g.envNow();
  }
  if (turn('wave') || turn('zed')) g.base.shift(was.wave > 1 && was.zed > 0); // ก่อนนับซอมบี้ ฝูงที่กำลังบุกจะได้กลับเป็นตัวธรรมดาก่อน
  if (turn('zed') || turn('diff') || turn('spec') || turn('ghost')) {
    const z = g.zeds; if (!o.ghost) for (const q of [...z.list]) if (isGhost(q.kind)) z.drop(q);
    if (!o.spec) z.thin(1e4, q => SPECIAL.has(q.kind)); const n = z.list.length, want = z.want; if (n > want * 1.15) z.thin(n - want); else if (n < want * .8) z.populate(want - n, 45);
  }
  if (turn('gang')) { if (o.gang) g.gang.back(); else g.gang.quit(); }
  if (turn('flood')) { if (o.flood) g.flood.again(); else g.flood.ebb(); }
  if (turn('story')) { if (o.story) { g.rehide(); g.story.back(); } else { g.story.off(); g.callOff(); } }
  if (turn('folk') && !o.folk) g.folk.hush();
  if (turn('need') && !o.need) for (const p of g.pls.values()) { p.s.hu = Math.max(p.s.hu, 80); p.s.th = Math.max(p.s.th, 80); p.s.re = Math.max(p.s.re, 80); p.meKey = ''; }
  if (turn('infect') && !o.infect) for (const p of g.pls.values()) if (p.infected) { p.infected = false; p.buff.fever = 0; }
}
