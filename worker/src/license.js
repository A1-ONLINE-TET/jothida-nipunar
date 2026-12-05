// ═══════════════════════════════════════════════════════════════════
// உரிமச் சான்று (license token) — 2026-12-02. நிலையற்ற (stateless): சேவையகம் கையொப்பமிட்ட சிறு token; KV/DB தேவையில்லை.
//   token = base64url(JSON{p: product, k: chartKey|pairKey|yearlyKey, id: paymentId, t: iat}) + "." + base64url(HMAC-SHA256)
//   HMAC key = SHA-256("sathya-license:" + LICENSE_SECRET || RAZORPAY_KEY_SECRET) — Razorpay ரகசியத்தை நேரடியாகப் பயன்படுத்தாமல் தனிப்படுத்தல்.
//   உரிமம் பயனர் கணக்குக்கு அல்ல, ஜாதகக் குறிக்கு (products.js பார்); client Firestore/localStorage-இல் சேமித்து, கட்டணப் பகுதி கேட்கும்போது `lic` ஆக அனுப்பும்.
// ═══════════════════════════════════════════════════════════════════
import { covers, LICENSED } from "../../src/products.js";
import { payEnabled } from "./pay.js";

const enc = new TextEncoder();
const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));

async function hmacKey(env) {
  const secret = env.LICENSE_SECRET || env.RAZORPAY_KEY_SECRET;
  if (!secret) return null;
  const raw = await crypto.subtle.digest("SHA-256", enc.encode("sathya-license:" + secret));
  return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export const licenseEnabled = (env) => !!(env.LICENSE_SECRET || env.RAZORPAY_KEY_SECRET);

export async function signLicense(env, { product, key, paymentId, exp }) {
  const k = await hmacKey(env);
  if (!k || !LICENSED.includes(product) || !key) return null;
  if (product === "annual" && !(Number(exp) > Date.now())) return null;
  const o = { p: product, k: String(key).slice(0, 120), id: String(paymentId || "").slice(0, 64), t: Date.now() };
  if (product === "annual") o.x = Math.round(Number(exp));
  const payload = b64u(enc.encode(JSON.stringify(o)));
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(payload));
  return `${payload}.${b64u(sig)}`;
}

// token சரியா → {product, key, paymentId, iat} | null
export async function parseLicense(env, token) {
  try {
    if (typeof token !== "string" || token.length > 600) return null;
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const k = await hmacKey(env);
    if (!k) return null;
    const ok = await crypto.subtle.verify("HMAC", k, unb64u(sig), enc.encode(payload));
    if (!ok) return null;
    const o = JSON.parse(new TextDecoder().decode(unb64u(payload)));
    if (!LICENSED.includes(o.p) || typeof o.k !== "string") return null;
    return { product: o.p, key: o.k, paymentId: o.id || "", iat: o.t || 0, exp: Number(o.x) || 0 };
  } catch (_) { return null; }
}

// body.lic (ஒன்று அல்லது பட்டியல்) இந்தத் தேவையை உள்ளடக்குகிறதா.
// சோதனைக் காலம்: Razorpay keys இல்லாதபோது (கட்டணம் இயக்கத்தில் இல்லை) எல்லாம் திறந்தே — client-உம் அதே விதி (`pay.enabled` false → பூட்டு இல்லை).
// ஆண்டு உறுப்பினர் token: key = வாங்கிய கணக்கின் uid, காலம் முடியவில்லை — வேறு கணக்கில் பயன்படாது.
export async function licensed(env, lic, want, wantKey, uid = "", now = Date.now()) {
  if (!payEnabled(env)) return true;
  const list = Array.isArray(lic) ? lic.slice(0, 20) : lic ? [lic] : [];
  for (const t of list) {
    const L = await parseLicense(env, t);
    if (!L) continue;
    if (L.product === "annual") { if (uid && L.key === uid && L.exp > now) return true; continue; }
    if (covers(L.product, L.key, want, wantKey)) return true;
  }
  return false;
}
// இந்தக் கணக்கின் உறுப்பினர் முடிவு (ms; இல்லையேல் 0) — புதுப்பிக்கும்போது அதிலிருந்து +365 நாள்; WhatsApp சந்தாவும் அதுவரை
export async function memberExp(env, lic, uid, now = Date.now()) {
  if (!uid) return 0;
  const list = Array.isArray(lic) ? lic.slice(0, 20) : lic ? [lic] : [];
  let m = 0;
  for (const t of list) { const L = await parseLicense(env, t); if (L && L.product === "annual" && L.key === uid && L.exp > now) m = Math.max(m, L.exp); }
  return m;
}
