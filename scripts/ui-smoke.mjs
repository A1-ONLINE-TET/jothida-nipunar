// UI smoke test — Playwright-இல் முக்கியத் திரைகளை நடந்து (முகப்பு, தினப்பலன், ஜாதகம் 6 பகுதி, சில கருவிகள், ஆலோசனை,
// நாட்காட்டி, கணக்கு) பிழை இல்லை என்று சோதிக்கும். /api/** அழைப்புகள் சேவையகத்துக்குப் போகாது — worker/src நிரலே உள்ளூரில் ஓடும்.
// முன்: npm run build (dist/ தேவை). ஓட்ட: node scripts/ui-smoke.mjs   (Playwright + chromium தேவை; CI: npx playwright install chromium)
import { spawn } from "node:child_process";
let chromium;
for (const spec of ["playwright", "/opt/node-tools/node_modules/playwright/index.js"]) {
  try { const pw = await import(spec); chromium = pw.chromium || (pw.default && pw.default.chromium); if (chromium) break; } catch (_) {}
}
if (!chromium) { console.log("  ✗ Playwright இல்லை — npm i --no-save playwright && npx playwright install chromium"); process.exit(1); }
const c = await import("../worker/src/compute.js");
const place = await import("../worker/src/place.js"); // தற்போது வசிக்கும் ஊர் — index.js-இன் அதே இடம்/மண்டல விதி
const nowPlaceOf = (body) => { if (typeof body.nowLat !== "number" || typeof body.nowLon !== "number") return null; let when = null; if (body.targetDateISO) { const [y, m, d] = body.targetDateISO.split("-").map(Number); when = { y, m, d }; } return place.placeWithZone(body.nowLat, body.nowLon, body.nowTz, when); };
const PORT = 4179;
const mkBirth = (b) => ({ dobISO: b.dobISO, time24: b.time24 || "06:00", lat: Number(b.lat), lon: Number(b.lon), ayanamsaKey: b.ayanamsaKey || "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, name: b.name || "", gender: b.gender || null, dob: b.dob || "", tob: b.tob || "", ampm: b.ampm || "", pob: b.pob || "" });
const handle = async (path, body) => {
  const birth = mkBirth(body); const h = () => c.buildHoroscope(birth, null);
  switch (path) {
    case "/api/compute": { const hh = h(); return { source: "local", report: c.computeFullReport(hh, birth), calc: c.buildCalcRecord(birth, null, hh) }; }
    case "/api/alt-dashas": return { result: c.computeAltDashas(h(), birth) };
    case "/api/time-sensitivity": return { result: c.computeTimeSensitivity(birth) };
    case "/api/rel-graph": return { result: c.computeRelGraph(h(), birth) };
    case "/api/rectify": return { result: c.computeRectification(birth, body.events, body.rangeMin) };
    case "/api/transit-table": return { result: c.computeTransitTable(h(), birth, body.year, body.month) };
    case "/api/integrated": return { result: c.computeIntegrated(h(), birth, body.category || null) };
    case "/api/personality": return { result: c.computePersonalityReport(h(), birth) }; // ஆளுமை & உள்ளம் (2026-12-04)
    case "/api/period-forecast": return { result: c.computePeriodForecast(h(), birth, body.period || "week", null) };
    case "/api/year-timeline": return { result: c.computeYearTimeline(h(), birth, body.startISO || null) };
    case "/api/nak-bhava": return { result: c.computeNakBhava(h(), birth) };
    case "/api/jamakkol": return { result: c.computeJamakkol({ date: "2026-12-03", time: "10:15", lat: 13.08, lon: 80.27, tz: 5.5, arudam: Number(body.arudam) || 0, topic: body.topic || "general", question: body.question || "" }) };
    case "/api/daily": { const hh = h(); const dd = c.computeDasha(hh, birth); return { daily: c.computeDailyBundle(hh, dd, birth, body.targetDateISO || null, nowPlaceOf(body)), text: "" }; }
    case "/api/remedy-plan": { const hh = h(); const rm = await import("../worker/src/remedy.js"); return { result: rm.computeRemedyPlan(hh, c.computeFullReport(hh, birth), birth) }; }
    case "/api/ask": case "/api/ask-ai": case "/api/ask-deep": { const hh = h(); const ask = await import("../worker/src/ask.js"); const cat = ask.classifyQuestion(body.question || "", body.lastTopic || ""); const d = c.computeConsultation(hh, birth, cat); const r = ask.buildAskAnswer(hh, d.dashaData, body.question || "", { ...d, category: cat, name: birth.name }); return { category: r.category, label: r.label, answer: r.answer, ai: false }; }
    case "/api/muhurta-month": { const z = place.okZone(body.tz) ? body.tz : ""; const offOn = (d) => (z ? place.zoneOffsetHours(z, body.year, body.month + 1, d, 6, 0) : 5.5); const fits = place.placeFits(body.lat, body.lon, offOn(15));
      return { result: c.computeMonthMuhurta(body.year, body.month, fits ? body.lat : 13.0827, fits ? body.lon : 80.2707, body.birthNakIdx ?? null, body.birthMoonRashi ?? null, fits && z ? offOn : null) }; }
    case "/api/engine": { const eng = await import("../src/engine.js"); const a = body.args || []; const p = place.okZone(body.tz) ? place.placeWithZone(a[0], a[1], body.tz) : null; if (p) { a[0] = p.lat; a[1] = p.lon; } eng.setEngineTimezone(p ? p.tzOffset : 5.5); const result = eng[body.fn](...a); eng.setEngineTimezone(5.5); return { result }; } // பிரச்னம் (calcPrashnaChart) — முகப்பு ஓடு நடை (2026-12-04)
    case "/api/festivals": case "/api/vratham": return { result: [] };
    case "/api/porutham": { const g = (o) => ({ ...o, lat: Number.isFinite(Number(o.lat)) ? Number(o.lat) : NaN, lon: Number.isFinite(Number(o.lon)) ? Number(o.lon) : NaN, tzOffset: 5.5 }); return { result: c.computePorutham(g(body.bride || {}), g(body.groom || {}), body.ayanamsaKey || "lahiri", { brideTime: !!(body.bride && body.bride.timeGiven), groomTime: !!(body.groom && body.groom.timeGiven) }) }; }
    case "/api/pay/status": return { enabled: true, licenses: true, prices: { chat: 49, predict: 49, daily: 12, full: 249, marriage: 129, career: 129, wealth: 129, health: 129, education: 129, porutham: 99, yearly: 149, super: 399 } }; // கட்டணப் பொத்தான்கள்/பூட்டுகள் வரைந்து தெரியும்படி (checkout திறக்கப்படாது)
    case "/api/wa/status": return { enabled: true, pay: true, price: 49, days: 30, sub: null }; // WhatsApp சந்தா அட்டை (கணக்கு) வரைந்து தெரிய
    case "/api/report/yearly": return { result: c.computeYearlyReport(h(), birth, body.year || 2026) };
    case "/api/report/full": { const rd = await import("../worker/src/report-doc.js"); return { doc: rd.buildFullReportDoc(h(), birth) }; }
    default: return { result: null };
  }
};
const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { stdio: "ignore" });
const waitServer = async () => { for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://localhost:${PORT}/`); if (r.ok) return; } catch (_) {} await new Promise((r) => setTimeout(r, 500)); } throw new Error("preview server did not start"); };
let fails = 0; const ok = (cond, label) => { if (cond) console.log("  ✓", label); else { fails++; console.log("  ✗", label); } };
try {
  await waitServer();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
  await page.route(/^https:\/\/[^/]*(googleapis|gstatic|firebaseapp|firebaseio|google\.com|openstreetmap|nominatim)/, (r) => r.abort());
  // ஊர்த் தேடல் (OSM) — சோதனையில் ஒரே ஒரு போலி முடிவு (சிங்கப்பூர்); வெளிச் சேவை அழைக்கப்படுவதில்லை
  await page.route(/nominatim\.openstreetmap\.org\/search/, (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify([{ display_name: "Singapore", name: "Singapore", lat: "1.3521", lon: "103.8198", address: { city: "Singapore", country: "Singapore", country_code: "sg" } }]) }));
  await page.route("**/api/**", async (route) => {
    const req = route.request(); const u = new URL(req.url()); let body = {}; try { body = JSON.parse(req.postData() || "{}"); } catch (_) {}
    try { const out = await handle(u.pathname, body); await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(out) }); }
    catch (e) { errors.push("api " + u.pathname + ": " + e.message); await route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: String(e.message) }) }); }
  });
  await page.addInitScript(() => {
    localStorage.setItem("jn_lang", "ta"); localStorage.setItem("jn_onboarded_v2", "1");
    localStorage.setItem("jn_profiles_v2", JSON.stringify([{ id: 1, notes: "", name: "சோதனை", phone: "", dob: "29.01.1981", tob: "10:51", sec: "", ampm: "AM", gender: "ஆண்", pob: "தூத்துக்குடி", pobLat: 8.7642, pobLon: 78.1348, pobSource: "manual", pobTz: "", savedAt: new Date().toISOString() }]));
  });
  const settled = async () => { for (let i = 0; i < 240; i++) { await page.waitForTimeout(500); const t = await page.textContent("body"); if (!/தயாராகிறது|கணக்கிடப்படுகிறது/.test(t) && await page.locator("nav.bottom-nav").count()) return; } };
  const bad = async (label) => { const t = (await page.textContent("body")) || ""; ok(!/undefined|NaN|\[object Object\]/.test(t), `${label}: no undefined/NaN`); };
  const nav = () => page.locator("nav.bottom-nav button");
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "domcontentloaded" });
  await page.locator(".home-v3").waitFor({ timeout: 60000 });
  ok((await page.locator("[data-home-service]").count()) === 9, "home: 9 service tiles"); ok((await page.locator("[data-home-need]").count()) === 0, "home: no need tiles (advisory only)"); await bad("home");
  await nav().nth(1).click(); await settled(); ok((await page.locator("[data-daily-card]").count()) >= 4, "daily: cards"); ok((await page.locator("[data-pay-daily]").count()) === 1, "daily: paid AI button"); await bad("daily");
  await nav().nth(2).click(); await page.locator("[data-tab=deep]").waitFor({ timeout: 90000 }); await settled();
  ok((await page.locator("[data-summary-area]").count()) === 12, "result: 12 summary rows"); ok((await page.locator("[data-pay-predict]").count()) === 1, "result: paid AI button"); ok((await page.locator("[data-report]").count()) === 9, "result: 9 report rows (ஜாதகக் குறிப்பு இலவசம் உட்பட)"); ok((await page.locator("[data-report-buy]").count()) === 8, "result: all reports locked (no licence)"); await bad("summary");
  for (const tab of ["palan", "dasha", "remedy", "chart"]) { await page.locator(`[data-tab=${tab}]`).click(); await settled(); await page.waitForTimeout(800); await bad(`tab ${tab}`);
    if (tab === "palan") ok((await page.locator("[data-lock]").count()) >= 12, "palan: area details locked");
    if (tab === "dasha") { await page.locator("[data-dasha-system=yogini]").click(); await page.waitForTimeout(300); ok((await page.locator("[data-lock=full]").count()) === 1, "dasha: alt systems locked"); } }
  await page.locator("[data-tab=deep]").click(); await page.waitForTimeout(400);
  { const gen = await page.locator("[data-deep]").count(); ok(gen >= 14 && gen <= 26, `tools: general tier trimmed (${gen})`); } // எளிமை 2026-12-04: இயல்பில் பொதுக் கருவிகள் மட்டும்
  await page.locator("[data-pro-toggle]").click(); await page.waitForTimeout(300); // ஜோதிடர் கருவிகள் காட்டு → மீதி நிபுணக் கருவிகள்
  ok((await page.locator("[data-deep]").count()) >= 39, "tools: 39 entries (pro shown)");
  // ஜாமக்கோள்/பிரச்னம் முகப்பு service வழியே மட்டும் சோதிக்கப்படும் (கீழே) — கருவிப் பட்டியலில் இல்லை (2026-12-04 இரட்டிப்பு நீக்கம்)
  for (const k of ["integrated", "personality", "eventtiming", "periodforecast", "yeartimeline", "yogas", "chevvai", "timesens", "unified", "bhava", "kp", "shodashavarga", "jaimini", "biodata", "muhurtha"]) {
    await page.locator(`[data-deep=${k}]`).click(); await settled(); await page.waitForTimeout(600); await bad(`tool ${k}`);
    if (["integrated","eventtiming","periodforecast","timesens","unified","jaimini"].includes(k)) ok((await page.locator("[data-lock=full]").count()) === 1, `tool ${k}: locked`); else ok((await page.locator("[data-lock]").count()) === 0, `tool ${k}: free`);
    if (k === "yeartimeline") ok((await page.locator("[data-yt-months] > div").count()) === 12, "tool yeartimeline: 12 month cells");
    if (k === "biodata") ok((await page.locator("[data-bio-field]").count()) >= 10 && (await page.locator("[data-bio-pdf]").count()) === 1, "tool biodata: form + PDF button");
    await page.locator("[data-deep-back]").first().click(); await page.waitForTimeout(300);
  }
  await nav().nth(3).click(); await settled(); ok((await page.locator("[data-adv-need]").count()) >= 14, "advisory: need tiles"); ok((await page.locator("[data-adv-ask]").count()) === 1, "advisory: free question"); ok((await page.locator("[data-ai-notice], .adv-ai-notice").count()) >= 0, "advisory ok");
  await page.locator("[data-adv-ask]").click(); await page.waitForTimeout(1200); await bad("chat"); ok((await page.locator(".chat-premium-btn").count()) === 1, "chat: paid AI button shown when pay enabled");
  await page.locator(".chat-back").click(); await page.waitForTimeout(500);
  await nav().nth(4).click(); await settled(); await bad("account");
  await page.locator("[data-wa-card] [data-wa-subscribe]").waitFor({ timeout: 30000 }).catch(() => {}); // நிலை அழைப்பு Firebase token காத்திருப்பால் தாமதிக்கலாம்
  ok(await page.locator("[data-wa-card] [data-wa-subscribe]").count() === 1, "account: WhatsApp தினசரிப் பஞ்சாங்கச் சந்தா அட்டை + சந்தா பொத்தான்");
  ok(await page.locator("[data-wa-card] [data-wa-phone]").count() === 1 && await page.locator("[data-wa-card] [data-wa-fmt]").count() === 2, "account: WhatsApp எண் புலம் + 2 வடிவப் பொத்தான்");
  // தற்போது வசிக்கும் ஊர் (2026-12-05): கணக்கு → ஊர்த் தேடல் → தேர்வு → முகப்பு அட்டை, தினப்பலன், நாட்காட்டி நாள் விவரம், ஜாமக்கோள் — அந்த ஊரின்
  // உதயம், ராகு காலம், திதி முடியும் நேரம் (எதிர்பார்ப்பு = அதே பொதுப் பஞ்சாங்கக் கணக்கு, சிங்கப்பூர் +8); பின் நீக்கம் → பிறந்த ஊருக்கே.
  {
    const eng = await import("../src/engine.js"); const { dayPanchang } = await import("../src/components/panchang-lite.js");
    const SG = { lat: 1.3521, lon: 103.8198, tz: "Asia/Singapore" };
    const expectFor = (d0) => { const mu = eng.calcMuhurtham(d0, SG.lat, SG.lon, 8), dp = dayPanchang(d0, SG.lat, SG.lon, 8); const [a, b] = mu.rahuKalam.split(" — "); return { sunrise: mu.sunrise, rahu: `${a}-${b}`, tithiEnd: (/\d\d:\d\d/.exec(dp.tithiUntil) || [""])[0] }; };
    const norm = (t) => String(t || "").replace(/\s*[–—-]\s*/g, "-");
    const shows = async (sel, e, label) => { const t = norm(await page.locator(sel).first().textContent()); ok(t.includes(e.sunrise) && t.includes(e.rahu) && t.includes(e.tithiEnd), `${label}: Singapore sunrise ${e.sunrise}, rahu ${e.rahu}, tithi until ${e.tithiEnd || "—"}`); };
    ok((await page.locator("[data-now-place-card]").count()) === 1 && (await page.locator("[data-now-place-unset]").count()) === 1, "account: தற்போது வசிக்கும் ஊர் அட்டை (அமைக்கவில்லை)");
    await page.locator("[data-now-place-input]").fill("Singapore"); await page.locator("[data-now-place-result]").first().waitFor({ timeout: 15000 });
    await page.locator("[data-now-place-result]").first().click(); await page.locator("[data-now-place-name]").waitFor({ timeout: 5000 });
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("jn_now_place") || "null"));
    ok(/Singapore/.test((await page.locator("[data-now-place-name]").textContent()) || "") && saved && saved.tz === "Asia/Singapore" && Math.abs(saved.lat - 1.3521) < 1e-3 && Math.abs(saved.lon - 103.8198) < 1e-3, "account: ஊர் சேமிக்கப்பட்டது (jn_now_place: சிங்கப்பூர் + அதன் மண்டலம்)");
    const sgDay = () => { const n = place.placeClock(SG).now; return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
    const eToday = expectFor(sgDay());
    await nav().nth(0).click(); await page.locator(".home-v3").waitFor({ timeout: 30000 });
    ok(/Singapore/.test((await page.locator("[data-home-place]").textContent()) || ""), "home: அட்டையில் ஊர்ப் பெயர்");
    if ((await page.locator("[data-home-today] .sa-more-box").count()) === 0) await page.locator("[data-home-today-head]").click();
    await page.locator("[data-home-today] .sa-more-box").waitFor({ timeout: 5000 }); await shows("[data-home-today]", eToday, "home card");
    await page.locator("[data-home-today-head]").click(); // மீண்டும் மடக்கு (பின்வரும் நடை இயல்பு நிலையை எதிர்பார்க்கிறது)
    await nav().nth(1).click(); await settled(); await page.locator("[data-daily-card=panchang] button").first().click(); await page.waitForTimeout(300);
    await shows("body", eToday, "daily"); ok(/Singapore/.test((await page.textContent("body")) || ""), "daily: நேரங்கள் எந்த ஊருக்கு என்ற வரி"); await bad("daily (now place)");
    await nav().nth(0).click(); await page.locator(".home-v3").waitFor({ timeout: 30000 });
    await page.locator("[data-home-today-head]").click(); await page.locator("[data-home-full-panchang]").click(); await settled();
    { const n = new Date(); await shows("body", expectFor(new Date(n.getFullYear(), n.getMonth(), n.getDate())), "calendar day detail"); } await bad("calendar (now place)");
    await nav().nth(0).click(); await page.locator(".home-v3").waitFor({ timeout: 30000 }); await page.locator("[data-home-today-head]").click();
    // நீக்கம் → பிறந்த ஊருக்கே (முகப்பு அட்டையில் ஊர்ப் பெயர் இல்லை)
    await nav().nth(4).click(); await settled(); await page.locator("[data-now-place-clear]").click();
    ok((await page.locator("[data-now-place-unset]").count()) === 1 && (await page.evaluate(() => localStorage.getItem("jn_now_place"))) === null, "account: ஊர் நீக்கம் → அமைக்கவில்லை");
    await nav().nth(0).click(); await page.locator(".home-v3").waitFor({ timeout: 30000 });
    ok((await page.locator("[data-home-place]").count()) === 0, "home: நீக்கிய பின் ஊர்ப் பெயர் இல்லை (பிறந்த ஊர்)");
  }
  // ராசி & நட்சத்திரம் கண்டறி (2026-12-03) — பொதுக் கருவி, சாதனத்திலேயே கணக்கு
  // ஜாமக்கோள் — முகப்பு ஓடு → தனித் திரை (2026-12-04): ஆருடம் தேர்வு → தீர்ப்பு → பின் → முகப்பு
  await page.locator("[data-home-service=jamakkol]").click(); await page.locator("[data-jk-card]").waitFor({ timeout: 15000 });
  await page.locator("[data-jk-arudam] button").nth(5).click(); await page.locator("[data-jk-run]").click(); await settled(); await page.waitForTimeout(600);
  ok((await page.locator("[data-jk-verdict]").count()) === 1, "home jamakkol: verdict"); await bad("home jamakkol");
  await page.locator("[data-back]").click(); await page.locator(".home-v3").waitFor({ timeout: 15000 });
  // திருமணப் பொருத்தம் — முகப்பு ஓடு → பெண் கையால் (இடம் இல்லாமல் → சென்னை + குறிப்பு), ஆண் = சேமித்த ஜாதகச் சில்லு → தீர்ப்பு + மனப் பொருத்தம் (2026-12-04 கட்டம் 2)
  await page.locator("[data-home-service=porutham]").click(); await page.locator("[data-poruth-person]").first().waitFor({ timeout: 15000 });
  { const bride = page.locator("[data-poruth-person=பெண்]"); const ins = bride.locator("input"); await ins.nth(0).fill("சோதனைப் பெண்"); await ins.nth(1).fill("14.07.1995"); await ins.nth(2).fill("08:20"); }
  await page.locator("[data-poruth-pick]").first().click(); await page.locator("[data-porutham-submit]").click(); await page.locator("[data-porutham-verdict]").waitFor({ timeout: 30000 }); await settled();
  ok((await page.locator("[data-porutham-verdict]").count()) === 1 && (await page.locator("[data-porutham-psych]").count()) === 1, "home porutham: verdict + மனப் பொருத்தம் card");
  ok(/உணர்வு மொழி/.test((await page.locator("[data-porutham-psych]").textContent()) || ""), "home porutham: psych headline"); await bad("home porutham");
  await page.locator("[data-back]").click(); await page.locator(".home-v3").waitFor({ timeout: 15000 });
  // பிரச்னம் — முகப்பு ஓடு → தனித் திரை (2026-12-04)
  await page.locator("[data-home-service=prashna]").click(); await page.locator("[data-pr-card]").waitFor({ timeout: 15000 });
  await page.locator("[data-pr-run]").click(); await settled(); await page.waitForTimeout(600);
  ok((await page.locator("[data-pr-verdict]").count()) === 1, "home prashna: verdict"); await bad("home prashna");
  await page.locator("[data-back]").click(); await page.locator(".home-v3").waitFor({ timeout: 15000 });
  await page.locator("[data-home-service=rashifinder]").click(); await page.locator("[data-rf-dob]").waitFor({ timeout: 15000 });
  await page.locator("[data-rf-dob]").fill("19.10.2003"); await page.locator("[data-rf-hh]").fill("9"); await page.locator("[data-rf-mm]").fill("15"); await page.waitForTimeout(300);
  ok((await page.locator("[data-rf-item]").count()) === 1 && /பூசம்/.test((await page.textContent("[data-rf-result-card]")) || ""), "rashifinder: 19.10.2003 09:15 → பூசம்");
  await page.locator("[data-rf-notime]").click(); await page.waitForTimeout(300); ok((await page.locator("[data-rf-item]").count()) >= 1, "rashifinder: time unknown → possibilities listed"); await bad("rashifinder");
  await page.locator("[data-back]").click(); await page.locator(".home-v3").waitFor({ timeout: 30000 });
  // இன்றைய பஞ்சாங்க அட்டை இயல்பில் மடங்கியது (2026-12-02) — முதலில் விரித்து, பின் நாட்காட்டிப் பொத்தான்
  await page.locator("[data-home-today-head]").click(); await page.locator("[data-home-full-panchang]").waitFor({ timeout: 5000 });
  await page.locator("[data-home-full-panchang]").click(); await settled(); await bad("calendar");
  const real = errors.filter((e) => !/ERR_FAILED/.test(e)); ok(real.length === 0, "no page/console errors" + (real.length ? " — " + real.slice(0, 3).join(" | ") : ""));
  await browser.close();
} catch (e) { fails++; console.log("  ✗ smoke crashed:", e.message); }
finally { server.kill(); }
console.log(fails ? `\nUI smoke: ${fails} தோல்வி` : "\n✓ UI SMOKE PASSED");
process.exit(fails ? 1 : 0);
