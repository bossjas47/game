// แอนิเมชันแบบเฟรมต่อเฟรม: วิ่ง 8 เฟรม เตะ 7 พุ่งเซฟ 6 โหม่ง 7 สไลด์ 6 ฉลอง 8 เสียใจ 5
// ท่า = [เอนตัว, ยกตัว, ขาซ้ายบน, ล่าง, ขาขวาบน, ล่าง, แขนซ้ายบน, ล่าง, แขนขวาบน, ล่าง] องศา 0 ชี้ลง บวกไปด้านหน้า
const PO = {
  std: [[0, 0, -8, -8, 8, 8, -22, -10, 22, 34]], gk: [[6, 2, -20, -4, 20, 4, -78, -128, 78, 128], [8, 4, -26, 0, 26, 0, -70, -120, 70, 120]],
  run: Array.from({ length: 8 }, (_, i) => { const p = i / 8 * Math.PI * 2, L = q => { const s = Math.sin(q), t = 40 * s; return [t, t - 14 - 62 * Math.max(0, Math.cos(q))]; }, s = Math.sin(p); return [12, -2.5 * Math.abs(Math.cos(p)), ...L(p), ...L(p + Math.PI), -44 * s, -44 * s + 62, 44 * s, 44 * s + 62]; }),
  kick: [[8, 0, 26, 5, -25, -62, -30, 30, 30, 90], [2, 0, 12, 5, -45, -98, 50, 92, -60, -30], [-5, 0, 2, 0, -52, -120, 72, 102, -72, -50], [-7, 0, 0, 0, -14, -62, 62, 82, -62, -40], [-9, 0, 0, 0, 28, 28, 42, 62, -52, -30], [-12, -2, -4, -6, 66, 74, -20, 10, 42, 72], [-4, 0, -2, -4, 34, 18, -20, 0, 25, 50]],
  jump: [[16, 7, 42, -32, 46, -26, -42, -20, -42, -10], [0, -9, 0, -12, 6, 0, -122, -102, 122, 102], [-12, -21, -12, -52, 6, -36, -82, -40, 82, 40], [-20, -28, -14, -64, 0, -52, -92, -60, 92, 60], [20, -26, 16, -12, 22, 0, -62, -92, 62, 92], [8, -11, 12, 0, 16, 5, -42, -20, 42, 20], [12, 5, 36, -22, 40, -20, -30, -10, 30, 10]],
  slide: [[14, 1, 36, 10, -30, -70, -40, 20, 40, 100], [-16, 6, 32, -32, 52, 42, -52, -22, 32, 62], [-38, 13, 52, -34, 76, 79, -82, -70, 10, 30], [-52, 17, 56, -34, 86, 89, -104, -92, -32, 0], [-52, 17, 56, -34, 86, 89, -104, -92, -32, 0], [-34, 12, 50, -36, 72, 60, -90, -80, 0, 20]],
  dive: [[12, 7, -30, 20, 34, -16, -60, -110, 60, 110], [6, 0, -24, -10, 10, -10, -120, -150, 120, 150], [0, 0, -12, -26, 8, -8, -160, -170, 160, 170], [0, 0, -8, -20, 6, -4, -172, -176, 168, 176], [0, 0, -10, -14, 4, 0, -174, -178, 170, 178], [0, 0, -16, -40, 6, 4, -168, -170, 164, 172]],
  win: Array.from({ length: 8 }, (_, i) => { const p = i / 8 * Math.PI * 2, h = Math.max(0, Math.sin(p)); return [-4, -15 * h, -14 - 14 * h, -14 - 52 * h, 14 + 12 * h, 14 - 30 * h, -146 - 14 * Math.cos(p), -166, 146 + 14 * Math.cos(p), 166]; }),
  sad: [[6, 0, -8, -8, 8, 8, -22, -10, 22, 34], [14, 1, -10, -8, 10, 6, -10, 20, 14, 30], [22, 3, -8, -14, 14, 2, 10, 90, 20, 100], [26, 4, -6, -18, 18, 0, 34, 160, 44, 168], [28, 5, -6, -20, 20, 0, 40, 170, 50, 174]],
  ref: [[0, 0, -8, -8, 8, 8, -14, -8, 14, 20], [0, 0, -8, -8, 8, 8, -14, -8, 60, 90], [0, 0, -8, -8, 8, 8, -14, -8, 120, 150], [0, 0, -8, -8, 8, 8, -14, -8, 168, 176]],
  fall: [[10, 2, 30, 0, -20, -40, -80, -60, 90, 80], [40, 8, 50, 0, -10, -60, 40, 60, 100, 90], [74, 17, 40, -20, 0, -70, 90, 110, 110, 100], [84, 21, 60, -30, 20, -60, 100, 120, 116, 104], [84, 21, 60, -30, 20, -60, 100, 120, 116, 104]]
};
const D2R = Math.PI / 180, sg = (x, y, a, l) => [x + Math.sin(a * D2R) * l, y + Math.cos(a * D2R) * l], f1 = n => n.toFixed(1);
function manG(o, p) { // o: c เสื้อ d กางเกง sk ผิว hr ผม bo สตั๊ด
  const [ln, dy, a, b, e, f, g, h, i, j] = p, H = -28 + dy, P = (q, w, c, k) => `<path d="M${q.map(z => f1(z[0]) + ' ' + f1(z[1])).join('L')}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"${k ? ' opacity=".82"' : ''}/>`;
  const leg = (x, u, v, k) => { const A = [x, H], B = sg(x, H, u, 14), C = sg(B[0], B[1], v, 14), T = sg(C[0], C[1], v + 88, 5); return P([A, B, C], 6.6, o.sk, k) + P([A, sg(x, H, u, 9)], 8.6, o.d, k) + P([sg(B[0], B[1], v, 5), C], 6.8, o.d === o.c ? '#f3f4ea' : o.c, k) + P([C, T], 5, o.bo || '#17191a', k); };
  const V = (x, y) => { const q = ln * D2R, X = x, Y = y + 28; return [X * Math.cos(q) - Y * Math.sin(q), H + X * Math.sin(q) + Y * Math.cos(q)]; };
  const arm = (x, u, v, k) => { const A = V(x, -51), B = sg(A[0], A[1], u, 11), C = sg(B[0], B[1], v, 10); return P([A, B, C], 5, o.sk, k) + P([A, sg(A[0], A[1], u, 8)], 6.6, o.c, k) + (o.gl ? `<circle cx="${f1(C[0])}" cy="${f1(C[1])}" r="4" fill="#f3f4ea"/>` : ''); };
  return leg(-4, a, b, 1) + arm(-8, g, h, 1) + `<g transform="translate(0 ${f1(H)}) rotate(${f1(ln)})"><path d="M-11 -26Q0 -30 11 -26L8 3H-8Z" fill="${o.c}"/><path d="M3 -28Q8 -28 11 -26L8 3H3Z" fill="#000" opacity=".2"/><rect x="-3" y="-31" width="6" height="6" fill="${o.sk}"/><circle cy="-37" r="8" fill="${o.sk}"/><path d="M-8.4 -36.5A8.4 8.4 0 0 1 8.2 -39Q4 -40 1 -42Q-4 -40 -5 -35Z" fill="${o.hr}"/></g>` + leg(4, e, f) + arm(8, i, j);
}
const POF = (n, f) => PO[n][n === 'run' || n === 'win' || n === 'gk' ? ((f % PO[n].length) + PO[n].length) % PO[n].length : cl(f, 0, PO[n].length - 1)];
function man(x, y, z, o, n, f, x2 = {}) { // วาดหนึ่งเฟรม
  const fl = x2.flip ? -1 : 1; return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(z * fl * 10) / 10} ${z})"><ellipse cx="${f1((x2.dx || 0) + 3)}" cy="1" rx="17" ry="4" fill="#000" opacity=".28"/><g transform="translate(${f1(x2.dx || 0)} ${f1(x2.dy || 0)}) rotate(${f1(x2.rot || 0)})">${manG(o, POF(n, f))}</g></g>`;
}
const DV = [[0, 0, 0], [6, -1, 14], [22, -10, 44], [40, -14, 70], [52, -8, 84], [58, 0, 88]]; // ตำแหน่งพุ่งตัว 6 เฟรม
const keeper = (x, y, z, o, f, dir) => { if (f < 0) return man(x, y, z, o, 'gk', Math.floor(-f / 3)); if (!dir) return man(x, y, z, o, f < 1 ? 'dive' : 'jump', f < 1 ? 0 : Math.min(3, f)); const d = DV[Math.min(5, f)]; return man(x, y, z, o, 'dive', f, { flip: dir < 0, dx: d[0], dy: d[1], rot: d[2] }); };

