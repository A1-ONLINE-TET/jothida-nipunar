// ═══════════════════════════════════════════════════════════════════
// விற்பனைப் பொருள்கள் (2026-12-02) — client + worker இரண்டும் இதையே பயன்படுத்தும் (pure; engine தொடர்பு இல்லை).
//   engine பலன் திரையில் இலவசம் (சுருக்கம், 12 பிரிவுத் தீர்ப்பு + முக்கிய காரணிகள், விம்சோத்தரி தசை, பரிகாரம், கட்டம், 13 கருவிகள், பொருத்த மதிப்பெண், தினப்பலன்).
//   கட்டணம் = ஆழமான பகுதிகள் + PDF அறிக்கைகள் (Clickastro போல, அவர்களின் விலையில் ~1/7):
//     full      ₹249  முழு ஜாதக அறிக்கை — 12 பிரிவின் முழு விவரம் (எல்லாக் காலங்கள், ஒருங்கிணைந்த ஆதரவு/கவனம்), 5 மாற்றுத் தசைகள், 25 ஆழ்கருவிகள், முழு PDF
//     marriage/career/wealth/health/education ₹129 — அந்தப் பிரிவின் முழு விவரம் + தனி PDF (full-இல் அடங்கும்)
//     porutham  ₹99  பொருத்த அறிக்கை — 10 பொருத்த விளக்கம், செவ்வாய் தோஷம் இருவருக்கும், பாப சாம்யம், தசா-பொருத்தம், PDF (ஜோடி வாரியாக)
//     yearly    ₹149  ஆண்டுப் பலன் — வர்ஷபலன் + 12 மாத கோசார/தசை அட்டவணை + PDF (ஆண்டு வாரியாக)
//     super     ₹399 எல்லாம் (full + 5 பிரிவு + yearly + porutham) — ஒரு ஜாதகத்துக்கு
//     chat ₹49 · predict ₹49 · daily ₹12 — AI (ஒரு பதிலுக்கு ஒரு கட்டணம்; உரிமம் இல்லை)
//   உரிமம் (license) = ஜாதகக் குறி (`chartKey`) + பொருள்; பயனர் கணக்குக்கு அல்ல — அதே பிறப்பு விவரத்துக்கு எந்தச் சாதனத்திலும் (Firestore-இல் பிரதி).
// ═══════════════════════════════════════════════════════════════════
// விலை (பைசா) — Clickastro தமிழ் (2026-12-02, GST உட்பட): முழு ₹1,416 · திருமணம் ₹613 · தொழில்/செல்வம் ₹1,768 · கல்வி ₹1,060 · பொருத்தம் ₹470 · ஆண்டு ₹1,178 · எல்லாம் ₹1,770; Prokerala பொருத்தம் ₹99.
// நமது = அவர்களின் ~1/5 (உரிமையாளர்: "சற்று குறைவாக, ஆனால் தரத்தைக் குறைத்து மதிப்பிடாமல்"); மாற்ற = இங்கே மட்டும் (client/worker இரண்டும் இதையே படிக்கும்).
export const PRICES = { chat: 4900, predict: 4900, daily: 1200, full: 24900, marriage: 12900, career: 12900, wealth: 12900, health: 12900, education: 12900, porutham: 9900, yearly: 14900, super: 39900, wa_month: 3000, annual: 39900, babyname: 4900, muhurtham: 7900 }; // wa_month = WhatsApp தினசரிப் பஞ்சாங்கம் 30 நாள் = ₹30 (2026-12-05 அறிமுக விலை; நாளொன்றுக்கு ₹1; worker/src/wa-daily.js)
// ── மனித ஜோதிடர் பாலம் (2026-12-05) — பணப்பை நிரப்புதல் (Razorpay, இணையதளத்தில் மட்டும்) + நிமிடக் கட்டண அரட்டை/குரல் ──
// பணப்பை நிரப்பும் தொகைகள் (ரூபாய்) → PRICES-இல் `wallet_<n>` (பைசா) — /api/order, verifyPaid அதே வழி.
export const WALLET_PACKS = [50, 100, 200, 500, 1000];
for (const n of WALLET_PACKS) PRICES[`wallet_${n}`] = n * 100;
// எல்லாத் தொகையும் பைசா. விலை/கமிஷன் மாற்ற = இங்கே மட்டும் (client + worker + Durable Object ஒரே அட்டவணை).
export const BRIDGE = {
  commissionBp: 3000,        // தளக் கமிஷன் 30% (ஜோதிடருக்கு 70%) — basis points
  rateMin: 500,              // ஜோதிடர் வைக்கக்கூடிய நிமிடக் கட்டணம்: ₹5 …
  rateMax: 10000,            // … ₹100
  rateDefault: 1500,         // இயல்பு ₹15/நிமிடம்
  minMinutes: 5,             // தொடங்கப் பணப்பையில் குறைந்தது 5 நிமிடக் கட்டணம்
  acceptSec: 90,             // ஜோதிடர் ஏற்க வேண்டிய நேரம் (இல்லையேல் கோரிக்கை காலாவதி — கட்டணம் இல்லை)
  idleSec: 150,              // அமர்வில் ஒருவர் இணைப்பில் இல்லாமல் 2½ நிமிடம் → அமர்வு முடிவு (கட்டணம் நிற்கும்)
  minPayout: 50000,          // ஜோதிடர் பணம் எடுக்கக் குறைந்தது ₹500
  msgDays: 30,               // அரட்டைச் செய்திகள் 30 நாள் மட்டும் (புகார் தீர்வுக்கு) — பின் நீக்கம்
  maxReqPerHour: 10,         // ஒரு பயனர் மணிக்கு அதிகபட்சக் கோரிக்கைகள் (ஜோதிடர்களைத் தொல்லை செய்யாமல்)
  skills: ["marriage", "career", "health", "education", "wealth", "children", "porutham", "prashna", "muhurtham", "numerology", "remedy", "general"],
  langs: ["ta", "en", "hi", "te", "ml", "kn"],
};
// ── பணப்பையிலிருந்து செலுத்துதல் + நண்பர் பரிந்துரை (2026-12-05) ──
// பணப்பை இருப்பால் எந்தப் பொருளையும் வாங்கலாம் (wallet_* தவிர). பரிந்துரை: நண்பர் இணைப்பு வழியே வந்து, முதல் முறை ≥ minPay உண்மைக் கட்டணம் (Razorpay) செலுத்தியதும்
// இருவருக்கும் `bonus` பணப்பை வரவு. bonus × 2 < minPay — தனக்குத்தானே பரிந்துரைத்தால் லாபம் இல்லை. ஒருவருக்கு அதிகபட்சம் maxRewards பரிசு.
export const REFERRAL = { bonus: 2000, minPay: 9900, maxRewards: 50, site: "https://www.sathyaastro.com" };
export const walletPayable = (kind) => !!PRICES[kind] && !/^wallet_/.test(kind);
// ── ஆண்டு உறுப்பினர் (2026-12-05) — ₹399 / 365 நாள்: உறுப்பினர் கணக்கில் (uid) எந்த ஜாதகத்துக்கும் எல்லா அறிக்கைகளும் ஆழ்பகுதிகளும் (full/5 பிரிவு/ஆண்டுப் பலன்/பொருத்தம்)
// + WhatsApp தினசரிப் பஞ்சாங்கம் உறுப்பினர் காலம் முழுவதும். AI பதில்கள் சேராது (ஒவ்வொன்றுக்கும் செலவு). உரிமம் = token {p:"annual", k: uid, x: முடிவு ms}.
export const MEMBER = { product: "annual", days: 365 };
export const AREA_PRODUCTS = ["marriage", "career", "wealth", "health", "education"];
export const LICENSED = ["full", ...AREA_PRODUCTS, "porutham", "yearly", "super", "annual", "babyname", "muhurtham"];
// குழந்தைப் பெயர் அறிக்கை (₹49, நட்சத்திரம்+பாதம் வாரியாக) · முகூர்த்த அறிக்கை (₹79, நிகழ்வு + நட்சத்திரம் + தொடக்க மாதம், 6 மாதம்) — 2026-12-05
export const namingKey = (nakIdx, pada) => `bn#${nakIdx}#${pada}`;
export const muhurthamKey = (activity, nakIdx, startISO) => `mu#${activity}#${nakIdx}#${String(startISO || "").slice(0, 7)}`; // உரிமம் தரும் பொருள்கள் (AI-க்கு உரிமம் இல்லை)
export const AI_KINDS = ["chat", "predict", "daily"];
export const priceOfRs = (k) => (PRICES[k] || 0) / 100;

