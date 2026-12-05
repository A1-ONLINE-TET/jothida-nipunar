// ═══════════════════════════════════════════════════════════════════
// துணைத் தலைப்பு engine-கள் (2026-12-05 — உரிமையாளர்: "இந்தக் கேள்விகளுக்குப் பொதுவான பதிலாக இல்லாமல்
// தனித்துவமான உண்மையான பதில்; முதலில் கிரக நிலைகளின் தன்மை, இரண்டாவது அதனால் என்ன ஆகும்")
//
// அரட்டையில் ஒரு வாழ்க்கைப் பிரிவுக்குள் வரும் குறிப்பிட்ட கேள்விகள் — அரசு வேலை, வேலையா வியாபாரமா, கடன்,
// வழக்கு/எதிரி, இரண்டாம் திருமணம், திருமண நிலைத்தன்மை, வெளிநாட்டுத் திசை, இடம் மாற்றம், முதலீடு/திடீர்ப் பணம்,
// சகோதரர், பெற்றோர், தேர்வு, எந்தப் படிப்பு/துறை, வாகனம், ஓய்வுக் காலம், புகழ்/அரசியல், பூர்வ புண்ணியம்,
// கூட்டாளி ஒப்பீடு, வேலை மாற்றம்/புதிய வாய்ப்பு, ரத்தினம் (சுட்டி மட்டும்), அதிர்ஷ்ட எண்/நிறம்/திசை.
//
// ஒவ்வொன்றும் `{ key, cat, title, nature[], effect[], when[], todo[], verdict }` தரும்:
//   nature = ஜாதகத்தில் உள்ள கிரக நிலைகள் (எந்தக் கிரகம், எந்த வீடு, எந்த ராசி, நிலை) — முதலில்
//   effect = அந்த நிலைகளால் என்ன ஆகும் — இரண்டாவது (report-text.js-இன் பராசர உரைகள் + இங்குள்ள விதி வரிகள்)
//   when   = இத்தலைப்புக்கே உரிய கூடுதல் காலக் குறிப்பு (ask.js-இன் தசை/நிகழ்வு காலத்துக்கு மேல்)
//   todo   = செய்ய வேண்டியது (ரத்தினம் இல்லை; பரிகாரம் tab-க்குச் சுட்டும்)
//
// விதிகள் = பாரம்பரிய நூல்களின் பாவ/காரகக் குறிப்புகள் (code comment-இல் மட்டும் — திரையில் நூல் மேற்கோள் இல்லை):
//   பராசர ஹோரை (BPHS) அத். 11 (பாவ காரகத்துவம்), 24 (பாவாதிபதி × வீடு), 7 (வர்க்கம்); பலதீபிகை அத். 8 (கிரகம் × வீடு),
//   15 (ஜீவனம்); உத்தர காலாமிர்தம் (கிரக/பாவ காரகத்துவப் பட்டியல்); ஜைமினி (ஆரூட லக்னம்); தாஜிக நீலகண்டி (முந்தா).
//   திசை = பராசர ஹோரை அத். 4 ராசித் திசை (மேஷ/சிம்ம/தனுசு கிழக்கு · ரிஷப/கன்னி/மகரம் தெற்கு · மிதுன/துலா/கும்பம் மேற்கு ·
//   கடக/விருச்சிக/மீனம் வடக்கு) + அத். 3 கிரகத் திசை. **ஜாமக்கோள் அட்டவணை இங்கே இல்லை** (உரிமையாளர்: ஜாமக்கோள் பகுதியில் மட்டும்).
//
// ஆயுள்/மரணம்/விபத்து/நோய்ப் பெயர்/கருவின் பாலினம் — எங்கும் இல்லை (Play Store). முதலீடு = ஜாதகக் குறியீடு மட்டும்,
// வாங்க/விற்க ஆலோசனை இல்லை. "விளக்கம் வேண்டாம்" விதி: சூத்திரம்/எடை/எண் மதிப்பெண் இல்லை; தீர்ப்பும் காரணமும் மட்டும்.
// ═══════════════════════════════════════════════════════════════════

import { HOUSE_SPEECH, PLANET_SPEECH, DIGNITY_SPEECH, LORD_IN_HOUSE, DASHA_SPEECH, DASHA_HOUSE_SPEECH } from "./report-text.js";
import { RASHI_LUCKY, civilNow } from "../../src/engine.js";

const RASHIS = ["மேஷம்","ரிஷபம்","மிதுனம்","கடகம்","சிம்மம்","கன்னி","துலாம்","விருச்சிகம்","தனுசு","மகரம்","கும்பம்","மீனம்"];
const RASHI_LORD = ["செவ்வாய்","சுக்கிரன்","புதன்","சந்திரன்","சூரியன்","புதன்","சுக்கிரன்","செவ்வாய்","குரு","சனி","சனி","குரு"];
const BENEFICS = new Set(["குரு", "சுக்கிரன்", "புதன்", "சந்திரன்"]);
const MALEFICS = new Set(["சூரியன்", "செவ்வாய்", "சனி", "ராகு", "கேது"]);
const DUSTHANA = [6, 8, 12], KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], UPACHAYA = [3, 6, 10, 11];
const DUAL = [2, 5, 8, 11];      // உபய ராசி — மிதுனம், கன்னி, தனுசு, மீனம்
const ASPECT = { default: [7], "செவ்வாய்": [4, 7, 8], "குரு": [5, 7, 9], "சனி": [3, 7, 10], "ராகு": [5, 7, 9], "கேது": [5, 7, 9] };
// பராசர ஹோரை அத். 4 — ராசித் திசை (idx % 4); அத். 3 — கிரகத் திசை
const RASHI_DIR = ["கிழக்கு", "தெற்கு", "மேற்கு", "வடக்கு"];
const PLANET_DIR = { "சூரியன்": "கிழக்கு", "சுக்கிரன்": "தென்கிழக்கு", "செவ்வாய்": "தெற்கு", "ராகு": "தென்மேற்கு", "சனி": "மேற்கு", "சந்திரன்": "வடமேற்கு", "புதன்": "வடக்கு", "குரு": "வடகிழக்கு", "கேது": "தென்மேற்கு" };
const ORD = (n) => `${n}-ஆம்`;

// ── ஜாதகச் சூழல் — life-areas.js `mk`-இன் அதே வரையறைகள் (ஷட்பலம் = பலம், grahaBala நிலை = ஆட்சி/உச்சம்…) ──
export function chartCtx(h, r = {}) {
  const lagna = h.lagna, P = h.placements || [];
  const find = (ta) => P.find((p) => p.ta === ta) || null;
  const houseOf = (p) => ((p.rashiIdx - lagna + 12) % 12) + 1;
  const rashiOfHouse = (n) => (lagna + n - 1) % 12;
  const lordOfHouse = (n) => RASHI_LORD[rashiOfHouse(n)];
  const occupants = (n) => P.filter((p) => p.rashiIdx === rashiOfHouse(n));
  const aspectsHouse = (p, n) => { const ph = houseOf(p); return (ASPECT[p.ta] || ASPECT.default).some((o) => ((ph - 1 + o - 1) % 12) + 1 === n); };
  const aspectors = (n) => P.filter((p) => p.rashiIdx !== rashiOfHouse(n) && aspectsHouse(p, n));
  const status = (ta) => { const g = (r.grahaBala || []).find((x) => x.ta === ta); return g ? g.status : null; };
  const strength = (ta) => { const sb = (r.shadBala || []).find((x) => x.ta === ta); if (!sb || !sb.required) return "medium"; const q = sb.total / sb.required; return q >= 1 ? "strong" : q >= 0.85 ? "medium" : "weak"; };
  const functional = (ta) => (r.functionalNature && r.functionalNature[ta] ? r.functionalNature[ta].nature : null);
  const sav = (n) => { const s = r.ashtakavargaData && Array.isArray(r.ashtakavargaData.sav) ? r.ashtakavargaData.sav[rashiOfHouse(n)] : null; return typeof s === "number" ? s : null; };
  const navRashi = (ta) => { const x = (r.navamsaData || []).find((p) => p.ta === ta); return x && typeof x.navRashiIdx === "number" ? x.navRashiIdx : null; };
  const d10Rashi = (ta) => { const x = (r.d10Data || []).find((p) => p.ta === ta); return x && typeof x.d10Rashi === "number" ? x.d10Rashi : null; };
  const conj = (a, b) => a && b && a.rashiIdx === b.rashiIdx;
  const related = (a, b) => conj(a, b) || (a && b && aspectsHouse(a, houseOf(b))) || (a && b && aspectsHouse(b, houseOf(a)));
  const good = (ta) => { const st = status(ta); return ["உச்சம்", "ஆட்சி", "மூலத்திரிகோணம்", "நட்பு வீடு"].includes(st); };
  const weak = (ta, p = find(ta)) => { const st = status(ta); return st === "நீசம்" || st === "எதிரி வீடு" || (p && p.isCombust) || strength(ta) === "weak"; };
  // "<பங்கு> <கிரகம்> N-ஆம் வீட்டில் (ராசி, நிலை)" — கிரக நிலை வரி
  const line = (role, p, opts = {}) => {
    if (!p) return "";
    const st = status(p.ta);
    const bits = [p.rashi];
    if (st && st !== "சமன் வீடு") bits.push(st);
    if (p.isRetrograde) bits.push("வக்கிரம்");
    if (p.isCombust) bits.push("அஸ்தங்கம்");
    const sb = strength(p.ta);
    // அஸ்தங்கம் = பலம் குறைவு என்றே weak() எண்ணுகிறது — அதனுடன் "பலம்" சில்லு முரண்; அஸ்தங்கத்தில் சில்லு இல்லை
    if (!opts.noStrength && (sb === "strong" || sb === "weak") && !(sb === "strong" && p.isCombust)) bits.push(sb === "strong" ? "பலம்" : "பலம் குறைவு");
    return `${role ? `${role} ` : ""}${p.ta} ${ORD(houseOf(p))} வீட்டில் (${bits.join(", ")})`;
  };
  const lordLine = (n, label) => { const ta = lordOfHouse(n); const p = find(ta); return p ? line(`${label || `${ORD(n)}`} அதிபதி`, p) : ""; };
  const lordEffect = (n) => { const ta = lordOfHouse(n); const p = find(ta); if (!p) return ""; const t = (LORD_IN_HOUSE[n] || {})[houseOf(p)]; return t ? `${ORD(n)} அதிபதி ${ta} ${ORD(houseOf(p))} வீட்டில் — ${t}` : ""; };
  const dignityEffect = (ta) => { const st = status(ta); return st && DIGNITY_SPEECH[st] ? `${ta} ${DIGNITY_SPEECH[st]}.` : ""; };
  const planetEffect = (ta) => { const s = PLANET_SPEECH[ta]; if (!s) return ""; return weak(ta) ? `${ta} பலம் குறைவு — ${s.weak}` : `${ta} நிலை நன்று — ${s.good}`; };
  const occLine = (n, label) => { const occ = occupants(n); return occ.length ? `${label || `${ORD(n)} வீட்டில்`} ${occ.map((p) => p.ta).join(", ")}` : `${ORD(n)} வீடு காலி`; };
  // ask.js/engine-இன் அதே கடிகாரம் (மண்டலம் சார்ந்தது)
  const dasha = (dd) => { const now = civilNow().getTime(); const md = (dd && dd.dashas || []).find((d) => now >= new Date(d.startDate) && now < new Date(d.endDate)); const ad = md ? (md.antardashas || []).find((a) => now >= new Date(a.startDate) && now < new Date(a.endDate)) : null; return { md: md ? md.name : null, ad: ad ? ad.name : null, mdEnd: md ? md.endDate : null, adEnd: ad ? ad.endDate : null }; };
  return { lagna, P, find, houseOf, rashiOfHouse, lordOfHouse, occupants, aspectsHouse, aspectors, status, strength, functional, sav, navRashi, d10Rashi, conj, related, good, weak, line, lordLine, lordEffect, dignityEffect, planetEffect, occLine, dasha };
}

