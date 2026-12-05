# 07 · தினப்பலன் (computeDailyBundle)

**வேலை:** ஒரு நாளுக்கு (இயல்பு: இன்று, IST) ஜாதகம் சார்ந்த நிலை: முடிவு, இப்போது ஹோரை, நல்ல/தவிர்க்க நேரம், செய்யவேண்டியவை, இந்தக் காலம் (தசை/ஏழரைச் சனி/தாரா/குரு), பஞ்சாங்கம், அதிர்ஷ்டம், கோசாரம் — 8 அட்டை. Push/WhatsApp செய்திகளும் (push.js, wa-daily.js) இதே கூறுகளை.
**உள்ளீடு:** `h` (01), `dashaData` (02), `birth`, `targetDateISO` (விருப்பம்), `now` (2026-12-05; `/api/daily` body `now:{lat,lon,tz}` → index.js `normalizeNowPlace` → `{lat, lon, tzOffset}` அல்லது null = பிறந்த ஊர்). `now` = பயனர் இன்று இருக்கும் ஊர் (client `src/now-place.js` `todayGeo`): உதயம், நல்ல/தவிர்க்க நேரம், தியாஜ்யம், சந்திரோதயம், "இப்போதைய" கோசாரம் அந்த ஊர்/கடிகாரத்தில் (`setEngineTimezone(now.tzOffset)`); தசை, தாரா பலம், ஏழரைச் சனி, குரு பெயர்ச்சி பிறப்பு விவரத்திலேயே. விதி: |lon/15 − offset| ≤ 3 மணி, |lat| ≤ 66 — இல்லையேல் புறக்கணிப்பு.

## கணக்கீட்டுச் சங்கிலி (`computeDailyBundle(h, dasha, birth, targetDateISO)`)
1. நாள் = `targetDateISO` அல்லது `civilNow()`; `calcSunriseSunset` ×3 (இன்று/நேற்று/நாளை — உதய காலத் திதி, தியாஜ்யம் எல்லை).
2. **கோசாரம்:** `getTodayTranist` (அன்றைய கிரக நிலை, engine) → `calculateGochara` (`GOCHARA_RULES` சுப வீடு + வேதை `GOCHARA_VEDHA`/`isVedhaExempt`) → ஒவ்வொரு வரிக்கும் `getAshtakavargaTransitScore` (`calcAshtakavarga` raw bindu + கக்ஷ்யா) · `calcDoubleTransit` (குரு+சனி இரட்டைக் கோசாரம் → "இந்தக் காலம்" அட்டை).
3. **தாரா/சனி/குரு:** `calcTaraBala` (பிறப்பு நட்சத்திரத்திலிருந்து 9-சுழற்சி, சந்திராஷ்டமம்) · `calcSadeSati` · `calcGuruPeyarchi`.
4. **நேரம்:** `calcMuhurtham` (ராகு/எம/குளிகை `RAHU_KALAM_SEG…`, நல்ல நேரம் = கௌரி பகுதிகள் − தவிர்க்க நேரம் → முரண் இல்லை), `calcTyajyaKalam` (உதய நட்சத்திரம் + அடுத்தது, bisect நிமிடம், நாளுக்குள்), `brahmaMuhurtham` (உதயம் −96..−48 நிமி), `moonRiseSet` (compute.js: சந்திர தீர்க்காம்சம்+அட்சம் → அடிவானம், vratham 0.95° விதி), ஹோரை `calcCurrentHorai`.
5. **அதிர்ஷ்டம்/நியமம்:** `calcDailyLuckyNumbers` (`RASHI_LUCKY`), `getPersonalizedRemedy` (`RASHI_REMEDIES`, `DAY_REMEDIES`, `TITHI_GUIDANCE`).
6. திதி/நட்சத்திரம் = **உதய காலம்** (முகப்பு/நாட்காட்டியுடன் ஒன்றே — client `dayPanchang()` panchang-lite.js அதே விதி); முடிவில் `deepSoften`.
7. **கிரக நிலைகள் (2026-12-05):** இந்த நாளின் எல்லாக் கணங்களும் (கோசாரம், திதி/தியாஜ்யம் எல்லை, சந்திரோதயம்) Swiss grid-இல் — index.js `/api/daily` `ephGridYears(target ±45 நாள்)`; விவரம் `01-horoscope.md` "முழுமையாக Swiss". client அட்டையும் (panchang-lite/almanac) `src/eph-grid-client.js` வழியே அதே grid-இல் (offline எனில் Meeus).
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
