# 05 · 12 வாழ்க்கைப் பிரிவு + ஒருங்கிணைந்த பலன் (keyAreas, computeIntegrated)

**வேலை:** திருமணம்/தொழில்/ஆரோக்கியம்/செல்வம்/கல்வி/குழந்தை/குடும்பம்/சொத்து/வணிகம்/வெளிநாடு/சுயம்/ஆன்மீகம் — ஒவ்வொன்றுக்கும் தீர்ப்பு + காரணிகள் + காலம்; அத்துடன் 6 கருவி அட்டைகள் (18 block). பலன்கள் tab, சுருக்கம், அரட்டை (08), PDF (16), பொருத்தம் (09) எல்லாம் இதையே.

## கணக்கீட்டுச் சங்கிலி
1. **`analyzeKeyLifeAreas(h, ctx)`** (`src/deep-analysis.js`) → marriage · health · career (அங்கேயே) + **`analyzeExtendedAreas`** (`src/life-areas.js`): `analyzeChildren` (அத். 16 + சப்தாம்சம்), `analyzeEducation` (அத். 7, 12.5, சரஸ்வதி/புத-ஆதித்ய, D24), `analyzeWealth` (அத். 13, 22, 41.16, 42 தரித்திர, D2), `analyzeProperty` (அத். 15, D4), `analyzeForeign` (23.11–12 + 9/12), `analyzeBusiness` (7/10/11 அதிபதிகள், புதன், அமாத்யகாரகன், D10), `analyzeFamily` (15.6–7, 20.3–11, D12), `analyzeSelf` (12.1–7, காரகாம்சம், ஆரூட லக்னம்), `analyzeSpirituality` (23.10, 79.2, D20).
   - ctx = vargas (D2/D4/D7/D9/D10/D12/D20/D24 + varga லக்னம்), ஆரூட பதங்கள், சர காரகர்கள், யோகங்கள், தசை (எல்லாம் 01/02/03/04-இலிருந்து).
   - ஒவ்வொரு காரணி = `"<காரணம்> — <பலன்>"` எடை ±1/±2 → score → verdict ≥3/≥1/≥−1 (வெளிநாடு/வணிகம்/ஆன்மீகம்: குறைந்த score = "தீமை" அல்ல).
   - இரட்டிப்புக் கணக்கு நீக்கம் (CLAUDE.md audit): காரகன் = 7-ஆம் அதிபதி ஒருமுறை, ராகு/கேது அச்சு…
2. **`computeIntegrated(h, birth, category, {graph, nakBhava})`** (compute.js) → `computeFullReport` → **`buildIntegratedReport`** (`worker/src/integrate.js`, அட்டவணை `worker/src/topics18.js`: 12 life + 6 module):
   - ஒவ்வொரு life block: வீடுகள் (அதிபதி, நிலை, இணைப்புப் பலம், SAV/சோதித்த SAV, குடியிருப்போர்), காரகர், ஆதரவு/எதிர் காரணிகள் (deep-analysis வரம்புகள்), முரண்பாடு+தீர்வு, தசை-புக்தி தொடர்பு (முழு வாக்கியம்), மெதுவான கோசாரம், தோஷம், `verdict` (marriage/health/career → keyAreas அப்படியே; மற்றவை score)
   - **timing** (இரு Mode-இலும்): `calcEventTiming` (06) → {mood, promise, windows ≤3, next}
   - Mode 2 (category இல்லை) கூடுதலாக `overview` = {strong, care, activates, upcoming, doshas, reading 12 வரி}
   - 6 module ctx (`moduleContext`): 12 முகூர்த்தம் = `computeMonthMuhurta` 30 நாள் + இன்றைய நேரம்; 13 ஆன்மீகம்+`computeRemedyPlan` சுருக்கம்; 14 யோகங்கள்; 15 தோஷங்கள்; 16 பலன் = இன்று+`computePeriodForecast` மாதம்+வர்ஷபலன்; 17 பொருத்தம் = `poruthamProfile`; 18 தசை/கோசாரம்/வர்கோத்தமம்/SAV
   - கேட்டால் மட்டும்: `buildRelationshipGraph` (`graph:true`), `computeNakBhava` (`nakBhava:true`) → Mode 2 ≈ 420 ms
   - முடிவில் `deepSoften`.
