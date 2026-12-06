// ═══════════════════════════════════════════════════════════════════
// ஜோதிட நிபுணர் — Secure API Gateway (Cloudflare Worker)
// ═══════════════════════════════════════════════════════════════════
// The browser sends birth details + a Firebase ID token; this Worker
// authenticates, rate-limits, runs the ENGINE server-side, and returns
// only the computed OUTPUT. The astrology logic is never shipped to the
// client. Secrets (Claude key, internal token) live only as Worker
// secrets. See wrangler.toml for setup.
// ═══════════════════════════════════════════════════════════════════
import { verifyIdToken } from "./auth.js";
import { rateLimit } from "./ratelimit.js";
import { notifyOwner } from "./notify.js";
import {
  buildHoroscope, computeFullReport, computeDasha, computeDailyBundle,
  computeBacktest, computeEventTiming, computeNakBhava, computePorutham,
  computeRasiPalan, computeMonthMuhurta, computeAltDashas, computeYearlyReport, computeRasiPeriod, navagrahaReference, computeConsultation,
} from "./compute.js";
import { computeYearTimeline, computeJamakkol, computePersonalityReport, normalizeNowPlace } from "./compute.js";
import { buildCalcRecord, computePeriodForecast, computeIntegrated, computeTimeSensitivity, computeRelGraph, computeRectification, computeTransitTable, computeCompare } from "./compute.js";
import { computeFestivals } from "./festivals.js";
import { computeVratham } from "./vratham.js";
import { computeRemedyPlan } from "./remedy.js";
import { buildFullReportDoc } from "./report-doc.js";
import { pushStatus, pushSubscribe, pushUnsubscribe, sendScheduled } from "./push.js";
import { waStatus, waSubscribe, waUpdate, waUnsubscribe, sendWaDaily, sendWaReminders, waWebhookVerify, waSignatureOk, waWebhookHandle } from "./wa-daily.js";
import { buildBirthPrompt, buildDailyPrompt, currentDashaInfo } from "./prompt.js";
import { BridgeHub, handleBridge, bridgeSocket, iceServers, chargeFor, undoCharge, hubCaller } from "./bridge.js";
import { appCheckGate, appCheckMode } from "./appcheck.js";
import { phoneLoginOn, deviceGate, checkDevice, precheckDevice, deviceIdOf, maskPhone, phoneOf } from "./device-lock.js";
import { otpConfigured, otpClientConfig, verifyWidgetToken } from "./otp.js";
export { BridgeHub }; // Durable Object class — wrangler.toml [[durable_objects.bindings]] BRIDGE
import { classifyQuestion, buildAskAnswer, topicLabel, isFullReadingQuestion, NEED_CAT } from "./ask.js";
import { detectSubtopic, detectPeriod, isNowHardQuestion, SUBTOPIC_CAT } from "./subtopics.js";
import { createOrder, verifyPaid, payEnabled, priceTable } from "./pay.js";
const PAYDEPS = { payEnabled, verifyPaid };
import { signLicense, licensed, licenseEnabled, memberExp } from "./license.js";
import { chartKey, pairKey, yearlyKey, LICENSED, CAT_PRODUCT, MEMBER, namingKey, muhurthamKey } from "../../src/products.js";
import { computeNamingReport, computeMuhurthamReport, REPORT_ACTIVITIES } from "./reports-extra.js";
import { buildGeminiAstrologerPrompt, isPersona } from "./gemini.js";
import { callClaude } from "./claude.js";
import { callGemini } from "./gemini.js";
import { translateTexts } from "./translate.js";
import { screenQuestion, withSafetyNote, answerIsUnsafe, tamilOnly, latinWords, stripLatin, cleanNonTamil } from "./safety.js";
const okLang = (l) => (l === "en" || l === "hi") ? l : "ta";

// Route AI calls: set AI_PROVIDER="gemini" in wrangler.toml [vars] to use Gemini.
// Default is Claude. Falls back to the other if the primary key is missing.
async function callAI(env, prompt, maxTokens = 1000) {
  const provider = (env.AI_PROVIDER || "claude").toLowerCase();
  if (provider === "gemini") {
    if (env.GEMINI_API_KEY) return callGemini(env, prompt, maxTokens);
    if (env.ANTHROPIC_API_KEY) return callClaude(env, prompt, maxTokens);
    throw new Error("No AI API key set");
  }
  // default: claude
  if (env.ANTHROPIC_API_KEY) return callClaude(env, prompt, maxTokens);
  if (env.GEMINI_API_KEY) return callGemini(env, prompt, maxTokens);
  throw new Error("No AI API key set");
}
import { searchPlacesOSM } from "../../src/engine.js";
import * as engine from "../../src/engine.js";
import { ephGridYears, yearsAround, yearsForBirth, ephGridWindow } from "./ephgrid.js";

// Generic engine RPC allow-list: every EXPORTED function is callable by
// name via /api/engine. This lets the thin client invoke any on-demand
// calculation (porutham, event-timing, calendar day, backtest, horai…)
// without shipping the engine. Only functions are exposed; data tables
// and anything non-function are rejected. Auth + rate-limit still apply.
// 2026-12-02 ஆடிட்: client பயன்படுத்துவது பிரச்னம் மட்டும் → allow-list அதற்கு மட்டும் (மற்றவை தனி route-கள் வழியே; ~200 function RPC வெளிப்பாடு வேண்டாம்).
const ENGINE_FNS = new Set(["calcPrashnaChart"].filter((k) => typeof engine[k] === "function"));

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
};

function allowedOrigins(env) {
  return (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
}
function corsHeaders(env, origin) {
  const list = allowedOrigins(env);
  const allow = list.includes(origin) ? origin : "";
  const h = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Access-Code, X-Firebase-AppCheck, X-Device-Id",
    "Access-Control-Max-Age": "86400",
  };
  if (allow) h["Access-Control-Allow-Origin"] = allow;
  return h;
}
function json(env, origin, body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...SECURITY_HEADERS, ...corsHeaders(env, origin) },
  });
}

// ── input validation ─────────────────────────────────────────────
const AYANAMSAS = new Set(["lahiri", "kp", "raman", "fagan_bradley", "yukteshwar"]); // = engine AYANAMSA_SYSTEMS + backend AYANAMSA_MODES
const NODE_TYPES = new Set(["mean", "true"]);
function clampStr(s, n) { return typeof s === "string" ? s.slice(0, n) : ""; }
// Offset (hours east of UTC) of an IANA zone for a LOCAL wall-clock time. The runtime's
// time-zone database supplies daylight saving and historical changes — including India's
// +6:30 war time (Sep 1942 – Oct 1945) and Madras time before 1906.
function zoneOffsetHours(zone, y, m, d, hh, mm) {
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const offAt = (utcMs) => {
    const p = {}; for (const x of fmt.formatToParts(new Date(utcMs))) p[x.type] = x.value;
    return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - utcMs) / 3600000;
  };
  const local = Date.UTC(y, m - 1, d, hh, mm);
  let off = offAt(local - 5.5 * 3600000);
  off = offAt(local - off * 3600000);
  return Math.round(off * 3600) / 3600;
}

function normalizeBirth(b) {
  if (!b || typeof b !== "object") throw new Error("no body");
  const dobISO = clampStr(b.dobISO, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobISO)) throw new Error("bad dobISO");
  const [y, m, d] = dobISO.split("-").map(Number);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) throw new Error("dob out of range");
  // உண்மையான நாள்காட்டித் தேதி மட்டும் (30 பிப்ரவரி, 31 ஏப்ரல் போன்றவை முன்பு அடுத்த மாதத்துக்கு நழுவின)
  { const real = new Date(Date.UTC(y, m - 1, d)); if (real.getUTCMonth() !== m - 1 || real.getUTCDate() !== d) throw new Error("dob out of range"); }
  // "HH:MM" or "HH:MM:SS" — seconds are optional and carried through to Swiss and the engine
  const time24 = /^\d{1,2}:\d{2}(:\d{2})?$/.test(b.time24 || "") ? b.time24 : "06:00";
  const [th, tm, ts] = time24.split(":").map(Number);
  if (th > 23 || tm > 59 || (Number.isFinite(ts) && ts > 59)) throw new Error("bad time");
  const lat = Number(b.lat), lon = Number(b.lon);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new Error("bad lat");
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new Error("bad lon");
  const ayanamsaKey = AYANAMSAS.has(b.ayanamsaKey) ? b.ayanamsaKey : "lahiri";
  // Rahu/Ketu node type. Default "mean" (Thirukkanitha panchangam tradition; engine NODE_TYPE).
  // "true" is honoured only on the Swiss path; the in-Worker fallback engine is always mean.
  const nodeType = NODE_TYPES.has(b.nodeType) ? b.nodeType : "mean";
  const gender = b.gender === "ஆண்" || b.gender === "பெண்" ? b.gender : null;
  // Birth-place civil zone: the client sends an IANA name only for births outside India.
  const tz = typeof b.tz === "string" && /^[A-Za-z_]{2,20}\/[A-Za-z_\/-]{2,30}$/.test(b.tz) ? b.tz : "Asia/Kolkata";
  let tzOffset = 5.5;
  try { tzOffset = zoneOffsetHours(tz, y, m, d, th, tm); } catch { try { tzOffset = zoneOffsetHours("Asia/Kolkata", y, m, d, th, tm); } catch { tzOffset = 5.5; } }
  if (!Number.isFinite(tzOffset) || tzOffset < -12 || tzOffset > 14) tzOffset = 5.5;
  return {
    dobISO, time24, lat, lon, ayanamsaKey, nodeType, gender, tz, tzOffset,
    name: clampStr(b.name, 80), dob: clampStr(b.dob, 20),
    tob: clampStr(b.tob, 8), ampm: clampStr(b.ampm, 2), pob: clampStr(b.pob, 120),
  };
}

