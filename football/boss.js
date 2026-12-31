// โหมดผู้จัดการทีม: เล่นต่อหลังแขวนสตั๊ด ใช้ลีก ถ้วย และปฏิทินชุดเดียวกับตอนเป็นนักเตะ
const MNG = { // ชื่อนักเตะสมมติแยกตามภูมิภาค [ชื่อ, นามสกุล]
  th: ['ศุภกร ธนวัฒน์ กิตติพงษ์ ณัฐดนัย ภานุเดช วรชิต อนุชา ปฏิพล รัฐภูมิ จักรพันธ์', 'ทองสุก แสนดี วงศ์คำ พลายงาม บุญเรือง ศรีจันทร์ แก้วใส นาคทอง สายลม ชัยมงคล อินทร์แปลง มีโชค'],
  en: ['Jack Callum Ryan Owen Tyler Harvey Lewis Dylan Connor Reece', 'Aldane Hartwell Pembrick Cowley Thornbury Ashdown Whitlock Barrowby Kellerby Marsden Holloway Sedgwick'],
  es: ['Diego Mateo Álvaro Hugo Iker Sergio Pablo Rubén Nico Gael', 'Sandoval Jorquera Quintal Villaseca Montero Barrientos Olmedo Escalona Carvajosa Peñalver Rebolledo Lucena'],
  pt: ['Rafa Bruno Thiago Caio João Vitor Davi Renan Luan Tiago', 'Morais Tavora Bastião Carvane Figueira Lourenço Vilaça Queirós Sardinha Barroso Pimentel Assunção'],
  de: ['Felix Jonas Nils Lukas Moritz Emil Leon Till Finn Hannes', 'Lindner Weissbach Ostermann Falkner Dorval Brenner Hagedorn Steiger Kaltenbach Vogler Reinfeld Amsel'],
  fr: ['Cédric Hugo Théo Yanis Enzo Mathis Bastien Loïc Adrien Noé', 'Delorme Rosati Marchetti Bellegarde Conti Fournel Vasseur Pellerin Moretti Garnier Bianchi Lacombe'],
  sl: ['Goran Pavel Zoran Tomas Viktor Milan Luka Marek Filip Ivo', 'Urbanek Petrakis Berisko Kobalt Markovac Novotny Zelenik Dragan Horvatin Kralik Stanic Jelavic'],
  af: ['Yaw Ibrahim Samir Moussa Kofi Amadou Emeka Issa Youssef Kwame', 'Okoro Diarra Mensah Traoré Eklund Boateng Sowah Camara Adeyemi Benali Konaté Ndiaye'],
  jp: ['Kenji Haruto Ren Sota Yuki Daichi Minjun Jiho Takumi Riku', 'Tanabe Shiranami Kurokawa Ishimori Nakahara Fujisawa Hanseong Baekho Morishita Okuda Hayama Segawa'] };
