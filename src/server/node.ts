/** เซิร์ฟเวอร์สำหรับเปิดเล่นเอง: หน้าเว็บ + WebSocket + บันทึกเกมลงไฟล์ */
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { WebSocketServer, type WebSocket } from 'ws';
import { TICK_MS } from '../shared/const';
import { roomCode } from '../shared/net';
import { hashStr } from '../shared/rng';
import { Game } from './game';
import { relay } from './turn';
import type { Conn } from './types';

const here = dirname(fileURLToPath(import.meta.url)), PUB = join(here, 'public'), SAVES = process.env.SAVES ?? join(here, '..', 'saves'), PORT = Number(process.env.PORT ?? 3000), MAX_ROOMS = 6;
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };

// ───────── ห้อง ─────────
interface Room { g: Game; idle: number; saved: number }
const rooms = new Map<string, Room>(); const file = (c: string): string => join(SAVES, c + '.json');
function save(c: string, r: Room): void { if (!r.g.dirty) return; try { mkdirSync(SAVES, { recursive: true }); writeFileSync(file(c) + '.tmp', r.g.save()); renameSync(file(c) + '.tmp', file(c)); r.g.dirty = false; r.saved = Date.now(); } catch (e) { console.error('บันทึกไม่ได้:', (e as Error).message); } }
function room(c: string): Room | null {
  let r = rooms.get(c); if (r) return r; if (rooms.size >= MAX_ROOMS) { for (const [k, q] of rooms) if (!q.g.busy) { save(k, q); rooms.delete(k); break; } if (rooms.size >= MAX_ROOMS) return null; }
  const s = existsSync(file(c)) ? readFileSync(file(c), 'utf8') : undefined; r = { g: new Game(c, Number(process.env.SEED) || (hashStr(c + Date.now()) ^ process.pid), s), idle: 0, saved: Date.now() }; r.g.ice = relay(process.env.TURN_KEY_ID, process.env.TURN_KEY_API_TOKEN); rooms.set(c, r); console.log(`ห้อง ${c} ${s ? 'โหลดจากไฟล์เดิม' : 'เมืองใหม่'}`); return r;
}
let last = performance.now(), acc = 0;
setInterval(() => {
  const now = performance.now(); acc = Math.min(250, acc + now - last); last = now; let n = 0; while (acc >= TICK_MS && n++ < 4) { acc -= TICK_MS; for (const [c, r] of rooms) { if (r.g.busy) { r.idle = 0; try { r.g.tick(); } catch (e) { console.error(`ห้อง ${c}:`, e); } } else r.idle += TICK_MS; } }
  for (const [c, r] of rooms) { if (Date.now() - r.saved > 60000) { r.saved = Date.now(); save(c, r); } if (r.idle > 600000) { save(c, r); rooms.delete(c); } }
}, TICK_MS / 2);

// ───────── หน้าเว็บ ─────────
const cache = new Map<string, { t: number; raw: Buffer; br?: Buffer; gz?: Buffer; tag: string }>();
const http = createServer((q, s) => {
  const u = new URL(q.url ?? '/', 'http://x'); if (u.pathname === '/healthz') { s.end('ok'); return; } let p = normalize(join(PUB, decodeURIComponent(u.pathname))); if (p !== PUB && !p.startsWith(PUB + sep)) { s.writeHead(403).end(); return; } if (p === PUB || p.endsWith(sep)) p = join(PUB, 'index.html');
  if (q.method !== 'GET' && q.method !== 'HEAD') { s.writeHead(405).end(); return; } let st; try { st = statSync(p); if (!st.isFile()) throw 0; } catch { s.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('ไม่พบไฟล์'); return; }
  let c = cache.get(p); if (!c || c.t !== st.mtimeMs) { const raw = readFileSync(p); c = { t: st.mtimeMs, raw, tag: `"${hashStr(p + st.mtimeMs + raw.length).toString(36)}"` }; cache.set(p, c); }
  const ext = extname(p), h: Record<string, string> = { 'content-type': MIME[ext] ?? 'application/octet-stream', etag: c.tag, 'cache-control': ext === '.woff2' ? 'public, max-age=2592000' : 'no-cache', 'x-content-type-options': 'nosniff' }; if (q.headers['if-none-match'] === c.tag) { s.writeHead(304, h).end(); return; }
  let body = c.raw; if (['.html', '.js', '.css', '.json', '.svg', '.bin', '.webmanifest'].includes(ext) && c.raw.length > 900) { const a = String(q.headers['accept-encoding'] ?? ''); if (/\bbr\b/.test(a)) { body = c.br ??= brotliCompressSync(c.raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }); h['content-encoding'] = 'br'; } else if (/\bgzip\b/.test(a)) { body = c.gz ??= gzipSync(c.raw); h['content-encoding'] = 'gzip'; } h.vary = 'accept-encoding'; }
  h['content-length'] = String(body.length); s.writeHead(200, h); s.end(q.method === 'HEAD' ? undefined : body);
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 8192 });
http.on('upgrade', (q, sock, head) => { const u = new URL(q.url ?? '/', 'http://x'); if (u.pathname !== '/ws') { sock.destroy(); return; } wss.handleUpgrade(q, sock, head, ws => open(ws, roomCode(u.searchParams.get('room')))); });
function open(ws: WebSocket, code: string): void {
  const r = room(code); if (!r) { ws.send(JSON.stringify([{ k: 'err', m: 'เซิร์ฟเวอร์เปิดห้องเต็มแล้ว' }])); ws.close(); return; } let alive = true;
  const c: Conn = { send: d => { if (ws.readyState !== 1) return; if (typeof d !== 'string' && ws.bufferedAmount > 200000) return; ws.send(d); }, close: why => { if (why && ws.readyState === 1) ws.send(JSON.stringify([{ k: 'err', m: why }])); ws.close(); } }; r.g.connect(c);
  ws.on('message', (d, bin) => { alive = true; try { r.g.message(c, bin ? new Uint8Array(d as Buffer) : d.toString()); } catch (e) { console.error('ข้อความผิดพลาด:', e); } }); ws.on('pong', () => { alive = true; }); const t = setInterval(() => { if (!alive) { ws.terminate(); return; } alive = false; ws.ping(); }, 15000); ws.on('close', () => { clearInterval(t); r.g.disconnect(c); if (!r.g.busy) save(code, r); }); ws.on('error', () => ws.terminate());
}
http.listen(PORT, () => {
  const ips = Object.values(networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => `http://${i!.address}:${PORT}`); console.log(`\n  อำเภอร้าง พร้อมเล่นแล้ว\n  เครื่องนี้:      http://localhost:${PORT}${ips.length ? `\n  เพื่อนใน Wi-Fi:  ${ips.join('  ')}` : ''}\n`);
});
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { for (const [c, r] of rooms) { r.g.dirty = true; save(c, r); } process.exit(0); });
