// หน้าจอและการควบคุม
{
const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let an = null, lvm = null, tab = 'game', F = null, chk = { lg: 'ENG', id: BASEL.ENG[0], msg: '' }, tbl = null, conf = 0, flash = null, pg = null, rks = 'sc', rkp = 'all', rko = null, rkn = 40, busy = '', amsg = '', mvc = '';

// ---------- สี ----------
function paint(c) {
  const st = document.documentElement.style, ac = c ? (ctr(c.c1, '#15261d') >= 2.6 ? c.c1 : ctr(c.c2, '#15261d') >= 2.6 ? c.c2 : '#f3f4ea') : '#f3f4ea';
  st.setProperty('--c1', c ? c.c1 : '#f3f4ea'); st.setProperty('--c2', c ? c.c2 : '#1d3327'); st.setProperty('--on', c ? onc(c.c1) : '#0d1913'); st.setProperty('--ac', ac); st.setProperty('--acon', onc(ac));
}
const nm2 = (id, br) => `${esc(CL[id].n)}${br ? '<small class="alt">' : ' <span class="alt">'}${esc(CL[id].t)}</${br ? 'small' : 'span'}>`; // ชื่อสองภาษา

// ---------- ชิ้นส่วนหน้า ----------
const bar = (v, c) => `<div class="bar"><i style="width:${cl(v, 0, 100)}%${c ? ';background:' + c : ''}"></i></div>`;
const lvc = v => v >= 65 ? 'var(--good)' : v >= 38 ? 'var(--mid)' : 'var(--bad)';
const chips = a => a && a.length ? `<div class="chips">${a.map(([g, t]) => `<span class="chip ${g ? 'good' : 'bad'}">${esc(t)}</span>`).join('')}</div>` : '';
const wk = w => eurk(w) + '/สัปดาห์';
const IC = [`<svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13" stroke="var(--bad)" stroke-width="2.6"/></svg>`, `<svg viewBox="0 0 16 16"><path d="M2 8l4 4l8-9" stroke="var(--good)" stroke-width="2.6" fill="none"/></svg>`, `<svg viewBox="0 0 16 16"><path d="M2 8h12" stroke="var(--mid)" stroke-width="2.6"/></svg>`];
const reasons = rs => `<ul class="rs">${rs.map(([s, a, b]) => `<li>${IC[s]}<span><b>${a}</b> ${esc(b)}</span></li>`).join('')}</ul>`;
const live = () => G.cal.length && !['end', 'tour', 'ret', 'bye'].includes(G.pend?.k);

function band() {
  const b = $('#band'); if (!G || G.club == null) { b.hidden = true; return; }
  const c = CL[G.club], p = G.p, k = myLg(); paint(c); b.hidden = false;
  b.innerHTML = `${pattern(c)}<div class="tx"><div><h1>${esc(p.name)}</h1><p>${G.parent ? 'ยืมตัว: ' : ''}${nm2(c.id, 1)}</p><p class="sm">${POS[p.pos].n}, ${NAT[p.nat].n}${k ? ', ' + LG[k].n : ''}</p></div><dl><div><dt>ฝีมือ</dt><dd>${O()}</dd></div><div><dt>อายุ</dt><dd>${p.age}</dd></div><div><dt>ฤดูกาล</dt><dd>${sy(G.y)}</dd></div></dl></div><div class="av">${avatar(p.look, c, p.num)}</div>`;
}
const NAVS = [['game', 'เกม', '<circle cx="12" cy="12" r="9"/><path d="M12 8l4 3l-1.5 4.5h-5L8 11zM12 3v5M20.5 9.5L16 11M17.5 19l-3-3.5M6.5 19l3-3.5M3.5 9.5L8 11"/>'], ['mkt', 'ตลาด', '<path d="M4 8h13l-3-3M20 16H7l3 3"/>'], ['tab', 'ตาราง', '<path d="M4 5h16M4 10h16M4 15h16M4 20h16M9 5v15"/>'], ['his', 'ประวัติ', '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 15v4M8 20h8"/>'], ['lif', 'ชีวิต', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>'], ['rnk', 'อันดับ', '<path d="M3 21v-7h6v7M9 21V4h6v17M15 21V10h6v11M2 21h20"/>']];
function navs() { const n = $('#nav'); n.hidden = !G || G.club == null; n.firstElementChild.innerHTML = NAVS.map(([k, t, i]) => `<button data-a="tab" data-v="${k}" aria-current="${pg ? pg === k || (pg === 'acc' && k === 'rnk') : tab === k}"><svg viewBox="0 0 24 24">${i}</svg>${t}</button>`).join(''); }

// ---------- สร้างตัวละคร ----------
let ct = 'pre', acl = null, acq = '', mode = null, stres = null;
const CT = [['pre', 'ตัวละคร'], ['info', 'ข้อมูล'], ['face', 'หน้าตา'], ['hair', 'ผม'], ['kit', 'ชุด'], ['play', 'สไตล์']];
const sws = (k, n, cols, v, val = i => i) => `<fieldset><legend>${n}</legend><div class="sws">${cols.map(([c, i]) => `<button data-a="look" data-k="${k}" data-v="${val(i)}" aria-label="${n} ${i}" aria-pressed="${v === val(i)}" style="background:${c}"></button>`).join('')}</div></fieldset>`;
const thumbs = (k, n, names, l, vb, kit) => `<fieldset><legend>${n}</legend><div class="ths">${names.map((t, i) => `<button data-a="look" data-k="${k}" data-v="${i}" aria-pressed="${l[k] === i}">${avatar({ ...l, [k]: i }, kit, 0, vb)}<span>${t}</span></button>`).join('')}</div></fieldset>`;
function lookPane(t, l, kit, own) {
  const F0 = '50 14 100 134', M = '66 64 68 64';
  if (t === 'face') return sws('s', 'สีผิว', SKO.map(i => [SK[i][0], i]), l.s) + thumbs('f', 'รูปหน้า', FACE, l, F0, kit) + thumbs('e', 'ดวงตา', EYE, l, '70 68 60 32', kit) + thumbs('br', 'คิ้ว', BROW, l, '70 62 60 32', kit) + thumbs('n', 'จมูก', NOSE, l, '76 76 48 38', kit) + thumbs('m', 'ปาก', MOU, l, '74 98 52 40', kit) + thumbs('b', 'หนวดเครา', BEARD, l, M, kit) + thumbs('x', 'ของประดับ', ACC, l, F0, kit);
  if (t === 'hair') return sws('c', 'สีผม', HC.map((c, i) => [c[0], i]), l.c) + thumbs('h', 'ทรงผม', HAIRN, l, '36 -4 128 152', kit);
  const col = (k, n) => sws(k, n, KC.map(c => [c, c]), l[k]);
  return own ? col('bo', 'สีสตั๊ด') + slv(l) : `<p class="mut sm">ใส่ชุดนี้ไปวันทดสอบฝีเท้า พอเซ็นสัญญาแล้วเสื้อจะเปลี่ยนเป็นของสโมสร ส่วนสตั๊ด เสื้อซับใน และของประดับติดตัวไปตลอด</p>` + col('k1', 'สีเสื้อหลัก') + col('k2', 'สีเสื้อรอง') + `<fieldset><legend>ลายเสื้อ</legend><div class="ths">${Object.entries(KITP).map(([k, n]) => `<button data-a="look" data-k="kk" data-v="${k}" aria-pressed="${l.kk === k}">${full(l, { ...myKit(l), k }, F.num, F.pos === 'GK', '20 150 160 150')}<span>${n}</span></button>`).join('')}</div></fieldset>` + col('sh', 'สีกางเกง') + col('so', 'สีถุงเท้า') + col('bo', 'สีสตั๊ด') + slv(l);
}
const slv = l => `<fieldset><legend>เสื้อซับในแขนยาว</legend><div class="two"><button data-a="look" data-k="sl" data-v="0" aria-pressed="${!l.sl}" class="tg">แขนสั้น</button><button data-a="look" data-k="sl" data-v="1" aria-pressed="${!!l.sl}" class="tg">แขนยาว</button></div></fieldset>`;
function vStart() {
  const f = F, l = lk(f.look), kit = myKit(l), zoom = ct === 'face' || ct === 'hair';
  const sel = (id, o, v) => `<select id="${id}" data-f="${id}">${o.map(([k, x]) => `<option value="${k}"${k === String(v) ? ' selected' : ''}>${x}</option>`).join('')}</select>`;
  const opts = (key, o) => `<div class="stk">${Object.entries(o).map(([k, x]) => `<button class="opt" data-a="fset" data-k="${key}" data-v="${k}" aria-pressed="${f[key] === k}"><b>${x.n}</b><small>${x.d}</small></button>`).join('')}</div>`;
  const nats = Object.entries(NAT).map(([k, x]) => [k, x.n]).sort((a, b) => a[1].localeCompare(b[1], 'th')); nats.unshift(...nats.splice(nats.findIndex(x => x[0] === 'THA'), 1));
  const pane = {
    pre: () => `<div class="pick">${PRE.map((p, i) => `<button data-a="pre" data-v="${i}" aria-pressed="${f.i === i}">${avatar(p.look, myKit(lk(p.look)), 0, '20 0 160 175')}<b>${esc(p.name)}</b><br><span class="mut">${POS[p.pos].n}</span></button>`).join('')}</div>${f.i != null && f.name === PRE[f.i].name ? `<p>${esc(PRE[f.i].bio)}</p>` : ''}<p class="mut sm" style="margin:6px 0 12px">เลือกคนตั้งต้น แล้วปรับทุกอย่างได้ในแท็บถัดไป</p><button data-a="rand" style="width:100%">สุ่มตัวละครใหม่ทั้งตัว</button>`,
    info: () => `<div class="stk"><div><label class="lb" for="name">ชื่อ-นามสกุล</label><input id="name" data-f="name" maxlength="28" value="${esc(f.name)}"></div><div><label class="lb" for="nat">สัญชาติ</label>${sel('nat', nats, f.nat)}<p class="mut sm" style="margin-top:4px">มีผลต่อทีมชาติ อายุที่เซ็นกับสโมสรต่างประเทศได้ และใบอนุญาตทำงานในอังกฤษ</p></div><div class="two"><div><label class="lb" for="nick">ชื่อเล่น</label><input id="nick" data-f="nick" maxlength="14" value="${esc(f.nick)}"></div><div><label class="lb" for="num">เบอร์เสื้อ</label><input id="num" data-f="num" type="number" inputmode="numeric" min="1" max="99" value="${f.num}"></div><div><label class="lb" for="pos">ตำแหน่ง</label>${sel('pos', Object.entries(POS).map(([k, x]) => [k, x.n]), f.pos)}</div><div><label class="lb" for="foot">เท้าถนัด</label>${sel('foot', ['ขวา', 'ซ้าย', 'สองเท้า'].map(x => [x, x]), f.foot)}</div></div><div><label class="lb" for="h">ส่วนสูง <b id="ho">${f.h}</b> ซม.</label><input type="range" id="h" data-f="h" min="162" max="202" value="${f.h}"></div><div><label class="lb" for="w">น้ำหนัก <b id="wo">${f.w}</b> กก.</label><input type="range" id="w" data-f="w" min="55" max="100" value="${f.w}"></div></div>`,
    play: () => `<h3>แนวการเล่น</h3>${opts('style', STY)}<h3 style="margin-top:20px">นิสัย</h3>${opts('trait', TRA)}<h3 style="margin-top:20px">พรสวรรค์</h3>${opts('tal', TAL)}`
  }[ct] || (() => lookPane(ct, l, kit));
  return `<div class="stage">${stadium()}<h1>เส้นทางนักเตะ</h1><div class="hero">${full(l, kit, f.num, f.pos === 'GK', zoom ? '20 -8 160 190' : undefined)}</div><div class="id"><b class="num">${esc(f.name) || 'ยังไม่ตั้งชื่อ'}</b><br>${POS[f.pos].n}<br>${NAT[f.nat].n}<br><span class="sm">${f.h} ซม. ${f.w} กก.</span></div><div class="ctabs" role="tablist">${CT.map(([k, n]) => `<button role="tab" data-a="ct" data-v="${k}" aria-selected="${ct === k}">${n}</button>`).join('')}</div></div>
<div class="two" style="margin-bottom:16px"><button data-a="pg" data-v="rnk">ตารางอันดับ</button><button data-a="pg" data-v="acc">${ONL.user ? 'บัญชี ' + esc(ONL.user.n) : ONL.web() || ONL.LIVE ? 'เข้าสู่ระบบ' : 'บัญชี'}</button></div><div class="pane stk">${pane()}</div><p class="mut sm" style="margin-top:22px">รายชื่อสโมสรอิงฤดูกาล 2026/27 นักเตะ เหตุการณ์ ค่าพลัง และผลแข่งเป็นเรื่องสมมติ เกมนี้ทำโดยแฟนบอล ไม่ได้เกี่ยวข้องกับสโมสรหรือลีกใด</p>
<div class="dock"><button class="pri" data-a="new">ไปเลือกอคาเดมี่</button></div>`;
}
// ---------- เลือกอคาเดมี ----------
const pips = n => `<span class="pips" aria-label="ระดับ ${n} จาก 5">${[1, 2, 3, 4, 5].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
function acaRows() {
  const q = acq.trim().toLowerCase(), all = q ? CL.filter(c => lgOf(c.id) && (c.n.toLowerCase().includes(q) || c.t.toLowerCase().includes(q) || (YD[c.id]?.a || '').toLowerCase().includes(q))).map(c => c.id) : [...G.L[acl]];
  const ids = all.filter(i => !RESERVE.includes(i)).sort((a, b) => S(b) - S(a)).slice(0, 40);
  return ids.map(i => { const b = acaBar(i), [t, c] = barLv(b), no = acaNo(i), dn = (G.tl.n[i] || 0) >= 2; return `<button class="opt" data-a="goaca" data-v="${i}"${no || dn ? ' disabled' : ''}><span class="row"><span class="g"><b style="font-size:17px">${nm2(i, 1)}</b><small>${YD[i]?.a ? esc(YD[i].a) + ', ' : ''}${LG[lgOf(i)].n}</small><small>ระบบเยาวชน ${pips(ydr(i))}</small></span><span style="text-align:right"><b class="num" style="font-size:21px">${b}</b><small class="${['bad', 'good', 'mid'][c]}" style="color:inherit">${t}</small></span></span>${no ? `<small class="bad" style="color:var(--bad)">${no}</small>` : dn ? '<small>ทดสอบครบ 2 ครั้งแล้ว</small>' : ''}</button>`; }).join('') || '<p class="pan">ไม่พบสโมสรนี้ ลองพิมพ์แค่บางส่วนของชื่อ</p>';
}
function vAca() {
  acl = acl || NAT[G.p.nat].home || 'ENG'; const ok = minorOk(G.p.nat, acl);
  return `<section><h2>อยากไปอยู่อคาเดมี่ไหน</h2><p class="mut" style="margin-bottom:12px">เลือกได้ทุกสโมสร แล้วไปวัดฝีเท้าจริงที่นั่น 4 สถานี ตัวเลขคือคะแนนที่ต้องทำให้ถึงจากเต็ม 100</p><label class="lb" for="acq">ค้นหาสโมสร</label><input id="acq" type="search" placeholder="เช่น บาร์เซโลนา หรือ La Masia" value="${esc(acq)}"></section><div class="lgs scroll" id="lgs">${Object.keys(LG).map(k => `<button data-a="acl" data-v="${k}" aria-pressed="${!acq && acl === k}">${LG[k].n}</button>`).join('')}</div>
<p class="sm ${ok ? 'mut' : 'mid'}" id="acn" style="margin:12px 0"${acq ? ' hidden' : ''}>${ok ? `สัญชาติ${NAT[G.p.nat].n} เซ็นกับสโมสรใน${LG[acl].ct}ได้ตั้งแต่อายุ 17` : `สัญชาติ${NAT[G.p.nat].n} ต้องรอครบ 18 ปีจึงเซ็นกับสโมสรใน${LG[acl].ct}ได้ตามกฎฟีฟ่า เกมจะเริ่มตอนอายุ 18`}</p><div class="stk" id="acr">${acaRows()}</div><section style="margin-top:22px"><button data-a="reset" style="width:100%">กลับไปแก้ตัวละคร</button></section>`;
}
// ---------- วันทดสอบ ----------
const steps = T => `<ol class="stp">${T.st.map((k, i) => `<li class="${i < T.i ? 'dn' : i === T.i ? 'on' : ''}"><b class="num">${i < T.i ? T.sc[i] : i + 1}</b><span>${STD[k].n}</span></li>`).join('')}</ol>`;
function vTrial() {
  const T = G.tl, c = CL[T.id], k = T.st[T.i], D = STD[k], nm = YD[T.id]?.a || c.n;
  if (mode) return `<section><h2 style="margin-bottom:10px">${D.n}${mode === 'p' ? ' (ซ้อม)' : ''}</h2><div id="pit"></div></section><button data-a="tquit" style="width:100%">ออกจากสถานี</button>`;
  return `${T.i === 0 && stres == null ? `<section class="card">${campus(T.id, G.p.look, G.p.num, isGK())}<div class="in"><h2>วันทดสอบที่ ${esc(nm)}</h2><p>เด็กสามสิบคน โควตามีแค่ไม่กี่ที่ โค้ชเยาวชนของ ${esc(c.n)} (${esc(c.t)}) ยืนถือกระดานจดอยู่ข้างสนาม ต้องได้ <b class="mid">${acaBar(T.id)}</b> คะแนนขึ้นไป</p></div></section>` : `<h2 style="margin-bottom:12px">ทดสอบที่ ${esc(nm)}</h2>`}
${steps(T)}${stres != null ? `<section class="pan" style="text-align:center"><p>${stres.p ? 'ผลรอบซ้อม (ไม่นับคะแนน)' : esc(stres.n)}</p><p class="num ${rtg(stres.s)}" style="font-size:46px;line-height:1.1">${stres.s}</p></section>` : ''}
<section class="card"><div class="in"><h2>สถานีที่ ${T.i + 1}: ${D.n}</h2><p class="mut">${D.d}</p><p>${D.how}</p><button class="pri" style="min-height:54px;font-size:18px" data-a="mini" data-v="r">เริ่มทดสอบจริง</button><div class="two"><button data-a="mini" data-v="p">ซ้อมก่อน</button><button data-a="auto">ให้ตัวละครทำเอง</button></div><p class="mut sm">รอบจริงได้ครั้งเดียว ถ้าให้ตัวละครทำเอง คะแนนจะมาจากค่าพลังบวกโชค</p></div></section>${T.i === 0 ? '<button data-a="toaca" style="width:100%">เปลี่ยนอคาเดมี่</button>' : ''}`;
}
const rtg = s => s >= 75 ? 'good' : s >= 45 ? 'mid' : 'bad', GR = s => s >= 90 ? 'A+' : s >= 80 ? 'A' : s >= 68 ? 'B' : s >= 52 ? 'C' : s >= 35 ? 'D' : 'E';
function vRep() {
  const P = G.pend, T = G.tl, c = CL[T.id], best = T.sc.indexOf(Math.max(...T.sc)), low = T.sc.indexOf(Math.min(...T.sc)), ok = P.tier >= 0;
  const V = { 2: ['ผ่านแบบโดดเด่น', 'เสนอสัญญาอาชีพ 4 ปี และให้ขึ้นซ้อมกับชุดใหญ่ตั้งแต่วันแรก'], 1: ['ผ่านการคัดเลือก', 'รับเข้าเป็นนักเตะทุนของอคาเดมี่'], 0: ['ผ่านแบบมีเงื่อนไข', 'ขาดไปนิดเดียว โค้ชให้สัญญาทดลอง 1 ปีเพื่อพิสูจน์ตัวเอง'], '-1': ['ยังไม่ผ่าน', 'รอบนี้ยังไม่ถึงเกณฑ์ของสโมสร'] }[P.tier];
  return `<section class="card"><div class="in"><div class="row"><div class="g"><h2>รายงานผลทดสอบ</h2><p class="mut sm">${nm2(c.id)}</p></div></div><div class="row" style="align-items:flex-end;gap:16px"><p class="num ${ok ? 'good' : 'bad'}" style="font-size:58px;line-height:1">${P.tot}</p><p class="g">เกณฑ์ผ่าน ${P.bar}<br><b class="num ${ok ? 'good' : 'bad'}" style="font-size:21px">${V[0]}</b></p></div><div class="cut"><i style="width:${P.tot}%"></i><u style="left:${P.bar}%"></u></div>
<div class="stk" style="gap:8px">${T.st.map((k, i) => `<div class="row"><span class="sm" style="width:130px">${STD[k].n}</span><div class="g">${bar(T.sc[i], `var(--${rtg(T.sc[i])})`)}</div><b class="num" style="width:58px;text-align:right">${T.sc[i]} <span class="${rtg(T.sc[i])}">${GR(T.sc[i])}</span></b></div>`).join('')}<div class="row"><span class="sm" style="width:130px">แววระยะยาว</span><div class="g">${bar(P.tal, `var(--${rtg(P.tal)})`)}</div><b class="num" style="width:58px;text-align:right">${P.tal} <span class="${rtg(P.tal)}">${GR(P.tal)}</span></b></div></div>
<p>โค้ชเยาวชนจดไว้ว่า: เด่นที่สุดคือ${STD[T.st[best]].n} ${T.sc[low] < 50 ? `แต่${STD[T.st[low]].n}ยังต้องซ้อมอีกเยอะ` : 'และไม่มีจุดอ่อนชัดเจน'}</p><p><b>${V[1]}</b></p>
${ok ? `<button class="pri" style="min-height:54px;font-size:18px" data-a="sign" data-v="${T.id}" data-t="${P.tier}">เซ็นสัญญากับ ${esc(c.n)}</button><p class="mut sm">ผลแต่ละสถานีจะกลายเป็นค่าพลังตั้งต้นของคุณ เริ่มอาชีพตอนอายุ ${startAge(G.p.nat, T.id)} ปี</p>` : ''}${T.n[T.id] < 2 ? '<button data-a="again">ขอทดสอบใหม่อีกครั้ง (ครั้งสุดท้าย)</button>' : ''}<button data-a="toaca">ไปทดสอบที่อื่น</button></div></section>
${P.inv.length ? `<section><h2>แมวมองคนอื่นที่มาดูในสนาม</h2><p class="mut" style="margin-bottom:10px">เขาเห็นฟอร์มคุณแล้ว รับเข้าทันทีโดยไม่ต้องทดสอบอีก</p><div class="stk">${P.inv.map(i => `<button class="opt" data-a="sign" data-v="${i}" data-t="1"><span class="row"><span class="g"><b>${nm2(i, 1)}</b><small>${LG[lgOf(i)].n}, ระบบเยาวชน ${pips(ydr(i))}</small></span></span></button>`).join('')}</div></section>` : ''}`;
}

// ---------- แท็บเกม ----------
function vGame() {
  const P = G.pend; if (lvm) return vLive();
  if (!P) return vSeason();
  return ({ start: vPickClub, so: vSO, aca: vAca, trial: vTrial, rep: vRep, pre: vPre, ev: vEv, evr: vRes, mo: vMo, mor: vRes, win: vWin, end: vEnd, tour: vTour, ret: vRet, bye: vBye })[P.k]();
}
function vPickClub() {
  return `<section><h2>สามสโมสรอยากเซ็นคุณ</h2><p class="mut" style="margin-bottom:12px">ทีมใหญ่ได้ชื่อเสียงแต่แย่งตำแหน่งยาก ทีมเล็กได้ลงสนามจริงเร็วกว่า</p><div class="stk">${G.pend.ch.map(i => { const k = lgOf(i), g = ovr() - S(i); return `<button class="opt" data-a="start" data-v="${i}"><span class="row"><span class="g"><b style="font-size:18px">${nm2(i, 1)}</b><small>${LG[k].n}, พลังทีม ${Math.round(S(i))} (คุณ ${O()})</small></span></span><small style="margin-top:8px;color:var(--ink)">${g > -3 ? 'มีโอกาสแทรกตัวจริงตั้งแต่ปีแรก' : g > -7 ? 'น่าจะได้เริ่มจากม้านั่งสำรองและทีม U21' : 'ต้องพิสูจน์ในทีม U21 หรือถูกปล่อยยืมก่อน'}</small></button>`; }).join('')}</div></section>${attrs()}`;
}
function vPre() {
  return `<section><h2>ปรีซีซั่น ${sy(G.y)}</h2><p class="mut" style="margin-bottom:12px">เลือกจุดที่จะเน้นซ้อมตลอดฤดูกาล เปลี่ยนได้อีกทีปีหน้า</p><div class="stk">${Object.entries(FOC).map(([k, x]) => `<button class="opt" data-a="foc" data-v="${k}" aria-pressed="${G.foc === k}"><b>${isGK() ? { all: 'ครบเครื่อง', sho: 'ปฏิกิริยา', spd: 'พุ่งปัดและรับบอล', pas: 'ออกบอล', def: 'ยืนตำแหน่ง', rest: 'ถนอมร่างกาย' }[k] : x.n}</b><small>${isGK() && x.i ? 'เน้น' + x.i.map(i => ATG[i]).join('และ') : x.d}</small></button>`).join('')}</div></section><button class="pri" style="width:100%;min-height:56px;font-size:19px;margin-bottom:26px" data-a="season">เปิดฤดูกาลกับ ${esc(CL[G.club].n)}</button>${G.p.age >= 30 || G.last ? `<section>${lastUI()}</section>` : ''}${attrs()}`;
}
function rtc(r) { return r == null ? '' : r >= 7.3 ? 'good' : r >= 6.4 ? '' : 'bad'; }
const COMP = { L: 'ลีก', C: 'ถ้วย', E: 'ทวีป', N: 'ทีมชาติ', T: 'ทีมชาติ' };
function logRow(l) {
  const on = typeof l.op === 'number' ? CL[l.op].n : l.op, w = l.gf > l.ga ? 'good' : l.gf < l.ga ? 'bad' : 'mut';
  const me = l.min ? `${l.g ? `ยิง ${l.g} ` : ''}${l.a ? `แอสซิสต์ ${l.a} ` : ''}${!l.g && !l.a ? (l.st ? 'ตัวจริง ' : 'สำรอง ') : ''}${l.min} นาที${l.red ? ' ใบแดง' : l.yc ? ' ใบเหลือง' : ''}` : l.u != null ? `ลงทีม U21${l.u ? ` ยิง ${l.u}` : ''}` : l.why;
  return `<div class="lg"><span class="mut sm">${l.d < 290 ? dstr(l.d) : ''}</span><span>${esc(on)} ${typeof l.op === 'number' ? `<span class="alt">${esc(CL[l.op].t)}</span> ` : ''}<span class="mut sm">${l.h == null ? 'สนามกลาง' : l.h ? 'เหย้า' : 'เยือน'}</span><small>${l.c === 'L' ? '' : esc(l.cn + ' ' + l.sg) + '. '}${l.g || l.a ? `<b style="color:var(--ink)">${me}</b>` : esc(me)}${l.note && l.c !== 'L' ? '. ' + esc(l.note) : ''}</small></span><span class="num ${w}">${l.gf}–${l.ga}</span><span class="rt num ${rtc(l.r)}">${l.r ? l.r.toFixed(1) : '–'}</span></div>`;
}
function vLive() {
  const L = lvm;
  return `<section class="card"><div id="lvs"></div><div class="in"><p class="mut sm" style="text-align:center">${esc(L.cn)}</p><div class="vs"><span>${L.an}</span><span class="sc" id="lsc">0–0</span><span>${L.bn}</span></div><p class="num mid" id="lcl" style="text-align:center;font-size:19px">นาที 0</p><div id="lgl" class="lgl"></div><div id="lrs" hidden>${logRow(L.row)}</div><button class="pri" data-a="lend" id="lbt" hidden>ไปต่อ</button></div></section>`;
}
function mkLive(l, nat) { // สร้างไทม์ไลน์ประตูจากผลที่เกิดขึ้นแล้ว
  const T = [], hi = l.st ? l.min : 90, lo = l.st ? 1 : Math.max(1, 90 - l.min), used = new Set(), mm = (a, b) => { let x; do x = ri(a, b); while (used.has(x) && used.size < 60); used.add(x); return x; };
  for (let i = 0; i < l.gf; i++) { const me = i < l.g, as = !me && i < l.g + l.a; T.push({ us: true, me, as, m: me || as ? mm(lo, Math.max(lo + 1, hi)) : mm(2, 89) }); }
  for (let i = 0; i < l.ga; i++) T.push({ us: false, m: mm(2, 89) }); T.sort((a, b) => a.m - b.m); T.forEach(g => { g.m = Math.min(89, g.m); });
  const isN = typeof l.op !== 'number', a = nat ? { c1: '#f3f4ea', c2: '#1d3327' } : CL[l.cl ?? G.club];
  return { row: l, goals: T, gf: l.gf, ga: l.ga, a, b: isN ? { c1: '#d8433b', c2: '#17191a' } : CL[l.op], an: nat ? NAT[G.p.nat].n : nm2(l.cl ?? G.club, 1), bn: isN ? esc(l.op) : nm2(l.op, 1), cn: (l.cn || '') + ' ' + (l.sg || '') };
}
function runLive() {
  const L = lvm, pl = L.row; let shown = 0; SND.crowd(.34);
  L.on = (t, s, g) => { const c = $('#lcl'); if (!c) return; c.textContent = 'นาที ' + t; $('#lsc').textContent = s[0] + '–' + s[1]; const n = s[0] + s[1]; if (n > shown) { const add = L.goals.slice(shown, n); shown = n; $('#lgl').insertAdjacentHTML('beforeend', add.map(q => `<p class="${q.us ? '' : 'mut'}" style="text-align:${q.us ? 'left' : 'right'}">${q.m}' ${q.me ? '<b class="mid">คุณยิงประตู</b>' : q.as ? 'เพื่อนยิง <b class="mid">คุณจ่าย</b>' : q.us ? 'ประตู' : 'เสียประตู'}</p>`).join('')); } };
  playMatch($('#lvs'), L, () => { $('#lrs').hidden = false; $('#lbt').hidden = false; $('#lcl').textContent = pl.min ? 'จบเกม' : `จบเกม คุณ${pl.why || 'ไม่ได้ลงสนาม'}`; SND.play(L.gf > L.ga ? 'clap' : L.gf < L.ga ? 'boo' : 'tap', .9); });
}
function vSeason() {
  const e = peekNext(), s = G.ss, t = G.tgt, k = myLg(), last = flash != null && G.log[0];
  let nx = '';
  if (e) {
    const d = dstr(e.d); if (['L', 'C', 'E'].includes(e.t)) oppFor(e);
    if (e.t === 'N') nx = `<h3>${d} พักเบรกทีมชาติ</h3><p>คุณมีชื่อติดทีมชาติ${NAT[G.p.nat].n} ลงแข่ง 2 นัด</p>`;
    else if (e.t === 'W') nx = `<h3>${d} ตลาดซื้อขายหน้าหนาว</h3><p>ดูว่ามีสโมสรไหนยื่นข้อเสนอเข้ามาบ้าง</p>`;
    else { const me = `<div>${nm2(G.club, 1)}</div>`, op = `<div>${nm2(e.op, 1)}</div>`, p = selP(); nx = `<p class="mut sm" style="text-align:center">${d}, ${esc(compName(e))} ${esc(stageName(e))}</p><div class="vs">${e.h === false ? op : me}<span class="mut">พบ</span>${e.h === false ? me : op}</div><p class="sm" style="text-align:center">${hurt() ? `<span class="bad">บาดเจ็บ: ${G.inj.n} อีกราว ${Math.max(1, Math.ceil((G.inj.until - absD(e.d)) / 7))} สัปดาห์</span>` : G.ban ? `<span class="bad">ติดโทษแบนอีก ${G.ban} นัด</span>` : `โอกาสออกสตาร์ต ${Math.round(cl(p, .01, .97) * 100)}%${isRival(e.op, G.club) ? ' <b class="mid">ศึกคู่อริ</b>' : ''}`}</p>`; }
  }
  const left = G.cal.slice(G.ci).filter(active).length;
  const na = G.newA?.length ? `<section class="pan"><p class="mid"><b>ความสำเร็จใหม่:</b> ${G.newA.map(esc).join(', ')}</p></section>` : '';
  return `${na}${G.last ? '<p class="mid" style="margin-bottom:12px"><b>ฤดูกาลอำลา</b> จบฤดูกาลนี้แล้วคุณจะแขวนสตั๊ด</p>' : ''}${last ? `<section class="pan"><h3 style="margin-bottom:4px">${flash > 1 ? `ผ่านไป ${flash} นัด ล่าสุด` : 'ผลล่าสุด'}</h3>${logRow(G.log[0])}</section>` : ''}
<section class="card"><div class="in">${nx || '<h3>จบโปรแกรมแล้ว</h3><p>ดูสรุปผลงานทั้งฤดูกาล</p>'}<div class="acts"><button class="pri" data-a="go" data-v="1">${!e ? 'สรุปฤดูกาล' : e.t === 'N' ? 'ลงเล่นให้ทีมชาติ' : e.t === 'W' ? 'เปิดตลาด' : 'เตะนัดนี้'}</button><button data-a="go" data-v="5">ข้าม 5 นัด</button><button data-a="go" data-v="99">ข้ามจนมีเหตุการณ์</button></div></div></section>
<section><h2>ผลงานฤดูกาลนี้</h2><div class="pan stk"><div class="big4"><div><b>${s.ap}</b><span>นัด</span></div><div><b>${isDef() ? s.cs : s.g}</b><span>${isDef() ? 'คลีนชีต' : 'ประตู'}</span></div><div><b>${isDef() ? s.g + s.a : s.a}</b><span>${isDef() ? 'ยิง+จ่าย' : 'แอสซิสต์'}</span></div><div><b>${s.rn ? seasonAvg().toFixed(2) : '–'}</b><span>เรตติ้ง</span></div></div>
<div><p class="row sm"><span class="g">เป้าหมายโค้ช: ${tgtText(t)}</span><b class="num">${tgtNow(t)}/${t.n}</b></p>${bar(tgtNow(t) / t.n * 100)}</div>
<p class="sm mut">${k ? `${esc(CL[G.club].n)} อันดับ ${posOf(k, G.club)} ใน${LG[k].n}` : ''} เหลืออีก ${left} รายการ${G.eu ? `. ${CONTN[G.eu.c]}: ${G.eu.on ? 'ยังอยู่ในเส้นทาง' : 'จบแล้ว'}` : ''}${G.cup.on ? `. ${LG[k].cup}: ${CUPN[G.cup.s] || ''}` : ''}${s.u[0] ? `. ทีม U21 ${s.u[0]} นัด ${s.u[1]} ประตู` : ''}</p></div></section>
<section><div class="mt">${[['ความฟิต', G.ft], ['ขวัญกำลังใจ', G.mo], ['โค้ชไว้ใจ', G.tr]].map(([n, v]) => `<div><label>${n} ${Math.round(v)}</label>${bar(v, lvc(v))}</div>`).join('')}</div></section>
${G.log.length ? `<section><h2>ผลการแข่งขัน</h2><div class="pan">${G.log.slice(0, 8).map(logRow).join('')}${G.log.length > 8 ? `<details><summary>ดูทั้งหมด ${G.log.length} นัด</summary>${G.log.slice(8).map(logRow).join('')}</details>` : ''}</div></section>` : ''}${newsUI()}`;
}
const newsUI = () => G.news.length ? `<section><h2>ข่าว</h2><div class="stk">${G.news.slice(0, 8).map(n => `<p class="sm"><span class="mut">${sy(n.y)}</span> ${esc(n.t)}</p>`).join('')}</div></section>` : '';
const evBg = id => EVT.find(e => e.id === id)?.bg || EBG[id] || 'locker';
function vEv() {
  const E = EVT.find(e => e.id === G.pend.id), x = G.pend.x || {}, n = E.arc ? EVT.filter(e => e.arc === E.arc).length : 0;
  return `<section class="card">${evScene(evBg(E.id))}<div class="in">${E.arc ? `<p class="mid sm">เรื่องยาว: ${E.arc} ตอนที่ ${E.no} จาก ${n}</p>` : ''}<h2>${E.t}</h2><p>${esc(E.d(x))}</p><div class="stk">${E.c.map((c, i) => `<button class="opt" data-a="ev" data-v="${i}"><b>${esc(evT(c, x))}</b><small>${c.h || ''}</small></button>`).join('')}</div></div></section>`;
}
function vSO() { // ดวลจุดโทษ
  const P = G.pend, m = G.m, isT = m.e.t === 'T', n = Math.max(5, P.a.length, P.b.length), dots = a => `<span class="pk">${Array.from({ length: n }, (_, i) => `<i class="${a[i] == null ? '' : a[i] ? 'y' : 'n'}"></i>`).join('')}</span>`, sc = a => a.filter(Boolean).length, D = ['ซ้าย', 'กลาง', 'ขวา'];
  const B = {
    ord: () => `<p>120 นาทียังหาผู้ชนะไม่ได้ โค้ชถามว่าใครจะยิงคนที่เท่าไร</p><div class="stk">${[[1, 'ยิงคนแรก', 'เปิดทางให้เพื่อนมั่นใจ'], [3, 'ยิงคนที่สาม', 'จังหวะที่สกอร์มักพลิก'], [5, 'ยิงคนที่ห้า', 'แบกความกดดันทั้งหมด อาจจบก่อนถึงคิว']].map(([v, t, h]) => `<button class="opt" data-a="soo" data-v="${v}"><b>${t}</b><small>${h}</small></button>`).join('')}</div>`,
    kick: () => `<p>${P.msg || 'ถึงคิวคุณแล้ว เดินจากกลางสนามคนเดียว'} เลือกมุมที่จะยิง</p><div class="three">${D.map((t, i) => `<button class="bigb" data-a="sok" data-v="${i}">${t}</button>`).join('')}</div><p class="mut sm">ผู้รักษาประตูมักพุ่งไปข้างใดข้างหนึ่ง ยิงกลางได้ผลดี แต่ถ้าเขายืนอยู่ก็แทบไม่มีทางเข้า</p>`,
    dive: () => `<p>${P.msg}</p><p><b class="mid">คนยิงเหลือบมองไปทาง${D[P.cue]}</b> เขาอาจหลอกคุณก็ได้</p><div class="three">${D.map((t, i) => `<button class="bigb" data-a="sod" data-v="${i}">${i === 1 ? 'ยืนกลาง' : 'พุ่ง' + t}</button>`).join('')}</div>`,
    done: () => `<p>${P.msg}</p><h2 class="${P.win ? 'good' : 'bad'}">${P.win ? 'ชนะการดวลจุดโทษ!' : 'แพ้จุดโทษ'}</h2><p>${P.win ? (P.me || P.sv ? 'คุณมีส่วนเต็ม ๆ เพื่อนวิ่งเข้ามากองทับกันตรงกลางสนาม' : 'ทั้งทีมวิ่งไปหาคนที่ยิงลูกสุดท้าย') : 'คุณทรุดนั่งลงกลางสนาม เสียงเชียร์อีกฝั่งดังก้องไปหมด'}</p><button class="pri" data-a="sof">จบเกม</button>`
  }[P.w] || (() => '');
  return `<section class="card">${an ? '<div id="stg"></div>' : scene('pen')}<div class="in" id="rev"${an ? ' hidden' : ''}><p class="mut sm">${esc(compName(m.e))} ${esc(stageName(m.e))}</p><div class="sor"><span>${isT ? NAT[G.p.nat].n : nm2(G.club, 1)}</span>${dots(P.a)}<b class="num">${sc(P.a)}</b><span>${isT ? esc(m.opn) : nm2(m.op, 1)}</span>${dots(P.b)}<b class="num">${sc(P.b)}</b></div>${B()}</div></section>`;
}
function vMo() {
  const M = MOM.find(x => x.id === G.pend.id), m = G.m, on = typeof m.op === 'number' ? CL[m.op].n : m.opn, me = m.e.t === 'T' ? NAT[G.p.nat].n : CL[G.club].n;
  return `<section class="card">${scene(M.sc)}<div class="in"><p class="mut sm">นาที ${G.pend.min}, ${esc(compName(m.e))} ${esc(stageName(m.e))}</p><div class="vs"><span>${m.e.t === 'T' ? esc(me) : nm2(G.club, 1)}</span><span class="sc">${m.gf}–${m.ga}</span><span>${typeof m.op === 'number' ? nm2(m.op, 1) : esc(on)}</span></div><h2>${M.t}</h2><p>${M.d}</p><div class="stk">${M.c.map((c, i) => { const p = Math.round(moP(c) * 100); return `<button class="opt" data-a="mo" data-v="${i}"><span class="pc ${p >= 60 ? 'good' : p >= 38 ? 'mid' : 'bad'}">${p}%</span><b>${c.t}</b><small>ใช้${(isGK() ? ATG : AT)[c.s]} ${Math.round(G.p.a[c.s])}${G.sk.includes(sklOf(M.id)) ? `, ทักษะ${SKL[sklOf(M.id)].n} +10%` : ''}</small></button>`; }).join('')}</div></div></section>`;
}
function vRes() {
  const P = G.pend, mo = P.k === 'mor', m = G.m;
  return `<section class="card">${mo && an ? '<div id="stg"></div>' : !mo && P.bg ? evScene(evBg(P.bg)) : ''}<div class="in" id="rev"${mo && an ? ' hidden' : ''}><h2 class="${mo ? (P.ok ? 'good' : 'bad') : ''}">${mo ? (P.ok ? 'สำเร็จ!' : 'พลาด') : esc(P.t)}</h2><p style="font-size:18px">${esc(P.x)}</p>${mo ? `<p class="vs"><span></span><span class="sc">${m.gf}–${m.ga}</span><span></span></p>` : ''}${chips(P.chips)}<button class="pri" data-a="ok">${mo ? (P.nx ? 'จังหวะต่อเนื่อง!' : 'เตะจนจบเกม') : 'ไปต่อ'}</button>${P.more ? '<p class="mid sm">เรื่องนี้ยังไม่จบ</p>' : ''}</div></section>`;
}
function offer(o, i) {
  const k = lgOf(o.id), own = o.own;
  return `<div class="card"><div class="in"><div class="row"><div class="g"><h3 style="font-size:19px">${nm2(o.id, 1)}</h3><p class="mut sm">${k ? LG[k].n : 'ลีกล่าง'}, พลังทีม ${Math.round(S(o.id))}${contOf(o.id) ? ', ได้เล่น' + CONTN[contOf(o.id)] : ''}</p></div></div>
<div class="two sm"><p><span class="mut">รูปแบบ</span><br><b>${own ? 'ต่อสัญญา' : o.loan ? 'ยืมตัว 1 ฤดูกาล' : o.fee ? 'ซื้อขาด ' + eur(o.fee) : 'เซ็นฟรี'}</b></p><p><span class="mut">ค่าเหนื่อย</span><br><b>${wk(o.wage)}</b></p><p><span class="mut">บทบาท</span><br><b>${ROLE[o.role]}</b></p><p><span class="mut">สัญญา</span><br><b>${o.loan ? 'กลับต้นสังกัดปีหน้า' : o.yrs + ' ปี'}</b></p></div>
${o.rs && o.rs.length ? `<details><summary class="sm mut">ทำไมเขาถึงสนใจ</summary>${reasons(o.rs.map(x => [1, '', x]))}</details>` : ''}${o.msg ? `<p class="mid">${o.msg}</p>` : ''}${!o.ok && !o.gone ? `<p class="bad sm">${esc(CL[G.club].n)} ยังไม่ยอมปล่อยตัว${o.frc ? '' : ' คุณยื่นขอย้ายได้ แต่แฟนบอลและโค้ชจะไม่พอใจ'}</p>` : ''}
${o.gone ? '' : `<div class="${o.loan ? 'stk' : 'two'}">${o.ok ? `<button class="pri" data-a="acc" data-v="${i}">${own ? 'ต่อสัญญา' : 'ตกลงย้าย'}</button>` : `<button data-a="frc" data-v="${i}"${o.frc ? ' disabled' : ''}>ยื่นขอย้ายทีม</button>`}${o.loan ? '' : `<button data-a="neg" data-v="${i}"${o.neg ? ' disabled' : ''}>ขอขึ้นค่าเหนื่อย</button>`}</div>`}</div></div>`;
}
function vWin() {
  const P = G.pend, any = P.of.some(o => !o.gone) || P.own;
  return `<section><h2>${P.mid ? 'ตลาดหน้าหนาว ' + (G.y + 1) : 'ตลาดหน้าร้อน ' + G.y}</h2><p style="margin-bottom:12px">${G.free ? `${esc(CL[G.club].n)} ตกชั้น สัญญาเปิดทางให้คุณย้ายออกแบบไม่มีค่าตัว` : P.exp ? 'สัญญาของคุณหมดลง เลือกได้อย่างอิสระ' : `ค่าตัวประเมิน <b>${eur(P.v)}</b> สัญญากับ ${esc(CL[G.club].n)} เหลือถึงปี ${G.con.end}`}</p>
<div class="stk">${P.own ? offer(P.own, 'own') : ''}${P.of.map(offer).join('')}</div>${!P.of.length ? `<p class="pan" style="margin-top:10px">ไม่มีข้อเสนอเข้ามา${P.own ? 'จากทีมอื่น' : ''}รอบนี้ เช็กแท็บตลาดเพื่อดูว่าแต่ละทีมรออะไรจากคุณ</p>` : ''}</section>
<div class="stk">${P.exp && any ? '' : `<button data-a="stay">${P.of.length ? `ปฏิเสธทั้งหมด อยู่กับ ${esc(CL[G.club].n)}` : 'ไปต่อ'}</button>`}${!P.mid && canRetire() ? retBtn() : ''}</div>`;
}
function vEnd() {
  const P = G.pend, h = P.h, big = ['ENG', 'ESP', 'GER', 'ITA', 'FRA', 'THA'];
  return `<section class="card"><div class="in"><h2>สรุปฤดูกาล ${sy(h.y)}</h2><p>${esc(CL[h.c].n)} จบอันดับ <b>${h.pos}</b> ใน${LG[h.lg].n}${P.rel ? ' <b class="bad">ตกชั้น</b>' : P.up ? ' <b class="good">เลื่อนชั้น!</b>' : P.qual ? ` ได้ไป${CONTN[P.qual]}` : ''}</p><div class="big4"><div><b>${h.ap}</b><span>นัด</span></div><div><b>${h.g}</b><span>ประตู</span></div><div><b>${h.a}</b><span>แอสซิสต์</span></div><div><b>${h.avg || '–'}</b><span>เรตติ้ง</span></div></div>${isDef() ? `<p>คลีนชีต ${h.cs} นัด</p>` : ''}
<p class="${P.hit ? 'good' : 'bad'}">เป้าหมายโค้ช (${tgtText(P.tgt)}): ${P.hit ? 'ทำได้ รับโบนัส' : `ทำได้ ${P.tv} ยังไม่ถึง`}</p>
${h.tr.length || h.aw.length ? `<div class="stk">${h.tr.map(t => `<p class="num mid" style="font-size:18px">แชมป์ ${esc(t.replace(/^แชมป์/, ''))}</p>`).join('')}${h.aw.map(t => `<p class="num mid" style="font-size:18px">${esc(t)}</p>`).join('')}</div>` : ''}${P.bd > 1 ? `<p>ติดโผบัลลงดอร์ อันดับ ${P.bd} ของโลก</p>` : ''}
<button class="pri" data-a="aend">ไปต่อ</button></div></section>
<section><h2>แชมป์ทั่วโลก</h2><div class="pan"><table><tbody>${big.map(k => `<tr><td class="name mut">${LG[k].n}</td><td style="white-space:nowrap">${nm2(P.champs[k], 1)}</td></tr>`).join('')}${['UCL', 'UEL', 'ACLE'].map(k => `<tr><td class="name mut">${CONTN[k]}</td><td style="white-space:nowrap">${nm2(P.cw[k], 1)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function vTour() {
  const T = G.tour, nx = T.i < 3 ? `รอบแบ่งกลุ่ม นัดที่ ${T.i + 1}` : RDN[T.rd[T.i - 3]];
  return `<section class="card"><div class="in"><h2>${T.n}</h2><p>คุณมีชื่อในทีมชาติ${NAT[G.p.nat].n}</p>${T.log.length ? `<div>${T.log.map(l => logRow({ ...l, d: 999, c: 'T', cn: '', h: null, st: l.min > 40, why: 'นั่งสำรอง' })).join('')}</div>` : ''}${T.end ? `<p class="num mid" style="font-size:22px">${T.end}</p><p>ผลงานคุณ: ยิง ${T.g} แอสซิสต์ ${T.a}</p><button class="pri" data-a="tend">กลับสโมสร</button>` : `<button class="pri" data-a="tour">${nx}</button>`}</div></section>`;
}

// ---------- แขวนสตั๊ด ----------
const retBtn = () => `<button data-a="retire">${conf === 2 ? 'กดอีกครั้งเพื่อยืนยันแขวนสตั๊ด' : canRetire() ? 'แขวนสตั๊ด' : 'แขวนสตั๊ดก่อนวัย'}</button>`;
const lastUI = () => `<button class="opt" data-a="last" aria-pressed="${!!G.last}"><b>${G.last ? 'ประกาศแล้ว: ฤดูกาลสุดท้าย' : 'ประกาศให้เป็นฤดูกาลสุดท้าย'}</b><small>${G.last ? 'กดอีกครั้งถ้าเปลี่ยนใจ แฟนบอลและโค้ชจะเสียความรู้สึกเล็กน้อย' : 'แฟนบอลมาส่งคุณตลอดปี แล้วแขวนสตั๊ดเมื่อจบฤดูกาล'}</small></button>`;
function vBye() {
  const P = G.pend, B = G.bye, D = ['ซ้าย', 'กลาง', 'ขวา'], card = (top, b) => `<section class="card">${top}<div class="in" id="rev"${an ? ' hidden' : ''}>${b}</div></section>`;
  if (P.s === 'say') return card(evScene('press'), `<h2>แถลงข่าวแขวนสตั๊ด</h2><p>${B.f ? `ร่างกายบอกว่าพอแล้วในวัย ${G.p.age} ปี` : `คุณตัดสินใจหยุดในวัย ${G.p.age} ปี`} ไมโครโฟนสิบกว่าตัวรออยู่ตรงหน้า จะบอกลาแบบไหน</p><div class="stk">${BSAY.map((x, i) => `<button class="opt" data-a="bye" data-v="${i}"><b>${x.t}</b></button>`).join('')}</div>`);
  if (P.s === 'club') { const ap = new Map(clubAps()); return card(evScene('home'), `<p>${BSAY[B.say].x}</p><h2>นัดอำลาจะจัดที่ไหน</h2><p>มีสโมสรเสนอเปิดสนามให้คุณ เพื่อนร่วมทีมเก่าตอบรับมากันครบ</p><div class="stk">${byeClubs().map(i => `<button class="opt" data-a="bye" data-v="${i}"><b>${nm2(i, 1)}</b><small>${ap.get(i) ? `คุณลงเล่นให้ที่นี่ ${ap.get(i)} นัด` : 'จุดเริ่มต้นของทุกอย่าง'}${i === G.trans[0].to ? ' สัญญาอาชีพฉบับแรก' : ''}</small></button>`).join('')}</div>`); }
  if (P.s === 'pen') return card(scene('pen'), `<h2>นาทีสุดท้ายของนัดอำลา</h2><p>กรรมการเป่าจุดโทษให้แบบไม่ต้องดูภาพช้า ทั้งสนามตะโกนชื่อคุณ เพื่อนยื่นบอลให้ ลูกสุดท้ายในชีวิตนักเตะ</p><div class="three">${D.map((t, i) => `<button class="bigb" data-a="bye" data-v="${i}">${t}</button>`).join('')}</div>`);
  if (P.s === 'penr') return card(an ? '<div id="stg"></div>' : evScene('crowd'), `<h2 class="${B.pen ? 'good' : 'mid'}">${B.pen ? 'ประตูสุดท้าย' : 'เซฟได้ แต่ไม่มีใครสนใจ'}</h2><p>${B.pen ? 'บอลเข้าไปนอนก้นตาข่าย ผู้รักษาประตูวิ่งมากอดคุณก่อนใคร' : 'ผู้รักษาประตูทำหน้ารู้สึกผิด แล้วทั้งสนามก็ลุกขึ้นปรบมือให้คุณอยู่ดี'} คุณถอดสตั๊ดวางไว้กลางสนาม แล้วเดินออกไปด้วยถุงเท้า</p><p class="mut">ผู้ชม ${B.cr.toLocaleString('en-US')} คนที่สนามของ ${esc(CL[B.at].n)}</p><button class="pri" data-a="bye" data-v="0">เดินเข้าอุโมงค์</button>`);
  if (P.s === 'next') return card(evScene('city'), `<h2>แล้วจะทำอะไรต่อ</h2><p>เลือกได้ทางเดียว สิ่งที่คุณสะสมไว้ตอนเล่นจะบอกว่าไปได้ไกลแค่ไหน</p><div class="stk">${Object.entries(NXT).map(([k, x]) => { const ok = x.if(), q = ok ? nxQ(k) : 0; return `<button class="opt" data-a="bye" data-v="${k}"${ok ? '' : ' disabled'}><b>${x.n}</b><small>${ok ? `${x.d} <span style="color:${lvc(q)}">โอกาสไปได้ไกล${q >= 65 ? 'สูง' : q >= 38 ? 'ปานกลาง' : 'น้อย'}</span>. ${x.why}` : x.no}</small></button>`; }).join('')}</div>`);
  return card(evScene(['crowd', 'city', 'home'][2 - B.t] || 'home'), `<h2>ชีวิตบทใหม่: ${NXT[B.nx].n}</h2>${byeUI()}<button class="pri" data-a="bye" data-v="0">ดูบทสรุปทั้งอาชีพ</button>`);
}
const byeUI = () => { const B = G.bye; return `<ol class="tl">${B.ep.map(([y, x]) => `<li><b class="num">${y}</b><div>${x}</div></li>`).join('')}</ol><h3>สิ่งที่วงการมอบให้</h3><ul class="rs">${B.hon.map(x => `<li><svg viewBox="0 0 16 16"><path d="M8 1l2 5h5l-4 3.2L12.500 15L8 11.500L3.500 15L5 9.200L1 6h5z" fill="var(--mid)"/></svg><span>${esc(x)}</span></li>`).join('')}</ul>`; };
function vRet() {
  const L = legacy(), e = L.e, B = G.bye, mx = Math.max(...L.parts.map(x => x[1]), 1), c = CL[e.b], up = ONL.user && ONL.isUp(e.i);
  const sent = () => { const R = ranked('sc', 'all'), i = R.findIndex(r => r.pk === ONL.mine()), b = i >= 0 && R[i].b.i !== e.i, bf = i > 0 ? R[i - 1] : null; return ONL.bd.s === 'load' ? '<p class="mut">กำลังดูว่าคุณอยู่อันดับไหน</p>' : i < 0 ? '<p>ส่งขึ้นตารางแล้ว</p>' : `<p>${b ? 'อันดับที่ดีที่สุดของคุณมาจากอีกอาชีพหนึ่ง' : 'ตอนนี้คุณอยู่'}</p><p class="num mid" style="font-size:30px;line-height:1.1">อันดับ ${i + 1} <span class="mut" style="font-size:17px">จาก ${R.length} คน</span></p>${bf ? `<p class="sm mut">อีก ${bf.v - R[i].v + 1} คะแนนจะแซง ${esc(bf.b.n)} ของ ${esc(bf.n)}</p>` : '<p class="sm good">ไม่มีใครอยู่เหนือคุณแล้ว</p>'}`; };
  const box = !ONL.web() ? `<p>${ONL.LIVE ? 'ตารางอันดับออนไลน์อยู่บนเว็บของเกม' : 'ตารางอันดับออนไลน์ยังไม่เปิด นักเตะคนนี้เก็บไว้แล้ว ส่งขึ้นได้เมื่อเปิด'}</p>${webBtn()}` : busy === e.i ? '<p class="mut">กำลังส่งขึ้นตาราง</p>' : up ? sent() + '<button data-a="pg" data-v="rnk">ดูตารางอันดับ</button>' : ONL.user ? `<button class="pri" style="min-height:54px;font-size:18px" data-a="post" data-v="${e.i}">ส่งขึ้นตารางอันดับออนไลน์</button><p class="mut sm">ทุกคนจะเห็นชื่อบัญชี ${esc(ONL.user.n)} กับผลงานของนักเตะคนนี้</p>` : '<button class="pri" style="min-height:54px;font-size:18px" data-a="pg" data-v="acc">เข้าสู่ระบบเพื่อขึ้นตารางอันดับ</button>';
  return `<section class="card"><div class="in"><div class="row" style="align-items:flex-end;gap:14px"><div style="width:104px;flex:none;margin:-4px 0 -16px">${avatar(e.lk, c, e.nu, '20 0 160 190')}</div><div class="g"><p class="mut sm">แขวนสตั๊ดในวัย ${e.ag} ปี</p><h2>${esc(e.n)}</h2><p class="num mid" style="font-size:52px;line-height:1">${L.sc}</p><p class="num">${L.n}</p></div></div>
<div class="stk" style="gap:7px">${L.parts.map(([n, v]) => `<div class="row"><span class="sm" style="width:112px">${n}</span><div class="g">${bar(Math.max(0, v) / mx * 100, 'var(--mid)')}</div><b class="num" style="width:44px;text-align:right">${Math.round(v)}</b></div>`).join('')}</div></div></section>
<section class="pan stk" style="text-align:center">${amsg ? `<p class="bad" role="alert">${esc(amsg)}</p>` : ''}${box}</section>
${B?.ep ? `<section class="pan stk"><h2>${NXT[B.nx].n}</h2>${byeUI()}</section>` : ''}
<section><div class="two"><button data-a="copy">คัดลอกสรุปอาชีพ</button><button class="${up ? 'pri' : ''}" data-a="reset">เริ่มชีวิตใหม่</button></div><p class="mut sm" style="margin-top:8px">นักเตะคนนี้ถูกเก็บไว้ในหน้าอันดับแล้ว ส่งขึ้นตารางทีหลังได้</p></section>${vHist()}`;
}

// ---------- ตารางอันดับ ----------
const sumA = a => a.reduce((x, y) => x + y, 0);
const RKS = { sc: ['คะแนนตำนาน', e => e.sc], g: ['ประตู', e => e.g], a: ['แอสซิสต์', e => e.a], cs: ['คลีนชีต', e => e.cs], tro: ['ถ้วยแชมป์', e => sumA(e.tb)], cp: ['ทีมชาติ', e => e.cp], ap: ['นัด', e => e.ap] };
const RKP = { all: ['ทุกตำแหน่ง', null], fw: ['กองหน้า', ['ST', 'W']], mf: ['กองกลาง', ['AM', 'CM']], df: ['กองหลัง', ['CB', 'FB']], gk: ['ผู้รักษาประตู', ['GK']] };
function ranked(k, p) { // หนึ่งคนหนึ่งแถว ใช้อาชีพที่ดีที่สุดตามเกณฑ์ที่เลือก
  const f = RKS[k][1], ps = RKP[p][1];
  return ONL.bd.L.map(r => { const L = r.L.filter(e => !ps || ps.includes(e.po)).sort((x, y) => f(y) - f(x) || y.sc - x.sc); return L[0] && { ...r, b: L[0], v: f(L[0]) }; }).filter(Boolean).sort((x, y) => y.v - x.v || y.b.sc - x.b.sc || x.at - y.at);
}
const webBtn = () => !ONL.LIVE ? '' : `<a class="btn pri" href="${ONL.SITE}" target="_blank" rel="noopener">เปิดเกมบนเว็บ</a>`;
const myBest = () => { const h = [...ONL.hof()]; if (G && G.club != null && G.hist.length && G.pend?.k !== 'ret') { const e = okE(JSON.parse(JSON.stringify(careerE()))); if (e) h.push({ ...e, now: 1 }); } return h.sort((a, b) => b.sc - a.sc)[0]; };
function versus(e, m) { // เทียบทีละช่อง ฝั่งที่ดีกว่าสว่างกว่า
  return `<h3>เทียบกับ ${esc(m.n)} ของคุณ${m.now ? ' (ยังเล่นอยู่)' : ''}</h3><table class="cmp"><thead><tr><th>${esc(e.n)}</th><th></th><th>${esc(m.n)}</th></tr></thead><tbody>${[['คะแนนตำนาน', 'sc'], ['ฝีมือสูงสุด', 'pk'], ['นัด', 'ap'], ['ประตู', 'g'], ['แอสซิสต์', 'a'], ['คลีนชีต', 'cs'], ['ทีมชาติ', 'cp'], ['ถ้วยแชมป์', 'tro']].map(([n, k]) => { const x = k === 'tro' ? sumA(e.tb) : e[k], y = k === 'tro' ? sumA(m.tb) : m[k]; return x || y ? `<tr><td class="num ${x > y ? 'good' : x < y ? 'mut' : ''}">${x}</td><td>${n}</td><td class="num ${y > x ? 'good' : y < x ? 'mut' : ''}">${y}</td></tr>` : ''; }).join('')}</tbody></table>`;
}
function rkRow(r, i, my) {
  const e = r.b, on = rko === r.pk, m = on && !my ? myBest() : null, T = ['ฟุตบอลโลก', 'แชมเปี้ยนส์ลีก', 'แชมป์ทวีป (ทีมชาติ)', 'แชมป์ลีกใหญ่', 'ถ้วยเอเชีย', 'ถ้วยและลีกอื่น'];
  return `<div class="rk${my ? ' me' : ''}"><button data-a="opn" data-v="${r.pk}" aria-expanded="${on}"><b class="num rn${i < 3 ? ' mid' : ''}">${i + 1}</b><span class="avx">${avatar(e.lk, CL[e.b], 0, '30 10 140 140')}</span><span class="g"><b>${esc(e.n)}</b><small>${esc(r.n)} <span class="mut">#${r.tag}</span>${my ? ' (คุณ)' : ''}</small><small>${POS[e.po].n}, ${esc(CL[e.b].n)}</small></span><b class="num vl">${r.v}</b></button>
${on ? `<div class="dt stk"><p class="num mid">${tierOf(e.sc)}</p><p class="sm">${NAT[e.na].n}, แขวนสตั๊ดในวัย ${e.ag} ปี. ${e.ap} นัด ${e.g} ประตู ${e.a} แอสซิสต์${e.cs ? ` คลีนชีต ${e.cs}` : ''}. ทีมชาติ ${e.cp} นัด ${e.cg} ประตู. ฝีมือสูงสุด ${e.pk}</p>${sumA(e.tb) + e.ab[0] ? `<p class="sm"><b>ตู้ถ้วย:</b> ${[...e.tb.map((n, j) => n ? `${T[j]} ${n}` : ''), e.ab[0] ? `บัลลงดอร์ ${e.ab[0]}` : ''].filter(Boolean).join(', ')}</p>` : ''}<p class="sm"><b>เส้นทาง:</b> ${e.cl.map(c => esc(CL[c].n)).join(' > ')}</p>${e.nx ? `<p class="sm"><b>หลังแขวนสตั๊ด:</b> ${NXT[e.nx].n}</p>` : ''}${m ? versus(e, m) : ''}${r.L.length > 1 ? `<p class="sm"><b>อาชีพอื่นของ ${esc(r.n)}:</b> ${r.L.filter(x => x.i !== e.i).sort((x, y) => y.sc - x.sc).slice(0, 5).map(x => `${esc(x.n)} ${x.sc}`).join(', ')}</p>` : ''}</div>` : ''}</div>`;
}
function vRank() {
  const b = ONL.bd, R = ranked(rks, rkp), pk = ONL.mine(), mi = R.findIndex(r => r.pk === pk), u = ONL.user, h = ONL.hof(), nw = G && G.club != null && G.hist.length && !['ret', 'bye'].includes(G.pend?.k) ? legacy() : null, at = nw && b.s === 'ok' ? ranked('sc', 'all').filter(r => r.v > nw.sc).length + 1 : 0;
  const list = !ONL.web() ? `<div class="pan stk"><p>${ONL.LIVE ? 'ตารางอันดับที่เทียบกับผู้เล่นคนอื่น และบัญชีผู้เล่น อยู่บนเว็บของเกม เปิดแล้วเล่นได้เลย' : 'ตารางที่เทียบกับผู้เล่นคนอื่นยังไม่เปิด ตอนนี้เทียบได้เฉพาะนักเตะของคุณเองด้านล่าง'}</p>${webBtn()}${ONL.LIVE ? '<button data-a="pg" data-v="acc">ย้ายเซฟนี้ไปเว็บ</button>' : ''}</div>`
    : b.s === 'off' ? '<div class="pan stk"><p>โหลดตารางไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่</p><button data-a="rel">ลองใหม่</button></div>'
    : !R.length ? `<p class="pan">${b.s === 'load' || !b.s ? 'กำลังโหลดตาราง' : rkp !== 'all' && b.L.length ? 'ยังไม่มีใครในตำแหน่งนี้' : 'ยังไม่มีใครขึ้นตาราง แขวนสตั๊ดแล้วส่งผลงานขึ้นมาเป็นคนแรก'}</p>`
    : `<div class="rks">${R.slice(0, rkn).map((r, i) => rkRow(r, i, r.pk === pk)).join('')}</div>${mi >= rkn ? `<p class="mut sm" style="margin:12px 0 6px">อันดับของคุณ</p><div class="rks">${rkRow(R[mi], mi, 1)}</div>` : ''}${R.length > rkn ? '<button data-a="more" style="width:100%;margin-top:10px">ดูเพิ่ม</button>' : ''}<p class="row sm mut" style="margin-top:10px"><span class="g">ผู้เล่น ${R.length} คน แตะชื่อเพื่อดูและเทียบผลงาน</span><button data-a="rel"${b.s === 'load' ? ' disabled' : ''}>${b.s === 'load' ? 'กำลังโหลด' : 'รีเฟรช'}</button></p>`;
  return `<section><h2>ตารางอันดับ</h2><p class="mut" style="margin-bottom:12px">ตอนแขวนสตั๊ด ผลงานใครดีกว่ากัน</p>${ONL.web() ? `<div class="row pan" style="padding:10px 14px;margin-bottom:12px"><span class="g">${u ? `<b>${esc(u.n)}</b> <span class="mut">#${u.tag}</span>` : 'ยังไม่ได้เข้าสู่ระบบ'}</span><button data-a="pg" data-v="acc">${u ? 'บัญชี' : 'เข้าสู่ระบบ'}</button></div><div class="lgs scroll" id="rs1">${Object.entries(RKS).map(([k, x]) => `<button data-a="rks" data-v="${k}" aria-pressed="${rks === k}">${x[0]}</button>`).join('')}</div><div class="lgs scroll" id="rs2" style="margin-top:8px;margin-bottom:12px">${Object.entries(RKP).map(([k, x]) => `<button data-a="rkp" data-v="${k}" aria-pressed="${rkp === k}">${x[0]}</button>`).join('')}</div>` : ''}${list}</section>
${nw ? `<section class="pan"><p>ถ้า ${esc(G.p.name)} แขวนสตั๊ดตอนนี้จะได้ <b class="num mid">${nw.sc}</b> คะแนน${at ? ` อยู่อันดับ <b class="num mid">${at}</b>` : ''}</p></section>` : ''}
<section><h2>นักเตะที่คุณพาแขวนสตั๊ด</h2>${amsg ? `<p class="bad" role="alert" style="margin-bottom:8px">${esc(amsg)}</p>` : ''}${h.length ? `<div class="pan">${[...h].sort((x, y) => y.sc - x.sc).map(e => `<div class="lg" style="grid-template-columns:44px minmax(0,1fr) auto"><span class="avx">${avatar(e.lk, CL[e.b], 0, '30 10 140 140')}</span><span><b>${esc(e.n)}</b> <b class="num mid">${e.sc}</b><small>${e.ap} นัด ${e.g} ประตู ${sumA(e.tb)} ถ้วย</small></span>${!ONL.web() ? '' : busy === e.i ? '<span class="mut sm">กำลังส่ง</span>' : u ? `<button data-a="post" data-v="${e.i}" data-t="${ONL.isUp(e.i) ? 0 : 1}"${busy ? ' disabled' : ''}>${ONL.isUp(e.i) ? 'ถอนออก' : 'ส่งขึ้นตาราง'}</button>` : '<span></span>'}</div>`).join('')}</div>` : '<p class="pan">ยังไม่มี พอแขวนสตั๊ดแล้วนักเตะทุกคนจะมาอยู่ตรงนี้</p>'}</section>
<section><h2>คะแนนตำนานคิดยังไง</h2><p class="pan sm">ฝีมือสูงสุดที่เกิน 60 แต้มละ 3.2. ฟุตบอลโลกและบัลลงดอร์ 30. แชมเปี้ยนส์ลีก 16. แชมป์ทวีปทีมชาติ 15. แชมป์ลีกใหญ่ 9. ถ้วยเอเชีย 7. ถ้วยอื่น 3. นักเตะหรือทีมยอดเยี่ยมแห่งปี 6. รางวัลอื่น 3. ประตู 0.09. คลีนชีต 0.07. แอสซิสต์ 0.06. ลงสนาม 0.03. ทีมชาตินัดละ 0.15</p></section>${G && G.club != null ? '' : '<button data-a="pg" data-v="" style="width:100%">กลับ</button>'}`;
}
// ---------- บัญชี ----------
function vAcc() {
  const u = ONL.user, back = `<button data-a="pg" data-v="${G?.pend?.k === 'ret' || !G || G.club == null ? '' : 'rnk'}" style="width:100%">กลับ</button>`, msg = amsg ? `<p class="${amsg[0] === '+' ? 'good' : 'bad'}" role="alert">${esc(amsg.replace(/^\+/, ''))}</p>` : '';
  const mv = `<section><h2>ย้ายเซฟ</h2><div class="pan stk"><p class="sm">${ONL.web() ? 'เคยเล่นในแอป Claude หรือเบราว์เซอร์อื่น เอารหัสย้ายเซฟจากที่นั่นมาวางตรงนี้ อาชีพที่กำลังเล่นอยู่บนหน้านี้จะถูกแทนที่' : 'คัดลอกรหัสนี้ เปิดเกมบนเว็บ กดบัญชี แล้ววางในช่องย้ายเซฟ'}</p>${mvc ? `<textarea id="mvo" readonly rows="3" aria-label="รหัสย้ายเซฟ">${esc(mvc)}</textarea><button data-a="mvcp">คัดลอกรหัส</button>` : `<button data-a="mvx">สร้างรหัสย้ายเซฟจากหน้านี้</button>`}${ONL.web() ? `<label class="lb" for="mvi">วางรหัสย้ายเซฟ</label><textarea id="mvi" rows="3" autocomplete="off" spellcheck="false" placeholder="SNTT1."></textarea><button data-a="mvi">${conf === 4 ? 'กดอีกครั้งเพื่อแทนที่เซฟบนหน้านี้' : 'นำเซฟเข้า'}</button>` : webBtn()}</div></section>`;
  if (!ONL.web()) return `<section><h2>บัญชีผู้เล่น</h2><p class="mut">${ONL.LIVE ? 'การเข้าสู่ระบบและตารางอันดับอยู่บนเว็บของเกม ใครมีลิงก์ก็เล่นได้' : 'การเข้าสู่ระบบยังไม่เปิด เซฟอยู่ในเครื่องนี้'}</p></section>${msg}${ONL.LIVE ? mv : ''}${back}`;
  if (u) return `<section><h2>บัญชีผู้เล่น</h2><div class="pan stk"><p class="num" style="font-size:24px">${esc(u.n)} <span class="mut" style="font-size:16px">#${u.tag}</span></p><p class="mut" id="syn">${esc(ONL.st.sync)}</p>${msg}<div class="two"><button data-a="svn"${busy ? ' disabled' : ''}>บันทึกเดี๋ยวนี้</button><button data-a="out"${busy ? ' disabled' : ''}>${conf === 5 ? 'กดอีกครั้งเพื่อออก' : 'ออกจากระบบ'}</button></div><p class="mut sm">เปิดเกมบนเครื่องไหนก็ได้ ใส่ชื่อกับรหัสเดิม แล้วเล่นต่อจากเดิม</p></div></section>${mv}${back}`;
  return `<section><h2>เข้าสู่ระบบ</h2><form class="pan stk" id="fac"><div><label class="lb" for="acn1">ชื่อผู้เล่น (ทุกคนเห็นในตารางอันดับ)</label><input id="acn1" name="username" autocomplete="username" maxlength="16" autocapitalize="off" spellcheck="false"></div><div><label class="lb" for="acp1">รหัส 8 ตัวขึ้นไป</label><input id="acp1" name="password" type="password" autocomplete="current-password" maxlength="60"></div>${msg}<p class="mut" id="acw"${busy ? '' : ' hidden'}>กำลังเข้าสู่ระบบ</p><div class="two"><button type="submit" class="pri" data-a="lin">เข้าสู่ระบบ</button><button type="button" data-a="reg">สมัครใหม่</button></div></form></section>
<section class="pan sm stk"><p><b>จำรหัสให้ดี</b> ไม่มีอีเมลผูกไว้ ลืมแล้วกู้คืนไม่ได้ และอย่าใช้รหัสเดียวกับแอปอื่น</p><p class="mut">อาชีพที่เล่นอยู่บนเครื่องนี้จะย้ายเข้าบัญชีใหม่เมื่อสมัคร เซฟถูกเข้ารหัสก่อนฝากไว้บนเซิร์ฟเวอร์สาธารณะ ส่วนชื่อผู้เล่นกับผลงานที่คุณส่งขึ้นตารางเปิดให้ทุกคนอ่านได้</p></section>${mv}${back}`;
}

// ---------- แท็บตลาด ----------
function vMkt() {
  const L = intList(12), k = chk.lg, ids = [...G.L[k]].sort((a, b) => S(b) - S(a)); if (!ids.includes(chk.id)) chk.id = ids[0];
  const e = evalClub(chk.id), self = chk.id === G.club, yr = G.con.end - G.y;
  return `<section><h2>สถานะในตลาด</h2><div class="pan"><div class="big4" style="grid-template-columns:repeat(3,1fr)"><div><b style="font-size:21px">${eur(value())}</b><span>ค่าตัว</span></div><div><b style="font-size:21px">${eurk(G.con.wage)}</b><span>ต่อสัปดาห์</span></div><div><b style="font-size:21px">${yr <= 0 ? 'หมดแล้ว' : 'ถึง ' + G.con.end}</b><span>สัญญา</span></div></div></div></section>
<section><h2>สโมสรที่จับตาคุณ</h2>${L.length ? `<div class="stk">${L.map(([i, v]) => `<details class="pan" style="padding:8px 14px"><summary><span class="g"><b>${nm2(i, 1)}</b><span class="mut sm">${LG[lgOf(i)].n}</span></span><span class="sm" style="text-align:right;color:${lvc(v)}">${intLv(v)}<br><b class="num">${Math.round(v)}%</b></span></summary><div style="padding:6px 0 8px">${reasons(evalClub(i).rs)}</div></details>`).join('')}</div>` : '<p class="pan">ยังไม่มีสโมสรไหนส่งแมวมองมา ลงสนามและทำผลงานให้ได้ก่อน ความสนใจจะอัปเดตทุก 4 นัด</p>'}</section>
<section><h2>เช็กสโมสรในฝัน</h2><div class="pan stk"><div class="two"><div><label class="lb" for="cl">ลีก</label><select id="cl">${Object.keys(LG).map(x => `<option value="${x}"${x === k ? ' selected' : ''}>${LG[x].n}</option>`).join('')}</select></div><div><label class="lb" for="cc">สโมสร</label><select id="cc">${ids.map(i => `<option value="${i}"${i === chk.id ? ' selected' : ''}>${esc(CL[i].n)} (${esc(CL[i].t)})</option>`).join('')}</select></div></div>
${self ? '<p>นี่คือสโมสรปัจจุบันของคุณ</p>' : RESERVE.includes(chk.id) ? '<p>ทีมสำรองของสโมสรใหญ่ ไม่ซื้อผู้เล่นจากภายนอก</p>' : `<div class="row"><div class="g"><b>${nm2(chk.id)}</b><p class="mut sm">โอกาสที่เขาจะสนใจตอนนี้</p></div><b class="num" style="font-size:28px;color:${lvc(e.sc)}">${Math.round(e.sc)}%</b></div>${bar(e.sc, lvc(e.sc))}${reasons(e.rs)}${G.cal.length && !G.parent ? `<button data-a="contact"${(G.contacted || {})[chk.id] ? ' disabled' : ''}>ให้เอเยนต์ติดต่อ (ฤดูกาลละครั้งต่อทีม)</button>` : ''}${chk.msg ? `<p class="mid">${esc(chk.msg)}</p>` : ''}`}</div></section>`;
}
// ---------- แท็บตาราง ----------
function vTab() {
  const k = tbl || myLg() || 'ENG', on = live() && G.T[k], has = on || G.prev[k], ids = on ? table(k) : G.prev[k] || [], q = LG[k];
  return `<section><h2>ตารางคะแนน</h2><label class="lb" for="tl">เลือกลีก</label><select id="tl" style="margin-bottom:12px">${Object.keys(LG).map(x => `<option value="${x}"${x === k ? ' selected' : ''}>${LG[x].n} (${LG[x].ct})</option>`).join('')}</select>${has ? `<div class="pan" style="padding:10px"><table><thead><tr><th>#</th><th class="name">สโมสร</th><th>นัด</th><th>+/−</th><th>แต้ม</th></tr></thead><tbody>${ids.map((i, n) => { const r = G.T[k][i] || [0, 0, 0, 0, 0, 0], z = q.sl[0] && n < q.sl[0] ? 'good' : q.rel && n >= ids.length - q.rel ? 'bad' : q.up && n < q.rel ? 'good' : ''; return `<tr class="${i === G.club ? 'me' : ''}"><td class="num ${z}">${n + 1}</td><td class="name">${nm2(i, 1)}</td><td>${r[0] + r[1] + r[2]}</td><td>${r[3] - r[4] > 0 ? '+' : ''}${r[3] - r[4]}</td><td class="num">${r[5]}</td></tr>`; }).join('')}</tbody></table></div><p class="mut sm" style="margin-top:8px">เลขเขียว: ${q.up ? 'เลื่อนชั้น' : q.sl[0] ? CONTN[q.cf === 'UEFA' ? 'UCL' : q.cf === 'AFC' ? 'ACLE' : 'CCC'] : ''}${q.rel ? ', เลขแดง: ตกชั้น' : ''}${on ? '' : ' (ตารางจบฤดูกาลที่แล้ว)'}</p>` : '<p class="pan">ตารางจะเริ่มเมื่อเปิดฤดูกาล</p>'}</section>
<section><h2>ถ้วยทวีปฤดูกาลนี้</h2><div class="stk">${Object.keys(G.cont).filter(c => G.cont[c].length).map(c => `<details class="pan" style="padding:4px 14px"${G.cont[c].includes(G.club) ? ' open' : ''}><summary><b>${CONTN[c]}</b></summary><p class="sm" style="padding-bottom:10px">${G.cont[c].map(i => i === G.club ? `<b class="mid">${nm2(i)}</b>` : nm2(i)).join('<br>')}<br>และทีมจากลีกอื่น</p></details>`).join('')}</div></section>`;
}
// ---------- แท็บประวัติ ----------
function line() {
  const p = [...new Map([...G.hist].reverse().map(h => [h.age, h.ovr]))]; if (p.length < 2) return '';
  const mn = Math.min(...p.map(x => x[1])) - 3, mx = Math.max(...p.map(x => x[1])) + 4, a0 = p[0][0], a1 = Math.max(p[p.length - 1][0], a0 + 1), X = a => 14 + (a - a0) / (a1 - a0) * 312, Y = v => 104 - (v - mn) / (mx - mn) * 88, pk = p.reduce((b, x) => x[1] > b[1] ? x : b), lt = p[p.length - 1];
  return `<div class="pan" style="margin-top:10px"><h3>ฝีมือตามอายุ</h3><svg viewBox="0 0 340 128" style="width:100%;display:block" role="img" aria-label="กราฟฝีมือ สูงสุด ${pk[1]} ตอนอายุ ${pk[0]}"><path d="M14 104H326" stroke="var(--ln)"/><polyline points="${p.map(x => X(x[0]).toFixed(1) + ',' + Y(x[1]).toFixed(1)).join(' ')}" fill="none" stroke="var(--ac)" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(pk[0])}" cy="${Y(pk[1])}" r="5" fill="var(--ac)"/><g fill="var(--ink)" font-size="14" font-family="Kanit,sans-serif"><text x="${cl(X(pk[0]), 26, 300)}" y="${Y(pk[1]) - 9}" text-anchor="middle">${pk[1]}</text><text x="14" y="122">${a0} ปี</text><text x="326" y="122" text-anchor="end">${lt[0]} ปี</text></g></svg></div>`;
}
const jrow = j => `<div class="jr"><p><b>${esc(j.t)}</b> <span class="mut sm">${j.a} ปี</span></p><p class="sm">เลือก: ${esc(j.c)}</p><p class="sm mut">${esc(j.x)}</p></div>`;
function vHist() {
  const t = totals(), gr = {}; G.tro.forEach(x => (gr[x.n.replace(/ \d{4}$/, '')] = gr[x.n.replace(/ \d{4}$/, '')] || []).push(x.nat ? String(x.y + 1) : sy(x.y)));
  return `<section><h2>ตัวเลขทั้งอาชีพ</h2><div class="pan stk"><div class="big4"><div><b>${t.ap}</b><span>นัด</span></div><div><b>${t.g}</b><span>ประตู</span></div><div><b>${t.a}</b><span>แอสซิสต์</span></div><div><b>${G.peak}</b><span>ฝีมือสูงสุด</span></div></div><p class="sm mut">ทีมชาติ${NAT[G.p.nat].n} ${G.caps.ap} นัด ${G.caps.g} ประตู. ใบเหลือง ${t.yc} ใบแดง ${t.rc}${isDef() ? `. คลีนชีต ${t.cs}` : ''}</p></div>${line()}</section>
<section><h2>เส้นทางการย้ายทีม</h2><ol class="tl">${G.trans.map(x => `<li><b class="num">${x.age} ปี</b><div>${x.from == null ? 'เซ็นสัญญาอาชีพฉบับแรกกับ' : 'ย้ายไป'} <b>${nm2(x.to)}</b><p class="mut sm">${x.mid ? 'ม.ค. ' + (x.y + 1) : x.y}${x.from == null ? '' : x.loan ? ', ยืมตัว' : x.fee ? ', ค่าตัว ' + eur(x.fee) : ', ไม่มีค่าตัว'}</p></div></li>`).join('')}</ol></section>
<section><h2>ตู้ถ้วยรางวัล</h2>${G.tro.length || G.aw.length ? `<div class="pan stk">${Object.entries(gr).map(([n, y]) => `<p><b class="mid">${y.length > 1 ? y.length + ' × ' : ''}${esc(n.replace(/^แชมป์/, ''))}</b> <span class="mut sm">${y.join(', ')}</span></p>`).join('')}${G.aw.map(a => `<p>${esc(a.n)} <span class="mut sm">${sy(a.y)}</span></p>`).join('')}</div>` : '<p class="pan">ตู้ยังว่าง รอถ้วยใบแรก</p>'}</section>
<section><h2>ความสำเร็จ ${Object.keys(G.ach).length}/${ACH.length}</h2><div class="two ach">${[...ACH].sort((a, b) => !!G.ach[b[0]] - !!G.ach[a[0]]).map(([id, n, d]) => `<div class="pan${G.ach[id] ? ' got' : ''}"><b>${n}</b><p class="sm mut">${d}</p>${G.ach[id] ? `<p class="sm mid">ตอนอายุ ${G.ach[id]}</p>` : ''}</div>`).join('')}</div></section>
<section><h2>เรื่องราวที่คุณเลือก</h2>${G.jr.length ? `<div class="pan">${G.jr.slice(0, 6).map(jrow).join('')}${G.jr.length > 6 ? `<details><summary><span class="g">ดูทั้งหมด ${G.jr.length} เรื่องล่าสุด</span></summary>${G.jr.slice(6).map(jrow).join('')}</details>` : ''}</div>` : '<p class="pan">ทุกทางที่คุณเลือกจะถูกบันทึกไว้ตรงนี้</p>'}</section>
<section><h2>รายฤดูกาล</h2>${G.hist.length ? `<div class="pan" style="padding:10px"><table><thead><tr><th class="name">ฤดูกาล</th><th>นัด</th><th>${isGK() ? 'คลีน' : 'ยิง'}</th><th>จ่าย</th><th>เรต</th></tr></thead><tbody>${G.hist.map(h => `<tr><td class="name"><b>${sy(h.y)}</b> <span class="mut">${h.age} ปี, ฝีมือ ${h.ovr}</span><br>${nm2(h.c)}${h.loan ? ' (ยืม)' : ''}${h.pos ? ` <span class="mut">อันดับ ${h.pos}</span>` : ''}</td><td>${h.ap}</td><td class="num">${isGK() ? h.cs : h.g}</td><td class="num">${h.a}</td><td>${h.avg ? h.avg.toFixed(2) : '–'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="pan">จบฤดูกาลแรกแล้วตัวเลขจะมาอยู่ตรงนี้</p>'}</section>`;
}
// ---------- แท็บชีวิต ----------
function attrs() {
  const p = G.p, n = isGK() ? ATG : AT, po = p.pot, seen = p.age >= 24 ? 1.5 : 3.5, lo = Math.max(O(), Math.round(po - seen)), hi = Math.min(96, Math.max(lo, Math.round(po + seen)));
  return `<section><h2>ค่าพลัง</h2><div class="pan stk">${p.a.map((v, i) => `<div class="row"><span style="width:84px" class="sm">${n[i]}</span><div class="g">${bar(v)}</div><b class="num" style="width:26px;text-align:right">${Math.round(v)}</b></div>`).join('')}<p class="sm mut">${p.h} ซม. ${p.w} กก. ถนัดเท้า${p.foot}. ${STY[p.style].n} นิสัย${TRA[p.trait].n}.${p.age < 29 ? ` แมวมองประเมินเพดานฝีมือไว้ราว ${p.tal === 'rnd' && p.age < 20 ? 'ยังบอกไม่ได้' : lo + '–' + hi}` : ''}</p></div></section>`;
}
function vLife() {
  return `<section><h2>ความสัมพันธ์</h2><div class="pan stk">${[['ขวัญกำลังใจ', G.mo], ['ความไว้ใจโค้ช', G.tr], ['แฟนบอล', G.fa], ['ชื่อเสียงระดับโลก', G.fm], ['ความฟิต', G.ft]].map(([n, v]) => `<div class="row"><span style="width:128px" class="sm">${n}</span><div class="g">${bar(v, lvc(v))}</div><b class="num" style="width:30px;text-align:right">${Math.round(v)}</b></div>`).join('')}</div></section>${attrs()}
<section><h2>ทักษะประจำตัว</h2><p class="mut sm" style="margin-bottom:10px">ทำจังหวะแบบเดียวกันในสนามให้สำเร็จจนครบ แล้วโอกาสสำเร็จของจังหวะนั้นจะเพิ่มถาวร 10%</p><div class="pan stk">${Object.keys(SKL).filter(k => sklFit(k) || G.sk.includes(k)).map(k => { const g = G.sk.includes(k), n = Math.min(SKL[k].k, sklN(k)); return `<div class="row"><span class="sm" style="width:150px">${SKL[k].n}</span><div class="g">${bar(g ? 100 : n / SKL[k].k * 100, g ? 'var(--mid)' : undefined)}</div><b class="num sm ${g ? 'mid' : ''}" style="width:48px;text-align:right">${g ? 'มีแล้ว' : n + '/' + SKL[k].k}</b></div>`; }).join('')}</div></section>
<section><h2>การเงิน</h2><p style="margin-bottom:10px">เงินเก็บ <b class="num" style="font-size:22px">${eurk(G.money)}</b> <span class="mut sm">ค่าทีมงานปีละ ${eurk(staffCost())}</span></p><div class="stk">${Object.entries(STAFF).map(([k, s]) => { const l = G.staff[k], c = s.c[l]; return `<div class="pan row"><div class="g"><b>${s.n}</b> <span class="mut sm">${l ? 'ระดับ ' + l + '/' + s.mx : 'ยังไม่จ้าง'}</span><p class="mut sm">${s.d}</p></div>${l < s.mx ? `<button data-a="staff" data-v="${k}"${G.money < c * .5 ? ' disabled' : ''}>${l ? 'เพิ่มระดับ' : 'จ้าง'}<br><span class="sm">${eurk(c)}/ปี</span></button>` : '<span class="mid sm">สูงสุด</span>'}${l ? `<button data-a="unstaff" data-v="${k}" aria-label="ลดระดับ${s.n}">ลด</button>` : ''}</div>`; }).join('')}</div></section>
<section><h2>ใช้เงิน</h2><div class="stk">${SHOP.map(x => `<div class="pan row"><div class="g"><b>${x.n}</b><p class="mut sm">${x.d}</p></div>${G.own.includes(x.id) ? '<span class="good sm">มีแล้ว</span>' : `<button data-a="buy" data-v="${x.id}"${G.money < x.c ? ' disabled' : ''}>${eurk(x.c)}</button>`}</div>`).join('')}</div></section>
<section><h2>เปลี่ยนลุค</h2><div class="pan stk"><div style="width:170px;margin:auto">${full(G.p.look, CL[G.club], G.p.num, isGK())}</div>${lookPane("kit", lk(G.p.look), CL[G.club], 1)}<details><summary><b class="g">ผม</b></summary><div class="stk">${lookPane("hair", lk(G.p.look), CL[G.club])}</div></details><details><summary><b class="g">หน้าตาและของประดับ</b></summary><div class="stk">${lookPane("face", lk(G.p.look), CL[G.club])}</div></details></div></section><section><h2>เสียงและภาพเคลื่อนไหว</h2><div class="pan stk">${[['fx', 'เสียงในเกม'], ['cr', 'เสียงคนดู'], ['mu', 'เพลง']].map(([k, n]) => `<div><label class="lb row" for="v${k}"><span class="g">${n}</span><b class="num">${SND.st[k]}</b></label><input type="range" id="v${k}" data-s="${k}" min="0" max="100" step="5" value="${SND.st[k]}"></div>`).join('')}<button data-a="tst">ลองฟังเสียง</button><div class="two"><button class="tg" data-a="hl" aria-pressed="${!!SND.st.hl}">ไฮไลต์ทุกนัด: ${SND.st.hl ? 'เปิด' : 'ปิด'}</button><button class="tg" data-a="spd" aria-pressed="${SND.st.sp > 1}">ความเร็วภาพ: ${SND.st.sp > 1 ? 'เร็ว' : 'ปกติ'}</button></div></div></section>${newsUI()}<section><h2>แขวนสตั๊ด</h2><div class="stk">${G.pend?.k === 'ret' ? '<p class="pan">คุณแขวนสตั๊ดแล้ว</p>' : between() ? `<p class="mut sm">${canRetire() ? 'ช่วงพักระหว่างฤดูกาล หยุดตรงนี้ได้เลย' : 'หยุดก่อนวัยได้ แต่คะแนนตำนานจะน้อยกว่าคนที่เล่นนาน'}</p>${retBtn()}` : G.pend?.k === 'bye' ? '<p class="pan">กำลังอยู่ในพิธีอำลา</p>' : lastUI()}</div></section><section><h2>บัญชี</h2><div class="pan row"><span class="g">${ONL.user ? `<b>${esc(ONL.user.n)}</b><br><span class="mut sm" id="syn">${esc(ONL.st.sync)}</span>` : 'เล่นแบบไม่ล็อกอิน เซฟอยู่ในเครื่องนี้'}</span><button data-a="pg" data-v="acc">${ONL.user ? 'จัดการ' : ONL.web() ? 'เข้าสู่ระบบ' : 'ดู'}</button></div></section><section><button data-a="reset2" style="width:100%">${conf === 1 ? 'กดอีกครั้งเพื่อลบอาชีพนี้และเริ่มใหม่' : 'เริ่มอาชีพใหม่'}</button></section>`;
}

// ---------- วาดหน้าและรับคำสั่ง ----------
const fixTh = t => t.replace(/ ๆ/g, '\u00a0ๆ').replace(/เอฟซี/g, 'เอฟ\u2060ซี').replace(/แชมเปี้ยนส์ลีก/g, 'แชมเปี้ยน\u2060ส์\u2060ลีก'); // กันคำไทยขาดบรรทัด
function draw(top) {
  const app = $('#app'), pl = G && G.club != null; app.className = pl ? 'play' : ''; if (!pl) paint(G && ['trial', 'rep'].includes(G.pend?.k) ? CL[G.tl.id] : null);
  if ((pg === 'rnk' || (!pg && tab === 'game' && G?.pend?.k === 'ret')) && ONL.web() && !['off', 'load'].includes(ONL.bd.s)) { const b = ONL.bd, t = b.at; ONL.board().then(() => { if (b.at !== t || b.s === 'off') redraw(); }); }
  band(); navs();
  $('#main').innerHTML = fixTh(pg ? { rnk: vRank, acc: vAcc }[pg]() : !G ? vStart() : G.club == null ? ({ start: vPickClub, aca: vAca, trial: vTrial, rep: vRep })[G.pend.k]() : { game: vGame, mkt: vMkt, tab: vTab, his: vHist, lif: vLife }[tab]());
  if (mode && $('#pit')) { const k = G.tl.st[G.tl.i], p = mode === 'p'; startMini($('#pit'), k, p, s => { mode = null; stres = { s, n: STD[k].n, p }; if (!p) trialDone(s); draw(1); save(); }); }
  if ($('#stg') && an) { const s = an, go = () => { an = null; const r = $('#rev'); if (r) { r.hidden = false; if (s.fx) SND.play(s.fx); } }; SND.crowd(.4); playScene($('#stg'), s, go); }
  if ($('#lvs') && lvm) runLive();
  mood(); if (top) { const m = $('#main'), y = m.getBoundingClientRect().top + scrollY; if (scrollY > y || G?.pend || lvm) scrollTo(0, pl && !pg && (G.pend || lvm) && tab === 'game' ? Math.max(0, y - 6) : 0); }
}
function mood() { // เพลงและเสียงคนดูตามหน้าจอ
  const k = G?.pend?.k, hot = lvm || an || (tab === 'game' && !pg && (['mo', 'mor', 'so'].includes(k) || (k === 'bye' && /^pen/.test(G.pend.s)))) || mode;
  SND.music(hot ? '' : !G || G.club == null ? 'menu' : 'calm'); if (!an && !lvm) SND.crowd(hot ? .26 : 0);
  $('#snd').setAttribute('aria-pressed', !!SND.st.on); $('#snd').setAttribute('aria-label', SND.st.on ? 'ปิดเสียง' : 'เปิดเสียง'); $('#snd').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>${SND.st.on ? '<path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
}
const redraw = () => { if ((pg === 'rnk' || (!pg && G?.pend?.k === 'ret' && tab === 'game')) && !an && !lvm) { const sc = ['#rs1', '#rs2'].map(q => $(q)?.scrollLeft); draw(); ['#rs1', '#rs2'].forEach((q, i) => { if ($(q)) $(q).scrollLeft = sc[i]; }); } };
function save() { ONL.save(G); }
function go(n) { let c = 0, before = G.log.length; for (let i = 0; i < 90 && !G.pend && c < n; i++) { const e = peekNext(); step(); if (!e || e.t !== 'W') c++; } flash = Math.max(1, G.log.length - before); if (n === 1 && SND.st.hl && G.log.length === before + 1 && ['L', 'C', 'E'].includes(G.log[0].c)) lvm = mkLive({ ...G.log[0], cl: G.log[0].cl }); }
function summaryText() {
  const t = totals(), L = legacy(); return `${G.p.name} (${POS[G.p.pos].n}, ${NAT[G.p.nat].n})\n${L.n} คะแนนตำนาน ${L.sc}\n${t.ap} นัด ${t.g} ประตู ${t.a} แอสซิสต์ ฝีมือสูงสุด ${G.peak}\nทีมชาติ ${G.caps.ap} นัด ${G.caps.g} ประตู\nเส้นทาง: ${G.trans.map(x => `${CL[x.to].n} (${x.age})`).join(' > ')}\nแชมป์ ${G.tro.length} รายการ${G.bye?.nx ? `\nหลังแขวนสตั๊ด: ${NXT[G.bye.nx].n}` : ''}${ONL.LIVE ? `\nเล่นได้ที่ ${ONL.SITE}` : ''}`;
}
const newF = i => ({ ...JSON.parse(JSON.stringify(PRE[i])), i });
const RN = [['ปกรณ์', 'ณัฐดนัย', 'ก้องภพ', 'ศิวกร', 'อชิระ', 'ภูตะวัน'], ['ดาวเหนือ', 'สายลมทอง', 'ภูผาเงิน', 'ธารามาศ', 'แสงอรุณ', 'ตะวันฉาย']], RI = [['Milo', 'Dario', 'Elias', 'Oskar', 'Noel', 'Rafa', 'Luka', 'Idris'], ['Vantorre', 'Castellmar', 'Brennick', 'Okafina', 'Solvane', 'Darrowby', 'Marquesan', 'Lindqvold']];
function randF() {
  const nat = roll(.35) ? 'THA' : pick(Object.keys(NAT)), T = nat === 'THA' ? RN : RI, a = pick(T[0]), pos = pick(Object.keys(POS)), h = ri(pos === 'GK' || pos === 'CB' ? 183 : 167, pos === 'GK' ? 198 : 190), n = x => ri(0, x.length - 1);
  return { i: null, name: a + ' ' + pick(T[1]), nick: a, nat, pos, foot: roll(.7) ? 'ขวา' : 'ซ้าย', h, w: Math.round((h - 100) * rnd(.86, .98)), num: pos === 'GK' ? 1 : ri(2, 30), style: pick(Object.keys(STY)), trait: pick(Object.keys(TRA)), tal: 'rnd', look: { s: n(SK), h: n(HAIRN), c: roll(.7) ? ri(0, 2) : n(HC), b: roll(.6) ? 0 : n(BEARD), f: n(FACE), e: n(EYE), br: n(BROW), n: n(NOSE), m: n(MOU), x: roll(.6) ? 0 : n(ACC), k1: pick(KC), k2: pick(KC), kk: pick(Object.keys(KITP)), sh: pick(KC), so: pick(KC), bo: pick(KC), sl: roll(.3) ? 1 : 0 } };
}
const A = {
  tab: v => { amsg = ''; if (v === 'rnk') { pg = 'rnk'; rko = null; rkn = 40; scrollTo(0, 0); return; } pg = null; tab = v; chk.msg = ''; scrollTo(0, 0); }, pre: v => { F = newF(+v); }, rand: () => { F = randF(); }, ct: v => { ct = v; }, fset: (v, d) => { F[d.k] = v; },
  look: (v, d) => { (G ? G.p.look : F.look)[d.k] = /^\d+$/.test(v) ? +v : v; },
  new: () => { const f = { ...F, look: lk(F.look) }; delete f.i; delete f.bio; f.name = f.name.trim() || 'นักเตะนิรนาม'; f.num = cl(Math.round(+f.num) || 9, 1, 99); f.h = +f.h; f.w = +f.w; newCareer(f); tab = 'game'; acl = null; acq = ''; mode = stres = null; },
  acl: v => { acl = v; acq = ''; }, goaca: v => { goTrial(+v); stres = null; }, toaca: () => { G.pend = { k: 'aca' }; stres = mode = null; }, again: () => { goTrial(G.tl.id); stres = null; }, sign: (v, d) => { signAca(+v, +d.t); stres = null; },
  mini: v => { mode = v; stres = null; }, tquit: () => { if (mode === 'r') { stres = { s: 0, n: 'ออกกลางคัน' }; trialDone(0); } mode = null; mini = null; }, auto: () => { const k = G.tl.st[G.tl.i], s = autoScore(k); stres = { s, n: STD[k].n }; trialDone(s); },
  start: v => chooseStart(+v), foc: v => { G.foc = v; }, season: () => { startSeason(); flash = null; }, go: v => { G.newA = []; go(+v); }, ev: v => doEvent(+v), mo: v => { const M = MOM.find(x => x.id === G.pend.id), c = M.c[+v]; doMoment(+v); const ok = G.pend.ok; an = momentScene(M, c, ok, ok ? c.ok : c.no); an.fx = ok ? 'good' : null; }, lend: () => { lvm = null; }, soo: v => soOrder(+v), sok: v => { soKick(+v); const P = G.pend; an = { k: 'shoot', pen: 1, d: +v, ok: P.me, us: P.me, kd: P.kd, miss: !P.me && P.kd !== +v }; }, sod: v => { const d = G.pend.d, n = G.pend.b.length; soDive(+v); const sv = !G.pend.b[n]; an = { k: 'keep', d, kd: +v, ok: sv, them: !sv, wide: sv && d !== +v }; }, sof: () => { SND.play(G.pend.win ? 'cheer' : 'groan'); soFin(); flash = 1; },
  ok: () => { if (G.pend.k === 'mor') { endMoment(); flash = 1; SND.play(G.pend ? 'whistle' : 'end'); } else G.pend = null; },
  acc: v => { accept(v === 'own' ? G.pend.own : G.pend.of[+v]); flash = null; }, neg: v => negotiate(v === 'own' ? G.pend.own : G.pend.of[+v]), frc: v => forceMove(G.pend.of[+v]),
  stay: () => afterWindow(G.pend.mid), retire: () => { if (conf === 2) { conf = 0; retire(false); } else conf = 2; }, aend: () => afterEnd(), tour: () => { const n = G.tour.log.length; tourPlay(); const l = G.tour.log; if (SND.st.hl && l.length > n) lvm = mkLive({ ...l.at(-1), d: 999, c: 'T', cn: G.tour.n, h: null, st: l.at(-1).min > 40, why: 'นั่งสำรอง' }, 1); }, tend: () => summer(),
  contact: () => { chk.msg = contact(chk.id).t; }, staff: v => { G.staff[v]++; G.money -= STAFF[v].c[G.staff[v] - 1] * .5; }, unstaff: v => { G.staff[v]--; },
  buy: v => { const x = SHOP.find(s => s.id === v); if (G.money >= x.c && !G.own.includes(v)) { G.money -= x.c; G.own.push(v); x.f(); } },
  reset: () => { const p = G && G.club == null ? G.p : null; G = null; if (p) { const { a, pot, age, ...f } = p; F = { ...f, i: null }; } else { F = newF(0); ct = 'pre'; } tab = 'game'; }, reset2: () => { if (conf === 1) { conf = 0; A.reset(); } else conf = 1; },
  copy: (v, d, b) => { navigator.clipboard.writeText(summaryText()).then(() => b.textContent = 'คัดลอกแล้ว', () => b.textContent = 'คัดลอกไม่ได้บนเครื่องนี้'); return 1; }
  , pg: v => { pg = v || null; amsg = ''; mvc = ''; rko = null; rkn = 40; if (!pg && G?.pend?.k === 'ret') tab = 'game'; scrollTo(0, 0); }, rks: v => { rks = v; rko = null; }, rkp: v => { rkp = v; rko = null; }, opn: v => { rko = rko === v ? null : v; }, more: () => { rkn += 60; }, rel: () => { ONL.board(1).then(redraw); },
  last: () => { lastCall(); }, bye: v => { const s = G.pend.s, r = doBye(v), B = G.bye; if (s === 'pen') { an = { k: 'shoot', pen: 1, d: +v, ok: B.pen, us: B.pen, kd: G.pend.kd }; } else SND.play(r ? 'fanfare' : s === 'say' ? 'clap' : s === 'penr' ? 'cheer' : s === 'next' ? 'good' : 'sel'); if (r) ONL.retired(careerE()); },
  post: (v, d) => { busy = v; amsg = ''; ONL.post(v, d.t !== '0').catch(() => 0).then(ok => { busy = ''; if (ok) SND.play(d.t === '0' ? 'tap' : 'fanfare'); else amsg = 'ส่งไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่'; redraw(); }); },
  lin: () => login(0), reg: () => login(1), svn: () => { busy = 'x'; ONL.start().then(() => ONL.flush()).finally(() => { busy = ''; if (pg === 'acc') draw(); }); },
  out: () => { if (conf !== 5) { conf = 5; return; } conf = 0; busy = 'x'; ONL.leave().then(ok => { busy = ''; amsg = ok ? '' : 'ยังบันทึกเซฟล่าสุดขึ้นออนไลน์ไม่ได้ ต่ออินเทอร์เน็ตแล้วลองออกอีกครั้ง'; if (ok) { load(); pg = 'acc'; } draw(1); }); return 1; },
  mvx: () => { ONL.code().then(c => { mvc = c; draw(); }, () => { amsg = 'เบราว์เซอร์นี้สร้างรหัสไม่ได้'; draw(); }); return 1; }, mvcp: (v, d, b) => { const t = $('#mvo'), no = () => { t.select(); b.textContent = 'กดค้างที่รหัสแล้วเลือกคัดลอก'; }; try { navigator.clipboard.writeText(mvc).then(() => b.textContent = 'คัดลอกแล้ว', no); } catch { no(); } return 1; },
  mvi: (v, d, b) => { const c = $('#mvi').value; if (!c.trim()) { $('#mvi').focus(); return 1; } if (conf !== 4 && G) { conf = 4; b.textContent = 'กดอีกครั้งเพื่อแทนที่เซฟบนหน้านี้'; return 1; } conf = 0; ONL.bring(c).then(e => { if (e) amsg = e; else { load(); pg = 'acc'; amsg = '+นำเซฟเข้าแล้ว กดกลับเพื่อเล่นต่อ'; SND.play('good'); } draw(1); }); return 1; }
};
function login(mk) {
  if (busy) return 1; const n = $('#acn1').value, p = $('#acp1').value; busy = 'x'; $('#acw').hidden = false; $('#acw').textContent = mk ? 'กำลังสมัคร' : 'กำลังเข้าสู่ระบบ';
  ONL.enter(n, p, mk).catch(() => 'มีบางอย่างผิดพลาด ลองใหม่อีกครั้ง').then(e => { busy = ''; if (e) { amsg = e; if (pg === 'acc') { draw(); $('#acn1').value = n; $('#acp1').value = p; } return; } load(); amsg = ''; pg = G?.pend?.k === 'ret' ? null : 'acc'; SND.play('good'); draw(1); }); return 1;
}
A.snd = () => { SND.set('on', SND.st.on ? 0 : 1); mood(); return 1; }; A.hl = () => SND.set('hl', SND.st.hl ? 0 : 1); A.spd = () => SND.set('sp', SND.st.sp > 1 ? 1 : 2); A.tst = () => { SND.play('whistle'); SND.play('cheer', .4); return 1; };
const SFX = { acc: 'sign', sign: 'sign', start: 'sign', buy: 'cash', staff: 'cash', unstaff: 'tap', season: 'whistle', new: 'sel', goaca: 'sel', soo: 'heart', go: 'tap', mo: 'heart', sok: 'heart', sod: 'heart', ok: 'tap', tab: 'tap', reset: 'tap', snd: '', tst: '', retire: 'tap', lend: 'tap' };
function react(a, p0) { // เสียงตามเหตุการณ์ที่เพิ่งเกิด
  const P = G?.pend, k = P?.k; if (an || lvm || !P || P === p0) return;
  if (k === 'evr') { const g = (P.chips || []).filter(x => x[0]).length; SND.play(g * 2 >= (P.chips || []).length ? 'good' : 'bad'); } else if (k === 'ev') SND.play('ev', .15); else if (k === 'mo') { SND.play('whistle'); SND.play('drum', .35); } else if (k === 'so' && P.w === 'ord') { SND.play('end'); SND.play('drum', 1.6); } else if (k === 'win') SND.play('ev'); else if (k === 'end') SND.play(P.h.tr.length || P.h.aw.length ? 'fanfare' : 'end'); else if (k === 'ret') SND.play('retire'); else if (k === 'rep') SND.play(P.tier >= 0 ? 'fanfare' : 'groan'); else if (k === 'tour' && G.tour?.end === 'แชมป์') SND.play('fanfare');
}
const KEEP = ['hl', 'spd', 'fset', 'look', 'foc', 'neg', 'frc', 'contact', 'staff', 'unstaff', 'buy', 'retire', 'reset2', 'pre', 'rand', 'ct', 'acl', 'last', 'opn', 'more', 'rel', 'rks', 'rkp', 'post', 'svn', 'out'];
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a;
  if (!['retire', 'reset2', 'out', 'mvi'].includes(a)) conf = 0; if (['lin', 'reg'].includes(a)) e.preventDefault(); if (a === 'tab') flash = null;
  const SC = ['.pick', '.ctabs', '#lgs', '.ths', '#rs1', '#rs2'], pk = SC.map(s => [...document.querySelectorAll(s)].map(x => x.scrollLeft)), od = [...document.querySelectorAll('main details')].map(x => x.open); const p0 = G?.pend, na = G?.newA?.length || 0; SND.play(SFX[a] ?? 'tap'); if (a === 'tab' || a === 'pg') lvm = an = null; if (A[a](b.dataset.v, b.dataset, b)) return; if (a === 'lend') react(a, null); else react(a, p0); if ((G?.newA?.length || 0) > na && !an && !lvm) SND.play('ach', .5);
  draw(!KEEP.includes(a)); if (a !== 'ct') SC.forEach((s, i) => document.querySelectorAll(s).forEach((x, j) => { x.scrollLeft = pk[i][j] || 0; })); else { const y = $('.pane').getBoundingClientRect().top - $('.stage').getBoundingClientRect().bottom; if (y < 0) scrollBy(0, y - 14); $('.ctabs').scrollLeft = 0; $('.ctabs [aria-selected=true]').scrollIntoView({ block: 'nearest', inline: 'center' }); }
  if (a === 'look' && G) document.querySelectorAll('main details').forEach((x, i) => { x.open = od[i]; }); save();
});
document.addEventListener('input', e => {
  const t = e.target, f = t.dataset.f; if (t.dataset.s) { SND.set(t.dataset.s, +t.value); t.previousElementSibling.lastElementChild.textContent = t.value; return; } if (t.id === 'acq') { acq = t.value; $('#acr').innerHTML = fixTh(acaRows()); $('#acn').hidden = !!acq; document.querySelectorAll('#lgs button').forEach(b => b.setAttribute('aria-pressed', !acq && b.dataset.v === acl)); return; } if (!f || !F) return; F[f] = t.value;
  if (f === 'h') $('#ho').textContent = t.value; if (f === 'w') $('#wo').textContent = t.value;
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'cl') { chk.lg = t.value; chk.id = null; chk.msg = ''; } else if (t.id === 'cc') { chk.id = +t.value; chk.msg = ''; } else if (t.id === 'tl') tbl = t.value; else if (!t.dataset.f) return;
  const id = t.id; draw(); if (id && t.tagName === 'SELECT') document.getElementById(id)?.focus({ preventScroll: true }); save();
});
F = newF(0);
function load() { // เปิดเซฟของบัญชีที่ใช้อยู่
  G = ONL.load(); mode = stres = an = lvm = pg = null; tab = 'game'; conf = 0; flash = null; acl = null; acq = '';
  if (G) try { fixSave(); if (G.pend?.k === 'ret') ONL.retired(careerE()); } catch (e) { console.error(e); G = null; }
}
function boot(d) {
  load(); if (d?.G && d.G.v === 1) { G = d.G; fixSave(); }
  if (d?.F) F = d.F; if (d?.tab) tab = d.tab; if (d?.ct) ct = d.ct;
  try { draw(); } catch (e) { console.error(e); G = null; tab = 'game'; pg = null; draw(); }
  ONL.listen(() => { const p = pg; load(); pg = p; draw(1); }, () => { const s = $('#syn'); if (s) s.textContent = ONL.st.sync; }); ONL.start();
}
const hot = window.claude?.hot; hot?.snapshot(() => ({ G, F, tab, ct }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
