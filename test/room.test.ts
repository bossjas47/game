/** ห้องบน Cloudflare: จำลอง WebSocket แบบเดียวกับของจริง ที่ส่งข้อความไบนารีมาเป็น Blob จนกว่าจะขอ ArrayBuffer */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room } from '../src/server/worker';
import { encodeMove } from '../src/shared/net';
import { SIG } from '../src/shared/sig';

type F = (e: { data?: unknown }) => void;
class Sock {
  binaryType = 'blob'; open = false; got: { k: string; [k: string]: unknown }[] = []; private f: Record<string, F[]> = {};
  accept(): void { this.open = true; } close(): void { this.open = false; } send(d: string | Uint8Array): void { if (typeof d === 'string') this.got.push(...JSON.parse(d)); }
  addEventListener(t: string, f: F): void { (this.f[t] ??= []).push(f); }
  /** ข้อความจากมือถือของผู้เล่น */
  from(d: string | Uint8Array): void { const data = typeof d === 'string' ? d : this.binaryType === 'blob' ? new Blob([d as BlobPart]) : d.slice().buffer; for (const f of this.f.message ?? []) f({ data }); }
  gone(): void { for (const f of this.f.close ?? []) f({}); }
}
test('ห้องบน Cloudflare รับรู้ว่าผู้เล่นเดินไปไหน และสั่งของที่จุดใหม่ได้', async () => {
  const made: Sock[] = [], G = globalThis as unknown as { WebSocketPair: unknown; Response: unknown }, R0 = G.Response; G.WebSocketPair = class { 0 = new Sock(); 1 = new Sock(); constructor() { made.push(this[1]); } }; G.Response = class { constructor(public body: unknown, public init: unknown) { } };
  const kept = new Map<string, unknown>(), room = new Room({ storage: { get: async (k: string) => kept.get(k), put: async (o: Record<string, unknown>) => { for (const k in o) kept.set(k, o[k]); } }, blockConcurrencyWhile: async (f: () => Promise<unknown>) => f(), waitUntil: () => undefined } as never, {} as never);
  try {
    await room.fetch(new Request('https://x/ws?room=TEST7', { headers: { upgrade: 'websocket' } })); const s = made[0]; assert.ok(s.open); assert.equal(s.binaryType, 'arraybuffer');
    s.from(JSON.stringify({ k: 'join', v: SIG, name: 'บอส', prof: 0, look: { skin: 0, hair: 0, style: 0 } })); await new Promise(r => setTimeout(r, 120));
    const g = (room as unknown as { g: { pls: Map<number, { x: number; z: number }>; w: { move(x: number, z: number, dx: number, dz: number, r: number): [number, number] } } }).g, p = [...g.pls.values()][0]; assert.ok(p, 'เข้าห้องแล้ว');
    const [x0, z0] = [p.x, p.z], to = [[.5, 0], [-.5, 0], [0, .5], [0, -.5]].map(([a, b]) => g.w.move(x0, z0, a, b, .27)).sort((a, b) => Math.hypot(b[0] - x0, b[1] - z0) - Math.hypot(a[0] - x0, a[1] - z0))[0];
    s.from(encodeMove(to[0], to[1], 0, 0)); assert.ok(Math.hypot(p.x - to[0], p.z - to[1]) < .02, `เซิร์ฟเวอร์ต้องเห็นว่าเดินไปแล้ว อยู่ที่ ${p.x},${p.z} ควรเป็น ${to}`);
  } finally { made[0]?.gone(); G.Response = R0; }
});
