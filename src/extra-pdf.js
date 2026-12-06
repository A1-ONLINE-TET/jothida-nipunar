// கட்டண PDF — குழந்தைப் பெயர் அறிக்கை · நிகழ்வு முகூர்த்த அறிக்கை (2026-12-05). தரவு சேவையகத்திலிருந்து (worker/src/reports-extra.js);
// இங்கே HTML வரைதல் மட்டும் — எல்லா PDF-இன் அதே கூடு (`pdfShellHtml`, pro தோற்றம்; class-கள் sec/sec-hd/sec-in, table.pt, box, olabox).
import { pdfShellHtml, pdfArtUrl } from "./report-render.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sec = (title, inner) => `<div class="sec"><div class="sec-hd"><span>${esc(title)}</span></div><div class="sec-in">${inner}</div></div>`;
const box = (tone, html) => `<div class="box ${tone}">${html}</div>`;
const fmtDay = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("ta-IN", { day: "numeric", month: "long", year: "numeric" }); };
const today = () => new Date().toLocaleDateString("ta-IN", { day: "numeric", month: "long", year: "numeric" });
const shell = (o) => pdfShellHtml({ pro: true, logoUrl: `${o.origin}/logo/sathya-astro.webp`, generatedOn: today(), ...o });

function daysTable(rows, withTime) {
  const head = `<tr><th>நாள்</th><th>கிழமை</th><th>தமிழ்த் தேதி</th><th>திதி · நட்சத்திரம்</th>${withTime ? "<th>நல்ல நேரம்</th><th>ராகு காலம்</th>" : "<th>குறிப்பு</th>"}</tr>`;
  const body = rows.map((r, i) => `<tr${i % 2 ? ' class="alt"' : ""}><td><b>${esc(fmtDay(r.iso))}</b></td><td>${esc(r.weekday)}</td><td>${esc(r.tamil)}</td><td>${esc(`${r.paksham} ${r.tithi}`)}<br>${esc(r.nakshatra)}</td>${withTime ? `<td>${esc(r.good || "—")}</td><td>${esc(r.rahu || "—")}</td>` : `<td>${esc((r.why || []).join(" · "))}</td>`}</tr>`).join("");
  return `<table class="pt"><thead>${head}</thead><tbody>${body}</tbody></table>`;
}
const whyList = (rows) => `<div class="doc-ul">${rows.map((r) => `<div class="olabox"><b>${esc(fmtDay(r.iso))}</b> — ${esc((r.why || []).join(" · "))}</div>`).join("")}</div>`;
const placeNote = (r) => (r.place === "chennai" ? `<div class="olabox">நேரங்கள் சென்னை உதயத்தின்படி — உங்கள் ஊரில் சில நிமிடம் வேறுபடலாம்.</div>` : "");

/**
 * குழந்தைப் பெயர் அறிக்கை. names = { letter, sounds: ["சு", …], m: {n:[],c:[],t:[]}, f: {n:[],c:[],t:[]} } (பெயர்த் திரையின் அதே பட்டியல்)
 */