function fieldBg(cls = '') { // สนามพร้อมคนดูกระโดด 5 เฟรม
  const cs = ['#2c4738', '#36553f', '#7a453b', '#b9b89a'], net = Array.from({ length: 13 }, (_, i) => `M${112 + i * 15} 34V98`).join('') + Array.from({ length: 5 }, (_, i) => `M106 ${42 + i * 13}H294`).join('');
  return `<rect width="400" height="206" fill="#173626"/><rect width="400" height="62" fill="#14271d"/>${[0, 1, 2, 3, 4].map(r => `<g class="crw ${cls}" style="animation-delay:-${r * .37}s">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 12.2 + r * 6) % 402}" cy="${9 + r * 11}" r="3.6" fill="${cs[(i * 3 + r * 2 + (i >> 2)) % 4]}"/>`).join('')}</g>`).join('')}<rect y="64" width="400" height="142" fill="#2a7040"/>${[0, 1, 2].map(i => `<rect y="${88 + i * 44}" width="400" height="22" fill="#2f7a47"/>`).join('')}<path d="${net}" stroke="#fff" stroke-width="1" opacity=".4"/><path d="M106 98V32H294V98" stroke="#fff" stroke-width="5" fill="none"/><path d="M0 98H400M60 98L34 168H366L340 98" stroke="#fff" stroke-width="2.5" fill="none" opacity=".75"/>`;
}
function teamCols() { // สีของตัวละครในฉาก
  const m = CL[G.club], M = G.m, op = M && typeof M.op === 'number' ? CL[M.op] : { c1: '#d8433b', c2: '#ffffff' }, isT = M && M.e.t === 'T', l = lk(G.p.look), sk = SK[l.s][0], hr = l.h === 7 ? sk : HC[l.c][0], a = isT ? { c1: '#f3f4ea', c2: '#1d3327' } : m;
  const oc = ctr(op.c1, a.c1) < 1.5 ? op.c2 : op.c1, od = ctr(op.c1, a.c1) < 1.5 ? op.c1 : op.c2, gk = isGK();
  return { gk, me: gk ? { c: '#f0cf6b', d: '#17130f', sk, hr, bo: l.bo, gl: 1 } : { c: a.c1, d: a.c2, sk, hr, bo: l.bo }, mt: { c: a.c1, d: a.c2, sk: '#cf9668', hr: '#1c140e' }, mt2: { c: a.c1, d: a.c2, sk: '#ecbd93', hr: '#8a5a2b' }, foe: { c: oc, d: od, sk: '#c98f66', hr: '#1c140e' }, foe2: { c: oc, d: od, sk: '#754826', hr: '#17130f' }, kp: { c: '#ff9e5e', d: '#17130f', sk: '#c98f66', hr: '#1c140e', gl: 1 }, ref: { c: '#17191a', d: '#17191a', sk: '#ecbd93', hr: '#8b8f90' } };
}
const mix = (a, b, p) => a + (b - a) * cl(p, 0, 1), pr = (f, a, b) => cl((f - a) / (b - a), 0, 1);
const calmMotion = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

