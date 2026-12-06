// ═══════════════════════════════════════════════════════════════════
// API CLIENT — the ONLY bridge to the server. Every astrology
// calculation the client needs is fetched from the Cloudflare Worker;
// the engine is never run in the browser. Each call carries the user's
// Firebase ID token, and results are date-revived (Worker JSON turns
// Date objects into ISO strings — we turn them back).
// ═══════════════════════════════════════════════════════════════════
import { getIdToken, appCheckToken } from "./firebase.js";
import { deviceId } from "./device.js";
import { licenseTokens } from "./license.js";
import { getLang } from "./i18n/index.js";

const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

// Access code (temporary login gate). Stored after the user enters it; sent
// on every request. If the server rejects it (403), clear and reload so the
// gate re-prompts.
const ACCESS_KEY = "jn_access";
function accessCode() {
  try { return localStorage.getItem(ACCESS_KEY) || ""; } catch (_) { return ""; }
}
function onAccessDenied() {
  try { localStorage.removeItem(ACCESS_KEY); } catch (_) {}
  try { location.reload(); } catch (_) {}
}

// Revive ISO date strings back into Date objects, recursively.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
// The Worker runs in UTC and builds its Dates from wall-clock values (birth time, dasha
// dates, "today") — so the ISO string's UTC fields ARE the intended wall-clock reading.
// Rebuild them as local wall-clock Dates; `new Date(iso)` would shift everything by the
// device's UTC offset (+5:30 in India: a dasha ending at 20:00 showed the next day's date).
export function reviveDates(v) {
  if (typeof v === "string") {
    if (!ISO_DATE.test(v)) return v;
    const d = new Date(v);
    if (isNaN(d)) return v;
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds());
  }
  if (Array.isArray(v)) return v.map(reviveDates);
  if (v && typeof v === "object") {
    const o = {};
    for (const k in v) o[k] = reviveDates(v[k]);
    return o;
  }
  return v;
}

// எல்லா அழைப்பிலும்: சாதன அடையாளம் (ஒரு எண் = ஒரு சாதனம்) + App Check token (2026-12-06)
async function extraHeaders() {
  const ac = await appCheckToken();
  return { "X-Device-Id": deviceId(), ...(ac ? { "X-Firebase-AppCheck": ac } : {}) };
}
// சேவையகம் "சரிபார்த்த எண் தேவை" (401 phone_required) / "வேறு சாதனத்தில் பதிவு" (423) சொன்னால் — App.jsx OTP / பூட்டுத் திரையைக் காட்டும்
function authSignal(status, err) {
  try {
    if (status === 401 && (err === "phone_required" || err === "device_required")) window.dispatchEvent(new Event("jn-phone-required"));
    else if (status === 423) window.dispatchEvent(new Event("jn-device-locked"));
  } catch (_) { /* ignore */ }
}

async function post(path, body) {
  const token = await getIdToken();
  const xh = await extraHeaders();
  // 2026-12-02: வாங்கிய உரிமங்களின் token-கள் எல்லா அழைப்பிலும் `lic` ஆக — கட்டணப் பகுதிகளை சேவையகம் அதன் வழியே திறக்கும்
  const lic = licenseTokens();
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      "X-Access-Code": accessCode(),
      ...xh,
    },
    body: JSON.stringify({ ...(body || {}), ...(lic.length ? { lic } : {}) }),
  });
  if (res.status === 403) { onAccessDenied(); throw new Error("access denied"); }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    authSignal(res.status, err.error);
    const e = new Error(err.error || `HTTP ${res.status}`); e.status = res.status; e.locked = !!err.locked; throw e;
  }
  return res.json();
}

async function get(path) {
  const token = await getIdToken();
  const res = await fetch(BASE + path, {
    headers: { ...(token ? { Authorization: "Bearer " + token } : {}), "X-Access-Code": accessCode(), ...(await extraHeaders()) },
  });
  if (res.status === 403) { onAccessDenied(); throw new Error("access denied"); }
  if (!res.ok) { const err = await res.json().catch(() => ({})); authSignal(res.status, err.error); throw new Error(`HTTP ${res.status}`); }
  return res.json();
}

