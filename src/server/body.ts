/** ร่างกายผู้เล่น ทุกครึ่งวินาที: เลือด แผล อุณหภูมิ ความเปียก หวัด ท้องเสีย ติดเชื้อ ความกลัว */
import { WK, airTemp, bleed, bleeding, hpCap, rotten, sunAt } from '../shared/body';
import { ACT, FL, MAP, clamp } from '../shared/const';
import { OBJS, VEHS } from '../shared/defs';
import { put } from '../shared/inv';
import { def, type Item } from '../shared/items';
import { PF, VF } from '../shared/net';
import { PROFS } from '../shared/recipes';
import { powered } from '../shared/state';
import { idx } from '../shared/world';
import { ZS, ZT, isGhost } from '../shared/zombies';
import { die, down } from './fight';
import { nursed } from './perks';
import type { Game } from './game';
import type { Why } from './gear/part';
import type { Pl } from './types';

const R = Math.random, rnd = (a: number, b: number): number => a + R() * (b - a);
/** ความเจ็บและชั่วโมงที่ใช้หาย ตามชนิดแผล (ช้ำ ข่วน ฉีก กัด ไหม้ กระดูกหัก แผลลึก) */
const PAIN = [0, 7, 17, 26, 18, 36, 30], HEAL = [1, 14, 30, 48, 40, 60, 54];
const cover = new Set(['bush', 'bamboo', 'banana', 'hay', 'fern']);
export const soft = (g: Game): number => [.55, 1, 1.25][g.opt.diff];
export const mask = (p: Pl): Item | undefined => p.inv.find(i => def(i.t).id === 'mask' && (i.c ?? 0) > 0);
/** บอกครั้งเดียวจนกว่าอาการจะหาย */
function note(g: Game, p: Pl, k: string, on: boolean, off: boolean, m: string, c = 'bad'): void { if (on && !p.note[k]) { p.note[k] = 1; g.tell(p, m, c); } else if (off && p.note[k]) delete p.note[k]; }

/** อากาศรอบตัว: รู้สึกกี่องศา ตัวแห้งเร็วแค่ไหน โดนฝนไหม */
function around(g: Game, p: Pl): { feel: number; dry: number; rain: number } {
  const w = g.w, roof = !!w.indoor(p.x, p.z) || !!g.gear?.roof(p), v = p.veh ? g.vehs.get(p.veh) : undefined, d = v && VEHS[v.k], cab = !!d && (!d.open && !(d.id === 'pickup' && p.seat > 1)), air = airTemp(g.hour, g.rain), sun = roof || cab ? 0 : sunAt(g.hour, g.rain);
  let feel = cab && v!.fl & VF.engine ? 25 : air + sun * 3.5 + (roof ? (g.night > .5 ? 1 : -2.5) : 0) + (p.sleep ? 1.5 : 0), dry = 21 * (1 + clamp((air - 25) * .12, 0, 1.4)) * (1 + sun * .6);
  w.near(p.x, p.z, 4, o => { const id = OBJS[o.t].id, q = w.objDist(o, p.x, p.z); if ((id === 'campfire' || id === 'torchstand') && q < 2.4 && (g.s.os.get(o.id)?.fire ?? 0) > 0) { const big = id === 'campfire'; feel += big ? 9 : 4; dry *= big ? 5 : 2; } else if (id === 'fan' && q < 3 && powered(g.s, o.x, o.z)) { feel -= 3.5; dry *= 1.5; } });
  return { feel, dry, rain: roof || cab || d?.id === 'tuktuk' ? 0 : g.rain };
}

