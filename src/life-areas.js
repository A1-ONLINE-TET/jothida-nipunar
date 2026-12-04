// ═══════════════════════════════════════════════════════════════════
// வாழ்க்கைப் பிரிவு விதி engine-கள் — 9 பிரிவுகள் (LIFE-AREA RULE ENGINES) — 2026-12-01
// Completes the set started in deep-analysis.js (marriage / health / career). Every factor below is
// anchored to a verse of Brihat Parasara Hora Sastra (Santhanam translation, read from the text) or to
// a named classical yoga the engine already detects; the verse is cited in the code comment next to
// the factor, never in the user-visible text (CLAUDE.md: results only, no method prose).
//   children      — ch. 16 (Putr bhava) + ch. 7 (saptamsa) + putra karaka
//   education     — ch. 7 (chaturvimsamsa), ch. 12.5, Saraswati / Budha-Aditya yogas, 4th & 5th lords
//   wealth        — ch. 13 (Dhan), ch. 22 (Labh), ch. 41.16, ch. 42 (penury), ch. 7.13 (hora)
//   property      — ch. 15 (Bandhu: housing, conveyances), ch. 7 (chaturthamsa)
//   foreign       — ch. 23.11–12 (Vyaya lord with malefics → wandering abroad), 9th/12th links
//   business      — ch. 24 (lords in bhavas), 7th/10th/11th lords, Mercury, amatya karaka, dasamsa
//   family        — ch. 15.6–7 (mother), ch. 20.3–11 (father), ch. 13.13 (2nd), ch. 14.1–3 (siblings), dwadasamsa
//   self          — ch. 12.1–7 (Tanu bhava), ch. 33.9–11 (karakamsa), arudha lagna
//   spirituality  — ch. 23.10 (moksha), ch. 79.2 (ascetic yoga), ch. 20.1–2 (dharma), ch. 33.8 (Pisces karakamsa), vimsamsa
// Same output shape as analyzeMarriage: { area, score, verdict, verdictColor, summary, factors, chips, details }.
// ═══════════════════════════════════════════════════════════════════

const RASHI_LORD = ["செவ்வாய்","சுக்கிரன்","புதன்","சந்திரன்","சூரியன்","புதன்","சுக்கிரன்","செவ்வாய்","குரு","சனி","சனி","குரு"];
const RASHIS = ["மேஷம்","ரிஷபம்","மிதுனம்","கடகம்","சிம்மம்","கன்னி","துலாம்","விருச்சிகம்","தனுசு","மகரம்","கும்பம்","மீனம்"];
const BENEFICS = ["குரு", "சுக்கிரன்", "புதன்", "சந்திரன்"];
const MALEFICS = ["சூரியன்", "செவ்வாய்", "சனி", "ராகு", "கேது"];
const DUSTHANA = [6, 8, 12];
const KENDRA = [1, 4, 7, 10];
const TRIKONA = [1, 5, 9];
const EXALT = { "சூரியன்": 0, "சந்திரன்": 1, "செவ்வாய்": 9, "புதன்": 5, "குரு": 3, "சுக்கிரன்": 11, "சனி": 6 };
const DEBIL = { "சூரியன்": 6, "சந்திரன்": 7, "செவ்வாய்": 3, "புதன்": 11, "குரு": 9, "சுக்கிரன்": 5, "சனி": 0 };
const OWN = { "சூரியன்": [4], "சந்திரன்": [3], "செவ்வாய்": [0, 7], "புதன்": [2, 5], "குரு": [8, 11], "சுக்கிரன்": [1, 6], "சனி": [9, 10] };
const ASPECT = { default: [7], "செவ்வாய்": [4, 7, 8], "குரு": [5, 7, 9], "சனி": [3, 7, 10], "ராகு": [5, 7, 9], "கேது": [5, 7, 9] };
const MOVABLE = [0, 3, 6, 9];

const COLOR = { good: "#0d7a30", mid: "#b8860b", bad: "#cc1a1a" };

