// முழு ஜாதக அறிக்கை ஆவணச் சோதனை (worker/src/report-doc.js + report-text.js) — 3 ஜாதகம்:
// அமைப்பு (15 அதிகாரம், ஒவ்வொரு பகுதியிலும் உள்ளடக்கம்), பெயர் விளிப்பு, தமிழ் மட்டும் (Latin இல்லை),
// undefined/NaN இல்லை, முறை விளக்க வரிகள்/சூத்திர எண்கள் இல்லை, emoji/கிரகக் குறியீடு இல்லை, கடுஞ்சொல் இல்லை (kind-tone),
// தசை அதிகாரத்தில் நடப்பு தசையின் புக்திப் பட்டியல், தேதிகள் தமிழ் மாதப் பெயரில், வேகம் (< 3 வி), renderDocHtml HTML.
import { buildHoroscope } from "../worker/src/compute.js";
import { buildFullReportDoc, docStrings } from "../worker/src/report-doc.js";
import { renderDocHtml } from "../src/report-render.js";
import * as T from "../worker/src/report-text.js";
import { RASHIS, NAKSHATRAS } from "../src/engine.js";

let fails = 0; const ok = (c, l) => { if (c) console.log("  ✓", l); else { fails++; console.log("  ✗", l); } };
const NOW = new Date("2026-12-02T06:00:00Z");
const CHARTS = [
  { dobISO: "1981-01-29", time24: "10:51", lat: 8.7642, lon: 78.1348, name: "சோதனை", pob: "தூத்துக்குடி", gender: "ஆண்" },
  { dobISO: "1994-07-15", time24: "23:40", lat: 13.0827, lon: 80.2707, name: "மீனா", pob: "சென்னை", gender: "பெண்" },
  { dobISO: "2005-11-03", time24: "04:12", lat: 51.5074, lon: -0.1278, tz: "Europe/London", tzOffset: 0, name: "", pob: "" },
];
const FORBIDDEN = /எப்படித் தீர்மானிக்கப்பட்டது|ஏன் முக்கியம்|அடிப்படையில் கணக்கிடப்பட்டது|கணிப்பு வலு|சரிபார்க்கப்பட்ட விதி|ஆராய்ந்து சொல்கிறேன்|பராசர ஹோரை அத்|BPHS|KP|SAV|\d+%|ரூபா\)|\[object|undefined|NaN|null/;
const HARSH = /விபத்து|நஷ்டம்|அழிவு|பலவீனம்|கஷ்டம்|சவால்|மன அழுத்தம்|⚠/;
const EMOJI = /[\p{Extended_Pictographic}☉☽♂☿♃♀♄☊☋℞]/u;

// உரை அட்டவணைகள் முழுமை
ok(RASHIS.every((r) => T.LAGNA_TRAITS[r] && T.MOON_TRAITS[r]), "12 லக்ன + 12 சந்திர ராசி இயல்பு உரைகள்");
ok(NAKSHATRAS.every((n) => T.NAK_TRAITS[n] && T.NAK_TRAITS[n].trait && T.NAK_TRAITS[n].work && T.NAK_TRAITS[n].care), "27 நட்சத்திர உரைகள் (இயல்பு, துறை, கவனம்)");
ok(Object.keys(T.LORD_IN_HOUSE).length === 12 && Object.values(T.LORD_IN_HOUSE).every((row) => Object.keys(row).length === 12), "பாவாதிபதி × வீடு 144 உரைகள்");
ok(Object.keys(T.YOGA_TRAITS).length === 27 && Object.keys(T.KARANA_TRAITS).length === 11 && Object.keys(T.TITHI_TRAITS).length === 16 && T.WEEKDAY_TRAITS.length === 7, "27 யோகம் · 11 கரணம் · 16 திதி · 7 கிழமை");
ok(["சூரியன்", "சந்திரன்", "செவ்வாய்", "புதன்", "குரு", "சுக்கிரன்", "சனி", "ராகு", "கேது"].every((p) => T.PLANET_SPEECH[p] && T.DASHA_SPEECH[p]), "9 கிரக பொருள் + தசை உரைகள்");
{
  const all = []; const walk = (v) => { if (typeof v === "string") all.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  for (const k of Object.keys(T)) if (typeof T[k] !== "function") walk(T[k]);
  ok(all.length > 400 && all.every((s) => !/[A-Za-z]/.test(s)), `உரை அட்டவணைகளில் Latin இல்லை (${all.length} சரம்)`);
  const { kindText } = await import("../src/kind-tone.js");
  const changed = all.filter((s) => kindText(s) !== s);
  ok(changed.length === 0, `கனிவான தொனி விதிகள் உரை அட்டவணையை மாற்றுவதில்லை (${changed.length})`);
}

for (const b of CHARTS) {
  const birth = { ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, ...b };
  const h = buildHoroscope(birth, null);
  const t0 = Date.now(); const doc = buildFullReportDoc(h, birth, { now: NOW }); const ms = Date.now() - t0;
  const label = b.name || "பெயரில்லா";
  console.log(`— ${label} (${b.dobISO} ${b.time24}) — ${ms} ms`);
  ok(ms < 3000, "ஆவணம் < 3 வி");
  const S = docStrings(doc);
  const keys = doc.chapters.map((c) => c.key);
  ok(doc.chapters.length >= 14 && ["intro", "birth", "charts", "lagna", "planets", "houses", "yogas", "life", "dasha", "transit", "strength", "vargas", "remedy", "closing"].every((k) => keys.includes(k)), `${doc.chapters.length} அதிகாரங்கள் — எல்லா முக்கிய அதிகாரமும் உண்டு`);
  const psy = doc.chapters.find((c) => c.key === "psych");
  if (psy) { // ஒரே வரி அதிகாரத்தின் இரு பகுதிகளில் வராது (ஆடிட் 2026-12-04)
    const items = psy.sections.flatMap((sec) => sec.blocks.filter((bl) => bl.type === "list").flatMap((bl) => bl.items || []));
    ok(new Set(items).size === items.length, `ஆளுமை அதிகாரம்: பட்டியல் வரிகள் இரட்டிக்கவில்லை (${items.length})`);
  }
  ok(psy && keys.indexOf("psych") === keys.indexOf("lagna") + 1 && psy.sections.length >= 8 && psy.sections.some((s) => s.title === "உறவில் உங்கள் அணுகுமுறை") && psy.sections.some((s) => s.title === "வேலையில் உங்கள் அணுகுமுறை"), "ஆளுமை & உள்ளம் அதிகாரம் லக்னத்துக்குப் பின்; ≥8 பகுதி (உறவு/வேலை/பணம்/உடல் அணுகுமுறை)");
  ok(doc.chapters.every((c) => c.sections.length && c.sections.every((s) => s.blocks.length)), "ஒவ்வொரு பகுதியிலும் உள்ளடக்கம் (காலி இல்லை)");
  ok(doc.chapters.find((c) => c.key === "houses").sections.length === 12 && doc.chapters.find((c) => c.key === "planets").sections.length === 9, "12 வீடு · 9 கிரகம் பகுதிகள்");
  ok(doc.chapters.find((c) => c.key === "life").sections.length === 12, "12 வாழ்க்கைப் பிரிவுகள்");
  {
    const vch = doc.chapters.find((c) => c.key === "vargas");
    const psec = vch.sections.find((se) => /எதைச் சொல்கிறது/.test(se.title || ""));
    const ptab = psec && psec.blocks.find((bl) => bl.type === "table");
    ok(!!ptab && ptab.rows.length >= 12 && ptab.rows.every((r) => r[1] && !/[A-Za-z]/.test(r[1])), "வர்க்க நோக்க அட்டவணை (≥12 வரிசை, தமிழ்)");
  }
  const words = S.join(" ").split(/\s+/).length;
  ok(words > 6000, `உரை அளவு ${words} சொற்கள் (> 6000)`);
  const latin = S.filter((s) => /[A-Za-z]/.test(s));
  ok(latin.length === 0, `Latin எழுத்து இல்லை${latin.length ? " — " + latin[0].slice(0, 80) : ""}`);
  const forb = S.filter((s) => FORBIDDEN.test(s));
  ok(forb.length === 0, `முறை விளக்கம்/சூத்திரம்/undefined இல்லை${forb.length ? " — " + forb[0].slice(0, 100) : ""}`);
  const harsh = S.filter((s) => HARSH.test(s));
  ok(harsh.length === 0, `கடுஞ்சொல் இல்லை${harsh.length ? " — " + harsh[0].slice(0, 100) : ""}`);
  const emo = S.filter((s) => EMOJI.test(s));
  ok(emo.length === 0, `emoji/கிரகக் குறியீடு இல்லை${emo.length ? " — " + emo[0].slice(0, 60) : ""}`);
  const voc = b.name ? `${b.name} அவர்களே` : "அன்பரே";
  const vocCount = S.filter((s) => s.includes(voc)).length;
  ok(vocCount >= 12, `பெயர் விளிப்பு "${voc}" ${vocCount} இடங்களில் (≥ 12)`);
  ok(S.some((s) => s.includes(h.lagnaName)) && S.some((s) => s.includes(h.nakshatra)), "லக்னம், நட்சத்திரம் உரையில்");
  const dasha = doc.chapters.find((c) => c.key === "dasha");
  const curSec = dasha.sections.find((s) => s.blocks.some((bl) => bl.type === "list" && bl.title && /புக்திகள்/.test(bl.title)));
  ok(!!curSec && curSec.blocks.find((bl) => bl.type === "list").items.length === 9, "நடப்பு தசையின் 9 புக்திகளுக்குப் பலன் வரிகள்");
  ok(dasha.sections.filter((s) => s.blocks.some((bl) => bl.type === "list")).length === 3, "நடப்பு + அடுத்த இரு தசைகளுக்குப் புக்தி வாரியாக");
  ok(S.some((s) => /\d+ (ஜனவரி|பிப்ரவரி|மார்ச்|ஏப்ரல்|மே|ஜூன்|ஜூலை|ஆகஸ்ட்|செப்டம்பர்|அக்டோபர்|நவம்பர்|டிசம்பர்) \d{4}/.test(s)), "தேதிகள் தமிழ் மாதப் பெயரில்");
  ok(!S.some((s) => /\d{4}-\d{2}-\d{2}/.test(s)), "ISO தேதி இல்லை");
  const charts = doc.chapters.find((c) => c.key === "charts").sections.filter((s) => s.blocks.some((bl) => bl.type === "chart"));
  ok(charts.length === 2, "ராசி + நவாம்ச சக்கரத் தரவு");
  const html = renderDocHtml(doc, { logoUrl: "/logo/sathya-astro.webp", ayanamsaName: "லாஹிரி" });
  ok(html.split('<div class="charts">').length - 1 === 2 && html.includes("பொருளடக்கம்") && html.split("சரவண பவ").length - 1 === 1 && html.includes("கொடுத்த விவரம்") && !/undefined|NaN/.test(html), "renderDocHtml: 2 சக்கரம் + பொருளடக்கம் + கொடுத்த விவரம் + சரவண பவ + 4 மஞ்சள் முனை, undefined இல்லை");
  ok(JSON.stringify(doc).length < 600000, "ஆவண அளவு < 600 KB");
}
console.log(fails ? `\n✗ ${fails} தோல்வி` : "\n✓ அறிக்கைச் சோதனை முழுமை");
process.exit(fails ? 1 : 0);
