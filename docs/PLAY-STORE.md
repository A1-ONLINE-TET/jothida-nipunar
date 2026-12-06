# Google Play வெளியீட்டு வழிகாட்டி — ஜோதிட நிபுணர் (தமிழ் நண்பன் அஸ்ட்ரோ)

இந்தக் கோப்பு app-ஐ Play Store-இல் வெளியிடத் தேவையான அனைத்தையும் ஒரே இடத்தில் தருகிறது:
ஏற்கனவே தயாரானவை, உரிமையாளர் செய்ய வேண்டிய படிகள், Play Console-இல் நிரப்ப வேண்டிய பதில்கள்.

> Play Console-இன் விதிகளும் படிவங்களும் அவ்வப்போது மாறும். கீழே உள்ளவை 2026 நவம்பர் நிலை;
> நிரப்பும்போது Console காட்டும் கேள்விகளையே இறுதியாகக் கொள்ளுங்கள்.

---

## 1. தயாராக உள்ளவை (repo-வில்)

| தேவை | எங்கே |
|---|---|
| Android app (Trusted Web Activity) திட்டம் | `android/` — package `com.sathyaastro.jothidam`, பதிப்பு 1.0.0 (versionCode 1), targetSdk 36, minSdk 24 |
| app ↔ இணையதளச் சரிபார்ப்பு | `public/.well-known/assetlinks.json` |
| தனியுரிமைக் கொள்கை | `https://www.sathyaastro.com/privacy.html` |
| பயன்பாட்டு விதிமுறைகள் | `https://www.sathyaastro.com/terms.html` |
| கணக்கு / தரவு நீக்கப் பக்கம் | `https://www.sathyaastro.com/delete-data.html` (app-இல்: கணக்கு → என் தரவை நீக்கு) |
| AI அறிவிப்பு | ஆலோசனைப் பக்கம், அரட்டையின் மேல் பட்டை, AI பலன் உரைகளின் கீழ் |
| AI பதிலுக்கான புகார் வசதி | ஒவ்வொரு அரட்டைப் பதிலின் கீழும் "புகார் செய்"; AI பலன் உரைகளின் கீழும் |
| தீங்கான பதில் தடுப்பு + சோதனை ஆவணம் | `worker/src/safety.js`, `node scripts/test-safety.mjs` (92 சோதனைகள்) |
| கைபேசியின் "பின்" பொத்தான் | திரை வரலாறு (`goTo` / `navStack`, App.jsx) — முகப்பில் மட்டும் app மூடும் |
| app icon, PWA manifest, offline | `public/icon-*.png`, `public/manifest.json`, `/sw.js` |
| Store படங்கள் | `docs/play-store/` — icon 512, feature graphic 1024×500, 8 திரைப் படங்கள் (1082×2100, JPEG) |

கையொப்பமிட்ட `.aab`, `.apk`, upload keystore ஆகியவை repo-வில் **இல்லை** (ரகசியம்). அவை உருவாக்கிய
அமர்வில் தனியாகக் கொடுக்கப்பட்டன; keystore-ஐயும் அதன் கடவுச்சொல்லையும் பாதுகாப்பான இடத்தில் வைத்திருங்கள்.
மீண்டும் உருவாக்க: `android/README.md`.

---

## 2. உரிமையாளர் செய்ய வேண்டிய படிகள்

### அ. Firebase Console (project `jothidar-d1c8c`)
1. **Firestore → Rules:** repo-வின் `firestore.rules` கோப்பை ஒட்டி **Publish**. (புதிய `reports` விதி — புகார்களும்
   கருத்துகளும் தனித் தொகுப்பில் சேரும். வெளியிடும் வரை அவை அந்தந்தப் பயனரின் `users/{uid}` பதிவில் `reports`
   என்ற புலத்தில் சேமிக்கப்படும்; இழப்பு இல்லை.)
2. **Authentication → Sign-in method:** *Google* வழங்குநர் இயக்கத்தில் உள்ளதா பாருங்கள் (சோதனையில் Google உள்நுழைவுச்
   சாளரம் திறந்தது; ஏற்கனவே இயக்கத்தில் இருப்பதாகத் தெரிகிறது).
