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
// ராசிக் கதிர்கள் (பாடம் 46 வரி 6304–6306 + பாடம் 48 வரி 7963–7966). ⚠ மகரம்/கும்பம்: பாடம் 46 OCR "2, 2", பாடம் 48 "89, 8" — பாடம் 48 (கடைசிப் பாடம்) பின்பற்றப்பட்டது.
export const RASI_RAYS = [7, 5, 5, 3, 7, 11, 2, 4, 6, 8, 8, 21];
// கோள் கதிர்கள் (பாடம் 7 வரி 1259–1260; பாடம் 46-இல் மீண்டும்)
export const PLANET_RAYS = { சூரியன்: 5, சந்திரன்: 21, செவ்வாய்: 7, புதன்: 9, குரு: 10, சுக்கிரன்: 16, சனி: 4, ராகு: 4, கேது: 4 };
const RASI_LEGS = ["நாற்கால்", "நாற்கால்", "இருகால்", "பல்கால்", "நாற்கால்", "இருகால்", "இருகால்", "பல்கால்", "நாற்கால்", "பறவை", "இருகால்", "இருகால்"];
const RASI_DIR = ["கிழக்கு", "தெற்கு", "மேற்கு", "வடகிழக்கு", "தென்கிழக்கு", "தென்மேற்கு", "வடமேற்கு", "வடகிழக்கு", "தென்கிழக்கு", "தென்மேற்கு", "வடமேற்கு", "வடகிழக்கு"];
const RASI_COLOR = ["சிவப்பு", "வெள்ளை", "கருப்பு", "வெள்ளை", "சிவப்பு", "கருப்பு", "வெள்ளை", "பச்சை", "சிவப்பு", "கருப்பு", "பச்சை", "பச்சை"];
const RASI_PLACE = ["காடு", "வயல்", "ஊர்", "நீர்நிலை", "மலை", "ஊர்", "ஆற்றங்கரை", "கிணறு", "தோட்டம்", "அகழி", "கடற்கரை", "ஊற்று"];
const RASI_BODY = ["தலை", "முகம்", "தோள்", "மார்பு", "வயிறு", "இடுப்பு", "அடிவயிறு", "மறைவிடம்", "தொடை", "முழங்கால்", "கணுக்கால்", "பாதம்"];
const PLANET_DIR = { சூரியன்: "கிழக்கு", சுக்கிரன்: "தென்கிழக்கு", செவ்வாய்: "தெற்கு", ராகு: "தென்மேற்கு", சனி: "மேற்கு", சந்திரன்: "வடமேற்கு", புதன்: "வடக்கு", குரு: "வடகிழக்கு", கேது: "தென்மேற்கு" };
const PLANET_PLACE = { சூரியன்: "காடு", செவ்வாய்: "காடு", சனி: "காடு", சந்திரன்: "நீர்நிலை", சுக்கிரன்: "நீர்நிலை", புதன்: "ஊர்", குரு: "ஊர்", ராகு: "புதர்", கேது: "புதர்" };
const PLANET_GENDER = { சூரியன்: "ஆண்", செவ்வாய்: "ஆண்", குரு: "ஆண்", சந்திரன்: "பெண்", சுக்கிரன்: "பெண்", ராகு: "பெண்", புதன்: "அலி", சனி: "அலி", கேது: "அலி" };
// தூரம் காதம் (≈10 மைல்) — பாடம் 9; ⚠ குரு OCR-இல் தெளிவில்லை (8 என வைத்தது)
const PLANET_KAADHAM = { சூரியன்: 8, புதன்: 8, சந்திரன்: 7, செவ்வாய்: 7, சுக்கிரன்: 16, சனி: 20, ராகு: 20, கேது: 20, குரு: 8 };

// ── தாது–மூல–ஜீவன் (பாடம் 13) ──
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

