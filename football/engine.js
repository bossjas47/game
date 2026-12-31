// เครื่องจำลอง: ลีก แมตช์ พัฒนาการ ตลาดนักเตะ
let G = null;
const R = Math.random;
const rnd = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[Math.floor(R() * a.length)];
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), sig = x => 1 / (1 + Math.exp(-x));
const roll = p => R() < p;
const nrm = () => (R() + R() + R() + R() - 2) * 1.2;
function poi(l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= R(); } while (p > L); return k - 1; }
function lerp(t, x) { // ตารางจุดเชื่อมเส้นตรง
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, b] = t[i - 1], [c, d] = t[i]; return b + (d - b) * (x - a) / (c - a); }
  return t[t.length - 1][1];
}
function wpick(ids, f) { let s = 0; const w = ids.map(i => { const v = f(i); s += v; return v; }); let r = R() * s; for (let i = 0; i < ids.length; i++) if ((r -= w[i]) <= 0) return ids[i]; return ids[ids.length - 1]; }

// ---------- ข้อมูลพื้นฐาน ----------
const S = id => G.S[id] ?? CL[id].s;
const lgOf = id => { for (const k in G.L) if (G.L[k].includes(id)) return k; return null; };
const myLg = () => lgOf(G.club);
const ovrOf = (a, pos) => a.reduce((s, v, i) => s + v * POS[pos].w[i], 0);
const ovr = () => ovrOf(G.p.a, G.p.pos);
const O = () => Math.round(ovr());
const isGK = () => G.p.pos === 'GK';
const isDef = () => ['GK', 'CB', 'FB'].includes(G.p.pos);
const isAtt = () => ['ST', 'W', 'AM'].includes(G.p.pos);
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const form = () => G.rt.length < 3 ? 6.7 : avg(G.rt.slice(-8));
const seasonAvg = () => G.ss.rn ? G.ss.rs / G.ss.rn : 0;
const DAY0 = y => new Date(y, 7, 14);
const MTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
function dstr(d) { const t = DAY0(G.y); t.setDate(t.getDate() + d); return t.getDate() + ' ' + MTH[t.getMonth()]; }
const absD = d => (G.y - 2026) * 365 + d;
const today = () => G.ci < G.cal.length ? G.cal[G.ci].d : 285;
const sy = y => y + '/' + String(y + 1).slice(2);
const SPAN = 280;

function value(o = ovr(), age = G.p.age, years = Math.max(0, G.con.end - G.y), lg = myLg()) {
  let v = lerp([[50, .02], [55, .06], [60, .25], [65, .9], [70, 3], [75, 11], [80, 32], [85, 78], [90, 140], [95, 200]], o);
  const gap = Math.max(0, G.p.pot - o);
  if (age <= 23) v *= 1 + gap * .045; else if (age > 27) v *= lerp([[27, 1], [29, .72], [31, .42], [33, .2], [35, .08], [38, .02]], age - (isGK() ? 3 : 0));
  v *= years <= 1 ? .55 : years <= 2 ? .82 : 1;
  v *= lg ? lerp([[40, .5], [60, .7], [75, .9], [100, 1.1]], LG[lg].pr) : .5;
  return Math.max(.01, v * (1 + (form() - 6.8) * .18));
}
function wageFor(id, o = ovr()) { // พันยูโรต่อสัปดาห์
  const lg = lgOf(id), w = lerp([[50, .15], [55, .35], [60, 1], [65, 3], [70, 10], [75, 28], [80, 70], [85, 150], [90, 280], [95, 420]], o);
  return Math.max(.1, w * (lg ? LG[lg].wg : .2) * (S(id) >= 85 ? 1.15 : 1));
}
const budget = id => { const k = lgOf(id); return lerp([[56, .3], [62, .9], [66, 2.5], [70, 6], [75, 18], [80, 48], [85, 110], [89, 190]], S(id)) * (k ? LG[k].mo : .3); };

// ---------- เริ่มเกม ----------
function newCareer(f) {
  const t = TAL[f.tal], nat = NAT[f.nat], age = 17, nb = lerp([[53, 51], [60, 53], [67, 55], [74, 57], [80, 59], [88, 62]], nat.s);
  let pot = f.tal === 'rnd' ? Math.round(cl(80 + nrm() * 6, 70, 95)) : ri(t.p[0], t.p[1]);
  const o0 = cl(nb + t.b + (pot - 82) * .22 + rnd(-1, 1), 48, 68);
  const tl = TILT[f.pos], st = STY[f.style].t;
  let a = tl.map((x, i) => o0 + x + (f.pos === 'GK' ? st[i] * .3 : st[i] * .8) + rnd(-1.5, 1.5));
  if (f.h >= 186) { a[5] += 2; a[0] -= 1; } if (f.h <= 172) { a[0] += 1; a[5] -= 2; }
  const d = o0 - ovrOf(a, f.pos); a = a.map(x => cl(x + d, 20, 90));
  G = {
    v: 1, y: 2026, p: { ...f, age, a, pot, look: { ...f.look } }, club: null, parent: null, con: { end: 2028, wage: .3 },
    S: {}, L: {}, P: {}, T: {}, dn: {}, ord: {}, prev: {}, cont: JSON.parse(JSON.stringify(CONT0)),
    cal: [], ci: 0, rt: [], ss: newSS(), log: [], news: [], hist: [], trans: [], tro: [], aw: [], int: {},
    mo: 70, tr: 45, fa: 20, fm: 3, ft: 100, money: 5, staff: { fit: 0, phy: 0, psy: 0, agt: 0 }, own: [],
    inj: null, ban: 0, sh: .4, caps: { ap: 0, g: 0, a: 0 }, foc: 'all', seen: {}, evc: 0, injw: 0, reds: 0, prn: 1, join: 0, peak: 0, pend: null, champs: []
  };
  for (const k in BASEL) { G.L[k] = [...BASEL[k]]; G.ord[k] = shuffle([...BASEL[k]]); }
  for (const k in BASEP) G.P[k] = [...BASEP[k]];
  CL.forEach(c => G.S[c.id] = c.s);
  G.tl = { n: {}, id: null }; G.pend = { k: 'aca' }; fixSave();
  G.peak = O();
}
// เพิ่ม/ลดค่าแบบอิ่มตัว ยิ่งสูงยิ่งขึ้นยาก
function up(k, x) { G[k] = cl(G[k] + (x > 0 ? x * cl(1.25 - G[k] / 90, .12, 1) : x), k === 'mo' ? 5 : 0, 100); }
const newSS = () => ({ ap: 0, st: 0, g: 0, a: 0, min: 0, cs: 0, yc: 0, rc: 0, rs: 0, rn: 0, mom: 0, L: [0, 0, 0], C: [0, 0, 0], E: [0, 0, 0], u: [0, 0], n: [0, 0], og: 0 });
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
function chooseStart(id, tier = 1) {
  G.club = id; const lg = lgOf(id);
  G.con = { end: 2026 + [1, G.p.age >= 18 ? 4 : 3, 4][tier], wage: +(wageFor(id) * [.4, .6, 1][tier]).toFixed(2) }; G.tr = [36, 45, 60][tier]; G.base = lg;
  G.trans.push({ y: G.y, age: G.p.age, from: null, to: id, fee: 0, t: 'เซ็นสัญญาอาชีพฉบับแรก' });
  G.fa = 25; news(`${CL[id].n} เซ็นสัญญา ${G.p.name} วัย ${G.p.age} ปี จากอะคาเดมี`);
  G.pend = { k: 'pre' };
}

// ---------- ปฏิทินฤดูกาล ----------
const teamsN = k => G.L[k].length;
const roundsN = k => Math.min(LG[k].max || 99, (teamsN(k) - 1) * 2);
function pairs(k, r) { // วิธีหมุนวง
  const t = G.ord[k], n = t.length, m = n - 1, h2 = r >= m; r %= m;
  const out = [];
  for (let i = 0; i < n / 2; i++) {
    const a = i === 0 ? t[n - 1] : t[(r + i) % m], b = i === 0 ? t[r % m] : t[(r - i + m) % m];
    const sw = (i === 0 ? r % 2 === 1 : i % 2 === 1) !== h2;
    out.push(sw ? [b, a] : [a, b]);
  }
  return out;
}
const rDay = (k, r) => Math.round((r + .5) / roundsN(k) * SPAN);
function contOf(id) { for (const c in G.cont) if (G.cont[c].includes(id)) return c; return null; }
function buildCal(mid) {
  const k = myLg(), cal = [], from = mid ? today() : -1;
  for (let r = 0; r < roundsN(k); r++) { const d = rDay(k, r); if (d > from && (!mid || r >= (G.dn[k] || 0))) cal.push({ t: 'L', r, d }); }
  if (!mid) {
    [.17, .32, .52, .68, .82, .985].forEach((f, i) => cal.push({ t: 'C', s: i, d: Math.round(f * SPAN) }));
    G.cup = { on: true, s: 0 };
    const c = contOf(G.club); G.eu = null;
    if (c) {
      const n = c === 'UECL' ? 6 : c === 'CCC' ? 4 : 8; G.eu = { c, on: true, pts: 0, n, op: [], agg: null };
      for (let i = 0; i < n; i++) cal.push({ t: 'E', s: 'LP', i, d: Math.round((.11 + i * .062) * SPAN) });
      [['PO', .63], ['R16', .71], ['QF', .8], ['SF', .9]].forEach(([s, f]) => { cal.push({ t: 'E', s, l: 1, d: Math.round(f * SPAN) }, { t: 'E', s, l: 2, d: Math.round((f + .025) * SPAN) }); });
      cal.push({ t: 'E', s: 'F', d: SPAN + 4 });
    }
    cal.push({ t: 'W', d: 154 });
  }
  [22, 57, 92, 222].forEach((d, i) => { if (d > from) cal.push({ t: 'N', i, d }); });
  cal.sort((a, b) => a.d - b.d || (a.t === 'L' ? 1 : -1));
  G.cal = cal; G.ci = 0;
}
function startSeason() {
  for (const k in G.L) { G.ord[k] = shuffle([...G.L[k]]); G.dn[k] = 0; G.T[k] = {}; G.L[k].forEach(i => G.T[k][i] = [0, 0, 0, 0, 0, 0]); }
  G.ss = newSS(); G.log = []; G.stro = []; G.reds = 0; G.injw = 0; G.sseen = {}; G.evgap = 0; G.contacted = {}; G.newA = []; G.ft = Math.max(G.ft, 95); G.yct = 0;
  buildCal(false);
  G.tgt = target();
  G.pend = null; news(`เปิดฤดูกาล ${sy(G.y)} กับ ${CL[G.club].n}`);
}
function role(id = G.club) { const g = ovr() - S(id); return g >= 3 ? 3 : g >= -1.5 ? 2 : g >= -5.5 ? 1 : 0; }
const ROLE = ['ดาวรุ่งปั้น', 'ตัวหมุนเวียน', 'ตัวจริง', 'ตัวชูโรง'];
function target() {
  const r = role(), p = G.p.pos, n = roundsN(myLg());
  if (r === 0) return { k: 'ap', n: G.p.age < 20 ? 5 : 10, t: x => 0 };
  if (isGK()) return { k: 'cs', n: Math.round(n * [.05, .15, .24, .28][r]) };
  if (p === 'CB' || p === 'FB' || p === 'CM') return { k: 'rt', n: [6.6, 6.7, 6.9, 7.05][r] };
  return { k: 'ga', n: Math.round(n * (p === 'ST' ? [.1, .2, .38, .55] : [.1, .18, .32, .45])[r]) };
}
function tgtText(t) { return { ap: `ลงสนามให้ได้ ${t.n} นัด`, cs: `เก็บคลีนชีต ${t.n} นัด`, rt: `เรตติ้งเฉลี่ย ${t.n} ขึ้นไป`, ga: `ประตู+แอสซิสต์รวม ${t.n} ลูก` }[t.k]; }
function tgtNow(t) { const s = G.ss; return { ap: s.ap, cs: s.cs, rt: +seasonAvg().toFixed(2), ga: s.g + s.a }[t.k]; }
const news = t => { G.news.unshift({ y: G.y, d: G.cal.length ? today() : 0, t }); if (G.news.length > 60) G.news.pop(); };