// OTP உள்நுழைவு நிலை: {phoneLogin, device: off|ok|new|locked|phone_required|device_required|unchecked, phone (மறைத்தது), since, requested, appCheck}
export async function apiAuthStatus() { return post("/api/auth/status", {}); }
// வேறு சாதனத்தில் பதிவான எண் — சாதன மாற்றக் கோரிக்கை (நிர்வாகி ஒப்புதல் பின்) → {requested}
export async function apiDeviceRequest(note = "") { return post("/api/auth/device-request", { note }); }

// கைபேசி எண் OTP (MSG91 Widget; worker/src/otp.js). config → {ok, widgetId, token}; verify(access-token) → {ok, token}
export async function apiOtpConfig() { return post("/api/auth/otp-config", {}); }
export async function apiOtpVerify(token) { return post("/api/auth/otp-verify", { token }); }
// OTP அனுப்பும் முன்: இந்த எண் + இந்தச் சாதனம் 1:1 ஆகுமா → {ok, state: ok|phoneOther|deviceOther|off, since, requested}; request:true = சாதன மாற்றக் கோரிக்கை
export async function apiOtpPrecheck(phone, request = false) { return post("/api/auth/otp-precheck", request ? { phone, request: true } : { phone }); }

// Full birth report — replaces the client's old runAllEngines pipeline.
export async function apiCompute(birth) {
  const { report, source } = await post("/api/compute", birth);
  return { report: reviveDates(report), source };
}

// AI birth-chart reading (prompt built server-side).
// AI விரிவான ஜாதகப் பலன் — கட்டணச் சான்று (`pay`: razorpay_* புலங்கள்) கட்டாயம் (2026-12-02)
export async function apiPredict(birth, pay) {
  const { text } = await post("/api/predict", { ...birth, ...(pay || {}), lang: getLang() });
  return text;
}

// Daily / specific-date bundle (இலவசம்) + விருப்பமாக AI உரை (withText:true + கட்டணச் சான்று `pay`).
// now = { lat, lon, tz } — இன்று பயனர் இருக்கும் ஊர் (src/now-place.js todayGeo); சேவையகம் உதயம்/நல்ல நேரம்/கோசாரத்தை அதன்படி (2026-12-05)
export async function apiDaily(birth, targetDateISO = null, withText = true, pay = null, now = null) {
  const { daily, text } = await post("/api/daily", { ...birth, ...(pay || {}), targetDateISO, withText, lang: getLang(), ...(now ? { now: { lat: now.lat, lon: now.lon, tz: now.tz || "" } } : {}) });
  return { daily: reviveDates(daily), text };
}

// ஆலோசனை அரட்டை — engine கணக்கிட்ட பதில் (LLM இல்லை; எல்லா மொழிக்கும் — en/hi-இல் DOM மொழிபெயர்ப்பி).
// need = ஆலோசனைத் தேவை ஓடு key (தானாக அனுப்பும் தேவைக் கேள்விக்கு மட்டும்) — சேவையகம் அந்தப் பிரிவையே பயன்படுத்தும்
export async function apiAsk(birth, question, lastTopic = "", persona = "", need = "") {
  const { category, label, answer, ai } = await post("/api/ask", { ...birth, question, lastTopic, persona, need, lang: getLang() });
  return { category, label, answer, ai };
}

// engine உருவாக்கிய தமிழ் உரையை en/hi-க்கு மொழிபெயர் (வழி A பகுதி 2). பிழையில் மூலமே.
export async function apiTranslate(texts, lang) {
  try {
    const { translations } = await post("/api/translate", { texts, lang });
    return Array.isArray(translations) && translations.length === texts.length ? translations : texts;
  } catch (_) { return texts; }
}

