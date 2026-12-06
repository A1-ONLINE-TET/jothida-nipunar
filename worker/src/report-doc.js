// ═══════════════════════════════════════════════════════════════════════════
// முழு ஜாதக அறிக்கை — ஆவணம் (2026-12-02)
// engine-இன் எல்லா மதிப்புகளையும் ஜோதிடர் நேரில் சொல்வது போன்ற தமிழ் உரையாக
// அமைக்கும். AI இல்லை — ஒவ்வொரு வாக்கியமும் கணக்கிட்ட நிலையிலிருந்து; உரை
// அட்டவணைகள் `report-text.js`-இல். வெளியீடு = { title, name, meta, chapters[] };
// client (`App.jsx` `renderDoc`) அதை PDF-ஆக வரையும் (சக்கரங்கள் client-இல்).
//
// அமைப்பு: chapter = { key, title, lead?, sections: [ section ] }
//   section = { title?, paras?: string[], list?: string[], table?: { head, rows },
//               boxes?: [{ tone: good|care|neutral|info, title?, text }], chart?: {...} }
// சேவையகம்: `/api/report/full` (உரிமம் full/super). சோதனை `scripts/test-report.mjs`.
// ═══════════════════════════════════════════════════════════════════════════
import { computeFullReport, computeIntegrated, taGenitive } from "./compute.js";
import { computeRemedyPlan } from "./remedy.js";
import { computePersonality, personalityForNeed, behaviorLine } from "../../src/psychology.js";
import { kindText } from "../../src/kind-tone.js";
import { RASHIS, RASHI_LORD_NAME, NAKSHATRAS, getNakshatraLord, GRAHA_FRIENDSHIP, civilNow, setEngineTimezone } from "../../src/engine.js";
import { PLANET_IN_HOUSE } from "../../src/bhava-phalam.js";
import {
  voc, nm, LAGNA_TRAITS, MOON_TRAITS, NAK_TRAITS, WEEKDAY_TRAITS, TITHI_TRAITS, YOGA_TRAITS, KARANA_TRAITS,
  HOUSE_SPEECH, PLANET_SPEECH, DIGNITY_SPEECH, LORD_IN_HOUSE, DASHA_SPEECH, DASHA_HOUSE_SPEECH, BHUKTI_RELATION, FRIEND_SPEECH, VARGA_PURPOSE,
} from "./report-text.js";

const TA_MONTHS = ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"];
const TA_DAYS = ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"];
const PLANETS7 = ["சூரியன்", "சந்திரன்", "செவ்வாய்", "புதன்", "குரு", "சுக்கிரன்", "சனி"];
const NATURAL_BENEFIC = new Set(["குரு", "சுக்கிரன்", "சந்திரன்", "புதன்"]);
const ORD = (n) => `${n}ஆம்`;
const d2 = (n) => String(n).padStart(2, "0");

const toDate = (d) => (d instanceof Date ? d : d ? new Date(d) : null);
/** நாள் — "29 ஜனவரி 1981" (wall-clock Date) */
export const fmtD = (d) => { const x = toDate(d); return x && !isNaN(x) ? `${x.getDate()} ${TA_MONTHS[x.getMonth()]} ${x.getFullYear()}` : "—"; };
/** மாதம் ஆண்டு — "ஆகஸ்ட் 2029" */
export const fmtMY = (d) => { const x = toDate(d); return x && !isNaN(x) ? `${TA_MONTHS[x.getMonth()]} ${x.getFullYear()}` : "—"; };
const fmtDMY = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || "")); return m ? `${Number(m[3])} ${TA_MONTHS[Number(m[2]) - 1]} ${m[1]}` : String(iso || "—"); };
const to24 = (s) => String(s || "").replace(/(\d{1,2}):(\d{2})\s*(AM|PM)/gi, (_, h, m, ap) => { let hh = Number(h) % 12; if (/pm/i.test(ap)) hh += 12; return `${d2(hh)}:${m}`; });
const yrs = (a, b) => { const x = toDate(a), y = toDate(b); if (!x || !y) return ""; const v = (y - x) / (365.25 * 86400000); return v >= 1 ? `${Math.round(v * 10) / 10} ஆண்டு` : `${Math.round(v * 12)} மாதம்`; };

// உரை — கனிவான தொனி + emoji/குறியீடு நீக்கம் + "—" இரட்டை இடைவெளி சுத்தம்
const clean = (s) => String(s ?? "").replace(/↔/g, "–").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}☉☽♂☿♃♀♄☊☋℞]/gu, "").replace(/\s{2,}/g, " ").replace(/\s+([,.;:])/g, "$1").trim();
const P = (...parts) => kindText(clean(parts.filter(Boolean).join(" ")));
const P1 = (s) => P(s);
const CELL_WORD = { "பலவீனம்": "பலம் குறைவு", "அசுபம்": "கவனம்", "தோல்வி": "தாமதம்" };
const cell = (c) => { const x = clean(c); return CELL_WORD[x] || x; };
// ── block builders — section = { title?, blocks: [ {type, …} ] } (வரிசை அப்படியே வரையப்படும்) ──
const B = {
  paras: (arr) => ({ type: "paras", items: arr.filter(Boolean).map(P1) }),
  list: (arr, title) => ({ type: "list", title: title ? clean(title) : undefined, items: arr.filter(Boolean).map(P1) }),
  table: (head, rows, title) => ({ type: "table", title: title ? clean(title) : undefined, head: head.map(clean), rows: rows.map((r) => r.map((c) => cell(c))) }),
  boxes: (arr) => ({ type: "boxes", items: arr.filter(Boolean).map((b) => ({ tone: b.tone || "neutral", title: b.title ? clean(b.title) : undefined, text: P(b.text) })) }),
  chart: (c) => ({ type: "chart", ...c }),
};
const sec = (title, ...blocks) => ({ title: title ? clean(title) : undefined, blocks: blocks.filter((b) => b && ((b.items && b.items.length) || (b.rows && b.rows.length) || b.type === "chart")) });
const paras = (title, arr) => sec(title, B.paras(arr));
const list = (title, arr) => sec(title, B.list(arr));
const table = (title, head, rows) => sec(title, B.table(head, rows));
const boxes = (title, arr) => sec(title, B.boxes(arr));

const houseFrom = (fromIdx, toIdx) => ((toIdx - fromIdx + 12) % 12) + 1;
const factorText = (f) => (typeof f === "string" ? f : f && (f.text || f.desc)) || "";
const relation = (a, b) => { const fr = GRAHA_FRIENDSHIP[a]; if (!fr) return "neutral"; if (fr.friends?.includes(b)) return "friend"; if (fr.enemies?.includes(b)) return "enemy"; return "neutral"; };
const toneOfColor = (c) => { const k = String(c || "").toLowerCase(); return k === "#0d7a30" || k === "#2e7d5b" ? "good" : k === "#cc1a1a" || k === "#c0564f" ? "care" : "neutral"; };
const toneOf = (w) => (typeof w === "number" ? (w > 0 ? "good" : w < 0 ? "care" : "neutral") : "neutral");


/** லக்னவாரி இயல்பு — ஒரு வாக்கியம் (யோககாரகன்/சுபன்/பாபன்/சமம்/சார்பு) */
function natureLine(ta, fn) {
  const owns = fn.owns?.length ? ` (${fn.owns.map(ORD).join(", ")} வீட்டு அதிபதி)` : "";
  const n = fn.nature;
  if (n === "யோககாரகன்") return `உங்கள் லக்னத்துக்கு ${ta} யோககாரகன்${owns} — நன்மை செய்யும் முதன்மைக் கிரகம்; இவரின் தசை, புக்தி காலங்கள் உயர்வு தரும்.`;
  if (n === "சுபன்") return `உங்கள் லக்னத்துக்கு ${ta} சுபன்${owns} — நன்மை செய்யும் கிரகம்.`;
  if (n === "பாபன்") return `உங்கள் லக்னத்துக்கு ${ta} பாபன்${owns} — பொறுப்புகளும் பாடங்களும் வழியே வளர்ச்சி தரும் கிரகம்; இவரின் காலங்களில் விழிப்பு தேவை.`;
  if (n === "சமம்") return `உங்கள் லக்னத்துக்கு ${ta} நடுநிலை${owns} — நன்மையும் பொறுப்பும் கலந்து தரும் கிரகம்.`;
  if (n === "சார்பு" || /^(ராகு|கேது)$/.test(ta)) return `${ta} நிழல் கிரகம் — அமர்ந்த ராசியின் அதிபதியின் இயல்பில் செயல்படும்.`;
  return `உங்கள் லக்னத்துக்கு ${ta} ${n}${owns}.`;
}
/** engine காரணி உரையைப் பேச்சு வழக்காக்கு — எண்/சூத்திரக் குறிப்புகள் நீக்கம் (CLAUDE.md "விளக்கம் வேண்டாம்") */
function tidy(s) {
  return String(s || "")
    .replace(/\s*\(\d+\s*\/\s*\d+\s*ரூபா\)/g, "")
    .replace(/(\d+)ஆம் வீட்டு ராசியில் சர்வாஷ்டகவர்க்கம் \d+ பிந்து — ஆதரவு (\S+)/g, "$1ஆம் வீட்டுக்கு அஷ்டகவர்க்க ஆதரவு $2")
    .replace(/சர்வாஷ்டகவர்க்கம்\s*\d+\s*பிந்து\s*\((குறைவு|வலு|நடுத்தரம்)\)/g, "அஷ்டகவர்க்க ஆதரவு $1")
    .replace(/சர்வாஷ்டகவர்க்கம்\s*\d+\s*பிந்து/g, "அஷ்டகவர்க்க ஆதரவு")
    .replace(/(\d+)-ஆம் வீட்டின் சர்வாஷ்டகவர்க்கம் \d+ — (\S+) (வலு|குறை)/g, "$1-ஆம் வீட்டுக்கு அஷ்டகவர்க்க ஆதரவு — $2 $3")
    .replace(/\s*\(≥\s*\d+\)|\s*\(≤\s*\d+\)/g, "")
    .replace(/\s*வலு\s*\d+%/g, " வலுவாக").replace(/\s*பலம்\s*\d+%/g, " பலத்துடன்").replace(/\s*\(\d+(\.\d+)?\s*\/\s*10\)/g, "")
    .replace(/(\d+)-ஆம் வீடு \(([^)]+)\) அஷ்டகவர்க்க ஆதரவு(?![ ]*(குறைவு|வலு|நடுத்தரம்|—))/g, "$1-ஆம் வீட்டுக்கு ($2) அஷ்டகவர்க்க ஆதரவு உண்டு")
    .replace(/செயல்முறை பாபன்/g, "பாபன்").replace(/செயல்முறை சுபன்/g, "சுபன்")
    .replace(/ஷட்பலத்தில் தேவையை எட்டுகிறார்/g, "போதிய பலத்துடன் உள்ளார்").replace(/ஷட்பலத்தில் தேவையை எட்டவில்லை/g, "பலம் குறைந்துள்ளார்")
    .trim();
}

