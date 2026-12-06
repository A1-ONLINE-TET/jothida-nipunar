// ═══════════════════════════════════════════════════════════════════
// ஒரு கைபேசி எண் = ஒரு சாதனம் (2026-12-06 — உரிமையாளர்: "ஒருவருக்கு ஒரு மொபைல் எண், OTP, சிங்கிள் டிவைஸ் மட்டும்").
// ───────────────────────────────────────────────────────────────────
// PHONE_LOGIN = "on" (wrangler.toml) ஆனால்:
//   • ஒவ்வொரு API அழைப்பின் Firebase ID token-இலும் சரிபார்த்த `phone_number` இருக்க வேண்டும் (OTP வழி உள்நுழைவு) —
//     இல்லையேல் 401 {error:"phone_required"} → செயலி OTP திரையைக் காட்டும்.
//   • அழைப்பின் `X-Device-Id` (சாதனத்தில் ஒருமுறை உருவாகும் சீரற்ற 128-bit எண், src/device.js) அந்த எண்ணுக்கு முதலில் பதிவான
//     சாதனத்துடன் பொருந்த வேண்டும் — வேறு சாதனம் → 423 {error:"device_locked"}. முதல் சரிபார்த்த அழைப்பே சாதனத்தைப் பதியும்.
//   • சாதனம் மாற்ற (புதிய கைபேசி / செயலியை மீண்டும் நிறுவியது) = பயனர் கோரிக்கை → நிர்வாகி (BRIDGE_ADMINS) ஒப்புதல் →
//     பழைய பதிவு நீக்கம் → அடுத்த உள்நுழைவு புதிய சாதனத்தைப் பதியும். தானியங்கி மாற்றம் இல்லை (வேண்டுமென்றே).
// பதிவு = BridgeHub Durable Object-இன் `devlock` அட்டவணை (strongly consistent — இரு சாதனங்கள் ஒரே நேரத்தில் பதிய முடியாது);
// ஒவ்வொரு isolate-உம் சரியான பொருத்தத்தை 10 நிமிடம் நினைவில் வைக்கும் — ஒவ்வொரு அழைப்புக்கும் DO அழைப்பு இல்லை.
// DO அடைய முடியாவிட்டால் அழைப்பு தடுக்கப்படாது (பதிவும் இல்லை) — சேவை நிற்கக் கூடாது.
// ═══════════════════════════════════════════════════════════════════

export const phoneLoginOn = (env) => String((env && env.PHONE_LOGIN) || "").toLowerCase() === "on";

// சரிபார்த்த எண் இல்லாமலும் அழைக்கக்கூடியவை: நிலை அறிதல், சாதன மாற்றக் கோரிக்கை, OTP அனுப்பு/சரிபார், முகப்பின் பொது வானியல் எண்கள்
export const OPEN_PATHS = new Set([
  "/api/auth/status", "/api/auth/device-request",
  "/api/auth/otp-config", "/api/auth/otp-precheck", "/api/auth/otp-verify",
  "/api/eph-grid",
]);

// OTP அனுப்பும் முன் (பதிவு இல்லாமல்): இந்த எண் + இந்தச் சாதனம் 1:1 ஆக இருக்க முடியுமா?
// → { state: "ok" | "phoneOther" (எண் வேறு சாதனத்தில்) | "deviceOther" (சாதனத்தில் வேறு எண்) | "unchecked" (hub அடையவில்லை — தடுக்காது), at?, requested? }
export async function precheckDevice(phone, device, hubCall) {
  if (!/^\+\d{8,15}$/.test(phone || "")) return { state: "badPhone" };
  if (!device) return { state: "device_required" };
  let res = null;
  try { res = await hubCall("_dev", { uid: "pre", internal: true }, { op: "pre", phone, device }); } catch (_) { res = null; }
  if (!res || !res.j || !res.j.ok) return { state: "unchecked" };
  const r = res.j.r || {};
  return { state: r.state || "unchecked", at: r.at || null, requested: !!r.requested };
}

export function deviceIdOf(request) {
  const v = String(request.headers.get("X-Device-Id") || "").toLowerCase();
  return /^[a-f0-9]{32}$/.test(v) ? v : "";
}
export function phoneOf(user) {
  // Firebase phone provider → `phone_number`; MSG91 custom-token → `phone` claim (worker/src/otp.js)
  const p = (user && (user.phone_number || user.phone)) || "";
  return typeof p === "string" && /^\+\d{8,15}$/.test(p) ? p : "";
}
export function maskPhone(p) {
  const s = String(p || "");
  return s.length > 6 ? `${s.slice(0, 3)}••••••${s.slice(-4)}` : "••••";
}

const CACHE_MS = 10 * 60 * 1000;
const cache = new Map();   // uid → {phone, device, exp}
export function _clearDeviceCache() { cache.clear(); }

// hubCall(action, id, body) → {status, j:{ok, r, error}}
// → { state: "ok" | "new" | "locked" | "phone_required" | "device_required" | "unchecked", phone, at?, requested? }
export async function checkDevice(user, device, hubCall) {
  const phone = phoneOf(user);
  if (!phone) return { state: "phone_required", phone: "" };
  if (!device) return { state: "device_required", phone };
  const uid = user.sub;
  const c = cache.get(uid);
  if (c && c.exp > Date.now() && c.phone === phone && c.device === device) return { state: "ok", phone };
  let res = null;
  try { res = await hubCall("_dev", { uid, internal: true }, { op: "check", phone, device }); } catch (_) { res = null; }
  if (!res || !res.j || !res.j.ok) return { state: "unchecked", phone };
  const r = res.j.r || {};
  if (r.state === "ok" || r.state === "new") {
    if (cache.size > 5000) cache.clear();
    cache.set(uid, { phone, device, exp: Date.now() + CACHE_MS });
    return { state: r.state, phone };
  }
  cache.delete(uid);
  return { state: "locked", phone, at: r.at || null, requested: !!r.requested };
}

// API வாயில்: null = அனுமதி; இல்லையேல் {status, json}
export async function deviceGate(env, user, request, path, hubCall) {
  if (!phoneLoginOn(env) || OPEN_PATHS.has(path)) return null;
  const r = await checkDevice(user, deviceIdOf(request), hubCall);
  if (r.state === "phone_required" || r.state === "device_required") return { status: 401, json: { error: r.state } };
  if (r.state === "locked") return { status: 423, json: { error: "device_locked" } };
  return null;
}
