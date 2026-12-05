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
  // 2026-12-05: பொருத்தம் Swiss நிலைகளைப் பயன்படுத்துகிறது (opts.swiss) — ஒவ்வொருவரின் ஜாதகப் பக்கத்தின் அதே ஜாதகம்.
  // வேறொரு நாளின் நிலைகளை "backend" பதிலாகக் கொடுத்தால் பொருத்தம் அவற்றையே பின்பற்ற வேண்டும்; null எனில் in-Worker engine.
  let swUsed = true, swTable = true, swFallback = true, swN = 0;
  for (let i = 0; i < Math.min(6, A.length, B.length); i++) { swN++; const br = { ...A[i], gender: "பெண்", name: "அ" }, gr = { ...B[i], gender: "ஆண்", name: "ஆ" };
    const shift = (x) => { const d = new Date(x.dobISO + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 3); return { ...x, dobISO: d.toISOString().slice(0, 10) }; };
    const jb = synthBackend(c.buildHoroscope(shift(br), null)), jg = synthBackend(c.buildHoroscope(shift(gr), null));
    const hb = c.buildHoroscope(br, jb), hg = c.buildHoroscope(gr, jg);
    const P = c.computePorutham(br, gr, "lahiri", { brideTime: true, groomTime: true, swiss: { bride: jb, groom: jg } });
    if (P.bride.nakshatra !== hb.nakshatra || P.groom.nakshatra !== hg.nakshatra || P.bride.moonRashi !== hb.moonRashi || P.groom.lagna !== hg.lagna) swUsed = false;
    const t10 = m.calculate10Porutham(m.NAKSHATRAS.indexOf(hb.nakshatra), m.NAKSHATRAS.indexOf(hg.nakshatra), m.RASHIS.indexOf(hb.moonRashi), m.RASHIS.indexOf(hg.moonRashi));
    if (t10.totalScore !== P.totalScore) swUsed = false;
    for (const [who, hh] of [["bride", hb], ["groom", hg]]) for (const row of P.full[who].planets || []) { const pl = hh.placements.find((x) => x.ta === row.ta || x.ta === row.name); if (!pl || (row.rashi && row.rashi !== pl.rashi)) swTable = false; }
    const P0 = c.computePorutham(br, gr, "lahiri", { brideTime: true, groomTime: true, swiss: { bride: null, groom: null } }), h0 = c.buildHoroscope(br, null);
    if (P0.bride.nakshatra !== h0.nakshatra || P0.bride.lagna !== h0.lagna) swFallback = false;
  }
  ok(`porutham: Swiss positions used for both charts (${swN} pairs)`, swUsed);
  ok("porutham: planet table = the same Swiss chart", swTable);
  ok("porutham: no backend → in-Worker chart", swFallback);
}

