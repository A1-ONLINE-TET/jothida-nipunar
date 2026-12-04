// ═══════════════════════════════════════════════════════════════════
// இணைப்புச் சோதனை (2026-12-04 ஆடிட்) — பகுதிகளுக்கு இடையிலான ஒத்திசைவு.
// ஒவ்வொரு பகுதியும் தனியே சரியாக இருந்தாலும், ஒரே மதிப்பு இரு இடங்களில் வேறாக வந்தால் இங்கே பிடிபடும்.
// Runs the real worker orchestrator on the in-Worker engine (no network).
// ═══════════════════════════════════════════════════════════════════
import * as c from "../worker/src/compute.js";
import * as m from "../src/engine.js";

let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.error(`✗ ${name}`); } };
const pad = (n) => String(n).padStart(2, "0");
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function randomBirths(n, seed) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const y = 1930 + Math.floor(r() * 96), mo = 1 + Math.floor(r() * 12), d = 1 + Math.floor(r() * 28), hh = Math.floor(r() * 24), mi = Math.floor(r() * 60);
    out.push({ dobISO: `${y}-${pad(mo)}-${pad(d)}`, time24: `${pad(hh)}:${pad(mi)}`, lat: +(8 + r() * 24).toFixed(4), lon: +(70 + r() * 20).toFixed(4), ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, name: "", gender: i % 2 ? "ஆண்" : "பெண்" });
  }
  return out;
}