function mk(horoscope, grahaBala, ctx, A = { n: "பலன்", in: "பலனில்", to: "பலனுக்கு" }, opts = { sb: true }) {
  const lagna = horoscope.lagna, P = horoscope.placements;
  const find = (ta) => P.find((p) => p.ta === ta) || null;
  const houseOf = (p) => ((p.rashiIdx - lagna + 12) % 12) + 1;
  const rashiOfHouse = (h) => (lagna + h - 1) % 12;
  const lordOfHouse = (h) => RASHI_LORD[rashiOfHouse(h)];
  const occupants = (h) => P.filter((p) => p.rashiIdx === rashiOfHouse(h));
  const aspectsHouse = (p, h) => { const ph = houseOf(p); return (ASPECT[p.ta] || ASPECT.default).some((o) => ((ph - 1 + o - 1) % 12) + 1 === h); };
  const aspectors = (h) => P.filter((p) => p.rashiIdx !== rashiOfHouse(h) && aspectsHouse(p, h));
  const dignity = (p, rashiIdx = p.rashiIdx) => (EXALT[p.ta] === rashiIdx ? "உச்சம்" : (OWN[p.ta] || []).includes(rashiIdx) ? "ஆட்சி" : DEBIL[p.ta] === rashiIdx ? "நீசம்" : null);
  const strengthGB = (ta) => { const g = grahaBala?.find((x) => x.ta === ta); if (!g) return { level: "medium", status: "—" }; return { level: g.score >= 7 ? "strong" : g.score >= 5 ? "medium" : "weak", status: g.status, score: g.score }; };
  // 2026-12-04 (குழந்தைப் பிரிவு ஆடிட்): ஷட்பலம் (ctx.shadBala, total/required) இருந்தால் அதுவே பலம் — நிகழ்வு காலக் கணிப்பின் (calcEventTiming) அதே அளவீடு;
  // இல்லையேல் grahaBala. ≥1.0 பலம் · 0.85–1.0 நடுத்தரம் · <0.85 பலவீனம். 2026-12-04 முதல் 9 பிரிவுக்கும் இயல்பு (opts.sb=false → grahaBala).
  const strengthSB = (ta) => { const sb = Array.isArray(ctx?.shadBala) ? ctx.shadBala.find((x) => x.ta === ta) : null;
    if (!sb || typeof sb.total !== "number" || !sb.required) return strengthGB(ta);
    const r = sb.total / sb.required; return { level: r >= 1 ? "strong" : r >= 0.85 ? "medium" : "weak", status: sb.status || "—", score: Math.round(r * 100) / 100 }; };
  const strength = opts.sb ? strengthSB : strengthGB;
  const conj = (a, b) => a && b && a.rashiIdx === b.rashiIdx;
  const mutualAspect = (a, b) => a && b && aspectsHouse(a, houseOf(b)) && aspectsHouse(b, houseOf(a));
  const related = (a, b) => conj(a, b) || mutualAspect(a, b) || (a && b && RASHI_LORD[a.rashiIdx] === b.ta && RASHI_LORD[b.rashiIdx] === a.ta);
  const factors = [], chips = [];
  let score = 0;
  const add = (text, w) => { factors.push({ text, weight: w }); score += w; };
  const chip = (label, tone) => chips.push({ label, tone });
  const yogaNames = new Set((ctx?.yogas || []).map((y) => y.name));
  // varga helpers — ctx.vargas[d] = engine arrays with the rashi field; ctx.vargaLagna[d] = that varga's lagna rashi
  const VF = { d7: "d7Rashi", d24: "d24Rashi", d2: "d2Rashi", d4: "d4Rashi", d20: "d20Rashi", d12: "d12Rashi", d9: "navRashiIdx", d10: "d10Rashi" };
  const vRashi = (d, ta) => { const arr = ctx?.vargas?.[d]; const p = Array.isArray(arr) ? arr.find((x) => x.ta === ta) : null; return p && typeof p[VF[d]] === "number" ? p[VF[d]] : null; };
  const vLagna = (d) => (ctx?.vargaLagna && typeof ctx.vargaLagna[d] === "number" ? ctx.vargaLagna[d] : null);
  const vHouse = (d, ta) => { const r = vRashi(d, ta), L = vLagna(d); return r == null || L == null ? null : ((r - L + 12) % 12) + 1; };
  // varga dignity factor: lord / karaka in that varga — own/exalted +1, debilitated −1 (BPHS 7.1–8: judge the matter from its varga)
  const vargaDignity = (d, ta, label, vargaTa) => {
    const r = vRashi(d, ta); const p = find(ta); if (r == null || !p) return;
    const dg = dignity(p, r); const who = label.includes(ta) ? label : `${label} ${ta}`;
    if (dg === "உச்சம்" || dg === "ஆட்சி") add(`${vargaTa}த்தில் ${who} ${dg} — ${A.n} உறுதி`, +1);
    else if (dg === "நீசம்") add(`${vargaTa}த்தில் ${who} நீசம் — ${A.in} பலன் குறையும்`, -1);
  };
  // lord-of-house placement factor (BPHS 13.1, 16.1–3, 22.2 pattern): own/kendra/trikona good, dusthana bad
  const lordPlacement = (h, label, wGood = 2, wBad = 2) => {
    const lordTa = lordOfHouse(h), lp = find(lordTa); if (!lp) return null;
    const lh = houseOf(lp);
    const own = (OWN[lordTa] || []).includes(lp.rashiIdx) || lh === h;
    const ownSign = (OWN[lordTa] || []).includes(lp.rashiIdx);
    if (DUSTHANA.includes(lh) && lh !== h && !ownSign) add(`${label} அதிபதி ${lordTa} ${lh}-ஆம் வீட்டில் — ${A.in} தடை / தாமதம்`, -wBad); // 2026-12-01 audit: ஆட்சி வீடு துஷ்டானம் எனில் தண்டனை இல்லை (remedy.js-உடன் ஒத்திசைவு)
    else if (own || KENDRA.includes(lh) || TRIKONA.includes(lh)) add(`${label} அதிபதி ${lordTa} ${lh}-ஆம் வீட்டில்${own ? " (ஆட்சி)" : ""} — ${A.to} ஆதரவு`, +wGood);
    else add(`${label} அதிபதி ${lordTa} ${lh}-ஆம் வீட்டில் — ${A.n} நடுத்தரம்`, 0);
    const st = strength(lordTa);
    if (st.level === "weak" || lp.isCombust) add(`${label} அதிபதி ${lordTa} ${lp.isCombust ? "அஸ்தங்கம்" : "பலவீனம்"} — ${A.in} பலன் குறையும்`, -1);
    else if (st.level === "strong") add(`${label} அதிபதி ${lordTa} பலம் — ${A.to} வலு`, +1);
    return { lordTa, lp, lh };
  };
  const occupantsFactor = (h, label, maxMal = 2) => {
    const occ = occupants(h);
    const ownLord = lordOfHouse(h);
    const ben = occ.filter((p) => BENEFICS.includes(p.ta)), mal = occ.filter((p) => MALEFICS.includes(p.ta) && p.ta !== ownLord); // 2026-12-01 audit: சொந்த வீட்டில் அதிபதி பாபனல்ல
    if (ben.length) add(`${label} வீட்டில் சுபர் ${ben.map((p) => p.ta).join(", ")} — ${A.to} ஆதரவு`, +1);
    if (mal.length) add(`${label} வீட்டில் பாபர் ${mal.map((p) => p.ta).join(", ")} — ${A.in} கவனம்`, -Math.min(maxMal, mal.length));
    return occ;
  };
  const jupiterOn = (h, label) => { const j = find("குரு"); if (!j) return false; const on = occupants(h).includes(j) || aspectsHouse(j, h); if (on) add(`குரு ${label} வீட்டை ${occupants(h).includes(j) ? "ஆக்கிரமித்து" : "பார்த்து"} — ${A.to} பாதுகாப்பு`, +1); return on; };
  // label already names the planet (e.g. "புத்திர காரகன் குரு")
  const karakaStrength = (ta, label, w = 1) => { const p = find(ta); if (!p) return; const st = strength(ta); const h = houseOf(p);
    // 2026-12-04 (validation-log ஜாதகம் B-1): காரகன் துஷ்டானத்தில் இருந்தும் ஆட்சி/உச்சம் எனில் முழுத் தண்டனை இல்லை (−1 மட்டும்) — அதிபதிகளுக்கு 2026-12-01 ஆடிட் வைத்த அதே விதி
    const dg = dignity(p);
    if (DUSTHANA.includes(h) && !p.isCombust && (dg === "உச்சம்" || dg === "ஆட்சி")) add(`${label} ${h}-ஆம் வீட்டில், ஆனால் ${dg} — ${A.in} பலன் முயற்சியால் வெளிப்படும்`, -1);
    else if (st.level === "weak" || p.isCombust || DUSTHANA.includes(h)) add(`${label} ${p.isCombust ? "அஸ்தங்கம்" : DUSTHANA.includes(h) ? `${h}-ஆம் வீட்டில்` : "பலவீனம்"} — ${A.in} கவனம்`, -w);
    else if (st.level === "strong") add(`${label} பலம் — ${A.to} பலம்`, +w); };
  const sav = (h, label) => { const s = ctx?.sav?.[rashiOfHouse(h)]; if (typeof s !== "number") return; if (s >= 30) add(`${label} வீட்டின் சர்வாஷ்டகவர்க்கம் ${s} — ${A.to} வலு`, +1); else if (s <= 24) add(`${label} வீட்டின் சர்வாஷ்டகவர்க்கம் ${s} — ${A.to} குறை`, -1); };
  const functional = (ta, label) => { const n = ctx?.functionalNat?.[ta]?.nature; if (n === "யோககாரகன்") add(`${label} ${ta} இந்த லக்னத்துக்கு யோககாரகன் — ${A.in} பலன் உயர்வு`, +1); else if (n === "பாபன்") add(`${label} ${ta} இந்த லக்னத்துக்குப் பாபன் — ${A.in} கலப்பு`, -1); };
  const charaKaraka = (name) => { const k = (ctx?.karakas || []).find((x) => x.ta === name || x.en === name); return k ? find(k.planet) : null; };
  const arudha = (houseNum) => { const a = (ctx?.arudha || [])[houseNum - 1]; return a && typeof a.rashi === "number" ? a : null; };
  const arudhaFactor = (houseNum, label) => { const a = arudha(houseNum); if (!a) return; const occ = P.filter((p) => p.rashiIdx === a.rashi);
    const ben = occ.filter((p) => BENEFICS.includes(p.ta)).length, mal = occ.filter((p) => MALEFICS.includes(p.ta)).length;
    if (ben && !mal) add(`${label} (${a.rashiName}) சுபர் உடன் — ${A.in} வெளிப்படும் பலன் நல்லது`, +1); else if (mal && !ben) add(`${label} (${a.rashiName}) பாபர் உடன் — ${A.in} வெளிப்படும் பலனில் தடை`, -1); };
  const dashaNow = () => { const dd = ctx?.dashaData; if (!dd || !Array.isArray(dd.dashas)) return null; const now = ctx?.now || new Date(); const md = dd.dashas.find((d) => now >= d.startDate && now < d.endDate); return md ? find(md.name) : null; };
  const dashaFactor = (houses, karakas, label) => { const dp = dashaNow(); if (!dp) return; const lords = houses.map(lordOfHouse); const h = houseOf(dp);
    if (lords.includes(dp.ta) || karakas.includes(dp.ta) || houses.includes(h)) add(`நடப்பு தசை ${dp.ta} — ${label} பிரிவைத் தூண்டும் காலம்`, +1); };
  // 2026-12-04: ஒரே கிரகத்தின் ஒரே நிலை பல விதிகளில் எண்ணப்பட்டு கீழ்த் தீர்ப்பு வராமல் — எதிர்க் காரணிகள் குறைந்தது இரு வேறு மூலத்திலிருந்து (கிரகம்/வீடு) வந்தால் மட்டும் கீழ்த் தீர்ப்பு; இல்லையேல் நடுத்தரம்.
  const PL = ["சூரியன்","சந்திரன்","செவ்வாய்","புதன்","குரு","சுக்கிரன்","சனி","ராகு","கேது"];
  const negSources = () => { const set = new Set(); for (const f of factors) { if (f.weight >= 0) continue; const pl = PL.filter((p) => f.text.includes(p)); if (pl.length) pl.forEach((p) => set.add(p)); else set.add(f.text.split(" — ")[0]); } return set; };
  const verdictGuarded = (labels, minSources = 2) => { const v = verdict(labels); if (v.verdictColor === COLOR.bad && negSources().size < minSources) return { verdict: labels[2], verdictColor: COLOR.mid, singleSource: true }; return v; };
  const verdict = (labels, s = score) => (s >= 3 ? { verdict: labels[0], verdictColor: COLOR.good } : s >= 1 ? { verdict: labels[1], verdictColor: COLOR.good } : s >= -1 ? { verdict: labels[2], verdictColor: COLOR.mid } : { verdict: labels[3], verdictColor: COLOR.bad });
  return { lagna, P, find, houseOf, rashiOfHouse, lordOfHouse, occupants, aspectsHouse, aspectors, dignity, strength, conj, mutualAspect, related, factors, chips, add, chip, yogaNames,
    vRashi, vLagna, vHouse, vargaDignity, lordPlacement, occupantsFactor, jupiterOn, karakaStrength, sav, functional, charaKaraka, arudha, arudhaFactor, dashaFactor, verdict, verdictGuarded, negSources, get score() { return score; } };
}

