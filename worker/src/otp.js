// ═══════════════════════════════════════════════════════════════════
// கைபேசி எண் சரிபார்ப்பு (OTP) — MSG91 வழியே (2026-12-06 — உரிமையாளர்: "நம் அப்ளிகேஷனில்
// SMS அனுப்ப MSG91 பயன்படுத்துகிறேன்"). Firebase-இன் சொந்த SMS அல்ல.
// ───────────────────────────────────────────────────────────────────
// பாய்வு:
//   1. பயனர் எண்ணை உள்ளிடுகிறார் → /api/auth/otp-send → MSG91 OTP SMS அனுப்பும்.
//   2. பயனர் சரிபார்ப்பு எண்ணை உள்ளிடுகிறார் → /api/auth/otp-verify → MSG91-இடம் சரிபார்ப்பு →
//      வெற்றி எனில் சேவையகம் Firebase custom token-ஐ (phone claim-உடன்) உருவாக்கித் தரும்.
//   3. செயலி signInWithCustomToken அழைக்கும் → அந்த எண்ணுக்கான **நிலையான uid** (phoneUid)
//      உள்நுழைவு — சாதனம் மாறினாலும் (நிர்வாகி ஒப்புதல் பின்) அதே கணக்கு, சேமித்த ஜாதகம்/உரிமம் அப்படியே.
// சாதனப் பூட்டு (ஒரு எண் = ஒரு சாதனம்) device-lock.js-இல் தனியே (மாறவில்லை).
//
// MSG91 API (v5):
//   அனுப்பு : POST control.msg91.com/api/v5/otp?template_id&mobile&otp_length  (header authkey)
//   சரிபார் : GET  control.msg91.com/api/v5/otp/verify?mobile&otp              (header authkey)
//   மீண்டும் : GET  control.msg91.com/api/v5/otp/retry?mobile&retrytype=text    (header authkey)
//   mobile = நாட்டுக் குறியீடு + எண், + இல்லாமல் (எ.கா. 919876543210). இந்தியாவில் DLT template (##OTP##) தேவை.
//
// சேவையக ரகசியங்கள் (Cloudflare Worker secrets):
//   MSG91_AUTHKEY, MSG91_TEMPLATE_ID  — MSG91 panel
//   FIREBASE_SA                        — Firebase service account JSON (custom token கையொப்பம்)
//   விருப்பம்: MSG91_OTP_LENGTH (இயல்பு 6), MSG91_OTP_EXPIRY (நிமிடம்)
// இவை இல்லாமல் endpoint-கள் {error:"otp_unavailable"} தரும்; செயலி "விரைவில்" என்று காட்டும்.
// ═══════════════════════════════════════════════════════════════════

const MSG91_BASE = "https://control.msg91.com/api/v5/otp";

export const otpConfigured = (env) =>
  !!(env && env.MSG91_AUTHKEY && env.MSG91_TEMPLATE_ID && env.FIREBASE_SA);

function otpLen(env) {
  const n = parseInt((env && env.MSG91_OTP_LENGTH) || "6", 10);
  return n >= 4 && n <= 8 ? n : 6;
}

// E.164 ("+919876543210") → MSG91 வடிவம் ("919876543210"); தவறெனில் ""
export function normalizeMobile(e164) {
  const s = String(e164 || "").trim();
  return /^\+\d{8,15}$/.test(s) ? s.slice(1) : "";
}

// ── base64url helpers (WebCrypto custom-token கையொப்பம்) ──
function b64urlBytes(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlStr(str) {
  return b64urlBytes(new TextEncoder().encode(str));
}
function pemToDer(pem) {
  const body = String(pem || "")
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s+/g, "");
  const bin = atob(body);
  const der = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) der[i] = bin.charCodeAt(i);
  return der.buffer;
}
function serviceAccount(env) {
  try {
    const sa = JSON.parse(env.FIREBASE_SA);
    if (sa && sa.client_email && sa.private_key) return sa;
  } catch (_) { /* fall through */ }
  return null;
}

// அந்த எண்ணுக்கான நிலையான Firebase uid (எண் = கணக்கின் அடையாளம்; சாதனம் சாராது)
export async function phoneUid(e164) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("jn-phone:" + e164));
  const hex = [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return "ph_" + hex.slice(0, 29); // மொத்தம் 32 எழுத்து (Firebase uid வரம்பு 128)
}

