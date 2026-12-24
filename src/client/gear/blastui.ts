/** ปุ่มและหน้าจอของกลุ่ม blast */
import { E, ES } from '../../shared/const';
import { BELLS, BLAST_R, CLOCK, bellAt } from '../../shared/gear/blast';
import { hasTool, type Item, type ItemDef } from '../../shared/items';
import type { S2C } from '../../shared/net';
import { ui } from '../icons';
import type { App } from '../main';
import type { Target } from '../near';
import { $, cls, el, put } from '../ui/dom';
import type { UiPart } from './ui';

export class BlastUi implements UiPart {
  /** กำลังเลือกเวลาให้นาฬิกาในกระเป๋า (u) หรือเรือนที่วางอยู่ (o) */ private set: { u: number; o: number } | null = null;
  /** ป้ายนับถอยหลังเหนือนาฬิกา (หมายเลขวัตถุ) และเหนือแท่งระเบิด (หมายเลขติดลบ) */ private tags = new Map<number, HTMLElement>();
  constructor(private app: App) {}
  clear(): void { this.set = null; for (const e of this.tags.values()) e.remove(); this.tags.clear(); }

  msg(m: S2C): void {
    if (m.k === 'edge' && m.t === E.opening && m.s & ES.broken) this.app.view?.terrain.breach(m.e);
    else if (m.k === 'fx' && m.t === 'dyn' && this.app.set.vib) { const s = this.app.sim, d = Math.hypot(m.x - s.x, m.z - s.z); if (d < 24) navigator.vibrate?.(d < 8 ? [110, 40, 90] : 60); }
  }
  buttons(_i: Item, d: ItemDef): [string, string, string?][] { return d.id === 'alarmclk' ? [['aset', 'ตั้งปลุก', 'pri']] : d.throws === 'blast' ? [['dlay', 'วางแล้วจุด', 'pri']] : []; }
  item(a: string, i: Item): void { if (a === 'aset') this.ask(i.u, 0); else if (a === 'dlay') this.lay(i); }
  /** วางแท่งระเบิดตรงหน้า: เรื่องที่รู้ได้ในเครื่องบอกทันที ไม่ต้องรอเซิร์ฟเวอร์ */
  private lay(i: Item): void { const { app } = this, s = app.sim, why = s.car ? 'ลงจากรถก่อน' : s.up ? 'ลงจากหอคอยก่อน' : hasTool(s.inv, 'fire') ? '' : 'ต้องมีไฟแช็ก'; if (why) { app.hud.say(why, 'warn'); app.snd.play('no', .35); return; } app.panels.close(); app.snd.play('tap', .35); s.cmd({ k: 'gear', o: 'dlay', id: i.u }); }
  tap(t: Target, op: string): boolean { if (op !== 'aset' || t.kind !== 'obj' || this.app.sim.w.objs.get(t.id)?.t !== CLOCK) return false; this.app.snd.play('tap', .35); this.ask(0, t.id); return true; }
  private ask(u: number, o: number): void { const { app } = this, s = app.sim; app.panels.close(); if (s.car || s.up) { app.hud.say(s.car ? 'ลงจากรถก่อน' : 'ลงจากหอคอยก่อน', 'warn'); app.snd.play('no', .35); return; } this.set = { u, o }; }
  press(a: string): boolean { if (!a.startsWith('bell')) return false; const n = a.slice(4); if (n === 'x') { this.set = null; this.app.snd.play('tap', .3); } else this.pick(+n); return true; }
  key(k: string): boolean { if (!this.set) return false; if (k === 'Escape') { this.set = null; return true; } const n = /^Digit([1-4])$/.exec(k); if (n) this.pick(+n[1] - 1); return !!n; }
  private pick(t: number): void { const q = this.set, s = this.app.sim; if (!q || !BELLS[t]) return; this.set = null; this.app.snd.play('ok', .3); s.cmd(q.o ? { k: 'gear', o: 'aset', n: q.o, t } : { k: 'gear', o: 'aset', id: q.u, t }); }
  bar(): { h: string; only?: boolean } | null { return this.set ? { only: true, h: `<div class="pl bh"><b>${ui('clock')}ให้ดังในอีก</b><small>${this.set.o ? 'ตั้งเรือนที่วางอยู่' : 'จะวางไว้ตรงที่ยืน'}</small></div><div class="bells">${BELLS.map((b, i) => `<button class="go" data-a="g:bell${i}">${b[1]}</button>`).join('')}</div><button data-a="g:bellx">${ui('x')}<b>ยกเลิก</b></button>` } : null; }

  frame(): void {
    const { app } = this, s = app.sim, v = app.view, q = this.set; if (q) { const o = q.o ? s.w.objs.get(q.o) : undefined; if (!s.ghostOk() || s.car || s.up || s.me.sl || (q.o ? !o || Math.hypot(o.x + .5 - s.x, o.z + .5 - s.z) > 2.2 : !s.inv.some(i => i.u === q.u))) this.set = null; } if (!v) return;
    const now = s.server, on = new Set<number>(); for (const c of s.kit.blast.clocks()) {
      const b = bellAt(c.bell, now); if (!b || Math.hypot(c.x - s.x, c.z - s.z) > (b > 1 ? 24 : 13)) continue; const [x, y, ok] = v.project(c.x, v.w.groundY(c.x, c.z) + .5, c.z); if (!ok) continue; on.add(c.id); let e = this.tags.get(c.id); if (!e) { e = el('div', 'bellm', `<b></b>`); $('.world', app.hud.root).append(e); this.tags.set(c.id, e); }
      const n = Math.max(1, Math.ceil((c.bell - now) / 1000)); cls(e, 'on', b > 1); put(e.firstElementChild!, ui('clock') + (b > 1 ? 'กำลังดัง' : n > 59 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : String(n))); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
    // ชนวนที่กำลังไหม้: นับถอยหลัง และเตือนเมื่อเรายืนอยู่ในระยะ
    for (const f of s.kit.blast.fuses.values()) {
      const d = Math.hypot(f.x - s.x, f.z - s.z), left = f.end - s.now; if (d > 22 || left < -.3) continue; const [x, y, ok] = v.project(f.x, v.w.groundY(f.x, f.z) + .55, f.z); if (!ok) continue; const id = -f.id; on.add(id); let e = this.tags.get(id); if (!e) { e = el('div', 'bellm', `<b></b>`); $('.world', app.hud.root).append(e); this.tags.set(id, e); }
      cls(e, 'on', d < BLAST_R + .6); put(e.firstElementChild!, `${ui('bomb')}${Math.max(1, Math.ceil(left))}${d < BLAST_R + .6 ? ' ถอยไป!' : ''}`); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
    for (const [id, e] of this.tags) if (!on.has(id)) { e.remove(); this.tags.delete(id); }
  }
}
