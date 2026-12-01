// ═══════════════════════════════════════════════════════════════════
// 18 பகுப்பாய்வுப் பிரிவுகள் — ஒருங்கிணைந்த பலன் engine-இன் அட்டவணை (server-only data)
// ═══════════════════════════════════════════════════════════════════
// kind "life"   : a life topic the integrated report analyses from houses + karakas
//                 (bhava-karakas per பராசர ஹோரை: 1 சூரியன் · 2 குரு · 3 செவ்வாய் · 4 சந்திரன்/புதன்
//                 (வாகனம் சுக்கிரன்) · 5 குரு · 6 செவ்வாய்/சனி · 7 சுக்கிரன் · 8 சனி · 9 குரு/சூரியன் ·
//                 10 சூரியன்/புதன்/குரு/சனி · 11 குரு · 12 சனி/கேது) — the same significations
//                 ask.js TOPICS and bhava-phalam LIFE_AREAS already use.
// kind "module" : an existing calculation module the report links to (no new rules here).
// askTopic      : ask.js category whose keyword classifier routes a question here (Mode 1).
// eventKey      : calcEventTiming topic (CAT_TO_EVENT) — timing windows exist for these.
// keyArea       : analyzeKeyLifeAreas key — when present its verdict is the primary one and
//                 the integrated factors are detail (never contradict an existing screen).
// Every user-visible string is Tamil (CLAUDE.md). No explanatory prose — labels only.
export const CATEGORIES = [
  { key: "personal",   n: 1,  kind: "life",   label: "சுய வாழ்க்கை / குணம்",          houses: [1],          karakas: ["சூரியன்", "சந்திரன்"],           related: ["health", "spirituality"],      askTopic: "general",   eventKey: null,        keyArea: "self",       bhavaArea: "self" },
  { key: "career",     n: 2,  kind: "life",   label: "தொழில் / வேலை",                 houses: [10, 6, 2],   karakas: ["சனி", "சூரியன்", "புதன்"],        related: ["business", "finance"],         askTopic: "career",    eventKey: "career",    keyArea: "career",   bhavaArea: "career" },
  { key: "business",   n: 3,  kind: "life",   label: "வணிகம் / சுயதொழில்",            houses: [7, 10, 11, 2], karakas: ["புதன்", "சுக்கிரன்", "செவ்வாய்"], related: ["career", "finance"],           askTopic: "business",  eventKey: "career",    keyArea: "business",       bhavaArea: null },
  { key: "marriage",   n: 4,  kind: "life",   label: "திருமணம் / வாழ்க்கைத் துணை",     houses: [7, 2, 11],   karakas: ["சுக்கிரன்", "குரு"],              related: ["family", "children", "compatibility"], askTopic: "marriage", eventKey: "marriage", keyArea: "marriage", bhavaArea: "marriage" },
  { key: "family",     n: 5,  kind: "life",   label: "குடும்பம் / பெற்றோர்",           houses: [2, 4],       karakas: ["சந்திரன்", "சூரியன்", "குரு"],    related: ["marriage", "property"],        askTopic: "family",    eventKey: null,        keyArea: "family",       bhavaArea: "wealth" },
  { key: "children",   n: 6,  kind: "life",   label: "குழந்தை / சந்ததி",              houses: [5],          karakas: ["குரு"],                          related: ["marriage", "family"],          askTopic: "children",  eventKey: "children",  keyArea: "children",       bhavaArea: null },
  { key: "education",  n: 7,  kind: "life",   label: "கல்வி / அறிவு",                 houses: [4, 5, 2],    karakas: ["புதன்", "குரு"],                  related: ["career"],                      askTopic: "education", eventKey: "education", keyArea: "education",       bhavaArea: "education" },
  { key: "finance",    n: 8,  kind: "life",   label: "பணம் / செல்வம்",                 houses: [2, 11, 9],   karakas: ["குரு", "சுக்கிரன்"],              related: ["career", "business", "property"], askTopic: "wealth", eventKey: "wealth",  keyArea: "wealth",       bhavaArea: "wealth" },
  { key: "property",   n: 9,  kind: "life",   label: "சொத்து / வீடு / வாகனம்",         houses: [4, 11],      karakas: ["செவ்வாய்", "சனி", "சுக்கிரன்"],   related: ["finance", "family"],           askTopic: "property",  eventKey: "property",  keyArea: "property",       bhavaArea: null },
  { key: "foreign",    n: 10, kind: "life",   label: "வெளிநாடு / பயணம்",              houses: [12, 9, 3],   karakas: ["ராகு", "சந்திரன்"],               related: ["career", "education"],         askTopic: "travel",    eventKey: "foreign",   keyArea: "foreign",       bhavaArea: null },
  { key: "health",     n: 11, kind: "life",   label: "ஆரோக்கியம்",                    houses: [1, 6, 8],    karakas: ["சூரியன்", "சந்திரன்", "சனி"],     related: ["personal", "doshas"],          askTopic: "health",    eventKey: "health",    keyArea: "health",   bhavaArea: "health" },
  { key: "muhurtham",  n: 12, kind: "module", label: "முகூர்த்தம் / சுப நேரம்",        module: "muhurtha",     related: ["predictions"] },
  { key: "spirituality", n: 13, kind: "life", label: "ஆன்மீகம் / பரிகாரம்",           houses: [9, 12, 5],   karakas: ["குரு", "கேது", "சனி"],            related: ["doshas", "personal"],          askTopic: "spirituality", eventKey: null,     keyArea: "spirituality",       bhavaArea: null, module: "remedies" },
  { key: "yogas",      n: 14, kind: "module", label: "யோகங்கள்",                      module: "yogas",        related: ["advanced"] },
  { key: "doshas",     n: 15, kind: "module", label: "தோஷங்கள் / கிரக நிலை",          module: "doshas",       related: ["marriage", "health", "spirituality"] },
  { key: "predictions", n: 16, kind: "module", label: "தினம் / வாரம் / மாதம் / ஆண்டு பலன்", module: "predictions", related: ["advanced"] },
  { key: "compatibility", n: 17, kind: "module", label: "திருமணப் பொருத்தம்",          module: "porutham",     related: ["marriage"] },
  { key: "advanced",   n: 18, kind: "module", label: "தசை · கோசாரம் · வர்க்கம் · அஷ்டகவர்க்கம்", module: "advanced", related: ["predictions"] },
];

export const LIFE_CATEGORIES = CATEGORIES.filter((c) => c.kind === "life");
const BY_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));
export function categoryByKey(key) { return BY_KEY[key] || null; }

// ask.js category (marriage/career/wealth/health/education/children/travel/general) → the
// integrated category used for a question (Mode 1). First life category with that askTopic.
export function categoryForAskTopic(askTopic) {
  return LIFE_CATEGORIES.find((c) => c.askTopic === askTopic) || (askTopic === "yogas" ? BY_KEY.yogas : askTopic === "doshas" ? BY_KEY.doshas : null) || BY_KEY.personal;
}