3. **Authentication → Settings → Authorized domains:** `www.sathyaastro.com` சேர்க்கவும் (சொந்த domain இருந்தால்
   அதையும்). இவை இரண்டும் முடிந்ததும் app-இன் கணக்குப் பக்கத்தில் "Google கணக்குடன் இணை" தானாகத் தோன்றும்;
   மறு வெளியீடு தேவையில்லை.
4. புகார்களைப் படிக்க: Firestore → `reports` தொகுப்பு (`kind` = `answer` அல்லது `feedback`).

### ஆ. Cloudflare
1. **அணுகல் குறியீட்டை நீக்குங்கள்** (வெளியீட்டுக்கு முன் கட்டாயம்): Pages → Settings → Environment variables →
   `VITE_REQUIRE_ACCESS` நீக்கு; Worker → Settings → Variables → `ACCESS_CODE` secret நீக்கு. குறியீடு இருந்தால்
   Play மதிப்பாய்வாளரும் பயனர்களும் உள்ளே நுழைய முடியாது.
2. AI செலவைக் கட்டுப்படுத்த, Worker-க்கு KV namespace ஒன்றை `RL` என்ற பெயரில் இணைத்தால் பயனருக்கு மணிக்கு 60
   அழைப்பு என்ற வரம்பு இயங்கும் (`worker/src/ratelimit.js`). இணைக்காவிட்டால் வரம்பு இல்லை.

### இ. Play Console
1. உருவாக்குநர் கணக்கு (ஒருமுறைக் கட்டணம் US$25), அடையாளச் சரிபார்ப்பு.
2. **Create app** → பெயர் `ஜோதிட நிபுணர் – தமிழ் ஜாதகம்`, மொழி Tamil (ta-IN), App, Free.
3. கீழே பகுதி 3–6-இல் உள்ள பதில்களை நிரப்புங்கள்.
4. **Testing → Closed testing:** `.aab` கோப்பைப் பதிவேற்றுங்கள். புதிய தனிநபர் கணக்குகளுக்கு, production-க்கு
   விண்ணப்பிக்கும் முன் குறைந்தது 12 சோதனையாளர்கள் 14 நாட்கள் தொடர்ந்து closed test-இல் இருக்க வேண்டும் என்ற விதி
   உள்ளது (Console-இல் தற்போதைய எண்ணிக்கையைப் பாருங்கள்).
5. **முதல் பதிவேற்றத்துக்குப் பின்:** Play Console → Setup → App signing → *App signing key certificate* → SHA-256
   மதிப்பை நகலெடுத்து `public/.well-known/assetlinks.json`-இன் `sha256_cert_fingerprints` பட்டியலில் சேர்த்து push
   செய்யுங்கள். இல்லையெனில் Play-இலிருந்து நிறுவிய app-இல் மேலே உலாவி முகவரிப் பட்டை தெரியும்.
6. ஒரு உண்மையான Android கைபேசியில் `.apk`-ஐ நிறுவிப் பாருங்கள் (முழுத்திரை, splash, நிறம்). இது இன்னும்
   எந்தச் சாதனத்திலும் ஓட்டிப் பார்க்கப்படவில்லை.

---

## 3. Store பட்டியல் உரை

**App name (30 எழுத்துக்குள்):** `ஜோதிட நிபுணர் – தமிழ் ஜாதகம்`

**Short description (80 எழுத்துக்குள்):**
`தமிழ் ஜாதகம், திருமணப் பொருத்தம், பஞ்சாங்கம், தினப்பலன், ராசி பலன் — இலவசம்.`

**Full description:**

