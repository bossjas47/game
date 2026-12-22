/** เปิดเซิร์ฟเวอร์ช่วยต่อสายเสียงคุย (Cloudflare TURN) ให้เกมที่ขึ้นออนไลน์แล้ว ทำครั้งเดียวพอ: npm run voice
 *  ไม่ทำก็คุยกันได้บนเครือข่ายส่วนใหญ่ แต่มือถือบางค่ายต่อหากันตรง ๆ ไม่ได้ ต้องมีตัวนี้ช่วยส่งต่อเสียง
 *  กุญแจเก็บเป็นความลับของ Worker ไม่แสดงบนจอและไม่เขียนลงไฟล์ ตัวแปรที่ใช้เหมือน npm run deploy:kv */
import { readFileSync } from 'node:fs';

const TOKEN = process.env.CLOUDFLARE_API_TOKEN, BASE = 'https://api.cloudflare.com/client/v4', NAME = 'amphoe-rang-voice'; if (!TOKEN) { console.error('ตั้ง CLOUDFLARE_API_TOKEN ก่อน'); process.exit(1); }
async function api(path, method = 'GET', body) {
  const r = await fetch(BASE + path, { method, headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }), d = await r.json().catch(() => ({}));
  if (!d.success) throw new Error(`${method} ${path.replace(/^\/accounts\/\w+/, '')}: ${r.status} ${JSON.stringify(d.errors ?? '')}`); return d.result;
}
const conf = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, '')), all = process.env.CLOUDFLARE_ACCOUNT_ID ? [{ id: process.env.CLOUDFLARE_ACCOUNT_ID }] : await api('/accounts'); if (all.length !== 1) { console.error('มีหลายบัญชี ตั้ง CLOUDFLARE_ACCOUNT_ID ก่อน'); process.exit(1); }
const acc = `/accounts/${all[0].id}`, secrets = `${acc}/workers/scripts/${conf.name}/secrets`, have = new Set((await api(secrets)).map(s => s.name));
if (have.has('TURN_KEY_ID') && have.has('TURN_KEY_API_TOKEN') && !process.argv.includes('--new')) { console.log('เปิดไว้แล้ว ไม่ต้องทำอะไรเพิ่ม (ถ้าอยากเปลี่ยนกุญแจใช้ npm run voice -- --new)'); process.exit(0); }
const old = (await api(`${acc}/calls/turn_keys`)).filter(k => k.name === NAME); if (old.length) console.log(`มีกุญแจชื่อ ${NAME} อยู่ ${old.length} ดอก ดูค่าลับซ้ำไม่ได้ จึงสร้างดอกใหม่ ดอกเก่าลบเองได้ในหน้า Realtime ของ Cloudflare`);
const key = await api(`${acc}/calls/turn_keys`, 'POST', { name: NAME }), id = key.uid, text = key.secret ?? key.key; if (!id || !text) throw new Error('Cloudflare ไม่ได้ส่งกุญแจกลับมา');
for (const [name, v] of [['TURN_KEY_ID', id], ['TURN_KEY_API_TOKEN', text]]) await api(secrets, 'PUT', { name, text: v, type: 'secret_text' });
console.log('เปิดเซิร์ฟเวอร์ช่วยต่อสายเสียงคุยแล้ว ห้องที่เปิดใหม่ใช้ได้เลย');