// s: {k ท่า, ok, us ทีมเราได้ประตู, them เสียประตู, d ทิศยิง 0-2, kd ทิศผู้รักษาประตู, card}
function playScene(host, s, done) {
  const K = teamCols(), M = K.me, side = s.d == null ? (R() < .5 ? 0 : 2) : s.d, gx = [134, 200, 266][side], kdir = s.kd == null ? (s.ok ? [1, 1, -1][side] : [-1, 0, 1][side]) : s.kd - 1;
  const goal = s.us || s.them, end = goal ? 'goal' : s.k === 'shoot' || s.k === 'head' ? (s.miss || (kdir !== [-1, 0, 1][side])) ? 'over' : 'save' : 'none';
  const cue = {}, C = (f, n) => { (cue[f] = cue[f] || []).push(n); }; let at, n = 34, hit = 14;
  const shot = (f, h, x0, y0) => { // วิถีบอลหลังโดนเตะ 6 เฟรม
    const p = pr(f, h, h + 6), ty = end === 'over' ? 4 : side === 1 ? 52 : 58, tx = end === 'over' ? gx + (side - 1) * 26 : gx;
    if (end === 'save' && f > h + 6) { const q = pr(f, h + 6, h + 14); return [mix(gx, gx + (side - 1 || 1) * 90, q), mix(70, 128, q) - Math.sin(q * Math.PI) * 26, 5]; }
    if (end === 'goal' && f > h + 6) { const q = pr(f, h + 6, h + 10); return [tx, mix(ty, 92, q), 4.2]; }
    return [mix(x0, tx, p), mix(y0, ty, p) - Math.sin(p * Math.PI) * 16, mix(7, end === 'over' ? 3 : 4.2, p)];
  };
  const after = f => f >= hit + 8, joy = goal ? (s.us ? 'win' : 'sad') : s.ok ? 'win' : 'sad';
  const outcome = (f, x, y, z, base) => after(f) ? man(x, y, z, M, joy, joy === 'win' ? f - hit - 8 : (f - hit - 8) >> 1) : base();
  const kAt = f => keeper(200, 98, .85, K.kp, f - hit - 1, kdir);

  if (s.k === 'shoot') { hit = 13; const pen = s.pen; for (const f of [1, 4, 7]) C(f, 'step'); C(hit, 'kick');
    at = f => { const run = f < 9, x = run ? mix(pen ? 128 : 84, 176, f / 9) : 180, B = f < hit ? [204, 188, 7] : shot(f, hit, 204, 188); return [kAt(f) + (pen ? '' : man(280, 158, 1, K.foe, after(f) ? 'std' : 'run', f, { flip: 1 })), B, outcome(f, x, 198, 1.35, () => man(x, 198, 1.35, M, run ? 'run' : 'kick', run ? f : f - 9))]; }; }
  else if (s.k === 'drib') { hit = 23; n = 42; for (const f of [1, 4, 7, 10, 13, 16]) C(f, 'step'); C(12, 'tackle'); if (goal && s.us) C(hit, 'kick');
    at = f => { const x = f < 12 ? mix(70, 150, f / 12) : f < 19 ? mix(150, 196, (f - 12) / 7) : 200, y = f < 12 ? mix(200, 190, f / 12) : mix(190, 176, (f - 12) / 7), lost = !s.ok && f > 13, sc = s.us && s.ok;
      const B = lost ? [mix(170, 330, pr(f, 13, 26)), mix(186, 150, pr(f, 13, 26)), 6] : f < hit ? [x + 24, y - 9 - (f % 4 === 1 ? 3 : 0), 7] : sc ? shot(f, hit, x + 24, y - 10) : [x + 24, y - 9, 7];
      const foe = lost && f > 18 ? man(mix(190, 310, pr(f, 18, 30)), 166, 1.1, K.foe, 'run', f) : man(f < 9 ? mix(250, 200, f / 9) : mix(200, 176, pr(f, 9, 14)), 172, 1.1, K.foe, f < 9 ? 'run' : 'slide', f < 9 ? f : f - 9, { flip: 1 });
      return [(sc ? kAt(f) : man(200, 98, .85, K.kp, 'gk', f >> 2)) + foe, B, outcome(f, x, y + 4, 1.3, () => lost ? man(x, y + 4, 1.3, M, 'fall', (f - 13) >> 1) : man(x, y + 4, 1.3, M, sc && f >= 19 ? 'kick' : 'run', sc && f >= 19 ? f - 19 : f))]; }; }
  else if (s.k === 'pass') { hit = 20; n = 38; C(9, 'pass'); if (goal && s.us) C(hit, 'kick'); if (!s.ok) C(16, 'tackle');
    at = f => { const p = pr(f, 9, 16), mx = mix(300, 236, pr(f, 0, 15)), my = 150, sc = s.us; let B = f < 9 ? [94, 189, 7] : [mix(94, mx - 14, p), mix(189, my - 6, p) - Math.sin(p * Math.PI) * 26, mix(7, 5.6, p)];
      if (f >= 16) B = !s.ok ? [mix(190, 90, pr(f, 16, 28)), mix(150, 130, pr(f, 16, 28)), 5.5] : sc && f >= hit ? shot(f, hit, mx - 14, my - 6) : [mx - 14, my - 6, 5.6];
      const j = after(f) && s.ok ? 'win' : null, ft = !s.ok && f >= 14;
      return [(sc ? kAt(f) : man(200, 98, .85, K.kp, 'gk', f >> 2)) + man(ft ? mix(190, 100, pr(f, 16, 30)) : mix(150, 186, pr(f, 4, 14)), 152, 1, K.foe, 'run', f, { flip: ft }) + man(mx, my, 1.05, K.mt, j || (f < 15 ? 'run' : sc && s.ok && f >= hit - 4 ? 'kick' : 'std'), j ? f : f < 15 ? f : f - hit + 4, { flip: 1 }), B, outcome(f, 70, 200, 1.35, () => man(70, 200, 1.35, M, f < 14 ? 'kick' : 'std', f - 4))]; }; }
  else if (s.k === 'head') { hit = 14; C(1, 'pass'); C(hit, 'save');
    at = f => { const p = pr(f, 1, hit), B = f < hit ? [mix(20, 214, p), mix(150, 88, p) - Math.sin(p * Math.PI) * 60, 6] : shot(f, hit, 214, 88); return [kAt(f) + man(262, 146, 1.1, K.foe2, 'jump', f - 10, { flip: 1 }) + man(120, 160, 1.05, K.mt, 'std', 0), B, outcome(f, 200, 164, 1.2, () => man(mix(150, 200, pr(f, 0, 9)), 164, 1.2, M, f < 9 ? 'run' : 'jump', f < 9 ? f : f - 9))]; }; }
  else if (s.k === 'tack') { hit = 16; n = 36; for (const f of [1, 4, 7]) C(f, 'step'); C(12, 'tackle'); if (s.them) C(hit + 2, 'kick');
    at = f => { const fx = mix(300, 196, pr(f, 0, 12)), won = s.ok, sx = f < 8 ? mix(60, 130, f / 8) : mix(130, 178, pr(f, 8, 13)); let B = [fx - 20, 172 - (f % 4 === 1 ? 2 : 0), 6.5];
      if (f >= 12) B = won ? [mix(190, 40, pr(f, 12, 24)), mix(176, 190, pr(f, 12, 24)), 7] : s.them ? (f < hit + 2 ? [mix(176, 160, pr(f, 12, hit + 2)), 150, 6] : [mix(160, 152, pr(f, hit + 2, hit + 8)), mix(150, 62, pr(f, hit + 2, hit + 8)), 4.5]) : [mix(176, 120, pr(f, 12, 22)), 140, 6];
      const foe = won && f >= 12 ? man(196, 182, 1.2, K.foe, 'fall', (f - 12) >> 1, { flip: 1 }) : !won && s.them && f >= 14 ? man(178, 158, 1.15, K.foe, after(f) ? 'win' : 'kick', after(f) ? f : f - 14, { flip: 1 }) : man(fx, 180, 1.2, K.foe, 'run', f, { flip: 1 });
      return [(s.them ? keeper(200, 98, .85, K.kp, f - hit - 3, 1) : man(200, 98, .85, K.kp, 'gk', f >> 2)) + foe, B, outcome(f, sx, 192, 1.3, () => man(sx, 192, 1.3, M, f < 8 ? 'run' : 'slide', f < 8 ? f : f - 8))]; }; }
  else if (s.k === 'block') { hit = 12; C(8, 'kick'); C(hit + 1, s.ok ? 'save' : 'net');
    at = f => { const p = pr(f, 8, hit + 1), B = f < 8 ? [232, 178, 7] : f <= hit + 1 ? [mix(232, 214, p), mix(178, 78, p), mix(7, 5, p)] : s.ok ? [mix(214, 340, pr(f, hit + 1, hit + 11)), mix(78, 140, pr(f, hit + 1, hit + 11)) - Math.sin(pr(f, hit + 1, hit + 11) * Math.PI) * 34, 5.5] : [216, mix(62, 92, pr(f, hit + 1, hit + 5)), 4.4]; return [man(130, 112, .85, K.kp, 'fall', 3), B, man(256, 196, 1.3, K.foe, f < 14 ? 'kick' : s.ok ? 'sad' : 'win', f < 14 ? f - 4 : f - 14, { flip: 1 }) + outcome(f, 200, 112, 1.05, () => man(200, 112, 1.05, M, f < 7 ? 'gk' : 'jump', f < 7 ? f >> 1 : f - 7))]; }; }
  else if (s.k === 'keep') { hit = 12; C(1, 'step'); C(4, 'step'); C(hit, 'kick'); if (s.ok) C(hit + 6, 'save');
    const my = s.kd == null ? (s.ok ? side : (side + 1 + ri(0, 1)) % 3) : s.kd, md = my - 1;
    at = f => { const p = pr(f, hit, hit + 6), q = pr(f, hit + 6, hit + 15), wide = s.wide, B = f < hit ? [206, 178, 7] : f <= hit + 6 ? [mix(206, wide ? gx + (side - 1 || 1) * 60 : gx, p), mix(178, 62, p), mix(7, 4.6, p)] : wide ? [gx + (side - 1 || 1) * 80, 40, 4] : s.ok ? [mix(gx, gx + (side - 1 || 1) * 110, q), mix(62, 130, q) - Math.sin(q * Math.PI) * 30, 5] : [gx, mix(62, 92, pr(f, hit + 6, hit + 10)), 4.4]; return ['', B, (after(f) ? man(200, 104, 1.15, M, joy, joy === 'win' ? f : (f - hit - 8) >> 1) : keeper(200, 102, 1.15, M, f - hit - 1, md)) + man(f < 8 ? mix(110, 176, f / 8) : 180, 200, 1.35, K.foe, f < 8 ? 'run' : after(f) ? (s.ok ? 'sad' : 'win') : 'kick', f < 8 ? f : after(f) ? f - hit - 8 : f - 8)]; }; }
  else { hit = 12; n = 28; for (const f of [2, 6, 10]) C(f, 'step'); if (!s.ok) C(11, 'tackle'); // บังบอล/ยื้อจังหวะ
    at = f => { const w = Math.sin(f * .8) * 5, lost = !s.ok && f > 11; return [man(200, 98, .85, K.kp, 'gk', f >> 2) + man(lost ? mix(238, 330, pr(f, 12, 26)) : 238 + w, 186, 1.2, K.foe, 'run', f, { flip: !lost }), lost ? [mix(220, 350, pr(f, 12, 26)), 178, 6.5] : [168 + w, 188, 7], outcome(f, 196 + w, 196, 1.3, () => man(196 + w, 196, 1.3, M, lost ? 'fall' : 'run', lost ? (f - 11) >> 1 : f >> 1, { flip: 1 }))]; }; }

  const rs = hit + 6; if (goal) { C(rs, 'net'); C(rs + 1, s.us ? 'cheer' : 'groan'); } else if (end === 'save') { C(rs, 'save'); C(rs + 1, 'ooh'); } else if (end === 'over') C(rs, 'ooh'); else C(rs, s.lost ? 'groan' : s.ok ? 'clap' : 'ooh'); if (s.k === 'keep' && s.ok) C(rs + 1, 'cheer');
  if (s.card) { C(n + 2, 'card'); n += 14; }
  host.innerHTML = `<svg class="scene" viewBox="0 0 400 206" role="img" aria-label="ภาพเคลื่อนไหวจังหวะสำคัญ">${fieldBg()}<g class="act"></g></svg><button class="skip" type="button">ข้าม</button>`;
  const act = host.querySelector('.act'), cr = host.querySelectorAll('.crw'); let f = 0, id = 0, over = false;
  const show = q => {
    let [bk, B, fr] = at(q), top = '';
    const net = goal && q >= rs && q < rs + 9 ? `<circle cx="${gx}" cy="58" r="${[4, 12, 18, 21, 19, 16, 13, 11, 10][q - rs]}" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>` : '';
    if (goal && q >= rs + 1) { const z = [.4, .85, 1.18, 1.06, .97, 1][Math.min(5, q - rs - 1)]; top = `<g transform="translate(200 84) scale(${z})"><text text-anchor="middle" y="14" font-family="Kanit,sans-serif" font-weight="700" font-size="50" fill="${s.us ? '#f0cf6b' : '#ff8f7d'}" stroke="#0d1913" stroke-width="9" paint-order="stroke" stroke-linejoin="round">${s.us ? 'ประตู!' : 'เสียประตู'}</text></g>`; }
    if (s.card && q >= n - 13) { const j = Math.min(3, (q - n + 13) >> 1); top = ''; fr += `<rect width="400" height="206" fill="#0d1913" opacity=".45"/>` + man(200, 196, 2, K.ref, 'ref', j) + (j === 3 ? `<rect x="203" y="22" width="22" height="31" rx="3" fill="${s.card === 'red' ? '#e0392f' : '#f5d21f'}" stroke="#0d1913" stroke-width="2" transform="rotate(8 214 38)"/>` : ''); }
    act.innerHTML = `${bk}${net}${ballS(f1(B[0]), f1(B[1]), Math.max(2.5, B[2]).toFixed(1))}${fr}${top}`;
    if (goal && q === rs + 1) cr.forEach(c => c.classList.add(s.us ? 'hype' : 'still'));
  };
  const fin = () => { if (over) return; over = true; clearInterval(id); show(n); host.querySelector('.skip')?.remove(); done && done(); };
  host.querySelector('.skip').addEventListener('click', e => { e.stopPropagation(); fin(); });
  if (calmMotion()) { (cue[rs + 1] || []).forEach(x => SND.play(x)); return fin(); }
  show(0); id = setInterval(() => { if (!host.isConnected) { over = true; return clearInterval(id); } f++; if (f > n) return fin(); show(f); (cue[f] || []).forEach(x => SND.play(x)); }, 1000 / (SND.st.sp > 1 ? 20 : 12));
}
// แปลงตัวเลือกในเกมเป็นท่าทาง
function momentScene(M, c, ok, r) {
  const k = { pen: 'shoot', fk: 'shoot', reb: 'shoot', cor: 'head', lin: 'block', blk: 'block', gkp: 'keep', gkr: 'keep', gkf: 'keep', gkc: 'keep', gkl: 'head', gkb: 'pass', hrt: 'hold', prv: 'hold', lead: 'hold' }[M.id];
  let q = k || (['tck', 'int'].includes(M.id) ? 'tack' : r.g ? (c.s === 5 ? 'head' : c.s === 3 || c.s === 0 ? 'drib' : 'shoot') : r.as || r.tg ? 'pass' : { 0: 'drib', 1: 'shoot', 2: 'pass', 3: 'drib', 4: 'hold', 5: 'hold' }[c.s]);
  if (M.id === 'lead' && (r.g || c.s === 1)) q = 'shoot'; if (M.id === 'lead' && c.s === 2) q = 'pass'; if (['pen', 'fk'].includes(M.id) && c.s === 2) q = 'pass'; if (M.id === 'cor' && r.tg) q = 'pass'; if (M.id === 'gkc' && !r.ga) ok = true;
  const us = !!(r.g || r.as || r.tg); if (us && ['tack', 'hold', 'block', 'keep'].includes(q)) q = 'pass'; if (us && q === 'drib' && r.as) q = 'pass';
  return { k: q, ok, us, them: !!r.ga && ['tack', 'block', 'keep'].includes(q), lost: !!r.ga, pen: M.id === 'pen', card: r.red ? 'red' : r.yc ? 'yel' : null, miss: /ข้ามคาน|เฉียด|หลุดกรอบ|อัฒจันทร์|ชนเสา|ห่างเสา|ออกข้าง|ออกไป/.test(r.x) };
}