// ── 6. தனி ஆடிட் (2026-12-04) கண்டவை: சனி கட்டம், ராசி பலன் பஞ்சாங்கம், ஆண்டு அறிக்கை மாதம், நேர மண்டலம் ───────────
{
  const rd = await import("../worker/src/report-doc.js");
  const rm = await import("../worker/src/remedy.js");
  // (அ) சனியின் இப்போதைய கட்டம் — 12 சந்திர ராசிக்கும் எல்லாப் பகுதியும் ஒரே நிலை, ஒரே பெயர்
  let satOk = true, satNameOk = true, endOk = true, toneOk = true, seenMoon = new Set();
  for (const b of randomBirths(60, 606)) {
    const h = c.buildHoroscope(b, null); if (seenMoon.has(h.moonRashi)) continue; seenMoon.add(h.moonRashi);
    const R = c.computeFullReport(h, b), dd = c.computeDasha(h, b), D = c.computeDailyBundle(h, dd, b, null);
    const ss = D.sadeSati, sn = R.planetTransitAnalysis.sani;
    const special = !!(sn.isSadeSati || sn.isAshtama || sn.isArdhashtama || sn.isKandaka);
    if (!!ss.active !== special || !!ss.isEzharai !== !!sn.isSadeSati) satOk = false;
    const plan = rm.computeRemedyPlan(h, R, b); const pd = (plan.doshas || []).find((x) => x.key === "sani");
    if (pd && (pd.status === "present") !== special) satOk = false;
    const IG = c.computeIntegrated(h, b, null); const od = (IG.overview.doshas || []).filter((x) => /சனி/.test(x.name));
    if ((od.length > 0) !== special) satOk = false;
    for (const x of od) if ((x.name === "ஏழரைச் சனி") !== !!ss.isEzharai) satNameOk = false;
    const doc = JSON.stringify(rd.buildFullReportDoc(h, b));
    if (special && !ss.isEzharai && !doc.includes(`இப்போது ${ss.phase}`)) satNameOk = false;
    if (!special && !doc.includes("இப்போது ஏழரைச் சனி இல்லை")) satNameOk = false;
    // ஆண்டுக் காலவரிசை: "ஏழரைச் சனி நிறைவு" = உண்மையில் ஏழரைச் சனி முடிந்தால் மட்டும்; சனி/ராகு/கேது நிறம் = கோசார விதி
    const yt = c.computeYearTimeline(h, b, null), bm = m.RASHIS.indexOf(h.moonRashi);
    for (const e of yt.events) {
      if (e.kind === "sadesati" && e.text === "ஏழரைச் சனி நிறைவு") { const day = new Date(e.date); const prev = new Date(day.getTime() - 2 * 86400000); const t0 = m.getTodayTranist(b.lat, b.lon, prev, "lahiri").placements.find((p) => p.ta === "சனி"); if (!m.calcSadeSati(bm, t0.rashiIdx).isEzharai) endOk = false; }
      const mt = e.kind === "transit" && /^(சனி|ராகு|கேது) பெயர்ச்சி.*ராசிக்கு (\d+)ஆம் இடம்/.exec(e.text);
      if (mt && (e.tone === "good") !== [3, 6, 11].includes(Number(mt[2]))) toneOk = false;
    }
    for (const mo of yt.months) if (mo.sadeSati && mo.ezharai !== ["விரயச் சனி", "ஜென்மச் சனி", "பாதச் சனி"].includes(mo.sadeSati)) satNameOk = false;
  }
  ok(`Saturn phase: daily = report = remedy plan = integrated, all Moon signs seen (${seenMoon.size})`, satOk && seenMoon.size === 12);
  ok('Saturn phase: "ஏழரைச் சனி" name only for 12/1/2; others by their own name (integrated, full report, timeline months)', satNameOk);
  ok('year timeline: "ஏழரைச் சனி நிறைவு" only when an ஏழரைச் சனி phase ends', endOk);
  ok("year timeline: Saturn/Rahu/Ketu ingress tone = gochara rule (3, 6, 11 good)", toneOk);

  // (ஆ) 12 ராசி பலன் (நாள்) பஞ்சாங்கம்/அதிர்ஷ்ட எண்/திதிக் குறிப்பு = அதே ராசிக்காரரின் தினப்பலன்
  let rpOk = true, rpN = 0;
  for (const b of randomBirths(6, 77)) { const h = c.buildHoroscope(b, null), dd = c.computeDasha(h, b), ri = m.RASHIS.indexOf(h.moonRashi);
    for (let i = 0; i < 20; i++) { const d = new Date(2027, 0, 1 + i * 17); const isoD = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const D = c.computeDailyBundle(h, dd, { ...b, lat: 13.0827, lon: 80.2707 }, isoD), P = c.computeRasiPalan(ri, isoD); rpN++;
      if (P.panchang.tithi !== D.today.tithi || P.panchang.nakshatra !== D.today.nakshatra || P.panchang.yogam !== D.today.yogam || P.panchang.karanam !== D.today.karanam || JSON.stringify(P.luckyNums) !== JSON.stringify(D.luckyNums)) rpOk = false; } }
  ok(`rasi palan (day): tithi/nakshatra/yogam/karanam/lucky numbers = daily bundle (${rpN} days)`, rpOk);

  // (இ) ஆண்டு அறிக்கை: ஒவ்வொரு மாதப் பகுதியும் அந்த நாட்காட்டி மாதமே (31-ஆம் தேதி உட்பட; அடுத்த மாத நாள் இல்லை)
  { const b = randomBirths(1, 808)[0], h = c.buildHoroscope(b, null), Y = c.computeYearlyReport(h, b, 2027); let yOk = Y.months.length === 12;
    for (const M of Y.months) { const f = M.forecast, last = new Date(2027, M.month, 0).getDate(); if (!f || f.start !== `2027-${pad(M.month)}-01` || f.end !== `2027-${pad(M.month)}-${pad(last)}` || f.days !== last) yOk = false;
      for (const x of [...f.chandrashtama, ...f.goodDays.map((g) => g.date), ...f.cautionDays.map((g) => g.date)]) if (Number(x.slice(5, 7)) !== M.month) yOk = false; }
    ok("yearly report: every month block = that calendar month (28–31 days)", yOk); }

  // (ஈ) வார/மாத கோசாரத் தாரை = நாட்காட்டியின் அதே தாரை (பெயர் + நாள்)
  { let tOk = true, tN = 0; for (const b of randomBirths(4, 909)) { const h = c.buildHoroscope(b, null), f = c.computePeriodForecast(h, b, "month", "2027-03-01", 31);
      const cal = c.computeMonthMuhurta(2027, 2, b.lat, b.lon, m.NAKSHATRAS.indexOf(h.nakshatra), m.RASHIS.indexOf(h.moonRashi));
      for (const g of [...f.goodDays, ...f.cautionDays.filter((x) => x.reason !== "சந்திராஷ்டமம்")]) { const day = cal[Number(g.date.slice(8)) - 1]; tN++; if (!day.tara || day.tara.name !== `${g.tara} தாரை`) tOk = false; } }
    ok(`period forecast tara = month calendar tara, same names (${tN} days)`, tOk && tN > 50); }

  // (உ) பொருத்தத்தின் கால சர்ப்ப வகை = அவரின் ஜாதக அறிக்கை
  { let kOk = true, kN = 0; const bs = randomBirths(40, 1010);
    for (let i = 0; i + 1 < bs.length; i += 2) { const br = { ...bs[i], gender: "female" }, gr = { ...bs[i + 1], gender: "male" };
      const P = c.computePorutham(br, gr, "lahiri", { brideTime: true, groomTime: true }); const row = ((P.full || {}).doshas || []).find((x) => /கால சர்ப்ப/.test(x.name || x.label || ""));
      for (const [who, b] of [["bride", br], ["groom", gr]]) { const ks = c.computeFullReport(c.buildHoroscope(b, null), b).kalaSarpa; if (ks && ks.present && row) { kN++; if (!String(row[who] && (row[who].t || row[who])).includes(ks.type)) kOk = false; } } }
    ok(`porutham: kala sarpa type name = the person's own report (${kN})`, kOk); }

  // (ஊ) வெளிநாட்டு இடம்: மாத நாட்காட்டியின் பிரம்ம முகூர்த்தம் = அதே இடத்தின் தினப்பலன் (இடத்தின் நேர மண்டலத்தில்)
  { const b = { dobISO: "1985-06-15", time24: "10:30", lat: 40.7128, lon: -74.006, ayanamsaKey: "lahiri", nodeType: "mean", tz: "America/New_York", tzOffset: -5, name: "", gender: "male" };
    const h = c.buildHoroscope(b, null), dd = c.computeDasha(h, b);
    const cal = c.computeMonthMuhurta(2026, 11, b.lat, b.lon, null, null, () => -5); let zOk = true;
    for (const d of [1, 10, 20, 28]) { const D = c.computeDailyBundle(h, dd, b, `2026-12-${pad(d)}`); if (JSON.stringify(cal[d - 1].brahma) !== JSON.stringify(D.muhurtham.brahma) || cal[d - 1].moonrise !== D.muhurtham.moonrise || cal[d - 1].tithiName !== D.today.tithi) zOk = false; }
    ok("month calendar with the place's own zone = daily bundle there (New York)", zOk); }

  // (எ) முழு அறிக்கை "இப்போது" = civilNow (UTC கடிகாரம் அல்ல): நடப்பு தசை/புக்தி = தசை மரம்
  { let nOk = true; for (const b of randomBirths(6, 1111)) { const h = c.buildHoroscope(b, null), dd = c.computeDasha(h, b); const doc = JSON.stringify(rd.buildFullReportDoc(h, b)); const now = m.civilNow();
      const md = dd.dashas.find((x) => x.startDate <= now && now < x.endDate), ad = md && md.antardashas.find((x) => x.startDate <= now && now < x.endDate);
      if (md && ad && !new RegExp(`இப்போது ${md.name} தசை[^"]*அதில் ${ad.name} புக்தி`).test(doc)) nOk = false; }
    ok("full report: current dasha/bhukti sentence = dasha tree at civil now", nOk); }
}

