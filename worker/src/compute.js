// ═══════════════════════════════════════════════════════════════════
// FULL-REPORT ORCHESTRATOR (server-side)
// ═══════════════════════════════════════════════════════════════════
// Mirrors the client's old runAllEngines() pipeline exactly, but returns
// one plain JSON object instead of calling React setState. This is the
// heart of "logic runs only on the server": the browser sends birth
// details, this runs every engine, and only the assembled result is
// returned. The engine module is imported from the extracted src/engine.js.
// ═══════════════════════════════════════════════════════════════════
import {
  generateHoroscope, parseBackendResponse,
  calculateNavamsa, calcGrahaDrishti,
  calcD10Dasamsa, calcD2Hora, calcD3Drekkana, calcD12Dwadasamsa, calcD60Shashtiamsa,
  calcD4Chaturthamsa, calcD7Saptamsa, calcD16Shodasamsa, calcD20Vimsamsa, calcD24Siddhamsa,
  calcD27Bhamsa, calcD40Khavedamsa, calcD45Akshavedamsa,
  calcJaiminiAnalysis, calcAllArudhaPadas, calcCharaDasha, calcVarshaphala, calcBhavaChart,
  calcGrahaBala, calcShadbala, calcVimshopakaBala, calcNavamsaStrength, calcAvasthas,
  calcFunctionalNature, calcMarakaBadhaka, calcAshtakavarga, calcBhavaBala, buildUnifiedStrength,
  detectMahapurushaYogas, detectClassicalYogas, detectKalaSarpa, detectChevvaiDosham,
  calculateDasha, calcTransitOverlay, calcPlanetTransitAnalysis, calcInauspiciousTimes,
  calcMuhurtha, calcBhavaPhalam, analyzeKeyLifeAreas, analyzeFamilyHealthIndications,
  calcPlanetContext, calcSequenceLinkages, getRemedies, calcGulikaPosition,
  calcBirthTimeSensitivity, calcTamilDate, CLASSICAL_7,
  getTodayTranist, calculateGochara, getPersonalizedRemedy, calcMuhurtham,
  calcSadeSati, calcGuruPeyarchi, calcTaraBala, RASHIS, NAKSHATRAS,
  calcDashaSandhi, calcNakshatraBhavaLinks, calcBacktest, calcEventTiming,
  calculate10Porutham, calculateAshtakoota, calcDailyLuckyNumbers, GRAHA_FRIENDSHIP,
  calculateYoginiDasha, calculateAshtottariDasha, calculateKalachakraDasha, checkPanchaka, SANI_TRANSIT_EFFECTS,
  calculateNarayanaDasha,
  getNakshatraLord,
  GURU_TRANSIT_EFFECTS, HOUSE_THEMES, PLANET_REMEDIES, DAY_REMEDIES,
  setEngineTimezone, civilNow,
} from "../../src/engine.js";
import { tamilDatesForMonth } from "./festivals.js";
import { computeRemedyPlan } from "./remedy.js";
import { poruthamProfile, calcSunriseSunset, RASHI_LORD_NAME } from "../../src/engine.js";

// Every entry point sets the engine's civil zone first: the birth place's zone for
// birth-based work (birth.tzOffset — IST unless the person was born abroad or in the
// 1942–45 war-time period), IST for everything else. The engine keeps it in module
// state, so it must be set inside each synchronous computation, never across an await.
export const useZone = (birth) => setEngineTimezone(birth && Number.isFinite(birth.tzOffset) ? birth.tzOffset : 5.5);

// Vimshottari dasha for this birth (needed by the daily bundle + prompts).
// ── தமிழ் ஆறாம் வேற்றுமை (உடைமை) புணர்ச்சி — "கமலா-இன்" போன்ற ஒட்டு இல்லாமல் "கமலாவின்" (ஆடிட் 2026-12-04; உரை மட்டும்) ──
//   ி/ீ/ை/ே → யின் (ரவி → ரவியின்) · மெய் (்) → ின் (முருகன் → முருகனின், குமார் → குமாரின்) · மற்ற உயிர் முடிவு → வின் (கமலா → கமலாவின்)
//   ம்-இல் முடியும் பொதுப்பெயர் (ராசி: மேஷம் → மேஷத்தின்) `noun:true` எனில் மட்டும்; தமிழ் அல்லாத பெயர் → "{பெயர்} அவர்களின்"
const GEN_SPECIAL = { "பெண்": "பெண்ணின்", "ஆண்": "ஆணின்", "மணமகள்": "மணமகளின்", "மணமகன்": "மணமகனின்" };
export function taGenitive(name, opts = {}) {
  const n = String(name || "").trim();
  if (!n) return "";
  if (GEN_SPECIAL[n]) return GEN_SPECIAL[n];
  const last = n[n.length - 1];
  if (!/[\u0B80-\u0BFF]/.test(last)) return `${n} அவர்களின்`;
  if (opts.noun && n.endsWith("ம்")) return `${n.slice(0, -2)}த்தின்`;
  if (last === "்") return `${n.slice(0, -1)}ின்`;
  if ("ிீைே".includes(last) || "இஈஐஏ".includes(last)) return `${n}யின்`;
  return `${n}வின்`;
}

export function computeDasha(h, birth) {
  useZone(birth);
  const [dY, dM, dD] = birth.dobISO.split("-").map(Number);
  const [dH, dMin, dSec] = (birth.time24 || "06:00").split(":").map(Number);
  const moonP = h.placements.find((p) => p.ta === "சந்திரன்");
  const moonLong = moonP ? (typeof moonP.fullLongExact === "number" ? moonP.fullLongExact : moonP.fullLong != null ? moonP.fullLong : moonP.rashiIdx * 30 + (moonP.degExact || 0)) : 0;
  return calculateDasha(moonLong, new Date(dY, dM - 1, dD, Number.isFinite(dH) ? dH : 6, Number.isFinite(dMin) ? dMin : 0, Number.isFinite(dSec) ? dSec : 0));
}

// /api/daily body.now → { lat, lon, tzOffset } or null. The place the user is at today (src/now-place.js todayGeo):
// its sunrise and clock drive the day's panchangam, good/avoid times, horai and "right now" transit; the birth
// place stays for the chart. Rule (இணைப்பு ஆடிட் ஔ): place and clock must be one zone — |lon/15 − offset| ≤ 3 h,
// |lat| ≤ 66 — otherwise ignored (birth place as before). zoneOff(tz, y, m, d) = the Worker's IANA → hours helper.
export function normalizeNowPlace(raw, dateISO, zoneOff) {
  if (!raw || typeof raw !== "object") return null;
  const lat = Number(raw.lat), lon = Number(raw.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 66 || Math.abs(lon) > 180) return null;
  const tz = typeof raw.tz === "string" && /^[A-Za-z_]{2,20}\/[A-Za-z_\/+-]{2,30}$/.test(raw.tz) ? raw.tz : "Asia/Kolkata";
  const [y, m, d] = String(dateISO || "").split("-").map(Number);
  let off = 5.5;
  try { off = zoneOff(tz, y, m, d); } catch (_) { off = 5.5; }
  if (!Number.isFinite(off) || off < -12 || off > 14) off = 5.5;
  if (Math.abs(lon / 15 - off) > 3) return null;
  return { lat: Math.round(lat * 1e4) / 1e4, lon: Math.round(lon * 1e4) / 1e4, tzOffset: off, tz };
}

// Daily / specific-date bundle — mirrors the client's openDailyScreen assembly.
// now = normalizeNowPlace(...) — today's place/clock (2026-12-05); null → birth place + birth zone (as before).
export function computeDailyBundle(h, dashaData, birth, targetDateISO, now = null) {
  const place = now && Number.isFinite(now.lat) ? { lat: now.lat, lon: now.lon, tzOffset: Number.isFinite(now.tzOffset) ? now.tzOffset : 5.5 }
    : { lat: birth.lat, lon: birth.lon, tzOffset: Number.isFinite(birth.tzOffset) ? birth.tzOffset : 5.5 };
  setEngineTimezone(place.tzOffset); // "இப்போது" = இந்த இடத்தின் கடிகாரம்
  const { lat, lon } = place;
  const { ayanamsaKey } = birth;
  const targetDate = targetDateISO ? new Date(targetDateISO + "T06:00:00") : null;
  const refDate = targetDate || civilNow();
  const today = getTodayTranist(lat, lon, targetDate, ayanamsaKey);

  const bmRaw = RASHIS.indexOf(h.moonRashi);
  const birthMoonRashi = bmRaw >= 0 ? bmRaw : 0;
  const gochara = calculateGochara(birthMoonRashi, today.placements);
  const muhurtham = calcMuhurtham(today.dateObj, lat, lon);
  // 2026-12-01 audit: நாளின் திதி/நட்சத்திரம்/யோகம்/கரணம் = உதய காலத்தில் (பஞ்சாங்க மரபு; முகப்பு/நாட்காட்டி `dayPanchang`-உடன் ஒத்திசைவு).
  // கோசாரம் (today.placements) மட்டும் இப்போதைய நேரத்தில்.
  const sunriseP = (() => { try {
    const sr = calcSunriseSunset(today.dateObj, lat, lon, place.tzOffset).sunrise;
    const d = today.dateObj; const iso = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    const hs = generateHoroscope(iso, `${String(sr.h).padStart(2,"0")}:${String(sr.m).padStart(2,"0")}`, lat, lon, true, ayanamsaKey);
    return { tithi: hs.tithi, paksham: hs.paksham, nakshatra: hs.nakshatra, yogam: hs.yogam, karanam: hs.karanam };
  } catch (_) { return null; } })();
  if (sunriseP) { today.tithi = sunriseP.tithi; today.paksham = sunriseP.paksham; today.nakshatra = sunriseP.nakshatra; today.yogam = sunriseP.yogam; today.karanam = sunriseP.karanam; }
  // 2026-12-04 (இணைப்பு ஆடிட்): திதிக் குறிப்பு உதய காலத் திதிக்கே — முன்பு "இப்போதைய" திதியில் கணக்கிட்டதால் திரையின் திதிப் பெயரும் குறிப்பும் வேறுபட்டன.
  const remedy = getPersonalizedRemedy(birthMoonRashi, today.dateObj.getDay(), gochara.isChandrashtama, today.tithi);

  const saturnToday = today.placements.find((p) => p.ta === "சனி");
  const jupiterToday = today.placements.find((p) => p.ta === "குரு");
  const sadeSati = saturnToday ? calcSadeSati(birthMoonRashi, RASHIS.indexOf(saturnToday.rashi)) : null;
  const guruPeyarchi = jupiterToday ? calcGuruPeyarchi(birthMoonRashi, RASHIS.indexOf(jupiterToday.rashi)) : null;

  const birthNakIdx = NAKSHATRAS.indexOf(h.nakshatra);
  const todayNakIdx = NAKSHATRAS.indexOf(today.nakshatra);
  const taraBala = birthNakIdx >= 0 && todayNakIdx >= 0 ? calcTaraBala(birthNakIdx, todayNakIdx) : null;

  let currentDasha = null;
  if (dashaData) {
    const mahadasha = dashaData.dashas.find((d) => refDate >= d.startDate && refDate < d.endDate);
    if (mahadasha) {
      const bhukti = mahadasha.antardashas.find((ad) => refDate >= ad.startDate && refDate < ad.endDate) || mahadasha.antardashas[0];
      const pratyantar = bhukti?.pratyantardashas?.find((p) => refDate >= p.startDate && refDate < p.endDate);
      const sookshma = pratyantar?.sookshmaDashas?.find((s) => refDate >= s.startDate && refDate < s.endDate);
      const daysLeftInBhukti = bhukti ? Math.max(0, Math.round((bhukti.endDate.getTime() - refDate.getTime()) / 86400000)) : 0;
      const daysLeftInSookshma = sookshma ? Math.max(0, Math.round((sookshma.endDate.getTime() - refDate.getTime()) / 86400000)) : 0;
      currentDasha = { mahadasha, bhukti, pratyantar, sookshma, daysLeftInBhukti, daysLeftInSookshma };
    }
  }
  const luckyNums = calcDailyLuckyNumbers(birthMoonRashi, today.tithi, todayNakIdx >= 0 ? todayNakIdx : 0, today.dateObj.getDay());

  // ── 2026-12-02 ஆடிட்: இருந்த engine-கள், இப்போது இணைக்கப்பட்டவை ──
  // குரு + சனி இரட்டைக் கோசாரம் — இருவரும் ஒரே சமயம் (இருப்பு + பார்வை) தூண்டும் வீடுகள் (லக்னம்/சந்திரனிலிருந்து)
  let doubleTransit = [];
  try {
    if (jupiterToday && saturnToday && h.lagna != null) doubleTransit = calcDoubleTransit(birthMoonRashi, h.lagna, RASHIS.indexOf(jupiterToday.rashi), RASHIS.indexOf(saturnToday.rashi)) || [];
  } catch (_) { doubleTransit = []; }
  // ஒவ்வொரு கோசாரக் கிரகத்துக்கும் பிறப்பு அஷ்டகவர்க்கப் பிந்து (BAV/SAV) — கோசார ராசியில்
  try {
    const av = calcAshtakavarga(h.placements, h.lagna);
    for (const g of gochara.results) {
      const ri = RASHIS.indexOf(g.rashi);
      g.av = ri >= 0 ? getAshtakavargaTransitScore(av.bav, av.sav, g.ta, ri) : null;
    }
  } catch (_) { /* optional */ }
  // தியாஜ்ய காலம் — இன்றைய நட்சத்திரத்தின் (உதயத்திலிருந்து) + இன்று தொடங்கும் அடுத்த நட்சத்திரத்தின் தவிர்க்கும் காலம், இன்றைய நாளுக்குள் வருபவை மட்டும்
  try { muhurtham.tyajya = tyajyaWindowsForDay(today.dateObj, lat, lon, ayanamsaKey, place.tzOffset); } catch (_) { muhurtham.tyajya = []; }
  // பிரம்ம முகூர்த்தம் + சந்திரோதயம்/அஸ்தமனம் (2026-12-02; போட்டி ஒப்பீட்டு இடைவெளி 5)
  try {
    const tzD = place.tzOffset;
    muhurtham.brahma = brahmaMuhurtham(calcSunriseSunset(today.dateObj, lat, lon, tzD).sunrise);
    Object.assign(muhurtham, moonRiseSet(today.dateObj, lat, lon, ayanamsaKey, tzD));
  } catch (_) { /* optional */ }

  return { today, gochara, remedy, muhurtham, sadeSati, guruPeyarchi, taraBala, currentDasha, luckyNums, doubleTransit };
}

