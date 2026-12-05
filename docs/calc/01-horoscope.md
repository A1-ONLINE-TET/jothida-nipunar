# 01 · ஜாதகக் கணக்கு — அடித்தளம் (buildHoroscope → computeFullReport)

**வேலை:** பிறப்பு விவரத்திலிருந்து கிரக/லக்ன நிலைகள் + ஒவ்வொரு வேலையும் பயன்படுத்தும் முழு `report` பொருளை உருவாக்குதல். **மற்ற எல்லா ஆவணங்களும் இதன் மேல்.**
**உள்ளீடு:** `birth = { dobISO, time24 (HH:MM[:SS]), lat, lon, tz (IANA), tzOffset, ayanamsaKey (lahiri|kp|raman|fagan_bradley|yukteshwar), nodeType, name, gender }` — `normalizeBirth` (index.js) வினாடி/மண்டலத்தைச் சரிசெய்யும்.

## கணக்கீட்டுச் சங்கிலி
1. **`fetchSwiss(env, birth)`** (index.js) → Python backend (`jothida-api`, pyswisseph) → கிரக தீர்க்காம்சம், லக்னம், MC/ARMC/obliquity, `fullLongExact`. தோல்வி/401 → `null` → in-Worker engine fallback (`source` புலத்தில் தெரியும்).
2. **`buildHoroscope(birth, swiss)`** (compute.js) → `useZone(birth)` → Swiss இருந்தால் `parseBackendResponse`, இல்லையேல் **`generateHoroscope`** (engine.js: Meeus சூரியன்/சந்திரன், JPL Kepler கிரகங்கள், ΔT, லாஹிரி அயனாம்சம் `ayanamsaAt`, `jdUtOf`) → `enrichPlacementsWithStates` (அட்ச ரேகை, வேகம், வக்ரம், நிலைத்த நிலை, அஸ்தங்கம் `isCombust`, மூலத்திரிகோணம்) → `h` = { placements[] (ta, rashiIdx, degExact, fullLong, house, nakIdx/nakshatraTa, pada, motion…), lagnaName, lagnaDeg, lagnaNakshatra, moonRashi, nakshatra, mcFullLong, armc, obliquity }.
3. **`computeFullReport(h, birth)`** — ஒரே இடத்தில் எல்லாம் (உண்மை அழைப்புகள்):
   - **தசை:** `calculateDasha` (விம்சோத்தரி, `fullLongExact`) · `calcDashaSandhi`
   - **வர்க்கம்:** `calculateNavamsa` (D9) · `calcD2Hora` · `calcD3Drekkana` · `calcD4Chaturthamsa` · `calcD7Saptamsa` · `calcD10Dasamsa` · `calcD12Dwadasamsa` · D16/D20/D24/D27/D30/D40/D45 · `calcD60Shashtiamsa` · `calcVimshopakaBala`
   - **பலம்:** `calcGrahaBala` · `calcShadbala` · `calcNavamsaStrength` · `calcAvasthas` · `calcBhavaBala` · `calcFunctionalNature` · `calcPlanetContext` · `buildUnifiedStrength` (→ 03)
   - **யோகம்/தோஷம்:** `detectMahapurushaYogas` · `detectClassicalYogas` · `detectChevvaiDosham` · `detectKalaSarpa` · `checkPushkaraMrityu` (→ 04)
   - **பார்வை/வீடு:** `calcGrahaDrishti` · `calcBhavaChart` · `calcHouseCusps` (whole/equal/sripati/placidus) → `houseSystems`
   - **ஜைமினி/சிறப்பு:** `calcJaiminiAnalysis` (சர காரகர், ஆரூடம், அர்கலா) · `calcUpagrahas` · `calcSudarshanaChakra` · `calcMarakaBadhaka` · `calcSequenceLinkages` · `calcGulikaPosition` · `calcTamilDate` · `computeKp` (→ 17)
   - **கோசாரம்/நாள்:** `calcVarshaphala` · `calcTransitOverlay` · `calcPlanetTransitAnalysis` · `calcMuhurtha` · `calcInauspiciousTimes`
   - **பரிகாரத் தரவு:** `getRemedies`, `getNakshatraLord`
   - முடிவில் **`deepSoften(R)`**.