// ---------- จำลองลีกอื่น ----------
function lams(sh, sa, neutral) { const d = (sh - sa) * .047, h = neutral ? 0 : .13; return [1.38 * Math.exp(d + h), 1.3 * Math.exp(-d - h * .6)]; }
function rec(k, a, b, x, y) { const A = G.T[k][a], B = G.T[k][b]; A[3] += x; A[4] += y; B[3] += y; B[4] += x; if (x > y) { A[0]++; B[2]++; A[5] += 3; } else if (x < y) { B[0]++; A[2]++; B[5] += 3; } else { A[1]++; B[1]++; A[5]++; B[5]++; } }
function simRound(k, r, skip) { for (const [a, b] of pairs(k, r)) { if (a === skip || b === skip) continue; const [l, m] = lams(S(a), S(b)); rec(k, a, b, poi(l), poi(m)); } }
function advance(d, all) { // จำลองทุกลีกจนถึงวันที่ d
  const me = all ? null : myLg();
  for (const k in G.L) { if (k === me) continue; const n = roundsN(k); while (G.dn[k] < n && (all || rDay(k, G.dn[k]) <= d)) { simRound(k, G.dn[k]); G.dn[k]++; } }
}
const table = k => [...G.L[k]].sort((a, b) => { const A = G.T[k][a], B = G.T[k][b]; return B[5] - A[5] || (B[3] - B[4]) - (A[3] - A[4]) || B[3] - A[3] || S(b) - S(a); });
const posOf = (k, id) => table(k).indexOf(id) + 1;

// ---------- แมตช์ของเรา ----------
const EUN = { LP: 'รอบลีก', PO: 'เพลย์ออฟ', R16: 'รอบ 16 ทีม', QF: 'รอบ 8 ทีม', SF: 'รอบรองชนะเลิศ', F: 'รอบชิงชนะเลิศ' };
const CUPN = ['รอบ 64 ทีม', 'รอบ 32 ทีม', 'รอบ 16 ทีม', 'รอบ 8 ทีม', 'รอบรองชนะเลิศ', 'รอบชิงชนะเลิศ'];
const cupLgs = () => { const k = myLg(); const top = LG[k].up || k; return [top, LG[top].low].filter(Boolean); };
function active(e) {
  if (e.t === 'C') return G.cup && G.cup.on && G.cup.s === e.s;
  if (e.t === 'E') return G.eu && G.eu.on && (e.s !== 'PO' || G.eu.po);
  if (e.t === 'N') return natCall();
  if (e.t === 'W') return !G.parent;
  return true;
}
function natCall() { const n = NAT[G.p.nat]; return ovr() >= n.s - 5 - (G.p.age <= 21 ? 1 : 0) + (G.fm > 70 ? -1 : 0) && !hurt(); }
const hurt = () => G.inj && G.inj.until > absD(today());
function peekNext() { let i = G.ci; while (i < G.cal.length && !active(G.cal[i])) i++; return i < G.cal.length ? G.cal[i] : null; }
function oppFor(e) {
  if (e.op != null) return;
  if (e.t === 'L') { const p = pairs(myLg(), e.r).find(x => x.includes(G.club)); e.op = p[0] === G.club ? p[1] : p[0]; e.h = p[0] === G.club; return; }
  if (e.t === 'C') {
    const L = cupLgs(); let ids = L.flatMap(k => G.L[k]).filter(i => i !== G.club && !RESERVE.includes(i));
    if (e.s < 2 && G.P[myLg()]) ids = ids.concat(G.P[myLg()]);
    e.op = wpick(ids, i => Math.exp((S(i) - 74) * (e.s - 1.5) * .05)); e.h = e.s === 5 ? null : roll(.5); return;
  }
  if (e.t === 'E') {
    const c = G.eu.c, nat = LG[myLg()].ct;
    let pool = [...G.cont[c].filter(i => i !== G.club && (e.s !== 'LP' || LG[lgOf(i)]?.ct !== nat)), ...GUEST[CONTG[c]]].filter(i => !G.eu.op.includes(i));
    if (!pool.length) pool = GUEST[CONTG[c]];
    if (e.l === 2) { e.op = G.eu.last; e.h = true; return; }
    const k = { LP: .02, PO: .02, R16: .1, QF: .18, SF: .26, F: .32 }[e.s];
    e.op = wpick(pool, i => Math.exp((S(i) - 78) * (c === 'UCL' ? k : k * .4))); G.eu.op.push(e.op); G.eu.last = e.op;
    e.h = e.s === 'F' ? null : e.l === 1 ? false : e.i % 2 === 0;
  }
}
function compName(e) { return e.t === 'L' ? LG[myLg()].n : e.t === 'C' ? LG[myLg()].cup : e.t === 'E' ? CONTN[G.eu.c] : e.t === 'T' ? e.n : 'ทีมชาติ'; }
function stageName(e) { return e.t === 'L' ? `นัดที่ ${e.r + 1}` : e.t === 'C' ? CUPN[e.s] : e.t === 'E' ? EUN[e.s] + (e.l ? ` นัดที่ ${e.l}` : e.s === 'LP' ? ` นัดที่ ${e.i + 1}` : '') : e.s || ''; }
function selP() { // โอกาสได้ออกสตาร์ต
  return sig((ovr() - (S(G.club) - 1.5)) * .45 + (G.tr - 50) / 18 + (form() - 6.8) * .8 + (G.parent ? .8 : 0));
}

function step() { // เดินปฏิทินหนึ่งรายการ
  if (G.pend) return;
  while (G.ci < G.cal.length && !active(G.cal[G.ci])) G.ci++;
  if (G.ci >= G.cal.length) return endSeason();
  const e = G.cal[G.ci];
  advance(e.d);
  if (G.inj && G.inj.until <= absD(e.d)) { news(`หายเจ็บจาก${G.inj.n} กลับมาซ้อมเต็มรูปแบบ`); if (G.inj.w >= 8) G.back = 1; if (G.inj.w >= 16) G.bigback++; G.inj = null; }
  if (e.t === 'W') { G.ci++; return openWindow(true); }
  if (e.t === 'N') { natBreak(e); G.ci++; return; }
  oppFor(e); playClub(e);
}
function playClub(e) {
  const sm = S(G.club), so = S(e.op);
  let min = 0, st = false, why = '';
  if (hurt()) why = 'บาดเจ็บ'; else if (G.ban > 0) { why = 'ติดโทษแบน'; G.ban--; }
  else {
    let p = selP(); if (e.t === 'C' && e.s < 3) p = p * .7 + (G.p.age <= 21 || role() <= 1 ? .35 : -.1); if (G.ft < 55) p -= .3;
    if (roll(cl(p, .01, .97))) { st = true; min = roll(isDef() ? .85 : .55) ? 90 : ri(58, 88); }
    else if (!isGK() && roll(cl(.25 + p, .08, .75))) min = ri(6, 32);
    else why = p < .12 ? 'ไม่มีชื่อ' : 'นั่งสำรอง';
  }
  const mine = sm + (min >= 45 ? (ovr() - sm) * .13 : 0) + (st && G.p.trait === 'hot' && isRival(G.club, e.op) ? .6 : 0);
  const [lh, la] = e.h === false ? lams(so, mine).reverse() : lams(mine, so, e.h === null);
  const m = { e, op: e.op, h: e.h, gf: poi(lh), ga: poi(la), min, st, why, xg: 0, xa: 0, xr: 0, so };
  const big = (e.t === 'C' && e.s >= 4) || (e.t === 'E' && ['SF', 'F'].includes(e.s) && e.l !== 1);
  G.m = m;
  if (min >= 20 && roll(big ? .8 : isRival(G.club, e.op) ? .42 : .2) && momentFor()) return;
  finish(m);
}
function momentFor() {
  const c = MOM.filter(x => !x.sp && x.p.includes(G.p.pos) && !(G.lmo || []).includes(x.id) && (!x.if || x.if(G.m))); if (!c.length) return false;
  const x = wpick(c, y => y.if ? 2.2 : 1); G.lmo = [x.id, ...(G.lmo || [])].slice(0, 4); G.pend = { k: 'mo', id: x.id, min: x.min ? ri(...x.min) : ri(52, 90) }; return true;
}
function moP(c, id) {
  const st = G.p.a[c.s], k = sklOf(id || G.pend.id); // ทักษะประจำตัวเพิ่มโอกาส
  return cl(.5 + (st - G.m.so) * .016 + c.b + (G.mo - 50) * .0012 + (G.p.trait === 'led' ? .03 : 0) + (G.staff.psy ? .03 : 0) + (k && G.sk.includes(k) ? .1 : 0), .05, .94);
}
function doMoment(i) {
  const M = MOM.find(x => x.id === G.pend.id), c = M.c[i], ok = roll(moP(c)), r = ok ? c.ok : c.no, m = G.m;
  if (r.g) { m.gf++; m.xg++; } if (r.as) { m.gf++; m.xa++; } if (r.tg) m.gf++; if (r.ga) m.ga++;
  if (r.red) m.red = true; if (r.yc) m.yc = true;
  m.xr += r.r || 0; const chips = eff(r), nx = r.nx || (r.rb && roll(.4) ? 'reb' : null);
  if (ok) { const n = countMo(M.id); if (n) chips.push(n); }
  G.pend = { k: 'mor', ok, x: r.x, chips, min: G.pend.min, t: M.t, nx };
}
function endMoment() { const m = G.m, P = G.pend; if (P.nx) { G.pend = { k: 'mo', id: P.nx, min: P.min }; return; } G.pend = null; finish(m); }

