// ═══════════════════════════════════════════════════════════════════
// ஒருங்கிணைந்த பலன் engine (server-only) — Rule-connection · Cross-analysis · Contradiction ·
// Master integration · Report structure, built ONLY from values the existing engines already
// computed (computeFullReport R, today's gochara, nakshatra-bhava links, event timing).
// No new astrological rule is invented here: every factor is a classical placement fact
// (lord in kendra/trikona vs dusthana, functional nature, unified strength, SAV, natural
// benefic/malefic occupants, karaka strength, running dasha lord's relation, slow-planet
// gochara from the Moon, doshas) with a ±1 weight — the same thresholds deep-analysis.js uses.
// Every user-visible string is Tamil and factual (CLAUDE.md: no method explanations).
// ═══════════════════════════════════════════════════════════════════
import { CATEGORIES, LIFE_CATEGORIES, categoryByKey } from "./topics18.js";

const RASHIS = ["மேஷம்","ரிஷபம்","மிதுனம்","கடகம்","சிம்மம்","கன்னி","துலாம்","விருச்சிகம்","தனுசு","மகரம்","கும்பம்","மீனம்"];
const RASHI_LORD = ["செவ்வாய்","சுக்கிரன்","புதன்","சந்திரன்","சூரியன்","புதன்","சுக்கிரன்","செவ்வாய்","குரு","சனி","சனி","குரு"];
const BENEFICS = ["குரு","சுக்கிரன்","புதன்","சந்திரன்"];
const MALEFICS = ["சூரியன்","செவ்வாய்","சனி","ராகு","கேது"];
const KENDRA_TRIKONA = [1, 4, 5, 7, 9, 10];
const DUSTHANA = [6, 8, 12];
const SLOW = ["குரு", "சனி", "ராகு", "கேது"];
const EFFECT_TA = { good: "சாதகம்", bad: "கவனம்", neutral: "நடுநிலை" };

const CAUTION_EVENTS = ["health"]; // engine EVENT_TOPICS mood:"caution" — windows = கவனக் காலம், சாதகம் அல்ல
// deep-analysis / life-areas verdict colours → tone (same mapping the client uses)
const toneFromColor = (c) => (/0d7a30|2e7d5b|1b5e20/i.test(c || "") ? "good" : /cc1a1a|c0564f|a02020/i.test(c || "") ? "caution" : "neutral");

const houseOf = (p, lagna) => ((p.rashiIdx - lagna + 12) % 12) + 1;
const houseRashiIdx = (lagna, house) => (lagna + house - 1) % 12;
const pct = (x) => (typeof x === "number" ? Math.round(x) : null);

function verdictFor(score) {
  if (score >= 3) return { verdict: "வலுவான ஆதரவு", tone: "good" };
  if (score >= 1) return { verdict: "நல்ல நிலை", tone: "good" };
  if (score === 0) return { verdict: "கலப்பு", tone: "neutral" };
  if (score >= -2) return { verdict: "கவனம் தேவை", tone: "caution" };
  return { verdict: "கவனம் அதிகம் தேவை", tone: "caution" };
}

// How a planet relates to a category: lord of one of its houses, its karaka, or placed in one.
function relationsOf(ta, cat, lagna, placements) {
  const rel = [];
  const lordOfHouses = cat.houses.filter((hn) => RASHI_LORD[houseRashiIdx(lagna, hn)] === ta);
  if (lordOfHouses.length) rel.push(`${lordOfHouses.join(", ")}-ஆம் வீட்டதிபதி`);
  if (cat.karakas.includes(ta)) rel.push("காரகன்");
  const p = placements.find((x) => x.ta === ta);
  if (p && cat.houses.includes(houseOf(p, lagna))) rel.push(`${houseOf(p, lagna)}-ஆம் வீட்டில்`);
  return rel;
}