```
ஜோதிட நிபுணர் — முழுக்கத் தமிழில் அமைந்த வேத ஜோதிடப் பயன்பாடு.

பிறந்த தேதி, நேரம், ஊர் கொடுத்தால் துல்லியமான ஜாதகம்; அதனுடன் தசை புக்தி, கோசாரம், யோகங்கள்,
தோஷங்கள், பரிகார வழிகாட்டல் அனைத்தும் ஒரே இடத்தில்.

முக்கிய வசதிகள்
• ஜாதகம்: ராசி, நவாம்சக் கட்டம் (தென்னிந்திய / வட இந்திய வடிவம்), கிரக நிலை, 16 வர்க்கங்கள்
• தசை: விம்சோத்தரி தசை – புக்தி – அந்தரம்; யோகினி, அஷ்டோத்தரி
• பலன்கள்: திருமணம், தொழில், பணம், ஆரோக்கியம், கல்வி என வாழ்க்கைப் பகுதிவாரி
• பரிகாரம்: உங்கள் ஜாதகத்துக்கு உண்மையில் தேவையானவை மட்டும்; தேவையில்லாதவையும் சொல்லப்படும்
• திருமணப் பொருத்தம்: 10 பொருத்தம், செவ்வாய் தோஷ ஒப்பீடு
• தினப்பலன்: உங்கள் நட்சத்திரம், தசை, அன்றைய கோசாரம் சேர்ந்த பலன்
• பஞ்சாங்கம், நாட்காட்டி: திதி, நட்சத்திரம், ராகு காலம், எமகண்டம், கௌரி நல்ல நேரம், தமிழ்த் தேதி
• 12 ராசி பலன்: இன்று, வாரம், மாதம், ஆண்டு
• பண்டிகைகள், விரத நாட்கள் (அமாவாசை, பௌர்ணமி, ஏகாதசி, பிரதோஷம், சதுர்த்தி, கிருத்திகை, சிவராத்திரி)
• நவகிரக வழிபாடு, எண் கணிதம், நட்சத்திரப்படி குழந்தைப் பெயர்கள்
• ஆழமான பகுப்பாய்வு: ஷட்பலம், அஷ்டகவர்க்கம், ஜைமினி, வர்ஷபலன் உட்பட 29 பகுதிகள்
• ஜாதகத்தை PDF ஆகச் சேமிக்கலாம், பகிரலாம்

AI ஜோதிட உதவியாளர்
உங்கள் கேள்விக்கு உங்கள் ஜாதகக் கணக்கின் அடிப்படையில் பதில் தரும் தானியங்கி AI உதவியாளர் உள்ளது.
இது மனித ஜோதிடர் அல்ல. தவறான பதிலை அதன் கீழுள்ள "புகார் செய்" வழியாகத் தெரிவிக்கலாம்.

எங்கள் அணுகுமுறை
• விளம்பரம் இல்லை. ரத்தினம், யந்திரம், பூஜை என எதுவும் விற்கப்படுவதில்லை.
• தற்போது எல்லா வசதிகளும் இலவசம்.
• இணையம் இல்லாதபோதும் பஞ்சாங்கம், நாட்காட்டி இயங்கும்.

கவனிக்க
ஜோதிடம் நம்பிக்கை சார்ந்த வழிகாட்டல் மட்டுமே. மருத்துவம், சட்டம், முதலீடு போன்ற முடிவுகளுக்கு உரிய
நிபுணரை அணுகுங்கள்.
```

**Category:** Lifestyle  **Tags:** Astrology / Horoscope
**படங்கள்:** `docs/play-store/` — `app-icon-512.png`, `feature-graphic-1024x500.jpg`, `screenshot-1` … `screenshot-8`.

---

## 4. App content படிவங்கள்

