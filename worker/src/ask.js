// ═══════════════════════════════════════════════════════════════════
// RULE-BASED ASTROLOGER CHAT  (no LLM — fully server-side, free)
// Takes the user's free-text question + their computed chart and builds a
// personalised Tamil answer, as if a real astrologer were replying. Grounded
// in the actual chart (house occupants, house lord, karaka, running dasha).
// ═══════════════════════════════════════════════════════════════════

import { civilNow } from "../../src/engine.js";
import { kindText } from "../../src/kind-tone.js";
import { DASHA_SPEECH } from "./report-text.js";
const RASHIS = ["மேஷம்","ரிஷபம்","மிதுனம்","கடகம்","சிம்மம்","கன்னி","துலாம்","விருச்சிகம்","தனுசு","மகரம்","கும்பம்","மீனம்"];
// நவாம்ச லக்னம் (2026-12-04 — ஜாதகக் குறிப்பில் உள்ளதை அரட்டையிலும் சொல்ல): லக்னப் பாகையிலிருந்து 3°20′ பகுதி
const navLagnaOf = (h) => typeof h?.lagnaFullLong === "number" ? RASHIS[(Math.floor(h.lagnaFullLong / 30) * 9 + Math.floor((h.lagnaFullLong % 30) / (10 / 3))) % 12] : null;
// sign index → ruling planet (Tamil)
const RASHI_LORD = ["செவ்வாய்","சுக்கிரன்","புதன்","சந்திரன்","சூரியன்","புதன்","சுக்கிரன்","செவ்வாய்","குரு","சனி","சனி","குரு"];

const BENEFIC = new Set(["குரு","சுக்கிரன்","புதன்","சந்திரன்"]);
const MALEFIC = new Set(["சனி","செவ்வாய்","சூரியன்","ராகு","கேது"]);

// category → houses that matter + karaka planet + friendly label
const TOPICS = {
  marriage:  { houses:[7],    karaka:"சுக்கிரன்", label:"திருமணம் / வாழ்க்கைத் துணை" },
  career:    { houses:[10],   karaka:"சனி",       label:"தொழில் / வேலை" },
  wealth:    { houses:[2,11], karaka:"குரு",      label:"பணம் / செல்வம்" },
  health:    { houses:[1,6],  karaka:"சூரியன்",   label:"ஆரோக்கியம்" },
  education: { houses:[4,5],  karaka:"புதன்",     label:"கல்வி / படிப்பு" },
  children:  { houses:[5],    karaka:"குரு",      label:"குழந்தை / சந்ததி" },
  travel:    { houses:[12,3], karaka:"சந்திரன்",  label:"பயணம் / வெளிநாடு" },
  general:   { houses:[1],    karaka:"சந்திரன்",  label:"பொது வாழ்க்கை" },
  // 2026-12-01 — 18 தேவைகளில் அரட்டைக்கு இல்லாதிருந்த ஆறு: ஒவ்வொன்றும் அதன் சொந்த engine-இலிருந்து (keyAreas / யோகம் / தோஷம்)
  property:  { houses:[4,11], karaka:"செவ்வாய்",  label:"சொத்து / வீடு / வாகனம்" },
  business:  { houses:[7,10,11], karaka:"புதன்",   label:"வணிகம் / சுயதொழில்" },
  family:    { houses:[2,4],  karaka:"சந்திரன்",  label:"குடும்பம் / பெற்றோர்" },
  spirituality: { houses:[9,12], karaka:"குரு",    label:"ஆன்மீகம் / தர்மம்" },
  yogas:     { houses:[1],    karaka:"குரு",      label:"யோகங்கள்" },
  doshas:    { houses:[1],    karaka:"சனி",       label:"தோஷங்கள்" },
};

// keyword → category (தமிழ் + English + Tanglish). First match wins, checked in order.
const KEYWORDS = [
  // குறிப்பானவை முதலில் — "சொத்து" செல்வத்துக்கு முன், "வணிகம்" தொழிலுக்கு முன், "தோஷம்/யோகம்" திருமணத்துக்கு முன் (பொருத்தம் → திருமணம் அப்படியே)
  ["doshas",   ["दोष","कालसर्प","काल सर्प","साढ़े साती","साढ़ेसाती","साढ़े-साती","मांगलिक","मंगल दोष","தோஷ","தோசம்","கால சர்ப்ப","காலசர்ப்ப","ஏழரை","ஏழரைச்","அஷ்டம சனி","அஷ்டமச்","சர்ப்ப","நாக தோஷ","dosha","dosham","kalasarpa","kala sarpa","sade sati","sadesati","manglik","ezharai","thosham"]],
  ["yogas",    ["योग","राजयोग","राज योग","யோகங்","யோகம்","யோக ","யோகா","ராஜயோக","ராஜ யோக","தன யோக","பஞ்ச மகாபுருஷ","மகாபுருஷ","yoga","yogam","yogas","rajayoga","raja yoga"]],
  ["property", ["संपत्ति","सम्पत्ति","घर खरीद","मकान","जमीन","ज़मीन","प्लॉट","वाहन","गाड़ी","சொத்து","சொத்","வீடு வாங்","வீடு கட்ட","வீடு வாங்க","புது வீடு","சொந்த வீடு","வீடு அமை","வீடு ","வீடு?","வீட்டை","வீடு மாற","இடம் மாற","ஊர் மாற","வீடு கிடை","நிலம்","மனை","வாகன","கார்","பைக்","இடம் வாங்","வீட்டு வசதி","property","house purchase","land","plot","vehicle","car ","bike","flat ","sothu","veedu vaang","nilam","vaaganam","car vaang"]],
  ["business", ["व्यापार","व्यवसाय","बिज़नेस","बिजनेस","दुकान","साझेदारी","स्टार्टअप","வணிக","வியாபார","பிசினஸ","தொழில் தொடங்","சுயதொழில்","சுய தொழில்","கூட்டாண்மை","பார்ட்னர்ஷிப்","கடை","ஸ்டார்ட்","business","startup","self employ","partnership","shop","trade","vyabaram","vyaabaram","thozhil thodang","suyathozhil","kadai"]],
  ["family",   ["परिवार","माता","पिता","माँ","मां","भाई","बहन","रिश्तेदार","குடும்ப","பெற்றோர்","அப்பா","அம்மா","தாய்","தந்தை","சகோதர","அண்ணன்","தம்பி","அக்கா","தங்கை","உறவினர்","family","parents","father","mother","sibling","brother","sister","kudumbam","amma","appa","thaai","thandhai","sagotharar"]],
  ["spirituality", ["आध्यात्म","अध्यात्म","धर्म","मोक्ष","साधना","भक्ति","इष्ट","मंदिर","पूजा","ஆன்மீக","தர்ம","மோட்ச","தியான","தெய்வ","இஷ்ட தெய்வ","பக்தி","ஆலய","கோயில் போ","தீட்சை","ஞான","வழிபாடு எது","spiritual","dharma","moksha","meditation","deity","devotion","ishta","aanmeegam","aanmigam","dharmam","moksham","dhyanam","theivam"]],
  ["marriage", [
    "विवाह","वैवाहिक","शादी","जीवनसाथी","पति","पत्नी","प्रेम","सगाई","मंगनी","तलाक","திருமண","கல்யாண","மணம்","மண ","விவாகரத்","divorce","வாழ்க்கைத் துணை","வாழ்க்கை துணை","துணை","கணவ","மனைவ","வரன்","வர ","மாப்பிள்ள","பெண் பார்","பொருத்த","ஜோடி","சம்பந்த","நிச்சயதார்த்த","காதல்","லவ்",
    "marriage","married","wedding","spouse","partner","love","match","fiance",
    "thirumanam","thirumana","kalyanam","kalyana","manam","varan","pondatti","pondaatti","purushan","maapillai","kaadhal","jodi"]],
  ["career",   [
    "नौकरी","करियर","कैरियर","क्षेत्र","पेशा","पदोन्नति","प्रमोशन","वेतन","तनख्वाह","ऑफिस","தொழில","வேலை","துறை","உத்தியோக","பதவி","சம்பள","ஊதிய","பிசினஸ","வியாபார","வணிக","முன்னேற்ற","பதவி உயர்","வேலை வாய்ப்","ராஜினாம","பணி",
    "job","career","business","work","promotion","field","profession","boss","salary","office","employment",
    "velai","velai","thozhil","thozil","udhyogam","business","sambalam","oodhiyam","padavi","velai vaippu"]],
  ["wealth",   [
    "धन","पैसा","पैसे","कर्ज","क़र्ज़","ऋण","उधार","आमदनी","कमाई","इनकम"," आय ","बचत","निवेश","लाभ","பண","செல்வ","கடன்","நிதி","சொத்து","வருமான","லாப","நஷ்ட","வறுமை","ஐஸ்வர்ய","லட்சுமி","சேமிப்","முதலீ","பங்கு","கடனில",
    "money","wealth","finance","loan","income","rich","savings","debt","profit","investment",
    "panam","panakkaran","selvam","kadan","sothu","varumanam","laabam","semippu","mudhaleedu"]],
  ["health",   [
    "स्वास्थ्य","सेहत","बीमारी","रोग","शरीर","इलाज","ऑपरेशन","तनाव","आयु","मन की शांति","मानसिक","ஆரோக்கிய","மன அமைதி","மன நிம்மதி","உடல்","உடம்","நோய","மருத்துவ","சுகாதார","சுகம்","ஆயுள்","பலம்","பலஹீன","மன அழுத்த","மனநல","அறுவை","சிகிச்ச","வியாதி",
    "health","peace of mind","mental","disease","sick","body","medical","surgery","stress","illness","fitness","life span","longevity",
    "aarokiyam","aarogyam","udal","udambu","noi","sugam","maruthuvam","vyaadhi","aayul"]],
  ["education",[
    "शिक्षा","पढ़ाई","पढाई","परीक्षा","कॉलेज","स्कूल","डिग्री","छात्र","கல்வி","படிப்","பள்ளி","கல்லூரி","தேர்வு","தேர்வ","பரீட்ச","தேர்ச்சி","அறிவு","வித்தை","மாணவ","உயர்கல்வி","ஸ்காலர்","மதிப்பெண்",
    "education","study","course","exam","college","school","degree","student","scholarship","marks","learning",
    "kalvi","padippu","padipu","palli","kalloori","thervu","maanavan","vidhyai"]],
  ["children", [
    "संतान","बच्चा","बच्चे","बच्चों","बेटा","बेटी","गर्भ","औलाद","குழந்த","பிள்ள","சந்ததி","மகன","மகள","கர்ப்ப","வாரிச","பாக்கிய","சிசு","புத்திர","கருத்தரி",
    "child","children","progeny","baby","son","daughter","pregnan","kid","offspring","conceive",
    "kuzhandhai","kuzhanthai","pillai","santhathi","magan","magal","varisu","garbam"]],
  ["travel",   [
    "यात्रा","विदेश","वीज़ा","वीजा","प्रवास","स्थानांतरण","तबादला","ट्रांसफर","பயண","வெளிநா","வெளியூர","இடம் மாற்","குடியேற்ற","சொந்த ஊர","ஊர் மாற்","வெளிமாநில","இடமாற்ற",
    "visa","travel","transfer","abroad","foreign","migrat","relocat","settle","relocation",
    "payanam","velinadu","veliyur","velinaadu","kudiyettam","ur maatram","foreign trip"]],
];