// ── 1. குழந்தை / சந்ததி (5th) ──
export function analyzeChildren(horoscope, grahaBala, ctx = {}) {
  const E = mk(horoscope, grahaBala, ctx, { n: "சந்ததி", in: "சந்ததியில்", to: "சந்ததிக்கு" }); // 2026-12-04: பலம் = ஷட்பலம் (காலக் கணிப்புடன் ஒன்றே)
  const l5 = E.lordPlacement(5, "5-ஆம்");                                   // BPHS 16.1–3, 16.8
  const lagnaLord = E.find(E.lordOfHouse(1));
  if (l5 && lagnaLord && E.conj(l5.lp, lagnaLord)) {                          // 16.3: 5L with lagna lord in a good bhava → early children
    const h = E.houseOf(l5.lp);
    if (!DUSTHANA.includes(h)) E.add(`5-ஆம் அதிபதி லக்னாதிபதியுடன் ${h}-ஆம் வீட்டில் — குழந்தைப் பேறு விரைவு, மகிழ்ச்சி`, +1);
    else E.add(`5-ஆம் அதிபதி லக்னாதிபதியுடன் ${h}-ஆம் வீட்டில் — சந்ததியில் குறை`, -1);
  }
  if (l5 && E.dignity(l5.lp) === "உச்சம்") E.add("5-ஆம் அதிபதி உச்சம் — குழந்தைப் பேறு உறுதி", +1);           // 16.16
  if (l5 && [2, 5, 9].includes(l5.lh) && E.dignity(l5.lp) !== "உச்சம்") E.add(`5-ஆம் அதிபதி ${l5.lh}-ஆம் வீட்டில் — குழந்தைப் பேறு உறுதி`, +1); // 16.16
  const occ = E.occupantsFactor(5, "5-ஆம்");
  E.jupiterOn(5, "5-ஆம்");                                                   // 16.16: Jupiter conjoining/aspecting
  // 2026-12-04 இரட்டிப்பு நீக்கம்: விருச்சிக/கும்ப லக்னத்தில் குருவே 5-ஆம் அதிபதி — அவரது நிலை lordPlacement-இல் ஒருமுறை எண்ணப்பட்டது; காரகன் என்று மீண்டும் எண்ணாதே
  const jupIs5L = !!(l5 && l5.lordTa === "குரு");
  if (!jupIs5L) E.karakaStrength("குரு", "புத்திர காரகன் குரு", 2);           // Jupiter = putra karaka
  const nodesIn5 = occ.filter((p) => p.ta === "ராகு" || p.ta === "கேது");
  if (nodesIn5.length) { E.add(`5-ஆம் வீட்டில் ${nodesIn5.map((p) => p.ta).join(", ")} — சந்ததியில் தாமதம்`, -1); E.chip("5-இல் ராகு/கேது", "warn"); } // 16.21 (Rahu in Putr)
  const sat = E.find("சனி"), mer = E.find("புதன்");
  if (sat && mer && occ.includes(sat) && occ.includes(mer)) { E.add("5-ஆம் வீட்டில் சனி + புதன் — ஒரு குழந்தை / தத்து எடுக்கும் குறியீடு", -1); E.chip("தத்துக் குறியீடு", "info"); } // 16.6, 16.9
  if (l5 && ["சனி", "புதன்"].includes(l5.lordTa) && (occ.includes(sat) || E.aspectors(5).includes(sat))) E.chip("தத்து / தாமதக் குறியீடு", "info"); // 16.9
  const malIn5 = occ.filter((p) => MALEFICS.includes(p.ta)).length;
  if (malIn5 >= 2 && l5 && E.dignity(l5.lp) === "நீசம்") { E.add("5-ஆம் வீட்டில் பல பாபர் + அதிபதி நீசம் — சந்தான தோஷம்", -2); E.chip("சந்தான தோஷம்", "bad"); } // 16.17
  // saptamsa (BPHS 7.1: sons and grandsons from saptamsa)
  if (l5) E.vargaDignity("d7", l5.lordTa, "5-ஆம் அதிபதி", "சப்தாம்ச");
  if (!jupIs5L) E.vargaDignity("d7", "குரு", "குரு", "சப்தாம்ச");             // 5L = குரு எனில் மேலே ஒருமுறை
  const j7 = E.vHouse("d7", "குரு"); if (j7 && [1, 5, 9].includes(j7)) E.add(`சப்தாம்சத்தில் குரு ${j7}-ஆம் வீட்டில் — சந்ததி ஆதரவு`, +1);
  const d7fifthLord = E.vLagna("d7") != null ? RASHI_LORD[(E.vLagna("d7") + 4) % 12] : null;
  if (d7fifthLord && d7fifthLord !== (l5 && l5.lordTa) && !(d7fifthLord === "குரு")) { const p = E.find(d7fifthLord); const r = E.vRashi("d7", d7fifthLord); if (p && r != null) { const dg = E.dignity(p, r); if (dg === "நீசம்") E.add(`சப்தாம்ச 5-ஆம் அதிபதி ${d7fifthLord} நீசம் — சந்ததியில் கவனம்`, -1); } }
  // Jaimini putra karaka (2026-12-04: குரு/5L ஏற்கனவே எண்ணப்பட்டவை — மீண்டும் இல்லை)
  const pk = E.charaKaraka("புத்ரகாரகன்") || E.charaKaraka("Putrakaraka");
  if (pk && pk.ta !== "குரு" && pk.ta !== (l5 && l5.lordTa)) { const st = E.strength(pk.ta); if (st.level === "strong") E.add(`புத்ரகாரகன் ${pk.ta} பலம் — சந்ததிக்கு ஆதரவு`, +1); else if (st.level === "weak" || DUSTHANA.includes(E.houseOf(pk))) E.add(`புத்ரகாரகன் ${pk.ta} பலவீனம் — சந்ததியில் கவனம்`, -1); }
  E.arudhaFactor(5, "மந்திர பதம்");
  E.sav(5, "5-ஆம்"); if (l5) E.functional(l5.lordTa, "5-ஆம் அதிபதி");
  E.dashaFactor([5], ["குரு"], "சந்ததி");
  // 2026-12-04: கீழ்த் தீர்ப்பு = இரு வேறு மூலத்தின் எதிர்க் காரணி இருந்தால் மட்டும் (ஒரே கிரகம் = நடுத்தரம், காலம் தசையைப் பொறுத்தது); "மருத்துவக் கவனம்" நீக்கம் (Play Store விதி)
  const v = E.verdictGuarded(["சிறந்த சந்தான யோகம்", "நல்ல சந்தான யோகம்", "நடுத்தரம் — காலம் தசையைப் பொறுத்தது", "சந்ததியில் தடை / தாமதம்"]);
  const summary = v.verdictColor === COLOR.bad ? "குழந்தைப் பேற்றில் தாமதம் வரலாம்; 5-ஆம் அதிபதி, குரு, 9-ஆம் அதிபதி தசை-புக்தி காலத்தில் பலன் வெளிப்படும். சந்தான கோபால வழிபாடும் 5-ஆம் அதிபதிக்குப் பரிகாரமும் உதவும்."
    : v.verdictColor === COLOR.mid ? "குழந்தைப் பேறு உண்டு; காலம் தசையைப் பொறுத்தது. 5-ஆம் அதிபதி/குரு தசை-புக்தி காலம் சாதகம்."
    : "குழந்தைப் பேறும் அவர்களால் மகிழ்ச்சியும் உள்ள அமைப்பு.";
  const { singleSource, ...vv } = v;
  return { area: "குழந்தை", score: E.score, ...vv, summary, factors: E.factors, chips: E.chips, details: { lord: l5 ? l5.lordTa : null, lordHouse: l5 ? l5.lh : null, occupants: occ.map((p) => p.ta) } };
}

// ── 2. கல்வி / அறிவு (4, 5, 2; புதன், குரு; D24) ──
export function analyzeEducation(horoscope, grahaBala, ctx = {}) {
  const E = mk(horoscope, grahaBala, ctx, { n: "கல்வி", in: "கல்வியில்", to: "கல்விக்கு" });
  const l4 = E.lordPlacement(4, "4-ஆம்", 1, 1), l5 = E.lordPlacement(5, "5-ஆம்", 1, 1);
  E.occupantsFactor(4, "4-ஆம்", 1); E.occupantsFactor(5, "5-ஆம்", 1);
  E.karakaStrength("புதன்", "அறிவு காரகன் புதன்", 2);
  E.karakaStrength("குரு", "ஞான காரகன் குரு", 1);
  if (E.yogaNames.has("சரஸ்வதி யோகம்")) { E.add("சரஸ்வதி யோகம் — கல்வி, கலை, எழுத்தில் சிறப்பு", +2); E.chip("சரஸ்வதி யோகம்", "good"); }
  if (E.yogaNames.has("புத ஆதித்ய யோகம்")) { E.add("புத-ஆதித்ய யோகம் — கூர்மையான அறிவு", +1); E.chip("புத-ஆதித்ய யோகம்", "good"); }
  // BPHS 12.5: Mercury / Jupiter / Venus in kendra or trikona → intelligent
  const kt = ["புதன்", "குரு"].map(E.find).filter((p) => p && (KENDRA.includes(E.houseOf(p)) || TRIKONA.includes(E.houseOf(p))));
  if (kt.length) E.add(`${kt.map((p) => p.ta).join(", ")} கேந்திர/திரிகோணத்தில் — அறிவுத் திறன்`, +1);
  // 2nd house = speech / expression (BPHS 13.12–13)
  const l2 = E.find(E.lordOfHouse(2)); if (l2 && DUSTHANA.includes(E.houseOf(l2))) E.add(`2-ஆம் அதிபதி ${l2.ta} ${E.houseOf(l2)}-ஆம் வீட்டில் — வெளிப்படுத்தும் திறனில் கவனம்`, -1);
  // chaturvimsamsa (BPHS 7.1: learning from D24)
  E.vargaDignity("d24", "புதன்", "புதன்", "சதுர்விம்சாம்ச"); E.vargaDignity("d24", "குரு", "குரு", "சதுர்விம்சாம்ச");
  if (l4) E.vargaDignity("d24", l4.lordTa, "4-ஆம் அதிபதி", "சதுர்விம்சாம்ச");
  const d24L = E.vLagna("d24"); if (d24L != null) { const lordTa = RASHI_LORD[d24L]; const p = E.find(lordTa); const r = E.vRashi("d24", lordTa); if (p && r != null) { const h = ((r - d24L + 12) % 12) + 1; if (KENDRA.includes(h) || TRIKONA.includes(h)) E.add(`சதுர்விம்சாம்ச லக்னாதிபதி ${lordTa} கேந்திர/திரிகோணத்தில் — உயர்கல்வி ஆதரவு`, +1); else if (DUSTHANA.includes(h)) E.add(`சதுர்விம்சாம்ச லக்னாதிபதி ${lordTa} ${h}-ஆம் வீட்டில் — கல்வியில் தாமதம் வரலாம்`, -1); } }
  E.sav(4, "4-ஆம்"); E.sav(5, "5-ஆம்");
  if (l5) E.functional(l5.lordTa, "5-ஆம் அதிபதி");
  E.dashaFactor([4, 5], ["புதன்", "குரு"], "கல்வி");
  const v = E.verdict(["சிறந்த கல்வி யோகம்", "நல்ல கல்வி யோகம்", "நடுத்தரம் — முயற்சி தேவை", "கல்வியில் தடை / இடைவெளி"]);
  const summary = v.verdictColor === COLOR.bad ? "படிப்பில் இடைவெளி அல்லது திசை மாற்றம் வரலாம்; தொழிற்கல்வி / திறன் கல்வி சாதகம்."
    : v.verdictColor === COLOR.mid ? "கல்வி நடுத்தரம்; புதன்/குரு தசை-புக்தி காலத்தில் முன்னேற்றம்."
    : "கல்வியில் முன்னேற்றம், உயர்கல்வி வாய்ப்பு உள்ள அமைப்பு.";
  return { area: "கல்வி", score: E.score, ...v, summary, factors: E.factors, chips: E.chips, details: { lord4: l4 ? l4.lordTa : null, lord5: l5 ? l5.lordTa : null } };
}

