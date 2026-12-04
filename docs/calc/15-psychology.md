# 15 · ஆளுமை & உள்ளம் (computePersonalityReport → src/psychology.js)

**வேலை:** ஜாதகரின் உள் இயல்பு, மனம், பலங்கள், ஆன்ம நோக்கம், மேம்படுத்த வேண்டியவை, நடத்தைப் போக்கு — "நீங்கள் யார், எப்படிச் செயல்படுகிறீர்கள்" (மற்ற வேலைகள் "என்ன நடக்கும், எப்போது" சொல்கின்றன). 2026-12-04 கட்டம் 1.
**கொள்கை:** engine ஏற்கனவே கணக்கிட்ட **தேர்ந்தெடுத்த 6 காரணி** மட்டும்; புதிய ஜோதிட விதி இல்லை — map + எடை + நிபந்தனை; ஒவ்வொரு வரியும் ஒரு காரணியில் நங்கூரம் (Barnum/பொது வாக்கியம் இல்லை); AI இல்லை. **கட்டம் 2 (2026-12-04 — உரிமையாளர்: "அனைத்து இடங்களிலும் இணை"):** அதே profile → அரட்டையின் எல்லா தேவைப் பதில் (08), பொருத்தம் மனப் பொருத்தம் (09), முழு PDF அதிகாரம் (16) — கீழே.

## கணக்கீட்டுச் சங்கிலி
1. `computePersonalityReport(h, birth)` (compute.js) → `computeFullReport` (01; `unifiedStrength` 03 + `jaiminiData.charaKarakas` 17 தேவை) → **`computePersonality(h, report)`** → `deepSoften`.
2. 6 காரணி எடுப்பு (psychology.js):
   | காரணி | எங்கிருந்து | அட்டவணை |
   |-------|-------------|----------|
   | லக்னம் (ராசி, தத்துவம் `ELEM`, இயல்பு `QUAL`) | `h.lagnaName` | `LAGNA[12]` → சாராம்சம் |
   | சந்திரன் ராசி + வீடு + நட்சத்திரம் | placement `சந்திரன்` (rashiIdx, house, nakIdx) | `MOON_SIGN[12]`, `MOON_HOUSE[12]`, `NAK[27]` → மனம் |
   | சூரியன் ராசி + வீடு | placement `சூரியன்` | `SUN_HOUSE[12]` (factors) |
   | வலுவான / மேம்பாடு கிரகம் | `unifiedStrength[0]` / `[last]` (composite வரிசை) | `STRONG[9]` → பலம்; `WEAK[9]` → வளர்ச்சி (kind-tone) |
   | ஆத்மகாரகன் | `jaiminiData.charaKarakas` (en/ta "ஆத்மகாரக") `.planet` | `AK[9]` → ஆன்ம நோக்கம் |
   | முக்கிய சேர்க்கை | ஒரே வீட்டில் 2 கிரகம் → `CONJ` key (PLANETS வரிசை) — **≤2** | `CONJ` → பலம்[2] + conjunctions (`slice(1)` இரட்டிப்பு தவிர்) |
3. அசெம்பிள்: `essence` = LAGNA; `mind` = MOON_SIGN + MOON_HOUSE + "உள்ளுணர்வு …வகை"; `strengths` = STRONG + லக்ன இறுதிப் பண்பு + conj[0]; `soulPurpose` = AK; `growth` = WEAK + (சந்திரன் 8/12 → "உணர்வை அடக்காமல் பகிர்") + `DECIDE[லக்ன இயல்பு]`; `behavior` = [அழுத்தத்தில் `STRESS[சந்திர தத்துவம்]`, முடிவெடுப்பில் `DECIDE[சந்திர இயல்பு]`]; `note` (மாறக்கூடியது, மனநல ஆலோசனை அல்ல); `factors` (debug — திரையில் இல்லை).

## ⚠ வடிவமைப்புப் பாடம் (மீறாதே)
- **கிரக-குண எண்ணிக்கை** (சூரியன்/சந்திரன்/குரு=சத்வ…) **எல்லோருக்கும் 3/2/4 ஒன்றே** → பயன்படுத்தாதே; பலம்/வீடு எடை போட்டால் மட்டும்.
- மாறும் காரணிகள் + பலம் எடை + நிபந்தனை + தனித்துவக் கூறு முன்னிலை + Barnum சொற்கள் இல்லை = வேறுபாடு (4 ஜாதகம் → 4 profile சோதனை).
- "அறிவியல்/மனநல நோயறிதல்" என **உரிமை கோராதே** — "ஜாதகம் சார்ந்த உள் பார்வை" (Play Store + நேர்மை).