function classify(q) {
  const s = (q || "").toLowerCase();
  let first = "";
  for (const [cat, keys] of KEYWORDS) {
    if (!keys.some((k) => s.includes(k.toLowerCase()))) continue;
    // "சந்ததி யோகம்", "தன யோகம்", "விவாஹ யோகம்" — யோகச் சொல்லுடன் வாழ்க்கைப் பிரிவுச் சொல்லும் இருந்தால் அந்தப் பிரிவே
    // (பொதுவான "என்ன யோகம் உள்ளது?" மட்டும் யோகப் பட்டியல்). தோஷம் அப்படியே முதலில் (செவ்வாய் தோஷம் = தோஷப் பதில்).
    if (cat === "yogas") { first = first || cat; continue; }
    return cat;
  }
  return first || "general";
}
// ஆலோசனைத் தேவை ஓடு (needs.js key) → பிரிவு. ஓடு தட்டியபோது client `need` அனுப்பும்; சேவையகம் சொல்-கண்டறிதலைத் தவிர்த்து இந்தப் பிரிவையே பயன்படுத்தும்
// (2026-12-05: "பெற்றோர்/வாகனம்/சுயதொழில்" போன்ற சொற்கள் தேவைக் கேள்வியிலேயே இருந்து குடும்பம்→பெற்றோர், சொத்து→வாகனம், வணிகம்→வேலையா வியாபாரமா என்று சுருங்கிவிட்டது — அதன் திருத்தம்)
export const NEED_CAT = { marriage: "marriage", career: "career", health: "health", wealth: "wealth", education: "education", children: "children", family: "family", property: "property", business: "business", foreign: "travel", self: "general", spirituality: "spirituality", yogas: "yogas", doshas: "doshas" };
const VALID_TOPICS = new Set(["marriage", "career", "wealth", "health", "education", "children", "travel", "property", "business", "family", "spirituality", "yogas", "doshas"]);
// follow-up கேள்வியின் நோக்கம் — எப்போது / பரிகாரம் / ஏன் / எப்படி
export function detectIntent(q) {
  const s = (q || "").toLowerCase();
  const has = (arr) => arr.some((k) => s.includes(k));
  if (has(["எப்போது", "எப்பொழுது", "எப்போ", "when", "eppo", "எந்த வருட", "எந்த வருஷ", "எந்த காலம்", "எந்த நேர", "நேரம்", "சரியாகும்", "ஆகுமா", "ஆகும்", "நடக்கும்", "முடியும்", "aagum", "sariyaagum", "nadakum", "naal"])) return "timing";
  if (has(["பரிகார", "பரிஹார", "remedy", "என்ன செய்ய", "தீர்வு", "parikaram", "seiya"])) return "remedy";
  if (has(["ஏன்", "காரண", "எதனால்", "எதற்காக", "எதுக்கு", "why", "yen", "ethanal", "क्यों", "क्यूँ", "कारण"])) return "cause";
  if (has(["எப்படி", "how", "தன்மை", "eppadi"])) return "quality";
  return null;
}
// follow-up கேள்வி — keyword இல்லை ஆனால் முந்தைய தலைப்பைத் தொடர்கிறது
// ("எப்போது சரியாகும்?", "எப்படி?", "இன்னும் சொல்லுங்க", "அது பற்றி...")
// index.js இதை வைத்து நிகழ்வு-காலக்கணிப்பு topic-ஐ தேர்வு செய்யும்.
export const topicLabel = (cat) => (TOPICS[cat] || TOPICS.general).label;
// "என் முழு வாழ்க்கைப் பலன்" போன்ற கேள்வி — தனித் தலைப்புச் சொல் இல்லாமல் முழுப் பலனைக் கேட்பது
// (index.js இதற்கு Mode 2 overview-ஐ (integrate.js) கணக்கிட்டு `fullReading` ஆகத் தரும்).
const FULL_KEYS = ["முழு", "ஒட்டுமொத்த", "முழுமையான", "மொத்தமாக", "எல்லா பிரிவு", "எல்லாப் பிரிவு", "வாழ்க்கை பொதுவாக", "வாழ்க்கைப் பலன்", "வாழ்க்கை பலன்", "ஜாதகப் பலன்", "ஜாதக பலன்",
  "in general", "whole life", "full reading", "complete reading", "overall", "entire life", "life reading", "muzhu", "mothamaa", "ottumotha", "muzhumaiyana",
  "सामान्यतः", "सामान्य रूप", "पूरा जीवन", "पूरे जीवन", "संपूर्ण", "सम्पूर्ण", "समग्र", "जीवन कैसा", "कुंडली फल", "कुण्डली फल", "पूर्ण फल"];
export function isFullReadingQuestion(q) {
  const s = (q || "").toLowerCase();
  return classify(q) === "general" && FULL_KEYS.some((k) => s.includes(k));
}
// Returns the category key (a string) — not an object.
export function classifyQuestion(q, lastTopic = "") {
  const cat = classify(q);
  if (cat === "general" && VALID_TOPICS.has(lastTopic)) return lastTopic;
  return cat;
}

// Cloudflare Worker-ல் 'ta-IN' date locale கிடைக்காது — கை-format
const TA_MONTHS = ["ஜனவரி","பிப்ரவரி","மார்ச்","ஏப்ரல்","மே","ஜூன்","ஜூலை","ஆகஸ்ட்","செப்டம்பர்","அக்டோபர்","நவம்பர்","டிசம்பர்"];
function fmtMonthYear(d) {
  const dt = d instanceof Date ? d : new Date(d);
  if (isNaN(dt.getTime())) return "";
  return `${TA_MONTHS[dt.getMonth()]} ${dt.getFullYear()}`;
}

// bhavaPhalam-இல் ஒரு வீட்டு எண்ணுக்கான classical reading-ஐ கண்டுபிடி
function houseReadingFor(bhavaPhalam, houseNum) {
  if (!bhavaPhalam || !Array.isArray(bhavaPhalam.areas)) return null;
  for (const a of bhavaPhalam.areas) {
    const hr = (a.houseReadings || []).find((r) => r.houseNum === houseNum);
    if (hr) return hr;
  }
  return null;
}

const houseSign = (lagnaIdx, houseNum) => (lagnaIdx + houseNum - 1) % 12;
const planet = (h, ta) => h.placements.find((p) => p.ta === ta);
const inHouse = (h, n) => h.placements.filter((p) => p.house === n && p.ta !== "ராகு" && p.ta !== "கேது");

// current Mahadasha + Bhukti lord names from the dasha chain
function currentLords(dashaData) {
  if (!dashaData || !dashaData.dashas) return { md: null, ad: null };
  const now = civilNow();
  const md = dashaData.dashas.find((d) => now >= new Date(d.startDate) && now < new Date(d.endDate));
  if (!md) return { md: null, ad: null };
  const ad = md.antardashas?.find((a) => now >= new Date(a.startDate) && now < new Date(a.endDate));
  const ads = Array.isArray(md.antardashas) ? md.antardashas : [];
  const adIdx = ad ? ads.indexOf(ad) : -1;
  const nextAd = adIdx >= 0 && ads[adIdx + 1] ? ads[adIdx + 1].name : null;
  const mdIdx = dashaData.dashas.indexOf(md);
  const nextMd = dashaData.dashas[mdIdx + 1] ? dashaData.dashas[mdIdx + 1].name : null;
  return { md: md.name, ad: ad?.name || null, mdEnd: md.endDate, adEnd: ad ? ad.endDate : null, nextAd, nextMd };
}

const stripMarks = (s) => String(s || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").trim();
function pick(arr, seed) { return arr[Math.abs(seed) % arr.length]; }
function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

function strengthNote(planets) {
  if (!planets.length) return null;
  const nBen = planets.filter((p) => BENEFIC.has(p.ta)).length;
  const nMal = planets.filter((p) => MALEFIC.has(p.ta)).length;
  if (nBen > nMal) return "good";
  if (nMal > nBen) return "mixed";
  return "neutral";
}

// நிகழ்வுக் காலக் கணிப்பின் (தசை × கோசாரம் × ஜாதக வாக்குறுதி) வரிகள். engine காலங்களை வலு வரிசையில் தருகிறது;
// இங்கே இனி வரும் (அல்லது நடப்பில் உள்ள) வலுவான இரண்டை எடுத்துக் கால வரிசையில் சொல்கிறோம்.
// "தற்போது X தசை (… வரை) · Y புக்தி (… வரை); அடுத்து Z புக்தி." — தேதிகளுடன் (2026-12-01)
function dashaNowLine(dashaData) {
  const cl = currentLords(dashaData);
  if (!cl.md) return "";
  const mdPart = `${cl.md} தசை${cl.mdEnd ? ` (${fmtMonthYear(cl.mdEnd)} வரை)` : ""}`;
  const adPart = cl.ad ? ` · ${cl.ad} புக்தி${cl.adEnd ? ` (${fmtMonthYear(cl.adEnd)} வரை)` : ""}${cl.nextAd ? `; அடுத்து ${cl.nextAd} புக்தி` : cl.nextMd ? `; அடுத்து ${cl.nextMd} தசை` : ""}` : "";
  return `தற்போது ${mdPart}${adPart}.`;
}

function timingLines(et, isCaution) {
  const out = [];
  if (!et || !Array.isArray(et.windows) || !et.windows.length) return out;
  const now = civilNow();
  // 2026-12-01: முதல் வரி = காலவரிசையில் அடுத்தது (முழு வாழ்க்கைப் பலனின் `next`-உடன் ஒன்றே); இரண்டாம் வரி = மிக வலுவானது (வேறு எனில்)
  const future = et.windows.filter((w) => new Date(w.end) > now);
  if (!future.length) return out;
  // 2026-12-04 (இணைப்பு ஆடிட்): integrate.js-இன் `timing.next`-இன் அதே தேர்வு — வலுவான மூன்றில் காலவரிசையில் முதலாவது
  // (நம்பிக்கை குறைவானது தவிர்த்து). முன்பு ஐந்திலும் முதலாவது → பலன்கள் அட்டையும் அரட்டையும் வேறு காலம் சொன்னன.
  const byScore = future.slice().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 3);
  const byTime = byScore.slice().sort((a, b) => new Date(a.start) - new Date(b.start));
  const first = byTime.find((w) => w.confidence !== "குறைவு") || byTime[0], best = byScore[0];
  const fmtW = (w) => { const running = new Date(w.start) <= now; const span = running ? `இப்போதிருந்து ${fmtMonthYear(w.end)} வரை` : `${fmtMonthYear(w.start)} – ${fmtMonthYear(w.end)}`; return { running, span, lord: `${w.md} தசை${w.ad ? `/${w.ad} புக்தி` : ""}` }; };
  const f = fmtW(first);
  if (isCaution) out.push(`${f.running ? "கவனம் தேவைப்படும் காலம்" : "அடுத்த கவனக் காலம்"}: ${f.span} (${f.lord}) — உணவு, ஓய்வு, மருத்துவப் பரிசோதனையில் கவனம்.`);
  else out.push(`${f.running ? "நடப்புக் காலமே சாதகமானது" : "அடுத்த சாதக காலம்"}: ${f.span} (${f.lord}).`);
  // 2026-12-05 (உரிமையாளர்: "எப்போது" பதிலில் நுண்ணிய காலம்): engine-இன் பிரத்யந்தர நுண்-காலம் — பலன்கள் அட்டை/PDF காட்டும்
  // அதே தேர்வு (integrate.js `timing.sub` = subWindows[0], காலவரிசையில் முதலாவது). முடிந்து போனதெனில் அடுத்தது; எதுவும் இல்லையேல் வரி இல்லை.
  const sub = (Array.isArray(first.subWindows) ? first.subWindows : []).find((x) => new Date(x.end) > now);
  if (sub) {
    const sRun = new Date(sub.start) <= now;
    const sSpan = sRun ? `இப்போதிருந்து ${fmtDate(sub.end)} வரை` : `${fmtDate(sub.start)} – ${fmtDate(sub.end)}`;
    out.push(isCaution ? `அதில் கூடுதல் கவனம்: ${sSpan} (${sub.name} பிரத்யந்தரம்).` : `அதில் சிறப்பாக: ${sSpan} (${sub.name} பிரத்யந்தரம்).`);
  }
  if (best !== first) { const b = fmtW(best); out.push(isCaution ? `அதிக கவனம்: ${b.span} (${b.lord}).` : `மிகச் சாதகமான காலம்: ${b.span} (${b.lord}).`); }
  else { const nx = byTime.find((w) => w !== first && new Date(w.start) >= new Date(first.start)); if (nx) { const n = fmtW(nx); out.push(`அதன் பின்: ${n.span} (${n.lord}).`); } }
  return out;
}