// ஜாதகக் குறி — பிறப்பு விவரத்திலிருந்து (தேதி, நேரம், இடம் 0.01° வட்டம்); client-உம் worker-உம் ஒரே விதி
export function chartKey(b) {
  if (!b || !b.dobISO) return "";
  const t = String(b.time24 || "06:00").slice(0, 5);
  const r = (x) => (Number.isFinite(Number(x)) ? Number(x).toFixed(2) : "0.00");
  return `${b.dobISO}|${t}|${r(b.lat)}|${r(b.lon)}`;
}
// பொருத்தம் = இரு ஜாதகங்களின் ஜோடி (வரிசை பொருட்படாது); பொருத்தக் கணக்கு சென்னை இடத்தில் (worker computePorutham) — key-யும் அதே இடத்தில்
export const PORUTHAM_GEO = { lat: 13.0827, lon: 80.2707 };
export function pairKey(a, b) { const g = (x) => ({ ...x, lat: PORUTHAM_GEO.lat, lon: PORUTHAM_GEO.lon }); return [chartKey(g(a)), chartKey(g(b))].sort().join("+"); }

// ஒருங்கிணைந்த பலனின் பிரிவு → அந்தப் பிரிவின் தனி அறிக்கைப் பொருள் (இல்லையேல் full/super மட்டும் திறக்கும்)
export const CAT_PRODUCT = { marriage: "marriage", career: "career", finance: "wealth", health: "health", education: "education" };
// ஒரு உரிமம் (product, key) கோரும் தேவையை (want, wantKey) உள்ளடக்குகிறதா
export function covers(product, key, want, wantKey) {
  if (!product || !key || !want || !wantKey) return false;
  if (product === "annual") return want !== "annual"; // உறுப்பினர் (uid/காலம் சரிபார்ப்பு அழைப்பவரிடம் — hasLicense / worker licensed)
  if (want === "porutham") {
    if (product === "porutham") return key === wantKey;
    if (product === "super") return wantKey.split("+").includes(key); // ஜோடியில் ஒருவரின் super
    return false;
  }
  if (want === "yearly") { // wantKey = chartKey#year
    if (product === "yearly") return key === wantKey;
    if (product === "super") return wantKey.startsWith(key + "#");
    return false;
  }
  if (key !== wantKey) return false;
  if (product === want) return true;
  if (product === "super") return true;
  if (product === "full" && AREA_PRODUCTS.includes(want)) return true;
  return false;
}
export const licenseLive = (l, now = Date.now()) => !!l && (l.product !== "annual" || Number(l.exp) > now);
export const hasLicense = (licenses, want, wantKey) => Array.isArray(licenses) && licenses.some((l) => licenseLive(l) && covers(l.product, l.key, want, wantKey));
// உறுப்பினர் முடிவு நாள் (ms) — செயலில் இல்லையேல் 0
export const memberUntil = (licenses, now = Date.now()) => (Array.isArray(licenses) ? licenses : []).reduce((m, l) => (l && l.product === "annual" && Number(l.exp) > now ? Math.max(m, Number(l.exp)) : m), 0);

// ஆண்டுப் பலன் உரிமத்தின் key = ஜாதகக் குறி + ஆண்டு
export const yearlyKey = (b, year) => `${chartKey(b)}#${year}`;
