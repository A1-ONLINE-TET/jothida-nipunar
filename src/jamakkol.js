// ═══════════════════════════════════════════════════════════════════
// ஜாமக்கோள் ஆருடம் (JAMAKKOL ARUDAM) — தனி engine, server-only (worker/src/compute.js வழியே மட்டும்).
// ஆதாரம்: தமிழ் நூல் "ஜாமக்கோள் ஆருடம்" (archive.org OCR; விதித் தொகுப்பு scratchpad jamakkol/rules.md,
// பாடம்/வரி எண்களுடன்). நூலின் worked examples golden ஆக scripts/test-jamakkol.mjs-இல்.
// இங்கே புதிய ஜோதிட விதி இல்லை — நூலின் விதிகளின் இணைப்பு மட்டும்; சந்தேக இடங்கள் "⚠" comment-இல்.
//
// முக்கியக் கருத்துகள்:
//   ஜாமம்      — பகல் 8 (06:00–18:00), இரவு 8 (18:00–06:00), ஒவ்வொன்றும் 1½ மணி (பாடம் 1–2: நூல் கடிகார நேரத்தையே பயன்படுத்துகிறது).
//   ஜாமக்கோள்  — கதிர் சேய் பொன் மால் புகர் மந்தன் மதி பாம்பு (சூரியன் செவ்வாய் குரு புதன் சுக்கிரன் சனி சந்திரன் ராகு) என்ற
//                 மாறாத வரிசை; கிழமை அதிபதி முதல் ஜாமத்தில் மீனத்தில்; மற்றவை மீனம்→மகரம்→தனுசு→துலாம்→கன்னி→கடகம்→மிதுனம்→மேஷம்
//                 (சர+உபய ராசிகள் மட்டும்); அடுத்த ஜாமத்தில் எல்லாம் ஒரு படி நகரும். = வெளிக்கட்டம்.
//   உள்கட்டம்  — அந்நேரத்தின் உண்மைக் கோள்கள் (engine.js generateHoroscope).
//   உதயம்     — சூரிய உதயத்திலிருந்து (பகல்) / அஸ்தமனத்திலிருந்து (இரவு) மாத ராசி தொடங்கி, ஒரு ராசிக்கு L = பகல்/12 (இரவு/12),
//                 மாத ராசியின் முடிவு = தொடக்கம் + L − 2 நிமி × தமிழ்த் தேதி (பாடம் 3–4).
//   ஆருடம்    — கேட்பவர் அமர்ந்த/நின்ற திசையின் ராசி (ஜோதிடர் தருவது — உள்ளீடு).
//   சூரிய வீதி — தமிழ் மாதத்தால் மேஷம்/ரிஷபம்/மிதுனம் (பாடம் 5).  கவிப்பு — ஆருடம்→வீதி எண்ணிக்கையை உதயத்திலிருந்து எண்ணிய ராசி.
// ═══════════════════════════════════════════════════════════════════
import { generateHoroscope, calcSunriseSunset, RASHIS, NAKSHATRAS } from "./engine.js";

export const JK_ORDER = ["சூரியன்", "செவ்வாய்", "குரு", "புதன்", "சுக்கிரன்", "சனி", "சந்திரன்", "ராகு"];
export const JK_OLD_NAME = { சூரியன்: "கதிர்", செவ்வாய்: "சேய்", குரு: "பொன்", புதன்: "மால்", சுக்கிரன்: "புகர்", சனி: "மந்தன்", சந்திரன்: "மதி", ராகு: "பாம்பு" };
// ஜாமக்கோள் நகரும் ராசி வட்டம் (அபசவ்யம்): மீனம் மகரம் தனுசு துலாம் கன்னி கடகம் மிதுனம் மேஷம்
const JK_CYCLE = [11, 9, 8, 6, 5, 3, 2, 0];
const WEEKDAY_LORD = ["சூரியன்", "சந்திரன்", "செவ்வாய்", "புதன்", "குரு", "சுக்கிரன்", "சனி"]; // JS getDay 0=ஞாயிறு
const WEEKDAY_TA = ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"];
const TAMIL_MONTHS = ["சித்திரை", "வைகாசி", "ஆனி", "ஆடி", "ஆவணி", "புரட்டாசி", "ஐப்பசி", "கார்த்திகை", "மார்கழி", "தை", "மாசி", "பங்குனி"];

// ── ராசி இயல்புகள் (பாடம் 6–9) ──
const CHARA = [0, 3, 6, 9], STHIRA = [1, 4, 7, 10], UBHAYA = [2, 5, 8, 11];
export const rasiType = (r) => CHARA.includes(r) ? "சர" : STHIRA.includes(r) ? "ஸ்திர" : "உபய";
const SIRODAYA = [2, 4, 5, 6, 7, 10];          // மிதுனம் சிம்மம் கன்னி துலாம் விருச்சிகம் கும்பம்
const PRISHTODAYA = [0, 1, 3, 8, 9];           // மேஷம் ரிஷபம் கடகம் தனுசு மகரம்; மீனம் (11) = உபயோதயம்
export const udayaKind = (r) => SIRODAYA.includes(r) ? "சிரோதயம்" : PRISHTODAYA.includes(r) ? "பிருஷ்டோதயம்" : "உபயோதயம்";
const PLANET_UDAYA = { புதன்: "சிரோதயம்", குரு: "சிரோதயம்", சுக்கிரன்: "சிரோதயம்", ராகு: "சிரோதயம்", சூரியன்: "பிருஷ்டோதயம்", செவ்வாய்: "பிருஷ்டோதயம்", சனி: "பிருஷ்டோதயம்", சந்திரன்: "உபயோதயம்", கேது: "உபயோதயம்" };
// ராசிக் கதிர்கள் — நூலின் அச்சு அட்டவணை (PDF படம்: பாடம் 6 பக்கம் 19–20, பாடம் 48 பக்கம் 116, பின்னிணைப்பு — மூன்றிலும் ஒன்றே; 2026-12-03 OCR திருத்தம்):
// மேஷம் 7 · ரிஷபம் 8 · மிதுனம் 5 · கடகம் 3 · சிம்மம் 7 · கன்னி 11 · துலாம் 2 · விருச்சிகம் 4 · தனுசு 6 · மகரம் 8 · கும்பம் 8 · மீனம் 27
// (பாடம் 49 உதாரணத்தின் "மகரத்தின் கதிர் 4; 7×4=28" நூலின் சொந்த முரண்; அட்டவணையே பின்பற்றப்பட்டது. பாடம் 48 உதாரணம் "கடகத்திற்கு கதிர் 3, செவ்வாய்க்கு 7" அட்டவணையுடன் ஒத்தது.)
export const RASI_RAYS = [7, 8, 5, 3, 7, 11, 2, 4, 6, 8, 8, 27];
// கோள் கதிர்கள் (பாடம் 7 பக்கம் 20 + பாடம் 48 — PDF படத்தில் சரிபார்த்தது: சூரியன் 5 சந்திரன் 21 செவ்வாய் 7 புதன் 9 குரு 10 சுக்கிரன் 16 சனி 4 பாம்பு 4)
export const PLANET_RAYS = { சூரியன்: 5, சந்திரன்: 21, செவ்வாய்: 7, புதன்: 9, குரு: 10, சுக்கிரன்: 16, சனி: 4, ராகு: 4, கேது: 4 };
const RASI_LEGS = ["நாற்கால்", "நாற்கால்", "இருகால்", "பல்கால்", "நாற்கால்", "இருகால்", "இருகால்", "பல்கால்", "நாற்கால்", "பறவை", "இருகால்", "இருகால்"];
const RASI_DIR = ["கிழக்கு", "தெற்கு", "மேற்கு", "வடகிழக்கு", "தென்கிழக்கு", "தென்மேற்கு", "வடமேற்கு", "வடகிழக்கு", "தென்கிழக்கு", "தென்மேற்கு", "வடமேற்கு", "வடகிழக்கு"];
const RASI_COLOR = ["சிவப்பு", "வெள்ளை", "கருப்பு", "வெள்ளை", "சிவப்பு", "கருப்பு", "வெள்ளை", "பச்சை", "சிவப்பு", "கருப்பு", "பச்சை", "பச்சை"];
const RASI_PLACE = ["காடு", "வயல்", "ஊர்", "நீர்நிலை", "மலை", "ஊர்", "ஆற்றங்கரை", "கிணறு", "தோட்டம்", "அகழி", "கடற்கரை", "ஊற்று"];
const RASI_BODY = ["தலை", "முகம்", "தோள்", "மார்பு", "வயிறு", "இடுப்பு", "அடிவயிறு", "மறைவிடம்", "தொடை", "முழங்கால்", "கணுக்கால்", "பாதம்"];
const PLANET_DIR = { சூரியன்: "கிழக்கு", சுக்கிரன்: "தென்கிழக்கு", செவ்வாய்: "தெற்கு", ராகு: "தென்மேற்கு", சனி: "மேற்கு", சந்திரன்: "வடமேற்கு", புதன்: "வடக்கு", குரு: "வடகிழக்கு", கேது: "தென்மேற்கு" };
const PLANET_PLACE = { சூரியன்: "காடு", செவ்வாய்: "காடு", சனி: "காடு", சந்திரன்: "நீர்நிலை", சுக்கிரன்: "நீர்நிலை", புதன்: "ஊர்", குரு: "ஊர்", ராகு: "புதர்", கேது: "புதர்" };
const PLANET_GENDER = { சூரியன்: "ஆண்", செவ்வாய்: "ஆண்", குரு: "ஆண்", சந்திரன்: "பெண்", சுக்கிரன்: "பெண்", ராகு: "பெண்", புதன்: "அலி", சனி: "அலி", கேது: "அலி" };
// தூரம் காதம் (≈10 மைல்) — பாடம் 8, நூல் பக்கம் 25 (PDF படம் 2026-12-03): சூரியன்/புதன் 8 · சந்திரன் 1 (OCR "7" தவறு) · செவ்வாய் 7 · குரு 9 · சுக்கிரன் 16 · சனி 20 · ராகு 20+ (கேது = ராகு)
const PLANET_KAADHAM = { சூரியன்: 8, புதன்: 8, சந்திரன்: 1, செவ்வாய்: 7, குரு: 9, சுக்கிரன்: 16, சனி: 20, ராகு: 20, கேது: 20 };

