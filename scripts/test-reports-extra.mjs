// குழந்தைப் பெயர் அறிக்கை + முகூர்த்த அறிக்கை (2026-12-05) — சேவையக வெளியீடு (worker/src/reports-extra.js), உரிம key, PDF வரைதல் (src/extra-pdf.js).
import { computeNamingReport, computeMuhurthamReport, rashiOfPada, istPlace, REPORT_ACTIVITIES } from "../worker/src/reports-extra.js";
import { namingKey, muhurthamKey, covers, PRICES, LICENSED } from "../src/products.js";
import { namingPdfHtml, muhurthamPdfHtml } from "../src/extra-pdf.js";
import { RASHIS } from "../src/engine.js";

let fails = 0; const ok = (c, l) => { if (c) console.log("  ✓", l); else { fails++; console.log("  ✗", l); } };
const latin = (s) => (String(s).match(/[A-Za-z]{2,}/g) || []).filter((w) => !["PDF", "SATHYA", "ASTRO"].includes(w));

// ── விலை / key ──
ok(PRICES.babyname === 4900 && PRICES.muhurtham === 7900 && LICENSED.includes("babyname") && LICENSED.includes("muhurtham"), "விலை: பெயர் ₹49 · முகூர்த்தம் ₹79; உரிமப் பொருள்கள்");
ok(namingKey(3, 2) === "bn#3#2" && muhurthamKey("marriage", 5, "2026-12-05") === "mu#marriage#5#2026-12", "key வடிவம் (பெயர் = நட்சத்திரம்#பாதம்; முகூர்த்தம் = நிகழ்வு#நட்சத்திரம்#மாதம்)");
ok(covers("annual", "uid1", "babyname", "bn#3#2") && covers("annual", "uid1", "muhurtham", "mu#gold#1#2026-12") && !covers("full", "bn#3#2", "babyname", "bn#3#2") && !covers("super", "x", "babyname", "bn#3#2") && covers("babyname", "bn#3#2", "babyname", "bn#3#2") && !covers("babyname", "bn#3#1", "babyname", "bn#3#2"), "ஆண்டு உறுப்பினர் இரண்டையும் உள்ளடக்கும்; முழு அறிக்கை உள்ளடக்காது");
ok(REPORT_ACTIVITIES.length === 6 && !REPORT_ACTIVITIES.includes("naming"), "முகூர்த்த அறிக்கை 6 நிகழ்வு (பெயர் சூட்டல் தனி அறிக்கை)");

// ── பாதம் → ராசி (ஒரு ராசி = 9 பாதம்) ──
ok(rashiOfPada(0, 1) === 0 && rashiOfPada(2, 1) === 0 && rashiOfPada(2, 2) === 1 && rashiOfPada(26, 4) === 11 && rashiOfPada(4, 2) === 1 && rashiOfPada(4, 3) === 2, "கிருத்திகை 1 மேஷம் · 2 ரிஷபம் · மிருகசீரிஷம் 2/3 எல்லை · ரேவதி மீனம்");
let allPad = true; for (let n = 0; n < 27; n++) for (let p = 1; p <= 4; p++) { const r = rashiOfPada(n, p); if (r < 0 || r > 11) allPad = false; } ok(allPad, "108 பாதமும் 0–11 ராசிக்குள்");

// ── இடம் ──
ok(istPlace(11.0, 77.0).place === "given" && istPlace(51.5, -0.1).place === "chennai" && istPlace(null, null).place === "chennai", "இந்திய ஊர் = அப்படியே; வெளிநாடு/இல்லை = சென்னை");

// ── பெயர் அறிக்கை ──
const t0 = Date.now();
const nr = computeNamingReport({ nakIdx: 3, pada: 2, lat: 13.08, lon: 80.27, startISO: "2026-12-05" });
ok(Date.now() - t0 < 4000, `பெயர் அறிக்கை ≤4 வி (${Date.now() - t0} ms)`);
ok(nr.nakshatra && nr.rashi === RASHIS[1] && nr.days === 60 && nr.place === "given" && nr.start === "2026-12-05", "பெயர் அறிக்கை: நட்சத்திரம், ராசி (ரோகிணி = ரிஷபம்), 60 நாள், இடம்");
ok(nr.good.length <= 20 && nr.good.every((r) => r.iso >= "2026-12-05" && r.iso < "2027-02-03"), `நல்ல நாட்கள் காலத்துக்குள், ≤20 (${nr.good.length})`);
ok(nr.good.every((r, i) => i === 0 || nr.good[i - 1].iso < r.iso), "நாட்கள் காலவரிசையில்");
ok(nr.good.every((r) => r.weekday && r.tithi && r.nakshatra && Array.isArray(r.why) && r.why.length), "ஒவ்வொரு நாளும் கிழமை/திதி/நட்சத்திரம்/காரணம்");
ok(nr.good.every((r) => /^\d{2}:\d{2}/.test(r.good || "00:00") && /^\d{2}:\d{2}/.test(r.rahu)), "நல்ல நேரம் / ராகு காலம் 24 மணி வடிவம்");
ok(nr.good.length >= 6 ? nr.mid.length === 0 : nr.mid.length <= 8, "நல்ல நாள் குறைவெனில் மட்டும் நடுத்தர நாட்கள்");