// Fetch high-precision Swiss placements from the locked Python backend.
async function fetchSwiss(env, birth) {
  // All five ayanamsa systems go through Swiss (the backend maps them to SIDM_* modes);
  // the lahiri-only gate is gone since engine and backend definitions are cross-checked.
  // 2026-12-05: every birth route also puts today's window (−31 … +400 days) on the Swiss grid, so the
  // gochara / dasha-transit / muhurta instants the report evaluates sit on Swiss too (worker/src/ephgrid.js).
  // Routes that look at other dates (daily target, transit month, yearly report) add those years themselves.
  await ephGridYears(env, yearsForBirth(birth)).catch(() => {});
  if (env.EPHEMERIS_MODE !== "swiss" || !env.SWISS_BACKEND_URL) return null;
  try {
    const [h, mn, sc] = birth.time24.split(":").map(Number);
    const u = new URL(env.SWISS_BACKEND_URL.replace(/\/$/, "") + "/api/horoscope");
    const [y, m, d] = birth.dobISO.split("-").map(Number);
    // Birth-place civil offset (normalizeBirth: IANA zone → hours, incl. historical/DST),
    // so Swiss mode matches the in-Worker engine for births outside India too.
    const tz = Number.isFinite(birth.tzOffset) ? birth.tzOffset : 5.5;
    u.search = new URLSearchParams({ year: y, month: m, day: d, hour: h, minute: mn, second: Number.isFinite(sc) ? sc : 0, lat: birth.lat, lon: birth.lon, tz,
      ayanamsa: birth.ayanamsaKey || "lahiri", node: birth.nodeType || "mean" }).toString();
    const res = await fetch(u, { headers: { "X-Internal-Token": env.INTERNAL_TOKEN || "" } });
    if (!res.ok) { await alertSwissDown(env, `HTTP ${res.status}`); return null; }
    return await res.json();
  } catch (e) { await alertSwissDown(env, String(e && e.message || e).slice(0, 80)); return null; }
}
// Swiss backend விழுந்தால் (401 = token mismatch, 5xx, network) உரிமையாளருக்கு WhatsApp எச்சரிக்கை — isolate-க்கு மணிக்கு ஒரு முறை.
// app உடையாது (in-Worker engine fallback), ஆனால் Swiss இல்லாமல் போனது logs-இல் மட்டுமே தெரிந்தது (CLAUDE.md) — இப்போது அறிவிப்பும்.
let _swissAlertAt = 0;
async function alertSwissDown(env, reason) {
  try {
    const now = Date.now();
    if (now - _swissAlertAt < 3600_000) return;
    _swissAlertAt = now;
    await notifyOwner(env, { kind: "alert", comment: `Swiss backend இல்லை — in-Worker engine-க்கு fallback. காரணம்: ${reason}` });
  } catch (_) {}
}

// AI உரை — பாதுகாப்பு விதிகளை மீறினால் ஒருமுறை மீண்டும் கேட்கும்; மீண்டும் மீறினால் பிழை.
// வெளியீடு தமிழில் மட்டும்: பொதுவான ஆங்கிலச் சொற்கள் தமிழாக்கப்படும்; அதன் பின்னும் ஆங்கிலம் அதிகம் இருந்தால்
// மீண்டும் கேட்கும்; இரண்டாம் முறையும் இருந்தால் மீதமுள்ள ஆங்கிலச் சொற்கள் நீக்கப்படும்.
async function safeAI(env, prompt, maxTokens, lang = "ta") {
  // en/hi: வெளியீடு அந்த மொழியில் — தமிழ்-only வடிகட்டலைத் தவிர்; பாதுகாப்பு (answerIsUnsafe) மட்டும்.
  if (okLang(lang) !== "ta") {
    for (let attempt = 0; attempt < 2; attempt++) {
      const text = cleanNonTamil(await callAI(env, prompt, maxTokens));
      if (text && !answerIsUnsafe(text)) return text;
    }
    throw new Error("unsafe ai output");
  }
  let last = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = tamilOnly(await callAI(env, prompt, maxTokens));
    if (answerIsUnsafe(text)) continue;
    if (latinWords(text).length <= 2) return stripLatin(text);
    last = text;
  }
  if (last) return stripLatin(last);
  throw new Error("unsafe ai output");
}

// ஆலோசனைக் கேள்விக்கான பதில் — பாதுகாப்பு விதிகளுடன். mode: "engine" | "ai" | "deep".
// persona = client-இன் உதவியாளர் key (ask.js தலைப்புகளில் ஒன்று) — சரிபார்த்த பின் மட்டும் பயன்படும்:
// தெளிவான தலைப்பு இல்லாத கேள்விக்கு அதன் துறை; AI நடையில் அதன் பேச்சுத் தொனி.
async function answerQuestion(env, birth, question, lastTopic, mode, personaRaw = "", lang = "ta", needRaw = "") {
  const persona = isPersona(personaRaw) ? personaRaw : "general";
  const need = Object.prototype.hasOwnProperty.call(NEED_CAT, needRaw) ? needRaw : ""; // ஆலோசனை ஓடு (தேவைப் பலன்) — பிரிவு நிலையானது, சொல்-கண்டறிதல் இல்லை
  lang = okLang(lang);
  const screened = screenQuestion(question, lang);
  if (screened) return { category: "general", label: "", answer: screened.answer, ai: false, safety: screened.kind };
  const swiss = await fetchSwiss(env, birth);
  const h = buildHoroscope(birth, swiss);
  h._name = birth.name;
  const dashaData = computeDasha(h, birth);
  // "முழு வாழ்க்கைப் பலன்" கேள்வி (தலைப்புச் சொல் இல்லாமல்) → எந்த உதவியாளரிடம் கேட்டாலும் பொதுப் பிரிவு + Mode 2 overview
  const full = !need && isFullReadingQuestion(question);
  // 2026-12-05 — துணைத் தலைப்பு (அரசு வேலை, கடன், வழக்கு …), காலக் கேள்வி (இன்று/இந்த மாதம்/இந்த ஆண்டு), "இப்போது ஏன் கஷ்டம்" (subtopics.js)
  const rawCat = classifyQuestion(question, "");
  const subtopic = full || need ? null : detectSubtopic(question);
  const nowHard = !full && !subtopic && rawCat === "general" && isNowHardQuestion(question);
  const period = full || need ? null : detectPeriod(question);
  const periodOnly = !!period && !subtopic && !nowHard && rawCat === "general";
  if (period && period.year) await ephGridYears(env, [period.year - 1, period.year, period.year + 1]).catch(() => {}); // அந்த ஆண்டின் கோசாரம் Swiss grid-இல்
  const category = need ? NEED_CAT[need] : full ? "general" : subtopic ? (SUBTOPIC_CAT[subtopic] || "general") : periodOnly ? "general" : classifyQuestion(question, lastTopic || (persona !== "general" ? persona : ""));
  const label = full ? "முழு வாழ்க்கைப் பலன்" : topicLabel(category);
  // ஆழ்ந்த கணிப்புகள் (பலன்கள் பக்கத்தின் அதே தீர்ப்பு, நிகழ்வுக் காலம், தோஷம், யோகம், ஏழரைச் சனி, பரிகாரத் திட்டம்) — ஒரே அழைப்பில்.
  // கணக்கு தவறினால் அடிப்படை அடுக்குடன் (வீடு, அதிபதி, காரகன், தசை) பதில் தொடரும்.
  let deep = {};
  try { deep = computeConsultation(h, birth, category, { full, subtopic, period, nowHard }) || {}; } catch (_) { deep = {}; }
  // கேள்வியில் தனித் தலைப்புச் சொல் இல்லை ("எப்போது?", "பரிகாரம் என்ன?") = முந்தைய தலைப்பின் தொடர் கேள்வி → குவிந்த பதில்.
  // (2026-12-02) பொதுப் பிரிவிலும் (சுயம்) "எப்போது? / பரிகாரம்?" தொடர் கேள்வி குவிந்த பதில் பெறும் — முந்தைய தலைப்பு/உதவியாளர் இருந்தால்
  const followUp = !need && !full && !subtopic && !periodOnly && !nowHard && rawCat === "general" && (category !== "general" || !!lastTopic);
  const engineFindings = buildAskAnswer(h, deep.dashaData || dashaData, question, { ...deep, category, name: birth.name, followUp }).answer;
  let answer = engineFindings, ai = false;
  if (mode !== "engine") {
    try {
      // The engine already did the astrology; the LLM only phrases its findings
      // as an astrologer would. Facts come from the engine. An answer that breaks
      // the safety rules is dropped in favour of the engine's own wording.
      const deep = mode === "deep";
      const prompt = buildGeminiAstrologerPrompt({ name: birth.name, question, engineFindings, deep, persona, lang });
      // AI பதில் பாதுகாப்பு விதிகளை மீறினால் engine-இன் பதிலே தரப்படும். தமிழில் மட்டும் கூடுதல் Latin வடிகட்டல்.
      if (lang === "ta") {
        const text = tamilOnly(await callAI(env, prompt, deep ? 6000 : 4000));
        if (text && !answerIsUnsafe(text) && latinWords(text).length <= 2) { answer = stripLatin(text); ai = true; }
      } else {
        const text = cleanNonTamil(await callAI(env, prompt, deep ? 6000 : 4000));
        if (text && !answerIsUnsafe(text)) { answer = text; ai = true; }
      }
    } catch (_) { /* fall back to engine findings */ }
  }
  return { category, label, answer: withSafetyNote(answer, category, question, lang), ai };
}

