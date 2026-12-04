# 06 · நிகழ்வு காலம் · பின்நோக்கு சரிபார்ப்பு · பிறப்பு நேரத் திருத்தம் / உறுதி

**வேலை:** "எப்போது?" — ஒரு பிரிவின் சாதக/கவனக் காலங்கள் (தேதியுடன்); நடந்த நிகழ்வுகளை ஜாதகம் விளக்குகிறதா (backtest); பிறப்பு நேரம் சரியா/எவ்வளவு உணர்திறன். எல்லாம் **ஒரே தூண்டல் விதி** (`buildActivationWeights`) மேல்.
**உள்ளீடு:** `h`+report (01), பிரிவு (`EVENT_TOPICS` key: marriage, career, children, property, …), நிகழ்வுகள் (backtest/rectify: {type, dateISO} ≤8), ±rangeMin.

## பொது விதி — `buildActivationWeights` (engine.js)
பிரிவின் வீட்டதிபதி/காரகன் → தசை/புக்தி/பிரத்யந்தர அதிபதி எடை + குரு+சனி கோசாரம் (நிகழ்வு வீடு/அதிபதி) + குரு பெயர்ச்சி bonus → score. `calcEventPromise` = ஜாதகத்தில் வாக்கு (promise) உள்ளதா.

## கணக்கீட்டுச் சங்கிலி
| வேலை | compute.js | engine | குறிப்பு |
|------|-----------|--------|----------|
| நிகழ்வு காலம் | `computeEventTiming` → `computeFullReport` → **`calcEventTiming`** | ≤30 நாள் துண்டு windows நீக்கம்; `windows ≤3` {start, end, md, ad, confidence, sub = முதல் பிரத்யந்தர நுண்-காலம்}, `next`, `mood` (health → caution) | 05-இன் timing, 08-இன் `timingLines`, 09 `commonWindows` |
| பின்நோக்கு | `computeBacktest` → `computeFullReport` → **`calcBacktest`** | நிகழ்வு நாளின் md/ad/pd + score + hit (உயர்/நடு/குறை) + percentile (சராசரி நாள்) | கருவிகள் › `backtest` (ஜோதிடர் அடுக்கு) |
| நேரத் திருத்தம் | `computeRectification` → **`calcBirthTimeRectification`** | ±rangeMin 1-நிமி candidate scan; தசை `vimshottariLordsAt` (analytical); வர்க்க bonus 0.5 (D9 7/5-ஆம், D10 10-ஆம்); `given`, `best`+`zone`, `segments` (லக்னம் வாரி), `events`, `skipped`; "YYYY" மட்டும் நிகழ்வு → 4 காலாண்டு × ¼ | **பரிந்துரை மட்டும்**; `applyRectifiedTime` → படிவ நேரம் மாற்றி மீண்டும் கணக்கு |
| நேர உறுதி | `computeTimeSensitivity` → **`calcTimeSensitivityScan`** | ±180 நிமி: லக்னம், சந்திர ராசி/நட்சத்திரம்/பாதம் [முதன்மை] + D9/D10/D60 லக்னம் எத்தனை நிமிடத்தில் மாறும் (bisect வினாடி); `status` ≥15 உறுதி · 5–15 கவனம் · <5 மிக உணர்திறன் | தசை tab `padaMargin`; கட்டம் tab LinkRow |
| வரிசைப் பலன் | `calcSequenceLinkages` (01-இல்) | `SEQUENCE_RULES` | கருவிகள் › `sequence` |

## வெளியீடு / API
`/api/event-timing`, `/api/backtest`, `/api/rectify`, `/api/time-sensitivity` (உரிமம் full தவிர backtest/time-sens சோதனைக் காலம் திறந்தது); client `apiEventTiming/apiBacktest/apiRectify/apiTimeSensitivity`. Date → ISO.

## திரையில்
கருவிகள் › "எப்போது நடக்கும்?" (`eventtiming` பொது; `backtest`, `sequence` ஜோதிடர்) · "பிறப்பு நேரம்" (`timesens`, `rectify` — ஜோதிடர்; நிகழ்வுகள் `jn_rectify_events` சாதனத்தில்) · பலன்கள் அட்டை `data-area-timing` · அரட்டை `◆ எப்போது`.

## சோதனை
`test-engine.mjs` (தூண்டல் எடை golden, `vimshottariLordsAt` = `calculateDasha`), `test-integrated.mjs` (நேரத் திருத்தம், Mode 2 காலம், ஆண்டு-மட்டும் நிகழ்வு).

## கவனம்
- Scan in-Worker engine-இல் (Swiss அல்ல — ≤0.05° பொருட்படாது).
- திரையில் "தூண்டல்", "காலம்" சொற்கள் (activation/window வேண்டாம்); score/சூத்திரம் காட்டாதே.
- குடும்பம்/சுயம்/ஆன்மீகம் → `CAT_TO_EVENT` இல்லை → `timingAvailable:false` (08).

## 2026-12-04 — சந்ததி துணை வீடு 9 (validation-log #1)
`EVENT_TOPICS.children.support = [2, 11, 9]` — 9 = 5இலிருந்து 5 (பாவாத் பாவம்); எடை 1.5 (மற்ற துணை அதிபதிகள் போலவே, `buildActivationWeights`). ஆதாரம்: உரிமையாளர் ஜாதகம் — இரு மகன்களும் 9ஆம் அதிபதி தசை/புக்தியில் (செப் 2009 hit 15.3; அக் 2012 முன்பு miss 3.4). 20 ஜாதகச் சோதனைக்குப் பின் எடை/வீடு மாற்றலாம் — ஒரே இடம்.

## 2026-12-04 இணைப்பு ஆடிட்
"அடுத்த காலம்" தேர்வு ஒன்றே: வலுவான மூன்றில் காலவரிசையில் முதலாவது (நம்பிக்கை குறைவானது தவிர்த்து) — `integrate.js` `timing.next` = `ask.js` `timingLines` முதல் வரி. ஒன்றை மாற்றினால் மற்றதையும். `audit-2026-12-04-links.md` #8.