// ── தாது–மூல–ஜீவன் (பாடம் 13, நூல் பக்கம் 40–41 — PDF படத்திலிருந்து 2026-12-03) ──
// தாது ராசி: மேஷம் கடகம் துலாம் மகரம் · மூல ராசி: ரிஷபம் சிம்மம் விருச்சிகம் கும்பம் · ஜீவ ராசி: மிதுனம் கன்னி தனுசு மீனம்
// தாதுக் கோள்: அங்காரகன் சனி பாம்பு (சூரியன் சந்திரன் ஆட்சியில் மட்டும் தாது; கன்னியில் புதன் தாது) · மூலக் கோள்: சூரியன் சந்திரன் சுக்கிரன் · ஜீவக் கோள்: புதன் வியாழன்
const RASI_DMJ = ["தாது", "மூலம்", "ஜீவன்", "தாது", "மூலம்", "ஜீவன்", "தாது", "மூலம்", "ஜீவன்", "தாது", "மூலம்", "ஜீவன்"];
function planetDMJ(p, rasiIdx) {
  if (p === "செவ்வாய்" || p === "சனி" || p === "ராகு" || p === "கேது") return "தாது";
  if (p === "சூரியன்") return rasiIdx === 4 ? "தாது" : "மூலம்";
  if (p === "சந்திரன்") return rasiIdx === 3 ? "தாது" : "மூலம்";
  if (p === "புதன்") return rasiIdx === 5 ? "தாது" : "ஜீவன்";
  if (p === "சுக்கிரன்") return "மூலம்";
  return "ஜீவன்"; // குரு
}
// "தாதுமூலங் கூடிற் சீவன்; தாதுவோடு சீவன் ஆகில் மூலம்; மூலமுஞ் சீவனும் கூடில் தாது; மூன்றும் உடனாகில் வலியது"
export function combineDMJ(list, strongest) {
  const set = [...new Set(list)];
  if (set.length === 1) return set[0];
  if (set.length === 3) return strongest || set[0];
  const all = ["தாது", "மூலம்", "ஜீவன்"];
  return all.find((k) => !set.includes(k));
}

// ── உச்சம் / ஆட்சி / நீசம் (வழக்கமானவை); ராகு/கேது உச்சம் விருச்சிகம், நீசம் ரிஷபம் — வீமேசரம் (தமிழ் நூல்) + தென்னிந்திய மரபு (madhivanan.in) + நூலின் உதாரணங்கள் (பாடம் 30, 43, 49) உறுதி (2026-12-04 இணையத் தேடல்) ──
const EXALT = { சூரியன்: 0, சந்திரன்: 1, செவ்வாய்: 9, புதன்: 5, குரு: 3, சுக்கிரன்: 11, சனி: 6, ராகு: 7, கேது: 7 };
const DEBIL = { சூரியன்: 6, சந்திரன்: 7, செவ்வாய்: 3, புதன்: 11, குரு: 9, சுக்கிரன்: 5, சனி: 0, ராகு: 1, கேது: 1 };
const OWN = { சூரியன்: [4], சந்திரன்: [3], செவ்வாய்: [0, 7], புதன்: [2, 5], குரு: [8, 11], சுக்கிரன்: [1, 6], சனி: [9, 10], ராகு: [], கேது: [] };
const MOOLA = { சூரியன்: 4, சந்திரன்: 1, செவ்வாய்: 0, புதன்: 5, குரு: 8, சுக்கிரன்: 6, சனி: 10, ராகு: 7, கேது: 7 };
// நட்பு/பகை (பாடம் 26 அட்டவணை — மூலத்திரிகோணத்திலிருந்து 3,5,7,8,12 நட்பு; 2,4,6,9,10,11 பகை; ஆட்சி/உச்ச/நீச ராசிகள் நீக்கி; சமம் இல்லை)
const FRIEND_H = [3, 5, 7, 8, 12], ENEMY_H = [2, 4, 6, 9, 10, 11];
export function dignity(p, r) {
  if (EXALT[p] === r) return "உச்சம்";
  if (DEBIL[p] === r) return "நீசம்";
  if (OWN[p].includes(r)) return "ஆட்சி";
  const h = ((r - MOOLA[p] + 12) % 12) + 1;
  if (FRIEND_H.includes(h)) return "நட்பு";
  if (ENEMY_H.includes(h)) return "பகை";
  return "ஆட்சி"; // h===1 = மூலத்திரிகோணம் (ஆட்சி/உச்சத்தில் அடங்கும்)
}
export const RASI_LORD = ["செவ்வாய்", "சுக்கிரன்", "புதன்", "சந்திரன்", "சூரியன்", "புதன்", "சுக்கிரன்", "செவ்வாய்", "குரு", "சனி", "சனி", "குரு"];
const BENEFICS = ["குரு", "சுக்கிரன்", "சந்திரன்", "புதன்"], MALEFICS = ["சூரியன்", "செவ்வாய்", "சனி", "ராகு", "கேது"];

// ── பலம் (பாடம் 20) ──
const DIGNITY_SCORE = { உச்சம்: 10, ஆட்சி: 2, நட்பு: 1, பகை: 0.5, நீசம்: 0.25 };
const RASI_TYPE_SCORE = { உபய: 3, ஸ்திர: 2, சர: 1 };
const PLANET_RANK = ["ராகு", "சூரியன்", "சந்திரன்", "சுக்கிரன்", "குரு", "சனி", "செவ்வாய்", "புதன்", "கேது"]; // வலிமை இறங்கு (கேது நூலில் இல்லை — கடைசி)
// ராசிப் பார்வை: உபய→7 முழு, ஸ்திர→9 அரை, சர→11 கால்
function rasiAspects(r) {
  const t = rasiType(r);
  return t === "உபய" ? { to: (r + 6) % 12, frac: 1 } : t === "ஸ்திர" ? { to: (r + 8) % 12, frac: 0.5 } : { to: (r + 10) % 12, frac: 0.25 };
}
// கோள் பார்வை (பாடம் 20, நூல் பக்கம் 62–63 — PDF படத்தில் சரிபார்த்தது): சூரி சந் புத சுக் 7 முழுமை; செவ் 4 (கால்), 7, 8 (1/8); குரு 5, 9 (கால்), 7;
// சனி 3 (கால்), 7, 10 (முக்கால்); பாம்பு 3, 11 (இரண்டும் கால் பங்கே), 7 — (முன்பு ராகு/கேது 3,7,10 என்று சனி போல வைத்திருந்தது; நூல் 3,11)
const PLANET_ASPECT_H = { சூரியன்: [7], சந்திரன்: [7], புதன்: [7], சுக்கிரன்: [7], செவ்வாய்: [4, 7, 8], குரு: [5, 7, 9], சனி: [3, 7, 10], ராகு: [3, 7, 11], கேது: [3, 7, 11] };
const ASPECT_FRAC = { செவ்வாய்: { 4: 0.25, 8: 0.125 }, குரு: { 5: 0.25, 9: 0.25 }, சனி: { 3: 0.25, 10: 0.75 }, ராகு: { 3: 0.25, 11: 0.25 }, கேது: { 3: 0.25, 11: 0.25 } };
function aspectsRasi(p, from, to) { return PLANET_ASPECT_H[p].includes(((to - from + 12) % 12) + 1); }
export function aspectFrac(p, h) { return h === 7 ? 1 : (ASPECT_FRAC[p] || {})[h] || 0; } // பார்வையின் பங்கு (7 = முழுமை)

// ── நஷ்ட அட்டவணை (பாடம் 16 வரி 2550–2562; உதயம் → ஆருடம் → நஷ்டம்?) — அட்டவணையே பின்பற்றப்பட்டது ⚠ (வரி 2541 வாக்கியம் எதிர்த் திசை) ──
const LOSS_TABLE = { "6-0": false, "0-6": true, "1-7": true, "7-1": false, "8-2": true, "2-8": false, "9-3": false, "3-9": true, "4-10": false, "10-4": true, "11-5": true, "5-11": false };

// ── வீடுகள் (பாடம் 22/44) ──
const HOUSE_MEANING = ["தன்னிலை", "குடும்பம் · பேச்சு · உணவு", "உடன்பிறப்பு · மறைவு", "தாய் · வீடு · நிலம் · வாகனம்", "புத்திரர் · காதல் · பூர்வ புண்ணியம்", "பகை · பிணி · கடன் · வேலை", "துணை · கூட்டாளி · எதிரி", "குலதெய்வம் · ஐயம் · மறைவு", "தந்தை · தர்மம் · அதிர்ஷ்டம்", "தொழில் · அரசு · ஆக்கம்", "லாபம்", "விரயம் · செலவு"];

