import { useEffect, useState } from "react";
import { CloudUpload, ShieldCheck, FileText, MessageSquare, Trash2, ChevronRight, LogOut, Languages, Check, Bell, Bookmark, MessageCircle, MapPin, Gift, Wallet, Moon, Type } from "lucide-react";
import { getAppearance, setAppearance } from "../appearance.js";
import { loadReadings, saveReadings } from "./ChatScreen.jsx";
import { pushSupported, pushStatus, enablePush, disablePush } from "../push.js";
import { payStatus, payFor, isTwa } from "../pay.js";
import { memberUntil } from "../products.js";
import { getLicenses } from "../license.js";
import { apiWaStatus, apiWaSubscribe, apiWaUpdate, apiWaUnsubscribe, apiPushUnsubscribe, apiBridge } from "../api.js";
import {
  accountInfo, googleLinkAvailable, linkGoogle, signOutToAnonymous, deleteAccountData, onUser,
} from "../firebase.js";
import { sendReport } from "../report.js";
import { useLang, LANGS } from "../i18n/index.js";
import { searchPlacesOSM } from "../almanac.js";
import { saveNowPlace, clearNowPlace, zoneForNowPlace, zoneOffsetHours, deviceOffsetHours } from "../now-place.js";

// கணக்குப் பக்கத்தின் கீழ்ப் பகுதி: சாதனம் மாறினாலும் ஜாதகங்களைக் காக்கும் Google இணைப்பு,
// தனியுரிமை / விதிமுறைகள், கருத்து அனுப்புதல், "என் தரவை நீக்கு". (Play Store கோரும் பகுதிகள்.)

const rowBtn = {
  display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 48, padding: "10px 4px",
  background: "none", border: "none", borderTop: "1px solid #efe4d6", cursor: "pointer", textAlign: "left",
  fontFamily: "inherit", fontSize: 14, fontWeight: 600, color: "#1f2d4d", textDecoration: "none",
};
const pill = (solid) => ({
  minHeight: 40, padding: "0 18px", borderRadius: 999, cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, fontWeight: 700,
  border: solid ? "none" : "1px solid #f6c99c", background: solid ? "#f07a1f" : "#ffffff", color: solid ? "#ffffff" : "#f07a1f",
});
const note = (kind) => ({
  fontSize: 13, lineHeight: 1.65, padding: "10px 12px", borderRadius: 12, marginTop: 10,
  ...(kind === "good" ? { background: "#e6f5e8", border: "1px solid #cfead3", color: "#1e7d32" }
    : kind === "bad" ? { background: "#fdecea", border: "1px solid #f8d2cf", color: "#d32f2f" }
    : { background: "#fdf9f3", border: "1px solid #efe4d6", color: "#3b4a66" }),
});

// இணைப்புப் பிழைக் குறியீடு → மொழி key (காட்சி உரை t() வழியே)
const LINK_ERR_KEY = {
  cancelled: "acct.err.cancelled",
  blocked: "acct.err.blocked",
  network: "acct.err.network",
  "in-use": "acct.err.inUse",
  unavailable: "acct.err.unavailable",
  failed: "acct.err.failed",
};

