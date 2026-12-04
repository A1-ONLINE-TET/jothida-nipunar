# 16 · அறிக்கைகள் / PDF — முழு, பிரிவு, ஆண்டு, பொருத்தம், குறிப்பு, தினப்பலன்

**வேலை:** engine மதிப்புகளை **ஜோதிடர் குரலில்** (AI இல்லை) ஆவணமாக்கி client-இல் PDF (அச்சு window) ஆக்குதல்; உரிமம்/விலை இங்கே.

## கணக்கீட்டுச் சங்கிலி
### அ) முழு ஜாதக அறிக்கை — `/api/report/full` (உரிமம் full/super; சோதனைக் காலம் திறந்தது)
1. `buildHoroscope` → **`buildFullReportDoc(h, birth, {now})`** (`worker/src/report-doc.js`) → `{ title, name, meta {given, ayanamsa…}, chapters[16] }`; chapter = {title, art, sections[{title, blocks[{type: paras|list|table|boxes|chart}]}]}.
2. 16 அதிகாரம் (வரிசை): முகவுரை (`voc()` "{பெயர்} அவர்களே"/"அன்பரே") · பிறப்பு விவரம் & பஞ்சாங்கப் பலன் · ராசி+நவாம்சம்+ஸ்புடம் · லக்னம்–ராசி–நட்சத்திரம் ஆளுமை (`LORD_IN_HOUSE[1][h]`, ஆத்மகாரகன்) · **ஆளுமை & உள்ளம்** (`psych`, 2026-12-04 கட்டம் 2: `computePersonality(h, R)` (15) → சாராம்சம்/பலம்/ஆன்ம நோக்கம்/மேம்பாடு/நடத்தை + `personalityForNeed` உறவு/வேலை/பணம்/உடல் அணுகுமுறை; icon `/pdf/self.webp`) · 9 கிரகம் (`natureLine`, `PLANET_IN_HOUSE`, சூழல், அவஸ்தை) · 12 வீடு (`LORD_IN_HOUSE` 144) · யோகம்/தோஷம் (04) · 12 வாழ்க்கைப் பிரிவு (05 keyAreas + காலங்கள் 06) · தசை–புக்தி (02; `DASHA_SPEECH`, நடப்பு+2 தசைக்கு 9 புக்தி வரி) · கோசாரம் · அஷ்டகவர்க்கம் & பலம் (03) · வர்க்கம் · ஜைமினி/சிறப்பு (17) · பரிகாரம் (10) · முடிவுரை.
3. உரை = **`worker/src/report-text.js`** (12 லக்ன/சந்திர ராசி, 27 நட்சத்திரம், 7 கிழமை, 16 திதி, 27 யோகம், 11 கரணம், 12 வீடு, 9 கிரகம், 144 பாவாதிபதி×வீடு, 7 நிலை, தசை நாதன்); ஒவ்வொரு வாக்கியமும் `P()` = `kindText` + emoji/குறியீடு நீக்கம்; engine காரணிகள் `tidy()` (ரூபா/%/"(8.5/10)" → பேச்சு); அட்டவணைக் கலம் `CELL_WORD` ("பலவீனம்"→"பலம் குறைவு"); தேதி `fmtD`; **முறை விளக்கம் இல்லை**. ~10,800 சொல், ≈50 A4, ≈0.5 வி.
4. client `downloadPDF` (App.jsx) → `apiFullReport` → **`renderDocHtml(doc, {chartSVG, logoUrl, ayanamsaName, origin})`** (`src/report-render.js`): `chartSVGString` (தென்னிந்தியக் கட்டம் — சக்கரங்கள் client-இல்), `pdfShellHtml({pro:true, heroUrl, coverHtml})`, `PDF_PRO_CSS` (ஒரே stylesheet: சின்னம் தலைப்புப் பட்டையில் மட்டும், பகுதித் தலைப்பு எண் பதக்கம், `.box <tone>`, `.olabox`, `table.pt`, `.two`, `.sub-h`), `colorizeSections` palette, படங்கள் `public/pdf/<key>.webp`, `rasi/1..12`, `graha/1..9` (`art` key சேவையகத்திலிருந்து, URL client) → அச்சு window.
### ஆ) பிரிவு அறிக்கை — `downloadAreaPDF` (`CAT_PRODUCT`: marriage/career/finance→wealth/health/education): அந்த அட்டை (05) + தீர்ப்பு, எல்லாக் காரணிகள், காலங்கள், தசை/கோசாரம்/தோஷம், பரிகாரம், engine விரிவுரை (= 08 `/api/ask` பதில்), தசை அட்டவணை → `pdfShell` (hero `/pdf/<areaKey>.webp`).
### இ) ஆண்டு அறிக்கை — `/api/report/yearly` → **`computeYearlyReport(h, birth, year)`** = `calcVarshaphala` (வர்ஷ லக்னம், பிரவேசம், 9 கிரக வீடு) + 12 × `computePeriodForecast` மாதம் (17) + `calcSadeSati`/`calcGuruPeyarchi` → `downloadYearlyPDF` (`yearly.webp`).
### ஈ) பொருத்த PDF — `downloadPoruthamPDF` (09 முடிவு): `poruthamCoverHtml` (ஒரே A4 முகப்பு: தங்க badge-ல் S சின்னம், மாப்பிள்ளை/மணமகள் அட்டைகள், பத்துப் பொருத்த அட்டவணை, "9 / 11" லாரல், `verdict.label` சில்லு, `PORUTHAM_CONTENTS` 8) + `PDF_PORUTHAM_CSS` (`bg.webp`, மரூன்/தங்கம், `.sub-h.groom/.bride`) → 7 பகுதி (விவரம் · தீர்ப்பு · கட்டங்கள்+கிரக அட்டவணை · தசவிதம் நிலை·கணக்கு·பொருள் · தோஷம்+செவ்வாய் விரிவு+தசா-பொருத்தம் · திருமண பாவ ஆய்வு · தசா–புக்தி+சாதகக் காலம் · சுருக்கம்).
### உ) மற்றவை — `downloadShortPDF` (இலவச ஜாதகக் குறிப்பு: பஞ்சாங்கம், கட்டம், கிரக அட்டவணை, தசை — பலன் உரை இல்லை) · `downloadDailyPDF` (`buildDailyPdfHtml`, 07; WhatsApp `?open=daily&pdf=1`) · திருமண விவரக் குறிப்பு `biodata` (client மட்டும், canvas 420px, `jn_biodata_<chartKey>`).

