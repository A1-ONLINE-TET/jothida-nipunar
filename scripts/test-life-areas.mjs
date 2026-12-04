// ═══════════════════════════════════════════════════════════════════
// வாழ்க்கைப் பிரிவு engine-கள் (life-areas.js) — structure, invariants, rule triggers, Tamil-only (2026-12-01)
// Runs through the real Worker orchestrator so vargas/arudha/karakas/yogas reach the analyzers.
// ═══════════════════════════════════════════════════════════════════
import * as c from "../worker/src/compute.js";
import * as la from "../src/life-areas.js";

let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.error(`✗ ${name}`); } };
const LATIN = /[A-Za-z]/;
const KEYS = ["children", "education", "wealth", "property", "foreign", "business", "family", "self", "spirituality"];
const PLANETS = ["சூரியன்", "சந்திரன்", "செவ்வாய்", "புதன்", "குரு", "சுக்கிரன்", "சனி", "ராகு", "கேது"];

const births = [
  { dobISO: "1981-01-29", time24: "10:51", lat: 8.7642, lon: 78.1348, gender: "ஆண்" },
  { dobISO: "1963-08-07", time24: "21:14", lat: 21.45, lon: 83.967, gender: "ஆண்" },
  { dobISO: "1985-06-15", time24: "04:20", lat: 13.0827, lon: 80.2707, gender: "பெண்" },
  { dobISO: "1999-12-31", time24: "23:58", lat: 28.6, lon: 77.2, gender: null },
  { dobISO: "2010-03-01", time24: "06:00", lat: 11.0, lon: 77.0, gender: "பெண்" },
];
for (const b of births) {
  const birth = { ...b, ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, name: "" };
  const h = c.buildHoroscope(birth, null);
  const r = c.computeFullReport(h, birth);
  const ka = r.keyAreas;
  ok(`${b.dobISO}: 12 key areas present`, ka && ["marriage", "health", "career", ...KEYS].every((k) => ka[k] && typeof ka[k] === "object"));
  for (const k of KEYS) {
    const a = ka[k];
    ok(`${b.dobISO} ${k}: shape`, a && typeof a.area === "string" && typeof a.verdict === "string" && typeof a.summary === "string" && Array.isArray(a.factors) && Array.isArray(a.chips) && /^#[0-9a-f]{6}$/i.test(a.verdictColor));
    ok(`${b.dobISO} ${k}: score = Σ weights`, a.score === a.factors.reduce((s, f) => s + f.weight, 0));
    ok(`${b.dobISO} ${k}: weights are small integers`, a.factors.every((f) => Number.isInteger(f.weight) && Math.abs(f.weight) <= 2));
    ok(`${b.dobISO} ${k}: at least 3 factors`, a.factors.length >= 3);
    ok(`${b.dobISO} ${k}: Tamil-only text`, !LATIN.test(a.area + a.verdict + a.summary + a.factors.map((f) => f.text).join("") + a.chips.map((x) => x.label).join("")));
    ok(`${b.dobISO} ${k}: chips tones valid`, a.chips.every((x) => ["good", "warn", "bad", "info"].includes(x.tone)));
    ok(`${b.dobISO} ${k}: no doubled planet name`, a.factors.every((f) => !PLANETS.some((p) => f.text.includes(`${p} ${p}`))));
    ok(`${b.dobISO} ${k}: no method words`, !/அடிப்படையில்|எப்படி|ஏன்|சூத்திரம்|பராசர|BPHS/.test(a.summary + a.factors.map((f) => f.text).join("")));
  }
  // integrated report now carries the deep verdict for every life category
  const full = c.computeIntegrated(h, birth, null);
  ok(`${b.dobISO}: integrated life categories all use the deep verdict`, full.categories.filter((x) => x.kind === "life").every((x) => x.verdictSource === "deep"));
  // chat consultation aliases
  const cons = c.computeConsultation(h, birth, "travel");
  ok(`${b.dobISO}: consultation keyAreas has travel/general aliases`, cons.keyAreas && cons.keyAreas.travel === cons.keyAreas.foreign && cons.keyAreas.general === cons.keyAreas.self);
}

// ── rule triggers on constructed charts (whole-sign; lagna Aries) ──
const mkChart = (positions) => { // positions: { ta: rashiIdx }
  const placements = PLANETS.map((ta) => { const r = positions[ta] ?? 0; return { ta, rashiIdx: r, rashi: "", degExact: 15, isCombust: false, isRetrograde: false, nakIdx: 0, pada: 1 }; });
  return { lagna: 0, placements };
};
const strongAll = PLANETS.map((ta) => ({ ta, score: 6, status: "—" }));
{ // BPHS 16.1–3: 5th lord (Sun for Aries lagna) in the 8th → negative; in the 5th (own) → positive
  const bad = la.analyzeChildren(mkChart({ "சூரியன்": 7, "குரு": 0 }), strongAll, {});
  const good = la.analyzeChildren(mkChart({ "சூரியன்": 4, "குரு": 4 }), strongAll, {});
  ok("children: 5L in 8th scores below 5L in own 5th", bad.score < good.score && bad.factors.some((f) => f.text.includes("8-ஆம் வீட்டில்") && f.weight < 0) && good.factors.some((f) => f.text.includes("ஆட்சி") && f.weight > 0));
  ok("children: Rahu in 5th → chip", la.analyzeChildren(mkChart({ "ராகு": 4, "கேது": 10 }), strongAll, {}).chips.some((x) => x.label.includes("ராகு")));
}
{ // 2026-12-04 children audit (owner's chart: Scorpio lagna, Jupiter = 5L + putra karaka in 12th, two sons born 2009/2012 → old engine said "தடை/தாமதம்" with −8 from one planet)
  const sco = { lagna: 7, placements: mkChart({ "குரு": 6, "சூரியன்": 8, "சந்திரன்": 0, "செவ்வாய்": 5, "புதன்": 9, "சுக்கிரன்": 9, "சனி": 5, "ராகு": 2, "கேது": 8 }).placements };
  const weakAll = PLANETS.map((ta) => ({ ta, score: 3.5, status: "எதிரி வீடு" }));
  const ch = la.analyzeChildren(sco, weakAll, { vargas: { d7: PLANETS.map((ta) => ({ ta, d7Rashi: ta === "குரு" ? 9 : 0 })) }, vargaLagna: { d7: 7 }, karakas: [{ ta: "புத்ரகாரகன்", planet: "குரு" }] });
  const jupNeg = ch.factors.filter((f) => f.weight < 0 && f.text.includes("குரு"));
  ok("children: Jupiter as 5L counted once per kind (placement + varga only)", jupNeg.length <= 3 && !ch.factors.some((f) => f.text.startsWith("புத்திர காரகன்")) && !ch.factors.some((f) => f.text.startsWith("புத்ரகாரகன்")));
  ok("children: single-planet negatives never give the lowest verdict", ch.score <= -2 && ch.verdictColor !== "#cc1a1a" && ch.verdict.includes("தசையைப் பொறுத்தது"));
  ok("children: summary has no medical wording", !/மருத்துவ/.test(ch.summary));
  // shadbala (ctx.shadBala) overrides grahaBala for strength — same measure as calcEventTiming
  const sb = la.analyzeChildren(sco, weakAll, { shadBala: PLANETS.map((ta) => ({ ta, total: 470, required: 390, status: "பலமுள்ளது" })) });
  ok("children: shadbala strength used when present", sb.factors.some((f) => f.text.includes("5-ஆம் அதிபதி குரு பலம்") && f.weight > 0));
  // two independent negative sources (Saturn 5L in 8th + Ketu in 5th) still reach the lowest verdict
  const two = la.analyzeChildren(mkChart({ "சூரியன்": 7, "கேது": 4, "ராகு": 10, "குரு": 7 }), strongAll, {});
  ok("children: two different planets negative → lowest verdict still possible", two.score <= -2 && two.verdictColor === "#cc1a1a");
}
{ // BPHS 13.4: 2L–11L exchange (Aries: 2L Venus in Aquarius, 11L Saturn in Taurus)
  const w = la.analyzeWealth(mkChart({ "சுக்கிரன்": 10, "சனி": 1 }), strongAll, {});
  ok("wealth: 2–11 exchange detected", w.chips.some((x) => x.label === "தன பரிவர்த்தனை") && w.factors.some((f) => f.text.includes("பரிவர்த்தனை") && f.weight === 2));
  // BPHS 42.2: lagna lord (Mars) in 12th, 12th lord (Jupiter) in lagna with a maraka lord (Venus = 2L and 7L) → penury chip
  const pen = la.analyzeWealth(mkChart({ "செவ்வாய்": 11, "குரு": 0, "சுக்கிரன்": 0 }), strongAll, {});
  ok("wealth: penury yoga (42.2) detected", pen.details.penury === true && pen.chips.some((x) => x.label.includes("தரித்திர")));
  ok("wealth: dhana yoga from yogas list", la.analyzeWealth(mkChart({}), strongAll, { yogas: [{ name: "தன யோகம்" }] }).chips.some((x) => x.label === "தன யோகம்"));
}
{ // BPHS 79.2: four planets in one sign → ascetic chip
  const sp = la.analyzeSpirituality(mkChart({ "சூரியன்": 8, "புதன்": 8, "சுக்கிரன்": 8, "சனி": 8 }), strongAll, {});
  ok("spirituality: four planets in one sign → பிரவ்ரஜ்யா chip", sp.chips.some((x) => x.label === "பிரவ்ரஜ்யா யோகம்"));
}
{ // BPHS 15.4: 4L (Moon) with 10L (Saturn) in a kendra → mansion chip
  const pr = la.analyzeProperty(mkChart({ "சந்திரன்": 9, "சனி": 9 }), strongAll, {});
  ok("property: 4L+10L in kendra → மாளிகை chip", pr.chips.some((x) => x.label === "மாளிகை யோகம்"));
}
{ // BPHS 23.11: 12th & 12L with malefics → foreign indication strong; 23.12 benefic in 12 → stays home
  const f1 = la.analyzeForeign(mkChart({ "சனி": 11, "குரு": 7, "செவ்வாய்": 7 }), strongAll, {});
  const f2 = la.analyzeForeign(mkChart({ "சுக்கிரன்": 11, "குரு": 4 }), strongAll, {});
  ok("foreign: malefic 12th/12L scores above benefic 12th", f1.score > f2.score && f1.chips.some((x) => x.label.includes("வலு")));
}
{ // BPHS 12.1: lagna lord in 8th → negative; in lagna → positive
  const s1 = la.analyzeSelf(mkChart({ "செவ்வாய்": 7 }), strongAll, {}), s2 = la.analyzeSelf(mkChart({ "செவ்வாய்": 0 }), strongAll, {});
  ok("self: lagna lord in 8th below lagna lord in lagna", s1.score < s2.score);
}
{ // education: Saraswati yoga adds +2
  const e1 = la.analyzeEducation(mkChart({}), strongAll, { yogas: [{ name: "சரஸ்வதி யோகம்" }] }), e0 = la.analyzeEducation(mkChart({}), strongAll, {});
  ok("education: Saraswati yoga +2", e1.score - e0.score === 2 && e1.chips.some((x) => x.label === "சரஸ்வதி யோகம்"));
}
{ // business: strong Saturn in 10th → job-leaning chip
  const bz = la.analyzeBusiness(mkChart({ "சனி": 9 }), PLANETS.map((ta) => ({ ta, score: ta === "சனி" ? 8 : 6, status: "—" })), {});
  ok("business: strong Saturn in 10th → வேலை சாய்வு chip", bz.chips.some((x) => x.label === "வேலை சாய்வு"));
}
{ // family: Sun with Rahu → pitru dosha chip
  const fm = la.analyzeFamily(mkChart({ "சூரியன்": 3, "ராகு": 3, "கேது": 9 }), strongAll, {});
  ok("family: Sun+Rahu → பித்ரு தோஷ chip", fm.chips.some((x) => x.label.includes("பித்ரு")));
}
ok("analyzeExtendedAreas returns all nine keys", KEYS.every((k) => Object.keys(la.analyzeExtendedAreas(mkChart({}), strongAll, {})).includes(k)));

// ── 2026-12-01 engine audit: no double counting / own-sign not an affliction ──
{ // Aries lagna, Sun (5L) in Leo (own 5th): no "பாபர் சூரியன்" penalty for the house's own lord
  const ch = la.analyzeChildren(mkChart({ "சூரியன்": 4 }), strongAll, {});
  ok("children: own lord in own house is not a malefic occupant", !ch.factors.some((f) => f.text.includes("பாபர்") && f.text.includes("சூரியன்") && f.weight < 0));
}
{ // Aries lagna, Mars (lagna lord) in Scorpio (own sign, 8th): not penalised as dusthana placement
  const sf = la.analyzeSelf(mkChart({ "செவ்வாய்": 7 }), strongAll, {});
  ok("self: own-sign lord in 8th gets no dusthana penalty", !sf.factors.some((f) => f.text.includes("8-ஆம் வீட்டில் — ") && f.weight < 0));
}
{ // Cancer lagna, Venus (4L) in Libra (own 4th): single placement must not reach the top band alone
  const chart = mkChart({ "சுக்கிரன்": 6 }); chart.lagna = 3;
  const pr = la.analyzeProperty(chart, strongAll, {});
  ok("property: one own-sign lord does not give score ≥ 7 by itself", pr.score < 7);
}
{ // Aries lagna, Saturn (10L) in Virgo (6th): the "service" line is not scored twice
  const bz = la.analyzeBusiness(mkChart({ "சனி": 5 }), strongAll, {});
  ok("business: 10L in 6th counted once", bz.factors.filter((f) => f.text.includes("10-ஆம்") && f.text.includes("6-ஆம்") && f.weight < 0).length === 1);
}
{ // Aries lagna, Jupiter in Taurus (2nd): counted once in wealth
  const wl = la.analyzeWealth(mkChart({ "குரு": 1 }), strongAll, {});
  ok("wealth: Jupiter in 2nd counted once", wl.factors.filter((f) => f.text.includes("குரு") && f.text.includes("2-ஆம்") && f.weight > 0).length === 1);
}

console.log(fail === 0 ? `✓ ALL ${pass} LIFE-AREA CHECKS PASSED` : `${fail} FAILED, ${pass} passed`);
process.exit(fail ? 1 : 0);
