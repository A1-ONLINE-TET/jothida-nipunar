# 09 · திருமணப் பொருத்தம் (computePorutham)

**வேலை:** இரு பிறப்புகள் → தசவிதப் பொருத்தம் + 36 குணம் + தோஷ ஒப்பீடு + தசா-பொருத்தம் + இருவரின் திருமணப் பலன் + பொதுச் சாதகக் காலம் → **ஒரே இறுதித் தீர்ப்பு** (`verdict.label`). திரை + PDF (16) இரண்டும் இதிலிருந்து.
**உள்ளீடு:** `bride`, `groom` = {dobISO, time24, lat, lon, tz, gender, timeGiven, name} (`PoruthPerson` படிவம்: சேமித்த ஜாதகச் சில்லு / தட்டச்சு / Nominatim இடம்; lat/lon இல்லையேல் சென்னை + `notes`), `ayanamsaKey`.

## கணக்கீட்டுச் சங்கிலி (`computePorutham(bride, groom, ayanamsaKey, {brideTime, groomTime})`)
1. `buildHoroscope` ×2 (+ நேரம் தெரியாதபோது மாதிரி நேரங்கள் → ×3) (01).
2. **`calculate10Porutham(nak1, nak2, rashi1, rashi2)`** (engine) — தினம், கணம் (`GANAM`), மகேந்திரம், ஸ்திரீ தீர்க்கம், யோனி (`YONI`, `YONI_ENEMY_PAIRS`), ராசி (**தமிழ் விதி**: 1, 7–12 (8 தவிர) சுபம்; 2–6 அதிபதிகள் நண்பர் எனில்), ராசி அதிபதி, வசியம் (தமிழ் அட்டவணை), ரஜ்ஜு (`RAJJU_MAP`), வேதை (`VEDHA_PAIRS`) → `ten` {score/max, grade (மதிப்பெண் மட்டும் — திரையில் காட்டாதே), items}.
3. **`calculateAshtakoota`** — 36 குணம் (வர்ணம்/வசியம்/தாரா/யோனி 14×14/மைத்ரி/கணம்/பாகூடம் 2-12,6-8,5-9 (அதிபதி நண்பர் → நீக்கம்)/நாடி (ஒரே ராசி வேறு நட்சத்திரம் → நீக்கம்)) → `guna36` (மதிப்பெண்ணில் சேராது).
4. **தோஷங்கள்:** `detectChevvaiDosham` ×2 → `chevvai {bride, groom}` + `chevvaiDetail` (இடம் 2,4,7,8,12; தணிப்பு) · `detectKalaSarpa` · `calcPapaSamyam` (பாப சாம்யம்; மதிப்பெண்ணில் இல்லை) · `calcSadeSati` இப்போது.
5. **தசா-பொருத்தம்:** `calculateDasha` ×2 → `dashaCompat` (நடப்பு தசை, `bhuktis` `fav` = 7/2-ஆம் அதிபதி/காரகன், `sandhi` ஓராண்டில் மாற்றம், `commonBhuktis` ≥60 நாள்).
6. **`poruthamFull`** (compute.js — புதிய விதி இல்லை): `computeFullReport`+`computeIntegrated` (05) → `bride/groom` = keyAreas.marriage தீர்ப்பு+3 காரணி+துணை இயல்பு, 7-ஆம் அதிபதி நிலை, காரகன் (பெண்→குரு/ஆண்→சுக்கிரன்), திருமணத் தூண்டல் காலம் (06 Mode 1), `bullets` 6 (7-ஆம் வீடு/அதிபதி/காரகன்/லக்னாதிபதி/சந்திரன்/2-ஆம்), `planets` அட்டவணை; `compare` = `computeCompare` (17: சந்திரன்/லக்ன இடைவெளி 1-7/3-11/5-9/4-10 நல்லது, 6-8/2-12 கவனம்; ஒருவரின் கிரகம் மற்றவரின் 1/5/7/9…); `commonWindows` (≥45 நாள், ≤3); `tenCalc` (எண்ணிக்கை ÷ 9 — "விளக்கம் வேண்டாம்" விதிக்கு விலக்கு, உரிமையாளர் ஒப்புதல்); `summary`; **`psych`** (2026-12-04 கட்டம் 2 — மனப் பொருத்தம்: `pairPersonality(computePersonality(h1,R1), computePersonality(h2,R2), {a,b})` (15) = சந்திர தத்துவம் × தத்துவம் (`PAIR_EL` 10) + இயல்பு × இயல்பு (`PAIR_Q` 6) + அழுத்தப் பாணி இருவர்; `headline` 3 வகை (ஒத்த / இயல்பாக இணையும் / ஒருவரையொருவர் நிறைவு செய்யும் உணர்வு மொழி) — **மதிப்பெண்/`verdict`-இல் சேராது**, விளக்கம் மட்டும்).
7. **`verdict` (ஒரே வரி):** ≥7/10 + ரஜ்ஜு/நாடி + செவ்வாய் சமநிலை → good (≥9 "சிறப்பான", இல்லையேல் "நல்ல"); ஒன்று குறை/5–6 → care "கவனத்துடன் பொருந்தும்"; <5 அல்லது ரஜ்ஜு+நாடி இரண்டும் → bad "பொருத்தம் குறைவு"; care/bad → "ஜோதிடரிடம் நேரில்". **`verdict.label` மட்டும்** எங்கும் (grade காட்டாதே).
8. **நேரம் தெரியாது:** `timeRange` (00/08/16/23:59 மாதிரி → நட்சத்திர/ராசி சாத்தியங்கள், தசவிதம்/36 குணம் min–max, `varies`) — ஒரே எண்ணாகக் காட்டாதே.
9. `deepSoften`; index.js `/api/porutham`: உரிமம் இல்லையெனில் `desc`/dashaCompat/papaSamyam/chevvai நீக்கி `locked:true` (இலவசம் = மதிப்பெண் + பொருந்துமா + verdict; key = `pairKey`).