// ── பிரம்ம முகூர்த்தம் (2026-12-02): உதயத்துக்கு 2 முகூர்த்தம் (96 நிமி) முன் தொடங்கி 1 முகூர்த்தம் (48 நிமி) — பொது மரபு (முகூர்த்தம் = 48 நிமி) ──
function brahmaMuhurtham(sunrise /* {h,m} */) {
  const pad = (n) => String(n).padStart(2, "0");
  const srMin = sunrise.h * 60 + sunrise.m;
  const f = (m) => { const x = ((m % 1440) + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(Math.round(x % 60))}`; };
  return `${f(srMin - 96)} – ${f(srMin - 48)}`;
}

// ── சந்திரோதயம் / சந்திராஸ்தமனம் (2026-12-02): engine-இன் சந்திர நிலை (தீர்க்காம்சம் + அட்சம்) → அடிவானக் கோணம்; vratham.js-இன் அதே 0.95° விதி
//    (Drik-இன் 124 சந்திரோதய நேரங்களுடன் ≤1 நிமி — test-vratham). 15 நிமி scan + 1 நிமி bisect; நாள் = உள்ளூர் நள்ளிரவு முதல் 24 மணி ──
function moonRiseSet(dateObj, lat, lon, ayanamsaKey, tz) {
  const RAD = Math.PI / 180, pad = (n) => String(n).padStart(2, "0");
  const midnight = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()).getTime();
  const alt = (ms) => {
    const d = new Date(ms);
    const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const hs = generateHoroscope(iso, hm, lat, lon, true, ayanamsaKey, tz);
    const m = hs.placements.find((p) => p.ta === "சந்திரன்"); if (!m) return null;
    const jd = jdUtOf(iso, hm, tz), T = (jd - 2451545) / 36525;
    const lam = ((m.fullLongExact ?? m.fullLong) + ayanamsaAt(ayanamsaKey || "lahiri", jd)) * RAD;
    const beta = (typeof m.lat === "number" ? m.lat : 0) * RAD;
    const eps = (typeof hs.obliquity === "number" ? hs.obliquity : 23.4393 - 0.013 * T) * RAD;
    const dec = Math.asin(Math.sin(beta) * Math.cos(eps) + Math.cos(beta) * Math.sin(eps) * Math.sin(lam));
    const ra = Math.atan2(Math.sin(lam) * Math.cos(eps) - Math.tan(beta) * Math.sin(eps), Math.cos(lam));
    const lst = (280.46061837 + 360.98564736629 * (jd - 2451545) + lon) * RAD;
    return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(lst - ra)) / RAD;
  };
  const H = 0.95, STEP = 15 * 60000, MIN = 60000;
  const f = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  let rise = null, set = null, prev = alt(midnight);
  for (let t = midnight + STEP; t <= midnight + 24 * 3600000 && prev != null; t += STEP) {
    const cur = alt(t); if (cur == null) break;
    if ((prev < H) !== (cur < H)) {
      let a = t - STEP, b = t;
      while (b - a > MIN) { const mid = (a + b) / 2; if ((alt(mid) < H) === (prev < H)) a = mid; else b = mid; }
      if (prev < H) { if (rise == null) rise = f(b); } else { if (set == null) set = f(b); }
    }
    prev = cur;
  }
  return { moonrise: rise, moonset: set };
}

// நாளின் தியாஜ்ய காலங்கள் — சந்திரனின் நட்சத்திர எல்லைகளை நிமிடத்துக்கு bisect செய்து (lightweight generateHoroscope),
// engine-இன் calcTyajyaKalam அட்டவணை (கடி) கொண்டு உண்மை நேரம். வெளியீடு: [{nakshatra, start, end}] (HH:MM, நாளுக்குள் வருபவை)
function tyajyaWindowsForDay(dateObj, lat, lon, ayanamsaKey, tz) {
  const pad = (n) => String(n).padStart(2, "0");
  const moonLongAt = (ms) => {
    const d = new Date(ms);
    const hs = generateHoroscope(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, `${pad(d.getHours())}:${pad(d.getMinutes())}`, lat, lon, true, ayanamsaKey, tz);
    const m = hs.placements.find((p) => p.ta === "சந்திரன்");
    return m ? (m.fullLongExact ?? m.fullLong ?? (m.rashiIdx * 30 + (m.degExact || 0))) : null;
  };
  const nakOf = (L) => Math.floor((((L % 360) + 360) % 360) / (360 / 27));
  const MIN = 60000, HR = 3600000;
  // nak boundary search: from `from` stepping `step` until nakshatra differs, then bisect to the minute
  const boundary = (from, step, nak) => {
    let t = from, last = from;
    for (let i = 0; i < 40; i++) { t += step; const L = moonLongAt(t); if (L == null) return null; if (nakOf(L) !== nak) break; last = t; if (i === 39) return null; }
    let lo = Math.min(last, t), hi = Math.max(last, t);
    while (hi - lo > MIN) { const mid = (lo + hi) / 2; const inNak = nakOf(moonLongAt(mid)) === nak; if (step > 0 ? inNak : !inNak) lo = mid; else hi = mid; }
    return step > 0 ? hi : lo;
  };
  const midnight = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()).getTime();
  const sr = calcSunriseSunset(dateObj, lat, lon, tz).sunrise;
  const t0 = midnight + (sr.h * 60 + sr.m) * MIN;
  const out = [];
  const seen = new Set();
  const addFor = (nak, startMs, endMs) => {
    if (nak == null || startMs == null || endMs == null || seen.has(nak)) return;
    seen.add(nak);
    const g = calcTyajyaKalam(nak, 0, 60); if (!g) return; // 1 கடி = 1 நிமிடம் என்று அழைத்து அட்டவணைக் கடிகளைப் பெறு
    const toMin = (hm) => { const [hh, mm] = hm.split(":").map(Number); return hh * 60 + mm; };
    const startG = toMin(g.start), endG = toMin(g.end);
    const dur = endMs - startMs;
    const a = startMs + (startG / 60) * dur, b = startMs + (endG / 60) * dur;
    if (b <= midnight || a >= midnight + 24 * HR) return; // இன்றைக்குள் இல்லை
    const f = (ms) => { const d = new Date(Math.max(midnight, Math.min(ms, midnight + 24 * HR - MIN))); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
    out.push({ nakshatra: NAKSHATRAS[nak], start: f(a), end: f(b) });
  };
  const L0 = moonLongAt(t0); if (L0 == null) return out;
  const nak0 = nakOf(L0);
  const s0 = boundary(t0, -HR, nak0), e0 = boundary(t0, HR, nak0);
  addFor(nak0, s0, e0);
  if (e0 != null && e0 < midnight + 24 * HR) { // அடுத்த நட்சத்திரம் இன்று தொடங்குகிறது
    const nak1 = (nak0 + 1) % 27;
    const e1 = boundary(e0 + 2 * MIN, HR, nak1);
    addFor(nak1, e0, e1);
  }
  return out;
}

// Build the base horoscope `h`. If `swissJson` (Python Swiss-Ephemeris
// response) is supplied, parse it into engine shape; otherwise compute
// locally with the chosen ayanamsa.
import { calcPapaSamyam, checkPushkaraMrityu, calcDoubleTransit, getAshtakavargaTransitScore, calcTyajyaKalam, calcPastActivation } from "../../src/engine.js";
import { jdUtOf, ayanamsaAt, NODE_TYPE, AYANAMSA_SYSTEMS, calcPeriodForecast, rashiIngressAt, calcTimeSensitivityScan, calcBirthTimeRectification, calcHouseCusps, calcBhavaHouses, calcUpagrahas, calcSudarshanaChakra, calcParasaraCharaDasha, calcTransitTable } from "../../src/engine.js";
import { subLordOf } from "../../src/precision.js";
import { buildIntegratedReport } from "./integrate.js";
import { deepSoften, kindText } from "../../src/kind-tone.js";
import { buildRelationshipGraph } from "./relgraph.js";
import { categoryForAskTopic } from "./topics18.js";
import { activityFit } from "./muhurta-activities.js";
import { computeKp } from "./kp.js";
import { computeJamakkol as jkCompute } from "../../src/jamakkol.js";
import { computePersonality as calcPersonality, personalityForNeed, pairPersonality } from "../../src/psychology.js";
import { computeSubtopic, computeNowHard } from "./subtopics.js";

// ஆளுமை & உள்ளம் — உளவியல்/ஆளுமை profile (2026-12-04). engine மதிப்புகளின் map; புதிய ஜோதிட விதி இல்லை.
// unifiedStrength + jaiminiData தேவை → computeFullReport மறுபயன்பாடு; வெளியீடு deepSoften (கனிவான தொனி).
export function computePersonalityReport(h, birth) {
  const report = computeFullReport(h, birth);
  const p = calcPersonality(h, report);
  return p ? deepSoften(p) : null;
}

export function buildHoroscope(birth, swissJson) {
  useZone(birth);
  if (swissJson) {
    const h = parseBackendResponse(swissJson);
    if (h && h.placements) return h;
  }
  return generateHoroscope(birth.dobISO, birth.time24, birth.lat, birth.lon, false, birth.ayanamsaKey);
}

// Calculation-audit record returned next to the report by /api/compute. DEVELOPER-FACING:
// it is never rendered as prose in the app (CLAUDE.md: no method explanations on screen);
// it exists so support/debugging and the cross-check harness can see exactly which engine,
// settings and time scale produced a chart. Additive — clients ignore unknown fields.
export function buildCalcRecord(birth, swissJson, h, eph = null) {
  const tzOffset = Number.isFinite(birth.tzOffset) ? birth.tzOffset : 5.5;
  const jdUt = jdUtOf(birth.dobISO, birth.time24, tzOffset);
  const key = birth.ayanamsaKey || "lahiri";
  const sys = AYANAMSA_SYSTEMS[key] || AYANAMSA_SYSTEMS.lahiri;
  const swiss = !!(swissJson && swissJson.planets);
  const r6 = (x) => Math.round(x * 1e6) / 1e6;
  return deepSoften({
    schema: 1,
    source: swiss ? "swiss" : "local",
    positions: swiss
      ? { engine: "swiss-ephemeris", version: swissJson.swiss_version || null, ephemeris: swissJson.ephemeris_files || null }
      : { engine: "in-worker", version: null, ephemeris: "meeus+jpl-kepler" },
    ayanamsa: {
      key, name: sys.name, degAtBirth: r6(ayanamsaAt(key, jdUt)),
      ...(swiss && typeof swissJson.ayanamsa === "number" ? { swissDeg: swissJson.ayanamsa } : {}),
    },
    node: swiss ? (swissJson.node_type || "mean") : NODE_TYPE,
    // 2026-12-05: transit/panchang instants (gochara, muhurta, tithi end times…) = Meeus corrected onto the Swiss
    // 6-hour grid of these calendar years (worker/src/ephgrid.js; residual ≈2e-5°); "local" = plain Meeus.
    transits: { source: eph && eph.on ? "swiss-grid" : "local", years: eph && Array.isArray(eph.years) ? eph.years : [] },
    houseSystem: "whole-sign",
    ascendant: "placidus-asc-point",
    time: { dobISO: birth.dobISO, time24: birth.time24, zone: birth.tz || "Asia/Kolkata", utcOffsetHours: tzOffset, jdUt: r6(jdUt) },
    place: { lat: birth.lat, lon: birth.lon },
    lagnaDeg: h && typeof h.lagnaFullLong === "number" ? h.lagnaFullLong : null,
    verification: ["scripts/test-swiss-cross.mjs", "scripts/test-ephemeris.mjs", "scripts/test-eph-grid.mjs"],
  });
}

export function computeFullReport(h, birth) {
  useZone(birth);
  const placements = h.placements;
  const lagnaIdx = h.lagna;
  const { dobISO, time24: finalTime, lat, lon, ayanamsaKey, gender, name, dob } = birth;
  const geo = { lat, lon };

  // transit chart for "now"
  const now = civilNow();
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const transitH = generateHoroscope(todayISO, `${now.getHours()}:${now.getMinutes()}`, lat, lon, false, ayanamsaKey);

  const moonP = placements.find((p) => p.ta === "சந்திரன்");
  const moonLong = moonP ? (typeof moonP.fullLongExact === "number" ? moonP.fullLongExact : moonP.fullLong != null ? moonP.fullLong : moonP.rashiIdx * 30 + (moonP.degExact || 0)) : 0;

  // 2026-12-04 (validation-log ஜாதகம் B-1): நவாம்ச லக்னம் — எழுதிய ஜாதகக் குறிப்பில் உள்ளது, திரை/அரட்டை/அறிக்கையில் இல்லை → chartMeta-இல்
  const navamsaLagna = typeof h.lagnaFullLong === "number" ? RASHIS[(Math.floor(h.lagnaFullLong / 30) * 9 + Math.floor((h.lagnaFullLong % 30) / (10 / 3))) % 12] : null;
  const R = { chartMeta: { dobISO, finalTime, geo, ayanamsaKey, name, dob, navamsaLagna }, horoscope: h };

  // ── 1. varga charts ──
  R.navamsaData = calculateNavamsa(placements);
  R.drishtiData = calcGrahaDrishti(placements);
  R.d10Data = calcD10Dasamsa(placements);
  R.d2Data = calcD2Hora(placements);
  R.d3Data = calcD3Drekkana(placements);
  R.d12Data = calcD12Dwadasamsa(placements);
  R.d60Data = calcD60Shashtiamsa(placements);
  R.d4Data = calcD4Chaturthamsa(placements);
  R.d7Data = calcD7Saptamsa(placements);
  R.d16Data = calcD16Shodasamsa(placements);
  R.d20Data = calcD20Vimsamsa(placements);
  R.d24Data = calcD24Siddhamsa(placements);
  R.d27Data = calcD27Bhamsa(placements);
  R.d40Data = calcD40Khavedamsa(placements);
  R.d45Data = calcD45Akshavedamsa(placements);
  R.jaiminiData = calcJaiminiAnalysis(h);
  R.arudhaPadasData = calcAllArudhaPadas(lagnaIdx, placements);
  {
    const [cY, cM, cD] = dobISO.split("-").map(Number);
    R.charaDashaData = calcCharaDasha(lagnaIdx, placements, new Date(cY, cM - 1, cD));
  }
  {
    const nowY = civilNow().getFullYear();
    let vp = calcVarshaphala(h, dobISO, lat, lon, nowY, ayanamsaKey);
    if (vp && vp.praveshDate > civilNow()) vp = calcVarshaphala(h, dobISO, lat, lon, nowY - 1, ayanamsaKey);
    R.varshaphalaData = vp;
  }
  const lagnaFullDeg = h.lagnaFullLong != null ? h.lagnaFullLong : lagnaIdx * 30;
  R.bhavaChart = calcBhavaChart(placements, lagnaFullDeg);
  // ── வீட்டு முறைகள் (ஸ்ரீபதி / பிளாசிடஸ்-KP / சமபாவம்) — Swiss தராத பழைய backend-க்கு engine-இன் MC/RAMC/obliquity ──
  try {
    let mc = h.mcFullLong, armc = h.armc, eps = h.obliquity;
    if (!(typeof mc === "number" && typeof armc === "number" && typeof eps === "number")) {
      const e = generateHoroscope(dobISO, finalTime, lat, lon, true, ayanamsaKey);
      mc = e.mcFullLong; armc = e.armc; eps = e.obliquity;
    }
    const sys = (name, mode) => {
      const c = calcHouseCusps(name, lagnaFullDeg, mc, armc, eps, lat);
      const b = calcBhavaHouses(placements, c, mode);
      if (name === "placidus") b.cusps.forEach((cu) => { cu.subLord = subLordOf(cu.deg); cu.nakLord = getNakshatraLord(Math.floor(cu.deg / (360 / 27)) % 27).name; });
      return b;
    };
    R.houseSystems = { mc: Math.round(mc * 100) / 100, sripati: sys("sripati", "madhya"), placidus: sys("placidus", "cusp"), equal: sys("equal", "cusp") };
  } catch (_) { R.houseSystems = null; }
  // ── கிருஷ்ணமூர்த்தி முறை (2026-12-02): கிரக/பாவ அதிபதிகள், பாவக் காரகர்கள், இப்போதைய ஆளும் கிரகங்கள் — worker/src/kp.js ──
  try { R.kp = computeKp(h, R, { lat, lon, ayanamsaKey, tzOffset: typeof birth.tzOffset === "number" ? birth.tzOffset : 5.5 }); } catch (_) { R.kp = null; }
  // ── உபக்கிரகங்கள் (BPHS அத். 3) + சுதர்சன சக்கரம் (அத். 74) ──
  try { R.upagrahas = calcUpagrahas(dobISO, finalTime, lat, lon, ayanamsaKey, birth.tzOffset, placements); } catch (_) { R.upagrahas = null; }
  try {
    const [sy, sm, sd] = dobISO.split("-").map(Number); const [sh, smin, ssec] = (finalTime || "06:00").split(":").map(Number);
    R.sudarshana = calcSudarshanaChakra(placements, lagnaIdx, new Date(sy, sm - 1, sd, Number.isFinite(sh) ? sh : 6, Number.isFinite(smin) ? smin : 0, Number.isFinite(ssec) ? ssec : 0));
  } catch (_) { R.sudarshana = null; }

  // ── 2. multi-metric strength engines ──
  const grahaBalaR = calcGrahaBala(placements);
  R.grahaBala = grahaBalaR;
  // திக் பலம் பாகைத் துல்லியத்தில்: லக்னம் + MC (Swiss தராவிட்டால் engine-இன் MC)
  let mcSB = h.mcFullLong;
  if (typeof mcSB !== "number") { try { mcSB = generateHoroscope(dobISO, finalTime, lat, lon, true, ayanamsaKey).mcFullLong; } catch (_) { mcSB = null; } }
  const shadBalaR = calcShadbala(placements, lagnaIdx, dobISO, finalTime, lat, lon, ayanamsaKey, { ascLong: h.lagnaFullLong, mcLong: mcSB });
  R.shadBala = shadBalaR;
  const vimshopakaR = placements.filter((p) => CLASSICAL_7.includes(p.ta)).map((p) => ({ ta: p.ta, symbol: p.symbol, ...calcVimshopakaBala(p, lagnaIdx, placements) }));
  R.vimshopakaData = vimshopakaR;
  const navStrengthR = calcNavamsaStrength(placements);
  R.navamsaStrength = navStrengthR;
  const avasthasR = calcAvasthas(placements);
  R.avasthasData = avasthasR;
  const functionalNatR = calcFunctionalNature(lagnaIdx);
  R.functionalNature = functionalNatR;
  const marakaBadhakaR = calcMarakaBadhaka(lagnaIdx, placements);
  R.marakaBadhaka = marakaBadhakaR;
  const ashtakavargaR = calcAshtakavarga(placements, lagnaIdx);
  R.ashtakavargaData = ashtakavargaR;
  // புஷ்கர / மிருத்யு பாகை (2026-12-02 ஆடிட்: engine இருந்தது, இணைக்கப்படவில்லை) — கட்டம் tab-இல் "சிறப்பு பாகை"
  try { R.pushkaraMrityu = checkPushkaraMrityu(placements); } catch (_) { R.pushkaraMrityu = []; }
  const bhavaBalaR = calcBhavaBala(placements, lagnaIdx, shadBalaR);
  R.bhavaBalaData = bhavaBalaR;

  // ── 3. unified strength ──
  const unifiedR = buildUnifiedStrength({
    placements, lagnaIdx, grahaBala: grahaBalaR, shadBala: shadBalaR,
    vimshopaka: vimshopakaR, navamsaStrength: navStrengthR, avasthas: avasthasR,
    functionalNat: functionalNatR, marakaBadhaka: marakaBadhakaR,
  });
  R.unifiedStrength = unifiedR;

  // ── 4. yogas / doshas ──
  R.mahapurushaYogas = detectMahapurushaYogas(placements, lagnaIdx);
  const classicalYogasR = detectClassicalYogas(placements, lagnaIdx);
  R.classicalYogas = classicalYogasR;
  R.kalaSarpa = detectKalaSarpa(placements, lagnaIdx);
  const chevvaiR = detectChevvaiDosham(placements, lagnaIdx);
  R.chevvaiDosham = chevvaiR;

  // ── 5. dasha (anchored at birth time) ──
  const [dY, dM, dD] = dobISO.split("-").map(Number);
  const [dH, dMin, dSec] = (finalTime || "06:00").split(":").map(Number);
  const dashaR = calculateDasha(moonLong, new Date(dY, dM - 1, dD, Number.isFinite(dH) ? dH : 6, Number.isFinite(dMin) ? dMin : 0, Number.isFinite(dSec) ? dSec : 0));
  R.dashaData = dashaR;

  // ── 6. transit / times ──
  const birthMoon = placements.find((p) => p.ta === "சந்திரன்");
  if (transitH) {
    R.transitOverlay = calcTransitOverlay(placements, transitH.placements, birthMoon?.rashiIdx || 0);
    R.planetTransitAnalysis = calcPlanetTransitAnalysis(birthMoon?.rashiIdx || 0, transitH.placements, birthMoon && birthMoon.nakIdx >= 0 ? birthMoon.nakIdx : -1);
  }
  R.inauspiciousTimes = calcInauspiciousTimes(civilNow(), lat, lon);
  R.muhurthaData = calcMuhurtha(civilNow(), birthMoon && birthMoon.nakIdx >= 0 ? birthMoon.nakIdx : 0, lat, lon);

  // ── 7. verdict engines ──
  const ctx = { ashtakavarga: ashtakavargaR, bhavaBala: bhavaBalaR, unified: unifiedR, marakaBadhaka: marakaBadhakaR, functionalNat: functionalNatR };
  R.bhavaPhalam = calcBhavaPhalam(h, grahaBalaR, chevvaiR, dashaR, classicalYogasR, ctx);
  // varga positions of the lagna degree with the engine's own divisional rules (so D-chart houses are consistent)
  const lagnaPseudo = { ta: "லக்னம்", rashiIdx: lagnaIdx, degExact: lagnaFullDeg % 30, rashi: RASHIS[lagnaIdx] };
  const vargaLagna = {
    d7: calcD7Saptamsa([lagnaPseudo])[0].d7Rashi, d24: calcD24Siddhamsa([lagnaPseudo])[0].d24Rashi, d2: calcD2Hora([lagnaPseudo])[0].d2Rashi,
    d4: calcD4Chaturthamsa([lagnaPseudo])[0].d4Rashi, d20: calcD20Vimsamsa([lagnaPseudo])[0].d20Rashi, d12: calcD12Dwadasamsa([lagnaPseudo])[0].d12Rashi,
    d9: calculateNavamsa([lagnaPseudo])[0].navRashiIdx, d10: calcD10Dasamsa([lagnaPseudo])[0].d10Rashi,
  };
  R.keyAreas = analyzeKeyLifeAreas(h, grahaBalaR, chevvaiR, navStrengthR, dashaR, {
    sav: ashtakavargaR.sav, shadBala: shadBalaR, functionalNat: functionalNatR, gender: gender || null,
    vargas: { d7: R.d7Data, d24: R.d24Data, d2: R.d2Data, d4: R.d4Data, d20: R.d20Data, d12: R.d12Data, d9: R.navamsaData, d10: R.d10Data },
    vargaLagna, arudha: R.arudhaPadasData, karakas: h.charaKarakas || null, yogas: [...(classicalYogasR || []), ...(R.mahapurushaYogas || [])], now: civilNow(),
  });
  R.familyHealthData = analyzeFamilyHealthIndications(h, grahaBalaR);
  R.planetContext = calcPlanetContext(placements, lagnaIdx, functionalNatR, unifiedR);
  R.sequenceLinks = calcSequenceLinkages(placements, lagnaIdx, functionalNatR, dashaR);
  R.remediesData = getRemedies(placements, grahaBalaR, unifiedR);
  R.gulikaData = calcGulikaPosition(dobISO, finalTime, lat, lon, ayanamsaKey);
  R.btSensitivity = calcBirthTimeSensitivity(h);
  R.dashaSandhi = calcDashaSandhi(dashaR, civilNow());
  try { R.tamilDate = calcTamilDate(dobISO, finalTime, lat, lon); } catch (_) { R.tamilDate = null; }

  return deepSoften(R);
}

// Deps bundle shared by backtest + event-timing (recomputed server-side so
// Date objects are real, never client-serialized strings).
function reportDeps(r, h, birth) {
  return {
    horoscope: h, dashaData: r.dashaData, functionalNat: r.functionalNature,
    geo: { lat: birth.lat, lon: birth.lon }, ayanamsaKey: birth.ayanamsaKey,
    shadBala: r.shadBala, planetCtx: r.planetContext, navStrength: r.navamsaStrength,
    chevvai: r.chevvaiDosham, ashtakavarga: r.ashtakavargaData, avasthas: r.avasthasData,
    dobISO: birth.dobISO,
  };
}

export function computeBacktest(h, birth, topic, eventDateISO) {
  useZone(birth);
  const r = computeFullReport(h, birth);
  const [y, m, d] = eventDateISO.split("-").map(Number);
  return calcBacktest(topic, new Date(y, m - 1, d), reportDeps(r, h, birth));
}

export function computeEventTiming(h, birth, topic) {
  useZone(birth);
  const r = computeFullReport(h, birth);
  return calcEventTiming(topic, reportDeps(r, h, birth));
}

// ask-category → EVENT_TOPICS key (நிகழ்வு காலக்கணிப்பு தலைப்பு)
const CAT_TO_EVENT = {
  marriage: "marriage", career: "career", wealth: "wealth", health: "health",
  education: "education", children: "children", travel: "foreign",
  property: "property", business: "career",
};

// ஆலோசனை chat-க்கான ஆழ்பொருள் bundle — ஒரு முறை முழு report கணக்கிட்டு,
// topic-க்கான நிகழ்வு windows + தோஷம்/யோகம்/ஏழரைச் சனி சேர்த்துத் தரும்.
export function computeConsultation(h, birth, category, { full = false, subtopic = null, period = null, nowHard = false } = {}) {
  useZone(birth);
  const r = computeFullReport(h, birth);
  // 2026-12-05 (உரிமையாளர்: "பொதுவான பதிலாக இல்லாமல் தனித்துவமான பதில்"): துணைத் தலைப்பு / காலக் கேள்வி / "இப்போது ஏன் கடினம்" —
  // index.js கேள்வியிலிருந்து கண்டறிந்து (subtopics.js detectSubtopic/detectPeriod/isNowHardQuestion) இங்கே கணக்கு; ask.js வடிவம் (கிரக நிலை → இதனால்).
  let periodCtx = null;
  if (period) { try { periodCtx = computePeriodContext(h, r, birth, period); } catch (_) { periodCtx = null; } }
  // முழு வாழ்க்கைப் பலன் கேள்வி (ask.js isFullReadingQuestion) → Mode 2 overview (நிகழ்வு காலத்துடன்; ≈ 260 ms)
  let fullReading = null;
  if (full) {
    try {
      const deps = reportDeps(r, h, birth); const cache = new Map();
      const { gochara, sadeSati: ss } = todayContext(h, birth);
      const etFor = (k) => { if (!cache.has(k)) cache.set(k, calcEventTiming(k, deps)); return cache.get(k); };
      fullReading = buildIntegratedReport(h, birth, r, { category: null, gochara, sadeSati: ss, nakBhava: null, eventTimingFor: etFor }).overview || null;
    } catch (_) { fullReading = null; }
  }
  const evKey = CAT_TO_EVENT[category] || null;
  let eventTiming = null, pastActivation = null;
  if (evKey) {
    try { eventTiming = calcEventTiming(evKey, reportDeps(r, h, birth)); } catch (_) { /* skip */ }
    // "ஏன் இதுவரை இல்லை?" (ask.js cause கிளை): கடந்த 12 ஆண்டு புக்திகளில் தூண்டல் இருந்ததா — அதே எடைகள்
    try { pastActivation = calcPastActivation(evKey, reportDeps(r, h, birth), 12); } catch (_) { pastActivation = null; }
  }
  let sadeSati = null;
  try {
    const today = getTodayTranist(birth.lat, birth.lon, null, birth.ayanamsaKey);
    const bmRaw = RASHIS.indexOf(h.moonRashi);
    const birthMoonRashi = bmRaw >= 0 ? bmRaw : 0;
    const sat = today.placements.find((p) => p.ta === "சனி");
    if (sat) sadeSati = calcSadeSati(birthMoonRashi, RASHIS.indexOf(sat.rashi));
  } catch (_) { /* skip */ }
  const out = {
    dashaData: r.dashaData, eventTiming, pastActivation, sadeSati, fullReading,
    chevvai: r.chevvaiDosham, kalaSarpa: r.kalaSarpa,
    classicalYogas: r.classicalYogas, mahapurusha: r.mahapurushaYogas,
    // ஆழ் synthesizers — ground to max
    keyAreas: r.keyAreas ? { ...r.keyAreas, travel: r.keyAreas.foreign || null, general: r.keyAreas.self || null } : null, bhavaPhalam: r.bhavaPhalam,
    familyHealth: r.familyHealthData, remedies: r.remediesData,
    // Mode 1 ஒருங்கிணைந்த பலன் — கேள்வியின் பிரிவுக்கான structured block (integrate.js)
    integrated: (() => {
      try {
        const cat = categoryForAskTopic(category);
        const { gochara, sadeSati: ss } = todayContext(h, birth);
        return buildIntegratedReport(h, birth, r, { category: cat.key, gochara, sadeSati: ss, nakBhava: null, eventTimingFor: null }).block || null;
      } catch (_) { return null; }
    })(),
    // குடும்பம் / சுயம் / ஆன்மீகம் — நிகழ்வு காலக்கணிப்புத் தலைப்பு இல்லை (CAT_TO_EVENT); ask.js தசைத் தொடர்பால் மட்டும் காலம் சொல்லும்
    timingAvailable: !!evKey,
    // ஆளுமை & உள்ளம் (psychology.js — கட்டம் 2, 2026-12-04): அதே 6 காரணி → பிரிவு வாரியான "உங்கள் இயல்பு & அணுகுமுறை" 2–3 வரி (ask.js). கணக்கு மாறாது.
    psychLines: (() => { try { return personalityForNeed(calcPersonality(h, r), category); } catch (_) { return null; } })(),
    // தனிப்பட்ட பரிகாரத் திட்டம் (remedy.js — பரிகாரம் tab-இன் அதே கணக்கு; 2026-12-02 ஆடிட்: அரட்டைக்கு வரவில்லை → இப்போது வரும்).
    // கடைசியில் — computeRemedyPlan engine நேர மண்டலத்தை IST ஆக்கும்; அதன் பின் வேறு கணக்கு இல்லை.
    remedyPlan: (() => {
      try { const p = computeRemedyPlan(h, r, birth); return { items: p.items || [], doshas: p.doshas || [], noNeed: p.noNeed || [], areas: p.areas || [], headline: p.headline || null }; }
      catch (_) { return null; }
    })(),
    period: periodCtx,
  };
  // துணைத் தலைப்பு engine + "இப்போது ஏன் கடினம்" — remedyPlan-க்குப் பின் (அதன் திட்டத்தைப் பயன்படுத்தும்); மண்டலம் மீண்டும் பிறப்பு மண்டலம்
  useZone(birth);
  if (subtopic) {
    try {
      const luckyToday = subtopic === "lucky" ? computeDailyBundle(h, r.dashaData, birth, isoDate(civilNow())).luckyNums : null;
      out.subtopic = computeSubtopic(subtopic, h, r, { keyAreas: out.keyAreas, dashaData: r.dashaData, remedyPlan: out.remedyPlan, eventTiming, birth, luckyToday });
    } catch (_) { out.subtopic = null; }
  }
  if (nowHard) {
    try {
      const { gochara } = todayContext(h, birth);
      const timeline = computeYearTimeline(h, birth, null);
      useZone(birth);
      out.nowHard = computeNowHard(h, r, { dashaData: r.dashaData, sadeSati, gochara, timeline, remedyPlan: out.remedyPlan });
    } catch (_) { out.nowHard = null; }
  }
  return out;
}

const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// ── காலக் கேள்வி ("இன்று / நாளை / இந்த வாரம் / இந்த மாதம் / இந்த ஆண்டு …") — அரட்டைக்கான காலச் சூழல் (2026-12-05) ──
// புதிய கணக்கு இல்லை: தினப்பலன் (computeDailyBundle), வார/மாதக் கோசாரம் (computePeriodForecast), ஆண்டுக் காலவரிசை (computeYearTimeline) +
// வர்ஷபலன் (முந்தா — தாஜிக) — திரையின் அதே engine-கள்; ask.js "கிரக நிலை → இதனால் → நல்ல நாள்/கவனம்" வடிவில் சொல்லும்.
export function computePeriodContext(h, r, birth, period) {
  useZone(birth);
  const now = civilNow();
  const kind = period.kind;
  if (kind === "today" || kind === "tomorrow") {
    const d = new Date(now); if (kind === "tomorrow") d.setDate(d.getDate() + 1);
    const b = computeDailyBundle(h, r.dashaData, birth, isoDate(d));
    useZone(birth);
    return { kind, label: period.label, dateISO: isoDate(d), day: b.today ? { dayName: b.today.dayName, tithi: b.today.tithi, nakshatra: b.today.nakshatra, moonRashi: b.today.moonRashi } : null,
      gochara: b.gochara, tara: b.taraBala, sadeSati: b.sadeSati, guru: b.guruPeyarchi, muhurtham: b.muhurtham, lucky: b.luckyNums, dayRemedy: b.remedy && b.remedy.dayInfo ? b.remedy.dayInfo : null, doubleTransit: b.doubleTransit || [] };
  }
  if (kind === "week" || kind === "nextWeek" || kind === "month" || kind === "nextMonth") {
    let start = new Date(now), days;
    if (kind === "week") days = 7;
    else if (kind === "nextWeek") { start.setDate(start.getDate() + 7); days = 7; }
    else if (kind === "month") { const end = new Date(now.getFullYear(), now.getMonth() + 1, 0); days = Math.max(7, end.getDate() - now.getDate() + 1); }
    else { start = new Date(now.getFullYear(), now.getMonth() + 1, 1); days = new Date(now.getFullYear(), now.getMonth() + 2, 0).getDate(); }
    const f = computePeriodForecast(h, birth, kind.includes("eek") ? "week" : "month", isoDate(start), days);
    useZone(birth);
    return { kind, label: period.label, forecast: f, sani: r.planetTransitAnalysis ? r.planetTransitAnalysis.sani : null, guru: r.planetTransitAnalysis ? r.planetTransitAnalysis.guru : null };
  }
  // ஆண்டு — குறிப்பிட்ட ஆண்டு / இந்த ஆண்டு (மீதம் 3 மாதத்துக்குக் குறைவெனில் வரும் 12 மாதம்) / அடுத்த ஆண்டு
  let startISO, months = 12, note = null;
  if (kind === "nextYear") { startISO = `${now.getFullYear() + 1}-01-01`; }
  else if (period.year && period.year !== now.getFullYear()) { startISO = `${period.year}-01-01`; }
  else { const left = 12 - now.getMonth(); if (left >= 3) { startISO = isoDate(new Date(now.getFullYear(), now.getMonth(), 1)); months = left; } else { startISO = isoDate(new Date(now.getFullYear(), now.getMonth(), 1)); note = "ஆண்டு முடிவுக்கு அருகில் — வரும் 12 மாதம் சொல்லப்பட்டுள்ளது."; } }
  const tl = computeYearTimeline(h, birth, startISO);
  useZone(birth);
  const yr = Number(startISO.slice(0, 4));
  const varsha = r.varshaphalaData && r.varshaphalaData.year === yr ? r.varshaphalaData : null;
  return { kind, label: period.label, startISO, months: (tl.months || []).slice(0, months), events: tl.events || [], now: tl.now || null, varsha, note };
}

// Today's gochara from the natal Moon + Sade Sati — shared context for the integrated report.
function todayContext(h, birth) {
  let gochara = [], sadeSati = null;
  try {
    const today = getTodayTranist(birth.lat, birth.lon, null, birth.ayanamsaKey);
    const bmRaw = RASHIS.indexOf(h.moonRashi);
    const birthMoonRashi = bmRaw >= 0 ? bmRaw : 0;
    // calculateGochara → { results:[{...planet, houseFromMoon, effect}], isChandrashtama, ... }
    gochara = calculateGochara(birthMoonRashi, today.placements).results || [];
    const sat = today.placements.find((p) => p.ta === "சனி");
    if (sat) sadeSati = calcSadeSati(birthMoonRashi, RASHIS.indexOf(sat.rashi));
  } catch (_) { /* no transit context */ }
  return { gochara, sadeSati };
}

// ஒருங்கிணைந்த பலன் — Mode 1 (category கொடுத்தால் அந்த ஒரு பிரிவு + நிகழ்வு காலம்) /
// Mode 2 (எல்லா 18 பிரிவுகளும் + ஒவ்வொரு பிரிவின் நிகழ்வு காலம் + முழு வாழ்க்கைச் சுருக்கம் `overview`;
// 8 timing scan ≈ 130 ms — அளந்தது 2026-12-01). worker/src/integrate.js.
// opts (2026-12-02 ஆடிட்): `graph` (உறவு வரைபடம்) + `nakBhava` (நட்சத்திர-பாவக இணைப்பு) — திரை இவற்றை இங்கிருந்து படிப்பதில்லை
// (`/api/rel-graph`, `/api/nak-bhava` தனியே) → கேட்டால் மட்டும் கணக்கு; இயல்பில் Mode 2 வேகமாகும்.
export function computeIntegrated(h, birth, category = null, opts = {}) {
  useZone(birth);
  const r = computeFullReport(h, birth);
  const { gochara, sadeSati } = todayContext(h, birth);
  let nakBhava = null;
  if (opts.nakBhava) { try { nakBhava = computeNakBhava(h, birth); } catch (_) { nakBhava = null; } }
  const deps = reportDeps(r, h, birth);
  const etCache = new Map(); // business + career share the "career" topic
  const eventTimingFor = (evKey) => { if (!etCache.has(evKey)) etCache.set(evKey, calcEventTiming(evKey, deps)); return etCache.get(evKey); };
  const modules = moduleContext(h, birth, r, category);
  useZone(birth); // கருவிப் பிரிவுகள் (பரிகாரத் திட்டம், மாத நாட்காட்டி) engine மண்டலத்தை IST ஆக்குகின்றன — காலக் கணிப்புக்கு முன் ஜாதகரின் மண்டலம்
  const out = buildIntegratedReport(h, birth, r, { category, gochara, sadeSati, nakBhava, eventTimingFor, modules });
  // Mode 2 carries the relationship graph (structured links the categories were read from)
  if (!category && opts.graph) { try { out.graph = buildRelationshipGraph(h, r, { gochara }); } catch (_) { out.graph = null; } }
  return deepSoften(out);
}

// 6 கருவிப் பிரிவுகளுக்கான (முகூர்த்தம், யோகம், தோஷம், தின/வார/மாத/ஆண்டு, பொருத்தம், தசை·கோசாரம்·வர்க்கம்·அஷ்டகவர்க்கம்) + பரிகாரத் திட்டத்துக்கான
// உண்மைக் கணக்குகள் — இருக்கும் engine-களின் வெளியீடு மட்டும் (புதிய விதி இல்லை). Mode 2-இல் எல்லாம்; Mode 1-இல் கேட்ட பிரிவுக்கு மட்டும்.
const h24 = (s) => String(s || "").replace(/(\d{1,2}):(\d{2})\s*(AM|PM)/gi, (_, hh, mm, ap) => { let H = Number(hh) % 12; if (ap.toUpperCase() === "PM") H += 12; return `${String(H).padStart(2, "0")}:${mm}`; });
const h24Range = (o) => (o && o.start ? { start: h24(o.start), end: h24(o.end) } : null);
function moduleContext(h, birth, r, category) {
  const want = (k) => !category || category === k;
  const ctx = {};
  const nakIdx = NAKSHATRAS.indexOf(h.nakshatra);
  const moonIdx = RASHIS.indexOf(h.moonRashi);
  if (want("muhurtham")) {
    try {
      // இன்றிலிருந்து 30 நாள் — இந்த ஜாதகருக்கான தாரா பலம் + சந்திராஷ்டமம் + பஞ்சகம் + பொது முகூர்த்த மதிப்பு (computeMonthMuhurta)
      const now = civilNow(); const y = now.getFullYear(), m = now.getMonth(), d0 = now.getDate();
      const pad = (n) => String(n).padStart(2, "0");
      const rows = [];
      for (const [yy, mm] of [[y, m], m === 11 ? [y + 1, 0] : [y, m + 1]]) {
        for (const x of computeMonthMuhurta(yy, mm, birth.lat, birth.lon, nakIdx >= 0 ? nakIdx : null, moonIdx >= 0 ? moonIdx : null)) {
          const dt = new Date(yy, mm, x.d);
          if (dt < new Date(y, m, d0) || dt > new Date(y, m, d0 + 30)) continue;
          rows.push({ date: `${yy}-${pad(mm + 1)}-${pad(x.d)}`, vaaram: x.vaaram, tithi: x.tithiName, nakshatra: x.nakshatra, score: x.score, verdict: x.verdict,
            tara: x.tara ? x.tara.name : null, taraMood: x.tara ? x.tara.mood : null, chandrashtama: !!x.chandrashtama, panchaka: x.panchaka || null });
        }
      }
      const good = rows.filter((x) => x.score >= 60 && x.taraMood !== "bad" && !x.chandrashtama && !x.panchaka).sort((a, b) => b.score - a.score || (a.date < b.date ? -1 : 1)).slice(0, 8).sort((a, b) => (a.date < b.date ? -1 : 1));
      const avoid = rows.filter((x) => x.chandrashtama || x.taraMood === "bad").map((x) => ({ date: x.date, reason: x.chandrashtama ? "சந்திராஷ்டமம்" : x.tara }));
      const mu = r.muhurthaData || {}; const ina = r.inauspiciousTimes || {};
      ctx.muhurtham = { days: rows.length, good, avoid,
        today: { verdict: mu.verdict || null, subaNeram: Array.isArray(mu.subaNeramSlots) ? mu.subaNeramSlots.map(h24) : [], rahuKalam: h24Range(ina.rahuKalam), yamaGandam: h24Range(ina.yamaGandam), gulikai: h24Range(ina.gulikai) } };
    } catch (_) { ctx.muhurtham = null; }
  }
  if (want("predictions")) {
    try {
      const pf = computePeriodForecast(h, birth, "month");
      const v = r.varshaphalaData || null;
      ctx.predictions = {
        month: { start: pf.start, end: pf.end, changes: (pf.changes || []).filter((c) => c.ta !== "சந்திரன்").slice(0, 8), goodDays: (pf.goodDays || []).slice(0, 6), cautionDays: (pf.cautionDays || []).slice(0, 6), chandrashtama: pf.chandrashtama || [], dasha: pf.dasha || null },
        year: v ? { year: v.year, age: v.age, pravesh: v.praveshDate ? new Date(v.praveshDate) : null, varshaLagna: v.varshaLagnaName || null, placements: (v.annualPlacements || []).map((p) => ({ ta: p.ta, rashi: p.rashi, house: p.house })) } : null,
      };
    } catch (_) { ctx.predictions = null; }
  }
  if (want("compatibility")) {
    try {
      const pp = poruthamProfile(nakIdx);
      ctx.compatibility = pp ? { ...pp, rashi: h.moonRashi, lagna: h.lagnaName, chevvai: r.chevvaiDosham ? { present: !!r.chevvaiDosham.present, cancelled: !!r.chevvaiDosham.cancelled, severity: r.chevvaiDosham.severityText || null } : null } : null;
    } catch (_) { ctx.compatibility = null; }
  }
  if (want("spirituality")) {
    try {
      const rp = computeRemedyPlan(h, r, birth);
      ctx.remedy = { headline: rp.headline || null,
        items: (rp.items || []).slice(0, 4).map((it) => ({ title: it.title, stage: it.stageLabel || null, until: it.until ? new Date(it.until) : null, approach: it.approachLabel || null, root: (it.root || []).slice(0, 2), affects: (it.affects || []).slice(0, 2) })),
        doshas: (rp.doshas || []).map((d) => ({ name: d.name, label: d.label })), noNeed: (rp.noNeed || []).map((x) => x.title),
        today: rp.today ? { weekday: rp.today.weekday, remedy: rp.today.remedy } : null };
    } catch (_) { ctx.remedy = null; }
  }
  if (want("advanced")) {
    try {
      const nav = Array.isArray(r.navamsaData) ? r.navamsaData : [];
      // வர்கோத்தமம் = ராசி சக்கர ராசி == நவாம்ச ராசி (navamsaData: rashiIdx = ராசி, navRashiIdx = நவாம்சம்)
      const vargottama = nav.filter((n) => Number.isInteger(n.navRashiIdx) && n.navRashiIdx === n.rashiIdx).map((n) => n.ta);
      const md = (r.dashaData.dashas || []).find((x) => x.isCurrent) || null;
      const ads = md ? md.antardashas || [] : []; const adI = ads.findIndex((a) => a.isCurrent);
      const ad = adI >= 0 ? ads[adI] : null; const nextAd = adI >= 0 && ads[adI + 1] ? ads[adI + 1] : null;
      const sav = Array.isArray(r.ashtakavargaData?.sav) ? r.ashtakavargaData.sav : null;
      const byHouse = sav ? Array.from({ length: 12 }, (_, i) => ({ house: i + 1, rashi: RASHIS[(h.lagna + i) % 12], sav: sav[(h.lagna + i) % 12] })) : [];
      const sorted = byHouse.slice().sort((a, b) => b.sav - a.sav);
      ctx.advanced = {
        dasha: { md: md ? { name: md.name, end: md.endDate } : null, ad: ad ? { name: ad.name, end: ad.endDate } : null, nextAd: nextAd ? { name: nextAd.name, start: nextAd.startDate } : null, systems: 6 },
        vargottama, savByHouse: byHouse, savStrong: sorted.slice(0, 3), savWeak: sorted.slice(-3).reverse(), sodhyaPinda: r.ashtakavargaData?.sodhyaPinda || null,
      };
    } catch (_) { ctx.advanced = null; }
  }
  return ctx;
}

// கிரக உறவு வரைபடம் — தனி endpoint (/api/rel-graph): "ஆழம்" பக்கத்துக்கு; 18 பிரிவு கணக்கின்றி.
export function computeRelGraph(h, birth) {
  useZone(birth);
  const r = computeFullReport(h, birth);
  const { gochara } = todayContext(h, birth);
  return buildRelationshipGraph(h, r, { gochara });
}

// பிறப்பு-சார்ந்த வார / மாத கோசார முன்னறிவிப்பு (engine calcPeriodForecast; structured).
// பிறப்பு நேரத் திருத்தம் — நடந்த நிகழ்வுகளுடன் ±rangeMin நிமிட scan (engine; பரிந்துரை மட்டும்).
export function computeRectification(birth, events, rangeMin = 60) {
  useZone(birth);
  return calcBirthTimeRectification(birth.dobISO, birth.time24, birth.lat, birth.lon, birth.ayanamsaKey, birth.tzOffset, events, { rangeMin });
}

// கோசார அட்டவணை — ஒரு மாதம், நாள் வாரியான கிரக நிலை + ராசி/நட்சத்திர மாற்ற நேரங்கள் (பிறப்பு சந்திரன்/லக்னத்திலிருந்து வீடு)
export function computeTransitTable(h, birth, year, month) {
  useZone(birth);
  return calcTransitTable(year, month, birth.lat, birth.lon, birth.ayanamsaKey, h, birth.tzOffset);
}

// ஜாதக ஒப்பீடு — இரு ஜாதகங்களின் சுருக்கம் + ஒன்றின் கிரகங்கள் மற்றதின் வீடுகளில் + ஒரே/எதிர் ராசி இணைப்புகள் + நடப்பு தசை
export function computeCompare(hA, birthA, hB, birthB) {
  const summary = (h, birth) => {
    useZone(birth);
    const dd = computeDasha(h, birth);
    const md = (dd.dashas || []).find((x) => x.isCurrent) || null;
    const ad = md ? (md.antardashas || []).find((x) => x.isCurrent) || null : null;
    const moon = h.placements.find((p) => p.ta === "சந்திரன்");
    return { name: birth.name || "", dobISO: birth.dobISO, time24: birth.time24, lagna: h.lagnaName, lagnaIdx: h.lagna, lagnaDeg: h.lagnaFullLong,
      moonRashi: moon.rashi, moonRashiIdx: moon.rashiIdx, nakshatra: moon.nakshatraTa, pada: moon.pada, sunRashi: h.sunSign,
      planets: h.placements.map((p) => ({ ta: p.ta, rashi: p.rashi, rashiIdx: p.rashiIdx, deg: Math.round((p.degExact ?? 0) * 100) / 100, house: ((p.rashiIdx - h.lagna + 12) % 12) + 1, retro: !!p.isRetrograde, nakshatra: p.nakshatraTa, pada: p.pada })),
      dasha: { md: md ? md.name : null, mdEnd: md ? md.endDate : null, ad: ad ? ad.name : null, adEnd: ad ? ad.endDate : null } };
  };
  const A = summary(hA, birthA), B = summary(hB, birthB);
  const houseIn = (rashiIdx, lagnaIdx) => ((rashiIdx - lagnaIdx + 12) % 12) + 1;
  const overlay = {
    bInA: B.planets.map((p) => ({ ta: p.ta, rashi: p.rashi, house: houseIn(p.rashiIdx, A.lagnaIdx) })),
    aInB: A.planets.map((p) => ({ ta: p.ta, rashi: p.rashi, house: houseIn(p.rashiIdx, B.lagnaIdx) })),
  };
  const conjunctions = [], oppositions = [];
  for (const pa of A.planets) for (const pb of B.planets) {
    const d = (pb.rashiIdx - pa.rashiIdx + 12) % 12;
    if (d === 0) conjunctions.push({ a: pa.ta, b: pb.ta, rashi: pa.rashi });
    else if (d === 6) oppositions.push({ a: pa.ta, b: pb.ta, rashiA: pa.rashi, rashiB: pb.rashi });
  }
  return { a: A, b: B, overlay, conjunctions, oppositions,
    moonDistance: houseIn(B.moonRashiIdx, A.moonRashiIdx), lagnaDistance: houseIn(B.lagnaIdx, A.lagnaIdx),
    sameMoonSign: A.moonRashiIdx === B.moonRashiIdx, sameLagna: A.lagnaIdx === B.lagnaIdx };
}

// பிறப்பு நேர உறுதி — engine scan (±180 நிமிடம்; முடிவு மட்டும்: எந்தக் காரணி, எத்தனை நிமிடம், எதுவாக மாறும்).
export function computeTimeSensitivity(birth) {
  useZone(birth);
  return calcTimeSensitivityScan(birth.dobISO, birth.time24, birth.lat, birth.lon, birth.ayanamsaKey, birth.tzOffset);
}

export function computePeriodForecast(h, birth, period = "week", startISO = null, days = null) {
  useZone(birth);
  return calcPeriodForecast(
    { placements: h.placements, lagna: h.lagna, lat: birth.lat, lon: birth.lon, ayanamsaKey: birth.ayanamsaKey, dobISO: birth.dobISO, time24: birth.time24 },
    period, startISO, days,
  );
}

export function computeNakBhava(h, birth) {
  useZone(birth);
  const r = computeFullReport(h, birth);
  return calcNakshatraBhavaLinks(
    h.placements, h.lagna, r.functionalNature, { lat: birth.lat, lon: birth.lon }, birth.ayanamsaKey,
    { dashaData: r.dashaData, unified: r.unifiedStrength, ashtakavarga: r.ashtakavargaData, lagnaFullLong: h.lagnaFullLong }
  );
}

// Marriage matching — mirrors the client's runPorutham (Chennai default geo).
const timeRangeSideVaries = (sd) => !!(sd && (sd.naks.length > 1 || sd.rashis.length > 1));
export function computePorutham(bride, groom, ayanamsaKey, opts = {}) {
  useZone(null);
  // பிறந்த இடம் (2026-12-02 — உரிமையாளர்: "முழு விவரத்துடன் பார்த்தால் துல்லியம்"): client lat/lon அனுப்பினால் அதுவே;
  // இல்லையேல் சென்னை (நட்சத்திர/ராசிப் பொருத்தத்தை இடம் பாதிக்காது; லக்னம் சார்ந்த தோஷம்/7-ஆம் வீடு மட்டும்).
  const geoOk = (x) => Number.isFinite(x.lat) && Number.isFinite(x.lon) && Math.abs(x.lat) <= 90 && Math.abs(x.lon) <= 180;
  const mk = (x, gender) => ({ ...x, lat: geoOk(x) ? x.lat : 13.0827, lon: geoOk(x) ? x.lon : 80.2707, tzOffset: Number.isFinite(x.tzOffset) ? x.tzOffset : 5.5,
    ayanamsaKey, nodeType: "mean", gender: x.gender || gender, name: x.name || "" });
  const b1 = mk(bride, "பெண்"), b2 = mk(groom, "ஆண்");
  // 2026-12-05: இருவரின் ஜாதகமும் அவரவர் சொந்த ஜாதகப் பக்கத்தின் அதே கணக்கில் (Swiss — opts.swiss = { bride, groom });
  // backend கிடைக்காவிட்டால் in-Worker engine (மற்ற எல்லா route போலவே).
  const sw = opts.swiss || {};
  const h1 = buildHoroscope(b1, sw.bride || null);
  const h2 = buildHoroscope(b2, sw.groom || null);
  const nak1 = NAKSHATRAS.indexOf(h1.nakshatra), nak2 = NAKSHATRAS.indexOf(h2.nakshatra);
  const rashi1 = RASHIS.indexOf(h1.moonRashi), rashi2 = RASHIS.indexOf(h2.moonRashi);
  let dashaCompat = null;
  try {
    const moonLong = (hh) => { const mp = hh.placements.find((p) => p.ta === "சந்திரன்"); return mp ? (mp.fullLongExact ?? mp.fullLong ?? mp.rashiIdx * 30 + (mp.degExact || 0)) : null; };
    const bd1 = bride.dobISO.split("-").map(Number), bd2 = groom.dobISO.split("-").map(Number);
    const [bh1, bm1, bs1] = bride.time24.split(":").map(Number), [bh2, bm2, bs2] = groom.time24.split(":").map(Number);
    const fin = (v, d) => (Number.isFinite(v) ? v : d); // நள்ளிரவு 00 மணி = 0 (முன்பு `|| 6` → 06:00 ஆனது)
    const ml1 = moonLong(h1), ml2 = moonLong(h2);
    if (ml1 != null && ml2 != null) {
      const now = civilNow();
      const d1 = calculateDasha(ml1, new Date(bd1[0], bd1[1] - 1, bd1[2], fin(bh1, 6), fin(bm1, 0), fin(bs1, 0)));
      const d2 = calculateDasha(ml2, new Date(bd2[0], bd2[1] - 1, bd2[2], fin(bh2, 6), fin(bm2, 0), fin(bs2, 0)));
      const md1 = d1.dashas.find((d) => now >= d.startDate && now < d.endDate);
      const md2 = d2.dashas.find((d) => now >= d.startDate && now < d.endDate);
      if (md1 && md2) {
        const f12 = GRAHA_FRIENDSHIP[md1.name]?.friends.includes(md2.name) ?? false;
        const f21 = GRAHA_FRIENDSHIP[md2.name]?.friends.includes(md1.name) ?? false;
        const e12 = GRAHA_FRIENDSHIP[md1.name]?.enemies.includes(md2.name) ?? false;
        const e21 = GRAHA_FRIENDSHIP[md2.name]?.enemies.includes(md1.name) ?? false;
        const ok = md1.name === md2.name || ((f12 || f21) && !e12 && !e21);
        const neutral = !ok && !e12 && !e21;
        dashaCompat = { bride: md1.name, groom: md2.name, ok, neutral,
          text: md1.name === md2.name ? "இருவரும் ஒரே தசாதிபதி — காலப்போக்கு ஒத்திசைவு"
            : ok ? "தசாதிபதிகள் நண்பர்கள் — வாழ்க்கைக் காலகட்டங்கள் இணக்கம்"
            : neutral ? "தசாதிபதிகள் சம நிலை — நடுத்தர இணக்கம்"
            : "தசாதிபதிகள் பகை நிலை — காலகட்டங்களில் இழுபறி சாத்தியம்; பரிகாரம்/பொறுமை உதவும்" };
      }
    }
  } catch (_) { /* optional */ }
  // பாப சாம்யம் (2026-12-02 ஆடிட்: engine இருந்தது, இணைக்கப்படவில்லை) — லக்னம்/சந்திரன்/சுக்கிரனிலிருந்து 1,2,4,7,8,12 பாப அழுத்தம்
  let papaSamyam = null;
  try { papaSamyam = calcPapaSamyam(h1.placements, h1.lagna, h2.placements, h2.lagna); } catch (_) { papaSamyam = null; }
  // செவ்வாய் தோஷம் இருவருக்கும் பக்கம் பக்கமாக (2026-12-02)
  let chevvai = null;
  try { chevvai = { bride: detectChevvaiDosham(h1.placements, h1.lagna), groom: detectChevvaiDosham(h2.placements, h2.lagna) }; } catch (_) { chevvai = null; }
  const ten = calculate10Porutham(nak1 >= 0 ? nak1 : 0, nak2 >= 0 ? nak2 : 0, rashi1 >= 0 ? rashi1 : 0, rashi2 >= 0 ? rashi2 : 0);
  // 36-குண அஷ்டகூடம் (2026-12-03 — போட்டி ஒப்பீடு: வட இந்திய "குண மிலன்" அட்டவணை; தசவித மதிப்பெண்ணில் சேராது, தனி அட்டை/PDF பகுதி)
  let guna36 = null;
  try {
    const degIn = (hh) => { const mp = hh.placements.find((p) => p.ta === "சந்திரன்"); const L = mp ? (mp.fullLongExact ?? mp.fullLong) : null; return Number.isFinite(L) ? ((L % 30) + 30) % 30 : 15; };
    guna36 = calculateAshtakoota(nak1 >= 0 ? nak1 : 0, nak2 >= 0 ? nak2 : 0, rashi1 >= 0 ? rashi1 : 0, rashi2 >= 0 ? rashi2 : 0, degIn(h1), degIn(h2));
  } catch (_) { guna36 = null; }
  // பிறந்த நேரம் தெரியாதவர் (2026-12-03 — போட்டி ஒப்பீடு: "நேர்மையான வரம்பு"): அன்று 00:00–23:59-இல் சந்திரன் நட்சத்திரம்/ராசி மாறினால்
  // இரு சாத்தியங்களையும், தசவித/36-குண மதிப்பெண்ணின் குறைந்த–அதிக வரம்பையும் தரும்; ஊகம் இல்லை. நேரம் தந்தவர்க்கு null.
  let timeRange = null;
  if (!opts.brideTime || !opts.groomTime) {
    try {
      const uniq = (a) => [...new Set(a)];
      const alts = (b, hh, unknown) => unknown ? ["00:00", "08:00", "16:00", "23:59"].map((tm) => buildHoroscope({ ...b, time24: tm }, null)) : [hh];
      const hs1 = alts(b1, h1, !opts.brideTime), hs2 = alts(b2, h2, !opts.groomTime);
      const degIn = (hh) => { const mp = hh.placements.find((p) => p.ta === "சந்திரன்"); const L = mp ? (mp.fullLongExact ?? mp.fullLong) : null; return Number.isFinite(L) ? ((L % 30) + 30) % 30 : 15; };
      let min = Infinity, max = -Infinity, gmin = Infinity, gmax = -Infinity;
      for (const x of hs1) for (const y of hs2) {
        const nx = Math.max(0, NAKSHATRAS.indexOf(x.nakshatra)), ny = Math.max(0, NAKSHATRAS.indexOf(y.nakshatra));
        const rx = Math.max(0, RASHIS.indexOf(x.moonRashi)), ry = Math.max(0, RASHIS.indexOf(y.moonRashi));
        const tn = calculate10Porutham(nx, ny, rx, ry); min = Math.min(min, tn.totalScore); max = Math.max(max, tn.totalScore);
        const g = calculateAshtakoota(nx, ny, rx, ry, degIn(x), degIn(y)); gmin = Math.min(gmin, g.total); gmax = Math.max(gmax, g.total);
      }
      const side = (hs, unknown) => unknown ? { naks: uniq(hs.map((x) => x.nakshatra)), rashis: uniq(hs.map((x) => x.moonRashi)) } : null;
      timeRange = { bride: side(hs1, !opts.brideTime), groom: side(hs2, !opts.groomTime), score: { min, max, of: ten.maxScore }, guna: { min: gmin, max: gmax, of: 36 },
        varies: min !== max || gmin !== gmax || [timeRangeSideVaries(side(hs1, !opts.brideTime)), timeRangeSideVaries(side(hs2, !opts.groomTime))].some(Boolean) };
    } catch (_) { timeRange = null; }
  }
  // ── முழு ஜாதகப் பொருத்தம் (2026-12-02) — இருவரின் 7-ஆம் வீடு/காரகன்/துணை இயல்பு, இருவருக்கும் சாதகக் காலம், ஜாதக ஒப்பீடு, ஒரே வரித் தீர்ப்பு ──
  let full = null;
  if (opts.full !== false) { try { full = poruthamFull(h1, b1, h2, b2, { ten, chevvai, papaSamyam, dashaCompat, geo: { bride: geoOk(bride), groom: geoOk(groom) }, timeGiven: { bride: !!opts.brideTime, groom: !!opts.groomTime } }); } catch (e) { full = null; if (opts.debug) throw e; } }
  return deepSoften({ ...ten, bride: h1, groom: h2, brideName: bride.name, groomName: groom.name, dashaCompat, papaSamyam, chevvai, guna36, timeRange, full });
}

// முழு ஜாதகப் பொருத்தம் — இருக்கும் engine மதிப்புகளின் இணைப்பு மட்டும் (புதிய ஜோதிட விதி இல்லை):
//   each: keyAreas.marriage (தீர்ப்பு, 3 காரணி, துணை இயல்பு) · 7-ஆம் அதிபதி நிலை · காரகன் (பெண்: குரு, ஆண்: சுக்கிரன்) பலம் · திருமணத் தூண்டல் காலங்கள் (integrated Mode 1)
//   compare: சந்திரன்/லக்ன இடைவெளி + ஒருவரின் குரு/சுக்கிரன்/சனி/செவ்வாய்/ராகு-கேது மற்றவரின் எந்த வீட்டில் (3+3 வரி)
//   commonWindows: இருவரின் சாதகக் காலங்கள் வெட்டும் பகுதி (≤3)
//   verdict (ஒரே வரி): 10 பொருத்த மதிப்பெண் + ரஜ்ஜு/நாடி + செவ்வாய் சமநிலை + பாப சாம்யம் → good/care/bad (விதி கீழே)
const TA_MONTHS_S = ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"];
const fmtMYs = (d) => { const x = d instanceof Date ? d : new Date(d); return isNaN(x) ? "" : `${TA_MONTHS_S[x.getMonth()]} ${x.getFullYear()}`; };
function poruthamFull(h1, b1, h2, b2, ctx) {
  const each = (h, b, karakaName) => {
    useZone(b);
    const R = computeFullReport(h, b);
    const ka = R.keyAreas?.marriage || null;
    const lord = RASHI_LORD_NAME[(h.lagna + 6) % 12];
    const lp = h.placements.find((p) => p.ta === lord);
    const gb = (ta) => (R.grahaBala || []).find((g) => g.ta === ta) || null;
    const un = (ta) => (R.unifiedStrength || []).find((u) => u.ta === ta) || null;
    const kp = h.placements.find((p) => p.ta === karakaName);
    const occupants = h.placements.filter((p) => p.house === 7).map((p) => p.ta);
    let kalaSarpa = null; try { kalaSarpa = detectKalaSarpa(h.placements, h.lagna); } catch (_) { kalaSarpa = null; } // லக்னத்துடன் — ஜாதக அறிக்கையின் அதே வகைப் பெயர்
    const sani = R.planetTransitAnalysis ? R.planetTransitAnalysis.sani : null;
    let timing = null;
    try { const ig = computeIntegrated(h, b, "marriage"); const cat = ig.block || (ig.categories || []).find((c) => c.key === "marriage"); timing = cat && cat.timing ? cat.timing : null; } catch (_) { timing = null; }
    const dms = (x) => { let d = Math.floor(x % 30); let m = Math.round(((x % 30) - d) * 60); if (m === 60) { m = 0; d += 1; } return `${d}°${String(m).padStart(2, "0")}′`; };
    const navOf = (ta) => { const n = (R.navamsaData || []).find((x) => x.ta === ta); return n ? (n.navRashi || n.rashi || "") : ""; };
    const planets = h.placements.map((p) => {
      const st = []; const g = gb(p.ta); if (g && g.status && !/^(ராகு|கேது)$/.test(p.ta)) st.push(g.status);
      if (p.isCombust) st.push("அஸ்தங்கம்"); if (p.isRetrograde && !/^(ராகு|கேது)$/.test(p.ta)) st.push("வக்ரம்"); if (navOf(p.ta) === p.rashi) st.push("வர்கோத்தமம்");
      return { ta: p.ta, rashi: p.rashi, deg: dms(p.fullLongExact ?? p.fullLong ?? 0), nakshatra: `${p.nakshatraTa || ""} ${p.pada || ""}`, house: p.house, navamsa: navOf(p.ta), state: st.join(", ") || "—" };
    });
    // தசை அட்டவணை + நடப்பு தசையின் புக்திகள்; "சாதகப் புக்தி" = அதிபதி 7-ஆம்/2-ஆம் வீட்டதிபதி அல்லது திருமண காரகன் (அச்சுத் தாள் மரபு — நிகழ்வு-காலக் கணிப்பு தனியே)
    const lord2 = RASHI_LORD_NAME[(h.lagna + 1) % 12];
    const favLords = new Set([lord, lord2, karakaName]);
    const dd = R.dashaData || { dashas: [] };
    const cur = (dd.dashas || []).find((d) => d.isCurrent) || null;
    const dashas = (dd.dashas || []).map((d) => ({ name: d.name, start: d.startDate, end: d.endDate, isCurrent: !!d.isCurrent }));
    const bhuktis = cur ? (cur.antardashas || []).map((a) => ({ md: cur.name, name: a.name, start: a.startDate, end: a.endDate, isCurrent: !!a.isCurrent, fav: favLords.has(a.name) })) : [];
    const now = civilNow(); const next = cur ? (dd.dashas || []).find((d) => d.startDate > cur.startDate) : null;
    const sandhi = cur && next && (next.startDate - now) < 365 * 86400000 && (next.startDate - now) > 0 ? { from: cur.name, to: next.name, at: next.startDate } : null;
    // திருமண பாவ ஆய்வு — 6 புள்ளி (7-ஆம் வீடு, 7-ஆம் அதிபதி, காரகன், லக்னாதிபதி, சந்திரன், 2-ஆம் வீடு) — engine மதிப்புகளிலிருந்து
    const hr7 = (R.bhavaPhalam?.areas || []).flatMap((a) => a.houseReadings || []).find((x) => x.houseNum === 7) || null;
    const hr2 = (R.bhavaPhalam?.areas || []).flatMap((a) => a.houseReadings || []).find((x) => x.houseNum === 2) || null;
    const aspOn = (ta) => (R.drishtiData || []).filter((d) => d.to === ta).map((d) => d.from);
    const occ7 = h.placements.filter((p) => p.house === 7).map((p) => p.ta);
    const asp7 = hr7 ? (hr7.aspectors || []).map((a) => a.planet) : [];
    const lagnaLord = RASHI_LORD_NAME[h.lagna]; const llp = h.placements.find((p) => p.ta === lagnaLord);
    const moonP = h.placements.find((p) => p.ta === "சந்திரன்");
    const occ2 = h.placements.filter((p) => p.house === 2).map((p) => p.ta);
    const conj = (p) => p ? h.placements.filter((q) => q.ta !== p.ta && q.rashiIdx === p.rashiIdx).map((q) => q.ta) : [];
    const stOf = (ta) => (gb(ta) && gb(ta).status) || "";
    const bullets = [
      `7-ஆம் வீடு ${RASHIS[(h.lagna + 6) % 12]}. ${occ7.length ? `அதில் ${occ7.join(", ")}.` : "அதில் கிரகம் இல்லை."}${asp7.length ? ` ${asp7.join(", ")} பார்வை விழுகிறது.` : " பார்வையும் இல்லை."}`,
      lp ? `7-ஆம் அதிபதி ${lord} ${lp.rashi}-இல், ${lp.house}-ஆம் இடத்தில்${[1, 4, 7, 10].includes(lp.house) ? " (கேந்திரம்)" : [5, 9].includes(lp.house) ? " (திரிகோணம்)" : [6, 8, 12].includes(lp.house) ? " (மறைவு)" : ""}${stOf(lord) ? ` — ${stOf(lord)}` : ""}${lp.isCombust ? ", அஸ்தங்கம்" : ""}${aspOn(lord).length ? `; ${aspOn(lord).join(", ")} பார்வை பெறுகிறார்` : ""}${conj(lp).length ? `; ${conj(lp).join(", ")} உடன் சேர்க்கை` : ""}.` : "",
      kp ? `${karakaName === "குரு" ? "கணவன்" : "மனைவி"} காரகன் ${karakaName} ${kp.rashi}-இல், ${kp.house}-ஆம் இடத்தில்${stOf(karakaName) ? ` — ${stOf(karakaName)}` : ""}${kp.isCombust ? ", அஸ்தங்கம் — முதன்மைக் காரக பலம் குறைவு" : ""}${aspOn(karakaName).length ? `; ${aspOn(karakaName).join(", ")} பார்வை` : ""}.` : "",
      llp ? `லக்னாதிபதி ${lagnaLord} ${llp.rashi}-இல், ${llp.house}-ஆம் இடத்தில்${stOf(lagnaLord) ? ` — ${stOf(lagnaLord)}` : ""}${[6, 8, 12].includes(llp.house) ? " (மறைவு)" : ""}${conj(llp).length ? `; ${conj(llp).join(", ")} உடன் சேர்க்கை` : ""}.` : "",
      moonP ? `சந்திரன் ${moonP.rashi}-இல், ${moonP.house}-ஆம் இடத்தில்${stOf("சந்திரன்") ? ` — ${stOf("சந்திரன்")}` : ""}${conj(moonP).length ? `; ${conj(moonP).join(", ")} உடன்` : ""}.` : "",
      `2-ஆம் இடம் (குடும்ப ஸ்தானம்) ${RASHIS[(h.lagna + 1) % 12]}${occ2.length ? ` — அதில் ${occ2.join(", ")}` : " — கிரகம் இல்லை"}; அதிபதி ${lord2}${h.placements.find((p) => p.ta === lord2) ? ` ${h.placements.find((p) => p.ta === lord2).house}-ஆம் இடத்தில்` : ""}.`,
    ].filter(Boolean);
    return {
      name: b.name || "", lagna: h.lagnaName, lagnaDeg: dms(h.lagnaFullLong || 0), lagnaNak: `${h.lagnaNakshatra || ""} ${h.lagnaPada || ""}`, lagnaIdx: h.lagna, moonRashi: h.moonRashi, nakshatra: h.nakshatra, pada: h.nakshatraPada || 1,
      planets, dashas, bhuktis, sandhi, currentDasha: cur ? { name: cur.name, start: cur.startDate, end: cur.endDate } : null, bullets, lagnaLord, moonHouse: moonP ? moonP.house : null, _R: R,
      verdict: ka ? ka.verdict : "", verdictColor: ka ? ka.verdictColor : "", summary: ka ? ka.summary : "",
      factors: ka ? (ka.factors || []).slice(0, 4).map((f) => (typeof f === "string" ? f : f.text || "")) : [],
      spouse: ka && ka.spouseProfile ? { traits: (ka.spouseProfile.traits || []).map((t) => t.trait), direction: ka.spouseProfile.direction || "", distance: ka.spouseProfile.distance || "" } : null,
      seventh: { rashi: RASHIS[(h.lagna + 6) % 12], lord, lordHouse: lp ? lp.house : null, lordRashi: lp ? lp.rashi : "", lordStatus: gb(lord) ? gb(lord).status : "", lordTier: un(lord) ? un(lord).tier : "", occupants },
      karaka: { name: karakaName, rashi: kp ? kp.rashi : "", house: kp ? kp.house : null, status: gb(karakaName) ? gb(karakaName).status : "", tier: un(karakaName) ? un(karakaName).tier : "", combust: !!(kp && kp.isCombust), retro: !!(kp && kp.isRetrograde) },
      timing: timing ? { mood: timing.mood, windows: (timing.windows || []).map((w) => ({ start: w.start, end: w.end, md: w.md, ad: w.ad })), next: timing.next || null } : null,
      kalaSarpa: kalaSarpa ? { present: !!kalaSarpa.present, type: kalaSarpa.type || "", partial: !!kalaSarpa.partial } : null,
      saniNow: sani ? { isSadeSati: !!sani.isSadeSati, phase: sani.sadeSatiPhase || "", isAshtama: !!sani.isAshtama, isArdhashtama: !!sani.isArdhashtama, isKandaka: !!sani.isKandaka, houseFromMoon: sani.houseFromMoon, rashi: sani.currentRashi } : null,
    };
  };
  const bride = each(h1, b1, "குரு");
  const groom = each(h2, b2, "சுக்கிரன்");
  const R1 = bride._R, R2 = groom._R; delete bride._R; delete groom._R;
  // மனப் பொருத்தம் (psychology.js — கட்டம் 2, 2026-12-04): இருவரின் ஆளுமை profile → சந்திர தத்துவம் × இயல்பு விளக்கம்; மதிப்பெண்/தீர்ப்பில் சேராது.
  let psych = null;
  try { psych = pairPersonality(calcPersonality(h1, R1), calcPersonality(h2, R2), { a: b1.name || "பெண்", b: b2.name || "ஆண்" }); } catch (_) { psych = null; }
  // ── ஜாதக ஒப்பீடு ──
  const cmp = computeCompare(h1, b1, h2, b2);
  const good = [], care = [];
  const dist = (d, what) => {
    if (d === 1) good.push(`இருவரின் ${what} ஒரே ராசியில் — மன இணக்கம் இயல்பாக அமையும்.`);
    else if (d === 7) good.push(`இருவரின் ${what} எதிர் ராசியில் (1–7) — ஒருவரை ஒருவர் நிறைவு செய்யும் அமைப்பு.`);
    else if ([3, 11, 5, 9, 4, 10].includes(d)) good.push(`இருவரின் ${what} ${d}–${14 - d} இடைவெளியில் — ஆதரவான இணைப்பு.`);
    else if (d === 6 || d === 8) care.push(`இருவரின் ${what} 6–8 இடைவெளியில் — கருத்து வேறுபாடுகள் வரலாம்; பேசித் தீர்க்கும் பழக்கம் தேவை.`);
    else if (d === 2 || d === 12) care.push(`இருவரின் ${what} 2–12 இடைவெளியில் — பணம்/செலவு விஷயங்களில் புரிதல் தேவை.`);
  };
  dist(cmp.moonDistance, "சந்திரன் (ராசி)");
  dist(cmp.lagnaDistance, "லக்னம்");
  const side = (list, ownerName, otherName) => {
    for (const p of list) {
      if (p.ta === "குரு" && [1, 5, 7, 9].includes(p.house)) good.push(`${taGenitive(ownerName)} குரு ${taGenitive(otherName)} ${p.house}-ஆம் வீட்டில் — பாதுகாப்பும் நல்லெண்ணமும் தரும் இணைப்பு.`);
      else if (p.ta === "சுக்கிரன்" && [1, 5, 7].includes(p.house)) good.push(`${taGenitive(ownerName)} சுக்கிரன் ${taGenitive(otherName)} ${p.house}-ஆம் வீட்டில் — அன்பும் ஈர்ப்பும் நிலைக்கும்.`);
      else if (p.ta === "சந்திரன்" && [1, 7].includes(p.house)) good.push(`${taGenitive(ownerName)} சந்திரன் ${taGenitive(otherName)} ${p.house}-ஆம் வீட்டில் — மன ஒற்றுமை.`);
      else if (p.ta === "சனி" && [1, 7, 8].includes(p.house)) care.push(`${taGenitive(ownerName)} சனி ${taGenitive(otherName)} ${p.house}-ஆம் வீட்டில் — உறவில் பொறுப்பும் தாமதமும்; பொறுமை தேவை.`);
      else if (p.ta === "செவ்வாய்" && [7, 8].includes(p.house)) care.push(`${taGenitive(ownerName)} செவ்வாய் ${taGenitive(otherName)} ${p.house}-ஆம் வீட்டில் — வாக்குவாதம் வரலாம்; சொல்லில் மென்மை தேவை.`);
      else if ((p.ta === "ராகு" || p.ta === "கேது") && p.house === 7) care.push(`${taGenitive(ownerName)} ${p.ta} ${taGenitive(otherName)} 7-ஆம் வீட்டில் — புரிதலில் குழப்பம் வரலாம்; வெளிப்படையான பேச்சு உதவும்.`);
    }
  };
  const nB = b1.name || "பெண்", nG = b2.name || "ஆண்";
  side(cmp.overlay.aInB, nB, nG);
  side(cmp.overlay.bInA, nG, nB);
  // ── 10 பொருத்தம் — "கணக்கு" நெடுவரிசை (அச்சுப் பொருத்தத் தாள் மரபு; உரிமையாளர் 2026-12-02) ──
  const ten = ctx.ten;
  const nak1 = NAKSHATRAS.indexOf(h1.nakshatra), nak2 = NAKSHATRAS.indexOf(h2.nakshatra);
  const r1 = RASHIS.indexOf(h1.moonRashi), r2 = RASHIS.indexOf(h2.moonRashi);
  const cnt = ((nak2 - nak1 + 27) % 27) + 1; const rDiff = ((r2 - r1 + 12) % 12) + 1;
  const lA = RASHI_LORD_NAME[r1], lB = RASHI_LORD_NAME[r2];
  const rel = (a, c) => GRAHA_FRIENDSHIP[a]?.friends.includes(c) ? "நட்பு" : GRAHA_FRIENDSHIP[a]?.enemies.includes(c) ? "பகை" : "சமம்";
  const VASIYA = { 0: [4, 7], 1: [3, 6], 2: [5], 3: [7, 8], 4: [9], 5: [1, 11], 6: [5, 9], 7: [3, 5], 8: [11], 9: [10], 10: [11], 11: [9] }; // engine calculate10Porutham அதே அட்டவணை
  const head = (d) => String(d || "").split(" — ")[0];
  const calcOf = {
    "தினம்": `பெண் ${h1.nakshatra} முதல் ஆண் ${h2.nakshatra} வரை எண்ணிக்கை ${cnt}; ${cnt} ÷ 9 மீதி ${cnt % 9}`,
    "கணம்": head(ten.results.find((r) => r.name === "கணம்")?.desc),
    "யோனி": head(ten.results.find((r) => r.name === "யோனி")?.desc),
    "ராசி": `பெண் ராசி ${h1.moonRashi}-இலிருந்து ஆண் ராசி ${h2.moonRashi} ${rDiff}-ஆவது`,
    "ராசியாதிபதி": `${h1.moonRashi} அதிபதி ${lA}, ${h2.moonRashi} அதிபதி ${lB}; ${lA}-க்கு ${lB} ${rel(lA, lB)}, ${lB}-க்கு ${lA} ${rel(lB, lA)}`,
    "ரஜ்ஜு": head(ten.results.find((r) => r.name === "ரஜ்ஜு")?.desc),
    "வேதை": ten.results.find((r) => r.name === "வேதை")?.ok ? "இரு நட்சத்திரங்களும் வேதை ஜோடி அல்ல" : "இரு நட்சத்திரங்களும் வேதை ஜோடி",
    "வசியம்": `${taGenitive(h1.moonRashi, { noun: true })} வசிய ராசிகள்: ${(VASIYA[r1] || []).map((i) => RASHIS[i]).join(", ") || "—"}; ${taGenitive(h2.moonRashi, { noun: true })}: ${(VASIYA[r2] || []).map((i) => RASHIS[i]).join(", ") || "—"}`,
    "மகேந்திரம்": `எண்ணிக்கை ${cnt}; 4, 7, 10, 13, 16, 19, 22, 25 நல்லவை`,
    "ஸ்திரீ தீர்க்கம்": `எண்ணிக்கை ${cnt}; 13-க்கு மேல் நல்லது`,
    "நாடி": head(ten.results.find((r) => r.name === "நாடி")?.desc),
  };
  const MEANING = { "தினம்": "ஆரோக்கியம், நலம்", "கணம்": "குணம், மனப்போக்கு ஒற்றுமை", "யோனி": "தாம்பத்ய இணக்கம்", "ராசி": "குடும்ப வளர்ச்சி, செல்வம்", "ராசியாதிபதி": "உறவினர், மனப்பாங்குப் புரிதல்", "ரஜ்ஜு": "மாங்கல்ய பலம் — மிக முக்கியம்", "வேதை": "வாழ்வில் தடையின்மை", "வசியம்": "பரஸ்பர ஈர்ப்பு", "மகேந்திரம்": "சந்ததி, குடும்ப வளர்ச்சி", "ஸ்திரீ தீர்க்கம்": "நீண்ட மங்கள வாழ்வு, செல்வம்", "நாடி": "ஆரோக்கியம், சந்ததி (வட இந்திய முறை)" };
  const tenCalc = ten.results.map((r) => ({ name: r.name, ok: r.ok, calc: calcOf[r.name] || "", meaning: MEANING[r.name] || "" }));
  // ── செவ்வாய் தோஷ விரிவு — ஒவ்வொருவருக்கும் எங்கிருந்து, தோஷ இடமா, தணிப்பு ──
  const DOSHA_H = new Set([2, 4, 7, 8, 12]);
  const cvDetail = (c, h) => { if (!c) return null; const mars = h.placements.find((p) => p.ta === "செவ்வாய்"); const row = (n) => ({ h: n, dosha: DOSHA_H.has(n), soft: n === 1 });
    return { rashi: c.marsRashi || (mars && mars.rashi) || "", fromLagna: row(c.marsHouseFromLagna), fromMoon: row(c.marsHouseFromMoon), fromVenus: row(c.marsHouseFromVenus), present: !!c.present, cancelled: !!c.cancelled, cancelReason: c.cancelReason || "", combust: !!(mars && mars.isCombust), aspectedBy: (((h === h1 ? R1 : R2) || {}).drishtiData || []).filter((d) => d.to === "செவ்வாய்").map((d) => d.from) }; };
  // ── தோஷ நிலைகள் — இருவருக்கும் பக்கம் பக்கமாக (செவ்வாய், கால சர்ப்பம், ஏழரைச் சனி இப்போது, நாடி/ரஜ்ஜு) ──
  const eff = (c) => !!(c && c.present && !c.cancelled);
  const cvT = (c) => !c ? { t: "—", tone: "mid" } : !c.present ? { t: "இல்லை", tone: "good" } : c.cancelled ? { t: "உண்டு — நிவர்த்தி", tone: "mid" } : { t: c.severityText || "உண்டு", tone: "care" };
  const ksT = (k) => !k ? { t: "—", tone: "mid" } : k.present ? { t: k.type || (k.partial ? "உண்டு (பகுதி)" : "உண்டு"), tone: "care" } : { t: "இல்லை", tone: "good" };
  const snT = (x) => !x ? { t: "—", tone: "mid" } : x.isSadeSati ? { t: `ஏழரைச் சனி — ${x.phase || ""}`.trim(), tone: "care" } : x.isAshtama ? { t: "அஷ்டமச் சனி", tone: "care" } : x.isArdhashtama ? { t: "அர்த்தாஷ்டமச் சனி", tone: "mid" } : x.isKandaka ? { t: "கண்டகச் சனி", tone: "mid" } : { t: `இல்லை (சனி ${x.houseFromMoon}-இல்)`, tone: "good" };
  const tenR = (n) => { const r = ctx.ten.results.find((x) => x.name === n); return r ? { t: r.ok ? "பொருந்தும்" : "பொருந்தாது", tone: r.ok ? "good" : "care" } : { t: "—", tone: "mid" }; };
  const doshas = [
    { name: "செவ்வாய் தோஷம்", bride: cvT(ctx.chevvai && ctx.chevvai.bride), groom: cvT(ctx.chevvai && ctx.chevvai.groom), note: ctx.chevvai ? (eff(ctx.chevvai.bride) === eff(ctx.chevvai.groom) ? "சமநிலை" : "சமநிலை இல்லை — பரிகாரம் / ஜோதிடர் ஆலோசனை") : "" },
    { name: "கால சர்ப்ப அமைப்பு", bride: ksT(bride.kalaSarpa), groom: ksT(groom.kalaSarpa), note: "" },
    { name: "ஏழரைச் சனி (இப்போது)", bride: snT(bride.saniNow), groom: snT(groom.saniNow), note: "திருமண முகூர்த்த காலத்தைத் தேர்வு செய்யும்போது கவனிக்க" },
    { name: "நாடி தோஷம்", bride: tenR("நாடி"), groom: tenR("நாடி"), note: "" },
    { name: "ரஜ்ஜு தோஷம்", bride: tenR("ரஜ்ஜு"), groom: tenR("ரஜ்ஜு"), note: "" },
    { name: "பாப சாம்யம்", bride: { t: ctx.papaSamyam ? String(ctx.papaSamyam.bridePapam) : "—", tone: "mid" }, groom: { t: ctx.papaSamyam ? String(ctx.papaSamyam.groomPapam) : "—", tone: "mid" }, note: ctx.papaSamyam ? (ctx.papaSamyam.balanced ? "சமநிலை" : "சமநிலை இல்லை") : "" },
  ];
  // கூட்டு: ஒருவரின் ≥3 கிரகங்கள் மற்றவரின் ஒரே வீட்டில்
  const stellium = (list, ownerName, otherName) => { const byH = {}; for (const p of list) (byH[p.house] = byH[p.house] || []).push(p.ta); for (const [hh, names] of Object.entries(byH)) if (names.length >= 3) { const n = Number(hh); (n === 2 || n === 7 || n === 5 || n === 11 || n === 1 ? good : care).push(`${taGenitive(ownerName)} ${names.join(", ")} — ${names.length} கிரகங்களும் ${taGenitive(otherName)} ${n}-ஆம் வீட்டில்${n === 2 ? " (குடும்பம், வாக்கு, செல்வம்) — குடும்ப ஈடுபாடு அதிகம்" : n === 7 ? " — துணை மீது கவனம் அதிகம்" : n === 8 || n === 12 || n === 6 ? " — புரிதலில் பொறுமை தேவை" : ""}.`); } };
  stellium(cmp.overlay.aInB, nB, nG); stellium(cmp.overlay.bInA, nG, nB);
  // ── இருவருக்கும் ஒரே நேரத்தில் வரும் சாதகப் புக்திகள் (≥ 60 நாள் வெட்டு) ──
  const commonBhuktis = [];
  for (const a of bride.bhuktis.filter((x) => x.fav)) for (const g of groom.bhuktis.filter((x) => x.fav)) {
    const s0 = new Date(Math.max(+new Date(a.start), +new Date(g.start))), e0 = new Date(Math.min(+new Date(a.end), +new Date(g.end)));
    if (e0 - s0 > 60 * 86400000 && e0 > civilNow()) commonBhuktis.push({ start: s0, end: e0, bride: `${a.md}–${a.name}`, groom: `${g.md}–${g.name}` });
  }
  commonBhuktis.sort((x, y) => x.start - y.start);
  // ── இருவருக்கும் சாதகமான காலம் (வெட்டும் பகுதி) ──
  const commonWindows = [];
  const w1 = bride.timing && bride.timing.mood !== "caution" ? bride.timing.windows : [];
  const w2 = groom.timing && groom.timing.mood !== "caution" ? groom.timing.windows : [];
  for (const a of w1) for (const b of w2) {
    const s = new Date(Math.max(+new Date(a.start), +new Date(b.start))), e = new Date(Math.min(+new Date(a.end), +new Date(b.end)));
    if (e - s > 45 * 86400000) commonWindows.push({ start: s, end: e, bride: `${a.md}–${a.ad}`, groom: `${b.md}–${b.ad}` });
  }
  commonWindows.sort((x, y) => x.start - y.start);
  // ── ஒரே வரித் தீர்ப்பு ──
  // விதி: மதிப்பெண் ≥7/10 + ரஜ்ஜு/நாடி பொருந்தும் + செவ்வாய் தோஷம் சமநிலை → "பொருந்தும்"; ரஜ்ஜு/நாடி ஒன்று பொருந்தாவிட்டால் அல்லது
  //       செவ்வாய்/பாப சாம்யம் சமநிலை இல்லையேல் அல்லது மதிப்பெண் 5–6 → "கவனத்துடன் பொருந்தும்"; மதிப்பெண் <5 அல்லது ரஜ்ஜு+நாடி இரண்டும்
  //       பொருந்தாவிட்டால் → "பொருத்தம் குறைவு". ஜோதிடரிடம் நேரில் என்ற குறிப்பு care/bad-இல்.
  const score = ten.totalScore, max = ten.maxScore || 10;
  const miss = (n) => ten.results.some((r) => r.name === n && !r.ok);
  const chevvaiMismatch = ctx.chevvai ? eff(ctx.chevvai.bride) !== eff(ctx.chevvai.groom) : false;
  const papaOk = ctx.papaSamyam ? ctx.papaSamyam.balanced !== false : true;
  const reasons = [];
  reasons.push(`பத்துப் பொருத்தத்தில் ${score}/${max}`);
  if (miss("ரஜ்ஜு")) reasons.push("ரஜ்ஜுப் பொருத்தம் இல்லை — மரபில் முக்கியமாகப் பார்க்கப்படும் பொருத்தம்");
  if (miss("நாடி")) reasons.push("நாடிப் பொருத்தம் இல்லை — ஆரோக்கிய/சந்ததி விஷயத்தில் கவனம்");
  if (ctx.chevvai) reasons.push(chevvaiMismatch ? "செவ்வாய் தோஷம் ஒருவருக்கு மட்டும் — சமநிலை இல்லை" : eff(ctx.chevvai.bride) ? "இருவருக்கும் செவ்வாய் தோஷம் — சமநிலை" : "செவ்வாய் தோஷம் இருவருக்கும் தடை இல்லை");
  if (ctx.papaSamyam) reasons.push(papaOk ? "பாப சாம்யம் — சமநிலை" : "பாப சாம்யம் — சமநிலை இல்லை");
  if (ctx.dashaCompat && !ctx.dashaCompat.ok && !ctx.dashaCompat.neutral) reasons.push("நடப்பு தசாதிபதிகள் பகை நிலை");
  if (bride.verdictColor === "#cc1a1a" && groom.verdictColor === "#cc1a1a") reasons.push("இருவரின் ஜாதகத்திலும் திருமண வீட்டுக்குக் கவனம் தேவை");
  let tone = "good";
  const critical = (miss("ரஜ்ஜு") ? 1 : 0) + (miss("நாடி") ? 1 : 0);
  if (score < 5 || critical === 2) tone = "bad";
  else if (score < 7 || critical === 1 || chevvaiMismatch || !papaOk) tone = "care";
  // ஒரே இறுதிச் சொல் (2026-12-02 — உரிமையாளர்: "7/11 என்றால் சிறப்பா, கவனமா, இல்லையா — ஏதாயினும் ஒன்று தானே"): மதிப்பெண்ணின் தனிப் பட்டப் பெயர் (நல்ல/நடுத்தர) திரையில் எங்கும் இல்லை; இந்த label மட்டும்.
  const label = tone === "good" ? (score >= 9 ? "சிறப்பான பொருத்தம்" : "நல்ல பொருத்தம்") : tone === "care" ? "கவனத்துடன் பொருந்தும்" : "பொருத்தம் குறைவு";
  const advice = tone === "good" ? "இந்தப் பொருத்தம் மரபு விதிகளின்படி நன்றாக அமைகிறது. முகூர்த்த நாள் பார்த்து முன்னேறலாம்."
    : tone === "care" ? "பெரும்பாலானவை பொருந்துகின்றன; கவனம் தேவைப்படும் இடங்களை ஜோதிடரிடம் நேரில் இரு ஜாதகத்தையும் காட்டி உறுதி செய்த பின் முடிவெடுப்பது நல்லது."
    : "முக்கியப் பொருத்தங்கள் குறைவாக உள்ளன. அவசரப்பட வேண்டாம் — அனுபவமுள்ள ஜோதிடரிடம் இரு ஜாதகத்தையும் நேரில் காட்டி ஆலோசிக்கவும்.";
  const notes = [];
  if (!ctx.geo.bride || !ctx.geo.groom) notes.push("பிறந்த இடம் இல்லாதவருக்குச் சென்னை இடத்தில் லக்னம் கணக்கிடப்பட்டது — தோஷ/7-ஆம் வீட்டுப் பகுதிகள் தோராயம்.");
  if (!ctx.timeGiven.bride || !ctx.timeGiven.groom) notes.push("பிறந்த நேரம் இல்லாதவருக்கு காலை 6 மணி எனக் கொள்ளப்பட்டது — நட்சத்திரம் எல்லையில் இருந்தால் மாறலாம்; லக்னம் சார்ந்த பகுதிகள் தோராயம்.");
  // ── ஒரு பத்தி சுருக்கம் + சாதகம்/கவனம் இரு பட்டியல் ──
  const okNames = ten.results.filter((r) => r.ok).map((r) => r.name), badNames = ten.results.filter((r) => !r.ok).map((r) => r.name);
  const intro = `தமிழ் முறைப் பத்துப் பொருத்தத்தில் ${okNames.filter((n) => n !== "நாடி").length} பொருந்துகின்றன, ${badNames.filter((n) => n !== "நாடி").length} பொருந்தவில்லை. ${!miss("ரஜ்ஜு") && !miss("வேதை") ? "முக்கியமாகக் கருதப்படும் ரஜ்ஜுவும் வேதையும் சரியாக உள்ளன." : miss("ரஜ்ஜு") ? "முக்கியமான ரஜ்ஜுப் பொருத்தம் இல்லை — கவனம் தேவை." : "வேதை உள்ளது — கவனம் தேவை."}${badNames.length ? ` பொருந்தாதவை: ${badNames.join(", ")}.` : ""}${ctx.chevvai ? ` செவ்வாய் தோஷம்: ${nB} — ${eff(ctx.chevvai.bride) ? "உண்டு" : ctx.chevvai.bride && ctx.chevvai.bride.present ? "அமைப்பு உண்டு, நிவர்த்தி" : "இல்லை"}; ${nG} — ${eff(ctx.chevvai.groom) ? "உண்டு" : ctx.chevvai.groom && ctx.chevvai.groom.present ? "அமைப்பு உண்டு, நிவர்த்தி" : "இல்லை"}.` : ""}`;
  const summary = {
    // 2026-12-04 (இணைப்பு ஆடிட்): எண்ணிக்கை பத்தில் (நாடி தவிர்த்து) — பெயர்ப் பட்டியலும் அதே பத்திலிருந்து; நாடி தனி வரி (முன்பு "பத்தில் 6" என்று 7 பெயர்)
    good: [ `பத்தில் ${okNames.filter((n) => n !== "நாடி").length} பொருத்தங்கள்${okNames.some((n) => n !== "நாடி") ? ` (${okNames.filter((n) => n !== "நாடி").join(", ")})` : ""}`, ...(okNames.includes("நாடி") ? ["நாடிப் பொருத்தம் உண்டு"] : []), ...good.slice(0, 3), ...(commonBhuktis.length ? [`${fmtMYs(commonBhuktis[0].start)} — ${fmtMYs(commonBhuktis[0].end)} இருவருக்கும் சாதகப் புக்தி இணைவு`] : []) ],
    care: [ ...(badNames.length ? [`${badNames.join(", ")} பொருந்தவில்லை`] : []), ...(chevvaiMismatch ? ["செவ்வாய் தோஷ சமநிலை முழுமையாக இல்லை"] : []), ...(!papaOk ? ["பாப சாம்யம் சமநிலை இல்லை"] : []), ...care.slice(0, 3) ],
  };
  return { bride, groom, doshas, tenCalc, intro, summary, chevvaiDetail: { bride: cvDetail(ctx.chevvai && ctx.chevvai.bride, h1), groom: cvDetail(ctx.chevvai && ctx.chevvai.groom, h2) }, commonBhuktis: commonBhuktis.slice(0, 4), compare: { good: good.slice(0, 5), care: care.slice(0, 5), moonDistance: cmp.moonDistance, lagnaDistance: cmp.lagnaDistance }, commonWindows: commonWindows.slice(0, 3), verdict: { label, tone, score, max, reasons, advice }, notes, psych };
}

// ═══════════════════════════════════════════════════════════════════
// 12 ராசி பலன் — பிறப்பு விவரம் தேவையில்லை; ராசி (சந்திர ராசி) அடிப்படையில்
// அன்றைய கோசாரம், குரு/சனி பெயர்ச்சி நிலை, பரிகாரம், அதிர்ஷ்ட எண்கள்.
// ═══════════════════════════════════════════════════════════════════
export function computeRasiPalan(rashiIdx, targetDateISO, lat = 13.0827, lon = 80.2707, ayanamsaKey = "lahiri") {
  useZone(null);
  const targetDate = targetDateISO ? new Date(targetDateISO + "T06:00:00") : null;
  const today = getTodayTranist(lat, lon, targetDate, ayanamsaKey);
  const g = calculateGochara(rashiIdx, today.placements);
  const weekday = today.dateObj.getDay();
  // நாளின் திதி/நட்சத்திரம்/யோகம்/கரணம் = உதய காலம் (தினப்பலன், முகப்பு, நாட்காட்டியின் அதே மதிப்பு); கோசாரம் மட்டும் கேட்ட கணத்தில்.
  try {
    const sr = calcSunriseSunset(today.dateObj, lat, lon, 5.5).sunrise; const d = today.dateObj; const p2 = (n) => String(n).padStart(2, "0");
    const hs = generateHoroscope(`${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, `${p2(sr.h)}:${p2(sr.m)}`, lat, lon, true, ayanamsaKey);
    today.tithi = hs.tithi; today.paksham = hs.paksham; today.nakshatra = hs.nakshatra; today.yogam = hs.yogam; today.karanam = hs.karanam;
  } catch (_) { /* உதயக் கணக்கு இல்லையெனில் கேட்ட கணத்தின் மதிப்பு */ }
  const todayNakIdx = NAKSHATRAS.indexOf(today.nakshatra);
  const remedy = getPersonalizedRemedy(rashiIdx, weekday, g.isChandrashtama, today.tithi);
  const sat = today.placements.find((p) => p.ta === "சனி");
  const jup = today.placements.find((p) => p.ta === "குரு");
  const satRashi = sat ? RASHIS.indexOf(sat.rashi) : -1;
  const sadeSati = sat ? calcSadeSati(rashiIdx, satRashi) : null;
  const guruPeyarchi = jup ? calcGuruPeyarchi(rashiIdx, RASHIS.indexOf(jup.rashi)) : null;
  const saniHouse = sat ? ((satRashi - rashiIdx + 12) % 12) + 1 : null;
  const saniTransit = saniHouse ? { houseFromMoon: saniHouse, rashi: sat.rashi, ...(SANI_TRANSIT_EFFECTS[saniHouse] || {}) } : null;
  const _moonT = today.placements.find((p) => p.ta === "சந்திரன்");
  const pk = todayNakIdx >= 0 ? checkPanchaka(todayNakIdx, weekday, _moonT ? (_moonT.fullLongExact ?? _moonT.fullLong) : null) : null;
  return deepSoften({
    rashi: RASHIS[rashiIdx],
    date: { dateStr: today.dateStr, dayName: today.dayName, dateObj: today.dateObj },
    panchang: { tithi: today.tithi, paksham: today.paksham, nakshatra: today.nakshatra, yogam: today.yogam, karanam: today.karanam, moonRashi: today.moonRashi },
    gochara: {
      overallMood: g.overallMood, isChandrashtama: !!g.isChandrashtama, goodCount: g.goodCount, badCount: g.badCount,
      results: g.results.map((r) => ({ ta: r.ta, symbol: r.symbol, rashi: r.rashi, houseFromMoon: r.houseFromMoon, effect: r.effect, isRetrograde: !!r.isRetrograde })),
    },
    remedy, sadeSati, guruPeyarchi, saniTransit,
    panchaka: pk && pk.active ? pk : null,
    luckyNums: calcDailyLuckyNumbers(rashiIdx, today.tithi, todayNakIdx >= 0 ? todayNakIdx : 0, weekday),
  });
}

