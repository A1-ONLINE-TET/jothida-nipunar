// ═══════════════════════════════════════════════════════════════════
// இடம் + கடிகாரம் ஒரே மண்டலம் (2026-12-05 — "தற்போது வசிக்கும் ஊர்")
// "இன்று/இப்போது" கணக்குகள் (தினப்பலன், அறிவிப்பு, WhatsApp, பிரச்னம்) ஓர் இடத்தையும் அதன் நேர மண்டலத்தையும்
// சேர்த்தே பயன்படுத்த வேண்டும்: வெளிநாட்டு அட்ச/தீர்க்க ரேகைக்கு IST கடிகாரம் என்ற கலப்பு வந்தால் உதயம், ராகு காலம்
// தவறான மணியில் வரும். இடம் மண்டலத்துடன் பொருந்தாவிட்டால் (தீர்க்கரேகை நேரம் 3 மணிக்கு மேல் வேறுபாடு, அல்லது
// உதயம் இல்லாத ±66°-க்கு மேல்) — சென்னை + IST + குறிப்பு. (`/api/muhurta-month`, `/api/jamakkol` இதே விதி.)
// ═══════════════════════════════════════════════════════════════════
export const CHENNAI = { lat: 13.0827, lon: 80.2707 };
export const PLACE_NOTE = "கொடுத்த இடம் அதன் நேர மண்டலத்துடன் பொருந்தாததால் சென்னைக்குக் கணக்கிடப்பட்டது";
const ZONE_RE = /^[A-Za-z_]{2,20}\/[A-Za-z_\/+-]{2,40}$/;
export const okZone = (z) => typeof z === "string" && ZONE_RE.test(z);

const partsFmt = (zone) => new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const offAt = (fmt, utcMs) => {
  const p = {}; for (const x of fmt.formatToParts(new Date(utcMs))) p[x.type] = x.value;
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - utcMs) / 3600000;
};

// Offset (hours east of UTC) of an IANA zone for a LOCAL wall-clock time. The runtime's
// time-zone database supplies daylight saving and historical changes — including India's
// +6:30 war time (Sep 1942 – Oct 1945) and Madras time before 1906.
export function zoneOffsetHours(zone, y, m, d, hh, mm) {
  const fmt = partsFmt(zone);
  const local = Date.UTC(y, m - 1, d, hh, mm);
  let off = offAt(fmt, local - 5.5 * 3600000);
  off = offAt(fmt, local - off * 3600000);
  return Math.round(off * 3600) / 3600;
}
// Offset of an IANA zone at an absolute instant ("now").
export function zoneOffsetAt(zone, utcMs = Date.now()) {
  return Math.round(offAt(partsFmt(zone), Math.floor(utcMs / 1000) * 1000) * 3600) / 3600;
}

export const placeFits = (lat, lon, off) =>
  Number.isFinite(lat) && Number.isFinite(lon) && Number.isFinite(off) && Math.abs(lat) <= 66 && Math.abs(lon) <= 180 && off >= -12 && off <= 14 && Math.abs(lon / 15 - off) <= 3;

// ஓர் இடம் + அதன் மண்டலப் பெயர் → { lat, lon, tzOffset, note }.
//   zone இல்லை / தவறு → IST;  when = { y, m, d } (அந்த நாளின் 06:00) அல்லது இல்லை (இந்தக் கணம்).
//   பொருந்தாவிட்டால் சென்னை + IST + note.
export function placeWithZone(lat, lon, zone, when = null, nowMs = Date.now()) {
  const z = okZone(zone) ? zone : "Asia/Kolkata";
  let off = 5.5;
  try { off = when ? zoneOffsetHours(z, when.y, when.m, when.d, 6, 0) : zoneOffsetAt(z, nowMs); } catch (_) { off = NaN; }
  const la = typeof lat === "number" ? lat : NaN, lo = typeof lon === "number" ? lon : NaN;
  if (placeFits(la, lo, off)) return { lat: la, lon: lo, tzOffset: off, note: null };
  return { lat: CHENNAI.lat, lon: CHENNAI.lon, tzOffset: 5.5, note: PLACE_NOTE };
}

// cron செய்திகள் (காலை அறிவிப்பு, WhatsApp): சேமித்த இடம் geo = { lat, lon, tz? } → இடம் + அதன் மண்டலம் + அந்த மண்டலத்தின்
// சுவர்க் கடிகாரம் (`now` — civilNow()-இன் அதே வடிவம்). tz இல்லாத பழைய பதிவு = IST (இந்தியாவுக்கு வெளியே இருந்தால் சென்னை).
// 06:00 IST-இல் அனுப்புவதால் மேற்கு மண்டலங்களில் (அமெரிக்கா) அது முந்தைய நாள் மாலை — அங்கே `day` = மறுநாள் (`tomorrow: true`).
export function placeClock(geo, nowMs = Date.now()) {
  const g = geo || {};
  const p = placeWithZone(Number(g.lat), Number(g.lon), g.tz, null, nowMs);
  const n = new Date(nowMs);
  const now = new Date(n.getTime() + (p.tzOffset * 60 + n.getTimezoneOffset()) * 60000);
  const tomorrow = now.getHours() >= 18;
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (tomorrow ? 1 : 0), 6, 0, 0);
  return { ...p, now, day, tomorrow };
}
// சந்தா பதிவில் சேமிக்கும் இடம் (தோராயம் — 2 தசமம்) + மண்டலப் பெயர் (இருந்தால்)
export function storedGeo(geo) {
  const lat = Number(geo && geo.lat), lon = Number(geo && geo.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100, ...(okZone(geo.tz) ? { tz: geo.tz } : {}) };
}
