// ═══════════════════════════════════════════════════════════════════
// சிறப்பு நாள் அறிவிப்புகள் (2026-12-05): பிறந்தநாள் வாழ்த்து · ஜென்ம நட்சத்திர நாள் · திங்கள் காலை வாரப் பலன்.
// கைபேசி அறிவிப்பு (push.js, காலை cron) + WhatsApp தினசரிச் செய்தி (wa-daily.js) இரண்டும் இதையே பயன்படுத்தும்.
// புதிய ஜோதிட விதி இல்லை: நாளின் நட்சத்திரம் = உதய காலம் (இணைப்பு ஆடிட் விதி ஆ), சந்திர ராசி = 06:00 நிலை,
// நல்ல நாள் = தாரா பலம் சாதகம் + சந்திராஷ்டமம் இல்லை (`calcTaraBala`, தினப்பலனின் அதே அட்டவணை).
// சேமிக்கப்படுவது: பிறந்த மாதம்-தேதி மட்டும் (ஆண்டு இல்லை), நட்சத்திர/ராசி எண் — பிறப்பு நேரம்/இடம் இல்லை.
// ═══════════════════════════════════════════════════════════════════
import { generateHoroscope, calcMuhurtham, calcTaraBala, NAKSHATRAS, RASHIS } from "../../src/engine.js";

const WEEKDAY = ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"];
const pad = (n) => String(n).padStart(2, "0");
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const CHENNAI = { lat: 13.08, lon: 80.27 };

// "DD.MM.YYYY" / "MM-DD" → "MM-DD" (சரியான மாதம்/தேதி மட்டும்), இல்லையேல் ""
export function bdayOf(v) {
  const s = String(v || "").trim();
  let m = /^(\d{2})\.(\d{2})\.\d{4}$/.exec(s), mm, dd;
  if (m) { dd = +m[1]; mm = +m[2]; } else if ((m = /^(\d{2})-(\d{2})$/.exec(s))) { mm = +m[1]; dd = +m[2]; } else return "";
  const dim = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return mm >= 1 && mm <= 12 && dd >= 1 && dd <= dim[mm - 1] ? `${pad(mm)}-${pad(dd)}` : "";
}
// பிப்ரவரி 29 பிறந்தவர் — லீப் இல்லாத ஆண்டில் பிப்ரவரி 28 அன்று
export function isBirthday(bday, d) {
  if (!bday) return false;
  const md = `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (md === bday) return true;
  const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return bday === "02-29" && md === "02-28" && !leap(d.getFullYear());
}

// ஒரு நாளின் உதய நட்சத்திரம் + 06:00 சந்திர ராசி (இடம் வாரியாக cache — பல சந்தாதாரர்)
const dayCache = new Map();
export function dayStars(d, geo = CHENNAI) {
  const k = `${geo.lat},${geo.lon},${isoOf(d)}`;
  if (!dayCache.has(k)) {
    let r = null;
    try {
      const mh = calcMuhurtham(d, geo.lat, geo.lon);
      const hs = generateHoroscope(isoOf(d), mh.sunrise, geo.lat, geo.lon, true, "lahiri");
      const h6 = generateHoroscope(isoOf(d), "06:00", geo.lat, geo.lon, true, "lahiri");
      r = { nakIdx: NAKSHATRAS.indexOf(hs.nakshatra), nakshatra: hs.nakshatra, moonRashiIdx: RASHIS.indexOf(h6.moonRashi) };
    } catch (_) { r = null; }
    if (dayCache.size > 3000) dayCache.clear();
    dayCache.set(k, r);
  }
  return dayCache.get(k);
}

// வரும் 7 நாள் (இன்று உட்பட): நல்ல நாட்கள் (தாரா சாதகம், சந்திராஷ்டமம் இல்லை) + சந்திராஷ்டம நாட்கள்
export function weekOutlook(rec, start, geo = CHENNAI) {
  if (rec.nakIdx == null) return null;
  const good = [], chandra = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const s = dayStars(d, geo); if (!s || s.nakIdx < 0) continue;
    const ch = rec.moonRashiIdx != null && s.moonRashiIdx >= 0 && ((s.moonRashiIdx - rec.moonRashiIdx + 12) % 12) + 1 === 8;
    const label = `${WEEKDAY[d.getDay()]} ${d.getDate()}`;
    if (ch) chandra.push(label);
    else if (calcTaraBala(rec.nakIdx, s.nakIdx).mood === "good") good.push(label);
  }
  return { good, chandra };
}

/**
 * இன்றைய சிறப்பு அறிவிப்புகள் — rec: { name, bday "MM-DD", nakIdx, moonRashiIdx, geo }, now: IST wall-clock Date.
 * returns [{ key: "birthday"|"janma"|"weekly", title, body, line, url, tag }]  (line = WhatsApp செய்திக்கான ஒரு வரி)
 */
export function specialItems(rec, now) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const geo = rec.geo || CHENNAI;
  const nm = rec.name ? String(rec.name).slice(0, 40) : "";
  const out = [];
  if (isBirthday(rec.bday, d)) {
    const body = "இந்தப் புதிய ஆண்டு உங்களுக்கு நலமும் வளமும் மகிழ்ச்சியும் தரட்டும்.";
    out.push({ key: "birthday", title: `இனிய பிறந்தநாள் வாழ்த்துகள்${nm ? `, ${nm}` : ""}`, body, line: `இனிய பிறந்தநாள் வாழ்த்துகள்${nm ? ` ${nm}` : ""} — ${body}`, url: "/", tag: "jn-birthday" });
  }
  const s = rec.nakIdx != null ? dayStars(d, geo) : null;
  if (s && s.nakIdx === rec.nakIdx) {
    const body = "இஷ்ட தெய்வ வழிபாட்டுக்கு உகந்த நாள்; புதிய பெரிய காரியங்களை வேறு நாளில் தொடங்குவது நல்லது.";
    out.push({ key: "janma", title: `இன்று உங்கள் ஜென்ம நட்சத்திரம் — ${s.nakshatra}`, body, line: `இன்று உங்கள் ஜென்ம நட்சத்திரம் (${s.nakshatra}) — ${body}`, url: "/?open=daily", tag: "jn-janma" });
  }
  if (d.getDay() === 1 && rec.nakIdx != null) {
    const w = weekOutlook(rec, d, geo);
    if (w && (w.good.length || w.chandra.length)) {
      const parts = [];
      if (w.good.length) parts.push(`நல்ல நாட்கள்: ${w.good.join(", ")}`);
      if (w.chandra.length) parts.push(`சந்திராஷ்டமம்: ${w.chandra.join(", ")}`);
      const body = parts.join(" · ");
      out.push({ key: "weekly", title: "இந்த வாரம் உங்களுக்கு", body, line: `இந்த வாரம் — ${body}`, url: "/?open=calendar", tag: "jn-weekly" });
    }
  }
  return out;
}
