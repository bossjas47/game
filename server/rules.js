// What an honest phone could have sent. Every number is checked against the clock and against what the same player sent before.
// Limits are generous on purpose: a real player must never be turned away, a made-up record must never get in.
export const BOTCAP = 899, GRACE = 14 * 86400;
const TZ = 25200, HEX64 = /^[0-9a-f]{64}$/;
export const dayStart = d => d * 86400 - TZ, dayOf = t => Math.floor((t + TZ) / 86400), weekOf = t => Math.floor((dayOf(t) + 3) / 7);
const int = v => Number.isFinite(+v) ? Math.floor(+v) : NaN;
// kinds of note, by the start of the tag. size: longest content, n: how many of these one player may keep
export const KINDS = [
  [/^bualf-save$/, { save: 1, size: 400000 }], [/^bualf-rc1$/, { save: 1, size: 4000 }],
  [/^bualf-rk1-(\d+)$/, { size: 60000, fn: "daily" }], [/^bualf-ld[12]-([\w-]{1,20})$/, { size: 60000, fn: "ladder" }],
  [/^bualf-wk1-(\d+)$/, { size: 400, fn: "week" }], [/^bualf-wb1-(\d+)$/, { size: 2000, fn: "boss" }], [/^bualf-gw1-(\d+)$/, { size: 2000, fn: "war" }],
  [/^bualf-c1-(\d+)(-\w{1,16})?$/, { size: 6000, fn: "chat" }], [/^bualf-g[1l]\d?(-[\w-]{1,24})?$/, { size: 6000 }], [/^bualf-gh1-\w{8}$/, { size: 9000 }],
  [/^bualf-gf1-[2-9A-Z]{8}$/, { size: 2500 }], [/^bualf-iv1-[\w-]{1,24}$/, { size: 1000 }], [/^bualf-(mk1|ml1|rp1|py1)$/, { size: 6000 }], [/^lotushavoc-(pc1|pl1)$/, { size: 60000 }], [/^lotushavoc-pa1-[2-9A-Z]{8}$/, { size: 1000 }], [/^lotushavoc-st1-[\w-]{1,20}$/, { size: 6000 }]
];
export const kindOf = d => { for (const [r, k] of KINDS) { const m = r.exec(d); if (m) return { ...k, m } } return null };

// api: verify(msg fields, sig, pk) for a receipt, seen(mid) -> {w,l}|null, known(pk) -> first second we met this player or 0
// returns "" when fine, or the reason; res.receipts are the new ones to remember
export function check(k, c, ctx, api) {
  if (!c || typeof c != "object" || Array.isArray(c)) return "content";
  return RULE[k.fn] ? RULE[k.fn](k, c, ctx, api) : "";
}
function receipts(L, ctx, api, day, max, newbies) {
  if (!Array.isArray(L)) return "receipts";
  if (L.length > max) return "too many receipts";
  const m = {}, per = {}; let fresh = 0;
  for (const r of L) {
    if (!Array.isArray(r) || !/^[0-9a-z]{4,12}$/.test(r[0]) || !HEX64.test(r[1]) || !/^[0-9a-f]{128}$/.test(r[2])) return "receipt form";
    const D = day ?? int(r[3]); if (!(D > 0) || D > dayOf(ctx.now) + 1) return "receipt day";
    if (m[r[0]]) return "same match twice"; m[r[0]] = 1;
    if (r[1] == ctx.pk) return "beat yourself";
    const p = r[1] + D; per[p] = (per[p] || 0) + 1; if (per[p] > 5) return "same rival";
    const s = api.seen(r[0], ctx.pk);
    if (s) { if (s.l != r[1]) return "match taken"; continue }
    if (!api.verify(D, r[0], ctx.pk, r[1], r[2])) return "receipt signature";
    const f = api.known(r[1]); if (!f || ctx.now - f < 3600) fresh++;
    ctx.receipts.push([r[0], ctx.pk, r[1], D]);
  }
  if (fresh > newbies) return "unknown rivals";
  // one win takes at least most of a minute, rooms included
  if (ctx.old && ctx.receipts.length > 6 + (ctx.now - ctx.old.at) / 35) return "too fast";
  return "";
}
const RULE = {
  daily(k, c, ctx, api) {
    const d = int(k.m[1]), lo = dayStart(d), at = ctx.at; if (at < lo || at > lo + 86400 + 900) return "day";
    const up = Math.floor((at - lo) / 60) + 2, t = int(c.t || 0), h = int(c.h || 0);
    if (!(t >= 0) || t > Math.min(1440, up)) return "time";
    if (ctx.old && t > (int(ctx.old.c.t) || 0) + (at - ctx.old.at) / 60 + 4) return "time jump";
    if (!(h >= 0) || h > 1800) return "city";
    if (h > 0) { const p = api.mark("city"); if (p ? h > p.v + 260 + (at - p.at) / 3600 * 14 : ctx.now - ctx.born > GRACE && h > 700) return "city jump"; ctx.marks.city = h }
    return receipts(c.w || [], ctx, api, d, 150, 15);
  },
  ladder(k, c, ctx, api) {
    const r = int(c.r || 0); if (!(r >= 0) || r > 9999) return "points";
    const e = receipts(c.w || [], ctx, api, null, 100, 15); if (e) return e;
    if (r > BOTCAP + 54 * (c.w || []).length) return "points without wins";
    if (ctx.old) { const g = (ctx.at - ctx.old.at) / 40 * 30 + 54 * ctx.receipts.length + 90; if (r > (int(ctx.old.c.r) || 0) + g) return "points jump" }
    return "";
  },
  week(k, c, ctx) { const t = int(c.t); if (int(k.m[1]) > weekOf(ctx.now) || int(k.m[1]) < weekOf(ctx.now) - 1) return "week"; return t >= 12000 && t <= 300000 ? "" : "time" },
  boss(k, c, ctx) {
    const d = int(k.m[1]), n = int(c.k), v = int(c.d); if (Math.abs(d - dayOf(ctx.now)) > 1) return "day";
    if (!(n >= 1 && n <= 3) || !(v >= 0) || v > n * 40000) return "damage";
    if (ctx.old && n > int(ctx.old.c.k) && (n - int(ctx.old.c.k)) * 20 > ctx.at - ctx.old.at) return "too fast";
    return ctx.old && v < int(ctx.old.c.d) ? "damage went down" : "";
  },
  war(k, c, ctx) {
    const w = int(k.m[1]), W = weekOf(ctx.now), n = int(c.k || 0); if (w > W || w < W - 1) return "week";
    const mx = w < W ? 21 : Math.min(21, 3 * (dayOf(ctx.now) - (w * 7 - 3) + 1)); if (!(n >= 0) || n > mx) return "tries";
    return Array.isArray(c.a) && c.a.length <= 9 && c.a.every(v => int(v) >= 0) ? "" : "points";
  },
  chat(k, c, ctx) { const d = int(k.m[1]); if (Math.abs(d - dayOf(ctx.now)) > 1) return "day"; return Array.isArray(c.m) && c.m.length <= 8 && c.m.every(m => Array.isArray(m) && String(m[1] || "").length <= 90) ? "" : "lines" }
};