// ── பரிகாரம் (2026-12-02): remedy.js-இன் தனிப்பட்ட திட்டத்திலிருந்து இப்பிரிவுக்குத் தொடர்புடையவை மட்டும் (≤ max).
//    ரத்தினம் அரட்டையில் இல்லை (CLAUDE.md) — பரிகாரம் tab-க்குச் சுட்டும். திட்டம் இல்லையெனில் பழைய பொது அட்டவணை (fallback). ──
function fmtDate(d) {
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return "";
  return `${dt.getDate()} ${TA_MONTHS[dt.getMonth()]} ${dt.getFullYear()}`;
}
function planRemedyLines(cat, topic, extras, lagnaIdx, max = 2) {
  const plan = extras.remedyPlan;
  const out = [];
  if (plan && Array.isArray(plan.items)) {
    const want = new Set([topic.karaka, ...topic.houses.map((hn) => RASHI_LORD[houseSign(lagnaIdx, hn)])]);
    if (cat === "marriage") want.add("செவ்வாய்");
    const doshaOk = (id) => cat === "doshas" || (id === "dosha-chevvai" && cat === "marriage") || (id === "dosha-kalasarpa" && ["marriage", "children", "career", "spirituality"].includes(cat));
    const pick = plan.items.filter((it) => (it.kind === "planet" && want.has(it.planet)) || (it.kind === "dosha" && doshaOk(it.id)) || (it.kind === "transit" && (cat === "health" || cat === "doshas" || cat === "general")));
    for (const it of pick.slice(0, max)) {
      const step = (it.steps || []).find((st) => st.k === "worship") || (it.steps || [])[0];
      const when = it.startOn && it.startOn.date ? `${fmtDate(it.startOn.date)} முதல்` : "";
      out.push(`• ${stripMarks(it.title)}: ${stripMarks(step ? step.text : "")}${when ? ` (${when})` : ""}`);
    }
    if (!out.length) {
      const area = topic.label.split(" / ")[0].trim();
      const nn = (plan.noNeed || []).find((n) => n.title && n.title === area);
      if (nn) { const why = stripMarks(nn.why || "").replace(/\s*[—-]?\s*இப்பகுதிக்(?:குத்|கெனத்) தனிப் பரிகாரம் தேவையில்லை\.?/g, "").trim(); return { lines: [why ? `இப்பகுதிக்குத் தனிப் பரிகாரம் தேவையில்லை — ${why}` : "இப்பகுதிக்குத் தனிப் பரிகாரம் தேவையில்லை."], none: true }; }
      // திட்டத்தில் இப்பிரிவின் கிரகங்களுக்குப் பரிகாரம் இல்லை = தேவையில்லை (remedy.js தீர்ப்பு); முழுத் திட்டம் பரிகாரம் tab-இல்
      if (cat !== "doshas") return { lines: ["இப்பகுதிக்குத் தனிப் பரிகாரம் தேவையில்லை. உங்கள் முழுப் பரிகாரத் திட்டம்: ஜாதகம் → பரிகாரம் பகுதி."], none: true };
      return { lines: [], none: true };
    }
    return { lines: out, none: false };
  }
  // fallback — பொது அட்டவணை (plan கிடைக்காதபோது மட்டும்)
  if (Array.isArray(extras.remedies)) {
    const want = new Set([topic.karaka, RASHI_LORD[houseSign(lagnaIdx, topic.houses[0])]]);
    for (const r of extras.remedies.filter((r) => r.needsRemedy && want.has(r.ta)).slice(0, max)) {
      const parts = [r.mantra ? `மந்திரம் ${r.mantra}` : "", r.temple || ""].filter(Boolean);
      if (parts.length) out.push(`• ${r.ta}: ${parts.join(", ")}`);
    }
  }
  return { lines: out, none: !out.length };
}

// நிகழ்வுக் காலத் தலைப்பு இல்லாத பிரிவுகளுக்கு — ஒருங்கிணைந்த பலனின் தசை/புக்தி தொடர்பு வாக்கியங்கள் (integrate.js), இல்லையேல் ஒரு வரி
function dashaRelationLines(ig, skipMd = new Set()) {
  const out = [];
  const d = ig && ig.dasha;
  const rel = (name, arr, kind) => (name && Array.isArray(arr) && arr.length && !(kind.startsWith("தசை") && skipMd.has(name))) ? `நடப்பு ${name} ${kind} இப்பிரிவைத் தூண்டுகிறது (${name} = ${arr.join(", ")}) — இக்காலத்தில் பலன் வெளிப்படும்.` : "";
  if (d) {
    if (d.md && d.ad && d.md === d.ad && Array.isArray(d.mdRelation) && d.mdRelation.length) out.push(rel(d.md, d.mdRelation, "தசை · புக்தி"));
    else { const a = rel(d.md, d.mdRelation, "தசை"), b = rel(d.ad, d.adRelation, "புக்தி"); if (a) out.push(a); if (b) out.push(b); }
  }
  if (!out.length) out.push("இப்பிரிவின் பலன் தசை/புக்தி அதிபதிகள் இதன் வீட்டுடன் தொடர்பு கொள்ளும் காலத்தில் வெளிப்படும்; மேலே உள்ள தசைக் காலத்தைப் பின்பற்றுங்கள்.");
  return out;
}

// ── "ஏன் இதுவரை நடக்கவில்லை?" (2026-12-05 — உரிமையாளர்: "அதற்குரிய கணக்கீடுகள் கொடுக்க வேண்டும்") ──
// புதிய ஜோதிட விதி இல்லை — இருக்கும் கணக்குகளின் தொகுப்பு, காரணக் கேள்வியின் வரிசையில்:
//   1 ஜாதகக் காரணங்கள் = calcEventPromise-இன் − காரணங்கள் (pReasons) + வாழ்க்கைப் பிரிவின் எதிர்க் காரணிகள் (weight < 0)
//   2 இதுவரை தசை நிலை = calcPastActivation (கடந்த 12 ஆண்டு புக்திகளில் தூண்டல் இருந்ததா) + நடப்பு தசை
//   3 தோஷம்/கோசாரம் = செவ்வாய் (திருமணம்), கால சர்ப்பம், ஏழரைச் சனி
//   4 எப்போது மாறும் = timingLines (அதே அடுத்த சாதகக் காலம்)   5 என்ன செய்ய = planRemedyLines
// சூத்திரம்/எடை/எண் இல்லை ("விளக்கம் வேண்டாம்" விதி); deepSoften கனிவான தொனி.
const CAUSE_CATS = new Set(["marriage", "career", "wealth", "education", "children", "travel", "property", "business"]);
const tidyReason = (t) => String(t || "")
  .replace(/^[−\-–]\s*/, "")
  .replace(/சர்வாஷ்டகவர்க்கம்\s*\d+\s*பிந்து/g, "அஷ்டகவர்க்க வலு குறைவு")
  .replace(/\s*—\s*பலன்\s*\d+%\s*அளவே/g, " — பலன் குறைவு")
  .replace(/\s*\(\d+\/\d+\)/g, "")
  .replace(/\s*\([≤≥<>]\s*\d+\)/g, "")
  .replace(/(\d+)இல்/g, "$1-இல்")
  .replace(/(\d+)ஐ /g, "$1-ஐ ")
  .trim();
