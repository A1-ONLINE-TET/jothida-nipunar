// ஆளுமை & உள்ளம் (src/psychology.js) சோதனை — அமைப்பு, தமிழ் தூய்மை, கடுஞ்சொல்/முறை விளக்கம் இல்லை, ஜாதகம் வாரியான வேறுபாடு (Barnum இல்லை).
// ஓட்ட: node scripts/test-psychology.mjs   (npm test-இல்)
import { buildHoroscope, computePersonalityReport } from "../worker/src/compute.js";
import { PSYCH_TABLES, PSYCH_NEED_TABLES, personalityForNeed, pairPersonality } from "../src/psychology.js";

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  ✗", m); } };

const BIRTHS = [
  { t: "A", dobISO: "1981-01-29", time24: "10:51", lat: 8.7642, lon: 78.1348 },
  { t: "B", dobISO: "1995-07-14", time24: "08:20", lat: 9.9252, lon: 78.1198 },
  { t: "C", dobISO: "2003-10-19", time24: "21:15", lat: 13.0827, lon: 80.2707 },
  { t: "D", dobISO: "1990-04-05", time24: "14:30", lat: 11.0168, lon: 76.9558 },
];
const mk = (b) => ({ ...b, ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, gender: "ஆண்" });
const HARSH = /(சவால்|விபத்து|பலவீனம்|தோல்வி|கஷ்டம்|அழிவு|ஆபத்து)/;
const METHOD = /(அடிப்படையில்|சூத்திரம்|பராசர ஹோரை அத|கணிப்பு வலு|ஆராய்ந்து சொல்)/;
const strings = (o, out = []) => { if (typeof o === "string") out.push(o); else if (Array.isArray(o)) o.forEach((x) => strings(x, out)); else if (o && typeof o === "object") Object.values(o).forEach((x) => strings(x, out)); return out; };

// ── அட்டவணை முழுமை ──
ok(PSYCH_TABLES.LAGNA.length === 12 && PSYCH_TABLES.MOON_SIGN.length === 12 && PSYCH_TABLES.MOON_HOUSE.length === 12 && PSYCH_TABLES.SUN_HOUSE.length === 12, "அட்டவணை: 12 ராசி/வீடு");
ok(PSYCH_TABLES.NAK.length === 27, "அட்டவணை: 27 நட்சத்திரம்");
ok(PSYCH_TABLES.LAGNA_HABIT.length === 12 && PSYCH_TABLES.MOON_HABIT.length === 12, "அட்டவணை: பழக்கம் 12 லக்னம்/சந்திர ராசி");
ok(Object.keys(PSYCH_TABLES.ANGER).length === 4 && Object.keys(PSYCH_TABLES.ANGER_LAGNA_MALEFIC).length === 5, "அட்டவணை: கோபம் 4 பூதம் + 5 பாபர்");
ok(Object.keys(PSYCH_TABLES.STRONG_HABIT).length === 9 && Object.keys(PSYCH_TABLES.WEAK_HABIT).length === 9, "அட்டவணை: பழக்கம் 9 கிரகம்");
ok(Object.keys(PSYCH_TABLES.AK).length === 9 && Object.keys(PSYCH_TABLES.STRONG).length === 9 && Object.keys(PSYCH_TABLES.WEAK).length === 9, "அட்டவணை: 9 கிரகம் (ஆத்மகாரகன்/பலம்/மேம்பாடு)");
for (const s of strings(PSYCH_TABLES)) { ok(!/[A-Za-z]/.test(s), `அட்டவணை Latin: ${s.slice(0, 40)}`); ok(!HARSH.test(s), `அட்டவணை கடுஞ்சொல்: ${s.slice(0, 40)}`); }

