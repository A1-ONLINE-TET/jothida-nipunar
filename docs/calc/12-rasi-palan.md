# 12 · 12 ராசி பலன் — இன்று / வாரம் / மாதம் / ஆண்டு (computeRasiPalan, computeRasiPeriod)

**வேலை:** பிறப்பு விவரம் **இல்லாமல்**, சந்திர ராசி (0–11) மட்டும் வைத்து அன்றைய/காலத்தின் கோசாரப் பலன் — பொதுச் சேவை (முகப்பு "12 ராசி பலன்" ஓடு). இது **ராசி-level**; பிறப்பு-level = `computePeriodForecast` (17/05) + தினப்பலன் (07).
**உள்ளீடு:** `rashiIdx` (0–11, index.js சரிபார்ப்பு), `targetDateISO` (விருப்பம்), lat/lon (இயல்பு சென்னை), `period` (week|month|year), ayanamsaKey.

## கணக்கீட்டுச் சங்கிலி
### `computeRasiPalan(rashiIdx, targetDateISO, lat, lon, ayanamsaKey)` → `/api/rasi-palan`
1. `getTodayTranist` — அன்றைய 9 கிரக ராசி (engine, Swiss அல்ல).
2. **`calculateGochara`** (ராசியிலிருந்து வீடு, `GOCHARA_RULES` சுப/அசுப, வேதை) → ஒவ்வொரு கிரகத்துக்கும் பலன் வரி.
3. `calcSadeSati` (ஏழரைச் சனி நிலை), `calcGuruPeyarchi` (குரு வீடு), `checkPanchaka` (அன்று).
4. `calcDailyLuckyNumbers` (`RASHI_LUCKY`), `getPersonalizedRemedy` (`RASHI_REMEDIES`, `DAY_REMEDIES` கிழமை, `TITHI_GUIDANCE`).
5. `deepSoften` → `{ rashi, date, verdict, gochara[], sadeSati, guru, panchaka, lucky, remedy }`.
### `computeRasiPeriod(rashiIdx, period, lat, lon, ayanamsaKey)` → `/api/rasi-period`
1. `getTodayTranist` ×2 — காலத்தின் **தொடக்கம் + முடிவு** (வாரம் 7 / மாதம் 30 / ஆண்டு 365).
2. `calculateGochara` இரு புள்ளியிலும் → ராசி மாற்றங்கள் (எந்தக் கிரகம் எப்போது வீடு மாறுகிறது), தொடக்க/முடிவுப் பலன்; `calcSadeSati`.
3. கட்டுரை அல்ல — **கோசாரக் கணக்கு** மட்டும் (`deepSoften`).

## வெளியீடு / திரையில்
client `apiRasiPalan`, `apiRasiPeriod` → `ToolsScreens.jsx` 12 ராசி (இன்று–ஆண்டு சில்லுகள்); முகப்பு › `rasi` ஓடு; ஒருங்கிணைந்த 16 அட்டை "இன்று" பகுதி (ஜாதகத்துடன்). push/WhatsApp காலைச் செய்தி = பஞ்சாங்கம் (07/11), ராசி பலன் அல்ல.

## சோதனை
`test-engine.mjs` (கோசார சுப வீடு + வேதை அட்டவணைகள் — பிருஹத் சம்ஹிதை), `test-kind-tone.mjs` (`computeRasiPalan` வெளியீடு கடுஞ்சொல் இல்லை); smoke mock.

## கவனம்
- `rashiIdx` எண் வகை சரிபார்ப்பு (`typeof === "number"`; `Number(null)===0` பொறி).
- ராகு/கேது கோசாரம் = சனி விதி (மரபு).
- இதை "இன்றைய பலன்" என்று ஜாதகப் பக்கத்தில் வைக்காதே — தினப்பலன் ஒரே இடம்.

## 2026-12-04 இணைப்பு ஆடிட்
பெயர்ச்சி நாள் (ஆண்டுப் பகுதிகளின் `from`/`to`, வார/மாத `ingresses[].iso`) = **உண்மையான பெயர்ச்சி நாள்** (`rashiIngressAt`, வினாடி bisect) — கோசார அட்டவணையின் அதே நாள்; முன்பு "06:00 நிலை மாறிய நாள்" (ஒரு நாள் தள்ளி). `audit-2026-12-04-links.md` #12.
நாள் பலனின் பஞ்சாங்கம்/அதிர்ஷ்ட எண்/திதிக் குறிப்பு = உதய கால நிலை (தினப்பலனின் அதே மதிப்பு). #21.