// ஒரே கிரகம் + ஒரே வீட்டு எண் = ஒரே காரணம் (வாக்குறுதி வரியும் பிரிவு விதியும் ஒன்றையே சொல்லும்போது ஒருமுறை)
const PLANET_TA = ["சூரியன்", "சந்திரன்", "செவ்வாய்", "புதன்", "குரு", "சுக்கிரன்", "சனி", "ராகு", "கேது"];
// ஒரே கிரகம் + அதே வீட்டு எண்களைச் சொல்லும் இரு வரிகள் = ஒரே காரணம் (வாக்குறுதி வரி "அதிபதி புதன் 12-இல்" ⊆ பிரிவு விதி
// "7-ஆம் அதிபதி புதன் 12-இல் — …"); எண் இல்லாத வரி (அவஸ்தை, சூழல்) தனியே.
const reasonParts = (t) => ({ pl: new Set(PLANET_TA.filter((p) => t.includes(p))), nums: new Set(t.match(/\d+/g) || []), txt: t.split("—")[0].replace(/[^\p{L}]/gu, "") }); // "— பலன்" பகுதி நீங்கலாக
const reasonDup = (list, r) => list.some((e) => e.txt === r.txt || (r.pl.size > 0 && r.nums.size > 0 && [...r.pl].every((p) => e.pl.has(p)) && [...r.nums].every((n) => e.nums.has(n))));
function causeAnswer({ cat, topic, extras, greet, lagnaIdx, dashaData }) {
  const ka = extras.keyAreas ? extras.keyAreas[cat] : null;
  const et = extras.eventTiming, past = extras.pastActivation;
  if (!ka && !et) return null;
  const out = [`${greet}${topic.label} — இதுவரை ஏன் என்று பார்ப்போம்.`];
  const sec = (t, items) => { const a = (items || []).filter((x) => x && x.trim()); if (a.length) out.push(`${t}\n${a.join("\n")}`); };
  // 1 ஜாதகக் காரணங்கள்
  const seen = []; const reasons = [];
  const push = (t) => { if (!t) return; const r = reasonParts(t); if (reasonDup(seen, r)) return; seen.push(r); reasons.push(`• ${t}`); };
  // பிரிவு விதியின் காரணிகள் முதலில் ("<காரணம்> — <பலன்>" வடிவம்), பின் வாக்குறுதியின் − காரணங்கள் (புதியவை மட்டும்)
  (ka && Array.isArray(ka.factors) ? ka.factors : []).filter((f) => f && typeof f.weight === "number" && f.weight < 0 && f.text).slice(0, 4).forEach((f) => push(tidyReason(stripMarks(f.text))));
  (et && Array.isArray(et.pReasons) ? et.pReasons : []).filter((r) => /^−/.test(String(r))).slice(0, 4).forEach((r) => push(tidyReason(r)));
  const hadReasons = reasons.length > 0;
  if (!hadReasons) reasons.push("• ஜாதகத்தில் பெரிய தடை இல்லை — தசைத் தூண்டல் (காலம்) இன்னும் வரவில்லை என்பதே காரணம்.");
  sec("◆ ஜாதகக் காரணங்கள்", reasons.slice(0, 5));
  // 2 இதுவரை தசை நிலை
  const pl = [];
  if (past && past.tooYoung) pl.push("இந்தப் பலனுக்கான வயது இன்னும் வரவில்லை — காலம் வரும்.");
  else if (past && Array.isArray(past.windows)) {
    const done = past.windows.filter((w) => !w.ongoing); // நடப்புப் புக்தி "இதுவரை" அல்ல — அது கீழே "எப்போது மாறும்"-இல்
    if (!done.length) pl.push(`கடந்த ${past.years} ஆண்டுகளில் தசை/புக்தி அதிபதிகள் இப்பிரிவின் வீட்டுடன் தொடர்பு கொள்ளவில்லை — அதனால் வாய்ப்பு வரவில்லை.`);
    else {
      const top = done.slice().sort((a, b) => b.score - a.score).slice(0, 2).sort((a, b) => new Date(a.start) - new Date(b.start));
      top.forEach((w) => pl.push(`• ${fmtMonthYear(w.start)} – ${fmtMonthYear(w.end)} (${w.md}/${w.ad}) — வாய்ப்பு இருந்த காலம்; ${hadReasons ? "மேலே உள்ள காரணங்களால் தாமதம்" : "முழுமையாகக் கைகூடவில்லை"}.`));
    }
  }
  const { md } = currentLords(dashaData);
  if (md) pl.push(dashaNowLine(dashaData));
  sec("◆ இதுவரை தசை நிலை", pl);
  // 3 தோஷம் / கோசாரம்
  const dl = [];
  if (cat === "marriage" && extras.chevvai && extras.chevvai.present) {
    dl.push(extras.chevvai.cancelled
      ? `செவ்வாய் தோஷம் உண்டு, ஆனால் நிவர்த்தி (${extras.chevvai.cancelReason}) — இது தாமதக் காரணம் அல்ல.`
      : `செவ்வாய் தோஷம் (${extras.chevvai.severityText || "உண்டு"}) — தாமதத்துக்கு ஒரு காரணம்; பரிகாரம் உதவும்.`);
  }
  if (extras.kalaSarpa && extras.kalaSarpa.present && ["marriage", "children", "career", "business"].includes(cat)) dl.push(`கால சர்ப்ப அமைப்பு (${extras.kalaSarpa.type}) — காலதாமதம் தரும் அமைப்பு.`);
  if (extras.sadeSati && extras.sadeSati.active) dl.push(`${extras.sadeSati.isEzharai ? "ஏழரைச் சனி" : extras.sadeSati.phase} நடைபெறுகிறது — இக்காலத்தில் தாமதம் இயல்பு.`);
  sec("◆ தோஷம் / கோசாரம்", dl);
  // 4 எப்போது மாறும்
  const tl = timingLines(et, false);
  sec("◆ எப்போது மாறும்", tl.length ? tl : (extras.timingAvailable === false ? dashaRelationLines(extras.integrated) : ["அடுத்த 12 ஆண்டுகளில் வலுவான தசைத் தூண்டல் குறைவு — பொறுமையுடன் முயற்சி தேவை."]));
  // 5 என்ன செய்ய
  const pr = planRemedyLines(cat, topic, extras, lagnaIdx, 2);
  sec("◆ என்ன செய்ய", pr.lines);
  out.push("காரணம் தெரிந்தால் கவலை குறையும் — சாதகக் காலத்தில் முயற்சியை வலுப்படுத்துங்கள்.");
  return { category: cat, label: topic.label, answer: kindText(out.join("\n\n")) };
}


// ═══════════════════════════════════════════════════════════════════
// 2026-12-05 (உரிமையாளர்: "பொதுவான பதிலாக இல்லாமல் தனித்துவமான பதில்; முதலில் கிரக நிலைகளின் தன்மை, இரண்டாவது அதனால் என்ன ஆகும்")
//   • துணைத் தலைப்பு (subtopics.js engine) → ◆ கிரக நிலை → ◆ இதனால் → ◆ எப்போது → ◆ என்ன செய்ய
//   • காலக் கேள்வி (இன்று/நாளை/வாரம்/மாதம்/ஆண்டு — compute.js computePeriodContext) → ◆ கிரக நிலை → ◆ இதனால் → ◆ நல்ல நாள் / கவனம் → ◆ என்ன செய்ய
//   • "இப்போது ஏன் எல்லாம் கஷ்டம்" (subtopics.js computeNowHard) → அதே வரிசை, "எப்போது மாறும்" உடன்
// சூத்திரம்/எடை/முறை விளக்கம் இல்லை; kindText கனிவான தொனி; எண்கள் = வீடு/தேதி மட்டும்.
// ═══════════════════════════════════════════════════════════════════
const HFM = (n) => `உங்கள் ராசிக்கு ${n}-ஆம் இடத்தில்`;
const effWord = (e) => (e === "good" ? "சாதகம்" : e === "bad" ? "கவனம்" : "நடுநிலை");
// கோசாரப் பலன் — கிரகம் × சந்திரனிலிருந்து இடம் (engine GOCHARA_RULES-இன் அதே சுபம்/அசுபம் முடிவு; இங்கே ஒரு வரிப் பொருள்)
const GOCHARA_WORD = {
  "சூரியன்": { good: "அங்கீகாரம், ஆற்றல், அதிகாரிகள் ஆதரவு", bad: "உடல் சோர்வு, அதிகாரிகளுடன் முரண், செலவு" },
  "சந்திரன்": { good: "மன நிறைவு, குடும்ப இணக்கம்", bad: "மன அலைச்சல், சிறு சோர்வு" },
  "செவ்வாய்": { good: "துணிவு, முயற்சிக்கு வெற்றி", bad: "கோபம், அவசரம், சிறு விவாதம்" },
  "புதன்": { good: "பேச்சு, கணக்கு, வணிகத்தில் லாபம்", bad: "தவறான தகவல், ஆவணக் குழப்பம்" },
  "குரு": { good: "நன்மை, குரு அருள், சுப நிகழ்வு", bad: "செலவு, தாமதம், அதிக எதிர்பார்ப்பு" },
  "சுக்கிரன்": { good: "சுகம், மகிழ்ச்சி, உறவு இணக்கம்", bad: "ஆடம்பரச் செலவு, உறவில் சிறு பிணக்கு" },
  "சனி": { good: "உழைப்பின் பலன், நிலைத்த முன்னேற்றம்", bad: "தாமதம், சுமை, பொறுமை தேவை" },
  "ராகு": { good: "புதிய வாய்ப்பு, திடீர் லாபம்", bad: "குழப்பம், எதிர்பாராத திருப்பம்" },
  "கேது": { good: "ஆன்மீக அமைதி, தெளிவு", bad: "பற்றின்மை, திடீர் விலகல்" },
};
function subtopicAnswer({ st, greet, dashaData, extras, isCaution }) {
  const out = [`${greet}${st.title} — உங்கள் ஜாதகத்தில் உள்ள நிலையைப் பார்ப்போம்.`];
  const sec = (t, items) => { const a = (items || []).filter((x) => x && String(x).trim()); if (a.length) out.push(`${t}\n${a.map((x) => (x.startsWith("•") ? x : `• ${x}`)).join("\n")}`); };
  sec("◆ கிரக நிலை", st.nature);
  sec("◆ இதனால்", st.effect);
  // எப்போது — தசை வரி + தாய்ப் பிரிவின் நிகழ்வு காலம் + தலைப்புக்கே உரிய கூடுதல் வரிகள்
  const when = [];
  const dl = dashaNowLine(dashaData); if (dl) when.push(dl);
  when.push(...(st.when || []));
  if (!["lucky", "gem", "partnerCompare", "course", "pastLife"].includes(st.key)) {
    const tl = timingLines(extras.eventTiming, isCaution);
    if (tl.length) when.push(...tl);
  }
  sec("◆ எப்போது", when);
  const todo = [...(st.todo || [])];
  // காலச் சொல்லும் இருந்தால் ("இந்த மாதம் கடன் தீருமா?") — அப்பிரிவின் கிரகங்களின் அக்காலக் கோசாரம்
  if (extras.period) sec(`◆ ${extras.period.label}`, periodSectionFor(extras.period, st.cat, extras.lagnaIdx));
  if (!["lucky", "gem", "partnerCompare", "abroadDirection", "course", "pastLife"].includes(st.key)) {
    const topic = TOPICS[st.cat] || TOPICS.general;
    const pr = planRemedyLines(st.cat, topic, extras, extras.lagnaIdx, 2);
    if (!pr.none) todo.push(...pr.lines.map((l) => l.replace(/^•\s*/, "")));
  }
  sec("◆ என்ன செய்ய", todo);
  if (st.note) out.push(st.note);
  return { category: st.cat, label: st.title, answer: kindText(out.join("\n\n")) };
}

function nowHardAnswer({ nh, greet }) {
  const out = [`${greet}இப்போது ஏன் கடினமாக உள்ளது என்று ஜாதகத்தில் பார்ப்போம்.`];
  const sec = (t, items) => { const a = (items || []).filter((x) => x && String(x).trim()); if (a.length) out.push(`${t}\n${a.map((x) => `• ${x}`).join("\n")}`); };
  sec("◆ கிரக நிலை", nh.nature);
  sec("◆ இதனால்", nh.effect);
  sec("◆ எப்போது மாறும்", nh.when);
  sec("◆ என்ன செய்ய", nh.todo);
  out.push("கடினமான காலம் கடந்து போகும் — இப்போது பெரிய முடிவுகளைத் தள்ளிப்போட்டு, கடமையைத் தொடர்வது நல்லது.");
  return { category: "general", label: "இப்போதைய காலம்", answer: kindText(out.join("\n\n")) };
}