// ── ஜாதகம் வாரியாக ──
const profiles = [];
for (const b of BIRTHS) {
  const birth = mk(b); const h = buildHoroscope(birth, null); const p = computePersonalityReport(h, birth);
  ok(p && typeof p === "object", `${b.t}: profile`);
  if (!p) continue;
  profiles.push(p);
  ok(typeof p.essence === "string" && p.essence.length > 10, `${b.t}: சாராம்சம்`);
  ok(typeof p.mind === "string" && p.mind.length > 10, `${b.t}: மனம்`);
  ok(Array.isArray(p.strengths) && p.strengths.length >= 1 && p.strengths.length <= 4, `${b.t}: பலம் 1–4`);
  ok(typeof p.soulPurpose === "string" && p.soulPurpose.length > 10, `${b.t}: ஆன்ம நோக்கம்`);
  ok(Array.isArray(p.growth) && p.growth.length >= 1 && p.growth.length <= 4, `${b.t}: வளர்ச்சி 1–4`);
  ok(Array.isArray(p.behavior) && p.behavior.length === 2 && p.behavior.every((x) => x.label && x.text), `${b.t}: நடத்தை 2`);
  ok(Array.isArray(p.habits) && p.habits.length >= 3 && p.habits.length <= 6 && new Set(p.habits).size === p.habits.length, `${b.t}: பழக்கம் 3–6, இரட்டிப்பு இல்லை`);
  ok(p.habits.some((x) => /கோப/.test(x)), `${b.t}: கோபப் போக்கு ஒரு வரி`);
  ok(Array.isArray(p.conjunctions) && p.conjunctions.length <= 2, `${b.t}: சேர்க்கை ≤2 (குழப்பம் வேண்டாம்)`);
  ok(p.factors && p.factors.lagna && p.factors.moon && p.factors.atmakaraka, `${b.t}: காரணிகள்`);
  const { factors, ...shown } = p; // factors = உரிமையாளர்/debug; திரை உரை மட்டும் சோதிக்க
  for (const s of strings(shown)) {
    ok(!/[A-Za-z]/.test(s), `${b.t} Latin: ${s.slice(0, 50)}`);
    ok(!HARSH.test(s), `${b.t} கடுஞ்சொல்: ${s.slice(0, 50)}`);
    ok(!METHOD.test(s), `${b.t} முறை விளக்கம்: ${s.slice(0, 50)}`);
    ok(!/undefined|NaN|\[object/.test(s), `${b.t} undefined: ${s.slice(0, 50)}`);
  }
  // இரட்டிப்பு இல்லை (ஒரே வரி இரு பட்டியலில் வராது)
  const all = [...p.strengths, ...p.growth, ...p.conjunctions, ...p.behavior.map((b) => b.text), ...p.habits];
  ok(new Set(all).size === all.length, `${b.t}: இரட்டிப்பு இல்லை`);
}

// ── வேறுபாடு (Barnum இல்லை): ஜாதகங்கள் ஒரே profile தரக் கூடாது ──
const sig = (p) => [p.essence, p.soulPurpose, p.mind].join("|");
const sigs = profiles.map(sig);
ok(new Set(sigs).size === profiles.length, "வேறுபாடு: 4 ஜாதகம் 4 வேறு profile");
ok(new Set(profiles.map((p) => p.soulPurpose)).size >= 3, "வேறுபாடு: ஆன்ம நோக்கம் ≥3 வகை");
ok(new Set(profiles.map((p) => p.essence)).size >= 3, "வேறுபாடு: சாராம்சம் ≥3 வகை");


// ── கட்டம் 2: பிரிவு வாரியான இயல்பு (அரட்டை/PDF) + மனப் பொருத்தம் ──
for (const s of strings(PSYCH_NEED_TABLES)) { ok(!/[A-Za-z]/.test(s), `தேவை அட்டவணை Latin: ${s.slice(0, 40)}`); ok(!HARSH.test(s), `தேவை அட்டவணை கடுஞ்சொல்: ${s.slice(0, 40)}`); ok(!METHOD.test(s), `தேவை அட்டவணை முறை விளக்கம்: ${s.slice(0, 40)}`); }
ok(Object.keys(PSYCH_NEED_TABLES.NEED_EL).length === 8 && Object.values(PSYCH_NEED_TABLES.NEED_EL).every((t) => Object.keys(t).length === 4), "தேவை அட்டவணை: 8 பிரிவு × 4 தத்துவம்");
ok(Object.keys(PSYCH_NEED_TABLES.NEED_Q).length === 3 && Object.values(PSYCH_NEED_TABLES.NEED_Q).every((t) => Object.keys(t).length === 3), "தேவை அட்டவணை: 3 பிரிவு × 3 இயல்பு");
ok(Object.keys(PSYCH_NEED_TABLES.PAIR_EL).length === 10 && Object.keys(PSYCH_NEED_TABLES.PAIR_Q).length === 6, "மனப் பொருத்தம்: 10 தத்துவ இணை + 6 இயல்பு இணை");
const CATS = ["marriage", "career", "wealth", "health", "education", "children", "travel", "property", "business", "family", "spirituality", "general", "foreign", "finance", "self"];
for (const cat of CATS) {
  const outs = profiles.map((p) => personalityForNeed(p, cat));
  for (const [i, o] of outs.entries()) {
    ok(Array.isArray(o) && o.length >= 2 && o.length <= 3, `${cat}/${BIRTHS[i].t}: 2–3 வரி`);
    for (const l of o || []) { ok(typeof l === "string" && l.length > 15 && !/[A-Za-z]/.test(l) && !HARSH.test(l) && !/undefined|NaN/.test(l), `${cat}/${BIRTHS[i].t}: வரி சுத்தம் — ${String(l).slice(0, 40)}`); }
    ok(new Set(o || []).size === (o || []).length, `${cat}/${BIRTHS[i].t}: இரட்டிப்பு இல்லை`);
    ok(!(o || []).some((l) => /முடிவெடுப்பில் முடிவுகளில்/.test(l)), `${cat}/${BIRTHS[i].t}: "முடிவெடுப்பில் முடிவுகளில்" இரட்டிப்புச் சொல் இல்லை`);
  }
  ok(new Set(outs.map((o) => (o || []).join("|"))).size >= 3, `${cat}: 4 ஜாதகம் → ≥3 வேறு அணுகுமுறை (Barnum இல்லை)`);
}
ok(personalityForNeed(profiles[0], "yogas") === null && personalityForNeed(profiles[0], "doshas") === null, "யோகம்/தோஷம் பிரிவுக்கு இயல்பு வரி இல்லை");
ok(personalityForNeed(null, "marriage") === null, "profile இல்லை → null");
// மனப் பொருத்தம்
const pairs = [[0, 1], [1, 2], [2, 3], [0, 3]].map(([a, b]) => pairPersonality(profiles[a], profiles[b], { a: "அ", b: "ஆ" }));
for (const [i, pr] of pairs.entries()) {
  ok(pr && pr.headline && Array.isArray(pr.lines) && pr.lines.length === 2 && pr.stress && pr.a && pr.b && pr.a.essence && pr.b.stress, `இணை ${i}: அமைப்பு (headline, 2 வரி, அழுத்தம், இருவர்)`);
  for (const l of strings(pr)) ok(!/[A-Za-z]/.test(l) && !HARSH.test(l), `இணை ${i}: சுத்தம் — ${l.slice(0, 40)}`);
  ok(/^(ஒத்த|இயல்பாக இணையும்|ஒருவரையொருவர் நிறைவு செய்யும்) உணர்வு மொழி$/.test(pr.headline), `இணை ${i}: தலைப்பு 3 வகையில் ஒன்று`);
  ok((pr.stress.includes(" அ ") && pr.stress.includes(" ஆ ")) || pr.stress.includes("இருவரும்"), `இணை ${i}: அழுத்த வரியில் இருவர் பெயர் (அல்லது "இருவரும்")`);
  ok(!/நீங்கள்|வீர்கள்|உங்கள்/.test(pr.stress), `இணை ${i}: அழுத்த வரி படர்க்கை`);
}
ok(pairPersonality(profiles[0], null) === null, "இணை: ஒருவர் இல்லை → null");

console.log(fail ? `\nஉளவியல் சோதனை: ${fail} தோல்வி (${pass} சரி)` : `\n✓ ALL ${pass} PSYCHOLOGY CHECKS PASSED`);
process.exit(fail ? 1 : 0);