// ── உச்சம் / ஆட்சி / நீசம் (வழக்கமானவை); ராகு/கேது: நூலின் உதாரணங்கள் (பாடம் 30, 43, 49) — உச்சம் விருச்சிகம், நீசம் ரிஷபம் ⚠ ──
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
const PLANET_RANK = ["ராகு", "சூரியன்", "சந்திரன்", "சுக்கிரன்", "குரு", "சனி", "செவ்வாய்", "புதன்"]; // வலிமை இறங்கு
// ராசிப் பார்வை: உபய→7 முழு, ஸ்திர→9 அரை, சர→11 கால்
function rasiAspects(r) {
  const t = rasiType(r);
  return t === "உபய" ? { to: (r + 6) % 12, frac: 1 } : t === "ஸ்திர" ? { to: (r + 8) % 12, frac: 0.5 } : { to: (r + 10) % 12, frac: 0.25 };
}
// கோள் பார்வை (பாடம் 20; நூலின் உதாரணங்கள்): சூரி சந் புத சுக் 7; செவ் 4,7,8; குரு 5,7,9; சனி 3,7,10; ராகு/கேது சனி போல ⚠
const PLANET_ASPECT_H = { சூரியன்: [7], சந்திரன்: [7], புதன்: [7], சுக்கிரன்: [7], செவ்வாய்: [4, 7, 8], குரு: [5, 7, 9], சனி: [3, 7, 10], ராகு: [3, 7, 10], கேது: [3, 7, 10] };
function aspectsRasi(p, from, to) { return PLANET_ASPECT_H[p].includes(((to - from + 12) % 12) + 1); }

// ── நஷ்ட அட்டவணை (பாடம் 16 வரி 2550–2562; உதயம் → ஆருடம் → நஷ்டம்?) — அட்டவணையே பின்பற்றப்பட்டது ⚠ (வரி 2541 வாக்கியம் எதிர்த் திசை) ──
const LOSS_TABLE = { "6-0": false, "0-6": true, "1-7": true, "7-1": false, "8-2": true, "2-8": false, "9-3": false, "3-9": true, "4-10": false, "10-4": true, "11-5": true, "5-11": false };

// ── வீடுகள் (பாடம் 22/44) ──
const HOUSE_MEANING = ["தன்னிலை", "குடும்பம் · பேச்சு · உணவு", "உடன்பிறப்பு · மறைவு", "தாய் · வீடு · நிலம் · வாகனம்", "புத்திரர் · காதல் · பூர்வ புண்ணியம்", "பகை · பிணி · கடன் · வேலை", "துணை · கூட்டாளி · எதிரி", "ஆயுள் · குலதெய்வம் · ஐயம்", "தந்தை · தர்மம் · அதிர்ஷ்டம்", "தொழில் · அரசு · ஆக்கம்", "லாபம்", "விரயம் · செலவு"];