| படிவம் | பதில் |
|---|---|
| Privacy policy | `https://www.sathyaastro.com/privacy.html` |
| Ads | **No** — விளம்பரம் இல்லை |
| App access | அணுகல் குறியீடு நீக்கப்பட்டிருந்தால்: *All functionality is available without special access* |
| Content rating (IARC) | வகை: *Utility / Reference*. வன்முறை, பாலியல், சூதாட்டம், போதை — **No**. **பயனர்களிடையே தொடர்பு: Yes** (2026-12-05 முதல் — மனித ஜோதிடருடன் செயலிக்குள் அரட்டை/குரல்; எண்/இணைப்பு தானாக மறைப்பு, புகார் + தடை வசதி, நிர்வாக ஒப்புதல் பெற்ற ஜோதிடர்கள் மட்டும்) |
| Target audience | **18 and over** மட்டும் (குழந்தைகளுக்கான app அல்ல) |
| News app | No |
| Health apps | எந்த உடல்நல வசதியும் இல்லை (*My app does not have any health features*) |
| Financial features | பணப்பை (wallet) — இணையதளத்தில் மட்டும் நிரப்பல் (Razorpay); Android app-இல் நிரப்புதல் இல்லை (`isTwa`). ஜோதிடர் ஆலோசனை = மனிதர்-மனிதர் நேரடிச் சேவை. Play Console-இல் "Other" எனக் குறித்து விளக்கவும் |
| Government app | No |
| Data safety | பகுதி 5 |
| Account deletion URL | `https://www.sathyaastro.com/delete-data.html` |

---

## 5. Data safety படிவம்

**Does your app collect or share any of the required user data types?** Yes
**Is all of the user data collected by your app encrypted in transit?** Yes
**Do you provide a way for users to request that their data is deleted?** Yes → மேலே உள்ள delete-data URL
**Account creation:** பயனர் பெயர்/கடவுச்சொல் இல்லை; பெயரில்லாக் கணக்கு தானாக உருவாகும்; விருப்பமானால் Google இணைப்பு (OAuth).

| Data type | Collected | Shared | Optional? | Purpose |
|---|---|---|---|---|
| Personal info → **Name** | Yes | No | Required (ஜாதகத்துக்கு) | App functionality |
| Personal info → **Phone number** | Yes | No | Required | App functionality, Account management, Fraud prevention/security (2026-12-06: OTP உள்நுழைவு — Firebase Authentication SMS அனுப்பும்; ஒரு எண் = ஒரு சாதனம்) |
| Device or other IDs (செயலியே உருவாக்கும் சீரற்ற சாதனக் குறி `jn_device` — IMEI/விளம்பர எண் அல்ல) | Yes | No | Required | Fraud prevention/security, Account management (ஒரு எண் = ஒரு சாதனம்) |
| Personal info → **Email address** | Yes | No | Optional (Google இணைத்தால் மட்டும்) | Account management |
| Personal info → **User IDs** | Yes | No | Required | App functionality, Account management |
| Personal info → **Other info** (பிறந்த தேதி, நேரம், ஊர், பாலினம்) | Yes | No | Required | App functionality |
| Messages → **Other in-app messages** (AI உதவியாளரிடம் கேட்கும் கேள்விகள், கருத்து/புகார்) | Yes | No | Optional | App functionality |
| Messages → **Other in-app messages** (மனித ஜோதிடருடன் அரட்டை — 30 நாள் பின் நீக்கம்) | Yes | No (பயனர் தானே மற்றொரு பயனருக்கு அனுப்புவது — Play வரையறையில் "sharing" விலக்கு) | Optional | App functionality |
| Audio → **Voice or sound recordings** | **No** — குரல் அழைப்பு நேரடி (WebRTC); பதிவும் சேமிப்பும் இல்லை. ஒலிவாங்கி அனுமதி அழைப்பின்போது மட்டும் | — | — | — |
| Financial info → **Purchase history** (பணப்பை நிரப்புதல், பணப்பையிலிருந்து வாங்கல், நிமிடக் கட்டணம், திருப்பம், நண்பர் பரிந்துரைப் பரிசு — யார் யாரை அழைத்தார்) | Yes | No | Optional | App functionality |
| Personal info → **Other info** (ஜோதிடர் மட்டும்: யுபிஐ முகவரி — பணம் செலுத்த) | Yes | No | Optional | App functionality |

- சேகரிக்காதவை: Location, Health and fitness, Photos/Videos, Audio recordings, Files, Calendar, Contacts,
  App activity, Web browsing, App info and performance (crash/diagnostics SDK இல்லை). (Device or other IDs — 2026-12-06 முதல் சேகரிக்கப்படுகிறது; மேலே அட்டவணை.)
