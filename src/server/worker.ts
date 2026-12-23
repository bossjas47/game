/** โฮสต์บน Cloudflare: หน้าเว็บเป็นไฟล์นิ่ง ส่วนห้องเล่นหนึ่งห้องคือ Durable Object หนึ่งตัว บันทึกลงที่เก็บของตัวเอง */
import { TICK_MS } from '../shared/const';
import { roomCode, type Ice } from '../shared/net';
import { hashStr } from '../shared/rng';
import { Game } from './game';
import { isMid, isOld } from './grow';
import { relay } from './turn';
import type { Conn } from './types';

// ประกาศเฉพาะส่วนของ Cloudflare ที่ใช้ จะได้ไม่ต้องลงแพ็กเกจเพิ่ม
interface WS { binaryType: string; accept(): void; send(d: string | Uint8Array): void; close(code?: number, why?: string): void; addEventListener(t: 'message', f: (e: { data: string | ArrayBuffer }) => void): void; addEventListener(t: 'close' | 'error', f: () => void): void }
interface Ctx { storage: { get<T>(k: string): Promise<T | undefined>; put(o: Record<string, unknown>): Promise<void> }; blockConcurrencyWhile<T>(f: () => Promise<T>): Promise<T>; waitUntil(p: Promise<unknown>): void }
interface Stub { fetch(q: Request): Promise<Response> }
interface KV { get(k: string, o: { type: 'json' | 'stream' | 'text'; cacheTtl: number }): Promise<unknown>; put(k: string, v: string, o: { expirationTtl: number }): Promise<void> }
/** ไฟล์หน้าเว็บมาจาก ASSETS (npm run deploy) หรือ FILES ที่เป็น KV (npm run deploy:kv) */
interface Env { ROOM: { idFromName(n: string): unknown; get(id: unknown): Stub }; ASSETS?: Stub; FILES?: KV; FILES_VER?: string; /** กุญแจเซิร์ฟเวอร์ช่วยต่อสายเสียงคุย (npm run voice) */ TURN_KEY_ID?: string; TURN_KEY_API_TOKEN?: string }
declare const WebSocketPair: new () => { 0: WS; 1: WS };

/** ตัดเซฟเป็นท่อน เพราะที่เก็บรับค่าละไม่เกิน 2 MB */
const PART = 400_000, SAVE_MS = 30_000, QUIET_MS = 45_000, MAX_CONN = 14;
/** กันคนอื่นแอบใช้โควตาส่งต่อเสียง: ทั้งเกมขอรหัสชุดใหม่ได้วันละจำนวนนี้ (หนึ่งห้องใช้ราวสองชั่วโมงต่อชุด) */
const TURN_DAY = 120;
const mayTurn = (kv?: KV) => async (): Promise<boolean> => { if (!kv) return true; const k = 'turn-' + new Date().toISOString().slice(0, 10), n = Number(await kv.get(k, { type: 'text', cacheTtl: 60 }) ?? 0); if (n >= TURN_DAY) return false; await kv.put(k, String(n + 1), { expirationTtl: 172800 }).catch(() => undefined); return true; };

export class Room {
  private g: Game | null = null; private t: ReturnType<typeof setInterval> | null = null; private last = 0; private acc = 0; private saved = 0; private open = new Map<WS, { c: Conn; at: number }>();
  private ice: () => Promise<Ice[]>;
  constructor(private ctx: Ctx, env: Env) { this.ice = relay(env.TURN_KEY_ID, env.TURN_KEY_API_TOKEN, mayTurn(env.FILES)); }