export function survive(g: Game, dt: number): void {
  const hr = g.rate * dt, hour = g.hour, S = soft(g), N = g.opt.need, sec = hr / (24 / (g.opt.dayMin * 60));
  for (const p of g.live) {
    const s = p.s; if (p.down > 0) { p.down -= dt * (g.gear?.wheels.ease(p) ?? 1); if (p.down <= 0) die(g, p, p.downBy); continue; } if (p.saved) continue;
    // ── อากาศ ความเปียก อุณหภูมิ
    const A = around(g, p), b = p.eq.body ? p.inv.find(i => i.u === p.eq.body) : undefined, B = b && def(b.t), f0 = idx(Math.floor(p.x), Math.floor(p.z)), fast = p.run && p.spd > 2; let feel = A.feel + (fast ? 7 : p.spd > .5 ? .8 : 0); feel += (B?.warm ?? 0) * (feel > 30 ? .8 : 1);
    if (A.rain > .05) s.wt = Math.min(100, s.wt + 120 * A.rain * (1 - (B?.dry ?? 0)) * hr); else s.wt = Math.max(0, s.wt - A.dry * hr); if (!p.veh && g.w.floor[f0] === FL.paddy) s.wt = Math.max(s.wt, 35); else if (fast && feel > 36 && s.wt < 40) s.wt += 30 * hr;
    feel -= (feel < 30 ? 9 : 5) * s.wt / 100; const fever = s.si > 28 ? Math.min(3.2, .5 + (s.si - 28) * .045) * (p.buff.para > hour ? .35 : 1) : 0, want = 36.8 + (feel > 38 ? (feel - 38) * .42 : feel < 21 ? (feel - 21) * .24 : 0) + fever; s.bt += (want - s.bt) * (1 - Math.exp(-hr / (feel > 28 && s.bt < 36.5 ? .35 : feel < 30 && s.bt > 37.3 ? .55 : fast ? .8 : 1.1)));
    const hot = s.bt >= 38, cold = s.bt < 35.9, eff = (p.run ? 1.5 : 1) * (p.sleep ? .45 : 1);
    note(g, p, 'hot', s.bt >= 38.4 && !fever, s.bt < 37.7, 'ร้อนจนเริ่มหน้ามืด หาที่ร่มแล้วดื่มน้ำ', 'warn'); note(g, p, 'heat', s.bt >= 39.8 && !fever, s.bt < 38.6, 'ฮีตสโตรก! หยุดพักในร่มเดี๋ยวนี้'); note(g, p, 'cold', cold, s.bt > 36.2, 'หนาวจนตัวสั่น หาที่แห้งหรือผิงไฟ', 'warn');
    // ── หิว น้ำ ง่วง
    s.hu = Math.max(0, s.hu - 2.5 * N * hr * eff * (cold ? 1.25 : 1)); s.th = Math.max(0, s.th - 3.8 * N * hr * eff * (hot ? 1.6 : 1)); if (!p.sleep) s.re = Math.max(0, s.re - 4.2 * N * hr * (PROFS[p.prof].id === 'farmer' ? .75 : 1) * (s.co > 40 || s.bl < 70 ? 1.3 : 1));
    if (!N) { s.hu = Math.max(s.hu, 70); s.th = Math.max(s.th, 70); s.re = Math.max(s.re, 70); }
    // ── แผล เลือด การอักเสบ
    let loss = 0, pain = 0; const fed = s.hu > 30, wetD = s.wt > 50 ? 2 : 1;
    for (const w of s.w) {
      const o = 1 - w.h; loss += bleed(w); pain += PAIN[w.k] * o * (w.q ? .55 : 1) + w.i * 8; const slow = w.k === WK.frac ? (w.q ? 1 : .25) : w.k === WK.deep && !w.s ? .25 : w.q ? .6 + .5 * w.q : .35; w.h += hr / HEAL[w.k] * slow * (fed ? 1 : .5) * (s.bl < 65 ? .6 : 1) * (p.sleep ? 1.6 : 1); if (w.k === WK.frac) continue;
      if (w.q) w.d = Math.min(1.5, (w.d ?? 0) + hr / 15 * wetD * (w.k === WK.scratch ? .5 : 1)); w.i = w.c && (w.d ?? 0) < 1 ? Math.max(0, w.i - hr * .12) : Math.min(3, w.i + hr * (w.k === WK.scratch ? .02 : w.k === WK.deep ? .07 : .05) * wetD * S); if (w.i > 2) s.si = Math.min(100, s.si + hr);
    }
    if (s.w.some(w => w.h >= 1)) { if (s.w.some(w => w.h >= 1 && w.k === WK.frac)) g.tell(p, 'กระดูกติดแล้ว ถอดเฝือกได้', 'good'); s.w = s.w.filter(w => w.h < 1); }
    if (loss) { s.bl = Math.max(0, s.bl - loss * S * sec); if (loss > .05 && R() < dt * .35) g.fx('drip', p.x, p.z, { r: 30 }); } if (loss < .02) s.bl = Math.min(100, s.bl + (fed && s.th > 30 ? 1.6 : .4) * hr * (p.sleep ? 1.5 : 1));
    note(g, p, 'pale', s.bl < 78, s.bl > 86, 'หน้าเริ่มซีด เสียเลือดไปมากแล้ว', 'warn'); note(g, p, 'faint', s.bl < 58, s.bl > 66, 'หน้ามืด… ถ้าเลือดไม่หยุดจะหมดสติ');
    // ── ติดเชื้อจากรอยกัด
    if (p.infected) { s.si += 2.5 * hr; if (s.si > 30 && !(p.buff.fever > 0)) { p.buff.fever = 1; g.tell(p, 'ตัวร้อนจี๋ แผลที่โดนกัดเริ่มดำ… ต้องหาเซรั่ม', 'bad'); } if (s.si >= 100) { die(g, p, 'ติดเชื้อ'); continue; } } else { s.si = Math.max(0, s.si - 1.5 * hr); if (s.si < 5) p.buff.fever = 0; }
    // ── ศพเน่ารอบตัว
    let stink = 0; if (!p.veh) for (const c of g.corpses.values()) if (rotten(c.h, hour) && (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 20 && g.w.indoor(c.x, c.z) === g.w.indoor(p.x, p.z)) stink++;
    if (stink) { const m = mask(p); if (m) { m.c = Math.max(0, (m.c ?? 0) - hr); if (m.c <= 0) { p.inv.splice(p.inv.indexOf(m), 1); g.tell(p, 'หน้ากากอนามัยหมดสภาพแล้ว', 'warn'); p.dInv = true; } } if (s.po < 60) s.po += Math.min(4, stink) * 7 * S * (m ? .2 : 1) * hr; s.pa = Math.min(60, Math.max(s.pa, s.pa + (m ? .3 : 1.4) * dt)); p.stink = hour + .02; } note(g, p, 'stink', stink > 0, stink === 0 && !(p.stink > hour), 'กลิ่นศพเน่าเหม็นจนคลื่นไส้ ลากไปทิ้ง ฝัง หรือเผาเสีย', 'warn');
    // ── ท้องเสีย
    if (s.po > 0) {
      s.po = Math.max(0, s.po - 3.5 * hr * (p.sleep ? 1.5 : 1)); s.th = Math.max(0, s.th - s.po * .06 * hr); s.hu = Math.max(0, s.hu - s.po * .03 * hr); p.pukeT -= sec; if (s.po > 45 && !p.sleep && p.pukeT <= 0) { p.pukeT = rnd(45, 90); if (!p.veh) { g.stop(p); g.animate(p, ACT.puke, 1.8); p.cool = Math.max(p.cool, g.time + 1.8); } s.th = Math.max(0, s.th - 8); s.hu = Math.max(0, s.hu - 7); s.po -= 4; s.st *= .6; g.fx('puke', p.x, p.z, { p: p.id, a: +p.a.toFixed(2), r: 24 }); g.zeds.noise(p.x, p.z, 6); }
    }
    // ── หวัด
    if (cold || (s.wt > 55 && feel < 26)) s.co = Math.min(100, s.co + 14 * S * hr); else s.co = Math.max(0, s.co - (p.sleep ? 2.6 : 1.4) * (fed ? 1 : .6) * hr); note(g, p, 'flu', s.co >= 35, s.co < 25, 'เริ่มเป็นหวัดแล้ว เสียงไอจามจะเรียกซอมบี้', 'warn');
    if (s.co >= 35 && !p.sleep && !(p.buff.coldmed > hour)) { p.coughT -= dt; if (p.coughT <= 0) { p.coughT = rnd(20, 48) * (s.co > 65 ? .6 : 1); if (!p.anim && !p.veh) g.animate(p, ACT.cough, .8); const m = mask(p), sn = (p.fl & PF.sneak) > 0; g.fx('cough', p.x, p.z, { p: p.id, b: PROFS[p.prof].id === 'nurse' ? 1 : 0, r: 24 }); g.zeds.noise(p.x, p.z, sn ? 6 : 9); for (const q of g.live) if (q !== p && !m && !mask(q) && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 6.3) q.s.co = Math.min(34, Math.max(q.s.co, q.s.co + 6)); } }
    // ── ความกลัว
    let near = 0; for (const z of g.zeds.list) { const d = (z.x - p.x) ** 2 + (z.z - p.z) ** 2; if (d < 49) near += z.tgt === p.id ? 2 : isGhost(z.kind) ? 5 : .5; } const calm = p.buff.merit > hour ? .5 : 1; if (near) s.pa = Math.min(100, s.pa + Math.min(9, near * 1.4) * calm * dt * (1 - Math.min(.6, p.kills * .004))); else if (g.isNight && !p.light && !g.w.indoor(p.x, p.z) && s.pa < 34) s.pa += 1.4 * calm * dt; else s.pa = Math.max(0, s.pa - (g.live.some(q => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 8) ? 6 : 4) * dt);
    s.pn += (Math.min(100, (pain + (s.bt > 39 ? 18 : 0) + (s.po > 45 ? 14 : 0)) * (p.buff.para > hour ? .4 : 1)) - s.pn) * .25;
    // ── เลือดบนหลอด
    if (s.hu <= 0) s.hp -= 4 * hr; if (s.th <= 0) s.hp -= 8 * hr; if (s.si > 70) s.hp -= (s.si - 70) * .06 * hr; if (s.po > 70) s.hp -= 3 * hr; if (s.bt > 40) s.hp -= (s.bt - 40) * 16 * hr; if (s.bt < 35.1) s.hp -= (35.1 - s.bt) * 9 * hr;
    if (loss < .02 && s.hu > 20 && s.th > 20 && s.si < 55 && s.po < 55 && s.bt > 35.2 && s.bt < 39.6) s.hp += (5 + (s.hu > 70 ? 3 : 0)) * hr * (p.sleep ? 1.8 : 1) * (s.hp < 100 && nursed(g, p) ? 2 : 1); s.hp = Math.min(s.hp, hpCap(s));
    if (s.bl <= 42) down(g, p, 'เสียเลือดมาก'); else if (s.hp <= 0) down(g, p, s.bl < 60 || bleeding(s) ? 'เสียเลือดมาก' : s.bt > 40 ? 'ฮีตสโตรก' : s.bt < 35.1 ? 'ตัวเย็นเกินไป' : s.th <= 0 ? 'ขาดน้ำ' : s.hu <= 0 ? 'อดอาหาร' : s.po > 60 ? 'ท้องร่วงจนช็อก' : 'ป่วยหนัก');
    // ── มองเห็นยากง่ายแค่ไหนในสายตาซอมบี้
    p.hide = false; if (!p.veh) for (let j = -1; j <= 1 && !p.hide; j++) for (let i = -1; i <= 1; i++) if (g.w.at[f0 + j * MAP + i]?.some(q => cover.has(OBJS[g.w.objs.get(q)!.t].id))) { p.hide = true; break; } const rm = g.w.room[f0]; p.lit = rm > 0 && g.night > .3 && [...g.lit].some(i => g.w.lamps[i].room === rm) && powered(g.s, p.x, p.z) || g.base.beam(p.x, p.z);
  }
  for (const c of g.corpses.values()) if (c.rise && c.rise < g.time) { for (const p of g.live) if (p.drag === c.id) letGo(g, p); g.corpses.delete(c.id); g.all({ k: 'co-', id: c.id }); g.zeds.add(0, c.x, c.z, { st: ZT.getup, id: c.id, a: c.a, who: c.p, loot: g.conts.get('c' + c.id) ?? [] }); g.conts.delete('c' + c.id); g.fx('groan', c.x, c.z); if (c.p) g.say(`ศพของ${c.p.name}ลุกขึ้นมาแล้ว!`, 'bad'); }
}

// ───────── ลากศพ ─────────
export function letGo(g: Game, p: Pl, why: Why = ''): void { g.gear?.drop(p, why); if (!p.drag) return; const c = g.corpses.get(p.drag); p.drag = 0; delete p.s.dg; p.meKey = ''; if (c) g.all({ k: 'cm', id: c.id, x: +c.x.toFixed(2), z: +c.z.toFixed(2), a: +c.a.toFixed(2) }); }
/** ศพตามหลังคนลากเหมือนผูกเชือกสั้น ๆ */
export function dragStep(g: Game, p: Pl): void {
  const c = g.corpses.get(p.drag); if (!c || p.veh || p.down > 0 || p.dead || p.sleep) { letGo(g, p); return; } const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz); if (d > 3) { letGo(g, p); return; } if (d < .82) return;
  c.x = p.x + dx / d * .8; c.z = p.z + dz / d * .8; c.a = Math.atan2(dx, dz); if (g.tickN % 3 === 0) g.all({ k: 'cm', id: c.id, x: +c.x.toFixed(2), z: +c.z.toFixed(2), a: +c.a.toFixed(2) });
}
/** คืนผ้าเปื้อนเลือดเมื่อเปลี่ยนผ้าพันแผล */
export const oldCloth = (g: Game, p: Pl): void => { put(p.inv, g.item('dirtyrag')); p.dInv = true; };

