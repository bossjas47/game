// Web Push without any library: the message is sealed for one browser (RFC 8291) and stamped with the server's own key (RFC 8292).
const EN = new TextEncoder(), S = crypto.subtle, EC = { name: "ECDSA", namedCurve: "P-256" }, DH = { name: "ECDH", namedCurve: "P-256" };
export const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const un64 = s => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await S.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await S.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));
export async function newKey() { const k = await S.generateKey(EC, true, ["sign", "verify"]); return { d: await S.exportKey("jwk", k.privateKey), p: b64(await S.exportKey("raw", k.publicKey)) } }
// only the push services of real browsers, never an address somebody made up
export const okEnd = (u, extra) => { try { const h = new URL(u); return h.protocol == "https:" && /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)$/.test(h.hostname) || !!extra && u.startsWith(extra) } catch (e) { return false } };
export async function seal(sub, text, test) {
  const ua = un64(sub.p), auth = un64(sub.a), salt = test ? test.salt : crypto.getRandomValues(new Uint8Array(16)), k = test ? test.key : await S.generateKey(DH, true, ["deriveBits"]), me = new Uint8Array(await S.exportKey("raw", k.publicKey));
  const Z = new Uint8Array(await S.deriveBits({ name: "ECDH", public: await S.importKey("raw", ua, DH, false, []) }, k.privateKey, 256)), ikm = await hkdf(auth, Z, cat(EN.encode("WebPush: info\0"), ua, me), 32);
  const cek = await hkdf(salt, ikm, EN.encode("Content-Encoding: aes128gcm\0"), 16), iv = await hkdf(salt, ikm, EN.encode("Content-Encoding: nonce\0"), 12);
  const c = new Uint8Array(await S.encrypt({ name: "AES-GCM", iv }, await S.importKey("raw", cek, "AES-GCM", false, ["encrypt"]), cat(EN.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, me.length]), me, c);
}
export async function stamp(vap, end, sub) {
  const j = o => b64(EN.encode(JSON.stringify(o))), m = j({ typ: "JWT", alg: "ES256" }) + "." + j({ aud: new URL(end).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub });
  const k = await S.importKey("jwk", vap.d, EC, false, ["sign"]);
  return `vapid t=${m}.${b64(await S.sign({ name: "ECDSA", hash: "SHA-256" }, k, EN.encode(m)))}, k=${vap.p}`;
}
// how it went: 1 sent, 0 try later, -1 this browser is gone
export async function push(vap, sub, o, ttl = 3600) {
  try {
    const r = await fetch(sub.e, { method: "POST", headers: { TTL: String(ttl), Urgency: o.k == "inv" ? "high" : "normal", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: await stamp(vap, sub.e, "https://bossjas47.github.io/game/") }, body: await seal(sub, JSON.stringify(o)) });
    return r.status == 404 || r.status == 410 ? -1 : r.ok ? 1 : 0;
  } catch (e) { return 0 }
}
