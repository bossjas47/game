/** หน้าจอระหว่างเล่น: สภาพร่างกาย เพื่อนในทีม ปุ่มสัมผัส ปุ่มโต้ตอบ ข้อความ */
import { airTemp, conditions, needOf, urgency } from '../../shared/body';
import { PIN_K } from '../../shared/board';
import { DIR_N } from '../../shared/const';
import { OBJS, VEHS } from '../../shared/defs';
import { count } from '../../shared/inv';
import { T, def, hasTool, type Item } from '../../shared/items';
import { PF, VF } from '../../shared/net';
import { PROFS } from '../../shared/recipes';
import { NPC0, PS, WHO } from '../../shared/story';
import { ZT } from '../../shared/zombies';
import { item, ui } from '../icons';
import { perform, primary, second, targets, type Target } from '../near';
import { waiting } from './perks';
import type { App } from '../main';
import { GEAR_ICON } from '../gear/ui';
import { $, clock, cls, el, esc, put, wear } from './dom';
import { boatHud, tideChip } from './flood';
import { topGoal } from './goals';
import { gangGoal, gangWay, hot, menace, swapIcon } from './gang';
import { herdWay } from './turf';
import { isBand } from '../../shared/gang';
import { WILDS } from '../../shared/farmdata';
/** ปุ่มที่ได้ของชัดเจน ใช้ภาพของชิ้นนั้นแทนเส้นไอคอน */
const PIC: Record<string, string> = { eggs: 'egg', worm: 'worm', trapbait: 'worm', crabs: 'crab', dung: 'manure', fert: 'manure', trapget: 'fish' };

