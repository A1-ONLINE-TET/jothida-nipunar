// மொழி அகராதிகள் (src/i18n/ta.js, en.js, hi.js) ஒன்றுக்கொன்று பொருந்துகின்றனவா என்ற சோதனை.
//   node scripts/test-i18n.mjs
import ta from "../src/i18n/ta.js";
import en from "../src/i18n/en.js";
import hi from "../src/i18n/hi.js";

let pass = 0, fail = 0;
const bad = (m) => { fail++; console.log("✗ " + m); };
const ok = () => { pass++; };
const D = { en, hi };
const vars = (s) => (String(s).match(/\{[a-zA-Z]+\}/g) || []).sort().join(",");
const TAMIL = /[஀-௿]/, DEVA = /[ऀ-ॿ]/, LATIN = /[A-Za-z]/;

for (const [code, dict] of Object.entries(D)) {
  for (const k of Object.keys(ta)) {
    if (!(k in dict)) { bad(`${code}: missing key "${k}"`); continue; }
    const a = ta[k], b = dict[k];
    if (Array.isArray(a)) { if (Array.isArray(b) && b.length === a.length && b.every((x) => typeof x === "string" && x.trim())) ok(); else bad(`${code}: "${k}" must be a list of ${a.length} items`); continue; }
    if (typeof b !== "string" || !b.trim()) { bad(`${code}: "${k}" is empty`); continue; }
    if (vars(a) !== vars(b)) bad(`${code}: "${k}" placeholders differ (${vars(a)} vs ${vars(b)})`); else ok();
  }
  for (const k of Object.keys(dict)) if (!(k in ta)) bad(`${code}: extra key "${k}" (not in ta.js)`); else ok();
}
// ஒரு மொழியில் வேறு மொழி எழுத்து கலக்கக் கூடாது
const flat = (d) => Object.entries(d).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map((s) => [k, s]));
// விலக்குகள்: AI, PDF, Google, SATHYA ASTRO (சின்னம்) — CLAUDE.md வடிவமைப்பு விதி
const ALLOW_LATIN = /\{[a-zA-Z]+\}|www\.sathyaastro\.com|\b(AI|PDF|Google|SATHYA|ASTRO|WhatsApp|STOP)\b/g; // brand/product names + own URL only
for (const [k, s] of flat(ta)) { if (DEVA.test(s) || LATIN.test(s.replace(ALLOW_LATIN, ""))) bad(`ta: "${k}" has non-Tamil letters: ${s}`); else ok(); }
for (const [k, s] of flat(en)) { if (TAMIL.test(s) || DEVA.test(s)) bad(`en: "${k}" has non-English letters: ${s}`); else ok(); }
for (const [k, s] of flat(hi)) { if (TAMIL.test(s) || LATIN.test(s.replace(ALLOW_LATIN, ""))) bad(`hi: "${k}" has non-Hindi letters: ${s}`); else ok(); }

// ── கலைச்சொல் அகராதி (terms.js) — ஒவ்வொரு வகையிலும் ஒவ்வொரு சொல்லுக்கும் en (Latin) + hi (Devanagari) ──
import { ALL_TERM_MAPS } from "../src/i18n/terms.js";
for (const [grp, map] of Object.entries(ALL_TERM_MAPS)) {
  for (const [taTerm, v] of Object.entries(map)) {
    if (!TAMIL.test(taTerm)) bad(`terms.${grp}: key "${taTerm}" not Tamil`); else ok();
    if (typeof v?.en !== "string" || !v.en.trim()) { bad(`terms.${grp}.${taTerm}: en missing`); continue; }
    if (typeof v?.hi !== "string" || !v.hi.trim()) { bad(`terms.${grp}.${taTerm}: hi missing`); continue; }
    if (TAMIL.test(v.en) || DEVA.test(v.en)) bad(`terms.${grp}.${taTerm}: en has non-Latin: ${v.en}`); else ok();
    if (TAMIL.test(v.hi) || LATIN.test(v.hi)) bad(`terms.${grp}.${taTerm}: hi has non-Devanagari: ${v.hi}`); else ok();
  }
}

console.log(fail ? `✗ ${fail} I18N CHECKS FAILED (${pass} passed)` : `✓ ALL ${pass} I18N CHECKS PASSED`);
if (fail) process.exit(1);