// ── 1. Swiss பாதை ↔ in-Worker பாதை: ஒரே நிலைகளுக்கு ஒரே ஜாதகம் ─────────────────────
// horoscope_api.py அனுப்பும் வடிவை (அதன் வட்டமிடல் விதிகளுடன்) engine வெளியீட்டிலிருந்து உருவாக்கி parseBackendResponse வழியே
// ஓட்டுகிறோம். நிலைகள் ஒன்றே என்பதால் வர்க்கம், சர காரகர், திதி, ஆரூடம் எல்லாம் ஒன்றாக வர வேண்டும்.
const r2 = (x) => Math.round(x * 100) / 100, r6 = (x) => Math.round(x * 1e6) / 1e6;
function synthBackend(h, { exactNodes = true, oldTithi = false } = {}) {
  const L = h.lagnaFullLong, lr = Math.floor(L / 30);
  const planets = h.placements.map((p) => {
    const sid = p.fullLongExact, rashi = Math.floor(sid / 30), nak = Math.floor(sid / (360 / 27));
    const o = { ta: p.ta, fullLong: r2(sid), dms: p.dms, speed: p.speed ?? 0, rashi, degree: r2(sid % 30), nakshatra_ta: m.NAKSHATRAS[nak], nakshatra_pada: Math.floor((sid % (360 / 27)) / (360 / 108)) + 1, house: ((rashi - lr + 12) % 12) + 1, is_retrograde: !!p.isRetrograde };
    if (exactNodes || (p.ta !== "ராகு" && p.ta !== "கேது")) o.fullLongExact = r6(sid);
    return o;
  });
  return { planets, mc: h.mcFullLong, armc: h.armc, obliquity: h.obliquity,
    lagna: { rashi: lr, degree: r2(L % 30), dms: h.lagnaDMS, fullLong: r2(L), ...(exactNodes ? { fullLongExact: r6(L) } : {}), nakshatra_ta: h.lagnaNakshatra, pada: h.lagnaPada },
    moon_rashi_ta: h.moonRashi, sun_rashi_ta: h.sunSign, nakshatra_ta: h.nakshatra, nakshatra_pada: h.nakshatraPada,
    tithi: oldTithi && (h.tithi === "பௌர்ணமி" || h.tithi === "அமாவாசை") ? "பௌர்ணமி/அமாவாசை" : h.tithi, paksham: h.paksham, yogam: h.yogam, karanam: h.karanam };
}
{
  const births = randomBirths(24, 11);
  let vargaSame = true, karakaSame = true, lagnaSame = true, arudha = true, degOk = true, navLagnaSame = true;
  const VK = ["navamsaData", "d2Data", "d3Data", "d4Data", "d7Data", "d10Data", "d12Data", "d16Data", "d20Data", "d24Data", "d27Data", "d40Data", "d45Data", "d60Data"];
  const sig = (r) => VK.map((k) => r[k].map((p) => Object.entries(p).filter(([kk]) => /Rashi$|RashiIdx$/.test(kk) && !/^rashi/.test(kk)).map(([, v]) => v).join("/")).join(",")).join("|");
  for (const b of births) {
    const h0 = c.buildHoroscope(b, null), h1 = c.buildHoroscope(b, synthBackend(h0));
    const r0 = c.computeFullReport(h0, b), r1 = c.computeFullReport(h1, b);
    if (sig(r0) !== sig(r1)) vargaSame = false;
    if (JSON.stringify(h0.charaKarakas.map((k) => k.planet)) !== JSON.stringify(h1.charaKarakas.map((k) => k.planet))) karakaSame = false;
    if (h0.lagna !== h1.lagna || Math.abs(h0.lagnaFullLong - h1.lagnaFullLong) > 2e-6) lagnaSame = false;
    if (!h1.arudhaLagna || h1.arudhaLagna.rashiName !== h0.arudhaLagna.rashiName || !h1.upapadaLagna) arudha = false;
    if (!h1.placements.every((p, i) => Math.abs(p.degExact - h0.placements[i].degExact) < 2e-6 && p.degree === h0.placements[i].degree && p.degExact < 30)) degOk = false;
    if (r0.chartMeta.navamsaLagna !== r1.chartMeta.navamsaLagna) navLagnaSame = false;
  }
  ok("swiss path: every varga sign equals the in-Worker path (24 charts × 14 vargas)", vargaSame);
  ok("swiss path: chara karakas identical", karakaSame);
  ok("swiss path: lagna longitude carried at 6 decimals", lagnaSame);
  ok("swiss path: arudha / upapada lagna present and equal", arudha);
  ok("swiss path: degree-in-sign from the exact longitude (never 30.00)", degOk);
  ok("swiss path: navamsa lagna identical", navLagnaSame);
  // பழைய backend (ராகு/கேது, லக்னத்துக்கு துல்லிய மதிப்பு இல்லை; 15-ஆம் திதி ஒரே பெயர்) — parser தாங்க வேண்டும்
  const amav = { dobISO: "2004-01-21", time24: "20:10", lat: 13.08, lon: 80.27, ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5 };
  const pour = { ...amav, dobISO: "2004-01-07" };
  for (const [b, want] of [[amav, "அமாவாசை"], [pour, "பௌர்ணமி"]]) {
    const h0 = c.buildHoroscope(b, null);
    ok(`engine: ${want} birth is named ${want}`, h0.tithi === want);
    const h1 = c.buildHoroscope(b, synthBackend(h0, { exactNodes: false, oldTithi: true }));
    ok(`swiss path (old backend): 15th tithi split by paksham → ${want}`, h1.tithi === want);
    ok("swiss path (old backend): seven planets still exact, nodes within sign", h1.placements.every((p, i) => p.rashiIdx === h0.placements[i].rashiIdx && p.degExact >= 0 && p.degExact < 30 && (i >= 7 || Math.abs(p.degExact - h0.placements[i].degExact) < 2e-6)));
  }
  // லக்னம் ராசி எல்லைக்கு 0.005°-க்குள்: வட்டமிடல் அடுத்த ராசிக்குத் தள்ளக் கூடாது
  const fake = (L) => { const h0 = c.buildHoroscope(amav, null); return m.parseBackendResponse({ ...synthBackend(h0, { exactNodes: false }), lagna: { rashi: Math.floor(L / 30), degree: r2(L % 30), dms: "", fullLong: r2(L), nakshatra_ta: "", pada: 1 } }); };
  const hEdge = fake(59.997);
  ok("swiss path: lagna 59.997° stays in sign 1 (rounded 60.00 must not flip the navamsa lagna)", hEdge.lagna === 1 && Math.floor(hEdge.lagnaFullLong / 30) === 1 && hEdge.lagnaDeg === 29);
}
{
  // in-Worker பாதை: lagnaFullLong எப்போதும் லக்ன ராசிக்குள்
  let inSign = true;
  for (const b of randomBirths(60, 5)) { const h = c.buildHoroscope(b, null); if (Math.floor(h.lagnaFullLong / 30) !== h.lagna) inSign = false; }
  ok("engine: floor(lagnaFullLong / 30) === lagna (60 charts)", inSign);
}

