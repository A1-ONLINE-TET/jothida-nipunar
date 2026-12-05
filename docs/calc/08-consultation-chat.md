# 08 · ஆலோசனை அரட்டை / தேவைப் பதில் (computeConsultation + ask.js)

**வேலை:** ஒரு கேள்வி/தேவை (திருமணம் எப்போது? சொத்து சேருமா? …) → engine-இன் எல்லா மதிப்புகளையும் சேர்த்து ஒரே **ஜோதிடர் பதில்** (இலவசம், AI இல்லை); கட்டண "விரிவான பதில்" = AI அதே உண்மைகளை மொழிநடையில்.
**உள்ளீடு:** `birth`, `question`, `lastTopic` (தொடர் கேள்வி), `persona` (தொனி/துறை), `needs.js` `q` (தேவை ஓடு தானாக அனுப்பும் கேள்வி).

## கணக்கீட்டுச் சங்கிலி (index.js `answerQuestion` → `/api/ask`)
1. **`screenQuestion`** (safety.js) — தற்கொலை/ஆயுள்/கருப் பாலினம்/மருத்துவ முடிவு → மறுப்பு/திருப்பு.
2. **`classifyQuestion(question, lastTopic)`** (ask.js) — `TOPICS`/`KEYWORDS` (தமிழ்+ஆங்கிலம்+ஹிந்தி, குறிப்பானவை முதலில்: doshas → yogas (வேறு பிரிவுச் சொல் இருந்தால் அதுவே) → property/business/family/spirituality → marriage…); தலைப்புச் சொல் இல்லாத கேள்வி = தொடர் கேள்வி → `lastTopic`; `isFullReadingQuestion` → `category="general"` + `{full:true}`; persona துறை = தெளிவில்லாத கேள்விக்கு.
3. **`computeConsultation(h, birth, category, {full})`** (compute.js) → `computeFullReport` → `buildIntegratedReport` (05: அந்தப் பிரிவின் block; full → Mode 2 overview = `fullReading`) · `calcEventTiming` (06) · `calcSadeSati` · `calculateGochara`/`getTodayTranist` · **கடைசியாக** `computeRemedyPlan` (10; tz gotcha) → `{ keyAreas, integrated, eventTiming, chevvai, kalaSarpa, sadeSati, yogas, dashaData, remedyPlan, fullReading }`.
4. **`buildAskAnswer(h, dashaData, question, ctx)`** (ask.js) → பிரிவுகள் (வரிசை): `◆ மொத்த நிலை` → `◆ முக்கிய காரணிகள்` (≤4) → (`◆ உடல் இயல்பு`/துணை) → `◆ மேலும் சாதகம் / கவனம்` (ஒருங்கிணைந்த ≤3+3, `isDup` இரட்டிப்பு நீக்கம்) → **`◆ உங்கள் இயல்பு & அணுகுமுறை`** (2026-12-04 கட்டம் 2: `computeConsultation().psychLines` = `personalityForNeed(computePersonality(h, r), category)` (15) — பிரிவு வாரியான 2–3 வரி; தொடர் கேள்வியில் (`followUp`) இல்லை; யோகம்/தோஷம் பிரிவுக்கு இல்லை; முழு வாழ்க்கைப் பலன் கிளையில் `◆ உங்கள் இயல்பு` = சாராம்சம் + நடத்தை) → `◆ எப்போது` (`dashaNowLine` "தற்போது X தசை (… வரை) · Y புக்தி"; `timingLines` = அடுத்த/நடப்புக் காலம் + "மிகச் சாதகமான காலம்"; காலம் இல்லாத பிரிவு → `dashaRelationLines`) → `◆ கவனிக்க வேண்டியவை` → `◆ யோகம்` → `◆ பரிகாரம்` (`planRemedyLines` = தனிப்பட்ட திட்டம் ≤2/≤3; இல்லையேல் "தனிப் பரிகாரம் தேவையில்லை"). தோஷம்/யோகம்/முழு வாழ்க்கை = தனிக் கிளைகள் (`◆ தோஷ நிலை`, `◆ வலுவான பகுதிகள்`, `◆ பிரிவு வாரியாக`…). `deepSoften`.
5. **AI அடுக்கு (கட்டணம் மட்டும்):** `/api/ask-premium` → `verifyPaid(…, "chat")` → `safeAI()` + `AI_GUARDRAILS` + `PERSONA_STYLE` (gemini.js) → AI **engine உண்மைகளை மட்டும்** மொழிநடையில்; தேதி/ரத்தினம் உருவாக்கக் கூடாது → `answerIsUnsafe` → `withSafetyNote` → `tamilOnly/stripLatin`.
6. en/hi: engine தமிழ்ப் பதில் → client `prose.js` DOM மொழிபெயர்ப்பி (`/api/translate`).

