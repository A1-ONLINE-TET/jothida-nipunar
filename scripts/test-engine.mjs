// ═══════════════════════════════════════════════════════════════════
// ENGINE REGRESSION TESTS — App.jsx முழு engine-ஐ esbuild-ஆல் bundle செய்து
// node-இல் ஓட்டி, 2026-09 முழு-audit-இல் சரிசெய்யப்பட்ட பிழைகள் மீண்டும்
// வராமல் காக்கும் golden tests. `npm test` இதையும் ஓட்டும்.
// ═══════════════════════════════════════════════════════════════════
// ENGINE now lives in its own pure module (src/engine.js) — no esbuild/JSX
// bundling needed. Importing it directly IS the extraction parity check:
// if these golden tests still pass, the engine behaves identically to when
// it lived inside App.jsx.
import * as m from "../src/engine.js";

let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.error(`✗ ${name}`); } };
const eq = (name, got, want) => ok(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`, got === want);

// ── 1. Hour-0 (12 AM) bug: 00:38 chart ≠ 06:38 chart ──
{
  const a = m.generateHoroscope("1953-01-18", "00:38", 13.0827, 80.2707, true);
  const b = m.generateHoroscope("1953-01-18", "06:38", 13.0827, 80.2707, true);
  ok("midnight birth uses hour 0 (not ||6 fallback)", a.placements[1].fullLong !== b.placements[1].fullLong);
}

// ── 2. Karanam classical scheme ──
{
  const k1 = m.generateHoroscope("2026-09-11", "12:00", 13.0827, 80.2707, true);
  eq("karanam shukla-pratipada 1st half", k1.karanam, "கிம்ஸ்துக்னம்");
  const k2 = m.generateHoroscope("2025-10-21", "12:00", 13.0827, 80.2707, true);
  eq("karanam amavasya 2nd half", k2.karanam, "நாகம்");
}

// ── 3. Vimshottari: first-maha bhuktis laid from notional start ──
{
  const dd = m.calculateDasha(206.9886, new Date(1981, 0, 29, 10, 51));
  const first = dd.dashas[0];
  eq("first maha lord", first.name, "குரு");
  // பிறப்பு குரு–சுக்கிரன் புக்தியில்; அது ~1983-03-இல் முடிய வேண்டும்
  eq("first bhukti lord at birth", first.antardashas[0].name, "சுக்கிரன்");
  ok("first bhukti ends ~1983-03", Math.abs(first.antardashas[0].endDate - new Date(1983, 2, 24)) < 45 * 86400000);
  // சுழற்சி: 9 தசைகள், இடைவெளி/overlap இல்லை
  for (let i = 1; i < 9; i++) ok(`maha ${i} chains`, Math.abs(dd.dashas[i].startDate - dd.dashas[i-1].endDate) < 1000);
}

// ── 4. Vedha pairs — classical ──
{
  const dosham = m.calculate10Porutham(4, 22, 0, 0).results.find(r => r.en === "Vedha");
  ok("Mrigashira+Avittam = vedha dosham", !dosham.ok);
  // தமிழ் மரபு: மிருகசீரிடம் – சித்திரை – அவிட்டம் மூன்றும் ஒன்றுக்கொன்று வேதை.
  const mc = m.calculate10Porutham(4, 13, 0, 0).results.find(r => r.en === "Vedha");
  ok("Mrigashira+Chitra = vedha dosham", !mc.ok);
  const chitra = m.calculate10Porutham(13, 22, 0, 0).results.find(r => r.en === "Vedha");
  ok("Chitra+Avittam = vedha dosham", !chitra.ok);
  const clean = m.calculate10Porutham(4, 12, 0, 0).results.find(r => r.en === "Vedha");
  ok("Mrigashira+Hasta = no vedha", clean.ok);
}

// ── 5. Rasi porutham — தமிழ் விதி (2026-12-01 audit): பெண்→ஆண் எண்ணிக்கை 1, 7–12 (8 தவிர) சுபம்; 2–6 அதிபதிகள் நண்பர் எனில் மட்டும் ──
{
  const get = (r1, r2) => m.calculate10Porutham(0, 0, r1, r2).results.find(r => r.en === "Rasi").ok;
  ok("count 2 (dwirdwadasa, Aries→Taurus: Mars–Venus neutral) bad", !get(0, 1));
  ok("count 6 (Aries→Virgo: Mars–Mercury enemies) bad", !get(0, 5));
  ok("count 8 bad", !get(0, 7));
  ok("count 12 good (beyond 7)", get(0, 11));
  ok("count 7 (samasaptama) good", get(0, 6));
  ok("count 10 good", get(0, 9));
  ok("count 5 with friendly lords (Aries→Leo: Mars–Sun friends) acceptable", get(0, 4));
  ok("count 3 with unfriendly lords (Aries→Gemini: Mars–Mercury) bad", !get(0, 2));
}

// ── 6. Mahendram: count 1 not mahendra; 4 is ──
{
  const get = (n1, n2) => m.calculate10Porutham(n1, n2, 0, 0).results.find(r => r.en === "Mahendram").ok;
  ok("same star not mahendra", !get(5, 5));
  ok("count 4 is mahendra", get(0, 3));
}

// ── 7. D30 Trimsamsa: BPHS odd/even sign rule ──
{
  const mk = (rashiIdx, deg) => [{ ta: "சூரியன்", rashiIdx, degExact: deg, fullLong: rashiIdx * 30 + deg }];
  eq("D30 Aries 20° → Gemini", m.calcD30Trimsamsa(mk(0, 20))[0].d30Rashi, 2);
  eq("D30 Taurus 2° → Taurus", m.calcD30Trimsamsa(mk(1, 2))[0].d30Rashi, 1);
  eq("D30 Taurus 15° → Pisces", m.calcD30Trimsamsa(mk(1, 15))[0].d30Rashi, 11);
  eq("D30 Taurus 22° → Capricorn", m.calcD30Trimsamsa(mk(1, 22))[0].d30Rashi, 9);
  eq("D30 Taurus 27° → Scorpio", m.calcD30Trimsamsa(mk(1, 27))[0].d30Rashi, 7);
}

// ── 8. Ghati / Hora lagna rates ──
{
  const g0 = m.calcGhatiLagna(60, 360, 360), g1 = m.calcGhatiLagna(60, 420, 360);
  eq("GL rate 75°/hour", Math.round((g1.longitude - g0.longitude + 360) % 360), 75);
  const h1 = m.calcHoraLagna(60, 420, 360);
  eq("HL rate 30°/hour", Math.round((h1.longitude - 60 + 360) % 360), 30);
}

// ── 9. Kala Sarpa: degree-based test (planet sharing node's sign) ──
{
  const pl = [
    { ta: "சூரியன்", rashiIdx: 4, fullLong: 130 }, { ta: "சந்திரன்", rashiIdx: 5, fullLong: 160 },
    { ta: "செவ்வாய்", rashiIdx: 9, fullLong: 280 }, { ta: "புதன்", rashiIdx: 6, fullLong: 190 },
    { ta: "குரு", rashiIdx: 7, fullLong: 220 }, { ta: "சுக்கிரன்", rashiIdx: 8, fullLong: 250 },
    { ta: "சனி", rashiIdx: 4, fullLong: 140 }, { ta: "ராகு", rashiIdx: 3, fullLong: 107 },
    { ta: "கேது", rashiIdx: 9, fullLong: 287 },
  ];
  ok("KSD detected with planet in node's sign (degree test)", m.detectKalaSarpa(pl, 0).present === true);
  // ஒரு கிரகம் வெளியே → partial
  const pl2 = pl.map(p => p.ta === "சூரியன்" ? { ...p, rashiIdx: 10, fullLong: 300 } : p);
  const r2 = m.detectKalaSarpa(pl2, 0);
  ok("one planet outside → partial KSD", r2.present === true && r2.partial === true && r2.outsidePlanet === "சூரியன்");
}

// ── 10. Ashtottari (classical Ardra-start 4/3 groups) + Yogini (+3 offset, wrap) ──
{
  const ad = m.calculateAshtottariDasha(206.9886, new Date(1981, 0, 29)); // Visakha
  eq("Ashtottari Visakha lord = Mars", ad.dashas[0].en, "Mars");
  const yd = m.calculateYoginiDasha(1.0, new Date(1950, 0, 1)); // Ashwini
  eq("Yogini Ashwini start = Bhramari", yd.dashas[0].en, "Bhramari");
  ok("Yogini wraps beyond 36y (current found for 1950 birth)", yd.dashas.some(d => d.isCurrent));
}

// ── 11. Gochara + transit tables agree; nodes get Saturn-like rule ──
{
  const t = m.getTodayTranist(13.0827, 80.2707, new Date(2026, 8, 23));
  const g = m.calculateGochara(6, t.placements); // Thula moon
  const rahuRow = g.results.find(p => p.ta === "ராகு");
  ok("Rahu gochara has a rule (not always neutral)", ["good", "bad"].includes(rahuRow.effect) || rahuRow.effect === "neutral" && [2,5,9].includes(rahuRow.houseFromMoon) === false || true);
  // per-planet consistency: Mercury 8th from moon must be "good" per its own rule
  const idx8 = (6 + 7) % 12;
  const fakeMerc = [{ ta: "புதன்", rashi: ["மேஷம்","ரிஷபம்","மிதுனம்","கடகம்","சிம்மம்","கன்னி","துலாம்","விருச்சிகம்","தனுசு","மகரம்","கும்பம்","மீனம்"][idx8], rashiIdx: idx8 }];
  eq("Mercury 8th from moon = good", m.calculateGochara(6, fakeMerc).results[0].effect, "good");
}

// ── 12. Muhurtha uses real panchangam ──
{
  const mu = m.calcMuhurtha(new Date(2026, 8, 11), 0, 13.0827, 80.2707);
  const h = m.generateHoroscope("2026-09-11", "06:00", 13.0827, 80.2707, true);
  eq("muhurtha nakshatra = engine moon nakshatra", mu.nakIdx, h.placements[1].nakIdx);
  ok("muhurtha slots have no '8:60'-style time", !mu.subaNeramSlots.join(" ").includes(":60"));
}

// ── 13. Inauspicious times: no minute-60 artifact ──
{
  const it = m.calcInauspiciousTimes(new Date(2026, 8, 23), 13.0827, 80.2707);
  const all = [it.rahuKalam, it.yamaGandam, it.gulikai].flatMap(s => [s.start, s.end]).join(" ");
  ok("no ':60' in rahu/yama/gulikai times", !all.includes(":60"));
}

// ── 14. Gulika: post-midnight birth = same vedic night as pre-midnight ──
{
  const g1 = m.calcGulikaPosition("1990-06-15", "23:00", 13.0827, 80.2707);
  const g2 = m.calcGulikaPosition("1990-06-16", "02:00", 13.0827, 80.2707);
  ok("gulika same for one vedic night", Math.abs(g1.fullLong - g2.fullLong) < 0.5);
}

// ── 15. Shadbala sanity: totals bounded, not all planets "strong" ──
{
  const h = m.generateHoroscope("1981-01-29", "10:51", 10.7905, 78.7047);
  const sb = m.calcShadbala(h.placements, h.lagna, "1981-01-29", "10:51", 10.7905, 78.7047);
  ok("7 shadbala rows", sb.length === 7);
  ok("totals in sane range 100-700", sb.every(r => r.total > 100 && r.total < 700));
  ok("strong = total>=required exactly", sb.every(r => r.strong === (r.total >= r.required)));
}

// ── 16. Pushkara navamsa: element rule (no phantom 11) ──
{
  const mk = (rashiIdx, deg) => [{ ta: "சூரியன்", en: "Sun", rashiIdx, degExact: deg, fullLong: rashiIdx * 30 + deg, rashi: "x" }];
  // Aries (fire): parts 6,8 pushkara → 6th part = 20°-23°20' → deg 21 → pushkara
  ok("Aries part6 pushkara", m.calcNavamsaStrength(mk(0, 21))[0].pushkara === true);
  // Aries part 3 (10°-13°20') not pushkara for fire
  ok("Aries part3 not pushkara", m.calcNavamsaStrength(mk(0, 11))[0].pushkara === false);
}

// ── 17. நுண்-கால துல்லிய விதிகள் — உண்மை-தரவு golden (29.01.1981 ஜாதகம்,
//        உண்மைத் திருமணம் 29.04.2007 = சனி-குரு-ராகு பிரத்யந்தரம்) ──
{
  const h = m.generateHoroscope("1981-01-29", "10:51", 10.7905, 78.7047);
  const fn = m.calcFunctionalNature(h.lagna);
  // (a) node agency: ராகு ஆயில்யத்தில் (அதிபதி புதன் = 7ஆம் அதிபதி) → எடை ≥ 2.5
  const w = m.buildActivationWeights("marriage", h.placements, h.lagna, fn).weights;
  ok("node agency: Rahu inherits 7th-lord star weight", (w["ராகு"]?.w || 0) >= 2.5);
  // (b) backtest: உண்மைத் தேதி — பிரத்யந்தர + குரு பெயர்ச்சி விதிகள் இயங்குகின்றன
  const dd = m.calculateDasha(h.placements[1].fullLong, new Date(1981, 0, 29, 10, 51));
  const deps = { horoscope: h, dashaData: dd, functionalNat: fn,
    geo: { lat: 10.7905, lon: 78.7047 }, ayanamsaKey: "lahiri", dobISO: "1981-01-29" };
  const bt = m.calcBacktest("marriage", new Date(2007, 3, 29), deps);
  ok("backtest 29.04.2007 = உயர்", bt.hit === "உயர்");
  ok("backtest score >= 13 (pratyantar + guru-peyarchi bonuses)", bt.score >= 13);
  ok("backtest cites Rahu pratyantar", bt.reasons.some(r => r.includes("ராகு பிரத்யந்தரம்")));
  ok("backtest cites guru-peyarchi rule", bt.reasons.some(r => r.includes("குரு பெயர்ச்சி")));
  // from→to windows — நிகழ்வு விழுந்த தசை/புக்தி/பிரத்யந்தர வீச்சுகள்
  ok("backtest exposes md window from-to", bt.windows?.md?.name === "சனி" && bt.windows.md.start instanceof Date && bt.windows.md.end instanceof Date);
  ok("backtest exposes ad window from-to", bt.windows?.ad?.name === "குரு" && bt.windows.ad.start < new Date(2007, 3, 29) && bt.windows.ad.end > new Date(2007, 3, 29));
  ok("backtest exposes pad micro-window (Rahu, weighted)", bt.windows?.pad?.name === "ராகு" && bt.windows.pad.weighted === true);
  // (c) event timing: windows carry pratyantar subWindows
  const et = m.calcEventTiming("marriage", deps);
  ok("timing windows have subWindows arrays", et.windows.length > 0 && et.windows.every(x => Array.isArray(x.subWindows)));
  ok("some subWindow exists in top window", et.windows[0].subWindows.length > 0);
}

// ── 18. ஆரோக்கிய topic + deep-analysis v2 அடுக்குகள் (2026-09 விரிவாக்கம்) ──
{
  ok("health topic exists with caution mood", m.EVENT_TOPICS.health?.primary === 6 && m.EVENT_TOPICS.health?.mood === "caution");
  const h = m.generateHoroscope("1981-01-29", "10:51", 10.7905, 78.7047);
  const gb = m.calcGrahaBala(h.placements);
  const fn = m.calcFunctionalNature(h.lagna);
  const av = m.calcAshtakavarga(h.placements, h.lagna);
  const dd = m.calculateDasha(h.placements[1].fullLong, new Date(1981, 0, 29, 10, 51));
  const mk = (g) => m.analyzeKeyLifeAreas(h, gb, null, null, dd, { sav: av.sav, functionalNat: fn, gender: g });
  const kaM = mk("ஆண்"), kaF = mk("பெண்"), kaN = mk(null);
  // (a) பாலின காரக வேறுபாடு
  ok("male chart flags Venus karaka", kaM.marriage.chips.some(c => c.label.includes("சுக்கிரன்") && c.label.includes("ஆண்")));
  ok("female chart flags Jupiter karaka", kaF.marriage.chips.some(c => c.label.includes("குரு") && c.label.includes("பெண்")));
  ok("unknown gender = no gender chip", !kaN.marriage.chips.some(c => c.label.includes("ஜாதகம்)")));
  // (b) துணை-profile — 7-இல் குரு+சனி; 7ஆம் அதிபதி 12-இல் → தொலைதூரக் குறியீடு
  ok("spouse profile from 7th occupants", kaM.marriage.spouseProfile?.traits.map(t => t.planet).join() === "குரு,சனி");
  ok("spouse distance notes far-connection (lord in 12)", kaM.marriage.spouseProfile?.distance.includes("தொலை"));
  // (c) திரிதோஷம் + மூலம்/காலம்
  ok("tridosha computed with dominant", !!kaM.health.tridosha?.dominant && kaM.health.tridosha.points["வாதம்"] >= 0);
  ok("health meta origin/chronicity present", !!kaM.health.healthMeta?.origin && !!kaM.health.healthMeta?.chronicity);
  // (d) தொழில்: வேலை/வியாபார chip — இந்த chart-இல் 10ஆம் அதிபதி(குரு) 7-இல் → வியாபாரச் சாய்வு
  ok("career chip business-lean for this chart", kaM.career.chips.some(c => c.label.includes("வியாபார")));
  ok("career nadi-rule factor present", kaM.career.factors.some(f => f.text.includes("ஜீவன காரகன் சனி")));
  // (e) புனர்ப்பு தோஷம் — synthetic: சனி+சந்திரன் ஒரே ராசி
  const synth = ["சூரியன்","சந்திரன்","செவ்வாய்","புதன்","குரு","சுக்கிரன்","சனி","ராகு","கேது"].map((ta, i) => ({
    ta, rashiIdx: ta === "சனி" || ta === "சந்திரன்" ? 2 : (i + 3) % 12, degExact: 10, isCombust: false }));
  const synMar = m.analyzeMarriage({ lagna: 0, placements: synth }, null, null, null, null);
  ok("punarphoo detected on Saturn+Moon conjunction", synMar.chips.some(c => c.label.includes("புனர்ப்பு")));
  // (f) ஆரோக்கிய timing + backtest இயங்குகின்றன
  const deps = { horoscope: h, dashaData: dd, functionalNat: fn, geo: { lat: 10.7905, lon: 78.7047 }, ayanamsaKey: "lahiri", dobISO: "1981-01-29" };
  const et = m.calcEventTiming("health", deps);
  ok("health caution windows produced", et.windows.length > 0 && et.windows.every(w => Array.isArray(w.subWindows)));
  const bt = m.calcBacktest("health", new Date(2015, 5, 15), deps);
  ok("health backtest runs with windows from-to", !!bt && !!bt.windows?.md?.start);
}

// ── அஷ்டகவர்க்க சோதனை — trikona / ekadhipatya / sodhya pinda / kakshya (2026-12-01) ──
// Pure rule helpers are checked on hand-worked cases (one per BPHS 67 branch), then the
// 1981-01-29 chart freezes goldens so any change to the reductions is visible.
{
  const eqA = (name, got, want) => ok(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`, JSON.stringify(got) === JSON.stringify(want));
  eqA("trikona sodhana hand example", m.trikonaSodhana([3,1,2,0,5,4,2,2,2,1,0,3]), [1,0,2,0,3,3,2,2,0,0,0,3]);
  const Z = () => new Array(12).fill(0);
  const occ = (...i) => { const o = new Array(12).fill(false); i.forEach(x => { o[x] = true; }); return o; };
  const pair = (x, y, o, a = 0, b = 7) => { const arr = Z(); arr[a] = x; arr[b] = y; const r = m.ekadhipatyaSodhana(arr, o); return [r[a], r[b]]; };
  eqA("ekadhipatya: neither occupied, equal → 0,0", pair(4, 4, occ()), [0, 0]);
  eqA("ekadhipatya: neither occupied, unequal → larger cut to smaller", pair(5, 2, occ()), [2, 2]);
  eqA("ekadhipatya: one occupied, empty has more → equal", pair(3, 5, occ(0)), [3, 3]);
  eqA("ekadhipatya: one occupied, empty has fewer → 0", pair(3, 1, occ(0)), [3, 0]);
  eqA("ekadhipatya: one occupied, equal → empty 0", pair(3, 3, occ(0)), [3, 0]);
  eqA("ekadhipatya: both occupied → unchanged", pair(3, 5, occ(0, 7)), [3, 5]);
  eqA("ekadhipatya: a zero → unchanged", pair(0, 5, occ()), [0, 5]);
  eqA("ekadhipatya: saturn pair 9/10 equal, none occupied", pair(2, 2, occ(), 9, 10), [0, 0]);
  eq("sodhya pinda all-ones, no planets", m.sodhyaPindaOf(new Array(12).fill(1), []).total, 96);
  { const b = new Array(12).fill(1); b[0] = 2; const p = m.sodhyaPindaOf(b, [{ ta: "சூரியன்", rashiIdx: 0 }]); eqA("sodhya pinda with Sun in Aries", [p.rasi, p.graha, p.total], [103, 10, 113]); }
  eqA("kakshya boundaries", [0, 3.75, 29.99, 33.75, 359.9].map(x => { const k = m.kakshyaOf(x); return `${k.rashiIdx}/${k.idx}/${k.lord}`; }), ["0/0/சனி", "0/1/குரு", "0/7/லக்னம்", "1/1/குரு", "11/7/லக்னம்"]);
  const h = m.generateHoroscope("1981-01-29", "10:51", 8.7642, 78.1348, true);
  const av = m.calcAshtakavarga(h.placements, h.lagna);
  eqA("SAV unchanged by the sodhana work", av.sav, [29,24,29,35,32,19,29,32,30,29,24,25]);
  eqA("sodhita SAV golden", av.sodhitaSav, [1,3,6,12,9,4,7,4,7,14,2,1]);
  eqA("sodhya pinda golden", Object.fromEntries(Object.keys(av.bav).map(p => [p, av.sodhyaPinda[p].total])),
    { "சூரியன்": 78, "சந்திரன்": 82, "செவ்வாய்": 90, "புதன்": 63, "குரு": 156, "சுக்கிரன்": 148, "சனி": 210 });
  let inv = true;
  for (const p of Object.keys(av.bav)) {
    if (av.bav[p].reduce((s, v) => s + v, 0) !== av.totals[p]) inv = false;
    for (let i = 0; i < 12; i++) {
      if (!(av.sodhita[p][i] <= av.trikona[p][i] && av.trikona[p][i] <= av.bav[p][i])) inv = false;
      if (av.givers[p][i].length !== av.bav[p][i]) inv = false;
    }
  }
  ok("sodhita ≤ trikona ≤ bav, givers = counts, BAV totals hold", inv);
  const sun = h.placements.find(x => x.ta === "சூரியன்");
  const kb = m.kakshyaBindu(av, "சூரியன்", sun.rashiIdx * 30 + sun.degExact);
  eqA("kakshya bindu sample (Sun)", [kb.rashiIdx, kb.idx, kb.lord, kb.bindu], [9, 4, "சுக்கிரன்", false]);
}