/**
 * முழு அறிக்கை ஆவணம்.
 * @param h buildHoroscope வெளியீடு  @param birth normalizeBirth வெளியீடு (name, dob, tob, pob, gender)
 * @param opts { now?: Date }  (சோதனைக்கு நிலையான "இன்று")
 */
// "கொடுத்த விவரம்" நேரம்: பயனர் தட்டச்சு செய்த 12-மணி வடிவம்; இல்லையேல் time24-இலிருந்து அதே வடிவம்
// (முன்பு 24-மணி நேரத்துடன் காலை/மாலை சேர்ந்து "14:30 மாலை" என வந்தது).
function tob12(birth) {
  if (birth.tob) return { tob: birth.tob, ampm: birth.ampm || (Number(String(birth.time24).split(":")[0]) >= 12 ? "PM" : "AM") };
  const [h, mi] = String(birth.time24 || "06:00").split(":").map(Number);
  const hh = Number.isFinite(h) ? h : 6, mm = Number.isFinite(mi) ? mi : 0;
  return { tob: `${hh % 12 || 12}:${String(mm).padStart(2, "0")}`, ampm: hh >= 12 ? "PM" : "AM" };
}

export function buildFullReportDoc(h, birth, opts = {}) {
  const R = computeFullReport(h, birth);
  let IG = null; try { IG = computeIntegrated(h, birth, null); } catch (_) { IG = null; }
  let plan = null; try { plan = computeRemedyPlan(h, R, birth); } catch (_) { plan = null; }
  // "இப்போது" = ஜாதகரின் நேர மண்டலத்தின் கடிகாரம் (சேவையகம் UTC — new Date() எனில் IST 05:30 வரை நேற்றைய தேதி, புக்தி மாற்றம் 5½ மணி தாமதம்).
  // பரிகாரத் திட்டம் engine மண்டலத்தை IST ஆக்குவதால் அதன் பின் மீண்டும் அமை.
  setEngineTimezone(Number.isFinite(birth.tzOffset) ? birth.tzOffset : 5.5);
  const now = opts.now instanceof Date ? opts.now : civilNow();
  const name = nm(birth.name);
  const V = voc(birth.name);
  const pl = h.placements;
  const byName = Object.fromEntries(pl.map((p) => [p.ta, p]));
  const lagnaIdx = h.lagna;
  const lordOfHouse = (n) => RASHI_LORD_NAME[(lagnaIdx + n - 1) % 12];
  const rashiOfHouse = (n) => RASHIS[(lagnaIdx + n - 1) % 12];
  const occupantsOf = (n) => pl.filter((p) => p.house === n);
  const dignityOf = (ta) => (R.grahaBala || []).find((g) => g.ta === ta)?.status || "";
  const fnOf = (ta) => (R.functionalNature || {})[ta] || null;
  const unifiedOf = (ta) => (R.unifiedStrength || []).find((u) => u.ta === ta) || null;
  const avOf = (ta) => (R.avasthasData || []).find((a) => a.ta === ta) || null;
  const moon = byName["சந்திரன்"];
  const gender = birth.gender === "ஆண்" ? "m" : birth.gender === "பெண்" ? "f" : null;
  const spouseWord = gender === "m" ? "மனைவி" : gender === "f" ? "கணவர்" : "வாழ்க்கைத் துணை";

  // பாவ வாசிப்பு (bhavaPhalam → வீட்டெண் வாரியாக)
  const readings = {};
  for (const a of R.bhavaPhalam?.areas || []) for (const hr of a.houseReadings || []) if (!readings[hr.houseNum]) readings[hr.houseNum] = hr;
  // பார்வை — பாரம்பரிய விதி (எல்லா கிரகம் 7; செவ்வாய் 4,8; குரு 5,9; சனி 3,10) — readings இல்லாத வீடுகளுக்கு
  const aspectsOn = (n) => pl.filter((p) => !["ராகு", "கேது"].includes(p.ta)).filter((p) => {
    const d = houseFrom(p.house - 1, n - 1); // p.house → n (1..12 எண்ணிக்கை)
    return d === 7 || (p.ta === "செவ்வாய்" && (d === 4 || d === 8)) || (p.ta === "குரு" && (d === 5 || d === 9)) || (p.ta === "சனி" && (d === 3 || d === 10));
  });

  const chapters = [];

  // ── 1. முகவுரை ──────────────────────────────────────────────────────────────
  chapters.push({
    key: "intro", title: "முகவுரை",
    sections: [
      paras(null, [
        `${V}, வணக்கம். ${fmtDMY(birth.dobISO)} அன்று ${to24(birth.time24)} மணிக்கு ${birth.pob ? birth.pob + "-இல்" : ""} நீங்கள் பிறந்த கணத்தில் வானில் இருந்த கிரக நிலைகளை அடிப்படையாகக் கொண்டு இந்த அறிக்கை தயாரிக்கப்பட்டுள்ளது. ${h.lagnaName} லக்னம், ${h.moonRashi} ராசி, ${h.nakshatra} நட்சத்திரம் ${ORD(h.nakshatraPada || 1)} பாதம் — இதுவே உங்கள் ஜாதகத்தின் அடையாளம்.`,
        `இந்த அறிக்கையில் உங்கள் உடல்–மனம்–குணம், பன்னிரண்டு வீடுகளின் பலன்கள், ஒன்பது கிரகங்களின் நிலை, யோகங்கள், திருமணம்–தொழில்–செல்வம்–ஆரோக்கியம் உள்ளிட்ட பன்னிரண்டு வாழ்க்கைப் பிரிவுகள், ஒவ்வொரு தசை–புக்தியின் காலமும் பலனும், இப்போதைய கோசாரம், பரிகாரங்கள் — எல்லாம் வரிசையாக உள்ளன. ஒவ்வொரு பகுதியும் தனியே படிக்கும்படி எழுதப்பட்டுள்ளது; முழுவதும் ஒரே மூச்சில் படிக்க வேண்டியதில்லை.`,
        `ஒரு ஜோதிடர் நேரில் சொல்வது போலவே — எது சாதகம், எது கவனம், எப்போது, என்ன செய்யலாம் — என்பதை மட்டும் நேரடியாகச் சொல்லியுள்ளோம். ஜாதகம் வாழ்வின் வரைபடம்; பயணம் உங்கள் கையில். கவனம் தேவை என்று சொல்லப்பட்ட இடங்கள் பயப்பட வேண்டியவை அல்ல — முன்கூட்டியே தெரிந்து திட்டமிடத் தரப்பட்ட குறிப்புகள்.`,
      ]),
    ],
  });

  // ── 2. பிறப்பு விவரம் & பஞ்சாங்கம் ──────────────────────────────────────────
  const dob = new Date(`${birth.dobISO}T00:00:00Z`); const wd = isNaN(dob) ? null : dob.getUTCDay();
  const tithiKey = String(h.tithi || "").replace("பௌர்ணமி/அமாவாசை", "பௌர்ணமி");
  chapters.push({
    key: "birth", title: "பிறப்பு விவரம் & பஞ்சாங்கம்",
    sections: [
      table("பிறப்பு விவரம்", ["விவரம்", "மதிப்பு"], [
        ["பெயர்", name],
        ["பிறந்த நாள்", `${fmtDMY(birth.dobISO)}${wd != null ? ` (${TA_DAYS[wd]}க்கிழமை)` : ""}`],
        ["பிறந்த நேரம்", to24(birth.time24)],
        ["பிறந்த இடம்", birth.pob || `${birth.lat.toFixed(2)}, ${birth.lon.toFixed(2)}`],
        ["லக்னம்", `${h.lagnaName} — ${h.lagnaNakshatra || ""} ${h.lagnaPada ? ORD(h.lagnaPada) + " பாதம்" : ""}`],
        R.chartMeta?.navamsaLagna ? ["நவாம்ச லக்னம்", R.chartMeta.navamsaLagna] : null,
        ["ராசி (சந்திரன்)", `${h.moonRashi}`],
        ["ஜென்ம நட்சத்திரம்", `${h.nakshatra} — ${ORD(h.nakshatraPada || 1)} பாதம் (அதிபதி ${getNakshatraLord(moon?.nakIdx ?? 0).name})`],
        ["சூரிய ராசி", h.sunSign || "—"],
        ["திதி", `${h.tithi || "—"} — ${String(h.paksham || "").replace(/\s*\(.*\)/, "")}`],
        ["யோகம் · கரணம்", `${h.yogam || "—"} · ${h.karanam || "—"}`],
        R.tamilDate ? ["தமிழ்த் தேதி", `${R.tamilDate.month} ${R.tamilDate.day}`] : null,
        ["அயனாம்சம்", R.chartMeta?.ayanamsaKey === "lahiri" || !R.chartMeta?.ayanamsaKey ? "லாஹிரி (சித்ர பக்ஷ)" : String(R.chartMeta.ayanamsaKey) === "kp" ? "கிருஷ்ணமூர்த்தி" : String(R.chartMeta.ayanamsaKey) === "raman" ? "ராமன்" : String(R.chartMeta.ayanamsaKey) === "yukteshwar" ? "யுக்தேஸ்வர்" : "பேகன்–பிராட்லி"],
      ].filter(Boolean)),
      paras("பிறந்த நாளின் பலன்", [
        wd != null ? WEEKDAY_TRAITS[wd] : null,
        TITHI_TRAITS[tithiKey] ? `திதி ${tithiKey}: ${TITHI_TRAITS[tithiKey]}` : null,
        YOGA_TRAITS[h.yogam] ? `யோகம் ${h.yogam}: ${YOGA_TRAITS[h.yogam]}` : null,
        KARANA_TRAITS[h.karanam] ? `கரணம் ${h.karanam}: ${KARANA_TRAITS[h.karanam]}` : null,
        `${V}, பிறந்த நாள், திதி, யோகம், கரணம் — இந்த நான்கும் உங்கள் இயல்பின் அடிப்படைச் சாயலைச் சொல்கின்றன. விரிவான பலன்கள் லக்னம், கிரக நிலை, தசை என்று அடுத்த பகுதிகளில் வரும்.`,
      ]),
    ],
  });

  // ── 3. சக்கரங்கள் & ஸ்புடங்கள் ───────────────────────────────────────────────
  const nDegExact = h.lagnaFullLong != null ? h.lagnaFullLong % 30 : (h.lagnaDeg || 0);
  const navLagna = (lagnaIdx * 9 + Math.min(8, Math.floor(nDegExact / (30 / 9)))) % 12;
  chapters.push({
    key: "charts", title: "ராசி · நவாம்ச சக்கரங்கள் & கிரக ஸ்புடங்கள்",
    sections: [
      sec(null, B.chart({ kind: "rasi", title: "ராசி", lagnaIdx, planets: pl.map((p) => ({ ta: p.ta, rashi: p.rashi, rashiIdx: p.rashiIdx, nakIdx: p.nakIdx, nakshatraTa: p.nakshatraTa, pada: p.pada, isRetrograde: !!p.isRetrograde })) })),
      R.navamsaData ? sec(null, B.chart({ kind: "navamsa", title: "நவாம்சம்", lagnaIdx: navLagna, planets: R.navamsaData.map((p) => ({ ta: p.ta, navRashi: p.navRashi || p.rashi, navRashiIdx: p.navRashiIdx ?? p.rashiIdx })) })) : null,
      table("நிராயண கிரக ஸ்புடங்கள்", ["கிரகம்", "ராசி", "பாகை", "நட்சத்திரம் · பாதம்", "நட்சத்திர அதிபதி", "வீடு", "நிலை"], [
        ["லக்னம்", h.lagnaName, h.lagnaDMS || "", `${h.lagnaNakshatra || ""} · ${h.lagnaPada || ""}`, h.lagnaNakshatra ? getNakshatraLord(NAKSHATRAS.indexOf(h.lagnaNakshatra)).name : "", "1", ""],
        ...pl.map((p) => [p.ta, p.rashi, p.dms || "", `${p.nakshatraTa || ""} · ${p.pada || ""}`, getNakshatraLord(p.nakIdx).name, String(p.house), [dignityOf(p.ta), p.isRetrograde && !["ராகு", "கேது"].includes(p.ta) ? "வக்ரம்" : "", p.isCombust ? "அஸ்தங்கம்" : "", p.isStationary ? "நிலைத்த நிலை" : ""].filter(Boolean).join(", ")]),
      ]),
      paras(null, [`${V}, மேலே உள்ள அட்டவணை உங்கள் ஜாதகத்தின் மூலம். ஒவ்வொரு கிரகமும் எந்த ராசியில், எந்த நட்சத்திரத்தில், உங்கள் லக்னத்திலிருந்து எந்த வீட்டில் நிற்கிறது என்பதை இங்கே பார்க்கலாம். இதன் பொருள் என்ன என்பதை அடுத்த பகுதிகள் விரிவாகச் சொல்லும்.`]),
    ].filter(Boolean),
  });

  // ── 4. லக்னம் & ஆளுமை ────────────────────────────────────────────────────────
  const LT = LAGNA_TRAITS[h.lagnaName] || {};
  const lagnaLord = lordOfHouse(1); const ll = byName[lagnaLord];
  const lagnaOcc = occupantsOf(1);
  const NT = NAK_TRAITS[h.nakshatra] || {};
  const ak = (h.charaKarakas || []).find((k) => k.ta === "ஆத்மகாரகன்");
  chapters.push({
    key: "lagna", title: "லக்னம், ராசி, நட்சத்திரம் — உங்கள் ஆளுமை",
    sections: [
      paras(`${h.lagnaName} லக்னம்`, [
        `${V}, நீங்கள் பிறந்த நேரத்தில் கிழக்கு வானில் உதித்த ராசி ${h.lagnaName}. இதுவே உங்கள் உடலையும் ஆளுமையையும் வாழ்வின் திசையையும் முதலில் சொல்லும் இடம்.`,
        LT.body, LT.mind, LT.strength, LT.care,
      ]),
      paras("லக்னாதிபதியின் நிலை", [
        `உங்கள் லக்னாதிபதி ${lagnaLord}${ll ? `, ${ll.rashi} ராசியில் ${ORD(ll.house)} வீட்டில் (${ll.nakshatraTa} நட்சத்திரம்) நிற்கிறார்` : ""}. ${ll ? LORD_IN_HOUSE[1][ll.house] : ""}`,
        ll && DIGNITY_SPEECH[dignityOf(lagnaLord)] ? `${lagnaLord} இங்கே ${DIGNITY_SPEECH[dignityOf(lagnaLord)]}.${ll.isRetrograde && !["ராகு", "கேது"].includes(lagnaLord) ? " வக்ர கதியில் இருப்பதால் பலன்கள் சில நேரம் தாமதமாக, ஆனால் ஆழமாக வரும்." : ""}${ll.isCombust ? " சூரியனுக்கு அருகில் அஸ்தங்கமாக இருப்பதால் இந்தக் கிரகம் தரும் பலன்களுக்குக் கூடுதல் முயற்சி தேவை." : ""}` : null,
        unifiedOf(lagnaLord) ? `ஒட்டுமொத்தப் பலத்தில் ${lagnaLord} ${unifiedOf(lagnaLord).tier} நிலையில் — ${unifiedOf(lagnaLord).composite >= 60 ? "உங்கள் ஆளுமையும் உடல் வலிமையும் நன்றாகத் தாங்கும்" : unifiedOf(lagnaLord).composite >= 45 ? "ஆளுமை நடுத்தரமாகத் தாங்கும்; ஒழுங்கான பழக்கங்கள் அதை உயர்த்தும்" : "உடல் வலிமைக்கும் தன்னம்பிக்கைக்கும் தொடர் கவனம் தேவை; லக்னாதிபதிக்குப் பரிகாரம் உதவும்"}.` : null,
      ]),
      lagnaOcc.length ? paras("லக்னத்தில் நிற்கும் கிரகங்கள்", lagnaOcc.map((p) => `${p.ta} லக்னத்தில்: ${PLANET_IN_HOUSE[p.ta]?.[1] || ""}`)) : paras("லக்னத்தில் நிற்கும் கிரகங்கள்", [`உங்கள் லக்னத்தில் எந்தக் கிரகமும் இல்லை. அதனால் லக்னாதிபதி ${taGenitive(lagnaLord)} நிலையும், லக்னத்தைப் பார்க்கும் கிரகங்களும் உங்கள் ஆளுமையைத் தீர்மானிக்கும்.${aspectsOn(1).length ? ` லக்னத்தைப் பார்ப்பவர்கள்: ${aspectsOn(1).map((p) => p.ta).join(", ")}.` : ""}`]),
      paras(`${h.moonRashi} ராசி — மனம்`, [
        `உங்கள் சந்திரன் ${h.moonRashi} ராசியில், லக்னத்திலிருந்து ${ORD(moon?.house || 0)} வீட்டில். ${MOON_TRAITS[h.moonRashi] || ""}`,
        moon ? PLANET_IN_HOUSE["சந்திரன்"]?.[moon.house] : null,
      ]),
      paras(`${h.nakshatra} நட்சத்திரம் — இயல்பு`, [
        `உங்கள் ஜென்ம நட்சத்திரம் ${h.nakshatra}, ${ORD(h.nakshatraPada || 1)} பாதம்; அதிபதி ${getNakshatraLord(moon?.nakIdx ?? 0).name}. ${NT.trait || ""}`,
        NT.work ? `பொருந்தும் துறைகள்: ${NT.work}` : null,
        NT.care ? `கவனிக்க: ${NT.care}` : null,
      ]),
      ak ? paras("ஆத்மகாரகன்", [`உங்கள் ஜாதகத்தில் அதிக பாகை பெற்ற கிரகம் ${ak.planet} (${ak.rashi}) — இதுவே உங்கள் ஆத்மகாரகன். ${PLANET_SPEECH[ak.planet]?.karaka || ""} — இவை உங்கள் வாழ்வின் ஆழமான பாடங்கள். இந்தக் கிரகம் குறிக்கும் விஷயங்களில் நீங்கள் கற்கும் பாடங்களே உங்களை முழுமையாக்கும்.`]) : null,
    ].filter(Boolean),
  });

  // ── 4அ. ஆளுமை & உள்ளம் (psychology.js — கட்டம் 2, 2026-12-04; அதே 6 காரணி, புதிய கணக்கு இல்லை) ──
  try {
    const PS = computePersonality(h, R);
    if (PS) {
      // ஒரே வரி இரு பகுதிகளில் வராது (ஆடிட் 2026-12-04) — பகுதி வரிசையில் முதலில் வந்ததே நிற்கும்
      const seen = new Set();
      const uniq = (arr) => (arr || []).filter((x) => x && !seen.has(x) && seen.add(x));
      const need = (k) => uniq(personalityForNeed(PS, k) || []);
      chapters.push({
        key: "psych", title: "ஆளுமை & உள்ளம் — இயல்பு, பலம், போக்கு",
        sections: [
          paras("உங்கள் சாராம்சம்", [`${V}, உங்களுடையது ${PS.essence}`, PS.mind]),
          list("உங்கள் பலங்கள்", uniq(PS.strengths)),
          PS.soulPurpose ? paras("ஆன்ம நோக்கம்", [PS.soulPurpose]) : null,
          list("மேம்படுத்த வேண்டியவை", uniq(PS.growth)),
          list("உங்கள் நடத்தைப் போக்கு", uniq((PS.behavior || []).map(behaviorLine))),
          (PS.habits || []).length ? list("நடைமுறையில் உங்கள் பழக்கங்கள்", uniq(PS.habits)) : null,
          (PS.conjunctions || []).length ? list("சிறப்புக் கிரகச் சேர்க்கை", uniq(PS.conjunctions)) : null,
          list("உறவில் உங்கள் அணுகுமுறை", need("marriage")),
          list("வேலையில் உங்கள் அணுகுமுறை", need("career")),
          list("பணத்தில் உங்கள் அணுகுமுறை", need("wealth")),
          list("உடல்–மன நலத்தில் உங்கள் பழக்கம்", need("health")),
          paras("குறிப்பு", [PS.note]),
        ].filter(Boolean),
      });
    }
  } catch (_) { /* ஆளுமை இல்லாமலும் அறிக்கை முழுமை */ }

  // ── 5. ஒன்பது கிரகங்களின் நிலை ───────────────────────────────────────────────
  chapters.push({
    key: "planets", title: "ஒன்பது கிரகங்களின் நிலை",
    lead: `${V}, ஒவ்வொரு கிரகமும் வாழ்வின் ஒரு பகுதியைக் குறிக்கிறது. அது எந்த வீட்டில், எந்த நிலையில் நிற்கிறதோ அதன்படி அந்தப் பகுதி வெளிப்படும். கீழே ஒவ்வொரு கிரகத்தையும் தனியே பார்க்கலாம்.`,
    sections: pl.map((p) => {
      const PS = PLANET_SPEECH[p.ta] || {}; const fn = fnOf(p.ta); const u = unifiedOf(p.ta); const av = avOf(p.ta);
      const dg = dignityOf(p.ta); const ctx = (R.planetContext || []).find((c) => c.ta === p.ta);
      const strong = u ? u.composite >= 55 : (dg === "உச்சம்" || dg === "ஆட்சி" || dg === "மூலத்திரிகோணம்" || dg === "நட்பு வீடு");
      const isNode = ["ராகு", "கேது"].includes(p.ta);
      return Object.assign(paras(`${p.ta} — ${p.rashi}, ${ORD(p.house)} வீடு`, [
        `${p.ta} உங்கள் ஜாதகத்தில் ${p.rashi} ராசியில், ${p.nakshatraTa} நட்சத்திரம் ${ORD(p.pada)} பாதத்தில், லக்னத்திலிருந்து ${ORD(p.house)} வீட்டில் நிற்கிறார். ${p.ta} குறிப்பது: ${PS.karaka || ""}.`,
        !isNode && DIGNITY_SPEECH[dg] ? `நிலை: ${DIGNITY_SPEECH[dg]}.${p.isRetrograde ? " வக்ர கதி — பலன்கள் உள்நோக்கி, தாமதமாக ஆனால் ஆழமாக." : ""}${p.isCombust ? " அஸ்தங்கம் — இந்தக் கிரகத்தின் விஷயங்களில் கூடுதல் முயற்சி தேவை." : ""}` : null,
        fn && fn.nature ? natureLine(p.ta, fn) : null,
        PLANET_IN_HOUSE[p.ta]?.[p.house] ? `${ORD(p.house)} வீட்டில் ${p.ta}: ${PLANET_IN_HOUSE[p.ta][p.house]}` : null,
        ctx && ctx.chain?.length ? `மற்ற கிரகங்களின் தொடர்பு: ${ctx.chain.slice(0, 3).map((c) => c.text).join("; ")}.` : null,
        av && av.deeptadiDesc ? `அவஸ்தை ${av.deeptadi} — ${av.deeptadiDesc}.` : null,
        isNode ? `நல்ல பக்கம்: ${PS.good} கவனிக்க: ${PS.weak}` : strong ? PS.good : PS.weak,
      ]), { art: `graha:${p.ta}` }); // art = கிரகப் படம் (client: /pdf/graha/<n>.webp)
    }),
  });

  // ── 6. பன்னிரண்டு வீடுகளின் பலன் ─────────────────────────────────────────────
  chapters.push({
    key: "houses", title: "பன்னிரண்டு வீடுகளின் பலன்",
    lead: `${V}, லக்னத்திலிருந்து எண்ணும் பன்னிரண்டு வீடுகள் வாழ்வின் பன்னிரண்டு பகுதிகள். ஒவ்வொரு வீட்டின் அதிபதி எங்கே நிற்கிறார், அந்த வீட்டில் யார் நிற்கிறார், யார் பார்க்கிறார் — இவற்றால் அந்தப் பகுதியின் பலன் தீர்மானமாகும்.`,
    sections: Array.from({ length: 12 }, (_, i) => i + 1).map((n) => {
      const HS = HOUSE_SPEECH[n]; const lord = lordOfHouse(n); const lp = byName[lord]; const occ = occupantsOf(n); const rd = readings[n];
      const asp = rd ? (rd.aspectors || []) : aspectsOn(n).map((p) => ({ planet: p.ta, tone: NATURAL_BENEFIC.has(p.ta) ? "benefic" : "malefic", text: NATURAL_BENEFIC.has(p.ta) ? "நன்மை, பாதுகாப்பு — இவ்வீட்டின் பலன்கள் மேம்படும்" : "தாமதம், சோதனை — பலன்கள் உழைப்பிற்குப் பின்" }));
      const sav = R.ashtakavargaData?.sav?.[(lagnaIdx + n - 1) % 12];
      return paras(`${ORD(n)} வீடு — ${HS.name} (${rashiOfHouse(n)})`, [
        `${HS.intro} (${HS.topics}.)`,
        `இந்த வீட்டின் அதிபதி ${lord}${lp ? `, ${lp.rashi} ராசியில் ${ORD(lp.house)} வீட்டில் நிற்கிறார்` : ""}. ${lp ? LORD_IN_HOUSE[n]?.[lp.house] || "" : ""}${lp && DIGNITY_SPEECH[dignityOf(lord)] ? ` ${lord} ${DIGNITY_SPEECH[dignityOf(lord)]}.` : ""}`,
        occ.length ? `இந்த வீட்டில் நிற்பவர்கள்: ${occ.map((p) => p.ta).join(", ")}. ${occ.map((p) => `${p.ta} — ${PLANET_IN_HOUSE[p.ta]?.[n] || ""}`).join(" ")}` : `இந்த வீட்டில் எந்தக் கிரகமும் இல்லை; அதிபதி ${taGenitive(lord)} நிலையும் பார்வைகளும் பலனைத் தீர்மானிக்கும்.`,
        asp.length ? `இந்த வீட்டைப் பார்க்கும் கிரகங்கள்: ${asp.map((a) => `${a.planet} (${a.text})`).join("; ")}.` : null,
        typeof sav === "number" ? (sav >= 30 ? `இந்த வீட்டுக்கு அஷ்டகவர்க்க ஆதரவு வலுவானது — இப்பகுதியில் முயற்சிகள் எளிதில் பலன் தரும்.` : sav <= 24 ? `இந்த வீட்டுக்கு அஷ்டகவர்க்க ஆதரவு குறைவு — இப்பகுதியில் பொறுமையும் திட்டமிடலும் தேவை.` : `இந்த வீட்டுக்கு அஷ்டகவர்க்க ஆதரவு நடுத்தரம்.`) : null,
        rd && rd.bhavaBala?.verdict ? `வீட்டின் ஒட்டுமொத்த வலிமை: ${rd.bhavaBala.verdict}.` : null,
      ]);
    }),
  });

  // ── 7. யோகங்கள் & தோஷங்கள் ───────────────────────────────────────────────────
  const yogas = [...(R.mahapurushaYogas || []).map((y) => ({ name: y.name, type: "yoga", desc: `${y.planet} ${ORD(y.house)} வீட்டில் சொந்த/உச்ச ராசியில் — ${y.desc || "பஞ்ச மகாபுருஷ யோகம்: அந்தக் கிரகத்தின் குணங்கள் உயர்ந்த நிலையில் வெளிப்படும்"}` })), ...(R.classicalYogas || [])];
  const good = yogas.filter((y) => y.type !== "dosha"); const bad = yogas.filter((y) => y.type === "dosha");
  const cd = R.chevvaiDosham; const ks = R.kalaSarpa; const sani = R.planetTransitAnalysis?.sani;
  chapters.push({
    key: "yogas", title: "யோகங்கள் & தோஷங்கள்",
    sections: [
      paras(null, [`${V}, யோகம் என்பது கிரகங்களின் சிறப்பு இணைப்பு — வாழ்வில் ஒரு பகுதியை உயர்த்தும் கொடை. உங்கள் ஜாதகத்தில் ${good.length} யோகங்கள்${bad.length ? ` மற்றும் ${bad.length} கவனம் தேவைப்படும் அமைப்புகள்` : ""} உள்ளன.`]),
      good.length ? boxes("உங்கள் யோகங்கள்", good.map((y) => ({ tone: "good", title: y.name, text: `${y.desc || ""}${y.group ? ` (${y.group})` : ""}` }))) : null,
      bad.length ? boxes("கவனம் தேவைப்படும் அமைப்புகள்", bad.map((y) => ({ tone: "care", title: y.name, text: y.desc || "" }))) : null,
      cd ? boxes("செவ்வாய் தோஷம்", [{
        tone: cd.present && !cd.cancelled ? "care" : "good",
        title: cd.present ? (cd.cancelled ? "அமைப்பு உண்டு — நிவர்த்தி ஆகிவிட்டது" : `உண்டு — ${cd.severityText || ""}`) : "இல்லை",
        text: cd.present
          ? `செவ்வாய் ${cd.marsRashi} ராசியில் — லக்னத்திலிருந்து ${ORD(cd.marsHouseFromLagna)}, சந்திரனிலிருந்து ${ORD(cd.marsHouseFromMoon)}, சுக்கிரனிலிருந்து ${ORD(cd.marsHouseFromVenus)} வீடு. ${cd.cancelled ? `நிவர்த்திக் காரணம்: ${cd.cancelReason}. திருமணப் பொருத்தத்தில் இது தடை அல்ல.` : `${cd.remedy || ""} பொருத்தம் பார்க்கும்போது இதையும் கணக்கில் கொள்ளுங்கள்.`}`
          : `உங்கள் ஜாதகத்தில் செவ்வாய் தோஷம் இல்லை — திருமண விஷயத்தில் இந்தக் கவலை தேவையில்லை.`,
      }]) : null,
      ks ? boxes("கால சர்ப்ப அமைப்பு", [{ tone: ks.present ? "care" : "good", title: ks.present ? `${ks.type || "கால சர்ப்பம்"}${ks.partial ? " (பகுதி)" : ""}` : "இல்லை", text: ks.present ? `${ks.direction || ""} ${ks.desc || "ராகு–கேது அச்சுக்குள் எல்லாக் கிரகங்களும் — வாழ்வில் ஏற்ற இறக்கம் அதிகம்; ஆனால் முயற்சியால் பெரும் உயர்வும் இதே அமைப்பில் வரும். ராகு–கேது வழிபாடு மனதை நிலைப்படுத்தும்."}` : "ராகு–கேது அச்சு உங்கள் கிரகங்களை முழுமையாகச் சுற்றவில்லை — இந்தக் கவலை தேவையில்லை." }]) : null,
      sani ? boxes("ஏழரைச் சனி", [{ tone: sani.isSadeSati || sani.isAshtama ? "care" : sani.isArdhashtama || sani.isKandaka ? "neutral" : "good", title: sani.isSadeSati ? `இப்போது ${sani.sadeSatiPhase || "ஏழரைச் சனி"}` : sani.isAshtama ? "இப்போது அஷ்டமச் சனி" : sani.isArdhashtama ? "இப்போது அர்த்தாஷ்டமச் சனி" : sani.isKandaka ? "இப்போது கண்டகச் சனி" : "இப்போது ஏழரைச் சனி இல்லை", text: `சனி இப்போது ${sani.currentRashi} ராசியில், உங்கள் சந்திரனிலிருந்து ${ORD(sani.houseFromMoon)} வீட்டில் — ${sani.effect}. ${sani.desc || ""}${sani.isSadeSati ? " இந்தக் காலத்தில் பொறுமை, ஒழுங்கு, சனி வழிபாடு, ஏழைகளுக்கு உதவி — இவை சுமையைக் குறைக்கும்." : ""}` }]) : null,
    ].filter(Boolean),
  });

  // ── 8. பன்னிரண்டு வாழ்க்கைப் பிரிவுகள் ────────────────────────────────────────
  const AREA_ORDER = [
    ["marriage", "marriage", "திருமணம் & வாழ்க்கைத் துணை"], ["career", "career", "தொழில் & பதவி"], ["health", "health", "ஆரோக்கியம்"], ["wealth", "finance", "செல்வம் & நிதி"],
    ["education", "education", "கல்வி"], ["children", "children", "குழந்தைகள்"], ["family", "family", "குடும்பம் & பெற்றோர்"], ["property", "property", "வீடு, நிலம், வாகனம்"],
    ["business", "business", "வணிகம்"], ["foreign", "foreign", "வெளிநாடு & பயணம்"], ["self", "personal", "சுய வாழ்க்கை & குணம்"], ["spirituality", "spirituality", "ஆன்மீகம்"],
  ];
  const catOf = (k) => (IG?.categories || []).find((c) => c.key === k) || null;
  const winLine = (w) => `${fmtMY(w.start)} — ${fmtMY(w.end)} (${w.md} தசை · ${w.ad} புக்தி${w.sub ? `; முதல் நுண்காலம் ${w.sub.name}: ${fmtMY(w.sub.start)} — ${fmtMY(w.sub.end)}` : ""})`;
  const areaSections = [];
  for (const [ak2, ck, title] of AREA_ORDER) {
    const ka = R.keyAreas?.[ak2]; const b = catOf(ck); if (!ka && !b) continue;
    const factors = (ka?.factors || []).map(factorText).map(tidy).filter(Boolean);
    const sup = (b?.supporting || []).map(factorText).map(tidy).filter((x) => x && !factors.includes(x));
    const chal = (b?.challenging || []).map(factorText).map(tidy).filter((x) => x && !factors.includes(x));
    const wins = (b?.timing?.windows || []).slice().sort((x, y) => toDate(x.start) - toDate(y.start));
    const caution = b?.timing?.mood === "caution";
    const extra = [];
    if (ak2 === "marriage" && ka?.spouseProfile) {
      extra.push(`உங்கள் ${spouseWord} பற்றி: ${(ka.spouseProfile.traits || []).map((x) => x.trait).join("; ")}.${ka.spouseProfile.direction ? ` திசை: ${ka.spouseProfile.direction}.` : ""}${ka.spouseProfile.distance ? ` ${ka.spouseProfile.distance}.` : ""}`);
    }
    if (ak2 === "career" && ka?.suggestedFields && !/பொருத்தமான துறை|பொருந்தும் துறை/.test(ka.summary || "")) extra.push(`பொருந்தும் துறைகள்: ${ka.suggestedFields}.`);
    if (ak2 === "family" && R.familyHealthData) {
      const fh = R.familyHealthData;
      if (fh.siblings?.lean) extra.push(`சகோதரர்கள்: ${fh.siblings.lean}.`);
      if (fh.children?.detail) extra.push(`குழந்தைகள்: ${fh.children.detail}.`);
    }
    if (ak2 === "health" && R.familyHealthData?.healthTendencies?.length) {
      extra.push(`உடல்நலத்தில் கவனிக்க வேண்டிய பகுதிகள்: ${R.familyHealthData.healthTendencies.slice(0, 4).map((t) => `${t.planet} — ${t.area}`).join("; ")}. இவை முன்னெச்சரிக்கைக் குறிப்புகள்; எந்த உடல்நலப் பிரச்சினைக்கும் மருத்துவரே முதல் படி.`);
    }
    areaSections.push(Object.assign(sec(title,
      B.boxes([{ tone: toneOfColor(ka?.verdictColor || b?.verdictColor), title: ka?.verdict || b?.verdict || "", text: ka?.summary || b?.summary || "" }]),
      factors.length ? B.list(factors, `${V}, இந்தப் பிரிவின் முக்கியக் காரணிகள்`) : null,
      B.paras([
        sup.length ? `மேலும் சாதகமாக: ${sup.join("; ")}.` : null,
        chal.length ? `கவனிக்க: ${chal.join("; ")}.` : null,
        ...extra,
        b?.dasha?.md ? `இப்போதைய தசை ${b.dasha.md}${b.dasha.mdRelation?.length ? ` (${b.dasha.mdRelation.join(", ")})` : ""} · புக்தி ${b.dasha.ad || "—"}${b.dasha.adRelation?.length ? ` (${b.dasha.adRelation.join(", ")})` : ""}.` : null,
        wins.length ? `${caution ? "கவனமாக இருக்க வேண்டிய காலங்கள்" : "இந்தப் பிரிவுக்குச் சாதகமான காலங்கள்"}: ${wins.map(winLine).join("; ")}.` : (b?.timing ? (caution ? "வரும் பன்னிரண்டு ஆண்டுகளில் இந்தப் பிரிவில் தனிக் கவனக் காலம் தெரியவில்லை." : "வரும் பன்னிரண்டு ஆண்டுகளில் இந்தப் பிரிவுக்குத் தனியே வலுவான தூண்டல் காலம் தெரியவில்லை — இருக்கும் நிலையே தொடரும்; முயற்சியே முன்னெடுக்கும்.") : null),
        b?.remedy?.items?.length ? `இந்தப் பிரிவுக்கான பரிகாரம்: ${b.remedy.items.slice(0, 2).map((it) => it.title).join("; ")} — விரிவு பரிகாரப் பகுதியில்.` : null,
      ]),
    ), { art: ak2 })); // art = பிரிவுப் படம் (client: /pdf/<key>.webp)
  }
  const ov = IG?.overview;
  chapters.push({
    key: "life", title: "பன்னிரண்டு வாழ்க்கைப் பிரிவுகள்",
    lead: ov ? P(`${V}, உங்கள் ஜாதகத்தில் வலுவான பகுதிகள்: ${ov.strong.map((x) => x.label).join(", ") || "—"}. கவனம் தேவைப்படும் பகுதிகள்: ${ov.care.map((x) => x.label).join(", ") || "—"}.${ov.activates?.length ? ` இப்போதைய தசை தூண்டும் பகுதிகள்: ${ov.activates.map((x) => x.label).join(", ")}.` : ""} ஒவ்வொன்றையும் கீழே விரிவாகப் பார்க்கலாம்.`) : undefined,
    sections: areaSections,
  });

  // ── 9. தசை–புக்தி காலப் பலன்கள் ────────────────────────────────────────────────
  const D = R.dashaData; const dashas = D?.dashas || [];
  const curMD = dashas.find((d) => now >= toDate(d.startDate) && now < toDate(d.endDate)) || dashas.find((d) => d.isCurrent);
  const dashaPara = (d) => {
    const p = byName[d.name]; const DS = DASHA_SPEECH[d.name] || {}; const fn = fnOf(d.name); const u = unifiedOf(d.name); const dg = dignityOf(d.name);
    const strong = u ? u.composite >= 55 : ["உச்சம்", "ஆட்சி", "மூலத்திரிகோணம்", "நட்பு வீடு"].includes(dg);
    const benefic = fn ? (fn.nature === "சுபன்" || fn.nature === "யோககாரகன்") : NATURAL_BENEFIC.has(d.name);
    const isCur = curMD && d.name === curMD.name && d.startDate === curMD.startDate;
    const isNode2 = ["ராகு", "கேது"].includes(d.name);
    return [
      `${d.name} தசை — ${fmtD(d.startDate)} முதல் ${fmtD(d.endDate)} வரை (${yrs(d.startDate, d.endDate)})${isCur ? " — இப்போது நடப்பில்" : toDate(d.endDate) < now ? " — கடந்த காலம்" : ""}.`,
      `இந்தக் காலத்தின் மையம்: ${DS.theme || ""}. ${p ? `${d.name} உங்கள் ஜாதகத்தில் ${ORD(p.house)} வீட்டில் ${p.rashi} ராசியில் நிற்பதால், ${DASHA_HOUSE_SPEECH[p.house]}` : ""}`,
      fn?.nature && !isNode2 ? `${natureLine(d.name, fn)} ${benefic ? "இந்தத் தசை ஒட்டுமொத்தமாக உங்களுக்கு நன்மை செய்யும் காலம்." : fn.nature === "சமம்" ? "இந்தத் தசை நன்மையும் பொறுப்பும் கலந்த காலம்." : "இந்தத் தசை பாடங்களையும் பொறுப்புகளையும் தரும் காலம்; விழிப்புடன் நடந்தால் இதிலும் வளர்ச்சி உண்டு."}` : null,
      isNode2 ? `${d.name} நிழல் கிரகம்; ${p ? `${p.rashi} ராசியில் இருப்பதால் அதன் அதிபதி ${taGenitive(RASHI_LORD_NAME[p.rashiIdx])} இயல்பில் செயல்படும்.` : ""} நல்ல பக்கம்: ${DS.good || ""} கவனிக்க: ${DS.care || ""}`
        : strong ? `${d.name} ${DIGNITY_SPEECH[dg] ? DIGNITY_SPEECH[dg] + " இருப்பதால்" : "பலத்துடன் இருப்பதால்"} — ${DS.good || ""}` : `${d.name} ${DIGNITY_SPEECH[dg] ? DIGNITY_SPEECH[dg] + " இருப்பதால்" : "பலம் குறைந்திருப்பதால்"} — ${DS.care || ""} ${DS.good ? `நல்ல பக்கம்: ${DS.good}` : ""}`,
      (ov?.activates || []).length && isCur ? `இப்போதைய இந்தத் தசை தூண்டும் பகுதிகள்: ${ov.activates.map((x) => x.label).join(", ")}.` : null,
    ];
  };
  const bhuktiParas = (md, a) => {
    const mp = byName[md.name], ap = byName[a.name];
    const rel = relation(md.name, a.name);
    let geo = "other";
    if (mp && ap) { const d = houseFrom(mp.rashiIdx, ap.rashiIdx); geo = d === 1 ? "same" : [4, 7, 10].includes(d) ? "kendra" : [5, 9].includes(d) ? "trikona" : [6, 8, 12].includes(d) ? "dusthana" : "other"; }
    const DS = DASHA_SPEECH[a.name] || {}; const fn = fnOf(a.name);
    const benefic = fn ? (fn.nature === "சுபன்" || fn.nature === "யோககாரகன்") : NATURAL_BENEFIC.has(a.name);
    const isCur = now >= toDate(a.startDate) && now < toDate(a.endDate);
    return P(
      `${md.name} தசை · ${a.name} புக்தி — ${fmtD(a.startDate)} முதல் ${fmtD(a.endDate)} வரை (${yrs(a.startDate, a.endDate)})${isCur ? " — இப்போது நடப்பில்" : ""}.`,
      `இந்தப் புக்தியில் ${DS.theme || ""} சார்ந்த நிகழ்வுகள் முன்னிற்கும்.`,
      ap ? DASHA_HOUSE_SPEECH[ap.house] : "",
      !["ராகு", "கேது"].includes(md.name) && !["ராகு", "கேது"].includes(a.name) ? FRIEND_SPEECH[rel] : "",
      BHUKTI_RELATION[geo],
      benefic ? DS.good : `கவனிக்க: ${DS.care || ""}`,
    );
  };
  const dashaSections = [
    paras(null, [
      `${V}, விம்சோத்தரி தசை என்பது வாழ்வின் காலக் கணக்கு — எந்தக் கிரகத்தின் காலம் எப்போது, அதில் என்ன நடக்கும் என்பதைச் சொல்லும். நீங்கள் ${D?.birthNakshatra || h.nakshatra} நட்சத்திரத்தில் பிறந்ததால் ${D?.birthLord?.name || ""} தசையில் வாழ்வு தொடங்கியது${dashas[0] ? `; பிறப்பில் மீதி ${yrs(dashas[0].startDate, dashas[0].endDate)}` : ""}.`,
      curMD ? `இப்போது ${curMD.name} தசை (${fmtD(curMD.startDate)} — ${fmtD(curMD.endDate)}) நடைபெறுகிறது${(() => { const a = (curMD.antardashas || []).find((x) => now >= toDate(x.startDate) && now < toDate(x.endDate)); return a ? `; அதில் ${a.name} புக்தி (${fmtD(a.startDate)} — ${fmtD(a.endDate)})` : ""; })()}.` : null,
    ]),
    table("மகா தசை அட்டவணை", ["தசை", "தொடக்கம்", "முடிவு", "காலம்"], dashas.map((d) => [`${d.name}${curMD && d.name === curMD.name && d.startDate === curMD.startDate ? " (நடப்பு)" : ""}`, fmtD(d.startDate), fmtD(d.endDate), yrs(d.startDate, d.endDate)])),
  ];
  // ஒவ்வொரு மகா தசையும் — பலன் பத்தி; நடப்பு + அடுத்த இரண்டு தசைகளுக்குப் புக்தி வாரியாக
  const curIdx = Math.max(0, dashas.findIndex((d) => curMD && d.name === curMD.name && d.startDate === curMD.startDate));
  dashas.forEach((d, i) => {
    const blocks = [B.paras(dashaPara(d))];
    if (i >= curIdx && i <= curIdx + 2 && d.antardashas?.length) blocks.push(B.list(d.antardashas.map((a) => bhuktiParas(d, a)), `${d.name} தசையின் புக்திகள்`));
    else if (d.antardashas?.length) blocks.push(B.table(["புக்தி", "தொடக்கம்", "முடிவு"], d.antardashas.map((a) => [a.name, fmtD(a.startDate), fmtD(a.endDate)]), `${d.name} தசையின் புக்திகள்`));
    dashaSections.push(sec(`${d.name} தசை (${fmtMY(d.startDate)} — ${fmtMY(d.endDate)})`, ...blocks));
  });
  chapters.push({ key: "dasha", title: "தசை–புக்தி காலப் பலன்கள்", sections: dashaSections });

  // ── 10. இப்போதைய கோசாரம் ──────────────────────────────────────────────────────
  const guru = R.planetTransitAnalysis?.guru;
  const tr = R.transitOverlay || [];
  chapters.push({
    key: "transit", title: `இப்போதைய கோசாரம் (${fmtD(now)})`,
    sections: [
      paras(null, [
        `${V}, தசை வாழ்வின் பெரிய அலை; கோசாரம் அன்றாடச் சிற்றலை. மெதுவாக நகரும் குரு, சனி — இவை உங்கள் சந்திர ராசியிலிருந்து எந்த வீட்டில் இருக்கின்றனவோ அதன்படி இந்த ஆண்டின் சாயல் அமையும்.`,
        guru ? `குரு இப்போது ${guru.currentRashi} ராசியில், உங்கள் ராசியிலிருந்து ${ORD(guru.houseFromMoon)} வீட்டில் — ${guru.effect}. ${guru.desc || ""}` : null,
        sani ? `சனி இப்போது ${sani.currentRashi} ராசியில், உங்கள் ராசியிலிருந்து ${ORD(sani.houseFromMoon)} வீட்டில் — ${sani.effect}. ${sani.desc || ""}` : null,
      ]),
      tr.length ? table("இன்றைய கிரக நிலை", ["கிரகம்", "ராசி", "நட்சத்திரம்", "உங்கள் ராசியிலிருந்து"], tr.map((p) => [p.ta, p.rashi, `${p.nakshatraTa || ""} · ${p.pada || ""}`, `${ORD(houseFrom(moon?.rashiIdx ?? 0, p.rashiIdx))} வீடு`])) : null,
      ov?.upcoming?.length ? list("வரும் முக்கிய காலங்கள்", ov.upcoming.slice(0, 10).map((u) => `${fmtMY(u.start)} — ${fmtMY(u.end)}: ${u.label} (${u.md} தசை · ${u.ad} புக்தி) — ${u.mood === "caution" ? "கவனக் காலம்" : "சாதக காலம்"}`)) : null,
    ].filter(Boolean),
  });

  // ── 11. அஷ்டகவர்க்கம் & கிரக பலம் ──────────────────────────────────────────────
  const av = R.ashtakavargaData;
  const strongHouses = av?.sav ? av.sav.map((v, ri) => ({ v, house: houseFrom(lagnaIdx, ri), rashi: RASHIS[ri] })).filter((x) => x.v >= 30).sort((a, b) => b.v - a.v) : [];
  const weakHouses = av?.sav ? av.sav.map((v, ri) => ({ v, house: houseFrom(lagnaIdx, ri), rashi: RASHIS[ri] })).filter((x) => x.v <= 24).sort((a, b) => a.v - b.v) : [];
  chapters.push({
    key: "strength", title: "அஷ்டகவர்க்கம் & கிரக பலம்",
    sections: [
      av?.sav ? table("சர்வாஷ்டகவர்க்கம் — வீடு வாரியாக", ["வீடு", "ராசி", "பிந்து", "நிலை"], Array.from({ length: 12 }, (_, i) => { const ri = (lagnaIdx + i) % 12; const v = av.sav[ri]; return [ORD(i + 1), RASHIS[ri], String(v), v >= 30 ? "வலு" : v <= 24 ? "குறைவு" : "நடுத்தரம்"]; })) : null,
      av?.sav ? paras(null, [
        `${V}, அஷ்டகவர்க்கம் ஒவ்வொரு வீட்டுக்கும் கிரகங்கள் தரும் ஆதரவின் அளவு. ${strongHouses.length ? `உங்களுக்கு வலுவான வீடுகள்: ${strongHouses.map((x) => `${ORD(x.house)} (${HOUSE_SPEECH[x.house].topics.split(",")[0]})`).join(", ")} — இந்தப் பகுதிகளில் முயற்சி விரைவில் பலன் தரும்.` : ""} ${weakHouses.length ? `ஆதரவு குறைந்த வீடுகள்: ${weakHouses.map((x) => `${ORD(x.house)} (${HOUSE_SPEECH[x.house].topics.split(",")[0]})`).join(", ")} — இங்கே பொறுமையும் திட்டமிடலும் தேவை; கோசாரத்தில் குரு, சனி இந்த ராசிகளைக் கடக்கும்போது கூடுதல் கவனம்.` : ""}`,
        av.totals ? `கிரக வாரியாக மொத்தப் பிந்து: ${Object.entries(av.totals).map(([k, v]) => `${k} ${v}`).join(", ")}.` : null,
      ]) : null,
      R.shadBala ? table("ஷட்பலம் — ஆறு வகைப் பலம்", ["கிரகம்", "மொத்தம்", "தேவை", "நிலை"], R.shadBala.map((s) => [s.ta, String(Math.round(s.total)), String(s.required), s.status])) : null,
      R.unifiedStrength ? table("ஒட்டுமொத்தக் கிரக பலம்", ["கிரகம்", "ராசி · வீடு", "மதிப்பு", "நிலை"], R.unifiedStrength.map((u) => [u.ta, `${u.rashi} · ${ORD(u.house)}`, String(u.composite), u.tier])) : null,
      R.avasthasData ? table("கிரக அவஸ்தைகள்", ["கிரகம்", "பாலாதி", "தீப்தாதி", "ஜாக்ரதாதி"], R.avasthasData.map((a) => [a.ta, a.baladi?.name || "", a.deeptadi || "", a.jagradadi || ""])) : null,
      paras(null, [`பலமுள்ள கிரகங்கள் தங்கள் தசை, புக்தி, கோசார காலங்களில் தரும் நன்மை முழுமையாக இருக்கும்; பலம் குறைந்தவற்றின் காலங்களில் முயற்சியும் பரிகாரமும் இணைந்தால் பலன் நிறைவாகும்.`]),
    ].filter(Boolean),
  });

  // ── 12. வர்க்க சக்கரங்கள் ─────────────────────────────────────────────────────
  const vargas = [["ராசி", pl], ["ஹோரை", R.d2Data], ["த்ரேக்காணம்", R.d3Data], ["சதுர்த்தாம்சம்", R.d4Data], ["சப்தாம்சம்", R.d7Data], ["நவாம்சம்", R.navamsaData], ["தசாம்சம்", R.d10Data], ["துவாதசாம்சம்", R.d12Data], ["ஷோடசாம்சம்", R.d16Data], ["விம்சாம்சம்", R.d20Data], ["சதுர்விம்சாம்சம்", R.d24Data], ["சப்தவிம்சாம்சம்", R.d27Data], ["கவேதாம்சம்", R.d40Data], ["அக்ஷவேதாம்சம்", R.d45Data], ["ஷஷ்டியம்சம்", R.d60Data]].filter(([, arr]) => Array.isArray(arr) && arr.length);
  const vargaRashi = (arr, ta) => { const x = arr.find((p) => p.ta === ta); return x ? (x.navRashi || x.vargaRashi || x.rashi || "") : ""; };
  const vargottama = pl.filter((p) => { const n = (R.navamsaData || []).find((x) => x.ta === p.ta); return n && (n.navRashi || n.rashi) === p.rashi; }).map((p) => p.ta);
  chapters.push({
    key: "vargas", title: "வர்க்க சக்கரங்கள்",
    sections: [
      table("ஒவ்வொரு வர்க்கமும் எதைச் சொல்கிறது", ["வர்க்கம்", "எதைச் சொல்கிறது"], vargas.filter(([n]) => VARGA_PURPOSE[n]).map(([n]) => [n, VARGA_PURPOSE[n]])),
      table("கிரகம் × வர்க்கம்", ["கிரகம்", ...vargas.map(([n]) => n)], pl.map((p) => [p.ta, ...vargas.map(([, arr]) => vargaRashi(arr, p.ta))])),
      paras(null, [
        `${V}, ராசி சக்கரம் வாழ்வின் மேற்பரப்பு; வர்க்க சக்கரங்கள் அதன் உள் அடுக்குகள் — நவாம்சம் திருமணமும் ஆத்மபலமும், தசாம்சம் தொழிலும், சப்தாம்சம் குழந்தைகளும், சதுர்த்தாம்சம் சொத்தும், துவாதசாம்சம் பெற்றோரும் சொல்லும்.`,
        vargottama.length ? `வர்கோத்தமம் (ராசியிலும் நவாம்சத்திலும் ஒரே ராசி): ${vargottama.join(", ")} — இந்தக் கிரகங்கள் குறிக்கும் விஷயங்கள் வாழ்வில் நிலைத்து நிற்கும்; அவற்றின் தசை, புக்தி காலங்கள் சிறப்பாக இருக்கும்.` : `உங்கள் ஜாதகத்தில் வர்கோத்தமக் கிரகம் இல்லை — ஒவ்வொரு கிரகத்தின் பலனும் ராசி, நவாம்ச நிலைகளின் கலப்பாக வரும்.`,
      ]),
    ],
  });

  // ── 13. ஜைமினி & சிறப்பு அமைப்புகள் ───────────────────────────────────────────
  const special = [];
  if (h.charaKarakas?.length) special.push(table("சர காரகர்கள்", ["காரகன்", "கிரகம்", "ராசி", "பொருள்"], h.charaKarakas.map((k) => [k.ta, k.planet, k.rashi, k.meaning || ""])));
  if (R.arudhaPadasData?.length) special.push(table("ஆரூட பதங்கள்", ["பதம்", "ராசி", "அதிபதி"], R.arudhaPadasData.map((a) => [a.pada, a.rashiName, a.lord])));
  if (h.arudhaLagna?.rashiName) special.push(paras(null, [`உங்கள் ஆரூட லக்னம் ${h.arudhaLagna.rashiName} — உலகம் உங்களை எப்படிப் பார்க்கிறது என்பதைச் சொல்லும் இடம்.${h.upapadaLagna?.rashiName ? ` உபபத லக்னம் ${h.upapadaLagna.rashiName} — திருமண வாழ்வின் தோற்றத்தைச் சொல்லும் இடம்.` : ""}`]));
  if (R.upagrahas && Array.isArray(R.upagrahas.list || R.upagrahas)) {
    const ug = R.upagrahas.list || R.upagrahas;
    if (ug.length) special.push(table("உபக்கிரகங்கள்", ["உபக்கிரகம்", "ராசி", "வீடு"], ug.map((u) => [u.ta || u.name || "", u.rashi || u.rashiName || "", u.house != null ? ORD(u.house) : ""])));
  }
  if (R.sequenceLinks?.length) special.push(list("ஒன்றன் பின் ஒன்று — வரிசைப் பலன்கள்", R.sequenceLinks.map((lk) => `${lk.afterTa}: ${lk.text} (${lk.strengthTa})`)));
  if (R.marakaBadhaka) special.push(paras("மாரக · பாதக ஸ்தானங்கள்", [`உங்கள் ${R.marakaBadhaka.lagnaType}த்துக்கு பாதக ஸ்தானம் ${ORD(R.marakaBadhaka.badhakaHouse)} வீடு; அதிபதி ${R.marakaBadhaka.badhakaLord}${R.marakaBadhaka.badhakaLordHouse ? ` (${ORD(R.marakaBadhaka.badhakaLordHouse)} வீட்டில்)` : ""}. இந்தக் கிரகத்தின் தசை, புக்தி, கோசார காலங்களில் உடல்நலத்திலும் முடிவுகளிலும் கூடுதல் கவனம் வைப்பது நல்லது — அவ்வளவே; இது பயத்துக்கான குறிப்பு அல்ல.`]));
  if (special.length) chapters.push({ key: "special", title: "ஜைமினி & சிறப்பு அமைப்புகள்", sections: special });

  // ── 14. பரிகாரங்கள் ────────────────────────────────────────────────────────────
  if (plan) {
    const rs = [];
    rs.push(paras(null, [`${V}, பரிகாரம் என்பது மன உறுதியையும் ஒழுங்கையும் தரும் மரபு வழி. எல்லாக் கிரகத்துக்கும் பரிகாரம் தேவையில்லை — உங்கள் ஜாதகத்தில் உண்மையில் பலம் குறைந்து, இப்போதைய காலத்தில் முக்கியமாக இருக்கும் கிரகங்களுக்கு மட்டும் கீழே சொல்லப்பட்டுள்ளது.`]));
    if (plan.doshas?.length) rs.push(table("தோஷ நிலை", ["அமைப்பு", "நிலை"], plan.doshas.map((d) => [d.name, d.label])));
    const itemBox = (it) => ({
      tone: it.approach === "pacify" ? "care" : "good",
      title: `${it.title}${it.stageLabel ? ` — ${it.stageLabel}` : ""}${it.until ? ` (${fmtMY(it.until)} வரை)` : ""}`,
      text: [it.root?.length ? `காரணம்: ${it.root.join("; ")}.` : "", it.role?.length ? `இந்தக் கிரகத்தின் பங்கு: ${it.role.join("; ")}.` : "", it.approachWhy || "", (it.steps || []).map((s) => `${s.label}: ${s.text}`).join(" "), it.gem ? `ரத்தினம்: ${typeof it.gem === "string" ? it.gem : `${it.gem.name || ""} — ${it.gem.note || ""}`}` : ""].filter(Boolean).join(" "),
    });
    if (plan.items?.length) rs.push(boxes("உங்களுக்கான பரிகாரங்கள்", plan.items.map(itemBox)));
    if (plan.more?.length) rs.push(boxes("விரும்பினால் — வரும் காலத்துக்கு", plan.more.map(itemBox)));
    if (plan.noNeed?.length) rs.push(list("தேவையில்லாதவை", plan.noNeed.map((x) => `${x.title} — ${x.why}`)));
    if (plan.caution?.length) rs.push(list(null, plan.caution));
    chapters.push({ key: "remedy", title: "பரிகாரங்கள்", sections: rs });
  }

  // ── 15. முடிவுரை ──────────────────────────────────────────────────────────────
  const nextWin = (ov?.upcoming || []).filter((u) => u.mood !== "caution" && toDate(u.end) > now).sort((a, b) => toDate(a.start) - toDate(b.start))[0];
  chapters.push({
    key: "closing", title: "முடிவுரை",
    sections: [paras(null, [
      `${V}, உங்கள் ஜாதகத்தை முழுமையாகப் பார்த்தோம். ${ov?.strong?.length ? `${ov.strong.map((x) => x.label).join(", ")} — இவை உங்களுக்கு இயல்பாகவே கைகூடும் பகுதிகள்; இங்கே உங்கள் முயற்சி விரைவில் பலன் தரும்.` : ""} ${ov?.care?.length ? `${ov.care.map((x) => x.label).join(", ")} — இவற்றில் பொறுமையும் திட்டமிடலும் தேவை; இவை தடைகள் அல்ல, கவனம் வைக்க வேண்டிய இடங்கள்.` : ""}`,
      curMD ? `இப்போது ${curMD.name} தசை (${fmtMY(curMD.endDate)} வரை) நடைபெறுகிறது. ${nextWin ? `வரும் சாதக காலம்: ${fmtMY(nextWin.start)} — ${fmtMY(nextWin.end)} (${nextWin.label}) — இந்தக் காலத்தை முன்கூட்டியே திட்டமிட்டுப் பயன்படுத்துங்கள்.` : ""}` : null,
      `ஜாதகம் வானின் வரைபடம்; அதில் நடக்கும் பயணம் உங்கள் உழைப்பும், நல்லெண்ணமும், தெய்வ நம்பிக்கையும் சேர்ந்தது. கவனம் என்று சொன்ன இடங்களில் விழிப்பும், சாதகம் என்று சொன்ன இடங்களில் துணிவும் இருந்தால் இந்த ஜாதகம் சொல்லும் நல்லவை எல்லாம் உங்களுடையவை. உங்கள் வாழ்வு வளமும் அமைதியும் நிறைந்ததாக அமைய வாழ்த்துகிறோம்.`,
    ])],
  });

  return {
    title: "முழு ஜாதக அறிக்கை",
    name,
    generated: fmtD(now),
    meta: { lagna: h.lagnaName, moonRashi: h.moonRashi, nakshatra: h.nakshatra, pada: h.nakshatraPada || 1, dob: fmtDMY(birth.dobISO), time: to24(birth.time24), pob: birth.pob || "", ayanamsaKey: R.chartMeta?.ayanamsaKey || "lahiri",
      // பயனர் கொடுத்த விவரம் அப்படியே (PDF "கொடுத்த விவரம்" பெட்டி) — இல்லாத புலம் கணக்கிலிருந்து
      given: { name, dob: birth.dob || fmtDMY(birth.dobISO), ...tob12(birth), pob: birth.pob || "", gender: birth.gender || "" } },
    chapters,
  };
}

/** ஆவணத்தின் எல்லா உரைச் சரங்களும் (சோதனைக்கு) */
export function docStrings(doc) {
  const out = [];
  const walk = (v, key) => {
    if (v == null) return;
    if (typeof v === "string") { if (!["key", "kind", "tone", "type", "ayanamsaKey", "ampm", "art"].includes(key)) out.push(v); return; }
    if (Array.isArray(v)) { v.forEach((x) => walk(x, key)); return; }
    if (typeof v === "object") { if (v.type === "chart") return; for (const [k, x] of Object.entries(v)) walk(x, k); }
  };
  walk(doc, null);
  return out;
}
