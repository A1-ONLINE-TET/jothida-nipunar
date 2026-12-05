// "இன்று" கணக்குகளுக்கான இடம் (2026-12-05) — பஞ்சாங்கம், நல்ல நேரம், ராகு காலம், ஹோரை, தினப்பலனின் கோசாரம்
// எல்லாம் பயனர் இப்போது இருக்கும் ஊரின் உதயத்தையும் கடிகாரத்தையும் பின்பற்ற வேண்டும்; பிறப்பு ஜாதகம், தசை,
// தாரா பலம் பிறப்பு விவரத்திலேயே.
//
// இடம் தீர்மானிக்கும் வரிசை (ஒரே இடத்தில் — எல்லாத் திரையும் todayGeo() வழியே):
//   1. பயனர் கணக்குப் பக்கத்தில் தேர்ந்த ஊர் (`jn_now_place`, சாதனத்தில் மட்டும்) — அதன் மண்டல நேரம் சாதனக்
//      கடிகாரத்துடன் ஒன்றாக இருந்தால் மட்டும் (விதி: இடம் + கடிகாரம் ஒரே மண்டலம்).
//   2. சாதனம் இந்திய நேரத்தில்: இந்தியப் பிறப்பு → பிறந்த ஊர்; இல்லையேல் சென்னை.
//   3. சாதனம் வெளிநாட்டு மண்டலத்தில்: பிறந்த ஊர் அதே மண்டலம் எனில் அது; இல்லையேல் அந்த மண்டலத்தின் முக்கிய நகரம்.
//   4. தெரியாத மண்டலம் → சென்னை + இந்திய நேரம் (wall() உண்மைக் கணத்தை இந்திய நேரமாக மாற்றும் — கலப்பு இல்லை).
// இருப்பிட அனுமதி எதுவும் கேட்கப்படுவதில்லை; சாதனத்தின் நேர மண்டலப் பெயர் மட்டும் (அனுமதி தேவையில்லை).

const KEY = "jn_now_place";
const CHENNAI = { lat: 13.0827, lon: 80.2707, name: "சென்னை" };

