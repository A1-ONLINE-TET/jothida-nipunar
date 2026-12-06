// ═══════════════════════════════════════════════════════════════════
// கைபேசி எண் சரிபார்ப்பு (OTP) + சாதனப் பூட்டுத் திரை (2026-12-06 — உரிமையாளர்: "ஒருவருக்கு ஒரு மொபைல் எண், OTP, சிங்கிள் டிவைஸ் மட்டும்").
//   எண் → 6 இலக்கச் சரிபார்ப்பு எண் (Firebase Phone Auth; மறைந்த reCAPTCHA) → சேவையகத்தில் சாதனப் பதிவு (/api/auth/status).
//   அந்த எண் வேறு சாதனத்தில் பதிவாகியிருந்தால் → பூட்டுத் திரை: மாற்றக் கோரிக்கை (நிர்வாகி ஒப்புதல்) / வேறு எண்.
// props: embedded (நுழைவுப் பக்கத்தின் ஒரு படியாக — தலைப்பு/சின்னம் இல்லாமல்), initialPhone, startLocked, onVerified(e164)
// ═══════════════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { useLang } from "../i18n/index.js";
import { normalizePhone } from "./Onboarding.jsx";
import { sendPhoneCode, confirmPhoneCode, resetPhoneVerifier, currentPhone, signOutToAnonymous } from "../firebase.js";
import { apiAuthStatus, apiDeviceRequest } from "../api.js";
import "./onboarding.css";

const RESEND_S = 30;
const BOX_ID = "jn-recaptcha";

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

  useEffect(() => () => resetPhoneVerifier(), []);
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

  const send = async () => {
    const e164 = normalizePhone(phone);
    if (!e164) { setErr("ob.phone.err"); return; }
    setBusy(true); setErr("");
    const r = await sendPhoneCode(e164, BOX_ID, lang);
    setBusy(false);
    if (!r.ok) { setErr(`otp.err.${r.error}`); return; }
    setPhone(e164); setCode(""); setStage("code"); setWait(RESEND_S);
  };
  const verify = async () => {
    if (!/^\d{6}$/.test(code)) { setErr("otp.err.badCode"); return; }
    setBusy(true); setErr("");
    const r = await confirmPhoneCode(code);
    if (!r.ok) { setBusy(false); setErr(`otp.err.${r.error}`); return; }
    await settle(r.phone || phone);
  };
  const request = async () => {
    setBusy(true); setErr("");
    try { const r = await apiDeviceRequest(""); setLock((l) => ({ ...(l || {}), requested: !!r.requested || (l && l.requested) })); if (!r.requested && r.device && r.device !== "locked") { await settle(currentPhone()); return; } }
    catch (_) { setErr("otp.err.network"); }
    setBusy(false);
  };
  const recheck = async () => { setBusy(true); setErr(""); await settle(currentPhone()); };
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
        <button type="button" className="ob-next ob-otp-btn" data-otp-send disabled={busy} onClick={send}>{busy ? t("otp.sending") : t("otp.send")}</button>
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
            : <button type="button" className="ob-link" data-otp-resend disabled={busy} onClick={send}>{t("otp.resend")}</button>}
          <button type="button" className="ob-link" data-otp-change disabled={busy} onClick={() => { resetPhoneVerifier(); setStage("number"); setCode(""); setErr(""); }}>{t("otp.change")}</button>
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
      <div id={BOX_ID} />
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