## வெளியீடு
`{ category, label, answer (◆ பிரிவுகள் உரை), ai:false|true }` → client `apiAsk`/`apiAskPremium`; ChatScreen `needTitle` முறை (தேவை ஓடு: கேள்வி திரையில் வராது), `lastTopic`, "சேமி" (`jn_readings`), குரல் உள்ளீடு.

## திரையில்
ஆலோசனை 14 தேவை ஓடு + "முழு வாழ்க்கைப் பலன்" + "உங்கள் சொந்தக் கேள்வி" (`openNeed(key, from)`); பலன்கள் அட்டை `data-area-ask`; `chat.aiNotice` (Play Store — நீக்காதே); புகார் இணைப்பு பதில்களின் கீழ் இல்லை (கணக்கு › கருத்து மட்டும்).

## சோதனை
`test-integrated.mjs` (9 அரட்டை வழி, 18 தேவைக் கேள்வி அந்தப் பிரிவாக வகைப்படல், இரட்டிப்பு/முறை வரி இல்லை, தசை வரி தேதியுடன்), `test-safety.mjs` (104), `test-kind-tone.mjs`. 3 ஜாதகம் × 17 தேவை படிக்கும் கருவி: scratchpad `needs/gen.mjs`.

## கவனம் / அடுத்த கட்டம்
- புதிய தேவை = `needs.js` q + `ask.js` TOPICS/KEYWORDS + `topics18.js` + persona key ஒன்றே.
- **இன்னும் இல்லை:** ஒவ்வொரு தேவைப் பதிலிலும் "◆ உங்கள் இயல்பு & அணுகுமுறை" (15-இன் `computePersonality` வரிகள்) — திட்டம் கட்டம் 2.

## உரைத் திருத்தம் 2026-12-04 (ஆடிட் — கணக்கு மாறவில்லை)
- `dashaRelationLines(ig, skipMd)`: தசை = புக்தி ஒரே கிரகம் → ஒரே வரி "நடப்பு X தசை · புக்தி …"; முக்கிய காரணிகளில் "நடப்பு தசை X — …" (life-areas) இருந்தால் அதே X தசை வரி மீண்டும் இல்லை.
- "◆ மேலும் சாதகம் / கவனம்" `isDup`: "நடப்பு … தசை/புக்தி" வரிகள் ஒரே கிரகம் எனில் இரட்டிப்பு; `seen`-இல் "◆ எப்போது" வரிகளும்.
- தோஷக் கேள்வி: கால சர்ப்பம் "(பகுதி)" engine `type`-இலேயே உள்ளது — மீண்டும் சேர்க்காதே; அஷ்டமச்/அர்த்தாஷ்டமச் சனி = "• {phase}: {desc}" (phase ஒரு முறை).
- பரிகாரம் இல்லை வரி: `nn.why`-இல் "தனிப் பரிகாரம் தேவையில்லை" இருந்தால் நீக்கிச் சேர்க்கும். யோகப் பட்டியல்: `y.desc || y.effect` (பஞ்ச மகாபுருஷ யோகங்களுக்கு `effect` மட்டும்).
- "ஆயுள்" சொல் பலன் உரைகளில் எங்கும் இல்லை (Play Store): deep-analysis/life-areas/bhava-phalam/yogas/report-text/remedy — "உடல் உறுதி / நீடித்த ஆரோக்கியம் / நல்வாழ்வு"; வீட்டுப் பெயர் "ஆயுர் பாவம்" மட்டும் அப்படியே.