// இன்றைய பஞ்சாங்கத்தின் ஊர் (2026-12-05; src/now-place.js): இப்போதைய ஊர் + எங்கிருந்து (தேர்வு/பிறப்பு/மண்டலம்/இயல்பு), OSM தேடல், "தானாக".
// விதி: தேர்ந்த ஊரின் மண்டல நேரம் சாதனக் கடிகாரத்துடன் ஒன்றாக இருக்க வேண்டும் — இல்லையேல் சேமிக்காது (இடம் + கடிகாரம் ஒரே மண்டலம்).
function NowPlaceCard({ card, cardTitle, nowPlace, guessZone, t, note }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    const s = q.trim();
    if (s.length < 3) { setResults([]); return; }
    let alive = true; setBusy(true);
    const id = setTimeout(() => { searchPlacesOSM(s).then((r) => { if (alive) { setResults((r || []).slice(0, 6)); setBusy(false); } }).catch(() => { if (alive) { setResults([]); setBusy(false); } }); }, 350);
    return () => { alive = false; clearTimeout(id); };
  }, [q]);
  if (!nowPlace) return null;
  const pick = (r) => {
    const tz = zoneForNowPlace(r.countryCode, r.lat, r.lon, guessZone);
    const off = zoneOffsetHours(tz);
    if (off == null || Math.abs(off - deviceOffsetHours()) >= 0.01) { setMsg({ kind: "err", text: t("acct.place.mismatch") }); return; }
    saveNowPlace({ name: r.shortLabel || r.label || "", lat: r.lat, lon: r.lon, tz });
    setQ(""); setResults([]); setMsg({ kind: "ok", text: t("acct.place.saved") });
  };
  return (
    <div data-now-place-card style={{ ...card, marginTop: 14 }}>
      <div style={{ ...cardTitle, display: "flex", alignItems: "center", gap: 8 }}><MapPin size={17} /> {t("acct.place.title")}</div>
      <div data-now-place-current style={{ fontSize: 14, fontWeight: 700, color: "#1e2a3b", lineHeight: 1.6 }}>{t("acct.place.now", { name: nowPlace.name })}</div>
      <div style={{ fontSize: 12.5, color: "#5a6478", lineHeight: 1.6 }}>{t(`acct.place.src.${nowPlace.source || "default"}`)}</div>
      {nowPlace.away ? <div style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.65, marginTop: 8 }}>{t("acct.place.hint")}</div> : null}
      <input data-now-place-input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("acct.place.search")} aria-label={t("acct.place.search")}
        style={{ width: "100%", boxSizing: "border-box", marginTop: 10, minHeight: 40, padding: "9px 12px", borderRadius: 10, border: "1px solid #e3d9cc", fontSize: 14, fontFamily: "inherit", background: "#fff" }} />
      {busy ? <div style={{ fontSize: 12.5, color: "#5a6478", marginTop: 6 }}>…</div> : null}
      {!busy && q.trim().length >= 3 && results.length === 0 ? <div style={{ fontSize: 12.5, color: "#5a6478", marginTop: 6 }}>{t("acct.place.none")}</div> : null}
      {results.length > 0 ? (
        <div style={{ marginTop: 6, border: "1px solid #eee4d8", borderRadius: 10, overflow: "hidden", background: "#fff" }}>
          {results.map((r, i) => (
            <button key={i} data-now-place-result onClick={() => pick(r)} style={{ display: "block", width: "100%", textAlign: "left", minHeight: 40, padding: "9px 12px", border: "none", borderBottom: i < results.length - 1 ? "1px solid #f6efe6" : "none", background: "transparent", fontSize: 13.5, fontFamily: "inherit", color: "#1e2a3b", cursor: "pointer" }}>{r.label || r.shortLabel}</button>
          ))}
        </div>
      ) : null}
      {nowPlace.source === "set" ? (
        <button data-now-place-auto onClick={() => { clearNowPlace(); setMsg({ kind: "ok", text: t("acct.place.saved") }); }}
          style={{ marginTop: 10, minHeight: 38, padding: "8px 14px", borderRadius: 999, border: "1px solid #ffd6bc", background: "#fff", color: "#c44f0e", fontWeight: 700, fontSize: 13, fontFamily: "inherit", cursor: "pointer" }}>{t("acct.place.auto")}</button>
      ) : null}
      {msg ? <div style={note(msg.kind)}>{msg.text}</div> : null}
    </div>
  );
}

// நண்பர் பரிந்துரை + பணப்பை இருப்பு (2026-12-05) — கட்டணம் இயக்கத்தில் இருக்கும்போது மட்டும் (பரிசு உண்மைக் கட்டணத்துக்குப் பின்தான்; சோதனைக் காலம்/Android app-இல் மறைவு)
// தோற்றம் (2026-12-05): இருண்ட தோற்றம் + எழுத்து அளவு — சாதனத்தில் மட்டும் (src/appearance.js)
function AppearanceCard({ card, cardTitle, rowBtn, t }) {
  const [ap, setAp] = useState(getAppearance);
  const pick = (patch) => setAp(setAppearance(patch));
  const chip = (on) => ({ flex: 1, minHeight: 40, borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontWeight: 700, border: on ? "1.5px solid #f07a1f" : "1px solid #efe4d6", background: on ? "#fff2e8" : "#ffffff", color: on ? "#d9610e" : "#3b4a66" });
  return (
    <div data-appearance-card style={{ ...card, marginTop: 14, padding: "16px 16px 12px" }}>
      <div style={{ ...cardTitle, display: "flex", alignItems: "center", gap: 8 }}><Moon size={17} /> {t("acct.look.title")}</div>
      <button data-dark-toggle aria-pressed={ap.dark} onClick={() => pick({ dark: !ap.dark })} style={{ ...rowBtn, borderTop: "none", alignItems: "center" }}>
        <span style={{ flex: 1 }}>{t("acct.look.dark")}</span>
        <span aria-hidden="true" style={{ width: 44, height: 26, borderRadius: 999, background: ap.dark ? "#f07a1f" : "#d6dbe4", position: "relative", flexShrink: 0, transition: "background .2s" }}>
          <span style={{ position: "absolute", top: 3, left: ap.dark ? 21 : 3, width: 20, height: 20, borderRadius: 999, background: "#ffffff", transition: "left .2s" }} />
        </span>
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600, color: "#1f2d4d", margin: "10px 0 8px" }}><Type size={16} /> {t("acct.look.font")}</div>
      <div style={{ display: "flex", gap: 6 }}>
        {[["s", 13], ["m", 15], ["l", 17], ["xl", 19]].map(([k, px]) => (
          <button key={k} data-font={k} aria-pressed={ap.font === k} aria-label={t(`acct.look.f.${k}`)} onClick={() => pick({ font: k })} style={{ ...chip(ap.font === k), fontSize: px }}>{t("acct.look.glyph")}</button>
        ))}
      </div>
    </div>
  );
}