// உரிமம் வாங்கல் — கட்டணச் சான்றுடன் (kind = full | marriage | … | porutham | yearly | super; key = ஜாதகக் குறி / ஜோடி / ஆண்டு)
export async function apiLicenseIssue(kind, key, pay) {
  return post("/api/license/issue", { kind, key, ...pay });
}
// ஆண்டுப் பலன் அறிக்கை (உரிமம் தேவை — post() தானாக lic அனுப்பும்)
export async function apiYearlyReport(birth, year) {
  const { result } = await post("/api/report/yearly", { ...birth, year });
  return reviveDates(result);
}

// முழு ஜாதக அறிக்கை ஆவணம் (2026-12-02; உரிமம் full/super — post() lic அனுப்பும்): { title, name, meta, chapters[] }
// குழந்தைப் பெயர் சூட்டல் நாட்கள் (உரிமம் babyname) · நிகழ்வு முகூர்த்தம் 6 மாதம் (உரிமம் muhurtham) — geo = {lat, lon}
export async function apiNamingReport(nakIdx, pada, geo = null, startISO = null) {
  const { result } = await post("/api/report/naming", { nakIdx, pada, startISO, ...(geo ? { lat: geo.lat, lon: geo.lon } : {}) });
  return result;
}
export async function apiMuhurthamReport(activity, nakIdx, moonRashi, geo = null, startISO = null) {
  const { result } = await post("/api/report/muhurtham", { activity, nakIdx, moonRashi, startISO, ...(geo ? { lat: geo.lat, lon: geo.lon } : {}) });
  return result;
}
export async function apiFullReport(birth) {
  const { doc } = await post("/api/report/full", { ...birth });
  return doc;
}

// ஆளுமை & உள்ளம் — உளவியல்/ஆளுமை profile (2026-12-04; இலவசம்): { title, essence, mind, strengths, soulPurpose, growth, behavior }
export async function apiPersonality(birth) {
  const { result } = await post("/api/personality", { ...birth });
  return reviveDates(result);
}

// கட்டணம் இயக்கத்தில் உள்ளதா + விலைகள் (ரூபாய்): { enabled, prices: {chat, predict, daily} }
export async function apiPayStatus() {
  return post("/api/pay/status", {});
}

// Razorpay order — தொகை சேவையகத்தின் விலை அட்டவணையிலிருந்து (kind: chat | predict | daily). Returns {orderId, amount, keyId, kind}.
export async function apiOrder(kind) {
  return post("/api/order", { kind });
}

// AI விரிவான பதில் — Worker கட்டணத்தைச் சரிபார்த்த பின் மட்டும்.
export async function apiAskPremium(birth, question, pay, lastTopic = "", persona = "") {
  const { answer, category } = await post("/api/ask-premium", { ...birth, question, ...pay, lastTopic, persona, lang: getLang() });
  return { answer, category };
}