## உரிமம் / விலை
`src/products.js` (full ₹249 · பிரிவு ₹129 · porutham ₹99 · yearly ₹149 · super ₹399 · wa_month ₹49) — client+worker ஒரே அட்டவணை; `worker/src/license.js` HMAC token, **ஜாதகக் குறிக்கு** (`chartKey` = dobISO|HH:MM|lat.2|lon.2; porutham `pairKey`, yearly `yearlyKey`); `licensed(env, lic, want, key)`; Razorpay keys இல்லை → எல்லாம் திறந்தது (சோதனைக் காலம்); TWA-இல் Razorpay இல்லை (Play Billing விதி).

## சோதனை
`test-report.mjs` (3 ஜாதகம்: 16 அதிகாரம் (psych லக்னத்துக்குப் பின், ≥8 பகுதி), Latin/undefined/emoji/கடுஞ்சொல்/சூத்திரம் இல்லை, பெயர் விளிப்பு ≥12, 9 புக்தி வரி, தமிழ் மாதத் தேதி, `renderDocHtml` 2 சக்கரம் + கொடுத்த விவரம் + "சரவண பவ" ஒரு முறை, <600 KB), `test-pay.mjs` (chartKey/sign/parse/trial), scratchpad `render-sample.mjs` + `shot*.mjs` (Playwright, உடைந்த படம் 0). மாதிரி `/home/user/reports/மாதிரி-அறிக்கைகள்/`.

## கவனம்
- PDF இன்னும் தமிழ் மட்டும்; சின்னம் = `public/logo/sathya-astro.webp` (இப்போது தமிழ் நண்பன் badge படம், பெயர் மாறவில்லை).
- பழைய section-builder `downloadPDF`, ஓலை/முருகன்/தெய்வப் படம், "24 மணி சலுகை" timer — மீண்டும் சேர்க்காதே.
- புதிய PDF = அதே class-கள் மட்டும்; புதிய inline நிறம்/பாணி வேண்டாம்; புதிய பிரிவு = `PDF_ART_KEYS` + படம்.


## 2026-12-04 இணைப்பு ஆடிட்
`buildFullReportDoc` "இப்போது" = `civilNow()` (ஜாதகரின் மண்டலம்); ஆண்டுப் பலன் அறிக்கையின் மாதப் பகுதி = நாட்காட்டி மாதம் (28–31 நாள்); சனிப் பெட்டி: ஏழரை/அஷ்டம/அர்த்தாஷ்டம/கண்டகம். `audit-2026-12-04-links.md` #19, #23, #25.