function ReferralCard({ card, cardTitle, t, onOpenBridge }) {
  const [info, setInfo] = useState(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    let alive = true;
    (async () => {
      const ps = await payStatus().catch(() => ({ enabled: false }));
      if (!ps.enabled) return;
      const st = await apiBridge("status").catch(() => null);
      if (!st || !st.enabled || !st.pay) return;
      const r = await apiBridge("refInfo").catch(() => null);
      if (alive && r && r.code) { setInfo(r); try { localStorage.setItem("jn_ref_link", r.link); } catch (_) { /* ignore */ } } // பகிர்வுகளில் இணைப்பு (share-card withSiteLink)
    })();
    return () => { alive = false; };
  }, []);
  if (!info) return null;
  const rs = (p) => `₹${Math.round(p) / 100}`;
  const text = t("ref.shareText", { link: info.link });
  const share = async () => {
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  const copy = async () => { try { await navigator.clipboard.writeText(info.link); setMsg(t("ref.copied")); } catch (_) { setMsg(info.link); } };
  return (
    <div data-ref-card style={{ ...card, marginTop: 14, padding: 16 }}>
      <div style={{ ...cardTitle, display: "flex", alignItems: "center", gap: 8 }}><Gift size={17} /> {t("ref.title")}</div>
      <div style={{ fontSize: 13.5, lineHeight: 1.7, color: "#3b4a66" }}>{t("ref.lead", { b: rs(info.bonus), m: rs(info.minPay) })}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
        <span style={{ fontSize: 13, color: "#5a6478" }}>{t("ref.code")}</span>
        <b data-ref-code style={{ fontSize: 17, letterSpacing: 2, color: "#1e2a3b", fontVariantNumeric: "tabular-nums", background: "#fff2e8", border: "1px dashed #f6c99c", borderRadius: 8, padding: "4px 10px" }}>{info.code}</b>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button data-ref-share onClick={share} style={pill(true)}>{t("ref.share")}</button>
        <button data-ref-copy onClick={copy} style={pill(false)}>{t("ref.copy")}</button>
      </div>
      {msg ? <div style={note("good")}>{msg}</div> : null}
      <div data-ref-stats style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.7, marginTop: 10 }}>{t("ref.stats", { n: info.joined, r: rs(info.earned) })}</div>
      {info.invited === "pending" ? <div style={note("")}>{t("ref.youPending", { b: rs(info.bonus), m: rs(info.minPay) })}</div> : null}
      <button data-ref-wallet onClick={onOpenBridge} style={{ ...rowBtn, marginTop: 8 }}>
        <Wallet size={17} /><span style={{ flex: 1 }}>{t("ref.wallet", { b: rs(info.balance) })}<span style={{ display: "block", fontSize: 12, fontWeight: 500, color: "#5a6478", lineHeight: 1.5 }}>{t("ref.walletSub")}</span></span><ChevronRight size={18} />
      </button>
    </div>
  );
}