// ── 3. பணம் / செல்வம் (2, 11, 9; குரு, சுக்கிரன்; D2) ──
export function analyzeWealth(horoscope, grahaBala, ctx = {}) {
  const E = mk(horoscope, grahaBala, ctx, { n: "செல்வம்", in: "செல்வத்தில்", to: "செல்வத்துக்கு" });
  const l2 = E.lordPlacement(2, "2-ஆம்"), l11 = E.lordPlacement(11, "11-ஆம்");      // 13.1–2, 22.2, 22.11
  E.occupantsFactor(2, "2-ஆம்"); E.occupantsFactor(11, "11-ஆம்", 1);
  if (l2 && l11) {                                                                  // 13.4–5: 2L–11L exchange / together in kendra-trikona / with Jupiter-Venus
    const exch = l2.lh === 11 && l11.lh === 2;
    const together = E.conj(l2.lp, l11.lp) && (KENDRA.includes(l2.lh) || TRIKONA.includes(l2.lh));
    if (exch) { E.add("2-ஆம் – 11-ஆம் அதிபதிகள் பரிவர்த்தனை — செல்வச் சேர்க்கை", +2); E.chip("தன பரிவர்த்தனை", "good"); }
    else if (together) E.add(`2-ஆம், 11-ஆம் அதிபதிகள் ${l2.lh}-ஆம் வீட்டில் சேர்க்கை — செல்வச் சேர்க்கை`, +2);
    const jv = ["குரு", "சுக்கிரன்"].map(E.find).filter(Boolean);
    if (KENDRA.includes(l2.lh) && jv.some((p) => E.conj(p, l11.lp) || E.aspectsHouse(p, l11.lh))) E.add("11-ஆம் அதிபதிக்கு குரு/சுக்கிரன் தொடர்பு — செல்வம்", +1);
    if (l2.lh === 11 && l11.lh !== 2) E.add("2-ஆம் அதிபதி 11-இல் — திருமணத்துக்குப் பின் செல்வ வளர்ச்சி", +1);  // 22.9 (one side)
  }
  // 13.3 (குரு 2-இல்) — occupantsFactor(2) ஏற்கனவே சுபர் +1 தருகிறது; இரட்டிப்பு நீக்கம் (2026-12-01 audit)
  // 41.16: 9th and 5th lords (and planets with them) bestow wealth
  const l9 = E.find(E.lordOfHouse(9)); if (l9) { const st = E.strength(l9.ta); if (st.level === "strong" && !DUSTHANA.includes(E.houseOf(l9))) E.add(`9-ஆம் அதிபதி ${l9.ta} பலம் — அதிர்ஷ்டச் செல்வம்`, +1); }
  if (E.yogaNames.has("தன யோகம்")) { E.add("தன யோகம் — செல்வ யோகம் உறுதி", +2); E.chip("தன யோகம்", "good"); }
  if (E.yogaNames.has("லக்ஷ்மி யோகம்")) { E.add("லக்ஷ்மி யோகம்", +1); E.chip("லக்ஷ்மி யோகம்", "good"); }
  E.karakaStrength("குரு", "தன காரகன் குரு", 1); E.karakaStrength("சுக்கிரன்", "போக காரகன் சுக்கிரன்", 1);
  // penury yogas — BPHS 42.2–6 (only the unambiguous ones)
  const lagnaLordTa = E.lordOfHouse(1), ll = E.find(lagnaLordTa), l12 = E.find(E.lordOfHouse(12)), l6 = E.find(E.lordOfHouse(6)), l8 = E.find(E.lordOfHouse(8));
  const marakaLords = [E.lordOfHouse(2), E.lordOfHouse(7)];
  const withMaraka = (p) => p && marakaLords.some((m) => { const mp = E.find(m); return mp && mp.ta !== p.ta && (E.conj(p, mp) || E.aspectsHouse(mp, E.houseOf(p))); });
  let penury = false;
  if (ll && l12 && E.houseOf(ll) === 12 && E.houseOf(l12) === 1 && withMaraka(l12)) penury = true;      // 42.2
  if (ll && l6 && E.houseOf(ll) === 6 && E.houseOf(l6) === 1 && withMaraka(l6)) penury = true;          // 42.3
  if (ll && E.houseOf(ll) === 8) { const ketu = E.find("கேது"), moon = E.find("சந்திரன்"); if (ketu && (E.houseOf(ketu) === 1 || E.conj(ketu, moon))) penury = true; } // 42.4
  if (ll && DUSTHANA.includes(E.houseOf(ll)) && E.occupants(E.houseOf(ll)).some((p) => p.ta !== ll.ta && MALEFICS.includes(p.ta)) && l2 && (E.dignity(l2.lp) === "நீசம்" || l2.lp.isCombust)) penury = true; // 42.5 (approx: enemy sign → combust/debilitated)
  if (penury) { E.add("லக்னாதிபதி – துஷ்டான அதிபதி பரிவர்த்தனை / நீச 2-ஆம் அதிபதி — பொருள் இழப்பு யோகம்; கடன் தவிர்க்க", -2); E.chip("தரித்திர யோகக் குறியீடு", "bad"); }
  if (ll && l2 && l11 && [E.houseOf(ll), l2.lh, l11.lh].every((h) => DUSTHANA.includes(h))) E.add("லக்ன, 2, 11 அதிபதிகள் மூவரும் துஷ்டானத்தில் — செல்வத் தடை", -2); // 13.6
  // hora (BPHS 7.13–16): Jupiter/Sun/Mars effective in Sun's hora; Moon/Venus/Saturn in Moon's; Mercury both
  const horaOk = (ta) => { const r = E.vRashi("d2", ta); if (r == null) return null; const sunHora = r === 4; return ta === "புதன்" ? true : ["குரு", "சூரியன்", "செவ்வாய்"].includes(ta) ? sunHora : !sunHora; };
  const horaLords = [l2 && l2.lordTa, l11 && l11.lordTa, "குரு"].filter(Boolean).filter((t, i, a) => a.indexOf(t) === i);
  const hOk = horaLords.filter((t) => horaOk(t) === true), hNo = horaLords.filter((t) => horaOk(t) === false);
  if (hOk.length >= 2) E.add(`ஹோரையில் ${hOk.join(", ")} பலமான ஹோரையில் — செல்வப் பலன் முழுமை`, +1);
  else if (hNo.length >= 2) E.add(`ஹோரையில் ${hNo.join(", ")} வலு குறைந்த நிலையில் — செல்வப் பலன் தாமதம் வரலாம்`, -1);
  E.arudhaFactor(11, "லாப பதம்"); E.arudhaFactor(2, "தன பதம்");
  E.sav(2, "2-ஆம்"); E.sav(11, "11-ஆம்");
  if (l2) E.functional(l2.lordTa, "2-ஆம் அதிபதி"); if (l11) E.functional(l11.lordTa, "11-ஆம் அதிபதி");
  E.dashaFactor([2, 11, 9], ["குரு", "சுக்கிரன்"], "செல்வம்");
  const v = E.verdict(["சிறந்த தன யோகம்", "நல்ல செல்வ நிலை", "நடுத்தரம் — சேமிப்பில் ஒழுங்கு தேவை", "பொருள் இழப்பு / கடன் கவனம்"]);
  const summary = v.verdictColor === COLOR.bad ? "செலவும் கடனும் வருமானத்தை மீறும் காலங்கள் வரும்; கடன், ஜாமீன், ஊகச் சூதாட்டம் தவிர்க்க. 2/11 அதிபதி பரிகாரம் உதவும்."
    : v.verdictColor === COLOR.mid ? "வருமானம் நிலையானது; பெரும் சேர்க்கை தசையைப் பொறுத்தது. சேமிப்பு ஒழுங்கு முக்கியம்."
    : "செல்வச் சேர்க்கையும் நிலையான வருமானமும் உள்ள அமைப்பு.";
  return { area: "செல்வம்", score: E.score, ...v, summary, factors: E.factors, chips: E.chips, details: { lord2: l2 ? l2.lordTa : null, lord11: l11 ? l11.lordTa : null, penury } };
}

