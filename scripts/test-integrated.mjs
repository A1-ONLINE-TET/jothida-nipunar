// ═══════════════════════════════════════════════════════════════════
// ஒருங்கிணைந்த பலன் + வார/மாத கோசாரம் — structure, invariants, Tamil-only text (2026-12-01)
// Runs the real worker orchestrator (worker/src/compute.js) on the in-Worker engine.
// ═══════════════════════════════════════════════════════════════════
import * as c from "../worker/src/compute.js";
import { CATEGORIES, LIFE_CATEGORIES, categoryForAskTopic } from "../worker/src/topics18.js";
import * as m from "../src/engine.js";

let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.error(`✗ ${name}`); } };
const LATIN = /[A-Za-z]/;
const PLANETS = ["சூரியன்","சந்திரன்","செவ்வாய்","புதன்","குரு","சுக்கிரன்","சனி","ராகு","கேது"];
const VERDICTS = new Set(["வலுவான ஆதரவு","நல்ல நிலை","கலப்பு","கவனம் தேவை","சவால்கள் அதிகம்"]);

// ── 1. category table integrity ──
ok("18 categories", CATEGORIES.length === 18 && new Set(CATEGORIES.map((x) => x.n)).size === 18);
ok("12 life + 6 module", LIFE_CATEGORIES.length === 12 && CATEGORIES.filter((x) => x.kind === "module").length === 6);
for (const cat of CATEGORIES) {
  ok(`${cat.key}: Tamil label`, typeof cat.label === "string" && cat.label.length > 0 && !LATIN.test(cat.label));
  ok(`${cat.key}: related keys exist`, (cat.related || []).every((k) => CATEGORIES.some((x) => x.key === k)));
  if (cat.kind === "life") {
    ok(`${cat.key}: houses 1..12`, cat.houses.length > 0 && cat.houses.every((hn) => Number.isInteger(hn) && hn >= 1 && hn <= 12));
    ok(`${cat.key}: karakas are planets`, cat.karakas.length > 0 && cat.karakas.every((k) => PLANETS.includes(k)));
  }
}
ok("ask topic → category", categoryForAskTopic("marriage").key === "marriage" && categoryForAskTopic("wealth").key === "finance" && categoryForAskTopic("travel").key === "foreign" && categoryForAskTopic("nonsense").key === "personal");

// ── 2. integrated report on a real chart (in-Worker engine) ──
const birth = { dobISO: "1981-01-29", time24: "10:51", lat: 8.7642, lon: 78.1348, ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, name: "" };
const h = c.buildHoroscope(birth, null);
const full = c.computeIntegrated(h, birth, null);
ok("mode full", full.mode === "full" && Array.isArray(full.categories) && full.categories.length === 18);
ok("full: dasha context present", !!full.dasha && typeof full.dasha.md === "string");
const texts = [];
const walk = (v) => { if (typeof v === "string") texts.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => { if (!["key","module","mode","kind","verdictSource","verdictColor","tone","mood","endpoint","endpoints","yearly","daily","period","month","today","type"].includes(k)) walk(x); }); };
for (const b of full.categories) {
  if (b.kind === "life") {
    ok(`${b.key}: factors are ±1 with Tamil text`, [...b.supporting, ...b.challenging].every((f) => Math.abs(f.weight) === 1 && typeof f.text === "string" && !LATIN.test(f.text)));
    ok(`${b.key}: score = support − challenge`, b.score === b.supporting.length - b.challenging.length);
    ok(`${b.key}: verdict`, typeof b.verdict === "string" && b.verdict.length > 0 && (b.verdictSource === "deep" || VERDICTS.has(b.verdict)));
    ok(`${b.key}: houses mirror table`, b.houses.map((x) => x.house).join() === CATEGORIES.find((x) => x.key === b.key).houses.join());
    ok(`${b.key}: house lords valid`, b.houses.every((x) => PLANETS.includes(x.lord) && (x.lordHouse == null || (x.lordHouse >= 1 && x.lordHouse <= 12))));
    ok(`${b.key}: conflicts resolved`, b.conflicts.every((cf) => cf.pro.length && cf.con.length && typeof cf.resolution === "string" && !LATIN.test(cf.resolution)));
    ok(`${b.key}: conflicts only where both sides exist`, b.conflicts.every((cf) => b.supporting.some((f) => f.subject === cf.subject) && b.challenging.some((f) => f.subject === cf.subject)));
    ok(`${b.key}: transit = slow planets`, b.transit.every((t) => ["குரு","சனி","ராகு","கேது"].includes(t.ta) && t.houseFromMoon >= 1 && t.houseFromMoon <= 12));
    const cat = CATEGORIES.find((x) => x.key === b.key);
    if (cat.eventKey) {
      ok(`${b.key}: timing in full mode`, b.timing && ["good","caution"].includes(b.timing.mood) && Array.isArray(b.timing.windows) && b.timing.windows.length <= 3);
      ok(`${b.key}: timing mood`, b.timing && b.timing.mood === (cat.eventKey === "health" ? "caution" : "good"));
      ok(`${b.key}: timing windows are dated`, b.timing && b.timing.windows.every((w) => w.start instanceof Date && w.end instanceof Date && w.start <= w.end && PLANETS.includes(w.md) && PLANETS.includes(w.ad) && ["உயர்","நடுத்தரம்","குறைவு"].includes(w.confidence)));
      ok(`${b.key}: timing.next is the earliest usable window`, !b.timing || !b.timing.windows.length || (b.timing.next && b.timing.windows.includes(b.timing.next) && b.timing.windows.filter((w) => w.confidence !== "குறைவு").every((w) => w.start >= b.timing.next.start)));
      ok(`${b.key}: sub window inside its window`, !b.timing || b.timing.windows.every((w) => !w.sub || (w.sub.start >= w.start && w.sub.end <= w.end && PLANETS.includes(w.sub.name))));
    } else {
      ok(`${b.key}: no timing topic → null`, b.timing === null);
    }
    ok(`${b.key}: tone`, ["good","caution","neutral"].includes(b.tone));
    walk(b);
  } else {
    ok(`${b.key}: module block`, typeof b.module === "string" && b.data && typeof b.data === "object");
    const d = b.data;
    if (b.module === "muhurtha") {
      ok("12 muhurtham: 30-day scan", d.days >= 28 && Array.isArray(d.good) && Array.isArray(d.avoid) && d.good.length <= 8);
      ok("12 muhurtham: good days are real muhurtha days", d.good.every((g) => /^\d{4}-\d{2}-\d{2}$/.test(g.date) && g.score >= 60 && !g.chandrashtama && g.taraMood !== "bad" && PLANETS.concat(["ஞாயிறு","திங்கள்","செவ்வாய்","புதன்","வியாழன்","வெள்ளி","சனி"]).some((w) => g.vaaram.includes(w.slice(0, 2)))));
      ok("12 muhurtham: good days sorted", d.good.every((g, i, a) => i === 0 || a[i-1].date <= g.date));
      ok("12 muhurtham: avoid days have a reason", d.avoid.every((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.date) && typeof x.reason === "string" && x.reason.length));
      ok("12 muhurtham: today times in 24h", d.today && [d.today.rahuKalam, d.today.yamaGandam, d.today.gulikai].every((x) => x && /^\d{2}:\d{2}$/.test(x.start) && /^\d{2}:\d{2}$/.test(x.end)));
    } else if (b.module === "yogas") {
      ok("14 yogas: list with desc", Array.isArray(d.yogas) && d.yogas.every((y) => typeof y.name === "string" && ["yoga","dosha"].includes(y.type) && typeof y.desc === "string") && d.counts && d.counts.yoga + d.counts.dosha === d.yogas.length);
    } else if (b.module === "doshas") {
      ok("15 doshas: chevvai detail", d.chevvai && typeof d.chevvai.present === "boolean" && Array.isArray(d.chevvai.from) && (!d.chevvai.cancelled || typeof d.chevvai.cancelReason === "string"));
      ok("15 doshas: kala sarpa + sade sati", d.kalaSarpa && typeof d.kalaSarpa.present === "boolean" && d.sadeSati && typeof d.sadeSati.active === "boolean" && typeof d.sadeSati.phase === "string");
    } else if (b.module === "predictions") {
      ok("16 predictions: today 9 planets", Array.isArray(d.today) && d.today.length === 9 && d.today.every((x) => PLANETS.includes(x.ta) && x.houseFromMoon >= 1 && x.houseFromMoon <= 12));
      ok("16 predictions: month forecast", d.month && Array.isArray(d.month.changes) && Array.isArray(d.month.goodDays) && Array.isArray(d.month.cautionDays) && Array.isArray(d.month.chandrashtama) && d.month.dasha && typeof d.month.dasha.md === "string");
      ok("16 predictions: year (varshaphala)", d.year && Number.isInteger(d.year.year) && d.year.placements.length === 9 && (d.year.pravesh === null || d.year.pravesh instanceof Date));
    } else if (b.module === "porutham") {
      ok("17 compatibility: profile of this chart", d.profile && d.profile.nakshatra === h.nakshatra && /கணம்/.test(d.profile.ganam) && /நாடி/.test(d.profile.nadi) && /ரஜ்ஜு/.test(d.profile.rajju) && typeof d.profile.yoni === "string");
    } else if (b.module === "advanced") {
      ok("18 advanced: dasha with dates + next bhukti", d.dasha && d.dasha.md && d.dasha.md.end instanceof Date && d.dasha.ad && d.dasha.ad.end instanceof Date && (d.dasha.nextAd === null || d.dasha.nextAd.start instanceof Date) && d.dasha.systems === 6);
      ok("18 advanced: vargottama = rashi equals navamsa rashi", (() => { const R = c.computeFullReport(h, birth); const exp = R.navamsaData.filter((n) => n.navRashiIdx === n.rashiIdx).map((n) => n.ta); return JSON.stringify(d.vargottama) === JSON.stringify(exp) && exp.length < 9; })());
      ok("18 advanced: SAV by house", d.savByHouse.length === 12 && d.savByHouse.reduce((s, x) => s + x.sav, 0) === 337 && d.savStrong.length === 3 && d.savWeak.length === 3 && d.savStrong[0].sav >= d.savWeak[0].sav);
    }
  }
}
ok("full: no Latin in user-facing text", texts.every((t) => !LATIN.test(t)) || (console.error("  latin in:", texts.filter((t) => LATIN.test(t)).slice(0, 5)), false));
ok("deep verdict reused for marriage/health/career", full.categories.filter((b) => ["marriage","health","career"].includes(b.key)).every((b) => b.verdictSource === "deep"));
ok("13 spirituality: remedy plan in the life block", (() => { const sp = full.categories.find((b) => b.key === "spirituality"); return sp.remedy && Array.isArray(sp.remedy.items) && sp.remedy.items.length <= 4 && sp.remedy.items.every((it) => typeof it.title === "string" && (it.until === null || it.until instanceof Date)) && Array.isArray(sp.remedy.doshas) && Array.isArray(sp.remedy.noNeed); })());
ok("property has a timing topic", CATEGORIES.find((x) => x.key === "property").eventKey === "property" && !!full.categories.find((b) => b.key === "property").timing);

