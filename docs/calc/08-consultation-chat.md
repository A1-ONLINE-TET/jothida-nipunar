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