// Firebase custom token (RS256, service account கையொப்பம்). claims → minted ID token-இல் மேல்மட்டக் களங்கள்.
async function mintCustomToken(env, uid, claims) {
  const sa = serviceAccount(env);
  if (!sa) throw new Error("no service account");
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iss: sa.client_email,
    sub: sa.client_email,
    aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit",
    iat: now,
    exp: now + 3600,
    uid,
    claims,
  };
  const signingInput = `${b64urlStr(JSON.stringify(header))}.${b64urlStr(JSON.stringify(payload))}`;
  const key = await crypto.subtle.importKey(
    "pkcs8", pemToDer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(signingInput));
  return `${signingInput}.${b64urlBytes(new Uint8Array(sig))}`;
}

// MSG91 பிழைச் செய்தி → செயலி i18n குறி (otp.err.<key>)
function msgErr(j) {
  const m = ((j && j.message) || "").toLowerCase();
  if (m.includes("expire")) return "expired";
  if (m.includes("limit") || m.includes("max")) return "tooMany";
  if (m.includes("mobile") || m.includes("number")) return "badNumber";
  return "failed";
}

// ── அனுப்பு ──
export async function sendOtp(env, e164) {
  if (!otpConfigured(env)) return { ok: false, error: "otp_unavailable" };
  const mobile = normalizeMobile(e164);
  if (!mobile) return { ok: false, error: "badNumber" };
  const u = new URL(MSG91_BASE);
  u.searchParams.set("template_id", env.MSG91_TEMPLATE_ID);
  u.searchParams.set("mobile", mobile);
  u.searchParams.set("otp_length", String(otpLen(env)));
  if (env.MSG91_OTP_EXPIRY) u.searchParams.set("otp_expiry", String(env.MSG91_OTP_EXPIRY));
  let j = {};
  try {
    const res = await fetch(u.toString(), {
      method: "POST",
      headers: { authkey: env.MSG91_AUTHKEY, "Content-Type": "application/json" },
      body: "{}",
    });
    j = await res.json().catch(() => ({}));
  } catch (_) { return { ok: false, error: "network" }; }
  if (((j.type || "") + "").toLowerCase() === "success") return { ok: true };
  return { ok: false, error: msgErr(j) };
}

// ── மீண்டும் அனுப்பு ──
export async function resendOtp(env, e164) {
  if (!otpConfigured(env)) return { ok: false, error: "otp_unavailable" };
  const mobile = normalizeMobile(e164);
  if (!mobile) return { ok: false, error: "badNumber" };
  const u = new URL(MSG91_BASE + "/retry");
  u.searchParams.set("mobile", mobile);
  u.searchParams.set("retrytype", "text");
  let j = {};
  try {
    const res = await fetch(u.toString(), { headers: { authkey: env.MSG91_AUTHKEY } });
    j = await res.json().catch(() => ({}));
  } catch (_) { return { ok: false, error: "network" }; }
  if (((j.type || "") + "").toLowerCase() === "success") return { ok: true };
  return { ok: false, error: msgErr(j) };
}

// ── சரிபார் → வெற்றி எனில் custom token ──
export async function verifyOtp(env, e164, otp) {
  if (!otpConfigured(env)) return { ok: false, error: "otp_unavailable" };
  const mobile = normalizeMobile(e164);
  if (!mobile) return { ok: false, error: "badNumber" };
  if (!/^\d{4,8}$/.test(String(otp || "").trim())) return { ok: false, error: "badCode" };
  const u = new URL(MSG91_BASE + "/verify");
  u.searchParams.set("mobile", mobile);
  u.searchParams.set("otp", String(otp).trim());
  let j = {};
  try {
    const res = await fetch(u.toString(), { headers: { authkey: env.MSG91_AUTHKEY } });
    j = await res.json().catch(() => ({}));
  } catch (_) { return { ok: false, error: "network" }; }
  const type = ((j.type || "") + "").toLowerCase();
  const msg = ((j.message || "") + "").toLowerCase();
  // பிழை நிலைகளை முதலில் (சரியான சரிபார்ப்பு எண் உறுதியான பின் மட்டுமே token — replay தவிர்ப்பு):
  // "Mobile no. already verified"-இல் "verif" இருப்பதால் வெற்றிச் சோதனைக்கு முன் இவை.
  if (msg.includes("already")) return { ok: false, error: "expired" };  // ஏற்கனவே பயன்பட்டது → புதிய எண் கேள்
  if (msg.includes("expire")) return { ok: false, error: "expired" };
  if (msg.includes("limit") || msg.includes("max")) return { ok: false, error: "tooMany" };
  if (msg.includes("not match") || msg.includes("mismatch") || msg.includes("incorrect") || msg.includes("invalid")) return { ok: false, error: "badCode" };
  if (type === "success" || msg.includes("verif")) {
    try {
      const uid = await phoneUid(e164);
      const token = await mintCustomToken(env, uid, { phone: e164 });
      return { ok: true, token };
    } catch (_) { return { ok: false, error: "otp_unavailable" }; }
  }
  return { ok: false, error: "badCode" };
}