// ── 2. தசை மரம் ↔ அதைப் பயன்படுத்தும் பகுதிகள் ───────────────────────────────────
{
  const ask = await import("../worker/src/ask.js");
  const pr = await import("../src/precision.js");
  const MON = ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"];
  const my = (d) => { const t = new Date(d); return `${MON[t.getMonth()]} ${t.getFullYear()}`; };
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  let fcOk = true, subOk = true, chatOk = true, chatN = 0, lineOk = true;
  for (const b of randomBirths(14, 91)) {
    const h = c.buildHoroscope(b, null), dd = c.computeDasha(h, b), now = m.civilNow();
    const md = dd.dashas.find((x) => x.startDate <= now && now < x.endDate), ad = md && md.antardashas.find((x) => x.startDate <= now && now < x.endDate);
    // வார/மாத கோசாரத்தின் புக்தி முடிவு = தசை tab-இன் அதே நாள் (முன்பு வட்டமிட்ட சந்திர பாகை → ±3 நாள்)
    const f = c.computePeriodForecast(h, b, "month", null);
    if (ad && f.dasha && (f.dasha.ad !== ad.name || f.dasha.adEnd !== iso(ad.endDate))) fcOk = false;
    // நட்சத்திர-பாவக இணைப்பின் உப நட்சத்திராதிபதி = கிருஷ்ணமூர்த்தி கருவியின் அதே (துல்லிய பாகை)
    const nb = c.computeNakBhava(h, b); let seen = 0;
    for (const hs of nb.houses) for (const o of hs.occupants || []) { const p = h.placements.find((x) => x.ta === o.ta); if (p && o.kp && o.kp.subLord) { seen++; if (o.kp.subLord !== pr.subLordOf(p.fullLongExact)) subOk = false; } }
    if (seen < 9) subOk = false;
    // அரட்டையின் முதல் கால வரி = ஒருங்கிணைந்த பலனின் `next` (பலன்கள் அட்டை)
    for (const [cat, q] of [["marriage", "என் திருமண வாழ்க்கை எப்படி இருக்கும், எப்போது?"], ["career", "என் தொழில், வேலை எப்படி இருக்கும், முன்னேற்றம் எப்போது?"], ["property", "எனக்குச் சொத்து, வீடு, வாகனம் எப்போது அமையும்?"]]) {
      const deep = c.computeConsultation(h, b, cat, {}); const A = ask.buildAskAnswer(h, deep.dashaData || dd, q, { ...deep, category: cat, name: "", followUp: false }).answer;
      const dl = A.match(/தற்போது (\S+) தசை \(([^)]+) வரை\) · (\S+) புக்தி \(([^)]+) வரை\)/);
      if (md && ad && (!dl || dl[1] !== md.name || dl[2] !== my(md.endDate) || dl[3] !== ad.name || dl[4] !== my(ad.endDate))) lineOk = false;
      const t = A.match(/(?:நடப்புக் காலமே சாதகமானது|அடுத்த சாதக காலம்): (?:இப்போதிருந்து ([^()]+?) வரை|([^()–]+?) – ([^()]+?)) \((\S+) தசை/);
      const nx = (c.computeIntegrated(h, b, cat).block.timing || {}).next;
      if (t && nx) { chatN++; if (nx.md !== t[4] || (t[1] ? my(nx.end) !== t[1].trim() : my(nx.start) !== t[2].trim() || my(nx.end) !== t[3].trim())) chatOk = false; }
      else if (!!t !== !!nx) chatOk = false;
    }
  }
  ok("period forecast: bhukti + end date = main dasha tree (14 charts)", fcOk);
  ok("nak-bhava sub lord = sub lord of the exact longitude (KP tool)", subOk);
  ok("chat: dasha line (names + month-year) = dasha tree", lineOk);
  ok("chat: first timing line = integrated block's next window", chatOk && chatN > 10);
}

