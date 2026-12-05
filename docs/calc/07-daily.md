# 07 · தினப்பலன் (computeDailyBundle)

**வேலை:** ஒரு நாளுக்கு (இயல்பு: இன்று, IST) ஜாதகம் சார்ந்த நிலை: முடிவு, இப்போது ஹோரை, நல்ல/தவிர்க்க நேரம், செய்யவேண்டியவை, இந்தக் காலம் (தசை/ஏழரைச் சனி/தாரா/குரு), பஞ்சாங்கம், அதிர்ஷ்டம், கோசாரம் — 8 அட்டை. Push/WhatsApp செய்திகளும் (push.js, wa-daily.js) இதே கூறுகளை.
**உள்ளீடு:** `h` (01), `dashaData` (02), `birth`, `targetDateISO` (விருப்பம்).

## கணக்கீட்டுச் சங்கிலி (`computeDailyBundle(h, dasha, birth, targetDateISO)`)
1. நாள் = `targetDateISO` அல்லது `civilNow()`; `calcSunriseSunset` ×3 (இன்று/நேற்று/நாளை — உதய காலத் திதி, தியாஜ்யம் எல்லை).
2. **கோசாரம்:** `getTodayTranist` (அன்றைய கிரக நிலை, engine) → `calculateGochara` (`GOCHARA_RULES` சுப வீடு + வேதை `GOCHARA_VEDHA`/`isVedhaExempt`) → ஒவ்வொரு வரிக்கும் `getAshtakavargaTransitScore` (`calcAshtakavarga` raw bindu + கக்ஷ்யா) · `calcDoubleTransit` (குரு+சனி இரட்டைக் கோசாரம் → "இந்தக் காலம்" அட்டை).
3. **தாரா/சனி/குரு:** `calcTaraBala` (பிறப்பு நட்சத்திரத்திலிருந்து 9-சுழற்சி, சந்திராஷ்டமம்) · `calcSadeSati` · `calcGuruPeyarchi`.
4. **நேரம்:** `calcMuhurtham` (ராகு/எம/குளிகை `RAHU_KALAM_SEG…`, நல்ல நேரம் = கௌரி பகுதிகள் − தவிர்க்க நேரம் → முரண் இல்லை), `calcTyajyaKalam` (உதய நட்சத்திரம் + அடுத்தது, bisect நிமிடம், நாளுக்குள்), `brahmaMuhurtham` (உதயம் −96..−48 நிமி), `moonRiseSet` (compute.js: சந்திர தீர்க்காம்சம்+அட்சம் → அடிவானம், vratham 0.95° விதி), ஹோரை `calcCurrentHorai`.
5. **அதிர்ஷ்டம்/நியமம்:** `calcDailyLuckyNumbers` (`RASHI_LUCKY`), `getPersonalizedRemedy` (`RASHI_REMEDIES`, `DAY_REMEDIES`, `TITHI_GUIDANCE`).
6. திதி/நட்சத்திரம் = **உதய காலம்** (முகப்பு/நாட்காட்டியுடன் ஒன்றே — client `dayPanchang()` panchang-lite.js அதே விதி); முடிவில் `deepSoften`.
7. index.js `/api/daily`: `withText` (AI தினப்பலன் உரை) = கட்டணம் `verifyPaid(…, "daily")`; இல்லையேல் 402 → engine பகுதிகள் மட்டும்.

## வெளியீடு
`{ daily: { verdict, horai, goodTimes, avoidTimes (ராகு/எம/குளிகை/தியாஜ்யம்), todo, dasha(4 ஓடு), sadeSati, tara, guru, panchang (திதி/நட்சத்திரம்/யோகம்/கரணம் + "… வரை"), muhurtham {brahma, moonrise, moonset, tyajya}, lucky, gochara.results[] (+av), doubleTransit }, text }` → client `apiDaily` → `reviveDates`.

## திரையில்
தினப்பலன் 8 அட்டை (`data-daily-card`: தேதி → இன்றைய நிலை (`data-share` படம்) → செய்யவேண்டியவை → AI (`data-pay-daily`) → இந்தக் காலம் (`data-double-transit`) → பஞ்சாங்கம் (`data-tyajya`) → அதிர்ஷ்டம் → கோசாரம்); `?open=daily&pdf=1` → `downloadDailyPDF`; `openDailyAuto()`.

## சோதனை
`test-integrated.mjs` (தியாஜ்யம், சந்திரோதயம் Drik ≤1 நிமி, திதி மாறும் நேரம்), `test-engine.mjs` (பஞ்சகம் = கிழமை+சந்திரன் ≥300°, அபிஜித் புதன்கிழமை இல்லை, தியாஜ்யம் 6 வரிசை).

