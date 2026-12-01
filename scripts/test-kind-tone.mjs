// கனிவான தொனி (src/kind-tone.js) — சொற்றொடர் விதிகள், enum பாதுகாப்பு, எண்/தேதி மாறாமை, சேவையக வெளியீட்டில் கடுஞ்சொல் இல்லை.
//   node scripts/test-kind-tone.mjs
import { kindText, deepSoften, PROTECT } from "../src/kind-tone.js";
import * as c from "../worker/src/compute.js";
import { buildAskAnswer, classifyQuestion } from "../worker/src/ask.js";

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) pass++; else { fail++; console.log("  FAIL:", label); } };

// 1. சொற்றொடர் விதிகள்
const cases = [
  ["⚠ திருமண வாழ்வில் சவால்கள்", "திருமண வாழ்வில் கவனம் தேவை"],
  ["சந்ததியில் தடை / தாமதம்", "சந்ததியில் தாமதம் வரலாம்"],
  ["கல்வியில் தடை / இடைவெளி", "கல்வியில் இடைவெளி வரலாம்"],
  ["ஆரோக்கியத்தில் கவனம் அவசியம்", "ஆரோக்கியத்தில் கவனம் தேவை"],
  ["திருமண வாழ்வில் தடை/பிரிவு சாத்தியம்", "திருமண வாழ்வில் தடைகள் வரலாம்; பொறுமை தேவை"],
  ["வாகனத்தில் விபத்து சாத்தியம்", "வாகனத்தில் பயணத்தில் கவனம்"],
  ["10ஆம் வீட்டு அதிபதி பலவீனம் (எதிரி வீடு)", "10ஆம் வீட்டு அதிபதி பலம் குறைவு (எதிரி வீடு)"],
  ["எதிரிகள் தோல்வி, புதிய வாய்ப்புகள்", "எதிரிகள் தோல்வி, புதிய வாய்ப்புகள்"],
  ["சாதக காலம் ஆக. 2027 — ஆக. 2028 · கேது – ராகு", "சாதக காலம் ஆக. 2027 — ஆக. 2028 · கேது – ராகு"],
];
for (const [inp, exp] of cases) { const got = kindText(inp); ok(got === exp, `kindText: ${inp} → ${got} (expected ${exp})`); }
// 12 பிரிவு / பிரிவு வாரியாக — "பிரிவு" (section) மாறக் கூடாது
ok(kindText("12 பிரிவு வாரியாக ஒரு வரி") === "12 பிரிவு வாரியாக ஒரு வரி", "section word untouched");
// enum பாதுகாப்பு
for (const w of PROTECT) ok(kindText(w) === w, "protect " + w);
ok(deepSoften({ effect: "அசுபம்", verdict: "பலவீனம்", desc: "தொழிலில் சவால்கள்" }).desc === "தொழிலில் கவனம் தேவை", "deepSoften prose key");
ok(deepSoften({ effect: "அசுபம்", verdict: "பலவீனம்" }).verdict === "பலவீனம்", "deepSoften keeps enum verdict");
ok(deepSoften({ name: "சவால்கள்" }).name === "சவால்கள்", "non-prose key untouched");
const shared = { desc: "நல்ல நாள்" }; ok(deepSoften({ a: shared }).a === shared, "unchanged branch keeps reference");
const dt = new Date(2026, 0, 1); ok(deepSoften({ start: dt }).start === dt, "Date kept");

// 2. எண்/தேதி மாறாமை — சொற்றொடர்களில் உள்ள இலக்கங்கள் அப்படியே
const digits = (s) => (String(s).match(/\d/g) || []).join("");
const HARSH = /⚠|விபத்து|ஆபத்து|நஷ்டம்|அழிவு|சவால்|கவனம் அவசியம்|தடை \/ தாமதம்|தடை\/பிரிவு|கஷ்டம்/;
const walk = (v, key, out, depth = 0) => {
  if (v == null || depth > 12) return;
  if (typeof v === "string") { if (key && ["verdict","summary","text","desc","advice","remedy","note","reason","answer","detail","lean","specialNote"].includes(key)) out.push(v); return; }
  if (typeof v !== "object" || v instanceof Date) return;
  if (Array.isArray(v)) { v.forEach((x) => walk(x, key, out, depth + 1)); return; }
  for (const k of Object.keys(v)) walk(v[k], k, out, depth + 1);
};
const births = [
  { dobISO: "1981-01-29", time24: "10:51", lat: 8.7642, lon: 78.1348, gender: "ஆண்" },
  { dobISO: "1985-06-15", time24: "04:20", lat: 13.0827, lon: 80.2707, gender: "பெண்" },
  { dobISO: "1992-11-03", time24: "22:05", lat: 11.0168, lon: 76.9558, gender: "ஆண்" },
];
for (const b of births) {
  const birth = { ...b, ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, name: "x" };
  const h = c.buildHoroscope(birth, null);
  const r = c.computeFullReport(h, birth);
  const ig = c.computeIntegrated(h, birth, null);
  const d = c.computeDailyBundle(h, r.dashaData, birth, null);
  const prose = []; walk(r.keyAreas, null, prose); walk(ig.categories, null, prose); walk(ig.overview, null, prose); walk(d, null, prose);
  const bad = prose.filter((s) => HARSH.test(s));
  ok(bad.length === 0, `${b.dobISO}: harsh words in prose — ${bad.slice(0, 3).join(" | ")}`);
  ok(prose.length > 50, `${b.dobISO}: prose collected (${prose.length})`);
  // verdict எண்கள்/வீடுகள்: engine மூல verdict-உடன் இலக்கங்கள் ஒன்றே
  for (const k of Object.keys(r.keyAreas)) { const a = r.keyAreas[k]; if (!a) continue; ok(digits(a.summary) === digits(kindText(a.summary)), `${k} summary digits stable`); }
  for (const q of ["என் திருமணம் எப்போது?", "ஆரோக்கியம் எப்படி?", "தொழில் முன்னேற்றம் எப்போது?"]) {
    const cat = classifyQuestion(q, ""); const cons = c.computeConsultation(h, birth, cat);
    const ans = buildAskAnswer(h, cons.dashaData, q, { ...cons, category: cat, name: "x" }).answer;
    ok(!HARSH.test(ans), `${b.dobISO}: ask answer soft (${q})`);
  }
}
console.log(`\nகனிவான தொனிச் சோதனை: ${pass} தேர்ச்சி, ${fail} தோல்வி`);
if (fail) process.exit(1);