// ── கேள்வி வகைகள் ──
export const JK_TOPICS = {
  general: "பொதுக் கேள்வி", work: "காரியம் கைகூடுமா", lost: "காணாமல் போன பொருள்", health: "நோய் தீருமா", case: "வழக்கு · பகை",
  travel: "பிரயாணம் · சென்றவர் திரும்புவது", money: "பணம் · லாபம்", marriage: "திருமணம்", job: "வேலை · தொழில்", education: "கல்வி",
  pregnancy: "கர்ப்பம்", danger: "கவனம் தேவையான காலமா", sports: "விளையாட்டு · போட்டி",
};
// ஆசிரியர் விலக்கியவை (பாடம் 12): திருடன் யார் என்று குற்றம் சாட்டுதல், கற்பு/ஒழுக்கம் — engine மறுக்கும்.
// "திருட்டுப் போன பொருள் கிடைக்குமா" போன்ற போன பொருள் கேள்விகள் மறுக்கப்படா (நூல் வரி 5841 — பதில் சொல்கிறது).
const REFUSE_RE = /திருடியவ|திருடினா|திருடின|திருடன|திருடி விட்ட|கள்வன|கள்வர|யார் (எடுத்த|திருடி)|எடுத்தவர் யார்|கற்பு|ஒழுக்கம|கள்ளக்காதல|கள்ள உறவு|கள்ளத் தொடர்பு|who (stole|took)|thief|chastity|affair|cheating on/iu;
// கேள்வி உரையிலிருந்து வகை ஊகம் (பொதுக் கேள்வி எனில் மட்டும்)
const TOPIC_RE = [
  ["pregnancy", /கர்ப்ப|கருவுற|கருத்தரி|குழந்தை பிறக்|pregnan|conceiv|गर्भ/iu],
  ["lost", /காணாமல்|தொலைந்|தொலைத்|போன பொருள|திருட்டுப் போன|திருடு போன|மீண்டும் கிடை|lost|missing|stolen|खो/iu],
  ["health", /நோய|பிணி|வியாதி|உடல்நல|ஆரோக்கிய|தீருமா|குணமா|சிகிச்ச|health|illness|disease|cure|रोग|बीमारी/iu],
  ["case", /வழக்க|கோர்ட்|நீதிமன்ற|பகை|எதிரி|சண்டை|court|case|enemy|lawsuit|मुकदमा|शत्रु/iu],
  ["travel", /பிரயாண|பயண|திரும்பி வரு|திரும்புவா|வெளிநாடு|சென்றவர்|travel|return|abroad|journey|यात्रा|विदेश/iu],
  ["marriage", /திருமண|கல்யாண|மண|marriage|wedding|marry|शादी|विवाह/iu],
  ["job", /வேலை|உத்தியோக|தொழில்|பதவி|வியாபார|job|work|business|career|promotion|नौकरी|व्यापार/iu],
  ["education", /கல்வி|படிப்பு|தேர்வு|பரீட்சை|படிக்க|exam|study|education|college|पढ़ाई|परीक्षा/iu],
  ["money", /பணம்|லாபம்|கடன்|வரவு|செலவு|சம்பளம்|money|profit|loan|salary|पैसा|लाभ|कर्ज/iu],
  ["sports", /விளையாட்டு|போட்டி|ஆட்டம்|அணி|வெல்லும்|வெல்வ|ஜெயி|கிரிக்கெட்|மேட்ச்|மேட்ச|கபடி|கால்பந்து|டென்னிஸ்|பந்தய|match|game|team|win|cricket|खेल|मैच|जीत/iu],
  ["danger", /ஆபத்து|கண்டம்|பாதுகாப்பா|கவனம்|danger|safe|risk|खतरा/iu],
  ["work", /கைகூடுமா|நடக்குமா|முடியுமா|வெற்றி|கிடைக்குமா|succeed|possible|होगा/iu],
];
export function topicFromQuestion(q) {
  const s = String(q || "");
  if (!s.trim()) return null;
  for (const [k, re] of TOPIC_RE) if (re.test(s)) return k;
  return null;
}

// ═══════════════════════════════════════════════════════════════════
// 1. ஜாமக்கோள் அமைவு
// ═══════════════════════════════════════════════════════════════════
export function jamamIndex(minutesOfDay /* 0..1439 கடிகாரம் */) {
  // பகல் 06:00–18:00 → 1..8; இரவு 18:00–06:00 → 9..16 (அன்றிரவு 18:00 = 9; மறுநாள் 00:00–06:00 = 13..16)
  const m = ((minutesOfDay % 1440) + 1440) % 1440;
  if (m >= 360 && m < 1080) return Math.floor((m - 360) / 90) + 1;
  const n = m >= 1080 ? m - 1080 : m + 360;
  return 9 + Math.floor(n / 90);
}
export function jamakkolPlacements(weekday /* 0=ஞாயிறு */, jamam /* 1..16 */) {
  const lordPos = JK_ORDER.indexOf(WEEKDAY_LORD[weekday]);
  const out = {};
  JK_ORDER.forEach((p, i) => { out[p] = JK_CYCLE[(((i - lordPos) + (jamam - 1)) % 8 + 8) % 8]; });
  return out;
}
export function checkJamakkol(pl) {
  // சரிபார்ப்பு: கதிர்↔புகர், சேய்↔மந்தன், பொன்↔மதி, மால்↔பாம்பு — எப்போதும் 7-ஆம் இடம்
  const pairs = [["சூரியன்", "சுக்கிரன்"], ["செவ்வாய்", "சனி"], ["குரு", "சந்திரன்"], ["புதன்", "ராகு"]];
  return pairs.every(([a, b]) => (pl[a] + 6) % 12 === pl[b]);
}

// ═══════════════════════════════════════════════════════════════════
// 2. உதயம் (பாடம் 3–4)
// ═══════════════════════════════════════════════════════════════════
const hm2min = (o) => o.h * 60 + o.m;
const pad = (n) => String(n).padStart(2, "0");
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtMin = (m) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };
const sunRashiAt = (iso, hhmm, lat, lon) => {
  const h = generateHoroscope(iso, hhmm, lat, lon, true);
  const s = h.placements.find((p) => p.ta === "சூரியன்");
  return { idx: Math.floor(s.fullLongExact / 30) % 12, long: s.fullLongExact };
};
// உதய நீளம் L (நிமிடம்): 30 வினாடிக்கு மேல் → அடுத்த நிமிடம், இல்லையேல் தள்ளு (பாடம் 3)
export const udayaLength = (spanMin) => { const l = spanMin / 12; const f = l - Math.floor(l); return f > 0.5 ? Math.ceil(l) : Math.floor(l); };

/** தமிழ்ச் சூரிய மாதம் + தேதி (சங்கராந்தி அஸ்தமனத்துக்கு முன் = அன்றே 1). civil date = அந்த நாள். */
export function tamilSolarDate(dateObj, lat, lon, tz) {
  const sunsetOf = (d) => calcSunriseSunset(d, lat, lon, tz).sunset.label;
  const rashiAtSunset = (d) => sunRashiAt(isoOf(d), sunsetOf(d), lat, lon).idx;
  let month = rashiAtSunset(dateObj);
  let day1 = new Date(dateObj.getTime());
  for (let back = 1; back <= 33; back++) {
    const prev = new Date(dateObj.getTime() - back * 86400000);
    if (rashiAtSunset(prev) !== month) break;
    day1 = prev;
  }
  const date = Math.round((dateObj - day1) / 86400000) + 1;
  return { monthIdx: month, month: TAMIL_MONTHS[month], date };
}

/**
 * உதய ராசி (பாடம் 3–4). t = கடிகார நிமிடம் (அன்றைய 00:00-இலிருந்து), sunrise/sunset = {h,m} அன்றைய; nextSunrise மறுநாள்.
 * tamilDate = அன்றைய தமிழ்த் தேதி (நாளின் சூரிய மாதம் monthIdx).
 * விதி: மாத ராசி முடிவு = தொடக்கம் + L − 2×தேதி (சங்கராந்தி நாள் பகல் → கழித்தல் இல்லை); பின் ராசி வரிசையில் L-க்கு ஒன்று.
 */
export function udayaRasi(t, { sunrise, sunset, nextSunrise, monthIdx, tamilDate }) {
  const sr = hm2min(sunrise), ss = hm2min(sunset), nsr = hm2min(nextSunrise) + 1440;
  let base, L, isDay, subtract;
  if (t >= sr && t < ss) { isDay = true; base = sr; L = udayaLength(ss - sr); subtract = tamilDate === 1 ? 0 : 2 * tamilDate; }
  else {
    isDay = false;
    const tt = t < sr ? t + 1440 : t; // நள்ளிரவுக்குப் பின் = முந்தைய நாளின் இரவு
    base = ss; L = udayaLength(nsr - ss); subtract = 2 * tamilDate;
    t = tt;
  }
  const firstEnd = Math.max(base + 1, base + L - subtract); // மாத இறுதி நாட்களில் முதல் ராசி முடிவு தொடக்கத்துக்கு முன் வராது
  const table = [];
  let start = base, end = firstEnd, r = monthIdx, found = null;
  for (let i = 0; i < 14; i++) {
    table.push({ rasi: r, start: fmtMin(start), end: fmtMin(end) });
    if (found === null && t >= start && t < end) {
      const span = end - start, frac = span > 0 ? (t - start) / span : 0;
      found = { rasi: r, frac, deg: frac * 30, navamsa: Math.min(8, Math.floor(frac * 9)), start: fmtMin(start), end: fmtMin(end) };
    }
    start = end; end = start + L; r = (r + 1) % 12;
  }
  if (!found) { found = { rasi: monthIdx, frac: 0, deg: 0, navamsa: 0, start: fmtMin(base), end: fmtMin(firstEnd) }; }
  return { ...found, isDay, L, table: table.slice(0, 13) };
}