## கட்டம் 2 — மற்ற இடங்களில் (psychology.js, அதே factors; கணக்கு மாறவில்லை)
| இடம் | function | உள்ளீடு → வெளியீடு | விதி |
|------|----------|-------------------|------|
| அரட்டைத் தேவைப் பதில் (08) `◆ உங்கள் இயல்பு & அணுகுமுறை` | `personalityForNeed(p, cat)` → `computeConsultation().psychLines` → `buildAskAnswer` | 2–3 வரி: (அ) தத்துவ வரி — `NEED_EL[8 பிரிவு × 4 தத்துவம்]` (career/health = லக்னத் தத்துவம் `NEED_EL_SRC`; மற்றவை சந்திரத் தத்துவம்) அல்லது `NEED_Q[travel/property/business × சர/ஸ்திர/உபய]` (லக்ன இயல்பு); (ஆ) சந்திரன் அந்தப் பிரிவின் வீட்டில் → `NEED_HOUSE`; (இ) வலுவான கிரகம் பொருந்தினால் `NEED_STRONG`, மேம்பாடு கிரகம் பொருந்தினால் `NEED_WEAK` (≤3 வரை); 2 வரி கூட இல்லையேல் `DECIDE[லக்ன இயல்பு]` | `general/self/personal` = சாராம்சம் + நடத்தை (`behaviorLine` — "முடிவெடுப்பில் முடிவுகளில்" இரட்டிப்பு இல்லை); `foreign→travel`, `finance→wealth` (`NEED_ALIAS`); யோகம்/தோஷம் → null; தொடர் கேள்வி → வராது |
| பொருத்தம் (09) `full.psych` | `pairPersonality(p1, p2, {a, b})` | `headline` (ஒத்த / இயல்பாக இணையும் (அக்னி–வாயு, பூமி–நீர்) / ஒருவரையொருவர் நிறைவு செய்யும் உணர்வு மொழி) + `lines` [சந்திர தத்துவ இணை `PAIR_EL` 10, சந்திர இயல்பு இணை `PAIR_Q` 6] + `stress` (இருவரின் `STRESS`) + `a/b {essence, stress, decide}` | **மதிப்பெண்/verdict-இல் சேராது** — விளக்கம் மட்டும் |
| முழு PDF (16) அதிகாரம் "ஆளுமை & உள்ளம்" | `computePersonality` + `personalityForNeed` ×4 (marriage/career/wealth/health) | லக்ன அதிகாரத்துக்குப் பின்; icon `self.webp` | |
`PSYCH_NEED_TABLES` export = சோதனைக்கு.

## வெளியீடு / திரையில்
`/api/personality` (இலவசம்) → `{ title, note, essence, mind, strengths[], soulPurpose, growth[], behavior[{label,text}], conjunctions[], factors }` → `apiPersonality` → கருவிகள் › முழு வாழ்க்கைப் பலன் குழு › `personality` (`FREE_TOOLS`, `PRO_TOOLS` அல்ல — பொது அடுக்கு; `psychData` state, `data-psych`; i18n `deep.v/d.personality`, `psych.strengths/soul/growth/behavior` ×3).

## சோதனை
`test-psychology.mjs` (1441: அட்டவணை 12/27/9 முழுமை, தமிழ் தூய்மை, கடுஞ்சொல்/முறை விளக்கம்/undefined இல்லை, இரட்டிப்பு இல்லை, 4 ஜாதகம் 4 வேறு profile; கட்டம் 2: 15 பிரிவு × 4 ஜாதகம் 2–3 வரி + ≥3 வேறு அணுகுமுறை, 4 இணை மனப் பொருத்தம்) — `npm test`-இல்; `test-integrated.mjs` (அரட்டை `◆ உங்கள் இயல்பு & அணுகுமுறை` `◆ எப்போது`-க்கு முன், follow-up-இல் இல்லை; porutham `full.psych`), `test-report.mjs` (psych அதிகாரம்); smoke `tool personality: free`, `home porutham: மனப் பொருத்தம் card`.

## அடுத்த கட்டங்கள் (இன்னும் இல்லை)
1. ✅ (கட்டம் 2) தேவைப் பதில் · 2. ✅ மனப் பொருத்தம் · PDF ✅.
3. வர்க்கம் (D9/D10/D24), ஆரூடம் (பிறர் பார்வை), 27 நட்சத்திரப் பண்புகள் (கணம்/யோனி/உந்துதல்), தசை (இயங்கும் அடுக்கு — இப்போது எந்தப் பண்பு செயலில்).
4. AI விரிவு (கட்டணம்) — அதே காரணிகளை மொழிநடையில் மட்டும்.