// ── 3. பெயர்ச்சி நாள்: வார/மாத கோசாரம் · ஆண்டுக் காலவரிசை · ராசி பலன் = கோசார அட்டவணை ──────────
{
  const b = { dobISO: "1988-03-14", time24: "09:20", lat: 13.0827, lon: 80.2707, ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, name: "", gender: "male" };
  const h = c.buildHoroscope(b, null); const iso = (d) => { d = new Date(d); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const truth = []; for (let mo = 1; mo <= 12; mo++) for (const ch of c.computeTransitTable(h, b, 2027, mo).changes) if (ch.kind === "rashi") truth.push(ch);
  const hit = (ta, from, to, d) => truth.some((x) => x.ta === ta && x.from === from && x.to === to && x.dateISO === d);
  const tl = c.computeYearTimeline(h, b, "2027-01-01"); const tev = tl.events.filter((e) => e.kind === "transit");
  ok("year timeline: every slow-planet ingress is listed", tev.length === truth.filter((x) => ["குரு", "சனி", "ராகு", "கேது"].includes(x.ta)).length && tev.length > 0);
  ok("year timeline: ingress day = transit table day", tev.every((e) => { const mt = e.text.match(/— (\S+) → (\S+)/); return mt && hit(e.planet, mt[1], mt[2], iso(e.date)); }));
  let fOk = true, nCh = 0; for (const mo of [1, 4, 7, 10]) for (const ch of c.computePeriodForecast(h, b, "month", `2027-${pad(mo)}-01`).changes) { nCh++; if (!hit(ch.ta, ch.from, ch.to, ch.date)) fOk = false; }
  ok("period forecast: sign-change day = transit table day", fOk && nCh > 40);
  const dd = c.computeDasha(h, b); const en = new Date(new Date(tl.end).getTime() + 86400000); let all = true;
  for (const md of dd.dashas) for (const ad of md.antardashas) if (ad.startDate >= new Date(tl.start) && ad.startDate < en && !tl.events.some((e) => (e.kind === "bhukti" || e.kind === "dasha") && Math.abs(+new Date(e.date) - +ad.startDate) < 1000)) all = false;
  ok("year timeline: every bhukti start inside the year is listed", all);
  const yr = c.computeYearlyReport(h, b, 2027); const mid = (mo) => new Date(2027, mo - 1, 1, 6);
  ok("yearly report: month dasha = dasha tree", yr.months.every((x) => { const t = mid(x.month); const md = dd.dashas.find((q) => q.startDate <= t && t < q.endDate); const ad = md.antardashas.find((q) => q.startDate <= t && t < q.endDate); return x.forecast && x.forecast.dasha.md === md.name && x.forecast.dasha.ad === ad.name && x.forecast.dasha.adEnd === iso(ad.endDate); }));
}

// ── 4. ஒரு நாள் — தினப்பலன் · மாத நாட்காட்டி · சாதனப் பஞ்சாங்கம் (dayPanchang) · அறிவிப்புச் செய்தி ──────
{
  const pl = await import("../src/components/panchang-lite.js"); const al = await import("../src/almanac.js");
  const wa = await import("../worker/src/wa-daily.js");
  const b = { dobISO: "1988-03-14", time24: "09:20", lat: 13.0827, lon: 80.2707, ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, name: "", gender: "male" };
  const h = c.buildHoroscope(b, null), dd = c.computeDasha(h, b); const bn = m.NAKSHATRAS.indexOf(h.nakshatra), mr = m.RASHIS.indexOf(h.moonRashi);
  let tOk = true, nOk = true, taraOk = true, chOk = true, timeOk = true, remOk = true, waOk = true, nameOk = true, n = 0;
  for (const [y, mo] of [[2026, 11], [2027, 6]]) { // டிசம்பர் (உதயம் 06:00-க்குப் பின்), ஜூலை (06:00-க்கு முன்)
    const mm = c.computeMonthMuhurta(y, mo, b.lat, b.lon, bn, mr);
    for (let d = 1; d <= mm.length; d++) { n++; const date = new Date(y, mo, d), isoD = `${y}-${pad(mo + 1)}-${pad(d)}`; const x = mm[d - 1];
      const cp = pl.dayPanchang(date, b.lat, b.lon), cm = al.calcMuhurtham(date, b.lat, b.lon, 5.5), day = c.computeDailyBundle(h, dd, b, isoD);
      if (x.tithiName !== cp.tithi || day.today.tithi !== cp.tithi) tOk = false;
      if (x.nakshatra !== cp.nakshatra || day.today.nakshatra !== cp.nakshatra) nOk = false;
      if (x.tara && day.taraBala && x.tara.name !== day.taraBala.name) taraOk = false;
      if (x.chandrashtama !== day.gochara.isChandrashtama) chOk = false;
      for (const k of ["sunrise", "sunset", "rahuKalam", "yamagandam", "kuligai"]) if (day.muhurtham[k] !== cm[k]) timeOk = false;
      if (x.brahma !== day.muhurtham.brahma || x.moonrise !== day.muhurtham.moonrise) timeOk = false;
      if (day.remedy.tithiInfo && !day.today.tithi.includes(day.remedy.tithiInfo.name)) remOk = false;
      if (/\//.test(x.tithiName)) nameOk = false;
      if (d % 5 === 0) { const p = wa.dayPanchangFor(b.lat, b.lon, new Date(y, mo, d, 6, 0, 0)); if (p.tithi !== cp.tithi || p.nakshatra !== cp.nakshatra || p.sunrise !== cm.sunrise) waOk = false; }
    }
  }
  ok(`day: tithi — calendar = daily = device panchang (${n} days)`, tOk);
  ok("day: nakshatra — calendar = daily = device panchang", nOk);
  ok("day: tara balam — calendar = daily", taraOk);
  ok("day: chandrashtama — calendar = daily", chOk);
  ok("day: sunrise / rahu kalam / brahma / moonrise — server = device", timeOk);
  ok("day: daily tithi note belongs to the displayed (sunrise) tithi", remOk);
  ok("day: calendar never shows a combined full-moon/new-moon tithi name", nameOk);
  ok("day: WhatsApp panchangam = device panchang", waOk);
}

// ── 5. பொருத்தம் ↔ ஒவ்வொருவரின் சொந்த ஜாதகம் ─────────────────────────────────────
{
  const A = randomBirths(40, 501).filter((x) => +x.dobISO.slice(0, 4) > 1955 && +x.dobISO.slice(0, 4) < 2004), B = randomBirths(80, 777).filter((x) => +x.dobISO.slice(0, 4) > 1955 && +x.dobISO.slice(0, 4) < 2004);
  let cntOk = true, dashaOk = true, cvOk = true, sumOk = true, n = 0;
  for (let i = 0; i < Math.min(10, A.length, B.length); i++) { n++; const br = { ...A[i], gender: "female", name: "அ" }, gr = { ...B[i], gender: "male", name: "ஆ" };
    const P = c.computePorutham(br, gr, "lahiri", { brideTime: true, groomTime: true }), F = P.full;
    const ok10 = P.results.filter((r) => r.ok && r.name !== "நாடி").length;
    const names = (F.summary.good[0].match(/\(([^)]*)\)/) || ["", ""])[1].split(", ").filter(Boolean);
    if (names.length !== ok10 || !F.intro.includes(`${ok10} பொருந்துகின்றன`)) cntOk = false;
    if (Math.abs(P.results.reduce((a, r) => a + r.score, 0) - P.totalScore) > 1e-9 || F.verdict.score !== P.totalScore) sumOk = false;
    for (const [who, bb] of [["bride", br], ["groom", gr]]) { const hh = c.buildHoroscope(bb, null), rr = c.computeFullReport(hh, bb), dd = c.computeDasha(hh, bb), now = m.civilNow();
      const md = dd.dashas.find((x) => x.startDate <= now && now < x.endDate);
      if (md && (F[who].currentDasha.name !== md.name || Math.abs(+new Date(F[who].currentDasha.end) - +md.endDate) > 1000)) dashaOk = false;
      if (!!rr.chevvaiDosham.present !== !!P.chevvai[who].present || !!rr.chevvaiDosham.cancelled !== !!P.chevvai[who].cancelled) cvOk = false; }
  }
  ok(`porutham: "பத்தில் N" count = listed names = intro (${n} pairs)`, cntOk);
  ok("porutham: total = Σ scores = verdict score", sumOk);
  ok("porutham: each person's current dasha = their own dasha tree", dashaOk);
  ok("porutham: each person's chevvai dosham = their own report", cvOk);
}

if (fail === 0) console.log(`✓ ALL ${pass} LINKAGE CHECKS PASSED`);
else { console.error(`${fail} FAILED, ${pass} passed`); process.exit(1); }