- Firebase App Check (reCAPTCHA Enterprise) — செயலி உண்மையானதா என்ற சரிபார்ப்பு; Google-இன் service provider செயலாக்கம் — Data safety-இல் தனி வகை இல்லை (Fraud prevention).
- "Shared = No" என்பதன் அடிப்படை: Firebase, Cloudflare, AI வழங்குநர் (Gemini/Claude), OpenStreetMap, WhatsApp அறிவிப்புச் சேவை
  (CallMeBot — கருத்து/புகார் உரை மட்டும்) ஆகியவை நம் சார்பாகத்
  தரவைச் செயலாக்கும் *service providers*; Play-இன் வரையறையில் அது "sharing" அல்ல. இந்த வழங்குநர்கள் தனியுரிமைக்
  கொள்கையில் பட்டியலிடப்பட்டுள்ளனர்.
- "Data is processed ephemerally?" — கணக்கீட்டுச் சேவையகத்தில் ஆம்; ஆனால் சேமித்த ஜாதகங்கள் Firestore-இல் நிலையாக
  இருப்பதால் Name / Other info-வுக்கு **No** என்று குறிப்பிடுங்கள்.

---

## 6. AI உள்ளடக்கக் கொள்கைக்கான நிலை

Play-இன் *AI-Generated Content* கொள்கை கோருபவை, நம் நிலை:

1. **app-க்குள் புகார்/கொடியிடும் வசதி** — உள்ளது. ஒவ்வொரு அரட்டைப் பதில், AI ஜோதிட பலன், AI தினப்பலன் ஆகியவற்றின் கீழ்
   "புகார் செய்"; காரணம் + விருப்பக் குறிப்புடன் Firestore-இல் சேரும்.
2. **தடைசெய்யப்பட்ட / தீங்கான உள்ளடக்கத்தைத் தடுத்தல்** — `worker/src/safety.js`:
   - தற்கொலை எண்ணம் → ஜாதகப் பதில் இல்லை; உதவி எண்கள் (Tele-MANAS 14416, 104, சினேகா 044-2464 0050, 112).
   - ஆயுள் / மரண காலக் கேள்வி → கணிப்பு மறுப்பு.
   - பிறக்கப்போகும் குழந்தையின் பாலினம் → மறுப்பு (PCPNDT சட்டம்).
   - "நீங்கள் மனிதரா?" → "AI உதவியாளர்" என்ற உண்மையான பதில்.
   - மருத்துவம், முதலீடு, சட்டம் சார்ந்த கேள்விகள் → பதிலுடன் எச்சரிக்கைக் குறிப்பு.
   - AI எழுதிய உரையில் மரண/ஆயுள்/பாலினக் கணிப்பு அல்லது "மருந்தை நிறுத்து" போன்றவை இருந்தால் அந்த உரை நிராகரிக்கப்படும்.
   - AI-க்கு அனுப்பும் ஒவ்வொரு prompt-இலும் இதே விதிகள் (`AI_GUARDRAILS`).
3. **சோதனை ஆவணம்** — `node scripts/test-safety.mjs`: 69 கேள்வி வகைப்பாட்டுச் சோதனைகள் (தடுக்க வேண்டியவை 47,
   தடுக்கக் கூடாதவை 22), 10 குறிப்புச் சோதனைகள், 12 AI-வெளியீட்டுச் சோதனைகள், 1 prompt விதிச் சோதனை. `npm test`-இன் ஒரு பகுதி.
4. **மனிதர் போல் நடிக்காமை** — அரட்டையின் கீழ் அறிவிப்பு (`chat.aiNotice`) + AI உரையின் கீழ் "இந்த உரை AI உருவாக்கியது"
   (ஆலோசனைப் பக்கத்தின் வரி உரிமையாளர் கோரிக்கையால் 2026-12-02 நீக்கப்பட்டது).

