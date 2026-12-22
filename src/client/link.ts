/** การเชื่อมต่อ: ห้องจริงผ่าน WebSocket หรือโลกจำลองในเครื่องสำหรับเล่นคนเดียว */
import { TICK_MS } from '../shared/const';
import { decodeSnap, type S2C, type Snap } from '../shared/net';
import { Game } from '../server/game';
import type { Conn } from '../server/types';

export interface Ev { open(): void; msg(m: S2C): void; snap(s: Snap): void; close(): void }
export interface Link { local: boolean; send(d: string | Uint8Array): void; close(): void; /** เวลาที่ได้รับข้อมูลล่าสุด */ last: number; bytes: number; /** โลกจำลองในเครื่อง (เล่นคนเดียว) */ game?: Game }

export const store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem('dr.' + k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } },
  set(k: string, v: unknown): void { try { localStorage.setItem('dr.' + k, JSON.stringify(v)); } catch { /* โหมดส่วนตัว: ไม่จำก็เล่นได้ */ } },
  del(k: string): void { try { localStorage.removeItem('dr.' + k); } catch { /* */ } },
};

const take = (l: Link, ev: Ev, d: string | ArrayBuffer | Uint8Array): void => {
  l.last = performance.now(); if (typeof d === 'string') { l.bytes += d.length; for (const m of JSON.parse(d) as S2C[]) ev.msg(m); } else { const b = d instanceof Uint8Array ? d : new Uint8Array(d); l.bytes += b.length; ev.snap(decodeSnap(b)); }
};
export function online(room: string, ev: Ev): Link {
  const u = new URL('ws', document.baseURI); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; u.search = '?room=' + encodeURIComponent(room); const ws = new WebSocket(u.href); ws.binaryType = 'arraybuffer'; let dead = false;
  const end = (): void => { if (!dead) { dead = true; ev.close(); } }, l: Link = { local: false, last: performance.now(), bytes: 0, send: d => { if (ws.readyState === 1) ws.send(d as string); }, close: () => { dead = true; ws.close(); } };
  ws.onopen = () => { if (!dead) ev.open(); }; ws.onmessage = e => { if (!dead) take(l, ev, e.data as string | ArrayBuffer); }; ws.onclose = end; ws.onerror = end; return l;
}
/** โลกเล่นคนเดียว จำลองในเบราว์เซอร์ บันทึกไว้ในเครื่อง */
export function offline(ev: Ev, seed: number, save: string): Link {
  const old = store.get<string | null>(save, null); let g: Game; try { g = new Game('SOLO', seed, old ?? undefined); } catch { g = new Game('SOLO', seed); } const l: Link = { local: true, last: 0, bytes: 0, game: g, send: d => g.message(c, d), close: () => { clearInterval(t); keep(); removeEventListener('pagehide', keep); document.removeEventListener('visibilitychange', hide); g.disconnect(c); } };
  const c: Conn = { send: d => take(l, ev, d), close: () => ev.close() }, keep = (): void => { if (g.pls.size) store.set(save, g.save()); }, hide = (): void => { if (document.hidden) keep(); }; let last = performance.now(), acc = 0, n = 0;
  const t = setInterval(() => { const now = performance.now(); acc = document.hidden ? 0 : Math.min(200, acc + now - last); last = now; while (acc >= TICK_MS) { acc -= TICK_MS; if (g.busy) g.tick(); if (++n % 600 === 0) keep(); } }, TICK_MS / 2);
  addEventListener('pagehide', keep); document.addEventListener('visibilitychange', hide); setTimeout(() => { ev.open(); g.connect(c); }, 0); return l;
}
