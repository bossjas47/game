// LOTUS HAVOC game server. It speaks the small part of the Nostr protocol the game already uses, but only takes the game's own notes,
// only when they are signed by the player they belong to, and only when the numbers in them are possible.
import { DurableObject } from "cloudflare:workers";
import SCH from "./schnorr.js";
import { check, kindOf, dayOf, dayStart } from "./rules.js";
import { push, newKey, okEnd, un64 } from "./push.js";
const EN = new TextEncoder(), HEX64 = /^[0-9a-f]{64}$/;
const hex = b => Array.from(b, x => x.toString(16).padStart(2, "0")).join(""), un = h => Uint8Array.from(h.match(/../g), x => parseInt(x, 16));
const sha = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", EN.encode(s)));
const sec = () => Math.floor(Date.now() / 1000);
// the free plan counts rows, so nothing is written or counted more often than it has to be
const KEEP = 60, FULL = 4.6e9;

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.env = env;
    this.q = (s, ...a) => ctx.storage.sql.exec(s, ...a).toArray();
    this.hit = new Map(); this.kn = new Map();
    ctx.blockConcurrencyWhile(async () => {
      this.q("CREATE TABLE IF NOT EXISTS n(pk TEXT,d TEXT,at INT,x INT,j TEXT,PRIMARY KEY(pk,d))");
      this.q("CREATE INDEX IF NOT EXISTS nd ON n(d)");
      this.q("CREATE TABLE IF NOT EXISTS p(pk TEXT PRIMARY KEY,f INT,s INT,no INT DEFAULT 0)");
      this.q("CREATE TABLE IF NOT EXISTS w(mid TEXT,w TEXT,l TEXT,day INT,PRIMARY KEY(mid,w))");
      this.q("CREATE TABLE IF NOT EXISTS mk(pk TEXT,k TEXT,v REAL,at INT,PRIMARY KEY(pk,k))");
      this.q("CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT)");
      this.q("CREATE TABLE IF NOT EXISTS ps(pk TEXT PRIMARY KEY,e TEXT,p TEXT,a TEXT,o TEXT,l TEXT,seen INT)");
      this.q("CREATE TABLE IF NOT EXISTS ph(h TEXT,pk TEXT,PRIMARY KEY(h,pk))");
      this.q("CREATE TABLE IF NOT EXISTS pr(h TEXT PRIMARY KEY,t INT,day INT,n INT)");
      this.q("CREATE TABLE IF NOT EXISTS pq(pk TEXT,k TEXT,PRIMARY KEY(pk,k))");
      this.q("INSERT OR IGNORE INTO kv VALUES('born',?)", String(sec()));
      this.born = +this.q("SELECT v FROM kv WHERE k='born'")[0].v;
      if (!await ctx.storage.getAlarm()) await ctx.storage.setAlarm(Date.now() + 5000);
    });
  }
  async fetch(req) {
    if (req.headers.get("Upgrade") == "websocket") {
      const [a, b] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(b); b.serializeAttachment({ s: {} });
      b.send(JSON.stringify(["NOW", Date.now()]));
      return new Response(null, { status: 101, webSocket: a });
    }
    const P = new URL(req.url).pathname; if (P.startsWith("/push/")) return this.bell(P.slice(6), req);
    const c = (s, ...a) => this.q(s, ...a)[0].c, t = sec(), o = this.q("SELECT v FROM kv WHERE k='st'")[0], S = o && JSON.parse(o.v);
    if (S && t - S.t < 300) return Response.json({ ...S, now: Date.now(), online: this.ctx.getWebSockets().length });
    const N = { t, ok: 1, now: Date.now(), players: c("SELECT COUNT(*) c FROM p"), today: c("SELECT COUNT(*) c FROM p WHERE s>?", t - 86400), saves: c("SELECT COUNT(*) c FROM n WHERE d='bualf-save'"), notes: c("SELECT COUNT(*) c FROM n"), wins: c("SELECT COUNT(*) c FROM w"), refused: +(this.q("SELECT v FROM kv WHERE k='no'")[0] || { v: 0 }).v, online: this.ctx.getWebSockets().length, mb: +(this.ctx.storage.sql.databaseSize / 1048576).toFixed(1), born: this.born };
    this.q("INSERT INTO kv VALUES('st',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", JSON.stringify(N)); return Response.json(N);
  }
  async webSocketMessage(ws, m) {
    if (typeof m != "string" || m.length > 420000) { ws.close(1009, "size"); return }
    let j; try { j = JSON.parse(m) } catch (e) { return }
    if (!Array.isArray(j)) return;
    if (!this.pace(ws)) { ws.send(JSON.stringify(j[0] == "EVENT" ? ["OK", (j[1] || {}).id || "", false, "rate-limited: slow down"] : ["CLOSED", String(j[1] || ""), "rate-limited: slow down"])); return }
    if (j[0] == "EVENT") { const e = j[1] || {}; let r; try { r = await this.put(e) } catch (x) { r = "error: " + String(x && x.message).slice(0, 80) } ws.send(JSON.stringify(["OK", String(e.id || ""), !r, r || ""])) }
    else if (j[0] == "REQ") this.req(ws, String(j[1]).slice(0, 40), j.slice(2, 6));
    else if (j[0] == "CLOSE") { const a = ws.deserializeAttachment() || { s: {} }; delete a.s[String(j[1]).slice(0, 40)]; ws.serializeAttachment(a) }
  }
  webSocketClose(ws) { try { ws.close() } catch (e) { } }
  webSocketError() { }
  // sixty messages a minute for each open line
  pace(ws) { const t = Date.now(); let a = this.hit.get(ws); if (!a || t - a.t > 6e4) { if (this.hit.size > 5000) this.hit.clear(); this.hit.set(ws, a = { t, n: 0 }) } return ++a.n <= KEEP }
  no(pk, why) { this.q("INSERT INTO kv VALUES('no','1') ON CONFLICT(k) DO UPDATE SET v=CAST(v AS INT)+1"); this.q("UPDATE p SET no=no+1 WHERE pk=?", pk); return "blocked: " + why }
  // is this note whole, recent and really signed by whoever it names?
  async mine(e, age = 600) { if (!e || typeof e != "object" || !HEX64.test(e.pubkey || "") || !HEX64.test(e.id || "") || !/^[0-9a-f]{128}$/.test(e.sig || "") || typeof e.content != "string" || !Number.isInteger(e.created_at) || !Array.isArray(e.tags) || Math.abs(e.created_at - sec()) > age) return false; const id = await sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])); try { return hex(id) == e.id && SCH.verify(un(e.sig), id, un(e.pubkey)) } catch (x) { return false } }
  // a player takes everything back
  async gone(e) {
    if (e.tags && e.tags.length > 700 || !await this.mine(e)) return "invalid: form"; const pk = e.pubkey, L = e.tags.filter(t => Array.isArray(t) && t[0] == "a" && typeof t[1] == "string" && t[1].startsWith("30078:" + pk + ":")).map(t => t[1].slice(71));
    for (const d of L.slice(0, 300)) this.q("DELETE FROM n WHERE pk=? AND d=? AND at<=?", pk, d, e.created_at);
    for (const T of ["ps", "ph", "pq"]) this.q(`DELETE FROM ${T} WHERE pk=?`, pk); if (!this.q("SELECT 1 FROM n WHERE pk=? LIMIT 1", pk)[0]) for (const T of ["p", "mk"]) this.q(`DELETE FROM ${T} WHERE pk=?`, pk); return "";
  }
  // ---- notices to phones that are not looking
  async vap() { if (this.vk) return this.vk; const r = this.q("SELECT v FROM kv WHERE k='vap'")[0]; if (r) return this.vk = JSON.parse(r.v); const k = await newKey(); this.q("INSERT OR IGNORE INTO kv VALUES('vap',?)", JSON.stringify(k)); return this.vk = JSON.parse(this.q("SELECT v FROM kv WHERE k='vap'")[0].v) }
  async bell(what, req) {
    if (what == "key") return Response.json({ k: (await this.vap()).p }); if (req.method != "POST") return new Response("", { status: 405 });
    let e, c; try { const b = await req.text(); if (b.length > 12000) throw 0; e = JSON.parse(b); c = JSON.parse(e.content) } catch (x) { return new Response("form", { status: 400 }) }
    if (!c || !(e.tags || []).some(t => t[0] == "d" && t[1] == "bualf-ps1") || !await this.mine(e)) return new Response("signature", { status: 403 });
    const pk = e.pubkey, t = sec();
    if (what == "sub") {
      if (c.x) { for (const T of ["ps", "ph", "pq"]) this.q(`DELETE FROM ${T} WHERE pk=?`, pk); return Response.json({ ok: 1 }) }
      const s = c.s || {}, k = s.keys || {}; let good = 0; try { good = un64(k.p256dh).length == 65 && un64(k.auth).length == 16 } catch (x) { } if (!good || typeof s.endpoint != "string" || s.endpoint.length > 700 || !okEnd(s.endpoint, this.env.TEST_PUSH)) return new Response("subscription", { status: 400 });
      const o = JSON.stringify([0, 1, 2, 3].map(i => Array.isArray(c.o) && c.o[i] ? 1 : 0));
      this.q("DELETE FROM ps WHERE e=? AND pk<>?", s.endpoint, pk); this.q("INSERT INTO ps VALUES(?,?,?,?,?,?,?) ON CONFLICT(pk) DO UPDATE SET e=excluded.e,p=excluded.p,a=excluded.a,o=excluded.o,l=excluded.l,seen=excluded.seen", pk, s.endpoint, k.p256dh, k.auth, o, c.l == "en" ? "en" : "th", t);
      this.q("DELETE FROM ph WHERE pk=?", pk); for (const h of (Array.isArray(c.h) ? c.h : []).slice(0, 60)) if (/^[0-9a-f]{32}$/.test(h)) this.q("INSERT OR IGNORE INTO ph VALUES(?,?)", h, pk); return Response.json({ ok: 1 });
    }
    if (what == "send") {
      if (!/^[0-9a-f]{32}$/.test(c.h) || !/^(inv|gf)$/.test(c.k)) return new Response("form", { status: 400 }); const day = dayOf(t);
      // one call a minute and thirty a day through each friendship, sixty a day for each caller
      for (const [id, gap, max] of [[c.h, 60, 30], [pk, 0, 60]]) { const r = this.q("SELECT t,day,n FROM pr WHERE h=?", id)[0]; if (r && (t - r.t < gap || r.day == day && r.n >= max)) return new Response("slow", { status: 429 }); this.q("INSERT INTO pr VALUES(?,?,?,1) ON CONFLICT(h) DO UPDATE SET n=CASE WHEN day=excluded.day THEN n+1 ELSE 1 END,t=excluded.t,day=excluded.day", id, t, day) }
      const n = String(c.n || "").replace(/[<>&"'\u0000-\u001f\u200b-\u202e]/g, "").trim().slice(0, 12) || "?"; let sent = 0;
      for (const r of this.q("SELECT ps.* FROM ph JOIN ps ON ps.pk=ph.pk WHERE ph.h=? LIMIT 3", c.h)) { if (!JSON.parse(r.o)[c.k == "inv" ? 0 : 1]) continue; const en = r.l == "en", v = await push(await this.vap(), r, c.k == "inv" ? { k: "inv", t: en ? n + " wants to fight" : n + " ชวนดวล", b: en ? "Tap to open the game" : "แตะเพื่อเข้าเกม" } : { k: "gf", t: en ? "A gift from " + n : "ของขวัญจาก " + n, b: en ? "Waiting in your mailbox" : "รออยู่ในกล่องจดหมาย" }, c.k == "inv" ? 300 : 86400); if (v < 0) this.cut(r.pk); else sent += v }
      return Response.json({ ok: 1, sent });
    }
    return new Response("not found", { status: 404 });
  }
  cut(pk) { for (const T of ["ps", "ph", "pq"]) this.q(`DELETE FROM ${T} WHERE pk=?`, pk) }
  // noon: the daily things, only for those who have not been here today. seven in the evening: the new boss
  async rounds(t) {
    const D = dayOf(t), kv = k => +(this.q("SELECT v FROM kv WHERE k=?", k)[0] || { v: 0 }).v, set = (k, v) => this.q("INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, String(v));
    for (const [k, h, i] of [["day", 12, 3], ["boss", 19, 2]]) { const at = dayStart(D) + h * 3600; if (t >= at && t < at + 5400 && kv("s_" + k) != D) { set("s_" + k, D); this.q(`INSERT OR IGNORE INTO pq SELECT pk,? FROM ps WHERE json_extract(o,'$[${i}]')=1${k == "day" ? " AND seen<" + dayStart(D) : ""}`, k) } }
    const B = [["อสูรหมีลมดำ", "Black Wind Bear Demon"], ["ราชินีกระดูกขาว", "White Bone Queen"], ["มังกรเก้าเศียร", "Nine-Headed Dragon"]][D % 3];
    for (const r of this.q("SELECT pq.k kk,ps.* FROM pq JOIN ps ON ps.pk=pq.pk LIMIT 40")) { this.q("DELETE FROM pq WHERE pk=? AND k=?", r.pk, r.kk); const en = r.l == "en"; const v = await push(await this.vap(), r, r.kk == "boss" ? { k: "boss", t: (en ? "World boss today" : "บอสโลกวันนี้") + (B[0] ? ": " + B[en ? 1 : 0] : ""), b: en ? "Hit it together. The harder, the more gold" : "ทุกคนช่วยกันตี ยิ่งแรงยิ่งได้ทอง" } : { k: "day", t: "LOTUS HAVOC", b: en ? "New daily missions are in. Come and take your gold" : "ภารกิจวันใหม่มาแล้ว แวะมารับทองหน่อย" }, 10800); if (v < 0) this.cut(r.pk) }
    if (this.q("SELECT 1 FROM pq JOIN ps ON ps.pk=pq.pk LIMIT 1")[0]) return Date.now() + 1500; this.q("DELETE FROM pq");
    const next = [D, D + 1].flatMap(d => [12, 19].map(h => dayStart(d) + h * 3600 + 5)).filter(x => x > t).sort((a, b) => a - b)[0]; return next * 1000;
  }
  async put(e) {
    if (e.kind === 5) return this.gone(e);
    if (e.kind !== 30078 || !HEX64.test(e.pubkey || "") || !HEX64.test(e.id || "") || !/^[0-9a-f]{128}$/.test(e.sig || "") || typeof e.content != "string" || !Number.isInteger(e.created_at) || !Array.isArray(e.tags) || e.tags.length > 6 || e.tags.some(t => !Array.isArray(t) || t.length > 3 || t.some(v => typeof v != "string" || v.length > 80))) return "invalid: form";
    const D = e.tags.filter(t => t[0] == "d"); if (D.length != 1) return "invalid: tag";
    const d = D[0][1], k = kindOf(d); if (!k) return "blocked: not a game note";
    if (e.content.length > k.size) return "invalid: size";
    const t = sec(); if (e.created_at > t + (k.save ? 86400 : 600)) return "invalid: clock"; if (!k.save && e.created_at < t - 1800) return "invalid: too old";
    const old = this.q("SELECT at,j FROM n WHERE pk=? AND d=?", e.pubkey, d)[0];
    if (old && old.at > e.created_at) return "duplicate: have a newer one"; if (old && JSON.parse(old.j).id == e.id) return "";
    const id = await sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]));
    if (hex(id) != e.id) return "invalid: id"; let good = false; try { good = SCH.verify(un(e.sig), id, un(e.pubkey)) } catch (x) { } if (!good) return "invalid: signature";
    const ctx = { pk: e.pubkey, now: t, at: e.created_at, born: this.born, old: null, receipts: [], marks: {} };
    if (!k.save) {
      let c; try { c = JSON.parse(e.content) } catch (x) { return "invalid: content" }
      if (old) try { ctx.old = { at: old.at, c: JSON.parse(JSON.parse(old.j).content) } } catch (x) { }
      const H = new Map(); if (Array.isArray(c.w)) for (const r of c.w.slice(0, 150)) if (Array.isArray(r)) { const day = k.fn == "daily" ? +k.m[1] : r[3] | 0; H.set(day + "|" + r[0] + "|" + r[1], await sha(["bualf-win", day, r[0], e.pubkey, r[1]].join("|"))) }
      const why = check(k, c, ctx, {
        seen: (mid, w) => this.q("SELECT l FROM w WHERE mid=? AND w=?", mid, w)[0] || (x => x ? { l: "" } : null)(this.q("SELECT 1 FROM w WHERE mid=?", mid)[0]),
        verify: (day, mid, w, l, s) => { try { return SCH.verify(un(s), H.get(day + "|" + mid + "|" + l), un(l)) } catch (x) { return false } },
        known: pk => (this.q("SELECT f FROM p WHERE pk=?", pk)[0] || { f: 0 }).f,
        mark: n => this.q("SELECT v,at FROM mk WHERE pk=? AND k=?", e.pubkey, n)[0]
      });
      if (why) return this.no(e.pubkey, why);
    }
    if (!old) { if (this.q("SELECT COUNT(*) c FROM n WHERE pk=?", e.pubkey)[0].c >= 260) return "blocked: too many notes"; if (this.ctx.storage.sql.databaseSize > FULL) return "error: full" }
    const X = e.tags.find(q => q[0] == "expiration"), x = k.save ? 0 : Math.min(+(X && X[1]) || t + 30 * 86400, t + 200 * 86400), txt = JSON.stringify({ id: e.id, pubkey: e.pubkey, created_at: e.created_at, kind: e.kind, tags: e.tags, content: e.content, sig: e.sig });
    this.q("INSERT INTO n VALUES(?,?,?,?,?) ON CONFLICT(pk,d) DO UPDATE SET at=excluded.at,x=excluded.x,j=excluded.j", e.pubkey, d, e.created_at, x, txt);
    if (!k.save) { const p = this.q("SELECT s FROM p WHERE pk=?", e.pubkey)[0]; if (!p || t - p.s > 3600) this.q("INSERT INTO p(pk,f,s) VALUES(?,?,?) ON CONFLICT(pk) DO UPDATE SET s=excluded.s", e.pubkey, t, t); for (const r of ctx.receipts) this.q("INSERT OR IGNORE INTO w VALUES(?,?,?,?)", ...r); for (const n in ctx.marks) { const o = this.q("SELECT v,at FROM mk WHERE pk=? AND k=?", e.pubkey, n)[0]; if (!o || o.v != ctx.marks[n] || t - o.at > 21600) this.q("INSERT INTO mk VALUES(?,?,?,?) ON CONFLICT(pk,k) DO UPDATE SET v=excluded.v,at=excluded.at", e.pubkey, n, ctx.marks[n], e.created_at) } }
    if (!k.save) for (const w of this.ctx.getWebSockets()) { const a = w.deserializeAttachment(); if (a) for (const s in a.s) if (a.s[s].includes(d)) try { w.send(`["EVENT",${JSON.stringify(s)},${txt}]`) } catch (x) { } }
    return "";
  }
  req(ws, id, F) {
    const seen = new Set(), live = []; let n = 0, bytes = 0;
    for (const f of F) {
      if (!f || typeof f != "object" || Array.isArray(f.kinds) && !f.kinds.includes(30078)) continue;
      const A = (Array.isArray(f.authors) ? f.authors : []).filter(v => HEX64.test(v)).slice(0, 60), T = (Array.isArray(f["#d"]) ? f["#d"] : []).filter(v => typeof v == "string" && kindOf(v)).slice(0, 60);
      // a save is only handed to somebody who already knows whose it is
      if (T.some(v => kindOf(v).save) && !A.length || !T.length && !A.length) continue;
      const w = [], v = [], lim = Math.min(500, Math.max(1, f.limit | 0 || 100)); if (T.length) { w.push(`d IN (${T.map(() => "?")})`); v.push(...T) } if (A.length) { w.push(`pk IN (${A.map(() => "?")})`); v.push(...A) } w.push("(x=0 OR x>?)"); v.push(sec());
      for (const r of this.q(`SELECT pk,d,j FROM n WHERE ${w.join(" AND ")} ORDER BY at DESC LIMIT ${lim}`, ...v)) { const key = r.pk + r.d; if (seen.has(key)) continue; seen.add(key); if ((bytes += r.j.length) > 8e6) break; ws.send(`["EVENT",${JSON.stringify(id)},${r.j}]`); n++ }
      if (T.length && !A.length) live.push(...T);
    }
    if (live.length) { const a = ws.deserializeAttachment() || { s: {} }; a.s[id] = live.slice(0, 12); const k = Object.keys(a.s); if (k.length > 4) delete a.s[k[0]]; ws.serializeAttachment(a) }
    ws.send(JSON.stringify(["EOSE", id]));
  }
  // once a day: throw away what has run out
  async alarm() { const t = sec(), D = dayOf(t); if (this.cl != D) { this.cl = D; this.q("DELETE FROM n WHERE x>0 AND x<?", t); this.q("DELETE FROM w WHERE day<?", D - 130); this.q("DELETE FROM pr WHERE day<?", D); for (const r of this.q("SELECT pk FROM ps WHERE seen<? LIMIT 200", t - 60 * 86400)) this.cut(r.pk); this.hit.clear() } let nx = Date.now() + 36e5; try { nx = await this.rounds(t) } catch (e) { console.log("rounds " + e.message) } await this.ctx.storage.setAlarm(nx) }
}