4. **`buildCalcRecord`** → `calc` (developer-facing: source, ayanamsa மதிப்பு, jdUt, house system — திரையில் prose-ஆகக் காட்டாதே).

## விதிகள் / ஆதாரம்
- அயனாம்சம்: லாஹிரி = IAE/Swiss வரையறை; மற்ற 4 = லாஹிரி + நிலையான offset (CLAUDE.md "அயனாம்சம்"). ராகு/கேது `NODE_TYPE="mean"`.
- துல்லியம்: 303 பிறப்பு Swiss cross-check (≤0.05°), ephemeris ref (`scripts/fixtures/*`).

## வெளியீடு
`/api/compute` → `{ source, report, calc }`; client `apiCompute` → `reviveDates`. `report` keys: chartMeta, horoscope, navamsaData, d2…d60, jaiminiData, arudhaPadasData, charaDashaData, varshaphalaData, bhavaChart, houseSystems, kp, upagrahas, sudarshana, grahaBala, shadBala, vimshopakaData, navamsaStrength, avasthasData, functionalNature, marakaBadhaka, ashtakavargaData, pushkaraMrityu, bhavaBalaData, unifiedStrength, mahapurushaYogas, classicalYogas, kalaSarpa, …

## திரையில்
ஜாதகம் › சுருக்கம்/கட்டம்/கருவிகள் (App.jsx `computeChart` → `apiCompute`); PDF-களின் அடிப்படை.

## சோதனை
`scripts/test-engine.mjs` (307 golden), `test-swiss-cross.mjs` (27,876), `test-ephemeris.mjs`, `test-precision.mjs`. Swiss-க்கு Render logs `GET /api/horoscope 200`.

## கவனம்
- `computeFullReport` ≈ 0.5 வி — பல வேலைகள் இதை மீண்டும் அழைக்கின்றன (05, 06, 15); cache வேண்டுமெனில் இங்கே.
- JSON `null` → `Number(null)===0`; விருப்ப எண் = `typeof v === "number"`.
- Worker JSON-இல் Date → ISO; client `reviveDates`.

## 2026-12-04 இணைப்பு ஆடிட்
Swiss பாதை: ராசிக்குள் பாகை `fullLongExact`-இலிருந்து (வர்க்கங்கள் இரு பாதையிலும் ஒன்றே), லக்னம் 6 தசமம் + ராசிக்குள் clamp, 15-ஆம் திதி பக்ஷத்தால் பௌர்ணமி/அமாவாசை, ஆரூட/உபபத லக்னம். backend நகல் `jothida-api/app.py` அதே மாற்றம் பெற வேண்டும். விவரம்: `audit-2026-12-04-links.md` #1–4.

## 2026-12-05 துல்லியம் — Swiss தரவுக் கோப்புகள்
- backend (`jothida-api/app.py` = இந்த repo-வின் `horoscope_api.py`) இப்போது `ephe/sepl_18.se1` + `ephe/semo_18.se1` (Swiss Ephemeris தரவு, 1800–2399) கொண்டு
  கணக்கிடுகிறது; பதிலின் `ephemeris_files` = `"swieph"` (கோப்புகள்) / `"moshier"` (கோப்பு இல்லாத மாற்று வழி). முன்பு எப்போதும் Moshier —
  சந்திரன் ≤2.8″, செவ்வாய் ≤1.1″ வேறுபாடு (3000 நாள் ஒப்பீடு) → தசைத் தேதிகள் அரை நாள் வரை நகரும்.