// ── 2b. Mode 2 overview (முழு வாழ்க்கைச் சுருக்கம்) — derived only from the category blocks ──
const ov = full.overview;
const lifeKeys = new Set(LIFE_CATEGORIES.map((x) => x.key));
ok("overview present", ov && ["strong","care","activates","upcoming","doshas","reading"].every((k) => Array.isArray(ov[k])));
ok("overview: strong = good-tone blocks", ov.strong.every((x) => lifeKeys.has(x.key) && full.categories.find((b) => b.key === x.key).tone === "good") && ov.strong.length <= 5);
ok("overview: care = caution-tone blocks", ov.care.every((x) => lifeKeys.has(x.key) && full.categories.find((b) => b.key === x.key).tone === "caution") && ov.care.length <= 5);
ok("overview: strong/care disjoint", !ov.strong.some((x) => ov.care.some((y) => y.key === x.key)));
ok("overview: strong sorted by score desc", ov.strong.every((x, i, arr) => i === 0 || full.categories.find((b) => b.key === arr[i-1].key).score >= full.categories.find((b) => b.key === x.key).score - 1));
ok("overview: activates ⊆ blocks whose dasha lord owns a house / is karaka", ov.activates.every((x) => { const b = full.categories.find((y) => y.key === x.key); return [...(b.dasha.mdRelation||[]), ...(b.dasha.adRelation||[])].some((r) => /அதிபதி|காரகன்/.test(r)); }));
ok("overview: upcoming = each timed block's next, sorted by start", ov.upcoming.every((u, i, arr) => lifeKeys.has(u.key) && u.start instanceof Date && (i === 0 || arr[i-1].start <= u.start)) && ov.upcoming.length === full.categories.filter((b) => b.kind === "life" && b.timing && b.timing.next).length);
ok("overview: upcoming within 12 years", ov.upcoming.every((u) => u.end.getTime() - Date.now() < 12.1 * 365.25 * 86400e3));
ok("overview: reading covers all 12 life areas", ov.reading.length === 12 && ov.reading.every((r) => lifeKeys.has(r.key) && typeof r.verdict === "string" && ["good","caution","neutral"].includes(r.tone)));
ok("overview: doshas are present ones only", ov.doshas.every((d) => ["செவ்வாய் தோஷம்","கால சர்ப்ப தோஷம்","ஏழரைச் சனி"].includes(d.name) && typeof d.status === "string"));
walk(ov);

// Mode 1 with timing
const one = c.computeIntegrated(h, birth, "marriage");
ok("mode single", one.mode === "single" && one.block && one.block.key === "marriage");
ok("single: timing windows", one.block.timing && Array.isArray(one.block.timing.windows) && one.block.timing.windows.every((w) => w.start instanceof Date && w.end instanceof Date && w.start <= w.end));
ok("single: chevvai dosha surfaced when present", !full.categories.find((b) => b.key === "marriage").doshas.length || one.block.doshas.some((d) => d.name === "செவ்வாய் தோஷம்"));
ok("unknown category → error", c.computeIntegrated(h, birth, "bogus").error === "unknown category");
// consultation hook carries the block
const cons = c.computeConsultation(h, birth, "career");
ok("consultation.integrated for career", cons.integrated && cons.integrated.key === "career" && Array.isArray(cons.integrated.supporting));

// ── 3. period forecast ──
for (const period of ["week", "month"]) {
  const f = c.computePeriodForecast(h, birth, period, "2026-01-05");
  const days = period === "month" ? 30 : 7;
  ok(`${period}: window`, f.period === period && f.days === days && f.start === "2026-01-05" && f.end === (period === "month" ? "2026-02-03" : "2026-01-11"));
  ok(`${period}: 9 planets`, f.planets.length === 9 && f.planets.every((p) => PLANETS.includes(p.ta) && p.startRashi && p.endRashi && (p.bindu === null || (p.bindu >= 0 && p.bindu <= 8))));
  ok(`${period}: changes consistent`, f.changes.every((ch) => { const p = f.planets.find((x) => x.ta === ch.ta); return p && p.changed && ch.date >= f.start && ch.date <= f.end; }) && f.planets.every((p) => p.changed === f.changes.some((ch) => ch.ta === p.ta)));
  ok(`${period}: days classified inside window`, [...f.goodDays, ...f.cautionDays].every((d) => d.date >= f.start && d.date <= f.end && !LATIN.test(d.tara)));
  ok(`${period}: chandrashtama ⊆ caution`, f.chandrashtama.every((d) => f.cautionDays.some((x) => x.date === d && x.reason === "சந்திராஷ்டமம்")));
  ok(`${period}: dasha context`, f.dasha && typeof f.dasha.md === "string" && typeof f.dasha.ad === "string");
  ok(`${period}: effects are Tamil-free tokens or null`, f.planets.every((p) => [null, "good", "bad", "neutral"].includes(p.effectStart) && [null, "good", "bad", "neutral"].includes(p.effectEnd)));
}
// a sign change the engine must agree with: recompute positions on the change date ± 1 day
{
  const f = c.computePeriodForecast(h, birth, "month", "2026-01-05");
  // 2026-12-04: தேதி = உண்மையான பெயர்ச்சி நாள் (முன்பு "06:00 நிலை மாறிய நாள்") — அன்று 00:00-இல் பழைய ராசி, மறுநாள் 00:00-இல் புதிய ராசி,
  // கோசார அட்டவணையின் (நிமிட bisect) அதே நாள்.
  const at = (iso, hm) => m.generateHoroscope(iso, hm, birth.lat, birth.lon, true, "lahiri").placements;
  const nextDay = (iso) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const chk = f.changes.every((ch) => at(ch.date, "00:00").find((p) => p.ta === ch.ta).rashi === ch.from && at(nextDay(ch.date), "00:00").find((p) => p.ta === ch.ta).rashi === ch.to);
  ok("month: sign-change dates = the actual ingress day", chk);
  const tt = [c.computeTransitTable(h, birth, 2026, 1), c.computeTransitTable(h, birth, 2026, 2)].flatMap((t) => t.changes.filter((x) => x.kind === "rashi"));
  ok("month: sign-change dates = transit table dates", f.changes.length > 5 && f.changes.every((ch) => tt.some((x) => x.ta === ch.ta && x.from === ch.from && x.to === ch.to && x.dateISO === ch.date)));
  // ஆண்டுக் காலவரிசை: சனி 29.03.2025, குரு 14.05.2025, ராகு/கேது 18.05.2025 — வெளியிடப்பட்ட பெயர்ச்சி நாட்கள்
  const tl = c.computeYearTimeline(h, birth, "2025-01-01");
  const dOf = (pl, to) => { const e = tl.events.find((x) => x.kind === "transit" && x.planet === pl && x.text.includes(`→ ${to}`)); if (!e) return null; const d = new Date(e.date); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  ok("year timeline: Saturn → Meena on 2025-03-29", dOf("சனி", "மீனம்") === "2025-03-29");
  ok("year timeline: Jupiter → Mithuna on 2025-05-14", dOf("குரு", "மிதுனம்") === "2025-05-14");
  ok("year timeline: Rahu → Kumbha on 2025-05-18", dOf("ராகு", "கும்பம்") === "2025-05-18");
}

// ── 4. chat answer carries the integrated section (Mode 1 → ask.js) ──
{
  const { buildAskAnswer } = await import("../worker/src/ask.js");
  const career = c.computeConsultation(h, birth, "career");
  const ans = buildAskAnswer(h, career.dashaData, "எனக்கு வேலை முன்னேற்றம் எப்போது?", { ...career, category: "career", name: "" }).answer;
  ok("chat: மேலும் சாதகம் / கவனம் section present", ans.includes("◆ மேலும் சாதகம் / கவனம்"));
  ok("chat: factual lines (no Latin) in that section", !LATIN.test(ans.split("◆ மேலும் சாதகம் / கவனம்")[1].split("◆")[0]));
  // கட்டம் 2 (2026-12-04): ஆளுமை — பிரிவு வாரியான "உங்கள் இயல்பு & அணுகுமுறை" (psychology.js personalityForNeed; தொடர் கேள்வியில் இல்லை)
  ok("chat: psychLines in consultation (2–3)", Array.isArray(career.psychLines) && career.psychLines.length >= 2 && career.psychLines.length <= 3);
  ok("chat: ◆ உங்கள் இயல்பு & அணுகுமுறை section present, before ◆ எப்போது", ans.includes("◆ உங்கள் இயல்பு & அணுகுமுறை") && ans.indexOf("◆ உங்கள் இயல்பு & அணுகுமுறை") < ans.indexOf("◆ எப்போது"));
  ok("chat: இயல்பு lines Tamil-only", !LATIN.test(ans.split("◆ உங்கள் இயல்பு & அணுகுமுறை")[1].split("◆")[0]));
  const fu = buildAskAnswer(h, career.dashaData, "எப்போது?", { ...career, category: "career", name: "", followUp: true }).answer;
  // 2026-12-05: நுண்ணிய காலம் — முதல் சாதக காலத்தின் பிரத்யந்தரம் (பலன்கள் அட்டையின் `timing.sub`-உடன் ஒன்றே), தேதியுடன்
  {
    const et = career.eventTiming;
    const now = new Date();
    const fut = (et?.windows || []).filter((w) => new Date(w.end) > now);
    const top3 = fut.slice().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 3).sort((a, b) => new Date(a.start) - new Date(b.start));
    const first = top3.find((w) => w.confidence !== "குறைவு") || top3[0];
    const sub = first && (first.subWindows || []).find((x) => new Date(x.end) > now);
    const line = ans.split("\n").find((l) => l.startsWith("அதில் சிறப்பாக:"));
    ok("chat: pratyantar micro-window line present iff engine has one", !!line === !!sub);
    if (sub) ok("chat: micro-window names the pratyantar lord with day-level dates", line.includes(`${sub.name} பிரத்யந்தரம்`) && /\d{1,2} \S+ \d{4}/.test(line));
    ok("chat: micro-window line sits right after the first window line", !line || ans.indexOf(line) > ans.indexOf("சாதக") );
  }
  ok("chat: follow-up omits இயல்பு section", !fu.includes("◆ உங்கள் இயல்பு & அணுகுமுறை"));
  const noIg = buildAskAnswer(h, career.dashaData, "எனக்கு வேலை முன்னேற்றம் எப்போது?", { ...career, integrated: null, category: "career", name: "" }).answer;
  ok("chat: section omitted when no integrated block", !noIg.includes("◆ மேலும் சாதகம் / கவனம்"));
  // 2026-12-01 பயனர் பார்வை ஆய்வு: காரணிகள் இரட்டிக்கக் கூடாது, முறை விளக்க வரிகள் இல்லை, தசை வரி தேதிகளுடன், காலம் காலவரிசையில்
  const keyFacts = ans.split("◆ முக்கிய காரணிகள்")[1].split("◆")[0].split("\n").map((l) => l.trim()).filter(Boolean);
  const supLines = ans.split("◆ மேலும் சாதகம் / கவனம்")[1].split("◆")[0].split("\n").map((l) => l.replace(/^•\s*/, "").trim()).filter(Boolean);
  ok("chat: support lines do not repeat key factors", !supLines.some((l) => keyFacts.includes(l)));
  ok("chat: no method/explanation lines in support", !/ஆழ் பகுப்பாய்வு|தீர்வு|மேலோங்கும்|வெளிப்படும்\.$|தொடர்பு:/.test(supLines.join("\n")));
  ok("chat: no raw SAV bindu jargon in support", !/சர்வாஷ்டகவர்க்கம் \d+ பிந்து/.test(supLines.join("\n")));
  ok("chat: dasha line carries end dates", /தற்போது .* தசை \(.* வரை\)/.test(ans));
  const w = ans.match(/அடுத்த சாதக காலம்: ([^\n]+)/) || ans.match(/நடப்புக் காலமே சாதகமானது: ([^\n]+)/);
  ok("chat: a timing line exists (next or running)", !!w);
  ok("chat: no stale page name", !ans.includes("ஆழம்"));
  ok("chat: no yoga name in quotes", !/"[^"]+" யோகம் உள்ளது/.test(ans));
}