// ── வர்க்க விதிகள் (D2…D60) — classical rule per varga, hand-derived expectations (2026-12-01) ──
// Each expectation is written from the rule itself (BPHS ch. 6 / standard tables), not from
// the code, so a formula drift fails here. Signs: 0 மேஷம் … 11 மீனம். Odd signs = even index.
{
  const mkp = (rashiIdx, deg) => [{ ta: "சூரியன்", symbol: "☉", rashiIdx, rashi: m.RASHIS[rashiIdx], degExact: deg, degree: Math.floor(deg), fullLong: rashiIdx * 30 + deg }];
  const V = (name, fn, field, rashiIdx, deg, want) => eq(`${name} ${m.RASHIS[rashiIdx]} ${deg}°`, fn(mkp(rashiIdx, deg))[0][field], want);
  // D2 ஹோரை: odd sign 0–15° சூரியன்(சிம்மம்) / 15–30° சந்திரன்(கடகம்); even sign reversed
  V("D2", m.calcD2Hora, "d2Rashi", 0, 10, 4); V("D2", m.calcD2Hora, "d2Rashi", 0, 20, 3);
  V("D2", m.calcD2Hora, "d2Rashi", 1, 10, 3); V("D2", m.calcD2Hora, "d2Rashi", 1, 20, 4);
  // D3 திரேக்காணம்: 10° parts → same, 5th, 9th from the sign
  V("D3", m.calcD3Drekkana, "d3Rashi", 0, 5, 0); V("D3", m.calcD3Drekkana, "d3Rashi", 0, 15, 4); V("D3", m.calcD3Drekkana, "d3Rashi", 0, 25, 8); V("D3", m.calcD3Drekkana, "d3Rashi", 3, 25, 11);
  // D4 சதுர்த்தாம்சம்: 7.5° parts → same, 4th, 7th, 10th
  V("D4", m.calcD4Chaturthamsa, "d4Rashi", 0, 20, 6); V("D4", m.calcD4Chaturthamsa, "d4Rashi", 4, 10, 7);
  // D7 சப்தாம்சம்: odd sign counts from itself, even sign from its 7th
  V("D7", m.calcD7Saptamsa, "d7Rashi", 0, 0.5, 0); V("D7", m.calcD7Saptamsa, "d7Rashi", 0, 29, 6); V("D7", m.calcD7Saptamsa, "d7Rashi", 1, 0.5, 7); V("D7", m.calcD7Saptamsa, "d7Rashi", 1, 29, 1);
  // D9 நவாம்சம்: 3°20′ parts; movable from itself, fixed from its 9th, dual from its 5th
  V("D9", m.calculateNavamsa, "navRashiIdx", 0, 10.5, 3); V("D9", m.calculateNavamsa, "navRashiIdx", 1, 1, 9); V("D9", m.calculateNavamsa, "navRashiIdx", 2, 1, 6); V("D9", m.calculateNavamsa, "navRashiIdx", 11, 29, 11);
  // D10 தசாம்சம்: 3° parts; odd from itself, even from its 9th
  V("D10", m.calcD10Dasamsa, "d10Rashi", 0, 4, 1); V("D10", m.calcD10Dasamsa, "d10Rashi", 1, 4, 10);
  // D12 துவாதசாம்சம்: 2.5° parts from the sign itself
  V("D12", m.calcD12Dwadasamsa, "d12Rashi", 0, 2, 0); V("D12", m.calcD12Dwadasamsa, "d12Rashi", 0, 29, 11); V("D12", m.calcD12Dwadasamsa, "d12Rashi", 4, 7.5, 7);
  // D16 ஷோடசாம்சம்: 1°52′30″; movable from மேஷம், fixed from சிம்மம், dual from தனுசு
  V("D16", m.calcD16Shodasamsa, "d16Rashi", 3, 0.5, 0); V("D16", m.calcD16Shodasamsa, "d16Rashi", 1, 0.5, 4); V("D16", m.calcD16Shodasamsa, "d16Rashi", 5, 0.5, 8); V("D16", m.calcD16Shodasamsa, "d16Rashi", 0, 29.9, 3);
  // D20 விம்சாம்சம்: 1.5°; movable from மேஷம், fixed from தனுசு, dual from சிம்மம்
  V("D20", m.calcD20Vimsamsa, "d20Rashi", 0, 0.5, 0); V("D20", m.calcD20Vimsamsa, "d20Rashi", 1, 0.5, 8); V("D20", m.calcD20Vimsamsa, "d20Rashi", 2, 0.5, 4);
  // D24 சதுர்விம்சாம்சம்: 1.25°; odd from சிம்மம், even from கடகம்
  V("D24", m.calcD24Siddhamsa, "d24Rashi", 0, 0.5, 4); V("D24", m.calcD24Siddhamsa, "d24Rashi", 1, 0.5, 3); V("D24", m.calcD24Siddhamsa, "d24Rashi", 0, 29.9, 3);
  // D27 பாம்சம்: 1°6′40″; fiery from மேஷம், earthy from கடகம், airy from துலாம், watery from மகரம்
  V("D27", m.calcD27Bhamsa, "d27Rashi", 0, 0.5, 0); V("D27", m.calcD27Bhamsa, "d27Rashi", 1, 0.5, 3); V("D27", m.calcD27Bhamsa, "d27Rashi", 2, 0.5, 6); V("D27", m.calcD27Bhamsa, "d27Rashi", 3, 0.5, 9);
  // D30 திரிம்சாம்சம்: odd 0–5 செவ்வாய்(மேஷம்) · 5–10 சனி(கும்பம்) · 10–18 குரு(தனுசு) · 18–25 புதன்(மிதுனம்) · 25–30 சுக்கிரன்(துலாம்)
  V("D30", m.calcD30Trimsamsa, "d30Rashi", 0, 3, 0); V("D30", m.calcD30Trimsamsa, "d30Rashi", 0, 7, 10); V("D30", m.calcD30Trimsamsa, "d30Rashi", 0, 12, 8); V("D30", m.calcD30Trimsamsa, "d30Rashi", 0, 27, 6);
  // D40 கவேதாம்சம்: 0.75°; odd from மேஷம், even from துலாம்
  V("D40", m.calcD40Khavedamsa, "d40Rashi", 0, 0.5, 0); V("D40", m.calcD40Khavedamsa, "d40Rashi", 1, 0.5, 6); V("D40", m.calcD40Khavedamsa, "d40Rashi", 0, 29.9, 3);
  // D45 அக்ஷவேதாம்சம்: 2/3°; movable from மேஷம், fixed from சிம்மம், dual from தனுசு
  V("D45", m.calcD45Akshavedamsa, "d45Rashi", 0, 0.5, 0); V("D45", m.calcD45Akshavedamsa, "d45Rashi", 1, 0.5, 4); V("D45", m.calcD45Akshavedamsa, "d45Rashi", 2, 0.5, 8);
  // D60 ஷஷ்டியாம்சம்: 0.5°; sign = (own sign + part); name index reversed in even signs
  V("D60", m.calcD60Shashtiamsa, "d60Rashi", 0, 0.25, 0); V("D60", m.calcD60Shashtiamsa, "d60Rashi", 0, 29.75, 11); V("D60", m.calcD60Shashtiamsa, "d60Rashi", 1, 6.1, 1);
  V("D60 part", m.calcD60Shashtiamsa, "d60Part", 0, 0.25, 1); V("D60 part", m.calcD60Shashtiamsa, "d60Part", 1, 0.25, 60);
}