// ---------- ไฮไลต์ทั้งนัด: เวลา 0–90 นักเตะวิ่ง 8 เฟรม ----------
function playMatch(host, L, done) {
  const N = 50, pc = { c: L.a.c1, d: L.a.c2, sk: '#ecbd93', hr: '#1c140e' }, oc = { c: L.b.c1, d: L.b.c2, sk: '#cf9668', hr: '#17130f' };
  if (ctr(L.a.c1, L.b.c1) < 1.5) { oc.c = L.b.c2; oc.d = L.b.c1; if (ctr(L.a.c1, oc.c) < 1.4) oc.c = lum(L.a.c1) > .4 ? '#17274f' : '#f3f4ea'; }
  const T = Array.from({ length: 10 }, (_, i) => ({ us: i < 5, x: 60 + (i % 5) * 66 + (i < 5 ? 0 : 26), y: 92 + (i * 37 % 5) * 20, p: i * 3, o: i < 5 ? pc : oc })).sort((a, b) => a.y - b.y);
  const cs = [L.a.c1, L.a.c2, '#cf9668', '#ecbd93', '#754826', L.b.c1];
  host.innerHTML = `<svg class="scene" viewBox="0 0 400 190" role="img" aria-label="ไฮไลต์การแข่งขัน"><rect width="400" height="190" fill="#0f1f18"/>${[0, 1, 2, 3].map(r => `<g class="crw" style="animation-delay:-${r * .3}s">${Array.from({ length: 32 }, (_, i) => `<circle cx="${(i * 12.8 + r * 6) % 404}" cy="${9 + r * 12}" r="4.6" fill="${cs[(i * 5 + r * 3 + (i >> 2)) % 6]}"/>`).join('')}</g>`).join('')}<rect y="52" width="400" height="14" fill="${L.a.c1}"/><rect y="66" width="400" height="124" fill="#2f7a47"/>${[0, 1, 2, 3].map(i => `<rect x="${i * 100}" y="66" width="50" height="124" fill="#2a7040"/>`).join('')}<path d="M0 72H400M200 72V190M0 98H34V166H0M400 98H366V166H400" stroke="#fff" stroke-width="2.5" fill="none" opacity=".7"/><ellipse cx="200" cy="132" rx="42" ry="26" stroke="#fff" stroke-width="2.5" fill="none" opacity=".7"/><g class="act"></g></svg><button class="skip" type="button">ข้าม</button>`;
  const act = host.querySelector('.act'), cr = host.querySelectorAll('.crw'); let f = 0, t = 0, hold = 0, sc = [0, 0], over = false, id = 0, go = null, bx = 200, by = 132, tx = 200, ty = 132, dir = 1;
  const q = [...L.goals]; const draw = () => {
    act.innerHTML = T.map((m, i) => { const d = m.us ? 1 : -1, cx = cl(m.x + (bx - 200) * .55 + Math.sin((f + i * 9) * .16) * 16, 12, 388), cy = m.y + Math.sin((f + i * 13) * .12) * 8, vx = cx - (m.lx ?? cx); m.lx = cx; return man(cx, cy, .62, m.o, go ? (go.us === m.us ? 'win' : 'sad') : 'run', go ? (go.us === m.us ? f + i : 3) : f + m.p, { flip: Math.abs(vx) > .4 ? vx < 0 : d < 0 }); }).join('') + ballS(f1(bx), f1(by), 3.6) + (go ? `<g transform="translate(200 104) scale(${[.4, .9, 1.16, 1.04, 1][Math.min(4, 14 - hold)]})"><text text-anchor="middle" font-family="Kanit,sans-serif" font-weight="700" font-size="40" fill="${go.us ? '#f0cf6b' : '#ff8f7d'}" stroke="#0d1913" stroke-width="8" paint-order="stroke" stroke-linejoin="round">${go.me ? 'คุณยิงได้!' : go.as ? 'คุณแอสซิสต์!' : go.us ? 'ประตู!' : 'เสียประตู'}</text></g>` : '');
    L.on(Math.min(90, Math.round(t)), sc, go);
  };
  const fin = () => { if (over) return; over = true; clearInterval(id); go = null; sc = [L.gf, L.ga]; t = 90; draw(); host.querySelector('.skip')?.remove(); SND.play('end'); done(); };
  host.querySelector('.skip').addEventListener('click', e => { e.stopPropagation(); fin(); });
  if (calmMotion()) return fin();
  SND.play('whistle'); draw();
  id = setInterval(() => {
    if (!host.isConnected) { over = true; return clearInterval(id); } f++;
    if (hold) { if (!--hold) { go = null; tx = 200; ty = 132; cr.forEach(c => c.classList.remove('hype')); } }
    else { t += 90 / N; if (f % 6 === 0) { const g = q[0], near = g && g.m - t < 12; dir = near ? (g.us ? 1 : -1) : R() < .5 ? 1 : -1; tx = near ? (g.us ? 392 : 8) : 200 + dir * ri(20, 130); ty = near ? 132 : ri(94, 172); if (R() < .6) SND.play('pass'); } if (q[0] && t >= q[0].m) { go = q.shift(); go.us ? sc[0]++ : sc[1]++; bx = go.us ? 394 : 6; by = 132; hold = 14; SND.play('kick'); SND.play('net', .05); SND.play(go.us ? 'cheer' : 'groan', .1); if (go.us) cr.forEach(c => c.classList.add('hype')); } }
    bx += (tx - bx) * .28; by += (ty - by) * .28; draw(); if (t >= 90 && !hold) fin();
  }, 1000 / (SND.st.sp > 1 ? 20 : 12));
}