// On-demand proprietary analyses (deps recomputed server-side).
export async function apiBacktest(birth, topic, eventDateISO) {
  const { result } = await post("/api/backtest", { ...birth, topic, eventDateISO });
  return reviveDates(result);
}
export async function apiEventTiming(birth, topic) {
  const { result } = await post("/api/event-timing", { ...birth, topic });
  return reviveDates(result);
}
export async function apiNakBhava(birth) {
  const { result } = await post("/api/nak-bhava", birth);
  return reviveDates(result);
}
// பிறப்பு-சார்ந்த வார / மாத கோசார முன்னறிவிப்பு (period: "week" | "month"; startISO optional)
export async function apiPeriodForecast(birth, period = "week", startISO = null) {
  const { result } = await post("/api/period-forecast", { ...birth, period, startISO });
  return reviveDates(result);
}
// ஆண்டுக் காலவரிசை — 12 மாதம் (தசை/புக்தி, குரு/சனி/ராகு பெயர்ச்சி, ஏழரைச் சனி); இலவசம் (2026-12-03)
export async function apiYearTimeline(birth, startISO = null) {
  const { result } = await post("/api/year-timeline", { ...birth, startISO });
  return reviveDates(result);
}
// ஒருங்கிணைந்த பலன் — category கொடுத்தால் அந்த ஒரு பிரிவு (Mode 1), இல்லையேல் எல்லாப் பிரிவும் (Mode 2)
export async function apiIntegrated(birth, category = null) {
  const { result } = await post("/api/integrated", { ...birth, category });
  return reviveDates(result);
}
// பிறப்பு நேர உறுதி — லக்னம்/சந்திர ராசி/நட்சத்திரம்/பாதம்/வர்க்க லக்னம் எத்தனை நிமிடத்தில் மாறும் (engine scan)
export async function apiTimeSensitivity(birth) {
  const { result } = await post("/api/time-sensitivity", birth);
  return result;
}
// கிரக உறவு வரைபடம் — nodes/edges + ஒவ்வொரு கிரகம்/வீட்டின் இணைப்புகள்
export async function apiRelGraph(birth) {
  const { result } = await post("/api/rel-graph", birth);
  return reviveDates(result);
}
// பிறப்பு நேரத் திருத்தம் — events: [{type, dateISO}] (≤8), rangeMin 10–180
export async function apiRectify(birth, events, rangeMin = 60) {
  const { result } = await post("/api/rectify", { ...birth, events, rangeMin });
  return result;
}
// கோசார அட்டவணை — ஒரு மாதம் (year, month 1–12), பிறப்பு சூழலுடன்
export async function apiTransitTable(birth, year, month) {
  const { result } = await post("/api/transit-table", { ...birth, year, month });
  return result;
}
// ஜாதக ஒப்பீடு — இரு பிறப்பு விவரங்கள்
export async function apiCompare(a, b) {
  const { result } = await post("/api/compare", { a, b });
  return reviveDates(result);
}
export async function apiPorutham(bride, groom, ayanamsaKey) {
  const { result } = await post("/api/porutham", { bride, groom, ayanamsaKey });
  return reviveDates(result);
}