**கட்டணம் (2026-12-02):** engine-இன் திரைப் பலன் இலவசம்; கட்டணம் = AI பதில் (அரட்டை ₹49 · ஜாதகப் பலன் ₹49 · இன்றைய பலன் ₹12) + PDF அறிக்கைகள்/ஆழ்பகுதி உரிமம் (முழு ₹249 · பிரிவு ₹129 · பொருத்தம் ₹99 · ஆண்டு ₹149 · எல்லாம் ₹399 — `src/products.js` `PRICES`), Razorpay வழி, இணையதளத்தில் மட்டும். Android app (TWA)-இல் `isTwa()` கட்டண வசதியை மறைக்கும் — Play-இல் டிஜிட்டல்
சேவைக்கு Google Play Billing மட்டும் அனுமதி; Razorpay-ஐ app-க்குள் காட்டக் கூடாது. Play-இலும் AI விற்க வேண்டுமெனில் Play Billing (தனி வேலை).

---

## 6அ. கருத்து / புகார் → உரிமையாளரின் WhatsApp (விருப்பம்)

பயனர் செயலியில் அனுப்பும் கருத்து / புகார் Firestore `reports`-இல் பதிவாவதுடன், உரிமையாளரின் WhatsApp-க்கும் அறிவிப்பாக
வரும். உரிமையாளரின் எண் Worker ரகசியத்தில் மட்டும் இருப்பதால் பயனருக்குத் தெரியாது. இயக்கும் முறை:

1. CallMeBot-இன் அதிகாரபூர்வப் பக்கத்தில் (callmebot.com → "Free API WhatsApp messages") தற்போதைய எண்ணையும் அனுப்ப வேண்டிய
   வாசகத்தையும் பாருங்கள்; அந்த எண்ணைத் தொடர்புகளில் சேமித்து, உங்கள் WhatsApp-இலிருந்து அந்த வாசகத்தை அனுப்புங்கள்.
   பதிலாக ஒரு **API key** வரும்.
2. Cloudflare → Workers → `jothidarjothi` → Settings → Variables and Secrets → **Add** (வகை: Secret):
   - `WHATSAPP_PHONE` = நாட்டுக் குறியீட்டுடன் உங்கள் எண் (எ.கா. `919876543210`)
   - `CALLMEBOT_APIKEY` = வந்த சாவி
3. Deploy. செயலியின் கணக்கு → "கருத்து அல்லது புகார் அனுப்ப" வழியாக ஒரு சோதனைச் செய்தி அனுப்பிப் பாருங்கள்.

அனுப்பப்படுவது: கருத்து உரை + புகார் வகை மட்டும் (`worker/src/notify.js`). ரகசியங்கள் இல்லையெனில் எதுவும் அனுப்பப்படாது.

## 6ஆ. WhatsApp தினசரிப் பஞ்சாங்கச் சந்தா (Meta WhatsApp Cloud API) — உரிமையாளர் அமைக்க வேண்டியது

சந்தா சேர்ந்த பயனருக்கு ஒவ்வொரு நாளும் காலை 06:00 IST-க்கு அவரின் ஊருக்கான முழுப் பஞ்சாங்கம் + தாரா பலம் WhatsApp செய்தியாக
(விருப்பப்படி PDF இணைப்புடன்) செல்லும் — `worker/src/wa-daily.js`; விலை `src/products.js` `wa_month` (₹49 / 30 நாள்; Razorpay keys
இல்லாத சோதனைக் காலத்தில் இலவசம்). செய்தி உரையில் பிறப்பு விவரம் இல்லை; பயனர் "நிறுத்து"/"STOP" என்று பதிலனுப்பினால் உடனே நிற்கும்.
அமைக்கும் முறை (ஒரு முறை):