// ── காலக் கேள்வி ──
function periodAnswer({ pc, h, greet, dashaData, extras }) {
  const out = [`${greet}${pc.label} உங்களுக்கு எப்படி என்று பார்ப்போம்.`];
  const sec = (t, items) => { const a = (items || []).filter((x) => x && String(x).trim()); if (a.length) out.push(`${t}\n${a.map((x) => `• ${x}`).join("\n")}`); };
  const nature = [], effect = [], days = [], todo = [];
  const dl = dashaNowLine(dashaData); if (dl) nature.push(dl);
  const { md, ad } = currentLords(dashaData);
  const dashaEff = (name, kind) => { const sp = DASHA_SPEECH[name]; return sp ? `${name} ${kind} — ${sp.theme}: ${sp.good}` : ""; };
  if (pc.kind === "today" || pc.kind === "tomorrow") {
    const g = pc.gochara || {}; const res = Array.isArray(g.results) ? g.results : [];
    const moon = res.find((x) => x.ta === "சந்திரன்");
    if (pc.day) nature.push(`${pc.label} ${pc.day.dayName || ""}: ${pc.day.tithi || ""} திதி · ${pc.day.nakshatra || ""} நட்சத்திரம் · சந்திரன் ${pc.day.moonRashi || (moon && moon.rashi) || ""} ராசியில்${moon ? ` (${HFM(moon.houseFromMoon)})` : ""}.`);
    if (pc.tara) nature.push(`தாரை: ${pc.tara.name}.`);
    const slow = res.filter((x) => ["குரு", "சனி", "ராகு", "கேது"].includes(x.ta)).map((x) => `${x.ta} ${x.rashi} ராசியில் (${HFM(x.houseFromMoon)}) — ${effWord(x.effect)}`);
    const fast = res.filter((x) => ["சூரியன்", "செவ்வாய்", "புதன்", "சுக்கிரன்"].includes(x.ta)).map((x) => `${x.ta} ${HFM(x.houseFromMoon)} — ${effWord(x.effect)}`);
    nature.push(...slow, ...fast);
    // இதனால்
    if (pc.tara) effect.push(`${pc.tara.name}: ${pc.tara.desc}.`);
    if (g.isChandrashtama) effect.push("சந்திராஷ்டம நாள் — மன அலைச்சல் வரலாம்; முக்கிய முடிவு, புதிய தொடக்கம் தவிர்க்கவும்.");
    for (const x of res.filter((x) => x.effect !== "neutral" && x.ta !== "சந்திரன்").slice(0, 6)) { const w = GOCHARA_WORD[x.ta]; if (w) effect.push(`${x.ta} ${HFM(x.houseFromMoon)} — ${x.effect === "good" ? w.good : w.bad}.`); }
    if (pc.guru && pc.guru.desc) effect.push(`குரு பலன்: ${pc.guru.desc}.`);
    if (pc.sadeSati && pc.sadeSati.active) effect.push(`${pc.sadeSati.isEzharai ? "ஏழரைச் சனி" : pc.sadeSati.phase} — ${pc.sadeSati.desc}`);
    if (md) effect.push(dashaEff(md, "தசை"));
    const mood = g.overallMood === "good" ? "மொத்தத்தில் நல்ல நாள் — திட்டமிட்டதைச் செய்யலாம்." : g.overallMood === "caution" ? "மொத்தத்தில் கவனம் தேவை நாள் — அவசர முடிவு, புதிய தொடக்கம் தவிர்த்து வழக்கமான பணிகள் மட்டும்." : "மொத்தத்தில் நடுநிலை நாள் — வழக்கமான பணிகள் சுமுகம்.";
    effect.push(mood);
    const m = pc.muhurtham || {};
    if (m.abhijit) days.push(`நல்ல நேரம் (அபிஜித்): ${m.abhijit}.`);
    if (m.rahuKalam) days.push(`தவிர்க்க: ராகு காலம் ${m.rahuKalam}${m.yamagandam ? ` · எமகண்டம் ${m.yamagandam}` : ""}${m.kuligai ? ` · குளிகை ${m.kuligai}` : ""}.`);
    if (Array.isArray(pc.lucky) && pc.lucky.length) days.push(`அதிர்ஷ்ட எண்கள்: ${pc.lucky.join(", ")}.`);
    if (pc.dayRemedy) todo.push(`${pc.dayRemedy.lord ? `${pc.dayRemedy.lord} கிழமை — ` : ""}${pc.dayRemedy.remedy || ""}${pc.dayRemedy.donate ? `; தானம்: ${pc.dayRemedy.donate}` : ""}.`);
  } else if (pc.forecast) {
    const f = pc.forecast;
    const span = `${fmtDate(f.start)} – ${fmtDate(f.end)}`;
    nature.push(`காலம்: ${span}.`);
    for (const p of (f.planets || []).filter((p) => p.ta !== "சந்திரன்")) {
      nature.push(p.changed ? `${p.ta} ${p.startRashi} → ${p.endRashi} (${HFM(p.houseFromMoonStart)} → ${p.houseFromMoonEnd}-ஆம் இடம்) — ${p.effectStart === p.effectEnd ? effWord(p.effectStart) : `${effWord(p.effectStart)} → ${effWord(p.effectEnd)}`}` : `${p.ta} ${p.startRashi} ராசியில் (${HFM(p.houseFromMoonStart)}) — ${effWord(p.effectStart)}`);
    }
    for (const p of (f.planets || []).filter((p) => p.ta !== "சந்திரன்")) {
      const w = GOCHARA_WORD[p.ta]; if (!w) continue;
      if (p.changed && p.effectStart !== p.effectEnd) { const ch = (f.changes || []).find((c) => c.ta === p.ta); effect.push(`${p.ta} ${ch ? `${fmtDate(ch.date)} முதல் ` : ""}${p.endRashi} ராசிக்கு — அதன் பின் ${p.effectEnd === "good" ? w.good : p.effectEnd === "bad" ? w.bad : "நடுநிலை"}; அதுவரை ${p.effectStart === "good" ? w.good : p.effectStart === "bad" ? w.bad : "நடுநிலை"}.`); }
      else if (p.effectStart !== "neutral") effect.push(`${p.ta} ${HFM(p.houseFromMoonStart)} — ${p.effectStart === "good" ? w.good : w.bad}.`);
    }
    if (f.dasha && f.dasha.adChange) effect.push(`${fmtDate(f.dasha.adChange.date || f.dasha.adChange)} முதல் புக்தி மாறுகிறது — அதன் பின் பலன் புதிய திசை எடுக்கும்.`);
    if (md) effect.push(dashaEff(md, "தசை"));
    const goodN = (f.goodDays || []).length, careN = (f.cautionDays || []).length;
    effect.push(goodN >= careN ? `மொத்தத்தில்: ${pc.label} சாதகமான நாட்களே அதிகம் — முக்கிய காரியங்களை நல்ல நாட்களில் வையுங்கள்.` : `மொத்தத்தில்: ${pc.label} கவன நாட்கள் சற்று அதிகம் — அவசரம் வேண்டாம்; நல்ல நாட்களில் மட்டும் புதிய தொடக்கம்.`);
    const gd = (f.goodDays || []).slice(0, 8).map((d) => `${fmtDate(d.date).replace(/ \d{4}$/, "")} (${d.tara})`);
    if (gd.length) days.push(`நல்ல நாட்கள்: ${gd.join(", ")}.`);
    const cd = (f.cautionDays || []).slice(0, 6).map((d) => fmtDate(d.date).replace(/ \d{4}$/, ""));
    if (cd.length) days.push(`கவன நாட்கள்: ${cd.join(", ")}.`);
    if (Array.isArray(f.chandrashtama) && f.chandrashtama.length) days.push(`சந்திராஷ்டமம்: ${f.chandrashtama.map((d) => fmtDate(d).replace(/ \d{4}$/, "")).join(", ")} — முக்கிய முடிவு தவிர்க்கவும்.`);
    todo.push("நல்ல நாட்களில் முக்கியக் காரியம்; கவன நாட்களில் வழக்கமான பணி மட்டும். நாள் வாரியான நல்ல நேரம்: நாட்காட்டி.");
  } else if (pc.months) {
    const ms = pc.months;
    const mname = (m) => `${TA_MONTHS[m.month - 1]} ${m.year}`;
    nature.push(`காலம்: ${ms.length ? `${mname(ms[0])} – ${mname(ms[ms.length - 1])}` : pc.label}.`);
    if (pc.varsha) nature.push(`வர்ஷ லக்னம் ${pc.varsha.varshaLagnaName}; முந்தா ${pc.varsha.munthaName} ராசியில் (${pc.varsha.munthaHouse}-ஆம் வீடு, அதிபதி ${pc.varsha.munthaLord}).`);
    // சனி / குரு — ராசி வாரியாகத் தொடர்ச்சி
    const runs = (key) => { const r = []; for (const m of ms) { const v = key(m); if (!v) continue; const last = r[r.length - 1]; if (last && last.v === v) last.to = m; else r.push({ v, from: m, to: m }); } return r; };
    for (const run of runs((m) => m.sani)) nature.push(`சனி ${run.v} ராசியில் (${mname(run.from)}${run.from !== run.to ? ` – ${mname(run.to)}` : ""})${run.from.ezharai ? " — ஏழரைச் சனி" : run.from.sadeSati && run.from.sadeSati.active ? ` — ${run.from.sadeSati.phase}` : ""}`);
    for (const run of runs((m) => m.guru && m.guru.rashi)) nature.push(`குரு ${run.v} ராசியில் (${mname(run.from)}${run.from !== run.to ? ` – ${mname(run.to)}` : ""}) — ${run.from.guru.mood === "good" ? "சாதகம்" : run.from.guru.mood === "caution" ? "கவனம்" : "நடுநிலை"}`);
    for (const run of runs((m) => `${m.md} தசை${m.ad ? ` · ${m.ad} புக்தி` : ""}`)) nature.push(`${run.v} (${mname(run.from)}${run.from !== run.to ? ` – ${mname(run.to)}` : ""})`);
    // இதனால்
    if (pc.varsha && typeof pc.varsha.munthaHouse === "number") {
      const mh = pc.varsha.munthaHouse; // தாஜிக நீலகண்டி — முந்தா 1,2,3,9,10,11 சுபம்; 4,6,8,12 கவனம்; 5,7 கலந்த பலன்
      effect.push([1, 2, 3, 9, 10, 11].includes(mh) ? `முந்தா ${mh}-ஆம் வீட்டில் — ஆண்டின் பொதுப் போக்கு சாதகம்; முயற்சிகள் பலன் தரும்.` : [4, 6, 8, 12].includes(mh) ? `முந்தா ${mh}-ஆம் வீட்டில் — ஆண்டில் பொறுமையும் கவனமும் தேவை; பெரிய மாற்றங்களைத் திட்டமிட்டுச் செய்யவும்.` : `முந்தா ${mh}-ஆம் வீட்டில் — கலந்த பலன்; உறவு / கூட்டு விஷயங்களில் நிதானம்.`);
    }
    for (const run of runs((m) => m.guru && m.guru.rashi)) if (run.from.guru.desc) effect.push(`குரு ${run.v} ராசியில் இருக்கும்போது — ${run.from.guru.desc}.`);
    const saniSeen = new Set();
    for (const run of runs((m) => m.sani)) { const hs = run.from.saniHouse; if (typeof hs === "number" && !saniSeen.has(hs)) { saniSeen.add(hs); const w = GOCHARA_WORD["சனி"]; effect.push(`சனி ${run.v} ராசியில் (உங்கள் ராசிக்கு ${hs}-ஆம் இடம்) — ${[3, 6, 11].includes(hs) ? w.good : [1, 2, 4, 7, 8, 12].includes(hs) ? w.bad : "நடுநிலை"}.`); } }
    const ss = ms.find((m) => m.sadeSati && m.sadeSati.active);
    if (ss) effect.push(`${ss.sadeSati.isEzharai ? "ஏழரைச் சனி" : ss.sadeSati.phase} (${mname(ss)} முதல்) — ${ss.sadeSati.desc}`);
    const mdRuns = runs((m) => m.md);
    for (const run of mdRuns.slice(0, 2)) { const e = dashaEff(run.v, "தசை"); if (e) effect.push(e); }
    const goodM = ms.filter((m) => m.tone === "good").map(mname), careM = ms.filter((m) => m.tone === "caution").map(mname);
    effect.push(goodM.length >= careM.length ? `மொத்தத்தில்: ${pc.label} சாதகமான மாதங்களே அதிகம்.` : `மொத்தத்தில்: ${pc.label} கவன மாதங்கள் சற்று அதிகம் — திட்டமிட்டு நகர்ந்தால் நன்மை.`);
    if (goodM.length) days.push(`சாதகமான மாதங்கள்: ${goodM.join(", ")}.`);
    if (careM.length) days.push(`கவன மாதங்கள்: ${careM.join(", ")}.`);
    const evs = (pc.events || []).filter((e) => e.kind !== "transit" || ["சனி", "குரு", "ராகு"].includes(e.planet)).slice(0, 6);
    for (const e of evs) days.push(`${fmtDate(e.date)}: ${e.kind === "transit" ? String(e.text).split(" · ")[0] : e.text}.`);
    if (pc.note) days.push(pc.note);
    todo.push("சாதக மாதங்களில் முக்கியத் தொடக்கம்; கவன மாதங்களில் பொறுமை. மாத வாரியான விவரம்: ஜாதகம் → கருவிகள் → ஆண்டுக் காலவரிசை.");
  }
  sec("◆ கிரக நிலை", nature);
  sec("◆ இதனால்", effect);
  sec(pc.kind === "today" || pc.kind === "tomorrow" ? "◆ நல்ல நேரம் / கவனம்" : pc.months ? "◆ சாதக மாதங்கள் / முக்கிய நாட்கள்" : "◆ நல்ல நாள் / கவனம்", days);
  sec("◆ என்ன செய்ய", todo);
  return { category: "general", label: pc.label, answer: kindText(out.join("\n\n")) };
}
// ஒரு பிரிவுக் கேள்வியில் காலச் சொல் இருந்தால் ("இந்த மாதம் வேலை கிடைக்குமா?") — அந்தப் பிரிவின் கிரகங்களின் இக்காலக் கோசாரம் ஒரு பகுதி
function periodSectionFor(pc, cat, lagnaIdx) {
  const topic = TOPICS[cat] || TOPICS.general;
  const want = new Set([topic.karaka, ...topic.houses.map((hn) => RASHI_LORD[houseSign(lagnaIdx, hn)])]);
  const lines = [];
  if (!pc) return lines;
  if (pc.gochara && Array.isArray(pc.gochara.results)) {
    for (const x of pc.gochara.results.filter((x) => want.has(x.ta))) { const w = GOCHARA_WORD[x.ta]; lines.push(`${pc.label} ${x.ta} ${HFM(x.houseFromMoon)} — ${x.effect === "good" ? w.good : x.effect === "bad" ? w.bad : "நடுநிலை"}.`); }
    if (pc.tara) lines.push(`${pc.label} ${pc.tara.name} — ${pc.tara.desc}.`);
    if (pc.gochara.isChandrashtama) lines.push("சந்திராஷ்டமம் — இந்நாள் முக்கிய முடிவுக்கு ஏற்றதல்ல.");
    if (pc.muhurtham && pc.muhurtham.rahuKalam) lines.push(`தவிர்க்க: ராகு காலம் ${pc.muhurtham.rahuKalam}.`);
  } else if (pc.forecast) {
    for (const p of (pc.forecast.planets || []).filter((p) => want.has(p.ta))) { const w = GOCHARA_WORD[p.ta]; lines.push(`${pc.label} ${p.ta} ${HFM(p.houseFromMoonStart)}${p.changed ? ` → ${p.houseFromMoonEnd}-ஆம்` : ""} — ${(p.changed ? p.effectEnd : p.effectStart) === "good" ? w.good : (p.changed ? p.effectEnd : p.effectStart) === "bad" ? w.bad : "நடுநிலை"}.`); }
    const gd = (pc.forecast.goodDays || []).slice(0, 5).map((d) => fmtDate(d.date).replace(/ \d{4}$/, ""));
    if (gd.length) lines.push(`இப்பிரிவின் முயற்சிக்கு நல்ல நாட்கள்: ${gd.join(", ")}.`);
  } else if (pc.months) {
    const goodM = pc.months.filter((m) => m.tone === "good").map((m) => TA_MONTHS[m.month - 1]);
    if (goodM.length) lines.push(`${pc.label} சாதகமான மாதங்கள்: ${goodM.join(", ")}.`);
  }
  return lines.slice(0, 5);
}