  async fetch(q: Request): Promise<Response> {
    if (q.headers.get('upgrade') !== 'websocket') return new Response('ต้องเชื่อมต่อแบบ WebSocket', { status: 426 });
    const g = this.g ?? await this.ctx.blockConcurrencyWhile(() => this.load(roomCode(new URL(q.url).searchParams.get('room')))), pair = new WebSocketPair(), ws = pair[1];
    // ค่าเริ่มต้นของ Cloudflare ส่งข้อความไบนารีมาเป็น Blob ซึ่งอ่านทันทีไม่ได้ ตำแหน่งที่ผู้เล่นเดินจะหายหมด ต้องขอเป็น ArrayBuffer ก่อน accept
    ws.binaryType = 'arraybuffer'; ws.accept();
    if (this.open.size >= MAX_CONN) { ws.send(JSON.stringify([{ k: 'err', m: 'ห้องนี้มีคนต่อเข้ามามากเกินไป' }])); ws.close(1013); } else this.join(g, ws);
    return new Response(null, { status: 101, webSocket: pair[0] } as ResponseInit);
  }
  private async load(code: string): Promise<Game> {
    if (this.g) return this.g; const n = await this.ctx.storage.get<number>('n') ?? 0; let s = ''; for (let i = 0; i < n; i++) s += await this.ctx.storage.get<string>('s' + i) ?? '';
    if (s && isOld(s)) await this.keep(s, 'b'); else if (isMid(s)) await this.keep(s, 'c');
    try { this.g = new Game(code, hashStr(code + Date.now()), s || undefined); } catch (e) { console.error('เซฟเสีย เริ่มเมืองใหม่', e); this.g = new Game(code, hashStr(code + Date.now())); } this.g.ice = this.ice; this.saved = Date.now(); return this.g;
  }
  /** เซฟจากแผนที่เก่ากำลังจะถูกแปลงแล้วเขียนทับ เก็บฉบับเดิมไว้รุ่นละหนึ่งชุด (b_ = 256 เมตร, c_ = 512 เมตร) เก็บไม่สำเร็จก็ยังเปิดห้องได้ */
  private async keep(s: string, k: 'b' | 'c'): Promise<void> {
    try { if (await this.ctx.storage.get<number>(k + '_n')) return; const o: Record<string, unknown> = { [k + '_n']: Math.ceil(s.length / PART) }; for (let i = 0; i * PART < s.length; i++) o[k + '_s' + i] = s.slice(i * PART, (i + 1) * PART); await this.ctx.storage.put(o); } catch (e) { console.error('สำรองเซฟเดิมไม่ได้', e); }
  }
  private join(g: Game, ws: WS): void {
    const me = { at: Date.now(), c: { send: d => { try { ws.send(d); } catch { this.leave(ws); } }, close: why => { try { if (why) ws.send(JSON.stringify([{ k: 'err', m: why }])); ws.close(1000); } catch { /* หลุดไปแล้ว */ } this.leave(ws); } } as Conn }; this.open.set(ws, me); g.connect(me.c);
    ws.addEventListener('message', e => { me.at = Date.now(); try { g.message(me.c, typeof e.data === 'string' ? e.data : new Uint8Array(e.data)); } catch (x) { console.error('ข้อความผิดพลาด:', x); } }); ws.addEventListener('close', () => this.leave(ws)); ws.addEventListener('error', () => this.leave(ws));
    if (!this.t) { this.last = Date.now(); this.acc = 0; this.t = setInterval(() => this.step(), TICK_MS / 2); }
  }
  private leave(ws: WS): void {
    const q = this.open.get(ws); if (!q) return; this.open.delete(ws); this.g?.disconnect(q.c); if (this.open.size) return;
    // ไม่มีใครอยู่แล้ว: หยุดเวลา บันทึก แล้วปล่อยให้ Cloudflare พักห้อง
    if (this.t) { clearInterval(this.t); this.t = null; } this.ctx.waitUntil(this.save(true));
  }
  private step(): void {
    const g = this.g!, now = Date.now(); this.acc = Math.min(250, this.acc + now - this.last); this.last = now;
    for (let n = 0; this.acc >= TICK_MS && n < 4; n++) { this.acc -= TICK_MS; if (g.busy) try { g.tick(); } catch (e) { console.error('ห้องสะดุด:', e); } }
    if (now - this.saved > SAVE_MS) { this.saved = now; this.ctx.waitUntil(this.save()); for (const [ws, q] of [...this.open]) if (now - q.at > QUIET_MS) { try { ws.close(1001); } catch { /* */ } this.leave(ws); } }
  }
  private async save(all = false): Promise<void> {
    const g = this.g; if (!g || !g.pls.size || !(g.dirty || all)) return; const s = g.save(), o: Record<string, unknown> = { n: Math.ceil(s.length / PART) }; for (let i = 0; i * PART < s.length; i++) o['s' + i] = s.slice(i * PART, (i + 1) * PART); g.dirty = false; try { await this.ctx.storage.put(o); } catch (e) { g.dirty = true; console.error('บันทึกไม่ได้:', e); }
  }
}
type Files = Record<string, [hash: string, type: string]>;
let files: Files | undefined, filesVer = '';
/** KV จำคำตอบว่า "ไม่มี" ไว้นานเท่า cacheTtl ด้วย ถ้าไม่เจอจึงถามซ้ำแบบจำสั้น ไฟล์ที่เพิ่งขึ้นจะไม่หายไปทั้งวัน */
const read = async (kv: KV, k: string, type: 'json' | 'stream', cacheTtl: number): Promise<unknown> => await kv.get(k, { type, cacheTtl }) ?? await kv.get(k, { type, cacheTtl: 30 });
/** ไฟล์จาก KV: รายชื่อไฟล์ของรุ่นนี้อยู่ใต้ FILES_VER ส่วนเนื้อไฟล์เก็บตามลายนิ้วมือ เปลี่ยนรุ่นจึงสลับทีเดียวครบทุกไฟล์ ชื่อที่ลงท้าย .br บีบ brotli มาแล้ว (Cloudflare แปลงให้เองถ้าเบราว์เซอร์ไม่รับ) */
async function file(q: Request, path: string, kv: KV, ver: string): Promise<Response> {
  if (q.method !== 'GET' && q.method !== 'HEAD') return new Response(null, { status: 405 });
  if (filesVer !== ver) { const m = await read(kv, ver, 'json', 86400) as Files | null; if (!m) return new Response('เกมกำลังอัปเดต ลองใหม่อีกครั้ง', { status: 503, headers: { 'retry-after': '5' } }); files = m; filesVer = ver; }
  const p = path === '/' ? '/index.html' : path, f = files && Object.hasOwn(files, p) ? files[p] : undefined; if (!f) return new Response('ไม่พบไฟล์นี้', { status: 404 });
  const h = { 'content-type': f[1], etag: `"${f[0]}"`, 'cache-control': f[1] === 'font/woff2' ? 'public, max-age=2592000' : 'public, max-age=0, must-revalidate', 'x-content-type-options': 'nosniff' };
  if (q.headers.get('if-none-match')?.includes(f[0])) return new Response(null, { status: 304, headers: h }); if (q.method === 'HEAD') return new Response(null, { headers: h });
  const b = await read(kv, f[0], 'stream', 2592000) as ReadableStream | null; return b ? new Response(b, (f[0].endsWith('.br') ? { headers: { ...h, 'content-encoding': 'br' }, encodeBody: 'manual' } : { headers: h }) as ResponseInit) : new Response('โหลดไฟล์ไม่ได้ ลองใหม่อีกครั้ง', { status: 503, headers: { 'retry-after': '5' } });
}
export default {
  async fetch(q: Request, env: Env): Promise<Response> {
    const u = new URL(q.url); if (u.pathname === '/healthz') return new Response('ok'); if (u.pathname !== '/ws') return env.FILES ? file(q, u.pathname, env.FILES, env.FILES_VER ?? '') : env.ASSETS!.fetch(q);
    return env.ROOM.get(env.ROOM.idFromName(roomCode(u.searchParams.get('room')))).fetch(q);
  },
};
