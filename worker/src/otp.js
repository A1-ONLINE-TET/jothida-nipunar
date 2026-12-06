// ═══════════════════════════════════════════════════════════════════
// கைபேசி எண் சரிபார்ப்பு (OTP) — MSG91 OTP Widget வழியே (2026-12-06 — உரிமையாளர்: SMS = MSG91,
// இருக்கும் LOGINOTP widget-ஐப் பயன்படுத்து). Firebase-இன் சொந்த SMS அல்ல.
// ───────────────────────────────────────────────────────────────────
// பாய்வு:
//   1. உலாவி MSG91 widget (otp-provider.js) ஏற்றி — widgetId + tokenAuth-உடன் — OTP அனுப்பி/சரிபார்க்கிறது
//      (SMS = MSG91; UI நமது சொந்தத் தமிழ்த் திரை, headless `exposeMethods`). வெற்றி எனில் widget ஒரு
//      **access-token** (கையொப்பமிட்ட JWT) தரும்.
//   2. உலாவி அந்த access-token-ஐ /api/auth/otp-verify-க்கு அனுப்புகிறது.
//   3. சேவையகம் MSG91-இடம் `verifyAccessToken` (authkey) வழியே அதைச் சரிபார்த்து **உண்மையான எண்ணைப்**
//      பெறுகிறது (உலாவி சொல்வதை நம்பாமல்) → அந்த எண்ணுக்கான **நிலையான uid** (phoneUid)-க்கு Firebase
//      custom token (phone claim) உருவாக்கித் தருகிறது.
//   4. உலாவி signInWithCustomToken அழைக்கும் — சாதனம் மாறினாலும் (நிர்வாகி ஒப்புதல் பின்) அதே கணக்கு.
// சாதனப் பூட்டு (ஒரு எண் = ஒரு சாதனம்) device-lock.js-இல் தனியே (மாறவில்லை).
//
// MSG91 Widget:
//   client : verify.msg91.com/otp-provider.js → initSendOTP({widgetId, tokenAuth, exposeMethods:true})
//            → window.sendOtp / verifyOtp / retryOtp → verifyOtp வெற்றி = access-token
//   server : POST control.msg91.com/api/v5/widget/verifyAccessToken  body {authkey, "access-token"}
//            → {type:"success", message:"<எண், நாட்டுக்குறியுடன்>"}
//
// சேவையக ரகசியங்கள் (Cloudflare Worker secrets):
//   MSG91_AUTHKEY     — கணக்கின் Auth Key (access-token சரிபார்ப்பு; secret)
//   MSG91_WIDGET_ID   — LOGINOTP widget-இன் Widget ID (உலாவிக்குத் தரப்படும் — public)
//   MSG91_WIDGET_TOKEN — அந்த widget-இன் tokenAuth (உலாவிக்குத் தரப்படும் — public)
//   FIREBASE_SA       — Firebase service account JSON (custom token கையொப்பம்; secret)
// இவை இல்லாமல் endpoint-கள் {error:"otp_unavailable"} தரும்; செயலி "விரைவில்" என்று காட்டும்.
// ═══════════════════════════════════════════════════════════════════

const VERIFY_URL = "https://control.msg91.com/api/v5/widget/verifyAccessToken";

export const otpConfigured = (env) =>
  !!(env && env.MSG91_AUTHKEY && env.MSG91_WIDGET_ID && env.MSG91_WIDGET_TOKEN && env.FIREBASE_SA);

// உலாவிக்குத் தரப்படும் widget அமைப்பு (ரகசியம் அல்ல — client-side-ல் பயன்படும்)
export const otpClientConfig = (env) =>
  otpConfigured(env) ? { widgetId: env.MSG91_WIDGET_ID, token: env.MSG91_WIDGET_TOKEN } : null;

// MSG91 திருப்பும் எண் (நாட்டுக்குறி + இலக்கங்கள்) → E.164 ("+919876543210"); தவறெனில் ""
function toE164(mobile) {
  const d = String(mobile || "").replace(/\D/g, "");
  return /^\d{8,15}$/.test(d) ? "+" + d : "";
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

// ── widget access-token → சரிபார் → வெற்றி எனில் Firebase custom token ──
// accessToken = உலாவியின் widget verifyOtp தந்தது (கையொப்பமிட்ட JWT).
// gate(e164) (விருப்பம்) → null = அனுமதி; இல்லையேல் பிழைக் குறி (எ.கா. 1:1 சாதனப் பிணைப்பு மீறல்) — token உருவாக்கப்படாது
export async function verifyWidgetToken(env, accessToken, gate = null) {
  if (!otpConfigured(env)) return { ok: false, error: "otp_unavailable" };
  const tok = String(accessToken || "").trim();
  if (!tok || tok.length > 4096) return { ok: false, error: "badCode" };
  let j = {};
  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ authkey: env.MSG91_AUTHKEY, "access-token": tok }),
    });
    j = await res.json().catch(() => ({}));
  } catch (_) { return { ok: false, error: "network" }; }
  const type = ((j.type || "") + "").toLowerCase();
  if (type !== "success") {
    const m = ((j.message || "") + "").toLowerCase();
    if (m.includes("expire")) return { ok: false, error: "expired" };
    if (m.includes("limit") || m.includes("max")) return { ok: false, error: "tooMany" };
    return { ok: false, error: "badCode" };
  }
  // `message` = MSG91 சரிபார்த்த உண்மை எண் (நாட்டுக்குறியுடன்) — உலாவி சொல்வதை நம்பாமல் இதையே நம்புகிறோம்
  const e164 = toE164(j.message);
  if (!e164) return { ok: false, error: "failed" };
  if (gate) { const deny = await gate(e164); if (deny) return { ok: false, error: deny }; }
  try {
    const uid = await phoneUid(e164);
    const token = await mintCustomToken(env, uid, { phone: e164 });
    return { ok: true, token };
  } catch (_) { return { ok: false, error: "otp_unavailable" }; }
}
