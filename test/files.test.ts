import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';
import worker from '../src/server/worker';

type Env = Parameters<typeof worker.fetch>[1];
// KV จำลอง: จำคำตอบว่า "ไม่มี" ไว้ตาม cacheTtl เหมือนของจริง
function kv(data: Record<string, string | Buffer>) {
  const miss = new Map<string, number>(), log: string[] = []; let now = 0;
  return { data, log, pass: (s: number) => { now += s; }, async get(k: string, o: { type: string; cacheTtl: number }) {
    log.push(k); const m = miss.get(k); if (m !== undefined && now - m < o.cacheTtl) return null; const v = data[k]; if (v === undefined) { miss.set(k, now); return null; }
    miss.delete(k); return o.type === 'json' ? JSON.parse(String(v)) : new Blob([v as BlobPart]).stream();
  } };
}
const go = (env: unknown, path: string, o?: RequestInit) => worker.fetch(new Request('https://x.dev' + path, o), env as Env);

test('หน้าเว็บจาก KV: ชนิดไฟล์ การบีบ ถามซ้ำ และไฟล์ที่ไม่มี', async () => {
  const html = '<title>อำเภอร้าง</title>', FILES = kv({ v1: JSON.stringify({ '/index.html': ['aa.br', 'text/html; charset=utf-8'], '/a.webp': ['bb', 'image/webp'] }), 'aa.br': brotliCompressSync(html), bb: 'รูป' }), env = { FILES, FILES_VER: 'v1' };
  const r = await go(env, '/?room=DONG7'); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'text/html; charset=utf-8'); assert.equal(r.headers.get('content-encoding'), 'br'); assert.equal(brotliDecompressSync(Buffer.from(await r.arrayBuffer())).toString(), html);
  const p = await go(env, '/a.webp'); assert.equal(p.headers.get('content-encoding'), null); assert.equal(await p.text(), 'รูป'); const n = FILES.log.length;
  assert.equal((await go(env, '/a.webp', { headers: { 'if-none-match': p.headers.get('etag')! } })).status, 304); assert.equal((await go(env, '/a.webp', { headers: { 'if-none-match': 'W/' + p.headers.get('etag') } })).status, 304); assert.equal(FILES.log.length, n, 'ของที่ยังไม่เปลี่ยนไม่ต้องอ่าน KV');
  for (const x of ['/no.js', '/__proto__', '/constructor', '/../secret']) assert.equal((await go(env, x)).status, 404, x); assert.equal((await go(env, '/', { method: 'POST' })).status, 405); assert.equal((await go(env, '/healthz')).status, 200);
});

test('หน้าเว็บจาก KV: รุ่นที่เพิ่งขึ้นกลับมาเองในครึ่งนาที แม้เคยถามก่อนไฟล์มาถึง', async () => {
  const FILES = kv({ cc: 'ก' }), env = { FILES, FILES_VER: 'v2' }; const a = await go(env, '/x.webp'); assert.equal(a.status, 503); assert.equal(a.headers.get('retry-after'), '5');
  FILES.data.v2 = JSON.stringify({ '/x.webp': ['cc', 'image/webp'], '/y.webp': ['dd', 'image/webp'] }); FILES.pass(31); assert.equal(await (await go(env, '/x.webp')).text(), 'ก'); assert.equal((await go(env, '/y.webp')).status, 503);
});