// சூரிய வீதி (பாடம் 5): சித்திரை ரிஷபம் · வைகாசி–ஆவணி மேஷம் · புரட்டாசி ஐப்பசி ரிஷபம் · கார்த்திகை–மாசி மிதுனம் · பங்குனி ரிஷபம்
export const SURYA_VEETHI = [1, 0, 0, 0, 0, 1, 1, 2, 2, 2, 2, 1];
export const countFrom = (a, b) => ((b - a + 12) % 12) + 1;
export const kavippuOf = (udayam, arudam, veethi) => (udayam + countFrom(arudam, veethi) - 1) % 12;

// ═══════════════════════════════════════════════════════════════════
// 3. முழுக் கணக்கு
// ═══════════════════════════════════════════════════════════════════
/**
 * opts: { date:"YYYY-MM-DD", time:"HH:MM", lat, lon, tz (மணி, default 5.5), arudam (0–11, கட்டாயம்),
 *         topic (JK_TOPICS key), question (string, மறுப்புச் சோதனைக்கு), opponentArudam (விளையாட்டு: எதிரணி — இல்லையேல் 7),
 *         sunrise/sunset/nextSunrise ({h,m}), tamilDate — நூலின் பஞ்சாங்க மதிப்புகளைச் சோதனைக்குத் தர }
 */