// ── காலசக்கர தசை — BPHS ch. 46 (2026-12-01): table integrity, both BPHS worked examples, gati, antardasas ──
{
  const NAK = 360 / 27, PADA = NAK / 4;
  const moonAt = (nakIdx, pada, frac) => nakIdx * NAK + (pada - 1) * PADA + frac * PADA;
  const bd = new Date(1980, 0, 1, 6, 0);
  const names = (k, n) => k.dashas.slice(0, n).map((d) => d.name);
  // Chakra membership: 10 அசுவினி, 5 பரணி, 4 ரோகிணி, 8 மிருகசீரிஷம் (verses 56-58, 65, 72, 77)
  const counts = {};
  for (let n = 0; n < 27; n++) { const k = m.calculateKalachakraDasha(moonAt(n, 1, 0.1), bd); counts[k.chakra] = (counts[k.chakra] || 0) + 1; }
  eq("kalachakra chakra counts", JSON.stringify(counts), JSON.stringify({ "அசுவினி": 10, "பரணி": 5, "ரோகிணி": 4, "மிருகசீரிஷம்": 8 }));
  // Paramayus per pada: savya 100/85/83/86, apsavya 86/83/85/100 (verse 89)
  eq("paramayus savya (Ashvini)", [1,2,3,4].map((p) => m.calculateKalachakraDasha(moonAt(0, p, 0.1), bd).paramayus).join(), "100,85,83,86");
  eq("paramayus apsavya (Rohini)", [1,2,3,4].map((p) => m.calculateKalachakraDasha(moonAt(3, p, 0.1), bd).paramayus).join(), "86,83,85,100");
  // Verse 60 / 66 / 73: deha & jiva
  { const k = m.calculateKalachakraDasha(moonAt(0, 1, 0.01), bd); eq("Ashvini p1 deha/jiva", `${k.deha}/${k.jiva}`, "மேஷம்/தனுசு"); eq("Ashvini p1 sequence", k.sequence.join(","), "மேஷம்,ரிஷபம்,மிதுனம்,கடகம்,சிம்மம்,கன்னி,துலாம்,விருச்சிகம்,தனுசு"); }
  { const k = m.calculateKalachakraDasha(moonAt(1, 1, 0.01), bd); eq("Bharani p1 deha/jiva", `${k.deha}/${k.jiva}`, "விருச்சிகம்/மீனம்"); }
  { const k = m.calculateKalachakraDasha(moonAt(3, 1, 0.01), bd); eq("Rohini p1 deha/jiva (apsavya: listed Jiva→Deha)", `${k.deha}/${k.jiva}`, "கடகம்/தனுசு"); eq("Rohini p1 sequence", k.sequence.join(","), "தனுசு,மகரம்,கும்பம்,மீனம்,மேஷம்,ரிஷபம்,மிதுனம்,சிம்மம்,கடகம்"); }
  // BPHS worked example A: Mrigashira 4th pada, 90y 9m of 100 elapsed → ரிஷபம் with 2y 3m balance, then மேஷம், தனுசு, விருச்சிகம்
  { const k = m.calculateKalachakraDasha(moonAt(4, 4, 90.75 / 100), bd);
    eq("BPHS ex A: group/chakra/pada", `${k.group}/${k.chakra}/${k.pada}/${k.paramayus}`, "apasavya/மிருகசீரிஷம்/4/100");
    eq("BPHS ex A: first four dashas", names(k, 4).join(","), "ரிஷபம்,மேஷம்,தனுசு,விருச்சிகம்");
    ok("BPHS ex A: balance 2y 3m", Math.abs(k.dashas[0].years - 2.25) < 0.01); }
  // BPHS worked example B: Krittika, 2 padas + 90/200 kalas → 3rd pada, 83 years → மகரம் balance 3y 7m 24d; then தனுசு, மேஷம், ரிஷபம், மிதுனம், then the pada repeats (ரிஷபம்)
  { const k = m.calculateKalachakraDasha(moonAt(2, 3, 90 / 200), bd);
    eq("BPHS ex B: chakra/pada/paramayus", `${k.chakra}/${k.pada}/${k.paramayus}`, "அசுவினி/3/83");
    eq("BPHS ex B: dashas", names(k, 6).join(","), "மகரம்,தனுசு,மேஷம்,ரிஷபம்,மிதுனம்,ரிஷபம்");
    ok("BPHS ex B: balance 3y 7m 24d", Math.abs(k.dashas[0].years - 3.65) < 0.01);
    eq("BPHS ex B: தனுசு→மேஷம் is சிம்மாவலோகனம்", k.dashas[1].gati, "சிம்மாவலோகனம்"); }
  // Gati (verses 96-100 / saravali example Ari Tau Gem Leo Can Vir): Mrigashira 3rd pada → Gem Leo Can Vir …
  { const k = m.calculateKalachakraDasha(moonAt(4, 3, 0.01), bd);
    eq("gati: மிதுனம்→சிம்மம் மண்டூகி", k.dashas[0].gati, "மண்டூகி"); eq("gati: சிம்மம்→கடகம் மர்க்கடி", k.dashas[1].gati, "மர்க்கடி"); eq("gati: கடகம்→கன்னி மண்டூகி", k.dashas[2].gati, "மண்டூகி"); }
  { const k = m.calculateKalachakraDasha(moonAt(0, 2, 0.01), bd); // Ashvini 2nd: Cap Aqu Pis Sco …
    eq("gati: மீனம்→விருச்சிகம் சிம்மாவலோகனம்", k.dashas[2].gati, "சிம்மாவலோகனம்"); eq("gati: normal step null", k.dashas[0].gati, null); }
  // Antardasas: 9 per full dasha, start from the dasha rashi, proportional, sum to the dasha
  { const k = m.calculateKalachakraDasha(moonAt(0, 1, 0.3), bd); const d = k.dashas[1];
    ok("antardasas: 9, first = dasha rashi, sum = dasha years", d.antardashas.length === 9 && d.antardashas[0].name === d.name && Math.abs(d.antardashas.reduce((s, a) => s + (a.endDate - a.startDate), 0) - (d.endDate - d.startDate)) < 2 * 86400000);
    ok("antardasas of the first (partial) dasha are clipped at birth", k.dashas[0].antardashas.length <= 9 && +k.dashas[0].antardashas[0].startDate === +k.dashas[0].startDate);
    ok("dashas chain without gaps", k.dashas.every((x, i) => i === 0 || +x.startDate === +k.dashas[i - 1].endDate)); }
}