// ---------- ดวลจุดโทษ: a ทีมเรา, b คู่แข่ง, w ขั้นที่รอผู้เล่น ----------
function needPK(m) {
  if (m.pk || m.min <= 0 || m.red || (m.st && m.min < 80)) return false; const e = m.e;
  if (e.t === 'C') return m.gf === m.ga; if (e.t === 'T') return !!m.ko && m.gf === m.ga;
  if (e.t === 'E' && e.s !== 'LP' && e.l !== 1) return e.l === 2 ? G.eu.agg[0] + m.gf === G.eu.agg[1] + m.ga : m.gf === m.ga;
  return false;
}
function startSO() { G.pend = { k: 'so', a: [], b: [], f: roll(.5) ? 0 : 1, o: 0, w: 'ord', msg: '' }; if (isGK()) { G.pend.w = 'run'; soRun(); } }
function soEnd(P) {
  const x = P.a.length, y = P.b.length, u = P.a.filter(Boolean).length, v = P.b.filter(Boolean).length;
  if (x <= 5 && y <= 5) { if (u > v + 5 - y) return 1; if (v > u + 5 - x) return -1; return 0; }
  return x === y && u !== v ? (u > v ? 1 : -1) : 0;
}
function soRun() {
  const P = G.pend;
  for (let i = 0; i < 80; i++) {
    const z = soEnd(P); if (z) { P.w = 'done'; P.win = z > 0; return; }
    const us = ((P.a.length + P.b.length) % 2 === 0) === (P.f === 0);
    if (us) { if (!isGK() && P.a.length + 1 === P.o) { P.w = 'kick'; return; } P.a.push(roll(.76)); }
    else if (isGK()) { P.d = wpick([0, 1, 2], q => [.42, .16, .42][q]); P.cue = roll(.62) ? P.d : pick([0, 1, 2]); P.w = 'dive'; return; }
    else P.b.push(roll(.75));
  }
}
const soTen = () => { const P = G.pend; return P.a.length >= 4; };
function soOrder(n) { G.pend.o = n; G.pend.w = 'run'; soRun(); }
function soKick(d) { // 0 ซ้าย 1 กลาง 2 ขวา
  const P = G.pend, k = wpick([0, 1, 2], q => [.44, .12, .44][q]), a = G.p.a[1], q = cl(.9 + (a - 74) * .005 + (G.mo - 60) * .001 + (G.sk.includes('pk') ? .05 : 0) - (soTen() ? .04 : 0), .7, .98);
  const ok = k === d ? roll(d === 1 ? .12 : cl(.34 + (a - 74) * .008 + (G.sk.includes('pk') ? .1 : 0), .15, .62)) : roll(d === 1 ? .98 : q);
  P.a.push(ok); P.me = ok; P.kd = k; P.msg = ok ? (k === d ? 'เขาพุ่งถูกทาง แต่บอลแรงและแม่นเกินไป เข้า!' : 'ผู้รักษาประตูไปคนละทาง เข้าประตู!') : k === d ? 'ผู้รักษาประตูอ่านออกและปัดได้' : 'บอลชนเสาออกไป';
  G.m.xr += ok ? .3 : -.4; up('mo', ok ? 6 : -10); up('fa', ok ? 4 : -5); if (ok) { up('fm', 2); const n = countMo('so'); if (n) P.msg += ' ' + n[1]; }
  P.w = 'run'; soRun();
}
function soDive(d) {
  const P = G.pend, sv = d === P.d ? roll(cl(.42 + (G.p.a[1] - 72) * .012 + (G.sk.includes('gk') ? .1 : 0), .22, .8)) : roll(.08);
  P.b.push(!sv); P.sv = (P.sv || 0) + (sv ? 1 : 0); P.msg = sv ? (d === P.d ? 'เซฟได้! คุณพุ่งถูกทาง' : 'เขายิงหลุดกรอบเอง!') : d === P.d ? 'พุ่งถูกทางแล้ว แต่บอลแรงเกินเอื้อม' : 'คนละทาง เข้าประตู';
  if (sv) { G.m.xr += .5; up('fa', 5); up('fm', 2); up('mo', 5); }
  P.w = 'run'; soRun();
}
function soFin() { const m = G.m, P = G.pend; m.pk = { w: P.win }; if (P.win) { G.sow++; up('mo', 6); } G.pend = null; finish(m); }

function finish(m) {
  if (needPK(m)) return startSO();
  const e = m.e, P = POS[G.p.pos], own = m.so;
  const isN = e.t === 'T', sm = isN ? NAT[G.p.nat].s : S(G.club);
  let g = 0, a = 0;
  if (m.min > 0) {
    const q = Math.exp((G.p.a[1] - (sm + TILT[G.p.pos][1])) * .035 + (ovr() - sm) * .02 + (form() - 6.8) * .12), q2 = Math.exp((G.p.a[2] - (sm + TILT[G.p.pos][2])) * .03 + (ovr() - sm) * .02);
    const pg = Math.min(.55, P.g * q) * m.min / 90, pa = Math.min(.4, P.as * q2) * m.min / 90;
    for (let i = 0; i < m.gf - m.xg - m.xa; i++) { const x = R(); if (x < pg) g++; else if (x < pg + pa) a++; }
    g += m.xg; a += m.xa;
  }
  m.g = g; m.a = a;
  const win = m.gf > m.ga, dr = m.gf === m.ga;
  if (m.min > 0) {
    let r = 6.62 + (win ? .28 : dr ? 0 : -.28) + g * .8 + a * .55 + (ovr() - sm) * .03 + nrm() * .55 + m.xr;
    if (isDef()) r += m.ga === 0 ? .55 : m.ga >= 3 ? -.35 : .08;
    if (m.min < 35) r = 6.4 + (r - 6.4) * .6;
    const card = R(), hot = G.p.trait === 'hot' ? 1.7 : 1;
    if (!m.yc && card < .11 * hot * (isGK() ? .3 : isAtt() ? .8 : 1.3) * m.min / 90) m.yc = true;
    if (!m.red && R() < .004 * hot * m.min / 90) m.red = true;
    if (m.red) r -= 1.6;
    m.r = cl(+r.toFixed(1), 3, 10);
    G.rt.push(m.r); if (G.rt.length > 12) G.rt.shift();
  }
  if (isN) return tourAfter(m);
  // สถิติ
  const s = G.ss;
  if (m.min > 0) {
    s.ap++; if (m.st) s.st++; s.g += g; s.a += a; s.min += m.min; s.rs += m.r; s.rn++;
    const b = s[e.t]; b[0]++; b[1] += g; b[2] += a;
    if (isDef() && m.ga === 0 && m.min >= 60) s.cs++;
    if (m.r >= 8.3 && win) s.mom++;
    if (m.yc) { s.yc++; G.yct = (G.yct || 0) + 1; if (G.yct >= 5) { G.yct = 0; G.ban = Math.max(G.ban, 1); news('สะสมใบเหลืองครบ 5 ใบ โดนแบน 1 นัด'); } }
    if (m.red) { s.rc++; G.reds++; G.ban = ri(1, 3); G.tr -= 4; news(`โดนใบแดงในเกมกับ ${CL[m.op].n} ถูกแบน ${G.ban} นัด`); }
    up('tr', (m.r - 6.8) * 1.7); up('fa', (m.r - 6.85) * 1.1 + g * .6);
    up('mo', (m.r - 6.8) * 1.6 + (win ? .7 : dr ? 0 : -.8));
    const pr = LG[myLg()].pr / 100; up('fm', (g * .5 + a * .25 + Math.max(0, m.r - 7.2) * .7 + (isDef() ? .15 : .05)) * pr * (G.p.trait === 'sta' ? 1.4 : 1) * (e.t === 'E' ? 1.6 : 1));
    const cap = lerp([[55, 12], [65, 30], [72, 46], [78, 64], [83, 80], [88, 95], [91, 100]], ovr()); if (G.fm > cap) G.fm -= Math.min(.35, (G.fm - cap) * .05);
    G.ft = cl(G.ft - m.min / 90 * (7 - G.staff.fit) + 1, 20, 100);
    if (g >= 3) G.hatn++;
    if (g >= 3) news(`แฮตทริก! ${G.p.name} ซัด ${g} ประตูใส่ ${CL[m.op].n}`);
    injRoll(m);
  } else {
    if (why18(m) && G.p.age <= 21 && role() === 0 && roll(.75)) { const ug = isGK() ? 0 : poi(isAtt() ? .45 : .1); s.u[0]++; s.u[1] += ug; m.u21 = ug; }
    if (!hurt() && !G.ban && G.p.age > 20) G.mo = cl(G.mo - 1.1, 5, 100);
  }
  G.sh = G.sh * .9 + .1 * (m.min > 0 ? Math.min(1, .35 + m.min / 90 * .65) : m.u21 != null ? .6 : hurt() ? 0 : .15);
  const nx = G.cal.slice(G.ci + 1).find(active); G.ft = cl(G.ft + Math.min(9, ((nx ? nx.d : 285) - e.d) * 1.15), 20, 100);
  G.money += G.con.wage * 52 * .55 / Math.max(30, G.cal.length) - staffCost() / Math.max(30, G.cal.length);
  // ผลแต่ละรายการ
  let note = '';
  if (e.t === 'L') { const k = myLg(); m.h ? rec(k, G.club, m.op, m.gf, m.ga) : rec(k, m.op, G.club, m.ga, m.gf); simRound(k, e.r, G.club); G.dn[k] = e.r + 1; }
  else if (e.t === 'C') note = koCup(m);
  else note = koEu(m);
  logM(m, note);
  lifeMatch(m); G.m = null; G.ci++; tick(); checkAch();
  if (!G.pend) maybeEvent(m);
}
const why18 = m => m.why === 'นั่งสำรอง' || m.why === 'ไม่มีชื่อ';
function logM(m, note) { const e = m.e; G.log.unshift({ d: e.d, c: e.t, cn: compName(e), sg: stageName(e), op: e.t === 'T' ? m.opn : m.op, h: m.h, gf: m.gf, ga: m.ga, min: m.min, st: m.st, g: m.g, a: m.a, r: m.r, yc: m.yc, red: m.red, why: m.why, u: m.u21, note }); }
function koCup(m) {
  let w = m.gf > m.ga, n = '';
  if (m.gf === m.ga) { w = m.pk ? m.pk.w : roll(.5); n = w ? 'ชนะจุดโทษ' : 'แพ้จุดโทษ'; }
  if (!w) { G.cup.on = false; return (n ? n + ' ' : '') + 'ตกรอบ'; }
  if (m.e.s === 5) { G.cup.on = false; trophy(LG[myLg()].cup); return (n ? n + ' ' : '') + 'แชมป์!'; }
  G.cup.s++; return (n ? n + ' ' : '') + 'เข้ารอบ';
}
function koEu(m) {
  const E = G.eu, e = m.e;
  if (e.s === 'LP') {
    E.pts += m.gf > m.ga ? 3 : m.gf === m.ga ? 1 : 0;
    if (e.i === E.n - 1) { const p = E.pts / E.n; if (p >= 1.85) { E.po = false; return `จบรอบลีก ${E.pts} แต้ม เข้ารอบ 16 ทีมทันที`; } if (p >= 1.2) { E.po = true; return `จบรอบลีก ${E.pts} แต้ม ต้องเล่นเพลย์ออฟ`; } E.on = false; return `จบรอบลีก ${E.pts} แต้ม ตกรอบ`; }
    return `${E.pts} แต้ม`;
  }
  let w = m.gf > m.ga, n = '';
  if (e.l === 1) { E.agg = [m.gf, m.ga]; return ''; }
  if (e.l === 2) { const x = E.agg[0] + m.gf, y = E.agg[1] + m.ga; n = `รวม ${x}–${y} `; w = x > y; if (x === y) { w = m.pk ? m.pk.w : roll(.5); n += w ? 'ชนะจุดโทษ ' : 'แพ้จุดโทษ '; } }
  else if (m.gf === m.ga) { w = m.pk ? m.pk.w : roll(.5); n = w ? 'ชนะจุดโทษ ' : 'แพ้จุดโทษ '; }
  if (!w) { E.on = false; return n + (e.s === 'F' ? 'รองแชมป์' : 'ตกรอบ'); }
  if (e.s === 'F') { E.on = false; trophy(CONTN[E.c]); G.fm = cl(G.fm + 10, 0, 100); return n + 'แชมป์!'; }
  return n + 'เข้ารอบ';
}
function trophy(n, nat) { G.stro.push(n); G.tro.push({ y: G.y, n, c: nat ? null : G.club, nat: !!nat }); news(`แชมป์ ${n} กับ ${nat ? 'ทีมชาติ' + NAT[G.p.nat].n : CL[G.club].n}!`); G.mo = cl(G.mo + 12, 0, 100); up('fm', 4); G.fa = cl(G.fa + 6, 0, 100); }