export function computeJamakkol(opts) {
  const { date, time, lat = 13.0827, lon = 80.2707, tz = 5.5, question = "" } = opts;
  if (REFUSE_RE.test(question || "") || opts.topic === "theft" || opts.topic === "chastity") {
    return { refused: true, reason: "யார் எடுத்தார் என்று குற்றம் சாட்டும் கேள்விகளுக்கும், ஒழுக்கம் பற்றிய கேள்விகளுக்கும் ஜாமக்கோள் ஆருடம் சொல்லப்படுவதில்லை. போன பொருள் கிடைக்குமா என்று கேட்கலாம்." };
  }
  // வகை: கொடுத்தது; பொதுக் கேள்வி எனில் கேள்வி உரையிலிருந்து ஊகம்
  const givenTopic = JK_TOPICS[opts.topic] ? opts.topic : "general";
  const topic = givenTopic === "general" ? (topicFromQuestion(question) || "general") : givenTopic;
  if (!Number.isInteger(opts.arudam) || opts.arudam < 0 || opts.arudam > 11) throw new Error("arudam 0–11 தேவை");
  const arudam = opts.arudam;
  const [y, mo, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const t = hh * 60 + mm;
  const dateObj = new Date(y, mo - 1, d);
  const srs = calcSunriseSunset(dateObj, lat, lon, tz);
  const sunrise = opts.sunrise || srs.sunrise, sunset = opts.sunset || srs.sunset;
  // நள்ளிரவுக்குப் பின் (உதயத்துக்கு முன்) = முந்தைய நாளின் இரவு → அந்த நாளின் கிழமை/உதயம்/அஸ்தமனம்
  let dayObj = dateObj, tDay = t;
  if (t < hm2min(sunrise) && !opts.sunrise) { dayObj = new Date(dateObj.getTime() - 86400000); tDay = t + 1440; }
  // கிழமை/ஜாமக்கோள் = கடிகாரம் 06:00 வரை முந்தைய நாள் (நூல் வரி 7255–7260); உதயம் மட்டும் உண்மை உதயத்தால்
  const weekdayObj = t < 360 ? new Date(dateObj.getTime() - 86400000) : dateObj;
  const dSrs = dayObj === dateObj ? srs : calcSunriseSunset(dayObj, lat, lon, tz);
  const daySunrise = dayObj === dateObj ? sunrise : dSrs.sunrise, daySunset = dayObj === dateObj ? sunset : dSrs.sunset;
  const nextSunrise = opts.nextSunrise || calcSunriseSunset(new Date(dayObj.getTime() + 86400000), lat, lon, tz).sunrise;
  const weekday = weekdayObj.getDay();
  const isDay = tDay >= hm2min(daySunrise) && tDay < hm2min(daySunset);

  // தமிழ்த் தேதி (நாளின்); மாத ராசி = அன்றைய அஸ்தமனத்தின் சூரிய ராசி (சங்கராந்தி அஸ்தமனத்துக்கு முன் = அன்றே 1)
  const td = tamilSolarDate(dayObj, lat, lon, tz);
  if (Number.isInteger(opts.tamilDate)) td.date = opts.tamilDate; // சோதனை: நூலின் பஞ்சாங்கத் தேதி
  const ud = udayaRasi(tDay % 1440, { sunrise: daySunrise, sunset: daySunset, nextSunrise, monthIdx: td.monthIdx, tamilDate: td.date });
  const udayam = ud.rasi;

  // ஜாமம் + ஜாமக்கோள் (கடிகார நேரம் — நூலின் முறை)
  const jamam = jamamIndex(t);
  const outer = jamakkolPlacements(weekday, jamam);
  const jamamStart = jamam <= 8 ? 360 + (jamam - 1) * 90 : 1080 + (jamam - 9) * 90;

  // சூரிய வீதி = கேட்ட கணத்தின் சூரிய ராசி (சங்கராந்தி கணத்தில் மாறும்)
  const sunNow = sunRashiAt(date, `${pad(hh)}:${pad(mm)}`, lat, lon);
  const veethi = SURYA_VEETHI[sunNow.idx];
  const kavippu = kavippuOf(udayam, arudam, veethi);

  // உள்கட்டம்: அந்நேரத்தின் உண்மைக் கோள்கள்
  const h = generateHoroscope(date, `${pad(hh)}:${pad(mm)}`, lat, lon, false);
  const inner = h.placements.map((p) => ({ planet: p.ta, rasi: p.rashiIdx, deg: Math.round(p.degExact * 100) / 100, nak: p.nakshatraTa, pada: p.pada, retro: !!p.isRetrograde, dignity: dignity(p.ta, p.rashiIdx), house: countFrom(udayam, p.rashiIdx) }));
  const outerList = JK_ORDER.map((p) => ({ planet: p, oldName: JK_OLD_NAME[p], rasi: outer[p], dignity: dignity(p, outer[p]), house: countFrom(udayam, outer[p]) }));

  const ctx = { udayam, arudam, kavippu, veethi, inner, outer: outerList, topic, isDay, udayaDeg: ud.deg, sports: topic === "sports", opponent: topic === "sports" ? (Number.isInteger(opts.opponentArudam) ? opts.opponentArudam : (udayam + 6) % 12) : null };
  const strength = computeStrength(ctx); ctx.strength = strength;
  const special = computeSpecial(ctx); ctx.special = special;
  const verdict = computeVerdict(ctx, strength);
  const timing = computeTiming(ctx);
  const dmj = computeDMJ(ctx);

  return {
    refused: false, topic,
    when: { date, time, weekday: WEEKDAY_TA[weekday], weekdayLord: WEEKDAY_LORD[weekday], tamilMonth: td.month, tamilDate: td.date, sunrise: daySunrise.label, sunset: daySunset.label, isDay, L: ud.L },
    jamam: { index: jamam, part: jamam <= 8 ? "பகல்" : "இரவு", start: fmtMin(jamamStart), end: fmtMin(jamamStart + 90) },
    udayam: { rasi: udayam, name: RASHIS[udayam], deg: Math.round(ud.deg * 10) / 10, navamsa: ud.navamsa + 1, start: ud.start, end: ud.end, type: rasiType(udayam), udaya: udayaKind(udayam), lord: RASI_LORD[udayam], table: ud.table },
    arudam: { rasi: arudam, name: RASHIS[arudam], house: countFrom(udayam, arudam), type: rasiType(arudam), udaya: udayaKind(arudam), lord: RASI_LORD[arudam] },
    veethi: { rasi: veethi, name: RASHIS[veethi], month: TAMIL_MONTHS[sunNow.idx] },
    kavippu: { rasi: kavippu, name: RASHIS[kavippu], house: countFrom(udayam, kavippu), count: countFrom(arudam, veethi) },
    outer: outerList, inner, check: checkJamakkol(outer),
    attributes: attributesOf(udayam),
    dmj, strength, verdict, timing, special,
  };
}

function attributesOf(r) {
  return { type: rasiType(r), udaya: udayaKind(r), legs: RASI_LEGS[r], direction: RASI_DIR[r], color: RASI_COLOR[r], place: RASI_PLACE[r], body: RASI_BODY[r], gender: r % 2 === 0 ? "ஆண்" : "பெண்", rays: RASI_RAYS[r], dmj: RASI_DMJ[r] };
}

// ═══════════════════════════════════════════════════════════════════
// 4. பலம் (பாடம் 20): உதயம் > ஆருடம் > கவிப்பு; ராசி வகை + கோள் நிலை + பார்வை
// ═══════════════════════════════════════════════════════════════════
function planetsIn(ctx, rasi) {
  return { inner: ctx.inner.filter((p) => p.rasi === rasi), outer: ctx.outer.filter((p) => p.rasi === rasi) };
}
function aspectingPlanets(ctx, rasi) {
  const list = [];
  ctx.inner.forEach((p) => { if (p.rasi !== rasi && aspectsRasi(p.planet, p.rasi, rasi)) list.push({ ...p, where: "உள்" }); });
  ctx.outer.forEach((p) => { if (p.rasi !== rasi && aspectsRasi(p.planet, p.rasi, rasi)) list.push({ ...p, where: "வெளி" }); });
  return list;
}
const POINT_IN = { உதய: "உதயத்தில்", ஆருட: "ஆருடத்தில்", "கவிப்": "கவிப்பில்", எதிர்: "எதிரணியில்" };
const POINT_OBJ = { உதய: "உதயத்தை", ஆருட: "ஆருடத்தை", "கவிப்": "கவிப்பை", எதிர்: "எதிரணியை" };
function pointStrength(ctx, rasi, label) {
  let score = RASI_TYPE_SCORE[rasiType(rasi)];
  const lines = [];
  const { inner, outer } = planetsIn(ctx, rasi);
  [...inner.map((p) => ({ ...p, where: "உள்" })), ...outer.map((p) => ({ ...p, where: "வெளி" }))].forEach((p) => {
    let s = DIGNITY_SCORE[p.dignity] || 1;
    if (p.retro) { s = p.dignity === "உச்சம்" ? DIGNITY_SCORE["நீசம்"] : p.dignity === "நீசம்" ? DIGNITY_SCORE["உச்சம்"] : 0; } // வக்ரம் பலன் தராது; உச்ச வக்ரம் = நீச பலன், நீச வக்ரம் = உச்ச பலன் (வரி 3237)
    score += s;
    lines.push(`${POINT_IN[label] || label} ${p.planet} ${p.dignity}${p.retro ? " (வக்ரம்)" : ""} — ${p.where}கட்டம்`);
  });
  aspectingPlanets(ctx, rasi).forEach((p) => {
    const frac = (BENEFICS.includes(p.planet) ? 0.5 : -0.5) * aspectFrac(p.planet, countFrom(p.rasi, rasi)); // பார்வைப் பங்கு (பக்கம் 63)
    score += frac;
    lines.push(`${POINT_OBJ[label] || label} ${p.planet} ${p.dignity === "நீசம்" ? "நீச " : p.dignity === "உச்சம்" ? "உச்ச " : ""}பார்வை (${countFrom(p.rasi, rasi)}ஆம் இடத்திலிருந்து)`);
  });
  const ra = rasiAspects(rasi);
  return { rasi, name: RASHIS[rasi], score: Math.round(score * 100) / 100, lines, rasiAspect: { to: RASHIS[ra.to], frac: ra.frac } };
}
function computeStrength(ctx) {
  const u = pointStrength(ctx, ctx.udayam, "உதய"), a = pointStrength(ctx, ctx.arudam, "ஆருட"), k = pointStrength(ctx, ctx.kavippu, "கவிப்");
  const occupied = [...ctx.inner, ...ctx.outer];
  const strongest = occupied.map((p) => ({ p, w: (DIGNITY_SCORE[p.dignity] || 1) * (8 - PLANET_RANK.indexOf(p.planet)) / 8 })).sort((x, y) => y.w - x.w)[0];
  return { udayam: u, arudam: a, kavippu: k, strongestPlanet: strongest ? strongest.p.planet : null };
}

// ═══════════════════════════════════════════════════════════════════
// 5. தீர்ப்பு (பாடம் 16, 44, 45, 46)
// ═══════════════════════════════════════════════════════════════════
const ARUDA_HOUSE_RULE = {
  1: { tone: "good", text: "நஷ்டமான பொருள் கிட்டும்; பிணி தீரும்" },
  2: { tone: "care", text: "பகை வெல்லும்; முயற்சியில் தோல்வி" },
  3: { tone: "good", text: "சுபம்; சுபர் இருந்தால் மிக நன்மை" },
  4: { tone: "good", text: "நினைத்தது கைகூடும்" },
  5: { tone: "good", text: "நினைத்தது கைகூடும்; வழக்கில் வெற்றி; பகை நீங்கும்; சென்றவர் திரும்புவார்" },
  6: { tone: "care", text: "பகை வெல்லும்; காரியம் கைகூடாது" },
  7: { tone: "care", text: "கைப்பொருள் நஷ்டம்" },
  8: { tone: "care", text: "தோல்வி; நஷ்டம்" },
  9: { tone: "care", text: "காரியம் கைகூடாது" },
  10: { tone: "good", text: "ஆக்கம்; காரிய வெற்றி" },
  11: { tone: "good", text: "எல்லாம் நன்மை; லாபம்" },
  12: { tone: "care", text: "நஷ்டம்; பகை வெல்லும்" },
};
const TIME_OF_HOUSE = (h) => [3, 6, 9, 12].includes(h) ? "கடந்த காலம் சார்ந்தது" : [1, 4, 7, 10].includes(h) ? "வரும் காலம் சார்ந்தது" : "இப்போதைய காலம் சார்ந்தது";
// கோள் பலன் (பாடம் 16 வரி 2697–2713, பாடம் 46 வரி 6110–6130)
const PLANET_EFFECT = {
  குரு: { tone: "good", text: "பொருள் வரவு; சென்றவர் திரும்புவார்; பிணி தீரும்; பகை அடங்கும்" },
  சுக்கிரன்: { tone: "good", text: "புகழ்; பொருள்; எதிரியை வெல்வீர்; குடும்ப மகிழ்ச்சி" },
  சந்திரன்: { tone: "good", text: "நினைத்தது கைகூடும்; அயல் பொருள்; பண வரவு" },
  புதன்: { tone: "good", text: "பகை அடங்கும்; வழக்கில் வெற்றி" },
  சூரியன்: { tone: "care", text: "பொருள் நஷ்டம்; பிணி நீடிக்கும்" },
  செவ்வாய்: { tone: "care", text: "பொருள் நஷ்டம்; பிணி; உடல்நலக் கவனம்" },
  சனி: { tone: "care", text: "பொருள் நஷ்டம்; பிணி நீடிக்கும்; தாமதம்" },
  ராகு: { tone: "care", text: "பொருள் இழப்பு வாய்ப்பு; மறைமுகத் தடை — கவனம்" },
  கேது: { tone: "care", text: "குழப்பம்; தாமதம்" },
};
function computeVerdict(ctx, strength) {
  const { udayam, arudam, kavippu, topic } = ctx;
  const lines = [];
  let score = 0;
  const ah = countFrom(udayam, arudam), kh = countFrom(udayam, kavippu);
  const push = (tone, text, w = 1) => { lines.push({ tone, text }); score += tone === "good" ? w : tone === "care" ? -w : 0; };

  // 1) ஆருடம் உதயத்திலிருந்து எந்த வீடு
  const ar = ARUDA_HOUSE_RULE[ah];
  push(ar.tone, `ஆருடம் உதயத்திற்கு ${ah}ஆம் இடம் (${HOUSE_MEANING[ah - 1]}) — ${ar.text}`, 2);
  lines.push({ tone: "info", text: `கேள்வி ${TIME_OF_HOUSE(ah)}` });
  // 2) கவிப்பு
  if (kh === 1) push("care", "கவிப்பு உதயத்திலேயே — நஷ்டமான பொருள் கிட்டாது; பிணி தீரும்; முயற்சி பலிக்காது" + ([...planetsIn(ctx, udayam).inner, ...planetsIn(ctx, udayam).outer].some((p) => BENEFICS.includes(p.planet)) ? " (சுபர் இருப்பதால் சிறு நன்மை)" : ""), 1);
  else if (kh === 11) {
    // பாடம் 16 வரி 2687: கவிப்பு 11 → நஷ்டம்; சந்திர ராசிக்கு 11ஆம் இடமாக வந்தால் மட்டும் லாபம்
    const moonI = ctx.inner.find((p) => p.planet === "சந்திரன்");
    if (moonI && countFrom(moonI.rasi, kavippu) === 11) push("good", "கவிப்பு சந்திர ராசிக்கு 11ஆம் இடம் — லாபம்", 1);
    else push("care", "கவிப்பு 11ஆம் இடம் — நஷ்டம்; கைப்பொருளும் போகும்", 1);
  }
  else { const kr = ARUDA_HOUSE_RULE[kh]; push(kr.tone, `கவிப்பு ${kh}ஆம் இடம் — ${kr.text}`, 1); }
  // 3) ராசி வகை (பாடம் 45)
  const uk = udayaKind(udayam);
  if (uk === "சிரோதயம்") push("good", "சிரோதய ராசி உதயம் — காரியம் கைகூடும்", 1);
  else if (uk === "பிருஷ்டோதயம்") push("care", "பிருஷ்டோதய ராசி உதயம் — காரியம் கைகூடுவது கடினம்", 1);
  else push("neutral", "மீனம் உதயம் — முயற்சியால் கைகூடும்");
  const ut = rasiType(udayam);
  if (ut === "சர") lines.push({ tone: "info", text: "சர ராசி உதயம் — போன பொருள் கிட்டாது; பிணி தீரும்; பகை தீரும்; சமாதானம்" });
  else if (ut === "ஸ்திர") lines.push({ tone: "info", text: "ஸ்திர ராசி உதயம் — போன பொருள் கிட்டும்; பயமில்லை; நினைத்தது கைகூடும்; பிணி தீர தாமதம்" });
  else lines.push({ tone: "info", text: "உபய ராசி உதயம் — போன பொருள் கிட்டாது; பிரயாணம் தள்ளிப்போகும்; பிணி தீர தாமதம்; பகை அடங்காது" });
  // 4) நஷ்ட அட்டவணை
  const lk = LOSS_TABLE[`${udayam}-${arudam}`];
  if (lk === true) push("care", `${RASHIS[udayam]} உதயம் · ${RASHIS[arudam]} ஆருடம் — காரிய வெற்றி இல்லை (நஷ்டம்)`, 1);
  else if (lk === false) push("good", `${RASHIS[udayam]} உதயம் · ${RASHIS[arudam]} ஆருடம் — நஷ்டமில்லை; காரிய சித்தி`, 1);
  //     (நஷ்ட அட்டவணையின் 12 ஜோடியும் உதயத்துக்கு 7-ஆம் இட ஆருடமே; பொது மரபு "7ஆம் இடம் ஆருடமாக வரில் கைப்பொருள் நஷ்டம்" மேலே வீட்டு விதியில் (ah===7) ஏற்கனவே உள்ளது — அட்டவணை அதன் மேல் சுபம்/நஷ்டம் பிரிக்கிறது)
  // 5) உதயம்/ஆருடம்/கவிப்பில் உள்ள கோள்கள் (உள் + வெளி)
  const seen = new Set();
  [["உதயத்தில்", udayam, 1.5], ["ஆருடத்தில்", arudam, 1], ["கவிப்பில்", kavippu, 0.5]].forEach(([lab, r, w]) => {
    const { inner, outer } = planetsIn(ctx, r);
    [...inner.map((p) => ({ ...p, where: "உள்கட்டம்" })), ...outer.map((p) => ({ ...p, where: "வெளிக்கட்டம்" }))].forEach((p) => {
      const key = `${lab}-${p.planet}`; if (seen.has(key)) return; seen.add(key);
      const ef = PLANET_EFFECT[p.planet];
      // சுபர் பகை/நீச நிலையில் எனில் அதன் நல்ல பலன் பட்டியல் பொருந்தாது — நிலையின் பலன் மட்டும் (ஆடிட் 2026-12-04)
      const weakBen = ef.tone === "good" && (p.dignity === "நீசம்" || p.dignity === "பகை");
      let tone = ef.tone; const parts = weakBen ? [] : [ef.text];
      if (p.dignity === "நீசம்") { tone = "care"; parts.push("நீசம் — கைகூடுவது கடினம்"); }
      if (p.dignity === "பகை") { tone = "care"; parts.push("பகை நிலை — காரியத்தில் தடை, போன பொருள் கிட்டாது"); }
      if (p.dignity === "உச்சம்" && !p.retro) { parts.push("உச்சம் — பலன் விரைவு, உறுதி"); if (tone === "care") tone = "neutral"; }
      if (p.retro && p.where === "உள்கட்டம்") { parts.push("வக்ரம் — பலன் தராது"); tone = "neutral"; }
      const text = `${lab} ${p.planet} (${p.where}, ${p.dignity}${p.retro ? ", வக்ரம்" : ""}) — ${parts.join("; ")}`;
      push(tone, text, w);
    });
  });
  // 5அ) உதயம்/ஆருடத்தின் மீது பார்வை (பாடம் 16 வரி 2715–2725): சுபர் பார்வை நன்மை; பகை/நீசக் கோள் பார்வை பயம், தடை
  [["உதயத்தை", udayam, 0.75], ["ஆருடத்தை", arudam, 0.5], ["கவிப்பை", kavippu, 0.25]].forEach(([lab, r, w]) => {
    const asp = aspectingPlanets(ctx, r).filter((p) => !seen.has(`asp-${p.planet}`));
    const good = asp.filter((p) => p.dignity !== "நீசம்" && p.dignity !== "பகை" && (BENEFICS.includes(p.planet) || ["நட்பு", "ஆட்சி", "உச்சம்"].includes(p.dignity)));
    const bad = asp.filter((p) => p.dignity === "பகை" || p.dignity === "நீசம்");
    good.forEach((p) => seen.add(`asp-${p.planet}`)); bad.forEach((p) => seen.add(`asp-${p.planet}`));
    if (good.length) push("good", `${lab} ${[...new Set(good.map((p) => p.planet))].join(", ")} பார்வை — நன்மை; காரியம் முன்னேறும்`, w);
    if (bad.length) push("care", `${lab} ${[...new Set(bad.map((p) => p.planet))].join(", ")} ${bad[0].dignity} நிலையில் பார்வை — தடை, கவனம்`, w);
  });
  // 6) கேந்திரம் (1,4,7,10) சந்திரன்/குரு → பயமில்லை; பாபர் → தீது — ஆனால் 10/11-இல் சுபர் எனில் தீங்கில்லை
  const houseOf = (p) => countFrom(udayam, p.rasi);
  const all = [...ctx.inner, ...ctx.outer];
  const kendraBen = all.filter((p) => [1, 4, 7, 10].includes(houseOf(p)) && (p.planet === "சந்திரன்" || p.planet === "குரு"));
  const kendraMal = all.filter((p) => [1, 4, 7, 10].includes(houseOf(p)) && MALEFICS.includes(p.planet));
  const ben1011 = all.filter((p) => [10, 11].includes(houseOf(p)) && BENEFICS.includes(p.planet));
  if (kendraBen.length) push("good", `கேந்திரத்தில் ${[...new Set(kendraBen.map((p) => p.planet))].join(", ")} — பயமில்லை; நஷ்டமானது கிட்டும்`, 1);
  if (kendraMal.length) {
    if (ben1011.length) push("neutral", `கேந்திரத்தில் பாபர் (${[...new Set(kendraMal.map((p) => p.planet))].join(", ")}) இருந்தும் 10/11-இல் சுபர் — தீங்கில்லை`);
    else push("care", `கேந்திரத்தில் பாபர் ${[...new Set(kendraMal.map((p) => p.planet))].join(", ")} — தடை, கவனம்`, 1);
  }
  const ben911 = all.filter((p) => [9, 11].includes(houseOf(p)) && BENEFICS.includes(p.planet));
  if (ben911.length) push("good", `9/11-இல் சுபர் ${[...new Set(ben911.map((p) => p.planet))].join(", ")} — நினைத்தது கைகூடும்`, 1);
  // 7) காரிய சித்தி (பாடம் 10): உதயாதிபதி/10-ஆம் அதிபதி உதயத்தில் அல்லது 10-இல் அல்லது பரஸ்பர பார்வை
  const l1 = RASI_LORD[udayam], l10 = RASI_LORD[(udayam + 9) % 12];
  const posOf = (pl) => ctx.inner.find((p) => p.planet === pl);
  const p1 = posOf(l1), p10 = posOf(l10);
  if (p1 && p10) {
    const h1 = houseOf(p1), h10 = houseOf(p10), r10 = (udayam + 9) % 12;
    const a1L = aspectsRasi(l1, p1.rasi, udayam), a1T = aspectsRasi(l1, p1.rasi, r10), a10L = aspectsRasi(l10, p10.rasi, udayam), a10T = aspectsRasi(l10, p10.rasi, r10);
    const sees = (a, b) => aspectsRasi(a.planet, a.rasi, b.rasi);
    let why = null;
    if (h1 === 1 && h10 === 1) why = "இருவரும் உதயத்தில்";                       // 1
    else if (h1 === 10 && h10 === 10) why = "இருவரும் 10-இல்";                     // 2
    else if (a1L && a10T) why = "உதயாதிபதி உதயத்தையும் 10ஆம் அதிபதி 10-ஐயும் பார்க்க"; // 3
    else if (h10 === 1 && sees(p10, p1)) why = "10ஆம் அதிபதி உதயத்தில் நின்று உதயாதிபதியைப் பார்க்க"; // 4
    else if (h1 === 10 && sees(p1, p10)) why = "உதயாதிபதி 10-இல் நின்று 10ஆம் அதிபதியைப் பார்க்க";  // 5
    else if (a1T && a10L) why = "உதயாதிபதி 10-ஐயும் 10ஆம் அதிபதி உதயத்தையும் பார்க்க";  // 6
    else if (l1 !== l10 && sees(p1, p10) && sees(p10, p1)) why = "பரஸ்பர பார்வை";      // 7
    if (why) push("good", `உதயாதிபதி ${l1} · 10ஆம் அதிபதி ${l10} — ${why} — காரிய சித்தி`, 1.5);
  }
  // 8) விளையாட்டு: உதயம் = முதல் அணி, எதிரணி = 7 (அல்லது கொடுத்த ஆருடம்)
  let sports = null;
  if (ctx.sports) {
    const opp = ctx.opponent;
    const s1 = pointStrength(ctx, udayam, "உதய").score, s2 = pointStrength(ctx, opp, "எதிர்");
    const winner = s1 === s2.score ? "சமம்" : s1 > s2.score ? "முதல் அணி" : "எதிரணி";
    sports = { first: RASHIS[udayam], firstScore: s1, second: RASHIS[opp], secondScore: s2.score, winner };
  }
  // 9) பிரிவு வாரியான ஒரு வரி
  const tl = topicLineOf(ctx, ah, kh, uk, ut);
  const topicLine = tl.text;
  let tone = score >= 2 ? "good" : score <= -2 ? "care" : "neutral";
  // பிரிவு விதி (நூலின் நேரடி விதி) பொது மதிப்பீட்டுடன் முரண்படின் தீர்ப்புச் சொல் நடுநிலை — "கைகூடும்" + "தள்ளிப்போகும்" ஒன்றாக வராது (ஆடிட் 2026-12-04)
  if (tl.ok === true && tone === "care") tone = "neutral";
  if (tl.ok === false && tone === "good") tone = "neutral";
  const label = tone === "good" ? "காரியம் கைகூடும்" : tone === "care" ? "இப்போது கைகூடுவது கடினம்" : "முயற்சியால் கைகூடும்";
  return { tone, label, score: Math.round(score * 10) / 10, lines, topicLine, sports, timeOfQuestion: TIME_OF_HOUSE(ah) };
}
// → { text, ok }: ok = true (பிரிவு விதி சாதகம்) / false (தாமதம்/கடினம்) / null (நடுநிலை அல்லது தீர்ப்பில்லை); computeVerdict-இல் தீர்ப்புச் சொல்லுடன் முரண் தவிர்க்க
function topicLineOf(ctx, ah, kh, uk, ut) {
  const { udayam } = ctx;
  const R = (text, ok) => ({ text, ok: ok === null || ok === undefined ? null : !!ok }); // எண் (length) → boolean
  const all = [...ctx.inner, ...ctx.outer];
  const inUAK = (names) => all.filter((p) => names.includes(p.planet) && [ctx.udayam, ctx.arudam, ctx.kavippu].includes(p.rasi));
  switch (ctx.topic) {
    case "lost": {
      const found = (ut === "ஸ்திர" || ah === 1 || inUAK(["சந்திரன்", "குரு"]).length) && kh !== 1 && ut !== "உபய";
      const dir = RASI_DIR[ctx.arudam], place = RASI_PLACE[ctx.arudam];
      const strongest = ctx.strength?.strongestPlanet;
      const quick = found && all.some((p) => BENEFICS.includes(p.planet) && [ctx.udayam, ctx.arudam].includes(p.rasi)); // வரி 2544: உதய/ஆருடத்தில் சுபர் → விரைந்து
      return R(`${found ? (quick ? "பொருள் விரைவில் கிட்டும்" : "பொருள் கிட்டும்") : "பொருள் கிட்டுவது கடினம்"} · திசை ${dir} · இடம் ${place}${strongest ? ` · ${PLANET_PLACE[strongest]} போன்ற இடம்` : ""}`, found);
    }
    case "health": {
      // சர உதயம் → தீரும்; ஸ்திர உதயம் → தீர தாமதம் (வரி 5851–5853); உபயம் → மற்ற குறிகளால்
      const cured = ut === "சர" || (ut !== "ஸ்திர" && (ah === 1 || kh === 1 || inUAK(["குரு", "சந்திரன்", "சுக்கிரன்", "புதன்"]).length > inUAK(["சனி", "செவ்வாய்", "சூரியன்"]).length));
      return R(cured ? "பிணி தீரும்" : "பிணி தீர தாமதம் வரலாம்; கவனம்", cured);
    }
    case "case": {
      const win = [5, 10, 11, 3].includes(ah) || inUAK(["புதன்", "சுக்கிரன்"]).length;
      return R(win ? "வழக்கில் வெற்றி; பகை அடங்கும்" : "வழக்கு இழுபடும்; பகை அடங்க தாமதம்", win);
    }
    case "travel": {
      const ok = ut !== "உபய" && ![6, 8, 12].includes(ah);
      return R(ok ? (ah === 5 || inUAK(["குரு"]).length ? "சென்றவர் திரும்புவார்; பிரயாணம் நல்லது" : "பிரயாணம் ஆகும்") : "பிரயாணம் தள்ளிப்போகும்", ok);
    }
    case "money": { const ok = [11, 10, 4, 5].includes(ah) && kh !== 11; return R(ok ? "பண வரவு உண்டு" : "பண வரவு தாமதம்; செலவு கவனம்", ok); }
    case "pregnancy": return R(ctx.special?.pregnancy?.confirmed ? "கர்ப்பம் உறுதி" : "இப்போது கர்ப்பக் குறி இல்லை", null);
    case "marriage": { const g = [4, 5, 7, 10, 11].includes(ah); const s = g && inUAK(["சுக்கிரன்", "குரு", "சந்திரன்"]).length; return R(s ? "திருமணம் கைகூடும்" : g ? "திருமண முயற்சி முன்னேறும்" : "திருமணம் தாமதம்", s ? true : g ? null : false); }
    case "job": { const ok = [10, 11, 4].includes(ah) || inUAK(["குரு", "சூரியன்", "புதன்"]).some((p) => p.dignity === "உச்சம்" || p.dignity === "ஆட்சி"); return R(ok ? "வேலை · தொழில் கைகூடும்" : "வேலை முயற்சியில் தாமதம்", ok); }
    case "education": { const ok = ut !== "உபய" && [4, 5, 10, 11].includes(ah); return R(ok ? "கல்வி முழுமை பெறும்" : "கல்வியில் தாமதம் வரலாம்", ok); }
    case "danger": return R(ctx.special?.danger?.text || "", null);
    case "general": return R("", null);
    case "work": { const g = [1, 3, 4, 5, 10, 11].includes(ah) && kh !== 11; return R(g ? (uk === "சிரோதயம்" ? "காரியம் கைகூடும்" : "முயற்சியால் காரியம் கைகூடும்") : "காரியம் இப்போது கைகூடுவது கடினம்; பொறுமை", g ? true : false); }
    case "sports": return R("", null);
    default: return R("", null);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 6. காலம் (பாடம் 10–11, பின்னிணைப்பு)
// ═══════════════════════════════════════════════════════════════════
const PLANET_PERIOD = { சனி: "1 ஆண்டு", ராகு: "1 ஆண்டு", கேது: "1 ஆண்டு", சூரியன்: "6 மாதம்", புதன்: "2 மாதம்", குரு: "1 மாதம்", சுக்கிரன்: "15 நாள்", செவ்வாய்: "1 நாள்", சந்திரன்: "ஒரு முகூர்த்தம் (சில மணி)" };
export const MOON_DAYS_PER_RASI = 2.25;
const raysUnit = (dig) => dig === "உச்சம்" ? "நாழிகை" : dig === "ஆட்சி" ? "நாள்" : dig === "நட்பு" ? "மாதம்" : "ஆண்டு";
function computeTiming(ctx) {
  const methods = [];
  const moon = ctx.inner.find((p) => p.planet === "சந்திரன்");
  // (1) சந்திரன் ராசி → உதயம் எண்ணிக்கை: பாடம் 10 விதி 1 = நாள்; ஒரு ராசிக்கு 2¼ நாள் (MOON_DAYS_PER_RASI).
  //     மூன்று ஆதாரம் உறுதி (2026-12-04 இணையத் தேடல்): (அ) நூல் பின்னிணைப்பு "1 ராசிக்கு 2¼ நாள்"; (ஆ) பக்கியநாதன் வழிகாட்டி "சந்திரன் ஒரு ராசியில் ≈54 மணி" (=2.25); (இ) வானியல் 27.3÷12=2.28. பாடம் 11-இன் "8 ராசிக்கு 20 நாள்" (=2½) நூலின் உள்முரண் மட்டுமே.
  const n1 = countFrom(moon.rasi, ctx.udayam);
  const n1b = Math.round(n1 * MOON_DAYS_PER_RASI);
  methods.push({ method: "சந்திரன்–உதயம்", text: `சந்திர ராசியிலிருந்து உதயம் ${n1} — ${n1} முதல் ${n1b} நாள்` });
  // (2) சந்திர நட்சத்திரம் → உதய நட்சத்திரம் எண்ணிக்கை = நாள் (பாடம் 10 விதி 2)
  const udNak = Math.floor(((ctx.udayam * 30 + (ctx.udayaDeg || 0)) % 360) / (360 / 27));
  const moonNak = NAKSHATRAS.indexOf(moon.nak);
  const n2 = moonNak >= 0 ? ((udNak - moonNak + 27) % 27) + 1 : null;
  if (n2) methods.push({ method: "நட்சத்திரம்", text: `சந்திர நட்சத்திரத்திலிருந்து உதய நட்சத்திரம் ${n2} — ${n2} நாள்` });
  // (4) சந்திர நவாம்ச ராசி → உதயம் எண்ணிக்கை = நாள் (பாடம் 10 விதி 4)
  const moonNav = (moon.rasi * 9 + Math.floor((moon.deg % 30) / (30 / 9))) % 12;
  const n4 = countFrom(moonNav, ctx.udayam);
  methods.push({ method: "நவாம்சம்", text: `சந்திர நவாம்சத்திலிருந்து உதயம் ${n4} — ${n4} நாள்` });
  // (3) உதயத்தில்/ஆருடத்தில் உள்ள கோள் — கதிர் முறை (உச்சம் நாழிகை · ஆட்சி நாள் · நட்பு மாதம் · பகை/நீசம் ஆண்டு) — API `planets`; திரையில் ஒரே ஒரு "முழுமையாக நிறைவேற" வரி
  //     (2026-12-03 பயனர் நடைச் சோதனை: "விரைவில் 1 நாள்" + "21 மாதம் / 4 ஆண்டு / தொகை 231" ஒன்றாகக் காட்டியது குழப்பம் → முறை வரிகள் திரையில் இல்லை)
  const planets = [], seen = new Set();
  [ctx.udayam, ctx.arudam].forEach((r) => {
    const { inner, outer } = planetsIn(ctx, r);
    [...inner, ...outer].forEach((p) => {
      if (seen.has(p.planet)) return; seen.add(p.planet);
      planets.push({ planet: p.planet, dignity: p.dignity, text: `${p.planet} ${p.dignity} நிலை — சுமார் ${PLANET_RAYS[p.planet]} ${raysUnit(p.dignity)}` });
    });
  });
  // (4) உதய ராசிக் கதிர் × கோள் கதிர் — எண்ணிக்கை/தொகை மதிப்பீடு (API `count` மட்டும்; திரையில் இல்லை — அலகு இல்லாத எண்)
  const strongest = ctx.inner.filter((p) => [ctx.udayam, ctx.arudam, ctx.kavippu].includes(p.rasi)).sort((a, b) => (DIGNITY_SCORE[b.dignity] || 1) - (DIGNITY_SCORE[a.dignity] || 1))[0];
  const count = strongest ? PLANET_RAYS[strongest.planet] * RASI_RAYS[strongest.rasi] : null;
  const days = [n1, n1b, n2, n4].filter((x) => Number.isFinite(x) && x > 0);
  const lo = Math.min(...days), hi = Math.max(...days);
  const quick = hi <= 3 || (strongest && strongest.dignity === "உச்சம்" && lo <= 7);
  const summary = quick ? `விரைவில் — சுமார் ${Math.max(lo, 1)} நாளுக்குள்` : lo === hi ? `சுமார் ${lo} நாள்` : `சுமார் ${lo} முதல் ${hi} நாள்`;
  // திரை வரி: உதயத்தில் (இல்லையேல் ஆருடத்தில்) உள்ள வலுவான கோளின் கதிர் × நிலை = முழுப் பலன் நிறைவேறும் காலம் — ஒரே வரி
  const lead = [...planetsIn(ctx, ctx.udayam).inner, ...planetsIn(ctx, ctx.udayam).outer, ...planetsIn(ctx, ctx.arudam).inner, ...planetsIn(ctx, ctx.arudam).outer].sort((a, b) => (DIGNITY_SCORE[b.dignity] || 1) - (DIGNITY_SCORE[a.dignity] || 1))[0];
  const lines = lead ? [{ method: "கோள்", text: `முழுமையாக நிறைவேற — சுமார் ${PLANET_RAYS[lead.planet]} ${raysUnit(lead.dignity)}` }] : [];
  return { count, summary, lines, methods, planets };
}

// ═══════════════════════════════════════════════════════════════════
// 7. சிறப்பு: கண்டம் (பாடம் 44), கர்ப்பம் (பாடம் 29), நட்சத்திரம் (பாடம் 49), திசை/தூரம் (பாடம் 8–9)
// ═══════════════════════════════════════════════════════════════════
function computeSpecial(ctx) {
  const { udayam, arudam, kavippu } = ctx;
  const all = [...ctx.inner, ...ctx.outer];
  const houseOf = (p) => countFrom(udayam, p.rasi);
  // கண்டம்
  let grade = 0; const dl = [];
  const kh = countFrom(udayam, kavippu);
  // ஸ்திர ராசி உதயமாக வந்து அதுவே கவிப்பாகவும் வந்தால் (ஆருடம் = சூரிய வீதி) — பயம் இல்லை (பாடம் 44 வரி 5606–5626; மற்ற விளக்கங்கள் தவறு என்று நூல்)
  const selfCover = STHIRA.includes(udayam) && kavippu === udayam;
  if (selfCover) dl.push("ஸ்திர ராசி உதயமே கவிப்பு — பயம் இல்லை");
  if (kh === 3) { grade += 2; dl.push("கவிப்பு 3ஆம் இடம் — கவனம் தேவை"); }
  if (kh === 11) { grade += 3; dl.push("கவிப்பு 11ஆம் இடம் — அதிக கவனம் தேவை"); }
  const mal2710 = all.filter((p) => ["ராகு", "சனி", "சூரியன்", "செவ்வாய்"].includes(p.planet) && [2, 7, 10].includes(houseOf(p)));
  if (mal2710.length) { grade += 1; dl.push(`${[...new Set(mal2710.map((p) => p.planet))].join(", ")} 2/7/10-இல் — நான்கு நாள் கவனம்`); } // வரி 5702–5704
  const ben10 = all.filter((p) => ["குரு", "சுக்கிரன்"].includes(p.planet) && houseOf(p) === 10);
  if (ben10.length) { grade += 1; dl.push(`${ben10[0].planet} 10-இல் — ${PLANET_RAYS[ben10[0].planet]} நாள் கவனம்`); } // வரி 5782–5784
  if (selfCover) grade = 0;
  const grades = ["இல்லை", "சிறு கவனம்", "கவனம் தேவை", "அதிக கவனம் தேவை", "மிகுந்த கவனம் தேவை"];
  const gi = Math.min(4, grade);
  const danger = { grade: grades[gi], level: gi, text: gi === 0 ? "கவனம் தேவைப்படும் குறி இல்லை" : `${grades[gi]} — ${dl.join("; ")}`, lines: dl };
  // கர்ப்பம்: ராகு உதயத்தில் / ஆருடத்தில் / உதயத்திலிருந்து 4,5,9-இல்
  const rahus = all.filter((p) => p.planet === "ராகு");
  const preg = rahus.filter((p) => p.rasi === udayam || p.rasi === arudam || [4, 5, 9].includes(houseOf(p)));
  const pregnancy = { confirmed: preg.length > 0, text: preg.length ? `ராகு ${preg.map((p) => p.rasi === udayam ? "உதயத்தில்" : p.rasi === arudam ? "ஆருடத்தில்" : `${houseOf(p)}ஆம் இடத்தில்`).join(", ")} — கர்ப்பம் உறுதி` : "ராகு உதயம்/ஆருடம்/4/5/9-இல் இல்லை — கர்ப்பக் குறி இல்லை" };
  // நஷ்ட ஜாதக நட்சத்திரம் (பாடம் 49): (ஆருடம்→உதயம் ×2 + 2ஆம் வீடு→மேஷம் + ரிஷபம்→ஆருடம்) mod 27
  const n = (countFrom(arudam, udayam) * 2 + countFrom((udayam + 1) % 12, 0) + countFrom(1, arudam)) % 27;
  const nakshatra = NAKSHATRAS[n];
  // காணாமல் போனவை — திசை/இடம்/தூரம்
  const strongest = ctx.inner.filter((p) => [udayam, arudam, kavippu].includes(p.rasi)).sort((a, b) => (DIGNITY_SCORE[b.dignity] || 1) - (DIGNITY_SCORE[a.dignity] || 1))[0];
  const lost = { direction: RASI_DIR[arudam], place: RASI_PLACE[arudam], planetDirection: strongest ? PLANET_DIR[strongest.planet] : null, planetPlace: strongest ? PLANET_PLACE[strongest.planet] : null,
    distance: strongest ? (strongest.dignity === "நட்பு" ? "வீட்டுக்குள்ளே / அருகில்" : strongest.dignity === "ஆட்சி" ? "ஊருக்குள்" : strongest.dignity === "உச்சம்" ? "ஊர் எல்லையில்" : `தூரம் — சுமார் ${PLANET_KAADHAM[strongest.planet]} காதம்`) : null,
    person: strongest ? { gender: PLANET_GENDER[strongest.planet], color: RASI_COLOR[strongest.rasi], body: RASI_BODY[strongest.rasi] } : null };
  return { danger, pregnancy, nakshatra, lost };
}

// தாது–மூல–ஜீவன் (பாடம் 13 அட்டவணைகள், பக்கம் 41): "தாது ராசியில் தாதுக் கோள் நின்றால் / நோக்கினால் / கவிப்பு ஆனால் தாது" (மூலம், ஜீவனும் அப்படியே);
// கலந்தால் பாட்டின் விதி (தாது+மூலம் = ஜீவன் …) — அட்டவணை 1 (ஆருடம்/உதயம் · நோக்கும் கோள் · கவிப்பு ராசி → கண்ட முடிவு);
// அட்டவணை 2 (வலிது நோக்கில்) & 3 (அதிபதிக் கோள்நிலை): "மூலஜீவன்" போன்ற இரட்டைச் சொல் = கோள் வகை + கூட்டு வகை (`dmjCompound`);
// அட்டவணை 4: நோக்கும் கோள் நிற்கும் ராசி அதே வகை எனில் அந்த வகையே, மற்ற ராசியில் எனில் கூட்டு வகை.
const DMJ_STEM = { தாது: "தாது", மூலம்: "மூல", ஜீவன்: "ஜீவ" };
// நூலின் 6 வரிசையில் 5 இந்த விதிக்கு ஒத்தவை; "ஜீவ ராசியாய் மூலக்கோள் → மூலஜீவன்" என்ற ஆறாவது அச்சு வரிசை விதிப்படி "மூலதாது" ஆக வேண்டும் (அச்சுப் பிழை எனக் கொள்ளப்பட்டது)
export function dmjCompound(rasiKind, planetKind) { return rasiKind === planetKind ? rasiKind : DMJ_STEM[planetKind] + combineDMJ([rasiKind, planetKind]); }
function computeDMJ(ctx) {
  const r = ctx.udayam, U = RASI_DMJ[r], K = RASI_DMJ[ctx.kavippu];
  const types = [U], parts = [`உதயம் ${RASHIS[r]} — ${U} ராசி`];
  planetsIn(ctx, r).inner.forEach((p) => { const t = planetDMJ(p.planet, p.rasi); types.push(t); parts.push(`${p.planet} உதயத்தில் — ${t}`); }); // நின்றால்
  ctx.inner.filter((p) => p.rasi !== r && aspectsRasi(p.planet, p.rasi, r)).forEach((p) => { // நோக்கினால் — அட்டவணை 1 / 2 / 4
    const t = planetDMJ(p.planet, p.rasi), h = countFrom(p.rasi, r), strong = aspectFrac(p.planet, h) >= 1;
    types.push(t);
    parts.push(`${p.planet} பார்வை (${h}ஆம் இடத்திலிருந்து) — ${strong ? dmjCompound(U, t) : (RASI_DMJ[p.rasi] === t ? t : combineDMJ([U, t]))}`);
  });
  if (ctx.kavippu !== r) { types.push(K); parts.push(`கவிப்பு ${RASHIS[ctx.kavippu]} — ${K} ராசி`); } // கவிப்பு ஆனால்
  const lord = ctx.inner.find((p) => p.planet === RASI_LORD[r]); // அட்டவணை 3: அதிபதி நிற்கும் ராசி
  if (lord && lord.rasi !== r) { const L = planetDMJ(lord.planet, lord.rasi); types.push(L); parts.push(`அதிபதி ${lord.planet} ${RASHIS[lord.rasi]} ராசியில் — ${dmjCompound(RASI_DMJ[lord.rasi], L)}`); }
  const result = combineDMJ(types, U); // மூன்றும் உடனாகில் வலியது = உதய ராசியின் வகை
  const meaning = { தாது: "பொருள் · உலோகம் · நிலம் சார்ந்தது", மூலம்: "தாவரம் · மருந்து · உணவு சார்ந்தது", ஜீவன்: "உயிரினம் · மனிதர் சார்ந்தது" };
  return { result, meaning: meaning[result], parts };
}

export { attributesOf as jamakkolAttributes, TAMIL_MONTHS as JK_TAMIL_MONTHS };
