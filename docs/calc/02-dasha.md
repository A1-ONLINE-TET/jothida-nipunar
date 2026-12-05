# 02 · தசை — 6 முறை (computeDasha, computeAltDashas)

**வேலை:** பிறப்புச் சந்திரனிலிருந்து தசை/புக்தி/பிரத்யந்தர காலவரிசை; தசை tab-இன் 6 சில்லுகள்; மற்ற வேலைகளுக்கு (07, 08, 06) "நடப்பு தசை".
**உள்ளீடு:** `h` (01) — சந்திரன் `fullLongExact` (துல்லியம்: 0.01° வட்டம் = ±2.7 நாள் பிழை தவிர்க்க), பிறப்பு Date (வினாடி உட்பட), லக்னம்/சூரியன் (சர/நாராயணம்).

## கணக்கீட்டுச் சங்கிலி
- **`computeDasha(h, birth)`** → `calculateDasha` (engine.js) = **விம்சோத்தரி**: நட்சத்திரம் → `NAK_DASHA_MAP` அதிபதி, balance = கழிந்த பகுதி × 120 ஆண்டு விகிதம், மகா→புக்தி→பிரத்யந்தர (365.25 நாள்). வெளியீடு: periods[] + current {md, ad, pd, mdEnd, adEnd}.
- **`computeAltDashas(h, birth)`** → `/api/alt-dashas` (உரிமம் full):
  - `calculateYoginiDasha` (மகா மட்டும்)
  - `calculateAshtottariDasha` (`ashtottari.applicable` குறிப்பு; சனி குழு 3 சம நட்சத்திரம்)
  - `calculateKalachakraDasha` — பராசர அத். 46 v.52–100: நட்சத்திர-பாதம் → சவ்ய/அபசவ்ய → 4 chakra → 9-ராசி வரிசை, பரமாயுள் 100/85/83/86, தேகம்/ஜீவன், gati; + `calcTimeSensitivityScan` → `padaMargin` (≤15 நிமி எனில் குறிப்பு)
  - `calcParasaraCharaDasha` — PVR நரசிம்ம ராவ் விதிகள் 1–6 (seed = லக்னம்/சந்திரன்/சூரியன் அதிபதி வலு; மகா மட்டும்)
  - `calculateNarayanaDasha` — Sanjay Rath 7 worked table golden; சர/ஸ்திர/உபய வரிசை, அந்தர தசை 12 சம பகுதி
  - (பழைய `calcCharaDasha` K.N. ராவ் வகை — report `charaDashaData`)
- **பிற வேலைகளில் தசை:** `vimshottariLordsAt` (06 — மரத்தைக் கட்டாமல் analytical), `calcDashaSandhi` (01, தசை மாற்ற எச்சரிக்கை), `currentDashaInfo` (prompt.js — AI).

## விதிகள் / ஆதாரம்
BPHS (காலசக்கரம் இரு worked example golden), Rath "Crux of Vedic Astrology" (நாராயணம் 40/42 கலம்), PVR pdf (சர). ⚠ காலசக்கரம் பிறப்பு நேரம்/அயனாம்சத்துக்கு மிக உணர்திறன் (1 பாதம் = 3°20′).

## வெளியீடு
`dashaData` (விம்சோத்தரி) report-உடன்; `/api/alt-dashas` → `{ yogini, ashtottari, kalachakra, parachara, narayana }` (Date → ISO).

## திரையில்
ஜாதகம் › **தசை** tab (`data-dasha-system=…`, 6 சில்லு `jn-xscroll`, `dasha.sysHint`); தினப்பலன் "இந்தக் காலம்"; அரட்டை `dashaNowLine`; முழு அறிக்கை அதிகாரம் (தசை–புக்தி 9 புக்தி வரி — `DASHA_SPEECH`).

## சோதனை
`test-engine.mjs` (விம்சோத்தரி 0.0000 நாள் வேறுபாடு, காலசக்கரம்/நாராயணம் golden), `test-integrated.mjs` (தசை வரி தேதியுடன்).

## கவனம்
- விம்சோத்தரி தவிர 5 = உரிமம்; சோதனைக் காலத்தில் திறந்தது.
- நாராயணம்: CLAUDE.md-இல் 2 விளக்க முடியாத கலம் (நேரு சிம்மம், அத். 79 விருச்சிகம்) — விதி மாற்றாதே.

## 2026-12-04 இணைப்பு ஆடிட்
தசை மரத்தைக் கட்டும் எல்லா இடமும் (`computeDasha`, `computeFullReport`, `calcPeriodForecast`, பொருத்தத்தின் தசா பொருத்தம்) ஒரே anchor: துல்லிய சந்திர பாகை (`fullLongExact`) + வினாடி. புதிய இடத்தில் மரம் கட்டினால் அதையே பயன்படுத்து. `audit-2026-12-04-links.md` #9, #11.

## 2026-12-05
- பராசர சர தசை: மூலக் கட்டுரை (PVR நரசிம்ம ராவ்) "12 தசைகள்" மட்டும் வரையறுக்கிறது; இரண்டாம் சுழற்சிக்கு விதி கட்டுரையிலும் இணையத்திலும்
  கிடைக்கவில்லை → ஊகிக்கவில்லை. 12-ஆம் தசை முடிந்திருந்தால் `/api/alt-dashas` `parachara.ended` (முடிவு நாள்) → தசை tab-இல் ஒரு வரி
  (`dasha.pc.ended`, `data-pc-ended`). 200 ஜாதகத்தில் 21 பேருக்கு இது பொருந்தும் (12 தசை மொத்தம் 50–101 ஆண்டு).
- நாராயண தசை: 0 ஆண்டு வரிசைகள் (நீச அதிபதி 1−1; இரண்டாம் சுழற்சி 12−12) பதிலில் இல்லை (engine வெளியீடு மாறவில்லை — `compute.js` வடிகட்டல்).