## கவனம்
- Worker UTC → `civilNow()` கட்டாயம் (இல்லையேல் 05:30 வரை நேற்று).
- "இன்றைய பலன்" ஒரே இடம் — வேறு அட்டை/ஓடு சேர்க்காதே; தினப்பலன் AI கட்டணம் மட்டும்.

## 2026-12-04 இணைப்பு ஆடிட்
திதிக் குறிப்பு (`remedy.tithiInfo`) உதய காலத் திதிக்கே (திரையில் காட்டும் அதே திதி). `audit-2026-12-04-links.md` #14.
சனியின் கட்டம் (`sadeSati`): 7-ஆம் இடம் = கண்டகச் சனி (`active:true, isEzharai:false`) — பரிகாரத் திட்டம்/அறிக்கையின் அதே நிலை. `audit-2026-12-04-links.md` #19.

## 2026-12-05 தற்போது வசிக்கும் ஊர்
- `computeDailyBundle(h, dasha, birth, targetDateISO, nowPlace)` — `nowPlace = { lat, lon, tzOffset, note }` (விருப்பம்). கொடுத்தால் **"இன்று" பகுதி** அந்த ஊரின் இடம் + மண்டலத்தில்: எந்த நாள் "இன்று" (`civilNow()`), `getTodayTranist`, `calcMuhurtham` (உதயம், ராகு/எம/குளிகை, நல்ல நேரம்), உதய காலத் திதி/நட்சத்திரம்/யோகம்/கரணம், தியாஜ்யம், பிரம்ம முகூர்த்தம், சந்திரோதயம். **பிறப்பு சார்ந்தவை மாறாது:** ஜாதகம் `h`, தசை மரம் (நடப்பு தசை/புக்தி = பிறப்பு மண்டலக் கடிகாரத்தில்), ஜென்ம நட்சத்திரம் (தாரா), ஜென்ம ராசி (கோசார வீடுகள், சந்திராஷ்டமம், ஏழரைச் சனி). முடிவில் `useZone(birth)` மீண்டும்.
- வெளியீட்டில் `place: { lat, lon, off, note }` (nowPlace இருந்தால் மட்டும்) — தினப்பலன் பக்கம்/PDF சாதனத்தில் கணக்கிடும் ஹோரை, திதி முடியும் நேரம் (`dayPanchang(…, off)`), கௌரி இதையே பயன்படுத்தும் (`dailyGeoOf`, App.jsx).
- index.js `/api/daily`: body `nowLat`, `nowLon`, `nowTz` (IANA) → `nowPlaceOf` → `placeWithZone` (`worker/src/place.js`): இடம் + கடிகாரம் ஒரே மண்டலம்; பொருந்தாவிட்டால் சென்னை + IST + `note` (திரையில் ஒரு வரி). இல்லையெனில் முன்பு போலப் பிறந்த இடம்.
- client: `apiDaily(birth, targetISO, withText, pay, now)`; `now` = `nowArg()` (கணக்குப் பக்க அமைப்பு `jn_now_place`; `src/now-place.js`).
- அறிவிப்பு / WhatsApp: சந்தாவின் `geo` = `{ lat, lon, tz? }` (தற்போது வசிக்கும் ஊர், இல்லையேல் பிறந்த ஊர்) → `placeClock` — செய்தியின் நேரங்கள் அந்த ஊரின் கடிகாரத்தில்; 06:00 IST அங்கே முந்தைய நாள் மாலை எனில் (அமெரிக்கா) மறுநாளின் பஞ்சாங்கம் ("நாளைய"). client இப்போது மண்டலத்தையும் அனுப்புகிறது (வெளிநாட்டுப் பிறப்பு, ஊர் அமைக்காதவர் = பிறந்த இடத்தின் மண்டலம் — தினப்பலனின் அதே இடம்). `tz` இல்லாத பழைய பதிவு = IST; இந்தியாவுக்கு வெளியே இருந்தால் சென்னை.
- சோதனை: `test-audit-links.mjs` பகுதி 7 (தினப்பலன் சிங்கப்பூர் = அதே ஊரின் மாத நாட்காட்டி = சாதனக் கணக்கு; ஜாதகப் பகுதி மாறவில்லை), `ui-smoke.mjs` (கணக்கு → ஊர் → முகப்பு/தினப்பலன்/நாட்காட்டி ஒரே உதயம், ராகு காலம், திதி முடியும் நேரம்).