// 12 ராசி பலன் — rashiIdx 0..11 (மேஷம்..மீனம்); பிறப்பு விவரம் தேவையில்லை.
export async function apiRasiPalan(rashiIdx, targetDateISO = null, geo = null, ayanamsaKey = "lahiri") {
  const { result } = await post("/api/rasi-palan", { rashiIdx, targetDateISO, lat: geo?.lat, lon: geo?.lon, ayanamsaKey });
  return reviveDates(result);
}
// Swiss grid window for the browser's own panchangam (home card) — { jd0, step, n, d } or null (src/eph-grid-client.js).
export async function apiEphGrid(fromISO, days = 93) {
  const { grid } = await post("/api/eph-grid", { from: fromISO, days });
  return grid || null;
}
// மாத சுப நாட்கள் (+ ஜென்ம நட்சத்திரம்/ராசி இருந்தால் தாரா பலம், சந்திராஷ்டமம்).
export async function apiMuhurtaMonth(year, month, geo = null, birthNakIdx = null, birthMoonRashi = null) {
  const { result } = await post("/api/muhurta-month", { year, month, lat: geo?.lat, lon: geo?.lon, tz: geo?.tz || undefined, birthNakIdx, birthMoonRashi });
  return result || [];
}
// ராசி பலன் — "week" | "month" | "year" (கோசாரக் கணக்கு).
export async function apiRasiPeriod(rashiIdx, period, geo = null, ayanamsaKey = "lahiri") {
  const { result } = await post("/api/rasi-period", { rashiIdx, period, lat: geo?.lat, lon: geo?.lon, ayanamsaKey });
  return result;
}
// ஒரு ஆண்டின் தமிழ்ப் பண்டிகைகள் → [{ iso, name, basis, tamil }]
export async function apiFestivals(year) {
  const { result } = await post("/api/festivals", { year });
  return result || [];
}
// ஒரு ஆண்டின் மாத விரத நாட்கள் → { year, items: [{ key, name, date, paksha?, note? }] }
// (date என்பது "YYYY-MM-DD" சரம் — reviveDates அதை Date ஆக்காது.)
export async function apiVratham(year) {
  const { result } = await post("/api/vratham", { year });
  return (result && Array.isArray(result.items)) ? result.items : [];
}
// கருத்து / புகார் பதிவானதும் உரிமையாளருக்கு அறிவிப்பு (சேவையகம் WhatsApp வழியாக அனுப்பும்; எண் அங்கேயே உள்ளது).
// கருத்து உரையும் வகையும் மட்டும் செல்லும். தோல்வி அமைதியாக விடப்படும் — புகார் ஏற்கனவே Firestore-இல் பதிவாகிவிட்டது.
// கைபேசி அறிவிப்புகள் (Web Push) — 2026-12-02
export function apiPushStatus() { return post("/api/push/status", {}); }
export function apiPushSubscribe(body) { return post("/api/push/subscribe", body); }
export function apiPushUnsubscribe() { return post("/api/push/unsubscribe", {}); }
// WhatsApp தினசரிப் பஞ்சாங்கச் சந்தா (2026-12-03) — worker/src/wa-daily.js
export function apiWaStatus() { return post("/api/wa/status", {}); }
export function apiWaSubscribe(body) { return post("/api/wa/subscribe", body); }
export function apiWaUpdate(body) { return post("/api/wa/update", body); }
export function apiWaUnsubscribe() { return post("/api/wa/unsubscribe", {}); }
export function apiNotifyReport(report) {
  return post("/api/report-notify", { kind: report?.kind || "answer", reason: report?.reason || "", comment: report?.comment || "" }).catch(() => null);
}
// நவகிரக வழிபாட்டுக் குறிப்புகள்.
export async function apiNavagraha() {
  const { result } = await post("/api/navagraha", {});
  return result;
}
// பரிகாரத் திட்டம் — ஜாதகத்தின் வேர்க் காரணத்திலிருந்து (எது தேவை, எது தேவையில்லை).
export async function apiRemedyPlan(birth) {
  const { result } = await post("/api/remedy-plan", birth);
  return reviveDates(result);
}
// யோகினி + அஷ்டோத்தரி தசை.
export async function apiAltDashas(birth) {
  const { result } = await post("/api/alt-dashas", birth);
  return reviveDates(result);
}

// ஜாமக்கோள் ஆருடம் (2026-12-03) — {date?, time?, lat, lon, arudam (0–11), topic, question?, opponentArudam?}; பிறப்பு விவரம் தேவையில்லை
export async function apiJamakkol(params) {
  const { result } = await post("/api/jamakkol", params);
  return result;
}

// Generic on-demand engine call (prashna, etc. — args must be JSON-safe,
// no Date objects).
export async function apiEngine(fn, args = []) {
  const { result } = await post("/api/engine", { fn, args });
  return reviveDates(result);
}

// Place search (Nominatim proxied through the Worker).
export async function apiGeocode(q) {
  const { results } = await get("/api/geocode?q=" + encodeURIComponent(q));
  return results || [];
}

// ── மனித ஜோதிடர் பாலம் (2026-12-05) — worker/src/bridge.js ──
// action: status | list | profile | wallet | topup | start | accept | decline | end | ticket | rate | report | history | messages |
//         apply | astroMe | astroUpdate | online | payout | admin | ice. பிழை → Error(message = சேவையகக் குறியீடு, .status)
export function apiBridge(action, body = {}) { return post("/api/bridge", { ...body, action }); }
// WebSocket முகவரி — ஒருமுறை ticket (apiBridge("ticket")) மட்டும்; Firebase token URL-இல் செல்லாது
export function bridgeWsUrl(ticket) {
  const base = BASE || (typeof location !== "undefined" ? location.origin : "");
  return base.replace(/^http/, "ws") + "/api/bridge/ws?ticket=" + encodeURIComponent(ticket);
}