interface Mark { id: number; x: number; z: number; t: number; at: number; e: HTMLElement }
const WALKIE = T('walkie'), PING = ['ไปทางนี้', 'ระวัง', 'มีของ', 'เจอกันตรงนี้'];
export class Hud {
  root: HTMLElement; pad: HTMLElement; atk: HTMLElement; near: Target[] = []; private slow = 0; private tick = 0; private marks: Mark[] = []; private names = new Map<number, HTMLElement>(); private spot: HTMLElement; private hold: { k: string; t: number } | null = null; private fast = 0; private bigT = 0; private wIdx = 0; private hitT = 0; private slots: string[] = []; private slotT = 0; private words = new Map<number, { m: string; t: number }>(); private ways = new Map<string, HTMLElement>(); private tale = -1;
  constructor(private app: App, host: HTMLElement) {
    this.root = el('div', 'hud'); this.root.innerHTML = `
<div class="pad"></div><div class="world"></div>
<div class="vit"><div class="hpb"><b></b><i></i><span></span></div><div class="stb"><b></b></div><div class="needs" data-a="body"></div><div class="mates"></div></div>
<div class="clk"><span class="day"></span><span class="tm"></span><span class="wx"></span></div><div class="goal" data-a="quest"></div>
<div class="top"><button class="mic" data-a="mic" aria-label="เปิดปิดไมค์"><i></i><span></span></button><button data-a="map" aria-label="แผนที่">${ui('map')}</button><button data-a="team" aria-label="ทีมและแชท">${ui('chat')}</button><button data-a="set" aria-label="ตั้งค่า">${ui('gear')}</button></div>
<div class="log" aria-live="polite"></div><div class="big"><b></b><span></span></div><div class="cross"></div>
<div class="job" data-a="cancel"><i></i><span></span><em>แตะเพื่อยกเลิก</em></div>
<div class="acts"></div><div class="quick"></div>
<div class="bar"><button class="w0" data-a="swap"></button><button data-a="bag" aria-label="กระเป๋า">${ui('bag')}<em>กระเป๋า</em></button><button data-a="craft" aria-label="ประดิษฐ์">${ui('craft')}<em>ประดิษฐ์</em></button><button data-a="body" aria-label="ร่างกาย">${ui('body')}<em>ร่างกาย</em></button></div>
<div class="btns"><button class="atk" aria-label="โจมตี"><i class="arc"></i><span></span></button><button class="kick" data-d="kick" aria-label="ผลัก">${ui('push')}<em>ผลัก</em></button><button class="snk" data-d="sneak" aria-label="ย่อง">${ui('sneak')}<em>ย่อง</em></button><button class="lit" data-d="light" aria-label="ไฟฉาย">${ui('torch')}<em>ไฟฉาย</em></button><button class="rld" data-d="reload" aria-label="บรรจุกระสุน">${ui('reload')}<em>บรรจุ</em></button></div>
<div class="car"><div class="spd"><b></b><em>กม./ชม.</em></div><div class="fuel"><i></i></div><div class="cw"></div><button data-d="exit">${ui('exit')}<em>ลงรถ</em></button><button data-d="engine">${ui('key')}<em>สตาร์ท</em></button><button data-d="lights">${ui('torch')}<em>ไฟหน้า</em></button><button data-h="horn">${ui('horn')}<em>แตร</em></button><button class="brk" data-h="brake"><em>เบรก</em></button></div>
<div class="down"><b>คุณล้มลงแล้ว</b><span></span><i><u></u></i></div><div class="net"></div>`;
    host.append(this.root); this.pad = $('.pad', this.root); this.atk = $('.atk', this.root); this.spot = el('div', 'spot'); $('.world', this.root).append(this.spot);
    // ปุ่มระหว่างเล่นทำงานทันทีที่นิ้วแตะ ไม่รอ click เพราะมืออีกข้างมักคาจอยอยู่ แล้วเบราว์เซอร์จะไม่ส่ง click ให้นิ้วที่สอง
    const at = (e: Event): HTMLElement | null => (e.target as HTMLElement).closest<HTMLElement>('[data-d],[data-h],[data-a],[data-t],[data-q]');
    this.root.addEventListener('touchstart', e => { if (at(e)) e.preventDefault(); }, { passive: false });
    this.root.addEventListener('pointerdown', e => { const b = at(e); if (!b || e.button) return; e.preventDefault(); e.stopPropagation(); this.app.snd.unlock(); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 150); if (b.dataset.h) { this.app.held(b.dataset.h, true); const id = e.pointerId, off = (q: PointerEvent): void => { if (q.pointerId === id) { this.app.held(b.dataset.h!, false); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); } }; addEventListener('pointerup', off); addEventListener('pointercancel', off); return; } this.tap(b); });
    this.root.addEventListener('click', e => { const b = at(e); if (b && !e.detail) this.tap(b); }); // Enter บนแป้นพิมพ์และโปรแกรมช่วยอ่านหน้าจอ
  }
  private tap(b: HTMLElement): void { const { a, d, t, q, o } = b.dataset; if (t) { let k = this.near.find(n => n.kind + n.id === t); if (!k) { this.refresh(); k = this.near.find(n => n.kind + n.id === t); } if (k) this.app.interact(k, o!); else this.say('ไกลไปนิด เข้าใกล้อีกหน่อย', 'warn'); } else if (q) this.quick(q); else if (a ?? d) this.app.press((a ?? d)!); }
  show(on: boolean): void { cls(this.root, 'on', on); }

  // ───────── ปุ่มโต้ตอบ ─────────
  refresh(): void { const { app } = this, s = app.sim; this.near = app.state === 'play' && s.ghostOk() && !s.car && !app.gear.bar()?.only ? targets(s) : []; }
  /** ปุ่มที่ควรเด่นที่สุดตอนนี้ */
  get best(): Target | undefined { return this.near.find(t => t.kind + t.id === this.slots[0]) ?? this.near.find(t => t.score < 2); }
  /** ปุ่มไม่สลับที่ใต้นิ้วตอนเดิน: ปุ่มหลักอยู่ที่เดิมอย่างน้อยครึ่งวินาที และเปลี่ยนเมื่อมีอย่างอื่นใกล้กว่าชัดเจน เรื่องด่วน (เพื่อนล้ม) ขึ้นก่อนทันที */
  private order(L: Target[]): Target[] {
    const now = performance.now(), key = (t: Target): string => t.kind + t.id, old = this.slots.map(k => L.find(t => key(t) === k)); let r = L.slice(0, 3); const m = old[0];
    if (m && L[0].score > -1 && (now - this.slotT < 500 || m.score - L[0].score < .3)) { const keep = old.filter(t => !!t); r = [...keep, ...r.filter(t => !keep.includes(t))].slice(0, 3); }
    const k = r.map(key); if (k.join() !== this.slots.join()) { this.slots = k; this.slotT = now; } return r;
  }
  private acts(): void {
    const app0 = this.app, s = app0.sim, box = $('.acts', this.root); if (s.dead) { put(box, app0.watch ? `<button data-a="next">${ui('eye')}<b>ดูคนถัดไป</b></button><button class="go" data-a="respawn">${ui('body')}<b>เกิดใหม่</b></button>` : ''); return; } if (s.me.sl) { put(box, `<button class="go" data-a="wake">${ui('sun')}<b>ตื่น</b></button>`); return; } if (!s.ghostOk() || s.car || s.job || this.app.placing) { put(box, this.app.placing ? this.app.placeBar() : ''); return; }
    const gb = app0.gear.bar(); if (gb?.only) { put(box, gb.h); return; }
    const seen = new Set<string>(), L = this.near.filter(t => { if (t.score >= 2.2) return false; const k = t.kind + (t.kind === 'item' || t.kind === 'mate' || t.kind === 'beast' || t.kind === 'npc' ? t.id : primary(t).n); return seen.has(k) ? false : (seen.add(k), true); }), top = this.order(L).flatMap((t, i) => { const o = primary(t), q = i ? undefined : second(t); return [o, ...(q ? [q] : [])].map((c, j) => `<button class="${i || j ? '' : 'go'}${c.ok ? '' : ' no'}" data-t="${t.kind + t.id}" data-o="${c.op}">${this.icon(t, c.op)}<b>${esc(c.n)}</b></button>`); }).slice(0, 3).reverse(), rest = L.reduce((n, t) => n + t.ops.length, 0) - top.length; put(box, (rest > 0 && L.length ? `<button class="mo" data-a="more">${ui('more')}</button>` : '') + top.join('') + (gb?.h ?? ''));
  }
  icon(t: Target, op: string): string { if (t.kind === 'veh' && op.startsWith('seat') && VEHS[this.app.sim.vehs.get(t.id)?.d.k ?? 0].pedal) return ui('bike'); if (t.kind === 'npc' && isBand(t.id)) return swapIcon(this.app.sim, op); if (t.kind === 'item') { const i = this.app.sim.items.get(t.id); return i ? item(i.t) : ui('hand'); } if (t.kind === 'npc') { const f = this.app.sim.folk(t.id), q = f?.q === undefined ? undefined : WHO[f.w].want[f.q]; if (op === 'gift' && q) return item(T(q.i)); return ui(op === 'go' ? 'run' : op === 'talk' ? 'chat' : op === 'gift' ? 'give' : 'hand'); } const m: Record<string, string> = { dial: 'lock', crack: 'lock', force: 'lock', unlock: 'key', knock: 'hand', read: 'paper', cont: 'bag', open: 'exit', close: 'exit', climb: 'up', sleep: 'sleep', drink: 'water', fill: 'water', fillc: 'water', cook: 'food', light: 'pain', revive: 'body', heal: 'body', lamp: 'sun', dis: 'craft', chop: 'craft', cut: 'craft', plank: 'build', unplank: 'build', metal: 'shield', unmetal: 'shield', mend: 'craft', ofix: 'craft', rehang: 'build', climbt: 'tower', downt: 'exit', spot: 'spot', spotr: 'rot', pry: 'lock', kick: 'kick', smash: 'pain', fruit: 'food', harvest: 'food', feed: 'food', pet: 'hand', catch: 'hand', gas: 'drop', vgas: 'drop', vfix: 'craft', pray: 'wai', merit: 'wai', call: 'radio', inspect: 'radio', radio: 'radio', news: 'radio', home: 'flag', fish: 'water', gtoggle: 'battery', gfuel: 'drop', drag: 'push', dropc: 'drop', bury: 'craft', burn: 'pain', vtire: 'tire', vjump: 'battery', vbat: 'battery', vsip: 'drop', bathe: 'water', pack: 'bag', twater: 'water', feedc: 'food', sunsw: 'battery', sucker: 'food', look: 'eye', lead: 'run', tie: 'flag', mv: 'push', lift: 'up', note: 'letter', nestf: 'pain', nestb: 'pain', gate: 'shield', gmend: 'craft', gundo: 'craft', ...GEAR_ICON }; const k = op.split(':')[0], pic = k === 'hang' || k === 'brew' ? op.slice(5) : k === 'wild' && t.kind === 'obj' ? WILDS[OBJS[this.app.sim.w.objs.get(t.id)?.t ?? 0].id]?.out : k === 'unhang' ? this.app.sim.os.get(t.id)?.rack?.k : k === 'unbrew' ? this.app.sim.os.get(t.id)?.crock?.k : PIC[k]; if (pic) return item(T(pic)); return ui(k === 'seat' ? 'key' : k === 'plant' ? 'food' : k === 'part' ? 'radio' : m[k] ?? 'hand'); }
  /** หมุดที่กำลังนำทางไปหา 0 = ไม่มี */ nav = 0;
  /** ปุ่มลัดเมื่อจำเป็น: ทำแผล ดื่มน้ำ กินข้าว */
  private quicks(): void {
    const { app } = this, s = app.sim, m = s.me, r: string[] = [], V = app.voice, air = !app.local && !s.dead && V.radio; if (air) r.push(`<button class="air${V.tx ? ' act' : ''}" data-a="air">${item(WALKIE)}<em>${V.tx ? 'กำลังส่ง' : 'วิทยุ'}</em></button>`); if (s.ghostOk() && !s.job && !app.placing) {
      const cure = (n: string, ic: string): boolean => { const q = this.first(i => def(i.t).id === n && (i.c ?? 1) > 0); if (q) r.push(`<button data-q="u${q.u}">${item(q.t)}<em>${ic}</em></button>`); return !!q; }, care = this.care(); if (care) r.push(care); if (m.po > 20 && count(s.inv, 'water')) cure('ors', 'เกลือแร่'); if (m.co >= 35 && !m.buff?.includes('coldmed')) cure('coldmed', 'แก้หวัด'); if (m.wt > 55 && (s.rain < .05 || s.w.indoor(s.x, s.z))) cure('pakaoma', 'เช็ดตัว');
      if (!care && m.pn > 45) { const p = this.first(i => !!def(i.t).med?.pain); if (p) r.push(`<button data-q="u${p.u}">${item(p.t)}<em>แก้ปวด</em></button>`); }
      if (m.th < 45) { const w = this.first(i => def(i.t).id === 'water' ? (i.c ?? 0) > 0 && i.f !== -1 : (def(i.t).eat?.t ?? 0) > 8); if (w) r.push(`<button data-q="u${w.u}">${item(w.t)}<em>ดื่ม</em></button>`); } if (m.hu < 42) { const f = s.inv.filter(i => (def(i.t).eat?.h ?? 0) > 8 && !def(i.t).raw && !(def(i.t).eat?.sick ?? 0)).sort((a, b) => (def(b.t).eat!.h ?? 0) - (def(a.t).eat!.h ?? 0))[0]; if (f) r.push(`<button data-q="u${f.u}">${item(f.t)}<em>กิน</em></button>`); }
      const h = s.held; if (h && def(h.t).gun && (h.c ?? 0) === 0 && !count(s.inv, def(h.t).gun!.ammo)) r.push(`<button class="bad" data-q="melee">${ui('swap')}<em>กระสุนหมด</em></button>`);
      r.push(...app.gear.quick()); }
    put($('.quick', this.root), r.slice(0, (innerWidth < innerHeight ? 3 : 4) + +air).join(''));
  }
  /** ปุ่มทำแผลที่เร่งด่วนที่สุดเท่าที่มีของ */
  private care(): string {
    const N: Record<string, [string[], string]> = { bandage: [['bandage', 'rag', 'firstaid', 'fieldkit'], 'พันแผล'], stitch: [['suture'], 'เย็บแผล'], splint: [['splint'], 'ดามกระดูก'], clean: [['betadine', 'firstaid', 'fieldkit', 'liquor'], 'ล้างแผล'], change: [['bandage', 'rag'], 'เปลี่ยนผ้า'] };
    for (const w of [...this.app.sim.me.w].sort((a, b) => urgency(b) - urgency(a))) { const q = N[needOf(w)]; if (!q) continue; let it: Item | undefined; for (const id of q[0]) if ((it = this.first(i => def(i.t).id === id && (i.c ?? 1) > 0))) break; if (it) return `<button class="${urgency(w) >= 30 ? 'bad' : ''}" data-q="heal">${item(it.t)}<em>${q[1]}</em></button>`; } return '';
  }
  private first(f: (i: Item) => boolean): Item | undefined { return this.app.sim.inv.find(f); }
  private quick(q: string): void { const s = this.app.sim; this.app.snd.play('tap', .4); if (q === 'heal') s.cmd({ k: 'heal' }); else if (q === 'melee') this.swap(true); else s.cmd({ k: 'use', u: +q.slice(1) }); }
  /** สลับอาวุธที่มีในกระเป๋า */
  swap(melee = false): void { const s = this.app.sim, w = s.inv.filter(i => { const d = def(i.t); return melee ? d.melee : (d.melee && (d.cat === 'weapon' || d.melee.dmg > 30)) || d.gun || d.throws || d.light; }).sort((a, b) => (def(b.t).melee?.dmg ?? 0) - (def(a.t).melee?.dmg ?? 0)); if (!w.length) { this.say('ไม่มีอาวุธในกระเป๋า', 'warn'); return; } const i = w.findIndex(k => k.u === s.eq.main), n = w[melee ? 0 : (i + 1) % w.length]; s.cmd({ k: 'eq', s: 'main', u: n.u }); s.eq.main = n.u; this.app.snd.play('equip', .4); this.tick = 0; void this.wIdx; }

  // ───────── ข้อความ ─────────
  say(m: string, c = 'info', who = ''): void { const b = $('.log', this.root), last = b.lastElementChild as HTMLElement | null, txt = who ? `<b>${esc(who)}</b> ${esc(m)}` : esc(m); if (last && last.dataset.m === txt && last.dataset.n) { const n = +last.dataset.n + 1; last.dataset.n = String(n); last.innerHTML = `${txt} <u>×${n}</u>`; last.style.animation = 'none'; void last.offsetWidth; last.style.animation = ''; return; } const e = el('p', c, txt); e.dataset.m = txt; e.dataset.n = '1'; b.append(e); while (b.children.length > (innerHeight < 480 ? 4 : 6)) b.firstElementChild!.remove(); if ($('.big', this.root).classList.contains('on')) this.clearOf(); setTimeout(() => e.remove(), who ? 11000 : 6500); }
  big(m: string, s: string, c = ''): void { const b = $('.big', this.root); b.className = 'big on ' + c; b.children[0].textContent = m; b.children[1].textContent = s; this.clearOf(); clearTimeout(this.bigT); this.bigT = window.setTimeout(() => b.classList.remove('on'), 4200); }
  /** ข้อความใหญ่อยู่ใต้ข้อความเล็กเสมอ ไม่ทับกันบนจอเตี้ย */
  private clearOf(): void { const b = $('.big', this.root), l = $('.log', this.root), y = l.childElementCount ? l.getBoundingClientRect().bottom + 6 : 0; b.style.top = y > innerHeight * .26 ? `${Math.round(Math.min(y, innerHeight * .56))}px` : ''; }
  /** รอให้ข้อความใหญ่อันก่อนจบ แล้วค่อยขึ้น */
  private later(m: string, s: string, n = 0): void { if (n < 6 && $('.big', this.root).classList.contains('on')) { setTimeout(() => this.later(m, s, n + 1), 1200); return; } if (this.app.state !== 'play') return; this.big(m, s, 'good'); this.app.snd.play('gong', .5); }
  /** คำพูดลอยเหนือหัวคนในเรื่อง คืน false ถ้าไม่เห็นตัวเขาบนจอ (คนที่ฐานพูดกันเองนอกจอไม่ต้องขึ้นให้รก) */
  speak(id: number, m: string): boolean { const { sim, scene, view } = this.app, l = scene?.labels.find(q => q.id === id); if (!l || !view || l.x < 10 || l.y < 40 || l.x > view.width - 10 || l.y > view.height - 20) return sim.folk(id)?.s === PS.home; this.words.set(id, { m, t: sim.now + 3.4 + m.length * .055 }); return true; }
  hit(b: number): void { const c = $('.cross', this.root); c.className = 'cross k' + b; this.hitT = .18; if (this.app.set.vib) navigator.vibrate?.(b === 2 ? 26 : 12); }
  net(m: string): void { const n = $('.net', this.root); put(n, m ? `${ui('radio')}<span>${esc(m)}</span>` : ''); cls(n, 'on', !!m); }
  ping(id: number, x: number, z: number, t: number): void { this.marks = this.marks.filter(m => { if (m.id === id && (m.t < 8 ? t < 8 : m.t === t)) { m.e.remove(); return false; } return true; }); const e = el('div', 'ping' + (t === 8 ? ' help' : t === 9 ? ' drop' : t === 10 ? ' siege' : ''), `<i>${ui(t === 8 ? 'body' : t === 9 ? 'bag' : t === 10 ? 'skull' : 'target')}</i><span></span>`); $('.world', this.root).append(e); this.marks.push({ id, x, z, t, at: this.app.sim.now, e }); }
  get pings(): Mark[] { return this.marks; }
  clear(): void { for (const m of this.marks) m.e.remove(); this.marks = []; for (const e of this.names.values()) e.remove(); this.names.clear(); this.words.clear(); for (const e of this.ways.values()) e.remove(); this.ways.clear(); this.tale = -1; this.nav = 0; $('.log', this.root).textContent = ''; }

  // ───────── ทุกเฟรม ─────────
  frame(dt: number): void {
    const { app } = this, s = app.sim, v = app.view!, W = v.width, H = v.height; if (this.hitT > 0) { this.hitT -= dt; if (this.hitT <= 0) $('.cross', this.root).className = 'cross'; }
    this.fast -= dt; if (this.fast <= 0) { this.fast = .12; this.refresh(); this.acts(); } this.tick -= dt; if (this.tick <= 0) { this.tick = .2; this.vitals(); } this.slow -= dt; if (this.slow <= 0) { this.slow = .5; this.quicks(); this.mates(); this.goal(); } this.mic();
    // ชื่อเพื่อนและคนในเรื่อง เป็นลูกศรชี้ตำแหน่งเมื่ออยู่นอกจอ
    const on = new Set<number>(); for (const l of app.scene!.labels) {
      if (l.id === s.id) continue; const m = 26, out = l.x < m || l.y < m || l.x > W - m || l.y > H - m, npc = l.id >= NPC0, f = s.folk(l.id), t = npc ? this.words.get(l.id) : undefined, say = !!t && t.t > s.now;
      // คนในเรื่องไม่ให้รกจอ: นอกจอชี้เฉพาะคนที่พาอยู่หรือล้มลง ในจอขึ้นชื่อเมื่ออยู่ใกล้หรือกำลังพูด
      if (npc && !l.down && !(f?.s === PS.follow && f.l === s.id) && (out || (!say && l.d > (f?.s === PS.call ? 26 : f?.s === PS.home && f.q === undefined ? 5 : 12)))) continue;
      on.add(l.id); let e = this.names.get(l.id); if (!e) { e = el('div', npc ? 'name npc' : 'name', '<b></b><i><u></u></i>' + (npc ? '<q></q>' : '')); $('.world', this.root).append(e); this.names.set(l.id, e); } const p = s.pubOf(l.id); let x = l.x, y = l.y;
      if (npc) { cls(e, 'say', say && !out); if (say && e.children[2].textContent !== t!.m) e.children[2].textContent = t!.m; cls(e, 'ok', l.hp > 99); cls(e, 'sos', f?.s === PS.call); cls(e, 'ask', f?.s === PS.home && f.q !== undefined); }
      if (isBand(l.id)) cls(e, 'foe', hot(s, l.id));
      if (out) { const k = this.edge(l.x, l.y, W, H, 40); x = k[0]; y = k[1]; } cls(e, 'out', out); cls(e, 'dn', l.down); const spk = app.voice.talking(l.id); cls(e, 'talk', l.talk && !spk); cls(e, 'spk', spk === 1); cls(e, 'air', spk === 2); const nm = (p?.name ?? '') + (out ? ` ${Math.round(l.d)} ม.` : ''); if (e.children[0].textContent !== nm) e.children[0].textContent = nm; (e.children[1].firstElementChild as HTMLElement).style.width = l.hp + '%'; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    for (const [id, e] of this.names) if (!on.has(id)) { e.remove(); this.names.delete(id); }
    for (let i = this.marks.length - 1; i >= 0; i--) { const m = this.marks[i]; if (s.now - m.at > (m.t === 9 ? 180 : m.t === 8 || m.t === 10 ? 60 : 14)) { m.e.remove(); this.marks.splice(i, 1); continue; } const [px, py] = v.project(m.x, .6, m.z), d = Math.hypot(m.x - s.x, m.z - s.z), out = px < 30 || py < 40 || px > W - 30 || py > H - 40, [x, y] = out ? this.edge(px, py, W, H, 44) : [px, py]; m.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const t = `${m.t === 9 ? 'ลังเสบียง ' : m.t === 10 ? 'ฝูงใหญ่ ' : m.t === 8 ? 'ช่วยด้วย ' : m.t ? PING[m.t] + ' ' : ''}${Math.round(d)} ม.`; if (m.e.children[1].textContent !== t) m.e.children[1].textContent = t; }
    // ป้ายชี้ทางไปหาคนที่ขอความช่วยเหลือ และกลับธงฐานระหว่างพาคนเดิน
    const cl = s.story.call, fl = s.flag, go: [string, string, number, number, string][] = []; if (cl) go.push(['sos', 'folk', cl.x, cl.z, WHO[cl.w].n]); if (fl && s.story.ppl.some(p => p.s === PS.follow && p.l === s.id)) go.push(['home', 'flag', fl.x + .5, fl.z + .5, 'ฐาน']);
    const gw = gangWay(s) ?? herdWay(s); if (gw) go.push(gw);
    if (this.nav) { const p = s.board.p.find(q => q.id === this.nav); if (!p) this.nav = 0; else if (Math.hypot(p.x - s.x, p.z - s.z) < 5) { this.nav = 0; this.say(`ถึง “${p.n}” แล้ว`, 'good'); app.snd.play('ok', .4); } else go.push(['nav', PIN_K[p.i][0], p.x, p.z, p.n]); }
    const fw = app.fun.way(); if (fw) go.push(fw); go.push(...app.gear.ways());
    for (const [k, ic, gx, gz, n] of go) { const d = Math.hypot(gx - s.x, gz - s.z), [px, py] = v.project(gx, .6, gz), out = px < 36 || py < 60 || px > W - 36 || py > H - 60; let e = this.ways.get(k); if (!out && d < 14) { if (e) { e.remove(); this.ways.delete(k); } continue; } if (!e) { e = el('div', 'ping way ' + k, `<i>${ui(ic)}</i><span></span>`); $('.world', this.root).append(e); this.ways.set(k, e); } const [x, y] = out ? this.edge(px, py, W, H, 46) : [px, py]; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const t = `${n} ${Math.round(d)} ม.`; if (e.children[1].textContent !== t) e.children[1].textContent = t; }
    for (const [k, e] of this.ways) if (!go.some(g => g[0] === k)) { e.remove(); this.ways.delete(k); }
    const b = this.best; if (b && s.ghostOk() && !s.car && !s.job && !app.panel) { const [x, y, ok] = v.project(b.x, b.y, b.z); this.spot.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; cls(this.spot, 'on', ok); const t = b.n; if (this.spot.textContent !== t) this.spot.textContent = t; } else cls(this.spot, 'on', false);
    // แถบงานที่กำลังทำ
    const j = $('.job', this.root); cls(j, 'on', !!s.job); if (s.job) { const k = Math.min(1, (s.now - s.job.t) / Math.max(.1, s.job.d)); (j.children[0] as HTMLElement).style.transform = `scaleX(${k.toFixed(3)})`; if (j.children[1].textContent !== s.job.n) j.children[1].textContent = s.job.n; }
    const c = Math.max(0, s.cool - s.now); this.atk.style.setProperty('--c', c > .05 ? Math.min(1, c / Math.max(.2, app.lastCool)).toFixed(2) : '0'); cls(this.atk, 'man', !!app.input.atk?.man);
  }
  /** จุดริมจอในทิศนั้น เว้นแถบบนกับปุ่มล่างไว้ */
  edge(x: number, y: number, W: number, H: number, m: number): [number, number] { const cx = W / 2, cy = H / 2, dx = x - cx, dy = y - cy, top = W < H ? 150 : 92, low = W < H ? 104 : 112, k = Math.min((cx - m) / Math.max(1, Math.abs(dx)), (cy - (dy < 0 ? top : low)) / Math.max(1, Math.abs(dy))); return [cx + dx * k, cy + dy * k]; }
  private vitals(): void {
    const { app, root } = this, s = app.sim, m = s.me, q = $('.hpb', root); q.style.setProperty('--v', String(m.hp / 100)); cls(q, 'low', m.hp < 32); put(q.children[2], String(Math.ceil(m.hp))); const st = $('.stb', root); st.style.setProperty('--v', String(Math.min(m.st, s.stam) / 100)); cls(st, 'low', m.st < 18);
    const N: string[] = [], n = (ic: string, v: number, bad: boolean, t: string): void => { N.push(`<span class="${bad ? 'bad' : ''}" style="--v:${v.toFixed(2)}" title="${t}">${ui(ic)}</span>`); }; for (const c of conditions(m).slice(0, 6)) n(c.ic, c.v, c.bad === 2, c.n); if (m.hu < 60) n('food', m.hu / 100, m.hu < 22, 'หิว'); if (m.th < 60) n('water', m.th / 100, m.th < 22, 'กระหาย'); if (m.re < 45) n('sleep', m.re / 100, m.re < 15, 'ง่วง'); if (m.pa > 35) n('panic', m.pa / 100, m.pa > 70, 'ตกใจ'); if (m.pn > 25) n('pain', m.pn / 100, m.pn > 60, 'ปวด'); if (s.load > s.cap) n('heavy', Math.min(1, s.load / s.cap - 1), true, 'แบกหนักเกิน'); put($('.needs', root), N.join(''));
    const h = ((s.hour % 24) + 24) % 24, nt = h < 5.8 || h > 18.6; put($('.day', root), `วัน ${s.day}`); put($('.tm', root), clock(s.hour)); put($('.wx', root), ui(s.rain > .25 ? 'rain' : nt ? 'moon' : 'sun') + `<i>${Math.round(airTemp(s.hour, s.rain))}°</i>`); cls($('.clk', root), 'nt', nt);
    tideChip(s, $('.clk', root)); boatHud(s, root);
    const w = s.held, d = w && def(w.t), k = w ? wear(w) : -1, wb = $('.w0', root); put(wb, (w ? item(w.t) : ui('hand')) + `<em>${d ? (d.gun ? (w.j ? 'ขัดลำ!' : `${w.c ?? 0}/${count(s.inv, d.gun.ammo)}`) : d.throws ? `×${w.n}` : esc(d.n)) : 'มือเปล่า'}</em>${k >= 0 && !d?.gun ? `<u style="--v:${k.toFixed(2)}"></u>` : ''}`); put(this.atk.children[1], w && (d!.melee || d!.gun || d!.throws) ? item(w.t) : ui('hand')); cls($('.rld', root), 'hide', !d?.gun); cls($('.rld', root), 'hot', !!d?.gun && ((w!.c ?? 0) === 0 || !!w!.j)); put($('.rld em', root), w?.j ? 'กระชาก' : 'บรรจุ'); cls($('.lit', root), 'hide', !s.inv.some(i => def(i.t).light)); cls($('.lit', root), 'act', !!m.lt); cls($('.snk', root), 'act', app.input.sneak);
    const car = s.car, C = $('.car', root); cls(root, 'driving', !!car); cls(root, 'pass', !!car && s.seat !== 0); if (car) { const D = VEHS[car.d.k], on = (car.s.fl & VF.engine) > 0; put($('.spd b', C), String(Math.round(Math.abs(car.s.v) * 3.6))); ($('.fuel i', C)).style.transform = `scaleX(${(car.d.fuel / D.tank).toFixed(2)})`; cls($('.fuel', C), 'low', car.d.fuel < D.tank * .15); put($('.cw', C), [car.d.flat ? 'ยางแบน' : '', D.id !== 'moto' && !D.pedal && car.d.bat < 25 ? `แบตอ่อน ${Math.floor(car.d.bat)}%` : '', car.d.hp < D.hp * .3 ? D.pedal ? 'จักรยานใกล้พัง' : 'เครื่องใกล้พัง' : '', D.pedal && s.kit.wheels.tired ? 'เหนื่อย พักก่อน' : ''].filter(Boolean).map(t => `<span>${t}</span>`).join('')); cls(C, 'bike', !!D.pedal); put($('[data-h=horn] em', C), D.pedal ? 'กระดิ่ง' : 'แตร'); const b = C.querySelector('[data-d=engine]')!; put(b.querySelector('em')!, on ? 'ดับเครื่อง' : 'สตาร์ท'); cls(b, 'hot', !on); cls(b, 'act', on); cls(C.querySelector('[data-d=lights]')!, 'act', (car.s.fl & VF.lights) > 0); }
    const dn = $('.down', root); cls(dn, 'on', s.down && !s.dead); if (s.down) { const t = m.dn ?? 0; put(dn.children[1], `รอเพื่อนมาช่วยภายใน ${Math.ceil(t)} วินาที`); (dn.children[2].firstElementChild as HTMLElement).style.width = t / 60 * 100 + '%'; }
    const U = app.view!.post.fin.uniforms; U.hurt.value += (Math.min(1, Math.max(0, (55 - m.hp) / 55)) - U.hurt.value) * .3; U.panic.value += (m.pa / 100 - U.panic.value) * .2; U.sick.value += (Math.max(0, m.si - 20) / 80 - U.sick.value) * .2; U.dead.value += ((s.dead ? 1 : s.down ? .6 : m.sl ? .75 : 0) - U.dead.value) * .25;
  }
  /** ปุ่มไมค์: วงรอบปุ่มขยายตามความดังที่พูด */
  private micK = ''; private mic(): void {
    const V = this.app.voice, b = $('.mic', this.root), k = this.app.local ? 'no' : V.busy ? 'busy' : !V.on ? 'off' : V.tx && V.radio ? 'air' : 'on', t = k + (k === 'on' || k === 'air' ? Math.round(V.ring * 12) + (V.level === 3 ? '!' : '') : ''); if (t === this.micK) return; this.micK = t; b.className = 'mic ' + k + (V.level === 3 ? ' loud' : ''); (b.children[0] as HTMLElement).style.transform = `scale(${(1 + V.ring * .42).toFixed(2)})`; (b.children[0] as HTMLElement).style.opacity = V.ring > 0 ? '1' : '0'; put(b.children[1], ui(k === 'on' || k === 'air' ? 'mic' : 'micoff'));
  }
  private mates(): void {
    const s = this.app.sim, V = this.app.voice; cls($('.bar [data-a=body]', this.root), 'pkn', waiting(s) > 0); put($('.mates', this.root), s.mates().filter(p => p.on || p.dead).map(p => { const r = s.pls.get(p.id), hp = p.dead ? 0 : r?.s.hp ?? -1, dn = r && r.s.fl & PF.down; return `<div class="${p.dead ? 'dead' : dn ? 'dn' : ''}">${p.dead ? ui('skull') : dn ? ui('body') : V.talking(p.id) ? ui(V.talking(p.id) === 2 ? 'radio' : 'spk', 'sp') : r && r.s.fl & PF.sleep ? ui('sleep') : r && r.s.ail & 1 ? ui('blood') : r && r.s.ail & 4 ? ui('sick') : ''}<b>${esc(p.name)}</b>${hp >= 0 ? `<i style="--v:${(hp / 100).toFixed(2)}"></i>` : '<i class="far"></i>'}</div>`; }).join(''));
  }
  /** พลังของธงฐานเป็น % */
  private flagHp(): string { const s = this.app.sim, f = s.flag; if (!f) return ''; const p = Math.ceil((s.os.get(f.id)?.hp ?? 1e9) / OBJS[s.w.objs.get(f.id)!.t].hp! * 100); return p < 100 ? ` · ธง ${p}%` : ''; }
  /** ขึ้นข้อความเมื่อจบตอนหนึ่งของเรื่อง */
  private saga(): void {
    if (!this.app.sim.opt.story) { this.tale = -1; return; } const C = this.app.sim.tale, now = C.reduce((n, c, i) => n | (c.done ? 1 << i : 0), 0), old = this.tale; this.tale = now; if (old < 0) return; const i = C.findIndex((_, k) => (now & ~old) >> k & 1); if (i < 0) return; const next = C.find(c => !c.done); this.later(`สำเร็จ: ${C[i].n}`, next ? `ต่อไป: ${next.n}` : 'ครบทุกตอนของเรื่องแล้ว');
  }
  private goal(): void {
    this.saga(); const s = this.app.sim, q = s.q, S = s.siege, G = $('.goal', this.root), far = S.at - s.hour, bad = !q.done && !q.eta && (S.w > 0 || !!S.own || (S.at > 0 && S.d >= 0 && far < 14)); cls(G, 'bad', bad); if (bad && S.own) { put(G, ui('skull') + `<span>${S.w ? `ระลอก ${S.w}/${S.own} ${S.left ? `เหลือ ${S.left} ตัว` : 'ระลอกต่อไปกำลังมา'}${this.flagHp()}` : `ฝูงที่เรียกกำลังมาจากทิศ${DIR_N[S.d]}`}</span>`); return; } if (bad) { put(G, ui('skull') + `<span>${S.w ? `คืนบุกใหญ่ ฝูงที่ ${S.w}/3 ${S.left ? `เหลือ ${S.left} ตัว` : 'ฝูงต่อไปกำลังมา'}${this.flagHp()}` : `ฝูงใหญ่บุกใน ${Math.floor(Math.max(0, far))} ชม. ${Math.floor(Math.max(0, far) % 1 * 60)} น. จากทิศ${DIR_N[S.d]}`}</span>`); return; }
    const gg = gangGoal(s); if (gg) { cls(G, 'bad', true); put(G, ui('mask') + `<span>${gg}</span>`); return; }
    const set = (ic: string, t: string): void => { put(G, t ? ui(ic) + `<span>${t}</span>` : ''); }; if (q.done) { set('', ''); return; }
    if (q.eta) { const h = q.eta - s.hour; set('heli', h > 0 ? `ฮ. จะมาถึงใน ${Math.floor(h)} ชม. ${Math.floor(h % 1 * 60)} น. ไปรอที่จุดจอด` : 'ฮ. มาแล้ว รีบไปขึ้น!'); return; }
    // พาคนอยู่ → มีคนเรียก → ตอนของเรื่องที่ยังไม่จบ
    const my = s.story.ppl.filter(p => p.s === PS.follow && p.l === s.id), fl = s.flag, c = s.story.call; if (my.length) { const n = my.length > 2 ? `${my.length} คน` : my.map(p => WHO[p.w].n).join('กับ'); set('folk', fl ? `พา${n}กลับธงฐาน` : `ปักธงฐาน ให้${n}มีที่อยู่`); return; }
    if (c) { set('radio', `ไปช่วย${WHO[c.w].n}ที่${esc(c.n)}`); return; }
    const own = topGoal(s); if (own) { set('flag', esc(own)); return; } if (!s.opt.story) { set('flag', !s.board.g.length && s.day < 3 ? 'แตะเพื่อตั้งเป้าหมายของทีม' : ''); return; }
    const C = s.tale, i = C.findIndex(k => !k.done), k = i < 0 ? undefined : i > 1 && q.at ? C.find((_, j) => j > 4 && !C[j].done) ?? C[i] : C[i]; set(!k || C.indexOf(k) > 4 ? 'radio' : C.indexOf(k) === 1 ? 'flag' : C.indexOf(k) === 2 ? 'folk' : C.indexOf(k) > 2 ? 'paper' : 'moon', k?.g ?? '');
  }
  /** ซอมบี้ที่กำลังไล่อยู่ใกล้ ๆ ใช้ปรับเสียงกลอง */
  threat(): number { const s = this.app.sim; let n = menace(s); for (const z of s.zeds.values()) if ((z.st === ZT.run || z.st === ZT.attack || z.st === ZT.walk) && Math.hypot(z.x - s.x, z.z - s.z) < 11 && z.vis) n += z.st === ZT.walk ? .3 : 1; return n; }
  hasLight(): boolean { return !!hasTool(this.app.sim.inv, 'light') || this.app.sim.inv.some(i => def(i.t).light); }
}
export { PROFS };