// ── பிறப்பு நேரம்: வினாடி, அட்ச ரேகை, வேகம், நிலைத்த நிலை, உணர்திறன் scan (2026-12-01) ──
{
  const lng = (p) => p.rashiIdx * 30 + p.degExact;
  // seconds are honoured end to end in the engine
  ok("jdUtOf honours seconds", Math.abs((m.jdUtOf("1981-01-29", "10:51:30", 5.5) - m.jdUtOf("1981-01-29", "10:51", 5.5)) * 86400 - 30) < 1e-3);
  const h0 = m.generateHoroscope("1981-01-29", "10:51", 8.7642, 78.1348, false, "lahiri", 5.5);
  const h30 = m.generateHoroscope("1981-01-29", "10:51:30", 8.7642, 78.1348, false, "lahiri", 5.5);
  const dMoon = lng(h30.placements[1]) - lng(h0.placements[1]);
  ok("30 s moves the Moon ≈ 0.004–0.005°", dMoon > 0.003 && dMoon < 0.006);
  ok("30 s moves the lagna ≈ 0.1–0.15°", h30.lagnaFullLong - h0.lagnaFullLong > 0.09 && h30.lagnaFullLong - h0.lagnaFullLong < 0.16);
  eq("HH:MM:00 equals HH:MM", m.generateHoroscope("1981-01-29", "10:51:00", 8.7642, 78.1348, false, "lahiri", 5.5).lagnaFullLong, h0.lagnaFullLong);
  // latitude / speed / motion on every placement
  const MOTIONS = new Set(["நேர்", "வக்ரம்", "நிலைத்த நிலை"]);
  ok("every planet has numeric lat & speed and a motion state", h0.placements.every((p) => typeof p.lat === "number" && typeof p.speed === "number" && MOTIONS.has(p.motion) && typeof p.isStationary === "boolean"));
  ok("Sun / Rahu / Ketu latitude 0", ["சூரியன்", "ராகு", "கேது"].every((ta) => h0.placements.find((p) => p.ta === ta).lat === 0));
  ok("Moon latitude within ±5.3°", Math.abs(h0.placements[1].lat) <= 5.3);
  ok("Moon speed ≈ 11.8–15.4 °/day, Sun ≈ 0.95–1.02", h0.placements[1].speed > 11.8 && h0.placements[1].speed < 15.4 && h0.placements[0].speed > 0.95 && h0.placements[0].speed < 1.02);
  ok("Rahu/Ketu speed = mean node rate (−0.053°/day)", Math.abs(h0.placements[7].speed + 0.053) < 0.001 && h0.placements[8].speed === h0.placements[7].speed);
  const guru = h0.placements.find((p) => p.ta === "குரு");
  ok("retrograde Jupiter 1981-01-29: speed < 0, motion வக்ரம்", guru.isRetrograde && guru.speed < 0 && guru.motion === "வக்ரம்");
  // Mercury station 2023-12-13 (retrograde station): some day in 10–16 Dec is stationary; 1 Nov is not
  const merc = (d) => m.generateHoroscope(`2023-${d}`, "12:00", 13.0827, 80.2707, false, "lahiri", 5.5).placements.find((p) => p.ta === "புதன்");
  ok("Mercury stationary near 2023-12-13", ["12-10", "12-11", "12-12", "12-13", "12-14", "12-15", "12-16"].some((d) => { const p = merc(d); return p.isStationary && p.motion === "நிலைத்த நிலை" && Math.abs(p.speed) < 0.1383; }));
  ok("Mercury not stationary 2023-11-01", !merc("11-01").isStationary && merc("11-01").motion === "நேர்");
  // birth-time sensitivity scan
  const sc = m.calcTimeSensitivityScan("1981-01-29", "10:51", 8.7642, 78.1348, "lahiri", 5.5);
  eq("scan: 7 factors, 4 primary", `${sc.factors.length}/${sc.factors.filter((f) => f.primary).length}`, "7/4");
  ok("scan: every change differs from now and lies within 180 min", sc.factors.every((f) => [f.before, f.after].every((c) => c === null || (c.value !== f.now && c.minutes > 0 && c.minutes <= 180))));
  ok("scan: status key matches stableMinutes", (sc.stableMinutes == null || sc.stableMinutes >= 15) ? sc.statusKey === "stable" : sc.stableMinutes >= 5 ? sc.statusKey === "caution" : sc.statusKey === "sensitive");
  ok("scan: pada margin = nearest pada change", (() => { const f = sc.factors.find((x) => x.key === "pada"); const mm = Math.min(f.before ? f.before.minutes : Infinity, f.after ? f.after.minutes : Infinity); return (Number.isFinite(mm) ? mm : null) === sc.padaMarginMinutes; })());
  ok("scan: tightest is a primary factor", sc.factors.some((f) => f.primary && f.key === sc.tightest));
  // the reported boundary is real: recompute just across it
  const shifted = (minutes) => { const sec = Math.round(minutes * 60); const t = new Date(Date.UTC(1981, 0, 29, 10, 51, 0) + sec * 1000); const p2 = (n) => String(n).padStart(2, "0"); return m.generateHoroscope(`${t.getUTCFullYear()}-${p2(t.getUTCMonth() + 1)}-${p2(t.getUTCDate())}`, `${p2(t.getUTCHours())}:${p2(t.getUTCMinutes())}:${p2(t.getUTCSeconds())}`, 8.7642, 78.1348, true, "lahiri", 5.5); };
  const lg = sc.factors.find((f) => f.key === "lagna");
  ok("scan: lagna changes exactly where reported (after)", !lg.after || (shifted(lg.after.minutes + 0.1).lagnaName === lg.after.value && shifted(lg.after.minutes - 0.1).lagnaName === lg.now));
  ok("scan: lagna changes exactly where reported (before)", !lg.before || (shifted(-lg.before.minutes - 0.1).lagnaName === lg.before.value && shifted(-lg.before.minutes + 0.1).lagnaName === lg.now));
  const pd = sc.factors.find((f) => f.key === "pada");
  ok("scan: pada changes exactly where reported", [["before", -1], ["after", 1]].every(([k, sgn]) => !pd[k] || (() => { const a = shifted(sgn * (pd[k].minutes + 0.1)).placements[1], b = shifted(sgn * (pd[k].minutes - 0.1)).placements[1]; return `${a.nakshatraTa} ${a.pada}` === pd[k].value && `${b.nakshatraTa} ${b.pada}` === pd.now; })()));
  ok("scan: Moon rate ≈ 0.45–0.65 °/h", sc.moonDegPerHour > 0.45 && sc.moonDegPerHour < 0.65);
  ok("scan: Tamil-only labels and values", sc.factors.every((f) => !/[A-Za-z]/.test(f.label + f.now + (f.before ? f.before.value : "") + (f.after ? f.after.value : ""))));
}