## வெளியீடு
`{ ...ten, bride, groom, brideName, groomName, dashaCompat, papaSamyam, chevvai, guna36, timeRange, full {bride, groom, compare, commonWindows, verdict, tenCalc, doshas, chevvaiDetail, intro, summary, psych {headline, lines[2], stress, a, b}}, notes }` → client `apiPorutham`.

## திரையில்
முகப்பு › பொருத்தம் ஓடு → `PoruthPerson` ×2 → `data-porutham-verdict` (முதலில்) · **`-psych`** (மனப் பொருத்தம் — தலைப்பு + 2 வரி + இருவரின் சாராம்சம்/அழுத்தம்) · `-guna` · `-houses` · `-timing` · `-compare` · `-chevvai` · `-doshas` · `-range`; PDF `downloadPoruthamPDF` (16: 7 பகுதி, `poruthamCoverHtml`; 05 திருமண பாவ ஆய்வுக்குள் `மனப் பொருத்தம்` துணைப் பகுதி — பகுதி எண் மாறவில்லை).

## சோதனை
`test-integrated.mjs` ("porutham full", guna36, timeRange), `test-engine.mjs` (27 நட்சத்திர அட்டவணைகள், ராசிப் பொருத்தம் தமிழ் விதி, வசியம்).

## கவனம்
- ஆயுள்/ஆரோக்கிய ஒப்பீடு சேர்க்காதே (Play Store).
- மதிப்பெண் "7/11" துணைத் தகவல்; இறுதிச் சொல் = `verdict.label`.
- **அடுத்த கட்டம் (இல்லை):** மனப் பொருத்தம் (15 × 2 — இருவர் குண/தொடர்பு பாணி).
- **தமிழ் உடைமை வேற்றுமை (2026-12-04):** `taGenitive(name, {noun})` (compute.js) — "கமலா-இன்" → "கமலாவின்", "முருகன்-இன்" → "முருகனின்", ராசி "மேஷம்" → "மேஷத்தின்" (`noun:true`); தமிழ் அல்லாத பெயர் → "{பெயர்} அவர்களின்". `poruthamFull` ஒப்பீட்டு வரிகள், வசிய calc, report-doc அதிபதி வரிகள் இதையே பயன்படுத்தும்.

## 2026-12-04 இணைப்பு ஆடிட்
சுருக்கத்தின் "பத்தில் N" — பெயர்ப் பட்டியலும் அதே பத்திலிருந்து (நாடி தனி வரி); தசா பொருத்தம்: நள்ளிரவு 00 மணி = 0 (முன்பு 06:00), வினாடியுடன். ஒவ்வொருவரின் தசை/செவ்வாய்/திருமணத் தீர்ப்பு/காலம் = அவரின் சொந்த ஜாதக அறிக்கை. `audit-2026-12-04-links.md` #11, #17.
கால சர்ப்ப வகை = ஜாதக அறிக்கையின் அதே பெயர் (லக்னத்துடன்); சனி வரிசை: அர்த்தாஷ்டமச் சனியும். #19, #26.

## 2026-12-05 — Swiss நிலைகள்
`/api/porutham` இருவருக்கும் `fetchSwiss` (இணையாக) → `computePorutham(..., { swiss: { bride, groom } })` → `buildHoroscope(b, swiss)`. ஒவ்வொருவரின்
நட்சத்திரம்/பாதம்/லக்னம்/கிரக அட்டவணை = அவரது ஜாதகப் பக்கத்தின் அதே ஜாதகம் (உண்மையான backend-உடன் 55 ஜோடி: 55/55). backend இல்லையேல் in-Worker engine.
"நேரம் தெரியாது" வரம்பு மாதிரிகள் in-Worker engine-இலேயே (நாள் முழுவதற்குமான வரம்பு — எல்லை நுணுக்கம் பொருட்படாது). சோதனை `test-audit-links.mjs` §5.
செவ்வாய் தோஷம் இல்லாதபோது `severityText` காலி.