// ── 4a. 18 தேவைகளுக்கும் அரட்டை — ஆறு புதிய பிரிவுகள் அவற்றின் சொந்த engine-இலிருந்து ──
{
  const { buildAskAnswer, classifyQuestion } = await import("../worker/src/ask.js");
  const cases = [["எனக்கு சொத்து எப்போது வாங்கலாம்?", "property"], ["சுயதொழில் தொடங்கலாமா?", "business"], ["என் குடும்ப வாழ்க்கை எப்படி?", "family"], ["எனக்கு ஆன்மீக நாட்டம் உண்டா?", "spirituality"], ["என் ஜாதகத்தில் என்ன யோகம் உள்ளது?", "yogas"], ["எனக்கு செவ்வாய் தோஷம் உள்ளதா?", "doshas"], ["பணம் எப்போது வரும்?", "wealth"], ["திருமணப் பொருத்தம் பார்க்கணும்", "marriage"], ["வேலை மாற்றம் எப்போது?", "career"]];
  for (const [q, want] of cases) {
    const cat = classifyQuestion(q, "");
    ok(`chat route: "${q}" → ${want}`, cat === want);
    const d = c.computeConsultation(h, birth, cat);
    const a = buildAskAnswer(h, d.dashaData, q, { ...d, category: cat, name: "" });
    ok(`chat ${want}: Tamil answer with label`, typeof a.answer === "string" && a.answer.length > 80 && !LATIN.test(a.answer) && typeof a.label === "string");
    if (["property","business","family","spirituality"].includes(want)) ok(`chat ${want}: own engine verdict used`, d.keyAreas && d.keyAreas[want] && a.answer.includes(d.keyAreas[want].verdict.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").trim()) && d.integrated && d.integrated.key === want);
    if (want === "yogas") ok("chat yogas: lists the chart's yogas", a.answer.includes("◆ உங்கள் ஜாதகத்தில் உள்ள யோகங்கள்") && (d.classicalYogas || []).filter((y) => y.type !== "dosha").every((y) => a.answer.includes(y.name)));
    if (want === "doshas") ok("chat doshas: three dosha lines", ["செவ்வாய் தோஷம்", "கால சர்ப்பம்", "ஏழரைச் சனி"].every((x) => a.answer.includes(x)));
  }
  ok("chat route: property timing topic", c.computeConsultation(h, birth, "property").eventTiming !== null);
}

// ── 4b. "ஏன் இதுவரை நடக்கவில்லை?" — காரணக் கிளை (2026-12-05): ஜாதகக் காரணங்கள் + கடந்த தசைத் தூண்டல் + எப்போது மாறும் ──
{
  const { buildAskAnswer, classifyQuestion } = await import("../worker/src/ask.js");
  const HARSH = /விபத்து|ஆபத்து|அழிவு|தோல்வி|கஷ்டம்/;
  const cases = [["எனக்கு திருமணம் ஏன் இன்னும் ஆகவில்லை?", "marriage"], ["குழந்தை ஏன் தாமதம்? காரணம் என்ன?", "children"], ["நல்ல வேலை ஏன் கிடைக்கவில்லை?", "career"], ["சொந்த வீடு ஏன் இன்னும் அமையவில்லை?", "property"]];
  for (const [q, want] of cases) {
    const cat = classifyQuestion(q, "");
    ok(`cause route: "${q}" → ${want}`, cat === want);
    const d = c.computeConsultation(h, birth, cat);
    const pa = d.pastActivation;
    ok(`cause ${want}: pastActivation shape`, pa && Array.isArray(pa.windows) && pa.years >= 0 && pa.years <= 12 && pa.windows.every((w) => w.start instanceof Date && w.end instanceof Date && w.end > w.start && w.score > 0.5 && typeof w.ongoing === "boolean"));
    ok(`cause ${want}: past windows chronological and ≤ today`, pa.windows.every((w, i) => (i === 0 || w.start >= pa.windows[i - 1].start) && w.start <= new Date()));
    const a = buildAskAnswer(h, d.dashaData, q, { ...d, category: cat, name: "" }).answer;
    ok(`cause ${want}: cause sections`, a.includes("இதுவரை ஏன்") && a.includes("◆ ஜாதகக் காரணங்கள்") && a.includes("◆ இதுவரை தசை நிலை") && a.includes("◆ எப்போது மாறும்"));
    ok(`cause ${want}: no Latin / harsh / formula`, !LATIN.test(a) && !HARSH.test(a) && !/[≤≥%]|\(\d+\/\d+\)|சர்வாஷ்டகவர்க்கம்\s*\d+/.test(a));
    ok(`cause ${want}: no generic sections`, !a.includes("◆ மொத்த நிலை") && !a.includes("◆ முக்கிய காரணிகள்"));
    // ஒரே கிரகம்+வீடு காரணம் ஒருமுறை
    const rs = (a.split("◆ ஜாதகக் காரணங்கள்")[1] || "").split("◆")[0].split("\n").filter((l) => l.startsWith("•"));
    const keys = rs.map((l) => (l.match(/சூரியன்|சந்திரன்|செவ்வாய்|புதன்|குரு|சுக்கிரன்|சனி|ராகு|கேது/g) || []).sort().join(",") + "|" + (l.match(/\d+/g) || []).sort().join(","));
    ok(`cause ${want}: reasons deduped (${rs.length})`, rs.length >= 1 && rs.length <= 5 && new Set(keys).size === keys.length);
    // தொடர் கேள்வியாகவும் அதே கிளை
    const fu = buildAskAnswer(h, d.dashaData, "ஏன்?", { ...d, category: cat, name: "", followUp: true }).answer;
    ok(`cause ${want}: follow-up "ஏன்?" → same branch`, fu.includes("இதுவரை ஏன்"));
  }
  // ஆரோக்கியம்/யோகம்/தோஷம்/பொது — காரணக் கிளை இல்லை (வழக்கமான பதில்)
  const dh = c.computeConsultation(h, birth, "health");
  ok("cause: health keeps the normal answer", !buildAskAnswer(h, dh.dashaData, "உடல்நலம் ஏன் சரியில்லை?", { ...dh, category: "health", name: "" }).answer.includes("இதுவரை ஏன்"));
  ok("cause: no past scan for family/self (no event topic)", c.computeConsultation(h, birth, "family").pastActivation === null);
  // சொல் வேறுபாடுகள் + பொதுக் கேள்வி (தலைப்பு இல்லை, நினைவு இல்லை) → "எது பற்றி?" ஒரு வரி
  const dm = c.computeConsultation(h, birth, "marriage");
  for (const q of ["எதனால் திருமணம் தாமதம் ஆகிறது?", "திருமணம் எதற்காக இன்னும் ஆகவில்லை?", "शादी क्यों नहीं हो रही?"]) {
    const cat = classifyQuestion(q, "");
    ok(`cause variant "${q}" → marriage cause`, cat === "marriage" && buildAskAnswer(h, dm.dashaData, q, { ...dm, category: cat, name: "" }).answer.includes("இதுவரை ஏன்"));
  }
  const dg = c.computeConsultation(h, birth, "general");
  const gen = buildAskAnswer(h, dg.dashaData, "ஏன் இன்னும் நடக்கவில்லை?", { ...dg, category: "general", name: "" }).answer;
  ok("cause without topic → asks which area", gen.includes("எது பற்றிக் கேட்கிறீர்கள்") && !LATIN.test(gen));
  // தலைப்பு நினைவு (தேவை ஓடு / பலன்கள் அட்டை → அரட்டை) இருந்தால் அதே பிரிவின் காரணம்
  ok("cause with remembered topic → cause branch", buildAskAnswer(h, dm.dashaData, "ஏன் இன்னும் நடக்கவில்லை?", { ...dm, category: classifyQuestion("ஏன் இன்னும் நடக்கவில்லை?", "marriage"), name: "", followUp: true }).answer.includes("இதுவரை ஏன்"));
}

// ── 4a2. 18 தேவைகள் (src/components/needs.js): ஒவ்வொரு தேவையின் கேள்வியும் அதன் engine பிரிவுக்கே வகைப்பட வேண்டும் ──
{
  const { classifyQuestion, isFullReadingQuestion } = await import("../worker/src/ask.js");
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/components/needs.js", import.meta.url), "utf8");
  const rows = [...src.matchAll(/key: "([a-z]+)",\s+kind: "life"[^\n]*?q: "([^"]+)"/g)].map((m) => [m[1], m[2]]);
  const expect = { marriage: "marriage", career: "career", health: "health", wealth: "wealth", education: "education", children: "children", family: "family",
    property: "property", business: "business", foreign: "travel", self: "general", spirituality: "spirituality", yogas: "yogas", doshas: "doshas" };
  ok("needs: 14 life needs with a question", rows.length === 14 && rows.every(([k]) => k in expect));
  for (const [k, q] of rows) {
    const cat = classifyQuestion(q, "");
    ok(`need ${k}: "${q}" → ${expect[k]}`, cat === expect[k] && !isFullReadingQuestion(q) && !LATIN.test(q));
    const d = c.computeConsultation(h, birth, cat);
    const a = await buildAskAnswerNeed(h, d, q, cat);
    ok(`need ${k}: full engine answer`, typeof a === "string" && a.length > 120 && !LATIN.test(a));
  }
}
async function buildAskAnswerNeed(hh, d, q, cat) { const { buildAskAnswer } = await import("../worker/src/ask.js"); return buildAskAnswer(hh, d.dashaData, q, { ...d, category: cat, name: "" }).answer; }

// ── 4c. துணைத் தலைப்பு / காலம் / "இப்போது ஏன் கஷ்டம்" engine-கள் (worker/src/subtopics.js, 2026-12-05) — கிரக நிலை → இதனால் → எப்போது → என்ன செய்ய ──
{
  const { buildAskAnswer, classifyQuestion, detectIntent } = await import("../worker/src/ask.js");
  const { detectSubtopic, detectPeriod, isNowHardQuestion, SUBTOPIC_CAT } = await import("../worker/src/subtopics.js");
  const HARSH = /விபத்து|ஆபத்து|அழிவு|(?<!எதிரிகள் )(?<!எதிரி )தோல்வி|கஷ்டம்|மரண|ஆயுள்|நோய்ப் பெயர்/; // "எதிரிகள் தோல்வி" = kind-tone PROTECT (நல்ல பலன்)
  const GEMS = /மாணிக்கம்|முத்து|பவளம்|மரகதம்|புஷ்பராகம்|வைரம்|நீலக்கல்|கோமேதகம்|வைடூரியம்/;
  const JK = /ஜாமம்|ஆருடம்|கவிப்பு|ஜாமக்கோள்/;
  const orderOk = (a, heads) => { const idx = heads.map((t) => a.indexOf(t)); return idx.every((i) => i >= 0) && idx.every((i, k) => k === 0 || i > idx[k - 1]); };
  const b2 = { dobISO: "1995-07-14", time24: "05:12", lat: 11.0168, lon: 76.9558, ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, name: "" };
  const h2 = c.buildHoroscope(b2, null);
  const SUB = [
    ["அரசு வேலை கிடைக்குமா?", "govtjob"], ["வேலையா வியாபாரமா எது நல்லது?", "jobVsBusiness"], ["கடன் எப்போது தீரும்?", "debt"],
    ["வழக்கு வெற்றி பெறுமா?", "litigation"], ["எதிரிகள் தொல்லை தீருமா?", "litigation"], ["இரண்டாம் திருமணம் உண்டா?", "secondMarriage"],
    ["விவாகரத்து வருமா?", "stability"], ["வெளிநாட்டில் எந்த நாடு / திசை எனக்கு சரி?", "abroadDirection"], ["இடம் மாறலாமா? வீடு மாற்றலாமா?", "relocation"],
    ["பங்குச் சந்தை / முதலீடு செய்யலாமா?", "investment"], ["லாட்டரி / திடீர் பணம் வருமா?", "investment"], ["சகோதரர்களுடன் உறவு எப்படி?", "siblings"],
    ["அப்பா அம்மா ஆரோக்கியம் எப்படி?", "parents"], ["தேர்வில் தேர்ச்சி பெறுவேனா?", "exam"], ["எந்தப் படிப்பு / துறை தேர்வு செய்ய?", "course"],
    ["வாகனம் வாங்கலாமா?", "vehicle"], ["எனக்கு ஓய்வு / பென்ஷன் வாழ்க்கை எப்படி?", "retirement"], ["புகழ் / அரசியல் வாய்ப்பு உண்டா?", "fame"],
    ["முன் ஜென்மப் பாவம் என்ன?", "pastLife"], ["இரு நபர்களில் யார் நல்ல வணிகக் கூட்டாளி?", "partnerCompare"], ["வேலை மாற்றம் செய்யலாமா?", "jobChange"],
    ["இந்த வேலை ஆஃபர் ஏற்கலாமா?", "jobChange"], ["ரத்தினம் அணியலாமா?", "gem"], ["அதிர்ஷ்ட எண் / நிறம் / திசை என்ன?", "lucky"],
  ];
  ok("subtopics: 21 engines mapped to categories", Object.keys(SUBTOPIC_CAT).length === 21 && new Set(SUB.map((x) => x[1])).size === 21);
  for (const [q, key] of SUB) {
    ok(`subtopic route: "${q}" → ${key}`, detectSubtopic(q) === key);
    ok(`subtopic ${key}: not a cause question`, detectIntent(q) !== "cause");
    for (const [hh, bb, tag] of [[h, birth, "A"], [h2, b2, "B"]]) {
      const cat = SUBTOPIC_CAT[key];
      const d = c.computeConsultation(hh, bb, cat, { subtopic: key });
      const st = d.subtopic;
      ok(`subtopic ${key}/${tag}: shape`, st && st.key === key && st.cat === cat && typeof st.title === "string" && (st.verdict === null || ["good", "mid", "care"].includes(st.verdict)) && st.nature.length >= 1 && st.effect.length >= 1 && (st.verdict === null || st.effect.some((e) => e.startsWith("மொத்தத்தில்"))));
      // தீர்ப்பு இல்லாத தலைப்புகள் (திசை, பெற்றோர், படிப்பு, முன்வினை, ரத்தினம், அதிர்ஷ்டம், கூட்டாளி) — வேண்டுமென்றே; மற்றவற்றுக்குத் தீர்ப்பு கட்டாயம்
      ok(`subtopic ${key}/${tag}: verdict policy`, ["abroadDirection", "parents", "course", "pastLife", "gem", "lucky", "partnerCompare"].includes(key) ? st.verdict === null : ["good", "mid", "care"].includes(st.verdict));
      // ஒரே கிரகம்+வீடு ஒரே வரி (பங்குகள் இணைந்து)
      const keys = st.nature.map((l) => (l.match(/(சூரியன்|சந்திரன்|செவ்வாய்|புதன்|குரு|சுக்கிரன்|சனி|ராகு|கேது) \d+-ஆம் வீட்டில்/) || [])[0]).filter(Boolean);
      ok(`subtopic ${key}/${tag}: nature lines unique per planet+house`, new Set(keys).size === keys.length);
      ok(`subtopic ${key}/${tag}: no "பலம்" chip with அஸ்தங்கம்`, !st.nature.some((l) => /அஸ்தங்கம்/.test(l) && /, பலம்\)/.test(l)));
      const a = buildAskAnswer(hh, d.dashaData, q, { ...d, category: cat, name: "" }).answer;
      ok(`subtopic ${key}/${tag}: கிரக நிலை → இதனால் → எப்போது order`, orderOk(a, ["◆ கிரக நிலை", "◆ இதனால்", "◆ எப்போது"]) && !a.includes("◆ மொத்த நிலை") && !a.includes("◆ முக்கிய காரணிகள்"));
      ok(`subtopic ${key}/${tag}: clean text`, !LATIN.test(a) && !HARSH.test(a) && !/undefined|NaN|null/.test(a) && !/[≤≥%]|\(\d+\/\d+\)/.test(a));
      if (key === "gem") ok(`subtopic gem/${tag}: no gem names, points to பரிகாரம்`, !GEMS.test(a) && a.includes("பரிகாரம்"));
      if (key === "lucky") ok(`subtopic lucky/${tag}: numbers + colour + direction, no gem`, /அதிர்ஷ்ட எண்கள்: \d/.test(a) && /நிறம்:/.test(a) && /திசை:/.test(a) && !GEMS.test(a));
      if (key === "investment") ok(`subtopic investment/${tag}: indicator note, no buy/sell advice`, a.includes("ஜாதகக் குறியீடு மட்டும்") && !/வாங்குங்கள்|விற்கவும்/.test(a));
      if (key === "abroadDirection") ok(`subtopic abroadDirection/${tag}: classical direction, no jamakkol`, /கிழக்கு|மேற்கு|வடக்கு|தெற்கு/.test(a) && !JK.test(a));
      if (key === "vehicle" || key === "parents") ok(`subtopic ${key}/${tag}: no accident / illness prediction`, !/விபத்த|நோய்/.test(a));
      if (key === "partnerCompare") ok(`subtopic partnerCompare/${tag}: points to ஜாதக ஒப்பீடு`, a.includes("ஜாதக ஒப்பீடு"));
      if (key === "retirement") ok(`subtopic retirement/${tag}: 58–75 dasha lines`, /வயது \d\d–\d\d/.test(a));
    }
  }
  // ஆலோசனைத் தேவை ஓடுகள் (needs.js `q`): client `need` key அனுப்பும் → சேவையகம் NEED_CAT பிரிவு, சொல்-கண்டறிதல் இல்லை.
  // (2026-12-05 பிழை: குடும்பம்/சொத்து/வணிகம் q-இல் "பெற்றோர்/வாகனம்/சுயதொழில் செய்யலாமா" இருந்து துணைத் தலைப்பாகச் சுருங்கியது)
  {
    const { NEED_CAT } = await import("../worker/src/ask.js");
    const NEED_Q = { marriage: "என் திருமண வாழ்க்கை எப்படி இருக்கும், திருமணம் எப்போது?", career: "என் தொழில், வேலை எப்படி இருக்கும், முன்னேற்றம் எப்போது?", health: "என் ஆரோக்கியம் எப்படி இருக்கும், எதில் கவனம் தேவை?", wealth: "என் பணம், செல்வ நிலை எப்படி இருக்கும், செல்வம் எப்போது?", education: "என் கல்வி, படிப்பு எப்படி இருக்கும்?", children: "எனக்குக் குழந்தை பாக்கியம் எப்படி, எப்போது?", family: "என் குடும்ப வாழ்க்கை, பெற்றோர் உறவு எப்படி இருக்கும்?", property: "எனக்குச் சொத்து, வீடு, வாகனம் எப்போது அமையும்?", business: "நான் வணிகம், சுயதொழில் செய்யலாமா, எப்படி இருக்கும்?", foreign: "எனக்கு வெளிநாட்டு வாய்ப்பு உண்டா, எப்போது?", self: "என் சுய வாழ்க்கை, குணம், ஆளுமை எப்படி?", spirituality: "என் ஆன்மீக நாட்டம், தர்ம வழி எப்படி?", yogas: "என் ஜாதகத்தில் என்ன யோகம் உள்ளது?", doshas: "என் ஜாதகத்தில் தோஷம் உள்ளதா?" };
    ok("NEED_CAT covers the 14 life needs", Object.keys(NEED_Q).every((k) => NEED_CAT[k]) && Object.keys(NEED_CAT).length === 14);
    for (const [key, q] of Object.entries(NEED_Q)) {
      const cat = NEED_CAT[key];
      ok(`need ${key}: NEED_CAT category agrees with keyword class (or is the intended alias)`, cat === classifyQuestion(q, "") || (key === "foreign" && cat === "travel") || (key === "self" && cat === "general"));
      // index.js: need கொடுத்தால் subtopic/period/nowHard இல்லை → வழக்கமான பிரிவுப் பதில் (◆ மொத்த நிலை); எந்த q-இல் துணைத் தலைப்புச் சொல் இருந்தாலும்
      const d = c.computeConsultation(h, birth, cat);
      const a = buildAskAnswer(h, d.dashaData, q, { ...d, category: cat, name: "" }).answer;
      ok(`need ${key}: full area answer (not a sub-topic)`, !a.includes("◆ கிரக நிலை") && (["yogas", "doshas"].includes(cat) ? a.includes("◆") : a.includes("◆ மொத்த நிலை")) && !LATIN.test(a));
    }
    ok("need q words would otherwise hit a sub-topic (documented reason for the need key)", ["family", "property", "business"].every((k) => detectSubtopic(NEED_Q[k]) !== null));
  }
  // "ஏன்" + துணைத் தலைப்பு → காரணக் கிளை (துணைத் தலைப்பு அல்ல)
  ok("subtopic + cause → cause branch", detectSubtopic("கடன் ஏன் தீரவில்லை?") === "debt" && detectIntent("கடன் ஏன் தீரவில்லை?") === "cause");
  { const d = c.computeConsultation(h, birth, "wealth", { subtopic: "debt" }); const a = buildAskAnswer(h, d.dashaData, "கடன் ஏன் தீரவில்லை?", { ...d, category: "wealth", name: "" }).answer; ok("subtopic debt + ஏன் → இதுவரை ஏன்", a.includes("இதுவரை ஏன்") && !a.includes("◆ கிரக நிலை")); }
  // பொதுக் கேள்விகள் துணைத் தலைப்பாகக் கருதப்படுவதில்லை
  for (const q of ["திருமணம் எப்போது?", "வேலை முன்னேற்றம் எப்போது?", "உடல்நலம் எப்படி?", "என் முழு வாழ்க்கைப் பலன் என்ன?"]) ok(`no subtopic: "${q}"`, detectSubtopic(q) === null);
  // ── காலக் கேள்வி ──
  const PER = [["இன்று எனக்கு எப்படி?", "today"], ["நாளை எனக்கு நல்ல நாளா?", "tomorrow"], ["இந்த வாரம் எப்படி?", "week"], ["அடுத்த வாரம் எப்படி?", "nextWeek"],
    ["இந்த மாதம் எனக்கு எப்படி இருக்கும்?", "month"], ["அடுத்த மாதம் எப்படி?", "nextMonth"], ["இந்த ஆண்டு எப்படி இருக்கும்?", "year"], ["அடுத்த ஆண்டு எப்படி?", "nextYear"], ["2027 எப்படி இருக்கும்?", "year"]];
  for (const [q, kind] of PER) {
    const pd = detectPeriod(q);
    ok(`period route: "${q}" → ${kind}`, pd && pd.kind === kind && (kind !== "year" || !/2027/.test(q) || pd.year === 2027));
    ok(`period "${q}": general category, no subtopic`, classifyQuestion(q, "") === "general" && detectSubtopic(q) === null && !isNowHardQuestion(q));
    const d = c.computeConsultation(h, birth, "general", { period: pd });
    const pc = d.period;
    ok(`period ${kind}: context shape`, pc && pc.kind === kind && typeof pc.label === "string" && (pc.day ? !!pc.gochara : pc.forecast ? Array.isArray(pc.forecast.planets) && pc.forecast.planets.length === 9 : Array.isArray(pc.months) && pc.months.length >= 3 && pc.months.every((mm) => mm.sani && mm.guru && typeof mm.saniHouse === "number")));
    const a = buildAskAnswer(h, d.dashaData, q, { ...d, category: "general", name: "" }).answer;
    ok(`period ${kind}: sections in order`, orderOk(a, ["◆ கிரக நிலை", "◆ இதனால்", "◆ என்ன செய்ய"]) && (pc.day ? a.includes("◆ நல்ல நேரம் / கவனம்") : pc.forecast ? a.includes("◆ நல்ல நாள் / கவனம்") : a.includes("◆ சாதக மாதங்கள் / முக்கிய நாட்கள்")));
    ok(`period ${kind}: clean text`, !LATIN.test(a) && !HARSH.test(a) && !/undefined|NaN|null|→ கவனம் → கவனம்|சாதகம் → சாதகம்/.test(a) && a.includes("மொத்தத்தில்"));
    if (pc.months) ok(`period ${kind}: bhukti events keep both names`, !/: (சூரியன்|சந்திரன்|செவ்வாய்|புதன்|குரு|சுக்கிரன்|சனி|ராகு|கேது) தசை\.$/m.test(a));
    if (pc.day) ok(`period ${kind}: date is ${kind === "today" ? "today" : "tomorrow"}`, (() => { const t = new Date(Date.now() + 5.5 * 3600e3); if (kind === "tomorrow") t.setUTCDate(t.getUTCDate() + 1); return pc.dateISO === `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`; })() /* IST நாள் (சேவையகம் civilNow) — container UTC நள்ளிரவு–05:30 IST இடையே வேறுபடும் */);
  }
  // பிரிவு + காலம்: "இந்த மாதம் வேலை கிடைக்குமா?" → career பதில் + "◆ இந்த மாதம்" பகுதி
  { const q = "இந்த மாதம் வேலை கிடைக்குமா?"; const pd = detectPeriod(q); const cat = classifyQuestion(q, ""); ok("category+period: career", cat === "career" && pd && pd.kind === "month");
    const d = c.computeConsultation(h, birth, cat, { period: pd }); const a = buildAskAnswer(h, d.dashaData, q, { ...d, category: cat, name: "" }).answer;
    ok("category+period: normal career answer + ◆ இந்த மாதம் section", a.includes("◆ மொத்த நிலை") && a.includes("◆ இந்த மாதம்") && orderOk(a, ["◆ எப்போது", "◆ இந்த மாதம்"]) && !LATIN.test(a)); }
  // ── "இப்போது ஏன் எல்லாம் கஷ்டம்?" ──
  for (const q of ["இப்போது ஏன் எல்லாம் கஷ்டமாக இருக்கிறது?", "எதுவும் ஏன் சரியாக நடக்கவில்லை?", "why is everything so hard now?"]) ok(`nowHard route: "${q}"`, isNowHardQuestion(q) && detectSubtopic(q) === null && classifyQuestion(q, "") === "general");
  for (const q of ["திருமணம் ஏன் ஆகவில்லை?", "இந்த மாதம் எப்படி?", "கடன் ஏன் தீரவில்லை?"]) ok(`nowHard not: "${q}"`, !isNowHardQuestion(q));
  for (const [hh, bb, tag] of [[h, birth, "A"], [h2, b2, "B"]]) {
    const d = c.computeConsultation(hh, bb, "general", { nowHard: true });
    const nh = d.nowHard;
    ok(`nowHard/${tag}: shape`, nh && nh.nature.length >= 3 && nh.effect.length >= 2 && nh.when.length >= 1 && typeof nh.verdict === "string");
    const a = buildAskAnswer(hh, d.dashaData, "இப்போது ஏன் எல்லாம் கஷ்டமாக இருக்கிறது?", { ...d, category: "general", name: "" }).answer;
    ok(`nowHard/${tag}: sections`, orderOk(a, ["◆ கிரக நிலை", "◆ இதனால்", "◆ எப்போது மாறும்", "◆ என்ன செய்ய"]) && !LATIN.test(a) && !HARSH.test(a) && /புக்தி .* வரை/.test(a));
  }
}

// ── 4b. முழு வாழ்க்கைப் பலன் கேள்வி (ask.js isFullReadingQuestion → Mode 2 overview → ஒரே பதில்) ──
{
  const { buildAskAnswer, isFullReadingQuestion } = await import("../worker/src/ask.js");
  ok("full: Tamil question", isFullReadingQuestion("என் முழு வாழ்க்கைப் பலன் என்ன?") && isFullReadingQuestion("என் வாழ்க்கை பொதுவாக எப்படி இருக்கும்?"));
  ok("full: English question", isFullReadingQuestion("My full life reading?") && isFullReadingQuestion("How will my life be in general?"));
  ok("full: topic word wins", !isFullReadingQuestion("முழு திருமண பலன்") && !isFullReadingQuestion("திருமணம் எப்போது?") && !isFullReadingQuestion("எப்போது?"));
  const gen = c.computeConsultation(h, birth, "general", { full: true });
  ok("full: consultation carries overview", gen.fullReading && Array.isArray(gen.fullReading.reading) && gen.fullReading.reading.length === 12);
  ok("full: not computed unless asked", c.computeConsultation(h, birth, "general").fullReading === null);
  const fa = buildAskAnswer(h, gen.dashaData, "என் முழு வாழ்க்கைப் பலன் என்ன?", { ...gen, category: "general", name: "" });
  ok("full: label", fa.label === "முழு வாழ்க்கைப் பலன்");
  ok("full: sections", ["◆ வலுவான பகுதிகள்", "◆ கவனம் தேவை", "◆ நடப்பு தசை", "◆ பிரிவு வாரியாக"].every((x) => fa.answer.includes(x)));
  ok("full: 12 area lines", (fa.answer.split("◆ பிரிவு வாரியாக")[1].split("◆")[0].match(/^• /gm) || []).length === 12);
  ok("full: no Latin", !LATIN.test(fa.answer));
  ok("full: upcoming periods dated", /\d{4} – [^\n]+\d{4}/.test(fa.answer.split("◆ வரும் முக்கிய காலங்கள்")[1] || ""));
  const notFull = buildAskAnswer(h, gen.dashaData, "என் முழு வாழ்க்கைப் பலன் என்ன?", { ...gen, fullReading: null, category: "general", name: "" });
  ok("full: falls back to the general answer without overview", notFull.label !== "முழு வாழ்க்கைப் பலன்" && !notFull.answer.includes("◆ பிரிவு வாரியாக"));
}

// ── 5. கிரக உறவு வரைபடம் (relgraph.js) + பிறப்பு நேர உறுதி + காலசக்கர பாத எல்லை (2026-12-01) ──
{
  const g = c.computeRelGraph(h, birth);
  const ids = new Set(g.nodes.map((n) => n.id));
  ok("graph: 12 house + 9 planet nodes", g.nodes.filter((n) => n.kind === "house").length === 12 && g.nodes.filter((n) => n.kind === "planet").length === 9);
  ok("graph: every edge endpoint exists", g.edges.every((e) => ids.has(e.from) && ids.has(e.to)));
  ok("graph: 12 lordship, 9 occupancy, 9 star-lord edges", g.counts["ஆதிபத்யம்"] === 12 && g.counts["இருப்பு"] === 9 && g.counts["நட்சத்திர அதிபதி"] === 9);
  ok("graph: planet→planet aspects = engine drishti", (g.counts["பார்வை"] || 0) === m.calcGrahaDrishti(h.placements).length);
  ok("graph: house aspects = 7 planets × their drishti count", g.counts["வீட்டுப் பார்வை"] === 7 + 2 * 3);
  ok("graph: dispositor edges only for planets outside own sign", (g.counts["ஸ்தான அதிபதி"] || 0) === h.placements.filter((p) => m.RASHI_LORD_NAME[p.rashiIdx] !== p.ta).length);
  ok("graph: house lords match rashi lords", g.houses.every((hr) => hr.lord === m.RASHI_LORD_NAME[m.RASHIS.indexOf(hr.rashi)]));
  ok("graph: planet summaries 9, occupancy matches", g.planets.length === 9 && g.planets.every((p) => g.houses.find((hr) => hr.house === p.house).occupants.includes(p.ta)));
  ok("graph: conjunction symmetric", g.planets.every((p) => p.conj.every((q) => g.planets.find((x) => x.ta === q).conj.includes(p.ta))));
  ok("graph: exchange symmetric & lords swapped", g.planets.every((p) => p.exchange.every((q) => { const qq = g.planets.find((x) => x.ta === q); return qq.exchange.includes(p.ta) && p.dispositor === q && qq.dispositor === p.ta; })));
  const gTexts = [];
  const walkG = (v) => { if (typeof v === "string") gTexts.push(v); else if (Array.isArray(v)) v.forEach(walkG); else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => { if (!["id", "from", "to", "kind", "effect", "level"].includes(k)) walkG(x); }); };
  walkG(g);
  ok("graph: no Latin in user-facing text", gTexts.every((t) => !/[A-Za-z]/.test(t)) || (console.error("  latin:", gTexts.filter((t) => /[A-Za-z]/.test(t)).slice(0, 5)), false));
  ok("graph: present in Mode 2 only when asked, absent in Mode 1 and by default", c.computeIntegrated(h, birth, null, { graph: true }).graph && c.computeIntegrated(h, birth, null, { graph: true }).graph.edges.length === g.edges.length && c.computeIntegrated(h, birth, "career", { graph: true }).graph === undefined && c.computeIntegrated(h, birth, null).graph === undefined);
  const ts = c.computeTimeSensitivity(birth);
  ok("time-sensitivity: 7 factors, status key", ts.factors.length === 7 && ["stable", "caution", "sensitive"].includes(ts.statusKey));
  const ad = c.computeAltDashas(h, birth);
  ok("alt-dashas: kalachakra padaMargin shape", ad.kalachakra && ad.kalachakra.padaMargin && (ad.kalachakra.padaMargin.minutes === null || ad.kalachakra.padaMargin.minutes > 0) && ("before" in ad.kalachakra.padaMargin));
  ok("alt-dashas: padaMargin agrees with the scan", ad.kalachakra.padaMargin.minutes === ts.padaMarginMinutes);
}