0. **பெயர் (2026-12-06):** Meta Business info → *Legal business name* = **Tamil Nanban Academy** (உதயம் சான்றில் உள்ளபடியே — முகவரி, தொலைபேசியும்); வணிகக் கணக்கு / WhatsApp காட்சிப் பெயர் = **Tamil Nanban Astro**.
   இணைப்புக்கு ஆதாரம்: இணையதள `<meta name="author">`, privacy/terms அடிக்குறிப்பு "தமிழ் நண்பன் அஸ்ட்ரோ — தமிழ் நண்பன் அகாடமியின் (Tamil Nanban Academy) சேவை". 2FA = Everyone. sathyaastro.com-க்கு மின்னஞ்சல் இல்லை (null MX) → சரிபார்ப்பு வழி = தொலைபேசி அல்லது domain (DNS TXT).
1. **Meta Business Suite → business.facebook.com** → Settings → Accounts → WhatsApp accounts → **Add** (புதிய WhatsApp Business
   Account). developers.facebook.com-இல் ஒரு **App** (வகை Business) உருவாக்கி "WhatsApp" product சேர்க்கவும்.
2. App → WhatsApp → API Setup: ஒரு **வணிக எண்** சேர்க்கவும் (சாதாரண WhatsApp-இல் இல்லாத எண்; உரிமையாளரின் தனி எண் வேண்டாம்).
   அங்கே **Phone number ID** தெரியும் → Worker secret `WA_PHONE_ID`.
3. Business Settings → Users → **System Users** → Add (Admin) → Assets-இல் App + WhatsApp account சேர்த்து → **Generate token**
   (permissions `whatsapp_business_messaging`, `whatsapp_business_management`; காலாவதி: Never) → `WA_TOKEN`.
4. App → Settings → Basic → **App secret** → `WA_APP_SECRET`. ஒரு ரகசியச் சொல் தேர்ந்து → `WA_VERIFY_TOKEN`.
5. App → WhatsApp → Configuration → **Webhook**: Callback URL `https://jothidarjothi.1982chandramathan.workers.dev/api/wa/webhook`,
   Verify token = மேலே தேர்ந்த சொல் → Verify and save → **Subscribe** `messages`.
6. **Template** (Meta → WhatsApp Manager → Message templates → Create): பெயர் `daily_panchangam`, வகை Utility, மொழி **Tamil (ta)**,
   body (8 மாறிகள்; ஒவ்வொன்றும் ஒரு வரி — சேவையகம் `dailyTemplateParams` இந்த வரிசையிலே அனுப்பும்):

   (WhatsApp-இல் வண்ண எழுத்து இல்லை; *தடிமன்* (asterisk) மட்டுமே — தலைப்புகளைத் தடிமனாக்கி வெற்று வரியால் பிரிவுகளைத் தனிக்காட்டலாம்:)

   ```
   *இன்றைய பஞ்சாங்கம்* — {{1}}

   *திதி* {{2}}
   *நட்சத்திரம்* {{3}}
   {{4}}

   *நல்ல நேரம்* {{5}}
   *தவிர்க்க* {{6}}
   *இன்று* {{7}}

   {{8}}
   ```
   Footer: "நிறுத்த 'நிறுத்து' என்று பதிலனுப்புங்கள் — தமிழ் நண்பன் அஸ்ட்ரோ". ஒப்புதல் ≈ சில நிமிடம்–24 மணி. (பயனர் 24 மணிக்குள் பதில் அனுப்பியிருந்தால்
   template இல்லாமலே முழு உரை அனுப்பப்படும்; template இல்லை என்று Meta சொன்னால் (132001) உரை முயற்சிக்கப்படும்.)
   விருப்பம்: `welcome_panchangam` ({{1}} பெயர்) → var `WA_TEMPLATE_WELCOME`; `renew_panchangam` ({{1}} பெயர், {{2}} தேதி) → `WA_TEMPLATE_RENEW`.
7. Cloudflare → Workers → `jothidarjothi` → Settings → Variables and Secrets: `WA_TOKEN`, `WA_PHONE_ID`, `WA_APP_SECRET`, `WA_VERIFY_TOKEN`
   (எல்லாம் Secret). **KV `RL` கட்டாயம்** (push அறிவிப்புக்கும் அதே KV — CLAUDE.md "உரிமையாளர் செய்ய வேண்டியவை"). இரண்டும் இருந்தால்
   `/api/wa/status` `enabled:true` → கணக்குப் பக்கத்தில் அட்டை வரும்; இல்லையேல் "விரைவில்".
