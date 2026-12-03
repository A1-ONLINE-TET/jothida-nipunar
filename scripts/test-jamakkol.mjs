// ஜாமக்கோள் ஆருடம் — நூலின் worked examples (golden) + விதி மாறாமை. ஆதாரம்: scratchpad jamakkol/rules.md (வரி எண்களுடன்).
import * as J from "../src/jamakkol.js";
import { RASHIS } from "../src/engine.js";

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("  ✗", msg); } };
const eq = (a, b, msg) => ok(a === b, `${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);
const R = (n) => RASHIS.indexOf(n);
const hm = (s) => { const [h, m] = s.split(":").map(Number); return { h, m, label: s }; };
const T = { lat: 10.79, lon: 78.70 }; // திருச்சி
const LATIN = /[A-Za-z]/;

// ── 1. ஜாமக்கோள் அமைவு (பாடம் 1–2) ──
const sun2 = J.jamakkolPlacements(0, 2); // ஞாயிறு 2வது ஜாமம் (வரி 484–489)
eq(sun2["சூரியன்"], R("மகரம்"), "ஞா ஜாமம்2 கதிர்"); eq(sun2["செவ்வாய்"], R("தனுசு"), "சேய்"); eq(sun2["குரு"], R("துலாம்"), "பொன்");
eq(sun2["புதன்"], R("கன்னி"), "மால்"); eq(sun2["சுக்கிரன்"], R("கடகம்"), "புகர்"); eq(sun2["சனி"], R("மிதுனம்"), "மந்தன்");
eq(sun2["சந்திரன்"], R("மேஷம்"), "மதி"); eq(sun2["ராகு"], R("மீனம்"), "பாம்பு");
const sun1 = J.jamakkolPlacements(0, 1); eq(sun1["சூரியன்"], R("மீனம்"), "ஞா ஜாமம்1 கிழமை அதிபதி மீனத்தில்");
for (let w = 0; w < 7; w++) for (let j = 1; j <= 16; j++) {
  const pl = J.jamakkolPlacements(w, j);
  ok(J.checkJamakkol(pl), `7-ஆம் இடச் சரிபார்ப்பு w${w} j${j}`);
  ok(Object.values(pl).every((r) => ![1, 4, 7, 10].includes(r)), `ஸ்திர ராசியில் ஜாமக்கோள் இல்லை w${w} j${j}`);
  ok(new Set(Object.values(pl)).size === 8, `8 வேறு ராசி w${w} j${j}`);
}
eq(J.jamamIndex(6 * 60), 1, "06:00 ஜாமம் 1"); eq(J.jamamIndex(16 * 60 + 3), 7, "16:03 ஜாமம் 7"); eq(J.jamamIndex(18 * 60), 9, "18:00 ஜாமம் 9");
eq(J.jamamIndex(20 * 60 + 43), 10, "20:43 ஜாமம் 10"); eq(J.jamamIndex(30), 13, "00:30 ஜாமம் 13"); eq(J.jamamIndex(5 * 60 + 59), 16, "05:59 ஜாமம் 16");

// ── 2. உதயம் / ஆருடம் / கவிப்பு — நூலின் உதாரணங்கள் ──
// பாடம் 14 (வரி 2335–2360): 10.10.1993 ஞாயிறு 16:03 திருச்சி, உதயம் 6:07 அஸ்தமனம் 5:57, புரட்டாசி 24 → கடகம் / மேஷம் / சிம்மம்; ஜாமம் 7 கட்டம்
const a = J.computeJamakkol({ date: "1993-10-10", time: "16:03", ...T, arudam: R("மேஷம்"), sunrise: hm("06:07"), sunset: hm("17:57"), nextSunrise: hm("06:07") });
eq(a.udayam.name, "கடகம்", "10.10.93 உதயம்"); eq(a.kavippu.name, "சிம்மம்", "10.10.93 கவிப்பு"); eq(a.veethi.name, "ரிஷபம்", "புரட்டாசி வீதி");
eq(a.when.tamilMonth, "புரட்டாசி", "தமிழ் மாதம்"); eq(a.when.tamilDate, 24, "தமிழ்த் தேதி"); eq(a.when.L, 59, "உதய நீளம்"); eq(a.jamam.index, 7, "ஜாமம்");
const o = Object.fromEntries(a.outer.map((p) => [p.planet, RASHIS[p.rasi]]));
eq(o["செவ்வாய்"], "மேஷம்", "சேய் ஆட்சி மேஷத்தில் (வரி 2361)"); eq(o["ராகு"], "கடகம்", "உதயத்தில் பாம்பு (வரி 2362)"); eq(o["சனி"], "துலாம்", "துலாத்தில் மந்தன் உச்சம்"); eq(o["குரு"], "மீனம்", "மீனத்தில் பொன் ஆட்சி");
eq(a.arudam.house, 10, "ஆருடம் 10ஆம் இடம்"); eq(a.verdict.timeOfQuestion, "வரும் காலம் சார்ந்தது", "1/4/7/10 வரும் காலம்");
ok(a.inner.find((p) => p.planet === "சந்திரன்").rasi === R("கடகம்"), "உள்கட்டம் சந்திரன் கடகம் ஆட்சி (வரி 2361)");
ok(a.check, "7-ஆம் இடச் சரிபார்ப்பு");
// கணக்கிட்ட உதய/அஸ்தமனத்துடனும் அதே முடிவு
const a2 = J.computeJamakkol({ date: "1993-10-10", time: "16:03", ...T, arudam: 0 });
eq(a2.udayam.name, "கடகம்", "10.10.93 கணக்கிட்ட உதயத்துடன்"); eq(a2.when.tamilDate, 24, "தமிழ்த் தேதி கணக்கு");
// பாடம் 5: 16.11.1993 செவ்வாய் 09:00 → மகரம் / மேஷம் / மீனம் (கார்த்திகை 1; சங்கராந்தி 08:36)
const b = J.computeJamakkol({ date: "1993-11-16", time: "09:00", ...T, arudam: R("மேஷம்") });
eq(b.udayam.name, "மகரம்", "16.11.93 உதயம்"); eq(b.kavippu.name, "மீனம்", "16.11.93 கவிப்பு"); eq(b.veethi.name, "மிதுனம்", "கார்த்திகை வீதி"); eq(b.when.tamilDate, 1, "கார்த்திகை 1");
// பாடம் 44: 18.5.1994 புதன் 11:40 திருச்சி உ5:56 அ6:27 வைகாசி 4 → துலாம் / விருச்சிகம் / மீனம்
const c = J.computeJamakkol({ date: "1994-05-18", time: "11:40", ...T, arudam: R("விருச்சிகம்"), sunrise: hm("05:56"), sunset: hm("18:27"), nextSunrise: hm("05:56") });
eq(c.udayam.name, "துலாம்", "18.5.94 உதயம்"); eq(c.kavippu.name, "மீனம்", "18.5.94 கவிப்பு"); eq(c.kavippu.count, 6, "விருச்சிகம்→மேஷம் 6"); eq(c.when.tamilDate, 4, "வைகாசி 4"); eq(c.when.L, 63, "L 1:03");
// பாடம் 3–4 (வரி 660–690): 6.8.1993 வெள்ளி உ6:07 அ6:34 ஆடி 22 → பகல் 11:00 தனுசு; இரவு 8:43 கன்னி (கடகம் 6:49 · சிம்மம் 7:47 · கன்னி 8:45 வரை)
const d1 = J.computeJamakkol({ date: "1993-08-06", time: "11:00", ...T, arudam: 0, sunrise: hm("06:07"), sunset: hm("18:34"), nextSunrise: hm("06:07") });
eq(d1.udayam.name, "தனுசு", "6.8.93 11:00"); eq(d1.when.L, 62, "L 1:02"); eq(d1.when.tamilDate, 22, "ஆடி 22"); eq(d1.jamam.index, 4, "11:00 4வது ஜாமம் (வரி 695)");
eq(d1.udayam.table[0].end, "06:25", "கடகம் 6:25 முடிவு");
const d2 = J.computeJamakkol({ date: "1993-08-06", time: "20:43", ...T, arudam: 0, sunrise: hm("06:07"), sunset: hm("18:34"), nextSunrise: hm("06:07") });
eq(d2.udayam.name, "கன்னி", "6.8.93 20:43 இரவு"); eq(d2.when.L, 58, "இரவு L 58"); eq(d2.udayam.table[0].end, "18:48", "இரவு கடகம் ≈6:49 முடிவு"); ok(!d2.when.isDay, "இரவு");
// பாடம் 25 (வரி 4016): 2.1.1994 சனி காஞ்சிபுரம் 15:20 உ6:34 அ5:54 → துலாம் / கடகம் / கன்னி (நூலின் தேதி 22; ⚠ OCR "24"; எங்கள் கணக்கு மார்கழி 18)
const e = J.computeJamakkol({ date: "1994-01-02", time: "15:20", lat: 12.84, lon: 79.70, arudam: R("கடகம்"), sunrise: hm("06:34"), sunset: hm("17:54"), nextSunrise: hm("06:34"), tamilDate: 22 });
eq(e.udayam.name, "துலாம்", "2.1.94 உதயம்"); eq(e.kavippu.name, "கன்னி", "2.1.94 கவிப்பு"); eq(e.arudam.house, 10, "ஆருடம் 10");
// பாடம் 21/24: 29.12.1993 புதன் 12:02 உ6:26 மார்கழி 14 → மிதுனம்; 12.1.1994 புதன் 11:29 உ6:42 அ6:07 மார்கழி 28 → மிதுனம்
const f = J.computeJamakkol({ date: "1993-12-29", time: "12:02", ...T, arudam: 0, sunrise: hm("06:26"), sunset: hm("17:53"), nextSunrise: hm("06:26") });
eq(f.udayam.name, "மிதுனம்", "29.12.93"); eq(f.when.tamilDate, 14, "மார்கழி 14");
const g = J.computeJamakkol({ date: "1994-01-12", time: "11:29", ...T, arudam: 0, sunrise: hm("06:42"), sunset: hm("18:07"), nextSunrise: hm("06:42") });
eq(g.udayam.name, "மிதுனம்", "12.1.94"); eq(g.when.tamilDate, 28, "மார்கழி 28"); eq(g.when.L, 57, "L 57");

// ── 3. கவிப்பு சூத்திரம் ──
eq(J.kavippuOf(R("கடகம்"), R("மேஷம்"), R("ரிஷபம்")), R("சிம்மம்"), "கவிப்பு 10.10.93");
eq(J.kavippuOf(R("துலாம்"), R("விருச்சிகம்"), R("மேஷம்")), R("மீனம்"), "கவிப்பு 18.5.94");
eq(J.kavippuOf(5, 5, 5), 5, "ஆருடம் = வீதி → கவிப்பு = உதயம்");
eq(J.countFrom(0, 0), 1, "எண்ணிக்கை தன்னிடம் 1");

// ── 4. நட்பு/பகை அட்டவணை (பாடம் 26) ──
const FR = { சூரியன்: ["தனுசு", "கும்பம்", "மீனம்", "கடகம்"], சந்திரன்: ["கன்னி", "தனுசு", "மேஷம்"], செவ்வாய்: ["மிதுனம்", "சிம்மம்", "துலாம்", "மீனம்"], புதன்: ["விருச்சிகம்", "மகரம்", "மேஷம்", "சிம்மம்"], குரு: ["கும்பம்", "மேஷம்", "மிதுனம்", "விருச்சிகம்"], சுக்கிரன்: ["தனுசு", "கும்பம்", "மேஷம்"], சனி: ["மிதுனம்", "சிம்மம்", "கன்னி"], ராகு: ["மகரம்", "மீனம்", "மிதுனம்", "துலாம்"] };
const EN = { சூரியன்: ["கன்னி", "விருச்சிகம்", "மகரம்", "ரிஷபம்", "மிதுனம்"], சந்திரன்: ["மிதுனம்", "சிம்மம்", "துலாம்", "மகரம்", "கும்பம்", "மீனம்"], செவ்வாய்: ["ரிஷபம்", "கன்னி", "தனுசு", "கும்பம்"], புதன்: ["துலாம்", "தனுசு", "கும்பம்", "ரிஷபம்", "கடகம்"], குரு: ["ரிஷபம்", "சிம்மம்", "கன்னி", "துலாம்"], சுக்கிரன்: ["விருச்சிகம்", "மகரம்", "மிதுனம்", "கடகம்", "சிம்மம்"], சனி: ["மீனம்", "ரிஷபம்", "கடகம்", "விருச்சிகம்", "தனுசு"], ராகு: ["தனுசு", "கும்பம்", "மேஷம்", "கடகம்", "சிம்மம்", "கன்னி"] };
for (const p of Object.keys(FR)) {
  FR[p].forEach((r) => eq(J.dignity(p, R(r)), "நட்பு", `${p} நட்பு ${r}`));
  EN[p].forEach((r) => eq(J.dignity(p, R(r)), "பகை", `${p} பகை ${r}`));
}
eq(J.dignity("சனி", R("துலாம்")), "உச்சம்", "சனி உச்சம் துலாம்"); eq(J.dignity("ராகு", R("விருச்சிகம்")), "உச்சம்", "ராகு உச்சம் விருச்சிகம்"); eq(J.dignity("சந்திரன்", R("கடகம்")), "ஆட்சி", "சந்திரன் ஆட்சி");

// ── 5. ராசி இயல்பு / தாது–மூல–ஜீவன் / கதிர் ──
eq(J.rasiType(0), "சர", "மேஷம் சர"); eq(J.rasiType(1), "ஸ்திர", "ரிஷபம் ஸ்திர"); eq(J.rasiType(11), "உபய", "மீனம் உபய");
eq(J.udayaKind(R("மிதுனம்")), "சிரோதயம்", "மிதுனம் சிரோதயம்"); eq(J.udayaKind(R("மேஷம்")), "பிருஷ்டோதயம்", "மேஷம் பிருஷ்டோதயம்"); eq(J.udayaKind(11), "உபயோதயம்", "மீனம் உபயோதயம்");
eq(J.combineDMJ(["தாது", "மூலம்"]), "ஜீவன்", "தாது+மூலம் = ஜீவன்"); eq(J.combineDMJ(["தாது", "ஜீவன்"]), "மூலம்", "தாது+ஜீவன் = மூலம்"); eq(J.combineDMJ(["மூலம்", "ஜீவன்"]), "தாது", "மூலம்+ஜீவன் = தாது"); eq(J.combineDMJ(["தாது", "தாது"]), "தாது", "ஒரே வகை");
eq(J.RASI_RAYS[R("மீனம்")], 27, "மீனம் கதிர் 27 (நூல் அட்டவணை பக்கம் 19/116)"); eq(J.RASI_RAYS[R("ரிஷபம்")], 8, "ரிஷபம் கதிர் 8"); eq(J.RASI_RAYS[R("கடகம்")], 3, "கடகம் கதிர் 3 (பாடம் 48 உதாரணம்)"); eq(J.RASI_RAYS[R("துலாம்")], 2, "துலாம் கதிர் 2"); eq(J.PLANET_RAYS["சந்திரன்"], 21, "சந்திரன் கதிர் 21"); eq(J.PLANET_RAYS["சனி"], 4, "சனி கதிர் 4");
eq(J.udayaLength(710), 59, "710/12 = 59.17 → 59"); eq(J.udayaLength(751), 63, "751/12 = 62.58 → 63"); eq(J.udayaLength(698), 58, "698/12 = 58.17 → 58");

// ── 6. வெளியீட்டுத் தூய்மை — Latin / undefined / NaN இல்லை, எல்லா topic-க்கும் ──
for (const topic of Object.keys(J.JK_TOPICS)) {
  const r = J.computeJamakkol({ date: "2026-12-03", time: "10:15", lat: 13.08, lon: 80.27, arudam: 7, topic });
  const txt = JSON.stringify(r, (k, v) => (k === "oldName" ? undefined : v));
  ok(!/undefined|NaN|null,"text"/.test(txt), `${topic}: undefined/NaN இல்லை`);
  const strs = []; JSON.stringify(r, (k, v) => { if (typeof v === "string" && !["tone", "method", "topic", "kind"].includes(k) && !/^(good|care|neutral|info)$/.test(v)) strs.push(v); return v; });
  ok(strs.every((s) => !LATIN.test(s) || /^\d{4}-\d{2}-\d{2}$|^\d{2}:\d{2}$/.test(s)), `${topic}: Latin இல்லை — ${strs.filter((s) => LATIN.test(s) && !/^\d{4}-\d{2}-\d{2}$|^\d{2}:\d{2}$/.test(s)).slice(0, 3).join(" | ")}`);
  ok(["good", "care", "neutral"].includes(r.verdict.tone) && r.verdict.label, `${topic}: தீர்ப்பு`);
  ok(r.timing.lines.length <= 1 && r.timing.methods.length >= 2 && r.timing.summary, `${topic}: காலம் (திரை ≤1 வரி, முறைகள் API-இல்)`);
  ok(r.inner.length === 9 && r.outer.length === 8, `${topic}: உள் 9 · வெளி 8`);
  if (topic === "sports") ok(r.verdict.sports && r.verdict.sports.winner, "விளையாட்டு தீர்ப்பு");
  if (topic !== "general" && topic !== "sports") ok(r.verdict.topicLine.length > 0, `${topic}: பிரிவு வரி`);
}
// இரவு (நள்ளிரவுக்குப் பின்) = முந்தைய நாளின் கிழமை
const night = J.computeJamakkol({ date: "2026-12-04", time: "01:30", lat: 13.08, lon: 80.27, arudam: 2 });
eq(night.when.weekday, "வியாழன்", "4.12.2026 01:30 = வியாழன் இரவு"); eq(night.jamam.index, 14, "01:30 ஜாமம் 14"); ok(!night.when.isDay, "இரவு");
// மறுப்பு
ok(J.computeJamakkol({ date: "2026-12-03", time: "10:15", arudam: 0, question: "என் நகையைத் திருடியவர் யார்?" }).refused, "திருட்டு மறுப்பு");
ok(J.computeJamakkol({ date: "2026-12-03", time: "10:15", arudam: 0, question: "அவள் கற்பு?" }).refused, "கற்பு மறுப்பு");
ok(!J.computeJamakkol({ date: "2026-12-03", time: "10:15", arudam: 0, question: "வேலை கிடைக்குமா?" }).refused, "சாதாரணக் கேள்வி");
let threw = false; try { J.computeJamakkol({ date: "2026-12-03", time: "10:15", arudam: 12 }); } catch (_) { threw = true; } ok(threw, "ஆருடம் வரம்பு");

// ── ஆடிட் 2026-12-03 ──
// மறுப்பு குறுகியது: போன பொருள் கேள்வி பதில் பெறும்; குற்றம் சாட்டும் கேள்வி மட்டும் மறுப்பு (நூல் வரி 5841)
const stolen = J.computeJamakkol({ date: "2026-12-03", time: "10:15", arudam: 0, question: "திருட்டுப் போன என் பொருள் கிடைக்குமா?" });
ok(!stolen.refused, "திருட்டுப் போன பொருள் — மறுக்கப்படவில்லை"); eq(stolen.topic, "lost", "திருட்டுப் போன பொருள் → lost வகை");
ok(J.computeJamakkol({ date: "2026-12-03", time: "10:15", arudam: 0, question: "யார் எடுத்தார்கள்?" }).refused, "யார் எடுத்தார் — மறுப்பு");
ok(J.computeJamakkol({ date: "2026-12-03", time: "10:15", arudam: 0, question: "who stole my phone" }).refused, "who stole — மறுப்பு");
// கேள்வியிலிருந்து வகை ஊகம்
eq(J.topicFromQuestion("எனக்கு வேலை கிடைக்குமா?"), "job", "வேலை → job");
eq(J.topicFromQuestion("கர்ப்பம் உண்டா?"), "pregnancy", "கர்ப்பம் → pregnancy");
eq(J.topicFromQuestion("வழக்கில் வெற்றி கிடைக்குமா"), "case", "வழக்கு → case");
eq(J.topicFromQuestion(""), null, "வெற்று → null");
eq(J.computeJamakkol({ date: "2026-12-03", time: "10:15", arudam: 3, topic: "health", question: "வேலை கிடைக்குமா?" }).topic, "health", "கொடுத்த வகை முதன்மை");
eq(J.computeJamakkol({ date: "2026-12-03", time: "10:15", arudam: 3, topic: "nonsense" }).topic, "general", "அறியாத வகை → general");
// ஆயுள்/மரணம்/கண்டம்/சூத்திரம் எந்த வெளியீட்டிலும் இல்லை; உதய அட்டவணை முதல் வரிசை நேர்மறை; கவிப்பு-11 சந்திர விலக்கு ஒரு முறையாவது
const BAD_WORD = /ஆயுள்|மரண|கண்டம்|இறந்த காலம்|×|=/u;
let badWord = 0, negRow = 0, badLabel = 0;
const topics2 = Object.keys(J.JK_TOPICS);
for (const date of ["2026-07-15", "2026-07-31", "2026-08-15", "2026-12-28", "2027-01-13", "2027-04-14"]) for (let hh = 0; hh < 24; hh += 3) for (const ar of [0, 4, 7, 10]) {
  const r = J.computeJamakkol({ date, time: `${String(hh).padStart(2, "0")}:20`, lat: 13.08, lon: 80.27, arudam: ar, topic: topics2[(hh + ar) % topics2.length] });
  const txt = JSON.stringify([r.verdict, r.timing, r.special, r.strength]);
  if (BAD_WORD.test(txt)) badWord++;
  if (/கவிப்த்|உள்க்கட்டம்|வெளிக்க்கட்டம்/.test(txt)) badLabel++;
  const t0 = r.udayam.table[0]; const m = (x) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3));
  if (((m(t0.end) - m(t0.start) + 1440) % 1440) <= 0 || ((m(t0.end) - m(t0.start) + 1440) % 1440) > 120) negRow++;
}
eq(badWord, 0, "ஆயுள்/மரணம்/கண்டம்/சூத்திரம் சொற்கள் இல்லை"); eq(badLabel, 0, "உரைப் பிழை (கவிப்த்/உள்க்கட்டம்) இல்லை"); eq(negRow, 0, "உதய அட்டவணை முதல் வரிசை நேர்மறை");
const mx = J.computeJamakkol({ date: "2026-06-01", time: "11:30", lat: 13.08, lon: 80.27, arudam: 2 });
eq(mx.kavippu.house, 11, "1.6.2026 11:30 ஆருடம் மிதுனம் — கவிப்பு 11"); ok(mx.verdict.lines.some((l) => l.tone === "good" && l.text === "கவிப்பு சந்திர ராசிக்கு 11ஆம் இடம் — லாபம்"), "கவிப்பு 11 சந்திர விலக்கு — லாபம் (பாடம் 16 வரி 2687)");
const mn = J.computeJamakkol({ date: "2026-12-03", time: "10:15", lat: 13.08, lon: 80.27, arudam: (J.computeJamakkol({ date: "2026-12-03", time: "10:15", lat: 13.08, lon: 80.27, arudam: 0 }).udayam.rasi + 10) % 12 });
ok(mn.kavippu.house !== 11 || mn.verdict.lines.some((l) => l.text.startsWith("கவிப்பு")), "கவிப்பு வரி உண்டு");
// நூல் ஒப்பீட்டுத் திருத்தங்கள் (2026-12-03)
eq(J.RASI_RAYS[9], 8, "மகரம் கதிர் 8 (நூல் அட்டவணை மூன்று இடத்திலும்; பாடம் 49 உதாரணம் முரண்)"); eq(J.RASI_RAYS[10], 8, "கும்பம் கதிர் 8");
// பார்வைப் பங்கு (பக்கம் 63) + பாம்பு 3,11
eq(J.aspectFrac("செவ்வாய்", 7), 1, "7ஆம் பார்வை முழுமை"); eq(J.aspectFrac("செவ்வாய்", 4), 0.25, "செவ்வாய் 4 கால்"); eq(J.aspectFrac("செவ்வாய்", 8), 0.125, "செவ்வாய் 8 = 1/8"); eq(J.aspectFrac("சனி", 10), 0.75, "சனி 10 முக்கால்");
eq(J.aspectFrac("ராகு", 11), 0.25, "பாம்பு 11 கால்"); eq(J.aspectFrac("ராகு", 10), 0, "பாம்பு 10 பார்வை இல்லை"); eq(J.aspectFrac("குரு", 5), 0.25, "குரு 5 கால்");
// தாது–மூல–ஜீவன் அட்டவணை 2/3 (பக்கம் 41)
eq(J.dmjCompound("தாது", "மூலம்"), "மூலஜீவன்", "தாது ராசி + மூலக்கோள் = மூலஜீவன்"); eq(J.dmjCompound("தாது", "ஜீவன்"), "ஜீவமூலம்", "தாது + ஜீவக்கோள் = ஜீவமூலம்");
eq(J.dmjCompound("மூலம்", "ஜீவன்"), "ஜீவதாது", "மூல + ஜீவக்கோள் = ஜீவதாது"); eq(J.dmjCompound("மூலம்", "தாது"), "தாதுஜீவன்", "மூல + தாதுக்கோள் = தாதுஜீவன்");
eq(J.dmjCompound("ஜீவன்", "தாது"), "தாதுமூலம்", "ஜீவ + தாதுக்கோள் = தாதுமூலம்"); eq(J.dmjCompound("ஜீவன்", "மூலம்"), "மூலதாது", "ஜீவ + மூலக்கோள் = மூலதாது (நூல் அச்சு 'மூலஜீவன்' — 5/6 வரிசை விதிக்கு ஒத்தது)"); eq(J.dmjCompound("தாது", "தாது"), "தாது", "ஒரே வகை");
{ const d = J.computeJamakkol({ date: "2026-12-03", time: "10:15", lat: 13.08, lon: 80.27, arudam: 4 }).dmj;
  ok(["தாது", "மூலம்", "ஜீவன்"].includes(d.result) && d.parts.length >= 2 && d.parts.every((x) => !/[A-Za-z]/.test(x)) && d.parts[0].startsWith("உதயம் "), "தாது–மூல–ஜீவன் பகுதிகள் தமிழில்"); }
{ // கவிப்பு 3 = வீட்டு விதி (சுபம்); கண்டம் என்பது கவனம் வகைக்கு மட்டும் (பாடம் 17 வரி 2795)
  let k3 = null;
  for (let hh = 6; hh < 24 && !k3; hh++) for (let ar = 0; ar < 12 && !k3; ar++) { const r = J.computeJamakkol({ date: "2026-12-05", time: `${String(hh).padStart(2, "0")}:10`, lat: 13.08, lon: 80.27, arudam: ar }); if (r.kavippu.house === 3) k3 = r; }
  ok(k3 && k3.verdict.lines.some((l) => l.text.startsWith("கவிப்பு 3ஆம் இடம்") && l.tone === "good"), "கவிப்பு 3 → சுபம் (பொதுக் கேள்வி)");
  ok(k3 && !k3.verdict.lines.some((l) => /கண்டம்|கவனம் தேவை/.test(l.text) && l.text.startsWith("கவிப்பு 3")), "கவிப்பு 3-இல் கண்டம் வரி இல்லை");
}
{ // ஸ்திர உதயமே கவிப்பு → பயம் இல்லை; grade 0 (பாடம் 44 வரி 5606–5626)
  let sc = null;
  for (let d = 1; d <= 28 && !sc; d++) for (let hh = 0; hh < 24 && !sc; hh += 2) for (const ar of [0, 1, 2]) { const r = J.computeJamakkol({ date: `2026-05-${String(d).padStart(2, "0")}`, time: `${String(hh).padStart(2, "0")}:15`, lat: 13.08, lon: 80.27, arudam: ar, topic: "danger" }); if ([1, 4, 7, 10].includes(r.udayam.rasi) && r.kavippu.rasi === r.udayam.rasi) { sc = r; break; } }
  ok(sc, "ஸ்திர உதயமே கவிப்பு — ஒரு நிகழ்வு"); if (sc) { eq(sc.special.danger.level, 0, "தன்னைத்தானே கவிப்பு → கவனம் நிலை 0"); ok(sc.special.danger.lines[0].includes("உதயமே கவிப்பு"), "வரி"); }
}
{ // கிழமை = கடிகாரம் 06:00 வரை முந்தைய நாள் (வரி 7255–7260); உதயம் உண்மை உதயத்தால்
  const a = J.computeJamakkol({ date: "2026-12-04", time: "05:50", lat: 13.08, lon: 80.27, arudam: 2 }), b = J.computeJamakkol({ date: "2026-12-04", time: "06:10", lat: 13.08, lon: 80.27, arudam: 2 });
  eq(a.when.weekday, "வியாழன்", "05:50 = வியாழன் இரவு"); eq(b.when.weekday, "வெள்ளி", "06:10 = வெள்ளி (ஜாமம் 1)"); eq(b.jamam.index, 1, "06:10 ஜாமம் 1"); ok(!b.when.isDay, "06:10 உதயத்துக்கு முன் → இரவு உதயம்");
}
{ // காலம்: நூலின் 3 முறை (ராசி · நட்சத்திரம் · நவாம்சம்); உதயம்→ஆருடம் வரி இல்லை
  const r = J.computeJamakkol({ date: "2026-12-03", time: "10:15", lat: 13.08, lon: 80.27, arudam: 5 });
  ok(r.timing.methods.some((l) => l.method === "நட்சத்திரம்") && r.timing.methods.some((l) => l.method === "நவாம்சம்") && r.timing.methods.some((l) => l.method === "சந்திரன்–உதயம்"), "மூன்று கால முறைகள் (API methods)");
  ok(r.timing.lines.length <= 1 && !r.timing.lines.some((l) => /கதிர்|தொகை|சந்திர ராசியிலிருந்து/.test(l.text)), "திரை வரி ஒன்றே — முறை/தொகை வரி இல்லை");
  ok(!r.timing.methods.some((l) => l.method === "உதயம்–ஆருடம்"), "ஆதாரமில்லாத உதயம்–ஆருடம் முறை இல்லை"); ok(/நாள்/.test(r.timing.summary), "சுருக்கம் நாள்");
}
{ // காரிய சித்தி 7 விதி: விதி 1 (இருவரும் உதயத்தில்) செயற்கை ctx-இல்லாமல் — "உதயாதிபதி" வரி உள்ள ஒரு நிகழ்வு
  let ks = 0;
  for (let d = 1; d <= 20; d += 2) for (let hh = 6; hh < 20; hh += 2) { const r = J.computeJamakkol({ date: `2026-03-${String(d).padStart(2, "0")}`, time: `${String(hh).padStart(2, "0")}:00`, lat: 13.08, lon: 80.27, arudam: 3 }); if (r.verdict.lines.some((l) => l.text.includes("காரிய சித்தி"))) ks++; }
  ok(ks > 0, `காரிய சித்தி விதி சில நேரங்களில் (${ks})`);
}
{ // ஊகித்த விதிகள் (2026-12-03): காதம் அச்சு அட்டவணை, சந்திரன்→உதயம் 2¼, 7-ஆம் இட ஆருடக் கவனம், விளையாட்டு கோல் எண்ணிக்கை
  eq(J.MOON_DAYS_PER_RASI, 2.25, "ஒரு ராசிக்கு 2¼ நாள் (பின்னிணைப்பு + பக்கியநாதன்)");
  const r = J.computeJamakkol({ date: "2026-12-03", time: "10:15", lat: 13.08, lon: 80.27, arudam: 5 });
  const ml = r.timing.methods.find((l) => l.method === "சந்திரன்–உதயம்"); const m = ml && ml.text.match(/உதயம் (\d+) — (\d+) முதல் (\d+) நாள்/);
  ok(m && Number(m[3]) === Math.round(Number(m[1]) * 2.25), "சந்திரன்–உதயம் வரி ×2¼");
  let seven = null, notSeven = null;
  for (let ar = 0; ar < 12; ar++) { const x = J.computeJamakkol({ date: "2026-12-03", time: "10:15", lat: 13.08, lon: 80.27, arudam: ar }); const h = ((ar - x.udayam.rasi + 12) % 12) + 1; if (h === 7) seven = x; else if (h === 4) notSeven = x; }
  ok(seven && seven.verdict.lines.some((l) => /7ஆம் இடம்/.test(l.text) && /கைப்பொருள்/.test(l.text) && l.tone === "care"), "7ஆம் இட ஆருடம் → கைப்பொருள் நஷ்டம் வரி (பொது மரபு)");
  ok(seven && seven.verdict.lines.some((l) => /உதயம் · .* ஆருடம் — /.test(l.text)), "7ஆம் இட ஆருடம் → நஷ்ட அட்டவணை வரி");
  ok(notSeven && !notSeven.verdict.lines.some((l) => /கைப்பொருள் நஷ்டம்/.test(l.text) && /7ஆம் இடம்/.test(l.text)), "4ஆம் இடத்தில் அந்த வரி இல்லை");
  const kd = J.computeJamakkol({ date: "2026-12-03", time: "10:15", lat: 13.08, lon: 80.27, arudam: 5, topic: "lost" });
  ok(!JSON.stringify(kd).includes("undefined காதம்"), "காதம் அட்டவணை எல்லாக் கோளுக்கும்");
  eq(J.topicFromQuestion("இன்றைய கிரிக்கெட் மேட்சில் யார் வெல்வார்"), "sports", "கிரிக்கெட்/மேட்ச்/வெல்வார் → விளையாட்டு"); eq(J.topicFromQuestion("கோர்ட் வழக்கில் வெற்றி கிடைக்குமா"), "case", "வழக்கு முதலில்");
  const sp = J.computeJamakkol({ date: "2026-12-03", time: "10:15", lat: 13.08, lon: 80.27, arudam: 5, topic: "sports" });
  const g = sp.verdict.sports && sp.verdict.sports.goals;
  ok(g && Number.isInteger(g.win) && Number.isInteger(g.lose) && g.win >= 1 && g.lose >= 0 && g.lose < g.win, `விளையாட்டு கோல் மதிப்பீடு ${g && g.text}`);
  ok(g && /^சுமார் \d+ : \d+ \(தோராயம்\)$/.test(g.text) && !/[A-Za-z]/.test(g.text), "கோல் வரி தமிழ் · தோராயம் குறி");
}

// கேது வலிமை வரிசையில் கடைசி (ராகுவுக்கு மேல் வராது)
const anyK = J.computeJamakkol({ date: "2026-12-03", time: "10:15", arudam: 0 });
ok(anyK.strength.strongestPlanet !== "கேது" || !anyK.inner.some((p) => p.planet === "ராகு" && p.dignity === anyK.inner.find((q) => q.planet === "கேது").dignity), "கேது ராகுவை முந்தாது");

console.log(`test-jamakkol: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
