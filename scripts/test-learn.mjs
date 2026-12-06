// ஜோதிடம் கற்போம் — பாடத்திட்டச் சோதனை: அமைப்பு, தேர்வு, தமிழ் மட்டும், வரைபடம், இணைப்புகள், உண்மைகள் engine-உடன் ஒன்றே.
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildLearn } from "./build-learn.mjs";
import { RASHIS as E_RASHIS, NAKSHATRAS as E_NAKS, DASHA_LORDS, EXALT_RASHI, DEBIL_RASHI, OWN_RASHI } from "../src/constants.js";
import { RASHIS, NAKS, RASHI_LORD, EXAMPLE } from "../learn-src/diagrams.mjs";
import { STAGES } from "../learn-src/course.mjs";
import { CONCEPTS, USES } from "../learn-src/book/concepts.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  ✗ " + m); } };

const lessons = await buildLearn({ quiet: true });
ok(lessons.length >= 28, `பாடங்கள் ≥28 (${lessons.length})`);

// பகிர்ந்த அட்டவணைகள் engine-உடன் ஒன்றே
ok(JSON.stringify(RASHIS) === JSON.stringify(E_RASHIS), "ராசிப் பெயர்கள் = engine");
ok(JSON.stringify(NAKS) === JSON.stringify(E_NAKS), "நட்சத்திரப் பெயர்கள் = engine");
for (let r = 0; r < 12; r++) {
  const lord = RASHI_LORD[r];
  ok(OWN_RASHI[lord] ? OWN_RASHI[lord].includes(r) : false, `ராசி அதிபதி ${RASHIS[r]} → ${lord}`);
}
ok(DASHA_LORDS.reduce((a, d) => a + d.years, 0) === 120, "விம்சோத்தரி 120 ஆண்டு");
// உதாரண ஜாதகம்: குறிப்பிட்ட நிலைகள் (பாடங்கள் இவற்றைச் சொல்கின்றன)
const ex = Object.fromEntries(EXAMPLE.planets.map((x) => [x.p, x]));
ok(ex["சூரியன்"].r === EXALT_RASHI["சூரியன்"] && ex["செவ்வாய்"].r === EXALT_RASHI["செவ்வாய்"] && ex["சனி"].r === EXALT_RASHI["சனி"], "உதாரணம்: சூரியன்/செவ்வாய்/சனி உச்சம்");
ok(ex["புதன்"].r === DEBIL_RASHI["புதன்"], "உதாரணம்: புதன் நீசம்");
ok(OWN_RASHI["சுக்கிரன்"].includes(ex["சுக்கிரன்"].r), "உதாரணம்: சுக்கிரன் ஆட்சி");
ok((ex["ராகு"].r + 6) % 12 === ex["கேது"].r && ex["ராகு"].d === ex["கேது"].d, "உதாரணம்: ராகு–கேது எதிர்");
const sunL = ex["சூரியன்"].r * 30 + ex["சூரியன்"].d, angle = (p) => { const d = Math.abs(ex[p].r * 30 + ex[p].d - sunL) % 360; return Math.min(d, 360 - d); };
ok(angle("புதன்") <= 28 && angle("சுக்கிரன்") <= 47, "உதாரணம்: புதன்/சுக்கிரன் சூரியனிலிருந்து சாத்தியமான தூரம்");
const moonL = ex["சந்திரன்"].r * 30 + ex["சந்திரன்"].d;
ok(NAKS[Math.floor(moonL / (40 / 3))] === "பூராடம்", "உதாரணம்: சந்திரன் பூராடம்");

// ஒவ்வொரு பாடமும்
const visible = (html) => html
  .replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ")
  .replace(/<head>[\s\S]*?<\/head>/, " ")
  .replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ");