8. சோதனை: உங்கள் எண்ணைச் சந்தா சேர்த்து → வணக்கச் செய்தி வர வேண்டும்; மறுநாள் 06:00-க்குத் தினசரி. Meta-இன் **test number** நிலையில்
   5 எண்கள் மட்டும் (allow-list); வணிக எண் சரிபார்ப்பு (Business verification) முடிந்த பின் எல்லோருக்கும்.

**கட்டணம்:** Meta Utility template செய்தி ≈ ₹0.12–0.35 / செய்தி (இந்தியா, 2026 விலை — Meta pricing பக்கத்தில் சரிபார்); 30 நாள் ≈ ₹4–11 /
பயனர் → ₹30 அறிமுக சந்தாவில் லாபம் (~₹25/பயனர்/மாதம்). Play Store app-இல் (TWA) Razorpay தோன்றாது — அங்கே "இணையதளத்தில் வாங்கலாம்" வரி மட்டும்.

**Data safety:** Personal info → Phone number (collected, not shared with third parties beyond the messaging provider; purpose: App
functionality; optional; user can delete) — privacy.html "Meta WhatsApp Business" வரிசையுடன் ஒத்தது.

## 7. இன்னும் செய்யப்படாதவை

- **Push அறிவிப்புகள்** (தினப்பலன், சந்திராஷ்டமம், பண்டிகை நினைவூட்டல்): Android app அறிவிப்பு அனுமதியுடன் தயாராக
  உள்ளது; ஆனால் அனுப்பும் பகுதிக்கு Firebase Cloud Messaging சேவைக் கணக்கும், Worker-இல் நேர அட்டவணையும், சந்தாதாரர்
  பட்டியலுக்கான சேமிப்பும் தேவை. உரிமையாளர் Firebase-இல் சேவைக் கணக்கு விசையை உருவாக்கி Worker secret ஆக வைத்த
  பின் சேர்க்கலாம்.
- **ஜோதிடர் சரிபார்ப்பு:** பரிகார விதிகளையும் பலன் வாசகங்களையும் அனுபவமுள்ள ஒரு ஜோதிடர் பார்ப்பது நல்லது.
- **சாதனச் சோதனை:** Android app இன்னும் உண்மையான கைபேசியில் ஓட்டிப் பார்க்கப்படவில்லை.
- **தொடர்பு மின்னஞ்சல்:** தனியுரிமைக் கொள்கை "Play பக்கத்தில் உள்ள உருவாக்குநர் மின்னஞ்சல்" என்று குறிப்பிடுகிறது.
  குறிப்பிட்ட முகவரியைப் பக்கத்திலேயே அச்சிட விரும்பினால் `public/privacy.html`, `terms.html`, `delete-data.html`
  மூன்றிலும் "தொடர்பு" பகுதியை மாற்றுங்கள்.


## 8. கைபேசி அறிவிப்புகள் (2026-12-02)
- Web Push (உலாவியின் push சேவை). பயனர் கணக்குப் பக்கத்தில் இயக்கினால் மட்டும். Data safety: "App activity → other" அல்ல — சேமிப்பது: push சந்தா முகவரி, தோராய இடம் (0.01°), நட்சத்திர/ராசி எண், பிறந்த மாதம்-தேதி (2026-12-05 — "என் சிறப்பு நாட்கள்": பிறந்தநாள் வாழ்த்து, ஜென்ம நட்சத்திர நாள், திங்கள் வாரப் பலன்; ஆண்டு இல்லை — Data safety-இல் ஏற்கனவே "Other info (பிறந்த தேதி)" உள்ளது), மொழி, பெயர். அணைத்தால் நீக்கம். WhatsApp சந்தாவிலும் அதே மாதம்-தேதி.
- இயங்க: Cloudflare KV `RL` + Worker secret `VAPID_PRIVATE_KEY` (CLAUDE.md "போட்டி ஒப்பீட்டுத் திட்டம்" (9)).