3. index.js `/api/integrated`: உரிமம் இல்லையெனில் life block-இன் ஆழ்புலங்கள் நீக்கி `locked:true` (இலவசம் = தீர்ப்பு, தொனி, அடுத்த காலம், overview, 6 module, பரிகாரம், தோஷம்).

## வெளியீடு
`/api/integrated` → `{ categories[] | block, overview }`; client `apiIntegrated` → `ensureIntegrated()` (App.jsx — பலன்கள் tab + கருவிகள் › முழுப் பலன் ஒரே ஏற்றம்). `keyAreas` report-உடன் (`bhavaPhalam.areas`, `AREA_ORDER`).

## திரையில்
சுருக்கம் (12 தீர்ப்பு, `data-summary-area`) · **பலன்கள்** (`renderOverview` → 12 `renderAreaCard`/`renderFamilyCard` → 6 `renderModuleCard` → `data-print-view`) · ஒவ்வொரு அட்டையில் `data-area-timing`, `data-kind-line` · கருவிகள் › `integrated` (எல்லாம் விரிந்து).

## சோதனை
`test-life-areas.mjs` (5 ஜாதகம் × 9 பிரிவு invariants + விதித் தூண்டல்கள்), `test-integrated.mjs` (structure, Latin-free, 6 கருவி அட்டை, 9 அரட்டை வழி, Mode 2 overview).

## கவனம்
- **புதிய ஜோதிட விதி இல்லை** integrate.js-இல் — engine மதிப்புகளின் இணைப்பு மட்டும்; விதி = deep-analysis/life-areas.
- `computeRemedyPlan` engine tz-ஐ IST ஆக்கும் → எப்போதும் **கடைசியாக** அழை.
- காரணி உரை "—"க்குப் பின் உள்ளதை மட்டும் பலன்கள் tab காட்டும்.

## குழந்தைப் பிரிவு ஆடிட் 2026-12-04 (உரிமையாளர் ஜாதகம்: விருச்சிக லக்னம், குரு = 5L + புத்திர காரகன் 12இல்; இரு மகன் 2009/2012 — பழைய engine "தடை/தாமதம்" −8)
- **இரட்டிப்பு நீக்கம்** (`analyzeChildren`, `jupIs5L`): விருச்சிக/கும்ப லக்னத்தில் குருவே 5ஆம் அதிபதி — `lordPlacement`-இல் ஒருமுறை; `karakaStrength("குரு")`, D7 குரு, ஜைமினி புத்ரகாரகன் = குரு/5L, D7 5ஆம் அதிபதி = 5L → மீண்டும் எண்ணப்படா (−8 → −2).
- **பலம் = ஷட்பலம்** (`mk(..., {sb:true})` → `strengthSB`: ctx.shadBala total/required ≥1 பலம் · 0.85–1 நடுத்தரம் · <0.85 பலவீனம்) — `calcEventTiming`-இன் அதே அளவீடு (முன்பு grahaBala "எதிரி வீடு 3.5" பலவீனம் vs காலக் கணிப்பு "470/390 பலம்" முரண்). குழந்தைப் பிரிவில் மட்டும்; மற்ற 8 பிரிவு பிரிவு வாரியாகச் சோதித்த பின்.
- **கீழ்த் தீர்ப்புக் காவல்** (`verdictGuarded`, `negSources`): எதிர்க் காரணிகள் ஒரே கிரகத்திலிருந்து மட்டும் எனில் கீழ்த் தீர்ப்பு இல்லை → "நடுத்தரம் — காலம் தசையைப் பொறுத்தது". சுருக்கத்தில் "மருத்துவக் கவனம்" நீக்கம் (Play Store).
- 20 ஜாதகப் பரவல் (scratchpad `scan20.mjs`): முன்பு தாமதம் 6 · நடுத்தரம் 4 · நல்லது 10 → இப்போது 1 · 3 · 16. கால விதி (`computeBacktest children`) உரிமையாளரின் இரு மகன்களைப் பிடிக்கிறது: 2009-09→ சந்திரன்/ராகு 15.3, 2012-01→06 சந்திரன்/குரு 12.4–13.9 (மாதங்கள் உறுதி செய்ய வேண்டும்).
- **எண்ணிக்கை/பாலினம் சொல்லாதே** — பராசர 16.24–32 7–10 மகன் அமைப்புகள் இன்றைய குடும்பங்களுக்குப் பொருந்தா; `familyHealthData.children` "குறியீடு" வரி அப்படியே. உரிமையாளர் "99.99% எண்ணிக்கை" கேட்டது — மறுக்கப்பட்டது; வரம்பு ("1–2") சேர்ப்பது 20 உண்மை ஜாதகச் சோதனைக்குப் பின் மட்டும்.
- ஆதார உரை: archive.org `BPHSEnglish` (Santhanam) அத். 16 — scratchpad `bphs/v1.txt` வரி 10752–11100.