// மண்டலம் → முக்கிய நகரம் [பெயர், அட்சம், தீர்க்கம்] — பயனர் ஊரைத் தேர்ந்தெடுக்காதபோது மட்டும்.
export const ZONE_CITY = {
  "Asia/Colombo": ["கொழும்பு", 6.9271, 79.8612],
  "Asia/Singapore": ["சிங்கப்பூர்", 1.3521, 103.8198],
  "Asia/Kuala_Lumpur": ["கோலாலம்பூர்", 3.139, 101.6869],
  "Asia/Dubai": ["துபாய்", 25.2048, 55.2708],
  "Asia/Muscat": ["மஸ்கட்", 23.588, 58.3829],
  "Asia/Riyadh": ["ரியாத்", 24.7136, 46.6753],
  "Asia/Kuwait": ["குவைத்", 29.3759, 47.9774],
  "Asia/Qatar": ["தோஹா", 25.2854, 51.531],
  "Asia/Bahrain": ["மனாமா", 26.2285, 50.586],
  "Asia/Hong_Kong": ["ஹாங்காங்", 22.3193, 114.1694],
  "Asia/Tokyo": ["டோக்கியோ", 35.6762, 139.6503],
  "Asia/Bangkok": ["பாங்காக்", 13.7563, 100.5018],
  "Asia/Jakarta": ["ஜகார்த்தா", -6.2088, 106.8456],
  "Asia/Yangon": ["யாங்கூன்", 16.8409, 96.1735],
  "Asia/Kathmandu": ["காத்மாண்டு", 27.7172, 85.324],
  "Asia/Dhaka": ["டாக்கா", 23.8103, 90.4125],
  "Asia/Karachi": ["கராச்சி", 24.8607, 67.0011],
  "Europe/London": ["லண்டன்", 51.5074, -0.1278],
  "Europe/Dublin": ["டப்ளின்", 53.3498, -6.2603],
  "Europe/Paris": ["பாரிஸ்", 48.8566, 2.3522],
  "Europe/Berlin": ["பெர்லின்", 52.52, 13.405],
  "Europe/Zurich": ["சூரிக்", 47.3769, 8.5417],
  "Europe/Amsterdam": ["ஆம்ஸ்டர்டாம்", 52.3676, 4.9041],
  "Europe/Brussels": ["பிரஸ்ஸல்ஸ்", 50.8503, 4.3517],
  "Europe/Rome": ["ரோம்", 41.9028, 12.4964],
  "Europe/Madrid": ["மாட்ரிட்", 40.4168, -3.7038],
  "Europe/Vienna": ["வியன்னா", 48.2082, 16.3738],
  "Europe/Oslo": ["ஓஸ்லோ", 59.9139, 10.7522],
  "Europe/Stockholm": ["ஸ்டாக்ஹோம்", 59.3293, 18.0686],
  "Europe/Copenhagen": ["கோபன்ஹேகன்", 55.6761, 12.5683],
  "America/New_York": ["நியூயார்க்", 40.7128, -74.006],
  "America/Chicago": ["சிகாகோ", 41.8781, -87.6298],
  "America/Denver": ["டென்வர்", 39.7392, -104.9903],
  "America/Los_Angeles": ["லாஸ் ஏஞ்சலஸ்", 34.0522, -118.2437],
  "America/Toronto": ["டொராண்டோ", 43.6532, -79.3832],
  "America/Vancouver": ["வான்கூவர்", 49.2827, -123.1207],
  "Australia/Sydney": ["சிட்னி", -33.8688, 151.2093],
  "Australia/Melbourne": ["மெல்போர்ன்", -37.8136, 144.9631],
  "Australia/Brisbane": ["பிரிஸ்பேன்", -27.4698, 153.0251],
  "Australia/Adelaide": ["அடிலெய்டு", -34.9285, 138.6007],
  "Australia/Perth": ["பெர்த்", -31.9505, 115.8605],
  "Pacific/Auckland": ["ஆக்லாந்து", -36.8485, 174.7633],
  "Africa/Johannesburg": ["ஜோகன்னஸ்பர்க்", -26.2041, 28.0473],
  "Indian/Mauritius": ["போர்ட் லூயிஸ்", -20.1609, 57.5012],
};

const same = (a, b) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 0.01;

// IANA மண்டலத்தின் UTC வேறுபாடு (மணி) — அந்தக் கணத்தில் (பகல் சேமிப்பு நேரம் உட்பட). தெரியாவிட்டால் null.
export function zoneOffsetHours(tz, at = new Date()) {
  if (!tz) return null;
  try {
    const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
    const p = {}; for (const x of f.formatToParts(at)) p[x.type] = x.value;
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    const o = Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000) / 60;
    return Number.isFinite(o) && o >= -12 && o <= 14 ? o : null;
  } catch (_) { return null; }
}
export function deviceOffsetHours(at = new Date()) { return -at.getTimezoneOffset() / 60; }
export function deviceZone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (_) { return ""; } }

export function loadNowPlace() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!p || typeof p.name !== "string" || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return null;
    if (Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) return null;
    return { name: p.name.slice(0, 80), lat: p.lat, lon: p.lon, tz: typeof p.tz === "string" ? p.tz : "" };
  } catch (_) { return null; }
}
export const NOW_PLACE_EVENT = "jn-now-place"; // ஊர் மாறியதும் முகப்பு/தினப்பலன் மறுகணக்கு (App.jsx)
const notify = () => { try { window.dispatchEvent(new CustomEvent(NOW_PLACE_EVENT)); } catch (_) { /* node */ } };
export function saveNowPlace(p) {
  try { localStorage.setItem(KEY, JSON.stringify({ name: String(p.name || "").slice(0, 80), lat: +p.lat, lon: +p.lon, tz: p.tz || "" })); notify(); return true; } catch (_) { return false; }
}
export function clearNowPlace() { try { localStorage.removeItem(KEY); } catch (_) { /* ignore */ } notify(); }