## "ஏன் இதுவரை நடக்கவில்லை?" — காரணக் கிளை (2026-12-05; உரிமையாளர்: "அதற்குரிய கணக்கீடுகள் கொடுக்க வேண்டும்")
`detectIntent` → `cause` ("ஏன்/காரண/why") + பிரிவு ∈ {marriage, career, wealth, education, children, travel, property, business} → `causeAnswer` (ask.js; முதல் கேள்வி/தொடர் கேள்வி இரண்டிலும்; ஆரோக்கியம்/யோகம்/தோஷம்/பொது → வழக்கமான பதில்). புதிய ஜோதிட விதி இல்லை:
1. **◆ ஜாதகக் காரணங்கள்** = பிரிவு விதியின் எதிர்க் காரணிகள் (`keyAreas[cat].factors` weight<0, ≤4) + `calcEventPromise` `pReasons` − வரிகள் (≤4) — `reasonDup` (ஒரே கிரகம் + அதே வீட்டு எண்கள் = ஒருமுறை), `tidyReason` (எண்/சூத்திரம் நீக்கம்: "(≤24)", "%", "(x/y)", "12இல்" → "12-இல்"); ≤5; இல்லையேல் "பெரிய தடை இல்லை — தசைத் தூண்டல் வரவில்லை".
2. **◆ இதுவரை தசை நிலை** = `calcPastActivation(topic, deps, 12)` (engine.js — `buildActivationWeights` அதே எடைகள், minAge-க்குப் பின் கடந்த 12 ஆண்டு புக்திகள், score>0.5, `ongoing` குறி): முடிந்த windows இல்லை → "கடந்த N ஆண்டுகளில் தசை/புக்தி அதிபதிகள் இப்பிரிவின் வீட்டுடன் தொடர்பு கொள்ளவில்லை"; இருந்தால் வலுவான 2 (காலவரிசையில்) "வாய்ப்பு இருந்த காலம்; மேலே உள்ள காரணங்களால் தாமதம்"; `tooYoung` → "வயது இன்னும் வரவில்லை"; + `dashaNowLine`.
3. **◆ தோஷம் / கோசாரம்** = செவ்வாய் (திருமணம்; நிவர்த்தி எனில் "தாமதக் காரணம் அல்ல"), கால சர்ப்பம் (திருமணம்/குழந்தை/தொழில்/வணிகம்), ஏழரைச் சனி/அஷ்டமச் சனி நடப்பு.
4. **◆ எப்போது மாறும்** = `timingLines` (அதே அடுத்த சாதகக் காலம்; இல்லையேல் `dashaRelationLines`). 5. **◆ என்ன செய்ய** = `planRemedyLines` ≤2. `kindText`.
`computeConsultation` → `pastActivation` (evKey உள்ள பிரிவுகளுக்கு). சோதனை `test-integrated.mjs` 4b (4 பிரிவு × முதல்/தொடர் கேள்வி, Latin/கடுஞ்சொல்/சூத்திரம் இல்லை, இரட்டிப்பு இல்லை, ஆரோக்கியம் விலக்கு). விவரம்/இடைவெளி ஆய்வு `report-cause-question.md`.

## 2026-12-04 இணைப்பு ஆடிட்
`timingLines` முதல் வரி = ஒருங்கிணைந்த பலனின் `next` (பலன்கள் அட்டையின் அதே காலம்); 17 தேவை × தொடர் கேள்வி × 25 ஜாதகம்: தசை வரி, கால வரி, வீட்டு/அதிபதிக் கூற்றுகள் ஜாதகத்துடன் பொருந்துகின்றன. `audit-2026-12-04-links.md` #8.
