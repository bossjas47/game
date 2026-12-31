// เทียบผลงานส่วนตัวกับนักเตะระดับโลกตัวจริง
// ตัวเลขจาก Wikipedia (ตารางสถิติรายคน, รายชื่อผู้ลงสนามมากที่สุด 13 ธ.ค. 2026, ผู้ยิงเกิน 500 ประตู 23 ธ.ค. 2026) เก็บเมื่อ 31 ธ.ค. 2026
// ap,g = นัดและประตูระดับสโมสรทุกรายการ  cp,cg = ทีมชาติชุดใหญ่  bd = บัลลงดอร์  gb = ดาวซัลโวลีกสูงสุด  null = ไม่มีตัวเลขที่นับวิธีเดียวกัน
const REAL = [
  { k: 'messi', n: 'Lionel Messi', t: 'ลิโอเนล เมสซี่', c: 'อาร์เจนตินา', p: 'fw', y: [2003], ap: 1016, g: 811, cp: 208, cg: 126, bd: 8, gb: 9, d: 'ธ.ค. 2026' },
  { k: 'cr7', n: 'Cristiano Ronaldo', t: 'คริสเตียโน่ โรนัลโด้', c: 'โปรตุเกส', p: 'fw', y: [2002], ap: 1120, g: 846, cp: 234, cg: 146, bd: 5, gb: 7, d: 'ธ.ค. 2026' },
  { k: 'mbappe', n: 'Kylian Mbappé', t: 'คีเลียน เอ็มบัปเป้', c: 'ฝรั่งเศส', p: 'fw', y: [2015], ap: 507, g: 398, cp: 108, cg: 67, bd: 0, gb: 8, d: '20 ธ.ค. 2026' },
  { k: 'haaland', n: 'Erling Haaland', t: 'เออร์ลิง ฮาลันด์', c: 'นอร์เวย์', p: 'fw', y: [2015], ap: 425, g: 339, cp: 61, cg: 68, bd: 0, gb: 3, d: '26 ธ.ค. 2026' },
  { k: 'lewa', n: 'Robert Lewandowski', t: 'โรเบิร์ต เลวานดอฟสกี้', c: 'โปแลนด์', p: 'fw', y: [2005], ap: 967, g: 619, cp: 167, cg: 89, bd: 0, gb: 9, d: 'ธ.ค. 2026' },
  { k: 'kane', n: 'Harry Kane', t: 'แฮร์รี่ เคน', c: 'อังกฤษ', p: 'fw', y: [2009], ap: 663, g: 452, cp: 127, cg: 93, bd: 1, gb: 6, d: '20 พ.ย. 2026' },
  { k: 'son', n: 'Son Heung-min', t: 'ซน ฮึง-มิน', c: 'เกาหลีใต้', p: 'fw', y: [2009], ap: 683, g: 246, cp: 153, cg: 59, bd: 0, gb: 1, d: '2 ธ.ค. 2026' },
  { k: 'r9', n: 'Ronaldo Nazário', t: 'โรนัลโด้ R9', c: 'บราซิล', p: 'fw', y: [1993, 2011], ap: 384, g: 280, cp: 98, cg: 62, bd: 2, gb: 3 },
  { k: 'zidane', n: 'Zinedine Zidane', t: 'ซีเนอดีน ซีดาน', c: 'ฝรั่งเศส', p: 'mf', y: [1988, 2006], ap: 695, g: 125, cp: 108, cg: 31, bd: 1, gb: 0 },
  { k: 'modric', n: 'Luka Modrić', t: 'ลูก้า โมดริช', c: 'โครเอเชีย', p: 'mf', y: [2003], ap: 984, g: null, cp: 208, cg: 30, bd: 1, gb: 0, d: 'ธ.ค. 2026' },
  { k: 'kdb', n: 'Kevin De Bruyne', t: 'เควิน เดอ บรอยน์', c: 'เบลเยียม', p: 'mf', y: [2008], ap: 691, g: 165, cp: 129, cg: 41, bd: 0, gb: 0, d: '13 ธ.ค. 2026' },
  { k: 'maldini', n: 'Paolo Maldini', t: 'เปาโล มัลดินี่', c: 'อิตาลี', p: 'df', y: [1985, 2009], ap: 902, g: 33, cp: 126, cg: 7, bd: 0, gb: 0 },
  { k: 'ramos', n: 'Sergio Ramos', t: 'เซร์คิโอ รามอส', c: 'สเปน', p: 'df', y: [2003], ap: 876, g: 127, cp: 180, cg: 23, bd: 0, gb: 0, d: '6 ธ.ค. 2025' },
  { k: 'buffon', n: 'Gianluigi Buffon', t: 'จานลุยจิ บุฟฟ่อน', c: 'อิตาลี', p: 'gk', y: [1995, 2023], ap: 979, g: null, cp: 176, cg: null, bd: 0, gb: null },
  { k: 'casillas', n: 'Iker Casillas', t: 'อิเคร์ กาซิยาส', c: 'สเปน', p: 'gk', y: [1998, 2020], ap: 918, g: null, cp: 167, cg: null, bd: 0, gb: null },
  { k: 'neuer', n: 'Manuel Neuer', t: 'มานูเอล นอยเออร์', c: 'เยอรมนี', p: 'gk', y: [2003], ap: 836, g: null, cp: 128, cg: null, bd: 0, gb: null, d: '7 พ.ย. 2026' }
];
const nn = (a, f) => a.some(x => x == null) ? null : f(...a);
// หัวข้อที่เทียบได้: [ชื่อ, วิธีคิด, หน่วย]
const RMET = {
  tg: ['ประตูรวม', e => nn([e.g, e.cg], (a, b) => a + b), 'ประตู'],
  gr: ['ประตูต่อนัด', e => e.ap < 30 ? null : nn([e.g], g => Math.round(g / e.ap * 100) / 100), 'ประตูต่อนัด'],
  bd: ['บัลลงดอร์', e => e.ab ? e.ab[0] : e.bd, 'ครั้ง'],
  gb: ['ดาวซัลโวลีก', e => e.gb ?? null, 'ครั้ง'],
  cp: ['นัดทีมชาติ', e => e.cp, 'นัด'],
  cg: ['ประตูทีมชาติ', e => e.cg, 'ประตู'],
  ta: ['นัดรวม', e => e.ap + e.cp, 'นัด']
};
const rf = (k, v) => v == null ? '–' : k === 'gr' ? v.toFixed(2) : v.toLocaleString('en-US');
// ชนะ แพ้ เสมอ กี่หัวข้อ (ข้ามหัวข้อที่ฝั่งใดฝั่งหนึ่งไม่มีตัวเลข หรือเป็นศูนย์ทั้งคู่)
function duel(me, r) { const o = { w: 0, l: 0, d: 0, L: [] }; for (const k in RMET) { const a = RMET[k][1](me), b = RMET[k][1](r); if (a == null || b == null || (!a && !b)) continue; o.L.push([k, a, b]); a > b ? o.w++ : a < b ? o.l++ : o.d++; } return o; }
// อายุที่จะแซงได้ ถ้ารักษาค่าเฉลี่ยสามฤดูกาลหลังสุดไว้ (null = ไม่ทันก่อนอายุ 41 หรือเทียบไม่ได้)
function paceAge(me, r, k) {
  if (!me.now || !['tg', 'cp', 'cg', 'ta'].includes(k)) return null; const h = G.hist.slice(-3), a = RMET[k][1](me), b = RMET[k][1](r); if (!h.length || b == null || a >= b) return null;
  const av = f => h.reduce((s, x) => s + (x[f] || 0), 0) / h.length, ys = Math.max(1, G.hist.length), c = { tg: av('g') + G.caps.g / ys, ta: av('ap') + G.caps.ap / ys, cp: G.caps.ap / ys, cg: G.caps.g / ys }[k];
  if (c <= 0) return null; const age = Math.ceil(G.p.age + (b - a + 1) / c); return age <= 41 ? age : null;
}