// தேர்ந்த ஊரின் மண்டலம்: நாட்டிலிருந்து தெரிந்தால் அது (guess); இந்தியா → Asia/Kolkata; தெரியாத நாடு → தீர்க்கரேகை
// சாதனக் கடிகாரத்துடன் பொருந்தினால் சாதன மண்டலம் (இப்போது வசிக்கும் ஊர் ஆதலால் அதுவே பெரும்பாலும் சரி).
export function zoneForNowPlace(countryCode, lat, lon, guess) {
  const cc = String(countryCode || "").toLowerCase();
  if (cc === "in") return "Asia/Kolkata";
  const g = typeof guess === "function" ? guess(cc, lat, lon) : "";
  if (g) return g;
  const devOff = deviceOffsetHours();
  return Math.abs(lon / 15 - devOff) <= 2.5 ? deviceZone() : "";
}

// birth = { lat, lon, name, tz (IANA; "" = இந்தியா), has } அல்லது null.
// → { lat, lon, off (மணி), tz (IANA), name, source: "set"|"birth"|"zone"|"default", away, wall(date) }
//   away = சாதனம் இந்திய நேரத்தில் இல்லை, ஊரும் தேர்ந்தெடுக்கப்படவில்லை (ஊரைத் தேர்ந்தெடுக்கும்படி ஒரு குறிப்புக்கு).
export function todayGeo(birth = null, at = new Date()) {
  const devOff = deviceOffsetHours(at), zone = deviceZone();
  const mk = (lat, lon, off, tz, name, source, away = false) => ({
    lat, lon, off, tz, name, source, away,
    // உண்மைக் கணம் → இந்த இடத்தின் கடிகார நேரம் (off == சாதன நேரம் எனில் மாற்றமில்லை)
    wall: (d = new Date()) => new Date(d.getTime() + (off * 60 + d.getTimezoneOffset()) * 60000),
  });
  const place = loadNowPlace();
  if (place) {
    const pOff = zoneOffsetHours(place.tz, at);
    if (same(pOff, devOff) && Math.abs(place.lat) <= 66) return mk(place.lat, place.lon, pOff, place.tz, place.name, "set");
  }
  const b = birth && birth.has && Number.isFinite(birth.lat) && Number.isFinite(birth.lon) ? birth : null;
  const bIndia = b && (!b.tz || b.tz === "Asia/Kolkata");
  const india = zone === "Asia/Kolkata" || zone === "Asia/Calcutta" || (!ZONE_CITY[zone] && same(devOff, 5.5));
  if (india) {
    if (bIndia) return mk(b.lat, b.lon, 5.5, "Asia/Kolkata", b.name || CHENNAI.name, "birth");
    return mk(CHENNAI.lat, CHENNAI.lon, 5.5, "Asia/Kolkata", CHENNAI.name, "default");
  }
  // வெளிநாட்டில் பிறந்து அதே மண்டலத்தில் வசிப்பவர் → பிறந்த ஊர்
  if (b && !bIndia && same(zoneOffsetHours(b.tz, at), devOff) && Math.abs(b.lat) <= 66) return mk(b.lat, b.lon, devOff, b.tz, b.name || "", "birth");
  const zc = ZONE_CITY[zone];
  if (zc && same(zoneOffsetHours(zone, at), devOff)) return mk(zc[1], zc[2], devOff, zone, zc[0], "zone", true);
  return mk(CHENNAI.lat, CHENNAI.lon, 5.5, "Asia/Kolkata", CHENNAI.name, "default", true);
}

// வேறு தேதிக்கு (நாட்காட்டியின் மற்ற நாட்கள்) அதே இடத்தின் மண்டல நேரம் — பகல் சேமிப்பு நேர மாற்றம் உட்பட.
export function offOn(geo, date) {
  const o = zoneOffsetHours(geo.tz, new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12));
  return o == null ? geo.off : o;
}
