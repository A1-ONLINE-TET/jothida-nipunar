// ═══════════════════════════════════════════════════════════════════
// கட்டண PDF அறிக்கைகள் — குழந்தைப் பெயர் சூட்டல் நாட்கள் · நிகழ்வு முகூர்த்த அறிக்கை (2026-12-05). server-only.
// புதிய ஜோதிட விதி இல்லை: நாள் தேர்வு = `computeMonthMuhurta` (activityFit — Raman + Kalaprakasika, தாரா பலம், சந்திராஷ்டமம், பஞ்சகம்),
// அந்த நாளின் நல்ல நேரம்/ராகு காலம் = `dayPanchangFor` (WhatsApp தினசரிப் பஞ்சாங்கத்தின் அதே கணக்கு — கௌரி நல்ல பாகங்கள் − ராகு/எம/குளிகை).
// இடம் இந்திய நேர மண்டலத்துக்குள் இல்லையெனில் சென்னை (நாட்காட்டியின் அதே விதி) — வெளியீட்டில் `place: "chennai"`.
// ═══════════════════════════════════════════════════════════════════
import { computeMonthMuhurta } from "./compute.js";
import { dayPanchangFor } from "./wa-daily.js";
import { ACTIVITIES, ACTIVITY_LABELS } from "./muhurta-activities.js";
import { NAKSHATRAS, RASHIS } from "../../src/engine.js";

const CHENNAI = { lat: 13.0827, lon: 80.2707 };
// IST கடிகாரத்துடன் பொருந்தும் இடம் மட்டும் (dayPanchangFor/நாட்காட்டி IST-இல்)
export function istPlace(lat, lon) {
  const ok = typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 40 && Math.abs(lon / 15 - 5.5) <= 1.5;
  return ok ? { lat, lon, place: "given" } : { ...CHENNAI, place: "chennai" };
}
// நட்சத்திரம் + பாதம் → சந்திர ராசி (ஒரு ராசி = 9 பாதம்)
export const rashiOfPada = (nakIdx, pada) => Math.floor((nakIdx * 4 + (pada - 1)) / 9);

const isoOf = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const parseISO = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "")); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null; };

// [start, start+days) நாட்களில் `activity` பொருத்தம் — நல்லது (முழுமையாக), நடுத்தரம் (குறைவாக இருந்தால் மட்டும்)
function scan({ activity, nakIdx, moonRashi, lat, lon, start, days, maxGood = 40, maxMid = 8 }) {
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + days);
  const good = [], mid = [];
  for (let y = start.getFullYear(), m = start.getMonth(); new Date(y, m, 1) < end; m === 11 ? (y++, m = 0) : m++) {
    const month = computeMonthMuhurta(y, m, lat, lon, nakIdx, moonRashi, null);
    for (const day of month) {
      const dt = new Date(y, m, day.d);
      if (dt < start || dt >= end || !day.fit || !day.fit[activity]) continue;
      const f = day.fit[activity];
      const row = { iso: isoOf(y, m, day.d), weekday: day.vaaram, tamil: day.tamil ? `${day.tamil.month} ${day.tamil.day}` : "", tithi: day.tithiName, paksham: day.paksham,
        nakshatra: day.nakshatra, why: f.why };
      if (f.verdict === "good" && good.length < maxGood) good.push(row);
      else if (f.verdict === "mid" && !day.chandrashtama && mid.length < maxMid * 4) mid.push(row);
    }
  }
  // நல்ல நாட்களுக்கு நேரம் (நல்ல நேரம் / ராகு காலம் / எமகண்டம்)
  for (const r of good) {
    try { const p = dayPanchangFor(lat, lon, new Date(`${r.iso}T12:00:00`)); r.good = p.good || ""; r.rahu = p.rahu || ""; r.yama = p.yama || ""; r.sunrise = p.sunrise || ""; } catch (_) { /* நேரம் இல்லாமல் */ }
  }
  return { good, mid: good.length >= 6 ? [] : mid.slice(0, maxMid) };
}

/** குழந்தைப் பெயர் சூட்டல் நாட்கள் — குழந்தையின் நட்சத்திரம்/பாதம் (தாரா பலம் + சந்திராஷ்டமம்), அடுத்த `days` நாள் */
export function computeNamingReport({ nakIdx, pada, lat, lon, startISO, days = 60 }) {
  const P = istPlace(lat, lon);
  const start = parseISO(startISO) || new Date();
  const moonRashi = rashiOfPada(nakIdx, pada);
  const r = scan({ activity: "naming", nakIdx, moonRashi, lat: P.lat, lon: P.lon, start, days, maxGood: 20 });
  return { nakIdx, pada, nakshatra: NAKSHATRAS[nakIdx], rashi: RASHIS[moonRashi], start: isoOf(start.getFullYear(), start.getMonth(), start.getDate()), days, place: P.place, ...r };
}

/** நிகழ்வு முகூர்த்த அறிக்கை — ஒருவரின் நட்சத்திரம்/சந்திர ராசிக்கு, `months` மாதம் */
export function computeMuhurthamReport({ activity, nakIdx, moonRashi, lat, lon, startISO, months = 6 }) {
  const P = istPlace(lat, lon);
  const s = parseISO(startISO) || new Date();
  const start = new Date(s.getFullYear(), s.getMonth(), s.getDate());
  const end = new Date(start.getFullYear(), start.getMonth() + months, start.getDate());
  const days = Math.round((end - start) / 86400000);
  const r = scan({ activity, nakIdx, moonRashi, lat: P.lat, lon: P.lon, start, days, maxGood: 40 });
  return { activity, label: ACTIVITY_LABELS[activity], nakIdx, nakshatra: NAKSHATRAS[nakIdx], rashi: RASHIS[moonRashi], start: isoOf(start.getFullYear(), start.getMonth(), start.getDate()), months, place: P.place, ...r };
}
export const REPORT_ACTIVITIES = ACTIVITIES.filter((a) => a !== "naming");