export function buildAskAnswer(h, dashaData, question, extras = {}) {
  // index.js ஏற்கனவே follow-up-ஐ கணக்கில் கொண்டு category-ஐ தீர்மானித்துள்ளது
  const cat = extras.category || classify(question);
  const topic = TOPICS[cat] || TOPICS.general;
  const seed = hashStr((question || "") + (h.lagnaName || ""));
  const name = (h._name || "").trim();
  const greet = name ? `${name}, ` : "";
  const lagnaIdx = h.lagna;

  const lines = [];
  // ஒரு பிரிவு (heading + வரிகள்) — வரிகள் இருந்தால் மட்டும் சேர்
  const sec = (title, body) => {
    const items = (body || []).filter((x) => x && x.trim());
    if (items.length) lines.push(`${title}\n${items.join("\n")}`);
  };
  // verdict summary-இல் உள்ள நீண்ட "(குறிப்பு: ▲▼...)" meta-note-ஐ நீக்கு
  const cleanTxt = (s) => (s || "").replace(/\s*\(குறிப்பு:[\s\S]*$/, "").trim();

  const { md, ad } = currentLords(dashaData);
  const et = extras.eventTiming;
  const isCaution = cat === "health";

  // ── "இப்போது ஏன் எல்லாம் கஷ்டம்?" — நடப்புக் காலம் முழுவதும் (subtopics.js computeNowHard) ──
  if (extras.nowHard && cat === "general" && !extras.fullReading) return nowHardAnswer({ nh: extras.nowHard, greet });
  // ── துணைத் தலைப்பு (அரசு வேலை, கடன், வழக்கு …) — கிரக நிலை → இதனால் → எப்போது → என்ன செய்ய ──
  if (extras.subtopic && extras.subtopic.key && detectIntent(question) !== "cause") return subtopicAnswer({ st: extras.subtopic, greet, dashaData, extras: { ...extras, lagnaIdx }, isCaution });
  // ── காலக் கேள்வி, பிரிவு இல்லாமல் ("இந்த மாதம் எப்படி?", "நாளை நல்ல நாளா?") ──
  if (extras.period && cat === "general" && !extras.fullReading) return periodAnswer({ pc: extras.period, h, greet, dashaData, extras });

  // ── "ஏன் இதுவரை நடக்கவில்லை?" — முதல் கேள்வியாகவோ தொடர் கேள்வியாகவோ (causeAnswer மேலே) ──
  if (detectIntent(question) === "cause") {
    if (CAUSE_CATS.has(cat)) { const ca = causeAnswer({ cat, topic, extras, greet, lagnaIdx, dashaData }); if (ca) return ca; }
    // பொதுக் கேள்வி ("ஏன் இன்னும் நடக்கவில்லை?" — எது என்று சொல்லாமல், தலைப்பு நினைவும் இல்லாமல்): ஜோதிடர் போல ஒரு வரி கேள்வி
    if (cat === "general" && !extras.fullReading) {
      return { category: cat, label: topic.label, answer: `${greet}எது பற்றிக் கேட்கிறீர்கள் — திருமணம், குழந்தை, வேலை/தொழில், பணம், கல்வி, சொத்து, வெளிநாடு? ஒரு வார்த்தையில் சொல்லுங்கள்; அந்தப் பகுதிக்கு ஜாதகக் காரணமும் காலமும் சொல்கிறேன்.` };
    }
  }

  // ── follow-up: "எப்போது?/பரிகாரம்?" போன்ற தொடர் கேள்விக்கு — குவிந்த பதில்
  // (முழு reading-ஐ மீண்டும் காட்டாமல், கேட்டதற்கு மட்டும்) ──
  if (extras.followUp) {
    const intent = detectIntent(question);
    if (intent === "timing") {
      const foc = [`${greet}${topic.label} — எப்போது என்பதைப் பார்ப்போம்.`];
      if (md) foc.push(dashaNowLine(dashaData));
      const tl = timingLines(et, isCaution);
      if (tl.length) foc.push(...tl);
      else if (extras.timingAvailable === false) foc.push(...dashaRelationLines(extras.integrated));
      else foc.push("அடுத்த 12 ஆண்டுகளில் வலுவான தசைத் தூண்டல் குறைவு — பொறுமையுடன் முயற்சி தேவை.");
      foc.push(isCaution ? "இந்தக் காலங்களில் உடல்நலத்தில் கூடுதல் கவனம் வையுங்கள்." : "இந்தக் காலங்களில் முயற்சி செய்தால் பலன் கிடைக்கும்.");
      return { category: cat, label: topic.label, answer: foc.join("\n\n") };
    }
    if (intent === "remedy") {
      const foc = [`${greet}${topic.label} — பரிகாரங்களைப் பார்ப்போம்.`];
      // ரத்தினப் பரிந்துரை இங்கே இல்லை — அது லக்னப்படி பரிகாரத் திட்டத்தில் (பரிகாரம் tab) மட்டும்.
      const pr = planRemedyLines(cat, topic, extras, lagnaIdx, 3);
      const rr = [...pr.lines];
      if (!extras.remedyPlan && extras.kalaSarpa && extras.kalaSarpa.present && extras.kalaSarpa.remedy) rr.push(`• கால சர்ப்பம்: ${extras.kalaSarpa.remedy}`);
      if (rr.length && !pr.none) foc.push(rr.join("\n") + "\nஎது தேவை, எது தேவையில்லை, ரத்தினம் அணியலாமா என்ற முழுத் திட்டம்: ஜாதகம் → பரிகாரம் பகுதி.");
      else if (rr.length) foc.push(rr.join("\n"));
      else foc.push("உங்கள் ஜாதகத்தில் தனிப் பலவீனம் இல்லை — இஷ்ட தெய்வ வழிபாடு, நல்ல நாளில் காரியம் தொடங்கினால் போதும்.");
      foc.push("பரிகாரம் முழு மனதுடன் செய்தால் பலன் உண்டு.");
      return { category: cat, label: topic.label, answer: foc.join("\n\n") };
    }
  }

  // ── முழு வாழ்க்கைப் பலன் — Mode 2 overview (integrate.js) இருந்தால் அதுவே பதில்: வலுவான / கவனம் தேவை பிரிவுகள்,
  //    நடப்பு தசை தூண்டும் பிரிவுகள், வரும் காலங்கள், 12 பிரிவுக்கு ஒரு வரி, தோஷம். புதிய விதி இல்லை; விளக்க வரிகள் இல்லை. ──
  const fr = extras.fullReading;
  if (fr && Array.isArray(fr.reading) && fr.reading.length) {
    lines.push(`${greet}உங்கள் லக்னம் ${h.lagnaName}${navLagnaOf(h) ? ` (நவாம்ச லக்னம் ${navLagnaOf(h)})` : ""}, சந்திர ராசி ${h.moonRashi}, நட்சத்திரம் ${h.nakshatra}. முழு வாழ்க்கைப் பலன்:`);
    const names = (xs) => (xs || []).map((x) => x.label).join(" · ");
    sec("◆ வலுவான பகுதிகள்", [names(fr.strong)]);
    sec("◆ கவனம் தேவை", [names(fr.care)]);
    const dl = [];
    if (md) dl.push(dashaNowLine(dashaData));
    if (fr.activates && fr.activates.length) dl.push(`இந்த தசை தூண்டும் பகுதிகள்: ${names(fr.activates)}.`);
    sec("◆ நடப்பு தசை", dl);
    const now = civilNow();
    const up = (fr.upcoming || []).filter((u) => new Date(u.end) > now).slice(0, 6)
      .map((u) => `• ${fmtMonthYear(u.start)} – ${fmtMonthYear(u.end)}: ${u.label} (${u.md}${u.ad ? `/${u.ad}` : ""})${u.mood === "caution" ? " — கவனம்" : ""}`);
    sec("◆ வரும் முக்கிய காலங்கள்", up);
    const rl = fr.reading.map((r) => {
      const nx = r.next ? ` — ${r.mood === "caution" ? "கவனக் காலம்" : "சாதக காலம்"} ${fmtMonthYear(r.next.start)} – ${fmtMonthYear(r.next.end)}` : "";
      return `• ${r.label}: ${cleanTxt(stripMarks(r.verdict))}${nx}`;
    });
    sec("◆ பிரிவு வாரியாக", rl);
    if (fr.doshas && fr.doshas.length) sec("◆ தோஷம்", fr.doshas.map((d) => `• ${d.name} (${d.status})`));
    if (Array.isArray(extras.psychLines) && extras.psychLines.length) sec("◆ உங்கள் இயல்பு", extras.psychLines.map((l) => `• ${l}`));
    lines.push("ஒவ்வொரு பிரிவின் காரணிகள், முரண்பாடுகள், நுண்-காலங்கள்: ஜாதகம் → கருவிகள் → ஒருங்கிணைந்த பலன். எந்தப் பிரிவு பற்றியும் தனியே கேளுங்கள்.");
    return { category: cat, label: "முழு வாழ்க்கைப் பலன்", answer: lines.join("\n\n") };
  }

  // ── தொடக்கம் — ஜோதிடர் வரவேற்பு ──
  lines.push(`${greet}உங்கள் லக்னம் ${h.lagnaName}${navLagnaOf(h) ? ` (நவாம்ச லக்னம் ${navLagnaOf(h)})` : ""}, சந்திர ராசி ${h.moonRashi}, நட்சத்திரம் ${h.nakshatra}. ${topic.label} பற்றி:`);

  const ka = extras.keyAreas ? extras.keyAreas[cat] : null;

  // ── யோகங்கள் (14) / தோஷங்கள் (15) — engine கண்டறிந்தவை அப்படியே; விதி விளக்கம் இல்லை ──
  if (cat === "yogas") {
    const all = [...(extras.classicalYogas || []), ...(extras.mahapurusha || [])];
    const yl = all.filter((y) => y.type !== "dosha").map((y) => { const dsc = y.desc || y.effect; return `• ${stripMarks(y.name)}${dsc ? ` — ${stripMarks(dsc).replace(/\s*↔\s*/g, " – ")}` : ""}`; });
    const dl = all.filter((y) => y.type === "dosha").map((y) => `• ${stripMarks(y.name)}${y.desc ? ` — ${stripMarks(y.desc).replace(/\s*↔\s*/g, " – ")}` : ""}`);
    sec("◆ உங்கள் ஜாதகத்தில் உள்ள யோகங்கள்", yl.length ? yl : ["தனிப்பட்ட பெயரிடப்பட்ட யோகம் இல்லை — அதிபதிகளின் பலமே பலனைத் தீர்மானிக்கும்."]);
    sec("◆ கவனம் தேவை அமைப்புகள்", dl);
    if (md) sec("◆ நடப்பு தசை", [dashaNowLine(dashaData), "தசை/புக்தி அதிபதி தொடர்புடைய யோகம் இக்காலத்தில் வெளிப்படும்."]);
    lines.push("ஒவ்வொரு யோகத்தின் முழு அமைப்பு: ஜாதகம் → கருவிகள் → யோகங்கள்.");
    return { category: cat, label: topic.label, answer: kindText(lines.join("\n\n")) };
  }
  if (cat === "doshas") {
    const dl = [];
    const cv = extras.chevvai;
    if (cv && cv.present) dl.push(cv.cancelled ? `• செவ்வாய் தோஷம்: உண்டு, ஆனால் நிவர்த்தி — ${stripMarks(cv.cancelReason || "")}` : `• செவ்வாய் தோஷம்: ${cv.severityText || "உள்ளது"}${cv.marsHouseFromLagna ? ` (செவ்வாய் ${cv.marsHouseFromLagna}-ஆம் வீட்டில்)` : ""} — பொருத்தத்தில் சமன் பார்க்கவும்.`);
    else dl.push("• செவ்வாய் தோஷம்: இல்லை.");
    const ks = extras.kalaSarpa;
    dl.push(ks && ks.present ? `• கால சர்ப்பம்: ${ks.type || (ks.partial ? "உள்ளது (பகுதி)" : "உள்ளது")}.` : "• கால சர்ப்பம்: இல்லை.");
    const ss = extras.sadeSati;
    if (ss) dl.push(ss.active ? (ss.isEzharai ? `• ஏழரைச் சனி: ${ss.phase}${ss.stage ? ` — ${ss.stage}` : ""}. ${stripMarks(ss.desc || "")}` : `• ${ss.phase}: ${stripMarks(ss.desc || "")}`) : "• ஏழரைச் சனி: இப்போது இல்லை.");
    // (2026-12-02) engine கண்டறிந்த மற்ற தோஷ அமைப்புகள் (யோகப் பட்டியலின் type "dosha") + குடும்பப் பிரிவின் பித்ரு குறியீடு
    const allY = [...(extras.classicalYogas || []), ...(extras.mahapurusha || [])];
    for (const y of allY.filter((y) => y.type === "dosha")) dl.push(`• ${stripMarks(y.name)}${y.desc ? ` — ${stripMarks(y.desc).replace(/\s*↔\s*/g, " – ")}` : ""}`);
    const fam = extras.keyAreas && extras.keyAreas.family;
    const pitru = fam && (fam.factors || []).find((f) => f && /பித்ரு/.test(f.text || ""));
    if (pitru) dl.push(`• ${stripMarks(pitru.text)}`);
    sec("◆ தோஷ நிலை", dl);
    if (md) sec("◆ நடப்பு தசை", [dashaNowLine(dashaData)]);
    const pr = planRemedyLines(cat, topic, extras, lagnaIdx, 3);
    const rem = [...pr.lines];
    if (!extras.remedyPlan) {
      if (cv && cv.present && !cv.cancelled && cv.remedy) rem.push(`• ${stripMarks(cv.remedy)}`);
      if (ks && ks.present && ks.remedy) rem.push(`• ${stripMarks(ks.remedy)}`);
    }
    if (rem.length && !pr.none) rem.push("முழுத் திட்டம் (எது தேவை, எது தேவையில்லை): ஜாதகம் → பரிகாரம் பகுதி.");
    sec("◆ பரிகாரம்", rem);
    if (!rem.length) lines.push("இவற்றுக்குத் தனிப் பரிகாரம் தேவையில்லை. முழு விவரம்: ஜாதகம் → பலன்கள் → தோஷங்கள்.");
    return { category: cat, label: topic.label, answer: kindText(lines.join("\n\n")) };
  }

  let facts = [];
  if (ka) {
    // ── ஆழ் synthesizer உள்ள தலைப்பு (திருமணம்/ஆரோக்கியம்/தொழில்) ──
    sec("◆ மொத்த நிலை", [`${ka.verdict}${ka.summary ? ` — ${cleanTxt(ka.summary)}` : ""}`]);
    facts = (ka.factors || []).filter((f) => f && f.text).slice(0, 4)
      .map((f) => f.text);
    sec("◆ முக்கிய காரணிகள்", facts);
    if (ka.spouseProfile) {
      const sp = ka.spouseProfile;
      const traits = (sp.traits || []).slice(0, 3).map((t) => t.trait).filter(Boolean).join(", ");
      sec("◆ வாழ்க்கைத் துணை குறியீடு", [
        traits ? `இயல்பு: ${traits}.` : "",
        `${sp.direction ? `திசைக் குறியீடு: ${sp.direction}` : ""}${sp.distance ? ` • ${sp.distance}` : ""}`,
      ]);
    }
    if (ka.tridosha) {
      sec("◆ உடல் இயல்பு", [`${ka.tridosha.dominant} மிகுதி${ka.tridosha.close ? ` (இணை: ${ka.tridosha.close})` : ""} — பொதுவாகக் கவனிக்க வேண்டியவை: ${ka.tridosha.effects}`]);
    }
  } else {
    // ── keyAreas இல்லாத தலைப்பு — வீடு + அதிபதி + காரகன் + bhavaPhalam ──
    const chart = [];
    for (const hn of topic.houses) {
      const occ = inHouse(h, hn);
      const signIdx = houseSign(lagnaIdx, hn);
      const lord = RASHI_LORD[signIdx];
      const lordP = planet(h, lord);
      if (occ.length) {
        const tone = strengthNote(occ);
        chart.push(`${hn}ஆம் வீட்டில் (${RASHIS[signIdx]}) ${occ.map((p) => p.ta).join(", ")} — ${tone === "good" ? "சாதகமான அமைப்பு" : tone === "mixed" ? "சில சவால்களுடன் முன்னேற்றம்" : "கலவையான பலன்"}.`);
      } else {
        chart.push(`${hn}ஆம் வீடு (${RASHIS[signIdx]}) காலி — அதிபதி ${lord} முக்கியம்.`);
      }
      if (lordP) chart.push(`${hn}ஆம் அதிபதி ${lord} ${lordP.house}ஆம் வீட்டில் (${lordP.rashi}) — ${BENEFIC.has(lord) ? "நன்மை தரும்" : "முயற்சியால் சாதகமாக்கலாம்"}.`);
    }
    const kP = planet(h, topic.karaka);
    if (kP) chart.push(`காரகன் ${topic.karaka} ${kP.house}ஆம் வீட்டில் (${kP.rashi})${kP.isRetrograde ? ", வக்கிரம்" : ""} — இதன் தசை/பெயர்ச்சி காலங்களில் முக்கிய நிகழ்வுகள்.`);
    sec("◆ ஜாதக அமைப்பு", chart);

    const bp = extras.bhavaPhalam;
    if (bp) {
      const bl = [];
      for (const hn of topic.houses) {
        const hr = houseReadingFor(bp, hn);
        if (!hr) continue;
        for (const o of (hr.occupants || []).slice(0, 2)) bl.push(`${o.planet}${o.condition ? ` (${o.condition})` : ""}: ${o.effect}`);
      }
      sec("◆ விரிவான பலன்", bl);
    }
  }

  // ── எப்போது — நிகழ்வு காலக்கணிப்பு (தசா × கோசாரம் × வாக்குறுதி) ──
  const timing = [];
  if (md) timing.push(dashaNowLine(dashaData));
  const tlMain = timingLines(et, isCaution);
  timing.push(...tlMain);
  // குடும்பம் / சுயம் / ஆன்மீகம் — நிகழ்வுக் காலம் இல்லை: ஒருங்கிணைந்த பலனின் தசை/புக்தி தொடர்பே காலத்தைக் காட்டும் (2026-12-02)
  // முக்கிய காரணிகளில் "நடப்பு தசை X — …" (life-areas) ஏற்கனவே இருந்தால் அதே தசை வரி இங்கே மீண்டும் வராது (ஆடிட் 2026-12-04)
  const factMd = new Set(facts.map((f) => (/நடப்பு தசை (\S+)/.exec(String(f.text || f)) || [])[1]).filter(Boolean));
  if (!tlMain.length && extras.timingAvailable === false) timing.push(...dashaRelationLines(extras.integrated, factMd));
  // ◆ ஆதரவு / கவனம் — ஒருங்கிணைந்த பலன் (worker/src/integrate.js, Mode 1): இதே பிரிவின் வீடு / அதிபதி /
  // காரகன் / தசை / கோசார உண்மைகள் (±1), முரண்பாடு இருந்தால் அதன் தீர்வு ஒரு வரி. மேலே உள்ள பகுதிகள் மாறவில்லை;
  // AI நடை (engineFindings வழியே) இதையும் பயன்படுத்தும். விளக்க வரிகள் இல்லை — உண்மைகள் மட்டும்.
  const ig = extras.integrated;
  if (ig && Array.isArray(ig.supporting) && Array.isArray(ig.challenging)) {
    // 2026-12-01: "முக்கிய காரணிகள்"-இல் ஏற்கனவே உள்ள (அதே கிரகம் + அதே வீடு) வரிகள் மீண்டும் வராது; முறை விளக்க வரிகள் (முரண்பாடு/தீர்வு) இல்லை;
    // சர்வாஷ்டகவர்க்க எண்கள் → எளிய சொல்.
    const PL9 = ["சூரியன்","சந்திரன்","செவ்வாய்","புதன்","குரு","சுக்கிரன்","சனி","ராகு","கேது"];
    const norm = (t) => String(t).replace(/[\s()•:—–-]/g, "");
    const parse = (t) => ({ n: norm(t), pl: PL9.filter((x) => String(t).includes(x)), hs: [...String(t).matchAll(/(\d{1,2})\s*-?ஆம்/g)].map((m) => m[1]), ds: /நடப்பு[^\n]*(தசை|புக்தி)/.test(String(t)) });
    const seen = [...facts.map(parse), ...timing.map(parse)];
    const isDup = (c) => seen.some((f) => f.n === c.n || (c.ds && f.ds && c.pl.length && c.pl.join() === f.pl.join()) || (c.pl.length && c.pl.every((x) => f.pl.includes(x)) && (c.hs.length ? c.hs.some((h) => f.hs.includes(h)) : !f.hs.length)));
    const plain = (t) => String(t).replace(/(\d{1,2})-ஆம் வீடு \(([^)]+)\) சர்வாஷ்டகவர்க்கம் \d+ பிந்து \(குறைவு\)/, "$1-ஆம் வீட்டுக்கு ($2) அஷ்டகவர்க்க வலு குறைவு")
      .replace(/(\d{1,2})-ஆம் வீடு \(([^)]+)\) சர்வாஷ்டகவர்க்கம் \d+ பிந்து/, "$1-ஆம் வீட்டுக்கு ($2) அஷ்டகவர்க்க வலு")
      .replace(/ வலு \d+%/, " பலம்").replace(/\s*\(\d+(?:\.\d+)?\/10\)/, "");
    const take = (arr) => { const out = []; for (const f of arr) { const c = parse(f.text); if (isDup(c)) continue; seen.push(c); out.push(`• ${plain(f.text)}`); if (out.length >= 3) break; } return out; };
    const pro = take(ig.supporting), con = take(ig.challenging);
    const sup = [];
    if (pro.length) sup.push(`சாதகம்:\n${pro.join("\n")}`);
    if (con.length) sup.push(`கவனம்:\n${con.join("\n")}`);
    sec("◆ மேலும் சாதகம் / கவனம்", sup);
  }
  // ── உங்கள் இயல்பு & அணுகுமுறை (psychology.js personalityForNeed — கட்டம் 2, 2026-12-04): பிரிவு வாரியான 2–3 வரி; தொடர் கேள்வியில் மீண்டும் இல்லை ──
  if (!extras.followUp && Array.isArray(extras.psychLines) && extras.psychLines.length) {
    // "X வலு — …" வரி: முக்கிய காரணிகளில் ஏற்கனவே "X பலம்/வலு" இருந்தால் மீண்டும் வேண்டாம் (ஆடிட் 2026-12-04)
    const factTxt = facts.map((f) => String(f.text || f)).join("\n");
    const pl = extras.psychLines.filter((l) => { const m = /^(\S+) வலு —/.exec(l); return !(m && new RegExp(`${m[1]}\\s*(பலம்|வலு)`).test(factTxt)); });
    if (pl.length) sec("◆ உங்கள் இயல்பு & அணுகுமுறை", pl.map((l) => `• ${l}`));
  }
  sec(isCaution ? "◆ கவனம் தேவை காலம்" : "◆ எப்போது", timing);
  // பிரிவு + காலச் சொல் ("இந்த மாதம் வேலை கிடைக்குமா?", "நாளை பயணம் செய்யலாமா?") — அக்காலத்தின் கோசாரம் இப்பிரிவின் கிரகங்களுக்கு
  if (extras.period) sec(`◆ ${extras.period.label}`, periodSectionFor(extras.period, cat, lagnaIdx));

  // ── கவனிக்க வேண்டியவை — தோஷம்/ஏழரைச் சனி/கால சர்ப்பம்/சந்ததி (ஒரே இடத்தில்) ──
  const caution = [];
  if (cat === "marriage" && extras.chevvai && extras.chevvai.present) {
    caution.push(extras.chevvai.cancelled
      ? `செவ்வாய் தோஷம் உண்டு, ஆனால் நிவர்த்தி (${extras.chevvai.cancelReason}) — அதிக கவலை வேண்டாம்.`
      : `செவ்வாய் தோஷம் உண்டு (${extras.chevvai.severityText || ""}) — பொருத்தத்தில் கவனம்; பரிகாரம் உதவும்.`);
  }
  if (cat === "health" && extras.sadeSati) {
    caution.push(extras.sadeSati.active
      ? `${extras.sadeSati.isEzharai ? "ஏழரைச் சனி" : "சனியின் கவனக் காலம்"} நடைபெறுகிறது (${extras.sadeSati.phase}) — உடல்/மன நலனில் கவனம்; ஓய்வு, யோகா உதவும்.`
      : "ஏழரைச் சனி இப்போது இல்லை — சனியின் கடுமை இல்லை.");
  }
  if (extras.kalaSarpa && extras.kalaSarpa.present && (cat === "marriage" || cat === "children" || cat === "career")) {
    caution.push(`கால சர்ப்ப அமைப்பு (${extras.kalaSarpa.type}) — சில காலதாமதம் சாத்தியம்.`);
  }
  sec("◆ கவனிக்க வேண்டியவை", caution);

  // ── யோகம் (தொழில்/பணம்) ──
  if (cat === "career" || cat === "wealth") {
    const topYoga = (extras.mahapurusha || [])[0] || (extras.classicalYogas || []).filter((y) => y.type !== "dosha")[0];
    if (topYoga && topYoga.name) sec("◆ யோகம்", [`${topYoga.name} உள்ளது — ${cat === "career" ? "தொழில்/பதவி" : "செல்வ"} வளர்ச்சிக்கு வலு சேர்க்கும்.`]);
  }

  // ── பரிகாரம் ──
  const pr = planRemedyLines(cat, topic, extras, lagnaIdx, 2);
  const rem = [...pr.lines];
  if (!extras.remedyPlan && extras.kalaSarpa && extras.kalaSarpa.present && extras.kalaSarpa.remedy && (cat === "marriage" || cat === "children" || cat === "career")) {
    rem.push(`• கால சர்ப்பம்: ${extras.kalaSarpa.remedy}`);
  }
  if (rem.length && !pr.none) rem.push("முழுத் திட்டம் (எது தேவை, எது தேவையில்லை, ரத்தினம்): ஜாதகம் → பரிகாரம் பகுதி.");
  sec("◆ பரிகாரம்", rem);

  // ── நிறைவு — பயன் தரும் ஒரு வரி (அரட்டை முடிவு / சின்னம் இல்லை) ──
  lines.push("மேலும் தெரிந்துகொள்ள வேறு கேள்வி கேளுங்கள்.");

  return {
    category: cat,
    label: topic.label,
    answer: kindText(lines.join("\n\n")),
  };
}