// ---------- บาดเจ็บ ----------
const INJ = [
  { w: 60, wk: [1, 2], n: ['กล้ามเนื้อต้นขาตึง', 'ข้อเท้าฟกช้ำ', 'น่องตึง', 'เข่ากระแทก'] },
  { w: 27, wk: [3, 6], n: ['กล้ามเนื้อหลังต้นขาฉีก', 'ข้อเท้าพลิกเอ็นยืด', 'ขาหนีบอักเสบ', 'กระดูกซี่โครงร้าว'] },
  { w: 10, wk: [8, 16], n: ['กระดูกฝ่าเท้าร้าว', 'หมอนรองเข่าฉีก', 'ไหล่หลุด'] },
  { w: 3, wk: [26, 38], n: ['เอ็นไขว้หน้าขาด', 'เอ็นร้อยหวายฉีก'] }
];
function injRoll(m) {
  const p = .021 * G.prn * (1 + Math.max(0, 72 - G.ft) / 35) * (G.p.age > 30 ? 1.35 : 1) * (1 - G.staff.phy * .15) * (m.min / 90 + .15);
  if (!roll(p)) return;
  const k = INJ.indexOf(wpick(INJ, x => x.w)), t = INJ[k];
  hurtMe(pick(t.n), ri(t.wk[0], t.wk[1]), k);
  if (k >= 1) G.pend = { k: 'ev', id: k === 3 ? 'inj3' : k === 2 ? 'inj2' : 'inj1', x: { n: G.inj.n, w: G.inj.w } };
}
function hurtMe(n, w, k = 0) { G.inj = { n, w, k, until: absD(today()) + w * 7 }; G.injw += w; news(`บาดเจ็บ: ${n} พัก ${w} สัปดาห์`); if (k >= 2) G.prn = Math.min(2.2, G.prn + .12 * k); }
function injAdj(f, risk) { const o = G.inj.w; G.inj.w = Math.max(1, Math.round(o * f)); G.inj.until += (G.inj.w - o) * 7; G.injw += G.inj.w - o; G.prn = cl(G.prn + risk, .7, 2.3); }

// ---------- พัฒนาการ ----------
function addOvr(D, bias) { // กระจายค่าพลังให้ OVR เปลี่ยน D
  const w = POS[G.p.pos].w, f = w.map((x, i) => (D > 0 ? .35 + x * 2.2 : [1.9, .5, .25, .7, .5, 1.6][i]) * (bias && bias.includes(i) ? 2 : 1));
  const s = w.reduce((t, x, i) => t + x * f[i], 0); G.p.a = G.p.a.map((v, i) => cl(v + D * f[i] / s, 15, 99));
}
const FOC = {
  all: { n: 'ครบเครื่อง', d: 'พัฒนาทุกด้านสมดุล', i: null }, sho: { n: 'จบสกอร์', d: 'เน้นการยิง', i: [1] }, spd: { n: 'สปีด', d: 'เน้นความเร็วและการเลี้ยง', i: [0, 3] },
  pas: { n: 'สร้างเกม', d: 'เน้นจ่ายบอลและเลี้ยง', i: [2, 3] }, def: { n: 'เกมรับ', d: 'เน้นเกมรับและร่างกาย', i: [4, 5] }, rest: { n: 'ถนอมร่างกาย', d: 'พัฒนาช้าลง เสี่ยงเจ็บน้อยลง', i: null }
};
function grow(fr) {
  const p = G.p, o = ovr(), age = p.age - (isGK() ? 3 : 0), gap = p.pot - o;
  const up = lerp([[16, .17], [18, .21], [20, .24], [22, .23], [24, .19], [26, .13], [28, .07], [30, .02], [31, 0]], age);
  const dn = lerp([[30, 0], [31, .5], [32, 1], [33, 1.7], [34, 2.4], [36, 3.4], [39, 4.5]], age) * (1 - G.staff.fit * .12);
  let D = Math.max(0, gap) * up * (.4 + .8 * G.sh) * (p.trait === 'pro' ? 1.1 : 1) * (1 + G.staff.fit * .05) * (G.mo < 35 ? .7 : 1) * (G.foc === 'rest' ? .75 : 1) * (p.age <= 21 && G.club != null ? 1 + (ydr(G.club) - 3) * .045 : 1) * rnd(.6, 1.4) - dn * rnd(.6, 1.4);
  if (hurt() && G.inj.k >= 2) D = Math.min(D, 0) - .3;
  D *= fr; if (o + D > p.pot + 1.5 && D > 0) D = 0;
  if (D) addOvr(D, FOC[G.foc].i);
  G.peak = Math.max(G.peak, O());
}
function tick() { // ทุก 4 นัด
  G.evc++; if (G.evc % 4) return;
  grow(4 / Math.max(34, G.cal.length)); driftInt(); lifeTick();
}