- ஒவ்வொரு கிரகத்துக்கும் `latitude` (அட்ச ரேகை) இப்போது backend அனுப்புகிறது (parser `placement.lat` — முன்பு Swiss பாதையில் null).
- உண்மையான backend-ஐ உள்ளூரில் ஓட்டி (pyswisseph 2.10.3.2) 300 பிறப்புக்கு Swiss பாதை ↔ in-Worker பாதை ஒப்பிடப்பட்டது: புல அமைப்பு ஒன்றே,
  2700 கிரக நிலையில் 3 எல்லை வேறுபாடு (engine ≤0.05° — எதிர்பார்த்தது), அறிக்கை பிழையின்றி. scratch: `swiss/live.mjs`.
- `normalizeBirth`: உண்மையான நாள்காட்டித் தேதி மட்டும் (30 பிப்ரவரி → 400).

## 2026-12-05 முழுமையாக Swiss — கோசாரம்/பஞ்சாங்கக் கணங்களுக்கும் (ephemeris grid)
**உரிமையாளர் முடிவு:** Swiss Ephemeris-ஐ முழுமையாகப் பயன்படுத்துவது; வளர்ச்சிக்குப் பின் Astrodienst வாழ்நாள் உரிமம் (CHF 700 ≈ ₹75,000) வாங்குவது. JPL/Skyfield மாற்றுத் திட்டம் கைவிடப்பட்டது.
**பிரச்சினை:** பிறப்பு ஜாதகம் மட்டும் Swiss; engine மதிப்பிடும் மற்ற எல்லாக் கணங்களும் (இன்றைய கோசாரம், திதி/நட்சத்திர முடிவு நேரம், முகூர்த்த நாட்கள், பண்டிகை/விரத விதிகள், கோசார அட்டவணை, பெயர்ச்சி நாள், பிரச்னம்/ஜாமக்கோள், அறிவிப்பு/WhatsApp பஞ்சாங்கம்) `generateHoroscope` = Meeus (சந்திரன் ≤0.012°, செவ்வாய் ≤0.05° → திதி முடிவு ≈1.5 நிமி, செவ்வாய் பெயர்ச்சி ≈2 மணி வேறுபாடு).
**தீர்வு (HTTP அழைப்பு ஒன்றே, ஒவ்வொரு கணத்துக்கும் அல்ல):**
1. backend `GET /api/positions?start=<JD UT>&step=0.25&n=<≤1600>&node=mean` (`positions_grid`, app.py = `horoscope_api.py`) → 8 உடலின் (சூரியன்…சனி, ராகு) லாஹிரி sidereal தீர்க்காம்சம் 6 மணி இடைவெளியில்; ஒரு நாள்காட்டி ஆண்டு = 1461 புள்ளி ≈110 KB ≈100 ms (`ephemeris_files` swieph/moshier).
2. `worker/src/ephgrid.js` `ephGridYears(env, years)`: ஆண்டு வாரியாக எடுத்து (KV `RL` இருந்தால் `eph:v1:<ஆண்டு>` 90 நாள் cache; isolate நினைவகத்தில் ≤14 ஆண்டு, இன்றைய ஆண்டு நீக்கப்படாது) → engine `buildEphemerisSegment(raw)` = ஒவ்வொரு புள்ளியிலும் (Swiss − Meeus) வேறுபாடு (`Float64Array`, ≈60 ms/ஆண்டு) → `setEphemerisGrid({segments})` = cache-இல் உள்ள **எல்லா** ஆண்டுகளின் ஒன்றிணைப்பு (ஒரு பாதை புதிய ஆண்டை ஏற்றும்போது மற்றொரு கணக்கின் ஆண்டு நீங்காது).
3. engine `generateHoroscope`: `ephGridDelta(JD)` = நேர்கோட்டு இடைச்செருகல் → சூரியன்/சந்திரன்/5 கிரகம்/ராகு தீர்க்காம்சத்தில் கூட்டல் (கேது = ராகு+180); நாள் வேகத்துக்கும் (T+1) அதே திருத்தம் (segment முடிவில் நிலையானது) — திருத்திய − திருத்தாத கலப்பு இல்லை. லக்னம் மாறவில்லை (≤0.005°; பிறப்பு லக்னம் Swiss). வெளியீட்டில் `ephCorrected`. எல்லா அயனாம்சத்துக்கும் ஒரே grid (ஒவ்வொன்றும் லாஹிரி + மாறிலி — engine/Swiss இரண்டிலும்). grid-க்கு வெளியே → Meeus அப்படியே (byte-identical).
4. index.js: ஒவ்வொரு பிறப்புப் பாதையும் (`fetchSwiss` வழியே) இன்று −31…+400 நாள்; தினப்பலன் target ±45; period-forecast start +40; transit-table/muhurta-month மாதம் ±45; rasi-palan ±3; rasi-period ஆண்டு 370; festivals/vratham ஆண்டு−1…+1; year-timeline/yearly அந்த ஆண்டு +400; time-sensitivity/rectify பிறந்த ஆண்டு (natal scan Swiss-இல்); jamakkol/`/api/engine` (பிரச்னம்) இன்று ±2; `scheduled()` (push/WA) இன்று ±2. `/api/compute` `calc.transits = {source:"swiss-grid"|"local", years}`.
**அளவு:** `scripts/gen-swiss-grid-ref.py` → `fixtures/swiss-grid-ref.json` (2025-12 + 2026 grid, 434 கணம் + 40 வெளியே) · `scripts/test-eph-grid.mjs` (`npm test`): grid-உடன் Swiss வேறுபாடு **≤0.00002°** (எல்லா உடலும்; TOL 0.0002), grid இல்லாமல் பழைய engine அப்படியே, segment எல்லை/இரு segment/தவறான உள்ளீடு. உள்ளூர் backend-உடன் e2e (scratch `e2e-grid.mjs`): தியாஜ்யம் 16:07→16:09 போன்ற நிமிட மாற்றங்கள்; பண்டிகை/விரதத் தேதிகள் மாறவில்லை (எதிர்பார்த்தது).
**வரம்புகள்:** `EPH_GRID="off"` (wrangler var) அணைக்கும்; backend-இல் `/api/positions` இல்லாவிட்டால் (404) அமைதியாக Meeus; event-timing/backtest-இன் பல ஆண்டு கோசார scan ஏற்றிய ஆண்டுகளில் மட்டும் திருத்தம் (மீதி Meeus — குரு/சனி ≤0.01° = சில மணி; காலங்கள் தசை சார்ந்தவை); **client almanac-உம் grid-இல் (அதே நாள், உரிமையாளர்: "செய்"):** `POST /api/eph-grid {from, days}` (index.js) → `ephGridWindow` (ephgrid.js) → engine `ephGridSlice` = 93 நாள் window-இன் வேறுபாடுகள் மட்டும் (`{jd0, step, n, d[]}` ≈25 KB; எண்கள் — விதி இல்லை) → `src/eph-grid-client.js`: `loadEphGrid()` (main.jsx, React-க்கு முன் — `localStorage` `jn_eph_grid_v1`) + `refreshEphGrid()` (4 வி பின்; window 60 நாள் பழையானால் மீண்டும்) → `almanac.setEphemerisGrid` → முகப்பு அட்டை/நாட்காட்டி fallback/ஹோரை எல்லாம் சேவையகத்தின் நிமிடமே; `jn-eph-grid` event → App.jsx `homeToday` மறுகணக்கு (`ephTick`). offline/முதல் fetch முன்/window-க்கு வெளியே → Meeus (முகப்பு offline விதி மீறப்படவில்லை). சோதனை `test-eph-grid.mjs` பகுதி 8 (slice-only == முழு grid, JSON round trip).