// ── கேள்வி → துணைத் தலைப்பு ──────────────────────────────────────────
// வரிசை முக்கியம்: குறிப்பானவை முதலில் (அரசு வேலை → வேலை மாற்றம்; எந்தப் படிப்பு → தேர்வு).
const SUB_RULES = [
  ["govtjob",        /அரசு|அரசாங்க|government|govt|sarkar|सरकारी|சர்க்கார்|தபால்|ரயில்வே|இராணுவ|ராணுவ|போலீஸ்|காவல்/i],
  ["jobVsBusiness",  /வேலையா\s*(வியாபாரமா|தொழிலா)|வியாபாரமா\s*வேலையா|தொழிலா\s*வேலையா|வேலை\s*(அல்லது|இல்லை|or)\s*(வியாபார|தொழில்|பிசினஸ்)|(வியாபார|தொழில்|பிசினஸ்)\s*(அல்லது|or)\s*வேலை|job\s*or\s*business|business\s*or\s*job|சுயதொழில்\s*(செய்யலாமா|நல்லதா)|வியாபாரம்\s*(செய்யலாமா|நல்லதா|ஆரம்பிக்கலாமா|தொடங்கலாமா)|நௌகரி\s*या\s*व्यापार|नौकरी\s*या\s*(व्यापार|बिज़नेस|बिजनेस)/i],
  ["debt",           /கடன்|கடனை|கடனில்|loan|debt|emi|கிரெடிட்|கர்ஜ்|कर्ज|क़र्ज़|ऋण|उधार/i],
  ["litigation",     /வழக்கு|வழக்கில்|கோர்ட்|நீதிமன்ற|court\s*case|lawsuit|legal\s*case|litigation|எதிரி|எதிரிகள்|சத்ரு|பகைவ|மோதல்|முकदमा|मुकदमा|अदालत|शत्रु|दुश्मन/i],
  ["secondMarriage", /இரண்டாம்\s*(திருமண|கல்யாண)|இரண்டாவது\s*(திருமண|கல்யாண)|மறுமண|second\s*marriage|remarr|दूसरी\s*शादी|पुनर्विवाह/i],
  ["stability",      /விவாகரத்|பிரிந்து\s*வாழ|பிரிந்துவிடுவ|திருமண\s*வாழ்க்கை\s*(நிலை|நீடி|சரியா)|divorce|separat|तलाक|अलग\s*हो/i],
  ["abroadDirection",/(எந்த|என்ன)\s*(திசை|நாடு|நாட்டி|திசையில்)|which\s*(country|direction)|किस\s*(दिशा|देश)|कौन\s*सा\s*देश/i],
  ["relocation",     /இடம்\s*மாற|ஊர்\s*மாற|ஊரை\s*மாற|வீடு\s*மாற|இடமாற்ற|இடம்\s*பெயர|குடி\s*பெயர|குடிபெயர|relocat|shift(ing)?\s*(house|city|place)|move\s*(to|house|city)|जगह\s*बदल|घर\s*बदल|शहर\s*बदल/i],
  ["investment",     /பங்குச்\s*சந்தை|பங்கு\s*சந்தை|பங்குகள்|ஷேர்|முதலீடு|முதலீட|லாட்டரி|சூதாட்ட|பந்தய|கிரிப்டோ|stock|share\s*market|invest|lottery|crypto|trading|gambl|शेयर|निवेश|लॉटरी|सट्टा/i],
  ["siblings",       /சகோதர|அண்ணன்|அண்ணா|தம்பி|அக்கா|தங்கை|sibling|brother|sister|भाई|बहन/i],
  ["parents",        /பெற்றோர்|அப்பா|அம்மா|தாய்|தந்தை|parents?|father|mother|माता|पिता|माँ|मां|माता-पिता/i],
  ["course",         /எந்தப்?\s*(படிப்பு|படிப்ப|துறை|கோர்ஸ்|பாடம்)|என்ன\s*(படிக்க|படிப்பு|படிக்கலாம்|கோர்ஸ்)|எந்தத்\s*துறை|துறை\s*தேர்வு|படிப்புத்\s*துறை|which\s*(course|stream|subject|field|degree)|what\s*(to\s*study|course)|कौन\s*सा\s*(कोर्स|विषय|क्षेत्र)|क्या\s*पढ़/i],
  ["exam",           /தேர்வில்|தேர்வு\s*(எழுத|தேர்ச்சி|ரிசல்ட்|முடிவு|பாஸ்)|தேர்ச்சி|பரீட்ச|exam|result|पास\s*हो|परीक्षा/i],
  ["vehicle",        /வாகன|கார்\s|கார்\s*வாங்|புது\s*கார்|பைக்|வண்டி|ஸ்கூட்ட|ஓட்டுநர்|vehicle|\bcar\b|bike|scooter|driving|वाहन|गाड़ी|कार\s*खरीद/i],
  ["retirement",     /ஓய்வு|ஓய்வுக்\s*கால|பென்ஷன்|முதுமை|வயதான\s*கால|retire|pension|old\s*age|सेवानिवृत्त|पेंशन|बुढ़ापा|वृद्धावस्था/i],
  ["fame",           /புகழ்|பிரபல|அரசியல்|தேர்தல்|பதவி\s*உயர்வு\s*அரசியல்|fame|famous|politic|election|प्रसिद्ध|राजनीति|चुनाव/i],
  ["pastLife",       /முன்\s*ஜென்ம|முற்பிறப்|பூர்வ\s*(புண்ணிய|ஜென்ம|கர்ம)|பூர்வீக\s*கர்ம|கர்ம\s*(வினை|பலன்)|past\s*life|previous\s*birth|karma|पूर्व\s*जन्म|पिछले\s*जन्म/i],
  ["partnerCompare", /இருவரில்\s*யார்|யார்\s*(நல்ல|சிறந்த)\s*(கூட்டாளி|பார்ட்னர்)|இரு\s*நபர்|இருவரை\s*ஒப்பி|compare\s*(two|partners?)|which\s*partner|better\s*partner|दोनों\s*में\s*कौन/i],
  ["gem",            /ரத்தின|இரத்தின|கல்\s*அணி|கற்கள்|மோதிரம்\s*அணி|\bgem\b|gemstone|\bstone\b|रत्न|नगीना/i],
  ["lucky",          /அதிர்ஷ்ட|அதிர்ஷ்டம்|lucky|भाग्यशाली|लकी|शुभ\s*(रंग|अंक|दिशा)/i],
  ["jobChange",      /வேலை\s*மாற்ற|வேலையை\s*மாற்ற|வேலை\s*மாற|புதிய\s*வேலை|ஆஃபர்|ஆபர்|\boffer\b|job\s*change|change\s*(my\s*)?job|switch(ing)?\s*job|resign|ராஜினாமா|नौकरी\s*बदल|नई\s*नौकरी|ऑफर/i],
];
// துணைத் தலைப்பின் தாய்ப் பிரிவு (ask.js TOPICS key) — தசை/நிகழ்வு காலம் + பரிகாரம் அந்தப் பிரிவிலிருந்து
export const SUBTOPIC_CAT = {
  govtjob: "career", jobVsBusiness: "career", jobChange: "career", fame: "career",
  debt: "wealth", investment: "wealth", retirement: "wealth",
  litigation: "general",
  secondMarriage: "marriage", stability: "marriage",
  abroadDirection: "travel", relocation: "property", vehicle: "property",
  siblings: "family", parents: "family",
  course: "education", exam: "education",
  pastLife: "spirituality",
  partnerCompare: "business",
  gem: "general", lucky: "general",
};
export function detectSubtopic(q) {
  const s = String(q || "");
  // சகோதர/பெற்றோர் சொற்கள் "அப்பா வேலை", "அம்மா ஆரோக்கியம்" போன்ற இடங்களிலும் வரும் — அவை இங்கே பெற்றோர்/சகோதரர் தலைப்பே (பிரிவு family)
  for (const [key, re] of SUB_RULES) if (re.test(s)) return key;
  return null;
}

// ── காலக் கேள்வி ("இன்று / நாளை / இந்த வாரம் / இந்த மாதம் / அடுத்த மாதம் / இந்த ஆண்டு / அடுத்த ஆண்டு / 2027") ──
export function detectPeriod(q) {
  const s = String(q || "").toLowerCase();
  const y = /\b(20[2-9]\d)\b/.exec(s);
  if (/நாளை|நாளைக்கு|tomorrow|कल\b|नालै/.test(s)) return { kind: "tomorrow", label: "நாளை" };
  if (/இன்று|இன்றைய|இன்னைக்கு|இன்னிக்கு|today|आज/.test(s)) return { kind: "today", label: "இன்று" };
  if (/அடுத்த\s*வாரம்|next\s*week|अगले\s*सप्ताह|अगले\s*हफ्ते/.test(s)) return { kind: "nextWeek", label: "அடுத்த வாரம்" };
  if (/இந்த\s*வாரம்|இவ்வாரம்|வாரம்\s*எப்படி|this\s*week|इस\s*(सप्ताह|हफ्ते)/.test(s)) return { kind: "week", label: "இந்த வாரம்" };
  if (/அடுத்த\s*மாதம்|next\s*month|अगले\s*(महीने|माह)/.test(s)) return { kind: "nextMonth", label: "அடுத்த மாதம்" };
  if (/இந்த\s*மாதம்|இம்மாதம்|மாதம்\s*எப்படி|this\s*month|इस\s*(महीने|माह)/.test(s)) return { kind: "month", label: "இந்த மாதம்" };
  if (/அடுத்த\s*(ஆண்டு|வருடம்|வருஷம்)|next\s*year|अगले\s*(साल|वर्ष)/.test(s)) return { kind: "nextYear", label: "அடுத்த ஆண்டு" };
  if (/இந்த\s*(ஆண்டு|வருடம்|வருஷம்)|இவ்வாண்டு|(ஆண்டு|வருடம்)\s*எப்படி|this\s*year|इस\s*(साल|वर्ष)/.test(s)) return { kind: "year", label: "இந்த ஆண்டு" };
  if (y) return { kind: "year", year: Number(y[1]), label: `${y[1]} ஆண்டு` };
  return null;
}
// "இப்போது ஏன் எல்லாம் கஷ்டம்?" — காரணக் கேள்வி, ஆனால் ஒரு பிரிவு இல்லை: நடப்புக் காலம் முழுவதையும் பற்றியது
export function isNowHardQuestion(q) {
  const s = String(q || "").toLowerCase();
  const cause = /ஏன்|காரண|எதனால்|எதற்காக|why|क्यों|कारण/.test(s);
  const now = /இப்போது|இப்போ|தற்போது|இந்த\s*காலம்|இந்தக்\s*காலம்|சமீப|இந்த\s*வருடம்|இந்த\s*ஆண்டு|now|these\s*days|अभी|इन\s*दिनों|आजकल/.test(s);
  const hard = /எல்லாம்|எதுவும்|எதிலும்|ஒன்றும்|கஷ்ட|சிரம|சரியில்|சரியாக\s*இல்|நடக்கவில்|தடை|துன்ப|பிரச்ச|everything|nothing|hard|difficult|problem|मुश्किल|परेशान|कुछ\s*नहीं|सब\s*कुछ/.test(s);
  return cause && (now || hard) && (hard || now);
}