for (const k in MNG) MNG[k] = MNG[k].map(x => x.split(' '));
const MNL = { THA: 'th', ENG: 'en', ESP: 'es', POR: 'pt', BRA: 'pt', GER: 'de', FRA: 'fr', ITA: 'fr', JPN: 'jp', KOR: 'jp', USA: 'en' };
const mName = () => { const h = MNL[(myLg() || '').slice(0, 3)], ks = Object.keys(MNG).filter(k => k !== 'th'), used = new Set([...(G.mg?.sq || []), ...(G.mg?.mk || [])].map(p => p.n.split(' ').at(-1))); let n = ''; for (let i = 0; i < 12; i++) { const g = MNG[h && roll(.5) ? h : pick(ks)], l = pick(g[1]); n = pick(g[0]) + ' ' + l; if (!used.has(l)) break; } return n; };
const MPOS = { GK: 'ผู้รักษาประตู', DF: 'กองหลัง', MF: 'กองกลาง', FW: 'กองหน้า' }, FORM = { '4-3-3': [4, 3, 3], '4-4-2': [4, 4, 2], '3-5-2': [3, 5, 2], '5-3-2': [5, 3, 2], '4-5-1': [4, 5, 1] };
const MSTY = { att: { n: 'บุกแหลก', d: 'ยิงมากขึ้น แต่เสียมากขึ้น', l: 1.2, m: 1.17 }, bal: { n: 'สมดุล', d: 'ไม่เสี่ยง ไม่ทิ้งโอกาส', l: 1, m: 1 }, cnt: { n: 'รับแล้วสวน', d: 'เหมาะกับการเจอทีมที่เก่งกว่า', l: .92, m: .84 }, pos: { n: 'ครองบอล', d: 'ได้ผลเมื่อทีมเก่งกว่าคู่แข่งและเข้าใจแผนแล้ว', l: 1.06, m: .96 } };
const mprice = p => +(lerp([[50, .1], [56, .4], [62, 1.4], [66, 4], [70, 9], [75, 22], [80, 48], [85, 95], [90, 165]], p.r) * lerp([[17, 1.5], [22, 1.4], [26, 1.1], [29, .8], [32, .38], [35, .12]], p.a) * (1 + Math.max(0, p.po - p.r) * .04) * 1.2).toFixed(1);
const mlook = p => { const h = p.i * 2654435761 >>> 0, n = (k, m) => (h >>> k) % m; return { ...LK0, s: n(3, 8), h: n(7, 14), c: n(11, 4), b: p.a > 24 ? n(14, 5) : 0, f: n(17, 4), e: n(19, 4), br: n(21, 4), n: n(23, 3), m: n(25, 3) }; };
function mkMan(p, r, a, po) { return { i: ri(1000, 9999999), n: mName(), p, r: Math.round(cl(r, 40, 95)), a, po: Math.round(cl(po ?? r + (a < 23 ? rnd(2, 11) : a < 26 ? rnd(0, 4) : 0), r, 96)), h: ri(55, 78), g: 0, ap: 0 }; }
function mkSquad(s) { const o = []; if (G.mg) { G.mg.sq = o; G.mg.mk = []; } for (const [p, n] of [['GK', 2], ['DF', 7], ['MF', 7], ['FW', 5]]) for (let i = 0; i < n; i++) { const st = i < { GK: 1, DF: 4, MF: 4, FW: 3 }[p]; o.push(mkMan(p, s + (st ? rnd(-1.6, 2.6) : rnd(-7, -2)), st ? ri(21, 32) : pick([18, 19, 20, 22, 24, 27, 30]))); } return o; }
const mXI = () => { const f = [1, ...FORM[G.mg.fo]]; return ['GK', 'DF', 'MF', 'FW'].map((p, i) => G.mg.sq.filter(x => x.p === p && !x.out).sort((a, b) => b.r - a.r).slice(0, f[i])); };
function mPow() { const x = mXI(), f = [1, ...FORM[G.mg.fo]]; let s = 0; x.forEach((L, i) => { for (let j = 0; j < f[i]; j++) s += L[j]?.r ?? 48; }); return s / 11 + (G.mg.lk - 60) * .025 + (G.mg.fam - 50) * .012; }
const mSet = () => { G.S[G.club] = cl(mPow(), 45, 93); };
const mRep = () => { const L = legacy(); return cl(Math.round(16 + L.sc * .14 + G.fm * .12 + (G.p.trait === 'led' ? 7 : 0)), 12, 72); };
const repS = r => lerp([[0, 55], [20, 61], [40, 69], [60, 77], [80, 84], [100, 89]], r);
const mTR = f => { const t = G.tro, m = [G.mo, G.fm, G.fa]; G.tro = []; const r = f(), n = G.tro.map(x => ({ ...x, y: G.y, c: G.club })); G.tro = t; [G.mo, G.fm, G.fa] = m; n.forEach(x => { G.mg.tro.push(x); G.mg.cb = cl(G.mg.cb + 22, 0, 100); G.mg.rep = cl(G.mg.rep + 2.2, 0, 100); }); return r; }; // ถ้วยตอนคุมทีมแยกจากถ้วยตอนเป็นนักเตะ

