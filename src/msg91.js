// ═══════════════════════════════════════════════════════════════════
// MSG91 OTP Widget — உலாவிப் பக்க மடிப்பு (2026-12-06; உரிமையாளர்: இருக்கும் LOGINOTP widget).
// நமது சொந்தத் தமிழ் OTP திரை (PhoneGate) அப்படியே — widget headless (`exposeMethods`) ஆக இயங்கும்,
// MSG91-இன் சொந்த UI காட்டப்படாது. widgetId + tokenAuth சேவையகத்திலிருந்து (/api/auth/otp-config).
//   otpSend(e164)  → SMS அனுப்பு
//   otpResend()    → மீண்டும் அனுப்பு
//   otpVerify(code)→ சரிபார் → வெற்றி எனில் {ok, token: access-token} (சேவையகம் இதை MSG91-இடம் மீண்டும் சரிபார்க்கும்)
// ⚠ LOGINOTP widget அமைப்பில் captcha அணைந்திருக்க வேண்டும் (headless custom UI-க்கு).
// ═══════════════════════════════════════════════════════════════════
import { apiOtpConfig } from "./api.js";

const SCRIPT = "https://verify.msg91.com/otp-provider.js";
let initPromise = null;

function injectScript(src) {
  return new Promise((resolve, reject) => {
    if (typeof document === "undefined") return reject(new Error("otp_unavailable"));
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src; s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("otp_unavailable"));
    document.head.appendChild(s);
  });
}
function waitFor(name, ms = 6000) {
  return new Promise((resolve, reject) => {
    const t0 = Date.now();
    (function chk() {
      if (typeof window !== "undefined" && typeof window[name] === "function") return resolve();
      if (Date.now() - t0 > ms) return reject(new Error("otp_unavailable"));
      setTimeout(chk, 100);
    })();
  });
}

// widget ஒரு முறை ஏற்றி init — அடுத்த அழைப்புகள் அதே உறுதியை மீண்டும் பயன்படுத்தும் (தோல்வி எனில் மீண்டும் முயலலாம்)
function ready() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    let cfg = null;
    try { cfg = await apiOtpConfig(); } catch (_) { cfg = null; }
    if (!cfg || !cfg.ok || !cfg.widgetId || !cfg.token) throw new Error("otp_unavailable");
    await injectScript(SCRIPT);
    await waitFor("initSendOTP");
    window.initSendOTP({
      widgetId: cfg.widgetId,
      tokenAuth: cfg.token,
      exposeMethods: true,
      success: () => {},
      failure: () => {},
    });
    await waitFor("sendOtp");
  })().catch((e) => { initPromise = null; throw e; });
  return initPromise;
}

function mapErr(e) {
  const m = ((e && (e.message || e.msg || e.type)) || "").toString().toLowerCase();
  if (m.includes("expire")) return "expired";
  if (m.includes("limit") || m.includes("max") || m.includes("attempt")) return "tooMany";
  if (m.includes("invalid") || m.includes("not match") || m.includes("mismatch") || m.includes("wrong") || m.includes("incorrect")) return "badCode";
  if (m.includes("network")) return "network";
  return "failed";
}

// e164 = "+9198…"; MSG91 identifier = நாட்டுக்குறியுடன், + இல்லாமல் ("9198…")
export async function otpSend(e164) {
  try { await ready(); } catch (_) { return { ok: false, error: "unavailable" }; }
  const id = String(e164 || "").replace(/^\+/, "");
  return new Promise((resolve) => {
    try { window.sendOtp(id, () => resolve({ ok: true }), (e) => resolve({ ok: false, error: mapErr(e) })); }
    catch (_) { resolve({ ok: false, error: "failed" }); }
  });
}
export async function otpResend() {
  try { await ready(); } catch (_) { return { ok: false, error: "unavailable" }; }
  return new Promise((resolve) => {
    try { window.retryOtp(null, () => resolve({ ok: true }), (e) => resolve({ ok: false, error: mapErr(e) })); }
    catch (_) { resolve({ ok: false, error: "failed" }); }
  });
}
export async function otpVerify(code) {
  try { await ready(); } catch (_) { return { ok: false, error: "unavailable" }; }
  return new Promise((resolve) => {
    try {
      window.verifyOtp(String(code || "").trim(), (data) => {
        const at = (data && (data.message || data["access-token"] || data.accessToken)) || (typeof data === "string" ? data : "");
        resolve(at ? { ok: true, token: at } : { ok: false, error: "failed" });
      }, (e) => resolve({ ok: false, error: mapErr(e) }));
    } catch (_) { resolve({ ok: false, error: "failed" }); }
  });
}