// ── 4. சொத்து / வீடு / வாகனம் (4, 11; செவ்வாய், சுக்கிரன், சனி; D4) ──
export function analyzeProperty(horoscope, grahaBala, ctx = {}) {
  const E = mk(horoscope, grahaBala, ctx, { n: "சொத்து", in: "சொத்தில்", to: "சொத்துக்கு" });
  const l4 = E.lordPlacement(4, "4-ஆம்");                                           // 15.2 pattern
  const occ4 = E.occupants(4), lagnaLord = E.find(E.lordOfHouse(1));
  const benAsp4 = E.aspectors(4).filter((p) => BENEFICS.includes(p.ta));
  if ((l4 && l4.lh === 4) || (lagnaLord && occ4.includes(lagnaLord))) { if (benAsp4.length || occ4.some((p) => BENEFICS.includes(p.ta) && p.ta !== (l4 && l4.lordTa) && p !== lagnaLord)) E.add("4-ஆம் வீட்டில் அதிபதி/லக்னாதிபதி + சுப பார்வை — வீட்டு வசதி முழுமை", +2); else E.add("4-ஆம் வீட்டில் அதிபதி/லக்னாதிபதி — வீட்டு வசதி", +1); } // 15.2
  const l10 = E.find(E.lordOfHouse(10));
  if (l4 && l10 && E.conj(l4.lp, l10) && (KENDRA.includes(l4.lh) || TRIKONA.includes(l4.lh))) { E.add("4-ஆம், 10-ஆம் அதிபதிகள் கேந்திர/திரிகோணத்தில் சேர்க்கை — அழகிய மாளிகை", +2); E.chip("மாளிகை யோகம்", "good"); } // 15.4
  E.occupantsFactor(4, "4-ஆம்");
  // 15.10–14: benefic related to 4th / its lord → conveyances & safety; malefic → losses, accidents
  const ven = E.find("சுக்கிரன்");
  if (ven && (occ4.includes(ven) || E.aspectsHouse(ven, 4) || (l4 && E.conj(ven, l4.lp)))) E.add("சுக்கிரன் 4-ஆம் வீட்டுத் தொடர்பு — வாகன யோகம்", +1);
  const malRel4 = E.aspectors(4).filter((p) => MALEFICS.includes(p.ta)).length + (l4 ? E.occupants(l4.lh).filter((p) => p.ta !== l4.lordTa && MALEFICS.includes(p.ta)).length : 0);
  if (malRel4 >= 2) E.add("4-ஆம் வீடு / அதிபதிக்குப் பல பாப தொடர்பு — வாகனத்தில் விபத்து / இழப்புக் கவனம்", -1);
  const l11 = E.find(E.lordOfHouse(11));
  if (l4 && l11 && l4.lh === 11 && E.houseOf(l11) === 4) { E.add("4-ஆம் – 11-ஆம் அதிபதிகள் பரிவர்த்தனை — வாகனம் விரைவில்", +1); } // 15.12
  E.karakaStrength("செவ்வாய்", "பூமி காரகன் செவ்வாய்", 1);
  E.karakaStrength("சுக்கிரன்", "வாகன காரகன் சுக்கிரன்", 1);
  const sat = E.find("சனி"); if (sat && occ4.includes(sat)) { E.add("4-ஆம் வீட்டில் சனி — பழைய சொத்து / தாமதமான வீடு", 0); E.chip("தாமதமான சொத்து", "info"); }
  // chaturthamsa (BPHS 7.1: fortunes/property from D4)
  if (l4) E.vargaDignity("d4", l4.lordTa, "4-ஆம் அதிபதி", "சதுர்த்தாம்ச");
  E.vargaDignity("d4", "செவ்வாய்", "செவ்வாய்", "சதுர்த்தாம்ச");
  const d4L = E.vLagna("d4"); if (d4L != null && l4) { const r = E.vRashi("d4", l4.lordTa); if (r != null) { const h = ((r - d4L + 12) % 12) + 1; if ([1, 4, 10, 11].includes(h)) E.add(`சதுர்த்தாம்சத்தில் 4-ஆம் அதிபதி ${h}-ஆம் வீட்டில் — சொத்து உறுதி`, +1); else if (DUSTHANA.includes(h)) E.add(`சதுர்த்தாம்சத்தில் 4-ஆம் அதிபதி ${h}-ஆம் வீட்டில் — சொத்தில் தகராறு / தாமதம்`, -1); } }
  E.arudhaFactor(4, "சுக பதம்");
  E.sav(4, "4-ஆம்"); if (l4) E.functional(l4.lordTa, "4-ஆம் அதிபதி");
  E.dashaFactor([4, 11], ["செவ்வாய்", "சுக்கிரன்"], "சொத்து");
  const v = E.verdict(["சிறந்த சொத்து யோகம்", "நல்ல சொத்து / வாகன யோகம்", "நடுத்தரம் — முயற்சியால் சொத்து", "சொத்தில் தடை / தகராறு கவனம்"]);
  const summary = v.verdictColor === COLOR.bad ? "சொத்து வாங்கும்போது ஆவணம், எல்லை, பங்கு — மூன்றிலும் கவனம்; தாமதம் இயல்பு. 4-ஆம் அதிபதி பரிகாரம் உதவும்."
    : v.verdictColor === COLOR.mid ? "சொந்த வீடு/வாகனம் முயற்சியால் கிடைக்கும்; 4-ஆம் அதிபதி / செவ்வாய் தசை காலம் சாதகம்."
    : "சொந்த வீடு, நிலம், வாகனம் — மூன்றுக்கும் ஆதரவான அமைப்பு.";
  return { area: "சொத்து", score: E.score, ...v, summary, factors: E.factors, chips: E.chips, details: { lord4: l4 ? l4.lordTa : null, lordHouse: l4 ? l4.lh : null, occupants: occ4.map((p) => p.ta) } };
}

// ── 5. வெளிநாடு / பயணம் (12, 9, 3, 7; ராகு, சந்திரன்) — verdict = வாய்ப்பு அளவு, நன்மை/தீமை அல்ல ──
export function analyzeForeign(horoscope, grahaBala, ctx = {}) {
  const E = mk(horoscope, grahaBala, ctx, { n: "வெளிநாட்டு வாய்ப்பு", in: "வெளிநாட்டு விஷயத்தில்", to: "வெளிநாட்டு வாய்ப்புக்கு" });
  const l12 = E.find(E.lordOfHouse(12)), l9 = E.find(E.lordOfHouse(9)), l7 = E.find(E.lordOfHouse(7)), ll = E.find(E.lordOfHouse(1));
  const occ12 = E.occupants(12), occ9 = E.occupants(9);
  // the two lords' placements are always reported (information lines; the scored rules follow)
  const HOUSE_WAY = { 1: "சுய முயற்சி", 2: "குடும்பம் / பணம்", 3: "முயற்சி / உடன்பிறப்பு", 4: "வீடு / கல்வி", 5: "குழந்தை / அறிவு", 6: "வேலை", 7: "துணை / கூட்டு", 8: "திடீர் மாற்றம்", 9: "தர்மம் / நீண்ட பயணம்", 10: "தொழில்", 11: "லாபம் / நண்பர்கள்", 12: "வெளிநாடு" };
  if (l12) E.add(`12-ஆம் அதிபதி ${l12.ta} ${E.houseOf(l12)}-ஆம் வீட்டில் — வெளிநாட்டுத் தொடர்பு ${HOUSE_WAY[E.houseOf(l12)]} வழியே`, 0);
  if (l9) E.add(`9-ஆம் அதிபதி ${l9.ta} ${E.houseOf(l9)}-ஆம் வீட்டில் — நீண்ட பயணம் ${HOUSE_WAY[E.houseOf(l9)]} வழியே`, 0);
  // BPHS 23.11–12: 12th lord & 12th with malefics (and malefic aspect links) → wanders from country to country; with benefics → own country
  const mal12 = occ12.filter((p) => MALEFICS.includes(p.ta)).length, ben12 = occ12.filter((p) => BENEFICS.includes(p.ta)).length;
  if (l12) {
    const l12Mal = E.occupants(E.houseOf(l12)).some((p) => p.ta !== l12.ta && MALEFICS.includes(p.ta)) || E.aspectors(E.houseOf(l12)).some((p) => MALEFICS.includes(p.ta));
    if (mal12 && l12Mal) { E.add("12-ஆம் வீடும் அதிபதியும் பாபத் தொடர்பில் — நாடு விட்டு நாடு செல்லும் வாய்ப்பு வலு", +2); E.chip("வெளிநாட்டுக் குறியீடு வலு", "good"); }
    else if (ben12 && !mal12) E.add("12-ஆம் வீட்டில் சுபர் — சொந்த நாட்டிலே நிலைப்பு", -1);
  }
  // 9th–12th links (long journeys) and lagna lord abroad
  if (l9 && E.houseOf(l9) === 12) E.add("9-ஆம் அதிபதி 12-இல் — தொலைதூர / வெளிநாட்டுப் பயணம்", +1);
  if (l12 && E.houseOf(l12) === 9) E.add("12-ஆம் அதிபதி 9-இல் — வெளிநாட்டு வாழ்க்கை", +1);
  if (ll && [12, 9, 7].includes(E.houseOf(ll))) E.add(`லக்னாதிபதி ${E.houseOf(ll)}-ஆம் வீட்டில் — பிறந்த இடம் விட்டு வாழ்வு`, +1);
  if (ll && MOVABLE.includes(ll.rashiIdx)) E.add("லக்னாதிபதி சர ராசியில் — இடம் மாறும் இயல்பு", +1);
  const rahu = E.find("ராகு"); if (rahu && [12, 9, 7, 3].includes(E.houseOf(rahu))) E.add(`ராகு ${E.houseOf(rahu)}-ஆம் வீட்டில் — வெளிநாடு / அந்நிய இணைப்பு`, +1);
  const moon = E.find("சந்திரன்"); if (moon && MOVABLE.includes(moon.rashiIdx) && [12, 9, 3].includes(E.houseOf(moon))) E.add(`சந்திரன் சர ராசியில் ${E.houseOf(moon)}-ஆம் வீட்டில் — பயணம் தொடர்ச்சி`, +1);
  if (l7 && E.houseOf(l7) === 12) E.add("7-ஆம் அதிபதி 12-இல் — துணை / தொழில் வழி வெளிநாடு", +1);
  const occ3 = E.occupants(3); if (occ3.length === 0 && occ9.length === 0 && occ12.length === 0 && !(l12 && E.houseOf(l12) === 9) && !(l9 && E.houseOf(l9) === 12)) E.add("3, 9, 12 வீடுகள் காலி; 9–12 தொடர்பு இல்லை — வெளிநாட்டுக் குறியீடு குறைவு", -1);
  // settlement favourability (separate from likelihood): 12th lord strength, benefic in 12 → gains abroad
  let settle = 0;
  if (l12) { const st = E.strength(l12.ta); if (st.level === "strong") { settle += 1; } else if (st.level === "weak") { settle -= 1; } }
  if (ben12) settle += 1;
  if (settle > 0) E.chip("வெளிநாட்டில் நலம்", "good"); else if (settle < 0) E.chip("வெளிநாட்டில் சிரமம்", "warn");
  E.arudhaFactor(12, "உபபத பதம்");
  E.sav(12, "12-ஆம்"); E.sav(9, "9-ஆம்");
  E.dashaFactor([12, 9, 3], ["ராகு"], "பயணம்");
  const v = E.verdict(["வெளிநாட்டு வாய்ப்பு வலுவானது", "வெளிநாட்டு வாய்ப்பு உள்ளது", "பயணம் உண்டு; நிலைப்பு சொந்த நாட்டில்", "வெளிநாட்டுக் குறியீடு குறைவு"]);
  // for this area a low score is not "bad" — keep mid colour for the two lower bands
  if (v.verdictColor === COLOR.bad) v.verdictColor = COLOR.mid;
  const summary = E.score >= 1 ? `வெளிநாடு / தொலைதூர வாழ்க்கைக்கு அமைப்பு ஆதரவு. ${settle > 0 ? "அங்கே நலமும் வருமானமும் சாதகம்." : settle < 0 ? "அங்கே ஆரம்பச் சிரமம் இருக்கும்; 12-ஆம் அதிபதி பரிகாரம் உதவும்." : ""}`.trim()
    : "பயணங்கள் உண்டு; நிரந்தர வெளிநாட்டு வாழ்க்கைக்கு வலுவான குறியீடு இல்லை. ராகு / 12-ஆம் அதிபதி தசை காலத்தில் வாய்ப்பு வரலாம்.";
  return { area: "வெளிநாடு", score: E.score, ...v, summary, factors: E.factors, chips: E.chips, details: { lord12: l12 ? l12.ta : null, lord9: l9 ? l9.ta : null, settle } };
}

