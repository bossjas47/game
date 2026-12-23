/** เอาเกมขึ้น Cloudflare โดยเก็บไฟล์หน้าเว็บไว้ใน KV: npm run deploy:kv
 *  ใช้เมื่อเครื่องที่สั่งอัปโหลดแบบ Workers Assets ไม่ได้ (เช่น เครื่องที่พร็อกซีใส่กุญแจ Cloudflare ให้เอง) ปกติใช้ npm run deploy
 *  ต้องมี CLOUDFLARE_API_TOKEN และถ้ามีหลายบัญชีให้ตั้ง CLOUDFLARE_ACCOUNT_ID ด้วย */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';

const P = 'dist/public', TOKEN = process.env.CLOUDFLARE_API_TOKEN, BASE = 'https://api.cloudflare.com/client/v4';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
/** ชนิดที่บีบแล้วเล็กลงมาก บีบแน่นสุดไว้ล่วงหน้า มือถือโหลดน้อยลง (ปกติ Cloudflare ไม่บีบ .bin ให้) */
const PACK = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.bin']), pack = promisify(brotliCompress);
if (!TOKEN) { console.error('ตั้ง CLOUDFLARE_API_TOKEN ก่อน'); process.exit(1); }
const hash = b => createHash('sha256').update(b).digest('hex').slice(0, 32);
async function api(path, method = 'GET', body, n = 0) {
  const r = await fetch(BASE + path, { method, headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }), d = await r.json();
  if (!d.success && n < 2 && (r.status === 429 || d.errors?.some(e => e.code === 971))) { console.log(`Cloudflare ขอให้เว้นช่วง รอ ${20 * (n + 1)} วินาที`); await new Promise(f => setTimeout(f, 20e3 * (n + 1))); return api(path, method, body, n + 1); }
  if (!d.success) throw new Error(`${method} ${path.replace(/^\/accounts\/\w+/, '')}: ${JSON.stringify(d.errors)}`); return d;
}
const conf = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, '')), title = `${conf.name}-files`;
const all = process.env.CLOUDFLARE_ACCOUNT_ID ? [{ id: process.env.CLOUDFLARE_ACCOUNT_ID }] : (await api('/accounts')).result; if (all.length !== 1) { console.error('มีหลายบัญชี ตั้ง CLOUDFLARE_ACCOUNT_ID ก่อน'); process.exit(1); }
const kv = `/accounts/${all[0].id}/storage/kv/namespaces`, old = (await api(`${kv}?per_page=1000`)).result.find(n => n.title === title), id = (old ?? (await api(kv, 'POST', { title })).result).id; console.log(old ? 'ใช้ที่เก็บเดิม' : 'สร้างที่เก็บใหม่', title);

// เนื้อไฟล์เก็บตามลายนิ้วมือ ส่งเฉพาะที่ยังไม่มี
const files = {}, data = new Map(); for (const f of readdirSync(P, { recursive: true }).map(String).sort()) { const ext = extname(f), type = MIME[ext]; if (!type) continue; const b = readFileSync(`${P}/${f}`), k = hash(b) + (PACK.has(ext) ? '.br' : ''); files['/' + f.replaceAll('\\', '/')] = [k, type]; data.set(k, b); }
const list = Buffer.from(JSON.stringify(files)), ver = 'v-' + hash(list); data.set(ver, list);
const have = new Set(); for (let c = ''; ;) { const d = await api(`${kv}/${id}/keys?limit=1000${c && `&cursor=${c}`}`); for (const k of d.result) have.add(k.name); c = d.result_info?.cursor ?? ''; if (!c) break; }
const need = await Promise.all([...data].filter(([k]) => !have.has(k)).map(async ([k, b]) => [k, k.endsWith('.br') ? await pack(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }) : b])), packs = [[]]; let size = 0; for (const [key, b] of need) { if (size + b.length > 2e6 && packs.at(-1).length) { packs.push([]); size = 0; } packs.at(-1).push({ key, value: b.toString('base64'), base64: true }); size += b.length; }
if (need.length) await Promise.all(packs.map(p => api(`${kv}/${id}/bulk`, 'PUT', p))); console.log(`ส่งไฟล์ใหม่ ${need.length} จาก ${data.size}`);

delete conf.assets; Object.assign(conf, { main: '../src/server/worker.ts', kv_namespaces: [{ binding: 'FILES', id }], vars: { FILES_VER: ver } }); writeFileSync('dist/wrangler.json', JSON.stringify(conf, null, 2));
process.exit(spawnSync('npx', ['wrangler', 'deploy', '--config', 'dist/wrangler.json', ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: all[0].id }, shell: process.platform === 'win32' }).status ?? 1);