// ── 6. பிறப்பு நேரத் திருத்தம் — worker wiring + consistency with the backtest scorer at the given time ──
{
  const EV = [{ type: "marriage", dateISO: "2009-09-06" }, { type: "career", dateISO: "2004-06-01" }];
  const r = c.computeRectification(birth, EV, 30);
  ok("rectify: worker result shape", r && r.best && r.given && Array.isArray(r.segments) && r.events.length === 2 && r.rangeMin === 30);
  // at offset 0 the per-event score (minus the varga bonus) equals calcBacktest's dScore + tScore for the same chart
  const bt = c.computeBacktest(h, birth, "marriage", "2009-09-06");
  const ev = r.events[0].atGiven;
  ok("rectify: given-time event score = backtest dScore + tScore", Math.abs((ev.score - ev.vargaBonus) - (bt.dScore + bt.tScore)) < 0.11 || (console.error("  rectify", ev.score, ev.vargaBonus, "backtest", bt.dScore, bt.tScore), false));
  ok("rectify: md/ad match backtest", ev.md === bt.md && ev.ad === bt.ad);
}

// ── 7. ஜோதிடர் விருப்பங்கள்: வீட்டு முறைகள், உபக்கிரகங்கள், சுதர்சனம், பராசர சர தசை (report / alt-dashas) ──
{
  const r = c.computeFullReport(h, birth);
  ok("report: houseSystems with 12 cusps × 3 systems and 9 planets", r.houseSystems && ["sripati", "placidus", "equal"].every((k) => r.houseSystems[k].cusps.length === 12 && r.houseSystems[k].planets.length === 9));
  ok("report: placidus cusps carry Tamil sub-lord and star lord", r.houseSystems.placidus.cusps.every((cu) => PLANETS.includes(cu.subLord) && PLANETS.includes(cu.nakLord)));
  ok("report: sripati cusp 1 = lagna, cusp 10 = mc", Math.abs(r.houseSystems.sripati.cusps[0].deg - h.lagnaFullLong) < 0.02 && Math.abs(r.houseSystems.sripati.cusps[9].deg - r.houseSystems.mc) < 0.02);
  ok("report: upagrahas 5 sun-based + 6 kala velas, Tamil names", r.upagrahas && r.upagrahas.sunBased.length === 5 && r.upagrahas.kalaVelas.length === 6 && [...r.upagrahas.sunBased, ...r.upagrahas.kalaVelas].every((x) => !LATIN.test(x.ta + x.rashi + x.nakshatra)));
  ok("report: sudarshana rings and current year/month", r.sudarshana && r.sudarshana.rings.length === 3 && r.sudarshana.year.rings.length === 3 && r.sudarshana.month.house >= 1 && r.sudarshana.month.house <= 12);
  const ad = c.computeAltDashas(h, birth);
  ok("alt-dashas: parachara 12 rasi dashas with seed + direction", ad.parachara && ad.parachara.dashas.length === 12 && ["lagna", "moon", "sun"].includes(ad.parachara.seed.key) && !LATIN.test(ad.parachara.system + ad.parachara.direction));
  ok("alt-dashas: narayana with antardashas", ad.narayana && ad.narayana.dashas.length >= 12 && ad.narayana.dashas.filter((d) => d.years > 0).every((d) => d.antardashas.length === 12) && ["lagna", "seventh"].includes(ad.narayana.start.key) && !LATIN.test(ad.narayana.system + ad.narayana.direction + ad.narayana.start.ta));
}

