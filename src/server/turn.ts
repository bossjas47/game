/** เซิร์ฟเวอร์ช่วยต่อสายเสียงคุย (STUN/TURN ของ Cloudflare Realtime) มือถือบางเครือข่ายต่อหากันตรง ๆ ไม่ได้ ต้องมีคนกลางส่งต่อเสียงให้
 *  รหัสที่แจกผู้เล่นใช้ได้ไม่กี่ชั่วโมง ทั้งห้องใช้ชุดเดียวกัน ส่วนกุญแจจริงอยู่ที่เซิร์ฟเวอร์เท่านั้น */
import type { Ice } from '../shared/net';

const STUN: Ice = { urls: 'stun:stun.cloudflare.com:3478' }, TTL = 6 * 3600, KEEP = 2 * 3600_000;
/** เลือกทางที่ต่างกันจริง ๆ ไว้สามทาง ถ้าให้หลายทางเกินไปเบราว์เซอร์จะต่อช้า */
const WAY = [/^turn:[^?]+:3478\?transport=udp$/, /^turn:[^?]+:80\?transport=tcp$/, /^turns:[^?]+:443\?transport=tcp$/];
export function pickIce(s: Ice | Ice[]): Ice[] {
  const out: Ice[] = [STUN]; for (const q of Array.isArray(s) ? s : [s]) { if (!q?.credential) continue; const all = [q.urls].flat(), u = WAY.map(w => all.find(k => w.test(k))).filter((k): k is string => !!k); out.push({ urls: u.length ? u : all.filter(k => !k.includes(':53')), username: q.username, credential: q.credential }); } return out;
}
/** คืนฟังก์ชันขอที่อยู่ ไม่มีกุญแจก็ได้เฉพาะ STUN ซึ่งพอสำหรับเครือข่ายส่วนใหญ่ */
export function relay(id?: string, key?: string, may: () => Promise<boolean> = async () => true): () => Promise<Ice[]> {
  let got: Ice[] | undefined, at = 0, busy: Promise<Ice[]> | undefined;
  const ask = async (): Promise<Ice[]> => {
    if (!id || !key || !await may()) return [STUN]; const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: TTL }) });
    if (!r.ok) throw new Error('ขอเซิร์ฟเวอร์ช่วยต่อสายไม่ได้ ' + r.status); const s = pickIce((await r.json() as { iceServers: Ice | Ice[] }).iceServers); if (s.length > 1) { got = s; at = Date.now(); } return s;
  };
  return () => (got && Date.now() - at < KEEP ? Promise.resolve(got) : (busy ??= ask().finally(() => { busy = undefined; })));
}
