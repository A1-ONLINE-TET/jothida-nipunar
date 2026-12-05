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
