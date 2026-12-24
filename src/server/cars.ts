/** รถ: คนขับเป็นคนคำนวณการขับ เซิร์ฟเวอร์ตรวจความเร็ว น้ำมัน เสียง และการชน */
import { angDiff, angTo, clamp } from '../shared/const';
import { OT, VEHS } from '../shared/defs';
import { VF, type SnapV } from '../shared/net';
import { mul } from '../shared/perks';
import { edgeSolid, idx, inMap } from '../shared/world';
import { ZS, isGhost } from '../shared/zombies';
import type { Game } from './game';
import type { Pl, Veh } from './types';
import { sailTo } from './boats';

const R = Math.random, SPIKES = OT('spikes');
export function burst(g: Game, v: Veh): void { if (v.flat) return; v.flat = true; g.fx('burst', v.x, v.z); g.zeds.noise(v.x, v.z, 18); g.vehMsg(v); for (const id of v.seats) { const p = g.pls.get(id); if (p) g.tell(p, 'ยางแตก! รถส่ายและวิ่งได้ช้าลง', 'bad'); } }

export function drive(g: Game, p: Pl, m: SnapV): void {
  const v = g.vehs.get(p.veh); if (!v || p.seat !== 0 || v.id !== m.id || !Number.isFinite(m.x + m.z + m.a)) return; const d = VEHS[v.k], dist = Math.hypot(m.x - v.x, m.z - v.z);
  if (d.boat && !sailTo(g, v, m.x, m.z)) return;
  if (dist > v.budget + .6 || g.w.ray(v.x, v.z, m.x, m.z, edgeSolid) >= 0) { g.vehMsg(v); v.budget = Math.max(v.budget, 2); return; } v.budget -= dist; if (dist > .02 && !(v.fl & VF.engine) && !d.pedal && Math.abs(m.v) > 4) return;
  g.book.drive(p, v, dist);
  if (v.fuel > 0) { v.fuel = Math.max(0, v.fuel - mul(p, 'eco', .6) * dist * d.use * (.85 + .6 * (Math.abs(m.v) / d.top) ** 2) * (v.flat ? 1.3 : 1)); if (v.fuel <= 0) { v.fl &= ~VF.engine; g.tell(p, 'น้ำมันหมดแล้ว', 'bad'); g.vehMsg(v); } } v.x = m.x; v.z = m.z; v.a = m.a; v.v = clamp(m.v, -8, d.top * 1.15); v.steer = m.steer; const keep = v.fl & VF.engine; v.fl = keep | (m.fl & (VF.lights | VF.horn | VF.brake));
}
export function cars(g: Game, dt: number): void {
  const hr = g.rate * dt; for (const v of g.vehs.values()) {
    const d = VEHS[v.k], driver = g.pls.get(v.seats[0]); if (v.fl & VF.engine) v.bat = Math.min(100, v.bat + 45 * hr); else if (v.fl & VF.lights && !d.pedal) { v.bat = Math.max(0, v.bat - 28 * hr); if (v.bat <= 0) { v.fl &= ~VF.lights; g.vehMsg(v); } } v.budget = Math.min(v.budget + d.top * 1.3 * dt, d.top * 1.6); for (let i = 0; i < v.seats.length; i++) if (v.seats[i]) { const p = g.body(v.seats[i]); if (!p || p.veh !== v.id) { v.seats[i] = 0; continue; } p.x = v.x; p.z = v.z; } if (!driver) { v.v = 0; if (d.pedal && v.fl) { v.fl = 0; g.vehMsg(v); } continue; }
    if (v.fl & VF.engine) { v.fuel = Math.max(0, v.fuel - .0012 * dt * d.tank * .1 * mul(driver, 'eco', .6)); v.noise -= dt; if (v.noise <= 0) { v.noise = .8; g.noise(v.x, v.z, v.fl & VF.horn ? 46 : d.noise * mul(driver, 'hum', .5) * (.45 + .55 * Math.min(1, Math.abs(v.v) / 8))); } if (g.tickN % 100 === v.id % 100) g.vehMsg(v); if (v.hp < d.hp * .25 && R() < dt * .03) { v.fl &= ~VF.engine; g.fx('carstop', v.x, v.z); g.tell(driver, 'เครื่องสะดุดแล้วดับไป รถต้องซ่อมแล้ว', 'bad'); g.vehMsg(v); } }
    if (d.boat) { v.bat = 0; continue; } // เรือไม่ชนใคร ไม่มียาง ไม่มีแบต
    const sp = Math.abs(v.v); if (sp < 2.2) continue; const tx = Math.floor(v.x), tz = Math.floor(v.z); if (!v.flat && inMap(tx, tz)) for (const id of g.w.at[idx(tx, tz)] ?? []) { const o = g.w.objs.get(id); if (o?.t === SPIKES) { burst(g, v); g.objHp(o, 30); break; } } const s = Math.sin(v.a), c = Math.cos(v.a), ahead = Math.sign(v.v);
    for (const z of [...g.zeds.list]) {
      const dx = z.x - v.x, dz = z.z - v.z; if (dx * dx + dz * dz > 14) continue; const lx = dx * c - dz * s, lz = (dx * s + dz * c) * ahead; if (Math.abs(lx) > d.hw + .3 || lz < 0 || lz > d.hl + .45 || isGhost(z.kind) || z.cd > 50) continue;
      const heavy = z.kind === ZS.brute, dmg = sp * sp * 2.4 * d.mass, dead = g.zeds.damage(z, dmg, driver, { kd: 1, push: sp * .8, ax: dx + s * ahead * 2, az: dz + c * ahead * 2 }); g.fx('carhit', z.x, z.z, { a: +angTo(dx, dz).toFixed(2), b: Math.round(sp) }); g.hurtVeh(v, (heavy ? 26 : 5) * (d.mass < .4 ? 1.6 : 1) * mul(driver, 'ram', .33)); if (dead) g.xp(driver, 'mech', 2); if (heavy || d.mass < .3) { v.v *= .4; g.vehMsg(v); if (d.pedal) { if (sp > 4.2 && R() < (heavy ? .8 : .4)) for (const id of [...v.seats]) { const q = g.body(id); if (q) g.gear?.wheels.fall(q, v); } } else if (d.mass < .3 && sp > 7 && R() < .35) { g.exitVeh(driver); g.hurt(driver, 9, 'fall', 'ตกมอเตอร์ไซค์', v.x, v.z); } }
    }
    for (const b of g.beasts.list) if (!b.dead) { const dx = b.x - v.x, dz = b.z - v.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < d.hw + .25 && Math.abs(lz) < d.hl + .3 && b.cd < 40) g.beasts.hurt(b, sp * 9, null); }
    g.gang.ram(v, driver, sp, s, c, ahead, d.hw, d.hl, d.mass);
    if (!d.pedal) for (const p of g.live) if (!p.veh) { const dx = p.x - v.x, dz = p.z - v.z, lx = dx * c - dz * s, lz = (dx * s + dz * c) * ahead; if (Math.abs(lx) < d.hw + .2 && lz > 0 && lz < d.hl + .3 && sp > 5 && g.time > p.prot) { g.hurt(p, (sp - 4) * 2, 'veh', 'โดนรถชน', v.x, v.z); p.prot = g.time + 1; } }
  }
}
export { angDiff };