export function buildIntegratedReport(h, birth, R, ctx = {}) {
  const { category = null, gochara = [], sadeSati = null, nakBhava = null, eventTimingFor = null, modules = {} } = ctx;
  const placements = h.placements || [];
  const lagna = h.lagna;
  const fnat = R.functionalNature || {};
  const unified = Array.isArray(R.unifiedStrength) ? R.unifiedStrength : [];
  const gbal = Array.isArray(R.grahaBala) ? R.grahaBala : [];
  const av = R.ashtakavargaData || {};
  const keyAreas = R.keyAreas || {};
  const dd = R.dashaData || { dashas: [] };
  const md = (dd.dashas || []).find((x) => x.isCurrent) || null;
  const ad = md ? (md.antardashas || []).find((x) => x.isCurrent) || null : null;
  const uOf = (ta) => unified.find((u) => u.ta === ta) || null;
  const gOf = (ta) => gbal.find((g) => g.ta === ta) || null;
  const natureOf = (ta) => (fnat[ta] && fnat[ta].nature) || "சமம்";
  const pOf = (ta) => placements.find((p) => p.ta === ta) || null;

  const lifeBlock = (cat) => {
    const supporting = [], challenging = [];
    const PLANETS9 = ["சூரியன்","சந்திரன்","செவ்வாய்","புதன்","குரு","சுக்கிரன்","சனி","ராகு","கேது"];
    const sigOf = (text) => { const pl = PLANETS9.filter((n) => text.includes(n)).sort().join(","); const hm = String(text).match(/(\d{1,2})\s*-?ஆம்/); return pl ? `${pl}|${hm ? hm[1] : ""}` : null; };
    const seenSig = new Set();
    // 2026-12-01 audit: ஒரே கிரகம் + ஒரே வீடு பற்றிய காரணி ஒரே திசையில் (ஆதரவு/எதிர்) இரண்டாம் முறை வந்தால் சேர்க்காதே (deep-analysis + வீட்டுச் சுழற்சி இரட்டிப்பு)
    const add = (subject, text, weight) => { const sig = sigOf(text); const key = sig ? `${weight > 0 ? "+" : "-"}${sig}` : null;
      if (key && sig.split("|")[1]) { if (seenSig.has(key)) return; seenSig.add(key); }
      (weight > 0 ? supporting : challenging).push({ subject, text, weight }); };

    // ── வீடுகள் ──
    const houses = cat.houses.map((hn) => {
      const rIdx = houseRashiIdx(lagna, hn);
      const lord = RASHI_LORD[rIdx];
      const lp = pOf(lord);
      const lordHouse = lp ? houseOf(lp, lagna) : null;
      const u = uOf(lord);
      const occupants = placements.filter((p) => p.rashiIdx === rIdx).map((p) => p.ta);
      const sav = Array.isArray(av.sav) ? av.sav[rIdx] : null;
      const sodhitaSav = Array.isArray(av.sodhitaSav) ? av.sodhitaSav[rIdx] : null;
      const subject = `${hn}-ஆம் வீடு`;
      if (lordHouse != null) {
        if (KENDRA_TRIKONA.includes(lordHouse)) add(subject, `${hn}-ஆம் வீட்டதிபதி ${lord} ${lordHouse}-ஆம் வீட்டில் (கேந்திரம்/திரிகோணம்)`, +1);
        else if (DUSTHANA.includes(lordHouse)) add(subject, `${hn}-ஆம் வீட்டதிபதி ${lord} ${lordHouse}-ஆம் வீட்டில் (துஷ்டானம்)`, -1);
      }
      const nat = natureOf(lord);
      if (nat === "யோககாரகன்" || nat === "சுபன்") add(subject, `${hn}-ஆம் வீட்டதிபதி ${lord} — இந்த லக்னத்திற்கு ${nat}`, +1);
      else if (nat === "பாபன்") add(subject, `${hn}-ஆம் வீட்டதிபதி ${lord} — இந்த லக்னத்திற்கு பாபன்`, -1);
      if (u && typeof u.composite === "number") {
        if (u.composite >= 60) add(subject, `${hn}-ஆம் வீட்டதிபதி ${lord} வலு ${pct(u.composite)}%`, +1);
        else if (u.composite < 40) add(subject, `${hn}-ஆம் வீட்டதிபதி ${lord} வலு ${pct(u.composite)}% (குறைவு)`, -1);
      }
      if (lp && lp.isCombust) add(subject, `${hn}-ஆம் வீட்டதிபதி ${lord} அஸ்தங்கம்`, -1);
      if (typeof sav === "number") {
        if (sav >= 30) add(subject, `${hn}-ஆம் வீடு (${RASHIS[rIdx]}) சர்வாஷ்டகவர்க்கம் ${sav} பிந்து`, +1);
        else if (sav <= 24) add(subject, `${hn}-ஆம் வீடு (${RASHIS[rIdx]}) சர்வாஷ்டகவர்க்கம் ${sav} பிந்து (குறைவு)`, -1);
      }
      let b = 0, m = 0;
      for (const o of occupants) {
        if (BENEFICS.includes(o) && b < 2) { b++; add(subject, `${hn}-ஆம் வீட்டில் சுபக்கிரகம் ${o}`, +1); }
        else if (MALEFICS.includes(o) && m < 2) { m++; add(subject, `${hn}-ஆம் வீட்டில் பாபக்கிரகம் ${o}`, -1); }
      }
      return {
        house: hn, rashi: RASHIS[rIdx], lord, lordHouse, lordNature: nat,
        lordStrength: u ? pct(u.composite) : null, lordTier: u ? u.tier : null,
        lordRetro: !!(lp && lp.isRetrograde), lordCombust: !!(lp && lp.isCombust),
        occupants, sav, sodhitaSav,
      };
    });

    // ── காரகர்கள் ──
    const karakas = cat.karakas.map((ta) => {
      const p = pOf(ta); const g = gOf(ta); const u = uOf(ta);
      const hs = p ? houseOf(p, lagna) : null;
      const subject = `காரகன் ${ta}`;
      if (g && typeof g.score === "number") {
        if (g.score >= 7) add(subject, `காரகன் ${ta} ${g.status || ""} (${g.score}/10)`.replace(/\s+\(/, " ("), +1);
        else if (g.score <= 3) add(subject, `காரகன் ${ta} ${g.status || ""} (${g.score}/10) — பலவீனம்`.replace(/\s+\(/, " ("), -1);
      }
      if (hs != null && KENDRA_TRIKONA.includes(hs)) add(subject, `காரகன் ${ta} ${hs}-ஆம் வீட்டில் (கேந்திரம்/திரிகோணம்)`, +1);
      else if (hs != null && DUSTHANA.includes(hs)) add(subject, `காரகன் ${ta} ${hs}-ஆம் வீட்டில் (துஷ்டானம்)`, -1);
      if (p && p.isCombust) add(subject, `காரகன் ${ta} அஸ்தங்கம்`, -1);
      return { ta, house: hs, rashi: p ? p.rashi : null, status: g ? g.status : null, score: g ? g.score : null,
        nature: natureOf(ta), strength: u ? pct(u.composite) : null, retro: !!(p && p.isRetrograde), combust: !!(p && p.isCombust) };
    });

    // ── பிற engine-களின் தீர்ப்புகள் (deep-analysis) ──
    const ka = cat.keyArea ? keyAreas[cat.keyArea] : null;
    if (ka && Array.isArray(ka.factors)) {
      for (const f of ka.factors) if (f && f.text && typeof f.weight === "number" && f.weight !== 0) add("ஆழ் பகுப்பாய்வு", f.text, f.weight > 0 ? 1 : -1);
    }

    // ── தசை சூழல் ──
    const rel = (ta) => (ta ? relationsOf(ta, cat, lagna, placements) : []);
    const mdRel = md ? rel(md.name) : [], adRel = ad ? rel(ad.name) : [];
    if (md) {
      if (mdRel.length) add("தசை", `நடப்பு ${md.name} தசை இப்பிரிவைத் தூண்டுகிறது (${md.name} = ${mdRel.join(", ")}) — இக்காலத்தில் பலன் வெளிப்படும்`, natureOf(md.name) === "பாபன்" ? -1 : +1);
      const mp = pOf(md.name); const mh = mp ? houseOf(mp, lagna) : null;
      if (!mdRel.length && mh != null && DUSTHANA.includes(mh)) add("தசை", `நடப்பு மகா தசை ${md.name} ${mh}-ஆம் வீட்டில் — இப்பிரிவுக்குத் தொடர்பு குறைவு`, -1);
    }
    if (ad && adRel.length) add("புக்தி", `நடப்பு ${ad.name} புக்தி இப்பிரிவைத் தூண்டுகிறது (${ad.name} = ${adRel.join(", ")}) — இக்காலத்தில் பலன் வெளிப்படும்`, natureOf(ad.name) === "பாபன்" ? -1 : +1);

    // ── கோசாரம் (மெதுவான கிரகங்கள் மட்டும்; சந்திரனிலிருந்து) ──
    const transit = (gochara || []).filter((g) => SLOW.includes(g.ta)).map((g) => {
      const onCat = cat.houses.includes(houseOf(g, lagna));
      if (g.effect === "good") add("கோசாரம்", `${g.ta} கோசாரம் சந்திரனிலிருந்து ${g.houseFromMoon}-ஆம் இடம் — சாதகம்${onCat ? " (இப்பிரிவு வீட்டில்)" : ""}`, +1);
      else if (g.effect === "bad") add("கோசாரம்", `${g.ta} கோசாரம் சந்திரனிலிருந்து ${g.houseFromMoon}-ஆம் இடம் — கவனம்${onCat ? " (இப்பிரிவு வீட்டில்)" : ""}`, -1);
      return { ta: g.ta, rashi: g.rashi, houseFromMoon: g.houseFromMoon, effect: EFFECT_TA[g.effect] || "நடுநிலை", onCategoryHouse: onCat };
    });

    // ── தோஷங்கள் ──
    const doshas = [];
    if (cat.key === "marriage" && R.chevvaiDosham && R.chevvaiDosham.present) {
      doshas.push({ name: "செவ்வாய் தோஷம்", status: R.chevvaiDosham.cancelled ? "நிவர்த்தி உண்டு" : (R.chevvaiDosham.severityText || "உள்ளது") });
      if (!R.chevvaiDosham.cancelled) add("தோஷம்", `செவ்வாய் தோஷம் — ${R.chevvaiDosham.severityText || "உள்ளது"}`, -1);
    }
    if ((cat.key === "personal" || cat.key === "spirituality") && R.kalaSarpa && R.kalaSarpa.present) {
      doshas.push({ name: "கால சர்ப்ப யோகம்", status: R.kalaSarpa.type || "உள்ளது" });
      if (cat.key === "personal") add("தோஷம்", "கால சர்ப்ப யோகம் உள்ளது", -1);
    }
    if (cat.key === "health" && sadeSati && sadeSati.active) {
      // "ஏழரைச் சனி" என்ற பெயர் 12, 1, 2-க்கு மட்டும்; அஷ்டம/அர்த்தாஷ்டம/கண்டகச் சனி அதன் சொந்தப் பெயரில்
      doshas.push(sadeSati.isEzharai ? { name: "ஏழரைச் சனி", status: sadeSati.phase || "நடப்பு" } : { name: sadeSati.phase, status: "நடப்பு" });
      add("கோசாரம்", sadeSati.isEzharai ? `ஏழரைச் சனி — ${sadeSati.phase || "நடப்பு"}` : `சனி கோசாரம் — ${sadeSati.phase}`, -1);
    }

    // ── நட்சத்திர-பாவக இணைப்பு (இப்பிரிவு வீடுகள்) ──
    const nakshatraLinks = nakBhava && Array.isArray(nakBhava.houses)
      ? nakBhava.houses.filter((hs) => cat.houses.includes(hs.houseNum)).map((hs) => ({
          house: hs.houseNum, theme: hs.theme || hs.houseTa || null, isEmpty: !!hs.isEmpty,
          planets: Array.isArray(hs.planets) ? hs.planets.map((p) => (typeof p === "string" ? p : p.ta)).filter(Boolean) : [],
        }))
      : [];

    // ── முரண்பாடு + தீர்வு ──
    const conflicts = [];
    const subjects = new Set([...supporting, ...challenging].map((f) => f.subject));
    for (const s of subjects) {
      const pro = supporting.filter((f) => f.subject === s), con = challenging.filter((f) => f.subject === s);
      if (!pro.length || !con.length) continue;
      let resolution;
      if (s === "தசை" || s === "புக்தி") resolution = "தசை முதன்மை — தசைக் காலத்தில் இதுவே மேலோங்கும்";
      else if (s === "கோசாரம்") resolution = "கோசாரம் தற்காலிகம் — தசைப் பலனே முதன்மை";
      else if (s.startsWith("காரகன் ")) {
        const u = uOf(s.slice(7));
        resolution = u && u.composite >= 60 ? "பலம் உயர்வு — ஆதரவு மேலோங்கும்" : u && u.composite < 40 ? "பலம் குறைவு — கவனம் மேலோங்கும்" : "கலப்பு — தசை/கோசார காலத்தில் வெளிப்படும்";
      } else {
        const hn = parseInt(s, 10);
        const hb = houses.find((x) => x.house === hn);
        resolution = hb && typeof hb.sav === "number" && hb.sav >= 30 ? "வீட்டு ஆதரவு உயர்வு — ஆதரவு மேலோங்கும்"
          : hb && typeof hb.sav === "number" && hb.sav <= 24 ? "வீட்டு ஆதரவு குறைவு — கவனம் மேலோங்கும்"
          : "கலப்பு — தசை/கோசார காலத்தில் வெளிப்படும்";
      }
      conflicts.push({ subject: s, pro: pro.map((f) => f.text), con: con.map((f) => f.text), resolution });
    }

    // ── நிகழ்வு காலம் — Mode 1-உம் Mode 2-உம் (engine calcEventTiming; backtest-இன் அதே விதி).
    //    mood "caution" (ஆரோக்கியம்): windows = கவனக் காலம்; மற்றவை = சாதக காலம். `next` = இன்றிலிருந்து
    //    முதலில் வரும் காலம் (நம்பிக்கை ≥ நடுத்தரம்; இல்லையேல் முதல் window) — முழுப் பலனின் "எப்போது" வரிக்கு.
    let timing = null;
    if (cat.eventKey && typeof eventTimingFor === "function") {
      try {
        const et = eventTimingFor(cat.eventKey);
        if (et && Array.isArray(et.windows)) {
          const mood = CAUTION_EVENTS.includes(cat.eventKey) ? "caution" : "good";
          const windows = et.windows.slice().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 3)
            .map((w) => ({ start: w.start, end: w.end, md: w.md, ad: w.ad, score: w.score, confidence: w.confidence || null,
              sub: Array.isArray(w.subWindows) && w.subWindows.length ? { name: w.subWindows[0].name, start: w.subWindows[0].start, end: w.subWindows[0].end } : null }));
          const byStart = windows.slice().sort((a, b) => a.start - b.start);
          const next = byStart.find((w) => w.confidence !== "குறைவு") || byStart[0] || null;
          timing = { mood, promise: typeof et.promise === "number" ? et.promise : null, windows, next };
        }
      } catch (_) { timing = null; }
    }

    // ஆன்மீகம் / பரிகாரம் (13): பரிகாரத் திட்டத்தின் சுருக்கம் (remedy.js) இந்த block-இலேயே
    const remedy = cat.key === "spirituality" && modules.remedy ? modules.remedy : null;

    const score = supporting.length - challenging.length;
    const own = verdictFor(score);
    const verdict = ka && ka.verdict ? ka.verdict : own.verdict;
    const tone = ka && ka.verdictColor ? toneFromColor(ka.verdictColor) : own.tone;
    return {
      key: cat.key, n: cat.n, label: cat.label, kind: "life",
      houses, karakas, supporting, challenging, conflicts,
      dasha: { md: md ? md.name : null, ad: ad ? ad.name : null, mdRelation: mdRel, adRelation: adRel },
      transit, doshas, nakshatraLinks, timing, remedy,
      related: cat.related.map((k) => ({ key: k, label: (categoryByKey(k) || {}).label || k })),
      score, verdict, tone, verdictColor: ka && ka.verdictColor ? ka.verdictColor : null,
      verdictSource: ka && ka.verdict ? "deep" : "integrated",
      summary: ka && ka.summary ? ka.summary : null,
    };
  };

  const moduleBlock = (cat) => {
    const data = {};
    const strip = (s) => String(s || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").trim();
    if (cat.module === "yogas") {
      // 14 — ஜாதகத்தில் உள்ள யோகங்கள் (பெயர், வகை, அமைப்பு + பலன் ஒரு வரி)
      const all = [...(R.classicalYogas || []), ...(R.mahapurushaYogas || [])];
      data.yogas = all.map((y) => ({ name: y.name, type: y.type === "dosha" ? "dosha" : "yoga", desc: strip(y.desc || y.effect || "") }));
      data.counts = { yoga: data.yogas.filter((y) => y.type === "yoga").length, dosha: data.yogas.filter((y) => y.type === "dosha").length };
    } else if (cat.module === "doshas") {
      // 15 — செவ்வாய் தோஷம் (மூன்று இடத்திலிருந்தும்), கால சர்ப்பம், ஏழரைச் சனி / அஷ்டமச் சனி
      const cv = R.chevvaiDosham || null;
      data.chevvai = cv ? { present: !!cv.present, cancelled: !!cv.cancelled, severity: cv.severityText || null, from: [cv.fromLagna ? "லக்னம்" : null, cv.fromMoon ? "சந்திரன்" : null, cv.fromVenus ? "சுக்கிரன்" : null].filter(Boolean),
        marsHouse: cv.marsHouseFromLagna || null, cancelReason: cv.cancelled ? strip(cv.cancelReason) : null, remedy: cv.present && !cv.cancelled ? strip(cv.remedy) : null } : null;
      const ks = R.kalaSarpa || null;
      data.kalaSarpa = ks ? { present: !!ks.present, partial: !!ks.partial, type: ks.type || null, remedy: ks.present ? strip(ks.remedy) : null } : null;
      data.sadeSati = sadeSati ? { active: !!sadeSati.active, isEzharai: !!sadeSati.isEzharai, phase: sadeSati.phase || null, stage: sadeSati.stage || null, desc: strip(sadeSati.desc), severity: sadeSati.severity || null } : null;
    } else if (cat.module === "advanced") {
      // 18 — தசை (நடப்பு + அடுத்த மாற்றம்), கோசாரம் (மெதுவான கிரகங்கள்), வர்க்கம் (வர்கோத்தமம்), அஷ்டகவர்க்கம் (வீடு வாரியாக)
      const a = modules.advanced || null;
      data.dasha = a ? a.dasha : { md: md ? { name: md.name, end: md.endDate } : null, ad: ad ? { name: ad.name, end: ad.endDate } : null, nextAd: null, systems: 6 };
      data.transit = (gochara || []).filter((g) => SLOW.includes(g.ta)).map((g) => ({ ta: g.ta, rashi: g.rashi || null, houseFromMoon: g.houseFromMoon, effect: EFFECT_TA[g.effect] || "நடுநிலை" }));
      data.vargottama = a ? a.vargottama : [];
      data.savByHouse = a ? a.savByHouse : []; data.savStrong = a ? a.savStrong : []; data.savWeak = a ? a.savWeak : []; data.sodhyaPinda = a ? a.sodhyaPinda : null;
      data.divisionalCharts = 16;
    } else if (cat.module === "predictions") {
      // 16 — இன்று (சந்திரனிலிருந்து 9 கிரகக் கோசாரம்), இந்த மாதம் (ராசி மாற்றங்கள், தாரா நாட்கள், சந்திராஷ்டமம், புக்தி முடிவு), இந்த ஆண்டு (வர்ஷபலன்)
      data.today = (gochara || []).map((g) => ({ ta: g.ta, rashi: g.rashi || null, houseFromMoon: g.houseFromMoon, effect: EFFECT_TA[g.effect] || "நடுநிலை" }));
      const p = modules.predictions || null;
      data.month = p ? p.month : null; data.year = p ? p.year : null;
    } else if (cat.module === "porutham") {
      // 17 — இந்த ஜாதகரின் பொருத்த அடையாளங்கள் (இணையர் விவரம் வந்தால் 10 பொருத்தம் தனிப் பக்கத்தில்)
      data.profile = modules.compatibility || null;
    } else if (cat.module === "muhurtha") {
      // 12 — இந்த ஜாதகருக்கு வரும் 30 நாளில் நல்ல நாட்கள் / தவிர்க்க வேண்டிய நாட்கள் + இன்றைய நேரங்கள்
      const mu = modules.muhurtham || null;
      data.good = mu ? mu.good : []; data.avoid = mu ? mu.avoid : []; data.today = mu ? mu.today : null; data.days = mu ? mu.days : 0;
    }
    return { key: cat.key, n: cat.n, label: cat.label, kind: "module", module: cat.module, data,
      related: (cat.related || []).map((k) => ({ key: k, label: (categoryByKey(k) || {}).label || k })) };
  };

  if (category) {
    const cat = categoryByKey(category);
    if (!cat) return { mode: "single", category, error: "unknown category" };
    return { mode: "single", category, block: cat.kind === "life" ? lifeBlock(cat) : moduleBlock(cat) };
  }
  // ── Mode 2: எல்லா 18 பிரிவும் + முழு வாழ்க்கைச் சுருக்கம் (overview) ──
  // overview = பிரிவு block-களின் மதிப்புகளின் தொகுப்பு மட்டும் (புதிய விதி இல்லை): வலுவான / கவனம் தேவை பிரிவுகள்,
  // நடப்பு தசை-புக்தி தூண்டும் பிரிவுகள், வரும் 12 ஆண்டுக் காலங்கள் (பிரிவு வாரியாக `next`), நிலவும் தோஷங்கள், ஒரு வரி வாசிப்பு.
  const categories = CATEGORIES.map((cat) => (cat.kind === "life" ? lifeBlock(cat) : moduleBlock(cat)));
  const life = categories.filter((b) => b.kind === "life");
  const rank = (b) => (typeof b.score === "number" ? b.score : 0) + (b.verdictSource === "deep" ? 0.5 : 0);
  const strong = life.filter((b) => b.tone === "good").sort((a, b) => rank(b) - rank(a)).slice(0, 5).map((b) => ({ key: b.key, label: b.label, verdict: b.verdict }));
  const care = life.filter((b) => b.tone === "caution").sort((a, b) => rank(a) - rank(b)).slice(0, 5).map((b) => ({ key: b.key, label: b.label, verdict: b.verdict }));
  const owns = (rels) => (rels || []).some((x) => /அதிபதி|காரகன்/.test(x)); // இருப்பு மட்டும் போதாது — ஆதிபத்யம்/காரகத்துவம்
  const activates = life.filter((b) => owns(b.dasha.mdRelation) || owns(b.dasha.adRelation)).map((b) => ({ key: b.key, label: b.label }));
  const upcoming = life.filter((b) => b.timing && b.timing.next)
    .map((b) => ({ key: b.key, label: b.label, mood: b.timing.mood, start: b.timing.next.start, end: b.timing.next.end, md: b.timing.next.md, ad: b.timing.next.ad, confidence: b.timing.next.confidence }))
    .sort((a, b) => a.start - b.start);
  const doshaBlock = categories.find((b) => b.kind === "module" && b.module === "doshas");
  const doshas = [];
  if (doshaBlock && doshaBlock.data) {
    const d = doshaBlock.data;
    if (d.chevvai && d.chevvai.present) doshas.push({ name: "செவ்வாய் தோஷம்", status: d.chevvai.cancelled ? "நிவர்த்தி உண்டு" : (d.chevvai.severity || "உள்ளது") });
    if (d.kalaSarpa && d.kalaSarpa.present) doshas.push({ name: "கால சர்ப்ப தோஷம்", status: "உள்ளது" });
    if (d.sadeSati && d.sadeSati.active) doshas.push(d.sadeSati.isEzharai ? { name: "ஏழரைச் சனி", status: d.sadeSati.phase || "நடப்பு" } : { name: d.sadeSati.phase, status: "நடப்பு" });
  }
  const reading = life.map((b) => ({ key: b.key, n: b.n, label: b.label, verdict: b.verdict, tone: b.tone,
    mood: b.timing ? b.timing.mood : null, next: b.timing && b.timing.next ? { start: b.timing.next.start, end: b.timing.next.end, md: b.timing.next.md, ad: b.timing.next.ad } : null }));
  return {
    mode: "full",
    dasha: { md: md ? md.name : null, ad: ad ? ad.name : null },
    overview: { strong, care, activates, upcoming, doshas, reading },
    categories,
  };
}

export { LIFE_CATEGORIES };
