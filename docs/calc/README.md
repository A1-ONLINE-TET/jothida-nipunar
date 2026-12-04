# docs/calc — கணக்கீட்டுச் சங்கிலி ஆவணங்கள் (வேலை வாரியாக)

**நோக்கம்:** app-இன் ஒவ்வொரு வேலையும் (feature) **நம் கணக்கீடுகள் எவை, எந்தக் கோப்பு/function வழியே, எப்படி இணைந்து** அந்த வேலையைச் செய்கிறது — ஒரு வேலைக்கு ஒரு கோப்பு. வேறு உரையாடலில் (Claude session) அந்த வேலையை மாற்ற/விரிவாக்க/சரிபார்க்க இதை முதலில் படிக்கலாம்.
எழுதியது 2026-12-04 — code-இலிருந்து (grep-ஆல் எடுத்த உண்மை function சங்கிலி), ஊகம் அல்ல. code மாற்றினால் அந்தக் கோப்பையும் புதுப்பி.

## பொதுக் கட்டமைப்பு (எல்லா வேலைக்கும் ஒன்றே)
```
Browser (src/App.jsx + components)  ──api.js (post + Firebase token)──▶  Worker (worker/src/index.js)
   • படிவம், காட்சி, i18n, PDF வரைதல் மட்டும்                      │ normalizeBirth → fetchSwiss (Python backend)
   • engine.js import ❌ (leak சோதனை: dist-இல் "புனர்ப்பு" = 0)     ▼
                                                           worker/src/compute.js  (compute* = ஒவ்வொரு வேலை)
                                                                   │ engine.js / precision.js / deep-analysis.js / life-areas.js /
                                                                   │ psychology.js / jamakkol.js (server-only, pure)
                                                                   ▼
                                                           deepSoften() (src/kind-tone.js — கனிவான தொனி) → JSON → client
```
- **எல்லா வேலையின் அடித்தளம்** = `buildHoroscope(birth, swiss)` (01) → பெரும்பாலானவை அதன் மேல் `computeFullReport` (01) → பின் அந்த வேலையின் engine.
- **நேர மண்டலம்:** ஒவ்வொரு compute function-ம் தொடக்கத்தில் `useZone(birth)`; "இப்போது" = `civilNow()` (UTC Worker-இல் `new Date()` வேண்டாம்).
- **தொனி:** உரைப் புலங்கள் `deepSoften`; client ஒப்பிடும் enum (`PROTECT`) மாறா.
- **காட்சி விதி:** முறை விளக்கம்/சூத்திரம்/% திரையில் இல்லை; தமிழ் மட்டும்; ஆயுள்/மரணம்/கருப் பாலினம்/மருத்துவ முடிவு இல்லை (`worker/src/safety.js`).

## கோப்புப் பட்டியல்
| # | வேலை | கோப்பு | முதன்மை function |
|---|------|--------|-------------------|
| 01 | ஜாதகக் கணக்கு (அடித்தளம்) | `01-horoscope.md` | `buildHoroscope`, `computeFullReport` |
| 02 | தசை (6 முறை) | `02-dasha.md` | `computeDasha`, `computeAltDashas` |
| 03 | கிரக/பாவ பலம், அஷ்டகவர்க்கம் | `03-strength.md` | `calcGrahaBala`…`buildUnifiedStrength`, `calcAshtakavarga` |
| 04 | யோகம் / தோஷம் | `04-yoga-dosha.md` | `detectClassicalYogas`, `detectChevvaiDosham`, `detectKalaSarpa` |
| 05 | 12 வாழ்க்கைப் பிரிவு + ஒருங்கிணைந்த பலன் | `05-life-areas.md` | `analyzeKeyLifeAreas`, `computeIntegrated` |
| 06 | நிகழ்வு காலம் / பின்நோக்கு / நேரத் திருத்தம் | `06-event-timing.md` | `calcEventTiming`, `calcBacktest`, `calcBirthTimeRectification` |
| 07 | தினப்பலன் | `07-daily.md` | `computeDailyBundle` |
| 08 | ஆலோசனை அரட்டை (தேவைப் பதில்) | `08-consultation-chat.md` | `computeConsultation`, `buildAskAnswer` |
| 09 | திருமணப் பொருத்தம் | `09-porutham.md` | `computePorutham` |
| 10 | பரிகாரத் திட்டம் | `10-remedy.md` | `computeRemedyPlan` |
| 11 | முகூர்த்தம் / நாட்காட்டி / பண்டிகை / விரதம் | `11-muhurta-calendar.md` | `computeMonthMuhurta`, `activityFit`, `computeFestivals`, `computeVratham` |
| 12 | 12 ராசி பலன் (இன்று–ஆண்டு) | `12-rasi-palan.md` | `computeRasiPalan`, `computeRasiPeriod` |
| 13 | பிரச்னம் | `13-prashna.md` | `calcPrashnaChart` |
| 14 | ஜாமக்கோள் ஆருடம் | `14-jamakkol.md` | `computeJamakkol` (+ `docs/jamakkol-reference.md`) |
| 15 | ஆளுமை & உள்ளம் | `15-psychology.md` | `computePersonalityReport` |
| 16 | அறிக்கைகள் / PDF (முழு, பிரிவு, ஆண்டு) | `16-reports-pdf.md` | `buildFullReportDoc`, `computeYearlyReport`, `renderDocHtml` |
| 17 | சிறப்புக் கருவிகள் (KP, ஜைமினி, உபக்கிரகம், வீட்டு முறை, கோசார அட்டவணை, ஒப்பீடு…) | `17-special-tools.md` | `computeKp`, `calcJaiminiAnalysis`, `calcHouseCusps`, `calcTransitTable`… |

## வேறு உரையாடலில் பயன்படுத்தும் முறை
1. மாற்ற வேண்டிய வேலையின் கோப்பைப் படி → "சங்கிலி" பகுதியில் எந்த function-ஐத் தொட வேண்டும் எனத் தெரியும்.
2. அதே கோப்பின் "சோதனை" பகுதியில் உள்ள script-ஐ மாற்றத்துக்குப் பின் ஓட்டு (`npm test` எல்லாவற்றையும் ஓட்டும்).
3. புதிய வேலை = புதிய `NN-….md` + இந்த அட்டவணையில் ஒரு வரிசை.

**சரிபார்ப்புப் பதிவு:** `validation-log.md` — உண்மை ஜாதகங்களுடன் engine ஒப்பீடு (blind), காத்திருக்கும் விதி மாற்றங்கள். ஒரு பிரிவைச் சரிபார்த்தால் இங்கே ஒரு வரிசை.

**இணைப்பு ஆடிட் (2026-12-04):** `audit-2026-12-04-links.md` — பகுதிகளுக்கு இடையே ஒரே மதிப்பு வேறாக வந்த 17 இடங்கள் + திருத்தம்; நிரந்தரச் சோதனை `scripts/test-audit-links.mjs`. ஒரு மதிப்பை (தசை, திதி, பெயர்ச்சி நாள்…) இன்னொரு இடத்தில் மீண்டும் காட்டும் எந்த மாற்றத்துக்கும் அங்கே ஒரு சோதனை வரி சேர்.