// ---------- ความสนใจของสโมสร ----------
function need(id) { let h = id * 7919 + G.y * 104729 + G.p.pos.charCodeAt(0) * 131 + G.p.pos.length * 977; h = (h ^ (h >>> 7)) * 2654435761 >>> 0; return h % 101; }
const REGION = { THA: 'AFC', JPN: 'AFC', KSA: 'AFC' };
function evalClub(id) { // ประเมินว่าสโมสรนี้สนใจเราแค่ไหน พร้อมเหตุผล
  const k = lgOf(id), rs = [], o = ovr(), p = G.p, s = S(id); if (!k || id === G.club || RESERVE.includes(id)) return { sc: 0, rs, no: 1 };
  const L = LG[k], cur = G.club != null ? LG[myLg()] || { pr: 40, ct: '' } : { pr: 40, ct: '' };
  let no = 0;
  const fa = cl((form() - 6.8) * 2.4, -3, 3), ya = p.age <= 23 ? cl((p.pot - o) * .3 * (24 - p.age) / 6, 0, 5) : 0;
  const gap = o + fa + ya - s;
  const sk = gap < -7 ? 0 : gap < -3 ? 10 + (gap + 7) * 8 : gap < 0 ? 42 + (gap + 3) * 12 : gap < 4 ? 78 + gap * 5 : gap < 8 ? 98 - (gap - 4) * 11 : Math.max(0, 40 - (gap - 8) * 6);
  let sc = sk;
  if (gap >= 6) rs.push([0, 'ฝีมือ', `คุณเก่งเกินระดับทีมนี้แล้ว เขาคิดว่าดึงไม่ไหว`]);
  else if (gap >= -1) rs.push([1, 'ฝีมือ', `ระดับ ${O()} พอดีกับทีมที่พลังเฉลี่ย ${Math.round(s)}${ya > 2 ? ' บวกแววพัฒนาต่อ' : ''}`]);
  else if (gap >= -3.5) rs.push([2, 'ฝีมือ', `ยังห่างตัวจริงราว ${Math.max(1, Math.ceil(-gap))} แต้ม มองเป็นตัวสำรองหรือปั้นต่อ`]);
  else rs.push([0, 'ฝีมือ', `ทีมนี้ต้องการระดับราว ${Math.round(s)} คุณยังขาดอีกประมาณ ${Math.ceil(-gap)} แต้ม`]);
  const ap = G.ss.ap + (G.hist.length && G.ci < 12 ? G.hist[0].ap : 0), av = G.ss.rn >= 4 ? seasonAvg() : G.hist.length ? G.hist[0].avg : 0;
  if (ap < 6) { sc -= 12; rs.push([0, 'ผลงาน', 'ลงสนามน้อยเกินไป แมวมองยังไม่มีข้อมูล']); }
  else { sc += cl((av - 6.85) * 24, -20, 16); rs.push([av >= 7.05 ? 1 : av >= 6.75 ? 2 : 0, 'ผลงาน', `เรตติ้งเฉลี่ย ${av.toFixed(2)} จาก ${ap} นัด`]); }
  const n = need(id); sc += (n - 50) * .3; rs.push([n >= 60 ? 1 : n >= 35 ? 2 : 0, 'ตำแหน่ง', n >= 60 ? `ฤดูกาลนี้กำลังหา${POS[p.pos].n}จริงจัง` : n >= 35 ? `มี${POS[p.pos].n}พอใช้ แต่เปิดรับตัวเลือก` : `${POS[p.pos].n}ในทีมล้นอยู่แล้ว`]);
  const df = L.pr - cur.pr; if (df > 15) { const x = Math.max(0, (df - 15) * .5 - G.fm * .22 - G.caps.ap * .3); sc -= x; rs.push([x > 8 ? 0 : 2, 'เวที', x > 8 ? `เล่นอยู่ในลีกที่แมวมองของเขาไม่ค่อยให้น้ำหนัก` : `ชื่อเสียงและทีมชาติช่วยให้เขามองข้ามระดับลีกได้`]); }
  const v = value(), b = budget(id), last = G.con.end - G.y <= 1;
  if (v > b && !last) { no = 1; rs.push([0, 'งบ', `ค่าตัว ${eur(v)} เกินงบต่อดีลราว ${eur(b)}`]); } else rs.push([1, 'งบ', last ? 'สัญญาใกล้หมด ค่าตัวถูกลง' : `ค่าตัว ${eur(v)} จ่ายไหว`]);
  const ag = p.age - (isGK() ? 3 : 0);
  if ((k === 'KSA' || k === 'MLS') && ag >= 29 && G.fm > 45) { sc += 14; rs.push([1, 'อายุ', 'ลีกนี้ชอบดาวดังวัยเก๋า']); }
  else if (ag > 29) { const x = (ag - 29) * (s >= 78 ? 9 : 5); sc -= x; rs.push([0, 'อายุ', `${p.age} ปี เขาอยากลงทุนกับคนที่อายุน้อยกว่า`]); }
  else if (ag <= 22) rs.push([1, 'อายุ', `${p.age} ปี ยังมีมูลค่าขายต่อ`]);
  if (G.injw > 14) { sc -= 9; rs.push([0, 'ร่างกาย', `เจ็บรวม ${G.injw} สัปดาห์ในฤดูกาลนี้ ฝ่ายแพทย์ลังเล`]); }
  if (G.reds >= 2) { sc -= 6; rs.push([0, 'วินัย', `ใบแดง ${G.reds} ใบ ทำให้โค้ชคิดหนัก`]); }
  if (isRival(id, G.club)) { sc -= 8; rs.push([2, 'คู่อริ', 'เป็นคู่ปรับของต้นสังกัด ดีลนี้ร้อนแน่']); }
  if (absD(today()) - G.join < 200 && G.trans.length > 1) sc -= 28;
  if (ag < 27 && (k === 'KSA' || k === 'MLS')) sc -= 14;
  if (cur.pr - L.pr > 24 && ag < 30 && homeLg() !== k) { sc -= 30; rs.push([0, 'ระดับลีก', 'เขาคิดว่าคุณคงไม่ยอมลดระดับลงมาตอนนี้']); }
  if (id === BASQUE && p.nat !== 'ESP') { no = 1; rs.push([0, 'นโยบายสโมสร', 'ใช้เฉพาะนักเตะที่เกิดหรือโตมาในแคว้นบาสก์']); }
  if (p.age < 18 && L.ct !== cur.ct && !minorOk(p.nat, k)) { no = 1; rs.push([0, 'กฎฟีฟ่า', 'อายุต่ำกว่า 18 ยังย้ายข้ามประเทศไม่ได้']); }
  else if (L.ct === 'อังกฤษ' && !NAT[p.nat].uk) { const ok = (G.caps.ap >= 8 && o >= 70) || o >= 77 || (cur.pr >= 74 && o >= 71) || cur.ct === 'อังกฤษ'; if (!ok) no = 1; rs.push([ok ? 1 : 0, 'ใบอนุญาตทำงาน', ok ? 'ผ่านเกณฑ์แต้มของอังกฤษ' : 'ยังไม่ผ่านเกณฑ์ ต้องติดทีมชาติ 8 นัด หรือเล่นลีกที่แข็งกว่านี้']); }
  sc += G.staff.agt * 3;
  if (sc > 72) sc = 72 + (sc - 72) * .45;
  return { sc: cl(no ? Math.min(sc, 28) : sc, 0, 100), rs, no, gap };
}
function driftInt() {
  for (const k in G.L) for (const id of G.L[k]) {
    const q = Math.abs(ovr() - S(id)); if (q > 13 && !G.int[id]) continue;
    const { sc } = evalClub(id), c = G.int[id] || 0, n = c + (sc - c) * .3;
    if (c < 60 && n >= 60 && R() < .5) news(`แมวมอง ${CL[id].n} เดินทางมาดูฟอร์มคุณ`);
    if (n > 18) G.int[id] = +n.toFixed(1); else delete G.int[id];
  }
}
const intList = (n = 12) => Object.entries(G.int).map(([i, v]) => [+i, v]).filter(([i]) => i !== G.club && lgOf(i)).sort((a, b) => b[1] - a[1]).slice(0, n);
const intLv = v => v >= 72 ? 'พร้อมยื่นข้อเสนอ' : v >= 58 ? 'ติดตามใกล้ชิด' : v >= 42 ? 'ส่งแมวมอง' : 'มีชื่อในลิสต์';
function contact(id) { // ให้เอเยนต์ติดต่อ
  G.contacted[id] = 1; const e = evalClub(id);
  if (e.no) return { ok: 0, t: `${CL[id].n} ตอบกลับว่าดีลนี้เป็นไปไม่ได้ตอนนี้ ดูช่องสีแดงในรายการด้านบน` };
  if (e.sc >= 48 && roll(.45 + G.staff.agt * .15 + (e.sc - 50) / 100)) { G.int[id] = cl((G.int[id] || e.sc) + 18, 0, 95); return { ok: 1, t: `${CL[id].n} รับสาย และบอกว่าจะตามดูอย่างจริงจัง` }; }
  return { ok: 0, t: e.sc >= 48 ? `${CL[id].n} ขอบคุณที่ติดต่อ แต่ยังไม่รีบตัดสินใจ` : `${CL[id].n} บอกตรง ๆ ว่าตอนนี้ยังไม่ใช่ ต้องยกระดับก่อน` };
}

// ---------- ตลาดซื้อขาย ----------
function openWindow(mid) {
  for (let i = 0; i < (mid ? 1 : 3); i++) driftInt();
  const exp = !mid && (G.con.end <= G.y || G.free), o = ovr(), of = [], v = value();
  const cand = intList(60).map(([i, x]) => ({ i, x, e: evalClub(i) })).filter(c => !c.e.no && c.x >= (mid ? 69 : exp ? 48 : 58)).map(c => ({ ...c, z: c.x + rnd(0, 14) + S(c.i) * .45 })).sort((a, b) => b.z - a.z);
  const mx = mid ? 2 : 4, n = Math.min(cand.length, mid ? (roll(.45) ? mx : 0) : ri(2, mx) + (G.staff.agt > 1 ? 1 : 0));
  for (const c of cand.slice(0, n)) of.push(mkOffer(c.i, exp));
  // ยืมตัว
  if (!exp && G.p.age <= 23 && role() === 0 && G.sh < .62) {
    const lim = G.p.age < 18 ? LG[myLg()].ct : null, cs = CL.filter(c => { const k = lgOf(c.id); return k && c.id !== G.club && !RESERVE.includes(c.id) && (!lim || LG[k].ct === lim) && (LG[k].cf === LG[myLg()].cf || homeLg() === k) && Math.abs(o - S(c.id) + 1) < 2.6 && S(c.id) < S(G.club) - 2 && !evalPermit(c.id); });
    const near = cs.filter(c => LG[lgOf(c.id)].ct === LG[myLg()].ct);
    shuffle(near).slice(0, 2).concat(shuffle(cs.filter(c => !near.includes(c))).slice(0, near.length ? 1 : 2)).forEach(c => of.push({ id: c.id, loan: true, wage: G.con.wage, role: role(c.id), ok: true }));
  }
  let own = null;
  if (!mid && !G.free && G.con.end - G.y <= 2) {
    const want = o >= S(G.club) - 5.5 || (G.p.age <= 20 && G.p.pot > S(G.club)) || G.tr > 70;
    if (want && (G.p.age < 35 || o >= S(G.club) - 2)) own = { id: G.club, own: true, wage: +Math.max(G.con.wage * 1.05, wageFor(G.club) * rnd(.9, 1.1)).toFixed(2), yrs: G.p.age >= 32 ? 1 : ri(2, 4), role: role(), ok: true };
  }
  if (exp && of.length + (own ? 1 : 0) < 2) { // ไม่มีใครยื่น: ทีมที่ระดับใกล้เคียงให้โอกาส
    const ct = G.club != null && lgOf(G.club) ? LG[myLg()].ct : LG[homeLg()].ct;
    CL.filter(c => { const k = lgOf(c.id); return k && c.id !== G.club && !RESERVE.includes(c.id) && !of.some(x => x.id === c.id) && (G.p.age >= 18 || LG[k].ct === ct) && !evalPermit(c.id); })
      .map(c => ({ c, z: Math.abs(o - 1 - S(c.id)) + (LG[lgOf(c.id)].ct === ct ? 0 : 1.5) + R() })).sort((a, b) => a.z - b.z).slice(0, 3).forEach(x => of.push(mkOffer(x.c.id, true)));
  }
  if (mid && !of.length) { news('ตลาดหน้าหนาวเงียบ ไม่มีข้อเสนอเข้ามา'); G.pend = null; return; }
  G.pend = { k: 'win', mid, exp, of, own, v };
  if (of.length) news(`${of.length} สโมสรยื่นข้อเสนอเข้ามา: ${of.map(x => CL[x.id].n).join(', ')}`);
}
const evalPermit = id => { const r = evalClub(id).rs.find(x => x[1] === 'ใบอนุญาตทำงาน'); return r && !r[0]; };
function mkOffer(id, exp) {
  const v = value(), last = G.con.end - G.y <= 1, fee = exp ? 0 : v * rnd(.92, 1.35), r = role(id);
  const w = Math.max(wageFor(id) * rnd(.9, 1.15), G.con.wage * rnd(.75, 1.05) * (LG[lgOf(id)].pr >= LG[myLg() || 'THA'].pr ? 1 : .8));
  const ok = exp || last || fee >= v * 1.18 || G.tr < 32 || ovr() < S(G.club) - 4 || roll(.22);
  return { id, fee: +fee.toFixed(2), wage: +w.toFixed(2), yrs: G.p.age >= 33 ? 1 : G.p.age >= 30 ? ri(1, 3) : ri(3, 5), role: r, ok, it: Math.round(G.int[id] || 45), rs: evalClub(id).rs.filter(x => x[0] === 1).slice(0, 3).map(x => x[2]) };
}
function negotiate(o) {
  o.neg = 1; const p = .42 + G.staff.agt * .12 + ((o.it || 60) - 60) / 120;
  if (roll(p)) { o.wage = +(o.wage * rnd(1.1, 1.28)).toFixed(2); o.msg = 'เขายอมเพิ่มค่าเหนื่อยให้'; }
  else if (!o.own && roll(.3)) { o.gone = 1; o.msg = 'เขาไม่พอใจและถอนข้อเสนอ'; } else o.msg = 'เขายืนยันตัวเลขเดิม';
}
function forceMove(o) {
  o.frc = 1; const p = .36 + G.staff.agt * .1 + (o.fee / G.pend.v - 1) * .8 + (G.con.end - G.y <= 2 ? .15 : 0);
  if (roll(p)) { o.ok = true; o.msg = 'ต้นสังกัดยอมเปิดทางให้ แต่แฟนบอลไม่พอใจ'; G.fa = cl(G.fa - 15, 0, 100); G.tr = cl(G.tr - 12, 0, 100); }
  else { o.msg = 'ต้นสังกัดไม่ปล่อย และโค้ชเสียความรู้สึก'; G.fa = cl(G.fa - 20, 0, 100); G.tr = cl(G.tr - 20, 0, 100); G.mo = cl(G.mo - 8, 0, 100); }
}
function stint() { // บันทึกช่วงเวลากับสโมสร
  const s = G.ss; return { y: G.y, age: G.p.age, c: G.club, lg: myLg(), loan: !!G.parent, ap: s.ap, g: s.g, a: s.a, cs: s.cs, yc: s.yc, rc: s.rc, avg: +seasonAvg().toFixed(2), ovr: O(), u: s.u };
}
function accept(o) {
  const mid = G.pend.mid, old = G.club, nm = CL[o.id].n;
  if (o.own) { G.con = { end: G.y + o.yrs, wage: o.wage }; G.tr = cl(G.tr + 6, 0, 100); G.fa = cl(G.fa + 8, 0, 100); G.free = false; news(`ต่อสัญญากับ ${nm} ถึงปี ${G.con.end}`); return afterWindow(mid); }
  if (mid && G.ss.ap + G.ss.u[0] > 0) G.hist.unshift({ ...stint(), mid: 1, pos: 0, tr: [...G.stro], aw: [] });
  if (o.loan) { G.parent = old; news(`ย้ายไป ${nm} แบบยืมตัว`); }
  else {
    G.con = { end: G.y + o.yrs + (mid ? 1 : 0), wage: o.wage }; G.free = false;
    news(`ย้ายไป ${nm} ${o.fee ? 'ค่าตัว ' + eur(o.fee) : 'แบบไม่มีค่าตัว'}`); G.money += o.wage * 8;
    const up = LG[lgOf(o.id)].pr / 100; G.fm = cl(G.fm + 4 * up + Math.min(8, o.fee / 12), 0, 100);
  }
  G.trans.push({ y: G.y, age: G.p.age, from: old, to: o.id, fee: o.loan ? 0 : o.fee, loan: o.loan, mid, free: !o.fee && !o.loan });
  const rv = !o.loan && isRival(o.id, old);
  if (mid) advance(today());
  G.club = o.id; G.tr = o.loan ? 58 : [42, 50, 58, 66][o.role]; G.fa = rv ? 25 : 38; G.mo = cl(G.mo + 8, 0, 100); G.rt = []; delete G.int[o.id]; G.join = absD(mid ? today() : 0);
  if (rv) news(`แฟน ${CL[old].n} เผาเสื้อประท้วง: "ย้ายไปอยู่กับคู่แค้น"`);
  if (mid) { G.ss = newSS(); G.stro = []; buildCal(true); G.cup = { on: false }; G.eu = null; G.tgt = target(); }
  G.adapt = !o.loan && lgOf(o.id) !== lgOf(old); lifeMove(old, o.id);
  checkAch(); afterWindow(mid);
}
function afterWindow(mid) { G.pend = mid ? null : { k: 'pre' }; }