// ═══════════════════════════════════════════════════════════════════
// மாத சுப நாட்கள் — ஒவ்வொரு நாளுக்கும் பொது முகூர்த்த மதிப்பு (கிழமை + திதி +
// நட்சத்திரம் + யோகம்). ஜென்ம நட்சத்திரம்/ராசி கொடுத்தால் தாரா பலம், சந்திராஷ்டமம்.
// ═══════════════════════════════════════════════════════════════════
export function computeMonthMuhurta(year, month, lat = 13.0827, lon = 80.2707, birthNakIdx = null, birthMoonRashi = null, tzAt = null) {
  useZone(null);
  // tzAt(நாள்) = அந்த இடத்தின் நேர மண்டல offset (வெளிநாட்டு இடம் — பகல் சேமிப்பு நேரம் உட்பட); இல்லையேல் IST.
  // இடமும் கடிகாரமும் ஒரே மண்டலமாக இருக்க வேண்டும் — இல்லையெனில் உதயம்/பிரம்ம முகூர்த்தம்/சந்திரோதயம் தவறான மணியில் வரும்.
  const tzOf = (d) => { const v = typeof tzAt === "function" ? tzAt(d) : null; return Number.isFinite(v) && v >= -12 && v <= 14 ? v : 5.5; };
  const days = new Date(year, month + 1, 0).getDate();
  const tamil = tamilDatesForMonth(year, month); // சென்னை வழக்கு — civil தமிழ்த் தேதி
  const out = [];
  for (let d = 1; d <= days; d++) {
    const dt = new Date(year, month, d, 6, 0, 0);
    const tzD = tzOf(d); setEngineTimezone(tzD);
    const m = calcMuhurtha(dt, birthNakIdx, lat, lon);
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    // உதய காலம் (calcMuhurtha-வின் அதே கணம்) — கரணம்/சந்திர ராசி/பஞ்சகம் எல்லாம் ஒரே நிலைப் படத்திலிருந்து (2026-12-04)
    let srHM = "06:00";
    try { const s0 = calcSunriseSunset(dt, lat, lon, tzD).sunrise; if (s0 && Number.isFinite(s0.h)) srHM = `${String(s0.h).padStart(2, "0")}:${String(s0.m).padStart(2, "0")}`; } catch (_) { /* 06:00 */ }
    const h = generateHoroscope(iso, srHM, lat, lon, true);
    // சந்திர ராசி / சந்திராஷ்டமம் = 06:00 நிலை — வார/மாத கோசாரம், ராசி பலன், தினப்பலன் (தேர்ந்த நாள்) பயன்படுத்தும் அதே கணம்
    const moonRashiIdx = RASHIS.indexOf(srHM === "06:00" ? h.moonRashi : generateHoroscope(iso, "06:00", lat, lon, true).moonRashi);
    const tara = birthNakIdx != null && m.nakIdx >= 0 ? calcTaraBala(birthNakIdx, m.nakIdx) : null;
    const _mT = h.placements.find((p) => p.ta === "சந்திரன்");
    const pk = m.nakIdx >= 0 ? checkPanchaka(m.nakIdx, dt.getDay(), _mT ? (_mT.fullLongExact ?? _mT.fullLong) : null) : null;
    let extra = {};
    try { const srs = calcSunriseSunset(dt, lat, lon, tzD); extra = { brahma: brahmaMuhurtham(srs.sunrise), ...moonRiseSet(dt, lat, lon, "lahiri", tzD) }; } catch (_) { extra = {}; }
    // நிகழ்வு வாரியான பொருத்தம் (2026-12-02; worker/src/muhurta-activities.js — Raman + Kalaprakasika)
    let fit = null;
    try {
      const tm = tamil[d - 1] || null;
      fit = activityFit({ nakIdx: m.nakIdx, nakshatra: NAKSHATRAS[m.nakIdx] || "", tithiIdx: m.tithiIdx, tithiName: m.tithiName, weekday: dt.getDay(), karanam: h.karanam || "",
        tamilMonthIdx: tm && typeof tm.monthIdx === "number" ? tm.monthIdx : null, panchaka: !!(pk && pk.active),
        chandrashtama: birthMoonRashi != null && moonRashiIdx >= 0 ? (((moonRashiIdx - birthMoonRashi + 12) % 12) + 1) === 8 : false, taraMood: tara ? tara.mood : null });
    } catch (_) { fit = null; }
    out.push({
      ...extra, fit,
      d, score: m.score, verdict: m.verdict, vaaram: m.vaaram, tithiName: m.tithiName, tithiIdx: m.tithiIdx,
      paksham: m.tithiIdx <= 15 ? "வளர்பிறை" : "தேய்பிறை",
      nakIdx: m.nakIdx, nakshatra: NAKSHATRAS[m.nakIdx] || "", yogam: m.yogam, isYogaBad: !!m.isYogaBad,
      moonRashi: RASHIS[moonRashiIdx] || h.moonRashi, tamil: tamil[d - 1] || null,
      tara, chandrashtama: birthMoonRashi != null && moonRashiIdx >= 0 ? (((moonRashiIdx - birthMoonRashi + 12) % 12) + 1) === 8 : false,
      panchaka: pk && pk.active ? pk.name : null,
    });
  }
  setEngineTimezone(5.5);
  return out;
}

