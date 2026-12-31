// สถานีทดสอบฝีเท้า: เล่นด้วยมือจริง คะแนน 0–100
const STD = {
  spr: { n: 'สปรินต์ 30 เมตร', d: 'วัดความเร็วต้นและความเร็วปลาย', how: 'กดปุ่มเท้าซ้ายกับเท้าขวาสลับกันให้เร็วที่สุด กดข้างเดิมซ้ำจะสะดุด' },
  sho: { n: 'ยิงเข้าเป้า', d: 'วัดความแม่นและการเลือกมุม', how: 'มี 4 ลูก แตะครั้งแรกล็อกทิศซ้ายขวา แตะอีกครั้งล็อกความสูง ให้ตรงวงเป้ามากที่สุด' },
  pas: { n: 'จ่ายทะลุช่อง', d: 'วัดน้ำหนักบอลและจังหวะ', how: 'มี 5 ลูก กดจ่ายให้บอลไปถึงวงกลมพร้อมกับเพื่อนที่กำลังวิ่งเข้าหาวง' },
  dri: { n: 'เลี้ยงหลบ', d: 'วัดความคล่องและการคุมบอล', how: 'กดซ้ายหรือขวาเพื่อเปลี่ยนช่อง หลบกรวยกับกองหลังให้ครบ 14 ด่าน ยิ่งนานยิ่งเร็ว' },
  def: { n: 'ดวลหนึ่งต่อหนึ่ง', d: 'วัดปฏิกิริยาและความใจเย็น', how: 'มี 6 ยก รอจนกองหน้าไปจริง ๆ แล้วกดทางนั้นให้ไว เขาจะหลอกก่อน ถ้ากดตอนหลอกจะโดนผ่าน' },
  sav: { n: 'เซฟลูกยิง', d: 'วัดปฏิกิริยาหน้าปากประตู', how: 'มี 7 ลูก แตะจุดที่บอลกำลังพุ่งไปให้ไวที่สุดก่อนเข้าประตู' },
  mat: { n: 'เกมทดสอบ 11 ต่อ 11', d: 'วัดการอ่านเกม', how: 'มี 3 สถานการณ์ ดูตำแหน่งบนกระดานแล้วเลือกทางที่ดีที่สุดใน 12 วินาที' }
};
// กระดานเกม: พิกัด 0–100 บุกขึ้นด้านบน me คุณ, m เพื่อน, f คู่แข่ง, b บอล, z ที่ว่าง
const BRD = [
  { p: ['ST', 'W', 'AM'], t: 'คุณได้บอล มีคู่แข่งรุมสองคน แบ็กขวาเติมขึ้นมาว่าง', me: [48, 42], b: [50, 40], m: [[82, 30], [30, 60], [55, 70]], f: [[42, 32], [56, 33], [50, 14]], z: [84, 20], o: [['ไหลให้แบ็กที่เติมทางขวา', 100], ['ฝืนเลี้ยงฝ่าสองคน', 20], ['ยิงไกลทันที', 30]] },
  { p: ['ST', 'W', 'AM'], t: 'แนวรับเขาดันสูง มีที่ว่างข้างหลัง เพื่อนกองกลางกำลังเงยหน้าจะจ่าย', me: [55, 46], b: [48, 70], m: [[46, 72], [20, 50]], f: [[38, 40], [52, 40], [66, 40], [50, 6]], z: [60, 22], o: [['สอดหลังแนวรับตอนเพื่อนง้างเท้า', 100], ['ถอยลงมารับบอลสั้น', 50], ['ขึ้นไปยืนรอหลังแนวรับเลย', 0]] },
  { p: ['ST', 'W', 'AM'], t: 'ทีมเสียบอลในแดนเขา เซ็นเตอร์เขากำลังตั้งเกม', me: [50, 34], b: [46, 20], m: [[26, 40], [74, 40], [50, 58]], f: [[44, 18], [66, 20], [64, 46]], z: [50, 28], o: [['เพรสทันที ปิดทางจ่ายตรงกลาง', 100], ['ถอยกลับเข้ารูปเกม', 60], ['ยืนรอที่เดิมให้เพื่อนไปแย่ง', 10]] },
  { p: ['CM', 'AM'], t: 'คุณกำลังจะรับบอลโดยหันหลัง คู่แข่งวิ่งเข้ามากดจากทางซ้าย', me: [50, 52], b: [50, 74], m: [[50, 78], [80, 48], [20, 30]], f: [[34, 48], [50, 26]], z: [66, 46], o: [['เปิดตัวพลิกออกทางขวา', 100], ['จ่ายคืนหลังจังหวะเดียว', 65], ['พลิกออกทางซ้าย', 5]] },
  { p: ['CM', 'AM', 'FB'], t: 'ฝั่งซ้ายคนแน่น ปีกขวายืนโล่งคนเดียว', me: [34, 54], b: [36, 52], m: [[88, 30], [22, 40], [40, 72]], f: [[24, 34], [36, 38], [46, 46], [60, 28]], z: [88, 22], o: [['เปลี่ยนแกนยาวไปทางขวา', 100], ['ต่อบอลสั้นฝั่งเดิม', 40], ['เลี้ยงเข้ากลางวง', 10]] },
  { p: ['CM', 'FB', 'CB'], t: 'เซ็นเตอร์เติมขึ้นไปหมด โดนสวนกลับ คุณเจอคนมีบอลคนเดียว', me: [50, 66], b: [50, 48], m: [[30, 34], [72, 34], [50, 95]], f: [[50, 45], [80, 48]], z: [50, 78], o: [['ถอยถ่วงเวลาให้เพื่อนกลับมาทัน', 100], ['พุ่งเสียบทันที', 25], ['วิ่งกลับไปยืนรอในเขตโทษ', 45]] },
  { p: ['CB', 'FB', 'CM'], t: 'เขามาสองคน คุณรับอยู่คนเดียว', me: [50, 72], b: [38, 54], m: [[50, 95]], f: [[36, 51], [66, 54]], z: [51, 66], o: [['ถอยอยู่ตรงกลาง บังทางจ่าย', 100], ['พุ่งเข้าหาคนมีบอล', 20], ['ไปประกบคนไม่มีบอล', 40]] },
  { p: ['CB', 'FB'], t: 'ปีกตัวเร็วหันหน้าเข้าหา ข้างหลังคุณเป็นที่ว่างกว้าง', me: [76, 66], b: [78, 52], m: [[52, 74], [50, 95]], f: [[80, 49], [50, 52]], z: [82, 86], o: [['เว้นระยะแล้วบีบออกริมเส้น', 100], ['เข้าประชิดทันที', 25], ['เปิดด้านในให้เขาตัดเข้ากลาง', 15]] },
  { p: ['CB', 'FB'], t: 'กองกลางเขาโดนเพรสจนก้มหน้า กองหน้าเขาขอบอลหลังแนวรับ', me: [42, 70], b: [50, 44], m: [[24, 70], [60, 70], [78, 70], [54, 50]], f: [[50, 41], [50, 64]], z: [50, 58], o: [['ดันไลน์ขึ้นพร้อมกันทั้งแผง', 100], ['ถอยลงลึก', 40], ['ดันขึ้นไปคนเดียว', 5]] },
  { p: ['GK'], t: 'บอลยาวข้ามแนวรับ คุณถึงบอลก่อนกองหน้าแน่ ๆ', me: [50, 92], b: [54, 68], m: [[40, 56], [64, 56]], f: [[58, 52]], z: [54, 76], o: [['ออกมาเคลียร์เด็ดขาด', 100], ['รอรับในกรอบ', 35], ['ออกมาครึ่งทางแล้วหยุดดู', 0]] },
  { p: ['GK'], t: 'เพื่อนส่งคืนหลัง โดนเพรสจากทางขวา แบ็กซ้ายว่าง', me: [50, 92], b: [52, 86], m: [[14, 70], [66, 74], [50, 50]], f: [[64, 82], [70, 68]], z: [14, 62], o: [['เปิดออกแบ็กซ้าย', 100], ['หวดยาวขึ้นหน้า', 60], ['แตะหลบกองหน้า', 10]] },
  { p: ['GK'], t: 'ลูกครอสลอยเข้ากรอบหกหลา คนยืนเบียดกันแน่น', me: [50, 94], b: [66, 74], m: [[44, 84], [58, 86], [36, 82]], f: [[48, 82], [54, 84], [62, 82]], z: [28, 74], o: [['ออกมาชกออกด้านข้าง', 100], ['กระโดดรับกลางวง', 45], ['ยืนรอบนเส้น', 30]] },
  { p: ['ST', 'W', 'AM', 'CM', 'GK'], t: 'นำอยู่หนึ่งลูก เหลือสามนาที คุณได้บอลที่มุมธง', me: [90, 12], b: [92, 9], m: [[70, 34], [50, 50]], f: [[82, 16], [60, 14], [50, 20]], z: [96, 5], o: [['บังบอลถ่วงเวลาที่มุมธง', 100], ['เปิดเข้ากลางให้คนเดียว', 35], ['ยิงมุมแคบ', 15]] }
];
let mini = null;
function startMini(host, key, practice, done) { // host: กล่องเล่น, done(คะแนน)
  const me = lk(G.p.look), kit = myKit(me), sk = SK[me.s][0], hr = me.h === 7 ? sk : HC[me.c][0], att = G.p.a[STA[key]] ?? 58, ed = cl((att - 58) / 40, -.3, .5); // ค่าพลังช่วยเล็กน้อย
  const club = CL[G.tl.id], tok = mini = { off: [] }, live = () => mini === tok && host.isConnected;
  const loop = f => { let a = performance.now(), z = a; const s = a, g = t => { if (!live()) return; const d = Math.min(.05, (t - z) / 1000); z = t; if (f(d, (t - s) / 1000) !== false) requestAnimationFrame(g); }; requestAnimationFrame(g); };
  const wait = (ms, f) => setTimeout(() => live() && f(), ms), $ = s => host.querySelector(s), mv = (el, x, y, z = 1, r = 0) => el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r}) scale(${z})`);
  const press = (el, f) => el.addEventListener('pointerdown', e => { e.preventDefault(); f(e); });
  const kd = f => { const h = e => { if (!live()) return document.removeEventListener('keydown', h); if (!e.repeat && f(e.key)) e.preventDefault(); }; document.addEventListener('keydown', h); };
  const shell = (svg, btn, h = 300) => { host.innerHTML = `<svg class="pit" viewBox="0 0 360 ${h}">${svg}</svg><p class="hud num"><span id="hudl"></span><span id="hudr"></span></p>${btn}`; };
  const hud = (l, r) => { $('#hudl').textContent = l; if (r != null) $('#hudr').textContent = r; };
  const end = s => { s = Math.round(cl(s, 0, 100)); SND.play(s >= 55 ? 'cheer' : s >= 25 ? 'clap' : 'ooh'); wait(650, () => { mini = null; done(s); }); };
  const grass = (y, h, n = 5) => `<rect y="${y}" width="360" height="${h}" fill="#2a7040"/>` + Array.from({ length: n }, (_, i) => `<rect y="${y + i * h / n}" width="360" height="${h / n / 2}" fill="#2f7a47"/>`).join('');
  const two = (a, b) => `<div class="two pads"><button id="pa">${a}</button><button id="pb">${b}</button></div>`;
  const pose = (sel, n, f, o) => { const g = host.querySelector(sel + ' .mn'); if (g) g.innerHTML = manG(o, POF(n, f)); }, MEC = { c: me.k1, d: me.sh, sk, hr, bo: me.bo };
  const good = s => s >= 80 ? 'เยี่ยม!' : s >= 55 ? 'ดี' : s >= 25 ? 'พอใช้' : 'พลาด';

  if (key === 'spr') {
    const post = Array.from({ length: 14 }, (_, i) => `<path d="M${i * 60} 168V146" stroke="#f3f4ea" stroke-width="3"/><text x="${i * 60 + 5}" y="160" font-size="13" fill="#f3f4ea" font-family="Kanit,sans-serif">${i <= 10 ? i * 3 + ' ม.' : ''}</text>`).join('');
    shell(`<rect width="360" height="150" fill="#2b4f6e"/><g id="far">${Array.from({ length: 16 }, (_, i) => `<circle cx="${i * 52}" cy="${122 - i % 3 * 7}" r="30" fill="${i % 2 ? '#245437' : '#2c6343'}"/>`).join('')}</g><rect y="132" width="360" height="22" fill="${club.c1}"/><rect y="150" width="360" height="4" fill="${club.c2}"/><rect y="154" width="360" height="146" fill="#a9503a"/><path d="M0 200H360M0 270H360" stroke="#f3f4ea" stroke-width="3"/><g id="trk">${post}<path d="M600 156V300" stroke="#f3f4ea" stroke-width="10" stroke-dasharray="10 10"/></g>