// ---------- ทีมชาติ ----------
const natL = (f) => Object.keys(NAT).filter(k => k !== G.p.nat && f(NAT[k])).map(k => [NAT[k].n, NAT[k].s]);
function natOpp(cf) { const s = NAT[G.p.nat].s, L = natL(x => x.cf === (cf === 'OFC' ? 'AFC' : cf)), n = L.filter(x => Math.abs(x[1] - s) < 9); return pick(n.length > 2 ? n : [...L].sort((a, b) => Math.abs(a[1] - s) - Math.abs(b[1] - s)).slice(0, 5)); }
function natBreak(e) {
  const N = NAT[G.p.nat], P = POS[G.p.pos]; if (!G.caps.ap) { news(`ติดทีมชาติ${N.n}ชุดใหญ่ครั้งแรก!`); G.mo = cl(G.mo + 15, 0, 100); G.fm = cl(G.fm + 6, 0, 100); G.debut = { y: G.y, age: G.p.age }; }
  for (let i = 0; i < 2; i++) {
    const [on, os] = natOpp(N.cf), [l, m] = lams(N.s, os, true), gf = poi(l), ga = poi(m), min = roll(sig((ovr() - N.s + 2) * .5)) ? ri(60, 90) : ri(10, 35);
    let g = 0, a = 0; const pg = Math.min(.5, P.g * Math.exp((ovr() - N.s) * .04)) * min / 90, pa = Math.min(.4, P.as * Math.exp((ovr() - N.s) * .03)) * min / 90;
    for (let j = 0; j < gf; j++) { const x = R(); if (x < pg) g++; else if (x < pg + pa) a++; }
    G.caps.ap++; G.caps.g += g; G.caps.a += a; G.ss.n[0]++; G.ss.n[1] += g; up('fm', .2 + g * .3);
    G.log.unshift({ d: e.d + i * 4, c: 'N', cn: 'ทีมชาติ', sg: roll(.6) ? 'รอบคัดเลือก' : 'กระชับมิตร', op: on, h: roll(.5), gf, ga, min, st: min > 40, g, a, r: cl(+(6.4 + g + a * .5 + (gf > ga ? .3 : -.1) + nrm() * .4).toFixed(1), 4, 10) });
    G.ft = cl(G.ft - 4, 20, 100);
  }
}
function tourFor(Y) { // ทัวร์นาเมนต์ฤดูร้อนปี Y
  const N = NAT[G.p.nat], fl = ovr();
  if (Y % 4 === 2) { const p = N.cf === 'OFC' ? .8 : N.s >= 80 ? .97 : N.s >= 76 ? .85 : cl(.04 + (N.s - 67) * .07 + (fl - 67) * .012, .02, .75); if (roll(p)) return { n: 'ฟุตบอลโลก ' + Y, k: 'WC', rd: ['R32', 'R16', 'QF', 'SF', 'F'] }; news(`${N.n}ไม่ผ่านรอบคัดเลือกฟุตบอลโลก ${Y}`); }
  if (Y % 4 === 0 && N.cf === 'UEFA') return { n: 'ฟุตบอลยูโร ' + Y, k: 'EU', rd: ['R16', 'QF', 'SF', 'F'] };
  if (Y % 4 === 0 && N.cf === 'CMB') return { n: 'โคปา อเมริกา ' + Y, k: 'CA', rd: ['QF', 'SF', 'F'] };
  if ((Y === 2027 || Y % 4 === 0) && N.cf === 'CAF') return { n: 'แอฟริกา คัพ ออฟ เนชันส์ ' + Y, k: 'AN', rd: ['R16', 'QF', 'SF', 'F'] };
  if (Y % 2 === 1 && N.cf === 'CON') return { n: 'โกลด์ คัพ ' + Y, k: 'GC', rd: ['QF', 'SF', 'F'] };
  if (Y % 4 === 3 && N.cf === 'AFC') return { n: 'เอเชียน คัพ ' + Y, k: 'AC', rd: ['R16', 'QF', 'SF', 'F'] };
  if (Y % 2 === 0 && N.as) return { n: 'อาเซียน คัพ ' + Y, k: 'AS', rd: ['SF', 'F'] };
  return null;
}
const RDN = { R32: 'รอบ 32 ทีม', R16: 'รอบ 16 ทีม', QF: 'รอบ 8 ทีม', SF: 'รอบรองชนะเลิศ', F: 'รอบชิงชนะเลิศ' };
function tourPool(T) {
  if (T.k === 'AS') return natL(x => x.as);
  if (T.k === 'WC') return natL(x => x.s >= ({ UEFA: 77, CMB: 77, CAF: 75, AFC: 72, CON: 72, OFC: 60 })[x.cf]);
  const cf = NAT[G.p.nat].cf; return natL(x => x.cf === cf || (T.k === 'CA' && ['สหรัฐอเมริกา', 'เม็กซิโก', 'แคนาดา'].includes(x.n)));
}
function tourPlay() {
  const T = G.tour, N = NAT[G.p.nat], pool = tourPool(T).filter(x => !T.op.includes(x[0]));
  const ko = T.i >= 3, st = ko ? T.rd[T.i - 3] : 'กลุ่ม', w = ko ? .1 + (T.i - 3) * .05 : .02;
  const o = wpick(pool, x => Math.exp((x[1] - 78) * w)); T.op.push(o[0]);
  const min = roll(sig((ovr() - N.s + 2.5) * .55)) ? ri(65, 90) : roll(.7) ? ri(8, 35) : 0;
  const [l, m] = lams(N.s + (min > 45 ? (ovr() - N.s) * .13 : 0), o[1], true);
  const M = { e: { t: 'T', n: T.n, s: ko ? RDN[st] : `รอบแบ่งกลุ่ม นัดที่ ${T.i + 1}`, d: 300 + T.i * 5 }, opn: o[0], h: null, gf: poi(l), ga: poi(m), min, st: min > 40, why: 'นั่งสำรอง', xg: 0, xa: 0, xr: 0, so: o[1], ko, stg: st };
  G.m = M;
  if (min >= 20 && ko && roll(st === 'F' ? .85 : .4) && momentFor()) return;
  finish(M);
}
function tourAfter(m) {
  const T = G.tour; let note = '';
  if (m.min) { G.caps.ap++; G.caps.g += m.g; G.caps.a += m.a; G.ss.n[0]++; G.ss.n[1] += m.g; T.g += m.g; T.a += m.a; up('fm', (T.k === 'WC' ? 1.5 : T.k === 'AS' ? .3 : .9) * (1 + m.g)); if (m.red) G.reds++; }
  if (!m.ko) {
    T.pts += m.gf > m.ga ? 3 : m.gf === m.ga ? 1 : 0;
    if (T.i === 2) { if (T.pts >= 4 || (T.pts === 3 && roll(.6))) note = `${T.pts} แต้ม ผ่านเข้ารอบน็อกเอาต์`; else { note = `${T.pts} แต้ม ตกรอบแบ่งกลุ่ม`; T.end = 'ตกรอบแบ่งกลุ่ม'; } } else note = `${T.pts} แต้ม`;
  } else {
    let w = m.gf > m.ga; if (m.gf === m.ga) { w = m.pk ? m.pk.w : roll(.5); note = w ? 'ชนะจุดโทษ ' : 'แพ้จุดโทษ '; }
    if (!w) { T.end = m.stg === 'F' ? 'รองแชมป์' : 'ตกรอบ ' + RDN[m.stg]; note += T.end; } else if (m.stg === 'F') { T.end = 'แชมป์'; trophy(T.n, true); note += 'แชมป์!'; if (T.k === 'WC') G.fm = 100; } else note += 'เข้ารอบ';
  }
  T.log.push({ op: m.opn, sg: m.e.s, gf: m.gf, ga: m.ga, min: m.min, g: m.g, a: m.a, r: m.r, note });
  T.i++; G.m = null; G.pend = { k: 'tour' };
  if (T.end) { news(`${T.n}: ${NAT[G.p.nat].n} ${T.end} (คุณยิง ${T.g} แอสซิสต์ ${T.a})`); G.tours = G.tours || []; G.tours.push({ n: T.n, e: T.end, g: T.g, a: T.a }); }
}