// ═══════════════════════════════════════════════════════════════════
// மாற்று தசை முறைகள் — யோகினி, அஷ்டோத்தரி (ஜோதிடர்களுக்கு ஒப்பீட்டுக்கு)
// ═══════════════════════════════════════════════════════════════════
export function computeAltDashas(h, birth) {
  useZone(birth);
  const [dY, dM, dD] = birth.dobISO.split("-").map(Number);
  const [dH, dMin, dSec] = (birth.time24 || "06:00").split(":").map(Number);
  const moonP = h.placements.find((p) => p.ta === "சந்திரன்");
  const moonLong = moonP ? (moonP.fullLongExact ?? moonP.fullLong ?? moonP.rashiIdx * 30 + (moonP.degExact ?? moonP.degree ?? 0)) : 0;
  const birthDate = new Date(dY, dM - 1, dD, Number.isFinite(dH) ? dH : 6, Number.isFinite(dMin) ? dMin : 0, Number.isFinite(dSec) ? dSec : 0);
  const slim = (r) => r && r.dashas ? { system: r.system, dashas: r.dashas.map((d) => ({ name: d.name, planet: d.planet || d.name, years: d.years, startDate: d.startDate, endDate: d.endDate, isCurrent: !!d.isCurrent })) } : null;
  // காலசக்கரம்: ராசி தசை — dashas + deha/jiva/paramayus/gati, antardashas slimmed the same way
  const kc = calculateKalachakraDasha(moonLong, birthDate);
  // பாத எல்லை தூரம் (நிமிடம்): அருகில் இருந்தால் UI ஒரு வரிக் குறிப்பு காட்டும் (வரிசையே மாறும்)
  let padaMargin = null;
  try {
    const sc = calcTimeSensitivityScan(birth.dobISO, birth.time24, birth.lat, birth.lon, birth.ayanamsaKey, birth.tzOffset);
    const pf = sc.factors.find((f) => f.key === "pada");
    padaMargin = pf ? { before: pf.before, after: pf.after, minutes: sc.padaMarginMinutes } : null;
  } catch (_) { padaMargin = null; }
  const kalachakra = {
    system: kc.system, group: kc.group, groupTa: kc.groupTa, chakra: kc.chakra, nakshatra: kc.nakshatra, pada: kc.pada, padaMargin,
    paramayus: kc.paramayus, deha: kc.deha, jiva: kc.jiva, sequence: kc.sequence,
    dashas: kc.dashas.map((d) => ({ name: d.name, planet: d.planet, rashiIdx: d.rashiIdx, years: d.years, startDate: d.startDate, endDate: d.endDate, isCurrent: !!d.isCurrent, gati: d.gati,
      antardashas: (d.antardashas || []).map((a) => ({ name: a.name, rashiIdx: a.rashiIdx, years: a.years, startDate: a.startDate, endDate: a.endDate, isCurrent: !!a.isCurrent })) })),
  };
  // பராசர சர தசை (ராசி தசை; நரசிம்ம ராவ் முறை) — ராசி சக்கரத்தில்
  let parachara = null;
  try {
    const pc = calcParasaraCharaDasha(h.placements, h.lagna, birthDate);
    // மூலக் கட்டுரை 12 தசைகளை மட்டும் வரையறுக்கிறது (இரண்டாம் சுழற்சிக்கு விதி இல்லை) — அவை முடிந்திருந்தால்
    // ஊகித்த நடப்புத் தசை காட்டாமல் `ended` (கடைசித் தசையின் முடிவு நாள்) மட்டும்.
    const pcLast = pc.dashas[pc.dashas.length - 1];
    parachara = { system: pc.system, seed: pc.seed, direction: pc.direction, ended: pcLast && civilNow() >= pcLast.endDate ? pcLast.endDate : null,
      dashas: pc.dashas.map((d) => ({ name: d.rashi, planet: d.lord, rashiIdx: d.rashiIdx, years: d.years, startDate: d.startDate, endDate: d.endDate, isCurrent: !!d.isCurrent, antardashas: [] })) };
  } catch (_) { parachara = null; }
  // நாராயண தசை (Rath) — ராசி தசை; அந்தர தசைகளுடன்
  let narayana = null;
  try {
    const nd = calculateNarayanaDasha(h.placements, h.lagna, birthDate);
    narayana = { system: nd.system, start: nd.start, direction: nd.direction,
      // 0 ஆண்டு வரிசைகள் (நீச அதிபதி 1−1, இரண்டாம் சுழற்சி 12−12) காலமே இல்லாதவை — பட்டியலில் காட்டுவதில்லை
      dashas: nd.dashas.filter((d) => d.years > 0).map((d) => ({ name: d.name, planet: d.planet, rashiIdx: d.rashiIdx, years: d.years, cycle: d.cycle, startDate: d.startDate, endDate: d.endDate, isCurrent: !!d.isCurrent,
        antardashas: d.antardashas.map((x) => ({ name: x.name, rashiIdx: x.rashiIdx, startDate: x.startDate, endDate: x.endDate, isCurrent: !!x.isCurrent })) })) };
  } catch (_) { narayana = null; }
  // அஷ்டோத்தரி பொருந்துமா (BPHS 47.1–2): ராகு லக்னாதிபதியிலிருந்து கேந்திரம்/திரிகோணத்தில், லக்னத்தில் அல்ல — 2026-12-01 audit
  const ashtottariApplicable = (() => { try {
    const rahu = h.placements.find((p) => p.ta === "ராகு"); const ll = h.placements.find((p) => p.ta === RASHI_LORD_NAME[h.lagna]); if (!rahu || !ll) return null;
    const fromLord = ((rahu.rashiIdx - ll.rashiIdx + 12) % 12) + 1; const fromLagna = ((rahu.rashiIdx - h.lagna + 12) % 12) + 1;
    return [1, 4, 7, 10, 5, 9].includes(fromLord) && fromLagna !== 1;
  } catch (_) { return null; } })();
  const ashtottari = { ...slim(calculateAshtottariDasha(moonLong, birthDate)), applicable: ashtottariApplicable };
  return { yogini: slim(calculateYoginiDasha(moonLong, birthDate)), ashtottari, kalachakra, parachara, narayana };
}

