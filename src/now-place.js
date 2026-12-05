// ═══════════════════════════════════════════════════════════════════
// "தற்போது வசிக்கும் ஊர்" (2026-12-05) — விருப்ப அமைப்பு (கணக்குப் பக்கம்).
// "இன்று/இப்போது" கணக்குகள் (முகப்புப் பஞ்சாங்கம், நாட்காட்டி, தினப்பலன், ஜாமக்கோள், பிரச்னம், அறிவிப்பு) இந்த ஊரின் இடம் +
// அதன் நேர மண்டலத்தில்; ஜாதகம் சார்ந்தவை எப்போதும் பிறந்த இடத்திலிருந்தே. அமைக்காவிட்டால் முன்பு போலவே.
// சாதனத்தில் `jn_now_place` = { name, lat, lon, tz } (tz = IANA பெயர்; இந்தியா = "Asia/Kolkata"). இருப்பிட அனுமதி கேட்பதில்லை —
// ஊர்ப் பெயர்த் தேடல் மட்டும். பொதுத் தரவு மட்டும் — engine இல்லை.
// விதி: இடம் + கடிகாரம் ஒரே மண்டலம் (தீர்க்கரேகை நேரம் 3 மணிக்கு மேல் வேறுபட்டால் / ±66°-க்கு மேல் ஏற்பதில்லை) — சேவையகத்தின் place.js அதே விதி.
// ═══════════════════════════════════════════════════════════════════
export const NOW_PLACE_KEY = "jn_now_place";
const ZONE_RE = /^[A-Za-z_]{2,20}\/[A-Za-z_\/+-]{2,40}$/;
const IST = "Asia/Kolkata";

const fmtCache = new Map(); // மண்டலத்துக்கு ஒரு formatter (ஒவ்வொரு வரைதலிலும் புதிதாக உருவாக்காமல்)
const partsFmt = (zone) => {
  if (!fmtCache.has(zone)) fmtCache.set(zone, new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
  return fmtCache.get(zone);
};
const wallMs = (fmt, utcMs) => { const p = {}; for (const x of fmt.formatToParts(new Date(utcMs))) p[x.type] = x.value; return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second); };

// மண்டலத்தின் UTC வேறுபாடு (மணி) — ஒரு கணத்தில் ("இப்போது")
export function zoneOffsetAt(zone, at = new Date()) {
  try { const ms = Math.floor(at.getTime() / 1000) * 1000; return Math.round(((wallMs(partsFmt(zone || IST), ms) - ms) / 3600000) * 3600) / 3600; } catch (_) { return 5.5; }
}
// மண்டலத்தின் UTC வேறுபாடு — அந்த ஊரின் ஒரு நாளில் (காலை 06:00; பகல் சேமிப்பு நேரம் உட்பட). month = 1–12
export function zoneOffsetOn(zone, y, month, d) {
  try {
    const fmt = partsFmt(zone || IST), local = Date.UTC(y, month - 1, d, 6, 0);
    let off = (wallMs(fmt, local - 5.5 * 3600000) - (local - 5.5 * 3600000)) / 3600000;
    off = (wallMs(fmt, local - off * 3600000) - (local - off * 3600000)) / 3600000;
    return Math.round(off * 3600) / 3600;
  } catch (_) { return 5.5; }
}
// அந்த மண்டலத்தின் சுவர்க் கடிகாரம் — Date-இன் உள்ளூர் getters (getHours, getDate…) அந்த ஊரின் நேரத்தைக் காட்டும்
export function zoneClock(zone, at = new Date()) {
  try { const u = new Date(wallMs(partsFmt(zone || IST), at.getTime())); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds()); } catch (_) { return at; }
}
export const placeFits = (lat, lon, off) =>
  Number.isFinite(lat) && Number.isFinite(lon) && Number.isFinite(off) && Math.abs(lat) <= 66 && Math.abs(lon) <= 180 && Math.abs(lon / 15 - off) <= 3;
export function deviceZone() {
  try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; return ZONE_RE.test(z) ? z : ""; } catch (_) { return ""; }
}

// தேடல் முடிவு (நாட்டுக் குறியீடு + இடம்) → மண்டலப் பெயர்; கண்டறிய முடியாவிட்டால் "".
// guessZone = பிறப்புப் படிவத்தின் அதே நாடு → மண்டல அட்டவணை; பல மண்டல நாடுகளில் (அமெரிக்கா, கனடா, ஆஸ்திரேலியா) சாதனத்தின் மண்டலம் பொருந்தினால் அதுவே.
export function zoneForPlace(cc, lat, lon, guessZone) {
  if (cc === "in") return IST;
  const dev = deviceZone(), fits = (z) => !!z && ZONE_RE.test(z) && placeFits(lat, lon, zoneOffsetAt(z));
  const multi = { us: /^(America|Pacific)\//, ca: /^America\//, au: /^Australia\// }[cc];
  if (multi && multi.test(dev) && fits(dev)) return dev;
  const g = typeof guessZone === "function" ? guessZone(cc, lat, lon) : "";
  if (fits(g)) return g;
  if (fits(dev)) return dev;
  return "";
}

export function cleanNowPlace(p) {
  if (!p || typeof p !== "object") return null;
  const lat = Number(p.lat), lon = Number(p.lon), tz = typeof p.tz === "string" && ZONE_RE.test(p.tz) ? p.tz : "";
  if (!tz || p.lat == null || p.lon == null || !placeFits(lat, lon, zoneOffsetAt(tz))) return null;
  return { name: String(p.name || "").slice(0, 80), lat: Math.round(lat * 1e4) / 1e4, lon: Math.round(lon * 1e4) / 1e4, tz };
}
export function readNowPlace() {
  try { return cleanNowPlace(JSON.parse(localStorage.getItem(NOW_PLACE_KEY) || "null")); } catch (_) { return null; }
}
// p = null → அமைப்பை நீக்கு (பிறந்த ஊருக்கே திரும்பும்). சேமித்த (சரிபார்த்த) மதிப்பைத் திருப்பும்.
export function writeNowPlace(p) {
  const c = cleanNowPlace(p);
  try { if (c) localStorage.setItem(NOW_PLACE_KEY, JSON.stringify(c)); else localStorage.removeItem(NOW_PLACE_KEY); } catch (_) { /* storage unavailable */ }
  return c;
}