## 2026-12-04 — 9 பிரிவுக்கும் ஷட்பலம்; காரகன் தகுதி (validation-log #2, #3, #4)
- `mk()` இயல்பு `opts = { sb: true }` → `strength()` = ஷட்பலம் (`ctx.shadBala` total/required ≥1 பலம் · 0.85–1 நடுத்தரம் · <0.85 பலம் குறைவு); ctx இல்லையேல் grahaBala. deep-analysis (திருமணம்/ஆரோக்கியம்/தொழில்) `strengthLevel` இப்போது அதே அளவீடு (`useShadbala(ctx.shadBala)` — `analyzeKeyLifeAreas` தொடக்கத்தில் set, முடிவில் null). → ஒரு கிரகத்தின் பலம் 12 பிரிவிலும், காலக் கணிப்பிலும் ஒன்றே.
- `karakaStrength`: காரகன் 6/8/12-இல் இருந்தும் ஆட்சி/உச்சம் (அஸ்தங்கம் இல்லாமல்) → −1 மட்டும், உரை "…ஆனால் உச்சம் — பலன் முயற்சியால் வெளிப்படும்" (அதிபதிகளுக்கு 2026-12-01 ஆடிட் வைத்த "ஆட்சி/உச்ச வீட்டில் துஷ்டானமாயினும் தண்டனை இல்லை" விதியின் காரக வடிவம்).
- ⚠ ஷட்பலம் ≥1.0 = பாரம்பரிய வரம்பு; 20 ஜாதகப் பரவலில் (`scan20`) நல்ல தீர்ப்புகள் அதிகரித்தன (16/20 குழந்தைப் பிரிவு) — பரவல் சாய்ந்தால் வரம்பை 1.1-க்கு உயர்த்துவது ஒரு வழி; மாற்ற = `strengthSB` + deep-analysis `strengthLevel` இரு இடம்.
- தொழில் (deep-analysis `analyzeCareer`): `CAREER_FIELDS["சூரியன்"]` + "மருத்துவம்"; மருத்துவச் சாய்வு வரி = ≥2 குறி (6ஆம் அதிபதி லக்னத்தில் · செவ்வாய் 1/10-இல் அல்லது 10ஆம் அதிபதி · சூரியன் 10ஆம் அதிபதி/10-இல் · கேது 5/10-இல்), எடை 0 — தீர்ப்பு மாறாது, துறை வரி மட்டும்.