// ── முகூர்த்த அறிக்கை ──
const t1 = Date.now();
const mr = computeMuhurthamReport({ activity: "marriage", nakIdx: 10, moonRashi: 4, lat: 51.5, lon: -0.1, startISO: "2026-12-05" });
ok(Date.now() - t1 < 6000, `முகூர்த்த அறிக்கை ≤6 வி (${Date.now() - t1} ms)`);
ok(mr.label && mr.months === 6 && mr.place === "chennai" && mr.rashi === RASHIS[4], "முகூர்த்தம்: 6 மாதம், வெளிநாட்டு இடம் → சென்னை, ராசி");
ok(mr.good.length <= 40 && mr.good.every((r) => r.iso >= "2026-12-05" && r.iso < "2027-06-05"), `நல்ல நாட்கள் 6 மாதத்துக்குள் (${mr.good.length})`);
for (const a of REPORT_ACTIVITIES) {
  const r = computeMuhurthamReport({ activity: a, nakIdx: 0, moonRashi: 0, lat: 9.9, lon: 78.1, startISO: "2027-01-01", months: 2 });
  ok(r.label && Array.isArray(r.good) && r.good.every((d) => d.why.length), `${a}: வெளியீடு அமைப்பு (${r.good.length} நல்ல நாள்)`);
}
const vals = (o) => (o && typeof o === "object" ? Object.entries(o).filter(([k]) => !["iso", "start", "place", "activity"].includes(k)).flatMap(([, v]) => vals(v)) : [String(o)]);
ok(latin(vals(nr).join(" ") + " " + vals(mr).join(" ")).length === 0, "அறிக்கை உரை மதிப்புகளில் ஆங்கிலம் இல்லை");

// ── PDF வரைதல் ──
const names = { letter: "வா", m: { n: ["வருண்"], c: ["வாசு"], t: [] }, f: { n: ["வர்ஷா"], c: [], t: ["வாசுகி"] } };
const h1 = namingPdfHtml(nr, names, "https://x");
const body1 = h1.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/https?:\/\/\S+/g, "");
ok(h1.includes("வருண்") && h1.includes("வாசுகி") && h1.includes("குழந்தைப் பெயர் அறிக்கை") && h1.includes("/pdf/children.webp"), "பெயர் PDF: பெயர்கள், தலைப்பு, படம்");
ok(!/undefined|NaN/.test(body1) && latin(body1.replace(/www\.sathyaastro\.com|SATHYA ASTRO/g, "")).length === 0, "பெயர் PDF: undefined/ஆங்கிலம் இல்லை");
ok(nr.good.length === 0 || (h1.match(/<tr/g) || []).length >= nr.good.length, "பெயர் PDF: நாள் அட்டவணை வரிசைகள்");
const h2 = muhurthamPdfHtml(mr, "சோதனை", "https://x");
const body2 = h2.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/https?:\/\/\S+/g, "");
ok(h2.includes("முகூர்த்த அறிக்கை") && h2.includes("சென்னை") && h2.includes("/pdf/marriage.webp"), "முகூர்த்த PDF: தலைப்பு, சென்னைக் குறிப்பு, படம்");
ok(!/undefined|NaN/.test(body2) && latin(body2.replace(/www\.sathyaastro\.com|SATHYA ASTRO/g, "")).length === 0, "முகூர்த்த PDF: undefined/ஆங்கிலம் இல்லை");
const empty = muhurthamPdfHtml({ ...mr, good: [], mid: [] }, "", "");
ok(empty.includes("முழுமையாகப் பொருந்தும் நாள் இல்லை"), "நல்ல நாள் இல்லாதபோது கனிவான ஒரு வரி");

if (fails) { console.log(`\n✗ ${fails} REPORTS-EXTRA CHECKS FAILED`); process.exit(1); }
console.log("\n✓ ALL REPORTS-EXTRA CHECKS PASSED");