// ── 6. வணிகம் / சுயதொழில் (7, 10, 11, 2; புதன், சுக்கிரன், செவ்வாய்; அமாத்யகாரகன்; D10) ──
export function analyzeBusiness(horoscope, grahaBala, ctx = {}) {
  const E = mk(horoscope, grahaBala, ctx, { n: "வணிகம்", in: "வணிகத்தில்", to: "வணிகத்துக்கு" });
  const l7 = E.lordPlacement(7, "7-ஆம்", 1, 1), l10 = E.lordPlacement(10, "10-ஆம்", 1, 1), l11 = E.find(E.lordOfHouse(11));
  E.karakaStrength("புதன்", "வணிக காரகன் புதன்", 2);
  E.karakaStrength("செவ்வாய்", "முயற்சி காரகன் செவ்வாய்", 1);
  E.karakaStrength("சுக்கிரன்", "போக காரகன் சுக்கிரன்", 1);
  if (l10 && [7, 11, 2].includes(l10.lh)) E.add(`10-ஆம் அதிபதி ${l10.lh}-ஆம் வீட்டில் — சுயதொழில் / கூட்டு வணிகம் சாதகம்`, +1);
  if (l10 && l10.lh === 6) E.chip("சேவை / வேலை சாய்வு", "info"); // 2026-12-01 audit: lordPlacement ஏற்கனவே −1; இங்கே குறி மட்டும்
  const sat = E.find("சனி"), sun = E.find("சூரியன்");
  if (sat && (E.houseOf(sat) === 10 || E.houseOf(sat) === 6) && E.strength("சனி").level === "strong") { E.add("பலமான சனி 10/6-இல் — நிலையான வேலை சாய்வு", -1); E.chip("வேலை சாய்வு", "info"); }
  if (sun && E.houseOf(sun) === 10 && E.strength("சூரியன்").level === "strong") E.chip("அதிகாரப் பதவி சாய்வு", "info");
  const mer = E.find("புதன்"); if (mer && [7, 10, 11, 2].includes(E.houseOf(mer))) E.add(`புதன் ${E.houseOf(mer)}-ஆம் வீட்டில் — வணிகத் திறன்`, +1);
  if (l11 && l7 && (E.conj(l11, l7.lp) || E.mutualAspect(l11, l7.lp))) E.add("7-ஆம், 11-ஆம் அதிபதிகள் தொடர்பு — கூட்டாளியால் லாபம்", +1);
  if (l11 && DUSTHANA.includes(E.houseOf(l11))) E.add(`11-ஆம் அதிபதி ${E.houseOf(l11)}-ஆம் வீட்டில் — லாபத்தில் தடை`, -1);
  // amatya karaka (Jaimini — advisor / profession)
  const amk = E.charaKaraka("அமாத்யகாரகன்") || E.charaKaraka("Amatyakaraka");
  if (amk) { const st = E.strength(amk.ta); if (st.level === "strong") E.add(`அமாத்யகாரகன் ${amk.ta} பலம் — தொழில் முடிவுகள் வலு`, +1); else if (st.level === "weak") E.add(`அமாத்யகாரகன் ${amk.ta} பலவீனம் — வணிக முடிவுகளில் கவனம்`, -1); }
  // dasamsa (BPHS 7.1: power and position from D10) — 10th & 7th lords of D10
  const d10L = E.vLagna("d10");
  if (d10L != null) for (const [hn, label] of [[10, "தசாம்ச 10-ஆம்"], [7, "தசாம்ச 7-ஆம்"]]) { const lordTa = RASHI_LORD[(d10L + hn - 1) % 12]; const p = E.find(lordTa); const r = E.vRashi("d10", lordTa); if (p && r != null) { const dg = E.dignity(p, r); const h = ((r - d10L + 12) % 12) + 1; if (dg === "உச்சம்" || dg === "ஆட்சி") E.add(`${label} அதிபதி ${lordTa} ${dg} — வணிக உறுதி`, +1); else if (dg === "நீசம்" || DUSTHANA.includes(h)) E.add(`${label} அதிபதி ${lordTa} ${dg === "நீசம்" ? "நீசம்" : `${h}-ஆம் வீட்டில்`} — வணிகத்தில் கவனம்`, -1); } }
  E.arudhaFactor(7, "தார பதம்");
  E.sav(7, "7-ஆம்"); E.sav(11, "11-ஆம்");
  if (l7) E.functional(l7.lordTa, "7-ஆம் அதிபதி");
  E.dashaFactor([7, 10, 11], ["புதன்"], "வணிகம்");
  const v = E.verdict(["சுயதொழில் / வணிகம் மிகச் சாதகம்", "வணிகம் சாதகம்", "நடுத்தரம் — வேலையும் தொழிலும் சமம்", "வேலை / சேவை சாதகம்; சுயதொழிலில் கவனம்"]);
  if (v.verdictColor === COLOR.bad) v.verdictColor = COLOR.mid;
  const summary = E.score >= 1 ? "சுயதொழில் / கூட்டு வணிகத்துக்கு ஆதரவான அமைப்பு; புதன், 7-ஆம்/11-ஆம் அதிபதி தசை காலம் தொடங்கச் சாதகம்."
    : E.score >= -1 ? "வேலையும் சுயதொழிலும் சமமாகச் சாதகம்; மூலதன இடரைக் குறைத்துப் படிப்படியாகத் தொடங்கலாம்."
    : "நிலையான வேலை / சேவை சாதகம்; சுயதொழில் என்றால் கூட்டாளியுடன், சிறு அளவில் தொடங்குவது நல்லது.";
  return { area: "வணிகம்", score: E.score, ...v, summary, factors: E.factors, chips: E.chips, details: { lord7: l7 ? l7.lordTa : null, lord10: l10 ? l10.lordTa : null } };
}