const page = s => `<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LOTUS HAVOC</title><style>body{margin:0;background:#160a18;color:#ffeccb;font:17px/1.6 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}main{width:min(92vw,420px)}h1{margin:0;color:#ff5a3a;letter-spacing:.06em}p{margin:4px 0 18px}dl{display:grid;grid-template-columns:1fr auto;gap:8px 16px;margin:0;padding:16px;background:#2b1530}dd{margin:0;font-weight:700;color:#ffd27a;font-variant-numeric:tabular-nums}</style><main><h1>LOTUS HAVOC</h1><p>เซิร์ฟเวอร์ทำงานอยู่ คัดลอกลิงก์หน้านี้ไปใช้กับเกมได้เลย</p><dl>${[["ผู้เล่นที่รู้จัก", s.players], ["เข้ามาใน 24 ชั่วโมง", s.today], ["บัญชีที่เก็บเซฟ", s.saves], ["ชัยชนะที่ยืนยันแล้ว", s.wins], ["ข้อมูลผิดปกติที่ไม่รับ", s.refused], ["ต่ออยู่ตอนนี้", s.online], ["พื้นที่ที่ใช้ (MB)", s.mb]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl></main></html>`;
export default {
  async fetch(req, env) {
    const u = new URL(req.url), cors = { "access-control-allow-origin": "*", "cache-control": "no-store" };
    if (req.method == "OPTIONS") return new Response(null, { headers: { ...cors, "access-control-allow-methods": "GET,POST" } });
    const room = env.ROOM.get(env.ROOM.idFromName("main"));
    if (req.headers.get("Upgrade") == "websocket") return room.fetch(req);
    if (u.pathname.startsWith("/push/")) { const r = await room.fetch(req); return new Response(r.body, { status: r.status, headers: { ...cors, "content-type": r.headers.get("content-type") || "text/plain" } }) }
    if (req.method != "GET" || u.pathname != "/" && u.pathname != "/status") return new Response("not found", { status: 404, headers: cors });
    const s = await (await room.fetch(req)).json();
    return u.pathname == "/status" ? Response.json(s, { headers: cors }) : new Response(page(s), { headers: { ...cors, "content-type": "text/html;charset=utf-8" } });
  }
};