function bossStart() { // จากหน้าสรุปอาชีพ
  const old = G.mg; G.ry ??= G.y; G.parent = null; G.m = null; G.last = 0; G.lf.day = 0;
  G.mg = old ? { ...old, on: 1, cl: null } : { on: 1, age: G.p.age, rep: mRep(), cb: 60, lk: 60, fam: 35, bud: 0, sq: [], fo: '4-3-3', st: 'bal', tro: [], hist: [], W: 0, D: 0, L: 0, seen: {}, gap: 0, cl: null };
  mJobs();
}
function mJobs() { // งานที่ยื่นเข้ามา ขึ้นกับชื่อเสียงในฐานะผู้จัดการทีม
  const M = G.mg, s = repS(M.rep), ex = [...new Set(G.trans.map(t => t.to))], ok = CL.filter(c => lgOf(c.id) && !RESERVE.includes(c.id) && c.id !== M.cl && c.id !== M.fired);
  const near = [...ok].map(c => ({ i: c.id, z: Math.abs(S(c.id) - s) + rnd(0, 3) })).sort((a, b) => a.z - b.z).slice(0, 3).map(x => x.i), home = ok.filter(c => ex.includes(c.id) && S(c.id) <= s + 7).sort((a, b) => S(b.id) - S(a.id))[0]?.id;
  G.pend = { k: 'mg', s: 'job', ch: [...new Set([home, ...near].filter(x => x != null))].slice(0, 4) };
}
const mExp = () => { const k = lgOf(G.club); return [...G.L[k]].sort((a, b) => S(b) - S(a)).indexOf(G.club) + 1; };
function bossTake(id) {
  const M = G.mg, ex = G.trans.some(t => t.to === id); G.club = id; G.parent = null; M.cl = id; M.cb = ex ? 68 : 58; M.lk = ex ? 68 : 58; M.fam = 35; M.sq = mkSquad(S(id)); M.bud = +Math.max(1, budget(id) * rnd(.6, 1)).toFixed(1); M.since = G.y; mSet();
  news(`${G.p.name} รับตำแหน่งผู้จัดการทีม ${CL[id].n}`); mPre();
}
function mPre() { const M = G.mg; M.ex = mExp(); M.yth = []; const n = G.bye?.nx === 'aca' ? 2 : 1; for (let i = 0; i < n; i++) { const y = mkMan(pick(['DF', 'MF', 'FW', 'GK', 'MF', 'FW']), S(G.club) - rnd(5, 12), ri(17, 18), S(G.club) + rnd(-3, 9)); M.sq.push(y); M.yth.push(y.i); } mMarket(); G.pend = { k: 'mg', s: 'pre' }; }
function mMarket() { // รายชื่อที่แมวมองส่งมา เน้นตำแหน่งที่อ่อนที่สุด และต้องมีคนที่งบพอซื้อ
  const M = G.mg, s = S(G.club), x = mXI(), weak = ['GK', 'DF', 'MF', 'FW'].map((p, i) => [p, avg(x[i].map(q => q.r)) || 40]).sort((a, b) => a[1] - b[1])[0][0], P = shuffle(['DF', 'MF', 'FW'].concat(weak === 'GK' ? ['MF', 'FW'] : [weak, 'GK'])); M.mk = [];
  const mk = (p, r, a, po) => { const q = mkMan(p, r, a, po); q.c = +(mprice(q) * rnd(.9, 1.35)).toFixed(1); return q; };
  M.mk.push(mk(weak, s + rnd(1.5, 5), ri(22, 31)));
  P.slice(0, 4).forEach((p, i) => { let q; for (let t = 0; t < 14; t++) { q = mk(p, s + rnd(-2, 4) - t * .35, i % 2 ? ri(28, 33) : ri(20, 30)); if (i === 3 || q.c <= M.bud * (i ? .55 : .9)) break; } M.mk.push(q); });
  M.mk.push(mk(pick(['MF', 'FW', 'DF']), s + rnd(-9, -4), ri(17, 19), s + rnd(2, 9))); M.mk.sort((a, b) => a.c - b.c);
}
function mBuy(i) { const M = G.mg, p = M.mk.find(x => x.i === i); if (!p || M.bud < p.c || M.sq.length >= 26) return 0; M.bud = +(M.bud - p.c).toFixed(1); M.mk = M.mk.filter(x => x !== p); const { c, ...q } = p; M.sq.push(q); M.fam = cl(M.fam - 3, 0, 100); mSet(); news(`${CL[G.club].n} คว้า ${p.n} ค่าตัว ${eur(c)}`); return 1; }
function mSell(i) { const M = G.mg, p = M.sq.find(x => x.i === i); if (!p || M.sq.length <= 16 || M.sq.filter(x => x.p === p.p).length <= { GK: 1, DF: 4, MF: 4, FW: 2 }[p.p]) return 0; const c = +(mprice(p) * rnd(.8, 1.05)).toFixed(1); M.bud = +(M.bud + c).toFixed(1); M.sq = M.sq.filter(x => x !== p); if (p.r >= S(G.club) + 1) M.lk = cl(M.lk - 5, 0, 100); mSet(); news(`${CL[G.club].n} ปล่อย ${p.n} รับ ${eur(c)}`); return c; }
const mOpen = () => ['pre', 'win'].includes(G.pend?.s);
function mSeason() { // เปิดฤดูกาล
  const M = G.mg; for (const k in G.L) { G.ord[k] = shuffle([...G.L[k]]); G.dn[k] = 0; G.T[k] = {}; G.L[k].forEach(i => G.T[k][i] = [0, 0, 0, 0, 0, 0]); }
  mSet(); M.ex = mExp(); G.log = []; G.stro = []; G.m = null; buildCal(false); G.cal = G.cal.filter(e => e.t !== 'N'); M.sq.forEach(p => { p.g = 0; p.ap = 0; p.out = 0; }); M.w = M.d = M.l = 0; M.gap = 0; M.ss = {}; M.fm5 = [];
  G.pend = null; news(`เปิดฤดูกาล ${sy(G.y)} ในฐานะผู้จัดการทีม ${CL[G.club].n}`);
}
function mStep() {
  if (G.pend) return; while (G.ci < G.cal.length && !active(G.cal[G.ci])) G.ci++;
  if (G.ci >= G.cal.length) return mEnd(); const e = G.cal[G.ci], M = G.mg; advance(e.d);
  if (e.t === 'W') { G.ci++; mMarket(); G.pend = { k: 'mg', s: 'win' }; return; }
  oppFor(e); mSet(); const T = MSTY[M.st], me = S(G.club), so = S(e.op), [lh, la] = e.h === false ? lams(so, me).reverse() : lams(me, so, e.h === null);
  let l = lh * T.l, m = la * T.m; if (M.st === 'cnt') { if (so > me + 1) { l *= 1.14; } else l *= .94; } if (M.st === 'pos') { const f = (M.fam - 50) / 100 + (me - so) * .02; l *= 1 + cl(f, -.18, .2); m *= 1 - cl(f, -.18, .16); }
  const k = myLg(), late = e.t === 'L' && e.r >= roundsN(k) - 6 && posOf(k, G.club) <= 3, big = late || isRival(G.club, e.op) || (e.t === 'C' && e.s >= 3) || (e.t === 'E' && e.s !== 'LP'), g = { e, op: e.op, h: e.h, gf: poi(l * .47), ga: poi(m * .47), l: l * .53, m: m * .53, so };
  G.m = g; if (big ? roll(.75) : roll(.13)) { G.pend = { k: 'mg', s: 'ht', big, sc: mScor(g.gf) }; return; } mSecond(g, 1, 1);
}
function mScor(n) { const x = mXI().flat(), o = []; for (let i = 0; i < n; i++) { const p = wpick(x, q => ({ GK: .004, DF: .28, MF: 1, FW: 2.6 })[q.p] * Math.exp((q.r - S(G.club)) * .09)); o.push(p.i); } return o; }
const MHT = { // คำสั่งช่วงพักครึ่ง
  att: { t: 'ดันสูงทั้งทีม', h: 'ยิงได้มากขึ้น เสี่ยงโดนสวน', f: () => [1.45, 1.4, 'คุณยกธงบุกตั้งแต่ก้าวออกจากอุโมงค์'] }, keep: { t: 'เล่นตามแผนเดิม', h: 'ไม่เสี่ยงอะไรเพิ่ม', f: () => [1, 1, 'ไม่มีใครตะโกน ทุกคนรู้หน้าที่'] }, def: { t: 'ถอยลงมาอุดช่อง', h: 'เสียยากขึ้น แต่แทบไม่ได้บุก', f: () => [.52, .5, 'สิบเอ็ดคนหลังเส้นครึ่งสนาม'] },
  sub: { t: 'ส่งตัวสำรองที่ฟอร์มดีลงไป', h: 'ขึ้นกับคุณภาพม้านั่ง', f: () => { const x = mXI().flat(), b = G.mg.sq.filter(p => !x.includes(p) && p.p !== 'GK').sort((a, b) => b.r - a.r)[0], q = b ? cl((b.r - S(G.club) + 5) * .035, -.1, .3) : -.1; if (b) b.h = cl(b.h + 5, 0, 100); return [1.12 + q, 1, b ? `${b.n} ลงมาเปลี่ยนจังหวะเกม` : 'ม้านั่งไม่มีใครเหลือให้ส่ง']; } },
  yell: { t: 'เปิดประตูแล้วตะคอก', h: 'ได้ผลถ้าห้องแต่งตัวยังเชื่อคุณ', f: () => { const ok = roll(.25 + G.mg.lk * .006); G.mg.lk = cl(G.mg.lk + (ok ? 2 : -6), 0, 100); return ok ? [1.4, .92, 'ไม่มีใครกล้าสบตา แล้วทุกคนก็วิ่งเหมือนชีวิตขึ้นอยู่กับมัน'] : [.86, 1.12, 'กัปตันมองหน้าคุณแล้วส่ายหัว']; } }
};
function mHalf(k) { const P = G.pend, m = G.m, [a, b, x] = MHT[k].f(); m.sc = P.sc; const g0 = [m.gf, m.ga]; G.pend = null; mSecond(m, a, b, { t: MHT[k].t, x, g0 }); }
function mSecond(m, a, b, ht) {
  const M = G.mg, e = m.e, g2 = poi(m.l * a), n0 = m.gf; m.gf += g2; m.ga += poi(m.m * b); const sc = (m.sc || mScor(n0)).concat(mScor(g2)), x = mXI().flat(); x.forEach(p => p.ap++); sc.forEach(i => { const p = M.sq.find(q => q.i === i); if (p) p.g++; });
  const w = m.gf > m.ga, d = m.gf === m.ga; let note = '';
  if (e.t === 'L') { const k = myLg(); m.h ? rec(k, G.club, m.op, m.gf, m.ga) : rec(k, m.op, G.club, m.ga, m.gf); simRound(k, e.r, G.club); G.dn[k] = e.r + 1; } else note = mTR(() => e.t === 'C' ? koCup(m) : koEu(m));
  w ? (M.w++, M.W++) : d ? (M.d++, M.D++) : (M.l++, M.L++); M.fm5.unshift(w ? 2 : d ? 1 : 0); M.fm5.length = Math.min(5, M.fm5.length);
  const xp = 3 * sig((S(G.club) - m.so) * .17 + (m.h === true ? .2 : m.h === false ? -.2 : 0) - .1), pt = w ? 3 : d ? 1 : 0; M.cb = cl(M.cb + (pt - xp) * 1.7 + (isRival(G.club, m.op) ? (w ? 3 : d ? 0 : -3) : 0), 0, 100); M.lk = cl(M.lk + (w ? 1.3 : d ? .1 : -1.4) + (58 - M.lk) * .012, 0, 100); M.fam = cl(M.fam + 1.7, 0, 100);
  M.sq.forEach(p => { if (p.out > 0) p.out--; p.h = cl(p.h + (x.includes(p) ? .7 : p.r >= S(G.club) - 1 ? -1.7 : -.2), 0, 100); }); if (roll(.09)) { const p = pick(x); p.out = ri(2, 11); news(`${p.n} บาดเจ็บ พักราว ${p.out} นัด`); }
  G.log.unshift({ d: e.d, c: e.t, cn: compName(e), sg: stageName(e), op: m.op, h: m.h, gf: m.gf, ga: m.ga, note, sc: [...new Set(sc)].map(i => { const p = M.sq.find(q => q.i === i), c = sc.filter(z => z === i).length; return p ? p.n.split(' ').at(-1) + (c > 1 ? ' ' + c : '') : ''; }).filter(Boolean) });
  G.m = null; G.ci++; if (ht) G.pend = { k: 'mg', s: 'ft', l: G.log[0], ...ht };
  if (M.cb <= 7 && M.w + M.d + M.l >= 8) { M.fired = G.club; M.rep = cl(M.rep - 7, 5, 100); M.nf = (M.nf || 0) + 1; mHist(0, 1); news(`${CL[G.club].n} ปลด ${G.p.name} พ้นตำแหน่ง`); G.pend = { k: 'mg', s: 'sack' }; return; }
  if (!G.pend) mEvent();
}
// ---------- เหตุการณ์ของผู้จัดการทีม ----------
const mBest = f => [...G.mg.sq].filter(f || (() => 1)).sort((a, b) => b.r - a.r)[0], mP = i => G.mg.sq.find(p => p.i === i) || { n: 'นักเตะ', h: 50, r: 60 };
function mEff(r) { const M = G.mg, c = []; for (const [k, n] of [['cb', 'บอร์ดเชื่อมั่น'], ['lk', 'ห้องแต่งตัว'], ['fam', 'ความเข้าใจแผน'], ['rep', 'ชื่อเสียงกุนซือ']]) if (r[k]) { M[k] = cl(M[k] + r[k], 0, 100); c.push([r[k] > 0, `${n} ${r[k] > 0 ? '+' : ''}${r[k]}`]); } if (r.bud) { M.bud = +Math.max(0, M.bud + r.bud).toFixed(1); c.push([r.bud > 0, `งบ ${r.bud > 0 ? '+' : '−'}${eur(Math.abs(r.bud))}`]); } if (r.p) { const [i, k, d] = r.p, p = mP(i); p[k] = Math.round(cl(p[k] + d, 0, 96)); if (k === 'r') p.po = Math.max(p.po, p.r); c.push([d > 0, `${p.n} ${k === 'r' ? 'ฝีมือ' : 'ความพอใจ'} ${d > 0 ? '+' : ''}${d}`]); } return c; }
const MEV = [
  { id: 'min', t: 'เคาะประตูห้องตอนเย็น', if: () => mBest(p => p.h < 40 && !p.out), x: () => ({ i: mBest(p => p.h < 40).i }), d: x => `${mP(x.i).n} มาขอเวลาห้านาที "ผมไม่ได้มาที่นี่เพื่อนั่งดู"`, c: [{ t: 'สัญญาว่าจะให้โอกาสนัดหน้า', h: 'เขาพอใจขึ้น คนอื่นจับตา', f: x => ({ p: [x.i, 'h', 28], lk: -2, x: 'เขายื่นมือมาจับ แรงกว่าปกติ' }) }, { t: '"พิสูจน์ในสนามซ้อมก่อน"', h: 'ห้องแต่งตัวเคารพ', f: x => ({ p: [x.i, 'h', -8], lk: 4, x: 'เช้าวันต่อมาเขามาถึงสนามเป็นคนแรก' }) }, { t: 'บอกว่าจะปล่อยตัวปลายฤดูกาล', h: 'ตรงไปตรงมา', f: x => ({ p: [x.i, 'h', 10], lk: 1, x: 'เขาพยักหน้า อย่างน้อยก็ได้รู้' }) }] },
  { id: 'yth', t: 'เด็กที่วิ่งไม่หยุด', if: () => G.mg.sq.some(p => p.a <= 20 && p.po >= p.r + 4), x: () => ({ i: [...G.mg.sq].filter(p => p.a <= 20 && p.po >= p.r + 4).sort((a, b) => b.po - a.po)[0].i }), d: x => `ทีมงานบอกว่า ${mP(x.i).n} วัย ${mP(x.i).a} ปี พร้อมแล้ว หรืออาจจะยัง`, c: [{ t: 'ดันขึ้นชุดใหญ่เลย', h: 'อาจโตเร็ว หรือเสียความมั่นใจ', f: x => roll(.65) ? { p: [x.i, 'r', 4], lk: 2, x: 'สิบห้านาทีแรกเขาแตะบอลพลาดทุกครั้ง หลังจากนั้นไม่พลาดอีกเลย' } : { p: [x.i, 'h', -14], x: 'เขาเก่ง แต่ยังตัวเล็กเกินไปสำหรับเกมแบบนี้' } }, { t: 'ให้ซ้อมกับชุดใหญ่ไปก่อน', h: 'โตช้าแต่ชัวร์', f: x => ({ p: [x.i, 'r', 2], x: 'เขาไปนั่งข้างกัปตันทุกมื้อเที่ยง' }) }] },
  { id: 'prs', t: 'คำถามที่ห้าในห้องแถลงข่าว', d: () => `นักข่าวถามว่า "ตอนเป็นนักเตะคุณเก่ง แต่คุณเป็นผู้จัดการทีมจริงหรือเปล่า"`, c: [{ t: '"ดูตารางคะแนนสิครับ"', h: 'ได้ผลถ้าผลงานดี', f: () => posOf(myLg(), G.club) <= G.mg.ex ? { rep: 2, cb: 4, x: 'ห้องเงียบ แล้วมีคนหัวเราะ คำถามที่หกไม่มีมา' } : { rep: -1, cb: -5, x: 'นักข่าวเปิดตารางคะแนนขึ้นมาอ่านออกเสียง' } }, { t: 'พูดถึงลูกทีมแทนตัวเอง', h: 'ห้องแต่งตัวชอบ', f: () => ({ lk: 5, x: 'ลูกทีมส่งต่อคลิปนั้นในกลุ่มแชต' }) }, { t: 'ลุกออกจากห้อง', h: 'ดุดัน เสี่ยง', f: () => ({ lk: 3, cb: -4, rep: 1, x: 'พาดหัวทุกสำนักเป็นรูปเก้าอี้ว่าง' }) }] },
  { id: 'brd', t: 'ประธานชวนกินข้าว', if: () => G.mg.cb < 42, d: () => 'ประธานหั่นสเต๊กช้า ๆ "ผมยังเชื่อในตัวคุณนะ" ซึ่งไม่เคยเป็นสัญญาณที่ดี', c: [{ t: 'ขอเวลาอีกห้านัด', h: 'บอร์ดให้โอกาส', f: () => ({ cb: 11, x: 'เขาจดตัวเลขห้าลงบนผ้าเช็ดปาก' }) }, { t: 'ขอเงินซื้อตัวเพิ่ม', h: 'ครึ่งต่อครึ่ง', f: () => roll(.5) ? { bud: Math.max(1, +(budget(G.club) * .35).toFixed(1)), cb: 2, x: 'เขาถอนหายใจ แล้วโทรหาฝ่ายการเงินตรงนั้น' } : { cb: -5, x: '"คุณใช้ที่มีให้ดีก่อนไหม"' } }, { t: 'เสนอว่าพร้อมลาออกถ้าไม่ดีขึ้น', h: 'เดิมพันด้วยตำแหน่ง', f: () => ({ cb: 6, lk: 6, x: 'ลูกทีมรู้เรื่องนี้ก่อนคุณกลับถึงบ้าน' }) }] },
  { id: 'clh', t: 'เสียงดังในสนามซ้อม', if: () => G.mg.lk < 62, x: () => { const x = shuffle([...G.mg.sq]).slice(0, 2); return { i: x[0].i, j: x[1].i }; }, d: x => `${mP(x.i).n} กับ ${mP(x.j).n} ผลักอกกันกลางสนามซ้อม ทุกคนหันมามองคุณ`, c: [{ t: 'ปรับเงินทั้งคู่', h: 'วินัยมาก่อน', f: () => ({ lk: -2, cb: 3, x: 'เงินค่าปรับกลายเป็นหมูกระทะทั้งทีมในเดือนถัดมา' }) }, { t: 'จับทั้งคู่อยู่ทีมเดียวกันตลอดสัปดาห์', h: 'อาจสมานได้', f: () => roll(.65) ? { lk: 9, x: 'วันศุกร์พวกเขาวิ่งมาแปะมือกันหลังยิงได้' } : { lk: -6, x: 'ทีมนั้นแพ้ทุกเกมซ้อม และไม่มีใครส่งบอลให้กัน' } }, { t: 'ปล่อยให้กัปตันจัดการ', h: 'เชื่อใจผู้นำ', f: () => ({ lk: 4, x: 'กัปตันปิดประตูห้องแต่งตัวอยู่ยี่สิบนาที ไม่มีใครเล่าว่าเกิดอะไรขึ้น' }) }] },
  { id: 'bid', t: 'โทรศัพท์จากทีมใหญ่', if: () => mBest(p => p.r >= S(G.club) + 2 && p.a <= 30), x: () => { const p = mBest(p => p.r >= S(G.club) + 2 && p.a <= 30); return { i: p.i, c: +(mprice(p) * rnd(1.3, 1.8)).toFixed(1) }; }, d: x => `มีทีมใหญ่ยื่น ${eur(x.c)} ขอซื้อ ${mP(x.i).n} ดาวเด่นของคุณ`, c: [{ t: 'ขาย แล้วเอาเงินมาสร้างทีม', h: 'ได้งบก้อนใหญ่ ทีมอ่อนลงทันที', f: x => { const n = mP(x.i).n; G.mg.sq = G.mg.sq.filter(p => p.i !== x.i); if (G.mg.sq.length < 16) G.mg.sq.push(mkMan('MF', S(G.club) - 6, 19)); return { bud: x.c, lk: -7, x: `${n} กอดทุกคนในห้องแต่งตัวก่อนขึ้นรถ` }; } }, { t: 'ไม่ขาย ไม่ว่าราคาเท่าไร', h: 'ลูกทีมเห็นความตั้งใจ', f: x => ({ lk: 5, cb: -3, p: [x.i, 'h', roll(.6) ? 8 : -20], x: 'คุณวางสายก่อนเขาพูดตัวเลขใหม่จบ' }) }] },
  { id: 'vid', t: 'คืนก่อนแข่ง', d: () => 'ทีมวิเคราะห์ส่งวิดีโอคู่แข่งมาสี่ชั่วโมง ลูกทีมมีสมาธิราวยี่สิบนาที', c: [{ t: 'ตัดเหลือสามคลิปที่สำคัญที่สุด', h: 'เข้าใจแผนมากขึ้น', f: () => ({ fam: 9, lk: 1, x: 'ทุกคนจำได้หมด เพราะมีให้จำแค่สามอย่าง' }) }, { t: 'เปิดให้ดูครบ', h: 'ละเอียด แต่ล้า', f: () => ({ fam: 13, lk: -5, x: 'กองหน้าหลับตั้งแต่ชั่วโมงแรก' }) }, { t: 'ยกเลิก พาไปเล่นโบว์ลิง', h: 'ผ่อนคลาย', f: () => ({ lk: 8, fam: -3, x: 'ผู้ช่วยของคุณแพ้ผู้รักษาประตูสำรอง' }) }] },
  { id: 'old', t: 'หน้าคุ้นในอัฒจันทร์', if: () => G.trans.some(t => t.to === G.club), d: () => 'แฟนบอลรุ่นที่เคยร้องเพลงให้คุณตอนเป็นนักเตะ ยังนั่งที่เดิม และพาลูกมาด้วย', c: [{ t: 'เดินไปนั่งดูซ้อมกับพวกเขา', h: 'ความเชื่อมั่นเพิ่ม', f: () => ({ cb: 7, x: 'เด็กคนหนึ่งถามว่าคุณเคยเตะบอลด้วยเหรอ' }) }, { t: 'ให้เด็ก ๆ นำทีมลงสนามนัดหน้า', h: 'บรรยากาศดี', f: () => ({ cb: 4, lk: 5, x: 'กองหลังตัวใหญ่ที่สุดจูงมือเด็กที่ตัวเล็กที่สุด' }) }] },
  { id: 'run', t: 'ห้านัดที่ไม่มีใครอยากพูดถึง', if: () => G.mg.fm5.length === 5 && !G.mg.fm5.includes(2), d: () => 'ห้านัดหลังไม่ชนะเลย ผู้ช่วยถามว่า "เราจะเปลี่ยนอะไรไหม"', c: [{ t: 'ยืนยันแผนเดิม', h: 'ความเข้าใจแผนเพิ่ม', f: () => ({ fam: 10, lk: roll(.5) ? 5 : -4, x: 'คุณลบกระดานแล้วเขียนสิ่งเดิมลงไปใหม่ ตัวใหญ่กว่าเดิม' }) }, { t: 'ซ้อมเบาหนึ่งสัปดาห์', h: 'ห้องแต่งตัวฟื้น', f: () => ({ lk: 10, cb: -3, x: 'เสียงหัวเราะกลับมาในสนามซ้อมเป็นครั้งแรกในรอบเดือน' }) }, { t: 'ประชุมใหญ่ พูดกันตรง ๆ', h: 'เสี่ยง แต่อาจเปลี่ยนฤดูกาล', f: () => roll(.55) ? { lk: 14, cb: 3, x: 'ประชุมกินเวลาสองชั่วโมง ทุกคนออกมาด้วยหน้าคนละแบบ' } : { lk: -9, x: 'สองคนเถียงกันเรื่องที่จอดรถ' } }] },
  { id: 'win', t: 'ไม่มีใครหยุดเราได้', if: () => G.mg.fm5.length === 5 && G.mg.fm5.every(x => x === 2), d: () => 'ชนะห้านัดรวด เมืองทั้งเมืองเริ่มพูดคำว่าแชมป์', c: [{ t: 'ให้หยุดสองวัน', h: 'ห้องแต่งตัวรักคุณ', f: () => ({ lk: 7, x: 'ไม่มีใครมาซ้อมสายในวันที่สาม' }) }, { t: 'ซ้อมหนักกว่าเดิม', h: 'ความเข้าใจแผน', f: () => ({ fam: 8, lk: -3, x: '"เรายังไม่ได้ชนะอะไรเลย" คุณเขียนไว้หน้าประตู' }) }, { t: 'พูดคำว่าแชมป์ออกไมค์', h: 'บอร์ดตื่นเต้น กดดันมากขึ้น', f: () => ({ cb: 8, rep: 2, lk: -2, x: 'พาดหัวเช้าวันถัดมามีแค่คำเดียว' }) }] },
  { id: 'rfm', t: 'ฝนตกหนักก่อนเกมเหย้า', d: () => 'คนดูแลสนามขอให้คุณตัดสินใจ จะรีดน้ำออกหมด หรือปล่อยให้ช้าหน่อย', c: [{ t: 'รีดให้แห้งที่สุด', h: 'เหมาะกับทีมที่เล่นตามแผน', f: () => ({ fam: 5, x: 'บอลวิ่งเร็วเหมือนฤดูร้อน' }) }, { t: 'ปล่อยให้หนืดไว้', h: 'ลูกทีมสนุก', f: () => ({ lk: 4, x: 'เสื้อขาวกลายเป็นน้ำตาล และทุกคนยิ้ม' }) }] },
  { id: 'cap', t: 'ใครควรใส่ปลอกแขน', x: () => { const x = [...G.mg.sq].sort((a, b) => b.r - a.r); return { i: x[0].i, j: [...x].sort((a, b) => b.a - a.a)[0].i }; }, d: x => `กัปตันคนเก่าขอวางมือ ตัวเลือกคือ ${mP(x.i).n} ที่เก่งที่สุด หรือ ${mP(x.j).n} ที่อยู่มานานที่สุด`, c: [{ t: 'ให้คนที่เก่งที่สุด', h: 'ดาวเด่นพอใจ', f: x => ({ p: [x.i, 'h', 20], lk: 1, x: 'เขาใส่ปลอกแขนซ้อมทั้งสัปดาห์' }) }, { t: 'ให้คนที่อยู่มานานที่สุด', h: 'ห้องแต่งตัวแน่นขึ้น', f: x => ({ p: [x.j, 'h', 15], lk: 7, x: 'เขาโทรหาแม่ก่อนโทรหาเอเยนต์' }) }, { t: 'ให้ลูกทีมโหวต', h: 'ประชาธิปไตย', f: () => ({ lk: 5, x: 'มีคนโหวตให้คนส่งน้ำสามเสียง' }) }] }
];
function mEvent() { const M = G.mg; if (++M.gap < 4 || !roll(.2 + M.gap * .05)) return; const L = MEV.filter(e => !M.ss[e.id] && (!e.if || e.if())); if (!L.length) return; const e = wpick(L, q => q.if ? 2.2 : (M.seen[q.id] >= G.y - 1 ? .4 : 1)); M.gap = 0; M.ss[e.id] = 1; M.seen[e.id] = G.y; G.pend = { k: 'mg', s: 'ev', id: e.id, x: e.x ? e.x() : {} }; }
function mEvDo(i) { const P = G.pend, E = MEV.find(e => e.id === P.id), r = E.c[i].f(P.x || {}), c = mEff(r); news(`${E.t}: ${E.c[i].t}`); mSet(); G.pend = { k: 'mg', s: 'evr', t: E.t, x: r.x, chips: c }; }

