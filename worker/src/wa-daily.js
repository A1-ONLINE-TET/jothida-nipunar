// ═══════════════════════════════════════════════════════════════════
// WhatsApp தினசரிப் பஞ்சாங்கச் சந்தா — 2026-12-03 (உரிமையாளர்: "மாதக் கட்டணம் செலுத்துவோருக்கு WhatsApp Business வழியே
// ஒவ்வொரு நாளும் முழுமையான பஞ்சாங்கம் — செய்தியாகவோ PDF-ஆகவோ")
//   • அனுப்பும் சேவை: Meta WhatsApp Cloud API (graph.facebook.com). ரகசியங்கள் (wrangler secret put):
//       WA_TOKEN        — WhatsApp Business நிரந்தர அணுகல் சாவி (System User token)
//       WA_PHONE_ID     — அனுப்பும் எண்ணின் Phone Number ID
//       WA_VERIFY_TOKEN — webhook சரிபார்ப்புச் சொல் (நீங்களே தேர்ந்தெடுப்பது; Meta-வில் அதே)
//       WA_APP_SECRET   — Meta App Secret (webhook கையொப்பச் சரிபார்ப்பு)
//     விருப்ப vars (wrangler.toml): WA_TEMPLATE_DAILY (இயல்பு "daily_panchangam"), WA_TEMPLATE_WELCOME, WA_TEMPLATE_RENEW, WA_API_VERSION.
//   • WhatsApp விதி: வணிகம் தொடங்கும் செய்தி (பயனர் 24 மணி நேரத்தில் பதில் அனுப்பாதபோது) = Meta ஒப்புதல் பெற்ற template மட்டும்.
//     அதனால் தினசரிச் செய்தி = template (8 பகுதி — டெம்ப்ளேட் உரை docs/PLAY-STORE.md 6ஆ); பயனர் 24 மணி நேரத்துக்குள் ஏதேனும்
//     பதில் அனுப்பியிருந்தால் (`lastInbound`) முழு விரிவான உரைச் செய்தி.
//   • சந்தா சேமிப்பு: KV `RL` — `wa:<uid>` (பதிவு), `wap:<எண்>` → uid (webhook "நிறுத்து"-க்கு). KV இல்லையெனில் enabled:false.
//   • கட்டணம்: 30 நாள் = PRICES.wa_month (products.js; ₹30 அறிமுக விலை = நாளொன்றுக்கு ₹1). Razorpay keys இல்லாத சோதனைக் காலத்தில் இலவசமாகச் சேரலாம் (licensed() போலவே).
//     காலாவதி + 3 நாள் சலுகை வரை அனுப்பப்படும்; முடிவுக்கு 3 நாள் முன் ஒரு நினைவூட்டல் (18:00 cron).
//   • சேமிப்பது: WhatsApp எண், தோராய இடம் (0.01°), நட்சத்திர/ராசி எண், மொழி, பெயர், வடிவம், காலாவதி நாள் — பிறப்பு விவரம் இல்லை.
//     நிறுத்தினால் (செயலி அல்லது WhatsApp-இல் "நிறுத்து"/"STOP") பதிவு நீக்கம்/முடக்கம். privacy.html + Data safety-இல் சொல்லப்பட்டுள்ளது.
//   • PDF வடிவம்: சேவையகம் PDF உருவாக்காது (தமிழ் எழுத்து வடிவமைப்புக்கு உலாவி தேவை) — செய்தியில் "PDF" இணைப்பு
//     (`/?open=daily&pdf=1`) → செயலி தினப்பலன் திறந்து PDF-ஐத் தானாகத் திறக்கும். சேவையக PDF இணைப்பு (Render backend) = அடுத்த படி.
//   • உரை: தமிழ் மட்டும் (URL + "தமிழ் நண்பன் அஸ்ட்ரோ" தவிர); emoji இல்லை; எண்/நேரம் engine-இலிருந்து மட்டும்.
// ═══════════════════════════════════════════════════════════════════
import { generateHoroscope, calcMuhurtham, calcTaraBala, civilNow, NAKSHATRAS, RASHIS } from "../../src/engine.js";
import { gowriForDay, VARA_SOOLAM } from "../../src/components/tools-data.js";
import { tamilDatesForMonth, computeFestivals } from "./festivals.js";
import { computeVratham } from "./vratham.js";
import { tithiChangeTime } from "./push.js";
import { specialItems, bdayOf } from "./special-days.js";
import { computeRasiPalan } from "./compute.js";
import { verifyPaid, payEnabled, PRICES } from "./pay.js";