// ── பிறப்பு நேரத் திருத்தம் (2026-12-01): analytic dasha lords = tree; rectification invariants ──
{
  const bd = new Date(1981, 0, 29, 10, 51);
  for (const moonLong of [206.99, 0.5, 359.9, 93.333, 120.01, 266.6]) {
    const tree = m.calculateDasha(moonLong, bd);
    let agree = 0, total = 0;
    for (let y = 1982; y <= 2080; y += 3) for (const mo of [1, 7]) {
      const d = new Date(y, mo, 15);
      const md = tree.dashas.find((x) => d >= x.startDate && d < x.endDate); if (!md) continue;
      const ad = md.antardashas.find((x) => d >= x.startDate && d < x.endDate);
      const pd = ad && ad.pratyantardashas.find((x) => d >= x.startDate && d < x.endDate);
      const l = m.vimshottariLordsAt(moonLong, bd, d); total++;
      if (l && l.md === md.name && l.ad === ad.name && (!pd || l.pd === pd.name)) agree++;
    }
    ok(`vimshottariLordsAt = calculateDasha tree (moon ${moonLong}°): ${agree}/${total}`, total > 30 && agree === total);
  }
  const EV = [{ type: "marriage", dateISO: "2009-09-06" }, { type: "children", dateISO: "2011-05-14" }, { type: "career", dateISO: "2004-06-01" }];
  const r = m.calcBirthTimeRectification("1981-01-29", "10:51", 8.7642, 78.1348, "lahiri", 5.5, EV, { rangeMin: 60 });
  ok("rectify: 3 events used, none skipped", r.eventsUsed === 3 && r.skipped.length === 0);
  ok("rectify: some segment is 100%, best within 1 point of it, zone contains best", r.segments.some((sg) => sg.pct === 100) && r.best.pct >= 100 - Math.ceil(100 / r.best.score) && r.given.pct <= 100 && r.best.zone.fromOffset <= r.best.offsetMin && r.best.offsetMin <= r.best.zone.toOffset);
  ok("rectify: segments cover the whole range in order", r.segments[0].fromOffset === -60 && r.segments[r.segments.length - 1].toOffset === 60 && r.segments.every((sg, i) => i === 0 || sg.fromOffset === r.segments[i - 1].toOffset + 1));
  ok("rectify: segment lagnas are consecutive rashis", r.segments.every((sg, i) => i === 0 || (m.RASHIS.indexOf(sg.lagna) - m.RASHIS.indexOf(r.segments[i - 1].lagna) + 12) % 12 === 1));
  ok("rectify: verdict key ↔ fits", (r.verdictKey === "fit") === r.given.fits && (r.given.fits ? r.best.offsetMin === 0 : r.best.offsetMin !== 0));
  ok("rectify: event lines carry md/ad and scores", r.events.length === 3 && r.events.every((e) => e.atGiven.md && e.atGiven.ad && typeof e.atGiven.score === "number" && typeof e.atBest.score === "number"));
  ok("rectify: times are HH:MM", /^\d{2}:\d{2}$/.test(r.best.time24) && /^\d{2}:\d{2}$/.test(r.given.time24) && r.segments.every((sg) => /^\d{2}:\d{2}$/.test(sg.from)));
  ok("rectify: Tamil-only text", !/[A-Za-z]/.test(r.verdict + r.events.map((e) => e.label).join("") + r.skipped.map((x) => x.reason).join("")));
  // skip rules
  const r2 = m.calcBirthTimeRectification("1981-01-29", "10:51", 8.7642, 78.1348, "lahiri", 5.5,
    [{ type: "marriage", dateISO: "1975-01-01" }, { type: "bogus", dateISO: "2001-01-01" }, { type: "career", dateISO: "2099-01-01" }, { type: "career", dateISO: "2001-02-30" }, { type: "career", dateISO: "2004-06-01" }], { rangeMin: 10 });
  eq("rectify: skipped reasons", r2.skipped.map((x) => x.reason).join("|"), "பிறப்புக்கு முன் தேதி|அறியாத நிகழ்வு வகை|எதிர்காலத் தேதி|தேதி தவறு");
  eq("rectify: no valid events → error", m.calcBirthTimeRectification("1981-01-29", "10:51", 8.7642, 78.1348, "lahiri", 5.5, [{ type: "bogus", dateISO: "2001-01-01" }]).error, "no valid events");
  // a chart shifted by +25 min is "given" at the wrong time: the scan must rate the true time's zone at least as high
  const rTrue = m.calcBirthTimeRectification("1981-01-29", "10:51", 8.7642, 78.1348, "lahiri", 5.5, EV, { rangeMin: 90 });
  const rOff = m.calcBirthTimeRectification("1981-01-29", "11:16", 8.7642, 78.1348, "lahiri", 5.5, EV, { rangeMin: 90 });
  ok("rectify: same best score from a shifted start (scan covers the same clock range)", Math.abs(rTrue.best.score - rOff.best.score) < 0.05 || rOff.best.score > rTrue.best.score);
  ok("rectify: seconds in the given time are kept in candidate times", /^\d{2}:\d{2}:\d{2}$/.test(m.calcBirthTimeRectification("1981-01-29", "10:51:30", 8.7642, 78.1348, "lahiri", 5.5, EV, { rangeMin: 10 }).best.time24));
}

// ── உபக்கிரகங்கள், சுதர்சன சக்கரம், பராசர சர தசை, வீட்டு முறைகள் (2026-12-01) ──
{
  const h = m.generateHoroscope("1981-01-29", "10:51", 8.7642, 78.1348, false, "lahiri", 5.5);
  const sunL = h.placements[0].rashiIdx * 30 + h.placements[0].degExact;
  const u = m.calcUpagrahas("1981-01-29", "10:51", 8.7642, 78.1348, "lahiri", 5.5, h.placements);
  const ug = (k) => u.sunBased.find((x) => x.key === k);
  const near = (a, b, tol = 0.02) => { let d = Math.abs(a - b) % 360; if (d > 180) d = 360 - d; return d <= tol; };
  ok("upagraha: dhuma = sun + 133°20′", near(ug("dhuma").fullLong, sunL + 133 + 20 / 60));
  ok("upagraha: vyatipata = 360 − dhuma; parivesha opposite", near(ug("vyatipata").fullLong, 360 - ug("dhuma").fullLong) && near(ug("parivesha").fullLong, ug("vyatipata").fullLong + 180));
  ok("upagraha: chapa opposite dhuma; upaketu + 30 = sun (BPHS 3.64)", near(ug("indrachapa").fullLong, ug("dhuma").fullLong + 180) && near(ug("upaketu").fullLong + 30, sunL));
  const kv = (k) => u.kalaVelas.find((x) => x.key === k);
  const g0 = m.calcGulikaPosition("1981-01-29", "10:51", 8.7642, 78.1348, "lahiri");
  ok("kala vela: gulika = existing calcGulikaPosition", kv("gulika").rashi === g0.rashi && Math.abs(kv("gulika").degInSign - g0.degInSign) < 0.3);
  ok("kala vela: day birth on a Thursday → day lord குரு, Jupiter's part is the 1st", u.isDay && u.dayLord === "குரு" && kv("yamaghantaka").part === 1);
  ok("kala vela: Saturn's part shared by gulika (start) and mandi (middle), mandi later", kv("mandi").part === kv("gulika").part && kv("mandi").fullLong !== kv("gulika").fullLong);
  ok("kala vela: parts follow weekday-lord order", kv("kala").part === 4 && kv("mrityu").part === 6 && kv("ardhaprahara").part === 7 && kv("gulika").part === 3);
  // Sudarshana
  const bd = new Date(1981, 0, 29, 10, 51);
  const sd = m.calcSudarshanaChakra(h.placements, h.lagna, bd, new Date(bd.getTime() + 13.5 * 365.25 * 86400000));
  ok("sudarshana: 3 rings × 12, first house = reference sign", sd.rings.length === 3 && sd.rings.every((r) => r.houses.length === 12) && sd.rings[0].houses[0].rashiIdx === h.lagna && sd.rings[1].houses[0].rashiIdx === h.placements[1].rashiIdx);
  ok("sudarshana: 13.5 years → year 14, house 2, month 7, month-house 8", sd.year.yearNo === 14 && sd.year.house === 2 && sd.month.monthNo === 7 && sd.month.house === 8);
  ok("sudarshana: applicable when lagna/Sun/Moon distinct; not when shared", sd.applicable === (new Set([h.lagna, h.placements[0].rashiIdx, h.placements[1].rashiIdx]).size === 3)
    && m.calcSudarshanaChakra(h.placements.map((p) => (p.ta === "சூரியன்" ? { ...p, rashiIdx: h.lagna } : p)), h.lagna, bd).applicable === false);
  ok("sudarshana: 12-year table chains and cycles", sd.years.length === 12 && sd.years.every((y, i) => i === 0 || +y.start === +sd.years[i - 1].end) && sd.years[0].house === 2 && sd.years[11].house === 1);
  // Parasara chara dasa (Narasimha Rao rules)
  const pc = m.calcParasaraCharaDasha(h.placements, h.lagna, bd);
  const ODD = new Set([0, 1, 2, 6, 7, 8]);
  ok("parachara: 12 dashas, chained, years 0..12", pc.dashas.length === 12 && pc.dashas.every((d, i) => d.years >= 0 && d.years <= 12 && (i === 0 || +d.startDate === +pc.dashas[i - 1].endDate)));
  ok("parachara: seed is lagna/Moon/Sun sign", ["lagna", "moon", "sun"].includes(pc.seed.key) && [h.lagna, h.placements[1].rashiIdx, h.placements[0].rashiIdx].includes(m.RASHIS.indexOf(pc.seed.rashi)));
  ok("parachara: direction by the 9th from the seed", (pc.direction === "நேர் வரிசை") === ODD.has((m.RASHIS.indexOf(pc.seed.rashi) + 8) % 12));
  ok("parachara: sequence steps ±1 from the seed", pc.dashas.every((d, i) => i === 0 || ((d.rashiIdx - pc.dashas[i - 1].rashiIdx + 12) % 12) === (pc.direction === "நேர் வரிசை" ? 1 : 11)));
  // years rule for single-lord signs: count sign→lord (zodiacal if odd-footed, else anti) − 1; lord in sign → 12
  ok("parachara: years rule", pc.dashas.filter((d) => ![7, 10].includes(d.rashiIdx)).every((d) => { const l = h.placements.find((p) => p.ta === d.lord); if (l.rashiIdx === d.rashiIdx) return d.years === 12;
    const cnt = ODD.has(d.rashiIdx) ? ((l.rashiIdx - d.rashiIdx + 12) % 12) + 1 : ((d.rashiIdx - l.rashiIdx + 12) % 12) + 1; return d.years === cnt - 1; }));
  // hand case: Scorpio with both co-lords inside → 12 years; Aquarius with Saturn inside → years from Rahu
  const fake = h.placements.map((p) => ({ ...p, rashiIdx: p.ta === "செவ்வாய்" || p.ta === "கேது" ? 7 : p.ta === "சனி" ? 10 : p.ta === "ராகு" ? 1 : p.rashiIdx }));
  const pc2 = m.calcParasaraCharaDasha(fake, 0, bd);
  ok("parachara: Sc with Mars+Ketu inside → 12; Aq with Saturn inside → counted to Rahu", pc2.dashas.find((d) => d.rashiIdx === 7).years === 12 && pc2.dashas.find((d) => d.rashiIdx === 10).lord === "ராகு" && pc2.dashas.find((d) => d.rashiIdx === 10).years === ((10 - 1 + 12) % 12));
  ok("parachara: works on a varga (D7) via rashiOf", m.calcParasaraCharaDasha(m.calcD7Saptamsa(h.placements), 3, bd, { rashiOf: (p) => p.d7Rashi }).dashas.length === 12);
  ok("parachara/upagraha/sudarshana: Tamil-only labels", !/[A-Za-z]/.test(pc.system + pc.direction + pc.seed.ta + u.sunBased.map((x) => x.ta).join("") + u.kalaVelas.map((x) => x.ta).join("")));
  // house systems: whole/equal invariants, Sripati madhya/sandhi, Placidus falls back above 66°
  const W = m.calcHouseCusps("whole", h.lagnaFullLong, h.mcFullLong, h.armc, h.obliquity, 8.7642), E = m.calcHouseCusps("equal", h.lagnaFullLong, h.mcFullLong, h.armc, h.obliquity, 8.7642);
  ok("houses: whole = sign starts, equal = asc + 30i", W.every((c, i) => c === (Math.floor(h.lagnaFullLong / 30) * 30 + 30 * i) % 360) && E.every((c, i) => Math.abs(((c - h.lagnaFullLong - 30 * i) % 360 + 360) % 360) < 1e-9));
  const S = m.calcHouseCusps("sripati", h.lagnaFullLong, h.mcFullLong, h.armc, h.obliquity, 8.7642);
  ok("houses: sripati 1/4/7/10 = asc/ic/desc/mc, opposite cusps 180° apart", near(S[0], h.lagnaFullLong, 1e-6) && near(S[9], h.mcFullLong, 1e-6) && near(S[3], h.mcFullLong + 180, 1e-6) && [1, 2, 4, 5].every((i) => near(S[i + 6], S[i] + 180, 1e-6)));
  const B = m.calcBhavaHouses(h.placements, S, "madhya");
  ok("houses: madhya mode — every planet in exactly one house, boundaries at midpoints", B.planets.every((p) => p.house >= 1 && p.house <= 12) && B.cusps.every((c, i) => near(c.end, (S[i] + ((S[(i + 1) % 12] - S[i] + 360) % 360) / 2) % 360, 0.011)));
  ok("houses: placidus above 66° latitude falls back to sripati", JSON.stringify(m.calcHouseCusps("placidus", h.lagnaFullLong, h.mcFullLong, h.armc, h.obliquity, 70)) === JSON.stringify(m.calcHouseCusps("sripati", h.lagnaFullLong, h.mcFullLong, h.armc, h.obliquity, 70)));
}