// ── 7. குடும்பம் / பெற்றோர் / உடன்பிறப்பு (2, 4, 9, 3; சந்திரன், சூரியன்; D12) ──
export function analyzeFamily(horoscope, grahaBala, ctx = {}) {
  const E = mk(horoscope, grahaBala, ctx, { n: "குடும்பம்", in: "குடும்பத்தில்", to: "குடும்பத்துக்கு" });
  // mother — BPHS 15.6–7: benefic in 4th, 4L exalted, Moon strong → long-living / happy mother
  const l4 = E.find(E.lordOfHouse(4)), occ4 = E.occupants(4), moon = E.find("சந்திரன்"), sun = E.find("சூரியன்");
  const ben4 = occ4.filter((p) => BENEFICS.includes(p.ta)).length, mal4 = occ4.filter((p) => MALEFICS.includes(p.ta)).length;
  if (ben4 && l4 && (E.dignity(l4) === "உச்சம்" || E.dignity(l4) === "ஆட்சி") && E.strength("சந்திரன்").level !== "weak") E.add("4-ஆம் வீட்டில் சுபர், அதிபதி ஆட்சி/உச்சம், சந்திரன் பலம் — தாய் நலம், உடல் நலத்துக்கு ஆதரவு", +2);
  else if (ben4) E.add(`4-ஆம் வீட்டில் சுபர் ${occ4.filter((p) => BENEFICS.includes(p.ta)).map((p) => p.ta).join(", ")} — தாய் வழி ஆதரவு`, +1);
  if (mal4) E.add(`4-ஆம் வீட்டில் பாபர் ${occ4.filter((p) => MALEFICS.includes(p.ta)).map((p) => p.ta).join(", ")} — தாய் நலம் / வீட்டு அமைதியில் கவனம்`, -1);
  if (l4 && DUSTHANA.includes(E.houseOf(l4))) E.add(`4-ஆம் அதிபதி ${l4.ta} ${E.houseOf(l4)}-ஆம் வீட்டில் — தாய் வழி கவனம்`, -1);
  E.karakaStrength("சந்திரன்", "மாத்ரு காரகன் சந்திரன்", 1);
  // father — BPHS 20.3–11
  const l9 = E.find(E.lordOfHouse(9)), jup = E.find("குரு");
  if (l9) { const h = E.houseOf(l9); const st = E.strength(l9.ta);
    if (KENDRA.includes(h) && jup && E.aspectsHouse(jup, h)) E.add("9-ஆம் அதிபதி கேந்திரத்தில் குரு பார்வையுடன் — தந்தை வழி உயர்வு", +2);           // 20.6
    else if ((KENDRA.includes(h) || TRIKONA.includes(h)) && st.level !== "weak") E.add(`9-ஆம் அதிபதி ${l9.ta} ${h}-ஆம் வீட்டில் — தந்தை ஆதரவு`, +1);
    else if (DUSTHANA.includes(h) || E.dignity(l9) === "நீசம்" || l9.isCombust) E.add(`9-ஆம் அதிபதி ${l9.ta} ${DUSTHANA.includes(h) ? `${h}-ஆம் வீட்டில்` : E.dignity(l9) === "நீசம்" ? "நீசம்" : "அஸ்தங்கம்"} — தந்தை வழி கவனம்`, -1); // 20.4, 20.12
    const l6 = E.find(E.lordOfHouse(6)), ll = E.find(E.lordOfHouse(1));
    if (ll && l6 && E.houseOf(ll) === 9 && E.conj(ll, l6)) { E.add("லக்னாதிபதி 6-ஆம் அதிபதியுடன் 9-இல் — தந்தையுடன் கருத்து வேறுபாடு", -1); }                 // 20.11
  }
  E.karakaStrength("சூரியன்", "பித்ரு காரகன் சூரியன்", 1);
  if (sun && (E.conj(sun, E.find("ராகு")) || E.conj(sun, E.find("கேது")) || (E.conj(sun, E.find("சனி")) && E.houseOf(sun) === 9))) { E.add("சூரியன் ராகு/கேது/சனியுடன் — பித்ரு தோஷக் குறியீடு; தந்தை வழி முன்னோர் வழிபாடு", -1); E.chip("பித்ரு தோஷக் குறியீடு", "warn"); }
  // 2nd house — family / speech (BPHS 13.13: 2nd & lord with malefics → quarrels, untruth)
  const l2 = E.find(E.lordOfHouse(2)), occ2 = E.occupants(2);
  if (occ2.some((p) => MALEFICS.includes(p.ta)) && l2 && E.occupants(E.houseOf(l2)).some((p) => p.ta !== l2.ta && MALEFICS.includes(p.ta))) E.add("2-ஆம் வீடும் அதிபதியும் பாபருடன் — குடும்பப் பேச்சில் முரண்", -1);
  else if (occ2.some((p) => BENEFICS.includes(p.ta))) E.add("2-ஆம் வீட்டில் சுபர் — குடும்ப ஒற்றுமை, இனிய பேச்சு", +1);
  // siblings — BPHS 14.1–3
  const l3 = E.find(E.lordOfHouse(3)), mars = E.find("செவ்வாய்"), occ3 = E.occupants(3);
  if (occ3.some((p) => BENEFICS.includes(p.ta)) || E.aspectors(3).some((p) => BENEFICS.includes(p.ta))) E.add("3-ஆம் வீட்டுக்குச் சுப தொடர்பு — உடன்பிறப்பு ஆதரவு", +1);
  if (l3 && mars && (E.conj(l3, mars) || occ3.includes(mars)) && (E.occupants(E.houseOf(l3)).some((p) => p.ta !== l3.ta && p.ta !== "செவ்வாய்" && MALEFICS.includes(p.ta)))) E.add("3-ஆம் அதிபதி + செவ்வாய் பாபருடன் — உடன்பிறப்பு வழி கவனம்", -1);
  // dwadasamsa (BPHS 7.1: parents from D12)
  if (l4) E.vargaDignity("d12", l4.ta, "4-ஆம் அதிபதி", "துவாதசாம்ச"); if (l9) E.vargaDignity("d12", l9.ta, "9-ஆம் அதிபதி", "துவாதசாம்ச");
  E.vargaDignity("d12", "சந்திரன்", "சந்திரன்", "துவாதசாம்ச"); E.vargaDignity("d12", "சூரியன்", "சூரியன்", "துவாதசாம்ச");
  E.arudhaFactor(4, "சுக பதம்"); E.arudhaFactor(9, "பிதுர் பதம்");
  E.sav(4, "4-ஆம்"); E.sav(2, "2-ஆம்");
  E.dashaFactor([2, 4, 9, 3], ["சந்திரன்", "சூரியன்"], "குடும்பம்");
  const v = E.verdict(["சிறந்த குடும்ப ஆதரவு", "நல்ல குடும்ப ஒற்றுமை", "நடுத்தரம் — புரிதல் தேவை", "குடும்ப உறவில் கவனம்"]);
  const summary = v.verdictColor === COLOR.bad ? "பெற்றோர் / உடன்பிறப்புகளுடன் கருத்து வேறுபாடு வரலாம்; பொறுமையும் முன்னோர் வழிபாடும் உதவும்."
    : v.verdictColor === COLOR.mid ? "குடும்ப உறவு நடுத்தரம்; சந்திரன்/சூரியன் தசை காலங்களில் கவனம்."
    : "பெற்றோர், உடன்பிறப்பு ஆதரவும் குடும்ப ஒற்றுமையும் உள்ள அமைப்பு.";
  return { area: "குடும்பம்", score: E.score, ...v, summary, factors: E.factors, chips: E.chips, details: { lord4: l4 ? l4.ta : null, lord9: l9 ? l9.ta : null } };
}

// ── 8. சுயம் / குணம் / ஆளுமை (1; லக்னாதிபதி, சந்திரன், ஆத்மகாரகன், ஆரூட லக்னம்) ──
export function analyzeSelf(horoscope, grahaBala, ctx = {}) {
  const E = mk(horoscope, grahaBala, ctx, { n: "ஆளுமை", in: "சுய வலுவில்", to: "ஆளுமைக்கு" });
  const ll = E.find(E.lordOfHouse(1)), occ1 = E.occupants(1), moon = E.find("சந்திரன்");
  // BPHS 12.1–2
  if (ll) { const h = E.houseOf(ll); const dg = E.dignity(ll); const st = E.strength(ll.ta);
    if (DUSTHANA.includes(h) && dg !== "ஆட்சி" && dg !== "உச்சம்") E.add(`லக்னாதிபதி ${ll.ta} ${h}-ஆம் வீட்டில் — உடல் / மன உறுதியில் கவனம்`, -2); // 2026-12-01 audit: ஆட்சி/உச்ச வீடு எனில் துஷ்டானத் தண்டனை இல்லை
    else if (KENDRA.includes(h) || TRIKONA.includes(h)) E.add(`லக்னாதிபதி ${ll.ta} ${h}-ஆம் வீட்டில் — உடல், ஆளுமை வலு`, +2);
    if (dg === "நீசம்" || ll.isCombust || st.level === "weak") E.add(`லக்னாதிபதி ${ll.ta} ${dg === "நீசம்" ? "நீசம்" : ll.isCombust ? "அஸ்தங்கம்" : "பலவீனம்"} — தன்னம்பிக்கைக்கு முயற்சி`, -1);
    else if (dg === "உச்சம்" || dg === "ஆட்சி" || st.level === "strong") E.add(`லக்னாதிபதி ${ll.ta} ${dg || "பலம்"} — ஆளுமைக்கு வலு`, +1);
    if (E.occupants(h).some((p) => p.ta !== ll.ta && MALEFICS.includes(p.ta))) E.add("லக்னாதிபதி பாபருடன் — மன அழுத்த சூழல்", -1);       // 12.1
    if (MOVABLE.includes(ll.rashiIdx) && E.aspectors(h).some((p) => BENEFICS.includes(p.ta))) E.add("லக்னாதிபதி சர ராசியில் சுப பார்வையுடன் — புகழ், பொருள், சுகம்", +1); // 12.6
  }
  const ben1 = occ1.filter((p) => BENEFICS.includes(p.ta)), mal1 = occ1.filter((p) => MALEFICS.includes(p.ta));
  if (ben1.length) E.add(`லக்னத்தில் சுபர் ${ben1.map((p) => p.ta).join(", ")} — இனிய தோற்றம், நல்ல பழக்கம்`, +1);              // 12.4
  if (mal1.length) E.add(`லக்னத்தில் பாபர் ${mal1.map((p) => p.ta).join(", ")} — கடின இயல்பு / உடல் கவனம்`, -1);
  const bjv = ["புதன்", "குரு", "சுக்கிரன்"].map(E.find).filter((p) => p && (KENDRA.includes(E.houseOf(p)) || TRIKONA.includes(E.houseOf(p))));
  if (bjv.length >= 2) E.add(`${bjv.map((p) => p.ta).join(", ")} கேந்திர/திரிகோணத்தில் — உடல் வலிமை, அறிவு, மதிப்பு`, +1);          // 12.5
  // 12.3: Moon or lagna with malefic and no benefic aspect
  if (moon) { const mh = E.houseOf(moon); const malOnMoon = E.occupants(mh).some((p) => p.ta !== "சந்திரன்" && MALEFICS.includes(p.ta)) || E.aspectors(mh).some((p) => MALEFICS.includes(p.ta)); const benOnMoon = E.occupants(mh).some((p) => p.ta !== "சந்திரன்" && BENEFICS.includes(p.ta)) || E.aspectors(mh).some((p) => BENEFICS.includes(p.ta));
    if (malOnMoon && !benOnMoon) E.add("சந்திரன் பாபத் தொடர்பில், சுப பார்வை இல்லை — மன அமைதிக்கு முயற்சி", -1); else if (benOnMoon && !malOnMoon) E.add("சந்திரன் சுப தொடர்பில் — மன நிறைவு", +1); }
  if (E.yogaNames.has("கஜகேசரி யோகம்")) { E.add("கஜகேசரி யோகம் — புகழ், அறிவு", +1); E.chip("கஜகேசரி யோகம்", "good"); }
  if (E.yogaNames.has("கேமத்ரும யோகம்") && !E.yogaNames.has("கேமத்ரும பங்கம்")) { E.add("கேமத்ரும யோகம் — தனிமை உணர்வு; துணை தேவை", -1); E.chip("கேமத்ரும யோகம்", "warn"); }
  // karakamsa (BPHS 33.9–11): benefics in / around the atmakaraka's navamsa
  const ak = E.charaKaraka("ஆத்மகாரகன்") || E.charaKaraka("Atmakaraka");
  if (ak) { const akNav = E.vRashi("d9", ak.ta); if (akNav != null) { const inK = E.P.filter((p) => p.ta !== ak.ta && E.vRashi("d9", p.ta) === akNav); const b = inK.filter((p) => BENEFICS.includes(p.ta)).length, m = inK.filter((p) => MALEFICS.includes(p.ta)).length;
    if (b && !m) E.add(`காரகாம்சத்தில் (${RASHIS[akNav]}) சுபர் — வாழ்க்கை நோக்கம் தெளிவு, மதிப்பு`, +1); else if (m && !b) E.add(`காரகாம்சத்தில் (${RASHIS[akNav]}) பாபர் — வாழ்க்கைப் பாதையில் போராட்டம்`, -1);
    E.chip(`ஆத்மகாரகன்: ${ak.ta}`, "info"); } }
  E.arudhaFactor(1, "ஆரூட லக்னம்");
  E.sav(1, "லக்ன"); if (ll) E.functional(ll.ta, "லக்னாதிபதி");
  E.dashaFactor([1], ll ? [ll.ta] : [], "சுய");
  const v = E.verdict(["வலுவான ஆளுமை, உடல்-மன உறுதி", "நல்ல ஆளுமை", "நடுத்தரம் — மன உறுதிக்கு முயற்சி", "உடல்-மன உறுதியில் கவனம்"]);
  const summary = v.verdictColor === COLOR.bad ? "தன்னம்பிக்கை, உடல்நலம், மன அமைதி — மூன்றுக்கும் தொடர் முயற்சி தேவை; லக்னாதிபதி பரிகாரம், தினசரி தியானம் உதவும்."
    : v.verdictColor === COLOR.mid ? "ஆளுமை நடுத்தரம்; லக்னாதிபதி தசை காலத்தில் தன்னம்பிக்கை உயரும்."
    : "உடல் உறுதி, தன்னம்பிக்கை, மதிப்பு — மூன்றும் உள்ள அமைப்பு.";
  return { area: "சுயம்", score: E.score, ...v, summary, factors: E.factors, chips: E.chips, details: { lagnaLord: ll ? ll.ta : null, lagnaLordHouse: ll ? E.houseOf(ll) : null, atmakaraka: ak ? ak.ta : null } };
}