export const WA_KIND = "wa_month";
export const SUB_DAYS = 30;
export const GRACE_DAYS = 3;
export const REMIND_DAYS = 3;
const DAY = 86400000;
const KEY = (uid) => `wa:${uid}`;
const PKEY = (phone) => `wap:${phone}`;
const SITE = "https://www.sathyaastro.com";
const TA_MONTHS = ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"];
const WEEKDAY = ["ஞாயிற்றுக்கிழமை", "திங்கட்கிழமை", "செவ்வாய்க்கிழமை", "புதன்கிழமை", "வியாழக்கிழமை", "வெள்ளிக்கிழமை", "சனிக்கிழமை"];
const clamp = (v, n) => String(v || "").slice(0, n);
const pad = (n) => String(n).padStart(2, "0");
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const waEnabled = (env) => !!(env && env.RL && env.WA_TOKEN && env.WA_PHONE_ID);

// ── எண் — இந்திய 10 இலக்கம் → 91 முன்னொட்டு; நாட்டுக் குறியீட்டுடன் 11–15 இலக்கம் அப்படியே ──
export function normalizePhone(raw) {
  let d = String(raw || "").replace(/[^0-9]/g, "");
  if (d.length === 11 && d[0] === "0") d = d.slice(1);
  if (d.length === 10 && /^[6-9]/.test(d)) d = "91" + d;
  if (d.length < 11 || d.length > 15) return null;
  return d;
}
export const maskPhone = (p) => (p ? `${p.slice(0, 2)}******${p.slice(-4)}` : "");

export const isActive = (rec, nowMs = Date.now()) => !!rec && !rec.stopped && Number(rec.paidUntil) + GRACE_DAYS * DAY > nowMs;
const view = (rec, nowMs = Date.now()) => rec ? ({
  phone: maskPhone(rec.phone), format: rec.format, paidUntil: rec.paidUntil, active: isActive(rec, nowMs),
  stopped: !!rec.stopped, lang: rec.lang, since: rec.since || null, lastSent: rec.lastSent || "",
}) : null;

async function getRec(env, uid) { const raw = await env.RL.get(KEY(uid)); if (!raw) return null; try { return JSON.parse(raw); } catch (_) { return null; } }

export async function waStatus(env, uid, nowMs = Date.now()) {
  const base = { enabled: waEnabled(env), pay: payEnabled(env), price: PRICES[WA_KIND] / 100, days: SUB_DAYS };
  if (!base.enabled) return { ...base, sub: null };
  return { ...base, sub: view(await getRec(env, uid), nowMs) };
}

function recFromBody(body, existing, nowMs) {
  const lat = Number(body.geo && body.geo.lat), lon = Number(body.geo && body.geo.lon);
  const geoOk = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  return {
    ...(existing || {}),
    format: body.format === "pdf" ? "pdf" : "text",
    lang: ["ta", "en", "hi"].includes(body.lang) ? body.lang : (existing && existing.lang) || "ta",
    geo: geoOk ? { lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 } : (existing && existing.geo) || { lat: 13.08, lon: 80.27 },
    nakIdx: Number.isInteger(body.nakIdx) && body.nakIdx >= 0 && body.nakIdx < 27 ? body.nakIdx : (existing ? existing.nakIdx : null),
    moonRashiIdx: Number.isInteger(body.moonRashiIdx) && body.moonRashiIdx >= 0 && body.moonRashiIdx < 12 ? body.moonRashiIdx : (existing ? existing.moonRashiIdx : null),
    name: clamp(body.name, 40) || (existing && existing.name) || "",
    bday: bdayOf(body.bday) || (existing && existing.bday) || "", // "MM-DD" மட்டும் — பிறந்தநாள் வாழ்த்து வரி
    since: (existing && existing.since) || nowMs, updatedAt: nowMs,
  };
}

// body: { phone, format, lang, geo:{lat,lon}, nakIdx, moonRashiIdx, name, razorpay_order_id/payment_id/signature }
// memberUntil (ms) = ஆண்டு உறுப்பினர் முடிவு — அதுவரை சந்தா (கட்டணம் இல்லை; index.js சரிபார்க்கும்)
export async function waSubscribe(env, uid, body, nowMs = Date.now(), charge = null, memberUntil = 0) {
  if (!waEnabled(env)) return { ok: false, error: "disabled" };
  const phone = normalizePhone(body && body.phone);
  if (!phone) return { ok: false, error: "bad phone" };
  if (payEnabled(env) && !(await (charge ? charge(WA_KIND) : verifyPaid(env, body, WA_KIND)))) return { ok: false, error: "payment" };
  const existing = await getRec(env, uid);
  const base = existing && Number(existing.paidUntil) > nowMs ? Number(existing.paidUntil) : nowMs;
  const until = memberUntil > nowMs ? Math.max(memberUntil, existing && Number(existing.paidUntil) > nowMs ? Number(existing.paidUntil) : 0) : base + SUB_DAYS * DAY;
  const rec = { ...recFromBody(body, existing, nowMs), phone, paidUntil: until, stopped: false, reminded: "" };
  if (existing && existing.phone && existing.phone !== phone) await env.RL.delete(PKEY(existing.phone));
  await env.RL.put(KEY(uid), JSON.stringify(rec));
  await env.RL.put(PKEY(phone), uid);
  let welcome = false;
  if (!existing || existing.phone !== phone) welcome = await sendWelcome(env, rec);
  return { ok: true, sub: view(rec, nowMs), welcome };
}