async function authUser(request, env) {
  const hdr = request.headers.get("Authorization") || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : "";
  if (!token) throw new Error("no token");
  return await verifyIdToken(token, env);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: { ...SECURITY_HEADERS, ...corsHeaders(env, origin) } });
    }

    // Reject browsers whose origin is not allow-listed (defence in depth;
    // CORS already blocks the response, this blocks the work too).
    if (origin && !allowedOrigins(env).includes(origin)) {
      return json(env, origin, { error: "forbidden origin" }, 403);
    }

    try {
      // ── access-code gate (optional) ── if ACCESS_CODE is set, every API
      // call must carry the matching X-Access-Code header. Stops a leaked
      // link being used (and running up AI cost) by anyone who lacks the code.
      // ACCESS_GATE = "off" (wrangler.toml) அணைத்து வைக்கும் — பொது வெளியீட்டுக்கு (உரிமையாளர் கோரிக்கை 2026-11).
      if (env.ACCESS_CODE && env.ACCESS_GATE !== "off") {
        const supplied = request.headers.get("X-Access-Code") || "";
        if (supplied !== env.ACCESS_CODE) {
          return json(env, origin, { error: "access denied" }, 403);
        }
      }

      // ── /api/wa/webhook — Meta WhatsApp Cloud API → இங்கே (Firebase token இல்லை; GET = சரிபார்ப்பு, POST = கையொப்பமிட்ட நிகழ்வுகள்) ──
      if (url.pathname === "/api/wa/webhook") {
        if (request.method === "GET") return waWebhookVerify(env, url);
        if (request.method !== "POST") return new Response("method not allowed", { status: 405 });
        const raw = await request.text();
        if (!(await waSignatureOk(env, raw, request.headers.get("X-Hub-Signature-256")))) return new Response("forbidden", { status: 403 });
        let payload = null; try { payload = JSON.parse(raw); } catch (_) { payload = null; }
        await waWebhookHandle(env, payload).catch(() => {});
        return new Response("ok", { status: 200 });
      }

      // ── /api/bridge/ws?ticket= — மனித ஜோதிடர் அரட்டை WebSocket (Firebase token இல்லை; /api/bridge "ticket" தரும் ஒருமுறை ticket) ──
      if (url.pathname === "/api/bridge/ws") return bridgeSocket(env, request);

      // ── auth (all API routes require a valid Firebase user) ──
      let user;
      try { user = await authUser(request, env); }
      catch (_) { return json(env, origin, { error: "unauthorized" }, 401); }


      // ── rate limit ──
      // பொது வரம்பு தாராளம்: ஒரு ஜாதகம் திறப்பதே பல அழைப்புகள்; கைபேசி இணைய நிறுவனங்களில் பலர் ஒரே IP-ஐப் பகிர்கின்றனர்
      // (CGNAT) — குறுகிய IP வரம்பு உண்மைப் பயனர்களைத் தடுத்துவிடும். செலவுள்ள AI அழைப்புகளுக்கு மட்டும் இறுக்கமான வரம்பு.
      const ip = request.headers.get("CF-Connecting-IP") || "0";
      const local = ip === "0" || ip === "127.0.0.1" || ip === "::1";   // wrangler dev / சோதனை
      if (!(await rateLimit(env, `u:${user.sub}`, 600, 3600))) {
        return json(env, origin, { error: "rate limited" }, 429);
      }
      if (!local && !(await rateLimit(env, `ip:${ip}`, 3000, 3600))) {
        return json(env, origin, { error: "rate limited" }, 429);
      }
      const AI_PATHS = ["/api/predict", "/api/ask-premium"];   // /api/daily: AI உரை கேட்கும்போது மட்டும் (கீழே). (2026-12-02: ask-ai/ask-deep இலவச AI routes நீக்கம் — AI = கட்டணம் மட்டும்)
      if (AI_PATHS.includes(url.pathname) && !(await rateLimit(env, `ai:${user.sub}`, 40, 3600))) {
        return json(env, origin, { error: "rate limited" }, 429);
      }

      // ── Firebase App Check (worker/src/appcheck.js; APP_CHECK = off | monitor | enforce) ──
      const appCheck = await appCheckGate(env, request);
      if (appCheck.block) return json(env, origin, { error: "app_check" }, 401);

      // ── /api/auth/status — OTP உள்நுழைவு இயக்கத்தில் உள்ளதா, இந்தச் சாதனம் இந்த எண்ணுக்குப் பதிவானதா (முதல் சரிபார்த்த அழைப்பு பதியும்) ──
      if (url.pathname === "/api/auth/status") {
        const on = phoneLoginOn(env);
        const d = on ? await checkDevice(user, deviceIdOf(request), hubCaller(env)) : { state: "off", phone: phoneOf(user) };
        return json(env, origin, { phoneLogin: on, device: d.state, phone: d.phone ? maskPhone(d.phone) : "", since: d.at || null,
          requested: !!d.requested, appCheck: appCheck.state, appCheckMode: appCheckMode(env) });
      }
      // ── /api/auth/device-request {note} — வேறு சாதனத்தில் பதிவான எண்: சாதன மாற்றக் கோரிக்கை (நிர்வாகி ஒப்புதல் பின் மட்டும் மாற்றம்) ──
      if (url.pathname === "/api/auth/device-request") {
        if (!phoneLoginOn(env)) return json(env, origin, { error: "off" }, 409);
        const d = await checkDevice(user, deviceIdOf(request), hubCaller(env));
        if (d.state !== "locked") return json(env, origin, { requested: false, device: d.state });
        const body = await request.json().catch(() => ({}));
        const res = await hubCaller(env)("_dev", { uid: user.sub, internal: true }, { op: "request", phone: d.phone, device: deviceIdOf(request), note: clampStr(body && body.note, 200) });
        const requested = !!(res && res.j && res.j.ok && res.j.r && res.j.r.requested);
        if (requested && !d.requested) await notifyOwner(env, { kind: "alert", comment: `சாதன மாற்றக் கோரிக்கை: ${maskPhone(d.phone)} — கணக்கு › ஜோதிடர் மேசை › நிர்வாகம்` }).catch(() => {});
        return json(env, origin, { requested });
      }
      // ── கைபேசி எண் OTP (MSG91 Widget; worker/src/otp.js) — அமைப்பு + access-token சரிபார் ──
      // SMS அனுப்பு/சரிபார் உலாவியில் widget வழியே; சேவையகம் இறுதி access-token-ஐ மட்டும் MSG91-இடம் சரிபார்க்கும்.
      if (url.pathname === "/api/auth/otp-config") {
        // widgetId + tokenAuth (client-public) — உலாவி widget-ஐ ஏற்ற. secret எதுவும் இல்லை.
        const c = otpClientConfig(env);
        return json(env, origin, c ? { ok: true, ...c } : { ok: false });
      }
      // ── /api/auth/otp-precheck {phone, request?} — OTP அனுப்பும் முன் 1:1 பிணைப்புச் சரிபார்ப்பு (2026-12-06 — உரிமையாளர்:
      // "வேறு சாதனத்தில் அதே எண்ணுக்கும், அதே சாதனத்தில் வேறு எண்ணுக்கும் OTP அனுப்பக் கூடாது"). பதிவு இல்லை; SMS செலவு இல்லை.
      // phoneOther (எண் வேறு சாதனத்தில்) எனில் `request:true` → சாதன மாற்றக் கோரிக்கை (உள்நுழையாமலே — நிர்வாகி ஒப்புதல் பின் மட்டும் மாற்றம்).
      if (url.pathname === "/api/auth/otp-precheck") {
        if (!phoneLoginOn(env)) return json(env, origin, { ok: true, state: "off" });
        if (!(await rateLimit(env, `otp:pre:${user.sub}`, 30, 600))) return json(env, origin, { error: "tooMany" }, 429);
        if (!local && !(await rateLimit(env, `otp:preip:${ip}`, 120, 3600))) return json(env, origin, { error: "tooMany" }, 429);
        const body = await request.json().catch(() => ({}));
        const phone = clampStr(body && body.phone, 20), device = deviceIdOf(request);
        const d = await precheckDevice(phone, device, hubCaller(env));
        if (d.state === "badPhone") return json(env, origin, { error: "badNumber" }, 400);
        if (d.state === "device_required") return json(env, origin, { error: "device_required" }, 400);
        if (d.state === "phoneOther" && body && body.request === true && !d.requested) {
          if (!(await rateLimit(env, `otp:req:${device}`, 3, 86400))) return json(env, origin, { error: "tooMany" }, 429);
          const res = await hubCaller(env)("_dev", { uid: user.sub, internal: true }, { op: "request", phone, device, note: clampStr(body.note, 200) });
          const requested = !!(res && res.j && res.j.ok && res.j.r && res.j.r.requested);
          if (requested) await notifyOwner(env, { kind: "alert", comment: `சாதன மாற்றக் கோரிக்கை: ${maskPhone(phone)} — கணக்கு › ஜோதிடர் மேசை › நிர்வாகம்` }).catch(() => {});
          return json(env, origin, { ok: false, state: "phoneOther", since: d.at, requested });
        }
        return json(env, origin, { ok: d.state === "ok" || d.state === "unchecked", state: d.state, since: d.at, requested: d.requested });
      }
      if (url.pathname === "/api/auth/otp-verify") {
        if (!otpConfigured(env)) return json(env, origin, { error: "otp_unavailable" }, 503);
        if (!(await rateLimit(env, `otp:vf:${user.sub}`, 12, 600))) return json(env, origin, { error: "tooMany" }, 429);
        if (!local && !(await rateLimit(env, `otp:ip:${ip}`, 40, 3600))) return json(env, origin, { error: "tooMany" }, 429);
        const body = await request.json().catch(() => ({}));
        // backstop: precheck-ஐத் தவிர்த்து நேரடியாக அழைத்தாலும் 1:1 மீறலுக்கு token இல்லை (MSG91 சரிபார்த்த உண்மை எண்ணுடன்)
        const device = deviceIdOf(request);
        const gate = phoneLoginOn(env) ? async (e164) => {
          const d = await precheckDevice(e164, device, hubCaller(env));
          return d.state === "phoneOther" || d.state === "deviceOther" || d.state === "device_required" ? d.state : null;
        } : null;
        const r = await verifyWidgetToken(env, clampStr(body && body.token, 4096), gate);
        if (r.ok) return json(env, origin, { ok: true, token: r.token });
        return json(env, origin, { error: r.error }, r.error === "otp_unavailable" ? 503 : 400);   // 423 அல்ல — api.js 423-இல் பூட்டு event அனுப்பும்; திரை இங்கேயே சொல்லும்
      }

      // ── ஒரு எண் = ஒரு சாதனம் (worker/src/device-lock.js; PHONE_LOGIN = "on" ஆனால் மட்டும்) ──
      const lockOut = await deviceGate(env, user, request, url.pathname, hubCaller(env));
      if (lockOut) return json(env, origin, lockOut.json, lockOut.status);

      // ── /api/geocode?q= (proxy so the client never hits Nominatim directly) ──
      if (url.pathname === "/api/geocode" && request.method === "GET") {
        const q = clampStr(url.searchParams.get("q") || "", 120);
        const results = await searchPlacesOSM(q);
        return json(env, origin, { results });
      }

      if (request.method !== "POST") return json(env, origin, { error: "method not allowed" }, 405);
      const body = await request.json().catch(() => null);

      // ── /api/compute — full birth report ──
      if (url.pathname === "/api/compute") {
        const birth = normalizeBirth(body);
        const swiss = await fetchSwiss(env, birth);
        const eph = await ephGridYears(env, yearsForBirth(birth)).catch(() => ({ on: false, years: [] })); // cached by fetchSwiss; here for the calc record
        const h = buildHoroscope(birth, swiss);
        const report = computeFullReport(h, birth);
        // `calc` = developer-facing calculation-audit record (engine, settings, time scale); not UI text.
        return json(env, origin, { source: swiss ? "swiss" : "local", report, calc: buildCalcRecord(birth, swiss, h, eph) });
      }

      // ── /api/predict — birth-chart AI reading (prompt built server-side) ──
      if (url.pathname === "/api/predict") {
        // 2026-12-02: AI பலன் = கட்டணம் (kind "predict"); கட்டணம் இல்லாமல் AI அழைப்பு இல்லை
        if (!(await chargeFor(env, user, body, "predict", PAYDEPS))) return json(env, origin, { error: "payment required" }, 402);
        const birth = normalizeBirth(body);
        const swiss = await fetchSwiss(env, birth);
        const h = buildHoroscope(birth, swiss);
        const report = computeFullReport(h, birth);
        const dashaInfo = currentDashaInfo(report.dashaData);
        const lang = okLang(body?.lang);
        const prompt = buildBirthPrompt({
          person: { name: birth.name, dob: birth.dob, tob: birth.tob, ampm: birth.ampm, pob: birth.pob },
          horoscope: h, dashaInfo, lang,
        });
        const text = await safeAI(env, prompt, 4000, lang);
        return json(env, origin, { text });
      }

      // ── /api/daily — daily/specific-date bundle + AI reading ──
      if (url.pathname === "/api/daily") {
        const birth = normalizeBirth(body);
        const targetDateISO = /^\d{4}-\d{2}-\d{2}$/.test(body?.targetDateISO || "") ? body.targetDateISO : null;
        const withText = body?.withText !== false;
        const swiss = await fetchSwiss(env, birth);
        if (targetDateISO) await ephGridYears(env, yearsAround(targetDateISO, -45, 45)).catch(() => {});
        const h = buildHoroscope(birth, swiss);
        const dashaData = computeDasha(h, birth);
        // 2026-12-05: இன்றைய இடம் (பயனர் இப்போது இருக்கும் ஊர் — client todayGeo) → உதயம்/நல்ல நேரம்/ஹோரை/கோசாரம் அதன்படி; பொருந்தாவிட்டால் பிறந்த ஊர்
        const nowDay = targetDateISO || (() => { const n = engine.civilNow(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; })();
        const nowPlace = normalizeNowPlace(body?.now, nowDay, (tz, y, m, d) => zoneOffsetHours(tz, y, m, d, 6, 0));
        const daily = computeDailyBundle(h, dashaData, birth, targetDateISO, nowPlace);
        let text = "";
        // AI உரை = கட்டணம் (kind "daily", 2026-12-02); கட்டணம் சரியில்லை எனில் 402 — கணக்கு மட்டும் கேட்கும் அழைப்பு (withText:false) இலவசம்
        if (withText && !(await chargeFor(env, user, body, "daily", PAYDEPS))) return json(env, origin, { error: "payment required" }, 402);
        // AI வரம்பு தாண்டினால் கணக்கு மட்டும் திரும்பும் (AI உரை இல்லாமல்) — தினப்பலன் பக்கம் தடைபடாது
        if (withText && (await rateLimit(env, `ai:${user.sub}`, 40, 3600))) {
          const lang = okLang(body?.lang);
          const prompt = buildDailyPrompt({ person: { name: birth.name }, horoscope: h, daily, lang });
          text = await safeAI(env, prompt, 3500, lang);
        }
        return json(env, origin, { daily, text });
      }

      // ── /api/translate — engine உருவாக்கிய தமிழ் உரையை en/hi-க்கு (வழி A பகுதி 2) ──
      if (url.pathname === "/api/translate") {
        const lang = okLang(body?.lang);
        const texts = Array.isArray(body?.texts) ? body.texts.slice(0, 80).map((t) => clampStr(t, 600)) : [];
        if (lang === "ta" || texts.length === 0) return json(env, origin, { translations: texts });
        // AI வரம்பு தாண்டினால் தமிழ் மூலமே திரும்பும் (UI தடைபடாது)
        if (!(await rateLimit(env, `ai:${user.sub}`, 40, 3600))) return json(env, origin, { translations: texts });
        const translations = await translateTexts(env, texts, lang, callAI);
        return json(env, origin, { translations });
      }

      // ── /api/backtest — verify a past event against engine rules ──
      if (url.pathname === "/api/backtest") {
        const birth = normalizeBirth(body);
        const topic = clampStr(body?.topic, 30) || "marriage";
        const eventDateISO = clampStr(body?.eventDateISO, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDateISO)) return json(env, origin, { error: "bad eventDateISO" }, 400);
        const h = buildHoroscope(birth, await fetchSwiss(env, birth));
        return json(env, origin, { result: computeBacktest(h, birth, topic, eventDateISO) });
      }

      // ── /api/event-timing — life-event timing windows for a topic ──
      // ── கட்டணப் பகுதிகள் (2026-12-02): `lic` (உரிமத் token/பட்டியல்) இல்லாமல் 402 — முழு ஜாதக அறிக்கை (full/super) உரிமம் தேவை ──
      const needFull = async (birth) => !(await licensed(env, body?.lic, "full", chartKey(birth), user.sub));
      const LOCKED = { error: "license required", locked: true };
      if (url.pathname === "/api/event-timing") {
        const birth = normalizeBirth(body);
        if (await needFull(birth)) return json(env, origin, LOCKED, 402);
        const topic = clampStr(body?.topic, 30) || "marriage";
        const h = buildHoroscope(birth, await fetchSwiss(env, birth));
        return json(env, origin, { result: computeEventTiming(h, birth, topic) });
      }

      // ── /api/nak-bhava — nakshatra-bhava linkage analysis ──
      if (url.pathname === "/api/nak-bhava") {
        const birth = normalizeBirth(body);
        const h = buildHoroscope(birth, await fetchSwiss(env, birth));
        return json(env, origin, { result: computeNakBhava(h, birth) });
      }

      // ── /api/period-forecast — பிறப்பு-சார்ந்த வார / மாத கோசாரம் (structured, no prose) ──
      if (url.pathname === "/api/period-forecast") {
        const birth = normalizeBirth(body);
        if (await needFull(birth)) return json(env, origin, LOCKED, 402);
        const period = body?.period === "month" ? "month" : "week";
        const startISO = /^\d{4}-\d{2}-\d{2}$/.test(body?.startISO || "") ? body.startISO : null;
        const swiss = await fetchSwiss(env, birth);
        if (startISO) await ephGridYears(env, yearsAround(startISO, -2, 40)).catch(() => {});
        const h = buildHoroscope(birth, swiss);
        return json(env, origin, { result: computePeriodForecast(h, birth, period, startISO) });
      }

      // ── /api/rel-graph — கிரக உறவு வரைபடம் (nodes/edges + per-planet/house summary) ──
      if (url.pathname === "/api/rel-graph") {
        const birth = normalizeBirth(body);
        const h = buildHoroscope(birth, await fetchSwiss(env, birth));
        return json(env, origin, { result: computeRelGraph(h, birth) });
      }

      // ── /api/transit-table — ஒரு மாதத்தின் கோசார அட்டவணை (பிறப்பு சூழலுடன்) ──
      if (url.pathname === "/api/transit-table") {
        const birth = normalizeBirth(body);
        if (await needFull(birth)) return json(env, origin, LOCKED, 402);
        const year = Number(body?.year), month = Number(body?.month);
        if (!Number.isInteger(year) || year < 1900 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12) return json(env, origin, { error: "bad year/month" }, 400);
        const swiss = await fetchSwiss(env, birth);
        await ephGridYears(env, yearsAround(`${year}-${String(month).padStart(2, "0")}-15`, -45, 45)).catch(() => {});
        const h = buildHoroscope(birth, swiss);
        return json(env, origin, { result: computeTransitTable(h, birth, year, month) });
      }

      // ── /api/compare — இரு ஜாதக ஒப்பீடு (a, b = பிறப்பு விவரங்கள்) ──
      if (url.pathname === "/api/compare") {
        const a = normalizeBirth(body?.a), b = normalizeBirth(body?.b);
        if (await needFull(a)) return json(env, origin, LOCKED, 402);
        const [sa, sb] = await Promise.all([fetchSwiss(env, a), fetchSwiss(env, b)]);
        return json(env, origin, { result: computeCompare(buildHoroscope(a, sa), a, buildHoroscope(b, sb), b) });
      }

      // ── /api/rectify — பிறப்பு நேரத் திருத்தம்: நடந்த நிகழ்வுகள் (≤8) → ±rangeMin நிமிட candidate scan ──
      if (url.pathname === "/api/rectify") {
        const birth = normalizeBirth(body);
        if (await needFull(birth)) return json(env, origin, LOCKED, 402);
        const raw = Array.isArray(body?.events) ? body.events.slice(0, 8) : [];
        const events = raw.map((e) => ({ type: clampStr(e?.type, 20), dateISO: clampStr(e?.dateISO, 10) })).filter((e) => /^\d{4}(-\d{2}-\d{2})?$/.test(e.dateISO)); // "YYYY" = ஆண்டு மட்டும் (2026-12-03)
        if (!events.length) return json(env, origin, { error: "no events" }, 400);
        const rangeMin = Math.max(10, Math.min(180, Math.round(Number(body?.rangeMin) || 60)));
        await ephGridYears(env, yearsForBirth(birth, { natal: true })).catch(() => {}); // candidate charts around the birth time on Swiss
        return json(env, origin, { result: computeRectification(birth, events, rangeMin) });
      }

      // ── /api/year-timeline — ஆண்டுக் காலவரிசை (12 மாதம்: தசை/புக்தி, குரு/சனி/ராகு பெயர்ச்சி, ஏழரைச் சனி) — இலவசம் (2026-12-03) ──
      if (url.pathname === "/api/year-timeline") {
        const birth = normalizeBirth(body);
        const startISO = /^\d{4}-\d{2}-\d{2}$/.test(body?.startISO || "") ? body.startISO : null;
        const h = buildHoroscope(birth, await fetchSwiss(env, birth));
        return json(env, origin, { result: computeYearTimeline(h, birth, startISO) });
      }

      // ── /api/jamakkol — ஜாமக்கோள் ஆருடம் (2026-12-03; src/jamakkol.js) — இலவசம்; பிறப்பு விவரம் தேவையில்லை (இடம் + ஆருட ராசி மட்டும்) ──
      if (url.pathname === "/api/jamakkol") {
        const arudam = Number(body?.arudam);
        if (!Number.isInteger(arudam) || arudam < 0 || arudam > 11) return json(env, origin, { error: "arudam" }, 400);
        const question = clampStr(body?.question, 300);
        // கேள்வி = மற்ற /api/ask* பாதைகளின் அதே பாதுகாப்புச் சோதனை (ஆயுள்/மரணம், கருவின் பாலினம், நெருக்கடி)
        const screened = question ? screenQuestion(question, "ta") : null;
        if (screened) return json(env, origin, { result: { refused: true, kind: screened.kind, reason: screened.answer } });
        // நேர மண்டலம்: client-இன் சாதன மண்டலம் (IANA); இல்லையேல் IST. இடம் (பிறந்த ஊர் = இப்போதைய இடத்துக்கு மாற்று) மண்டலத்துடன்
        // பொருந்தாவிட்டால் (தீர்க்கரேகை நேரம் 3 மணிக்கு மேல் வேறுபடும்) — சென்னை. லாட்டிடியூட் ±66°-க்கு மேல் (உதயம் இல்லாத பகுதி) — சென்னை.
        const nowUtc = new Date();
        let tzOffset = 5.5;
        const zone = typeof body?.tz === "string" && /^[A-Za-z_]+\/[A-Za-z_\/+-]+$/.test(body.tz) ? body.tz : "";
        if (zone) { try { tzOffset = zoneOffsetHours(zone, nowUtc.getUTCFullYear(), nowUtc.getUTCMonth() + 1, nowUtc.getUTCDate(), nowUtc.getUTCHours(), nowUtc.getUTCMinutes()); } catch { tzOffset = 5.5; } }
        if (!Number.isFinite(tzOffset) || tzOffset < -12 || tzOffset > 14) tzOffset = 5.5;
        let lat = Number(body?.lat), lon = Number(body?.lon), placeNote = null;
        const geoOk = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 66 && Math.abs(lon) <= 180 && Math.abs(lon / 15 - tzOffset) <= 3;
        if (!geoOk) { if (Number.isFinite(lat) && Number.isFinite(lon)) placeNote = "கொடுத்த இடம் இப்போதைய நேர மண்டலத்துடன் பொருந்தாததால் சென்னைக்குக் கணக்கிடப்பட்டது"; lat = 13.0827; lon = 80.2707; tzOffset = 5.5; }
        await ephGridYears(env, yearsAround(/^\d{4}-\d{2}-\d{2}$/.test(body?.date || "") ? body.date : null, -2, 2)).catch(() => {});
        engine.setEngineTimezone(tzOffset);
        const now = engine.civilNow();
        const p2 = (n) => String(n).padStart(2, "0");
        const okDate = (str) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(str || "")) return false; const [y, m, d] = str.split("-").map(Number); const dt = new Date(y, m - 1, d); return y >= 1900 && y <= 2100 && dt.getMonth() === m - 1 && dt.getDate() === d; };
        const okTime = (str) => /^\d{2}:\d{2}$/.test(str || "") && Number(str.slice(0, 2)) <= 23 && Number(str.slice(3)) <= 59;
        const date = okDate(body?.date) ? body.date : `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`;
        const time = okTime(body?.time) ? body.time : `${p2(now.getHours())}:${p2(now.getMinutes())}`;
        const topic = clampStr(body?.topic, 16) || "general";
        const opp = Number(body?.opponentArudam);
        const result = computeJamakkol({ date, time, lat, lon, tz: tzOffset, arudam, topic, question, opponentArudam: Number.isInteger(opp) && opp >= 0 && opp <= 11 ? opp : undefined });
        if (placeNote && result && !result.refused) result.note = placeNote;
        return json(env, origin, { result });
      }

      // ── /api/time-sensitivity — பிறப்பு நேர உறுதி: எந்தக் காரணி எத்தனை நிமிடத்தில் மாறும் (engine scan) ──
      if (url.pathname === "/api/time-sensitivity") {
        const birth = normalizeBirth(body);
        if (await needFull(birth)) return json(env, origin, LOCKED, 402);
        await ephGridYears(env, yearsForBirth(birth, { natal: true })).catch(() => {}); // ±180 min scan around the birth on Swiss
        return json(env, origin, { result: computeTimeSensitivity(birth) });
      }

      // ── /api/integrated — ஒருங்கிணைந்த பலன்: Mode 1 (ஒரு பிரிவு) / Mode 2 (எல்லாம்) ──
      if (url.pathname === "/api/integrated") {
        const birth = normalizeBirth(body);
        const category = clampStr(body?.category, 20) || null;
        const h = buildHoroscope(birth, await fetchSwiss(env, birth));
        const R = computeIntegrated(h, birth, category, { graph: body?.graph === true, nakBhava: body?.nakBhava === true });
        // 2026-12-02: வாழ்க்கைப் பிரிவின் ஆழ்விவரம் (ஆதரவு/எதிர் காரணிகள், எல்லாக் காலங்கள், தசை தொடர்பு, கோசாரம், இணைப்புகள்) = உரிமம் (full / அந்தப் பிரிவின் அறிக்கை);
        // இலவசம் = தீர்ப்பு, தொனி, அடுத்த காலம், முழு வாழ்க்கைச் சுருக்கம், 6 கருவி அட்டைகள், பரிகாரம், தோஷம்.
        const ck = chartKey(birth);
        const fullOk = await licensed(env, body?.lic, "full", ck, user.sub);
        const strip = async (b) => {
          if (!b || b.kind !== "life") return b;
          const prod = CAT_PRODUCT[b.key];
          if (fullOk || (prod && (await licensed(env, body?.lic, prod, ck, user.sub)))) return b;
          return { ...b, locked: true, supporting: [], challenging: [], conflicts: [], transit: [], nakshatraLinks: null, related: [],
            houses: null, karakas: null, timing: b.timing ? { ...b.timing, windows: [] } : b.timing,
            dasha: b.dasha ? { ...b.dasha, mdRelation: null, adRelation: null } : b.dasha };
        };
        if (R && Array.isArray(R.categories)) R.categories = await Promise.all(R.categories.map(strip));
        else if (R && R.kind === "life") Object.assign(R, await strip(R));
        return json(env, origin, { result: R });
      }

      // ── /api/personality — ஆளுமை & உள்ளம் (உளவியல்/ஆளுமை profile; இலவசம்) ──
      if (url.pathname === "/api/personality") {
        const birth = normalizeBirth(body);
        const h = buildHoroscope(birth, await fetchSwiss(env, birth));
        return json(env, origin, { result: computePersonalityReport(h, birth) });
      }

      // ── /api/porutham — marriage matching (10 porutham + dasha compat) ──
      if (url.pathname === "/api/porutham") {
        // 2026-12-02: பிறந்த இடம் (lat/lon) client தந்தால் அதுவே; இல்லையேல் சென்னை (geoGiven flag → சேவையகக் குறிப்பு). நேரம் தந்தாரா (timeGiven) → குறிப்பு.
        const geoOk = (o) => Number.isFinite(Number(o?.lat)) && Number.isFinite(Number(o?.lon)) && Math.abs(Number(o.lat)) <= 90 && Math.abs(Number(o.lon)) <= 180;
        const norm = (o) => {
          const given = geoOk(o);
          const b = normalizeBirth(given ? { ...o, lat: Number(o.lat), lon: Number(o.lon) } : { ...o, lat: 13.0827, lon: 80.2707 });
          return given ? b : { ...b, lat: NaN, lon: NaN }; // NaN → computePorutham சென்னை + "இடம் இல்லை" குறிப்பு
        };
        const bride = norm(body?.bride || {});
        const groom = norm(body?.groom || {});
        const ayanamsaKey = AYANAMSAS.has(body?.ayanamsaKey) ? body.ayanamsaKey : "lahiri";
        // 2026-12-05: பொருத்தமும் Swiss நிலைகளில் — ஒவ்வொருவரின் ஜாதகப் பக்கத்தின் அதே நட்சத்திரம்/பாதம்/லக்னம்.
        // இடம் இல்லாதவருக்கு computePorutham போலவே சென்னை. backend இல்லையேல் null → in-Worker engine.
        const forSwiss = (b) => ({ ...b, lat: Number.isFinite(b.lat) ? b.lat : 13.0827, lon: Number.isFinite(b.lon) ? b.lon : 80.2707, ayanamsaKey, nodeType: "mean" });
        const [swBride, swGroom] = await Promise.all([fetchSwiss(env, forSwiss(bride)), fetchSwiss(env, forSwiss(groom))]);
        const P = computePorutham(bride, groom, ayanamsaKey, { brideTime: !!body?.bride?.timeGiven, groomTime: !!body?.groom?.timeGiven, swiss: { bride: swBride, groom: swGroom } });
        // 2026-12-02: இலவசம் = மதிப்பெண் + 10 பொருத்தம் பொருந்துமா; உரிமம் (porutham/super) = ஒவ்வொன்றின் விளக்கம், தசா-பொருத்தம், பாப சாம்யம், செவ்வாய் தோஷம்
        if (!(await licensed(env, body?.lic, "porutham", pairKey(bride, groom), user.sub))) {
          // இலவசம்: மதிப்பெண் + பொருந்துமா + ஒரே வரித் தீர்ப்பு; உரிமம்: விளக்கம், தோஷம், இருவரின் திருமண வீடு, காலம், ஒப்பீடு, PDF
          return json(env, origin, { result: { ...P, locked: true, results: (P.results || []).map((r) => ({ ...r, desc: "" })), dashaCompat: null, papaSamyam: null, chevvai: null, guna36: P.guna36 ? { ...P.guna36, kootas: P.guna36.kootas.map((k) => ({ ...k, desc: "" })) } : null, full: P.full ? { verdict: P.full.verdict, notes: P.full.notes } : null } });
        }
        return json(env, origin, { result: P });
      }

      // ── /api/eph-grid {from, days} — Swiss grid window for the browser's public panchangam (home card); numbers only, no logic ──
      if (url.pathname === "/api/eph-grid") {
        const from = /^\d{4}-\d{2}-\d{2}$/.test(body?.from || "") ? body.from : null;
        const days = Math.max(7, Math.min(99, Math.round(Number(body?.days) || 93)));
        if (!from) return json(env, origin, { error: "bad from" }, 400);
        const y = Number(from.slice(0, 4));
        if (y < 1950 || y > 2099) return json(env, origin, { error: "bad from" }, 400);
        let grid = null;
        try { grid = await ephGridWindow(env, from, days); } catch (_) { grid = null; }
        return json(env, origin, { grid });
      }

      // ── /api/rasi-palan — 12 ராசி பலன் (பிறப்பு விவரம் தேவையில்லை) ──
      if (url.pathname === "/api/rasi-palan") {
        const rashiIdx = body?.rashiIdx;
        if (typeof rashiIdx !== "number" || !Number.isInteger(rashiIdx) || rashiIdx < 0 || rashiIdx > 11) return json(env, origin, { error: "bad rashiIdx" }, 400);
        const targetDateISO = /^\d{4}-\d{2}-\d{2}$/.test(body?.targetDateISO || "") ? body.targetDateISO : null;
        const lat = body?.lat, lon = body?.lon;
        const okGeo = typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90 && Number.isFinite(lon) && lon >= -180 && lon <= 180;
        const ayanamsaKey = AYANAMSAS.has(body?.ayanamsaKey) ? body.ayanamsaKey : "lahiri";
        await ephGridYears(env, yearsAround(targetDateISO, -3, 3)).catch(() => {});
        return json(env, origin, { result: computeRasiPalan(rashiIdx, targetDateISO, okGeo ? lat : 13.0827, okGeo ? lon : 80.2707, ayanamsaKey) });
      }

      // ── /api/rasi-period — ராசி பலன்: வாரம் / மாதம் / ஆண்டு (கோசாரக் கணக்கு) ──
      if (url.pathname === "/api/rasi-period") {
        const rashiIdx = body?.rashiIdx;
        if (typeof rashiIdx !== "number" || !Number.isInteger(rashiIdx) || rashiIdx < 0 || rashiIdx > 11) return json(env, origin, { error: "bad rashiIdx" }, 400);
        const period = ["week", "month", "year"].includes(body?.period) ? body.period : "week";
        const lat = body?.lat, lon = body?.lon;
        const okGeo = typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90 && Number.isFinite(lon) && lon >= -180 && lon <= 180;
        const ayanamsaKey = AYANAMSAS.has(body?.ayanamsaKey) ? body.ayanamsaKey : "lahiri";
        await ephGridYears(env, yearsAround(null, -2, period === "year" ? 370 : 40)).catch(() => {});
        return json(env, origin, { result: computeRasiPeriod(rashiIdx, period, okGeo ? lat : 13.0827, okGeo ? lon : 80.2707, ayanamsaKey) });
      }

      // ── /api/festivals — ஒரு ஆண்டின் தமிழ்ப் பண்டிகைகள் (சரிபார்க்கப்பட்ட விதிகள்) ──
      if (url.pathname === "/api/festivals") {
        const year = body?.year;
        if (typeof year !== "number" || !Number.isInteger(year) || year < 1950 || year > 2100) return json(env, origin, { error: "bad year" }, 400);
        await ephGridYears(env, [year - 1, year, year + 1]).catch(() => {}); // rules bisect across the year edges (Margazhi/Thai)
        return json(env, origin, { result: computeFestivals(year) });
      }

      // ── /api/vratham — ஓர் ஆண்டின் மாத விரத நாட்கள் (அமாவாசை, பௌர்ணமி, ஏகாதசி, பிரதோஷம்…) ──
      // ── /api/report-notify : பயனரின் கருத்து/புகாரை உரிமையாளரின் WhatsApp-க்கு அறிவிப்பாக அனுப்புதல் ──
      // உரிமையாளரின் எண்ணும் சாவியும் Worker ரகசியங்களில் மட்டும் (WHATSAPP_PHONE, CALLMEBOT_APIKEY); அவை எந்தப் பதிலிலும்
      // வெளியே போவதில்லை. ரகசியங்கள் இல்லையெனில் எதுவும் அனுப்பப்படாது ({ sent:false }). புகாரின் முழு விவரம் Firestore `reports`-இல்.
      if (url.pathname === "/api/report-notify") {
        if (!(await rateLimit(env, `rn:${user.sub}`, 6, 3600))) return json(env, origin, { sent: false }, 200);
        const sent = await notifyOwner(env, body || {});
        return json(env, origin, { sent }, 200);
      }

      if (url.pathname === "/api/vratham") {
        const year = body?.year;
        if (typeof year !== "number" || !Number.isInteger(year) || year < 1950 || year > 2100) return json(env, origin, { error: "bad year" }, 400);
        await ephGridYears(env, [year - 1, year, year + 1]).catch(() => {});
        return json(env, origin, { result: computeVratham(year) });
      }

      // ── /api/navagraha — நவகிரக வழிபாட்டுக் குறிப்புகள் ──
      if (url.pathname === "/api/navagraha") {
        return json(env, origin, { result: navagrahaReference() });
      }

      // ── /api/muhurta-month — மாத சுப நாட்கள் (+ தாரா பலம் / சந்திராஷ்டமம்) ──
      if (url.pathname === "/api/muhurta-month") {
        const year = body?.year, month = body?.month;
        if (typeof year !== "number" || typeof month !== "number" || !Number.isInteger(year) || year < 1900 || year > 2100 || !Number.isInteger(month) || month < 0 || month > 11) return json(env, origin, { error: "bad month" }, 400);
        const lat = body?.lat, lon = body?.lon;
        const okGeo = typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90 && Number.isFinite(lon) && lon >= -180 && lon <= 180;
        // null/undefined → தனிப்பயன் இல்லை (Number(null) === 0 என்பதால் வகையை நேரடியாகச் சரிபார்)
        const intIn = (v, lo, hi) => (typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi ? v : null);
        const birthNakIdx = intIn(body?.birthNakIdx, 0, 26);
        const birthMoonRashi = intIn(body?.birthMoonRashi, 0, 11);
        // இடத்தின் நேர மண்டலம் (client: பிறந்த இடத்தின் IANA பெயர்). இடம் அந்த மண்டலத்துடன் பொருந்தாவிட்டால் (அல்லது மண்டலம் இல்லாமல் இந்தியாவுக்கு வெளியே)
        // சென்னை + IST — வெளிநாட்டு அட்ச/தீர்க்க ரேகைக்கு IST கடிகாரம் என்ற கலப்பு வரக் கூடாது.
        const zone = typeof body?.tz === "string" && body.tz.length <= 64 ? body.tz : "";
        const offOn = (d) => { if (!zone) return 5.5; try { const o = zoneOffsetHours(zone, year, month + 1, d, 6, 0); return Number.isFinite(o) && o >= -12 && o <= 14 ? o : 5.5; } catch { return 5.5; } };
        const geoFits = okGeo && Math.abs(lat) <= 66 && Math.abs(lon / 15 - offOn(15)) <= 3;
        await ephGridYears(env, yearsAround(`${year}-${String(month + 1).padStart(2, "0")}-15`, -45, 45)).catch(() => {});
        return json(env, origin, { result: computeMonthMuhurta(year, month, geoFits ? lat : 13.0827, geoFits ? lon : 80.2707, birthNakIdx, birthMoonRashi, geoFits && zone ? offOn : null) });
      }

      // ── /api/push/* — கைபேசி அறிவிப்புகள் (KV `RL` + VAPID தேவை; இல்லையெனில் enabled:false) ──
      if (url.pathname === "/api/push/status") return json(env, origin, await pushStatus(env, user.sub));
      if (url.pathname === "/api/push/subscribe") return json(env, origin, await pushSubscribe(env, user.sub, body || {}));
      if (url.pathname === "/api/push/unsubscribe") return json(env, origin, await pushUnsubscribe(env, user.sub));

      // ── /api/wa/* — WhatsApp தினசரிப் பஞ்சாங்கச் சந்தா (2026-12-03; KV `RL` + WA_TOKEN/WA_PHONE_ID தேவை; இல்லையெனில் enabled:false) ──
      if (url.pathname === "/api/wa/status") return json(env, origin, await waStatus(env, user.sub));
      if (url.pathname === "/api/wa/subscribe") { const mExp = await memberExp(env, body?.lic, user.sub); const r = await waSubscribe(env, user.sub, body || {}, Date.now(), mExp ? async () => true : (k) => chargeFor(env, user, body || {}, k, PAYDEPS), mExp); /* ஆண்டு உறுப்பினர் → கட்டணம் இல்லை, உறுப்பினர் முடிவு வரை */ return json(env, origin, r, r.ok ? 200 : r.error === "payment" ? 402 : 400); }
      if (url.pathname === "/api/wa/update") { const r = await waUpdate(env, user.sub, body || {}); return json(env, origin, r, r.ok ? 200 : 400); }
      if (url.pathname === "/api/wa/unsubscribe") return json(env, origin, await waUnsubscribe(env, user.sub));

      // ── /api/remedy-plan — வேர்க் காரண அடிப்படைப் பரிகாரத் திட்டம் ──
      if (url.pathname === "/api/remedy-plan") {
        const birth = normalizeBirth(body);
        const h = buildHoroscope(birth, await fetchSwiss(env, birth));
        return json(env, origin, { result: computeRemedyPlan(h, computeFullReport(h, birth), birth) });
      }

      // ── /api/alt-dashas — யோகினி + அஷ்டோத்தரி தசை ──
      // ── /api/report/naming · /api/report/muhurtham (2026-12-05) — குழந்தைப் பெயர் சூட்டல் நாட்கள் (₹49) / நிகழ்வு முகூர்த்தம் 6 மாதம் (₹79); client PDF வரையும் ──
      if (url.pathname === "/api/report/naming" || url.pathname === "/api/report/muhurtham") {
        const intIn = (v, lo, hi) => (typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi ? v : null);
        const nakIdx = intIn(body?.nakIdx, 0, 26);
        const startISO = /^\d{4}-\d{2}-\d{2}$/.test(body?.startISO || "") ? body.startISO : (() => { const n = engine.civilNow(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; })();
        const lat = typeof body?.lat === "number" ? body.lat : null, lon = typeof body?.lon === "number" ? body.lon : null;
        if (nakIdx === null) return json(env, origin, { error: "bad nakIdx" }, 400);
        if (url.pathname === "/api/report/naming") {
          const pada = intIn(body?.pada, 1, 4);
          if (pada === null) return json(env, origin, { error: "bad pada" }, 400);
          if (!(await licensed(env, body?.lic, "babyname", namingKey(nakIdx, pada), user.sub))) return json(env, origin, LOCKED, 402);
          await ephGridYears(env, yearsAround(startISO, -5, 70)).catch(() => {});
          return json(env, origin, { result: computeNamingReport({ nakIdx, pada, lat, lon, startISO }) });
        }
        const activity = clampStr(body?.activity, 12), moonRashi = intIn(body?.moonRashi, 0, 11);
        if (!REPORT_ACTIVITIES.includes(activity) || moonRashi === null) return json(env, origin, { error: "bad activity/rashi" }, 400);
        if (!(await licensed(env, body?.lic, "muhurtham", muhurthamKey(activity, nakIdx, startISO), user.sub))) return json(env, origin, LOCKED, 402);
        await ephGridYears(env, yearsAround(startISO, -5, 200)).catch(() => {});
        return json(env, origin, { result: computeMuhurthamReport({ activity, nakIdx, moonRashi, lat, lon, startISO }) });
      }

      // ── /api/report/yearly {year} — ஆண்டுப் பலன் அறிக்கை (கட்டணம்: yearly/super உரிமம், key = ஜாதகக் குறி#ஆண்டு) ──
      if (url.pathname === "/api/report/yearly") {
        const birth = normalizeBirth(body);
        const year = Number(body?.year);
        if (!Number.isInteger(year) || year < 1950 || year > 2100) return json(env, origin, { error: "bad year" }, 400);
        if (!(await licensed(env, body?.lic, "yearly", yearlyKey(birth, year), user.sub))) return json(env, origin, LOCKED, 402);
        const swiss = await fetchSwiss(env, birth);
        await ephGridYears(env, yearsAround(`${year}-01-01`, -31, 400)).catch(() => {});
        const h = buildHoroscope(birth, swiss);
        return json(env, origin, { result: computeYearlyReport(h, birth, year) });
      }

      // ── /api/report/full — முழு ஜாதக அறிக்கை ஆவணம் (2026-12-02; உரிமம் full/super, key = ஜாதகக் குறி). ஜோதிடர் சொல்வது போன்ற
      //    15 அதிகாரம் — engine மட்டும் (AI இல்லை); client renderDocHtml → PDF ──
      if (url.pathname === "/api/report/full") {
        const birth = normalizeBirth(body);
        if (await needFull(birth)) return json(env, origin, LOCKED, 402);
        const h = buildHoroscope(birth, await fetchSwiss(env, birth));
        return json(env, origin, { doc: buildFullReportDoc(h, birth) });
      }

      if (url.pathname === "/api/alt-dashas") {
        const birth = normalizeBirth(body);
        if (await needFull(birth)) return json(env, origin, LOCKED, 402);
        const h = buildHoroscope(birth, await fetchSwiss(env, birth));
        return json(env, origin, { result: computeAltDashas(h, birth) });
      }

      // ── /api/ask — ஆலோசனை அரட்டை: engine கணக்கிட்ட பதில் (LLM இல்லை; எல்லா மொழிக்கும் — en/hi-க்கு client-இன் DOM மொழிபெயர்ப்பி) ──
      //   2026-12-02: ask-ai / ask-deep (இலவச AI) நீக்கம். AI விரிவான பதில் = /api/ask-premium (கட்டணத்துக்குப் பின்).
      //   பாதுகாப்பு வரிசை (worker/src/safety.js): கேள்விச் சோதனை → engine பதில் → (AI) → AI பதிலின் சோதனை → எச்சரிக்கைக் குறிப்பு.
      if (url.pathname === "/api/ask") {
        const birth = normalizeBirth(body);
        const question = clampStr(body?.question, 300);
        const lastTopic = clampStr(body?.lastTopic, 40);
        const out = await answerQuestion(env, birth, question, lastTopic, "engine", clampStr(body?.persona, 20), okLang(body?.lang), clampStr(body?.need, 20));
        return json(env, origin, out);
      }

      // ── /api/pay/status — கட்டணம் இயக்கத்தில் உள்ளதா + விலைகள் (ரூபாய்) ──
      if (url.pathname === "/api/pay/status") {
        return json(env, origin, { enabled: payEnabled(env), prices: priceTable(), currency: "INR", licenses: licenseEnabled(env) });
      }

      // ── /api/order {kind} — Razorpay order (தொகை சேவையகத்தின் விலை அட்டவணையிலிருந்து மட்டும்) ──
      if (url.pathname === "/api/order") {
        const kind = clampStr(body?.kind, 12);
        try {
          const order = await createOrder(env, kind);
          return json(env, origin, { orderId: order.id, amount: order.amount, kind, keyId: env.RAZORPAY_KEY_ID });
        } catch (_) {
          return json(env, origin, { error: "payment not available" }, 503);
        }
      }

      // ── /api/bridge {action, …} — மனித ஜோதிடர் பாலம் (worker/src/bridge.js; பணப்பை நிரப்புதல் = Razorpay சரிபார்ப்புக்குப் பின்) ──
      if (url.pathname === "/api/bridge") {
        if (body && body.action === "ice") return json(env, origin, await iceServers(env));
        const r = await handleBridge(env, user, body || {}, { payEnabled, verifyPaid });
        return json(env, origin, r.json, r.status);
      }

      // ── /api/license/issue {kind, key, razorpay_*} — அறிக்கை/ஆழ்பகுதி உரிமம் (2026-12-02): கட்டணச் சரிபார்ப்புக்குப் பின் கையொப்பமிட்ட token ──
      if (url.pathname === "/api/license/issue") {
        const kind = clampStr(body?.kind, 12);
        // ஆண்டு உறுப்பினர்: key = இந்தக் கணக்கு (client தருவதை நம்பாமல்); நடப்பு உறுப்பினர் இருந்தால் அதன் முடிவிலிருந்து +365 நாள்
        const isMember = kind === MEMBER.product;
        const key = isMember ? user.sub : clampStr(body?.key, 120);
        if (!LICENSED.includes(kind) || !key) return json(env, origin, { error: "bad kind/key" }, 400);
        const exp = isMember ? Math.max(Date.now(), await memberExp(env, body?.lic, user.sub)) + MEMBER.days * 86400000 : 0;
        const charge = await chargeFor(env, user, body, kind, PAYDEPS);
        if (!charge) return json(env, origin, { error: "payment verification failed" }, 402);
        const token = await signLicense(env, { product: kind, key, paymentId: charge.id, exp });
        if (!token) { await undoCharge(env, user, charge); return json(env, origin, { error: "license unavailable" }, 503); }
        return json(env, origin, { token, product: kind, key, paymentId: charge.id, via: charge.via, ...(isMember ? { exp } : {}) });
      }

      // ── /api/ask-premium — AI விரிவான பதில், கட்டணச் சரிபார்ப்புக்குப் பின் மட்டும் (kind "chat") ──
      if (url.pathname === "/api/ask-premium") {
        if (!(await chargeFor(env, user, body, "chat", PAYDEPS))) return json(env, origin, { error: "payment verification failed" }, 402);
        const birth = normalizeBirth(body);
        const question = clampStr(body?.question, 300);
        const lastTopic = clampStr(body?.lastTopic, 40);
        const out = await answerQuestion(env, birth, question, lastTopic, "deep", clampStr(body?.persona, 20), okLang(body?.lang), clampStr(body?.need, 20));
        return json(env, origin, out);
      }

      // ── /api/engine — generic allow-listed engine RPC {fn, args} ──
      // Lets the thin client run any on-demand calculation without the
      // engine ever being in the browser bundle.
      if (url.pathname === "/api/engine") {
        const fn = clampStr(body?.fn, 60);
        const args = Array.isArray(body?.args) ? body.args : [];
        if (!ENGINE_FNS.has(fn)) return json(env, origin, { error: "unknown fn" }, 400);
        if (args.length > 12) return json(env, origin, { error: "too many args" }, 400);
        await ephGridYears(env, yearsAround(null, -2, 2)).catch(() => {}); // பிரச்னம் (இப்போதைய கட்டம்) Swiss grid-இல்
        engine.setEngineTimezone(5.5); // பொது engine அழைப்புகள் (பிரச்னம் முதலியன) எப்போதும் IST
        const result = await engine[fn](...args);
        return json(env, origin, { result });
      }

      return json(env, origin, { error: "not found" }, 404);
    } catch (e) {
      return json(env, origin, { error: "bad request" }, 400);
    }
  },

  // ── Keep-warm (cron, see wrangler.toml [triggers]) ──
  // The Swiss-Ephemeris backend runs on a free host that spins down after
  // ~15 min idle; a cold start (~50s) would make fetchSwiss time out and
  // silently fall back to the in-Worker engine. Pinging its unauthenticated
  // "/" health route every 10 min keeps it warm. No-op unless Swiss mode is on.
  async scheduled(event, env, ctx) {
    // அறிவிப்பு cron-கள் (wrangler.toml): "30 0 * * *" = 06:00 IST காலைப் பஞ்சாங்கம்; "30 12 * * *" = 18:00 IST நாளைய விரதம்/பண்டிகை
    // + WhatsApp தினசரிப் பஞ்சாங்கம் (06:00) · சந்தா முடிவு நினைவூட்டல் (18:00) — worker/src/wa-daily.js
    // அறிவிப்பு/WhatsApp பஞ்சாங்கமும் Swiss grid-இல் (இன்று ±2 நாள்; worker/src/ephgrid.js) — கிடைக்காவிட்டால் engine அப்படியே
    const grid = ephGridYears(env, yearsAround(null, -2, 2)).catch(() => {});
    if (event.cron === "30 0 * * *") { ctx.waitUntil(grid.then(() => sendScheduled(env, "morning", ctx)).catch(() => {})); ctx.waitUntil(grid.then(() => sendWaDaily(env)).catch(() => {})); return; }
    if (event.cron === "30 12 * * *") { ctx.waitUntil(grid.then(() => sendScheduled(env, "evening", ctx)).catch(() => {})); ctx.waitUntil(grid.then(() => sendWaReminders(env)).catch(() => {})); return; }
    if (env.EPHEMERIS_MODE !== "swiss" || !env.SWISS_BACKEND_URL) return;
    const url = env.SWISS_BACKEND_URL.replace(/\/$/, "") + "/";
    ctx.waitUntil(fetch(url, { method: "GET" }).catch(() => {}));
  },
};
