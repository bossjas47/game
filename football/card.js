// การ์ดนักเตะ: วาดสรุปอาชีพเป็นรูปเดียวไว้แชร์
const CARD = (() => {
  const W = 1080, H = 1350, F = 'Kanit,"Noto Sans Thai",sans-serif';
  const img = (svg, w, h) => new Promise((y, n) => { const s = svg.replace(/^<svg ([^>]*)/, (_, a) => '<svg ' + a.replace(/ (width|height)="[^"]*"/g, '')).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `).replace(/^(<svg [^>]*>)/, '$1<style>.lid{opacity:0}</style>'), i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); });
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  async function draw(e, st) { // e = แถวอาชีพจาก careerE, st = 0 สีสโมสร 1 ทอง 2 สนามกลางคืน
    try { await Promise.all([document.fonts.load('700 60px Kanit', 'กA1'), document.fonts.load('500 30px Kanit', 'กA1')]); } catch { }
    const c = CL[e.b], cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), T = [[c.c1, c.c2], ['#e8c45a', '#fff3c4'], ['#1f5a38', '#2f7d47']][st], base = T[0], lum = h => [1, 3, 5].reduce((a, i, n) => a + parseInt(h.slice(i, i + 2), 16) * [.3, .59, .11][n], 0), dark = mix(lum(base) < 175 ? base : lum(T[1]) < 175 ? T[1] : '#1f5a38', '#0d1913', .72), ink = '#f3f4ea', gold = '#f0cf6b';
    const tx = (s, X, Y, z, o = {}) => { x.font = `${o.w || 600} ${z}px ${F}`; x.fillStyle = o.c || ink; x.textAlign = o.a || 'left'; let k = z; while (o.m && x.measureText(s).width > o.m && k > 16) x.font = `${o.w || 600} ${--k}px ${F}`; x.fillText(s, X, Y); };
    x.fillStyle = mix(base, '#0d1913', .3); x.fillRect(0, 0, W, H); // พื้นหลังลายเสื้อ
    x.save(); x.beginPath(); x.rect(0, 0, W, 760); x.clip(); x.fillStyle = base; x.fillRect(0, 0, W, 760); x.fillStyle = T[1]; x.globalAlpha = st ? .35 : .9;
    const k = st ? 'd' : c.k; if (k === 's') for (let i = 0; i < 6; i++) x.fillRect(90 + i * 180, 0, 90, 760); else if (k === 'h') for (let i = 0; i < 4; i++) x.fillRect(0, 95 + i * 190, W, 95); else if (k === 'v') x.fillRect(W / 2, 0, W / 2, 760); else { x.beginPath(); x.moveTo(620, 0); x.lineTo(860, 0); x.lineTo(1080, 340); x.lineTo(1080, 700); x.fill(); } x.globalAlpha = 1;
    const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#0d1913f2'); g.addColorStop(.48, '#0d1913a6'); g.addColorStop(1, '#0d191322'); x.fillStyle = g; x.fillRect(0, 0, W, 760); x.restore();
    x.drawImage(await img(avatar(e.lk, c, e.nu, '6 0 188 230'), 620, 758), 440, 2);
    tx(String(e.sc), 64, 210, 190, { w: 700, c: gold, m: 420 }); tx('คะแนนตำนาน', 72, 266, 40, { w: 500 }); tx(tierOf(e.sc), 72, 326, 40, { c: gold, m: 430 });
    tx(POS[e.po].n, 72, 424, 44, { w: 500 }); tx(NAT[e.na].n, 72, 482, 44, { w: 500 }); tx(e.now ? `อายุ ${e.ag} ปี ยังเล่นอยู่` : `แขวนสตั๊ดในวัย ${e.ag} ปี`, 72, 538, 40, { w: 500, c: '#d7ddd4', m: 400 });
    x.fillStyle = dark; x.fillRect(0, 760, W, H - 760); x.fillStyle = gold; x.fillRect(0, 754, W, 8);
    tx(e.n, 64, 862, 84, { w: 700, m: 952 }); tx(`${c.n}  ${c.t}`, 66, 920, 40, { w: 500, c: '#d7ddd4', m: 950 });
    const dq = ['GK', 'CB', 'FB'].includes(e.po), n = [['นัด', e.ap], dq && e.cs ? ['คลีนชีต', e.cs] : ['ประตู', e.g], dq && e.cs && e.po !== 'GK' ? ['ประตู', e.g] : ['แอสซิสต์', e.a], ['ทีมชาติ', e.cp], ['ฝีมือ', e.pk]];
    n.forEach(([a, b], i) => { const X = 64 + i * 192; tx(String(b), X, 1030, 72, { w: 700, m: 180 }); tx(a, X, 1078, 36, { w: 500, c: '#a9baae' }); });
    const tr = [...e.tb.map((q, i) => [i, q]), ['b', e.ab[0]]].filter(q => q[1]).slice(0, 7); let X = 60; for (const [i, q] of tr) { x.drawImage(await img(cup(i, 48), 96, 100), X, 1112, 96, 100); tx('×' + q, X + 100, 1184, 36, { w: 600 }); X += 140; } if (!tr.length) tx('ตู้ถ้วยยังว่าง แต่เรื่องราวเต็มตู้', 64, 1172, 34, { w: 500, c: '#d7ddd4' });
    x.fillStyle = '#ffffff24'; x.fillRect(64, 1248, W - 128, 2); tx('เส้นทางนักเตะ', 64, 1308, 42, { w: 700 }); tx(ONL.SITE.replace(/^https?:\/\//, '').replace(/\/$/, ''), W - 64, 1306, 34, { w: 500, a: 'right', c: '#a9baae', m: 590 });
    return cv;
  }
  const blob = cv => new Promise(y => cv.toBlob(y, 'image/png'));
  return { draw, blob };
})();