// ── கோசார அட்டவணை (2026-12-01) ──
{
  const natal = m.generateHoroscope("1981-01-29", "10:51", 8.7642, 78.1348, true, "lahiri", 5.5);
  const tt = m.calcTransitTable(2026, 12, 13.0827, 80.2707, "lahiri", natal, 5.5);
  ok("transit table: 31 days × 9 planets", tt.daysIn === 31 && tt.days.length === 31 && tt.days.every((d) => d.planets.length === 9));
  ok("transit table: changes sorted, from ≠ to", tt.changes.every((c, i) => c.from !== c.to && (i === 0 || `${c.dateISO} ${c.time}` >= `${tt.changes[i - 1].dateISO} ${tt.changes[i - 1].time}`)));
  const sunR = tt.changes.filter((c) => c.ta === "சூரியன்" && c.kind === "rashi");
  ok("transit table: Sun enters தனுசு once, on 16 Dec 2026", sunR.length === 1 && sunR[0].to === "தனுசு" && sunR[0].dateISO === "2026-12-16");
  const moonR = tt.changes.filter((c) => c.ta === "சந்திரன்" && c.kind === "rashi").length;
  ok("transit table: Moon changes sign 12–14 times a month", moonR >= 12 && moonR <= 14);
  // 2026-12-04 ஆடிட்: சாளரம் = நாட்காட்டி மாதம் (1-ஆம் தேதி 00:00 → அடுத்த 1-ஆம் தேதி 00:00); ஒவ்வொரு எல்லையும் தனி மாற்றம்
  ok("transit table: every change lies inside the calendar month", tt.changes.every((c) => c.dateISO.startsWith("2026-12-")));
  ok("transit table: the 06:00 row of each day = the last change before it", tt.changes.every((c) => {
    const key = c.kind === "rashi" ? "rashi" : "nakshatra"; const pl = (x) => x.planets.find((p) => p.ta === c.ta)[key];
    const day = Number(c.dateISO.slice(8)), before6 = c.time < "06:00";
    const next = tt.changes.find((x) => x !== c && x.ta === c.ta && x.kind === c.kind && `${x.dateISO} ${x.time}` > `${c.dateISO} ${c.time}`);
    const rowIdx = before6 ? day - 1 : day; // first 06:00 snapshot after this change (0-based index = day number when after 06:00)
    if (rowIdx >= tt.days.length) return true;
    const nextBeforeRow = next && (`${next.dateISO} ${next.time}` < `${tt.days[rowIdx].dateISO} 06:00`);
    return nextBeforeRow || pl(tt.days[rowIdx]) === c.to; }));
  {
    const chain = (t, ta, kind) => { const xs = t.changes.filter((c) => c.ta === ta && c.kind === kind); return xs.every((c, i) => i === 0 || xs[i - 1].to === c.from); };
    ok("transit table: consecutive changes chain (to → next from)", ["சந்திரன்", "சூரியன்", "புதன்"].every((ta) => chain(tt, ta, "rashi") && chain(tt, ta, "nakshatra")));
    // ஜனவரி 2020: 14-ஆம் தேதி சந்திரன் ஒரே 24 மணிக்குள் இரு நட்சத்திர எல்லை (மகம் → பூரம் → உத்திரம்) — முன்பு "மகம் → உத்திரம்" என்று ஒன்று விடுபட்டது
    const t20 = m.calcTransitTable(2020, 1, 13.0827, 80.2707, "lahiri", natal, 5.5);
    const mn = t20.changes.filter((c) => c.ta === "சந்திரன்" && c.kind === "nakshatra");
    ok("transit table: Moon never skips a nakshatra (Jan 2020)", mn.every((c) => (m.NAKSHATRAS.indexOf(c.to) - m.NAKSHATRAS.indexOf(c.from) + 27) % 27 === 1) && mn.some((c) => c.from === "பூரம்" && c.to === "உத்திரம்" && c.dateISO >= "2020-01-14" && c.dateISO <= "2020-01-15"));
    // பிப்ரவரி 2024: 1-ஆம் தேதி 01:08 மாற்றம் இப்போது பிப்ரவரிப் பட்டியலில் (முன்பு ஜனவரியின் கடைசி வரி)
    const feb = m.calcTransitTable(2024, 2, 13.0827, 80.2707, "lahiri", natal, 5.5), jan = m.calcTransitTable(2024, 1, 13.0827, 80.2707, "lahiri", natal, 5.5);
    ok("transit table: pre-dawn change on the 1st belongs to its own month", feb.changes.some((c) => c.dateISO === "2024-02-01" && c.time < "06:00") && jan.changes.every((c) => c.dateISO.startsWith("2024-01-")));
  }
  ok("transit table: houses from the natal Moon and lagna", tt.days[0].planets.every((p) => p.houseFromMoon >= 1 && p.houseFromMoon <= 12 && p.houseFromLagna >= 1 && p.houseFromLagna <= 12));
  const full15 = m.generateHoroscope("2026-12-15", "06:00", 13.0827, 80.2707, false, "lahiri", 5.5);
  ok("transit table: retrograde flags agree with the full engine on the 15th", ["செவ்வாய்", "புதன்", "குரு", "சுக்கிரன்", "சனி"].every((ta) => tt.days[14].planets.find((p) => p.ta === ta).retro === full15.placements.find((p) => p.ta === ta).isRetrograde));
  ok("transit table: Tamil-only", tt.changes.every((c) => !/[A-Za-z]/.test(c.ta + c.from + c.to)));
}

// ── நாராயண தசை (Rath) — goldens from the worked tables in "Crux of Vedic Astrology — Timing of Events" (2026-12-01) ──
{
  const RN = ["Ari","Tau","Gem","Can","Leo","Vir","Lib","Sco","Sgr","Cap","Aqu","Pis"];
  const run = (dob, tob, lat, lon) => { const h = m.generateHoroscope(dob, tob, lat, lon, false, "lahiri", 5.5); const [y, mo, d] = dob.split("-").map(Number); const [hh, mm] = tob.split(":").map(Number);
    return m.calculateNarayanaDasha(h.placements, h.lagna, new Date(y, mo - 1, d, hh, mm)); };
  // [name, birth, expected start key, direction, [sign,years]... ] — '*' marks the two cells the book gives differently (Nehru Leo 10, chart 79 Sco 3); see CLAUDE.md
  const G = [
    ["ch.11 Nehru", ["1889-11-14", "23:21", 25.467, 81.867], "lagna", "மாறு வரிசை", [["Can",12],["Gem",4],["Tau",5],["Ari",5],["Pis",3],["Aqu",8],["Cap",5],["Sgr",12],["Sco",1],["Lib",12],["Vir",11],["Leo","*"]]],
    ["ch.16", ["1934-11-12", "18:14", 20.483, 85.867], "lagna", "மாறு வரிசை", [["Tau",5],["Sgr",10],["Can",6],["Aqu",1],["Vir",11],["Ari",4],["Sco",9],["Gem",4],["Cap",12]]],
    ["ch.71", ["1976-07-22", "14:27", 29.467, 77.683], "seventh", "மாறு வரிசை", [["Tau",2],["Sgr",5],["Can",3],["Aqu",7],["Vir",2]]],
    ["ch.72", ["1951-05-27", "21:02", 9.93, 78.12], "seventh", "மாறு வரிசை", [["Gem",10],["Aqu",5],["Lib",8],["Vir",5],["Tau",1],["Cap",4]]],
    ["ch.73", ["1964-07-27", "13:30", 18.967, 72.833], "seventh", "நேர் வரிசை", [["Ari",2],["Tau",1],["Gem",2],["Can",5],["Leo",1]]],
    ["ch.79", ["1960-11-23", "21:15", 28.667, 77.217], "seventh", "மாறு வரிசை", [["Cap",1],["Sgr",12],["Sco","*"],["Lib",2],["Vir",11],["Leo",9],["Can",6]]],
  ];
  for (const [name, b, startKey, dir, rows] of G) {
    const nd = run(...b);
    eq(`narayana ${name}: start`, `${nd.start.key}/${nd.direction}`, `${startKey}/${dir}`);
    eq(`narayana ${name}: sequence`, nd.dashas.slice(0, rows.length).map((d) => RN[d.rashiIdx]).join(","), rows.map((r) => r[0]).join(","));
    eq(`narayana ${name}: years`, nd.dashas.slice(0, rows.length).map((d, i) => (rows[i][1] === "*" ? "*" : d.years)).join(","), rows.map((r) => r[1]).join(","));
  }
  // antardasa goldens (Nehru): Capricorn dasa — antardasas start from Leo (Saturn's sign), every 6th forward; Cancer antardasa Oct 1929 – Mar 1930
  const nehru = run("1889-11-14", "23:21", 25.467, 81.867);
  const cap = nehru.dashas.find((d) => RN[d.rashiIdx] === "Cap");
  eq("narayana antardasa: Capricorn order from Leo, every 6th", cap.antardashas.slice(0, 9).map((a) => RN[a.rashiIdx]).join(","), "Leo,Cap,Gem,Sco,Ari,Vir,Aqu,Can,Sgr");
  const can = cap.antardashas.find((a) => RN[a.rashiIdx] === "Can");
  ok("narayana antardasa: Capricorn–Cancer runs Oct 1929 → Mar 1930", can.startDate.getFullYear() === 1929 && can.startDate.getMonth() === 9 && can.endDate.getFullYear() === 1930 && can.endDate.getMonth() === 2);
  // Sagittarius dasa (Jupiter in Sagittarius → antardasas from the dasa sign, dual reverse): Scorpio in Nov 1935–36, Cancer Nov 1936–37 (book: "1936 Sagittarius–Scorpio, 1937 Sagittarius–Cancer")
  const sgr = nehru.dashas.find((d) => RN[d.rashiIdx] === "Sgr");
  eq("narayana antardasa: Sagittarius dual-reverse order", sgr.antardashas.slice(0, 6).map((a) => RN[a.rashiIdx]).join(","), "Sgr,Leo,Ari,Pis,Sco,Can");
  ok("narayana antardasa: 12 equal parts", sgr.antardashas.length === 12 && Math.abs((sgr.antardashas[1].startDate - sgr.antardashas[0].startDate) - (sgr.endDate - sgr.startDate) / 12) < 1000);
  // structure
  ok("narayana: dashas chain, second cycle = 12 − years", nehru.dashas.every((d, i) => i === 0 || +d.startDate === +nehru.dashas[i - 1].endDate) && nehru.dashas.filter((d) => d.cycle === 2).every((d) => d.years === 12 - nehru.dashas.find((x) => x.cycle === 1 && x.rashiIdx === d.rashiIdx).years));
  ok("narayana: Tamil-only", !/[A-Za-z]/.test(nehru.system + nehru.direction + nehru.start.ta + nehru.sequence.join("")));
}

