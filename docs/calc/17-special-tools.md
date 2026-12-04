# 17 · சிறப்புக் கருவிகள் — KP, ஜைமினி, உபக்கிரகம், வீட்டு முறை, கோசார அட்டவணை, ஒப்பீடு, ஆண்டுக் காலவரிசை…

**வேலை:** கருவிகள் tab-இன் நிபுணக் கருவிகள் (பெரும்பாலும் `PRO_TOOLS` — "ஜோதிடர் கருவிகள் காட்டு" toggle-க்குப் பின்னால்; 2026-12-04 இரு அடுக்கு). ஒவ்வொன்றும் 01-இன் மேல் ஒரு pure engine function.

| கருவி (`advancedView`) | compute / engine | என்ன | ஆதாரம் / குறிப்பு | அடுக்கு |
|------------------------|------------------|------|-------------------|---------|
| `kp` | `computeKp` (`worker/src/kp.js`; 01-இல்) — `houseSystems.placidus` cusps + `getNakshatraLord` + `subLordOf` (precision.js) | கிரக ராசி/நட்சத்திர/துணை அதிபதி, 12 cusp அதிபதி, பாவக் காரகர் A/B/C/D (KP Reader VI), இப்போதைய ஆளும் கிரகங்கள், காரகர் ∩ ஆளும் = வலுவானவை | 249 அட்டவணை/cuspal interlinks/ராகு-கேது பிரதிநிதித்துவம் **இல்லை** | ஜோதிடர் |
| `jaimini` | `calcJaiminiAnalysis` = `calcCharaKarakas` (7-காரகம், `KARAKA_NAMES`), `calcAllArudhaPadas`/`calcArudhaLagna` (`ARUDHA_PADA_NAMES`), `calcArgala`, `calcRashiDrishti`/`planetsAspectingSign`, `calcUpapadaLagna` | சர காரகர், ஆரூடம், அர்கலா, ராசிப் பார்வை | 8-காரகம் அல்ல (மரபு); ஆத்மகாரகன் → 15 | ஜோதிடர் |
| `upagrahas` | `calcUpagrahas` | தூமம்/வியதீபாதம்/பரிவேஷம்/இந்திரசாபம்/உபகேது (சூரியன்+133°20′…), காலன்/மிருத்யு/அர்த்தப்பிரகரன்/யமகண்டகன்/குளிகன் (பகுதி தொடக்க லக்னம்), மாந்தி (சனி பகுதி நடு) | பராசர அத். 3 v.61–70 | ஜோதிடர் |
| `sudarshana` | `calcSudarshanaChakra` | லக்னம்/சந்திரன்/சூரியன் 3 வட்டம், ஆண்டு/மாத பாவம், `applicable` | அத். 74; பலன் உரை இல்லை | ஜோதிடர் |
| `bhava` | `calcHouseCusps(system, asc, mc, armc, obliquity, lat)` + `calcBhavaHouses` → `houseSystems {sripati (இயல்பு), placidus, equal}`; `calcBhavaChart` (equal) | பாவ சக்கரம் toggle | Swiss 'O'/'P' ≤0.01°; \|lat\|≥66 → sripati | பொது |
| `divisional`, `d10`, `shodashavarga` | D2…D60 (01) + `calcVimshopakaBala` | வர்க்கக் கட்டங்கள் (`VargaGrid`), வர்கோத்தமம் | D60 பெயர்/இயல்பு பராசர 6.35–38 | divisional பொது; d10/shodashavarga ஜோதிடர் |
| `ashtakavarga` | 03 | SAV/BAV/சோதனை/சோத்ய பிண்டம் | | பொது |
| `transittable` | `computeTransitTable` → `calcTransitTable(year, month, lat, lon, ayanamsa, natal, tz)` | மாதம், ஒவ்வொரு நாள் 06:00 9 கிரகம், பிறப்பு சந்திரன்/லக்னத்திலிருந்து வீடு, ராசி/நட்சத்திர மாற்றம் நிமிட bisect | | ஜோதிடர் |
| `transitoverlay` | `calcTransitOverlay` (01) | இன்றைய கோசாரம் ஜாதகத்தின் மேல் | | பொது |
| `periodforecast` | `computePeriodForecast` → `calcPeriodForecast(natal, period, startISO)` | **பிறப்பு-level** வார/மாத கோசாரம்: ஒவ்வொரு கிரக ராசி/வீடு/பலன் தொடக்கம்–முடிவு, ராசி மாற்றத் தேதி, transit ராசி BAV, தாரா நல்ல/கவன நாள், சந்திராஷ்டமம், தசை/புக்தி மாற்றம் | 12-இன் ராசி-level-ஐ விட ஆழம்; 16 ஆண்டு அறிக்கை ×12 | பொது |
| `varshaphala` | `calcVarshaphala` (01) | வர்ஷ லக்னம், பிரவேசம், 9 கிரக வீடு | | பொது |
| `saniguru` | `calcSadeSati`, `calcGuruPeyarchi` (01/07) | ஏழரைச் சனி கட்டம், குரு பெயர்ச்சி | | பொது |
| `yeartimeline` | `computeYearTimeline(h, birth, startISO)` — `computeDasha` + `calcSadeSati` + `calcGuruPeyarchi` + நாள் வாரியான குரு/சனி/ராகு/கேது பெயர்ச்சி scan | 12 மாதப் பட்டை + முக்கிய நாட்கள் (≈35 ms) | இலவசம் | பொது |
| `nakbhava` | `computeNakBhava` → `calcNakshatraBhavaLinks` | நட்சத்திர அதிபதி ↔ பாவக இணைப்பு (raw bindu + கக்ஷ்யா) | `"error"` sentinel + retry | ஜோதிடர் |
| `relgraph` | `computeRelGraph` → `buildRelationshipGraph` (`worker/src/relgraph.js`) | nodes கிரகம்/வீடு/நட்சத்திரம்/தசை/கோசாரம், edges ஆதிபத்யம்·இருப்பு·பார்வை·சேர்க்கை·பரிவர்த்தனை… | புதிய விதி இல்லை | ஜோதிடர் |
| `compare` | `computeCompare({a, b})` → `computeDasha` ×2 | இரு ஜாதகம்: சுருக்கம், ஒருவரின் கிரகம் மற்றவரின் வீட்டில், ஒரே/எதிர் ராசி, சந்திர/லக்ன இடைவெளி — **தீர்ப்பு உரை இல்லை** | பொருத்தம் தனியே (09) | ஜோதிடர் |
| `sequence` | `calcSequenceLinkages` (`SEQUENCE_RULES`, 01) | வரிசைப் பலன் | | ஜோதிடர் |
| `eventtiming`/`backtest`/`timesens`/`rectify` | 06 | | | eventtiming பொது; மீதி ஜோதிடர் |
| `biodata` | client மட்டும் | திருமண விவரக் குறிப்பு (canvas, localStorage) | சேவையகம் இல்லை | ஜோதிடர் (இலவசம்) |
| `rahukalam`, `muhurtha`, `remedies` | `calcInauspiciousTimes`, `calcMuhurtha` (11), `getRemedies` (10 பொது அட்டவணை) | நாள்/பரிகாரம் குழு | | பொது (இலவசம்) |

