// บัญชีผู้เล่น เซฟข้ามเครื่อง และตารางอันดับออนไลน์
// ไม่มีเซิร์ฟเวอร์ของเกมเอง: ข้อมูลฝากไว้บนรีเลย์สาธารณะหลายตัว (Nostr, NIP-78)
// เซฟถูกเข้ารหัสด้วยชื่อ+รหัสก่อนส่ง ส่วนแถวในตารางอันดับเปิดอ่านได้ทุกคนและมีลายเซ็นของเจ้าของกำกับ
const ONL = (() => {
  const SITE = window.claude ? 'https://bossjas47.github.io/game/football/' : location.origin + location.pathname.replace(/index\.html$/, ''), LIVE = true, D_S = 'sntt-save1', D_H = 'sntt-hof1', KEY = 'career-sim-v1';
  const RL = window.TEST_RELAYS || ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub'];
  const BAN = []; // กุญแจสาธารณะที่เจ้าของเกมไม่ให้ขึ้นตาราง
  const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return 1; } catch { return 0; } } };
  const js = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };
  let D = js(ls.get('career-acc'), null); if (!D || typeof D.u !== 'object' || !D.u) D = { cur: '', u: {} }; if (!D.u[D.cur]) D.cur = '';
  const keep = () => ls.set('career-acc', JSON.stringify(D));
  const lc = n => cleanTx(n, 16).toLowerCase().replace(/\s+/g, ''), sfx = () => D.cur ? ':' + D.cur : '';
  const web = () => !window.claude && !!(window.SCH && window.WebSocket && window.crypto && crypto.subtle && window.CompressionStream);

  // ---------- เข้ารหัสและลงชื่อ ----------
  const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join(''), un = h => Uint8Array.from(h.match(/../g), x => parseInt(x, 16)), enc = s => new TextEncoder().encode(s);
  const pipe = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
  const b64 = o => { let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192)); return btoa(s); }, d64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const zip = async t => b64(await pipe(enc(t), new CompressionStream('gzip'))), unzip = async s => new TextDecoder().decode(await pipe(d64(s), new DecompressionStream('gzip')));
  const sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc(s)));
  async function keys(l, pw) { const k = await crypto.subtle.importKey('raw', enc(pw), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc('sentang-nakteh|' + l), iterations: 600000 }, k, 512)); return { sk: hex(b.slice(0, 32)), ek: hex(b.slice(32)) }; }
  const pub = k => hex(SCH.getPublicKey(un(k.sk))), aes = k => crypto.subtle.importKey('raw', un(k.ek), 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function seal(k, t) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(k), await pipe(enc(t), new CompressionStream('gzip')))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return b64(o); }
  async function unseal(k, s) { const o = d64(s); return new TextDecoder().decode(await pipe(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.slice(0, 12) }, await aes(k), o.slice(12))), new DecompressionStream('gzip'))); }
  const evId = e => sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]));
  async function event(k, d, content, at) { const e = { pubkey: pub(k), created_at: at, kind: 30078, tags: [['d', d]], content }, id = await evId(e); e.id = hex(id); e.sig = hex(SCH.sign(id, un(k.sk))); return e; }
  const seen = new Map();
  async function genuine(e) { if (!seen.has(e.id + e.sig)) { let ok = false; try { const id = await evId(e); ok = hex(id) === e.id && SCH.verify(un(e.sig), id, un(e.pubkey)); } catch { } seen.set(e.id + e.sig, ok); } return seen.get(e.id + e.sig); }

  // ---------- คุยกับรีเลย์ ----------
  let skew = null; // นาฬิกาเครื่องเพี้ยนทำให้รีเลย์ไม่รับข้อมูล จึงเทียบกับเวลาของเว็บก่อน
  async function clock() { if (skew != null) return; skew = 0; try { const r = await fetch(location.href, { method: 'HEAD', cache: 'no-store' }), t = Date.parse(r.headers.get('date')); if (t && Math.abs(t - Date.now()) > 60000) skew = t - Date.now(); } catch { } }
  const now = () => Math.floor((Date.now() + (skew || 0)) / 1000);
  function each(open, msg, ms = 8000) { // ถามทุกตัวพร้อมกัน ตอบครบสามตัวแล้วไม่รอตัวที่ช้า
    let good = 0; const all = [];
    return Promise.all(RL.map(u => new Promise(y => {
      let w, dn = 0; const end = v => { if (dn) return; dn = 1; clearTimeout(t); if (!v.err && ++good === 3) setTimeout(() => all.forEach(f => f({ err: 'late' })), 1200); try { w && w.close(); } catch { } y({ u, ...v }); }, t = setTimeout(() => end({ err: 'time' }), ms); all.push(end);
      try { w = new WebSocket(u); } catch { end({ err: 'ws' }); return; }
      w.onopen = () => w.send(JSON.stringify(open)); w.onerror = () => end({ err: 'net' }); w.onclose = () => end({ err: 'closed' });
      const st = {}; w.onmessage = m => { const j = js(m.data, null); if (!Array.isArray(j)) return; const r = msg(j, st); if (r) end(r); };
    })));
  }
  const qid = () => 'q' + Math.random().toString(36).slice(2, 9), put = async e => (await each(['EVENT', e], j => j[0] === 'OK' && j[1] === e.id ? (j[2] ? { ok: 1 } : { err: String(j[3]) }) : null)).filter(r => r.ok).length;
  async function pull(k) { // เซฟล่าสุด หรือ none (ไม่มี) หรือ off (ต่อไม่ได้)
    const id = qid(), pk = pub(k), L = await each(['REQ', id, { kinds: [30078], authors: [pk], '#d': [D_S], limit: 1 }], (j, s) => { if (j[0] === 'EVENT' && j[1] === id && j[2]?.pubkey === pk) s.e = j[2]; if (j[0] === 'EOSE') return { e: s.e || null }; if (j[0] === 'CLOSED') return s.e ? { e: s.e } : { err: 'refused' }; });
    const up = L.filter(r => !r.err); for (const r of up.filter(r => r.e).sort((a, b) => b.e.created_at - a.e.created_at)) try { const o = JSON.parse(await unseal(k, r.e.content)); if (o && typeof o === 'object') return { o, at: r.e.created_at }; } catch { }
    return up.length ? { none: 1 } : { off: 1 };
  }

  // ---------- เซฟในเครื่อง แยกตามบัญชี ----------
  let hof = null, st = { sync: '', at: 0 }, dirty = 0, busy = 0, ready = 0, tm = 0, last = 0, onNew = () => { }, onSt = () => { };
  const tnow = () => Date.now();
  const readG = () => { const g = js(ls.get(KEY + sfx()), null); return g && g.v === 1 ? g : null; };
  const readH = () => { const h = js(ls.get('career-hof' + sfx()), []); return (Array.isArray(h) ? h : []).map(x => { const e = okE(x); return e && { ...e, up: x.up ? 1 : 0 }; }).filter(Boolean); };
  const H = () => hof || (hof = readH());
  const stamp = () => { ls.set('career-t' + sfx(), String(tnow())); dirty = 1; touch(); };
  function save(G) { const s = G ? JSON.stringify(G) : null; if (s === ls.get(KEY + sfx())) return; ls.set(KEY + sfx(), s); stamp(); }
  function saveH() { ls.set('career-hof' + sfx(), JSON.stringify(H())); stamp(); }
  function retired(e0) { const e = okE(JSON.parse(JSON.stringify(e0))); if (!e) return null; const h = H(), i = h.findIndex(x => x.i === e.i), bare = ({ up, gb, ...q }) => JSON.stringify(q); if (i >= 0 && bare(h[i]) === bare(e)) { if (e.gb != null && h[i].gb !== e.gb) { h[i] = { ...e, up: h[i].up }; ls.set('career-hof' + sfx(), JSON.stringify(h)); } return e; } if (i < 0) h.unshift({ ...e, up: 0 }); else h[i] = { ...e, up: h[i].up }; if (h.length > 40) h.length = 40; saveH(); return e; }
  const pack = () => JSON.stringify({ n: D.u[D.cur]?.n, g: js(ls.get(KEY + sfx()), null), h: H(), t: +ls.get('career-t' + sfx()) || 0 });
  function take(o) { ls.set(KEY + sfx(), o.g && o.g.v === 1 ? JSON.stringify(o.g) : null); ls.set('career-hof' + sfx(), JSON.stringify(Array.isArray(o.h) ? o.h : [])); ls.set('career-t' + sfx(), String(+o.t || 0)); hof = null; }

  // ---------- บัญชี ----------
  const me = () => web() && D.u[D.cur]?.k ? D.u[D.cur] : null;
  const say = s => { st.sync = s; onSt(); };
  function touch() { if (!me() || tm) return; tm = setTimeout(() => { tm = 0; flush(); }, Math.max(5000, 90000 - (Date.now() - last))); }
  async function flush() {
    const u = me(); if (!u || !dirty || busy) return 0; if (!ready) { await start(); if (!ready) return 0; }
    busy = 1; dirty = 0; const at = Math.max(now(), (u.at || 0) + 1); let n = 0; say('กำลังบันทึกออนไลน์'); try { n = await put(await event(u.k, D_S, await seal(u.k, pack()), at)); } catch { }
    busy = 0; last = Date.now(); if (n) { u.at = at; keep(); say('บันทึกออนไลน์แล้ว'); } else { dirty = 1; say('ยังบันทึกออนไลน์ไม่ได้ เกมจะลองใหม่เอง'); touch(); } return n;
  }
  async function start() { // เซฟจากเครื่องอื่นใหม่กว่าก็เอามาใช้
    const u = me(); if (!u) return; await clock(); let r; try { r = await pull(u.k); } catch { return; } if (me() !== u) return; if (r.off) { say('ต่ออินเทอร์เน็ตไม่ได้ เล่นต่อได้ตามปกติ'); return; }
    ready = 1; const t = +ls.get('career-t' + sfx()) || 0;
    if (r.o && r.at > (u.at || 0) && (+r.o.t || 0) > t) { take(r.o); u.at = r.at; keep(); dirty = 0; say('โหลดเซฟล่าสุดแล้ว'); onNew(); } else { if (r.o) { u.at = Math.max(u.at || 0, r.at); keep(); } if (r.none || (+r.o?.t || 0) < t) { dirty = 1; touch(); } else say('บันทึกออนไลน์แล้ว'); }
  }
  // mk = สมัครใหม่ คืนข้อความผิดพลาด หรือ '' เมื่อสำเร็จ
  async function enter(n, pw, mk) {
    n = cleanTx(n, 16); pw = String(pw || '').normalize('NFC').trim(); const l = lc(n);
    if (!web()) return 'เบราว์เซอร์นี้ใช้ระบบออนไลน์ไม่ได้ ลองเปิดด้วย Chrome หรือ Safari รุ่นใหม่';
    if (l.length < 2) return 'ชื่อต้องยาวอย่างน้อย 2 ตัวอักษร'; if (pw.length < (mk ? 8 : 1)) return mk ? 'รหัสต้องยาวอย่างน้อย 8 ตัว' : 'ใส่รหัสก่อน'; if (mk && lc(pw) === l) return 'รหัสต้องไม่เหมือนชื่อ';
    await clock(); const k = await keys(l, pw), r = await pull(k), old = D.u[l];
    if (r.off && !(old?.k?.sk === k.sk)) return 'ต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'; if (r.none && !mk && !(old?.k?.sk === k.sk)) return 'ไม่พบบัญชีนี้ ชื่อหรือรหัสอาจไม่ถูก';
    const guest = !D.cur && { g: js(ls.get(KEY), null), h: H(), t: tnow() };
    if (D.cur) await flush().catch(() => 0); clearTimeout(tm); tm = 0;
    D.u[l] = { n: r.o ? (cleanTx(r.o.n, 16) || n) : n, k, at: r.at || 0 }; D.cur = l; hof = null; ready = r.off ? 0 : 1; dirty = 0; bd.me = null;
    if (r.o) { if ((+r.o.t || 0) >= (+ls.get('career-t' + sfx()) || 0)) take(r.o); else dirty = 1; }
    else if (guest && (guest.g || guest.h.length) && !ls.get('career-t' + sfx())) { take(guest); [KEY, 'career-hof', 'career-t'].forEach(q => ls.set(q, null)); dirty = 1; } // อาชีพที่เล่นไว้ก่อนสมัครย้ายเข้าบัญชีใหม่
    else dirty = 1;
    if (!keep()) return 'เครื่องนี้ไม่ยอมให้เก็บข้อมูล ปิดโหมดไม่ระบุตัวตนแล้วลองใหม่'; if (dirty) { last = 0; await flush(); } else say('บันทึกออนไลน์แล้ว'); return '';
  }
  async function leave() { if (dirty) await Promise.race([flush().catch(() => 0), new Promise(y => setTimeout(y, 6000))]); clearTimeout(tm); tm = 0; const l = D.cur; if (dirty) return 0; delete D.u[l]; [KEY, 'career-hof', 'career-t'].forEach(q => ls.set(q + ':' + l, null)); D.cur = ''; keep(); hof = null; ready = 0; st.sync = ''; bd.me = null; return 1; }

  // ---------- ตารางอันดับ ----------
  const bd = { s: '', L: [], at: 0, me: null, n: 0 };
  const row = e => { const c = js(e.content, null); if (!c || c.v !== 1 || !Array.isArray(c.c)) return null; const s = new Set(), L = c.c.slice(0, 12).map(okE).filter(x => x && !s.has(x.i) && s.add(x.i)); return { pk: e.pubkey, tag: e.pubkey.slice(0, 4), at: e.created_at, n: cleanTx(c.n, 16) || 'ผู้เล่นไม่ระบุชื่อ', L, e }; };
  async function board(force) {
    if (!web() || bd.s === 'load' || (!force && bd.s === 'ok' && Date.now() - bd.at < 60000)) return bd; bd.s = 'load'; const id = qid(), by = {}; await clock();
    const L = await each(['REQ', id, { kinds: [30078], '#d': [D_H], limit: 500 }], j => { if (j[0] === 'EVENT' && j[1] === id) { const e = j[2]; if (e && e.kind === 30078 && typeof e.content === 'string' && e.content.length < 20000 && /^[0-9a-f]{64}$/.test(e.pubkey) && /^[0-9a-f]{128}$/.test(e.sig) && Array.isArray(e.tags) && e.tags.some(t => t[0] === 'd' && t[1] === D_H) && e.created_at < now() + 900 && !BAN.includes(e.pubkey) && !(by[e.pubkey]?.created_at >= e.created_at)) by[e.pubkey] = e; } else if (j[0] === 'EOSE') return { ok: 1 }; else if (j[0] === 'CLOSED') return { err: 'refused' }; });
    if (!L.some(r => r.ok)) { bd.s = 'off'; return bd; } if (bd.me && !(by[bd.me.pubkey]?.created_at > bd.me.created_at)) by[bd.me.pubkey] = bd.me;
    const R = Object.values(by).map(row).filter(r => r).sort((a, b) => Math.max(0, ...b.L.map(x => x.sc)) - Math.max(0, ...a.L.map(x => x.sc))), ok = []; let i = 0;
    for (const r of R) { if (await genuine(r.e)) ok.push(r); if (++i % 12 === 0) await new Promise(y => setTimeout(y)); }
    bd.L = ok; bd.s = 'ok'; bd.at = Date.now(); return bd;
  }
  const mine = () => me() ? pub(me().k) : '';
  // ส่งหรือถอนนักเตะหนึ่งคน คืน 1 เมื่อรีเลย์รับแล้วอย่างน้อยหนึ่งตัว
  async function post(id, on) {
    const u = me(); if (!u) return 0; await board(1); if (bd.s !== 'ok') return 0; const pk = mine(), was = bd.L.find(r => r.pk === pk), h = H(), x = h.find(q => q.i === id); if (on && !x) return 0;
    const m = new Map(); (was?.L || []).forEach(q => m.set(q.i, q)); on ? m.set(id, x) : m.delete(id);
    const c = [...m.values()].sort((a, b) => b.sc - a.sc).slice(0, 12).map(({ up, sc, ...q }) => q), e = await event(u.k, D_H, JSON.stringify({ v: 1, n: u.n, c }), Math.max(now(), (was?.at || 0) + 1));
    if (!await put(e)) return 0; if (x) x.up = on ? 1 : 0; saveH(); bd.me = e; bd.L = bd.L.filter(r => r.pk !== pk); const r = row(e); if (r.L.length) bd.L.push(r); bd.at = Date.now(); last = 0; clearTimeout(tm); tm = 0; flush().catch(() => 0); return 1;
  }
  const isUp = id => bd.at ? !!bd.L.find(r => r.pk === mine())?.L.some(x => x.i === id) : !!H().find(x => x.i === id)?.up; // ตารางที่โหลดมาแล้วเชื่อได้กว่าที่จดไว้ในเครื่อง

  // ---------- รหัสย้ายเซฟ (ย้ายจากหน้าใน Claude มาเว็บ หรือข้ามเบราว์เซอร์) ----------
  const code = async () => 'SNTT1.' + await zip(pack());
  const scrub = o => typeof o === 'string' ? o.replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”').replace(/'/g, '’').replace(/&/g, '+').replace(/`/g, '’').slice(0, 1200) : Array.isArray(o) ? o.map(scrub) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => /^[\w-]{1,24}$/.test(k)).map(([k, v]) => [k, scrub(v)])) : o;
  async function bring(s) { s = String(s || '').replace(/\s+/g, ''); if (!s.startsWith('SNTT1.')) return 'นี่ไม่ใช่รหัสย้ายเซฟ'; let o; try { o = JSON.parse(await unzip(s.slice(6))); } catch { return 'รหัสไม่ครบ ลองคัดลอกใหม่ทั้งหมด'; } o = scrub(o); if (!o || (o.g && o.g.v !== 1) || (!o.g && !o.h?.length)) return 'รหัสนี้ไม่มีเซฟอยู่ข้างใน'; const old = H(); take({ ...o, t: tnow() }); const h = H(); old.forEach(x => { if (!h.some(q => q.i === x.i)) h.push(x); }); saveH(); return ''; }

  document.addEventListener('visibilitychange', () => { if (!me()) return; if (document.hidden) { st.at = Date.now(); if (dirty) { clearTimeout(tm); tm = 0; flush(); } } else if (Date.now() - st.at > 60000) start(); });
  return { SITE, LIVE, RL, web, save, load: readG, hof: H, retired, me, enter, leave, start, flush, board, bd, post, isUp, mine, code, bring, st, okName: n => cleanTx(n, 16), listen: (a, b) => { onNew = a; onSt = b; }, get user() { const u = me(); return u ? { n: u.n, tag: mine().slice(0, 4) } : null; } };
})();