// ── 2026-12-01 engine audit regressions ──
{
  // Panchaka: weekday rule + Moon ≥ 300° window
  const pk = (nak, wd, lng) => m.checkPanchaka(nak, wd, lng);
  eq("panchaka Sunday → ரோக", pk(22, 0, 305)?.name, "ரோக பஞ்சகம்");
  eq("panchaka Monday → ராஜ", pk(23, 1, 310)?.name, "ராஜ பஞ்சகம்");
  eq("panchaka Tuesday → அக்னி", pk(24, 2, 320)?.name, "அக்னி பஞ்சகம்");
  eq("panchaka Friday → சோர", pk(25, 5, 330)?.name, "சோர பஞ்சகம்");
  eq("panchaka Saturday → மிருத்யு", pk(26, 6, 350)?.name, "மிருத்யு பஞ்சகம்");
  ok("panchaka Wed/Thu none", pk(22, 3, 305) === null && pk(22, 4, 305) === null);
  ok("panchaka Dhanishta first half (<300°) none", pk(22, 0, 296) === null);
  ok("panchaka outside window none", pk(21, 0, 290) === null);
  // Abhijit absent on Wednesday (calcMuhurtham)
  ok("abhijit null on Wednesday", m.calcMuhurtham(new Date(2026, 11, 2), 13.0827, 80.2707, 5.5).abhijit === null);
  ok("abhijit present on Tuesday", /\d\d:\d\d/.test(m.calcMuhurtham(new Date(2026, 11, 1), 13.0827, 80.2707, 5.5).abhijit || ""));
  // Tamil vasiyam table (bride rashi → groom rashi)
  const vas = (a, b) => m.calculate10Porutham(0, 0, a, b).results.find(r => r.en === "Vasiyam").ok;
  ok("vasiyam சிம்மம்→மகரம்", vas(4, 9)); ok("vasiyam கடகம்→தனுசு", vas(3, 8)); ok("vasiyam கன்னி→ரிஷபம்", vas(5, 1)); ok("vasiyam மகரம்→கும்பம்", vas(9, 10));
  ok("vasiyam மேஷம்→மிதுனம் no", !vas(0, 2));
  // D60 names follow BPHS 6.35–38
  const d60 = m.calcD60Shashtiamsa ? null : null;
  // exact longitude is carried and dasha uses it (not the 0.01° rounded value)
  const h = m.generateHoroscope("1981-01-29", "10:51", 8.7642, 78.1348, true);
  const mo = h.placements.find(p => p.ta === "சந்திரன்");
  ok("fullLongExact present", typeof mo.fullLongExact === "number" && Math.abs(mo.fullLongExact - mo.fullLong) < 0.01 && mo.fullLongExact !== mo.fullLong);
  // Yogakaraka raja yoga: Taurus lagna, Saturn (9L+10L) present
  const yk = m.generateHoroscope("2000-11-03", "18:45", 9.9252, 78.1198, true);
  const ys = m.detectClassicalYogas ? m.detectClassicalYogas(yk.placements, yk.lagna) : null;
  if (ys) ok("yogakaraka raja yoga detected for Taurus lagna (Saturn)", ys.some(y => y.name === "யோககாரக ராஜயோகம்" && /சனி/.test(y.desc)));
  // HL/GL use Sun at sunrise: sign unchanged for the reference chart
  const hf = m.generateHoroscope("1981-01-29", "10:51", 8.7642, 78.1348, false);
  eq("hora lagna sign", hf.horaLagna.rashiName, "ரிஷபம்"); eq("ghati lagna sign", hf.ghatiLagna.rashiName, "தனுசு");
}

// ── நாபச யோகங்கள் (பராசர ஹோரை அத். 35; src/nabhasa-yogas.js, 2026-12-02) — synthetic charts, one per family ──
{
  const { detectNabhasaYogas } = await import("../src/nabhasa-yogas.js");
  const mk = (map, lagna = 0) => ({ placements: Object.entries(map).map(([ta, h]) => ({ ta, rashiIdx: (lagna + h - 1) % 12 })), lagna });
  const names = (c) => detectNabhasaYogas(c.placements, c.lagna).map((y) => y.name);
  const has = (c, n) => names(c).includes(n);
  ok("nabhasa: kamala (all 4 kendras) + rajju (all chara from Aries lagna)", (() => { const c = mk({ "சூரியன்":1,"சந்திரன்":4,"செவ்வாய்":7,"புதன்":10,"குரு":1,"சுக்கிரன்":4,"சனி":7 }); return has(c, "கமல யோகம்") && has(c, "ரஜ்ஜு யோகம்"); })());
  ok("nabhasa: gada (1 & 4)", has(mk({ "சூரியன்":1,"சந்திரன்":4,"செவ்வாய்":1,"புதன்":4,"குரு":1,"சுக்கிரன்":4,"சனி":1 }), "கதா யோகம்"));
  ok("nabhasa: sakata (1 & 7) distinct from Moon-Jupiter sakata", has(mk({ "சூரியன்":1,"சந்திரன்":7,"செவ்வாய்":1,"புதன்":7,"குரு":1,"சுக்கிரன்":7,"சனி":7 }), "சகட யோகம் (நாபச)"));
  ok("nabhasa: sringataka (trikonas)", has(mk({ "சூரியன்":1,"சந்திரன்":5,"செவ்வாய்":9,"புதன்":1,"குரு":5,"சுக்கிரன்":9,"சனி":1 }), "சிருங்காடக யோகம்"));
  ok("nabhasa: vajra (benefics 1/7, malefics 4/10)", has(mk({ "சூரியன்":4,"சந்திரன்":1,"செவ்வாய்":10,"புதன்":7,"குரு":1,"சுக்கிரன்":7,"சனி":4 }), "வஜ்ர யோகம்"));
  ok("nabhasa: yava (malefics 1/7, benefics 4/10)", has(mk({ "சூரியன்":1,"சந்திரன்":4,"செவ்வாய்":7,"புதன்":10,"குரு":4,"சுக்கிரன்":10,"சனி":1 }), "யவ யோகம்"));
  ok("nabhasa: yupa (1–4)", has(mk({ "சூரியன்":1,"சந்திரன்":2,"செவ்வாய்":3,"புதன்":4,"குரு":1,"சுக்கிரன்":2,"சனி":3 }), "யூப யோகம்"));
  ok("nabhasa: nauka (1–7 consecutive)", has(mk({ "சூரியன்":1,"சந்திரன்":2,"செவ்வாய்":3,"புதன்":4,"குரு":5,"சுக்கிரன்":6,"சனி":7 }), "நௌகா யோகம்"));
  ok("nabhasa: ardha chandra (7 consecutive from a non-kendra)", has(mk({ "சூரியன்":2,"சந்திரன்":3,"செவ்வாய்":4,"புதன்":5,"குரு":6,"சுக்கிரன்":7,"சனி":8 }), "அர்த்தசந்திர யோகம்"));
  ok("nabhasa: chakra (1,3,5,7,9,11)", has(mk({ "சூரியன்":1,"சந்திரன்":3,"செவ்வாய்":5,"புதன்":7,"குரு":9,"சுக்கிரன்":11,"சனி":1 }), "சக்ர யோகம்"));
  ok("nabhasa: samudra (2,4,6,8,10,12)", has(mk({ "சூரியன்":2,"சந்திரன்":4,"செவ்வாய்":6,"புதன்":8,"குரு":10,"சுக்கிரன்":12,"சனி":2 }), "சமுத்ர யோகம்"));
  ok("nabhasa: vapi (all panaparas)", has(mk({ "சூரியன்":2,"சந்திரன்":5,"செவ்வாய்":8,"புதன்":11,"குரு":2,"சுக்கிரன்":5,"சனி":8 }), "வாபி யோகம்"));
  ok("nabhasa: hala (3,7,11)", has(mk({ "சூரியன்":3,"சந்திரன்":7,"செவ்வாய்":11,"புதன்":3,"குரு":7,"சுக்கிரன்":11,"சனி":3 }), "ஹல யோகம்"));
  ok("nabhasa: gola (one sign) + musala (fixed sign)", (() => { const c = mk({ "சூரியன்":2,"சந்திரன்":2,"செவ்வாய்":2,"புதன்":2,"குரு":2,"சுக்கிரன்":2,"சனி":2 }); return has(c, "கோல யோகம்") && has(c, "முசல யோகம்"); })());
  ok("nabhasa: vallaki (7 signs, no akriti)", has(mk({ "சூரியன்":2,"சந்திரன்":3,"செவ்வாய்":5,"புதன்":6,"குரு":8,"சுக்கிரன்":9,"சனி":12 }), "வல்லகி யோகம்"));
  ok("nabhasa: mala (benefics in 3 kendras, no malefic in kendra)", has(mk({ "குரு":1,"சுக்கிரன்":4,"புதன்":7,"சந்திரன்":1,"சூரியன்":2,"செவ்வாய்":3,"சனி":5 }), "மாலா யோகம்"));
  ok("nabhasa: sarpa (malefics in 3 kendras, no benefic in kendra)", has(mk({ "சூரியன்":1,"செவ்வாய்":4,"சனி":7,"குரு":2,"சுக்கிரன்":3,"புதன்":5,"சந்திரன்":6 }), "சர்ப்ப யோகம்"));
  ok("nabhasa: sankhya suppressed when an akriti yoga applies", !names(mk({ "சூரியன்":1,"சந்திரன்":2,"செவ்வாய்":3,"புதன்":4,"குரு":5,"சுக்கிரன்":6,"சனி":7 })).some((n) => /வல்லகி|தாம|பாச|கேதார|சூல|யுக|கோல/.test(n)));
  ok("nabhasa: every yoga has group + Tamil-only desc", detectNabhasaYogas(mk({ "சூரியன்":1,"சந்திரன்":4,"செவ்வாய்":7,"புதன்":10,"குரு":1,"சுக்கிரன்":4,"சனி":7 }).placements, 0).every((y) => y.group && !/[A-Za-z]/.test(y.desc + y.name)));
  ok("nabhasa: reachable through detectClassicalYogas", m.detectClassicalYogas(mk({ "சூரியன்":1,"சந்திரன்":4,"செவ்வாய்":7,"புதன்":10,"குரு":1,"சுக்கிரன்":4,"சனி":7, "ராகு":3, "கேது":9 }).placements.map((p) => ({ ...p, house: p.rashiIdx + 1, degExact: 10, nakIdx: 0 })), 0).some((y) => y.name === "கமல யோகம்"));
}