export default function AccountExtras({ card, cardTitle, profileCount = 0, onWiped = () => {}, pushExtra = null, nowPlace = null, guessZone = null, onOpenBridge = () => {} }) {
  const { lang, t, setLang } = useLang();
  // கைபேசி அறிவிப்புகள் (2026-12-02): சேவையகம் enabled எனில் மட்டும் toggle-கள்; prefs சேவையகத்தில்
  const [push, setPush] = useState({ loaded: false, enabled: false, publicKey: "", prefs: null });
  const [pushMsg, setPushMsg] = useState(null);
  useEffect(() => { let alive = true; pushStatus().then((st) => { if (alive) setPush({ loaded: true, enabled: !!st.enabled, publicKey: st.publicKey || "", prefs: st.prefs || null }); }); return () => { alive = false; }; }, []);
  const togglePush = async (key) => {
    if (busy) return;
    const cur = push.prefs || { morning: false, evening: false, special: false };
    const next = { ...cur, [key]: !cur[key] };
    const anyOn = next.morning || next.evening || next.special;
    setBusy("push"); setPushMsg(null);
    try {
      if (!pushSupported()) { setPushMsg({ kind: "bad", text: t("acct.notif.unsupported") }); return; }
      const r = anyOn ? await enablePush(next, { lang, ...(pushExtra || {}) }, push.publicKey) : await disablePush();
      if (r && r.ok) { setPush((p) => ({ ...p, prefs: anyOn ? next : null })); setPushMsg({ kind: "good", text: t("acct.notif.saved") }); }
      else setPushMsg({ kind: "bad", text: r && r.error === "denied" ? t("acct.notif.denied") : t("acct.notif.fail") });
    } catch (_) { setPushMsg({ kind: "bad", text: t("acct.notif.fail") }); }
    finally { setBusy(""); }
  };
  // WhatsApp தினசரிப் பஞ்சாங்கம் (2026-12-03): மாதச் சந்தா — சேவையகம் `/api/wa/*` (KV `RL` + WA_TOKEN/WA_PHONE_ID இருந்தால் enabled)
  const [wa, setWa] = useState({ loaded: false, enabled: false, pay: false, price: 0, days: 30, sub: null });
  const [waPhone, setWaPhone] = useState("");
  const [waFmt, setWaFmt] = useState("text");
  const [waMsg, setWaMsg] = useState(null);
  const [waConfirm, setWaConfirm] = useState(false);
  useEffect(() => {
    let alive = true;
    apiWaStatus().then((st) => { if (!alive) return; setWa({ loaded: true, enabled: !!st.enabled, pay: !!st.pay, price: Number(st.price) || 0, days: Number(st.days) || 30, sub: st.sub || null }); if (st.sub && st.sub.format) setWaFmt(st.sub.format); })
      .catch(() => { if (alive) setWa((w) => ({ ...w, loaded: true, enabled: false })); });
    return () => { alive = false; };
  }, []);
  useEffect(() => { if (!waPhone && pushExtra && pushExtra.phone) setWaPhone(String(pushExtra.phone).replace(/\D/g, "").slice(-10)); }, [pushExtra && pushExtra.phone]); // eslint-disable-line react-hooks/exhaustive-deps
  const waDigits = waPhone.replace(/\D/g, "");
  const waPhoneOk = waDigits.length === 10 && /^[6-9]/.test(waDigits);
  const waSubscribe = async () => {
    if (busy) return;
    if (!waPhoneOk) { setWaMsg({ kind: "bad", text: t("acct.wa.badPhone") }); return; }
    if (wa.pay && isTwa()) { setWaMsg({ kind: "", text: t("acct.wa.webOnly") }); return; }
    setBusy("wa"); setWaMsg(null);
    try {
      let proof = {};
      if (wa.pay && !memberUntil(getLicenses())) { // ஆண்டு உறுப்பினர் → கட்டணம் இல்லை (சேவையகம் token-ஐச் சரிபார்க்கும்)
        const ps = await payStatus();
        if (!ps.enabled) { setWaMsg({ kind: "", text: t("acct.wa.webOnly") }); return; }
        proof = await payFor("wa_month", { name: (pushExtra && pushExtra.name) || "", description: t("acct.wa.payDesc") });
      }
      const r = await apiWaSubscribe({ ...proof, phone: waDigits, format: waFmt, lang, geo: pushExtra && pushExtra.geo, nakIdx: pushExtra ? pushExtra.nakIdx : null, moonRashiIdx: pushExtra ? pushExtra.moonRashiIdx : null, name: (pushExtra && pushExtra.name) || "", bday: (pushExtra && pushExtra.bday) || "" });
      if (r && r.ok) { setWa((w) => ({ ...w, sub: r.sub })); setWaMsg({ kind: "good", text: r.welcome ? t("acct.wa.welcome") : t("acct.wa.saved") }); }
      else setWaMsg({ kind: "bad", text: r && r.error === "bad phone" ? t("acct.wa.badPhone") : t("acct.wa.fail") });
    } catch (e) { if (!/cancelled/.test(String(e && e.message))) setWaMsg({ kind: "bad", text: t("acct.wa.fail") }); }
    finally { setBusy(""); }
  };
  const waChange = async (body) => {
    if (busy) return;
    setBusy("wa"); setWaMsg(null);
    try {
      const r = await apiWaUpdate(body);
      if (r && r.ok) { setWa((w) => ({ ...w, sub: r.sub })); if (r.sub && r.sub.format) setWaFmt(r.sub.format); setWaMsg({ kind: "good", text: t("acct.wa.saved") }); }
      else setWaMsg({ kind: "bad", text: t("acct.wa.fail") });
    } catch (_) { setWaMsg({ kind: "bad", text: t("acct.wa.fail") }); }
    finally { setBusy(""); }
  };
  const waStop = async () => {
    if (busy) return;
    setBusy("wa"); setWaMsg(null); setWaConfirm(false);
    try {
      const r = await apiWaUnsubscribe();
      if (r && r.ok) { setWa((w) => ({ ...w, sub: null })); setWaMsg({ kind: "", text: t("acct.wa.stopped") }); }
      else setWaMsg({ kind: "bad", text: t("acct.wa.fail") });
    } catch (_) { setWaMsg({ kind: "bad", text: t("acct.wa.fail") }); }
    finally { setBusy(""); }
  };
  const [info, setInfo] = useState(accountInfo);
  const [canLink, setCanLink] = useState(false);
  const [busy, setBusy] = useState("");
  const [linkMsg, setLinkMsg] = useState(null);       // { kind, text }
  const [fbOpen, setFbOpen] = useState(false);
  const [fbText, setFbText] = useState("");
  const [fbMsg, setFbMsg] = useState(null);
  const [delOpen, setDelOpen] = useState(false);
  const [delMsg, setDelMsg] = useState(null);
  // சேமித்த பதில்கள் (அரட்டையின் "சேமி"; சாதனத்தில் மட்டும்) — 2026-12-03
  const [readings, setReadings] = useState(loadReadings);
  const [openReading, setOpenReading] = useState(-1);
  const delReading = (i) => { const next = readings.filter((_, j) => j !== i); setReadings(next); saveReadings(next); setOpenReading(-1); };
  const fmtAt = (ms) => new Date(ms).toLocaleDateString(lang === "en" ? "en-IN" : lang === "hi" ? "hi-IN" : "ta-IN", { day: "numeric", month: "long", year: "numeric" });

  useEffect(() => onUser(() => setInfo(accountInfo())), []);
  useEffect(() => { let alive = true; googleLinkAvailable().then((ok) => { if (alive) setCanLink(ok); }); return () => { alive = false; }; }, []);

  const doLink = async () => {
    if (busy) return;
    setBusy("link"); setLinkMsg(null);
    const r = await linkGoogle();
    setBusy(""); setInfo(accountInfo());
    if (r.ok) setLinkMsg({ kind: "good", text: r.switched ? t("acct.linkSwitched") : t("acct.linkDone") });
    else setLinkMsg({ kind: r.error === "cancelled" ? "plain" : "bad", text: t(LINK_ERR_KEY[r.error] || LINK_ERR_KEY.failed) });
  };
  const doSignOut = async () => {
    if (busy) return;
    if (!window.confirm(t("acct.signOutConfirm"))) return;
    setBusy("out"); await signOutToAnonymous(); setBusy(""); setInfo(accountInfo()); setLinkMsg(null);
  };
  const sendFeedback = async () => {
    const text = fbText.trim();
    if (!text || busy) return;
    setBusy("fb"); setFbMsg(null);
    const ok = await sendReport({ kind: "feedback", comment: text, app: "1.0.0" });
    setBusy("");
    if (ok) { setFbText(""); setFbMsg({ kind: "good", text: t("acct.fbThanks") }); }
    else setFbMsg({ kind: "bad", text: t("acct.sendFail") });
  };
  const doDelete = async () => {
    if (busy) return;
    setBusy("del"); setDelMsg(null);
    // கணக்கை நீக்கும் முன் சேவையகச் சந்தாக்களை நீக்கு (KV `wa:`/`wap:`/`push:` சுத்தம் — இன்னும் உள்நுழைந்திருக்கும்போதே)
    // + மனித ஜோதிடர் பாலம்: அரட்டைச் செய்திகள்/பகிர்ந்த பிறப்பு விவரம்/ஜோதிடர் சுயவிவரம் நீக்கம் (நிதிப் பதிவுகள் சட்டப்படி மட்டும் வைக்கப்படும்)
    try { await Promise.allSettled([apiWaUnsubscribe(), apiPushUnsubscribe(), apiBridge("forget")]); } catch (_) { /* best-effort */ }
    const r = await deleteAccountData();
    setBusy("");
    if (!r.ok) { setDelMsg({ kind: "bad", text: t("acct.delFail") }); return; }
    setDelOpen(false);
    onWiped();
  };

  return (
    <>
      <div data-lang-card data-no-tx style={{ ...card, marginTop: 14, padding: "16px 16px 6px" }}>
        <div style={{ ...cardTitle, display: "flex", alignItems: "center", gap: 8 }}><Languages size={17} /> {t("acct.lang.title")}</div>
        {LANGS.map((l, i) => (
          <button key={l.code} data-set-lang={l.code} onClick={() => setLang(l.code)} style={{ ...rowBtn, borderTop: i ? "1px solid #efe4d6" : "none" }}>
            <span style={{ flex: 1 }} lang={l.code}>{l.label} <span style={{ color: "#5a6478", fontWeight: 500, fontSize: 12.5 }}>· {l.sub}</span></span>
            {lang === l.code ? <Check size={18} color="#1e7d32" /> : <span style={{ width: 18 }} />}
          </button>
        ))}
      </div>

      <AppearanceCard card={card} cardTitle={cardTitle} rowBtn={rowBtn} t={t} />

          <div data-readings-card style={{ ...card, marginTop: 14 }}>
            <div style={{ ...cardTitle, display: "flex", alignItems: "center", gap: 8 }}><Bookmark size={17} /> {t("acct.readings.title")}</div>
            {readings.length === 0 ? <div style={{ fontSize: 13, color: "#5a6478", lineHeight: 1.6 }}>{t("acct.readings.empty")}</div> : readings.map((r, i) => (
              <div key={r.at} data-reading style={{ borderTop: "1px solid #efe4d6", padding: "10px 0" }}>
                <button type="button" onClick={() => setOpenReading(openReading === i ? -1 : i)} style={{ ...rowBtn, borderTop: "none", padding: "2px 0", minHeight: 40, alignItems: "flex-start" }}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block" }}>{r.title}{r.q ? ` — ${r.q}` : ""}</span>
                    <span style={{ display: "block", fontSize: 12, fontWeight: 500, color: "#5a6478", lineHeight: 1.5 }}>{fmtAt(r.at)}{r.name ? ` · ${r.name}` : ""}</span>
                  </span>
                  <ChevronRight size={18} style={{ transform: openReading === i ? "rotate(90deg)" : "none", transition: "transform .2s", flexShrink: 0 }} />
                </button>
                {openReading === i && (
                  <div>
                    <div style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.7, whiteSpace: "pre-wrap", padding: "6px 0" }}>{r.text}</div>
                    <button type="button" data-reading-del onClick={() => delReading(i)} style={{ ...pill(false), minHeight: 36, fontSize: 12.5, color: "#d32f2f", borderColor: "#f8d2cf" }}>{t("acct.readings.del")}</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <NowPlaceCard card={card} cardTitle={cardTitle} nowPlace={nowPlace} guessZone={guessZone} t={t} note={note} />
          <div data-notif-card style={{ ...card, marginTop: 14 }}>
        <div style={{ ...cardTitle, display: "flex", alignItems: "center", gap: 8 }}><Bell size={17} /> {t("acct.notif.title")}</div>
        {!push.loaded ? null : !push.enabled ? (
          <div style={note("")}>{t("acct.notif.soon")}</div>
        ) : (
          <>
            {[["morning", t("acct.notif.morning"), t("acct.notif.morningSub")], ["evening", t("acct.notif.evening"), t("acct.notif.eveningSub")], ["special", t("acct.notif.special"), t("acct.notif.specialSub")]].map(([k, title, sub]) => {
              const on = !!(push.prefs && push.prefs[k]);
              return (
                <button key={k} data-notif-toggle={k} onClick={() => togglePush(k)} disabled={busy === "push"} aria-pressed={on} style={{ ...rowBtn, alignItems: "center" }}>
                  <span style={{ flex: 1 }}>
                    <span style={{ display: "block" }}>{title}</span>
                    <span style={{ display: "block", fontSize: 12, fontWeight: 500, color: "#5a6478", lineHeight: 1.5 }}>{sub}</span>
                  </span>
                  <span aria-hidden="true" style={{ width: 44, height: 26, borderRadius: 999, flexShrink: 0, position: "relative", background: on ? "#f07a1f" : "#e8dccd", transition: "background .2s" }}>
                    <span style={{ position: "absolute", top: 3, left: on ? 21 : 3, width: 20, height: 20, borderRadius: "50%", background: "#fff", transition: "left .2s", boxShadow: "0 1px 2px rgba(0,0,0,.2)" }} />
                  </span>
                </button>
              );
            })}
            {pushMsg && <div style={note(pushMsg.kind)}>{pushMsg.text}</div>}
          </>
        )}
      </div>

      {(canLink || info.linked) && (
        <div data-sync-card style={{ ...card, marginTop: 14, padding: 16 }}>
      <div style={{ ...cardTitle, display: "flex", alignItems: "center", gap: 8 }}><CloudUpload size={17} /> {t("acct.protect")}</div>
          {info.linked ? (
            <>
              <div style={{ fontSize: 13.5, lineHeight: 1.7, color: "#1f2d4d" }}>
                {t("acct.linkedTo")}{info.email ? <> — <b style={{ wordBreak: "break-all" }}>{info.email}</b></> : null}. {t("acct.linkedSaved")}
              </div>
              <button data-google-signout onClick={doSignOut} disabled={!!busy} style={{ ...pill(false), marginTop: 12, display: "inline-flex", alignItems: "center", gap: 8 }}>
                <LogOut size={15} /> {t("acct.signOut")}
              </button>
            </>
          ) : (
            <>
              <div style={{ fontSize: 13.5, lineHeight: 1.7, color: "#3b4a66" }}>
                {t("acct.linkPrompt")}
              </div>
              <button data-google-link onClick={doLink} disabled={!!busy} style={{ ...pill(true), marginTop: 12, opacity: busy === "link" ? 0.6 : 1 }}>
                {busy === "link" ? t("acct.linking") : t("acct.linkGoogle")}
              </button>
            </>
          )}
          {linkMsg && <div style={note(linkMsg.kind)}>{linkMsg.text}</div>}
        </div>
      )}

      <ReferralCard card={card} cardTitle={cardTitle} t={t} onOpenBridge={onOpenBridge} />

      <div data-wa-card style={{ ...card, marginTop: 14, padding: 16 }}>
        <div style={{ ...cardTitle, display: "flex", alignItems: "center", gap: 8 }}><MessageCircle size={17} /> {t("acct.wa.title")}</div>
        <div style={{ fontSize: 13.5, lineHeight: 1.7, color: "#3b4a66" }}>{t("acct.wa.sub")}</div>
        {!wa.loaded ? null : !wa.enabled ? (
          <div style={note("")}>{t("acct.wa.soon")}</div>
        ) : wa.sub && (wa.sub.active || wa.sub.stopped || Number(wa.sub.paidUntil) > Date.now()) ? (
          <>
            {(() => {
              const left = Math.ceil((Number(wa.sub.paidUntil) - Date.now()) / 86400000);
              const expired = left <= 0;
              return (
                <>
                  <div data-wa-active style={{ ...note(wa.sub.stopped ? "" : expired ? "bad" : "good"), display: "flex", flexWrap: "wrap", gap: "4px 14px", justifyContent: "space-between" }}>
                    <span>{t("acct.wa.sentTo", { phone: wa.sub.phone })}</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>{wa.sub.stopped ? t("acct.wa.pausedByUser") : expired ? t("acct.wa.expired") : t("acct.wa.activeTill", { date: fmtAt(Number(wa.sub.paidUntil)) })}</span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#1f2d4d", marginTop: 12 }}>{t("acct.wa.format")}</div>
                  <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                    {[["text", t("acct.wa.fmtText")], ["pdf", t("acct.wa.fmtPdf")]].map(([k, label]) => (
                      <button key={k} type="button" data-wa-fmt={k} aria-pressed={wa.sub.format === k} disabled={busy === "wa"} onClick={() => wa.sub.format !== k && waChange({ format: k })}
                        style={{ ...pill(wa.sub.format === k), minHeight: 38, padding: "0 14px", flex: 1 }}>{label}</button>
                    ))}
                  </div>
                  {wa.sub.format === "pdf" && <div style={{ fontSize: 12.5, color: "#5a6478", lineHeight: 1.6, marginTop: 8 }}>{t("acct.wa.pdfNote")}</div>}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                    {wa.sub.stopped && !expired && (
                      <button type="button" data-wa-resume onClick={() => waChange({ resume: true })} disabled={busy === "wa"} style={pill(true)}>{t("acct.wa.resume")}</button>
                    )}
                    {(expired || left <= 7) && (
                      <button type="button" data-wa-renew onClick={waSubscribe} disabled={busy === "wa"} style={pill(true)}>
                        {t("acct.wa.renew")}{wa.pay ? ` · ${t("acct.wa.price", { p: wa.price, d: wa.days })}` : ""}
                      </button>
                    )}
                    {!waConfirm ? (
                      <button type="button" data-wa-stop onClick={() => setWaConfirm(true)} disabled={busy === "wa"} style={{ ...pill(false), color: "#d32f2f", borderColor: "#f8d2cf" }}>{t("acct.wa.stop")}</button>
                    ) : (
                      <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 13, color: "#3b4a66" }}>
                        {t("acct.wa.stopConfirm")}
                        <button type="button" data-wa-stop-yes onClick={waStop} disabled={busy === "wa"} style={{ ...pill(true), minHeight: 36, background: "#d32f2f" }}>{t("acct.wa.stop")}</button>
                        <button type="button" onClick={() => setWaConfirm(false)} style={{ ...pill(false), minHeight: 36 }}>{t("acct.wa.cancel")}</button>
                      </span>
                    )}
                  </div>
                </>
              );
            })()}
          </>
        ) : (
          <>
            <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#1f2d4d", marginTop: 12 }}>{t("acct.wa.phone")}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: "#5a6478" }}>+91</span>
                <input data-wa-phone type="tel" inputMode="numeric" maxLength={10} value={waPhone} placeholder={t("acct.wa.phonePh")}
                  onChange={(e) => setWaPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  style={{ flex: 1, minHeight: 42, padding: "0 12px", borderRadius: 10, border: "1px solid #e8dccd", fontFamily: "inherit", fontSize: 15, fontVariantNumeric: "tabular-nums", color: "#1f2d4d", background: "#fff" }} />
              </div>
            </label>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#1f2d4d", marginTop: 12 }}>{t("acct.wa.format")}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              {[["text", t("acct.wa.fmtText")], ["pdf", t("acct.wa.fmtPdf")]].map(([k, label]) => (
                <button key={k} type="button" data-wa-fmt={k} aria-pressed={waFmt === k} onClick={() => setWaFmt(k)} style={{ ...pill(waFmt === k), minHeight: 38, padding: "0 14px", flex: 1 }}>{label}</button>
              ))}
            </div>
            {waFmt === "pdf" && <div style={{ fontSize: 12.5, color: "#5a6478", lineHeight: 1.6, marginTop: 8 }}>{t("acct.wa.pdfNote")}</div>}
            <div style={{ fontSize: 12.5, color: "#5a6478", lineHeight: 1.6, marginTop: 10 }}>{t("acct.wa.optin")}</div>
            <button type="button" data-wa-subscribe onClick={waSubscribe} disabled={busy === "wa"} style={{ ...pill(true), marginTop: 12, opacity: busy === "wa" ? 0.6 : 1 }}>
              {t("acct.wa.subscribe")} · {wa.pay ? t("acct.wa.price", { p: wa.price, d: wa.days }) : t("acct.wa.free", { d: wa.days })}
            </button>
          </>
        )}
        {waMsg && <div style={note(waMsg.kind)}>{waMsg.text}</div>}
      </div>

      <div data-legal-card style={{ ...card, marginTop: 14, padding: "16px 16px 6px" }}>
        <div style={{ ...cardTitle, display: "flex", alignItems: "center", gap: 8 }}><ShieldCheck size={17} /> {t("acct.privacyHelp")}</div>
        <a data-legal="privacy" href="/privacy.html" style={{ ...rowBtn, borderTop: "none" }}>
          <ShieldCheck size={18} color="#5a6478" /><span style={{ flex: 1 }}>{t("acct.privacy")}</span><ChevronRight size={18} color="#9aa0ad" />
        </a>
        <a data-legal="terms" href="/terms.html" style={rowBtn}>
          <FileText size={18} color="#5a6478" /><span style={{ flex: 1 }}>{t("acct.terms")}</span><ChevronRight size={18} color="#9aa0ad" />
        </a>
        <button data-feedback-toggle onClick={() => { setFbOpen((v) => !v); setFbMsg(null); }} style={rowBtn}>
          <MessageSquare size={18} color="#5a6478" /><span style={{ flex: 1 }}>{t("acct.feedback")}</span><ChevronRight size={18} color="#9aa0ad" style={{ transform: fbOpen ? "rotate(90deg)" : "none" }} />
        </button>
        {fbOpen && (
          <div style={{ padding: "4px 0 12px" }}>
            <textarea data-feedback-input value={fbText} onChange={(e) => setFbText(e.target.value)} rows={4} maxLength={1000}
              placeholder={t("acct.fbPlaceholder")}
              style={{ width: "100%", padding: "11px 13px", borderRadius: 12, border: "1.5px solid #e8dccd", background: "#fffdfa", color: "#1f2d4d", fontSize: 14, lineHeight: 1.6, resize: "vertical", outline: "none" }} />
            <button data-feedback-send onClick={sendFeedback} disabled={!fbText.trim() || !!busy} style={{ ...pill(true), marginTop: 8, opacity: !fbText.trim() || busy ? 0.5 : 1 }}>
              {busy === "fb" ? t("acct.sending") : t("acct.send")}
            </button>
            {fbMsg && <div data-feedback-msg style={note(fbMsg.kind)}>{fbMsg.text}</div>}
          </div>
        )}
        <button data-delete-toggle onClick={() => { setDelOpen((v) => !v); setDelMsg(null); }} style={{ ...rowBtn, color: "#d32f2f" }}>
          <Trash2 size={18} color="#d32f2f" /><span style={{ flex: 1 }}>{t("acct.deleteData")}</span><ChevronRight size={18} color="#9aa0ad" style={{ transform: delOpen ? "rotate(90deg)" : "none" }} />
        </button>
        {delOpen && (
          <div data-delete-box style={{ padding: "4px 0 14px" }}>
            <div style={note("bad")}>
              {t("acct.deleteWarn", { count: profileCount ? ` (${profileCount})` : "", google: info.linked ? t("acct.deleteWarnGoogle") : "" })}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
              <button data-delete-confirm onClick={doDelete} disabled={!!busy} style={{ ...pill(true), background: "#d32f2f", opacity: busy === "del" ? 0.6 : 1 }}>
                {busy === "del" ? t("acct.deleting") : t("acct.deleteConfirm")}
              </button>
              <button data-delete-cancel onClick={() => setDelOpen(false)} disabled={!!busy} style={pill(false)}>{t("acct.cancel")}</button>
            </div>
            {delMsg && <div style={note(delMsg.kind)}>{delMsg.text}</div>}
          </div>
        )}
      </div>
    </>
  );
}