// ═══════════════════════════════════════════════════════════════════
// ராசி பலன் — வாரம் / மாதம் / ஆண்டு. எழுதிய கட்டுரை அல்ல: அந்தக் காலத்தின் உண்மையான
// கிரக நகர்வை (கோசாரம்) ராசியிலிருந்து எண்ணிக் கணக்கிட்டது.
// ═══════════════════════════════════════════════════════════════════
const istToday = () => { const t = new Date(Date.now() + 5.5 * 3600 * 1000); return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() }; };
const isoYMD = (y, m, d) => { const x = new Date(Date.UTC(y, m, d)); return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}-${String(x.getUTCDate()).padStart(2, "0")}`; };
const houseFrom = (rashiIdx, planetRashiIdx) => ((planetRashiIdx - rashiIdx + 12) % 12) + 1;

export function computeRasiPeriod(rashiIdx, period, lat = 13.0827, lon = 80.2707, ayanamsaKey = "lahiri") {
  useZone(null);
  const { y, m, d } = istToday();
  const snap = (iso) => {
    const t = getTodayTranist(lat, lon, new Date(iso + "T06:00:00"), ayanamsaKey);
    const g = calculateGochara(rashiIdx, t.placements);
    return { t, g };
  };
  const planetRow = (r) => ({ ta: r.ta, rashi: r.rashi, house: r.houseFromMoon, effect: r.effect, theme: HOUSE_THEMES[r.houseFromMoon]?.theme || "" });

  if (period === "year") {
    // மெதுவான கிரகங்கள் — ஆண்டு முழுவதும் 2 நாள் இடைவெளியில்; ராசி மாறும் நாளைத் துல்லியமாகத் தேடு
    const SLOW = ["குரு", "சனி", "ராகு", "கேது"];
    const rashiOn = (iso) => { const t = getTodayTranist(lat, lon, new Date(iso + "T06:00:00"), ayanamsaKey); const o = {}; for (const p of t.placements) if (SLOW.includes(p.ta)) o[p.ta] = RASHIS.indexOf(p.rashi); return o; };
    const segs = {}; for (const p of SLOW) segs[p] = [];
    let prev = rashiOn(isoYMD(y, 0, 1));
    for (const p of SLOW) segs[p].push({ rashiIdx: prev[p], from: isoYMD(y, 0, 1) });
    const lastDay = Math.round((Date.UTC(y, 11, 31) - Date.UTC(y, 0, 1)) / 86400000);
    for (let i = 2; i <= lastDay + 1; i += 2) {
      const k = Math.min(i, lastDay);
      const cur = rashiOn(isoYMD(y, 0, 1 + k));
      for (const p of SLOW) {
        if (cur[p] !== prev[p]) {
          // மாற்றம் k-1 அல்லது k நாளில் — முந்தைய நாளைச் சோதி
          const mid = rashiOn(isoYMD(y, 0, k));
          const changeDay = mid[p] !== prev[p] ? k - 1 : k;
          // changeDay = 06:00 நிலை முதலில் புதிய ராசியில் உள்ள நாள்; உண்மையான பெயர்ச்சி அதற்கு முந்தைய 24 மணிக்குள் — அந்த நாளே தொடக்கம் (2026-12-04)
          const hi6 = new Date(y, 0, 1 + changeDay, 6, 0, 0).getTime();
          const t = rashiIngressAt(p, hi6 - 86400000, hi6, lat, lon, ayanamsaKey);
          const inYear = t.getFullYear() === y;
          const iso = inYear ? isoYMD(y, t.getMonth(), t.getDate()) : isoYMD(y, 0, 1);
          if (!inYear) { segs[p][segs[p].length - 1] = { rashiIdx: cur[p], from: iso }; continue; }
          segs[p][segs[p].length - 1].to = isoYMD(y, t.getMonth(), t.getDate() - 1);
          segs[p].push({ rashiIdx: cur[p], from: iso });
        }
      }
      prev = cur;
    }
    const slow = [];
    for (const p of SLOW) for (const sg of segs[p]) {
      const house = houseFrom(rashiIdx, sg.rashiIdx);
      const table = p === "குரு" ? GURU_TRANSIT_EFFECTS : p === "சனி" ? SANI_TRANSIT_EFFECTS : null;
      const good = table ? table[house]?.effect === "சுபம்" : [3, 6, 11].includes(house);
      slow.push({ ta: p, rashi: RASHIS[sg.rashiIdx], house, from: sg.from, to: sg.to || isoYMD(y, 11, 31), effect: good ? "good" : "bad",
        desc: table ? (table[house]?.desc || "") : "", theme: HOUSE_THEMES[house]?.theme || "",
        sadeSati: p === "சனி" ? calcSadeSati(rashiIdx, sg.rashiIdx) : null });
    }
    slow.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
    return { rashi: RASHIS[rashiIdx], period, year: y, slow };
  }

  // வாரம் (7 நாள்) / மாதம் (30 நாள்) — இன்றிலிருந்து
  const span = period === "month" ? 30 : 7;
  const days = [], ingresses = [];
  let prevRashi = null, first = null;
  for (let i = 0; i < span; i++) {
    const iso = isoYMD(y, m, d + i);
    const { t, g } = snap(iso);
    if (i === 0) first = g;
    const moon = g.results.find((r) => r.ta === "சந்திரன்");
    days.push({ iso, dayName: t.dayName, mood: g.overallMood, chandrashtama: !!g.isChandrashtama, moonRashi: moon?.rashi || "", moonHouse: moon?.houseFromMoon || null });
    const cur = {}; for (const r of g.results) cur[r.ta] = r.rashi;
    if (prevRashi) for (const r of g.results) {
      if (r.ta !== "சந்திரன்" && prevRashi[r.ta] !== r.rashi) {
        const hi6 = new Date(iso + "T06:00:00").getTime();
        const t = rashiIngressAt(r.ta, hi6 - 86400000, hi6, lat, lon, ayanamsaKey);
        ingresses.push({ iso: isoYMD(t.getFullYear(), t.getMonth(), t.getDate()), ...planetRow(r) });
      }
    }
    prevRashi = cur;
  }
  const counts = { good: 0, neutral: 0, caution: 0 };
  for (const x of days) counts[x.mood] = (counts[x.mood] || 0) + 1;
  return {
    rashi: RASHIS[rashiIdx], period, from: days[0].iso, to: days[days.length - 1].iso, days, counts,
    bestDays: days.filter((x) => x.mood === "good" && !x.chandrashtama).map((x) => x.iso),
    chandrashtama: days.filter((x) => x.chandrashtama).map((x) => x.iso),
    planets: first.results.filter((r) => r.ta !== "சந்திரன்").map(planetRow),
    ingresses,
  };
}

// நவகிரக வழிபாட்டுக் குறிப்புகள் — engine-இன் பரிகார அட்டவணை (ரத்தினம், மந்திரம், கோயில், தானம்…)
export function navagrahaReference() {
  return {
    planets: Object.entries(PLANET_REMEDIES).map(([ta, r]) => ({ ta, gem: r.gem, metal: r.metal, mantra: r.mantra, mantraCount: r.mantraCount,
      temple: r.temple, day: r.day, color: r.color, food: r.food, donate: r.donate, flower: r.flower, direction: r.direction })),
    weekdays: [0, 1, 2, 3, 4, 5, 6].map((i) => DAY_REMEDIES[i] || null),
  };
}

// ═══════════════════════════════════════════════════════════════════
// ஆண்டுப் பலன் அறிக்கை (2026-12-02; கட்டணப் பொருள் `yearly`) — ஒரே அழைப்பில்:
//   வர்ஷபலன் (அந்த ஆண்டின் சூரிய மீள் கணம்: வர்ஷ லக்னம், முந்தா, 9 கிரக வீடு) + 12 மாதங்களின் பிறப்பு-சார்ந்த கோசாரம் (calcPeriodForecast month ×12:
//   ராசி மாற்றங்கள், தாரா நல்ல/கவன நாட்கள், சந்திராஷ்டமம், தசை/புக்தி) + ஒவ்வொரு மாதத் தொடக்கத்திலும் ஏழரைச் சனி / குரு பெயர்ச்சி நிலை.
//   புதிய ஜோதிட விதி இல்லை — இருக்கும் engine மதிப்புகளின் தொகுப்பு. ≈12×75 ms.
// ═══════════════════════════════════════════════════════════════════
// ஆண்டுக் காலவரிசை (2026-12-03 — போட்டி ஒப்பீடு "year at a glance"): இந்த மாதத்திலிருந்து 12 மாதம் —
//   ஒவ்வொரு மாதத்துக்கும் தசை/புக்தி, ஏழரைச் சனி நிலை, குரு கோசாரம் (சந்திரனிலிருந்து); தசை/புக்தி மாற்ற நாட்கள்,
//   குரு/சனி/ராகு ராசி மாற்ற நாட்கள் (நாள் வாரியான scan — நாள் துல்லியம்), ஏழரைச் சனி கட்ட மாற்றம். புதிய விதி இல்லை —
//   calculateDasha / calcSadeSati / calcGuruPeyarchi மதிப்புகளின் காலவரிசை மட்டும். இலவசக் கருவி.
export function computeYearTimeline(h, birth, startISO = null) {
  useZone(birth);
  const now = civilNow();
  const sm = /^(\d{4})-(\d{2})/.exec(startISO || "");
  const start = sm ? new Date(Number(sm[1]), Number(sm[2]) - 1, 1) : new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(start.getFullYear() + 1, start.getMonth(), 0);
  const endX = new Date(start.getFullYear() + 1, start.getMonth(), 1); // கடைசி நாளின் இறுதி வரை (அன்று தொடங்கும் புக்தி விடுபடாமல்)
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const bmRaw = RASHIS.indexOf(h.moonRashi), birthMoon = bmRaw >= 0 ? bmRaw : 0;
  const inRange = (d) => d instanceof Date && d >= start && d < endX;
  const events = [];
  // தசை / புக்தி
  const dd = computeDasha(h, birth);
  const dashaAt = (d) => { const md = dd.dashas.find((x) => d >= x.startDate && d < x.endDate); const ad = md ? (md.antardashas || []).find((x) => d >= x.startDate && d < x.endDate) : null; return { md: md ? md.name : null, ad: ad ? ad.name : null, mdEnd: md ? md.endDate : null, adEnd: ad ? ad.endDate : null }; };
  for (const md of dd.dashas) {
    if (inRange(md.startDate)) events.push({ date: md.startDate, kind: "dasha", tone: "info", text: `${md.name} மகா தசை தொடக்கம் (${md.years} ஆண்டு)` });
    for (const ad of md.antardashas || []) if (inRange(ad.startDate) && !(ad.startDate.getTime() === md.startDate.getTime())) events.push({ date: ad.startDate, kind: "bhukti", tone: "info", text: `${md.name} தசை · ${ad.name} புக்தி தொடக்கம்` });
  }
  // குரு / சனி / ராகு ராசி மாற்றம் — நாள் வாரியான scan (06:00)
  const SLOW = ["குரு", "சனி", "ராகு", "கேது"];
  const posAt = (d) => { const hs = generateHoroscope(iso(d), "06:00", birth.lat, birth.lon, true, birth.ayanamsaKey, birth.tzOffset); const o = {}; for (const p of hs.placements) if (SLOW.includes(p.ta)) o[p.ta] = p.rashiIdx; return o; };
  let prev = posAt(new Date(start.getFullYear(), start.getMonth(), 0)); // முந்தைய நாள் 06:00 — முதல் நாளின் விடியற்காலைப் பெயர்ச்சியும் பிடிபடும்
  const satPhase = (ri) => calcSadeSati(birthMoon, ri);
  let prevPhase = satPhase(prev["சனி"]).phase;
  // நிலைப் படம் ஒவ்வொரு நாளும் 06:00; மாற்றம் கண்டால் உண்மையான பெயர்ச்சிக் கணத்தை நிமிடத்துக்குத் தேடி அந்த நாளைக் குறி (2026-12-04).
  const at6 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 6, 0, 0).getTime();
  const dayOf = (t) => new Date(t.getFullYear(), t.getMonth(), t.getDate());
  let satDay = null;
  for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= endX; d.setDate(d.getDate() + 1)) {
    const cur = posAt(d);
    satDay = null;
    for (const p of SLOW) {
      if (cur[p] !== prev[p]) {
        const when = dayOf(rashiIngressAt(p, at6(d) - 86400000, at6(d), birth.lat, birth.lon, birth.ayanamsaKey));
        if (p === "சனி") satDay = when;
        if (!inRange(when)) continue;
        const hFromMoon = ((cur[p] - birthMoon + 12) % 12) + 1;
        let tone = "neutral", note = "";
        if (p === "குரு") { const g = calcGuruPeyarchi(birthMoon, cur[p]); tone = g.mood === "good" ? "good" : "caution"; note = g.desc || ""; }
        // சனி/ராகு/கேது நிறம் = தினப்பலன், ராசி பலன் பயன்படுத்தும் அதே கோசார விதி (3, 6, 11 சுபம்)
        else if (p === "சனி") { const ss = satPhase(cur[p]); tone = (SANI_TRANSIT_EFFECTS[hFromMoon] || {}).effect === "சுபம்" ? "good" : "caution"; note = ss.active ? ss.phase : "ஏழரைச் சனி இல்லை"; }
        else { tone = [3, 6, 11].includes(hFromMoon) ? "good" : "caution"; }
        events.push({ date: when, kind: "transit", planet: p, tone, text: `${p} பெயர்ச்சி — ${RASHIS[prev[p]]} → ${RASHIS[cur[p]]} (உங்கள் ராசிக்கு ${hFromMoon}ஆம் இடம்)${note ? ` · ${note}` : ""}` });
      }
    }
    const phNow = satPhase(cur["சனி"]), ph = phNow.phase;
    // முடிவது எது என்பதை அதன் பெயரிலேயே: ஏழரைச் சனி (12, 1, 2) முடிந்தால் மட்டும் "ஏழரைச் சனி நிறைவு"; அஷ்டம/அர்த்தாஷ்டம/கண்டகச் சனி அதன் பெயரில்
    if (ph !== prevPhase) { const when = satDay || new Date(d); const was = satPhase(prev["சனி"]);
      if (inRange(when)) events.push({ date: when, kind: "sadesati", tone: phNow.active ? "caution" : "good", text: phNow.active ? `${ph} தொடக்கம்` : `${was.isEzharai ? "ஏழரைச் சனி" : was.phase} நிறைவு` }); prevPhase = ph; }
    prev = cur;
  }
  events.sort((a, b) => a.date - b.date);
  // 12 மாதங்கள்
  const months = [];
  for (let i = 0; i < 12; i++) {
    const ms = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const mid = new Date(ms.getFullYear(), ms.getMonth(), 15, 6, 0, 0);
    const pos = posAt(mid);
    const ss = satPhase(pos["சனி"]), g = calcGuruPeyarchi(birthMoon, pos["குரு"]);
    const da = dashaAt(mid);
    const tone = ss.active && ss.isEzharai ? "caution" : g.mood === "good" && !ss.active ? "good" : "neutral";
    months.push({ month: ms.getMonth() + 1, year: ms.getFullYear(), startISO: iso(ms), md: da.md, ad: da.ad, sadeSati: ss.active ? ss.phase : null, ezharai: !!ss.isEzharai, guru: { rashi: RASHIS[pos["குரு"]], mood: g.mood }, sani: RASHIS[pos["சனி"]], saniHouse: ((pos["சனி"] - birthMoon + 12) % 12) + 1, tone,
      events: events.filter((e) => e.date.getFullYear() === ms.getFullYear() && e.date.getMonth() === ms.getMonth()).length });
  }
  const nowD = dashaAt(now);
  return deepSoften({ start, end, now: { md: nowD.md, ad: nowD.ad, mdEnd: nowD.mdEnd, adEnd: nowD.adEnd }, months, events, moonRashi: h.moonRashi });
}

export function computeYearlyReport(h, birth, year) {
  useZone(birth);
  const y = Number.isInteger(year) ? year : civilNow().getFullYear();
  const bmRaw = RASHIS.indexOf(h.moonRashi), birthMoonRashi = bmRaw >= 0 ? bmRaw : 0;
  let varsha = null;
  try { varsha = calcVarshaphala(h, birth.dobISO, birth.lat, birth.lon, y, birth.ayanamsaKey); } catch (_) { varsha = null; }
  const months = [];
  for (let m = 1; m <= 12; m++) {
    const startISO = `${y}-${String(m).padStart(2, "0")}-01`;
    let fc = null;
    // நாட்காட்டி மாதம் முழுவதும் (28–31 நாள்) — நிலையான 30 நாள் எனில் 31-ஆம் தேதி எந்த மாதத்திலும் வராது, பிப்ரவரியில் மார்ச் நாட்கள் வரும்
    try { fc = computePeriodForecast(h, birth, "month", startISO, new Date(y, m, 0).getDate()); } catch (_) { fc = null; }
    let sadeSati = null, guru = null;
    try {
      const t = getTodayTranist(birth.lat, birth.lon, new Date(y, m - 1, 1, 6, 0, 0), birth.ayanamsaKey);
      const sat = t.placements.find((p) => p.ta === "சனி"), jup = t.placements.find((p) => p.ta === "குரு");
      sadeSati = sat ? calcSadeSati(birthMoonRashi, RASHIS.indexOf(sat.rashi)) : null;
      guru = jup ? calcGuruPeyarchi(birthMoonRashi, RASHIS.indexOf(jup.rashi)) : null;
    } catch (_) { /* optional */ }
    months.push({ month: m, startISO, forecast: fc, sadeSati, guru });
  }
  return deepSoften({ year: y, varsha, months, moonRashi: h.moonRashi, nakshatra: h.nakshatra, lagna: h.lagnaName });
}

// ═══ ஜாமக்கோள் ஆருடம் (2026-12-03) — src/jamakkol.js (server-only). opts = {date, time, lat, lon, tz, arudam, topic, question, opponentArudam}.
// கேட்ட கணத்தின் கடிகார நேரம் (IST இயல்பு) — பிறப்பு விவரம் தேவையில்லை. வெளியீடு deepSoften (கனிவான தொனி).
export function computeJamakkol(opts) {
  setEngineTimezone(Number.isFinite(opts.tz) ? opts.tz : 5.5);
  const r = jkCompute({ ...opts, tz: Number.isFinite(opts.tz) ? opts.tz : 5.5 });
  return r.refused ? r : deepSoften(r);
}