const HARSH = /மரணம்|மரண யோகம்|ஆயுள் கணிப்பு|அகால|உயிருக்கு ஆபத்து|ரத்தினம் அணியுங்கள்|அணிய வேண்டும்/;
for (const l of lessons) {
  const tag = `பாடம் ${l.n} (${l.slug})`;
  for (const k of ["title", "short", "whyShort", "why", "body"]) ok(typeof l[k] === "string" && l[k].trim().length > 10, `${tag}: ${k}`);
  ok(Array.isArray(l.learn) && l.learn.length >= 3, `${tag}: learn ≥3`);
  ok(Array.isArray(l.recap) && l.recap.length >= 4, `${tag}: recap ≥4`);
  ok(typeof l.mind === "string" && l.mind.replace(/<[^>]+>/g, "").length >= 120, `${tag}: "மனமும் ஜோதிடமும்" பெட்டி (≥120 எழுத்து)`);
  ok(l.why.replace(/<[^>]+>/g, "").length >= 200, `${tag}: "ஏன் தேவை" விரிவாக (≥200 எழுத்து)`);
  ok(Number.isInteger(l.stage) && l.stage >= 0 && l.stage < STAGES.length, `${tag}: stage`);
  ok(Array.isArray(l.quiz) && l.quiz.length === 5, `${tag}: 5 கேள்விகள்`);
  (l.quiz || []).forEach((q, i) => {
    ok(Array.isArray(q.opts) && q.opts.length === 4 && Number.isInteger(q.a) && q.a >= 0 && q.a < 4 && q.why && q.q, `${tag}: கேள்வி ${i + 1} அமைப்பு`);
    ok(new Set(q.opts).size === q.opts.length, `${tag}: கேள்வி ${i + 1} விடைகள் தனித்தவை`);
  });
  ok(new Set((l.quiz || []).map((q) => q.a)).size >= 2, `${tag}: சரியான விடை இடம் மாறுபடுகிறது`);
  const f = join(ROOT, "public", "learn", `${l.slug}.html`);
  ok(existsSync(f), `${tag}: HTML உருவானது`);
  const html = readFileSync(f, "utf8");
  const figs = (html.match(/<figure class="fig">/g) || []).length;
  ok(figs >= 2, `${tag}: வரைபடம் ≥2 (${figs})`);
  ok(!/undefined|NaN|\[object/.test(visible(html)), `${tag}: undefined/NaN இல்லை`);
  const latin = visible(html).match(/[A-Za-z]{2,}/g);
  ok(!latin, `${tag}: ஆங்கில எழுத்து இல்லை ${latin ? latin.slice(0, 5).join(",") : ""}`);
  ok(!HARSH.test(visible(html)), `${tag}: கடுஞ்சொல்/விதிமீறல் இல்லை`);
  ok(/data-learn-why/.test(html) && /data-learn-quiz/.test(html), `${tag}: "ஏன் தேவை" + தேர்வுப் பகுதி`);
  for (const m of html.matchAll(/href="(\/learn\/[^"#?]+)"/g)) {
    const p = m[1].endsWith("/") ? m[1] + "index.html" : m[1] + ".html"; // Pages: நீட்டிப்பு இல்லாத முகவரி
    ok(existsSync(join(ROOT, "public", p)), `${tag}: இணைப்பு ${m[1]}`);
  }
  const img = `${l.slug.slice(0, 2)}.webp`;
  ok(existsSync(join(ROOT, "learn-src", "img", img)) && html.includes(`/learn/img/${img}`), `${tag}: தலைப்புப் படம் ${img}`);
  if (l.app) ok(["/", "/?open=daily", "/?open=calendar"].includes(l.app.href), `${tag}: app இணைப்பு`);
}
const idx = readFileSync(join(ROOT, "public", "learn", "index.html"), "utf8");
ok((idx.match(/data-learn-lesson=/g) || []).length === lessons.length, "முதல் பக்கம்: எல்லாப் பாடங்களும்");
ok(!visible(idx).match(/[A-Za-z]{2,}/), "முதல் பக்கம்: ஆங்கில எழுத்து இல்லை");
ok(existsSync(join(ROOT, "public", "learn", "img", "cover.webp")) && idx.includes("/learn/img/cover.webp"), "முதல் பக்கம்: தலைப்புப் படம்");
ok(/data-learn-mindset/.test(idx), "முதல் பக்கம்: கற்கும் மனநிலை பகுதி");
const sm = readFileSync(join(ROOT, "public", "sitemap.xml"), "utf8");
ok((sm.match(/<loc>/g) || []).length === lessons.length + 2, "sitemap: எல்லாப் பக்கங்களும்");

// ── கருத்து-உரிமை (BOOK-PLAN §3): ஒரு கருத்து ஒரே பாடத்தில் மட்டும்; முன்னோக்குப் பயன்பாடு இல்லை; உரிமையற்ற பயன்பாடு இல்லை
{
  const strip = (h) => h.replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
  const heads = lessons.map((l) => [...l.body.matchAll(/<h([23])>([\s\S]*?)<\/h\1>/g)].map((m) => strip(m[2])));
  const owned = {};
  for (const [id, c] of Object.entries(CONCEPTS)) {
    ok(Number.isInteger(c.owner) && c.owner >= 1 && c.owner <= lessons.length, `கருத்து ${id}: உரிமை அத்தியாயம் உள்ளது`);
    ok(c.heading instanceof RegExp && c.term, `கருத்து ${id}: தலைப்பு + சொல்`);
    (owned[c.owner] ||= []).push(id);
    // தலைப்பு உரிமைப் பாடத்தில் இருக்க வேண்டும்; வேறு எந்தப் பாடத்திலும் இருக்கக் கூடாது (நகல்)
    const where = heads.map((hs, i) => (hs.some((h) => c.heading.test(h)) ? i + 1 : 0)).filter(Boolean);
    ok(where.length === 1 && where[0] === c.owner, `கருத்து ${id}: தலைப்பு உரிமைப் பாடம் ${c.owner}-இல் மட்டும் (உள்ள இடம்: ${where.join(",") || "இல்லை"})`);
    // முன்னோக்குப் பயன்பாடு: kw முந்தைய பாடத்தில் வந்தால் அதே பத்தியில் "பாடம் <owner>" சுட்டு
    if (c.kw) {
      for (let i = 0; i < c.owner - 1; i++) {
        const paras = (lessons[i].body + " " + lessons[i].why).split(/<\/(?:p|li|td|th|tr|table|ul|ol|h2|h3|div)>/).map(strip);
        for (const p of paras) if (c.kw.test(p)) ok(new RegExp(`பாடம் ${c.owner}(?!\\d)`).test(p), `பாடம் ${i + 1}: "${id}" முன்னோக்குப் பயன்பாடு — "பாடம் ${c.owner}" சுட்டு இல்லை: ${p.slice(0, 60)}`);
      }
    }
  }
  for (let n = 1; n <= lessons.length; n++) ok((owned[n] || []).length >= 1, `பாடம் ${n}: குறைந்தது ஒரு கருத்தை உரிமையாகக் கொண்டுள்ளது`);
  for (const [n, ids] of Object.entries(USES)) {
    ok(new Set(ids).size === ids.length, `பாடம் ${n}: USES-இல் இரட்டிப்பு இல்லை`);
    for (const id of ids) {
      ok(!!CONCEPTS[id], `பாடம் ${n}: பயன்படுத்தும் கருத்து ${id} பதிவில் உள்ளது`);
      if (CONCEPTS[id]) ok(CONCEPTS[id].owner < Number(n), `பாடம் ${n}: ${id} முன்பே (பாடம் ${CONCEPTS[id].owner}) கற்றது`);
    }
  }
}

console.log(`learn: ${pass} சரி, ${fail} தவறு`);
if (fail) process.exit(1);