## காட்சி விதிகள் (எல்லாக் கருவிக்கும்)
- `<div ref={deepBodyRef} data-deep-body>` உள்ளே; காலி எனில் `deepEmpty` → `common.noData` (`data-deep-empty`). API கருவி = `"loading"/"error"` sentinel + `common.retry`.
- ஒவ்வொரு கருவிப் பக்கத்தின் கீழே `RELATED_TOOLS` 2–3 LinkRow; புதிய கருவி = `DEEP_GROUPS` + `deep.v/d` ×3 + `RELATED_TOOLS` (+ `PRO_TOOLS` எனில் அங்கே + `FREE_TOOLS` எனில் அங்கே).
- சிறப்பு லக்னங்கள் (`calcHoraLagna`, `calcGhatiLagna`) fallback பாதையில் மட்டும் — திரையில் இல்லை.

## சோதனை
`test-swiss-cross.mjs` (cusps O/P, MC/ARMC), `test-integrated.mjs` (KP, rel-graph, year timeline, compare), `test-engine.mjs` (உபக்கிரகம், ஜைமினி, வர்க்கம்), `ui-smoke.mjs` (15 கருவி click, lock/free எண்ணிக்கை).

## 2026-12-04 இணைப்பு ஆடிட்
கோசார அட்டவணை: ஒவ்வொரு ராசி/நட்சத்திரக் கடப்பும் தனித்தனி (வினாடி bisect), நாட்காட்டி மாதச் சாளரம். வார/மாத கோசாரம் + ஆண்டுக் காலவரிசை: பெயர்ச்சி நாள் = அட்டவணையின் அதே நாள் (`rashiIngressAt`); புக்தி முடிவு = தசை மரம். கிருஷ்ணமூர்த்தி: கிழமை அதிபதி உதயத்திலிருந்து. நட்சத்திர-பாவகம்: உப நட்சத்திராதிபதி துல்லிய பாகையிலிருந்து. வர்ஷபலன்: சூரிய மீள் கணம் வினாடிக்கு. `audit-2026-12-04-links.md` #5–7, #9, #10, #12, #13.
ஆண்டுக் காலவரிசை: சனி/ராகு/கேது பெயர்ச்சி நிறம் = கோசார விதி (3, 6, 11); "… நிறைவு" முடியும் கட்டத்தின் பெயரில். வார/மாத கோசாரம்: தாரை = உதய நட்சத்திரம், `TARA_TYPES` பெயர்கள். #20, #22, #28.