// ── கேள்வி வகைகள் ──
export const JK_TOPICS = {
  general: "பொதுக் கேள்வி", work: "காரியம் கைகூடுமா", lost: "காணாமல் போன பொருள்", health: "நோய் தீருமா", case: "வழக்கு · பகை",
  travel: "பிரயாணம் · சென்றவர் திரும்புவது", money: "பணம் · லாபம்", marriage: "திருமணம்", job: "வேலை · தொழில்", education: "கல்வி",
  pregnancy: "கர்ப்பம்", danger: "கண்டம் · ஆயுள் பயம்", sports: "விளையாட்டு · போட்டி",
};
// ஆசிரியர் விலக்கியவை (பாடம் 12): திருட்டு வழக்கு (குற்றம் சாட்டுதல்), கற்பு — engine மறுக்கும்
const REFUSE_RE = /திருட|திருடன|களவு|திருட்டு|கற்பு|ஒழுக்கம|கள்ளக்காதல|கள்ள உறவு|theft|thief|stole|chastity|affair/iu;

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
  const firstEnd = base + L - subtract;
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
  const { date, time, lat = 13.0827, lon = 80.2707, tz = 5.5, topic = "general", question = "" } = opts;
  if (REFUSE_RE.test(question || "") || topic === "theft" || topic === "chastity") {
    return { refused: true, reason: "திருட்டுக் குற்றச்சாட்டு, கற்பு போன்ற கேள்விகளுக்கு ஜாமக்கோள் ஆருடம் சொல்லப்படுவதில்லை. வேறு கேள்வியைக் கேளுங்கள்." };
  }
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
  const dSrs = dayObj === dateObj ? srs : calcSunriseSunset(dayObj, lat, lon, tz);
  const daySunrise = dayObj === dateObj ? sunrise : dSrs.sunrise, daySunset = dayObj === dateObj ? sunset : dSrs.sunset;
  const nextSunrise = opts.nextSunrise || calcSunriseSunset(new Date(dayObj.getTime() + 86400000), lat, lon, tz).sunrise;
  const weekday = dayObj.getDay();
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

  const ctx = { udayam, arudam, kavippu, veethi, inner, outer: outerList, topic, isDay, sports: topic === "sports", opponent: topic === "sports" ? (Number.isInteger(opts.opponentArudam) ? opts.opponentArudam : (udayam + 6) % 12) : null };
  const strength = computeStrength(ctx); ctx.strength = strength;
  const special = computeSpecial(ctx); ctx.special = special;
  const verdict = computeVerdict(ctx, strength);
  const timing = computeTiming(ctx);
  const dmj = computeDMJ(ctx);

  return {
    refused: false,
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
function pointStrength(ctx, rasi, label) {
  let score = RASI_TYPE_SCORE[rasiType(rasi)];
  const lines = [];
  const { inner, outer } = planetsIn(ctx, rasi);
  [...inner.map((p) => ({ ...p, where: "உள்" })), ...outer.map((p) => ({ ...p, where: "வெளி" }))].forEach((p) => {
    let s = DIGNITY_SCORE[p.dignity] || 1;
    if (p.retro) { s = p.dignity === "உச்சம்" ? DIGNITY_SCORE["நீசம்"] : 0; } // உள்கட்ட வக்ரம் பலன் தராது; உச்ச வக்ரம் = நீச பலன்
    score += s;
    lines.push(`${label === "எதிர்" ? "எதிரணியில்" : label + "த்தில்"} ${p.planet} ${p.dignity}${p.retro ? " (வக்ரம்)" : ""} — ${p.where}க்கட்டம்`);
  });
  aspectingPlanets(ctx, rasi).forEach((p) => {
    const frac = BENEFICS.includes(p.planet) ? 0.5 : -0.5;
    score += frac;
    lines.push(`${label === "எதிர்" ? "எதிரணியை" : label + "த்தை"} ${p.planet} ${p.dignity === "நீசம்" ? "நீச " : p.dignity === "உச்சம்" ? "உச்ச " : ""}பார்வை (${countFrom(p.rasi, rasi)}ஆம் இடத்திலிருந்து)`);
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
const TIME_OF_HOUSE = (h) => [3, 6, 9, 12].includes(h) ? "இறந்த காலம்" : [1, 4, 7, 10].includes(h) ? "எதிர்காலம்" : "நிகழ்காலம்";
// கோள் பலன் (பாடம் 16 வரி 2697–2713, பாடம் 46 வரி 6110–6130)
const PLANET_EFFECT = {
  குரு: { tone: "good", text: "பொருள் வரவு; சென்றவர் திரும்புவார்; பிணி தீரும்; பகை அடங்கும்" },
  சுக்கிரன்: { tone: "good", text: "புகழ்; பொருள்; எதிரியை வெல்வீர்; பெண் குழந்தை" },
  சந்திரன்: { tone: "good", text: "நினைத்தது கைகூடும்; அயல் பொருள்; பண வரவு" },
  புதன்: { tone: "good", text: "பகை அடங்கும்; வழக்கில் வெற்றி" },
  சூரியன்: { tone: "care", text: "பொருள் நஷ்டம்; பிணி நீடிக்கும்" },
  செவ்வாய்: { tone: "care", text: "பொருள் நஷ்டம்; பிணி; காயம்" },
  சனி: { tone: "care", text: "பொருள் நஷ்டம்; பிணி நீடிக்கும்; தாமதம்" },
  ராகு: { tone: "care", text: "திருட்டு · விஷம் · மறைமுகப் பகை பயம்" },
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
  lines.push({ tone: "info", text: `கேள்வியின் காலம்: ${TIME_OF_HOUSE(ah)}` });
  // 2) கவிப்பு
  if (kh === 1) push("care", "கவிப்பு உதயத்திலேயே — நஷ்டமான பொருள் கிட்டாது; பிணி தீரும்; முயற்சி பலிக்காது" + (planetsIn(ctx, udayam).inner.some((p) => BENEFICS.includes(p.planet)) ? " (சுபர் இருப்பதால் சிறு நன்மை)" : ""), 1);
  else if (kh === 11) push("care", "கவிப்பு 11ஆம் இடம் — நஷ்டம்; கைப்பொருளும் போகும்", 1);
  else if (kh === 3) push("care", "கவிப்பு 3ஆம் இடம் — கண்டம்; கவனம்", 1);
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
  // 5) உதயம்/ஆருடம்/கவிப்பில் உள்ள கோள்கள் (உள் + வெளி)
  const seen = new Set();
  [["உதயத்தில்", udayam, 1.5], ["ஆருடத்தில்", arudam, 1], ["கவிப்பில்", kavippu, 0.5]].forEach(([lab, r, w]) => {
    const { inner, outer } = planetsIn(ctx, r);
    [...inner.map((p) => ({ ...p, where: "உள்கட்டம்" })), ...outer.map((p) => ({ ...p, where: "வெளிக்கட்டம்" }))].forEach((p) => {
      const key = `${lab}-${p.planet}`; if (seen.has(key)) return; seen.add(key);
      const ef = PLANET_EFFECT[p.planet];
      let tone = ef.tone, text = `${lab} ${p.planet} (${p.where}, ${p.dignity}${p.retro ? ", வக்ரம்" : ""}) — ${ef.text}`;
      if (p.dignity === "நீசம்") { tone = "care"; text += "; நீசம் — கைகூடுவது கடினம்"; }
      if (p.dignity === "உச்சம்" && !p.retro) { text += "; உச்சம் — பலன் விரைவு, உறுதி"; if (tone === "care") tone = "neutral"; }
      if (p.retro && p.where === "உள்கட்டம்") { text += "; வக்ரம் — பலன் தராது"; tone = "neutral"; }
      push(tone, text, w);
    });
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
    const h1 = houseOf(p1), h10 = houseOf(p10);
    if ([1, 10].includes(h1) && [1, 10].includes(h10)) push("good", `உதயாதிபதி ${l1}, 10ஆம் அதிபதி ${l10} உதயம்/10-இல் — காரிய சித்தி`, 1.5);
    else if (aspectsRasi(l1, p1.rasi, p10.rasi) && aspectsRasi(l10, p10.rasi, p1.rasi)) push("good", `உதயாதிபதி ${l1} · 10ஆம் அதிபதி ${l10} பரஸ்பர பார்வை — காரிய சித்தி`, 1);
  }
  // 8) விளையாட்டு: உதயம் = முதல் அணி, எதிரணி = 7 (அல்லது கொடுத்த ஆருடம்)
  let sports = null;
  if (ctx.sports) {
    const opp = ctx.opponent;
    const s1 = pointStrength(ctx, udayam, "உதய").score, s2 = pointStrength(ctx, opp, "எதிர்");
    sports = { first: RASHIS[udayam], firstScore: s1, second: RASHIS[opp], secondScore: s2.score, winner: s1 === s2.score ? "சமம்" : s1 > s2.score ? "முதல் அணி" : "எதிரணி" };
  }
  // 9) பிரிவு வாரியான ஒரு வரி
  const topicLine = topicLineOf(ctx, ah, kh, uk, ut);
  const tone = score >= 2 ? "good" : score <= -2 ? "care" : "neutral";
  const label = tone === "good" ? "காரியம் கைகூடும்" : tone === "care" ? "இப்போது கைகூடுவது கடினம்" : "முயற்சியால் கைகூடும்";
  return { tone, label, score: Math.round(score * 10) / 10, lines, topicLine, sports, timeOfQuestion: TIME_OF_HOUSE(ah) };
}
function topicLineOf(ctx, ah, kh, uk, ut) {
  const { udayam } = ctx;
  const all = [...ctx.inner, ...ctx.outer];
  const inUAK = (names) => all.filter((p) => names.includes(p.planet) && [ctx.udayam, ctx.arudam, ctx.kavippu].includes(p.rasi));
  switch (ctx.topic) {
    case "lost": {
      const found = (ut === "ஸ்திர" || ah === 1 || inUAK(["சந்திரன்", "குரு"]).length) && kh !== 1 && ut !== "உபய";
      const dir = RASI_DIR[ctx.arudam], place = RASI_PLACE[ctx.arudam];
      const strongest = ctx.strength?.strongestPlanet;
      return `${found ? "பொருள் கிட்டும்" : "பொருள் கிட்டுவது கடினம்"} · திசை ${dir} · இடம் ${place}${strongest ? ` · ${PLANET_PLACE[strongest]} போன்ற இடம்` : ""}`;
    }
    case "health": {
      const cured = ut === "சர" || ah === 1 || kh === 1 || inUAK(["குரு", "சந்திரன்", "சுக்கிரன்", "புதன்"]).length > inUAK(["சனி", "செவ்வாய்", "சூரியன்"]).length;
      return cured ? "பிணி தீரும்" : "பிணி தீர தாமதம்; கவனம்";
    }
    case "case": {
      const win = [5, 10, 11, 3].includes(ah) || inUAK(["புதன்", "சுக்கிரன்"]).length;
      return win ? "வழக்கில் வெற்றி; பகை அடங்கும்" : "வழக்கு இழுபடும்; பகை அடங்க தாமதம்";
    }
    case "travel": {
      const ok = ut !== "உபய" && ![6, 8, 12].includes(ah);
      return ok ? (ah === 5 || inUAK(["குரு"]).length ? "சென்றவர் திரும்புவார்; பிரயாணம் நல்லது" : "பிரயாணம் ஆகும்") : "பிரயாணம் தள்ளிப்போகும்";
    }
    case "money": return [11, 10, 4, 5].includes(ah) && kh !== 11 ? "பண வரவு உண்டு" : "பண வரவு தாமதம்; செலவு கவனம்";
    case "pregnancy": return ctx.special?.pregnancy?.confirmed ? "கர்ப்பம் உறுதி" : "இப்போது கர்ப்பக் குறி இல்லை";
    case "marriage": return [4, 5, 7, 10, 11].includes(ah) && inUAK(["சுக்கிரன்", "குரு", "சந்திரன்"]).length ? "திருமணம் கைகூடும்" : [4, 5, 7, 10, 11].includes(ah) ? "திருமண முயற்சி முன்னேறும்" : "திருமணம் தாமதம்";
    case "job": return [10, 11, 4].includes(ah) || inUAK(["குரு", "சூரியன்", "புதன்"]).some((p) => p.dignity === "உச்சம்" || p.dignity === "ஆட்சி") ? "வேலை · தொழில் கைகூடும்" : "வேலை முயற்சியில் தாமதம்";
    case "education": return ut !== "உபய" && [4, 5, 10, 11].includes(ah) ? "கல்வி முழுமை பெறும்" : "கல்வியில் தடை · தாமதம்";
    case "danger": return ctx.special?.danger?.text || "";
    case "work": return [1, 3, 4, 5, 10, 11].includes(ah) && kh !== 11 ? (uk === "சிரோதயம்" ? "காரியம் கைகூடும்" : "முயற்சியால் காரியம் கைகூடும்") : "காரியம் இப்போது கைகூடுவது கடினம்; பொறுமை";
    case "sports": return "";
    default: return "";
  }
}

// ═══════════════════════════════════════════════════════════════════
// 6. காலம் (பாடம் 10–11, பின்னிணைப்பு)
// ═══════════════════════════════════════════════════════════════════
const PLANET_PERIOD = { சனி: "1 ஆண்டு", ராகு: "1 ஆண்டு", கேது: "1 ஆண்டு", சூரியன்: "6 மாதம்", புதன்: "2 மாதம்", குரு: "1 மாதம்", சுக்கிரன்: "15 நாள்", செவ்வாய்: "1 நாள்", சந்திரன்: "ஒரு முகூர்த்தம் (சில மணி)" };
const raysUnit = (dig) => dig === "உச்சம்" ? "நாழிகை" : dig === "ஆட்சி" ? "நாள்" : dig === "நட்பு" ? "மாதம்" : "ஆண்டு";
function computeTiming(ctx) {
  const lines = [];
  const moon = ctx.inner.find((p) => p.planet === "சந்திரன்");
  // (1) சந்திரன் ராசி → உதயம் எண்ணிக்கை × 2½ நாள் (பாடம் 11; ⚠ பின்னிணைப்பு 2¼)
  const n1 = countFrom(moon.rasi, ctx.udayam);
  lines.push({ method: "சந்திரன்–உதயம்", text: `சந்திர ராசியிலிருந்து உதயம் ${n1} — சுமார் ${Math.round(n1 * 2.5)} நாள்` });
  // (2) உதயம் → ஆருடம் எண்ணிக்கை = நாள்
  const n2 = countFrom(ctx.udayam, ctx.arudam);
  lines.push({ method: "உதயம்–ஆருடம்", text: `உதயத்திலிருந்து ஆருடம் ${n2} — ${n2} நாள்` });
  // (3) உதயத்தில்/ஆருடத்தில் உள்ள கோள் — கதிர் முறை (உச்சம் நாழிகை · ஆட்சி நாள் · நட்பு மாதம் · பகை/நீசம் ஆண்டு) + கோள் காலம்
  const seen = new Set();
  [ctx.udayam, ctx.arudam].forEach((r) => {
    const { inner, outer } = planetsIn(ctx, r);
    [...inner, ...outer].forEach((p) => {
      if (seen.has(p.planet)) return; seen.add(p.planet);
      lines.push({ method: "கதிர்", text: `${p.planet} ${p.dignity} — ${PLANET_RAYS[p.planet]} ${raysUnit(p.dignity)}; கோள் காலம் ${PLANET_PERIOD[p.planet]}` });
    });
  });
  // (4) உதய ராசிக் கதிர் × கோள் கதிர் — எண்ணிக்கை/தொகை மதிப்பீட்டுக்கு
  const strongest = ctx.inner.filter((p) => [ctx.udayam, ctx.arudam, ctx.kavippu].includes(p.rasi)).sort((a, b) => (DIGNITY_SCORE[b.dignity] || 1) - (DIGNITY_SCORE[a.dignity] || 1))[0];
  if (strongest) lines.push({ method: "கதிர் பெருக்கம்", text: `${strongest.planet} கதிர் ${PLANET_RAYS[strongest.planet]} × ${RASHIS[strongest.rasi]} கதிர் ${RASI_RAYS[strongest.rasi]} = ${PLANET_RAYS[strongest.planet] * RASI_RAYS[strongest.rasi]} (நாள் / எண்ணிக்கை அளவு)` });
  const quick = n2 <= 3 || (strongest && strongest.dignity === "உச்சம்");
  return { summary: quick ? `விரைவில் — சுமார் ${n2} நாளுக்குள்` : `சுமார் ${Math.min(n2, Math.round(n1 * 2.5))} முதல் ${Math.max(n2, Math.round(n1 * 2.5))} நாள்`, lines };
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
  const fixedU = STHIRA.includes(udayam), fixedK = STHIRA.includes(kavippu);
  if (fixedU && fixedK) dl.push("உதயமும் கவிப்பும் ஸ்திர ராசி — மரண பயம் இல்லை");
  else if (fixedU) dl.push("ஸ்திர ராசி உதயம் — பயம் குறைவு");
  if (kh === 3) { grade += 2; dl.push("கவிப்பு 3ஆம் இடம் — கண்டம்"); }
  if (kh === 11 && !fixedU) { grade += 3; dl.push("கவிப்பு 11ஆம் இடம் — ஆயுள் பயம்; கவனம்"); }
  const mal2710 = all.filter((p) => ["ராகு", "சனி", "சூரியன்", "செவ்வாய்"].includes(p.planet) && [2, 7, 10].includes(houseOf(p)));
  if (mal2710.length && !fixedU) { grade += 1; dl.push(`${[...new Set(mal2710.map((p) => p.planet))].join(", ")} 2/7/10-இல் — நான்கு நாள் கவனம்`); }
  const ben10 = ctx.inner.filter((p) => ["குரு", "சுக்கிரன்"].includes(p.planet) && houseOf(p) === 10);
  if (ben10.length && grade >= 2) dl.push(`${ben10[0].planet} 10-இல் — ${PLANET_RAYS[ben10[0].planet]} நாள் கவனம்`);
  const grades = ["இல்லை", "கால் கண்டம்", "அரை கண்டம்", "முக்கால் கண்டம்", "முழு கண்டம்"];
  const gi = Math.min(4, grade);
  const danger = { grade: grades[gi], level: gi, text: gi === 0 ? "கண்டக் குறி இல்லை" : `${grades[gi]} — ${dl.join("; ")}`, lines: dl };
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

// தாது–மூல–ஜீவன்: உதய ராசி + அதில் உள்ள/பார்க்கும் கோள்கள் + அதிபதி
function computeDMJ(ctx) {
  const r = ctx.udayam;
  const list = [RASI_DMJ[r]];
  planetsIn(ctx, r).inner.forEach((p) => list.push(planetDMJ(p.planet, p.rasi)));
  const lordPos = ctx.inner.find((p) => p.planet === RASI_LORD[r]);
  if (lordPos) list.push(planetDMJ(lordPos.planet, lordPos.rasi));
  const result = combineDMJ(list, RASI_DMJ[r]);
  const meaning = { தாது: "பொருள் · உலோகம் · நிலம் சார்ந்தது", மூலம்: "தாவரம் · மருந்து · உணவு சார்ந்தது", ஜீவன்: "உயிரினம் · மனிதர் சார்ந்தது" };
  return { result, meaning: meaning[result], parts: list };
}

export { attributesOf as jamakkolAttributes, TAMIL_MONTHS as JK_TAMIL_MONTHS };
