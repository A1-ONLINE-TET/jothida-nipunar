# 11 · முகூர்த்தம் · நாட்காட்டி · பண்டிகை · விரதம்

**வேலை:** மாதத்தின் ஒவ்வொரு நாளும் சுபமா, எந்த நிகழ்வுக்கு ஏற்றது, ஜாதகருக்குத் தாரா/சந்திராஷ்டமம், தமிழ்த் தேதி, பண்டிகை/விரத நாள்கள் — நாட்காட்டி, முகப்பு பஞ்சாங்க அட்டை (`homeSpecial`), ஒருங்கிணைந்த 12 அட்டை, push/WhatsApp செய்திகள்.
**உள்ளீடு:** year, month (0–11), lat/lon (இயல்பு சென்னை), விருப்பம்: `birthNakIdx` (0–26), `birthMoonRashi` (0–11) — ஜாதகம் இருந்தால் தனிப்பட்ட அடுக்கு.

## கணக்கீட்டுச் சங்கிலி
### அ) `computeMonthMuhurta(year, month, lat, lon, birthNakIdx, birthMoonRashi)` → `/api/muhurta-month`
ஒவ்வொரு நாளுக்கும்:
1. `calcSunriseSunset` → உதய காலத் திதி/நட்சத்திரம்/யோகம்/கரணம் (engine பஞ்சாங்கம்).
2. **`calcMuhurtha`** — `SUBA_NAKSHATRAS`, `SUBA_TITHIS`, `ASUBA_YOGAS`, கிழமை → score (≥60 = நல்ல நாள்), ராகு/எம/குளிகை (`calcInauspiciousTimes`), அபிஜித் (புதன்கிழமை இல்லை).
3. **`checkPanchaka`** — கிழமை விதி + சந்திரன் ≥300° (`PANCHAKA_TYPES`).
4. ஜாதகம் இருந்தால் **`calcTaraBala`** (9-சுழற்சி: `TARA_TYPES`) + சந்திராஷ்டமம் (சந்திர ராசியிலிருந்து 8).
5. **`activityFit`** (`worker/src/muhurta-activities.js`, `ACTIVITIES`: திருமணம் · கிரகப்பிரவேசம் · வாகனம் · பயணம் · தொழில் தொடக்கம் · நகை · பெயர் சூட்டல்) → `fit[k] = {label, verdict good|mid|bad, why ≤4}`. விதி: B.V. Raman "Muhurtha" + Kalaprakasika — இரு நூலும் ஒத்தவை நல்லது/தவிர்ப்பு, ஒன்றில் மட்டும் = mid; ரிக்த திதி/அமாவாசை/விஷ்டி கரணம் எல்லாவற்றுக்கும் தவிர்ப்பு; ஆடி = திருமணம் bad, புரட்டாசி/மார்கழி mid (தமிழ் வழக்கு); பஞ்சகம் → வீடு; சந்திராஷ்டமம் → பயணம் bad/மற்றவை mid; தாரா குறைவு → mid.
6. civil **தமிழ்த் தேதி** `tamilDatesForMonth` (festivals.js; சங்கராந்தி அஸ்தமனத்துக்கு முன் = அன்றே மாதப் பிறப்பு — `calcTamilDate` பிறப்புக் கணத்துக்கு மட்டும்) · `brahma`/`moonrise`/`moonset` (07-இன் அதே helpers).
### ஆ) `computeFestivals(year)` (`worker/src/festivals.js`) → `/api/festivals` — 27 தமிழ்ப் பண்டிகை விதிகள்; **Drik Panchang சென்னை** (`geoname-id=1264527`) 2025–2028 fixture-உடன் பொருந்தியவை மட்டும்.
### இ) `computeVratham(year)` (`worker/src/vratham.js`) → `/api/vratham` — அமாவாசை, பௌர்ணமி, ஏகாதசி (ஸ்மார்த்த), பிரதோஷம், மாத சிவராத்திரி, சங்கடஹர சதுர்த்தி (சந்திரோதய நேரத்துடன், 0.95° விதி), சதுர்த்தி, கிருத்திகை — Drik 2021–2030. **சஷ்டி வேண்டுமென்றே இல்லை** (தமிழ் நாட்காட்டிகள் 1/3 மாதம் வேறுபடும்).

## வெளியீடு
`/api/muhurta-month` → days[] {date, tamilDate, tithi, nakshatra, score, good, panchaka, tara, chandrashtama, fit{}, brahma, moonrise, moonset, rahu/yama/kuligai}; `/api/festivals`, `/api/vratham` → list[] (client `jn_specials` cache, ஆண்டுக்கு ஒரு முறை).

## திரையில்
நாட்காட்டி (`calActivity` சில்லுகள் `data-cal-activity`, கட்டம் `data-act-fit`, நாள் விவரம், "முக்கிய நாட்கள்" `data-act-days`; விரதப் புள்ளிகள் `calVratham`; இணையம் இல்லையெனில் உதய காலத் திதிக் குறிகள்) · முகப்பு அட்டை (இன்றைய விசேஷம் + வரும் வாரம்) · பண்டிகைப் பக்கம் · ஒருங்கிணைந்த 12 அட்டை (30 நாள்) · push `morningMessage`/`eveningMessage`, WhatsApp `dailyMessageText`.

## சோதனை
`test-festivals.mjs` (144, 4 ஆண்டு), `test-vratham.mjs` (2121, Drik 2021–2030), `test-integrated.mjs` (activityFit, naming, சந்திரோதயம்), `test-engine.mjs` (பஞ்சகம், அபிஜித்).

## கவனம்
- ❌ **அமிர்த காலம் / துர்முகூர்த்தம், வாஸ்து/கரி நாள் இன்னும் இல்லை** — ஆதாரங்கள் முரண்/அடைய முடியவில்லை; சரிபார்த்த அட்டவணை கிடைத்த பின் மட்டும் சேர்.
- Drik லாஹிரி 24″ அதிகம் → ராசி மாற்ற **நேரம்** சில நிமி/மணி வேறுபடும், தேதி பொருந்தும்.
- முகப்பு/நாட்காட்டி இணையம் இல்லாமலும் இயங்க வேண்டும் (almanac) — கட்டாய API சார்பு சேர்க்காதே.

## 2026-12-04 இணைப்பு ஆடிட்
`calcMuhurtha` நாளின் திதி/நட்சத்திரம்/யோகம் = **உதய காலம்** (முன்பு 06:00) — முகப்பு `dayPanchang`, தினப்பலன் காட்டும் அதே மதிப்பு; திதிப் பெயர்கள் = engine பட்டியல் (15 பௌர்ணமி, 30 அமாவாசை). `computeMonthMuhurta`: கரணம்/பஞ்சகம் உதய நிலை; சந்திர ராசி/சந்திராஷ்டமம் 06:00 நிலை (வார/மாத கோசாரம், ராசி பலன் பயன்படுத்தும் அதே கணம்). காலை அறிவிப்பு (`push.js`) திதியும் உதய காலம். `audit-2026-12-04-links.md` #15, #16.
வெளிநாட்டு இடம்: `/api/muhurta-month` `tz` (IANA) → நாள் வாரியான offset (`computeMonthMuhurta(..., tzAt)`); இடம் மண்டலத்துடன் பொருந்தாவிட்டால் சென்னை + IST. #24.