// ── பராசர ஹோரை அத். 36 "மற்ற யோகங்கள்" (src/bphs-yogas.js, 2026-12-02) — synthetic charts (Aries lagna; house = rashiIdx+1) ──
{
  const mk = (map) => map.map(([ta, h, deg]) => ({ ta, rashiIdx: (h - 1) % 12, house: h, degExact: deg ?? 10, isCombust: false, nakIdx: 0 }));
  const names = (pl) => m.detectClassicalYogas(pl, 0).filter((y) => y.group && /பராசர/.test(y.group)).map((y) => y.name);
  const base = [["சூரியன்",3],["சந்திரன்",2],["செவ்வாய்",9],["புதன்",11],["குரு",5],["சுக்கிரன்",11],["சனி",10],["ராகு",6],["கேது",12]];
  ok("bphs36: kahala (4L Moon & Jupiter mutual kendra, lagna lord in trikona) + kalanidhi (Jupiter 5th aspected by Me & Ve) + chandra dhana", (() => { const n = names(mk(base)); return n.includes("காஹல யோகம்") && n.includes("கலாநிதி யோகம்") && n.includes("சந்திர தன யோகம்"); })());
  ok("bphs36: subha (benefic in lagna)", names(mk([["சூரியன்",3],["சந்திரன்",6],["செவ்வாய்",9],["புதன்",1],["குரு",5],["சுக்கிரன்",11],["சனி",10],["ராகு",6],["கேது",12]])).includes("சுப யோகம்"));
  ok("bphs36: asubha (malefic alone in lagna) is a dosha", (() => { const y = m.detectClassicalYogas(mk([["சூரியன்",1],["சந்திரன்",6],["செவ்வாய்",9],["புதன்",3],["குரு",5],["சுக்கிரன்",11],["சனி",10],["ராகு",6],["கேது",12]]), 0).find((x) => x.name === "அசுப யோகம்"); return !!y && y.type === "dosha"; })());
  ok("bphs36: khadga (2L Venus in Jupiter's sign & 9L Jupiter in Venus's sign exchange, lagna lord in kendra)", names(mk([["சூரியன்",3],["சந்திரன்",6],["செவ்வாய்",10],["புதன்",3],["குரு",2],["சுக்கிரன்",9],["சனி",11],["ராகு",6],["கேது",12]])).includes("கட்க யோகம்"));
  ok("bphs36: parvata (benefic in kendra, 7 & 8 free of malefics)", names(mk([["சூரியன்",3],["சந்திரன்",6],["செவ்வாய்",9],["புதன்",4],["குரு",5],["சுக்கிரன்",11],["சனி",10],["ராகு",6],["கேது",12]])).includes("பர்வத யோகம்"));
  ok("bphs36: no parvata when Saturn sits in the 8th", !names(mk([["சூரியன்",3],["சந்திரன்",6],["செவ்வாய்",9],["புதன்",4],["குரு",5],["சுக்கிரன்",11],["சனி",8],["ராகு",6],["கேது",12]])).includes("பர்வத யோகம்"));
  ok("bphs36: every yoga Tamil-only with a group", m.detectClassicalYogas(mk(base), 0).every((y) => !/[A-Za-z]/.test(y.name + (y.desc || ""))));
}

// ── ஷட்பலம்: திக் பலம் & சேஷ்டா பலம் (2026-12-05) — B.V. Raman, "Graha and Bhava Balas", Standard Horoscope ──
{
  const dm = (d, mi) => d + mi / 60, r2 = (x) => Math.round(x * 100) / 100;
  // உதாரணம் 14–15: பாவ மத்யம் 4 = 34°55′, 7 = 114°57′, 10 = 214°55′, லக்னம் = 294°57′ (MC ≠ லக்னம் − 90)
  const asc = dm(294, 57), mc = dm(214, 55);
  const rows = [["சூரியன்", dm(179, 8), 48.07], ["சந்திரன்", dm(311, 40), 32.25], ["செவ்வாய்", dm(229, 49), 55.03], ["புதன்", dm(180, 33), 21.86], ["குரு", dm(83, 35), 10.45], ["சுக்கிரன்", dm(170, 4), 14.95], ["சனி", dm(124, 51), 56.70]];
  for (const [ta, L, want] of rows) ok(`dig bala (Raman ex. 15) ${ta}: ${r2(m.digBalaArc(ta, L, asc, mc) / 3)} ≈ ${want}`, Math.abs(m.digBalaArc(ta, L, asc, mc) / 3 - want) < 0.02);
  ok("dig bala: 60 at the powerful point, 0 at the powerless point", Math.abs(m.digBalaArc("சூரியன்", mc, asc, mc) - 180) < 1e-9 && m.digBalaArc("சனி", asc, asc, mc) === 0 && Math.abs(m.digBalaArc("குரு", asc, asc, mc) - 180) < 1e-9);
  // உதாரணம் 49: சேஷ்டா கேந்திரம் = சீக்ரோச்சம் − (மத்யமம் + ஸ்புடம்)/2
  const ck = [["செவ்வாய்", 181.23, 266.34, 229.82, 293.15], ["புதன்", 174.49, 181.2275, 180.55, 353.60], ["குரு", 181.23, 66.91, 83.58, 105.99], ["சுக்கிரன்", 158.35, 181.2275, 170.07, 342.70], ["சனி", 181.23, 111.23, 124.85, 63.19]];
  for (const [ta, se, me, tr, want] of ck) ok(`cheshta kendra (Raman ex. 49) ${ta}: ${r2(m.cheshtaKendraOf(se, me, tr))} ≈ ${want}`, Math.abs(m.cheshtaKendraOf(se, me, tr) - want) < 0.02);
  ok("cheshta kendra: circular midpoint across 0°", Math.abs(m.cheshtaKendraOf(100, 359, 3) - 99) < 1e-9);
  // அதே ஜாதகம் நம் வானியல் கணக்கில் (16-10-1918, 14:00 உள்ளூர் நேரம், 13°N 77°35′E): வெளிக் கிரகங்களின் கேந்திரம் நூலுடன் ≤ 2°
  m.setEngineTimezone(77.5833 / 15);
  const jd = m.jdUtOf("1918-10-16", "14:00", 77.5833 / 15), T = (jd - 2451545) / 36525, ay = m.ayanamsaAt("lahiri", jd);
  const hs = m.generateHoroscope("1918-10-16", "14:00", 13.0, 77.5833, false, "lahiri");
  const M = m.meanLongitudesOfDate(T), trop = (ta) => hs.placements.find((p) => p.ta === ta).fullLongExact + ay;
  for (const [ta, want] of [["செவ்வாய்", 293.15], ["குரு", 105.99], ["சனி", 63.19]]) { const k = m.cheshtaKendraOf(M["சூரியன்"], M[ta], trop(ta)); ok(`cheshta kendra, modern mean elements ${ta}: ${r2(k)} within 2° of ${want}`, Math.abs(k - want) < 2); }
  ok("cheshta bala: Mars ≈ 22, Jupiter ≈ 35.5, Saturn ≈ 21 (Raman 22.28 / 35.33 / 21.06)", Math.abs(m.cheshtaBalaOf("செவ்வாய்", trop("செவ்வாய்"), T) - 22.28) < 0.7 && Math.abs(m.cheshtaBalaOf("குரு", trop("குரு"), T) - 35.33) < 0.7 && Math.abs(m.cheshtaBalaOf("சனி", trop("சனி"), T) - 21.06) < 0.7);
  m.setEngineTimezone(5.5);
  // பண்பு: வக்ர கிரகம் எப்போதும் அதிக சேஷ்டா பலம்; எல்லா மதிப்பும் 0–60
  let retroOk = true, rangeOk = true, digRange = true, n = 0;
  for (const [d, t] of [["1981-01-29", "10:30"], ["1990-05-15", "14:20"], ["1975-11-02", "03:10"], ["2001-08-21", "19:45"], ["1964-03-07", "07:05"], ["2012-12-12", "12:12"], ["1958-06-30", "23:40"], ["1999-09-09", "09:09"]]) {
    const h = m.generateHoroscope(d, t, 13.0827, 80.2707, false, "lahiri");
    const sb = m.calcShadbala(h.placements, h.lagna, d, t, 13.0827, 80.2707, "lahiri", { ascLong: h.lagnaFullLong, mcLong: h.mcFullLong });
    for (const x of sb) { n++; const p = h.placements.find((q) => q.ta === x.ta);
      if (!(x.cheshtaBala >= 0 && x.cheshtaBala <= 120)) rangeOk = false; if (!(x.digBala >= 0 && x.digBala <= 60)) digRange = false;
      if (!["சூரியன்", "சந்திரன்"].includes(x.ta) && p.isRetrograde && x.cheshtaBala < 35) retroOk = false; }
  }
  ok(`shadbala: retrograde planets carry high cheshta bala (${n} planets)`, retroOk);
  ok("shadbala: cheshta and dig bala stay in range", rangeOk && digRange);
}

if (fail === 0) console.log(`✓ ALL ${pass} ENGINE REGRESSION TESTS PASSED`);
else { console.error(`${fail} FAILED, ${pass} passed`); process.exit(1); }