export function namingPdfHtml(r, names, origin = "") {
  const STY = [["n", "நவீனம்"], ["c", "நடுத்தரம்"], ["t", "பாரம்பரியம்"]];
  const nameBlock = (g) => STY.filter(([k]) => (names[g][k] || []).length).map(([k, lab]) => `<div class="sub-h">${lab}</div><div class="olabox">${(names[g][k] || []).map(esc).join(" · ")}</div>`).join("") || `<div class="olabox">இந்த எழுத்தில் பட்டியலில் பெயர் இல்லை — அதே ஒலிக் குடும்ப எழுத்துகளைப் பாருங்கள்.</div>`;
  const info = `<table class="pt"><tbody>
    <tr><td>நட்சத்திரம்</td><td><b>${esc(r.nakshatra)} — ${r.pada}ஆம் பாதம்</b></td></tr>
    <tr class="alt"><td>ராசி</td><td><b>${esc(r.rashi)}</b></td></tr>
    <tr><td>பெயர் எழுத்து</td><td><b>${esc(names.letter)}</b>${names.sounds && names.sounds.length ? ` (இதே ஒலி: ${names.sounds.map(esc).join(", ")})` : ""}</td></tr></tbody></table>`;
  const days = r.good.length
    ? daysTable(r.good, true) + whyList(r.good)
    : box("care", `<b>அடுத்த ${r.days} நாளில் முழுமையாகப் பொருந்தும் நாள் இல்லை.</b>`);
  const mid = r.mid && r.mid.length ? `<div class="sub-h">ஓரளவு பொருந்தும் நாட்கள்</div>${daysTable(r.mid, false)}` : "";
  const first = r.good[0];
  const body = [
    sec("நட்சத்திர விவரம்", info),
    sec("ஆண் குழந்தைப் பெயர்கள்", nameBlock("m")),
    sec("பெண் குழந்தைப் பெயர்கள்", nameBlock("f")),
    sec("பெயர் சூட்டல் நல்ல நாட்கள்", (first ? box("good", `<b>முதல் நல்ல நாள்: ${esc(fmtDay(first.iso))} (${esc(first.weekday)})</b>${first.good ? ` — நல்ல நேரம் ${esc(first.good)}` : ""}`) : "") + days + mid + placeNote(r)),
    sec("குறிப்பு", `<div class="olabox">பெயர்கள் பரிந்துரைகள் மட்டுமே — இறுதித் தேர்வு குடும்பத்தினுடையது. பெயர் சூட்டும் நாளில் ராகு காலம், எமகண்டம் தவிர்த்து நல்ல நேரத்தில் தொடங்குங்கள்.</div>`),
  ].join("");
  return shell({ origin, title: "குழந்தைப் பெயர் அறிக்கை", name: `${r.nakshatra} · ${r.pada}ஆம் பாதம்`, sub: "பெயர் எழுத்து · பெயர்கள் · பெயர் சூட்டல் நாட்கள் · ஜோதிட நிபுணர் · தமிழ் நண்பன் அஸ்ட்ரோ", theme: "full", heroUrl: pdfArtUrl("children", origin), bodyHtml: body });
}

const ACT_ART = { marriage: "marriage", house: "property", vehicle: "wealth", travel: "foreign", business: "business", gold: "wealth" };
/** நிகழ்வு முகூர்த்த அறிக்கை (6 மாதம்) */
export function muhurthamPdfHtml(r, personName, origin = "") {
  const first = r.good[0];
  const end = (() => { const [y, m, d] = r.start.split("-").map(Number); const e = new Date(y, m - 1 + r.months, d - 1); return e.toLocaleDateString("ta-IN", { day: "numeric", month: "long", year: "numeric" }); })();
  const summary = r.good.length
    ? box("good", `<b>${esc(fmtDay(r.start))} முதல் ${esc(end)} வரை ${r.label} செய்ய ${r.good.length} நல்ல நாட்கள்.</b>${first ? ` முதல் நல்ல நாள்: ${esc(fmtDay(first.iso))} (${esc(first.weekday)}).` : ""}`)
    : box("care", `<b>இந்தக் காலத்தில் ${r.label} செய்ய முழுமையாகப் பொருந்தும் நாள் இல்லை.</b>`);
  const body = [
    sec("சுருக்கம்", summary + `<table class="pt"><tbody><tr><td>நட்சத்திரம்</td><td><b>${esc(r.nakshatra)}</b></td></tr><tr class="alt"><td>ராசி</td><td><b>${esc(r.rashi)}</b></td></tr></tbody></table>`),
    r.good.length ? sec(`${r.label} — நல்ல நாட்களும் நேரமும்`, daysTable(r.good, true) + placeNote(r)) : "",
    r.good.length ? sec("ஒவ்வொரு நாளும் ஏன் நல்லது", whyList(r.good)) : "",
    r.mid && r.mid.length ? sec("ஓரளவு பொருந்தும் நாட்கள்", daysTable(r.mid, false)) : "",
    sec("குறிப்பு", `<div class="olabox">ராகு காலம், எமகண்டம் தவிர்த்து நல்ல நேரத்தில் தொடங்குங்கள்.${r.activity === "marriage" ? " திருமணத்துக்கு மணமக்கள் இருவரின் நட்சத்திரத்துக்கும் பொருந்தும் நாளை ஜோதிடரிடம் உறுதி செய்யுங்கள்." : ""}</div>`),
  ].join("");
  return shell({ origin, title: `${r.label} முகூர்த்த அறிக்கை`, name: personName || `${r.nakshatra} நட்சத்திரம்`, sub: `${r.nakshatra} · ${r.rashi} · ${r.months} மாதம் · ஜோதிட நிபுணர் · தமிழ் நண்பன் அஸ்ட்ரோ`, theme: "full", heroUrl: pdfArtUrl(ACT_ART[r.activity] || "full", origin), bodyHtml: body });
}