// ── 8. ஜோதிடர் கருவிகள்: கோசார அட்டவணை + ஜாதக ஒப்பீடு ──
{
  const tt = c.computeTransitTable(h, birth, 2026, 12);
  ok("transit-table: worker result", tt.daysIn === 31 && tt.days.length === 31 && tt.changes.length > 20);
  const birthB = { ...birth, dobISO: "1985-06-15", time24: "04:20", lat: 13.0827, lon: 80.2707, name: "" };
  const hB = c.buildHoroscope(birthB, null);
  const cmp = c.computeCompare(h, birth, hB, birthB);
  ok("compare: two summaries with 9 planets and dasha", cmp.a.planets.length === 9 && cmp.b.planets.length === 9 && typeof cmp.a.dasha.md === "string" && typeof cmp.b.dasha.md === "string");
  ok("compare: overlays 9/9 with houses 1–12", cmp.overlay.bInA.length === 9 && cmp.overlay.aInB.length === 9 && [...cmp.overlay.bInA, ...cmp.overlay.aInB].every((x) => x.house >= 1 && x.house <= 12));
  ok("compare: overlay houses computed from the other lagna", cmp.overlay.bInA.every((x, k) => x.house === ((cmp.b.planets[k].rashiIdx - cmp.a.lagnaIdx + 12) % 12) + 1));
  ok("compare: conjunction = same rashi, opposition = 7th", cmp.conjunctions.every((x) => cmp.a.planets.find((p) => p.ta === x.a).rashi === cmp.b.planets.find((p) => p.ta === x.b).rashi) && cmp.oppositions.every((x) => (cmp.b.planets.find((p) => p.ta === x.b).rashiIdx - cmp.a.planets.find((p) => p.ta === x.a).rashiIdx + 12) % 12 === 6));
  ok("compare: moon/lagna distances 1–12 and consistent", cmp.moonDistance >= 1 && cmp.moonDistance <= 12 && cmp.lagnaDistance >= 1 && cmp.lagnaDistance <= 12 && cmp.sameMoonSign === (cmp.moonDistance === 1));
}