// ── பொதுத் துணைகள் ──────────────────────────────────────────────────
const uniq = (arr) => { const seen = new Set(); return arr.filter((x) => { const k = String(x || "").trim(); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
const V = { good: "good", mid: "mid", care: "care" };
// ஒரே கிரகம் பல பங்கில் (6-ஆம் அதிபதி, 11-ஆம் அதிபதி, காரகன்) வந்தால் ஒரே வரி — பங்குகள் " · " ஆல் இணைந்து
const PLANET_RE = /^(.*?)\s*(சூரியன்|சந்திரன்|செவ்வாய்|புதன்|குரு|சுக்கிரன்|சனி|ராகு|கேது) (\d+-ஆம் வீட்டில் \(.*)$/;
function mergeRoles(lines) {
  const out = []; const idx = new Map();
  for (const ln of lines) {
    const m = PLANET_RE.exec(ln);
    if (!m) { out.push(ln); continue; }
    const k = `${m[2]} ${m[3]}`; const role = m[1].trim();
    if (idx.has(k)) { const o = out[idx.get(k)]; if (role && !o.roles.includes(role)) o.roles.push(role); continue; }
    idx.set(k, out.length); out.push({ roles: role ? [role] : [], tail: k });
  }
  return out.map((o) => (typeof o === "string" ? o : `${o.roles.length ? `${o.roles.join(" · ")} ` : ""}${o.tail}`));
}
const tally = (pos, neg) => (pos - neg >= 2 ? V.good : pos - neg <= -2 ? V.care : V.mid);

// ═══════════════════════════════════════════════════════════════════
export function computeSubtopic(key, h, r, extras = {}) {
  const c = chartCtx(h, r);
  const fn = ENGINES[key];
  if (!fn) return null;
  const out = fn(c, h, r, extras) || null;
  if (!out) return null;
  return { key, cat: SUBTOPIC_CAT[key] || "general", title: out.title, verdict: out.verdict || null,
    nature: mergeRoles(uniq(out.nature || [])), effect: uniq(out.effect || []), when: uniq(out.when || []), todo: uniq(out.todo || []), note: out.note || null };
}

const ENGINES = {
  // 1 அரசு வேலை — சூரியன் (அரசு/அதிகாரக் காரகன்), 10-ஆம் வீடு/அதிபதி, சனி (சேவை), குரு பார்வை; தசாம்சத்தில் சூரியன்/10-ஆம் அதிபதி
  //   (பலதீபிகை அத். 15 ஜீவனம்: சூரியன் → அரசு; உத்தர காலாமிர்தம்: சூரியன் = அரசன், சனி = சேவை)
  govtjob(c) {
    const sun = c.find("சூரியன்"), sat = c.find("சனி"), l10 = c.find(c.lordOfHouse(10)), jup = c.find("குரு");
    const nature = [c.line("அரசு காரகன்", sun), c.lordLine(10, "தொழில் (10-ஆம்)"), c.line("சேவை காரகன்", sat)];
    const effect = [];
    let pos = 0, neg = 0;
    if (sun) {
      const sh = c.houseOf(sun);
      if ([10, 11, 1, 9, 3, 6].includes(sh) && !c.weak("சூரியன்")) { pos++; effect.push(`சூரியன் ${ORD(sh)} வீட்டில் வலுவாக — அரசு / அதிகாரத் துறை வழியே அங்கீகாரம் வரும் அமைப்பு.`); }
      else if (c.weak("சூரியன்")) { neg++; effect.push(`சூரியன் பலம் குறைவு — அரசுத் துறையில் முயற்சி அதிகம் தேவை; தனியார் / சேவை வழி எளிது.`); }
      else effect.push(c.dignityEffect("சூரியன்"));
      if (c.related(sun, l10) || (l10 && l10.ta === "சூரியன்")) { pos++; effect.push("சூரியனும் 10-ஆம் அதிபதியும் தொடர்பில் — அரசுப் பணி யோகம் தெளிவாக உண்டு."); }
      if (c.related(sun, sat) && !c.weak("சனி")) { pos++; effect.push("சூரியன்–சனி தொடர்பு — அரசு சேவை / நிர்வாகப் பணிக்கு ஏற்ற அமைப்பு."); }
    }
    if (l10) {
      const lh = c.houseOf(l10);
      if (KENDRA.includes(lh) || TRIKONA.includes(lh) || lh === 11) pos++; else if (DUSTHANA.includes(lh)) neg++;
      effect.push(c.lordEffect(10));
      const d10 = c.d10Rashi(l10.ta); if (d10 != null && c.status(l10.ta) && ["உச்சம்", "ஆட்சி"].includes(c.status(l10.ta))) pos++;
    }
    if (jup && (c.aspectsHouse(jup, 10) || c.houseOf(jup) === 10)) { pos++; effect.push("குரு 10-ஆம் வீட்டைப் பார்க்கிறார் — நேர்மையான, மதிப்புள்ள பதவி; கல்வி / நிதி / நீதித் துறை சாதகம்."); }
    const rahu = c.find("ராகு"); if (rahu && c.houseOf(rahu) === 10) effect.push("ராகு 10-ஆம் வீட்டில் — வழக்கமற்ற வழியில், திடீர் வாய்ப்பில் பதவி; தொழில்நுட்ப / வெளிநாட்டுத் தொடர்பு.");
    let verdict = tally(pos, neg);
    if (sun && c.weak("சூரியன்") && verdict === V.good) verdict = V.mid; // அரசு காரகனே பலம் குறைவு எனில் "வலுவாக" என்று சொல்லாதே
    const fields = [];
    if (sun && c.related(sun, sat)) fields.push("நிர்வாகம், வருவாய்த் துறை");
    if (c.related(c.find("செவ்வாய்"), l10) || (c.find("செவ்வாய்") && [6, 10].includes(c.houseOf(c.find("செவ்வாய்"))))) fields.push("காவல், பாதுகாப்பு, பொறியியல்");
    if (jup && (c.related(jup, l10) || c.aspectsHouse(jup, 10))) fields.push("கல்வி, நீதி, வங்கி");
    if (c.find("புதன்") && c.related(c.find("புதன்"), l10)) fields.push("எழுத்தர் / கணக்கு / தொடர்பு");
    effect.push(verdict === V.good ? "மொத்தத்தில்: அரசுப் பணி வாய்ப்பு உங்கள் ஜாதகத்தில் வலுவாக உள்ளது — போட்டித் தேர்வு முயற்சி பலன் தரும்."
      : verdict === V.mid ? "மொத்தத்தில்: அரசுப் பணி வாய்ப்பு நடுத்தரம் — தொடர் முயற்சியும் சரியான தசைக் காலமும் இணைந்தால் கைகூடும்."
      : "மொத்தத்தில்: அரசுப் பணிக் குறியீடு குறைவு — தனியார் / சுயதொழில் வழி எளிது; அரசுத் துறை வேண்டுமெனில் பொறுமையான, நீண்ட முயற்சி.");
    if (fields.length) effect.push(`ஏற்ற அரசுத் துறைகள்: ${uniq(fields).join("; ")}.`);
    return { title: "அரசு வேலை", verdict, nature, effect, todo: sun && c.weak("சூரியன்") ? ["ஞாயிறு சூரிய வழிபாடு, காலை சூரிய நமஸ்காரம் — சூரிய பலம் கூட்டும்."] : [] };
  },

  // 2 வேலையா வியாபாரமா — 10 (கர்மம்/சேவை) vs 7 (வணிகம்), புதன் (வணிகக் காரகன்), சனி (சேவை), ராகு (சுயமுயற்சி); 10-ஆம் அதிபதி அமர்வு
  //   (பலதீபிகை அத். 8 — 10-இல் புதன் → வணிகம், சனி → சேவை; பராசர ஹோரை அத். 11 — 7 = வணிகம், 10 = கர்மம்)
  jobVsBusiness(c) {
    const l10 = c.find(c.lordOfHouse(10)), l7 = c.find(c.lordOfHouse(7)), mer = c.find("புதன்"), sat = c.find("சனி"), rahu = c.find("ராகு"), sun = c.find("சூரியன்");
    let job = 0, biz = 0;
    const nature = [c.lordLine(10, "தொழில் (10-ஆம்)"), c.lordLine(7, "வணிகம் (7-ஆம்)"), c.line("வணிகக் காரகன்", mer), c.line("சேவைக் காரகன்", sat)];
    const effect = [];
    if (l10) {
      const lh = c.houseOf(l10);
      if ([7, 3, 11].includes(lh) || l10.ta === "புதன்" || l10.ta === "ராகு") { biz++; effect.push(`10-ஆம் அதிபதி ${l10.ta} ${ORD(lh)} வீட்டில் — சுயமுயற்சி / வணிகப் பாதை இயல்பாக அமையும்.`); }
      else if ([10, 1, 6, 2].includes(lh) || l10.ta === "சனி" || l10.ta === "சூரியன்") { job++; effect.push(`10-ஆம் அதிபதி ${l10.ta} ${ORD(lh)} வீட்டில் — நிலையான பணி / பதவி வழியே வளர்ச்சி.`); }
      else effect.push(c.lordEffect(10));
    }
    if (l10 && l7 && l10.ta === l7.ta) { biz++; effect.push(`10-ஆம், 7-ஆம் வீடுகளுக்கு ஒரே அதிபதி ${l10.ta} — பணியும் வணிகமும் இணையும் அமைப்பு; தொழிலில் கூட்டு / ஒப்பந்த வழி இயல்பு.`); }
    else if (c.related(l10, l7)) { biz++; effect.push("10-ஆம், 7-ஆம் அதிபதிகள் தொடர்பில் — கூட்டு / வணிகம் தொழிலுக்கு வலு."); }
    if (mer) { if (c.good("புதன்") || c.strength("புதன்") === "strong") { biz++; effect.push("புதன் பலம் — பேச்சு, கணக்கு, வணிகப் புத்தி சிறப்பு; வியாபாரத்தில் லாபம் காண முடியும்."); } else if (c.weak("புதன்")) { job++; effect.push("புதன் பலம் குறைவு — வணிக இடர்களைக் கையாள்வது சிரமம்; சம்பள வருமானம் நிம்மதி தரும்."); } }
    if (sat) { if ((c.good("சனி") || c.strength("சனி") === "strong") && (c.houseOf(sat) === 10 || c.aspectsHouse(sat, 10) || c.related(sat, l10))) { job++; effect.push("சனி 10-ஆம் வீட்டுடன் தொடர்பு — ஒழுக்கமான, நீண்ட கால சேவைப் பணி ஏற்றது."); } }
    if (rahu && [10, 7, 3, 11].includes(c.houseOf(rahu))) { biz++; effect.push(`ராகு ${ORD(c.houseOf(rahu))} வீட்டில் — புதுமையான, சுயமான முயற்சிக்குத் துணிவு.`); }
    if (sun && [10, 1, 11].includes(c.houseOf(sun)) && !c.weak("சூரியன்")) { job++; effect.push("சூரியன் வலு — பதவி, அதிகாரம் வழியே அங்கீகாரம்; பணியில் தலைமைப் பொறுப்பு."); }
    const d10l = c.d10Rashi(l10 ? l10.ta : ""); if (l10 && d10l != null && RASHI_LORD[d10l] === "புதன்") biz++;
    const verdict = biz > job ? V.good : job > biz ? V.mid : V.mid;
    const choice = biz > job + 1 ? "வியாபாரம் / சுயதொழில் உங்களுக்கு இயல்பாகப் பொருந்தும்." : job > biz + 1 ? "நிலையான வேலை (சம்பள வழி) உங்களுக்கு இயல்பாகப் பொருந்தும்." : biz > job ? "இரண்டும் சாத்தியம் — வணிகப் பக்கம் சற்று வலு; முதலில் வேலையில் அனுபவம், பின் சுயதொழில் என்ற வரிசை நல்லது." : job > biz ? "இரண்டும் சாத்தியம் — வேலைப் பக்கம் சற்று வலு; பணியுடன் பக்கத் தொழில் (பகுதி நேரம்) பொருந்தும்." : "இரண்டும் சம அளவில் — நடப்பு தசை எதைத் தூண்டுகிறதோ அதை முன்னிறுத்துங்கள்.";
    effect.push(`மொத்தத்தில்: ${choice}`);
    return { title: "வேலையா வியாபாரமா", verdict, nature, effect, todo: [] };
  },

  // 3 கடன் — 6-ஆம் வீடு (கடன், பராசர ஹோரை அத். 11), 6-ஆம் அதிபதி (6/8/12-இல் → கடன் தீரும்; 2/11-இல் → கடன் மீண்டும் வரும்), 2/11 அதிபதிகள் (மீட்புத் திறன்),
  //   செவ்வாய் (கடன் காரகன் — உத்தர காலாமிர்தம்), குரு பார்வை; கோசாரத்தில் சனி 3/6/11 → கடன் தீரும் காலம்
  debt(c, h, r, extras) {
    const l6 = c.find(c.lordOfHouse(6)), l2 = c.find(c.lordOfHouse(2)), l11 = c.find(c.lordOfHouse(11)), mars = c.find("செவ்வாய்"), jup = c.find("குரு");
    const nature = [c.lordLine(6, "கடன் (6-ஆம்)"), c.occLine(6, "6-ஆம் வீட்டில்"), c.lordLine(2, "செல்வம் (2-ஆம்)"), c.lordLine(11, "வருவாய் (11-ஆம்)"), c.line("கடன் காரகன்", mars)];
    const effect = []; let pos = 0, neg = 0;
    if (l6) {
      const lh = c.houseOf(l6);
      if (DUSTHANA.includes(lh)) { pos++; effect.push(`6-ஆம் அதிபதி ${l6.ta} ${ORD(lh)} வீட்டில் — கடன் முழுமையாகத் தீரும் அமைப்பு; தொடரும் கடன் இல்லை.`); }
      else if ([2, 11].includes(lh)) { neg++; effect.push(`6-ஆம் அதிபதி ${l6.ta} ${ORD(lh)} வீட்டில் — கடன் வாங்கிக் கடன் அடைக்கும் சுழல் வரலாம்; புதிய கடனைத் தவிர்க்கவும்.`); }
      else if (lh === 1 || lh === 4) { neg++; effect.push(`6-ஆம் அதிபதி ${l6.ta} ${ORD(lh)} வீட்டில் — கடன் சுமை மனதை அழுத்தும்; திட்டமிட்ட திருப்பிச் செலுத்தல் தேவை.`); }
      else effect.push(c.lordEffect(6));
    }
    const occ6 = c.occupants(6);
    if (occ6.some((p) => MALEFICS.has(p.ta))) { pos++; effect.push("6-ஆம் வீட்டில் பாபர் — கடன் / எதிர்ப்பை வெல்லும் ஆற்றல் உண்டு; போராடித் தீர்ப்பீர்கள்."); }
    if (occ6.some((p) => p.ta === "குரு" || p.ta === "சுக்கிரன்")) { neg++; effect.push("6-ஆம் வீட்டில் சுபர் — கடன் எளிதில் கிடைக்கும், ஆனால் தீர்வது மெதுவாக; வசதிக்காகக் கடன் வாங்குவதைக் குறைக்கவும்."); }
    if (l2 && !c.weak(l2.ta) && !DUSTHANA.includes(c.houseOf(l2))) { pos++; effect.push("2-ஆம் அதிபதி வலு — சேமிப்பு / திருப்பிச் செலுத்தும் திறன் உண்டு."); } else if (l2 && c.weak(l2.ta)) { neg++; effect.push("2-ஆம் அதிபதி பலம் குறைவு — வரவு–செலவுத் திட்டம் கட்டாயம்."); }
    if (l11 && !c.weak(l11.ta)) { pos++; effect.push("11-ஆம் அதிபதி வலு — வருமானம் தொடர்ந்து வரும்; கடன் படிப்படியாகக் குறையும்."); }
    if (mars && (c.houseOf(mars) === 6 || c.houseOf(mars) === 2 || c.houseOf(mars) === 8)) effect.push(`செவ்வாய் ${ORD(c.houseOf(mars))} வீட்டில் — அவசரக் கடன், வாகன / சொத்துக் கடன் வரலாம்; ஆவணங்களில் கவனம்.`);
    if (jup && (c.aspectsHouse(jup, 6) || c.aspectsHouse(jup, 2) || c.houseOf(jup) === 2)) { pos++; effect.push("குரு பார்வை 2/6-ஆம் வீட்டில் — உதவிக் கரம், நல்ல நிபந்தனையில் தீர்வு கிடைக்கும்."); }
    const verdict = tally(pos, neg);
    effect.push(verdict === V.good ? "மொத்தத்தில்: கடன் தீரும் அமைப்பு வலுவாக உள்ளது — சாதகக் காலத்தில் ஒரே முடிவாகத் தீர்க்க முயலுங்கள்."
      : verdict === V.mid ? "மொத்தத்தில்: கடன் படிப்படியாகத் தீரும் — ஒரு கடனை முடித்த பின்தான் அடுத்தது என்ற விதி வையுங்கள்."
      : "மொத்தத்தில்: கடன் சுழல் வரக்கூடிய அமைப்பு — புதிய கடனைத் தவிர்த்து, வருமானத்தில் ஒரு பகுதியை முதலில் கடனுக்கு ஒதுக்குங்கள்.");
    // கோசாரம் — சனி 3/6/11 (கடன் தீரும்), குரு 2/11 (வருவாய்)
    const when = [];
    const pta = r.planetTransitAnalysis;
    if (pta && pta.sani) when.push(pta.sani.houseFromMoon === 6 || pta.sani.houseFromMoon === 11 || pta.sani.houseFromMoon === 3 ? `இப்போதைய சனி கோசாரம் உங்கள் ராசிக்கு ${ORD(pta.sani.houseFromMoon)} இடத்தில் — கடன் தீர்க்க ஏற்ற காலம்.` : `இப்போதைய சனி கோசாரம் உங்கள் ராசிக்கு ${ORD(pta.sani.houseFromMoon)} இடத்தில் — கடனைச் சிறு பகுதிகளாகத் தீர்க்கவும்; புதிய கடன் வேண்டாம்.`);
    if (pta && pta.guru && [2, 11, 5, 9].includes(pta.guru.houseFromMoon)) when.push(`குரு கோசாரம் ${ORD(pta.guru.houseFromMoon)} இடத்தில் — வருவாய் உயர்வு; இக்காலத்தில் முடிக்க முயலுங்கள்.`);
    return { title: "கடன்", verdict, nature, effect, when, todo: ["செவ்வாய்க்கிழமை / சனிக்கிழமை கடன் தவணை செலுத்துவதைத் தொடங்கினால் நிறைவேறும் என்பது மரபு; ஆவணம் இல்லாக் கடன் வேண்டாம்."] };
  },

  // 4 வழக்கு / எதிரிகள் — 6-ஆம் வீடு (எதிரி), லக்னாதிபதி vs 6/7-ஆம் அதிபதி பலம் (நீங்கள் vs எதிர்த் தரப்பு), 6-இல் பாபர் = எதிரி அழிவு
  //   (பலதீபிகை அத். 8: 6-இல் பாபர் → எதிரிகளை வெல்வர்; பராசர ஹோரை அத். 24: 6-ஆம் அதிபதி × வீடு), குரு பார்வை லக்னத்தில் = நீதி சாதகம்; சனி கோசாரம் 3/6/11
  litigation(c, h, r) {
    const l1 = c.find(c.lordOfHouse(1)), l6 = c.find(c.lordOfHouse(6)), l7 = c.find(c.lordOfHouse(7)), jup = c.find("குரு"), mars = c.find("செவ்வாய்");
    const nature = [c.lordLine(1, "லக்ன"), c.lordLine(6, "எதிரி (6-ஆம்)"), c.occLine(6, "6-ஆம் வீட்டில்"), c.lordLine(7, "எதிர்த் தரப்பு (7-ஆம்)")];
    const effect = []; let pos = 0, neg = 0;
    const rank = { strong: 2, medium: 1, weak: 0 };
    if (l1 && l6) {
      const a = rank[c.strength(l1.ta)] + (c.good(l1.ta) ? 1 : 0) - (c.weak(l1.ta) ? 1 : 0), b = rank[c.strength(l6.ta)] + (c.good(l6.ta) ? 1 : 0) - (c.weak(l6.ta) ? 1 : 0);
      if (a > b) { pos++; effect.push("லக்னாதிபதி எதிரி அதிபதியை விட வலுவானவர் — மோதலில் உங்கள் பக்கம் மேலோங்கும்."); }
      else if (b > a) { neg++; effect.push("எதிரி அதிபதி லக்னாதிபதியை விட வலுவானவர் — நேரடி மோதலைத் தவிர்த்து, சமரசம் / சட்ட வழி நல்லது."); }
      else effect.push("லக்னாதிபதியும் எதிரி அதிபதியும் சம பலத்தில் — நீண்ட இழுபறி; பொறுமை வெல்லும்.");
    }
    const occ6 = c.occupants(6);
    if (occ6.some((p) => MALEFICS.has(p.ta))) { pos++; effect.push(`6-ஆம் வீட்டில் ${occ6.filter((p) => MALEFICS.has(p.ta)).map((p) => p.ta).join(", ")} — எதிரிகள் தாமே பின்வாங்கும் அமைப்பு; தைரியம் உண்டு.`); }
    if (occ6.some((p) => BENEFICS.has(p.ta))) effect.push("6-ஆம் வீட்டில் சுபர் — எதிரிகள் தொல்லை தருவதில்லை; ஆனால் சமரசம் தாமதமாகும்.");
    if (l6 && DUSTHANA.includes(c.houseOf(l6))) { pos++; effect.push(`6-ஆம் அதிபதி ${ORD(c.houseOf(l6))} வீட்டில் — எதிரிகளின் பலம் தானே குறையும்.`); }
    if (l7 && l1 && c.strength(l7.ta) === "strong" && c.strength(l1.ta) !== "strong") { neg++; effect.push("7-ஆம் அதிபதி பலம் — எதிர்த் தரப்பு வலுவாக வாதிடும்; ஆவணச் சான்றுகளில் முழுக் கவனம்."); }
    if (jup && (c.aspectsHouse(jup, 1) || c.houseOf(jup) === 1 || c.aspectsHouse(jup, 6))) { pos++; effect.push("குரு பார்வை லக்னம் / 6-ஆம் வீட்டில் — நீதி உங்கள் பக்கம் சாயும்; நேர்மையான வழியே வெற்றி."); }
    if (mars && [6, 7, 1].includes(c.houseOf(mars))) effect.push(`செவ்வாய் ${ORD(c.houseOf(mars))} வீட்டில் — வாக்குவாதம் விரைவில் முற்றும்; கோபத்தைக் கட்டுப்படுத்தினால் லாபம்.`);
    const verdict = tally(pos, neg);
    effect.push(verdict === V.good ? "மொத்தத்தில்: வழக்கு / எதிர்ப்பில் சாதகம் உங்கள் பக்கம் — உறுதியாக நிற்கலாம்."
      : verdict === V.mid ? "மொத்தத்தில்: சமநிலை — சமரசத்துக்கு வாய்ப்பு வந்தால் ஏற்பது லாபம்; இழுபறி நீளலாம்."
      : "மொத்தத்தில்: கவனம் தேவை — மோதலை நீட்டிக்காமல் சமரசம் / வல்லுநர் துணையுடன் முடிப்பது நல்லது.");
    const when = [];
    const pta = r.planetTransitAnalysis;
    if (pta && pta.sani) when.push([3, 6, 11].includes(pta.sani.houseFromMoon) ? `சனி கோசாரம் உங்கள் ராசிக்கு ${ORD(pta.sani.houseFromMoon)} இடத்தில் — எதிரிகள் பின்வாங்கும் காலம்; முடிவுக்கு ஏற்றது.` : `சனி கோசாரம் ${ORD(pta.sani.houseFromMoon)} இடத்தில் — இப்போது அவசர முடிவு வேண்டாம்; பொறுமையாக நகர்த்தவும்.`);
    if (pta && pta.guru && [1, 5, 9, 11].includes(pta.guru.houseFromMoon)) when.push(`குரு கோசாரம் ${ORD(pta.guru.houseFromMoon)} இடத்தில் — நியாயம் கிடைக்கும் காலம்.`);
    return { title: "வழக்கு / எதிரிகள்", verdict, nature, effect, when, todo: ["செவ்வாய்க்கிழமை முருகன் / ஹனுமான் வழிபாடு — தைரியம், எதிர்ப்பு நீக்கம் என்பது மரபு."] };
  },

  // 5 இரண்டாம் திருமணம் — மென்மையான குறியீடு மட்டும்: 7-ஆம் அதிபதி உபய ராசியில், 7-இல் இரு கிரகம், சுக்கிரன் உபய ராசியில் 7-ஆம் அதிபதியுடன், 7/2-இல் பாபர், 7-ஆம் அதிபதி 6/8/12
  //   (பலதீபிகை அத். 11; பராசர ஹோரை அத். 18) — "நிச்சயம்" என்று சொல்வதில்லை; முதல் திருமணத்தைக் காக்கும் வழியே பதில்
  secondMarriage(c) {
    const l7 = c.find(c.lordOfHouse(7)), ven = c.find("சுக்கிரன்"), occ7 = c.occupants(7);
    const nature = [c.lordLine(7, "திருமண (7-ஆம்)"), c.occLine(7, "7-ஆம் வீட்டில்"), c.line("களத்திர காரகன்", ven)];
    const effect = []; let marks = 0;
    if (l7 && DUAL.includes(l7.rashiIdx)) { marks++; effect.push(`7-ஆம் அதிபதி ${l7.ta} உபய ராசியில் (${l7.rashi}) — உறவில் இரட்டைத் தன்மை / இரு கட்டக் குறியீடு.`); }
    if (occ7.length >= 2) { marks++; effect.push(`7-ஆம் வீட்டில் ${occ7.map((p) => p.ta).join(", ")} — ஒன்றுக்கு மேற்பட்ட உறவுச் சாத்தியக் குறியீடு.`); }
    if (ven && DUAL.includes(ven.rashiIdx) && l7 && c.related(ven, l7)) { marks++; effect.push("சுக்கிரன் உபய ராசியில் 7-ஆம் அதிபதியுடன் தொடர்பு — மறுவாய்ப்புக் குறியீடு."); }
    if (l7 && DUSTHANA.includes(c.houseOf(l7))) { marks++; effect.push(`7-ஆம் அதிபதி ${ORD(c.houseOf(l7))} வீட்டில் — முதல் உறவில் தடை / இடைவெளி வரக்கூடிய அமைப்பு.`); }
    const mal7 = occ7.filter((p) => MALEFICS.has(p.ta) && p.ta !== c.lordOfHouse(7));
    if (mal7.length >= 2 || (mal7.length && c.occupants(2).some((p) => MALEFICS.has(p.ta)))) { marks++; effect.push("7 / 2-ஆம் வீடுகளில் பாபர் — உறவில் பொறுமை சோதிக்கப்படும்."); }
    const jupOn = c.find("குரு") && (c.aspectsHouse(c.find("குரு"), 7) || c.houseOf(c.find("குரு")) === 7);
    if (jupOn) effect.push("குரு 7-ஆம் வீட்டைப் பார்க்கிறார் — உறவைக் காக்கும் பலம்; குறியீடுகள் பலன் தராமல் போகலாம்.");
    const verdict = marks >= 3 && !jupOn ? V.care : marks >= 2 ? V.mid : V.good;
    effect.push(verdict === V.good ? "மொத்தத்தில்: இரண்டாம் திருமணக் குறியீடு உங்கள் ஜாதகத்தில் வலுவாக இல்லை — ஒரே உறவு நிலைக்கும் அமைப்பு."
      : verdict === V.mid ? "மொத்தத்தில்: சில குறியீடுகள் உண்டு — அவை 'கட்டாயம் இரண்டாம் திருமணம்' என்று பொருளல்ல; முதல் உறவில் பொறுமையும் பேச்சும் இருந்தால் நிலைக்கும்."
      : "மொத்தத்தில்: உறவில் இரு கட்டக் குறியீடுகள் தெளிவாக உள்ளன — முதல் உறவைக் காக்க முயற்சியும் பரிகாரமும் உதவும்; தனியே முடிவெடுக்கும் முன் ஜோதிடரிடம் நேரில் பொருத்தம் பார்க்கவும்.");
    return { title: "இரண்டாம் திருமணக் குறியீடு", verdict, nature, effect, todo: verdict !== V.good ? ["வெள்ளிக்கிழமை சுக்கிர / லட்சுமி வழிபாடு, துணையுடன் இணைந்து வழிபடுதல் — உறவு வலுப்படும் என்பது மரபு."] : [] };
  },

  // 6 திருமண நிலைத்தன்மை (விவாகரத்துக் கேள்வி) — 7-ஆம் அதிபதி 6/8/12, 7-இல் சனி/செவ்வாய்/ராகு, சுக்கிரன் பலவீனம்/ராகுவுடன், 2-இல் பாபர், நவாம்ச 7-ஆம் அதிபதி; குரு/சுக்கிரன் பார்வை = காப்பு
  //   "விவாகரத்து ஆகும்" என்று எங்கும் சொல்வதில்லை — நிலைத்தன்மை: உறுதி / பொறுமை தேவை / கவனம் (கனிவான தொனி)
  stability(c) {
    const l7 = c.find(c.lordOfHouse(7)), ven = c.find("சுக்கிரன்"), jup = c.find("குரு"), occ7 = c.occupants(7), occ2 = c.occupants(2);
    const nature = [c.lordLine(7, "திருமண (7-ஆம்)"), c.occLine(7, "7-ஆம் வீட்டில்"), c.line("களத்திர காரகன்", ven), c.occLine(2, "குடும்ப (2-ஆம்) வீட்டில்")];
    const effect = []; let pos = 0, neg = 0;
    if (l7 && DUSTHANA.includes(c.houseOf(l7))) { neg++; effect.push(`7-ஆம் அதிபதி ${l7.ta} ${ORD(c.houseOf(l7))} வீட்டில் — உறவில் இடைவெளி / புரிதல் குறைவு வரலாம்; பேச்சே மருந்து.`); }
    else if (l7 && (KENDRA.includes(c.houseOf(l7)) || TRIKONA.includes(c.houseOf(l7)))) { pos++; effect.push(`7-ஆம் அதிபதி ${l7.ta} ${ORD(c.houseOf(l7))} வீட்டில் — உறவுக்கு உறுதியான அடித்தளம்.`); }
    const mal7 = occ7.filter((p) => ["சனி", "செவ்வாய்", "ராகு", "கேது", "சூரியன்"].includes(p.ta));
    if (mal7.length) { neg += Math.min(2, mal7.length); effect.push(`7-ஆம் வீட்டில் ${mal7.map((p) => p.ta).join(", ")} — துணையிடம் கடுமை / தூரம் உணரும் தருணங்கள் வரும்; மென்மையான பேச்சு தேவை.`); }
    if (occ7.some((p) => BENEFICS.has(p.ta))) { pos++; effect.push("7-ஆம் வீட்டில் சுபர் — அன்பும் ஒத்துழைப்பும் உறவைக் காக்கும்."); }
    if (ven) { if (c.weak("சுக்கிரன்")) { neg++; effect.push("சுக்கிரன் பலம் குறைவு — இல்லற இன்பத்தில் சோர்வு வரலாம்; சிறு மகிழ்ச்சிகளை வளர்க்கவும்."); } else if (c.good("சுக்கிரன்")) { pos++; effect.push("சுக்கிரன் நல்ல நிலையில் — அன்பும் இணக்கமும் இயல்பாக உண்டு."); }
      const rahu = c.find("ராகு"); if (rahu && c.conj(ven, rahu)) { neg++; effect.push("சுக்கிரன்–ராகு சேர்க்கை — எதிர்பார்ப்பு அதிகம், ஏமாற்ற உணர்வு வரலாம்; வெளிப்படைத் தன்மை காக்கும்."); } }
    if (occ2.some((p) => MALEFICS.has(p.ta) && p.ta !== c.lordOfHouse(2))) { neg++; effect.push("2-ஆம் வீட்டில் பாபர் — குடும்பப் பேச்சில் கடுஞ்சொல் தவிர்க்க வேண்டும்."); }
    if (jup && (c.aspectsHouse(jup, 7) || c.houseOf(jup) === 7 || (l7 && c.related(jup, l7)))) { pos++; effect.push("குரு 7-ஆம் வீட்டைக் காக்கிறார் — பிரிவுக் குறியீடுகள் பலன் தராமல் போகும்; உறவு நிலைக்கும்."); }
    const nav7 = c.navRashi(l7 ? l7.ta : ""); if (l7 && nav7 != null) { const st = c.status(l7.ta); if (st === "நீசம்") neg++; }
    const verdict = tally(pos, neg);
    effect.push(verdict === V.good ? "மொத்தத்தில்: திருமண வாழ்வு நிலைக்கும் அமைப்பு — சிறு சண்டைகள் வந்தாலும் பிரிவுக் குறியீடு இல்லை."
      : verdict === V.mid ? "மொத்தத்தில்: உறவில் ஏற்ற இறக்கம் வரும், ஆனால் பிரிவு கட்டாயம் அல்ல — பொறுமை, நேரடிப் பேச்சு, இருவரும் விட்டுக்கொடுத்தல் உறவைக் காக்கும்."
      : "மொத்தத்தில்: உறவில் கவனம் தேவையான அமைப்பு — தனியே முடிவெடுக்காமல் ஆலோசனை (குடும்ப / உறவு ஆலோசகர்) பெறுவது நல்லது; பரிகாரமும் உதவும்.");
    return { title: "திருமண வாழ்வின் நிலைத்தன்மை", verdict, nature, effect, todo: verdict !== V.good ? ["வெள்ளிக்கிழமை இருவரும் இணைந்து சுக்கிர / உமா-மகேஸ்வர வழிபாடு — இணக்கம் கூடும் என்பது மரபு."] : [] };
  },

  // 7 வெளிநாடு — எந்தத் திசை: 12-ஆம் வீடு (தொலைவு), 9-ஆம் (தொலைதூரப் பயணம்), 3-ஆம் (குறும்பயணம்), ராகு (வெளிநாட்டுக் காரகன்)
  //   திசை = 12-ஆம் அதிபதி நிற்கும் ராசியின் திசை (பராசர ஹோரை அத். 4) + 12-இல் நிற்கும் கிரகத்தின் திசை (அத். 3); ஜாமக்கோள் அட்டவணை இல்லை
  abroadDirection(c, h, r, extras) {
    const l12 = c.find(c.lordOfHouse(12)), l9 = c.find(c.lordOfHouse(9)), rahu = c.find("ராகு"), occ12 = c.occupants(12);
    const nature = [c.lordLine(12, "தொலைவு (12-ஆம்)"), c.occLine(12, "12-ஆம் வீட்டில்"), c.lordLine(9, "தொலைதூரப் பயண (9-ஆம்)"), c.line("வெளிநாட்டுக் காரகன்", rahu)];
    const effect = [];
    const dirs = [];
    if (l12) dirs.push({ d: RASHI_DIR[l12.rashiIdx % 4], why: `12-ஆம் அதிபதி ${l12.ta} ${l12.rashi} ராசியில்` });
    for (const p of occ12.slice(0, 2)) dirs.push({ d: PLANET_DIR[p.ta], why: `12-ஆம் வீட்டில் ${p.ta}` });
    if (l9) dirs.push({ d: RASHI_DIR[l9.rashiIdx % 4], why: `9-ஆம் அதிபதி ${l9.ta} ${l9.rashi} ராசியில்` });
    if (rahu) dirs.push({ d: RASHI_DIR[rahu.rashiIdx % 4], why: `ராகு ${rahu.rashi} ராசியில்` });
    const count = {}; for (const x of dirs) count[x.d] = (count[x.d] || 0) + 1;
    const ranked = Object.keys(count).sort((a, b) => count[b] - count[a]);
    if (ranked.length) effect.push(`பிறந்த இடத்திலிருந்து ${ranked[0]} திசை முதன்மையாகச் சாதகம் (${dirs.filter((x) => x.d === ranked[0]).map((x) => x.why).join("; ")})${ranked[1] ? `; இரண்டாவது ${ranked[1]} திசை.` : "."}`);
    const ka = extras.keyAreas && extras.keyAreas.foreign;
    if (ka && ka.verdict) effect.push(`வெளிநாட்டு வாய்ப்பு: ${String(ka.verdict).replace(/\s*\(.*$/, "")}${ka.summary ? ` — ${String(ka.summary).replace(/\s*\(குறிப்பு:[\s\S]*$/, "")}` : ""}`);
    if (l12 && [9, 12, 3].includes(c.houseOf(l12))) effect.push("12-ஆம் அதிபதி பயண வீடுகளில் — நீண்ட காலம் வெளிநாட்டில் வசிக்கும் குறியீடு.");
    else if (l12 && [1, 4, 2].includes(c.houseOf(l12))) effect.push("12-ஆம் அதிபதி சொந்த வீடு / உடல் வீடுகளில் — வெளிநாடு சென்றாலும் சொந்த ஊர்த் தொடர்பு விடாது; திரும்பி வரும் குறியீடு.");
    if (rahu && [12, 9, 3, 7].includes(c.houseOf(rahu))) effect.push(`ராகு ${ORD(c.houseOf(rahu))} வீட்டில் — வெளிநாட்டு வாய்ப்பு திடீரென வரும்; தொழில்நுட்பம் / வணிகத் தொடர்பு வழியே.`);
    const kind = l9 && !c.weak(l9.ta) && c.houseOf(l9) !== 12 ? "உயர் கல்வி / தர்ம நோக்கில் தொலைதூரப் பயணம்" : "வேலை / குடியேற்ற நோக்கில் வெளிநாடு";
    effect.push(`பயண வகை: ${kind}.`);
    return { title: "வெளிநாடு — எந்தத் திசை", verdict: null, nature, effect, note: "திசை = உங்கள் பிறந்த ஊரிலிருந்து; நாட்டின் பெயர் ஜாதகத்தில் இல்லை — திசையும் வாய்ப்பும் மட்டும்." };
  },

  // 8 இடம் மாற்றம் — 4-ஆம் வீடு (வீடு/இருப்பிடம்), 4-ஆம் அதிபதி 3/9/12-இல் அல்லது சனி/ராகுவுடன் → பிறந்த இடம் விட்டு வாழ்தல்; 4-இல் 4-ஆம் அதிபதி → நிலைத்த இருப்பு
  //   (பராசர ஹோரை அத். 24 — 4-ஆம் அதிபதி × வீடு); நடப்பு தசை அதிபதி 4/12/9-உடன் தொடர்பு = இப்போது மாற்றம் தூண்டப்படுகிறதா; சனி கோசாரம் 4 = வீட்டு விஷயத்தில் கவனம்
  relocation(c, h, r, extras) {
    const l4 = c.find(c.lordOfHouse(4)), sat = c.find("சனி"), rahu = c.find("ராகு"), occ4 = c.occupants(4);
    const nature = [c.lordLine(4, "இருப்பிட (4-ஆம்)"), c.occLine(4, "4-ஆம் வீட்டில்"), c.lordLine(12, "தொலைவு (12-ஆம்)")];
    const effect = []; let move = 0, stay = 0;
    if (l4) {
      const lh = c.houseOf(l4);
      if ([3, 9, 12].includes(lh)) { move++; effect.push(`4-ஆம் அதிபதி ${l4.ta} ${ORD(lh)} வீட்டில் — பிறந்த இடம் விட்டு வாழும் குறியீடு; இடம் மாற்றம் இயல்பாக அமையும்.`); }
      else if (lh === 4 || lh === 1 || lh === 2) { stay++; effect.push(`4-ஆம் அதிபதி ${l4.ta} ${ORD(lh)} வீட்டில் — நிலைத்த இருப்பு; தேவைக்காக மட்டும் மாற்றம்.`); }
      else effect.push(c.lordEffect(4));
    }
    if (occ4.some((p) => p.ta === "சனி" || p.ta === "ராகு" || p.ta === "கேது")) { move++; effect.push(`4-ஆம் வீட்டில் ${occ4.filter((p) => ["சனி", "ராகு", "கேது"].includes(p.ta)).map((p) => p.ta).join(", ")} — ஒரே இடத்தில் நீண்ட காலம் தங்காத அமைப்பு; மாற்றம் புதிய வாய்ப்பு தரும்.`); }
    if (occ4.some((p) => p.ta === "குரு" || p.ta === "சுக்கிரன்" || p.ta === "சந்திரன்")) { stay++; effect.push("4-ஆம் வீட்டில் சுபர் — சொந்த வீட்டு சுகம் வலு; மாறினாலும் வசதியான இடம் அமையும்."); }
    const dd = c.dasha(extras.dashaData || r.dashaData);
    const mdP = dd.md ? c.find(dd.md) : null, adP = dd.ad ? c.find(dd.ad) : null;
    const touches = (p) => p && ([4, 12, 9, 3].includes(c.houseOf(p)) || p.ta === c.lordOfHouse(4) || p.ta === c.lordOfHouse(12) || p.ta === c.lordOfHouse(9));
    if (touches(mdP) || touches(adP)) { move++; effect.push(`நடப்பு ${touches(mdP) ? `${dd.md} தசை` : `${dd.ad} புக்தி`} இருப்பிட / பயண வீடுகளைத் தூண்டுகிறது — இப்போது இடம் மாற்றம் கைகூடும் காலம்.`); }
    else if (dd.md) effect.push("நடப்பு தசை இருப்பிட வீடுகளைத் தூண்டவில்லை — அவசரமில்லாத மாற்றம் தள்ளிப்போடலாம்.");
    const pta = r.planetTransitAnalysis;
    const when = [];
    if (pta && pta.sani) when.push(pta.sani.houseFromMoon === 4 ? "சனி கோசாரம் உங்கள் ராசிக்கு 4-ஆம் இடத்தில் — வீட்டு விஷயங்களில் தாமதம் வரலாம்; ஆவணங்களை இரு முறை சரிபார்க்கவும்." : [3, 6, 11].includes(pta.sani.houseFromMoon) ? "சனி கோசாரம் சாதகம் — மாற்றத்துக்கு ஏற்ற காலம்." : `சனி கோசாரம் ${ORD(pta.sani.houseFromMoon)} இடத்தில் — திட்டமிட்டு, நல்ல நாளில் மாறவும்.`);
    if (pta && pta.guru && [2, 4, 7, 9, 11].includes(pta.guru.houseFromMoon)) when.push(`குரு கோசாரம் ${ORD(pta.guru.houseFromMoon)} இடத்தில் — புதிய இடம் நன்மை தரும் காலம்.`);
    const verdict = move > stay ? V.good : stay > move ? V.mid : V.mid;
    effect.push(move > stay ? "மொத்தத்தில்: இடம் மாற்றம் உங்களுக்குச் சாதகம் — திட்டமிட்டு முன்னேறலாம்." : stay > move ? "மொத்தத்தில்: இருக்கும் இடமே உங்களுக்கு நிலை தரும் — கட்டாயத் தேவை இருந்தால் மட்டும் மாறவும்." : "மொத்தத்தில்: இரண்டும் சமம் — தொழில் / குடும்பத் தேவை எதைக் கேட்கிறதோ அதன்படி முடிவெடுக்கலாம்.");
    return { title: "இடம் / வீடு மாற்றம்", verdict, nature, effect, when, todo: ["கிரகப்பிரவேசம் / இடம் மாற்றத்துக்கு நல்ல நாள்: நாட்காட்டி › கிரகப்பிரவேசம் சில்லு."] };
  },

  // 9 முதலீடு / திடீர்ப் பணம் — 5 (ஊகம்), 8 (திடீர் / எதிர்பாராத), 11 (லாபம்), 2 (சேமிப்பு), ராகு; 2/10/11 வலு = உழைப்பு வழி வருமானம்
  //   (பராசர ஹோரை அத். 11 — 5 = புத்தி/ஊகம், 8 = திடீர்; உத்தர காலாமிர்தம் — 11 = லாபம்). ஜாதகக் குறியீடு மட்டும் — வாங்க/விற்க ஆலோசனை இல்லை (safety.js முதலீட்டுக் குறிப்பு சேரும்)
  investment(c) {
    const l5 = c.find(c.lordOfHouse(5)), l8 = c.find(c.lordOfHouse(8)), l11 = c.find(c.lordOfHouse(11)), l2 = c.find(c.lordOfHouse(2)), rahu = c.find("ராகு"), jup = c.find("குரு");
    const nature = [c.lordLine(5, "ஊகம் / புத்தி (5-ஆம்)"), c.lordLine(11, "லாபம் (11-ஆம்)"), c.lordLine(8, "திடீர்ப் பணம் (8-ஆம்)"), c.lordLine(2, "சேமிப்பு (2-ஆம்)"), c.line("", rahu)];
    const effect = []; let spec = 0, steady = 0;
    if (l5 && l11 && c.related(l5, l11)) { spec++; effect.push("5-ஆம், 11-ஆம் அதிபதிகள் தொடர்பு — ஊகம் வழி லாபம் காணும் புத்தி உண்டு."); }
    if (l5 && !c.weak(l5.ta) && [1, 5, 9, 11, 2].includes(c.houseOf(l5))) { spec++; effect.push(`5-ஆம் அதிபதி ${l5.ta} ${ORD(c.houseOf(l5))} வீட்டில் வலு — கணிப்புத் திறன் நன்று.`); }
    else if (l5 && (c.weak(l5.ta) || DUSTHANA.includes(c.houseOf(l5)))) { effect.push(`5-ஆம் அதிபதி ${l5.ta} ${c.weak(l5.ta) ? "பலம் குறைவு" : `${ORD(c.houseOf(l5))} வீட்டில்`} — ஊக முதலீட்டில் இழப்புக் குறியீடு; உத்தரவாத வழிகள் நல்லது.`); }
    if (l8 && [2, 11].includes(c.houseOf(l8))) { spec++; effect.push(`8-ஆம் அதிபதி ${l8.ta} ${ORD(c.houseOf(l8))} வீட்டில் — எதிர்பாராத வரவு / மரபுச் சொத்து வழிப் பணம் குறியீடு.`); }
    if (rahu && [5, 11, 2, 8].includes(c.houseOf(rahu))) effect.push(`ராகு ${ORD(c.houseOf(rahu))} வீட்டில் — திடீர் லாபமும் திடீர் இழப்பும் இரண்டும் சாத்தியம்; அளவோடு மட்டும்.`);
    if (l2 && l11 && !c.weak(l2.ta) && !c.weak(l11.ta)) { steady++; effect.push("2-ஆம், 11-ஆம் அதிபதிகள் வலு — உழைப்பு / சேமிப்பு வழி செல்வம் நிலைக்கும்; இதுவே உங்கள் பலம்."); }
    if (jup && (c.aspectsHouse(jup, 2) || c.aspectsHouse(jup, 11) || c.aspectsHouse(jup, 5))) { steady++; effect.push("குரு பார்வை செல்வ வீடுகளில் — நீண்ட கால, பாதுகாப்பான முதலீடு பலன் தரும்."); }
    if (l5 && !effect.some((e) => e.startsWith("5-ஆம் அதிபதி"))) effect.push(`5-ஆம் அதிபதி ${l5.ta} ${ORD(c.houseOf(l5))} வீட்டில் — ஊகப் புத்தி நடுத்தரம்; ஆய்ந்து, சிறு தொகையில் மட்டும் முயல்வது ஏற்றது.`);
    if (l11) effect.push(c.weak(l11.ta) ? `11-ஆம் அதிபதி ${l11.ta} பலம் குறைவு — லாபம் நிலையற்றது; எதிர்பார்த்த வருவாயை முன்கூட்டியே செலவிடாதீர்கள்.` : DUSTHANA.includes(c.houseOf(l11)) ? `11-ஆம் அதிபதி ${l11.ta} ${ORD(c.houseOf(l11))} வீட்டில் — லாபம் திடீர் / மறைமுக வழியில்; கணக்கு வைத்துச் செய்யவும்.` : `11-ஆம் அதிபதி ${l11.ta} ${ORD(c.houseOf(l11))} வீட்டில் — வருவாய் வழி நிலையானது.`);
    const verdict = spec >= 2 ? V.mid : steady >= 1 ? V.mid : V.care;
    effect.push(spec >= 2 && steady ? "மொத்தத்தில்: ஊக வழியும் நிலையான வழியும் இரண்டும் குறியீடு உண்டு — பெரும் பகுதி பாதுகாப்பாக, சிறு பகுதி மட்டும் இடர் வழியில் என்பது ஜாதகத்துக்கு ஏற்ற முறை."
      : spec >= 2 ? "மொத்தத்தில்: ஊக லாபக் குறியீடு உண்டு, ஆனால் சேமிப்பு வீடு வலு குறைவு — வந்ததைச் சேமிக்கும் ஒழுக்கம் முக்கியம்."
      : steady ? "மொத்தத்தில்: திடீர்ப் பணக் குறியீடு குறைவு; உழைப்பும் சேமிப்பும் வழியே செல்வம் — லாட்டரி / ஊக வழிகள் ஜாதகத்துக்கு ஏற்றவை அல்ல."
      : "மொத்தத்தில்: ஊக முதலீட்டுக் குறியீடு பலமில்லை — இடர் வழிகளைத் தவிர்ப்பது நல்லது.");
    return { title: "முதலீடு / திடீர்ப் பணம்", verdict, nature, effect, note: "இது ஜாதகக் குறியீடு மட்டும்; எதை வாங்க / விற்க என்பது நிதி ஆலோசகரிடம்." };
  },

  // 10 சகோதரர் — 3-ஆம் வீடு (இளைய), 11-ஆம் (மூத்த), 3-ஆம் அதிபதி, செவ்வாய் (சகோதர காரகன்); 3-இல் சுபர்/பாபர்; குரு பார்வை
  //   (பராசர ஹோரை அத். 11, 24; பலதீபிகை அத். 8)
  siblings(c) {
    const l3 = c.find(c.lordOfHouse(3)), l11 = c.find(c.lordOfHouse(11)), mars = c.find("செவ்வாய்"), occ3 = c.occupants(3), occ11 = c.occupants(11);
    const nature = [c.lordLine(3, "இளைய சகோதர (3-ஆம்)"), c.occLine(3, "3-ஆம் வீட்டில்"), c.lordLine(11, "மூத்த சகோதர (11-ஆம்)"), c.line("சகோதர காரகன்", mars)];
    const effect = []; let pos = 0, neg = 0;
    if (l3) { const lh = c.houseOf(l3); if (DUSTHANA.includes(lh)) { neg++; effect.push(`3-ஆம் அதிபதி ${l3.ta} ${ORD(lh)} வீட்டில் — சகோதரருடன் தூரம் / புரிதல் குறைவு வரலாம்; முதல் அடி நீங்கள் எடுத்தால் சரியாகும்.`); } else if (KENDRA.includes(lh) || TRIKONA.includes(lh) || lh === 11 || lh === 3) { pos++; effect.push(`3-ஆம் அதிபதி ${l3.ta} ${ORD(lh)} வீட்டில் — சகோதர உறவு ஆதரவாகவும் துணையாகவும் இருக்கும்.`); } else effect.push(c.lordEffect(3)); }
    if (occ3.some((p) => BENEFICS.has(p.ta))) { pos++; effect.push("3-ஆம் வீட்டில் சுபர் — சகோதரர் வழி மகிழ்ச்சி, உதவி."); }
    if (occ3.some((p) => ["சனி", "ராகு", "கேது"].includes(p.ta))) { neg++; effect.push("3-ஆம் வீட்டில் சனி / ராகு / கேது — சகோதரர் எண்ணிக்கை குறைவு அல்லது தூர வாழ்க்கை; உறவில் பொறுமை தேவை."); }
    if (mars) { if (c.good("செவ்வாய்")) { pos++; effect.push("செவ்வாய் நல்ல நிலையில் — சகோதர பந்தம் வலுவானது; துணிவும் ஒற்றுமையும் உண்டு."); } else if (c.weak("செவ்வாய்")) { neg++; effect.push("செவ்வாய் பலம் குறைவு — சொத்து / பேச்சில் சிறு முரண் வரலாம்; எழுத்து மூலம் தெளிவு வைக்கவும்."); } }
    if (l11 && !c.weak(l11.ta) && occ11.every((p) => !["சனி", "ராகு"].includes(p.ta))) effect.push("11-ஆம் வீடு நன்று — மூத்த சகோதரர் / நண்பர் வழி ஆதரவு.");
    const verdict = tally(pos, neg);
    effect.push(verdict === V.good ? "மொத்தத்தில்: சகோதர உறவு உங்களுக்கு பலம் — இணைந்து செயல்பட்டால் இருவருக்கும் லாபம்." : verdict === V.mid ? "மொத்தத்தில்: உறவு நடுத்தரம் — சொத்து / பொறுப்புப் பேச்சை முன்கூட்டியே தெளிவாக்கினால் நட்பு நிலைக்கும்." : "மொத்தத்தில்: உறவில் தூரம் வரக்கூடிய அமைப்பு — எதிர்பார்ப்பைக் குறைத்து, அன்பை மட்டும் தந்தால் மனம் அமைதியாகும்.");
    return { title: "சகோதரர் உறவு", verdict, nature, effect, todo: verdict === V.care ? ["செவ்வாய்க்கிழமை முருகன் வழிபாடு, சகோதரருக்கு ஒரு சிறு உதவி — பந்தம் மென்மையாகும் என்பது மரபு."] : [] };
  },

  // 11 பெற்றோர் — 4 (தாய், சந்திரன்), 9 (தந்தை, சூரியன்); அதிபதி அமர்வு, வீட்டில் பாபர், காரகன் பலம்; சனி கோசாரம் 4/9 = கவனம் தரும் காலம்
  //   நோய்ப் பெயர் / ஆயுள் இல்லை — "கவனம் தேவை காலம்" மட்டும் (Play Store)
  parents(c, h, r) {
    const l4 = c.find(c.lordOfHouse(4)), l9 = c.find(c.lordOfHouse(9)), moon = c.find("சந்திரன்"), sun = c.find("சூரியன்");
    const nature = [c.lordLine(4, "தாய் (4-ஆம்)"), c.line("மாதுர் காரகன்", moon), c.lordLine(9, "தந்தை (9-ஆம்)"), c.line("பிதுர் காரகன்", sun)];
    const effect = [];
    const side = (n, lord, karaka, who) => {
      const occ = c.occupants(n); let pos = 0, neg = 0;
      if (lord) { const lh = c.houseOf(lord); if (DUSTHANA.includes(lh)) neg++; else if (KENDRA.includes(lh) || TRIKONA.includes(lh) || lh === 11 || lh === 2) pos++; }
      if (occ.some((p) => MALEFICS.has(p.ta) && p.ta !== c.lordOfHouse(n))) neg++;
      if (occ.some((p) => BENEFICS.has(p.ta))) pos++;
      if (karaka && c.good(karaka.ta)) pos++; else if (karaka && c.weak(karaka.ta)) neg++;
      const v = tally(pos, neg);
      return `${who}: ${v === V.good ? "ஆதரவும் ஆசியும் வலுவாக உண்டு; பெரிய கவலை இல்லை." : v === V.mid ? "பொதுவாக நன்று; வயதுக்கேற்ற ஓய்வும் வழக்கமான பரிசோதனையும் போதும்." : "கவனம் தேவை — அவர்களுக்கு நேரம் ஒதுக்குவதும் வழக்கமான மருத்துவப் பரிசோதனையும் நல்லது."}`;
    };
    effect.push(side(4, l4, moon, "தாய்"), side(9, l9, sun, "தந்தை"));
    if (l4) effect.push(c.lordEffect(4)); if (l9) effect.push(c.lordEffect(9));
    const pta = r.planetTransitAnalysis, when = [];
    if (pta && pta.sani) { if (pta.sani.houseFromMoon === 4) when.push("சனி கோசாரம் உங்கள் ராசிக்கு 4-ஆம் இடத்தில் — தாய் / வீட்டு விஷயங்களில் கூடுதல் கவனம் தரும் காலம்."); if (pta.sani.houseFromMoon === 9) when.push("சனி கோசாரம் 9-ஆம் இடத்தில் — தந்தை தொடர்பான விஷயங்களில் பொறுமையும் கவனமும்."); }
    if (pta && pta.guru && [4, 9, 2, 11].includes(pta.guru.houseFromMoon)) when.push(`குரு கோசாரம் ${ORD(pta.guru.houseFromMoon)} இடத்தில் — குடும்பத்தில் சுப நிகழ்வு / பெற்றோர் ஆசி கூடும் காலம்.`);
    return { title: "பெற்றோர்", verdict: null, nature, effect, when, todo: ["பெற்றோருக்கு நேரமும் சேவையும் தருவதே சிறந்த பரிகாரம் என்பது மரபு; ஞாயிறு சூரிய வழிபாடு (தந்தை), திங்கள் சிவ / அம்மன் வழிபாடு (தாய்)."] };
  },

  // 12 தேர்வு — 4 (கல்வி), 5 (புத்தி), புதன் (புத்திக் காரகன்), குரு (ஞானம்); நடப்பு தசை/புக்தி அதிபதி இவற்றுடன் தொடர்பு = இப்போது தேர்ச்சி தூண்டல்; குரு/சனி கோசாரம்
  //   (பராசர ஹோரை அத். 11, 24; பலதீபிகை அத். 15 வித்தை)
  exam(c, h, r, extras) {
    const l4 = c.find(c.lordOfHouse(4)), l5 = c.find(c.lordOfHouse(5)), mer = c.find("புதன்"), jup = c.find("குரு");
    const nature = [c.lordLine(4, "கல்வி (4-ஆம்)"), c.lordLine(5, "புத்தி (5-ஆம்)"), c.line("புத்திக் காரகன்", mer), c.line("ஞானக் காரகன்", jup)];
    const effect = []; let pos = 0, neg = 0;
    for (const [n, lp] of [[4, l4], [5, l5]]) { if (!lp) continue; const lh = c.houseOf(lp); if (DUSTHANA.includes(lh) || c.weak(lp.ta)) { neg++; effect.push(`${ORD(n)} அதிபதி ${lp.ta} ${c.weak(lp.ta) ? "பலம் குறைவு" : `${ORD(lh)} வீட்டில்`} — தேர்ச்சிக்கு இரு மடங்கு முயற்சி தேவை; திட்டமிட்ட படிப்பு பலன் தரும்.`); } else { pos++; effect.push(`${ORD(n)} அதிபதி ${lp.ta} ${ORD(lh)} வீட்டில் — கல்வி / புத்திக்கு ஆதரவு.`); } }
    if (mer) { if (c.good("புதன்") || c.strength("புதன்") === "strong") { pos++; effect.push("புதன் பலம் — நினைவாற்றல், எழுத்துத் திறன் நன்று; தேர்வில் சாதகம்."); } else if (c.weak("புதன்")) { neg++; effect.push("புதன் பலம் குறைவு — கவனச் சிதறல் வரலாம்; சிறு பகுதிகளாகப் படித்து மீள்பார்வை செய்யவும்."); } }
    if (jup && (c.aspectsHouse(jup, 5) || c.aspectsHouse(jup, 4) || [4, 5, 9].includes(c.houseOf(jup)))) { pos++; effect.push("குரு கல்வி வீடுகளைப் பார்க்கிறார் — புரிந்து படித்தால் நிலைக்கும்; ஆசிரியர் ஆதரவு உண்டு."); }
    const dd = c.dasha(extras.dashaData || r.dashaData);
    const eduLords = new Set([c.lordOfHouse(4), c.lordOfHouse(5), "புதன்", "குரு"]);
    const trig = [dd.md, dd.ad].filter((x) => x && (eduLords.has(x) || (c.find(x) && [4, 5, 9, 11].includes(c.houseOf(c.find(x))))));
    const when = [];
    if (trig.length) when.push(`நடப்பு ${trig.includes(dd.md) ? `${dd.md} தசை` : ""}${trig.includes(dd.md) && trig.includes(dd.ad) ? " · " : ""}${trig.includes(dd.ad) ? `${dd.ad} புக்தி` : ""} கல்வி வீடுகளைத் தூண்டுகிறது — இப்போதைய தேர்வுகளில் முயற்சி நல்ல பலன் தரும்.`);
    else if (dd.md) when.push("நடப்பு தசை/புக்தி கல்வி வீடுகளை நேரடியாகத் தூண்டவில்லை — தேர்ச்சி உழைப்பின் அளவைப் பொறுத்தது; தொடர் முயற்சி வெல்லும்.");
    const pta = r.planetTransitAnalysis;
    if (pta && pta.guru && [2, 5, 9, 11].includes(pta.guru.houseFromMoon)) when.push(`குரு கோசாரம் ${ORD(pta.guru.houseFromMoon)} இடத்தில் — கல்வி வெற்றிக்கு ஏற்ற காலம்.`);
    const verdict = tally(pos, neg);
    effect.push(verdict === V.good ? "மொத்தத்தில்: தேர்ச்சிக்கு ஜாதக ஆதரவு வலு — நம்பிக்கையுடன் எழுதலாம்." : verdict === V.mid ? "மொத்தத்தில்: தேர்ச்சி முயற்சியைப் பொறுத்தது — திட்டமிட்ட படிப்பும் மீள்பார்வையும் இருந்தால் கைகூடும்." : "மொத்தத்தில்: கூடுதல் முயற்சி தேவைப்படும் அமைப்பு — வழிகாட்டியுடன் படிப்பது, நேர மேலாண்மை முக்கியம்.");
    return { title: "தேர்வில் தேர்ச்சி", verdict, nature, effect, when, todo: ["புதன்கிழமை / வியாழக்கிழமை படிப்பைத் தொடங்குதல், சரஸ்வதி / ஹயக்ரீவர் வழிபாடு — கல்விக்கு மரபு."] };
  },

  // 13 எந்தப் படிப்பு / துறை — 5-ஆம் வீடு ராசி/அதிபதி/அமர்ந்தவர், 4-ஆம் அதிபதி, புதன், மிக வலுவான கிரகம் (unifiedStrength), சதுர்விம்சாம்ச லக்னாதிபதி → கிரக–துறை அட்டவணை
  //   (உத்தர காலாமிர்தம் / ஜாதக பாரிஜாதம் கிரக காரகத்துவம்: சூரியன் அரசு/மருத்துவம், சந்திரன் மனம்/நர்சிங், செவ்வாய் பொறியியல்/பாதுகாப்பு, புதன் வணிகம்/கணினி,
  //    குரு சட்டம்/ஆசிரியர்/நிதி, சுக்கிரன் கலை/வடிவமைப்பு, சனி பொறியியல்/சட்டம்/தொழிலாளர், ராகு தொழில்நுட்பம்/வெளிநாடு, கேது ஆராய்ச்சி/கணிதம்)
  course(c, h, r) {
    const FIELD = { "சூரியன்": "அரசு நிர்வாகம், மருத்துவம், அரசியல் அறிவியல்", "சந்திரன்": "மனவியல், நர்சிங், விருந்தோம்பல், கடல் / நீர்த் துறை", "செவ்வாய்": "பொறியியல், அறுவை மருத்துவம், பாதுகாப்பு, விளையாட்டு", "புதன்": "வணிகவியல், கணினி, தொடர்பு / ஊடகம், கணக்கு", "குரு": "சட்டம், ஆசிரியர் பணி, நிதி, தத்துவம் / ஆன்மீகம்", "சுக்கிரன்": "கலை, வடிவமைப்பு, இசை / திரை, ஆடை / அழகு", "சனி": "பொறியியல், சுரங்கம் / கட்டுமானம், சட்டம், தொழிலாளர் நலன்", "ராகு": "தொழில்நுட்பம், விமானம், வெளிநாட்டுப் படிப்பு, புதிய அறிவியல்", "கேது": "ஆராய்ச்சி, கணிதம், மருந்தியல், ஆன்மீகக் கல்வி" };
    const l5 = c.find(c.lordOfHouse(5)), l4 = c.find(c.lordOfHouse(4)), mer = c.find("புதன்"), occ5 = c.occupants(5);
    const strongest = (r.unifiedStrength || [])[0];
    const nature = [c.lordLine(5, "புத்தி (5-ஆம்)"), c.occLine(5, "5-ஆம் வீட்டில்"), c.lordLine(4, "கல்வி (4-ஆம்)"), c.line("புத்திக் காரகன்", mer), strongest ? `மிக வலுவான கிரகம் ${strongest.ta} (${strongest.tier})` : ""];
    const effect = [];
    const picks = [];
    const add = (ta, why) => { if (FIELD[ta]) picks.push({ ta, why }); };
    if (l5) add(l5.ta, "5-ஆம் அதிபதி");
    for (const p of occ5) add(p.ta, "5-ஆம் வீட்டில்");
    if (strongest) add(strongest.ta, "மிக வலுவான கிரகம்");
    if (l4) add(l4.ta, "4-ஆம் அதிபதி");
    const seen = new Set();
    for (const p of picks) { if (seen.has(p.ta) || seen.size >= 3) continue; seen.add(p.ta); effect.push(`${p.ta} (${picks.filter((x) => x.ta === p.ta).map((x) => x.why).join(", ")}) — ${FIELD[p.ta]}.`); }
    if (mer && c.good("புதன்")) effect.push("புதன் பலம் — எந்தத் துறையிலும் பேச்சு / எழுத்து / கணக்குத் திறன் துணை நிற்கும்.");
    const sf = r.keyAreas && r.keyAreas.career && r.keyAreas.career.suggestedFields;
    if (sf) effect.push(`தொழில் நோக்கில் ஏற்ற துறைகள்: ${sf}.`);
    effect.push(`மொத்தத்தில்: ${seen.size ? `${[...seen][0]} குறிக்கும் துறை முதல் தேர்வு; மற்றவை மாற்று.` : "5-ஆம் வீடு காட்டும் துறையே முதல் தேர்வு."} ஆர்வம் இருக்கும் துறையில் இந்தக் குறியீடு பொருந்தினால் அதுவே சரி.`);
    return { title: "எந்தப் படிப்பு / துறை", verdict: null, nature, effect };
  },

  // 14 வாகனம் — 4-ஆம் வீடு (வாகனம்), சுக்கிரன் (வாகன காரகன்), 4-ஆம் அதிபதி/சுக்கிரன் 4/11/1-இல் → வாகன யோகம்; தசை = சுக்கிரன் / 4-ஆம் அதிபதி புக்தி
  //   (பலதீபிகை அத். 8 — 4-இல் சுக்கிரன் → வாகனம்; பராசர ஹோரை அத். 24). விபத்து / அபாயச் சொல் இல்லை.
  vehicle(c, h, r, extras) {
    const l4 = c.find(c.lordOfHouse(4)), ven = c.find("சுக்கிரன்"), occ4 = c.occupants(4);
    const nature = [c.lordLine(4, "வாகன (4-ஆம்)"), c.occLine(4, "4-ஆம் வீட்டில்"), c.line("வாகன காரகன்", ven), c.lordLine(11, "லாப (11-ஆம்)")];
    const effect = []; let pos = 0, neg = 0;
    if (l4) { const lh = c.houseOf(l4); if ([4, 11, 1, 2, 9, 10].includes(lh) && !c.weak(l4.ta)) { pos++; effect.push(`4-ஆம் அதிபதி ${l4.ta} ${ORD(lh)} வீட்டில் — வாகன யோகம் உண்டு; சொந்த வாகனம் சேரும்.`); } else if (DUSTHANA.includes(lh)) { neg++; effect.push(`4-ஆம் அதிபதி ${l4.ta} ${ORD(lh)} வீட்டில் — வாகனம் தாமதமாக / கடன் வழியே வரும்; பராமரிப்புச் செலவு கூடும்.`); } else effect.push(c.lordEffect(4)); }
    if (ven) { if (c.good("சுக்கிரன்") || [4, 11, 1].includes(c.houseOf(ven))) { pos++; effect.push(`சுக்கிரன் ${ORD(c.houseOf(ven))} வீட்டில் (${c.status("சுக்கிரன்") || "நடுத்தரம்"}) — வசதியான, அழகான வாகனம் அமையும்.`); } else if (c.weak("சுக்கிரன்")) { neg++; effect.push("சுக்கிரன் பலம் குறைவு — வாகனத்தில் அடிக்கடி செலவு; பயன்பாட்டுக்கேற்ற எளிய வாகனம் நல்லது."); } }
    if (occ4.some((p) => ["சனி", "ராகு", "கேது", "செவ்வாய்"].includes(p.ta))) effect.push(`4-ஆம் வீட்டில் ${occ4.filter((p) => ["சனி", "ராகு", "கேது", "செவ்வாய்"].includes(p.ta)).map((p) => p.ta).join(", ")} — ஓட்டும்போது பொறுமையும் விதிகளுக்குக் கீழ்ப்படிதலும் அவசியம்; பழைய வாகனம் வாங்கினால் நன்கு சரிபார்க்கவும்.`);
    const dd = c.dasha(extras.dashaData || r.dashaData), when = [];
    const vl = new Set(["சுக்கிரன்", c.lordOfHouse(4), c.lordOfHouse(11)]);
    if ([dd.md, dd.ad].some((x) => x && vl.has(x))) when.push(`நடப்பு ${vl.has(dd.md) ? `${dd.md} தசை` : `${dd.ad} புக்தி`} வாகன வீட்டைத் தூண்டுகிறது — இப்போது வாகனம் வாங்கக் கூடிய காலம்.`);
    else if (dd.md) when.push("நடப்பு தசை/புக்தி வாகன வீட்டை நேரடியாகத் தூண்டவில்லை — சுக்கிரன் / 4-ஆம் அதிபதி புக்தியில் எளிதாக அமையும்; இப்போது வாங்கினால் பட்ஜெட்டுக்குள் மட்டும்.");
    const verdict = tally(pos, neg);
    effect.push(verdict === V.good ? "மொத்தத்தில்: வாகன யோகம் வலு — நல்ல நாளில் வாங்கலாம்." : verdict === V.mid ? "மொத்தத்தில்: வாகனம் சேரும், ஆனால் திட்டமிட்டுக் கடன் சுமை இல்லாமல் வாங்குவது நல்லது." : "மொத்தத்தில்: வாகனத்தில் செலவுக் குறியீடு — தேவைக்கேற்ற எளிய வாகனம், காப்பீடு கட்டாயம்.");
    return { title: "வாகனம்", verdict, nature, effect, when, todo: ["வாகனம் வாங்க நல்ல நாள்: நாட்காட்டி › வாகனம் சில்லு; வெள்ளிக்கிழமை சுக்கிர வழிபாடு மரபு."] };
  },

  // 15 ஓய்வுக் காலம் — சனி (முதுமைக் காரகன்) பலம், 2/11 அதிபதிகள் (வருவாய் நிலைப்பு), 12 (செலவு), 4 (வீட்டு சுகம்), 9 (தர்மம்); 58–75 வயது தசை அதிபதிகளின் நிலை (தசை மரத்திலிருந்து)
  retirement(c, h, r, extras) {
    const sat = c.find("சனி"), l2 = c.find(c.lordOfHouse(2)), l11 = c.find(c.lordOfHouse(11)), l4 = c.find(c.lordOfHouse(4)), l12 = c.find(c.lordOfHouse(12));
    const nature = [c.line("முதுமைக் காரகன்", sat), c.lordLine(2, "சேமிப்பு (2-ஆம்)"), c.lordLine(11, "வருவாய் (11-ஆம்)"), c.lordLine(4, "வீட்டு சுகம் (4-ஆம்)")];
    const effect = []; let pos = 0, neg = 0;
    if (sat) { if (c.good("சனி") || c.strength("சனி") === "strong") { pos++; effect.push("சனி பலம் — முதுமை நிலையானது; உழைப்பின் பலன் பின்னாளில் நிறைவாகக் கிடைக்கும்."); } else if (c.weak("சனி")) { neg++; effect.push("சனி பலம் குறைவு — ஓய்வுக் காலத்துக்கு முன்கூட்டியே சேமிப்பும் உடல் பராமரிப்பும் தேவை."); } }
    if (l2 && l11 && !c.weak(l2.ta) && !c.weak(l11.ta)) { pos++; effect.push("2-ஆம், 11-ஆம் அதிபதிகள் வலு — ஓய்வூதியம் / வாடகை / சேமிப்பு வழி வருவாய் தொடரும்."); } else if ((l2 && c.weak(l2.ta)) || (l11 && c.weak(l11.ta))) { neg++; effect.push("செல்வ வீடுகளில் ஒரு அதிபதி பலம் குறைவு — ஓய்வுக்கு முன் நிலையான வருவாய்த் திட்டம் அவசியம்."); }
    if (l4 && !DUSTHANA.includes(c.houseOf(l4))) { pos++; effect.push("4-ஆம் அதிபதி நன்று — சொந்த வீட்டில் அமைதியான ஓய்வு."); }
    if (l12 && [2, 11, 1].includes(c.houseOf(l12))) effect.push("12-ஆம் அதிபதி செல்வ வீடுகளில் — செலவு வருவாயைத் தொடரும்; சேமிப்பில் ஒழுக்கம் தேவை.");
    // 58–75 வயது தசைகள் — அதிபதியின் நிலை (செயல்பாட்டுத் தன்மை + வீடு)
    const dd = extras.dashaData || r.dashaData; const when = [];
    const b = extras.birth || {};
    const dob = new Date(b.dobISO ? `${b.dobISO}T${(b.time || "12:00").slice(0, 5)}:00+05:30` : h.birthTime || 0);
    if (dd && Array.isArray(dd.dashas) && !isNaN(dob.getTime())) {
      const yr = (d) => (new Date(d) - dob) / (365.25 * 86400000);
      const late = dd.dashas.filter((d) => yr(d.endDate) > 58 && yr(d.startDate) < 76);
      for (const d of late.slice(0, 3)) {
        const p = c.find(d.name); const fn = c.functional(d.name); const hs = p ? c.houseOf(p) : null;
        const toneGood = (fn === "யோககாரகன்" || fn === "சுபன்") || (p && [1, 2, 4, 5, 9, 10, 11].includes(hs) && !c.weak(d.name));
        when.push(`${d.name} தசை (வயது ${Math.max(58, Math.floor(yr(d.startDate)))}–${Math.min(75, Math.floor(yr(d.endDate)))}) — ${toneGood ? "அமைதியான, வசதியான ஓய்வு" : "செலவு / உடல் கவனம் தேவைப்படும் காலம்"}${hs ? `; ${DASHA_HOUSE_SPEECH[hs]}` : ""}`);
      }
    }
    const verdict = tally(pos, neg);
    effect.push(verdict === V.good ? "மொத்தத்தில்: ஓய்வுக் காலம் நிறைவானது — தர்மம், பயணம், குடும்பத்துடன் அமைதி." : verdict === V.mid ? "மொத்தத்தில்: ஓய்வுக் காலம் நடுத்தரம் — இப்போதே சேமிப்பும் உடல் பராமரிப்பும் தொடங்கினால் நிம்மதி." : "மொத்தத்தில்: ஓய்வுக் காலத்துக்குத் திட்டமிடல் அவசியம் — நிலையான வருவாய் வழியை இப்போதே அமைக்கவும்.");
    return { title: "ஓய்வுக் காலம்", verdict, nature, effect, when, todo: ["சனிக்கிழமை சனீஸ்வர வழிபாடு, ஏழைகளுக்கு உணவு — முதுமை நலனுக்கு மரபு."] };
  },

  // 16 புகழ் / அரசியல் — 10 (கர்மம், புகழ்), சூரியன் (அதிகாரம்), சந்திரன் (மக்கள்), ராகு (கூட்டம்), 11 (ஆதரவாளர்), ராஜயோகம் / மகாபுருஷ யோகம், ஆரூட லக்னத்தில் சுபர் (ஜைமினி)
  fame(c, h, r) {
    const l10 = c.find(c.lordOfHouse(10)), sun = c.find("சூரியன்"), moon = c.find("சந்திரன்"), rahu = c.find("ராகு"), l11 = c.find(c.lordOfHouse(11));
    const al = (r.arudhaPadasData || [])[0];
    const nature = [c.lordLine(10, "புகழ் (10-ஆம்)"), c.line("அதிகாரக் காரகன்", sun), c.line("மக்கள் காரகன்", moon), c.line("", rahu), al ? `ஆரூட லக்னம் ${al.rashiName} (அதிபதி ${al.lord})` : ""];
    const effect = []; let pos = 0, neg = 0;
    if (l10 && (KENDRA.includes(c.houseOf(l10)) || TRIKONA.includes(c.houseOf(l10)) || c.houseOf(l10) === 11) && !c.weak(l10.ta)) { pos++; effect.push(`10-ஆம் அதிபதி ${l10.ta} ${ORD(c.houseOf(l10))} வீட்டில் வலு — செயல்களால் பெயர் பெறும் அமைப்பு.`); } else if (l10 && (DUSTHANA.includes(c.houseOf(l10)) || c.weak(l10.ta))) { neg++; effect.push("10-ஆம் அதிபதி பலம் குறைவு / மறைவில் — பெயர் மெதுவாக, கடும் உழைப்பின் பின் வரும்."); }
    if (sun && !c.weak("சூரியன்") && [1, 10, 11, 9, 5].includes(c.houseOf(sun))) { pos++; effect.push("சூரியன் வலு — தலைமை, அதிகாரப் பதவி நோக்கிய இயல்பு."); }
    if (moon && !c.weak("சந்திரன்") && [1, 4, 7, 10, 11].includes(c.houseOf(moon))) { pos++; effect.push("சந்திரன் கேந்திரத்தில் — மக்கள் ஆதரவு, பொது வாழ்வுக்கு ஏற்ற மனம்."); }
    if (rahu && [10, 11, 1, 7].includes(c.houseOf(rahu))) { pos++; effect.push(`ராகு ${ORD(c.houseOf(rahu))} வீட்டில் — கூட்டத்தை ஈர்க்கும் சக்தி; அரசியல் / ஊடகத்தில் திடீர் எழுச்சி.`); }
    const yogas = [...(r.classicalYogas || []), ...(r.mahapurushaYogas || [])].filter((y) => y.type !== "dosha" && /ராஜ|மகாபுருஷ|ருசக|பத்ர|ஹம்ச|மாளவ்ய|சச/.test(y.name || ""));
    if (yogas.length) { pos++; effect.push(`${uniq(yogas.map((y) => y.name)).slice(0, 2).join(", ")} — பதவி / புகழுக்கு யோக பலம்.`); }
    if (al) { const occ = c.P.filter((p) => p.rashiIdx === al.rashi); const ben = occ.filter((p) => BENEFICS.has(p.ta)).length, mal = occ.filter((p) => MALEFICS.has(p.ta)).length; if (ben && !mal) { pos++; effect.push("ஆரூட லக்னத்தில் சுபர் — சமூகத்தில் நல்ல பெயர், மதிப்பு."); } else if (mal && !ben) effect.push("ஆரூட லக்னத்தில் பாபர் — பெயர் விவாதத்துடன் வரும்; நடத்தையில் கவனம்."); }
    if (l11 && !c.weak(l11.ta)) effect.push("11-ஆம் அதிபதி நன்று — ஆதரவாளர் / நண்பர் வட்டம் வலு.");
    const verdict = tally(pos, neg);
    effect.push(verdict === V.good ? "மொத்தத்தில்: புகழ் / பொது வாழ்வுக்கு ஜாதக ஆதரவு வலு — தசை தூண்டும் காலத்தில் வாய்ப்பு வரும்." : verdict === V.mid ? "மொத்தத்தில்: தன் துறையில் பெயர் பெறலாம்; பெரும் அரசியல் / பொதுப் புகழுக்குக் கூடுதல் முயற்சி." : "மொத்தத்தில்: பொதுப் புகழ்க் குறியீடு குறைவு — திறமையால் அங்கீகாரம்; அரசியல் வேண்டுமெனில் பின்னணிப் பணி ஏற்றது.");
    return { title: "புகழ் / அரசியல்", verdict, nature, effect, todo: ["ஞாயிறு சூரிய வழிபாடு — தலைமைப் பண்பு, அங்கீகாரம் என்பது மரபு."] };
  },

  // 17 பூர்வ புண்ணியம் — 5-ஆம் வீடு (பூர்வ புண்ணியம்), 9 (தர்மம்), கேது (முன்வினை), ஆத்மகாரகன் (ஜைமினி), 12 (மோட்சம்) — குறியீடு, கனிவாக; "பாவம்" தீர்ப்பு இல்லை
  pastLife(c, h, r) {
    const l5 = c.find(c.lordOfHouse(5)), l9 = c.find(c.lordOfHouse(9)), ketu = c.find("கேது"), ak = (h.charaKarakas || []).find((k) => k.ta === "ஆத்மகாரகன்");
    const akP = ak ? c.find(ak.planet) : null;
    const nature = [c.lordLine(5, "பூர்வ புண்ணிய (5-ஆம்)"), c.occLine(5, "5-ஆம் வீட்டில்"), c.lordLine(9, "தர்ம (9-ஆம்)"), c.line("முன்வினைக் காரகன்", ketu), akP ? c.line("ஆத்மகாரகன்", akP) : ""];
    const effect = [];
    if (l5) { const lh = c.houseOf(l5); effect.push(DUSTHANA.includes(lh) || c.weak(l5.ta) ? `5-ஆம் அதிபதி ${l5.ta} ${c.weak(l5.ta) ? "பலம் குறைவு" : `${ORD(lh)} வீட்டில்`} — இப்பிறவியில் புண்ணியத்தைச் சேர்க்கும் பணி உங்களுக்குரியது; தர்மச் செயல்கள் விரைவில் பலன் தரும்.` : `5-ஆம் அதிபதி ${l5.ta} ${ORD(lh)} வீட்டில் — முன்வினைப் புண்ணியம் துணை நிற்கிறது; தேவையான நேரத்தில் உதவி தானே வரும்.`); }
    if (ketu) { const kh = c.houseOf(ketu); effect.push(`கேது ${ORD(kh)} வீட்டில் — ${HOUSE_SPEECH[kh] ? `${HOUSE_SPEECH[kh].topics} — இவற்றில் முன்பிறவி அனுபவம் முதிர்ந்தது; இப்பிறவியில் இவற்றில் பற்றின்மை இயல்பு.` : "முன்வினைக் குறியீடு."}`); }
    if (akP) effect.push(`ஆத்மகாரகன் ${akP.ta} — ${PLANET_SPEECH[akP.ta] ? `${PLANET_SPEECH[akP.ta].karaka} — இவற்றில் ஆன்மா கற்க வந்த பாடம்.` : "ஆன்மாவின் பாடம்."}`);
    if (l9) effect.push(c.lordEffect(9));
    const occ5 = c.occupants(5); if (occ5.some((p) => BENEFICS.has(p.ta))) effect.push("5-ஆம் வீட்டில் சுபர் — குரு / தெய்வ அருள் முன்பிறவிப் பலனாகக் கிடைக்கும்.");
    effect.push("மொத்தத்தில்: ஜாதகம் 'பாவம்' எனக் கணக்கிடுவதில்லை — எந்தத் துறையில் பாடம் மீதம் உள்ளது, எங்கே அருள் துணை நிற்கிறது என்பதையே காட்டுகிறது. 9-ஆம் வீடு காட்டும் தர்மச் செயல்கள் (தானம், குரு சேவை) இப்பிறவியின் புண்ணியம்.");
    return { title: "பூர்வ புண்ணியம் / முன்வினை", verdict: null, nature, effect, todo: ["வியாழக்கிழமை குரு வழிபாடு, இயன்ற தானம், முன்னோர் வழிபாடு (அமாவாசை) — முன்வினைக்குப் பரிகார மரபு."] };
  },

  // 18 கூட்டாளி ஒப்பீடு — மற்றவரின் ஜாதகம் தேவை → ஜாதக ஒப்பீடு கருவிக்குச் சுட்டு; உங்கள் 7-ஆம் வீடு (கூட்டாண்மை) + புதன் (வணிகம்) மட்டும் இங்கே
  partnerCompare(c) {
    const l7 = c.find(c.lordOfHouse(7)), mer = c.find("புதன்"), occ7 = c.occupants(7);
    const nature = [c.lordLine(7, "கூட்டாண்மை (7-ஆம்)"), c.occLine(7, "7-ஆம் வீட்டில்"), c.line("வணிகக் காரகன்", mer)];
    const effect = [];
    if (l7) effect.push(DUSTHANA.includes(c.houseOf(l7)) ? "7-ஆம் அதிபதி மறைவில் — கூட்டாண்மையில் ஆவணம் தெளிவாக இருக்க வேண்டும்; நம்பிக்கையை மட்டும் நம்பாதீர்கள்." : "7-ஆம் அதிபதி நன்று — கூட்டாண்மை உங்களுக்கு லாபம் தரும் அமைப்பு.");
    if (occ7.some((p) => ["சனி", "ராகு"].includes(p.ta))) effect.push("7-ஆம் வீட்டில் சனி / ராகு — மூத்த / அனுபவமுள்ள கூட்டாளி ஏற்றவர்; ஆவணச் சார்பு அவசியம்.");
    if (mer && c.good("புதன்")) effect.push("புதன் பலம் — கணக்கு / பேச்சு உங்கள் கையில் இருப்பது கூட்டுக்கு நல்லது.");
    effect.push("இருவரில் யார் என்பதற்கு அவர்களின் ஜாதகமும் தேவை: ஜாதகம் → கருவிகள் → நிபுணக் கருவிகள் → ஜாதக ஒப்பீடு (சேமித்த ஜாதகத்துடன்) — இருவரின் கிரகங்கள் உங்கள் வீடுகளில் எங்கே என்று பக்கம் பக்கமாகக் காட்டும். உங்கள் 7-ஆம் அதிபதியின் ராசிக்கு நட்பான ராசி / உங்கள் 11-ஆம் வீட்டைத் தூண்டும் ஜாதகம் சாதகம்.");
    return { title: "வணிகக் கூட்டாளி", verdict: null, nature, effect };
  },

  // 19 வேலை மாற்றம் / புதிய வாய்ப்பு — நடப்பு தசை/புக்தி அதிபதி 10/6/11-உடன் தொடர்பு (இப்போது மாற்றம் தூண்டப்படுகிறதா), சனி/குரு கோசாரம் 10-ஆம் இடம், 10-ஆம் அதிபதி நிலை, ராகு 10
  jobChange(c, h, r, extras) {
    const l10 = c.find(c.lordOfHouse(10)), l6 = c.find(c.lordOfHouse(6)), rahu = c.find("ராகு");
    const nature = [c.lordLine(10, "தொழில் (10-ஆம்)"), c.lordLine(6, "பணி / சேவை (6-ஆம்)"), c.lordLine(11, "வருவாய் (11-ஆம்)")];
    const effect = []; let go = 0, stay = 0;
    const dd = c.dasha(extras.dashaData || r.dashaData);
    const careerLords = new Set([c.lordOfHouse(10), c.lordOfHouse(6), c.lordOfHouse(11), c.lordOfHouse(2)]);
    const trig = (x) => x && (careerLords.has(x) || (c.find(x) && [10, 6, 11, 2, 3].includes(c.houseOf(c.find(x)))));
    if (trig(dd.ad) || trig(dd.md)) { go++; effect.push(`நடப்பு ${trig(dd.ad) ? `${dd.ad} புக்தி` : `${dd.md} தசை`} தொழில் / பணி வீடுகளைத் தூண்டுகிறது — மாற்றத்துக்கு வாய்ப்பு இயல்பாக வரும் காலம்.`); }
    else if (dd.md) { stay++; effect.push(`நடப்பு ${dd.md} தசை · ${dd.ad || ""} புக்தி தொழில் வீடுகளை நேரடியாகத் தூண்டவில்லை — இப்போது மாறினால் பலன் மெதுவாக; உறுதியான வாய்ப்பு இருந்தால் மட்டும்.`); }
    const pta = r.planetTransitAnalysis;
    if (pta && pta.sani) { if (pta.sani.houseFromMoon === 10) { go++; effect.push("சனி கோசாரம் உங்கள் ராசிக்கு 10-ஆம் இடத்தில் — தொழிலில் மாற்றம் / புதிய பொறுப்பு வரும் காலம்; கடின உழைப்பு தேவை."); } else if ([3, 6, 11].includes(pta.sani.houseFromMoon)) { go++; effect.push(`சனி கோசாரம் ${ORD(pta.sani.houseFromMoon)} இடத்தில் — புதிய வாய்ப்புகள் சாதகம்.`); } else if ([12, 1, 2, 8, 4].includes(pta.sani.houseFromMoon)) { stay++; effect.push(`சனி கோசாரம் ${ORD(pta.sani.houseFromMoon)} இடத்தில் — இப்போது அவசர மாற்றம் வேண்டாம்; இருக்கும் இடத்தில் பலத்தைக் கூட்டவும்.`); } }
    if (pta && pta.guru) { if ([2, 5, 7, 9, 11].includes(pta.guru.houseFromMoon)) { go++; effect.push(`குரு கோசாரம் ${ORD(pta.guru.houseFromMoon)} இடத்தில் — புதிய வாய்ப்பில் வளர்ச்சி உண்டு.`); } else if (pta.guru.houseFromMoon === 10) effect.push("குரு கோசாரம் 10-ஆம் இடத்தில் — பொறுப்பு கூடும்; மாற்றத்தில் நிதானம்."); }
    if (l10 && (c.good(l10.ta) || c.strength(l10.ta) === "strong")) { go++; effect.push("10-ஆம் அதிபதி பலம் — எங்கு சென்றாலும் திறமை அங்கீகரிக்கப்படும்."); } else if (l10 && c.weak(l10.ta)) { stay++; effect.push("10-ஆம் அதிபதி பலம் குறைவு — மாற்றத்தில் தொடக்கத் தடுமாற்றம் வரலாம்; எழுத்துப்பூர்வ வாய்ப்புக்குப் பின்னே முடிவு."); }
    if (rahu && c.houseOf(rahu) === 10) effect.push("ராகு 10-ஆம் வீட்டில் — அடிக்கடி மாற்றம் இயல்பு; ஒவ்வொரு மாற்றமும் மேல்நோக்கியதாக இருக்கப் பார்க்கவும்.");
    const et = extras.eventTiming;
    const nowWin = et && Array.isArray(et.windows) ? et.windows.find((w) => new Date(w.start) <= civilNow() && new Date(w.end) > civilNow()) : null;
    if (nowWin) { go++; effect.push("தொழில் நிகழ்வுக் காலக்கணிப்பில் இப்போது சாதகக் காலம் — மாற்றம் / புதிய வாய்ப்பு கைகூடும்."); }
    const verdict = go > stay ? V.good : stay > go ? V.care : V.mid;
    effect.push(go > stay ? "மொத்தத்தில்: இப்போது மாற்றம் / புதிய வாய்ப்பு ஏற்றுக்கொள்ளச் சாதகம்." : stay > go ? "மொத்தத்தில்: இப்போது அவசரப்பட வேண்டாம் — அடுத்த சாதகக் காலம் வரை இருக்கும் இடத்தில் பலத்தைச் சேர்க்கவும்; மிகச் சிறந்த வாய்ப்பு எனில் மட்டும் மாறவும்." : "மொத்தத்தில்: சமநிலை — சம்பளம் / பொறுப்பு தெளிவாக உயர்ந்தால் மாறலாம்; இல்லையேல் காத்திருக்கலாம்.");
    return { title: "வேலை மாற்றம் / புதிய வாய்ப்பு", verdict, nature, effect };
  },

  // 20 ரத்தினம் — அரட்டையில் ரத்தினப் பெயர் இல்லை (CLAUDE.md); பரிகாரத் திட்டம் தீர்ப்புக்குச் சுட்டு
  gem(c, h, r, extras) {
    const l1 = c.find(c.lordOfHouse(1));
    const nature = [c.lordLine(1, "லக்ன")];
    const plan = extras.remedyPlan;
    const items = plan && Array.isArray(plan.items) ? plan.items.filter((it) => it.kind === "planet") : [];
    const effect = [`ரத்தினம் = லக்னாதிபதி / யோககாரகன் போன்ற நல்ல கிரகத்தைப் பலப்படுத்த மட்டும்; பாபக் கிரகத்துக்கு ரத்தினம் அணிவது தீமை — அதனால் உங்கள் லக்னப்படி பரிகாரத் திட்டம் தனித்தனியே தீர்ப்பு சொல்கிறது.${items.length ? ` உங்கள் திட்டத்தில் ${items.slice(0, 2).map((it) => it.planet).join(", ")} தொடர்பான பரிகாரம் உள்ளது.` : ""}`,
      "எந்த ரத்தினம், அணியலாமா கூடாதா, எந்த விரல் / உலோகம் / நாள் — எல்லாம் ஜாதகம் → பரிகாரம் பகுதியில் 'ரத்தினத் தீர்ப்பு' அட்டையில்."];
    return { title: "ரத்தினம்", verdict: null, nature, effect };
  },

  // 21 அதிர்ஷ்ட எண் / நிறம் / திசை — சந்திர ராசி அட்டவணை (engine RASHI_LUCKY) + லக்னாதிபதியின் திசை (பராசர ஹோரை அத். 3); ரத்தினப் பெயர் இல்லை
  lucky(c, h, r, extras) {
    const mr = RASHIS.indexOf(h.moonRashi), lk = mr >= 0 ? RASHI_LUCKY[mr] : null;
    const l1 = c.lordOfHouse(1);
    const nature = [`சந்திர ராசி ${h.moonRashi} (அதிபதி ${mr >= 0 ? RASHI_LORD[mr] : ""})`, `லக்னம் ${h.lagnaName} (அதிபதி ${l1})`];
    const effect = [];
    if (lk) effect.push(`அதிர்ஷ்ட எண்கள்: ${lk.nums.join(", ")} · நிறம்: ${lk.color} · திசை: ${lk.dir}.`);
    if (PLANET_DIR[l1]) effect.push(`லக்னாதிபதி ${l1} காட்டும் திசை: ${PLANET_DIR[l1]} — முக்கியக் காரியங்களுக்கு இத்திசை நோக்கி அமர்வது மரபு.`);
    const today = extras.luckyToday;
    if (Array.isArray(today) && today.length) effect.push(`இன்றைய அதிர்ஷ்ட எண்கள்: ${today.join(", ")} (தினமும் மாறும் — தினப்பலன் பகுதியில்).`);
    effect.push("அதிர்ஷ்ட நாள்: லக்னாதிபதி / 9-ஆம் அதிபதியின் கிழமை; ரத்தினத் தீர்ப்பு பரிகாரப் பகுதியில்.");
    return { title: "அதிர்ஷ்ட எண் / நிறம் / திசை", verdict: null, nature, effect };
  },
};

// ═══════════════════════════════════════════════════════════════════
// "இப்போது ஏன் எல்லாம் கஷ்டம்?" — நடப்புக் காலத்தின் முழுச் சூழல்
//   1 நடப்பு தசை/புக்தி அதிபதி: வீடு, நிலை, செயல்பாட்டுத் தன்மை (பராசர ஹோரை அத். 34), DASHA_SPEECH weak/good
//   2 மெதுவான கோசாரம்: ஏழரை/அஷ்டம/அர்த்தாஷ்டம/கண்டகச் சனி, குரு இடம், ராகு/கேது இடம் (சந்திரனிலிருந்து)
//   3 தோஷம் (கால சர்ப்பம்) 4 எப்போது மாறும் — புக்தி/தசை முடிவு, சனி/குரு பெயர்ச்சி (year-timeline events)
// ═══════════════════════════════════════════════════════════════════
export function computeNowHard(h, r, extras = {}) {
  const c = chartCtx(h, r);
  const dd = c.dasha(extras.dashaData || r.dashaData);
  const nature = [], effect = [], when = [], todo = [];
  let heavy = 0;
  const lordBlock = (name, kind) => {
    const p = c.find(name); if (!p) return;
    const fn = c.functional(name), hs = c.houseOf(p);
    nature.push(c.line(`நடப்பு ${kind} அதிபதி`, p) + (fn ? ` — இந்த லக்னத்துக்கு ${fn}` : ""));
    const bad = fn === "பாபன்" || DUSTHANA.includes(hs) || c.weak(name);
    if (bad) heavy++;
    const sp = DASHA_SPEECH[name];
    effect.push(`${name} ${kind}: ${bad ? (sp ? sp.weak || sp.good : "") : (sp ? sp.good : "")}${DASHA_HOUSE_SPEECH[hs] ? ` ${DASHA_HOUSE_SPEECH[hs]}` : ""}`);
  };
  if (dd.md) lordBlock(dd.md, "தசை");
  if (dd.ad && dd.ad !== dd.md) lordBlock(dd.ad, "புக்தி");
  // கோசாரம்
  const ss = extras.sadeSati || r.sadeSati; const pta = r.planetTransitAnalysis;
  if (ss && ss.active) { heavy++; nature.push(`${ss.isEzharai ? "ஏழரைச் சனி" : ss.phase} — சனி உங்கள் ராசிக்கு ${ORD(pta && pta.sani ? pta.sani.houseFromMoon : "")} இடத்தில்`); effect.push(String(ss.desc || "")); }
  else if (pta && pta.sani) { nature.push(`சனி கோசாரம் உங்கள் ராசிக்கு ${ORD(pta.sani.houseFromMoon)} இடத்தில் (${pta.sani.currentRashi})`); if (pta.sani.effect === "அசுபம்") heavy++; if (pta.sani.desc) effect.push(`சனி: ${pta.sani.desc}`); }
  if (pta && pta.guru) { nature.push(`குரு கோசாரம் ${ORD(pta.guru.houseFromMoon)} இடத்தில் (${pta.guru.currentRashi})`); if (pta.guru.desc) effect.push(`குரு: ${pta.guru.desc}`); if (pta.guru.effect === "அசுபம்") heavy++; }
  const goch = extras.gochara || [];
  const rk = goch.filter((g) => g.ta === "ராகு" || g.ta === "கேது");
  for (const g of rk) { nature.push(`${g.ta} கோசாரம் ${ORD(g.houseFromMoon)} இடத்தில் (${g.rashi})`); if (g.effect === "bad") { heavy++; effect.push(`${g.ta} ${ORD(g.houseFromMoon)} இடத்தில் — ${g.ta === "ராகு" ? "குழப்பம், எதிர்பாராத திருப்பம், அவசர முடிவுகள்" : "பற்றின்மை, திடீர் விலகல், மனச் சோர்வு"} — நிதானம் காக்கவும்.`); } }
  if (r.kalaSarpa && r.kalaSarpa.present) { heavy++; nature.push(`கால சர்ப்ப அமைப்பு (${r.kalaSarpa.type || "உள்ளது"})`); effect.push("கால சர்ப்பம் — பலன்கள் தாமதமாக, ஆனால் உறுதியாக வரும்; முயற்சி வீண் போகாது."); }
  // எப்போது மாறும்
  const fmt = (d) => { const dt = new Date(d); return isNaN(dt) ? "" : `${["ஜனவரி","பிப்ரவரி","மார்ச்","ஏப்ரல்","மே","ஜூன்","ஜூலை","ஆகஸ்ட்","செப்டம்பர்","அக்டோபர்","நவம்பர்","டிசம்பர்"][dt.getMonth()]} ${dt.getFullYear()}`; };
  if (dd.adEnd) when.push(`${dd.ad} புக்தி ${fmt(dd.adEnd)} வரை — அதன் பின் புக்தி மாறும்போது நிலை மாறத் தொடங்கும்.`);
  const ev = (extras.timeline && extras.timeline.events) || [];
  for (const e of ev.filter((e) => e.kind === "transit" && (e.planet === "சனி" || e.planet === "குரு")).slice(0, 2)) when.push(`${fmt(e.date)}: ${String(e.text).split(" · ")[0]}${e.tone === "good" ? " — நிவாரணம் தொடங்கும்" : ""}.`);
  if (dd.mdEnd && heavy >= 2) when.push(`${dd.md} தசை ${fmt(dd.mdEnd)} வரை — அடுத்த தசையில் புதிய கட்டம்.`);
  // என்ன செய்ய
  const plan = extras.remedyPlan;
  const want = new Set([dd.md, dd.ad].filter(Boolean));
  const items = plan && Array.isArray(plan.items) ? plan.items.filter((it) => (it.kind === "planet" && want.has(it.planet)) || it.kind === "transit") : [];
  for (const it of items.slice(0, 2)) { const step = (it.steps || []).find((s) => s.k === "worship") || (it.steps || [])[0]; if (step) todo.push(`${it.title}: ${step.text}`); }
  if (!todo.length) todo.push("இஷ்ட தெய்வ வழிபாடு, தினமும் சிறிது தானம், அவசர முடிவுகளைத் தள்ளிப்போடுதல் — கடினமான காலத்தைக் கடக்க மரபு வழி.");
  const verdict = heavy >= 3 ? V.care : heavy >= 1 ? V.mid : V.good;
  effect.push(verdict === V.care ? "மொத்தத்தில்: பல கனமான காலங்கள் ஒன்றாக வந்துள்ளன — இது நிரந்தரம் அல்ல; கீழே உள்ள தேதிகளில் ஒவ்வொன்றாக விலகும்." : verdict === V.mid ? "மொத்தத்தில்: ஒன்று இரண்டு கனமான காரணிகள் — மற்றவை சாதகம்; சோர்வு தற்காலிகம்." : "மொத்தத்தில்: ஜாதகக் காலம் கனமாக இல்லை — சிரமம் சூழலால் இருக்கலாம்; தசை ஆதரவு உண்டு, முயற்சி பலன் தரும்.");
  return { key: "nowHard", cat: "general", title: "இப்போது ஏன் கடினம்", verdict, nature: uniq(nature), effect: uniq(effect), when: uniq(when), todo: uniq(todo) };
}
