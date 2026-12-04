# 03 · கிரக / பாவ பலம், அஷ்டகவர்க்கம்

**வேலை:** ஒவ்வொரு கிரகம்/வீடு எவ்வளவு வலு — பல வேலைகளின் எடை (05 காரணி எடை, 10 பரிகாரத் தேர்வு, 15 ஆளுமை "வலுவான/மேம்பாடு கிரகம்", 07 கோசார அஷ்டகவர்க்கம்). எல்லாம் `computeFullReport` (01) உள்ளே.
**உள்ளீடு:** `h.placements`, லக்னம், (சில: நவாம்சம், பிறப்பு நேரம் — கால பலம்).

## கணக்கீட்டுச் சங்கிலி (ஒவ்வொன்றும் engine.js, pure)
| function | என்ன | குறிப்பு |
|----------|------|----------|
| `calcGrahaBala` | ஆட்சி/உச்சம்/நட்பு/பகை/நீசம் (0–10) + அஸ்தங்கம் | `signDignity`, `GRAHA_FRIENDSHIP`, `isCombust` |
| `calcShadbala` | ஷட்பலம்: ஸ்தான (சப்தவர்கஜ `calcSaptavargajaBala` 45/30/20/15/10/4/2 — பராசர 27.2–4), திக் (`DIG_BALA_HOUSES` முழு-ராசி), கால (அயன பலம் ஜாதக அயனாம்சம்), சேஷ்டா (வேக-ஏணி — பராசர அல்ல), நைசர்கிக, திருக் | total/required (300) |
| `calcVimshopakaBala` | 6 வர்க்க எடை (`SHAD_VARGA_WEIGHTS`) /20 | திரை "8/20" (% இல்லை) |
| `calcNavamsaStrength` | நவாம்சத்தில் நிலை (வர்கோத்தமம்) | |
| `calcAvasthas` | பாலாதி (`BALADI_SEQ`), ஜாக்ரதாதி, தீப்தாதி — சாந்த/தீன/கோப பெயர்கள் | |
| `calcBhavaBala` | வீட்டு பலம் (செயலி heuristic: அதிபதி பலம் + குடியிருப்போர் + பார்வை) | |
| `calcFunctionalNature` | லக்னவாரி சுபர்/பாபர்/யோககாரகன் (`housesOwnedBy`) | சொந்த வீட்டு அதிபதி பாபனாக எண்ணப்படுவதில்லை |
| `calcPlanetContext` / `calcConditionalBenefics` | சூழல் (சேர்க்கை, பார்வை, அஸ்தங்கம்) | |
| **`buildUnifiedStrength`** | மேலுள்ள எல்லாவற்றையும் ஒரே `composite` (0–100) + `tier` (மிகப் பலம்…) + reasons | **வரிசை = வலிமை இறங்கு** → 15-இல் `[0]`=வலு, `[last]`=மேம்பாடு |
| `calcAshtakavarga` | BAV (`BAV_RULES` 337), SAV, `givers`, `trikona`/`sodhita` (பராசர அத். 67), `sodhyaPinda`, கக்ஷ்யா (`kakshyaOf`, `kakshyaBindu`) | கோசாரம்: raw bindu (07); ஆயுள்/பலன்: சோதித்தவை |
| `calcGrahaDrishti` / `drishtiVirupa` (precision.js) | பார்வை விருபா + `virupaGrade` | `DRISHTI_RULES`, `CLASSICAL_7` |

## விதிகள் / ஆதாரம்
பராசர ஹோரை (ஷட்பலம் அத். 27, அஷ்டகவர்க்கம் அத். 66–67); CLAUDE.md "மரபுகள்" — திக் பலம் முழு-ராசி ±10 விருபா, சேஷ்டா வேக-ஏணி (20–40 விருபா வேறுபாடு) = அறிந்த மரபு, பிழை அல்ல.

## வெளியீடு
report: `grahaBala[]`, `shadBala`, `vimshopakaData[]`, `navamsaStrength`, `avasthasData`, `bhavaBalaData`, `functionalNature`, `unifiedStrength[]` (ta, rashi, house, composite, tier, flags, reasons, sources), `ashtakavargaData` (bav, sav, sodhita, sodhyaPinda…), `drishtiData`.

## திரையில்
கருவிகள் › "கிரகங்கள் எவ்வளவு பலம்?" குழு — **ஜோதிடர் அடுக்கு** (`PRO_TOOLS`: grahabala, unified, shadbala, navamsastrength, avasthas, bhavabala, funcnature, planetcontext, drishti, relgraph); அஷ்டகவர்க்கம் `charts` (பொது, இலவசம்). பட்டியல்/அட்டவணையில் "பலவீனம்" → `CELL_WORD` "பலம் குறைவு" (PDF).

## சோதனை
`test-engine.mjs` (அஷ்டகவர்க்க சோதனை கையால் கணக்கிட்ட cases + 1981 golden, D60, ஷட்பலம் scale), `test-swiss-cross.mjs`.

## கவனம்
- % சூத்திரம் திரையில் வேண்டாம் (2026-12-04: shodashavarga "(40%)" நீக்கப்பட்டது).
- ரத்தினப் பரிந்துரை `remedy.js`-இல் மட்டும்.