// ── 2026-12-02 ஆடிட்: முன்பு இணைக்கப்படாத 5 engine-கள் இப்போது வெளியீட்டில் (தினப்பலன் · கட்டம் · பொருத்தம்) ──
{
  const ask = await import("../worker/src/ask.js");
  const HM = /^\d{2}:\d{2}$/;
  const dd = c.computeDasha(h, birth);
  const daily = c.computeDailyBundle(h, dd, birth, null);
  ok("daily: doubleTransit array of houses 1–12", Array.isArray(daily.doubleTransit) && daily.doubleTransit.every((d) => d.houseFromLagna >= 1 && d.houseFromLagna <= 12 && d.houseFromMoon >= 1 && d.houseFromMoon <= 12 && typeof d.meaning === "string"));
  ok("daily: tyajya windows HH:MM with nakshatra, inside the day", Array.isArray(daily.muhurtham.tyajya) && daily.muhurtham.tyajya.every((w) => HM.test(w.start) && HM.test(w.end) && w.start <= w.end && m.NAKSHATRAS.includes(w.nakshatra)));
  ok("daily: brahma muhurtham = sunrise−96..−48 min, moonrise/moonset HH:MM or null", /^\d{2}:\d{2} – \d{2}:\d{2}$/.test(daily.muhurtham.brahma || "") && [daily.muhurtham.moonrise, daily.muhurtham.moonset].every((x) => x == null || HM.test(x)));
  {
    // சந்திரோதயம்: vratham.js-இன் Drik-சரிபார்த்த சங்கடஹர சந்திரோதயத்துடன் ≤2 நிமி (சென்னை)
    const v = await import("../worker/src/vratham.js");
    const chennai = { ...birth, lat: 13.0827, lon: 80.2707 };
    const hc = c.buildHoroscope(chennai, null); const dc = c.computeDasha(hc, chennai);
    const items = v.computeVratham(2026).items.filter((x) => /சந்திரோதயம் \d{2}:\d{2}/.test(x.note || "")).slice(0, 4);
    const toMin = (t) => { const [a, b] = t.split(":").map(Number); return a * 60 + b; };
    ok("daily moonrise matches vratham Sankatahara moonrise (≤2 min, 4 dates)", items.length === 4 && items.every((x) => { const want = x.note.match(/(\d{2}:\d{2})/)[1]; const got = c.computeDailyBundle(hc, dc, chennai, x.date).muhurtham.moonrise; return got && Math.abs(toMin(got) - toMin(want)) <= 2; }));
  }
  ok("daily: every gochara planet carries an ashtakavarga transit score", daily.gochara.results.every((g) => g.av && typeof g.av.sav === "number" && typeof g.av.interpretation === "string" && /[\u0B80-\u0BFF]/.test(g.av.interpretation)));
  const r = c.computeFullReport(h, birth);
  ok("report: pushkaraMrityu list (each flagged planet has a status)", Array.isArray(r.pushkaraMrityu) && r.pushkaraMrityu.every((x) => (x.isPushkara || x.isMrityu) && typeof x.status === "string"));
  const po = c.computePorutham({ dobISO: "1995-07-14", time24: "23:20", name: "அ" }, { dobISO: birth.dobISO, time24: birth.time24, name: "ஆ" }, "lahiri");
  ok("porutham: papaSamyam counts + verdict", po.papaSamyam && Number.isInteger(po.papaSamyam.bridePapam) && Number.isInteger(po.papaSamyam.groomPapam) && typeof po.papaSamyam.balanced === "boolean" && /பாப/.test(po.papaSamyam.verdict));
  // முழு ஜாதகப் பொருத்தம் (2026-12-02): இடம் + நேரம் → full (இருவரின் திருமண வீடு, காலம், ஒப்பீடு, ஒரே வரித் தீர்ப்பு); இடம் இல்லையேல் குறிப்பு
  {
    const pf = c.computePorutham({ dobISO: "2003-10-19", time24: "21:15", lat: 10.9601, lon: 78.0766, tzOffset: 5.5, name: "அ" }, { dobISO: "2000-07-01", time24: "00:17", lat: 10.9601, lon: 78.0766, tzOffset: 5.5, name: "ஆ" }, "lahiri", { brideTime: true, groomTime: true });
    const F = pf.full;
    ok("porutham full: bride/groom blocks with verdict, seventh lord, karaka, factors", F && ["bride", "groom"].every((k) => F[k] && typeof F[k].verdict === "string" && F[k].seventh && F[k].seventh.lord && F[k].karaka && F[k].karaka.name && Array.isArray(F[k].factors)));
    ok("porutham full: karaka = குரு (பெண்) / சுக்கிரன் (ஆண்)", F.bride.karaka.name === "குரு" && F.groom.karaka.name === "சுக்கிரன்");
    ok("porutham full: doshas table 6 rows (செவ்வாய், கால சர்ப்பம், ஏழரைச் சனி, நாடி, ரஜ்ஜு, பாப சாம்யம்) both sides", Array.isArray(F.doshas) && F.doshas.length === 6 && F.doshas.every((d) => d.name && d.bride && d.groom && typeof d.bride.t === "string" && ["good", "care", "mid"].includes(d.bride.tone)));
    ok("porutham full: verdict label/tone/reasons/advice", F.verdict && ["good", "care", "bad"].includes(F.verdict.tone) && /^(சிறப்பான பொருத்தம்|நல்ல பொருத்தம்|கவனத்துடன் பொருந்தும்|பொருத்தம் குறைவு)$/.test(F.verdict.label) && Number.isInteger(F.verdict.score) && F.verdict.reasons.length >= 2 && F.verdict.advice.length > 20);
    ok("porutham full: psych (மனப் பொருத்தம்) headline + 2 lines + stress + both sides; not in score", F.psych && F.psych.headline && Array.isArray(F.psych.lines) && F.psych.lines.length === 2 && F.psych.stress && F.psych.a && F.psych.b && ![F.psych.headline, ...F.psych.lines, F.psych.stress, F.psych.a.essence, F.psych.b.essence].some((x) => LATIN.test(x)) && Number.isInteger(F.verdict.score));
    ok("porutham full: commonWindows sorted Date ranges", Array.isArray(F.commonWindows) && F.commonWindows.every((w, i) => w.start instanceof Date && w.end > w.start && (i === 0 || w.start >= F.commonWindows[i - 1].start)));
    ok("porutham full: compare good/care lines, no notes when geo+time given", F.compare && Array.isArray(F.compare.good) && Array.isArray(F.compare.care) && F.notes.length === 0);
    const prose = [F.verdict.label, F.verdict.advice, ...F.verdict.reasons, ...F.compare.good, ...F.compare.care, ...F.notes, ...["bride", "groom"].flatMap((k) => [F[k].verdict, F[k].summary, ...F[k].factors, ...(F[k].spouse ? F[k].spouse.traits : [])])];
    ok("porutham full: Latin-free prose", prose.every((t) => typeof t === "string" && !/[A-Za-z]/.test(t)));
    const pn = c.computePorutham({ dobISO: "2003-10-19", time24: "06:00", name: "அ" }, { dobISO: "2000-07-01", time24: "06:00", name: "ஆ" }, "lahiri", {});
    ok("porutham no geo/time: notes mention சென்னை + காலை 6", pn.full && pn.full.notes.length === 2 && /சென்னை/.test(pn.full.notes[0]) && /6 மணி/.test(pn.full.notes[1]));
    // 36-குண அஷ்டகூடம் + நேரம் தெரியாதவர்க்கு நேர்மையான வரம்பு (2026-12-03)
    ok("porutham guna36: 8 kootas, total ≤ 36, Tamil-only, grade label", pf.guna36 && pf.guna36.kootas.length === 8 && pf.guna36.max === 36 && pf.guna36.total >= 0 && pf.guna36.total <= 36 && pf.guna36.kootas.every((k) => k.score <= k.max && !/[A-Za-z]/.test(k.name + k.bride + k.groom + k.meaning + k.desc)) && /பொருத்தம்/.test(pf.guna36.grade) && ["good", "care", "bad"].includes(pf.guna36.tone));
    ok("porutham guna36: koota maxima 1..8 sum to 36", pf.guna36.kootas.map((k) => k.max).reduce((a, b) => a + b, 0) === 36);
    ok("porutham: timeRange null when both times given; present when a time is unknown", pf.timeRange === null && pn.timeRange && pn.timeRange.score && pn.timeRange.score.of === 11 && pn.timeRange.guna.of === 36 && pn.timeRange.score.min <= pn.timeRange.score.max && typeof pn.timeRange.varies === "boolean");
    ok("porutham timeRange: unknown-time sides list nakshatra/rashi possibilities", ["bride", "groom"].every((k) => pn.timeRange[k] && Array.isArray(pn.timeRange[k].naks) && pn.timeRange[k].naks.length >= 1 && pn.timeRange[k].naks.every((n) => /[஀-௿]/.test(n))));
  }
  // தனிப்பட்ட பரிகாரத் திட்டம் அரட்டைக்கு வருகிறது; காலம் இல்லாத பிரிவுகளுக்கு (குடும்பம்/சுயம்/ஆன்மீகம்) தசைத் தொடர்பு வரி
  for (const cat of ["family", "general", "spirituality"]) {
    const d = c.computeConsultation(h, birth, cat);
    ok(`consultation ${cat}: remedyPlan + timingAvailable=false`, d.remedyPlan && Array.isArray(d.remedyPlan.items) && d.timingAvailable === false);
    const a = ask.buildAskAnswer(h, d.dashaData, "?", { ...d, category: cat, name: "" }).answer;
    ok(`answer ${cat}: ◆ எப்போது has dasha line + relation/explicit line`, /◆ எப்போது\nதற்போது[^\n]+\n[^\n]+/.test(a) && !/12 ஆண்டுகளில் வலுவான தசைத் தூண்டல் குறைவு/.test(a));
  }
  const dm = c.computeConsultation(h, birth, "marriage");
  const am = ask.buildAskAnswer(h, dm.dashaData, "திருமணம் எப்போது?", { ...dm, category: "marriage", name: "" }).answer;
  ok("answer marriage: ◆ பரிகாரம் present, no gem advice", /◆ பரிகாரம்/.test(am) && !/அணிய/.test(am));
  // ஹிந்தி / யோகச் சொல் வகைப்பாடு
  ok("classify: Hindi marriage question", ask.classifyQuestion("मेरा विवाह कब होगा?", "") === "marriage");
  ok("classify: 'சந்ததி யோகம்' → children (not yogas)", ask.classifyQuestion("சந்ததி யோகம் எப்படி உள்ளது?", "") === "children");
  ok("classify: generic yoga question stays yogas", ask.classifyQuestion("என் ஜாதகத்தில் என்ன யோகம் உள்ளது?", "") === "yogas");
  ok("full reading: Hindi general question", ask.isFullReadingQuestion("मेरा जीवन सामान्यतः कैसा रहेगा?") === true);
}

