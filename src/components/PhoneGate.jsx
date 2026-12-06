// ═══════════════════════════════════════════════════════════════════
// கைபேசி எண் சரிபார்ப்பு (OTP) + சாதனப் பூட்டுத் திரை (2026-12-06 — உரிமையாளர்: "ஒருவருக்கு ஒரு மொபைல் எண், OTP, சிங்கிள் டிவைஸ் மட்டும்").
//   எண் → சரிபார்ப்பு எண் (SMS = MSG91 widget, உலாவியில்; src/msg91.js) → verifyOtp தரும் access-token
//   → சேவையகம் (worker/src/otp.js) MSG91-இடம் மீண்டும் சரிபார்த்து custom token தரும் → signInCustom
//   (அந்த எண்ணுக்கான நிலையான uid) → சேவையகத்தில் சாதனப் பதிவு (/api/auth/status).
//   அந்த எண் வேறு சாதனத்தில் பதிவாகியிருந்தால் → பூட்டுத் திரை: மாற்றக் கோரிக்கை (நிர்வாகி ஒப்புதல்) / வேறு எண்.
// props: embedded (நுழைவுப் பக்கத்தின் ஒரு படியாக — தலைப்பு/சின்னம் இல்லாமல்), initialPhone, startLocked, onVerified(e164)
// ═══════════════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { useLang } from "../i18n/index.js";
import { normalizePhone } from "./Onboarding.jsx";
import { currentPhone, signOutToAnonymous, signInCustom } from "../firebase.js";
import { apiAuthStatus, apiDeviceRequest, apiOtpVerify, apiOtpPrecheck } from "../api.js";
import { otpSend, otpResend, otpVerify } from "../msg91.js";
import "./onboarding.css";

const RESEND_S = 30;
const OTP_ERRS = new Set(["badNumber", "badCode", "expired", "tooMany", "network", "unavailable", "phoneOther", "deviceOther"]);
const errKey = (e) => {
  const m = (e && e.message) || "";
  if (m === "otp_unavailable") return "unavailable";
  return OTP_ERRS.has(m) ? m : "failed";
};

function fmtSince(ms, lang) {
  if (!ms) return "";
  try { return new Date(ms).toLocaleDateString(lang === "en" ? "en-IN" : lang === "hi" ? "hi-IN" : "ta-IN", { day: "numeric", month: "long", year: "numeric" }); }
  catch (_) { return ""; }
}