// ── 9. ஆன்மீகம் / தர்மம் (9, 12, 5; குரு, கேது, சனி; D20) ──
export function analyzeSpirituality(horoscope, grahaBala, ctx = {}) {
  const E = mk(horoscope, grahaBala, ctx, { n: "ஆன்மீகம்", in: "ஆன்மீகத்தில்", to: "ஆன்மீகத்துக்கு" });
  const l9 = E.find(E.lordOfHouse(9)), l12 = E.find(E.lordOfHouse(12)), jup = E.find("குரு"), ketu = E.find("கேது"), sat = E.find("சனி");
  const occ9 = E.occupants(9), occ12 = E.occupants(12);
  // BPHS 20.1–2: 9L strong in 9; Jupiter in 9 with 9L in kendra → very fortunate / dharmic
  if (l9 && E.houseOf(l9) === 9 && E.strength(l9.ta).level !== "weak") E.add(`9-ஆம் அதிபதி ${l9.ta} 9-இலே பலத்துடன் — தர்ம வழியில் அதிர்ஷ்டம்`, +2);
  if (jup && occ9.includes(jup)) E.add("குரு 9-ஆம் வீட்டில் — குரு பக்தி, தர்ம வழி", +1);
  if (l9 && DUSTHANA.includes(E.houseOf(l9))) E.add(`9-ஆம் அதிபதி ${E.houseOf(l9)}-ஆம் வீட்டில் — நம்பிக்கையில் சோதனை`, -1);
  // BPHS 23.10: benefic in 12th + 12L exalted / with or aspected by benefic → moksha
  const ben12 = occ12.filter((p) => BENEFICS.includes(p.ta));
  if (ben12.length && l12 && (E.dignity(l12) === "உச்சம்" || E.occupants(E.houseOf(l12)).some((p) => p.ta !== l12.ta && BENEFICS.includes(p.ta)) || E.aspectors(E.houseOf(l12)).some((p) => BENEFICS.includes(p.ta)))) { E.add("12-ஆம் வீட்டில் சுபர் + அதிபதி சுப தொடர்பு — மோட்ச வழி, ஆன்மீக நிறைவு", +2); E.chip("மோட்ச யோகம்", "good"); }
  else if (ben12.length) E.add(`12-ஆம் வீட்டில் சுபர் ${ben12.map((p) => p.ta).join(", ")} — நல்ல வழியில் செலவு, தியானம்`, +1);
  if (l12 && E.houseOf(l12) !== 12 && DUSTHANA.includes(E.houseOf(l12)) && E.occupants(E.houseOf(l12)).some((p) => p.ta !== l12.ta && MALEFICS.includes(p.ta))) E.add("12-ஆம் அதிபதி பாபருடன் துஷ்டானத்தில் — செலவு, தூக்கம், மன அமைதியில் கவனம்", -1); // 23.5
  // BPHS 79.2: four or more strong planets in one bhava → ascetic yoga
  const counts = {}; for (const p of E.P) if (!["ராகு", "கேது"].includes(p.ta)) counts[p.rashiIdx] = (counts[p.rashiIdx] || 0) + 1;
  const cluster = Object.entries(counts).find(([, n]) => n >= 4);
  if (cluster) { E.add(`${RASHIS[Number(cluster[0])]}-இல் நான்கு கிரகங்கள் — துறவு / தீவிர ஆன்மீக நாட்டம்`, +2); E.chip("பிரவ்ரஜ்யா யோகம்", "good"); }
  // Ketu (moksha karaka) with Jupiter or in 12/9/4/8; Saturn–Ketu detachment
  if (ketu) { const kh = E.houseOf(ketu); if (jup && (E.conj(ketu, jup) || E.aspectsHouse(jup, kh))) E.add("கேது குரு தொடர்பில் — ஆன்மீக ஞானம்", +1); else if ([12, 9, 4, 8].includes(kh)) E.add(`கேது ${kh}-ஆம் வீட்டில் — உள்முக நாட்டம்`, +1); if (sat && E.conj(ketu, sat)) { E.add("சனி + கேது — பற்றின்மை, தனிமை விருப்பம்", 0); E.chip("பற்றின்மை", "info"); } }
  E.karakaStrength("குரு", "தர்ம காரகன் குரு", 1);
  // BPHS 33.8: atmakaraka in Pisces navamsa → emancipation; 33.12 contrary indications not scored
  const ak = E.charaKaraka("ஆத்மகாரகன்") || E.charaKaraka("Atmakaraka");
  if (ak && E.vRashi("d9", ak.ta) === 11) { E.add(`ஆத்மகாரகன் ${ak.ta} மீன நவாம்சத்தில் — மோட்ச நாட்டம்`, +1); E.chip("மீன காரகாம்சம்", "good"); }
  // vimsamsa (BPHS 7.1: worship / upasana from D20)
  if (l9) E.vargaDignity("d20", l9.ta, "9-ஆம் அதிபதி", "விம்சாம்ச"); E.vargaDignity("d20", "குரு", "குரு", "விம்சாம்ச");
  const d20L = E.vLagna("d20"); if (d20L != null && jup) { const r = E.vRashi("d20", "குரு"); if (r != null) { const h = ((r - d20L + 12) % 12) + 1; if ([1, 5, 9].includes(h)) E.add(`விம்சாம்சத்தில் குரு ${h}-ஆம் வீட்டில் — உபாசனை ஆதரவு`, +1); } }
  E.arudhaFactor(9, "பிதுர் பதம்"); E.arudhaFactor(12, "உபபத பதம்");
  E.sav(9, "9-ஆம்"); E.sav(12, "12-ஆம்");
  if (l9) E.functional(l9.ta, "9-ஆம் அதிபதி");
  E.dashaFactor([9, 12, 5], ["குரு", "கேது"], "ஆன்மீக");
  const v = E.verdict(["ஆன்மீக நாட்டம் வலுவானது", "ஆன்மீக ஆதரவு நல்லது", "நடுத்தரம் — வழிபாட்டால் வலுப்படும்", "தர்ம / நம்பிக்கை வழியில் சோதனை"]);
  if (v.verdictColor === COLOR.bad) v.verdictColor = COLOR.mid;
  const summary = E.score >= 1 ? "தர்மம், வழிபாடு, தியானம் — இவற்றில் இயல்பான நாட்டமும் பலனும் உள்ள அமைப்பு; குரு/கேது தசை காலம் ஆன்மீக முன்னேற்றம்."
    : E.score >= -1 ? "ஆன்மீக ஈடுபாடு நடுத்தரம்; தொடர் வழிபாடு மன அமைதி தரும்."
    : "நம்பிக்கையில் சோதனைகள் வரும் காலங்கள் உண்டு; குரு வழிபாடும் 9-ஆம் அதிபதி பரிகாரமும் உதவும்.";
  return { area: "ஆன்மீகம்", score: E.score, ...v, summary, factors: E.factors, chips: E.chips, details: { lord9: l9 ? l9.ta : null, lord12: l12 ? l12.ta : null, cluster: cluster ? RASHIS[Number(cluster[0])] : null } };
}

// All nine at once — keys match topics18 `keyArea` and bhava-phalam LIFE_AREAS keys.
export function analyzeExtendedAreas(horoscope, grahaBala, ctx = {}) {
  if (!horoscope || !horoscope.placements) return {};
  const safe = (fn) => { try { return fn(horoscope, grahaBala, ctx); } catch (_) { return null; } };
  return {
    children: safe(analyzeChildren), education: safe(analyzeEducation), wealth: safe(analyzeWealth), property: safe(analyzeProperty),
    foreign: safe(analyzeForeign), business: safe(analyzeBusiness), family: safe(analyzeFamily), self: safe(analyzeSelf), spirituality: safe(analyzeSpirituality),
  };
}