// வடிவம் / எண் மாற்றம் (கட்டணம் இல்லை)
export async function waUpdate(env, uid, body, nowMs = Date.now()) {
  if (!waEnabled(env)) return { ok: false, error: "disabled" };
  const existing = await getRec(env, uid);
  if (!existing) return { ok: false, error: "no subscription" };
  const rec = { ...existing };
  if (body && (body.format === "pdf" || body.format === "text")) rec.format = body.format;
  if (body && body.phone != null) {
    const phone = normalizePhone(body.phone);
    if (!phone) return { ok: false, error: "bad phone" };
    if (phone !== existing.phone) { await env.RL.delete(PKEY(existing.phone)); await env.RL.put(PKEY(phone), uid); rec.phone = phone; rec.stopped = false; }
  }
  if (body && body.resume) rec.stopped = false;
  rec.updatedAt = nowMs;
  await env.RL.put(KEY(uid), JSON.stringify(rec));
  return { ok: true, sub: view(rec, nowMs) };
}

export async function waUnsubscribe(env, uid) {
  if (!env.RL) return { ok: true };
  const existing = await getRec(env, uid);
  if (existing && existing.phone) await env.RL.delete(PKEY(existing.phone));
  await env.RL.delete(KEY(uid));
  return { ok: true };
}