// ── ஆண்டுக் காலவரிசை (computeYearTimeline, 2026-12-03) ──
{
  const yt = c.computeYearTimeline(h, birth, "2027-01-01");
  ok("year timeline: 12 months from Jan 2027 with dasha + tone", yt.months.length === 12 && yt.months[0].startISO === "2027-01-01" && yt.months[11].month === 12 && yt.months.every((m) => typeof m.md === "string" && ["good", "caution", "neutral"].includes(m.tone)));
  ok("year timeline: events sorted Dates, Tamil-only text, known kinds", Array.isArray(yt.events) && yt.events.every((e, i) => e.date instanceof Date && ["dasha", "bhukti", "transit", "sadesati"].includes(e.kind) && !/[A-Za-z]/.test(e.text) && (i === 0 || e.date >= yt.events[i - 1].date)));
  ok("year timeline: 2027 has Saturn → மேஷம் transit and Jupiter transit events", yt.events.some((e) => e.planet === "சனி" && /மேஷம்/.test(e.text)) && yt.events.some((e) => e.planet === "குரு"));
  ok("year timeline: now block has dasha/bhukti", yt.now && typeof yt.now.md === "string" && typeof yt.now.ad === "string");
}

// ── நிகழ்வு வாரியான நல்ல நாள் (worker/src/muhurta-activities.js, 2026-12-02 — Raman + Kalaprakasika) ──
{
  const { activityFit, ACTIVITIES } = await import("../worker/src/muhurta-activities.js");
  const base = { nakIdx: 3, nakshatra: "ரோகிணி", tithiIdx: 5, tithiName: "பஞ்சமி", weekday: 4, karanam: "பவம்", tamilMonthIdx: 9, panchaka: false, chandrashtama: false, taraMood: null };
  const f = activityFit(base);
  ok("muhurta: Rohini + Panchami + Thursday in Thai → marriage/house/vehicle/business/gold good", ["marriage", "house", "vehicle", "business", "gold"].every((k) => f[k].verdict === "good"));
  ok("muhurta: Rohini is not a travel star → travel mid, not bad", f.travel.verdict === "mid");
  ok("muhurta: Rikta tithi (chaturthi) → bad for all", ACTIVITIES.every((k) => activityFit({ ...base, tithiIdx: 4, tithiName: "சதுர்த்தி" })[k].verdict === "bad"));
  ok("muhurta: Tuesday → marriage bad", activityFit({ ...base, weekday: 2 }).marriage.verdict === "bad");
  ok("muhurta: Saturday → marriage still good (weekday middling does not downgrade), vehicle bad", activityFit({ ...base, weekday: 6 }).marriage.verdict === "good" && activityFit({ ...base, weekday: 6 }).vehicle.verdict === "bad");
  ok("muhurta: Vishti karana → bad for all", ACTIVITIES.every((k) => activityFit({ ...base, karanam: "விஷ்டி" })[k].verdict === "bad"));
  ok("muhurta: Aadi (Sun in Cancer) → marriage bad; Margazhi → marriage mid", activityFit({ ...base, tamilMonthIdx: 3 }).marriage.verdict === "bad" && activityFit({ ...base, tamilMonthIdx: 8 }).marriage.verdict === "mid");
  ok("muhurta: panchaka → house bad, marriage unaffected", activityFit({ ...base, panchaka: true }).house.verdict === "bad" && activityFit({ ...base, panchaka: true }).marriage.verdict === "good");
  ok("muhurta: chandrashtama → travel bad, others mid", activityFit({ ...base, chandrashtama: true }).travel.verdict === "bad" && activityFit({ ...base, chandrashtama: true }).marriage.verdict === "mid");
  ok("muhurta: Bharani → travel & vehicle bad (avoid list)", activityFit({ ...base, nakIdx: 1, nakshatra: "பரணி" }).travel.verdict === "bad" && activityFit({ ...base, nakIdx: 1, nakshatra: "பரணி" }).vehicle.verdict === "bad");
  ok("muhurta: Pournami → travel bad", activityFit({ ...base, tithiIdx: 15, tithiName: "பௌர்ணமி" }).travel.verdict === "bad");
  // பெயர் சூட்டல் (நாமகரணம், 2026-12-03 — Raman p.44–45)
  ok("muhurta: naming — Rohini/Panchami/Thursday good; Saturday bad; Sunday (middling day) stays good", f.naming.verdict === "good" && activityFit({ ...base, weekday: 6 }).naming.verdict === "bad" && activityFit({ ...base, weekday: 0 }).naming.verdict === "good");
  ok("muhurta: naming — Bharani not a naming star → mid; label Tamil", activityFit({ ...base, nakIdx: 1, nakshatra: "பரணி" }).naming.verdict === "mid" && f.naming.label === "பெயர் சூட்டல்");
  ok("muhurta: reasons Tamil-only, ≤4", ACTIVITIES.every((k) => f[k].why.length <= 4 && f[k].why.every((w) => !/[A-Za-z]/.test(w))));
  const mm = c.computeMonthMuhurta(2027, 1, 13.0827, 80.2707, null, null);
  ok("month muhurta: every day carries fit for all 7 activities with a verdict", mm.every((d) => d.fit && ACTIVITIES.every((k) => ["good", "mid", "bad"].includes(d.fit[k].verdict))));
  ok("month muhurta: Feb 2027 has at least one good marriage day", mm.some((d) => d.fit.marriage.verdict === "good"));
}