// ---------- จบฤดูกาล ----------
function mHist(pos, sk) { const M = G.mg; M.hist.unshift({ y: G.y, c: G.club, lg: myLg(), pos, tr: [...G.stro], w: M.w, d: M.d, l: M.l, sk: sk ? 1 : 0 }); }
function mEnd() {
  G.ci = G.cal.length; advance(999, true); const M = G.mg, k = myLg(), L = LG[k], pos = posOf(k, G.club); if (pos === 1) mTR(() => trophy('แชมป์' + L.n));
  const cw = contWin(), top = [...M.sq].sort((a, b) => b.g - a.g)[0]; mHist(pos); const h = M.hist[0], { rel } = worldRoll(cw, L), d = M.ex - pos, d0 = cl(d * .7 + h.tr.length * 1.2 + (rel ? -8 : 0) + (pos === 1 ? 2 : 0), -10, 12), dr = Math.round(d0 > 0 ? d0 * cl(1.25 - M.rep / 95, .22, 1) : d0); M.rep = cl(M.rep + dr, 5, 100); M.cb = cl(M.cb + cl(d * 3, -16, 16) + (rel ? -25 : 0) + h.tr.length * 6, 0, 100);
  news(`จบฤดูกาล ${sy(G.y)}: ${CL[G.club].n} ของ ${G.p.name} อันดับ ${pos} ใน${L.n}`); G.pend = { k: 'mg', s: 'end', h, ex: M.ex, dr, rel, top: top?.g ? [top.n, top.g] : null, qual: contOf(G.club), sk: M.cb < 22 };
}
function mNext() { // ผ่านหนึ่งปี
  const M = G.mg, P = G.pend; G.y++; M.age++; G.cal = []; G.ci = 0; const s0 = S(G.club), out = [];
  M.sq.forEach(p => { p.a++; const pl = Math.min(1, p.ap / 25); p.r = Math.round(cl(p.a <= 24 ? p.r + (p.po - p.r) * rnd(.12, .3) * (.45 + pl * .7) : p.a <= 29 ? p.r + rnd(-.8, 1.3) : p.a <= 31 ? p.r - rnd(0, 1.4) : p.r - rnd(.9, 3), 38, 95)); p.po = Math.max(p.r, p.po); p.h = cl(p.h + (60 - p.h) * .5, 0, 100); p.out = 0; });
  M.sq = M.sq.filter(p => { const x = p.a >= 36 || (p.a >= 34 && roll(.35)) || (p.h < 15 && roll(.6)); if (x) out.push(p.n); return !x; }); for (const [p, n] of [['GK', 2], ['DF', 5], ['MF', 5], ['FW', 3]]) while (M.sq.filter(x => x.p === p).length < n) M.sq.push(mkMan(p, s0 - rnd(2, 7), ri(19, 27)));
  if (out.length) news(`${out.join(', ')} ออกจากทีม`); M.fam = cl(M.fam * .75 + 8, 0, 100); if (P?.sk || !lgOf(G.club)) { M.fired = P?.sk ? G.club : null; if (P?.sk) { M.nf = (M.nf || 0) + 1; M.rep = cl(M.rep - 5, 5, 100); news(`${CL[G.club].n} แยกทางกับ ${G.p.name}`); } G.pend = { k: 'mg', s: 'sack' }; return; }
  M.bud = +(M.bud * .5 + budget(G.club) * rnd(.55, .95) * (.7 + M.cb / 160)).toFixed(1); mSet(); M.cb = cl(M.cb + (60 - M.cb) * .25, 0, 100);
  if (M.age >= 70) return bossQuit(); const up = repS(M.rep) - S(G.club), L = up > 2.5 || roll(.15) ? CL.filter(c => lgOf(c.id) && c.id !== G.club && !RESERVE.includes(c.id) && S(c.id) > S(G.club) + 1 && S(c.id) <= repS(M.rep) + 2).sort((a, b) => S(b.id) - S(a.id)) : [];
  if (L.length) { G.pend = { k: 'mg', s: 'off', ch: shuffle(L.slice(0, 8)).slice(0, 2).map(c => c.id) }; return; } mPre();
}
function bossQuit() { const M = G.mg; M.on = 0; news(`${G.p.name} วางมือจากงานผู้จัดการทีมในวัย ${M.age} ปี`); G.club = G.bye?.at ?? G.club; G.cal = []; G.pend = { k: 'ret', f: !!G.bye?.f }; }
const mScore = M => Math.max(0, Math.round(dotp(cnt(M.tro, troK, 6), TROV) * 1.1 + M.W * .14 + M.D * .03 + M.hist.length * 1.5 + M.rep * .4 - (M.nf || 0) * 6));
const mTier = s => s >= 420 ? 'กุนซือระดับตำนานโลก' : s >= 240 ? 'ผู้จัดการทีมที่ทุกสโมสรอยากได้' : s >= 130 ? 'กุนซือแถวหน้า' : s >= 55 ? 'ผู้จัดการทีมที่ลูกทีมเชื่อใจ' : 'โค้ชที่ยังรักสนามหญ้า';
const SUIT = { c1: '#17274f', c2: '#f3f4ea', k: 'p' }, mgLook = () => ({ ...G.p.look, c: G.mg.age >= 54 ? 6 : G.p.look.c });