// ── 7. தற்போது வசிக்கும் ஊர் (2026-12-05): "இன்று" பகுதி அந்த ஊருக்கு, ஜாதகப் பகுதி பிறந்த இடத்திலிருந்தே ─────────────
// தினப்பலன் (சிங்கப்பூர்) = அதே ஊரின் மாத நாட்காட்டி = சாதனத்தில் கணக்கிடும் முகப்பு/நாட்காட்டி மதிப்புகள் (calcMuhurtham, dayPanchang).
{
  const place = await import("../worker/src/place.js");
  const { dayPanchang } = await import("../src/components/panchang-lite.js");
  const push = await import("../worker/src/push.js");
  // இடம் + கடிகாரம் ஒரே மண்டலம்
  const SG = place.placeWithZone(1.3521, 103.8198, "Asia/Singapore", { y: 2026, m: 12, d: 10 });
  ok("now place: Singapore → its own zone (+8), no note", SG.lat === 1.3521 && SG.lon === 103.8198 && SG.tzOffset === 8 && SG.note === null);
  { const x = place.placeWithZone(1.3521, 103.8198, "America/New_York"); ok("now place: place ≠ zone → Chennai + IST + note", x.lat === 13.0827 && x.tzOffset === 5.5 && !!x.note); }
  { const x = place.placeWithZone(9.9252, 78.1198, ""); ok("now place: Indian place without a zone name → IST", x.lat === 9.9252 && x.tzOffset === 5.5 && !x.note); }
  { const x = place.placeWithZone(51.5074, -0.1278, ""); ok("now place: foreign place without a zone name → Chennai + note", x.lat === 13.0827 && !!x.note); }
  { const x = place.placeWithZone(51.5074, -0.1278, "Europe/London", { y: 2026, m: 7, d: 1 }), y = place.placeWithZone(51.5074, -0.1278, "Europe/London", { y: 2026, m: 12, d: 1 });
    ok("now place: daylight saving follows the date (London +1 July, 0 December)", x.tzOffset === 1 && y.tzOffset === 0); }
  { const x = place.placeWithZone(69.65, 18.96, "Europe/Oslo"); ok("now place: beyond ±66° → Chennai + note", x.lat === 13.0827 && !!x.note); }

  const NY = { dobISO: "1985-06-15", time24: "10:30", lat: 40.7128, lon: -74.006, ayanamsaKey: "lahiri", nodeType: "mean", tz: "America/New_York", tzOffset: -4, name: "", gender: "male" };
  let calOk = true, clientOk = true, natalOk = true, movedOk = true, zoneOk = true, n = 0;
  for (const b of [...randomBirths(5, 1205), NY]) {
    const h = c.buildHoroscope(b, null), dd = c.computeDasha(h, b);
    const nakIdx = m.NAKSHATRAS.indexOf(h.nakshatra), moonIdx = m.RASHIS.indexOf(h.moonRashi);
    const cal = c.computeMonthMuhurta(2026, 11, SG.lat, SG.lon, nakIdx, moonIdx, () => 8);
    for (const d of [3, 10, 17, 24, 31]) {
      const iso = `2026-12-${pad(d)}`, day = cal[d - 1]; n++;
      const D = c.computeDailyBundle(h, dd, b, iso, SG);
      if (m.getEngineTimezone() !== b.tzOffset) zoneOk = false; // பின்வரும் "இப்போது" பிறப்பு மண்டலத்தில்
      const D0 = c.computeDailyBundle(h, dd, b, iso);
      // (அ) தினப்பலன் = மாத நாட்காட்டி (அதே ஊர், அதே நாள்)
      if (D.today.tithi !== day.tithiName || D.today.nakshatra !== day.nakshatra || D.today.yogam !== day.yogam || JSON.stringify(D.muhurtham.brahma) !== JSON.stringify(day.brahma)
        || D.muhurtham.moonrise !== day.moonrise || D.muhurtham.moonset !== day.moonset || (D.taraBala && D.taraBala.name) !== (day.tara && day.tara.name) || !!D.gochara.isChandrashtama !== !!day.chandrashtama) calOk = false;
      // (ஆ) தினப்பலன் = சாதனத்தில் கணக்கிடும் முகப்பு அட்டை / நாட்காட்டி நாள் விவரம் (உதயம், ராகு காலம், உதய காலத் திதி + முடியும் நேரம் ஒரே அடிப்படை)
      const dt = new Date(2026, 11, d), mu = m.calcMuhurtham(dt, SG.lat, SG.lon, SG.tzOffset), dp = dayPanchang(dt, SG.lat, SG.lon, SG.tzOffset);
      if (D.muhurtham.sunrise !== mu.sunrise || D.muhurtham.sunset !== mu.sunset || D.muhurtham.rahuKalam !== mu.rahuKalam || D.muhurtham.yamagandam !== mu.yamagandam || !dp || dp.tithi !== D.today.tithi || dp.nakshatra !== D.today.nakshatra) clientOk = false;
      if (!D.place || D.place.lat !== SG.lat || D.place.lon !== SG.lon || D.place.off !== 8 || D.place.note !== null || D0.place !== undefined) clientOk = false;
      // (இ) ஜாதகப் பகுதி மாறவில்லை: நடப்பு தசை/புக்தி/அந்தரம், ஜென்ம நட்சத்திரத்திலிருந்து தாரை, சந்திர ராசியிலிருந்து கோசார வீடுகள்
      if (JSON.stringify(D.currentDasha) !== JSON.stringify(D0.currentDasha)) natalOk = false;
      const todayNak = m.NAKSHATRAS.indexOf(D.today.nakshatra); if (D.taraBala && D.taraBala.name !== m.calcTaraBala(nakIdx, todayNak).name) natalOk = false;
      for (const g of D.gochara.results) { const ri = m.RASHIS.indexOf(g.rashi); if (ri >= 0 && g.houseFromMoon != null && Number(g.houseFromMoon) !== ((ri - moonIdx + 12) % 12) + 1) natalOk = false; }
      // (ஈ) "இன்று" பகுதி நகர்ந்தது: உதயம் பிறந்த இடத்தின் மதிப்பு அல்ல
      if (D.muhurtham.sunrise === D0.muhurtham.sunrise && D.muhurtham.rahuKalam === D0.muhurtham.rahuKalam) movedOk = false;
    }
  }
  ok(`now place: daily (Singapore) = month calendar there — tithi, nakshatra, yogam, brahma, moonrise/set, tara, chandrashtama (${n} days)`, calOk);
  ok("now place: daily = on-device home card / calendar day (sunrise, sunset, rahu kalam, sunrise tithi)", clientOk);
  ok("now place: natal parts unchanged (current dasha tree, tara from birth star, houses from birth moon)", natalOk);
  ok("now place: today part moved off the birth place (sunrise / rahu kalam differ)", movedOk);
  ok("now place: engine zone back to the birth zone after the bundle", zoneOk);
  // "இன்று" எந்த நாள் = அந்த ஊரின் கடிகாரம்
  { const b = randomBirths(1, 77)[0], h = c.buildHoroscope(b, null), dd = c.computeDasha(h, b);
    const before = place.placeClock({ lat: 1.35, lon: 103.82, tz: "Asia/Singapore" }).now, D = c.computeDailyBundle(h, dd, b, null, place.placeWithZone(1.3521, 103.8198, "Asia/Singapore")), after = place.placeClock({ lat: 1.35, lon: 103.82, tz: "Asia/Singapore" }).now;
    const got = new Date(D.today.dateObj).getDate();
    ok("now place: which day is today = that city's clock", got === before.getDate() || got === after.getDate()); }
  // அறிவிப்பு / WhatsApp சந்தாவின் இடம்: மண்டலத்துடன் சேமிப்பு; செய்தியின் நேரங்கள் அந்த ஊரின் கடிகாரத்தில்
  { const g = place.storedGeo({ lat: 1.3521, lon: 103.8198, tz: "Asia/Singapore" }); ok("now place: subscription geo keeps the zone name", g.lat === 1.35 && g.lon === 103.82 && g.tz === "Asia/Singapore" && !("tz" in place.storedGeo({ lat: 13.08, lon: 80.27 })));
    const at = Date.UTC(2026, 11, 10, 0, 30); // 06:00 IST cron
    const pcS = place.placeClock(g, at), pcN = place.placeClock({ lat: 40.71, lon: -74, tz: "America/New_York" }, at), pcOld = place.placeClock({ lat: 40.71, lon: -74 }, at);
    ok("now place: cron clock — Singapore 08:30 same day; New York previous evening → next day; old foreign record without zone → Chennai",
      pcS.now.getHours() === 8 && pcS.now.getMinutes() === 30 && !pcS.tomorrow && pcN.tomorrow && pcN.day.getDate() === 10 && pcOld.lat === 13.0827 && pcOld.tzOffset === 5.5);
    const mS = push.morningMessage({ geo: g, nakIdx: 5, moonRashiIdx: 3 }), mC = push.morningMessage({ geo: { lat: 13.08, lon: 80.27 }, nakIdx: 5, moonRashiIdx: 3 });
    const rahu = (x) => (/ராகு காலம் (\d\d:\d\d — \d\d:\d\d)/.exec(x.body) || [])[1];
    const sgNow = place.placeClock(g).now; m.setEngineTimezone(8); const muS = m.calcMuhurtham(new Date(sgNow.getFullYear(), sgNow.getMonth(), sgNow.getDate()), g.lat, g.lon, 8); m.setEngineTimezone(5.5);
    ok("now place: morning notification rahu kalam = that city's own value (not Chennai's)", !!rahu(mS) && rahu(mS) === muS.rahuKalam && rahu(mS) !== rahu(mC) && m.getEngineTimezone() === 5.5); }
}

if (fail === 0) console.log(`✓ ALL ${pass} LINKAGE CHECKS PASSED`);
else { console.error(`${fail} FAILED, ${pass} passed`); process.exit(1); }