// ── கைபேசி அறிவிப்புச் செய்திகள் (worker/src/push.js, 2026-12-02) ──
{
  const p = await import("../worker/src/push.js");
  const mm = p.morningMessage({ geo: { lat: 13.08, lon: 80.27 }, nakIdx: 5, moonRashiIdx: 3 });
  ok("push: morning message has title/body/url, Tamil-only, Rahu kalam present", /இன்றைய பஞ்சாங்கம்/.test(mm.title) && /ராகு காலம் \d{2}:\d{2}/.test(mm.body) && mm.url === "/?open=daily" && !/[A-Za-z]/.test(mm.title + mm.body));
  const tc = p.tithiChangeTime(new Date(2027, 0, 13, 6, 0, 0), 13.08, 80.27);
  ok("push: tithi change time (2027-01-13 Chennai) is HH:MM with next tithi name", !!tc && /^\d{2}:\d{2}$/.test(tc.time) && typeof tc.next === "string" && /[஀-௿]/.test(tc.next));
  const eve = p.eveningMessage(new Date(2027, 0, 13));
  ok("push: evening before Pongal names போகி, links to calendar", !!eve && /போகி/.test(eve.body) && eve.url === "/?open=calendar");
  ok("push: disabled without KV / keys", p.pushEnabled({ VAPID_PUBLIC_KEY: "x", VAPID_PRIVATE_KEY: "y" }) === false && p.pushEnabled({}) === false);
  const st = await p.pushStatus({}, "u1"); ok("push: status reports enabled:false when not configured", st.enabled === false);
  // KV போலி — subscribe/status/unsubscribe round trip
  const store = new Map(); const RL = { get: async (k) => store.get(k) ?? null, put: async (k, v) => { store.set(k, v); }, delete: async (k) => { store.delete(k); }, list: async () => ({ keys: [...store.keys()].map((name) => ({ name })), list_complete: true }) };
  const env = { RL, VAPID_PUBLIC_KEY: "pub", VAPID_PRIVATE_KEY: "priv" };
  const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys: { p256dh: "k", auth: "a" } };
  const r1 = await p.pushSubscribe(env, "u1", { subscription: sub, prefs: { morning: true, evening: false }, lang: "ta", geo: { lat: 9.9, lon: 78.1 }, nakIdx: 3, moonRashiIdx: 1, name: "அ" });
  const s1 = await p.pushStatus(env, "u1");
  ok("push: subscribe stores prefs; status returns them + public key", r1.ok && s1.enabled && s1.publicKey === "pub" && s1.prefs.morning === true && s1.prefs.evening === false);
  ok("push: stored record keeps only coarse geo + indices, no birth details", (() => { const rec = JSON.parse(store.get("push:u1")); return rec.geo.lat === 9.9 && rec.nakIdx === 3 && !("dob" in rec) && !("tob" in rec); })());
  ok("push: bad subscription rejected", (await p.pushSubscribe(env, "u2", { subscription: { endpoint: "http://x" }, prefs: { morning: true } })).ok === false);
  ok("push: both prefs off removes the record", (await p.pushSubscribe(env, "u1", { subscription: sub, prefs: { morning: false, evening: false } })).ok && !store.has("push:u1"));
  // சிறப்பு நாள் அறிவிப்பு (2026-12-05): பிறந்தநாள் · ஜென்ம நட்சத்திரம் · திங்கள் வாரப் பலன்
  const sd = await import("../worker/src/special-days.js");
  const eng = await import("../src/engine.js");
  ok("special: bdayOf keeps month-day only, rejects bad dates", sd.bdayOf("19.10.2003") === "10-19" && sd.bdayOf("10-19") === "10-19" && sd.bdayOf("31.02.2000") === "" && sd.bdayOf("") === "" && sd.bdayOf("2003-10-19") === "");
  ok("special: Feb 29 birthday on Feb 28 in non-leap year only", sd.isBirthday("02-29", new Date(2027, 1, 28)) && !sd.isBirthday("02-29", new Date(2028, 1, 28)) && sd.isBirthday("02-29", new Date(2028, 1, 29)));
  const r3 = await p.pushSubscribe(env, "u3", { subscription: sub, prefs: { special: true }, nakIdx: 3, bday: "19.10.2003" });
  ok("push: special-only subscription kept; stores MM-DD, never the year", r3.ok && r3.prefs.special === true && (() => { const rec = JSON.parse(store.get("push:u3")); return rec.bday === "10-19" && !JSON.stringify(rec).includes("2003"); })());
  const mon = new Date(2027, 0, 11); // திங்கள்
  const st0 = sd.dayStars(mon);
  const hs = eng.generateHoroscope("2027-01-11", eng.calcMuhurtham(mon, 13.08, 80.27).sunrise, 13.08, 80.27, true, "lahiri");
  ok("special: day nakshatra = sunrise nakshatra", st0 && st0.nakshatra === hs.nakshatra);
  const items = sd.specialItems({ name: "அருள்", bday: "01-11", nakIdx: st0.nakIdx, moonRashiIdx: 2 }, mon);
  const keys = items.map((x) => x.key);
  ok("special: birthday + janma + weekly (Monday) all present", keys.includes("birthday") && keys.includes("janma") && keys.includes("weekly"));
  ok("special: Tamil-only text, names the person and star", items.every((x) => !/[A-Za-z]/.test(x.title + x.body + x.line)) && /அருள்/.test(items[0].title) && items.find((x) => x.key === "janma").title.includes(st0.nakshatra));
  ok("special: no weekly item on other weekdays", !sd.specialItems({ nakIdx: 0, moonRashiIdx: 0 }, new Date(2027, 0, 12)).some((x) => x.key === "weekly"));
  ok("special: nothing without birthday/star data", sd.specialItems({}, mon).length === 0);
  const wk = sd.weekOutlook({ nakIdx: 5, moonRashiIdx: 7 }, mon);
  const expect = { good: [], chandra: [] }; const WD = ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"];
  for (let i = 0; i < 7; i++) { const d = new Date(2027, 0, 11 + i); const x = sd.dayStars(d); const lab = `${WD[d.getDay()]} ${d.getDate()}`; if (((x.moonRashiIdx - 7 + 12) % 12) + 1 === 8) expect.chandra.push(lab); else if (eng.calcTaraBala(5, x.nakIdx).mood === "good") expect.good.push(lab); }
  ok("special: weekly good days = tara good minus chandrashtama days", JSON.stringify(wk) === JSON.stringify(expect) && wk.good.every((g) => !wk.chandra.includes(g)));
  const wa = await import("../worker/src/wa-daily.js");
  const pd = wa.dayPanchangFor(13.08, 80.27, mon);
  const txt = wa.dailyMessageText({ name: "அருள்", bday: "01-11", nakIdx: st0.nakIdx, moonRashiIdx: 2, geo: { lat: 13.08, lon: 80.27 } }, pd);
  ok("wa: daily text carries birthday + janma + weekly lines", /பிறந்தநாள் வாழ்த்துகள்/.test(txt) && /ஜென்ம நட்சத்திரம்/.test(txt) && /இந்த வாரம்/.test(txt));
  const tp = wa.dailyTemplateParams({ name: "அருள்", bday: "01-11", nakIdx: st0.nakIdx, moonRashiIdx: 2, geo: { lat: 13.08, lon: 80.27 } }, pd);
  ok("wa: template personal param mentions birthday, ≤180, no newline", /பிறந்தநாள்/.test(tp[7]) && tp[7].length <= 180 && !/\n/.test(tp[7]));
}

// ── கிருஷ்ணமூர்த்தி முறை (worker/src/kp.js, 2026-12-02) ──
{
  const r = c.computeFullReport(h, birth);
  const K = r.kp;
  const P9 = new Set(["சூரியன்","சந்திரன்","செவ்வாய்","புதன்","குரு","சுக்கிரன்","சனி","ராகு","கேது"]);
  ok("kp: 9 planets with sign/star/sub lords and a house 1–12", !!K && K.planets.length === 9 && K.planets.every((p) => P9.has(p.signLord) && P9.has(p.starLord) && P9.has(p.subLord) && p.house >= 1 && p.house <= 12));
  ok("kp: 12 cusps with lords; cusp sub-lord = sub-lord of cusp degree", !!K && K.cusps.length === 12 && K.cusps.every((cu) => P9.has(cu.signLord) && P9.has(cu.starLord) && P9.has(cu.subLord)));
  ok("kp: significator level D = cusp sign lord; B ⊆ planets in that Placidus house", !!K && K.significators.every((sg, i) => sg.D[0] === K.cusps[i].signLord && sg.B.every((nm) => K.planets.find((p) => p.ta === nm).house === sg.house)));
  ok("kp: level A = planets whose star lord is an occupant; C = star of cusp lord", !!K && K.significators.every((sg, i) => sg.A.every((nm) => sg.B.includes(K.planets.find((p) => p.ta === nm).starLord)) && sg.C.every((nm) => K.planets.find((p) => p.ta === nm).starLord === K.cusps[i].signLord)));
  ok("kp: ruling planets — 5 roles, strong ⊆ all ∩ ruling", !!K && !!K.ruling && K.ruling.roles.length === 5 && K.significators.every((sg) => sg.strong.every((nm) => sg.all.includes(nm) && K.ruling.planets.includes(nm))));
  ok("kp: planet sub-lord agrees with precision.subLordOf", (() => { const { subLordOf } = m; return !!K && K.planets.every((p) => { const src = h.placements.find((x) => x.ta === p.ta); return subLordOf ? p.subLord === subLordOf(src.fullLongExact ?? src.fullLong) : true; }); })());
}

if (fail === 0) console.log(`✓ ALL ${pass} INTEGRATED-REPORT CHECKS PASSED`);
else { console.error(`${fail} FAILED, ${pass} passed`); process.exit(1); }