// ---------- จบฤดูกาล ----------
function contWin() {
  const cw = {}; for (const c in G.cont) { cw[c] = G.stro.includes(CONTN[c]) ? G.club : wpick([...G.cont[c], ...GUEST[CONTG[c]]].filter(i => i !== G.club), i => Math.exp((S(i) - 80) * .32)); } return cw;
}
function worldRoll(cw, L) { // โลกฟุตบอลหมุนไปหนึ่งปี: เลื่อนชั้น ตกชั้น โควตาทวีป และพลังทีม
  // เลื่อน-ตกชั้น
  const mv = { up: [], dn: [] }; let rel = false;
  const T0 = {}; for (const x in G.L) T0[x] = table(x);
  // โควตาถ้วยทวีปฤดูกาลหน้า
  const C = { UCL: [], UEL: [], UECL: [], ACLE: [], ACL2: [], CCC: [] };
  for (const x in G.L) { const q = LG[x], tb = T0[x]; const nm = q.cf === 'UEFA' ? ['UCL', 'UEL', 'UECL'] : q.cf === 'AFC' ? ['ACLE', 'ACL2'] : ['CCC']; let i = 0; nm.forEach((c, j) => { for (let z = 0; z < q.sl[j]; z++) C[c].push(tb[i++]); }); }
  if (cw.UEL != null && lgOf(cw.UEL) && !C.UCL.includes(cw.UEL)) { C.UEL = C.UEL.filter(i => i !== cw.UEL); C.UECL = C.UECL.filter(i => i !== cw.UEL); C.UCL.push(cw.UEL); }
  if (G.stro.includes(L.cup) && !Object.values(C).some(a => a.includes(G.club)) && L.cf !== 'CON') C[L.cf === 'UEFA' ? 'UEL' : 'ACL2'].push(G.club);
  for (const x of ['ENG', 'ESP', 'GER', 'ITA', 'FRA']) {
    const lo = LG[x].low, n = LG[x].rel, d = T0[x].slice(-n), u = T0[lo].filter(i => !RESERVE.includes(i)).slice(0, n);
    G.L[x] = G.L[x].filter(i => !d.includes(i)).concat(u); G.L[lo] = G.L[lo].filter(i => !u.includes(i)).concat(d);
    d.forEach(i => { G.S[i] -= 1; }); u.forEach(i => { G.S[i] += 1.4; }); mv.up.push(...u); mv.dn.push(...d);
    const dd = T0[lo].filter(i => !u.includes(i)).slice(-2); swapPool(lo, dd);
  }
  for (const x of ['POR', 'NED', 'THA', 'JPN', 'KSA']) swapPool(x, T0[x].slice(-LG[x].rel), mv);
  function swapPool(x, d, m) { const P = G.P[x], u = []; for (let i = 0; i < d.length; i++) { const z = wpick(P.filter(q => !u.includes(q)), q => Math.exp((S(q) - 66) * .3)); u.push(z); } G.L[x] = G.L[x].filter(i => !d.includes(i)).concat(u); G.P[x] = P.filter(i => !u.includes(i)).concat(d); if (m) { m.up.push(...u); m.dn.push(...d); } }
  if (mv.dn.includes(G.club)) rel = true;
  // พลังทีมเปลี่ยนตามเวลา
  CL.forEach(c => { G.S[c.id] = cl(G.S[c.id] + (c.s - G.S[c.id]) * .16 + nrm() * 1.05, 54, 91); });
  G.cont = C; G.prev = T0;
  return { mv, rel, C };
}
function endSeason() {
  G.ci = G.cal.length; advance(999, true);
  const k = myLg(), t = table(k), pos = t.indexOf(G.club) + 1, s = G.ss, av = seasonAvg(), L = LG[k], aw = [];
  const champs = {}; for (const x in G.L) champs[x] = table(x)[0];
  if (pos === 1) trophy('แชมป์' + L.n);
  // แชมป์ถ้วยทวีป
  const cw = contWin();
  // รางวัล
  if (s.L[0] >= 20) {
    const top = Math.round(L.top + nrm() * 3); if (isAtt() && s.L[1] >= top) aw.push(`ดาวซัลโว${L.n} (${s.L[1]} ประตู)`);
    const dq = isDef() ? .2 : 0;
    if (av >= 7.35 - dq && pos <= 8) aw.push(`ทีมยอดเยี่ยมแห่งปี ${L.n}`);
    if (av >= 7.55 - dq && pos <= 6 && roll(.35 + (av + dq - 7.5) * 2)) aw.push(`นักเตะยอดเยี่ยมแห่งปี ${L.n}`);
    if (G.p.age <= 21 && av >= 7.1 - dq && roll(.5 + (av + dq - 7.1) * 2)) aw.push(`ดาวรุ่งยอดเยี่ยม ${L.n}`);
    if (isGK() && s.cs >= roundsN(k) * .42) aw.push(`ถุงมือทองคำ ${L.n}`);
  }
  let bd = 0; if (LG[k].pr >= 74 && s.ap >= 25) {
    const z = (av - 7.1) * 38 + (s.g + s.a * .6) * (isAtt() ? .55 : .9) + (ovr() - 84) * 3 + G.stro.length * 6 + (G.stro.includes(CONTN.UCL) ? 14 : 0) + (LG[k].pr - 90) * .5 + (isDef() ? 6 : 0);
    if (z > 12) { bd = Math.max(1, Math.round(lerp([[12, 30], [25, 18], [38, 8], [50, 3], [58, 1]], z + rnd(-3, 3)))); if (bd === 1) { aw.push('บัลลงดอร์'); G.fm = 100; } }
  }
  aw.forEach(x => G.aw.push({ y: G.y, n: x })); if (aw.length) up('fm', aw.length * 4);
  // เป้าหมายโค้ช
  const hit = tgtNow(G.tgt) >= G.tgt.n; G.tr = cl(G.tr + (hit ? 9 : -7), 0, 100); if (hit) G.money += G.con.wage * 5;
  const { mv, rel, C } = worldRoll(cw, L);
  const h = { ...stint(), pos, tr: [...G.stro], aw, bd, n: [...s.n], eu: s.E[0] || undefined }; checkAch(); h.lg = k; G.hist.unshift(h);
  if (av >= 7.25 && s.ap >= 22 && G.p.age <= 25) G.p.pot = Math.min(96, G.p.pot + rnd(0, 1.2)); if (s.ap < 8 && G.p.age >= 19 && G.p.age <= 25) G.p.pot -= .7;
  news(`จบฤดูกาล ${sy(G.y)}: ${CL[G.club].n} อันดับ ${pos} ใน${L.n}`);
  G.pend = { k: 'end', h, champs, cw, hit, tgt: { ...G.tgt }, tv: tgtNow(G.tgt), rel, bd, up: mv.up.includes(G.club), qual: Object.keys(C).find(c => C[c].includes(G.club)) || null };
}
function afterEnd() {
  G.rel = G.pend.rel;
  const T = tourFor(G.y + 1);
  if (T && ovr() >= NAT[G.p.nat].s - 5 - (G.p.age <= 21 ? 1 : 0) && !hurt()) { G.tour = { ...T, i: 0, pts: 0, op: [], log: [], g: 0, a: 0 }; news(`ติดทีมชาติ${NAT[G.p.nat].n}ลุย ${T.n}`); G.pend = { k: 'tour' }; }
  else summer();
}
function summer() {
  G.tour = null; G.y++; G.p.age++; G.cal = []; G.ci = 0; G.mo = cl(G.mo + (65 - G.mo) * .3, 10, 100); G.ft = 100;
  if (G.inj) { if (G.inj.until <= absD(0)) { if (G.inj.w >= 8) G.back = 1; if (G.inj.w >= 16) G.bigback++; G.inj = null; } }
  if (G.parent) { news(`หมดสัญญายืมตัว กลับ ${CL[G.parent].n}`); G.club = G.parent; G.parent = null; G.tr = 50; }
  G.ss = newSS(); G.free = !lgOf(G.club) || (G.rel && G.con.end - G.y > 0 && ovr() > S(G.club) + 4);
  if (G.free && !lgOf(G.club)) { G.gone = G.club; }
  lifeYear();
  if (G.last) return retire(false);
  if (canRetire() && (G.p.age >= 41 || ovr() < 52)) return retire(true);
  openWindow(false);
}
function totals() {
  const t = { ap: 0, g: 0, a: 0, cs: 0, yc: 0, rc: 0 }; G.hist.forEach(h => { for (const k in t) t[k] += h[k] || 0; });
  if (G.pend?.k !== 'end' && G.pend?.k !== 'tour' && !['ret', 'bye', 'mg'].includes(G.pend?.k)) for (const k in t) t[k] += G.ss[k] || 0; return t;
}
// ---------- ทีมงานส่วนตัวและทรัพย์สิน ----------
const STAFF = {
  fit: { n: 'เทรนเนอร์ส่วนตัว', d: 'พัฒนาไวขึ้น เหนื่อยน้อยลง และเสื่อมช้าลงตอนอายุมาก', c: [15, 90, 350], mx: 3 },
  phy: { n: 'นักกายภาพ', d: 'ลดโอกาสบาดเจ็บ', c: [12, 70, 280], mx: 3 },
  psy: { n: 'นักจิตวิทยากีฬา', d: 'นิ่งขึ้นในจังหวะสำคัญ ขวัญกำลังใจฟื้นไว', c: [20], mx: 1 },
  agt: { n: 'เอเยนต์', d: 'ต่อรองเก่ง ดึงดูดสโมสร เพิ่มโอกาสย้ายทีม', c: [10, 80, 500], mx: 3 }
};
const staffCost = () => Object.keys(STAFF).reduce((s, k) => s + (G.staff[k] ? STAFF[k].c[G.staff[k] - 1] : 0), 0); // พันยูโรต่อปี
const SHOP = [
  { id: 'boot', n: 'สตั๊ดสั่งทำพิเศษ', c: 5, d: 'ขวัญกำลังใจ +6', f: () => eff({ mo: 6 }) },
  { id: 'mom', n: 'บ้านให้พ่อแม่', c: 180, d: 'ขวัญกำลังใจ +20', f: () => eff({ mo: 20, fa: 3 }) },
  { id: 'car', n: 'ซูเปอร์คาร์', c: 260, d: 'ชื่อเสียง +4 แต่โค้ชมองแรง', f: () => eff({ mo: 8, fm: 4, tr: -4 }) },
  { id: 'gym', n: 'ยิมและห้องฟื้นฟูที่บ้าน', c: 400, d: 'ความเสี่ยงเจ็บลดถาวร', f: () => { G.prn = Math.max(.6, G.prn - .2); return eff({ mo: 4 }); } },
  { id: 'aca', n: 'สนามบอลให้เด็กบ้านเกิด', c: 900, d: 'แฟนบอล +15 ชื่อเสียง +5', f: () => eff({ mo: 10, fa: 15, fm: 5 }) },
  { id: 'vil', n: 'วิลล่าริมทะเล', c: 3500, d: 'ขวัญกำลังใจ +15', f: () => eff({ mo: 15 }) },
  { id: 'clb', n: 'หุ้นสโมสรบ้านเกิด', c: 15000, d: 'ชื่อเสียง +10 เตรียมชีวิตหลังแขวนสตั๊ด', f: () => eff({ mo: 12, fm: 10, fa: 10 }) }
];
const EFN = { mo: 'ขวัญกำลังใจ', tr: 'ความไว้ใจโค้ช', fa: 'แฟนบอล', fm: 'ชื่อเสียง', ft: 'ความฟิต' };
function eff(r) { // ใช้ผลกระทบ คืนข้อความย่อย
  const c = [];
  for (const k in EFN) if (r[k]) { G[k] = cl(G[k] + r[k], k === 'ft' ? 20 : 0, 100); c.push([r[k] > 0, `${EFN[k]} ${r[k] > 0 ? '+' : ''}${r[k]}`]); }
  if (r.mn) { const x = r.mn; G.money = Math.max(0, G.money + x); c.push([x > 0, `เงิน ${x > 0 ? '+' : '−'}${eurk(Math.abs(x))}`]); }
  if (r.at) { const [i, d] = r.at; G.p.a[i] = cl(G.p.a[i] + d, 15, 99); c.push([d > 0, `${(isGK() ? ATG : AT)[i]} ${d > 0 ? '+' : ''}${d}`]); }
  if (r.po) G.p.pot = cl(G.p.pot + r.po, 60, 96);
  if (r.pr) { G.prn = cl(G.prn + r.pr, .6, 2.4); c.push([r.pr < 0, r.pr < 0 ? 'เสี่ยงเจ็บน้อยลง' : 'เสี่ยงเจ็บมากขึ้น']); }
  if (r.ban) { G.ban += r.ban; c.push([false, `แบน ${r.ban} นัด`]); }
  if (r.inj) { hurtMe(r.inj[0], r.inj[1], r.inj[2] || 0); c.push([false, `พัก ${r.inj[1]} สัปดาห์`]); }
  if (r.wg) { G.con.wage = +(G.con.wage * r.wg).toFixed(2); c.push([true, `ค่าเหนื่อย +${Math.round((r.wg - 1) * 100)}%`]); }
  if (r.cs) { G.S[G.club] = cl(G.S[G.club] + r.cs, 54, 91); c.push([r.cs > 0, r.cs > 0 ? 'ทีมแข็งแกร่งขึ้น' : 'ทีมอ่อนลง']); }
  if (r.it) { intList(8).forEach(([i, v]) => G.int[i] = Math.min(92, v + r.it)); c.push([true, 'สโมสรอื่นสนใจมากขึ้น']); }
  if (r.lb) for (const [k, d] of r.lb) { const p = lfP(k); if (p) { p.b = cl(p.b + d, 0, 100); c.push([d > 0, `${p.n} ${d > 0 ? 'รักคุณมากขึ้น' : 'ห่างจากคุณ'}`]); } }
  if (r.fl) { G.lf.soc.f *= r.fl; c.push([r.fl > 1, `ผู้ติดตาม ${r.fl > 1 ? '+' : ''}${Math.round((r.fl - 1) * 100)}%`]); }
  if (r.sk) { const n = giveSkl(r.sk); if (n) c.push(n); }
  if (r.q) G.q.push({ id: r.q[0], at: G.evc + r.q[1], x: r.q[2] || null, c: G.club });
  return c;
}
const eur = m => m <= 0 ? 'ฟรี' : m >= 10 ? `€${Math.round(m)} ล้าน` : m >= 1 ? `€${m.toFixed(1)} ล้าน` : `€${Math.max(1, Math.round(m * 1000)).toLocaleString('en-US')},000`;
const eurk = k => k >= 1000 ? `€${(k / 1000).toFixed(k >= 10000 ? 0 : 1)} ล้าน` : k >= 1 ? `€${Math.round(k).toLocaleString('en-US')},000` : `€${Math.max(0, Math.round(k * 1000))}`;

