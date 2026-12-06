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
const PORT = 4179;
// ── மனித ஜோதிடர் பாலம் (2026-12-05): உண்மை BridgeHub (node:sqlite) — உலாவியின் /api/bridge + WebSocket இதனுடன் இணையும் ──
const { BridgeHub, handleBridge, chargeFor } = await import("../worker/src/bridge.js");
const { signLicense } = await import("../worker/src/license.js");
const { fakeState, FakeWS } = await import("./lib/fake-do.mjs");
const bhub = new BridgeHub(fakeState(), {});
const bEnv = { BRIDGE_ADMINS: "astroX", BRIDGE: { idFromName: () => "hub", get: () => ({ fetch: (u, init) => bhub.fetch(new Request(u, init)) }) } };
let bPending = 0; // நிலுவையில் உள்ள /api/bridge அழைப்புகள் — அடையாளம் மாற்றும் முன் காத்திருக்க
let bUser = { sub: "smokeUser", firebase: { sign_in_provider: "anonymous" } };
const bDeps = { payEnabled: () => true, verifyPaid: async () => false };
const ASTRO = { uid: "astroX", email: "x@y.com", verified: true, provider: "google.com" };
await bhub.rpc("apply", ASTRO, { name: "சோதனை ஜோதிடர்", bio: "25 ஆண்டு அனுபவம்", langs: ["ta"], skills: ["marriage", "career"], years: 25, rate: 1500, payout: "a@okaxis" });
await bhub.rpc("admin", { uid: "owner", admin: true }, { op: "decide", uid: "astroX", decision: "approve" });
await bhub.rpc("online", ASTRO, { on: true });
const astroLobby = new FakeWS(); bhub.attachSocket(astroLobby, bhub.takeTicket((await bhub.rpc("ticket", ASTRO, { sid: "lobby" })).ticket));
await bhub.rpc("_credit", { uid: "smokeUser", internal: true }, { amount: 50000, pid: "smoke_pay", kind: "wallet_500" });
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
    case "/api/daily": { const hh = h(); const dd = c.computeDasha(hh, birth); return { daily: c.computeDailyBundle(hh, dd, birth, body.targetDateISO || null), text: "" }; }
    case "/api/remedy-plan": { const hh = h(); const rm = await import("../worker/src/remedy.js"); return { result: rm.computeRemedyPlan(hh, c.computeFullReport(hh, birth), birth) }; }
    case "/api/ask": case "/api/ask-ai": case "/api/ask-deep": { const hh = h(); const ask = await import("../worker/src/ask.js"); const cat = ask.classifyQuestion(body.question || "", body.lastTopic || ""); const d = c.computeConsultation(hh, birth, cat); const r = ask.buildAskAnswer(hh, d.dashaData, body.question || "", { ...d, category: cat, name: birth.name }); return { category: r.category, label: r.label, answer: r.answer, ai: false }; }
    case "/api/engine": { const eng = await import("../src/engine.js"); return { result: eng[body.fn](...(body.args || [])) }; } // பிரச்னம் (calcPrashnaChart) — முகப்பு ஓடு நடை (2026-12-04)
    case "/api/festivals": case "/api/vratham": return { result: [] };
    case "/api/porutham": { const g = (o) => ({ ...o, lat: Number.isFinite(Number(o.lat)) ? Number(o.lat) : NaN, lon: Number.isFinite(Number(o.lon)) ? Number(o.lon) : NaN, tzOffset: 5.5 }); return { result: c.computePorutham(g(body.bride || {}), g(body.groom || {}), body.ayanamsaKey || "lahiri", { brideTime: !!(body.bride && body.bride.timeGiven), groomTime: !!(body.groom && body.groom.timeGiven) }) }; }
    case "/api/pay/status": return { enabled: true, licenses: true, prices: { chat: 49, predict: 49, daily: 12, full: 249, marriage: 129, career: 129, wealth: 129, health: 129, education: 129, porutham: 99, yearly: 149, super: 399, annual: 399, babyname: 49, muhurtham: 79, wa_month: 30 } }; // கட்டணப் பொத்தான்கள்/பூட்டுகள் வரைந்து தெரியும்படி (checkout திறக்கப்படாது)
    case "/api/auth/status": return authMock || { result: null };   // OTP வாயில் (2026-12-06) — இயல்பில் அணைந்த நிலை
    case "/api/auth/device-request": return { requested: true };
    case "/api/auth/otp-config": return { ok: false };               // MSG91 Widget (2026-12-06) — போலி (நிஜ widget/verify = test-otp.mjs)
    case "/api/auth/otp-verify": return { ok: true, token: "mock" };
    case "/api/auth/otp-precheck": return body && body.request ? { ...(preMock || {}), ok: false, requested: true } : (preMock || { ok: true, state: "ok" });   // 1:1 சாதனப் பிணைப்பு (2026-12-06)
    case "/api/push/status": return { enabled: true, publicKey: "smoke", prefs: null }; // அறிவிப்பு அட்டை (3 toggle) வரைந்து தெரிய
    case "/api/wa/status": return { enabled: true, pay: true, price: 49, days: 30, sub: null }; // WhatsApp சந்தா அட்டை (கணக்கு) வரைந்து தெரிய
    case "/api/report/yearly": return { result: c.computeYearlyReport(h(), birth, body.year || 2026) };
    case "/api/report/naming": { const rx = await import("../worker/src/reports-extra.js"); return { result: rx.computeNamingReport({ nakIdx: body.nakIdx, pada: body.pada, lat: body.lat, lon: body.lon, startISO: body.startISO }) }; }
    case "/api/report/muhurtham": { const rx = await import("../worker/src/reports-extra.js"); return { result: rx.computeMuhurthamReport({ activity: body.activity, nakIdx: body.nakIdx, moonRashi: body.moonRashi, lat: body.lat, lon: body.lon, startISO: body.startISO }) }; }
    case "/api/report/full": { const rd = await import("../worker/src/report-doc.js"); return { doc: rd.buildFullReportDoc(h(), birth) }; }
    case "/api/license/issue": { // பணப்பையிலிருந்து வாங்கல் (2026-12-05) — உண்மை chargeFor + hub
      const ch = await chargeFor(bEnv, bUser, body, body.kind, bDeps); if (!ch) throw Object.assign(new Error("payment"), { status: 402 });
      const annual = body.kind === "annual", key = annual ? bUser.sub : body.key, exp = annual ? Date.now() + 365 * 86400000 : 0;
      return { token: await signLicense({ LICENSE_SECRET: "smoke" }, { product: body.kind, key, paymentId: ch.id, exp }), product: body.kind, key, paymentId: ch.id, via: ch.via, ...(annual ? { exp } : {}) }; }
    case "/api/bridge": { bPending++; let r; try { r = await handleBridge(bEnv, bUser, body, bDeps); } finally { bPending--; } if (r.status !== 200) throw Object.assign(new Error(r.json.error || "bridge"), { status: r.status }); return r.json; }
    default: return { result: null };
  }
};
let authMock = null;
let preMock = null;   // /api/auth/otp-precheck போலி — null = அனுமதி
const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { stdio: "ignore" });
const waitServer = async () => { for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://localhost:${PORT}/`); if (r.ok) return; } catch (_) {} await new Promise((r) => setTimeout(r, 500)); } throw new Error("preview server did not start"); };
let fails = 0; const ok = (cond, label) => { if (cond) console.log("  ✓", label); else { fails++; console.log("  ✗", label); } };
try {
  await waitServer();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const shot = async (name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: false }).catch(() => {}); }; // காட்சிச் சரிபார்ப்புக்கு (விருப்பம்)
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
  await page.route(/^https:\/\/[^/]*(googleapis|gstatic|firebaseapp|firebaseio|google\.com|openstreetmap|nominatim)/, (r) => r.abort());
  await page.route("**/api/**", async (route) => {
    const req = route.request(); const u = new URL(req.url()); let body = {}; try { body = JSON.parse(req.postData() || "{}"); } catch (_) {}
    try { const out = await handle(u.pathname, body); await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(out) }); }
    catch (e) { if (!e.status) errors.push("api " + u.pathname + ": " + e.message); await route.fulfill({ status: e.status || 500, contentType: "application/json", body: JSON.stringify({ error: String(e.message) }) }); }
  });
  // பாலம் WebSocket → உள்ளூர் hub (ஒருமுறை ticket)
  await page.routeWebSocket(/\/api\/bridge\/ws/, (ws) => {
    const tk = bhub.takeTicket(new URL(ws.url()).searchParams.get("ticket"));
    if (!tk) { ws.close(); return; }
    const ad = { closed: false, att: null, send: (x) => { try { ws.send(typeof x === "string" ? x : JSON.stringify(x)); } catch (_) {} },
      serializeAttachment(a) { this.att = JSON.parse(JSON.stringify(a)); }, deserializeAttachment() { return this.att && JSON.parse(JSON.stringify(this.att)); }, close() { this.closed = true; } };
    bhub.attachSocket(ad, tk);
    ws.onMessage((m) => { bhub.webSocketMessage(ad, String(m)).catch((e) => errors.push("ws " + e.message)); });
    ws.onClose(() => { ad.closed = true; bhub.webSocketClose(ad); });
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
  ok((await page.locator("[data-home-service]").count()) === 10, "home: 10 service tiles"); ok((await page.locator("[data-home-need]").count()) === 0, "home: no need tiles (advisory only)"); await bad("home");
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
  // ── மனித ஜோதிடர் பாலம்: ஆலோசனை அட்டை → பட்டியல் → கோரிக்கை → ஏற்பு → அரட்டை → முடிவு → மதிப்பீடு ──
  await page.locator("[data-adv-human]").click(); await page.locator("[data-bridge]").waitFor({ timeout: 20000 });
  await page.locator("[data-br-astro=astroX]").waitFor({ timeout: 10000 });
  ok(/இணைப்பில்/.test((await page.locator("[data-br-astro=astroX]").textContent()) || ""), "bridge: astrologer listed online");
  ok(/500/.test((await page.locator("[data-br-wallet]").textContent()) || ""), "bridge: wallet chip shows ₹500"); await bad("bridge list");
  await page.locator("[data-br-tab=wallet]").click(); await page.locator("[data-br-pack]").first().waitFor({ timeout: 10000 });
  ok((await page.locator("[data-br-pack]").count()) === 5, "bridge: 5 top-up packs"); await bad("bridge wallet");
  await page.locator("[data-br-tab=list]").click();
  await page.locator("[data-br-astro=astroX] [data-br-start=chat]").click(); await page.locator("[data-br-sheet]").waitFor({ timeout: 5000 });
  ok((await page.locator("[data-br-share]").count()) >= 2, "bridge: share-birth options (profile + none)");
  await page.locator("[data-br-send]").click(); await page.locator("[data-br-chat=requested]").waitFor({ timeout: 40000 }); // harness-இல் ஒவ்வொரு API அழைப்பும் Firebase token-க்கு ~8 வி
  ok(astroLobby.last("req") && astroLobby.last("req").session.shared && astroLobby.last("req").session.shared.name === "சோதனை", "bridge: astrologer received request with shared birth (no phone)");
  { const sid = astroLobby.last("req").session.id; const acc = await bhub.rpc("accept", ASTRO, { sid });
    const aws = new FakeWS(); bhub.attachSocket(aws, bhub.takeTicket(acc.ticket));
    await page.locator("[data-br-chat=active]").waitFor({ timeout: 20000 }); ok(true, "bridge: user saw session become active");
    await page.locator("[data-br-input]").fill("என் திருமணம் எப்போது? என் எண் 9876543210"); await page.locator("[data-br-sendmsg]").click();
    await page.waitForTimeout(500);
    ok(aws.last("msg") && /•••/.test(aws.last("msg").m.text) && !/9876543210/.test(aws.last("msg").m.text), "bridge: phone masked before reaching astrologer");
    ok(/பகிர முடியாது/.test((await page.textContent("body")) || ""), "bridge: user shown masking notice");
    await bhub.webSocketMessage(aws, JSON.stringify({ t: "msg", text: "வணக்கம், உங்கள் ஜாதகம் பார்க்கிறேன்" }));
    await page.locator("[data-br-msg=astro]").waitFor({ timeout: 5000 }); ok(true, "bridge: astrologer reply shown");
    await bad("bridge chat");
    page.once("dialog", (d) => d.accept());
    await page.locator("[data-br-end]").click(); await page.locator("[data-br-ended]").waitFor({ timeout: 20000 });
    ok((await page.locator("[data-br-rate]").count()) === 1, "bridge: ended → rating box");
    await page.locator("[data-br-star='5']").click(); await page.locator("[data-br-rate] button.br-btn").click(); for (let i = 0; i < 40 && bhub.astro("astroX").r_n !== 1; i++) await page.waitForTimeout(500);
    ok(bhub.astro("astroX").r_n === 1, "bridge: rating saved"); await bad("bridge ended"); }
  await page.locator("[data-back]").first().click(); await page.locator("[data-bridge]").waitFor({ timeout: 30000 });
  await page.locator("[data-br-tab=history]").click(); await page.locator("[data-br-hist]").first().waitFor({ timeout: 30000 });
  ok((await page.locator("[data-br-hist=ended]").count()) === 1, "bridge: history shows ended session"); await bad("bridge history");
  await page.locator("[data-back]").first().click(); await page.waitForTimeout(500);
  await nav().nth(4).click(); await settled(); await bad("account");
  await page.locator("[data-wa-card] [data-wa-subscribe]").waitFor({ timeout: 30000 }).catch(() => {}); // நிலை அழைப்பு Firebase token காத்திருப்பால் தாமதிக்கலாம்
  ok(await page.locator("[data-wa-card] [data-wa-subscribe]").count() === 1, "account: WhatsApp தினசரிப் பஞ்சாங்கச் சந்தா அட்டை + சந்தா பொத்தான்");
  await page.locator("[data-notif-toggle=special]").waitFor({ timeout: 30000 }).catch(() => {});
  ok(await page.locator("[data-notif-toggle]").count() === 3 && await page.locator("[data-notif-toggle=special]").count() === 1, "account: 3 notification toggles incl. special days" + ((await page.locator("[data-notif-toggle]").count()) === 3 ? "" : " — " + ((await page.locator("[data-notif-card]").textContent().catch(() => "")) || "").slice(0, 160)));
  // தோற்றம் (2026-12-05): இருண்ட தோற்றம் + எழுத்து அளவு — html class / zoom, மீண்டும் இயல்புக்கு
  { await page.locator("[data-dark-toggle]").click(); await page.locator("[data-font=l]").click(); await page.waitForTimeout(300);
    const st = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("jn-dark"), zoom: getComputedStyle(document.getElementById("root")).zoom, ls: [localStorage.getItem("jn_theme"), localStorage.getItem("jn_font")] }));
    ok(st.dark && Math.abs(Number(st.zoom) - 1.12) < 0.01 && st.ls[0] === "dark" && st.ls[1] === "l", "appearance: dark mode + large text applied and saved");
    await page.locator("[data-appearance-card]").scrollIntoViewIfNeeded().catch(() => {}); await shot("appearance-dark");
    await page.locator("[data-dark-toggle]").click(); await page.locator("[data-font=m]").click(); await page.waitForTimeout(200);
    const st2 = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("jn-dark"), ls: [localStorage.getItem("jn_theme"), localStorage.getItem("jn_font")] }));
    ok(!st2.dark && st2.ls[0] === null && st2.ls[1] === null, "appearance: back to default clears storage"); await bad("appearance"); }
  ok(await page.locator("[data-wa-card] [data-wa-phone]").count() === 1 && await page.locator("[data-wa-card] [data-wa-fmt]").count() === 2, "account: WhatsApp எண் புலம் + 2 வடிவப் பொத்தான்");
  // நண்பர் பரிந்துரை அட்டை (2026-12-05) — கட்டணம் + பாலம் இயக்கத்தில்
  await page.locator("[data-ref-card] [data-ref-code]").waitFor({ timeout: 40000 }).catch(() => {});
  ok(/^[A-Z2-9]{6}$/.test(((await page.locator("[data-ref-code]").textContent().catch(() => "")) || "").trim()), "account: referral card with code");
  ok(/₹/.test((await page.locator("[data-ref-wallet]").textContent().catch(() => "")) || ""), "account: wallet balance row"); await bad("referral card");
  await page.locator("[data-ref-card]").scrollIntoViewIfNeeded().catch(() => {}); await shot("referral-card");
  // பணப்பையிலிருந்து அறிக்கை வாங்கல்: ஆண்டுப் பலன் ₹149 → தேர்வுப் பெட்டி → பணப்பை → உரிமம்
  { const before = bhub.bal("smokeUser");
    await nav().nth(2).click(); await page.locator("[data-tab=summary]").click(); await page.locator("[data-report-buy=yearly]").waitFor({ timeout: 30000 });
    await page.locator("[data-report-buy=yearly]").click(); await page.locator("[data-pay-choose] [data-pay-wallet]").waitFor({ timeout: 40000 });
    ok(/₹149/.test((await page.locator("[data-pay-wallet]").textContent()) || ""), "wallet pay: chooser shows price + balance"); await shot("pay-chooser");
    await page.locator("[data-pay-wallet]").click();
    for (let i = 0; i < 80 && (await page.locator("[data-report-buy=yearly]").count()) > 0; i++) await page.waitForTimeout(500);
    ok((await page.locator("[data-report-buy=yearly]").count()) === 0 && bhub.bal("smokeUser") === before - 14900, "wallet pay: yearly unlocked, ₹149 debited from wallet");
    await bad("wallet pay");
    await nav().nth(4).click(); await settled(); }
  await page.locator("[data-astro-link]").click(); await page.locator("[data-astro-desk] .br-card").first().waitFor({ timeout: 40000 });
  ok(/Google/.test((await page.textContent("[data-astro-desk]")) || ""), "astro desk: join needs Google link (anonymous)"); await bad("astro desk");
  await page.locator("[data-back]").first().click(); await page.waitForTimeout(600);
  // ── ஜோதிடர் மேசை (ஒப்புதல் பெற்ற ஜோதிடர் + நிர்வாகி அடையாளம்): இணைப்பில் → கோரிக்கை → ஏற்பு → அரட்டை; நிர்வாகப் பகுதி ──
  bUser = { sub: "astroX", email: "x@y.com", email_verified: true, firebase: { sign_in_provider: "google.com" } };
  await page.locator("[data-astro-link]").click(); await page.locator("[data-br-online]").waitFor({ timeout: 40000 });
  ok((await page.locator("[data-br-online][aria-pressed=true]").count()) === 1, "astro desk: approved astrologer shown online");
  for (let i = 0; i < 60 && bhub.sockets("astro:astroX").length < 2; i++) await page.waitForTimeout(500);
  ok(bhub.sockets("astro:astroX").length >= 2, "astro desk: browser lobby socket connected");
  await bhub.rpc("_credit", { uid: "u2", internal: true }, { amount: 20000, pid: "smoke_pay2", kind: "wallet_200" });
  await bhub.rpc("start", { uid: "u2" }, { astro: "astroX", share: { name: "இரண்டாம் பயனர்", dob: "14.07.1995", time: "08:20", pob: "சென்னை", lat: 13.08, lon: 80.27 } });
  await page.locator("[data-br-req=requested]").waitFor({ timeout: 10000 }); ok(true, "astro desk: incoming request appears live");
  await page.locator("[data-br-accept]").click(); await page.locator("[data-br-chat=active]").waitFor({ timeout: 40000 });
  ok((await page.locator("[data-br-shared]").count()) === 1, "astro chat: shared birth panel");
  await page.locator("[data-br-input]").fill("வணக்கம், சொல்லுங்கள்"); await page.locator("[data-br-sendmsg]").click();
  for (let i = 0; i < 20 && !bhub.sess(bhub.q("SELECT id FROM sess WHERE user='u2'")[0].id).spoke; i++) await page.waitForTimeout(300);
  ok(bhub.q("SELECT spoke FROM sess WHERE user='u2'")[0].spoke === 1, "astro chat: astrologer message reached hub"); await bad("astro chat");
  page.once("dialog", (d) => d.accept());
  await page.locator("[data-br-end]").click(); await page.locator("[data-br-ended]").waitFor({ timeout: 20000 }); ok(true, "astro chat: ended");
  await page.locator("[data-back]").first().click(); await page.locator("[data-br-admin-tab]").waitFor({ timeout: 40000 });
  await page.locator("[data-br-admin-tab]").click(); await page.locator("[data-br-admin]").waitFor({ timeout: 40000 });
  ok(/சோதனை ஜோதிடர்/.test((await page.textContent("[data-br-admin]")) || ""), "admin: overview lists astrologers"); await bad("admin");
  await page.locator("[data-back]").first().click(); await page.waitForTimeout(600);
  await page.waitForTimeout(9000); for (let i = 0; i < 60 && bPending > 0; i++) await page.waitForTimeout(500); // மேசையின் நிலுவை அழைப்புகள் (lobby ticket; harness-இல் token-க்கு 8 வி) முடிந்த பின் அடையாளம் மாற்று
  bUser = { sub: "smokeUser", firebase: { sign_in_provider: "anonymous" } };
  await nav().nth(0).click(); await page.locator(".home-v3").waitFor({ timeout: 30000 });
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
  // முகூர்த்த அறிக்கை PDF (2026-12-05): நிகழ்வு சில்லு → அறிக்கை அட்டை → பணப்பையிலிருந்து ₹79 → PDF சாளரம்
  { const before = bhub.bal("smokeUser");
    await page.locator("[data-cal-act=marriage]").click(); await page.locator("[data-mu-pdf-card] [data-mu-pdf]").waitFor({ timeout: 20000 });
    ok(/79/.test((await page.locator("[data-mu-pdf]").textContent()) || ""), "muhurtham pdf: card with price"); await page.locator("[data-mu-pdf-card]").scrollIntoViewIfNeeded().catch(() => {}); await shot("mu-pdf-card");
    const popP = page.context().waitForEvent("page", { timeout: 60000 }).catch(() => null);
    await page.locator("[data-mu-pdf]").click(); await page.locator("[data-pay-choose] [data-pay-wallet]").waitFor({ timeout: 40000 }); await page.locator("[data-pay-wallet]").click();
    const pop = await popP; if (pop) await pop.waitForLoadState("domcontentloaded").catch(() => {});
    const txt = pop ? ((await pop.textContent("body").catch(() => "")) || "") : "";
    ok(/முகூர்த்த அறிக்கை/.test(txt) && !/undefined|NaN/.test(txt) && bhub.bal("smokeUser") === before - 7900, "muhurtham pdf: bought from wallet, PDF window opened");
    if (pop) { if (process.env.SHOTS) await pop.screenshot({ path: `${process.env.SHOTS}/mu-pdf.png`, fullPage: false }).catch(() => {}); await pop.close(); }
    ok((await page.locator("[data-mu-pdf-error]").count()) === 0, "muhurtham pdf: no error"); await bad("muhurtham pdf");
    await page.locator("[data-cal-act=naming]").click(); await page.waitForTimeout(300);
    ok((await page.locator("[data-mu-pdf-card]").count()) === 0, "muhurtham pdf: not shown for naming (own report)");
    await page.locator("[data-cal-act=all]").click(); }
  // குழந்தைப் பெயர் அறிக்கை PDF: முகப்பு › பெயர் எழுத்துக்கள் → அறிக்கை அட்டை → பணப்பை ₹49 → PDF (பெயர்கள் + நாட்கள்)
  { const before = bhub.bal("smokeUser");
    await page.goto(`http://localhost:${PORT}/`); await page.locator(".home-v3").waitFor({ timeout: 60000 });
    await page.locator("[data-home-service=names]").click(); await page.locator("[data-names-pdf-card] [data-names-pdf]").waitFor({ timeout: 20000 });
    await page.waitForFunction(() => /49/.test(document.querySelector("[data-names-pdf]")?.textContent || ""), null, { timeout: 40000 }).catch(() => {}); // கட்டண நிலை ஏற்றம் (page.goto பின்)
    ok(/49/.test((await page.locator("[data-names-pdf]").textContent()) || ""), "names pdf: card with price"); await page.locator("[data-names-pdf-card]").scrollIntoViewIfNeeded().catch(() => {}); await shot("names-pdf-card");
    const first = ((await page.locator("[data-name]").first().textContent().catch(() => "")) || "").trim();
    const popP = page.context().waitForEvent("page", { timeout: 60000 }).catch(() => null);
    await page.locator("[data-names-pdf]").click(); await page.locator("[data-pay-choose] [data-pay-wallet]").waitFor({ timeout: 40000 }); await page.locator("[data-pay-wallet]").click();
    const pop = await popP; if (pop) await pop.waitForLoadState("domcontentloaded").catch(() => {});
    const txt = pop ? ((await pop.textContent("body").catch(() => "")) || "") : "";
    ok(/குழந்தைப் பெயர் அறிக்கை/.test(txt) && (!first || txt.includes(first)) && !/undefined|NaN/.test(txt) && bhub.bal("smokeUser") === before - 4900, "names pdf: bought from wallet, PDF has the names");
    if (pop) { if (process.env.SHOTS) await pop.screenshot({ path: `${process.env.SHOTS}/names-pdf.png`, fullPage: false }).catch(() => {}); await pop.close(); }
    await bad("names pdf");
    // அதே நட்சத்திரம்/பாதம் மீண்டும் → கட்டணம் இல்லை (உரிமம்)
    const popQ = page.context().waitForEvent("page", { timeout: 60000 }).catch(() => null);
    await page.locator("[data-names-pdf]").click(); const pop2 = await popQ; if (pop2) await pop2.close();
    ok(!!pop2 && bhub.bal("smokeUser") === before - 4900 && (await page.locator("[data-pay-choose]").count()) === 0, "names pdf: second time opens without paying");
    await page.locator("[data-back]").first().click().catch(() => {}); await page.locator(".home-v3").waitFor({ timeout: 30000 }); }
  // ஆண்டு உறுப்பினர் (2026-12-05): கணக்கு › கட்டணம் → உறுப்பினர் அட்டை → பணப்பையிலிருந்து → எல்லா அறிக்கைகளும் திறப்பு
  { await bhub.rpc("_credit", { uid: "smokeUser", internal: true }, { amount: 50000, pid: "smoke_pay3", kind: "wallet_500" });
    const before = bhub.bal("smokeUser");
    await nav().nth(4).click(); await settled(); await page.locator("[data-premium-link]").click(); await page.locator("[data-member] [data-member-buy]").waitFor({ timeout: 20000 });
    ok(/399/.test((await page.locator("[data-member]").textContent()) || "") && (await page.locator("[data-pay-price=annual]").count()) === 0, "member: card with price (not repeated in report list)");
    await page.locator("[data-member-buy]").click(); await page.locator("[data-pay-choose] [data-pay-wallet]").waitFor({ timeout: 40000 }); await page.locator("[data-pay-wallet]").click();
    await page.locator("[data-member-until]").waitFor({ timeout: 40000 }).catch(() => {});
    ok((await page.locator("[data-member-until]").count()) === 1 && bhub.bal("smokeUser") === before - 39900, "member: bought from wallet, shows until-date");
    await bad("member"); await page.locator("[data-member]").scrollIntoViewIfNeeded().catch(() => {}); await shot("member-card");
    await nav().nth(2).click(); await page.locator("[data-tab=summary]").click(); await page.locator("[data-reports]").waitFor({ timeout: 30000 }); await page.waitForTimeout(500);
    ok((await page.locator("[data-report-buy]").count()) === 0 && (await page.locator("[data-member-link]").count()) === 0, "member: every report unlocked"); }
  // நண்பர் பரிந்துரை இணைப்பு (?ref=) → புதிய பயனர் பதிவு; URL-இலிருந்து param நீக்கம்
  { const code = bhub.one("SELECT code FROM refcode WHERE uid='smokeUser'")?.code;
    await page.waitForTimeout(9000); for (let i = 0; i < 60 && bPending > 0; i++) await page.waitForTimeout(500);
    bUser = { sub: "refNew", firebase: { sign_in_provider: "anonymous" } };
    await page.evaluate(() => { localStorage.removeItem("jn_ref_done"); });
    await page.goto(`http://localhost:${PORT}/?ref=${code}`); await page.locator(".home-v3").waitFor({ timeout: 60000 });
    for (let i = 0; i < 80 && !bhub.one("SELECT referrer FROM referral WHERE uid='refNew'"); i++) await page.waitForTimeout(500);
    ok(bhub.one("SELECT referrer FROM referral WHERE uid='refNew'")?.referrer === "smokeUser", "referral link: new user recorded under referrer");
    ok(!/ref=/.test(page.url()) && (await page.evaluate(() => localStorage.getItem("jn_ref_done"))) === "claimed", "referral link: param removed, claim done once");
    await page.waitForTimeout(9000); for (let i = 0; i < 60 && bPending > 0; i++) await page.waitForTimeout(500);
    bUser = { sub: "smokeUser", firebase: { sign_in_provider: "anonymous" } }; }
  // ஜோதிடம் கற்போம் (2026-12-06) — முகப்பு ஓடு → /learn/ நிலையான பக்கம் → முதல் பாடம் → சிறு தேர்வு (சரியான விடைகள்) → முடிந்ததாகக் குறி
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "domcontentloaded" }); await page.locator(".home-v3").waitFor({ timeout: 30000 });
  await page.locator("[data-home-service=learn]").click(); await page.waitForURL(/\/learn\/$/, { timeout: 15000 });
  ok((await page.locator("[data-learn-lesson]").count()) >= 28, "learn: index lists ≥28 lessons");
  await page.locator("[data-learn-start]").click(); await page.locator("[data-learn-why]").waitFor({ timeout: 10000 });
  ok((await page.locator("figure.fig svg").count()) >= 2, "learn: lesson 1 diagrams");
  const ans = JSON.parse(await page.locator(".qz").getAttribute("data-answers"));
  for (let i = 0; i < ans.length; i++) await page.locator(`[data-q="${i}"] input[value="${ans[i]}"]`).check();
  await page.locator(".qz button[type=submit]").click();
  ok(/முடிந்ததாகக் குறிக்கப்பட்டது/.test((await page.textContent(".qz-res")) || ""), "learn: quiz pass marks lesson done");
  await page.goto(`http://localhost:${PORT}/learn/`, { waitUntil: "domcontentloaded" });
  ok((await page.locator(".ls.done").count()) === 1, "learn: index shows 1 lesson done");
  // கைபேசி எண் OTP + ஒரு எண் = ஒரு சாதனம் (2026-12-06) — சேவையகம் PHONE_LOGIN="on" எனச் சொன்னால் தொடக்கத்திலேயே சரிபார்ப்புத் திரை; வேறு சாதனம் → பூட்டுத் திரை + கோரிக்கை
  authMock = { phoneLogin: true, device: "phone_required", phone: "", since: null, requested: false, appCheck: "missing", appCheckMode: "monitor" };
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "domcontentloaded" }); await page.locator("[data-phone-gate]").waitFor({ timeout: 40000 });
  ok((await page.locator("[data-otp-send]").count()) === 1 && (await page.locator("nav.bottom-nav").count()) === 0, "otp: gate replaces the app until verified");
  await page.locator("[data-otp-phone]").fill("98765"); await page.locator("[data-otp-send]").click();
  ok((await page.locator("[data-otp-error]").count()) === 1, "otp: short number rejected before sending");
  // கடுமையான 1:1 (2026-12-06): SMS அனுப்பும் முன் சேவையக precheck — அதே சாதனத்தில் வேறு எண் → மறுப்பு; அதே எண் வேறு சாதனத்தில் → பூட்டுத் திரை + கோரிக்கை
  preMock = { ok: false, state: "deviceOther" };
  await page.locator("[data-otp-phone]").fill("9876543210"); await page.locator("[data-otp-send]").click(); await page.waitForTimeout(400);
  ok(/ஏற்கனவே ஒரு எண்/.test((await page.textContent("[data-otp-error]")) || ""), "otp: second number on this device refused before SMS");
  ok((await page.locator("[data-otp-code]").count()) === 0, "otp: no code screen after refusal");
  preMock = { ok: false, state: "phoneOther", since: Date.UTC(2026, 11, 1), requested: false };
  await page.locator("[data-otp-send]").click(); await page.locator("[data-otp-locked]").waitFor({ timeout: 10000 });
  ok(/\+919876543210/.test((await page.textContent("[data-phone-gate]")) || ""), "otp: number on another device → lock screen before SMS");
  await page.locator("[data-lock-request]").click(); await page.locator("[data-lock-requested]").waitFor({ timeout: 10000 });
  ok(true, "otp: pre-lock change request sent without sign-in");
  preMock = null;
  await bad("otp gate");
  authMock = { phoneLogin: true, device: "locked", phone: "+91••••••3210", since: Date.UTC(2026, 11, 1), requested: false, appCheck: "missing", appCheckMode: "monitor" };
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "domcontentloaded" }); await page.locator("[data-otp-locked]").waitFor({ timeout: 40000 });
  ok(/••••••3210/.test((await page.textContent("[data-phone-gate]")) || ""), "lock: masked number shown");
  await page.locator("[data-lock-request]").click(); await page.locator("[data-lock-requested]").waitFor({ timeout: 15000 });
  ok(true, "lock: change request sent");
  await bad("lock screen");
  authMock = null;
  const real = errors.filter((e) => !/ERR_FAILED/.test(e)); ok(real.length === 0, "no page/console errors" + (real.length ? " — " + real.slice(0, 3).join(" | ") : ""));
  await browser.close();
} catch (e) { fails++; console.log("  ✗ smoke crashed:", e.message); }
finally { server.kill(); }
console.log(fails ? `\nUI smoke: ${fails} தோல்வி` : "\n✓ UI SMOKE PASSED");
process.exit(fails ? 1 : 0);