export default function PhoneGate({ embedded = false, initialPhone = "", startLocked = null, onVerified = () => {} }) {
  const { lang, t } = useLang();
  const [stage, setStage] = useState(startLocked ? "locked" : currentPhone() ? "done" : "number");
  const [phone, setPhone] = useState(currentPhone() || initialPhone || "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [wait, setWait] = useState(0);
  const [lock, setLock] = useState(startLocked || null);   // {phone, since, requested}
  const codeRef = useRef(null);
  const numRef = useRef(null);

  useEffect(() => { if (wait <= 0) return undefined; const id = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(id); }, [wait]);
  useEffect(() => {
    const el = stage === "code" ? codeRef.current : stage === "number" ? numRef.current : null;
    if (el) { try { el.focus({ preventScroll: true }); } catch (_) { /* ignore */ } }
  }, [stage]);

  // சரிபார்த்த பின் சேவையகத்தில் சாதனப் பதிவு — பூட்டு எனில் அந்தத் திரை; இணையப் பிழை எனில் தொடர் (சேவையகமே பின்னர் தடுக்கும்)
  const settle = async (e164) => {
    let st = null;
    try { st = await apiAuthStatus(); } catch (_) { st = null; }
    if (st && st.device === "locked") {
      setLock({ phone: st.phone, since: st.since, requested: st.requested });
      setStage("locked"); setBusy(false);
      return;
    }
    setStage("done"); setBusy(false);
    onVerified(e164 || currentPhone());
  };

  const send = async (resend = false) => {
    const e164 = normalizePhone(phone);
    if (!e164) { setErr("ob.phone.err"); return; }
    setBusy(true); setErr("");
    // 1:1 பிணைப்பு — OTP (SMS) அனுப்பும் முன்னே சேவையகத்தில் (2026-12-06): எண் வேறு சாதனத்தில் → பூட்டுத் திரை (மாற்றக் கோரிக்கை);
    // இந்தச் சாதனத்தில் ஏற்கனவே வேறு எண் → மறுப்பு. சேவையகம் அடையாவிட்டால் தடுக்காது (otp-verify-இல் மீண்டும் சரிபார்க்கும்).
    if (!resend) {
      let pre = null;
      try { pre = await apiOtpPrecheck(e164); } catch (e) { const k = errKey(e); if (k !== "failed") { setBusy(false); setErr(`otp.err.${k}`); return; } }
      if (pre && pre.state === "phoneOther") { setPhone(e164); setLock({ phone: e164, since: pre.since, requested: !!pre.requested, pre: true }); setStage("locked"); setBusy(false); return; }
      if (pre && pre.state === "deviceOther") { setBusy(false); setErr("otp.err.deviceOther"); return; }
    }
    const r = resend ? await otpResend() : await otpSend(e164);
    setBusy(false);
    if (!r.ok) { setErr(`otp.err.${r.error || "failed"}`); return; }
    setPhone(e164); if (!resend) setCode(""); setStage("code"); setWait(RESEND_S);
  };
  const verify = async () => {
    if (!/^\d{4,6}$/.test(code)) { setErr("otp.err.badCode"); return; }
    setBusy(true); setErr("");
    const v = await otpVerify(code);           // MSG91 widget → access-token
    if (!v.ok) { setBusy(false); setErr(`otp.err.${v.error || "badCode"}`); return; }
    let token = "";
    try { const r = await apiOtpVerify(v.token); token = (r && r.token) || ""; }  // சேவையகம் access-token-ஐ சரிபார் → Firebase custom token
    catch (e) { setBusy(false); setErr(`otp.err.${errKey(e)}`); return; }
    const si = await signInCustom(token, phone);
    if (!si.ok) { setBusy(false); setErr(`otp.err.${si.error || "failed"}`); return; }
    await settle(phone);
  };
  const request = async () => {
    setBusy(true); setErr("");
    try {
      if (lock && lock.pre) {   // OTP-க்கு முன்னே பூட்டு — உள்நுழையாமலே கோரிக்கை (நிர்வாகி ஒப்புதல் பின் மட்டும் மாற்றம்)
        const r = await apiOtpPrecheck(lock.phone, true);
        setLock((l) => ({ ...(l || {}), requested: !!r.requested || !!(l && l.requested) }));
      } else {
        const r = await apiDeviceRequest("");
        setLock((l) => ({ ...(l || {}), requested: !!r.requested || (l && l.requested) }));
        if (!r.requested && r.device && r.device !== "locked") { await settle(currentPhone()); return; }
      }
    } catch (e) { setErr(`otp.err.${errKey(e) === "tooMany" ? "tooMany" : "network"}`); }
    setBusy(false);
  };
  const recheck = async () => {
    setBusy(true); setErr("");
    if (lock && lock.pre) {   // ஒப்புதல் வந்ததா → எண் திரைக்குத் திரும்பி OTP அனுப்பலாம்
      let pre = null; try { pre = await apiOtpPrecheck(lock.phone); } catch (_) { pre = null; }
      if (pre && pre.ok) { setLock(null); setStage("number"); setBusy(false); return; }
      setLock((l) => ({ ...(l || {}), requested: !!(pre && pre.requested) || !!(l && l.requested) })); setBusy(false); return;
    }
    await settle(currentPhone());
  };
  const otherNumber = async () => {
    setBusy(true); setErr("");
    await signOutToAnonymous();
    setLock(null); setPhone(""); setCode(""); setStage("number"); setBusy(false);
  };

  const onKey = (fn) => (e) => { if (e.key === "Enter") { e.preventDefault(); if (!busy) fn(); } };

  const body = (
    <div className="ob-otp" data-otp={stage}>
      {stage === "number" && (<>
        <h1 className="ob-title">{t("otp.title")}</h1>
        <p className="ob-hint">{t("otp.hint")}</p>
        <input ref={numRef} className="ob-input ob-num" data-otp-phone value={phone} maxLength={17} inputMode="tel" type="tel" autoComplete="tel"
          placeholder={t("ob.phone.placeholder")} onChange={(e) => { setPhone(e.target.value.replace(/[^\d+ ]/g, "")); setErr(""); }} onKeyDown={onKey(send)} />
        <button type="button" className="ob-next ob-otp-btn" data-otp-send disabled={busy} onClick={() => send()}>{busy ? t("otp.sending") : t("otp.send")}</button>
      </>)}

      {stage === "code" && (<>
        <h1 className="ob-title">{t("otp.codeTitle")}</h1>
        <p className="ob-hint" data-otp-sent>{t("otp.sentTo", { phone })}</p>
        <input ref={codeRef} className="ob-input ob-num ob-otp-code" data-otp-code value={code} maxLength={6} inputMode="numeric" autoComplete="one-time-code"
          placeholder="••••••" onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setErr(""); }} onKeyDown={onKey(verify)} />
        <button type="button" className="ob-next ob-otp-btn" data-otp-verify disabled={busy} onClick={verify}>{busy ? t("otp.verifying") : t("otp.verify")}</button>
        <div className="ob-otp-links">
          {wait > 0
            ? <span className="ob-hint" data-otp-wait>{t("otp.resendIn", { s: wait })}</span>
            : <button type="button" className="ob-link" data-otp-resend disabled={busy} onClick={() => send(true)}>{t("otp.resend")}</button>}
          <button type="button" className="ob-link" data-otp-change disabled={busy} onClick={() => { setStage("number"); setCode(""); setErr(""); }}>{t("otp.change")}</button>
        </div>
      </>)}

      {stage === "done" && (
        <p className="ob-confirm" data-otp-done><Check size={18} strokeWidth={2.6} style={{ verticalAlign: "-3px" }} /> {t("otp.done", { phone: currentPhone() || phone })}</p>
      )}

      {stage === "locked" && (<>
        <h1 className="ob-title" data-otp-locked>{t("lock.title")}</h1>
        <p className="ob-hint">{t("lock.body")}</p>
        {lock && (lock.phone || lock.since) ? <p className="ob-hint">{lock.phone}{lock.since ? ` · ${t("lock.since", { date: fmtSince(lock.since, lang) })}` : ""}</p> : null}
        {lock && lock.requested
          ? <p className="ob-confirm" data-lock-requested>{t("lock.requested")}</p>
          : <button type="button" className="ob-next ob-otp-btn" data-lock-request disabled={busy} onClick={request}>{t("lock.request")}</button>}
        <div className="ob-otp-links">
          <button type="button" className="ob-link" data-lock-recheck disabled={busy} onClick={recheck}>{t("lock.retry")}</button>
          <button type="button" className="ob-link" data-lock-other disabled={busy} onClick={otherNumber}>{t("lock.other")}</button>
        </div>
      </>)}

      {err ? <p className="ob-error" role="alert" data-otp-error>{t(err)}</p> : null}
    </div>
  );

  if (embedded) return body;
  return (
    <main className="ob-shell" data-phone-gate lang={lang}>
      <header className="ob-top">
        <span className="ob-back" aria-hidden="true" style={{ visibility: "hidden" }} />
        <img className="ob-logo" src="/logo/sathya-astro.webp" alt="தமிழ் நண்பன் அஸ்ட்ரோ" width="328" height="328" />
        <span className="ob-back" aria-hidden="true" style={{ visibility: "hidden" }}><ShieldCheck size={20} /></span>
      </header>
      <section className="ob-card">{body}</section>
    </main>
  );
}