<g id="run" transform="translate(120 252)"><ellipse cx="0" cy="4" rx="26" ry="5" opacity=".3"/><g id="lb"><path d="M0 -44L4 -22L-4 0" stroke="${SK[me.s][1]}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-6 0H9" stroke="${me.bo}" stroke-width="7" stroke-linecap="round"/></g><g id="lf"><path d="M0 -44L4 -22L-4 0" stroke="${sk}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-6 0H9" stroke="${me.bo}" stroke-width="7" stroke-linecap="round"/></g><path d="M-9 -50H10L8 -34H-9Z" fill="${me.sh}"/><path d="M-8 -86Q4 -92 13 -84L10 -48H-9Z" fill="${me.k1}"/><path d="M-8 -86L-1 -88L-2 -48H-9Z" fill="${me.k2}"/><g id="ar"><path d="M4 -80L-8 -62L6 -54" stroke="${sk}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g><circle cx="7" cy="-101" r="13" fill="${sk}"/><path d="M-7 -101A14 14 0 0 1 17 -111Q8 -106 2 -106Q-2 -100 -3 -94Q-7 -96 -7 -101Z" fill="${hr}"/></g>`, two('เท้าซ้าย', 'เท้าขวา'));
    let v = 0, x = 0, last = null, ph = 0, go = false, t0 = 0, fin = false; hud('เข้าที่…', '0.00 วิ');
    const tap = s => { if (!go || fin) return; SND.play('step'); if (s === last) { SND.play('bad'); v *= .55; hud('สะดุด! สลับเท้า'); } else { v += .92 + ed * .12; hud('วิ่ง!'); } last = s; };
    press($('#pa'), () => tap(0)); press($('#pb'), () => tap(1)); kd(k => k === 'ArrowLeft' || k === 'a' ? (tap(0), 1) : k === 'ArrowRight' || k === 'l' ? (tap(1), 1) : 0);
    SND.play('beep'); wait(900, () => { hud('ระวัง…'); SND.play('beep'); }); wait(1700 + R() * 700, () => {
      go = true; hud('ไป!'); SND.play('go'); loop((d, t) => {
        t0 = t; v *= Math.exp(-d); x += v * d; ph += v * d * 2.1;
        mv($('#trk'), 120 - x * 20, 0); mv($('#far'), -x * 5, 0); const a = Math.sin(ph) * Math.min(42, v * 9); mv($('#lf'), 0, -44, 1, a); mv($('#lb'), 0, -44, 1, -a); $('#lf').firstChild.setAttribute('d', 'M0 0L4 22L-4 44'); $('#lb').firstChild.setAttribute('d', 'M0 0L4 22L-4 44'); $('#lf').lastChild.setAttribute('d', 'M-6 44H9'); $('#lb').lastChild.setAttribute('d', 'M-6 44H9'); mv($('#run'), 120, 252 - Math.abs(Math.cos(ph)) * Math.min(5, v), 1, Math.min(8, v)); hud($('#hudl').textContent, t.toFixed(2) + ' วิ');
        if (x >= 30 || t > 12) { fin = true; const s = x >= 30 ? lerp([[3.9, 100], [4.5, 86], [5.2, 70], [6.2, 48], [8, 22], [11, 4]], t) : 0; hud(x >= 30 ? good(s) : 'หมดเวลา', t.toFixed(2) + ' วิ'); end(s); return false; }
      });
    });
  }

  if (key === 'sho') {
    const gx = [46, 314], gy = [46, 164];
    shell(`<rect width="360" height="176" fill="#14271d"/>${Array.from({ length: 80 }, (_, i) => `<circle cx="${i * 41.3 % 360}" cy="${8 + i % 4 * 10}" r="3.2" fill="${['#2c4738', '#7a453b', '#b9b89a'][i % 3]}"/>`).join('')}${grass(166, 134, 4)}<path d="${Array.from({ length: 18 }, (_, i) => `M${46 + i * 15.8} 46V166`).join('')}${Array.from({ length: 8 }, (_, i) => `M46 ${46 + i * 16}H314`).join('')}" stroke="#fff" opacity=".35"/><path d="M43 168V42H317V168" stroke="#fff" stroke-width="7" fill="none"/><g id="tg"><circle r="21" fill="none" stroke="#d8433b" stroke-width="6"/><circle r="9" fill="#d8433b"/></g>${fig(180, 172, 1.35, '#f0cf6b', '#17130f', 'gk', '#c98f66', '#1c140e', 'kp')}<path id="lx" d="M0 40V172" stroke="#f0cf6b" stroke-width="4"/><path id="ly" d="M40 0H320" stroke="#f0cf6b" stroke-width="4" opacity="0"/>${ballS(180, 262, 13, 'bl')}`, `<button class="pri bigb" id="pa">ล็อกทิศ</button>`);
    let n = 0, sum = 0, st = 0, x = 180, y = 100, T = [0, 0], sp = 1;
    const next = () => { if (n >= 4) { hud('ครบ 4 ลูก'); return end(sum / 4); } T = [pick([78, 100, 260, 282]), pick([72, 88, 138])]; mv($('#tg'), T[0], T[1]); mv($('#bl'), 180, 262); mv($('#kp'), 180, 172, 1.35); pose('#kp', 'gk', 0, { c: '#f0cf6b', d: '#17130f', sk: '#c98f66', hr: '#1c140e', gl: 1 }); st = 1; sp = 1.5 + n * .28 - ed * .5; $('#lx').setAttribute('opacity', 1); $('#ly').setAttribute('opacity', 0); $('#pa').textContent = 'ล็อกทิศ'; hud(`ลูกที่ ${n + 1}/4`, n ? Math.round(sum / n) + ' คะแนน' : ''); };
    const tap = () => { SND.play('tick'); if (st === 1) { st = 2; $('#ly').setAttribute('opacity', 1); $('#pa').textContent = 'ยิง!'; } else if (st === 2) { st = 3; $('#lx').setAttribute('opacity', 0); $('#ly').setAttribute('opacity', 0); shoot(); } };
    const shoot = () => {
      const er = (1 - ed) * 7, bx = x + nrm() * er, by = y + nrm() * er, kx = 180 + (R() < .5 ? -1 : 1) * 42, dd = Math.hypot(bx - T[0], by - T[1]), kf = kx > 180 ? 1 : -1, sv = Math.abs(bx - kx) < 26 && by > 92;
      SND.play('kick'); loop((d, t) => { const p = Math.min(1, t / .42), fr = Math.min(5, Math.floor(p * 6)); pose('#kp', 'dive', fr, { c: '#f0cf6b', d: '#17130f', sk: '#c98f66', hr: '#1c140e', gl: 1 }); mv($('#bl'), 180 + (bx - 180) * p, 262 + (by - 262) * p - Math.sin(p * Math.PI) * 14, 1 - p * .45); mv($('#kp'), 180 + (kx - 180) * p, 172, 1.35, (kx - 180) * p * .5); if (p >= 1) { SND.play(sv ? 'save' : 'net'); SND.play(sv ? 'ooh' : 'clap', .05); const s = sv ? 0 : lerp([[8, 100], [22, 85], [45, 50], [80, 20], [130, 5]], dd); sum += s; n++; hud(sv ? 'ผู้รักษาประตูเซฟได้' : good(s), '+' + Math.round(s)); wait(900, next); return false; } });
    };
    press($('#pa'), tap); press($('.pit'), tap); kd(k => k === ' ' || k === 'Enter' ? (tap(), 1) : 0); next();
    loop((d, t) => { if (st === 1) { x = 180 + Math.sin(t * 2.1 * sp) * 136; $('#lx').setAttribute('d', `M${x} 40V172`); } if (st === 2) { y = 107 + Math.sin(t * 2.6 * sp) * 58; $('#ly').setAttribute('d', `M40 ${y}H320`); } return n < 4 || st !== 0; });
  }

  if (key === 'pas') {
    shell(`${grass(0, 300, 6)}<path d="M0 70H360M20 0V300M340 0V300" stroke="#fff" stroke-width="2.5" opacity=".6"/><path id="ln" d="M180 262L180 90" stroke="#fff" stroke-dasharray="4 8" stroke-width="3" opacity=".5"/><circle id="zn" r="25" fill="${club.c1}" fill-opacity=".35" stroke="#fff" stroke-width="3"/>${fig(66, 186, 1, '#d8433b', '#17191a', '', '#ecbd93', '#8a5a2b', 'd1')}${fig(296, 190, 1, '#d8433b', '#17191a', '', '#643f29', '#17130f', 'd2')}${fig(0, 0, 1.05, '#f3f4ea', '#17274f', '', '#99653f', '#17130f', 'mt')}${fig(164, 292, 1.35, me.k1, me.sh, '', sk, hr)}${ballS(186, 276, 8, 'bl')}`, `<button class="pri bigb" id="pa">จ่าย!</button>`);
    let n = 0, sum = 0, st = 0, z = [0, 0], sx = 0, dur = 0, el = 0, fl = 0; const FT = .55;
    const next = () => { if (n >= 5) { hud('ครบ 5 ลูก'); return end(sum / 5); } z = [ri(90, 270), ri(80, 120)]; sx = R() < .5 ? -30 : 390; dur = rnd(1.5, 2.5) - n * .1; el = -rnd(.2, .9); st = 1; mv($('#zn'), z[0], z[1]); mv($('#bl'), 186, 276); mv($('#mt'), sx, z[1] + 8, 1.05); $('#ln').setAttribute('d', `M186 270L${z[0]} ${z[1]}`); hud(`ลูกที่ ${n + 1}/5`, n ? Math.round(sum / n) + ' คะแนน' : ''); };
    const res = (d, tx) => { st = 0; const s = d == null ? 0 : lerp([[.05 + ed * .04, 100], [.14 + ed * .05, 78], [.28, 40], [.5, 8], [.7, 0]], Math.abs(d)); SND.play(s >= 78 ? 'good' : s >= 30 ? 'tap' : 'bad'); sum += s; n++; hud(tx || (s >= 78 ? good(s) : d > 0 ? 'ช้าไป เพื่อนเลยไปแล้ว' : 'เร็วไป เพื่อนยังมาไม่ถึง'), '+' + Math.round(s)); wait(850, next); };
    const tap = () => { if (st === 1) { st = 2; fl = 0; SND.play('pass'); } };
    press($('#pa'), tap); press($('.pit'), tap); kd(k => k === ' ' || k === 'Enter' ? (tap(), 1) : 0); next();
    loop(d => {
      if (st) { el += d; const p = el / dur, x = p < 0 ? sx : sx + (z[0] - sx) * p; mv($('#mt'), x, z[1] + 8, 1.05); pose('#mt', 'run', Math.floor(el * 13 + 20), { c: '#f3f4ea', d: '#17274f', sk: '#99653f', hr: '#17130f' }); { const q = $('#mt .mn'); q.setAttribute('transform', sx > 0 ? 'scale(-1 1)' : ''); } if (st === 1 && p > 1.35) res(null, 'ไม่ได้จ่าย'); }
      if (st === 2) { fl += d; const p = Math.min(1, fl / FT); mv($('#bl'), 186 + (z[0] - 186) * p, 276 + (z[1] - 276) * p, 1 - p * .2); if (p >= 1) res(el - dur); }
      return n < 5 || st !== 0;
    });
  }

  if (key === 'dri') {
    const LX = [100, 180, 260];
    shell(`${grass(0, 300, 6)}<path d="M60 0V300M300 0V300" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M140 0V300M220 0V300" stroke="#fff" stroke-dasharray="6 14" stroke-width="2" opacity=".35"/><g id="ob"></g><g id="me" transform="translate(180 272)">${fig(0, 0, 1.25, me.k1, me.sh, '', sk, hr)}${ballS(17, -6, 7)}</g>`, two('◀ ซ้าย', 'ขวา ▶'));
    let ln = 1, x = 180, rows = 0, hit = 0, y = -30, free = 1, pr = 1, fr = 0, on = true; const N = 14;
    const cone = (x, i) => i % 2 ? fig(x, 0, 1, '#d8433b', '#17191a', '', '#cf9668') : `<g transform="translate(${x} 0)"><ellipse cy="1" rx="18" ry="4" opacity=".3"/><path d="M-15 0L-4 -34H4L15 0Z" fill="#f58113"/><path d="M-10 -14H10L7 -23H-7Z" fill="#fff"/></g>`;
    const row = () => { pr = free; do free = ri(0, 2); while (rows > 8 && Math.abs(free - pr) > 1 && R() < .4); const two = rows > 2 || R() < .5, a = [0, 1, 2].filter(i => i !== free); if (!two) a.splice(ri(0, 1), 1); row.a = a; $('#ob').innerHTML = a.map(i => cone(LX[i], rows + i)).join(''); y = -6; };
    const go = d => { SND.play('step'); if (on) ln = cl(ln + d, 0, 2); };
    press($('#pa'), () => go(-1)); press($('#pb'), () => go(1)); kd(k => k === 'ArrowLeft' ? (go(-1), 1) : k === 'ArrowRight' ? (go(1), 1) : 0); row(); hud('เริ่ม!', `0/${N}`);
    loop((d, t) => {
      const sp = 205 + rows * 24 - ed * 40; y += sp * d; x += (LX[ln] - x) * Math.min(1, d * (15 + ed * 6)); mv($('#ob'), 0, y); fr = Math.max(0, fr - d); $('#me').setAttribute('opacity', fr > 0 && Math.floor(t * 14) % 2 ? .35 : 1); mv($('#me'), x, 272); pose('#me', 'run', Math.floor(t * 14), MEC);
      if (!row.done && y > 252 && y < 290 && row.a.some(i => Math.abs(LX[i] - x) < 34)) { hit++; row.done = 1; fr = .7; hud('โดนแย่ง!'); SND.play('tackle'); }
      if (y > 318) { if (!row.done) { hud('ผ่าน'); SND.play('tick'); } row.done = 0; rows++; hud($('#hudl').textContent, `${rows - hit}/${N}`); if (rows >= N) { on = false; const s = lerp([[0, 0], [5, 12], [8, 38], [11, 68], [13, 90], [14, 100]], N - hit); hud(good(s)); end(s); return false; } row(); }
    });
  }

  if (key === 'def') {
    shell(`${grass(0, 300, 5)}<path d="M40 300V196H320V300M0 60H360" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>${fig(180, 118, 1.5, '#d8433b', '#17191a', '', '#cf9668', '#17130f', 'fw')}${ballS(180, 126, 9, 'bl')}<g id="me">${fig(0, 0, 1.6, me.k1, me.sh, 'gk', sk, hr)}</g>`, two('◀ ซ้าย', 'ขวา ▶'));
    let n = 0, sum = 0, st = 0, dir = 1, el = 0, at = 0, fk = [], sl = 0, mx = 0; mv($('#me'), 180, 214, 1);
    const next = () => { if (n >= 6) { hud('จบการดวล'); return end(sum / 6); } st = 1; el = 0; sl = 0; mx = 0; dir = R() < .5 ? -1 : 1; at = rnd(1.1, 2.8); fk = []; for (let q = .5; q < at - .45; q += rnd(.5, .8)) if (R() < .6) fk.push([q, R() < .5 ? -1 : 1]); hud(`ยกที่ ${n + 1}/6 รอดูให้แน่`, n ? Math.round(sum / n) + ' คะแนน' : ''); };
    const res = (s, t) => { SND.play(s >= 45 ? 'tackle' : 'ooh'); sum += s; n++; st = 3; hud(t, '+' + Math.round(s)); wait(950, next); };
    const tap = d => { if (st !== 1 && st !== 2) return; sl = d; if (st === 1) return res(0, 'โดนหลอก!'); if (d !== dir) return res(0, 'ผิดทาง'); const rt = el - at; res(lerp([[.28 + ed * .08, 100], [.42 + ed * .08, 80], [.6, 45], [.85, 15], [1, 5]], rt), `แย่งได้ ${rt.toFixed(2)} วิ`); };
    press($('#pa'), () => tap(-1)); press($('#pb'), () => tap(1)); kd(k => k === 'ArrowLeft' ? (tap(-1), 1) : k === 'ArrowRight' ? (tap(1), 1) : 0); next();
    loop(d => {
      el += d; let f = 0, b = 0; if (st === 1) { const q = fk.find(q => el >= q[0] && el < q[0] + .3); if (q) f = q[1] * Math.sin((el - q[0]) / .3 * Math.PI) * 13; b = f * .3; if (el >= at) st = 2; }
      if (st >= 2) { const p = Math.min(1, (el - at) / .75); if (el >= at) f = b = dir * p * 120; if (st === 2 && el - at > 1) res(0, 'หลุดไปแล้ว'); }
      mx += (sl * 105 - mx) * Math.min(1, d * 12); const yy = st >= 2 && el >= at ? Math.min(70, (el - at) * 80) : 0; pose('#fw', 'run', Math.floor(el * 9), { c: '#d8433b', d: '#17191a', sk: '#cf9668', hr: '#17130f' }); mv($('#fw'), 180 + f, 118 + yy, 1.5, f * .12); mv($('#bl'), 180 + f + b * .12, 126 + yy); mv($('#me'), 180 + mx, 214, 1, sl * Math.min(38, Math.abs(mx) * .4)); return n < 6 || st !== 0;
    });
  }

  if (key === 'sav') {
    const Z = [[78, 84], [180, 72], [282, 84], [78, 196], [180, 206], [282, 196]];
    shell(`<rect width="360" height="300" fill="#14271d"/>${grass(222, 78, 3)}<path d="${Array.from({ length: 21 }, (_, i) => `M${20 + i * 16} 34V236`).join('')}${Array.from({ length: 13 }, (_, i) => `M20 ${36 + i * 16.5}H340`).join('')}" stroke="#fff" opacity=".22"/><path d="M18 240V32H342V240" stroke="#fff" stroke-width="8" fill="none"/>${Z.map((z, i) => `<circle class="zn" data-i="${i}" cx="${z[0]}" cy="${z[1]}" r="45" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>`).join('')}<g id="me">${fig(0, 0, 1.9, '#f0cf6b', me.sh, 'gk', sk, hr)}</g>${ballS(180, 286, 5, 'bl')}`, '');
    let n = 0, sum = 0, st = 0, el = 0, at = 0, k = 0, from = 180, FT = 1, dv = null; mv($('#me'), 180, 232);
    const next = () => { if (n >= 7) { hud('ครบ 7 ลูก'); return end(sum / 7); } st = 1; el = 0; at = rnd(.7, 1.7); k = ri(0, 5); from = ri(100, 260); FT = 1.02 - n * .055 + ed * .15; dv = null; mv($('#bl'), from, 288, 1); hud(`ลูกที่ ${n + 1}/7`, n ? Math.round(sum / n) + ' คะแนน' : ''); };
    const res = (s, t) => { SND.play(s >= 30 ? 'save' : 'net'); SND.play(s >= 30 ? 'clap' : 'ooh', .06); sum += s; n++; st = 3; hud(t, '+' + Math.round(s)); wait(800, next); };
    const tap = i => { if (st !== 1 && st !== 2) return; dv = Z[i]; if (st === 1) return res(0, 'พุ่งก่อนเขายิง'); if (i !== k) return res(Math.floor(i / 3) === Math.floor(k / 3) || i % 3 === k % 3 ? 12 : 0, 'คนละมุม'); const f = (el - at) / FT; res(lerp([[.38, 100], [.6, 80], [.85, 52], [1, 35]], f), 'เซฟ!'); };
    host.querySelectorAll('.zn').forEach(z => press(z, () => tap(+z.dataset.i))); next();
    loop(d => { el += d; if (st === 1 && el >= at) { st = 2; SND.play('kick'); } if (el >= at) { const p = Math.min(1, (el - at) / FT); mv($('#bl'), from + (Z[k][0] - from) * p, 288 + (Z[k][1] - 288) * p, 1 + p * 2.4); if (st === 2 && p >= 1) res(0, 'เข้าประตู'); } mv($('#me'), dv ? 180 + (dv[0] - 180) * .62 : 180, dv ? 232 - (212 - dv[1]) * .25 : 232, 1, dv ? (dv[0] - 180) * .42 : 0); return n < 7 || st !== 0; });
  }

  if (key === 'mat') {
    const Q = shuffle(BRD.filter(b => b.p.includes(G.p.pos))).slice(0, practice ? 1 : 3); let n = 0, sum = 0;
    const next = () => {
      if (n >= Q.length) return end(sum / Q.length);
      const q = Q[n], X = v => 20 + v * 3.2, Y = v => 14 + v * 2.55, o = shuffle(q.o.map(x => [...x])), dot = (p, c, r = 9) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${r}" fill="${c}" stroke="#0d1913" stroke-width="2"/>`;
      host.innerHTML = `<svg class="pit" viewBox="0 0 360 284">${grass(0, 284, 6)}<path d="M20 14H340V270H20ZM110 14V56H250V14M110 270V228H250V270M20 142H340" stroke="#fff" stroke-width="2.5" fill="none" opacity=".75"/><circle cx="180" cy="142" r="34" stroke="#fff" stroke-width="2.5" fill="none" opacity=".75"/><text x="332" y="32" text-anchor="end" font-size="14" fill="#fff" font-family="Kanit,sans-serif">บุกขึ้น ↑</text>${q.f.map(p => dot(p, '#d8433b')).join('')}${q.m.map(p => dot(p, '#5fb7e5')).join('')}<circle cx="${X(q.me[0])}" cy="${Y(q.me[1])}" r="17" fill="none" stroke="#f0cf6b" stroke-width="3"/>${dot(q.me, '#f0cf6b', 11)}<text x="${X(q.me[0])}" y="${Y(q.me[1]) + (q.me[1] > 84 ? -22 : 32)}" text-anchor="middle" font-size="14" font-weight="600" fill="#fff" font-family="Kanit,sans-serif">คุณ</text><circle cx="${X(q.b[0]) + 8}" cy="${Y(q.b[1])}" r="6" fill="#fff" stroke="#0d1913" stroke-width="2"/></svg><p class="hud num"><span id="hudl"></span><span id="hudr"></span></p><p style="padding:0 2px 10px">${q.t}</p><div class="stk">${o.map((x, i) => `<button class="opt" data-o="${i}"><b>${x[0]}</b></button>`).join('')}</div>`;
      hud(`สถานการณ์ ${n + 1}/${Q.length}`); let on = true;
      const ans = (i, t) => { on = false; const s = i == null ? 0 : Math.max(0, o[i][1] - Math.max(0, t - 6) * 3); sum += s; n++; host.querySelectorAll('[data-o]').forEach((b, j) => { b.disabled = true; if (o[j][1] === 100) b.classList.add('ok'); else if (j === i) b.classList.add('ng'); }); SND.play(s >= 70 ? 'good' : s >= 35 ? 'sel' : 'bad'); hud(i == null ? 'หมดเวลา' : good(o[i][1]), '+' + Math.round(s)); wait(1500, next); };
      let T = 0; host.querySelectorAll('[data-o]').forEach((b, i) => b.addEventListener('click', () => on && ans(i, T)));
      loop((d, t) => { if (!on) return false; T = t; $('#hudr').textContent = Math.max(0, 12 - t).toFixed(1) + ' วิ'; if (t > 12) { ans(null, 12); return false; } });
    };
    next();
  }
}
