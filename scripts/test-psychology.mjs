// ஆளுமை & உள்ளம் (src/psychology.js) சோதனை — அமைப்பு, தமிழ் தூய்மை, கடுஞ்சொல்/முறை விளக்கம் இல்லை, ஜாதகம் வாரியான வேறுபாடு (Barnum இல்லை).
// ஓட்ட: node scripts/test-psychology.mjs   (npm test-இல்)
import { buildHoroscope, computePersonalityReport } from "../worker/src/compute.js";
import { PSYCH_TABLES } from "../src/psychology.js";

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
  const all = [...p.strengths, ...p.growth, ...p.conjunctions];
  ok(new Set(all).size === all.length, `${b.t}: இரட்டிப்பு இல்லை`);
}

// ── வேறுபாடு (Barnum இல்லை): ஜாதகங்கள் ஒரே profile தரக் கூடாது ──
const sig = (p) => [p.essence, p.soulPurpose, p.mind].join("|");
const sigs = profiles.map(sig);
ok(new Set(sigs).size === profiles.length, "வேறுபாடு: 4 ஜாதகம் 4 வேறு profile");
ok(new Set(profiles.map((p) => p.soulPurpose)).size >= 3, "வேறுபாடு: ஆன்ம நோக்கம் ≥3 வகை");
ok(new Set(profiles.map((p) => p.essence)).size >= 3, "வேறுபாடு: சாராம்சம் ≥3 வகை");

console.log(fail ? `\nஉளவியல் சோதனை: ${fail} தோல்வி (${pass} சரி)` : `\n✓ ALL ${pass} PSYCHOLOGY CHECKS PASSED`);
process.exit(fail ? 1 : 0);
