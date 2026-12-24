// World server for the game: one Durable Object holds players, cities and the daily boards.
import { DurableObject } from "cloudflare:workers";
const DAY = 864e5, TZ = 7 * 36e5, day = t => Math.floor((t + TZ) / DAY);
const HDR = { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" };
const clamp = (v, a, b) => Math.min(b, Math.max(a, +v || 0));
const BT = { hall: 4, gold: 3, rice: 3, store: 3, barr: 3, arch: 2, can: 2, thun: 2, shrine: 2, wall: 1 };
const CH = ["lian", "heng", "tang", "bajie", "wujing", "aobing"];
const name = s => String(s || "").replace(/[<>&"'\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, "").trim().slice(0, 12) || "นักสู้";
const hallOf = b => Math.max(1, ...b.filter(x => x.t == "hall").map(x => x.l));
const score = b => hallOf(b) * 100 + Math.round(b.reduce((a, x) => a + (x.t == "wall" ? x.l * .1 : x.l), 0));
function cleanCity(c) {
  if (!c || !Array.isArray(c.b)) return null;
  const b = [];
  for (const x of c.b.slice(0, 180)) {
    if (!BT[x && x.t]) continue;
    b.push({ t: x.t, x: clamp(x.x, 0, 24 - BT[x.t]) | 0, y: clamp(x.y, 0, 24 - BT[x.t]) | 0, l: clamp(x.l, 0, 10) | 0 });
  }
  if (b.filter(x => x.t == "hall").length != 1) return null;
  return { b, g: Math.floor(clamp(c.g, 0, 5e6)), f: Math.floor(clamp(c.f, 0, 5e6)) };
}
export class World extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.q = (s, ...a) => ctx.storage.sql.exec(s, ...a).toArray();
    ctx.blockConcurrencyWhile(async () => {
      this.q(`CREATE TABLE IF NOT EXISTS p(id TEXT PRIMARY KEY,k TEXT,n TEXT,ch TEXT,s INT,hall INT DEFAULT 0,sc INT DEFAULT 0,sct INT DEFAULT 0,city TEXT,sh INT DEFAULT 0,cap TEXT,seen INT,beat INT DEFAULT 0,made INT)`);
      this.q(`CREATE TABLE IF NOT EXISTS d(day INT,id TEXT,w INT DEFAULT 0,s INT DEFAULT 0,PRIMARY KEY(day,id))`);
      this.q(`CREATE TABLE IF NOT EXISTS ev(i INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT,j TEXT)`);
      this.q(`CREATE TABLE IF NOT EXISTS rk(id TEXT,k TEXT,day INT,PRIMARY KEY(id,k))`);
      this.q(`CREATE TABLE IF NOT EXISTS m(mid TEXT PRIMARY KEY,a TEXT,b TEXT,w INT,t INT)`);
      this.q(`CREATE TABLE IF NOT EXISTS pr(day INT,a TEXT,b TEXT,n INT,PRIMARY KEY(day,a,b))`);
      this.q(`CREATE TABLE IF NOT EXISTS rd(a TEXT,b TEXT,t INT)`);
      this.q(`CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT)`);
      this.q(`CREATE INDEX IF NOT EXISTS ip ON p(hall,seen)`); this.q(`CREATE INDEX IF NOT EXISTS ie ON ev(id)`);
      if (!(await ctx.storage.getAlarm())) await ctx.storage.setAlarm(this.nextMid(Date.now()));
    });
    this.hits = new Map();
  }
  nextMid(t) { return (day(t) + 1) * DAY - TZ + 2000 }
  tops(d) {
    const from = d * DAY - TZ;
    return {
      win: this.q(`SELECT d.id,p.n,p.ch,d.w v FROM d JOIN p ON p.id=d.id WHERE d.day=? AND d.w>0 ORDER BY d.w DESC,d.s ASC LIMIT 10`, d),
      city: this.q(`SELECT id,n,ch,sc v FROM p WHERE seen>=? AND sc>0 ORDER BY sc DESC,sct ASC LIMIT 10`, from),
      time: this.q(`SELECT d.id,p.n,p.ch,CAST(d.s/60 AS INT) v FROM d JOIN p ON p.id=d.id WHERE d.day=? AND d.s>=60 ORDER BY d.s DESC LIMIT 10`, d)
    };
  }
  // hand out the prizes of every finished day exactly once
  settle(now) {
    const d = day(now), r = this.q(`SELECT v FROM kv WHERE k='done'`), last = r.length ? +r[0].v : d - 1;
    if (last >= d - 1) { if (!r.length) this.q(`INSERT INTO kv VALUES('done',?)`, String(d - 1)); return }
    const y = d - 1, T = this.tops(y);
    for (const k of ["win", "city", "time"]) for (const e of T[k]) this.q(`INSERT OR IGNORE INTO rk VALUES(?,?,?)`, e.id, k, y);
    this.q(`UPDATE kv SET v=? WHERE k='done'`, String(y));
    this.q(`DELETE FROM d WHERE day<?`, d - 8); this.q(`DELETE FROM pr WHERE day<?`, d - 1); this.q(`DELETE FROM m WHERE t<?`, now - DAY); this.q(`DELETE FROM rd WHERE t<?`, now - DAY);
  }
  async alarm() { this.settle(Date.now()); await this.ctx.storage.setAlarm(this.nextMid(Date.now())) }
  drain(id) {
    const ev = this.q(`SELECT i,j FROM ev WHERE id=? ORDER BY i LIMIT 30`, id);
    if (ev.length) this.q(`DELETE FROM ev WHERE id=? AND i<=?`, id, ev[ev.length - 1].i);
    return { ev: ev.map(e => JSON.parse(e.j)), rk: this.q(`SELECT k FROM rk WHERE id=?`, id).map(e => e.k), now: Date.now() };
  }
  push(id, e) { this.q(`INSERT INTO ev(id,j) VALUES(?,?)`, id, JSON.stringify(e)) }
  async api(d) {
    const now = Date.now(), id = String(d.uid || ""), key = String(d.key || "");
    if (!/^[0-9a-f]{16}$/.test(id) || !/^[0-9a-f]{32}$/.test(key)) return { err: "id" };
    const h = this.hits.get(id) || { t: now, n: 0 }; if (now - h.t > 6e4) { h.t = now; h.n = 0 } h.n++; this.hits.set(id, h); if (this.hits.size > 5000) this.hits.clear(); if (h.n > 90) return { err: "slow" };
    this.settle(now);
    let p = this.q(`SELECT * FROM p WHERE id=?`, id)[0];
    if (p && p.k !== key) return { err: "key" };
    if (!p) { if (d.op != "sync" && d.op != "beat") return { err: "new" }; this.q(`INSERT INTO p(id,k,n,ch,s,seen,made) VALUES(?,?,?,?,0,?,?)`, id, key, name(d.n), "lian", now, now); p = this.q(`SELECT * FROM p WHERE id=?`, id)[0] }
    const D = day(now);
    switch (d.op) {
      case "sync": {
        const c = cleanCity(d.city), ch = CH.includes(d.ch) ? d.ch : "lian"; let sc = p.sc, sct = p.sct, hall = p.hall, city = p.city;
        if (c) { sc = score(c.b); hall = hallOf(c.b); if (sc != p.sc) sct = now; city = JSON.stringify(c) }
        const sh = Math.min(now + 3 * DAY, Math.max(0, +(d.city && d.city.sh) || 0));
        this.q(`UPDATE p SET n=?,ch=?,s=?,hall=?,sc=?,sct=?,city=?,sh=?,seen=? WHERE id=?`, name(d.n), ch, clamp(d.s, 0, 7) | 0, hall, sc, sct, city, sh, now, id);
        return this.drain(id);
      }
      case "beat": {
        const g = now - p.beat; this.q(`UPDATE p SET beat=?,seen=? WHERE id=?`, now, now, id);
        if (g > 2e4 && g < 1.5e5) this.q(`INSERT INTO d(day,id,s) VALUES(?,?,?) ON CONFLICT(day,id) DO UPDATE SET s=s+excluded.s`, D, id, Math.round(Math.min(g, 7e4) / 1000));
        return this.drain(id);
      }
      // both players must report the same result; the same pair counts five times a day
      case "win": {
        const mid = String(d.mid || "").slice(0, 12), opp = String(d.opp || ""); if (mid.length < 6 || opp == id || !/^[0-9a-f]{16}$/.test(opp)) return { err: "m" };
        const w = d.won ? id : opp, m = this.q(`SELECT * FROM m WHERE mid=?`, mid)[0];
        if (!m) { this.q(`INSERT INTO m VALUES(?,?,?,?,?)`, mid, id, opp, d.won ? 1 : 0, now); return { ok: 1, now } }
        if (m.a == id || m.b != id || m.a != opp || m.w > 1) return { ok: 0, now };
        const mw = m.w ? m.a : m.b; this.q(`UPDATE m SET w=2 WHERE mid=?`, mid); if (mw != w) return { ok: 0, now };
        const [a, b] = [id, opp].sort(); this.q(`INSERT INTO pr VALUES(?,?,?,1) ON CONFLICT(day,a,b) DO UPDATE SET n=n+1`, D, a, b);
        if (this.q(`SELECT n FROM pr WHERE day=? AND a=? AND b=?`, D, a, b)[0].n > 5) return { ok: 0, now };
        this.q(`INSERT INTO d(day,id,w) VALUES(?,?,1) ON CONFLICT(day,id) DO UPDATE SET w=w+1`, D, w); return { ok: 1, now };
      }
      case "targets": {
        const L = this.q(`SELECT id,n,ch,s,city FROM p WHERE id<>? AND city IS NOT NULL AND sh<? AND cap IS NULL AND seen<? AND seen>? AND hall BETWEEN ? AND ? AND id NOT IN(SELECT b FROM rd WHERE a=? AND t>?) ORDER BY RANDOM() LIMIT 4`, id, now, now - 18e4, now - 14 * DAY, p.hall - 2, p.hall + 2, id, now - 6 * 36e5);
        return { now, t: L.map(e => { const c = JSON.parse(e.city); return { id: e.id, ch: e.ch, s: e.s, c: { b: c.b, n: e.n, g: Math.floor(c.g * .2), f: Math.floor(c.f * .2) } } }) };
      }
      case "raid": {
        const t = this.q(`SELECT * FROM p WHERE id=?`, String(d.tid || ""))[0]; if (!t || t.id == id || t.sh > now || !t.city) return { ...this.drain(id), ok: 0 };
        if (this.q(`SELECT 1 FROM rd WHERE a=? AND b=? AND t>?`, id, t.id, now - 6 * 36e5).length) return { ...this.drain(id), ok: 0 }; this.q(`INSERT INTO rd VALUES(?,?,?)`, id, t.id, now);
        const c = JSON.parse(t.city), st = clamp(d.stars, 0, 3) | 0, g = Math.floor(clamp(d.g, 0, c.g * .2)), f = Math.floor(clamp(d.r, 0, c.f * .2)), cap = !!d.cap && st >= 2 && !t.cap; c.g -= g; c.f -= f;
        this.q(`UPDATE p SET city=?,sh=?,cap=? WHERE id=?`, JSON.stringify(c), st ? now + 6 * 36e5 : t.sh, cap ? JSON.stringify({ id, at: now }) : t.cap, t.id);
        this.push(t.id, { k: "raid", n: p.n, w: st ? 1 : 0, g, r: f, at: now }); if (cap) this.push(t.id, { k: "cap", id, n: p.n, ch: p.ch, s: p.s, at: now });
        return { ...this.drain(id), ok: 1 };
      }
      case "free": {
        if (p.cap) { const c = JSON.parse(p.cap); this.q(`UPDATE p SET cap=NULL,sh=? WHERE id=?`, now + 8 * 36e5, id); this.push(c.id, { k: "lost", id, n: p.n }) } return this.drain(id);
      }
      case "board": {
        const T = this.tops(D), my = {}; for (const k in T) { const i = T[k].findIndex(e => e.id == id); if (i >= 0) my[k] = i + 1; T[k] = T[k].map(e => ({ n: e.n, ch: e.ch, v: e.v, me: e.id == id ? 1 : 0 })) } return { ...T, my, now };
      }
    }
    return { err: "op" };
  }
}
export default {
  async fetch(req, env) {
    if (req.method == "OPTIONS") return new Response(null, { headers: { ...HDR, "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST" } });
    if (req.method != "POST") return new Response(JSON.stringify({ ok: 1, game: "bualf" }), { headers: HDR });
    if (+(req.headers.get("content-length") || 0) > 4e4) return new Response("{}", { status: 413, headers: HDR });
    let d; try { const t = await req.text(); if (t.length > 4e4) throw 0; d = JSON.parse(t) } catch (e) { return new Response("{}", { status: 400, headers: HDR }) }
    const r = await env.WORLD.get(env.WORLD.idFromName("w1")).api(d);
    return new Response(JSON.stringify(r), { status: r.err ? 400 : 200, headers: HDR });
  }
};