// ---------- เหตุการณ์ ----------
function fire(E, m, x) { G.evgap = 0; G.sseen[E.id] = 1; G.seen[E.id] = G.y; G.pend = { k: 'ev', id: E.id, x: E.x ? E.x(E.sp ? x || {} : m) : x || null }; }
function maybeEvent(m) {
  G.evgap = (G.evgap || 0) + 1; if (hurt() && G.inj.k >= 2 && roll(.5)) return;
  // ตอนต่อของเรื่องยาวมาก่อน (เรื่องที่ผูกกับสโมสรจบลงถ้าย้ายทีม)
  G.q = G.q.filter(q => !(EVT.find(e => e.id === q.id)?.keep && q.c !== G.club));
  if (G.rv && !G.q.some(q => q.id.startsWith('rv'))) G.rv = null;
  const i = G.q.findIndex(q => q.at <= G.evc); if (i >= 0 && G.evgap >= 2) { const q = G.q.splice(i, 1)[0], E = EVT.find(e => e.id === q.id); if (E) return fire(E, m, q.x); }
  const c = EVT.filter(e => !e.sp && !G.sseen[e.id] && !(e.once && G.seen[e.id]) && !(G.seen[e.id] > 1000 && G.y - G.seen[e.id] <= (e.arc ? 4 : e.gap || 0)) && (!e.if || e.if(m)));
  const hot = c.filter(e => (e.w || 1) >= 7); // เหตุการณ์ที่เกิดจากสถานการณ์ตรงหน้า
  if (hot.length && G.evgap >= 2 && roll(.75)) return fire(wpick(hot, x => x.w), m);
  if (!c.length || G.evgap < 3 || !roll(.22 + G.evgap * .04)) return;
  fire(wpick(c, x => (x.w || 1) * (G.seen[x.id] >= G.y - 1 ? .3 : 1)), m);
}
const evT = (c, x) => typeof c.t === 'function' ? c.t(x || {}) : c.t;
function doEvent(i) {
  const E = EVT.find(e => e.id === G.pend.id), x = G.pend.x || {}, c = E.c[i], ct = evT(c, x), r = c.f(x), chips = eff(r);
  news(`${E.t}: ${ct}`); G.jr.unshift({ y: G.y, a: G.p.age, t: E.t, c: ct, x: r.x }); G.jrn++; if (G.jr.length > 60) G.jr.pop();
  G.pend = { k: 'evr', t: E.t, x: r.x, chips, bg: E.id, more: !!r.q }; checkAch();
}

// ---------- อคาเดมีและการทดสอบฝีเท้า ----------
const ydr = id => YD[id]?.r ?? (S(id) >= 82 ? 4 : S(id) >= 72 ? 3 : S(id) >= 61 ? 2 : 1);
const homeLg = () => NAT[G.p.nat].home || G.base || 'POR';
const EUL = ['สเปน', 'เยอรมนี', 'อิตาลี', 'ฝรั่งเศส', 'โปรตุเกส', 'เนเธอร์แลนด์'];
const minorOk = (nat, k) => { const h = NAT[nat].home; return (h && LG[h].ct === LG[k].ct) || (NAT[nat].eu && EUL.includes(LG[k].ct)); }; // เซ็นได้ก่อน 18
const startAge = (nat, id) => minorOk(nat, lgOf(id)) ? 17 : 18;
const acaBar = id => Math.round(lerp([[56, 34], [62, 42], [68, 50], [74, 58], [80, 66], [85, 73], [90, 79]], S(id)) + (ydr(id) - 3) * 1.2);
const barLv = b => b >= 76 ? ['โหดมาก', 0] : b >= 64 ? ['ยาก', 0] : b >= 50 ? ['ปานกลาง', 2] : ['ไม่ยาก', 1];
const acaNo = id => id === BASQUE && G.p.nat !== 'ESP' ? 'รับเฉพาะนักเตะสายบาสก์' : null;
const STN = { ST: ['sho', 'spr', 'dri'], W: ['spr', 'dri', 'sho'], AM: ['pas', 'dri', 'sho'], CM: ['pas', 'def', 'dri'], FB: ['spr', 'def', 'pas'], CB: ['def', 'spr', 'pas'], GK: ['sav', 'pas', 'spr'] };
const STA = { spr: 0, sho: 1, sav: 1, pas: 2, dri: 3, def: 4 };
function goTrial(id) { G.tl = { ...G.tl, id, st: [...STN[G.p.pos], 'mat'], i: 0, sc: [] }; G.pend = { k: 'trial' }; }
function autoScore(k) { const i = STA[k]; return Math.round(cl((i == null ? 58 : 56 + (G.p.a[i] - ovr() - TILT[G.p.pos][i]) * 1.5) + (G.p.pot - 80) * .7 + nrm() * 16, 8, 97)); } // ให้ตัวละครทดสอบเอง
function trialDone(sc) { const T = G.tl; T.sc.push(sc); T.i++; if (T.i >= T.st.length) report(); }
function report() {
  const T = G.tl, dr = avg(T.sc), tal = cl((G.p.pot - 70) / 25 * 100, 0, 100), tot = Math.round(dr * .78 + tal * .22), bar = acaBar(T.id), d = tot - bar; T.n[T.id] = (T.n[T.id] || 0) + 1;
  const tier = d >= 12 ? 2 : d >= 0 ? 1 : d >= -5 ? 0 : -1;
  let inv = []; if (tier < 1) { // แมวมองทีมอื่นที่มาดูในสนาม
    const ct = LG[lgOf(T.id)].ct, all = CL.filter(c => { const k = lgOf(c.id); return k && c.id !== T.id && !RESERVE.includes(c.id) && !acaNo(c.id) && acaBar(c.id) <= tot && (LG[k].ct === ct || homeLg() === k); }).sort((a, b) => S(b.id) - S(a.id)).slice(0, 9);
    inv = shuffle(all).slice(0, 3).map(c => c.id).sort((a, b) => S(b) - S(a));
  }
  G.pend = { k: 'rep', tot, bar, tal: Math.round(tal), dr: Math.round(dr), tier, inv };
}
function signAca(id, tier) { // ผลทดสอบกลายเป็นค่าพลังตั้งต้น
  const T = G.tl; T.st.forEach((k, i) => { const j = STA[k], x = (T.sc[i] - 55) / 14; if (j != null) G.p.a[j] = cl(G.p.a[j] + x, 15, 90); else { G.p.a[2] = cl(G.p.a[2] + x * .5, 15, 90); G.p.a[5] = cl(G.p.a[5] + x * .3, 15, 90); } });
  G.p.age = startAge(G.p.nat, id); if (G.p.age === 18) addOvr(1.2); G.peak = O(); chooseStart(id, tier);
}