// ── பஞ்சாங்கத் தரவு (ஒரு நாள், ஒரு இடம்) — திரையின் முகப்பு அட்டை / தினப்பலன் கணக்கின் அதே engine மதிப்புகள் ──
const toMin = (hm) => { const [h, m] = String(hm || "0:0").split(":").map(Number); return h * 60 + m; };
const hm = (min) => { const t = ((Math.round(min) % 1440) + 1440) % 1440; return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`; };
const span = (range) => String(range || "").split(/[–—-]/).map((s) => toMin(s.trim()));
// கௌரி நல்ல பாகங்கள் − ராகு/எம/குளிகை (HomeScreen.jsx goodSpans-இன் அதே விதி)
export function goodSpans(slots, avoid = []) {
  let spans = [];
  for (const x of slots || []) {
    if (!x.good) continue;
    const a = toMin(x.from); let b = toMin(x.to); if (b <= a) b += 1440;
    const last = spans[spans.length - 1];
    if (last && last[1] === a) last[1] = b; else spans.push([a, b]);
  }
  for (const r of avoid) {
    const [x, y] = span(r); if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    spans = spans.flatMap(([a, b]) => (y <= a || x >= b) ? [[a, b]] : [[a, Math.max(a, x)], [Math.min(b, y), b]]);
  }
  return spans.filter(([a, b]) => b - a >= 20).map(([a, b]) => `${hm(a)}–${hm(b)}`).join(" · ");
}

// நட்சத்திரம் மாறும் நேரம் (உதயத்திலிருந்து 30 மணி நேரத்துக்குள்; push.js tithiChangeTime-இன் அதே bisect)
export function nakChangeTime(dateObj, lat, lon) {
  try {
    const cache = new Map();
    const at = (min) => {
      const k = Math.round(min); if (cache.has(k)) return cache.get(k);
      const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate() + Math.floor(k / 1440));
      const h = generateHoroscope(isoOf(d), hm(k), lat, lon, true, "lahiri");
      const r = { n: h.placements[1].nakIdx, name: h.nakshatra }; cache.set(k, r); return r;
    };
    const [sh, sm] = calcMuhurtham(dateObj, lat, lon).sunrise.split(":").map(Number);
    const start = sh * 60 + sm, s0 = at(start);
    let lo = start, hi = null;
    for (let m = start + 60; m <= start + 30 * 60; m += 60) { if (at(m).n !== s0.n) { hi = m; break; } lo = m; }
    if (hi == null) return null;
    while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (at(mid).n === s0.n) lo = mid; else hi = mid; }
    return { time: hm(hi), nextDay: hi >= 1440, next: at(hi + 2).name };
  } catch (_) { return null; }
}

const specialsCache = new Map();
function specialsOn(iso) {
  const year = Number(iso.slice(0, 4));
  if (!specialsCache.has(year)) {
    const list = [];
    try { for (const f of computeFestivals(year)) list.push({ iso: f.iso, name: f.name }); } catch (_) { /* optional */ }
    try { for (const v of (computeVratham(year).items || [])) list.push({ iso: v.date, name: v.name + (v.note ? ` (${v.note})` : "") }); } catch (_) { /* optional */ }
    specialsCache.set(year, list);
  }
  return specialsCache.get(year).filter((x) => x.iso === iso).map((x) => x.name);
}
const tamilCache = new Map();
function tamilDateOf(d) {
  const k = `${d.getFullYear()}-${d.getMonth()}`;
  if (!tamilCache.has(k)) { try { tamilCache.set(k, tamilDatesForMonth(d.getFullYear(), d.getMonth())); } catch (_) { tamilCache.set(k, []); } }
  const t = tamilCache.get(k)[d.getDate() - 1];
  return t ? `${t.month} ${t.day}` : "";
}

// ஒரு இடத்துக்கான நாள் பஞ்சாங்கம் (பல சந்தாதாரர் ஒரே ஊர் → ஒரு முறை கணக்கு)
export function dayPanchangFor(lat, lon, now = civilNow()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const mh = calcMuhurtham(d, lat, lon);
  const h = generateHoroscope(isoOf(d), mh.sunrise, lat, lon, true, "lahiri"); // உதய காலப் பஞ்சாங்கம் (முகப்பு/நாட்காட்டி/தினப்பலன் ஒன்றே)
  const tc = tithiChangeTime(d, lat, lon), nc = nakChangeTime(d, lat, lon);
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  const gowri = gowriForDay(d.getDay(), mh.sunrise, mh.sunset, calcMuhurtham(next, lat, lon).sunrise);
  const dash = (s) => String(s || "").replace(" — ", "–");
  const until = (c) => (c ? `${c.nextDay ? "மறுநாள் " : ""}${c.time} வரை, பின் ${c.next}` : "");
  const mr = RASHIS.indexOf(h.moonRashi);
  return {
    dateObj: d, iso: isoOf(d), dateLine: `${d.getDate()} ${TA_MONTHS[d.getMonth()]} ${d.getFullYear()}`, weekday: WEEKDAY[d.getDay()], tamilDate: tamilDateOf(d),
    tithi: h.tithi, paksham: String(h.paksham || "").replace(/\s*\(.*\)\s*$/, ""), tithiUntil: until(tc), nakshatra: h.nakshatra, nakUntil: until(nc), yogam: h.yogam, karanam: h.karanam, moonRashi: h.moonRashi,
    sunrise: mh.sunrise, sunset: mh.sunset, good: goodSpans(gowri.day, [mh.rahuKalam, mh.yamagandam, mh.kuligai]), abhijit: dash(mh.abhijit),
    rahu: dash(mh.rahuKalam), yama: dash(mh.yamagandam), kuligai: dash(mh.kuligai), soolam: VARA_SOOLAM[d.getDay()],
    chandrashtama: mr >= 0 ? RASHIS[(mr + 5) % 12] : "", specials: specialsOn(isoOf(d)),
  };
}

// சந்தாதாரரின் ராசி பலன் — சந்திர ராசி எண்ணிலிருந்து அன்றைய கோசாரம் (பிறப்பு விவரம் தேவையில்லை; இடம்+ராசி+நாள் வாரியாக cache)
const rasiCache = new Map();
function rasiData(rec, p) {
  if (rec.moonRashiIdx == null || !p || !p.iso) return null;
  const geo = rec.geo || { lat: 13.08, lon: 80.27 };
  const k = `${geo.lat},${geo.lon},${rec.moonRashiIdx},${p.iso}`;
  if (!rasiCache.has(k)) {
    let d = null;
    try {
      const r = computeRasiPalan(rec.moonRashiIdx, p.iso, geo.lat, geo.lon);
      const g = r && r.gochara ? r.gochara : null;
      d = {
        rashi: (r && r.rashi) || RASHIS[rec.moonRashiIdx],
        mood: g ? g.overallMood : null,
        good: g ? g.results.filter((x) => x.effect === "good").map((x) => x.ta) : [],
        sani: r && r.sadeSati && r.sadeSati.active ? r.sadeSati.phase : "",
        lucky: Array.isArray(r && r.luckyNums) ? r.luckyNums : [],
        remedy: r && r.remedy && r.remedy.dayInfo ? String(r.remedy.dayInfo.remedy || "") : "",
      };
    } catch (_) { d = null; }
    if (rasiCache.size > 2000) rasiCache.clear();
    rasiCache.set(k, d);
  }
  return rasiCache.get(k);
}
// ஒற்றை வரி (template param-க்கு) — "உங்கள் ராசி (…) — நிலை"
export function rasiPalanLine(rec, p) {
  const d = rasiData(rec, p);
  if (!d || !d.mood) return "";
  const phrase = d.mood === "good" ? "இன்று பொதுவாகச் சாதகமான நாள்" : d.mood === "caution" ? "இன்று கவனத்துடன் செயல்படுங்கள்" : "இன்று நடுநிலையான நாள்";
  return `உங்கள் ராசி (${d.rashi}) — ${phrase}`;
}
// விரிவான ராசி பலன் வரிகள் (உரைச் செய்திக்கு — நிலை + சாதகக் கோள் + சனி நிலை + அதிர்ஷ்ட எண் + இன்றைய பரிகாரம்)
export function rasiPalanBlock(rec, p) {
  const line = rasiPalanLine(rec, p);
  if (!line) return [];
  const d = rasiData(rec, p);
  const out = [line];
  if (d.good.length) out.push(`சாதகக் கோள்கள்: ${d.good.join(", ")}`);
  if (d.sani) out.push(`${d.sani} நடைபெறுகிறது — பொறுமையும் கவனமும் நல்லது`);
  if (d.lucky.length) out.push(`அதிர்ஷ்ட எண்: ${d.lucky.join(", ")}`);
  if (d.remedy) out.push(`இன்றைய பரிகாரம்: ${d.remedy}`);
  return out;
}

// சந்தாதாரரின் தனிப்பட்ட வரி (தாரா பலம், சந்திராஷ்டமம்) — பிறப்பு விவரம் இல்லாமல் நட்சத்திர/ராசி எண்ணிலிருந்து மட்டும்
export function personalLine(rec, p) {
  const parts = [];
  const todayNak = NAKSHATRAS.indexOf(p.nakshatra);
  if (rec.nakIdx != null && todayNak >= 0) { const tb = calcTaraBala(rec.nakIdx, todayNak); if (tb && tb.name) parts.push(`தாரா பலம் ${tb.name} — ${tb.mood === "bad" ? "கவனம்" : tb.mood === "good" ? "நல்லது" : "நடுநிலை"}`); }
  if (rec.moonRashiIdx != null && RASHIS[rec.moonRashiIdx] === p.chandrashtama) parts.push("இன்று உங்களுக்குச் சந்திராஷ்டமம் — புதிய முயற்சி தவிர்க்கவும்");
  return parts.join(" · ");
}

// சிறப்பு நாள் வரிகள் (பிறந்தநாள் / ஜென்ம நட்சத்திரம் / திங்கள் வாரப் பலன் — special-days.js; push அறிவிப்பின் அதே)
function specialOf(rec, p) {
  try { return p && p.dateObj ? specialItems(rec, p.dateObj) : []; } catch (_) { return []; }
}

// முழு உரைச் செய்தி (24 மணி நேரக் காலத்துக்குள் / சோதனை)
// WhatsApp உரையில் வண்ண எழுத்து இல்லை; *தடிமன்* (asterisk) மட்டுமே ஆதரிக்கப்படும் →
// ஒவ்வொரு தலைப்பும் தடிமனாக + வெற்று வரிகளால் பிரிவுகள் தனித்து (நல்ல நேரம் / தவிர்க்க / ராசி பலன்).
export function dailyMessageText(rec, p) {
  const b = (s) => `*${s}*`;
  const L = [];
  L.push(`${b("இன்றைய பஞ்சாங்கம்")} — ${p.dateLine}, ${p.weekday}`);
  if (p.tamilDate) L.push(`${b("தமிழ்த் தேதி")} ${p.tamilDate}`);
  L.push("");
  L.push(`${b("திதி")} ${p.tithi}${p.paksham ? ` (${p.paksham})` : ""}${p.tithiUntil ? ` — ${p.tithiUntil}` : ""}`);
  L.push(`${b("நட்சத்திரம்")} ${p.nakshatra}${p.nakUntil ? ` — ${p.nakUntil}` : ""}`);
  L.push(`${b("யோகம்")} ${p.yogam} · ${b("கரணம்")} ${p.karanam}`);
  L.push(`${b("சந்திர ராசி")} ${p.moonRashi} · ${b("உதயம்")} ${p.sunrise} · ${b("அஸ்தமனம்")} ${p.sunset}`);
  L.push("");
  if (p.good) L.push(`${b("நல்ல நேரம்")} ${p.good}`);
  if (p.abhijit) L.push(`${b("அபிஜித்")} ${p.abhijit}`);
  L.push(`${b("தவிர்க்க வேண்டிய நேரம்")} — ராகு காலம் ${p.rahu} · எமகண்டம் ${p.yama} · குளிகை ${p.kuligai}`);
  L.push(`${b("சூலம்")} ${p.soolam}${p.chandrashtama ? ` · ${b("சந்திராஷ்டம ராசி")} ${p.chandrashtama}` : ""}`);
  if (p.specials.length) L.push(`${b("இன்று")} ${p.specials.join(", ")}`);
  const rpLines = rasiPalanBlock(rec, p);
  const pl = personalLine(rec, p);
  if (rpLines.length || pl) {
    L.push("");
    if (rpLines.length) { L.push(b(`உங்கள் ராசி பலன்`)); for (const l of rpLines) L.push(l); }
    if (pl) L.push(`${rec.name ? rec.name + ", " : ""}உங்களுக்கு: ${pl}`);
  }
  const sp = specialOf(rec, p);
  if (sp.length) { L.push(""); for (const x of sp) L.push(`${b(x.title)} — ${x.body}`); }
  L.push("");
  L.push(rec.format === "pdf" ? `PDF: ${SITE}/?open=daily&pdf=1` : `உங்கள் தினப்பலன்: ${SITE}/?open=daily`);
  L.push("— தமிழ் நண்பன் அஸ்ட்ரோ");
  return L.join("\n");
}

// Template பகுதிகள் (8) — WhatsApp விதி: பகுதியில் புதிய வரி/தத்தல் கூடாது; ஒவ்வொன்றும் சுருக்கம்
const param = (s, n = 180) => String(s || "—").replace(/\s+/g, " ").trim().slice(0, n) || "—";
export function dailyTemplateParams(rec, p) {
  const pl = personalLine(rec, p);
  const d = rasiData(rec, p);
  const rp = rasiPalanLine(rec, p) + (d && d.lucky && d.lucky.length ? ` · அதிர்ஷ்ட எண் ${d.lucky.join(",")}` : "");
  return [
    param(`${p.dateLine}, ${p.weekday}${p.tamilDate ? ` (${p.tamilDate})` : ""}`),
    param(`${p.tithi}${p.paksham ? ` (${p.paksham})` : ""}${p.tithiUntil ? ` — ${p.tithiUntil}` : ""}`),
    param(`${p.nakshatra}${p.nakUntil ? ` — ${p.nakUntil}` : ""}`),
    param(`யோகம் ${p.yogam} · கரணம் ${p.karanam} · சந்திர ராசி ${p.moonRashi} · உதயம் ${p.sunrise}`),
    param(p.good ? `${p.good}${p.abhijit ? ` · அபிஜித் ${p.abhijit}` : ""}` : p.abhijit ? `அபிஜித் ${p.abhijit}` : "—"),
    param(`ராகு காலம் ${p.rahu} · எமகண்டம் ${p.yama} · குளிகை ${p.kuligai}`),
    param(p.specials.length ? p.specials.join(", ") : `சூலம் ${p.soolam}${p.chandrashtama ? ` · சந்திராஷ்டமம் ${p.chandrashtama}` : ""}`),
    param([...specialOf(rec, p).filter((x) => x.key !== "weekly").map((x) => x.title), rp, pl].filter(Boolean).join(" · ") || "இன்று வழக்கமான நாள்"),
  ];
}

// ── Meta Cloud API ──
async function waSend(env, payload) {
  const ver = env.WA_API_VERSION || "v21.0";
  try {
    const res = await fetch(`https://graph.facebook.com/${ver}/${encodeURIComponent(env.WA_PHONE_ID)}/messages`, {
      method: "POST", headers: { Authorization: `Bearer ${env.WA_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    let data = null; try { data = await res.json(); } catch (_) { /* ignore */ }
    const code = data && data.error && data.error.code;
    return { ok: res.ok, status: res.status, code: code || null, id: data && data.messages && data.messages[0] && data.messages[0].id };
  } catch (_) { return { ok: false, status: 0, code: null }; }
}
export const sendText = (env, to, text) => waSend(env, { messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { preview_url: false, body: String(text).slice(0, 4000) } });
export const sendTemplate = (env, to, name, params, lang = "ta") => waSend(env, {
  messaging_product: "whatsapp", recipient_type: "individual", to, type: "template",
  template: { name, language: { code: lang }, components: params && params.length ? [{ type: "body", parameters: params.map((t) => ({ type: "text", text: t })) }] : [] },
});

const windowOpen = (rec, nowMs) => Number(rec.lastInbound) > 0 && nowMs - Number(rec.lastInbound) < 23 * 3600000;

async function sendWelcome(env, rec) {
  const text = `வணக்கம்${rec.name ? ` ${rec.name}` : ""}. தமிழ் நண்பன் அஸ்ட்ரோ WhatsApp தினசரிப் பஞ்சாங்கச் சந்தா தொடங்கியது. ஒவ்வொரு நாளும் காலை 06:00-க்கு இன்றைய பஞ்சாங்கம் இங்கே வரும். நிறுத்த "நிறுத்து" என்று பதில் அனுப்புங்கள்.`;
  const r = env.WA_TEMPLATE_WELCOME ? await sendTemplate(env, rec.phone, env.WA_TEMPLATE_WELCOME, [param(rec.name || "அன்பரே", 60)]) : await sendText(env, rec.phone, text);
  return !!r.ok;
}

// ── cron 06:00 IST — எல்லாச் சந்தாதாரருக்கும் ──
// IST wall-clock Date for a UTC ms instant (civilNow()-இன் அதே வடிவம்; cron-இன் nowMs-இலிருந்து நாள் — சோதனையிலும் ஒரே நாள்)
const civilOf = (ms) => { const n = new Date(ms); return new Date(n.getTime() + (330 + n.getTimezoneOffset()) * 60000); };
export async function sendWaDaily(env, nowMs = Date.now()) {
  if (!waEnabled(env)) return { sent: 0, skipped: "disabled" };
  const now = civilOf(nowMs);
  const panchangCache = new Map();
  const panchangOf = (geo) => { const k = `${geo.lat},${geo.lon}`; if (!panchangCache.has(k)) panchangCache.set(k, dayPanchangFor(geo.lat, geo.lon, now)); return panchangCache.get(k); };
  const tpl = env.WA_TEMPLATE_DAILY || "daily_panchangam";
  let cursor, sent = 0, failed = 0, expired = 0, stopped = 0;
  do {
    const page = await env.RL.list({ prefix: "wa:", cursor, limit: 500 });
    cursor = page.list_complete ? undefined : page.cursor;
    for (const k of page.keys) {
      const raw = await env.RL.get(k.name); if (!raw) continue;
      let rec; try { rec = JSON.parse(raw); } catch (_) { continue; }
      if (rec.stopped) { stopped++; continue; }
      if (!isActive(rec, nowMs)) { expired++; continue; }
      let p; try { p = panchangOf(rec.geo || { lat: 13.08, lon: 80.27 }); } catch (_) { failed++; continue; }
      let r;
      if (windowOpen(rec, nowMs)) r = await sendText(env, rec.phone, dailyMessageText(rec, p));
      else { r = await sendTemplate(env, rec.phone, tpl, dailyTemplateParams(rec, p)); if (!r.ok && r.code === 132001) r = await sendText(env, rec.phone, dailyMessageText(rec, p)); } // 132001 = template இல்லை → உரை முயற்சி
      const before = `${rec.failCount || 0}|${!!rec.stopped}`;
      if (r.ok) { sent++; rec.lastSent = p.iso; rec.failCount = 0; }
      else { failed++; rec.failCount = (rec.failCount || 0) + 1; if (r.code === 131026 || r.code === 131030) rec.stopped = true; } // எண் WhatsApp-இல் இல்லை / அனுமதி பட்டியலில் இல்லை
      // KV எழுத்து நிலை மாறினால் மட்டும் (இலவசத் திட்டம் = நாளுக்கு 1,000 எழுத்து; ஒவ்வொரு சந்தாதாரருக்கும் தினமும் எழுதினால் வரம்பு தீரும்)
      if (`${rec.failCount || 0}|${!!rec.stopped}` !== before) await env.RL.put(k.name, JSON.stringify(rec));
    }
  } while (cursor);
  return { sent, failed, expired, stopped };
}

// ── cron 18:00 IST — காலாவதி நினைவூட்டல் (முடிவுக்கு ≤3 நாள்; ஒரு காலத்துக்கு ஒரு முறை) ──
export function renewText(rec) {
  const d = new Date(Number(rec.paidUntil));
  return `${rec.name ? rec.name + ", " : ""}உங்கள் WhatsApp தினசரிப் பஞ்சாங்கச் சந்தா ${d.getDate()} ${TA_MONTHS[d.getMonth()]} அன்று முடிகிறது. தொடர: ${SITE} → கணக்கு → WhatsApp தினசரிப் பஞ்சாங்கம் → புதுப்பி. — தமிழ் நண்பன் அஸ்ட்ரோ`;
}
export async function sendWaReminders(env, nowMs = Date.now()) {
  if (!waEnabled(env)) return { sent: 0, skipped: "disabled" };
  let cursor, sent = 0;
  do {
    const page = await env.RL.list({ prefix: "wa:", cursor, limit: 500 });
    cursor = page.list_complete ? undefined : page.cursor;
    for (const k of page.keys) {
      const raw = await env.RL.get(k.name); if (!raw) continue;
      let rec; try { rec = JSON.parse(raw); } catch (_) { continue; }
      if (rec.stopped) continue;
      const left = Number(rec.paidUntil) - nowMs;
      if (left < 0 || left > REMIND_DAYS * DAY || rec.reminded === String(rec.paidUntil)) continue;
      const r = windowOpen(rec, nowMs) || !env.WA_TEMPLATE_RENEW
        ? await sendText(env, rec.phone, renewText(rec))
        : await sendTemplate(env, rec.phone, env.WA_TEMPLATE_RENEW, [param(rec.name || "அன்பரே", 60), param(`${new Date(Number(rec.paidUntil)).getDate()} ${TA_MONTHS[new Date(Number(rec.paidUntil)).getMonth()]}`, 40)]);
      if (r.ok) { sent++; rec.reminded = String(rec.paidUntil); await env.RL.put(k.name, JSON.stringify(rec)); }
    }
  } while (cursor);
  return { sent };
}

// ── Webhook (Meta → இங்கே; Firebase token இல்லை — index.js auth-க்கு முன்) ──
// ⚠ `\b` தமிழ்/ஹிந்தி எழுத்துக்குப் பின் வேலை செய்யாது (JS-இல் \w = Latin மட்டும்) → Unicode எழுத்து-அல்லாத எல்லை
export const STOP_RE = /^\s*(நிறுத்து|நிறுத்தவும்|வேண்டாம்|stop|unsubscribe|cancel|रोको|बंद)(?![\p{L}\p{M}])/iu;
export const RESUME_RE = /^\s*(தொடங்கு|தொடர்|start|resume|शुरू)(?![\p{L}\p{M}])/iu;

export function waWebhookVerify(env, url) {
  const mode = url.searchParams.get("hub.mode"), token = url.searchParams.get("hub.verify_token"), challenge = url.searchParams.get("hub.challenge") || "";
  if (mode === "subscribe" && env.WA_VERIFY_TOKEN && token === env.WA_VERIFY_TOKEN) return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  return new Response("forbidden", { status: 403 });
}

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
export async function waSignatureOk(env, rawBody, header) {
  if (!env.WA_APP_SECRET) return false;
  const sig = String(header || "").replace(/^sha256=/, "");
  if (!/^[0-9a-f]{64}$/.test(sig)) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.WA_APP_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody)));
  let diff = mac.length ^ sig.length; for (let i = 0; i < mac.length; i++) diff |= mac.charCodeAt(i) ^ (sig.charCodeAt(i) || 0);
  return diff === 0;
}

// உள்வரும் செய்திகள்: "நிறுத்து"/STOP → முடக்கு + உறுதிச் செய்தி; "தொடங்கு" → மீண்டும்; மற்றவை → 24 மணி நேரக் காலம் திறந்தது என்று குறி
export async function waWebhookHandle(env, payload, nowMs = Date.now()) {
  const out = { handled: 0, stopped: 0, resumed: 0 };
  if (!env.RL || !payload || !Array.isArray(payload.entry)) return out;
  for (const e of payload.entry) for (const ch of (e.changes || [])) {
    const msgs = ch.value && Array.isArray(ch.value.messages) ? ch.value.messages : [];
    for (const m of msgs) {
      const phone = normalizePhone(m.from); if (!phone) continue;
      const uid = await env.RL.get(PKEY(phone)); if (!uid) continue;
      const rec = await getRec(env, uid); if (!rec) continue;
      const text = m.type === "text" && m.text ? String(m.text.body || "") : m.type === "button" && m.button ? String(m.button.text || m.button.payload || "") : "";
      out.handled++;
      rec.lastInbound = nowMs;
      if (STOP_RE.test(text)) { rec.stopped = true; out.stopped++; await env.RL.put(KEY(uid), JSON.stringify(rec)); if (waEnabled(env)) await sendText(env, phone, "தினசரிப் பஞ்சாங்கச் செய்திகள் நிறுத்தப்பட்டன. மீண்டும் பெற \"தொடங்கு\" என்று அனுப்புங்கள் அல்லது செயலியின் கணக்குப் பக்கத்தில் தொடங்குங்கள். — தமிழ் நண்பன் அஸ்ட்ரோ"); continue; }
      if (RESUME_RE.test(text) && rec.stopped) { rec.stopped = false; out.resumed++; await env.RL.put(KEY(uid), JSON.stringify(rec)); if (waEnabled(env)) await sendText(env, phone, isActive(rec, nowMs) ? "தினசரிப் பஞ்சாங்கம் மீண்டும் தொடங்கியது. நாளை காலை 06:00 முதல் வரும். — தமிழ் நண்பன் அஸ்ட்ரோ" : `சந்தா காலாவதியானது. புதுப்பிக்க: ${SITE} → கணக்கு → WhatsApp தினசரிப் பஞ்சாங்கம். — தமிழ் நண்பன் அஸ்ட்ரோ`); continue; }
      await env.RL.put(KEY(uid), JSON.stringify(rec));
    }
  }
  return out;
}
